/* ============================================================
   HAYALET AVCILARI — HARİTA SANDIKLARI (SND2)
   Kullanıcının isteği: "ara ara sandıklar içinden ilave güçler kalpler vs çıksın, hatta süreli olarak silahlar da
   çıkabilir […] çantaya girer ama bulundu olan silahlar tek sefer süreli oladak kullanılır".
   - Yalnız yolculuk haritasında, bölüm başına 2 sandık (biri 1-3., biri 4-6. bölgede); yeri bölüm + ülkeden tohumlu
     (yolculuk.js › yolculukSandiklariKur). Çarpışma yok: sandık game.walls'a girmez.
   - Canlı oyuncu sandığın yanında SANDIK.acmaSure kesintisiz durunca açılır; içinden tek ganimet pikap olarak düşer.
     İçerik tohumlu: tek kişilikte save.sandikSayac (her oyunda +1), çevrimiçinde oda kodu tuzdur; Math.random yok.
   - Bulunan silah save.bulunanSilah'ta (sahip olunmaz, mağazada "alındı" görünmez); çantadan bir kez, süreli kullanılır.
   - Çevrimiçi (yalnız yeni oda sürümü): açık/kapalı bilgisi kurucunun durumunda (state.sd bit maskesi; bit 0-1 sandık,
     bit 2 ev için ayrıldı). İstemci "sandik" olayı (pi = sıra) gönderir, ganimeti kurucu pikap olarak ekler.
   - game.sandiklar her kayıtta i ve tur ("sandik") taşır; sıra 2 girilebilir evdir (EV2).
   - EV2 (EV-SARTNAME): bölüm başına bir girilebilir ev (yolculuk.js › yolculukEvKur), game.ev'de { i: 2, tur: "ev", … }; sandık
     listesi iki sandık olarak kalır (sandık sınamaları ve çevrimiçi sıra 0-1 değişmez). Kapıda SANDIK.evBekleme durunca girilir,
     SANDIK.evPerde boyunca oyuncu "içeride arar" (game.evPerde; girdi, hasar, hedefleme game.js'te kapalı), çıkışta tek ganimet
     (sandık tablosu, sıra 2) kapı önüne düşer. Çevrimiçinde state.sd'nin 2. biti.
   Sabitler: SANDIK-SARTNAME §0 ve EV-SARTNAME §0 (para 6 + 5·L, telafi 0,25). Sınama: test/snd1.test.mjs, test/ev1.test.mjs.
   ============================================================ */

const SANDIK = {
  adet: 2,             // bölüm başına sandık
  boy: 52,             // haritadaki kutu (px); süs sandığı 48
  acmaYaricap: 56,     // oyuncu yarıçapı 22 + sandık yarısı 26 + 8 px pay
  acmaSure: 0.8,       // sn, kesintisiz durma
  paraTaban: 6,        // para ganimeti 6 + 5·L
  paraBolum: 5,
  telafiOran: 0.25,    // işe yaramayan ganimet (can dolu, stok dolu, silah zaten var) bu oranda paraya döner
  evParaKat: 1.5,      // girilebilir evin para ganimeti (ev işi)
  silahSure: 45,       // sn, bulunan süreli silah
  efsaneSure: 30,      // sn, efsane silah
  cantaTavan: 3,       // çantada en çok bulunan silah (toplam)
  ganimetOmur: 20,     // sn, sandıktan çıkan pikabın ömrü
  ipucuUzak: 200,      // ilk sandığa bu kadar yaklaşınca bir kez ipucu
  kapakSure: 0.35,     // sn, kapak açılma dönüşü
  // Ganimet tablosu (§3): sıra bağlayıcı, birikimli olasılık bu sırayla
  olasilik: [["para", 0.35], ["kalp", 0.15], ["elmas", 0.12], ["esya", 0.14], ["silah", 0.10], ["guc", 0.08], ["zumrut", 0.06]],
  // Süreli silah alt tablosu (KB-A): son üçü efsane (sandık başına %0,4)
  silahTablo: [["baloncuk", 0.28], ["lazer", 0.24], ["yesil", 0.20], ["pompali", 0.14], ["bazuka", 0.10],
               ["yildiz", 0.025], ["ejder", 0.01], ["gokkusagi", 0.005]],
  normalSilahlar: ["baloncuk", "lazer", "yesil", "pompali", "bazuka"],
  efsaneSilahlar: ["yildiz", "ejder", "gokkusagi"],
  esyalar: ["bomba", "dondurma", "simsek", "kasirga", "ilkyrd", "roket", "gorunmez"],
  // Parça kalıbı (ANM2): kapak tabanın üst kenarına 96 px biner (birleşik kapalı sandık 180 px), menteşe kapak
  // parçasında (0,50, 0,20); ölçek birleşik kapalı resmin eninden (203 px → SANDIK.boy)
  parca: { taban: "pr-sandik-taban", kapak: "pr-sandik-kapak", kapali: "sandik-kapali", acik: "sandik-acik",
    olcekEn: 203, kapakBiner: 96, mentese: [0.5, 0.2], aci: 100 },
  // EV2 (EV-SARTNAME §0): bölüm başına bir girilebilir ev, sandık sırası 2
  evTetik: 34,         // px, kapı noktasına (oyuncu yarıçapı 22 + 12 px pay)
  evBekleme: 0.5,      // sn, kapıda kesintisiz durma
  evPerde: 1.6,        // sn, "içeride arıyor" perdesi (az harekette 0)
  evKapiBosluk: 44,    // px, kapı önünde yürünebilir daire (çıkış ve ganimet yeri)
  evSandikUzak: 300,   // px, ev merkezi ile sandık arası en az
  evCikis: 28,         // px, çıkışta oyuncu kapı noktasının bu kadar altında belirir
  evGanimetDy: 48,     // px, ganimet pikabı kapının bu kadar altına düşer
  // Ev başına tablo (EV-SARTNAME §7, kesilmiş tabana oranlı): boy = çizilen yükseklik (px, 2,2-2,6 avcı boyu), kapi = kapalı
  // kapının alt orta noktası, kapiYer = açık kapı parçasının tabandaki sol-üst köşesi, kapiEn = parça eni / taban eni.
  // En-boy oranları GORSEL_LISTESI'nden (yüklenen resimden değil).
  evler: {
    tema1: { boy: 163, kapi: [0.421, 0.984], kapiYer: [0.146, 0.57], kapiEn: 0.541 },
    tema2: { boy: 163, kapi: [0.409, 0.969], kapiYer: [0.082, 0.555], kapiEn: 0.574 },
    tema3: { boy: 163, kapi: [0.364, 0.969], kapiYer: [0.114, 0.516], kapiEn: 0.487 },
    tema4: { boy: 150, kapi: [0.557, 0.983], kapiYer: [0.266, 0.469], kapiEn: 0.586 },
    tema5: { boy: 163, kapi: [0.539, 0.98], kapiYer: [0.234, 0.462], kapiEn: 0.652 },
    tema6: { boy: 150, kapi: [0.547, 0.972], kapiYer: [0.301, 0.492], kapiEn: 0.617 },
    K: { boy: 177, kapi: [0.451, 0.945], kapiYer: [0.25, 0.543], kapiEn: 0.361 },
    KS: { boy: 163, kapi: [0.451, 0.94], kapiYer: [0.242, 0.484], kapiEn: 0.383 },
    KP: { boy: 163, kapi: [0.438, 0.945], kapiYer: [0.23, 0.516], kapiEn: 0.352 },
    SH: { boy: 150, kapi: [0.548, 0.988], kapiYer: [0.338, 0.625], kapiEn: 0.481 },
    SV: { boy: 150, kapi: [0.52, 0.984], kapiYer: [0.285, 0.555], kapiEn: 0.547 },
    GA: { boy: 163, kapi: [0.571, 0.977], kapiYer: [0.361, 0.621], kapiEn: 0.482 },
    GDA: { boy: 177, kapi: [0.393, 0.956], kapiYer: [0.258, 0.586], kapiEn: 0.27 },
    DA: { boy: 177, kapi: [0.4, 0.98], kapiYer: [0.271, 0.631], kapiEn: 0.258 },
    KA: { boy: 163, kapi: [0.387, 0.962], kapiYer: [0.258, 0.589], kapiEn: 0.258 },
    LA: { boy: 177, kapi: [0.552, 0.918], kapiYer: [0.352, 0.566], kapiEn: 0.376 },
  },
};

