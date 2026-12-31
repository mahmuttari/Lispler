// Hayalet Avcıları — NARA1 (karar K12): avcı coşku naraları.
// Kullanıcı: "Her karakter hikayede arasına katıldığı ülke dilinde coşku cümleleri kullansın, her karaktere özgü ses ...
// hayaletlerle karşılaştıkça o ülkenin kendi kültüründe olacak."
// Tetik: 1) en az 6 sn yakında hiç hayalet yokken bir hayalet ilk kez yerel avcının yakınına (NARA.YAKIN) girince "yaklasma";
// 2) yeni bir elit hayalet ya da boss ilk kez görülünce (yakınlık şartı yok) "elit". İki nara arası en az 7 sn;
// avcının son 2 narası tekrarlanmaz. NARA2: baş üstü balon yerine 2,6 sn sol kenar şeridi (#karakter-soz: özgün söz + oyuncunun
// dilinde anlam; save.karakterYazi açıkken), ses audio.enabled ve save.karakterSes açıkken. Yeni türler: iddia (4 sn'de ≥3 yakalama ya da
// her 7. yakalama), zafer (elit/boss yakalama; bekleme 3,5 sn), baslangic (bölüm başı + 1,2 sn, bölüm başına bir kez).
// Veri: nara-veri.js (NARA_VERI). Math.random yok: seçim modül içi xorshift tohumuyla.
const NARA = {
  YAKIN: 300, // NARA1: dünya px
  SESSIZ: 6000, // NARA1: ms, yaklasma narasından önce yakında hayalet olmaması gereken süre
  ARALIK: 7000, // NARA1: ms, iki nara arası en az
  SERIT: 2.6, // NARA2: sn, sol kenar şeridinin ekranda kalma süresi
  SES: 0.9, // NARA1: temel ses düzeyi (× audio._v("sfx"))
  IDDIA_SURE: 4000, // NARA2: ms, art arda yakalama penceresi
  IDDIA_SAYI: 3, // NARA2: pencerede bu kadar yakalama → iddia
  IDDIA_HER: 7, // NARA2: yavaş da olsa her 7. yakalamada iddia
  BASLANGIC: 1200, // NARA2: ms, bölüm başından söze gecikme
  UZAK_SES: 0.7, // NARA-AG: öbür oyuncunun sözü yerelin bu oranı şiddetinde
  UZAK_GEC: 1500, // NARA-AG: ms, ses bundan geç yüklenirse çalınmaz
  UZAK_ERTELE: 1000 // NARA-AG: ms, yerel söz bu süre içinde başladıysa uzak söz bu kadar ertelenir
};
// NARA1: oturum durumu (naraSifirla ile yeni oyunda temizlenir)
const naraDurum = {
  sonYakin: null, // ms: en son yakında hayalet görülen an (null: henüz başlamadı)
  sonNaraT: -Infinity, // ms: son nara anı
  son: null, // son nara {kar, i, an, yazi, tr, ses, t}
  serit: null, // NARA2: {t, sure, ad, yazi, anlam, anlamGizli} sol kenar şeridi (yazı kapalıysa null)
  gecmis: [], gecmisKar: null, // avcının son 2 narasının sırası
  yakinGordu: new WeakSet(), yakinId: new Set(), // yakına girmiş sayılan hayaletler
  elitGordu: new WeakSet(), elitId: new Set(), // görülmüş elit/boss hayaletler
  yuklenenKar: null, // sesleri yüklenen avcı
  olumler: [], olumSay: 0, // NARA2: yerel oyuncunun yakalama anları (son 4 sn) ve oturumdaki yakalama sayısı
  bolumT: null, // NARA2: bekleyen bölüm başı sözünün anı (ms)
  agSira: 0, agI: -1 // NARA-AG: yerel söz sıra sayacı (0..999) ve son sözün dizini (yeni oyunda sıfırlanmaz)
};
let _naraTohum = 0x6d2b79f5; // NARA1: tohumlu sayaç (xorshift32)
function _naraRnd() {
  let x = _naraTohum | 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  _naraTohum = x | 0;
  return (x >>> 0) / 4294967296;
}
// NARA1: hayalet bu kümede ilk kez mi? (kimliği varsa kimlikle, yoksa nesneyle izlenir)
function _naraIlkKez(wk, ids, g) {
  if (g.id != null) { if (ids.has(g.id)) return false; ids.add(g.id); return true; }
  if (wk.has(g)) return false;
  wk.add(g); return true;
}
function _naraListe(kar) {
  return typeof NARA_VERI !== "undefined" && kar && NARA_VERI[kar] && NARA_VERI[kar].length ? NARA_VERI[kar] : null;
}
// NARA1: yalnız seçili avcının 8 sesi tembel yüklenir
function naraSesYukle(kar) {
  if (naraDurum.yuklenenKar === kar) return;
  naraDurum.yuklenenKar = kar;
  const liste = _naraListe(kar);
  if (!liste || typeof audio === "undefined" || typeof audio.loadSample !== "function") return;
  for (const n of liste) {
    if (!n.ses || (audio.samples && audio.samples["nara:" + n.ses])) continue;
    const s = audio.loadSample("nara:" + n.ses, n.ses);
    if (s && typeof s.catch === "function") s.catch(() => {});
  }
}
// NARA1: uygun türden, son 2 dışındaki naralardan tohumlu seçim
function naraSec(an) {
  const P = typeof game !== "undefined" ? game.player : null;
  const kar = P && P.charKey;
  const liste = _naraListe(kar);
  if (!liste) return null;
  if (naraDurum.gecmisKar !== kar) { naraDurum.gecmisKar = kar; naraDurum.gecmis = []; }
  const h = naraDurum.gecmis;
  let aday = [];
  for (let i = 0; i < liste.length; i++) if (liste[i].an === an && h.indexOf(i) < 0) aday.push(i);
  if (!aday.length) for (let i = 0; i < liste.length; i++) if (liste[i].an === an && i !== h[h.length - 1]) aday.push(i);
  if (!aday.length) for (let i = 0; i < liste.length; i++) if (liste[i].an === an) aday.push(i);
  if (!aday.length) return null;
  const i = aday[Math.min(aday.length - 1, Math.floor(_naraRnd() * aday.length))];
  h.push(i);
  if (h.length > 2) h.shift();
  return { i, kar, n: liste[i] };
}
// NARA1/NARA2: sözü at: durum, şerit (karakterYazi), ses (karakterSes); ikisi de kapalıysa yalnız durum ilerler
function naraTetikle(an, now) {
  const s = naraSec(an);
  if (!s) return null;
  const n = s.n;
  naraDurum.sonNaraT = now;
  naraDurum.son = { kar: s.kar, i: s.i, an, yazi: n.yazi, tr: n.tr, ses: n.ses, t: now };
  naraDurum.agSira = ((naraDurum.agSira || 0) + 1) % 1000; naraDurum.agI = s.i; // NARA-AG
  // NARA2: yazı açıksa sol kenar şeridi; kapalıysa şerit hiç gösterilmez
  naraDurum.serit = _naraAyar("karakterYazi") ? _naraSeritYap(s.kar, n, now) : null;
  _naraSeritCiz();
  // NARA2: karakter sesi kapalıysa ses çalınmaz
  if (_naraAyar("karakterSes") && typeof audio !== "undefined" && audio.enabled && n.ses && typeof audio.playSample === "function") {
    audio.playSample("nara:" + n.ses, NARA.SES * (typeof audio._v === "function" ? audio._v("sfx") : 1));
  }
  return naraDurum.son;
}
function naraGuncelle(dt, now) {
  _naraSeritGuncelle(now); // NARA2
  if (typeof game === "undefined" || !game.running) return;
  const P = game.player;
  if (!P || P.dead || P.oldu || P.elendi || (typeof P.hp === "number" && P.hp <= 0)) return;
  if (!_naraListe(P.charKey)) return;
  naraSesYukle(P.charKey);
  if (naraDurum.sonYakin == null) naraDurum.sonYakin = now;
  // NARA2: bölüm başı sözü (naraBolum + 1,2 sn; bölüm başına bir kez, bekleme dolmadıysa atlanır)
  if (naraDurum.bolumT != null && now >= naraDurum.bolumT) {
    naraDurum.bolumT = null;
    if (now - naraDurum.sonNaraT >= NARA.ARALIK) naraTetikle("baslangic", now);
  }
  const gl = game.ghosts;
  if (!gl || !gl.length) return;
  const R2 = NARA.YAKIN * NARA.YAKIN;
  let yakinVar = false, yeniYakin = false, yeniElit = false;
  for (const g of gl) {
    if (!g || g.dead || g.hp <= 0 || !Number.isFinite(g.x) || !Number.isFinite(g.y)) continue;
    if ((g.elit || g.isBoss) && _naraIlkKez(naraDurum.elitGordu, naraDurum.elitId, g)) yeniElit = true;
    const dx = g.x - P.x, dy = g.y - P.y;
    if (dx * dx + dy * dy <= R2) {
      yakinVar = true;
      if (_naraIlkKez(naraDurum.yakinGordu, naraDurum.yakinId, g)) yeniYakin = true;
    }
  }
  const aralikTamam = now - naraDurum.sonNaraT >= NARA.ARALIK;
  if (yeniElit && aralikTamam) naraTetikle("elit", now);
  else if (yeniYakin && aralikTamam && now - naraDurum.sonYakin >= NARA.SESSIZ) naraTetikle("yaklasma", now);
  if (yakinVar) naraDurum.sonYakin = now;
}
// NARA2: yerel oyuncu hayalet yakaladı (game.js killGhost, bana) → elit/boss ise zafer (bekleme yarıya iner),
// değilse 4 sn içinde ≥3 yakalama ya da her 7. yakalamada iddia
function naraOlum(g, now) {
  if (typeof game === "undefined" || !game.running || !g) return null;
  const P = game.player;
  if (!P || P.dead || P.oldu || P.elendi || (typeof P.hp === "number" && P.hp <= 0)) return null;
  if (!_naraListe(P.charKey)) return null;
  const d = naraDurum;
  d.olumSay++;
  d.olumler.push(now);
  while (d.olumler.length && now - d.olumler[0] > NARA.IDDIA_SURE) d.olumler.shift();
  const gecen = now - d.sonNaraT;
  if (g.elit || g.isBoss) return gecen >= NARA.ARALIK / 2 ? naraTetikle("zafer", now) : null;
  if ((d.olumler.length >= NARA.IDDIA_SAYI || d.olumSay % NARA.IDDIA_HER === 0) && gecen >= NARA.ARALIK) {
    d.olumler = [];
    return naraTetikle("iddia", now);
  }
  return null;
}
// NARA2: bölüm başlarken (startGame, nextLevel); söz 1,2 sn sonra naraGuncelle'de atılır
function naraBolum(now) {
  naraDurum.bolumT = (Number.isFinite(now) ? now : performance.now()) + NARA.BASLANGIC;
}
// NARA2: ayar açık mı? (save yoksa ya da alan tanımsızsa açık)
function _naraAyar(k) {
  return typeof save === "undefined" || !save || save[k] !== false;
}
// NARA2: aktif oyun dili (i18n.js DIL)
function _naraDil() {
  return typeof DIL !== "undefined" && DIL ? DIL : "tr";
}
function _naraRtl() {
  const d = _naraDil();
  return typeof DILLER !== "undefined" && DILLER[d] ? DILLER[d].yon === "rtl" : d === "ar";
}
// NARA2: şeridin üstündeki küçük avcı adı
function _naraAvciAdi(kar) {
  const s = String(kar || "");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}
