/* ============================================================
   HAYALET AVCILARI — DÜNYA TURU MÜZİĞİ (3.14.0)
   Ülkeye varışta kısa teaser, ardından bölüm boyunca başa saran döngü (Web Audio: loop, loopStart, loopEnd; ek yeri
   kesim hattında hazırlanmıştır). game.js'teki audio motorunu kullanır: audio.ctx, audio.enabled, audio.volumes.muzik.
   Ses grafiği: her kaynak kendi kazancıyla (açılış, söndürme) tek ana kazanca girer; ana kazanç = ses kapalı ya da
   duraklatıldıysa 0, değilse Müzik kaydırıcısı. Çözülmüş tamponlar ülke koduyla, en çok iki ülke önbellekte.
   Tasarım: docs/superpowers/specs/2026-10-24-hayalet-ulke-muzikleri-design.md §3, §8
   ulke-muzikleri.js'ten sonra, game.js'ten önce yüklenir.
   ============================================================ */

const MUZIK_KESME = 0.05;        // yeni müzik başlarken eskisi bu kadar sürede kesilir
const MUZIK_DONGU_ONCE = 0.2;    // döngü teaser bitmeden bu kadar önce başlar…
const MUZIK_DONGU_ACILIS = 0.4;  // …ve bu sürede açılır
const MUZIK_YEDEK_ACILIS = 1;    // teaser yoksa (ya da 1,5 sn'de çözülemediyse) döngünün açılışı
const MUZIK_GIRIS_BEKLE = 1500;  // teaser'ın çözülmesi için en çok beklenen süre (ms)
const MUZIK_ONCEDEN_MS = 5000;   // bölüm başladıktan sonra sıradaki ülkenin teaser'ı çözülür
const MUZIK_ONBELLEK = 2;        // en çok iki ülkenin (sürümün) tamponları
const MUZIK_SURUM_ANAHTAR = "hayaletAvcilariMuzikSurum"; // localStorage: { KOD: son çalınan sürüm (1 ya da 2) }
// MUZ2 (5 Aralık 2026, kullanıcı: "Tamamı çalsın"): sürümün tam parçası (ULKE_MUZIKLERI … tam) varsa teaser + döngü yerine
// parçanın tamamı baştan sona çalar, biterken ülkenin öteki sürümüne geçilir (KL'de dört sürüm sırayla). Tam parça
// HTMLAudioElement ile akıtılır (createMediaElementSource): 3 dakikalık parça çözülse ~69 MB PCM tutardı. Dosya yoksa,
// açılmazsa ya da 6 sn'de başlamazsa eski yol (giriş + döngü) çalar; bozuk adres oturum boyunca bir daha denenmez.
const MUZIK_TAM_ACILIS = 0.6;    // tam parça başlarken açılış (sn)
const MUZIK_TAM_GECIS = 1.0;     // parça biterken öteki sürüme çapraz geçiş (sn)
const MUZIK_TAM_BEKLE = 6000;    // tam parçanın çalmaya başlaması için en çok beklenen süre (ms)
const MUZIK_TAM_ONCEDEN = 8;     // parçanın bitmesine bu kadar kala sıradaki sürüm yüklenmeye başlar (sn)

// GL4 web sürümü (6 Aralık 2026): Safari'nin eski sürümleri Ogg Opus çalamaz. Web paketinde (araclar/web_paketi.py) her
// muzik/*.ogg'un yanında AAC .m4a kopyası durur; tarayıcı Opus'u çalamıyorsa .m4a istenir. Android paketinde kopya yok
// (WebView Opus çalar, boyut bütçesi). Ses efektleri zaten .m4a.
const MUZIK_OPUS = (() => {
  try { return typeof Audio === "function" && new Audio().canPlayType('audio/ogg; codecs="opus"') !== ""; } catch (_) { return true; }
})();
function muzikAdres(url) { return !MUZIK_OPUS && /\.ogg$/.test(url) ? url.replace(/\.ogg$/, ".m4a") : url; }

