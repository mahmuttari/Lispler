/* ============================================================
   HAYALET AVCILARI — BOSS SALDIRILARI (BOS2, gorsel/BOSS-SALDIRI.md)
   Boss'lara, Mobile Legends tarzı küçük atış vuruşları: bumerang, tutup çekme (kanca), yer vuruşu, üçlü yelpaze (küçük boss);
   dev halka, atılış, meteor yağmuru, kanca + vuruş, sarmal, kalkan evresi (büyük boss; canın %100/66/33'ünde evre değişir).
   Her vuruş ÖNCE görünür bir uyarıyla başlar (halka, çizgi, ok, parıltı), hasar ancak uyarı bitince gelir ve yandan
   çekilerek ya da uzaklaşarak kaçılır. Boss kuralları (arena, can, ödül, BEC2 vuruş ödülü) değişmez.
   Küçük / büyük boss: bossBuyukMu(bölüm) → bölüm 5'in katıysa ya da Dünya Turu'nun son ülkesiyse büyük; ötesi küçük.
   Kurucu (ve tek kişilik) simüle eder; Math.random yok: seçim ve yerleşim elitRnd(tohum, n) karmasından gelir, zaman dt ile akar.
   Vuruş durumu kurucudan anlık görüntüye (state.bs[], boss'ta bk/ba; hepsi isteğe bağlı) gider; istemci yalnız çizer ve
   KENDİ oyuncusuna değen vuruşu (ve çekmeyi) aynı saf işlevle (bsVurduMu) yerelde uygular, tıpkı düşman mermisi gibi.
   Eski 3.24.x istemci alanları yoksayar: uyarı görmez, bölgesel hasar almaz (çökmez); mermi tabanlı vuruşlar (yelpaze, sarmal)
   zaten düşman mermisi olarak görünür.
   Havuz sabittir (BS.havuz); kare başına dizi, nesne ya da dizge üretilmez.
   ============================================================ */

// ---- Vuruş türleri (ağ kodu) ve süreleri (sn): uyarı (d, vuruşa göre ölçeklenir), etkin, kuyruk ----
const BS_BUM = 1, BS_KANCA = 2, BS_VURUS = 3, BS_YELPAZE = 4, BS_HALKA = 5, BS_ATILIS = 6, BS_METEOR = 7, BS_SARMAL = 8;
const BS_AC = [0, 2.0, 0.4, 0.18, 0, 0.2, 0.45, 0.15, 2.4];      // etkin (hasar / uçuş) süresi
const BS_SON = [0, 0.1, 0.3, 0.35, 0.25, 0.3, 0.7, 0.3, 0.2];    // kuyruk (sönme, sersemleme)
const BS_UYARI = [0, 0.8, 0.8, 0.9, 0.6, 1.3, 1.0, 1.0, 0.9];    // 1. bölümdeki uyarı süresi
const BS_ARALIK = 0.2;       // sarmal: mermi aralığı
const BS_CEK = 130;          // kanca: çekme uzaklığı
const BS_CEK_HIZ = 700;      // kanca: çekme hızı (px/sn)
const BS_KALKAN = { yay: 80 * Math.PI / 180, donus: 0.8, sure: 8, hak: 3, uyari: 0.7, yaricap: 62 };
const BS_HAVUZ = 20, BS_PAKET = 12;
const BS = { havuz: [], sonId: 0, p: { x: 0, y: 0 }, cek: { kalan: 0, ux: 0, uy: 0 }, rk: "#fb923c", rkAnahtar: -1 };
for (let i = 0; i < BS_HAVUZ; i++) BS.havuz.push({ k: 0, id: 0, x: 0, y: 0, a: 0, b: 0, t: 0, d: 0, c: 0, hit: 0, g: null, n: 0, ts: 0, tl: 0, gor: false, seen: false, fx: 0 });

// ---- Büyük / küçük boss ve vuruş listeleri ----
// Büyük boss: bölüm 5'in katı (5, 10, 15 …) ve Dünya Turu'nun son ülkesi. Öteki bütün bölüm boss'ları küçüktür.
function bossBuyukMu(bolum) {
  bolum = bolum || 1;
  if (bolum % 5 === 0) return true;
  return !!(typeof game !== "undefined" && game && game.dunyaTuru && typeof window !== "undefined" && typeof window.ULKE_SAYISI === "number" && bolum >= window.ULKE_SAYISI);
}
const BS_KUCUK = ["bum", "kanca", "vurus", "yelpaze"];
const BS_BUYUK = [["halka", "atilis", "kancaK"], ["meteor", "kalkan", "atilis", "kancaK"], ["sarmal", "meteor", "halka", "kalkan"]];
function bsRnd(tohum, n) { return typeof elitRnd === "function" ? elitRnd(tohum, n) : ((Math.sin(String(tohum).length * 12.9898 + (Number(n) || 0) * 78.233) * 43758.5453) % 1 + 1) % 1; }
// Küçük boss: dört vuruştan ikisi, bölüm ve ülke tohumuyla (her cihaz aynı ikiliyi bulur)
// BSS1 (kullanıcı 9 Aralık 2026: "Boz hayalet atışlarda farklı sesler kendisi de çıkarsın. Atışlarda farklı her atış için farklı ses efektleri
// belirleyelim. O efektler de kendi içlerinde tonlara ayrılsın"; sesler dinleme tablosundan seçildi): uyarı başında boss'un sözsüz nidası,
// vuruş anında vuruşun kendi efekti. Perde ve ton oynaması ses-sentez.js PERDE'de, sıklık BOSLUK'ta.
const BS_SES = ["", "bossBum", "bossKanca", "bossVurus", "bossYelpaze", "bossHalka", "bossAtilis", "bossMeteor", "bossSarmal"]; // k -> efekt adı; nida: ad + "Nida"
function bsSesCal(ad, x, y) { // yalnız ekrandaysa (uzak vuruş sessiz)
  if (!ad || typeof audio === "undefined" || typeof audio[ad] !== "function" || !game || !game.camera) return false;
  if (!(x > game.camera.x - 100 && x < game.camera.x + game.W + 100 && y > game.camera.y - 100 && y < game.camera.y + game.H + 100)) return false;
  audio[ad]();
  return true;
}
function bossKucukVurusSec(tohum) {
  const sira = BS_KUCUK.slice().sort((a, b) => bsRnd(tohum, a) - bsRnd(tohum, b));
  return [sira[0], sira[1]];
}
function bossEvre(g) { const o = g.maxHp > 0 ? g.hp / g.maxHp : 1; return o > 0.66 ? 0 : o > 0.33 ? 1 : 2; }

