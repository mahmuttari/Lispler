/* ============================================================
   HAYALET AVCILARI — ELİT HAYALETLER (BEC1, gorsel/BECERI-SARTNAME.md)
   Her bölgede (yolculuk haritası, bölge 1-6) tam bir elit hayalet; klasik haritada bölüm başına bir. Her elitin TEK yeteneği var,
   yetenek görünür bir uyarıyla başlar, karşı hamlesi vardır. Yetenek zamanlayıcıları ve seçim Math.random kullanmaz:
   elitRnd(tohum, n) karma işlevi ve saf evre işlevleri (elitAynaFaz, elitGolgeFaz, ...) kullanılır.
   Kurucu (ve tek kişilik) simüle eder; istemci anlık görüntüden (state.g[].el/ef/ex/ey, hepsi isteğe bağlı) yalnız çizer ve kendi
   mermisini kalkan/yansıma/görünmezlik kuralıyla süzer. Eski 3.23.x istemci alanları yoksayar, hayalet sıradan görünür.
   ============================================================ */

// Tür tablosu: no (ağ kodu 1-8; 9 totem, 10 bölünenin küçüğü), küme (zorluk basamağı 0-2), can ve hız (bölüm 0 tabanı)
const ELIT_TUR = {
  kalkanli:  { no: 1, kume: 0, icon: "🛡", can: 6, hiz: 52, resim: "elit-kalkanli" },
  isinlanan: { no: 2, kume: 1, icon: "✨", can: 5, hiz: 48, resim: "elit-isinlanan" },
  bolunen:   { no: 3, kume: 0, icon: "💥", can: 6, hiz: 50, resim: "elit-bolunen" },
  cagiran:   { no: 4, kume: 1, icon: "🗿", can: 5, hiz: 44, resim: "elit-cagiran" },
  atilgan:   { no: 5, kume: 0, icon: "🐗", can: 5, hiz: 54, resim: "elit-atilgan" },
  ayna:      { no: 6, kume: 2, icon: "🪞", can: 7, hiz: 46, resim: "elit-ayna" },
  golge:     { no: 7, kume: 2, icon: "🌫", can: 6, hiz: 50, resim: "elit-golge" },
  sifaci:    { no: 8, kume: 1, icon: "💚", can: 4, hiz: 56, resim: "elit-sifaci" },
  totem:     { no: 9, icon: "🗿", can: 5, hiz: 0, resim: "elit-totem", temassiz: true, yardimci: true },
  mini:      { no: 10, icon: "💥", can: 1, hiz: 80, resim: "elit-bolunen-mini", yardimci: true },
};
const ELIT_NO_TUR = {};
for (const k of Object.keys(ELIT_TUR)) ELIT_NO_TUR[ELIT_TUR[k].no] = k;
const ELIT_KUMELER = [["kalkanli", "bolunen", "atilgan"], ["isinlanan", "cagiran", "sifaci"], ["ayna", "golge"]];

// Gösterilen ad ve ipucu (çeviri anahtarları düz yazılı: araclar/anahtarlar.mjs buradan toplar)
function elitAd(tur) {
  switch (tur) {
    case "kalkanli": return t("Kalkanlı");
    case "isinlanan": return t("Işınlanan");
    case "bolunen": return t("Bölünen");
    case "cagiran": return t("Çağıran");
    case "atilgan": return t("Atılgan");
    case "ayna": return t("Aynalı");
    case "golge": return t("Gölge");
    case "sifaci": return t("Şifacı");
    default: return "";
  }
}
function elitIpucu(tur) {
  switch (tur) {
    case "kalkanli": return t("Arkadan vur!");
    case "isinlanan": return t("İşaretten kaç!");
    case "bolunen": return t("Küçüklere dikkat!");
    case "cagiran": return t("Totemi yık!");
    case "atilgan": return t("Çizgiden kaç!");
    case "ayna": return t("Parlarken ateş etme!");
    case "golge": return t("Gölgeye bomba at!");
    case "sifaci": return t("Şifacıyı vur!");
    default: return "";
  }
}