const muzik = {
  ana: null,               // ana kazanç düğümü
  onbellek: new Map(),     // anahtar (eski biçimde kod, sürümlüde "KOD-1" / "KOD-2") → { giris: { url, soz }, dongu: { url, soz } }
  secili: new Map(),       // kod → önceden seçilmiş sürüm (1 tabanlı); sıradaki ülke hazırlanırken konur, başlatmada tüketilir
  kaynaklar: new Set(),    // çalan (ya da başlaması planlanmış) { src, kazanc }
  no: 0,                   // her başlatma ve söndürme yeni numara alır: geç biten çözme eski müziği başlatmaz
  kod: null,
  surum: 0,                // çalan sürüm (1 tabanlı; eski biçimde 0)
  calan: null,             // "giris" | "dongu" | "tam" | null
  donguBas: null,          // döngünün başlayacağı ses bağlamı zamanı (teaser'dan geçiş)
  dongu: null,             // döngü kaynağı
  duraklatildi: false,
  onceden: 0,              // sıradaki ülkeyi hazırlama zamanlayıcısı
  uyarilan: new Set(),     // dosya hatası her kod için bir kez yazılır
  tam: null,               // çalan tam parça kaynağı (MUZ2)
  tamHazir: null,          // önceden yüklenen tam parça { url, el } (tek yuva)
  tamBozuk: new Set(),     // çalınamayan tam parça adresleri (oturum boyunca eski yola düşülür)
};

const muzikHedefKazanc = () => (muzik.duraklatildi || !audio.enabled ? 0 : audio._v("muzik"));

function muzikAna() {
  if (!audio.ctx) return null;
  if (!muzik.ana || muzik.ana.context !== audio.ctx) {
    muzik.ana = audio.ctx.createGain();
    muzik.ana.gain.value = muzikHedefKazanc();
    muzik.ana.connect(audio._cikis ? audio._cikis() : audio.ctx.destination); // VSE1: ortak son sınırlayıcı
  }
  return muzik.ana;
}

// ---------- sürümler ----------
// ULKE_MUZIKLERI[kod] iki biçimde olabilir: eski { dongu, bas, son, giris, girisSure, tempo } ya da yeni
// { surumler: [ {dongu, bas, son, giris, girisSure, tempo}, … ] }. Eski biçim tek sürümdür ve eskisi gibi çalışır.
function muzikSurumSayisi(kod) {
  const e = window.ULKE_MUZIKLERI && ULKE_MUZIKLERI[kod];
  return e && Array.isArray(e.surumler) ? e.surumler.length : 0;
}
// Sürümün kesim değerleri (surum: 1 tabanlı; eski biçimde yok sayılır)
function muzikGirdisi(kod, surum) {
  const e = ULKE_MUZIKLERI[kod];
  return Array.isArray(e.surumler) ? e.surumler[(surum || 1) - 1] : e;
}
// Önbellek anahtarı: kod + sürüm (eski biçimde yalnız kod)
const muzikAnahtar = (kod, surum) => (surum ? `${kod}-${surum}` : kod);
function muzikSonSurumler() {
  try { const v = JSON.parse(localStorage.getItem(MUZIK_SURUM_ANAHTAR)); return v && typeof v === "object" ? v : {}; } catch (_) { return {}; }
}
// Ülkenin bu girişte çalacak sürümünü seçer: önceden seçilmişse o; yoksa ilk seçim rastgele (yalnız yerel, oyun
// eşzamanını etkilemez), sonrakiler son çalınanın diğeri. Seçim ülke başına localStorage'a yazılır (yoksa yalnız
// bellekte kalır). Eski biçimde 0 döner. tuket: önceden seçileni belleğinden siler (başlatma); sıradaki ülke
// hazırlanırken false verilir ve seçim başlatmaya kadar saklanır.
function muzikSurumSec(kod, tuket = true) {
  const n = muzikSurumSayisi(kod);
  if (!n) return 0;
  if (muzik.secili.has(kod)) {
    const s = muzik.secili.get(kod);
    if (tuket) muzik.secili.delete(kod);
    return s;
  }
  const son = muzikSonSurumler();
  const onceki = Number.isInteger(son[kod]) && son[kod] >= 1 && son[kod] <= n ? son[kod] : 0;
  const surum = onceki ? (onceki % n) + 1 : 1 + Math.floor(Math.random() * n);
  son[kod] = surum;
  try { localStorage.setItem(MUZIK_SURUM_ANAHTAR, JSON.stringify(son)); } catch (_) {}
  if (!tuket) muzik.secili.set(kod, surum);
  return surum;
}

// Sürümü "son çalınan" olarak yazar (tam parçada öteki sürüme geçişte; bir sonraki girişte sıra buradan sürer)
function muzikSurumYaz(kod, surum) {
  if (!surum) return;
  const son = muzikSonSurumler();
  son[kod] = surum;
  try { localStorage.setItem(MUZIK_SURUM_ANAHTAR, JSON.stringify(son)); } catch (_) {}
}

