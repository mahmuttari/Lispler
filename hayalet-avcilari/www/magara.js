/* ============================================================
   HAYALET AVCILARI — MAĞARALAR (MGR1)
   Kullanıcı (20 Aralık 2026): "Bazen bazı bölümlerde mağaralar olsun. Mağaraya girince farklı bir yere geçiş yapılsın. Mağara
   içindeki hayaletleri temizlesin. Orada ganimetler bulsun."
   - MAGARA.ILK. bölümden başlayıp her MAGARA.ARALIK bölümde (Dünya Turu'nda aynı sıra numarası) haritada bir mağara ağzı durur.
   - Ağzın önünde GIRIS_SURE sn durunca kararma perdesiyle mağaranın iç dünyasına geçilir; dış dünya saklanır, çıkışta geri konur.
   - İçeride 3 hayalet dalgası, sonra tek büyük mağara bekçisi. Temizlenince hazine sandığı belirir; açılınca çıkış açılır.
   - Dokununca kırılan hazine yığınları para (biri ayrıca elmas) düşürür. Erken çıkış serbest ama temizlenmeyen mağara baştan başlar.
   - Yalnız çevrimdışı (online.mode doluysa hiçbir şey yapılmaz). Rastgelelik yok: tohum yolculukRastgele ile.
   - Görseller: mag-ic-<tur>, mag-agiz-<tur>, mag-kaya-<tur>, mag-hazine-<tur>, mag-hazine-kirik; yoksa kod yedeği.
   ============================================================ */

const MAGARA = {
  ILK: 3, ARALIK: 3,          // 3, 6, 9, 12 … bölümlerde bir mağara ağzı (Dünya Turu'nda aynı sıra numarası)
  W: 1920, H: 1280,           // mağara iç dünyasının boyu (iç resim 1536x1024ün 1,25 katı; tünel avcıya göre ölçülü)
  OVAL: { cx: 0.5, cy: 0.5, rx: 0.43, ry: 0.37 }, // yürünebilir oval (dünya boyuna oran; ChatGPT iç resimlerinin zemin ovaline göre ölçüldü)
  AGIZ_BOY: 230,              // ağız resminin dünyadaki uzun kenarı (px)
  GIRIS_YARICAP: 46, GIRIS_SURE: 1.0, // ağzın önündeki noktaya bu kadar yakın bu kadar sn durunca girilir
  PERDE: 0.55,                // sn, kararma geçişi (az harekette 0)
  CIKIS_YARICAP: 60, CIKIS_ERKEN: 3, // tünel noktası; erken çıkış girişten 3 sn sonra serbest
  DALGA: [3, 5, 7],           // 3 dalga; dalga i için DALGA[i] (= 3 + i*2) + floor(level/3) hayalet (en çok DALGA_EN_COK)
  DALGA_EN_COK: 9,
  DALGA_ARA: 1.2,             // sn, bir dalgada iki doğum arası
  DALGA_BEKLE: 1.5,           // sn, iki dalga arası
  BEKCI_CAN: (L) => 10 + 2 * L, // son dalganın sonunda tek büyük "mağara bekçisi" (isBoss DEĞİL)
  KAYA: 5,                    // iç oval içinde 5 kaya sütunu
  HAZINE: 4,                  // 4 kırılan hazine yığını (dokununca kırılır)
  HAZINE_PARA: (L) => 6 + L,  // yığın başına 3 para pikabı, her biri bu değer; yığınlardan biri ayrıca 1 elmas
};

const MAGARA_TURLER = ["kristal", "buz", "lav", "maden", "orman"];
// kod yedeği renkleri: taş (dış), zemin (oval), vurgu (elmaslar)
const MAGARA_RENK = {
  kristal: { tas: "#1e1533", zemin: "#4c3d6e", vurgu: "#c084fc" },
  buz: { tas: "#0f2333", zemin: "#5b8bb0", vurgu: "#bae6fd" },
  lav: { tas: "#2a0f0a", zemin: "#5c2c1c", vurgu: "#f97316" },
  maden: { tas: "#1f1a14", zemin: "#5a4a36", vurgu: "#facc15" },
  orman: { tas: "#0f1f14", zemin: "#3d5c34", vurgu: "#86efac" },
};
// mağaraya girerken saklanıp yeni boş diziyle değiştirilen dünya alanları
const MAGARA_DIZILER = ["walls", "waters", "spikes", "lavas", "kopruler", "_kopruSular", "kopruAcik", "timsahlar", "calilar", "_caliSular",
  "baliklar", "ghosts", "pickups", "projectiles", "enemyProjectiles", "effects", "yuvalar", "sandiklar"];
