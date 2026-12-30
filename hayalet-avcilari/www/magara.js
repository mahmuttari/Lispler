/* ============================================================
   HAYALET AVCILARI — MAĞARALAR (MGR1)
   Kullanıcı (20 Aralık 2026): "Bazen bazı bölümlerde mağaralar olsun. Mağaraya girince farklı bir yere geçiş yapılsın. Mağara
   içindeki hayaletleri temizlesin. Orada ganimetler bulsun."
   - MAGARA.ILK. bölümden başlayıp her MAGARA.ARALIK bölümde (Dünya Turu'nda aynı sıra numarası) haritada bir mağara ağzı durur.
   - Ağzın önünde GIRIS_SURE sn durunca kararma perdesiyle mağaranın iç dünyasına geçilir; dış dünya saklanır, çıkışta geri konur.
   - MGR2 (kullanıcı: "açık meydan gibi olmasın, küçük küçük dehlizlerden geçiyormuş gibi olsun"): içerisi küçük odalar ve
     dar dehlizler; her odada uyuyan hayaletler, odaya girince uyanır; en uzak odada mağara bekçisi. Etraf karanlık.
   - Hepsi temizlenince bekçi odasında hazine sandığı belirir; açılınca çıkış açılır.
   - Dokununca kırılan hazine yığınları para (biri ayrıca elmas) düşürür. Erken çıkış serbest ama temizlenmeyen mağara baştan başlar.
   - Rastgelelik yok: tohum yolculukRastgele ile (bölüm + ülke: her avcıda aynı yerleşim).
   - MGR6 (kullanıcı, 21 Aralık 2026: mağaralar çevrimiçi odalara da eklensin, "Onaylıyorum, tamamını da yap"): çevrimiçide bütün
     oda birlikte girer, birlikte çıkar. Kurucu otoriter: herhangi bir avcı ağzın önünde durunca kurucu girer, durum alanı `mg` ile
     (magaraAgPaket) istemciler aynı dünyaya geçer; hayaletler ve pikaplar her zamanki g/p yolundan gelir. Hazine, sandık, uyanma ve
     çıkış her avcının konumuyla kurucuda karar verilir. Böcekler her ekranda yereldir (ezilmez, kaçar; dokununca bilgi kartı: MGB1, magara-bilgi.js). Eski sürümlü
     (sv < MAGARA.AG_SV) avcı varsa ya da kural `mg`'yi tanımıyorsa (online._mgYok) çevrimiçi mağaraya girilmez.
   - MGR7 (kullanıcı, 23 Aralık 2026: "Tamam hepsi" — mağaralar bulunmuyordu): mağaralar iki bölümde bir; bölüm başında
     "Bu bölümde gizli bir mağara var!" yazısı; ağız ekran dışındayken kenarda ağzın kendi resmiyle (mag-agiz-<tur>) yön işareti;
     yolculuk çubuğunda ağzın yerinde aynı resimle simge (.yc-magara). Mağara bitince ikisi de kalkar.
   - Görseller: mag-ic-<tur>, mag-agiz-<tur>, mag-kaya-<tur>, mag-hazine-<tur>, mag-hazine-kirik; yoksa kod yedeği.
   ============================================================ */

const MAGARA = {
  ILK: 2, ARALIK: 2,          // MGR7: 2, 4, 6, 8 … bölümlerde bir mağara ağzı (Dünya Turu'nda aynı sıra numarası; önceden 3'te bir)
  DUYURU_SN: 2.5,             // MGR7: bölüm başladıktan bu kadar sn sonra "Bu bölümde gizli bir mağara var!" yazısı
  KENAR: { ic: 50, ust: 74, cap: 25, ayir: 64 }, // MGR7: kenar işareti (ekran kenarından içeri, üst/alt pay, yarıçap, YON1 okundan ayrılma)
  C: 64, NX: 44, NY: 30,       // MGR2: 64 px hücreli ızgara (dünya 2816x1920); kenardaki 2 hücre hep kaya
  ODA: 8,                     // küçük oda sayısı (4-6 x 3-5 hücre), aralarında 2 hücrelik (128 px) dar dehlizler
  UYANMA: 360,                // uyuyan hayalete bu kadar yaklaşınca (ya da odasına girince) o odanın hayaletleri uyanır
  ISIK_IC: 200, ISIK_DIS: 460, // yuvarlak ışık halkası (ekran px; sisin üstüne hafif)
  // MGR3 keşif sisi (kullanıcı: "ilerisi görünmesin, yürüdükçe aydınlansın"): hücre birimi
  ISIK_HUCRE: 2.6, ISIK_SON: 5,  // fener: bu yarıçapa dek tam aydınlık, ISIK_SON'da görülmüş-loşluğuna iner
  KESIF: 4.5,                  // avcının bu yarıçapındaki hücreler "görülmüş" olur
  GORULMUS: 0.66,              // görülmüş ama fener dışındaki yerin karanlığı (0 açık, 1 kapkara); görülmemiş yer 1
  AGIZ_BOY: 230,              // ağız resminin dünyadaki uzun kenarı (px)
  GIRIS_YARICAP: 46, GIRIS_SURE: 1.0, // ağzın önündeki noktaya bu kadar yakın bu kadar sn durunca girilir
  PERDE: 0.55,                // sn, kararma geçişi (az harekette 0)
  CIKIS_YARICAP: 60, CIKIS_ERKEN: 3, // tünel noktası; erken çıkış girişten 3 sn sonra serbest
  BEKCI_CAN: (L) => 10 + 2 * L, // en uzak odada tek büyük "mağara bekçisi" (isBoss DEĞİL)
  KAYA: 3,                    // büyük odaların köşesinde en çok 3 kaya sütunu
  HAZINE: 4,                  // 4 kırılan hazine yığını (dokununca kırılır)
  HAZINE_PARA: (L) => 6 + L,
  // MGR3 süsler (mag-sus-<tur>-1..6: ağ, sarkıt, dikit, hayalet dehlizi, türe özgü 2 süs); yerleşim kurallı (magaraSuslar)
  DEHLIZ_HAYALET: (L) => Math.min(4, 1 + Math.floor(L / 5)), // uyanan odada her dehlizden çıkan ek hayalet
  CANLI: (L) => Math.min(34, 22 + Math.floor(L / 3)), // MGR5: zeminde yürüyen böcek/mağara hayvanı sayısı
  CANLI_KACIS: 150,           // avcı bu kadar yakında yürürse canlı kaçar
  AG_SV: 8,                   // MGR8: mağaraya tek tek giren istemcinin oyuncu sürümü (game.js OYUNCU_SV)
  DEHLIZ_ARA: 2.5,            // sn, dehlizden iki çıkış arası  // yığın başına 3 para pikabı, her biri bu değer; yığınlardan biri ayrıca 1 elmas
};

const MAGARA_TURLER = ["kristal", "buz", "lav", "maden", "orman"];
// kod yedeği renkleri: taş (dış), zemin (oval), vurgu (elmaslar)
// MGR5: 24 canlı (ChatGPT MG29-MG32, mag-canli-<n>). 1-18 her mağarada; 19-24 türe özgü. [boy px, hız px/sn, çeviklik 0-1]
const MAGARA_CANLI = {
  1: [39, 70, 0.3], 2: [44, 120, 0.75], 3: [68, 60, 0.4], 4: [31, 90, 0.5], 5: [39, 55, 0.25], 6: [39, 75, 0.45],
  7: [52, 95, 0.6], 8: [57, 55, 0.5], 9: [49, 130, 0.8], 10: [36, 35, 0.15], 11: [65, 40, 0.3], 12: [39, 140, 0.85],
  13: [65, 45, 0.35], 14: [52, 115, 0.8], 15: [49, 50, 0.55], 16: [47, 18, 0.05], 17: [49, 22, 0.1], 18: [57, 60, 0.6],
  19: [44, 65, 0.4], 20: [52, 90, 0.6], 21: [44, 65, 0.4], 22: [55, 110, 0.75], 23: [44, 25, 0.1], 24: [52, 30, 0.15],
};
const MAGARA_CANLI_TUR = { kristal: [19, 23], buz: [20, 23], lav: [21], maden: [22, 23], orman: [24, 23] };
// sesler: ElevenLabs (araclar/sfx_canli.py, www/sfx/canli). Kaçarken türüne göre; cırcır, kurbağa, yarasa ara sıra kendiliğinden
function magaraCanliSesAdi(tip, n) {
  if (tip === 14 || tip === 22) return `fare-cik-${1 + (n % 10)}`;
  if (tip === 15) return `mag-kurbaga-${1 + (n % 2)}`;
  if (tip === 16 || tip === 17) return "mag-sumuk";
  if (tip === 18) return "mag-yarasa";
  if (tip === 9) return "mag-cirlak";
  return `mag-bocek-kac-${1 + (n % 2)}`;
}
function magaraCanliSes(ad, x, y, vol) {
  if (typeof audio === "object" && audio && typeof audio.canliSes === "function") audio.canliSes(ad, x, y, vol);
}
function magaraCanliHavuz(tur) { return Array.from({ length: 18 }, (_, i) => i + 1).concat(MAGARA_CANLI_TUR[tur] || []); }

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
function magaraAg() { return typeof online === "object" && online && !!online.mode; }
function magaraKapali() { return magaraAg() && !!online._mgYok; } // MGR6: çevrimiçi de açık; kural mg alanını bilmiyorsa kapalı
function magaraIstemci() { return magaraAg() && online.mode === "client"; }
// Bu mağara dünyasındaki avcılar: MGR8'den beri yalnız yerel avcı (herkes kendi mağarasına girer). { id, x, y, dead, ben }
function magaraAvcilar() {
  const P = game.player;
  return [{ id: "", x: P.x, y: P.y, dead: !!P.dead, ben: true }];
}
// MGR6/MGR8: odada tek tek girişi bilmeyen (eski sürüm) avcı varsa çevrimiçi mağaraya girilmez
function magaraUyumsuz() {
  if (!magaraAg() || !online.remotePlayers) return false;
  return Object.values(online.remotePlayers).some((rp) => !(Number(rp && rp.sv) >= MAGARA.AG_SV));
}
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

