// Hayalet Avcıları — DUG1: düğme yerleşimi ayarlanabilir (dugme-duzen.js): otomatik = bugünkü yerleşim (TR ve AR), sağ el / sol el (aynalama,
// yay yönü), özel (sürükle-bırak, kayıt, yeniden açılış, ekran boyu, çakışma itme), boyut (≥ 44 px), araç / balon / totem düğmeleri tarafa uyar,
// joystick sol elde sağ tarafta çalışır, kayıt alanı (eski kayıt, bozuk değer), i18n, sayfa hatası yok.
// Çalıştırma: node test/dug1.test.mjs [--ekran <klasör>]   (Playwright + Chromium gerekir)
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
let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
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

try {
  // ---------------- 1) otomatik = bugünkü yerleşim (TR) ----------------
  {
    const p = await sayfa(844, 390, 'tr');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    await bekle(p);
    const K = await p.evaluate(() => __k());
    const cls = await p.evaluate(() => ({ ters: document.body.classList.contains('dd-ters'), ozel: document.body.classList.contains('dd-ozel'), olcek: document.documentElement.style.getPropertyValue('--dugme-olcek'), scale: getComputedStyle(document.getElementById('inv-btn')).scale, mod: save.dugmeDuzen.mod }));
    sina('1) varsayılan kayıt: otomatik, ölçek 1; sınıf ve --dugme-olcek yok, scale uygulanmaz', () => { assert.deepEqual(cls, { ters: false, ozel: false, olcek: '', scale: 'none', mod: 'otomatik' }); });
    // bugünkü yerleşim (değişiklikten ÖNCEKİ kodla ölçüldü): joystick [28,238,136], ana düğme [734,298,78], yay 50 px
    sina('1) TR: joystick solda (bugünkü konum), ana düğme sağ altta (bugünkü konum)', () => {
      yakin(K.joy.x, 96, 1, 'joy.x'); yakin(K.joy.y, 294, 1, 'joy.y');
      yakin(K.inv.x, 773, 1, 'inv.x'); yakin(K.inv.y, 325, 1, 'inv.y');
    });
    sina('1) TR: yay ana düğmenin soluna-yukarısına açılır; balon ve totemler yayın dışında', () => {
      assert.ok(K.slot.length >= 4 && K.slot.filter((s) => s.x < K.inv.x && s.y <= K.inv.y + 15).length >= 3, 'yay solda-yukarıda');
      assert.ok(K.balon && K.balon.x < K.inv.x, 'balon solda');
      assert.ok(K.totem.every((t) => t), 'üç totem görünür');
    });
    await foto(p, 'tr-844x390-otomatik');
    // aynı sahne dönüş: ekran boyu değişince (otomatik) bugünkü yerleşim
    await p.close();
  }
  // ---------------- 2) otomatik AR = bugünkü aynalı yerleşim ----------------
  {
    const p = await sayfa(740, 360, 'ar');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    await bekle(p);
    const K = await p.evaluate(() => __k());
    sina('2) AR otomatik: joystick sağda, ana düğme solda, yay sağa açılır (bugünkü aynalama)', () => {
      yakin(K.joy.x, 740 - 96, 1, 'joy.x'); yakin(K.inv.x, 71, 1, 'inv.x');
      assert.ok(K.slot.filter((s) => s.x > K.inv.x).length >= 3, 'yay sağda');
    });
    await p.close();
  }

  // ---------------- 3) sağ el / sol el ----------------
  {
    const p = await sayfa(844, 390, 'tr');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    await p.evaluate(() => __dd({ mod: 'sag' })); await bekle(p);
    const S = await p.evaluate(() => __k());
    sina('3) sağ el (TR) = otomatik ile aynı yerleşim', () => { yakin(S.joy.x, 96, 1, 'joy'); yakin(S.inv.x, 773, 1, 'inv'); });
    await foto(p, 'tr-844x390-sag-el');
    await p.evaluate(() => __dd({ mod: 'sol' })); await bekle(p);
    const L = await p.evaluate(() => __k());
    const W = 844;
    sina('3) sol el: joystick ve ana düğme merkezleri sağ elin ekran ortasına göre aynası (±2 px)', () => {
      yakin(L.joy.x, W - S.joy.x, 2, 'joy.x'); yakin(L.joy.y, S.joy.y, 2, 'joy.y');
      yakin(L.inv.x, W - S.inv.x, 2, 'inv.x'); yakin(L.inv.y, S.inv.y, 2, 'inv.y');
    });
    sina('3) sol el: yay, balon ve totemler de aynalanır (±2 px)', () => {
      S.slot.forEach((s, i) => { yakin(L.slot[i].x, W - s.x, 2, 'slot' + i + '.x'); yakin(L.slot[i].y, s.y, 2, 'slot' + i + '.y'); });
      yakin(L.balon.x, W - S.balon.x, 2, 'balon.x'); yakin(L.balon.y, S.balon.y, 2, 'balon.y');
      S.totem.forEach((s, i) => { yakin(L.totem[i].x, W - s.x, 2, 'totem' + i + '.x'); yakin(L.totem[i].y, s.y, 2, 'totem' + i + '.y'); });
    });
    await foto(p, 'tr-844x390-sol-el');
    // üst HUD yer değiştirmez
    const hud = await p.evaluate(() => { const r = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top)]; }; return { can: r('#lives'), duraklat: r('.pause-btn') }; });
    await p.evaluate(() => __dd({ mod: 'sag' })); await bekle(p);
    const hud2 = await p.evaluate(() => { const r = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top)]; }; return { can: r('#lives'), duraklat: r('.pause-btn') }; });
    sina('3) üst HUD (can, duraklat) sol / sağ elde yer değiştirmez', () => { assert.deepEqual(hud, hud2); });
    await p.close();
  }
  // AR: sağ el = joystick fiziksel solda; sol el = sağda
  {
    const p = await sayfa(740, 360, 'ar');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    await p.evaluate(() => __dd({ mod: 'sag' })); await bekle(p);
    const S = await p.evaluate(() => __k());
    await foto(p, 'ar-740x360-sag-el');
    await p.evaluate(() => __dd({ mod: 'sol' })); await bekle(p);
    const L = await p.evaluate(() => __k());
    sina('3) AR: sağ el = joystick fiziksel solda, ana düğme sağda (dilden bağımsız); sol el = aynası', () => {
      assert.ok(S.joy.x < 370 && S.inv.x > 370, 'sağ el'); assert.ok(L.joy.x > 370 && L.inv.x < 370, 'sol el');
      yakin(L.joy.x, 740 - S.joy.x, 2, 'joy'); yakin(L.inv.x, 740 - S.inv.x, 2, 'inv');
      assert.ok(S.slot.filter((s) => s.x < S.inv.x).length >= 3, 'sağ el: yay sola'); assert.ok(L.slot.filter((s) => s.x > L.inv.x).length >= 3, 'sol el: yay sağa');
    });
    // koyu tema ekran görüntüsü: oyun zaten koyu
    await foto(p, 'ar-740x360-sol-el-koyu');
    await p.close();
  }

  // ---------------- 4) joystick sol elde (sağ tarafta) çalışır ----------------
  {
    const p = await sayfa(844, 390, 'tr');
    await p.evaluate(() => __sahne()); await bekle(p);
    await p.evaluate(() => __dd({ mod: 'sol' })); await bekle(p);
    const j = await p.evaluate(() => __k().joy);
    await p.mouse.move(j.x, j.y); await p.mouse.down(); await p.mouse.move(j.x + 40, j.y - 30, { steps: 3 });
    const yon = await p.evaluate(() => ({ x: game.inputDir.x, y: game.inputDir.y }));
    await p.mouse.up();
    const son = await p.evaluate(() => ({ x: game.inputDir.x, y: game.inputDir.y }));
    sina('4) sol el: sağdaki joystick dokunma → hareket yönü (sağ-yukarı), bırakınca sıfır', () => { assert.ok(yon.x > 0.3 && yon.y < -0.2, JSON.stringify(yon)); assert.deepEqual(son, { x: 0, y: 0 }); });
    // boy 130%: topuz yönü hâlâ doğru
    await p.evaluate(() => __dd({ mod: 'sol', olcek: 1.3 })); await bekle(p);
    const j2 = await p.evaluate(() => __k().joy);
    await p.mouse.move(j2.x, j2.y); await p.mouse.down(); await p.mouse.move(j2.x - 200, j2.y, { steps: 3 });
    const y2 = await p.evaluate(() => ({ x: game.inputDir.x, k: document.getElementById('joystick-knob').getBoundingClientRect().left + 29 - (document.getElementById('joystick').getBoundingClientRect().left) }));
    await p.mouse.up();
    sina('4) boy %130: joystick yönü tam sola kenetlenir (x ≈ -1)', () => { yakin(y2.x, -1, 0.02, 'x'); });
    await p.close();
  }

  // ---------------- 5) araç düğmeleri tarafa uyar ----------------
  {
    const p = await sayfa(844, 390, 'tr');
    await p.evaluate(() => __sahne()); await bekle(p);
    const ark = async (mod) => {
      await p.evaluate((m) => { __dd({ mod: m }); const T = aracKur(true); game.player.x = T.x + 30; game.player.y = T.y + 10; aracBin(); aracHudGuncelle(); }, mod);
      await bekle(p);
      return p.evaluate(() => __k());
    };
    const S = await ark('sag');
    sina('5) araçtayken (sağ el) Ateş ve İn düğmeleri ana düğmenin solunda-yukarısında', () => { assert.ok(S.ates && S.bin && S.ates.x < S.inv.x && S.bin.x < S.inv.x); });
    await foto(p, 'tr-844x390-aracta-sag');
    const L = await p.evaluate(async () => { __dd({ mod: 'sol' }); aracHudGuncelle(); await new Promise((r) => setTimeout(r, 50)); return __k(); });
    sina('5) araçtayken sol el: Ateş / İn düğmeleri aynalanır (±2 px)', () => { yakin(L.ates.x, 844 - S.ates.x, 2, 'ates'); yakin(L.bin.x, 844 - S.bin.x, 2, 'bin'); assert.ok(L.ates.x > L.inv.x); });
    await foto(p, 'tr-844x390-aracta-sol');
    await p.close();
  }

  // ---------------- 6) özel: sürükle-bırak, kayıt, yeniden açılış, ekran boyu, çakışma ----------------
  {
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
    let p = await sayfa(844, 390, 'tr', ctx);
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    await p.evaluate(() => dugmeDuzenAc()); await bekle(p);
    const acik = await p.evaluate(() => document.getElementById('screen-dugme').classList.contains('active'));
    sina('6) 🎮 Düğmeler ekranı açılır', () => assert.ok(acik));
    await p.click('.dd-cip[data-mod="ozel"]'); await bekle(p);
    const oz0 = await p.evaluate(() => ({ mod: save.dugmeDuzen.mod, k: save.dugmeDuzen.konum, M: dugmeMerkezler(), kd: __k() }));
    sina('6) Özel\'e geçince başlangıç o anki yerleşimdir (7 öğe kayıtlı; ana düğme ve joystick yerinde)', () => {
      assert.equal(oz0.mod, 'ozel'); assert.deepEqual(Object.keys(oz0.k).sort(), ["arac", "balon", "birlik", "eylem", "joy", "sohbet", "totem"]);
      yakin(oz0.kd.joy.x, 96, 2, 'joy'); yakin(oz0.kd.inv.x, 773, 2, 'inv');
    });
    await foto(p, 'tr-844x390-ozel-duzenleme');
    // joystick'i sürükle: (96, 294) → (400, 200)
    const joyKutu = await p.evaluate(() => { const q = document.querySelector('#dd-sahne .dd-kutu[data-oge="joy"]').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    await p.mouse.move(joyKutu.x, joyKutu.y); await p.mouse.down(); await p.mouse.move(joyKutu.x + 150, joyKutu.y - 40, { steps: 4 }); await p.mouse.move(400, 230, { steps: 4 }); await p.mouse.up(); await bekle(p);
    const J = await p.evaluate(() => ({ k: save.dugmeDuzen.konum.joy, kd: __k().joy, ham: JSON.parse(localStorage.getItem(SAVE_KEY)).dugmeDuzen }));
    sina('6) sürükle-bırak: joystick yeni yere gider, kayıt (kesir) localStorage\'a yazılır', () => {
      yakin(J.kd.x, 400, 3, 'joy.x'); yakin(J.kd.y, 230, 3, 'joy.y');
      yakin(J.ham.konum.joy.x, 400 / 844, 0.01, 'kesir x'); yakin(J.ham.konum.joy.y, 230 / 390, 0.01, 'kesir y'); assert.equal(J.ham.mod, 'ozel');
    });
    // ana düğmeyi sürükle (yay birlikte gelir)
    const ek = await p.evaluate(() => { const q = document.querySelector('#dd-sahne .dd-kutu[data-oge="eylem"] .dd-p-ana').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    await p.mouse.move(ek.x, ek.y); await p.mouse.down(); await p.mouse.move(ek.x - 60, ek.y - 20, { steps: 4 }); await p.mouse.move(700, 300, { steps: 3 }); await p.mouse.up(); await bekle(p);
    const E = await p.evaluate(() => __k());
    sina('6) ana düğme sürüklenince silah yayı birlikte taşınır (yayın ana düğmeye göre konumu aynı); balon / totemle çakışırsa itilir', () => {
      assert.ok(Math.hypot(E.inv.x - 700, E.inv.y - 300) > 3, 'çakışma itmesi olmadı');
      assert.ok(Math.hypot(E.inv.x - 700, E.inv.y - 300) < 260, 'çok uzağa itildi');
      E.slot.forEach((s, i) => { yakin(s.x - E.inv.x, oz0.kd.slot[i].x - oz0.kd.inv.x, 2, 'slot' + i + '.dx'); yakin(s.y - E.inv.y, oz0.kd.slot[i].y - oz0.kd.inv.y, 2, 'slot' + i + '.dy'); });
    });
    // çakışma: joystick'i ana düğmenin üstüne bırak
    const jk = await p.evaluate(() => { const q = document.querySelector('#dd-sahne .dd-kutu[data-oge="joy"]').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    await p.mouse.move(jk.x, jk.y); await p.mouse.down(); await p.mouse.move(E.inv.x - 20, E.inv.y, { steps: 6 }); await p.mouse.up(); await bekle(p);
    const C = await p.evaluate(() => { const k = __k(), M = dugmeMerkezler(); return { k, kb: dugmeKutu('joy', false), M, ink: dugmeKutu('eylem', M.eylem.x < 422) }; });
    sina('6) çakışma: üst üste bırakılan öğe en yakın boş yere itilir (joystick ile yay kutusu kesişmez)', () => {
      const jr = { l: C.M.joy.x - C.kb.l, r: C.M.joy.x + C.kb.r, t: C.M.joy.y - C.kb.t, b: C.M.joy.y + C.kb.b };
      const er = { l: C.M.eylem.x - C.ink.l, r: C.M.eylem.x + C.ink.r, t: C.M.eylem.y - C.ink.t, b: C.M.eylem.y + C.ink.b };
      assert.ok(jr.r <= er.l || jr.l >= er.r || jr.b <= er.t || jr.t >= er.b, JSON.stringify({ jr, er }));
    });
    // bitir; yeniden açılışta geri gelir
    await p.click('#dd-bitti'); await bekle(p);
    const once = await p.evaluate(() => __k());
    await p.close();
    p = await sayfa(844, 390, 'tr', ctx);
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    const sonra = await p.evaluate(() => ({ k: __k(), mod: save.dugmeDuzen.mod, ters: document.body.classList.contains('dd-ozel') }));
    sina('6) sayfa yeniden açılınca özel yerleşim geri gelir (joystick, ana düğme)', () => {
      assert.equal(sonra.mod, 'ozel'); assert.ok(sonra.ters);
      yakin(sonra.k.joy.x, once.joy.x, 2, 'joy.x'); yakin(sonra.k.joy.y, once.joy.y, 2, 'joy.y'); yakin(sonra.k.inv.x, once.inv.x, 2, 'inv.x'); yakin(sonra.k.inv.y, once.inv.y, 2, 'inv.y');
    });
    // ekran boyu değişince taşmaz
    for (const [w, h] of [[640, 320], [360, 740], [1180, 820]]) {
      await p.setViewportSize({ width: w, height: h }); await bekle(p, 250);
      const T = await p.evaluate(() => __k());
      sina(`6) ekran ${w}×${h}: özel yerleşimde joystick, ana düğme ve yay ekrandan taşmaz`, () => {
        for (const o of [T.joy, T.inv, ...T.slot, T.balon, ...T.totem].filter(Boolean)) assert.ok(o.l >= -0.5 && o.t >= -0.5 && o.r <= w + 0.5 && o.b <= h + 0.5, JSON.stringify(o));
      });
    }
    await p.setViewportSize({ width: 844, height: 390 }); await bekle(p, 200);
    await p.close();
    await ctx.close();
  }

  // ---------------- 7) boy ----------------
  {
    const p = await sayfa(844, 390, 'tr');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    const boyut = async (o) => { await p.evaluate((x) => __dd({ mod: 'sag', olcek: x }), o); await bekle(p); return p.evaluate(() => { const K = __k(); return { inv: K.inv.w, joy: K.joy.w, slot: Math.min(...K.slot.map((s) => s.w)), balon: K.balon.w, totem: Math.min(...K.totem.map((t) => t.w)), K }; }); };
    const k80 = await boyut(0.8), k100 = await boyut(1), k130 = await boyut(1.3);
    sina('7) boy %80 / %100 / %130: ana düğme ve joystick oranla küçülür-büyür', () => {
      yakin(k80.inv / k100.inv, 0.8, 0.02, 'inv 80'); yakin(k130.inv / k100.inv, 1.3, 0.02, 'inv 130'); yakin(k80.joy / k100.joy, 0.8, 0.02, 'joy 80'); yakin(k130.joy / k100.joy, 1.3, 0.02, 'joy 130');
    });
    sina('7) boy %80: bütün dokunma hedefleri ≥ 44 px (ana, yay, balon, totem, joystick)', () => {
      for (const [ad, v] of Object.entries({ inv: k80.inv, joy: k80.joy, slot: k80.slot, balon: k80.balon, totem: k80.totem })) assert.ok(v >= 44, `${ad} = ${v}`);
    });
    await foto(p, 'tr-844x390-boy-80');
    await p.evaluate(() => __dd({ mod: 'sag', olcek: 1.3 })); await bekle(p);
    const K = await p.evaluate(() => __k());
    sina('7) boy %130: yay ve balon ekrandan taşmaz', () => { for (const o of [K.inv, ...K.slot, K.balon, ...K.totem]) assert.ok(o.l >= 0 && o.t >= 0 && o.r <= 844 && o.b <= 390, JSON.stringify(o)); });
    await foto(p, 'tr-844x390-boy-130');
    await p.close();
  }

  // ---------------- 8) tablet ----------------
  {
    const p = await sayfa(1180, 820, 'tr');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    await p.evaluate(() => __dd({ mod: 'sag' })); await bekle(p);
    const S = await p.evaluate(() => __k());
    await p.evaluate(() => __dd({ mod: 'sol' })); await bekle(p);
    const L = await p.evaluate(() => __k());
    sina('8) tablet 1180×820: sol el = sağ elin aynası (joystick, ana düğme, yay)', () => {
      yakin(L.joy.x, 1180 - S.joy.x, 2, 'joy'); yakin(L.inv.x, 1180 - S.inv.x, 2, 'inv'); S.slot.forEach((s, i) => yakin(L.slot[i].x, 1180 - s.x, 2, 'slot' + i));
    });
    await foto(p, 'tablet-1180x820-sol-el');
    await p.close();
  }

  // ---------------- 9) kayıt alanı ----------------
  {
    const p = await sayfa(844, 390, 'tr');
    const r = await p.evaluate(() => ({
      eski: dugmeDuzenTemizle(undefined), bozuk: dugmeDuzenTemizle({ mod: 'xx', olcek: 9, konum: { joy: { x: 5, y: -1 }, kotu: { x: 1, y: 1 }, balon: { x: 'a', y: 1 } } }),
      yukle: (() => { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); delete s.dugmeDuzen; localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return loadSave().dugmeDuzen; })(),
      varsayilan: JSON.parse(JSON.stringify(defaultSave.dugmeDuzen)),
    }));
    sina('9) kayıt: alan yoksa otomatik; bozuk değerler temizlenir (mod, ölçek 0,8-1,3, kesir 0-1, bilinmeyen öğe atılır)', () => {
      assert.deepEqual(r.eski, { mod: 'otomatik', olcek: 1, konum: {} });
      assert.deepEqual(r.bozuk, { mod: 'otomatik', olcek: 1.3, konum: { joy: { x: 1, y: 0 } } });
      assert.deepEqual(r.yukle, { mod: 'otomatik', olcek: 1, konum: {} });
    });
    // bulut yedeği / geri yükleme: save tümüyle JSON'a girer ve loadSave'den geçer
    const y = await p.evaluate(() => { save.dugmeDuzen = dugmeDuzenTemizle({ mod: 'sol', olcek: 0.9, konum: { joy: { x: .3, y: .4 } } }); const kopya = JSON.parse(JSON.stringify(save)); for (const k of Object.keys(save)) delete save[k]; Object.assign(save, kopya); persistSave(); Object.assign(save, loadSave()); return save.dugmeDuzen; });
    sina('9) yedekle / geri yükle (JSON gidiş-dönüş + loadSave): düğme düzeni kaybolmaz', () => { assert.deepEqual(y, { mod: 'sol', olcek: 0.9, konum: { joy: { x: 0.3, y: 0.4 } } }); });
    await p.close();
  }

  // ---------------- 10) panel: duraklat ekranı ve ses ayarlarından erişim, sıfırla, i18n ----------------
  for (const dil of ['tr', 'en', 'es', 'zh', 'hi', 'ar']) {
    const p = await sayfa(844, 390, dil);
    await p.evaluate(() => __sahne()); await bekle(p); await p.evaluate(() => pauseGame()); await bekle(p);
    const d1 = await p.evaluate(() => [...document.querySelectorAll('#screen-pause button')].some((x) => /dugmeDuzenAc/.test(x.getAttribute('onclick') || '') && x.offsetParent !== null));
    await p.evaluate(() => { document.querySelector('#screen-pause button[onclick="dugmeDuzenAc()"]').click(); }); await bekle(p);
    const t = await p.evaluate(() => ({ cipler: [...document.querySelectorAll('.dd-cip')].map((x) => x.textContent.trim()), boy: document.querySelector('label[for="dd-boy"]').textContent.trim(), bt: [document.getElementById('dd-sifirla').textContent.trim(), document.getElementById('dd-bitti').textContent.trim()], ipucu: document.querySelector('.dd-ipucu').textContent.trim(), dir: document.documentElement.dir, tasma: document.documentElement.scrollWidth > innerWidth, panelTasma: (() => { const q = document.getElementById('dd-panel').getBoundingClientRect(); return q.left < 0 || q.right > innerWidth; })(), duraklatGizli: getComputedStyle(document.getElementById('screen-pause')).visibility }));
    sina(`10) [${dil}] duraklat ekranında 🎮 Düğmeler düğmesi var, panel açılır, arka plandaki duraklat gizlenir`, () => { assert.ok(d1); assert.equal(t.duraklatGizli, 'hidden'); });
    sina(`10) [${dil}] panel metinleri çevrili, yatay taşma yok, yön ${dil === 'ar' ? 'RTL' : 'LTR'}`, () => {
      assert.equal(t.dir, dil === 'ar' ? 'rtl' : 'ltr'); assert.ok(!t.tasma && !t.panelTasma);
      if (dil !== 'tr') { const hepsi = [...t.cipler, t.boy, ...t.bt, t.ipucu].join(' '); assert.ok(!/[ğışĞİŞÖö]|Sağ|Sol el|Özel|Boy|Sıfırla|Bitti|Sürükle/.test(hepsi), hepsi); }
    });
    if (dil === 'ar') await foto(p, 'ar-844x390-panel-sol-el');
    await p.evaluate(() => { document.querySelector('.dd-cip[data-mod="sol"]').click(); });
    await p.click('#dd-sifirla'); await bekle(p);
    const sf = await p.evaluate(() => save.dugmeDuzen);
    sina(`10) [${dil}] ↺ Sıfırla: otomatik, ölçek 1, konum boş`, () => assert.deepEqual(sf, { mod: 'otomatik', olcek: 1, konum: {} }));
    await p.click('#dd-bitti'); await bekle(p);
    const kapali = await p.evaluate(() => ({ ek: document.getElementById('screen-dugme').classList.contains('active'), dur: getComputedStyle(document.getElementById('screen-pause')).visibility, hala: document.getElementById('screen-pause').classList.contains('active') && game.paused }));
    sina(`10) [${dil}] ✓ Bitti: düzenleme kapanır, duraklat ekranı geri gelir, oyun hâlâ duraklı`, () => { assert.ok(!kapali.ek); assert.equal(kapali.dur, 'visible'); assert.ok(kapali.hala); });
    await p.close();
  }
  {
    const p = await sayfa(844, 390, 'tr');
    await p.evaluate(() => openSoundSettings()); await bekle(p);
    const v = await p.evaluate(() => { const bt = document.getElementById('btn-dugmeler'); return bt && bt.offsetParent !== null; });
    await p.evaluate(() => document.getElementById('btn-dugmeler').click()); await bekle(p);
    const a = await p.evaluate(() => ({ ek: document.getElementById('screen-dugme').classList.contains('active'), joy: dugmeMerkezler().joy }));
    sina('10) ses ayarları ekranında 🎮 Düğmeler düğmesi var; menüden (oyun yokken) de açılır ve ölçülebilir', () => { assert.ok(v); assert.ok(a.ek); assert.ok(a.joy.x > 0 && a.joy.y > 0); });
    await foto(p, 'tr-844x390-menuden-duzenleme');
    await p.close();
  }
  // ---------------- 11) model = gerçek düğmeler ----------------
  {
    const p = await sayfa(844, 390, 'tr');
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    const r = await p.evaluate(() => { const o = {}; for (const m of ['otomatik', 'sol']) { __dd({ mod: m }); const V = dugmeVarsayilanMerkezler(), K = __k(); const ort = (a) => ({ x: a.reduce((s, q) => s + q.x, 0) / a.length, y: a.reduce((s, q) => s + q.y, 0) / a.length }); o[m] = { balon: [V.balon, K.balon], totem: [V.totem, ort(K.totem)], joy: [V.joy, K.joy], eylem: [V.eylem, K.inv] }; } return o; });
    sina('11) hayalet örneklerin varsayılan merkezleri gerçek düğmelerle örtüşür (balon, totem, joystick, ana düğme; ±2 px)', () => {
      for (const m of Object.keys(r)) for (const [ad, [a, g]] of Object.entries(r[m])) { yakin(a.x, g.x, 2, `${m}.${ad}.x`); yakin(a.y, g.y, 2, `${m}.${ad}.y`); }
    });
    await p.close();
  }
  // ---------------- 12) güç çubuğu eylem tarafının karşısında, hiçbir düğmeyle üst üste binmez ----------------
  for (const [en, boy, dil, modlar] of [[844, 390, 'tr', ['otomatik', 'sag', 'sol']], [740, 360, 'ar', ['otomatik', 'sag', 'sol']], [1180, 820, 'tr', ['sag', 'sol']]]) {
    const p = await sayfa(en, boy, dil);
    await p.evaluate(() => __sahne({ balon: true })); await bekle(p);
    await p.evaluate(() => { const pb = document.getElementById('power-bar'); for (let i = 0; i < 1; i++) { const d = document.createElement('div'); d.className = 'buf'; d.innerHTML = '<span class="buf-halka"><span class="buf-ic">⚡</span><span class="buf-sweep"></span></span>'; pb.appendChild(d); } });
    for (const mod of modlar) {
      await p.evaluate((m) => __dd({ mod: m }), mod); await bekle(p);
      const r = await p.evaluate(() => {
        const K = __k(), halkalar = [...document.querySelectorAll('#power-bar .buf-halka')].map((e) => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; });
        const digerleri = [K.joy, K.inv, ...K.slot, K.balon, ...K.totem].filter(Boolean);
        const kes = (a, c) => a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
        return { cakisan: halkalar.filter((h) => digerleri.some((d) => kes(h, d))).length, cubukX: halkalar[0].l + 23, invX: K.inv.x, W: innerWidth, tasma: halkalar.some((h) => h.l < 0 || h.r > innerWidth) };
      });
      sina(`12) ${en}×${boy} ${dil} ${mod}: güç simgesi hiçbir düğmeyle üst üste binmez, ekrandan taşmaz`, () => { assert.equal(r.cakisan, 0); assert.ok(!r.tasma); });
      if (mod !== 'otomatik') sina(`12) ${en}×${boy} ${dil} ${mod}: güç çubuğu ana düğmenin karşı yarısında`, () => { assert.ok((r.cubukX < r.W / 2) !== (r.invX < r.W / 2)); });
      if (mod === 'sol' && dil === 'tr' && en === 844) await foto(p, 'tr-844x390-sol-el-guc-cubugu');
    }
    await p.close();
  }
} finally {
  await b.close(); sunucu.close();
}
console.log(sonuclar.join('\n'));
if (hatalar.length) { console.log('\nSayfa hataları:\n' + hatalar.slice(0, 8).join('\n')); basarisiz++; } else sonuclar.push('');
console.log(`\n${sonuclar.filter((s) => s.startsWith('✓')).length} geçti, ${basarisiz} başarısız; sayfa hatası: ${hatalar.length}`);
process.exit(basarisiz ? 1 : 0);
