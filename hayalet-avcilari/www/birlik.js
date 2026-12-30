/* ============================================================
   HAYALET AVCILARI — YARDIMCI BİRLİK (BRL1)
   Mahmut (27 Aralık 2026): "Yardımcı birlik çağırma ekstra gücü deneyelim. Yani atıyorum arkadan okçular veya topçular, işte çeşitli
   silahlı birlikler 3'erli 5'erli geliştirilebilir. Çağırabilelim." ve "Bu birliklerin satın alınmasında ve geliştirilmesinde elmas,
   zümrüt gibi diğer şeyleri kullanalım".
   - Dört birlik: okçu (uzaktan, tek hedef), topçu (gülle, alan hasarı, dağıtır), mızraklı (koşup dürter, iter), buz büyücüsü (yavaşlatır).
   - Zümrütle açılır, elmasla 10. seviyeye kadar gelişir (BRL3, 29 Aralık 2026, Mahmut: "Ek birlik geliştirmeleri
     10 Kademe olsun"): 3 askerle başlar, 7 askere çıkar; hasar ve süre artar. İlk beş seviye değişmedi, eski kayıtlar seviyesini korur.
   - Oyunda boru düğmesi: dokununca seçili birlik avcının arkasından koşarak gelir, arkasında sıra tutar, süre bitince el sallayıp
     gider; düğme BRL.BEKLEME sn dolar. Düğmeye basılı tutunca (ya da sağ tık) birlik seçme paneli açılır.
   - Askerler vurulmaz, hayaletler onları hedef almaz. Boss'a bir çağrıda en çok boss canının BRL.BOSS_ORAN kadarı.
   - DENEME SÜRÜMÜ: yalnız tek kişilik oyunda ve mağara dışında. Çevrimiçi odada düğme gizlidir.
   Hasar totem.js'in totemVur yoluyla. Kayıt: save.birlik = { sv: { okcu: 1, ... }, secili: "okcu" }.
   BRL2 (28 Aralık 2026, Mahmut: "Meshi AI ile onları 3 boyutlu hale getirip öyle ekleyelim. Eklerken çözünürlükleri çok düşmesin."):
   askerler Meshy 3B modelinden 8 yönlü kare sayfası (<tur>-3b.webp, araclar/birlik_kare.mjs); 2B kareler yalnız yedek.
   Görseller ChatGPT (gorsel/CHATGPT-ISTEMI-BIRLIK.md, BR01-BR05 → gorsel/birlik/), sesler ElevenLabs (araclar/ses_uret_brl.py).
   Sınama: test/brl1.test.mjs
   ============================================================ */

const BRL = {
  BEKLEME: 45,                       // sn: birlik gittikten sonra dolma
  ADET: [3, 3, 5, 5, 5, 5, 6, 6, 7, 7],             // seviyeye göre asker sayısı
  GUC: [1, 1.35, 1.35, 1.7, 2.1, 2.5, 2.5, 2.9, 2.9, 3.5],    // hasar katı
  SURE: [18, 20, 22, 25, 28, 30, 32, 34, 37, 40],        // sn
  BEDEL: [20, 45, 90, 160, 220, 290, 370, 460, 560], // 💎 2. … 10. seviye
  BOSS_ORAN: 0.1,
  BOY: 56,                           // px: askerin karesinin yüksekliği
  HUCRE: 256,                        // px: 3B kare sayfasının hücresi (araclar/birlik_kare.mjs: 8 yön × 16 kare)
  BOY3B: 98,                         // px: hücrenin oyundaki boyu (gövde ~58 px, 2,6 kat çözünürlük payı)
  AYAK: 27,                          // px: ayak hizası (merkezden aşağı)
  R: 13,
  UZAK: 520,                         // px: bu kadar geride kalan yeniden arkadan koşar
  GELIS: 300,                        // px: arkadan koşarak geldiği uzaklık
  ADIM: 17,                          // px: bir koşu karesinin yolu (ayak kaymasın)
};
const BRL_SIRA = ["okcu", "mizrak", "buz", "top"];
const BRL_TUR = {
  okcu:   { ad: "Okçular", acik: "Uzaktan ok yağdırır.", zumrut: 15, menzil: 400, ara: 1.0, hasar: 1.0, enAz: 1, on: 0.28, hiz: 620, ses: "brlOk", renk: "#84cc16" },
  mizrak: { ad: "Mızraklılar", acik: "Yaklaşan hayalete koşar, dürter ve geri iter.", zumrut: 20, menzil: 230, ara: 0.9, hasar: 1.6, enAz: 1.5, on: 0.2, ses: "brlMizrak", renk: "#facc15" },
  buz:    { ad: "Buz Büyücüleri", acik: "Buz topu atar, vurduğu hayaletler yavaşlar.", zumrut: 30, menzil: 320, ara: 1.5, hasar: 0.7, enAz: 0.7, on: 0.34, hiz: 420, alan: 78, yavasMs: 1600, ses: "brlBuz", renk: "#38bdf8" },
  top:    { ad: "Topçular", acik: "Gülle atar, düştüğü yerdeki kalabalığı dağıtır.", zumrut: 40, menzil: 340, ara: 2.1, hasar: 2.2, enAz: 2, on: 0.36, hiz: 420, alan: 92, ses: "brlTop", renk: "#f97316" },
};
const BRL_KARE = ["kos1", "kos2", "kos3", "kos4", "kos5", "kos6", "dur", "nisan", "atis", "sevin"];