// MGK1 (kullanıcı, 29 Ara 2026: "Mağaradan çıktım burada kilitlendi"): freeSpot yalnız duvarlara bakar; kıyıdaki ağızdan çıkan avcı
// nehrin içine konuyor, suda hiçbir yöne yürüyemiyordu. Harita üstündeki yer: duvar, su ve lav dışında, ağızla aynı bölgede,
// çevresi açık. Halka sırası sabit (rastgelelik yok).
function magaraYolKapali(x, y, r) {
  return collidesWalls(x, y, r) || (typeof collidesWaters === "function" && collidesWaters(x, y, r)) || (typeof collidesLavas === "function" && collidesLavas(x, y, r));
}
function magaraAcikYon(x, y, r) {
  let n = 0;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (!magaraYolKapali(x + Math.cos(a) * 26, y + Math.sin(a) * 26, r)) n++; }
  return n;
}
function magaraDisYer(x, y, r, merkez) {
  const bolge = merkez && game._yolculukDuzen && typeof hangiBolge === "function" ? hangiBolge(merkez.x, merkez.y) : null;
  const uyar = (px, py, yon) => px > 30 + r && py > 30 + r && px < game.worldW - 30 - r && py < game.worldH - 30 - r && !magaraYolKapali(px, py, r)
    && (bolge === null || hangiBolge(px, py) === bolge) && magaraAcikYon(px, py, r) >= yon;
  for (const yon of [6, 3, 1]) for (let d = 0; d <= 480; d += 16) {
    const adim = d ? Math.max(8, Math.round(2 * Math.PI * d / 24)) : 1;
    for (let k = 0; k < adim; k++) {
      const a = Math.PI / 2 + k / adim * Math.PI * 2, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (uyar(px, py, yon)) return { x: px, y: py };
    }
  }
  return magaraBos(x, y, r);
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

// MGY1 (kullanıcı, 29 Ara 2026: "Mağara türünü zemine göre seç"): ülke haritasında ağzın durduğu zemin (U.zeminTuru). Kar → buz;
// yanardağ yanı → lav; dağ yanı → kristal (yeşil yerde) ya da maden (kuru yerde); çayır ve orman → orman; kuru toprak ve çöl → maden.
const MAGARA_ZEMIN = { kar: "buz", dogu: "kristal", karadeniz: "orman", marmara: "orman", orman: "orman", tropik: "orman", ege: "orman", tayga: "orman", bozkir: "maden", savan: "maden", col: "maden", akdeniz: "maden", guneydogu: "maden" };
function magaraTurSec(x, y) {
  const yapi = typeof magaraYapiSec === "function" && magaraYapiSec(); // SRN1: sarnıç, yeraltı şehri
  if (yapi) return yapi;
  const u = typeof turUlkesi === "function" ? turUlkesi() : null;
  if (u) {
    const z = window.UlkeHarita && UlkeHarita.acik && UlkeHarita.zeminTuru && Number.isFinite(x) ? UlkeHarita.zeminTuru(x, y) : null;
    if (z) {
      const tur = MAGARA_ZEMIN[z.ad] || "maden";
      if (z.ad === "kar") return "buz";
      if (z.volkan) return "lav";
      return z.dag && tur === "orman" ? "kristal" : tur;
    }
    const a = u.aile; // ülke haritası yoksa bölge ailesi
    if (a === "KS" || a === "KP" || a === "SH" || a === "SV") return "maden";
    return "orman";
  }
  const i = typeof LEVEL_THEMES !== "undefined" && typeof getTheme === "function" ? LEVEL_THEMES.indexOf(getTheme()) : -1;
  return ["kristal", "orman", "maden", "buz", "lav", "kristal"][i] || "kristal";
}

// ---- MGY1: iki ağız ve yer seçimi ----
// Kullanıcı (29 Ara 2026): "Mağaraya girdiği yerden çıkmasın. Çıktığı yer fazla uzak olmayan, aynı bölüm içinde başka bir yer olsun.
// Aynı bölümün aynı dilimi içinde.", "Çıktığı yerden de girebilsin.", "Bu yerleşimi de güzelleştir yolun ortası", "Mağara türünü
// zemine göre seç". Ağızlar yola, köprü başına, suya, yapılara binmez; ikisi de bölge girişinden yürünerek ulaşılan karada olur.
// Yer bölüm ve ülkeden belirlenir (rastgelelik ve resim boyu karışmaz); çevrimiçinde kurucunun yeri geçerlidir (magaraAgPaket).
const MAGARA_YER = { W: 230, H: 191, G: 32, ARA: [[430, 820], [430, 820], [380, 900], [330, 1100], [260, 1100]], IDEAL: 600, YOL_PAY: 16, YAPI_PAY: 12, KOPRU_X: [150, 150, 150, 90, 90], KOPRU_Y: [150, 150, 150, 110, 110], YARICAP: [108, 96, 84, 70, 56], OLCEK: [1, 1, 1, 1, 0.76] } // son kademe: ada ada ülkelerde küçük ağız;
let _magPlan = null;
function magaraYolNoktalari() {
  const z = game._zeminKatmani, L = [];
  for (const liste of z ? [z.yollar, z.patikalar] : []) for (const yol of Array.isArray(liste) ? liste : []) {
    if (yol.mgr) continue;
    const p = Array.isArray(yol.ornekler) && yol.ornekler.length > 1 ? yol.ornekler : yol.noktalar;
    if (!Array.isArray(p)) continue;
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 24));
      for (let k = 0; k <= n; k++) L.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, r: (yol.gen || 64) / 2 * ((a.w || 1) + (b.w || 1)) / 2 });
    }
  }
  return L;
}
// Dikdörtgen (x0..x1, y0..y1) ile en yakın yol kenarı arası (px; yol yoksa Infinity)
function magaraYolAra(L, x0, y0, x1, y1) {
  let m = Infinity;
  for (const q of L) { const d = Math.hypot(Math.max(x0 - q.x, q.x - x1, 0), Math.max(y0 - q.y, q.y - y1, 0)) - q.r; if (d < m) m = d; }
  return m;
}
// Bölge girişinden yürünebilen hücreler (ortaları)
function magaraUlasilir(bolge) {
  const D = game._yolculukDuzen, G = MAGARA_YER.G, g = bolge > 1 ? D.zones[bolge - 2].gate : null;
  const bas = g ? { x: g.x1 + 70, y: g.cy } : yolculukBaslangic(), acik = (x, y) => x > 50 && y > 50 && x < game.worldW - 50 && y < game.worldH - 50 && hangiBolge(x, y) === bolge && !magaraYolKapali(x, y, 18);
  const en = Math.ceil(game.worldW / G) + 1, gor = new Set(), sira = [], L = [];
  const ekle = (i, j) => { const k = j * en + i; if (gor.has(k)) return; gor.add(k); if (acik((i + 0.5) * G, (j + 0.5) * G)) sira.push([i, j]); };
  const i0 = Math.floor(bas.x / G), j0 = Math.floor(bas.y / G);
  for (let d = 0; d <= 5 && !sira.length; d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) ekle(i0 + i, j0 + j);
  if (sira.length > 1) sira.length = 1;
  if (sira.length) { gor.clear(); gor.add(sira[0][1] * en + sira[0][0]); }
  for (let s = 0; s < sira.length; s++) {
    const [i, j] = sira[s]; L.push({ x: (i + 0.5) * G, y: (j + 0.5) * G });
    ekle(i + 1, j); ekle(i - 1, j); ekle(i, j + 1); ekle(i, j - 1);
  }
  return L;
}
function magaraAdaylar(bolge, hedef, yol, kademe, yerler) {
  const K = MAGARA_YER, o_ = K.OLCEK[kademe], w2 = K.W * o_ / 2, h2 = K.H * o_ / 2, out = [], don = game._yolculukDonatilar || [], yuva = game.yuvalar || [], san = game.sandiklar || [];
  for (const n of yerler || magaraUlasilir(bolge)) {
    const x = n.x, y = n.y - h2 - 18;
    if (y < h2 + (kademe < 3 ? 40 : 10) || x < w2 + 30 || x > game.worldW - w2 - 30 || n.y > game.worldH - 90) continue;
    if (hangiBolge(x, y) !== bolge || hangiBolge(x - w2, y) !== bolge || hangiBolge(x + w2, y) !== bolge) continue;
    if (game._yolculukDuzen.zones.some((z) => { const g = z.gate; const kx = K.KOPRU_X[kademe], ky = K.KOPRU_Y[kademe]; return x + w2 > g.x0 - kx && x - w2 < g.x1 + kx && n.y + 20 > g.cy - ky && y - h2 < g.cy + ky; })) continue;
    // Son kademede (dar haritalar) yalnız ağzın gövdesi yoldan uzak durur; önü yola değebilir
    const ara = magaraYolAra(yol, x - w2, y - h2 + 20, x + w2, kademe < 2 ? n.y + 24 : y + h2 - 14);
    if (ara < (kademe < 2 ? K.YOL_PAY : 0)) continue;
    if (totemEngelli(x, y, K.YARICAP[kademe]) || magaraAcikYon(n.x, n.y, 20) < 6) continue;
    if (yuva.some((o) => Math.abs(o.x - x) < w2 + (o.r || 40) + 20 && Math.abs(o.y - y) < h2 + (o.r || 40) + 40)) continue;
    if (san.some((o) => Math.abs(o.x - x) < w2 + 40 && Math.abs(o.y - y) < h2 + 50)) continue;
    if (!kademe && don.some((o) => Math.abs(o.x - x) < w2 + (o.w || 0) / 2 + K.YAPI_PAY && o.y > y - h2 - K.YAPI_PAY && o.y - (o.h || 0) < y + h2 + K.YAPI_PAY)) continue;
    out.push({ x, y, nokta: { x: n.x, y: n.y }, ara, tur: magaraTurSec(x, y), puan: Math.hypot(x - hedef.x, y - hedef.y) * 0.5 + Math.min(ara, 900) });
  }
  return out.sort((a, b) => a.puan - b.puan || a.x - b.x || a.y - b.y);
}
// Adım adım (her yield'de kare verilir): yavaş telefonda bölüm açılırken uzun duraksama olmasın
function* magaraPlanAdim() {
  const D = game._yolculukDuzen, K = MAGARA_YER, W = game.worldW, H = game.worldH;
  if (!D || typeof hangiBolge !== "function" || typeof totemEngelli !== "function") return null;
  const hedefler = [[0.5, 0.3], [0.35, 0.7], [0.65, 0.7]].map(([a, b]) => ({ x: W * a, y: H * b })), sira = [];
  for (const h of hedefler) { const b = hangiBolge(h.x, h.y); if (b >= 1 && b <= 6 && !sira.some((s) => s.b === b)) sira.push({ b, h }); }
  for (const b of [3, 4, 2, 5, 6, 1]) if (!sira.some((s) => s.b === b)) { const z = D.zones[b - 1]; sira.push({ b, h: { x: (z.x0 + z.x1) / 2, y: z.gate.cy } }); }
  const yol = magaraYolNoktalari();
  for (let kademe = 0; kademe < 5; kademe++) for (const s of sira) {
    if (!s.yerler) { s.yerler = magaraUlasilir(s.b); yield; }
    const L = magaraAdaylar(s.b, s.h, yol, kademe, s.yerler);
    yield;
    let en = null;
    const A = []; // ilk ağız adayları: en iyi 40 yer, birbirinden en az 130 px ayrık (hepsi tek köşeye yığılmasın)
    for (const a of L) { if (A.length >= 40) break; if (!A.some((q) => Math.hypot(q.x - a.x, q.y - a.y) < 130)) A.push(a); }
    for (const a of A) for (const b of L) {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < K.ARA[kademe][0] || d > K.ARA[kademe][1] || (Math.abs(a.x - b.x) < K.W * K.OLCEK[kademe] + 30 && Math.abs(a.y - b.y) < K.H * K.OLCEK[kademe] + 60)) continue;
      const p = a.puan + Math.abs(d - K.IDEAL) * 0.6 + Math.min(b.ara, 900) * 0.7 + (a.tur !== b.tur ? 900 : 0);
      if (!en || p < en.p) en = { p, a, b };
    }
    if (en) return { agizlar: [en.a, en.b], bolge: s.b, kademe };
  }
  return null;
}
function magaraPlanla() { const g = magaraPlanAdim(); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// Bölümün planı: harita kurulurken (zemin-katmani.js) bir kez hesaplanır, ağızlardan yola kısa patika bağlanır
function magaraPlanGecerli() {
  const M = _magPlan;
  return !!M && M.anahtar === magaraAnahtar() && M.duzen === game._yolculukDuzen && M.duvar === game.walls;
}
function* magaraPlanHazirlaAdim() {
  if (magaraPlanGecerli()) return;
  const M = { anahtar: magaraAnahtar(), duzen: game._yolculukDuzen, duvar: game.walls, plan: null };
  // SRN1: yapısı olan ülkede (sarnıç, yeraltı şehri) tek ağız haritadaki gerçek yerindedir
  if (magaraBolumSayisi(game.level || 0) && !(typeof magaraYapiKaydi === "function" && magaraYapiKaydi())) M.plan = yield* magaraPlanAdim();
  _magPlan = M;
}
function magaraPlanAl() {
  if (!magaraPlanGecerli()) { const g = magaraPlanHazirlaAdim(); while (!g.next().done); }
  return _magPlan.plan;
}
// Ağzın önünden en yakın yola çizilecek kısa hat; ağzın, suyun ya da engelin üstünden geçecekse yok
function magaraPatika(a, yol) {
  const K = MAGARA_YER, n = a.nokta;
  const temiz = (q) => {
    const u = Math.max(1, Math.ceil(Math.hypot(q.x - n.x, q.y - n.y) / 12));
    for (let i = 0; i <= u; i++) {
      const x = n.x + (q.x - n.x) * i / u, y = n.y + (q.y - n.y) * i / u;
      if ((Math.abs(x - a.x) < K.W / 2 && Math.abs(y - a.y) < K.H / 2 - 6) || magaraYolKapali(x, y, 16)) return false;
    }
    return true;
  };
  const L = yol.map((q) => ({ q, d: Math.hypot(q.x - n.x, q.y - n.y) })).filter((o) => o.d > 40 && o.d < 460).sort((x, y) => x.d - y.d);
  for (let i = 0; i < L.length && i < 60; i += 3) if (temiz(L[i].q)) return [{ x: n.x, y: n.y - 6 }, { x: L[i].q.x, y: L[i].q.y }];
  return null;
}
function magaraPatikalar() {
  const p = magaraPlanAl(), yol = p ? magaraYolNoktalari() : [];
  return p ? p.agizlar.map((a) => magaraPatika(a, yol)).filter(Boolean) : [];
}
// Avcıya en yakın ağzın sırası
function magaraYakinAgiz(S, x, y) {
  let k = 0, m = Infinity;
  S.agizlar.forEach((a, i) => { const d = Math.hypot(x - a.nokta.x, y - a.nokta.y); if (d < m) { m = d; k = i; } });
  return k;
}
function magaraAgizYap(x, y, nokta, tur, olcek) {
  const g = magaraGorsel(`mag-agiz-${tur}`) || (typeof magaraYapiBoy === "function" && magaraYapiBoy(`mag-agiz-${tur}`));
  let w = 230, h = 190;
  if (g) {
    if (g.naturalWidth >= g.naturalHeight) { w = MAGARA.AGIZ_BOY; h = w * g.naturalHeight / g.naturalWidth; }
    else { h = MAGARA.AGIZ_BOY; w = h * g.naturalWidth / g.naturalHeight; }
  }
  w *= olcek || 1; h *= olcek || 1;
  return { x, y, w, h, nokta: nokta || magaraDisYer(x, y + h / 2 + 18, 20, { x, y }), tur };
}

// ---- Kurulum (dışarıdayken, anahtar değişince) ----
function magaraKur() {
  _mag = { anahtar: magaraAnahtar(), oyuncu: game.player, agiz: null, agizlar: [], giris: 0, temiz: false, ilerleme: 0, ic: null, perde: null, ipucu: false, uzaklas: false };
  const yapi = typeof magaraYapiKaydi === "function" ? magaraYapiKaydi() : null; // SRN1: yapısı olan ülkede bölüm sayısına bakılmaz
  if ((!yapi && !magaraBolumSayisi(game.level || 0)) || typeof totemYerBul !== "function") return _mag;
  const plan = magaraPlanAl();
  if (plan) {
    const tur = plan.agizlar[0].tur; // tek mağara, iki kapı: ikisi de aynı tür
    _mag.agizlar = plan.agizlar.map((a) => magaraAgizYap(a.x, a.y, { x: a.nokta.x, y: a.nokta.y }, tur, MAGARA_YER.OLCEK[plan.kademe]));
    _mag.agiz = _mag.agizlar[0];
    return _mag;
  }
  const W = game.worldW, H = game.worldH;
  let yer = yapi ? magaraYapiAgizYeri() : null; // SRN1: haritadaki gerçek yeri
  // HDZ3: ağız 230 px; 70 iken bina ve duvarların üstüne biniyordu
  for (const [r, kutu] of [[118, { en: 118, boy: 98 }], [70, { en: 118, boy: 98 }], [70, undefined]]) for (const [fx, fy] of [[0.5, 0.3], [0.35, 0.7], [0.65, 0.7]]) if (!yer) yer = totemYerBul(W * fx, H * fy, r, null, kutu);
  if (!yer) return _mag;
  if (yapi) magaraYapiYukle(magaraTurSec());
  _mag.agiz = magaraAgizYap(yer.x, yer.y, null, magaraTurSec(yer.x, yer.y)); // x,y: ağzın ortası; ağız çarpışmaya girmez
  _mag.agizlar = [_mag.agiz];
  return _mag;
}

// ---- Yerleşim (MGR2): küçük odalar + 2 hücrelik dar dehlizler ----
// Saf: rnd(anahtar) → [0,1). Hücre 1 = yürünür. Oda 0 başlangıç (altta ortada, tünel), son = başlangıca en uzak oda (bekçi).
function magaraYerlesim(rnd) {
  const C = MAGARA.C, nx = MAGARA.NX, ny = MAGARA.NY, hucre = new Uint8Array(nx * ny), odalar = [], koridorlar = [];
  const icerde = (o) => o.x >= 2 && o.y >= 2 && o.x + o.w <= nx - 2 && o.y + o.h <= ny - 2;
  const carpisir = (o) => odalar.some((b) => o.x < b.x + b.w + 2 && o.x + o.w + 2 > b.x && o.y < b.y + b.h + 2 && o.y + o.h + 2 > b.y);
  const ilk = { x: Math.floor(nx / 2) - 2, y: ny - 3 - 4, w: 5, h: 4, bag: [] };
  odalar.push(ilk);
  for (let d = 0; d < 900 && odalar.length < MAGARA.ODA; d++) {
    const bi = rnd(`b${d}`) < 0.6 ? odalar.length - 1 : Math.floor(rnd(`bs${d}`) * odalar.length);
    const b = odalar[bi];
    const w = 4 + Math.floor(rnd(`w${d}`) * 3), h = 3 + Math.floor(rnd(`h${d}`) * 3);
    const yon = Math.floor(rnd(`y${d}`) * 4), ara = 3 + Math.floor(rnd(`a${d}`) * 5), kay = Math.floor(rnd(`k${d}`) * 5) - 2;
    const o = { w, h, bag: [] };
    if (yon === 0) { o.x = b.x + b.w + ara; o.y = b.y + Math.floor((b.h - h) / 2) + kay; }
    else if (yon === 1) { o.x = b.x - ara - w; o.y = b.y + Math.floor((b.h - h) / 2) + kay; }
    else if (yon === 2) { o.y = b.y - ara - h; o.x = b.x + Math.floor((b.w - w) / 2) + kay; }
    else { o.y = b.y + b.h + ara; o.x = b.x + Math.floor((b.w - w) / 2) + kay; }
    if (!icerde(o) || carpisir(o)) continue;
    const yi = odalar.length;
    odalar.push(o); o.bag.push(bi); b.bag.push(yi);
    koridorlar.push({ a: bi, b: yi, yatayOnce: rnd(`l${d}`) < 0.5 });
  }
  // en çok bir döngü: birbirine yakın, bağlı olmayan iki oda
  if (rnd("dongu") < 0.5) {
    let en = null, enD = 15;
    for (let i = 1; i < odalar.length; i++) for (let j = i + 1; j < odalar.length; j++) {
      if (odalar[i].bag.includes(j)) continue;
      const A = odalar[i], B = odalar[j];
      const dd = Math.abs(A.x + A.w / 2 - B.x - B.w / 2) + Math.abs(A.y + A.h / 2 - B.y - B.h / 2);
      if (dd < enD) { enD = dd; en = [i, j]; }
    }
    if (en) { odalar[en[0]].bag.push(en[1]); odalar[en[1]].bag.push(en[0]); koridorlar.push({ a: en[0], b: en[1], yatayOnce: rnd("dongu-l") < 0.5 }); }
  }
  const oy = (x0, y0, x1, y1) => {
    for (let y = Math.max(2, y0); y <= Math.min(ny - 3, y1); y++)
      for (let x = Math.max(2, x0); x <= Math.min(nx - 3, x1); x++) hucre[y * nx + x] = 1;
  };
  for (const o of odalar) oy(o.x, o.y, o.x + o.w - 1, o.y + o.h - 1);
  const merkez = (o) => [Math.floor(o.x + o.w / 2), Math.floor(o.y + o.h / 2)];
  for (const k of koridorlar) {
    let [ax, ay] = merkez(odalar[k.a]), [bx, by] = merkez(odalar[k.b]);
    if (!k.yatayOnce) { [ax, ay, bx, by] = [bx, by, ax, ay]; } // dikey önce = ters yönden yatay önce
    oy(Math.min(ax, bx) - 1, ay - 1, Math.max(ax, bx), ay); // yatay kol (2 hücre)
    oy(bx - 1, Math.min(ay, by) - 1, bx, Math.max(ay, by)); // dikey kol (2 hücre)
  }
  // başlangıçtan uzaklık (hücre BFS)
  const uzak = new Int32Array(nx * ny).fill(-1), kuyruk = [];
  const [sx, sy] = merkez(ilk);
  uzak[sy * nx + sx] = 0; kuyruk.push(sy * nx + sx);
  for (let q = 0; q < kuyruk.length; q++) {
    const c = kuyruk[q], x = c % nx, y = (c - x) / nx;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Yy = y + dy, n = Yy * nx + X;
      if (X < 0 || Yy < 0 || X >= nx || Yy >= ny || !hucre[n] || uzak[n] >= 0) continue;
      uzak[n] = uzak[c] + 1; kuyruk.push(n);
    }
  }
  let son = 0, sonD = -1;
  odalar.forEach((o, i) => { const [mx, my] = merkez(o); o.uzak = uzak[my * nx + mx]; if (i && o.uzak > sonD) { sonD = o.uzak; son = i; } });
  const cikmazlar = [];
  odalar.forEach((o, i) => { if (i && i !== son && o.bag.length === 1) cikmazlar.push(i); });
  return { C, nx, ny, W: nx * C, H: ny * C, hucre, odalar, koridorlar, baslangic: 0, son, cikmazlar, uzak };
}

