// Hayalet Avcıları: YAP1 — ünlü yapılar Dünya Turu haritasında (YAPI-SARTNAME.md §5 test şartı, 10 madde).
// Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun";
// "6 yapı, her bölgede ayrı"; yapıya yaklaşınca "ad ve şehir" etiketi.
// Tablo www/yapilar.js (51 ülke × 6 satır, betikle üretilir). Bir ülkenin tablosu ancak 6 resminin hepsi gorsel/liste.js'te
// varsa ETKİNDİR (bugün 51 ülkenin hepsi); resmi gelmemiş ülke bugünkü gibi çalışır. Öneri B, kısa tablo ve var olan obje resmi
// sınamaları için tablo sayfa içinde geçici olarak değiştirilir (Türkiye'nin kesilmiş resimleriyle).
// Çalıştırma: node test/yap1.test.mjs            (Playwright + Chromium; ağ ve Firebase gerekmez)
//             node test/yap1.test.mjs --kaydet   (madde 8'in kaydını yazar: YALNIZ bu işten önceki kodda çalıştırılır)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BURASI = path.dirname(fileURLToPath(import.meta.url));
const WWW = path.join(BURASI, '..', 'www');
const KAYIT = path.join(BURASI, 'fixtures', 'yap1-duvarlar.json');
const KAYDET = process.argv.includes('--kaydet');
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
  try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0].slice(0, 600)}`); }
}
const ozet = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 20);

// Kaynak tablo (Türkçe metinler): www/yapilar.js sayfadan bağımsız okunur
const yapiKaynak = fs.existsSync(path.join(WWW, 'yapilar.js')) ? fs.readFileSync(path.join(WWW, 'yapilar.js'), 'utf8') : '';
const KAYNAK = {}; // kod → [{ anahtar, resim, ad, sehir, boy, koruma }]
{
  let kod = null;
  for (const satir of yapiKaynak.split('\n')) {
    const u = satir.match(/^  ([A-Z]{2}): \[$/);
    if (u) { kod = u[1]; KAYNAK[kod] = []; continue; }
    const m = satir.match(/\{ anahtar: ("[^"]+"), resim: ("[^"]+"), ad: t\(("(?:[^"\\]|\\.)*")\), sehir: t\(("(?:[^"\\]|\\.)*")\), boy: (\d+), dini: (true|false), koruma: (true|false), tur: ("[^"]+") \}/);
    if (m && kod) KAYNAK[kod].push({ anahtar: JSON.parse(m[1]), resim: JSON.parse(m[2]), ad: JSON.parse(m[3]), sehir: JSON.parse(m[4]), boy: +m[5], dini: m[6] === 'true', koruma: m[7] === 'true', tur: JSON.parse(m[8]) });
  }
}
const LISTE = JSON.parse(fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8').match(/= (\{.*\});/)[1]);
const ETKIN = Object.keys(KAYNAK).filter((k) => KAYNAK[k].length && KAYNAK[k].every((y) => LISTE[y.resim]));
const DILLER = ['tr', 'en', 'es', 'zh', 'hi', 'ar'];

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfaAc(dil = 'tr') {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(`[${dil}] ${e.message}`));
  await p.addInitScript((dil) => {
    localStorage.setItem('hayaletAvcilariDil', dil); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.GORSEL_HEPSI = true; // YUK1: ülke resimleri de açılışta yüklensin (etiket ve resim sınaması için)
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof GORSEL_LISTESI === 'object' && typeof yolculukHaritaKur === 'function' && typeof startGame === 'function', null, { timeout: 20000 });
  // Sayfa yardımcıları: harita kur, ölç (oyunun çizim kodu çağrılmaz; çizilen kutular burada bağımsız hesaplanır)
  await p.evaluate(() => {
    window.YT = {
      // kur: { tur: 'TR', bolum?: n } ya da { bolum: n } (klasik). Döngü durdurulur; harita istenen bölüm numarasıyla kurulur.
      kur(kur) {
        if (game.running) endGame(false);
        online.mode = null;
        if (kur.tur) startGame({ tur: true, ulke: ulkeKodla(kur.tur).sira }); else startGame();
        _donguNo++; game.ghosts = []; game.spawnTimer = 1e9; if (game.player) game.player.invuln = 1e9;
        if (kur.bolum) game.level = kur.bolum;
        if (kur.bolum || !kur.tur) { buildWalls(); buildWaters(); buildHazards(); }
      },
      // Haritanın imzası: bütün engeller ve yuvalar (3 ondalık). Ev işi (EV2) duvarı dâhil.
      imza() {
        const y = (v) => Math.round(v * 1000) / 1000;
        return JSON.stringify({
          d: game.walls.map((o) => [y(o.x), y(o.y), y(o.w), y(o.h), o.tur || '', o.yuva ? 1 : 0, o.donati ? 1 : 0, o.anahtar || '']),
          s: (game.waters || []).map((o) => [y(o.x), y(o.y), y(o.w), y(o.h), o.gecit ? 1 : 0]),
          k: (game.spikes || []).map((o) => [y(o.x), y(o.y), y(o.w), y(o.h)]),
          l: (game.lavas || []).map((o) => [y(o.x), y(o.y), y(o.w), y(o.h)]),
          v: (game.yuvalar || []).map((o) => [y(o.x), y(o.y), y(o.r), o.bolge, o.tur]),
        });
      },
      // Bir noktanın bölgesi: 0 başlangıç, 1-6 bölgeler, 7 arena (bölge = bir önceki geçidin sağından kendi geçidinin sağına)
      bolge(x) {
        const d = game._yolculukDuzen;
        if (x < d.zones[0].x0) return 0;
        for (const z of d.zones) if (x < z.gate.x1) return z.i;
        return 7;
      },
      // Resim anahtarı testin kendi kuralıyla: yapı kaydında tablodaki resim, değilse ülke/tema objesi
      resim(o) {
        if (o.anahtar) { const s = (YAPILAR[o.anahtar.split('-')[1]] || []).find((q) => q.anahtar === o.anahtar); return s ? s.resim : null; }
        return typeof o.tema === 'string' ? `ulke-${o.tema}-${o.tur === 'obje1' ? 1 : 2}` : `tema${o.tema + 1}-${o.tur}`;
      },
      // Çizilen kutular (UST1 kuralları, oyunun yardımcısı kullanılmadan) ve kesişen çiftler
      olc() {
        const L = GORSEL_LISTESI, boy = (k) => (L[k] && L[k][0] > 0 ? L[k] : null);
        const u = typeof turUlkesi === 'function' ? turUlkesi() : null, aile = u && u.aile;
        const kutular = [], yapilar = [];
        const ekle = (tip, x, y, w, h, ad) => kutular.push({ tip, x, y, w, h, ad });
        game.walls.forEach((o, i) => {
          if (i < 4 || o.yuva || o.gecit || o.tur === 'sinir' || o.ev) return;
          const tema = typeof o.tema === 'string' ? o.tema : null;
          if (o.donati) { ekle('süs', o.x, o.y, o.w, o.h, ''); return; }
          if (o.tur === 'obje1' || o.tur === 'obje2') {
            const k = YT.resim(o), d = boy(k);
            if (!d) { ekle('obje', o.x, o.y, o.w, o.h, k); return; }
            const s = Math.min(o.w * 1.15 / d[0], o.h * 1.15 / d[1]), dw = d[0] * s, dh = d[1] * s;
            const kutu = { x: o.x + o.w / 2 - dw / 2, y: o.y + o.h + 4 - dh, w: dw, h: dh };
            ekle(o.anahtar ? 'yapi' : 'obje', kutu.x, kutu.y, kutu.w, kutu.h, k);
            if (o.anahtar) yapilar.push({ anahtar: o.anahtar, resim: k, bolge: YT.bolge(o.x + o.w / 2), x: o.x, y: o.y, w: o.w, h: o.h, cizH: dh, ciz: kutu, tur: o.tur, tema: o.tema });
            return;
          }
          const w = o.w, h = o.h, dikey = h >= 1.3 * w, yatay = w >= 1.3 * h;
          const duvarK = tema ? (aile && `aile-${aile}-duvar`) : `tema${o.tema + 1}-duvar`;
          const kuleK = tema ? (aile && `aile-${aile}-kule`) : `tema${o.tema + 1}-buyuk`;
          const dikeyK = tema ? null : `tema${o.tema + 1}-duvar-dikey`;
          let x0 = o.x, y0 = o.y, x1 = o.x + w, y1 = o.y + h;
          if (!(dikey && dikeyK && boy(dikeyK))) {
            const dd = duvarK && boy(duvarK);
            if (dd && !yatay) { const ph = w * dd[1] / dd[0]; if (ph >= h) y0 = Math.min(y0, o.y + h - ph); }
            const kd = kuleK && boy(kuleK);
            if (kd) {
              const kalin = dikey ? w : h, kh = Math.max(8, kalin * 1.6), kw = kh * kd[0] / kd[1];
              const uclar = dikey ? [[w / 2, 0], [w / 2, h]] : [[0, h], [w, h]];
              for (const [ux, uy] of uclar) {
                x0 = Math.min(x0, o.x + ux - kw / 2); x1 = Math.max(x1, o.x + ux + kw / 2);
                y0 = Math.min(y0, o.y + uy - kh); y1 = Math.max(y1, o.y + uy);
              }
            }
          }
          ekle('duvar', x0, y0, x1 - x0, y1 - y0, `${w.toFixed(0)}x${h.toFixed(0)}`);
        });
        for (const yv of game.yuvalar || []) { const r = yv.r || 32; ekle('yuva', yv.x - r * 1.1, yv.y - r * 1.1, r * 2.2, r * 2.2, yv.tur); }
        for (const o of game.waters || []) if (!o.gecit) ekle('gol', o.x - 4, o.y - 4, o.w + 8, o.h + 8, '');
        for (const o of game.spikes || []) ekle('diken', o.x - 3, o.y - 3, o.w + 6, o.h + 6, '');
        for (const o of game.lavas || []) ekle('lav', o.x, o.y, o.w, o.h, '');
        const cifts = [];
        for (let i = 0; i < kutular.length; i++) for (let j = i + 1; j < kutular.length; j++) {
          const a = kutular[i], c = kutular[j];
          if (a.tip === 'gol' && c.tip === 'gol') continue;
          if (a.tip === 'süs' && c.tip === 'süs') continue;
          const ix = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) - 4, iy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) - 4;
          if (ix > 0 && iy > 0) cifts.push(`${a.tip}(${a.ad})×${c.tip}(${c.ad}) ${Math.round(ix)}x${Math.round(iy)} @${Math.round(a.x)},${Math.round(a.y)}`);
        }
        const yuvaBolge = {};
        for (const yv of game.yuvalar || []) yuvaBolge[yv.bolge] = (yuvaBolge[yv.bolge] || 0) + 1;
        // Yol garantisi: köprüler açıkken başlangıçtan arenaya yürünür
        const A = YOLCULUK_AYAR, bs = yolculukBaslangic(), acik = game.kopruAcik.slice();
        game.kopruAcik = new Array(A.zoneCount).fill(true);
        const yol = yolculukYolVarMi(bs.x, bs.y, A.worldW - A.startW, A.worldH / 2);
        game.kopruAcik = acik;
        // Bölge başına resim sayımı (obje ve yapı; resim anahtarıyla)
        const resimBolge = {};
        game.walls.forEach((o, i) => {
          if (i < 4 || (o.tur !== 'obje1' && o.tur !== 'obje2')) return;
          const z = YT.bolge(o.x + o.w / 2), k = YT.resim(o);
          (resimBolge[z] = resimBolge[z] || {})[k] = ((resimBolge[z] || {})[k] || 0) + 1;
        });
        // Koruma: yapı kutusunun merkezine en yakın yuva; doğum noktası yapının çarpışma ve çizim kutusunun dışında
        for (const yp of yapilar) {
          const cx = yp.x + yp.w / 2, cy = yp.y + yp.h / 2;
          yp.enYakinYuva = Math.min(...(game.yuvalar || []).map((v) => Math.hypot(v.x - cx, v.y - cy)));
          const ic = (k) => bs.x >= k.x && bs.x <= k.x + k.w && bs.y >= k.y && bs.y <= k.y + k.h;
          yp.dogumIcinde = ic(yp) || ic(yp.ciz);
          yp.oyunResmi = typeof objeResimAnahtari === 'function' ? objeResimAnahtari(game.walls.find((o) => o.anahtar === yp.anahtar), yp.tur, yp.tema) : null;
        }
        return { n: kutular.length, cifts, yuvaBolge, yol, yapilar, resimBolge, bolum: game.level };
      },
    };
  });
  return p;
}

try {
  // ---------- Madde 8'in kaydı (yalnız bu işten ÖNCEKİ kodda): 12 klasik bölüm + 51 ülke ----------
  if (KAYDET) {
    const p = await sayfaAc();
    const kayit = await p.evaluate(() => {
      const out = {};
      for (let n = 1; n <= 12; n++) { YT.kur({ bolum: n }); out[`bolum-${n}`] = YT.imza(); }
      for (let s = 1; s <= 51; s++) { const kod = ulkeSirada(s).kod; YT.kur({ tur: kod }); out[`ulke-${kod}`] = YT.imza(); }
      return out;
    });
    const yaz = {};
    for (const [k, v] of Object.entries(kayit)) yaz[k] = { ozet: ozet(v), duvar: JSON.parse(v).d.length };
    fs.mkdirSync(path.dirname(KAYIT), { recursive: true });
    fs.writeFileSync(KAYIT, JSON.stringify(yaz, null, 1) + '\n');
    console.log(`kayıt yazıldı: ${KAYIT} (${Object.keys(yaz).length} harita)`);
  } else {
    const p = await sayfaAc();

    // ---------- 1. Tablo ----------
    const tablo = await p.evaluate(() => {
      if (typeof YAPILAR !== 'object' || !YAPILAR) return null;
      const out = { ulke: {}, etkin: [], boyFark: [], ulkeKodlari: Array.from({ length: 51 }, (_, i) => ulkeSirada(i + 1).kod) };
      for (const [kod, liste] of Object.entries(YAPILAR)) {
        out.ulke[kod] = liste.map((s) => ({ anahtar: s.anahtar, resim: s.resim, boy: s.boy, ad: s.ad, sehir: s.sehir, koruma: s.koruma, dini: s.dini, tur: s.tur }));
        for (const s of liste) { const h = typeof objeHedefBoy === 'function' ? objeHedefBoy(s.resim) : -1; if (h !== s.boy) out.boyFark.push(`${s.anahtar} ${s.boy}≠${h}`); }
        if (typeof yapiTablosu === 'function' && yapiTablosu(kod)) out.etkin.push(kod);
      }
      return out;
    });
    await sina(`1. tablo: 51 ülke × 6 satır, anahtarlar benzersiz ve sıralı, boy = OBJE_HEDEF_BOY (etkin ülke: ${ETKIN.join(', ') || 'yok'}; ${ETKIN.length}/51)`, () => {
      assert.ok(tablo, 'YAPILAR yok (www/yapilar.js yüklenmedi)');
      assert.deepEqual(Object.keys(tablo.ulke).sort(), tablo.ulkeKodlari.slice().sort(), 'ülke kodları ulkeler.js ile aynı değil');
      const gorulen = new Set();
      for (const [kod, liste] of Object.entries(tablo.ulke)) {
        assert.equal(liste.length, 6, `${kod}: ${liste.length} satır`);
        liste.forEach((s, i) => {
          assert.equal(s.anahtar, `yapi-${kod}-${i + 1}`);
          assert.ok(!gorulen.has(s.anahtar), `yinelenen ${s.anahtar}`); gorulen.add(s.anahtar);
          assert.ok(s.resim === s.anahtar || new RegExp(`^ulke-${kod}-[12]$`).test(s.resim), `${s.anahtar} resim ${s.resim}`);
          assert.ok(s.ad && s.sehir && s.boy >= 60 && s.boy <= 220, `${s.anahtar} ad/şehir/boy`);
          assert.ok(!s.dini || s.koruma, `${s.anahtar} dinî ama korumasız`);
        });
        assert.equal(new Set(liste.map((s) => s.resim)).size, 6, `${kod}: aynı resim iki satırda`);
      }
      assert.equal(gorulen.size, 306);
      assert.deepEqual(tablo.boyFark, []);
      assert.deepEqual(KAYNAK && Object.keys(KAYNAK).length, 51, 'kaynak dosya ayrıştırılamadı');
    });
    await sina('1. etkin tablo: resimlerinin hepsi liste.js\'te olan ülkeler (Türkiye dâhil); resmi eksik ülke tablosuz', () => {
      assert.ok(ETKIN.includes('TR'), 'TR resimleri liste.js\'te yok');
      assert.deepEqual(tablo.etkin.slice().sort(), ETKIN.slice().sort());
      for (const kod of ETKIN) for (const s of tablo.ulke[kod]) assert.ok(LISTE[s.resim], `${s.resim} liste.js'te yok`);
    });

    // ---------- 2-7: etkin ülkeler ----------
    // Dünya Turu'nda bölüm numarası ülkenin sırasıdır (turUlkesi = ulkeSirada(game.level)); harita o bölümle kurulur. "3 farklı bölüm
    // numarası" şartı dağıtım işlevinde (yapiBolgeEslemesi) ölçülür: her bölümde 6 yapı 6 bölgeye birer birer düşer.
    const BOLUMLER = [1, 7, 23];
    const olcumler = [];
    for (const kod of ETKIN) {
      olcumler.push({ kod, ...(await p.evaluate((kur) => { YT.kur(kur); const r = YT.olc(); r.imza = YT.imza(); YT.kur(kur); r.imza2 = YT.imza(); return r; }, { tur: kod })) });
    }
    const eslemeler = await p.evaluate(({ ETKIN, BOLUMLER }) => {
      const out = {};
      for (const kod of ETKIN) out[kod] = BOLUMLER.concat([ulkeKodla(kod).sira]).map((b) => { const e = yapiBolgeEslemesi(b, kod); return e ? e.map((s) => (s ? s.anahtar : null)) : null; });
      return out;
    }, { ETKIN, BOLUMLER });
    const ad = (o) => `${o.kod} (bölüm ${o.bolum})`;
    await sina(`2. ${olcumler.length} etkin ülkenin haritasında 6 bölgenin her birinde tam 1 yapı, 6 yapının hepsi kullanılmış, başlangıç ve arenada 0; harita dağıtım işleviyle aynı`, () => {
      assert.ok(olcumler.length >= 1);
      for (const o of olcumler) {
        const say = {};
        for (const y of o.yapilar) say[y.bolge] = (say[y.bolge] || 0) + 1;
        for (let z = 1; z <= 6; z++) assert.equal(say[z] || 0, 1, `${ad(o)} bölge ${z}: ${say[z] || 0} yapı`);
        assert.equal(say[0] || 0, 0, `${ad(o)} başlangıçta yapı`); assert.equal(say[7] || 0, 0, `${ad(o)} arenada yapı`);
        assert.deepEqual(o.yapilar.map((y) => y.anahtar).sort(), KAYNAK[o.kod].map((y) => y.anahtar).sort(), ad(o));
        const beklenen = eslemeler[o.kod][BOLUMLER.length]; // ülkenin kendi bölümü
        for (const y of o.yapilar) assert.equal(y.anahtar, beklenen[y.bolge], `${ad(o)} bölge ${y.bolge}`);
      }
    });
    await sina('2. dağıtım tohumlu: 3 farklı bölüm numarasında (1, 7, 23) her yapı tam bir bölgede, her bölgede tam bir yapı; eşleme bölüme göre değişir', () => {
      for (const kod of ETKIN) {
        const es = eslemeler[kod].slice(0, BOLUMLER.length);
        for (const e of es) {
          assert.ok(e && e.length === 7 && e[0] === null, `${kod}: ${JSON.stringify(e)}`);
          assert.deepEqual(e.slice(1).sort(), KAYNAK[kod].map((y) => y.anahtar).sort(), kod);
        }
        assert.ok(new Set(es.map((e) => e.join(','))).size > 1, `${kod}: üç bölümde aynı eşleme ${es[0]}`);
      }
    });
    const p2 = await sayfaAc(); // ikinci istemci: ayrı sayfa, aynı (bölüm, ülke)
    const ikinci = [];
    for (const o of olcumler) ikinci.push(await p2.evaluate((kur) => { YT.kur(kur); return YT.imza(); }, { tur: o.kod }));
    await p2.close();
    await sina('3. belirlenim: aynı (bölüm, ülke) iki kez ve ikinci istemcide kurulunca yapı-bölge eşlemesi ve bütün kutular birebir aynı', () => {
      olcumler.forEach((o, i) => {
        assert.equal(ozet(o.imza2), ozet(o.imza), `${ad(o)} ikinci kurulum farklı`);
        assert.equal(ozet(ikinci[i]), ozet(o.imza), `${ad(o)} ikinci istemci farklı`);
        assert.ok(JSON.parse(o.imza).d.some((d) => d[7]), `${ad(o)} imzada yapı yok`);
      });
    });
    await sina('4. çizim yüksekliği: 0,85 × boy ≤ çizim ≤ boy; oyunun resim yardımcısı tablodaki resmi veriyor', () => {
      for (const o of olcumler) assert.equal(o.yapilar.length, 6, `${ad(o)}: ${o.yapilar.length} yapı`);
      for (const o of olcumler) for (const y of o.yapilar) {
        const s = KAYNAK[o.kod].find((q) => q.anahtar === y.anahtar);
        assert.ok(y.cizH >= 0.85 * s.boy && y.cizH <= s.boy + 0.01, `${ad(o)} ${y.anahtar}: ${y.cizH.toFixed(1)} (boy ${s.boy})`);
        assert.equal(y.resim, s.resim); assert.equal(y.oyunResmi, s.resim, `${y.anahtar} oyun resmi ${y.oyunResmi}`);
      }
    });
    // Öneri B: var olan obje resmiyle karşılanan yapı. Pilot resimlerle geçici tablolar (FR: Eyfel = ulke-FR-1; ES: iki obje de tabloda)
    const varOlanSatir = ETKIN.flatMap((k) => KAYNAK[k]).filter((y) => y.resim.startsWith('ulke-')).length;
    const sahte = await p.evaluate((BOLUMLER) => {
      const eski = { FR: YAPILAR.FR, ES: YAPILAR.ES, TR: YAPILAR.TR };
      const tr = YAPILAR.TR, out = [];
      const yap = (kod, resimler) => resimler.map((r, i) => ({ ...tr[i], anahtar: `yapi-${kod}-${i + 1}`, resim: r, boy: objeHedefBoy(r) || tr[i].boy }));
      YAPILAR.FR = yap('FR', ['ulke-FR-1', 'yapi-TR-2', 'yapi-TR-3', 'yapi-TR-4', 'yapi-TR-5', 'yapi-TR-6']);
      YAPILAR.ES = yap('ES', ['ulke-ES-2', 'yapi-TR-2', 'ulke-ES-1', 'yapi-TR-4', 'yapi-TR-5', 'yapi-TR-6']);
      for (const kod of ['FR', 'ES']) { YT.kur({ tur: kod }); out.push({ kod, tablo: YAPILAR[kod].map((s) => s.resim), ...YT.olc() }); }
      // Kısa tablo (4 satır): sıra başa sarar, komşu iki bölge aynı yapıyı almaz
      YAPILAR.TR = tr.slice(0, 4);
      const kisa = [];
      YT.kur({ tur: 'TR' }); kisa.push({ kisaEsleme: BOLUMLER.map((b) => yapiBolgeEslemesi(b, 'TR').map((q) => (q ? q.anahtar : null))), ...YT.olc() });
      Object.assign(YAPILAR, eski);
      // Dayanıklılık: 51 ülkenin her birine pilot resimlerle geçici tablo (koruma işaretleri o ülkenin gerçek satırlarından)
      const genel = [];
      for (let s = 1; s <= 51; s++) {
        const kod = ulkeSirada(s).kod, asil = YAPILAR[kod];
        YAPILAR[kod] = tr.map((q, i) => ({ ...q, anahtar: `yapi-${kod}-${i + 1}`, koruma: asil[i].koruma }));
        YT.kur({ tur: kod }); const r = YT.olc();
        genel.push({ kod, cifts: r.cifts, yuvaBolge: r.yuvaBolge, yol: r.yol, bolum: r.bolum, yapilar: r.yapilar.map((y) => ({ anahtar: y.anahtar, bolge: y.bolge, enYakinYuva: y.enYakinYuva, dogumIcinde: y.dogumIcinde, koruma: asil[+y.anahtar.split('-')[2] - 1].koruma })) });
        YAPILAR[kod] = asil;
      }
      // Karşılaştırma tabanı: Fransa'nın tablosu geçici boşaltılınca (bu işten önceki hâl) Eyfel bir bölgede kaç kez
      const frAsil = YAPILAR.FR; YAPILAR.FR = [];
      YT.kur({ tur: 'FR' }); const bugun = YT.olc().resimBolge;
      YAPILAR.FR = frAsil;
      return { out, kisa, bugun, genel };
    }, BOLUMLER);
    await sina(`5. öneri B: yapı tablosundaki her resim bir bölgede en çok 1 kez (${ETKIN.length} etkin ülkenin gerçek tablosu; var olan obje resimli ${varOlanSatir} satır dâhil; + geçici FR/ES tabloları); her bölgede yine 1 yapı`, () => {
      const hepsi = [...olcumler.map((o) => ({ ...o, tablo: KAYNAK[o.kod].map((s) => s.resim) })), ...sahte.out];
      for (const o of hepsi) {
        for (const [z, say] of Object.entries(o.resimBolge)) for (const r of o.tablo) assert.ok((say[r] || 0) <= 1, `${ad(o)} bölge ${z}: ${r} × ${say[r]}`);
      }
      for (const o of sahte.out) {
        const say = {}; for (const y of o.yapilar) say[y.bolge] = (say[y.bolge] || 0) + 1;
        for (let z = 1; z <= 6; z++) assert.equal(say[z] || 0, 1, `${ad(o)} bölge ${z}: ${say[z] || 0} yapı`);
        assert.equal(new Set(o.yapilar.map((y) => y.anahtar)).size, 6, ad(o));
        for (const y of o.yapilar) assert.ok(y.cizH <= (LISTE[y.resim] ? 219 : 0), `${ad(o)} ${y.anahtar} ${y.cizH}`);
      }
      // Var olan obje resmiyle karşılanan her gerçek yapı haritada o resimle ve tam 1 kez duruyor
      let varOlanGorulen = 0;
      for (const o of olcumler) for (const y of o.yapilar) if (y.resim.startsWith('ulke-')) { varOlanGorulen++; assert.equal(o.resimBolge[y.bolge][y.resim], 1, `${ad(o)} ${y.anahtar}`); }
      assert.equal(varOlanGorulen, varOlanSatir);
      const enCok = Math.max(...Object.values(sahte.bugun).map((s) => s['ulke-FR-1'] || 0));
      assert.ok(enCok >= 2, `tablosu boşaltılmış FR'de Eyfel bir bölgede en çok ${enCok} kez (karşılaştırma tabanı)`);
    });
    await sina('5. kısa tablo (4 satır): her bölgede 1 yapı, komşu iki bölge aynı yapıyı almaz, 4 yapının hepsi kullanılır', () => {
      for (const o of sahte.kisa) {
        const sira = o.yapilar.slice().sort((a, c) => a.bolge - c.bolge);
        assert.deepEqual(sira.map((y) => y.bolge), [1, 2, 3, 4, 5, 6], `bölüm ${o.bolum}`);
        for (let i = 1; i < 6; i++) assert.notEqual(sira[i].anahtar, sira[i - 1].anahtar, `bölüm ${o.bolum} bölge ${i}-${i + 1}`);
        assert.equal(new Set(sira.map((y) => y.anahtar)).size, 4);
        for (const e of o.kisaEsleme) { // 3 bölüm numarası: sıra başa sarar
          for (let i = 2; i <= 6; i++) assert.notEqual(e[i], e[i - 1], `kısa eşleme bölge ${i - 1}-${i}`);
          assert.equal(new Set(e.slice(1)).size, 4); assert.equal(e[5], e[1]); assert.equal(e[6], e[2]);
        }
      }
    });
    await sina('6. koruma işaretli yapının kutu merkezine en yakın yuva ≥ 300 px; doğum noktası her yapının kutusunun dışında', () => {
      let korumali = 0;
      for (const o of [...olcumler, ...sahte.out, ...sahte.kisa.map((k) => ({ kod: 'TR-kısa', ...k }))]) for (const y of o.yapilar) {
        // Gerçek tabloda koruma ülkenin kendi satırından; geçici FR/ES/kısa tablolar Türkiye satırlarının kopyasıdır
        const kod = y.anahtar.split('-')[1], gercek = olcumler.includes(o);
        const s = gercek ? KAYNAK[kod].find((q) => q.anahtar === y.anahtar) : KAYNAK.TR.find((q) => q.anahtar === y.anahtar.replace(`-${kod}-`, '-TR-'));
        if (s.koruma) { korumali++; assert.ok(y.enYakinYuva >= 300, `${ad(o)} ${y.anahtar}: yuva ${y.enYakinYuva.toFixed(0)} px`); }
        assert.equal(y.dogumIcinde, false, `${ad(o)} ${y.anahtar} doğum noktasında`);
      }
      for (const o of sahte.genel) for (const y of o.yapilar) {
        if (y.koruma) { korumali++; assert.ok(y.enYakinYuva >= 300, `${o.kod} (geçici tablo) ${y.anahtar}: yuva ${y.enYakinYuva.toFixed(0)} px`); }
        assert.equal(y.dogumIcinde, false, `${o.kod} ${y.anahtar} doğum noktasında`);
      }
      assert.ok(korumali >= 60, `korumalı yapı ölçümü ${korumali}`);
    });

    // ---------- 7. 51 ülke: UST1, yol garantisi, 4 yuva ----------
    const hepsi51 = await p.evaluate(() => {
      const out = [];
      for (let s = 1; s <= 51; s++) {
        const kod = ulkeSirada(s).kod; YT.kur({ tur: kod }); const r = YT.olc();
        // YAP-P: snd1 (2)'nin ulaşılırlık kuralı 51 ülkede (yol sandıkları i 0-1; yapı ile objeler arasında kapalı cep kalmasın)
        const sandik = (game.sandiklar || []).filter((q) => q.i <= 1).map((q) => { const z = game._yolculukDuzen.zones[q.bolge - 1]; return { i: q.i, bolge: q.bolge, ok: yolculukYuruyebilir(q.x, q.y, 22) && yolculukBolgedeUlasir(z.gate.x0 - 70, z.gate.cy, q.x, q.y, z.x0, z.gate.x0 + 20) }; });
        out.push({ kod, cifts: r.cifts, yuvaBolge: r.yuvaBolge, yol: r.yol, yapi: r.yapilar.length, sandik });
      }
      return out;
    });
    const yapili = [...olcumler, ...sahte.out, ...sahte.kisa.map((k) => ({ kod: 'TR-kısa', ...k })), ...sahte.genel.map((g) => ({ ...g, kod: `${g.kod}-geçici` }))];
    await sina(`7. UST1: 51 ülkede (bugünkü tablo) + ${yapili.length} yapılı haritada (51 ülkeye pilot resimli geçici tablo dâhil) çizilen kutular kesişmez`, () => {
      const bozuk = [...hepsi51, ...yapili].filter((r) => r.cifts.length);
      assert.equal(bozuk.length, 0, bozuk.map((r) => `${r.kod}${r.bolum ? ' b' + r.bolum : ''}: ${r.cifts.length} [${r.cifts.slice(0, 2).join('; ')}]`).join(' | '));
    });
    await sina('7. yol garantisi (başlangıçtan arenaya yürünür) ve her bölgede 4 yuva: 51 ülke + yapılı haritalar', () => {
      assert.equal(hepsi51.length, 51);
      for (const r of [...hepsi51, ...yapili]) {
        assert.equal(r.yol, true, `${r.kod} yol yok`);
        for (let z = 1; z <= 6; z++) assert.equal(r.yuvaBolge[z], 4, `${r.kod}${r.bolum ? ' b' + r.bolum : ''} bölge ${z}: ${r.yuvaBolge[z]} yuva`);
      }
      for (const r of hepsi51) assert.equal(r.yapi, ETKIN.includes(r.kod) ? 6 : 0, `${r.kod}: ${r.yapi} yapı`);
      for (const g of sahte.genel) assert.deepEqual(g.yapilar.map((y) => y.bolge).sort(), [1, 2, 3, 4, 5, 6], `${g.kod} (geçici tablo) yapı bölgeleri`);
    });
    await sina('7. sandık: 51 ülkede 2 yol sandığı; her biri yürünebilir ve bölgesinin çıkışından ulaşılır (snd1 (2) kuralı, bütün ülkeler)', () => {
      const bozuk = hepsi51.filter((r) => r.sandik.length !== 2 || r.sandik.some((q) => !q.ok));
      assert.equal(bozuk.length, 0, bozuk.map((r) => `${r.kod}: ${r.sandik.map((q) => `i${q.i} bölge ${q.bolge} ${q.ok ? 'ulaşılır' : 'ulaşılamaz'}`).join(', ')}`).join(' | '));
    });

    // ---------- 8. Tablosu boşaltılmış ülke ve klasik 12 bölüm: bu işten önceki kayıtla birebir ----------
    // ZTK1 (9 Aralık 2026): arena girişine 3B tak kondu; takın zemin izine düşen nesneler yerleşmiyor. Kayıt yalnız HEAD'den farklı çıkan
    // 14 harita için güncellendi (değişen her nesne takın ≤ 240 px yakınında; HEAD imzaları eski kayıtla 63/63 uyuşuyordu).
    const simdi = await p.evaluate(() => {
      const eski = {}, out = {};
      for (const kod of Object.keys(YAPILAR)) { eski[kod] = YAPILAR[kod]; YAPILAR[kod] = []; }
      // YUV4 (2 Aralık 2026): Dünya Turu yuvaları bilerek ülke türüne (yuva-<kod>-<n>) geçti; kayıt bundan önce yazıldı. Duvar ve yuva
      // yerleşimini kayıtla karşılaştırmak için ülke yuva resimleri listeden geçici çıkarılır (oyun bu durumda eski genel türlere düşer).
      const yuvaListe = {};
      for (const k of Object.keys(GORSEL_LISTESI)) if (/^yuva-[a-z]{2}-[1-4]$/.test(k)) { yuvaListe[k] = GORSEL_LISTESI[k]; delete GORSEL_LISTESI[k]; }
      for (let n = 1; n <= 12; n++) { YT.kur({ bolum: n }); out[`bolum-${n}`] = YT.imza(); }
      for (let s = 1; s <= 51; s++) { const kod = ulkeSirada(s).kod; YT.kur({ tur: kod }); out[`ulke-${kod}`] = YT.imza(); }
      Object.assign(YAPILAR, eski);
      Object.assign(GORSEL_LISTESI, yuvaListe);
      // Tablo yerindeyken resmi gelmemiş (tablosuz) ülkeler de aynı kalmalı
      const tablolu = {};
      for (let s = 1; s <= 51; s++) { const kod = ulkeSirada(s).kod; if (yapiTablosu(kod)) continue; YT.kur({ tur: kod }); tablolu[`ulke-${kod}`] = YT.imza(); }
      return { out, tablolu };
    });
    await sina('8. klasik 12 bölüm ve tablosu boşaltılmış 51 ülke: duvar listesi bu işten önceki kayıtla (test/fixtures/yap1-duvarlar.json) birebir aynı', () => {
      assert.ok(fs.existsSync(KAYIT), 'kayıt dosyası yok');
      const kayit = JSON.parse(fs.readFileSync(KAYIT, 'utf8'));
      assert.equal(Object.keys(kayit).length, 63);
      const fark = [];
      for (const [k, v] of Object.entries(kayit)) {
        const s = simdi.out[k];
        if (!s) { fark.push(`${k} yok`); continue; }
        const j = JSON.parse(s);
        const yapisiz = JSON.stringify({ ...j, d: j.d.map((d) => d.slice(0, 7)) }); // kayıt bu işten önce yazıldı: anahtar sütunu yoktu
        if (j.d.some((d) => d[7])) fark.push(`${k}: tablosuzken yapı var`);
        if (ozet(yapisiz) !== v.ozet && ozet(s) !== v.ozet) fark.push(`${k} (duvar ${j.d.length}, kayıt ${v.duvar})`);
      }
      assert.deepEqual(fark, []);
    });
    await sina(`8. resmi gelmemiş ${51 - ETKIN.length} ülke tablo yerindeyken de kayıtla birebir aynı`, () => {
      const kayit = JSON.parse(fs.readFileSync(KAYIT, 'utf8'));
      const fark = [];
      for (const [k, s] of Object.entries(simdi.tablolu)) {
        const j = JSON.parse(s), yapisiz = JSON.stringify({ ...j, d: j.d.map((d) => d.slice(0, 7)) });
        if (ozet(yapisiz) !== kayit[k].ozet && ozet(s) !== kayit[k].ozet) fark.push(k);
      }
      assert.equal(Object.keys(simdi.tablolu).length, 51 - ETKIN.length);
      assert.deepEqual(fark, []);
    });

    // ---------- 10. Mermi, bomba, füze yapıyı değiştirmez ----------
    const atis = await p.evaluate(async () => {
      YT.kur({ tur: 'TR' });
      const o = game.walls.find((q) => q.anahtar && YT.bolge(q.x + q.w / 2) === 1);
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      game.player.x = o.x - 120; game.player.y = cy; game.camera.x = Math.max(0, game.player.x - game.W / 2); game.camera.y = Math.max(0, cy - game.H / 2);
      render();
      const foto = () => JSON.stringify([o.x, o.y, o.w, o.h, o.tur, o.anahtar, o.tema, o.tohum, o.aile, JSON.stringify(o.bicim), JSON.stringify(o.carpisma), game.walls.includes(o), game.walls.length]);
      const resimOzeti = () => { const r = engelResmi(o); if (!r || !r.c) return 'yok'; const c = r.c, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) >>> 0; return `${c.width}x${c.height}:${h}`; };
      const once = foto(), onceResim = resimOzeti();
      // Mermiler: yapının içine doğru 8 mermi
      for (let i = 0; i < 8; i++) game.projectiles.push({ x: game.player.x, y: game.player.y + (i - 4) * 6, vx: 600, vy: 0, life: 1.5, dmg: 5, charKey: game.player.charKey, pierce: 0, oyuncuMermisi: true });
      // Bomba: yapının ortasında patlar; füze: yapının arkasındaki hayalete
      game.ghosts.push({ x: o.x + o.w + 90, y: cy, r: 22, speed: 0, hp: 500, maxHp: 500, size: 40, _idx: 0 });
      bombaPatlat({ x1: cx, y1: cy, izle: false });
      const dx = game.ghosts[0].x - game.player.x, dy = game.ghosts[0].y - game.player.y, dd = Math.hypot(dx, dy);
      game.effects.push({ type: 'rocket', x: game.player.x, y: game.player.y, vx: dx / dd * 720, vy: dy / dd * 720, target: game.ghosts[0], damage: 25, life: dd / 720 + 0.5 });
      let enCokMermi = game.projectiles.length;
      for (let k = 0; k < 90; k++) { update(0.016, performance.now() + k * 16); if (k % 30 === 0) render(); }
      render();
      const mermiKaldi = game.projectiles.length;
      return { once, sonra: foto(), onceResim, sonraResim: resimOzeti(), enCokMermi, mermiKaldi, anahtar: o.anahtar };
    });
    await sina('10. yapıya mermi, bomba ve füze değince yapı kaydı ve resmi değişmez (mermiler yapıda söner)', () => {
      assert.equal(atis.sonra, atis.once);
      assert.notEqual(atis.onceResim, 'yok', 'yapının önbellek resmi yok');
      assert.equal(atis.sonraResim, atis.onceResim);
      assert.equal(atis.mermiKaldi, 0, `mermi kaldı: ${atis.mermiKaldi}`);
    });
    await p.close();

    // ---------- 9. Etiket: 6 dilde ----------
    const anahtarlar = [...new Set(Object.values(KAYNAK).flat().flatMap((y) => [y.ad, y.sehir]))];
    const etkinAnahtarlar = [...new Set(ETKIN.flatMap((k) => KAYNAK[k]).flatMap((y) => [y.ad, y.sehir]))];
    const etiketler = {};
    for (const dil of DILLER) {
      const q = await sayfaAc(dil);
      etiketler[dil] = await q.evaluate(async ({ anahtarlar }) => {
        const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
        const ciz = async (n) => { for (let i = 0; i < n; i++) { render(); await bekle(130); } };
        YT.kur({ tur: 'TR' });
        const out = { dil: DIL, eksik: DIL === 'tr' ? [] : anahtarlar.filter((k) => !(I18N[DIL] && typeof I18N[DIL][k] === 'string' && I18N[DIL][k].trim())), yapilar: [] };
        const domOnce = document.querySelectorAll('#screen-game *').length;
        const yapilar = game.walls.filter((o) => o.anahtar).sort((a, c) => a.x - c.x);
        for (const o of yapilar) {
          const ck = yolculukCizilenKutu(o, o.tur, o.tema);
          // Uzakta: etiket yok
          game.player.x = ck.x - 420; game.player.y = ck.y + ck.h / 2;
          game.camera.x = Math.max(0, Math.min(game.worldW - game.W, game.player.x - game.W / 2)); game.camera.y = Math.max(0, Math.min(game.worldH - game.H, game.player.y - game.H / 2));
          await ciz(4);
          const uzak = game._yapiEtiket ? game._yapiEtiket.metin : null;
          // Yakında (çizilen kutunun 60 px solunda)
          game.player.x = ck.x - 60;
          game.camera.x = Math.max(0, Math.min(game.worldW - game.W, game.player.x - game.W / 2));
          await ciz(5);
          const e = game._yapiEtiket ? JSON.parse(JSON.stringify(game._yapiEtiket)) : null;
          // 150 px ötede (140 px eşiğinin dışı): söner
          let hud = 0;
          for (const el of document.querySelectorAll('.hud > *')) { const r = el.getBoundingClientRect(); if (r.height > 0) hud = Math.max(hud, r.bottom); }
          let ust = null;
          if (e) { const el = document.elementFromPoint((e.kutu.x + e.kutu.w / 2) * (game.viewScale || 1), (e.kutu.y + e.kutu.h / 2) * (game.viewScale || 1)); ust = el ? el.id || el.className : null; }
          game.player.x = ck.x - 175;
          await ciz(5);
          const cikti = game._yapiEtiket ? game._yapiEtiket.metin : null;
          const s = yapiKaydi(o.anahtar);
          out.yapilar.push({ anahtar: o.anahtar, ad: s.ad, sehir: s.sehir, uzak, e, cikti, hud, ust, W: game.W, H: game.H });
        }
        out.domSonra = document.querySelectorAll('#screen-game *').length; out.domOnce = domOnce;
        return out;
      }, { anahtarlar });
      await q.close();
    }
    await sina('9. etiket: avcı yapıya yaklaşınca "ad · şehir" görünür, uzaklaşınca kaybolur (6 dil × 6 yapı)', () => {
      for (const dil of DILLER) {
        const r = etiketler[dil];
        assert.equal(r.dil, dil); assert.equal(r.yapilar.length, 6, `${dil}: ${r.yapilar.length} yapı`);
        for (const y of r.yapilar) {
          assert.equal(y.uzak, null, `${dil} ${y.anahtar}: uzakta etiket var`);
          assert.ok(y.e, `${dil} ${y.anahtar}: yakında etiket yok`);
          assert.equal(y.e.anahtar, y.anahtar); assert.equal(y.e.metin, `${y.ad} · ${y.sehir}`);
          assert.ok(y.e.alfa > 0.95, `${dil} ${y.anahtar} alfa ${y.e.alfa}`);
          assert.equal(y.cikti, null, `${dil} ${y.anahtar}: uzaklaşınca kaybolmadı`);
        }
      }
    });
    await sina(`9. çeviri: etkin ülkelerin ${etkinAnahtarlar.length} ad ve şehri 5 dilde sözlükte, etiket metni çevrilmiş (Türkçe kaynakla aynı değil)`, () => {
      for (const dil of DILLER.filter((d) => d !== 'tr')) {
        const r = etiketler[dil], eksik = r.eksik.filter((k) => etkinAnahtarlar.includes(k));
        assert.deepEqual(eksik, [], `${dil}`);
        for (const y of r.yapilar) {
          const s = KAYNAK.TR.find((q) => q.anahtar === y.anahtar);
          assert.notEqual(y.e && y.e.metin, `${s.ad} · ${s.sehir}`, `${dil} ${y.anahtar} çevrilmemiş`);
        }
      }
      for (const y of etiketler.tr.yapilar) { const s = KAYNAK.TR.find((q) => q.anahtar === y.anahtar); assert.equal(y.e.metin, `${s.ad} · ${s.sehir}`); }
    });
    await sina(`9. çeviri (I18N-3): 51 ülkenin ${anahtarlar.length} ad ve şehrinin hepsi 5 dilde sözlükte`, () => {
      for (const dil of DILLER.filter((d) => d !== 'tr')) assert.equal(etiketler[dil].eksik.length, 0, `${dil}: ${etiketler[dil].eksik.length} eksik (${etiketler[dil].eksik.slice(0, 4).join(' | ')})`);
    });
    await sina('9. etiket ekranın içinde, HUD ile çakışmaz, girdi yutmaz (DOM öğesi eklenmez; altındaki öğe tuval)', () => {
      for (const dil of DILLER) for (const y of etiketler[dil].yapilar) {
        const k = y.e.kutu;
        assert.ok(k.x >= 0 && k.x + k.w <= y.W + 0.5 && k.y >= 0 && k.y + k.h <= y.H + 0.5, `${dil} ${y.anahtar} ekran dışı ${JSON.stringify(k)}`);
        assert.ok(k.y >= y.hud, `${dil} ${y.anahtar}: etiket üstü ${k.y.toFixed(0)} < HUD altı ${y.hud.toFixed(0)}`);
        assert.equal(y.ust, 'game-canvas', `${dil} ${y.anahtar}: etiketin altındaki öğe ${y.ust}`);
      }
      for (const dil of DILLER) assert.equal(etiketler[dil].domSonra, etiketler[dil].domOnce, `${dil}: DOM öğesi eklendi`);
    });
    await sina('sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
  }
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
