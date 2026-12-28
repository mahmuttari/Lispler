/* ============================================================
   HAYALET AVCILARI — BOMBARDIMAN BALONU (BAL1, BAL2, BAL3)
   Mağazadan kalıcı satın alınan, çok pahalı yetenek. BAL3: balon OYUNCUNUN ÇEVRESİNDE çalışır. Düğmeye basınca oyuncunun yakınında
   büyüyüp belirir (~0,7 sn; ekran dışından girmez), hayalet kümelerinin üstünde süzülür, 12-14 bomba bırakır, yerinde yükselip
   solar (~0,8 sn). Toplam uçuş ~9-10 sn.
   Bağ (ihlal edilemez; kare sonunda, oyuncu ve kamera güncellendikten sonra da uygulanır, game.js update sonu balonSikistir):
   balonun yer konumu oyuncunun O ANKİ konumuna en çok BALON.menzil (200) px uzakta; balonun bütünü (sepet + gövde kutusu, çizimle aynı
   ölçüler) kamera penceresinin içinde, kenardan en az BALON.pay (24) px payla kalır. Konum bu iki kümenin kesişimine kıstırılır
   (balonKisit: tam çözüm, nesne üretmez); pencere daireyi kesmiyorsa pencere önceliklidir. Giriş ve çıkışta da geçerli.
   Hareket: sabit yol yok, dümenleme. Hız en çok 150 px/sn, ivme sınırlı (yumuşak dönüş), sallanma ve irtifa salınımı korunur.
   Hedef saniyede ~3 kez seçilir (balonHedefSec: görüştekilerden açgözlü yoğunluk kümesinin merkezi; menzile ve pencereye kıstırılır,
   bina/köprü üstündeyse en yakın serbest noktaya kaydırılır); hayalet yoksa oyuncu çevresinde ~120 px yavaş yörünge.
   Bombalar: toplam 12-14 (BALON.bomba / bombaEnaz kuralı); balonun yer izdüşümüne bırakılır: hedefe ~25 px yaklaşınca ya da en geç
   ~0,7 sn aralıkla (en az 0,5 sn); önceki bombadan ~0,5 x bombaR uzak tercih edilir. Düşüş noktası bina (ülke yapısı, nesne, girilebilen
   ev) ya da köprünün içinde ya da kenarına bombaR x 0,35'ten yakınsa bomba bırakılmaz; balon biraz ilerleyip uygun yerde bırakır,
   serbest nokta bulunamazsa o bomba atlanır (bu yüzden 12 en az kuralı yalnız bina/köprü yoğun sahnede bozulabilir). Patlama
   yarıçapının taşması serbest. Son bomba patlayınca çıkış başlar.
   BAL2: bomba başı hasar 28, patlama ortak kod + resim kitiyle (anim-ek.js), hayaletler savrulur. Şarj 300 sn ve OYUN süresine göre işler
   (duraklatmada, menüde durur); kayda yazılır (save.balonSarj).
   Hepsi deterministiktir: Math.random yok; davranış yalnız oyun durumuna (oyuncu, kamera, hayalet, bina, köprü konumları) bağlıdır.
   Hareketin hepsi kodla: süzülme, sepet sallanması, pervane, yer gölgesi, bomba düşüşü. Yalnız parçaların resmi ChatGPT'den
   (balon-govde, balon-sepet, balon-pervane, balon-bomba, balon-simge).
   Çevrimiçi: kurucu ve tek kişilik doğrudan hasar verir; istemci mevcut "areaDmg" olayını yollar (r = BALON.bombaR; kurucu
   boss hasarını tavanlar). Olay alanları değişmez: Firebase kuralı gerekmez.
   BAL5 (28 Aralık 2026, kullanıcı: "Bombardıman balonu çok zayıf verdiğimiz paranın hakkını vermeli daha kısa sürede şarj olsun daha
   akıllı etkili olsun doğrudan düşmana hucum etsin"): şarj 300 → 90 sn. Bomba artık balonun altına değil HEDEFE gider: balon hedefe
   BALON.atis px yaklaşınca atar, bomba havadayken hayaleti izler (guduPay'a kadar), hedef ölürse yakındaki başka hayalete döner
   (balonBombaGudum). Önceden yatay telefonda balonun gövdesi pencereye sığsın diye üst yarıya ulaşılamıyor, 12-14 bombanın 1-5'i
   atılabiliyordu. Balon bütün görüş alanında çalışır (menzil 450), 320 px/sn ile düşmana gider, boss'a ve oyuncuya yaklaşana öncelik
   verir. Bomba hasarı 28 → 45, boss toplamı %14 → %30. Yukarıdaki eski sayılar (200 px, 150 px/sn, 40 px, 0,5 sn) BAL3 dönemidir.
   ============================================================ */