function bossSaldiriIzinli() {
  if (typeof window !== "undefined" && window.BOSS_SALDIRI_KAPALI) return false;
  if (typeof online === "undefined" || !online || !online.mode) return true;
  return online.mode === "host" && !online._bsYok;
}
function bsUlke() { return typeof elitUlke === "function" ? elitUlke() : "-"; }

// ---- Ölçekler: zorluk bölümle artar ama ayrıntılar okunur kalır ----
function bsUyariSure(k, bolum) {
  const olc = Math.max(0.7, 1 - 0.012 * Math.min(bolum || 1, 25));
  return Math.round((Math.max(0.55, BS_UYARI[k] * olc) + Cekirdek.sabitler.bossUyariEk[k]) * 100) / 100; // HIZ1: yavaş avcı da kaçabilsin
}
function bsBoyut(bolum) { return 1 + Math.min(0.25, 0.01 * (bolum || 1)); }
function bsToplam(s) { return s.d + BS_AC[s.k] + BS_SON[s.k]; }

// ---- Havuz ----
function bsEkle(k, x, y, a, b, d, g, c, t0) {
  const H = BS.havuz;
  for (let i = 0; i < H.length; i++) {
    const s = H[i];
    if (s.k) continue;
    s.k = k; s.id = ++BS.sonId; s.x = x; s.y = y; s.a = a; s.b = b; s.d = d; s.c = c || 0; s.t = t0 || 0;
    s.hit = 0; s.g = g || null; s.n = 0; s.ts = s.t; s.tl = 0; s.gor = true; s.seen = false; s.fx = 0;
    return s;
  }
  return null;
}
function bsBosalt(s) { s.k = 0; s.g = null; }
function bossSaldiriSifirla() {
  for (let i = 0; i < BS.havuz.length; i++) bsBosalt(BS.havuz[i]);
  BS.cek.kalan = 0;
}
function bossSaldiriEtkinSayi() { let n = 0; for (let i = 0; i < BS.havuz.length; i++) if (BS.havuz[i].k) n++; return n; }

// ---- Saf geometri (kurucu, istemci ve test aynı işlevi kullanır) ----
// Bumerang: çıkışta bir yana kıvrılır, dönüşte öbür yandan çıkış noktasına (boss'a) geri gelir. u = uçuşun 0..1'i.
function bsBumKonum(s, o) {
  let u = (s.t - s.d) / BS_AC[BS_BUM];
  u = u < 0 ? 0 : u > 1 ? 1 : u;
  const ileri = s.b * (1 - Math.cos(2 * Math.PI * u)) / 2, yan = 0.3 * s.b * Math.sin(2 * Math.PI * u);
  const ca = Math.cos(s.a), sa = Math.sin(s.a);
  o.x = s.x + ca * ileri - sa * yan; o.y = s.y + sa * ileri + ca * yan;
  return o;
}
// Kanca ucunun boss'tan uzaklığı: uzar, sonra geri çekilir
function bsKancaUc(s) {
  const e = s.t - s.d, ac = BS_AC[BS_KANCA];
  if (e <= 0) return 0;
  if (e <= ac) return s.b * (e / ac);
  const r = 1 - (e - ac) / BS_SON[BS_KANCA];
  return r > 0 ? s.b * r : 0;
}
// Bu vuruş verilen daireye (oyuncu) değiyor mu? 0 = hayır, aksi halde isabet biti (aynı vuruş aynı ayağa bir kez vurur).
// Uyarı (d) bitmeden her zaman 0.
function bsVurduMu(s, px, py, pr) {
  if (!s || !s.k || s.t < s.d) return 0;
  const e = s.t - s.d;
  switch (s.k) {
    case BS_BUM: {
      const u = e / BS_AC[BS_BUM];
      if (u > 1) return 0;
      const bit = u < 0.5 ? 1 : 2;
      if (s.hit & bit) return 0;
      bsBumKonum(s, BS.p);
      const dx = px - BS.p.x, dy = py - BS.p.y, r = 14 + pr * 0.6;
      return dx * dx + dy * dy < r * r ? bit : 0;
    }
    case BS_KANCA: {
      if (e > BS_AC[BS_KANCA] || (s.hit & 1)) return 0; // yalnız uzanırken tutar
      const uc = s.b * (e / BS_AC[BS_KANCA]), ca = Math.cos(s.a), sa = Math.sin(s.a);
      const dx = px - s.x, dy = py - s.y, boyu = dx * ca + dy * sa, yan = Math.abs(-dx * sa + dy * ca);
      return boyu > 0 && boyu < uc + 10 && yan < 12 + pr * 0.6 ? 1 : 0;
    }
    case BS_VURUS: case BS_METEOR: case BS_HALKA: {
      if (e > BS_AC[s.k] || (s.hit & 1)) return 0;
      const dx = px - s.x, dy = py - s.y, r = s.b + pr * 0.2;
      return dx * dx + dy * dy < r * r ? 1 : 0;
    }
    case BS_ATILIS: {
      if (e > BS_AC[BS_ATILIS] || (s.hit & 1)) return 0;
      const u = e / BS_AC[BS_ATILIS], ca = Math.cos(s.a), sa = Math.sin(s.a);
      const dx = px - s.x, dy = py - s.y, boyu = dx * ca + dy * sa, yan = Math.abs(-dx * sa + dy * ca);
      return boyu > -20 && boyu < s.b * u + 30 && yan < 38 + pr * 0.4 ? 1 : 0;
    }
  }
  return 0;
}
// Bu vuruşun uyarı evresi mi (0..1 ilerleme; uyarı dışında -1)
function bsUyariIlerleme(s) { return s.t < 0 ? 0 : s.t < s.d ? s.t / s.d : -1; }

// ---- Tema rengi (boss'un ülkesi / bölümüne göre; her cihazda aynı) ----
function bsRenk() {
  const u = bsUlke();
  let h = 0;
  for (let i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) % 360;
  const anahtar = (game.level || 1) * 1000 + h;
  if (anahtar !== BS.rkAnahtar) { BS.rkAnahtar = anahtar; BS.rk = `hsl(${(h + (game.level || 1) * 47) % 360}, 90%, 62%)`; }
  return BS.rk;
}

