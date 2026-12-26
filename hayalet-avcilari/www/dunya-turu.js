/* ============================================================
   HAYALET AVCILARI — DÜNYA TURU: KİP, KAYIT VE EKRANLAR (3.14.0)
   Kayıt save.dunyaTuru = { acik, damgalar, bitti }:
   - acik: en ileri açık ülkenin rota sırası (1–51); bu sıraya kadar her ülke açıktır
   - damgalar: { "FR": <ilk damganın zamanı ms>, … } ISO koduyla (rota değişse de kaybolmaz)
   - bitti: dünya turunun ilk tamamlandığı zaman (ms); 0 = tamamlanmadı
   Yeni damga +3 💎 verir. Eski sürümün yedeğinde alan yoksa ya da yeni sürümün yedeğinde bilinmeyen kod varsa kayıt
   temizlenerek açılır. Tasarım: docs/superpowers/specs/2026-10-24-hayalet-ulkeler-design.md §3
   ulkeler.js'ten sonra, game.js'ten önce yüklenir (loadSave turKaydiniTemizle'yi çağırır).
   ============================================================ */

const TUR_DAMGA_ELMAS = 3;
// TOD1 (11 Ara 2026; kullanıcı: "Dünya turunda bulunan objeler için ödül yaz. İlerledikçe ödüllerin fiyatları artsın.",
// seçim: "Harita + hatıra"): Dostluk Haritası parçası (ülkenin ilk damgasıyla sahiplenilir) n. ülkede 100+20n 💰 ve
// ceil(n/10) 💎, her 10. parçada +5 💎; 51. ülkenin feneri 3000 💰 + 15 💎. Hatıra (ülke başına bir) 25+5n 💰.
// Yalnız ilk kez ödenir (damgaBas'ın "yeni" dalı, hikayeHatiraTopla'da ilk toplanış); geçmiş damgalar için geriye dönük ödeme yok.
function turHaritaOdulu(sira) {
  const son = typeof ULKE_SAYISI === "number" ? ULKE_SAYISI : 51;
  const n = Math.max(1, Math.round(Number(sira) || 1));
  if (n >= son) return { para: 3000, elmas: 15 };
  return { para: 100 + 20 * n, elmas: Math.ceil(n / 10) + (n % 10 === 0 ? 5 : 0) };
}
function turHatiraOdulu(sira) { return { para: 25 + 5 * Math.max(1, Math.round(Number(sira) || 1)), elmas: 0 }; }
function turOdulYazi(o) { return (o && o.para ? ` +${o.para} 💰` : "") + (o && o.elmas ? ` +${o.elmas} 💎` : ""); }

function turKaydiniTemizle(v) {
  const k = v && typeof v === "object" ? v : {};
  const acik = Math.max(1, Math.min(ULKE_SAYISI, Math.floor(Number(k.acik)) || 1));
  const damgalar = {};
  if (k.damgalar && typeof k.damgalar === "object") {
    for (const [kod, zaman] of Object.entries(k.damgalar)) if (ulkeKodla(kod) && Number.isFinite(zaman)) damgalar[kod] = zaman;
  }
  const bitti = Number.isFinite(k.bitti) && k.bitti > 0 ? k.bitti : 0;
  const r = { acik, damgalar, bitti };
  // Hikâye alanları (HIKAYE.md): yalnız kayıtta varsa eklenir (eski kayıt biçimi bozulmaz)
  const yeni = ["hatiralar", "bilmeceler", "sahneler", "katilanlar", "gezgin", "rozet"].some((a) => k[a] != null);
  if (!yeni) return r;
  const avcilar = (window.HIKAYE_TEST && window.HIKAYE_TEST.avciSirasi) || (typeof HIKAYE_AVCI_SIRASI !== "undefined" ? HIKAYE_AVCI_SIRASI : []);
  const hatiralar = {};
  if (k.hatiralar && typeof k.hatiralar === "object") {
    for (const [kod, zaman] of Object.entries(k.hatiralar)) if (ulkeKodla(kod) && Number.isFinite(zaman) && zaman > 0) hatiralar[kod] = zaman;
  }
  const bilmeceler = {};
  if (k.bilmeceler && typeof k.bilmeceler === "object") {
    for (const [n, zaman] of Object.entries(k.bilmeceler)) {
      const i = Number(n);
      if (Number.isInteger(i) && i >= 1 && i <= 10 && Number.isFinite(zaman) && zaman > 0) bilmeceler[String(i)] = zaman;
    }
  }
  const sahneler = {};
  if (k.sahneler && typeof k.sahneler === "object") {
    for (const [kod, deger] of Object.entries(k.sahneler)) if (ulkeKodla(kod) && Number.isFinite(Number(deger)) && Number(deger) > 0) sahneler[kod] = 1;
  }
  const katilanlar = {};
  if (k.katilanlar && typeof k.katilanlar === "object") {
    for (const [avci, zaman] of Object.entries(k.katilanlar)) if (avcilar.includes(avci) && Number.isFinite(zaman) && zaman > 0) katilanlar[avci] = zaman;
  }
  const gezgin = avcilar.includes(k.gezgin) ? k.gezgin : "";
  const rozet = Number.isFinite(k.rozet) && k.rozet > 0 ? k.rozet : 0;
  return { acik, damgalar, bitti, hatiralar, bilmeceler, sahneler, katilanlar, gezgin, rozet };
}

function turKaydi() {
  save.dunyaTuru = turKaydiniTemizle(save.dunyaTuru);
  return save.dunyaTuru;
}

// Ülkenin damgasını basar; ilk damgada +3 💎 ve harita parçası ödülü (TOD1). Sıradaki ülke açılır (acik = max(acik, sıra + 1), en çok 51).
function damgaBas(kod) {
  const u = ulkeKodla(kod);
  if (!u) return { yeni: false, odul: null };
  const k = turKaydi();
  const yeni = !k.damgalar[kod];
  let odul = null;
  if (yeni) {
    k.damgalar[kod] = Date.now();
    const h = turHaritaOdulu(u.sira); // TOD1
    save.elmas = (save.elmas || 0) + TUR_DAMGA_ELMAS + h.elmas;
    save.para = (save.para || 0) + h.para;
    odul = { para: h.para, elmas: TUR_DAMGA_ELMAS + h.elmas };
  }
  k.acik = Math.max(k.acik, Math.min(ULKE_SAYISI, u.sira + 1));
  persistSave();
  return { yeni, odul };
}

// ---------- Kip ----------
// Dünya Turu'nda oynanan ülke (bölüm numarası = rota sırası); normal oyunda null
function turUlkesi() {
  return typeof game !== "undefined" && game.dunyaTuru ? ulkeSirada(game.level) : null;
}

// ULK-AD1: HUD'da gösterilecek ülke adı (etkin dilde, ulkeTanitimi/damga ile aynı u.ad); Dünya Turu dışında ""
function turHudUlkeAdi() {
  const u = turUlkesi();
  if (!u) return "";
  const ceviri = typeof t === "function" ? t(u.ad) : "";
  return ceviri || u.ad;
}

