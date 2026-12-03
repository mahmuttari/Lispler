// Hayalet Avcıları ARC1: tank (araç). Bazı bölümlerde (~4'te 1) oyuncunun yakınında bir tank durur; oyuncu biner, sürer, topla savaşır.
// Dayanım bitince tank görkemli biçimde infilak eder (içindeyse bir kalp eksilir). Yalnız tek kişilik/botlu (çevrimdışı) oyunda çıkar:
// çevrimiçi eşitleme (host/istemci olayları) tank için genişletilmedi; böylece eski istemcilerle olay uyumu korunur.
//
// Kancalar (game.js): update() → aracGuncelle; oyuncu hareketi sıfırlama (game._aracIci); damagePlayer() → aracHasarYut; bölüm kurulumu
// → aracKur; render() → aracZeminCiz (yer katmanı: palet izi, yanık leke, şok halkası), aracCiz (gövde), aracUstCiz (duman, ateş, enkaz, HUD çubuğu).
// 3D çizim arac-3d.js (Blender modeli www/model/arac-tank.glb); WebGL/GLB yoksa kodla çizilen 2D yedek.
// Rastgelelik yalnız tohumdan (aracHash / aracRng); Math.random yok.

const ARAC = {
  OLASILIK: 25,          // yüzde: bölüm başına tank çıkma olasılığı (tohumlu)
  ILK_BOLUM: 2,          // ilk bölümde tank çıkmaz
  R: 30,                 // çarpışma yarıçapı (px)
  OLCEK: 1.3,            // model birimi → px (tank ~83 px uzunluk)
  HP: 100,               // dayanım (oyuncunun ~4,5 katı: oyuncu vuruşunun 22 birim aldığı tank 4,5 vuruş taşır)
  YANMA_SURE: 10,        // sn: ateş eşiğinin altına inen (yanan) tankın kalan dayanımının kendiliğinden tükenme süresi (eşik → 0); eşiğin üstünde dayanım yalnız isabetle düşer
  VURUS: 22,             // bir hayalet vuruşunun tanka verdiği hasar
  VURUS_BEKLEME: 0.45,   // sn: art arda gelen vuruşlar tek sayılır
  DUMAN_ESIK: 0.30,      // altında duman
  ATES_ESIK: 0.15,       // altında ateş, uyarı ve alarm
  BIN_MESAFE: 74,        // binmek için oyuncunun tanka uzaklığı (merkezden)
  HIZ: 112,              // px/sn en yüksek hız (oyuncunun ~%60'ı)
  IVME: 3.2,             // hızlanma/frenleme katsayısı (ağır)
  DONUS: 2.3,            // rad/sn gövde dönüşü (ağır)
  TARET_DONUS: 5.2,      // rad/sn taret dönüşü
  MENZIL: 470,           // taretin hedef aradığı uzaklık
  TOP_BEKLEME: 0.9,      // sn: top atış aralığı (yavaş)
  TOP_HIZ: 560, TOP_OMUR: 0.95, TOP_ALAN: 74, TOP_TABAN: 3, TOP_CARPAN: 4, // kabuk: hasar = TABAN + CARPAN × oyuncu hasarı (alan hasarı %60)
  PATLAMA_R: 190,        // infilak yarıçapı (hayaletler)
  PATLAMA_SURE: 2.0,     // infilak evresi (sn); duman sütunu ~4 sn sürer
  PATLAMA_TABAN: 12, PATLAMA_CARPAN: 8, // infilak hasarı = TABAN + CARPAN × oyuncu hasarı (kenarda yarısı)
  IZ_ARALIK: 15,         // px: palet izi örnekleme aralığı
};
// Boss'a tank topu ve infilak hasarı yarıya iner (BOS5: DENGE.bossAracCarpan = 0,5)
const ARAC_BOSS_CARPAN = (typeof DENGE !== "undefined" && DENGE.bossAracCarpan) || 0.5;

