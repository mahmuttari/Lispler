// DUG2: düğmelerin yeri (kullanıcı, 30 Ara 2026: "Butonların yeri ayarlanabilir olsun"). Düzenek dug1.test.mjs ile aynı.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = process.env.DUG1_WWW || path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const arg = process.argv.slice(2);
const ei = arg.indexOf('--ekran');
const EKRAN = ei >= 0 ? arg[ei + 1] : null;
if (EKRAN) fs.mkdirSync(EKRAN, { recursive: true });
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
let basarisiz = 0; const T0 = Date.now();
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); if (process.env.ANLIK) console.log(((Date.now() - T0) / 1000).toFixed(0), '✓', ad); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];

// kalici: true ise localStorage her açılışta sıfırlanmaz (yeniden açma sınaması)
async function sayfa(en = 844, boy = 390, dil = 'tr', ctx0 = null, kayit = null) {
  const ctx = ctx0 || await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}/${dil}: ${e.stack || e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|Firebase SDK/.test(m.text())) hatalar.push(`konsol ${en}x${boy}/${dil}: ${m.text()}`); });
  await p.addInitScript(([d, k]) => {
    if (!sessionStorage.getItem('dug1-ilk')) {
      sessionStorage.setItem('dug1-ilk', '1');
      localStorage.setItem('hayaletAvcilariDil', d);
      localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
      localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
      if (k) localStorage.setItem('hayaletAvcilariSave_v1', k);
    }
  }, [dil, kayit]);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof dugmeDuzenUygula === 'function' && !!GORSEL_LISTESI);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      const u = save.upgradesByChar[save.selectedChar]; u.speed = u.damage = u.fireRate = u.range = 10;
      save.totemGorulen = { [save.selectedChar]: 3 };
      if (ek.balon) save.balon = true;
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = []; game.ghosts = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; game.pet = null;
      P.x = game.worldW / 2; P.y = game.worldH / 2; game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      const stok = ensureAmmoStock(game.player.charKey); Object.keys(WEAPONS).forEach((k) => { stok[k] = 5; }); save.silahSecim = [];
      refreshWeaponBar(); if (typeof balonDugmeYaz === 'function') balonDugmeYaz(true); if (typeof totemDugmeYaz === 'function') totemDugmeYaz(true);
      return P;
    };
    window.__dd = (d) => { save.dugmeDuzen = dugmeDuzenTemizle(d); persistSave(); dugmeDuzenUygula(); refreshWeaponBar(); balonDugmeYaz(true); totemDugmeYaz(true); if (typeof aracHudGuncelle === 'function') aracHudGuncelle(); };
    // her öğenin merkezi (görünüyorsa)
    window.__k = () => {
      const r = (e) => { if (!e || getComputedStyle(e).display === 'none') return null; const q = e.getBoundingClientRect(); return q.width ? { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width, h: q.height, l: q.left, r: q.right, t: q.top, b: q.bottom } : null; };
      return {
        joy: r(document.getElementById('joystick')), inv: r(document.getElementById('inv-btn')),
        slot: [...document.querySelectorAll('#weapon-bar > *')].map(r),
        balon: r(document.getElementById('balon-btn')),
        totem: ['ok', 'kalkan', 'simsek'].map((t) => r(document.getElementById('totem-' + t))),
        ates: r(document.getElementById('arac-ates')), bin: r(document.getElementById('arac-bin')),
        W: innerWidth, H: innerHeight,
      };
    };
  });
  return p;
}
const yakin = (a, b2, tol, ad) => assert.ok(Math.abs(a - b2) <= tol, `${ad}: ${a} ≠ ${b2} (±${tol})`);
async function foto(p, ad) { if (EKRAN) await p.screenshot({ path: path.join(EKRAN, ad + '.png') }); }
const bekle = (p, ms = 350) => p.waitForTimeout(ms);


