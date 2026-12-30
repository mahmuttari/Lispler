/* ============================================================
   HAYALET AVCILARI — SALLANAN İP KÖPRÜLER (3.15.0)
   Kullanıcının seçimi: "Sallanan ip köprü" — gölün üstünde ip köprü; yürüyerek geçilir, köprü sallanır. Ortada
   çok oyalanan (KOPRU.dusme sn) suya düşer, timsah ısırabilir.
   - Her bölümde en çok KOPRU.sayi köprü; göl ve yön bölüm tohumundan seçilir (çevrimiçinde herkeste aynı). Köprünün iki
     ucu karadadır; uçlar duvar, diken, lav ve başka göle değmez.
   - Köprünün şeridinde (orta çizgiye KOPRU.serbest px'ten yakın) su engel sayılmaz; şeritten çıkan suya takılır.
   - Suyun üstünde hareketsiz kalan sayaç biriktirir (yürüyen eritir); KOPRU.dusme sn'de suya düşer: yandan bir timsah
     çıkar, oyuncu KOPRU.dususSure sn suda çırpınır (yürüyemez), sonra en yakın köprü ucuna çıkar. Suyun içinden geçen
     Beri çırpınmaz, yüzüp kaçabilir.
   - Kıyıda bekleyene saldıran timsah (timsah.js) köprüdeki oyuncuya saldırmaz: köprüde kural düşmedir.
   Sınama: test/kopru.test.mjs.
   ============================================================ */

const KOPRU = {
  sayi: 2,           // bölüm başına en çok köprü
  kalin: 56,         // köprünün eni (px)
  serbest: 18,       // oyuncu merkezinin orta çizgiden en çok uzaklığı (px): bu şeritte su engel değil
  karaPay: 30,       // köprü uçları kıyıdan bu kadar dışarıda (px)
  dusme: 2,          // suyun üstünde bu kadar hareketsiz kalan düşer (sn)
  uyari: 1,          // bu kadar kalınca "Köprü sallanıyor!"
  dususSure: 1.6,    // suda çırpınma (sn); timsahın ısırığı (1,25 sn) bunun içinde
  timsahUzak: 60,    // düşünce timsahın çıktığı yer: oyuncunun yanında (px)
};

function kopruleriKur() {
  game.kopruler = [];
  game._kopruSular = game.waters;
  game._kopruDurma = 0;
  game._kopruUyardi = false;
  if (game.player) game.player.dusus = null; // önceki bölümün köprüsünden düşüş yeni bölüme taşınmaz
  const lvl = game.level || 1;
  const rand = (n) => (Math.sin((61 + lvl * 19 + n) * 91.7) + 1) / 2;
  const sular = (game.waters || []).map((o, i) => ({ o, i })).sort((p, q) => rand(p.i) - rand(q.i));
  for (const { o, i } of sular) {
    if (game.kopruler.length >= KOPRU.sayi) break;
    for (const yatay of rand(i + 7) < 0.5 ? [true, false] : [false, true]) {
      const k = kopruDene(o, yatay);
      if (k) { game.kopruler.push(k); break; }
    }
  }
}

// Gölün ortasından (ya da biraz yanından) geçen, iki ucu karada bir köprü; olmazsa null.
// Köprü {su, yatay, a, b, c}: yatayda x = a…b, y = c; dikeyde y = a…b, x = c
function kopruDene(o, yatay) {
  for (const kay of [0, -0.18, 0.18]) {
    const c = yatay ? o.y + o.h / 2 + kay * o.h : o.x + o.w / 2 + kay * o.w;
    const nokta = (s) => (yatay ? [s, c] : [c, s]);
    const orta = yatay ? o.x + o.w / 2 : o.y + o.h / 2;
    if (suUzakligi(o, ...nokta(orta)) > -20) continue;
    const uc = (yon) => {
      let s = orta;
      for (let i = 0; i < 300; i++) { s += yon * 2; if (suUzakligi(o, ...nokta(s)) > KOPRU.karaPay) return s; }
      return null;
    };
    const a = uc(-1), b = uc(1);
    if (a == null || b == null) continue;
    let uygun = true;
    for (const s of [a, b]) {
      const [x, y] = nokta(s), r = 26;
      if (x < 50 || y < 50 || x > game.worldW - 50 || y > game.worldH - 50) uygun = false;
      else if (collidesWalls(x, y, r) || collidesSpikes(x, y, r) || collidesLavas(x, y, r)) uygun = false;
      else if (game.waters.some((w) => w !== o && suUzakligi(w, x, y) < r)) uygun = false;
    }
    for (let s = a; s <= b && uygun; s += 10) {
      const [x, y] = nokta(s);
      if (collidesWalls(x, y, KOPRU.kalin / 2) || collidesLavas(x, y, KOPRU.kalin / 2)) uygun = false;
    }
    if (uygun) return { su: o, yatay, a, b, c };
  }
  return null;
}