// ---------- tamponlar ----------
async function muzikTamponu(url) {
  const r = await fetch(muzikAdres(url));
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return audio.ctx.decodeAudioData(await r.arrayBuffer());
}
// Ülkenin (sürümün) "giris" ya da "dongu" tamponu (Promise). Önbellek kaydı kod + sürümle tutulur, adres değişmişse
// yeniden getirilir; kullanılan kayıt sona alınır, ikiden fazlası en eskiden atılır. Hata olursa kayıt silinir (sonra yeniden denenebilir).
function muzikParcasi(kod, tur, surum = 0) {
  const url = muzikGirdisi(kod, surum)[tur], anahtar = muzikAnahtar(kod, surum);
  let k = muzik.onbellek.get(anahtar);
  if (k) muzik.onbellek.delete(anahtar); else k = {};
  muzik.onbellek.set(anahtar, k);
  while (muzik.onbellek.size > MUZIK_ONBELLEK) muzik.onbellek.delete(muzik.onbellek.keys().next().value);
  if (!k[tur] || k[tur].url !== url) {
    const soz = muzikTamponu(url).catch((e) => { if (k[tur] && k[tur].soz === soz) delete k[tur]; throw e; });
    k[tur] = { url, soz };
  }
  return k[tur].soz;
}
function muzikUyar(kod, e) {
  if (muzik.uyarilan.has(kod)) return;
  muzik.uyarilan.add(kod);
  console.warn(`Dünya Turu müziği çalınamadı (${kod}):`, e && e.message ? e.message : e);
}

// Dosyaları getirir ve çözer (yalnizGiris: yalnız teaser). Kayıt yoksa ya da hata olursa false.
async function muzikHazirla(kod, { yalnizGiris, surum = 0 } = {}) {
  if (!window.ULKE_MUZIKLERI || !ULKE_MUZIKLERI[kod] || !audio.ctx) return false;
  try {
    await Promise.all(yalnizGiris ? [muzikParcasi(kod, "giris", surum)] : [muzikParcasi(kod, "giris", surum), muzikParcasi(kod, "dongu", surum)]);
    return true;
  } catch (e) { muzikUyar(kod, e); return false; }
}

// ---------- çalma ----------
function muzikKaynagi(tampon, kazancBas) {
  const src = audio.ctx.createBufferSource(), kazanc = audio.ctx.createGain();
  src.buffer = tampon;
  kazanc.gain.value = kazancBas;
  src.connect(kazanc).connect(muzikAna());
  const k = { src, kazanc };
  muzik.kaynaklar.add(k);
  src.onended = () => { muzik.kaynaklar.delete(k); try { kazanc.disconnect(); } catch (_) {} };
  return k;
}
// Döngüyü t anında (ses bağlamı zamanı) başlatır, acilis saniyede açar
function donguyuBaslat(e, tampon, t, acilis) {
  const k = muzikKaynagi(tampon, 0);
  k.src.loop = true;
  k.src.loopStart = e.bas;
  k.src.loopEnd = e.son;
  k.kazanc.gain.setValueAtTime(0, t);
  k.kazanc.gain.linearRampToValueAtTime(1, t + acilis);
  k.src.start(t, e.bas);
  muzik.dongu = k;
  muzik.donguBas = t;
}

// Eski yol (§3): teaser şimdi, döngü teaser bitmeden 0,2 sn önce 0,4 sn'de açılarak. Teaser yoksa (giris: false ya da
// 1,5 sn içinde çözülemediyse) döngü hazır olunca 1 sn'de açılır.
function muzikDonguCal(kod, surum, no, giris) {
  const g = muzikGirdisi(kod, surum);
  const gecerli = () => no === muzik.no && audio.enabled;
  muzik.surum = surum;
  const dongu = muzikParcasi(kod, "dongu", surum);
  dongu.catch(() => {}); // hata aşağıda yakalanır; işlenmemiş ret olmasın
  (async () => {
    let teaser = null;
    if (giris) {
      const bekle = new Promise((r) => setTimeout(() => r(null), MUZIK_GIRIS_BEKLE));
      teaser = await Promise.race([muzikParcasi(kod, "giris", surum), bekle]).catch(() => null);
      if (!gecerli()) return;
    }
    if (teaser) {
      const t0 = audio.ctx.currentTime;
      muzikKaynagi(teaser, 1).src.start(t0);
      muzik.calan = "giris";
      const tampon = await dongu;
      if (!gecerli()) return;
      const t = Math.max(t0 + g.girisSure - MUZIK_DONGU_ONCE, audio.ctx.currentTime);
      donguyuBaslat(g, tampon, t, t > audio.ctx.currentTime ? MUZIK_DONGU_ACILIS : MUZIK_YEDEK_ACILIS);
    } else {
      const tampon = await dongu;
      if (!gecerli()) return;
      donguyuBaslat(g, tampon, audio.ctx.currentTime, MUZIK_YEDEK_ACILIS);
      muzik.calan = "dongu";
    }
  })().catch((err) => { if (no === muzik.no) { muzikUyar(kod, err); turMuzigiSondur(0); } });
}

