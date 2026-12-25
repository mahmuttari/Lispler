// Hayalet Topu gecikme ölçümü (tarayıcısız, ağsız): hakem + N istemci, yapay gecikme/oynama/takılma. Her istemci kendi ekranında çizdiği topu
// 60 karede ölçer. Kullanım: node test/htp1-gecikme.mjs
import { createRequire } from 'node:module';
const H = createRequire(import.meta.url)('../www/cekirdek/hayalet-topu.js'), A = H.A;
const yuzde = (d, p) => { if (!d.length) return 0; const s = [...d].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
// tek: tek yön gecikme ms; oyna: rastgele ek ms; takil: saniyede takılma olasılığı (150-400 ms)
export function kos({ n = 4, tek = 40, oyna = 15, takil = 0, topHz = 20, yerHz = 20, kurucu = false, ham = false, ekTakim1 = 0, esit = true, iki = true, yerEsit = true, kayma = 0, tohum = 1, sn = 92 }) {
  const rnd = H.rng(tohum * 7919 + 3), ids = Array.from({ length: n }, (_, i) => 'o' + i);
  const d = H.olustur({ tohum, oyuncular: ids.map((id, i) => ({ id, takim: i % 2 })) });
  const kuyruk = []; const son = {}; // sıralı teslim (WebSocket/Firebase: sıra bozulmaz, takılan arkadakileri de bekletir)
  const takilma = {}, tmp = H.tampon();
  const yolla = (yol, z, fn, anlik) => { if (anlik) return fn(); let g = tek + rnd() * oyna + (ekTakim1 && ids.indexOf(yol.slice(1)) % 2 ? ekTakim1 : 0); if (takilma[yol] > z) g += takilma[yol] - z; const v = Math.max(z + g, son[yol] || 0); son[yol] = v; kuyruk.push({ v, fn }); };
  const ist = ids.map((id, i) => {
    const o = { id, takim: i % 2, x: i % 2 ? 900 : 300, y: 200 + 300 * (i >> 1), aci: i % 2 ? Math.PI : 0, cek: false };
    return { id, o, uzak: Object.fromEntries(ids.filter((k) => k !== id).map((k) => [k, { id: k, takim: ids.indexOf(k) % 2, x: 600, y: 350, aci: 0, hx: 600, hy: 350, ha: 0 }])), v: H.gorunum({ ben: id, takim: i % 2 }), gx: 600, gy: 350, sx: null, sy: null, sonAn: 0, eskiCek: false, kayma: kurucu && !i ? 0 : (rnd() * 2 - 1) * kayma, kay: 0, basim: null, r: H.rng(tohum * 31 + i + 1) };
  });
  const OL = { ek: [], fark: [], tepki: [], kareler: 0, zip: 0, duz: [], ayri: 0 }, dt = 1 / 60, gercek = [];
  let sonTop = -1e9, simdi = 0;
  for (let kare = 0; kare < sn * 60; kare++) {
    const z = kare * 1000 / 60;
    if (takil) for (const c of ist) for (const y of ['g' + c.id, 'c' + c.id]) if (rnd() < takil / 60) takilma[y] = z + 150 + rnd() * 250;
    simdi = z; kuyruk.sort((a, b) => a.v - b.v); while (kuyruk.length && kuyruk[0].v <= z) kuyruk.shift().fn();
    if (kare % 2 === 0) { if (esit) tmp.uygula(d, z); H.adim(d, 1 / 30); }
    if (z - sonTop >= 1000 / topHz - 1) { sonTop = z; const m = H.metin(H.goruntu(d, z)), kay = Object.fromEntries(ids.map((id) => [id, tmp.kay(id)])); if (m.length > 160) throw new Error('metin uzun'); ist.forEach((c, i) => yolla('c' + c.id, z, () => { const g = H.coz(m); c.gec = H.gecikmeOrt(c.gec, simdi + c.kayma - z); c.kay += (kay[c.id] - c.kay) * 0.25; const bek = esit ? Math.max(0, z + tmp.pay - simdi - c.kayma - c.kay) : 0; if (bek > 0) kuyruk.push({ v: simdi + bek, fn: () => c.v.al(g) }); else c.v.al(g); }, kurucu && i === 0)); }
    ist.forEach((c, i) => {
      const yer = { [c.id]: c.o };
      for (const k in c.uzak) { const u = c.uzak[k], s = Math.min(1, 12 * dt); u.x += (u.hx - u.x) * s; u.y += (u.hy - u.y) * s; u.aci += H.aciFark(u.ha, u.aci) * s; yer[k] = u; }
      H.robot(c.o, { x: c.gx, y: c.gy }, c.v.atis ? null : c.v.g && c.v.g.k, yer, c.r, dt);
      if (c.eskiCek && !c.o.cek) c.v.birakildi(z + c.kayma + c.kay, yer);
      c.eskiCek = c.o.cek;
      const golOnce = c.v.sicra, g = c.v.g;
      c.v.kare(z + c.kayma + c.kay, dt, yer); if (ham && g) { c.gx = g.x; c.gy = g.y; } else { c.gx = c.v.x; c.gy = c.v.y; }
      if (c.sx !== null && !golOnce && g && !g.ara) {
        const yol = Math.hypot(c.gx - c.sx, c.gy - c.sy), ek = Math.max(0, yol - A.ATIS * dt * 1.15); // fiziksel en büyük kare yolu üstü
        OL.kareler++; OL.ek.push(ek); if (ek > 20) OL.zip++;
        OL.fark.push(Math.hypot(c.gx - d.top.x, c.gy - d.top.y));
      }
      c.sx = c.gx; c.sy = c.gy;
      if (z - c.sonAn >= 1000 / yerHz - 1) { c.sonAn = z; const p = { x: c.o.x, y: c.o.y, aci: c.o.aci, cek: c.o.cek }, gec = c.gec;
        yolla('g' + c.id, z, () => { if (esit) { tmp.ekle(c.id, p, z + c.kayma, simdi); if (iki && gec !== undefined) tmp.asagi[c.id] = gec; } else H.girdi(d, c.id, p); }, kurucu && i === 0);
        ist.forEach((b) => { if (b !== c) yolla('c' + b.id, z + (kurucu ? 0 : tek * 0.5), () => { const u = b.uzak[c.id], koy = () => { u.hx = p.x; u.hy = p.y; u.ha = p.aci; }, bek = esit && yerEsit ? z + c.kayma + tmp.kay(c.id) + tmp.pay - (simdi + b.kayma + b.kay) : 0; if (bek > 0) kuyruk.push({ v: simdi + bek, fn: koy }); else koy(); }); }); }
    });
  }
  ist.forEach((c) => OL.duz.push(...c.v.duzeltme));
  return { zipDk: OL.zip / (OL.kareler / 3600), ekMax: yuzde(OL.ek, 1), duz95: yuzde(OL.duz, 0.95), duz99: yuzde(OL.duz, 0.99), fark50: yuzde(OL.fark, 0.5), fark95: yuzde(OL.fark, 0.95), skor: d.skor, olay: d.olaySira };
}
const ortalama = (sec) => { const r = [1, 2, 3, 4, 5, 6].map((tohum) => kos({ ...sec, tohum })); const o = (k) => r.reduce((a, b) => a + b[k], 0) / r.length;
  return { zipDk: o('zipDk'), ekMax: Math.max(...r.map((x) => x.ekMax)), duz95: o('duz95'), duz99: o('duz99'), fark50: o('fark50'), fark95: o('fark95'), gol: r.map((x) => x.skor.join('-')).join(' '), olay: o('olay') }; };
if (process.argv[1] && process.argv[1].endsWith('htp1-gecikme.mjs')) {
  const AG = [['iyi (25 ms)', { tek: 25, oyna: 10 }], ['normal (60 ms)', { tek: 60, oyna: 30 }], ['kötü (120 ms)', { tek: 120, oyna: 60 }], ['çok kötü (200 ms, takılmalı)', { tek: 200, oyna: 100, takil: 0.2 }]];
  const YOL = [['oda sunucusu 20 Hz', { topHz: 20, yerHz: 20 }], ['kurucu + Firebase 10 Hz', { topHz: 10, yerHz: 10, kurucu: true }], ['HAM (yumuşatmasız) 20 Hz', { topHz: 20, yerHz: 20, ham: true }]];
  console.log('yol | ağ (tek yön) | kişi | zıplama/dk | en büyük kare taşması px | düzeltme %95/%99 px | hakemden fark orta/%95 px | olay | goller');
  for (const [ya, y] of YOL) for (const [aa, a] of AG) for (const n of [2, 4]) { const r = ortalama({ n, ...a, ...y });
    console.log([ya, aa, n, r.zipDk.toFixed(2), r.ekMax.toFixed(0), r.duz95.toFixed(0) + '/' + r.duz99.toFixed(0), r.fark50.toFixed(0) + '/' + r.fark95.toFixed(0), r.olay.toFixed(0), r.gol].join(' | ')); }
  console.log('\nADALET: 30 maçın toplam golü (takım 0 - takım 1)');
  const adil = (sec) => { let a = 0, b = 0; for (let t = 1; t <= 30; t++) { const r = kos({ ...sec, tohum: 100 + t }); a += r.skor[0]; b += r.skor[1]; } return a + '-' + b; };
  for (const esit of [false, true]) for (const n of [2, 4]) {
    console.log(esit ? 'EŞİTLEMELİ' : 'eşitlemesiz', n, 'kişi | oda sunucusu, herkes 60 ms:', adil({ esit, n, tek: 60, oyna: 30 }), '| oda sunucusu, takım 1 +100 ms:', adil({ esit, n, tek: 30, oyna: 20, ekTakim1: 100 }), '| kurucu hesaplar (takım 0), 60 ms:', adil({ esit, n, tek: 60, oyna: 30, topHz: 10, yerHz: 10, kurucu: true }), '| kurucu, 120 ms:', adil({ esit, n, tek: 120, oyna: 60, topHz: 10, yerHz: 10, kurucu: true }));
  }
}