const MAGARA_ALANLAR = ["worldW", "worldH", ...MAGARA_DIZILER, "ev", "_yolculukDuzen", "_yolculukDonatilar"];

let _mag = null; // { anahtar, oyuncu, agiz, temiz, ilerleme, ic, perde, ipucu, uzaklas }

// ---- Yardımcılar ----
function magaraKapali() { return typeof online === "object" && online && !!online.mode; }
function magaraIcinde() { return !!(_mag && _mag.ic); }
function magaraPerdede() { return !!(_mag && _mag.perde); } // game.js: perdede avcı yürümez, hedeflenmez
function magaraBolumSayisi(lv) { return lv >= MAGARA.ILK && (lv - MAGARA.ILK) % MAGARA.ARALIK === 0; }
function magaraOyunBasi() { _mag = null; } // içerideysek dünyayı geri yüklemeden at: yeni oyun dünyayı kendisi kurar

function magaraT(m, d) {
  if (typeof t === "function") return t(m, d);
  return d ? Object.keys(d).reduce((s, k) => s.split("{" + k + "}").join(d[k]), m) : m;
}
function magaraToast(m, d) { if (typeof showToast === "function") showToast(magaraT(m, d)); }
function magaraSes(ad) { if (typeof audio === "object" && audio && typeof audio[ad] === "function") audio[ad](); }
function magaraGorsel(k) {
  const g = typeof gorsel === "function" ? gorsel(k) : null;
  return g && g.naturalWidth ? g : null;
}
function magaraBos(x, y, r) {
  const s = typeof freeSpot === "function" ? freeSpot(x, y, r) : null;
  return s && Number.isFinite(s.x) ? s : { x, y };
}

function magaraAnahtar() {
  const ulke = typeof turUlkesi === "function" && turUlkesi() && typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  return `${game.level}|${game.dunyaTuru ? 1 : 0}|${ulke}`;
}

// Belirlenimli [0,1): bölüm + ülke + anahtar
function magaraRastgele(anahtar) {
  const ulke = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  if (typeof yolculukRastgele === "function") return yolculukRastgele(game.level || 0, ulke, 77, anahtar);
  let h = 2166136261;
  const s = `${game.level}|${ulke}|${anahtar}`;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h / 4294967296;
}

function magaraTurSec() {
  const u = typeof turUlkesi === "function" ? turUlkesi() : null;
  if (u) {
    const a = u.aile;
    if (a === "K" || a === "KA") return "buz";
    if (a === "DA" || a === "LA") return "lav";
    if (a === "KS" || a === "KP" || a === "SH") return "maden";
    if (a === "SV" || a === "GA" || a === "GDA") return "orman";
    return "kristal";
  }
  const i = typeof LEVEL_THEMES !== "undefined" && typeof getTheme === "function" ? LEVEL_THEMES.indexOf(getTheme()) : -1;
  return ["kristal", "orman", "maden", "buz", "lav", "kristal"][i] || "kristal";
}

function magaraOval() {
  const O = MAGARA.OVAL;
  return { cx: MAGARA.W * O.cx, cy: MAGARA.H * O.cy, rx: MAGARA.W * O.rx, ry: MAGARA.H * O.ry };
}

// Saf: ovalin dışını dolduran 24 px'lik yatay şeritler (bandın ovale en dar yeri kullanılır, boşluk kalmaz)
function magaraDuvarlar(W, H, O) {
  const cx = W * O.cx, cy = H * O.cy, rx = W * O.rx, ry = H * O.ry, B = 24, out = [];
  for (let y = 0; y < H; y += B) {
    const h = Math.min(B, H - y);
    const dy = Math.max(Math.abs(y - cy), Math.abs(y + h - cy));
    if (dy >= ry) { out.push({ x: 0, y, w: W, h }); continue; }
    const yar = rx * Math.sqrt(1 - (dy / ry) * (dy / ry));
    const xl = Math.floor(cx - yar), xr = Math.ceil(cx + yar);
    out.push({ x: 0, y, w: xl, h }, { x: xr, y, w: W - xr, h });
  }
  return out;
}

