// Hayalet Avcıları: ChatGPT görsellerini yükler ve çizer (3.18.0).
// Görseller araclar/gorsel_kes.py ile paftalardan kesilir (www/gorsel/*.webp, liste: www/gorsel/liste.js).
// Kural: her çizim işlevi önce resmi dener; resim yoksa (yüklenmedi, dosya yok, pafta gelmedi) bugünkü kod çizimi çalışır.
// Resim yalnız GÖRÜNÜŞÜ değiştirir: boyut kutuları bugünkü çizimin kapladığı alana göre seçildi, çarpışma ve kurallar aynı.
// Karakterler (K1–K6) henüz bağlı değil: paftadaki karakterler silahı elinde çizildi; oyunda silahı kod çizer (nişan,
// geri tepme, dükkân silahları). Elleri boş paftalar (KS1–KS6, gorsel/CHATGPT-ISTEMI.md) gelince bağlanacak.

const GORSEL = {};          // anahtar → yüklenmiş HTMLImageElement
const _gorselRenk = {};     // "anahtar|renk|kip" → renklendirilmiş tuval (önbellek)
let _gorselOlayZamanlayici = 0; // "gorsel-yuklendi" olayı: gecikmeli TEK zamanlayıcı (150 ms)
let _gorselOlayUlkeler = new Set(); // TAK1: bu olay grubunda yüklenen ülke kodları ("" = ülkesiz)

// Ülkeye özel resimler (YUK1): anahtarı ulke-XX-n, pr-ulke-XX-n-<parça> ve yapi-XX-n olanlar açılışta YÜKLENMEZ (ülke başına
// ~3 yeni ünlü yapı eklenince hepsini baştan çözmek bellek ve açılış süresi yer). Bir ülkenin resmi ilk istendiğinde (gorsel(k),
// gorselUlkeHazirla(kod): Dünya Turu'nda ülke belli olunca, çevrimiçinde kurucudan gelen ülke de aynı yoldan) o ülkenin bütün
// ülke resimleri yüklenir; klasik bölümde hiçbiri istenmez. En çok _ULKE_EN_COK ülke bellekte kalır (en eski bırakılır).
// Resim gelene dek gorsel() null döner: çağıran bugünkü kod çizimi yedeğini çizer, gelince "gorsel-yuklendi" olayı
// önbellekleri tazeler. Harita kurulumu resme bakmaz (boylar GORSEL_LISTESI'nden): belirlenim yüklemeden bağımsızdır.
// Sınama/araç için window.GORSEL_HEPSI = true (sayfa betiklerinden önce) ya da gorselHepsiniYukle() eski "hepsi açılışta" yoludur.
const _ULKE_TEMBEL = /^(?:pr-)?ulke-|^kutlama-[A-Z]{2}$|^yapi-|^yuva-[a-z]{2}-\d|^hayalet-(?:normal|mini|atici)-[a-z]{2}$|^hayalet-(?:normal|atici)-[a-z]{2}-s[12]$|^hayalet-(?:normal|mini|atici)-[a-z]{2}-(?:kirp|aci|gul|dil)$|^boss-[A-Z]{2}-(?:kovala|bekle|kirp|aci|ofke)$|^elit-(?:kalkanli|isinlanan|bolunen|cagiran|atilgan|ayna|golge|sifaci)-[a-z]{2}$|^donati-[a-z]{2}-\d-|^tak-[A-Z]{2}-(?:arka|on)$/; // ULK2: kutlama-<KOD> ülke kutlama kartı; BYZ1: boss-<KOD>-<ifade> boss yüz ifadeleri; KAR2: elit-<tür>-<kod> ülke elitleri; YUV4: yuva-<kod küçük>-<1..4> ülkeye özel hayalet yuvaları; KAR1: hayalet-<tür>-<kod> ülke hayaletleri (MSH5: bot-<kod> resimleri kaldırıldı; bot yalnız Meshy); UTK1: tak-<KOD>-arka|on ülkeye özgü 3B tak
const _ULKE_EN_COK = 3;
let _ulkeDizin = null;       // ülke kodu → [anahtar…] (GORSEL_LISTESI'nden, ilk istekte kurulur)
const _ulkeYuklu = [];       // bellekteki ülke kodları, en son istenen sonda
const _tembelKod = new Map();// anahtar → ülke kodu ("" = ülkeye özel değil); her anahtar için regex bir kez
let _gorselHepsi = false;

function _ulkeKoduBul(k) {
  let kod = _tembelKod.get(k);
  if (kod === undefined) {
    kod = "";
    if (_ULKE_TEMBEL.test(k)) { const p = k.split("-"); kod = (k.startsWith("pr-") ? p[2] : p[1]) || ""; if (k.startsWith("yuva-") || k.startsWith("donati-")) kod = kod.toUpperCase(); else if (/^(?:hayalet|elit)-/.test(k)) kod = p[/-(?:s[12]|kirp|aci|gul|dil)$/.test(k) ? p.length - 2 : p.length - 1].toUpperCase(); } // SEK1: hayalet-<tür>-<kod>-s1|s2
    _tembelKod.set(k, kod);
  }
  return kod;
}
function _ulkeDizinKur() {
  if (_ulkeDizin) return _ulkeDizin;
  _ulkeDizin = {};
  if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI) {
    for (const k of Object.keys(GORSEL_LISTESI)) { const kod = _ulkeKoduBul(k); if (kod) (_ulkeDizin[kod] || (_ulkeDizin[kod] = [])).push(k); }
  }
  return _ulkeDizin;
}

const _gorselBekleyen = new Map(); // ESK1: anahtar → yüklenen Image (aynı resim iki kez istenmez)
// YKP1: açılıştaki resimler yükleme perdesinin ilerleme çubuğunu sürer (yüklenen ya da 3 denemede yüklenemeyen = bitti)
let _acilisKalan = null, _acilisToplam = 0, _acilisBiten = 0;
function _acilisBitti(k) {
  if (!_acilisKalan || !_acilisKalan.delete(k)) return;
  _acilisBiten++;
  if (window.yuklemePerdesi) window.yuklemePerdesi.ilerle(_acilisBiten, _acilisToplam);
}
function _gorselBaslat(k, kod, deneme) {
  if (GORSEL[k]) return;
  const bek = _gorselBekleyen.get(k);
  if (bek && !deneme) return;
  const im = new Image();
  _gorselBekleyen.set(k, im);
  // ESK1: indirme bozulursa (mobil ağ kesintisi) resim bir daha istenmiyordu; yapı/obje kalıcı olarak eski kod çizimiyle
  // kalıyordu. 3 kez artan aralıkla yeniden denenir; sonra gorselUlkeHazirla yeniden çağrılınca baştan denenir.
  im.onerror = () => {
    if (_gorselBekleyen.get(k) !== im) return;
    const n = (deneme || 0) + 1;
    if (n > 3) { _gorselBekleyen.delete(k); _acilisBitti(k); return; }
    setTimeout(() => { if (!GORSEL[k] && _gorselBekleyen.get(k) === im && (!kod || _ulkeYuklu.includes(kod))) _gorselBaslat(k, kod, n); }, 1500 * n);
  };
  im.decoding = "async";
  // TAK4 (6 Aralık 2026): onload'da resim indirilmiş ama çözülmemiştir; ilk drawImage/createPattern çözmeyi o karede ana iş
  // parçacığında eşzamanlı yapıyordu (iz kaydında "Decode LazyPixelRef", tek karede 100+ ms). Resim artık decode() ile arka planda
  // çözüldükten sonra GORSEL'e girer; decode() yoksa ya da reddederse eskisi gibi hemen. Yalnız oyun sırasında gelen resimler
  // (ülke ve gezen hayvan resimleri): açılıştaki ~1.100 resim eskisi gibi (hepsini birden çözmek açılışı ve belleği yorardı).
  im.onload = () => {
    if ((kod || k.startsWith("hayvan-")) && typeof im.decode === "function") im.decode().then(kaydet, kaydet); else kaydet();
  };
  const kaydet = () => {
    if (GORSEL[k] === im) return;
    _acilisBitti(k); // YKP1
    if (_gorselBekleyen.get(k) === im) _gorselBekleyen.delete(k);
    if (kod && !_ulkeYuklu.includes(kod)) return; // yüklenirken ülke bırakıldı
    GORSEL[k] = im;
    if (k.startsWith("hayvan-")) return; // HAY1: gezen hayvan parçaları tembel yüklenir; hayvanlar.js resme kendisi bakar (olay yok)
    _gorselOlayUlkeler.add(kod || "");
    if (k.endsWith("-su") && typeof window.engelSuOnbellegiSil === "function") window.engelSuOnbellegiSil();
    // Görseller ardı ardına yüklenir: her yükleme sayacı yeniden kurar, 150 ms sessizlikten sonra
    // TEK "gorsel-yuklendi" olayı gelir (arayüz bekleyenleri tek başına haberdar eder).
    clearTimeout(_gorselOlayZamanlayici);
    _gorselOlayZamanlayici = setTimeout(() => {
      _gorselOlayZamanlayici = 0;
      const olay = new CustomEvent("gorsel-yuklendi", { detail: { ulkeler: [..._gorselOlayUlkeler] } });
      _gorselOlayUlkeler = new Set();
      window.dispatchEvent(olay);
    }, 150);
  };
  im.src = `gorsel/${k}.webp`;
}

function gorselYukle() {
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) { if (window.yuklemePerdesi && window.yuklemePerdesi.ilerle) window.yuklemePerdesi.ilerle(0, 0); return; } // GZD1: liste inmediyse perde 45 sn beklemesin
  if (window.GORSEL_HEPSI) _gorselHepsi = true;
  _acilisKalan = new Set(); // YKP1
  for (const k of Object.keys(GORSEL_LISTESI)) {
    if (k.startsWith("giris-poster")) continue; // GOR3B: eski 2B karakterli giriş posteri hiç yüklenmez
    if (!_gorselHepsi && _ulkeKoduBul(k)) continue; // ülkeye özel: ülke belli olunca (gorselUlkeHazirla)
    if (!_gorselHepsi && k.startsWith("hayvan-")) continue; // HAY1: gezen hayvan resimleri açılışta yüklenmez (hayvanResimleriIste); GORSEL_HEPSI hepsini yükler
    if (!_gorselHepsi && /^mag-[a-z]+-(sarnic|yeralti)(-|$)/.test(k)) continue; // SRN1: sarnıç/yeraltı şehri resimleri ağız kurulunca istenir (magaraYapiYukle)
    if (!GORSEL[k]) _acilisKalan.add(k); // YKP1
    _gorselBaslat(k, "");
  }
  _acilisToplam = _acilisKalan.size + _acilisBiten; // YKP1
  if (window.yuklemePerdesi) window.yuklemePerdesi.ilerle(_acilisBiten, _acilisToplam);
}

// Bir ülkenin bütün ülke resimlerini yükler (yüklüyse ya da yükleniyorsa yalnız "en son kullanılan" yapar). Listede yoksa false.
function gorselUlkeHazirla(kod) {
  const ks = _ulkeDizinKur()[kod];
  if (!ks) return false;
  const i = _ulkeYuklu.indexOf(kod);
  if (i >= 0) {
    if (i !== _ulkeYuklu.length - 1) { _ulkeYuklu.splice(i, 1); _ulkeYuklu.push(kod); }
    for (const k of ks) if (!GORSEL[k]) _gorselBaslat(k, kod); // ESK1: yüklenemeyen (ya da bırakılırken düşen) resimler yeniden istenir
    return true;
  }
  _ulkeYuklu.push(kod);
  while (!_gorselHepsi && _ulkeYuklu.length > _ULKE_EN_COK) gorselUlkeBirak(_ulkeYuklu[0]);
  for (const k of ks) _gorselBaslat(k, kod);
  return true;
}
// Ülkenin resimlerini bellekten bırakır (renklendirilmiş kopyalar dahil; küçük kopyalar resme bağlı WeakMap'te: resimle düşer)
function gorselUlkeBirak(kod) {
  const i = _ulkeYuklu.indexOf(kod);
  if (i >= 0) _ulkeYuklu.splice(i, 1);
  for (const k of (_ulkeDizinKur()[kod] || [])) {
    delete GORSEL[k]; _gorselBekleyen.delete(k);
    for (const a of Object.keys(_gorselRenk)) if (a.startsWith(k + "|")) delete _gorselRenk[a];
  }
}
// HAY1: gezen hayvanların resimleri (hayvan-<tür>-<parça>) açılışta YÜKLENMEZ; bölüm kurulurken o ülkenin 1-2 türü istenir.
// Yüklenince "gorsel-yuklendi" olayı atılmaz (zemin önbelleği boşuna silinmesin): hayvanlar.js resmi kendi yoklar. Resim yoksa
// (liste yok, dosya yok, henüz gelmedi) hayvan çizilmez: kod çizimi yedeği yoktur.
function hayvanResimleriIste(turler) {
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI || !Array.isArray(turler)) return 0;
  let n = 0;
  for (const tur of turler) {
    const onek = `hayvan-${tur}-`;
    for (const k of Object.keys(GORSEL_LISTESI)) if (k.startsWith(onek)) { _gorselBaslat(k, ""); n++; }
  }
  return n;
}
// Artık gerekmeyen türlerin resimlerini bellekten bırakır
function hayvanResimleriBirak(turler) {
  for (const tur of turler || []) {
    const onek = `hayvan-${tur}-`;
    for (const k of Object.keys(GORSEL)) if (k.startsWith(onek)) delete GORSEL[k];
  }
}
window.hayvanResimleriIste = hayvanResimleriIste; window.hayvanResimleriBirak = hayvanResimleriBirak;

