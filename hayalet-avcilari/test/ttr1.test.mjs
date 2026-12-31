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
  return { c, yazi, sure: () => saat.splice(0, saat.length, ...saat.map(() => null)).forEach((f) => f && f()), yanit: async (kabul) => { coz(kabul ? {} : null); await new Promise((r) => setImmediate(r)); } };
}
await sina('sunucu geri çevirirse "Artık sen Host\'sun!" hiç çıkmaz', async () => { const o = oda(); o.c.hostYaz('ben', 'Ben'); o.c.hostDegisti('ben'); o.sure(); assert.deepEqual(o.yazi, []); o.c.hostDegisti('ali'); await o.yanit(); o.sure(); assert.deepEqual(o.yazi, []); assert.equal(o.c.online.mode, 'client'); });
await sina('rol kabul edilirse bildirim bir kez çıkar', async () => { const o = oda(); o.c.hostYaz('ben', 'Ben'); o.c.hostDegisti('ben'); assert.equal(o.c.online.mode, 'client', 'onaydan önce konuk'); await o.yanit(true); assert.equal(o.c.online.mode, 'host'); assert.deepEqual(o.yazi, []); o.sure(); assert.deepEqual(o.yazi, ["👑 Artık sen Host'sun!"]); assert.equal(o.c.online.mode, 'host'); });
await sina('başka kurucu bildirilir; ara adım yazılmaz', async () => { const o = oda(); o.c.hostDegisti('ben'); o.c.hostDegisti('can'); o.sure(); assert.deepEqual(o.yazi, ['👑 Yeni host: Can']); });
await sina('odadan çıkınca bekleyen bildirim çıkmaz', async () => { const o = oda(); o.c.hostDegisti('ben'); o.c.online.roomId = null; o.sure(); assert.deepEqual(o.yazi, []); });
const yerKod = kes(oku('nara.js'), 'function naraSeritYerlestir(', '// NARA2: 2,6 sn');
// el: kutu [x, y, en, boy]; transform sonrası yerini döndürür (güç simgesi yer değiştirince şerit yeni yerini görür)
function yer(W, H, soz, h, guc) {
  const oge = (k) => { const e = { hidden: false, style: {} }; e.kutu = () => { const [, x, y] = /translate\((-?\d+)px, (-?\d+)px\)/.exec(e.style.transform || '') || [0, 0, 0]; return [k[0] + +x, k[1] + +y, k[2], k[3], +x, +y]; };
    e.getBoundingClientRect = () => { const [x, y, w, b] = e.kutu(); return { left: x, top: y, width: w, height: b, right: x + w, bottom: y + b }; }; return e; };
  const el = oge(soz), m = h && oge(h), g = guc ? oge(guc) : null;
  const c = { innerWidth: W, innerHeight: H, document: { getElementById: (k) => ({ 'karakter-soz': el, 'uh-harita': m, 'power-bar': g })[k] || null } }; vm.createContext(c); vm.runInContext(yerKod + ';naraSeritYerlestir()', c);
  const bin = (a, b) => !!b && a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1], ic = (a) => a[0] >= 0 && a[1] >= 0 && a[0] + a[2] <= W && a[1] + a[3] <= H;
  const S = el.kutu(), P = g && g.kutu();
  return { x: S[4], y: S[5], ortu: bin(S, h) || bin(S, P), ic: ic(S), guc: P && { x: P[4], y: P[5], ortu: bin(P, h), ic: ic(P) } };
}
await sina('yatay 844x390: şerit haritanın sağına kayar', () => { const r = yer(844, 390, [10, 133, 320, 62], [10, 130, 172, 74]); assert.ok(!r.ortu && r.ic && r.x > 0 && r.y === 0, JSON.stringify(r)); });
await sina('dikey 360x640: şerit haritanın altına iner', () => { const r = yer(360, 640, [10, 218, 166, 62], [10, 130, 120, 120]); assert.ok(!r.ortu && r.ic && r.y > 0, JSON.stringify(r)); });
await sina('sağdan sola dilde taşınmış harita: şerit ekranda kalır', () => { const r = yer(844, 390, [514, 133, 320, 62], [660, 120, 172, 74]); assert.ok(!r.ortu && r.ic, JSON.stringify(r)); });
await sina('çakışma yoksa şerit yerinde kalır', () => { const r = yer(390, 844, [10, 287, 180, 62], [10, 130, 172, 74]); assert.deepEqual([r.x, r.y], [0, 0]); });
await sina('yatay: süreli güç simgesi haritanın yanına kayar, şerit ikisinden de kaçar', () => { const r = yer(844, 390, [94, 133, 260, 62], [10, 130, 102, 118], [12, 134, 168, 46]); assert.ok(!r.guc.ortu && r.guc.ic && r.guc.x > 0 && !r.ortu && r.ic, JSON.stringify(r)); });
await sina('dikey: süreli güç simgesi haritanın altına iner', () => { const r = yer(390, 844, [94, 287, 180, 62], [10, 130, 172, 74], [12, 170, 110, 46]); assert.ok(!r.guc.ortu && r.guc.ic && r.guc.y > 0 && !r.ortu && r.ic, JSON.stringify(r)); });
await sina('harita yokken güç simgesi yerinde kalır', () => { const r = yer(390, 844, [94, 287, 180, 62], null, [12, 170, 110, 46]); assert.deepEqual([r.guc.x, r.guc.y, r.x, r.y], [0, 0, 0, 0]); });
// Ülke tanıtım satırı: örtü (büyük harita, hikâye, uçuş) varken gizli bekler, kalkınca bir kez görünür
const bldKod = kes(G, 'let _bolumBldZaman', 'function ensurePlayerSafe(');
function bld() {
  const s = new Set(['show']), el = { textContent: '', classList: { add: (k) => s.add(k), remove: (k) => s.delete(k), contains: (k) => s.has(k) } };
  const d = { el, s, an: 0, harita: true, sahne: false, is: null, ses: 0 };
  const c = d.c = { game: { dunyaTuru: true, level: 2, running: true }, bolumBildirimi: () => 'Ukrayna', toastTimer: 0, toastZamani: 0, performance: { now: () => d.an },
    showToast: (m) => { d.ses++; el.textContent = m; s.delete('ortulu'); s.add('show'); }, document: { getElementById: () => el, querySelector: () => (d.sahne ? {} : null) },
    setInterval: (f) => { d.is = f; return 1; }, clearInterval: () => { d.is = null; }, setTimeout: () => 1, clearTimeout() {} };
  c.window = { UlkeHarita: { perdeAcik: () => d.harita } }; vm.createContext(c); vm.runInContext(bldKod, c);
  d.gec = (ms) => { d.an += ms; if (d.is) d.is(); }; return d;
}
await sina('tanıtım satırı büyük harita açıkken gizli, kapanınca görünür, sesi bir kez', () => { const d = bld(); d.c.bolumBildir(); assert.ok(d.s.has('ortulu')); d.s.delete('show'); d.gec(2600); assert.ok(d.s.has('ortulu')); d.harita = false; d.gec(100); assert.ok(d.s.has('show') && !d.s.has('ortulu') && !d.is); assert.equal(d.ses, 1); });
await sina('haritadan sonra hikâye sahnesi açılırsa onu da bekler', () => { const d = bld(); d.c.bolumBildir(); d.harita = false; d.sahne = true; d.gec(3000); assert.ok(d.s.has('ortulu')); d.sahne = false; d.gec(100); assert.ok(!d.s.has('ortulu') && d.s.has('show')); });
await sina('araya giren bildirim ezilmez, bitince tanıtım gelir', () => { const d = bld(); d.c.bolumBildir(); d.c.showToast('Bot'); d.harita = false; d.gec(100); assert.equal(d.el.textContent, 'Bot'); d.s.delete('show'); d.gec(1800); assert.equal(d.el.textContent, 'Ukrayna'); });
await sina('bölüm değişince bekleyen satır düşer; düz seride bekleme yok', () => { const d = bld(); d.c.bolumBildir(); d.c.game.level = 3; d.gec(100); assert.ok(!d.is && !d.s.has('ortulu')); const e = bld(); e.c.game.dunyaTuru = false; e.c.bolumBildir(); assert.ok(!e.is && !e.s.has('ortulu')); });
await sina('ülke haritası perde durumunu bu adla açar', () => { const u = oku('ulke-haritasi.js'); assert.ok(u.includes('window.UlkeHarita = {') && u.includes('U.perdeAcik = ')); });
// Ganimet yeri: x 1000–1300 su; (600,600) çevresi duvarla kapalı cep
const pikKod = kes(G, 'const PIKAP_YER', 'function degerliToplama(');
function pik(P = { x: 300, y: 300 }) {
  const cep = (x, y) => Math.max(Math.abs(x - 600), Math.abs(y - 600));
  const c = { game: { player: P, worldW: 3000, worldH: 2000 }, yolculukAcik: () => true, magaraIcinde: () => false,
    yolculukYuruyebilir: (x, y) => x > 20 && y > 20 && x < 2980 && y < 1980 && !(x > 1000 && x < 1300) && !(cep(x, y) > 90 && cep(x, y) < 190) };
  vm.createContext(c); vm.runInContext(pikKod, c); return c;
}
await sina('ganimet: suyun ortasındaki para avcının kıyısına alınır', () => { const c = pik(), p = { x: 1150, y: 800, kind: 'para' }; assert.equal(c.pikapYereAl(p), true); assert.ok(p.x <= 1000 && c.yolculukYuruyebilir(p.x, p.y), JSON.stringify(p)); });
await sina('ganimet: kapalı cepteki zümrüt dışarı alınır', () => { const c = pik(), p = { x: 600, y: 600, kind: 'zumrut' }; assert.equal(c.pikapYereAl(p), true); assert.ok(Math.max(Math.abs(p.x - 600), Math.abs(p.y - 600)) >= 190, JSON.stringify(p)); });
await sina('ganimet: avcı cebin içindeyse, açık yerde ya da kıyıya yakınsa yerinde kalır', () => { assert.equal(pik({ x: 620, y: 620 }).pikapYereAl({ x: 600, y: 600, kind: 'para' }), false); for (const x of [500, 1030]) { const p = { x, y: 1200, kind: 'para' }; assert.equal(pik().pikapYereAl(p), false); assert.equal(p.x, x); } });
await sina('ganimet: tava gibi özel eşyaya dokunulmaz', () => assert.equal(pik().pikapYereAl({ x: 1150, y: 800, kind: 'tava' }), false));
// Zemin parçaları: komşu iki parça kesirli kamerada aynı piksel kenarını paylaşır (arada deniz çizgisi kalmaz)
await sina('zemin parçaları kesirli kamerada boşluksuz ve bitişik', () => {
  const c = { PARCA: 512 }; vm.createContext(c); vm.runInContext(kes(oku('zemin-katmani.js'), 'function parcaBas(', '// Görünür parçaları önbellekten'), c);
  for (const a of [1, 1.7, 2, 2.625, 3]) for (const e of [-0.37, -1234.51, -77.5]) {
    const k = [], ctx = { drawImage: (_, x, y, w) => k.push([a * x + e, a * (x + w) + e]) }, m = { a, b: 0, c: 0, d: a, e, f: e };
    c.parcaBas(ctx, m, null, 0, 0); c.parcaBas(ctx, m, null, 512, 0);
    assert.ok(Math.abs(k[0][1] - k[1][0]) < 1e-6 && k.flat().every((q) => Math.abs(q - Math.round(q)) < 1e-6), JSON.stringify([a, e, k]));
  }
});
await sina('ev ana yolun üstüne ve kıyısına konmaz, yanına konur', () => {
  const c = { window: {} }; vm.createContext(c); vm.runInContext(kes(oku('yolculuk.js'), 'const EV_YOL_PAY', 'function yolculukEvKur('), c);
  const yol = [{ x: 0, y: 0 }, { x: 500, y: 0 }, { x: 500, y: 500 }], F = (x, y) => ({ x, y, w: 120, h: 60 });
  assert.equal(c.yolculukEvYolda(F(200, -30), yol), true); assert.equal(c.yolculukEvYolda(F(200, 30), yol), true); assert.equal(c.yolculukEvYolda(F(200, 60), yol), false); assert.equal(c.yolculukEvYolda(F(440, 300), yol), true);
  c.window.UlkeHarita = { acik: true, tamYol: (i) => (i === 3 ? yol : []) }; assert.equal(c.yolculukAnaYol({ i: 4, x0: 0, gate: { x0: 9, cy: 9 } }, 5), yol);
});
await sina('boss yenildikten sonra avcı hasar almaz; öncesinde ve yeni bölümde alır; oda sunucusuna da hasarsız bildirilir', () => {
  const c = { game: { player: { hp: 1, invuln: 0 }, bossDefeated: true }, online: { mode: null }, SBT: { dokunulmazSn: 1 }, audio: { damage() {} }, navigator: {}, bitti: 0, turDevamTeklifi: () => false, performance: { now: () => 1000 }, window: {} };
  c.endGame = () => { c.bitti++; }; c.becomeSpectator = () => { c.game.player.dead = true; };
  vm.createContext(c); vm.runInContext(kes(oku('game.js'), 'function bossSonrasiGuvende(', 'function becomeSpectator('), c);
  c.damagePlayer('mermi'); c.damagePlayer(); assert.deepEqual([c.game.player.hp, c.bitti], [1, 0]);
  c.online.mode = 'client'; c.damagePlayer(); assert.equal(c.game.player.dead, undefined);
  c.AG = {}; vm.runInContext(kes(oku('ag-sunucu.js'), 'AG.ekBayrak = function () {', 'AG.vurus = '), c);
  assert.equal(c.AG.ekBayrak() & 8, 8); c.game.bossDefeated = false; assert.equal(c.AG.ekBayrak() & 8, 0);
  c.damagePlayer(); assert.equal(c.game.player.dead, true);
  c.online.mode = null; c.game.player = { hp: 1, invuln: 0 }; c.damagePlayer(); assert.equal(c.bitti, 1);
});
await sina('fırtına bulutu yürüyen boss’un can çubuğunu örtmez', () => {
  const kod = kes(oku('hava.js'), '      const hx = boss.x', '      bl.boss = true;'), c = { HAVA: { bossUst: +/bossUst: (\d+)/.exec(oku('hava.js'))[1] }, boss: { x: 500, y: 2000, r: 44 }, bl: { x: 100, y: 1500 }, dt: 1 / 60 };
  vm.createContext(c); const adim = vm.compileFunction(kod, [], { parsingContext: c });
  for (let i = 0; i < 600; i++) { c.boss.y -= 80 / 60; c.boss.x += 1; adim(); }
  assert.ok(Math.abs(c.bl.x - c.boss.x) < 1, 'yana kayma'); assert.ok(c.boss.y - (c.bl.y + 48) > 120, `bulutun altı ${c.boss.y - c.bl.y - 48}`); // çubuğun üst kenarı ~119 px yukarıda
});
await sina('komşu kara çokgenleri aynı yöne çevrilir, köşeler değişmez', () => {
  const c = {}; vm.createContext(c); vm.runInContext(kes(oku('ulke-haritasi.js'), 'function ayniYon(', 'function cokgen('), c);
  const k = [[0, 0], [10, 0], [10, 10], [0, 10]].map(([x, y]) => ({ x, y })), ters = [...k].reverse();
  assert.deepEqual(c.ayniYon([...k]), k); assert.deepEqual(c.ayniYon(ters), k);
});
await sina('mağaraya girince komik hayalet ve fotoğraf düğmesi kalkar', () => {
  const satir = /function magaraGir\(takip = false\) \{\r?\n(.*)/.exec(oku('magara.js'))[1], c = { fta: { h: {} }, n: 0 };
  c.ftaBitir = () => { c.n++; }; vm.createContext(c); vm.runInContext(satir, c); vm.runInContext(satir, c);
  assert.equal(c.fta.h, null); assert.equal(c.n, 1);
});
console.log(sonuc.join('\n')); if (sonuc.some((s) => s[0] === '✗')) process.exit(1);