function magaraDalgaSayi(i, L) { return Math.min(MAGARA.DALGA_EN_COK, MAGARA.DALGA[i] + Math.floor(L / 3)); }

// ---- Kurulum (dışarıdayken, anahtar değişince) ----
function magaraKur() {
  _mag = { anahtar: magaraAnahtar(), oyuncu: game.player, agiz: null, temiz: false, ilerleme: 0, ic: null, perde: null, ipucu: false, uzaklas: false };
  if (!magaraBolumSayisi(game.level || 0) || typeof totemYerBul !== "function") return _mag;
  const W = game.worldW, H = game.worldH;
  let yer = null;
  for (const [fx, fy] of [[0.5, 0.3], [0.35, 0.7], [0.65, 0.7]]) { yer = totemYerBul(W * fx, H * fy, 70); if (yer) break; }
  if (!yer) return _mag;
  const tur = magaraTurSec(), g = magaraGorsel(`mag-agiz-${tur}`);
  let w = 230, h = 190;
  if (g) {
    if (g.naturalWidth >= g.naturalHeight) { w = MAGARA.AGIZ_BOY; h = w * g.naturalHeight / g.naturalWidth; }
    else { h = MAGARA.AGIZ_BOY; w = h * g.naturalWidth / g.naturalHeight; }
  }
  const nokta = magaraBos(yer.x, yer.y + h / 2 + 18, 20);
  _mag.agiz = { x: yer.x, y: yer.y, w, h, nokta, tur }; // x,y: ağzın ortası; ağız çarpışmaya girmez
  return _mag;
}

function magaraHazineler(O) {
  const list = [], n = MAGARA.HAZINE, taban = Math.PI * 0.75 + (magaraRastgele("hazine-aci") - 0.5) * 0.4;
  for (let i = 0; i < n; i++) {
    const a = taban + i * Math.PI * 2 / n; // tünel (alt orta) yönünden kaçık
    list.push({ x: O.cx + Math.cos(a) * O.rx * 0.8, y: O.cy + Math.sin(a) * O.ry * 0.8, kirik: false, ilk: i === 0 });
  }
  return list;
}

function magaraKayalar(O, tunel, hazineler) {
  const list = [];
  for (let d = 0; d < 300 && list.length < MAGARA.KAYA; d++) {
    const a = magaraRastgele(`kaya-a${d}`) * Math.PI * 2, f = 0.3 + magaraRastgele(`kaya-f${d}`) * 0.4;
    const x = O.cx + Math.cos(a) * O.rx * f, y = O.cy + Math.sin(a) * O.ry * f;
    if (Math.hypot(x - O.cx, y - O.cy) < 260 || Math.hypot(x - tunel.x, y - tunel.y) < 260) continue;
    if (list.some((k) => Math.hypot(k.x - x, k.y - y) < 220) || hazineler.some((h) => Math.hypot(h.x - x, h.y - y) < 120)) continue;
    list.push({ x, y, duvar: { x: x - 36, y: y - 22, w: 72, h: 44 } });
  }
  return list;
}

function magaraYoldaslar(P) {
  const ofs = [[-60, 8], [60, 8], [-40, 50]];
  ["bot", "bot2", "pet"].forEach((ad, i) => {
    const b = game[ad];
    if (!b || !Number.isFinite(b.x)) return;
    const s = magaraBos(P.x + ofs[i][0], P.y + ofs[i][1], b.r || 14);
    b.x = s.x; b.y = s.y;
  });
}

function magaraKameraOrtala() {
  const P = game.player, W = game.W || 0, H = game.H || 0;
  const x = Math.max(0, Math.min(Math.max(0, game.worldW - W), P.x - W / 2));
  const y = Math.max(0, Math.min(Math.max(0, game.worldH - H), P.y - H / 2));
  if (game.camera) { game.camera.x = x; game.camera.y = y; }
  if (game.mantikKamera) { game.mantikKamera.x = x; game.mantikKamera.y = y; }
}