function koprulerHazir() {
  if (game._kopruSular !== game.waters || !game.kopruler) kopruleriKur();
  return game.kopruler;
}

// (x, y) bir köprünün şeridindeyse o köprü
function koprudeki(x, y, r) {
  for (const k of koprulerHazir()) {
    const boy = k.yatay ? x : y, en = k.yatay ? y : x;
    // Geçit köprüsünde şerit, görünür güvertenin (korkuluklar arası) içidir; göl köprüsü KOPRU.serbest kalır
    const serbest = (k.su && k.su.gecit && typeof yolculukKopruYurumeYari === "function") ? yolculukKopruYurumeYari(r) : KOPRU.serbest;
    if (boy >= k.a - 4 && boy <= k.b + 4 && Math.abs(en - k.c) <= serbest) return k;
  }
  return null;
}
// DAG1: dağ sınırındaki geçit köprü değil kapıdır (kemer, sallanma ve suya düşme yok)
function kopruKapiMi(k) { return !!(k && k.sira != null && window.UlkeHarita && window.UlkeHarita.dagMi && window.UlkeHarita.dagMi(k.sira)); }
function koprudeMi(x, y, r) { return !!koprudeki(x, y, r); }

// KPR1: köprü kemerinin çizim yüksekliği (yalnız görüntü); göl ip köprülerinde 0
function kopruYukselti(x, y) {
  const k = koprudeki(x, y);
  if (!k || !k.su || !k.su.gecit || kopruKapiMi(k)) return 0;
  const gecitAcik = !(game.kopruAcik && k.sira != null && !game.kopruAcik[k.sira]);
  if (!gecitAcik) return 0;
  const t = Math.min(1, Math.max(0, (x - k.a) / (k.b - k.a)));
  const v = (typeof KOPRU_RESIM !== "undefined" && typeof yolculukKopruTabloAnahtari === "function")
    ? (KOPRU_RESIM[yolculukKopruTabloAnahtari()] || KOPRU_RESIM["kopru-acik"]) : null;
  return (v ? v[3] : 0) * Math.sin(Math.PI * t);
}

// KPR1: köprü resminin yan kuleleri (yürünebilir şeridin dışı) oyuncuya kapalı
function kopruYanEngel(x, y, r) {
  if (typeof yolculukKopruKutu !== "function" || typeof yolculukKopruTabloAnahtari !== "function") return false;
  for (const k of koprulerHazir()) {
    if (!k.su || !k.su.gecit) continue;
    const K = kopruKapiMi(k) ? window.UlkeHarita.kapiKutu(k) : yolculukKopruKutu(yolculukKopruTabloAnahtari(), (k.a + k.b) / 2, k.c);
    if (x >= K.x + 6 && x <= K.x + K.w - 6 && y >= K.y + 0.10 * K.h - 30 && y <= K.y + K.h - 30 &&
      Math.abs(y - k.c) > yolculukKopruYurumeYari(r)) return true;
  }
  return false;
}

// Oyuncunun yürüyüşü için su: köprünün şeridinde engel değil
function kopruluSuCarpar(x, y, r) { return collidesWaters(x, y, r) && !koprudeMi(x, y, r); }
function kopruluSuMesafesi(x, y, r) { return koprudeMi(x, y) ? Infinity : engelMesafesi(game.waters, x, y, r); }