// NARA2: şerit verisi: özgün söz + oyuncunun dilinde anlam (yoksa tr); söz oyuncunun dilindeyse anlam gizli
function _naraSeritYap(kar, n, now) {
  const dil = _naraDil();
  const a = n.anlam || {};
  const anlam = a[dil] || a.tr || n.tr || "";
  return { t: now, sure: NARA.SERIT, ad: _naraAvciAdi(kar), yazi: n.yazi || "", anlam, anlamGizli: n.dil === dil || !anlam };
}
let _naraSeritZaman = 0; // NARA2: kaybolma geçişinden sonra hidden zamanlayıcısı
// NARA2: naraDurum.serit'i #karakter-soz öğesine yansıt (null → 0,25 sn solup gizlenir)
function _naraSeritCiz() {
  const el = typeof document !== "undefined" ? document.getElementById("karakter-soz") : null;
  if (!el) return;
  const s = naraDurum.serit;
  if (_naraSeritZaman) { clearTimeout(_naraSeritZaman); _naraSeritZaman = 0; }
  if (!s) {
    el.classList.remove("acik");
    _naraSeritZaman = setTimeout(() => { _naraSeritZaman = 0; if (!naraDurum.serit) el.hidden = true; }, 250);
    return;
  }
  el.textContent = "";
  const ad = document.createElement("div"); ad.className = "ks-ad"; ad.textContent = s.ad;
  const soz = document.createElement("div"); soz.className = "ks-soz"; soz.dir = "auto"; soz.textContent = s.yazi;
  const an = document.createElement("div"); an.className = "ks-anlam"; an.dir = "auto"; an.textContent = s.anlam; an.hidden = s.anlamGizli;
  el.append(ad, soz, an);
  el.classList.toggle("rtl", _naraRtl());
  el.hidden = false;
  naraSeritYerlestir(); // TTR1
  void el.offsetWidth; // NARA2: opaklık geçişi gizliden başlasın
  el.classList.add("acik");
}
// TTR1 (30 Ara 2026): Dünya Turu'nun küçük haritası (#uh-harita, oyuncu taşıyıp büyütebilir) söz şeridinin ve süreli güç simgelerinin
// (#power-bar) üstüne biniyordu; çakışınca kutunun boş yanına kayarlar. Yatayda önce yana (altı yön kolu), dikeyde önce alta; sığan
// yer yoksa en az örtülen seçilir. Şerit, kayan güç simgelerinden de kaçar.
function naraSeritYerlestir() {
  const al = (k) => document.getElementById(k), harita = al("uh-harita"), guc = al("power-bar"), soz = al("karakter-soz");
  const acik = harita && harita.style.display !== "none" ? harita : null;
  haritadanKacir(guc, [acik]);
  if (soz && !soz.hidden) haritadanKacir(soz, [acik, acik && guc]);
}
function haritadanKacir(el, engeller) {
  if (!el) return;
  el.style.transform = "";
  const s = el.getBoundingClientRect(), pay = 8, W = innerWidth, H = innerHeight;
  const E = engeller.filter(Boolean).map((e) => e.getBoundingClientRect()).filter((h) => h.width && h.height);
  const ortu = (x, y) => E.reduce((n, h) => n + Math.max(0, Math.min(x + s.width, h.right) - Math.max(x, h.left)) * Math.max(0, Math.min(y + s.height, h.bottom) - Math.max(y, h.top)), 0);
  if (!s.width || !s.height || !ortu(s.left, s.top)) return;
  const yan = [], dik = [];
  for (const h of E) { yan.push([h.right + pay, s.top], [h.left - pay - s.width, s.top]); dik.push([s.left, h.bottom + pay], [s.left, h.top - pay - s.height]); }
  let en = null, enO = Infinity;
  for (const [ax, ay] of W > H ? yan.concat(dik) : dik.concat(yan)) {
    const x = Math.max(pay, Math.min(W - pay - s.width, ax)), y = Math.max(pay, Math.min(H - pay - s.height, ay)), o = ortu(x, y);
    if (o < enO) { enO = o; en = [x, y]; }
  }
  el.style.transform = `translate(${Math.round(en[0] - s.left)}px, ${Math.round(en[1] - s.top)}px)`;
}
// NARA2: 2,6 sn dolunca (ya da yazı kapatılınca) şerit kaybolur
function _naraSeritGuncelle(now) {
  const s = naraDurum.serit;
  if (!s) return;
  if ((now - s.t) / 1000 >= s.sure || !_naraAyar("karakterYazi")) { naraDurum.serit = null; _naraSeritCiz(); }
}
function naraSifirla() {
  const d = naraDurum;
  d.sonYakin = null; d.sonNaraT = -Infinity; d.son = null; d.serit = null;
  d.olumler = []; d.olumSay = 0; d.bolumT = null; // NARA2
  _naraSeritCiz(); // NARA2: şerit gizlenir
  d.gecmis = []; d.gecmisKar = null;
  d.yakinGordu = new WeakSet(); d.yakinId = new Set();
  d.elitGordu = new WeakSet(); d.elitId = new Set();
  d.yuklenenKar = null;
}
window.NARA = NARA;
window.naraGuncelle = naraGuncelle;
window.naraOlum = naraOlum; // NARA2
window.naraBolum = naraBolum; // NARA2
window.naraSifirla = naraSifirla;
// NARA-AG: çevrimiçi ağ değeri (game.js naraGonder): sıra × 64 + söz dizini; henüz söz yoksa -1
function naraAgDeger() {
  return naraDurum.agI >= 0 ? (naraDurum.agSira || 0) * 64 + naraDurum.agI : -1;
}
// NARA-AG: öbür oyuncunun sözü (game.js uzakOyunculariGuncelle → np.nr). İlk görülen değer yalnız kaydedilir (sonradan katılan
// eski sözü duymasın); sonraki her farklı değer bir sözdür. Yerel sözlerin 7 sn kuralını etkilemez (sonNaraT'ye dokunmaz).
function naraUzakGeldi(uid, rp, nr) {
  if (!rp || !Number.isFinite(nr) || nr < 0) return;
  const onceki = rp._naraNr;
  rp._naraNr = nr;
  if (onceki === undefined || onceki === nr) return;
  const kar = rp.charKey, liste = _naraListe(kar), n = liste && liste[nr % 64];
  if (!n) return;
  if (performance.now() - naraDurum.sonNaraT < NARA.UZAK_ERTELE) setTimeout(() => _naraUzakSoyle(kar, n), NARA.UZAK_ERTELE); // yerel söz çalıyor: üst üste binmesin
  else _naraUzakSoyle(kar, n);
}
function _naraUzakSoyle(kar, n) {
  const now = performance.now();
  if (_naraAyar("karakterYazi")) {
    const adi = (typeof CHARACTERS !== "undefined" && CHARACTERS[kar] && CHARACTERS[kar].name) || _naraAvciAdi(kar);
    const el = typeof document !== "undefined" ? document.getElementById("karakter-soz") : null;
    if (el) { const s = _naraSeritYap(kar, n, now); s.ad = adi + ":"; naraDurum.serit = s; _naraSeritCiz(); }
    else if (typeof showToast === "function") showToast(adi + ": " + (n.yazi || ""));
  }
  if (!_naraAyar("karakterSes") || typeof audio === "undefined" || !audio.enabled || !n.ses || typeof audio.playSample !== "function") return;
  const k = "nara:" + n.ses;
  const v = NARA.SES * NARA.UZAK_SES * (typeof audio._v === "function" ? audio._v("sfx") : 1);
  if (audio.samples && audio.samples[k]) { audio.playSample(k, v); return; }
  if (typeof audio.loadSample !== "function") return;
  const bas = performance.now();
  const cal = () => {
    if (performance.now() - bas <= NARA.UZAK_GEC && audio.samples && audio.samples[k] && audio.enabled && _naraAyar("karakterSes")) audio.playSample(k, v);
  };
  const y = audio.loadSample(k, n.ses);
  if (y && typeof y.then === "function") y.then(cal, () => {}); else cal();
}
window.naraAgDeger = naraAgDeger; // NARA-AG
window.naraUzakGeldi = naraUzakGeldi; // NARA-AG
// NARA1: sınama yardımcısı
window.NaraTest = {
  durum: naraDurum,
  sec(an) { const s = naraSec(an); return s && { i: s.i, an: s.n.an, yazi: s.n.yazi }; },
  tetikle(an, now) { return naraTetikle(an, now == null ? performance.now() : now); },
  seritGuncelle(now) { _naraSeritGuncelle(now == null ? performance.now() : now); } // NARA2
};
