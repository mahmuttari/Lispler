import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const WWW = process.argv[2];
// CSP1: Claude uygulamasındaki deneme sayfası fetch ile data:/blob: okuyamıyor (connect-src); avcılar o kuralla da yeni modelden çizilmeli
const CSP = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data:; img-src 'self' data:; media-src 'self' data:; connect-src 'self'";
const { chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
const s = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/^\/+/,'') || 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { ...(/[?&]csp=1/.test(q.url) && f.endsWith('.html') ? { 'content-security-policy': CSP } : {}), 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const hata = []; p.on('pageerror', (e) => hata.push(e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/index.html`);
await p.waitForFunction(() => typeof startGame === 'function', null, { timeout: 30000 });
await p.waitForTimeout(3000);
const r = await p.evaluate(() => { startGame({ tur: true, ulke: ulkeKodla('TR').sira }); game.paused = true; for (let i = 0; i < 10; i++) render(); return { gorsel: Object.keys(GORSEL).length, zemin: !!gorsel('aile-KS-zemin'), tema1: gorsel('tema1-zemin') && gorsel('tema1-zemin').naturalWidth, tabela: !!gorsel('tabela-1'), kopru: !!gorsel('kopru-kapali') }; });
// AVC1: AVCI_GLB'deki avcılar paketten (window.MODEL_PAKET) yüklenmiş olmalı
const avci = await p.evaluate(async () => { for (let i = 0; i < 100 && !(window.UcAvci && window.UcAvci.hazir); i++) await new Promise((r) => setTimeout(r, 100)); const u = window.UcAvci && window.UcAvci._test; if (!u || !u.avciGlbDurum) return null; await Promise.all(u.avciGlbDurum().liste.map((k) => u.avciGlbBekle(k))); return u.avciGlbDurum(); });
console.log('avcı GLB:', avci ? `yüklenen=${avci.yuklenen.join(',')} yedek=${avci.yedek.join(',')}` : 'UcAvci yok', avci && avci.yedek.length ? '✗ YEDEKTE KALAN VAR' : '');
console.log(JSON.stringify(r), 'hatalar', hata);
const pc = await b.newPage({ viewport: { width: 390, height: 844 } });
const cspIhlal = []; pc.on('console', (m) => { if (/Content Security Policy/.test(m.text())) cspIhlal.push(m.text().slice(0, 120)); });
await pc.goto(`http://127.0.0.1:${s.address().port}/index.html?csp=1`);
await pc.waitForFunction(() => typeof startGame === 'function', null, { timeout: 60000 });
const cspAvci = await pc.evaluate(async () => { for (let i = 0; i < 100 && !(window.UcAvci && window.UcAvci.hazir); i++) await new Promise((r) => setTimeout(r, 100)); const u = window.UcAvci && window.UcAvci._test; if (!u) return null;
  for (const k of ['kinkin', 'silsen']) u.rigAl(k, 0, ''); await Promise.all(['kinkin', 'silsen'].map((k) => u.avciGlbBekle(k)));
  let doku = 0; u.rigAl('kinkin', 0, '').kok.traverse((m) => { if (m.isMesh && m.material && m.material.map && m.material.map.image) doku++; });
  const d = u.avciGlbDurum(); return { yuklenen: d.yuklenen, yedek: d.yedek, doku }; });
const cspTamam = cspAvci && cspAvci.yedek.length === 0 && cspAvci.yuklenen.includes('kinkin') && cspAvci.doku > 0;
console.log('CSP altında avcı GLB:', cspAvci ? `yüklenen=${cspAvci.yuklenen.join(',')} yedek=${cspAvci.yedek.join(',') || '-'} dokulu ağ=${cspAvci.doku}` : 'UcAvci yok', cspTamam ? '' : '✗ CSP ALTINDA ESKİ İSKELET/DOKUSUZ', cspIhlal.length ? 'ihlal: ' + cspIhlal[0] : '');
await b.close(); s.close();
if (!cspTamam) process.exitCode = 1;