// ---------- KPR2: köprü ağızlarında huni yönlendirmesi (yalnız yazılım; görüntü değişmez) ----------
// Kullanıcı: "Köprü giriş çıkışları huni gibi olsun. Girerken istemsizce köprünün içine doğru yönlenilsin. Köşede takılınıp
// kalınıyor." Her köprü ağzının önünde, eksende dışa uzanan, köprü genişliğinden başlayıp oran kat açılan bir bölge vardır.
// Oyuncu (ve bot) bu bölgedeyken köprüye doğru yürüyorsa yürüyüş yönü ağzın orta çizgisine doğru bükülür; büküm ağza yaklaştıkça
// artar. Büküm konumdan hesaplanan durağan bir yön eşlemesidir (dt'den bağımsız, sıçramasız); adımın uzunluğu korunur.
// Köprüden çıkarken aynı mantık son KOPRU_HUNI.cikis px'te çalışır. Yan geçen ya da uzaklaşana hiçbir etki yoktur.
const KOPRU_HUNI = {
  uzun: 120,    // huninin dış uzunluğu (px)
  oran: 2.5,    // dış genişlik / ağız genişliği
  cikis: 48,    // çıkış ağzından geriye doğru bölge (px)
  iceri: 40,    // giriş bölgesinin ağızdan köprü içine en az uzanan payı (px); dağınık kıyıda kopruIceriPayi derine uzatır
  agirlik: 0.97, // ağızdaki en çok büküm oranı (1 = tam hedef yönü)
  cosAlt: 0.2,  // köprüye doğru bileşen (cos) bunun altında etki yok
  cosUst: 0.5,  // bunun üstünde tam etki; arası yumuşak geçiş
  hedefIc: 40,  // yönelinen nokta: ağızdan köprünün içine bu kadar (px)
  sicrama: 14,  // köşe kurtarmada en çok yanal kaydırma (px)
  kurtar: 0.25, // adımın bundan azı ilerlediyse köşe kurtarma
  kiyiTara: 120, // dağınık kıyı (LAV3a): ağızdan köprü içine en çok bu kadar kara aranır (px)
};

function kopruKapaliMi(k) { return k.sira != null && !!game.kopruAcik && !game.kopruAcik[k.sira]; }

function kopruYumusak(u) { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); }

// Dağınık kıyı (LAV3a): suyun kenarı girintili olduğundan köprünün iki yanındaki kara, ağızdan 20-80 px içeri girebilir.
// Ağzın içinde, şeridin yanında (|e| serbest..huni ağzı) son kara noktasının derinliği (px, >= 0). Köprü başına bir kez ölçülür.
function kopruKiyiDerinligi(k, g) {
  const ad = g.dis < 0 ? "_kiyiA" : "_kiyiB";
  if (k[ad] && k[ad].su === game.waters && k[ad].sm === g.sm) return k[ad].d;
  let enDerin = 0;
  if (typeof collidesWaters === "function") {
    const hm = Math.max(g.h * 2.5, KOPRU.kalin / 2);
    for (let d = 4; d <= KOPRU_HUNI.kiyiTara; d += 4) {
      const s = g.sm - g.dis * d;
      for (let e = g.h + 2; e <= hm; e += 4) {
        const kara = (x, y) => !collidesWaters(x, y, 1);
        const p1 = k.yatay ? kara(s, k.c + e) : kara(k.c + e, s);
        const p2 = k.yatay ? kara(s, k.c - e) : kara(k.c - e, s);
        if (p1 || p2) { enDerin = d; break; }
      }
    }
  }
  k[ad] = { su: game.waters, sm: g.sm, d: enDerin };
  return enDerin;
}
// Giriş bölgesinin ağızdan köprü içine uzanan payı: en az KOPRU_HUNI.iceri, kıyı daha derindeyse oraya kadar (+ oyuncu yarıçapı payı)
function kopruIceriPayi(k, g, r) { return Math.max(KOPRU_HUNI.iceri, kopruKiyiDerinligi(k, g) + (r || 0) * 0.5 + 6); }

