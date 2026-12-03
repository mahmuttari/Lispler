#!/usr/bin/env node
// GLB denetçisi (kredisiz, bağımlılıksız): düğüm ağacı, üçgen sayısı, boyut, malzemeler ve isteğe bağlı sözleşme denetimi.
//   node araclar/glb_denetle.mjs <model.glb> [--agac] [--sozlesme arac|avci] [--kb 600] [--ucgen 25000] [--json]
// Çıkış kodu: sözleşme ya da bütçe ihlalinde 1.
// Araç sözleşmesi (araclar/blender/arac_tank.py ve arac_*.py): kök düğüm adı araç kodu; govde_* parçaları; tekerlek_s<i>/tekerlek_d<i>
//   çiftleri (paletli/tekerlekli araçlarda) ya da pervane_* (uçan araçlarda); döner 'taret' ya da 'silah' düğümü ve onun altında 'namlu_ucu';
//   'egzoz' isteğe bağlı. Avcı sözleşmesi: kok > kalca > govde > bas; govde > omuz{Sag,Sol} > kol > dirsek > el; kalca > bacak > diz > bilek;
//   goz_sag/goz_sol; elSag altında silah_tutamak.
import fs from 'node:fs';

const arg = process.argv.slice(2);
if (!arg[0]) { console.log('kullanım: node araclar/glb_denetle.mjs <model.glb> [--agac] [--sozlesme arac|avci] [--kb N] [--ucgen N] [--json]'); process.exit(2); }
const sec = (ad, v) => (arg.includes(ad) ? arg[arg.indexOf(ad) + 1] : v);

export function glbOku(yol) {
  const b = fs.readFileSync(yol);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('GLB değil');
  const jlen = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jlen).toString('utf8'));
  return { json, bayt: b.length };
}

export function ozet(json) {
  const nodes = json.nodes || [];
  const ebeveyn = new Array(nodes.length).fill(-1);
  nodes.forEach((n, i) => (n.children || []).forEach((c) => { ebeveyn[c] = i; }));
  const ucgenMesh = (json.meshes || []).map((m) => m.primitives.reduce((t, p) => {
    const mod = p.mode ?? 4;
    if (mod !== 4) return t;
    const say = p.indices != null ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count;
    return t + say / 3;
  }, 0));
  let toplam = 0, kontur = 0;
  nodes.forEach((n) => {
    if (n.mesh == null) return;
    toplam += ucgenMesh[n.mesh];
    if ((n.name || '').startsWith('kontur')) kontur += ucgenMesh[n.mesh];
  });
  const kokler = (json.scenes?.[json.scene ?? 0]?.nodes) || nodes.map((_, i) => i).filter((i) => ebeveyn[i] < 0);
  return { nodes, ebeveyn, ucgenMesh, toplam, kontur, kokler, malzeme: (json.materials || []).map((m) => m.name + (m.alphaMode === 'BLEND' ? ' (saydam)' : '')), doku: (json.images || []).length };
}

function agacYaz(o, i, d, satir) {
  const n = o.nodes[i];
  const u = n.mesh != null ? ` [${o.ucgenMesh[n.mesh]} üçgen]` : '';
  satir.push('  '.repeat(d) + (n.name || `#${i}`) + u);
  (n.children || []).forEach((c) => agacYaz(o, c, d + 1, satir));
}

