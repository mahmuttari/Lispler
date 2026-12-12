// Hayalet Avcıları: ODA1 — çevrimiçinde eski ve yeni sürüm aynı odada oynayamaz.
// Yeni oda yj 4 ve kurucu sv 5 ile kurulur (SUR-UYUM; önce BAY1 yj 3 / sv 4); yeni istemci yj < 4 odaya (katıl, kodla katıl, yeniden bağlan) yazmadan döner ve
// "eski sürüm" bildirimi gösterir; oda listesinde eski odalar işaretlenir; kural yj >= 3 odada sv >= 4 ister.
// Çalıştırma: node test/oda1.test.mjs   (Playwright + Chromium; ağ, Firebase ve emülatör gerekmez)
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
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('ui-can-cubugu'), null, { timeout: 20000 });

  // Ortak kurulum: sahte rtdb (yazımları kaydeder, sahte depodan okur), sahte kimlik/bildirim/lobi. `online`, `save`, `rtdb`
  // üst düzey const/let olduğundan window üzerinden değil, doğrudan adıyla değiştirilir.
  const ESKI = 'Bu oda eski sürümde. Arkadaşın oyunu güncellesin.';
  async function kur(odalar = {}, hataKipi = false) {
    await p.evaluate(({ odalar, hataKipi }) => {
      window.__yaz = []; window.__bildirimler = []; window.__lobi = null; window.__odalar = odalar;
      Object.assign(online, { uid: 'ben_uid_123', roomId: null, cachedRoom: null, lastError: null, ayriliyor: false, selectedKip: 'normal', isHost: false });
      save.playerName = 'Deniz';
      rtdb.put = async (yol, govde) => {
        window.__yaz.push({ islem: 'put', yol, govde });
        if (hataKipi) { online.lastError = 'PERMISSION_DENIED: permission_denied'; return null; }
        window.__odalar[yol] = govde; return govde;
      };
      rtdb.patch = async (yol, govde) => { window.__yaz.push({ islem: 'patch', yol, govde }); return govde; };
      rtdb.get = async (yol) => window.__odalar[yol] || null;
      window.onlineKimlik = async () => 'ben_uid_123';
      window.sunucuSaatiniDinle = () => {};
      window.enterLobby = (room) => { window.__lobi = room; };
      window.showToast = (m) => { window.__bildirimler.push(m); };
      _tazeleZamani = -1e9;
    }, { odalar, hataKipi });
  }
  const oku = () => p.evaluate(() => ({ yaz: window.__yaz, lobi: window.__lobi, bildirimler: window.__bildirimler }));
  const oda = (yj, ek = {}) => Object.assign({ hostUid: 'baska', name: 'Oda', hostName: 'Ali', status: 'lobby', maxPlayers: 6, createdAt: 1, players: { baska: { name: 'Ali' } } }, yj === undefined ? {} : { yj }, ek);

  await sina('ODA1 (a) kurulan odada yj 4, kurucu kaydında sv 5', async () => {
    await kur();
    const res = await p.evaluate(async () => {
      let inp = document.getElementById('room-name-input');
      if (!inp) { inp = document.createElement('input'); inp.id = 'room-name-input'; document.body.appendChild(inp); }
      inp.value = 'Deneme';
      await submitCreateRoom();
      return { yaz: window.__yaz, lobi: window.__lobi };
    });
    const koyulan = res.yaz.filter((x) => x.islem === 'put' && x.yol.startsWith('rooms/'));
    assert.equal(koyulan.length, 1, 'tek oda yazımı olmalı');
    assert.equal(koyulan[0].govde.yj, 4);
    assert.equal(koyulan[0].govde.players['ben_uid_123'].sv, 5);
    assert.ok(res.lobi, 'enterLobby çağrılmamış');
  });

  await sina('ODA1 (a2) kural yj/sv reddederse yj\'siz oda kurulmaz, bildirim gösterilir', async () => {
    await kur({}, true);
    await p.evaluate(async () => {
      const inp = document.getElementById('room-name-input'); inp.value = 'Deneme2';
      await submitCreateRoom();
    });
    const res = await oku();
    assert.equal(res.lobi, null, 'enterLobby çağrılmamalı');
    assert.ok(res.bildirimler.includes('⚠ Çevrimiçi yolculuk için güncelleme bekleniyor'), 'bildirim yok: ' + res.bildirimler.join('|'));
    const koyulan = res.yaz.filter((x) => x.islem === 'put' && x.yol.startsWith('rooms/'));
    assert.ok(koyulan.length > 0);
    for (const k of koyulan) assert.equal(k.govde.yj, 4, 'yj\'siz oda denenmemeli');
  });

  for (const [ad, yj] of [['yj 1', 1], ['yj 2 (BAY1 öncesi)', 2], ['yj 3 (SUR-UYUM öncesi)', 3], ['yj yok', undefined]]) {
    await sina(`ODA1 (b) joinRoom ${ad} odaya yazmaz, bildirim gösterir`, async () => {
      await kur({ 'rooms/ABCDEF': oda(yj) });
      await p.evaluate(() => joinRoom('ABCDEF'));
      const res = await oku();
      assert.equal(res.yaz.length, 0, 'yazım yapılmamalı');
      assert.equal(res.lobi, null);
      assert.equal(res.bildirimler[res.bildirimler.length - 1], ESKI);
    });
  }

  await sina('ODA1 (b2) kodlaKatil de aynı denetimi yapar', async () => {
    await kur({ 'rooms/ABCDEF': oda(1) });
    await p.evaluate(async () => {
      let inp = document.getElementById('room-code-input');
      if (!inp) { inp = document.createElement('input'); inp.id = 'room-code-input'; document.body.appendChild(inp); }
      inp.value = 'ABCDEF';
      kodlaKatil();
      await new Promise((r) => setTimeout(r, 100));
    });
    const res = await oku();
    assert.equal(res.yaz.length, 0);
    assert.equal(res.bildirimler[res.bildirimler.length - 1], ESKI);
  });

  await sina('ODA1 (c) joinRoom yj 4 odada sv 5 yazılır', async () => {
    await kur({ 'rooms/ABCDEF': oda(4) });
    await p.evaluate(() => joinRoom('ABCDEF'));
    const res = await oku();
    const put = res.yaz.find((x) => x.islem === 'put' && x.yol === 'rooms/ABCDEF/players/ben_uid_123');
    assert.ok(put, 'oyuncu kaydı yazılmamış');
    assert.equal(put.govde.sv, 5);
    assert.ok(res.lobi, 'enterLobby çağrılmamış');
    assert.equal(res.bildirimler.length, 0);
  });

  await sina('ODA1 (d) yeniden bağlanma (kaydimiTazele) yj 1 odaya yazmaz, yj 4 odaya sv 5 yazar', async () => {
    await kur();
    await p.evaluate(() => { online.roomId = 'ABCDEF'; online.cachedRoom = { players: { baska: {} }, status: 'lobby', yj: 1 }; kaydimiTazele(true); });
    let res = await oku();
    assert.equal(res.yaz.length, 0, 'yj 1 odaya yazılmamalı');
    assert.equal(res.bildirimler[res.bildirimler.length - 1], ESKI);
    await p.evaluate(() => { online.cachedRoom.yj = 4; _tazeleZamani = -1e9; kaydimiTazele(true); });
    res = await oku();
    const yama = res.yaz.find((x) => x.islem === 'patch' && x.yol === 'rooms/ABCDEF/players/ben_uid_123');
    assert.ok(yama, 'yj 4 odaya kayıt yazılmamış');
    assert.equal(yama.govde.sv, 5);
  });

  await sina('ODA1 (g) oda listesinde eski sürüm işaretlenir, tıklanınca bildirim; yeni oda katılır', async () => {
    await kur();
    const sonuc = await p.evaluate(() => {
      if (!document.getElementById('room-list')) { const l = document.createElement('div'); l.id = 'room-list'; document.body.appendChild(l); }
      const simdi = sunucuSimdi();
      const d = (yj, ad) => Object.assign({ name: ad, hostName: 'Ali', status: 'lobby', maxPlayers: 6, createdAt: yj || 0, lastSeen: simdi, players: { u1: { name: 'Ali' } } }, yj === undefined ? {} : { yj });
      renderRoomList({ AAAAAA: d(1, 'Eski'), BBBBBB: d(undefined, 'Çok eski'), CCCCCC: d(4, 'Yeni'), DDDDDD: d(3, 'Önceki') });
      const kartlar = [...document.querySelectorAll('#room-list .room-card')].map((k) => ({ ad: k.querySelector('.room-name').textContent, eski: k.classList.contains('eski'), dugme: k.querySelector('button').textContent.trim() }));
      const eskiDugme = [...document.querySelectorAll('#room-list .room-card')].find((k) => k.classList.contains('eski')).querySelector('button');
      eskiDugme.click();
      return { kartlar, yaz: window.__yaz.length };
    });
    assert.equal(sonuc.kartlar.length, 4);
    const yeni = sonuc.kartlar.find((k) => k.ad === 'Yeni');
    assert.equal(yeni.eski, false);
    assert.equal(sonuc.kartlar.filter((k) => k.eski).length, 3);
    assert.ok(sonuc.kartlar.filter((k) => k.eski).every((k) => k.dugme === 'ESKİ SÜRÜM'));
    assert.equal(sonuc.yaz, 0, 'tıklama yazım yapmamalı');
    const res = await oku();
    assert.equal(res.bildirimler[res.bildirimler.length - 1], ESKI);
  });

  // (e) kural tablosu (Node tarafında)
  await sina('ODA1 (e) firebase rules validate', async () => {
    const rulesPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'firebase', 'database.rules.json');
    const kurallar = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
    const ifade = kurallar.rules.rooms.$roomId.players.$uid['.validate'];

    String.prototype.matches = function (r) { return r.test(this); };

    const fn = new Function('data', 'newData', '$uid', 'return (' + ifade + ')');

    const makeData = (varMi, yj) => ({
      exists: () => varMi,
      parent: () => ({ parent: () => ({ child: (k) => ({ exists: () => yj !== undefined, val: () => yj }) }) })
    });
    const makeNewData = (sv) => ({
      child: (k) => ({ isNumber: () => typeof sv === 'number', val: () => sv })
    });

    const uid = 'Kz8mN3bV6cX1zL4kJ7hG2fD5sA9q';

    assert.equal(fn(makeData(false, undefined), makeNewData(undefined), uid), true, '(false, undefined, undefined)');
    assert.equal(fn(makeData(false, 1), makeNewData(2), uid), true, '(false, 1, 2)');
    assert.equal(fn(makeData(false, 2), makeNewData(2), uid), false, '(false, 2, 2)');
    assert.equal(fn(makeData(false, 2), makeNewData(3), uid), true, '(false, 2, 3)');
    assert.equal(fn(makeData(true, 2), makeNewData(undefined), uid), true, '(true, 2, undefined) -> var olan kayıt');
    assert.equal(fn(makeData(false, 3), makeNewData(3), uid), false, '(false, 3, 3) BAY1: 3.29.0 istemcisi yeni odaya giremez');
    assert.equal(fn(makeData(false, 3), makeNewData(4), uid), true, '(false, 3, 4)');
    assert.equal(fn(makeData(false, 2), makeNewData(4), uid), true, '(false, 2, 4) kural izin verir, istemci odaEskiMi ile girmez');
    assert.equal(fn(makeData(false, 1), makeNewData(undefined), uid), false, '(false, 1, undefined)');
    assert.equal(fn(makeData(false, 2), makeNewData('3'), uid), false, '(false, 2, "3")');
    assert.equal(fn(makeData(false, 2), makeNewData(undefined), uid), false, '(false, 2, undefined)');
    assert.equal(fn(makeData(false, 1), makeNewData(3), uid), true, '(false, 1, 3)');
    assert.equal(fn(makeData(false, undefined), makeNewData(undefined), 'ab'), false, 'uid uzunluk 2');
  });

  // (f) sayfa hatası yok
  await sina('ODA1 (f) sayfa hatası yok', () => {
    assert.equal(hatalar.length, 0, 'Sayfa hataları: ' + hatalar.join(' | '));
  });

} finally {
  for (const s of sonuclar) console.log(s);
  const gecen = sonuclar.filter(s => s.startsWith('✓')).length;
  const toplam = sonuclar.length;
  console.log(`ODA1: ${gecen}/${toplam} geçti`);
  await b.close();
  sunucu.close();
  if (sonuclar.some(s => s.startsWith('✗'))) process.exit(1);
}
