// BYK1 (20 Aralık 2026, kullanıcı: "Online oyunda oyun geçişlerinde yükleme aksaklıklarını geçiştirecek bir çözüm bulalım uçuş
// görüntüsünde yükleme başlasın devam etsin tamamen yüklenince oyuna geçsin"): bölüm geçişinde yeni bölüm bir perdenin ARDINDA kurulur
// (Dünya Turu'nda uçuş haritası, öbür oyunlarda "Bölüm n hazırlanıyor" perdesi). Perde açıkken oyun karesi ilerlemez (game._bykTut):
// hayalet doğmaz, kimse vurulmaz. Perde kendi bölümü kurulup resimleri inince, çevrimiçinde ayrıca odadaki herkes hazır olunca kalkar.
// Hazırlık odaya players/$uid/hz (yüklü bölüm no) ile bildirilir: ayrı yazım (kural reddederse konum yazımı bozulmaz); alanı hiç
// yazmamış (eski sürüm) ya da 8 sn'dir ses vermeyen oyuncu beklenmez. Kendi yüklemesi bittikten sonra en çok BYK_BEKLE_MS beklenir.
const BYK_BEKLE_MS = 15000;     // kendi bölümüm hazırken öbürlerini en çok bu kadar bekle
const BYK_SESSIZ_MS = 8000;     // bu kadar süredir kaydı değişmeyen oyuncu beklenmez (çıkmış, arka planda)
const BYK_PERDE_EN_AZ_MS = 900; // perde göz kırpıp kapanmasın
const BYK = { aktif: false, hedef: 0, ucus: false, bas: 0, kendiAn: 0, kod: "", perde: null, sonHz: -1, hzYolda: false, zamanlayici: 0 };

// Bölüm geçişini başlatır: hedef bölüm, ucus true ise perde Dünya Turu uçuşudur (tur-ucus.js), değilse burada açılır.
function bykBaslat(hedef, secenek) {
  const s = secenek || {};
  BYK.izgHedef = -1; BYK.izgAn = 0; // GZD1
  BYK.aktif = true; BYK.hedef = hedef; BYK.ucus = !!s.ucus; BYK.bas = performance.now(); BYK.kendiAn = 0; BYK.kod = s.kod || "";
  game._bykTut = true;
  if (!BYK.ucus) bykPerdeAc(hedef);
  bykZamanlayiciKur();
}
// Perde kalkar, oyun sürer (uçuşta Devam, burada kendiliğinden)
function bykBitir() {
  if (!BYK.aktif) return;
  BYK.aktif = false;
  game._bykTut = false;
  game.lastFrame = performance.now(); // perde süresi tek kare dt'si olmasın
  if (BYK.perde) { BYK.perde.classList.remove("acik"); }
  // Çevrimiçi başlık kartı perde ardında bitmiş olabilir: perde kalkınca yeniden başlar
  if (game.gec1 && game.gec1.asama === "kart") { const n = performance.now(); game.gec1.kartBas = n; game.gec1.wipeBas = n - 600; }
}
function bykSifirla() { BYK.aktif = false; game._bykTut = false; if (BYK.perde) BYK.perde.classList.remove("acik"); }

// Kendi bölümüm kurulu mu, resimleri indi mi? oran 0–1 (gösterim için)
function bykKendiDurum() {
  const bolum = game.level === BYK.hedef && !game._yukle;
  let kalan = 0, toplam = 0;
  if (BYK.kod && typeof window.gorselUlkeKalan === "function") { const r = window.gorselUlkeKalan(BYK.kod); kalan = r.kalan; toplam = r.toplam; }
  const resim = toplam ? (toplam - kalan) / toplam : 1;
  return { hazir: bolum && kalan === 0 && bykIzgaraHazir(bolum), oran: Math.min(1, (bolum ? 0.5 : 0.15) + 0.5 * resim) };
}
// GZD1 (21 Aralık 2026): çevrimiçinde sunucu yürüyüşünün engel ızgarası da perde ARDINDA kurulur. Eskiden ızgara perde kalktıktan
// sonra, oyun karelerinin içinde kuruluyordu (telefonda saniyeler): o sürede oyuncu sunucuya girdi yollamıyor, öbür ekranlarda eski
// yerinde donmuş görünüp ızgara bitince ışınlanıyor, kurucunun haritası gitmediği için hayalet de geç doğuyordu.
const BYK_IZGARA_EN_COK_MS = 20000; // ızgara bu sürede kurulmazsa perde yine kalkar (eski davranış)
function bykIzgaraSurdur() {
  const A = window.AgSunucu;
  if (!A || !A._k || !A.haritaDenetle || !online || !online.mode || game._yukle || game.level !== BYK.hedef) return;
  if (!(A.bagliMi && A.bagliMi()) || !A._k.tahmin) return;
  const t0 = performance.now();
  try { do { A.haritaDenetle(performance.now()); } while (A._k.haritaIs && performance.now() - t0 < 120); } catch (_) {}
}
function bykIzgaraHazir(bolum) {
  if (!bolum) return false;
  const A = window.AgSunucu;
  if (!A || !A._k || !online || !online.mode || !(A.bagliMi && A.bagliMi()) || !A._k.tahmin) return true; // tek kişilik, sunucu kapalı ya da bağlı değil
  if (BYK.izgHedef !== BYK.hedef) { BYK.izgHedef = BYK.hedef; BYK.izgAn = performance.now(); }
  if (performance.now() - BYK.izgAn > BYK_IZGARA_EN_COK_MS) return true;
  const K = A._k;
  return !!(K.izgara && !K.haritaIs && K.haritaSeviye === (game.level || 0));
}
// Odadaki öbür oyuncular (hz yazan, yakın zamanda ses veren) hedef bölümü yükledi mi? { bekleyen, toplam }
function bykOdaDurum(hedef) {
  if (!online || !online.mode || !online.cachedRoom || !online.cachedRoom.players) return { bekleyen: 0, toplam: 0 };
  const simdi = typeof sunucuSimdi === "function" ? sunucuSimdi() : Date.now();
  let bekleyen = 0, toplam = 0;
  for (const [uid, p] of Object.entries(online.cachedRoom.players)) {
    if (uid === online.uid || !p || typeof p.hz !== "number") continue;
    if (!(simdi - (p.lastSeen || 0) < BYK_SESSIZ_MS)) continue;
    toplam++;
    if (p.hz < hedef) bekleyen++;
  }
  return { bekleyen, toplam };
}
// Geçiş durumu: { hazir: perde kalkabilir mi, kendi: kendi yüklemem bitti mi, oran, bekleyen }
function bykDurum() {
  if (!BYK.aktif) return { hazir: true, kendi: true, oran: 1, bekleyen: 0 };
  const k = bykKendiDurum();
  const simdi = performance.now();
  if (k.hazir && !BYK.kendiAn) BYK.kendiAn = simdi;
  const oda = bykOdaDurum(BYK.hedef);
  const zamanAsimi = BYK.kendiAn && simdi - BYK.kendiAn > BYK_BEKLE_MS;
  return { hazir: k.hazir && (oda.bekleyen === 0 || zamanAsimi) && simdi - BYK.bas >= BYK_PERDE_EN_AZ_MS, kendi: k.hazir, oran: k.oran, bekleyen: oda.bekleyen };
}