// ---- Dünya değiştirme ----
function magaraGir() {
  const S = _mag, P = game.player;
  const tur = S.agiz ? S.agiz.tur : magaraTurSec();
  const disari = {};
  for (const k of MAGARA_ALANLAR) disari[k] = game[k];
  const O = magaraOval(), tunel = { x: O.cx, y: O.cy + O.ry - 70 };
  const hazineler = magaraHazineler(O), kayalar = magaraKayalar(O, tunel, hazineler);
  S.ic = {
    tur, disari, O, tunel, kayalar, hazineler,
    oyuncuEski: { x: P.x, y: P.y },
    kameraEski: game.camera ? { x: game.camera.x, y: game.camera.y } : null,
    botlar: ["bot", "bot2", "pet"].map((ad) => (game[ad] ? { ad, x: game[ad].x, y: game[ad].y } : null)),
    ghostsCaught: game.ghostsCaught,
    dalga: 0, basladi: false, ara: MAGARA.DALGA_BEKLE, dogan: 0, sayac: 0,
    temiz: false, sandik: null, cikisAcik: false, gecen: 0, ayrildi: false,
  };
  game.worldW = MAGARA.W; game.worldH = MAGARA.H;
  for (const k of MAGARA_DIZILER) game[k] = [];
  game.ev = null; game._yolculukDuzen = null; game._yolculukDonatilar = null;
  game.walls = magaraDuvarlar(MAGARA.W, MAGARA.H, MAGARA.OVAL).concat(kayalar.map((k) => k.duvar));
  P.x = tunel.x; P.y = tunel.y; P.facing = -Math.PI / 2;
  magaraYoldaslar(P);
  magaraKameraOrtala();
  S.ilerleme = 0;
}

function magaraCik() {
  const S = _mag, ic = S.ic, P = game.player;
  for (const k of MAGARA_ALANLAR) game[k] = ic.disari[k]; // mağaradaki pikaplar ve hayaletler atılır
  game.ghostsCaught = ic.ghostsCaught;
  const a = S.agiz;
  const s = a ? magaraBos(a.nokta.x, a.nokta.y + 40, P.r || 16) : ic.oyuncuEski;
  P.x = s.x; P.y = s.y; P.facing = Math.PI / 2;
  magaraYoldaslar(P);
  magaraKameraOrtala();
  if (ic.temiz) { S.temiz = true; magaraToast("🕳️ Mağara temizlendi!"); }
  S.ic = null; S.ilerleme = 0;
  S.uzaklas = true; // ağzın önüne konduk: uzaklaşmadan yeniden girilmesin
}

function magaraPerdeBaslat(yon) {
  const S = _mag;
  if ((typeof aeAzHareket === "function" && aeAzHareket()) || !(MAGARA.PERDE > 0)) {
    if (yon === "gir") magaraGir(); else magaraCik();
    return;
  }
  S.perde = { yon, kalan: MAGARA.PERDE, sure: MAGARA.PERDE, degisti: false };
}

// ---- Güncelleme ----
function magaraGuncelle(dt) {
  if (magaraKapali() || typeof game !== "object" || !game || !game.player || !game.running || game.paused) return;
  let S = _mag;
  if (!S || S.oyuncu !== game.player || (!S.ic && !S.perde && S.anahtar !== magaraAnahtar())) S = magaraKur();
  if (S.perde) {
    const p = S.perde;
    game.player.invisibleUntil = Math.max(game.player.invisibleUntil || 0, performance.now() + 400); // ev perdesi gibi: hasar ve hedefleme yok
    p.kalan -= dt;
    if (!p.degisti && p.kalan <= p.sure / 2) { p.degisti = true; if (p.yon === "gir") magaraGir(); else magaraCik(); }
    if (p.kalan <= 0) S.perde = null;
    return;
  }
  if (S.ic) { magaraIcGuncelle(S.ic, dt); return; }
  const a = S.agiz, P = game.player;
  if (!a || S.temiz || P.dead || game._aracIci || game.levelTransitioning || game.evPerde) { S.ilerleme = 0; return; }
  const d = Math.hypot(P.x - a.nokta.x, P.y - a.nokta.y);
  if (!S.ipucu && d < 200) { S.ipucu = true; magaraToast("🕳️ Mağaraya gir: önünde dur!"); }
  if (S.uzaklas) { if (d > MAGARA.GIRIS_YARICAP + 24) S.uzaklas = false; S.ilerleme = 0; return; }
  if (d < MAGARA.GIRIS_YARICAP) {
    S.ilerleme += dt;
    if (S.ilerleme >= MAGARA.GIRIS_SURE) { S.ilerleme = 0; magaraPerdeBaslat("gir"); }
  } else S.ilerleme = 0;
}