const BALON = {
  sarj: 90,        // sn: kullanımdan sonra yeniden hazır olana dek (oyun süresi)
  sure: 8,        // sn: nominal toplam uçuş (giriş + bomba aralıkları + çıkış; gerçek süre 7-16 sn arası)
  hiz: 320,         // px/sn: en büyük uçuş hızı (dümenleme)
  ivme: 950,        // px/sn²: en büyük ivme (yumuşak dönüş)
  varis: 4,       // hedefe yaklaşırken hız = mesafe x varis (en çok hiz)
  menzil: 450,      // px: balonun yer konumu oyuncunun anlık konumuna en çok bu kadar uzakta (BAL3, ihlal edilemez)
  pay: 24,          // px: balon kutusu pencere kenarından en az bu kadar içeride
  kutuPay: 10,      // px: sallanma için kutuya eklenen pay
  giris: 0.5, cikis: 0.8, // sn: oyuncunun yakınında belirme / yerinde yükselip solma
  hedefAralik: 0.2, // sn: hedef yeniden seçim aralığı (saniyede ~3 kez)
  adayEnCok: 48,    // hedef seçiminde en çok bu kadar aday hayalet
  yorunge: 120, yorungeHiz: 1.0, // hayalet yokken oyuncu çevresinde yörünge yarıçapı (px) ve açısal hız (rad/sn)
  atis: 260,        // px: BAL5: hedefe bu kadar yaklaşınca bomba atılır (güdümlü; hedefin tam üstünde olması gerekmez)
  guduPay: 0.8,     // BAL5: bomba, düşüş süresinin bu oranına kadar hedefini izler
  gudumAra: 220,    // px: hedefi ölen bomba bu uzaklıktaki en yakın hayalete döner
  bossAgirlik: 5, tehditR: 180, // hedef puanı: boss ağırlığı; oyuncuya bu kadar yaklaşan hayalete +2'ye kadar ek puan
  ortuAlfa: 0.55,   // BAL4: altında karakter varken balonun saydamlığı (abartısız: balon yine açıkça görünür)
  aralikEnaz: 0.4,  // sn: ardışık bombalar arası en az süre
  hayaletYakin: 90, // px: hayalet bina/köprü kenarındaysa bomba en çok bu kadar yanına düşer (bombaR içinde kalır)
  hedefEnCok: 4,    // sn: aynı hedefe bu kadar sürede yetişilemezse o hayalet 3 sn kara listeye alınır
  gorevSure: 9,   // sn: nominal görev süresi (sure - giriş - çıkış); dolunca hedef yoksa kalan bombalar iptal
  yasakPay: 0.35,   // bina/köprü kenarına bombaR x bu kadar yakın nokta yasak
  gorevEnCok: 13.9, // sn: hedef varken görev en çok bu kadar uzar (toplam uçuş <= 16 sn); sonra kalan bombalar iptal
  otoHayalet: 3,    // otomatik kalkış: görüşte ve menzilde en az bu kadar canlı hayalet (ya da bir boss)
  bomba: 14,        // bırakılan EN ÇOK bomba (boss tavanı bu sayıya bölünür: toplam ≤ bossOran)
  bombaEnaz: 12,    // hayalet kümesi yetmezse bu kadarına tek tek hayaletlerle, sonra oyuncunun önüne yayılarak tamamlanır
  bombaR: 170,      // px: patlama yarıçapı (normal bomba 200, ama 12-14 bomba ardı ardına)
  hasar: 45,        // normal hayalete hasar (normal bomba 10); bomba başı eskisinden (40) az, 12-14 bombayla toplam güçlü
  bossOran: 0.3,   // bütün bombaların boss'a toplam hasarı en çok boss canının bu oranı (bomba başı tavan = bossOran / bomba)
  dusus: 0.5,      // sn: bombanın havada kalışı
  sesAralik: 3,     // her bu kadar patlamadan biri tam ses; aradakiler kısık (ses sınırına takılmasın)
  sesKisik: 0.45,   // kısık patlama sesinin çarpanı
  sesPerde: [0.76, 1.35],     // SFX3: patlama sesi perde aralığı (kalın ↔ ince; küçük bombalar inceye yatkın, ardışık iki bomba uzak perdeye düşer)
  sesDusPerde: [0.80, 1.32],  // SFX3: düşüş ıslığı perde aralığı
  irtifa: 80,       // px: sepetin yerden görünür yüksekliği (gövde bunun üstünde ~100 px)
  irtifaMin: 30,    // px: hedef pencerenin üst yarısındaysa balon bu kadar alçalır (gövde pencere dışına taşmasın; yer izdüşümü yukarı çıkabilsin)
  irtifaHiz: 180,    // px/sn: irtifa değişim hızı
  kayitAralik: 5,   // sn: şarj sayacının kayda yazılma sıklığı
};
const BALON_BOMBA_R = BALON.bombaR;

let _balon = null; // { oyuncu, t, dur, n, bomba[], yol, ...}: kullanımda; yoksa null (kare başına nesne yok: hepsi başta kurulur)
let _balonKayitSay = 0;
let _balonSonYazi = "";
let _balonHazirDuyuruldu = true;

