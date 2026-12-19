// src/ dosyalarını ve kütüphaneleri tek bir dist/index.html içine gömer
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const safe = s => s.replace(/\/\/# sourceMappingURL=.*$/gm, '').replace(/<\/script/gi, '<\\/script');
let html = r('src/index.html');
html = html.replace('/*CSS*/', () => r('src/style.css'))
  .replace('/*HLS*/', () => safe(r('node_modules/hls.js/dist/hls.min.js')))
  .replace('/*MPEGTS*/', () => safe(r('node_modules/mpegts.js/dist/mpegts.js')))
  .replace('/*APP*/', () => safe(r('src/app.js')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
