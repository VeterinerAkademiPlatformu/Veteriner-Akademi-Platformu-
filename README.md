# Veterinerlik Çalışma — Ayrıştırılmış Web Paketi

Bu paket, `veterinerlik-sitesi-ib (1).html` (~19,3 MB) tek dosyasının Base64 görsellerden ve Meta AI önizleme sarmalayıcılarından arındırılarak web sunucularına yüklenmeye hazır hâle getirilmiş sürümüdür.

## Klasör Yapısı

```text
veterinerlik-sitesi/
├── index.html                    # Temiz giriş dosyası
├── manifest.webmanifest          # PWA manifest dosyası
├── README.md                     # Bu açıklama dosyası
└── assets/
    ├── css/
    │   ├── main.css              # Tailwind v3.4.18 + tema + gece modu/PC düzeni
    │   └── components.css        # .vm-* bileşen stilleri
    ├── js/
    │   ├── storage-adapter.js    # Sunucusuz kullanım için localStorage adaptörü
    │   ├── pwa-install.js        # Ana ekrana ekleme (beforeinstallprompt) dinleyicisi
    │   └── app.js                # Ayrıştırılmış ana React/ES modül uygulaması
    ├── icons/
    │   └── icon.svg              # 512x512 uygulama ikonu
    ├── docs/
    │   └── OKU-BENI.txt          # Harici PDF dosyası için açıklama
    └── images/                   # 315 benzersiz görsel (.jpg / .webp / .png)
```

## Çalıştırma ve Yayınlama

- **Sunucuda yayınlama:** `veterinerlik-sitesi/` klasörünün *içindeki* dosya ve klasörleri doğrudan sitenin kök dizinine (ör. `public_html/`, GitHub Pages, Netlify, Vercel) yükle.
- **Bilgisayarda test etme:** `app.js` bir ES modülü (`type="module"`) olduğu için `index.html` dosyasını çift tıklayarak (`file://`) değil, yerel bir HTTP sunucusuyla açman gerekir:
  - Python ile: klasör içinde `python -m http.server 8000` çalıştırıp tarayıcıda `http://localhost:8000` adresini aç.
  - Alternatif: VS Code **Live Server** eklentisi.

## Önemli Notlar

- **Sunucusuz veri kaydı (`storage-adapter.js`):** Uygulamadaki `bilgi_kayitlari`, `not_defteri`, `calisma_ilerleme`, `yildizlar`, `uygulama_ayarlari`, `arama_gecmisi`, `sinav_plani`, `sinavlar` ve `sunum_konumu` koleksiyonları `localStorage` üzerinde tarayıcıya özel olarak saklanır. İleride gerçek bir `/actions` backend sunucusuna bağlarsan `assets/js/storage-adapter.js` dosyasının ilk satırındaki `window.__VM_USE_LOCAL_STORAGE = true;` ayarını `false` yapabilirsin.
- **Görsel tekilleştirme:** Kaynak dosyadaki 317 gömülü görselden 315 benzersiz görsel çıkarıldı; `sayfa269_normal_adim_yayi` ve `sayfa271_normal_adim_yayi` birebir aynı içerikte oldukları için `sayfa254_adim_yayi.jpg` dosyasına yönlendirildi.
- **Eksik PDF:** Uygulamanın `fetch` ile çektiği `168a49cb7a804615-file3407808188623253068-nwcccqwc.pdf` dosyası kaynak HTML'in içinde gömülü değildi. PDF görüntüleyicinin çalışması için bu dosyayı aynı adla `assets/docs/` klasörüne ekle.
- **Yazı tipleri:** `main.css` içindeki Google Fonts (`Fraunces`, `Source Sans 3`) çevrimiçi yüklenir; çevrimdışı kullanımda sistem yedek yazı tipleri devreye girer.
- **Çevrimdışı PWA:** Mevcut kaynakta Service Worker (`sw.js`) bulunmadığı için bu pakete eklenmemiştir.