function balonMulberry(a) { // küçük tohumlu rastgele (görsel kırıntılar için; oyun mantığına girmez)
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function balonBayatTemizle() { if (_balon && (!game || _balon.oyuncu !== game.player)) _balon = null; } // yeni oyun: eski uçuş devralınmaz
function balonSahipMi() { return !!(typeof save === "object" && save && save.balon); }
function balonSarjKalan() { return balonSahipMi() ? Math.max(0, Number(save.balonSarj) || 0) : 0; }
function balonHazirMi() { balonBayatTemizle(); return balonSahipMi() && balonSarjKalan() <= 0 && !_balon; }
function balonAktifMi() { balonBayatTemizle(); return !!_balon; }
function balonDurum() { balonBayatTemizle(); return _balon; }

// ---- BAL3: konum sınırları ve yasak alanlar ----
// Kutu: balonun çizilen bütünü (sepet + gövde); sepetin tutunma noktası (b.x, b.y - irtifa) etrafında olcek ile ölçeklenir.
// Ölçüler balonUstCiz'deki çizimle aynıdır (gövde 118 px geniş, sepet 58 px geniş).
const _balonPc = { x0: 0, x1: 0, y0: 0, y1: 0 };
let _balonSecim = false; // hedef seçimi: pencere en alçak irtifayla hesaplanır (balon hedefe alçalarak gider)
const _balonKs = { x: 0, y: 0 };
const _balonOl = { yar: 62, ust: 150, alt: 25 };
function balonOlcu(o) { // o: { yar, ust, alt } yarı en, tutunma noktasının üstüne ve altına uzanış (olcek 1'de)
  const gG = typeof gorsel === "function" ? gorsel("balon-govde") : null, gS = typeof gorsel === "function" ? gorsel("balon-sepet") : null;
  const SH = gS && gS.naturalWidth ? 58 * gS.naturalHeight / gS.naturalWidth : 54;
  const GH = gG && gG.naturalWidth ? 118 * gG.naturalHeight / gG.naturalWidth : 150;
  o.yar = 62; o.ust = GH + SH * 0.55 - 10; o.alt = SH * 0.45;
  return o;
}
function balonKutu(b, o) { // balonun ekran kutusu (dünya koordinatı): o = { x0, y0, x1, y1 }; sallanma payı BALON.kutuPay dahil
  balonOlcu(_balonOl);
  const s = b.olcek, ay = b.y - b.irtifa, m = BALON.kutuPay;
  o.x0 = b.x - _balonOl.yar * s - m; o.x1 = b.x + _balonOl.yar * s + m;
  o.y0 = ay - _balonOl.ust * s - m; o.y1 = ay + _balonOl.alt * s + m;
  return o;
}
function balonPencere(b) { // (b.x, b.y) için serbest dikdörtgen: balonun kutusu pencereden BALON.pay içeride kalır
  const cam = game.camera, s = b.olcek, m = BALON.kutuPay, P = BALON.pay;
  balonOlcu(_balonOl);
  const irt = _balonSecim ? BALON.irtifaMin - 8 + b.ek : b.irtifa;
  _balonPc.x0 = cam.x + P + _balonOl.yar * s + m; _balonPc.x1 = cam.x + game.W - P - _balonOl.yar * s - m;
  _balonPc.y0 = cam.y + P + _balonOl.ust * s + m + irt; _balonPc.y1 = cam.y + game.H - P - _balonOl.alt * s - m + irt;
  if (_balonPc.x0 > _balonPc.x1) _balonPc.x0 = _balonPc.x1 = (_balonPc.x0 + _balonPc.x1) / 2; // pencere balona dar: ortala
  if (_balonPc.y0 > _balonPc.y1) _balonPc.y0 = _balonPc.y1 = (_balonPc.y0 + _balonPc.y1) / 2;
  return _balonPc;
}
// (x, y) noktasına en yakın, hem oyuncu çevresi menzil dairesinde hem pencere dikdörtgeninde olan nokta (o'ya yazılır).
// Kesişim boşsa pencere önceliklidir (daire yok sayılır). Tam çözüm: aday noktalar (iç nokta, dikdörtgen izdüşümü, daire izdüşümü,
// köşeler, daire x kenar kesişimleri); nesne üretmez.
let _bkEn = 0, _bkX = 0, _bkY = 0, _bkVar = false, _bkPx = 0, _bkPy = 0, _bkR = 0, _bkTx = 0, _bkTy = 0;
function balonKisitAday(qx, qy) {
  const c = _balonPc;
  if (qx < c.x0 - 1e-6 || qx > c.x1 + 1e-6 || qy < c.y0 - 1e-6 || qy > c.y1 + 1e-6) return;
  const dx = qx - _bkPx, dy = qy - _bkPy;
  if (dx * dx + dy * dy > _bkR * _bkR + 1e-6) return;
  const e = (qx - _bkTx) * (qx - _bkTx) + (qy - _bkTy) * (qy - _bkTy);
  if (e < _bkEn) { _bkEn = e; _bkX = qx; _bkY = qy; _bkVar = true; }
}
function balonKisit(b, x, y, o) {
  const p = game.player, c = balonPencere(b), R = BALON.menzil - 0.05;
  _bkPx = p.x; _bkPy = p.y; _bkR = R; _bkTx = x; _bkTy = y; _bkEn = 1e18; _bkVar = false;
  balonKisitAday(x, y);
  balonKisitAday(Math.max(c.x0, Math.min(c.x1, x)), Math.max(c.y0, Math.min(c.y1, y)));
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
  if (d > 1e-6) balonKisitAday(p.x + dx / d * R, p.y + dy / d * R); else balonKisitAday(p.x + R, p.y);
  balonKisitAday(c.x0, c.y0); balonKisitAday(c.x1, c.y0); balonKisitAday(c.x0, c.y1); balonKisitAday(c.x1, c.y1);
  for (let i = 0; i < 2; i++) {
    const X = i ? c.x1 : c.x0, ax = X - p.x;
    if (Math.abs(ax) <= R) { const h = Math.sqrt(R * R - ax * ax); balonKisitAday(X, p.y + h); balonKisitAday(X, p.y - h); }
    const Y = i ? c.y1 : c.y0, ay = Y - p.y;
    if (Math.abs(ay) <= R) { const h = Math.sqrt(R * R - ay * ay); balonKisitAday(p.x + h, Y); balonKisitAday(p.x - h, Y); }
  }
  if (_bkVar) { o.x = _bkX; o.y = _bkY; }
  else { o.x = Math.max(c.x0, Math.min(c.x1, p.x)); o.y = Math.max(c.y0, Math.min(c.y1, p.y)); } // pencere önceliği: pencerenin oyuncuya en yakın noktası
  return o;
}

// Yasak alan: bina (ülke yapısı, nesne, girilebilen ev) ve köprü. Düşüş noktası bunların içinde ya da kenarına bombaR x 0,35'ten yakınsa
// bomba bırakılmaz. Patlama yarıçapının taşması serbesttir; yalnız düşüş noktası yasaktır.
function balonBinaMi(o) { return !!(o && (o.ev || o.anahtar || o.tur === "obje1" || o.tur === "obje2" || o.tur === "bina")); }
function balonKutuYakin(x, y, kx, ky, kw, kh, m2) {
  const dx = Math.max(kx - x, 0, x - (kx + kw)), dy = Math.max(ky - y, 0, y - (ky + kh));
  return dx * dx + dy * dy < m2;
}
function balonYasakMi(x, y, pay) { // pay (px) verilirse o kenar payı, yoksa bombaR × yasakPay
  const m = pay === undefined ? BALON.bombaR * BALON.yasakPay : pay, m2 = m * m;
  const W = game.walls;
  if (W) for (let i = 0; i < W.length; i++) { const o = W[i]; if (balonBinaMi(o) && balonKutuYakin(x, y, o.x, o.y, o.w, o.h, m2)) return true; }
  const ev = game.ev;
  if (ev && ev.w > 0 && balonKutuYakin(x, y, ev.x, ev.y, ev.w, ev.h, m2)) return true;
  const K = game.kopruler;
  if (K) {
    const yar = (typeof KOPRU === "object" && KOPRU ? KOPRU.kalin : 56) / 2;
    for (let i = 0; i < K.length; i++) {
      const k = K[i];
      if (!k) continue;
      let kx, ky, kw, kh;
      if (k.su && k.su.gecit && typeof yolculukKopruKutu === "function" && typeof yolculukKopruTabloAnahtari === "function") {
        const q = yolculukKopruKutu(yolculukKopruTabloAnahtari(), (k.a + k.b) / 2, k.c); kx = q.x; ky = q.y; kw = q.w; kh = q.h;
      } else if (k.yatay) { kx = k.a; ky = k.c - yar; kw = k.b - k.a; kh = 2 * yar; } else { kx = k.c - yar; ky = k.a; kw = 2 * yar; kh = k.b - k.a; }
      if (balonKutuYakin(x, y, kx, ky, kw, kh, m2)) return true;
    }
  }
  return false;
}
// (x, y)'ye en yakın serbest (yasak olmayan) ve sınırlar içindeki nokta; yoksa false. Sonuç _balonKs'e yazılır.
function balonSerbestNokta(b, x, y) {
  balonKisit(b, x, y, _balonKs);
  if (!balonYasakMi(_balonKs.x, _balonKs.y)) return true;
  for (let r = 1; r <= 8; r++) {
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6 + r * 0.5;
      balonKisit(b, x + Math.cos(a) * r * 30, y + Math.sin(a) * r * 30, _balonKs);
      if (!balonYasakMi(_balonKs.x, _balonKs.y)) return true;
    }
  }
  return false;
}

