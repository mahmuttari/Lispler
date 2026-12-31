// Hayalet Avcıları — BTS1: yardımcı bot ve boss minyonu ölünce tatlı (korkutucu olmayan) ölüm sesi çalar; sıradan hayalet eski "kill" sesinde kalır.
// Çalıştırma: node test/bts1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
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
const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  fs.readFile(dosya, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' }); res.end(d); });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
async function sayfaAc() {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  return { p, ctx, hatalar };
}

const { p, ctx, hatalar } = await sayfaAc();
const d = await p.evaluate(() => {
  window.requestAnimationFrame = () => 0;
  const cagri = [];
  for (const ad of ['botOl', 'minyonOl', 'kill', 'camKir']) { const asil = audio[ad]; audio[ad] = function (...a) { cagri.push(ad); return asil.apply(this, a); }; }
  startGame(); game.paused = false; game.running = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
  game.ghosts = []; game.pickups = [];
  // 1) yardımcı bot ölür
  game.bot = game.bot || { x: game.player.x + 60, y: game.player.y, hp: 1, maxHp: 1, hitFlash: 0 }; // startGame botu kurmadıysa basit bot
  cagri.length = 0; damageBot(9999); const bot = cagri.slice(); const botYok = game.bot === null;
  // 2) boss minyonu ölür
  const m = { x: game.player.x + 80, y: game.player.y, r: 14, speed: 0, hp: 0, maxHp: 1, size: 26, fromBoss: true };
  game.ghosts.push(m); cagri.length = 0; killGhost(m, game.ghosts.indexOf(m)); const minyon = cagri.slice();
  // 3) sıradan hayalet ölür
  const h = { x: game.player.x + 80, y: game.player.y, r: 22, speed: 0, hp: 0, maxHp: 3, size: 40 };
  game.ghosts.push(h); cagri.length = 0; killGhost(h, game.ghosts.indexOf(h)); const sira = cagri.slice();
  return { bot, botYok, minyon, sira, adlar: window.SES_ADLARI.filter((a) => a === 'botOl' || a === 'minyonOl') };
});
await sina('a) bot ölünce botOl çalar, bot kalkar', () => { assert.ok(d.bot.includes('botOl'), JSON.stringify(d.bot)); assert.ok(d.botYok); });
await sina('b) boss minyonu ölünce minyonOl çalar, kill çalmaz', () => { assert.ok(d.minyon.includes('minyonOl'), JSON.stringify(d.minyon)); assert.ok(!d.minyon.includes('kill'), JSON.stringify(d.minyon)); });
await sina('c) sıradan hayalet eski kill sesinde', () => { assert.ok(d.sira.includes('kill') && !d.sira.includes('minyonOl'), JSON.stringify(d.sira)); });
await sina('d) iki ses de sentezde tanımlı (SES_ADLARI)', () => { assert.deepEqual(d.adlar.slice().sort(), ['botOl', 'minyonOl']); });
await sina('e) yeni ses tanımlarında Math.random yok; çığlık/patlama yerine yumuşak notalar', () => {
  const k = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
  const i = k.indexOf('tanim("botOl"'), j = k.indexOf('tanim("minyonOl"');
  assert.ok(i > 0 && j > i);
  const parca = k.slice(i, k.indexOf('});', j) + 3);
  assert.ok(!parca.includes('Math.random'));
  assert.ok(!/sawtooth/.test(parca), 'sert testere dalgası yok');
});
await sina('f) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
await ctx.close();

for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter(s => s.startsWith('✗')).length;
console.log(`bts1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