// ---- Adlar (çeviri anahtarları düz yazılı: araclar/anahtarlar.mjs buradan toplar) ----
function bsAd(k, combo) {
  switch (k) {
    case BS_BUM: return t("Bumerang!");
    case BS_KANCA: return combo ? t("Kanca + Vuruş!") : t("Kanca!");
    case BS_VURUS: return t("Yer Vuruşu!");
    case BS_YELPAZE: return t("Yelpaze!");
    case BS_HALKA: return t("Dev Halka!");
    case BS_ATILIS: return t("Atılış!");
    case BS_METEOR: return t("Meteor Yağmuru!");
    case BS_SARMAL: return t("Sarmal!");
    default: return "";
  }
}
function bsIkon(k) { return k === BS_BUM ? "🪃" : k === BS_KANCA ? "🪝" : k === BS_VURUS ? "💢" : k === BS_YELPAZE ? "🎯" : k === BS_HALKA ? "⭕" : k === BS_ATILIS ? "💨" : k === BS_METEOR ? "☄️" : "🌀"; }
function bsDuyur(k, x, y, combo) {
  if (typeof showFloat === "function") showFloat(`${bsIkon(k)} ${bsAd(k, combo)}`, x, y - 74, bsRenk());
  if (BS_SES[k]) bsSesCal(BS_SES[k] + "Nida", x, y); // BSS1: boss'un nidası (kurucuda vuruş seçilince, istemcide ilk görünce)
}

// ============ KURUCU: kur, karar ver, ateşle ============
function bossSaldiriKur(g) {
  if (!g || !g.isBoss || !bossSaldiriIzinli()) return g;
  const buyuk = bossBuyukMu(game.level);
  if (typeof bsaHazirla === "function") bsaHazirla(); // BMR2: atış resimleri ilk vuruştan önce iner
  const seed = `${game.level}|${bsUlke()}`;
  g.bs = { buyuk, seed, n: 0, faz: 0, t: buyuk ? 3.5 : 3.0, mesgul: 0, tut: 0, liste: buyuk ? BS_BUYUK[0] : bossKucukVurusSec(seed), bkHp: g.hp };
  g.bk = 0; g.bkT = 0; g.bkTel = 0; g.bka = 0;
  return g;
}
// Kurucu devri / kural reddi
function bossSaldiriHostOl() {
  let enBuyuk = BS.sonId;
  for (const s of BS.havuz) if (s.k) { enBuyuk = Math.max(enBuyuk, s.id); s.n = 99; s.g = null; } // eski kurucunun vuruşları kendi hâlinde söner
  BS.sonId = enBuyuk + 100;
  for (const g of game.ghosts) if (g.isBoss && !g.bs) bossSaldiriKur(g);
}
function bossSaldiriKapat() {
  bossSaldiriSifirla();
  for (const g of game.ghosts) if (g.isBoss) { g.bs = null; g.bk = 0; }
}
function bossSaldiriBitir(g) {
  for (const s of BS.havuz) if (s.k && s.g === g) bsBosalt(s);
}

function bossSeyrekKat(bolum) { return Cekirdek.sabitler.bossSeyrek[bolum] || 1; } // BSY1
function bsAralik(b, bolum) {
  const faz = b.faz;
  const iv = b.buyuk ? Math.max(2.2, 3.6 - 0.04 * bolum) : Math.max(2.6, 4.2 - 0.05 * bolum);
  return Math.round(iv * (faz >= 2 ? 0.85 : 1) * bossSeyrekKat(bolum) * 100) / 100;
}

// Boss başına, hayalet döngüsünden çağrılır (yalnız kurucu / tek kişilik). { hiz: 0 } döner: boss yerinde durur; yoksa null.
function bossSaldiriHareket(g, hedef, dt, now) {
  const b = g.bs;
  if (!b || !g.isBoss) return null;
  const bolum = game.level || 1;
  if (b.buyuk) { // canın %100 / 66 / 33'ünde evre değişir, vuruş listesi döner
    const f = bossEvre(g);
    if (f !== b.faz) { b.faz = f; b.liste = BS_BUYUK[f]; b.n = 0; if (b.t > 1) b.t = 1; if (typeof showFloat === "function") showFloat(f === 1 ? "💢" : "🔥", g.x, g.y - 70); }
  }
  // Kalkan evresi: boss yürümeye devam eder; can her düştüğünde bir hak gider, haklar bitince kırılır ve boss sersemler
  if (g.bk > 0) {
    if (g.bkTel > 0) { g.bkTel = Math.max(0, g.bkTel - dt); if (!(g.bkTel > 0)) bsSesCal("bossKalkan", g.x, g.y); } // BSS1: kalkan kurulunca efekt
    else if (hedef) {
      const f = typeof elitAci === "function" ? elitAci(Math.atan2(hedef.y - g.y, hedef.x - g.x) - g.bka) : 0, m = BS_KALKAN.donus * dt;
      g.bka += Math.max(-m, Math.min(m, f));
    }
    g.bkT -= dt;
    let kirildi = false;
    if (g.hp < b.bkHp) { g.bk = Math.max(0, g.bk - 1); kirildi = g.bk <= 0; }
    b.bkHp = g.hp;
    if (g.bkT <= 0 || kirildi) {
      g.bk = 0; g.bkT = 0; g.bkTel = 0;
      b.mesgul = 0; b.t = bsAralik(b, bolum);
      if (kirildi) {
        b.tut = 1.2; // kalkan kırılınca boss şaşırır
        for (let i = 0; i < 10; i++) game.particles.push({ x: g.x, y: g.y, vx: Math.cos(i * 0.628) * 140, vy: Math.sin(i * 0.628) * 140, life: 0.4, color: "#93c5fd" });
        if (typeof showFloat === "function") showFloat("💫", g.x, g.y - 70);
      }
    }
  }
  b.bkHp = g.hp;
  if (b.tut > 0) { b.tut -= dt; return { hiz: 0 }; }
  if (b.mesgul > 0) { b.mesgul -= dt; if (b.mesgul <= 0) b.t = bsAralik(b, bolum); return null; }
  if (g.bk > 0) return null;
  b.t -= dt;
  if (b.t > 0 || !hedef) return null;
  // Karar: listedeki sıradaki vuruş; olmazsa (ör. atılış için yer yok) bir sonrakini dene
  for (let deneme = 0; deneme < b.liste.length; deneme++) {
    const ad = b.liste[b.n % b.liste.length];
    b.n++;
    const sure = bsAtesle(g, ad, hedef);
    if (sure) {
      b.mesgul = sure.mesgul; b.tut = sure.tut;
      g.nextShot = Math.max(g.nextShot || 0, now + sure.tut * 1000); // boss vuruş çekerken sıradan mermi atmaz
      return b.tut > 0 ? { hiz: 0 } : null;
    }
  }
  b.t = 0.8;
  return null;
}

const _bsSure = { mesgul: 0, tut: 0 };
function bsSureYaz(mesgul, tut) { _bsSure.mesgul = mesgul; _bsSure.tut = tut; return _bsSure; }