// ---- Belirlenimli yardımcılar ----
function elitRnd(tohum, n) {
  const s = `${tohum}|${n}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function elitAci(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

// Evre işlevleri (saf): döngü içindeki süreden evre. Aynalı: 0 kapalı, 2 uyarı, 1 açık. Gölge: 0 katı, 1 solma uyarısı, 2 görünmez.
const ELIT_AYNA = { kapali: 3.0, uyari: 0.6, acik: 2.5 };
const ELIT_GOLGE = { kati: 3.0, uyari: 0.5, gorunmez: 3.0 };
const ELIT_HIZ = Cekirdek.sabitler.hizOran; // HIZ1: tablodaki hızlar eski değerdir, bu oranla çarpılır
const ELIT_ATILGAN = { bekle: 2.2, hazir: 1.0, atis: 0.7, sersem: 1.2 }; // 0 bekle, 1 hazırlık çizgisi, 2 atılış, 3 sersem
const ELIT_ISINLANAN = { kos: 3.1, isaret: 0.9, sersem: 0.6 };            // 0 koşar, 1 işaret, 3 varış sonrası şaşkın
const ELIT_CAGIRAN = { aralik: 3.5, uyari: 0.5, enCok: 3, toplam: 8 }; // K4: toplam en çok 8 minik
const ELIT_SIFACI = { aralik: 2.0, yaricap: 150, uzak: 220 };
const ELIT_KALKAN = { donus: 1.0, yay: 75 * Math.PI / 180, kirilma: 5 }; // dönüş rad/sn; ön yarım açı; KLK1: kalkan 5 engellemede parçalanır
// KLK2: kalkan vuruldukça çatlar, hasarlı resme geçer, kırılınca parçalara ayrılıp saçılır. Görünüş yalnız `ey` sayacından (kalkanVur) türer:
// yeni ağ alanı yok. kalkanVur 0..5 → hasar resmi (elit-kalkan-h0 sağlam, h1 hafif çatlak, h2 derin çatlak, h3 kırılmak üzere).
const ELIT_KALKAN_KADEME = [0, 1, 1, 2, 3];
const ELIT_KALKAN_OLCEK = 0.5;      // resim pikseli → oyun pikseli (araclar/gorsel_kes.py KALKAN_UZUN: sağlam kalkan 120 px → 60 px)
const ELIT_KALKAN_PARCA = { sayi: 8, enCok: 24, omur: [0.9, 1.4], yercekimi: 360, surtunme: 1.7 }; // parça havuzu: en çok 24, ömrü biter bitmez silinir
const _elitKalkanParca = [];
let _elitKalkanParcaT = 0;
function elitKalkanAz() { return typeof animAzHareket === "function" ? animAzHareket() : !!(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
function elitDongu(c) { let n = 0; for (const k in c) n += c[k]; return n; }
function elitAynaFaz(t) {
  t = t % elitDongu(ELIT_AYNA);
  return t < ELIT_AYNA.kapali ? 0 : t < ELIT_AYNA.kapali + ELIT_AYNA.uyari ? 2 : 1;
}
function elitGolgeFaz(t) {
  t = t % elitDongu(ELIT_GOLGE);
  return t < ELIT_GOLGE.kati ? 0 : t < ELIT_GOLGE.kati + ELIT_GOLGE.uyari ? 1 : 2;
}
function elitAtilganFaz(t) {
  const C = ELIT_ATILGAN; t = t % elitDongu(C);
  return t < C.bekle ? 0 : t < C.bekle + C.hazir ? 1 : t < C.bekle + C.hazir + C.atis ? 2 : 3;
}
function elitIsinlananFaz(t) {
  const C = ELIT_ISINLANAN; t = t % elitDongu(C);
  return t < C.kos ? 0 : t < C.kos + C.isaret ? 1 : 3;
}

// ---- Tür seçimi (tohumlu; her cihaz aynı sonucu bulur) ----
// Yolculukta bölge 1-2 → küme 0, 3-4 → küme 1, 5-6 → küme 2. Küme içinde tohumla sıralanır, aynı bölümde tür tekrarlanmaz.
function elitTurSec(bolum, ulke, bolge) {
  const kume = Math.max(0, Math.min(2, Math.floor((bolge - 1) / 2)));
  const sira = ELIT_KUMELER[kume].slice().sort((a, b) => elitRnd(`${bolum}|${ulke}|${kume}`, a) - elitRnd(`${bolum}|${ulke}|${kume}`, b));
  return sira[(bolge - 1) % 2 % sira.length];
}
// Klasik harita (yolculuk açık değil): bölüm başına bir elit; zorluk bölümle artar
function elitTurKlasik(bolum, ulke) {
  const kume = Math.max(0, Math.min(2, Math.floor((bolum - 1) / 4)));
  const k = ELIT_KUMELER[kume];
  return k[Math.floor(elitRnd(`k|${bolum}|${ulke}`, kume) * k.length) % k.length];
}
// Elit, bölge kotasının yaklaşık %45'inci doğumudur (kota içinde: hayalet sayısı artmaz)
function elitDogumNo(kota) { return Math.max(1, Math.min(kota, Math.round(kota * 0.45))); }

function elitIzinli() {
  if (typeof window !== "undefined" && window.ELIT_KAPALI) return false;
  if (typeof online === "undefined" || !online || !online.mode) return true;
  return online.mode === "host" && !online._elYok;
}
function elitUlke() { return typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-"; }

// Sıradan bir hayaleti elite çevirir (kurucu / tek kişilik)
function elitKur(g, tur, bolum, bolge, ulke) {
  const d = ELIT_TUR[tur];
  if (!d || !g) return g;
  bolum = bolum || game.level || 1;
  const Z = typeof YOLCULUK_AYAR !== "undefined" && YOLCULUK_AYAR.zorluk;
  g.elit = tur;
  g.elSeed = `${bolum}|${ulke == null ? elitUlke() : ulke}|${bolge || 0}|${tur}`;
  g.elk = { t: 0, faz: 0, n: 0 };
  g.maxHp = g.hp = Math.ceil(d.can * (1 + 0.12 * bolum)) + (bolge || 0);
  g.speed = ELIT_HIZ * Math.min(95, d.hiz * (1 + 0.02 * bolum) * (bolge && Z ? Z.hiz(bolge) : 1));
  g.size = 52; g.r = 26;
  g.isShooter = false; g.canShoot = false; delete g.fireRate; delete g.nextShot;
  g._yumusakBas = 0;
  if (tur === "cagiran") elitTotemKur(g);
  elitBanner(tur);
  return g;
}

function elitTotemKur(sahip) {
  const a = elitRnd(sahip.elSeed, "totem") * Math.PI * 2;
  let x = sahip.x + Math.cos(a) * 90, y = sahip.y + Math.sin(a) * 90;
  ({ x, y } = freeSpot(x, y, 22, (px, py, pr) => collidesWalls(px, py, pr) || (typeof collidesWaters === "function" && collidesWaters(px, py, pr))));
  const totem = { x, y, r: 22, size: 44, speed: 0, hp: 5, maxHp: 5, elit: "totem", elSeed: sahip.elSeed + "|t", elk: { t: 0, faz: 0, n: 0 },
    totem: true, temassiz: true, elSahip: kimlik(sahip), nextSound: performance.now() + 4000 };
  game.ghosts.push(totem);
  return totem;
}

// yolculuk.js: bölge doğumundan sonra çağırır (sayaç artırıldıktan sonra, doğan hayalet listenin sonundadır)
function elitDogumKontrol(bolge, ghost) {
  if (!ghost || !elitIzinli() || !game.bolgeDogan || !game.bolgeKota) return false;
  if (game.bolgeDogan[bolge] !== elitDogumNo((game.bolgeKotaIlk || game.bolgeKota)[bolge])) return false;
  elitKur(ghost, elitTurSec(game.level, elitUlke(), bolge), game.level, bolge);
  return true;
}
// Klasik harita: bölüm başına bir elit (25. sn'den sonra, boss gelmeden)
function elitKlasikGuncelle() {
  if (game.levelTimer < (game._elitSonT || 0)) game._klasikElit = false; // yeni bölüm: sayaç sıfırlandı
  game._elitSonT = game.levelTimer;
  if (!elitIzinli() || game._klasikElit || game.bossDefeated || game.levelTimer < 25 || !game.ghosts.length) return;
  const g = game.ghosts.find((o) => !o.isBoss && !o.elit && !o.fromBoss && !o.sunucu); // SRV15
  if (!g) return;
  game._klasikElit = true;
  elitKur(g, elitTurKlasik(game.level, elitUlke()), game.level, 0);
}
function elitSifirla() { if (game) game._klasikElit = false; elitKalkanParcaTemizle(); }

// Kurucu devri: hayaletlerin yapay zekâ alanları yeniden kurulur
function elitHostOl() {
  for (const g of game.ghosts) {
    const d = g.elit && ELIT_TUR[g.elit];
    if (!d) continue;
    g.elk = g.elk || { t: 0, faz: 0, n: 0 };
    g.elSeed = g.elSeed || `${game.level}|${elitUlke()}|${g.bolge || 0}|${g.elit}`;
    if (g.elit === "totem") { g.speed = 0; g.r = 22; g.totem = true; g.temassiz = true; }
    else if (g.elit === "mini") { g.speed = d.hiz * ELIT_HIZ; g.r = 14; }
    else { g.speed = ELIT_HIZ * Math.min(95, d.hiz * (1 + 0.02 * game.level)); g.r = 26; }
  }
}
// Kural elit alanlarını reddetti: bu odada elit yok, canlı elitler sıradan hayalete döner
function elitleriSoy() {
  for (let i = game.ghosts.length - 1; i >= 0; i--) {
    const g = game.ghosts[i];
    if (g.totem) { game.ghosts.splice(i, 1); continue; }
    if (g.elit) { delete g.elit; delete g.elk; g.size = 40; g.r = 22; delete g.temassiz; }
  }
}

// ---- Kurucu: evre makinesi + hareket ----
// game.js hayalet döngüsünden çağrılır; { tx, ty, hiz } ile hareketi değiştirir ya da null (normal kovalama)
function elitHareket(g, hedef, dt, now, hiz) {
  const d = ELIT_TUR[g.elit];
  if (!d) return null;
  const k = g.elk || (g.elk = { t: 0, faz: 0, n: 0 });
  g.temassiz = !!d.temassiz;
  const evre = (f) => { if (f !== k.faz) { k.faz = f; g._elfT = now; return true; } return false; };
  switch (g.elit) {
    case "totem": g.elf = 0; return { hiz: 0 };
    case "kalkanli": {
      if (k.aci === undefined) k.aci = hedef ? Math.atan2(hedef.y - g.y, hedef.x - g.x) : 0;
      if (hedef) {
        const f = elitAci(Math.atan2(hedef.y - g.y, hedef.x - g.x) - k.aci), m = ELIT_KALKAN.donus * dt;
        k.aci += Math.max(-m, Math.min(m, f));
      }
      g.elaci = k.aci; g.elf = 1;
      return null;
    }
    case "atilgan": {
      if (k.aci === undefined) k.aci = 0;
      if (!hedef && k.faz === 0 && k.t >= ELIT_ATILGAN.bekle - 0.01) return null; // hedefsiz atılmaz
      k.t = (k.t + dt) % elitDongu(ELIT_ATILGAN);
      const f = elitAtilganFaz(k.t);
      if (evre(f) && f === 1 && hedef) k.aci = Math.atan2(hedef.y - g.y, hedef.x - g.x); // yön hazırlıkta kilitlenir
      g.elf = f; g.elaci = k.aci;
      if (f === 2) return { tx: g.x + Math.cos(k.aci) * 500, ty: g.y + Math.sin(k.aci) * 500, hiz: 400 * ELIT_HIZ };
      if (f === 1 || f === 3) return { hiz: 0 };
      return null;
    }
    case "isinlanan": {
      if (!hedef && k.faz === 0 && k.t >= ELIT_ISINLANAN.kos - 0.01) return null;
      k.t = (k.t + dt) % elitDongu(ELIT_ISINLANAN);
      const f = elitIsinlananFaz(k.t);
      if (evre(f)) {
        if (f === 1) { // işaret: hedefin yakınında tohumlu bir nokta
          k.mx = undefined;
          const ba = hedef ? hedef : g;
          for (let i = 0; i < 8 && k.mx === undefined; i++) {
            const a = elitRnd(g.elSeed, k.n * 8 + i) * Math.PI * 2;
            const mx = ba.x + Math.cos(a) * 110, my = ba.y + Math.sin(a) * 110;
            const bol = typeof hangiBolge === "function" ? hangiBolge(mx, my) === hangiBolge(g.x, g.y) : true;
            if (bol && mx > 40 && my > 40 && mx < game.worldW - 40 && my < game.worldH - 40 && !collidesWalls(mx, my, g.r) &&
                !(typeof collidesWaters === "function" && collidesWaters(mx, my, g.r))) { k.mx = mx; k.my = my; }
          }
          k.n++;
        } else if (f === 3 && k.mx !== undefined) { // varış
          g.x = k.mx; g.y = k.my; g.itme = null; g.detourTime = 0; g._kacisT = 0; g._bfsUntil = 0; g._bfsHedef = null;
          g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0; g._sikisT = 0;
          if (typeof spawnDeathParticles === "function") spawnDeathParticles(g.x, g.y);
        }
      }
      if (f !== 1 && f !== 3) { g.elmx = undefined; } else if (f === 1) { g.elmx = k.mx; g.elmy = k.my; }
      g.elf = f === 1 && k.mx === undefined ? 0 : f;
      if (f === 1 || f === 3) return { hiz: 0 };
      return null;
    }
    case "ayna": {
      k.t += dt;
      const f = elitAynaFaz(k.t);
      evre(f); g.elf = f;
      return null;
    }
    case "golge": {
      k.t += dt;
      const f = elitGolgeFaz(k.t);
      evre(f); g.elf = f;
      return null;
    }
    case "cagiran": {
      const totemVar = game.ghosts.some((o) => o.totem && o.elSahip === g.id);
      if (!totemVar || (k.n || 0) >= ELIT_CAGIRAN.toplam) { g.elf = 0; return null; } // K4: toplam sınır doldu
      k.t += dt;
      if (k.t >= ELIT_CAGIRAN.aralik) {
        k.t -= ELIT_CAGIRAN.aralik;
        const say = game.ghosts.filter((o) => o.ciragi && o.elSahip === g.id).length;
        if (say < ELIT_CAGIRAN.enCok) elitMinikCagir(g, k);
      }
      g.elf = (k.n || 0) < ELIT_CAGIRAN.toplam && k.t >= ELIT_CAGIRAN.aralik - ELIT_CAGIRAN.uyari ? 1 : 0;
      return null;
    }
    case "sifaci": {
      g.elf = 1;
      k.t += dt;
      if (k.t >= ELIT_SIFACI.aralik) {
        k.t -= ELIT_SIFACI.aralik;
        for (const o of game.ghosts) {
          if (o === g || o.isBoss || o.totem || o.hp <= 0 || o.hp >= o.maxHp) continue;
          if (Math.hypot(o.x - g.x, o.y - g.y) <= ELIT_SIFACI.yaricap) {
            o.hp = Math.min(o.maxHp, o.hp + 1);
            showFloat("+1 💚", o.x, o.y - 30, "#86efac");
          }
        }
      }
      if (hedef) {
        const dx = g.x - hedef.x, dy = g.y - hedef.y, dist = Math.hypot(dx, dy) || 1;
        if (dist < ELIT_SIFACI.uzak) return { tx: g.x + dx / dist * 200, ty: g.y + dy / dist * 200, hiz };
        if (dist < ELIT_SIFACI.uzak + 80) return { hiz: 0 };
      }
      return null;
    }
    default: g.elf = 0; return null;
  }
}

function elitMinikCagir(g, k) {
  const a = elitRnd(g.elSeed, "m" + (k.n++)) * Math.PI * 2;
  let x = g.x + Math.cos(a) * 50, y = g.y + Math.sin(a) * 50;
  ({ x, y } = freeSpot(x, y, 14, (px, py, pr) => collidesWalls(px, py, pr) || (typeof collidesWaters === "function" && collidesWaters(px, py, pr))));
  game.ghosts.push({ x, y, r: 14, size: 26, speed: ELIT_HIZ * Math.min(100, 70 + game.level * 2), hp: 1, maxHp: 1, ciragi: true,
    elSahip: kimlik(g), cikis: 0.5, nextSound: performance.now() + 3000 });
}

// ---- Ölüm: bölünme, totem temizliği, ödül (killGhost, yalnız kurucu / tek kişilik) ----
function elitOlum(g) {
  if (!g.elit) return;
  if (g.elit === "bolunen") {
    for (let i = 0; i < 2; i++) {
      const a = elitRnd(g.elSeed, "b" + i) * Math.PI + i * Math.PI;
      let x = g.x + Math.cos(a) * 26, y = g.y + Math.sin(a) * 26;
      ({ x, y } = freeSpot(x, y, 14, (px, py, pr) => collidesWalls(px, py, pr) || (typeof collidesWaters === "function" && collidesWaters(px, py, pr))));
      const hp = Math.max(1, Math.ceil(g.maxHp / 2));
      const m = { x, y, r: 14, size: 30, speed: Math.min(120 * ELIT_HIZ, g.speed * 1.5), hp, maxHp: hp, elit: "mini", elSeed: g.elSeed + "|m" + i, elk: { t: 0, faz: 0, n: 0 },
        nextSound: performance.now() + 2000 };
      if (g.bolge != null) m.bolge = g.bolge;
      game.ghosts.push(m);
    }
    if (typeof spawnDeathParticles === "function") spawnDeathParticles(g.x, g.y);
  } else if (g.elit === "cagiran") {
    const id = g.id;
    for (let i = game.ghosts.length - 1; i >= 0; i--) if (game.ghosts[i].totem && game.ghosts[i].elSahip === id) game.ghosts.splice(i, 1);
  } else if (g.elit === "totem") {
    showFloat("🗿 ✓", g.x, g.y - 30);
    return;
  }
  if (g.elit === "mini") return;
  // Ödül: yalnızca var olan para ve elmas (yeni kazanım türü yok)
  game.pickups.push({ x: g.x, y: g.y - 6, kind: "para", value: 12 + 4 * g.maxHp });
  game.pickups.push({ x: g.x + 14, y: g.y - 6, kind: "elmas", value: 1 });
  if (game.level >= 4 && elitRnd(g.elSeed, "z") < 0.4) game.pickups.push({ x: g.x - 14, y: g.y - 6, kind: "zumrut", value: 1 });
  if (typeof showToast === "function") showToast(`${ELIT_TUR[g.elit].icon} ${t("ELİT YENİLDİ!")}`);
}

// ---- Mermi süzme (hem kurucu hem istemci; kalkan/yansıma/görünmezlik) ----
// Dönüş: { k: "" | "gec" | "blok" | "yansit", c: hasar çarpanı }
function elitMermiKarar(g, p, now) {
  const r = { k: "", c: 1 };
  switch (g.elit) {
    case "kalkanli": {
      if ((g.kalkanVur || 0) >= ELIT_KALKAN.kirilma) break; // KLK1: kalkan kırıldı, her yönden vurulur
      const a = Math.atan2(p.y - g.y, p.x - g.x);
      if (Math.abs(elitAci(a - (g.elaci || 0))) < ELIT_KALKAN.yay) r.k = "blok";
      break;
    }
    case "ayna": if (g.elf === 1) r.k = "yansit"; break;
    case "golge": if (g.elf === 2) r.k = "gec"; break;
    case "atilgan": if (g.elf === 3) r.c = 2; break;
  }
  return r;
}
// Süzme sonucunun uygulanması: söner (kıvılcım) ya da yansır (kurucuda düşman mermisi, istemcide olay)
// KLK1: kalkanlı hayaletin kalkanı her engellemede çatlar, ELIT_KALKAN.kirilma'ncı engellemede parçalanır
// KLK2: her engelleme kademesinin kendi sesi vardır (kalkanVurus1..4, kırılmada kalkanKirilma; her biri 3 sürüm, sürümü ses katmanı seçer)
function elitKalkanSes(kv) {
  if (typeof audio === "undefined" || !audio) return false;
  const ad = kv >= ELIT_KALKAN.kirilma ? "kalkanKirilma" : "kalkanVurus" + Math.max(1, Math.min(4, kv));
  if (typeof audio[ad] === "function") { audio[ad](); return true; }
  return false;
}
function elitKalkanVurus(g) {
  if (g.elit !== "kalkanli" || (g.kalkanVur || 0) >= ELIT_KALKAN.kirilma) return false;
  g.kalkanVur = (g.kalkanVur || 0) + 1;
  g._kalkanSars = performance.now();
  if (g.kalkanVur >= ELIT_KALKAN.kirilma) { elitKalkanKirildi(g); return true; }
  elitKalkanKivilcim(g, g.kalkanVur);
  return elitKalkanSes(g.kalkanVur);
}
// KLK2: çatlayan kalkandan kıvılcım ve küçük ahşap kırıntıları (kademe arttıkça çoğalır; az harekette azalır)
function elitKalkanKivilcim(g, kv) {
  if (typeof game === "undefined" || !game || !game.particles) return;
  const a = g.elaci || 0, bx = g.x + Math.cos(a) * 36, by = g.y + Math.sin(a) * 36 - 2, az = elitKalkanAz();
  const nk = az ? 2 : 3 + kv * 2, nr = az ? 1 : kv + 1;
  for (let i = 0; i < nk; i++) {
    const t = elitRnd(`${Math.round(g.x)}|${Math.round(g.y)}|kv${kv}`, i) * Math.PI * 2, v = 90 + 90 * elitRnd(`${kv}|kk`, i);
    game.particles.push({ x: bx, y: by, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 30, life: 0.35, color: i % 2 ? "#fde68a" : "#f8fafc" });
  }
  for (let i = 0; i < nr; i++) {
    const t = elitRnd(`${Math.round(g.y)}|${Math.round(g.x)}|kr${kv}`, i) * Math.PI * 2, v = 60 + 70 * elitRnd(`${kv}|kr`, i);
    game.particles.push({ x: bx, y: by, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 20, life: 0.55, color: i % 2 ? "#b45309" : "#d97706" });
  }
}
function elitKalkanKirildi(g) {
  const a = g.elaci || 0, bx = g.x + Math.cos(a) * 36, by = g.y + Math.sin(a) * 36 - 2;
  const resimli = elitKalkanParcalariAc(g, bx, by, a);
  if (!resimli) { // yedek (resimler yüklenmediyse): KLK1'in 16 renkli parçacığı
    for (let i = 0; i < 16; i++) {
      const t = elitRnd(`${Math.round(g.x)}|${Math.round(g.y)}|kk`, i) * Math.PI * 2, v = 80 + 120 * elitRnd(`${i}|kh`, i);
      game.particles.push({ x: bx, y: by, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 40, life: 0.6, color: i % 3 ? "#93c5fd" : "#e2e8f0" });
    }
  }
  if (!elitKalkanSes(ELIT_KALKAN.kirilma) && typeof audio !== "undefined" && audio.zirhDus) audio.zirhDus();
}
// KLK2: kırık kalkan parçaları (kalkan-parca-1..8) fizikle saçılır: hız, dönme, yerçekimi, sürtünme, solma. Resimlerden biri yoksa false (yedek çalışır).
function elitKalkanParcalariAc(g, bx, by, a) {
  if (typeof gorsel !== "function") return false;
  const imgler = [];
  for (let n = 1; n <= ELIT_KALKAN_PARCA.sayi; n++) { const im = gorsel("kalkan-parca-" + n); if (!im) return false; imgler.push(im); }
  const az = elitKalkanAz(), tohum = `${Math.round(g.x)}|${Math.round(g.y)}|kp`;
  for (let i = 0; i < imgler.length; i++) {
    const t = (i / imgler.length) * Math.PI * 2 + (elitRnd(tohum, i) - 0.5) * 0.7;
    const omur = ELIT_KALKAN_PARCA.omur[0] + (ELIT_KALKAN_PARCA.omur[1] - ELIT_KALKAN_PARCA.omur[0]) * elitRnd(tohum, i + 40);
    const hiz = 120 + 130 * elitRnd(tohum, i + 20), donme = (elitRnd(tohum, i + 60) < 0.5 ? -1 : 1) * (4 + 5 * elitRnd(tohum, i + 80));
    const yari = 14 + 14 * elitRnd(tohum, i + 100);
    _elitKalkanParca.push(az
      // az hareket: yerinde belirir, kıpırdamaz, kısa sürede solar (uçuş, dönme, yerçekimi yok)
      ? { im: imgler[i], x: bx + Math.cos(t) * yari, y: by + Math.sin(t) * yari, vx: 0, vy: 0, r: elitRnd(tohum, i + 120) * Math.PI * 2, vr: 0, yas: 0, omur: 0.6, g: 0 }
      : { im: imgler[i], x: bx, y: by, vx: Math.cos(t) * hiz, vy: Math.sin(t) * hiz - 70, r: a + elitRnd(tohum, i + 120) * 0.6, vr: donme, yas: 0, omur, g: ELIT_KALKAN_PARCA.yercekimi });
  }
  while (_elitKalkanParca.length > ELIT_KALKAN_PARCA.enCok) _elitKalkanParca.shift();
  _elitKalkanParcaT = performance.now();
  // küçük kırıntılar parçacık sisteminden
  for (let i = 0; i < (az ? 3 : 8); i++) {
    const t = elitRnd(`${tohum}|k`, i) * Math.PI * 2, v = 70 + 120 * elitRnd(`${tohum}|v`, i);
    game.particles.push({ x: bx, y: by, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 40, life: 0.5, color: i % 2 ? "#b45309" : "#cbd5e1" });
  }
  return true;
}
function elitKalkanParcaTemizle() { _elitKalkanParca.length = 0; }
function elitKalkanParcaSay() { return _elitKalkanParca.length; }
// Parçaları ilerletir ve çizer (oyun duraklatılmışsa dondurur; kare süresi 50 ms ile sınırlı). Süresi dolan parça silinir.
function elitKalkanParcaCiz(ctx, now) {
  if (!_elitKalkanParca.length) return;
  const dt = (typeof game !== "undefined" && game && game.paused) ? 0 : Math.min(0.05, Math.max(0, (now - _elitKalkanParcaT) / 1000));
  _elitKalkanParcaT = now;
  const sd = Math.exp(-ELIT_KALKAN_PARCA.surtunme * dt);
  for (let i = _elitKalkanParca.length - 1; i >= 0; i--) {
    const p = _elitKalkanParca[i];
    p.yas += dt;
    if (p.yas >= p.omur) { _elitKalkanParca.splice(i, 1); continue; }
    p.vy += p.g * dt; p.vx *= sd; p.vy *= sd;
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.vr *= sd;
    const f = p.yas / p.omur, alfa = f < 0.6 ? 1 : Math.max(0, 1 - (f - 0.6) / 0.4);
    const w = (p.im.naturalWidth || p.im.width) * ELIT_KALKAN_OLCEK, h = (p.im.naturalHeight || p.im.height) * ELIT_KALKAN_OLCEK;
    ctx.save(); ctx.globalAlpha = alfa; ctx.translate(p.x, p.y); ctx.rotate(p.r);
    ctx.drawImage(p.im, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}
// KLK2: kalkandaki ince çatlak parıltısı (kodla): kademe arttıkça çatlak sayısı artar, vuruşta parlar. Çatlaklar kalkanın kendi
// koordinatında belirlenimlidir (aynı hayalet hep aynı çatlakları taşır).
function elitKalkanCatlakCiz(ctx, bx, by, kv, g, now, sars) {
  if (kv < 1) return;
  const az = elitKalkanAz(), tohum = `${Math.round(g.elSeed || 0)}|ck`, nc = Math.min(6, 1 + kv);
  const nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260 + kv);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let c = 0; c < nc; c++) {
    let ang = elitRnd(tohum, c) * Math.PI * 2, x = bx + Math.cos(ang) * 5, y = by + Math.sin(ang) * 5;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      ang += (elitRnd(tohum, c * 10 + k + 20) - 0.5) * 1.1;
      const uz = 6 + 4 * elitRnd(tohum, c * 10 + k + 40);
      x += Math.cos(ang) * uz; y += Math.sin(ang) * uz; ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.18 + 0.12 * nabiz + 0.6 * sars})`; ctx.lineWidth = 1.2 + 1.6 * sars;
    ctx.stroke();
  }
  ctx.restore();
}
// KLK2: kalkan resmi: hasar kademesine göre (ey sayacından), kademe değişince 140 ms çapraz geçiş; resim yoksa eski tek resim, o da yoksa daire
function elitKalkanResimCiz(ctx, g, bx, by, kv, now) {
  const kad = ELIT_KALKAN_KADEME[Math.min(kv, ELIT_KALKAN_KADEME.length - 1)], box = 136 * ELIT_KALKAN_OLCEK, az = elitKalkanAz();
  if (g._kKad !== kad) { g._kKadOnce = g._kKad; g._kKad = kad; g._kKadT = now; }
  const key = (k) => `elit-kalkan-h${k}`, f = az ? 1 : Math.min(1, (now - (g._kKadT || 0)) / 140);
  if (!gorsel(key(kad))) return false;
  if (f < 1 && g._kKadOnce !== undefined && gorsel(key(g._kKadOnce))) gorselKutuya(ctx, key(g._kKadOnce), bx - box / 2, by - box / 2, box, box);
  const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (g._kKadOnce !== undefined ? f : 1);
  gorselKutuya(ctx, key(kad), bx - box / 2, by - box / 2, box, box);
  ctx.globalAlpha = a0;
  return true;
}
function elitMermiSondur(g, p, k) {
  const kademeSesi = k === "blok" && elitKalkanVurus(g); // KLK2: kademenin kendi sesi çaldıysa genel vuruş sesi çalmaz
  game.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.25, color: k === "yansit" ? "#e5e7eb" : "#93c5fd" });
  for (let i = 0; i < 6; i++) {
    const a = elitRnd(`${Math.round(p.x)}|${Math.round(p.y)}`, i) * Math.PI * 2;
    game.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.3, color: k === "yansit" ? "#ffffff" : "#60a5fa" });
  }
  if (!kademeSesi && typeof audio !== "undefined" && audio.hit) audio.hit();
  if (k !== "yansit") return;
  const now = performance.now();
  if (now - (g._yansitSon || 0) < 400) return;
  g._yansitSon = now;
  if (typeof online !== "undefined" && online.mode === "client") {
    if (typeof g._idx === "number") online.pendingEvents.push({ type: "yansit", x: Math.round(g.x), y: Math.round(g.y), gi: g._idx, by: online.uid });
  } else {
    elitYansitMermisi(g, game.player.x, game.player.y);
  }
}
function elitYansitMermisi(g, hx, hy) {
  const a = Math.atan2(hy - g.y, hx - g.x), sp = 170;
  game.enemyProjectiles.push({ x: g.x, y: g.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 3, isBoss: false, yansima: true });
}
// Kurucu: istemcinin "yansit" olayı
function elitYansitOlayi(ev) {
  const g = typeof hayaletBul === "function" ? hayaletBul(ev.gi) : null;
  if (!g || g.elit !== "ayna" || g.elf !== 1) return;
  const now = performance.now();
  if (now - (g._yansitSon || 0) < 400) return;
  g._yansitSon = now;
  const rp = online.remotePlayers && online.remotePlayers[ev.by];
  const hx = rp && Number.isFinite(rp.x) ? rp.x : game.player.x, hy = rp && Number.isFinite(rp.y) ? rp.y : game.player.y;
  elitYansitMermisi(g, hx, hy);
}
// Otomatik hedef bunu atlar (gölge görünmezken hedef olmaz)
function elitHedefDisi(g) { return g.elit === "golge" && g.elf === 2; }

