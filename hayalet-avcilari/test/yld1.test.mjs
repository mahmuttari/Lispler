// YLD1: yardımcı birlik, bot ve canavar avcıyı birebir izlemez, kendi başına gezer, hedefini kendi seçer (www/yoldas.js)
// Mahmut (30 Aralık 2026): "Yardımcı birlikler, bot, canavar, bunlar biraz daha kendi başına hareket edebilmeli."
// Eski sürümü ölçmek için: YLD1_ESKI=<commit> (değişen dosyalar o commit'ten okunur; yalnız sayılar yazılır)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), WWW = path.join(KOK, 'www'), ESKI = process.env.YLD1_ESKI || '';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html', f = path.join(WWW, ad);
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
  if (ESKI && ['index.html', 'game.js', 'pet.js', 'birlik.js'].includes(ad)) return r.end(execFileSync('git', ['show', `${ESKI}:./www/${ad}`], { cwd: KOK, maxBuffer: 1e8 }));
  fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [], hatalar = [];
const ok = (ad, kosul, ek = '') => { const s = `${kosul ? '✓' : '✗'} ${ad} ${ek}`; sonuclar.push(s); console.log(s); };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load', timeout: 180000 });
  await p.evaluate(() => {
    window.__an = 1e6;
    window.__kur = (pet = 'cnvGr', tur = 'okcu') => { // düz alan: avcı, iki bot, canavar ve birlik
      if (game.running) endGame(false); online.mode = null; startGame(); game.paused = true;
      game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9; game._timsahSus = game._timsahAra = 1e9;
      for (const k of ['ghosts', 'enemyProjectiles', 'pickups', 'projectiles', 'effects', 'walls', 'waters', 'lavas']) game[k] = [];
      if (typeof kopruleriKur === 'function') kopruleriKur();
      const P = game.player; P.x = Math.min(1600, game.worldW / 2); P.y = game.worldH / 2; P.invuln = 1e9; P.dead = false; P.power = null; P.hp = 3;
      game.inputDir.x = game.inputDir.y = 0;
      const B = (x) => ({ x, y: P.y, r: 18, hp: 6, maxHp: 6, walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0, stuck: 0, sonMesafe: 1e9, ilerlemeSure: 0, kopru: null, kopruAsama: 0, isinlanma: 0 });
      game.bot = B(P.x - 90); game.bot2 = B(P.x + 90); botIzgara();
      save.pet = pet; petKur(); if (!game.pet) game.pet = null;
      const d = PETLER[pet]; game.pet = Object.assign(game.pet || {}, { tur: pet, x: P.x + 45, y: P.y + 25, r: 12, can: d.can || 5, maxCan: d.can || 5, baygin: 0, koruma: 0, yurume: 0, saldiri: 0, kanat: 0, sonVurus: 0, yon: 1, takili: 0 });
      brlKayit(); BRL_SIRA.forEach((x) => { save.birlik.sv[x] = 2; }); save.birlik.secili = tur; brlSifirla(); game.paused = false; brlCagir(); brl.kalan = 1e6; game.paused = true;
    };
    window.__adim = (sn, her) => { game.paused = false; const n = Math.round(sn * 60); for (let i = 0; i < n; i++) { __an += 1000 / 60; game.spawnTimer = -1e9; if (her) her(i / 60); update(1 / 60, __an); } game.paused = true; };
    window.__yol = () => ({ bot: game.bot, bot2: game.bot2, canavar: game.pet, asker1: brl.asker[0], asker2: brl.asker[1], asker3: brl.asker[2] });
  });

  // 1) Avcı 24 sn zikzak koşar ve arada durur: yoldaşın avcıya göre yeri ve yürüyüş yönünün avcınınkiyle aynı olduğu kareler sayılır
  const hareket = await p.evaluate(() => {
    __kur(); __adim(4);
    const P = game.player, Y = __yol(), r = {}, on = {};
    for (const k in Y) { r[k] = { kopya: 0, kosu: 0, durYol: 0, durKare: 0, durDurak: 0, enUzak: 0, enYakin: 1e9 }; on[k] = [Y[k].x, Y[k].y]; }
    let px = P.x, py = P.y, kare = 0;
    __adim(32, (s) => {
      const f = s % 16, yon = [[1, 0], [0, -1], [-1, 0], [0, 1]][Math.floor(f / 2.5)] || [0, 0];
      game.inputDir.x = yon[0]; game.inputDir.y = yon[1]; // 10 sn kare çizer, 6 sn durur
      if (++kare < 2) return;
      const vx = P.x - px, vy = P.y - py, v = Math.hypot(vx, vy); px = P.x; py = P.y;
      for (const k in Y) {
        const o = Y[k], q = r[k], ox = o.x - on[k][0], oy = o.y - on[k][1], h = Math.hypot(ox, oy); on[k] = [o.x, o.y];
        const d = Math.hypot(o.x - P.x, o.y - P.y); q.enUzak = Math.max(q.enUzak, d);
        if (v > 0.5) { q.kosu++; if (h > 0.1 && (ox * vx + oy * vy) / (h * v) > 0.97) q.kopya++; }
        else if (f > 11.5) { q.durKare++; q.durYol += h; if (h < 0.05) q.durDurak++; }
      }
    });
    for (const k in r) { const q = r[k]; q.kopya = +(q.kopya / q.kosu).toFixed(2); q.durYol = Math.round(q.durYol); q.durDurak = +(q.durDurak / q.durKare).toFixed(2); q.enUzak = Math.round(q.enUzak); delete q.enYakin; delete q.kosu; delete q.durKare; }
    return r;
  });
  console.log('hareket', JSON.stringify(hareket));
  // 1b) Duran avcının çevresinde 40 sn: gidilen yol ve durulan karelerin payı (kısa pencere tek bir yürüyüşe denk gelebiliyor)
  const durma = await p.evaluate(() => {
    __kur(); __adim(5); const Y = __yol(), r = {}, on = {}; for (const k in Y) { r[k] = { yol: 0, dur: 0 }; on[k] = [Y[k].x, Y[k].y]; }
    __adim(40, () => { for (const k in Y) { const h = Math.hypot(Y[k].x - on[k][0], Y[k].y - on[k][1]); r[k].yol += h; if (h < 0.05) r[k].dur++; on[k] = [Y[k].x, Y[k].y]; } });
    for (const k in r) { r[k].yol = Math.round(r[k].yol); r[k].dur = +(r[k].dur / 2400).toFixed(2); } return r;
  });
  console.log('durma', JSON.stringify(durma));
  // 2) Duran avcının çevresinde üst üste gelme (20 sn): iki yoldaşın 26 px'ten yakın olduğu kare payı
  const ustuste = await p.evaluate(() => {
    __kur(); __adim(5); let n = 0, u = 0;
    __adim(20, () => { const l = Object.values(__yol()); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { n++; if (Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y) < 26) u++; } });
    return +(u / n).toFixed(4);
  });
  console.log('üst üste', ustuste);
  // 3) Dört hayalet: yoldaşlar aynı hayalete yığılmaz
  const hedef = await p.evaluate(() => {
    __kur('cnvGr', 'okcu'); __adim(4); const P = game.player;
    // update() hayaletleri yürütür ve ayıklar: yalnız yoldaşlar güncellenir
    const say = []; game.paused = false;
    game.ghosts = [[190, 0], [-190, 20], [0, 170], [20, -170]].map(([dx, dy]) => ({ x: P.x + dx, y: P.y + dy, r: 18, speed: 0, hp: 1e6, maxHp: 1e6, size: 40, vx: 0, vy: 0, type: 'normal' }));
    for (let i = 0; i < 180; i++) { __an += 1000 / 60; updateBot(1 / 60, __an); updateBot(1 / 60, __an, game.bot2); petGuncelle(1 / 60, __an); brlGuncelle(1 / 60);
      say.push(new Set([game.bot._av, game.bot2._av, game.pet._hdf, ...brl.asker.map((a) => a.hedef)].filter(Boolean)).size); }
    game.paused = true;
    return { ort: +(say.reduce((a, c) => a + c, 0) / say.length).toFixed(2), en: Math.max(...say) };
  });
  console.log('ayrı hedef', JSON.stringify(hedef));
  // 4) Duvarlı yolda takılmaz, içine girmez; avcı 700 px uzağa gidince hepsi döner
  const duvar = await p.evaluate(() => {
    __kur(); const P = game.player; for (let i = -3; i < 6; i++) game.walls.push({ x: P.x + i * 150, y: P.y - 130 + (i & 1) * 170, w: 60, h: 90 });
    if (typeof botIzgara === 'function') botIzgara(); __adim(3); let ic = 0, n = 0; const X = P.x;
    __adim(9, (s) => { game.inputDir.x = P.x < X + 700 ? 1 : 0; for (const o of Object.values(__yol())) { n++; if (!o.zip && collidesWalls(o.x, o.y, 8)) ic++; } });
    game.inputDir.x = 0; __adim(4); const Y = __yol(); return { ic: +(ic / n).toFixed(3), uz: Object.fromEntries(Object.entries(Y).map(([k, o]) => [k, Math.round(Math.hypot(o.x - P.x, o.y - P.y))])), isin: game.bot.isinlanma + game.bot2.isinlanma };
  });
  console.log('duvar', JSON.stringify(duvar));
  // 5) Avcı zordayken (3 hayalet dibinde) yoldaşlar avcıya en yakın hayaletle uğraşır
  const zor = ESKI ? null : await p.evaluate(() => {
    __kur(); __adim(3); const P = game.player; const y = [[70, 0], [-80, 0], [0, 90], [250, 0]].map(([dx, dy]) => ({ x: P.x + dx, y: P.y + dy, r: 18, speed: 0, hp: 1e6, maxHp: 1e6, size: 40 }));
    game.ghosts = y; const o = { x: P.x + 240, y: P.y }; return { zor: yoldasZor(), uzagi: yoldasHedefSec(o, () => true, 340) === y[3] };
  });
  if (!ESKI) {
    const H = Object.entries(hareket);
    ok('avcı koşarken hareketini kopyalamaz (karelerin en çok %35\'i)', H.every(([, q]) => q.kopya <= 0.35), JSON.stringify(H.map(([k, q]) => [k, q.kopya])));
    ok('avcı dururken gezer ve arada durup bakınır', Object.values(durma).every((q) => q.yol > 300 && q.dur > 0.1), JSON.stringify(durma));
    ok('avcıdan kopmaz (en çok 420 px)', H.every(([, q]) => q.enUzak < 420), JSON.stringify(H.map(([k, q]) => [k, q.enUzak])));
    ok('üst üste gelmez (karelerin %3\'ünden az)', ustuste < 0.03, String(ustuste));
    ok('ayrı hayaletlere bölüşür', hedef.en >= 3 && hedef.ort >= 2, JSON.stringify(hedef));
    ok('duvara girmez, avcı uzaklaşınca döner', duvar.ic < 0.01 && Object.values(duvar.uz).every((d) => d < 300), JSON.stringify(duvar));
    ok('avcı zordayken önce onun yanındaki hayalet', zor.zor && !zor.uzagi, JSON.stringify(zor));
  }
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));
} catch (e) { ok('sınama yürüdü', false, e.message.slice(0, 400)); }
await b.close(); sunucu.close();
const kalan = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kalan ? `${kalan} sınama BAŞARISIZ` : `Hepsi geçti (${sonuclar.length})`); process.exitCode = kalan ? 1 : 0;