// ---------- saf işlevler (sınama doğrudan çağırır) ----------

// Para ganimeti: 6 + 5·L; ev (i === 2) 1,5 katı
function sandikParaMiktari(L, i) {
  L = Math.max(1, Math.floor(L) || 1);
  const miktar = SANDIK.paraTaban + SANDIK.paraBolum * L;
  return i === 2 ? Math.round(SANDIK.evParaKat * miktar) : miktar;
}

// İşe yaramayan ganimetin parası (en az 1)
function sandikTelafi(L, i) {
  return Math.max(1, Math.round(SANDIK.telafiOran * sandikParaMiktari(L, i)));
}

// Tek çekiliş: { tur, deger, anahtar?, efsane? }. Yalnız tohum (bölüm, ülke, bölge, sıra, tuz) belirler.
function sandikGanimet(i, tuz, bolum, ulke, bolge) {
  if (bolum === undefined) bolum = (typeof game !== "undefined" && game && game.level) || 1;
  if (ulke === undefined) ulke = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  if (bolge === undefined) {
    const s = typeof game !== "undefined" && game && Array.isArray(game.sandiklar) ? game.sandiklar.find((q) => q.i === i) : null;
    const ev = i === 2 && typeof game !== "undefined" && game ? game.ev : null; // ev game.ev'de (sandık listesi iki sandık kalır)
    bolge = s ? s.bolge : ev ? ev.bolge : 0;
  }
  const tz = String(tuz);
  const r = yolculukRastgele(bolum, ulke, bolge, "7200|" + i + "|" + tz);
  const r2 = yolculukRastgele(bolum, ulke, bolge, "7300|" + i + "|" + tz);
  let tur = null, birikim = 0;
  for (const [ad, o] of SANDIK.olasilik) { birikim += o; if (r < birikim) { tur = ad; break; } }
  if (!tur) tur = SANDIK.olasilik[SANDIK.olasilik.length - 1][0];
  const sonuc = { tur, deger: 1 };
  if (tur === "para") sonuc.deger = sandikParaMiktari(bolum, i);
  else if (tur === "elmas") sonuc.deger = bolum >= 10 ? 3 : 2;
  else if (tur === "zumrut") sonuc.deger = bolum >= 10 ? 2 : 1;
  else if (tur === "esya") {
    sonuc.anahtar = SANDIK.esyalar[Math.min(SANDIK.esyalar.length - 1, Math.floor(r2 * SANDIK.esyalar.length))];
    sonuc.deger = SANDIK.esyalar.indexOf(sonuc.anahtar);
  } else if (tur === "silah") {
    let secili = null, b2 = 0;
    for (const [k, o] of SANDIK.silahTablo) { b2 += o; if (r2 < b2) { secili = k; break; } }
    if (!secili) secili = SANDIK.silahTablo[SANDIK.silahTablo.length - 1][0];
    sonuc.anahtar = secili;
    sonuc.deger = -1; // çağıran GUNS sırasına çevirir
    sonuc.efsane = SANDIK.efsaneSilahlar.indexOf(secili) >= 0;
  }
  return sonuc;
}