// Dünya Turu zemini: ailenin zemin resmi (gorsel "aile-<aile>-zemin") varsa 192 birimlik desen tuvaline ölçeklenir; yoksa
// ailenin zemin(ctx, boyut, palet) ressamı 96 px'lik tuvale bir kez çizer (önbellek ülke kodu, ölçek ve resimle).
// Tuval önce ülkenin zemin rengiyle dolar, ressam yalnız soluk deseni çizer. Desen dünya alanına tek dolguyla
// döşenir ve true döner. Ressam yoksa (ya da tuval kurulamazsa) false: render bugünkü zemini ve ızgarayı çizer.
// Desen tuvali çizilen tuvalin cihaz ölçeğinde kurulur (bir desen pikseli bir cihaz pikseli; döşemenin dünya boyu
// n / ölçek, 96'dan en çok yarım cihaz pikseli farklı) ve her karede cihaz pikseline hizalanır (engel resimlerindeki
// bas() gibi; en çok yarım cihaz pikseli kayar): kamera kesirli konumdayken desen süzgeçle taranmaz. Telefonda ölçek dpr,
// tablette dpr × 1,35 (1,35 ya da 2,7). Hizasız dolgu yazılımsal taramada ekranın tamamında karede birkaç ms tutar
// (kamera kayarken kare hızı yarıya iner). Tuval döndürülmüş ya da eşit ölçeksizse desen engelOlcegi()'nde, hizasız.
const TUR_ZEMIN_BOYUT = 96, TUR_ZEMIN_RESIM_BOYUT = 192;
let _turZemini = null; // { anahtar, desen, k: desen tuvalinin birim başına pikseli, hizali }
function turZeminCiz(ctx) {
  const u = turUlkesi();
  if (!u) return false;
  const a = window.ULKE_AILELERI[u.aile];
  const zeminIm = typeof gorsel === "function" ? gorsel("aile-" + u.aile + "-zemin") : null;
  if (!zeminIm && (!a || typeof a.zemin !== "function")) return false;
  // Desen dönüşümü olmayan tarayıcıda tuval ölçeksiz çizilir (döşeme 96 birimde kalsın)
  const donusum = typeof DOMMatrix === "function" && typeof CanvasPattern !== "undefined" && !!CanvasPattern.prototype.setTransform
    && typeof ctx.getTransform === "function";
  const m = donusum ? ctx.getTransform() : null;
  const hizali = !!m && m.b === 0 && m.c === 0 && m.a === m.d && m.a > 0;
  const s = !donusum ? 1 : hizali ? m.a : engelOlcegi();
  const anahtar = u.kod + "|" + s + "|" + hizali + "|" + (zeminIm ? 1 : 0);
  if (!_turZemini || _turZemini.anahtar !== anahtar) {
    _turZemini = { anahtar, desen: null, k: 1, hizali };
    try {
      // Tek parça büyük aile zemini (Z14-Z23, en az 700 px) 768 birimde döşenir (gorsel.js zeminBirimi)
      const boyut = zeminIm ? (typeof zeminBirimi === "function" ? zeminBirimi(zeminIm, TUR_ZEMIN_RESIM_BOYUT) : TUR_ZEMIN_RESIM_BOYUT) : TUR_ZEMIN_BOYUT;
      const n = Math.max(1, Math.round(boyut * s)), c = document.createElement("canvas");
      c.width = n; c.height = n;
      const cx = c.getContext("2d");
      if (zeminIm) {
        cx.drawImage(zeminIm, 0, 0, n, n);
      } else {
        const palet = ulkeEngelSeti(u.kod).palet;
        cx.scale(n / TUR_ZEMIN_BOYUT, n / TUR_ZEMIN_BOYUT);
        cx.fillStyle = palet.zemin; cx.fillRect(0, 0, TUR_ZEMIN_BOYUT, TUR_ZEMIN_BOYUT);
        a.zemin(cx, TUR_ZEMIN_BOYUT, palet);
      }
      _turZemini.k = hizali ? s : n / boyut;
      _turZemini.desen = ctx.createPattern(c, "repeat");
    } catch (_) { _turZemini.desen = null; }
  }
  const desen = _turZemini.desen;
  if (!desen) return false;
  if (donusum) {
    const k = _turZemini.k;
    desen.setTransform(new DOMMatrix(hizali
      ? [1 / k, 0, 0, 1 / k, (Math.round(m.e) - m.e) / m.a, (Math.round(m.f) - m.f) / m.d]
      : [1 / k, 0, 0, 1 / k, 0, 0]));
  }
  ctx.fillStyle = desen;
  // Yalnız görünen kare (kamera + 2 px pay) döşenir; desen dünya koordinatında hizalı olduğu için dikiş olmaz
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || game.worldW, H = game.H || game.worldH;
  const zx = Math.max(0, Math.floor(cam.x) - 2), zy = Math.max(0, Math.floor(cam.y) - 2);
  const zw = Math.min(game.worldW, Math.ceil(cam.x + W) + 2) - zx, zh = Math.min(game.worldH, Math.ceil(cam.y + H) + 2) - zy;
  if (zw > 0 && zh > 0) ctx.fillRect(zx, zy, zw, zh);
  return true;
}

