// Hayalet Avcıları: LAV3a — bütün alan nesnelerinde dağınık sınırlar ve jitterli dizilim.
// Denetler: gürültülü kenar tohumla deterministik; ~%30 düzenli oran (büyük örneklemde %25–35); parcaUzaklik görünen kenarla
// aynı seviye eğrisi (kenarda ≈ 0, içte eksi, dışta artı); gürültü genliği (küçük ≤ %8, büyük ≤ %12) ve biçim kutunun içinde;
// çarpışma alanı eskisinden çok sapmaz; jitterli ızgara deterministik ve sınırlı, düzenli biçimde düz ızgara; kenar şeridi
// sapması; resim kenarı haritası; önbellek (çokgen bir kez kurulur, karede yeni yol yok); bölümlerde oyuncunun ulaşamadığı
// kapalı cep oluşmaz.
// Çalıştırma: node hayalet-avcilari/test/lav3a.test.mjs   (Playwright + Chromium; ağ gerekmez; LAV3A_WWW=<klasör> başka sürümü sınar)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = process.env.LAV3A_WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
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
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => typeof engelOlustur === 'function' && !!window.ENGEL && typeof ENGEL.izgaraNoktalari === 'function', null, { timeout: 90000 });
  await p.evaluate(() => { save.playerName = 'Kiki'; persistSave(); startGame(); game.paused = true; });

  // ---- biçim: gürültü, düzenli oranı, çarpışma tutarlılığı ----
  const v = await p.evaluate(() => {
    const out = { duzenli: 0, toplam: 0, ayni: true, genlikKotu: 0, kutuDisi: 0, kenarSapma: 0, isaretKotu: 0, ornek: 0, alanOran: [], gurultulu: 0, yamaKaotik: 0 };
    const tur = ['su', 'diken', 'obje1', 'obje2'];
    for (let i = 0; i < 900; i++) {
      const t = tur[i % 4], w = 70 + (i * 37) % 160, h = 60 + (i * 53) % 130, kutu = { x: 100 + i * 11, y: 300 + i * 7, w, h };
      const th = engelTohumu(1 + (i % 9), t, i, kutu), tema = i % 3 === 0 ? 'TR' : i % 3 === 1 ? 'ID' : (i % 6);
      const o = engelOlustur({ ...kutu }, t, tema, th), o2 = engelOlustur({ ...kutu }, t, tema, th);
      out.toplam++; if (o.bicim.duzenli) out.duzenli++;
      if (JSON.stringify(o.bicim) !== JSON.stringify(o2.bicim)) out.ayni = false;
      const gur = o.bicim.filter((q) => q.g);
      if (o.bicim.duzenli && gur.length) out.gurultulu++; // düzenli seçilen nesnede gürültü olmamalı
      const oran = Math.min(w, h) < 100 ? 0.08 : 0.12;
      for (const q of gur) {
        if (q.g.A > oran * Math.min(w, h) + 1e-6) out.genlikKotu++;
        // görünen çokgen kutunun içinde (çarpışma ön elemesi dikdörtgenledir)
        for (const n of ENGEL.gurultuNoktalari(q, 0)) if (n.x < -0.01 || n.y < -0.01 || n.x > w + 0.01 || n.y > h + 0.01) { out.kutuDisi++; break; }
        // parcaUzaklik ile görünen kenar: çokgen köşelerinde ≈ 0; normal boyunca ±2 px'te işaret uyumu
        const nk = ENGEL.gurultuNoktalari(q, 0);
        for (let k = 0; k < nk.length; k += 7) {
          const n = nk[k], d0 = ENGEL.parcaUzaklik(q, n.x, n.y);
          if (Math.abs(d0) > 0.5) out.kenarSapma++;
          // 2 px içe/dışa: yalnız eğim küçükse (gürültülü kenar eğimi sınırlı) işaret beklenir
          const dis = ENGEL.parcaUzaklik(q, n.x + n.nx * 2, n.y + n.ny * 2), ic = ENGEL.parcaUzaklik(q, n.x - n.nx * 2, n.y - n.ny * 2);
          out.ornek++; if (!(dis > 0 && ic < 0)) out.isaretKotu++;
        }
      }
      // çarpışma alanı (oyuncu yarıçapı 22 ile hasar bölgesi): düzenli göl ile gürültülü aynı tohum karşılaştırması
      if (t === 'su' && gur.length) {
        const eski = ENGEL.bicimGol(w, h, engelRastgele(th), 9), alan = (P) => { let n = 0; for (let y = -10; y < h + 10; y += 4) for (let x = -10; x < w + 10; x += 4) if (engelUzaklik(P, x, y) < 22) n++; return n; };
        out.alanOran.push(alan(o.carpisma) / Math.max(1, alan(eski)));
      }
    }
    return out;
  });
  sina('gürültülü kenar tohumla deterministik (aynı girdi aynı biçim)', () => { assert.ok(v.ayni); });
  sina('düzenli oranı ~%30 (900 nesnede %25–35)', () => { const o = v.duzenli / v.toplam; assert.ok(o >= 0.25 && o <= 0.35, `oran ${o.toFixed(3)}`); });
  sina('düzenli seçilen nesnede gürültü yok', () => { assert.equal(v.gurultulu, 0); });
  sina('gürültü genliği: küçük nesnede ≤ %8, büyükte ≤ %12', () => { assert.equal(v.genlikKotu, 0); });
  sina('gürültülü biçim nesne kutusunun içinde (kırpma ve çarpışma ön elemesi tutarlı)', () => { assert.equal(v.kutuDisi, 0); });
  sina('parcaUzaklik görünen kenarla aynı: kenar noktasında |uzaklık| ≤ 0,5', () => { assert.equal(v.kenarSapma, 0, `${v.kenarSapma} nokta`); });
  sina('işaret uyumu: kenarın 2 px dışı artı, 2 px içi eksi (görünmez duvar yok)', () => { assert.ok(v.ornek > 500 && v.isaretKotu / v.ornek < 0.01, `${v.isaretKotu}/${v.ornek}`); });
  sina('göl hasar/çarpışma alanı eskisinin 0,8–1,2 katı (ortalama ≈ 1)', () => {
    const o = v.alanOran, ort = o.reduce((a, c) => a + c, 0) / o.length;
    assert.ok(Math.min(...o) >= 0.8 && Math.max(...o) <= 1.2 && Math.abs(ort - 1) < 0.07, `${Math.min(...o).toFixed(2)}–${Math.max(...o).toFixed(2)} ort ${ort.toFixed(2)}`);
  });

  // ---- jitterli ızgara, yardımcılar ----
  const iz = await p.evaluate(() => {
    const kutu = { x: 0, y: 0, w: 160, h: 120 }, th = 1234567;
    let n = 0, ayni = true, kutuDisi = 0, duzIzgara = true, icDisi = 0, sapma = 0, kayma = 0;
    for (let i = 0; i < 40; i++) {
      const o = engelOlustur({ ...kutu }, 'obje1', 'UA', th + i * 977);
      const B = o.bicim, a1 = ENGEL.izgaraNoktalari(B, 13, 0.22, o.tohum, { x0: 7, y0: 13, x1: 157, y1: 118, satirAdim: 13, kaydir: 6.5, pay: 6, kivrim: 2.2 });
      const a2 = ENGEL.izgaraNoktalari(B, 13, 0.22, o.tohum, { x0: 7, y0: 13, x1: 157, y1: 118, satirAdim: 13, kaydir: 6.5, pay: 6, kivrim: 2.2 });
      if (JSON.stringify(a1) !== JSON.stringify(a2)) ayni = false;
      for (const k of a1) { n++; if (engelUzaklik(B, k.x, k.y) > -6 + 1e-9) icDisi++; if (k.x < 7 - 0.22 * 13 - 6 || k.x > 157 + 0.22 * 13 + 6 || k.y < 13 - 0.22 * 13 - 5 || k.y > 118 + 0.22 * 13 + 5) kutuDisi++; }
      if (B.duzenli) { // düzenli: noktalar 13 px'lik düz ızgarada
        for (const k of a1) if (Math.abs(((k.x - 7 - (k.j % 2) * 6.5) / 13) - Math.round((k.x - 7 - (k.j % 2) * 6.5) / 13)) > 1e-6) duzIzgara = false;
      } else {
        for (const k of a1) kayma = Math.max(kayma, Math.abs(((k.x - 7 - (k.j % 2) * 6.5) / 13) - Math.round((k.x - 7 - (k.j % 2) * 6.5) / 13)) * 13);
        sapma += a1.length;
      }
    }
    return { n, ayni, kutuDisi, duzIzgara, icDisi, kayma, sapma };
  });
  sina('jitterli ızgara deterministik', () => { assert.ok(iz.ayni && iz.n > 200, `n ${iz.n}`); });
  sina('jitterli ızgara noktaları biçimin içinde (pay) ve sınırlı (sapma ≤ %22 adım + kıvrım)', () => { assert.equal(iz.icDisi, 0); assert.equal(iz.kutuDisi, 0); });
  sina('düzenli seçilen nesnede ızgara düz; dağınıkta noktalar gerçekten kayar', () => { assert.ok(iz.duzIzgara); assert.ok(iz.sapma > 100 && iz.kayma > 1, `kayma ${iz.kayma}`); });

  // ---- kenar şeridi sapması, resim kenarı haritası ----
  const se = await p.evaluate(() => {
    const kayit = (jit) => {
      const c = { calls: [], save() {}, restore() {}, translate() {}, rotate() {}, drawImage(...a) { this.calls.push(a.slice(1)); } };
      const im = { naturalWidth: 128, naturalHeight: 32 };
      const nok = []; for (let i = 0; i < 80; i++) nok.push({ x: i * 3, y: 0 });
      ENGEL.seritDizi(c, nok, im, 10, 1, 4, jit);
      return c.calls;
    };
    const a = kayit(0), j1 = kayit(4242), j2 = kayit(4242);
    const kalinlik = new Set(j1.map((x) => x[7].toFixed(2)));
    const boyut = (c) => c.map((x) => x[7]);
    return { duz: new Set(boyut(a)).size, ayni: JSON.stringify(j1) === JSON.stringify(j2), kal: kalinlik.size, en: Math.max(...boyut(j1)), az: Math.min(...boyut(j1)), parca: j1.length, duzParca: a.length };
  });
  sina('kenar şeridi: jit yoksa sabit kalınlık; jit varsa deterministik, kalınlık ±%25 içinde, boşlukta yarıya incelir', () => {
    assert.equal(se.duz, 1); assert.ok(se.ayni); assert.ok(se.kal > 5, `kalınlık çeşidi ${se.kal}`);
    assert.ok(se.en <= 10 * 1.26 && se.az >= 10 * 0.36, `${se.az}–${se.en}`);
  });
  const rk = await p.evaluate(async () => {
    const im = new Image(); im.src = 'gorsel/ulke-UA-1.webp'; await im.decode();
    const m = ENGEL.resimKenari(im), m2 = ENGEL.resimKenari(im);
    return { n: m ? m.length : 0, ayni: m === m2, anahtarlar: [...ENGEL.DAGINIK_RESIM].length };
  });
  sina('resim kenarı haritası çıkar ve önbelleklenir; alan nesneleri listede', () => { assert.ok(rk.n > 30 && rk.ayni && rk.anahtarlar >= 10, JSON.stringify(rk)); });

  // ---- önbellek: çokgen bir kez kurulur ----
  const on = await p.evaluate(() => {
    const kutu = { x: 50, y: 50, w: 150, h: 110 }, os = [];
    for (let i = 0; i < 12; i++) os.push(engelOlustur({ ...kutu, x: 50 + i * 200 }, i % 2 ? 'su' : 'diken', 'TR', 99 + i * 31));
    const ctx = document.createElement('canvas').getContext('2d');
    game.walls = []; game.waters = os.filter((o) => o.tur === 'su'); game.spikes = os.filter((o) => o.tur === 'diken'); game.lavas = [];
    for (const o of os) engelResmi(o); // ısınma (bölüm başı)
    const s1 = ENGEL.gurultuSayaci();
    game.camera = { x: 0, y: 0 }; game.W = 3000; game.H = 600;
    for (let k = 0; k < 5; k++) engelleriCiz(ctx);
    return { s1, s2: ENGEL.gurultuSayaci() };
  });
  sina('önbellek bölüm başında ısınır: karede yeni çokgen/yol kurulmaz', () => { assert.ok(on.s1 > 0 && on.s2 === on.s1, JSON.stringify(on)); });

  // ---- bölümlerde kapalı cep yok (oyuncunun ulaşamadığı boş alan) ----
  const ce = await p.evaluate(() => {
    online.mode = 'host';
    const out = [];
    for (let L = 1; L <= 20; L++) {
      game.level = L * 3 + 1; buildWalls(); buildWaters(); buildHazards();
      const g = 24, nx = Math.floor(game.worldW / g), ny = Math.floor(game.worldH / g), R = 20;
      const bos = new Uint8Array(nx * ny);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * g + g / 2, y = j * g + g / 2; bos[j * nx + i] = collidesWalls(x, y, R) || collidesWaters(x, y, R) || collidesSpikes(x, y, R) || collidesLavas(x, y, R) ? 0 : 1; }
      const sx = Math.floor((game.player ? game.player.x : game.worldW / 2) / g), sy = Math.floor((game.player ? game.player.y : game.worldH / 2) / g);
      let bas = -1, en = 1e18;
      for (let k = 0; k < nx * ny; k++) if (bos[k]) { const d = Math.hypot((k % nx) - sx, ((k / nx) | 0) - sy); if (d < en) { en = d; bas = k; } }
      const gor = new Uint8Array(nx * ny), kuy = [bas]; gor[bas] = 1; let say = 1;
      while (kuy.length) {
        const k = kuy.pop(), i = k % nx, j = (k / nx) | 0;
        for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + c; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const q = jj * nx + ii; if (!bos[q] || gor[q]) continue; gor[q] = 1; say++; kuy.push(q); }
      }
      let top = 0; for (let k = 0; k < nx * ny; k++) top += bos[k];
      out.push({ L: game.level, top, say, oran: say / top });
    }
    online.mode = null; game.level = 1;
    return out;
  });
  sina('20 bölümde boş alanın %95+ tek bağlı bölgede (oyuncu ve bot sıkışmaz; kapalı cep yok)', () => {
    const kotu = ce.filter((c) => c.oran < 0.95);
    assert.ok(kotu.length === 0, `düşük: ${kotu.map((c) => `${c.L}:${c.oran.toFixed(3)}`).join(' ')}`);
  });
  sonuclar.push(`i bağlantı oranı: en az ${Math.min(...ce.map((c) => c.oran)).toFixed(4)}, ortalama ${(ce.reduce((a, c) => a + c.oran, 0) / ce.length).toFixed(4)}`);
  sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
