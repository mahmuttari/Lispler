// Hayalet Avcıları — AZR2 (12 Aralık 2026, kullanıcı "2 b": zırh avcının 3B modelinin üstünde giyili görünsün): www/uc-avci-zirh.js ve
// uc-avci.js zırhlı iskelet/anahtarlar. Altyapı azr1.test.mjs ile aynı.
// Çalıştırma: node test/azr2.test.mjs   (AZR2_CIKIS=<klasör> verilirse 12 avcının 09 zırhı 4 yönden PNG yazılır)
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
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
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
await p.waitForFunction(() => window.UcAvci && UcAvci.hazir && UcAvci._test && UcAvci._test.zirhRig && typeof avciZirhVer === 'function', null, { timeout: 60000 });
const AVCI = await p.evaluate(() => Object.keys(CHARACTERS));
// Meshy modelleri (kostüm 1) yüklenir
await p.evaluate(async (l) => { for (const k of l) UcAvci._test.rigAl(k, 0, ''); await Promise.all(l.map((k) => UcAvci._test.avciGlbBekle(k))); }, AVCI);

// a) 12 avcı × (01, 05, 09): yerel oyuncu çizimi, iskelette zırh parçaları
const a = await p.evaluate((l) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 400;
  const c = cv.getContext('2d'), sonuc = [];
  save.zirhByChar = {};
  for (const ck of l) for (const n of ['01', '05', '09']) {
    const id = `${ck}-${n}`, tn = avciZirhTanim(id);
    avciZirhVer(ck, id); avciZirhGiy(ck, id);
    let hata = '';
    try { drawCharacter(c, ck, 0, 200, 200, 70, 0, 0, 0, 0, '', false, 0.5, 'ben', null, false); } catch (e) { hata = e.message; }
    const r = UcAvci._test.zirhRig(ck, id);
    sonuc.push({ id, ck, hata, grup: UcAvci._test.sonGrup('ben'), ad: r ? r.ad : null, omuz: tn ? tn.omuz : '?', glb: !!(r && r.glb) });
  }
  return sonuc;
}, AVCI);
sina('a) 36 zırhlı çizim hatasız; iskelette avci_zirh_govde ve tanımlıysa omuzluklar', () => {
  assert.equal(a.length, 36);
  for (const s of a) {
    assert.equal(s.hata, '', s.id);
    assert.ok(s.ad && s.ad.includes('avci_zirh_govde'), `${s.id}: ${JSON.stringify(s.ad)}`);
    if (s.omuz !== 'yok' && !s.glb) for (const o of ['avci_zirh_omuzSag', 'avci_zirh_omuzSol']) assert.ok(s.ad.includes(o), `${s.id} ${o}`); // AZR3: GLB zırh tek parça
  }
});

// b) anahtar biçimleri
const bk = await p.evaluate(() => ({
  grup: UcAvci._test.grupAnahtar('kinkin', 0, ''), grupS: UcAvci._test.grupAnahtar('kinkin', 0, 'lazer'),
  kare: UcAvci._test.kareAnahtar('kinkin', 0, '', 3, 'idle', false, 1, 160),
}));
sina('b) zırhsız anahtarlar bugünkü biçimde; zırhlıda kimlik grupta', () => {
  assert.equal(bk.grup, 'kinkin|0|');
  assert.equal(bk.grupS, 'kinkin|0|lazer');
  assert.equal(bk.kare, 'kinkin|0||3|idle|0|1|160');
  for (const s of a) assert.equal(s.grup, `${s.ck}|0|@${s.id}`);
});

