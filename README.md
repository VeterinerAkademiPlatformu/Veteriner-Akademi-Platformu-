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

## Yeni konu ekleme

1. `topics/` altında ders klasörüne yeni bir dosya oluştur
   (örn. `topics/fizyoloji/hucre.js`). Şablon: `topics/_ornek-konu.txt`.
2. Dosya yolunu `topics/manifest.json` listesine ekle.
3. Görselleri `assets/images/` altına koy, konu dosyasında
   `"src": "assets/images/dosya.webp"` diye göster.
4. Push et, site kendiliğinden güncellenir.

Konu dosyası alanları: `id` (benzersiz, küçük harf), `course` (ders adı),
`title`, `author`, `authorSub`, `intro`, `source`,
`sections` (her bölüm: [başlık, özet, tam metin, anahtar kelimeler]),
`images` (bölüm başlığına göre görsel listesi), `callouts`,
`keywords`, `cases` (vaka modu), `quiz` (quiz modu).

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

## Yerel test

Bir statik sunucuyla aç (örn. `python -m http.server`), adrese `?local=1`
eklersen giriş yapmadan, veriler bu cihazda saklanarak çalışır.
