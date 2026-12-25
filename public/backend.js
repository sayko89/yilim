// Arayüz (main.js) ile Supabase arasındaki katman: giriş, kayıtlar, fotoğraflar, tarama.
{
const $ = i => document.getElementById(i), TERMS = '2026-12';
const sb = supabase.createClient(YILIM.url, YILIM.key, { auth: { flowType: 'pkce' } });
const fail = code => ({ code });
let user = null, consent = false, opened;
const session = new Promise(r => opened = r);

/* ---- giriş ---- */
const gate = login => { $('gate').hidden = false; $('gwait').hidden = login; $('glogin').hidden = !login; };
$('gform2').onsubmit = async e => {
  e.preventDefault(); $('gsend').disabled = true; $('gmsg').textContent = 'Gönderiliyor';
  try { localStorage.yilimTerms = TERMS; } catch {}
  const { error } = await sb.auth.signInWithOtp({ email: $('gmail').value.trim(), options: { emailRedirectTo: location.origin + location.pathname } }).catch(error => ({ error }));
  $('gmsg').textContent = !error ? 'Bağlantıyı gönderdik. E-postanı bu cihazda ve bu tarayıcıda aç.' : error.status === 429 ? 'Çok sık denendi. Biraz sonra yeniden dene.' : 'Gönderilemedi. Adresini kontrol edip yeniden dene.';
  $('gsend').disabled = false;
};
async function enter(u) {
  if (user) return;
  user = u;
  const { data, error } = await sb.from('profiles').select('terms_version,ai_consent_at').maybeSingle();
  if (error) { user = null; $('gwait').firstElementChild.textContent = 'Sunucuya ulaşılamadı. Sayfayı yenile.'; return gate(false); }
  if (data?.terms_version !== TERMS) {
    let seen; try { seen = localStorage.yilimTerms; } catch {}
    if (seen !== TERMS || (await sb.rpc('accept_terms', { version: TERMS })).error) { user = null; await sb.auth.signOut(); return gate(true); }
  }
  consent = !!data?.ai_consent_at; $('gate').hidden = true; opened(u);
}
sb.auth.onAuthStateChange((event, s) => setTimeout(() => {
  if (s?.user) enter(s.user); else if (user) location.reload(); else if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') gate(true);
}));

/* ---- kayıtlar ---- */
const db = { collection: () => {
  let writes = 0, cb;
  const load = async () => {
    for (let go = 0; go < 3; go++) {
      const at = writes, docs = [];
      for (let i = 0; ; i += 1000) {
        const { data, error } = await sb.from('items').select('id,data').order('id').range(i, i + 999);
        if (error) throw fail('unavailable');
        docs.push(...data); if (data.length < 1000) break;
      }
      if (at === writes) return cb({ docs: docs.map(d => ({ id: d.id, data: () => d.data })), metadata: { fromCache: false } });
    }
  };
  const run = async q => { writes++; try { const { error } = await q; if (error) throw fail(error.code && error.code !== 'PGRST000' ? 'invalid_argument' : 'unavailable'); } finally { writes++; } };
  return {
    doc: id => ({ set: data => run(sb.from('items').upsert({ user_id: user.id, id, data })), delete: () => run(sb.from('items').delete().eq('id', id)) }),
    onSnapshot(next, err) { cb = next; load().catch(err); document.addEventListener('visibilitychange', () => { if (!document.hidden) load().catch(() => {}); }); },
  };
} };

/* ---- fotoğraflar ---- */
const box = () => sb.storage.from('pano'), urls = new Map();
window.yilimPhoto = {
  url(id) {
    const old = urls.get(id); if (old && old.until > Date.now()) return old.p;
    const p = box().createSignedUrl(id, 3600).then(({ data, error }) => { if (error) { urls.delete(id); throw error; } return data.signedUrl; });
    urls.set(id, { p, until: Date.now() + 3e6 }); return p;
  },
  async blob(id) { const { data, error } = await box().download(id); if (error) throw error; return data; },
};
const assets = {
  async upload(blob) { const id = `${user.id}/${crypto.randomUUID()}.jpg`, { error } = await box().upload(id, blob, { contentType: 'image/jpeg' }); if (error) throw error; return { id }; },
  async delete(id) { const { error } = await box().remove([id]); if (error) throw error; },
};

/* ---- tarama ---- */
const setAi = async ok => { const { error } = await sb.rpc('set_ai_consent', { ok }); if (error) throw fail('upstream_error'); consent = ok; };
const askAi = () => new Promise(done => {
  const d = $('ai'); d.showModal(); const end = v => { d.onclose = null; d.close(); done(v); };
  $('aiyes').onclick = () => end(true); $('aino').onclick = () => end(false); d.onclose = () => done(false);
});
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
const call = async (name, body, signal) => {
  const { data: { session: s } } = await sb.auth.getSession(); if (!s) throw fail('session_expired');
  const r = await fetch(`${YILIM.url}/functions/v1/${name}`, { method: 'POST', signal, headers: { authorization: `Bearer ${s.access_token}`, apikey: YILIM.key, 'content-type': 'application/json' }, body: JSON.stringify(body) })
    .catch(() => { throw fail(signal?.aborted ? 'cancelled' : 'upstream_error'); });
  const out = await r.json().catch(() => null); if (!r.ok || !out) throw fail(out?.code || 'upstream_error'); return out;
};
const sample = { limits: async () => ({ images: {} }), async json(ask, { signal, image } = {}) {
  if (!consent) { if (!await askAi()) throw fail('no_consent'); await setAi(true); }
  if (signal?.aborted) throw fail('cancelled');
  return call('scan', { ...ask, image: image ? await b64(image) : '' }, signal);
} };

const parts = { db, assets, sample, user: { id: async () => user.id } };
window.claude = { use: async name => { await session; return parts[name] || null; } };

/* ---- hesap ---- */
const msg = t => $('amsg').textContent = t;
const drawAcc = () => { $('amail').textContent = user.email || ''; $('aai').textContent = consent ? 'Açık. Eklediğin fotoğraflar hedefini anlamak için taranır.' : 'Kapalı. Fotoğrafların yapay zekâya gönderilmez.'; $('aaib').textContent = consent ? 'Taramayı kapat' : 'Taramayı aç'; };
$('account').onclick = () => { msg(''); drawAcc(); $('acc').showModal(); };
$('aclose').onclick = () => $('acc').close();
$('aout').onclick = () => sb.auth.signOut();
$('aaib').onclick = async () => { try { if (consent) await setAi(false); else if (await askAi()) await setAi(true); drawAcc(); } catch { msg('Değiştirilemedi, yeniden dene.'); } };
$('aexp').onclick = async () => {
  const all = [];
  for (let i = 0; ; i += 1000) { const { data, error } = await sb.from('items').select('id,data,updated_at').order('id').range(i, i + 999); if (error) return msg('İndirilemedi, yeniden dene.'); all.push(...data); if (data.length < 1000) break; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' })); a.download = 'yilim-verilerim.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('adel').onsubmit = async e => {
  e.preventDefault(); if ($('adelt').value.trim() !== 'SİL') return msg('Onay için büyük harflerle SİL yaz.');
  msg('Siliniyor'); try { await call('delete-account', { confirm: 'SİL' }); try { localStorage.clear(); } catch {} await sb.auth.signOut({ scope: 'local' }); location.reload(); } catch { msg('Silinemedi. Hesabın duruyor, yeniden dene.'); }
};
}
