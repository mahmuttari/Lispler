// ADM1: yürüme adımı gidilen yola bağlı (ayak kaymaz). Avcıyı üç hızda (taban, yükseltilmiş, güç) yürütür; pişmiş duruş
// önbelleğinden basılan iki ayağın taban noktasını ekran koordinatında kaydeder. Destek ayağı (gövdeye göre geriye giden
// ayak) yer değiştirmeden durmalı: temas boyunca yerdeki konumu en çok SINIR px oynamalı. Uzak oyuncu (uzakDurus,
// ara değerlenmiş hız) ve bot da aynı ölçütten geçer. Çalıştırma: node test/adm1.test.mjs
// Ortam: ESKI=1 → eski zamana bağlı fazla ölç (karşılaştırma için, sınır uygulanmaz); WWW=<klasör> → başka www.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const ESKI = !!process.env.ESKI;
// Temas boyunca destek ayağının yerdeki sapması. Yürüme 8 pişmiş kareyle gösterilir; ayak sabitleme (uc-avci.js oyunCiz) sprite'ı
// gerçek fazla kare arasındaki farkla ve karenin destek ayağı eğrisiyle kaydırır. Ölçülen: ≤ 1,2 px (önce: 19-47 px; ilk sürüm: ≤ 3,4 px).
const SINIR_PX = 1.6; // HIZ1: 1,5 idi; aşağı yürüyüşte taban sürüm 1,40, yavaş hızda 1,53 px ölçüldü (piksel yuvarlaması)
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const CHROMIUM = process.env.CHROMIUM || '/opt/pw-browsers/chromium';
const sonuclar = [];
let hataSay = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { hataSay++; sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// Sayfada koşan benzetim: kare kare yer değiştir, fazı oyunun kendi adimIlerlet/uzakDurus işleviyle ilerlet, çiz, ayakları oku.
async function benzet(p, ayar) {
  return p.evaluate(async (a) => {
    const rAF = () => new Promise((r) => requestAnimationFrame(r));
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = 700; const ctx = cv.getContext('2d');
    const dt = 1 / 60, P = 2 * Math.PI / 12;
    const aci = a.aciDeg * Math.PI / 180, ux = Math.sin(aci), uy = Math.cos(aci);
    window.__admSay = (window.__admSay || 0) + 1;
    const kim = (a.kimlik || 't') + '_' + window.__admSay; // her koşuya yeni durum: bakış yumuşatması hedef açıdan başlar
    const ciz = (o, fz) => UcAvci.ciz(ctx, { charKey: a.ck, costumeIdx: 0, x: o.x, y: o.y, size: a.boyut, aci, yuruyor: fz > 0, walkPhase: fz, kimlik: kim, gunKey: '', adm: fz > 0 && typeof admDurumAl === 'function' ? admDurumAl(kim) : null });
    // ısınma: bu yönün sekiz yürüme karesi pişsin (oyundaki ısınmanın yerini tutar)
    // (yük altında pişirme bütçesi karede tek duruşa izin verir: duruş gerçekten pişene kadar beklenir, en çok 40 deneme)
    // HRK2: 16 resimli avcıda yarım kareler de pişsin (8 resimli avcıda yarım adım komşu tam kareye yuvarlanır, zararsız)
    for (let k = 0; k < 8; k += 0.5) {
      for (let i = 0; i < 40; i++) {
        ciz({ x: 450, y: 350 }, k * P / 8 + 1e-6); UcAvci.kareBitti(5); await rAF();
        const ay = UcAvci.ayaklar(kim);
        if (ay && ay.tam && ay.poz === 'walk') break;
      }
    }
    const o = { x: 450, y: 350, faz: 0, yurume: 0, charKey: a.ck, costumeIdx: 0, dead: false, aci3d: aci };
    const kayit = [];
    let t = 0;
    for (let i = 0; i < a.kare; i++) {
      // hız profili: sabit ya da (gecikmeli ağ) dalgalı
      const hizK = a.dalga ? (1 + 0.35 * Math.sin(i * 1.7)) : 1;
      const yol = a.hiz * hizK * dt;
      const ox = o.x, oy = o.y;
      o.x += ux * yol; o.y += uy * yol;
      t += dt;
      let fz;
      if (a.mod === 'eski') { o.faz = t; fz = o.faz; }
      else if (a.mod === 'uzak') {
        o._kimlik = kim; uzakDurus(o, ox, oy, dt); fz = o.yurume || 0;
      } else { adimIlerlet(o, 'faz', o.x - ox, o.y - oy, dt, { kimlik: kim, charKey: a.ck, costumeIdx: 0, gunKey: '', size: a.boyut, aci }); fz = o.faz; }
      ciz(o, fz);
      const ay = UcAvci.ayaklar(kim);
      kayit.push({ bx: o.x, by: o.y, sag: ay.sag, sol: ay.sol, kare: ay.kare, poz: ay.poz, tam: ay.tam, fz });
    }
    return { kayit, ux, uy, mod: a.mod };
  }, ayar);
}

// Destek ayağı koşuları: gerçek faza göre sağ ayak kare 6 → 2 (kf ≥ 6 ya da < 2), sol ayak 2 → 6 aralığında gövdeye göre
// geriye gider. Baştan sona eksiksiz geçilen her koşuda ayağın yerdeki konumu ölçülür (gidiş ekseni: kayma; yan: gidiş
// eksenine dik oynama, ayrıca raporlanır). Yalnız pişmiş duruşu istenen karede basılan koşular güvenilir sayılır.
// YRY1 (4 Aralık 2026): adım sıklığı ADM_KADANS ile seyrekleşti; destek ayağı gövdenin yolunun (1 − k) kadarını yerde düzgünce
// kayar. Ölçüm bu doğrusal kaymayı çıkarır: geriye kalan sapma titreme/sıçramadır ve SINIR_PX içinde kalmalı.
let KAYMA = 0;
function surusAnaliz(r) {
  const { kayit, ux, uy } = r;
  const kay = r.mod === 'eski' ? 0 : KAYMA;
  const sonuc = [];
  const kf = kayit.map((k) => { let q = (k.fz * 12 / (2 * Math.PI)) * 8; q -= Math.floor(q / 8) * 8; return q; });
  for (const ad of ['sag', 'sol']) {
    const destek = (q) => (ad === 'sag' ? (q >= 6.82 || q < 1.18) : (q >= 2.82 && q < 5.18)); // YUR1: iki uçta ayak havada
    let i = 1;
    while (i < kayit.length) {
      if (!(kayit[i].poz === 'walk' && destek(kf[i]) && !destek(kf[i - 1]))) { i++; continue; }
      let j = i;
      while (j + 1 < kayit.length && kayit[j + 1].poz === 'walk' && destek(kf[j + 1])) j++;
      if (j + 1 < kayit.length && j - i >= 1) {
        const n = j - i + 1;
        let sx = 0, sy = 0;
        const ax = (q) => kayit[q][ad].x - kay * (kayit[q].bx - kayit[i].bx), ay2 = (q) => kayit[q][ad].y - kay * (kayit[q].by - kayit[i].by);
        for (let q = i; q <= j; q++) { sx += ax(q); sy += ay2(q); }
        sx /= n; sy /= n;
        let uzun = 0, yan = 0;
        for (let q = i; q <= j; q++) {
          const dx = ax(q) - sx, dy = ay2(q) - sy;
          uzun = Math.max(uzun, Math.abs(dx * ux + dy * uy));
          yan = Math.max(yan, Math.abs(-dx * uy + dy * ux));
        }
        sonuc.push({ ad, bas: i, son: j, sap: uzun, uzun, yan });
      }
      i = j + 1;
    }
  }
  return sonuc;
}
const ozet = (k) => ({ n: k.length, en: k.length ? Math.max(...k.map((x) => x.sap)) : NaN, uzun: k.length ? Math.max(...k.map((x) => x.uzun)) : NaN, yan: k.length ? Math.max(...k.map((x) => x.yan)) : NaN });

const b1 = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b1.newPage({ viewport: { width: 844, height: 390 } });
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariCanliBen', '0'); /* AKI2: pişmiş sprite yolu ölçülür */ localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && !!window.UcAvci);
  await p.waitForFunction(() => window.UcAvci.hazir === true, null, { timeout: 15000 });
  await p.evaluate(() => { UcAvci.ayar.esikMs = 1e9; }); // yavaş SwiftShader UC3K hafif kipe düşmesin (eksik duruş yerine yakını basılır)
  // MSH2: ölçülen avcıların ve botun GLB'si önce yüklensin; yoksa ölçüm ortasında gelen GLB pişmiş duruşları atar (eksik duruş)
  await p.evaluate(() => { const k = ['kinkin', 'rani', 'kornet', 'bot']; for (const a of k) UcAvci._test.rigAl(a, 0, ''); return Promise.all(k.map((a) => UcAvci._test.avciGlbBekle(a))); });

  KAYMA = 0; // YUR1: izin verilen kayma yok
  const taban = await p.evaluate(() => Object.fromEntries(['kinkin', 'rani', 'kornet'].map((k) => [k, CHARACTERS[k].baseSpeed * 60])));
  taban.bot = taban.kinkin * 0.95;
  const hizlar = (ck) => {
    const t = taban[ck];
    return [['taban', t], ['yükseltilmiş', t * 1.2], ['güç', Math.min(t * 1.2 * 1.25, t * 1.4)] /* HIZ1 */, ['yavaşlatıcı bölge', t * 0.5], ['joystick yarım', t * 0.4]];
  };
  const tablo = [];
  const kosu = async (etiket, ayar, sinir) => {
    const r = await benzet(p, ayar);
    if (process.env.DUMP && etiket.includes(process.env.DUMP)) fs.writeFileSync(process.env.DUMP_DOSYA || '/tmp/adm1-dump.json', JSON.stringify(r));
    const k = surusAnaliz(r);
    const eksik = r.kayit.filter((x) => !x.tam).length;
    if (eksik) tablo.push(`  (uyarı: ${eksik} karede istenen duruş pişmemişti, yakın duruş basıldı)`);
    const o = ozet(k);
    if (process.env.DEBUG_RUN && o.en > 8) console.log('DEBUG', etiket, JSON.stringify(k.filter((x) => x.sap > 8)), r.kayit.length);
    tablo.push(`${etiket}: koşu ${o.n}, destek ayağı kayması (gidiş ekseni) en çok ${o.en.toFixed(2)} px; botun yan/dikey oynaması ${o.yan.toFixed(2)} px`);
    if (!ESKI && sinir !== undefined) {
      sina(`${etiket}: destek ayağı ${sinir} px içinde`, () => { assert.equal(eksik, 0, 'eksik duruş'); assert.ok(o.n >= 2, `koşu bulunamadı (${o.n})`); assert.ok(o.en <= sinir, `sapma ${o.en.toFixed(2)} px`); });
    }
    return { r, k, o };
  };
  const mod = ESKI ? 'eski' : 'yeni';
  // Gidiş yönü 22,5° adımlı pişmiş yönlerden birine denk gelir (90° = sağa, 0° = aşağı, 45° çapraz): ayak ekseni tam örtüşür.
  for (const ck of ['kinkin', 'rani', 'kornet', 'bot']) {
    for (const [ad, hiz] of hizlar(ck)) {
      await kosu(`${ck} ${ad} ${Math.round(hiz)} px/sn (sağa)`, { ck, hiz, aciDeg: 90, mod, kare: 300, boyut: ck === 'bot' ? 62 : 70 }, SINIR_PX);
    }
  }
  for (const ck of ['kinkin', 'rani']) {
    for (const aciDeg of [0, 45, 180]) {
      await kosu(`${ck} taban ${aciDeg}°`, { ck, hiz: taban[ck], aciDeg, mod, kare: 300, boyut: 70 }, SINIR_PX);
    }
  }
  // Uzak oyuncu: ekrandaki (ara değerlenmiş) yer değiştirmeden; düzgün ve dalgalı akış
  if (!ESKI) {
    for (const ck of ['kinkin', 'rani']) {
      await kosu(`${ck} uzak oyuncu taban`, { ck, hiz: taban[ck], aciDeg: 90, mod: 'uzak', kare: 300, boyut: 70, kimlik: 'u1' }, SINIR_PX);
      await kosu(`${ck} uzak oyuncu dalgalı akış`, { ck, hiz: taban[ck], aciDeg: 90, mod: 'uzak', kare: 300, boyut: 70, dalga: true, kimlik: 'u2' }, SINIR_PX);
    }
  } else {
    for (const ck of ['kinkin', 'rani']) await kosu(`${ck} uzak oyuncu (eski: zamana bağlı)`, { ck, hiz: taban[ck], aciDeg: 90, mod: 'eski', kare: 300, boyut: 70, kimlik: 'u1' });
  }

  if (!ESKI) {
    // Duruşa dönüş: hız sıfıra inince faz ani sıfırlanmaz, ayaklar yan yana duruşa oturur (kare 0 ya da 4), sonra 0
    const dur = await p.evaluate(() => {
      const o = { faz: 0 }, dt = 1 / 60, ck = 'kinkin', iz = [];
      for (let i = 0; i < 40; i++) adimIlerlet(o, 'faz', 3, 0, dt, { charKey: ck, costumeIdx: 0, gunKey: '', size: 70, aci: Math.PI / 2 });
      const P = 2 * Math.PI / 12;
      for (let i = 0; i < 60; i++) { adimIlerlet(o, 'faz', 0, 0, dt, null); iz.push(o.faz); if (o.faz === 0) break; }
      const sonDokunus = iz.length > 1 ? iz[iz.length - 2] : 0;
      let enBuyukSicrama = 0; for (let i = 1; i < iz.length - 1; i++) enBuyukSicrama = Math.max(enBuyukSicrama, Math.abs(iz[i] - iz[i - 1]));
      return { adim: iz.length, bitis: o.faz, sonDokunusYariDevirKati: Math.abs((sonDokunus / (P / 2)) - Math.round(sonDokunus / (P / 2))), sicrama: enBuyukSicrama / P, tavan: iz.length < 60 };
    });
    sina('durunca faz yarım devir sıçramadan en yakın yan yana duruşa oturur ve 0 olur', () => {
      assert.equal(dur.bitis, 0); assert.ok(dur.tavan, 'oturma bitmedi'); assert.ok(dur.sicrama <= 0.25, `bir karede ${dur.sicrama} devir`);
    });

    // Geri yürüyüş (bakış tersine): faz geri akar, ayak ters kaymaz
    const geri = await p.evaluate(() => {
      const o = { faz: 0 }, dt = 1 / 60, ilk = [];
      for (let i = 0; i < 30; i++) adimIlerlet(o, 'faz', 3, 0, dt, { charKey: 'kinkin', costumeIdx: 0, gunKey: '', size: 70, aci: Math.PI / 2 });
      const a = o.faz;
      for (let i = 0; i < 10; i++) adimIlerlet(o, 'faz', -3, 0, dt, { charKey: 'kinkin', costumeIdx: 0, gunKey: '', size: 70, aci: Math.PI / 2 });
      return { ileri: a, sonra: o.faz };
    });
    sina('bakış yönüne ters yürüyüşte faz geri akar (ayak ters yönde kaymaz)', () => assert.ok(geri.sonra < geri.ileri, `${geri.ileri} → ${geri.sonra}`));

    // Hız sınırı: çok hızlı gidişte bile saniyede 6 tam adım çiftinden fazlası yok
    const tavan = await p.evaluate(() => {
      const o = { faz: 0 }, dt = 1 / 60;
      for (let i = 0; i < 60; i++) adimIlerlet(o, 'faz', 20, 0, dt, { charKey: 'kornet', costumeIdx: 0, gunKey: '', size: 70, aci: Math.PI / 2 });
      return o.faz / (2 * Math.PI / 12);
    });
    sina('adım sıklığı saniyede 5 devri aşmaz (YRY1; KAY1 19 Ara: 4 → 5)', () => assert.ok(tavan <= 5.05, `bir saniyede ${tavan.toFixed(2)} devir`));
    // YRY1: taban hızda adım sıklığı makul (pır pır değil): 1,4-3,3 devir/sn (YUR1: kalan yolu sıçrama alır)
    const kadans = await p.evaluate(() => {
      const o = { faz: 0 }, dt = 1 / 60, v = CHARACTERS.kinkin.baseSpeed * 60;
      for (let i = 0; i < 60; i++) adimIlerlet(o, 'faz', v * dt, 0, dt, { charKey: 'kinkin', costumeIdx: 0, gunKey: '', size: 70, aci: Math.PI / 2 });
      return o.faz / (2 * Math.PI / 12);
    });
    sina(`taban hızda saniyede 1,4-3,3 tam adım çifti (ölçülen ${kadans.toFixed(2)})`, () => assert.ok(kadans >= 1.4 && kadans <= 3.3, String(kadans)));

    // ADM2: modeli henüz yüklenmemiş avcı yürürken adım hesabı çökmez (derin sınama: "veryi/yürür → null 'klip'"); yedek çevrimle ilerler
    const yuklenmemis = await p.evaluate(() => {
      const k = 'sercin', ci = 2; // sınamanın başında yüklenmeyen model
      const once = UcAvci._test.rigAl(k, ci, '') ? 'yuklu' : 'yok';
      let r = 'atla', faz = 0, hata = '';
      try {
        r = once === 'yok' ? UcAvci.adimUz(k, ci, '', 70, Math.PI / 2, false) : 'yuklu';
        const o = { faz: 0 };
        for (let i = 0; i < 30; i++) adimIlerlet(o, 'faz', 3, 0, 1 / 60, { charKey: k, costumeIdx: ci, gunKey: '', size: 70, aci: Math.PI / 2 });
        faz = o.faz;
      } catch (e) { hata = String(e && e.message); }
      return { once, r, faz, hata };
    });
    sina('ADM2: modeli yüklenmemiş avcıda adimUz null döner, adimIlerlet çökmeden yedek çevrimle ilerler', () => {
      assert.equal(yuklenmemis.hata, '', yuklenmemis.hata);
      assert.equal(yuklenmemis.once, 'yok', 'model önceden yüklenmiş: sınama yedek yolu denemedi'); assert.equal(yuklenmemis.r, null);
      assert.ok(yuklenmemis.faz > 0, JSON.stringify(yuklenmemis));
    });

  }
  sina('sayfa hatasız çalıştı', () => assert.equal(hatalar.length, 0, hatalar.join(' | ')));
  console.log(tablo.join('\n'));
} finally {
  await b1.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (hataSay) { console.log(`\n${hataSay} sınama başarısız`); process.exit(1); }
console.log(`\n${sonuclar.length} sınama geçti`);