// Toplama anında çantaya girecek silah: çanta doluysa telafi; sahipse sıradaki sahip olunmayan normal silah
function sandikSilahCoz(k, sahip, bulunanToplam) {
  if (bulunanToplam >= SANDIK.cantaTavan) return { telafi: "canta" };
  if (!sahip || !sahip[k]) return { anahtar: k };
  const normal = SANDIK.normalSilahlar, sira = normal.indexOf(k);
  for (let q = 0; q < normal.length; q++) {
    const aday = normal[(sira + 1 + q) % normal.length];
    if (!sahip[aday]) return { anahtar: aday };
  }
  return { telafi: "var" };
}

// Kayıttaki bulunan silahlar: yalnız bilinen anahtar, tam sayı > 0, toplam en çok SANDIK.cantaTavan (tablo sırasıyla).
// loadSave GUNS tanımlanmadan çalıştığı için anahtar listesi SANDIK.silahTablo'dan gelir.
function bulunanSilahTemizle(o) {
  const sonuc = {};
  if (!o || typeof o !== "object" || Array.isArray(o)) return sonuc;
  let toplam = 0;
  for (const [k] of SANDIK.silahTablo) {
    if (toplam >= SANDIK.cantaTavan) break;
    const v = Number.isFinite(o[k]) ? Math.floor(o[k]) : 0;
    if (v <= 0) continue;
    const al = Math.min(v, SANDIK.cantaTavan - toplam);
    sonuc[k] = al;
    toplam += al;
  }
  return sonuc;
}

function sandikSilahSure(k) {
  return SANDIK.efsaneSilahlar.indexOf(k) >= 0 ? SANDIK.efsaneSure : SANDIK.silahSure;
}

function bulunanSilahToplam() {
  const b = (typeof save !== "undefined" && save && save.bulunanSilah) || {};
  let n = 0;
  for (const k of Object.keys(b)) n += b[k] > 0 ? b[k] : 0;
  return n;
}

// ---------- oyun durumu ----------

// Sandık bu haritada var mı: yolculuk haritası; çevrimiçinde yalnız yeni oda sürümü (eski istemci bilinmeyen pikap görmesin)
function sandikAcik() {
  if (typeof yolculukAcik !== "function" || !yolculukAcik()) return false;
  if (typeof online !== "undefined" && online && online.mode) return typeof odaEskiMi === "function" && !odaEskiMi(online.cachedRoom);
  return true;
}

// İçerik tuzu: çevrimiçinde oda kodu (odada herkes aynı içeriği görür), tek kişilikte oyun sayacı
function sandikTuz() {
  if (typeof online !== "undefined" && online && online.mode && online.roomId) return String(online.roomId);
  return String((typeof save !== "undefined" && save && save.sandikSayac) || 0);
}

function _sandikOyuncuAcabilir() {
  const p = game && game.player;
  return !!(p && !p.dead && !game.evPerde && !game.menude && !game.levelTransitioning);
}

// Her kare (update): ipucu, açma ilerlemesi; tek kişilikte ve kurucuda açar, istemcide olay gönderir
function sandikGuncelle(dt) {
  if (!game) return;
  if (game.evPerde) _evPerdeGuncelle(dt); // perde, oda durumu değişse de biter
  if (!sandikAcik()) return;
  const p = game.player;
  if (!p) return;
  const acabilir = _sandikOyuncuAcabilir();
  if (game.ev) _evGuncelle(dt, p, acabilir);
  for (const s of game.sandiklar || []) {
    if (s.tur !== "sandik") continue; // sıra 2 (ev) kendi dalıyla gelir
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (!s.acik && !save.sandikIpucu && acabilir && d < SANDIK.ipucuUzak) {
      save.sandikIpucu = true;
      try { persistSave(); } catch (e) { /* depolama kapalı: bellekte kalır */ }
      showToast(t("📦 Sandığın yanında dur, açılsın!"));
    }
    if (s.acik) { s.ilerleme = 0; continue; }
    if (!acabilir || d > SANDIK.acmaYaricap) { s.ilerleme = 0; continue; }
    s.ilerleme = (s.ilerleme || 0) + dt;
    if (s.ilerleme < SANDIK.acmaSure) continue;
    s.ilerleme = 0;
    if (online.mode === "client") {
      // Kurucu açar ve ganimeti ekler; burada yalnız görüntü (kurucunun sd biti de aynısını yazar)
      s.acik = true; s.acZaman = performance.now();
      audio.buy();
      online.pendingEvents.push({ type: "sandik", pi: s.i, by: online.uid });
    } else sandikAc(s.i);
  }
}

// Sandığı aç (tek kişilik ve kurucu): ganimet pikap olarak sandığın 34 px altına düşer. Açılan pikabı döndürür.
function sandikAc(i) {
  if (i === 2) return evAc(); // ev: game.ev
  if (!game || !Array.isArray(game.sandiklar)) return null;
  const s = game.sandiklar.find((q) => q.i === i);
  if (!s || s.acik) return null;
  if (s.tur !== "sandik") return null;
  s.acik = true; s.acZaman = performance.now(); s.ilerleme = 0;
  audio.buy();
  return _sandikPikapDusur(i, s.bolge, s.x, s.y + 34);
}

