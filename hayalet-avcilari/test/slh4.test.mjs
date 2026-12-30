// Hayalet Avcıları SLH4: silahlar ve atışlarda "paradoks" yok. Oyuncunun okuduğu/gördüğü ile oyunun yaptığı aynı.
// Kapsam: güç açıklamalarındaki süre ve çarpanlar koddan; silah adının kartta iki kez yazılmaması; kısa menzilli silahın
// güdümlü tüyde de kısa kalması ve erişemediği hayalete ateş etmemesi; uzak Ponko'nun atış hızı; zaten açık kasırga ve
// görünmezliğin stok harcamaması; roket yazısının gerçek (boss tavanlı) hasarı göstermesi ve ıskalayınca ana hedefin sıçrama
// payı alması; belirmekte olan hayaletin şimşek/bomba/sıçramadan etkilenmemesi; dondurma yazısı.
// Çalıştırma: node test/slh4.test.mjs   (Playwright + Chromium; ağ gerekmez)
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
async function sina(ad, fn) {
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfaAc(dil) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(dil + ': ' + e.message));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof useWeapon === 'function' && typeof KARAKTER_DETAY === 'object', null, { timeout: 20000 });
  await p.evaluate(() => {
    window.__kur = (charKey = 'kinkin', gun = '') => {
      if (game.running) endGame(false);
      online.mode = null;
      save.selectedChar = charKey; save.unlockedChars[charKey] = true;
      save.ownedGuns = save.ownedGuns || {}; if (gun) save.ownedGuns[gun] = true; save.equippedGun = gun;
      startGame();
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.power = null;
      game.projectiles = []; game.effects = []; game.particles = [];
      return game;
    };
    window.__hayalet = (x, y, ek = {}) => { const g = Object.assign({ x, y, r: 22, size: 40, speed: 0, hp: 50, maxHp: 50, nextSound: 1e12, frozenUntil: performance.now() + 1e9 }, ek); game.ghosts.push(g); return g; };
  });
  return p;
}