const brl = {
  resim: {}, kayit: {}, oyuncu: null, anahtar: "",
  tur: "", sv: 1, kalan: 0, sure: 0, bekle: 0,
  asker: [], mermi: [], efekt: [], tt: null,
  yon: { x: 0, y: 1 }, sonX: 0, sonY: 0, sesAn: {}, dugmeYazi: "", basili: 0,
};

// ---- Kayıt ve geliştirme ----
function brlKayit() {
  const k = save.birlik && typeof save.birlik === "object" ? save.birlik : (save.birlik = {});
  if (!k.sv || typeof k.sv !== "object") k.sv = {};
  for (const t0 of BRL_SIRA) k.sv[t0] = Math.max(0, Math.min(BRL.GUC.length, Math.floor(Number(k.sv[t0])) || 0));
  if (!BRL_TUR[k.secili] || !k.sv[k.secili]) k.secili = BRL_SIRA.find((x) => k.sv[x]) || "";
  return k;
}
function brlSv(tur) { return brlKayit().sv[tur] || 0; }
function brlBedel(tur) { // sıradaki adım: { para: "zumrut" | "elmas", n } ya da null (en üst seviye)
  const sv = brlSv(tur);
  return sv >= BRL.GUC.length ? null : sv === 0 ? { para: "zumrut", n: BRL_TUR[tur].zumrut } : { para: "elmas", n: BRL.BEDEL[sv - 1] };
}
function brlYukselt(tur) {
  if (!BRL_TUR[tur]) return false;
  const b = brlBedel(tur);
  if (!b || (save[b.para] || 0) < b.n) return false;
  const k = brlKayit();
  save[b.para] -= b.n;
  k.sv[tur]++;
  if (k.sv[tur] === 1) k.secili = tur;
  persistSave();
  brlDugmeYaz(true);
  return true;
}
function brlSec(tur) {
  if (!brlSv(tur)) return false;
  brlKayit().secili = tur;
  persistSave();
  brlDugmeYaz(true);
  return true;
}

// ---- Görseller ----
function brlYol(ad) { return "gorsel/birlik/" + ad + ".webp"; }
function brlResim(ad) {
  let im = brl.resim[ad];
  if (!im) { im = new Image(); im.decoding = "async"; im.src = brlYol(ad); brl.resim[ad] = im; }
  return im.complete && im.naturalWidth ? im : null;
}
// BRL2: 3B kare sayfası yalnız seçili birlik için yüklenir, öbürleri bellekten bırakılır; yüklenemezse eski 2B kareler
function brlSayfa(tur) { return brlResim(tur + "-3b"); }
function brlSayfaBozuk(tur) { const im = brl.resim[tur + "-3b"]; return !!im && im.complete && !im.naturalWidth; }
function brlResimYukle(tur) {
  for (const t0 of BRL_SIRA) if (t0 !== tur && t0 !== brl.tur) delete brl.resim[t0 + "-3b"];
  brlSayfa(tur);
  for (const a of ["ok", "buz-top", "buz-patla", "dur", "toz"]) brlResim(a);
}

// ---- Ses (ElevenLabs kayıtları; yoksa sessiz) ----
function brlSes(ad, duzey, araMs) {
  if (typeof audio === "undefined" || !audio.enabled || !audio.ctx) return;
  const an = performance.now();
  if (an - (brl.sesAn[ad] || -1e9) < (araMs || 0)) return;
  brl.sesAn[ad] = an;
  const v = brl.kayit[ad];
  if (v === "yok" || v === "yukleniyor") return;
  const cal = (buf) => {
    const s = audio.ctx.createBufferSource(), g = audio.ctx.createGain();
    g.gain.value = duzey * (typeof audio._v === "function" ? audio._v("sfx") : 1);
    s.buffer = buf; s.connect(g); g.connect(audio.ctx.destination); s.start();
  };
  if (v) return cal(v);
  brl.kayit[ad] = "yukleniyor";
  fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((ab) => audio.ctx.decodeAudioData(ab))
    .then((buf) => { brl.kayit[ad] = buf; if (performance.now() - an < 700) cal(buf); }).catch(() => { brl.kayit[ad] = "yok"; });
}

// ---- Çağırma ----
function brlKullanilabilir() {
  return !!(game && game.running && !game.paused && game.player && !game.player.dead && !game.evPerde && !game.devamBekliyor && !online.mode &&
    !(typeof magaraIcinde === "function" && magaraIcinde()));
}
function brlSifirla() {
  brl.oyuncu = game.player; brl.tur = ""; brl.kalan = 0; brl.bekle = 0;
  brl.asker.length = brl.mermi.length = brl.efekt.length = 0;
  brl.sonX = game.player ? game.player.x : 0; brl.sonY = game.player ? game.player.y : 0;
  brl.anahtar = brlAnahtar();
}
function brlAnahtar() { return `${game.level}|${game.worldW}|${game.worldH}`; }

