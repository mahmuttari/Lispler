// Hayalet Avcıları — POZ4: kalan beş avcı (Beri, Fanatik, Kinkin, Kornet, Ponko) için kartta pozlu Meshy modelleri. Kalıp: poz3.test.mjs.
// Çalıştırma: node test/poz4.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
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
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const CK = ['beti', 'fanatik', 'kinkin', 'kornet', 'ponko'];
function dosyaAdi(ck, ci) {
  if (ci === 0) return `avci-${ck}-poz.glb`;
  return `avci-${ck}-${ci + 1}-poz.glb`;
}
function dosyaYolu(ck, ci) { return path.join(WWW, 'model', dosyaAdi(ck, ci)); }
function dosyaVar(ck, ci) { return fs.existsSync(dosyaYolu(ck, ci)); }

// ---- a) Node tarafı sınamaları ----
await sina('a1) POZ_TABLO: dosya varsa model===true, yoksa model!==true; gul.model===true', async () => {
  const mod = await import(pathToFileURL(path.join(WWW, 'poz-tablo.js')).href);
  const POZ_TABLO = mod.POZ_TABLO || (mod.default && mod.default.POZ_TABLO);
  assert.ok(POZ_TABLO, 'POZ_TABLO yok');
  assert.equal(POZ_TABLO.gul.model, true, 'gul.model true değil');
  for (const ck of CK) {
    const t = POZ_TABLO[ck];
    assert.ok(t, `POZ_TABLO[${ck}] yok`);
    const herhangi = [0, 1, 2].some((ci) => dosyaVar(ck, ci));
    if (herhangi) {
      assert.equal(t.model, true, `${ck}: dosya var ama model true değil`);
    } else {
      assert.notEqual(t.model, true, `${ck}: dosya yok ama model true (boşuna 404 istemi olur)`);
    }
  }
});

await sina('a2) Var olan her GLB geçerli, ≤1.2MB, en az bir mesh ve bir image', async () => {
  let denetlenen = 0;
  for (const ck of CK) {
    for (const ci of [0, 1, 2]) {
      if (!dosyaVar(ck, ci)) continue;
      denetlenen++;
      const ad = dosyaAdi(ck, ci);
      const buf = fs.readFileSync(dosyaYolu(ck, ci));
      assert.ok(buf.length < 1.2 * 1024 * 1024, `${ad} boyut ${buf.length} ≥ 1.2MB`);
      assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${ad} sihirli bayt yanlış`);
      const surum = buf.readUInt32LE(4);
      const toplam = buf.readUInt32LE(8);
      assert.equal(surum, 2, `${ad} sürüm ${surum}`);
      assert.equal(toplam, buf.length, `${ad} toplam uzunluk ${toplam} ≠ ${buf.length}`);
      const parcaUzunluk = buf.readUInt32LE(12);
      const parcaTur = buf.toString('ascii', 16, 20);
      assert.equal(parcaTur, 'JSON', `${ad} ilk parça JSON değil`);
      const json = JSON.parse(buf.toString('utf8', 20, 20 + parcaUzunluk));
      assert.ok((json.meshes || []).length >= 1, `${ad} mesh yok`);
      assert.ok((json.images || []).length >= 1, `${ad} image yok`);
    }
  }
  if (denetlenen === 0) console.log('  (a2: hiç GLB dosyası yok, denetim boş)');
});

// ---- Sunucu ----
const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  fs.readFile(dosya, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const port = sunucu.address().port;
const adres = `http://127.0.0.1:${port}/index.html`;

// ---- Tarayıcı ----
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });

async function sayfaAc(en, boy, kurulum) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(`${en}x${boy}: ${e.stack || e.message}`));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (kurulum) await kurulum(p);
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.UcAvci && window.UcAvci.hazir);
  return { p, ctx, hatalar };
}

// Kart yardımcısı: konumlu div ekler ve canliOnizleme çağırır
async function kart(p, ck, ci, poz) {
  await p.evaluate(([ckk, cii, pp]) => {
    const kap = document.createElement('div');
    kap.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:600px;z-index:99999;';
    const el = document.createElement('div');
    el.id = 'test-kart';
    el.style.cssText = 'position:absolute;inset:0;';
    kap.appendChild(el);
    document.body.appendChild(kap);
    window.canliOnizleme(el, ckk, cii, { atis: false, yalniz3d: true, olcek: 1.2, ayak: 0.56, poz: pp });
  }, [ck, ci, poz]);
}

// Koşul doğru olana dek 200 ms aralıkla dene (en çok 60 sn)
async function bekle(fn, ms = 60000) {
  const t0 = Date.now();
  for (;;) {
    if (await fn()) return;
    if (Date.now() - t0 > ms) throw new Error('bekle zaman aşımı');
    await new Promise((r) => setTimeout(r, 200));
  }
}