// k köprüsünün iki ağzı: sm = ağzın eksen koordinatı (dar uç), dis = dışa yön (-1 ya da +1), h = yürünebilir yarı genişlik
function kopruAgizlari(k, r) {
  const gecit = k.su && k.su.gecit && typeof yolculukKopruYurumeYari === "function";
  const h0 = gecit ? yolculukKopruYurumeYari(r) : KOPRU.serbest;
  let sa = k.a, sb = k.b;
  if (gecit && typeof yolculukKopruKutu === "function" && typeof yolculukKopruTabloAnahtari === "function") {
    // Yan kuleler resmin dışına kadar uzanır: ağız kulelerin dış kenarıdır
    const K = kopruKapiMi(k) ? window.UlkeHarita.kapiKutu(k) : yolculukKopruKutu(yolculukKopruTabloAnahtari(), (k.a + k.b) / 2, k.c);
    sa = Math.min(sa, K.x + 6); sb = Math.max(sb, K.x + K.w - 6);
  }
  return [{ sm: sa, dis: -1, h: h0 }, { sm: sb, dis: 1, h: h0 }];
}

// ARC9: yatay geçit köprüsünde hunin hedeflediği orta çizgi o.kopruOfs px güneye kayar (yerdeki araç güvertenin
// görünen ortasına yönelir); yaya oyuncu ve botlarda 0
function kopruOrtaCizgi(k, o) { return k.c + (k.yatay && k.su && k.su.gecit && o && o.kopruOfs ? o.kopruOfs : 0); }

// (dx, dy) adımını köprü ağızlarına göre büker. [dx, dy, etki] döner; etki 0..1 (bükümün en büyük ağırlığı)
function kopruHuniYonu(o, dx, dy) {
  const boy = Math.hypot(dx, dy);
  if (!(boy > 1e-9) || !o || o.dead) return [dx, dy, 0];
  const H = KOPRU_HUNI;
  let en = 0;
  for (const k of koprulerHazir()) {
    if (kopruKapaliMi(k)) continue;
    const ax = k.yatay ? 1 : 0, ay = k.yatay ? 0 : 1;
    for (const g of kopruAgizlari(k, o.r)) {
      const kc = kopruOrtaCizgi(k, o), s = k.yatay ? o.x : o.y, e = (k.yatay ? o.y : o.x) - kc;
      const d = (s - g.sm) * g.dis; // > 0: ağzın dışında (kara), < 0: köprü tarafında
      const dis = (dx * ax + dy * ay) / boy * g.dis; // adımın dışa bileşeni (cos)
      let w, hedefYon;
      const hm = Math.max(g.h * 2.5, KOPRU.kalin / 2);
      const iceri = kopruIceriPayi(k, g, o.r);
      const yanCep = d < 0 && Math.abs(e) > g.h; // ağzın içinde, şeridin yanındaki kara cebi (dağınık kıyı)
      if (d >= -iceri && d <= H.uzun && dis < 0) { // giriş: köprüye doğru yürüyor (suyun kıyısına kadar içeride de)
        const cos = -dis;
        const hw = hm * (1 + (H.oran - 1) * Math.max(0, d) / H.uzun);
        const oran = Math.abs(e) / hw;
        w = H.agirlik * kopruYumusak((cos - H.cosAlt) / (H.cosUst - H.cosAlt)) * (1 - kopruYumusak((oran - 1) / 0.35)) * (1 - 0.35 * Math.max(0, d) / H.uzun);
        hedefYon = -g.dis;
      } else if (d < 0 && d >= -H.cikis && !yanCep) { // çıkış: köprüden ağza doğru yürüyor
        const cos = dis;
        const oran = Math.abs(e) / hm;
        w = H.agirlik * kopruYumusak((cos - H.cosAlt) / (H.cosUst - H.cosAlt)) * (1 - kopruYumusak((oran - 0.9) / 0.3)) * (1 + d / H.cikis);
        hedefYon = g.dis;
      } else continue;
      if (!(w > 1e-4)) continue;
      // Hedef: orta çizgide, ağızdan hedefYon yönünde hedefIc ileride
      // Yan cepte hedef aynı eksen konumunda orta çizgi: yanlamasına şeride (önündeki nokta kıyıya bindirir)
      const hs = yanCep && hedefYon === -g.dis ? s
        : g.sm + hedefYon * (hedefYon === -g.dis ? Math.max(H.hedefIc, 40 - d) : H.hedefIc); // giriş: oyuncunun hep önünde
      const tx = k.yatay ? hs : kc, ty = k.yatay ? kc : hs;
      const a0 = Math.atan2(dy, dx);
      let fark = Math.atan2(ty - o.y, tx - o.x) - a0;
      while (fark > Math.PI) fark -= 2 * Math.PI;
      while (fark < -Math.PI) fark += 2 * Math.PI;
      const a1 = a0 + fark * w;
      dx = Math.cos(a1) * boy; dy = Math.sin(a1) * boy;
      if (w > en) en = w;
    }
  }
  return [dx, dy, en];
}

