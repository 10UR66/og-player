# OG Player

M3U ve Xtream listelerini oynatan, Android (APK) ve Windows (EXE) için tek kod tabanlı IPTV oynatıcı.
OG Player bir oynatıcıdır, içerik sağlamaz; yalnızca izleme hakkına sahip olduğun listeleri ekle.

## Özellikler
- Birden fazla liste: M3U bağlantısı, M3U dosyası, Xtream (canlı + film + dizi)
- Canlı TV, Filmler, Diziler ayrı bölümler; kategoriler; hızlı arama (Türkçe harf duyarsız); A–Z sıralama
- Favoriler ve "Devam et" (film/bölüm kaldığın yerden)
- Program rehberi (XMLTV, .gz desteği): satırda şimdi/sonra ve ilerleme çubuğu
- Oynatıcı: HLS (hls.js), MPEG-TS (mpegts.js) ve yerel oynatma; hata olursa otomatik motor değiştirme
- Kalite, ses, altyazı, hız, görüntü oranı, uyku zamanlayıcı, küçük pencere (PiP), tam ekran
- Klavye: Boşluk oynat/duraklat, ←/→ 10 sn, ↑/↓ ses, PageUp/PageDown kanal, F tam ekran, M sessiz
- Koyu / açık tema

## APK ve EXE'yi otomatik üretmek (önerilen, bilgisayara kurulum gerekmez)
1. github.com'da yeni bir **private** depo aç.
2. Bu klasörün içindekileri (`.github` klasörü dahil) depoya yükle.
3. Depoda **Actions → "OG Player derle (APK + EXE)" → Run workflow**.
4. 5–10 dakika sonra işin sayfasının altındaki **Artifacts** bölümünden indir:
   - `OG-Player-Android-APK` → içindeki `app-debug.apk` telefona kurulur ("bilinmeyen kaynaklara izin ver" gerekir)
   - `OG-Player-Windows-EXE` → `OG-Player-1.0.0.exe` kurulum gerektirmeden çalışır (imzasız olduğu için SmartScreen uyarısında "Yine de çalıştır")

## Kendi bilgisayarında derlemek
```
npm install
npm run build           # dist/index.html (tek dosya)
npm run electron        # Windows/masaüstünde dene
npm run dist:win        # Windows EXE (Windows'ta çalıştır)
npx cap add android && npx cap sync android   # sonra Android Studio ile aç
```
Android'de http (şifresiz) yayınlar için `AndroidManifest.xml` içindeki `<application>` etiketine
`android:usesCleartextTraffic="true"` eklenmelidir (GitHub iş akışı bunu otomatik yapar).

## Notlar
- `dist/index.html` tek başına tarayıcıda da açılır; ancak tarayıcılar CORS nedeniyle birçok sunucuya erişemez. Android ve Windows uygulamalarında bu sınır yoktur.
- Dosya yapısı: `src/` (arayüz ve mantık), `electron/` (Windows kabuğu), `.github/workflows/` (derleme), `assets/` ve `build/` (simgeler).


## Yenilikler (v1.2.0)
- **Android Gerçek Tam Ekran:** Bildirim çubuğu, gezinti tuşları ve kamera çentiği (cutout) otomatik gizlenir; görüntü varsayılan olarak tüm ekranı kaplar (`Tam` / `Doldur` / `16:9`).
- **Dokunmatik Kontrol:** Ekrana tek dokunuşla alt/üst kontrol barı açılır, ikinci dokunuşta anında gizlenir.
- **Donma Önleyici Akış Motoru:** Android'de donanım hızlandırmalı `hls.js` / `mpegts.js`, yerel CORS akış köprüsü ve yüksek tampon (`Tampon: Yüksek / Normal / Düşük` + oynatıcı içinden `m3u8` / `ts` geçişi).

## TV kutusu / Android TV / Windows (v1.1.0+)
- Canlı TV geniş ekranda 3 bölmelidir: kategoriler | kanallar | sağda önizleme + yayın akışı.
- Kumanda / klavye: yön tuşları gezinir, OK tam ekran, Geri bir üst seviye, Kırmızı (veya F) favori, Yeşil (veya /) arama, Mavi A-Z sıralama.
- Tam ekranda canlı yayında Yukarı/Aşağı kanal değiştirir, filmde Sol/Sağ ±10 sn sarar, OK kontrolleri açar.
- Android TV için manifest (LEANBACK_LAUNCHER, banner) GitHub Actions içinde otomatik eklenir.

## Yenilikler (v3.4.2)
- Yeni ana ekran: Canlı TV ince kanal listesi ve arkada canlı önizleme, Filmler ve Diziler kavisli kartlarla
- Kanal arama, Listeler > Düzenle, yenilenen film/dizi, Ayarlar ve İndirilenler sayfaları
- Android uygulaması yatay açılır

## İndir (son sürüm)
- [Android (telefon ve TV kutusu)](https://raw.githubusercontent.com/10UR66/og-player/indir/OG-Player.apk)
- [Windows](https://raw.githubusercontent.com/10UR66/og-player/indir/OG-Player.exe)

## Yenilikler (v3.6.2)
- Yeni eklenenler bölümü: son 7 günde gelen film, dizi ve kanallar
- Listeler kendiliğinden yenilenir (varsayılan 8 saatte bir)
- Televizyonda afişler üç sıra

### v3.5.2
- Telefon ve TV kutusu için yeni Tüm kanallar, Filmler ve Diziler sayfaları
- Uygulama tam ekran çalışır, çıkmadan önce sorar
