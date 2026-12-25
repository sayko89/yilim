# Yılım

Vizyon panosuna eklenen fotoğraftan hedefi tahmin eden, emin değilse soran ve hedefi yıl boyunca takip edilen bir panoya çeviren planlayıcı. Öğrenci ve çalışan kadınlar için. Ücretli hiçbir servis kullanmıyor.

## Parçalar

- `public/index.html` ve `public/main.js`: arayüz. Pano, hedefler, başvurular, haftalık plan.
- `public/backend.js`: arayüz ile Supabase arasındaki katman. Giriş, kayıt okuma ve yazma, fotoğraf yükleme burada.
- `public/scan-worker.js` ve `public/model/`: fotoğrafı kullanıcının cihazında tanıyan TinyCLIP modeli.
- `public/goals.js`: tanınan şeyi veya yazılan cümleyi hedef önerisine çeviren kurallar.
- `supabase/migrations/`: tablolar, erişim kuralları (RLS), fotoğraf deposu.
- `supabase/functions/delete-account`: önce fotoğrafları, sonra hesabı siler.

## Bir fotoğraf eklenince ne oluyor?

1. Tarayıcı fotoğrafı küçültüp kişinin kapalı klasörüne yükler (`<kullanıcı id>/<dosya>.jpg`). Panoyu başka cihazda da görmek için bu gerekli.
2. İlk seferde yaklaşık 55 MB'lık tarama aracı iner, sonra cihazda saklanır.
3. Model fotoğrafı 29 grupla karşılaştırır (kitap, şehir, spor, ev...). Tarama için fotoğraf hiçbir yere gitmez.
4. Olasılık 0,8 ve üstündeyse ve grubun tek anlamı varsa hedefi önerir. Değilse soru sorup seçenek gösterir.
5. Onaylanan hedef `items` tablosuna yazılır. RLS herkese yalnızca kendi satırlarını verir.

## Neden API yerine küçük bir model?

İlk sürümde fotoğrafı Claude API'ye gönderiyorduk. Her tarama ücretliydi ve fotoğraf yurt dışına çıkıyordu. TinyCLIP (MIT lisansı) ikisini de çözdü. Karşılığında yalnızca önceden tanımladığımız grupları tanıyor; fotoğraftaki ince ayrıntıyı anlamıyor.

Caltech-256 ve bir iç mekân veri setinden 886 fotoğrafla ölçtük:

| Model | İlk tahmin | İlk 3 tahmin |
| --- | --- | --- |
| TinyCLIP 8M, int8 | %72 | %89 |
| TinyCLIP 40M, int8 (kullandığımız) | %82 | %95 |

Grupların cümlelerini bu veri setlerindeki sınıfları bilerek yazdık, bu yüzden gerçek vizyon panolarında sonuç daha düşük çıkabilir.

## Çalıştırma

    npm install
    npm test
    npm run dev

`public/config.js` içinde Supabase adresi ve publishable anahtar var. Bu ikisi gizli değildir.

## Yayına alma

    npx supabase link --project-ref oimubocbptjazhlrvfwt
    npx supabase db push
    npx supabase functions deploy delete-account

Supabase'de Authentication > URL Configuration altına site adresi eklenmeli. Depo Vercel'e bağlanınca ayarlar `vercel.json` dosyasından gelir.

## Bilinen eksikler

- Supabase projesi kuruldu ama giriş ve kayıt akışı gerçek kullanıcıyla henüz denenmedi. Testler yerel veritabanı ve sahte sunucuyla çalışıyor.
- Model yalnızca bilgisayardaki Chromium'da denendi, telefonlarda ve Safari'de denenmedi.
- Supabase'in hazır e-posta servisi az e-posta gönderiyor. Çok kullanıcı gelmeden Google girişi açılmalı (`config.js` içinde `google: true`).
- Supabase ücretsiz planda proje bir hafta kullanılmazsa duraklıyor. Fotoğraf alanı 1 GB, bu yüzden fotoğraflar 800 piksele küçültülüyor ve kişi başı sınır 20.
- `gizlilik.html` taslak. Sarı alanlar doldurulmalı ve bir hukukçu bakmalı.