// ---------- tam parça (MUZ2) ----------
function muzikTamVar(g) {
  return !!(g && g.tam && !window.MUZIK_TAM_KAPALI && !muzik.tamBozuk.has(g.tam) && typeof Audio === "function");
}
function muzikTamBirak(el) { try { el.pause(); el.removeAttribute("src"); el.load(); } catch (_) {} }
// Tam parçayı önceden yüklemeye başlar (tek yuva: öncekinin yerini alır)
function muzikTamHazirla(url) {
  if (!url || muzik.tamBozuk.has(url) || window.MUZIK_TAM_KAPALI || typeof Audio !== "function") return;
  const h = muzik.tamHazir;
  if (h && h.url === url) return;
  if (h) muzikTamBirak(h.el);
  const el = new Audio();
  el.preload = "auto";
  el.src = muzikAdres(url);
  muzik.tamHazir = { url, el };
}
// Tam parçanın kaynağı: { el, kazanc, src.stop(t) } — turMuzigiSondur onu tampon kaynakları gibi söndürür
function muzikTamKaynagi(url) {
  let el;
  const h = muzik.tamHazir;
  if (h && h.url === url) { el = h.el; muzik.tamHazir = null; }
  else { el = new Audio(); el.preload = "auto"; el.src = muzikAdres(url); }
  const ctx = audio.ctx, dugum = ctx.createMediaElementSource(el), kazanc = ctx.createGain();
  kazanc.gain.value = 0;
  dugum.connect(kazanc).connect(muzikAna());
  let zaman = 0;
  const k = { el, kazanc, tam: true, url };
  k.bitir = () => {
    clearTimeout(zaman);
    if (!muzik.kaynaklar.has(k)) return;
    muzik.kaynaklar.delete(k);
    if (muzik.tam === k) muzik.tam = null;
    muzikTamBirak(el);
    try { dugum.disconnect(); kazanc.disconnect(); } catch (_) {}
  };
  k.src = { stop(t) { clearTimeout(zaman); zaman = setTimeout(k.bitir, Math.max(0, (t - ctx.currentTime) * 1000)); } };
  muzik.kaynaklar.add(k);
  return k;
}
// Sürümün tam parçasını acilis saniyede açarak baştan çalar. Biterken (son 1 sn) öteki sürüme çapraz geçer; o da tam
// parçasıyla (yoksa döngüsüyle) çalar. Çalınamazsa yedek() (eski yol) çağrılır.
function muzikTamCal(kod, surum, no, acilis, yedek) {
  const g = muzikGirdisi(kod, surum);
  const gecerli = () => no === muzik.no && audio.enabled;
  if (!muzikTamVar(g)) return yedek();
  let k;
  try { k = muzikTamKaynagi(g.tam); } catch (e) { muzik.tamBozuk.add(g.tam); muzikUyar(kod, e); return yedek(); }
  const el = k.el;
  muzik.tam = k; muzik.calan = "tam"; muzik.surum = surum;
  let durum = 0, bekle = 0; // 0: başlaması bekleniyor, 1: çalıyor, 2: bitti / geçildi / bozuldu
  const bozuk = (e) => {
    if (durum === 2 || k.sonuyor || !muzik.kaynaklar.has(k)) return;
    durum = 2;
    clearTimeout(bekle);
    muzik.tamBozuk.add(g.tam);
    muzikUyar(kod, e || new Error(`${g.tam}: çalınamadı`));
    k.bitir();
    if (gecerli()) { muzik.calan = null; yedek(); }
  };
  const bekleKur = () => {
    bekle = setTimeout(() => {
      if (durum !== 0) return;
      if (document.hidden) return bekleKur(); // arka plandayken duraklatılmıştır, bozuk sayılmaz
      bozuk(new Error(`${g.tam}: ${MUZIK_TAM_BEKLE} ms içinde başlamadı`));
    }, MUZIK_TAM_BEKLE);
  };
  bekleKur();
  const gec = () => {
    if (durum !== 1) return;
    durum = 2;
    if (!gecerli()) return;
    const t = audio.ctx.currentTime;
    muzikKaynakKis(k, t, t + MUZIK_TAM_GECIS);
    const n = muzikSurumSayisi(kod), s = n > 1 ? (surum % n) + 1 : surum;
    muzikSurumYaz(kod, s);
    muzikTamCal(kod, s, no, MUZIK_TAM_GECIS, () => muzikDonguCal(kod, s, no, false));
  };
  el.addEventListener("playing", () => {
    if (durum !== 0) return;
    durum = 1;
    clearTimeout(bekle);
    if (!gecerli() || k.sonuyor) return;
    const t = audio.ctx.currentTime, gn = k.kazanc.gain;
    gn.cancelScheduledValues(t);
    gn.setValueAtTime(0, t);
    gn.linearRampToValueAtTime(1, t + acilis);
  });
  el.addEventListener("timeupdate", () => {
    if (durum !== 1 || !gecerli() || !Number.isFinite(el.duration) || !el.duration) return;
    const kalan = el.duration - el.currentTime;
    if (kalan <= MUZIK_TAM_ONCEDEN && !k.hazirlandi) {
      k.hazirlandi = true;
      const n = muzikSurumSayisi(kod), s = n > 1 ? (surum % n) + 1 : surum, gs = muzikGirdisi(kod, s);
      if (muzikTamVar(gs)) muzikTamHazirla(gs.tam);
    }
    if (kalan <= MUZIK_TAM_GECIS) gec();
  });
  el.addEventListener("ended", gec);
  el.addEventListener("error", () => bozuk(new Error(`${g.tam}: ${el.error ? "medya hatası " + el.error.code : "açılamadı"}`)));
  const p = el.play();
  if (p && p.catch) p.catch((e) => { if (!e || e.name !== "AbortError") bozuk(e); });
}