// Tek çekilişin pikabı (x, y)'ye düşer (sandık ve ev ortak; dönüşüm kuralları SND§3)
function _sandikPikapDusur(i, bolge, x, y) {
  const L = game.level || 1, g = sandikGanimet(i, sandikTuz(), L, typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-", bolge);
  const pk = { x, y, life: SANDIK.ganimetOmur, sandik: 1 };
  const cevrimici = !!online.mode;
  if (g.tur === "kalp" && !cevrimici && game.player && game.player.hp >= game.player.maxHp) {
    const n = sandikTelafi(L, i); // can tamken kalp yarım paraya döner (çevrimiçinde hep kalp: toplayan başkası olabilir)
    Object.assign(pk, { kind: "para", value: n });
    showToast(t("Can dolu: +{n} 💰", { n }));
  } else if (g.tur === "guc") {
    // S1: güç açıksa ya da 20 sn bekleme dolmadıysa (tek kişilik), yerde yıldız varsa (çevrimiçi) yıldız yerine 1 elmas
    const engel = cevrimici ? game.pickups.some((q) => q.kind === "guc")
      : (!!getActivePower() || performance.now() - (game.gucBitis || -Infinity) < DENGE.gucBekleme);
    Object.assign(pk, engel ? { kind: "elmas", value: 1 } : { kind: "guc" });
  } else if (g.tur === "esya") Object.assign(pk, { kind: "esya", value: g.deger });
  else if (g.tur === "silah") Object.assign(pk, { kind: "silah", value: Object.keys(GUNS).indexOf(g.anahtar) });
  else Object.assign(pk, { kind: g.tur, value: g.deger });
  game.pickups.push(pk);
  return pk;
}

// ---------- girilebilir ev (EV2) ----------

// Bu haritanın evi: Dünya Turu'nda ülkenin duvar ailesi, klasikte (bölüm − 1) % 6 teması. Tablo satırı ve GORSEL_LISTESI'ndeki
// taban/kapı boyları (yüklenen resim değil: kurulum her cihazda aynı). Resim kaydı ya da tablo satırı yoksa null (ev kurulmaz).
function evBilgisi() {
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) return null;
  let k = null;
  try { const u = typeof turUlkesi === "function" ? turUlkesi() : null; if (u) k = u.aile || null; else k = "tema" + ((((game.level || 1) - 1) % 6 + 6) % 6 + 1); }
  catch (e) { return null; }
  const tab = k && SANDIK.evler[k], GL = GORSEL_LISTESI;
  const taban = GL["pr-ev-" + k + "-taban"], kapi = GL["pr-ev-" + k + "-kapi"];
  if (!tab || !taban || !kapi || !(taban[0] > 0 && taban[1] > 0 && kapi[0] > 0 && kapi[1] > 0)) return null;
  const h = tab.boy, w = h * taban[0] / taban[1];
  return { k, anahtar: "ev-" + k, tab, w, h, kapiOran: kapi[1] / kapi[0] };
}

// Evin dünya geometrisi (sol-üst x, y): çizilen resim kutusu, çarpışma (ayak izi), kapı noktası ve kapı önü
function evGeometri(bilgi, x, y) {
  const { w, h, tab } = bilgi;
  const bicim = [{ t: "k", x: 0.08 * w, y: 0.5 * h, w: 0.84 * w, h: 0.42 * h, rr: 10 }];
  const kapi = { x: x + tab.kapi[0] * w, y: y + tab.kapi[1] * h };
  return {
    resim: { x, y, w, h }, bicim,
    carpismaKutu: { x: x + bicim[0].x, y: y + bicim[0].y, w: bicim[0].w, h: bicim[0].h },
    kapi, cikis: { x: kapi.x, y: kapi.y + SANDIK.evCikis },
  };
}

// Kapıda duruş, giriş, ipucu (sandikGuncelle içinden; p canlı oyuncu)
function _evGuncelle(dt, p, acabilir) {
  const ev = game.ev;
  const d = Math.hypot(p.x - ev.kapi.x, p.y - ev.kapi.y);
  if (!ev.acik && !save.evIpucu && acabilir && d < SANDIK.ipucuUzak) {
    save.evIpucu = true; // loadSave bilinmeyen alanı korur (Object.assign); defaultSave'e eklenince varsayılan da olur
    try { persistSave(); } catch (e) { /* depolama kapalı: bellekte kalır */ }
    showToast(t("🏠 Kapıya gel, içeri gir!"));
  }
  if (ev.acik) {
    ev.ilerleme = 0;
    if (acabilir && d <= SANDIK.evTetik) {
      if (!ev._uyarildi) { ev._uyarildi = true; showToast(t("Bu ev zaten arandı")); }
    } else if (d > SANDIK.evTetik + 24) ev._uyarildi = false;
    return;
  }
  if (!acabilir || d > SANDIK.evTetik) { ev.ilerleme = 0; return; }
  ev.ilerleme = (ev.ilerleme || 0) + dt;
  if (ev.ilerleme < SANDIK.evBekleme) return;
  ev.ilerleme = 0;
  _evGir();
}

// Giriş: kapı hemen açık çizilir; istemci olayı gönderir (ganimeti kurucu ekler). Az harekette perde yok, çıkış aynı karede.
function _evGir() {
  const ev = game.ev, p = game.player, simdi = performance.now();
  ev.acik = true; ev.acZaman = simdi; ev._uyarildi = true;
  if (typeof audio !== "undefined" && audio.click) audio.click();
  if (online.mode === "client") online.pendingEvents.push({ type: "sandik", pi: 2, by: online.uid });
  if (typeof aeAzHareket === "function" && aeAzHareket()) { _evCik(); return; }
  game.evPerde = { kalan: SANDIK.evPerde, sure: SANDIK.evPerde };
  p.invisibleUntil = Math.max(p.invisibleUntil || 0, simdi + 400); // bu karede de hedeflenmez; game.js perde boyunca her karede +0,4 sn uzatır
}

function _evPerdeGuncelle(dt) {
  const pd = game.evPerde;
  if (!game.player) { game.evPerde = null; return; }
  pd.kalan -= dt;
  if (pd.kalan <= 0) _evCik();
}

// Çıkış: oyuncu kapının altında aşağı bakarak belirir; tek kişilik ve kurucuda ganimet kapı önüne düşer
function _evCik() {
  const ev = game.ev, p = game.player;
  game.evPerde = null;
  if (!ev || !p) return;
  p.x = ev.kapi.x; p.y = ev.kapi.y + SANDIK.evCikis; p.facing = Math.PI / 2;
  if (online.mode === "client") { if (typeof audio !== "undefined" && audio.buy) audio.buy(); }
  else evAc();
  showToast(t("🏠 Evi aradın!"));
}

