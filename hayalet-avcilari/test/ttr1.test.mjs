// TTR1: (a) kurucu bildirimi yalnız rol gerçekten oturunca çıkar; (b) söz şeridi küçük ülke haritasının altında kalmaz.
// Çalıştırma: node test/ttr1.test.mjs   (tarayıcı gerekmez: işlevler kaynaktan alınıp sahte ortamda koşar)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www'), oku = (f) => fs.readFileSync(path.join(WWW, f), 'utf8');
const kes = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const sonuc = []; const sina = async (ad, f) => { try { await f(); sonuc.push('✓ ' + ad); } catch (e) { sonuc.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } };
const G = oku('game.js'), hostKod = kes(G, 'function hostDegisti(', 'function durumDegisti(');
function oda() {
  const yazi = [], saat = []; let coz = null;
  const c = { online: { roomId: 'o1', uid: 'ben', mode: 'client', cachedRoom: { hostUid: 'ali', players: { ali: { name: 'Ali' }, ben: { name: 'Ben' }, can: { name: 'Can' } } } }, game: { running: true }, t: (s, d) => s.replace(/\{(\w+)\}/g, (_, k) => d[k]),
    showToast: (m) => yazi.push(m), lobidemi: () => false, renderLobby() {}, odaKapandi() {}, hostOl() { c.online.mode = 'host'; }, istemciOl() { c.online.mode = 'client'; }, oyuncuMagarada: () => false,
    setTimeout: (f) => saat.push(f), clearTimeout: (i) => { saat[i - 1] = null; }, rtdb: { patch: () => new Promise((r) => { coz = r; }) } };
  vm.createContext(c); vm.runInContext(hostKod, c);
  return { c, yazi, sure: () => saat.splice(0, saat.length, ...saat.map(() => null)).forEach((f) => f && f()), yanit: async () => { coz(null); await new Promise((r) => setImmediate(r)); } };
}
await sina('sunucu geri çevirirse "Artık sen Host\'sun!" hiç çıkmaz', async () => { const o = oda(); o.c.hostYaz('ben', 'Ben'); o.c.hostDegisti('ben'); o.sure(); assert.deepEqual(o.yazi, []); o.c.hostDegisti('ali'); await o.yanit(); o.sure(); assert.deepEqual(o.yazi, []); assert.equal(o.c.online.mode, 'client'); });
await sina('rol kabul edilirse bildirim bir kez çıkar', async () => { const o = oda(); o.c.hostYaz('ben', 'Ben'); o.c.hostDegisti('ben'); await o.yanit(); assert.deepEqual(o.yazi, []); o.sure(); assert.deepEqual(o.yazi, ["👑 Artık sen Host'sun!"]); assert.equal(o.c.online.mode, 'host'); });
await sina('başka kurucu bildirilir; ara adım yazılmaz', async () => { const o = oda(); o.c.hostDegisti('ben'); o.c.hostDegisti('can'); o.sure(); assert.deepEqual(o.yazi, ['👑 Yeni host: Can']); });
await sina('odadan çıkınca bekleyen bildirim çıkmaz', async () => { const o = oda(); o.c.hostDegisti('ben'); o.c.online.roomId = null; o.sure(); assert.deepEqual(o.yazi, []); });
const yerKod = kes(oku('nara.js'), 'function naraSeritYerlestir(', '// NARA2: 2,6 sn');
function yer(W, H, s, h) { const el = { hidden: false, style: {}, getBoundingClientRect: () => ({ left: s[0], top: s[1], width: s[2], height: s[3] }) }, m = { style: {}, getBoundingClientRect: () => ({ left: h[0], top: h[1], right: h[0] + h[2], bottom: h[1] + h[3] }) };
  const c = { innerWidth: W, innerHeight: H, document: { getElementById: (k) => (k === 'karakter-soz' ? el : h ? m : null) } }; vm.createContext(c); vm.runInContext(yerKod + ';naraSeritYerlestir()', c);
  const [, x, y] = /translate\((-?\d+)px, (-?\d+)px\)/.exec(el.style.transform) || [0, 0, 0], X = s[0] + +x, Y = s[1] + +y;
  return { x: +x, y: +y, ortu: X < h[0] + h[2] && X + s[2] > h[0] && Y < h[1] + h[3] && Y + s[3] > h[1], ic: X >= 0 && Y >= 0 && X + s[2] <= W && Y + s[3] <= H }; }
await sina('yatay 844x390: şerit haritanın sağına kayar', () => { const r = yer(844, 390, [10, 133, 320, 62], [10, 130, 172, 74]); assert.ok(!r.ortu && r.ic && r.x > 0 && r.y === 0, JSON.stringify(r)); });
await sina('dikey 360x640: şerit haritanın altına iner', () => { const r = yer(360, 640, [10, 218, 166, 62], [10, 130, 120, 120]); assert.ok(!r.ortu && r.ic && r.y > 0, JSON.stringify(r)); });
await sina('sağdan sola dilde taşınmış harita: şerit ekranda kalır', () => { const r = yer(844, 390, [514, 133, 320, 62], [660, 120, 172, 74]); assert.ok(!r.ortu && r.ic, JSON.stringify(r)); });
await sina('çakışma yoksa şerit yerinde kalır', () => { const r = yer(390, 844, [10, 287, 180, 62], [10, 130, 172, 74]); assert.deepEqual([r.x, r.y], [0, 0]); });
console.log(sonuc.join('\n')); if (sonuc.some((s) => s[0] === '✗')) process.exit(1);