export function sozlesmeDenetle(o, tur) {
  const ad = new Map(o.nodes.map((n, i) => [n.name, i]));
  const altinda = (cocuk, ata) => { let i = ad.get(cocuk); while (i != null && i >= 0) { if (o.nodes[i].name === ata) return true; i = o.ebeveyn[i]; } return false; };
  const hata = [], not = [];
  const adlar = [...ad.keys()].filter(Boolean);
  if (tur === 'arac') {
    if (o.kokler.length !== 1) hata.push(`tek kök düğüm beklenir, ${o.kokler.length} var`);
    else not.push(`kök: ${o.nodes[o.kokler[0]].name}`);
    if (!adlar.some((a) => a.startsWith('govde'))) hata.push('govde_* parçası yok');
    const ts = adlar.filter((a) => /^tekerlek_s\d+$/.test(a)), td = adlar.filter((a) => /^tekerlek_d\d+$/.test(a));
    const pv = adlar.filter((a) => a.startsWith('pervane'));
    // tek sıra tekerlek (motor: tekerlek_s0/s1 + tekerlek_sepet) serbest; iki sıra varsa sol ve sağ eşit olmalı
    if (ts.length && td.length && ts.length !== td.length) hata.push(`tekerlek sol ${ts.length} / sağ ${td.length} eşit değil`);
    else if (ts.length !== td.length) not.push(`tek sıra tekerlek (${ts.length + td.length}) + ${adlar.filter((a) => /^tekerlek_(?![sd]\d)/.test(a)).join(', ') || 'ek yok'}`);
    if (!ts.length && !pv.length && !adlar.some((a) => /^(bacak|ayak|etek|jet)/.test(a))) not.push('uyarı: tekerlek_*, pervane_*, bacak/ayak/etek/jet düğümü yok (hareket animasyonu bağlanamaz)');
    const silah = ad.has('taret') ? 'taret' : ad.has('silah') ? 'silah' : null;
    if (!silah) hata.push("döner 'taret' ya da 'silah' düğümü yok");
    else if (!ad.has('namlu_ucu')) hata.push("'namlu_ucu' boş nesnesi yok");
    else if (!altinda('namlu_ucu', silah)) hata.push(`'namlu_ucu' '${silah}' altında değil (dönünce ışın ağzı kayar)`);
    if (!ad.has('egzoz')) not.push("bilgi: 'egzoz' yok");
    if (!adlar.some((a) => a.startsWith('kontur'))) not.push('uyarı: kontur_* kabuğu yok');
    not.push(`tekerlek ${ts.length}+${td.length}, pervane ${pv.length}, silah düğümü ${silah || '-'}`);
  } else if (tur === 'avci') {
    const zincir = [['kalca', 'kok'], ['govde', 'kalca'], ['bas', 'govde'], ['omuzSag', 'govde'], ['omuzSol', 'govde'], ['kolSag', 'omuzSag'], ['kolSol', 'omuzSol'],
      ['dirsekSag', 'kolSag'], ['dirsekSol', 'kolSol'], ['elSag', 'dirsekSag'], ['elSol', 'dirsekSol'], ['bacakSag', 'kalca'], ['bacakSol', 'kalca'],
      ['dizSag', 'bacakSag'], ['dizSol', 'bacakSol'], ['bilekSag', 'dizSag'], ['bilekSol', 'dizSol'], ['goz_sag', 'bas'], ['goz_sol', 'bas'], ['silah_tutamak', 'elSag']];
    for (const [c, a] of zincir) if (!ad.has(c)) hata.push(`${c} yok`); else if (!altinda(c, a)) hata.push(`${c} ${a} altında değil`);
  }
  return { hata, not };
}

const { json, bayt } = glbOku(arg[0]);
const o = ozet(json);
const kb = bayt / 1024;
const rapor = { dosya: arg[0], kb: Math.round(kb), ucgen: o.toplam, kontur_ucgen: o.kontur, dugum: o.nodes.length, malzeme: o.malzeme, doku: o.doku, hata: [], not: [] };
const tur = sec('--sozlesme', null);
if (tur) Object.assign(rapor, sozlesmeDenetle(o, tur));
const kbSin = Number(sec('--kb', 0)), ucSin = Number(sec('--ucgen', 0));
if (kbSin && kb > kbSin) rapor.hata.push(`boyut ${Math.round(kb)} KB > ${kbSin} KB`);
if (ucSin && o.toplam > ucSin) rapor.hata.push(`üçgen ${o.toplam} > ${ucSin}`);
if (arg.includes('--json')) console.log(JSON.stringify(rapor, null, 1));
else {
  console.log(`${arg[0]}: ${Math.round(kb)} KB, ${o.toplam} üçgen (kontur ${o.kontur}), ${o.nodes.length} düğüm, ${o.doku} doku`);
  console.log(`malzemeler: ${o.malzeme.join(', ')}`);
  if (arg.includes('--agac')) { const s = []; o.kokler.forEach((k) => agacYaz(o, k, 0, s)); console.log(s.join('\n')); }
  rapor.not.forEach((n) => console.log('  · ' + n));
  rapor.hata.forEach((h) => console.log('  ✗ ' + h));
  if (tur && !rapor.hata.length) console.log('  ✓ sözleşme tamam');
}
process.exit(rapor.hata.length ? 1 : 0);
