// Hayalet Avcıları — FXA1 (kullanıcı: "bir tarafta oluşan görüntü diğer online oyuncularda da eksik olmayacak"): dondurma, şimşek,
// şifa ve bombardıman balonu öbür oyunculara gider (players/$uid/fx, bl). Firebase yok: kayıt uzakOyunculariGuncelle'ye elle verilir.
// Çalıştırma: node test/fxa1.test.mjs   (Playwright + Chromium gerekir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof agEfekt === 'function' && typeof efektUzakGeldi === 'function'
  && typeof uzakOyunculariGuncelle === 'function' && typeof balonKullan === 'function', null, { timeout: 60000 });

const s = await p.evaluate(async () => {
  const o = {};
  const asilPatch = rtdb.patch, asilMod = online.mode, asilOda = online.roomId, asilUid = online.uid, asilUzak = online.remotePlayers;
  try {
    if (game.running) endGame(false);
    startGame(); game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    const yazilan = [];
    rtdb.patch = async (yol, v) => { yazilan.push({ yol, v: JSON.parse(JSON.stringify(v)) }); return true; };
    online.mode = 'client'; online.roomId = 'TEST01'; online.uid = 'ben_000001'; online.remotePlayers = {};
    fxSifirla();
    // a) gönderen: dondurma + şifa + şimşek tek yazımda fx'e
    const P = game.player;
    agEfekt('D', P.x + 10, P.y, 200); agEfekt('H', P.x, P.y); agEfekt('S', P.x + 40, P.y);
    await efektGonder();
    const fx = (yazilan.find((y) => y.v.fx) || {}).v;
    o.fx = fx && fx.fx; o.yol = yazilan[0] && yazilan[0].yol;
    // b) alıcı: ilk görülen oynatılmaz, sonraki oynatılır
    const uzak = (fxDeger, bl) => uzakOyunculariGuncelle({ ben_000001: { name: 'ben' }, uzak_00001: { name: 'Uzak', charKey: 'kinkin', x: P.x + 50, y: P.y, facing: 0, hp: 3, maxHp: 3, lastSeen: sunucuSimdi(), fx: fxDeger, bl } });
    uzak('1|H,0,0');
    const p0 = game.particles.length, e0 = game.effects.length;
    uzak('2|' + o.fx.split('|')[1]);
    o.parcacikArtti = game.particles.length - p0; o.efektArtti = game.effects.length - e0;
    uzak('2|' + o.fx.split('|')[1]);
    o.yinelenmedi = game.particles.length - p0 === o.parcacikArtti;
    // c) balon: bl ile uzak balon kurulur, bırakılan bomba düşüp patlar, bl boşalınca balon kaybolur
    uzak('3|b,' + Math.round(P.x) + ',' + Math.round(P.y + 30) + ',140', `${Math.round(P.x)},${Math.round(P.y)},150,1,100,100,3`);
    const rp = online.remotePlayers.uzak_00001;
    o.balonVar = !!(rp && rp._balon) && rp._balon.bomba.length === 1;
    const c = document.createElement('canvas').getContext('2d');
    balonZeminCiz(c); balonUstCiz(c);
    let patlama = 0; const asilPat = window.aePatlamaEkle; window.aePatlamaEkle = function (...a) { if (a[3] === 'balon') patlama++; return asilPat.apply(this, a); };
    await new Promise((r) => setTimeout(r, (BALON.dusus + 0.25) * 1000));
    for (let i = 0; i < 12; i++) { balonZeminCiz(c); await new Promise((r) => setTimeout(r, 30)); }
    o.patladi = patlama === 1 && rp._balon && rp._balon.bomba.length === 0; window.aePatlamaEkle = asilPat;
    uzak('3|b,0,0,1', '');
    for (let i = 0; i < 40; i++) { balonZeminCiz(c); await new Promise((r) => setTimeout(r, 30)); }
    o.balonGitti = !rp._balon;
    // d) kendi balonum bl'ye yazılır
    yazilan.length = 0;
    save.balon = true; save.balonSarj = 0; balonKullan();
    for (let i = 0; i < 30; i++) balonGuncelle(0.05);
    await efektGonder();
    o.bl = (yazilan.find((y) => 'bl' in y.v) || { v: {} }).v.bl;
  } catch (e) { o.hata = String(e && e.stack || e); }
  finally { rtdb.patch = asilPatch; online.mode = asilMod; online.roomId = asilOda; online.uid = asilUid; online.remotePlayers = asilUzak; if (game.running) endGame(false); }
  return o;
});
sina('a) dondurma, şifa, şimşek tek fx yazımında kendi kaydıma gider', () => {
  assert.equal(s.hata, undefined, s.hata);
  assert.equal(s.yol, 'rooms/TEST01/players/ben_000001');
  assert.match(s.fx, /^\d+\|D,-?\d+,-?\d+,200;H,-?\d+,-?\d+;S,-?\d+,-?\d+$/);
});
sina('b) alıcıda parçacık ve efekt oluşur; aynı sıra iki kez oynatılmaz', () => {
  assert.ok(s.parcacikArtti >= 18, 'parçacık ' + s.parcacikArtti); assert.ok(s.efektArtti >= 1, 'efekt ' + s.efektArtti); assert.ok(s.yinelenmedi);
});
sina('c) öbür oyuncunun balonu görünür, bombası düşüp patlar, balon bitince kalkar', () => {
  assert.ok(s.balonVar, 'balon'); assert.ok(s.patladi, 'patlama'); assert.ok(s.balonGitti, 'kalkmadı');
});
sina('d) kendi uçan balonum bl alanına yazılır', () => assert.match(String(s.bl), /^-?\d+,-?\d+,-?\d+,-?1,\d+,\d+,-?\d+$/));
sina('e) kural: fx ≤ 200, bl ≤ 60 metin', () => {
  const k = JSON.parse(fs.readFileSync(path.join(KOK, 'firebase', 'database.rules.json'), 'utf8')).rules.rooms.$roomId.players.$uid;
  assert.ok(/isString/.test(k.fx['.validate']) && /200/.test(k.fx['.validate'])); assert.ok(/60/.test(k.bl['.validate']));
  assert.ok(!/Math\.random/.test(fs.readFileSync(path.join(WWW, 'ag-efekt.js'), 'utf8').replace(/\/\/[^\n]*/g, '')), 'Math.random');
});
sina('f) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));
await b.close(); sunucu.close();
for (const x of sonuclar) console.log(x);
console.log(basarisiz ? `FXA1: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `FXA1: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