// Bir vuruşu başlatır. Başarılıysa { mesgul, tut } (sn) döner, olmadı ise null.
function bsAtesle(g, ad, hedef) {
  const bolum = game.level || 1, b = g.bs, olc = bsBoyut(bolum);
  const ac = Math.atan2(hedef.y - g.y, hedef.x - g.x), dist = Math.hypot(hedef.x - g.x, hedef.y - g.y);
  switch (ad) {
    case "bum": {
      const d = bsUyariSure(BS_BUM, bolum), R = Math.max(160, Math.min(240 * olc, dist + 60));
      if (!bsEkle(BS_BUM, g.x, g.y, ac, R, d, g)) return null;
      s0(BS_BUM, g);
      return bsSureYaz(d + BS_AC[BS_BUM] + BS_SON[BS_BUM], d);
    }
    case "kanca": case "kancaK": {
      const kombo = ad === "kancaK", d = bsUyariSure(BS_KANCA, bolum), L = (kombo ? 300 : 270) * (olc > 1.1 ? 1.05 : 1);
      if (!bsEkle(BS_KANCA, g.x, g.y, ac, L, d, g, kombo ? 1 : 0)) return null;
      s0(BS_KANCA, g, kombo);
      const topl = d + BS_AC[BS_KANCA] + BS_SON[BS_KANCA] + (kombo ? bsUyariSure(BS_VURUS, bolum) + BS_AC[BS_VURUS] + BS_SON[BS_VURUS] : 0);
      return bsSureYaz(topl, d + BS_AC[BS_KANCA] + BS_SON[BS_KANCA]);
    }
    case "vurus": {
      const d = bsUyariSure(BS_VURUS, bolum);
      const x = Math.max(60, Math.min(game.worldW - 60, hedef.x)), y = Math.max(60, Math.min(game.worldH - 60, hedef.y));
      if (!bsEkle(BS_VURUS, x, y, 0, 62 * olc, d, g)) return null;
      s0(BS_VURUS, g);
      return bsSureYaz(d + BS_AC[BS_VURUS] + BS_SON[BS_VURUS], d);
    }
    case "yelpaze": {
      const d = bsUyariSure(BS_YELPAZE, bolum);
      if (!bsEkle(BS_YELPAZE, g.x, g.y, ac, 0, d, g)) return null;
      s0(BS_YELPAZE, g);
      return bsSureYaz(d + BS_SON[BS_YELPAZE], d);
    }
    case "halka": {
      const d = bsUyariSure(BS_HALKA, bolum);
      if (!bsEkle(BS_HALKA, g.x, g.y, 0, 175 * olc, d, g)) return null;
      s0(BS_HALKA, g);
      const topl = d + BS_AC[BS_HALKA] + BS_SON[BS_HALKA];
      return bsSureYaz(topl, topl);
    }
    case "atilis": {
      // Şerit duvara ya da suya girmez: boss yarıçapı kadar kalın bir ışınla ölçülür
      let boy = 0;
      const ca = Math.cos(ac), sa = Math.sin(ac);
      while (boy < 430 && !collidesWalls(g.x + ca * (boy + 14), g.y + sa * (boy + 14), 40) &&
             !(typeof collidesWaters === "function" && collidesWaters(g.x + ca * (boy + 14), g.y + sa * (boy + 14), 40))) boy += 14;
      if (boy < 130) return null;
      const d = bsUyariSure(BS_ATILIS, bolum);
      if (!bsEkle(BS_ATILIS, g.x, g.y, ac, boy - 14, d, g)) return null;
      s0(BS_ATILIS, g);
      const topl = d + BS_AC[BS_ATILIS] + BS_SON[BS_ATILIS];
      return bsSureYaz(topl, topl);
    }
    case "meteor": {
      const d = bsUyariSure(BS_METEOR, bolum), say = bolum >= 10 ? 5 : 4;
      const tohum = `${b.seed}|m${b.n}`;
      for (let i = 0; i < say; i++) {
        let x = hedef.x, y = hedef.y;
        if (i > 0) {
          const a = bsRnd(tohum, i * 2) * Math.PI * 2, r = 60 + bsRnd(tohum, i * 2 + 1) * 110;
          x += Math.cos(a) * r; y += Math.sin(a) * r;
        }
        x = Math.max(60, Math.min(game.worldW - 60, x)); y = Math.max(60, Math.min(game.worldH - 60, y));
        bsEkle(BS_METEOR, x, y, 0, 52 * olc, d, g, 0, -0.3 * i);
      }
      s0(BS_METEOR, g);
      return bsSureYaz(d + 0.3 * (say - 1) + BS_AC[BS_METEOR] + BS_SON[BS_METEOR], d);
    }
    case "sarmal": {
      const d = bsUyariSure(BS_SARMAL, bolum);
      if (!bsEkle(BS_SARMAL, g.x, g.y, ac, 0, d, g)) return null;
      s0(BS_SARMAL, g);
      const topl = d + BS_AC[BS_SARMAL] + BS_SON[BS_SARMAL];
      return bsSureYaz(topl, topl);
    }
    case "kalkan": {
      g.bk = BS_KALKAN.hak; g.bkT = BS_KALKAN.sure; g.bkTel = BS_KALKAN.uyari; g.bka = ac; b.bkHp = g.hp;
      if (typeof showFloat === "function") showFloat(`🛡 ${t("Kalkan!")}`, g.x, g.y - 74, bsRenk());
      bsSesCal("bossKalkanNida", g.x, g.y); // BSS1
      return bsSureYaz(BS_KALKAN.sure + 1, BS_KALKAN.uyari);
    }
  }
  return null;
}
function s0(k, g, kombo) { bsDuyur(k, g.x, g.y, kombo); }