// Bomba sayısı (BAL2 kuralı): 12; görünürde >= 10 hayalet 13, >= 20 hayalet 14.
function balonGorunenSay() {
  let n = 0;
  for (const g of game.ghosts) {
    if (!(g.hp > 0) || g.cikis > 0) continue;
    if (typeof gorunurPencereDisi === "function" && gorunurPencereDisi(g.x, g.y, 60)) continue;
    n++;
  }
  return n;
}
function balonBombaSayisi() { const n = balonGorunenSay(); return Math.min(BALON.bomba, BALON.bombaEnaz + (n >= 20 ? 2 : n >= 10 ? 1 : 0)); }

const _balonAday = [], _balonAdP = [], _balonAdKull = [];
function balonHayaletGecerli(g) { return !!g && g.hp > 0 && !(g.cikis > 0) && !(typeof gorunurPencereDisi === "function" && gorunurPencereDisi(g.x, g.y, 60)); }
// BAL5: (x, y) hayaletine atılacak bombanın iniş noktası: hayaletin kendisi, bina/köprü yasağındaysa en yakın serbest nokta
// (en çok hayaletYakin px); yoksa false. Sonuç _balonIn.
const _balonIn = { x: 0, y: 0 };
function balonInisNokta(x, y) {
  _balonIn.x = x; _balonIn.y = y;
  if (!balonYasakMi(x, y)) return true;
  for (let r = 30; r <= BALON.hayaletYakin; r += 30) for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6;
    _balonIn.x = x + Math.cos(a) * r; _balonIn.y = y + Math.sin(a) * r;
    if (!balonYasakMi(_balonIn.x, _balonIn.y)) return true;
  }
  return false;
}
function balonHedefeYonel(b, g) { // balonun gideceği yer: hedefin üstü (menzil ve pencereye kıstırılmış)
  _balonSecim = true; balonKisit(b, g.x, g.y, _balonKs); _balonSecim = false;
  b.hx = _balonKs.x; b.hy = _balonKs.y;
}
// Hedef seçimi (BAL5): görüşteki canlı hayaletler. Puan = patlama alanındaki hayalet sayısı (boss bossAgirlik) + oyuncuya yakınlık
// (tehditR içinde +2'ye kadar); havadaki ya da az önce patlayan bombaların yakını yarıya iner. En yüksek puanın %75'ini geçenler
// içinde balona en yakın olan seçilir.
function balonHedefSec(b) {
  const R = BALON.bombaR * 0.9, R2 = R * R, yR2 = (BALON.bombaR * 0.5) * (BALON.bombaR * 0.5), p = game.player;
  _balonAday.length = 0;
  for (const g of game.ghosts) if (balonHayaletGecerli(g) && g !== b.kara) _balonAday.push(g);
  const sayi = Math.min(_balonAday.length, BALON.adayEnCok);
  let en = 0;
  for (let i = 0; i < sayi; i++) {
    const g = _balonAday[i];
    let puan = 0;
    for (const h of _balonAday) { const dx = h.x - g.x, dy = h.y - g.y; if (dx * dx + dy * dy <= R2) puan += h.isBoss ? BALON.bossAgirlik : 1; }
    puan += 2 * Math.max(0, 1 - Math.hypot(g.x - p.x, g.y - p.y) / BALON.tehditR);
    for (const bm of b.bomba) if (bm.durum === 1 || (bm.durum === 2 && !g.isBoss)) { const dx = bm.x - g.x, dy = bm.y - g.y; if (dx * dx + dy * dy < yR2) puan *= 0.5; }
    _balonAdP[i] = puan; _balonAdKull[i] = 1;
    if (puan > en) en = puan;
  }
  for (let tur = 0; tur < sayi; tur++) {
    let enIyi = -1, enD = 1e18;
    for (let i = 0; i < sayi; i++) {
      if (!_balonAdKull[i] || _balonAdP[i] < en * 0.75) continue;
      const dx = _balonAday[i].x - b.x, dy = _balonAday[i].y - b.y, d = dx * dx + dy * dy;
      if (d < enD) { enD = d; enIyi = i; }
    }
    if (enIyi < 0) { // bu puandakilerin hepsine yol kapalı: kalanların en iyisine in
      en = 0; for (let i = 0; i < sayi; i++) if (_balonAdKull[i] && _balonAdP[i] > en) en = _balonAdP[i];
      if (!(en > 0)) break;
      continue;
    }
    _balonAdKull[enIyi] = 0;
    const g = _balonAday[enIyi];
    if (!balonInisNokta(g.x, g.y)) continue; // bina/köprü yüzünden vurulamıyor: sıradaki
    b.hg = g; b.kilitT = 0; balonHedefeYonel(b, g);
    return true;
  }
  return false;
}
// BAL5: havadaki bomba hedefini izler; hedef öldüyse yakındaki en yakın hayalete döner
function balonBombaGudum(bm) {
  if (bm.t > BALON.dusus * BALON.guduPay) return;
  if (!balonHayaletGecerli(bm.g)) {
    let en = BALON.gudumAra * BALON.gudumAra; bm.g = null;
    for (const g of game.ghosts) { if (!balonHayaletGecerli(g)) continue; const dx = g.x - bm.x, dy = g.y - bm.y, d = dx * dx + dy * dy; if (d < en) { en = d; bm.g = g; } }
  }
  if (bm.g && balonInisNokta(bm.g.x, bm.g.y)) { bm.x = _balonIn.x; bm.y = _balonIn.y; }
}

// Hayalet yokken oyuncu çevresinde yavaş yörünge (BALON.yorunge px yarıçap, ~1 rad/sn; hedef balonun biraz önünde); bomba atılmaz
function balonYorungeHedef(b) {
  const p = game.player, a = b.yor + 0.6;
  if (!balonSerbestNokta(b, p.x + Math.cos(a) * BALON.yorunge, p.y + Math.sin(a) * BALON.yorunge)) { b.hx = p.x; b.hy = p.y; return; }
  b.hx = _balonKs.x; b.hy = _balonKs.y;
}

