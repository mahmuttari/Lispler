/* ============================================================
   HAYALET AVCILARI — OYUN İÇİ BİLDİRİM YIĞINI (BLD1) ve YETENEK SÜRELERİ (YSG1)
   Kullanıcı (22 Aralık 2026): tebrikler ve hayalet fotoğrafı oyunun ortasında açılıp görüşü kapatmasın, sağ üstte belirsin.
   "Kullanılan yeteneğin süresi bir tarafta görünsün. Mesela görünmez oluyorum. Ne zaman biteceğini anlayamıyorum."
   - #bld-yigin: oyun sırasında (body.oyunda) sağ üstte, göstergelerin (duraklat, sayaçlar, takım) altında alt alta dizilen
     küçük bildirimler. Dokunmayı engellemez. Oyun dışında kutu yoktur (display: contents), her bildirim eski yerinde durur.
   - bildirimKap(): yeni eklenecek bildirimin kabı (oyunda yığın, değilse body).
   - yetenekSureleri(): etkin süreli yetenekler; game.js bufGuncelle güç sütununda halka + kalan saniye olarak gösterir.
   Biçimler style.css sonunda. Sınama: test/bld1.test.mjs
   ============================================================ */

const _bldYigin = document.createElement("div");
_bldYigin.id = "bld-yigin";
document.body.appendChild(_bldYigin);
for (const id of ["gec1-banner", "bnr-serit", "elit-bant", "toast"]) {
  const el = document.getElementById(id);
  if (el) _bldYigin.appendChild(el);
}

function bldOyunda() { return document.body.classList.contains("oyunda"); }
function bildirimKap() { return bldOyunda() ? _bldYigin : document.body; }

// Yığın sağ göstergelerin altından başlar. Takım listesi uzayınca aşağı iner. Ölçüm ResizeObserver'dan gelir: oyun karesinde yerleşim zorlanmaz.
if (typeof ResizeObserver === "function") {
  const sag = document.querySelector("#screen-game .hud-right"), guc = document.getElementById("power-bar");
  // BLD2: dar ekranda güç sütunu sağdaysa yığın ortaya kaymaz, sütunun altına iner (geniş ekranda yanına kayar: style.css)
  const olc = () => {
    if (!bldOyunda()) return;
    const r = sag.getBoundingClientRect();
    if (!(r.height > 0)) return;
    let alt = r.bottom;
    if (guc && innerWidth < 600 && document.body.classList.contains("dd-guc-sag") && guc.querySelector(".buf")) alt = Math.max(alt, guc.getBoundingClientRect().bottom);
    document.body.style.setProperty("--bld-ust", Math.round(alt + 6) + "px"); // gövdede: 📷 düğmesi de yığının altına iner
  };
  if (sag) { const g = new ResizeObserver(olc); g.observe(sag); if (guc) g.observe(guc); }
  window.addEventListener("resize", olc);
}

// ---- YSG1: süreli yetenekler ----
// Görünmezlik kendi damgasını kullanır: player.invisibleUntil ev, mağara ve market perdesinde de kısa kısa uzatılır, onlar gösterilmez.
// Adları "Until" ile biten alanlar duraklatmada oyunSaatiniKaydir ile kayar.
// YSG2: tam süre = YETENEK_SURE × yetenekCarpani() (game.js)
const YETENEK_SURELERI = [
  { k: "gorunmez", alan: "gorunmezGosUntil" },
  { k: "kasirga", alan: "kasirgaUntil" },
  { k: "dondurma", alan: "dondurmaGosUntil" },
];
function yetenekSureleri(simdi) {
  const P = game.player, l = [];
  if (!P || P.dead) return l;
  for (const y of YETENEK_SURELERI) {
    const kalan = (P[y.alan] || 0) - simdi;
    if (kalan > 0) l.push({ k: y.k, kalan, sure: yetenekSuresi(y.k), ad: WEAPONS[y.k].name, simge: () => esyaSimgesiHTML(y.k, WEAPONS[y.k].icon, "") });
  }
  const kule = typeof kuleEnerji === "function" ? kuleEnerji() : null;
  if (kule) l.push({ k: "kule", kalan: kule.kalan * 1000, sure: kule.sure * 1000, ad: KULE_TIP[kule.tip].ad, simge: () => uiSimgeHTML(KULE_TIP[kule.tip].on + "-simge", KULE_TIP[kule.tip].ikon, "") });
  return l;
}
