// src/ dosyalarını ve kütüphaneleri tek bir dist/index.html ve ota/ içine gömer
const fs = require('fs'), path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const safe = s => s.replace(/\/\/# sourceMappingURL=.*$/gm, '').replace(/<\/script/gi, '<\\/script');
const pkg = JSON.parse(r('package.json'));
const ver = pkg.version || '2.6.0';
const otaBoot = `window.OG_BUILT='${ver}';(function(){try{if(window.__ogOta)return;var L=localStorage,v=L.getItem('og.ota.v');if(!v)return;
function c(a,b){a=a.split('.');b=b.split('.');for(var i=0;i<3;i++){var d=(+a[i]||0)-(+b[i]||0);if(d)return d}return 0}
function drop(){L.removeItem('og.ota.v');L.removeItem('og.ota.h');L.removeItem('og.ota.n')}
if(c(v,OG_BUILT)<=0){drop();return}
var n=+L.getItem('og.ota.n')||0;if(n>=3){drop();return}
L.setItem('og.ota.n',n+1);
var inj='<script>window.__ogOta=1;window.OG_NATIVE="'+OG_BUILT+'"<\\/script>';
function run(h){if(!h)return;document.open();document.write(h.replace('<head>','<head>'+inj));document.close()}
var lh=L.getItem('og.ota.h');if(lh){run(lh);return}
var rq=indexedDB.open('akistv',1);rq.onupgradeneeded=function(){if(!rq.result.objectStoreNames.contains('kv'))rq.result.createObjectStore('kv')};
rq.onsuccess=function(){try{var g=rq.result.transaction('kv').objectStore('kv').get('ota:html');g.onsuccess=function(){if(g.result)run(g.result)}}catch(e){}};}catch(e){}})();`;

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
const nativeVer = '2.6.0';
fs.writeFileSync(path.join(__dirname, 'ota/version.json'), JSON.stringify({
  ver,
  native: nativeVer,
  apk: `https://github.com/10UR66/og-player/releases/download/v${nativeVer}/OG-Player-${nativeVer}.apk`,
  note: 'Dizi/bolum Izle (Play) butonu kumanda odak ve OK tusu duzeltmesi'
}, null, 2) + '\n');
console.log('dist/index.html & ota/app.html', (html.length / 1024).toFixed(0) + ' KB (v' + ver + ')');