function gorselHepsiniYukle() {
  _gorselHepsi = true;
  for (const kod of Object.keys(_ulkeDizinKur())) gorselUlkeHazirla(kod);
}
// BYK1: ülkenin henüz inmemiş (yüklemesi süren) resim sayısı; yüklenemeyip bırakılanlar beklenmez
function gorselUlkeKalan(kod) {
  const ks = _ulkeDizinKur()[kod] || [];
  let kalan = 0;
  for (const k of ks) if (!GORSEL[k] && _gorselBekleyen.has(k)) kalan++;
  return { kalan, toplam: ks.length };
}
window.gorselUlkeKalan = gorselUlkeKalan;
window.gorselUlkeHazirla = gorselUlkeHazirla; window.gorselUlkeBirak = gorselUlkeBirak; window.gorselHepsiniYukle = gorselHepsiniYukle;

// TAK4: gorselSessiz > 0 iken eksik ülke resmi istenmez (Dünya Turu küçük resimleri 51 ülkeyi sırayla yükletip önbellekten atıyordu)
let gorselSessiz = 0;
function gorsel(k) {
  const im = GORSEL[k];
  if (im) return im.complete && im.naturalWidth > 0 ? im : null;
  const kod = _tembelKod.get(k) ?? _ulkeKoduBul(k);
  if (kod && !_gorselHepsi && !gorselSessiz) gorselUlkeHazirla(kod);
  return null;
}

// Resmi (x, y, w, h) kutusuna oranını bozmadan sığdırır; kutunun alt-ortasına (alt) ya da ortasına hizalar
function resmiKutuyaCiz(ctx, kaynak, x, y, w, h, alt = false) {
  const kw = kaynak.naturalWidth || kaynak.width, kh = kaynak.naturalHeight || kaynak.height;
  const o = Math.min(w / kw, h / kh);
  const dw = kw * o, dh = kh * o;
  ctx.drawImage(kaynak, x + (w - dw) / 2, alt ? y + h - dh : y + (h - dh) / 2, dw, dh);
}

// Büyük kaynağı küçük boyuta çizmek her karede pahalıdır (yeniden örnekleme: 1:1 blit'e göre ~15 kat). Hedef cihaz
// boyutunda (dw*olcek, piksele yuvarlı) önceden küçültülmüş kopya yapılır ve 1:1 çizilir; kopyanın görünür (alfa > 1)
// sınır kutusu da hesaplanır, boş kenar boyanmaz. Resim başına en çok 6 boyut (WeakMap: resim değişirse kopya da düşer).
// Okunamayan (kirli) tuvalde sınır kutusu tüm kopyadır.
const _kucukOnb = new WeakMap();
function gorselKucuk(im, dw, dh, olcek) {
  const tw = Math.max(1, Math.round(dw * olcek)), th = Math.max(1, Math.round(dh * olcek));
  if (tw > 1024 || th > 1024) return null;
  let m = _kucukOnb.get(im);
  if (!m) _kucukOnb.set(im, (m = new Map()));
  const an = tw * 8192 + th;
  let e = m.get(an);
  if (!e) {
    if (m.size >= 6) m.delete(m.keys().next().value); // DNT-D-16: tümünü silmek yerine en eski boyut düşer (7. boyutta önbellek boşalmaz)
    const c = document.createElement("canvas"); c.width = tw; c.height = th;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.imageSmoothingQuality = "high";
    x.drawImage(im, 0, 0, tw, th);
    let x0 = 0, y0 = 0, x1 = tw, y1 = th;
    try {
      const d = x.getImageData(0, 0, tw, th).data;
      let a0 = tw, b0 = th, a1 = -1, b1 = -1;
      for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) if (d[(j * tw + i) * 4 + 3] > 1) { if (i < a0) a0 = i; if (i > a1) a1 = i; if (j < b0) b0 = j; if (j > b1) b1 = j; }
      if (a1 >= 0) { x0 = a0; y0 = b0; x1 = a1 + 1; y1 = b1 + 1; } else { x0 = y0 = x1 = y1 = 0; }
    } catch (_) { /* kutu = tüm kopya */ }
    e = { c, tw, th, x0, y0, x1, y1 };
    m.set(an, e);
  }
  return e;
}
// resmiKutuyaCiz ile aynı yerleşim (boyut en çok yarım cihaz pikseli oynar); kopya 1:1, yalnız görünür kutusu çizilir
function resmiKutuyaCizKucuk(ctx, kaynak, x, y, w, h, olcek, alt = false) {
  const kw = kaynak.naturalWidth || kaynak.width, kh = kaynak.naturalHeight || kaynak.height;
  const o = Math.min(w / kw, h / kh);
  const dw = kw * o, dh = kh * o;
  const e = gorselKucuk(kaynak, dw, dh, olcek);
  const dx = x + (w - dw) / 2, dy = alt ? y + h - dh : y + (h - dh) / 2;
  if (!e) return ctx.drawImage(kaynak, dx, dy, dw, dh);
  const bw = e.x1 - e.x0, bh = e.y1 - e.y0;
  if (bw <= 0 || bh <= 0) return;
  const kx = 1 / olcek, ky = 1 / olcek; // tam 1:1 (yeniden örnekleme yok)
  ctx.drawImage(e.c, e.x0, e.y0, bw, bh, dx + (dw - e.tw * kx) / 2 + e.x0 * kx, dy + (dh - e.th * ky) / 2 + e.y0 * ky, bw * kx, bh * ky);
}

function gorselKutuya(ctx, k, x, y, w, h, alt = false) {
  const im = gorsel(k);
  if (!im) return false;
  resmiKutuyaCiz(ctx, im, x, y, w, h, alt);
  return true;
}

// Renklendirilmiş kopya. kip "renk": resmin aydınlığı kalır, rengi değişir (hayaletin can kademesi, donma);
// kip "doldur": tek renkli siluet (vurulma parlaması, şimşekte bulut).
function gorselRenkli(k, renk, kip = "renk") {
  const im = gorsel(k);
  if (!im) return null;
  const anahtar = `${k}|${renk}|${kip}`;
  if (_gorselRenk[anahtar]) return _gorselRenk[anahtar];
  const c = document.createElement("canvas");
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0);
  if (kip === "yari") { // KAR1: ülke hayaletinde can kademesi tonu yarı güçte (aksesuarın renkleri kalır): boyalı kopya %38 üstüne
    const t = document.createElement("canvas");
    t.width = c.width; t.height = c.height;
    const y = t.getContext("2d");
    y.drawImage(im, 0, 0);
    y.globalCompositeOperation = "color"; y.fillStyle = renk; y.fillRect(0, 0, c.width, c.height);
    y.globalCompositeOperation = "destination-in"; y.drawImage(im, 0, 0);
    x.globalAlpha = 0.38; x.drawImage(t, 0, 0); x.globalAlpha = 1;
    _gorselRenk[anahtar] = c;
    return c;
  }
  x.globalCompositeOperation = kip === "doldur" ? "source-atop" : "color";
  x.fillStyle = renk;
  x.fillRect(0, 0, c.width, c.height);
  if (kip !== "doldur") {
    // "color" karışımı aydınlığı korur; mor gövdenin koyuluğu sarıyı ve beyazı soldurmasın diye renge doğru açılır
    x.globalCompositeOperation = "screen";
    x.globalAlpha = 0.32;
    x.fillRect(0, 0, c.width, c.height);
    x.globalAlpha = 1;
  }
  x.globalCompositeOperation = "destination-in"; // saydam yerler saydam kalsın
  x.drawImage(im, 0, 0);
  _gorselRenk[anahtar] = c;
  return c;
}

// ---- Tema dokuları (T1–T6): zemin ve su ----
// n: 1-6 (LEVEL_THEMES sırası), tur: "zemin" | "su". Döşeme oyunda TEMA_DOKU_BIRIM birim. Yoksa null (kod çizimi).
const TEMA_DOKU_BIRIM = 256;
// Tek parça büyük zemin dokusu (Z08-Z23, en az 700 px): 768 birimde döşenir, aynı desen ekranda tekrar tekrar görünmez
// (kullanıcı: "zemin görselleri çok fazla kendini tekrar ediyor"). Eski 512 px dokular 256 birimde kalır.
const TEMA_ZEMIN_BUYUK_BIRIM = 768;
const zeminBirimi = (im, kucuk) => ((im && (im.naturalWidth || im.width)) >= 700 ? TEMA_ZEMIN_BUYUK_BIRIM : kucuk);
// TBL1 (8 Aralık 2026): desen kaynağı. Chrome'da resim öğesinden (IMG) ya da ImageBitmap'ten kurulan "repeat" deseni
// hızlandırılmış 2D tuvalde HER dolguda çok pahalıdır (klasik bölümde nehir geçidi ekrandayken masaüstünde kare 35 ms, zayıf
// tablette 9 kare/sn; aynı desen tuval kaynağından kurulunca 1,5 ms). Kaynak bir kez aynı boyda tuvale kopyalanır; görüntü aynıdır.
const _desenKaynak = new WeakMap();
function desenKaynagi(im) {
  if (!im || typeof HTMLCanvasElement === "undefined" || im instanceof HTMLCanvasElement) return im;
  let c = _desenKaynak.get(im);
  if (c) return c;
  try {
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    if (!(w > 0 && h > 0)) return im;
    c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(im, 0, 0, w, h);
    if (im._karo) c._karo = im._karo;
    if (typeof im.src === "string") c.src = im.src; // kaynak izlenebilsin (sınamalar ve hata ayıklama): kopya özgün resmin adresini taşır
  } catch (_) { return im; }
  _desenKaynak.set(im, c);
  return c;
}
window.desenKaynagi = desenKaynagi;
const _temaDesen = {};
// Su: engelin önbellek tuvaline bir kez çizilir (engeller.js suTabani); desen yerel birimde, ölçeği tuval verir
function temaDeseni(n, tur) {
  const k = `tema${n}-${tur}`;
  if (_temaDesen[k]) return _temaDesen[k];
  // Tema 5'in su resmi (tema5-su) kesilmiyor: kaplıca dokusu aynı döşemeyle kullanılır
  const im = gorsel(k) || (n === 5 && tur === "su" ? gorsel("doku-kaplica") : null);
  if (!im) return null;
  const desen = document.createElement("canvas").getContext("2d").createPattern(im, "repeat");
  if (desen && desen.setTransform && typeof DOMMatrix === "function") {
    const o = (tur === "zemin" ? zeminBirimi(im, TEMA_DOKU_BIRIM) : TEMA_DOKU_BIRIM) / im.naturalWidth;
    desen.setTransform(new DOMMatrix([o, 0, 0, o, 0, 0]));
  }
  return (_temaDesen[k] = desen);
}
window.temaDeseni = temaDeseni;
// Dünya Turu gölleri: tema sayı olmadığı için tema<n>-su yok; ChatGPT'nin dikişsiz su dokusu (dere-su) aynı döşemeyle
// kullanılır (engeller.js suTabani). Yoksa null: eski renk geçişi.
let _dereSuDesen = null, _dereSuResim = null;
function dereSuDeseni() {
  const im = gorsel("dere-su");
  if (!im) return null;
  if (_dereSuDesen && _dereSuResim === im) return _dereSuDesen;
  const desen = document.createElement("canvas").getContext("2d").createPattern(im, "repeat");
  if (desen && desen.setTransform && typeof DOMMatrix === "function") {
    const o = TEMA_DOKU_BIRIM / im.naturalWidth;
    desen.setTransform(new DOMMatrix([o, 0, 0, o, 0, 0]));
  }
  _dereSuResim = im;
  return (_dereSuDesen = desen);
}
window.dereSuDeseni = dereSuDeseni;
window.zeminBirimi = zeminBirimi;

