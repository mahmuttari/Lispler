/* ============================================================
   HAYALET AVCILARI — ODA KAREKODU (QR1)
   Kullanıcı (19 Aralık 2026): "kısakod var karekod eklenebilir".
   - Lobide oda kodunun yanında karekod durur. Karekod oyunun web adresini ?oda=KOD ile taşır; telefon kamerasıyla okutan kişi
     oyunu açar ve doğrudan odaya katılır (avcı adı yoksa kod "Kodla Katıl" kutusuna yazılır, oyuncu adını girip katılır).
   - Kütüphane: lib/qrcode.js (qrcode-generator 2.0.4, Kazuhiko Arase, MIT). Yalnız lobi açılınca tembel yüklenir.
   - Karekoda dokununca büyür (kolay okutma), yeniden dokununca küçülür.
   - Uygulama içinden (Capacitor) açılan odada adres oyundar.net'teki web sürümüdür.
   Sınama: test/qr1.test.mjs
   ============================================================ */

const KAREKOD_WEB = "https://oyundar.net/hayalet-avcilari/";
let _karekodLib = null; // Promise

function karekodAdres(kod) {
  let taban = KAREKOD_WEB;
  try {
    const yerel = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
    if (!yerel && /^https?:$/.test(location.protocol) && /oyundar\.net$/.test(location.hostname)) {
      taban = location.origin + location.pathname.replace(/[^/]*$/, "");
    }
  } catch (_) { /* eski tarayıcı */ }
  return taban + "?oda=" + encodeURIComponent(kod);
}

function karekodKutuphane() {
  if (typeof qrcode === "function") return Promise.resolve(true);
  if (_karekodLib) return _karekodLib;
  _karekodLib = new Promise((coz) => {
    const s = document.createElement("script");
    s.src = "lib/qrcode.js";
    s.onload = () => coz(typeof qrcode === "function");
    s.onerror = () => { _karekodLib = null; coz(false); };
    document.head.appendChild(s);
  });
  return _karekodLib;
}

// Karekodu SVG olarak üretir (null: kütüphane yok)
function karekodSvg(metin) {
  if (typeof qrcode !== "function") return null;
  const qr = qrcode(0, "M");
  qr.addData(metin);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

// Lobideki karekodu odanın koduna göre çizer; kod değişmediyse dokunmaz
async function karekodGuncelle(kod) {
  const kap = document.getElementById("lobby-karekod");
  if (!kap) return;
  if (!kod) { kap.style.display = "none"; kap.dataset.kod = ""; return; }
  if (kap.dataset.kod === kod && kap.firstChild) { kap.style.display = ""; return; }
  kap.dataset.kod = kod;
  const var_ = await karekodKutuphane();
  if (!var_ || kap.dataset.kod !== kod) return;
  const svg = karekodSvg(karekodAdres(kod));
  if (!svg) { kap.style.display = "none"; return; }
  kap.innerHTML = svg;
  kap.title = t("Telefon kamerasıyla okut, odaya katıl");
  kap.style.display = "";
}

function karekodBuyut() {
  const kap = document.getElementById("lobby-karekod");
  if (kap) kap.classList.toggle("buyuk");
}

// Açılışta ?oda=KOD varsa odaya katıl (bir kez; adres çubuğundan silinir ki yenilemede yeniden katılmasın)
function karekodAcilisKodu() {
  let kod = "";
  try {
    const p = new URLSearchParams(location.search);
    kod = String(p.get("oda") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (p.has("oda") && history.replaceState) {
      p.delete("oda");
      const q = p.toString();
      history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    }
  } catch (_) { return ""; }
  return kod.length === 6 ? kod : "";
}

function karekodKatil(kod) {
  const inp = document.getElementById("room-code-input");
  if (inp) inp.value = kod;
  if (typeof save === "undefined" || !save.playerName) {
    if (typeof showScreen === "function") showScreen("screen-online");
    if (typeof showToast === "function") showToast(t("Avcı adını yaz, sonra 🔑 Kodla Katıl'a bas"));
    return;
  }
  if (typeof joinRoom === "function") joinRoom(kod);
}

window.addEventListener("load", () => {
  const kod = karekodAcilisKodu();
  if (kod) setTimeout(() => karekodKatil(kod), 1500);
});
