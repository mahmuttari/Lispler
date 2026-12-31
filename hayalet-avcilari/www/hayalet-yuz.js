// Hayalet Avcıları: hayaletlerin canlılığı (YUZ1). Kullanıcı (2 Aralık 2026): "Hayaletlerin yüzleri böyle donuk olmasın, daha hareketli olsun."
// Yalnız GÖRÜNTÜ: konum, can, çarpışma, kural ve ağ aynen kalır; hayalet nesnesine yalnız "__yz" görsel alanı eklenir (eşitlenmez, ağ alanı yok).
// İki katman: (A) kodla canlılık: yöne dönme (120 ms'de x ölçeği 1 → 0 → -1, histerezisli), ez-uzat, eğilme, vurulma tepkisi (sekme, sarsılma,
// sersemleme), atıcıda ateşten 0,3 sn önce şişme ve ateşte geri tepme, ara sıra sallanma, etek altında 3 sis parçacığı (kayıtsız, zamandan türer).
// (B) yüz ifadesi karesi: göz kırpma (2,5-6 sn'de bir 120 ms, kimlikten tohumlu) ve acı (vurulunca 250 ms); resimleri gorsel.js hayaletResmiCiz seçer
// (mevcut resmin YERİNE geçer: ek drawImage yok). Elit, boss, totem ve solan iz (ghostFade) kapsam dışıdır. Rastgelelik yalnız kimlikten türeyen belirlenimli tohumla.
const YUZ = {
  donSn: 0.12,            // dönme (aynalama) süresi: ölçek 1 → -1
  donEsik: 22,            // px/sn: bu hızın üstünde (ters yönde) dönülür; ara bölge yönü korur (histerezis)
  donAra: 0.3,            // sn: iki dönme arası en az süre (titreşmesin)
  egimEn: 7 * Math.PI / 180, // en çok eğilme (4-8°)
  olcekAlt: 0.88, olcekUst: 1.14, // ez-uzat toplam sınırı
  kirpAra: [2.5, 6], kirpSn: 0.12,
  acisn: 0.25,            // acı yüzü süresi
  sallaAra: [2, 5], sallaSn: 0.55,
  atisOnSn: 0.3, geriTepSn: 0.16,
  sersemSn: 0.6,
  gulAra: [7, 15], gulSn: 0.75,  // GUL1: kıkırdama aralığı ve süresi (sn; kimlikten tohumlu)
  dilAra: [9, 18], dilSn: 0.85,  // GUL1: dil çıkarma (yalnız oyuncu 320 px'ten yakınken)
  gulSesAra: 4,                  // GUL1: iki kıkırdama sesi arası en az (sn, bütün hayaletler; sık çalıp bıktırmasın)
  gulSesMenzil: 460,             // GUL1: oyuncuya bu kadar yakın hayalet kıkırdayınca ses
  coksa: 40,              // bu kadar hayalet varken sade kip: ez-uzat, sallanma ve parçacık yok
  parcacik: 0,            // bu karede çizilen sis parçacığı sayısı (sınama için; her çizimde artar, yuzSayacSifirla ile sıfırlanır)
};
let _yzSayac = 0;
function yuzSayacSifirla() { YUZ.parcacik = 0; }