// Zemin: her karede bütün ekrana döşenir. Dünya Turu zemini gibi (dunya-turu.js turZeminCiz) desen ekranın piksel
// ölçeğinde bir kez hazırlanır ve piksele hizalı döşenir; her karede yeniden ölçekleme olmaz (kare hızı). Karartma
// (karakterler öne çıksın) dokuya gömülür. Çizdiyse true.
let _zeminDesen = null;
function temaZeminiCiz(ctx, n, x, y, w, h) {
  const im = gorsel(`tema${n}-zemin`);
  if (!im) return false;
  const donusum = typeof DOMMatrix === "function" && typeof CanvasPattern !== "undefined" && !!CanvasPattern.prototype.setTransform
    && typeof ctx.getTransform === "function";
  const m = donusum ? ctx.getTransform() : null;
  const hizali = !!m && m.b === 0 && m.c === 0 && m.a === m.d && m.a > 0;
  const s = hizali ? m.a : 1, anahtar = `${n}|${s}|${hizali}`;
  if (!_zeminDesen || _zeminDesen.anahtar !== anahtar) {
    _zeminDesen = { anahtar, desen: null, k: 1 };
    try {
      const birim = zeminBirimi(im, TEMA_DOKU_BIRIM);
      const px = Math.max(1, Math.round(birim * s)), c = document.createElement("canvas");
      c.width = px; c.height = px;
      const cx = c.getContext("2d");
      cx.drawImage(im, 0, 0, px, px);
      cx.fillStyle = "rgba(0, 0, 0, 0.24)"; cx.fillRect(0, 0, px, px);
      _zeminDesen.k = px / birim;
      _zeminDesen.desen = ctx.createPattern(c, "repeat");
    } catch (_) { _zeminDesen.desen = null; }
  }
  const desen = _zeminDesen.desen;
  if (!desen) return false;
  if (donusum) {
    const k = _zeminDesen.k;
    desen.setTransform(new DOMMatrix(hizali
      ? [1 / m.a, 0, 0, 1 / m.d, (Math.round(m.e) - m.e) / m.a, (Math.round(m.f) - m.f) / m.d] // AKC1: ölçek tam 1/m.a: karo aygıt pikseline bire bir oturur (1/k'de binde bir kayıklık dolguyu süzgeçli yavaş yola düşürüyordu)
      : [1 / k, 0, 0, 1 / k, 0, 0]));
  }
  ctx.fillStyle = desen;
  ctx.fillRect(x, y, w, h);
  return true;
}

// ---- Hayaletler ----
// Kutu (s birimi; x, y, w, h): bugünkü kod çiziminin kapladığı alan. Boss kutusu tacı ve haleyi de içerir.
const HAYALET_KUTU = { normal: [-20, -25, 40, 49], boss: [-23, -41, 46, 64], ulke: [-31, -45, 62, 70], karakter: [-23, -30, 46, 56] }; // ulke: kıyafetli boss geniş

function hayaletResmiAnahtari(g) {
  if (g.elit && typeof elitResimAnahtari === "function") { const ek = elitResimAnahtari(g); if (ek && gorsel(ek)) return ek; } // BEC1: elit
  if (g.isBoss) return "hayalet-boss";
  const mini = g.fromBoss || (g.size || 40) < 30;
  // KAR1: Dünya Turu'nda ülkenin kendi hayaleti (gövde tonu ve aksesuar); resim yoksa ya da klasik oyunda genel resim
  const tur = g.isShooter ? "atici" : mini ? "mini" : "normal";
  const uk = typeof ulkeKarakterAnahtari === "function" ? ulkeKarakterAnahtari(tur) : null;
  const sekil = mini ? 0 : hayaletSekli(g);
  if (sekil) { // SEK1: güçlenmiş şekil (zırh 2-3 → s1, 4 → s2); resim yok ya da yüklenmediyse bir alt şekle, sonra mevcut resme düşer
    const ulkeBeklenir = !uk && typeof game === "object" && game && game.dunyaTuru && typeof olumUlkeKodu === "function" && olumUlkeKodu()
      && typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[`hayalet-${tur}-${olumUlkeKodu().toLowerCase()}`]; // ülke resmi henüz gelmedi: mor genel şekil görünmesin
    if (!ulkeBeklenir) for (let s = sekil; s >= 1; s--) {
      const ak = `${uk || `hayalet-${tur}`}-s${s}`;
      if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[ak] && gorsel(ak)) return ak;
    }
  }
  if (uk) return uk;
  if (g.isShooter) return "hayalet-atici";
  return mini ? "hayalet-mini" : "hayalet-normal";
}
// SEK1: sıradan hayaletin şekil kademesi (0 = mevcut resim, 1 = sivri, 2 = pençeli); yalnız zırh kademesinden türer (ağ paketine alan girmez)
function hayaletSekli(g) {
  const k = zirhKademesi(g);
  return k >= 4 ? 2 : k >= 2 ? 1 : 0;
}

// drawGhost çağırır (gövde, yüz ve atış parıltısı yerine). Çizdiyse true. ulkeKod: Dünya Turu bossu (ülke kıyafetli);
// o ülkenin boss resmi (U paftaları, boss-<KOD>) yoksa false döner ve kıyafet kodla çizilir.
function hayaletResmiCiz(ctx, g, s, renk, donmus, an, ulkeKod = null) {
  if (g.isBoss && typeof boss3dCiz === "function" && boss3dCiz(ctx, g, s, donmus, an, ulkeKod)) return true; // B3D1: 3B boss sayfası (boss-3d.js); yoksa 2B
  const taban = ulkeKod ? `boss-${ulkeKod}` : hayaletResmiAnahtari(g); // taban: şekil seçilmiş mevcut resim; YUZ1 ifade karesi (-kirp / -aci) onun yerine geçer
  if (!gorsel(taban)) return false;
  // YUZ1: şekil 0 hayalette göz kırpma ya da acı karesi (an.yuz, hayalet-yuz.js); resim listede yoksa / yüklenmediyse taban resim
  let ky = null;
  if (an && an.yuz && !ulkeKod && !g.isBoss && /^hayalet-(?:normal|mini|atici)(?:-[a-z]{2})?$/.test(taban)) {
    const a = taban + (an.yuz === "aci" ? "-aci" : an.yuz === "gul" ? "-gul" : an.yuz === "dil" ? "-dil" : "-kirp"); // GUL1: -gul / -dil sevimli kareler
    if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[a] && gorsel(a)) ky = a;
  }
  const k = ky && taban !== "hayalet-normal" && taban !== "hayalet-atici" ? ky : taban; // klasik normal ve atıcı kare animasyonundadır: ifade aşağıda gövde kutusuna oturtulur
  const ukHay = !ulkeKod && !g.isBoss && /^hayalet-[a-z]+-[a-z]{2}(?:-(?:s[12]|kirp|aci|gul|dil))?$/.test(k); // KAR1: ülke hayaleti (aksesuarlı, biraz geniş kutu; tek resim, süzülme kodla)
  const [x, y, w, h] = HAYALET_KUTU[ulkeKod ? "ulke" : ukHay ? "karakter" : g.isBoss ? "boss" : "normal"];
  const now = performance.now();
  // Kare kare animasyon (N01, N03, N04): hazırsa durağan resmin yerine; anahtar ve kare
  let ad = null, kare = 0, snK = now / 1000; // snK: K sınıfı karelerde (ANIM_KOD) örneğin kendi zamanı
  if (!ulkeKod) {
    if (taban === "hayalet-normal") { ad = "hayalet-suzul"; snK += g.__faz || 0; kare = animDongu(ad, snK, 7); }
    else if (taban === "hayalet-atici") {
      ad = "atici-saldiri";
      const sarj = (an && an.sarj) || 0;
      const atisSonrasi = g.fireRate && typeof g.nextShot === "number" ? now - (g.nextShot - g.fireRate) : 1e9;
      const n = animHazir(ad);
      kare = !n ? 0 : sarj > 0 ? 2 + Math.min(3, Math.floor(sarj * 4)) : atisSonrasi >= 0 && atisSonrasi < 320 ? 6 : 1;
    } else if (k === "hayalet-boss") {
      const sarj = (an && an.sarj) || 0;
      if (sarj > 0 && animHazir("boss-kukre")) { ad = "boss-kukre"; kare = animBirKez(ad, sarj); }
      else { ad = "boss-bekle"; kare = animDongu(ad, snK, 4); }
    }
  }
  // BYZ1: boss ifade karesi (boss-yuz.js; kovala / bekle / kirp / aci / ofke) varsa taban resmin ve klasik bekle animasyonunun yerine geçer (kükreme karesi kalır)
  const by = g.isBoss && an && an.byuz && typeof bossYuzResim === "function" ? bossYuzResim(an.byuz, taban) : null;
  if (by && ad === "boss-bekle") { ad = null; kare = 0; }
  const renkli = (anahtar) => donmus ? gorselRenkli(anahtar, "#bae6fd")
    : ((taban === "hayalet-normal" || /^hayalet-normal-s[12]$/.test(k) || k === "hayalet-normal-kirp" || k === "hayalet-normal-aci" || k === "hayalet-normal-gul" || k === "hayalet-normal-dil") && renk !== "#a78bfa") ? gorselRenkli(anahtar, renk)
    : (ukHay && k.startsWith("hayalet-normal-") && renk !== "#a78bfa") ? gorselRenkli(anahtar, renk, "yari") : gorsel(anahtar); // can kademesi rengi (ülke hayaletinde yarı: aksesuar renkleri bozulmasın)
  if (by && !kare) { // BYZ1: yüz karesi, önceki kare altta kalıp 0,11 sn'de solar (ani kare atlaması yok)
    if (by.onceki) resmiKutuyaCiz(ctx, renkli(by.onceki), x * s, y * s, w * s, h * s, true);
    if (by.k < 1) { ctx.save(); ctx.globalAlpha *= by.k; resmiKutuyaCiz(ctx, renkli(by.a), x * s, y * s, w * s, h * s, true); ctx.restore(); }
    else resmiKutuyaCiz(ctx, renkli(by.a), x * s, y * s, w * s, h * s, true);
    if (an && an.beyaz > 0) {
      ctx.save();
      ctx.globalAlpha *= an.beyaz * 0.75;
      resmiKutuyaCiz(ctx, gorselRenkli(by.a, "#ffffff", "doldur"), x * s, y * s, w * s, h * s, true);
      ctx.restore();
    }
    if (typeof hayaletSarjCiz === "function") hayaletSarjCiz(ctx, s, an.sarj, true);
    return true;
  }
  if (kare && ky && (ad === "hayalet-suzul" || kare === 1)) { // YUZ1: kare animasyonlu klasik hayalette ifade karesi, 1. karenin gövde kutusuna (aynı yer ve boy) oturur
    const [gx, gy, gw, gh] = (typeof ANIM_GOVDE === "object" && ANIM_GOVDE && ANIM_GOVDE[ad]) || [0, 0, 1, 1];
    const fk = (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[`an-${ad}-1`]) || [1, 1];
    const bw = gw * fk[0], bh = gh * fk[1], o = Math.min(w * s / bw, h * s / bh);
    const bx = x * s + (w * s - bw * o) / 2, by = y * s + h * s - bh * o;
    resmiKutuyaCiz(ctx, renkli(ky), bx, by, bw * o, bh * o, true);
    if (an && an.beyaz > 0) {
      ctx.save();
      ctx.globalAlpha *= an.beyaz * 0.75;
      resmiKutuyaCiz(ctx, gorselRenkli(ky, "#ffffff", "doldur"), bx, by, bw * o, bh * o, true);
      ctx.restore();
    }
    if (!ulkeKod && !g.isBoss) zirhCiz(ctx, g, bx, by, bw * o, bh * o, an, null);
    if (an && ad === "hayalet-suzul" && typeof hayaletSarjCiz === "function") hayaletSarjCiz(ctx, s, an.sarj, g.isBoss);
    return true;
  }
  if (kare) {
    // YUZ1: yeni göz kırpma sistemi varken eski kare 4 kırpması (K sınıfı) çizilmez (ikisi üst üste kırpmasın)
    const ka = `an-${ad}-${(an && an.yuzVar && ad === "hayalet-suzul" ? animKodKare(ad) : animKodKareAt(ad, snK)) || kare}`; // K sınıfında çizilecek kare: tablodaki kare ya da göz kırpma karesi
    animGovdeCiz(ctx, ad, kare, x * s, y * s, w * s, h * s, true, renkli(ka));
    if (an && an.beyaz > 0) {
      ctx.save();
      ctx.globalAlpha *= an.beyaz * 0.75;
      animKodFaz(ad, snK); // parlama kopyası gövdeyle aynı dönüşümü alsın
      animGovdeCiz(ctx, ad, kare, x * s, y * s, w * s, h * s, true, gorselRenkli(ka, "#ffffff", "doldur"));
      ctx.restore();
    }
    if (!ulkeKod && !g.isBoss) zirhCiz(ctx, g, x * s, y * s, w * s, h * s, an, ad); // ZIR1: gövdeyle aynı kod dönüşümünde
    // Atıcı ve boss karelerinde küre ve kükreme var: kodun atış parıltısı çizilmez
    if (an && ad === "hayalet-suzul" && typeof hayaletSarjCiz === "function") hayaletSarjCiz(ctx, s, an.sarj, g.isBoss);
    return true;
  }
  const ks = ky || k; // YUZ1: kare animasyonu olmayan resimde (ya da yüklenmemişse) ifade karesi doğrudan
  resmiKutuyaCiz(ctx, renkli(ks), x * s, y * s, w * s, h * s, true);
  if (an && an.beyaz > 0) {
    ctx.save();
    ctx.globalAlpha *= an.beyaz * 0.75;
    resmiKutuyaCiz(ctx, gorselRenkli(ks, "#ffffff", "doldur"), x * s, y * s, w * s, h * s, true);
    ctx.restore();
  }
  if (!ulkeKod && !g.isBoss) { // ZIR1; SEK1: resim kutuya oranı bozulmadan sığar (geniş resim kutuyu doldurmaz): zırh resmin gerçek kutusuna (alt-orta hizalı) göre oturur
    const im0 = gorsel(ks), kw = im0 ? (im0.naturalWidth || im0.width) : 0, kh = im0 ? (im0.naturalHeight || im0.height) : 0;
    const o = kw && kh ? Math.min(w / kw, h / kh) : 1, dw = kw && kh ? kw * o : w, dh = kw && kh ? kh * o : h;
    zirhCiz(ctx, g, (x + (w - dw) / 2) * s, (y + h - dh) * s, dw * s, dh * s, an, null);
  }
  if (an && typeof hayaletSarjCiz === "function") hayaletSarjCiz(ctx, s, an.sarj, g.isBoss);
  return true;
}