// ---------- tohumlu rastgelelik ----------
function aracHash(a, b, c) {
  let h = (Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul((c | 0) + 0x165667b1, 0x27d4eb2f)) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
function aracRng(tohum, n) { return aracHash(tohum, n, 0x51ed27) / 4294967296; } // [0, 1)
// Bu tohum ve bölümde tank çıkar mı: ~%25; ilk bölümde ve boss bölümünde hayır
function aracKarar(tohum, seviye, bossBolumu) {
  if (bossBolumu || seviye < ARAC.ILK_BOLUM) return false;
  return aracHash(tohum, seviye, 0xa7ac) % 100 < ARAC.OLASILIK;
}

// ---------- durum ----------
let aracTank = null;                  // tek tank: { x, y, govdeA, taretA, hiz, hp, maxHp, durum: "park"|"surus"|"patliyor", icinde, ... }
const aracFx = {                      // havuzlar (yer ve üst katman)
  iz: [], izKalan: 0,                 // palet izleri (yer)
  yanik: [],                          // yanık lekeler (yer)
  sok: [],                            // yer şok halkaları
  kabuk: [],                          // top mermileri
  duman: [], alev: [], kivilcim: [], parca: [], ates: [], parlama: [], ikiz: [], // üst katman
  rn: 0,                              // efekt rastgelelik sayacı
  taret: null,                        // infilakta kopan taret (3D)
};
let aracAtesBasili = false, aracAtesIstek = false;
let aracHud = null;
const aracSes = { rolanti: null, yuru: null, palet: null, paletB: null, alarmT: 0 };
const aracGuncel = { dt: 0 };

function aracAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function aracRn() { return aracRng(game._aracTohum | 0, ++aracFx.rn); }
function aracYon(a) { return { x: Math.cos(a), y: Math.sin(a) }; }
function aracAciFark(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
function aracOnline() { return typeof online !== "undefined" && !!online.mode; }
function aracOran() { return aracTank ? Math.max(0, aracTank.hp) / aracTank.maxHp : 0; }
// 0 sağlam, 1 duman (< %30), 2 ateş + uyarı (< %15)
function aracHasarSeviyesi(oran) { return oran < ARAC.ATES_ESIK ? 2 : oran < ARAC.DUMAN_ESIK ? 1 : 0; }
function aracBossCarpan(g) { return g && g.isBoss ? ARAC_BOSS_CARPAN : 1; }

// Tank (ve onun gibi yarıçaplı gövde) bu noktaya girebilir mi: duvar/bina, lav, su, diken yasak.
// Köprü (KPR3): tankın gövdesi (çap 60) güverteden dar ya da ona yakın olduğundan köprüde gövde yerine MERKEZ güverte
// şeridine sıkıştırılır: koprudeMi(x, y, r) şeridi göl köprüsünde KOPRU.serbest (18), geçit köprüsünde güverte yarısı eksi r (~18)
// kadardır. Merkez bu şeritteyken (köprünün boyuna ekseninde) su ve yan kuleler sayılmaz; merkez şeritten çıkarsa su/korkuluk
// normal yasaktır, yani tank yandan düşmez ve korkuluğun içinden geçmez. Duvar denetimi köprüde küçük yarıçapla yapılır
// (gövde güverteden taşar ama kıyıdaki engellere değmez); kapalı köprü kapısı ise tam yarıçapla durdurur.
const ARAC_KOPRU_DUVAR_R = 8;
function aracYuruyebilir(x, y, r) {
  if (typeof game === "undefined" || !game.worldW) return false;
  if (x < r + 12 || y < r + 12 || x > game.worldW - r - 12 || y > game.worldH - r - 12) return false;
  const kopruda = typeof koprudeMi === "function" && koprudeMi(x, y, r);
  if (kopruda) {
    if (typeof yolculukKopruKapaliNokta === "function" && yolculukKopruKapaliNokta(x, y, r)) return false; // kilitli kapı tankı da durdurur
    if (typeof collidesWalls === "function" && collidesWalls(x, y, Math.min(r, ARAC_KOPRU_DUVAR_R))) return false;
    if (typeof collidesLavas === "function" && collidesLavas(x, y, r)) return false;
    if (typeof collidesSpikes === "function" && collidesSpikes(x, y, r)) return false;
    return true;
  }
  if (typeof collidesWalls === "function" && collidesWalls(x, y, r)) return false;
  if (typeof collidesLavas === "function" && collidesLavas(x, y, r)) return false;
  if (typeof collidesWaters === "function" && collidesWaters(x, y, r)) return false;
  if (typeof collidesSpikes === "function" && collidesSpikes(x, y, r)) return false;
  if (typeof kopruYanEngel === "function" && kopruYanEngel(x, y, r)) return false;
  return true;
}

// Oyuncunun yakınında, dokunmayan ama ulaşılabilir (>= 150 px) yürünebilir bir yer; tohumdan sıralı denemeyle
function aracYerBul(tohum, seviye) {
  const P = game.player;
  for (let i = 0; i < 48; i++) {
    const a = aracRng(tohum, seviye * 131 + i * 2) * Math.PI * 2;
    const d = 150 + aracRng(tohum, seviye * 131 + i * 2 + 1) * 140;
    const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (!aracYuruyebilir(x, y, ARAC.R + 10)) continue;
    // çevresi de açık olsun: sıkışık bir cebe konmasın
    let acik = 0;
    for (let k = 0; k < 8; k++) if (aracYuruyebilir(x + Math.cos(k * Math.PI / 4) * 58, y + Math.sin(k * Math.PI / 4) * 58, ARAC.R * 0.6)) acik++;
    if (acik < 6) continue;
    return { x, y, a: aracRng(tohum, seviye * 131 + i * 2 + 7) * Math.PI * 2 };
  }
  return null;
}

// ---------- bölüm kurulumu ----------
function aracSifirla() {
  if (typeof game !== "undefined" && game._aracIci && game.player && aracTank && aracTank._oyuncu === game.player) aracOyuncuyuGeriVer(false);
  aracTank = null;
  for (const k of ["iz", "yanik", "sok", "kabuk", "duman", "alev", "kivilcim", "parca", "ates", "parlama", "ikiz"]) aracFx[k].length = 0;
  aracFx.taret = null; aracFx.izKalan = 0; aracFx.rn = 0;
  aracAtesBasili = aracAtesIstek = false;
  if (typeof game !== "undefined") game._aracIci = false;
  aracSesDurdur();
  aracHudGizle();
}
// Bölüm başında çağrılır (game.js: startGameAdim, nextLevelAdim, çevrimiçi bölüm değişimi). zorla: sınama için tank kesin çıkar.
function aracKur(zorla) {
  aracSifirla();
  if (typeof game === "undefined" || !game.player || aracOnline()) return null;
  if (game.aracTohum == null || (game.level || 1) <= (game.aracSonSeviye || 0)) {
    game.aracTohum = ((Date.now() >>> 0) ^ 0x2545f491) >>> 0; // yeni oyun: yeni tohum (bölümden bölüme aynı oyunda sabit)
  }
  game.aracSonSeviye = game.level || 1;
  game._aracTohum = game.aracTohum;
  if (!zorla && !aracKarar(game.aracTohum, game.level || 1, false)) return null;
  const yer = aracYerBul(game.aracTohum, game.level || 1);
  if (!yer) return null;
  aracTank = {
    x: yer.x, y: yer.y, govdeA: yer.a, taretA: yer.a, hiz: 0, hp: ARAC.HP, maxHp: ARAC.HP, durum: "park", icinde: false, bindi: false,
    tekerA: 0, paletFaz: 0, topT: 0, vurusT: 0, geriT: 0, kararma: 0, ilkDuman: false, uyar15: false, dumanT: 0, egzozT: 0, izMesafe: 0,
    hedef: null, vurusParla: 0, seviye: 0,
  };
  return aracTank;
}

// ---------- binme / inme ----------
function aracYakin() {
  const T = aracTank, P = game && game.player;
  if (!T || !P || T.durum !== "park" || P.dead || game._turGeciste || game.evPerde) return false;
  return Math.hypot(T.x - P.x, T.y - P.y) <= ARAC.BIN_MESAFE;
}
function aracBin() {
  const T = aracTank, P = game.player;
  if (!aracYakin() || T.icinde) return false;
  T.icinde = true; T.bindi = true; T.durum = "surus"; T._oyuncu = P;
  game._aracIci = true;
  T._range = P.range; T._r = P.r; T._facing = P.facing;
  P.range = 0;              // oyuncunun kendi silahı sustu: tank topu ateş eder
  P.r = ARAC.R - 6;         // hayalet teması tankın gövdesiyle olur
  P.x = T.x; P.y = T.y;
  T.hiz = 0;
  if (typeof audio !== "undefined" && audio.aracBin) audio.aracBin();
  navigator.vibrate?.(30);
  return true;
}
// Oyuncuyu tanktan çıkarır (inme ya da infilak). yerles: tankın yanına yürünebilir bir noktaya koy
function aracOyuncuyuGeriVer(yerles) {
  const T = aracTank, P = game.player;
  game._aracIci = false;
  if (!P) return;
  if (T) {
    if (T._range != null) P.range = T._range;
    if (T._r != null) P.r = T._r;
    T.icinde = false;
    if (yerles) {
      const pr = P.r || 18, d = ARAC.R + pr + 16;
      let yer = null;
      const a0 = T.govdeA + Math.PI / 2; // tankın yan tarafı
      for (let k = 0; k < 16 && !yer; k++) {
        const a = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.4;
        const x = T.x + Math.cos(a) * d, y = T.y + Math.sin(a) * d;
        if (aracYuruyebilir(x, y, pr)) yer = { x, y };
      }
      if (yer) { P.x = yer.x; P.y = yer.y; }
    }
  }
}
function aracIn() {
  const T = aracTank;
  if (!T || !T.icinde) return false;
  aracOyuncuyuGeriVer(true);
  T.durum = "park"; T.hiz = 0;
  game.player.invuln = Math.max(game.player.invuln || 0, 0.5);
  if (typeof audio !== "undefined" && audio.aracIn) audio.aracIn();
  navigator.vibrate?.(30);
  return true;
}
function aracBinIn() { return aracTank && aracTank.icinde ? aracIn() : aracBin(); }

// ---------- hasar ----------
// damagePlayer() başında: tankın içindeyken vuruşu tank yer (true = oyuncu hasar almaz)
function aracHasarYut() {
  const T = aracTank;
  if (!T || !T.icinde || !game._aracIci) return false;
  if (T.durum === "patliyor") return false;
  if (T.vurusT > 0) return true; // aynı vuruş dizisi: art arda temaslar tek sayılır
  T.vurusT = ARAC.VURUS_BEKLEME;
  T.hp -= ARAC.VURUS;
  T.vurusParla = 0.25;
  aracKivilcimSac(T.x, T.y - 8, 7, 1);
  if (typeof audio !== "undefined" && audio.aracVurus) audio.aracVurus();
  navigator.vibrate?.(60);
  if (typeof aeSarsinti === "function") aeSarsinti(0.14, 3);
  return true;
}
function aracHayaletVur(g, hasar) {
  // BOS5: boss'ta ×0,5 çarpan + tek vuruş tavanı + evre kalkanı bossHasarSinirla'dadır (çift kesilmesin); yoksa kendi ×0,5 çarpanı
  let d = hasar;
  if (g.isBoss) d = typeof bossHasarSinirla === "function" ? bossHasarSinirla(g, hasar, "arac") : hasar * aracBossCarpan(g);
  g.hp -= d;
  g.uzakVurdu = false;
  if (g.hp <= 0) {
    const i = game.ghosts.indexOf(g);
    if (i >= 0) killGhost(g, i);
  } else {
    if (typeof hasarPuani === "function") hasarPuani(g, d, false);
    if (typeof spawnHitParticles === "function") spawnHitParticles(g.x, g.y);
  }
  return d;
}
function aracOyuncuHasari() { return Math.max(1, (game.player && game.player.damage) || 1); }

// ---------- top ----------
function aracNamluUcu(T) {
  const L = 38.3 * ARAC.OLCEK;
  return { x: T.x + Math.cos(T.taretA) * L, y: T.y + Math.sin(T.taretA) * L - 19 };   // ARC4: namlu daha yüksekte (z 37)
}
function aracAtes() {
  const T = aracTank;
  if (!T || !T.icinde || T.topT > 0 || T.durum !== "surus") return false;
  T.topT = ARAC.TOP_BEKLEME;
  T.geriT = 0.22; // geri tepme (namlu geri kayar)
  const u = aracNamluUcu(T), d = aracYon(T.taretA);
  aracFx.kabuk.push({ x: u.x, y: u.y, vx: d.x * ARAC.TOP_HIZ, vy: d.y * ARAC.TOP_HIZ, omur: ARAC.TOP_OMUR, izT: 0, don: 0 });
  aracFx.ates.push({ tur: "namlu", x: u.x, y: u.y, a: T.taretA, t: 0, omur: 0.16 });
  aracDumanSac(u.x, u.y, 0.5, 5, T.taretA);
  aracKivilcimSac(u.x, u.y, 8, 1, T.taretA);
  if (typeof audio !== "undefined" && audio.aracAtis) audio.aracAtis();
  if (typeof aeSarsinti === "function") aeSarsinti(0.12, 2.2);
  navigator.vibrate?.(25);
  return true;
}
function aracKabukPatla(k, hedef) {
  const hasar = ARAC.TOP_TABAN + ARAC.TOP_CARPAN * aracOyuncuHasari();
  const liste = game.ghosts.slice();
  for (const g of liste) {
    if (g.temassiz) continue;
    const d = Math.hypot(g.x - k.x, g.y - k.y);
    if (g === hedef) aracHayaletVur(g, hasar);
    else if (d < ARAC.TOP_ALAN + g.r) aracHayaletVur(g, hasar * 0.6);
  }
  aracFx.ates.push({ tur: "vurus", x: k.x, y: k.y, t: 0, omur: 0.4 });
  aracFx.sok.push({ x: k.x, y: k.y, t: 0, omur: 0.3, r: ARAC.TOP_ALAN * 1.1, ince: true });
  aracKivilcimSac(k.x, k.y, 9, 1);
  aracDumanSac(k.x, k.y, 0.6, 3);
  if (typeof audio !== "undefined" && audio.aracVurus) audio.aracVurus();
  if (typeof aeSarsinti === "function") aeSarsinti(0.1, 2.5);
}
function aracKabuklariGuncelle(dt) {
  for (let i = aracFx.kabuk.length - 1; i >= 0; i--) {
    const k = aracFx.kabuk[i];
    const adim = Math.max(1, Math.ceil(ARAC.TOP_HIZ * dt / 12)), h = dt / adim;
    let patladi = false, hedef = null;
    for (let s = 0; s < adim && !patladi; s++) {
      k.x += k.vx * h; k.y += k.vy * h; k.omur -= h;
      for (const g of game.ghosts) {
        if (g.temassiz) continue;
        if (Math.hypot(g.x - k.x, g.y - k.y) < g.r + 9) { hedef = g; patladi = true; break; }
      }
      if (!patladi && typeof collidesWalls === "function" && collidesWalls(k.x, k.y, 4)) patladi = true;
      if (!patladi && k.omur <= 0) patladi = true;
    }
    k.izT += dt; k.don += dt * 14;
    if (k.izT >= 0.022) { k.izT = 0; aracDumanSac(k.x, k.y, 0.3, 1); if (!aracAz()) aracKivilcimSac(k.x, k.y, 1, 0.5, Math.atan2(k.vy, k.vx) + Math.PI); }
    if (patladi) { aracFx.kabuk.splice(i, 1); aracKabukPatla(k, hedef); }
  }
}

// ---------- parçacık havuzları ----------
function aracDumanSac(x, y, olcek, adet, yonA) {
  for (let i = 0; i < adet; i++) {
    if (aracFx.duman.length >= 70) aracFx.duman.shift();
    const r = aracRn(), r2 = aracRn();
    const a = yonA != null ? yonA + (r - 0.5) * 1.2 : r * Math.PI * 2;
    aracFx.duman.push({ x: x + (r2 - 0.5) * 8, y: y + (r - 0.5) * 8, vx: Math.cos(a) * 26 * r2, vy: Math.sin(a) * 26 * r2 - 24, t: 0, omur: 0.7 + r * 0.7, s0: olcek * 0.5, s1: olcek * 1.2, a: 0.7, koyu: 0 });
  }
}
function aracKivilcimSac(x, y, adet, guc, yonA) {
  for (let i = 0; i < adet; i++) {
    if (aracFx.kivilcim.length >= 80) aracFx.kivilcim.shift();
    const r = aracRn(), r2 = aracRn();
    const a = yonA != null ? yonA + (r - 0.5) * 1.6 : r * Math.PI * 2;
    const hiz = (110 + r2 * 220) * guc;
    aracFx.kivilcim.push({ x, y, z: 6, vx: Math.cos(a) * hiz, vy: Math.sin(a) * hiz, vz: 120 + r * 160, t: 0, omur: 0.35 + r2 * 0.4, s: 0.18 + r * 0.2 });
  }
}

// ---------- ana güncelleme ----------
function aracGuncelle(dt, now) {
  const T = aracTank;
  aracGuncel.dt = dt;
  aracEfektleriGuncelle(dt);
  if (game.ghosts) aracKabuklariGuncelle(dt);
  if (!T || !game.running) { aracHudGuncelle(); aracSesGuncelle(0, false); return; }
  if (game.paused) return;
  T.vurusT = Math.max(0, T.vurusT - dt);
  T.topT = Math.max(0, T.topT - dt);
  T.geriT = Math.max(0, T.geriT - dt);
  T.vurusParla = Math.max(0, T.vurusParla - dt);
  if (T.durum === "patliyor") { aracPatlamaGuncelle(dt); aracHudGuncelle(); aracSesGuncelle(0, false); return; }
  if (T.icinde && game.player.dead) aracOyuncuyuGeriVer(true), T.durum = "park";
  // dayanım: içinde olmak dayanımı azaltmaz, yalnız isabet düşürür (aracHasarYut). Tek kendiliğinden azalma YANMA: dayanım ateş eşiğinin
  // altına inince (ateş görseli ve alarm başladığı an) binilmiş tank, içinde olsun olmasın, YANMA_SURE sn'de tükenir. Duman eşiği yalnız görsel.
  const yaniyor = T.hp / T.maxHp < ARAC.ATES_ESIK;
  if (T.bindi && yaniyor) T.hp -= (ARAC.ATES_ESIK * T.maxHp / ARAC.YANMA_SURE) * dt;
  // uyarı eşikleri
  const sev = aracHasarSeviyesi(aracOran());
  if (sev >= 1 && !T.ilkDuman) { T.ilkDuman = true; }
  if (sev >= 2 && !T.uyar15) {
    T.uyar15 = true;
    if (T.icinde && typeof showToast === "function") showToast(t("Tank yanıyor!"));
  }
  T.seviye = sev;
  if (sev >= 1) {
    T.dumanT -= dt;
    if (T.dumanT <= 0) {
      T.dumanT = sev >= 2 ? 0.07 : 0.13;
      const ar = aracYon(T.govdeA + Math.PI);
      const dm = { x: T.x + ar.x * 18, y: T.y + ar.y * 18 - 26 };
      aracDumanSac(dm.x, dm.y, sev >= 2 ? 1.1 : 0.85, 1);
      const son = aracFx.duman[aracFx.duman.length - 1]; if (son) { son.koyu = 1; son.vy -= 22; son.omur += 0.5; }
      if (sev >= 2 && aracRn() < 0.45) aracKivilcimSac(dm.x, dm.y + 6, 2, 0.8);
    }
  }
  if (sev >= 2 && (T.icinde || T.bindi)) {
    aracSes.alarmT -= dt;
    if (aracSes.alarmT <= 0) { aracSes.alarmT = 1.0; if (T.icinde && typeof audio !== "undefined" && audio.aracAlarm) audio.aracAlarm(); }
  }
  T.kararma = Math.min(1, Math.max(0, (1 - aracOran()) * 1.25));
  if (T.hp <= 0) { aracPatlat(); aracHudGuncelle(); return; }
  if (T.icinde) aracSur(dt, now);
  else { T.hiz = 0; }
  // egzoz dumanı
  if (T.icinde) {
    T.egzozT -= dt;
    if (T.egzozT <= 0) {
      T.egzozT = Math.abs(T.hiz) > 20 ? 0.09 : 0.26;
      const L = aracEgzoz(T);
      aracDumanSac(L.x, L.y, Math.abs(T.hiz) > 20 ? 0.45 : 0.3, 1, T.govdeA + Math.PI);
      const son = aracFx.duman[aracFx.duman.length - 1]; if (son) { son.a = 0.45; son.koyu = 0; }
    }
  }
  aracHudGuncelle();
  aracSesGuncelle(T.icinde ? Math.abs(T.hiz) : 0, T.icinde);
}
function aracEgzoz(T) {
  const f = aracYon(T.govdeA), sol = { x: Math.sin(T.govdeA), y: -Math.cos(T.govdeA) };
  return { x: T.x - f.x * 21.8 * ARAC.OLCEK + sol.x * 14.5 * ARAC.OLCEK, y: T.y - f.y * 21.8 * ARAC.OLCEK + sol.y * 14.5 * ARAC.OLCEK - 31 };
}

function aracGirdi() {
  let dx = game.inputDir ? game.inputDir.x : 0, dy = game.inputDir ? game.inputDir.y : 0;
  const kb = typeof readKeyboardInput === "function" ? readKeyboardInput() : null;
  if (kb) { dx = kb.x; dy = kb.y; }
  if (game.menude) { dx = 0; dy = 0; }
  return { x: dx, y: dy, mag: Math.hypot(dx, dy) };
}

function aracSur(dt, now) {
  const T = aracTank, P = game.player;
  const g = aracGirdi();
  // gövde: hareket yönüne ağır döner; yön farkı büyükken yavaşlar (yerinde dönüş yavaş)
  let hedefHiz = 0;
  if (g.mag > 0.15) {
    const hedefA = Math.atan2(g.y, g.x), fark = aracAciFark(T.govdeA, hedefA);
    const adim = ARAC.DONUS * dt;
    T.govdeA += Math.max(-adim, Math.min(adim, fark));
    hedefHiz = ARAC.HIZ * Math.min(1, g.mag) * Math.max(0.2, Math.cos(Math.min(Math.abs(fark), Math.PI / 2)));
  }
  T.hiz += (hedefHiz - T.hiz) * Math.min(1, ARAC.IVME * dt);
  if (Math.abs(T.hiz) < 1) T.hiz = 0;
  const yon = aracYon(T.govdeA);
  let dx = yon.x * T.hiz * dt, dy = yon.y * T.hiz * dt;
  const ox = T.x, oy = T.y;
  if (dx || dy) {
    // KPR3: köprü ağzı hunisi (oyuncudakiyle aynı yardımcılar, kopru.js): ağza yakın ve köprü yönünde ilerleyen tankın adımı
    // orta çizgiye doğru bükülür (yandan gidene etki yok; kapalı köprüde yok). Tank gövde yönünde gider, yalnız adım kayar.
    const ao = { x: T.x, y: T.y, r: ARAC.R, dead: false };
    const ham = [dx, dy];
    if (typeof kopruHuniYonu === "function") { const b = kopruHuniYonu(ao, dx, dy); dx = b[0]; dy = b[1]; }
    if (aracYuruyebilir(T.x + dx, T.y + dy, ARAC.R)) { T.x += dx; T.y += dy; }
    else if (aracYuruyebilir(T.x + dx, T.y, ARAC.R)) { T.x += dx; T.hiz *= 0.85; }
    else if (aracYuruyebilir(T.x, T.y + dy, ARAC.R)) { T.y += dy; T.hiz *= 0.85; }
    else {
      // engellendi: köprü ağzındaysa merkezi şeride doğru yanal kaydır (köşe kurtarma), değilse yavaşla
      let kurtuldu = false;
      const h = typeof kopruAgizHedefi === "function" ? kopruAgizHedefi(ao, ham[0], ham[1]) : null;
      if (h) {
        const boy = Math.hypot(ham[0], ham[1]);
        for (const [vx, vy] of [[h.ux, h.uy], [h.x - T.x, h.y - T.y]]) {
          const vl = Math.hypot(vx, vy); if (!(vl > 1e-6)) continue;
          for (const m of [1, 0.5]) {
            const nx = T.x + vx / vl * boy * m, ny = T.y + vy / vl * boy * m;
            if (aracYuruyebilir(nx, ny, ARAC.R)) { T.x = nx; T.y = ny; T.hiz *= 0.85; kurtuldu = true; break; }
          }
          if (kurtuldu) break;
        }
      }
      if (!kurtuldu) T.hiz *= 0.4;
    }
  }
  const adim = Math.hypot(T.x - ox, T.y - oy);
  T.tekerA += adim / 5.75 / ARAC.OLCEK;
  T.paletFaz += adim / 3.4;
  // palet izi
  T.izMesafe += adim;
  if (T.izMesafe >= ARAC.IZ_ARALIK) {
    T.izMesafe = 0;
    aracFx.iz.push({ x: T.x - yon.x * 8, y: T.y - yon.y * 8, a: T.govdeA, t: 0 });
    if (aracFx.iz.length > 90) aracFx.iz.shift();
  }
  // oyuncu tankla birlikte: kamera, hayalet takibi, toplama
  P.x = T.x; P.y = T.y;
  P.facing = T.govdeA;
  // taret: görüştekiler arasında en yakın hayalete döner; yoksa gövde yönüne
  const hedef = typeof nearestGhost === "function" ? nearestGhost(ARAC.MENZIL) : null;
  T.hedef = hedef;
  const hA = hedef ? Math.atan2(hedef.y - T.y, hedef.x - T.x) : T.govdeA;
  const f2 = aracAciFark(T.taretA, hA), tAdim = ARAC.TARET_DONUS * dt;
  T.taretA += Math.max(-tAdim, Math.min(tAdim, f2));
  // atış: ateş düğmesi/Space; ya da namlu hedefe baktıysa kendiliğinden
  const elle = aracAtesBasili || aracAtesIstek || (typeof keys !== "undefined" && keys[" "]);
  if (T.topT <= 0 && (elle || (hedef && Math.abs(aracAciFark(T.taretA, hA)) < 0.12))) aracAtes();
  aracAtesIstek = false;
}

// ---------- infilak ----------
function aracPatlat() {
  const T = aracTank;
  if (!T || T.durum === "patliyor") return;
  const iceride = T.icinde && game._aracIci;
  T.durum = "patliyor";
  T.patlama = { t: 0, dumanT: 0, ikizler: false, azHareket: aracAz() };
  T.hp = 0;
  const px = T.x, py = T.y, azH = T.patlama.azHareket;
  // 1) oyuncu: içerideyse çıkar (tankın olduğu yerde belirir) ve bir kalp kaybeder; dışarıdaysa hasar yok
  if (iceride) {
    aracOyuncuyuGeriVer(false);
    const P = game.player;
    P.x = px; P.y = py;
    if (!P.dead && (P.invuln || 0) <= 0) damagePlayer(); // kalkan/dokunulmazlık kuralları damagePlayer ve invuln'dedir
    if (!P.dead) P.invuln = Math.max(P.invuln || 0, 1.8);
    T.icinde = false;
  }
  // 2) hayaletler: yarıçap içinde ağır hasar (kenarda yarısı), boss'a yarı hasar; itme
  const taban = ARAC.PATLAMA_TABAN + ARAC.PATLAMA_CARPAN * aracOyuncuHasari();
  for (const g of game.ghosts.slice()) {
    if (g.temassiz) continue;
    const d = Math.hypot(g.x - px, g.y - py);
    if (d > ARAC.PATLAMA_R + g.r) continue;
    const k = 1 - 0.5 * Math.min(1, d / ARAC.PATLAMA_R);
    aracHayaletVur(g, taban * k);
  }
  if (typeof hayaletItmeUygula === "function") { try { hayaletItmeUygula(px, py, ARAC.PATLAMA_R, "bomba"); } catch (_) {} }
  // 3) görsel ve ses
  aracFx.sok.push({ x: px, y: py, t: 0, omur: azH ? 0.5 : 0.85, r: ARAC.PATLAMA_R * 1.25, ince: false });
  aracFx.yanik.push({ x: px, y: py, t: 0, omur: 10, boy: ARAC.PATLAMA_R * 1.15 }); // bomba izi kuralı: 10 sn, son 4 sn solar, alfa ≤0,45
  aracFx.parlama.push({ x: px, y: py, t: 0, omur: azH ? 0.2 : 0.3 });
  aracFx.ates.push({ tur: "top", x: px, y: py, t: 0, omur: azH ? 1.0 : 1.55, olcek: 1 });
  if (!azH) {
    // enkaz: taret (3D, havaya fırlar, takla atar), parçalar, palet, kıvılcım yağmuru
    aracFx.taret = { x: px, y: py, z: 0, vx: (aracRn() - 0.5) * 120, vy: (aracRn() - 0.5) * 90, vz: 560, don: 0, vdon: 5 + aracRn() * 3, a: T.taretA, t: 0, omur: 1.6 };
    const parcaAd = ["arac-parca-1", "arac-parca-2", "arac-parca-3", "arac-parca-2", "arac-palet", "arac-parca-3", "arac-parca-1"];
    for (let i = 0; i < parcaAd.length; i++) {
      const a = (i / parcaAd.length) * Math.PI * 2 + aracRn() * 0.7, hiz = 130 + aracRn() * 200;
      aracFx.parca.push({ img: parcaAd[i], x: px, y: py, z: 10, vx: Math.cos(a) * hiz, vy: Math.sin(a) * hiz * 0.85, vz: 340 + aracRn() * 300, rot: aracRn() * 6.28, vr: (aracRn() - 0.5) * 16, s: 0.3 + aracRn() * 0.22, t: 0, omur: 1.3 + aracRn() * 0.5 });
    }
    aracKivilcimSac(px, py, 40, 2.2);
    for (let i = 0; i < 6; i++) {
      const a = aracRn() * Math.PI * 2, d = 20 + aracRn() * 60;
      aracFx.ikiz.push({ x: px + Math.cos(a) * d, y: py + Math.sin(a) * d * 0.8, bekle: 0.12 + i * 0.09, t: 0, omur: 1.0, olcek: 0.4 + aracRn() * 0.25 });
    }
    for (let i = 0; i < 5; i++) aracFx.alev.push({ x: px + (aracRn() - 0.5) * 70, y: py + (aracRn() - 0.5) * 40, t: 0, omur: 0.8 + aracRn() * 0.6, s: 0.45 + aracRn() * 0.3, bekle: aracRn() * 0.25 });
    if (typeof aeSarsinti === "function") aeSarsinti(0.55, 11);
    if (typeof aeParlama === "function") aeParlama(0.22, "255, 240, 190");
  } else {
    aracKivilcimSac(px, py, 8, 1);
  }
  if (typeof audio !== "undefined" && audio.aracInfilak) audio.aracInfilak();
  navigator.vibrate?.([60, 30, 120]);
  aracSesDurdur();
  game._aracIci = false;
  aracHudGizle();
}
function aracPatlamaGuncelle(dt) {
  const T = aracTank, p = T.patlama;
  p.t += dt;
  // duman sütunu: 0.2 .. 1.4 sn arası sürekli, yükselir ve yayılır; ardından birkaç sn solar (havuz güncellemesinde)
  if (!p.azHareket && p.t > 0.15 && p.t < 1.45) {
    p.dumanT -= dt;
    while (p.dumanT <= 0) {
      p.dumanT += 0.05;
      if (aracFx.duman.length >= 70) aracFx.duman.shift();
      const r = aracRn(), r2 = aracRn();
      aracFx.duman.push({ x: T.x + (r - 0.5) * 46, y: T.y - 10 + (r2 - 0.5) * 20, vx: (r - 0.5) * 22, vy: -(48 + r2 * 56), t: 0, omur: 2.6 + r2 * 1.4, s0: 0.7, s1: 2.0 + r * 0.8, a: 0.85, koyu: 1 });
    }
  }
  if (p.t >= ARAC.PATLAMA_SURE + 0.1 && !aracFx.ates.some((e) => e.tur === "top")) {
    aracTank = null;       // tank gitti; havuzdaki duman, leke ve enkaz kendi ömrünce sürer
  }
}

// ---------- efekt havuzları ----------
function aracEfektleriGuncelle(dt) {
  const F = aracFx;
  for (let i = F.iz.length - 1; i >= 0; i--) { F.iz[i].t += dt; if (F.iz[i].t > 7) F.iz.splice(i, 1); }
  for (let i = F.yanik.length - 1; i >= 0; i--) { F.yanik[i].t += dt; if (F.yanik[i].t > F.yanik[i].omur) F.yanik.splice(i, 1); }
  for (let i = F.sok.length - 1; i >= 0; i--) { F.sok[i].t += dt; if (F.sok[i].t > F.sok[i].omur) F.sok.splice(i, 1); }
  for (let i = F.ates.length - 1; i >= 0; i--) { F.ates[i].t += dt; if (F.ates[i].t > F.ates[i].omur) F.ates.splice(i, 1); }
  for (let i = F.parlama.length - 1; i >= 0; i--) { F.parlama[i].t += dt; if (F.parlama[i].t > F.parlama[i].omur) F.parlama.splice(i, 1); }
  for (let i = F.ikiz.length - 1; i >= 0; i--) { const e = F.ikiz[i]; if (e.bekle > 0) e.bekle -= dt; else { e.t += dt; if (e.t > e.omur) F.ikiz.splice(i, 1); } }
  for (let i = F.alev.length - 1; i >= 0; i--) { const e = F.alev[i]; if (e.bekle > 0) e.bekle -= dt; else { e.t += dt; if (e.t > e.omur) F.alev.splice(i, 1); } }
  for (let i = F.duman.length - 1; i >= 0; i--) {
    const e = F.duman[i]; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 1 - 0.8 * dt; e.vy *= 1 - 0.6 * dt;
    if (e.t > e.omur) F.duman.splice(i, 1);
  }
  for (let i = F.kivilcim.length - 1; i >= 0; i--) {
    const e = F.kivilcim[i]; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vz -= 700 * dt; e.vx *= 1 - 1.4 * dt; e.vy *= 1 - 1.4 * dt;
    if (e.z < 0) { e.z = 0; e.vz = 0; }
    if (e.t > e.omur) F.kivilcim.splice(i, 1);
  }
  for (let i = F.parca.length - 1; i >= 0; i--) {
    const e = F.parca[i]; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vz -= 900 * dt; e.rot += e.vr * dt;
    if (e.z < 0) { e.z = 0; e.vz *= -0.35; e.vx *= 0.6; e.vy *= 0.6; e.vr *= 0.6; if (Math.abs(e.vz) < 40) e.vz = 0; }
    if (e.t > e.omur) F.parca.splice(i, 1);
  }
  if (F.taret) {
    const e = F.taret; e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.vz -= 1000 * dt; e.don += e.vdon * dt;
    if (e.z < 0) { e.z = 0; if (e.vz < -160) { e.vz *= -0.3; e.vx *= 0.5; e.vy *= 0.5; e.vdon *= 0.4; } else { e.vz = 0; e.vx = e.vy = 0; e.vdon = 0; } }
    if (e.t > e.omur) F.taret = null;
  }
}

// ---------- çizim ----------
function aracImg(ad) { return typeof gorsel === "function" ? gorsel(ad) : null; }
function aracSprite(ctx, ad, x, y, boy, alfa, don) {
  const im = aracImg(ad);
  if (!im) return false;
  const o = boy / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height);
  const w = (im.naturalWidth || im.width) * o, h = (im.naturalHeight || im.height) * o;
  ctx.save();
  ctx.translate(x, y);
  if (don) ctx.rotate(don);
  ctx.globalAlpha = Math.max(0, Math.min(1, alfa == null ? 1 : alfa));
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

// Yer katmanı: palet izleri, yanık lekeler, şok halkaları. Oyuncudan, hayaletlerden ve altından önce çizilir (hiçbirini örtmez).
function aracZeminCiz(ctx) {
  const F = aracFx;
  if (!F.iz.length && !F.yanik.length && !F.sok.length) return;
  const cam = game.camera, W = game.W, H = game.H;
  const gor = (x, y, pay) => x > cam.x - pay && x < cam.x + W + pay && y > cam.y - pay && y < cam.y + H + pay;
  ctx.save();
  for (const e of F.yanik) {
    if (!gor(e.x, e.y, 260)) continue;
    const a = Math.min(1, e.t / 0.12) * 0.45 * Math.max(0, Math.min(1, (e.omur - e.t) / 4));
    if (!aracSprite(ctx, "arac-yanik", e.x, e.y + 4, e.boy * 1.75, a, 0)) {
      ctx.globalAlpha = a * 0.6; ctx.fillStyle = "#1f1308"; ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.boy * 0.8, e.boy * 0.62, 0, 0, 6.283); ctx.fill();
    }
  }
  const im = aracImg("arac-palet");
  for (const e of F.iz) {
    if (!gor(e.x, e.y, 80)) continue;
    const a = Math.min(1, (7 - e.t) / 3) * 0.5;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a); ctx.globalAlpha = Math.max(0, a);
    if (im) ctx.drawImage(im, -24, -28, 48, 56);
    else { ctx.fillStyle = "#3b2a1a"; ctx.fillRect(-12, -26, 24, 9); ctx.fillRect(-12, 17, 24, 9); }
    ctx.restore();
  }
  for (const e of F.sok) {
    if (!gor(e.x, e.y, e.r + 40)) continue;
    const k = e.t / e.omur, r = e.r * (0.18 + 0.82 * (1 - Math.pow(1 - k, 3)));
    const a = (1 - k) * (e.ince ? 0.6 : 0.9);
    ctx.save(); ctx.translate(e.x, e.y + 6); ctx.scale(1, 0.82);
    ctx.globalAlpha = Math.max(0, a);
    const im2 = aracImg("arac-sok");
    if (im2) ctx.drawImage(im2, -r, -r, r * 2, r * 2);
    else { ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 8 * (1 - k) + 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}

function aracGolgeCiz(ctx, x, y, r, alfa) {
  ctx.save(); ctx.globalAlpha = alfa; ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.ellipse(x, y + 6, r, r * 0.55, 0, 0, 6.283); ctx.fill(); ctx.restore();
}

// Tank gövdesi (park halinde ve sürerken; oyuncu çizilirken gizlenir)
function aracCiz(ctx) {
  const T = aracTank;
  if (!T) return;
  const cam = game.camera;
  if (T.x < cam.x - 120 || T.x > cam.x + game.W + 120 || T.y < cam.y - 120 || T.y > cam.y + game.H + 120) return;
  const now = performance.now();
  if (T.durum === "patliyor") return; // kopan taret üst katmanda çizilir
  aracGolgeCiz(ctx, T.x, T.y, 46, 0.28);
  const sev = T.seviye || 0;
  // uyarı: %15 altında kırmızı yanıp söner
  const kizil = sev >= 2 ? (Math.floor(now / 160) % 2 ? 0.9 : 0.15) : 0;
  const kuvvet = T.geriT > 0 ? T.geriT / 0.22 : 0;
  const durum = { govdeA: T.govdeA, taretA: T.taretA, tekerA: T.tekerA, paletFaz: T.paletFaz, kararma: T.kararma, kizil, taretYok: false, taretOf: null, govdeYok: false, geriTepme: kuvvet * 3.2 };
  let cizildi = false;
  // KPR3: geçit köprüsünün kemerinde tank da yükselir (yalnız çizim); köprü zaten tankın altında, tank sonradan çizilir
  const yuk = typeof kopruYukselti === "function" ? kopruYukselti(T.x, T.y) : 0;
  if (yuk) { ctx.save(); ctx.translate(0, -yuk); }
  if (window.Arac3D && window.Arac3D.hazir) cizildi = window.Arac3D.ciz(ctx, T.x, T.y, ARAC.OLCEK, durum);
  if (!cizildi) aracYedekCiz(ctx, T, kizil);
  if (yuk) ctx.restore();
  // park halinde vurgu halkası (yakınsa binme ipucu)
  if (T.durum === "park" && aracYakin() && !aracAz()) {
    ctx.save(); ctx.globalAlpha = 0.45 + 0.25 * Math.sin(now / 220); ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.ellipse(T.x, T.y + 6, 50, 34, 0, 0, 6.283); ctx.stroke(); ctx.restore();
  }
  if (T.vurusParla > 0) { ctx.save(); ctx.globalAlpha = T.vurusParla * 2.2; ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "#ff9d6b"; ctx.beginPath(); ctx.ellipse(T.x, T.y - 6, 40, 28, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
}

// Patlamadan sonra kopan taret (3D); yedekte parça sprite'ı
function aracPatlamaTaretCiz(ctx) {
  const e = aracFx.taret;
  if (!e) return;
  aracGolgeCiz(ctx, e.x, e.y, 22 * (1 - Math.min(0.6, e.z / 400)), 0.25);
  const ok = window.Arac3D && window.Arac3D.hazir && window.Arac3D.ciz(ctx, e.x, e.y, ARAC.OLCEK, { govdeA: 0, taretA: e.a, tekerA: 0, paletFaz: 0, kararma: 0.7, kizil: 0, taretYok: false, govdeYok: true, taretOf: { x: 0, y: 0, z: e.z / (ARAC.OLCEK * 0.75), don: e.don } });
  if (!ok) aracSprite(ctx, "arac-parca-1", e.x, e.y - e.z, 70, 1, e.don);
}

// 3D yokken kodla çizilen yedek tank
function aracYedekCiz(ctx, T, kizil) {
  ctx.save();
  ctx.translate(T.x, T.y); ctx.rotate(T.govdeA);
  ctx.fillStyle = "#374151";
  ctx.beginPath(); ctx.roundRect(-34, -30, 68, 14, 6); ctx.fill(); ctx.beginPath(); ctx.roundRect(-34, 16, 68, 14, 6); ctx.fill();
  ctx.fillStyle = kizil > 0.5 ? "#ef4444" : "#38bdf8"; ctx.strokeStyle = "#1b1030"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-30, -20, 60, 40, 10); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(T.x, T.y - 8); ctx.rotate(T.taretA);
  ctx.fillStyle = "#64748b"; ctx.fillRect(4, -4, 40 - T.geriT * 12, 8);
  ctx.fillStyle = kizil > 0.5 ? "#f87171" : "#0ea5e9"; ctx.strokeStyle = "#1b1030"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fb923c"; ctx.beginPath(); ctx.arc(-4, 0, 5, 0, 6.283); ctx.fill();
  ctx.restore();
}

// Üst katman: duman, ateş, enkaz, kıvılcım, kabuklar, infilak, dayanım çubuğu
function aracUstCiz(ctx) {
  const F = aracFx, T = aracTank, cam = game.camera, now = performance.now();
  const gor = (x, y, pay) => x > cam.x - pay && x < cam.x + game.W + pay && y > cam.y - pay && y < cam.y + game.H + pay;
  // enkaz gölgeleri
  for (const e of F.parca) if (gor(e.x, e.y, 80)) aracGolgeCiz(ctx, e.x, e.y, 10, Math.max(0, 0.25 - e.z / 900));
  // hasarlı tankın ateşi (< %15): gövdenin üstünde alev dilleri
  if (T && T.durum !== "patliyor" && (T.seviye || 0) >= 2 && gor(T.x, T.y, 80)) {
    for (let i = 0; i < 3; i++) {
      const salinim = Math.sin(now / 90 + i * 2.1);
      const bx = T.x + (i - 1) * 17 - Math.cos(T.govdeA) * 8, by = T.y - 18 - Math.abs(Math.sin(T.govdeA)) * 4;
      aracSprite(ctx, "arac-alev", bx + salinim * 2, by - 14, 66 + 10 * salinim, 0.95, salinim * 0.08);
    }
  }
  // duman (koyu olanlar yerdeki ısıyla kararır)
  for (const e of F.duman) {
    if (!gor(e.x, e.y, 120)) continue;
    const k = e.t / e.omur, s = (e.s0 + (e.s1 - e.s0) * Math.min(1, k * 1.4)) * 52;
    const a = e.a * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
    if (!aracSprite(ctx, "arac-duman", e.x, e.y, s, a * (e.koyu ? 0.85 : 0.6), e.t * 0.6)) {
      ctx.save(); ctx.globalAlpha = Math.max(0, a * 0.5); ctx.fillStyle = e.koyu ? "#1f2937" : "#9ca3af"; ctx.beginPath(); ctx.arc(e.x, e.y, s * 0.4, 0, 6.283); ctx.fill(); ctx.restore();
    }
  }
  // infilak: ateş topu kare dizisi + ek patlamalar + alev dilleri + parlama
  for (const e of F.ates) {
    if (!gor(e.x, e.y, 320)) continue;
    if (e.tur === "namlu") {
      const k = e.t / e.omur;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a);
      const im = aracImg("arac-namlu");
      if (im) { ctx.globalAlpha = 1 - k; const w = 74 * (0.7 + k * 0.5), h = w * ((im.naturalHeight || im.height) / (im.naturalWidth || im.width)); ctx.drawImage(im, -4, -h / 2, w, h); }
      else { ctx.globalAlpha = 1 - k; ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(10, 0, 14 * (1 - k * 0.4), 0, 6.283); ctx.fill(); }
      ctx.restore();
    } else if (e.tur === "vurus") {
      const k = e.t / e.omur, kare = Math.min(7, 1 + Math.floor(k * 4));
      aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 6, 78 * (0.6 + 0.6 * k), 1 - k * 0.7, 0) || (ctx.save(), ctx.globalAlpha = 1 - k, ctx.fillStyle = "#fb923c", ctx.beginPath(), ctx.arc(e.x, e.y, 26 * (0.5 + k), 0, 6.283), ctx.fill(), ctx.restore());
    } else if (e.tur === "top") aracTopCiz(ctx, e);
  }
  for (const e of F.ikiz) {
    if (e.bekle > 0 || !gor(e.x, e.y, 200)) continue;
    const k = e.t / e.omur, kare = Math.max(1, Math.min(8, 1 + Math.floor(k * 7.4)));
    aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 18 - k * 20, 190 * e.olcek * (0.5 + 0.7 * Math.min(1, k * 2)), 1 - Math.max(0, k - 0.6) * 2, 0);
  }
  for (const e of F.alev) {
    if (e.bekle > 0 || !gor(e.x, e.y, 100)) continue;
    const k = e.t / e.omur, boy = 110 * e.s * (0.6 + 0.6 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5));
    aracSprite(ctx, "arac-alev", e.x, e.y - boy * 0.35, boy, 1 - Math.pow(k, 2), Math.sin(now / 70 + e.x) * 0.06);
  }
  // enkaz
  for (const e of F.parca) {
    if (!gor(e.x, e.y, 120)) continue;
    aracSprite(ctx, e.img, e.x, e.y - e.z, 64 * e.s * 2.6, 1 - Math.max(0, e.t / e.omur - 0.75) * 4, e.rot);
  }
  if (F.taret) aracPatlamaTaretCiz(ctx);
  // top mermileri
  for (const k of F.kabuk) {
    if (!gor(k.x, k.y, 40)) continue;
    ctx.save(); ctx.translate(k.x, k.y - 12);
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,170,60,0.55)"; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 6.283); ctx.fill();
    ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // kıvılcımlar
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const e of F.kivilcim) {
    if (!gor(e.x, e.y, 60)) continue;
    const k = e.t / e.omur;
    if (!aracSprite(ctx, "arac-kivilcim", e.x, e.y - e.z, 40 * e.s * 2, 1 - k, e.t * 9)) { ctx.globalAlpha = 1 - k; ctx.fillStyle = "#fbbf24"; ctx.fillRect(e.x - 2, e.y - e.z - 2, 4, 4); }
  }
  ctx.restore();
  // infilak parlaması (yerel)
  for (const e of F.parlama) {
    if (!gor(e.x, e.y, 400)) continue;
    const k = e.t / e.omur, r = ARAC.PATLAMA_R * (0.7 + 1.4 * k);
    const gr = ctx.createRadialGradient(e.x, e.y - 10, 0, e.x, e.y - 10, r);
    gr.addColorStop(0, `rgba(255,255,235,${(1 - k) * 0.95})`); gr.addColorStop(0.45, `rgba(255,214,110,${(1 - k) * 0.6})`); gr.addColorStop(1, "rgba(255,140,40,0)");
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(e.x, e.y - 10, r, 0, 6.283); ctx.fill(); ctx.restore();
  }
  // dayanım çubuğu (tankın üstünde)
  if (T && T.durum !== "patliyor" && gor(T.x, T.y, 80) && (T.icinde || T.bindi || T.hp < T.maxHp)) aracCubukCiz(ctx, T, now);
  // park halinde ipucu: "Bin" balonu DOM'da (aracHudGuncelle)
}
function aracTopCiz(ctx, e) {
  const k = e.t / e.omur;
  if (e.azH || aracAz() || (aracTank && aracTank.patlama && aracTank.patlama.azHareket)) {
    // az hareket: tek ateş karesi yerinde solar
    const kare = Math.min(8, 3 + Math.floor(k * 5));
    aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 20, 240, 1 - Math.pow(k, 2), 0);
    return;
  }
  // 8 karelik ateş topu: ilk 0.25 sn'de patlayarak büyür, sonra kare ilerler; ölçek kodla
  const kare = Math.max(1, Math.min(8, 1 + Math.floor(Math.pow(k, 0.85) * 8)));
  const buyume = 1 - Math.pow(1 - Math.min(1, e.t / 0.45), 3);
  const boy = 360 * (0.35 + 0.75 * buyume);
  aracSprite(ctx, "arac-ates-" + kare, e.x, e.y - 28 - k * 34, boy, 1 - Math.max(0, k - 0.78) * 4.5, 0);
  if (e.t < 0.4) { // çekirdek: ekleme (lighter) parlaması
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = (1 - e.t / 0.4) * 0.7;
    ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(e.x, e.y - 26, boy * 0.28, 0, 6.283); ctx.fill(); ctx.restore();
  }
}
function aracCubukCiz(ctx, T, now) {
  const w = 62, h = 8, x = T.x - w / 2, y = T.y - 62;
  const o = aracOran(), sev = T.seviye || 0;
  ctx.save();
  if (sev >= 2 && Math.floor(now / 160) % 2) ctx.globalAlpha = 0.45;
  ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 5); ctx.fill();
  ctx.fillStyle = sev >= 2 ? "#ef4444" : sev >= 1 ? "#f59e0b" : "#22c55e";
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(3, w * o), h, 4); ctx.fill();
  ctx.restore();
}