// Askerin sıradaki yeri: avcının arkasında yay; 3 asker tek sıra, fazlası ikinci sırada (en çok 4)
function brlYer(i, n) {
  const P = game.player, on = n > 3 && i >= 3, sayi = on ? n - 3 : Math.min(3, n), j = on ? i - 3 : i;
  const yan = (j - (sayi - 1) / 2) * 58, geri = (on ? 112 : 62) + Math.abs(j - (sayi - 1) / 2) * -6;
  const y = brl.yon;
  return { x: P.x - y.x * geri - y.y * yan, y: P.y - y.y * geri * 0.85 + y.x * yan * 0.85 };
}
function brlSinir(x, y) {
  return { x: Math.max(40, Math.min(game.worldW - 40, x)), y: Math.max(40, Math.min(game.worldH - 40, y)) };
}
function brlEngel(x, y) { return typeof totemEngelli === "function" && totemEngelli(x, y, BRL.R); }
function brlBosYer(x, y) { return (typeof totemYerBul === "function" && totemYerBul(x, y, BRL.R)) || brlSinir(x, y); }

function brlArkadanKoy(a, i, n) { // avcının arkasında, sıradaki yerinin gerisinde başlar
  const h = brlYer(i, n), y = brl.yon;
  const p = brlBosYer(h.x - y.x * BRL.GELIS, h.y - y.y * BRL.GELIS);
  a.x = p.x; a.y = p.y; a.zip = null; a.takil = 0;
}

function brlCagir() {
  if (!brlKullanilabilir()) return false;
  if (brl.oyuncu !== game.player) brlSifirla();
  const k = brlKayit();
  if (!k.secili) { showToast(t("🎺 Önce Mağaza'dan bir birlik aç!")); return false; }
  if (brl.kalan > 0 || brl.asker.length) return false;
  if (brl.bekle > 0) { showToast(t("⏳ Birlik {sn} sn sonra hazır", { sn: Math.ceil(brl.bekle) })); return false; }
  const tur = k.secili, sv = k.sv[tur], n = BRL.ADET[sv - 1];
  brl.tur = tur; brl.sv = sv; brl.sure = brl.kalan = BRL.SURE[sv - 1];
  brl.tt = { bossTavan: BRL.BOSS_ORAN, bossOran: 0, vurus: 0 };
  brl.anahtar = brlAnahtar();
  for (let i = 0; i < n; i++) {
    const a = { i, x: 0, y: 0, sol: false, faz: i * 0.37, durum: "yer", t: 0, sayac: 0.15 + i * 0.17, hedef: null, gecik: i * 0.13, gor: 0, hizli: false, zip: null, takil: 0 };
    brlArkadanKoy(a, i, n);
    brl.asker.push(a);
  }
  brlSes("brlBoru", 0.75);
  showFloat("🎺 " + t(BRL_TUR[tur].ad) + "!", game.player.x, game.player.y - 44);
  if (typeof navigator !== "undefined") navigator.vibrate?.([25, 40, 25]);
  brlDugmeYaz(true);
  return true;
}
function brlGonder() { // süre bitti: sevinç, sonra geriye koşup kaybolur
  brl.kalan = 0; brl.bekle = BRL.BEKLEME;
  for (const a of brl.asker) { a.durum = "sevin"; a.t = -a.i * 0.07; a.hedef = null; }
}

// ---- Güncelleme ----
function brlGuncelle(dt) {
  if (!game.running || game.paused || !game.player) return;
  if (brl.oyuncu !== game.player) brlSifirla();
  if (online.mode) { if (brl.asker.length) brlSifirla(); brlDugmeYaz(); return; }
  const P = game.player;
  // Yürüyüş yönü (yumuşatılmış): sıra avcının arkasında kalır, nişan dönüşünde savrulmaz
  const dx = P.x - brl.sonX, dy = P.y - brl.sonY, yol = Math.hypot(dx, dy);
  brl.sonX = P.x; brl.sonY = P.y;
  brl.pHiz = dt > 0 && yol < 80 ? yol / dt : 0;
  if (yol > 0.4 && yol < 80) {
    const f = Math.min(1, dt * 3.5);
    let x = brl.yon.x + (dx / yol - brl.yon.x) * f, y = brl.yon.y + (dy / yol - brl.yon.y) * f;
    const u = Math.hypot(x, y);
    if (u < 0.05) { x = dx / yol; y = dy / yol; } else { x /= u; y /= u; }
    brl.yon.x = x; brl.yon.y = y;
  }
  if (brl.bekle > 0) brl.bekle = Math.max(0, brl.bekle - dt);
  if (brl.kalan > 0) {
    const an = brlAnahtar();
    if (an !== brl.anahtar) { brl.anahtar = an; brl.mermi.length = 0; brl.asker.forEach((a) => { brlArkadanKoy(a, a.i, brl.asker.length); a.durum = "yer"; a.hedef = null; }); } // yeni bölüm: yine arkadan gelirler
    brl.kalan -= dt;
    if (brl.kalan <= 0 || P.dead) brlGonder();
  }
  for (let i = brl.asker.length - 1; i >= 0; i--) if (brlAskerAdim(brl.asker[i], dt)) brl.asker.splice(i, 1);
  brlMermiAdim(dt);
  for (let i = brl.efekt.length - 1; i >= 0; i--) { const e = brl.efekt[i]; e.t += dt; if (e.t >= e.sure) brl.efekt.splice(i, 1); }
  brlDugmeYaz();
}