// ZIR1: zırh emareleri. Sıradan hayaletler (normal ve atıcı) kademeyle büyümez; dayanıklılık görünür zırhla anlatılır.
// Kademe (0-4) yalnız maxHp'den türer (istemci de aynı kademeyi bulur; ağ paketine alan girmez):
//   maxHp 1 → 0, 2-3 → 1, 4-5 → 2, 6-7 → 3, 8+ → 4 (klasik oyunda tier = 1 + ⌊bölüm/3⌋; Dünya Turu'nda bölge canı da eklenir).
// Parçalar (ChatGPT ZR01; gorsel/CHATGPT-ISTEMI-ZIRH.md) hayaletin gövde kutusuna göreli yere ve gövdeyle birlikte çizilir;
// kutu: [merkez x, merkez y, genişlik] oranları. Başın üstü boş: orada Dünya Turu ülke aksesuarları durur.
const ZIRH_ESIK = [2, 4, 6, 8];
const ZIRH_YER = {
  "zirh-alin": [0.5, 0.2, 0.56], "zirh-omuz-sol": [0.06, 0.52, 0.32], "zirh-omuz-sag": [0.94, 0.52, 0.32],
  "zirh-gogus": [0.5, 0.74, 0.5], "zirh-gogus-kemer": [0.5, 0.74, 0.56],
};
const ZIRH_ALIN_SEKIL = -0.035; // SEK1: şekil 1-2'de alın plakası kutu yüksekliğinin bu oranı kadar yukarıya (kaşlara binmesin)
const ZIRH_COK_HAYALET = 40; // bu kadar hayalet varken (ya da az hareket kipinde) parçalar tek bindirmeye iner
function zirhKademesi(g) {
  if (!g) return 0;
  if (g.type === "ghostFade") return g.zirh | 0; // solan iz: kademeyi ölürken killGhost yazar
  if (g.isBoss || g.elit || g.fromBoss || g.totem) return 0;
  const sz = g.size || 40;
  if (sz < 36 || sz > 48) return 0; // mini (26-30) ve elit (52) hariç; eski istemcilerin 40-60 arası boyları da kapsanır
  const m = g.maxHp || 0;
  let k = 0;
  for (let i = 0; i < ZIRH_ESIK.length; i++) if (m >= ZIRH_ESIK[i]) k = i + 1;
  return k;
}
// Kademeye göre çizilecek parçalar (anahtar listesi); az = tek bindirme
function zirhParcalari(k, az) {
  if (k <= 0) return [];
  if (az) return [k >= 4 ? "zirh-gogus-kemer" : k === 3 ? "zirh-gogus" : "zirh-alin"];
  const l = ["zirh-alin"];
  if (k >= 2) l.push("zirh-omuz-sol", "zirh-omuz-sag");
  if (k >= 3) l.push(k >= 4 ? "zirh-gogus-kemer" : "zirh-gogus");
  return l; // en çok 4 çizim
}
function zirhCiz(ctx, g, x, y, w, h, an, kodAd) {
  const k = zirhKademesi(g);
  if (!k) return 0;
  const sekil = hayaletSekli(g);
  const az = (typeof aeAzHareket === "function" && aeAzHareket()) || (typeof game === "object" && game && Array.isArray(game.ghosts) && game.ghosts.length >= ZIRH_COK_HAYALET);
  const liste = typeof zirhGorunenParcalar === "function" ? zirhGorunenParcalar(g, k, az) : zirhParcalari(k, az); // ZIR2: canla düşen parçalar (zirh-efekt.js)
  const parlak = an && an.beyaz > 0.02 ? an.beyaz : 0;
  let n = 0;
  ctx.save();
  // Gövde kare animasyonunda kod dönüşümü alır (ez-uzat, süzülme; pivot gövde kutusunun alt-ortası): parçalar da onu alır
  const K = kodAd ? animKodVar(kodAd) : null;
  if (K && K.tip !== "sabit" && !_kodAz()) {
    ctx.translate(_kd.dx, _kd.dy);
    if (_kd.sx !== 1 || _kd.sy !== 1) { ctx.translate(0, y + h); ctx.scale(_kd.sx, _kd.sy); ctx.translate(0, -(y + h)); }
  }
  for (const a of liste) {
    const im = gorsel(a);
    if (!im) continue; // resim yoksa yalnız o parça atlanır
    const [cx, cy, gw] = ZIRH_YER[a];
    const pw = gw * w, ph = pw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width);
    const px = x + cx * w - pw / 2, py = y + (cy + (sekil && a === "zirh-alin" ? ZIRH_ALIN_SEKIL : 0)) * h - ph / 2; // SEK1: şekilli hayaletin kaşları ve boynuzları var: alın biraz yukarıda durur
    ctx.drawImage(im, px, py, pw, ph); n++;
    const pk = typeof zirhParlak === "function" ? zirhParlak(g, a, parlak) : parlak; // ZIR2: vurulan parça daha parlak
    if (pk) { // vurulma parlaması: aynı parça toplamsal bindirilir (ek tuval yok)
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha *= Math.min(1, pk * 0.6);
      ctx.drawImage(im, px, py, pw, ph);
      ctx.restore();
    }
  }
  ctx.restore();
  return n;
}

// Ölen hayaletin "puf" animasyonu (N02; boss için N05). drawGhostFades çağırır; çizdiyse true (kod puf'u çizilmez).
// Dünya Turu bossu (kıyafetli) kod animasyonuyla.
function olumAnimCiz(ctx, e, k) {
  const boss = !!e.isBoss;
  if (boss && typeof boss3dYenilgiCiz === "function" && boss3dYenilgiCiz(ctx, e, k)) return true; // BTR1: 3B boss yenilgisi
  if (boss && typeof game !== "undefined" && game.dunyaTuru) return false;
  const ad = boss ? "boss-yenilgi" : "hayalet-puf";
  const kare = animBirKez(ad, k);
  if (!kare) return false;
  const s = (e.size || 40) / 40;
  const [x, y, w, h] = HAYALET_KUTU[boss ? "boss" : "normal"];
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.don) ctx.rotate(e.don);
  if (k > 0.8) ctx.globalAlpha *= (1 - k) / 0.2;
  const ton = !boss && typeof olumTonu === "function" ? olumTonu(e) : null; // KAR1: puf karesi hayaletin kendi tonunda
  const boyali = ton && typeof olumBoyaliKare === "function" ? olumBoyaliKare(`an-${ad}-${kare}`, ton, 56) : null;
  animGovdeCiz(ctx, ad, kare, x * s, y * s, w * s, h * s, true, boyali);
  ctx.restore();
  return true;
}

// ---- Eşya simgeleri (silah çubuğu, dükkân) ----
// Resim listede varsa <img>, yoksa emoji. HTML olarak döner (alt metin: eşyanın adı).
function esyaSimgesiHTML(key, emoji, ad = "") {
  const k = `esya-${key}`;
  if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[k]) {
    const guvenliAd = String(ad).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    return `<img class="esya-resim" src="gorsel/${k}.webp" alt="${guvenliAd}" draggable="false">`;
  }
  return emoji;
}

// Eşya simgesinin genel hâli (3.20.0): "esya-" öneki olmadan her anahtar için. GORSEL_LISTESI[key] varsa
// <img class="ui-simge">, yoksa emoji (alt metin: ad, esyaSimgesiHTML gibi kaçışlı).
function uiSimgeHTML(key, emoji, ad = "") {
  if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[key]) {
    const guvenliAd = String(ad).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    return `<img class="ui-simge" src="gorsel/${key}.webp" alt="${guvenliAd}" draggable="false">`;
  }
  return emoji;
}

// ---- Canlı karakter önizlemesi (3.20.0) ----
// Bütün önizlemeler (açılış karşılıyıcısı, menü kareti...) TEK paylaşımlı requestAnimationFrame döngüsünde
// çizilir (~30 kare/sn üst sınır). Karakter drawCharacter ile çizilir (game.js'de; yalnız çizim anında çağrılır,
// yüklenirken asla). Dururken nefes kareleri oynar (walkPhase 0); opts.atis !== false ise her 2.6 sn'de bir kısa
// atış: geri tepme 1'den başlayıp 0.35 sn'de doğrusal sıfıra iner (3D atış kareleri 7-8 görünür).
// Gizli kap çizilmez (el.offsetParent null; ekran kapalı), DOM'dan çıkarılan önizlemenin kaydı silinir. Kayıt
// kalmayınca döngü durur, sonraki kayıtta yeniden başlar. Az hareket tercihi (prefers-reduced-motion) varsa döngü
// kurulmaz: önizleme bir kez atışsız çizilir ve yalnız "gorsel-yuklendi" olayında yeniden çizilir.
const _onizlemeler = [];
let _onizlemeRaf = 0;
let _onizlemeSonKare = 0;
const _onizlemeAzHareket = typeof window.matchMedia === "function"
  && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function canliOnizleme(el, charKey, costumeIdx, opts = {}) {
  if (!el) return null;
  let o = _onizlemeler.find((k) => k.el === el);
  let cv = el.querySelector("canvas.canli-onizleme");
  if (!cv) { // menü her açılışta yenilenir: aynı kaptaki tuvali yeniden kullan
    cv = document.createElement("canvas");
    cv.className = "canli-onizleme";
    el.appendChild(cv);
  }
  if (!o) {
    o = { el, cv, ctx: cv.getContext("2d") };
    _onizlemeler.push(o);
  }
  o.charKey = charKey;
  o.costumeIdx = costumeIdx;
  o.atis = opts.atis !== false;
  o.yalniz3d = !!opts.yalniz3d; // 3D hazır değilse çizilmez; kaptaki resim (kart resmi) görünür kalır
  o.aralikMs = Number(opts.aralikMs) || 0; // iki çizim arası en az süre (çok sayıda kart: daha seyrek)
  o.sonCizim = 0;
  o.olcek = Number(opts.olcek) || 1; // boy çarpanı (karakter kartı 1.2)
  o.ayak = Number(opts.ayak) || 0.62; // gövde merkezinin kutu yüksekliğine oranı
  // MEN4: ayak tabanını kutu yüksekliğinin verilen oranına oturtur (menü kaidesi); boyOran: boy / kutu yüksekliği
  o.ayakAlt = Number(opts.ayakAlt) || 0;
  o.boyOran = Number(opts.boyOran) || 0;
  o.silah = !!opts.silah; // VSL1: takılı envanter silahı elde görünsün (her çizimde okunur; silah değişince önizleme kendiliğinden yenilenir)
  o.gozHizasi = !!opts.gozHizasi; // YZD2: yüz görünsün diye açılış ekranı gibi göz hizasından (GIRIS_KAMERA) ve izleyiciye dönük çizilir
  o.poz = !!opts.poz; // POZ1: karakter kartı kendi duruş pozunu çizer
  o.dolDenet = !!opts.dolDenet; // GOR3B: 3B boş çizerse durağan Meshy karesi yedeği (menü kürsüsü)
  o.bos = false; o.sonDenet = 0;
  o.sonAtis = performance.now(); // ilk atış kayıttan 2.6 sn sonra
  if (_onizlemeAzHareket) canliOnizlemeCiz(o, o.sonAtis, true);
  else if (!_onizlemeRaf) _onizlemeRaf = requestAnimationFrame(canliOnizlemeDongu);
  return cv;
}