// Ülkenin müziğini başlatır: sürümün tam parçası varsa onu (MUZ2), yoksa eski yolu (teaser + döngü). Önce çalan müzik
// 0,05 sn'de kesilir. Ses kapalıysa ya da kayıt yoksa hiçbir şey çalmaz. 5 sn sonra rotadaki sıradaki ülkenin teaser'ı
// (tam parçası varsa o) yüklenir.
function turMuzigiBaslat(kod, { giris = true } = {}) {
  turMuzigiSondur(MUZIK_KESME);
  const e = window.ULKE_MUZIKLERI && ULKE_MUZIKLERI[kod];
  if (!e || !audio.enabled) return;
  audio.init();
  if (!muzikAna()) return;
  const no = muzik.no;
  muzik.kod = kod;
  const surum = muzikSurumSec(kod), g = muzikGirdisi(kod, surum);
  muzik.surum = surum;
  const yedek = () => muzikDonguCal(kod, surum, no, giris);
  if (muzikTamVar(g)) muzikTamCal(kod, surum, no, MUZIK_TAM_ACILIS, yedek);
  else yedek();
  const u = ulkeKodla(kod);
  if (u && u.sira < ULKE_SAYISI) {
    muzik.onceden = setTimeout(() => {
      if (no !== muzik.no) return;
      const sonraki = ulkeSirada(u.sira + 1).kod;
      if (!window.ULKE_MUZIKLERI || !ULKE_MUZIKLERI[sonraki]) return;
      // sürüm şimdi seçilir ve saklanır: sonraki başlatma aynı sürümü çalar, önbellek isabet eder
      const s = muzikSurumSec(sonraki, false), gs = muzikGirdisi(sonraki, s);
      if (muzikTamVar(gs)) muzikTamHazirla(gs.tam);
      else muzikHazirla(sonraki, { yalnizGiris: true, surum: s });
    }, MUZIK_ONCEDEN_MS);
  }
}

// MNM1 (5 Aralık 2026, kullanıcı: "ekrana da bir müzik; sakin bir intro, sanatsal güzel bir orkestra müziği"): oyun dışındaki
// ekranlarda (ana menü, karakter, mağaza, ayarlar, Dünya Turu, çevrimiçi lobi…) "MN" kaydı çalar. Oyun ekranı ve oyun sonu
// ekranı hariç; oyun sürerken (duraklatma dahil) çalmaz. Kayıt yoksa (Suno dosyaları gelmeden) hiçbir şey yapmaz. Ekran
// değişince (showScreen), ilk dokunuşta ve ses açılınca çağrılır; zaten çalıyorsa yeniden başlatmaz (ekranlar arası kesintisiz).
const MENU_MUZIGI_DISI = ["screen-game", "screen-gameover"];
function menuMuzigiDenetle() {
  if (!window.ULKE_MUZIKLERI || !ULKE_MUZIKLERI.MN || !audio.enabled || !audio.ctx) return;
  if (typeof game !== "undefined" && game && game.running) return;
  const ekran = document.querySelector(".screen.active");
  if (!ekran || MENU_MUZIGI_DISI.includes(ekran.id)) return;
  if (muzik.kod !== "MN") turMuzigiBaslat("MN");
}