function magaraDalgaGuncelle(ic, dt) {
  const P = game.player;
  if (P.dead || ic.temiz) return; // ölünce durur: oyun kendi ölüm/devam akışını yürütür
  const L = game.level || 1, son = MAGARA.DALGA.length;
  if (!ic.basladi) {
    ic.ara -= dt;
    if (ic.ara > 0) return;
    ic.basladi = true; ic.dogan = 0; ic.sayac = 0;
    if (ic.dalga < son) magaraToast("👻 Dalga {n}/3", { n: ic.dalga + 1 });
    else {
      const hp = MAGARA.BEKCI_CAN(L), O = ic.O, s = magaraBos(O.cx, O.cy - O.ry * 0.55, 30);
      game.ghosts.push({ x: s.x, y: s.y, r: 30, speed: Math.min(90, 45 + L * 2), hp, maxHp: hp, size: 72, magaraBekci: true,
        nextSound: performance.now() + 1500 });
      magaraToast("🗿 Mağara bekçisi geldi!");
    }
  }
  if (ic.dalga < son && ic.dogan < magaraDalgaSayi(ic.dalga, L)) {
    ic.sayac -= dt;
    if (ic.sayac <= 0) { ic.sayac = MAGARA.DALGA_ARA; ic.dogan++; if (typeof spawnGhost === "function") spawnGhost(); }
    return;
  }
  if (game.ghosts.length) return;
  if (ic.dalga < son) { ic.dalga++; ic.basladi = false; ic.ara = MAGARA.DALGA_BEKLE; return; }
  // bekçi de düştü
  ic.temiz = true;
  ic.sandik = { x: ic.O.cx, y: ic.O.cy, i: 3, bolge: 77, tur: "sandik", acik: false, acZaman: 0, ilerleme: 0 };
  magaraToast("✨ Mağara temizlendi! Hazine sandığını aç");
  magaraSes("levelUp");
}

function magaraIcGuncelle(ic, dt) {
  const P = game.player;
  ic.gecen += dt;
  magaraDalgaGuncelle(ic, dt);
  if (!P.dead) {
    const L = game.level || 1;
    ic.hazineler.forEach((h, i) => {
      if (h.kirik || Math.hypot(P.x - h.x, P.y - h.y) >= 44) return;
      h.kirik = true;
      for (let j = 0; j < 3; j++) {
        const a = (j / 3) * Math.PI * 2 + magaraRastgele(`haz-a${i}|${j}`) * 0.8, d = 30 + magaraRastgele(`haz-d${i}|${j}`) * 20;
        game.pickups.push({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, kind: "para", value: MAGARA.HAZINE_PARA(L) });
      }
      if (h.ilk) game.pickups.push({ x: h.x, y: h.y + 4, kind: "elmas", value: 1 });
      if (typeof showFloat === "function") showFloat("💰", h.x, h.y - 30);
      magaraSes("buy");
    });
    const s = ic.sandik;
    if (s && !s.acik) {
      const sure = typeof SANDIK !== "undefined" && SANDIK && SANDIK.acmaSure > 0 ? SANDIK.acmaSure : 0.8;
      if (Math.hypot(P.x - s.x, P.y - s.y) < 60) {
        s.ilerleme += dt / sure;
        if (s.ilerleme >= 1) {
          s.ilerleme = 0; s.acik = true; s.acZaman = performance.now();
          magaraSes("buy");
          if (typeof _sandikGanimetDusur === "function") _sandikGanimetDusur(s);
          ic.cikisAcik = true;
          magaraToast("🚪 Çıkış açıldı: tünelden dışarı çık");
        }
      } else s.ilerleme = 0;
    }
  }
  // çıkış: tünelden bir kez ayrıldıktan sonra yeniden yaklaşınca (temizlenmediyse mağara durumu atılır)
  const dT = Math.hypot(P.x - ic.tunel.x, P.y - ic.tunel.y);
  if (dT > MAGARA.CIKIS_YARICAP + 30) ic.ayrildi = true;
  if (!P.dead && ic.ayrildi && dT < MAGARA.CIKIS_YARICAP && (ic.cikisAcik || ic.gecen >= MAGARA.CIKIS_ERKEN)) magaraPerdeBaslat("cik");
}

