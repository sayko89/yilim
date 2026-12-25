<p align="center">
  <a href="https://yilim-ten.vercel.app"><img src="docs/gorsel/banner.webp" alt="Çiçek, Paris, kahve, kitap, kedi ve deniz fotoğrafları panoya düşüyor; ortada Yılım yazısı ve dolan bir kitap hedefi" width="100%"></a>
</p>

<p align="center">
  <b>Vizyon panona fotoğraf ekle, Yılım ondan bir hedef çıkarsın.</b><br>
  <i>Emin değilse sorar. Hedefini de bütün yıl seninle birlikte takip eder. Öğrenci ve çalışan kadınlar için.</i>
</p>

<p align="center">
  <a href="https://yilim-ten.vercel.app"><img alt="Canlı: panonu aç" src="https://img.shields.io/badge/canl%C4%B1-panonu%20a%C3%A7-8a1f43?style=flat-square&labelColor=3b2430"></a>
  <img alt="Fotoğraf cihazında taranır" src="https://img.shields.io/badge/foto%C4%9Fraf-cihaz%C4%B1nda%20taran%C4%B1r-d6456f?style=flat-square&labelColor=3b2430">
  <img alt="Tarama ücreti: 0 TL" src="https://img.shields.io/badge/tarama-0%20TL-e58aa4?style=flat-square&labelColor=3b2430">
  <img alt="Testler: 12 geçti" src="https://img.shields.io/badge/testler-12%20ge%C3%A7ti-5b469e?style=flat-square&labelColor=3b2430">
</p>

<p align="center">
  <a href="#-bir-fotoğraf-bir-hedef">Nasıl kullanılır?</a> &nbsp;·&nbsp;
  <a href="#-neler-var">Neler var?</a> &nbsp;·&nbsp;
  <a href="#-perde-arkası">Perde arkası</a> &nbsp;·&nbsp;
  <a href="#️-kendi-bilgisayarında-çalıştır">Çalıştır</a> &nbsp;·&nbsp;
  <a href="#️-bilinen-eksikler">Eksikler</a>
</p>

<br>

Ocakta özenle hazırlanan vizyon panoları martta duvarda unutuluyor. Yılım bunun için var: o Paris fotoğrafı bir yapılacaklar listesine, o kitap yığını bir sayaca dönüşüyor.

## 📸 Bir fotoğraf, bir hedef

| 1. Ekle, tanısın | 2. Emin değilse sorsun |
| :---: | :---: |
| <img src="docs/gorsel/1-tani.gif" alt="Kitap fotoğrafı ekleniyor, uygulama Daha çok kitap oku hedefini öneriyor ve panoya çeviriyor" width="250"> | <img src="docs/gorsel/2-sor.gif" alt="Paris fotoğrafında uygulama gezmek mi yaşamak mı diye soruyor, yurt dışında okuma hedefi seçiliyor" width="250"> |
| "Daha çok kitap oku" mu? Evet, bu. | Paris'i gezmek mi, orada okumak mı? |
| **3. İlerledikçe işaretle** | **4. Moduna göre giydir** |
| <img src="docs/gorsel/3-takip.gif" alt="Kitap sayacı üçe çıkıyor, yurt dışı hedefinin iki adımı işaretleniyor" width="250"> | <img src="docs/gorsel/4-tema.gif" alt="Leopar, Puantiye, Ekose ve Gece temaları sırayla değişiyor" width="250"> |
| Üç kitap bitti, iki adım tamam. | Leopar, Puantiye, Ekose, Gece |

<sub>GIF'ler uygulamanın kendisinden çekildi. Defne ve kayıtları örnek; tahminleri gerçekten model yaptı.</sub>

## 🎀 Neler var?

<p align="center"><img src="docs/gorsel/genel.webp" alt="Defne'nin panosu: yılın kelimesi Cesaret, bugünün üç işi, staj başvurusuna 7 gün ve yedi fotoğraflı vizyon panosu" width="92%"></p>

- **Yılın kelimesi ve bugünün niyeti.** Panonu açınca ilk gördüğün şey kendi cümlen.
- **Bugün.** Derslerin veya sabit işlerin, en önemli üç iş ve yaklaşan son tarihler.
- **Vizyon panosu.** Fotoğrafları sürükle, döndür, çerçevele, aralarına not bırak.
- **Yıl panosu.** Her hedef kendine uyan şekilde takip edilir: sayarak, haftada belli gün ya da adım adım.
- **Başvurular ve yarışmalar.** Durum ve geri sayım.
- **Günün temelleri.** Su iç, 25 dakika ders, kendime 15 dakika. En fazla sekiz tane.
- **Desenli klasörler ve haftalık plan.**

<p align="center"><img src="docs/gorsel/takip.webp" alt="Yıl panosunda dört hedef kartı: çiçekler, kitaplar, yurt dışında okuma ve kendine vakit ayırma" width="78%"></p>