// Müziği sure saniyede söndürür ve kaynakları durdurur; bekleyen başlatma iptal olur. Sönen kaynak durana kadar
// muzikDurumu().kaynak'ta sayılır (iki müziğin üst üste çalmadığı böyle görülür). Zaten sönmekte olan kaynak daha
// kısa bir söndürme gelirse (oyun bitti, hemen yeni oyun) yeniden kısılır: eski müzik yenisinin altında sürmez.
function turMuzigiSondur(sure = 0.8) {
  muzik.no++;
  clearTimeout(muzik.onceden);
  muzik.kod = null; muzik.surum = 0; muzik.calan = null; muzik.dongu = null; muzik.donguBas = null; muzik.tam = null;
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime, son = t + Math.max(0.01, sure);
  for (const k of [...muzik.kaynaklar]) muzikKaynakKis(k, t, son);
}
// Kaynağı t..son arasında kısıp durdurur (sönmekte olan kaynak ancak daha erken bitecekse yeniden kısılır)
function muzikKaynakKis(k, t, son) {
  if (k.sonuyor && k.son <= son) return;
  k.sonuyor = true;
  k.son = son;
  try {
    const g = k.kazanc.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, son);
    k.src.stop(son + 0.02);
  } catch (_) { muzik.kaynaklar.delete(k); if (k.bitir) k.bitir(); }
}

// Ana kazancı hedefe sure saniyede götürür (kaydırıcı, ses düğmesi, duraklatma)
function muzikSesiniUygula(sure = 0.05) {
  const ana = muzik.ana;
  if (!ana || !audio.ctx) return;
  const t = audio.ctx.currentTime, g = ana.gain;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(muzikHedefKazanc(), t + sure);
}
// Tek oyunculu duraklatma: 0,2 sn'de kısılır, devamda 0,3 sn'de geri gelir; döngü sessizce sürer
function muzikDuraklat(evet) {
  muzik.duraklatildi = !!evet;
  muzikSesiniUygula(evet ? 0.2 : 0.3);
}

// Sınamalar için durum: calan teaser'dan döngüye ses bağlamı zamanıyla geçer
function muzikDurumu() {
  const ctx = audio.ctx;
  let calan = muzik.calan;
  if (calan === "giris" && muzik.donguBas != null && ctx && ctx.currentTime >= muzik.donguBas) calan = "dongu";
  const d = calan === "dongu" && muzik.dongu ? muzik.dongu.src : null;
  const tm = calan === "tam" && muzik.tam ? muzik.tam.el : null;
  return {
    calan, kod: calan ? muzik.kod : null, surum: calan ? muzik.surum : 0,
    loopStart: d ? d.loopStart : null, loopEnd: d ? d.loopEnd : null,
    kazanc: muzik.ana ? Math.round(muzik.ana.gain.value * 1000) / 1000 : 0,
    kaynak: muzik.kaynaklar.size,
    tam: tm ? muzik.tam.url : null, tamZaman: tm ? tm.currentTime : null,
    tamSure: tm && Number.isFinite(tm.duration) ? tm.duration : null, tamDurdu: tm ? tm.paused : null,
  };
}

// Arka planda bütün ses susar (sürekli müzikte gerekli), dönünce sürer
// (tam parçalar ses bağlamından bağımsız akar: onlar da duraklatılır, dönünce kaldığı yerden sürer)
document.addEventListener("visibilitychange", () => {
  if (!audio.ctx) return;
  try { (document.hidden ? audio.ctx.suspend() : audio.ctx.resume()).catch(() => {}); } catch (_) {}
  for (const k of muzik.kaynaklar) {
    if (!k.tam) continue;
    if (document.hidden) { k.arkada = !k.el.paused; k.el.pause(); }
    else if (k.arkada) { k.arkada = false; const p = k.el.play(); if (p && p.catch) p.catch(() => {}); }
  }
});
