// Hayalet Avcıları — TOT2: totemi sürükleyerek yerleştirme (totem.js): kısa dokunuş oyuncunun yerine diker; düğmeden sürükleyip bırakınca hedefe diker;
// menzil dışı sınıra kenetlenir; duvar/su/lav üstünde en yakın boş yere kayar; düğmeye geri bırakma / ikinci parmak / Esc iptal; bekleme ve kilitte sürükleme yok;
// joystick ikinci parmakla çalışır; fareyle çalışır; az kipte ucuz önizleme; RTL; Math.random yok; çevrimiçi alan yok; 6 dilli ipucu.
// Çalıştırma: node test/tot2.test.mjs   (TOT2_PNG=<klasör> verilirse ekran görüntüleri kaydedilir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PNG = process.env.TOT2_PNG || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/tot2';
fs.mkdirSync(PNG, { recursive: true });
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.replace(/\n/g,' ').slice(0,400)}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(en = 390, boy = 844, azHareket = false, dil = 'tr', karanlik = false) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, hasTouch: true, reducedMotion: azHareket ? 'reduce' : 'no-preference', colorScheme: karanlik ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof totemKullan === 'function' && typeof totemSurukleBasla === 'function' && !!GORSEL_LISTESI);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; // döngü elle sürülür: deterministik
    window.__sv = (toplam, hasar) => {
      const ck = save.selectedChar, u = save.upgradesByChar[ck];
      u.speed = u.damage = u.fireRate = u.range = 0;
      let kalan = toplam;
      if (hasar != null) { u.damage = Math.min(10, hasar); kalan -= u.damage; }
      for (const k of ['speed', 'fireRate', 'range', 'damage']) { const ekle = Math.min(10 - u[k], Math.max(0, kalan)); u[k] += ekle; kalan -= ekle; }
      return ck;
    };
    window.__sahne = (ek = {}) => {
      save.playerName = save.playerName || 'Deniz';
      window.__sv(ek.toplam ?? 40, ek.hasar);
      save.totemGorulen = ek.gorulen ?? { [save.selectedChar]: 3 };
      startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bot = null; game.bossSpawnTimer = 1e9;
      game.walls = []; game.waters = []; game.spikes = []; game.lavas = [];
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = []; game.particles = [];
      const P = game.player; P.dead = false; P.invuln = 1e9; P.hp = 99; P.maxHp = 99; P.range = 0; game.pet = null;
      P.facing = 0; P.x = game.worldW / 2; P.y = game.worldH / 2;
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      window.__t = performance.now();
      refreshWeaponBar(); totemDugmeYaz(true);
      return P;
    };
    window.__gh = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, speed: 0, hp: 5, maxHp: 5, size: 40 }, ek); game.ghosts.push(g); return g; };
    window.__ilerle = (sn, fn, dt = 1 / 60) => { const n = Math.round(sn / dt); for (let i = 0; i < n; i++) { window.__t += dt * 1000; update(dt, window.__t); if (fn) fn(i); } };
    // Sentetik işaretçi olayları (pointerId ayrımı): hedef verilmezse pencereye
    window.__pe = (tip, id, x, y, hedef, tipi = 'touch') => (hedef || window).dispatchEvent(new PointerEvent(tip, { pointerId: id, pointerType: tipi, isPrimary: true, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    window.__merkez = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    // Düğmeden basıp hedef DÜNYA noktasına (parmak ofsetli) sürükler; bırakmaz
    window.__sur = (tur, hx, hy, id = 2) => {
      const el = document.getElementById('totem-' + tur), c = __merkez(el), vs = game.viewScale || 1;
      const fx = (hx - game.camera.x) * vs, fy = (hy - game.camera.y) * vs + TOTEM_SURUKLE.ofset;
      __pe('pointerdown', id, c.x, c.y, el);
      __pe('pointermove', id, (c.x + fx) / 2, (c.y + fy) / 2, el);
      __pe('pointermove', id, fx, fy, el);
      return { fx, fy, cx: c.x, cy: c.y, el };
    };
  });
  return p;
}

