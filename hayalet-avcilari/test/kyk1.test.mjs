// Hayalet Avcıları KYK1: Beri'nin kayığı (kayik.js). Çalıştırma: node test/kyk1.test.mjs   (KYK1_EKRAN=klasör → görüntü alır)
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
const SS = process.env.KYK1_EKRAN || '';
if (SS) fs.mkdirSync(SS, { recursive: true });
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { const s = `${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`; sonuclar.push(s); console.log(s); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: SS ? 2 : 1 });
  p.on('pageerror', (e) => hatalar.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`, { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof kayikYonu === 'function', null, { timeout: 60000 });
  await p.evaluate(() => {
    window.__sakin = () => {
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = []; game.pickups = []; game.projectiles = []; game.bot = game.bot2 = null;
      const P = game.player; P.hp = 3; P.invuln = 1e9; P.dead = false; P.dusus = null; P.power = null; game.inputDir.x = game.inputDir.y = 0; game._girdi = null; game._timsahSus = game._timsahAra = 1e9;
    };
    window.__bas = async (kayik, sec) => {
      if (game.running) endGame(false);
      online.mode = null; save.hikayeGoruldu = true; save.unlockedChars.beti = true; save.selectedChar = 'beti'; save.kayik = kayik;
      if (sec && sec.ulke) startGame({ tur: true, ulke: ulkeKodla(sec.ulke).sira }); else startGame();
      for (let i = 0; i < 300 && !(game.player && game.running && game._yolculukDuzen && game._yolculukDuzen.zones.every((z) => z._gecitEgri)); i++) await new Promise((r) => setTimeout(r, 100));
      if (sec && sec.L && sec.L !== game.level) { game.level = sec.L; buildWalls(); buildWaters(); buildHazards(); }
      kayikSifirla(); __sakin();
    };
    window.__adim = (n, x, y) => { for (let i = 0; i < n; i++) { game.inputDir.x = x; game.inputDir.y = y; game.ghosts = []; game.player.frozenUntil = 0; game.spawnTimer = 1e9; for (const z in game.bolgeDogan) game.bolgeDogan[z] = 0; const k0 = game.kopruAcik.join(); update(1 / 60, performance.now()); if (game.kopruAcik.join() !== k0) window.__kapiAcildi = (window.__kapiAcildi || 0) + 1; } };
    window.__cizgi = (i, y) => { const e = game._yolculukDuzen.zones[i]._gecitEgri; return e.merkez + e.offset(y); };
    // Kilitli geçidin bu yanında, nehrin içinde bir nokta (köprüden uzak)
    window.__nehirde = (i, dy) => {
      const g = game._yolculukDuzen.zones[i].gate, y = g.cy + dy;
      if (y < 90 || y > game.worldH - 90) return null;
      const x = __cizgi(i, y) - 45;
      return enYakinSu(x, y).d < 0 && !collidesWalls(x, y, game.player.r) && !koprudeMi(x, y) ? { x, y } : null;
    };
  });

  // ---- Satın alma ----
  const al = await p.evaluate(async () => {
    save.kayik = false; save.para = 49999; const r = { yetmez: kayikAl(), kalan: save.para };
    save.para = 50000; r.al = kayikAl(); r.para = save.para; r.tekrar = kayikAl(); r.kayit = loadSave().kayik;
    save.selectedChar = 'beti'; r.beti = kayikVar('beti'); r.kinkin = kayikVar('kinkin'); save.kayik = false; r.yok = kayikVar('beti');
    const eski = JSON.parse(localStorage.getItem(SAVE_KEY)); eski.kayik = 'evet'; localStorage.setItem(SAVE_KEY, JSON.stringify(eski)); r.bozuk = loadSave().kayik; persistSave(); return r;
  });
  ok('49.999 yetmez, 50.000 ile bir kez alınır, kayda yazılır', !al.yetmez && al.kalan === 49999 && al.al && al.para === 0 && !al.tekrar && al.kayit === true && al.bozuk === false, JSON.stringify(al));
  ok('yalnız Beri, yalnız kayık alınınca suyu geçer', al.beti && !al.kinkin && !al.yok, JSON.stringify(al));
  const ekran = await p.evaluate(async () => {
    save.unlockedChars.beti = true; save.kayik = false; save.para = 60000; showScreen('screen-shop'); showShopTab('upgrades');
    const satir = [...document.querySelectorAll('#shop-content .shop-item')].find((x) => /Beri'nin Kayığı/.test(x.textContent)), r = { fiyat: satir && satir.querySelector('button').textContent };
    satir.querySelector('button').click(); r.alindi = save.kayik && save.para === 10000;
    save.kayik = false; save.para = 60000; showScreen('screen-characters'); refreshCharacters(); karakterDetayAc('beti');
    const d = document.querySelector('.char-kayik-al'); r.kart = d.textContent; d.click(); await new Promise((q) => setTimeout(q, 200)); r.onay = document.querySelector('.oyun-onay-metin').textContent;
    [...document.querySelectorAll('.oyun-onay button')].find((x) => /Evet/i.test(x.textContent)).click(); await new Promise((q) => setTimeout(q, 200)); r.kartAldi = save.kayik && save.para === 10000 && document.querySelector('.char-kayik-al').disabled;
    return r;
  });
  ok('mağazada ve Beri\'nin sayfasında 50.000 💰 ile alınır', /50000/.test(ekran.fiyat) && ekran.alindi && /50000/.test(ekran.kart) && ekran.kartAldi, JSON.stringify(ekran));
  if (SS) { await p.waitForTimeout(4500); await p.evaluate(() => { save.kayik = false; save.para = 60000; karakterDetayAc('beti'); }); await p.waitForTimeout(600); await p.evaluate(() => document.querySelector('.char-kayik').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(600); await p.screenshot({ path: path.join(SS, 'kart.png') }); }
  const baska = await p.evaluate(() => { karakterDetayAc('kinkin'); const n = document.querySelector('.char-kayik').childElementCount; karakterDetayKapat(); showScreen('screen-menu'); return n; });
  ok('başka avcının sayfasında kayık satırı yok', baska === 0);

  // ---- Su: kayıksız geçilmez, kayıkla geçilir; kilitli geçidin karşısına geçilmez ----
  const HARITA = (process.env.KYK1_HARITA || 'L1,L3,L5,TR,JP,AR,ID,EG').split(',').map((k) => (/^L\d+$/.test(k) ? { L: +k.slice(1) } : { ulke: k }));
  for (const sec of HARITA) {
    const ad = sec.ulke || 'bölüm ' + sec.L;
    const r = await p.evaluate(async (sec) => {
      await __bas(true, sec); const P = game.player, R = { deneme: 0, asan: 0, enCok: -1e9, acilinca: 0, acikDeneme: 0, kayiksiz: 0, ornek: [] };
      const tohum = (n) => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
      for (let i = 0; i < 6; i++) {
        game.kopruAcik = game.kopruAcik.map((_, j) => j < i);
        const H = game.worldH;
        for (let k = 0; k < 8; k++) {
          const q = __nehirde(i, (tohum(i * 50 + k) - 0.5) * H * 1.6); if (!q) continue;
          for (let a = 0; a < 3; a++) {
            __sakin(); P.x = q.x; P.y = q.y; R.deneme++;
            let kotu = false;
            for (let z = 0; z < 24; z++) { const t = (tohum(i * 1000 + k * 100 + a * 30 + z) - 0.5) * 2.9; __adim(10, Math.cos(t), Math.sin(t)); const s = P.x - __cizgi(i, P.y); R.enCok = Math.max(R.enCok, s); if (s > 0) kotu = true; }
            if (kotu) { R.asan++; if (R.ornek.length < 3) R.ornek.push([i, Math.round(q.y)]); }
          }
          if (k < 3) { // açılınca aynı yerden geçilebilir (karşısı duvar değilse)
            game.kopruAcik[i] = true; __sakin(); P.x = q.x; P.y = q.y; R.acikDeneme++; __adim(120, 1, 0); if (P.x - __cizgi(i, P.y) > 0) R.acilinca++; else if (collidesWalls(P.x + 4, P.y, P.r) || (i < 5 && __cizgi(i + 1, P.y) - P.x < 40)) R.acikDeneme--; /* karşısı duvar ya da birleşen sıradaki kilitli nehir */ else (R.takilan = R.takilan || []).push([i, Math.round(q.x), Math.round(q.y), Math.round(P.x), Math.round(P.y), Math.round(__cizgi(i, P.y)), collidesWalls(P.x + 4, P.y, P.r), kopruYanEngel(P.x + 4, P.y, P.r), P.speed, !!P.dead]); game.kopruAcik[i] = false;
          }
        }
      }
      R.kapi = window.__kapiAcildi || 0; return R;
    }, sec);
    ok(`${ad}: kilitliyken karşıya geçilmez (${r.deneme} zorlama, çizgiye en çok ${r.enCok.toFixed(1)} px), açılınca geçilir (${r.acilinca}/${r.acikDeneme})`, r.deneme >= 12 && r.asan === 0 && !r.kapi && r.acilinca >= r.acikDeneme * 0.6, JSON.stringify(r));
    if (hatalar.length) break;
  }
  // Çizgi boyunca kayma: eğik basınca takılmaz
  const kay = await p.evaluate(async () => { await __bas(true, { L: 1 }); const P = game.player; for (let dy = -700; dy < 700; dy += 40) { const q = __nehirde(0, dy); if (!q || !__nehirde(0, dy + 120) || Math.abs(dy + 60) < 260) continue; __sakin(); P.x = q.x; P.y = q.y; __adim(40, 0.7, 0.7); return { d: P.y - q.y, s: P.x - __cizgi(0, P.y) }; } return null; });
  ok('çizgiye eğik basınca kıyı boyunca kayar', kay && kay.d > 40 && kay.s <= 0, JSON.stringify(kay));
  const yok = await p.evaluate(async () => { await __bas(false, { L: 1 }); const P = game.player, z = game._yolculukDuzen.zones[0]; game.kopruAcik = game.kopruAcik.map(() => true); let q; for (let dy = 300; dy < 900 && !q; dy += 30) { const a = __nehirde(0, dy); if (a) q = a; } P.x = q.x; P.y = q.y; while (kopruluSuCarpar(P.x, P.y, P.r) || collidesWalls(P.x, P.y, P.r)) P.x -= 4; const x0 = P.x; __adim(60, 1, 0); return { im: P.waterImmune, suda: kopruluSuCarpar(P.x, P.y, P.r - 1), d: P.x - x0, kayik: kayikta('ben') }; });
  ok('kayık alınmadan Beri suya giremez', !yok.im && !yok.suda && !yok.kayik, JSON.stringify(yok));

  // ---- Görüntü ----
  const gor = await p.evaluate(async () => {
    await __bas(true, { L: 1 }); const P = game.player; game.kopruAcik = game.kopruAcik.map(() => true);
    // Yukarı aşağı 50 px nehirde kalan, köprüden uzak yer
    let q; for (let i = 0; i < 6 && !q; i++) for (let y = 200; y < game.worldH - 200 && !q; y += 20) { const x = __cizgi(i, y); let iyi = true; for (let a = -50; a <= 50 && iyi; a += 10) iyi = enYakinSu(x, y + a).d < (a ? 6 : -1) && !koprudeMi(x, y + a) && !collidesWalls(x, y + a, P.r); if (iyi) q = { x, y }; }
    window._d = [enYakinSu(q.x, q.y).d, game._yolculukDuzen.zones.map((z) => Math.round(z._gecitEgri.yari(q.y)))]; P.x = q.x; P.y = q.y - 40; __adim(26, 0, 1); const r = { derin: _d, kayik: kayikta('ben'), yurume: P.walkTimer || 0, yon: kyk.durum.get('ben').yon };
    __adim(2, 0, 0); window._q = q; await new Promise((c) => setTimeout(c, 800)); render(); r.resim = !!kykResim('kayik/kayik'); const s = kyk.durum.get('ben'); r.efekt = s.ef.length;
    let i = 0; while (kayikta('ben') && i++ < 60) __adim(10, -1, 0); r.karada = !kayikta('ben') && enYakinSu(P.x, P.y).d >= 0; __adim(150, 0, 0); r.bitti = !kyk.durum.has('ben'); return r;
  });
  ok('suda kayık çıkar, avcı yürümez, karada kayık kaybolur', gor.kayik && gor.resim && gor.yon === 2 && gor.karada && gor.bitti && gor.efekt > 0, JSON.stringify(gor));
  const uzak = await p.evaluate(() => {
    const P = game.player; P.x = _q.x - 300; online.mode = 'client'; online.remotePlayers = { u1: { x: _q.x, y: _q.y, charKey: 'beti', name: 'A', hp: 3, maxHp: 3 }, u2: { x: _q.x, y: _q.y, charKey: 'kinkin', name: 'B', hp: 3, maxHp: 3 } };
    for (let i = 0; i < 10; i++) kayikGuncelle(1 / 60); render(); const r = { u1: kayikta('u1'), u2: kayikta('u2') }; online.remotePlayers = {}; kayikGuncelle(1 / 60); r.temiz = !kyk.durum.has('u1'); online.mode = null; return r;
  });
  ok('çevrimiçinde öbür Beri de kayıkta görünür, başkası görünmez', uzak.u1 && !uzak.u2 && uzak.temiz, JSON.stringify(uzak));
  if (SS) {
    for (const [n, x, y] of [['asagi', 0, 1], ['sagasagi', .7, .7], ['sag', 1, 0], ['sagyukari', .7, -.7], ['yukari', 0, -1], ['sol', -1, 0]]) {
      await p.evaluate(([x, y]) => { __sakin(); const P = game.player; P.x = _q.x - x * 35; P.y = _q.y - y * 35; for (let i = 0; i < 12; i++) __adim(1, x, y); kameraAniKonumla(); }, [x, y]);
      await p.waitForTimeout(500); await p.evaluate(() => { __adim(10, 0, 0); game.player.invuln = 0; kameraAniKonumla(); render(); });
      await p.screenshot({ path: path.join(SS, `kayik-${n}.png`), clip: { x: 272, y: 70, width: 300, height: 250 } });
    }
  }
} catch (e) { hatalar.push(String(e.stack || e)); }
await b.close(); sunucu.close();
ok('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`${sonuclar.length - kotu} geçti, ${kotu} kaldı`);
process.exit(kotu ? 1 : 0);