const PARCA = { joy: '.dd-p-joy', eylem: '.dd-p-ana', birlik: '.dd-p-birlik', sohbet: '.dd-p-sohbet', balon: '.dd-p-balon', totem: '.dd-p-totem' };
const kaynak = (p, k) => p.evaluate(([k, s]) => { const q = document.querySelector(`#dd-sahne .dd-kutu[data-oge="${k}"] ${s}`).getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, [k, PARCA[k]]);
// gerçek dokunuş (CDP), fare değil
async function surukle(p, k, x, y) {
  const c = await p.context().newCDPSession(p), a = await kaynak(p, k);
  const yolla = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q.x, y: q.y }] : [] });
  await yolla('touchStart', a);
  for (let i = 1; i <= 6; i++) await yolla('touchMove', { x: a.x + (x - a.x) * i / 6, y: a.y + (y - a.y) * i / 6 });
  if (k === 'joy') { const o = await p.evaluate(() => { const e = document.getElementById('dd-panel'); return [document.getElementById('screen-dugme').classList.contains('dd-suruk'), getComputedStyle(e).pointerEvents]; }); sina('sürüklerken panel saydam ve dokunuşu geçirir', () => assert.deepEqual(o, [true, 'none'])); }
  await yolla('touchEnd'); await bekle(p, 150); await c.detach();
}
const yer = (p) => p.evaluate(() => {
  const r = (id) => { const e = document.getElementById(id), eski = e.style.display; if (getComputedStyle(e).display === 'none') e.style.display = 'block'; const q = e.getBoundingClientRect(); e.style.display = eski; return { x: Math.round(q.left + q.width / 2), y: Math.round(q.top + q.height / 2), l: q.left, r: q.right, t: q.top, b: q.bottom }; };
  return { joy: r('joystick'), inv: r('inv-btn'), birlik: r('birlik-btn'), sohbet: r('emoji-btn'), balon: r('balon-btn'), W: innerWidth, H: innerHeight };
});
const birlikAc = (p) => p.evaluate(() => { document.getElementById('birlik-btn').style.display = 'flex'; dugmeDuzenUygula(); });

