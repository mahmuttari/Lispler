// Hayalet Avcıları — TRJ1: KMR1/KMR2 (görüş 1050 birim) sonrası zemin parça budaması.
// Görüş dünyadan büyük olabildiği için halka dünya dışındaki hücrelere taşar; arka kurucu oraya yeni ölçek parçası kurmaz.
// ZYN1'in "geçerli ölçek yoksa eski ölçek yedek kalsın" kuralı bu hücrelerde eski parçayı sonsuza dek tutuyordu (bellek).
// Sınama tarayıcısız: parcaBudaMa kaynaktan alınır, saplarla Node vm'de koşar.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kaynak = fs.readFileSync(path.join(KOK, 'www', 'zemin-katmani.js'), 'utf8');
let gecen = 0, toplam = 0;
function sina(ad, fn) { toplam++; try { fn(); gecen++; console.log('✓ ' + ad); } catch (e) { console.log('✗ ' + ad + ': ' + e.message); process.exitCode = 1; } }

const bas = kaynak.indexOf('  function parcaBudaMa(');
const son = kaynak.indexOf('\n  }\n', bas);
assert.ok(bas > 0 && son > bas, 'parcaBudaMa bulunamadı');
const islevMetni = kaynak.slice(bas, son + 4);

function kur(worldW, worldH) {
  const ctx = {
    game: { worldW, worldH }, PARCA: 256, PARCA_HALKA: 1, _arka: null,
    _zeminGorunum: { liste: [], halkaTam: true }, _sayac: { atilan: 0 },
  };
  vm.createContext(ctx);
  vm.runInContext(islevMetni + '\nthis.parcaBudaMa = parcaBudaMa;', ctx);
  return ctx;
}
const tuval = () => ({ width: 256, height: 256 });

sina('a) dünya içindeki hücrede yeni ölçek yokken eski ölçek yedek kalır (ZYN1 korunur)', () => {
  const c = kur(2000, 1500);
  const m = new Map([['2|2|1', tuval()]]);
  c.parcaBudaMa(m, 1, 1, 3, 3, 2);
  assert.ok(m.has('2|2|1'));
});
sina('b) dünya dışı hücredeki (eksi ya da dünya ötesi) eski ölçek parçası bırakılır, belleği geri verilir', () => {
  const c = kur(2000, 1500);
  const eksi = tuval(), oteX = tuval(), oteY = tuval();
  const m = new Map([['-1|2|1', eksi], ['9|2|1', oteX], ['2|7|1', oteY]]);
  const n = c.parcaBudaMa(m, -1, 1, 9, 7, 2);
  assert.equal(n, 3); assert.equal(m.size, 0);
  assert.equal(eksi.width, 0); assert.equal(oteX.width, 0); assert.equal(oteY.width, 0);
  assert.equal(c._sayac.atilan, 3); assert.equal(c._zeminGorunum.liste, null);
});
sina('c) geçerli ölçekteki halka içi parça (dünya dışı olsa da) budanmaz; halka dışı budanır', () => {
  const c = kur(2000, 1500);
  const m = new Map([['-1|2|2', tuval()], ['20|20|2', tuval()]]);
  c.parcaBudaMa(m, -1, 1, 9, 7, 2);
  assert.ok(m.has('-1|2|2')); assert.ok(!m.has('20|20|2'));
});
sina('d) dünya ölçüsü henüz yoksa (0) eski ölçek yedeği tutulmaz', () => {
  const c = kur(0, 0);
  const m = new Map([['1|1|1', tuval()]]);
  c.parcaBudaMa(m, 0, 0, 2, 2, 2);
  assert.ok(!m.has('1|1|1'));
});
sina('e) kaynak: KMR1 dünya dışı koşulu yerinde; Math.random yok', () => {
  assert.match(islevMetni, /cx >= 0 && cy >= 0 && cx \* PARCA <= \(game\.worldW \|\| 0\)/);
  assert.ok(!/Math\.random\s*\(/.test(islevMetni));
});

console.log(`trj1: ${gecen}/${toplam}`);
