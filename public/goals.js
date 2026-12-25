// Fotoğraf grubundan ya da yazılan cümleden hedef önerileri. Hem tarayıcıda hem testte çalışır.
{
const c = (title, target, unit) => ({ title, kind: 'count', target, unit, steps: [] });
const h = (title, target) => ({ title, kind: 'habit', target, unit: 'gün', steps: [] });
const s = (title, ...steps) => ({ title, kind: 'steps', target: 0, unit: '', steps });
// seen: gördüğü şey, ask: birden çok anlamı varsa soru, goals: olası hedefler, words: cümlede aranan kökler
const groups = {
  book: { seen: 'kitaplar', goals: [c('Daha çok kitap oku', 12, 'kitap')], words: ['kitap', 'roman', 'okuma'] },
  study: { seen: 'ders ve notlar', ask: 'Bu çalışma masası senin için ne demek?', goals: [h('Düzenli ders çalış', 4), s('Sınava hazırlan', 'Konu listesini çıkar', 'Haftalık plan yap', 'Eksik konuları bitir', 'Deneme çöz'), h('Yeni bir dil çalış', 4)], words: ['ders', 'sınav', 'dil', 'ingilizce', 'korece', 'almanca', 'fransızca', 'ispanyolca', 'yks', 'kpss', 'ales', 'yds'] },
  grad: { seen: 'mezuniyet', ask: 'Mezuniyet mi, yeni bir okul mu?', goals: [s('Mezun ol', 'Kalan dersleri listele', 'Bitirme projesini tamamla', 'Mezuniyet belgelerini hazırla'), s('Yeni bir okula başvur', 'Bölümleri araştır', 'Şartları listele', 'Belgeleri hazırla', 'Başvuruyu gönder')], words: ['mezun', 'diploma', 'üniversite', 'yüksek lisans', 'erasmus', 'okula'] },
  code: { seen: 'bilgisayar başında çalışma', ask: 'Bilgisayar başında ne yapmak istiyorsun?', goals: [s('Kendi projemi bitir', 'Fikri bir cümleyle yaz', 'İlk sürümü çıkar', 'Birine denet', 'Yayınla'), h('Teknik becerimi geliştir', 3), s('Yeni bir iş veya staj bul', 'CV’yi güncelle', 'Hedef şirketleri listele', 'Başvuruları gönder', 'Görüşmeye hazırlan')], words: ['yazılım', 'kod', 'proje', 'program', 'uygulama'] },
  career: { seen: 'iş ortamı', ask: 'İş hayatında ne istiyorsun?', goals: [s('Yeni bir iş veya staj bul', 'CV’yi güncelle', 'Hedef şirketleri listele', 'Başvuruları gönder', 'Görüşmeye hazırlan'), s('Terfi al', 'Beklentiyi yöneticinle konuş', 'Başarılarını yaz', 'Görüşme iste'), s('Kendi işimi kur', 'Fikri test et', 'İlk müşteriyi bul', 'Maliyeti çıkar')], words: ['staj', 'kariyer', 'terfi', 'girişim', 'iş bul', 'iş değiş', 'yeni iş', 'yeni bir iş', 'cv'] },
  stage: { seen: 'sahne ve konuşma', goals: [c('Topluluk önünde konuş', 4, 'konuşma')], words: ['konuşma', 'sunum', 'sahne'] },
  money: { seen: 'para', ask: 'Parayla ilgili hedefin hangisi?', goals: [c('Para biriktir', 10000, 'lira'), h('Harcamalarımı yaz', 5), s('Borçlarımı düzenle', 'Bütün borçları listele', 'Aylık ödeme planı yap', 'İlk borcu kapat')], words: ['para', 'birik', 'lira', 'tasarruf', 'borç', 'bütçe', ' tl'] },
  home: { seen: 'ev', ask: 'Evle ilgili ne istiyorsun?', goals: [s('Kendi evime çık', 'Bütçeyi belirle', 'Semtleri gez', 'Evi bul', 'Taşın'), s('Odamı yenile', 'Fazlalıkları ayır', 'Düzeni çiz', 'Eksikleri al'), h('Evimi düzenli tut', 3)], words: ['ev', 'eve', 'evim', 'oda', 'taşın', 'dekor'] },
  car: { seen: 'araba', ask: 'Araba mı, ehliyet mi?', goals: [s('Ehliyet al', 'Kursa yazıl', 'Yazılı sınavı geç', 'Direksiyon derslerini bitir', 'Sınavı geç'), c('Araba için biriktir', 50000, 'lira')], words: ['araba', 'ehliyet', 'otomobil', 'direksiyon'] },
  city: { seen: 'bir şehir', ask: 'Bu şehri gezmek mi istiyorsun, orada yaşamak mı?', goals: [s('Bu şehre git', 'Bütçeyi çıkar', 'Pasaport ve vizeye bak', 'Bileti al', 'Konaklamayı ayarla'), s('Yurt dışında oku veya çalış', 'Ülke ve programları araştır', 'Dil şartını tamamla', 'Belgeleri hazırla', 'Başvur'), c('Yeni şehirler gez', 4, 'şehir')], words: ['şehir', 'yurt dışı', 'yurtdışı', 'paris', 'roma', 'londra', 'seul', 'gez', 'avrupa', 'kore', 'japonya', 'italya'] },
  flight: { seen: 'yolculuk', ask: 'Nasıl bir yolculuk düşünüyorsun?', goals: [c('Seyahat et', 3, 'seyahat'), s('İlk yurt dışı gezimi yap', 'Pasaport çıkar', 'Ülkeyi seç', 'Bütçeyi ayır', 'Bileti al')], words: ['uçak', 'seyahat', 'yolculuk', 'pasaport', 'bilet'] },
  beach: { seen: 'deniz ve tatil', goals: [s('Deniz tatiline çık', 'Tarihi seç', 'Bütçeyi ayır', 'Konaklamayı ayarla', 'Bileti al')], words: ['deniz', 'tatil', 'plaj'] },
  nature: { seen: 'doğa', goals: [c('Doğada gün geçir', 12, 'gün')], words: ['doğa', 'kamp', 'dağ', 'orman', 'yürüyüş'] },
  gym: { seen: 'spor', goals: [h('Düzenli hareket et', 3)], words: ['spor', 'egzersiz', 'pilates', 'hareket'] },
  run: { seen: 'koşu ayakkabısı', ask: 'Koşu mu, yürüyüş mü?', goals: [h('Koşuya çık', 2), h('Yürüyüşe çık', 4)], words: ['koş', 'maraton'] },
  yoga: { seen: 'yoga veya meditasyon', goals: [h('Yoga yap', 3)], words: ['yoga', 'meditasyon', 'nefes'] },
  bike: { seen: 'bisiklet', goals: [h('Bisiklete bin', 2)], words: ['bisiklet'] },
  swim: { seen: 'yüzme havuzu', ask: 'Yüzme öğrenmek mi, düzenli yüzmek mi?', goals: [h('Yüzmeye git', 2), s('Yüzme öğren', 'Kurs bul', 'Kayıt ol', 'İlk 5 dersi tamamla')], words: ['yüz', 'havuz'] },
  ball: { seen: 'bir spor dalı', goals: [h('Sevdiğim sporu yap', 2)], words: ['tenis', 'voleybol', 'basketbol', 'futbol', 'badminton'] },
  cook: { seen: 'yemek ve mutfak', goals: [c('Yeni tarifler dene', 24, 'tarif')], words: ['yemek', 'tarif', 'mutfak', 'pişir'] },
  cafe: { seen: 'kahve molası', ask: 'Bu kahve sana neyi anlatıyor?', goals: [h('Kendime vakit ayır', 2), c('Arkadaşlarımla buluş', 24, 'buluşma'), s('Kendi kafemi aç', 'Maliyeti çıkar', 'Yer araştır', 'Menüyü dene')], words: ['kahve', 'kafe', 'mola', 'kendime vakit'] },
  music: { seen: 'müzik', goals: [h('Enstrüman çalış', 3)], words: ['müzik', 'gitar', 'piyano', 'keman', 'enstrüman', 'şarkı'] },
  art: { seen: 'sanat', ask: 'Sanatla nasıl vakit geçirmek istiyorsun?', goals: [h('Çizim veya resim yap', 2), c('Sergi ve müze gez', 12, 'gezi')], words: ['resim', 'çiz', 'sanat', 'müze', 'sergi', 'boya'] },
  photo: { seen: 'fotoğrafçılık', goals: [h('Fotoğraf çek', 2)], words: ['fotoğraf', 'kamera', 'video'] },
  plant: { seen: 'bitkiler ve çiçekler', goals: [h('Bitkilerime bak', 2)], words: ['bitki', 'çiçek', 'bahçe'] },
  pet: { seen: 'bir hayvan dostu', ask: 'Sahiplenmek mi, birlikte vakit geçirmek mi?', goals: [s('Bir dost sahiplen', 'Evdekilerle konuş', 'Aylık masrafı hesapla', 'Barınağı ziyaret et', 'Sahiplen'), h('Dostumla vakit geçir', 5), c('Barınağa gönüllü git', 6, 'ziyaret')], words: ['kedi', 'köpek', 'sahiplen', 'barınak'] },
  people: { seen: 'birlikte geçirilen vakit', goals: [c('Sevdiklerimle buluş', 24, 'buluşma')], words: ['arkadaş', 'aile', 'buluş', 'sevdik'] },
  craft: { seen: 'el işi', goals: [c('El emeği bir şey bitir', 6, 'parça')], words: ['örgü', 'dikiş', 'seramik', 'el işi'] },
  rest: { seen: 'dinlenme', goals: [h('Kendime dinlenme zamanı ayır', 2)], words: ['dinlen', 'uyku', 'bakım'] },
};
const low = t => String(t).toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const none = { sure: 0, seen: '', question: '', goals: [] };

// p: { grup: olasılık }. Eşikler README'deki ölçümden geldi.
function fromPhoto(p) {
  const top = Object.entries(p).filter(([k]) => groups[k]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (!top.length || p.none > .5) return { ...none, question: 'Bunu tanıyamadım. Bu fotoğraf senin için neyi anlatıyor?' };
  const [k, v] = top[0], g = groups[k];
  if (v >= .8) return { sure: g.goals.length > 1 ? .5 : v, seen: g.seen, question: g.ask || '', goals: g.goals };
  // Olasılığı çok düşük grupları seçenek diye gösterme.
  const near = top.filter(([, x]) => x >= .05);
  if (near.length < 2) return { sure: v / 2, seen: '', question: g.ask || 'Bunu mu anlatıyor?', goals: g.goals };
  return { sure: v / 2, seen: '', question: 'Hangisine daha yakın?', goals: near.map(([x]) => groups[x].goals[0]) };
}

// "haftada 3 gün koşu", "24 kitap okumak istiyorum", "5.000 lira biriktir" gibi cümleler
function fromText(text) {
  const t = ' ' + low(text) + ' ', name = String(text).replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').slice(0, 80);
  if (!name) return none;
  const nums = { bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, on: 10, yirmi: 20 };
  const word = '(\\d[\\d.]*|' + Object.keys(nums).join('|') + ')', val = x => nums[x] ?? +x.replace(/\./g, '');
  const wk = t.match(new RegExp('haftada (?:en az )?' + word + ' (?:gün|kez|kere|defa)')) || (/(her gün|günlük)/.test(t) && [0, '7']);
  const title = name[0].toLocaleUpperCase('tr') + name.slice(1);
  if (wk) return { ...none, sure: 1, goals: [h(title, Math.min(7, Math.max(1, val(wk[1]))))] };
  const n = t.match(new RegExp(' ' + word + ' (?:yeni |farklı |tane |bin )?(kitap|lira|tl|euro|dolar|şehir|ülke|tarif|film|konser|sergi|müze|kilometre|km|proje|sertifika|kurs|makale|kez|kere|defa|gün)'));
  if (n) return { ...none, sure: 1, goals: [c(title, val(n[1]) * (/ bin /.test(n[0]) ? 1000 : 1), n[2] === 'tl' ? 'lira' : n[2] === 'km' ? 'kilometre' : n[2])] };
  // En uzun eşleşen kök kazanır; hedefin türü oradan, adı kullanıcıdan gelir.
  let best = null;
  for (const g of Object.values(groups)) for (const w of g.words) if ((t.includes(' ' + w.trim()) && (w.length > 2 || t.includes(' ' + w.trim() + ' '))) && (!best || w.length > best.w.length)) best = { g, w };
  return { ...none, sure: 1, goals: [{ ...(best ? best.g.goals[0] : s('')), title }] };
}
// Metin vektörleriyle görüntü vektörünü karşılaştırır: her grupta en yakın cümle, sonra softmax.
function score(v, texts, keys) {
  const d = v.length, len = Math.hypot(...v), best = {};
  keys.forEach((k, i) => { let x = 0; for (let j = 0; j < d; j++) x += v[j] * texts[i * d + j]; x = 100 * x / len; if (!(best[k] >= x)) best[k] = x; });
  const m = Math.max(...Object.values(best)), e = Object.entries(best).map(([k, x]) => [k, Math.exp(x - m)]), t = e.reduce((a, x) => a + x[1], 0);
  return Object.fromEntries(e.map(([k, x]) => [k, x / t]));
}
globalThis.yilimGoals = { groups, fromPhoto, fromText, score };
}