// Oyuncu/bot adımı: huni + kayarak yürüme + köşe kurtarma. engel/mesafe: kayarakYuru'daki gibi. Yürüdüyse true.
// huni = false: köprü yönlendirmesi kapalı (su bağışık oyuncu)
function kopruAdimi(o, dx, dy, engel, mesafe, huni = true) {
  if (!huni) return kayarakYuru(o, dx, dy, engel, mesafe);
  const boy = Math.hypot(dx, dy), x0 = o.x, y0 = o.y;
  const [bx, by, etki] = kopruHuniYonu(o, dx, dy);
  let yurudu = kayarakYuru(o, bx, by, engel, mesafe);
  if (!(etki > 0) && !kopruAgizYakin(o, dx, dy)) return yurudu;
  if (Math.hypot(o.x - x0, o.y - y0) >= boy * KOPRU_HUNI.kurtar) return yurudu;
  // Köşe kurtarma: adım neredeyse hiç ilerlemedi ve köprüye bastırıyor: ağzın orta çizgisine doğru kaydır (engel denetimli)
  const hedef = kopruAgizHedefi(o, dx, dy);
  if (!hedef) return yurudu;
  const hx = hedef.x - o.x, hy = hedef.y - o.y, hl = Math.hypot(hx, hy);
  if (!(hl > 1e-6)) return yurudu;
  // Adaylar: ağız noktasına doğru, orta çizgiye saf yanal, yanal + biraz ileri; engel denetimi her adayda (suya/kuleye girilmez)
  const adaylar = [[hx / hl, hy / hl], [hedef.ux, hedef.uy], [hedef.ux * 0.8 + (hx / hl) * 0.6, hedef.uy * 0.8 + (hy / hl) * 0.6]];
  for (const [vx, vy] of adaylar) {
    const vl = Math.hypot(vx, vy);
    if (!(vl > 1e-6)) continue;
    for (const m of [1, 0.5]) {
      const nx = o.x + (vx / vl) * boy * m, ny = o.y + (vy / vl) * boy * m;
      if (!engel(nx, ny, o.r)) { o.x = nx; o.y = ny; return true; }
    }
  }
  // Son çare: suyla şerit arasındaki ölü bölge (merkez şeridin hemen dışı; daire suya değiyor, şeride girmek de suya batıyor):
  // en çok KOPRU_HUNI.sicrama px yanal kaydırarak merkezi şeridin içine al (hedef engel denetimli; su üstüne itme yok)
  const fark = Math.abs(hedef.e) - (hedef.h - 2);
  if (fark > 0 && fark <= KOPRU_HUNI.sicrama) {
    const nx = o.x + hedef.ux * fark, ny = o.y + hedef.uy * fark;
    if (!engel(nx, ny, o.r)) { o.x = nx; o.y = ny; return true; }
  }
  return yurudu;
}