// ---- Çizim ----
function magaraHalka(ctx, x, y, oran) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fde047"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, oran)); ctx.stroke();
  ctx.restore();
}

function magaraIsik(ctx, x, y, r, renk, alfa) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, renk); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalAlpha = alfa; ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function magaraElmasCiz(ctx, x, y, s, renk) {
  ctx.fillStyle = renk;
  ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.7, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.7, y); ctx.closePath(); ctx.fill();
}

// Dışarıdaki ağız: "arka" oyuncudan önce (oyuncu ağzın altındaysa), "on" oyuncudan sonra (oyuncu ağzın gerisindeyse)
function magaraDisCiz(ctx, kip) {
  const S = _mag;
  if (magaraKapali() || !S || S.ic || !S.agiz || S.oyuncu !== game.player) return;
  const a = S.agiz, P = game.player, alt = a.y + a.h / 2;
  if (kip === "on" ? P.y >= alt : P.y < alt) return;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  if (!S.temiz) magaraIsik(ctx, a.nokta.x, a.nokta.y, 64, "rgba(253,224,71,0.9)", az ? 0.6 : 0.45 + 0.25 * Math.sin(performance.now() / 250));
  const g = magaraGorsel(`mag-agiz-${a.tur}`);
  ctx.save();
  if (g) {
    const o = Math.min(a.w / g.naturalWidth, a.h / g.naturalHeight), w = g.naturalWidth * o, h = g.naturalHeight * o;
    ctx.drawImage(g, a.x - w / 2, alt - h, w, h);
  } else {
    // kod yedeği: kahverengi-gri tepe ve koyu kemer
    ctx.fillStyle = "#6b5b4b"; ctx.strokeStyle = "#3f342a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(a.x, a.y + a.h * 0.05, a.w / 2, a.h * 0.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const kw = a.w * 0.22, ky = a.y + a.h * 0.08;
    ctx.fillStyle = "#1a1210";
    ctx.beginPath(); ctx.moveTo(a.x - kw, alt - 4); ctx.lineTo(a.x - kw, ky); ctx.arc(a.x, ky, kw, Math.PI, 0); ctx.lineTo(a.x + kw, alt - 4); ctx.closePath(); ctx.fill();
  }
  if (S.temiz) {
    ctx.fillStyle = "#4ade80"; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 4;
    ctx.font = "bold 22px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.strokeText(magaraT("✓"), a.x, a.y - a.h / 2 - 4); ctx.fillText(magaraT("✓"), a.x, a.y - a.h / 2 - 4);
  }
  ctx.restore();
  if (!S.temiz && S.ilerleme > 0) magaraHalka(ctx, a.nokta.x, a.nokta.y - 56, S.ilerleme / MAGARA.GIRIS_SURE);
}