// Her karede, bütün vuruşları ilerletir (yalnız kurucu / tek kişilik)
function bossSaldiriAdim(dt) {
  const H = BS.havuz, simdi = performance.now();
  for (let i = 0; i < H.length; i++) {
    const s = H[i];
    if (!s.k) continue;
    const g = s.g;
    if (g && (g.hp <= 0 || game.ghosts.indexOf(g) < 0)) { bsBosalt(s); continue; }
    if (g && (g.frozenUntil || 0) > simdi) continue; // dondurulan boss'un vuruşu da donar
    s.t += dt; s.ts = s.t; s.tl = 0;
    switch (s.k) {
      case BS_BUM: if (g && s.t >= s.d) { s.x = g.x; s.y = g.y; } break; // geri dönüş boss'un o anki yerine
      case BS_YELPAZE:
        if (!s.n && s.t >= s.d) {
          s.n = 1;
          for (let j = -1; j <= 1; j++) {
            const an = s.a + j * 0.32;
            game.enemyProjectiles.push({ x: s.x, y: s.y, vx: Math.cos(an) * 250, vy: Math.sin(an) * 250, life: 3, isBoss: true });
          }
        }
        break;
      case BS_ATILIS:
        if (g && s.t >= s.d) {
          const u = Math.min(1, (s.t - s.d) / BS_AC[BS_ATILIS]);
          if (u < 1 || !s.n) {
            g.x = s.x + Math.cos(s.a) * s.b * u; g.y = s.y + Math.sin(s.a) * s.b * u;
            g.itme = null; g.detourTime = 0; g._kacisT = 0; g._bfsUntil = 0; g._bfsHedef = null; g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0; g._sikisT = 0;
            if (u >= 1) s.n = 1;
          }
        }
        break;
      case BS_SARMAL:
        if (s.t >= s.d && s.t < s.d + BS_AC[BS_SARMAL] && game.enemyProjectiles.length < 70) {
          const hedefN = Math.floor((s.t - s.d) / BS_ARALIK) + 1;
          while (s.n < hedefN) {
            const taban = s.a + s.n * 0.5; // her atışta dönen üç kol; kollar arası boşluk güvenli koridor
            for (let j = 0; j < 3; j++) {
              const an = taban + j * (Math.PI * 2 / 3);
              game.enemyProjectiles.push({ x: g ? g.x : s.x, y: g ? g.y : s.y, vx: Math.cos(an) * 150, vy: Math.sin(an) * 150, life: 3.2, isBoss: true });
            }
            s.n++;
          }
        }
        break;
    }
    if (s.t >= bsToplam(s)) {
      if (s.k === BS_KANCA && s.c === 1 && s.n < 99 && g) { // kanca + vuruş: boss'un önüne yer vuruşu
        const dd = bsUyariSure(BS_VURUS, game.level || 1);
        bsEkle(BS_VURUS, s.x + Math.cos(s.a) * 100, s.y + Math.sin(s.a) * 100, 0, 85 * bsBoyut(game.level || 1), dd, g);
        s0(BS_VURUS, g);
      }
      bsBosalt(s);
    }
  }
}

// ============ KALKAN: oyuncu mermisini süzer (hem kurucu hem istemci) ============
// true: mermi kalkana çarptı (söner). Arkadan, yandan dar açıdan ve güçlerle (alan hasarı) vurmak kalkanı deler.
function bossKalkanKarar(g, p) {
  if (!g || !(g.bk > 0) || g.bkTel > 0) return false;
  const a = Math.atan2(p.y - g.y, p.x - g.x);
  const f = typeof elitAci === "function" ? elitAci(a - (g.bka || 0)) : 0;
  return Math.abs(f) < BS_KALKAN.yay;
}

// ============ OYUNCU: kendi oyuncuma değen vuruş ve çekme (tek kişilik, kurucu, istemci) ============
function bsHedefAlinabilir(P, simdi) {
  if (!P || P.dead || game.devamBekliyor) return false;
  const pw = typeof getActivePower === "function" ? getActivePower() : null;
  if (pw && pw.type === "kent") return false; // Kenit: hayaletler hasar veremez
  if ((P.invisibleUntil || 0) > simdi || P.gizli) return false;
  return true;
}
function bsEngelli(x, y, r) {
  if (collidesWalls(x, y, r)) return true;
  if (!game.player.waterImmune && typeof collidesWaters === "function" && collidesWaters(x, y, r)) return true;
  return typeof collidesLavas === "function" && collidesLavas(x, y, r);
}
function bossSaldiriOyuncu(dt) {
  const P = game.player;
  if (!P || !game.running) return;
  const sunucuda = !!(window.AgSunucu && AgSunucu.bossSaldiriSunucuda && AgSunucu.bossSaldiriSunucuda()); // SRV16
  const H = BS.havuz, simdi = performance.now(), istemci = (typeof online !== "undefined" && online.mode === "client") || sunucuda; // SRV16: sunucudaki vuruş da görüntü olarak ilerler
  const alinabilir = bsHedefAlinabilir(P, simdi), pr = P.r || 16;
  // Çekme: sabit hızla, adım adım; duvara, suya ya da lava girmeden durur
  const C = BS.cek;
  if (C.kalan > 0) {
    if (!alinabilir || sunucuda) C.kalan = 0; // SRV16
    else {
      let adim = Math.min(C.kalan, BS_CEK_HIZ * dt);
      while (adim > 0) {
        const s = Math.min(adim, 6);
        const nx = P.x + C.ux * s, ny = P.y + C.uy * s;
        if (bsEngelli(nx, ny, pr)) { C.kalan = 0; break; }
        P.x = nx; P.y = ny; adim -= s; C.kalan -= s;
      }
    }
  }
  for (let i = 0; i < H.length; i++) {
    const s = H[i];
    if (!s.k) continue;
    if (istemci) { s.tl += dt; s.t = s.ts + Math.min(s.tl, 0.35); } // kurucudan gelen süre; iki görüntü arası yerel ilerleme
    if (istemci && !s.seen && s.t >= -0.05 && s.t < s.d) { s.seen = true; bsDuyur(s.k, s.x, s.y, s.c); }
    if (s.k === BS_SARMAL) { // BSS1: sarmalın her mermi atışında efekt (kurucudaki mermi dizisiyle aynı adım: BS_ARALIK, BS_AC süresince)
      if (s.t >= s.d && s.t < s.d + BS_AC[BS_SARMAL]) {
        const n = Math.floor((s.t - s.d) / BS_ARALIK) + 1;
        if (n > s.fx) { s.fx = n; bsSesCal(BS_SES[BS_SARMAL], s.x, s.y); }
      }
    } else if (!s.fx && s.t >= s.d) { // vuruş anı: vuruşun efekti (BSS1; önceden yalnız yer vuruşu / halka / meteor "hit" çalardı) ve hafif sarsıntı (hareketi azalt açıksa yok)
      s.fx = 1;
      bsSesCal(BS_SES[s.k], s.x, s.y);
      if ((s.k === BS_VURUS || s.k === BS_HALKA) && typeof aeSarsinti === "function") aeSarsinti(0.18, s.k === BS_HALKA ? 4 : 2.5);
    }
    if (sunucuda || !alinabilir || s.t < s.d) continue; // SRV16
    const kanca = s.k === BS_KANCA;
    if (!kanca && P.invuln > 0) continue; // dokunulmazken hasar yok (isabet işaretlenmez: pencere sürerse sonra vurabilir)
    const bit = bsVurduMu(s, P.x, P.y, pr);
    if (!bit) continue;
    s.hit |= bit;
    if (kanca) {
      const dx = s.x - P.x, dy = s.y - P.y, d = Math.hypot(dx, dy) || 1;
      const kalan = Math.min(BS_CEK, d - (44 + pr + 12)); // boss'a yapışmaz, dibinde durur
      if (kalan > 4) { C.kalan = kalan; C.ux = dx / d; C.uy = dy / d; }
      if (typeof spawnHitParticles === "function") spawnHitParticles(P.x, P.y);
    } else {
      damagePlayer();
      if (typeof spawnHitParticles === "function") spawnHitParticles(P.x, P.y);
    }
  }
}

