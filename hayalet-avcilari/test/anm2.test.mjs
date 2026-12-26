// ANM2: parçalı canlı objeler (leylek yuvası, yel değirmeni, parti 1-3). Çalıştırma: node test/anm2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
const sonuc = [];
const sina = (ad, ok, ek = '') => { sonuc.push(`${ok ? '✓' : '✗'} ${ad} ${ek}`); if (!ok) process.exitCode = 1; };
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { window.GORSEL_HEPSI = true; /* YUK1: bu test bütün resimleri açılışta yükler */ localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof engelleriCiz === 'function' && typeof objeParcaCiz === 'function');

  // Sayfa tarafı yardımcıları
  await p.evaluate(() => {
    window.__pn0 = performance.now.bind(performance);
    window.__kur = (ulke) => {
      startGame(); game.paused = true; game.running = false; game.spawnTimer = 1e9; game.bot = null;
      game.ghosts = []; game.pickups = []; game.projectiles = []; game.enemyProjectiles = []; game.effects = [];
      game.walls = game.walls.slice(0, 4); game.waters = []; game.spikes = []; game.lavas = [];
      // 'PL1' = ulke-PL-1 (obje1, Wawel ejderi); PL ve IN obje2 (leylek yuvası, tavus); FR = ulke-FR-1 (parçasız canlı obje)
      // Parti 2: ZA, KE2, MG, CA = obje2 (penguen, flamingo, lemur, kunduz); KE1 = ulke-KE-1 (zürafa, obje1); T5 = tema5-obje1 (yavru ejder, tema 4)
      const tema = ({ PL1: 'PL', KE2: 'KE', KE1: 'KE', T5: 4 })[ulke] ?? ulke;
      // Parti 3: CN (panda) ve ID (Komodo) obje1; PE, MX, BD, ET, SD, CI obje2
      const tur = ['PL', 'IN', 'ZA', 'KE2', 'MG', 'CA', 'PE', 'MX', 'BD', 'ET', 'SD', 'CI'].includes(ulke) ? 'obje2' : 'obje1';
      const o = { x: game.player.x + 40, y: game.player.y - 150, w: 120, h: 150 };
      objeKutusuUydur(o, tur, tema); engelOlustur(o, tur, tema, 1234);
      game.walls.push(o);
      game.camera.x = game.player.x - game.W / 2; game.camera.y = game.player.y - game.H / 2 - 40;
      window.__o = o; performance.now = window.__pn0; engelOnbellegiSil(); engelResmi(o);
      return o;
    };
    window.__anahtar = (o) => (typeof o.tema === 'number' ? 'tema' + (o.tema + 1) + '-' + o.tur : o.tur === 'obje1' ? 'ulke-' + o.tema + '-1' : 'ulke-' + o.tema + '-2');
    window.__zamanU = (o, u) => {
      const P = OBJE_PARCA[window.__anahtar(o)] || { sure: 1.6 };
      const h = (o.tohum >>> 0) || 0x9e3779b9, periyot = 4 + ((h % 997) / 997) * 4, faz = (((h >>> 10) % 997) / 997) * periyot;
      const bas = 3 * periyot - faz;
      return u < 0 ? bas + P.sure + 0.5 : bas + u * P.sure;
    };
    window.__oz = (c, x, y, w, h) => {
      const cw = c.canvas.width, ch = c.canvas.height;
      x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
      if (x < 0) { w += x; x = 0; } if (y < 0) { h += y; y = 0; }
      if (x + w > cw) w = cw - x; if (y + h > ch) h = ch - y;
      if (w <= 0 || h <= 0) return 0;
      const d = c.getImageData(x, y, w, h).data; let hs = 0;
      for (let i = 0; i < d.length; i += 4) hs = (hs * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3]) | 0;
      return hs;
    };
    window.__cizO = (o, u, zaman) => {
      window.gorselKucuk = () => null;
      const cv = document.createElement('canvas'); cv.width = 600; cv.height = 600;
      const c = cv.getContext('2d'); c.translate(300 - o.x, 400 - o.y);
      const od = c.drawImage.bind(c), kayit = [];
      const ad = (im) => { if (im === engelResmi(o).c) return 'onbellek'; if (im === engelResmi(o).taban) return 'taban'; for (const k of Object.keys(GORSEL)) if (GORSEL[k] === im) return k; return 'bilinmiyor'; };
      c.drawImage = (im, ...a) => { kayit.push(ad(im)); return od(im, ...a); };
      const r = objeParcaCiz(c, o, objeParcaHazir(window.__anahtar(o)), u, zaman);
      const Y = o.bicim._objeYerlesim, T = Y && Y.taban;
      let oz = null;
      if (T) {
        const X = 300 + T[0], Yy = 400 + T[1], W = T[2], H = T[3];
        oz = { alt60: __oz(c, X, Yy + 0.4 * H, W, 0.6 * H),
               ust: __oz(c, X - 0.2 * W, Yy - 0.6 * H, W * 1.4, 1.0 * H),
               alt25: __oz(c, X, Yy + 0.75 * H, W, 0.25 * H),          // alt %25 (parti 1 parçaları oraya inmez)
           altYari: __oz(c, X, Yy + 0.62 * H, W, 0.38 * H),
               parca: __oz(c, X - 0.2 * W, Yy - 0.6 * H, W * 1.4, 1.35 * H), // parti 2: tabanın üstü ve %75'ine kadar (parçalar daha aşağıya iner)
               alt20: __oz(c, X, Yy + 0.8 * H, W, 0.2 * H),
               tumu: __oz(c, 0, 0, 600, 600) };
      }
      return { kayit, r, oz, T };
    };
    window.__ciz = (ulke, u, zaman) => { const o = __kur(ulke); return __cizO(o, u, zaman); };
    window.__golge = (ulke) => {
      const o = __kur(ulke); const w = o.w, h = o.h;
      const nk = [[w / 2, 0], [w / 2, h], [0, h / 2], [w, h / 2]];
      const yeni = () => { const cv = document.createElement('canvas'); cv.width = 700; cv.height = 700; const c = cv.getContext('2d'); c.translate(300, 400); return c; };
      const al = (c) => nk.map(([x, y]) => c.getImageData(300 + Math.round(x), 400 + Math.round(y), 1, 1).data[3]);
      const g = yeni(); g.drawImage = () => {}; engelBoya(g, o);
      const Y = o.bicim._objeYerlesim, P = objeParcaHazir(window.__anahtar(o));
      const r = yeni();
      if (Y.taban) r.drawImage(gorsel(P.taban), Y.taban[0], Y.taban[1], Y.taban[2], Y.taban[3]);
      else r.drawImage(gorsel(window.__anahtar(o)), Y.kayit[0][0], Y.kayit[0][1], Y.kayit[0][2], Y.kayit[0][3]);
      return { golge: al(g), resim: al(r), parcali: !!Y.taban };
    };
    window.__yedek = () => {
      const o = __kur('PL'); const k = 'pr-ulke-PL-2-bas', sakla = GORSEL[k]; delete GORSEL[k];
      let hata = null;
      try { engelOnbellegiSil(); render(); } catch (e) { hata = e.message; }
      const Y = o.bicim._objeYerlesim, durum = objeParcaDurum(o, __zamanU(o, 0.5)), hazirNull = objeParcaHazir('ulke-PL-2') === null;
      GORSEL[k] = sakla; engelOnbellegiSil();
      return { hata, tabanVar: !!(Y && Y.taban), kayitVar: !!(Y && Y.kayit && Y.kayit[0]), durum, hazirNull };
    };
    window.__gorsel8 = (ulke) => {
      const o = __kur(ulke);
      const imza = () => JSON.stringify([o.x, o.y, o.w, o.h, engelCarpisir(game.walls, o.x + o.w / 2, o.y + o.h / 2, 5), engelCarpisir(game.walls, o.x + 10, o.y + 10, 5), engelCarpisir(game.walls, o.x + o.w - 10, o.y + 10, 5), engelCarpisir(game.walls, o.x + o.w / 2, o.y + o.h - 10, 5), engelCarpisir(game.walls, o.x - 40, o.y - 40, 5)]);
      const once = imza();
      for (const u of [-1, 0.5, null]) __cizO(o, u, u === null ? 0 : __zamanU(o, u));
      return { once, sonra: imza() };
    };
    window.__kare = (ulke, u) => {
      const o = __kur(ulke); const t = __zamanU(o, u);
      performance.now = () => t * 1000;
      let hata = null, oz = 0;
      try { render(); const c = game.ctx; oz = __oz(c, o.x - game.camera.x - 60, o.y - game.camera.y - 130, o.w + 120, o.h + 180); } catch (e) { hata = e.message; }
      performance.now = window.__pn0;
      return { hata, oz };
    };
    window.__cizU = (ulke, u) => { const o = __kur(ulke); return __cizO(o, u, u === null ? 0 : __zamanU(o, u)); };
    window.__cizZ = (ulke, u, dt) => { const o = __kur(ulke); return __cizO(o, u, __zamanU(o, -1) + dt); };
    // Eski durağan resmin çizilen kutusu (objeKutusuUydur sonrası kutu x 1.15, alt-orta) ve kompozitin piksel sınırı (nesne yerel koordinatı)
    window.__kutu = (ulke, u, dt) => {
      const o = __kur(ulke); window.gorselKucuk = () => null;
      const im = gorsel(window.__anahtar(o)), w = o.w, h = o.h;
      const tw = w * 1.15, th = h * 1.15, alt = h + 4, os = Math.min(tw / im.naturalWidth, th / im.naturalHeight), dw = im.naturalWidth * os, dh = im.naturalHeight * os;
      const eski = [w / 2 - dw / 2, alt - dh, dw, dh];
      const cv = document.createElement('canvas'); cv.width = 800; cv.height = 800;
      const c = cv.getContext('2d'); c.translate(300 - o.x, 300 - o.y);
      const zaman = u === null ? 0 : __zamanU(o, u) + (dt || 0);
      objeParcaCiz(c, o, objeParcaHazir(window.__anahtar(o)), u, zaman);
      const d = c.getImageData(0, 0, 800, 800).data; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let y = 0; y < 800; y++) for (let x = 0; x < 800; x++) if (d[(y * 800 + x) * 4 + 3] > 80) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } // gölge (alfa <= 56) sayılmaz
      const Y = o.bicim._objeYerlesim;
      return { eski, kayit0: Y.kayit[0], taban: Y.taban, piksel: [x0 - 300, y0 - 300, x1 + 1 - 300, y1 + 1 - 300] };
    };
    // E3a: 12 sn'lik oyun karesi dizisi (0,1 sn adım): an-* kare çizimi sayısı ve canliSes çağrı sayısı
    window.__sure = (ulke) => {
      const o = __kur(ulke); const ctx = game.ctx, od = ctx.drawImage.bind(ctx);
      const an = new Set(Object.keys(GORSEL).filter((k) => k.startsWith('an-')).map((k) => GORSEL[k]));
      let anCizim = 0, ses = 0; const eskiSes = audio.canliSes;
      ctx.drawImage = (im, ...a) => { if (an.has(im)) anCizim++; return od(im, ...a); };
      audio.canliSes = () => { ses++; };
      let hata = null;
      try { const t0 = __zamanU(o, -1); for (let i = 0; i < 120; i++) { performance.now = () => (t0 + i * 0.1) * 1000; engelOnbellegiSil(); render(); } } catch (e) { hata = e.message; }
      ctx.drawImage = od; audio.canliSes = eskiSes; performance.now = window.__pn0;
      return { anCizim, ses, hata };
    };
    // Genel yedek denetimi: nesnenin ilk parça resmi silinir, oyunun kendi çizim yolu denenir
    window.__yedekGenel = (ulke) => {
      const o = __kur(ulke); const anahtar = window.__anahtar(o), k = OBJE_PARCA[anahtar].parcalar[0].im, sakla = GORSEL[k]; delete GORSEL[k];
      let hata = null;
      try { engelOnbellegiSil(); render(); } catch (e) { hata = e.message; }
      const Y = o.bicim._objeYerlesim, hazirNull = objeParcaHazir(anahtar) === null;
      GORSEL[k] = sakla; engelOnbellegiSil();
      return { hata, hazirNull, tabanVar: !!(Y && Y.taban) };
    };
    window.__durum = (ulke) => { const o = __kur(ulke); return objeParcaDurum(o, 5); };
    window.__ses = (ulke) => { const o = __kur(ulke); try { canliObjeSesi(o, null, true, 5); return null; } catch (e) { return e.message; } };
  });

  // Resimler yüklensin
  const P3_RESIMLER = ['pr-ulke-CN-1-kol', 'pr-ulke-PE-2-kulak', 'pr-ulke-MX-2-solungac-sol', 'pr-ulke-MX-2-solungac-sag', 'pr-ulke-BD-2-kuyruk', 'pr-ulke-ID-1-dil', 'pr-ulke-ET-2-kol', 'pr-ulke-SD-2-bas', 'pr-ulke-CI-2-hortum', 'pr-ulke-CI-2-hortum-kalkik',
    ...['CN-1', 'PE-2', 'MX-2', 'BD-2', 'ID-1', 'ET-2', 'SD-2', 'CI-2'].flatMap((k) => ['pr-ulke-' + k + '-taban', 'ulke-' + k])];
  await p.waitForFunction((P3_RESIMLER) => !!gorsel('pr-ulke-PL-2-bas') && !!gorsel('pr-ulke-ES-1-pervane') && !!gorsel('ulke-PL-2') && !!gorsel('ulke-FR-1') && !!gorsel('pr-ulke-PL-1-alev') && !!gorsel('pr-ulke-BR-1-kanat-acik') && !!gorsel('pr-ulke-IN-2-kuyruk-acik') && !!gorsel('pr-ulke-ZA-2-yuzgec-sag') && !!gorsel('pr-ulke-KE-2-boyun') && !!gorsel('pr-ulke-MG-2-kuyruk') && !!gorsel('pr-ulke-CA-2-kuyruk') && !!gorsel('pr-ulke-KE-1-bas') && !!gorsel('pr-tema5-obje1-kanat-sag') && P3_RESIMLER.every((k) => !!gorsel(k)), P3_RESIMLER, { timeout: 30000 });

  // Parçalı objeler: leylek yuvası, değirmen ve parti 1 (ejder, ara papağanı, tavus)
  const PARTI2 = ['ZA', 'KE2', 'MG', 'CA', 'KE1', 'T5'];
  // Parti 3: panda (kol), lama (kulak), aksolotl (solungaçlar), kaplan (kuyruk), Komodo (dil), gelada (kol), deve (baş), fil (hortum)
  const PARTI3 = ['CN', 'PE', 'MX', 'BD', 'ID', 'ET', 'SD', 'CI'];
  const PARCALI = ['PL', 'ES', 'PL1', 'BR', 'IN', ...PARTI2, ...PARTI3];

  // 1. Pencere içi kaynak listeleri
  // Dinlenmede (u null ya da pencere dışı) pişmiş kompozit TEK resim ('onbellek'); animasyonda gölge + taban ('taban') ve parçalar.
  // Değirmende pervane sürekli döndüğünden yalnız hareketi azaltta tek resim.
  const PLP = 'pr-ulke-PL-2-', ESP = 'pr-ulke-ES-1-pervane';
  const bekleyenKaynaklar = {
    PL: { '0.5': ['taban', PLP + 'kanat-arka', PLP + 'govde', PLP + 'bas', PLP + 'kanat-on'], '-1': ['onbellek'], 'null': ['onbellek'] },
    ES: { '0.5': ['taban', ESP, ESP], '-1': ['taban', ESP, ESP], 'null': ['onbellek'] },
    // Parti 1: dinlenmede kapalı parça pişmiş kompozitte; pencerede orta anda yalnız açık/alev parçası görünür (kapalı olan alfa 0)
    PL1: { '0.5': ['taban', 'pr-ulke-PL-1-alev'], '-1': ['onbellek'], 'null': ['onbellek'] },
    BR: { '0.5': ['taban', 'pr-ulke-BR-1-kanat-acik'], '-1': ['onbellek'], 'null': ['onbellek'] },
    IN: { '0.5': ['taban', 'pr-ulke-IN-2-kuyruk-acik'], '-1': ['onbellek'], 'null': ['onbellek'] },
    // Parti 2: parçalar dinlenmede de hep görünür (alfa 1), pencerede taban + bütün parçalar ayrı çizilir
    ZA: { '0.5': ['taban', 'pr-ulke-ZA-2-yuzgec-sol', 'pr-ulke-ZA-2-yuzgec-sag'], '-1': ['onbellek'], 'null': ['onbellek'] },
    KE2: { '0.5': ['taban', 'pr-ulke-KE-2-boyun'], '-1': ['onbellek'], 'null': ['onbellek'] },
    MG: { '0.5': ['taban', 'pr-ulke-MG-2-kuyruk'], '-1': ['onbellek'], 'null': ['onbellek'] },
    CA: { '0.5': ['taban', 'pr-ulke-CA-2-kuyruk'], '-1': ['onbellek'], 'null': ['onbellek'] },
    KE1: { '0.5': ['taban', 'pr-ulke-KE-1-bas'], '-1': ['onbellek'], 'null': ['onbellek'] },
    T5: { '0.5': ['taban', 'pr-tema5-obje1-kanat-sol', 'pr-tema5-obje1-kanat-sag'], '-1': ['onbellek'], 'null': ['onbellek'] },
    // Parti 3: dinlenmede parça (kol, kulak, solungaç, kuyruk, baş, inik hortum) pişmiş kompozitte; dil ve kalkık hortum yalnız pencerede
    CN: { '0.5': ['taban', 'pr-ulke-CN-1-kol'], '-1': ['onbellek'], 'null': ['onbellek'] },
    PE: { '0.5': ['taban', 'pr-ulke-PE-2-kulak'], '-1': ['onbellek'], 'null': ['onbellek'] },
    MX: { '0.5': ['taban', 'pr-ulke-MX-2-solungac-sol', 'pr-ulke-MX-2-solungac-sag'], '-1': ['onbellek'], 'null': ['onbellek'] },
    BD: { '0.5': ['taban', 'pr-ulke-BD-2-kuyruk'], '-1': ['onbellek'], 'null': ['onbellek'] },
    ID: { '0.5': ['taban', 'pr-ulke-ID-1-dil'], '-1': ['onbellek'], 'null': ['onbellek'] },
    ET: { '0.5': ['taban', 'pr-ulke-ET-2-kol'], '-1': ['onbellek'], 'null': ['onbellek'] },
    SD: { '0.5': ['taban', 'pr-ulke-SD-2-bas'], '-1': ['onbellek'], 'null': ['onbellek'] },
    CI: { '0.5': ['taban', 'pr-ulke-CI-2-hortum-kalkik'], '-1': ['onbellek'], 'null': ['onbellek'] }
  };
  for (const ulke of PARCALI) {
    for (const [uStr, beklenen] of Object.entries(bekleyenKaynaklar[ulke])) {
      const u = uStr === 'null' ? null : Number(uStr);
      const { kayit, r } = await p.evaluate(([u, ulke]) => window.__cizU(ulke, u), [u, ulke]);
      const onbellekSayisi = kayit.filter(k => k === 'onbellek').length;
      const bilinmiyorVar = kayit.some(k => k === 'bilinmiyor');
      const anVar = kayit.some(k => k.startsWith('an-'));
      sina(`${ulke} u=${uStr} kaynak listesi`, JSON.stringify(kayit) === JSON.stringify(beklenen), `beklenen=${JSON.stringify(beklenen)} elde=${JSON.stringify(kayit)}`);
      sina(`${ulke} u=${uStr} tek önbellek/taban resmi`, kayit.filter(k => k === 'onbellek' || k === 'taban').length === 1, `sayi=${onbellekSayisi}`);
      sina(`${ulke} u=${uStr} bilinmiyor yok`, !bilinmiyorVar, '');
      sina(`${ulke} u=${uStr} an- yok`, !anVar, '');
      sina(`${ulke} u=${uStr} r===true`, r === true, `r=${r}`);
    }
  }

  // 2. Kare dizisi yolu koddan kalktı (parti 3): objeAnimKare / objeAnimCiz yok; an-* kaynağı 1. bölümde hiçbir çağrıda görünmez
  {
    const t = await p.evaluate(() => [typeof objeAnimKare, typeof objeAnimCiz]);
    sina('objeAnimKare/objeAnimCiz koddan kalktı', JSON.stringify(t) === '["undefined","undefined"]', JSON.stringify(t));
  }

  // 3. Pencere dışı çağrı sayıları (zaten 1'de kontrol edildi, uzunluk yeterli)
  for (const ulke of PARCALI) {
    const { kayit } = await p.evaluate((ulke) => window.__cizU(ulke, -1), ulke);
    const beklenenUzunluk = ulke === 'ES' ? 3 : 1;
    sina(`${ulke} u=-1 çağrı sayısı`, kayit.length === beklenenUzunluk, `elde=${kayit.length} beklenen=${beklenenUzunluk}`);
  }

  // 4. Yalnız parçalar oynar (bölge özetleri)
  // PL: u=0.2 vs u=0.5 -> alt60 aynı, ust farklı
  const pl1 = await p.evaluate(() => window.__cizU('PL', 0.2));
  const pl2 = await p.evaluate(() => window.__cizU('PL', 0.5));
  sina('PL alt60 sabit', pl1.oz.alt60 === pl2.oz.alt60, `alt60_0.2=${pl1.oz.alt60} alt60_0.5=${pl2.oz.alt60}`);
  sina('PL ust değişir', pl1.oz.ust !== pl2.oz.ust, `ust_0.2=${pl1.oz.ust} ust_0.5=${pl2.oz.ust}`);

  // ES: dt=0 vs dt=1.3 (u=-1 bazlı) -> ust farklı, altYari aynı
  const es1 = await p.evaluate(() => window.__cizZ('ES', -1, 0));
  const es2 = await p.evaluate(() => window.__cizZ('ES', -1, 1.3));
  sina('ES ust değişir (dt)', es1.oz.ust !== es2.oz.ust, `ust_0=${es1.oz.ust} ust_1.3=${es2.oz.ust}`);
  sina('ES altYari sabit (dt)', es1.oz.altYari === es2.oz.altYari, `altYari_0=${es1.oz.altYari} altYari_1.3=${es2.oz.altYari}`);

  // Parti 1: yalnız parçalar oynar (taban alt %25 aynı, parça bölgesi farklı)
  for (const ulke of ['PL1', 'BR', 'IN']) {
    const x1 = await p.evaluate((u) => window.__cizU(u, 0.2), ulke), x2 = await p.evaluate((u) => window.__cizU(u, 0.5), ulke);
    sina(`${ulke} alt %25 sabit`, x1.oz.alt25 === x2.oz.alt25, `${x1.oz.alt25} / ${x2.oz.alt25}`);
    sina(`${ulke} parça bölgesi değişir`, x1.oz.ust !== x2.oz.ust, `${x1.oz.ust} / ${x2.oz.ust}`);
  }

  // Parti 2-3: yalnız parçalar oynar (taban alt %20 aynı, parça bölgesi farklı)
  for (const ulke of [...PARTI2, ...PARTI3]) {
    const x1 = await p.evaluate((u) => window.__cizU(u, 0.2), ulke), x2 = await p.evaluate((u) => window.__cizU(u, 0.5), ulke);
    sina(`${ulke} alt %20 sabit`, x1.oz.alt20 === x2.oz.alt20, `${x1.oz.alt20} / ${x2.oz.alt20}`);
    sina(`${ulke} parça bölgesi değişir`, x1.oz.parca !== x2.oz.parca, `${x1.oz.parca} / ${x2.oz.parca}`);
  }

  // 5. Parça yokken yedek
  const yedek = await p.evaluate(() => window.__yedek());
  sina('Yedek hata yok', yedek.hata === null, `hata=${yedek.hata}`);
  sina('Yedek tabanVar false', yedek.tabanVar === false, `tabanVar=${yedek.tabanVar}`);
  sina('Yedek kayitVar true', yedek.kayitVar === true, `kayitVar=${yedek.kayitVar}`);
  sina('Yedek durum null', yedek.durum === null, `durum=${JSON.stringify(yedek.durum)}`);
  sina('Yedek hazirNull true', yedek.hazirNull === true, `hazirNull=${yedek.hazirNull}`);
  // Parti 1: bir parça resmi eksikse eski durağan resim (kare dizisi de yok), hata yok
  for (const ulke of ['PL1', 'BR', 'IN', ...PARTI2, ...PARTI3]) {
    const y = await p.evaluate((u) => window.__yedekGenel(u), ulke);
    sina(`${ulke} parça eksik: yedek`, y.hata === null && y.hazirNull && !y.tabanVar, JSON.stringify(y));
  }
  // Normal döndü
  const plNormal = await p.evaluate(() => window.__cizU('PL', 0.5));
  sina('PL normal dönüş çağrı sayısı 5', plNormal.kayit.length === 5, `elde=${plNormal.kayit.length}`);

  // 6. Dikdörtgen yok (gölge/resim alfa)
  let sinananNokta = 0;
  for (const ulke of ['PL', 'FR', 'PL1', 'BR', 'IN', ...PARTI2, ...PARTI3]) {
    const { golge, resim, parcali } = await p.evaluate((ulke) => window.__golge(ulke), ulke);
    let sifirResimSayisi = 0, golgeKucukSayisi = 0;
    for (let i = 0; i < 4; i++) {
      if (resim[i] === 0) {
        sifirResimSayisi++;
        if (golge[i] <= 2) golgeKucukSayisi++;
      }
    }
    // MG, MX, SD, CI: resim dört kenar ortasını da kaplar (sıfır nokta beklenir)
    sina(`${ulke} resim alfa 0 nokta sayısı >=?`, sifirResimSayisi >= (ulke === 'FR' ? 2 : ['MG', 'MX', 'SD', 'CI'].includes(ulke) ? 0 : 1), `sifirResim=${sifirResimSayisi} golgeKucuk=${golgeKucukSayisi} golge=${JSON.stringify(golge)} resim=${JSON.stringify(resim)}`);
    sinananNokta += sifirResimSayisi;
    sina(`${ulke} gölge alfa <=2 (resim 0 olanlarda)`, golgeKucukSayisi === sifirResimSayisi, `golgeKucuk=${golgeKucukSayisi} sifirResim=${sifirResimSayisi}`);
    sina(`${ulke} parcali bayrağı`, parcali === (ulke !== 'FR'), `parcali=${parcali}`);
  }

  sina('kenar orta noktalarından en az 3 tanesi resimsiz (sınanabilir)', sinananNokta >= 3, `sinanan=${sinananNokta}`);

  // 7. Az hareket (reducedMotion reduce): pencere açılmaz, parçalar dinlenme pozunda, pervane sabit
  await p.emulateMedia({ reducedMotion: 'reduce' });
  for (const ulke of PARCALI) {
    const durum = await p.evaluate((ulke) => window.__durum(ulke), ulke);
    sina(`${ulke} reducedMotion objeParcaDurum null`, durum === null, `durum=${JSON.stringify(durum)}`);
  }
  // PL çağrı sayısı null
  const plNull = await p.evaluate(() => window.__cizU('PL', null));
  sina('PL u=null çağrı sayısı 1', plNull.kayit.length === 1, `elde=${plNull.kayit.length}`);
  // ES çağrı sayısı null
  const esNull = await p.evaluate(() => window.__cizU('ES', null));
  sina('ES u=null çağrı sayısı 1', esNull.kayit.length === 1, `elde=${esNull.kayit.length}`);
  // Ses hatası yok
  for (const ulke of PARCALI) {
    const sesHata = await p.evaluate((ulke) => window.__ses(ulke), ulke);
    sina(`${ulke} canliObjeSesi hata yok`, sesHata === null, `hata=${sesHata}`);
  }
  // ES tumu aynı (dt=0 vs dt=7, u=null)
  const esNull1 = await p.evaluate(() => window.__cizZ('ES', null, 0));
  const esNull2 = await p.evaluate(() => window.__cizZ('ES', null, 7));
  sina('ES reducedMotion tumu sabit', esNull1.oz.tumu === esNull2.oz.tumu, `tumu_0=${esNull1.oz.tumu} tumu_7=${esNull2.oz.tumu}`);

  await p.emulateMedia({ reducedMotion: 'no-preference' });

  // 9. Dinlenme pozunda kompozit (taban + parçalar, gölge hariç) eski resmin çizilen kutusunun içinde (+-2 px)
  for (const ulke of PARCALI) {
    const r = await p.evaluate((ulke) => window.__kutu(ulke, null), ulke);
    const [ex, ey, ew, eh] = r.eski, [k0, k1, k2, k3] = r.kayit0, [px0, py0, px1, py1] = r.piksel;
    // LAV3a: kenarı dağıtılan resimlerde (DAGINIK_RESIM: IN-2, KE-2, MX-2) kenar parçaları yanlara ve alta serpilir: 14 px pay
    const pay = ['IN', 'KE2', 'MX'].includes(ulke) ? 14 : 2;
    const ic = (x0, y0, x1, y1) => x0 >= ex - pay && y0 >= ey - 2 && x1 <= ex + ew + pay && y1 <= ey + eh + pay;
    sina(`${ulke} dinlenme: kayit[0] eski kutunun içinde`, ic(k0, k1, k0 + k2, k1 + k3), `eski=${JSON.stringify(r.eski.map(Math.round))} kayit0=${JSON.stringify(r.kayit0.map(Math.round))}`);
    sina(`${ulke} dinlenme: çizilen piksel sınırı eski kutunun içinde`, ic(px0, py0, px1, py1), `piksel=${JSON.stringify(r.piksel)}`);
  }

  // 10. Animasyon penceresinde taşma: leylekte üstten en çok kutu yüksekliğinin %10'u, yanlardan %15'i; değirmende kutu içinde
  {
    for (const ulke of ['PL', 'PL1', 'BR', 'IN', ...PARTI2, ...PARTI3]) {
      let enUst = 1e9, enSol = 1e9, enSag = -1e9, eskiK = null;
      for (const u of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
        const r = await p.evaluate(([ul, u]) => window.__kutu(ul, u), [ulke, u]);
        eskiK = r.eski; enUst = Math.min(enUst, r.piksel[1]); enSol = Math.min(enSol, r.piksel[0]); enSag = Math.max(enSag, r.piksel[2]);
      }
      const [ex, ey, ew, eh] = eskiK;
      sina(`${ulke} pencere: üst taşma <= %10 kutu yüksekliği`, enUst >= ey - 0.10 * eh - 2, `en üst=${enUst.toFixed(1)} sınır=${(ey - 0.10 * eh).toFixed(1)}`);
      sina(`${ulke} pencere: yan taşma <= %15 kutu genişliği`, enSol >= ex - 0.15 * ew - 2 && enSag <= ex + ew + 0.15 * ew + 2, `sol=${enSol.toFixed(1)} sağ=${enSag.toFixed(1)} kutu=${ex.toFixed(1)}..${(ex + ew).toFixed(1)}`);
    }
    let tasan = 0;
    for (const dt of [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 3.1, 5.3]) {
      const r = await p.evaluate((dt) => window.__kutu('ES', -1, dt), dt);
      const [fx, fy, fw, fh] = r.eski, [a0, b0, a1, b1] = r.piksel;
      if (a0 < fx - 2 || b0 < fy - 2 || a1 > fx + fw + 2 || b1 > fy + fh + 2) tasan++;
    }
    sina('ES pervane her zaman kutunun içinde', tasan === 0, `taşan zaman sayısı=${tasan}`);
  }

  // 11. Leylek / yuva oranı eski resimle aynı (+-%10): leylek boyu (yuva kenarından başın tepesine) / yuva eni.
  //     Eski ulke-PL-2'de ölçülen oran 0,83 (leylek ~86 px, yuva ~104 px, 198x256 resim); yeni tabanda yuva eni taban genişliğinin 0,57'si, yuva kenarı taban boyunun 0,2'sinde.
  {
    const r = await p.evaluate(() => window.__kutu('PL', null));
    const [tx, ty, tw, th] = r.taban, yuvaEni = 0.57 * tw, leylek = (ty + 0.2 * th) - r.piksel[1], oran = leylek / yuvaEni;
    sina('PL leylek/yuva oranı eski resme +-%10', Math.abs(oran - 0.83) / 0.83 <= 0.10, `oran=${oran.toFixed(3)} (eski 0,83)`);
  }

  // 12. E3a: parçasız canlı objede (ulke-FR-1) kare dizisi kapalı, ses sürer; parçalılar canlanmaya devam eder
  {
    const r = await p.evaluate(() => window.__sure('FR'));
    sina('FR-1 (parçasız): 12 sn çizimde an-* drawImage 0', r.anCizim === 0 && r.hata === null, `anCizim=${r.anCizim} hata=${r.hata}`);
    // Parti 3 ile 18 canlı objenin hepsi parçalandı: parçasız canlı obje (CANLI_SES'te olup OBJE_PARCA'da olmayan) kalmadı; FR-1 canlı obje değil, sessiz
    const parcasiz = await p.evaluate(() => Object.keys(CANLI_SES).filter((k) => !OBJE_PARCA[k]));
    sina('18 canlı objenin hepsinin parça tablosu var (parçasız canlı obje kalmadı)', parcasiz.length === 0, JSON.stringify(parcasiz));
    for (const ulke of PARCALI) {
      const q = await p.evaluate((u) => window.__sure(u), ulke);
      sina(`${ulke} (parçalı): 12 sn çizimde an-* drawImage 0, hata yok`, q.anCizim === 0 && q.hata === null, `anCizim=${q.anCizim} ses=${q.ses} hata=${q.hata}`);
    }
    for (const ulke of ['PL', 'PL1', 'BR', 'IN', ...PARTI2, ...PARTI3]) {
      const pl = await p.evaluate((u) => window.__sure(u), ulke);
      sina(`${ulke} (parçalı): pencere sesi çalar (hareketle)`, pl.ses >= 1, `ses=${pl.ses}`);
    }
  }

  // 8. Yalnız görsel (imza değişmez, kare hatasız, hareket var)
  for (const ulke of PARCALI) {
    const g8 = await p.evaluate((ulke) => window.__gorsel8(ulke), ulke);
    sina(`${ulke} gorsel8 imza sabit`, g8.once === g8.sonra, `once=${g8.once} sonra=${g8.sonra}`);
    const kare1 = await p.evaluate((ulke) => window.__kare(ulke, 0.5), ulke);
    const kare2 = await p.evaluate((ulke) => window.__kare(ulke, -1), ulke);
    sina(`${ulke} kare u=0.5 hata yok`, kare1.hata === null, `hata=${kare1.hata}`);
    sina(`${ulke} kare u=-1 hata yok`, kare2.hata === null, `hata=${kare2.hata}`);
    if (ulke !== 'ES') {
      sina(`${ulke} kare oz farklı (hareket)`, kare1.oz !== kare2.oz, `oz_0.5=${kare1.oz} oz_-1=${kare2.oz}`);
    }
  }

  sina('sayfa hatası listesi boş', hatalar.length === 0, JSON.stringify(hatalar));
} finally {
  await b.close();
  sunucu.close();
}
console.log(sonuc.join('\n'));
if (hatalar.length) console.log('sayfa hataları:', hatalar);