// c) kırılma: oyun içinde zırh bitince sonraki çizim zırhsız
await p.evaluate(() => {
  if (game.running) endGame(false);
  save.selectedChar = 'kinkin'; save.ownedGuns = {}; save.equippedGun = ''; save.zirhByChar = {};
  avciZirhVer('kinkin', 'kinkin-01'); avciZirhGiy('kinkin', 'kinkin-01');
  save.zirhByChar.kinkin.sahip['kinkin-01'] = 1;
  startGame();
  game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
});
let cOnce = '', cSonra = '';
try {
  await p.waitForFunction(() => (UcAvci._test.sonGrup('ben') || '').includes('@kinkin-01'), null, { timeout: 30000 });
  cOnce = await p.evaluate(() => UcAvci._test.sonGrup('ben'));
  await p.evaluate(() => { game.player.invuln = 0; game.player.hp = 3; damagePlayer('mermi'); });
  await p.waitForFunction(() => !(UcAvci._test.sonGrup('ben') || '@').includes('@'), null, { timeout: 30000 });
  cSonra = await p.evaluate(() => UcAvci._test.sonGrup('ben'));
} catch (e) { cSonra = cSonra || 'zaman aşımı'; }
sina('c) kırılan zırhtan sonra yerel oyuncu zırhsız iskeletle çizilir', () => {
  assert.equal(cOnce, 'kinkin|0|@kinkin-01');
  assert.equal(cSonra, 'kinkin|0|');
});

// d) uzak oyuncu zırhsız
const d = await p.evaluate(() => {
  avciZirhVer('kinkin', 'kinkin-05'); avciZirhGiy('kinkin', 'kinkin-05');
  drawCharacter(game.ctx, 'kinkin', 0, 300, 300, 70, 0, 0, 0, 0, '', false, 0.5, 'uzak-sinama', null, false);
  return UcAvci._test.sonGrup('uzak-sinama');
});
sina('d) uzak oyuncu çiziminde zırh yok', () => assert.equal(d, 'kinkin|0|'));

// e) LRU
const e = await p.evaluate(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 400;
  for (let i = 1; i <= 8; i++) {
    const id = 'kinkin-0' + i;
    avciZirhVer('kinkin', id); avciZirhGiy('kinkin', id);
    drawCharacter(cv.getContext('2d'), 'kinkin', 0, 200, 200, 70, 0, 0, 0, 0, '', false, 0.5, 'ben', null, false);
  }
  return UcAvci._test.zirhRigSay();
});
sina('e) 8 zırh art arda: zırhlı iskelet sayısı ≤ 6', () => assert.ok(e <= 6, String(e)));

// f) gövde zırhı kutusu
const f = await p.evaluate((l) => l.map((ck) => ({ ck, k: UcAvci._test.zirhKutu(ck, ck + '-05') })), AVCI);
sina('f) gövde zırhı m_govde kutusunu her eksende kapsar, en çok %25 büyük (12 avcı)', () => {
  for (const { ck, k } of f) {
    assert.ok(k && k.zirh, ck);
    const [gn, gx] = k.govde, [zn, zx] = k.zirh;
    for (let i = 0; i < 3; i++) {
      assert.ok(zn[i] <= gn[i] + 0.01 && zx[i] >= gx[i] - 0.01, `${ck} eksen ${i}: ${zn[i]}..${zx[i]} / ${gn[i]}..${gx[i]}`);
      assert.ok(zx[i] - zn[i] <= 1.25 * (gx[i] - gn[i]) + 0.01, `${ck} eksen ${i} oran ${((zx[i] - zn[i]) / (gx[i] - gn[i])).toFixed(2)}`);
    }
  }
});

// g) isteğe bağlı görüntüler
const CIKIS = process.env.AZR2_CIKIS;
let yazilan = 0;
if (CIKIS) {
  fs.mkdirSync(CIKIS, { recursive: true });
  for (const ck of AVCI) for (const [ad, dir] of [['on', 0], ['sag', 4], ['arka', 8], ['sol', 12]]) {
    const png = await p.evaluate(([c, dr]) => UcAvci._test.pozResmi(c, 0, '@' + c + '-09', dr, 'idle', 0, false, 320).png, [ck, dir]);
    fs.writeFileSync(path.join(CIKIS, `azr2-${ck}-09-${ad}.png`), Buffer.from(png.split(',')[1], 'base64'));
    yazilan++;
  }
}
sina(`g) görüntüler (${CIKIS ? yazilan + ' PNG' : 'AZR2_CIKIS yok, atlandı'})`, () => { if (CIKIS) assert.equal(yazilan, AVCI.length * 4); });

sina('h) uc-avci-zirh.js kodunda Math.random yok', () => {
  assert.ok(!fs.readFileSync(path.join(WWW, 'uc-avci-zirh.js'), 'utf8').includes('Math.random'));
});
sina('i) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));

await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
console.log(basarisiz ? `AZR2: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `AZR2: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
