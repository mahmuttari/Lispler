// Hayalet Avcıları SFX2: sentez efektlerinin ElevenLabs dosyaları (www/sfx/oyun/) — çevrimdışı sınama.
// Her sentez sesine karşılık dosya(lar) var; boyut sınırı; çalma yolu dosyayı seçer, yoksa sentez yedeğine düşer;
// torba aynı sesi art arda vermez; sayfa hatası yok. Çalıştırma: node test/sfx2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

// (a) dosya düzeni: ses-sentez.js'teki sentez adları ve sürüm sayıları, kayıt dosyası, boyut
const kayit = JSON.parse(fs.readFileSync(path.join(KOK, 'araclar', 'sfx-oyun-kayit.json'), 'utf8'));
const kaynak = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
// Kaybetme müziği (Suno, 3 Aralık 2026: "Kaybetme müziğini değiştir. Daha düzgün bir şey."): kısa bir ezgi, efekt değil; 5-9 sn ve 120 KB'a kadar
const MUZIK_SES = { lose: { sure: 9.0, bayt: 120 * 1024 } };
// TAV1 (9 Aralık 2026): tava sesleri şimdilik yalnız sentez; ElevenLabs anahtarı bu makinede yok (istemler araclar/sfx_oyun.py S tablosunda).
// Kayıt üretilince buradan çıkarılır (aşağıdaki sınama, kaydı olan bir adın bu listede kalmasına izin vermez).
const KAYIT_BEKLEYEN = new Set(['timsahViyak', 'botOl', 'minyonOl']); // BTS1: bot/minyon ölüm sesi şimdilik sentez // TAV-S1: tavaVur ElevenLabs kaydı geldi; CAM1: camKir kayıtları geldi (3 sürüm)
const SENTEZ = [...kaynak.matchAll(/^\s*tanim\("(\w+)",\s*([\d.]+)/gm)].map((m) => [m[1], parseFloat(m[2])]);
sina('ses-sentez.js en az 36 sentez sesi tanımlar', () => assert.ok(SENTEZ.length >= 36, String(SENTEZ.length)));
sina('her sentez sesine karşılık kayıtta ve diskte en az 1 dosya var; boyut 1..30 KB', () => {
  for (const [ad] of SENTEZ) {
    if (KAYIT_BEKLEYEN.has(ad)) continue; // TAV1
    const e = kayit.sesler[ad];
    assert.ok(e && e.surum_sayisi >= 1, `kayıt yok: ${ad}`);
    for (let n = 1; n <= e.surum_sayisi; n++) {
      const f = path.join(WWW, 'sfx', 'oyun', `${ad}-${n}.m4a`);
      assert.ok(fs.existsSync(f), `dosya yok: ${ad}-${n}`);
      const b = fs.statSync(f).size;
      assert.ok(b > 1000 && b <= (MUZIK_SES[ad] ? MUZIK_SES[ad].bayt : 30 * 1024), `${ad}-${n}: ${b} bayt`);
      assert.ok(e.surumler[n - 1].istem, `istem yok: ${ad}-${n}`);
    }
  }
});
sina('kayıt bekleyen sesler gerçekten kayıtsız ve sentezde tanımlı (TAV1)', () => {
  for (const ad of KAYIT_BEKLEYEN) { assert.ok(SENTEZ.some(([a]) => a === ad), `sentezde yok: ${ad}`); assert.ok(!kayit.sesler[ad], `kaydı var, KAYIT_BEKLEYEN'den çıkar: ${ad}`); }
});
sina('sık çalanlar (fire*, hit, kill, pickup, click) 3 sürümlü; adı geçen bomba/simsek/buz en az 2', () => {
  assert.equal(kayit.sesler.click.surum_sayisi, 3, 'click (arayüz sesi)');
  for (const ad of ['fire', 'fireBaloncuk', 'fireLazer', 'fireYesil', 'firePompali', 'hit', 'kill']) assert.ok(kayit.sesler[ad].surum_sayisi >= 3, ad); // SFX4: 10 sürüm
  assert.ok(kayit.sesler.pickup.surum_sayisi >= 6, 'pickup (SFX3: çın çın, en az 6 sürüm)');
  for (const ad of ['bomba', 'simsek', 'buz']) assert.ok(kayit.sesler[ad].surum_sayisi >= 2, ad);
});
sina('kayıttaki ölçümler: tepe 0.35..0.95, başta sessizlik < 30 ms, süre 0.15..3.2 sn', () => {
  for (const [ad, e] of Object.entries(kayit.sesler)) for (const s of e.surumler) {
    const o = s.olcum; assert.ok(o, `${ad}: ölçüm yok`);
    assert.ok(o.tepe >= 0.35 && o.tepe <= 0.95, `${ad}: tepe ${o.tepe}`);
    assert.ok(o.bas_sessizlik_ms < 30, `${ad}: baş sessizlik ${o.bas_sessizlik_ms}`);
    assert.ok(o.sure >= 0.15 && o.sure <= (MUZIK_SES[ad] ? MUZIK_SES[ad].sure : 3.2), `${ad}: süre ${o.sure}`);
  }
});
sina('kredi kaydı var ve harcanan 15.000 bütçesini aşmaz', () => {
  assert.ok(kayit.kredi.harcanan >= 0 && kayit.kredi.harcanan <= 15000, String(kayit.kredi.harcanan));
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const hatalar = [];
async function sayfa(dosyaEngelle) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
    window.__kaynaklar = [];
    const asil = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () { const s = asil.call(this); window.__kaynaklar.push(s); return s; };
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  if (dosyaEngelle) await p.route(/\/sfx\/oyun\//, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof audio === 'object' && typeof window.SES_ADLARI !== 'undefined' && typeof audio.sesDosyalariYukle === 'function');
  await p.evaluate(() => audio.init());
  await p.waitForFunction(() => audio.sesHazirSayisi() === window.SES_ADLARI.length, null, { timeout: 90000 });
  return p;
}

try {
  // ---- dosyalar yüklenir ve çalma yolu dosyayı seçer ----
  const p = await sayfa(false);
  await p.evaluate(() => audio.sesDosyalariYukle());
  await p.evaluate(() => Promise.all(Object.keys(window.SES_DOSYA_SURUM).map((ad) => audio.silahHazirla(ad)))); // SLS1: silah sesleri tembel yüklenir
  const d = await p.evaluate(([MUZIK, BEKLEYEN]) => {
    const adlar = window.SES_ADLARI, eksik = [], kisa = [];
    let toplam = 0;
    for (const ad of adlar) {
      if (BEKLEYEN.includes(ad)) continue; // TAV1: kayıt bekleyen (yalnız sentez)
      const sayi = window.SES_DOSYA_SURUM[ad] || 0;
      if (!sayi) { eksik.push(ad + ':tablo'); continue; }
      // SES5: seçimi olan adlarda yalnız seçili sürümler yüklenir
      const nler = (window.SES_SECIM && window.SES_SECIM[ad]) || Array.from({ length: sayi }, (_, i) => i + 1);
      for (const n of nler) {
        const t = audio.sesDosyaTampon(ad, n);
        if (!t) { eksik.push(`${ad}-${n}`); continue; }
        toplam++;
        // SFX5: müzik niteliğindeki sesler (lose: Suno ezgisi) stereo ve uzun olabilir
        const m = MUZIK[ad];
        if ((!m && t.numberOfChannels !== 1) || t.duration < 0.15 || t.duration > (m ? m.sure : 3.2)) kisa.push(`${ad}-${n}:${t.duration.toFixed(2)}`);
      }
    }
    return { eksik, kisa, toplam, adSayisi: adlar.length - BEKLEYEN.length };
  }, [MUZIK_SES, [...KAYIT_BEKLEYEN]]);
  sina('tarayıcı bütün dosyaları çözer (mono, 0.15..3.2 sn; müzik sesleri kendi sınırıyla)', () => {
    assert.deepEqual(d.eksik, []); assert.deepEqual(d.kisa, []);
    assert.ok(d.toplam >= d.adSayisi, `${d.toplam}`);
  });

  const secim = await p.evaluate(async () => {
    audio.enabled = true;
    const sonuc = {};
    for (const ad of ['bomba', 'simsek', 'buz', 'click', 'fire', 'win', 'gok']) {
      await new Promise((r) => setTimeout(r, 120)); // efekt arası/ses sınırı kapıları açık kalsın
      const once = window.__kaynaklar.length;
      const sira = audio.sesDosyaSurumu(ad, false);              // çalmadan önce bakılan sürüm
      const ok = audio[ad]();
      const yeni = window.__kaynaklar.slice(once);
      const buf = yeni.length ? yeni[yeni.length - 1].buffer : null;
      sonuc[ad] = { ok, dosyadan: !!buf && buf === audio.sesDosyaTampon(ad, sira), sentezden: !!buf && buf === audio.sesTampon(ad) };
    }
    return sonuc;
  });
  sina('çalma yolu önce ElevenLabs dosyasını çalar (sentez tamponu değil)', () => {
    for (const [ad, s] of Object.entries(secim)) { assert.ok(s.ok, `${ad} çalmadı`); assert.ok(s.dosyadan && !s.sentezden, `${ad}: dosya değil ${JSON.stringify(s)}`); }
  });

  // ---- torba: art arda aynı sürüm yok, her tur bütün sürümler ----
  const torba = await p.evaluate(() => {
    const out = {};
    for (const ad of ['click', 'fire', 'hit', 'kill', 'pickup', 'bomba', 'simsek', 'buz', 'gem']) {
      const dizi = [];
      for (let i = 0; i < 300; i++) dizi.push(audio.sesDosyaSurumu(ad, true));
      out[ad] = { sayi: (window.SES_SECIM && window.SES_SECIM[ad] || []).length || window.SES_DOSYA_SURUM[ad], dizi };
    }
    return out;
  });
  sina('torba aynı sesi art arda vermez ve her turda bütün sürümleri dolaşır', () => {
    for (const [ad, t] of Object.entries(torba)) {
      if (t.sayi > 1) for (let i = 1; i < t.dizi.length; i++) assert.notEqual(t.dizi[i], t.dizi[i - 1], `${ad}: art arda ${t.dizi[i]} (${i})`);
      const say = {};
      for (const n of t.dizi) say[n] = (say[n] || 0) + 1;
      assert.equal(Object.keys(say).length, t.sayi, `${ad}: bütün sürümler çıkmadı`);
      const v = Object.values(say);
      assert.ok(Math.max(...v) - Math.min(...v) <= 2, `${ad}: dağılım dengesiz ${JSON.stringify(say)}`); // torba: tur başına her sürüm bir kez
    }
  });
  // tuket=false torbadan düşmez
  const bak = await p.evaluate(() => { const a = audio.sesDosyaSurumu('fire', false), b2 = audio.sesDosyaSurumu('fire', false); return a === b2; });
  sina('tuket=false torbadan düşmez', () => assert.ok(bak));

  // ---- ses kapalıyken ve ses ayarı 0 iken çalmaz (karışıma uyum) ----
  const kisik = await p.evaluate(() => {
    const once = window.__kaynaklar.length;
    audio.enabled = false; const a = audio.bomba(); audio.enabled = true;
    const v = audio.volumes; audio.volumes = Object.assign({}, v, { sfx: 0 });
    const c = audio.bomba(); audio.volumes = v;
    return { a, c, yeni: window.__kaynaklar.length - once };
  });
  sina('ses kapalı ya da sfx ses ayarı 0 iken dosya sesi çalmaz', () => { assert.equal(kisik.a, false); assert.equal(kisik.c, false); assert.equal(kisik.yeni, 0); });
  await p.close();

  // ---- dosyalar yüklenemezse (çevrimdışı/404) sentez yedeği çalar ----
  const q = await sayfa(true);
  await q.evaluate(() => audio.sesDosyalariYukle());
  const yedek = await q.evaluate(async () => {
    audio.enabled = true;
    const sonuc = { yuklenen: window.SES_ADLARI.filter((ad) => audio.sesDosyaSayisi(ad) > 0).length };
    for (const ad of ['bomba', 'simsek', 'buz', 'click', 'fire']) {
      await new Promise((r) => setTimeout(r, 120));
      const once = window.__kaynaklar.length;
      const ok = audio[ad]();
      const yeni = window.__kaynaklar.slice(once);
      const buf = yeni.length ? yeni[yeni.length - 1].buffer : null;
      sonuc[ad] = { ok, sentezden: !!buf && buf === audio.sesTampon(ad) };
    }
    return sonuc;
  });
  sina('dosyalar yüklenemezse sentez yedeği çalar', () => {
    assert.equal(yedek.yuklenen, 0);
    for (const ad of ['bomba', 'simsek', 'buz', 'click', 'fire']) assert.ok(yedek[ad].ok && yedek[ad].sentezden, `${ad}: ${JSON.stringify(yedek[ad])}`);
  });
  await q.close();
} finally {
  await b.close();
  sunucu.close();
}
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
console.log(sonuclar.join('\n'));
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(basarisiz ? `\n${basarisiz} sınama BAŞARISIZ` : `\n${sonuclar.length} sınama geçti`);
process.exit(basarisiz ? 1 : 0);
