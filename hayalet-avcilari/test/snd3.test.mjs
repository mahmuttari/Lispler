// Hayalet Avcıları: SND3 — çeşitli sandıklar, saçılan çoklu ganimet, nadirlik, boss sandıkları (SND3-SARTNAME §8 test tablosu).
// Dört sandık türü (küçük, orta, büyük, mücevherli) tuzdan seçilir; sandık 1-3 ganimet verir, her ganimet ayrı pikap olarak yay
// çizip iniş noktasına düşer; eşya ve silah alt tabloları mağaza fiyatından (fiyat^−0,6); binde bir kalıcı ✨ kostüm; boss ölünce
// arenaya 3 sandık düşer, kendiliğinden açılır ve bölüm 1,8 sn'lik "ganimet anı"ndan sonra biter. Çevrimiçi: sd bit 3-5.
// Çalıştırma: node test/snd3.test.mjs   (Playwright + Chromium; ağ ve Firebase gerekmez)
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
const yakin = (deger, beklenen, pay, ad) => assert.ok(Math.abs(deger - beklenen) <= pay, `${ad}: ${deger.toFixed(3)} (beklenen ${beklenen} ± ${pay})`);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof gorsel === 'function' && !!gorsel('ui-can-cubugu') && typeof sandikGanimet === 'function', null, { timeout: 20000 });
  // Temiz tek kişilik oyun, döngü durdurulmuş (update/sandikGuncelle elle çağrılır)
  const temiz = `startGame(); _donguNo++; game.ghosts = []; game.spawnTimer = 1e9; game.player.invuln = 1e9;`;
  // Sayfa yardımcıları: tuz arama (sandık i orta türde, tek ganimetli ve ganimeti istenen türde) ve boss öldürme
  const yardimci = `
    var tuzBul = (i, tur, cesit, adet) => { const s = game.sandiklar.find((q) => q.i === i), u = yolculukUlkeKodu();
      for (let t = 1; t <= 60000; t++) { const z = String(t);
        if (sandikTuru(i, z, game.level, u, s.bolge) !== (cesit || 'orta')) continue;
        if (sandikGanimetSayisi(i, z, game.level, u, s.bolge) !== (adet || 1)) continue;
        if (!tur || sandikGanimet(i, z, game.level, u, s.bolge, 0).tur === tur) return t; }
      return null; };
    var bossOldur = (x, y) => { const ar = game._yolculukDuzen.arena;
      const g = { id: 9001, isBoss: true, x: x === undefined ? ar.x0 + 450 : x, y: y === undefined ? YOLCULUK_AYAR.worldH / 2 : y, size: 90, r: 45, hp: 0, maxHp: 50, uzakVurdu: true };
      game.ghosts.push(g); killGhost(g, game.ghosts.indexOf(g)); return g; };
    var bossSandiklar = () => game.sandiklar.filter((s) => s.boss);
  `;

  // (1) Tür dağılımı
  await sina('SND3 (1) tür tuzdan: yol 55 / 30 / 13 / 2, boss orta 0 / 0 / 80 / 20, boss yan 50 / 40 / 10 / 0 (± 1,5 puan); aynı tuz → aynı tür', async () => {
    const r = await p.evaluate(() => {
      const N = 20000, say = { 0: {}, 3: {}, 4: {}, 5: {} };
      for (const i of [0, 3, 4, 5]) for (let t = 0; t < N; t++) { const k = sandikTuru(i, String(t), 3, '-', i < 3 ? 2 : 7); say[i][k] = (say[i][k] || 0) + 1; }
      const a = sandikTuru(1, 'ABC234', 4, 'TR', 5), b = sandikTuru(1, 'ABC234', 4, 'TR', 5);
      const orj = Math.random; Math.random = () => 0.999;
      const c = sandikTuru(1, 'ABC234', 4, 'TR', 5); Math.random = orj;
      // İlk çıktılar sabit (bir düzenleme bütün paylaşılan tohumları kaydırmasın): L1, klasik harita, bölge 1, tuz 1-12
      const ilk = Array.from({ length: 12 }, (_, t) => sandikTuru(0, String(t + 1), 1, '-', 1));
      return { N, say, a, b, c, ilk, sira: SANDIK.turSira, boy: SANDIK.turSira.map((k) => SANDIK.turler[k].boy), ev: sandikTuru(2, '5', 1, '-', 3) };
    });
    assert.deepEqual(r.sira, ['kucuk', 'orta', 'buyuk', 'mucevher']);
    assert.deepEqual(r.boy, [40, 52, 66, 78]);
    const bek = { 0: [55, 30, 13, 2], 3: [0, 0, 80, 20], 4: [50, 40, 10, 0], 5: [50, 40, 10, 0] };
    for (const i of [0, 3, 4, 5]) r.sira.forEach((k, q) => {
      const y = ((r.say[i][k] || 0) / r.N) * 100;
      yakin(y, bek[i][q], 1.5, `sıra ${i} ${k}`);
      if (bek[i][q] === 0) assert.equal(r.say[i][k] || 0, 0, `sıra ${i}: ${k} hiç çıkmamalı`);
    });
    assert.equal(r.a, r.b); assert.equal(r.a, r.c, 'Math.random türü değiştirdi');
    assert.ok(r.ilk.every((k) => r.sira.includes(k)), r.ilk.join(','));
    assert.ok(new Set(r.ilk).size >= 2, `ilk 12 tuzun hepsi aynı tür: ${r.ilk.join(',')}`);
    assert.equal(r.ev, 'ev', 'ev (sıra 2) sandık türü almaz');
  });

  // (2) Çoklu ganimet oranları
  await sina('SND3 (2) ganimet sayısı türe göre (± 1,5 puan); yol sandığında toplam 78,5 / 18,2 / 3,3; küçükte 3, mücevherlide 1 hiç yok; ev hep 1', async () => {
    const r = await p.evaluate(() => {
      const N = 30000, tur = {}, yol = [0, 0, 0];
      for (const i of [0, 3, 4]) for (let t = 0; t < N; t++) {
        const z = String(t), bolge = i < 3 ? 2 : 7, k = sandikTuru(i, z, 3, '-', bolge), n = sandikGanimetSayisi(i, z, 3, '-', bolge);
        (tur[k] = tur[k] || [0, 0, 0, 0])[n - 1]++; tur[k][3]++;
        if (i === 0) yol[n - 1]++;
      }
      let ev = 0; for (let t = 0; t < 500; t++) if (sandikGanimetSayisi(2, String(t), 3, '-', 3) !== 1) ev++;
      return { N, tur, yol, ev, tablo: Object.fromEntries(SANDIK.turSira.map((k) => [k, SANDIK.turler[k].sayi])) };
    });
    const bek = { kucuk: [90, 10, 0], orta: [75, 22, 3], buyuk: [50, 38, 12], mucevher: [0, 60, 40] };
    for (const k of Object.keys(bek)) {
      assert.deepEqual(r.tablo[k].map((o) => Math.round(o * 100)), bek[k], `${k} tablosu`);
      assert.ok(r.tur[k][3] >= 3000, `${k}: örnek ${r.tur[k][3]}`);
      for (let n = 0; n < 3; n++) yakin((r.tur[k][n] / r.tur[k][3]) * 100, bek[k][n], 1.5, `${k} ${n + 1} ganimet`);
    }
    assert.equal(r.tur.kucuk[2], 0, 'küçük sandıkta 3 ganimet'); assert.equal(r.tur.mucevher[0], 0, 'mücevherlide 1 ganimet');
    [78.5, 18.2, 3.3].forEach((o, n) => yakin((r.yol[n] / r.N) * 100, o, 1.5, `yol ${n + 1} ganimet`));
    assert.equal(r.ev, 0, 'ev birden çok ganimet verdi');
  });

  // (3) Sandık içi sınırlar
  await sina('SND3 (3) bir sandıkta en çok 1 güç ve 1 süreli silah; boss sandığında güç yok; içerik uzunluğu ganimet sayısı', async () => {
    const r = await p.evaluate(() => {
      const sorun = []; let cok = 0, bossGuc = 0, ikiGucHam = 0, ikiSilahHam = 0;
      for (const i of [0, 1, 3, 4, 5]) for (let t = 0; t < 12000; t++) {
        const z = String(t), bolge = i < 3 ? 2 : 7, ic = sandikIcerik(i, z, 3, '-', bolge), n = sandikGanimetSayisi(i, z, 3, '-', bolge);
        if (ic.length !== n) sorun.push(`i${i} t${t}: ${ic.length} ≠ ${n}`);
        if (n > 1) cok++;
        const guc = ic.filter((g) => g.tur === 'guc').length, silah = ic.filter((g) => g.tur === 'silah').length;
        if (guc > 1 || silah > 1) sorun.push(`i${i} t${t}: güç ${guc}, silah ${silah}`);
        if (i >= 3 && guc) bossGuc++;
        const ham = Array.from({ length: n }, (_, j) => sandikGanimet(i, z, 3, '-', bolge, j).tur);
        if (ham.filter((k) => k === 'guc').length > 1) ikiGucHam++;
        if (ham.filter((k) => k === 'silah').length > 1) ikiSilahHam++;
        if (ic[0].tur !== ham[0] && !(i >= 3 && ham[0] === 'guc')) sorun.push(`i${i} t${t}: ilk ganimet ${ic[0].tur} ≠ ${ham[0]}`);
      }
      return { sorun: sorun.slice(0, 5), cok, bossGuc, ikiGucHam, ikiSilahHam };
    });
    assert.deepEqual(r.sorun, []);
    assert.ok(r.cok > 5000, `çoklu sandık ${r.cok}`);
    assert.ok(r.ikiGucHam > 0 && r.ikiSilahHam > 0, `sınama hiçbir çift güç/silah görmedi (${r.ikiGucHam}, ${r.ikiSilahHam})`);
    assert.equal(r.bossGuc, 0, 'boss sandığından güç yıldızı çıktı');
  });

  // (4) Nadirlik formüle uyar
  await sina('SND3 (4) alt tablolar fiyat^−0,6 / toplam (± 0,001); fiyat düşünce pay artar; efsane payı %3,36; çekiliş başına Gökkuşağı %0,030', async () => {
    const r = await p.evaluate(() => {
      const kayit = [['a', 50], ['b', 200], ['c', 1200], ['d', 150000]];
      const tablo = sandikAgirlikTablosu(kayit);
      const silah = sandikSilahTablosu(), esya = sandikEsyaTablosu();
      const once = silah.find(([k]) => k === 'gokkusagi')[1];
      const eski = GUNS.gokkusagi.cost; GUNS.gokkusagi.cost = eski / 2;
      const sonra = sandikSilahTablosu().find(([k]) => k === 'gokkusagi')[1];
      GUNS.gokkusagi.cost = eski;
      const silahPay = SANDIK.olasilik.find(([k]) => k === 'silah')[1];
      // Deneysel: silah çekilişlerinde anahtar dağılımı
      const say = {}; let top = 0;
      for (let t = 0; t < 200000; t++) { const g = sandikGanimet(0, String(t), 3, '-', 2, 0); if (g.tur === 'silah') { say[g.anahtar] = (say[g.anahtar] || 0) + 1; top++; } }
      return { tablo, silah, esya, once, sonra, silahPay, say, top, us: SANDIK.nadirUs, fiyat: Object.fromEntries(Object.keys(GUNS).map((k) => [k, GUNS[k].cost])),
        esyaFiyat: Object.fromEntries(Object.keys(WEAPONS).map((k) => [k, WEAPONS[k].cost])), eskiTablo: 'silahTablo' in SANDIK };
    });
    assert.equal(r.us, 0.6); assert.equal(r.eskiTablo, false, 'elle yazılmış silahTablo duruyor');
    const formul = (kayit) => { const a = kayit.map(([k, f]) => [k, Math.pow(f, -0.6)]), top = a.reduce((s, [, w]) => s + w, 0); return Object.fromEntries(a.map(([k, w]) => [k, w / top])); };
    const f1 = formul([['a', 50], ['b', 200], ['c', 1200], ['d', 150000]]);
    for (const [k, pay] of r.tablo) yakin(pay, f1[k], 0.001, `ağırlık ${k}`);
    const fs2 = formul(r.silah.map(([k]) => [k, r.fiyat[k]]));
    assert.equal(r.silah.length, 8, 'silah tablosu 8 satır'); assert.equal(r.esya.length, 7, 'eşya tablosu 7 satır');
    for (const [k, pay] of r.silah) yakin(pay, fs2[k], 0.001, `silah ${k}`);
    const fe = formul(r.esya.map(([k]) => [k, r.esyaFiyat[k]]));
    for (const [k, pay] of r.esya) yakin(pay, fe[k], 0.001, `eşya ${k}`);
    yakin(r.silah.reduce((s, [, o]) => s + o, 0), 1, 0.001, 'silah payları toplamı');
    assert.ok(r.sonra > r.once, `fiyat yarıya inince pay artmadı (${r.once} → ${r.sonra})`);
    const pay = Object.fromEntries(r.silah);
    yakin((pay.yildiz + pay.ejder + pay.gokkusagi) * 100, 3.36, 0.1, 'efsane payı %');
    yakin(pay.gokkusagi * r.silahPay * 100, 0.030, 0.01, 'çekiliş başına Gökkuşağı %');
    yakin(pay.baloncuk * 100, 31.5, 0.3, 'Baloncuk payı %'); yakin(Object.fromEntries(r.esya).ilkyrd * 100, 18.5, 0.3, 'İlk Yardım payı %');
    yakin(((r.say.baloncuk || 0) / r.top) * 100, 31.5, 2, 'deneysel Baloncuk %');
    yakin((((r.say.yildiz || 0) + (r.say.ejder || 0) + (r.say.gokkusagi || 0)) / r.top) * 100, 3.36, 1.2, 'deneysel efsane %');
  });

  // (5) Çekiliş tablosu
  await sina('SND3 (5) 50.000 çekiliş: para 41,9 · zırh 3 (AZR1c) · eşya 14 · kalp 12 · elmas 12 · güç 6 · zümrüt 6 · silah 5 (± 1 puan); kostüm %0,1; elmas 1/3/8/25', async () => {
    const r = await p.evaluate(() => {
      const N = 50000, say = {}, elmas = {}; let zumrut = 0;
      for (let t = 0; t < N; t++) {
        const g = sandikGanimet(t % 2, String(t), 3, '-', 2, t % 3);
        say[g.tur] = (say[g.tur] || 0) + 1;
        if (g.tur === 'elmas') elmas[g.deger] = (elmas[g.deger] || 0) + 1;
        if (g.tur === 'zumrut' && g.deger !== 1) zumrut++;
      }
      const a = JSON.stringify(sandikGanimet(0, '123', 1, '-', 1, 1)), b2 = JSON.stringify(sandikGanimet(0, '123', 1, '-', 1, 1));
      const j0 = JSON.stringify(sandikGanimet(0, '123', 1, '-', 1, 0)), eski = JSON.stringify(sandikGanimet(0, '123', 1, '-', 1));
      let farkli = 0; for (let t = 0; t < 300; t++) if (JSON.stringify(sandikGanimet(0, String(t), 1, '-', 1, 0)) !== JSON.stringify(sandikGanimet(0, String(t), 1, '-', 1, 1))) farkli++;
      return { N, say, elmas, zumrut, tablo: SANDIK.olasilik, ayni: a === b2, varsayilan: j0 === eski, farkli };
    });
    assert.deepEqual(r.tablo.map(([k]) => k), ['para', 'azirh', 'esya', 'kalp', 'elmas', 'guc', 'zumrut', 'silah', 'kostum'], 'tablo sırası');
    yakin(r.tablo.reduce((s, [, o]) => s + o, 0), 1, 1e-9, 'tablo toplamı');
    const bek = { para: 41.9, azirh: 3, esya: 14, kalp: 12, elmas: 12, guc: 6, zumrut: 6, silah: 5 };
    for (const k of Object.keys(bek)) yakin(((r.say[k] || 0) / r.N) * 100, bek[k], 1, k);
    const kostum = ((r.say.kostum || 0) / r.N) * 100;
    assert.ok(kostum >= 0.04 && kostum <= 0.2, `kostüm %${kostum.toFixed(3)}`);
    const el = Object.values(r.elmas).reduce((s, n) => s + n, 0);
    assert.deepEqual(Object.keys(r.elmas).map(Number).sort((x, y) => x - y).filter((v) => ![1, 3, 8, 25].includes(v)), [], 'elmas değerleri');
    yakin((r.elmas[1] / el) * 100, 70, 2.5, 'elmas 1'); yakin((r.elmas[3] / el) * 100, 25, 2.5, 'elmas 3'); yakin(((r.elmas[8] || 0) / el) * 100, 4.5, 1.5, 'elmas 8');
    assert.ok((r.elmas[25] || 0) / el <= 0.015, `Mücevher Kesesi %${(((r.elmas[25] || 0) / el) * 100).toFixed(2)}`);
    assert.equal(r.zumrut, 0, 'zümrüt hep 1 olmalı');
    assert.ok(r.ayni, 'aynı tohum farklı sonuç'); assert.ok(r.varsayilan, 'j verilmezse 0 sayılmalı');
    assert.ok(r.farkli > 150, `j = 0 ve j = 1 çekilişleri bağımsız değil (${r.farkli}/300 farklı)`);
  });

  // (6) Kademe
  await sina('SND3 (6) kademe: para → sıradan; zümrüt, lazer, güç, 8 💎 → nadir; yıldız, 25 💎 → destansı; ejder, gökkuşağı, kostüm → efsane', async () => {
    const r = await p.evaluate(() => {
      const s = (k) => Object.keys(GUNS).indexOf(k);
      return {
        siradan: [sandikKademe('para', 40), sandikKademe('kalp'), sandikKademe('esya', 2), sandikKademe('elmas', 1), sandikKademe('elmas', 3)],
        nadir: [sandikKademe('zumrut', 1), sandikKademe('silah', s('lazer')), sandikKademe('silah', s('bazuka')), sandikKademe('guc'), sandikKademe('elmas', 8)],
        destansi: [sandikKademe('silah', s('yildiz')), sandikKademe('elmas', 25)],
        efsane: [sandikKademe('silah', s('ejder')), sandikKademe('silah', s('gokkusagi')), sandikKademe('kostum', 0)],
        renk: SANDIK.kademeRenk,
      };
    });
    for (const k of ['siradan', 'nadir', 'destansi', 'efsane']) assert.deepEqual(r[k], r[k].map(() => k), k);
    assert.deepEqual([r.renk.nadir, r.renk.destansi, r.renk.efsane], ['#60a5fa', '#c084fc', '#fb923c']);
  });

  // (7) İniş noktaları: 20 harita × 5 sandık × 3 ganimet
  await sina('SND3 (7) iniş noktaları yürünebilir, sandığın bölgesinde, 46-92 px (yedek hariç), aralarında ≥ 30 px; iki kurulumda birebir aynı', async () => {
    const r = await p.evaluate(({ temiz, yardimci }) => {
      eval(temiz); eval(yardimci);
      const A = YOLCULUK_AYAR, sorun = []; let nokta = 0, birincil = 0, kucuk = 0, sabit = 0;
      const kur = (L) => {
        game.level = L; game.pickups = []; buildWalls(); buildWaters(); buildHazards();
        bossSandiklariKur(game._yolculukDuzen.arena.x0 + 450, A.worldH / 2);
        const tuz = String(700 + L), d = game._yolculukDuzen, hepsi = [], bossDolu = [];
        for (const s of game.sandiklar) {
          const ns = sandikInisNoktalari(s, 3, tuz, s.boss ? bossDolu : undefined);
          if (s.boss) bossDolu.push(...ns);
          hepsi.push([s.i, s.bolge, Math.round(s.x), Math.round(s.y), ns.map((q) => [q.x, q.y, q.yedek])]);
          ns.forEach((q, j) => {
            const ad = `L${L} i${s.i} j${j}`, uz = Math.hypot(q.x - s.x, q.y - s.y);
            if (q.yedek === 2) { sabit++; return; }
            if (!yolculukYuruyebilir(q.x, q.y, 12)) sorun.push(`${ad} yürünemez`);
            if (hangiBolge(q.x) !== s.bolge) sorun.push(`${ad} bölge ${hangiBolge(q.x)} ≠ ${s.bolge}`);
            if (d.zones.some((z) => q.x >= z.gate.x0 && q.x <= z.gate.x1)) sorun.push(`${ad} geçit şeridinde`);
            if (q.x < 0 || q.y < 0 || q.x > A.worldW || q.y > A.worldH) sorun.push(`${ad} harita dışında`);
            if (q.yedek === 0) { birincil++; if (uz < 46 - 0.01 || uz > 92 + 0.01) // uzaklık 47-91'e kırpılır: yuvarlama 46-92 dışına taşırmaz
              sorun.push(`${ad} uzaklık ${uz.toFixed(1)}`); }
            else { kucuk++; if (uz > 92 + 0.01) sorun.push(`${ad} küçültülmüş uzaklık ${uz.toFixed(1)}`); }
            ns.forEach((o, k) => { if (k < j && o.yedek !== 2 && Math.hypot(o.x - q.x, o.y - q.y) < 30 - 0.01) sorun.push(`${ad} ↔ j${k} ${Math.hypot(o.x - q.x, o.y - q.y).toFixed(1)} px`); });
            nokta++;
          });
        }
        // Boss sandıklarının ganimetleri birbirine de ≥ 30 px
        for (let a2 = 0; a2 < bossDolu.length; a2++) for (let c = 0; c < a2; c++) {
          const u = bossDolu[a2], v = bossDolu[c];
          if (u.yedek !== 2 && v.yedek !== 2 && Math.hypot(u.x - v.x, u.y - v.y) < 30 - 0.01) sorun.push(`L${L} boss ganimetleri ${Math.hypot(u.x - v.x, u.y - v.y).toFixed(1)} px`);
        }
        return JSON.stringify(hepsi);
      };
      let fark = 0, sandik = 0;
      for (let L = 1; L <= 20; L++) { const a = kur(L), n0 = sorun.length; sandik += game.sandiklar.length; const b2 = kur(L); sorun.length = n0; if (a !== b2) fark++; }
      // Tek ganimette yelpaze 90° ± 60°: nokta sandığın yanında ya da altında (dy ≥ −46·sin 30° payı)
      const tekAci = [];
      for (let t = 0; t < 40; t++) { const s = { i: 0, x: 250, y: 500, bolge: 0 }; const q = sandikInisNoktalari(s, 1, String(t))[0]; if (q.yedek === 0) tekAci.push(Math.atan2(q.y - s.y, q.x - s.x) * 180 / Math.PI); }
      return { sorun: sorun.slice(0, 6), sorunAdet: sorun.length, fark, nokta, birincil, kucuk, sabit, sandik, tekAci, sac: [SANDIK.sacMin, SANDIK.sacMax] };
    }, { temiz, yardimci });
    assert.deepEqual(r.sac, [46, 92]);
    assert.equal(r.sandik, 104, `20 haritada ${r.sandik} sandık (5 × 20 + 5'in katı 4 bölümde nadir sandık beklenir; AZR1c)`);
    assert.equal(r.sorunAdet, 0, r.sorun.join(' | '));
    assert.equal(r.fark, 0, 'iki kurulumda iniş noktaları farklı');
    assert.ok(r.birincil / (r.nokta + r.sabit) >= 0.75, `birincil nokta oranı ${(r.birincil / (r.nokta + r.sabit)).toFixed(2)} (küçültülmüş ${r.kucuk}, sabit ${r.sabit})`);
    assert.ok(r.tekAci.length >= 20 && r.tekAci.every((a) => a >= 29.9 && a <= 150.1), `tek ganimet açıları ${r.tekAci.map((a) => Math.round(a)).join(',')}`);
  });

  // (8) Uçuş
  await sina('SND3 (8) uçuş: 0,3 sn\'de toplanamaz ve mıknatıs çekmez; 0,7 sn\'de toplanır; çoklu ganimet 0,08 sn arayla; az harekette ucus 0', async () => {
    const r = await p.evaluate(({ temiz, yardimci }) => {
      eval(temiz); eval(yardimci);
      save.sandikSayac = tuzBul(0, 'para');
      const s0 = game.sandiklar[0], n0 = game.pickups.length;
      const pk = sandikAc(0), eklendi = game.pickups.length - n0;
      const ilk = { ucus: pk.ucus, x: pk.x, y: pk.y, x0: pk.x0, y0: pk.y0, omur: pk.life, sandik: pk.sandik };
      const bek = sandikInisNoktalari(s0, 1, sandikTuz())[0];
      game.player.x = pk.x + 30; game.player.y = pk.y; // mıknatıs alanında (80 px), toplama alanının dışında
      const para0 = game.runPara;
      for (let k = 0; k < 6; k++) update(0.05, performance.now());
      const ucarken = { var: game.pickups.includes(pk), x: pk.x, y: pk.y, para: game.runPara - para0, ucus: pk.ucus };
      game.player.x = pk.x; game.player.y = pk.y;
      update(0.01, performance.now());
      const ustunde = game.pickups.includes(pk);
      for (let k = 0; k < 8; k++) update(0.05, performance.now());
      const sonra = { var: game.pickups.includes(pk), para: game.runPara - para0, deger: pk.value };
      // Çoklu: 3 ganimetli sandık, sırayla 0 / 0,08 / 0,16 sn gecikmeyle
      eval(temiz);
      const t3 = tuzBul(1, null, 'buyuk', 3) || tuzBul(1, null, 'orta', 3);
      save.sandikSayac = t3;
      const m0 = game.pickups.length; sandikAc(1);
      const uc = game.pickups.slice(m0).map((q) => q.ucus);
      // Az hareket
      eval(temiz);
      save.sandikSayac = tuzBul(0, 'para');
      const orj = aeAzHareket; aeAzHareket = () => true;
      const az = sandikAc(0), azUcus = az.ucus || 0;
      game.player.x = az.x; game.player.y = az.y; const p1 = game.runPara;
      update(0.016, performance.now());
      const azToplandi = !game.pickups.includes(az) && game.runPara > p1;
      aeAzHareket = orj;
      return { eklendi, ilk, bek, ucarken, ustunde, sonra, t3, uc, azUcus, azToplandi, sure: [SANDIK.ucusSure, SANDIK.sekme.sure, SANDIK.sacAra, SANDIK.ganimetOmur] };
    }, { temiz, yardimci });
    assert.deepEqual(r.sure, [0.45, 0.15, 0.08, 20]);
    assert.equal(r.eklendi, 1); assert.equal(r.ilk.sandik, 1); assert.equal(r.ilk.omur, 20);
    yakin(r.ilk.ucus, 0.6, 0.001, 'uçuş + sekme süresi');
    assert.deepEqual([r.ilk.x, r.ilk.y], [r.bek.x, r.bek.y], 'pikabın konumu iniş noktası değil');
    assert.ok(Number.isFinite(r.ilk.x0) && Number.isFinite(r.ilk.y0), 'x0, y0 yok');
    assert.ok(r.ucarken.var, '0,3 sn\'de toplandı'); assert.equal(r.ucarken.para, 0);
    assert.deepEqual([r.ucarken.x, r.ucarken.y], [r.ilk.x, r.ilk.y], 'uçarken mıknatıs çekti');
    assert.ok(r.ucarken.ucus > 0.25 && r.ucarken.ucus < 0.35, `0,3 sn sonra ucus ${r.ucarken.ucus}`);
    assert.ok(r.ustunde, 'uçarken üstüne gelince toplandı');
    assert.equal(r.sonra.var, false, '0,7 sn\'de toplanmadı'); assert.equal(r.sonra.para, r.sonra.deger);
    assert.ok(r.t3 !== null, '3 ganimetli tuz yok'); assert.equal(r.uc.length, 3);
    r.uc.forEach((u, j) => yakin(u, 0.6 + 0.08 * j, 0.001, `ganimet ${j} uçuş süresi`));
    assert.equal(r.azUcus, 0, 'az harekette uçuş var'); assert.ok(r.azToplandi, 'az harekette hemen toplanamadı');
  });

  // (9) Bütçe sınırı (sabitlerden)
  await sina('SND3 (9) bütçe: çekiliş 7,72 ± 0,05 / bölüm; en kötü ek para ≤ 25 / 49 / 97 / 194 ve gelirin ≤ %10\'u; güç ≤ 0,24; silah ≤ 0,40', async () => {
    const r = await p.evaluate(() => {
      const T = SANDIK.turler, S = SANDIK.turSira, o = Object.fromEntries(SANDIK.olasilik);
      const bekSayi = (k) => T[k].sayi[0] + 2 * T[k].sayi[1] + 3 * T[k].sayi[2];
      const grup = (alan) => S.reduce((a, k) => ({ n: a.n + T[k][alan] * bekSayi(k), w: a.w + T[k][alan] * bekSayi(k) * T[k].paraKat, p: a.p + T[k][alan] }), { n: 0, w: 0, p: 0 });
      const yol = grup('yol'), orta = grup('bossOrta'), yan = grup('bossYan');
      const cekilis = SANDIK.adet * yol.n + orta.n + 2 * yan.n + 1;
      const agirlik = SANDIK.adet * yol.w + orta.w + 2 * yan.w + SANDIK.evParaKat;
      const enKotuPay = o.para + SANDIK.telafiOran * (o.kalp + o.esya + o.silah);
      const taban = (L) => Math.max(SANDIK.paraEnAz, SANDIK.paraTaban + SANDIK.paraBolum * L);
      return { toplam: [yol.p, orta.p, yan.p], cekilis, agirlik, enKotuPay, ek: [1, 5, 10, 20].map((L) => enKotuPay * agirlik * taban(L)),
        guc: o.guc * (SANDIK.adet * yol.n + 1), silah: o.silah * cekilis, kostum: o.kostum * cekilis,
        para: SANDIK.turSira.map((k) => [1, 5, 10, 20].map((L) => sandikParaMiktari(L, 0, k))), ev: [1, 5, 10, 20].map((L) => sandikParaMiktari(L, 2)),
        orta: [1, 5, 10, 20].map((L) => sandikParaMiktari(L, 0)), telafi: [1, 5, 10, 20].map((L) => sandikTelafi(L, 0)),
        sabit: [SANDIK.paraTaban, SANDIK.paraBolum, SANDIK.paraEnAz, SANDIK.bossAdet, SANDIK.bossAnSure] };
    });
    assert.deepEqual(r.sabit, [0, 2, 5, 3, 1.8]);
    r.toplam.forEach((t, k) => yakin(t, 1, 1e-9, `tür olasılıkları toplamı ${k}`));
    yakin(r.cekilis, 7.72, 0.05, 'bölüm başına çekiliş');
    yakin(r.agirlik, 9.18, 0.05, 'para ağırlığı');
    const sinir = [25, 49, 97, 194], gelir = [300, 500, 1126, 3514];
    r.ek.forEach((e, k) => { assert.ok(e <= sinir[k], `en kötü ek para ${e.toFixed(1)} > ${sinir[k]}`); assert.ok(e <= gelir[k] * 0.10, `gelirin %${((e / gelir[k]) * 100).toFixed(1)}'i`); });
    assert.ok(r.guc <= 0.24, `güç beklentisi ${r.guc.toFixed(3)}`);
    assert.ok(r.silah <= 0.40, `silah beklentisi ${r.silah.toFixed(3)}`);
    yakin(r.kostum * 100, 0.77, 0.02, 'bölüm başına kostüm %');
    assert.deepEqual(r.para, [[3, 6, 12, 24], [5, 10, 20, 40], [8, 15, 30, 60], [13, 25, 50, 100]], 'para: tür × bölüm');
    assert.deepEqual(r.ev, [8, 15, 30, 60]); assert.deepEqual(r.orta, [5, 10, 20, 40], 'tür verilmezse orta');
    assert.deepEqual(r.telafi, [1, 3, 5, 10]);
  });

  // (10) Boss sandıkları
  await sina('SND3 (10) boss ölünce arenada 3 sandık (yürünebilir; ortadaki büyük ya da mücevherli); 0,9 sn\'de üçü açık, sd & 56 = 56; 3-8 pikap, güç yok; bir kez; iki kurulumda aynı', async () => {
    const r = await p.evaluate(({ temiz, yardimci }) => {
      const kos = () => {
        eval(temiz); eval(yardimci);
        save.sandikSayac = 4242; game.level = 3; game.pickups = []; buildWalls(); buildWaters(); buildHazards();
        const ar = game._yolculukDuzen.arena, once = game.sandiklar.length, bitisOnce = game.bossGanimetBitis || 0;
        const g = bossOldur();
        const bs = bossSandiklar(), kurulum = bs.map((s) => ({ i: s.i, x: s.x, y: s.y, bolge: s.bolge, acik: s.acik, cesit: sandikCesit(s), tur: s.tur,
          yuru: yolculukYuruyebilir(s.x, s.y, SANDIK.turler[sandikCesit(s)].boy / 2), arena: s.x >= ar.x0 + 40 && s.x <= ar.x1 - 40 && s.y >= 40 && s.y <= YOLCULUK_AYAR.worldH - 40 }));
        const bossPikap = game.pickups.length, maske0 = sandikDurumMaske(), bitis = game.bossGanimetBitis - performance.now();
        game.player.x = ar.x0 + 60; game.player.y = 80; // sandıklardan uzak: yaklaşma ile açılmaz, kendiliğinden açılır
        for (let k = 0; k < 4; k++) sandikGuncelle(0.1);
        const acik04 = bs.map((s) => s.acik);
        for (let k = 0; k < 5; k++) sandikGuncelle(0.1);
        const acik09 = bs.map((s) => s.acik), maske = sandikDurumMaske();
        const gan = game.pickups.filter((q) => q.sandik && q.sn >= 3);
        const ikinci = bossSandiklariKur(g.x, g.y), adet2 = bossSandiklar().length, pikap2 = game.pickups.filter((q) => q.sandik && q.sn >= 3).length;
        // Beklenen: içerik sayıları ve iniş noktaları tohumdan
        const u = yolculukUlkeKodu(), tuz = sandikTuz();
        const bekAdet = [3, 4, 5].reduce((a, i) => a + sandikGanimetSayisi(i, tuz, game.level, u, 7), 0);
        return { once, bitisOnce, g: [g.x, g.y], kurulum, bossPikap, maske0, bitis, acik04, acik09, maske, ikinci,  adet2, pikap2, bekAdet,
          gan: gan.map((q) => [q.sn, q.kind, q.value === undefined ? null : q.value, q.x, q.y, Math.round(q.ucus * 100)]),
          uzak: gan.map((q) => Math.min(...bs.map((s) => Math.hypot(q.x - s.x, q.y - s.y)))), aralik: SANDIK.bossAralik };
      };
      const a = kos(), b2 = kos();
      return { a, ayni: JSON.stringify([a.kurulum, a.gan]) === JSON.stringify([b2.kurulum, b2.gan]) };
    }, { temiz, yardimci });
    const a = r.a;
    assert.equal(a.once, 2, 'boss ölmeden önce sandık listesi'); assert.equal(a.kurulum.length, 3, 'boss sandığı sayısı');
    assert.deepEqual(a.kurulum.map((s) => s.i), [3, 4, 5]);
    for (const s of a.kurulum) { assert.equal(s.tur, 'sandik'); assert.equal(s.bolge, 7); assert.ok(s.yuru, `sıra ${s.i} yürünemez yerde`); assert.ok(s.arena, `sıra ${s.i} arena dışında`); assert.equal(s.acik, false, 'düşer düşmez açık'); }
    assert.ok(['buyuk', 'mucevher'].includes(a.kurulum[0].cesit), `orta sandık ${a.kurulum[0].cesit}`);
    assert.ok(a.kurulum.slice(1).every((s) => ['kucuk', 'orta', 'buyuk'].includes(s.cesit)), 'yan sandık türü');
    assert.ok(Math.hypot(a.kurulum[0].x - a.g[0], a.kurulum[0].y - a.g[1]) <= 130, 'orta sandık boss\'un öldüğü yerde değil');
    assert.ok(a.kurulum[1].x < a.kurulum[0].x && a.kurulum[2].x > a.kurulum[0].x, 'yanlar ortanın iki yanında değil');
    assert.deepEqual(a.aralik, [96, 16]);
    assert.equal(a.maske0 & 56, 0); assert.ok(a.bitis > 1500 && a.bitis <= 1810, `bossGanimetBitis ${Math.round(a.bitis)} ms sonra`);
    assert.deepEqual(a.acik04, [false, false, false], '0,4 sn\'de açık sandık');
    assert.deepEqual(a.acik09, [true, true, true], '0,9 sn\'de kapalı sandık'); assert.equal(a.maske & 56, 56);
    assert.ok(a.gan.length >= 3 && a.gan.length <= 8, `boss ganimeti ${a.gan.length}`); assert.equal(a.gan.length, a.bekAdet, 'ganimet sayısı tohumdan');
    assert.equal(a.gan.filter((q) => q[1] === 'guc').length, 0, 'boss sandığından güç yıldızı');
    assert.ok(a.uzak.every((d) => d <= 92.5), `sandığından uzak ganimet: ${a.uzak.map((d) => Math.round(d)).join(',')}`);
    assert.equal(a.ikinci, null, 'ikinci kurulum sandık ekledi'); assert.equal(a.adet2, 3); assert.equal(a.pikap2, a.gan.length);
    assert.ok(r.ayni, 'iki kurulumda boss sandıkları ya da ganimeti farklı');
  });

  // (10b) Ganimet anı
  await sina('SND3 (10b) ganimet anı: bölüm geçişi boss ölümünden 1,7 sn sonra başlamamış, 1,9 sn sonra başlamış; başka hayalet varken gecikme yok; kutlamadan sonra yerde sandık ganimeti kalmaz', async () => {
    const r = await p.evaluate(({ temiz, yardimci }) => {
      eval(temiz); eval(yardimci);
      const ilerle = (sn, baz) => { const n = Math.round(sn / 0.05); for (let k = 0; k < n; k++) { saat += 50; update(0.05, baz + saat); } };
      let saat = 0; const baz = performance.now();
      game.level = 2; buildWalls(); buildWaters(); buildHazards();
      const ar = game._yolculukDuzen.arena;
      game.player.x = ar.x0 + 200; game.player.y = YOLCULUK_AYAR.worldH / 2; game.bolge = 7;
      bossOldur();
      ilerle(1.7, baz);
      const t17 = game.levelTransitioning, yerde17 = game.pickups.filter((q) => q.sandik && q.sn >= 3).length;
      ilerle(0.2, baz);
      const t19 = game.levelTransitioning;
      // Kutlama (gerçek saatle 2,2 sn) boyunca mıknatıs yerdeki bütün ganimeti toplar: oyun saatiyle 2,1 sn ilerlet
      const kutlama = !!(game.gec1 && game.gec1.asama === 'kutlama');
      for (let k = 0; k < 42; k++) update(0.05, performance.now());
      const kalan = game.pickups.filter((q) => q.sandik).length, kalanHepsi = game.pickups.length;
      // Başka hayalet varken: gecikme yok
      eval(temiz);
      game.level = 2; buildWalls(); buildWaters(); buildHazards();
      game.player.x = ar.x0 + 200; game.player.y = YOLCULUK_AYAR.worldH / 2; game.bolge = 7;
      const oteki = { id: 9100, x: ar.x0 + 700, y: 120, r: 20, size: 40, hp: 1e6, maxHp: 1e6, speed: 0, frozenUntil: performance.now() + 1e7, cikis: 0 };
      game.ghosts.push(oteki);
      bossOldur();
      for (let k = 0; k < 40; k++) { if (!game.ghosts.includes(oteki)) game.ghosts.push(oteki); update(0.05, performance.now()); }
      const hayaletliyken = game.levelTransitioning;
      game.ghosts = [];
      update(0.05, performance.now());
      const hemen = game.levelTransitioning;
      game.gec1 = null;
      return { t17, yerde17, t19, kutlama, kalan, kalanHepsi, hayaletliyken, hemen };
    }, { temiz, yardimci });
    assert.equal(r.t17, false, '1,7 sn\'de bölüm geçişi başlamış'); assert.ok(r.yerde17 >= 3, `1,7 sn'de yerde ${r.yerde17} boss ganimeti`);
    assert.equal(r.t19, true, '1,9 sn\'de bölüm geçişi başlamamış');
    assert.ok(r.kutlama, 'kutlama başlamadı');
    assert.equal(r.kalan, 0, `kutlamadan sonra yerde ${r.kalan} sandık ganimeti (toplam ${r.kalanHepsi})`);
    assert.equal(r.hayaletliyken, false, 'hayalet varken bölüm bitti'); assert.equal(r.hemen, true, 'son hayalet gidince bölüm gecikti');
    // Az hareket: 0,6 sn
    await p.emulateMedia({ reducedMotion: 'reduce' });
    const az = await p.evaluate(({ temiz, yardimci }) => {
      eval(temiz); eval(yardimci);
      game.level = 2; buildWalls(); buildWaters(); buildHazards();
      const ar = game._yolculukDuzen.arena;
      game.player.x = ar.x0 + 200; game.player.y = YOLCULUK_AYAR.worldH / 2; game.bolge = 7;
      const azMi = aeAzHareket();
      bossOldur();
      for (let k = 0; k < 10; k++) update(0.05, performance.now());
      const t05 = game.levelTransitioning, acik = bossSandiklar().map((s) => s.acik), ucus = game.pickups.filter((q) => q.sandik).map((q) => q.ucus || 0);
      for (let k = 0; k < 4; k++) update(0.05, performance.now());
      const t07 = game.levelTransitioning;
      game.gec1 = null;
      return { azMi, t05, t07, acik, ucus, sure: SANDIK.bossAnSureAz };
    }, { temiz, yardimci });
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    assert.ok(az.azMi, 'az hareket emülasyonu çalışmadı'); assert.equal(az.sure, 0.6);
    assert.equal(az.t05, false, 'az harekette 0,5 sn\'de bölüm bitti'); assert.equal(az.t07, true, 'az harekette 0,7 sn\'de bölüm bitmedi');
    assert.deepEqual(az.acik, [true, true, true], 'az harekette 0,5 sn\'de sandıklar açık değil');
    assert.ok(az.ucus.every((u) => u === 0), 'az harekette uçuş var');
  });

  // (11) Kalıcı parça yasağı ve kostüm
  await sina('SND3 (11) çekilişler ownedGuns, pet, bot, karakter alanlarını değiştirmez; kostüm yalnız unlockedCostumes[k]\'ya 2 ekler: seçili → sıradaki sahip olunan → hepsi varsa +10 💎', async () => {
    const r = await p.evaluate(({ temiz, yardimci }) => {
      eval(temiz); eval(yardimci);
      const anlik = () => JSON.stringify([save.ownedGuns, save.equippedGun, save.ownedPets, save.pets, save.selectedPet, save.bot1, save.extraBot, save.extraHeart, save.unlockedChars, save.selectedChar, save.selectedCostume, save.unlockedCostumes]);
      const once = anlik(), turler = {};
      const s0 = game.sandiklar[0];
      for (let t = 1; t <= 1500; t++) {
        save.sandikSayac = t; s0.acik = false; game.pickups = []; game.player.hp = 1; // can eksik: kalp paraya dönmesin
        sandikAc(0);
        for (const q of game.pickups) { if (q.kind === 'kostum') continue; turler[q.kind] = 1; collectPickup(q); }
      }
      game.pickups = []; save.bulunanSilah = {}; game.player.hp = game.player.maxHp;
      const sonra = anlik();
      // Kostüm: seçili karakter kinkin (✨ yok) → kinkin
      const sakla = JSON.stringify([save.unlockedCostumes, save.unlockedChars, save.selectedChar, save.selectedCostume]);
      const sira = Object.keys(CHARACTERS);
      save.selectedChar = 'kinkin'; for (const k of sira) { save.unlockedChars[k] = k === 'kinkin' || k === 'kornet'; save.unlockedCostumes[k] = [0]; save.selectedCostume[k] = 0; }
      const coz1 = sandikKostumCoz(save);
      const e0 = game.runElmas;
      collectPickup({ kind: 'kostum', value: 0, x: game.player.x, y: game.player.y });
      const a1 = JSON.stringify(save.unlockedCostumes.kinkin), giyili1 = save.selectedCostume.kinkin;
      const kayitli = JSON.parse(localStorage.getItem(SAVE_KEY)).unlockedCostumes.kinkin;
      // İkinci: kinkin'de var → sıradaki SAHİP OLUNAN (kornet; sahip olunmayan veryi atlanır)
      const coz2 = sandikKostumCoz(save);
      collectPickup({ kind: 'kostum', value: 0, x: game.player.x, y: game.player.y });
      const a2 = [JSON.stringify(save.unlockedCostumes.veryi), JSON.stringify(save.unlockedCostumes.kornet)], e2 = game.runElmas - e0;
      // Üçüncü: sahip olunanların hepsinde var → +10 💎
      const coz3 = sandikKostumCoz(save);
      collectPickup({ kind: 'kostum', value: 0, x: game.player.x, y: game.player.y });
      const e3 = game.runElmas - e0, a3 = sira.filter((k) => save.unlockedCostumes[k].includes(2));
      const secili = save.selectedChar, giyili = sira.map((k) => save.selectedCostume[k]).join('');
      // Sarma: seçili son sahip olunan (kornet) ve onda var, kinkin'de yok → kinkin
      save.unlockedCostumes.kinkin = [0];
      save.selectedChar = 'kornet';
      const coz4 = sandikKostumCoz(save);
      const havuz = sira.map((k) => COSTUMES[k][2] && COSTUMES[k][2].cost);
      const [uc, ch, sc, sk] = JSON.parse(sakla); save.unlockedCostumes = uc; save.unlockedChars = ch; save.selectedChar = sc; save.selectedCostume = sk; persistSave();
      return { ayni: once === sonra, turler: Object.keys(turler).sort(), coz1, coz2, coz3, coz4, a1, giyili1, kayitli, a2, e2, e3, a3, secili, giyili, havuz, degerli: degerliToplama('kostum') };
    }, { temiz, yardimci });
    assert.ok(r.ayni, 'bir çekiliş kalıcı alanı değiştirdi');
    assert.ok(['elmas', 'esya', 'guc', 'kalp', 'para', 'silah', 'zumrut'].every((k) => r.turler.includes(k)), `toplanan türler ${r.turler.join(',')}`);
    assert.deepEqual(r.coz1, { k: 'kinkin' }); assert.equal(r.a1, '[0,2]'); assert.equal(r.giyili1, 0, 'seçili kostüm değişti');
    assert.deepEqual(r.kayitli, [0, 2], 'kayda yazılmadı');
    assert.deepEqual(r.coz2, { k: 'kornet' }); assert.deepEqual(r.a2, ['[0]', '[0,2]'], 'sahip olunmayan karakterin kostümü verildi ya da sıra yanlış');
    assert.equal(r.e2, 0, 'kostüm verilirken elmas da verildi');
    assert.deepEqual(r.coz3, { elmas: 10 }); assert.equal(r.e3, 10); assert.deepEqual(r.a3, ['kinkin', 'kornet']);
    assert.equal(r.secili, 'kinkin'); assert.equal(r.giyili, '000000000000', 'seçili kostümler değişti');
    assert.deepEqual(r.coz4, { k: 'kinkin' }, 'sıra sondan başa sarmıyor');
    assert.equal(r.havuz.length, 12); assert.ok(r.havuz.every((c) => c >= 80 && c <= 150), `✨ kostüm fiyatları ${r.havuz.join(',')}`);
    assert.equal(r.degerli, true, 'kostum değerli toplama değil');
  });

  // (12) Çevrimiçi sahte durum
  await sina('SND3 (12) kurucu: sandik olayı → ganimet sayısı kadar pikap iniş noktalarında, ikinci olay yok, sd ≤ 63; istemci: sd 56 → üç boss sandığı açık; yeni pikap yerelde uçar; kostüm ald gelmeden ödül vermez', async () => {
    const r = await p.evaluate(({ temiz, yardimci }) => {
      eval(temiz); eval(yardimci);
      Object.assign(online, { mode: 'host', uid: 'ben', roomId: 'ABC234', cachedRoom: { yj: ODA_SURUM, players: {}, hostUid: 'ben' } /* GZD3: oda sürümü oyundan okunur (sabit 3 eskimişti) */, remotePlayers: {} });
      game.level = 1; game.pickups = []; buildWalls(); buildWaters(); buildHazards();
      const s0 = game.sandiklar[0], u = yolculukUlkeKodu(), tuz = sandikTuz();
      const bekN = sandikGanimetSayisi(0, tuz, 1, u, s0.bolge), bekNokta = sandikInisNoktalari(s0, bekN, tuz).map((q) => [q.x, q.y]);
      applyHostEvent({ type: 'sandik', pi: 0, by: 'u2' });
      const eklenen = game.pickups.filter((q) => q.sandik).map((q) => [q.x, q.y]);
      applyHostEvent({ type: 'sandik', pi: 0, by: 'u3' });
      const tekrar = game.pickups.filter((q) => q.sandik).length;
      for (const kotu of [3, 4, 5, 6, -1]) applyHostEvent({ type: 'sandik', pi: kotu, by: 'u3' }); // boss sandığını istemci açamaz
      const bossOlayi = game.sandiklar.length;
      // Kurucuda boss sandıkları: durum yazımında sd bit 3-5
      bossOldur();
      for (let k = 0; k < 9; k++) sandikGuncelle(0.1);
      let govde = null;
      const eskiPatch = rtdb.patch;
      rtdb.patch = async (yol, g) => { if (yol.endsWith('/state')) govde = g; return true; };
      return durumuGonder().then(() => {
        rtdb.patch = eskiPatch;
        const kurucuP = (govde.p || []).filter((q) => q.kind);
        // İstemci
        online.mode = 'client'; game.running = true;
        game.level = 1; game.pickups = []; game.ghosts = []; buildWalls(); buildWaters(); buildHazards();
        const ar = game._yolculukDuzen.arena, bx = ar.x0 + 430, by = 520;
        game.ghosts = [{ id: 5, _idx: 5, isBoss: true, x: bx, y: by, size: 90, r: 45, hp: 5, maxHp: 50 }];
        game.player.x = 300; game.player.y = 300;
        sandikGuncelle(0.016); // boss'un son bilinen yeri izlenir
        game.ghosts = [];
        const once = game.sandiklar.length;
        durumGeldi({ sd: 56, p: [], g: [], e: [] });
        const bs = bossSandiklar(), boss = bs.map((s) => [s.i, s.acik, Math.round(Math.hypot(s.x - bx, s.y - by))]);
        const istemciPikap = game.pickups.length, istemciOlay = online.pendingEvents.filter((e) => e.type === 'sandik').length;
        durumGeldi({ sd: 56, p: [], g: [], e: [] });
        const yine = bossSandiklar().length;
        // Yerel uçuş: yeni açılan sandığın yanına gelen yeni pikap sandıktan iniş noktasına uçar; uzaktaki uçmaz
        const s1 = game.sandiklar.find((q) => q.i === 1);
        durumGeldi({ sd: 56 | 2, p: [{ i: 901, x: Math.round(s1.x + 50), y: Math.round(s1.y + 40), kind: 'para', value: 5 }, { i: 902, x: Math.round(s1.x + 400), y: Math.round(s1.y), kind: 'para', value: 5 }], g: [], e: [] });
        sandikGuncelle(0.016);
        const yakinP = game.pickups.find((q) => q._idx === 901), uzakP = game.pickups.find((q) => q._idx === 902);
        const ucus = [yakinP && yakinP.ucus, uzakP && (uzakP.ucus || 0), yakinP && Math.round(Math.hypot(yakinP.x0 - s1.x, yakinP.y0 - s1.y)), yakinP && yakinP.x, yakinP && yakinP.y];
        const s1acik = s1.acik;
        // Kostüm: ald onayı gelmeden ödül yok
        const sakla = JSON.stringify(save.unlockedCostumes);
        save.unlockedCostumes[save.selectedChar] = [0];
        game.pickups = [{ _idx: 77, kind: 'kostum', value: 0, x: game.player.x, y: game.player.y, life: 20 }];
        online.pendingEvents = []; online._aldBekleyen = new Map(); online.alinanlar = new Set();
        update(0.016, performance.now());
        const onaysiz = JSON.stringify(save.unlockedCostumes[save.selectedChar]), bekleyen = online._aldBekleyen.has(77);
        durumGeldi({ ald: [[77, 'baskasi']], p: [], g: [], e: [] }); // ilk "aldım" başkasının: bana ödül yok
        const baskasi = JSON.stringify(save.unlockedCostumes[save.selectedChar]);
        game.pickups = [{ _idx: 78, kind: 'kostum', value: 0, x: game.player.x, y: game.player.y, life: 20 }];
        update(0.016, performance.now());
        durumGeldi({ ald: [[78, 'ben']], p: [], g: [], e: [] });
        const onayli = JSON.stringify(save.unlockedCostumes[save.selectedChar]);
        save.unlockedCostumes = JSON.parse(sakla); persistSave();
        Object.assign(online, { mode: null, uid: null, roomId: null, cachedRoom: null, remotePlayers: {}, pendingEvents: [] });
        return { bekN, bekNokta, eklenen, tekrar, bossOlayi, sd: govde.sd, kurucuAdet: kurucuP.length, alanlar: [...new Set(kurucuP.flatMap((q) => Object.keys(q)))].sort(),
          once, boss, istemciPikap, istemciOlay, yine, ucus, s1acik, onaysiz, bekleyen, baskasi, onayli };
      });
    }, { temiz, yardimci });
    assert.equal(r.eklenen.length, r.bekN, `kurucu ${r.eklenen.length} pikap ekledi (beklenen ${r.bekN})`);
    assert.deepEqual(r.eklenen, r.bekNokta, 'pikap konumları iniş noktaları değil');
    assert.equal(r.tekrar, r.bekN, 'ikinci olay ganimet ekledi'); assert.equal(r.bossOlayi, 2, 'istemci olayı boss sandığı kurdu');
    assert.equal(r.sd & 56, 56, `sd ${r.sd}`); assert.equal(r.sd & 1, 1); assert.ok(r.sd <= 63);
    assert.ok(r.alanlar.every((k) => ['i', 'x', 'y', 'kind', 'value'].includes(k)), `state.p alanları ${r.alanlar.join(',')}`);
    assert.equal(r.once, 2); assert.equal(r.boss.length, 3, 'istemcide boss sandığı yok');
    assert.ok(r.boss.every(([, acik]) => acik), 'istemcide boss sandıkları kapalı');
    assert.ok(r.boss.every(([, , d]) => d <= 180), `istemcide boss sandıkları boss'un son yerinden uzak: ${r.boss.map((q) => q[2]).join(',')}`);
    assert.equal(r.istemciPikap, 0, 'istemci ganimet ekledi'); assert.equal(r.istemciOlay, 0, 'istemci boss sandığı için olay gönderdi');
    assert.equal(r.yine, 3, 'ikinci sd boss sandıklarını çoğalttı');
    assert.ok(r.s1acik); assert.ok(r.ucus[0] > 0.5, `yakın pikap uçmadı (${r.ucus[0]})`); assert.equal(r.ucus[1], 0, 'uzak pikap uçtu');
    assert.ok(r.ucus[2] <= 40, `uçuş sandıktan başlamıyor (${r.ucus[2]} px)`);
    assert.equal(r.onaysiz, '[0]', 'ald gelmeden kostüm verildi'); assert.ok(r.bekleyen);
    assert.equal(r.baskasi, '[0]', 'başkasının onayıyla kostüm verildi'); assert.equal(r.onayli, '[0,2]', 'ald onayıyla kostüm verilmedi');
  });

  // (13) Görünüm ve yardım tablosu (S3: olasılıklar oyunda yazılı)
  await sina('SND3 (13) dört tür çizilir (kapalı, açılırken, açık) ve hata vermez; kutu boyu türden; yardım tablosu türleri, alt tabloları ve kademeleri yazar', async () => {
    const r = await p.evaluate(({ temiz, yardimci }) => {
      eval(temiz); eval(yardimci);
      const kutular = SANDIK.turSira.map((k) => { const q = sandikCizilenKutu(1000, 500, SANDIK.turler[k].boy); return [Math.round(q.w), Math.round(q.h)]; });
      const varsayilan = sandikCizilenKutu(1000, 500);
      const yaricap = SANDIK.turSira.map((k) => sandikAcmaYaricap(k));
      const s0 = game.sandiklar[0]; game.player.x = s0.x + 60; game.player.y = s0.y + 80; kameraAniKonumla();
      let cizim = 0;
      for (const k of SANDIK.turSira) for (const durum of [0, 1, 2]) {
        save.sandikSayac = tuzBul(0, null, k, k === 'mucevher' ? 2 : 1); s0.acik = durum > 0; s0.acZaman = performance.now() - (durum === 1 ? 100 : 5000); s0.ilerleme = durum ? 0 : 0.4;
        render(); cizim++;
      }
      // Kademe işaretleri ve uçuş çizimi
      s0.acik = false; game.pickups = [];
      const s = (k) => Object.keys(GUNS).indexOf(k);
      for (const [kind, value] of [['para', 5], ['zumrut', 1], ['elmas', 8], ['elmas', 25], ['silah', s('yildiz')], ['silah', s('ejder')], ['kostum', 0], ['esya', 0]])
        game.pickups.push({ kind, value, x: game.player.x + 20, y: game.player.y, x0: s0.x, y0: s0.y, ucus: 0.4, ucusT: 0.6, life: 20, sandik: 1, sn: 0 });
      render(); for (const q of game.pickups) q.ucus = 0; render();
      game.pickups = [];
      const panel = document.createElement('div'); bulunanSilahYuvalari(panel);
      const tablo = panel.querySelector('.sandik-olasilik');
      return { kutular, varsayilan: [Math.round(varsayilan.w), Math.round(varsayilan.h)], yaricap, cizim, metin: tablo ? tablo.textContent : '' };
    }, { temiz, yardimci });
    assert.deepEqual(r.kutular.map(([w]) => w), [44, 56, 70, 82], 'kutu eni boy + 4');
    assert.deepEqual(r.varsayilan, r.kutular[3], 'boy verilmezse en büyük kutu');
    assert.deepEqual(r.yaricap, [50, 56, 63, 69], 'açma yarıçapı 22 + boy/2 + 8');
    assert.equal(r.cizim, 12);
    for (const m of ['Küçük Sandık', 'Altın Sandık', 'Mücevherli Sandık', '%55', '%41,9', '%3', 'Avcı zırhı', '%0,1', 'Kostüm', 'Nadir', 'Destansı', 'Efsane', 'Mücevher Kesesi', 'Pahalı parçalar daha nadir çıkar', 'Sandıklar satılmaz'])
      assert.ok(r.metin.includes(m), `yardım tablosunda "${m}" yok`);
  });

  // (14) FIX5: uçan ganimetin gölgesi yerdeki izdüşümde (iniş noktasında beklemez), belirme pop'u sandıktan çıkınca ve uçan
  //      gövdenin merkezinde başlar; çıkmamış pikap (çoklu ganimette sırası gelmemiş) hiç çizilmez; kademeli pikapta halka var
  await sina('SND3 (14) FIX5: uçuşta gölge yerdeki izdüşümde, pop gövdenin merkezinde ve çıkışta başlar; çıkmamış pikap çizilmez; kademe halkası', async () => {
    const r = await p.evaluate(({ temiz }) => {
      eval(temiz);
      const C = CanvasRenderingContext2D.prototype, asil = { ellipse: C.ellipse, arc: C.arc, scale: C.scale };
      const kayit = (f) => { const k = { elips: [], halka: [], olcek: [] };
        C.ellipse = function (...a) { k.elips.push(a.slice(0, 4)); return asil.ellipse.apply(this, a); };
        C.arc = function (...a) { if (a[2] === 22 || a[2] === 17) k.halka.push(a[2]); return asil.arc.apply(this, a); };
        C.scale = function (...a) { if (a[0] !== 1 || a[1] !== 1) { const m = this.getTransform(); k.olcek.push([m.e, m.f, a[0]]); } return asil.scale.apply(this, a); };
        try { f(); } finally { Object.assign(C, asil); } return k; };
      const ctx = game.ctx, s0 = game.sandiklar[0];
      game.player.x = s0.x + 60; game.player.y = s0.y + 80; kameraAniKonumla(); // pikaplar ekranda (drawPickup ekran dışını atlar)
      const pk = { kind: 'para', value: 5, x: s0.x + 70, y: s0.y + 40, x0: s0.x, y0: s0.y - 20, ucusT: 0.6, ucus: 0.6, life: 20, sandik: 1, sn: 0 };
      const orjNow = performance.now.bind(performance); let saat = orjNow(); performance.now = () => saat;
      const sonuc = [];
      try {
        for (const t of [0.1, 0.2, 0.3]) {
          pk.ucus = 0.6 - t; saat += 100;
          const u = sandikUcusKonum(pk);
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
          const k = kayit(() => drawPickup(ctx, pk));
          ctx.restore();
          sonuc.push({ t, u, elips: k.elips[0], olcek: k.olcek[0] });
        }
        // Çoklu ganimette sırası gelmemiş pikap (bas = 0,16 sn): 0,1 sn'de hiç çizilmez, pop sayacı da başlamaz
        const geri = { kind: 'para', value: 5, x: s0.x - 50, y: s0.y + 40, x0: s0.x, y0: s0.y - 20, ucusT: 0.76, ucus: 0.66, life: 20, sandik: 1, sn: 0 };
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        const gizli = kayit(() => drawPickup(ctx, geri));
        ctx.restore();
        // Kademe halkası: nadir silah (22) ve zümrüt (17), sıradan para yok
        const k = Object.keys(GUNS), nadir = k.find((a) => sandikKademe('silah', k.indexOf(a)) === 'nadir');
        const halka = (q) => { ctx.save(); const h = kayit(() => drawPickup(ctx, Object.assign({ x: s0.x, y: s0.y, life: 20, sandik: 1, ucus: 0, _dg: -1e9 }, q))); ctx.restore(); return h.halka; };
        return { sonuc, gizli: gizli.elips.length + gizli.olcek.length, gizliDg: geri._dg, halka: [halka({ kind: 'silah', value: k.indexOf(nadir) }), halka({ kind: 'zumrut', value: 1 }), halka({ kind: 'para', value: 5 })], pk: { x: pk.x, y: pk.y } };
      } finally { performance.now = orjNow; }
    }, { temiz });
    for (const { t, u, elips, olcek } of r.sonuc) {
      assert.ok(u && !u.gizli && u.yuk > 0, `${t} sn: uçmuyor`);
      // gölge elipsi yerdeki izdüşümde (pikap x + 1 + gx, y + 13 + gy); eski kod iniş noktasında (x + 1, y + 13) çiziyordu
      yakin(elips[0], r.pk.x + 1 + u.gx, 0.01, `${t} sn gölge x`); yakin(elips[1], r.pk.y + 13 + u.gy, 0.01, `${t} sn gölge y`);
      assert.ok(Math.hypot(elips[0] - (r.pk.x + 1), elips[1] - (r.pk.y + 13)) > 5, `${t} sn: gölge iniş noktasında`);
      // havadayken gölge küçülür (yere inmiş gölge en çok 9 × 1,18)
      assert.ok(elips[2] < 9 * 1.18 * (1 - 0.45 * Math.min(1, u.yuk)) + 1e-6, `${t} sn gölge küçülmüyor (${elips[2]})`);
      // pop ölçeği uçan gövdenin merkezinde (ilk çizim 0,1 sn'de: pop 0,1-0,48 sn arasında sürer)
      if (t < 0.38) { assert.ok(olcek, `${t} sn: pop yok`); yakin(olcek[0], r.pk.x + u.dx, 0.01, `${t} sn pop merkezi x`); yakin(olcek[1], r.pk.y + u.dy, 0.01, `${t} sn pop merkezi y`); }
    }
    assert.equal(r.gizli, 0, 'çıkmamış pikabın gölgesi ya da gövdesi çizildi');
    assert.equal(r.gizliDg, undefined, 'çıkmamış pikapta pop sayacı başladı');
    assert.ok(r.halka[0].includes(22), 'nadir silahta halka (r 22) yok'); assert.ok(r.halka[1].includes(17), 'zümrütte halka (r 17) yok');
    assert.equal(r.halka[2].length, 0, 'sıradan parada halka var');
  });

  await p.evaluate(() => endGame(false));
  await sina('sayfa hatası yok', async () => { assert.deepEqual(hatalar, []); });
} catch (e) {
  sonuclar.push(`✗ akış yarıda kaldı: ${e.message.split('\n')[0]}`);
} finally {
  await b.close();
  sunucu.close();
}
sonuclar.forEach((s) => console.log(s));
const kalan = sonuclar.filter((s) => s.startsWith('✗'));
assert.equal(kalan.length, 0, `${kalan.length} sınama başarısız`);
console.log(`TAMAM: ${sonuclar.length} sınama`);