try {
  const BOYLAR = (process.env.BOY || '360x640,412x780,780x360,915x412').split(',').map((x) => x.split('x').map(Number));
  for (const [en, boy] of BOYLAR) {
    const ad = `${en}×${boy}`, p = await sayfa(en, boy, 'tr');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p, 600); await birlikAc(p); await bekle(p, 100); // ekran giriş animasyonu (12 px kayma) bitsin
    const V = await yer(p);
    // varsayılan önizleme gerçek düğmelerle örtüşür (birlik.js ve style.css'teki yer)
    const M = await p.evaluate(() => dugmeMerkezler());
    sina(`${ad} önizleme gerçek yerle aynı: birlik, sohbet`, () => { yakin(M.birlik.x, V.birlik.x, 2, 'b.x'); yakin(M.birlik.y, V.birlik.y, 2, 'b.y'); yakin(M.sohbet.x, V.sohbet.x, 2, 's.x'); yakin(M.sohbet.y, V.sohbet.y, 2, 's.y'); });
    await p.evaluate(() => { pauseGame(); }); await bekle(p);
    await p.click('#screen-pause button[onclick="dugmeDuzenAc()"]'); await bekle(p); await p.addStyleTag({ content: '.kol-bildirim{display:none !important}' }); await foto(p, `${en}x${boy}-1-acilis`);
    // dokunup bırakmak hiçbir şeyi değiştirmez
    const k0 = await kaynak(p, 'joy'); await p.touchscreen.tap(k0.x, k0.y); await bekle(p, 100);
    const mod0 = await p.evaluate(() => save.dugmeDuzen.mod); sina(`${ad} dokunuştan sonra otomatik`, () => assert.equal(mod0, 'otomatik'));
    // Özel seçilmeden doğrudan sürükle; panel sahnenin üstünü kapatıyorsa ⇅ ile alta/üste alınır
    const hedef = { x: Math.round(en * 0.42), y: Math.round(boy * 0.66) };
    await surukle(p, 'joy', hedef.x, hedef.y);
    const A = await yer(p), kay = await p.evaluate(() => save.dugmeDuzen);
    sina(`${ad} doğrudan sürükleme özel kipe geçer, joystick taşınır`, () => { assert.equal(kay.mod, 'ozel'); assert.ok(Math.hypot(A.joy.x - V.joy.x, A.joy.y - V.joy.y) > 20, JSON.stringify(A.joy)); });
    sina(`${ad} öteki düğmeler yerinde kalır`, () => { for (const k of ['inv', 'sohbet', 'balon']) { yakin(A[k].x, V[k].x, 6, k + '.x'); yakin(A[k].y, V[k].y, 6, k + '.y'); } });
    sina(`${ad} yalnız bu yön kaydedilir`, () => { const [dolu, bos] = boy > en ? [kay.dikey, kay.konum] : [kay.konum, kay.dikey]; assert.ok(dolu.joy); assert.deepEqual(bos, {}); });
    // birlik ve sohbet taşınır
    await surukle(p, 'birlik', en * 0.5, boy * 0.5); await surukle(p, 'sohbet', 30, boy * 0.55); await birlikAc(p); await bekle(p, 100);
    const B = await yer(p);
    sina(`${ad} birlik ve sohbet taşınır`, () => { for (const k of ['birlik', 'sohbet']) assert.ok(Math.hypot(B[k].x - V[k].x, B[k].y - V[k].y) > 20, k + JSON.stringify([V[k], B[k]])); });
    // ekran dışına ve ⏸ üstüne bırakma
    await surukle(p, 'sohbet', en + 80, -60);
    const C = await yer(p), pq = await p.evaluate(() => { const q = document.querySelector('.pause-btn').getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; });
    sina(`${ad} düğme ekran dışına çıkmaz, duraklat düğmesini örtmez`, () => { const s = C.sohbet; assert.ok(s.l >= 0 && s.t >= 0 && s.r <= en && s.b <= boy, JSON.stringify(s)); assert.ok(!(s.l < pq.r && s.r > pq.l && s.t < pq.b && s.b > pq.t), JSON.stringify([s, pq])); });
    // üst üste binme: kutular
    const cak = await p.evaluate(() => { const K = dugmeMerkezler(); return DUGME_OGELER.filter((k) => ['joy', 'sohbet', 'birlik'].includes(k) && dugmeCakisir(k, K[k].x, K[k].y, dugmeKutular(K, k))); });
    sina(`${ad} taşınan düğmeler üst üste binmez`, () => assert.deepEqual(cak, []));
    await foto(p, `${en}x${boy}-2-tasindi`);
    // öteki yöne dönünce varsayılan, geri dönünce kendi yeri
    await p.setViewportSize({ width: boy, height: en }); await bekle(p, 400);
    const D = await p.evaluate(() => ({ M: dugmeMerkezler(), V: dugmeVarsayilanMerkezler() }));
    sina(`${ad} telefon dönünce öbür yön varsayılan`, () => { for (const k of ['joy', 'eylem', 'birlik', 'sohbet']) { yakin(D.M[k].x, D.V[k].x, 1, k); yakin(D.M[k].y, D.V[k].y, 1, k); } });
    await p.setViewportSize({ width: en, height: boy }); await bekle(p, 400);
    const G = await yer(p); sina(`${ad} geri dönünce kendi yerleşimi`, () => { yakin(G.joy.x, C.joy.x, 2, 'x'); yakin(G.joy.y, C.joy.y, 2, 'y'); });
    // kayıt yeniden açılışta sürer
    await p.click('#dd-bitti'); await bekle(p, 150); await p.evaluate(() => { resumeGame(); dugmeDuzenUygula(); }); await bekle(p); await foto(p, `${en}x${boy}-3-oyunda`);
    const kaynakKayit = await p.evaluate(() => JSON.stringify(save.dugmeDuzen)); await p.reload(); await p.waitForFunction(() => typeof dugmeKayit === 'function' && !!GORSEL_LISTESI);
    const sonra = await p.evaluate(() => JSON.stringify(dugmeKayit())); sina(`${ad} oyun yeniden açılınca kayıt durur`, () => assert.deepEqual(JSON.parse(sonra), JSON.parse(kaynakKayit)));
    // sıfırla
    await p.evaluate(() => { dugmeDuzenAc(); }); await p.click('#dd-sifirla'); await bekle(p, 150);
    const S = await p.evaluate(() => save.dugmeDuzen), SY = await p.evaluate(() => dugmeMerkezler()); sina(`${ad} ↺ Sıfırla varsayılana döner`, () => { assert.deepEqual(S, { mod: 'otomatik', olcek: 1, konum: {} }); yakin(SY.sohbet.x, V.sohbet.x, 4, 'sohbet'); /* yatayda can göstergesinin eni oyun dışında 3 px oynar */ });
    await p.context().close();
  }
  { // eski kayıt: konum iki yönde de geçerli; dikeyde sürüklenince yalnız dikey değişir
    const p = await sayfa(390, 760, 'tr'); await p.evaluate(() => __sahne({ balon: true }));
    const r = await p.evaluate(() => { __dd({ mod: 'ozel', olcek: 1, konum: { joy: { x: .3, y: .6 }, eylem: { x: .75, y: .85 } } }); const once = dugmeOzelMerkez('joy'); dugmeYonHazirla(); dugmeKonumYaz('joy', 120, 300); return { once, d: save.dugmeDuzen }; });
    sina('eski kayıt dikeyde geçerli, sonra ayrışır', () => { yakin(r.once.x, 117, 1, 'x'); assert.equal(r.d.konum.joy.x, 0.3); assert.ok(r.d.dikey.joy.x > 0.3); });
    await p.context().close();
  }
} catch (e) { basarisiz++; sonuclar.push('✗ ' + (e.stack || e)); }
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
await b.close(); sunucu.close();
fs.writeSync(1, sonuclar.join('\n') + '\n' + `DUG2: ${sonuclar.length - basarisiz}/${sonuclar.length} geçti` + '\n'); process.exit(basarisiz ? 1 : 0);