// Bir önizlemeyi çizer: tuval kabın CSS kutusu × devicePixelRatio (üst sınır 3; kutu gizliyken 0 olur, çizilmez).
// Karakter kutun ortasında, ayakları h*0.62 hizasında; boy min(w, h/1.15)*0.9 (şapka ve ayaklar sığar).
function canliOnizlemeCiz(o, an, hareketsiz = false) {
  if (!o.el.isConnected || !o.cv.isConnected || o.el.offsetParent === null) return;
  if (!hareketsiz) {
    if (o.aralikMs && an - o.sonCizim < o.aralikMs) return;
    // Kaydırılan listede ekran dışındaki önizleme çizilmez (12 kartlık karakter listesi)
    const r = o.el.getBoundingClientRect();
    if (r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) return;
  }
  o.sonCizim = an;
  if (o.yalniz3d) {
    const uc = !!(window.UcAvci && window.UcAvci.hazir);
    o.el.classList.toggle("uc3d", uc);
    if (!uc) { if (o.cv.width > 1) { o.cv.width = 1; o.cv.height = 1; } return; }
  }
  if (o.el.clientWidth < 4 || o.el.clientHeight < 4) return; // GOR3B: boyutu henüz olmayan kutuya çizilmez
  const dpr = Math.min(window.devicePixelRatio || 1, 3); // PZM2: 3x telefon ekranında bulanık görünmesin (eskiden 2)
  const w = Math.max(1, Math.round(o.el.clientWidth * dpr));
  const h = Math.max(1, Math.round(o.el.clientHeight * dpr));
  if (o.cv.width !== w || o.cv.height !== h) { o.cv.width = w; o.cv.height = h; }
  if (typeof drawCharacter !== "function") return; // game.js henüz yüklenmedi
  const silah = o.silah && typeof equippedGun === "function" ? equippedGun() : "";
  const pozlu = o.poz && !silah; // DTP1: envanter silahı takılıysa silahlı eski görünüm (pozlar imza silahına göre); pozluyken geri tepme yok
  let geriTepme = 0;
  if (o.atis && !hareketsiz && !pozlu) {
    if (an - o.sonAtis >= 2600) o.sonAtis = an; // yeni atış
    const gecen = an - o.sonAtis;
    if (gecen < 350) geriTepme = 1 - gecen / 350; // 1 → 0 doğrusal
  }
  o.ctx.clearRect(0, 0, w, h);
  const boy = o.boyOran ? Math.min(h * o.boyOran, w * 0.9) : Math.min(w, h / 1.15) * 0.9 * o.olcek;
  // ayakAlt verildiyse gövde merkezi, ayak çizgisi (game.js ayakY: 3D ve 2D için aynı ölçü) tam o hizaya gelecek biçimde kayar
  const y = o.ayakAlt ? h * o.ayakAlt - (typeof ayakY === "function" ? ayakY(o.charKey, o.costumeIdx, boy / 100) : boy * 0.45) : h * o.ayak;
  if (o.ayakAlt && typeof _onizlemeGolgesiz !== "undefined") _onizlemeGolgesiz = true; // gölge kaidenin üstünde, CSS'te
  if (o.gozHizasi && pozlu && typeof _onizlemeBakis !== "undefined") _onizlemeBakis = { derece: GIRIS_KAMERA, aci: GIRIS_ACI_ORTA };
  try { drawCharacter(o.ctx, o.charKey, o.costumeIdx, w / 2, y, boy, 0, 0, 0, geriTepme, silah, null, null, null, pozlu ? "poz" : null); } // POZ1: 15. argüman ozel3d (DTP1: silah takılıysa poz yok)
  finally { if (typeof _onizlemeBakis !== "undefined") _onizlemeBakis = null; if (o.ayakAlt && typeof _onizlemeGolgesiz !== "undefined") _onizlemeGolgesiz = false; }
  if (o.dolDenet) onizlemeDolDenet(o, an, w, h, y, boy);
}

// GOR3B: kürsü önizlemesi boş kalmasın. 3B çizim başarılı sayılıp tuvale hiçbir şey basmazsa (poz henüz pişmemiş, önbellek boş)
// tuval ~0,7 sn'de bir denetlenir (denetim karesinde yalnız 3B çizimi ölçülür); boşsa avcının durağan Meshy karesi aynı ayak noktasına basılır.
function onizlemeDolDenet(o, an, w, h, y, boy) {
  if (!o.sonDenet || an - o.sonDenet >= 700) {
    o.sonDenet = an;
    let n = 0;
    try {
      const d = o.ctx.getImageData(0, 0, w, h).data;
      for (let i = 3; i < d.length && n <= 64; i += 16) if (d[i] > 16) n++;
    } catch (_) { n = 65; }
    o.bos = n <= 64;
  }
  if (o.bos && typeof meshyKareCiz === "function") {
    o.ctx.save();
    o.ctx.translate(w / 2, y);
    meshyKareCiz(o.ctx, o.charKey, o.costumeIdx, boy / 100, false);
    o.ctx.restore();
  }
}

function canliOnizlemeDongu(an) {
  _onizlemeRaf = 0;
  // TAK1: oyun sürerken menü önizlemeleri görünmez; offsetParent denetimi her karede yerleşim (layout) hesaplatıyordu
  const oyunda = typeof game !== "undefined" && game && game.running && !game.paused;
  if (!oyunda && an - _onizlemeSonKare >= 1000 / 30 - 1) { // ~30 kare/sn üst sınır
    _onizlemeSonKare = an;
    for (let i = _onizlemeler.length - 1; i >= 0; i--) {
      const o = _onizlemeler[i];
      if (!o.el.isConnected || !o.cv.isConnected) { _onizlemeler.splice(i, 1); continue; } // DOM'dan çıktı
      try { canliOnizlemeCiz(o, an); } catch (_) { /* DNT-D-10: tek önizlemenin hatası döngüyü durdurmasın */ }
    }
  }
  if (_onizlemeler.length) _onizlemeRaf = requestAnimationFrame(canliOnizlemeDongu); // kayıt kalmadıysa döngü durur
}

// Kayıtlı önizleme sayısı (sınama için); çağrılınca DOM'dan çıkmış kayıtlar da silinir
function canliOnizlemeSayisi() {
  for (let i = _onizlemeler.length - 1; i >= 0; i--) {
    const o = _onizlemeler[i];
    if (!o.el.isConnected || !o.cv.isConnected) _onizlemeler.splice(i, 1);
  }
  return _onizlemeler.length;
}

// el'in altındaki (kendisi dahil) önizlemelerin kaydını ve tuvalini kaldırır
function canliOnizlemeTemizle(el) {
  for (let i = _onizlemeler.length - 1; i >= 0; i--) {
    const o = _onizlemeler[i];
    if (!el || o.el === el || el.contains(o.el)) {
      o.cv.remove();
      _onizlemeler.splice(i, 1);
    }
  }
}

// Az hareket tercihi: döngü yok; görseller gelince (tek olay) kayıtlı önizlemeler bir kez yeniden çizilir
window.addEventListener("gorsel-yuklendi", () => {
  if (!_onizlemeAzHareket) return;
  const an = performance.now();
  for (const o of _onizlemeler) canliOnizlemeCiz(o, an, true);
});

// 3D avcı modülü hazır olunca kayıtlı önizlemeler bir kez yeniden çizilir (kartlar 3D'ye geçer)
window.addEventListener("uc-avci-hazir", () => {
  const an = performance.now();
  for (const o of _onizlemeler) canliOnizlemeCiz(o, an, true);
});
// GOR3B: bir avcının 3B modeli yüklenince (uc-avci.js "uc-avci-model") önizlemeler (menü kürsüsü dahil) bir kez yeniden çizilir;
// model gelmeden çizilip boş/durağan kalan önizleme (az hareket kipinde döngü yok) yenilenir
let _onizlemeModelZaman = 0;
window.addEventListener("uc-avci-model", () => {
  clearTimeout(_onizlemeModelZaman);
  _onizlemeModelZaman = setTimeout(() => {
    _onizlemeModelZaman = 0;
    const an = performance.now();
    for (const o of _onizlemeler) { try { canliOnizlemeCiz(o, an, true); } catch (_) { /* sessiz */ } }
  }, 120);
});

gorselYukle();