// ============ AĞ: kurucu paketler, istemci uygular ============
function bossSaldiriListe() {
  const H = BS.havuz, o = [];
  const r = (v, n) => Math.round(v * n) / n;
  for (let i = 0; i < H.length && o.length < BS_PAKET; i++) {
    const s = H[i];
    if (!s.k) continue;
    o.push({ k: s.k, i: s.id, x: Math.round(s.x), y: Math.round(s.y), a: r(s.a, 1000), b: Math.round(s.b), t: r(s.t, 100), d: r(s.d, 100), c: s.c ? 1 : 0 });
  }
  return o;
}
function bossSaldiriPaketle(g, go) {
  if (g.isBoss && g.bk > 0) { go.bk = g.bk + (g.bkTel > 0 ? 4 : 0); go.ba = Math.round((g.bka || 0) * 100); }
}
function bossSaldiriIstemciGhost(g, s) {
  if (g.isBoss && !g._bsa && typeof bsaHazirla === "function") { g._bsa = true; bsaHazirla(); } // BMR2
  const oncekiBk = g.bk > 0, oncekiTel = g.bkTel > 0; // BSS1: kalkan sesleri istemcide de (kurucunun gönderdiği geçişten)
  if (g.isBoss && Number.isFinite(s.bk) && s.bk > 0) {
    g.bk = s.bk & 3; g.bkTel = s.bk & 4 ? 0.5 : 0;
    g.bka = Number.isFinite(s.ba) ? s.ba / 100 : 0;
  } else { g.bk = 0; g.bkTel = 0; }
  if (g.bk > 0) {
    if (!oncekiBk) bsSesCal("bossKalkanNida", g.x, g.y);
    if (!(g.bkTel > 0) && (oncekiTel || !oncekiBk)) bsSesCal("bossKalkan", g.x, g.y);
  }
}
function bossSaldiriIstemciUygula(liste) {
  const H = BS.havuz;
  for (let i = 0; i < H.length; i++) H[i].gor = false;
  const arr = Array.isArray(liste) ? liste : (liste && typeof liste === "object" ? Object.values(liste) : []);
  for (let j = 0; j < arr.length; j++) {
    const e = arr[j];
    if (!e || typeof e !== "object" || !(e.k >= 1 && e.k <= 8) || !Number.isFinite(e.i) || !Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(e.t) || !Number.isFinite(e.d)) continue;
    let s = null, bos = null;
    for (let i = 0; i < H.length; i++) {
      if (H[i].k && H[i].id === e.i) { s = H[i]; break; }
      if (!H[i].k && !bos) bos = H[i];
    }
    if (!s) {
      if (!bos) continue;
      s = bos; s.k = e.k; s.id = e.i; s.hit = 0; s.g = null; s.n = 0; s.seen = false; s.fx = 0;
    }
    s.x = e.x; s.y = e.y; s.a = Number.isFinite(e.a) ? e.a : 0; s.b = Number.isFinite(e.b) ? e.b : 0; s.d = e.d; s.c = e.c ? 1 : 0;
    s.ts = e.t; s.tl = 0; s.t = e.t; s.gor = true;
  }
  for (let i = 0; i < H.length; i++) if (H[i].k && !H[i].gor) bsBosalt(H[i]);
}

// ============ ÇİZİM ============
function bsGorunur(x, y, r) {
  const c = game.camera;
  return x + r > c.x && x - r < c.x + game.W && y + r > c.y && y - r < c.y + game.H;
}
function bsAzHareket() { return typeof aeAzHareket === "function" ? aeAzHareket() : (typeof animAzHareket === "function" && animAzHareket()); }