// Evin ganimeti (tek kişilik çıkışı ve kurucu): bir kez; pikap kapının SANDIK.evGanimetDy altına. Açılan pikabı döndürür.
function evAc() {
  const ev = game && game.ev;
  if (!ev || ev.ganimet) return null;
  ev.acik = true; ev.ganimet = true; ev.ilerleme = 0;
  if (!ev.acZaman) ev.acZaman = performance.now();
  audio.buy();
  return _sandikPikapDusur(2, ev.bolge, ev.kapi.x, ev.kapi.y + SANDIK.evGanimetDy);
}

// ---------- çevrimiçi ----------

// Kurucu: açık sandıkların bit maskesi (bit i = sıra i; 3 bit: sandık 0-1, ev 2)
function sandikDurumMaske() {
  let m = 0;
  for (const s of (game && game.sandiklar) || []) if (s.acik && s.i >= 0 && s.i <= 2) m |= (1 << s.i);
  if (game && game.ev && game.ev.acik) m |= 4;
  return m;
}

// İstemci: kurucunun maskesi; açılan sandık bir kez açılır (bölüm değişince harita yeniden kurulur, hepsi kapalı başlar)
function sandikDurumUygula(m) {
  if (!Number.isFinite(m) || !game || !Array.isArray(game.sandiklar)) return;
  m &= 7;
  for (const s of game.sandiklar) {
    if ((m & (1 << s.i)) && !s.acik) { s.acik = true; s.acZaman = performance.now(); s.ilerleme = 0; }
  }
  const ev = game.ev; // bit 2: ev arandı (kapı açık çizilir; giren oyuncunun perdesi kendi cihazında)
  if ((m & 4) && ev && !ev.acik) { ev.acik = true; ev.acZaman = performance.now(); ev.ilerleme = 0; }
}

// Kurucu: istemcinin "sandik" olayı (pi 0-2). İlk geçerli olay açar; sonrakiler yok sayılır.
function sandikOlayi(ev) {
  if (!ev || !sandikAcik()) return false;
  const i = ev.pi;
  if (!Number.isInteger(i) || i < 0 || i > 2) return false;
  if (i === 2) { const ev = game.ev; return !!(ev && !ev.acik && !ev.ganimet && evAc()); } // ev: kurucu kendi girdiyse yok sayılır
  const s = (game.sandiklar || []).find((q) => q.i === i);
  if (!s || s.acik) return false;
  return !!sandikAc(i);
}

// ---------- toplama (collectPickup) ----------

function _sandikTelafiVer(p, n, metin) {
  game.runPara += n;
  showFloat(`+${n} 💰`, p.x, p.y, "#fbbf24");
  showToast(metin);
  audio.pickup();
}

// "esya" ve "silah" pikapları: stok/sahiplik dönüşümleri toplayanın cihazında
function sandikPikapTopla(p) {
  const L = game.level || 1;
  if (p.kind === "esya") {
    const k = Object.keys(WEAPONS)[p.value];
    if (!k) return;
    const stok = ensureAmmoStock(game.player.charKey);
    if ((stok[k] || 0) >= (WEAPONS[k].max || 9)) {
      const n = sandikTelafi(L, 0);
      _sandikTelafiVer(p, n, t("Çanta dolu: +{n} 💰", { n }));
      return;
    }
    stok[k] = (stok[k] || 0) + 1;
    try { persistSave(); } catch (e) { /* bellekte kalır */ }
    showFloat("+1 " + WEAPONS[k].icon, p.x, p.y, "#fde68a");
    showToast(t("🎁 {ad} +1", { ad: WEAPONS[k].name }));
    audio.pickup();
    if (typeof refreshWeaponBar === "function") refreshWeaponBar();
  } else if (p.kind === "silah") {
    const k0 = Object.keys(GUNS)[p.value];
    if (!k0) return;
    const c = sandikSilahCoz(k0, save.ownedGuns || {}, bulunanSilahToplam());
    if (c.telafi) {
      const n = sandikTelafi(L, 0);
      _sandikTelafiVer(p, n, c.telafi === "canta" ? t("Çanta dolu: +{n} 💰", { n }) : t("Zaten var: +{n} 💰", { n }));
      return;
    }
    const k = c.anahtar;
    if (!save.bulunanSilah || typeof save.bulunanSilah !== "object") save.bulunanSilah = {};
    save.bulunanSilah[k] = (save.bulunanSilah[k] || 0) + 1;
    try { persistSave(); } catch (e) { /* bellekte kalır */ }
    showToast(t("🔫 {ad} çantana girdi! (⏳ {sn} sn)", { ad: GUNS[k].name, sn: sandikSilahSure(k) }));
    audio.gem();
  }
}

// ---------- süreli silah ----------

// Çantadan bulunan silahı kullan: kayıttan hemen düşer (çıkıp girerek geri alınamaz); aynı anda tek süreli silah
function sureliSilahBaslat(k) {
  if (!game || !game.player || game.player.dead || game.sureliSilah) return false;
  if (!GUNS[k] || !save.bulunanSilah || !(save.bulunanSilah[k] > 0)) return false;
  save.bulunanSilah[k]--;
  if (save.bulunanSilah[k] <= 0) delete save.bulunanSilah[k];
  try { persistSave(); } catch (e) { /* bellekte kalır */ }
  const sure = sandikSilahSure(k);
  game.sureliSilah = { k, kalan: sure, sure, onceki: game.player.gun || "" };
  game.player.gun = k;
  if (typeof audio.levelUp === "function") audio.levelUp();
  showToast(t("⏳ {ad} başladı: {sn} sn", { ad: GUNS[k].name, sn: sure }));
  if (typeof refreshInventoryButton === "function") refreshInventoryButton();
  sureliDugmeGuncelle();
  return true;
}