function brlEfekt(ad, x, y, sure, boy, aci = 0) { if (brl.efekt.length < 40) brl.efekt.push({ ad, x, y, t: 0, sure, boy, aci }); }

// Hedefe doğru yürür; duvarda kayar, sıkışırsa zıplayarak boş yere geçer. Dönüş: gidilen yol
function brlYuru(a, hx, hy, hiz, dt) {
  if (a.zip) return 0;
  const dx = hx - a.x, dy = hy - a.y, d = Math.hypot(dx, dy);
  if (d < 1) return 0;
  const s = Math.min(d, hiz * dt), x0 = a.x, y0 = a.y;
  const nx = a.x + dx / d * s, ny = a.y + dy / d * s;
  if (!brlEngel(nx, ny)) { a.x = nx; a.y = ny; }
  else if (!brlEngel(nx, a.y) && Math.abs(dx) > 4) a.x = nx;
  else if (!brlEngel(a.x, ny) && Math.abs(dy) > 4) a.y = ny;
  const g = Math.hypot(a.x - x0, a.y - y0);
  if (g < s * 0.35 && d > 24) a.takil += dt; else a.takil = Math.max(0, a.takil - dt * 2);
  if (a.takil > 0.35) {
    const u = Math.min(d, 130), p = brlBosYer(a.x + dx / d * u, a.y + dy / d * u);
    a.zip = { x0: a.x, y0: a.y, x1: p.x, y1: p.y, t: 0, dur: 0.42 };
    a.takil = 0;
  }
  if (g > 0.2) { a.faz += g / BRL.ADIM; brlDon(a, Math.atan2(a.y - y0, a.x - x0), dt); if (Math.abs(dx) > 6) a.sol = dx < 0; }
  return g;
}

function brlHedefSec(a, T) {
  const P = game.player;
  let en = null, enP = 1e9;
  for (const g of game.ghosts) {
    if (!totemHedefMi(g)) continue;
    const d = Math.hypot(g.x - a.x, g.y - a.y);
    if (d > T.menzil || (brl.tur === "mizrak" && Math.hypot(g.x - P.x, g.y - P.y) > T.menzil + 40)) continue;
    let puan = d;
    for (const b of brl.asker) if (b !== a && b.hedef === g) puan += 70; // atışlar dağılsın
    if (typeof yoldasHedefi === "function") for (const b of [game.bot, game.bot2, game.pet]) if (b && yoldasHedefi(b) === g) puan += 60; // YLD1
    if (puan < enP && brlYolAcik(a, g)) { enP = puan; en = g; }
  }
  return en;
}
// ENG1: buz topu düz gider, engelin arkasına atılmaz; ok ve gülle yay çizer, mızraklı koşup vurur
function brlYolAcik(a, g) { return brl.tur !== "buz" || typeof atisYoluAcik !== "function" || atisYoluAcik(a.x, a.y, g); }
function brlHedefCanli(g) { return !!g && g.hp > 0 && game.ghosts.indexOf(g) >= 0; }
function brlHasar(T) { return Math.max(T.enAz, (game.player.damage || 1) * T.hasar) * BRL.GUC[brl.sv - 1]; }

