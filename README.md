# Yılım

Vizyon panosuna eklenen fotoğraftan hedefi tahmin eden, emin değilse soran ve hedefi yıl boyunca takip edilen bir panoya çeviren planlayıcı. Öğrenci ve çalışan kadınlar için.

## Parçalar

- `public/index.html` ve `public/main.js`: arayüz. Pano, hedefler, başvurular, haftalık plan.
- `public/backend.js`: arayüz ile Supabase arasındaki katman. Giriş, kayıt okuma ve yazma, fotoğraf yükleme burada.
- `supabase/migrations/`: tablolar, erişim kuralları (RLS), fotoğraf deposu, aylık tarama sınırı.
- `supabase/functions/scan`: fotoğrafı Claude'a gönderir. İstem ve API anahtarı yalnızca sunucuda.
- `supabase/functions/delete-account`: önce fotoğrafları, sonra hesabı siler.

## Bir fotoğraf eklenince ne oluyor?

1. Tarayıcı fotoğrafı küçültüp kişinin kapalı klasörüne yükler (`<kullanıcı id>/<dosya>.jpg`).
2. İlk seferde yapay zekâ taraması için ayrıca onay istenir.
3. `scan` fonksiyonu oturumu doğrular, `use_scan()` ile onayı ve sınırı kontrol eder, sonra Claude'a sorar.
4. Tahmin ekranda onaylanınca `items` tablosuna yazılır. RLS herkese yalnızca kendi satırlarını verir.

Sınır kişi başı ayda 20, bütün site için ayda 1000 tarama. `scan_limits` tablosundan değişir.

## Çalıştırma

    npm install
    npm test
    npm run dev

`public/config.js` içine Supabase adresini ve publishable anahtarı yaz. Bu ikisi gizli değildir.

## Yayına alma

    npx supabase link --project-ref PROJE
    npx supabase db push
    npx supabase secrets set ANTHROPIC_API_KEY=... SITE_URL=https://site-adresi
    npx supabase functions deploy scan
    npx supabase functions deploy delete-account

Supabase'de Authentication > URL Configuration altına site adresi eklenmeli. Ardından klasör Vercel'e bağlanır; ayarlar `vercel.json` içinde.

## Bilinen eksikler

- Gerçek Supabase projesinde ve gerçek Claude anahtarıyla henüz denenmedi. Testler yerel veritabanı ve sahte sunucuyla çalışıyor.
- Supabase'in hazır e-posta servisi çok az e-posta gönderiyor. Yayından önce kendi SMTP servisimiz bağlanmalı.
- `gizlilik.html` taslak. Sarı alanlar doldurulmalı ve bir hukukçu bakmalı.
- İki cihaz aynı anda açıksa değişiklik, sayfaya geri dönülünce görünüyor.