// Süre oyun saatiyle akar (update'in dt'si): duraklatmada (update çağrılmaz), bölüm geçişinde ve seyirciyken durur
function sureliSilahGuncelle(dt) {
  const ss = game && game.sureliSilah;
  if (!ss || !game.player) return;
  if (game.player.gun !== ss.k) game.player.gun = ss.k; // oyuncu yeniden kurulsa da silah sürer
  if (!game.player.dead && !game.levelTransitioning && !game.gec1) ss.kalan -= dt;
  if (ss.kalan <= 0) sureliSilahBitir();
  else sureliDugmeGuncelle();
}

function sureliSilahBitir(sessiz) {
  const ss = game && game.sureliSilah;
  if (!ss) return;
  game.sureliSilah = null;
  if (game.player) game.player.gun = equippedGun(); // satın alınmış takılı silah, yoksa karakterin kendi silahı
  if (!sessiz) {
    if (typeof audio.toast === "function") audio.toast();
    showToast(t("⏳ {ad} bitti", { ad: GUNS[ss.k] ? GUNS[ss.k].name : ss.k }));
  }
  if (typeof refreshInventoryButton === "function") refreshInventoryButton();
  sureliDugmeGuncelle();
}

// 🎒 düğmesinde geri sayım halkası ve saniye; son 5 sn yanıp söner (az harekette sabit)
function sureliDugmeGuncelle() {
  const btn = typeof document !== "undefined" && document.getElementById("inv-btn");
  if (!btn) return;
  let h = btn.querySelector(".sureli-halka");
  const ss = game && game.sureliSilah;
  if (!ss) { if (h) h.remove(); return; }
  if (!h) {
    h = document.createElement("span");
    h.className = "sureli-halka";
    h.setAttribute("aria-hidden", "true");
    h.style.cssText = "position:absolute;inset:-5px;border-radius:50%;pointer-events:none;" +
      "-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 5px));" +
      "mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 5px));";
    const y = document.createElement("span");
    y.className = "sureli-sn";
    y.style.cssText = "position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);padding:0 6px;border-radius:9px;" +
      "background:rgba(10,5,24,0.85);color:#fde047;font:800 12px Nunito,sans-serif;pointer-events:none;white-space:nowrap;";
    btn.appendChild(h);
    btn.appendChild(y);
  }
  const oran = Math.max(0, Math.min(1, ss.kalan / (ss.sure || 1)));
  h.style.background = `conic-gradient(#fde047 ${Math.round(oran * 360)}deg, rgba(0,0,0,0.35) 0)`;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  h.style.opacity = (!az && ss.kalan < 5 && Math.floor(ss.kalan * 4) % 2 === 0) ? "0.25" : "1";
  const y = btn.querySelector(".sureli-sn");
  if (y) y.textContent = `⏳ ${Math.ceil(ss.kalan)}`;
}

// Çanta paneli: bulunan silah yuvaları (⏳ rozetli, ×n, süre) ve sandık olasılık tablosu (S3: oyunda açık yazılır)
function bulunanSilahYuvalari(panel) {
  const b = save.bulunanSilah || {};
  const anahtarlar = Object.keys(GUNS).filter((k) => b[k] > 0);
  if (anahtarlar.length) {
    const bas = document.createElement("div");
    bas.className = "inv-empty";
    bas.style.flexBasis = "100%";
    bas.style.maxWidth = "none";
    bas.textContent = t("⏳ Bulunan silahlar (tek kullanımlık, süreli)");
    panel.appendChild(bas);
    const rozet = typeof gorsel === "function" && gorsel("ui-sureli");
    for (const k of anahtarlar) {
      const el = document.createElement("button");
      el.className = "inv-slot sureli";
      el.style.position = "relative";
      const kilit = !!game.sureliSilah;
      const alt = kilit ? t("⏳ {sn} sn", { sn: Math.ceil(game.sureliSilah.kalan) }) : t("{sn} sn", { sn: sandikSilahSure(k) });
      el.innerHTML = `<span class="inv-img" style="background-image:url(${gunIconUrl(k)})"></span>` +
        `<span class="inv-name">${escapeHtml(GUNS[k].name)} ×${b[k]}</span><span class="inv-name">${escapeHtml(alt)}</span>` +
        `<span style="position:absolute;top:2px;inset-inline-end:2px;width:22px;height:22px;display:flex;align-items:center;justify-content:center;` +
        (rozet ? `background:url(${rozet.src}) center/contain no-repeat;">` : `font-size:14px;">⏳`) + `</span>`;
      if (kilit) el.disabled = true;
      el.onclick = (e) => {
        e.stopPropagation();
        if (game.sureliSilah) return;
        if (sureliSilahBaslat(k)) closeInventory();
      };
      panel.appendChild(el);
    }
  }
  // Olasılık tablosu
  const tablo = document.createElement("details");
  tablo.className = "inv-empty sandik-olasilik";
  tablo.style.flexBasis = "100%";
  tablo.style.maxWidth = "none";
  const sim = { para: "💰", kalp: "❤️", elmas: "💎", esya: "🎁", silah: "🔫", guc: "⭐", zumrut: "💚" };
  const ad = { para: t("Para"), kalp: t("Kalp"), elmas: t("Elmas"), esya: t("Tek kullanımlık eşya"), silah: t("Süreli silah"), guc: t("Güç yıldızı"), zumrut: t("Zümrüt") };
  const yuzde = (o) => String(Math.round(o * 1000) / 10).replace(".", ",");
  let html = `<summary>${escapeHtml(t("📦 Sandıklardan ve evlerden ne çıkar?"))}</summary>`;
  for (const [k, o] of SANDIK.olasilik) html += `<div>${sim[k]} ${escapeHtml(ad[k])} %${yuzde(o)}</div>`;
  html += `<div>${escapeHtml(t("Her bölümde bir eve girilebilir; kapısı parlar."))}</div>`;
  html += `<div>${escapeHtml(t("Sandıklar satılmaz; yalnız oyunda bulunur."))}</div>`;
  tablo.innerHTML = html;
  tablo.addEventListener("click", (e) => e.stopPropagation());
  panel.appendChild(tablo);
}