// Adım köprü ağzına doğru bastırıyorsa (huni bölgesinde, cos > cosAlt) o ağzın hedef noktası; yoksa null
function kopruAgizHedefi(o, dx, dy) {
  const boy = Math.hypot(dx, dy), H = KOPRU_HUNI;
  if (!(boy > 1e-9)) return null;
  for (const k of koprulerHazir()) {
    if (kopruKapaliMi(k)) continue;
    const ax = k.yatay ? 1 : 0, ay = k.yatay ? 0 : 1;
    for (const g of kopruAgizlari(k, o.r)) {
      const kc = kopruOrtaCizgi(k, o), s = k.yatay ? o.x : o.y, e = (k.yatay ? o.y : o.x) - kc;
      const d = (s - g.sm) * g.dis;
      const cos = -(dx * ax + dy * ay) / boy * g.dis;
      if (d < -kopruIceriPayi(k, g, o.r) || d > H.uzun * 0.8 || cos <= H.cosAlt) continue;
      if (Math.abs(e) > Math.max(g.h, KOPRU.kalin / 2) * (1 + (H.oran - 1) * Math.max(0, d) / H.uzun) + 12) continue;
      // ağız ağzında merkez çizgiye doğru; ağza henüz varmadıysa ağız noktasına, varmışsa köprü içine
      const hs = d < 0 && Math.abs(e) > g.h ? s : g.sm - g.dis * (d > 6 ? 6 : H.hedefIc); // yan cepte: yanlamasına
      const yu = e > 0 ? -1 : 1; // orta çizgiye doğru yanal birim
      return k.yatay ? { x: hs, y: kc, ux: 0, uy: yu, e, h: g.h } : { x: kc, y: hs, ux: yu, uy: 0, e, h: g.h };
    }
  }
  return null;
}
function kopruAgizYakin(o, dx, dy) { return !!kopruAgizHedefi(o, dx, dy); }

function kopruUclari(k) {
  return k.yatay ? [{ x: k.a, y: k.c }, { x: k.b, y: k.c }] : [{ x: k.c, y: k.a }, { x: k.c, y: k.b }];
}

function suyaDus(k) {
  const p = game.player;
  game._kopruDurma = 0;
  game._kopruUyardi = false;
  showFloat(t("💦 Suya düştün!"), p.x, p.y - 30);
  if (typeof audio.kopru === "function") audio.kopru();
  else audio.noise(0.35, 0.14 * (audio._v ? audio._v("sfx") : 1));
  navigator.vibrate?.(60);
  // Timsah köprünün bir yanından, oyuncuya dönük
  const yan = Math.random() < 0.5 ? -1 : 1;
  let ox = k.yatay ? 0 : yan * KOPRU.timsahUzak, oy = k.yatay ? yan * KOPRU.timsahUzak : 0;
  if (enYakinSu(p.x + ox, p.y + oy).d > -6) { ox = -ox; oy = -oy; }
  if (game._timsahSular !== game.waters || !game.timsahlar) timsahSifirla();
  const tx = p.x + ox, ty = p.y + oy;
  game.timsahlar.push({ id: typeof _timsahNo === "number" ? ++_timsahNo : 0, tur: "saldiri", x: tx, y: ty, a: Math.atan2(p.y - ty, p.x - tx), t: 0, isirdi: false }); // DNT-C-8: kimliksiz timsahın imzası "" çıkıp çevrimiçine yazılmıyordu
  if (!p.waterImmune) p.dusus = { t: 0, k };
}