// Kimlikten (id ya da ilk görülme sırası) 32 bit tohum; mulberry32 (belirlenimli, kriptografik değil: yalnız görsel ritim)
function yuzTohum(g) {
  if (g.__yz && g.__yz.tohum !== undefined) return g.__yz.tohum;
  let h = 2166136261 >>> 0;
  const id = g.id !== undefined && g.id !== null ? String(g.id) : "g" + (++_yzSayac);
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function yuzRast(t) { // t: tohum (değişir); 0-1
  t = (t + 0x6D2B79F5) >>> 0;
  let x = Math.imul(t ^ (t >>> 15), 1 | t);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return { t, v: ((x ^ (x >>> 14)) >>> 0) / 4294967296 };
}
// Zamanlayıcı: ardışık [aralık a-b] sonra süre d; durum {n: sıradaki tohum, bas: şimdiki olay başlangıcı (sn)}; ilerler, çağıran t'yi artarak verir
function yuzZamanla(z, t, aralik, sure) {
  if (z.bas === undefined) { const r = yuzRast(z.n); z.n = r.t; z.bas = r.v * (aralik[1] - aralik[0]) + aralik[0]; }
  let say = 0;
  while (t >= z.bas + sure && say++ < 64) { const r = yuzRast(z.n); z.n = r.t; z.bas += aralik[0] + r.v * (aralik[1] - aralik[0]); }
  return t >= z.bas && t < z.bas + sure ? (t - z.bas) / sure : -1; // -1: olay yok, 0-1: olayın içindeki ilerleme
}
// SAF: tohum ve süreden (ilk görülmeden bu yana sn) göz kırpma anı mı (sınama ve belirlenimlik için; kısa süreler için döngü)
function yuzKirpAni(tohum, t) {
  const z = { n: tohum >>> 0 };
  return yuzZamanla(z, t, YUZ.kirpAra, YUZ.kirpSn) >= 0;
}


// Hayalet kapsam içinde mi (sıradan, canlı hayalet)
function yuzKapsam(g) {
  return !!g && g.maxLife === undefined && g.type !== "ghostFade" && !g.isBoss && !g.elit && !g.totem;
}
const _yzEs = (v) => v < 0 ? -1 : 1;
// Durumu ilerletir (kare başına bir kez; aynı karede ikinci çağrı önbelleği kullanır) ve çıktıyı _yzCikti'ye yazar
function yuzDurum(g, now, an) {
  let st = g.__yz;
  if (!st) {
    const tohum = yuzTohum(g);
    st = g.__yz = { tohum, t0: now, pt: -1, px: g.x, py: g.y, vx: 0, vy: 0, hiz: 0, ivme: 0, yon: 1, f: 1, sonDon: -1e9, egim: 0, imp: 0,
      hp: g.hp, hit: -1e9, hitYon: 1, sersem: -1e9, ns: g.nextShot, atis: -1e9, atisYon: 1,
      kirp: { n: tohum ^ 0xA5A5A5A5 }, gul: { n: tohum ^ 0x3C3C3C3C }, dil: { n: tohum ^ 0xC3C3C3C3 }, gulOlay: -1, salla: { n: tohum ^ 0x5A5A5A5A }, faz: yuzRast(tohum ^ 0x1234567).v * Math.PI * 2, sallaYon: 1 };
  }
  const o = st.o || (st.o = { dx: 0, dy: 0, sx: 1, sy: 1, aci: 0, fx: 1, yuz: null, par: 0, yon: 1 }); // hayalet başına tek çıktı nesnesi (kare başına nesne yok)
  const az = typeof aeAzHareket === "function" ? aeAzHareket() : (typeof animAzHareket === "function" && animAzHareket());
  const kalab = typeof game === "object" && game && Array.isArray(game.ghosts) && game.ghosts.length >= YUZ.coksa;
  const oyuncu = typeof game === "object" && game && game.player && typeof game.player.x === "number" ? game.player : null;
  if (st.pt === now) return o; // aynı karede ikinci çizim (parlama kopyası vb.): çıktı değişmedi
  const dt = st.pt < 0 ? 0 : (now - st.pt) / 1000;
  const sn = (now - st.t0) / 1000;
  // ---- hız (çizilen konumlardan; çevrimiçinde uzak hayaletlerde de çalışır), ışınlanma ve uzun aradan sonra sıfırlama ----
  if (dt > 0 && dt <= 0.25) {
    const dx = g.x - st.px, dy = g.y - st.py;
    if (Math.abs(dx) < 90 && Math.abs(dy) < 90) {
      const k = Math.min(1, dt * 10), vx = dx / dt, vy = dy / dt;
      st.vx += (Math.max(-400, Math.min(400, vx)) - st.vx) * k;
      st.vy += (Math.max(-400, Math.min(400, vy)) - st.vy) * k;
    }
    const hiz = Math.hypot(st.vx, st.vy);
    st.ivme += (((hiz - st.hiz) / dt) - st.ivme) * Math.min(1, dt * 8);
    st.hiz = hiz;
  } else { st.vx = st.vy = st.hiz = st.ivme = 0; }
  st.px = g.x; st.py = g.y; st.pt = now;
  // ---- yön (histerezis: eşiğin altında yön korunur; en az donAra sn arayla) ----
  const bekled = now - st.sonDon > YUZ.donAra * 1000;
  if (bekled) {
    let y = st.yon;
    if (st.vx > YUZ.donEsik) y = 1; else if (st.vx < -YUZ.donEsik) y = -1;
    else if (Math.abs(st.vx) < 8 && oyuncu && Math.abs(oyuncu.x - g.x) > 40 && now - st.sonDon > YUZ.donAra * 2000) y = _yzEs(oyuncu.x - g.x); // duran hayalet oyuncuya bakar
    if (y !== st.yon) { st.yon = y; st.sonDon = now; st.imp = 1; }
  }
  if (az) { st.f = st.yon; } else { // dönme: x ölçeği yon'a doğru donSn'de 2 birim; sıfırdan geçerken ince çizgi (0,05) kalır
    const adim = dt * 2 / YUZ.donSn;
    st.f += Math.max(-adim, Math.min(adim, st.yon - st.f));
  }
  // ---- vurulma (can azaldıysa): sekme, sarsılma, sersemleme, acı yüzü ----
  if (typeof g.hp === "number") {
    if (g.hp < st.hp - 0.001 && now - st.hit > 120) {
      const dusen = (st.hp - g.hp) / Math.max(1, g.maxHp || 1);
      st.hit = now; st.hitYon = oyuncu ? _yzEs(g.x - oyuncu.x) : -st.yon;
      if (dusen >= 0.34 || (g.hp > 0 && g.hp / Math.max(1, g.maxHp || 1) <= 0.34)) st.sersem = now;
    }
    st.hp = g.hp;
  }
  // ---- atış (atıcı): sarj yok (istemcide nextShot bilinmez); ateş anı nextShot'ın ileri sıçramasından ----
  if (typeof g.nextShot === "number") {
    if (typeof st.ns === "number" && g.nextShot > st.ns + 200 && st.ns <= now + 80) { st.atis = now; st.atisYon = oyuncu ? _yzEs(g.x - oyuncu.x) : -st.yon; }
    st.ns = g.nextShot;
  }
  // ---- çıktı ----
  o.dx = o.dy = o.aci = 0; o.sx = o.sy = 1; o.par = 0; o.yuz = null; o.yon = st.yon;
  o.fx = Math.abs(st.f) < 0.05 ? (st.f < 0 ? -0.05 : 0.05) : st.f;
  const hitSn = (now - st.hit) / 1000;
  if (hitSn >= 0 && hitSn < YUZ.acisn) o.yuz = "aci"; // acı yüzü kırpmadan önceliklidir (az hareket kipinde de: yalnız resim değişir)
  else if (!(typeof g.frozenUntil === "number" && g.frozenUntil > now)) {
    // GUL1: sevimli kareler (kıkırdama, yakındayken dil çıkarma) kırpmadan önceliklidir; kıkırdamanın başında bir kez ses
    const gk = yuzZamanla(st.gul, sn, YUZ.gulAra, YUZ.gulSn);
    const yakin = oyuncu ? Math.hypot(oyuncu.x - g.x, oyuncu.y - g.y) : 1e9;
    if (gk >= 0) {
      o.yuz = "gul";
      if (st.gulOlay !== st.gul.bas) { st.gulOlay = st.gul.bas; if (yakin < YUZ.gulSesMenzil) yuzKikirdaSes(g); }
    } else if (yakin < 320 && yuzZamanla(st.dil, sn, YUZ.dilAra, YUZ.dilSn) >= 0) o.yuz = "dil";
    else if (yuzZamanla(st.kirp, sn, YUZ.kirpAra, YUZ.kirpSn) >= 0) o.yuz = "kirp";
  }
  if (az) return o;
  // eğilme: hız yönüne 7° (yumuşatılmış)
  st.egim += (Math.max(-1, Math.min(1, st.vx / 45)) * YUZ.egimEn - st.egim) * Math.min(1, dt * 8);
  o.aci = st.egim;
  if (!kalab) { // ez-uzat: hızlanırken hareket yönünde uzar, yavaşlarken ezilir; dönme anında kısa uzama; sınırlı
    const k = Math.max(-1, Math.min(1, st.ivme / 700));
    o.sx *= 1 + 0.07 * k; o.sy *= 1 - 0.07 * k;
    st.imp = Math.max(0, st.imp - dt * 6);
    o.sy *= 1 + 0.07 * st.imp; o.sx *= 1 - 0.05 * st.imp;
    const nef = Math.sin(sn * 2.2 + st.faz) * 0.02; // nefes nabzı: evre kimlikten
    o.sx *= 1 + nef; o.sy *= 1 - nef;
    // ara sıra sallanma (takla değil)
    const sk = yuzZamanla(st.salla, sn, YUZ.sallaAra, YUZ.sallaSn);
    if (sk >= 0) o.aci += Math.sin(sk * Math.PI * 4) * (1 - sk) * 0.14;
  }
  // vurulma: kısa geri sekme (itme yönünde) ve sarsılma; ağır darbede sersem küçük dönme
  if (hitSn >= 0 && hitSn < 0.2) {
    const k = hitSn / 0.2;
    o.dx += st.hitYon * 5 * (1 - k) + Math.sin(k * 40) * (1 - k) * 1.5;
  }
  const sersemSn = (now - st.sersem) / 1000;
  if (sersemSn >= 0 && sersemSn < YUZ.sersemSn) o.aci += Math.sin(sersemSn * 22) * 0.17 * Math.exp(-sersemSn * 4);
  // atıcı: ateşten 0,3 sn önce şişip gerilir (öngörü), ateşte geri tepme
  if (g.canShoot && typeof g.nextShot === "number") {
    const kalan = (g.nextShot - now) / 1000;
    if (kalan > 0 && kalan < YUZ.atisOnSn) { const k = 1 - kalan / YUZ.atisOnSn; o.sx *= 1 + 0.1 * k; o.sy *= 1 + 0.14 * k; }
  }
  const atisSn = (now - st.atis) / 1000;
  if (atisSn >= 0 && atisSn < YUZ.geriTepSn) {
    const k = atisSn / YUZ.geriTepSn, e = (1 - k) * (1 - k);
    o.dx += st.atisYon * 6 * e; o.sx *= 1 - 0.08 * e; o.sy *= 1 + 0.06 * e;
  }
  o.sx = Math.max(YUZ.olcekAlt, Math.min(YUZ.olcekUst, o.sx));
  o.sy = Math.max(YUZ.olcekAlt, Math.min(YUZ.olcekUst, o.sy));
  o.par = kalab ? 0 : 1;
  return o;
}

// drawGhost çağırır (ctx.save içinde; çağıran restore eder): dönüşümü uygular, an.yuz alanına ifadeyi yazar. Kapsam dışıysa false.
// Pivot hayaletin eteği (alt-orta): eğilme ve ez-uzat oradan; aynalama dikey eksende.
function yuzUygula(ctx, g, s, now, an, kasirga = false) {
  if (!yuzKapsam(g)) return false;
  const o = yuzDurum(g, now, an);
  if (an) { an.yuz = o.yuz; an.yuzVar = true; }
  const pv = 20 * s;
  const donusum = o.fx !== 1 || o.aci !== 0 || o.sx !== 1 || o.sy !== 1 || o.dx !== 0;
  if (donusum) {
    ctx.translate(o.dx, pv);
    if (o.aci && !kasirga) ctx.rotate(o.aci);
    ctx.scale(o.fx * o.sx, o.sy);
    ctx.translate(0, -pv);
  }
  return true;
}
// Etek altı sis parçacıkları: üç küçük, soluk daire; zamandan türer (nesne havuzu yok); hareketin tersine sürüklenir. Gövdeden ÖNCE çağrılır.
function yuzParcacikCiz(ctx, g, s, now) {
  const st = g.__yz;
  if (!st || !st.o || !st.o.par || (typeof aeAzHareket === "function" && aeAzHareket())) return 0;
  const sn = now / 1000, kay = Math.max(-1, Math.min(1, st.vx / 120));
  const a0 = ctx.globalAlpha;
  ctx.save();
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 3; i++) {
    const p = (sn * 0.7 + i / 3 + st.faz * 0.1) % 1;
    const a = 0.22 * Math.sin(Math.PI * p);
    if (a < 0.01) continue;
    ctx.globalAlpha = a0 * a;
    ctx.beginPath();
    ctx.arc((i - 1) * 9 * s - kay * p * 14 * s, (20 + p * 9) * s, (2.4 - p * 0.8) * s, 0, Math.PI * 2);
    ctx.fill();
    YUZ.parcacik++;
  }
  ctx.restore();
  return 3;
}