// Kurulum: oyuncunun YAKININDA belirir (ekran dışından değil); bombalar önceden ayrılır (kare başına nesne yok)
function balonKur(px, py, aci) {
  const n = balonBombaSayisi();
  const bomba = [];
  for (let i = 0; i < n; i++) bomba.push({ x: 0, y: 0, sx: 0, sy: 0, g: null, s: i, t: 0, durum: 0, dusus: 0, don: 0, irt: BALON.irtifa }); // durum 0 bekler, 1 düşüyor, 2 patladı, 3 atlandı (serbest nokta yok)
  const b = {
    oyuncu: game.player, t: 0, ft: 0, faz: 0, n, bomba, sesSay: 0,
    x: px - Math.cos(aci) * 60, y: py - Math.sin(aci) * 60, vx: 0, vy: 0, hx: px, hy: py, hedefT: 0, yor: aci + Math.PI,
    hg: null, kara: null, karaT: 0, kilitT: 0, say: 0, sonDus: 0, gorevT: 0, atlanan: 0, yon: Math.cos(aci) < 0 ? -1 : 1,
    olcek: 0.7, alfa: 0, ek: 60, sallan: 0, irtBaz: BALON.irtifa, irtifa: BALON.irtifa + 60, tohum: Math.floor(Math.abs(px * 7 + py * 13)) % 100000,
    vurulan: 0, oldu: 0,
  };
  balonKisit(b, b.x, b.y, _balonKs); b.x = _balonKs.x; b.y = _balonKs.y;
  return b;
}

function balonKullan() {
  if (!game || !game.player || !game.running || game.paused || game.player.dead || game.evPerde) return false;
  if (!balonSahipMi()) return false;
  balonBayatTemizle();
  if (_balon) return false;
  if (balonSarjKalan() > 0) {
    if (typeof showToast === "function") showToast(t("⏳ Balon {sn} sonra hazır", { sn: balonSureYazi(balonSarjKalan()) }));
    return false;
  }
  const p = game.player;
  _balon = balonKur(p.x, p.y, typeof p.facing === "number" ? p.facing : 0);
  save.balonSarj = BALON.sarj;
  _balonHazirDuyuruldu = false;
  try { persistSave(); } catch (_) { /* depolama kapalı */ }
  if (typeof showToast === "function") showToast(t("🎈 Bombardıman balonu geliyor!"));
  if (typeof audio === "object" && typeof audio.unlock === "function") audio.unlock();
  balonDugmeYaz(true);
  return true;
}

function balonSureYazi(sn) {
  const s = Math.ceil(sn);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// Bir bombanın patlaması: hasar + saçılma + mevcut kodla çizilen patlama (aePatlamaEkle)
function balonBombaPatlat(bm) {
  const x = bm.x, y = bm.y, r = BALON.bombaR, r2 = r * r;
  const istemci = online.mode === "client";
  const bossTavan = (g) => g.maxHp * BALON.bossOran / BALON.bomba;
  let vurulan = 0;
  for (const g of game.ghosts) {
    if (!(g.hp > 0)) continue;
    const dx = g.x - x, dy = g.y - y;
    if (dx * dx + dy * dy >= r2) continue;
    vurulan++;
    if (istemci) { online.vurduklarim.set(g._idx, performance.now()); }
    else g.hp -= bossHasarSinirla(g, g.isBoss ? Math.min(BALON.hasar, bossTavan(g)) : BALON.hasar);
  }
  if (istemci) online.pendingEvents.push({ type: "areaDmg", x: Math.round(x), y: Math.round(y), r, dmg: BALON.hasar, by: online.uid });
  else if (typeof hayaletItmeUygula === "function") hayaletItmeUygula(x, y, r, "balon"); // BAL2: dönerek, sekerek saçılma; boss itilmez
  if (_balon) _balon.vurulan += vurulan;
  game.effects.push({ type: "boom", x, y, r: 0, rMax: r, life: 0.55, maxLife: 0.55 }); // kare yokken ateş yedeği
  if (typeof aePatlamaEkle === "function") aePatlamaEkle(x, y, r, "balon", true);
  // Saçılma kıvılcımları: tohumlu açı (Math.random yok); 12-14 bomba art arda: parçacık bütçesi için az
  const rnd = balonMulberry(((bm.s | 0) * 31 + (x | 0) * 7 + (y | 0)) | 0);
  for (let i = 0; i < 8; i++) {
    const a = rnd() * Math.PI * 2, sp = 110 + rnd() * 150;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55, color: "#fb923c" });
  }
  if (vurulan > 0 && typeof showFloat === "function") showFloat(`🎈 ${vurulan}`, x, y - 36);
  if (typeof navigator !== "undefined" && !(_balon && _balon.sesSay % BALON.sesAralik)) navigator.vibrate?.(40);
  // Ses: her sesAralik patlamadan biri tam, aradakiler kısık (aynı anda çok ses sınırına takılmasın)
  const tam = !_balon || _balon.sesSay % BALON.sesAralik === 0;
  if (_balon) _balon.sesSay++;
  if (typeof audio === "object" && typeof audio.bomba === "function") audio.bomba(tam ? 1 : BALON.sesKisik, BALON.sesPerde); else if (typeof audio === "object" && audio.bossDie) audio.bossDie();
}

// Otomatik kalkış (BAL3; ayar yok, her zaman açık, düğme elle kullanım için kalır): balon hazırken (satın alınmış, şarj bitmiş) görüşte ve
// menzilde (200 + 40 px) en az 3 canlı hayalet ya da bir boss varsa balonKullan() çağrılır (toast ve ses orada). Oyuncu ölüyken (seyirci
// dahil), duraklatmada, ev perdesinde kalkmaz. Çevrimiçi istemci de kendi balonunu kullanır (areaDmg olayı balonBombaPatlat'ta).
function balonOtoKalkis() {
  if (!game || !game.player || !game.running || game.paused || game.player.dead || game.evPerde) return;
  if (!balonHazirMi()) return;
  const p = game.player, R = BALON.menzil + BALON.hayaletYakin, R2 = R * R;
  let n = 0, boss = false;
  for (const g of game.ghosts) {
    if (!(g.hp > 0) || g.cikis > 0) continue;
    if (typeof gorunurPencereDisi === "function" && gorunurPencereDisi(g.x, g.y, 60)) continue;
    const dx = g.x - p.x, dy = g.y - p.y;
    if (dx * dx + dy * dy > R2) continue;
    n++; if (g.isBoss) boss = true;
  }
  if (n >= BALON.otoHayalet || boss) balonKullan();
}