// ---- Kare kare animasyonlar (N01–N13; an-<ad>-<n>.webp) ----
// Bir animasyon ancak bütün kareleri yüklenince kullanılır; değilse çağıran kod animasyonuna (anim.js) düşer.
const _animSayi = {};
function animSayisi(ad) {
  if (_animSayi[ad] !== undefined) return _animSayi[ad];
  let n = 0;
  while (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[`an-${ad}-${n + 1}`]) n++;
  return (_animSayi[ad] = n);
}
const _animAnahtar = {};
function animAnahtarlari(ad) {
  let a = _animAnahtar[ad];
  // _animSayi (kare sayısı önbelleği) sıfırlanır/değişirse anahtar listesi de yeniden kurulur
  if (!a || _animSayi[ad] !== a.length) { a = _animAnahtar[ad] = []; for (let i = 1, n = animSayisi(ad); i <= n; i++) a.push(`an-${ad}-${i}`); }
  return a;
}
// ---- K sınıfı: kare dizisi yerine kare 1 + kod dönüşümü (KOD1, ANIM-SARTNAME §2.2) ----
// Tabloda yazan anahtarlar kare dizisini oynatmaz: animCiz / animGovdeCiz ilk kareyi (K.kare) kodla ölçek, kayma, alfa, dönme,
// parlama ya da pırıltı katarak çizer; çağıranın verdiği kare numarası YOK SAYILIR. Çağıranlar değişmedi: animHazir tabloda
// yazan kare sayısını (n) döndürür (>= 3 denetimleri ve kare dosyaları paketten çıkarılınca da çalışsın diye; yalnız K.kare
// yüklüyse), animDongu kare numarası yine 1..n döner.
// Faz: animDongu'ya verilen sn yan kanalda tutulur, aynı anahtarla hemen ardından gelen animCiz onu kullanır (her örnek kendi
// fazında; çift olmazsa performance.now + kare numarasından türetilir). Pivot alt-orta ([0.5, 1]); K.pivot ile değişir.
// "Az hareket"te dönüşüm yok, kare 1 sabit. K.kapali: true → bu anahtar eski kare dizisine döner (neden yazılır).
// Değerler: kare (varsayılan 1), n eski kare sayısı, T süre (sn), olcek oran (±), suzul px, kay/yuk görünür genişlik/yüksekliğe oran,
// don rad/sn, parlama en çok alfa.
const ANIM_KOD = {
  "yuva-sis":   { tip: "sis", n: 3, T: 3, olcek: 0.05, suzul: 1.5 },      // yatay kayma ve alfa nabzı yolculuk.js'te var: burada yalnız nefes
  "yuva-duman": { tip: "duman", n: 3, T: 3, kopya: 2, kay: 0.1, yuk: 0.12 }, // iki kopya çapraz geçişle yükselir; kay/yuk: görünür genişlik/yüksekliğe oran
  "lav":        { tip: "lav", n: 3, T: 2.4, parlama: 0.16, kapali: true }, // kapalı (kullanıcı, 29 Kasım: "Lav kuyusu hareketsiz"): kaynayan kare dizisi oynar
  "elmas":      { tip: "pirilti", n: 3, T: 1.6 },                         // kare 1 sabit + gezen dört köşeli pırıltı
  "zumrut":     { tip: "pirilti", n: 3, T: 1.9 },
  "hikaye-fener": { tip: "sabit", n: 6, kapali: true },                   // kapalı: kareler DOM <img> ile (hikaye.js hikayeAnimImg) ve DURUM (sönük/kıvılcım/yanık) seçer; animCiz'e uğramaz
  "fare-bekle": { tip: "nefes", n: 3, T: 1.1, olcek: 0.04 },
  "gorunmez-parilti": { tip: "nabiz", n: 3, T: 1.6, olcek: 0.06, alfa: 0.22, don: 0.35, pivot: [0.5, 0.5] },
  "mucevher-parilti": { tip: "darbe", n: 3, kare: 2, don: 1.6, pivot: [0.5, 0.5] }, // kare 2 = ortalı büyük yıldız (1. kare sağa kaçık küçük küme); numara = patlama zarfı (çağıran 0,4 sn'de 1..n verir)
  "timsah-cik": { tip: "sabit", n: 1 },                                   // zaten tek kare
  "timsah-dur": { tip: "sabit", n: 1 },
  // ---- Parti 2: oyunun yüzü (hayalet, boss, mermiler, auralar) ----
  // hayalet-suzul: kare 1 + ez-uzat (alt-orta pivot); süzülmeyi (suzul, gövde yüksekliğinin oranı) kare dizisi veriyordu, kodda kalır.
  // kirp: göz kırpma karesi KALIR (kare 4); 4 sn'lik her dilimde bir kez, aralık 3–5 sn, süre kirpSure sn (animKodKareAt)
  "hayalet-suzul": { tip: "suzul", n: 6, T: 0.86, sy: 0.04, sx: 0.03, suzul: 0.03, kirp: 4, kirpSure: 0.12 },
  // boss-bekle: nefes ölçeği + kırmızı hale (kare 1'in kırmızı silueti, 1,07 ölçekle arkada; hale alfası en çok K.hale)
  "boss-bekle": { tip: "boss", n: 3, T: 0.75, olcek: 0.03, hale: 0.9, haleRenk: "#ff1a1a", haleOlcek: 1.05 },
  // mermiler: ölçek/alfa titremesi (T 0,3 sn) + kodla iz (K.iz): "kivilcim" parlayıp sönen dört köşeli kıvılcımlar (izYer: gövde oranı);
  // "uzat" kare 1'in kuyruk kesiti (soldan izKes oranı) çıkış noktasından geriye uzar-kısalır (kare dizisindeki alev ve kuyruk boyu oynaması)
  "mermi-enerji":   { tip: "mermi", n: 3, T: 0.3, olcek: 0.07, alfa: 0.04, iz: "kivilcim", izRenk: "#a5f3fc", izBoy: 0.15, izYer: [[0.88, 0.06], [0.2, 0.9], [0.96, 0.46]] },
  "mermi-baloncuk": { tip: "ezil", n: 3, T: 0.3, olcek: 0.08 },                       // baloncuk: yan yana ez-uzat (sx +, sy −)
  "mermi-yildiz":   { tip: "mermi", n: 3, T: 0.3, olcek: 0.1, olcekY: 0.04, alfa: 0.05, pivot: [0.85, 0.5], iz: "uzat", izKes: 0.45, izUzat: 0.9, izAlfa: 0.85, izSolma: 0.5 }, // pivot yıldızın başı
  "roket":          { tip: "mermi", n: 3, T: 0.3, olcek: 0.05, alfa: 0.06, pivot: [0.7, 0.5], iz: "uzat", izKes: 0.27, izUzat: 0.9, izAlfa: 0.95 },
  // auralar: elips halkada dönme yok; ölçek (x büyük) + alfa nabzı + kıvılcım (kivilcim: gövde oranı konumları, kivBoy, kivHiz)
  "guc-aura":    { tip: "aura", n: 3, T: 1.3, olcek: 0.07, alfa: 0.22, pivot: [0.5, 0.5], kivilcim: [[0.22, 0.16], [0.78, 0.22], [0.5, 0.03]], kivBoy: 0.07, kivHiz: 0.6 }, // kıvılcım: aeRenkliKare kopyasına karakter renginde gömülür
  "efsane-aura": { tip: "aura", n: 3, T: 1.5, olcek: 0.08, alfa: 0.22, pivot: [0.5, 0.5], kivilcim: [[0.22, 0.12], [0.78, 0.3], [0.52, 0.02]], kivBoy: 0.075, kivHiz: 0.6 },
};
const _TAU = Math.PI * 2, _PIV_ALT = [0.5, 1];
const _kd = { dx: 0, dy: 0, sx: 1, sy: 1, aci: 0, alfa: 1, parlama: 0, pirilti: -1, hale: 0, iz: -1, u: 0 }; // tek paylaşımlı sonuç (kare başına nesne yok)
const _kg = { im: null, mod: 0, x: 0, y: 0, w: 0, h: 0, alt: false, olcek: 0, ix: 0, iy: 0, iw: 0, ih: 0, hale: false }; // çizim kaynağı (hale: K.hale çizilsin mi; _kodCiz her çağrıdan sonra söndürür)
let _kodAd = "", _kodSn = 0, _kodAn = 0; // animDongu → animCiz faz yan kanalı

const _kodAz = () => typeof animAzHareket === "function" && animAzHareket();
function animKodVar(ad) { const K = ANIM_KOD[ad]; return K && !K.kapali ? K : null; }
function _kodAnahtar(K, ad) { return K.anahtar || (K.anahtar = `an-${ad}-${K.kare || 1}`); }
function animKodKare(ad) { const K = animKodVar(ad); return K ? K.kare || 1 : 0; } // tabloda yazan kare (kod değilse 0)
function _kodSnAl(ad, i) {
  const an = performance.now();
  const sn = _kodAd === ad && an - _kodAn <= 20 ? _kodSn : an / 1000 + i * 0.37;
  _kodAd = "";
  return sn;
}
// Faz yan kanalını elle kurar: aynı örneğin ikinci çizimi (vurulma parlaması kopyası) birincisiyle aynı dönüşümü alsın
function animKodFaz(ad, sn) { if (animKodVar(ad)) { _kodAd = ad; _kodSn = sn; _kodAn = performance.now(); } }
// K.kirp: sn anında göz kırpma karesi çiziliyor mu. Zaman 4 sn'lik dilimlere bölünür; her dilimde kırpma, dilimin
// başından 0–1 sn sonra (dilim tohumundan) başlar → ardışık kırpma aralığı 3–5 sn; süre K.kirpSure.
function _kodKirp(K, sn) {
  const c = Math.floor(sn / 4), h = Math.sin(c * 12.9898) * 43758.5453, d = sn - (c * 4 + (h - Math.floor(h)));
  return d >= 0 && d < K.kirpSure;
}
// sn anında çizilecek karenin numarası (K değilse 0): genellikle tablodaki kare, kırpma anında K.kirp. Az harekette hep K.kare.
function animKodKareAt(ad, sn) {
  const K = animKodVar(ad);
  return !K ? 0 : K.kirp && K.tip !== "sabit" && !_kodAz() && _kodKirp(K, sn) ? K.kirp : K.kare || 1;
}
// Çizilecek karenin resmi (kırpma karesi yüklü değilse tablodaki kare)
function _kodResimAl(K, ad, sn) {
  const k = K.kirp && K.tip !== "sabit" && !_kodAz() && _kodKirp(K, sn) ? gorsel(`an-${ad}-${K.kirp}`) : null;
  return k || gorsel(_kodAnahtar(K, ad));
}
const _frac = (v) => v - Math.floor(v);
function _kodHesapla(K, sn, i, c, bw, bh) {
  _kd.dx = _kd.dy = _kd.aci = _kd.parlama = 0; _kd.sx = _kd.sy = _kd.alfa = 1; _kd.pirilti = -1; _kd.hale = 0; _kd.iz = -1;
  const u = sn / (K.T || 1);
  _kd.u = u;
  switch (K.tip) {
    case "suzul": { // hayalet: ez-uzat (sy +, sx −) + hafif süzülme; pivot alt-orta, ortalaması 1: boy ve yer değişmez
      const s = Math.sin(_TAU * u);
      _kd.sy = 1 + K.sy * s; _kd.sx = 1 - K.sx * s; _kd.dy = K.suzul * bh * Math.sin(_TAU * u + 1.3);
      break;
    }
    case "boss": { const s = Math.sin(_TAU * u); _kd.sx = _kd.sy = 1 + K.olcek * s; _kd.hale = K.hale * (0.5 + 0.5 * s); break; }
    case "mermi": { // ölçek ve alfa titremesi + arkadan iz parçacıkları
      _kd.sx = 1 + K.olcek * Math.sin(_TAU * u);
      _kd.sy = 1 + (K.olcekY === undefined ? K.olcek : K.olcekY) * Math.sin(_TAU * u + 1.9);
      _kd.alfa = 1 - K.alfa * (0.5 - 0.5 * Math.sin(_TAU * u * 1.3 + 0.7));
      if (K.iz) _kd.iz = u;
      break;
    }
    case "ezil": { const s = Math.sin(_TAU * u); _kd.sx = 1 + K.olcek * s; _kd.sy = 1 - K.olcek * s; break; }
    case "aura": { // elips halka: dönme yok; yatayda daha çok soluyup şişer, alfa nabzı
      const s = Math.sin(_TAU * u);
      _kd.sx = 1 + K.olcek * s; _kd.sy = 1 + K.olcek * 0.7 * s; _kd.alfa = 1 - K.alfa * (0.5 - 0.5 * Math.sin(_TAU * u + 0.9));
      break;
    }
    case "nefes": { const s = Math.sin(_TAU * u); _kd.sy = 1 + K.olcek * s; _kd.sx = 1 - K.olcek * 0.5 * s; break; }
    case "sis": { _kd.sx = 1 + K.olcek * Math.sin(_TAU * u); _kd.sy = 1 + K.olcek * Math.sin(_TAU * u + 1.6); _kd.dy = K.suzul * Math.sin(_TAU * u + 0.8); break; }
    case "duman": {
      const p = u + c / K.kopya, f = p - Math.floor(p); // her kopya kendi evresinde: 0 → 1 yükselir, sin(πf) ile belirir/solar
      _kd.alfa = Math.sin(Math.PI * f); _kd.sx = _kd.sy = 0.94 + 0.12 * f;
      _kd.dy = -K.yuk * bh * f; _kd.dx = K.kay * bw * Math.sin(_TAU * f + c * Math.PI);
      break;
    }
    case "lav": _kd.parlama = K.parlama * (0.4 + 0.3 + 0.3 * Math.sin(_TAU * u)); break; // 0,4–1,0 × parlama: hiç sönmez
    case "pirilti": { const f = u - Math.floor(u); if (f < 0.45) _kd.pirilti = f / 0.45; break; }
    case "nabiz": {
      _kd.alfa = 1 - K.alfa * (0.5 - 0.5 * Math.sin(_TAU * u));
      _kd.sx = _kd.sy = 1 + K.olcek * Math.sin(_TAU * u * 0.8); _kd.aci = (K.don * sn) % _TAU;
      break;
    }
    case "darbe": {
      const w = Math.sin(Math.PI * (Math.max(1, Math.min(K.n, i)) - 0.5) / K.n);
      _kd.sx = _kd.sy = 0.5 + 0.6 * w; _kd.alfa = 0.55 + 0.45 * w; _kd.aci = (K.don * sn) % _TAU;
      break;
    }
  }
}
// _kg'de tanımlı resmi çizer: mod 0 = resmiKutuyaCiz(Kucuk) yerleşimi, mod 1 = hazır (ix, iy, iw, ih) dikdörtgeni
function _kodResim(ctx) {
  if (_kg.mod === 1) ctx.drawImage(_kg.im, _kg.ix, _kg.iy, _kg.iw, _kg.ih);
  else if (_kg.olcek > 0) resmiKutuyaCizKucuk(ctx, _kg.im, _kg.x, _kg.y, _kg.w, _kg.h, _kg.olcek, _kg.alt);
  else resmiKutuyaCiz(ctx, _kg.im, _kg.x, _kg.y, _kg.w, _kg.h, _kg.alt);
}
// Dört köşeli pırıltı (gezen pırıltı ve aura kıvılcımları)
function _kodDortlu(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r); ctx.quadraticCurveTo(cx, cy, cx + r, cy); ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy); ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.fill();
}
// Hale: kaynak karenin tek renkli silueti (kare başına bir kez kurulur; kaynak resim bellekten gidince o da gider)
const _kodHaleler = typeof WeakMap === "function" ? new WeakMap() : null;
function _kodHaleResmi(im, renk) {
  let h = _kodHaleler && _kodHaleler.get(im);
  if (h && h.renk === renk) return h.c;
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
  if (!W || !H) return null;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "source-atop"; x.fillStyle = renk; x.fillRect(0, 0, W, H);
  if (_kodHaleler) _kodHaleler.set(im, { renk, c });
  return c;
}
// Kuyruk kesiti: kare 1'in soldan izKes oranı, sağ kenarında izSolma oranı kadar saydamlığa solar (kesit çizgisi görünmesin);
// kare başına bir kez kurulur, resim bellekten giderse o da gider
const _kodKesitler = typeof WeakMap === "function" ? new WeakMap() : null;
function _kodKesit(im, K) {
  let e = _kodKesitler && _kodKesitler.get(im);
  if (e && e.k === K) return e.c;
  const kw = im.naturalWidth || im.width, kh = im.naturalHeight || im.height, w = Math.max(1, Math.round(kw * K.izKes));
  if (!kw || !kh) return null;
  const c = document.createElement("canvas"); c.width = w; c.height = kh;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0, w, kh, 0, 0, w, kh);
  if (K.izSolma) {
    const g = x.createLinearGradient(w * (1 - K.izSolma), 0, w, 0);
    g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.globalCompositeOperation = "destination-in"; x.fillStyle = g; x.fillRect(0, 0, w, kh);
  }
  if (_kodKesitler) _kodKesitler.set(im, { k: K, c });
  return c;
}
// Mermi izi (K.iz): "kivilcim" ya da "uzat"; u = T'ye göre ilerleme. Birkaç çizim; nesne üretmez.
function _kodIz(ctx, K, u, a0, bx, by, bw, bh) {
  const f = 0.5 + 0.5 * Math.sin(_TAU * u * 1.7);
  if (K.iz === "uzat") { // kare 1'in kuyruk kesiti, gövdenin arkasında (altında) geriye uzar; yalnız doğrudan yerleşimde (mod 0, ölçeksiz)
    if (_kg.mod !== 0 || _kg.olcek > 0 || !_kg.im) return;
    const kt = _kodKesit(_kg.im, K), kes = bw * K.izKes, uz = kes * (1 + K.izUzat * f);
    if (!kt) return;
    ctx.save(); ctx.globalAlpha = a0 * K.izAlfa;
    ctx.drawImage(kt, bx + kes - uz, by, uz, bh);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = K.izRenk;
  for (let k = 0; k < K.izYer.length; k++) { // kıvılcımlar: sırayla parlar ve söner
    const e = Math.sin(Math.PI * _frac(u * 0.9 + k * 0.37)), r = bh * K.izBoy * e * e;
    if (r < 0.3) continue;
    ctx.globalAlpha = a0 * (0.4 + 0.6 * e);
    _kodDortlu(ctx, bx + bw * K.izYer[k][0], by + bh * K.izYer[k][1], r);
  }
  ctx.restore();
}
// Aura kıvılcımları: sabit konumlarda sırayla belirip söner (kare başına nesne yok); renk: kıvılcım rengi
function _kodKivilcimlar(ctx, K, u, a0, bx, by, bw, bh, renk) {
  ctx.save();
  ctx.fillStyle = renk;
  for (let k = 0; k < K.kivilcim.length; k++) {
    const f = _frac(u * K.kivHiz + k * 0.27), zarf = Math.sin(Math.PI * f), r = Math.min(bw, bh) * K.kivBoy * zarf * zarf;
    if (r < 0.35) continue;
    ctx.globalAlpha = a0 * (0.4 + 0.6 * zarf);
    _kodDortlu(ctx, bx + bw * K.kivilcim[k][0], by + bh * K.kivilcim[k][1], r);
  }
  ctx.restore();
}
// (bx, by, bw, bh): dönüşümün pivotunu belirleyen görünür dikdörtgen (yerleşmiş resim ya da gövde)
function _kodCiz(ctx, K, sn, i, bx, by, bw, bh) {
  const kopya = K.kopya || 1, pv = K.pivot || _PIV_ALT, px = bx + bw * pv[0], py = by + bh * pv[1], a0 = ctx.globalAlpha;
  let pirilti = -1, u = 0;
  for (let c = 0; c < kopya; c++) {
    _kodHesapla(K, sn, i, c, bw, bh);
    pirilti = _kd.pirilti; u = _kd.u;
    if (_kd.hale > 0.01 && _kg.hale && K.haleRenk) { // hale: gövdenin arkasında, merkezden büyütülmüş silüet
      const hi = _kodHaleResmi(_kg.im, K.haleRenk);
      if (hi) {
        const hx = bx + bw / 2, hy = by + bh / 2, o = K.haleOlcek || 1.06, asil = _kg.im;
        ctx.save();
        ctx.globalAlpha = a0 * _kd.hale;
        ctx.translate(hx, hy + _kd.dy); ctx.scale(_kd.sx * o, _kd.sy * o); ctx.translate(-hx, -hy);
        _kg.im = hi; _kodResim(ctx); _kg.im = asil;
        ctx.restore();
      }
    }
    if (_kd.iz >= 0) _kodIz(ctx, K, _kd.iz, a0, bx, by, bw, bh); // iz: gövdenin arkasında (çağıran resmi uçuş yönüne döndürmüş; −x geri)
    ctx.save();
    ctx.globalAlpha = a0 * _kd.alfa;
    ctx.translate(px + _kd.dx, py + _kd.dy);
    if (_kd.aci) ctx.rotate(_kd.aci);
    if (_kd.sx !== 1 || _kd.sy !== 1) ctx.scale(_kd.sx, _kd.sy);
    ctx.translate(-px, -py);
    _kodResim(ctx);
    if (_kd.parlama > 0.002) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a0 * _kd.parlama; _kodResim(ctx); }
    ctx.restore();
  }
  _kg.hale = false;
  if (pirilti >= 0) { // gezen dört köşeli pırıltı: gövdenin sol-üstünden sağ-altına, ortada en büyük
    const zarf = Math.sin(Math.PI * pirilti), r = Math.min(bw, bh) * 0.32 * zarf;
    if (r > 0.4) {
      ctx.save();
      ctx.globalAlpha = a0 * (0.35 + 0.65 * zarf);
      ctx.fillStyle = "#ffffff";
      _kodDortlu(ctx, bx + bw * (0.22 + 0.56 * pirilti), by + bh * (0.2 + 0.5 * pirilti), r);
      ctx.restore();
    }
  }
  if (K.kivilcim) _kodKivilcimlar(ctx, K, u, a0, bx, by, bw, bh, "#fde68a");
}