try {
  const p = await sayfaAc('tr');

  await sina('(a) 12 güç açıklaması süreyi koddan alır ({sn}); 5 dilin çevirisinde de {sn} var, eski sabit süre yok', async () => {
    const r = await p.evaluate(() => {
      const eksik = [];
      for (const k of Object.keys(CHARACTERS)) {
        const g = KARAKTER_DETAY[k] && KARAKTER_DETAY[k].guc;
        if (!g || !g.includes('{sn}')) eksik.push('tr:' + k);
        for (const dil of ['ar', 'en', 'es', 'hi', 'zh']) {
          const c = I18N[dil] && I18N[dil][g];
          if (!c || !c.includes('{sn}')) eksik.push(dil + ':' + k);
        }
      }
      return eksik;
    });
    assert.deepEqual(r, []);
  });

  await sina('(b) karakter kartı: açıklamadaki süre gücün rozetindeki süreyle aynı (12 karakter)', async () => {
    const r = await p.evaluate(() => {
      const uyusmaz = [];
      for (const k of Object.keys(CHARACTERS)) {
        karakterDetayAc(k);
        const kutu = document.querySelector('#character-detail .char-guc-kutu');
        const rozet = kutu.querySelector('.char-guc-sure').textContent.trim();
        const metin = kutu.querySelector('p').textContent;
        const sn = CHAR_POWERS[k].duration / 1000;
        if (rozet !== `${sn} sn` || !metin.includes(`${sn} saniye`) || metin.includes('{sn}')) uyusmaz.push(`${k}: ${rozet} / ${metin}`);
      }
      if (typeof karakterDetayKapat === 'function') karakterDetayKapat();
      return uyusmaz;
    });
    assert.deepEqual(r, []);
  });

  await sina('(c) açıklamadaki çarpanlar DENGE ile aynı: Kinkin %25 (×1,25), Veryi iki kat (×2), Ponko neredeyse iki kat (÷1,75), Fanatik 0,75 sn', async () => {
    const r = await p.evaluate(() => ({ hiz: DENGE.gucHiz, hasar: DENGE.gucHasar, atis: DENGE.gucAtis, tekme: DENGE.fanatikAralik,
      kinkin: KARAKTER_DETAY.kinkin.guc, veryi: KARAKTER_DETAY.veryi.guc, ponko: KARAKTER_DETAY.ponko.guc, fanatik: KARAKTER_DETAY.fanatik.guc }));
    assert.equal(r.hiz, 1.25); assert.ok(r.kinkin.includes('%25'), r.kinkin);
    assert.equal(r.hasar, 2); assert.ok(r.veryi.includes('iki kat'), r.veryi);
    assert.equal(r.atis, 1.75); assert.ok(r.ponko.includes('neredeyse iki kat'), r.ponko);
    assert.equal(r.tekme, 0.75); assert.ok(r.fanatik.includes('0,75 saniyede'), r.fanatik);
    for (const m of [r.kinkin, r.veryi, r.ponko]) assert.ok(!/üç kat/.test(m), m);
  });

  await sina('(d) kartta imza silahının adı bir kez yazılır (Kinkin: Enerji Tabancası); farklıysa ikisi de (Beti)', async () => {
    const r = await p.evaluate(() => {
      const say = (k, ad) => { karakterDetayAc(k); const t = document.querySelector('#character-detail .char-bilgi p').textContent.toLocaleLowerCase('tr'); return t.split(ad.toLocaleLowerCase('tr')).length - 1; };
      return { kinkin: say('kinkin', 'Enerji Tabancası'), betiAd: say('beti', 'Lolipop Asası'), betiSilah: say('beti', 'Şeker topları') };
    });
    assert.deepEqual(r, { kinkin: 1, betiAd: 1, betiSilah: 1 });
  });

  await sina('(e) güdümlü tüy + Saçmalı Top: mermi ömrü silahınki (0,4 sn) kalır; silahsız güdümlüde 2,2 sn', async () => {
    const r = await p.evaluate(() => {
      __kur('sercin', 'pompali'); activatePower('sercin');
      const g = __hayalet(game.player.x + 120, game.player.y);
      fireProjectile(g);
      const silahli = [...new Set(game.projectiles.map((m) => m.life))];
      __kur('sercin', ''); activatePower('sercin'); game.projectiles = [];
      fireProjectile(__hayalet(game.player.x + 120, game.player.y));
      const silahsiz = [...new Set(game.projectiles.map((m) => m.life))];
      return { silahli, silahsiz, homing: game.projectiles.every((m) => m.homing) };
    });
    assert.deepEqual(r.silahli, [0.4]); assert.deepEqual(r.silahsiz, [2.2]); assert.equal(r.homing, true);
  });

  await sina('(f) kısa menzilli silah erişemediği hayalete ateş etmez (Ejder Nefesi); erişebildiğine eder; silahsızda menzil aynı', async () => {
    const r = await p.evaluate(async () => {
      __kur('kinkin', 'ejder');
      const eris = silahErisim();
      const uzak = __hayalet(game.player.x + eris + 40, game.player.y);
      const hedefUzak = nearestGhost(silahErisim()) === uzak;
      const yakin = __hayalet(game.player.x + 90, game.player.y);
      const hedefYakin = nearestGhost(silahErisim()) === yakin;
      __kur('kinkin', '');
      return { eris, menzil: game.player.range, erisSilahsiz: silahErisim(), hedefUzak, hedefYakin, tavan: 330 * 0.32 + 56 };
    });
    assert.ok(r.eris <= r.tavan + 1e-9 && r.eris < r.menzil, JSON.stringify(r));
    assert.equal(r.hedefUzak, false); assert.equal(r.hedefYakin, true);
    assert.equal(r.erisSilahsiz, r.menzil);
  });

  await sina('(g) uzak Ponko güç açıkken yereldeki oranla atar (÷DENGE.gucAtis): ÷3 aralığında atmaz', async () => {
    const r = await p.evaluate(() => {
      __kur('kinkin');
      online.mode = 'client'; online.uid = 'ben'; online.remotePlayers = {};
      const c = CHARACTERS.ponko, now = performance.now();
      const rp = { name: 'u2', charKey: 'ponko', x: game.player.x + 80, y: game.player.y, hp: 3, maxHp: 3, gcGuc: true, guc: { type: 'ponko', expires: now + 1e6 } };
      online.remotePlayers.u2 = rp;
      __hayalet(rp.x + 100, rp.y);
      const dene = (once) => { game.projectiles = []; rp.sonAtis = now - once; uzaktakiAtislar(0.016, now); return game.projectiles.filter((m) => m.gorsel).length; };
      const sonuc = { ucte1: dene(c.baseFireDelay / 3 + 5), oran: dene(c.baseFireDelay / DENGE.gucAtis + 5) };
      online.mode = null; online.remotePlayers = {};
      return sonuc;
    });
    assert.equal(r.ucte1, 0, JSON.stringify(r)); assert.ok(r.oran >= 1, JSON.stringify(r));
  });

  await sina('(h) kasırga ve görünmezlik zaten açıkken stok harcanmaz ("Zaten açık"); kapalıyken 1 harcanır', async () => {
    const r = await p.evaluate(() => {
      __kur('kinkin'); game.paused = false;
      const st = ensureAmmoStock(game.player.charKey); st.kasirga = 3; st.gorunmez = 3;
      useWeapon('kasirga'); useWeapon('kasirga');
      useWeapon('gorunmez'); useWeapon('gorunmez');
      const yazi = game.particles.filter((q) => q.text === 'Zaten açık').length;
      game.paused = true;
      return { kasirga: st.kasirga, gorunmez: st.gorunmez, yazi };
    });
    assert.deepEqual(r, { kasirga: 2, gorunmez: 2, yazi: 2 });
  });

  await sina('(i) roket: boss tavanından sonra yazı gerçek hasarı gösterir; ıskalayıp patlayınca ana hedef 12 sıçrama hasarı alır', async () => {
    const r = await p.evaluate(() => {
      __kur('kinkin');
      const px = game.player.x, py = game.player.y;
      const boss = __hayalet(px + 60, py, { isBoss: true, hp: 100, maxHp: 100 });
      game.effects.push({ type: 'rocket', x: boss.x - 5, y: boss.y, vx: 0, vy: 0, target: boss, damage: 25, life: 1, oyuncuSilahi: true });
      updateEffects(0.001);
      const dusen = 100 - boss.hp;
      const yazi = game.particles.map((q) => q.text).find((t) => typeof t === 'string' && t.startsWith('🚀')) || null;
      game.ghosts = []; game.effects = []; game.particles = [];
      const g = __hayalet(px + 60, py, { hp: 50, maxHp: 50 });
      game.effects.push({ type: 'rocket', x: g.x - 60, y: g.y, vx: 0, vy: 0, target: g, damage: 25, life: 0.0005, oyuncuSilahi: true });
      updateEffects(0.001);
      return { dusen, yazi, iska: 50 - g.hp };
    });
    assert.ok(r.dusen > 0 && r.dusen < 25, JSON.stringify(r));
    assert.equal(r.yazi, '🚀 -' + Math.round(r.dusen));
    assert.equal(r.iska, 12);
  });

  await sina('(j) belirmekte olan hayalet (cikis > 0) şimşekten ve bombadan hasar almaz; ötekiler alır', async () => {
    const r = await p.evaluate(async () => {
      __kur('kinkin'); game.paused = false;
      const px = game.player.x, py = game.player.y;
      game.camera.x = Math.max(0, px - game.W / 2); game.camera.y = Math.max(0, py - game.H / 2);
      const belir = __hayalet(px + 60, py, { cikis: 5 }), normal = __hayalet(px - 60, py);
      const st = ensureAmmoStock(game.player.charKey); st.simsek = 1;
      useWeapon('simsek');
      const simsek = { belir: belir.hp, normal: normal.hp };
      bombaPatlat({ x1: px, y1: py });
      game.paused = true;
      return { simsek, bomba: { belir: belir.hp, normal: normal.hp } };
    });
    assert.equal(r.simsek.belir, 50); assert.equal(r.simsek.normal, 47);
    assert.equal(r.bomba.belir, 50); assert.equal(r.bomba.normal, 37);
  });

  await sina('(k) dondurma: yazı oyuncuyu değil hayaletleri anlatır ("Hayaletler dondu"); 5 dilde çevirisi var', async () => {
    const r = await p.evaluate(() => {
      __kur('kinkin'); game.paused = false;
      __hayalet(game.player.x + 80, game.player.y, { frozenUntil: 0 });
      ensureAmmoStock(game.player.charKey).dondurma = 1;
      useWeapon('dondurma'); game.paused = true;
      const yazi = game.particles.map((q) => q.text).filter(Boolean);
      return { yazi, cev: ['ar', 'en', 'es', 'hi', 'zh'].filter((d) => !(I18N[d] && I18N[d]['❄️ Hayaletler dondu!'])) };
    });
    assert.ok(r.yazi.includes('❄️ Hayaletler dondu!'), JSON.stringify(r.yazi)); assert.deepEqual(r.cev, []);
  });

  await sina('(l) silah açıklamaları sürükle-bırak kipini ve sıçramayı anlatır (şimşek 150 px / 6, dondurma 200 px, roket 12)', async () => {
    const r = await p.evaluate(() => ({ simsek: WEAPONS.simsek.desc, dondurma: WEAPONS.dondurma.desc, roket: WEAPONS.roket.desc, n: NISAN_AYAR }));
    assert.ok(r.simsek.includes(`${r.n.simsekR} px`) && r.simsek.includes(`${r.n.simsekHasar} hasar`), r.simsek);
    assert.ok(r.dondurma.includes(`${r.n.dondurR} px`), r.dondurma);
    assert.ok(r.roket.includes(`${r.n.roketHasar} hasar`) && r.roket.includes('12'), r.roket);
  });

  await p.close();
  // Arapça sayfa: karttaki açıklama {sn} yerine süreyi basar
  const pa = await sayfaAc('ar');
  await sina('(m) ar: güç açıklamasında {sn} kalmaz, rozetle aynı süre görünür', async () => {
    const r = await pa.evaluate(() => {
      const kotu = [];
      for (const k of Object.keys(CHARACTERS)) {
        karakterDetayAc(k);
        const metin = document.querySelector('#character-detail .char-guc-kutu p').textContent;
        if (metin.includes('{sn}') || !metin.includes(String(CHAR_POWERS[k].duration / 1000))) kotu.push(k + ': ' + metin);
      }
      return kotu;
    });
    assert.deepEqual(r, []);
  });
  await pa.close();
  await sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
} finally {
  await b.close();
  sunucu.close();
}

console.log(sonuclar.map((s) => '# ' + s).join('\n'));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
console.log(kalan.length ? `# ${kalan.length} SORUN` : `# TAMAM (${sonuclar.length} sınama)`);
if (kalan.length) process.exitCode = 1;