// Dümenleme (BAL3): hedef saniyede birkaç kez seçilir (her karede değil); hız en çok BALON.hiz, ivme sınırlı: dönüşler yumuşak.
// Giriş ve çıkış ekran dışından değil: oyuncunun yakınında büyüyüp belirir (BALON.giris sn), yerinde yükselip solar (BALON.cikis sn).
// İrtifa: hedef pencerenin üst yarısındaysa (balon gövdesi pencere dışına taşmasın diye yer izdüşümü aşağıda kalıyordu) balon alçalır,
// yer izdüşümü yukarı çıkabilir; hedef yokken ya da altındayken normal irtifaya döner.
function balonIrtifaGuncelle(b, dt) {
  let ist = BALON.irtifa;
  if (b.hg && b.faz === 1) {
    const cam = game.camera;
    balonOlcu(_balonOl);
    const taban = cam.y + BALON.pay + _balonOl.ust * b.olcek + BALON.kutuPay; // b.y >= taban + irtifa (sallanma payı 8 dahil)
    ist = Math.max(BALON.irtifaMin, Math.min(BALON.irtifa, b.hy - taban - 9));
  }
  const fark = ist - b.irtBaz, adim = BALON.irtifaHiz * dt;
  b.irtBaz += Math.abs(fark) <= adim ? fark : (fark > 0 ? adim : -adim);
}
function balonDumenle(b, dt) {
  b.hedefT -= dt;
  b.yor += dt * BALON.yorungeHiz;
  if (b.karaT > 0) { b.karaT -= dt; if (b.karaT <= 0) b.kara = null; }
  if (b.hg) { // kilitli hedef: bomba düşene kadar değişmez; ölürse / görüşten çıkarsa / yetişilemezse sıradakine geçilir
    b.kilitT += dt;
    if (!balonHayaletGecerli(b.hg)) b.hg = null;
    else if (b.kilitT > BALON.hedefEnCok) { b.kara = b.hg; b.karaT = 3; b.hg = null; }
    else if (b.hedefT <= 0) { b.hedefT = BALON.hedefAralik; if (balonInisNokta(b.hg.x, b.hg.y)) balonHedefeYonel(b, b.hg); else b.hg = null; } // hayalet yürüdü: nokta izler
  }
  if (!b.hg && b.hedefT <= 0) {
    b.hedefT = BALON.hedefAralik;
    if (!balonHedefSec(b)) balonYorungeHedef(b);
  }
  const dx = b.hx - b.x, dy = b.hy - b.y, d = Math.hypot(dx, dy);
  let wx = 0, wy = 0;
  if (b.faz < 2 && d > 1) { const sp = Math.min(BALON.hiz, d * BALON.varis); wx = dx / d * sp; wy = dy / d * sp; }
  let ax = wx - b.vx, ay = wy - b.vy;
  const am = Math.hypot(ax, ay), lim = BALON.ivme * dt;
  if (am > lim) { ax *= lim / am; ay *= lim / am; }
  b.vx += ax; b.vy += ay;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (Math.abs(b.vx) > 12) b.yon = b.vx < 0 ? -1 : 1;
}

// Sınırlar (ihlal edilemez): menzil dairesi + pencere. Kare sonunda, oyuncu ve kamera güncellendikten SONRA da çağrılır (game.js update sonu).
function balonSikistir() {
  const b = _balon;
  if (!b || !game || !game.player || b.oyuncu !== game.player) return;
  balonKisit(b, b.x, b.y, _balonKs);
  const dx = _balonKs.x - b.x, dy = _balonKs.y - b.y;
  if (dx * dx + dy * dy < 1e-8) return;
  const dt = b.dt > 0 ? b.dt : 1 / 60;
  b.x = _balonKs.x; b.y = _balonKs.y;
  b.vx += dx / dt; b.vy += dy / dt; // sınırın ittiği yönde hız sönsün
  const v = Math.hypot(b.vx, b.vy), vm = BALON.hiz * 1.5;
  if (v > vm) { b.vx *= vm / v; b.vy *= vm / v; }
}

// Her kare (update): uçuşu ilerletir, bombaları bırakır/patlatır, şarjı sayar. Duraklatmada update çağrılmaz: şarj durur.
function balonGuncelle(dt) {
  if (!game || !game.player) return;
  balonBayatTemizle();
  if (!balonSahipMi()) return;
  if (_balon) {
    const b = _balon;
    b.t += dt; b.ft += dt; b.dt = dt;
    const az = typeof aeAzHareket === "function" && aeAzHareket();
    if (b.faz === 0 && b.ft >= BALON.giris) { b.faz = 1; b.ft = 0; b.sonDus = 0; }
    let u = 1;
    if (b.faz === 0) u = Math.min(1, b.ft / BALON.giris);
    else if (b.faz === 2) u = Math.max(0, 1 - b.ft / BALON.cikis);
    u = u * u * (3 - 2 * u); // yumuşak geçiş
    b.olcek = 0.7 + 0.3 * u; b.alfa = u; b.ek = 60 * (1 - u);
    b.sallan = az ? 0 : Math.sin(b.t * 5.2) * 0.07;
    balonIrtifaGuncelle(b, dt);
    b.irtifa = b.irtBaz + (az ? 0 : Math.sin(b.t * 3.1) * 7) + b.ek;
    balonDumenle(b, dt);
    balonSikistir();
    if (b.faz === 1) {
      b.gorevT += dt;
      b.sonDus += dt;
      if (b.say < b.n) {
        const bm = b.bomba[b.say];
        // Süre dolunca atılmamış bombalar iptal: nominal görev süresi (hedef yoksa), hedef varken en çok gorevEnCok
        if (b.gorevT >= BALON.gorevEnCok || (b.gorevT >= BALON.gorevSure && !b.hg)) {
          for (let i = b.say; i < b.n; i++) b.bomba[i].durum = 3;
          b.atlanan += b.n - b.say; b.say = b.n;
        } else if (b.hg && b.sonDus >= BALON.aralikEnaz && Math.hypot(b.x - b.hg.x, b.y - b.hg.y) <= BALON.atis && balonInisNokta(b.hg.x, b.hg.y)) {
          bm.x = _balonIn.x; bm.y = _balonIn.y; bm.sx = b.x; bm.sy = b.y; bm.g = b.hg; bm.irt = b.irtifa - b.ek; bm.durum = 1; bm.t = 0; b.say++; b.sonDus = 0;
          if (typeof agEfekt === "function") agEfekt("b", bm.x, bm.y, bm.irt); // FXA1: öbür oyuncular da düşen bombayı görür
          b.hg = null; b.hedefT = 0; // bomba atıldı: kilit açılır, sıradaki hedef seçilir
          if (typeof audio === "object" && typeof audio.bombaDus === "function") audio.bombaDus(1, BALON.sesDusPerde); // SFX3: düşüş ıslığı (aynı anda en çok 3, ses-sentez.js)
        }
      }
    }
    for (const bm of b.bomba) if (bm.durum === 1) { bm.t += dt; balonBombaGudum(bm); if (bm.t >= BALON.dusus) { bm.durum = 2; balonBombaPatlat(bm); } }
    if (b.faz === 1 && b.say >= b.n) {
      let bitti = true;
      for (const m of b.bomba) if (m.durum === 0 || m.durum === 1) bitti = false;
      if (bitti) { b.faz = 2; b.ft = 0; } // son bomba patladı: çıkış başlar
    } else if (b.faz === 2 && b.ft >= BALON.cikis) _balon = null;
  }
  if ((save.balonSarj || 0) > 0) { // şarj kullanım anından başlar ve oyun süresiyle işler (balon uçarken de)
    save.balonSarj = Math.max(0, save.balonSarj - dt);
    _balonKayitSay += dt;
    if (save.balonSarj <= 0) {
      _balonKayitSay = 0;
      try { persistSave(); } catch (_) {}
      if (!_balonHazirDuyuruldu) { _balonHazirDuyuruldu = true; if (typeof showToast === "function") showToast(t("🎈 Balon hazır!")); }
    } else if (_balonKayitSay >= BALON.kayitAralik) {
      _balonKayitSay = 0;
      try { persistSave(); } catch (_) {}
    }
  }
  if (!_balon) balonOtoKalkis(); // BAL3: şarj dolunca ve menzilde yeterli hayalet varken kendiliğinden kalkar
  balonDugmeYaz(false);
}