// ---------- Küçük resim ve damga ----------
// Ülkenin 1. objesi 96 birimlik kutuda 128 px tuvale çizilir (canlı süsler zaman 0'daki hâliyle); adres önbellekte.
// Ressamı henüz olmayan ülkede boş dize (kart yer tutucu gösterir).
// TAK4 (6 Aralık 2026): eskiden 51 küçük resim Dünya Turu ilk açılışında eşzamanlı çizilip toDataURL ile PNG'ye kodlanıyordu
// (masaüstünde ~550 ms, telefonda 1-2 sn donma: takılma kayıtlarındaki "menu" uzun kareleri) ve çizim 51 ülkenin resimlerini sırayla
// yükletip önbellekten atıyordu. Şimdi çizim + kodlama (toBlob) boşta, adım başına bir ülke, ülke resmi istemeden (gorselSessiz;
// yüklü değilse eskisi gibi kod yedeği); hazır olmayan resmin yeri yer tutucudur (data-kucuk), resim gelince yerine konur.
// Oyun başlayınca sıra durur, tur ekranı yeniden çizilince sürer.
const TUR_RESIM_BIRIM = 96, TUR_RESIM_PIKSEL = 128;
const _kucukResimler = new Map(); // kod -> adres ("" = ressam yok)
const _kucukSira = [];            // bekleyen ülkeler
let _kucukCalisiyor = false;
function _kucukYerlestir(kod, url) {
  if (!url) return;
  document.querySelectorAll(`[data-kucuk="${kod}"]`).forEach((el) => {
    if (el.tagName === "image") { el.setAttribute("href", url); el.removeAttribute("data-kucuk"); return; }
    const img = document.createElement("img");
    img.className = "tur-resim"; img.alt = ""; img.src = url;
    el.replaceWith(img);
  });
}
function _kucukUret(u, son) {
  let c;
  gorselSessiz++;
  try {
    const B = TUR_RESIM_BIRIM, o = engelOlustur({ x: 0, y: 0, w: B, h: B }, "obje1", u.kod, 1000 + u.sira);
    c = document.createElement("canvas");
    c.width = c.height = TUR_RESIM_PIKSEL;
    const cx = c.getContext("2d");
    cx.scale(TUR_RESIM_PIKSEL / B, TUR_RESIM_PIKSEL / B);
    for (const k of engelBoya(cx, o)) { const f = ENGEL_CANLI[k.tur]; if (f) f(cx, k.x, k.y, 0, k.n || 0, k); }
  } catch (_) { c = null; } finally { gorselSessiz--; }
  const bitir = (url) => { _kucukResimler.set(u.kod, url); _kucukYerlestir(u.kod, url); son(); };
  if (!c) { bitir(""); return; }
  try {
    if (typeof c.toBlob !== "function" || typeof URL === "undefined" || !URL.createObjectURL) throw 0;
    c.toBlob((bl) => { try { bitir(bl ? URL.createObjectURL(bl) : c.toDataURL("image/png")); } catch (_) { bitir(""); } }, "image/png");
  } catch (_) { try { bitir(c.toDataURL("image/png")); } catch (_2) { bitir(""); } }
}
function _kucukDongu() {
  if (_kucukCalisiyor || !_kucukSira.length) return;
  _kucukCalisiyor = true;
  const bos = window.requestIdleCallback || ((f) => setTimeout(f, 30));
  const adim = () => {
    if (typeof game !== "undefined" && game.running) { _kucukCalisiyor = false; return; }
    const u = _kucukSira.shift();
    if (!u) { _kucukCalisiyor = false; return; }
    _kucukUret(u, () => { if (_kucukSira.length) bos(adim, { timeout: 1200 }); else _kucukCalisiyor = false; });
  };
  bos(adim, { timeout: 1200 });
}
// Hazırsa adres; değilse "" döner ve ülkeyi sıraya alır (bekleyen: ulkeKucukBekliyor). Ressamı olmayan ülke hemen "".
function ulkeKucukResmi(u) {
  if (!u) return "";
  if (_kucukResimler.has(u.kod)) return _kucukResimler.get(u.kod);
  const set = ulkeEngelSeti(u.kod);
  if (!set || typeof set.obje1 !== "function") { _kucukResimler.set(u.kod, ""); return ""; }
  if (!_kucukSira.includes(u)) _kucukSira.push(u);
  _kucukDongu();
  return "";
}
function ulkeKucukBekliyor(u) { return !!u && !_kucukResimler.has(u.kod); }

