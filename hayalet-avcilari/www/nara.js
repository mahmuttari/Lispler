// Hayalet Avcıları — NARA1 (karar K12): avcı coşku naraları.
// Kullanıcı: "Her karakter hikayede arasına katıldığı ülke dilinde coşku cümleleri kullansın, her karaktere özgü ses ...
// hayaletlerle karşılaştıkça o ülkenin kendi kültüründe olacak."
// Tetik: 1) en az 6 sn yakında hiç hayalet yokken bir hayalet ilk kez yerel avcının yakınına (NARA.YAKIN) girince "yaklasma";
// 2) yeni bir elit hayalet ya da boss ilk kez görülünce (yakınlık şartı yok) "elit". İki nara arası en az 7 sn;
// avcının son 2 narası tekrarlanmaz. Ses (audio.enabled kapalıysa çalmaz) + 1,6 sn konuşma balonu (her durumda).
// Veri: nara-veri.js (NARA_VERI). Math.random yok: seçim modül içi xorshift tohumuyla.
const NARA = {
  YAKIN: 300, // NARA1: dünya px
  SESSIZ: 6000, // NARA1: ms, yaklasma narasından önce yakında hayalet olmaması gereken süre
  ARALIK: 7000, // NARA1: ms, iki nara arası en az
  BALON: 1.6, // NARA1: sn, balon süresi
  SOLMA: 0.2, // NARA1: sn, son saydamlaşma
  YUKARI: 38, // NARA1: px, oyuncu konumundan (göğüs hizası) balon kuyruğunun ucuna; görsel denetimde 95 başın çok üstündeydi
  SES: 0.9, // NARA1: temel ses düzeyi (× audio._v("sfx"))
  YAZI: "800 15px Nunito, \"Baloo Bhaijaan 2\", \"Noto Sans JP\", sans-serif"
};
// NARA1: Arapça/Farsça harf varsa balon yazısı sağdan sola
const NARA_RTL = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
// NARA1: oturum durumu (naraSifirla ile yeni oyunda temizlenir)
const naraDurum = {
  sonYakin: null, // ms: en son yakında hayalet görülen an (null: henüz başlamadı)
  sonNaraT: -Infinity, // ms: son nara anı
  son: null, // son nara {kar, i, an, yazi, tr, ses, t}
  balon: null, // {yazi, t, sure, rtl}
  gecmis: [], gecmisKar: null, // avcının son 2 narasının sırası
  yakinGordu: new WeakSet(), yakinId: new Set(), // yakına girmiş sayılan hayaletler
  elitGordu: new WeakSet(), elitId: new Set(), // görülmüş elit/boss hayaletler
  yuklenenKar: null // sesleri yüklenen avcı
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
// NARA1: narayı at: durum, balon, ses (ses kapalıysa yalnız balon)
function naraTetikle(an, now) {
  const s = naraSec(an);
  if (!s) return null;
  const n = s.n;
  naraDurum.sonNaraT = now;
  naraDurum.son = { kar: s.kar, i: s.i, an, yazi: n.yazi, tr: n.tr, ses: n.ses, t: now };
  naraDurum.balon = { yazi: n.yazi || "", t: now, sure: NARA.BALON, rtl: NARA_RTL.test(n.yazi || "") };
  if (typeof audio !== "undefined" && audio.enabled && n.ses && typeof audio.playSample === "function") {
    audio.playSample("nara:" + n.ses, NARA.SES * (typeof audio._v === "function" ? audio._v("sfx") : 1));
  }
  return naraDurum.son;
}
function naraGuncelle(dt, now) {
  if (typeof game === "undefined" || !game.running) return;
  const P = game.player;
  if (!P || P.dead || P.oldu || P.elendi || (typeof P.hp === "number" && P.hp <= 0)) return;
  if (!_naraListe(P.charKey)) return;
  naraSesYukle(P.charKey);
  if (naraDurum.sonYakin == null) naraDurum.sonYakin = now;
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
// NARA1: konuşma balonu (dünya uzayında; kamera dönüşümü render'da uygulanmış)
function naraCiz(ctx, now) {
  const b = naraDurum.balon;
  if (!b || !b.yazi || typeof game === "undefined" || !game.running || !game.player) return;
  const yas = (now - b.t) / 1000;
  if (yas < 0 || yas > b.sure) return;
  const P = game.player;
  let yuk = 0;
  try {
    if (typeof aracOyuncuYuk === "function") yuk += +aracOyuncuYuk(now) || 0;
    if (typeof kopruYukselti === "function") yuk += +kopruYukselti(P.x, P.y) || 0;
  } catch (e) { yuk = 0; }
  const a = Math.max(0, Math.min(1, (b.sure - yas) / NARA.SOLMA));
  if (a <= 0) return;
  const x = P.x, uc = P.y - NARA.YUKARI - yuk;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = NARA.YAZI;
  ctx.direction = b.rtl ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = Math.ceil(ctx.measureText(b.yazi).width) + 18, h = 26, r = 11, k = 7;
  const sx = x - w / 2, sy = uc - k - h;
  ctx.beginPath();
  ctx.moveTo(sx + r, sy);
  ctx.lineTo(sx + w - r, sy);
  ctx.arcTo(sx + w, sy, sx + w, sy + r, r);
  ctx.lineTo(sx + w, sy + h - r);
  ctx.arcTo(sx + w, sy + h, sx + w - r, sy + h, r);
  ctx.lineTo(x + 6, sy + h);
  ctx.lineTo(x, uc);
  ctx.lineTo(x - 6, sy + h);
  ctx.lineTo(sx + r, sy + h);
  ctx.arcTo(sx, sy + h, sx, sy + h - r, r);
  ctx.lineTo(sx, sy + r);
  ctx.arcTo(sx, sy, sx + r, sy, r);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.stroke();
  ctx.fillStyle = "#1d1d28";
  ctx.fillText(b.yazi, x, sy + h / 2 + 1);
  ctx.restore();
}
function naraSifirla() {
  const d = naraDurum;
  d.sonYakin = null; d.sonNaraT = -Infinity; d.son = null; d.balon = null;
  d.gecmis = []; d.gecmisKar = null;
  d.yakinGordu = new WeakSet(); d.yakinId = new Set();
  d.elitGordu = new WeakSet(); d.elitId = new Set();
  d.yuklenenKar = null;
}
window.NARA = NARA;
window.naraGuncelle = naraGuncelle;
window.naraCiz = naraCiz;
window.naraSifirla = naraSifirla;
// NARA1: sınama yardımcısı
window.NaraTest = {
  durum: naraDurum,
  sec(an) { const s = naraSec(an); return s && { i: s.i, an: s.n.an, yazi: s.n.yazi }; },
  tetikle(an, now) { return naraTetikle(an, now == null ? performance.now() : now); }
};