// ---- HUD düğmesi (#balon-btn): yalnız satın alınınca görünür; şarj halkası + geri sayım; saniyede bir yazılır ----
function balonDugmeYaz(zorla) {
  const el = document.getElementById("balon-btn");
  if (!el) return;
  const goster = balonSahipMi() && !!game && !!game.running && !!game.player && !game.player.dead;
  const kalan = balonSarjKalan();
  const anahtar = (goster ? "1" : "0") + "|" + (_balon ? "u" : Math.ceil(kalan));
  if (!zorla && anahtar === _balonSonYazi) return;
  _balonSonYazi = anahtar;
  el.style.display = goster ? "" : "none";
  if (!goster) return;
  const sarjda = _balon || kalan > 0;
  el.classList.toggle("sarjda", !!sarjda);
  el.classList.toggle("hazir", !sarjda);
  el.classList.toggle("ucuyor", !!_balon);
  el.style.setProperty("--p", _balon ? "1" : String(Math.max(0, Math.min(1, 1 - kalan / BALON.sarj))));
  const yz = el.querySelector(".balon-sure");
  if (yz) yz.textContent = _balon ? "" : (kalan > 0 ? balonSureYazi(kalan) : "");
  el.setAttribute("aria-disabled", sarjda ? "true" : "false");
  balonDugmeKonumla();
}

// Düğme, ana eylem düğmesinin (#inv-btn) yay çubuğunun dışında, solunda-üstünde durur; ekrana sığdırılır (RTL'de aynalanır)
function balonDugmeKonumla() {
  const el = document.getElementById("balon-btn"), inv = document.getElementById("inv-btn");
  if (!el || !inv || el.style.display === "none") return;
  const ir = inv.getBoundingClientRect();
  if (ir.width === 0) return;
  const bar = document.getElementById("weapon-bar");
  const boy = (bar && parseFloat(getComputedStyle(bar).getPropertyValue("--kn-slot"))) || 47;
  const rtl = typeof dugmeAyna === "function" ? dugmeAyna() : getComputedStyle(document.documentElement).direction === "rtl"; // DUG1: true = yay sağa açılır
  const cx = ir.left + ir.width / 2, cy = ir.top + ir.height / 2;
  const bo = boy * (typeof dugmeOlcek === "function" ? dugmeOlcek() : 1); // DUG1
  const yaricap = Math.max(bo * 1.8, ir.width / 2 + bo / 2 + 10) + bo + 8; // yayın bir halka dışı
  const aci = (rtl ? 180 - 198 : 198) * Math.PI / 180; // RTL'de yalnız x aynalanır
  const w = window.innerWidth, h = window.innerHeight, sz = typeof dugmeBoy === "function" ? dugmeBoy("balon") : boy + 6;
  if (typeof dugmeSatir === "function" && dugmeSatir("balon", [el])) return; // DUG1: özel yerleşim
  let x = cx + Math.cos(aci) * yaricap, y = cy + Math.sin(aci) * yaricap;
  x = Math.max(sz / 2 + 4, Math.min(w - sz / 2 - 4, x)); y = Math.max(sz / 2 + 4, Math.min(h - sz / 2 - 4, y));
  el.style.setProperty("--bd", sz + "px");
  el.style.left = Math.round(x - sz / 2) + "px";
  el.style.top = Math.round(y - sz / 2) + "px";
}

function balonDugmeKur() {
  const el = document.getElementById("balon-btn");
  if (!el || el._balonKurulu) return;
  el._balonKurulu = true;
  const ad = typeof t === "function" ? t("Bombardıman Balonu") : "Bombardıman Balonu";
  el.setAttribute("aria-label", ad); el.title = ad;
  const ik = el.querySelector(".balon-ikon");
  if (ik) ik.innerHTML = typeof uiSimgeHTML === "function" ? uiSimgeHTML("balon-simge", "🎈", ad) : "🎈";
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); }); // joystick/nişan başlamasın
  el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); balonKullan(); });
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", balonDugmeKur); else balonDugmeKur();
  // Sayfa kapanırken ya da arka plana geçerken kalan şarj kayda yazılır
  const yaz = () => { try { if (balonSahipMi()) persistSave(); } catch (_) {} };
  window.addEventListener("pagehide", yaz);
  document.addEventListener("visibilitychange", () => { if (document.hidden) yaz(); });
  window.addEventListener("resize", () => balonDugmeYaz(true));
}

// ---- Çizim ----
// Yer gölgesi (varlıkların altında): balonun yere izdüşümü + düşmekte olan bombaların hedef halkası
// FXA1: öbür oyuncuların balonları da (ag-efekt.js fxUzakBalonlar) aynı çizimle
function balonZeminCiz(ctx) {
  if (_balon) _balonZeminCizB(ctx, _balon);
  if (typeof fxUzakBalonlar === "function") for (const b of fxUzakBalonlar()) _balonZeminCizB(ctx, b);
}
function _balonZeminCizB(ctx, b) {
  const cam = game.camera;
  if (b.x < cam.x - 200 || b.x > cam.x + game.W + 200 || b.y < cam.y - 200 || b.y > cam.y + game.H + 200) return;
  ctx.save();
  ctx.globalAlpha = 0.22 * b.alfa; // BAL3: giriş/çıkışta gölge de belirir/solar ve balonla birlikte küçülür
  ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 50 * b.olcek, 17 * b.olcek, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  for (const bm of b.bomba) {
    if (bm.durum !== 1) continue;
    const k = bm.t / BALON.dusus;
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.4 * k;
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bm.x, bm.y, BALON.bombaR * (1 - 0.15 * k), 0, Math.PI * 2); ctx.stroke(); // düşeceği yer (okunur uyarı)
    ctx.restore();
  }
}