// Dönüş: true = asker gitti
function brlAskerAdim(a, dt) {
  const T = BRL_TUR[brl.tur], P = game.player;
  if (a.gecik > 0) { a.gecik -= dt; return false; }
  a.gor = Math.min(1, a.gor + dt * 4);
  a.kosu = false;
  if (a.zip) {
    const z = a.zip; z.t += dt;
    const f = Math.min(1, z.t / z.dur);
    a.x = z.x0 + (z.x1 - z.x0) * f; a.y = z.y0 + (z.y1 - z.y0) * f;
    if (f >= 1) { a.zip = null; brlEfekt("toz", a.x, a.y + BRL.AYAK - 4, 0.35, 34); }
    return false;
  }
  if (a.durum === "sevin") {
    a.t += dt;
    if (a.t > 0.9) { a.durum = "git"; a.t = 0; }
    return false;
  }
  if (a.durum === "git") {
    a.t += dt;
    const y = brl.yon;
    a.kosu = brlYuru(a, a.x - y.x * 200, a.y - y.y * 200, 300, dt) > 0.2;
    a.gor = Math.max(0, 1 - a.t / 0.9);
    return a.t >= 0.9;
  }
  if (Math.hypot(a.x - P.x, a.y - P.y) > BRL.UZAK) { brlArkadanKoy(a, a.i, brl.asker.length); a.durum = "yer"; a.hedef = null; a.gor = 0; return false; }
  a.sayac -= dt;
  const yer = brlSinir(...Object.values(brlYer(a.i, brl.asker.length)));
  const uzak = Math.hypot(yer.x - a.x, yer.y - a.y), hiz = Math.max(230 * SBT.hizOran, (brl.pHiz || 0) * 1.35);
  if (a.durum === "yer") {
    // YLD1: sırasına ilk varışından sonra asker serbesttir; kendi noktasına gider, durur, bakınır
    if (uzak < 40) a.vardi = true;
    const gez = a.vardi ? yoldasGez(a, { rMin: 62, rMax: 175, engel: brlEngel }, dt) : null;
    if (gez) { a.yuruyor = false; if (!gez.dur) a.kosu = brlYuru(a, gez.x, gez.y, gez.hizKat > 1 ? hiz * gez.hizKat : 230 * SBT.hizOran * gez.hizKat, dt) > 0.2; }
    else if (uzak > 14 || (a.yuruyor && uzak > 5)) { a.yuruyor = true; a.kosu = brlYuru(a, yer.x, yer.y, uzak > 120 ? hiz * 1.25 : hiz, dt) > 0.2; } else a.yuruyor = false;
    if (a.sayac <= 0 && (a.vardi ? Math.hypot(a.x - P.x, a.y - P.y) < 330 : uzak < 170)) {
      const g = brlHedefSec(a, T);
      if (g) { if (a.yg) a.yg.var = false; a.hedef = g; a.durum = brl.tur === "mizrak" ? "saldir" : "nisan"; a.t = 0; }
      else a.sayac = 0.2;
    }
    return false;
  }
  if (a.durum === "saldir") { // mızraklı: hayalete koşar
    a.t += dt;
    if (!brlHedefCanli(a.hedef) || a.t > 1.6 || Math.hypot(a.hedef.x - P.x, a.hedef.y - P.y) > T.menzil + 90) { a.durum = "yer"; a.hedef = null; a.sayac = 0.25; return false; }
    const g = a.hedef, d = Math.hypot(g.x - a.x, g.y - a.y);
    if (d > 44 + (g.r || 0) * 0.6) a.kosu = brlYuru(a, g.x, g.y, 340 * SBT.hizOran, dt) > 0.2;
    else { a.durum = "nisan"; a.t = 0; }
    return false;
  }
  a.t += dt;
  if (a.durum === "nisan") {
    if (!brlHedefCanli(a.hedef) || (a.t >= T.on && !brlYolAcik(a, a.hedef))) a.hedef = brlHedefSec(a, T);
    if (!a.hedef) { a.durum = "yer"; a.sayac = 0.2; return false; }
    if (Math.abs(a.hedef.x - a.x) > 6) a.sol = a.hedef.x < a.x;
    brlDon(a, Math.atan2(a.hedef.y - a.y, a.hedef.x - a.x), dt * 1.6);
    if (a.t >= T.on) { brlAtis(a, T); a.durum = "atis"; a.t = 0; }
    return false;
  }
  if (a.t > 0.26) { a.durum = "yer"; a.hedef = null; a.sayac = T.ara - T.on - 0.26 + a.i * 0.03; } // atis
  return false;
}

function brlAtis(a, T) {
  const g = a.hedef, yon = a.sol ? -1 : 1, x0 = a.x + yon * 24, y0 = a.y - 8;
  brlSes(T.ses, brl.tur === "top" ? 0.5 : 0.4, 110);
  if (brl.tur === "mizrak") {
    const aci = Math.atan2(g.y - a.y, g.x - a.x);
    brlEfekt("dur", a.x + Math.cos(aci) * 40, a.y - 6 + Math.sin(aci) * 40, 0.22, 48, aci);
    if (Math.hypot(g.x - a.x, g.y - a.y) < 80 + (g.r || 0)) {
      totemVur(brl.tt, g, brlHasar(T));
      if (g.hp > 0 && !g.isBoss) { // kısa itme, duvara sokmadan
        const nx = g.x + Math.cos(aci) * 20, ny = g.y + Math.sin(aci) * 20;
        if (typeof collidesWalls !== "function" || !collidesWalls(nx, ny, g.r || 14)) { g.x = nx; g.y = ny; }
      }
    }
    return;
  }
  const d = Math.hypot(g.x - x0, g.y - y0);
  brl.mermi.push({ tur: brl.tur, x0, y0, x: x0, y: y0, g, tx: g.x, ty: g.y, t: 0, dur: Math.max(0.12, d / T.hiz), dmg: brlHasar(T), yay: brl.tur === "top" ? 70 : brl.tur === "okcu" ? Math.min(34, d * 0.1) : 12 });
}

