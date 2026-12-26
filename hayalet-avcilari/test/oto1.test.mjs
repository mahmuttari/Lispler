// OTO1: deneme sayfasının otomatik oynatıcısı (araclar/deneme-oto.js). Deneme klasörü deneme_hazirla.py ile geçici dizine üretilir.
// 🤖 açıkken 3-4 dk içinde en az bir Dünya Turu bölümünü bitirip sonrakine geçer; öldürme > 20, avcı konumu değişir, sayfa hatası yok,
// mağaza/çevrimiçi ekranlara girilmez; 🤖 kapalıyken girdi üretilmez; www/ altında deneme-oto.js yoktur.
// Çalıştırma: node hayalet-avcilari/test/oto1.test.mjs   (OTO_SURE_SN=360 üst sınır, OTO_EKRAN=<klasör> ortam değişkenleri isteğe bağlı)
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
// J1 (6 Ara 2026): 210 sn sabit eşik makine hızına bağlıydı (yerel makinede bölüm 261. sn'de bitti, sınama düştü). Üst sınır 360 sn;
// bir Dünya Turu bölümü bitip en az ALT_SURE oynanınca bekleme erken biter (hızlı makinede kısa kalır).
const SURE = Number(process.env.OTO_SURE_SN || 360) * 1000, ALT_SURE = 60000;
const EKRAN = process.env.OTO_EKRAN || '';

const sonuclar = [];
const sina = (ad, fn) => { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } };

// www'de deneme betiği olmamalı
sina('www/ altında deneme-oto.js yok', () => {
  assert.equal(fs.existsSync(path.join(KOK, 'www', 'deneme-oto.js')), false);
  assert.equal(fs.readFileSync(path.join(KOK, 'www', 'index.html'), 'utf8').includes('deneme-oto'), false);
});
sina('deneme-oto.js Math.random kullanmaz', () => {
  const k = fs.readFileSync(path.join(KOK, 'araclar', 'deneme-oto.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//, '');
  assert.equal(/Math\.random/.test(k), false);
});

const TMP = fs.mkdtempSync(path.join(process.env.OTO_TMP || os.tmpdir(), 'oto1-'));
const DENEME = path.join(TMP, 'deneme');
execFileSync('python3', [path.join(KOK, 'araclar', 'deneme_hazirla.py'), DENEME, path.join(KOK, 'www')], { stdio: 'ignore' });
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(DENEME, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(DENEME) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [], acilisDurum = [];
async function sayfa(oto) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((oto) => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('deneme-oto', '1'); // eski sürümün sakladığı tercih: artık yok sayılır, 🤖 her açılışta kapalı başlar
  }, oto);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof window.__denemeOtoRapor === 'function', null, { timeout: 60000 });
  acilisDurum.push(await p.evaluate(() => window.__denemeOto()));
  if (oto) await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) { bt.click(); break; } });
  return p;
}
const rapor = (p) => p.evaluate(() => {
  const r = window.__denemeOtoRapor();
  r.x = game.player ? Math.round(game.player.x) : null; r.y = game.player ? Math.round(game.player.y) : null;
  r.level = game.running ? game.level : null; r.online = online.mode; r.guc = window.__denemeGuc();
  return r;
});

