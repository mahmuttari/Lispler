// TAK4 (6 Aralık 2026): takılma ölçüm aracı. Oyunu deneme sayfasındaki gibi açar (takilma-kaydi.js + deneme-guc.js +
// deneme-oto.js), 🤖 otomatik oynatıcıyı başlatır, telefon benzeri CPU yavaşlatmasıyla N dakika oynatır, arada duraklatıp
// sürdürür ve menüye dönüp yeniden başlar. Kaydedicinin her 15 sn'lik belgesi sahte bir db'ye düşer; sonda >100 ms kareler
// ekrana (oyun/durdu/menu), en pahalı alt işlere ve Long Animation Frame betiklerine göre özetlenir.
//   node araclar/takilma_olc.mjs [--dk 3] [--cpu 4] [--www www] [--json çıktı.json] [--genislik 390 --yukseklik 844 --dpr 2]
// Ortam: PLAYWRIGHT_MODULE, CHROMIUM (test/ yardımcılarıyla aynı).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (ad, v) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? process.argv[i + 1] : v; };
const DK = +arg('dk', 3), CPU = +arg('cpu', 4), WWW = path.resolve(KOK, arg('www', 'www'));
const GEN = +arg('genislik', 390), YUK = +arg('yukseklik', 844), DPR = +arg('dpr', 2);
const JSON_CIKTI = arg('json', null);
const IZ = process.argv.includes('--iz'); // Chrome iz kaydı: >100 ms görevlerin içi (işlev, GC, GPU, kod çözme)
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || 'playwright').href);

const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const EK = ['takilma-kaydi.js', 'deneme-guc.js', 'deneme-oto.js'];
const sunucu = http.createServer((q, r) => {
  const ad = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
  if (EK.includes(ad)) { r.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(KOK, 'araclar', ad)).pipe(r); }
  const f = path.join(WWW, ad);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  if (ad === 'index.html') {
    const t = fs.readFileSync(f, 'utf8').replace('<script src="game.js"></script>', '<script src="game.js"></script>\n' + EK.map((e) => `<script src="${e}"></script>`).join('\n'));
    r.writeHead(200, { 'content-type': 'text/html' }); return r.end(t);
  }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);

const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: GEN, height: YUK }, deviceScaleFactor: DPR, hasTouch: true });
const hatalar = [];
p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  window.__kayitlar = [];
  const koleksiyon = () => ({ doc: () => ({ set: async (v) => { window.__kayitlar.push(JSON.parse(JSON.stringify(v))); } }) });
  window.claude = { use: async (ad) => (ad === 'db' ? { collection: koleksiyon } : null) };
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|google-analytics/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGameParcali === 'function' && !!window.__denemeOtoRapor, null, { timeout: 60000 });
await p.waitForTimeout(3000);
const cdp = await p.context().newCDPSession(p);
if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await p.mouse.click(GEN / 2, YUK / 2); // ses bağlamı ilk dokunuşta açılır
await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/🤖/.test(b.textContent)) { b.click(); break; } });
const izOlaylar = [];
if (IZ) {
  cdp.on('Tracing.dataCollected', (e) => { for (const o of e.value) izOlaylar.push(o); });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await cdp.send('Tracing.start', { categories: 'toplevel,devtools.timeline,disabled-by-default-devtools.timeline,v8,v8.execute,blink.user_timing,gpu,disabled-by-default-v8.gc', transferMode: 'ReportEvents' });
}
const bitis = Date.now() + DK * 60000;
let dongu = 0;
while (Date.now() < bitis) {
  await p.waitForTimeout(20000);
  dongu++;
  // Duraklat → 3 sn → sürdür (kullanıcının "durdu" ekranı); her 3. turda menüye dönüş (oto yeniden başlatır)
  await p.evaluate(() => { if (game.running && !game.paused && typeof pauseGame === 'function') pauseGame(); });
  await p.waitForTimeout(3000);
  await p.evaluate((m) => { if (m && game.running && typeof quitToMenu === 'function') quitToMenu(); else if (game.paused && typeof resumeGame === 'function') resumeGame(); }, dongu % 3 === 0);
}
await p.evaluate(() => new Promise((r) => { dispatchEvent(new Event('pagehide')); setTimeout(r, 1500); }));
const kayitlar = await p.evaluate(() => window.__kayitlar);
let izOzet = null;
if (IZ) {
  const bitti = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.end'); await bitti;
  const { profile } = await cdp.send('Profiler.stop');
  izOzet = izCoz(izOlaylar, profile);
}
const oto = await p.evaluate(() => window.__denemeOtoRapor && window.__denemeOtoRapor());
await b.close(); sunucu.close();

// ---------- özet ----------
const olaylar = kayitlar.flatMap((k) => (k.olaylar || []).map((o) => ({ ...o, parca: k.parca })));
const kareTop = kayitlar.reduce((s, k) => s + (k.kareler || 0), 0);
const ozet = { dk: DK, cpu: CPU, ekran: [GEN, YUK, DPR], parca: kayitlar.length, kare: kareTop,
  ortMs: kareTop ? Math.round(kayitlar.reduce((s, k) => s + k.ortMs * k.kareler, 0) / kareTop * 10) / 10 : null,
  a50: kayitlar.reduce((s, k) => s + (k.a50 || 0), 0), a100: kayitlar.reduce((s, k) => s + (k.a100 || 0), 0),
  enUzun: Math.max(0, ...kayitlar.map((k) => k.enUzun || 0)), jsMax: Math.max(0, ...kayitlar.map((k) => k.jsMax || 0)),
  hatalar: hatalar.slice(0, 10), oto: oto && { oldurme: oto.oldurme, olum: oto.olum, hata: oto.hataSay ?? oto.hatalar?.length } };