// ---------- çizim ----------

// Çizilen kutu (UST1 defteri; açık sandığın resmi kutudan ~%15 yüksek): merkez (x, y), kutu SANDIK.boy
function sandikCizilenKutu(x, y) {
  const b = SANDIK.boy;
  return { x: x - b / 2 - 2, y: y + b / 2 - b * 1.15, w: b + 4, h: b * 1.15 };
}

// Süslerle aynı katman: kip "arka" oyuncunun arkasında kalanlar, "on" önünde kalanlar (ZEM3A)
function sandiklariCiz(ctx, kip) {
  if (!game || !sandikAcik()) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0, Z = window.ZEM3A, b = SANDIK.boy;
  const simdi = performance.now();
  if (game.ev) evCiz(ctx, kip, cam, W, H, Z, simdi);
  for (const s of game.sandiklar || []) {
    if (s.tur !== "sandik") continue;
    if (s.x + b < cam.x || s.x - b > cam.x + W || s.y + b < cam.y || s.y - b * 1.5 > cam.y + H) continue;
    const bx = s.x - b / 2, by = s.y - b / 2;
    const on = Z ? Z.onKutu(bx, by, b, b, s.y + b / 2) : false;
    if (kip === "arka" && on) continue;
    if (kip === "on" && !on) continue;
    const eski = ctx.globalAlpha;
    if (on) { const a = Z.alfa(s, bx, by, b, b); if (a !== 1) ctx.globalAlpha = eski * a; }
    sandikCiz(ctx, s, simdi);
    ctx.globalAlpha = eski;
  }
}

