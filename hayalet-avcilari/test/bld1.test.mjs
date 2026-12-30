// Hayalet Avcıları BLD1 + YSG1 + KUL2: oyun içi bildirimler sağ üstte (bildirim.js), etkin yeteneğin kalan süresi güç sütununda,
// mitralyözdeyken enerjisi bitene kadar vurulmama (kule.js).
// Çalıştırma: node test/bld1.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [], hatalar = [];
const ok = (ad, kosul, ek = '') => sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + JSON.stringify(ek)}`);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function calistir(dil, en, boy) {
  const et = `${dil} ${en}x${boy}`;
  const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true });
  p.on('pageerror', (e) => hatalar.push(`${et}: ${e.stack}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof yetenekSureleri === 'function' && typeof ftaFotoGoster === 'function');
  await p.evaluate(() => {
    localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'Deneme'; startGame();
    game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9;
    window.__kutu = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
    window.__temiz = () => document.querySelectorAll('#bld-yigin > :is(.kol-bildirim, .kol-kutlama, .fta-foto, .fta-kutlama)').forEach((e) => e.remove());
    const magKapat = window.__temiz; window.__temiz = () => { magKapat(); magaraBilgiKapat(); };
  });
  await bekle(400);

  // BLD2: mağara kartı kapandıktan sonra ve 📷 düğmesi açıkken bulunan kart yine kenarda, yığının başında; düğmeyle çakışmaz
  await p.evaluate(() => { magaraBilgiGoster(3); magaraBilgiKapat(); });
  for (const sinif of ['fta-dugme-acik', 'dd-guc-sag']) {
    await p.evaluate((s) => {
      __temiz(); document.querySelectorAll('#bld-yigin > .show').forEach((e) => e.classList.remove('show'));
      if (s === 'fta-dugme-acik') ftaDugme(true); else document.body.classList.add(s);
      kolGoster({ id: KOL_SERILER[0].kartlar[0][0], yeni: true }, 0, 0);
    }, sinif);
    await bekle(330); // düğmeyi 400 ms'lik denetim kapatabilir
    const d = await p.evaluate((s) => {
      if (s === 'fta-dugme-acik') ftaDugme(true);
      const ust = [...document.querySelectorAll('#bld-yigin > *')].filter((e) => e.offsetHeight && !e.matches('.kol-bildirim') && e.offsetTop < document.querySelector('.kol-bildirim').offsetTop);
      const r = { ust: ust.map((e) => [e.id || e.className, e.classList.contains('show'), e.offsetHeight]), k: __kutu('.kol-bildirim'), f: s === 'fta-dugme-acik' ? __kutu('#fta-btn') : null, hud: __kutu('#screen-game .hud-right'), w: innerWidth, rtl: document.documentElement.dir === 'rtl' };
      ftaDugme(false); document.body.classList.remove('dd-guc-sag'); return r;
    }, sinif);
    const kes = d.f && d.k.r > d.f.l && d.k.l < d.f.r && d.k.b > d.f.t && d.k.t < d.f.b;
    ok(`${et}: ${sinif} açıkken kart kenarda ve yığının başında`, d.k && (d.rtl ? d.k.l : d.w - d.k.r) < (d.w < 600 ? 30 : 130) && d.ust.every((u) => u[1]) && d.k.t < d.hud.b + 24 + d.ust.reduce((t, u) => t + u[2] + 6, 0) && !kes, d);
  }

  // 1) Her bildirim sağ üstte; ekranın ortası (oyuncu) açık; dokunmayı engellemez
  const turler = {
    'mağara canlısı bilgisi': ['#mag-bilgi', () => magaraBilgiGoster(3)], // BLD2: ilk sırada, kapanınca sonrakileri itmesin
    'yeni kart': ['.kol-bildirim', () => kolGoster({ id: KOL_SERILER[0].kartlar[0][0], yeni: true }, 0, 0)],
    'hayalet fotoğrafı': ['.fta-foto', () => ftaFotoGoster(3, 3, true, 30, false)],
    'seri tamam': ['.kol-kutlama-kutu', () => kolSeriKutla({ seri: KOL_SERILER[0].id })],
    'albüm tamam': ['.fta-kutlama-kutu', () => ftaKutlama({ tamam: true, usta: true })],
    'bölüm tamam': ['#gec1-banner', () => gec1Basla()],
  };
  for (const [ad, [sec, fn]] of Object.entries(turler)) {
    await p.evaluate(() => __temiz());
    await p.evaluate(fn);
    await bekle(700);
    const d = await p.evaluate((sec) => {
      const k = __kutu(sec), w = innerWidth, h = innerHeight, rtl = document.documentElement.dir === 'rtl';
      const e = document.querySelector(sec);
      return { k, w, h, rtl, hud: __kutu('#screen-game .hud-right'), pe: e && getComputedStyle(e.closest('#bld-yigin > *') || e).pointerEvents, yigin: !!(e && e.closest('#bld-yigin')), tasma: document.documentElement.scrollWidth - w };
    }, sec);
    const k = d.k;
    const kenar = k ? (d.rtl ? k.l : d.w - k.r) : -1;
    const ortaAcik = k && !(k.l < d.w / 2 + 30 && k.r > d.w / 2 - 30 && k.t < d.h / 2 + 40 && k.b > d.h / 2 - 40);
    ok(`${et}: ${ad} kenarda, göstergelerin altında, ortayı kapatmaz`, d.yigin && k.w > 40 && kenar >= 0 && kenar < 130 && k.w <= 235 && k.t >= d.hud.b - 1 && k.b < d.h * 0.72 && ortaAcik && d.pe === 'none' && d.tasma === 0, d);
  }

  // 2) Süreler: görünmezlik, kasırga ve dondurma kalan saniyesiyle görünür, azalır, duraklatınca durur, bitince kalkar
  await p.evaluate(() => {
    __temiz();
    const st = ensureAmmoStock(game.player.charKey); st.gorunmez = st.kasirga = st.dondurma = 3;
    useWeapon('gorunmez'); useWeapon('kasirga'); useWeapon('dondurma');
  });
  const oku = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#power-bar .buf')].map((e) => [e._k, +e.querySelector('.buf-sn').textContent])));
  await bekle(300);
  const s1 = await oku();
  ok(`${et}: üç yeteneğin süresi görünür`, s1.gorunmez === 5 && s1.kasirga === 8 && s1.dondurma === 5, s1);
  const cak = await p.evaluate(() => {
    const kes = (a, c) => a && c && a.r > c.l && a.l < c.r && a.b > c.t && a.t < c.b;
    const bar = [...document.querySelectorAll('#power-bar .buf')].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
    ftaFotoGoster(3, 3, true, 30, false);
    const f = __kutu('.fta-foto');
    return bar.some((x) => kes(x, f) || kes(x, __kutu('#screen-game .hud-left')) || kes(x, __kutu('#screen-game .hud-right')));
  });
  ok(`${et}: süreler bildirim ve göstergelerle çakışmaz`, !cak);
  await bekle(1500);
  const s2 = await oku();
  ok(`${et}: süre azalır`, s2.gorunmez < s1.gorunmez && s2.kasirga < s1.kasirga, { s1, s2 });
  const dur = await p.evaluate(async () => {
    const kalan = () => game.player.gorunmezGosUntil - performance.now();
    const once = kalan(); pauseGame(); await new Promise((r) => setTimeout(r, 1200)); resumeGame();
    return { once, sonra: kalan() };
  }).catch((e) => ({ hata: String(e) }));
  ok(`${et}: duraklatma süreyi yemez`, Math.abs(dur.once - dur.sonra) < 250, dur);
  await bekle(4200);
  const s3 = await oku();
  ok(`${et}: biten yetenek kalkar`, s3.gorunmez === undefined && s3.dondurma === undefined, s3);
  await p.close();
}