// Zemindeki uyarı: dolu daire (ilerleme büyür) + halka. ilerleme 0..1; etkinken parlar, sönerek biter.
function bsDaire(ctx, s, renk, az) {
  const e = s.t - s.d, ac = BS_AC[s.k] || 0, son = BS_SON[s.k] || 0.3;
  const ilerleme = s.t < s.d ? Math.max(0, s.t / s.d) : 1;
  const vurus = e >= 0 && e <= ac + 0.05;
  const sonUst = e > ac + 0.05 ? Math.max(0, 1 - (e - ac) / son) : 1;
  const nabiz = az ? 0 : 0.12 * Math.sin(s.t * 14);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = renk;
  ctx.globalAlpha = (vurus ? (az ? 0.5 : 0.7) : 0.1 + 0.08 * ilerleme) * sonUst;
  ctx.beginPath(); ctx.arc(0, 0, s.b, 0, Math.PI * 2); ctx.fill();
  if (!vurus && s.t < s.d) { // içten büyüyen dolgu: dolunca vurur
    const kareR = s.b * (s.k === BS_HALKA ? ilerleme : Math.sqrt(ilerleme));
    ctx.globalAlpha = 0.3 + nabiz;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(2, kareR), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = (0.6 + nabiz) * sonUst;
  ctx.strokeStyle = renk; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, s.b, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.85 * sonUst; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, Math.max(0, s.b - 3), 0, Math.PI * 2); ctx.stroke(); // GZD1: eksik yarıçapta istisna atmasın
  ctx.restore();
}
function bsOk(ctx, x, y, a, boy) { // gidiş yönünü gösteren üçgen uç
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(boy, 0); ctx.lineTo(-boy * 0.5, -boy * 0.6); ctx.lineTo(-boy * 0.5, boy * 0.6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Zemin katmanı: boss ve hayaletlerin altında
function bossSaldiriAltCiz(ctx) {
  const H = BS.havuz;
  const az = bsAzHareket(), BSA = typeof bsaCiz === "function"; // BMR2: resimli atışlar (boss-atis.js)
  let renk = null;
  for (let i = 0; i < H.length; i++) {
    const s = H[i];
    if (!s.k || s.t < -0.01) continue;
    const yaricap = s.k === BS_KANCA || s.k === BS_ATILIS || s.k === BS_BUM || s.k === BS_YELPAZE ? Math.max(s.b, 260) : s.k === BS_SARMAL ? 140 : s.b;
    if (!bsGorunur(s.x, s.y, yaricap + 60)) continue;
    if (!renk) renk = bsRenk();
    switch (s.k) {
      case BS_VURUS: case BS_METEOR: case BS_HALKA: bsDaire(ctx, s, renk, az); if (BSA) bsaDaire(ctx, s, az); break; // BMR2
      case BS_ATILIS: bsSerit(ctx, s, renk, az); break;
      case BS_KANCA: bsKancaCiz(ctx, s, renk, az); break;
      case BS_BUM: if (s.t >= s.d || !(BSA && bsaBumYol(ctx, s, az))) bsBumYol(ctx, s, renk, az); break;
      case BS_YELPAZE: bsYelpaze(ctx, s, renk, az); break;
      case BS_SARMAL: bsSarmalUyari(ctx, s, renk, az); break;
    }
  }
}
function bsSerit(ctx, s, renk, az) {
  const ilerleme = s.t < s.d ? Math.max(0, s.t / s.d) : 1, e = s.t - s.d, vurus = e >= 0 && e <= BS_AC[BS_ATILIS] + 0.05;
  const sonUst = e > BS_AC[BS_ATILIS] ? Math.max(0, 1 - (e - BS_AC[BS_ATILIS]) / BS_SON[BS_ATILIS]) : 1;
  const nabiz = az ? 0 : 0.12 * Math.sin(s.t * 16);
  ctx.save();
  ctx.translate(s.x, s.y); ctx.rotate(s.a);
  ctx.fillStyle = renk; ctx.strokeStyle = renk; ctx.lineWidth = 3;
  ctx.globalAlpha = (vurus ? 0.55 : 0.1 + 0.2 * ilerleme) * sonUst;
  ctx.fillRect(0, -38, s.b, 76);
  if (s.t < s.d) { ctx.globalAlpha = 0.3 + nabiz; ctx.fillRect(0, -38, s.b * ilerleme, 76); }
  ctx.globalAlpha = (0.7 + nabiz) * sonUst;
  ctx.strokeRect(0, -38, s.b, 76);
  ctx.globalAlpha = 0.9 * sonUst; ctx.fillStyle = "#ffffff";
  for (let q = 0; q < 3; q++) bsOk(ctx, s.b * (0.3 + 0.25 * q), 0, 0, 10); // gidiş yönü okları
  ctx.restore();
}
function bsKancaCiz(ctx, s, renk, az) {
  const e = s.t - s.d, ca = Math.cos(s.a), sa = Math.sin(s.a);
  ctx.save();
  ctx.strokeStyle = renk; ctx.fillStyle = renk; ctx.lineCap = "round";
  if (e < 0) { // nişan çizgisi: uca doğru uzar, ucu hedef işaretidir
    const ilerleme = Math.max(0, s.t / s.d), uzun = s.b * (0.25 + 0.75 * ilerleme);
    ctx.globalAlpha = 0.35 + 0.35 * ilerleme + (az ? 0 : 0.1 * Math.sin(s.t * 16));
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + ca * uzun, s.y + sa * uzun); ctx.stroke();
    ctx.globalAlpha = 0.5; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x + ca * s.b, s.y + sa * s.b, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.5 + 0.3 * ilerleme; bsOk(ctx, s.x + ca * s.b * 0.55, s.y + sa * s.b * 0.55, s.a, 9);
  } else if (!(typeof bsaResim === "function" && bsaResim("kanca") && bsaResim("halka-zincir"))) { // zincir: boss'tan ucuna halkalar, uçta kanca (BMR2: resimlisi üst katmanda)
    const uc = bsKancaUc(s);
    if (uc > 2) {
      ctx.globalAlpha = 0.85; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + ca * uc, s.y + sa * uc); ctx.stroke();
      ctx.globalAlpha = 0.95; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
      for (let q = 24; q < uc; q += 24) { ctx.beginPath(); ctx.arc(s.x + ca * q, s.y + sa * q, 4, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = "#ffffff"; bsOk(ctx, s.x + ca * uc, s.y + sa * uc, s.a, 11);
    }
  }
  ctx.restore();
}
function bsBumYol(ctx, s, renk, az) {
  const e = s.t - s.d;
  ctx.save();
  if (e < 0) { // uyarı: dönen parıltı boss'ta, bütün gidiş-dönüş yolu soluk noktalarla
    const ilerleme = Math.max(0, s.t / s.d);
    ctx.fillStyle = renk; ctx.strokeStyle = renk; ctx.lineWidth = 2;
    const o = BS.p, kopya = s.t;
    ctx.globalAlpha = 0.25 + 0.2 * ilerleme;
    const toplam = s.d;
    for (let q = 1; q <= 20; q++) {
      s.t = toplam + BS_AC[BS_BUM] * (q / 21);
      bsBumKonum(s, o);
      ctx.beginPath(); ctx.arc(o.x, o.y, 3, 0, Math.PI * 2); ctx.fill();
    }
    s.t = kopya;
    ctx.globalAlpha = 0.35 + 0.3 * ilerleme;
    ctx.beginPath(); ctx.arc(s.x, s.y, 26 + (az ? 0 : 4 * Math.sin(s.t * 18)), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function bsYelpaze(ctx, s, renk, az) {
  const ilerleme = Math.max(0, Math.min(1, s.t / s.d));
  ctx.save();
  ctx.strokeStyle = renk; ctx.fillStyle = renk; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let j = -1; j <= 1; j++) {
    const an = s.a + j * 0.32, ca = Math.cos(an), sa = Math.sin(an);
    ctx.globalAlpha = (0.2 + 0.4 * ilerleme) * (s.t > s.d ? 0.5 : 1);
    ctx.beginPath(); ctx.moveTo(s.x + ca * 40, s.y + sa * 40); ctx.lineTo(s.x + ca * 260, s.y + sa * 260); ctx.stroke();
    ctx.globalAlpha = 0.5 + 0.3 * ilerleme; bsOk(ctx, s.x + ca * (80 + 160 * ilerleme), s.y + sa * (80 + 160 * ilerleme), an, 8);
  }
  ctx.restore();
}
function bsSarmalUyari(ctx, s, renk, az) {
  const e = s.t - s.d, aktif = e >= 0;
  const donus = az ? 0 : s.t * 3;
  ctx.save();
  ctx.strokeStyle = renk; ctx.fillStyle = renk; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.globalAlpha = aktif ? 0.3 : 0.25 + 0.3 * Math.max(0, s.t / s.d);
  for (let j = 0; j < 3; j++) {
    const an = s.a + donus + j * (Math.PI * 2 / 3);
    ctx.beginPath(); ctx.moveTo(s.x + Math.cos(an) * 46, s.y + Math.sin(an) * 46); ctx.lineTo(s.x + Math.cos(an) * 120, s.y + Math.sin(an) * 120); ctx.stroke();
    bsOk(ctx, s.x + Math.cos(an) * 130, s.y + Math.sin(an) * 130, an, 9);
  }
  ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y, 56 + (aktif || az ? 0 : 6 * Math.sin(s.t * 12)), 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// Üst katman: bumerangın kendisi, kalkan ve can pipleri
function bossSaldiriUstCiz(ctx) {
  const H = BS.havuz, az = bsAzHareket();
  let renk = null;
  for (let i = 0; i < H.length; i++) {
    const s = H[i];
    if (s.k === BS_METEOR && s.t >= 0 && typeof boss3dMeteorCiz === "function") { if (bsGorunur(s.x, s.y, 360)) boss3dMeteorCiz(ctx, s, az); continue; } // BSM1: düşen 3B meteor taşı
    if (s.k && s.k !== BS_BUM && s.t >= 0 && typeof bsaUst === "function") { if (bsGorunur(s.x, s.y, 480)) bsaUst(ctx, s, az); continue; } // BMR2
    if (s.k !== BS_BUM || s.t < -0.01) continue;
    if (!bsGorunur(s.x, s.y, 320)) continue;
    if (typeof bsaBumCiz === "function" && bsaBumCiz(ctx, s, az)) continue; // BMR2: ülkenin kendi bumerangı
    if (!renk) renk = bsRenk();
    const e = s.t - s.d;
    ctx.save();
    if (e < 0) { // uyarı: boss'un elinde dönen, büyüyen bumerang
      const ilerleme = Math.max(0, s.t / s.d);
      ctx.translate(s.x, s.y - 4);
      ctx.globalAlpha = 0.4 + 0.5 * ilerleme;
      // BMR1: boss kolunu geri çeker (bumerang yönün tersine iner), giderek hızlanarak döner
      const ger = az ? 0 : Math.sin(Math.min(1, ilerleme * 1.15) * Math.PI) * 26;
      ctx.translate(-Math.cos(s.a) * ger, -Math.sin(s.a) * ger);
      bsBumResim(ctx, az ? 0 : s.t * (8 + 14 * ilerleme), 54 * (0.45 + 0.55 * ilerleme), renk, 0.2 + 0.3 * ilerleme);
    } else if (e <= BS_AC[BS_BUM]) {
      if (!az) bsBumIz(ctx, s, renk);
      bsBumKonum(s, BS.p);
      ctx.translate(BS.p.x, BS.p.y);
      ctx.globalAlpha = 0.25; ctx.fillStyle = renk;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); // parıltı
      ctx.globalAlpha = 1;
      const u = e / BS_AC[BS_BUM];
      bsBumResim(ctx, az ? 0 : e * 20, 54 * (az ? 1 : 1 + 0.14 * Math.sin(Math.PI * u)), renk, 0.5); // BMR1: yolun ucunda yükselir
    }
    ctx.restore();
    const yak = e - BS_AC[BS_BUM] + 0.14; // BMR1: ele dönüş pırıltısı (kuyruk 0,1 sn; son 0,14 sn'de başlar)
    if (!az && yak > 0 && yak < 0.24 && typeof pervaneEfektCiz === "function") pervaneEfektCiz(ctx, { x: s.x, y: s.y - 6, boy: 80, maxLife: 0.24, life: 0.24 - yak });
  }
  for (const g of game.ghosts) {
    if (!g.isBoss || !(g.bk > 0)) continue;
    if (!bsGorunur(g.x, g.y, 120)) continue;
    if (!renk) renk = bsRenk();
    const kur = g.bkTel > 0, yar = BS_KALKAN.yay;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.strokeStyle = renk; ctx.lineCap = "round";
    ctx.globalAlpha = kur ? 0.35 : 0.9;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, BS_KALKAN.yaricap, g.bka - yar, g.bka + yar); ctx.stroke();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.globalAlpha = kur ? 0.4 : 0.9;
    ctx.beginPath(); ctx.arc(0, 0, BS_KALKAN.yaricap + 3, g.bka - yar, g.bka + yar); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.95; // kalan haklar: üç küçük nokta
    for (let q = 0; q < 3; q++) { if (q < (g.bk & 3)) { ctx.beginPath(); ctx.arc((q - 1) * 12, -70, 4, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
  }
}
// BMR1: bumerangın geçtiği yolun son parçası, uca doğru incelip sönen şerit
const _bsIzP = { x: 0, y: 0 };
function bsBumIz(ctx, s, renk) {
  const t0 = s.t;
  ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = renk;
  bsBumKonum(s, _bsIzP);
  let x = _bsIzP.x, y = _bsIzP.y;
  for (let q = 1; q <= 8; q++) {
    s.t = t0 - q * 0.03;
    if (s.t < s.d) break;
    bsBumKonum(s, _bsIzP);
    ctx.globalAlpha = 0.5 * (1 - q / 9); ctx.lineWidth = 13 * (1 - q / 9);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(_bsIzP.x, _bsIzP.y); ctx.stroke();
    x = _bsIzP.x; y = _bsIzP.y;
  }
  s.t = t0;
  ctx.restore();
}
function bsBumResim(ctx, ac, boy, renk, halka) {
  if (typeof pervaneResimCiz === "function" && pervaneResimCiz(ctx, "bmr-boss", 0, 0, boy, ac, halka)) return; // BMR1: gerçek bumerang
  if (typeof boss3dAtisKare === "function" && boss3dAtisKare(ctx, 0, Math.floor(((ac / (Math.PI * 2)) * 16 % 16 + 16) % 16), boy)) return; // BSM1: 3B küre (dönüş kareyle)
  ctx.rotate(ac);
  if (typeof gorsel === "function" && typeof gorselKutuya === "function" && gorsel("atis-boss")) { gorselKutuya(ctx, "atis-boss", -boy / 2, -boy / 2, boy, boy); return; }
  ctx.fillStyle = renk; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, boy * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let q = 0; q < 3; q++) { // yedek: üç kollu pervane
    ctx.rotate(Math.PI * 2 / 3);
    ctx.beginPath(); ctx.ellipse(boy * 0.3, 0, boy * 0.22, boy * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}
