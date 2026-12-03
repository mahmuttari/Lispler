// Hayalet Avcıları: SES3 — hayalet sesi çalarken uzaklığa göre canlı değişir.
// Kullanıcı: "Hayaletlerin sesinin uzaklığa göre artış veya azalışı çalışmıyor sanırım." Neden: konumSesi(x, y) kazanç,
// yön ve süzgeci yalnız çalma başlarken bir kez hesaplıyordu; çok saniyelik hayalet sesi sabit düzeyde sürüyordu.
// Ayrıca eğri düzdü (160/d). Şimdi: sesGuncelle() izlenen hayaletin güncel konumuyla setTargetAtTime ile günceller;
// eğri: 140 px'e kadar tam, sonra (140/d)^1,6, 900-1100 px söner, ≥ 1100 px sıfır; ölen hayaletin sesi 0,15 sn'de söner.
// Sahte AudioContext (parametre hedefleri kaydedilir). Çalıştırma: node test/ses3.test.mjs (Playwright + Chromium)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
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

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.evaluate(() => { save.playerName = 'Kiki'; persistSave(); startGame(); game.player.invuln = 1e9; game.ghosts.length = 0; });

  const r = await p.evaluate(() => {
    // Sahte ses bağlamı: her parametre setTargetAtTime / setValueAtTime hedeflerini kaydeder
    const param = () => ({ hedefler: [], setTargetAtTime(v) { this.hedefler.push(v); }, setValueAtTime(v) { this.hedefler.push(v); }, get son() { return this.hedefler[this.hedefler.length - 1]; } });
    const dugumler = [];
    const dugum = (tur, ek) => { const n = Object.assign({ tur, connect(h) { return h; }, disconnect() {}, durdu: null, stop(t) { this.durdu = t === undefined ? 0 : t; }, start() {} }, ek); dugumler.push(n); return n; };
    const ctx = {
      currentTime: 0, destination: {},
      createBufferSource: () => dugum('src', { buffer: null, onended: null }),
      createGain: () => dugum('gain', { gain: param() }),
      createBiquadFilter: () => dugum('suzgec', { type: '', frequency: param() }),
      createStereoPanner: () => dugum('pan', { pan: param() }),
    };
    audio.ctx = ctx; audio.enabled = true; audio.samples.smallGhost = {}; audio.samples.bigGhost = {};
    audio._sesler.length = 0; audio.volumes = {};
    const P = game.player; P.x = 1000; P.y = 500; P.dead = false;
    const son = (tur) => dugumler.filter((n) => n.tur === tur).slice(-1)[0];
    const cikti = {};
    const dene = (f) => { dugumler.length = 0; audio._sesler.length = 0; audio._lastSmallGhost = 0; game.ghosts.length = 0; return f(); };

    // (a) eğri değerleri
    cikti.egri = [100, 140, 300, 400, 600, 900, 1000, 1100, 1300].map((d) => +audio.konumSesi(P.x + d, P.y).kazanc.toFixed(4));
    cikti.kesim = [100, 600, 1100].map((d) => Math.round(audio.konumSesi(P.x + d, P.y).kesim));

    // (b) yaklaşan: 900 → 100 px, tek ses sürerken kazanç tekdüze artar
    cikti.yaklasan = dene(() => {
      const g = { x: P.x + 900, y: P.y, hp: 5, isBoss: false }; game.ghosts.push(g);
      audio.smallGhost(g.x, g.y, g);
      const gain = son('gain').gain, suz = son('suzgec').frequency, ilkAdet = audio._sesler.length;
      const dizi = [], kes = [];
      for (let d = 900; d >= 100; d -= 100) { g.x = P.x + d; ctx.currentTime += 0.05; audio.sesGuncelle(true); dizi.push(gain.son); kes.push(suz.son); }
      return { ilkAdet, dizi, kes };
    });
    // (c) uzaklaşan: 100 → 900 px kazanç tekdüze azalır
    cikti.uzaklasan = dene(() => {
      const g = { x: P.x + 100, y: P.y, hp: 5, isBoss: false }; game.ghosts.push(g);
      audio.smallGhost(g.x, g.y, g);
      const gain = son('gain').gain, dizi = [];
      for (let d = 100; d <= 900; d += 100) { g.x = P.x + d; audio.sesGuncelle(true); dizi.push(gain.son); }
      return { dizi };
    });
    // (d) yön: hayalet soldan sağa geçerken pan artar, ≤ 0,85
    cikti.yon = dene(() => {
      const g = { x: P.x - 300, y: P.y, hp: 5, isBoss: false }; game.ghosts.push(g);
      audio.smallGhost(g.x, g.y, g);
      const pan = son('pan').pan, dizi = [];
      for (const dx of [-300, -100, 0, 100, 300, 1000]) { g.x = P.x + dx; audio.sesGuncelle(true); dizi.push(pan.son); }
      return dizi;
    });
    // (e) ölüm: söner (0'a hedef), kaynak 0,2 sn sonra durur, listeden çıkar
    cikti.olum = dene(() => {
      const g = { x: P.x + 200, y: P.y, hp: 5, isBoss: false }; game.ghosts.push(g);
      audio.smallGhost(g.x, g.y, g);
      const gain = son('gain').gain, src = son('src');
      audio.sesGuncelle(true); const once = gain.son;
      game.ghosts.length = 0; ctx.currentTime = 10; audio.sesGuncelle(true);
      return { once, sonra: gain.son, durdu: src.durdu, kalan: audio._sesler.length };
    });
    // (e2) hp ≤ 0 da ölü sayılır
    cikti.hp0 = dene(() => {
      const g = { x: P.x + 200, y: P.y, hp: 5, isBoss: true }; game.ghosts.push(g);
      audio.bigGhost(g.x, g.y, false, g);
      const gain = son('gain').gain; g.hp = 0; audio.sesGuncelle(true);
      return { sonra: gain.son, kalan: audio._sesler.length };
    });
    // (f) susturulmuş: hiçbir şey çalmaz; çalarken susturulursa kesilir
    cikti.sessiz = dene(() => {
      audio.enabled = false;
      const g = { x: P.x + 100, y: P.y, hp: 5 }; game.ghosts.push(g);
      audio.smallGhost(g.x, g.y, g); audio.bigGhost(g.x, g.y, false, g);
      const adet = dugumler.filter((n) => n.tur === 'src').length, liste = audio._sesler.length;
      audio.enabled = true; audio._lastSmallGhost = 0;
      audio.smallGhost(g.x, g.y, g);
      const calan = audio._sesler.length;
      audio.enabled = false; audio.sesGuncelle(true);
      audio.enabled = true;
      return { adet, liste, calan, sonra: audio._sesler.length, durdu: son('src').durdu !== null };
    });
    // (g) üst sınır ve 250 ms kısıt
    cikti.sinir = dene(() => {
      const adet = [];
      for (let i = 0; i < 10; i++) { const g = { x: P.x + 100 + i, y: P.y, hp: 5, isBoss: true }; game.ghosts.push(g); audio.bigGhost(g.x, g.y, false, g); adet.push(audio._sesler.length); }
      return { azami: Math.max(...adet), son: audio._sesler.length };
    });
    cikti.kisit = dene(() => {
      const g1 = { x: P.x + 100, y: P.y, hp: 5 }, g2 = { x: P.x + 120, y: P.y, hp: 5 }; game.ghosts.push(g1, g2);
      audio.smallGhost(g1.x, g1.y, g1); audio.smallGhost(g2.x, g2.y, g2);
      return audio._sesler.length;
    });
    // (h) bitince temizlenir (ended)
    cikti.bitis = dene(() => {
      const g = { x: P.x + 100, y: P.y, hp: 5 }; game.ghosts.push(g);
      audio.smallGhost(g.x, g.y, g); const once = audio._sesler.length; son('src').onended(); return { once, sonra: audio._sesler.length };
    });
    // (i) boss doğuş duyurusu: uzakta bile asgari 0,12 (canlı izlenmez)
    cikti.duyuru = dene(() => { audio.bigGhost(P.x + 1050, P.y, true); return { gain: son('gain').gain.hedefler[0], liste: audio._sesler.length }; });
    return cikti;
  });

  const artan = (a) => a.every((v, i) => i === 0 || v >= a[i - 1] - 1e-9) && a[a.length - 1] > a[0];
  const azalan = (a) => a.every((v, i) => i === 0 || v <= a[i - 1] + 1e-9) && a[a.length - 1] < a[0];
  sina(`eğri 100/140/300/400/600/900/1000/1100/1300 px: ${JSON.stringify(r.egri)}`, () => {
    const [d100, d140, d300, d400, d600, d900, d1000, d1100, d1300] = r.egri;
    assert.equal(d100, 1); assert.equal(d140, 1);
    assert.ok(Math.abs(d300 - Math.pow(140 / 300, 1.6)) < 1e-3 && d300 < 0.35, String(d300));
    assert.ok(d400 < 0.2 && d600 < 0.1 && d600 < d400 && d400 < d300, JSON.stringify([d400, d600]));
    assert.ok(d900 < 0.06 && d1000 < d900 && d1000 < 0.03, JSON.stringify([d900, d1000]));
    assert.equal(d1100, 0); assert.equal(d1300, 0);
  });
  sina(`süzgeç uzaklıkla iner (${r.kesim.join(' → ')} Hz)`, () => { assert.ok(r.kesim[0] === 18000 && r.kesim[1] < 18000 && r.kesim[2] === 1200); });
  sina('yaklaşan hayalet (900 → 100 px) çalarken kazanç tekdüze artar', () => {
    assert.equal(r.yaklasan.ilkAdet, 1);
    assert.ok(artan(r.yaklasan.dizi), JSON.stringify(r.yaklasan.dizi));
    assert.ok(r.yaklasan.dizi[0] < 0.45 * 0.07 && r.yaklasan.dizi[r.yaklasan.dizi.length - 1] > 0.44, JSON.stringify(r.yaklasan.dizi));
    assert.ok(artan(r.yaklasan.kes), JSON.stringify(r.yaklasan.kes));
  });
  sina('uzaklaşan hayalet (100 → 900 px) kazanç tekdüze azalır', () => { assert.ok(azalan(r.uzaklasan.dizi), JSON.stringify(r.uzaklasan.dizi)); });
  sina(`yön: soldaki −, ortadaki 0, sağdaki +, |pan| ≤ 0,85 (${r.yon.map((v) => v.toFixed(2)).join(' ')})`, () => {
    assert.ok(r.yon[0] < -0.2 && Math.abs(r.yon[2]) < 0.01 && r.yon[4] > 0.2, JSON.stringify(r.yon));
    assert.ok(r.yon.every((v) => Math.abs(v) <= 0.85 + 1e-9));
    assert.ok(r.yon.every((v, i) => i === 0 || v >= r.yon[i - 1]), 'pan hayalet soldan sağa geçerken artmalı');
  });
  sina('hayalet ölünce ses 0,15 sn\'de söner, kaynak durur, listeden çıkar', () => {
    assert.ok(r.olum.once > 0 && r.olum.sonra === 0 && r.olum.durdu > 10 && r.olum.durdu <= 10.25 && r.olum.kalan === 0, JSON.stringify(r.olum));
  });
  sina('hp ≤ 0 olan hayalet de söner', () => { assert.deepEqual(r.hp0, { sonra: 0, kalan: 0 }); });
  sina('susturulmuşsa hiçbir şey çalmaz; çalarken susturulursa kesilir', () => {
    assert.equal(r.sessiz.adet, 0); assert.equal(r.sessiz.liste, 0);
    assert.equal(r.sessiz.calan, 1); assert.equal(r.sessiz.sonra, 0); assert.ok(r.sessiz.durdu);
  });
  sina('en çok 6 canlı ses', () => { assert.equal(r.sinir.azami, 6); assert.equal(r.sinir.son, 6); });
  sina('küçük hayalet 250 ms genel kısıtı sürüyor', () => { assert.equal(r.kisit, 1); });
  sina('ses bitince (ended) listeden temizlenir', () => { assert.deepEqual(r.bitis, { once: 1, sonra: 0 }); });
  sina('boss doğuş duyurusu uzakta bile en az 0,12 kazanç (canlı izlenmez)', () => { assert.ok(r.duyuru.gain >= 0.8 * 0.12 - 1e-9 && r.duyuru.liste === 0, JSON.stringify(r.duyuru)); });

  await p.evaluate(() => { audio.enabled = false; audio.ctx = null; endGame(false); });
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