function brlMermiAdim(dt) {
  for (let i = brl.mermi.length - 1; i >= 0; i--) {
    const m = brl.mermi[i], T = BRL_TUR[m.tur];
    if (m.tur !== "top" && brlHedefCanli(m.g)) { m.tx = m.g.x; m.ty = m.g.y; } // ok ve buz topu hedefi izler, gülle düştüğü yere gider
    m.t += dt;
    const f = Math.min(1, m.t / m.dur), ex = m.x, ey = m.cy === undefined ? m.y0 : m.cy;
    m.x = m.x0 + (m.tx - m.x0) * f; m.y = m.y0 + (m.ty - m.y0) * f;
    m.cy = m.y - Math.sin(f * Math.PI) * m.yay;
    m.aci = Math.atan2(m.cy - ey, m.x - ex);
    if (f < 1) continue;
    brl.mermi.splice(i, 1);
    if (m.tur === "okcu") { if (brlHedefCanli(m.g)) totemVur(brl.tt, m.g, m.dmg); continue; }
    if (m.tur === "top") game.effects.push({ type: "boom", x: m.tx, y: m.ty, r: 0, rMax: T.alan, life: 0.4, maxLife: 0.4 });
    else brlEfekt("buz-patla", m.tx, m.ty, 0.45, T.alan * 1.2);
    const son = performance.now() + (T.yavasMs || 0);
    for (const g of game.ghosts.slice()) {
      if (!totemHedefMi(g) || Math.hypot(g.x - m.tx, g.y - m.ty) > T.alan + (g.r || 0) * 0.5) continue;
      if (T.yavasMs) g._kuleBuzSon = Math.max(g._kuleBuzSon || 0, son); // KUL3'ün yavaşlatma yolu
      totemVur(brl.tt, g, m.dmg);
    }
    if (m.tur === "top" && typeof hayaletItmeUygula === "function") hayaletItmeUygula(m.tx, m.ty, T.alan, "bomba");
  }
}

