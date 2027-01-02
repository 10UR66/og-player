// src/ dosyalarını ve kütüphaneleri tek bir dist/index.html ve ota/ içine gömer
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const safe = s => s.replace(/\/\/# sourceMappingURL=.*$/gm, '').replace(/<\/script/gi, '<\\/script');
const pkg = JSON.parse(r('package.json'));
const ver = pkg.version || '2.6.0';
const otaBoot = `window.OG_BUILT='${ver}';(function(){try{var L=localStorage;L.removeItem('og.ota.v');L.removeItem('og.ota.h');L.removeItem('og.ota.n');${process.env.KISISEL ? "L.setItem('og.tvl','1');" : ''}}catch(e){}})();`;

let html = r('src/index.html');
html = html.replace('/*CSS*/', () => r('src/style.css') + r('src/pc.css') + r('src/home.css') + r('src/art.css'))
  .replace('/*OTA_BOOT*/', () => otaBoot)
  .replace('/*HLS*/', () => safe(r('node_modules/hls.js/dist/hls.min.js')))
  .replace('/*MPEGTS*/', () => safe(r('node_modules/mpegts.js/dist/mpegts.js')))
  .replace('/*APP*/', () => safe(r('src/logos.js') + r('src/app.js') + r('src/pc.js') + r('src/home.js')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), html);
if (fs.existsSync(path.join(__dirname, 'src/media'))) fs.cpSync(path.join(__dirname, 'src/media'), path.join(__dirname, 'dist/media'), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'ota'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'ota/app.html'), html);
const nativeVer = ver; /* güncelleme yeni APK/EXE ile yapılır */
fs.writeFileSync(path.join(__dirname, 'ota/version.json'), JSON.stringify({
  ver,
  native: nativeVer,
  apk: `https://raw.githubusercontent.com/10UR66/og-player/indir/OG-Player-${ver}.apk`,
  logo: false,
  note: 'Yeni açık mavi ana ekran, yeni simge, yeni oynatıcı, canlı yayın kaydı, yarıda kesilmeyen indirmeler'
}, null, 2) + '\n');
console.log('dist/index.html & ota/app.html', (html.length / 1024).toFixed(0) + ' KB (v' + ver + ')');