// update() oyuncu yürüdükten sonra çağırır; yurudu = bu karede yer değiştirdi mi
function kopruGuncelle(dt, yurudu) {
  koprulerHazir();
  const p = game.player;
  if (!p) return;
  if (p.dusus) {
    p.dusus.t += dt;
    if (p.dusus.t >= KOPRU.dususSure) {
      const uclar = kopruUclari(p.dusus.k);
      const u = Math.hypot(uclar[0].x - p.x, uclar[0].y - p.y) <= Math.hypot(uclar[1].x - p.x, uclar[1].y - p.y) ? uclar[0] : uclar[1];
      p.x = u.x; p.y = u.y;
      p.dusus = null;
      p.invuln = Math.max(p.invuln || 0, 0.6);
    }
    return;
  }
  if (game._aracIci) { game._kopruDurma = 0; game._kopruUyardi = false; return; } // KPR3: tankın içindeki oyuncu köprüde sallanmaz/düşmez (tank ağır; sürerken ya da dururken)
  const k = !p.dead && koprudeki(p.x, p.y);
  if (!k || kopruKapiMi(k) || enYakinSu(p.x, p.y).d >= 0) { game._kopruDurma = 0; game._kopruUyardi = false; return; }
  game._kopruDurma = yurudu ? Math.max(0, game._kopruDurma - dt * 2) : game._kopruDurma + dt;
  if (game._kopruDurma >= KOPRU.uyari && !game._kopruUyardi) {
    game._kopruUyardi = true;
    showFloat(t("🌉 Köprü sallanıyor!"), p.x, p.y - 30);
  }
  if (game._kopruDurma < KOPRU.uyari / 2) game._kopruUyardi = false;
  if (game._kopruDurma >= KOPRU.dusme) suyaDus(k);
}

// Suya düşen oyuncu ne kadar batık çizilir (px)
function kopruBatma() {
  const d = game.player && !game.player.dead && game.player.dusus;
  if (!d) return 0;
  const u = d.t / KOPRU.dususSure;
  return 22 * Math.min(1, u * 6, (1 - u) * 4 + 0.4);
}

