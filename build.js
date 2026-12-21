// src/ dosyalarını ve kütüphaneleri tek bir dist/index.html ve ota/ içine gömer
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const safe = s => s.replace(/\/\/# sourceMappingURL=.*$/gm, '').replace(/<\/script/gi, '<\\/script');
const pkg = JSON.parse(r('package.json'));
const ver = pkg.version || '2.6.0';
const otaBoot = `window.OG_BUILT='${ver}';(function(){try{var L=localStorage;L.removeItem('og.ota.v');L.removeItem('og.ota.h');L.removeItem('og.ota.n');}catch(e){}})();`;

let html = r('src/index.html');
html = html.replace('/*CSS*/', () => r('src/style.css'))
  .replace('/*OTA_BOOT*/', () => otaBoot)
  .replace('/*HLS*/', () => safe(r('node_modules/hls.js/dist/hls.min.js')))
  .replace('/*MPEGTS*/', () => safe(r('node_modules/mpegts.js/dist/mpegts.js')))
  .replace('/*APP*/', () => safe(r('src/app.js')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), html);
fs.mkdirSync(path.join(__dirname, 'ota'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'ota/app.html'), html);
const nativeVer = ver;
fs.writeFileSync(path.join(__dirname, 'ota/version.json'), JSON.stringify({
  ver,
  native: nativeVer,
  apk: `https://github.com/10UR66/og-player/releases/download/v${nativeVer}/OG-Player-${nativeVer}.apk`,
  note: 'Dizi/film zaman cubugu (SeekBar) kumanda ve dokunmatik ileri/geri sarma duzeltmesi'
}, null, 2) + '\n');
console.log('dist/index.html & ota/app.html', (html.length / 1024).toFixed(0) + ' KB (v' + ver + ')');