function sandikCiz(ctx, s, simdi) {
  const P = SANDIK.parca, b = SANDIK.boy, o = b / P.olcekEn;
  const alt = s.y + b / 2, az = typeof aeAzHareket === "function" && aeAzHareket();
  const im = (k) => (typeof gorsel === "function" ? gorsel(k) : null);
  const taban = im(P.taban), kapak = im(P.kapak);
  const ciz = (k, alfa) => { // birleşik resim: alt-orta hizalı, aynı ölçek
    const r = im(k);
    if (!r) return false;
    const w = r.naturalWidth * o, h = r.naturalHeight * o, e = ctx.globalAlpha;
    ctx.globalAlpha = e * alfa;
    ctx.drawImage(r, s.x - w / 2, alt - h, w, h);
    ctx.globalAlpha = e;
    return true;
  };
  // Gölge (oyun çizer; resimde gölge yok)
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.beginPath(); ctx.ellipse(s.x, alt - 2, b * 0.46, b * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (!s.acik) {
    if (!az) { // hafif parıltı, 2 sn dönemli
      const nabiz = 0.5 + 0.5 * Math.sin((simdi / 2000) * Math.PI * 2 + s.x * 0.01);
      const g = ctx.createRadialGradient(s.x, alt - b * 0.45, 0, s.x, alt - b * 0.45, b * 0.85);
      g.addColorStop(0, `rgba(253, 224, 71, ${0.18 + 0.22 * nabiz})`);
      g.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, alt - b * 0.45, b * 0.85, 0, Math.PI * 2); ctx.fill();
    }
    if (!ciz(P.kapali, 1) && !(taban && kapak && sandikParcaCiz(ctx, s, 0)) && !ciz("donati-sandik", 1)) sandikYedekCiz(ctx, s, false);
    if (s.ilerleme > 0) { // açma halkası
      const f = Math.min(1, s.ilerleme / SANDIK.acmaSure), cy = alt - b * 0.45, r = b * 0.66;
      ctx.save();
      ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath(); ctx.arc(s.x, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#fde047";
      ctx.beginPath(); ctx.arc(s.x, cy, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    return;
  }
  const t01 = (simdi - (s.acZaman || 0)) / (SANDIK.kapakSure * 1000);
  if (!az && t01 < 1 && taban && kapak) { sandikParcaCiz(ctx, s, t01); return; }
  if (!ciz(P.acik, 0.85) && !ciz("donati-sandik", 0.6)) sandikYedekCiz(ctx, s, true);
}

// Ev (büyük süslerle aynı katman kuralı: oyuncu evin arkasındayken ev önde ve solar). Taban resmi kutusuna; arandıysa açık kapı
// parçası tabandaki yerinde. Kod çizimi yalnız gölge, kapı parıltısı ve bekleme halkası; resim yoksa ev çizilmez.
function evCiz(ctx, kip, cam, W, H, Z, simdi) {
  const ev = game.ev;
  if (ev.x + ev.w < cam.x || ev.x > cam.x + W || ev.y + ev.h < cam.y || ev.y > cam.y + H) return;
  const alt = ev.y + ev.h * 0.92; // ayak izinin alt kenarı
  const on = Z ? Z.onKutu(ev.x, ev.y, ev.w, ev.h, alt) : false;
  if (kip === "arka" && on) return;
  if (kip === "on" && !on) return;
  const taban = typeof gorsel === "function" ? gorsel("pr-ev-" + ev.k + "-taban") : null;
  if (!taban) return;
  const eski = ctx.globalAlpha;
  if (on) { const a = Z.alfa(ev, ev.x, ev.y, ev.w, ev.h); if (a !== 1) ctx.globalAlpha = eski * a; }
  else ev._solma = 1;
  const az = typeof aeAzHareket === "function" && aeAzHareket(), tab = SANDIK.evler[ev.k];
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.beginPath(); ctx.ellipse(ev.x + ev.w / 2, alt - 2, ev.w * 0.44, ev.h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.drawImage(taban, ev.x, ev.y, ev.w, ev.h);
  const pw = tab.kapiEn * ev.w, ph = pw * ev.kapiOran, px = ev.x + tab.kapiYer[0] * ev.w, py = ev.y + tab.kapiYer[1] * ev.h;
  if (ev.acik) {
    const kapi = gorsel("pr-ev-" + ev.k + "-kapi");
    if (kapi) ctx.drawImage(kapi, px, py, pw, ph);
  } else {
    const cx = ev.kapi.x, cy = py + ph * 0.55, r = Math.max(pw, ph) * 0.75;
    const nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin((simdi / 2000) * Math.PI * 2 + ev.x * 0.01);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(253, 224, 71, ${0.24 + 0.26 * nabiz})`);
    g.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    if (ev.ilerleme > 0) { // bekleme halkası kapının üstünde
      const f = Math.min(1, ev.ilerleme / SANDIK.evBekleme), hr = Math.max(18, pw * 0.42);
      ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath(); ctx.arc(cx, cy, hr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#fde047";
      ctx.beginPath(); ctx.arc(cx, cy, hr, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = eski;
}

// "İçeride arıyor…" perdesi (HUD üstünde, ekran uzayında): kenarlardan kararma, ortada arama simgesi ve metin.
// Az harekette perde kurulmaz (_evGir), bu yüzden burada hareket ayrımı yok; açılış ve kapanış 0,2 sn'de yumuşar.
function evPerdeCiz(ctx) {
  const pd = game && game.evPerde;
  if (!pd || !game.W || !game.H) return;
  const W = game.W, H = game.H, gecen = pd.sure - pd.kalan;
  const k = Math.max(0, Math.min(1, gecen / 0.2, pd.kalan / 0.2));
  const R = Math.hypot(W, H) / 2;
  ctx.save();
  ctx.globalAlpha = k;
  const g = ctx.createRadialGradient(W / 2, H / 2, R * 0.12, W / 2, H / 2, R);
  g.addColorStop(0, "rgba(8, 4, 18, 0.2)");
  g.addColorStop(1, "rgba(8, 4, 18, 0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const cy = H * 0.42;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const simge = typeof gorsel === "function" ? gorsel("ui-ev-ara") : null;
  if (simge) ctx.drawImage(simge, W / 2 - 48, cy - 48, 96, 96);
  else { ctx.font = "800 44px Nunito, sans-serif"; ctx.fillText("🏠🔎", W / 2, cy); }
  ctx.font = "800 20px Nunito, sans-serif";
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10, 5, 24, 0.85)"; ctx.fillStyle = "#fff";
  const metin = t("İçeride arıyor…");
  ctx.strokeText(metin, W / 2, cy + 72);
  ctx.fillText(metin, W / 2, cy + 72);
  ctx.restore();
}

// Taban + kapak (ANM2 parça kalıbı). a: 0 kapalı … 1 açık (kapak menteşesinden SANDIK.parca.aci derece döner).
// Üçte-bir bakışta kapağın derinliği ekranda cos θ, dikliği sin θ ile görünür: dikey ölçek cos θ − 0,8·sin θ.
function sandikParcaCiz(ctx, s, a) {
  const P = SANDIK.parca, b = SANDIK.boy, o = b / P.olcekEn, alt = s.y + b / 2;
  const taban = gorsel(P.taban), kapak = gorsel(P.kapak);
  if (!taban || !kapak) return false;
  const tw = taban.naturalWidth * o, th = taban.naturalHeight * o;
  const kw = kapak.naturalWidth * o, kh = kapak.naturalHeight * o;
  const tUst = alt - th;
  ctx.drawImage(taban, s.x - tw / 2, tUst, tw, th);
  const kx = s.x - kw / 2, ky = tUst + P.kapakBiner * o - kh; // kapağın altı tabanın üstünden 96 px aşağıda
  const mx = kx + P.mentese[0] * kw, my = ky + P.mentese[1] * kh;
  const e = Math.max(0, Math.min(1, a)), yum = 1 - (1 - e) * (1 - e) * (1 - e); // yavaşlayarak açılır
  const th0 = (P.aci * Math.PI / 180) * yum, sy = Math.cos(th0) - 0.8 * Math.sin(th0);
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(1, Math.abs(sy) < 0.02 ? 0.02 * Math.sign(sy || 1) : sy);
  ctx.translate(-mx, -my);
  ctx.drawImage(kapak, kx, ky, kw, kh);
  ctx.restore();
  return true;
}

// Resim yüklenmezse yedek (kod çizimi): kahverengi kutu, altın şerit
function sandikYedekCiz(ctx, s, acik) {
  const b = SANDIK.boy, x = s.x - b / 2, y = s.y - b / 2 + b * 0.25, w = b, h = b * 0.7;
  ctx.save();
  if (acik) ctx.globalAlpha *= 0.6;
  ctx.fillStyle = "#8b5a2b"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#fbbf24"; ctx.fillRect(x, y + h * 0.38, w, h * 0.12); ctx.fillRect(x + w * 0.44, y, w * 0.12, h);
  ctx.strokeStyle = "#3f2a14"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

// Sandık pikapları (drawPickupGovde içinden; ctx pikabın merkezine taşınmış): eşya kesesi, silah + ⏳ rozeti
function sandikPikapCiz(ctx, p) {
  if (p.kind === "esya") {
    if (typeof gorselKutuya === "function" && gorselKutuya(ctx, "pk-esya", -14, -15, 28, 30)) return;
    const k = Object.keys(WEAPONS)[p.value];
    ctx.font = "800 20px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(k ? WEAPONS[k].icon : "🎁", 0, 0);
  } else if (p.kind === "silah") {
    const k = Object.keys(GUNS)[p.value];
    const resim = k && typeof gorselKutuya === "function" && gorselKutuya(ctx, "silah-" + k, -18, -12, 36, 24);
    if (!resim) {
      if (k && typeof drawGunShape === "function") { ctx.save(); drawGunShape(ctx, k, 1); ctx.restore(); }
      else { ctx.font = "800 20px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🔫", 0, 0); }
    }
    if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, "ui-sureli", 6, -18, 14, 14))) {
      ctx.font = "800 11px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("⏳", 13, -11);
    }
  }
}
