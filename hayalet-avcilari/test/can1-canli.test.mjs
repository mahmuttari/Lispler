// CAN1: bütün canlılar hareketli (canli-anim.js). Çalıştırma: node test/can1-canli.test.mjs
// (test/can1.test.mjs başka bir işin testidir: can çubuğu; bu dosya ondan ayrı tutuldu)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
let kalan = 0, say = 0;
const sina = (ad, ok, ek = '') => { say++; if (!ok) { kalan++; console.log(`✗ ${ad} ${ek}`); } else console.log(`✓ ${ad}`); };

// canli-anim.js'i sahte bir pencerede yükle (engeller.js yok: kayıt işlevleri sessizce atlanır, saf işlevler denenir)
const win = { OBJE_PARCA: {}, OBJE_PARCA_HAREKET: {}, ENGEL_CANLI: {}, matchMedia: () => ({ matches: false }) };
win.window = win;
vm.runInNewContext(fs.readFileSync(path.join(WWW, 'canli-anim.js'), 'utf8'), win);
const { CANLI_ANIM, CANLI_ENVANTER, CANLI_ALAN, CANLI_YENI_PARCA, CANLI_TURLER, canliAnimDonusum, canliAnimFaz } = win;

// 1) Envanter: her canlının hareket kaydı var; gömülü olanlar yeni-kod, parça ya da yeni-parca ile hareketli
sina('envanter dolu (>= 60 kayit)', CANLI_ENVANTER.length >= 60, String(CANLI_ENVANTER.length));
sina('her envanter kaydinin hareketi tanimli', CANLI_ENVANTER.every((e) => e.tur && CANLI_ANIM[e.ad] === e.tur));
sina('ad tekrar etmez', new Set(CANLI_ENVANTER.map((e) => e.ad)).size === CANLI_ENVANTER.length);
const gomulu = CANLI_ENVANTER.filter((e) => e.gomulu);
sina('gomulu canlilarin hepsi hareketli kaynaga bagli', gomulu.every((e) => ['parca', 'yeni-parca', 'yeni-kod'].includes(e.kaynak)));
sina('hareketsiz (kaynaksiz) canli yok', CANLI_ENVANTER.every((e) => ['parca', 'yeni-parca', 'yeni-kod', 'mevcut', 'baska-ajan'].includes(e.kaynak)));

