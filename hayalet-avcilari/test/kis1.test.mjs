// KIS1: çevrimiçinde her ek oyuncu %25 daha çok hayalet getirir (22 Ara 2026). Çekirdek: tavan ve doğum hızı; tarayıcı: bölge kotası.
import assert from 'node:assert/strict'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), WWW = path.join(KOK, 'www');
const D = createRequire(import.meta.url)('../www/cekirdek/dunya.js');
let kaldi = 0; const sina = (ad, f) => { try { f(); console.log('✓ ' + ad); } catch (e) { kaldi++; console.log('✗ ' + ad + '\n   ' + e.message); } };

function kur(kisi, bolum, yol, kota) {
  const d = D.olustur({ tohum: 7 }); d.oyun = true; const ids = [];
  for (let i = 0; i < kisi; i++) ids.push(D.oyuncuEkle(d));
  D.haritaAyarla(d, 7200, 1000, 4, new Uint8Array(1800 * 250));
  ids.forEach((id, i) => D.oyuncuIsinla(d, id, 500, 200 + i * 100));
  D.oyunAyarla(d, bolum, yol ? 7 : 3);
  if (yol) { const b = []; for (let z = 1; z <= 6; z++) b.push({ zx0: (z - 1) * 1000, zx1: z * 1000, dx0: (z - 1) * 1000 + 20, dx1: z * 1000 - 20, kota }); b.push({ zx0: 6000, zx1: 7200, dx0: 6040, dx1: 7160, kota: 0 });
    D.yolculukAyarla(d, { kurulum: 1, bolgeler: b, yuvalar: [] }); }
  return { d, ids };
}
function yurut({ d, ids }, sn) { let enCok = 0; const g = {}; for (const id of ids) g[id] = { hx: 0, hy: 0, aci: 0, dugme: 0 };
  for (let i = 0; i < sn * 30; i++) { for (const p of d.oyuncular) { p.hp = 9; p.dokunulmaz = 9; } D.adim(d, g, 1 / 30); enCok = Math.max(enCok, d.hayaletler.length); } return enCok; }

const yolTavan = {}, klTavan = {};
for (const k of [1, 2, 4, 6]) { yolTavan[k] = yurut(kur(k, 3, true, 200), 40); klTavan[k] = yurut(kur(k, 3, false), 40); }
console.log('aynı anda en çok (bölüm 3) yolculuk', yolTavan, 'klasik', klTavan);
sina('tek kişide yolculuk tavanı değişmedi (7 + bölüm)', () => assert.equal(yolTavan[1], 10));
sina('tek kişide klasik tavan değişmedi (12 + 4 × bölüm)', () => assert.equal(klTavan[1], 24));
sina('2 ve 4 kişide +%25 ve +%75, üst sınırlar aşılmaz', () => { assert.equal(yolTavan[2], 13); assert.equal(yolTavan[4], 18); assert.equal(yolTavan[6], 22); assert.equal(klTavan[2], 30); assert.equal(klTavan[6], 40); });
sina('sunucu kurucunun kotasını aşmaz', () => { const o = kur(4, 3, true, 12); yurut(o, 40); assert.equal(o.d.yolDogan[1], 12); });

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
let pw; for (const y of ['playwright', 'file:///C:/dev/pw/node_modules/playwright/index.mjs']) { try { pw = await import(y); break; } catch { /* sıradaki */ } }
const b = await (pw.chromium || pw.default.chromium).launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 } }); const hata = []; p.on('pageerror', (e) => hata.push(e.message));
await p.route(/googlesyndication|doubleclick|firestore\.googleapis\.com|gstatic/, (r) => r.abort());
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?sunucu=0`); await p.waitForTimeout(2500);
const s = await p.evaluate(async () => {
  save.playerName = 'D'; localStorage.setItem(VERSION_KEY, APP_VERSION); startGame(); await new Promise((r) => setTimeout(r, 5000)); game.paused = true;
  const o = { tek: { ...game.bolgeKota }, baz: { ...game.bolgeKotaBaz } };
  const oda = (n) => { online.cachedRoom = { yj: 1, players: Object.fromEntries(Array.from({ length: n }, (_, i) => ['u' + i, {}])) }; };
  const kur2 = () => { for (const _ of yolculukHaritaKurAdim()) { /* adım */ } };
  online.mode = 'host'; oda(4); o.carpan = [1, 2, 3, 4, 5, 6, 9].map((n) => { oda(n); return kisiCarpani(); });
  oda(4); kur2(); o.dort = { ...game.bolgeKota }; game.ghosts = [];
  oda(2); yolculukKotaGuncelle(0.1); o.ikiye = { ...game.bolgeKota };
  oda(4); yolculukKotaGuncelle(0.1); o.geri = { ...game.bolgeKota };
  oda(6); yolculukKotaGuncelle(0.1); o.alti = { ...game.bolgeKota };
  // bekçi: sunucu tek kişilik sayıda durdu
  oda(4); window.AgSunucu = { hayaletKipi: () => true, bolgeCanli: () => 0 }; game.bolge = 1; game.bolgeDogan[1] = game.bolgeKotaBaz[1];
  for (let i = 0; i < 70; i++) yolculukKotaGuncelle(0.1); o.bekciErken = game.bolgeKota[1];
  for (let i = 0; i < 20; i++) yolculukKotaGuncelle(0.1); o.bekci = game.bolgeKota[1]; return o;
});
await b.close(); srv.close(); console.log(JSON.stringify(s));
sina('tek kişilik kota taban sayıdır', () => assert.deepEqual(s.tek, s.baz));
sina('çarpan: her ek oyuncu +0,25, en çok 6 kişi', () => assert.deepEqual(s.carpan, [1, 1.25, 1.5, 1.75, 2, 2.25, 2.25]));
sina('4 kişide kota %75 fazla', () => { for (const z in s.baz) assert.equal(s.dort[z], Math.round(s.baz[z] * 1.75)); });
sina('oyuncu ayrılınca iner, dönünce bölüm başındaki sayıya çıkar, sonradan giren bu bölümü artırmaz', () => { for (const z in s.baz) assert.equal(s.ikiye[z], Math.round(s.baz[z] * 1.25)); assert.deepEqual(s.geri, s.dort); assert.deepEqual(s.alti, s.dort); });
sina('sunucu kotası küçük kalırsa köprü 8 sn sonra yine açılır', () => { assert.equal(s.bekciErken, s.dort[1]); assert.equal(s.bekci, s.baz[1]); });
sina('sayfa hatası yok', () => assert.deepEqual(hata, []));
console.log(kaldi ? kaldi + ' KALDI' : 'HEPSİ GEÇTİ'); process.exit(kaldi ? 1 : 0);
