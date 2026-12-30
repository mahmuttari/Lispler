// FTA2: nadir hayalet 2-3 bölümde bir çıkar (kullanıcı, 30 Aralık 2026). Tarayıcısız: foto-avi.js vm içinde, bölümler benzetilir.
// Çalıştırma: node hayalet-avcilari/test/fta2.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const KOD = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www', 'foto-avi.js'), 'utf8');
let kalan = 0;
function sina(ad, fn) { try { fn(); console.log('✓ ' + ad); } catch (e) { kalan++; console.log(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
// Yeni bir "uygulama açılışı"; kayit verilirse diskten gelmiş gibi (JSON) okunur
function ac(kayit) {
  const z = { t: 0 }, el = () => ({ style: {}, classList: { toggle() {} }, setAttribute() {}, addEventListener() {}, remove() {} });
  const c = { Math, performance: { now: () => z.t }, setTimeout() {}, setInterval: (f) => { c.nobet = f; }, console,
    Image: class { constructor() { this.complete = true; this.naturalWidth = 64; } },
    document: { addEventListener() {}, createElement: el, body: { appendChild() {}, classList: { toggle() {} } } }, t: (x) => x,
    save: kayit ? JSON.parse(kayit) : {}, persistSave() { c.disk = JSON.stringify(c.save); }, disk: kayit,
    game: { running: true, paused: false, level: 1, player: { x: 0, y: 0 }, camera: { x: 0, y: 0 }, W: 800, H: 400, worldW: 3000, worldH: 3000, projectiles: [] } };
  vm.createContext(c); vm.runInContext(KOD + '\nthis.fta = fta; this.FTA = FTA;', c);
  // Bir bölümü sn saniye oynar, görünen hayalet sayısını döndürür
  c.oyna = (duzey, sn) => {
    c.game.level = duzey; let n = 0, once = c.fta.h;
    for (let i = 0; i < sn * 10; i++) { z.t += 100; c.ftaKare(0.1, z.t); if (c.fta.h && c.fta.h !== once) n++; once = c.fta.h; }
    return n;
  };
  c.menu = () => { c.game.running = false; c.nobet(); c.game.running = true; };
  return c;
}
function araliklar(dizi) { const y = []; dizi.forEach((n, i) => { if (n) y.push(i); }); return y.slice(1).map((v, i) => v - y[i]); }
function denetle(dizi, enAz) {
  const a = araliklar(dizi);
  assert.ok(dizi.every((n) => n <= 1), 'bir bölümde birden çok'); assert.ok(a.length >= enAz, 'az çıkış ' + a.length);
  assert.ok(a.every((x) => x === 2 || x === 3), JSON.stringify([...new Set(a)])); assert.ok(a.includes(2) && a.includes(3), 'hep aynı aralık');
}
sina('600 uzun bölüm: bölümde en çok bir, aralık hep 2 ya da 3', () => { const c = ac(), d = []; for (let i = 1; i <= 600; i++) d.push(c.oyna(i, 90)); denetle(d, 190); });
sina('kapatıp açmak ve baştan başlamak sayacı bozmaz', () => {
  let c = ac(); const d = [];
  for (let i = 0; i < 300; i++) { d.push(c.oyna(1, 60)); if (i % 2) c = ac(c.disk); else c.menu(); }
  denetle(d, 90);
});
sina('ilk 15 saniyede çıkıp yeniden başlamak saydırmaz', () => { const c = ac(); c.save.fotoAvi = { f: {}, n: 3 }; for (let i = 0; i < 50; i++) { assert.equal(c.oyna(1, 15), 0); c.menu(); } assert.equal(c.save.fotoAvi.n, 3); });
sina('çıkış anından önce biten kısa bölümler de sayılır; uzun bölüm gelince çıkar', () => { const c = ac(); c.save.fotoAvi = { f: {}, n: 3 }; for (let i = 1; i <= 5; i++) assert.equal(c.oyna(i, 10), 0); assert.equal(c.save.fotoAvi.n, 1); assert.equal(c.oyna(6, 60), 1); });
sina('ülke bölümlerinde (sıra rastgele) aynı kural', () => { const c = ac(), d = []; for (let i = 0; i < 300; i++) { d.push(c.oyna(1 + (i * 17) % 51, 60)); c.menu(); } denetle(d, 90); });
sina('eski ve bozuk kayıt: fotoğraflar kalır, sayaç kurulur', () => { for (const n of [undefined, 0, 99, 'x', null, 1.5]) { const c = ac(JSON.stringify({ fotoAvi: { f: { 3: 2 }, t: 1, n } })); c.oyna(1, 60); assert.ok([1, 2, 3].includes(c.save.fotoAvi.n)); assert.equal(c.save.fotoAvi.f[3], 2); assert.equal(c.save.fotoAvi.t, 1); } });
sina('albüm dolana kadar yalnız çekilmemiş hayalet çıkar, 24 çıkışta dolar (100 albüm)', () => {
  for (let a = 0; a < 100; a++) { const c = ac(), g = []; for (let i = 0; i < 24; i++) { const no = c.ftaSec(); g.push(no); c.ftaKayit().f[no] = 1; } assert.equal(new Set(g).size, 24, JSON.stringify(g)); }
});
sina('albüm dolunca 24 hayaletin hepsi yine çıkar, altın en seyrek', () => {
  const c = ac(), n = Array(25).fill(0); for (let i = 1; i <= 24; i++) c.ftaKayit().f[i] = 1;
  for (let i = 0; i < 20000; i++) n[c.ftaSec()]++;
  assert.ok(n.slice(1).every((x) => x > 0)); assert.equal(Math.min(...n.slice(1)), n[24]);
});
sina('kaçan hayalet albümden düşmez, yeniden çıkabilir', () => { const c = ac(); for (let i = 1; i <= 24; i++) if (i !== 7) c.ftaKayit().f[i] = 3; for (let i = 0; i < 50; i++) assert.equal(c.ftaSec(), 7); });
sina('ödül değerleri değişmedi', () => { const F = ac().FTA; assert.deepEqual([F.ODUL, F.ALTIN_ODUL, F.YILDIZ_ODUL, F.TEKRAR_ODUL, F.TAMAM_PARA, F.TAMAM_ELMAS, F.USTA_ELMAS], [30, 100, 10, 5, 25000, 300, 200]); });
console.log(kalan ? `${kalan} başarısız` : 'hepsi geçti');
process.exit(kalan ? 1 : 0);