// 2) engeller.js'teki bütün parçalı objeler (yaratık olmayan yel değirmeni hariç) envanterde
const eng = fs.readFileSync(path.join(WWW, 'engeller.js'), 'utf8');
const parcaAnahtar = [...eng.matchAll(/"([A-Za-z0-9-]+)": \{ taban: "pr-/g)].map((m) => m[1]).filter((k) => k !== 'ulke-ES-1');
const envAnahtar = new Set(CANLI_ENVANTER.map((e) => e.ad.split('/')[0]));
sina('engeller.js OBJE_PARCA anahtarlarinin hepsi envanterde', parcaAnahtar.length >= 18 && parcaAnahtar.every((k) => envAnahtar.has(k)), parcaAnahtar.filter((k) => !envAnahtar.has(k)).join(','));
sina('CANLI_ALAN anahtarlarinin hepsi envanterde', Object.keys(CANLI_ALAN).every((k) => envAnahtar.has(k)), Object.keys(CANLI_ALAN).filter((k) => !envAnahtar.has(k)).join(','));
sina('yeni parcali objelerin hepsi envanterde', Object.keys(CANLI_YENI_PARCA).every((k) => envAnahtar.has(k)));
sina('yeni parcalar engeller.js\'te yoktur (cakisma yok)', Object.keys(CANLI_YENI_PARCA).every((k) => !eng.includes(`"${k}": { taban: "pr-`)));

// 3) Kesit tablosu geçerli
let alanOk = true, alanSay = 0;
for (const [k, A] of Object.entries(CANLI_ALAN)) for (const a of A) {
  alanSay++;
  const [ad, x0, y0, x1, y1, tur, px, py, g] = a;
  if (!(x0 >= 0 && y0 >= 0 && x1 <= 1 && y1 <= 1 && x1 - x0 > 0.05 && y1 - y0 > 0.05 && CANLI_TURLER.includes(tur) && px >= 0 && px <= 1 && py >= 0 && py <= 1 && g > 0 && g <= 2)) { alanOk = false; console.log('  gecersiz alan', k, ad); }
}
sina('kesit tablosundaki bolgeler gecerli', alanOk && alanSay >= 50, String(alanSay));
// Parçası olan objede kesit, parçanın dinlenme yerine girmez (yeni parçalarda yer/en ile denetlenir)
sina('her yeni parca resmi ve tabani liste.js\'te + diskte', (() => {
  const liste = fs.readFileSync(path.join(WWW, 'gorsel', 'liste.js'), 'utf8');
  for (const P of Object.values(CANLI_YENI_PARCA)) for (const ad of [P.taban, ...P.parcalar.map((q) => q.im)]) {
    if (!liste.includes(`"${ad}"`)) { console.log('  liste.js\'te yok', ad); return false; }
    if (!fs.existsSync(path.join(WWW, 'gorsel', ad + '.webp'))) { console.log('  diskte yok', ad); return false; }
  }
  return true;
})());
sina('yeni parca hareketleri tanimli', Object.values(CANLI_YENI_PARCA).every((P) => P.parcalar.every((q) => ['cik', 'egil', 'tutam', 'basS', 'salinS'].includes(q.hareket))));
sina('canlilari taban olarak kullanan resimler (kesit kaynagi) disk uzerinde', Object.keys(CANLI_ALAN).every((k) => fs.existsSync(path.join(WWW, 'gorsel', (CANLI_YENI_PARCA[k] ? CANLI_YENI_PARCA[k].taban : k) + '.webp'))));

// 4) Faz belirlenimci ve dağılımlı
sina('faz belirlenimci', canliAnimFaz(1234, 3) === canliAnimFaz(1234, 3) && canliAnimFaz(1234, 3) !== canliAnimFaz(1234, 4) && canliAnimFaz(1234, 3) !== canliAnimFaz(4321, 3));
const fazlar = Array.from({ length: 64 }, (_, i) => canliAnimFaz(777 + i, 0));
sina('faz 0..1 araliginda ve dagilimli', fazlar.every((f) => f >= 0 && f < 1) && new Set(fazlar.map((f) => f.toFixed(3))).size > 50);

// 5) Dönüşüm: aynı girdi aynı sonuç; hareket vardır; az hareketli sabit; paylaşılan çıktı (bellek ayrılmaz)
const kopya = (o) => JSON.stringify([o.a, o.sx, o.sy, o.tx, o.ty]);
let belirlenimci = true, hareketli = true, sabit = true, sinirli = true;
for (const tur of CANLI_TURLER) {
  const f = canliAnimFaz(99, 1);
  const a1 = kopya(canliAnimDonusum(tur, 12.34, f, 1, false)), a2 = kopya(canliAnimDonusum(tur, 12.34, f, 1, false));
  if (a1 !== a2) belirlenimci = false;
  // en az bir zamanda kimlikten farklı
  let fark = false;
  for (let t = 0; t < 12; t += 0.07) { const o = canliAnimDonusum(tur, t, f, 1, false); if (Math.abs(o.a) > 1e-4 || Math.abs(o.sx - 1) > 1e-4 || Math.abs(o.sy - 1) > 1e-4 || Math.abs(o.ty) > 1e-4) fark = true; }
  if (!fark) hareketli = false;
  // hareketi azalt: her zaman kimlik, her zaman aynı
  for (let t = 0; t < 30; t += 0.9) { const o = canliAnimDonusum(tur, t, f, 1.7, true); if (kopya(o) !== kopya({ a: 0, sx: 1, sy: 1, tx: 0, ty: 0 })) sabit = false; }
  // sınırlar: dönme <= 20 derece, ölçek 0.9..1.12, öteleme <= 0.2
  for (let t = 0; t < 40; t += 0.05) { const o = canliAnimDonusum(tur, t, f, 1.5, false); if (Math.abs(o.a) > 20 * Math.PI / 180 || o.sx < 0.9 || o.sx > 1.12 || o.sy < 0.9 || o.sy > 1.12 || Math.abs(o.ty) > 0.2) sinirli = false; }
}
sina('donusum belirlenimci (ayni girdi ayni sonuc)', belirlenimci);
sina('her hareket turu zamanla degisir', hareketli);
sina('hareketi azalt: donusum sabit (kimlik)', sabit);
sina('donusum buyuklukleri sinirli', sinirli);
sina('donusum paylasilan ciktiyi dondurur (kare basina nesne ayrilmaz)', (() => {
  const o1 = canliAnimDonusum('nefes', 1, 0.2, 1, false), o2 = canliAnimDonusum('kafa', 2, 0.7, 1, false), o3 = canliAnimDonusum('sal', 3, 0.1, 1, true);
  return o1 === o2 && o2 === o3;
})());
// nefes: alt kenar sabit kalsın diye ölçek yalnız büyür (>= 1)
sina('nefes yalniz buyur (kesit altta delik birakmaz)', (() => { for (let t = 0; t < 20; t += 0.05) { const o = canliAnimDonusum('nefes', t, 0.3, 1, false); if (o.sy < 1 || o.sx < 1) return false; } return true; })());

// 6) Kare başına bellek: çizim yolunda yeni nesne/yol kurulmaz (kaynak denetimi) ve kesit önbelleği bir kez pişer
const kaynak = fs.readFileSync(path.join(WWW, 'canli-anim.js'), 'utf8');
const ustGovde = kaynak.slice(kaynak.indexOf('function canliAnimUst'), kaynak.indexOf('// 5) Koi göleti'));
sina('canliAnimUst icinde yeni nesne/dizi/yol/Math.random yok', !/(\bnew\s|=\s*\{|=\s*\[|Math\.random|beginPath|createLinearGradient|\.map\(|\.filter\(|\.slice\()/.test(ustGovde.replace(/\/\/.*$/gm, '')));
const donGovde = kaynak.slice(kaynak.indexOf('function canliAnimDonusum'), kaynak.indexOf('// 2) Kesit tablosu'));
sina('canliAnimDonusum icinde yeni nesne yok', !/(\bnew\s|=\s*\{|=\s*\[|Math\.random)/.test(donGovde.replace(/\/\/.*$/gm, '').replace(/const o = sifirla/, '')));
sina('Math.random hic kullanilmaz', !/Math\.random\s*\(/.test(kaynak.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
sina('kesit onbellegi anahtara baglidir (bir kez pisirilir)', /_kesit\.get\(an\)/.test(kaynak) && /_kesit\.set\(an, c\)/.test(kaynak));

// 7) Kancalar tek satır: engeller.js, ulke-aileleri.js, hayvanlar.js, index.html
sina('engeller.js kancasi: canliAnimUst + OBJE_PARCA_HAREKET disa aktarimi', /canliAnimUst\(ctx, o, zaman\)/.test(eng) && /OBJE_PARCA_HAREKET, objeParcaHazir/.test(eng));
sina('index.html canli-anim.js, engeller.js\'ten sonra', (() => { const h = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'); const a = h.indexOf('src="engeller.js"'), b = h.indexOf('src="canli-anim.js"'); return a > 0 && b > a; })());
sina('koi canli listede', /canliKoi\.push/.test(fs.readFileSync(path.join(WWW, 'ulke-aileleri.js'), 'utf8')) && typeof win.ENGEL_CANLI.koi === 'function');
sina('yatan hayvan nefesi hayvanlar.js\'te', /canliNefesOrani/.test(fs.readFileSync(path.join(WWW, 'hayvanlar.js'), 'utf8')) && typeof win.canliNefesOrani === 'function');
sina('yatan nefes: az hareket 1, normal 1..1.03', (() => { if (win.canliNefesOrani(5, 1) < 1 || win.canliNefesOrani(5, 1) > 1.0301) return false; return true; })());

// 8) Kapsam dışı dosyalara dokunulmadı (git diff değil, yalnız bağımlılık: bu dosyalar canli-anim.js'i anmaz)
for (const f of ['yuva-canlilar.js', 'pet.js', 'timsah.js', 'yolculuk.js', 'balon.js', 'kopru.js']) {
  const p = path.join(WWW, f);
  if (fs.existsSync(p)) sina(`${f} canli-anim.js'e bagli degil`, !/canli-anim|canliAnimUst/.test(fs.readFileSync(p, 'utf8')));
}

console.log(`\n${say - kalan}/${say} gecti`);
process.exit(kalan ? 1 : 0);
