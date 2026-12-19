#!/usr/bin/env node
// HDZ2a: harita düzenleyicinin yerel sunucusu (bağımlılıksız). www'yi sunar; düzenleyicinin "Kaydet"i haritanın yamasını
// www/harita-yama/<anahtar>.json'a yazar ve liste.json'u günceller. Yalnız 127.0.0.1'den dinler (docs/HARITA-YAMA.md).
// Kullanım: node araclar/harita-duzenleyici.mjs [--port 8765] [--acma]   (--acma: tarayıcıyı açma)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const WWW = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const YAMA = path.join(WWW, 'harita-yama');
const ANAHTAR = /^(tur-[A-Z]{2}(-[0-9]+)?|bolum-[0-9]+)$/;
const EN_COK = 5 * 1024 * 1024;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.wasm': 'application/wasm',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json',
};
const arg = process.argv.slice(2);
const pi = arg.indexOf('--port');
const istenenPort = pi >= 0 && Number.isInteger(Number(arg[pi + 1])) ? Number(arg[pi + 1]) : 8765;
const tarayiciAcilsin = !arg.includes('--acma');

function yanit(res, kod, govde) {
  res.writeHead(kod, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(govde));
}
function listeOku() {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(YAMA, 'liste.json'), 'utf8'));
    return Array.isArray(j.anahtarlar) ? j.anahtarlar.filter((a) => typeof a === 'string' && ANAHTAR.test(a)) : [];
  } catch { return []; }
}
function listeYaz(l) {
  fs.writeFileSync(path.join(YAMA, 'liste.json'), JSON.stringify({ anahtarlar: [...new Set(l)].sort() }, null, 2) + '\n');
}
const bosMu = (y) => !['tasi', 'sil', 'ekle'].some((k) => Array.isArray(y[k]) && y[k].length) && !(y.ayar && typeof y.ayar === 'object' && Object.keys(y.ayar).length);

// Yama kaydı: [durum kodu, gövde]. Yalnız geçerli anahtar; dosya yolu anahtardan kurulur, başka yol yazılmaz
function kaydet(g) {
  const anahtar = g && g.anahtar, yama = g && g.yama;
  if (typeof anahtar !== 'string' || !ANAHTAR.test(anahtar)) return [400, { ok: false, hata: 'geçersiz anahtar' }];
  if (!yama || typeof yama !== 'object' || Array.isArray(yama) || yama.surum !== 1 || (yama.anahtar !== undefined && yama.anahtar !== anahtar)
    || ['tasi', 'sil', 'ekle'].some((k) => yama[k] !== undefined && !Array.isArray(yama[k]))) return [400, { ok: false, hata: 'geçersiz yama' }];
  fs.mkdirSync(YAMA, { recursive: true });
  const dosya = path.join(YAMA, anahtar + '.json'), liste = listeOku().filter((a) => a !== anahtar);
  if (bosMu(yama)) { // boş yama: dosya silinir, listeden çıkar
    fs.rmSync(dosya, { force: true });
    listeYaz(liste);
    return [200, { ok: true, silindi: true }];
  }
  fs.writeFileSync(dosya, JSON.stringify(Object.assign({}, yama, { anahtar }), null, 2) + '\n');
  liste.push(anahtar);
  listeYaz(liste);
  return [200, { ok: true, dosya: 'harita-yama/' + anahtar + '.json' }];
}

const sunucu = http.createServer((req, res) => {
  let yol;
  try { yol = decodeURIComponent(new URL(req.url, 'http://yerel').pathname); } catch { return yanit(res, 400, { ok: false }); }
  if (req.method === 'GET' && yol === '/harita-yama/__sunucu') return yanit(res, 200, { ok: true });
  if (req.method === 'POST') {
    if (yol !== '/harita-yama/kaydet') return yanit(res, 404, { ok: false, hata: 'yol yok' });
    const parca = [];
    let boy = 0;
    req.on('data', (c) => {
      boy += c.length;
      if (boy > EN_COK) { if (!res.writableEnded) yanit(res, 413, { ok: false, hata: 'çok büyük' }); req.destroy(); } else parca.push(c);
    });
    req.on('end', () => {
      if (res.writableEnded) return;
      let g;
      try { g = JSON.parse(Buffer.concat(parca).toString('utf8')); } catch { return yanit(res, 400, { ok: false, hata: 'bozuk JSON' }); }
      try { const [kod, govde] = kaydet(g); yanit(res, kod, govde); } catch (e) { yanit(res, 500, { ok: false, hata: String(e && e.message) }); }
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return yanit(res, 405, { ok: false });
  const dosya = path.resolve(WWW, '.' + (yol.endsWith('/') ? yol + 'index.html' : yol));
  if (dosya !== WWW && !dosya.startsWith(WWW + path.sep)) return yanit(res, 403, { ok: false, hata: 'izin yok' });
  fs.stat(dosya, (h, st) => {
    if (h || !st.isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(dosya).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(dosya).pipe(res);
  });
});

function tarayiciAc(adres) {
  const [k, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', adres]]
    : process.platform === 'darwin' ? ['open', [adres]] : ['xdg-open', [adres]];
  try {
    const c = spawn(k, a, { stdio: 'ignore', detached: true, windowsVerbatimArguments: process.platform === 'win32' });
    c.on('error', () => {});
    c.unref();
  } catch { /* tarayıcı açılamadı: adres yukarıda yazılı */ }
}

// Port doluysa bir sonraki denenir (en çok 20)
function dinle(port, kalan) {
  const hata = (e) => {
    if (e.code === 'EADDRINUSE' && kalan > 0) { dinle(port + 1, kalan - 1); return; }
    console.error('Sunucu açılamadı: ' + e.message);
    process.exit(1);
  };
  sunucu.once('error', hata);
  sunucu.listen(port, '127.0.0.1', () => {
    sunucu.off('error', hata);
    const adres = `http://127.0.0.1:${sunucu.address().port}/harita-duzenle.html`;
    console.log('Harita düzenleyici hazır: ' + adres);
    console.log('Kapatmak için bu pencerede Ctrl+C.');
    if (tarayiciAcilsin) tarayiciAc(adres);
  });
}
dinle(istenenPort, istenenPort === 0 ? 0 : 20);