// GUL1: komik kıkırdama sesi ("hi-hi-hi"): ses dosyası yok, WebAudio ile üretilir (kredisiz). Testere dişi kaynak + iki bant geçiren süzgeç
// ("i" ünlüsü biçimleyicileri) + her hecenin başında kısa nefes gürültüsü. Perde hayalet türünden (mini daha ince) ve kimlikten; hece sayısı
// 3-6, perde her hecede biraz iner (gülmenin doğal düşüşü). Bütün hayaletler için en çok YUZ.gulSesAra sn'de bir; ses kapalıysa çalmaz; belirlenimli (tohumlu).
let _yzGulSon = -1e9, _yzGulSay = 0, _yzGurultu = null;
function yuzKikirdaSes(g, zorla) {
  if (typeof audio === "undefined" || !audio || !audio.enabled || !audio.ctx) return false;
  const simdi = performance.now();
  if (!zorla && simdi - _yzGulSon < YUZ.gulSesAra * 1000) return false;
  _yzGulSon = simdi;
  const ctx = audio.ctx;
  const r1 = yuzRast(((g && g.__yz ? g.__yz.tohum : 7) ^ (++_yzGulSay * 0x9E3779B1)) >>> 0), r2 = yuzRast(r1.t), r3 = yuzRast(r2.t);
  const mini = g && (g.size || 0) < 24;
  const f0 = (mini ? 820 : g && g.canShoot ? 520 : 640) * (0.9 + r1.v * 0.2);
  const hece = 3 + Math.floor(r2.v * 4), uzun = 0.075 + r3.v * 0.02, ara = 0.05;
  let v = 0.2 * (typeof audio._v === "function" ? audio._v("ghost") : 1);
  const oy = typeof game === "object" && game && game.player;
  if (g && oy) v *= Math.max(0.25, 1 - Math.hypot(oy.x - g.x, oy.y - g.y) / (YUZ.gulSesMenzil * 1.3));
  if (!_yzGurultu) { // kısa beyaz gürültü tamponu (belirlenimli üreteç)
    _yzGurultu = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
    const d = _yzGurultu.getChannelData(0); let s = 12345;
    for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
  }
  const cikis = ctx.createGain(); cikis.gain.value = v; cikis.connect(ctx.destination);
  const t0 = ctx.currentTime + 0.01;
  for (let k = 0; k < hece; k++) {
    const b = t0 + k * (uzun + ara), f = f0 * (1 - k * 0.045);
    const o = ctx.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(f * 1.08, b); o.frequency.exponentialRampToValueAtTime(f * 0.92, b + uzun);
    const b1 = ctx.createBiquadFilter(); b1.type = "bandpass"; b1.frequency.value = 340; b1.Q.value = 4;
    const b2 = ctx.createBiquadFilter(); b2.type = "bandpass"; b2.frequency.value = mini ? 2900 : 2400; b2.Q.value = 6;
    const z = ctx.createGain();
    z.gain.setValueAtTime(0.0001, b); z.gain.exponentialRampToValueAtTime(1, b + 0.012); z.gain.exponentialRampToValueAtTime(0.0001, b + uzun);
    o.connect(b1); o.connect(b2); b1.connect(z); b2.connect(z); z.connect(cikis);
    o.start(b); o.stop(b + uzun + 0.02);
    const n = ctx.createBufferSource(); n.buffer = _yzGurultu;
    const nf = ctx.createBiquadFilter(); nf.type = "highpass"; nf.frequency.value = 2500;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.35, b); ng.gain.exponentialRampToValueAtTime(0.0001, b + 0.03);
    n.connect(nf); nf.connect(ng); ng.connect(cikis); n.start(b); n.stop(b + 0.04);
  }
  return true;
}
