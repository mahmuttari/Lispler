// Hayalet Avcıları ZRH2: zırhlı hayalete vuruşta tiz demir sesi (audio.zirh) çalınmaz, yumuşak hit çalar.
// Çalıştırma: node test/zrh2.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOSYA = path.join(KOK, 'www', 'zirh-efekt.js');

let gecen = 0, toplam = 0;
function ok(ad, kosul, ayrinti) {
  toplam++;
  if (kosul) { gecen++; console.log('✓ ' + ad); }
  else console.log('✗ ' + ad + (ayrinti ? ': ' + ayrinti : ''));
}

// ---- 1. Dosya var mı ----
let metin = '';
try {
  metin = fs.readFileSync(DOSYA, 'utf8');
  ok('dosya okundu', true);
} catch (e) {
  ok('dosya okundu', false, e.message);
  console.log('ZRH2: ' + gecen + '/' + toplam + ' geçti');
  process.exit(1);
}

// ---- 2. Durağan denetim ----
ok('audio.zirh( hiç geçmiyor', !metin.includes('audio.zirh('), 'dosyada audio.zirh( bulundu');

function govdeKes(kaynak, imza) {
  const i = kaynak.indexOf(imza);
  if (i < 0) return null;
  let j = kaynak.indexOf('{', i + imza.length);
  if (j < 0) return null;
  let derinlik = 0;
  for (let k = j; k < kaynak.length; k++) {
    const c = kaynak[k];
    if (c === '{') derinlik++;
    else if (c === '}') { derinlik--; if (derinlik === 0) return kaynak.slice(j, k + 1); }
  }
  return null;
}
const govde = govdeKes(metin, 'function zirhVurus(');
ok('zirhVurus gövdesi bulundu', !!govde);
if (govde) {
  ok('gövdede audio.hit() var', govde.includes('audio.hit()'));
  ok('gövdede ZRH2 yorumu var', govde.includes('ZRH2'));
}

// ---- 3. Davranış: vm ----
const say = { hit: 0, zirh: 0, zirhDus: 0 };
const game = { ghosts: [], camera: { x: 0, y: 0 }, W: 800, H: 600, player: { x: 0, y: 0 } };
const baglam = {
  performance: { now: () => 1000 },
  Math,
  console,
  game,
  audio: {
    hit() { say.hit++; },
    zirh() { say.zirh++; },
    zirhDus() { say.zirhDus++; },
  },
  gorsel: () => null,
  aeAzHareket: () => false,
};
baglam.window = baglam;
baglam.globalThis = baglam;

let T = null;
try {
  const ctx = vm.createContext(baglam);
  // zirhKademesi, zirhParcalari ve ZIRH_ESIK gorsel.js'te (Claude): oradan kesilip başa eklenir
  const gor = fs.readFileSync(path.join(KOK, 'www', 'gorsel.js'), 'utf8');
  const kes = (bas) => { const i = gor.indexOf(bas); if (i < 0) throw new Error(bas + ' gorsel.js içinde yok'); let d = 0, j = gor.indexOf('{', i); for (; j < gor.length; j++) { if (gor[j] === '{') d++; else if (gor[j] === '}') { d--; if (d === 0) break; } } return gor.slice(i, j + 1); };
  const ei = gor.indexOf('const ZIRH_ESIK');
  const esik = gor.slice(ei, gor.indexOf(';', ei) + 1);
  const kaynak = esik + '\n' + kes('function zirhKademesi(') + ' ' + kes('function zirhParcalari(') + '\n' + metin + '\n;globalThis.__T = { zirhVurus, zirhKademesi, ZE };';
  vm.runInContext(kaynak, ctx, { filename: 'zirh-efekt.js' });
  T = baglam.__T;
  ok('vm çalıştırma', !!T && typeof T.zirhVurus === 'function');
} catch (e) {
  ok('vm çalıştırma', false, e && e.message ? e.message : String(e));
}

if (T) {
  const { zirhVurus, zirhKademesi, ZE } = T;

  // ---- 4. Zırhlı hayalet ----
  const g = { x: 200, y: 300, r: 22, size: 40, hp: 8, maxHp: 8, speed: 0, _idx: 1 };
  const kademe = zirhKademesi(g);
  ok('zirhKademesi > 0', kademe > 0, 'kademe=' + kademe);

  say.hit = 0; say.zirh = 0; say.zirhDus = 0;
  ZE.kiv.length = 0;
  let r1 = false;
  try { r1 = zirhVurus(g, 200, 300); } catch (e) { ok('zirhVurus çağrısı', false, e.message); }
  ok('zırhlı vuruş true döner', r1 === true, 'dönen=' + r1);
  ok('zırhlı vuruşta hit=1', say.hit === 1, 'hit=' + say.hit);
  ok('zırhlı vuruşta zirh=0', say.zirh === 0, 'zirh=' + say.zirh);
  ok('kıvılcım başladı', ZE.kiv.length >= 1, 'kiv=' + ZE.kiv.length);

  // ---- 5. Öldürücü vuruş ----
  say.hit = 0; say.zirh = 0; say.zirhDus = 0;
  ZE.kiv.length = 0;
  let r2 = false;
  try { r2 = zirhVurus(g, 200, 300, true); } catch (e) { ok('öldürücü çağrı', false, e.message); }
  ok('öldürücü vuruş true döner', r2 === true, 'dönen=' + r2);
  ok('öldürücü vuruşta hit=0', say.hit === 0, 'hit=' + say.hit);
  ok('öldürücü vuruşta zirh=0', say.zirh === 0, 'zirh=' + say.zirh);

  // ---- 6. Zırhsız hayalet ----
  const gz = { x: 200, y: 300, r: 22, size: 40, hp: 1, maxHp: 1, speed: 0, _idx: 2 };
  say.hit = 0; say.zirh = 0; say.zirhDus = 0;
  let r3 = true;
  try { r3 = zirhVurus(gz, 200, 300); } catch (e) { ok('zırhsız çağrı', false, e.message); }
  ok('zırhsız vuruş false döner', r3 === false, 'dönen=' + r3);
  ok('zırhsız vuruşta ses yok', say.hit === 0 && say.zirh === 0, 'hit=' + say.hit + ' zirh=' + say.zirh);
}

console.log('ZRH2: ' + gecen + '/' + toplam + ' geçti');
if (gecen !== toplam) process.exit(1);