async function kule() {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push('kule: ' + e.stack));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  const d = await p.evaluate(() => {
    startGame(); game.paused = true; game.level = 12; game.ghosts = [];
    const S = kuleDurum(), k = S.kuleler[0], P = game.player;
    const adim = (sn) => { game.paused = false; for (let t = 0; t < sn; t += 1 / 60) { P.invuln = Math.max(0, (P.invuln || 0) - 1 / 60); kuleGuncelle(1 / 60); } game.paused = true; };
    const can = () => P.hp ?? P.lives ?? game.lives;
    const vur = () => { const a = can(); P.invuln = 0; damagePlayer('mermi'); return a - can(); };
    P.x = k.x; P.y = k.y; adim(0.1);
    const r = { can0: can(), binik: kuleBinik(), binikVurus: vur() };
    adim(4); r.yari = kuleEnerji(); r.gosterge = yetenekSureleri(performance.now()).some((y) => y.k === 'kule'); r.yariVurus = vur();
    adim(0.05); r.invuln = P.invuln;
    adim(6); r.bitti = !kuleBinik() && kuleEnerji() === null; r.bekle = k.bekle; P.shield = 0; r.bitinceVurus = vur();
    return r;
  });
  ok('mitralyözdeyken vurulamaz', d.binik && d.can0 > 0 && d.binikVurus === 0 && d.yariVurus === 0 && d.invuln > 0.2, d);
  ok('enerji ateş edilmese de azalır ve göstergede çıkar', d.yari && d.yari.kalan > 4 && d.yari.kalan < 5.2 && d.gosterge, d);
  ok('enerji bitince avcı iner ve yeniden vurulabilir', d.bitti && d.bekle > 15 && d.bitinceVurus > 0, d);
  await p.close();
}
try {
  for (const [dil, en, boy] of [['tr', 390, 844], ['tr', 844, 390], ['ar', 390, 844], ['en', 1366, 768]]) await calistir(dil, en, boy);
  await kule();
} finally { await b.close(); sunucu.close(); }
ok('sayfa hatası yok', hatalar.length === 0, hatalar);
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(kotu ? `\n${kotu} sınama başarısız` : `\nHepsi geçti (${sonuclar.length})`);
process.exit(kotu ? 1 : 0);