// ---- Ağ: kurucu paketler, istemci uygular ----
function elitPaketle(g, o) {
  const d = ELIT_TUR[g.elit];
  if (!d) return;
  o.el = d.no; o.ef = g.elf || 0;
  if (g.elit === "kalkanli" || g.elit === "atilgan") o.ex = Math.round((g.elaci || 0) * 100);
  if (g.elit === "kalkanli" && g.kalkanVur) o.ey = g.kalkanVur; // KLK1: kalkan sayacı (kalkanlıda ey boş; kural değişmez)
  else if (g.elit === "isinlanan" && Number.isFinite(g.elmx)) { o.ex = Math.round(g.elmx); o.ey = Math.round(g.elmy); }
}
function elitIstemciUygula(g, s) {
  const tur = Number.isFinite(s.el) ? ELIT_NO_TUR[s.el] : null;
  if (!tur) { if (g.elit) { delete g.elit; delete g.temassiz; delete g.totem; } return; }
  const d = ELIT_TUR[tur], yeni = g.elit !== tur;
  g.elit = tur; g.totem = tur === "totem"; g.temassiz = !!d.temassiz;
  if (g.elf !== (s.ef || 0)) g._elfT = performance.now();
  g.elf = s.ef || 0;
  if (tur === "kalkanli" || tur === "atilgan") g.elaci = (s.ex || 0) / 100;
  if (tur === "kalkanli" && (s.ey || 0) > (g.kalkanVur || 0)) { // KLK1: kurucunun sayacı; istemcinin kendi engellemesi de sayılır (büyük olan)
    const kirildi = s.ey >= ELIT_KALKAN.kirilma && (g.kalkanVur || 0) < ELIT_KALKAN.kirilma;
    g.kalkanVur = Math.min(ELIT_KALKAN.kirilma, s.ey);
    if (kirildi) elitKalkanKirildi(g);
    else { g._kalkanSars = performance.now(); elitKalkanKivilcim(g, g.kalkanVur); elitKalkanSes(g.kalkanVur); } // KLK2: başkasının vuruşu da çatlatır ve ses verir
  }
  g.elmx = tur === "isinlanan" && Number.isFinite(s.ex) ? s.ex : undefined;
  g.elmy = tur === "isinlanan" && Number.isFinite(s.ey) ? s.ey : undefined;
  if (tur === "totem") g.r = 22;
  else if (tur === "mini") g.r = 14;
  else g.r = 26;
  if (yeni && !d.yardimci) elitBanner(tur);
}

