import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const WWW = process.argv[2];
const { chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
const s = http.createServer((q, r) => { const f = path.join(WWW, decodeURIComponent(new URL(q.url,'http://x').pathname).replace(/^\/+/,'') || 'index.html');
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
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
await b.close(); s.close();