// ---- Çizim ----
function brlKareSec(a) {
  if (a.zip || a.durum === "sevin") return "sevin";
  if (a.durum === "nisan") return "nisan";
  if (a.durum === "atis") return "atis";
  if (a.kosu) return "kos" + (1 + Math.floor(a.faz) % 6);
  return "dur";
}
// 3B sayfanın sütunu: 0–7 koşu, 8 duruş, 9–10 nişan, 11–12 atış, 13–15 sevinç
function brlSutun(a) {
  if (a.zip) return 14;
  if (a.durum === "sevin") return 13 + Math.floor(Math.max(0, a.t) * 7) % 3;
  if (a.durum === "nisan") return a.t < BRL_TUR[brl.tur].on * 0.45 ? 9 : 10;
  if (a.durum === "atis") return a.t < 0.15 ? 11 : 12;
  return a.kosu ? Math.floor(a.faz * 8 / 6) % 8 : 8;
}
// Baktığı yöne kısa yoldan döner; satır = 45°'lik dilim (0 sağ, 2 aşağı)
function brlDon(a, hedef, dt) {
  if (a.aci === undefined) { a.aci = hedef; return; }
  const f = Math.atan2(Math.sin(hedef - a.aci), Math.cos(hedef - a.aci));
  a.aci += Math.abs(f) < 0.02 ? f : f * Math.min(1, dt * 14);
}
function brlSatir(a) { const y = a.aci === undefined ? (a.sol ? Math.PI : 0) : a.aci; return ((Math.round(y / (Math.PI / 4)) % 8) + 8) % 8; }
function brlZeminCiz(ctx) {
  if (brl.oyuncu !== game.player || !brl.asker.length) return;
  const az = typeof aeAzHareket === "function" && aeAzHareket(), an = performance.now() / 1000;
  for (const a of brl.asker.slice().sort((p, q) => p.y - q.y)) {
    if (a.gecik > 0 || a.gor <= 0) continue;
    const syf = brlSayfa(brl.tur), im = syf || !brlSayfaBozuk(brl.tur) ? null : brlResim(brl.tur + "-" + brlKareSec(a)) || brlResim(brl.tur + "-dur");
    let yuk = 0, egim = 0, sx = 1, sy = 1;
    if (a.zip) yuk = Math.sin(Math.min(1, a.zip.t / a.zip.dur) * Math.PI) * 42;
    else if (a.durum === "sevin") yuk = az ? 0 : Math.abs(Math.sin(Math.max(0, a.t) * 9)) * 12;
    else if (a.kosu) { yuk = az ? 0 : Math.abs(Math.sin(a.faz * Math.PI / 3)) * 2; egim = 0.04; }
    else if (a.durum === "nisan") { const f = Math.min(1, a.t / BRL_TUR[brl.tur].on); sx = 1 - 0.05 * f; sy = 1 + 0.03 * f; }
    else if (a.durum === "atis") { const f = 1 - Math.min(1, a.t / 0.26); egim = (brl.tur === "top" ? -0.14 : 0.07) * f; sx = 1 + 0.05 * f; }
    else if (!az) { sy = 1 + Math.sin(an * 3.2 + a.i * 1.7) * 0.018; egim = Math.sin(an * 1.3 + a.i) * 0.015; } // beklerken nefes alır
    ctx.save();
    ctx.globalAlpha = a.gor;
    if (typeof zeminGolgesi === "function") zeminGolgesi(ctx, a.x, a.y + BRL.AYAK, 0.62 * (1 - yuk / 120));
    ctx.translate(a.x, a.y + BRL.AYAK - yuk);
    const ayna = syf ? 1 : a.sol ? -1 : 1;
    ctx.scale(ayna * sx, sy);
    ctx.rotate(syf ? 0 : egim); // 3B karelerde eğim modelin kendisinde
    if (syf) { const H = BRL.HUCRE, b = BRL.BOY3B; ctx.drawImage(syf, brlSutun(a) * H, brlSatir(a) * H, H, H, -b / 2, -b * 0.775, b, b); } // ayak hücrenin %77,5'inde
    else if (im) { const h = BRL.BOY / 0.8, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, -w / 2, -h * 0.94, w, h); } // kesim: ayak %94, gövde %80
    else { ctx.fillStyle = BRL_TUR[brl.tur].renk; ctx.beginPath(); ctx.ellipse(0, -24, 13, 22, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
function brlUstCiz(ctx) {
  if (brl.oyuncu !== game.player) return;
  for (const m of brl.mermi) {
    const ad = m.tur === "okcu" ? "ok" : m.tur === "buz" ? "buz-top" : "", im = ad ? brlResim(ad) : typeof gorsel === "function" ? gorsel("kule-gulle") : null;
    const w = m.tur === "okcu" ? 40 : m.tur === "buz" ? 28 : 26;
    ctx.save();
    if (m.tur === "top") { ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(m.x, m.y + 14, 10, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.translate(m.x, m.cy === undefined ? m.y : m.cy);
    ctx.rotate(m.tur === "okcu" ? m.aci || 0 : m.t * 9);
    if (im) { const h = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, -w / 2, -h / 2, w, h); }
    else { ctx.fillStyle = BRL_TUR[m.tur].renk; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  for (const e of brl.efekt) {
    const im = brlResim(e.ad);
    if (!im) continue;
    const f = e.t / e.sure, w = e.boy * (0.6 + 0.5 * Math.sqrt(f)), h = w * im.naturalHeight / im.naturalWidth;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - f) * 1.8);
    ctx.translate(e.x, e.y); ctx.rotate(e.aci + (e.ad === "buz-patla" ? f * 0.5 : 0));
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

// ---- Düğme ve seçme paneli ----
function brlDugmeYaz(zorla) {
  const el = document.getElementById("birlik-btn");
  if (!el) return;
  const k = brlKayit(), acik = !!(game.running && game.player && !game.player.dead && !game.evPerde && !online.mode && k.secili) &&
    !(typeof magaraIcinde === "function" && magaraIcinde());
  const aktif = brl.kalan > 0;
  const yazi = acik ? `${k.secili}|${k.sv[k.secili]}|${aktif ? "u" + Math.ceil(brl.kalan * 2) : Math.ceil(brl.bekle)}` : "x";
  if (!zorla && yazi === brl.dugmeYazi) return;
  brl.dugmeYazi = yazi;
  el.style.display = acik ? "" : "none";
  if (!acik) return brlPanelKapat();
  const hazir = !aktif && brl.bekle <= 0 && !brl.asker.length;
  el.classList.toggle("hazir", hazir); el.classList.toggle("aktif", aktif); el.classList.toggle("sarjda", !hazir && !aktif);
  el.style.setProperty("--renk", BRL_TUR[k.secili].renk);
  el.style.setProperty("--p", String(aktif ? Math.max(0, brl.kalan / brl.sure) : 1 - brl.bekle / BRL.BEKLEME));
  el.querySelector(".totem-sure").textContent = aktif || hazir ? "" : String(Math.ceil(brl.bekle));
  const kutu = el.querySelector(".birlik-kim");
  if (kutu.dataset.tur !== k.secili) { kutu.dataset.tur = k.secili; kutu.style.backgroundImage = `url('${brlYol(k.secili + "-3b-dur")}')`; brlResimYukle(k.secili); }
  el.setAttribute("aria-label", t("Birlik çağır") + ": " + t(BRL_TUR[k.secili].ad));
  brlDugmeKonumla(el);
}
// Balon ile ilk totemin arasında, halkanın dışında durur (totemler açılınca da yeri değişmez)
function brlDugmeKonumla(el) {
  const inv = document.getElementById("inv-btn"), ir = inv && inv.getBoundingClientRect();
  if (!ir || !ir.width) return;
  if (typeof dugmeSatir === "function" && dugmeSatir("birlik", [el])) return; // DUG2: özel yerleşim
  const sz = Math.max(48, (typeof dugmeBoy === "function" ? dugmeBoy("totem") : 48) + 6);
  const bo = (typeof dugmeSlot === "function" ? dugmeSlot() : 47) * (typeof dugmeOlcek === "function" ? dugmeOlcek() : 1);
  const R = Math.max(bo * 1.8, ir.width / 2 + bo / 2 + 10) + bo + 70, ayna = typeof dugmeAyna === "function" && dugmeAyna();
  const aci = (ayna ? 180 - 215 : 215) * Math.PI / 180;
  const x = Math.max(sz / 2 + 6, Math.min(innerWidth - sz / 2 - 6, ir.left + ir.width / 2 + Math.cos(aci) * R));
  const y = Math.max(sz / 2 + 6, Math.min(innerHeight - sz / 2 - 6, ir.top + ir.height / 2 + Math.sin(aci) * R));
  el.style.setProperty("--bd", sz + "px");
  el.style.left = Math.round(x - sz / 2) + "px"; el.style.top = Math.round(y - sz / 2) + "px";
}
function brlPanelKapat() { const p = document.getElementById("birlik-panel"); if (p) p.classList.remove("open"); }
function brlPanelAc() {
  const p = document.getElementById("birlik-panel"), el = document.getElementById("birlik-btn");
  if (!p || !el) return;
  p.textContent = "";
  const k = brlKayit();
  for (const tur of BRL_SIRA) {
    const sv = k.sv[tur], b = document.createElement("button");
    b.className = "birlik-sec" + (tur === k.secili ? " secili" : "") + (sv ? "" : " kilit");
    b.style.setProperty("--renk", BRL_TUR[tur].renk);
    b.setAttribute("aria-label", t(BRL_TUR[tur].ad));
    b.innerHTML = `<span class="birlik-kim" style="background-image:url('${brlYol(tur + "-3b-dur")}')"></span><span class="birlik-ad">${sv ? "×" + BRL.ADET[sv - 1] : "🔒"}</span>`;
    b.onclick = (e) => { e.stopPropagation(); if (sv) { brlSec(tur); brlPanelKapat(); } else showToast(t("🔒 {ad}: Mağaza'dan {n} 💚 ile açılır", { ad: t(BRL_TUR[tur].ad), n: BRL_TUR[tur].zumrut })); };
    p.appendChild(b);
  }
  p.classList.add("open");
  const r = el.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + "px";
  p.style.top = Math.round(Math.max(8, r.top - h - 12)) + "px";
}
function brlDugmeKur() {
  const el = document.getElementById("birlik-btn");
  if (!el || el._kuruldu) return;
  el._kuruldu = true;
  let bas = 0, uzun = false;
  const birak = () => { clearTimeout(bas); bas = 0; };
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.pointerType === "mouse" && e.button !== 0) return;
    uzun = false; birak();
    bas = setTimeout(() => { bas = 0; uzun = true; brlPanelAc(); if (typeof navigator !== "undefined") navigator.vibrate?.(20); }, 380);
  });
  el.addEventListener("pointerup", (e) => { e.stopPropagation(); if (bas && !uzun) { birak(); brlPanelKapat(); if (typeof aeDugmeZip === "function") aeDugmeZip(el); brlCagir(); } });
  el.addEventListener("pointercancel", birak);
  el.addEventListener("pointerleave", birak);
  el.addEventListener("contextmenu", (e) => { e.preventDefault(); birak(); if (!uzun) brlPanelAc(); });
  el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); if (e.detail === 0) brlCagir(); }); // klavye
  document.addEventListener("pointerdown", (e) => { const p = document.getElementById("birlik-panel"); if (p && p.classList.contains("open") && !p.contains(e.target) && !el.contains(e.target)) brlPanelKapat(); }, true);
  window.addEventListener("resize", () => brlDugmeYaz(true));
}
brlDugmeKur();

