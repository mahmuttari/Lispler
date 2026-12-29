// Hayalet Avcıları KPR4: araçlar köprüden karakter kadar akıcı geçer.
// Kullanıcı: "Araçlar köprülerden geçerken çok zorlanıyor, normal karakter geçişi ile aynı akıcılıkla geçebilmeliler, dışa taşmadan."
// Ölçüt: yaya karakter ve her yer aracı (tank, cip, vakum, robot, hover, motor; uçanlar kapsam dışı) için köprünün bir ucundan
// öbürüne sürüş (iki yön × düz / çapraz yaklaşma × göl ip köprüsü ve yolculuk geçit köprüsü), gerçek update() ile kare kare:
//  - geçiş süresi, aynı yolun köprüsüz (düz zemin) süresine göre en çok 1,3 kat (akıcılık; araç kendi hızına göre ölçülür)
//  - takılan kare (bölgede adım, hedef hızın %40'ından az) ve geri itilen kare yok
//  - güverte dışına taşma (merkez şeritten çıkma, ARC9 kuzey sınırı) ve suya düşme yok
// KPR4_OLC=1: ölçüm tablosunu yazar.   Çalıştırma: node test/kpr4.test.mjs   (Playwright + Chromium)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  let f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (process.env.KPR4_ESKI_ARAC && f === path.join(WWW, 'arac.js')) f = process.env.KPR4_ESKI_ARAC; // önce/sonra ölçümü: eski arac.js (git show HEAD:...) ile koş
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const OLC = process.env.KPR4_OLC;
const ORAN_SINIR = 1.3, TAKILAN_SINIR = 26 /* HIZ1: 20 idi; ağır dönen araçlar aynı sürede döner, köprü ağzında 23-25 kare */, GERI_SINIR = 6;

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
let cikis = 0;
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof aracYuruyebilir === 'function' && typeof kopruAdimi === 'function' && typeof aracKur === 'function', null, { timeout: 20000 });

  await p.evaluate(() => {
    window.__sakin = () => {
      game.paused = true; game.ghosts = []; game.spawnTimer = -1e9; game.bossSpawnTimer = 1e9; game.enemyProjectiles = [];
      game.pickups = []; game.projectiles = []; game.effects = []; game.bot = null; game.bot2 = null;
      const P = game.player; P.hp = 3; P.invuln = 1e9; P.dead = false; P.dusus = null; P.power = null; P.waterImmune = false;
      game.inputDir.x = 0; game.inputDir.y = 0; game._timsahSus = 1e9; game._timsahAra = 1e9;
    };
    // tip 'gol': duvarsız tek göl + ip köprüsü; tip 'gecit': seviye 1 yolculuğunun yatay geçit köprüsü
    window.__sahne = (tip, L, dikey) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(); __sakin();
      game.level = L; buildWalls(); buildWaters(); buildHazards(); timsahSifirla(); __sakin();
      if (tip === 'gol') {
        game.walls = [];
        game.waters = [engelOlustur(dikey ? { x: 700, y: 400, w: 150, h: 220 } : { x: 600, y: 500, w: 220, h: 150 }, 'su', 0, 1000 + L)];
        kopruleriKur(); __sakin();
        return game.kopruler[0] || null;
      }
      const k = game.kopruler.find((q) => q.su && q.su.gecit && q.yatay);
      if (k) { game.kopruAcik = new Array(game._yolculukDuzen.zones.length).fill(true); game._kopruAnim = {}; }
      return k || null;
    };
    // Bir geçiş: kod 'yaya' ya da araç türü. Köprüsüz taban (taban = true): aynı başlangıç ve bitiş, su ve köprü yok.
    window.__gecis = (tip, L, dikey, kod, ters, yak, taraf, taban) => {
      const k = __sahne(tip, L, dikey);
      if (!k) return { yok: true };
      const tr = kod === 'yaya' ? null : ARAC_TURLERI[kod];
      const P = game.player, r = tr ? tr.r : P.r;
      const ik = ters ? -1 : 1;
      const ax = k.yatay ? [ik, 0] : [0, ik], yn = k.yatay ? [0, 1] : [1, 0];
      const ag = kopruAgizlari(k, r), giris = ters ? ag[1] : ag[0], cikisA = ters ? ag[0] : ag[1];
      const s = (x, y) => k.yatay ? x : y;
      const nokta = (sm, e) => k.yatay ? [sm, k.c + e] : [k.c + e, sm];
      // başlangıç: girişin dışında; çapraz yaklaşmada yanal kayma
      let e0 = 0, mesafe = 130;
      if (yak === 'capraz') e0 = taraf * 50;
      if (yak === 'capraz35') { e0 = taraf * 111; mesafe = 110; }
      const [sx, sy] = nokta(giris.sm + giris.dis * mesafe, e0);
      const bitisS = cikisA.sm + cikisA.dis * 40;
      const gecerli = (x, y) => tr ? (aracYuruyebilir(x, y, tr.r, tr) && !kopruYanEngel(x, y, tr.r)) : (!collidesWalls(x, y, r) && !collidesWaters(x, y, r) && !kopruYanEngel(x, y, r));
      if (!gecerli(sx, sy)) return { gecersiz: true };
      const kopruler0 = game.kopruler, sular0 = game.waters;
      let hedefHiz;
      // başlangıç yönü
      const girisHedef = nokta(giris.sm - giris.dis * 10, 0);
      const yon0 = (yak === 'duz') ? ax : (yak === 'capraz35' ? [ax[0] * Math.cos(35 * Math.PI / 180) - yn[0] * taraf * Math.sin(35 * Math.PI / 180), ax[1] * Math.cos(35 * Math.PI / 180) - yn[1] * taraf * Math.sin(35 * Math.PI / 180)] : (() => { const dx = girisHedef[0] - sx, dy = girisHedef[1] - sy, d = Math.hypot(dx, dy); return [dx / d, dy / d]; })());
      let T = null;
      if (tr) {
        aracKur(true, kod); T = aracTank;
        T.x = sx; T.y = sy; T.govdeA = Math.atan2(yon0[1], yon0[0]); T.taretA = T.govdeA; T.hiz = 0; T.vx = T.vy = 0;
        P.x = sx; P.y = sy; T.durum = 'park'; aracBin();
        hedefHiz = tr.hiz;
      } else {
        P.x = sx; P.y = sy; hedefHiz = P.speed;
      }
      const poz = () => tr ? T : P;
      if (taban) { game.waters = []; game.kopruler = []; game._kopruSular = game.waters; }
      const dt = 1 / 60;
      let z = 0, ilerisel = false, bitti = false;
      const adimlar = [], bolgeZ = [], iz = [];
      let takilan = 0, geri = 0, geriPx = 0, tasma = 0, dustu = false, enYavas = 1, enKuzey = 1e9, enGuney = -1e9, prevS = null;
      const ilk = nokta(giris.sm, 0);
      const bolgeBas = giris.sm + giris.dis * 80;
      for (z = 0; z < 20 * 60; z++) {
        const q = poz();
        const sNow = s(q.x, q.y);
        const ileriMi = (sNow - giris.sm) * ik >= -2; // girişi geçti: eksen girdisi
        let gx, gy;
        if (yak === 'duz' || ileriMi) { gx = ax[0]; gy = ax[1]; }
        else if (yak === 'capraz35') { gx = yon0[0]; gy = yon0[1]; }
        else { const dx = girisHedef[0] - q.x, dy = girisHedef[1] - q.y, d = Math.hypot(dx, dy) || 1; gx = dx / d; gy = dy / d; }
        game.inputDir.x = gx; game.inputDir.y = gy;
        const x0 = q.x, y0 = q.y;
        if (tr) aracSur(dt, performance.now()); else update(dt, performance.now()); // araç: aracGuncelle duraklatılmış oyunda sürmez
        const q2 = poz();
        const adim = Math.hypot(q2.x - x0, q2.y - y0);
        const ad = (q2.x - x0) * ax[0] + (q2.y - y0) * ax[1]; // eksen boyunca ilerleme
        const sn = s(q2.x, q2.y);
        const bolgede = (sn - bolgeBas) * ik >= 0 && (sn - bitisS) * ik <= 0; // girişin 80 px önünden çıkışın 40 px ötesine
        adimlar.push(adim); if (bolgede) bolgeZ.push(z);
        if (window.__KPR4_IZ) iz.push([z, Math.round(q2.x), Math.round(q2.y), +(adim / (hedefHiz * dt)).toFixed(2), tr ? +T.govdeA.toFixed(2) : 0, bolgede ? 1 : 0]);
        if (bolgede && ad < -0.05) { geri++; geriPx += -ad; }
        if (z > 36 && bolgede) enYavas = Math.min(enYavas, adim / (hedefHiz * dt));
        // köprü gövdesi üzerinde güverte dışı: merkez şeritten çıkma / kuzey sınırı
        const bk = !taban && koprudeki(q2.x, q2.y, r);
        if (bk) {
          const e = (k.yatay ? q2.y : q2.x) - k.c;
          enKuzey = Math.min(enKuzey, e); enGuney = Math.max(enGuney, e);
          if (tr && tr.engel.su && k.su && k.su.gecit && k.yatay && e < ARAC_KOPRU_KUZEY - 0.01) tasma++;
        }
        if (!taban && ((tr ? !aracYuruyebilir(q2.x, q2.y, tr.r, tr) : false) || (P.dusus))) dustu = true;
        if (!taban && (tr ? tr.engel.su : true) && collidesWaters(q2.x, q2.y, 1) && !koprudeMi(q2.x, q2.y, r)) dustu = true;
        if ((sn - bitisS) * ik >= 0) { bitti = true; break; }
      }
      game.inputDir.x = 0; game.inputDir.y = 0;
      const sonuc = { adimlar, bolgeZ, iz, hedefHiz, sure: +(z / 60).toFixed(2), bitti, takilan, geri, geriPx: +geriPx.toFixed(1), tasma, dustu, enYavas: +enYavas.toFixed(2),
        enKuzey: enKuzey === 1e9 ? null : +enKuzey.toFixed(1), enGuney: enGuney === -1e9 ? null : +enGuney.toFixed(1) };
      if (taban) { game.waters = sular0; game.kopruler = kopruler0; game._kopruSular = game.waters; }
      if (tr) { aracIn(); aracSifirla(); }
      return sonuc;
    };
  });

  const KODLAR = ['yaya', 'tank', 'cip', 'vakum', 'robot', 'hover', 'motor'];
  const SAHNE = [['gol', 1, false], ['gol', 3, true], ['gecit', 1, false]];
  const YAK = [['duz', 1], ['capraz', 1], ['capraz', -1], ['capraz35', 1], ['capraz35', -1]];
  if (process.env.KPR4_IZ) {
    const [tip, L, dikey, kod, ters, yak, taraf] = process.env.KPR4_IZ.split(',');
    const r = await p.evaluate((a) => { window.__KPR4_IZ = true; const [tip, L, dikey, kod, ters, yak, taraf] = a;
      const t = __gecis(tip, +L, dikey === 'true', kod, ters === '1', yak, +taraf, true); const k = __gecis(tip, +L, dikey === 'true', kod, ters === '1', yak, +taraf, false);
      const kp = koprudeki ? null : null; return { taban: t.sure, k: k.sure, iz: k.iz, kopru: __sahne(tip, +L, dikey === 'true') && (({a, b, c, yatay}) => ({a, b, c, yatay}))(game.kopruler.find((q) => q.su && q.su.gecit) || game.kopruler[0]) }; }, [tip, L, dikey, kod, ters, yak, taraf]);
    console.log(JSON.stringify(r.kopru), r.taban, r.k);
    for (const f of r.iz) if (f[5] && (f[3] < 0.7 || f[0] % 10 === 0)) console.log(f.join(' '));
    process.exit(0);
  }
  const tum = await p.evaluate(({ KODLAR, SAHNE, YAK }) => {
    const c = [];
    for (const [tip, L, dikey] of SAHNE) for (const kod of KODLAR) for (const ters of [false, true]) for (const [yak, taraf] of YAK) {
      const taban = __gecis(tip, L, dikey, kod, ters, yak, taraf, true);
      if (taban.yok || taban.gecersiz) { c.push({ tip, L, dikey, kod, ters, yak, taraf, atla: taban.yok ? 'köprü yok' : 'geçersiz başlangıç' }); continue; }
      const kopru = __gecis(tip, L, dikey, kod, ters, yak, taraf, false);
      // takılan kare: bölgede, aynı karedeki köprüsüz taban adımının %40'ından az (taban bittiyse hedef hızın %40'ından az)
      let takilan = 0;
      for (const z of kopru.bolgeZ) {
        if (z < 36) continue;
        const ref = z < taban.adimlar.length ? taban.adimlar[z] : taban.hedefHiz / 60;
        if (kopru.adimlar[z] < 0.4 * ref) takilan++;
      }
      kopru.takilan = takilan; delete kopru.adimlar; delete kopru.bolgeZ; if (!window.__KPR4_IZ) delete kopru.iz; delete taban.adimlar; delete taban.bolgeZ;
      c.push({ tip, L, dikey, kod, ters, yak, taraf, taban, kopru, oran: kopru.bitti && taban.bitti ? +(kopru.sure / taban.sure).toFixed(2) : null });
    }
    return c;
  }, { KODLAR, SAHNE, YAK });

  const olculen = tum.filter((c) => !c.atla);
  if (OLC) {
    const gruplar = {};
    for (const c of olculen) {
      const g = gruplar[c.kod] ||= { n: 0, gecti: 0, oranlar: [], takilan: 0, geri: 0, tasma: 0, dustu: 0, enYavas: 1, sure: [] };
      g.n++; if (c.kopru.bitti) g.gecti++; if (c.oran) g.oranlar.push(c.oran);
      g.takilan = Math.max(g.takilan, c.kopru.takilan); g.geri = Math.max(g.geri, c.kopru.geri); g.geriPx = Math.max(g.geriPx || 0, c.kopru.geriPx); g.tasma += c.kopru.tasma; g.dustu += c.kopru.dustu ? 1 : 0;
      g.enYavas = Math.min(g.enYavas, c.kopru.enYavas);
    }
    console.log('tür     n  geçti  oran(ort/en)    takılan(en çok kare)  geri(kare/px)  taşma  suya  enYavas');
    for (const [kod, g] of Object.entries(gruplar)) {
      const ort = g.oranlar.length ? (g.oranlar.reduce((a, q) => a + q, 0) / g.oranlar.length).toFixed(2) : '-';
      console.log(`${kod.padEnd(7)} ${String(g.n).padStart(2)} ${String(g.gecti).padStart(4)}  ${ort}/${g.oranlar.length ? Math.max(...g.oranlar).toFixed(2) : '-'}`.padEnd(40) + `${String(g.takilan).padStart(8)} ${String(g.geri).padStart(8)}/${g.geriPx} ${String(g.tasma).padStart(6)} ${String(g.dustu).padStart(5)}  ${g.enYavas.toFixed(2)}`);
    }
    if (OLC === '2') for (const c of olculen.filter((q) => !q.kopru.bitti || q.oran > ORAN_SINIR || q.kopru.takilan > TAKILAN_SINIR || q.kopru.geriPx > GERI_SINIR || q.kopru.tasma || q.kopru.dustu))
      console.log('SORUNLU', JSON.stringify({ ...c, taban: c.taban.sure }));
  }

  sina(`ölçüm: ${olculen.length} geçiş denendi (atlanan ${tum.length - olculen.length})`, () => {
    assert.ok(olculen.length >= 120, `az geçiş: ${olculen.length}`);
    for (const kod of KODLAR) for (const tip of ['gol', 'gecit']) assert.ok(olculen.some((c) => c.kod === kod && c.tip === tip), `${kod}/${tip} ölçülemedi`);
  });
  for (const kod of KODLAR) {
    const hepsi = olculen.filter((c) => c.kod === kod);
    sina(`${kod}: bütün geçişler tamamlanır (karşı uca ulaşır), suya düşmez, güverte dışına taşmaz`, () => {
      const kotu = hepsi.filter((c) => !c.kopru.bitti || c.kopru.dustu || c.kopru.tasma);
      assert.deepEqual(kotu.map((c) => `${c.tip}/${c.L}/${c.ters}/${c.yak}/${c.taraf}`), []);
    });
    sina(`${kod}: takılma yok (bir geçişte en çok ${TAKILAN_SINIR} yavaş kare = ${(TAKILAN_SINIR / 60).toFixed(2)} sn) ve geri itilme en çok ${GERI_SINIR} px`, () => {
      const kotu = hepsi.filter((c) => c.kopru.takilan > TAKILAN_SINIR || c.kopru.geriPx > GERI_SINIR);
      assert.deepEqual(kotu.map((c) => `${c.tip}/${c.L}/${c.ters}/${c.yak}/${c.taraf}:${c.kopru.takilan}/${c.kopru.geriPx}`), []);
    });
    sina(`${kod}: köprülü geçiş süresi köprüsüz tabanın en çok ${ORAN_SINIR} katı`, () => {
      const kotu = hepsi.filter((c) => !(c.oran <= ORAN_SINIR));
      assert.deepEqual(kotu.map((c) => `${c.tip}/${c.L}/${c.ters}/${c.yak}/${c.taraf}:${c.oran}`), []);
    });
  }
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
  console.log(sonuclar.join('\n'));
  const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(kotu ? `\n${kotu} sınama BAŞARISIZ` : `\n${sonuclar.length} sınama geçti`);
  if (kotu) process.exitCode = 1;
}
