// Arayüz (main.js) ile Supabase arasındaki katman: giriş, kayıtlar, fotoğraflar, tarama.
{
const $ = i => document.getElementById(i), TERMS = '2026-12';
const sb = supabase.createClient(YILIM.url, YILIM.key, { auth: { flowType: 'pkce' } });
const fail = code => ({ code });
let user = null, opened;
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
$('ggoogle').hidden = !YILIM.google;
$('ggoogle').onclick = async () => {
  if (!$('gterms').checked) { $('gmsg').textContent = 'Önce yaş ve aydınlatma kutusunu işaretle.'; return $('gterms').focus(); }
  try { localStorage.yilimTerms = TERMS; } catch {}
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  if (error) $('gmsg').textContent = 'Google girişi açılamadı. E-postayla dene.';
};
async function enter(u) {
  if (user) return;
  user = u;
  const { data, error } = await sb.from('profiles').select('terms_version').maybeSingle();
  if (error) { user = null; $('gwait').firstElementChild.textContent = 'Sunucuya ulaşılamadı. Sayfayı yenile.'; return gate(false); }
  if (data?.terms_version !== TERMS) {
    let seen; try { seen = localStorage.yilimTerms; } catch {}
    if (seen !== TERMS || (await sb.rpc('accept_terms', { version: TERMS })).error) { user = null; await sb.auth.signOut(); return gate(true); }
  }
  $('gate').hidden = true; opened(u);
}
sb.auth.onAuthStateChange((event, s) => setTimeout(() => {
  if (s?.user) enter(s.user); else if (user) forget().then(() => location.reload()); else if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') gate(true);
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
// Bir kez inen fotoğraf bu cihazda saklanır; ücretsiz aktarım kotasını korur.
const box = () => sb.storage.from('pano'), urls = new Map(), PICS = 'yilim-foto';
const pics = () => caches.open(PICS).catch(() => null), at = id => new URL('foto/' + id, location.href).href;
const photo = async id => {
  const c = await pics(), old = await c?.match(at(id)); if (old) return old.blob();
  const { data, error } = await box().download(id); if (error) throw error;
  await c?.put(at(id), new Response(data)).catch(() => {}); return data;
};
window.yilimPhoto = {
  blob: photo,
  url(id) { if (!urls.has(id)) { const p = photo(id).then(b => URL.createObjectURL(b)); p.catch(() => urls.delete(id)); urls.set(id, p); } return urls.get(id); },
};
const forget = () => caches.delete(PICS).catch(() => {});
const assets = {
  async upload(blob) { const id = `${user.id}/${crypto.randomUUID()}.jpg`, { error } = await box().upload(id, blob, { contentType: 'image/jpeg' }); if (error) throw error; await (await pics())?.put(at(id), new Response(blob)).catch(() => {}); return { id }; },
  async delete(id) { const { error } = await box().remove([id]); if (error) throw error; await (await pics())?.delete(at(id)); },
};

/* ---- tarama: fotoğraf cihazdan çıkmaz ---- */
let scanOn = false; try { scanOn = localStorage.yilimScan === '1'; } catch {}
const setScan = on => { scanOn = on; try { localStorage.yilimScan = on ? '1' : '0'; } catch {} if (!on) { worker?.terminate(); worker = null; caches.delete('yilim-model-1').catch(() => {}); } };
const askScan = () => new Promise(done => {
  const d = $('ai'); d.showModal(); const end = v => { d.onclose = null; d.close(); done(v); };
  $('aiyes').onclick = () => end(true); $('aino').onclick = () => end(false); d.onclose = () => done(false);
});
let worker = null, turn = 0;
const look = (blob, signal) => new Promise((ok, no) => {
  worker ??= new Worker('scan-worker.js'); const id = ++turn, w = worker;
  const end = f => { w.removeEventListener('message', on); w.removeEventListener('error', bad); signal?.removeEventListener('abort', stop); f(); };
  const on = ({ data: m }) => { if (m.bytes) { const b = document.querySelector('#sbody progress'); if (b) b.value = Math.min(.98, m.bytes / 4.1e7); } else if (m.id === id) end(() => m.error ? no(fail('upstream_error')) : ok(m.p)); };
  const bad = () => { worker = null; end(() => no(fail('upstream_error'))); }, stop = () => end(() => no(fail('cancelled')));
  w.addEventListener('message', on); w.addEventListener('error', bad); signal?.addEventListener('abort', stop); w.postMessage({ id, blob });
});
const sample = { limits: async () => ({ images: {} }), async json(ask, { signal, image } = {}) {
  if (ask.text || ask.note) return yilimGoals.fromText(ask.text || ask.note);
  if (!scanOn) { if (!await askScan()) throw fail('no_consent'); setScan(true); }
  if (signal?.aborted) throw fail('cancelled');
  return yilimGoals.fromPhoto(await look(image, signal));
} };

const parts = { db, assets, sample, user: { id: async () => user.id } };
window.claude = { use: async name => { await session; return parts[name] || null; } };

/* ---- hesap ---- */
const call = async (name, body) => {
  const { data: { session: s } } = await sb.auth.getSession(); if (!s) throw fail('session_expired');
  const r = await fetch(`${YILIM.url}/functions/v1/${name}`, { method: 'POST', headers: { authorization: `Bearer ${s.access_token}`, apikey: YILIM.key, 'content-type': 'application/json' }, body: JSON.stringify(body) })
    .catch(() => { throw fail('upstream_error'); });
  const out = await r.json().catch(() => null); if (!r.ok || !out) throw fail(out?.code || 'upstream_error'); return out;
};

const msg = t => $('amsg').textContent = t;
const drawAcc = () => { $('amail').textContent = user.email || ''; $('aai').textContent = scanOn ? 'Açık. Fotoğraflar bu cihazda taranır, tarama için hiçbir yere gönderilmez.' : 'Kapalı. Bu cihazda fotoğraf taranmaz.'; $('aaib').textContent = scanOn ? 'Taramayı kapat' : 'Taramayı aç'; };
$('account').onclick = () => { msg(''); drawAcc(); $('acc').showModal(); };
$('aclose').onclick = () => $('acc').close();
$('aout').onclick = () => sb.auth.signOut();
$('aaib').onclick = async () => { if (scanOn) setScan(false); else if (await askScan()) setScan(true); drawAcc(); };
$('aexp').onclick = async () => {
  const all = [];
  for (let i = 0; ; i += 1000) { const { data, error } = await sb.from('items').select('id,data,updated_at').order('id').range(i, i + 999); if (error) return msg('İndirilemedi, yeniden dene.'); all.push(...data); if (data.length < 1000) break; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' })); a.download = 'yilim-verilerim.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('adel').onsubmit = async e => {
  e.preventDefault(); if ($('adelt').value.trim() !== 'SİL') return msg('Onay için büyük harflerle SİL yaz.');
  msg('Siliniyor'); try { await call('delete-account', { confirm: 'SİL' }); try { localStorage.clear(); } catch {} await forget(); await sb.auth.signOut({ scope: 'local' }); location.reload(); } catch { msg('Silinemedi. Hesabın duruyor, yeniden dene.'); }
};
}