// Tuval piksel analizi
async function tuvalAnaliz(p) {
  return await p.evaluate(() => {
    const el = document.getElementById('test-kart');
    const c = el && el.querySelector('canvas');
    if (!c) return null;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    const img = ctx.getImageData(0, 0, w, h).data;
    let opak = 0;
    let minY = h, maxY = -1;
    let ustOpak = 0, altOpak = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = img[(y * w + x) * 4 + 3];
        if (a > 40) {
          opak++;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          if (y < 2) ustOpak++;
          if (y >= h - 2) altOpak++;
        }
      }
    }
    return { w, h, opak, minY, maxY, ustOpak, altOpak };
  });
}

// b1) Var olan her dosya için: kart çizilir, sayaç artar, kutu %50–%98, taşma yok
for (const ck of CK) {
  for (const ci of [0, 1, 2]) {
    if (!dosyaVar(ck, ci)) continue;
    await sina(`b1) ${ck} kostüm ${ci}: pozlu model çiziliyor, kutu %50–%98, taşma yok`, async () => {
      const { p, ctx } = await sayfaAc(800, 900);
      try {
        await kart(p, ck, ci, true);
        await bekle(async () => (await p.evaluate(([k, c]) => window.UcAvci.pozModelDurum(k, c), [ck, ci])) === 'hazir');
        await new Promise((r) => setTimeout(r, 1000));
        const n0 = await p.evaluate(() => window.UcAvci.pozModelCizimSay());
        await new Promise((r) => setTimeout(r, 1000));
        const n1 = await p.evaluate(() => window.UcAvci.pozModelCizimSay());
        assert.ok(n1 > n0, `pozlu model çizilmiyor (sayaç ${n0} -> ${n1})`);
        const a = await tuvalAnaliz(p);
        assert.ok(a, 'tuval yok');
        assert.ok(a.opak > 3000, `opak piksel ${a.opak} ≤ 3000`);
        const yuk = a.maxY - a.minY + 1;
        const oran = yuk / a.h;
        assert.ok(oran >= 0.5 && oran <= 0.98, `kutu yüksekliği oranı ${oran.toFixed(3)} ∉ [0.5,0.98]`);
        assert.equal(a.ustOpak, 0, `üst 2 satırda ${a.ustOpak} opak piksel`);
        assert.equal(a.altOpak, 0, `alt 2 satırda ${a.altOpak} opak piksel`);
      } finally { await ctx.close(); }
    });
  }
}

// b2) model===true olan ama dosyası OLMAYAN her kostüm için: iskelet yedeği çizilir
{
  const eksikler = [];
  const mod = await import(pathToFileURL(path.join(WWW, 'poz-tablo.js')).href);
  const POZ_TABLO = mod.POZ_TABLO || (mod.default && mod.default.POZ_TABLO);
  for (const ck of CK) {
    const t = POZ_TABLO && POZ_TABLO[ck];
    if (!t || t.model !== true) continue;
    for (const ci of [0, 1, 2]) {
      if (!dosyaVar(ck, ci)) eksikler.push([ck, ci]);
    }
  }
  if (eksikler.length === 0) {
    sonuclar.push('✓ b2) atlandı (eksik kostüm yok)');
  } else {
    for (const [ck, ci] of eksikler) {
      await sina(`b2) ${ck} kostüm ${ci}: dosya yok, iskelet yedeği çizilir, sayfa hatası yok`, async () => {
        const { p, ctx, hatalar } = await sayfaAc(800, 900);
        try {
          await kart(p, ck, ci, true);
          await new Promise((r) => setTimeout(r, 4000));
          const a = await tuvalAnaliz(p);
          assert.ok(a, 'tuval yok');
          assert.ok(a.opak > 3000, `opak piksel ${a.opak} ≤ 3000 (iskelet yedeği çizilmiyor)`);
          assert.equal(hatalar.length, 0, `hatalar: ${hatalar.join(' | ')}`);
        } finally { await ctx.close(); }
      });
    }
  }
}

// b3) Hiç pageerror yok
await sina('b3) hiç pageerror yok', async () => {
  const { p, ctx, hatalar } = await sayfaAc(800, 900);
  try {
    const ilkVar = (() => {
      for (const ck of CK) for (const ci of [0, 1, 2]) if (dosyaVar(ck, ci)) return [ck, ci];
      return null;
    })();
    if (ilkVar) {
      await kart(p, ilkVar[0], ilkVar[1], true);
      await bekle(async () => (await p.evaluate(([k, c]) => window.UcAvci.pozModelDurum(k, c), ilkVar)) === 'hazir');
      await new Promise((r) => setTimeout(r, 1000));
    } else {
      await new Promise((r) => setTimeout(r, 2000));
    }
    assert.equal(hatalar.length, 0, `hatalar: ${hatalar.join(' | ')}`);
  } finally { await ctx.close(); }
});

await b.close();
sunucu.close();
for (const s of sonuclar) console.log(s);
const kotu = sonuclar.filter((s) => s.startsWith('✗'));
const gecen = sonuclar.length - kotu.length;
console.log(`\npoz4 ${gecen}/${sonuclar.length}`);
if (kotu.length) { console.error(`${kotu.length} sınama başarısız`); process.exitCode = 1; }