// Yürünmez hücreleri dikdörtgenlere birleştirir (satır şeritleri, alt alta aynı şeritler tek kutu). deger: birleştirilecek hücre değeri.
function magaraDuvarlarIzgara(Y, deger = 0) {
  const { C, nx, ny, hucre } = Y, out = [];
  let acik = new Map();
  for (let y = 0; y <= ny; y++) {
    const yeni = new Map();
    if (y < ny) {
      for (let x = 0; x < nx;) {
        if (hucre[y * nx + x] !== deger) { x++; continue; }
        const x0 = x;
        while (x < nx && hucre[y * nx + x] === deger) x++;
        const k = `${x0},${x}`, eski = acik.get(k);
        if (eski) { eski.h += C; acik.delete(k); yeni.set(k, eski); }
        else yeni.set(k, { x: x0 * C, y: y * C, w: (x - x0) * C, h: C });
      }
    }
    for (const r of acik.values()) out.push(r);
    acik = yeni;
  }
  return out;
}

// ---- KYH1: düzensiz kaya hattı ----
// Kullanıcı (29 Aralık): "dönüşleri köşeli yapmayalım, kaotik olsun, girintili çıkıntılı, oval de olmasın". Hücre düzeni aynı kalır; duvar çizgisi
// yalnız KAYAYA doğru, düzensiz aralık ve derinlikte kırılır: zemin hiç daralmaz, geçit kapanmaz. Çizim, gölge ve çarpışma aynı hattı kullanır.
// Dönüş: { halkalar: [[{x, y}]], alan (zeminde artı, kayada eksi uzaklık), gx, gy, adim, uzaklik(x, y) }
function magaraKayaHatti(Y) {
  if (Y.hat) return Y.hat;
  if (Y.duz) return (Y.hat = { duz: true, halkalar: magaraDuvarlarIzgara(Y, 1).map((r) => [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }]) }); // SRN1: insan yapısı, duvar düz
  const { C, nx, ny, hucre } = Y, dolu = (x, y) => x >= 0 && y >= 0 && x < nx && y < ny && hucre[y * nx + x] === 1;
  const YON = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // zemin yürüyüş yönünün sağında: dış yan (kaya) solda
  const sag = (x, y, d) => dolu(x + [0, -1, -1, 0][d], y + [0, 0, -1, -1][d]), sol = (x, y, d) => dolu(x + [0, 0, -1, -1][d], y + [-1, 0, 0, -1][d]);
  const kenarMi = (x, y, d) => sag(x, y, d) && !sol(x, y, d), gorulen = new Set(), halkalar = [];
  const ilk = magaraOdaPx(Y, Y.odalar[0]), agiz = { x: ilk.cx, y: ilk.y + ilk.h };
  const agda = (x, y) => (Y.agKose || []).some((q) => Math.hypot(q.x - x, q.y - y) < 100);
  let no = 0;
  for (let y0 = 0; y0 <= ny; y0++) for (let x0 = 0; x0 <= nx; x0++) {
    if (!kenarMi(x0, y0, 0) || gorulen.has(`${x0},${y0},0`)) continue;
    // hücre köşelerinden geçen halka; kose: 1 = zeminin dış köşesi, -1 = kayanın çıkıntısı
    const kose = []; let x = x0, y = y0, d = 0;
    do {
      gorulen.add(`${x},${y},${d}`); x += YON[d][0]; y += YON[d][1];
      const y1 = [(d + 1) % 4, d, (d + 3) % 4].find((q) => kenarMi(x, y, q));
      if (y1 !== d) kose.push({ x, y, tur: y1 === (d + 1) % 4 ? 1 : -1, once: d, sonra: y1 });
      d = y1;
    } while (x !== x0 || y !== y0 || d !== 0);
    const h = [], r = (k) => magaraRastgele(`kh${no}-${k}`); no++;
    const boy = (a, b) => (Math.abs(b.x - a.x) + Math.abs(b.y - a.y)) * C;
    kose.forEach((a, i) => { // köşe: dışta az, çıkıntıda çok ve iki yönde farklı kırılır (kısa kenarda karşı köşeye değmez)
      const u = Math.min(boy(kose[(i + kose.length - 1) % kose.length], a), boy(a, kose[(i + 1) % kose.length])) / 2 - 14;
      const m = Math.min(u, a.tur > 0 ? 26 : 46), e = a.tur > 0 ? 2 : Math.min(8, m); if (agda(a.x * C, a.y * C)) { a.k1 = a.k2 = 4; return; } a.k1 = e + r(`k${i}`) * (m - e); a.k2 = e + r(`l${i}`) * (m - e);
    });
    kose.forEach((a, i) => {
      const b = kose[(i + 1) % kose.length], yn = YON[a.sonra], n = YON[(a.sonra + 3) % 4], uz = (Math.abs(b.x - a.x) + Math.abs(b.y - a.y)) * C;
      const v = YON[(a.once + 3) % 4], ks = a.k1, ks2 = a.k2, yakin = Math.hypot(a.x * C - agiz.x, a.y * C - agiz.y) < 110;
      const q = { x: a.x * C + (yakin ? 0 : v[0] * ks + n[0] * ks2), y: a.y * C + (yakin ? 0 : v[1] * ks + n[1] * ks2), kose: a };
      h.push(q);
      let genis = r(`g${i}`); // geniş dalga: yan yana birkaç kırık birlikte içeri girer
      for (let t = (a.tur < 0 ? a.k1 + 10 : 22) + r(`b${i}`) * 26, j = 0; t < uz - (b.tur < 0 ? b.k2 + 10 : 22); t += 18 + r(`t${i}-${j}`) * 40, j++) {
        const px = a.x * C + yn[0] * t, py = a.y * C + yn[1] * t;
        if (r(`gd${i}-${j}`) < 0.45) genis = r(`gy${i}-${j}`);
        let s = 2 + genis * genis * 46 + r(`s${i}-${j}`) * 18;
        // arkasında az kaya kalan yerde sığ; kaya çıkıntısının dibinde komşu kenarla kesişmesin; tünel ağzında düz
        const hx = Math.floor((px + n[0] * 8) / C), hy = Math.floor((py + n[1] * 8) / C); let kalin = 0;
        while (kalin < 3 && ![-1, 0, 1].some((e) => dolu(hx + n[0] * kalin + yn[0] * e, hy + n[1] * kalin + yn[1] * e))) kalin++;
        s = Math.min(s, [10, 20, 44, 66][kalin], a.tur < 0 ? t - 12 : 99, b.tur < 0 ? uz - t - 12 : 99);
        if (agda(px, py)) s = Math.min(s, 2 + r(`s${i}-${j}`) * 7);
        if (Math.hypot(px - agiz.x, py - agiz.y) < 100) s = 0;
        h.push({ x: px + n[0] * s, y: py + n[1] * s });
      }
    });
    halkalar.push(h);
  }
  // işaretli uzaklık alanı (8 px): kenar parçalarının çevresi + tek/çift kuralıyla iç/dış
  const A = 8, gx = Math.round(nx * C / A) + 1, gy = Math.round(ny * C / A) + 1, alan = new Float32Array(gx * gy).fill(80), R = 80;
  const kesim = Array.from({ length: gy }, () => []);
  for (const h of halkalar) h.forEach((p, i) => {
    const q = h[(i + 1) % h.length], dx = q.x - p.x, dy = q.y - p.y, L = dx * dx + dy * dy || 1;
    for (let iy = Math.max(0, Math.ceil((Math.min(p.y, q.y) - R) / A)); iy < gy && iy * A <= Math.max(p.y, q.y) + R; iy++) {
      const Yy = iy * A;
      for (let ix = Math.max(0, Math.ceil((Math.min(p.x, q.x) - R) / A)); ix < gx && ix * A <= Math.max(p.x, q.x) + R; ix++) {
        const ex = ix * A - p.x, ey = Yy - p.y, t = Math.max(0, Math.min(1, (ex * dx + ey * dy) / L)), ux = ex - dx * t, uy = ey - dy * t, u = ux * ux + uy * uy, k = iy * gx + ix;
        if (u < alan[k] * alan[k]) alan[k] = Math.sqrt(u);
      }
      if ((p.y > Yy) !== (q.y > Yy)) kesim[iy].push(p.x + (Yy - p.y) * dx / dy);
    }
  });
  kesim.forEach((k, iy) => { k.sort((a, b) => a - b); let i = 0; for (let ix = 0; ix < gx; ix++) { while (i < k.length && k[i] <= ix * A) i++; if (!(i & 1)) alan[iy * gx + ix] *= -1; } });
  const uzaklik = (x, y) => { // kaya hattına uzaklık (zeminde artı)
    const u = Math.max(0, Math.min(gx - 1.001, x / A)), v = Math.max(0, Math.min(gy - 1.001, y / A)), i = u | 0, j = v | 0, k = j * gx + i, a = u - i, b = v - j;
    return (alan[k] * (1 - a) + alan[k + 1] * a) * (1 - b) + (alan[k + gx] * (1 - a) + alan[k + gx + 1] * a) * b;
  };
  return (Y.hat = { halkalar, alan, gx, gy, adim: A, uzaklik });
}
// Duvara asılan süsler (sarkıt, örümcek ağı) kırılmış hatta oturur
function magaraSusOturt(Y, s) {
  const hat = magaraKayaHatti(Y); if (hat.duz) return;
  if (s.sarkit) { const y0 = s.y + 14; let y = y0 + 4; while (y > y0 - 72 && hat.uzaklik(s.x, y) > 0) y -= 2; s.y = y - 12; }
  else if (s.kose) for (const h of hat.halkalar) for (const p of h) if (p.kose && p.kose.x * Y.C === s.x && p.kose.y * Y.C === s.y) { s.x = p.x; s.y = p.y; return; }
}

function magaraOdaPx(Y, o) {
  const C = Y.C;
  return { x: o.x * C, y: o.y * C, w: o.w * C, h: o.h * C, cx: (o.x + o.w / 2) * C, cy: (o.y + o.h / 2) * C };
}

function magaraHazineler(Y) {
  const sira = Y.cikmazlar.slice();
  Y.odalar.forEach((o, i) => { if (i && i !== Y.son && !sira.includes(i)) sira.push(i); });
  if (!sira.length) sira.push(Y.son);
  const list = [], sayac = {};
  for (let i = 0; i < MAGARA.HAZINE; i++) {
    const oi = sira[i % sira.length], n = sayac[oi] = (sayac[oi] || 0) + 1, R = magaraOdaPx(Y, Y.odalar[oi]);
    const ofs = [[0, 0], [-80, 30], [80, 30], [0, -50]][(n - 1) % 4];
    list.push({ x: R.cx + ofs[0], y: R.cy + ofs[1], oda: oi, kirik: false, ilk: i === 0 });
  }
  return list;
}

// Oda içi hücre koridor ağzına (odanın dışındaki yürünür hücreye) 2 hücreden yakın mı
function magaraKoridoraYakin(Y, o, ix, iy) {
  for (let y = iy - 2; y <= iy + 2; y++) for (let x = ix - 2; x <= ix + 2; x++) {
    if (x < 0 || y < 0 || x >= Y.nx || y >= Y.ny || !Y.hucre[y * Y.nx + x]) continue;
    if (x < o.x || x >= o.x + o.w || y < o.y || y >= o.y + o.h) return true;
  }
  return false;
}