// Kayalar: on=false oyuncunun gerisindekiler (zeminde), on=true önündekiler
function magaraKayaCiz(ctx, on) {
  const ic = _mag.ic, P = game.player, g = magaraGorsel(`mag-kaya-${ic.tur}`);
  for (const k of ic.kayalar) {
    const alt = k.y + 22;
    if ((alt > P.y) !== on) continue;
    if (g) {
      const o = 110 / Math.max(g.naturalWidth, g.naturalHeight), w = g.naturalWidth * o, h = g.naturalHeight * o;
      ctx.drawImage(g, k.x - w / 2, alt - h, w, h);
      continue;
    }
    ctx.save();
    ctx.fillStyle = "#6b7280"; ctx.strokeStyle = "#374151"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(k.x, alt - 30, 42, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath(); ctx.ellipse(k.x - 12, alt - 44, 14, 8, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function magaraIcZeminCiz(ctx) {
  if (magaraKapali() || !magaraIcinde()) return;
  const ic = _mag.ic, O = ic.O, W = MAGARA.W, H = MAGARA.H, renk = MAGARA_RENK[ic.tur] || MAGARA_RENK.kristal;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const g = magaraGorsel(`mag-ic-${ic.tur}`);
  ctx.save();
  if (g) ctx.drawImage(g, 0, 0, W, H);
  else {
    ctx.fillStyle = renk.tas; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = renk.zemin;
    ctx.beginPath(); ctx.ellipse(O.cx, O.cy, O.rx, O.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(O.cx - 70, O.cy + O.ry - 30, 140, H - (O.cy + O.ry) + 30); // alt ortada tünel
  }
  for (const h of ic.hazineler) {
    const gh = magaraGorsel(h.kirik ? "mag-hazine-kirik" : `mag-hazine-${ic.tur}`);
    if (gh) { const w = 64 * gh.naturalWidth / gh.naturalHeight; ctx.drawImage(gh, h.x - w / 2, h.y - 48, w, 64); continue; }
    if (h.kirik) { magaraElmasCiz(ctx, h.x - 10, h.y + 6, 5, "#6b7280"); magaraElmasCiz(ctx, h.x + 9, h.y + 8, 4, "#6b7280"); continue; }
    magaraElmasCiz(ctx, h.x - 12, h.y, 10, "#facc15");
    magaraElmasCiz(ctx, h.x + 12, h.y, 10, renk.vurgu);
    magaraElmasCiz(ctx, h.x, h.y - 12, 12, "#a855f7");
  }
  const s = ic.sandik;
  if (s) {
    if (typeof sandikCiz === "function") sandikCiz(ctx, s, performance.now());
    else { ctx.fillStyle = "#a16207"; ctx.fillRect(s.x - 26, s.y - 20, 52, 36); ctx.fillStyle = "#facc15"; ctx.fillRect(s.x - 5, s.y - 8, 10, 10); }
    if (!s.acik && s.ilerleme > 0) magaraHalka(ctx, s.x, s.y - 52, s.ilerleme);
  }
  if (ic.cikisAcik) {
    const n = az ? 0 : Math.sin(performance.now() / 220);
    magaraIsik(ctx, ic.tunel.x, ic.tunel.y, 80, "rgba(220,255,230,0.95)", az ? 0.7 : 0.55 + 0.25 * n);
    ctx.fillStyle = "#bbf7d0"; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 4;
    ctx.font = "bold 26px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.strokeText(magaraT("⬇"), ic.tunel.x, ic.tunel.y - 40 + n * 4); ctx.fillText(magaraT("⬇"), ic.tunel.x, ic.tunel.y - 40 + n * 4);
  }
  ctx.restore();
  magaraKayaCiz(ctx, false);
}

function magaraIcOnCiz(ctx) {
  if (magaraKapali() || !magaraIcinde()) return;
  magaraKayaCiz(ctx, true);
}

// Ekran uzayında kararma perdesi
function magaraPerdeCiz(ctx) {
  const S = _mag;
  if (magaraKapali() || !S || !S.perde) return;
  const p = S.perde, yar = p.sure / 2;
  const alfa = Math.max(0, Math.min(1, 1 - Math.abs(p.kalan - yar) / yar));
  const W = game.W || ctx.canvas.width, H = game.H || ctx.canvas.height;
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "white"; ctx.strokeStyle = "rgba(10,5,20,0.9)"; ctx.lineWidth = 6; ctx.lineJoin = "round";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const yazi = p.yon === "gir" ? magaraT("Mağaraya giriliyor…") : magaraT("Dışarı çıkılıyor…");
  if (p.yon === "gir") { ctx.font = "bold 48px sans-serif"; ctx.fillText(magaraT("🕳️"), W / 2, H / 2 - 44); }
  ctx.font = "bold 28px sans-serif";
  ctx.strokeText(yazi, W / 2, H / 2 + 10); ctx.fillText(yazi, W / 2, H / 2 + 10);
  ctx.restore();
}

if (typeof window !== "undefined") {
  window.MAGARA_TEST = { MAGARA, durum: () => _mag, turSec: magaraTurSec, bolumSayisi: magaraBolumSayisi, duvarlar: magaraDuvarlar };
}
