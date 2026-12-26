// Hayalet Avcıları AVC-3B: açılış ekranı 3B avcı dizisi, menü kürsüsü, karakter önizlemeleri ve market araç simgesi bizim 3B görüntülerimiz.
// menü kürsüsü (#hunter-spot alanı) avcıyla dolu, ayaklar kürsüde; karakter kartları dolu; market araç kartında
// simge emoji değil, Arac3D ikonuyla aynı kaynak.
// Çalıştırma: node test/gor3b.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^[/]+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [], sonuc = [], posterIstek = [];
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  p.on('request', (q) => { if (q.url().includes('giris-poster')) posterIstek.push(q.url()); });
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.__dolu = (cv) => {
      if (!cv || !cv.width || !cv.height) return 0;
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 16) n++;
      return n;
    };
    window.__dikey = (cv) => {
      if (!cv || !cv.width || !cv.height) return null;
      const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
      let ust = -1, alt = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) { if (ust < 0) ust = y; alt = y; break; }
      return ust < 0 ? null : { ust, alt, h };
    };
  });
  await p.route(/gstatic|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof drawGreeter === 'function' && window.UcAvci && UcAvci.hazir, null, { timeout: 30000 }).catch(() => {});

  // 1) Açılış ekranı
  await p.waitForFunction(() => { const c = document.getElementById('giris-avcilar'); return !!c && !!_girisDizi && Number(c.dataset.cizilen) === _girisDizi.sira.length; }, null, { timeout: 150000 }).catch(() => {});
  const giris = await p.evaluate(() => {
    const c = document.getElementById('giris-avcilar'), bg = document.querySelector('#screen-welcome .welcome-bg');
    return { var: !!c, cizilen: c ? Number(c.dataset.cizilen) : 0, say: _girisDizi ? _girisDizi.sira.length : 0, orta: _girisDizi ? _girisDizi.sira[Math.floor(_girisDizi.sira.length / 2)] === _girisDizi.secili : false,
      piksel: window.__dolu(c), bgPoster: !!bg && /giris-poster/.test(bg.style.backgroundImage || ''), posterSinif: document.getElementById('screen-welcome').classList.contains('poster-hazir') };
  });
  sonuc.push([`açılışta 3B avcı dizisi çizildi (${giris.cizilen}/${giris.say})`, giris.var && giris.say >= 6 && giris.cizilen === giris.say]);
  sonuc.push(['seçili avcı ortada', giris.orta]);
  sonuc.push([`avcı dizisi tuvali dolu (${giris.piksel} piksel)`, giris.piksel > 1000]);
  sonuc.push([`giris-poster resmi istenmedi (${posterIstek.length})`, posterIstek.length === 0]);
  sonuc.push(['giris-poster arka planda kullanılmadı', !giris.bgPoster && !giris.posterSinif]);
  const yer = await p.evaluate(() => {
    const c = document.getElementById('giris-avcilar'), r = c.getBoundingClientRect(), cs = getComputedStyle(c), v = window.__dikey(c);
    const kutu = (el) => { if (!el) return null; const q = el.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height, gor: getComputedStyle(el).display !== 'none' }; };
    return { pos: cs.position, pe: cs.pointerEvents, yuk: v ? (v.alt - v.ust + 1) / v.h * r.height : 0, vh: innerHeight, vw: innerWidth,
      bb: kutu(document.getElementById('btn-basla')), dil: kutu(document.querySelector('#screen-welcome .welcome-content > .btn-small')),
      baslik: kutu(document.querySelector('#screen-welcome .title')), balon: kutu(document.querySelector('#screen-welcome .speech-bubble')) };
  });
  const ekranda = (k) => !!k && k.x >= 0 && k.y >= 0 && k.x + k.w <= yer.vw && k.y + k.h <= yer.vh;
  sonuc.push([`avcı tuvali düzen akışının dışında (${yer.pos}, ${yer.pe})`, (yer.pos === 'absolute' || yer.pos === 'fixed') && yer.pe === 'none']);
  sonuc.push([`açılış avcılarının dikey boyu ≥ %30 (${Math.round(yer.yuk)} / ${yer.vh} px)`, yer.yuk >= yer.vh * 0.3]);
  sonuc.push([`BAŞLA görüntü alanında (y+h = ${yer.bb ? Math.round(yer.bb.y + yer.bb.h) : '?'} ≤ ${yer.vh})`, ekranda(yer.bb) && yer.bb.y + yer.bb.h <= 390]);
  sonuc.push(['Dil düğmesi görüntü alanında', ekranda(yer.dil)]);
  sonuc.push(['başlık ve konuşma balonu üst üste binmiyor', !yer.balon || !yer.balon.gor || !yer.baslik || yer.baslik.y + yer.baslik.h <= yer.balon.y]);
  await p.click('#btn-basla');
  const basla = await p.waitForFunction(() => document.getElementById('screen-name').classList.contains('active') || document.getElementById('screen-menu').classList.contains('active'), null, { timeout: 5000 }).then(() => true, () => false);
  sonuc.push(['BAŞLA tıklanır (sonraki ekran açıldı)', basla]);

  // 2) Menü kürsüsü
  await p.evaluate(() => { save.playerName = 'Test'; goToMenu(); });
  await p.waitForFunction(() => {
    const k = save.selectedChar, c = (save.selectedCostume && save.selectedCostume[k]) || 0;
    const cv = document.querySelector('#character-preview canvas.canli-onizleme');
    return UcAvci._test.modelHazir(k, c) && window.__dolu(cv) > 500;
  }, null, { timeout: 90000 }).catch(() => {});
  const kursu = await p.evaluate(() => ({ hazir: UcAvci._test.modelHazir(save.selectedChar, 0), piksel: window.__dolu(document.querySelector('#character-preview canvas.canli-onizleme')) }));
  sonuc.push([`menü kürsüsünde avcı çizimi dolu (${kursu.piksel} piksel)`, kursu.hazir && kursu.piksel > 500]);
  const spot = await p.evaluate(() => {
    const sp = document.getElementById('hunter-spot').getBoundingClientRect(), ka = document.getElementById('hunter-kaide').getBoundingClientRect();
    const cv = document.querySelector('#character-preview canvas.canli-onizleme');
    if (!cv || !cv.width || !cv.height) return { n: 0, ayak: null, kUst: ka.top, kAlt: ka.bottom };
    const r = cv.getBoundingClientRect(), w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
    let n = 0, enAlt = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 16) {
      enAlt = y;
      const px = r.left + (x + 0.5) * r.width / w, py = r.top + (y + 0.5) * r.height / h;
      if (px >= sp.left && px <= sp.right && py >= sp.top && py <= sp.bottom) n++;
    }
    return { n, ayak: enAlt < 0 ? null : r.top + (enAlt + 1) * r.height / h, kUst: ka.top, kAlt: ka.bottom };
  });
  sonuc.push([`#hunter-spot alanında avcı pikselleri var (${spot.n})`, spot.n > 300]);
  sonuc.push([`avcının ayakları kürsü yüzeyinde (ayak ${spot.ayak === null ? '?' : Math.round(spot.ayak)}, kürsü ${Math.round(spot.kUst)}-${Math.round(spot.kAlt)})`,
    spot.ayak !== null && spot.ayak >= spot.kUst - 10 && spot.ayak <= spot.kUst + (spot.kAlt - spot.kUst) * 0.75]);

  // 3) Karakterler ekranı
  await p.evaluate(() => openCharacters());
  await p.waitForFunction(() => {
    const t = [...document.querySelectorAll('#character-list .char-kart-tuval')];
    return t.length >= 12 && t.every((c) => window.__dolu(c) > 100);
  }, null, { timeout: 150000 }).catch(() => {});
  const kart = await p.evaluate(() => { const t = [...document.querySelectorAll('#character-list .char-kart-tuval')]; return { say: t.length, bos: t.filter((c) => window.__dolu(c) <= 100).length }; });
  sonuc.push([`karakter kartı önizlemeleri dolu (${kart.say - kart.bos}/${kart.say})`, kart.say >= 12 && kart.bos === 0]);

  // 4) Market araç kartı
  const kurulum = await p.evaluate(() => {
    online.mode = null; startGame(); nextLevel(); nextLevel();
    game.paused = false; game.player.invuln = 999;
    if (game.ev && !game.ev.market) { game.ev.market = true; game.ev.marketK = marketAnahtari(); }
    save.para = 5000; game.runPara = 0; marketAc();
    return { ev: !!game.ev, kart: document.querySelectorAll('#shop-content .shop-item[data-arac]').length };
  });
  sonuc.push([`market açıldı, araç kartları var (${kurulum.kart})`, kurulum.ev && kurulum.kart > 0]);
  await p.waitForFunction(() => { const k = [...document.querySelectorAll('#shop-content .shop-item[data-arac]')]; return k.length > 0 && k.every((e) => e.querySelector('.item-icon img')); }, null, { timeout: 90000 }).catch(() => {});
  const arac = await p.evaluate(() => [...document.querySelectorAll('#shop-content .shop-item[data-arac]')].map((e) => {
    const ic = e.querySelector('.item-icon'), im = ic.querySelector('img');
    const ik = window.Arac3D && Arac3D.ikon(e.dataset.arac);
    return { kod: e.dataset.arac, img: !!im, metinYok: ic.textContent.trim() === '', ayni: !!im && !!ik && im.src === ik, boy: im ? im.style.width : '' };
  }));
  sonuc.push([`araç kartı simgesi resim, emoji değil (${arac.map((a) => a.kod).join(', ')})`, arac.length > 0 && arac.every((a) => a.img && a.metinYok)]);
  sonuc.push(['araç simgesi Arac3D ikonuyla aynı kaynak', arac.length > 0 && arac.every((a) => a.ayni)]);
  sonuc.push(['araç simgesi 44 px', arac.length > 0 && arac.every((a) => a.boy === '44px')]);
  await p.evaluate(() => marketKapat());
  sonuc.push(['sayfa hatası yok', hatalar.length === 0]);
} finally { await b.close(); sunucu.close(); }
let k = 0; for (const [ad, ok] of sonuc) { console.log(`${ok ? '✓' : '✗'} ${ad}`); if (!ok) k++; }
if (hatalar.length) console.log(hatalar.join('\n'));
console.log(k ? `HATA: ${k} sınama` : `TAMAM: ${sonuc.length} sınama`); process.exit(k ? 1 : 0);