// Damga (spec §4.4): mürekkep görünümlü, hafif eğik oval; üst yayda ülke adı, ortada küçük resim, altta rota sırası.
// Renk ve eğim rota sırasından gelir (her cihazda aynı). Mürekkep pürüzü index.html'deki #tur-murekkep süzgecidir.
const TUR_MUREKKEPLER = ["#b3261e", "#1d4ed8", "#047857", "#7c3aed", "#b45309", "#be185d"];
const damgaAcisi = (u) => ((u.sira * 37) % 15) - 7; // −7°…+7°
let _damgaNo = 0;
function damgaSvg(u) {
  const renk = TUR_MUREKKEPLER[u.sira % TUR_MUREKKEPLER.length];
  const yay = "tur-yay-" + (++_damgaNo), resim = ulkeKucukResmi(u);
  return `<svg class="damga-svg" viewBox="0 0 120 90" style="color:${renk};--aci:${damgaAcisi(u)}deg" role="img" aria-label="${escapeHtml(u.ad)}">` +
    `<g filter="url(#tur-murekkep)" fill="none" stroke="currentColor">` +
    `<ellipse cx="60" cy="45" rx="56" ry="41" stroke-width="3.2"/><ellipse cx="60" cy="45" rx="50" ry="35" stroke-width="1"/>` +
    `<path id="${yay}" d="M 20 47 A 40 28 0 0 1 100 47" stroke="none"/>` +
    `<text class="damga-ad" fill="currentColor" stroke="none"><textPath href="#${yay}" startOffset="50%" text-anchor="middle">${escapeHtml(u.ad)}</textPath></text>` +
    `<text class="damga-sira" x="60" y="77" text-anchor="middle" fill="currentColor" stroke="none">${u.sira}</text>` +
    `</g>` +
    (resim ? `<image href="${resim}" x="43" y="36" width="34" height="34"/>`
      : ulkeKucukBekliyor(u) ? `<image data-kucuk="${u.kod}" x="43" y="36" width="34" height="34"/>` : "") +
    `</svg>`;
}
// Uzun ad yaya sığmazsa sıkıştırılır (öğe görünür olmalı: gizliyken uzunluk 0 ölçülür)
function damgaYazilariniSigdir(kok) {
  kok.querySelectorAll(".damga-ad").forEach((tx) => {
    try {
      if (tx.getComputedTextLength() > 92) { tx.setAttribute("textLength", "92"); tx.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
    } catch (_) {}
  });
}

// ---------- Perdeler: damga (0,9 sn) ve uçak geçişi (1,5 sn) ----------
// Perde dokunuşu geçirir (oyun sürer). Her açılış yeni numara alır; eski zamanlayıcı yeni perdeyi kapatmaz.
const TUR_DAMGA_MS = 900, TUR_BEKLE_MS = 1800, TUR_UCAK_MS = 1500;
let _perdeNo = 0;
function perdeAc(el) {
  turPerdeleriniKapat();
  el.classList.add("active");
  return _perdeNo;
}
function turPerdeleriniKapat() {
  _perdeNo++;
  document.querySelectorAll(".tur-perde").forEach((p) => p.classList.remove("active"));
  if (typeof hikayePencereleriKapat === "function") hikayePencereleriKapat(); // hikâye sahnesi ve bilmecesi de (hikaye.js)
}
// ULK2 (5 Aralık 2026, kullanıcı: "her ülke sonunda o ülkeye özel bir kutlama görseli de olsun; havai fişeğin hemen sonrasında bir
// cümle bravo"): havai fişekten sonra ülkenin kutlama kartı açılır: üstte o ülkenin resmi (ChatGPT paftası KT01–KT09,
// kutlama-<KOD>.webp, ülkeyle birlikte tembel yüklenir), altında o ülkenin dilinde "bravo" sözcüğü (Latin harfle okunuşu,
// her yazı tipinde çıksın), onun altında oyunun dilinde tek cümle; pasaport damgası kartın köşesine basılır. Resim yoksa
// (yüklenmedi, çevrimdışı) eski damga perdesi açılır. Kart TUR_KART_MS görünür; geçiş yalnız kartlıyken o kadar bekler.
const TUR_KART_MS = 2800;
const TUR_BRAVO = {
  TR: "Aferin!", UA: "Chudovo!", PL: "Brawo!", DE: "Super!", GB: "Brilliant!", FR: "Bravo !", IT: "Bravissimo!", ES: "¡Olé!",
  MA: "Mabrouk!", DZ: "Saha!", CI: "Bravo !", GH: "Ayekoo!", NG: "Oshey!", CD: "Malamu!", AO: "Boa!", ZA: "Lekker!",
  MZ: "Muito bem!", MG: "Tsara!", TZ: "Hongera!", UG: "Weebale!", KE: "Hongera!", ET: "Gobez!", SD: "Mabrouk!", EG: "Brafo!",
  YE: "Ahsant!", SA: "Mabrouk!", PS: "Yislamu!", IQ: "Ashat!", IR: "Afarin!", UZ: "Barakalla!", AF: "Shabash!", PK: "Shabash!",
  IN: "Badhiya!", BD: "Darun!", MM: "Kaung de!", TH: "Keng mak!", MY: "Syabas!", ID: "Hebat!", PH: "Galing!", VN: "Giỏi lắm!",
  CN: "Tài bàng le!", KR: "Daebak!", JP: "Yatta!", RU: "Molodets!", CA: "Way to go!", US: "Awesome!", MX: "¡Órale!", CO: "¡Bacano!",
  PE: "¡Chévere!", BR: "Mandou bem!", AR: "¡Genial!",
};
function kutlamaKartSrc(u) { return u ? turGorselSrc("kutlama-" + u.kod) : ""; }
// Damga perdesi; kartın resmi hazırsa kutlama kartı. Kart açıldıysa true döner.
function damgaGoster(u) {
  const el = document.getElementById("tur-damga");
  // Perdede kâğıt kutunun kendisi eğilir ve basılır (içindeki damga kutudan taşmasın)
  const damga = `<div class="tur-perde-kutu tur-damga-kutu" style="--aci:${damgaAcisi(u)}deg">${damgaSvg(u)}</div>`;
  const src = kutlamaKartSrc(u);
  el.innerHTML = src
    ? `<div class="tur-kutlama-kart"><img class="tur-kutlama-resim" src="${src}" alt="">` +
      `<div class="tur-kutlama-bravo" dir="ltr">${escapeHtml(TUR_BRAVO[u.kod] || "Bravo!")}</div>` +
      `<div class="tur-kutlama-cumle"><bdi>${escapeHtml(t("{ulke} hayaletlerden kurtuldu!", { ulke: u.ad }))}</bdi></div>` +
      `<div class="tur-kutlama-damga">${damga}</div></div>`
    : damga;
  const no = perdeAc(el);
  damgaYazilariniSigdir(el);
  setTimeout(() => { if (_perdeNo === no) el.classList.remove("active"); }, src ? TUR_KART_MS : TUR_DAMGA_MS);
  return !!src;
}
// UCS1: dünya haritası resmi hazırsa uçak gerçek haritada başkentten başkente uçar ve damgalı ülkelerde bayraklar dikilidir
// (tur-ucus.js; uçuş uzaklığa göre 4–6 sn, sonra "Devam" düğmesi; haritada gezinilebilir). Resim yoksa eski perde: iki ülke
// adı arasında kesikli çizgide uçak. Bitince perde kapanır ve bitince() çağrılır.
function ucakGecisi(onceki, sonraki, bitince) {
  const el = document.getElementById("tur-gecis");
  if (typeof turUcusHazir === "function" && turUcusHazir(onceki, sonraki)) {
    el.innerHTML = turUcusHtml(onceki, sonraki);
    const no = perdeAc(el);
    game._turSonraki = sonraki;
    turMuzigiBaslat(sonraki.kod);
    // UCS3: uçak konunca "Devam" düğmesi çıkar; oyun ona basılınca sürer. Çevrimiçi oyunda (öbür oyuncular beklemesin)
    // düğme geri sayar, TUR_OTO_DEVAM_MS sonra kendiliğinden devam eder. Perde başka bir yolla kapanırsa akış yine sürer.
    let bitti = false, sayac = 0, yukBekle = 0;
    const btn = el.querySelector(".tur-ucus-devam");
    const yukEl = el.querySelector(".tur-ucus-yukle");
    // BYK1: yeni bölüm uçuş başlarken kurulmaya başlar (kurucu ve tek kişilik: nextLevelParcali; konuk: kurucunun bölüm haberiyle
    // turDurumGeldi). Oyun karesi Devam'a dek ilerlemez; Devam yalnız bölüm kurulup resimler inince (çevrimiçinde herkes hazırken) çıkar.
    if (typeof bykBaslat === "function") {
      bykBaslat(sonraki.sira, { ucus: true, kod: sonraki.kod });
      if (bitince && game.level < sonraki.sira && typeof nextLevelParcali === "function") nextLevelParcali(() => {});
    }
    const devam = () => {
      if (bitti) return;
      bitti = true; clearInterval(sayac); clearTimeout(yukBekle);
      if (_perdeNo === no) el.classList.remove("active");
      if (typeof bykBitir === "function") bykBitir();
      if (!bitince && game.level >= sonraki.sira) { game._turGeciste = false; game._turSonraki = null; game._turGecisSon = 0; } // konuk: geçiş burada biter
      if (bitince) bitince();
    };
    btn.addEventListener("click", devam);
    turUcusBaslat(el, onceki, sonraki, () => _perdeNo === no && el.classList.contains("active") && !bitti, function indi() {
      // BYK1: uçak kondu; yükleme sürüyorsa Devam yerine durum yazısı ve çubuk
      const d = typeof bykDurum === "function" ? bykDurum() : { hazir: true };
      if (!d.hazir) {
        if (bitti) return;
        if (yukEl) {
          yukEl.hidden = false;
          yukEl.querySelector(".tur-ucus-yukle-yazi").textContent = bykYazi(d);
          yukEl.querySelector(".tur-ucus-yukle-cubuk i").style.width = Math.round((d.kendi ? 1 : d.oran) * 100) + "%";
        }
        yukBekle = setTimeout(indi, 200);
        return;
      }
      if (yukEl) yukEl.hidden = true;
      btn.hidden = false;
      try { btn.focus({ preventScroll: true }); } catch (e) { /* eski tarayıcı */ }
      if (!(typeof online === "object" && online && online.mode)) return;
      const son = performance.now() + Math.min(TUR_OTO_DEVAM_MS, 3000), yaz = () => { // BYK1: herkes hazır, kısa geri sayım
        const k = Math.ceil((son - performance.now()) / 1000);
        btn.querySelector(".tur-ucus-sayac").textContent = k > 0 ? `(${k})` : "";
        if (k <= 0) devam();
      };
      yaz(); sayac = setInterval(yaz, 250);
    }, devam);
    return;
  }
  const ad = (u, sinif) => `<div class="tur-gecis-ad ${sinif}"><span class="tur-gecis-sira">${u.sira}</span> <bdi>${escapeHtml(u.ad)}</bdi></div>`;
  const ucsrc = turGorselSrc("tur-ucak-yan");
  const uc = ucsrc ? `<img class="tur-ucak-resim" src="${ucsrc}" alt="">` : "✈️";
  el.innerHTML = `<div class="tur-perde-kutu tur-gecis-kutu">${ad(onceki, "bas")}<div class="tur-gecis-yol"><span class="tur-ucak">${uc}</span></div>${ad(sonraki, "son")}</div>`;
  const no = perdeAc(el);
  game._turSonraki = sonraki;
  turMuzigiBaslat(sonraki.kod); // teaser uçakla başlar, tanıtım bildirimine sarkar (muzik.js)
  setTimeout(() => {
    if (_perdeNo === no) el.classList.remove("active");
    if (bitince) bitince();
  }, TUR_UCAK_MS);
}

// Şu an müziği çalması gereken ülke (ses açılınca): geçişte uçaktaki sıradaki ülke, damga anında hiçbiri (biten ülkenin
// müziği damgayla söner); geçiş yoksa bulunulan ülke. Oyun yoksa ya da normal oyunda null.
function turMuzikUlkesi() {
  if (!game.running) return null;
  return game._turGeciste ? game._turSonraki || null : turUlkesi();
}

// ---------- Akış: ülke bitti → damga → uçak → sıradaki ülke ----------
// ms oyun süresi sonra fn (duraklatılan süre sayılmaz; süre dolsa da duraklatılmış oyunda devamı beklenir: uçak
// sırasında duraklatılan oyunda bölüm duraklatma ekranının arkasında değişmez). Oyun bittiyse ya da yeni oyun başladıysa
// (startGame jetonu siler) iptal: eski geçiş yeni oyunu ilerletmez. Perdeleri oyunSonu, quitToMenu ve startGame kapatır.
function turSonra(ms, jeton, fn) {
  let kalan = ms, once = performance.now();
  (function tik() {
    if (!game.running || game._turJeton !== jeton) return;
    const simdi = performance.now();
    if (!game.paused) kalan -= simdi - once;
    once = simdi;
    if (kalan <= 0 && !game.paused) fn(); else setTimeout(tik, Math.max(16, Math.min(kalan, 100)));
  })();
}
// Tek kişilik oyunda ve kurucuda boss ve hayaletler bitince (game.js döngüsü). Bir geçiş bir kez çalışır.
function turUlkesiBitti() {
  const u = turUlkesi();
  if (!u || game._turGeciste) return;
  game._turGeciste = true;
  game._turSonraki = null;
  const jeton = (game._turJeton = {});
  // TAK1: sonraki ülkenin resimleri damga ve uçak sırasında yüklenir; yeni bölümde önbellekler resimlerle bir kez kurulur
  if (u.sira < ULKE_SAYISI && window.gorselUlkeHazirla) window.gorselUlkeHazirla(ulkeSirada(u.sira + 1).kod);
  if (typeof turHaritaHazir === "function") turHaritaHazir(turResim("tur-dunya")); // BYK1: harita uçuştan önce çözülür
  let kartli = false;
  if (game._turDamgali !== u.kod) { // istemciyken damgası basılmış ülke (geçişin ortasında host olan) tekrar basılmaz
    game._turDamgali = u.kod;
    const { yeni, odul } = damgaBas(u.kod);
    showToast(t("🛂 {ulke} damgası!", { ulke: u.ad }) + (yeni ? turOdulYazi(odul) : "")); // TOD1: damga + harita parçası ödülü
    kartli = damgaGoster(u);
  }
  turMuzigiSondur(); // ülkenin müziği damgayla söner
  game._turBekleMs = kartli ? TUR_KART_MS : TUR_BEKLE_MS; // ULK2: kutlama kartı açıksa uçak kart kapanınca kalkar
  turSonra(game._turBekleMs, jeton, () => {
    if (u.sira >= ULKE_SAYISI) { turTamamlandi(); return; }
    // BYK1: bölüm uçuş sırasında kurulur (ucakGecisi); Devam'da kurulmamışsa (yedek perde) eski yol: eşzamanlı kurulum
    const hedef = u.sira + 1;
    ucakGecisi(u, ulkeSirada(hedef), () => turSonra(0, jeton, () => { if (game.level < hedef) nextLevel(); }));
  });
}
// 51. ülke bitti. Tek kişilikte oyun sonu; çevrimiçi kurucu durumda bölümü 52 yazar (istemciler turu tamamlar) ve 2 sn
// sonra turu bitirir (oda level'i 1'e döner).
function turTamamlandi() {
  if (online.mode === "client") return;
  const k = turKaydi();
  if (!k.bitti) { k.bitti = Date.now(); persistSave(); }
  game.turBitti = true;
  if (online.mode === "host") {
    showToast(t("🌍 Dünya turu tamamlandı!"));
    setTimeout(() => { if (game.running && online.mode === "host") turuBitir(); }, 2000);
    return;
  }
  // Tek kişilik: final sahnesi açıldıysa önce o gösterilir, kapanınca oyun sonu
  if (typeof hikayeFinalHazir === "function" && hikayeFinalHazir()) {
    hikayeFinalGoster(() => oyunSonu(true, false));
    return;
  }
  oyunSonu(true, false);
}
// Oyun sonundaki "🔁 Tekrar Oyna": Dünya Turu'nda kalınan ülkeden (tur bittiyse Dünya Turu ekranı), normal oyunda baştan.
// TAK4: düğme parcali=true ile çağırır (startGameParcali: yükleme kareler arasına dağılır, OYNA gibi); eşzamanlı yol sınamalar için.
function tekrarOyna(parcali) {
  const bas = parcali ? startGameParcali : startGame;
  if (!game.dunyaTuru) { bas(); return; }
  if (game.turBitti) { openDunyaTuru(); return; }
  bas({ tur: true, ulke: Math.min(game.level, ULKE_SAYISI) });
}

// ---------- Ekran: rota ve pasaport (spec §3, §5.6) ----------
const TUR_DURUM_SIMGE = { kilitli: "🔒", acik: "✈️", damgali: "🛂" };
// Resim yalnız görünüş: dosya yoksa bugünkü emoji kalır. DOM'da her zaman gorsel(k).src kullanılır.
function turGorselSrc(k) {
  const im = typeof gorsel === "function" ? gorsel(k) : null;
  return im && im.src ? im.src : "";
}
function turDurumSimgeHTML(durum) {
  const src = turGorselSrc(durum === "kilitli" ? "tur-kilit" : durum === "acik" ? "tur-ucak-simge" : "tur-pasaport");
  return src ? `<img class="tur-durum-resim" src="${src}" alt="">` : TUR_DURUM_SIMGE[durum];
}
let _turSecili = 1;
function turDurumu(u, k) {
  return k.damgalar[u.kod] ? "damgali" : u.sira <= k.acik ? "acik" : "kilitli";
}
function openDunyaTuru() {
  _turSecili = turKaydi().acik;
  showScreen("screen-dunya-turu");
  renderDunyaTuru();
  // TAK1: seçili ülkenin resimleri tur ekranında yüklenir; "Başla" denince önbellekler resimlerle bir kez kurulur.
  // Listeden sonra: küçük resimler her ülkeyi tembel ister, en çok 3 ülke kalır; seçili ülke en son istenen olmalı
  if (window.gorselUlkeHazirla) window.gorselUlkeHazirla(ulkeSirada(_turSecili).kod);
  turSekmesi("rota");
  const liste = document.getElementById("tur-liste"), kart = liste.querySelector(".tur-kart.secili");
  if (kart) liste.scrollTop = kart.offsetTop - (liste.clientHeight - kart.offsetHeight) / 2;
}
// "Yakında" önizlemesi: gorsel("yakinda-pamukkale") varsa resmi, yoksa yumuşak degrade yer tutucu
function turYakindaResmi() {
  const im = typeof gorsel === "function" ? gorsel("yakinda-pamukkale") : null;
  return im && im.src ? im.src : "";
}
function turYakindaGorselHtml(sinif) {
  const src = turYakindaResmi();
  return src ? `<img class="${sinif}" src="${src}" alt="">` : `<span class="${sinif} bos" aria-hidden="true">🏞️</span>`;
}
// Rota listesinin sonunda her zaman görünen, oynanamayan "🔜 Yakında" kartı
function turYakindaKartHtml() {
  return `<button class="tur-kart yakinda" data-yakinda="1" onclick="turYakindaAc()" aria-label="${escapeHtml(t("Yakında: Pamukkale"))}">` +
    turYakindaGorselHtml("tur-resim") +
    `<span class="tur-yakinda-metin"><bdi class="tur-ad">${escapeHtml(t("Yakında: Pamukkale"))}</bdi>` +
    `<small class="tur-yakinda-alt">${escapeHtml(t("Yeni dünyalar geliyor: dünyanın ikonik yerleri"))}</small></span>` +
    `<span class="tur-durum" aria-hidden="true">⏳</span></button>`;
}
function turYakindaBannerCiz() {
  const kutu = document.getElementById("tur-yakinda-banner");
  if (!kutu) return;
  const k = turKaydi();
  const rota = !document.getElementById("tur-liste") || document.getElementById("tur-liste").style.display !== "none";
  if (!k.bitti || !rota) { kutu.style.display = "none"; kutu.innerHTML = ""; return; }
  kutu.style.display = "";
  kutu.innerHTML = `<button class="tur-yakinda-banner" onclick="turYakindaAc()" aria-label="${escapeHtml(t("Yakında: Pamukkale"))}">` +
    turYakindaGorselHtml("tur-yakinda-banner-resim") +
    `<span class="tur-yakinda-banner-metin"><small>${escapeHtml(t("Turu bitirdin! Sıradaki dünya yakında:"))}</small>` +
    `<bdi>${escapeHtml(t("Yakında: Pamukkale"))}</bdi></span></button>`;
}
function turYakindaAc() {
  const p = document.getElementById("tur-yakinda-perde");
  if (!p) return;
  p.innerHTML = `<div class="tur-yakinda-kutu">` + turYakindaGorselHtml("tur-yakinda-buyuk") +
    `<h3 class="tur-yakinda-baslik">${escapeHtml(t("Yakında: Pamukkale"))}</h3>` +
    `<p class="tur-yakinda-aciklama">${escapeHtml(t("Bembeyaz traverten havuzları ve turkuaz sular"))}</p>` +
    `<button type="button" class="btn" onclick="turYakindaKapat()">${escapeHtml(t("Kapat"))}</button></div>`;
  p.style.display = "flex";
}
function turYakindaKapat() {
  const p = document.getElementById("tur-yakinda-perde");
  if (p) { p.style.display = "none"; p.innerHTML = ""; }
}
function renderDunyaTuru() {
  const k = turKaydi();
  document.getElementById("tur-sayac").textContent = `🛂 ${Object.keys(k.damgalar).length}/${ULKE_SAYISI}`;
  const kitalar = { avrupa: t("Avrupa"), afrika: t("Afrika"), asya: t("Asya"), amerika: t("Amerika") };
  let html = "", kita = null;
  for (const u of ULKELER) {
    if (u.kita !== kita) { kita = u.kita; html += `<h3 class="tur-kita">${kitalar[kita]}</h3>`; }
    const durum = turDurumu(u, k), resim = ulkeKucukResmi(u);
    html += `<button class="tur-kart ${durum}${u.sira === _turSecili ? " secili" : ""}" data-sira="${u.sira}" onclick="turUlkeSec(${u.sira})"` +
      `${durum === "kilitli" ? ' aria-disabled="true"' : ""}><span class="tur-sira">${u.sira}</span>` +
      (resim ? `<img class="tur-resim" src="${resim}" alt="">`
        : `<span class="tur-resim bos" aria-hidden="true"${ulkeKucukBekliyor(u) ? ` data-kucuk="${u.kod}"` : ""}></span>`) +
      `<bdi class="tur-ad">${escapeHtml(u.ad)}</bdi><span class="tur-durum">${turDurumSimgeHTML(durum)}</span></button>`;
  }
  html += turYakindaKartHtml();
  document.getElementById("tur-liste").innerHTML = html;
  turYakindaBannerCiz();
}
function turSekmesi(ad) {
  if (ad !== "pasaport" && ad !== "defter") ad = "rota";
  const pasaport = ad === "pasaport", defter = ad === "defter";
  document.querySelectorAll("#screen-dunya-turu .lb-tab").forEach((b) => b.classList.toggle("active", b.dataset.sekme === ad));
  document.getElementById("tur-liste").style.display = ad === "rota" ? "" : "none";
  const pp = document.getElementById("tur-pasaport");
  pp.style.display = pasaport ? "" : "none";
  const df = document.getElementById("tur-defter");
  if (df) df.style.display = defter ? "" : "none";
  turYakindaBannerCiz();
  if (defter && typeof hikayeDefterCiz === "function") hikayeDefterCiz();
  if (defter && df && typeof akiListeGiris === "function") akiListeGiris(df, ".defter-yuva");
  if (pasaport) {
    const k = turKaydi();
    const cerceve = turGorselSrc("tur-damga");
    pp.innerHTML = ULKELER.map((u) => (k.damgalar[u.kod]
      ? `<div class="damga${cerceve ? " cerceveli" : ""}"${cerceve ? ` style="background-image:url('${cerceve}')"` : ""}>${damgaSvg(u)}</div>`
      : `<div class="damga bos"><span>${u.sira}</span></div>`)).join("");
    damgaYazilariniSigdir(pp);
  }
}
// Kilitli kart seçilmez (kart kısa bir sallanmayla cevap verir)
function turUlkeSec(n) {
  const u = ulkeSirada(n);
  const kart = document.querySelector(`#tur-liste .tur-kart[data-sira="${u.sira}"]`);
  if (turDurumu(u, turKaydi()) === "kilitli") {
    if (kart) { kart.classList.remove("salla"); void kart.offsetWidth; kart.classList.add("salla"); }
    return;
  }
  _turSecili = u.sira;
  if (window.gorselUlkeHazirla) window.gorselUlkeHazirla(u.kod); // TAK1: seçilen ülkenin resimleri şimdiden yüklenir
  document.querySelectorAll("#tur-liste .tur-kart").forEach((el) => el.classList.toggle("secili", +el.dataset.sira === _turSecili));
}
function dunyaTuruBaslat(parcali) { // TAK4: "▶ Başla" düğmesi parcali=true (eşzamanlı yükleme telefonda ~1 sn donduruyordu)
  const k = turKaydi();
  (parcali ? startGameParcali : startGame)({ tur: true, ulke: turDurumu(ulkeSirada(_turSecili), k) === "kilitli" ? k.acik : _turSecili });
}

// ---------- Çevrimiçi Dünya Turu odası (spec §6) ----------
// Oda kaydı { …, tur: true, level: ülke }: level kurucunun kalınan ülkesidir (turuBitir yazar). Eski sürüm tur alanını
// bilmez ve odayı normal oyun sanar; eski kurallar alanı reddeder (oda kurulamaz, normal odaya dönülmez).
// Odanın ülkesi (level 1–51'e sınırlanır); Dünya Turu odası değilse null
function turOdaUlkesi(room) {
  if (!room || !room.tur) return null;
  return ulkeSirada(Math.max(1, Math.min(ULKE_SAYISI, Math.floor(Number(room.level)) || 1)));
}
// Lobi satırı "🌍 {sıra}. {ülke}"; Dünya Turu odası değilse boş
function odaTurSatiri(room) {
  const u = turOdaUlkesi(room);
  return u ? `🌍 ${u.sira}. ${u.ad}` : "";
}
// Oda Kur: kip ("normal" | "tur") ve tur odasının ülkesi (açık ülkelerden; varsayılan en ileri açık ülke)
function odaKipiSec(kip) {
  online.selectedKip = kip === "tur" ? "tur" : "normal";
  document.querySelectorAll("#screen-create-room .kip-btn").forEach((b) => b.classList.toggle("active", b.dataset.kip === online.selectedKip));
  const secici = document.getElementById("oda-ulke-secici");
  if (secici) secici.style.display = online.selectedKip === "tur" ? "" : "none";
  if (online.selectedKip === "tur") odaUlkesiSec(online.selectedUlke || turKaydi().acik);
}
function odaUlkesiSec(n) {
  const acik = turKaydi().acik;
  online.selectedUlke = Math.max(1, Math.min(acik, Math.floor(Number(n)) || acik));
  const u = ulkeSirada(online.selectedUlke), ad = document.getElementById("oda-ulke-ad");
  if (ad) ad.textContent = `${u.sira}. ${u.ad}`;
  const geri = document.getElementById("oda-ulke-geri"), ileri = document.getElementById("oda-ulke-ileri");
  if (geri) geri.disabled = online.selectedUlke <= 1;
  if (ileri) ileri.disabled = online.selectedUlke >= acik;
}
function odaUlkesiKaydir(d) { odaUlkesiSec((online.selectedUlke || 1) + d); }

// İstemci: kurucunun durumu (st.lvl) Dünya Turu'nda. Ülke bir ilerleyince önceki ülkenin damgası basılır; ortadan katılan
// katıldığı ülkeden önceki ülkelerin damgasını almaz (online.turSonUlke ilk durumda null). İlk durumun ülkesi bu oyunun
// başlangıcıdır (tamamlanma ödülü ondan sayılır). Ortadan katılanda (game.turOrtadan) tanıtım ve müzik burada başlar,
// müzik teaser'sız (ek spec §3). 51'i geçen durum (eski sürümlü kurucu 52, 53… bölüme ilerler ya da yeni kurucu turu
// bitirmiştir) turu bir kez tamamlar; bölüm kurucununkini izler (aynı harita), ülke 51. ülkede (AR) kalır.
// true: bölüm burada uygulandı ya da uygulanmayacak (durumGeldi bölüm uygulamasını atlar)
function turDurumGeldi(st) {
  if (!st || typeof st.lvl !== "number" || !Number.isFinite(st.lvl)) return false;
  const lvl = Math.max(1, Math.floor(st.lvl)), onceki = online.turSonUlke, ilk = onceki === null || onceki === undefined;
  const ortadan = ilk && !!game.turOrtadan;
  game.turOrtadan = false;
  if (lvl > ULKE_SAYISI) {
    if (ilk) game.turBaslangic = ULKE_SAYISI + 1; // bitmiş tura katılan hiçbir ülkeyi geçmedi
    if (game.level !== lvl) clientApplyLevel(lvl); // harita kurucunun bölümüyle aynı; ülke AR kalır (ulkeSirada 51'e sınırlar)
    if (!game.turBitti) {
      game.turBitti = true;
      if (onceki === ULKE_SAYISI && game._turDamgali !== ulkeSirada(ULKE_SAYISI).kod) istemciDamgasi(ulkeSirada(ULKE_SAYISI));
      const k = turKaydi();
      if (!k.bitti) { k.bitti = Date.now(); persistSave(); }
      turMuzigiSondur();
      showToast(t("🌍 Dünya turu tamamlandı!"));
    }
    online.turSonUlke = ULKE_SAYISI;
    return true;
  }
  online.turSonUlke = lvl;
  if (ilk) game.turBaslangic = lvl;
  const muzikSecenegi = ortadan ? { giris: false } : undefined;
  if (lvl === game.level) {
    if (ortadan) { showToast(bolumBildirimi()); turMuzigiBaslat(ulkeSirada(lvl).kod, muzikSecenegi); if (typeof hikayeBolumBasladi === "function") hikayeBolumBasladi(); }
    else if (!ilk && st.lt && !game.levelTransitioning) istemciGecisi(ulkeSirada(lvl)); // kurucu ülkeyi bitirdi (lt 0 → 1)
    return true;
  }
  const yeni = ulkeSirada(lvl);
  // BYK1: kurucu yeni ülkeyi uçuş başlarken kurar; konuk o sırada damga ya da uçuştaysa geçişi sürer (uçuşu iptal olmaz), bölüm
  // uçuş perdesinin ardında kurulur ve Devam geçişi bitirir. Başka durumda (ortadan katılma, kaybolan durum) geçiş burada biter.
  const ucusta = game._turGeciste && !ilk && lvl === onceki + 1;
  if (ucusta) game._turGecisSon = performance.now() + 30000;
  else { game._turGeciste = false; game._turSonraki = null; game._turJeton = null; } // istemcinin geçişi burada biter
  if (typeof clientApplyLevelParcali === "function") clientApplyLevelParcali(lvl); else clientApplyLevel(lvl); // OYN1: karelere bölünmüş
  if (!ucusta && muzik.kod !== yeni.kod) turMuzigiBaslat(yeni.kod, muzikSecenegi); // uçuştaysa müziği uçuş başlatır // uçakla başlamış müzik yeniden başlamaz
  // Geçiş görülmediyse (ortadan katılma, kaybolan durum) damga bölüm değişince basılır
  if (!ilk && lvl === onceki + 1 && game._turDamgali !== ulkeSirada(onceki).kod) istemciDamgasi(ulkeSirada(onceki), lvl);
  return true;
}
// İstemci: kurucudaki gibi damga (müzik söner) ve TUR_BEKLE_MS sonra uçak geçişi (sıradaki ülkenin teaser'ı). Bölüm
// kurucunun durumuyla değişir (turDurumGeldi); geçiş orada biter, bekleyen uçak iptal olur.
function istemciGecisi(u) {
  if (game._turGeciste) return;
  game._turGeciste = true;
  game._turSonraki = null;
  const jeton = (game._turJeton = {});
  if (typeof turHaritaHazir === "function") turHaritaHazir(turResim("tur-dunya")); // BYK1
  if (u.sira < ULKE_SAYISI && window.gorselUlkeHazirla) window.gorselUlkeHazirla(ulkeSirada(u.sira + 1).kod); // BYK1: konukta da önden
  const kartli = istemciDamgasi(u);
  turMuzigiSondur();
  turSonra(kartli ? TUR_KART_MS : TUR_BEKLE_MS, jeton, () => { if (u.sira < ULKE_SAYISI) ucakGecisi(u, ulkeSirada(u.sira + 1)); });
}
// İstemcinin damgası: kayıt, bildirim ve damga perdesi; perde kapanınca yeni ülkenin tanıtım satırı yeniden görünür
function istemciDamgasi(u, yeniBolum) {
  game._turDamgali = u.kod;
  const { yeni, odul } = damgaBas(u.kod);
  showToast(t("🛂 {ulke} damgası!", { ulke: u.ad }) + (yeni ? turOdulYazi(odul) : "")); // TOD1
  const kartli = damgaGoster(u);
  if (yeniBolum) setTimeout(() => { if (game.running && game.level === yeniBolum) showToast(bolumBildirimi()); }, kartli ? TUR_KART_MS : TUR_DAMGA_MS);
  return kartli;
}

// ====== REKLAMLA DEVAM (3.15.0) ======
// Tek kişilik turda canlar bitince oyun hemen bitmez: "Reklam izle, devam et" penceresi açılır. Ödüllü reklamı sonuna
// kadar izleyenin canları dolar, kaldığı ülkede kaldığı yerden sürdürür. Oyun başına en çok TUR_DEVAM_HAKKI kez; başka
// devam yolu (zümrütle, parayla) yoktur. Çevrimiçi turda yok (orada ölen hayalet olur). Reklam yüklü değilse pencere
// açılmaz, oyun her zamanki gibi biter. Çevrimiçi turda pencere yerine hayaletken "Reklam izle, diril" düğmesi
// (turDirilTeklifi, aşağıda). Sınama: test/reklam.test.mjs.
const TUR_DEVAM_HAKKI = 3;
const TUR_DEVAM_KORUMA_SN = 3; // dönüşte hasar almama süresi (hayaletlerden uzaklaşmaya yetsin)

// damagePlayer çağırır: true dönerse oyun bitmez, pencere açılmıştır
function turDevamTeklifi() {
  if (!game.dunyaTuru || online.mode || game.turBitti || !(game.turDevamKalan > 0) || !reklamDevamHazir()) return false;
  game.devamBekliyor = true;
  game.paused = true;
  game._duraklamaBas = performance.now(); // "reklam izle, devam" ekranında sayaçlar işlemesin
  game.inputDir.x = 0; game.inputDir.y = 0;
  muzikDuraklat(true);
  turDevamEkrani();
  return true;
}

function turDevamEkrani() {
  document.getElementById("tur-devam-kalan").textContent =
    t("Kalan hak: {n}/{toplam}", { n: game.turDevamKalan, toplam: TUR_DEVAM_HAKKI });
  odulDugmesiniGuncelle();
  document.getElementById("screen-tur-devam").classList.add("active");
}

function turDevamKapat() {
  document.getElementById("screen-tur-devam").classList.remove("active");
  game.devamBekliyor = false;
}

function turDevamIzle() {
  if (!game.devamBekliyor) return;
  reklamDevamIzle(turDevamSonucu);
}

// reklam.js çağırır: kazandi = reklam sonuna kadar izlendi
function turDevamSonucu(kazandi) {
  if (!game.devamBekliyor || !game.running) return;
  if (!kazandi) { turDevamEkrani(); return; } // yarıda kapandı ya da gösterilemedi: pencere yeniden, karar oyuncunun
  if (game._duraklamaBas) { oyunSaatiniKaydir(performance.now() - game._duraklamaBas); game._duraklamaBas = 0; }
  turDevamKapat();
  game.turDevamKalan--;
  game.player.hp = game.player.maxHp;
  game.player.invuln = TUR_DEVAM_KORUMA_SN;
  game.enemyProjectiles = [];
  game.paused = false;
  game.lastFrame = performance.now();
  muzikDuraklat(false);
  updateHUD();
  showToast(t("❤️ Canların yenilendi! Kalan hak: {n}", { n: game.turDevamKalan }));
}

function turDevamVazgec() {
  if (!game.devamBekliyor) return;
  game._duraklamaBas = 0;
  turDevamKapat();
  game.paused = false;
  muzikDuraklat(false);
  endGame(false);
}

// Çevrimiçi turda oyun durmaz ve ölen hayalet olur: "Reklam izle, diril" düğmesi hayaletken görünür, aynı 3 hak.
// Ödül gelince oyuncu bulunduğu yere en yakın boş noktada canları dolu dirilir (oda kaydına dead: 0 gider).
function turDirilTeklifi() {
  const btn = document.getElementById("btn-tur-diril");
  if (!btn) return;
  const p = game.player;
  const uygun = !!(p && p.dead && online.mode && game.running && game.dunyaTuru && !game.turBitti && game.turDevamKalan > 0 && reklam.hazir);
  btn.style.display = uygun ? "" : "none";
  if (!uygun) return;
  btn.textContent = t("🎬 Reklam izle, diril ({n}/{toplam})", { n: game.turDevamKalan, toplam: TUR_DEVAM_HAKKI });
  delete btn.dataset.uiSimgeUygulandi; if (typeof menuSimgeleriniUygula === "function") menuSimgeleriniUygula(); // 🎬 → ui-reklam simgesi
  btn.disabled = !reklamDevamHazir() || !!reklam.devamSonucu;
}

function turDirilIzle() {
  if (!game.player || !game.player.dead || !online.mode) return;
  reklamDevamIzle(turDirilSonucu);
  turDirilTeklifi();
}

function turDirilSonucu(kazandi) {
  const p = game.player;
  if (!kazandi || !p || !p.dead || !online.mode || !game.running || game.turBitti) { turDirilTeklifi(); return; }
  game.turDevamKalan--;
  const yer = freeSpot(p.x, p.y, p.r, (x, y, r) => collidesWalls(x, y, r) || collidesWaters(x, y, r) || collidesLavas(x, y, r));
  p.x = yer.x; p.y = yer.y;
  p.dead = false;
  p.hp = p.maxHp;
  p.invuln = TUR_DEVAM_KORUMA_SN;
  updateHUD();
  turDirilTeklifi();
  audio.heart();
  showToast(t("❤️ Canların yenilendi! Kalan hak: {n}", { n: game.turDevamKalan }));
}
