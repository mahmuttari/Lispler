// Hayalet Avcıları DAG1: dağla ayrılan bölgeler ve dağ kapısı, çevrimdışı sınama.
// Dağ sınırında su çizilmez, köprü yerine kapı durur; kapalı kapı geçirmez, açık kapı geçirir, kemer ve sallanma yoktur.
// Çalıştırma: node test/dag1.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yolculukHaritaKur === 'function');
  await p.waitForFunction(() => [1, 2, 3, 4, 5, 6].every((k) => gorsel(`dere-sus-${k}`)), null, { timeout: 15000 }).catch(() => {});
  const dosyalar = fs.readdirSync(path.join(WWW, 'gorsel')).filter((f) => f.startsWith('uh-')).map((f) => f.slice(3, -5));
  await p.evaluate((l) => {
    const S = new Set(l); window.GORSEL_VAR = (k) => S.has(k);
    window.V_ = (kod) => { const D = UlkeDag[kod]; if (!D) return []; const r = new Set([1, 2, 3].map((n) => `kapi-${D.kapi || 1}-${n}`)); for (let i = 1; i <= 6; i++) for (const t of [].concat(D[i] || [])) for (const k of (Array.isArray(t) ? t[0] : t).split(' ')) r.add(S.has('b-' + k) ? 'b-' + k : k);
      const E = D.evre || [], gri = new Set([7, 21, 41]); // DGS4: sıradağın o ülkede geçen bütün evreleri
      for (let i = 0; i + 1 < E.length; i++) if (!(gri.has(E[i]) && gri.has(E[i + 1]))) for (let n = Math.min(E[i], E[i + 1]); n <= Math.max(E[i], E[i + 1]); n++) for (const b of [1, 2, 3, 4]) r.add((n > 40 ? `t${b}-${n - 40}` : n > 20 ? `c${b}-${n - 20}` : `s${b}-${n}`));
      return [...r]; };
  }, dosyalar);
  await p.evaluate(() => {
    window.__kur = (level = 1, tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = level; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    window.__merkez = (z, y) => {
      const egri = yolculukGecitEgri(z, game.level, yolculukUlkeKodu());
      return egri.merkez + egri.offset(y);
    };
  });

  const s = await p.evaluate(() => {
    const o = { ulke: 0, dag: 0, nehir: 0, kapaliGecer: [], acikGecmez: [], kemer: [], yuvasiz: [], resim: [], arena: [], duz: [] };
    for (let n = 1; n <= 51; n++) {
      startGame({ tur: true, ulke: n }); o.ulke++;
      const kod = turUlkesi().kod, d = game._yolculukDuzen, say = Array(8).fill(0);
      for (const q of V_(kod)) if (!GORSEL_VAR(q)) o.resim.push(kod + ':' + q);
      for (const y of game.yuvalar) if (y.ulasilir !== false) say[y.bolge]++;
      say.slice(1).forEach((k, i) => { if (!k) o.yuvasiz.push(kod + (i + 1)); });
      d.zones.forEach((z, i) => {
        if (!UlkeHarita.dagMi(i)) { o.nehir++; return; }
        o.dag++; const g = z.gate, yol = () => { for (let x = g.x0 - 60; x <= g.x1 + 60; x += 6) if (!yolculukYuruyebilir(x, g.cy, 22)) return false; return true; };
        game.kopruAcik = Array(6).fill(false); if (yol()) o.kapaliGecer.push(kod + (i + 1));
        game.kopruAcik = Array(6).fill(true); if (!yol()) o.acikGecmez.push(kod + (i + 1));
        const k = game.kopruler.find((q) => q.sira === i); if (!k || !kopruKapiMi(k)) o.kemer.push(kod + (i + 1));
      });
      { const K = UlkeHarita.V.kaos || []; if (K.length !== 6 || K.some((q) => Math.max(...q.x) - Math.min(...q.x) < 40)) o.duz.push(kod); } // KAO1
      const b = yolculukBaslangic(), a = d.arena; if (n % 5 === 1 && !yolculukYolVarMi(b.x, b.y, d.zones[5].gate.x1 + 70, d.zones[5].gate.cy)) o.arena.push(kod);
    }
    return o;
  });
  sina('51 ülkede dağ ve nehir sınırları birlikte var', () => { assert.equal(s.ulke, 51); assert.ok(s.dag > 120 && s.nehir > 60, `dağ ${s.dag} nehir ${s.nehir}`); });
  sina('dağ ve kapı resimleri dosyada var', () => assert.deepEqual(s.resim, []));
  sina('kapalı kapı geçirmez', () => assert.deepEqual(s.kapaliGecer, []));
  sina('açık kapı baştan sona yürünür', () => assert.deepEqual(s.acikGecmez, []));
  sina('dağ geçidi köprü sayılmaz (kemer, sallanma, suya düşme yok)', () => assert.deepEqual(s.kemer, []));
  sina('her bölgede en az bir etkin hayalet yuvası var', () => assert.deepEqual(s.yuvasiz, []));
  sina('KAO1: 51 ülkede altı sınırın hepsi kıvrımlı', () => assert.deepEqual(s.duz, []));
  sina('kapılar açıkken son bölgeye yol var', () => assert.deepEqual(s.arena, []));

  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