// ---- Mağaza (Geliştirmeler sekmesi) ----
function brlMarketBolumu(content) {
  const bas = document.createElement("div");
  bas.className = "upgrade-header";
  bas.innerHTML = t("🎺 <b>Yardımcı Birlikler</b>") + `<br><span class="hint">${t("Oyunda boru düğmesine dokun, birlik arkandan koşup gelsin. Basılı tutunca birlik değişir.")}</span>` +
    `<br><span class="birlik-kese">💚 ${save.zumrut || 0} &nbsp; 💎 ${save.elmas || 0}</span>`;
  content.appendChild(bas);
  for (const tur of BRL_SIRA) {
    const T = BRL_TUR[tur], sv = brlSv(tur), b = brlBedel(tur), oge = document.createElement("div");
    oge.className = "shop-item birlik-oge"; oge.dataset.tur = tur;
    const ozet = (s) => t("{n} asker, güç ×{g}, {sn} sn", { n: BRL.ADET[s - 1], g: BRL.GUC[s - 1], sn: BRL.SURE[s - 1] });
    oge.innerHTML = `<div class="item-icon"><span class="birlik-kim canli" style="--a:url('${brlYol(tur + "-3b-dur")}');--b:url('${brlYol(tur + "-3b-nisan")}');--c:url('${brlYol(tur + "-3b-atis")}')"></span></div>` +
      `<div class="item-info"><div class="item-name">${t(T.ad)}${sv ? " (" + t("Sv {a}/{b}", { a: sv, b: BRL.GUC.length }) + ")" : ""}</div>` +
      `<div class="item-desc">${t(T.acik)}<br>${!sv ? ozet(1) : !b ? ozet(sv) : ozet(sv) + "<br>→ " + ozet(sv + 1)}</div></div>`;
    const btn = document.createElement("button");
    if (!b) { btn.textContent = "MAX"; btn.disabled = true; }
    else {
      btn.textContent = (b.para === "zumrut" ? "💚 " : "💎 ") + b.n;
      btn.disabled = (save[b.para] || 0) < b.n;
      btn.onclick = () => {
        if (brlSv(tur) !== sv || !brlYukselt(tur)) return;
        refreshShop(); konfetiPatlat(); audio.buy();
        showToast(sv ? t("🎺 {ad} {n}. seviyeye çıktı!", { ad: t(T.ad), n: sv + 1 }) : t("🎺 {ad} artık seninle!", { ad: t(T.ad) }));
      };
    }
    oge.appendChild(btn);
    content.appendChild(oge);
  }
}