const ekranlar = {};
for (const o of olaylar.filter((o) => o.dt > 100)) {
  const e = ekranlar[o.ekran] || (ekranlar[o.ekran] = { say: 0, enUzun: 0, alt: {}, betik: {} });
  e.say++; e.enUzun = Math.max(e.enUzun, o.dt);
  for (const [k, v] of o.alt || []) e.alt[k] = Math.round(((e.alt[k] || 0) + v) * 10) / 10;
  for (const l of o.loaf || []) for (const s of l.sc || []) { const k = String(s[1] || '?') + ' ' + String(s[2] || '').slice(0, 50); e.betik[k] = (e.betik[k] || 0) + s[0]; }
}
for (const e of Object.values(ekranlar)) {
  e.alt = Object.fromEntries(Object.entries(e.alt).sort((a, b) => b[1] - a[1]).slice(0, 10));
  e.betik = Object.fromEntries(Object.entries(e.betik).sort((a, b) => b[1] - a[1]).slice(0, 8));
}
ozet.ekranlar = ekranlar;
if (izOzet) ozet.iz = izOzet;
ozet.enUzunKareler = olaylar.sort((a, b) => b.dt - a.dt).slice(0, 12).map((o) => ({ dt: o.dt, ekran: o.ekran, js: o.js, bolum: o.bolum, hay: o.hay, mermi: o.mermi, bake: o.bakeFark, alt: (o.alt || []).slice(0, 4), loaf: (o.loaf || []).map((l) => ({ d: l.d, stil: l.stil, sc: (l.sc || []).slice(0, 2) })) }));
console.log(JSON.stringify(ozet, null, 1));
if (JSON_CIKTI) fs.writeFileSync(JSON_CIKTI, JSON.stringify({ ozet, kayitlar }, null, 1));

// Ana iş parçacığında (CrRendererMain) 100 ms'yi aşan her görevin içindeki olaylar: ad (FunctionCall'da işlev@dosya:satır) başına toplam süre
function izCoz(ev, profil) {
  const ana = new Set(ev.filter((e) => e.name === 'thread_name' && e.args && e.args.name === 'CrRendererMain').map((e) => e.pid + ':' + e.tid));
  const x = ev.filter((e) => e.ph === 'X' && ana.has(e.pid + ':' + e.tid));
  const gorevler = x.filter((e) => (e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask') && e.dur > 100000);
  const toplam = {}; const ornek = [];
  for (const g of gorevler) {
    const ic = {};
    for (const e of x) {
      if (e === g || e.ts < g.ts || e.ts + e.dur > g.ts + g.dur || e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask') continue;
      const d = e.args && e.args.data;
      let ad = e.name;
      if (d && (d.functionName || d.url)) ad += ' ' + (d.functionName || '?') + '@' + String(d.url || '').split('/').pop() + ':' + (d.lineNumber ?? '');
      else if (d && d.type) ad += ' ' + d.type;
      ic[ad] = (ic[ad] || 0) + e.dur / 1000;
    }
    for (const [k, v] of Object.entries(ic)) toplam[k] = (toplam[k] || 0) + v;
    ornek.push({ ms: Math.round(g.dur / 1000), ic: Object.entries(ic).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, Math.round(v)]) });
  }
  // Örnekleyici profil (aynı saat): uzun görevlerin içine düşen örneklerde oyun kodunun işlevleri (kapsayıcı süre)
  const islev = {};
  if (profil) {
    const dugum = new Map(profil.nodes.map((n) => [n.id, n])); const ebeveyn = new Map();
    for (const n of profil.nodes) for (const c of (n.children || [])) ebeveyn.set(c, n.id);
    const pencere = gorevler.map((g) => [g.ts, g.ts + g.dur]).sort((a, b) => a[0] - b[0]);
    let t = profil.startTime;
    profil.samples.forEach((id, i) => {
      const d = profil.timeDeltas[i] || 0; t += d;
      if (!pencere.some(([a, b]) => t >= a && t <= b)) return;
      const gor = new Set(); let x = id;
      while (x) { const cf = dugum.get(x).callFrame; if (cf.url && !/deneme-oto|takilma-kaydi/.test(cf.url)) { const k = `${cf.functionName || '(anon)'}@${cf.url.split('/').pop()}:${cf.lineNumber + 1}`; if (!gor.has(k)) { gor.add(k); islev[k] = (islev[k] || 0) + d / 1000; } } x = ebeveyn.get(x); }
    });
  }
  return { islev: Object.entries(islev).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, Math.round(v)]), gorev100: gorevler.length, toplam: Object.entries(toplam).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [k, Math.round(v)]), enUzun: ornek.sort((a, b) => b.ms - a.ms).slice(0, 10) };
}