// ---- Çizim ----
// KAR2: Dünya Turu'nda sekiz elit türün (totem ve bölünenin küçüğü hariç) o ülkeye özel resmi (elit-<tür>-<kod küçük>); resim listede yoksa ya da henüz
// yüklenmediyse (gorsel() ülkenin resimlerini tembel yükler) genel resim. Klasik oyunda hiç ülke resmi istenmez. Ağ paketine alan eklenmez: ülke kodu zaten bilinir.
function elitResimAnahtari(g) {
  const d = g.elit && ELIT_TUR[g.elit];
  if (!d) return null;
  if (!d.yardimci && typeof game !== "undefined" && game.dunyaTuru && typeof olumUlkeKodu === "function") {
    const kod = olumUlkeKodu();
    const k = kod ? `${d.resim}-${kod.toLowerCase()}` : null;
    if (k && typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[k] && typeof gorsel === "function" && gorsel(k)) return k;
  }
  return d.resim;
}
function elitAlfa(g) {
  if (g.elit !== "golge") return 1;
  const now = performance.now();
  if (g.elf === 2) return 0.04;
  if (g.elf === 1) return 1 - 0.96 * Math.min(1, (now - (g._elfT || now)) / (ELIT_GOLGE.uyari * 1000));
  return 1;
}
function elitGorunur(g, pay = 200) {
  const c = game.camera;
  return g.x > c.x - pay && g.x < c.x + game.W + pay && g.y > c.y - pay && g.y < c.y + game.H + pay;
}
// Hayaletlerin altında: şifa halkası, ışınlanma işareti, atılış çizgisi, gölge, totem bağı
function elitAltCiz(ctx) {
  if (!game || !game.ghosts) return;
  const now = performance.now();
  for (const g of game.ghosts) {
    if (!g.elit || !elitGorunur(g)) continue;
    if (g.elit === "sifaci") {
      const R = ELIT_SIFACI.yaricap;
      const gr = ctx.createRadialGradient(g.x, g.y + 10, R * 0.2, g.x, g.y + 10, R);
      gr.addColorStop(0, "rgba(74, 222, 128, 0.05)"); gr.addColorStop(1, "rgba(74, 222, 128, 0.26)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(g.x, g.y + 10, R, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.strokeStyle = "rgba(134, 239, 172, 0.9)"; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -now / 60;
      ctx.beginPath(); ctx.arc(g.x, g.y + 10, R, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    } else if (g.elit === "isinlanan" && g.elf === 1 && Number.isFinite(g.elmx)) {
      const nb = 1 + 0.08 * Math.sin(now / 90), w = 130 * nb, h = w * 0.75;
      ctx.save(); ctx.globalAlpha = 0.9;
      if (!gorselKutuya(ctx, "elit-isaret", g.elmx - w / 2, g.elmy - h / 2, w, h)) {
        ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(g.elmx, g.elmy, 50 * nb, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([8, 8]); ctx.strokeStyle = "rgba(232, 121, 249, 0.6)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.elmx, g.elmy); ctx.stroke(); ctx.restore();
    } else if (g.elit === "atilgan" && g.elf === 1) {
      const L = 420, W = 44, a = g.elaci || 0, p = 0.5 + 0.5 * Math.sin(now / 70);
      ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(a);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + 0.22 * p})`; ctx.fillRect(0, -W / 2, L, W);
      ctx.strokeStyle = `rgba(254, 202, 202, ${0.6 + 0.3 * p})`; ctx.lineWidth = 3; ctx.strokeRect(0, -W / 2, L, W);
      ctx.fillStyle = "rgba(254, 226, 226, 0.85)";
      for (let x = 40; x < L; x += 70) { ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + 18, 0); ctx.lineTo(x, 10); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    } else if (g.elit === "golge" && g.elf >= 1) {
      ctx.save(); ctx.fillStyle = `rgba(30, 20, 60, ${g.elf === 2 ? 0.55 : 0.3})`;
      ctx.beginPath(); ctx.ellipse(g.x, g.y + 22, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
      if (g.elf === 2) { ctx.strokeStyle = "rgba(167, 139, 250, 0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(g.x, g.y + 22, 30 + 5 * Math.sin(now / 160), 9, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    } else if (g.elit === "cagiran") {
      const totem = game.ghosts.find((o) => o.totem && o.elSahip === g.id);
      if (totem) {
        ctx.save(); ctx.strokeStyle = `rgba(192, 132, 252, ${g.elf === 1 ? 0.9 : 0.35})`; ctx.lineWidth = g.elf === 1 ? 4 : 2; ctx.setLineDash([6, 8]);
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(totem.x, totem.y); ctx.stroke(); ctx.restore();
      }
    }
  }
}
// Hayaletlerin üstünde: kalkan, ayna parlaması
function elitUstCiz(ctx) {
  if (!game || !game.ghosts) return;
  const now = performance.now();
  for (const g of game.ghosts) {
    if (!g.elit || !elitGorunur(g)) continue;
    if (g.elit === "kalkanli") {
      const kv = g.kalkanVur || 0;
      if (kv >= ELIT_KALKAN.kirilma) continue; // KLK1: kırık kalkan çizilmez
      const sars = Math.max(0, 1 - (now - (g._kalkanSars || 0)) / 180), ti = elitKalkanAz() ? 0 : sars * 3 * Math.sin(now / 18);
      const a = g.elaci || 0, bx = g.x + Math.cos(a) * 36 + ti, by = g.y + Math.sin(a) * 36 - 2;
      ctx.save();
      // KLK2: hasar resimleri varsa görünüş onlardan (hafif solma), yoksa KLK1'in tek resmi kademe kademe soluklaşır (5'te kırılır)
      const kademeResmi = typeof gorsel === "function" && !!gorsel(`elit-kalkan-h${ELIT_KALKAN_KADEME[Math.min(kv, 4)]}`);
      ctx.globalAlpha = kademeResmi ? 1 - 0.03 * kv : 1 - 0.13 * kv;
      if (!(kademeResmi && elitKalkanResimCiz(ctx, g, bx, by, kv, now)) && !gorselKutuya(ctx, "elit-kalkan", bx - 30, by - 30, 60, 60)) {
        ctx.fillStyle = "#64748b"; ctx.beginPath(); ctx.arc(bx, by, 28, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      elitKalkanCatlakCiz(ctx, bx, by, kv, g, now, Math.max(0, 1 - (now - (g._kalkanSars || 0)) / 350));
      ctx.strokeStyle = "rgba(147, 197, 253, 0.8)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(g.x, g.y - 2, 44, a - ELIT_KALKAN.yay, a + ELIT_KALKAN.yay); ctx.stroke();
      ctx.restore();
    } else if (g.elit === "ayna" && g.elf >= 1) {
      const ac = g.elf === 1, titre = g.elf === 2 ? (Math.floor(now / 70) % 2 ? 1 : 0.35) : 1;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const R = 54, gr = ctx.createRadialGradient(g.x, g.y - 2, 8, g.x, g.y - 2, R);
      gr.addColorStop(0, `rgba(255,255,255,${(ac ? 0.55 : 0.3) * titre})`); gr.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(g.x, g.y - 2, R, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = `rgba(241, 245, 249, ${(ac ? 0.95 : 0.6) * titre})`; ctx.lineWidth = ac ? 4 : 2;
      ctx.beginPath(); ctx.arc(g.x, g.y - 2, 40 + (ac ? 3 * Math.sin(now / 100) : 0), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (g.elit === "cagiran" && g.elf === 1) {
      ctx.save(); ctx.strokeStyle = "rgba(192, 132, 252, 0.9)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(g.x, g.y - 2, 36 + 6 * Math.sin(now / 60), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  elitKalkanParcaCiz(ctx, now); // KLK2: kırık kalkan parçaları
}

// ---- Doğuş bandı (ad + simge + tek satır ipucu) ----
let _elitBantZamani = 0;
// DON2: bandın biçim sayfası ve öğesi sayfa açılırken bir kez kurulur. Eskiden ilk elit doğduğu KAREDE belgeye yeni bir
// biçim sayfası ekleniyor (tarayıcı bütün sayfanın biçimini baştan hesaplar) ve hemen ardından yerleşim zorlanıyordu:
// her oyunda ilk elitte belirgin bir takılma. Kurulamazsa (belge henüz yok) elitBanner ilk çağrıda yine kurar.
function elitBantKur() {
  if (typeof document === "undefined" || !document.head || !document.body) return null;
  if (!document.getElementById("elit-bant-stil")) {
    const st = document.createElement("style");
    st.id = "elit-bant-stil";
    st.textContent = `#elit-bant{position:fixed;top:calc(78px + env(safe-area-inset-top,0px));inset-inline:12px;margin-inline:auto;width:max-content;max-width:calc(100vw - 24px);
    z-index:30;pointer-events:none;display:flex;align-items:center;gap:10px;padding:8px 16px;border-radius:999px;color:#fff;font:800 15px Nunito,"Baloo Bhaijaan 2",sans-serif;
    background:linear-gradient(90deg,rgba(124,58,237,.94),rgba(190,24,93,.94));border:2px solid #fde047;box-shadow:0 4px 16px rgba(0,0,0,.45);
    opacity:0;transform:translateY(-12px);transition:opacity .25s,transform .25s}
    #elit-bant.show{opacity:1;transform:none}
    #elit-bant .eb-ik{font-size:26px;line-height:1}#elit-bant .eb-ip{font-weight:700;font-size:13px;opacity:.92}
    @media (prefers-reduced-motion:reduce){#elit-bant{transition:none}}`;
    document.head.appendChild(st);
  }
  let el = document.getElementById("elit-bant");
  if (!el) { el = document.createElement("div"); el.id = "elit-bant"; el.setAttribute("role", "status"); (document.getElementById("bld-yigin") || document.body).appendChild(el); }
  return el;
}
try { elitBantKur(); } catch (e) { /* belge hazır değil: ilk bantta kurulur */ }
function elitBanner(tur) {
  const d = ELIT_TUR[tur];
  if (!d || d.yardimci || typeof document === "undefined") return;
  const now = performance.now();
  if (now - _elitBantZamani < 600) return;
  _elitBantZamani = now;
  const el = elitBantKur();
  if (!el) return;
  el.innerHTML = "";
  const ik = document.createElement("span"); ik.className = "eb-ik"; ik.textContent = d.icon;
  const ad = document.createElement("span"); ad.className = "eb-ad"; ad.textContent = `${t("⚔ ELİT")}: ${elitAd(tur)}`;
  const ip = document.createElement("span"); ip.className = "eb-ip"; ip.textContent = elitIpucu(tur);
  el.append(ik, ad, ip);
  // DON2: geçişin başlaması için yerleşim zorlanmaz (void el.offsetWidth oyun karesinde eşzamanlı yerleşimdi);
  // "show" bir sonraki karede eklenir, tarayıcı gizli hâli arada kendisi hesaplamış olur.
  const goster = () => el.classList.add("show");
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(goster); else goster();
  clearTimeout(elitBanner._z);
  elitBanner._z = setTimeout(() => el.classList.remove("show"), 2800);
  if (typeof audio !== "undefined" && audio.bigGhost) { try { audio.bigGhost(game.player ? game.player.x : 0, game.player ? game.player.y : 0, false); } catch (e) { /* ses yok */ } }
}
