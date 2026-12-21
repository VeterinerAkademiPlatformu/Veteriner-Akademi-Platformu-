# Veterinerlik Çalışma

Kişisel veterinerlik çalışma uygulaması. GitHub Pages üzerinde çalışır,
Google ile giriş yapılır, ilerleme Firestore'da hesabına kaydedilir.

## Yayınlama (GitHub Pages)

1. Bu klasörün içeriğini GitHub deposunun köküne yükle (`index.html` kökte olmalı).
2. Depoda **Settings > Pages > Build and deployment > Source** kısmını
   **GitHub Actions** seç. `.github/workflows/pages.yml` her push'ta yayınlar.
3. Firebase Console > Authentication > Settings > Authorized domains listesine
   `kullaniciadin.github.io` alan adını ekle.
4. Firebase Console > Firestore Database > Kurallar sekmesine
   `firestore.rules` içeriğini yapıştırıp yayınla.

## Yeni konu ekleme (tam otomatik)

1. Ders notunu asistana at, hazır konu **JS dosyasını** al
   (görseller dosyanın içine gömülü gelir).
2. GitHub deposunda **Add file > Upload files** ile JS dosyasını
   deponun köküne at ve **Commit changes** de. Klasör seçmene,
   manifest'e satır eklemene, görsel ayırmana gerek yok.
3. Gerisi kendiliğinden olur: GitHub Actions dosyayı bulur,
   `topics/<ders>/` klasörüne taşır, gömülü görselleri
   `assets/images/` altına çıkarır, `topics/manifest.json`
   listesine ekler, bu değişiklikleri **otomatik commit eder**
   ve siteyi yayınlar. Birkaç dakika içinde konu, dersinin
   altında sitede görünür.

Aynı konuyu güncellemek istersen aynı `id` ile yeni JS atman
yeterli; eskisinin üzerine yazılır.

Konu dosyası alanları: `id` (benzersiz, küçük harf), `course` (ders adı),
`title`, `author`, `authorSub`, `intro`, `source`,
`sections` (her bölüm: [başlık, özet, tam metin, anahtar kelimeler]),
`images` (bölüm başlığına göre görsel listesi; `src` gömülü
`data:image/...;base64,...` olabilir, otomatik dosyaya çıkarılır),
`callouts`, `keywords`, `cases` (vaka modu), `quiz` (quiz modu).
Eksik alanlar (özet, anahtar kelime, tanıtım vb.) otomatik doldurulur.
Şablon: `topics/_ornek-konu.txt`.

## Klasörler

- `index.html` — giriş ekranı ve uygulama kabuğu
- `css/app.css` — tüm stiller
- `js/app.js` — uygulama çekirdeği
- `js/bootstrap.js` — giriş, konu yükleme, başlatma
- `js/storage.js` — kayıt katmanı (Firestore / yerel mod)
- `js/enhancements.js` — Bugün görevleri, sayaç baloncuğu, sunum tam ekranı
- `js/firebase-config.js` — Firebase web yapılandırması
- `topics/` — ders ve konu dosyaları
- `assets/images/` — görseller
- `scripts/auto-configure.mjs` — eklenen konu JS'ini otomatik yapılandırır
- `.github/workflows/pages.yml` — otomatik yapılandırma + commit + yayın

## Yerel test

Bir statik sunucuyla aç (örn. `python -m http.server`), adrese `?local=1`
eklersen giriş yapmadan, veriler bu cihazda saklanarak çalışır.