function animHazir(ad) {
  // anahtar dizgileri bir kez kurulur; hazır olup olmadığı her çağrıda GORSEL'den okunur (testler çalışırken siler/ekler)
  const K = ANIM_KOD[ad];
  if (K && !K.kapali) return gorsel(_kodAnahtar(K, ad)) ? K.n : 0; // kod: yalnız tablodaki kare gerekir
  const a = animAnahtarlari(ad);
  for (let i = 0; i < a.length; i++) if (!gorsel(a[i])) return 0;
  return a.length;
}
// Döngü: sn saniyede fps hızında 1..n; bir kez: k (0-1) ilerlemesine göre 1..n. Hazır değilse 0.
function animDongu(ad, sn, fps) {
  const n = animHazir(ad);
  if (!n) return 0;
  if (ANIM_KOD[ad] && !ANIM_KOD[ad].kapali) { _kodAd = ad; _kodSn = sn; _kodAn = performance.now(); } // faz yan kanalı
  return 1 + (Math.floor(sn * fps) % n + n) % n;
}
function animBirKez(ad, k) { const n = animHazir(ad); return n ? 1 + Math.max(0, Math.min(n - 1, Math.floor(k * n))) : 0; }
// LAV3b — çapraz kare karışımı: kesik (düşük fps) kare dizileri iki komşu kareyi alfa ile karıştırarak akıcı oynar.
// u: kare cinsinden zaman (sn × fps). Kare numaraları 1 tabanlı. kip: "dongu" (1..n, sonra yine 1: döngüsel), "pingpong"
// (1..n..2) ya da "klemp" (döngü yok; u >= n-1'de son kare). Saf işlev: sonuç ortak nesneye yazılır (karede yeni nesne yok).
//   i0, i1 : karışan iki kare; f: kesirli ilerleme (0..1)
//   w0, w1 : ideal ağırlıklar (yumuşak adım, w0 + w1 = 1)
//   a0, a1 : çizim alfaları. Taban kare i0 yarıdan sonra söner, sonraki kare i1 yarıya kadar belirir: iki kare de opak
//            piksellerde kaplama düşmez (min(1, 2·w)); kare değişiminde de hareket sürekli kalır.
const _ak = { i0: 1, i1: 1, f: 0, w0: 1, w1: 0, a0: 1, a1: 0 };
function animKarisim(n, u, kip = "dongu") {
  const A = _ak;
  if (!(n > 1) || !isFinite(u)) { A.i0 = A.i1 = 1; A.f = 0; A.w0 = 1; A.w1 = 0; A.a0 = 1; A.a1 = 0; return A; }
  let a, b, f;
  if (kip === "klemp") {
    const v = Math.max(0, Math.min(n - 1, u)), t = Math.min(n - 2, Math.floor(v));
    a = t; b = t + 1; f = v - t;
  } else {
    const m = kip === "pingpong" ? 2 * n - 2 : n, t = Math.floor(u);
    f = u - t;
    a = ((t % m) + m) % m; b = (a + 1) % m;
    if (kip === "pingpong") { if (a >= n) a = m - a; if (b >= n) b = m - b; }
  }
  const s = f * f * (3 - 2 * f);
  A.i0 = a + 1; A.i1 = b + 1; A.f = f; A.w1 = s; A.w0 = 1 - s;
  A.a0 = Math.min(1, 2 * A.w0); A.a1 = Math.min(1, 2 * A.w1);
  return A;
}
// Karışık kare çizimi: animCiz'in çapraz karışımlı hali. boya (isteğe bağlı) gorselRenkli ile boyanmış kareleri kullanır
// (küçük şelalede dere rengi). Kod sınıfında (K) karışım yok (zaten akıcı); "az hareket"te kare 1 sabit. Kare yoksa false.
function animCizKarisik(ctx, ad, sn, fps, x, y, w, h, alt = false, olcek = 0, kip = "dongu", boya = null) {
  const n = animHazir(ad);
  if (!n) return false;
  const K = ANIM_KOD[ad];
  if (K && !K.kapali) return animCiz(ctx, ad, animDongu(ad, sn, fps), x, y, w, h, alt, olcek);
  const anah = animAnahtarlari(ad);
  const az = typeof animAzHareket === "function" && animAzHareket();
  const k = animKarisim(n, az ? 0 : sn * fps, kip);
  const cizAnah = (ak) => {
    const im = boya && typeof gorselRenkli === "function" ? (gorselRenkli(ak, boya) || gorsel(ak)) : gorsel(ak);
    if (!im) return false;
    if (olcek > 0) resmiKutuyaCizKucuk(ctx, im, x, y, w, h, olcek, alt); else resmiKutuyaCiz(ctx, im, x, y, w, h, alt);
    return true;
  };
  const eski = ctx.globalAlpha, a0 = k.a0, a1 = k.a1, i0 = k.i0, i1 = k.i1;
  if (a0 < 1) ctx.globalAlpha = eski * a0;
  const ok = cizAnah(anah[i0 - 1] || `an-${ad}-${i0}`);
  ctx.globalAlpha = eski;
  if (ok && a1 > 0.004 && i1 !== i0) { ctx.globalAlpha = eski * a1; cizAnah(anah[i1 - 1] || `an-${ad}-${i1}`); ctx.globalAlpha = eski; }
  return ok;
}
// Gövde kutulu (ANIM_GOVDE) kare dizileri için aynı karışım (evcil hayvan, kasırga): animGovdeCiz iki kez, alfa ile
function animGovdeCizKarisik(ctx, ad, sn, fps, x, y, w, h, alt = true, kip = "dongu") {
  const n = animHazir(ad);
  if (!n) return false;
  const az = typeof animAzHareket === "function" && animAzHareket();
  if (animKodVar(ad) || az || n < 2) return animGovdeCiz(ctx, ad, az ? 1 : animDongu(ad, sn, fps), x, y, w, h, alt);
  const k = animKarisim(n, sn * fps, kip), a0 = k.a0, a1 = k.a1, i0 = k.i0, i1 = k.i1, eski = ctx.globalAlpha;
  if (a0 < 1) ctx.globalAlpha = eski * a0;
  const ok = animGovdeCiz(ctx, ad, i0, x, y, w, h, alt);
  ctx.globalAlpha = eski;
  if (ok && a1 > 0.004 && i1 !== i0) { ctx.globalAlpha = eski * a1; animGovdeCiz(ctx, ad, i1, x, y, w, h, alt); ctx.globalAlpha = eski; }
  return ok;
}
function animCiz(ctx, ad, i, x, y, w, h, alt = false, olcek = 0) {
  const K = ANIM_KOD[ad];
  if (K && !K.kapali) { // kod: kare numarası yok sayılır, tabloda yazan kare + dönüşüm (i = 0 → hazır değil)
    if (!i || !gorsel(_kodAnahtar(K, ad))) return false;
    if (K.tip === "sabit" || _kodAz()) { _kg.im = gorsel(_kodAnahtar(K, ad)); _kg.mod = 0; _kg.x = x; _kg.y = y; _kg.w = w; _kg.h = h; _kg.alt = alt; _kg.olcek = olcek; _kodResim(ctx); return true; }
    const sn = _kodSnAl(ad, i), im = _kodResimAl(K, ad, sn);
    _kg.im = im; _kg.mod = 0; _kg.x = x; _kg.y = y; _kg.w = w; _kg.h = h; _kg.alt = alt; _kg.olcek = olcek; _kg.hale = true;
    const kw = im.naturalWidth || im.width, kh = im.naturalHeight || im.height, o = Math.min(w / kw, h / kh), dw = kw * o, dh = kh * o;
    _kodCiz(ctx, K, sn, i, x + (w - dw) / 2, alt ? y + h - dh : y + (h - dh) / 2, dw, dh);
    return true;
  }
  const im = i ? gorsel(animAnahtarlari(ad)[i - 1] || `an-${ad}-${i}`) : null;
  if (!im) return false;
  // olcek (cihaz piksel oranı) verilirse kare hedef boyuta önceden küçültülmüş kopyadan, 1:1 çizilir
  if (olcek > 0) resmiKutuyaCizKucuk(ctx, im, x, y, w, h, olcek, alt);
  else resmiKutuyaCiz(ctx, im, x, y, w, h, alt);
  return true;
}

