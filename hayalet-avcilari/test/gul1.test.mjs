// Hayalet Avcıları GUL1: sevimli hayalet ifadeleri (kıkırdama "gul", göz kırpıp dil çıkarma "dil") ve WebAudio kıkırdama sesi.
// Çalıştırma: node test/gul1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yuzUygula === 'function' && typeof yuzKikirdaSes === 'function');
  await p.evaluate(() => {
    window.__kur = (tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      return game;
    };
    window.__bekle = async (k) => { for (let i = 0; i < 100; i++) { if (gorsel(k)) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
    window.__g = (ek = {}) => Object.assign({ id: 'g1', x: 0, y: 0, r: 22, size: 40, hp: 1, maxHp: 1, speed: 50, __faz: 0.3, __dogus: -1e6 }, ek);
    window.__ctx = () => { const c = document.createElement('canvas'); c.width = 200; c.height = 200; return c.getContext('2d'); };
    // 90 sn boyunca 16 ms adımlarla ifadeleri say; oyuncu uzaklığı verilir, kıkırdama sesi çağrıları sayılır
    window.__sim = (uzak, id = 'g1', sure = 90) => {
      __kur(); game.player.x = uzak; game.player.y = 0;
      const g = __g({ id }); const c = __ctx(); const an = {};
      const say = { gul: 0, dil: 0, kirp: 0, aci: 0, null: 0 }; let ses = 0, olay = 0, onceki = null;
      const orj = window.yuzKikirdaSes; window.yuzKikirdaSes = () => { ses++; return true; };
      try {
        for (let t = 1000; t < 1000 + sure * 1000; t += 16) {
          c.save(); yuzUygula(c, g, 1, t, an); c.restore();
          say[an.yuz] = (say[an.yuz] || 0) + 1;
          if (an.yuz === 'gul' && onceki !== 'gul') olay++;
          onceki = an.yuz;
        }
      } finally { window.yuzKikirdaSes = orj; }
      return { say, ses, olay };
    };
  });

  // 1) Yakın oyuncu: kıkırdama, dil ve kırpma kareleri görülür; her kıkırdama olayında bir ses çağrısı
  const yakin = await p.evaluate(() => __sim(150));
  ok('yakında kıkırdama karesi görülür', yakin.say.gul > 0, JSON.stringify(yakin));
  ok('yakında dil çıkarma karesi görülür', yakin.say.dil > 0, JSON.stringify(yakin));
  ok('kırpma karesi hâlâ görülür', yakin.say.kirp > 0, JSON.stringify(yakin));
  ok('çoğu zaman düz yüz (ifade kısa sürer)', yakin.say.null > (yakin.say.gul + yakin.say.dil + yakin.say.kirp) * 3, JSON.stringify(yakin));
  ok('her kıkırdama olayında tek ses isteği', yakin.olay >= 4 && yakin.ses === yakin.olay, JSON.stringify(yakin));
  // 2) Uzak oyuncu: dil yok, ses yok (kıkırdama görüntüsü var)
  const uzak = await p.evaluate(() => __sim(900));
  ok('uzakta dil çıkarma yok', uzak.say.dil === 0, JSON.stringify(uzak));
  ok('uzakta kıkırdama sesi yok', uzak.ses === 0 && uzak.say.gul > 0, JSON.stringify(uzak));
  // 3) Belirlenimli: aynı kimlik aynı sonuç, başka kimlik başka zamanlama
  const yine = await p.evaluate(() => __sim(150));
  const baska = await p.evaluate(() => __sim(150, 'g2'));
  ok('aynı kimlik aynı ifade dizisi', JSON.stringify(yine) === JSON.stringify(yakin), JSON.stringify(yine));
  ok('başka kimlik başka zamanlama', JSON.stringify(baska) !== JSON.stringify(yakin), JSON.stringify(baska));
  // 4) Vurulunca acı, kıkırdamadan önceliklidir
  const aci = await p.evaluate(() => {
    __kur(); game.player.x = 150; game.player.y = 0;
    const g = __g({ id: 'g1', hp: 3, maxHp: 3 }); const c = __ctx(); const an = {};
    const orj = window.yuzKikirdaSes; window.yuzKikirdaSes = () => true;
    let t = 1000, ilkGul = -1;
    try {
      for (; t < 60000; t += 16) { c.save(); yuzUygula(c, g, 1, t, an); c.restore(); if (an.yuz === 'gul') { ilkGul = t; break; } }
      g.hp = 2; t += 16; c.save(); yuzUygula(c, g, 1, t, an); c.restore();
    } finally { window.yuzKikirdaSes = orj; }
    return { ilkGul, yuz: an.yuz };
  });
  ok('kıkırdarken vurulunca acı yüzü', aci.ilkGul > 0 && aci.yuz === 'aci', JSON.stringify(aci));
  // 5) Ses: kapalıyken çalmaz; açıkken çalar, 2,6 sn içinde ikinci kez çalmaz, zorla çalar
  const ses = await p.evaluate(() => {
    const eskiE = audio.enabled, eskiC = audio.ctx;
    try {
      audio.ctx = audio.ctx || new (window.AudioContext || window.webkitAudioContext)();
      audio.enabled = false; const kapali = yuzKikirdaSes(__g({}), true);
      audio.enabled = true; const g = __g({ size: 40 });
      const bir = yuzKikirdaSes(g, true); const iki = yuzKikirdaSes(g); const uc = yuzKikirdaSes(__g({ size: 18 }), true);
      return { kapali, bir, iki, uc };
    } catch (e) { return { hata: e.message }; } finally { audio.enabled = eskiE; audio.ctx = eskiC; }
  });
  ok('ses kapalıyken kıkırdama çalmaz', ses.kapali === false, JSON.stringify(ses));
  ok('kıkırdama sesi çalar (WebAudio, hatasız)', ses.bir === true && ses.uc === true, JSON.stringify(ses));
  ok('kısa aralıkta ikinci kıkırdama sesi yok', ses.iki === false, JSON.stringify(ses));
  // 6) Resim seçimi: Dünya Turu TR'de -gul / -dil kareleri çizilir
  await p.evaluate(() => __kur('TR'));
  for (const k of ['hayalet-normal-tr-gul', 'hayalet-normal-tr-dil', 'hayalet-mini-tr-gul', 'hayalet-atici-tr-dil']) ok(`ülke resmi tembel yüklenir: ${k}`, await p.evaluate((k) => __bekle(k), k));
  const tr = await p.evaluate(() => {
    const c = __ctx(); const r = {}; const ciz = [];
    const orj = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) { if (im && im.src) ciz.push(im.src.split('/').pop().replace('.webp', '')); return orj.call(this, im, ...a); };
    try {
      for (const [ad, g] of [['normal', __g({})], ['atici', __g({ isShooter: true })]]) for (const yuz of ['gul', 'dil']) {
        ciz.length = 0; c.save(); hayaletResmiCiz(c, g, 1, '#ffffff', false, { yuz, yuzVar: true, beyaz: 0, sarj: 0 }); c.restore(); r[`${ad}-${yuz}`] = ciz.slice();
      }
    } finally { CanvasRenderingContext2D.prototype.drawImage = orj; }
    return r;
  });
  ok('Dünya Turu TR: kıkırdama ve dil kareleri çizilir', tr['normal-gul'].some((k) => /hayalet-normal-tr-gul/.test(k)) && tr['normal-dil'].some((k) => /hayalet-normal-tr-dil/.test(k)) && tr['atici-gul'].some((k) => /hayalet-atici-tr-gul/.test(k)), JSON.stringify(tr));
  // 7) Resim yoksa taban resim (hata yok): listede olmayan ülke kodu için kod çizimi yedeği bozulmaz
  const yedek = await p.evaluate(() => {
    const k = 'hayalet-normal-tr-gul', orj = GORSEL_LISTESI[k]; delete GORSEL_LISTESI[k];
    let hata = null; try { const c = __ctx(); c.save(); hayaletResmiCiz(c, __g({}), 1, '#ffffff', false, { yuz: 'gul', yuzVar: true, beyaz: 0, sarj: 0 }); c.restore(); } catch (e) { hata = e.message; }
    GORSEL_LISTESI[k] = orj; return hata;
  });
  ok('kıkırdama resmi yokken hata yok', yedek === null, String(yedek));
  // 8) Kaynakta Math.random yok
  const kaynak = fs.readFileSync(path.join(WWW, 'hayalet-yuz.js'), 'utf8');
  ok('hayalet-yuz.js: Math.random yok', !/Math\.random/.test(kaynak));
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