// Kendi hazırlığımı odaya yaz (yalnız değişince; kural yoksa sessizce düşer)
function bykHzYaz() {
  if (!online || !online.mode || !online.roomId || !online.uid || !game.running || BYK.hzYolda) return;
  const hazir = !game._yukle && (!BYK.aktif || bykKendiDurum().hazir || game.level < BYK.hedef);
  if (!hazir || BYK.sonHz === game.level) return;
  const lv = game.level;
  BYK.hzYolda = true;
  Promise.resolve(rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { hz: lv }))
    .then((ok) => { if (ok !== false) BYK.sonHz = lv; })
    .catch(() => {})
    .finally(() => { BYK.hzYolda = false; });
}

function bykZamanlayiciKur() {
  if (BYK.zamanlayici) return;
  BYK.zamanlayici = setInterval(bykTik, 200);
}
function bykTik() {
  if (typeof game === "undefined" || typeof online === "undefined") return; // game.js henüz yüklenmediyse (yavaş ağda ilk tıklar) hata atma
  if (!game.running) { if (BYK.aktif) bykSifirla(); BYK.sonHz = -1; return; }
  bykHzYaz();
  // Konuk: kurucunun yeni ülkesi damga sırasında geldi ama uçuş hiç açılmadıysa geçiş kilidi 30 sn sonra kalkar
  if (game._turGecisSon && performance.now() > game._turGecisSon && !document.querySelector(".tur-perde.active")) {
    game._turGecisSon = 0; game._turGeciste = false; game._turSonraki = null; game._turJeton = null;
  }
  if (!BYK.aktif) return;
  bykIzgaraSurdur(); // GZD1
  const d = bykDurum();
  if (!BYK.ucus) {
    bykPerdeYaz(d);
    if (d.hazir) bykBitir();
  }
  // Güvenlik: perde 60 sn'yi geçerse (kurulum takıldı) oyun yine sürer
  if (performance.now() - BYK.bas > 60000) { bykBitir(); if (typeof turUcusKapat === "function") turUcusKapat(); }
}

// ---------- Uçuşsuz perde (çevrimiçi klasik/yolculuk bölüm geçişi) ----------
function bykPerdeAc(hedef) {
  let el = document.getElementById("bolum-yukle");
  if (!el) {
    el = document.createElement("div");
    el.id = "bolum-yukle";
    el.setAttribute("role", "status");
    el.innerHTML = `<div class="byk-kutu"><img class="byk-hayalet" alt="" src="gorsel/an-hayalet-suzul-1.webp">` +
      `<div class="byk-baslik"></div><div class="byk-cubuk"><i></i></div><div class="byk-yazi"></div></div>`;
    document.body.appendChild(el);
    // ChatGPT'nin süzülme kareleri (an-hayalet-suzul-1..6) sırayla oynatılır
    let i = 0;
    setInterval(() => { if (!el.classList.contains("acik")) return; i = (i % 6) + 1; el.querySelector(".byk-hayalet").src = `gorsel/an-hayalet-suzul-${i}.webp`; }, 110);
  }
  BYK.perde = el;
  el.querySelector(".byk-baslik").textContent = t("Bölüm {n}", { n: hedef });
  bykPerdeYaz({ oran: 0.1, kendi: false, bekleyen: 0 });
  el.classList.add("acik");
}
function bykPerdeYaz(d) {
  const el = BYK.perde;
  if (!el) return;
  el.querySelector(".byk-cubuk i").style.width = Math.round((d.kendi ? 1 : d.oran) * 100) + "%";
  el.querySelector(".byk-yazi").textContent = bykYazi(d);
}
// Perde ve uçuş için durum yazısı
function bykYazi(d) {
  if (!d.kendi) return t("Yükleniyor…") + " %" + Math.round(d.oran * 100);
  if (d.bekleyen > 0) return t("Arkadaşların bekleniyor…");
  return t("Hazır!");
}

window.bykBaslat = bykBaslat; window.bykBitir = bykBitir; window.bykDurum = bykDurum; window.bykYazi = bykYazi;
window.bykSifirla = bykSifirla; window.bykAktif = () => BYK.aktif;
bykZamanlayiciKur();