// ---- Avcılar: yalnız Meshy (MSH5, 4 Aralık 2026) ----
// Kullanıcı kararı: "Sadece Meshy AI'da oluşturduğumuz karakterler olsun. Eskilerini tamamen kaldıralım." Koddan çizilen avcı, ChatGPT
// karakter kareleri (kar-, k3-, kart-) ve kod boyutu ölçümü kalktı. Avcı canlı 3D (uc-avci.js, Meshy GLB) çizilir; 3D çizilemezse
// (model yükleniyor, 3D kapalı, WebGL yok) Meshy modelinin durağan karesi (araclar/meshy_kare.mjs; meshy-<kod>[-<n>].webp, meta:
// gorsel/meshy-kare.js) çizilir; o da yoksa yalnız gölge kalır.
// Avcı boy kutusu (s = 1 biriminde, ayak çizgisi kk.alt): eski kod çiziminin ölçülmüş dikey kapsamı SABİT tablo olarak korundu; 3D avcının
// ölçeği ve ayak hizası buna göre kurulur (oyun dengesi, ayak hizası ve gölge değişmesin diye). Bilinmeyen karakter/kostüm → kostüm 1, o da yoksa Kinkin.
const _karKutu = {};
{
  const T = {
  "kinkin|0": [-46, 50],
  "kinkin|1": [-45, 50],
  "kinkin|2": [-45, 50],
  "kinkin|3": [-45, 50],
  "veryi|0": [-44, 50],
  "veryi|1": [-44, 50],
  "veryi|2": [-44, 50],
  "veryi|3": [-44, 50],
  "kornet|0": [-39, 50],
  "kornet|1": [-39, 50],
  "kornet|2": [-39, 50],
  "kornet|3": [-39, 50],
  "mark|0": [-46, 50],
  "mark|1": [-46, 50],
  "mark|2": [-46, 50],
  "mark|3": [-46, 50],
  "kent|0": [-45, 50],
  "kent|1": [-45, 50],
  "kent|2": [-45, 50],
  "kent|3": [-45, 50],
  "ponko|0": [-54, 50],
  "ponko|1": [-54, 50],
  "ponko|2": [-54, 50],
  "ponko|3": [-54, 50],
  "gul|0": [-52, 50],
  "gul|1": [-52, 50],
  "gul|2": [-52, 50],
  "gul|3": [-52, 50],
  "rani|0": [-47, 50],
  "rani|1": [-45, 50],
  "rani|2": [-45, 50],
  "rani|3": [-45, 50],
  "beti|0": [-51, 50],
  "beti|1": [-51, 50],
  "beti|2": [-51, 50],
  "beti|3": [-51, 50],
  "fanatik|0": [-46, 50],
  "fanatik|1": [-45, 50],
  "fanatik|2": [-45, 50],
  "fanatik|3": [-45, 50],
  "silsen|0": [-46, 50],
  "silsen|1": [-46, 50],
  "silsen|2": [-46, 50],
  "silsen|3": [-46, 50],
  "sercin|0": [-45, 50],
  "sercin|1": [-57, 50],
  "sercin|2": [-57, 50],
  "sercin|3": [-45, 50],
};
  for (const k of Object.keys(T)) _karKutu[k] = { ust: T[k][0], alt: T[k][1] };
}
function karakterKodKutusu(charKey, idx) {
  return _karKutu[`${charKey}|${idx}`] || _karKutu[`${charKey}|0`] || _karKutu["kinkin|0"];
}
// Durağan Meshy karesi: { im, ayakX, altPx, izH, ox, oy, w, h } (piksel, pişirme tuvali), yoksa null. Anahtar "<karakter>|<kostüm>".
const MESHY_KARE_BOY = 1.05; // uc-avci.js AVCI_GLB_BOY ile aynı
function meshyKare(charKey, idx) {
  if (typeof MESHY_KARE !== "object" || !MESHY_KARE) return null;
  const m = MESHY_KARE[`${charKey}|${idx}`] || MESHY_KARE[`${charKey}|0`];
  const im = m ? gorsel(m[0]) : null;
  return im ? { im, ayakX: m[1], altPx: m[2], izH: m[3], ox: m[4], oy: m[5], w: m[6], h: m[7], namluX: m[8], namluY: m[9] } : null;
}
// Durağan Meshy karesini (0, kk.alt * s) ayak noktasına oturtarak çizer; aynala true ise yatay aynalar (sola bakış). Çizdiyse true.
// Ölçek 3D avcıyla aynı formülden (uc-avci.js modelPise): boy = (kk.alt - kk.ust) * s * 1.06 * 0.92 * MESHY_KARE_BOY.
function meshyKareCiz(ctx, charKey, idx, s, aynala) {
  const k = meshyKare(charKey, idx);
  if (!k) return false;
  const kk = karakterKodKutusu(charKey, idx);
  const olcek = (kk.alt - kk.ust) * s * 1.06 * 0.92 * MESHY_KARE_BOY / k.izH;
  ctx.save();
  if (aynala) ctx.scale(-1, 1);
  ctx.drawImage(k.im, (k.ox - k.ayakX) * olcek, kk.alt * s + (k.oy - k.altPx) * olcek, k.w * olcek, k.h * olcek);
  ctx.restore();
  return true;
}

// Durağan karenin atış duruşundaki namlu ucu (3D yoldaki mermi doğum noktasıyla aynı), avcının çizim noktasına göre (ctx birimi; aynala true ise x ters). Kare yoksa null.
// 3D çizilmediğinde mermi bu noktadan çıkar (3D yolda UcAvci.namluAtis kullanılır).
function meshyKareNamlu(charKey, idx, s, aynala) {
  const k = meshyKare(charKey, idx);
  if (!k || !Number.isFinite(k.namluX)) return null;
  const kk = karakterKodKutusu(charKey, idx);
  const olcek = (kk.alt - kk.ust) * s * 1.06 * 0.92 * MESHY_KARE_BOY / k.izH;
  const x = k.namluX * olcek; // namluX/Y: atış duruşunun namlu ucu, ayak noktasına göre (pişirme pikseli)
  return { x: aynala ? -x : x, y: kk.alt * s + k.namluY * olcek };
}

// Animasyon karesini gövdesi (ilk karenin dolu alanı, ANIM_GOVDE) (x, y, w, h) kutusuna oturacak biçimde çizer; karenin
// gövde dışındaki efektleri (küre, ses halkası, duman) kutunun dışına taşabilir. kaynak: renkli kopya için (isteğe bağlı).
function animGovdeCiz(ctx, ad, i, x, y, w, h, alt = true, kaynak = null) {
  const K = animKodVar(ad); // K sınıfı: tablodaki kare + kod dönüşümü (pivot gövdenin alt-ortası)
  const dnm = K && K.tip !== "sabit" && !_kodAz(), sn = dnm ? _kodSnAl(ad, i) : 0; // faz yan kanalı bu çağrıda tüketilir
  const im = kaynak || (i ? (K ? (dnm ? _kodResimAl(K, ad, sn) : gorsel(_kodAnahtar(K, ad))) : gorsel(`an-${ad}-${i}`)) : null);
  if (!im) return false;
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
  const g = (typeof ANIM_GOVDE === "object" && ANIM_GOVDE && ANIM_GOVDE[ad]) || [0, 0, 1, 1];
  const bw = g[2] * W, bh = g[3] * H;
  const o = Math.min(w / bw, h / bh);
  const bx = x + (w - bw * o) / 2, by = alt ? y + h - bh * o : y + (h - bh * o) / 2;
  if (K && K.tip !== "sabit" && !_kodAz()) {
    _kg.im = im; _kg.mod = 1; _kg.ix = bx - g[0] * W * o; _kg.iy = by - g[1] * H * o; _kg.iw = W * o; _kg.ih = H * o;
    _kg.hale = !kaynak || kaynak === gorsel(_kodAnahtar(K, ad)); // renkli kopyada (donma, can rengi, parlama) hale çizilmez
    _kodCiz(ctx, K, sn, i, bx, by, bw * o, bh * o);
    return true;
  }
  ctx.drawImage(im, bx - g[0] * W * o, by - g[1] * H * o, W * o, H * o);
  return true;
}

// ---- 3D silahlar (W paftaları; s3-<anahtar>.webp) ----
// Karakter silahları s3-<karakter>, dükkân silahları s3-<silah>. Resim yoksa null (kod çizimi çalışır).
function silah3d(key) {
  return gorsel(`s3-${key}`);
}
// Resmi tutma yeri (sol kenarın ortası) (0, 0)'a gelecek, namlu sağa bakacak biçimde çizer; genişlik uzunluk * s,
// yükseklik orantılı. Çizdiyse true.
function silah3dCiz(ctx, key, s, uzunluk) {
  const im = silah3d(key);
  if (!im) return false;
  const w = uzunluk * s, h = w * im.naturalHeight / im.naturalWidth;
  ctx.drawImage(im, 0, -h / 2, w, h);
  return true;
}
// Namlu alevi (vurus kareleri, N08): ateşin ilk anında (shootRecoil > 0.6) namlu ucunda (x), sönerken kare ilerler.
// Kare 0 ise (animasyon yüklü değil) çizilmez.
function namluAlevi(ctx, s, shootRecoil, x) {
  if (shootRecoil <= 0.6) return;
  const kare = animBirKez("vurus", 1 - shootRecoil);
  if (!kare) return;
  animCiz(ctx, "vurus", kare, x - 8 * s, -8 * s, 16 * s, 16 * s);
}

// TAK1: olay yalnız başka ülkenin resimlerini getirdiyse true (şimdiki haritanın önbellekleri onları kullanmaz)
function gorselOlayiBaskaUlke(e) {
  const u = e && e.detail && e.detail.ulkeler;
  if (!Array.isArray(u) || !u.length || u.includes("")) return false;
  const t = typeof turUlkesi === "function" ? turUlkesi() : null;
  return !!(t && t.kod) && !u.includes(t.kod);
}
window.gorselOlayiBaskaUlke = gorselOlayiBaskaUlke;