// MGR3b: süsler kurallı yerleşir (kullanıcı: "bütünlük olsun, rastgele olmasın"). Hiç zar yok; her odanın bir ROLÜ var ve süsler
// o role göre odanın dikey eksenine SİMETRİK konur. Bir çiftin iki yanından biri koridor ağzına düşüyorsa ikisi de konmaz (simetri bozulmaz).
//  giriş odası : tünelin iki yanında türe özgü süs çifti (fener/kemer…), üst köşelerde sarkıt
//  yuva odası  : ortada hayalet dehlizi (L≥8: eksenin iki yanında iki dehliz), dehlizin iki yanında dikit çifti, iki üst köşede örümcek ağı,
//                üst duvar ortasında sarkıt
//  hazine odası: hazineler ortada, dehliz üst duvar ortasında, alt köşelerde türe özgü süs çifti, üst köşelerde sarkıt
//  bekçi odası : dört iç köşede dikit (taht çerçevesi), yan duvar ortalarında türe özgü süs çifti, iki üst köşede ağ
//  koridorlar  : üstü kaya olan koridor hücrelerinde eşit aralıklı sarkıt dizisi (bölüm 10'dan sonra sıklaşır)
// Ülke/mağara türü resimleri seçer (mag-sus-<tur>-n), bölüm dehliz sayısını ve sarkıt ritmini değiştirir.
function magaraSuslar(Y, tur, hazineler, kayalar) {
  const C = Y.C, L = game.level || 1, isim = (n) => `mag-sus-${tur}-${n}`;
  const duz = [], dikili = [], dehlizler = [], dolu = kayalar.map((q) => ({ x: q.x, y: q.y }));
  const hazineOda = new Set(hazineler.map((h) => h.oda));
  const yurur = (ix, iy) => ix >= 0 && iy >= 0 && ix < Y.nx && iy < Y.ny && !!Y.hucre[iy * Y.nx + ix];
  const uygun = (o, ix, iy, d = 96) => {
    if (!yurur(ix, iy) || ix < o.x || ix >= o.x + o.w || iy < o.y || iy >= o.y + o.h) return false;
    for (let y = iy - 1; y <= iy + 1; y++) for (let x = ix - 1; x <= ix + 1; x++) // koridor ağzına bitişik olmasın
      if (yurur(x, y) && (x < o.x || x >= o.x + o.w || y < o.y || y >= o.y + o.h)) return false;
    const x = (ix + 0.5) * C, y = (iy + 0.5) * C;
    return !dolu.some((q) => Math.hypot(q.x - x, q.y - y) < d) && !hazineler.some((h) => Math.hypot(h.x - x, h.y - y) < 90);
  };
  const dik = (ix, iy, n) => { const x = (ix + 0.5) * C, y = (iy + 0.5) * C; dikili.push({ x, y, sus: isim(n), boy: n === 3 ? 92 : 104, taban: 14, duvar: { x: x - 22, y: y - 12, w: 44, h: 24 } }); dolu.push({ x, y }); };
  // eksene göre ayna çifti: sol hücre ixL ise sağ hücre o.x + o.w - 1 - (ixL - o.x)
  const ciftler = (o, adaylar, n) => adaylar.some(([ixL, iy]) => cift(o, ixL, iy, n)); // ilk uygun simetrik çift
  const cift = (o, ixL, iy, n) => { const ixR = 2 * o.x + o.w - 1 - ixL; if (ixR - ixL < 2 || !uygun(o, ixL, iy) || !uygun(o, ixR, iy)) return false; dik(ixL, iy, n); dik(ixR, iy, n); return true; };
  const ag = (o) => { duz.push({ sus: isim(1), x: o.x * C, y: o.y * C, boy: 92, kose: 1 }); duz.push({ sus: isim(1), x: (o.x + o.w) * C, y: o.y * C, boy: 92, kose: -1 }); };
  const sarkitKose = (o) => { for (const ix of [o.x, o.x + o.w - 1]) if (!yurur(ix, o.y - 1)) duz.push({ sus: isim(2), x: (ix + 0.5) * C, y: o.y * C - 14, boy: 96, sarkit: true }); };
  const sarkitOrta = (o) => { const cx = (o.x + o.w / 2) * C; if (!yurur(Math.floor(o.x + o.w / 2), o.y - 1)) duz.push({ sus: isim(2), x: cx, y: o.y * C - 14, boy: 104, sarkit: true }); };
  const dehliz = (o, i, x, y) => { dehlizler.push({ x, y, oda: i, kalan: MAGARA.DEHLIZ_HAYALET(L), sayac: 0.6 + dehlizler.length % 2, isik: 0 }); dolu.push({ x, y }); };
  Y.odalar.forEach((o, i) => {
    const cx = (o.x + o.w / 2) * C, cy = (o.y + o.h / 2) * C, alt = o.y + o.h - 1;
    if (i === 0) { // giriş
      ciftler(o, [[o.x, alt], [o.x + 1, alt], [o.x, alt - 1], [o.x, o.y]], 6);
      sarkitKose(o);
    } else if (i === Y.son) { // bekçi
      cift(o, o.x, alt, 3); if (o.h >= 4) cift(o, o.x + 1, o.y + 1, 3);
      ciftler(o, [[o.x, Math.floor(o.y + o.h / 2)], [o.x + 1, alt], [o.x + 1, o.y]], 5);
      ag(o); sarkitOrta(o);
    } else if (hazineOda.has(i)) { // hazine
      dehliz(o, i, cx, (o.y + 0.6) * C);
      ciftler(o, [[o.x, alt], [o.x + 1, alt], [o.x, alt - 1], [o.x, o.y + 1]], 5);
      sarkitKose(o);
    } else { // yuva
      if (L >= 8 && o.w >= 5) { dehliz(o, i, cx - 1.1 * C, cy); dehliz(o, i, cx + 1.1 * C, cy); }
      else dehliz(o, i, cx, cy);
      const iy = Math.floor(o.y + o.h / 2);
      ciftler(o, [[o.x, iy], [o.x, alt], [o.x + 1, alt], [o.x + 1, iy]], 3); // üst köşeler ağların
      ag(o); sarkitOrta(o);
    }
  });
  // koridor sarkıtları: üstü kaya olan, hiçbir odaya ait olmayan hücrelerde sabit ritim
  const odada = (x, y) => Y.odalar.some((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
  const ritim = L >= 10 ? 3 : 4;
  for (let y = 1; y < Y.ny - 1; y++) for (let x = 1; x < Y.nx - 1; x++) {
    if (!yurur(x, y) || yurur(x, y - 1) || odada(x, y) || x % ritim) continue;
    if (!yurur(x - 1, y) || !yurur(x + 1, y)) continue; // yalnız yatay koridorun düz kısmında
    duz.push({ sus: isim(2), x: (x + 0.5) * C, y: y * C - 14, boy: 88, sarkit: true });
  }
  return { duz, dikili, dehlizler };
}

// Kayalar da kurallı: hazine/yuva odalarının (≥5x4) alt köşelerine simetrik çift; en çok MAGARA.KAYA çift
function magaraKayalar(Y, hazineler) {
  const list = [], C = Y.C;
  const bos = (o, ix, iy) => {
    if (magaraKoridoraYakin(Y, o, ix, iy)) return false;
    const x = (ix + 0.5) * C, y = (iy + 0.5) * C;
    return !hazineler.some((h) => Math.hypot(h.x - x, h.y - y) < 110);
  };
  let cift = 0;
  for (let i = 1; i < Y.odalar.length && cift < MAGARA.KAYA; i++) {
    const o = Y.odalar[i];
    if (i === Y.son || o.w < 5 || o.h < 4) continue;
    const iy = o.y + o.h - 2, a = o.x + 1, b = o.x + o.w - 2;
    if (!bos(o, a, iy) || !bos(o, b, iy)) continue;
    for (const ix of [a, b]) { const x = (ix + 0.5) * C, y = (iy + 0.5) * C; list.push({ x, y, duvar: { x: x - 30, y: y - 18, w: 60, h: 36 } }); }
    cift++;
  }
  return list;
}

function magaraYoldaslar(P, disarida) {
  const ofs = [[-60, 8], [60, 8], [-40, 50]];
  ["bot", "bot2", "pet"].forEach((ad, i) => {
    const b = game[ad];
    if (!b || !Number.isFinite(b.x)) return;
    const s = _mag && _mag.ic && !disarida ? magaraBos(P.x + ofs[i][0], P.y + ofs[i][1], b.r || 14) : magaraDisYer(P.x + ofs[i][0], P.y + ofs[i][1], b.r || 14, P);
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

function magaraUyut(g, oda) {
  g._magUyku = { hiz: g.speed, ates: g.nextShot };
  g.speed = 0; g.nextShot = Infinity; g.oda = oda;
}
function magaraOdaUyandir(ic, oda) {
  const simdi = performance.now();
  for (const g of game.ghosts) {
    if (!g._magUyku || g.oda !== oda) continue;
    g.speed = g._magUyku.hiz;
    g.nextShot = Number.isFinite(g._magUyku.ates) ? simdi + 800 : g._magUyku.ates;
    g._magUyku = null;
    if (g.magaraBekci) magaraToast("🗿 Mağara bekçisi geldi!");
  }
  ic.uyanik[oda] = true;
}

// Odalara uyuyan hayaletler ve son odaya bekçi (girişte bir kez)
function magaraHayaletleriKur(ic) {
  const Y = ic.Y, C = Y.C, L = game.level || 1, duvarlar = game.walls;
  const n = Math.min(5, 2 + Math.floor(L / 4));
  game.walls = []; // spawnGhost'un boş yer araması kaya içinde uzun sürmesin; yer aşağıda odadan seçilir
  const yeni = [];
  Y.odalar.forEach((o, i) => {
    if (!i || i === Y.son || typeof spawnGhost !== "function") return;
    for (let k = 0; k < n; k++) {
      const once = game.ghosts.length;
      spawnGhost();
      if (game.ghosts.length <= once) continue;
      const g = game.ghosts[game.ghosts.length - 1];
      yeni.push({ g, o, i, k });
    }
  });
  game.walls = duvarlar;
  for (const { g, o, i, k } of yeni) {
    let yer = null;
    for (let d = 0; d < 24 && !yer; d++) {
      const x = (o.x + 1 + Math.floor(magaraRastgele(`hx${i}|${k}|${d}`) * Math.max(1, o.w - 2)) + 0.5) * C;
      const y = (o.y + 1 + Math.floor(magaraRastgele(`hy${i}|${k}|${d}`) * Math.max(1, o.h - 2)) + 0.5) * C;
      if (collidesWalls(x, y, g.r || 20)) continue;
      if (game.ghosts.some((h) => h !== g && h.oda === i && Math.hypot(h.x - x, h.y - y) < 44)) continue;
      yer = { x, y };
    }
    if (!yer) { const R = magaraOdaPx(Y, o); yer = magaraBos(R.cx, R.cy, g.r || 20); }
    g.x = yer.x; g.y = yer.y;
    magaraUyut(g, i);
  }
  const R = magaraOdaPx(Y, Y.odalar[Y.son]), hp = MAGARA.BEKCI_CAN(L), s = magaraBos(R.cx, R.cy, 30);
  const b = { x: s.x, y: s.y, r: 30, speed: Math.min(90, 45 + L * 2) * SBT.hizOran, hp, maxHp: hp, size: 72, magaraBekci: true, nextSound: performance.now() + 1500 };
  game.ghosts.push(b);
  magaraUyut(b, Y.son);
  ic.kuruldu = true;
}

// ---- Dünya değiştirme ----
function magaraGir(takip = false) {
  if (typeof fta === "object" && fta.h) { ftaBitir(false); fta.h = null; } // TTR1: komik hayalet haritada kalır; mağarada süresi işlemediğinden fotoğraf düğmesi ekranda takılıyordu
  const S = _mag, P = game.player;
  const tur = S.agiz ? S.agiz.tur : magaraTurSec(P.x, P.y);
  S.giris = S.agiz ? magaraYakinAgiz(S, P.x, P.y) : 0;
  const disari = {};
  for (const k of MAGARA_ALANLAR) disari[k] = game[k];
  if (Array.isArray(disari.ghosts)) disari.ghosts = disari.ghosts.filter((g) => !g.sunucu); // MGR6: oda sunucusunun hayaletleri çıkışta sunucudan yeniden gelir
  if (Array.isArray(disari.enemyProjectiles)) disari.enemyProjectiles = disari.enemyProjectiles.filter((p) => !p.sunucu);
  const yapi = typeof magaraYapiMi === "function" && magaraYapiMi(tur); // SRN1
  const Y = (yapi ? magaraYapiYerlesim.bind(null, tur) : magaraYerlesim)((k) => magaraRastgele(`y|${k}`));
  const ilk = magaraOdaPx(Y, Y.odalar[0]), tunel = { x: ilk.cx, y: ilk.y + ilk.h - 40 };
  Y.duz = !!yapi;
  const hazineler = magaraHazineler(Y), kayalar = yapi ? [] : magaraKayalar(Y, hazineler);
  const sus = yapi ? magaraYapiSuslar(Y, tur, hazineler) : magaraSuslar(Y, tur, hazineler, kayalar);
  for (const d of sus.dikili) kayalar.push(d);
  S.ic = {
    tur, disari, Y, tunel, kayalar, hazineler, tuval: null, uyanik: {}, kesif: new Uint8Array(Y.nx * Y.ny), sis: null, suslar: sus.duz, dehlizler: sus.dehlizler, isik: yapi ? MAGARA.C / Y.C * 1.6 : 0, hareketli: sus.hareketli, kapilar: sus.kapilar, canlilar: magaraCanlilar(Y, tur, tunel), canliSayac: 0,
    oyuncuEski: { x: P.x, y: P.y },
    kameraEski: game.camera ? { x: game.camera.x, y: game.camera.y } : null,
    botlar: ["bot", "bot2", "pet"].map((ad) => (game[ad] ? { ad, x: game[ad].x, y: game[ad].y } : null)),
    ghostsCaught: game.ghostsCaught,
    kuruldu: false, temiz: false, sandik: null, cikisAcik: false, cikis2: null, gecen: 0, ayrildi: false,
    ayr: new Set(), ayr2: new Set(), ayakOnce: {}, takip, // MGR6: tünelden ayrılmış avcılar; takip = istemci (kurucuyu izler)
  };
  game.worldW = Y.W; game.worldH = Y.H;
  for (const k of MAGARA_DIZILER) game[k] = [];
  game._caliSular = game.waters; game._kopruSular = game.waters; // GZD1: tembel kurucular mağarada görünmez çalı/köprü kurmasın
  P.gizli = false; P.gizliSure = 0; // GZD1: çalıda gizliyken girilirse içeride ateş edilemiyordu
  if (game.hava) game.hava.parlama = 0; // GZD1: şimşek parlaması mağarada donup kalmasın
  game.ev = null; game._yolculukDuzen = null; game._yolculukDonatilar = null;
  Y.agKose = S.ic.suslar.filter((s) => s.kose).map((s) => ({ x: s.x, y: s.y })); // örümcek ağının asıldığı köşe az kırılır
  const hat = magaraKayaHatti(Y); // KYH1: kutular kaba eleme, gerçek sınır kaya hattı
  for (const s of S.ic.suslar) magaraSusOturt(Y, s);
  game.walls = magaraDuvarlarIzgara(Y).map((o) => hat.duz ? o : Object.assign(o, { carpisma: { uzaklik: (x, y) => hat.uzaklik(x + o.x, y + o.y) } })).concat(kayalar.map((k) => k.duvar));
  P.x = tunel.x; P.y = tunel.y; P.facing = -Math.PI / 2;
  if (takip) S.ic.kuruldu = true; // MGR6: istemcide hayaletler kurucudan gelir
  else magaraHayaletleriKur(S.ic);
  magaraYoldaslar(P);
  magaraKameraOrtala();
  S.ilerleme = 0;
  S.gecisSn = 0;
  try { // MGB1: ilk girişte bir kez ipucu
    if (!localStorage.getItem("hayaletMagBilgi")) { localStorage.setItem("hayaletMagBilgi", "1"); setTimeout(() => { if (_mag && _mag.ic) magaraToast("🔎 Böceklere dokun, onları tanı!"); }, 2500); }
  } catch (e) { /* depolama kapalı */ }
}

function magaraCikisAgzi(S) { return S.agizlar.length > 1 ? S.agizlar[1 - S.giris] : S.agiz; }
function magaraCik() {
  const S = _mag, ic = S.ic, P = game.player;
  for (const k of MAGARA_ALANLAR) game[k] = ic.disari[k]; // mağaradaki pikaplar ve hayaletler atılır
  game.ghostsCaught = ic.ghostsCaught;
  const a = magaraCikisAgzi(S); // MGY1: girdiği ağızdan değil, öbüründen çıkar
  const s = a ? magaraDisYer(a.nokta.x, a.nokta.y + 40, P.r || 16, a.nokta) : ic.oyuncuEski;
  P.x = s.x; P.y = s.y; P.facing = Math.PI / 2;
  magaraYoldaslar(P, true);
  magaraKameraOrtala();
  if (ic.temiz) { S.temiz = true; magaraToast("🕳️ Mağara temizlendi!"); }
  S.ic = null; S.ilerleme = 0;
  S.uzaklas = true; // ağzın önüne konduk: uzaklaşmadan yeniden girilmesin
  S.gecisSn = 0;
}

// ---- MGR8: çevrimiçinde tek tek giriş ----
// Kullanıcı (28 Ara 2026): "biri mağaraya girince herkes mağaraya girdi bireysel girilebilir olsun". MGR6'da kurucu girince bütün oda
// taşınıyordu. Artık her oyuncu kendi mağarasına girer; içerideyken kare, çizim ve silah tek kişilik gibi işler (magaraYerel), ağ kodu
// gerçek rolü görür. Ötekiler onu ağızda, görünmez bilir (invisible 2). Kurucu girerse rol haritadaki bir oyuncuya emanet edilir.
// Haritada kimse kalmadıysa harita, biri çıkana dek durur.
let _magYerel = false, _magDevirZamani = 0;
function magaraYerelMi() { return _magYerel; }
function magaraYerel(fn) {
  const kip = online.mode;
  online.mode = null; _magYerel = true;
  try { return fn(); } finally { _magYerel = false; online.mode = kip; }
}
// Odadaki kurucu tek tek girişi biliyor mu (bilmiyorsa eski, toplu yol: magaraAgGeldi)
function magaraBireyselOda() {
  if (!magaraAg()) return false;
  if (online.mode === "host") return true;
  const uid = online.cachedRoom && online.cachedRoom.hostUid, rp = uid && online.remotePlayers && online.remotePlayers[uid];
  return !!rp && Number(rp.sv) >= MAGARA.AG_SV;
}
// Çevrimiçi odadayım ve kendi mağaramdayım (magaraYerel içindeyken false: özyineleme durur)
function magaraBireyselIc() { return !!(_mag && _mag.ic && _mag.ic.bireysel && _mag.oyuncu === game.player && magaraAg()); }
function magaraDisNokta() { return magaraBireyselIc() ? _mag.ic.disNokta : null; }

function magaraDegistir(yon) {
  const S = _mag;
  if (_magYerel || (magaraAg() && !(S.ic && S.ic.takip))) { S.degis = yon; return; } // dünya karenin ortasında değişmez
  if (yon === "gir") magaraGir(); else magaraCik();
}
function magaraDegisUygula() {
  const S = _mag, yon = S.degis, P = game.player;
  S.degis = null;
  if (yon === "gir") {
    if (S.ic || game.levelTransitioning || game.gec1 || game._yukle || P.dead) { S.perde = null; return; }
    if (window.AgSunucu && AgSunucu.magaraTemizle) AgSunucu.magaraTemizle();
    if (typeof bossSaldiriIstemciUygula === "function") bossSaldiriIstemciUygula([]);
    magaraYerel(() => magaraGir());
    const n = magaraCikisAgzi(S).nokta; // ötekiler beni çıkacağım ağızda bilir
    Object.assign(S.ic, { bireysel: true, ilkRol: online.mode, rolDegisti: false, sonDurum: null, disNokta: { x: n.x, y: n.y, dead: false, speed: P.speed, waterImmune: P.waterImmune } });
    if (online.roomId && typeof kaydimiGonder === "function") kaydimiGonder().catch(() => {}); // rolden önce "mağaradayım" gitsin
    _magDevirZamani = 0;
    return;
  }
  magaraBireyselCik(false);
  if (yon === "olum") { S.perde = null; P.dead = false; becomeSpectator(); }
  else P.invuln = Math.max(P.invuln || 0, 2); // harita ben yokken sürdü: ağızda hayalet olabilir
}
// yeniBolum: kurucudan yeni bölüm geldi, tutulan son durum uygulanmaz
function magaraBireyselCik(yeniBolum) {
  const S = _mag, ic = S.ic, kip = online.mode, son = yeniBolum ? null : ic.sonDurum;
  S.degis = null;
  magaraCik();
  if (ic.ilkRol === "host" && ic.rolDegisti) istemciDunya();
  if (kip === "client") { if (son) durumGeldi(son); return; }
  if (ic.ilkRol === "client" || ic.rolDegisti) {
    if (son) { online.mode = "client"; durumGeldi(son); }
    hostOl();
  }
}
function magaraRolDegisti(benim) {
  _mag.ic.rolDegisti = true;
  if (benim) { online.mode = "host"; durumDinlemeyiBirak(); }
  else { online.mode = "client"; stopEventsListener(); durumDinle(); }
}
// Kurucudan gelen durum: içerideyken yalnız saklanır; bölüm değiştiyse mağaradan çıkılır ve durum her zamanki gibi uygulanır
function magaraDurumTut(st) {
  if (!magaraBireyselIc()) return false;
  if (typeof st.lvl === "number" && st.lvl !== game.level) {
    magaraToast("🌟 Bölüm temiz! Sıradaki bölüm geliyor...");
    _mag.perde = null;
    magaraBireyselCik(true);
    return false;
  }
  bolgeSayimi(st);
  _mag.ic.sonDurum = st;
  return true;
}
function magaraOldu() {
  if (!_mag || !_mag.ic || !_mag.ic.bireysel || !(_magYerel || magaraAg())) return false;
  if (_mag.degis !== "olum") { game.player.hp = 0; game.player.dead = true; _mag.degis = "olum"; }
  return true;
}
// Kurucuysam: içerideyken rolü haritadaki birine ver; dışarıdayken emaneti, mağaradan çıkan asıl kurucuya geri ver
function magaraDevirDenetle(simdi) {
  const r = online.cachedRoom;
  if (online.mode !== "host" || !r || !r.players || !online.roomId || simdi < _magDevirZamani) return;
  const canli = (u) => {
    const p = r.players[u];
    return !!p && u !== online.uid && !oyuncuMagarada(p) && Number(p.sv) >= MAGARA.AG_SV && sunucuSimdi() - (Number(p.lastSeen) || 0) < 12000;
  };
  let yeni = "";
  if (magaraBireyselIc()) {
    if (online._emanet && canli(online._emanet)) yeni = online._emanet;
    else yeni = Object.keys(r.players).filter(canli).sort((a, b) => (r.players[a].joinedAt || 0) - (r.players[b].joinedAt || 0) || (a < b ? -1 : 1))[0] || "";
  } else if (online._emanet) {
    if (!r.players[online._emanet] || online._emanet === online.uid) online._emanet = null;
    else if (canli(online._emanet) && !game.levelTransitioning && !game.gec1 && !game._yukle && !game._bykTut && !(_mag && _mag.perde)) yeni = online._emanet;
  }
  _magDevirZamani = simdi + (yeni ? 1500 : 300);
  if (yeni) hostuVer(yeni);
}
// ---- MGR9: aynı mağaradaki arkadaşlar ----
// Kullanıcı (30 Ara 2026): "Online oyunda mağarada millet birbirini görmüyor." Mağara bölüm ve ülkeden kurulur: odaları ve duvarları herkeste
// aynıdır; hayaletler, sandıklar ve böcekler kişiye özel kalır. Bu yüzden arkadaş yalnız kendi yerinde çizilir (hedef olmaz, atışı görünmez).
// rp._mag: arkadaşın mağaradaki görüntüsü, haritadaki kaydından (rp.x/y = ağız) ayrı ara değerlenir. ag: konumun gönderim anı (0: konum değişmedi)
function magaraArkadasGeldi(uid, rp, np, ag) {
  if (!rp.magarada || !(np.px > 0 && np.py > 0)) { rp._mag = null; return; } // eski sürüm mağaradaki yerini göndermez (px 0)
  const M = rp._mag || (rp._mag = { _kimlik: uid, _yon: [], aimRaise: 0, recoil: 0, duruyordu: true });
  for (const k of ["name", "charKey", "costumeIdx", "gun", "hp", "maxHp", "dead"]) M[k] = rp[k];
  const z = ag || (agSaati() - (rp.akis ? rp.akis.gec : 0));
  if (np.px !== M.sx || np.py !== M.sy || np.walk !== M.sw) {
    const durdu = !(np.walk > 0) ? 0 : undefined, once = !M.sw;
    M.sx = np.px; M.sy = np.py; M.sw = np.walk;
    goruntuEkle(M, np.px, np.py, z, rp.akis && rp.akis.sik, durdu, durdu, once);
  }
  if (Number.isFinite(np.facing) && np.facing !== M.sf) { M.sf = np.facing; M._yon.push({ t: z, a: np.facing }); if (M._yon.length > 12) M._yon.shift(); }
}
// Kare başına bir kez, gerçek oda durumuyla (magaraKare)
function magaraArkadasGuncelle(dt, simdi) {
  for (const rp of Object.values(online.remotePlayers || {})) {
    const M = rp && rp._mag;
    if (!M) continue;
    const ox = M.x, oy = M.y;
    aradegerle(M, simdi, rp.akis ? akisGecikme(rp.akis, simdi) : 0);
    uzakDurus(M, ox, oy, dt);
    if (Math.abs(Math.cos(M.facing || 0)) > 0.2) M.bakisSol = Math.cos(M.facing || 0) < 0;
    if (M.yurume > 0 && Number.isFinite(M.facing)) M.aci3d = Math.atan2(Math.cos(M.facing), Math.sin(M.facing));
    else if (!Number.isFinite(M.aci3d)) M.aci3d = 0;
  }
}
// Çizilecek arkadaşlar: { uid: görüntü }. Tek kişilikte ve yanımda kimse yokken null
function magaraArkadaslar() {
  if (!_mag || !_mag.ic || !_mag.ic.bireysel || !online.remotePlayers) return null;
  let L = null;
  for (const [uid, rp] of Object.entries(online.remotePlayers)) if (rp && rp._mag && Number.isFinite(rp._mag.x)) (L || (L = {}))[uid] = rp._mag;
  return L;
}

// Oda sunucusu: ben ağızda duruyorum, görünmez ve hasarsız (AG.ekBayrak)
function magaraSunucuKare(simdi) {
  if (window.AgSunucu && AgSunucu.yuru) AgSunucu.yuru(_mag.ic.disNokta, 0, 0, -1, 0, simdi);
}
// update'in başında: true ise kareyi mağara işledi
function magaraKare(dt, simdi) {
  if (_magYerel || !magaraAg() || !game.running) return false;
  if (_mag && _mag.degis && _mag.oyuncu === game.player) magaraDegisUygula();
  magaraDevirDenetle(simdi);
  if (!magaraBireyselIc()) return false;
  magaraYerel(() => update(dt, simdi));
  if (_mag && _mag.degis) magaraDegisUygula();
  if (magaraBireyselIc()) { magaraSunucuKare(simdi); magaraArkadasGuncelle(dt, simdi); }
  hostBeklemeGostergesi(simdi);
  takimCiz(simdi);
  return true;
}

function magaraPerdeBaslat(yon) {
  const S = _mag;
  if ((typeof aeAzHareket === "function" && aeAzHareket()) || !(MAGARA.PERDE > 0)) {
    magaraDegistir(yon);
    return;
  }
  S.perde = { yon, kalan: MAGARA.PERDE, sure: MAGARA.PERDE, degisti: false };
}

// ---- Güncelleme ----
function magaraGuncelle(dt) {
  if (magaraKapali() || typeof game !== "object" || !game || !game.player || !game.running || game.paused) return;
  let S = _mag;
  if (!S || S.oyuncu !== game.player || (!S.ic && !S.perde && S.anahtar !== magaraAnahtar())) S = magaraKur();
  // MGR8: durum yeni bölüm kurulurken geldiyse ve sonra hiç değişmediyse Firebase onu bir daha göndermez: ağız istemcide hiç görünmüyordu
  if (!S.agGeldi && !S.ic && magaraIstemci() && online._sonMg && online._sonMg.l === game.level) magaraAgGeldi(online._sonMg);
  S.gecisSn = (S.gecisSn || 0) + dt; // MGR6: son giriş/çıkıştan beri oyun süresi (uzak avcılar bekletilir)
  if (S.perde) {
    const p = S.perde;
    game.player.invisibleUntil = Math.max(game.player.invisibleUntil || 0, performance.now() + 400); // ev perdesi gibi: hasar ve hedefleme yok
    p.kalan -= dt;
    if (!p.degisti && p.kalan <= p.sure / 2) {
      p.degisti = true;
      // GZD1: perde başladıktan sonra bölüm bittiyse (geçiş başladı) ya da avcı öldüyse içeri girilmez; yeni bölüm mağaranın içinde kuruluyordu
      if (p.yon === "gir" && (game.levelTransitioning || game.gec1 || game.player.dead)) { S.perde = null; S.ilerleme = 0; return; }
      magaraDegistir(p.yon);
    }
    if (p.kalan <= 0) S.perde = null;
    return;
  }
  // MGR7: mağaralı bölüm başında duyuru (istemcide kurucu mağarayı bildirdikten sonra)
  if (!S.duyuru && !S.ic && S.agiz && !S.temiz && S.gecisSn >= MAGARA.DUYURU_SN && (!magaraIstemci() || S.agGeldi) && !game.levelTransitioning) {
    S.duyuru = true; magaraToast("🕳️ Bu bölümde gizli bir mağara var!");
  }
  if (magaraIstemci() && ((S.ic && S.ic.takip) || !magaraBireyselOda())) { magaraTakipGuncelle(S, dt); return; } // MGR6: eski sürüm kurucunun mg durumunu izler (magaraAgGeldi)
  if (S.ic && S.ic.takip) { magaraPerdeBaslat("cik"); return; } // MGR6: kurucu içerideyken ayrıldı, yeni kurucu odayı dışarı alır
  if (S.ic) { magaraIcGuncelle(S.ic, dt); return; }
  const a = S.agiz, P = game.player;
  if (magaraIstemci() && !S.agGeldi) { S.ilerleme = 0; return; } // kurucu mağarayı henüz bildirmedi (ağız çizilmiyor)
  if (!a || S.temiz || S.degis || game.levelTransitioning || game.evPerde || (magaraAg() && typeof gizliKameraHedef === "function" && gizliKameraHedef())) { S.ilerleme = 0; return; } // gizli hayalet olan oyuncunun avcısını yapay zekâ yürütür: girmez
  const k = magaraYakinAgiz(S, P.x, P.y), n = S.agizlar[k].nokta, d = Math.hypot(P.x - n.x, P.y - n.y);
  if (S.onAgiz !== k) { S.onAgiz = k; S.ilerleme = 0; }
  if (!S.ipucu && d < 200) { S.ipucu = true; magaraToast("🕳️ Mağaraya gir: önünde dur!"); }
  if (S.uzaklas && d > MAGARA.GIRIS_YARICAP + 24) S.uzaklas = false;
  // MGR8: yalnız kendi avcım; çıkıştan sonra önce uzaklaşmalı
  let yakin = !P.dead && !S.uzaklas && !game._aracIci && d < MAGARA.GIRIS_YARICAP;
  if (yakin && magaraUyumsuz()) {
    if (!S.uyumsuzIpucu) { S.uyumsuzIpucu = true; magaraToast("🕳️ Mağara için arkadaşların oyunu güncellemeli"); }
    yakin = false;
  }
  if (yakin) {
    S.ilerleme += dt;
    if (S.ilerleme >= MAGARA.GIRIS_SURE) { S.ilerleme = 0; magaraPerdeBaslat("gir"); }
  } else S.ilerleme = 0;
}

// ---- MGR6: çevrimiçi (kurucu → istemci) ----
// Kurucunun her durum yazımına eklenen küçük paket: l bölüm, d içeride mi, x/y ağız ortası, nx/ny giriş noktası, i ilerleme (0-10:
// dışarıda giriş, içeride sandık), s bitler (1 mağara temizlendi, 2 sandık açık, 4 dışarıda bu mağara bitti), h kırık hazineler, z dolu dehlizler
function magaraAgPaket() {
  if (!magaraAg() || online.mode !== "host" || online._mgYok || typeof game !== "object" || !game || !game.player) return null;
  const S = _mag, o = { l: game.level | 0, d: 0, s: 0, i: 0, h: 0, z: 0 };
  if (!S || S.oyuncu !== game.player || (!S.ic && S.anahtar !== magaraAnahtar())) return o; // TTR3: yeni bölümün ilk paketinde önceki bölümün ağzı yollanmasın
  const ic = S.ic;
  if (S.agiz) { o.x = Math.round(S.agiz.x); o.y = Math.round(S.agiz.y); o.nx = Math.round(S.agiz.nokta.x); o.ny = Math.round(S.agiz.nokta.y); }
  // MGY1: ikinci ağız, dışarıda boş duran h (orta) ve z (giriş noktası) alanlarında: x * 10000 + y. Firebase kuralı değişmez; eski sürüm okumaz.
  if (S.agizlar[1] && (!ic || ic.bireysel)) { const b = S.agizlar[1]; o.h = Math.round(b.x) * 10000 + Math.round(b.y); o.z = Math.round(b.nokta.x) * 10000 + Math.round(b.nokta.y); }
  if (ic && !ic.takip && !ic.bireysel) {
    o.d = 1;
    if (ic.temiz) o.s |= 1;
    if (ic.sandik && ic.sandik.acik) o.s |= 2;
    ic.hazineler.forEach((q, k) => { if (q.kirik && k < 30) o.h |= 1 << k; });
    ic.dehlizler.forEach((q, k) => { if (q.kalan > 0 && k < 30) o.z |= 1 << k; });
    if (ic.sandik && !ic.sandik.acik) o.i = Math.round(Math.min(1, ic.sandik.ilerleme) * 10);
  } // MGR8: giriş ilerlemesi ve bitmiş mağara kişiye ait, odaya yazılmaz
  return o;
}

// İstemci: kurucunun mg paketi (game.js durumGeldi, g/p uygulanmadan önce). Dünya hemen değişir (pikaplar doğru diziye girsin);
// kararma perdesi yarısından (tam karanlık) başlayıp açılır.
function magaraAgGeldi(mg) {
  if (!magaraIstemci() || !mg || typeof game !== "object" || !game || !game.player || !game.running) return;
  if ((Number(mg.l) | 0) !== (game.level | 0)) { if (magaraIcinde()) _mag = null; return; } // bölüm değişiyor: yeni bölüm dünyayı kendisi kurar
  let S = _mag;
  if (!S || S.oyuncu !== game.player || (!S.ic && !S.perde && S.anahtar !== magaraAnahtar())) S = magaraKur();
  S.agGeldi = true;
  if (Number.isFinite(mg.x) && Number.isFinite(mg.y) && Number.isFinite(mg.nx) && Number.isFinite(mg.ny)) {
    const A = [[mg.x, mg.y, mg.nx, mg.ny]], h = Number(mg.h) || 0, z = Number(mg.z) || 0;
    if (mg.d !== 1 && h >= 10000 && z >= 10000) A.push([Math.floor(h / 10000), h % 10000, Math.floor(z / 10000), z % 10000]);
    const ayni = S.agizlar.length === A.length && A.every((q, i) => Math.round(S.agizlar[i].x) === q[0] && Math.round(S.agizlar[i].y) === q[1] && Math.round(S.agizlar[i].nokta.x) === q[2] && Math.round(S.agizlar[i].nokta.y) === q[3]);
    if (!ayni && !(S.ic && !S.ic.takip) && !S.perde) {
      const tur = magaraTurSec(mg.x, mg.ny);
      S.agizlar = A.map((q) => magaraAgizYap(q[0], q[1], { x: q[2], y: q[3] }, tur)); S.agiz = S.agizlar[0];
    }
  }
  else if (mg.d !== 1 && S.agiz && !S.ic && !S.perde) { S.agiz = null; S.agizlar = []; S.ilerleme = 0; } // TTR3: kurucuda bu bölümde ağız yok (önceki bölümden kalan ağız konukta 3. bölümde de duruyordu)
  if (magaraBireyselOda() && !(S.ic && S.ic.takip)) return; // MGR8: herkes kendi girer
  const s = Number(mg.s) | 0, i = Math.max(0, Math.min(10, Number(mg.i) | 0)) / 10;
  const perde = (yon) => {
    if ((typeof aeAzHareket === "function" && aeAzHareket()) || !(MAGARA.PERDE > 0)) return;
    S.perde = { yon, kalan: MAGARA.PERDE / 2, sure: MAGARA.PERDE, degisti: true };
  };
  if (mg.d === 1 && !S.ic) { magaraGir(true); perde("gir"); }
  else if (mg.d !== 1 && S.ic) { S.ic.temiz = !!(s & 1) || S.ic.temiz; magaraCik(); perde("cik"); }
  if (s & 4) S.temiz = true;
  const ic = S.ic;
  if (!ic) { S.ilerleme = S.temiz ? 0 : i * MAGARA.GIRIS_SURE; return; }
  const h = Number(mg.h) | 0, z = Number(mg.z) | 0;
  ic.hazineler.forEach((q, k) => {
    if (q.kirik || !(h & (1 << k))) return;
    q.kirik = true;
    if (typeof showFloat === "function") showFloat("💰", q.x, q.y - 30);
    magaraSes("buy");
  });
  ic.dehlizler.forEach((q, k) => { q.kalan = (z & (1 << k)) ? Math.max(1, q.kalan) : 0; });
  if ((s & 1) && !ic.temiz) {
    ic.temiz = true;
    const R = magaraOdaPx(ic.Y, ic.Y.odalar[ic.Y.son]);
    ic.sandik = { x: R.cx, y: R.cy, i: 3, bolge: 77, tur: "sandik", acik: false, acZaman: 0, ilerleme: 0 };
    magaraToast("✨ Mağara temizlendi! Hazine sandığını aç");
    magaraSes("levelUp");
  }
  const sd = ic.sandik;
  if (sd && !sd.acik) {
    sd.ilerleme = i;
    if (s & 2) {
      sd.ilerleme = 0; sd.acik = true; sd.acZaman = performance.now();
      magaraSes("buy");
      ic.cikisAcik = true;
      ic.cikis2 = magaraCikis2Yer(ic, sd);
      magaraToast("🚪 Çıkış açıldı: tünelden dışarı çık");
    }
  }
}

// İstemci karesi: dışarıda yalnız ipucu; içeride keşif sisi ve böcekler (karar kurucuda)
function magaraTakipGuncelle(S, dt) {
  const P = game.player;
  if (!S.ic) {
    const a = S.agiz;
    if (a && S.agGeldi && !S.temiz && !S.ipucu && S.agizlar.some((q) => Math.hypot(P.x - q.nokta.x, P.y - q.nokta.y) < 200)) { S.ipucu = true; magaraToast("🕳️ Mağaraya gir: önünde dur!"); }
    return;
  }
  const ic = S.ic;
  ic.gecen += dt;
  for (const d of ic.dehlizler) d.isik = Math.max(0, d.isik - dt);
  magaraKesifGuncelle(ic);
  magaraCanliGuncelle(ic, dt);
  magaraErkenCikisIpucu(ic);
}

// Çevrimiçi erken çıkış: herkes tünelde toplanınca. Tünelde tek bekleyene bir kez söylenir.
function magaraErkenCikisIpucu(ic) {
  if (!magaraAg() || ic.cikisAcik || ic.erkenIpucu || ic.gecen < MAGARA.CIKIS_ERKEN || !online.remotePlayers || !Object.keys(online.remotePlayers).length) return;
  const P = game.player, dT = Math.hypot(P.x - ic.tunel.x, P.y - ic.tunel.y);
  if (dT > MAGARA.CIKIS_YARICAP + 30) ic.yerelAyrildi = true;
  if (!P.dead && ic.yerelAyrildi && dT < MAGARA.CIKIS_YARICAP) { ic.erkenIpucu = true; magaraToast("🚪 Herkes tünelde toplanınca dışarı çıkılır"); }
}

// MGR3: avcının çevresindeki hücreler görülmüş olur (sis bir daha tam kararmaz)
function magaraKesifGuncelle(ic) {
  const P = game.player, Y = ic.Y, C = Y.C, R = MAGARA.KESIF * (ic.isik || 1), px = P.x / C, py = P.y / C;
  for (let y = Math.max(0, Math.floor(py - R)); y <= Math.min(Y.ny - 1, Math.ceil(py + R)); y++)
    for (let x = Math.max(0, Math.floor(px - R)); x <= Math.min(Y.nx - 1, Math.ceil(px + R)); x++)
      if (Math.hypot(x + 0.5 - px, y + 0.5 - py) <= R) ic.kesif[y * Y.nx + x] = 1;
}

// Hücre başına bir piksellik sis tuvali: görülmemiş 1, görülmüş GORULMUS, fener içinde 0'a iner; büyütülünce yumuşar
function magaraSisCiz(ctx, ic) {
  const Y = ic.Y, C = Y.C, P = game.player;
  if (!ic.sis) {
    const t = document.createElement("canvas"); t.width = Y.nx; t.height = Y.ny;
    const c = t.getContext("2d");
    if (!c) return;
    ic.sis = { t, c, v: c.createImageData(Y.nx, Y.ny) };
  }
  const { t, c, v } = ic.sis, d = v.data, px = P.x / C, py = P.y / C, A = MAGARA.ISIK_HUCRE * (ic.isik || 1), B = MAGARA.ISIK_SON * (ic.isik || 1), G = ic.isik ? 0.45 : MAGARA.GORULMUS; // SRN1: kandilli yapılar daha aydınlık
  const ark = Object.values(magaraArkadaslar() || {}); // MGR9: arkadaşın feneri de çevresini aydınlatır (karanlıkta da görünür; keşfedilmiş sayılmaz)
  for (let y = 0; y < Y.ny; y++) for (let x = 0; x < Y.nx; x++) {
    const i = y * Y.nx + x, u = Math.hypot(x + 0.5 - px, y + 0.5 - py);
    const fener = u <= A ? 0 : u >= B ? 1 : (u - A) / (B - A);
    let s = ic.kesif[i] ? fener * G : 1;
    for (const o of ark) { const v = Math.hypot(x + 0.5 - o.x / C, y + 0.5 - o.y / C); if (v < B) s = Math.min(s, v <= A ? 0 : (v - A) / (B - A)); }
    d[i * 4 + 3] = Math.round(s * 255); // görülmemiş: kapkara (fener yarıçapı KESIF'ten küçük, hep görülmüş)
  }
  c.putImageData(v, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(t, -game.camera.x, -game.camera.y, Y.nx * C, Y.ny * C);
  ctx.restore();
}

// MGR3: uyanmış odanın dehlizlerinden aralıklı ek hayalet çıkar (dehliz tükenmeden mağara temizlenmez)
function magaraDehlizGuncelle(ic, dt) {
  for (const d of ic.dehlizler) {
    d.isik = Math.max(0, d.isik - dt);
    if (d.kalan <= 0 || !ic.uyanik[d.oda] || game.player.dead || typeof spawnGhost !== "function") continue;
    d.sayac -= dt;
    if (d.sayac > 0) continue;
    d.sayac = MAGARA.DEHLIZ_ARA;
    const once = game.ghosts.length, duvarlar = game.walls;
    game.walls = []; // boş yer araması kaya içinde uzun sürmesin; yer dehlizin ağzı
    spawnGhost();
    game.walls = duvarlar;
    d.kalan--;
    if (game.ghosts.length <= once) continue;
    const g = game.ghosts[game.ghosts.length - 1];
    g.x = d.x; g.y = d.y - 6; g.oda = d.oda; g._yumusakBas = 0.6;
    d.isik = 0.6;
  }
}

// Oyuncu bir odaya girince (ya da uyuyan hayalete UYANMA px yaklaşınca, ya da hayalet hasar alınca) o odanın hepsi uyanır
function magaraUyanmaGuncelle(ic) {
  const Y = ic.Y, C = Y.C, avcilar = magaraAvcilar().filter((o) => !o.dead); // MGR6: odadaki her avcı uyandırır
  for (const P of avcilar) {
    Y.odalar.forEach((o, i) => {
      if (ic.uyanik[i]) return;
      if (P.x > (o.x - 1) * C && P.x < (o.x + o.w + 1) * C && P.y > (o.y - 1) * C && P.y < (o.y + o.h + 1) * C) magaraOdaUyandir(ic, i);
    });
  }
  for (const g of game.ghosts) {
    if (!g._magUyku || ic.uyanik[g.oda]) continue;
    if ((Number.isFinite(g.maxHp) && g.hp < g.maxHp) || avcilar.some((P) => Math.hypot(g.x - P.x, g.y - P.y) < MAGARA.UYANMA)) magaraOdaUyandir(ic, g.oda);
  }
}

// ---- MGR5: zeminde yürüyen böcekler ve mağara hayvanları; MGB1: ezilmezler, avcı gelince kaçışırlar ----
function magaraYurunur(Y, x, y) {
  const ix = Math.floor(x / Y.C), iy = Math.floor(y / Y.C);
  return ix >= 0 && iy >= 0 && ix < Y.nx && iy < Y.ny && Y.hucre[iy * Y.nx + ix] === 1 && !(Y.su && Y.su[iy * Y.nx + ix]); // SRN1: böcekler suya girmez
}
function magaraCanlilar(Y, tur, tunel) {
  const havuz = magaraCanliHavuz(tur), adet = MAGARA.CANLI(game.level || 0), C = Y.C, liste = [], hucreler = [];
  for (let iy = 0; iy < Y.ny; iy++) for (let ix = 0; ix < Y.nx; ix++) {
    if (Y.hucre[iy * Y.nx + ix] !== 1 || (Y.su && Y.su[iy * Y.nx + ix])) continue;
    const x = (ix + 0.5) * C, y = (iy + 0.5) * C;
    if (Math.hypot(x - tunel.x, y - tunel.y) > 3 * C) hucreler.push([x, y]);
  }
  if (!hucreler.length) return liste;
  for (let i = 0; i < adet; i++) {
    const tip = havuz[i % havuz.length], v = MAGARA_CANLI[tip];
    const [x, y] = hucreler[Math.floor(magaraRastgele(`cy${i}`) * hucreler.length)];
    liste.push({ tip, boy: v[0], hiz: v[1], cevik: v[2], selam: 0, x: x + (magaraRastgele(`cx${i}`) - 0.5) * C * 0.6, y: y + (magaraRastgele(`cz${i}`) - 0.5) * C * 0.6,
      yon: magaraRastgele(`cd${i}`) * Math.PI * 2, sayac: magaraRastgele(`cs${i}`) * 2, dur: false, kac: 0, temas: false, adim: magaraRastgele(`ca${i}`) * 6 });
  }
  return liste;
}
function magaraCanliGuncelle(ic, dt) {
  const Y = ic.Y, ayakOnce = ic.ayakOnce || (ic.ayakOnce = {});
  // MGR6: her avcının ayağı (böcekler çevrimiçide arkadaşlardan da kaçar); en yakın ayak sayılır
  const ayaklar = [];
  for (const o of magaraAvcilar()) {
    const once = ayakOnce[o.id] || o;
    ayaklar.push({ x: o.x, y: o.y, r: o.ben ? (game.player.r || 18) : 18, yuruyor: !o.dead && Math.hypot(o.x - once.x, o.y - once.y) > 0.4 });
    ayakOnce[o.id] = { x: o.x, y: o.y };
  }
  const zar = (k) => magaraRastgele(`cr|${ic.canliSayac++}|${k}`);
  for (let i = ic.canlilar.length - 1; i >= 0; i--) {
    const c = ic.canlilar[i];
    let P = ayaklar[0], uz = Infinity;
    for (const a of ayaklar) { const u = Math.hypot(c.x - a.x, c.y - a.y); if (u < uz) { uz = u; P = a; } }
    const yuruyor = P.yuruyor;
    // ayak altı: temas başladığında canlı ayağın altından sıçrayıp kaçar
    const deger = yuruyor && uz < P.r * 0.8 + c.boy * 0.3;
    if (deger && !c.temas) {
      c.kac = 0.9; c.yon = Math.atan2(c.y - P.y, c.x - P.x);
      magaraCanliSes(magaraCanliSesAdi(c.tip, ic.canliSayac), c.x, c.y, 0.5);
    }
    c.temas = deger;
    if (c.selam > 0) c.selam = Math.max(0, c.selam - dt);
    // davranış: dolaş, ara sıra dur; avcı yaklaşıp yürürse kaç
    if (yuruyor && uz < MAGARA.CANLI_KACIS && c.kac <= 0 && zar("k") < c.cevik * dt * 6) { c.kac = 0.7; c.yon = Math.atan2(c.y - P.y, c.x - P.x) + (zar("ky") - 0.5); magaraCanliSes(magaraCanliSesAdi(c.tip, ic.canliSayac), c.x, c.y, 0.35); }
    c.sayac -= dt;
    if (c.sayac <= 0) {
      if ((c.tip === 9 || c.tip === 15 || c.tip === 18) && uz < 520 && zar("ses") < 0.25) magaraCanliSes(magaraCanliSesAdi(c.tip, ic.canliSayac), c.x, c.y, 0.3);
      c.dur = zar("d") < 0.3;
      c.yon += (zar("y") - 0.5) * 2.2;
      c.sayac = 0.6 + zar("s") * 2.2;
    }
    let hiz = c.dur ? 0 : c.hiz;
    if (c.kac > 0) { c.kac -= dt; hiz = c.hiz * 2.4 + 40; }
    if (!hiz) continue;
    const nx = c.x + Math.cos(c.yon) * hiz * dt, ny = c.y + Math.sin(c.yon) * hiz * dt, k = c.boy * 0.45;
    if (magaraYurunur(Y, nx + Math.cos(c.yon) * k, ny + Math.sin(c.yon) * k)) { c.x = nx; c.y = ny; c.adim += hiz * dt / 12; }
    else { c.yon += Math.PI * (0.6 + zar("g") * 0.8); c.sayac = 0.4 + zar("gs"); }
  }
}
function magaraCanliCiz(ctx, ic) {
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  for (const c of ic.canlilar) {
    // ChatGPT yürüme kareleri (MG34-MG41): yürürken A/B değişir; duruyorsa A. Kareler yoksa tek resim
    const kare = !c.dur && Math.floor(c.adim) % 2 ? "b" : "a";
    const g = magaraGorsel(`mag-canli-${c.tip}-${kare}`) || magaraGorsel(`mag-canli-${c.tip}`);
    if (!g) continue;
    const o = c.boy / Math.max(g.naturalWidth, g.naturalHeight), w = g.naturalWidth * o, h = g.naturalHeight * o;
    const kipir = c.dur || az ? 0 : Math.sin(c.adim * Math.PI) * 0.05;
    const zip = c.selam > 0 && !az ? Math.abs(Math.sin(c.selam * Math.PI * 2.7)) : 0; // MGB1: dokununca sevinçle zıplar
    ctx.save(); ctx.translate(c.x, c.y - zip * 16); ctx.rotate(c.yon + Math.PI / 2 + kipir + zip * 0.18); if (zip) ctx.scale(1 + zip * 0.22, 1 + zip * 0.22);
    ctx.drawImage(g, -w / 2, -h / 2, w, h); ctx.restore();
  }
}

function magaraIcGuncelle(ic, dt) {
  const P = game.player;
  ic.gecen += dt;
  magaraUyanmaGuncelle(ic);
  magaraKesifGuncelle(ic);
  magaraDehlizGuncelle(ic, dt);
  magaraCanliGuncelle(ic, dt);
  if (ic.kuruldu && !ic.temiz && !game.ghosts.length && ic.dehlizler.every((d) => d.kalan <= 0)) {
    ic.temiz = true;
    const R = magaraOdaPx(ic.Y, ic.Y.odalar[ic.Y.son]);
    ic.sandik = { x: R.cx, y: R.cy, i: 3, bolge: 77, tur: "sandik", acik: false, acZaman: 0, ilerleme: 0 };
    magaraToast("✨ Mağara temizlendi! Hazine sandığını aç");
    magaraSes("levelUp");
  }
  const avcilar = magaraAvcilar().filter((o) => !o.dead); // MGR6: hazine, sandık ve çıkış için odadaki her avcı
  if (avcilar.length) {
    const L = game.level || 1;
    ic.hazineler.forEach((h, i) => {
      if (h.kirik || !avcilar.some((P) => Math.hypot(P.x - h.x, P.y - h.y) < 44)) return;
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
      if (avcilar.some((P) => Math.hypot(P.x - s.x, P.y - s.y) < 60)) {
        s.ilerleme += dt / sure;
        if (s.ilerleme >= 1) {
          s.ilerleme = 0; s.acik = true; s.acZaman = performance.now();
          magaraSes("buy");
          if (typeof _sandikGanimetDusur === "function") _sandikGanimetDusur(s);
          ic.cikisAcik = true;
          ic.cikis2 = magaraCikis2Yer(ic, s); // bekçi odasından da çıkılır: uzun yolu geri yürümesin
          for (const o of avcilar) if (Math.hypot(o.x - ic.cikis2.x, o.y - ic.cikis2.y) > MAGARA.CIKIS_YARICAP + 30) ic.ayr2.add(o.id);
          magaraToast("🚪 Çıkış açıldı: tünelden dışarı çık");
        }
      } else s.ilerleme = 0;
    }
  }
  // çıkış: tünelden bir kez ayrıldıktan sonra yeniden yaklaşınca (temizlenmediyse mağara durumu atılır).
  // MGR6: sandık açıldıysa tünele (ya da bekçi odasındaki çıkışa) dönen herhangi bir avcı herkesi çıkarır; erken çıkış için
  // yaşayan bütün avcılar tünelde toplanmalı (bir çocuk kazayla herkesi dışarı almasın). Çevrimdışında tek avcı: eskisi gibi.
  const tunelde = (o) => Math.hypot(o.x - ic.tunel.x, o.y - ic.tunel.y) < MAGARA.CIKIS_YARICAP;
  for (const o of avcilar) {
    if (Math.hypot(o.x - ic.tunel.x, o.y - ic.tunel.y) > MAGARA.CIKIS_YARICAP + 30) ic.ayr.add(o.id);
    if (ic.cikis2 && Math.hypot(o.x - ic.cikis2.x, o.y - ic.cikis2.y) > MAGARA.CIKIS_YARICAP + 30) ic.ayr2.add(o.id);
  }
  if (avcilar.length) {
    if (ic.cikisAcik && avcilar.some((o) => ic.ayr.has(o.id) && tunelde(o))) { magaraPerdeBaslat("cik"); return; }
    if (!ic.cikisAcik && ic.gecen >= MAGARA.CIKIS_ERKEN && avcilar.every((o) => ic.ayr.has(o.id) && tunelde(o))) { magaraPerdeBaslat("cik"); return; }
    if (ic.cikis2 && avcilar.some((o) => ic.ayr2.has(o.id) && Math.hypot(o.x - ic.cikis2.x, o.y - ic.cikis2.y) < MAGARA.CIKIS_YARICAP)) { magaraPerdeBaslat("cik"); return; }
  }
  magaraErkenCikisIpucu(ic);
}

// Bekçi odasında sandıktan en uzak, duvara değmeyen hücre ortası (ikinci çıkış)
function magaraCikis2Yer(ic, s) {
  const Y = ic.Y, o = Y.odalar[Y.son], C = Y.C;
  let en = null, enD = -1;
  for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
    const px = (x + 0.5) * C, py = (y + 0.5) * C;
    if (collidesWalls(px, py, 24)) continue;
    const d = Math.hypot(px - s.x, py - s.y);
    if (d > enD) { enD = d; en = { x: px, y: py }; }
  }
  return en || magaraBos(s.x, s.y + 110, 20);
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
  if (S && S.agizlar) S.agizlar.forEach((a, i) => magaraAgizCiz(ctx, kip, a, i));
}
function magaraAgizCiz(ctx, kip, a, sira) {
  const S = _mag;
  if (magaraKapali() || !S || S.ic || !S.agiz || S.oyuncu !== game.player) return;
  if (magaraIstemci() && !S.agGeldi) return; // MGR6: kurucu mağarayı bilmiyorsa (eski sürüm) istemcide ağız görünmez
  const P = game.player, alt = a.y + a.h / 2;
  if (game.camera && (a.x + a.w < game.camera.x || a.x - a.w > game.camera.x + game.W || a.y + a.h < game.camera.y || a.y - a.h > game.camera.y + game.H)) return;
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
  if (!S.temiz && S.ilerleme > 0 && (S.onAgiz || 0) === sira) magaraHalka(ctx, a.nokta.x, a.nokta.y - 56, S.ilerleme / MAGARA.GIRIS_SURE);
}

// Kayalar: on=false oyuncunun gerisindekiler (zeminde), on=true önündekiler
function magaraKayaCiz(ctx, on) {
  const ic = _mag.ic, P = game.player, g = magaraGorsel(`mag-kaya-${ic.tur}`);
  for (const k of ic.kayalar) {
    const alt = k.y + (k.taban || 18);
    if ((alt > P.y) !== on) continue;
    const gk = k.sus ? magaraGorsel(k.sus) : g;
    if (gk) {
      const o = (k.boy || 96) / Math.max(gk.naturalWidth, gk.naturalHeight), w = gk.naturalWidth * o, h = gk.naturalHeight * o;
      ctx.drawImage(gk, k.x - w / 2, alt - h, w, h);
      continue;
    }
    if (k.sus) continue; // süs resmi yoksa çizilmez
    ctx.save();
    ctx.fillStyle = "#6b7280"; ctx.strokeStyle = "#374151"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(k.x, alt - 26, 36, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

// Girişte bir kez: kaya + zemin + duvar dibi gölgesi yarı çözünürlükte bir tuvale (her karede tek drawImage)
function magaraTuvalKur(ic) {
  if (typeof document === "undefined") return null;
  const Y = ic.Y, C = Y.C, W = Y.W, H = Y.H, K = 0.5;
  const tv = document.createElement("canvas");
  tv.width = Math.round(W * K); tv.height = Math.round(H * K);
  const c = tv.getContext("2d");
  if (!c) return null;
  c.scale(K, K);
  const renk = MAGARA_RENK[ic.tur] || MAGARA_RENK.kristal, g = magaraGorsel(`mag-ic-${ic.tur}`);
  const desen = (x0, y0, x1, y1) => {
    if (!g) return null;
    const w = g.naturalWidth, h = g.naturalHeight, pc = document.createElement("canvas");
    pc.width = Math.max(1, Math.round(w * (x1 - x0))); pc.height = Math.max(1, Math.round(h * (y1 - y0)));
    pc.getContext("2d").drawImage(g, w * x0, h * y0, pc.width, pc.height, 0, 0, pc.width, pc.height);
    return c.createPattern(pc, "repeat");
  };
  const doku = (ad) => { const d = magaraGorsel(ad); return d ? c.createPattern(d, "repeat") : null; };
  // kaya: ChatGPT duvar dokusu (MG10…), yoksa iç resmin üst şeridi
  c.fillStyle = renk.tas; c.fillRect(0, 0, W, H);
  const kaya = doku(`mag-duvar-${ic.tur}`) || desen(0.1, 0, 0.9, 0.2);
  if (kaya) { c.save(); c.globalAlpha = 0.9; c.fillStyle = kaya; c.fillRect(0, 0, W, H); c.restore(); }
  c.fillStyle = "rgba(0,0,0,0.28)"; c.fillRect(0, 0, W, H); // duvar zeminden koyu
  const K2 = magaraKayaHatti(Y), yol = new Path2D(); // KYH1: düzensiz kaya hattı (çarpışma da aynı hattı kullanır)
  for (const h of K2.halkalar) { h.forEach((p, i) => (i ? yol.lineTo(p.x, p.y) : yol.moveTo(p.x, p.y))); yol.closePath(); }
  c.fillStyle = doku(`mag-zemin-${ic.tur}`) || desen(0.3, 0.35, 0.7, 0.75) || renk.zemin;
  c.fill(yol, "evenodd");
  // zemin düz durmasın: biraz koyulaştır ve belirlenimli lekeler (maden dokusu çok parlak: daha koyu)
  c.save(); c.clip(yol, "evenodd");
  c.fillStyle = `rgba(0,0,0,${ic.tur === "maden" ? 0.3 : 0.14})`; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) {
    const x = magaraRastgele(`lx${i}`) * W, y = magaraRastgele(`ly${i}`) * H, r = 30 + magaraRastgele(`lr${i}`) * 90;
    c.fillStyle = i % 3 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.05)";
    c.beginPath(); c.ellipse(x, y, r, r * 0.6, magaraRastgele(`la${i}`) * Math.PI, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  // duvar kenarları (GRS1): gölge ve dudak, kaya hattına uzaklıktan tek parça hesaplanır (köşede kesilmez, iki kat koyulaşmaz)
  const F = K2.alan, D = 44, gw = K2.gx, gh = K2.gy, A = K2.adim;
  const golgeler = [0, 1].map(() => { const t = document.createElement("canvas"); t.width = gw; t.height = gh; const x = t.getContext("2d"); return { t, x, v: x.createImageData(gw, gh) }; });
  const vz = golgeler[0].v.data, vk = golgeler[1].v.data;
  for (let i = 0; i < gw * gh; i++) {
    const u = F[i];
    if (u > -A * 2 && u < D) { const o = 1 - Math.max(0, u) / D; vz[i * 4 + 3] = 255 * 0.64 * o * (0.55 + 0.45 * o); }
    if (u < A * 2 && u > -20) { vk[i * 4] = vk[i * 4 + 1] = vk[i * 4 + 2] = 255; vk[i * 4 + 3] = 255 * 0.09 * Math.min(1, (20 + u) / 10); }
  }
  for (const q of golgeler) q.x.putImageData(q.v, 0, 0);
  const tas = new Path2D(); tas.rect(0, 0, W, H); tas.addPath(yol);
  c.imageSmoothingEnabled = true;
  c.save(); c.clip(yol, "evenodd"); c.drawImage(golgeler[0].t, -A / 2, -A / 2, gw * A, gh * A); c.restore();
  c.save(); c.clip(tas, "evenodd"); c.drawImage(golgeler[1].t, -A / 2, -A / 2, gw * A, gh * A); c.restore();
  c.strokeStyle = "rgba(0,0,0,0.55)"; c.lineWidth = 5; c.lineJoin = "miter"; c.miterLimit = 3; c.stroke(yol);
  // tünel ağzı (başlangıç odasının alt kenarı)
  const ilk = magaraOdaPx(Y, Y.odalar[0]);
  c.fillStyle = "#0b0806";
  c.beginPath(); c.ellipse(ilk.cx, ilk.y + ilk.h, 74, 44, 0, Math.PI, 0); c.fill();
  return tv;
}

function magaraIcZeminCiz(ctx) {
  if (magaraKapali() || !magaraIcinde()) return;
  const ic = _mag.ic, Y = ic.Y, W = Y.W, H = Y.H, renk = MAGARA_RENK[ic.tur] || MAGARA_RENK.kristal;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const yapi = typeof magaraYapiMi === "function" && magaraYapiMi(ic.tur); // SRN1
  const resimli = yapi ? magaraYapiResimHazir(ic.tur) : !!(magaraGorsel(`mag-zemin-${ic.tur}`) && magaraGorsel(`mag-duvar-${ic.tur}`));
  if (!ic.tuval || (!ic.tuvalResimli && resimli)) { ic.tuval = yapi ? magaraYapiTuval(ic) : magaraTuvalKur(ic); ic.tuvalResimli = resimli; } // dokular sonradan yüklenirse yeniden
  ctx.save();
  if (ic.tuval) ctx.drawImage(ic.tuval, 0, 0, W, H);
  else {
    ctx.fillStyle = renk.tas; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = renk.zemin;
    for (const h of magaraKayaHatti(Y).halkalar) { ctx.beginPath(); for (const p of h) ctx.lineTo(p.x, p.y); ctx.fill(); }
  }
  if (yapi) magaraYapiZeminCiz(ctx, ic);
  magaraSusCiz(ctx, ic);
  magaraCanliCiz(ctx, ic);
  for (const h of ic.hazineler) {
    if (h.kirik && yapi) continue; // SRN1: kristal kırığı bu yerlere uymaz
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
    for (const c of [ic.tunel, ic.cikis2]) {
      if (!c) continue;
      magaraIsik(ctx, c.x, c.y, 80, "rgba(220,255,230,0.95)", az ? 0.7 : 0.55 + 0.25 * n);
      ctx.fillStyle = "#bbf7d0"; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 4;
      ctx.font = "bold 26px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeText(magaraT("⬇"), c.x, c.y - 40 + n * 4); ctx.fillText(magaraT("⬇"), c.x, c.y - 40 + n * 4);
    }
  }
  ctx.restore();
  if (yapi) magaraYapiKapiCiz(ctx, ic, false);
  magaraKayaCiz(ctx, false);
}

function magaraSusCiz(ctx, ic) {
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  for (const d of ic.dehlizler) {
    const g = magaraGorsel(`mag-sus-${ic.tur}-4`);
    if (d.kalan > 0 || d.isik > 0) magaraIsik(ctx, d.x, d.y, 70, "rgba(192,132,252,0.95)", az ? 0.5 : 0.35 + 0.25 * Math.sin(performance.now() / 300) + d.isik);
    if (g) { const o = 110 / g.naturalWidth; ctx.drawImage(g, d.x - 55, d.y - g.naturalHeight * o / 2, 110, g.naturalHeight * o); }
    else { ctx.fillStyle = "#0b0612"; ctx.beginPath(); ctx.ellipse(d.x, d.y, 40, 22, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  for (const s of ic.suslar) {
    const g = magaraGorsel(s.sus);
    if (!g) continue;
    const o = s.boy / Math.max(g.naturalWidth, g.naturalHeight), w = g.naturalWidth * o, h = g.naturalHeight * o;
    if (s.kose) { // ağ: resmin sol üstü köşeye; sağ köşede yatay aynalanır
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.kose, 1); ctx.drawImage(g, 0, 0, w, h); ctx.restore();
    } else if (s.sarkit) ctx.drawImage(g, s.x - w / 2, s.y, w, h);
    else ctx.drawImage(g, s.x - w / 2, s.y - h / 2, w, h);
  }
}

function magaraIcOnCiz(ctx) {
  if (magaraKapali() || !magaraIcinde()) return;
  magaraKayaCiz(ctx, true);
  if (typeof magaraYapiMi === "function" && magaraYapiMi(_mag.ic.tur)) magaraYapiOnCiz(ctx, _mag.ic); // SRN1
}

// Ekran uzayı: mağarada oyuncu çevresi dışı karanlık; giriş/çıkışta kararma perdesi
// ---- MGR7: ağzı gösteren işaretler (yalnız görüntü) ----
// Ağzın gösterilecek hâli: dışarıda, bitmemiş, istemcide kurucu bildirmiş; değilse null
function magaraIsaretAgiz() {
  const S = _mag;
  if (magaraKapali() || !S || S.ic || S.perde || S.temiz || !S.agiz || S.oyuncu !== game.player) return null;
  if (magaraIstemci() && !S.agGeldi) return null;
  return S.agizlar[game.player ? magaraYakinAgiz(S, game.player.x, game.player.y) : 0] || S.agiz; // MGY1: yakındaki ağız
}
// Ekran kenarında, ağız yönünde: ağzın kendi resmi (mag-agiz-<tur>) koyu yuvarlak zeminde, dışa bakan küçük ok (YON1 okunun biçimi)
function magaraKenarCiz(ctx) {
  const a = magaraIsaretAgiz();
  if (!a || !game.player || !game.camera || game.paused || game.menude || game.levelTransitioning || game.player.dead) return;
  const cam = game.camera, W = game.W || ctx.canvas.width, H = game.H || ctx.canvas.height, K = MAGARA.KENAR;
  const sx = a.x - cam.x, sy = a.y - cam.y;
  if (sx > -a.w / 3 && sx < W + a.w / 3 && sy > -a.h / 3 && sy < H + a.h / 3) return; // ağız ekranda (ya da kenarda görünüyor)
  const ox = game.player.x - cam.x, oy = game.player.y - cam.y, aci = Math.atan2(sy - oy, sx - ox);
  const cx = Math.cos(aci), cy = Math.sin(aci), ust = Math.min(K.ust, H * 0.3);
  const x0 = K.ic, x1 = W - K.ic, y0 = ust, y1 = H - ust;
  let t = Infinity;
  if (cx > 1e-6) t = Math.min(t, (x1 - ox) / cx); else if (cx < -1e-6) t = Math.min(t, (x0 - ox) / cx);
  if (cy > 1e-6) t = Math.min(t, (y1 - oy) / cy); else if (cy < -1e-6) t = Math.min(t, (y0 - oy) / cy);
  if (!(t > 0) || !isFinite(t)) t = 0;
  let x = ox + cx * t, y = oy + cy * t;
  const yo = game.yon1; // YON1 oku aynı yerdeyse üst üste binmesin
  if (yo && yo.gorunur && yo.acik > 0.01 && Math.hypot(yo.okX - x, yo.okY - y) < K.ayir) y = y + K.ayir > y1 ? y - K.ayir : y + K.ayir;
  _magKenar = { x, y, aci };
  const azH = typeof animAzHareket === "function" && animAzHareket();
  const nabiz = azH ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() / 320);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = "rgba(10, 5, 24, 0.72)";
  ctx.beginPath(); ctx.arc(0, 0, K.cap, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.55 + 0.3 * nabiz;
  ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, K.cap, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  const k = `mag-agiz-${a.tur}`;
  if (magaraGorsel(k) && typeof gorselKutuya === "function") {
    const r = K.cap - 4, oran = a.w / a.h, w = oran >= 1 ? 2 * r : 2 * r * oran, h = oran >= 1 ? 2 * r / oran : 2 * r;
    gorselKutuya(ctx, k, -w / 2, -h / 2, w, h);
  } else { ctx.font = "20px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🕳️", 0, 1); }
  ctx.rotate(aci);
  const it = azH ? 0 : 2.5 * nabiz, d = K.cap + 4;
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "rgba(76, 29, 149, 0.85)"; ctx.lineWidth = 2.5; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(d + 10 + it, 0); ctx.lineTo(d - 4 + it, -9); ctx.lineTo(d + it, 0); ctx.lineTo(d - 4 + it, 9); ctx.closePath();
  ctx.stroke(); ctx.fill();
  ctx.restore();
}
let _magKenar = null; // sınama: son çizilen kenar işareti
// Yolculuk çubuğunda ağzın yeri (game.js her karede çağırır; pct: dünya x → %)
function magaraCubukGuncelle(cubuk, pct) {
  if (!cubuk) return;
  const a = typeof game === "object" && game && game.player ? magaraIsaretAgiz() : null;
  let el = cubuk.querySelector(".yc-magara");
  if (!a) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("i"); el.className = "yc-magara"; cubuk.appendChild(el); }
  const k = `mag-agiz-${a.tur}`;
  if (typeof ycFoto === "function") ycFoto(el, k);
  if (!el.dataset.k && el.textContent !== "🕳️") el.textContent = "🕳️";
  else if (el.dataset.k && el.textContent) el.textContent = "";
  const sol = (Math.round(pct(a.x, a.y) * 5) / 5).toFixed(1) + "%";
  if (el.dataset.sol !== sol) { el.style.left = sol; el.dataset.sol = sol; }
}

function magaraPerdeCiz(ctx) {
  const S = _mag;
  if (magaraKapali() || !S) return;
  const W = game.W || ctx.canvas.width, H = game.H || ctx.canvas.height;
  if (S.ic && game.player && game.camera) {
    magaraSisCiz(ctx, S.ic);
    const x = game.player.x - game.camera.x, y = game.player.y - game.camera.y;
    const g = ctx.createRadialGradient(x, y, MAGARA.ISIK_IC, x, y, MAGARA.ISIK_DIS);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.3)"); // fener halkası yuvarlak görünsün
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  if (!S.perde) return;
  const p = S.perde, yar = p.sure / 2;
  const alfa = Math.max(0, Math.min(1, 1 - Math.abs(p.kalan - yar) / yar));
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
  window.MAGARA_TEST = { MAGARA, durum: () => _mag, kenar: () => _magKenar, kenarSifirla: () => { _magKenar = null; }, turSec: magaraTurSec, bolumSayisi: magaraBolumSayisi, yerlesim: magaraYerlesim, duvarlarIzgara: magaraDuvarlarIzgara, suslar: magaraSuslar, canliHavuz: magaraCanliHavuz, CANLI: MAGARA_CANLI };
}