// ---------- düğmeler (DOM) ----------
function aracHudKur() {
  if (aracHud) return aracHud;
  const inv = document.getElementById("inv-btn");
  if (!inv || !inv.parentNode) return null;
  const yap = (id, sinif) => {
    const b = document.createElement("button");
    b.id = id; b.type = "button"; b.className = "arac-btn " + sinif; b.style.display = "none";
    b.innerHTML = '<span class="arac-ikon"></span><span class="arac-yazi"></span>';
    inv.parentNode.appendChild(b);
    return b;
  };
  const bin = yap("arac-bin", "arac-bin"), ates = yap("arac-ates", "arac-ates");
  bin.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); aracBinIn(); });
  ates.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); aracAtesBasili = true; aracAtesIstek = true; });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) ates.addEventListener(ev, () => { aracAtesBasili = false; });
  if (!window._aracKlavye) {
    window._aracKlavye = true;
    window.addEventListener("keydown", (e) => {
      if (e.repeat || !game || !game.running || e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "e" || e.key === "E") { if (aracTank && (aracTank.icinde || aracYakin())) aracBinIn(); }
    });
  }
  aracHud = { bin, ates };
  return aracHud;
}
function aracHudGizle() {
  document.body && document.body.classList.remove("arac-icinde");
  if (!aracHud) return;
  aracHud.bin.style.display = "none"; aracHud.ates.style.display = "none";
}
function aracHudKonumla() {
  const H = aracHud, inv = document.getElementById("inv-btn"), T = aracTank;
  if (!H || !T) return;
  const rtl = getComputedStyle(document.documentElement).direction === "rtl";
  const w = window.innerWidth, h = window.innerHeight;
  const koy = (el, cx, cy, boy) => {
    cx = Math.max(boy / 2 + 4, Math.min(w - boy / 2 - 4, cx)); cy = Math.max(boy / 2 + 4, Math.min(h - boy / 2 - 4, cy));
    el.style.setProperty("--bd", boy + "px"); el.style.left = Math.round(cx - boy / 2) + "px"; el.style.top = Math.round(cy - boy / 2) + "px";
  };
  if (T.icinde && inv) {
    const ir = inv.getBoundingClientRect();
    if (ir.width > 0) {
      const cx = ir.left + ir.width / 2, cy = ir.top + ir.height / 2, boy = 56;
      const yaricap = Math.max(boy * 1.8, ir.width / 2 + boy / 2 + 10);
      const ac = (d) => { const a = (rtl ? 180 - d : d) * Math.PI / 180; return [cx + Math.cos(a) * yaricap, cy + Math.sin(a) * yaricap]; };
      let p = ac(216); koy(H.ates, p[0], p[1], 66);
      p = ac(256); koy(H.bin, p[0], p[1], 52);
      return;
    }
  }
  // park halinde: tankın üstünde küçük "Bin" balonu (ekran konumu)
  const c = game.canvas, r = c ? c.getBoundingClientRect() : { left: 0, top: 0, width: w, height: h };
  const sc = r.width / (game.W || r.width);
  koy(H.bin, r.left + (T.x - game.camera.x) * sc, r.top + (T.y - game.camera.y - 64) * sc, 52);
}
function aracHudGuncelle() {
  const T = aracTank;
  const H = aracHudKur();
  if (!H) return;
  const goster = !!T && game.running && !game.paused && T.durum !== "patliyor";
  const icinde = goster && T.icinde, yakin = goster && !T.icinde && aracYakin();
  document.body.classList.toggle("arac-icinde", icinde);
  H.ates.style.display = icinde ? "flex" : "none";
  H.bin.style.display = icinde || yakin ? "flex" : "none";
  if (!(icinde || yakin)) return;
  const yazi = icinde ? t("İn") : t("Bin");
  const yz = H.bin.querySelector(".arac-yazi"); if (yz.textContent !== yazi) yz.textContent = yazi;
  H.bin.setAttribute("aria-label", yazi);
  H.bin.classList.toggle("icinde", icinde);
  const o = aracOran();
  H.bin.style.setProperty("--p", icinde ? o : 1);
  H.bin.classList.toggle("duman", icinde && T.seviye === 1);
  H.bin.classList.toggle("tehlike", icinde && T.seviye >= 2);
  if (icinde) {
    const y2 = H.ates.querySelector(".arac-yazi"), a = t("Ateş"); if (y2.textContent !== a) y2.textContent = a;
    H.ates.setAttribute("aria-label", a);
    H.ates.style.setProperty("--p", 1 - Math.min(1, T.topT / ARAC.TOP_BEKLEME));
    H.ates.classList.toggle("sarjda", T.topT > 0);
  }
  const ik = H.bin.querySelector(".arac-ikon");
  if (!ik.dataset.k) {
    const url = window.Arac3D && window.Arac3D.ikon ? window.Arac3D.ikon() : null;
    if (url) { ik.style.backgroundImage = `url("${url}")`; ik.dataset.k = "1"; }
    else ik.textContent = "🚜";
  } else if (ik.textContent) ik.textContent = "";
  aracHudKonumla();
}