## 💌 Fotoğrafların sana ait

Tarama telefonunda veya bilgisayarında yapılır, bunun için fotoğraf hiçbir yapay zekâ servisine gönderilmez. Panonu başka cihazda da görebilmen için fotoğraf hesabındaki kapalı alana yüklenir. Verilerini istediğin an indirebilir, hesabını fotoğraflarıyla birlikte silebilirsin.

Yılım kimsenin bedeni veya görünüşü hakkında yorum yapmaz, kilo hedefi önermez.

## 🪄 Perde arkası

```mermaid
flowchart LR
    A["Fotoğraf"] --> B["TinyCLIP<br>cihazda çalışır"]
    B -->|"emin"| C["Hedefin bu mu?"]
    B -->|"emin değil"| D["Soru ve seçenekler"]
    D --> C
    C -->|"evet"| E["Yıl panosu"]
    E <--> F["Supabase<br>herkes yalnızca kendi verisini görür"]
```

- `public/index.html` ve `public/main.js`: arayüz. Pano, hedefler, başvurular, haftalık plan.
- `public/backend.js`: arayüz ile Supabase arasındaki katman. Giriş, kayıt okuma ve yazma, fotoğraf yükleme burada.
- `public/scan-worker.js` ve `public/model/`: fotoğrafı kullanıcının cihazında tanıyan TinyCLIP modeli.
- `public/goals.js`: tanınan şeyi veya yazılan cümleyi hedef önerisine çeviren kurallar.
- `supabase/migrations/`: tablolar, erişim kuralları (RLS), fotoğraf deposu.
- `supabase/functions/delete-account`: önce fotoğrafları, sonra hesabı siler.

Model fotoğrafı 29 grupla karşılaştırır (kitap, şehir, spor, ev...). Olasılık 0,8 ve üstündeyse ve grubun tek anlamı varsa hedefi önerir, değilse sorar. Bazen şaşırıyor: dağa karşı oturan kadın fotoğrafını yoga sandı. O yüzden onayını almadan hiçbir hedefi kaydetmiyor.

### Neden API yerine küçük bir model?

İlk tasarımda fotoğrafı Claude API'ye gönderecektik. Her tarama ücretli olacak, fotoğraf da ayrı bir yapay zekâ servisine gidecekti. TinyCLIP (MIT lisansı) ikisini de çözdü. Karşılığında yalnızca önceden tanımladığımız grupları tanıyor; fotoğraftaki ince ayrıntıyı anlamıyor.

Caltech-256 ve bir iç mekân veri setinden 886 fotoğrafla ölçtük:

| Model | İlk tahmin | İlk 3 tahmin |
| --- | --- | --- |
| TinyCLIP 8M, int8 | %72 | %89 |
| TinyCLIP 40M, int8 (kullandığımız) | %82 | %95 |

Grupların cümlelerini bu veri setlerindeki sınıfları bilerek yazdık, bu yüzden gerçek vizyon panolarında sonuç daha düşük çıkabilir.

## 🛠️ Kendi bilgisayarında çalıştır

    npm install
    npm test
    npm run dev

`public/config.js` içinde Supabase adresi ve publishable anahtar var. Bu ikisi gizli değildir.

### Yayına alma

    npx supabase link --project-ref oimubocbptjazhlrvfwt
    npx supabase db push
    npx supabase functions deploy delete-account

Supabase'de Authentication > URL Configuration altına site adresi eklenmeli. Depo Vercel'e bağlanınca ayarlar `vercel.json` dosyasından gelir.

## 🌧️ Bilinen eksikler

- Supabase projesi kuruldu ama giriş ve kayıt akışı gerçek kullanıcıyla henüz denenmedi. Testler yerel veritabanı ve sahte sunucuyla çalışıyor.
- Model yalnızca bilgisayardaki Chromium'da denendi, telefonlarda ve Safari'de denenmedi.
- Supabase'in hazır e-posta servisi az e-posta gönderiyor. Çok kullanıcı gelmeden Google girişi açılmalı (`config.js` içinde `google: true`).
- Supabase ücretsiz planda proje bir hafta kullanılmazsa duraklıyor. Fotoğraf alanı 1 GB, bu yüzden fotoğraflar 800 piksele küçültülüyor ve kişi başı sınır 20.
- `gizlilik.html` taslak. Sarı alanlar doldurulmalı ve bir hukukçu bakmalı.

## 🌷 Teşekkürler

Fotoğraflar, kamu malı olarak paylaşan fotoğrafçılardan: [liste ve kaynaklar](docs/fotograflar.md). Model [TinyCLIP](https://huggingface.co/wkcn/TinyCLIP-ViT-40M-32-Text-19M-LAION400M) (Microsoft, MIT). Yazı tipleri Cormorant Garamond ve Figtree (OFL).