try {
  const p = await sayfa();

  // ---------------- 1) kısa dokunuş: oyuncunun yerine ----------------
  const tap = await p.evaluate(() => {
    const P = __sahne(); const el = document.getElementById('totem-ok'), c = __merkez(el);
    __pe('pointerdown', 1, c.x, c.y, el); __pe('pointermove', 1, c.x + 4, c.y + 3, el); __pe('pointerup', 1, c.x + 4, c.y + 3);
    el.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true })); // gerçek tarayıcıdaki ardışık click
    const T = totemDurum().t.ok;
    return { var: !!T, d: T ? Math.hypot(T.x - P.x, T.y - P.y) : -1, bekle: totemDurum().bekle.ok, say: totemDurum().say, sur: totemSurukleDurum() };
  });
  sina('1) kısa dokunuş totemi oyuncunun yerine diker (tek kez; click yinelemez)', () => {
    assert.equal(tap.var, true); assert.ok(tap.d < 1); assert.equal(tap.bekle, 75); assert.equal(tap.say, 1); assert.equal(tap.sur, null);
  });
  const klavye = await p.evaluate(() => { const P = __sahne(); document.getElementById('totem-kalkan').click(); const T = totemDurum().t.kalkan; return !!T && Math.hypot(T.x - P.x, T.y - P.y) < 1; });
  sina('1) program/klavye tıklaması (detail 0) hâlâ oyuncunun yerine diker (oto oynatıcı uyumu)', () => assert.equal(klavye, true));

  // ---------------- 2) sürükle-bırak hedef noktaya ----------------
  const surukle = await p.evaluate(() => {
    const P = __sahne(); const hx = P.x + 120, hy = P.y - 90;
    const s = __sur('ok', hx, hy);
    const onizleme = totemOnizBilgi(); const durum = totemSurukleDurum();
    const sinifli = s.el.classList.contains('suruk');
    __pe('pointerup', 2, s.fx, s.fy);
    const T = totemDurum().t.ok;
    return { hx, hy, onizleme, durum, sinifli, T: T && { x: T.x, y: T.y }, bekle: totemDurum().bekle.ok, sinifSonra: s.el.classList.contains('suruk'), oyunDevam: game.running && !game.paused };
  });
  sina('2) sürüklerken önizleme açık, geçerli ve hedefte; düğme soluk', () => {
    assert.ok(surukle.durum && surukle.durum.aktif); assert.ok(surukle.onizleme); assert.equal(surukle.onizleme.gecerli, true); assert.equal(surukle.onizleme.kenetli, false);
    assert.ok(Math.abs(surukle.onizleme.x - surukle.hx) < 1 && Math.abs(surukle.onizleme.y - surukle.hy) < 1); assert.equal(surukle.sinifli, true); assert.equal(surukle.oyunDevam, true);
  });
  sina('2) bırakınca totem hedef noktaya (±1 hücre = 16 px) dikilir, bekleme başlar, düğme sınıfı gider', () => {
    assert.ok(surukle.T); assert.ok(Math.abs(surukle.T.x - surukle.hx) <= 16 && Math.abs(surukle.T.y - surukle.hy) <= 16, JSON.stringify([surukle.T, surukle.hx, surukle.hy]));
    assert.equal(surukle.bekle, 75); assert.equal(surukle.sinifSonra, false);
  });

  // ---------------- 3) menzil dışı: sınıra kenetlenir ----------------
  const menzil = await p.evaluate(() => {
    const P = __sahne(); const hx = P.x + 40, hy = P.y - 380; // ekranda (390×844) ama 380 px uzak
    const s = __sur('kalkan', hx, hy);
    const o = totemOnizBilgi();
    __pe('pointerup', 2, s.fx, s.fy);
    const T = totemDurum().t.kalkan;
    return { yerMenzil: DENGE.totem.yerMenzil, o, T: T && { x: T.x, y: T.y }, d: T ? Math.hypot(T.x - P.x, T.y - P.y) : -1, aci: T ? Math.atan2(T.y - P.y, T.x - P.x) : 0, aciHedef: Math.atan2(hy - P.y, hx - P.x) };
  });
  sina('3) yerMenzil = 320; menzil dışına çekilince önizleme ve totem sınıra kenetlenir (yön korunur)', () => {
    assert.equal(menzil.yerMenzil, 320); assert.equal(menzil.o.kenetli, true);
    assert.ok(menzil.T); assert.ok(menzil.d <= 320 + 16 && menzil.d >= 300, String(menzil.d)); assert.ok(Math.abs(menzil.aci - menzil.aciHedef) < 0.06);
  });

  // ---------------- 4) duvar/su/lav: kırmızı, en yakın boş yere kayar ----------------
  const duvar = await p.evaluate(() => {
    const P = __sahne(); const hx = P.x + 120, hy = P.y - 100;
    game.walls = [{ x: hx - 50, y: hy - 50, w: 100, h: 100 }];
    const s = __sur('ok', hx, hy);
    const o = totemOnizBilgi();
    __pe('pointerup', 2, s.fx, s.fy);
    const T = totemDurum().t.ok;
    return { o, T: T && { x: T.x, y: T.y }, engelli: T ? totemEngelli(T.x, T.y, DENGE.totem.yer) : null, d: T ? Math.hypot(T.x - hx, T.y - hy) : -1, dOyuncu: T ? Math.hypot(T.x - P.x, T.y - P.y) : -1 };
  });
  sina('4) duvarın üstünde önizleme geçersiz (kırmızı); bırakınca en yakın boş yere kayar (engelsiz, hedefe yakın, menzil içinde)', () => {
    assert.equal(duvar.o.gecerli, false); assert.ok(duvar.T); assert.equal(duvar.engelli, false); assert.ok(duvar.d > 30 && duvar.d <= 90, String(duvar.d)); assert.ok(duvar.dOyuncu <= 320.5);
  });
  const sulav = await p.evaluate(() => {
    const out = {};
    for (const tur of ['waters', 'lavas']) {
      const P = __sahne(); const hx = P.x - 100, hy = P.y - 120;
      game.waters = []; game.lavas = [];
      game[tur] = [{ x: hx - 60, y: hy - 60, w: 120, h: 120 }];
      const gec = totemEngelli(hx, hy, DENGE.totem.yer);
      const s = __sur('simsek', hx, hy); const o = totemOnizBilgi(); __pe('pointerup', 2, s.fx, s.fy);
      const T = totemDurum().t.simsek;
      out[tur] = { gec, gecerli: o.gecerli, T: !!T, engelli: T ? totemEngelli(T.x, T.y, DENGE.totem.yer) : null };
    }
    return out;
  });
  sina('4) su ve lav üstü de geçersiz sayılır ve boş yere kayar', () => {
    for (const k of ['waters', 'lavas']) { assert.equal(sulav[k].gec, true, k); assert.equal(sulav[k].gecerli, false); assert.equal(sulav[k].T, true); assert.equal(sulav[k].engelli, false); }
  });
  const yok = await p.evaluate(() => {
    const P = __sahne(); game.walls = [{ x: P.x - 900, y: P.y - 900, w: 1800, h: 1800 }]; // her yer duvar
    const s = __sur('ok', P.x + 100, P.y - 100); __pe('pointerup', 2, s.fx, s.fy);
    return { T: !!totemDurum().t.ok, bekle: totemDurum().bekle.ok, say: totemDurum().say };
  });
  sina('4) geçerli yer hiç yoksa totem dikilmez ve bekleme başlamaz', () => { assert.equal(yok.T, false); assert.equal(yok.bekle, 0); assert.equal(yok.say, 0); });
  const ekranDisi = await p.evaluate(() => {
    const P = __sahne(); const s = __sur('ok', P.x + 100, P.y - 100);
    __pe('pointermove', 2, 200, -30, s.el); const o = totemOnizBilgi(); __pe('pointercancel', 2, 200, -30);
    return { gecerli: o.gecerli, sur: totemSurukleDurum(), T: !!totemDurum().t.ok };
  });
  sina('4) ekran dışına çıkan parmak: önizleme geçersiz; pointercancel iptal eder', () => { assert.equal(ekranDisi.gecerli, false); assert.equal(ekranDisi.sur, null); assert.equal(ekranDisi.T, false); });

  // ---------------- 5) iptal düzenleri ----------------
  const iptal = await p.evaluate(() => {
    const o = {};
    let P = __sahne(); let s = __sur('ok', P.x + 100, P.y - 100);
    o.once = totemOnizBilgi().iptal;
    __pe('pointermove', 2, s.cx + 5, s.cy - 4, s.el); o.geriIptal = totemOnizBilgi().iptal; __pe('pointerup', 2, s.cx + 5, s.cy - 4);
    o.geri = { T: !!totemDurum().t.ok, bekle: totemDurum().bekle.ok };
    P = __sahne(); s = __sur('ok', P.x + 100, P.y - 100);
    __pe('pointerdown', 4, 195, 600, game.canvas); // ikinci parmak joystick dışında
    o.ikinciSur = totemSurukleDurum(); __pe('pointerup', 2, s.fx, s.fy); __pe('pointerup', 4, 195, 600);
    o.ikinci = { T: !!totemDurum().t.ok, bekle: totemDurum().bekle.ok };
    P = __sahne(); s = __sur('ok', P.x + 100, P.y - 100);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); o.escSur = totemSurukleDurum(); __pe('pointerup', 2, s.fx, s.fy);
    o.esc = { T: !!totemDurum().t.ok, bekle: totemDurum().bekle.ok };
    P = __sahne(); s = __sur('ok', P.x + 100, P.y - 100);
    window.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); o.sagSur = totemSurukleDurum(); __pe('pointerup', 2, s.fx, s.fy);
    o.sag = { T: !!totemDurum().t.ok, bekle: totemDurum().bekle.ok };
    P = __sahne(); s = __sur('ok', P.x + 100, P.y - 100); game.paused = true; __pe('pointerup', 2, s.fx, s.fy); game.paused = false;
    o.duraklat = { T: !!totemDurum().t.ok, bekle: totemDurum().bekle.ok };
    return o;
  });
  sina('5) düğmenin üstüne geri getirilip bırakılırsa dikilmez, bekleme başlamaz (önizleme soluk)', () => { assert.equal(iptal.once, false); assert.equal(iptal.geriIptal, true); assert.deepEqual(iptal.geri, { T: false, bekle: 0 }); });
  sina('5) ikinci parmak (joystick dışı) iptal eder', () => { assert.equal(iptal.ikinciSur, null); assert.deepEqual(iptal.ikinci, { T: false, bekle: 0 }); });
  sina('5) Esc ve sağ tık iptal eder', () => { assert.equal(iptal.escSur, null); assert.deepEqual(iptal.esc, { T: false, bekle: 0 }); assert.equal(iptal.sagSur, null); assert.deepEqual(iptal.sag, { T: false, bekle: 0 }); });
  sina('5) oyun duraklatılmışken bırakma dikmez', () => assert.deepEqual(iptal.duraklat, { T: false, bekle: 0 }));

  // ---------------- 6) bekleme ve kilit: sürükleme yok ----------------
  const kilit = await p.evaluate(() => {
    const o = {};
    let P = __sahne(); totemKullan('ok'); // dikili: ikinci sürükleme yok
    let el = document.getElementById('totem-ok'), c = __merkez(el);
    __pe('pointerdown', 2, c.x, c.y, el); o.aktifKen = totemSurukleDurum(); __pe('pointerup', 2, c.x, c.y);
    __ilerle(23); // ömür bitti, bekleme sürüyor
    o.durum = { t: !!totemDurum().t.ok, bekle: Math.round(totemDurum().bekle.ok) };
    __pe('pointerdown', 2, c.x, c.y, el); o.bekleSur = totemSurukleDurum(); __pe('pointermove', 2, c.x + 60, c.y - 90, el); o.bekleSur2 = totemSurukleDurum();
    __pe('pointerup', 2, c.x + 60, c.y - 90);
    o.say = totemDurum().say;
    P = __sahne({ toplam: 7 }); el = document.getElementById('totem-ok'); // kilitli
    o.kilitGorunur = getComputedStyle(el).display; __pe('pointerdown', 2, 100, 100, el); o.kilitSur = totemSurukleDurum(); __pe('pointerup', 2, 100, 100);
    return o;
  });
  sina('6) dikiliyken ve bekleme sürerken sürükleme başlamaz', () => { assert.equal(kilit.aktifKen, null); assert.equal(kilit.durum.t, false); assert.ok(kilit.durum.bekle > 40); assert.equal(kilit.bekleSur, null); assert.equal(kilit.bekleSur2, null); assert.equal(kilit.say, 1); });
  sina('6) kilitli totem sürüklenemez', () => { assert.equal(kilit.kilitGorunur, 'none'); assert.equal(kilit.kilitSur, null); });

  // ---------------- 7) joystick ikinci parmakla çalışır ----------------
  const joy = await p.evaluate(() => {
    const P = __sahne(); const s = __sur('ok', P.x + 100, P.y - 100);
    const jy = document.getElementById('joystick'), jr = jy.getBoundingClientRect(), jx = jr.left + jr.width / 2 + 30, jyy = jr.top + jr.height / 2;
    __pe('pointerdown', 3, jx, jyy, jy);
    const dir = { x: game.inputDir.x, y: game.inputDir.y }, sur = totemSurukleDurum();
    const onizleme = !!totemOnizBilgi();
    __pe('pointerup', 3, jx, jyy);
    const dirSonra = { x: game.inputDir.x, y: game.inputDir.y }, surSonra = totemSurukleDurum();
    __pe('pointerup', 2, s.fx, s.fy);
    return { dir, sur, onizleme, dirSonra, surSonra, T: !!totemDurum().t.ok };
  });
  sina('7) sürüklerken joystick ikinci parmakla yön verir; sürükleme bozulmaz, joystick bırakılınca da sürer ve totem dikilir', () => {
    assert.ok(joy.dir.x > 0.1); assert.ok(joy.sur && joy.sur.aktif); assert.equal(joy.onizleme, true); assert.equal(joy.dirSonra.x, 0); assert.ok(joy.surSonra && joy.surSonra.aktif); assert.equal(joy.T, true);
  });
  const baskaId = await p.evaluate(() => {
    const P = __sahne(); const s = __sur('ok', P.x + 100, P.y - 100);
    __pe('pointermove', 9, 10, 10, s.el); __pe('pointerup', 9, 10, 10); // başka işaretçinin olayları sürüklemeyi bozmaz
    const hâlâ = totemSurukleDurum(); __pe('pointerup', 2, s.fx, s.fy);
    return { hâlâ: !!hâlâ, T: !!totemDurum().t.ok };
  });
  sina('7) başka pointerId\'nin hareket/bırakma olayları sürüklemeyi etkilemez', () => { assert.equal(baskaId.hâlâ, true); assert.equal(baskaId.T, true); });

  // ---------------- 8) fareyle çalışır (gerçek fare olayları) ----------------
  const dg = await p.evaluate(() => { const P = __sahne(); const c = __merkez(document.getElementById('totem-simsek')); const vs = game.viewScale || 1; return { c, vs, hx: (P.x + 110 - game.camera.x) * vs, hy: (P.y - 120 - game.camera.y) * vs, px: P.x, py: P.y, cam: { x: game.camera.x, y: game.camera.y } }; });
  await p.mouse.move(dg.c.x, dg.c.y); await p.mouse.down(); await p.mouse.move(dg.c.x - 30, dg.c.y - 60, { steps: 3 }); await p.mouse.move(dg.hx, dg.hy, { steps: 4 });
  const fareOn = await p.evaluate(() => totemOnizBilgi());
  await p.mouse.up();
  const fare = await p.evaluate(() => { const T = totemDurum().t.simsek; return T && { x: T.x, y: T.y }; });
  sina('8) fareyle sürükle: ofsetsiz, imlecin altındaki noktaya dikilir', () => {
    assert.ok(fareOn && fareOn.tur === 'simsek'); assert.ok(fare);
    assert.ok(Math.abs(fare.x - (dg.hx / dg.vs + dg.cam.x)) <= 16 && Math.abs(fare.y - (dg.hy / dg.vs + dg.cam.y)) <= 16 /* KMR1: imleç ekran pikseli = dünya × viewScale */, JSON.stringify([fare, dg]));
  });
  const fareTik = await p.evaluate(() => { __sahne(); const c = __merkez(document.getElementById('totem-kalkan')); return c; });
  await p.mouse.click(fareTik.x, fareTik.y);
  sina('8) fareyle kısa tıklama oyuncunun yerine diker', async () => { });
  const fareTikSonuc = await p.evaluate(() => { const T = totemDurum().t.kalkan, P = game.player; return !!T && Math.hypot(T.x - P.x, T.y - P.y) < 1 && totemDurum().say === 1; });
  sina('8) fare tıklaması tek totem diker (click yinelenmez)', () => assert.equal(fareTikSonuc, true));

  // ---------------- 9) önizleme çizimi: ucuz kip ----------------
  async function onizSay(az, kalabalik) {
    const pg = await sayfa(390, 844, az);
    const o = await pg.evaluate((kal) => {
      const P = __sahne(); if (kal) for (let i = 0; i < 45; i++) __gh(P.x + 400 + (i % 9) * 30, P.y + (i % 5) * 30, { hp: 999, maxHp: 999 });
      __sur('ok', P.x + 120, P.y - 90);
      const sayac = {}; const gercek = game.ctx;
      const vekil = new Proxy(gercek, { get(t, k) { const v = t[k]; return typeof v === 'function' ? (...a) => { sayac[k] = (sayac[k] || 0) + 1; return v.apply(t, a); } : v; }, set(t, k, v) { t[k] = v; return true; } });
      totemOnizCiz(vekil);
      const bilgi = totemOnizBilgi();
      return { sayac, ucuz: bilgi.ucuz, durum: totemSurukleDurum() };
    }, kalabalik);
    await pg.context().close(); return o;
  }
  const normal = await onizSay(false, false), az = await onizSay(true, false), kal = await onizSay(false, true);
  sina('9) normal kipte önizleme: kesikli halka + dolgu, ucuz değil', () => { assert.equal(normal.ucuz, false); assert.ok(normal.sayac.setLineDash >= 1); assert.ok(normal.sayac.fill >= 1); assert.ok(normal.sayac.drawImage >= 1); });
  for (const [ad, o] of [['az hareket', az], ['kalabalık (≥ 40 hayalet)', kal]]) {
    sina(`9) ${ad}: önizleme ucuz (totem resmi + tek halka; kesikli çizgi, dolgu, gradyan, gölge yok; ≤ 2 yay)`, () => {
      assert.equal(o.ucuz, true); assert.ok(o.sayac.drawImage >= 1); assert.ok(!o.sayac.setLineDash && !o.sayac.fill && !o.sayac.createRadialGradient && !o.sayac.createLinearGradient, JSON.stringify(o.sayac));
      assert.ok(o.sayac.arc <= 2, String(o.sayac.arc)); assert.ok((o.sayac.stroke || 0) <= 3);
    });
  }
  const bosCiz = await p.evaluate(() => { __sahne(); let n = 0; const v = new Proxy(game.ctx, { get(t, k) { const x = t[k]; return typeof x === 'function' ? (...a) => { n++; return x.apply(t, a); } : x; }, set(t, k, x) { t[k] = x; return true; } }); totemOnizCiz(v); return n; });
  sina('9) sürükleme yokken önizleme hiçbir çizim çağrısı yapmaz', () => assert.equal(bosCiz, 0));

  // ---------------- 10) çevrimiçi: alan/olay yok ----------------
  const kaynak = fs.readFileSync(path.join(WWW, 'totem.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  sina('10) totem.js\'te Math.random yok', () => assert.ok(!/Math\.random/.test(kaynak)));
  const kural = JSON.parse(fs.readFileSync(path.join(WWW, '..', 'firebase', 'database.rules.json'), 'utf8'));
  sina('10) Firebase kuralında totem/sürükleme alanı yok; totem.js\'te pendingEvents.push yok', () => { assert.ok(!JSON.stringify(kural).toLowerCase().includes('totem')); assert.ok(!/pendingEvents\.push/.test(kaynak)); });
  const rnd = await p.evaluate(() => {
    const P = __sahne(); audio.guc = () => {}; /* ses-sentez.js kendi gürültüsünü üretir; totem kodu sınanır */ const eski = Math.random; let say = 0; Math.random = () => { say++; window.__rs = (window.__rs || '') + new Error().stack.split('\n').slice(2,4).join('|'); return 0.5; };
    const s = __sur('ok', P.x + 100, P.y - 100);
    for (let i = 0; i < 30; i++) { totemOnizCiz(game.ctx); totemUstCiz(game.ctx); }
    __pe('pointerup', 2, s.fx, s.fy); Math.random = eski; return say ? say + window.__rs : 0;
  });
  sina('10) sürükleme + önizleme + dikme sırasında Math.random çağrısı yok', () => assert.equal(rnd, 0));
  const istemci = await p.evaluate(() => {
    const P = __sahne(); const eskiMod = online.mode; online.mode = 'client'; const ev0 = online.pendingEvents.length;
    const s = __sur('ok', P.x + 100, P.y - 100); __pe('pointerup', 2, s.fx, s.fy);
    const o = { T: !!totemDurum().t.ok, ev: online.pendingEvents.length - ev0 }; online.mode = eskiMod; return o;
  });
  sina('10) çevrimiçi istemcide de dikilir; dikme ağ olayı üretmez', () => { assert.equal(istemci.T, true); assert.equal(istemci.ev, 0); });

  // ---------------- 11) ipucu (6 dil) ----------------
  const ipucu = await p.evaluate(() => { __sahne({ gorulen: {} }); __ilerle(0.1); return document.getElementById('toast').textContent; });
  sina('11) ilk totem açılışı bildirimi sürükleme ipucunu içerir (TR)', () => { assert.ok(ipucu.includes('Basılı tutup sürükleyerek yerini seç.'), ipucu); assert.ok(ipucu.includes('totem')); });
  const anahtar = 'Basılı tutup sürükleyerek yerini seç.';
  const cevir = {};
  for (const l of ['en', 'es', 'zh', 'hi', 'ar']) {
    const src = fs.readFileSync(path.join(WWW, 'i18n', l + '.js'), 'utf8');
    const m = src.match(new RegExp('^\\s*"' + anahtar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '":\\s*"([^"]+)"', 'm'));
    cevir[l] = m && m[1];
  }
  sina('11) ipucu 5 dilde de çevrili (en, es, zh, hi, ar)', () => { for (const [l, v] of Object.entries(cevir)) { assert.ok(v && v !== anahtar, l); } });
  const dilIpucu = await sayfa(390, 844, false, 'en');
  const enIpucu = await dilIpucu.evaluate(() => { __sahne({ gorulen: {} }); __ilerle(0.1); return document.getElementById('toast').textContent; });
  sina('11) EN oyunda ipucu İngilizce görünür', () => assert.ok(enIpucu.includes('drag'), enIpucu));
  await dilIpucu.context().close();

  // ---------------- 12) RTL (AR, koyu, 340 px) + ekran görüntüleri ----------------
  async function gorsel(en, boy, dil, karanlik, ad) {
    const pg = await sayfa(en, boy, false, dil, karanlik);
    const s = await pg.evaluate(() => {
      const P = __sahne({ hasar: 6 }); P.invuln = 1e9;
      for (const [dx, dy] of [[-30, -190], [20, -215], [-60, -170], [90, -150], [-100, -230], [40, -150]]) __gh(P.x + dx, P.y + dy, { hp: 40, maxHp: 40, speed: 0 });
      game.camera.x = P.x - game.W / 2; game.camera.y = P.y - game.H / 2;
      const hx = P.x + 40, hy = P.y - 400; // sınırın dışına çek: kenetlenme
      const sg = __sur('simsek', hx, hy);
      const o = totemOnizBilgi(); render();
      return { o, dir: document.documentElement.dir, tasma: document.documentElement.scrollWidth > innerWidth + 1, fx: sg.fx, fy: sg.fy, W: innerWidth };
    });
    await pg.screenshot({ path: path.join(PNG, `tot2-${ad}-kenetli.png`) });
    await pg.evaluate(() => { const P = game.player; __pe('pointerup', 2, 1, 1); __sahne({ hasar: 6 }); for (const [dx, dy] of [[-30, -150], [20, -170], [-60, -130], [60, -120]]) __gh(P.x + dx, P.y + dy, { hp: 40, maxHp: 40, speed: 0 });
      const q = game.player; game.walls = [{ x: q.x + 90, y: q.y - 150, w: 100, h: 70 }]; __sur('ok', q.x + 140, q.y - 115); render(); });
    await pg.screenshot({ path: path.join(PNG, `tot2-${ad}-gecersiz.png`) });
    await pg.evaluate(() => { __pe('pointerup', 2, 1, 1); const q = __sahne({ hasar: 6 }); for (const [dx, dy] of [[-30, -150], [20, -170], [-60, -130], [60, -120]]) __gh(q.x + dx, q.y - 0 + dy, { hp: 40, maxHp: 40, speed: 0 }); __sur('kalkan', q.x - 70, q.y - 140); render(); });
    await pg.screenshot({ path: path.join(PNG, `tot2-${ad}-kalkan.png`) });
    const son = await pg.evaluate(() => { const o = totemOnizBilgi(); const p2 = game.player; __pe('pointerup', 2, 100, 400); const T = totemDurum().t.kalkan; return { o, T: !!T, d: T ? Math.hypot(T.x - (game.camera.x + 0), 0) : 0 }; });
    await pg.context().close();
    return { s, son };
  }
  const trG = await gorsel(390, 844, 'tr', false, '390x844-tr');
  const arG = await gorsel(340, 700, 'ar', true, '340-ar-koyu');
  sina('12) TR 390×844: sınır dışında önizleme kenetlenir, yatay taşma yok', () => { assert.equal(trG.s.o.kenetli, true); assert.equal(trG.s.tasma, false); });
  sina('12) AR (RTL, koyu, 340 px): sürükleme aynı çalışır, yatay taşma yok', () => { assert.equal(arG.s.dir, 'rtl'); assert.equal(arG.s.o.kenetli, true); assert.equal(arG.s.tasma, false); assert.equal(arG.son.T, true); });

  // ---------------- 13) sayfa hataları ----------------
  sina('13) sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
process.exit(sonuclar.some((s) => s.startsWith('✗')) ? 1 : 0);