// ---------- ses döngüleri ----------
function aracDongu(ad) {
  const A = typeof audio !== "undefined" ? audio : null;
  if (!A || !A.ctx || !A.enabled || !A.sesDosyaTampon) return null;
  const buf = A.sesDosyaTampon(ad, 1);
  if (!buf) return null;
  const src = A.ctx.createBufferSource(), gain = A.ctx.createGain();
  src.buffer = buf; src.loop = true; gain.gain.value = 0;
  src.connect(gain).connect(A.ctx.destination);
  try { src.start(); } catch (_) { return null; }
  return { src, gain };
}
function aracSesGuncelle(hiz, icinde) {
  const A = typeof audio !== "undefined" ? audio : null;
  if (!A || !A.ctx || !A.enabled) { aracSesDurdur(); return; }
  if (!icinde || game.paused || game.menude) { aracSesDurdur(); return; }
  if (!aracSes.rolanti) aracSes.rolanti = aracDongu("aracRolanti");
  if (!aracSes.yuru) aracSes.yuru = aracDongu("aracYuru");
  const v = 0.42 * (A._v ? A._v("sfx") : 1), t0 = A.ctx.currentTime;
  const hareket = Math.min(1, hiz / (ARAC.HIZ * 0.6));
  if (aracSes.rolanti) aracSes.rolanti.gain.gain.setTargetAtTime(v * (1 - 0.7 * hareket), t0, 0.12);
  if (aracSes.yuru) { aracSes.yuru.gain.gain.setTargetAtTime(v * hareket, t0, 0.12); aracSes.yuru.src.playbackRate.setTargetAtTime(0.9 + 0.25 * hareket, t0, 0.2); }
  // ARC3: palet sesi ("vıcık vıcık"), motordan ayrı iki katman. Farklı boyda iki döngü farklı hızlarda üst üste çalar, böylece
  // karışık ve kendini kısa sürede tekrar etmeyen bir doku çıkar; hız arttıkça ikisi de hızlanır. Yalnız tank ilerlerken duyulur.
  if (!aracSes.palet) aracSes.palet = aracDongu("aracPalet");
  if (!aracSes.paletB) aracSes.paletB = aracDongu("aracPaletB");
  const palet = hareket < 0.05 ? 0 : Math.min(1, 0.35 + 0.65 * hareket);
  if (aracSes.palet) { aracSes.palet.gain.gain.setTargetAtTime(v * 1.15 * palet, t0, 0.08); aracSes.palet.src.playbackRate.setTargetAtTime(0.8 + 0.35 * hareket, t0, 0.15); }
  if (aracSes.paletB) { aracSes.paletB.gain.gain.setTargetAtTime(v * 0.85 * palet, t0, 0.08); aracSes.paletB.src.playbackRate.setTargetAtTime(0.92 + 0.42 * hareket, t0, 0.15); }
}
function aracSesDurdur() {
  for (const k of ["rolanti", "yuru", "palet", "paletB"]) {
    const o = aracSes[k];
    if (!o) continue;
    try { o.gain.gain.setTargetAtTime(0, o.src.context.currentTime, 0.05); o.src.stop(o.src.context.currentTime + 0.3); } catch (_) {}
    aracSes[k] = null;
  }
}
