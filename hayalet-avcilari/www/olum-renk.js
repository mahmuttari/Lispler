// Hayalet Avcıları: ölüm rengi (KAR1) ve Dünya Turu ülke karakterlerinin resim seçimi.
// Kullanıcı (2 Aralık 2026): "yakaladığında hepsi aynı renk oluyor, onu da çeşitlendirelim." Her hayaletin ölüm efekti (puf
// kareleri, duman, parçacıklar, ölüm pop'u) kendi tonunda olur. Ton, hayaletin kimliğinden TOHUMLU seçilir (Math.random yok:
// host, istemci ve tekrar aynı rengi görür; kimlik ağdan gelen _idx ile aynıdır). 8 tonluk palet: taban renk tonu (hue) ±
// kaydırmalar. Taban: Dünya Turu'nda ülkenin gövde tonu (OLUM_ULKE_TON), klasik oyunda hayaletin can kademesi rengi (beyaz, sarı,
// pembe, mor; atıcı macenta). Boss kendi sabit renginde kalır. Yalnız görüntü; oyun durumuna girmez.

const OLUM_TON_SAYISI = 8;
const OLUM_KAYDIR = [0, 28, -28, 56, -56, 14, -14, 84]; // taban hue'ya eklenen derece
const OLUM_PARLAK = [72, 66, 76, 70, 64, 78, 68, 74];    // açıklık (HSL %)
// Ülke gövde tonları (hue, derece): gorsel/ULKEKARAKTER-SARTNAME.md "Gövde tonu"
const OLUM_ULKE_TON = {
  TR: 190, UA: 48, PL: 205, DE: 40, GB: 110, FR: 270, IT: 175, ES: 5, MA: 215, DZ: 38, CI: 28, GH: 46, NG: 12, CD: 28, AO: 180,
  ZA: 220, MZ: 160, MG: 14, TZ: 275, UG: 335, KE: 355, ET: 25, SD: 42, EG: 185, YE: 32, SA: 45, PS: 85, IQ: 44, IR: 178, UZ: 205,
  AF: 350, PK: 50, IN: 330, BD: 170, MM: 290, TH: 25, MY: 178, ID: 105, PH: 195, VN: 52, CN: 0, KR: 320, JP: 340, RU: 210, CA: 358,
  US: 24, MX: 320, CO: 150, PE: 18, BR: 140, AR: 36,
};

function olumHash(n) {
  let h = (Math.floor(Number(n) || 0) + 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function olumHslRgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

function olumUlkeKodu() {
  try { return typeof turUlkesi === "function" && turUlkesi() ? turUlkesi().kod : null; } catch (e) { return null; }
}

// g: hayalet ya da solma izi (ghostFade). Dönüş: { ton (0-7), hue, rgb: "r, g, b", hex, acik }; ilk çağrıda hesaplanır (g.__ton).
function olumTonu(g) {
  if (!g) return null;
  if (g.__ton) return g.__ton;
  const kimlik = g.kimlik ?? g.id ?? g._idx ?? 0;
  const ulke = g.ulke !== undefined ? g.ulke : olumUlkeKodu();
  const mh = g.maxHp || 1;
  const tur = g.isShooter ? 1 : (g.size || 40) < 30 ? 2 : 0;
  const ton = (olumHash(kimlik * 3 + tur) >>> 4) % OLUM_TON_SAYISI;
  let taban;
  if (ulke && OLUM_ULKE_TON[ulke] !== undefined) taban = OLUM_ULKE_TON[ulke];
  else if (g.isShooter) taban = 285;
  else taban = mh >= 5 ? 262 : mh >= 3 ? 350 : mh >= 2 ? 45 : 195;
  const h = taban + OLUM_KAYDIR[ton], l = OLUM_PARLAK[ton];
  const rgb = olumHslRgb(h, 82, l);
  const acik = olumHslRgb(h, 90, Math.min(92, l + 16));
  const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  return (g.__ton = { ton, hue: ((h % 360) + 360) % 360, rgb: rgb.join(", "), hex: hex(rgb), acik: hex(acik) });
}

// Solma izine ölüm tonunun girdisini yazar (game.js killGhost / hayaletGitti): izde hayalet nesnesi yok, bu alanlar yeter.
function olumIziHazirla(iz, g) {
  iz.kimlik = g.id ?? g._idx ?? 0;
  iz.isShooter = !!g.isShooter;
  iz.ulke = olumUlkeKodu();
  return iz;
}

// Ton başına boyalı kare: "color" karışımı aydınlığı korur. Önbellek sınırlı (en eski bırakılır).
const _olumBoyaOnbellek = new Map();
function olumBoyaliKare(anahtar, ton, sinir) {
  const im = typeof gorsel === "function" ? gorsel(anahtar) : null;
  if (!im || !ton) return im;
  const a = `${anahtar}|${ton.hex}`;
  let c = _olumBoyaOnbellek.get(a);
  if (c) { _olumBoyaOnbellek.delete(a); _olumBoyaOnbellek.set(a, c); return c; }
  c = document.createElement("canvas");
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext("2d");
  x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "color"; x.fillStyle = ton.hex; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "screen"; x.globalAlpha = 0.25; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1;
  x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0);
  while (_olumBoyaOnbellek.size >= (sinir || 56)) _olumBoyaOnbellek.delete(_olumBoyaOnbellek.keys().next().value);
  _olumBoyaOnbellek.set(a, c);
  return c;
}

// ---- Dünya Turu ülke karakterleri (KAR1): resim anahtarı seçimi ----
// tur: "bot" | "normal" | "mini" | "atici". Dünya Turu'ndaysa ve o ülkenin resmi yüklüyse "bot-tr" / "hayalet-normal-tr", yoksa
// null (çağıran genel resme düşer). Klasik oyunda hiç istenmez: ülke resimleri yüklenmez. Resim istenince gorsel() ülkenin
// resimlerini tembel yükler (gorsel.js _ULKE_TEMBEL; bellekte en çok 3 ülke).
function ulkeKarakterAnahtari(tur) {
  if (typeof game === "undefined" || !game.dunyaTuru) return null;
  const kod = olumUlkeKodu();
  if (!kod) return null;
  const k = tur === "bot" ? `bot-${kod.toLowerCase()}` : `hayalet-${tur}-${kod.toLowerCase()}`;
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI || !GORSEL_LISTESI[k]) return null;
  return typeof gorsel === "function" && gorsel(k) ? k : null;
}