// BAL4: balonun ekrandaki kutusu (gövde + sepet, ölçekli) ile bir karakterin gövde kutusu (ayak noktasından ~70 px yukarı)
// kesişiyor mu. Karakterler: oyuncu, öbür oyuncular, botlar.
function balonAltindaKarakter(bx, by, olcek, GW, GH, SH) {
  const x0 = bx - GW / 2 * olcek, x1 = bx + GW / 2 * olcek;
  const y0 = by + (-GH - SH * 0.55 + 10) * olcek, y1 = by + SH * 0.45 * olcek;
  const ic = (c) => c && !c.dead && Number.isFinite(c.x) && Number.isFinite(c.y) &&
    c.x + 22 > x0 && c.x - 22 < x1 && c.y + 8 > y0 && c.y - 70 < y1;
  if (ic(game.player) || ic(game.bot) || ic(game.bot2)) return true;
  if (typeof online !== "undefined" && online.mode && online.remotePlayers) {
    for (const k in online.remotePlayers) if (ic(online.remotePlayers[k])) return true;
  }
  return false;
}

// Balon, sepet, pervane ve düşen bombalar (her şeyin üstünde; BAL4: karakterlerden sonra çizilir)
function balonUstCiz(ctx) {
  if (_balon) _balonUstCizB(ctx, _balon);
  if (typeof online !== "undefined" && online && online.mode && online.remotePlayers) {
    for (const rp of Object.values(online.remotePlayers)) if (rp && rp._balon) _balonUstCizB(ctx, rp._balon);
  }
}
function _balonUstCizB(ctx, b) {
  const cam = game.camera;
  const yerde = b.x > cam.x - 220 && b.x < cam.x + game.W + 220 && b.y - b.irtifa > cam.y - 320 && b.y - b.irtifa < cam.y + game.H + 220;
  // Düşen bombalar: yukarıdan (balon yüksekliği) yere, küçülerek ve hafif dönerek
  const gB = typeof gorsel === "function" ? gorsel("balon-bomba") : null;
  for (const bm of b.bomba) {
    if (bm.durum !== 1) continue;
    const k = Math.min(1, bm.t / BALON.dusus), e = k * k; // yerçekimi: hızlanarak
    const gx = bm.sx === undefined ? bm.x : bm.sx + (bm.x - bm.sx) * k, gy = bm.sy === undefined ? bm.y : bm.sy + (bm.y - bm.sy) * k; // BAL5: balondan hedefe süzülür (uzak balonda düz düşer)
    const yy = gy - bm.irt * (1 - e), olcek = 1 - 0.55 * e, dn = (bm.s % 7 - 3.5) * 0.05 + k * 0.9 * (bm.s % 2 ? 1 : -1);
    ctx.save();
    ctx.translate(gx, yy); ctx.rotate(dn); ctx.scale(olcek, olcek);
    if (gB) { const w = 30, h = w * gB.naturalHeight / gB.naturalWidth; ctx.drawImage(gB, -w / 2, -h / 2, w, h); }
    else { ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); } // resim yüklenemezse yedek
    ctx.restore();
  }
  if (!yerde) return;
  const gG = gorsel("balon-govde"), gS = gorsel("balon-sepet"), gP = gorsel("balon-pervane");
  const bx = b.x, by = b.y - b.irtifa, yon = b.yon;
  // Sepet ve gövde, sepetin tutunma noktasından (üst orta) hafifçe sallanır
  const SW = 58, SH = gS ? SW * gS.naturalHeight / gS.naturalWidth : 54;
  const GW = 118, GH = gG ? GW * gG.naturalHeight / gG.naturalWidth : 150;
  // BAL4 (5 Aralık 2026, kullanıcı: "uçan balonun altına karakter girince balon hafif saydamlaşsın, abartmadan; karakterin orada
  // olduğu anlaşılsın"): balon artık karakterlerin üstünde çizilir (game.js draw sonu); altında bir karakter varsa 0,25 sn'de
  // BALON.ortuAlfa'ya iner, çıkınca geri döner.
  const ortu = balonAltindaKarakter(bx, by, b.olcek, GW, GH, SH);
  const simdi = performance.now(), adim = Math.min(0.1, Math.max(0, (simdi - (b._ortuT || simdi)) / 1000));
  b._ortuT = simdi;
  const hedefA = ortu ? BALON.ortuAlfa : 1;
  if (b.ortuA === undefined) b.ortuA = hedefA;
  b.ortuA += Math.sign(hedefA - b.ortuA) * Math.min(Math.abs(hedefA - b.ortuA), adim * (1 - BALON.ortuAlfa) / 0.25);
  ctx.save();
  ctx.globalAlpha *= b.alfa * b.ortuA; // BAL3: giriş/çıkışta belirme ve solma; BAL4: altındaki karakter görünsün
  ctx.translate(bx, by);
  ctx.scale(b.olcek, b.olcek); // BAL3: giriş/çıkışta büyüme ve küçülme (tutunma noktası etrafında; kutu hesabı aynı ölçüyle)
  if (yon < 0) ctx.scale(-1, 1); // sola uçarken aynalanır
  ctx.rotate(b.sallan);
  // gövde: sepetin üstünde; sepet gövdenin boynuna iplerle asılı
  if (gG) ctx.drawImage(gG, -GW / 2, -GH - SH * 0.55 + 10, GW, GH);
  else { ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.ellipse(0, -90, 62, 76, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.save();
  ctx.translate(0, -SH * 0.55); ctx.rotate(-b.sallan * 1.8); // sepet gövdeden ters yönde biraz daha sallanır
  if (gS) ctx.drawImage(gS, -SW / 2, 0, SW, SH);
  else { ctx.fillStyle = "#b45309"; ctx.fillRect(-26, 0, 52, 40); }
  // pervane: sepetin arka yanında, hızla döner (az harekette de döner: balonu canlı gösterir, ekranı sarsmaz)
  const PW = 32, px = -SW * 0.62, py = SH * 0.45;
  ctx.translate(px, py); ctx.rotate(b.t * 18);
  if (gP) ctx.drawImage(gP, -PW / 2, -PW / 2, PW, PW);
  else { ctx.strokeStyle = "#a16207"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