// ---------- çizim ----------
// render() sulardan sonra, timsahlardan önce çağırır
function koprulerCiz(ctx) {
  const zaman = performance.now() / 1000, p = game.player;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 1e9, H = game.H || 1e9;
  for (const k of koprulerHazir()) {
    const [x0, y0] = k.yatay ? [k.a, k.c] : [k.c, k.a], [x1, y1] = k.yatay ? [k.b, k.c] : [k.c, k.b], pay = (k.su && k.su.gecit) ? 170 : KOPRU.kalin;
    if (x1 + pay < cam.x || x0 - pay > cam.x + W || y1 + pay < cam.y || y0 - pay > cam.y + H) continue; // ekran dışı
    const boy = k.b - k.a, yari = KOPRU.kalin / 2;
    // Yolculuk geçidi köprüleri: açık köprü resmi varsa kod tahtaları yerine resim çizilir.
    // Göl köprüleri (su.gecit yok) değişmez; kapalı geçit köprüsünü yolculukCiz çizer.
    if (k.gecici) continue; // OLY3: kunduzun geçici köprüsünü ulke-olay-turleri.js çizer
    if (kopruKapiMi(k) && (kopruKapaliMi(k) || window.UlkeHarita.kapiCiz(ctx, k.sira, 1))) continue; // DAG1
    if (k.su && k.su.gecit && typeof gorsel === "function") {
      const tk = typeof yolculukTemaParca === "function" ? yolculukTemaParca("kopru-acik") : null;
      const anahtar = tk || "kopru-acik";
      if (gorsel(anahtar)) {
        const gecitAcik = !(game.kopruAcik && k.sira != null && !game.kopruAcik[k.sira]);
        if (gecitAcik) {
          // KPR1: resim, karakterin ayak çizgisi güverteye basacak şekilde konur (tablo ölçüleri)
          if (typeof yolculukKopruKutu === "function") {
            const K = yolculukKopruKutu(anahtar, (x0 + x1) / 2, k.c);
            gorselKutuya(ctx, anahtar, K.x, K.y, K.w, K.h);
          } else {
            // FIX2: resim yüksekliği güverte bandına göre (bridgeW); güverte yürünebilir şeritle hizalanır
            const boyResim = (typeof YOLCULUK_AYAR !== "undefined" && YOLCULUK_AYAR.bridgeW) ? YOLCULUK_AYAR.bridgeW : yari * 2;
            const orta = (y0 + y1) / 2;
            gorselKutuya(ctx, anahtar, Math.min(x0, x1) - yari, orta - boyResim / 2, Math.abs(x1 - x0) + yari * 2, boyResim);
          }
        }
        continue;
      }
    }
    const ustunde = p && !p.dead && koprudeki(p.x, p.y) === k;
    const genlik = 1.5 + (ustunde ? 1.5 + (game._kopruDurma || 0) * 3 : 0);
    const kay = (s) => genlik * Math.sin(zaman * 3.2 + s * 0.03) * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - k.a) / boy)));
    const P = (s, q) => (k.yatay ? [s, k.c + q + kay(s)] : [k.c + q + kay(s), s]);
    // GOR4: göl köprüsü için ChatGPT tahta köprü (gol-kopru-tahta): tek parça, döşenmez; iki ucunda direkleri var.
    // Yalnız uzunluğu boyunca uzar (ışın gibi), eni sabit; dikey köprüde bir kez 90° döner. Yoksa kod tahtaları.
    const imK = (typeof gorsel === "function" && !(k.su && k.su.gecit)) ? gorsel("gol-kopru-tahta") : null;
    if (imK) {
      const uz = boy + 13, en = KOPRU.kalin + 13, mid = (k.a + k.b) / 2;
      ctx.save();
      ctx.translate(k.yatay ? mid : k.c + kay(mid), k.yatay ? k.c + kay(mid) : mid);
      if (!k.yatay) ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "rgba(0,0,0,0.18)"; // suya düşen gölge
      ctx.fillRect(-uz / 2 + 4, -en / 2 + 9, uz - 4, en - 6);
      ctx.drawImage(imK, -uz / 2, -en / 2, uz, en);
      ctx.restore();
      continue;
    }
    ctx.save();
    // Suya düşen gölge
    ctx.strokeStyle = "rgba(0,0,0,0.22)"; ctx.lineWidth = KOPRU.kalin - 6; ctx.lineCap = "butt";
    ctx.beginPath();
    for (let s = k.a; s <= k.b; s += 8) { const [x, y] = P(s, 7); s === k.a ? ctx.moveTo(x + 4, y) : ctx.lineTo(x + 4, y); }
    ctx.stroke();
    // Tahtalar
    let i = 0;
    for (let s = k.a + 7; s <= k.b - 5; s += 13, i++) {
      const [x, y] = P(s, 0);
      ctx.save();
      ctx.translate(x, y);
      if (!k.yatay) ctx.rotate(Math.PI / 2);
      ctx.rotate(Math.sin(i * 1.7) * 0.05 + kay(s) * 0.01);
      ctx.fillStyle = i % 2 ? "#a16207" : "#92400e";
      ctx.strokeStyle = "#451a03"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.rect(-4.5, -yari + 4, 9, KOPRU.kalin - 8); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // İpler ve bağlar
    for (const q of [-yari + 2, yari - 2]) {
      ctx.strokeStyle = "#e7c99a"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath();
      for (let s = k.a; s <= k.b + 0.1; s += 6) { const [x, y] = P(Math.min(s, k.b), q); s === k.a ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.strokeStyle = "#a8875a"; ctx.lineWidth = 1.5;
      for (let s = k.a + 13; s < k.b - 6; s += 26) {
        const [x1, y1] = P(s, q), [x2, y2] = P(s, q * 0.8);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
    // Uçlarda direkler
    for (const s of [k.a, k.b]) for (const q of [-yari, yari]) {
      const [x, y] = k.yatay ? [s, k.c + q] : [k.c + q, s];
      ctx.fillStyle = "#78350f"; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#b45309"; ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// Suya düşen oyuncunun çevresinde halkalar (oyuncudan sonra çizilir)
function dususCiz(ctx) {
  const p = game.player;
  if (!p || !p.dusus) return;
  const z = p.dusus.t;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const u = (z * 1.4 + i / 3) % 1;
    const r = 20 + u * 26;
    ctx.globalAlpha = 0.6 * (1 - u);
    // ChatGPT su halkası (su-halka): ~50 px, genişleyip söner; yoksa bugünkü çizgi
    if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, "su-halka", p.x - r, p.y + 8 - r * 0.45, r * 2, r * 0.9))) {
      ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - u)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
