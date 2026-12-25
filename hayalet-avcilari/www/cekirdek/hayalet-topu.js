// Hayalet Topu HTP1 (deneme): 2'ye 2 maç çekirdeği. Top, kaçmaya çalışan bir hayalettir; vakumla çekilir, taşınır, karşı kaleye atılır.
// Ağdan ve ekrandan bağımsız: Date, Math.random, DOM yok. Topu TEK YER hesaplar (hakem: oda sunucusu ya da kurucu); her oyuncu kendi
// yerini bildirir. İstemci tarafı `gorunum`: hakemin seyrek ve gecikmeli görüntülerinden topu akıcı çizer (ileri kestirim + düzeltmeyi
// yumuşatma; taşınan top taşıyanın ekrandaki yerine yapışır; kendi atışını beklemeden gösterir).
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.hayaletTopu = fabrika(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var A = {
    W: 1200, H: 700, KALE: 250, KALE_X: 48,            // saha ve kale ağzı (px)
    TOP_R: 34, OYUNCU_R: 26, YURU: 250,    // oyuncu yürüme hızı px/sn
    SUZUL: 95, KAC: 150, KAC_R: 210,       // serbest hayaletin süzülme ve kaçma hızı, kaçma yarıçapı
    CEK_R: 260, CEK_ACI: 0.75, CEK_IVME: 1500, CEK_HIZ: 330, YAKALA_R: 66, TASI: 52,
    TASI_SURE: 3, KOPAR_R: 150, KOPAR_SURE: 0.7, BEKLE: 0.7, // taşıma sınırı; rakibin vakumla koparması; atanın yeniden yakalama arası
    ATIS: 640, SURTUNME: 0.9, SEK: 0.75, YARDIM: 0.6,        // YARDIM: kaleye/takım arkadaşına nişan yardımı açısı (rad)
    SURE: 90, GOL_ARA: 1.6,
    // istemci
    PAY_EN_COK: 250, PAY_EK: 30, KESTIR: 0.3, YUMUSAK: 6, EKRAN_HIZ: 1000 // EKRAN_HIZ: top ekranda bundan hızlı gitmez (ışınlanmaz, kayar)
  };
  function rng(s) { s = s >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function aciFark(a, b) { var f = (a - b) % (2 * Math.PI); if (f > Math.PI) f -= 2 * Math.PI; if (f < -Math.PI) f += 2 * Math.PI; return f; }
  function sinirla(v, a, b) { return v < a ? a : v > b ? b : v; }

  // oyuncular: [{ id, takim: 0 (sola yakın, sağdaki kaleye atar) | 1 }]
  function olustur(sec) {
    var d = { t: 0, sira: 0, skor: [0, 0], bitti: false, ara: 1, faz: 0, tutan: null, tutmaSure: 0, kopar: {}, bekle: {}, basili: {}, rng: rng(sec.tohum || 7),
      sure: sec.sure || A.SURE, top: { x: A.W / 2, y: A.H / 2, vx: 0, vy: 0 }, oyuncular: {}, sonOlay: null, olaySira: 0 };
    sec.oyuncular.forEach(function (o) { d.oyuncular[o.id] = { id: o.id, takim: o.takim, x: A.W / 2, y: A.H / 2, aci: o.takim ? Math.PI : 0, cek: false }; });
    d.faz = d.rng() * 6.28;
    return d;
  }
  function olay(d, tur, kim) { d.sonOlay = { tur: tur, kim: kim }; d.olaySira++; }
  function girdi(d, id, g) {
    var o = d.oyuncular[id]; if (!o) return;
    o.x = sinirla(+g.x || 0, A.OYUNCU_R, A.W - A.OYUNCU_R); o.y = sinirla(+g.y || 0, A.OYUNCU_R, A.H - A.OYUNCU_R);
    o.aci = +g.aci || 0; o.cek = !!g.cek;
  }
  function ayril(d, id) { if (d.tutan === id) birak(d, 0); delete d.oyuncular[id]; }
  function birak(d, hiz, aci) {
    var o = d.oyuncular[d.tutan];
    if (hiz) { d.top.vx = Math.cos(aci) * hiz; d.top.vy = Math.sin(aci) * hiz; }
    else { var r = d.rng() * 6.28; d.top.vx = Math.cos(r) * 260; d.top.vy = Math.sin(r) * 260; }
    if (o) d.bekle[o.id] = A.BEKLE;
    d.tutan = null; d.tutmaSure = 0; d.kopar = {};
  }
  // Nişan yardımı: bakılan yön kaleye ya da takım arkadaşına yakınsa tam oraya atılır
  function atisAcisi(o, oyuncular) {
    var hx = o.takim ? 0 : A.W, en = Math.atan2(sinirla(o.y, A.H / 2 - 70, A.H / 2 + 70) - o.y, hx - o.x), fark = Math.abs(aciFark(en, o.aci)), sec = fark < A.YARDIM ? en : o.aci, k;
    var enIyi = fark < A.YARDIM ? fark : A.YARDIM * 0.6;
    for (k in oyuncular) { var p = oyuncular[k]; if (p.id === o.id || p.takim !== o.takim) continue;
      var a = Math.atan2(p.y - o.y, p.x - o.x), f = Math.abs(aciFark(a, o.aci)); if (f < enIyi) { enIyi = f; sec = a; } }
    return sec;
  }
  function duvar(p) { // döner: 0 yok, 1 sağ kaleye girdi, -1 sol kaleye girdi
    var kaleIci = Math.abs(p.y - A.H / 2) < A.KALE / 2 - 6;
    if (p.y < A.TOP_R) { p.y = A.TOP_R; p.vy = Math.abs(p.vy) * A.SEK; } else if (p.y > A.H - A.TOP_R) { p.y = A.H - A.TOP_R; p.vy = -Math.abs(p.vy) * A.SEK; }
    if (kaleIci) { if (p.x < A.KALE_X) return -1; if (p.x > A.W - A.KALE_X) return 1; return 0; }
    if (p.x < A.TOP_R) { p.x = A.TOP_R; p.vx = Math.abs(p.vx) * A.SEK; } else if (p.x > A.W - A.TOP_R) { p.x = A.W - A.TOP_R; p.vx = -Math.abs(p.vx) * A.SEK; }
    return 0;
  }
  function adim(d, dt) {
    if (d.bitti) return;
    var k, i, o, p = d.top, L = Object.keys(d.oyuncular); d.cift = !d.cift; if (d.cift) L.reverse(); // sıra her adımda döner: aynı anda yetişen iki takımdan hep aynısı kazanmasın
    for (k in d.bekle) if ((d.bekle[k] -= dt) <= 0) delete d.bekle[k];
    if (d.ara > 0) { d.ara -= dt; for (k in d.oyuncular) d.basili[k] = d.oyuncular[k].cek; return; }
    d.t += dt;
    if (d.t >= d.sure) { d.bitti = true; olay(d, 'son', null); return; }
    if (d.tutan !== null) {
      o = d.oyuncular[d.tutan]; d.tutmaSure += dt;
      p.x = o.x + Math.cos(o.aci) * A.TASI; p.y = o.y + Math.sin(o.aci) * A.TASI; p.vx = p.vy = 0;
      if (!o.cek) { var kim = d.tutan; birak(d, A.ATIS, atisAcisi(o, d.oyuncular)); olay(d, 'at', kim); }
      else if (d.tutmaSure > A.TASI_SURE) { olay(d, 'kacti', d.tutan); birak(d, 0); }
      else for (i = 0; i < L.length; i++) { k = L[i]; // rakip vakumla koparır
        var r = d.oyuncular[k]; if (r.takim === o.takim) continue;
        if (r.cek && Math.hypot(r.x - p.x, r.y - p.y) < A.KOPAR_R) { if ((d.kopar[k] = (d.kopar[k] || 0) + dt) > A.KOPAR_SURE) {
          var a = Math.atan2(r.y - p.y, r.x - p.x); olay(d, 'kopar', k); birak(d, 260, a); break; } } else d.kopar[k] = 0;
      }
    } else {
      var ax = 0, ay = 0, cekilen = false, enD = 1e9, en = null;
      for (i = 0; i < L.length; i++) { k = L[i]; o = d.oyuncular[k]; var dx = o.x - p.x, dy = o.y - p.y, m = Math.hypot(dx, dy) || 1;
        if (m < enD) { enD = m; en = o; }
        if (!o.cek || d.bekle[k] || m > A.CEK_R || Math.abs(aciFark(Math.atan2(-dy, -dx), o.aci)) > A.CEK_ACI) continue;
        if (m < A.YAKALA_R) { d.tutan = k; d.tutmaSure = 0; d.kopar = {}; olay(d, 'yakala', k); break; }
        cekilen = true; ax += dx / m * A.CEK_IVME; ay += dy / m * A.CEK_IVME;
      }
      if (d.tutan === null) {
        var hiz = Math.hypot(p.vx, p.vy);
        if (cekilen) { p.vx += ax * dt; p.vy += ay * dt; hiz = Math.hypot(p.vx, p.vy); if (hiz > A.CEK_HIZ) { var s = 1 - Math.min(1, 6 * dt) * (1 - A.CEK_HIZ / hiz); p.vx *= s; p.vy *= s; } }
        else { // süzülme ve kaçma: hız yavaşça hedefe yaklaşır (gecikmede kestirimi kolaylaştırır)
          d.faz += dt * 0.8;
          var hx = Math.cos(d.faz) * A.SUZUL + (A.W / 2 - p.x) * 0.12, hy = Math.sin(d.faz * 1.37) * A.SUZUL + (A.H / 2 - p.y) * 0.12;
          if (en && enD < A.KAC_R) { hx = (p.x - en.x) / enD * A.KAC; hy = (p.y - en.y) / enD * A.KAC; }
          var y = hiz > 220 ? A.SURTUNME : 2.2; p.vx += (hx - p.vx) * Math.min(1, y * dt); p.vy += (hy - p.vy) * Math.min(1, y * dt);
        }
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    if (d.tutan === null) { var g = duvar(p); if (g) { var t = g > 0 ? 0 : 1; d.skor[t]++; olay(d, 'gol', t); p.x = A.W / 2; p.y = A.H / 2; p.vx = p.vy = 0; d.ara = A.GOL_ARA; d.bekle = {}; } }
  }
  // Adalet: gecikmesi az olan (ya da hakemin kendisi olan) oyuncu topa hep önce yetişmesin. Girdiler gönderildikleri ana + ortak paya (pay ms)
  // göre işlenir; aynı pay görüntüyü ERKEN alan istemcide de beklenir. pay = en yavaş oyuncunun iki yöndeki tek yön gecikmesinin büyüğü
  // (en çok PAY_EN_COK): oyuncudan hakeme (gec) ve hakemden oyuncuya (asagi; oyuncu kendisi ölçüp bildirir).
  // Cihaz saatleri birbirini tutmaz (açılışta 100-250 ms hata görüldü): iki ham ölçümün farkının yarısı saat kaymasıdır (kay), ortalaması gerçek
  // gecikmedir. Bütün zamanlar hakemin saatine çevrilir: hakem saati = oyuncu saati + kay.
  function gecikmeOrt(e, n) { return e === undefined ? n : e + (n - e) * (n > e ? 0.3 : 0.03); }
  function tampon() {
    var k = [], t = { pay: 0, gec: {}, asagi: {} };
    t.ekle = function (id, g, gonderim, simdi) { t.gec[id] = gecikmeOrt(t.gec[id], simdi - gonderim); k.push({ id: id, g: g, z: gonderim }); };
    t.kay = function (id) { return t.gec[id] === undefined || t.asagi[id] === undefined ? 0 : (t.gec[id] - t.asagi[id]) / 2; };
    t.unut = function (id) { delete t.gec[id]; delete t.asagi[id]; k = k.filter(function (x) { return x.id !== id; }); };
    t.uygula = function (d, simdi) {
      var en = 0, i, kal = []; for (i in t.gec) if (d.oyuncular[i]) en = Math.max(en, t.asagi[i] === undefined ? t.gec[i] : (t.gec[i] + t.asagi[i]) / 2);
      t.pay = Math.min(A.PAY_EN_COK, en + A.PAY_EK);
      for (i = 0; i < k.length; i++) if (k[i].z + t.kay(k[i].id) + t.pay <= simdi) girdi(d, k[i].id, k[i].g); else kal.push(k[i]);
      k = kal;
    };
    return t;
  }
  // Hakem görüntüsü. z: hakem saati (ms). Kısa metin de olur (metin/coz): oyuncu kaydındaki 160 karakterlik alana sığar.
  function goruntu(d, z) {
    d.sira++;
    return { s: d.sira, z: Math.round(z), x: Math.round(d.top.x), y: Math.round(d.top.y), vx: Math.round(d.top.vx), vy: Math.round(d.top.vy), k: d.tutan, a: d.skor[0], b: d.skor[1],
      kalan: Math.max(0, d.sure - d.t), ara: d.ara > 0 ? 1 : 0, son: d.bitti ? 1 : 0, o: d.olaySira, ot: d.sonOlay ? d.sonOlay.tur : '', ok: d.sonOlay ? String(d.sonOlay.kim) : '' };
  }
  function metin(g) { return ['HT', g.s, g.z, g.x, g.y, g.vx, g.vy, g.k === null ? '' : g.k, g.a, g.b, Math.round(g.kalan * 10), g.ara, g.son, g.o, g.ot, g.ok].join('|'); }
  function coz(m) {
    var p = String(m).split('|'); if (p[0] !== 'HT' || p.length < 16) return null;
    return { s: +p[1], z: +p[2], x: +p[3], y: +p[4], vx: +p[5], vy: +p[6], k: p[7] || null, a: +p[8], b: +p[9], kalan: p[10] / 10, ara: +p[11], son: +p[12], o: +p[13], ot: p[14], ok: p[15] };
  }

  // ---- Oda paketi: her oyuncu kendi kaydındaki tek kısa metin alanına (gh, en çok 160 karakter) yazar. Hakemin paketi topu, koltukları ve
  // robotları da taşır. Koltuk: oyuncu kimliğinin 4 harflik özeti ('' = robot). Ayraç virgüldür: eski sürümler bu metni yok sayar.
  var OT = ['', 'yakala', 'kacti', 'kopar', 'at', 'gol', 'son'], ZM = 60466176; // 36^5 ms ≈ 16,8 saat
  function b36(n, u) { var m = Math.max(0, Math.min(Math.pow(36, u) - 1, Math.round(n) || 0)).toString(36); while (m.length < u) m = '0' + m; return m; }
  function s36(m) { return parseInt(m, 36) || 0; }
  function ozet(kimlik) { var h = 2166136261; kimlik = String(kimlik); for (var i = 0; i < kimlik.length; i++) { h ^= kimlik.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return b36(h % 1679616, 4); }
  var KAY0 = 23328; // işaretli sayı 3 harfte: ±23 sn
  function yerYaz(o) { var t = Math.round(o.aci / (2 * Math.PI) * 1296) % 1296; return b36(o.x, 2) + b36(o.y, 2) + b36(t < 0 ? t + 1296 : t, 2) + (o.cek ? '1' : '0'); }
  function yerOku(m) { var a = s36(m.slice(4, 6)) / 1296 * 2 * Math.PI; return { x: s36(m.slice(0, 2)), y: s36(m.slice(2, 4)), aci: a > Math.PI ? a - 2 * Math.PI : a, cek: m[6] === '1' }; }
  // p: { mac, z, gec, ben: {x,y,aci,cek} | null, hakem: null | { e, p, k: [özet], g: görüntü, r: { koltuk: yer } } }
  function paket(p) {
    var a = ['HT', p.mac, b36(p.z % ZM, 5), p.gec === undefined ? '' : b36(p.gec + KAY0, 3), p.ben ? yerYaz(p.ben) : ''], h = p.hakem, i, r = '';
    if (h) {
      var g = h.g; for (i in h.r) r += i + yerYaz(h.r[i]);
      a.push(h.e.toString(36), b36(h.p, 2), h.k.map(function (o, j) { return o ? o + b36((h.kay && h.kay[j] || 0) + KAY0, 3) : ''; }).join('.'), g.s.toString(36), b36(g.x, 2) + b36(g.y, 2) + b36(g.vx / 4 + 600, 2) + b36(g.vy / 4 + 600, 2) + (g.k === null ? '-' : g.k),
        g.a.toString(36), g.b.toString(36), b36(g.kalan * 10, 3) + (g.ara + 2 * g.son), g.o.toString(36), OT.indexOf(g.ot) + (/^\d$/.test(g.ok) ? g.ok : '-'), r);
    }
    return a.join(',');
  }
  function paketCoz(m, simdi) {
    var a = String(m).split(','); if (a[0] !== 'HT' || a.length < 5 || !/^[0-9a-z]{5}$/.test(a[2])) return null;
    var z = Math.floor(simdi / ZM) * ZM + s36(a[2]); if (z - simdi > ZM / 2) z -= ZM; else if (simdi - z > ZM / 2) z += ZM;
    var p = { mac: a[1], z: z, gec: a[3] ? s36(a[3]) - KAY0 : undefined, ben: a[4].length === 7 ? yerOku(a[4]) : null, hakem: null };
    if (a.length >= 16 && a[9].length === 9 && a[12].length === 4) {
      var t = a[9], f = +a[12][3], r = {}, i; for (i = 0; i + 8 <= a[15].length; i += 8) r[a[15][i]] = yerOku(a[15].slice(i + 1, i + 8));
      p.hakem = { e: s36(a[5]), p: s36(a[6]), k: a[7].split('.').map(function (o) { return o.slice(0, 4); }), kay: a[7].split('.').map(function (o) { return o ? s36(o.slice(4)) - KAY0 : 0; }), r: r, g: { s: s36(a[8]), z: z, x: s36(t.slice(0, 2)), y: s36(t.slice(2, 4)), vx: (s36(t.slice(4, 6)) - 600) * 4, vy: (s36(t.slice(6, 8)) - 600) * 4,
        k: t[8] === '-' ? null : t[8], a: s36(a[10]), b: s36(a[11]), kalan: s36(a[12].slice(0, 3)) / 10, ara: f & 1, son: f >> 1, o: s36(a[13]), ot: OT[+a[14][0]] || '', ok: a[14][1] === '-' ? '' : a[14][1] } };
    }
    return p;
  }
  // Koltuklar: takım = koltuk % 2. İki kişi birlikte robotlara karşı oynar (birlikte) ya da karşılıklı; sıra her maçta kayar, takımlar değişir.
  function koltukla(kimlikler, tur, birlikte) {
    var n = kimlikler.length, k = [], m = Math.max(4, n + n % 2), i; for (i = 0; i < m; i++) k.push('');
    for (i = 0; i < n; i++) k[n === 2 && birlikte ? i * 2 : i] = ozet(kimlikler[(i + tur) % n]);
    return k;
  }

  // Hakem (kurucu) düştü: son görüntüden maçı sürdürecek yeni hakem durumu
  function devral(g, oyuncular, tohum) {
    var d = olustur({ oyuncular: oyuncular, tohum: tohum });
    d.skor = [g.a, g.b]; d.t = d.sure - g.kalan; d.ara = g.ara ? 0.8 : 0; d.sira = g.s + 1000; d.olaySira = g.o; d.sonOlay = g.ot ? { tur: g.ot, kim: g.ok } : null; d.bitti = !!g.son;
    d.top = { x: g.x, y: g.y, vx: g.vx, vy: g.vy }; d.tutan = g.k !== null && d.oyuncular[g.k] ? g.k : null;
    return d;
  }

  // ---- İstemci görünümü ----
  // sec.ben: kendi kimliğim. al(g): görüntü geldi. kare(simdi, dt, yerler): yerler[id] = { x, y, aci } ekrandaki yerler (ben: yerel, gecikmesiz).
  function gorunum(sec) {
    var v = { ben: sec.ben, takim: sec.takim, g: null, x: A.W / 2, y: A.H / 2, ex: 0, ey: 0, ilk: true, atis: null, duzeltme: [], tutan: null, basla: 0 };
    v.al = function (g) {
      if (!g || (v.g && g.s <= v.g.s)) return;
      var once = v.g; v.g = g; v.yeni = true;
      if (once && (g.a !== once.a || g.b !== once.b)) v.sicra = true; // gol: top ortadan başlar (bilerek sıçrar)
    };
    // Kendi atışım: tuşu bıraktığım anda, hakemi beklemeden
    v.birakildi = function (simdi, yerler) {
      var o = yerler[v.ben]; if (!v.g || v.g.k !== v.ben || v.atis || !o) return false;
      var ben = { id: v.ben, takim: v.takim, x: o.x, y: o.y, aci: o.aci }, a = atisAcisi(ben, yerler);
      v.atis = { z: simdi, p: { x: o.x + Math.cos(o.aci) * A.TASI, y: o.y + Math.sin(o.aci) * A.TASI, vx: Math.cos(a) * A.ATIS, vy: Math.sin(a) * A.ATIS } };
      return true;
    };
    function ilerlet(p, sn) { while (sn > 0) { var h = Math.min(sn, 1 / 60); sn -= h; var f = Math.hypot(p.vx, p.vy) > 220 ? 1 - A.SURTUNME * h : 1; p.vx *= f; p.vy *= f; p.x += p.vx * h; p.y += p.vy * h; duvar(p); } return p; }
    function hedef(simdi, dt, yerler) {
      var g = v.g;
      if (v.atis) {
        // hakem atışı görene dek yerel atış; hakem "tutmuyor" deyince ona geçilir, 0,7 sn'de hiç gelmezse vazgeçilir
        if ((g.k !== v.ben) || simdi - v.atis.z > 700) v.atis = null;
        else { ilerlet(v.atis.p, dt); return { x: v.atis.p.x, y: v.atis.p.y }; }
      }
      if (g.k !== null && yerler[g.k]) { var o = yerler[g.k]; return { x: o.x + Math.cos(o.aci) * A.TASI, y: o.y + Math.sin(o.aci) * A.TASI }; }
      if (g.ara) return { x: g.x, y: g.y };
      return ilerlet({ x: g.x, y: g.y, vx: g.vx, vy: g.vy }, sinirla((simdi - g.z) / 1000, 0, A.KESTIR));
    }
    v.kare = function (simdi, dt, yerler) {
      if (!v.g) return v;
      var h = hedef(simdi, dt, yerler), golde = v.ilk || v.sicra;
      // Yön değişikliği (yeni görüntü, tutan değişti, atış) ekrandaki yer ile hedef arasında fark doğurur: fark anında değil yumuşayarak kapanır
      var kim = v.atis ? 'atis' : v.g.k;
      if (v.ilk || v.sicra) { v.ex = v.ey = 0; v.ilk = v.sicra = false; }
      else if (v.yeni || kim !== v.tutan) {
        var yurX = v.hx === undefined ? 0 : v.hx * dt, yurY = v.hy === undefined ? 0 : v.hy * dt; // bu karede zaten gideceği yol fark sayılmaz
        v.ex = v.x + yurX - h.x; v.ey = v.y + yurY - h.y; var m = Math.hypot(v.ex, v.ey); v.duzeltme.push(m);
      }
      v.yeni = false; v.tutan = kim;
      var s = Math.exp(-A.YUMUSAK * dt); v.ex *= s; v.ey *= s;
      var nx = h.x + v.ex, ny = h.y + v.ey, yol = Math.hypot(nx - v.x, ny - v.y), en = A.EKRAN_HIZ * dt;
      if (!golde && yol > en && yol > 0) { nx = v.x + (nx - v.x) * en / yol; ny = v.y + (ny - v.y) * en / yol; v.ex = nx - h.x; v.ey = ny - h.y; }
      if (dt > 0) { var hizX = (nx - v.x) / dt, hizY = (ny - v.y) / dt, hm = Math.hypot(hizX, hizY), kis = hm > 700 ? 700 / hm : 1; v.hx = hizX * kis; v.hy = hizY * kis; }
      v.x = nx; v.y = ny;
      return v;
    };
    return v;
  }

  // ---- Robot oyuncu (tek başına deneme ve ölçüm): gördüğü topa göre hareket eder ----
  function robot(o, top, tutan, oyuncular, rnd, dt) {
    var hx, hy, cek = o.cek, m = Math.hypot(top.x - o.x, top.y - o.y), kale = o.takim ? 0 : A.W, k;
    if (tutan === o.id) { hx = kale; hy = A.H / 2; o.tasi = (o.tasi || 0) + dt; cek = !(o.tasi > 0.5 && (Math.abs(kale - o.x) < 520 || o.tasi > 2.2)); }
    else {
      o.tasi = 0; var yakin = true;
      for (k in oyuncular) { var p = oyuncular[k]; if (p.id !== o.id && p.takim === o.takim && Math.hypot(top.x - p.x, top.y - p.y) < m) yakin = false; }
      if (yakin) { hx = top.x; hy = top.y; } else { hx = A.W / 2 + (kale - A.W / 2) * (tutan && oyuncular[tutan] && oyuncular[tutan].takim === o.takim ? 0.5 : -0.5); hy = A.H - top.y; }
      cek = m < A.CEK_R * 0.9;
    }
    o.dusun = (o.dusun || 0) - dt; if (o.dusun <= 0) { o.dusun = 0.15 + rnd() * 0.2; o.hx = hx; o.hy = hy; o.cek = cek; }
    var dx = o.hx - o.x, dy = o.hy - o.y, u = Math.hypot(dx, dy);
    var bak = tutan === o.id ? Math.atan2(A.H / 2 - o.y, kale - o.x) : m < A.CEK_R ? Math.atan2(top.y - o.y, top.x - o.x) : u > 1 ? Math.atan2(dy, dx) : o.aci;
    o.aci += aciFark(bak, o.aci) * Math.min(1, 10 * dt);
    var dur = tutan === o.id ? 20 : 55;
    if (u > dur) { var v = A.YURU * 0.9 * dt; o.x = sinirla(o.x + dx / u * v, A.OYUNCU_R, A.W - A.OYUNCU_R); o.y = sinirla(o.y + dy / u * v, A.OYUNCU_R, A.H - A.OYUNCU_R); }
  }
  return { A: A, olustur: olustur, girdi: girdi, tampon: tampon, ayril: ayril, devral: devral, adim: adim, goruntu: goruntu, metin: metin, coz: coz, gorunum: gorunum, robot: robot, paket: paket, paketCoz: paketCoz, ozet: ozet, koltukla: koltukla, gecikmeOrt: gecikmeOrt, atisAcisi: atisAcisi, rng: rng, aciFark: aciFark };
});