try {
  // ---- 1) 🤖 açıkken ----
  const p = await sayfa(true);
  const konumlar = new Set();
  const bas = Date.now();
  let son = null, enYuksekUlke = 0, enSon = 0, ekranSay = 0;
  while (Date.now() - bas < SURE) {
    await p.waitForTimeout(5000);
    son = await rapor(p);
    if (son.x != null) konumlar.add(Math.round(son.x / 100) + ',' + Math.round(son.y / 100));
    if (son.ulkeTamam > enYuksekUlke) enYuksekUlke = son.ulkeTamam;
    if (EKRAN && ekranSay < 2 && son.mod !== 'menu' && Date.now() - bas > (ekranSay + 1) * 40000) {
      fs.mkdirSync(EKRAN, { recursive: true });
      await p.screenshot({ path: path.join(EKRAN, `oto-${++ekranSay}.png`) });
    }
    console.log(`[${Math.round((Date.now() - bas) / 1000)}s] ${son.mod} bolum=${son.bolum} ulke=${son.ulke} tamam=${son.bolumTamam}/${son.ulkeTamam} öldürme=${son.oldurme} ölüm=${son.olum} takılma=${son.takilma} girdi=${son.girdi} hata=${son.hataSay} x=${son.x}`);
    if (enYuksekUlke >= 1 && Date.now() - bas >= ALT_SURE) break;
  }
  console.log('RAPOR', JSON.stringify(son));
  sina('🤖 her açılışta kapalı başlar (saklı "1" tercihi yok sayılır)', () => assert.equal(acilisDurum[0], false));
  sina('🤖 açılınca 💪 de açık', () => assert.equal(son.guc, true));
  // ARC1: tank zorla çıkarılır; oynatıcı gerçek Bin düğmesiyle biner, sürer, bir nedenle (geçit/yanıyor/takıldı) iner
  await p.evaluate(() => { if (game.running && !game.levelTransitioning) aracKur(true); });
  // Tanı: avcıyı araçtan çıkaran her çağrının yığını (madde kalırsa iletide görünür)
  await p.evaluate(() => { const es = window.aracOyuncuyuGeriVer; window.__aracCikis = []; window.aracOyuncuyuGeriVer = function () { window.__aracCikis.push((new Error().stack || '').split(String.fromCharCode(10)).slice(2, 6).map((s) => s.trim()).join(' < ')); return es.apply(this, arguments); }; });
  let tk = null;
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(1000);
    tk = await p.evaluate(() => ({ o: window.__denemeOtoRapor().oturum, neden: window.__denemeOtoRapor().tankInNeden, var: !!aracTank, icinde: !!(aracTank && aracTank.icinde), cikis: (window.__aracCikis || []).slice(-3), dead: !!(game.player && game.player.dead), bolum: game.level }));
    if (tk.o.tankBin >= 1 && !tk.icinde) break;
  }
  console.log('TANK', JSON.stringify(tk));
  sina('tanka biner (Bin düğmesi)', () => assert.ok(tk.o.tankBin >= 1, JSON.stringify(tk)));
  sina('tanktan iner ya da sürmeyi sürdürür; patlatmadan', () => { assert.ok(tk.o.tankIn >= 1 || tk.icinde, JSON.stringify(tk)); assert.equal(tk.o.tankPatladi, 0); });
  sina('en az bir Dünya Turu bölümü bitti, sıradakine geçildi', () => assert.ok(son.ulkeTamam >= 1, 'ulkeTamam=' + son.ulkeTamam));
  sina('öldürme > 20', () => assert.ok(son.oldurme > 20, 'oldurme=' + son.oldurme));
  sina('avcı konumu değişti (çok bölgede bulundu)', () => assert.ok(konumlar.size >= 5, 'bölge=' + konumlar.size));
  sina('girdi üretildi', () => assert.ok(son.girdi > 100));
  sina('oynatıcı kendi hatası yok', () => assert.deepEqual(son.sonHatalar.filter((h) => h.startsWith('oto:')), []));
  sina('mağaza/karakter/çevrimiçi ekranına girilmedi (satın alma yok)', () => assert.equal(son.satinAlma, 0));
  sina('çevrimiçi kip null kaldı', () => assert.equal(son.online ?? null, null));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
  // 🤖 kapat: girdi durur
  await p.evaluate(() => { for (const bt of document.querySelectorAll('button')) if (/🤖/.test(bt.textContent)) bt.click(); });
  await p.waitForTimeout(1500);
  const k1 = await rapor(p); await p.waitForTimeout(4000); const k2 = await rapor(p);
  sina('🤖 kapatılınca girdi üretilmez', () => { assert.equal(k2.girdi, k1.girdi); assert.equal(k2.acik, false); });
  await p.context().close();

  // ---- 2) 🤖 kapalıyken ----
  const q = await sayfa(false);
  await q.evaluate(() => { welcomeContinue(); });
  await q.waitForTimeout(300);
  await q.evaluate(() => { document.getElementById('name-input').value = 'Deneme'; submitName(); });
  await q.waitForTimeout(500);
  await q.evaluate(() => startGame({ tur: true, ulke: 1 }));
  await q.waitForTimeout(1500);
  const c1 = await rapor(q);
  await q.waitForTimeout(8000);
  const c2 = await rapor(q);
  sina('🤖 kapalıyken girdi yok, avcı yerinde', () => { assert.equal(c2.girdi, 0); assert.equal(c2.acik, false); assert.ok(Math.hypot(c2.x - c1.x, c2.y - c1.y) < 2); });
} finally {
  await b.close(); sunucu.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
