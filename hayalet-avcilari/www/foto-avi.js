/* ============================================================
   HAYALET AVCILARI — FOTOĞRAF AVI (FTA1)
   Kullanıcı (20 Aralık 2026) fikri beğendi; tasarım onayı 21 Aralık 2026 ("Başla"):
   - 2-3 bölümde bir (FTA2; ilk hâlinde her bölümde birkaç kez) nadir ve komik bir hayalet birkaç saniyeliğine çıkar (dans eden, güneş gözlüklü, dondurma
     yiyen ...). Önce parıltı ve kıkırdama sesi gelir.
   - O sırada ekranda 📷 düğmesi belirir. Hayaleti ekranın ortasına yakın tutup basınca flaş patlar, fotoğraf çekilir.
     Mermi değerse hayalet kaçar.
   - Menüde "📸 Fotoğraflar" albümü: 24 komik hayalet. İlk fotoğraf para ödülü verir (altın hayalet daha çok). Hayalet
     ekranın ortasına ne kadar yakınsa o kadar çok yıldız (1-3). Daha çok yıldızlı yeni fotoğraf küçük bir ödül daha verir.
   - Tek başına da çevrimiçi de çalışır; her oyuncunun kendi nadir hayaleti vardır (ağa bir şey gitmez). Mağarada çıkmaz.
   Görseller ChatGPT (gorsel/CHATGPT-ISTEMI-FTA.md → www/gorsel/fta/), hareket kodla (süzülme, sallanma, parıltı).
   Sesler ElevenLabs (araclar/ses_uret_fta.py → sfx/oyun/fta*-1.m4a).
   Albüm ödülü (kullanıcı, 21 Aralık 2026: "Bu albümü tamamlamanın bir ödülü olsun. Büyük bir ödül."): 24 fotoğrafın hepsi
   +25.000 💰 ve +300 💎, hepsi 3 yıldız olunca "Usta Fotoğrafçı" +200 💎. Ödül doğrudan kayda yazılır (save.para, save.elmas).
   FTA2 (kullanıcı, 30 Aralık 2026: "Bu nadir hayalet resimleri de çok sık çıkıyor. 2-3 bölümde bir çıkması lazım."): iki çıkış
   arası rastgele 2 ya da 3 bölümdür, çıkacağı bölümde bir kez görünür. Sayaç (k.n: kaç bölüm sonra, 1 = bu bölüm) kayıttadır:
   oyunu kapatıp açmak ya da baştan başlamak sıfırlamaz. Bölüm, içinde çıkış anı (18-45 sn oynanan süre) dolunca ya da bir
   ileri bölüme geçilince bir kez sayılır; hemen çıkıp yeniden başlamak saydırmaz. Ülke bölümlerinde de aynıdır.
   Kayıt: save.fotoAvi = { f: { "<no>": yıldız }, n: çıkışa kalan bölüm, t: albüm ödülü alındı, u: usta ödülü alındı }.
   game.js kancaları: update (ftaKare), render (ftaCiz); index.html menü düğmesi (ftaAlbumAc).
   ============================================================ */

const FTA = {
  AN: [18, 45], BOLUM_ARA: [2, 3], SURE: 5600, ALTIN_SURE: 4000, R: 36, BOY: 92,
  TAMAM_PARA: 25000, TAMAM_ELMAS: 300, USTA_ELMAS: 200, // albüm ödülü (kullanıcı, 21 Ara: "Bu albümü tamamlamanın bir ödülü olsun. Büyük bir ödül.")
  ODUL: 30, ALTIN_ODUL: 100, YILDIZ_ODUL: 10, TEKRAR_ODUL: 5, SAYI: 24, ALTIN: 24, UZAK_MIN: 150,
};

const FTA_ADLAR = [
  "Disko Hayalet", "Havalı Gözlüklü", "Dondurmacı", "Balonlu Sakız", "Parti Hayaleti", "Uykucu",
  "Aşçı Hayalet", "Rockçı", "Süper Hayalet", "Kaykaycı", "Hokkabaz", "Dalgıç",
  "Kral Hayalet", "Özçekimci", "Hapşırık", "Kovboy", "Kitap Kurdu", "Pizzacı",
  "Balkabağı Kask", "Ressam", "Pervaneli", "Astronot", "Gökkuşağı Dostu", "Altın Hayalet",
];

const fta = { bolum: 0, sure: 0, an: 0, sayildi: false, h: null, resim: {}, btn: null, foto: null, ses: {}, sonCek: 0 };

function ftaKayit() {
  if (typeof save !== "object" || !save) return { f: {} };
  let k = save.fotoAvi;
  if (!k || typeof k !== "object" || Array.isArray(k)) k = save.fotoAvi = { f: {} };
  if (!k.f || typeof k.f !== "object" || Array.isArray(k.f)) k.f = {};
  return k;
}

function ftaSayi() {
  const f = ftaKayit().f;
  let n = 0;
  for (let i = 1; i <= FTA.SAYI; i++) if (f[i] > 0) n++;
  return n;
}

function ftaYol(no) { return "gorsel/fta/f" + String(no).padStart(2, "0") + ".webp"; }

function ftaResim(no) {
  let r = fta.resim[no];
  if (!r) { r = fta.resim[no] = new Image(); r.src = ftaYol(no); }
  return r;
}

// Açılışta bütün fotoğraf hayaletleri sıraya girer (çıkış bölümün en erken 18. saniyesinde; o zamana iner)
setTimeout(() => { for (let i = 1; i <= FTA.SAYI; i++) ftaResim(i); new Image().src = "gorsel/fta/fta-kamera.webp"; new Image().src = "gorsel/fta/fta-cerceve.webp"; }, 0);

function ftaRastgele(a) { return a[0] + Math.random() * (a[1] - a[0]); }

// ---- Çıkış sayacı (FTA2) -------------------------------------------------------------------------------------------
function ftaBolumAra() { return FTA.BOLUM_ARA[0] + Math.floor(Math.random() * (FTA.BOLUM_ARA[1] - FTA.BOLUM_ARA[0] + 1)); }

// Çıkışa kalan bölüm (1 = bu bölüm); eksik ya da bozuk kayıtta yeniden çekilir
function ftaKalan() {
  const k = ftaKayit();
  if (!Number.isInteger(k.n) || k.n < 1 || k.n > FTA.BOLUM_ARA[1]) k.n = ftaBolumAra();
  return k.n;
}

function ftaBolumSay() {
  fta.sayildi = true;
  const n = ftaKalan();
  if (n <= 1) return; // sıradaki bölümde çıkacak: sayaç 1'de bekler
  ftaKayit().n = n - 1;
  if (typeof persistSave === "function") persistSave();
}

function ftaBolumBasi() {
  if (fta.bolum && game.level > fta.bolum && !fta.sayildi) ftaBolumSay(); // çıkış anı gelmeden biten bölüm de sayılır
  fta.bolum = game.level; fta.sure = 0; fta.sayildi = false;
  fta.an = ftaRastgele(FTA.AN);
}

// Albüm dolana kadar yalnız çekilmemiş hayaletler çıkar (kullanıcı onayı, 30 Aralık 2026), dolunca hepsi; altın hayalet en nadiri
function ftaSec() {
  const f = ftaKayit().f, agirlik = [], dolu = ftaSayi() === FTA.SAYI;
  let top = 0;
  for (let i = 1; i <= FTA.SAYI; i++) {
    const w = !dolu && f[i] > 0 ? 0 : i === FTA.ALTIN ? 0.6 : 2;
    agirlik.push(w); top += w;
  }
  let r = Math.random() * top;
  for (let i = 0; i < agirlik.length; i++) { r -= agirlik[i]; if (agirlik[i] && r <= 0) return i + 1; }
  return 1;
}

function ftaCalisir() {
  return typeof game !== "undefined" && game && game.running && !game.paused && !game.menude && game.player && !game.player.dead;
}

// ---- Oyun döngüsü ----------------------------------------------------------------------------------------------------
function ftaKare(dt, now) {
  if (!ftaCalisir()) { if (fta.h && !fta.h.kacis) ftaBitir(false); return; }
  if (fta.bolum !== game.level) ftaBolumBasi();
  if (!fta.sayildi) {
    fta.sure += dt;
    if (fta.sure >= fta.an && !fta.h) { if (ftaKalan() <= 1) ftaCikar(now); else ftaBolumSay(); }
  }
  const h = fta.h;
  if (!h) return;
  const yas = (now - h.dogus) / 1000;
  if (h.kacis) {
    const k = (now - h.kacis) / 650;
    h.y -= dt * 420; h.x += dt * h.kacYon * 160;
    if (k >= 1) { fta.h = null; ftaDugme(false); }
    return;
  }
  // Komik süzülme: her hayalet kendi yolunu çizer (sekiz çizer, zıplar, döner)
  const tur = h.no % 4;
  if (tur === 0) { h.x = h.x0 + Math.sin(yas * 1.4) * 46; h.y = h.y0 + Math.sin(yas * 2.8) * 18; }
  else if (tur === 1) { h.x = h.x0 + Math.sin(yas * 0.9) * 60; h.y = h.y0 - Math.abs(Math.sin(yas * 3.2)) * 34; }
  else if (tur === 2) { h.x = h.x0 + Math.cos(yas * 1.7) * 36; h.y = h.y0 + Math.sin(yas * 1.7) * 26; }
  else { h.x = h.x0 + Math.sin(yas * 2.2) * 24; h.y = h.y0 + Math.cos(yas * 1.1) * 30; }
  if (now >= h.bitis) { ftaBitir(true); return; }
  // Mermi değerse kaçar
  const ml = game.projectiles || [];
  for (const p of ml) {
    if (Math.hypot(p.x - h.x, p.y - h.y) < FTA.R + 8) {
      if (typeof showFloat === "function") showFloat(t("Kaçtı! Fotoğrafını çek, vurma!"), h.x, h.y - 50, "#c4b5fd");
      ftaBitir(true);
      return;
    }
  }
}

function ftaCikar(now) {
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 800, H = game.H || 450, p = game.player;
  let x = 0, y = 0;
  for (let i = 0; i < 12; i++) {
    x = cam.x + W * (0.18 + Math.random() * 0.64);
    y = cam.y + H * (0.2 + Math.random() * 0.55);
    if (Math.hypot(x - p.x, y - p.y) >= FTA.UZAK_MIN) break;
  }
  x = Math.max(60, Math.min((game.worldW || W) - 60, x));
  y = Math.max(60, Math.min((game.worldH || H) - 60, y));
  const no = ftaSec(), r = ftaResim(no);
  if (!(r.complete && r.naturalWidth)) { fta.an = fta.sure + 1.5; return; } // resim inmeden çıkmaz (açılışta yüzlerce resim sırada)
  fta.sayildi = true; ftaKayit().n = ftaBolumAra(); // bu bölümün hakkı kullanıldı; sıradaki 2 ya da 3 bölüm sonra
  if (typeof persistSave === "function") persistSave();
  fta.h = { no, x0: x, y0: y, x, y, dogus: now, bitis: now + (no === FTA.ALTIN ? FTA.ALTIN_SURE : FTA.SURE), kacis: 0, kacYon: Math.random() < 0.5 ? -1 : 1 };
  if (typeof spawnHitParticles === "function") spawnHitParticles(x, y);
  ftaSes("ftaBelir");
  ftaDugme(true);
}

// Hayalet gider; kacti: kıkırdayarak uçar
function ftaBitir(kacti) {
  const now = performance.now();
  if (fta.h && !fta.h.kacis) {
    fta.h.kacis = now;
    if (kacti) ftaSes("ftaKac");
  }
  if (!fta.h) ftaDugme(false);
  ftaDugme(false);
}

// ---- Çizim (dünya koordinatı) ----------------------------------------------------------------------------------------
function ftaCiz(ctx) {
  const h = fta.h;
  if (!h) return;
  const now = performance.now(), yas = (now - h.dogus) / 1000;
  let alfa = Math.min(1, yas / 0.35), olcek = 0.6 + 0.4 * Math.min(1, yas / 0.35) + Math.sin(yas * 5) * 0.04;
  if (h.kacis) { const k = Math.min(1, (now - h.kacis) / 650); alfa *= 1 - k; olcek *= 1 - 0.4 * k; }
  else if (h.bitis - now < 900) alfa *= 0.55 + 0.45 * Math.abs(Math.sin(now / 90)); // gitmek üzere: yanıp söner
  const r = fta.resim[h.no], boy = FTA.BOY * olcek;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alfa);
  ctx.translate(h.x, h.y);
  ctx.rotate(Math.sin(yas * 3.1) * 0.14);
  if (r && r.complete && r.naturalWidth) {
    ctx.shadowColor = h.no === FTA.ALTIN ? "rgba(253, 224, 71, 0.95)" : "rgba(196, 181, 253, 0.9)";
    ctx.shadowBlur = 16 + Math.sin(yas * 6) * 8;
    ctx.drawImage(r, -boy / 2, -boy / 2, boy, boy);
  } else if (typeof drawGhost === "function") {
    ctx.restore();
    drawGhost(ctx, { x: h.x, y: h.y, r: 22, size: 40, hp: 1, maxHp: 1, speed: 0, vx: 0, vy: 0 }); // yedek: resim inmediyse
    return;
  }
  ctx.restore();
}

// ---- Fotoğraf çekme --------------------------------------------------------------------------------------------------
function ftaCek() {
  const h = fta.h, now = performance.now();
  if (!h || h.kacis || !ftaCalisir() || now - fta.sonCek < 300) return false;
  fta.sonCek = now;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 800, H = game.H || 450;
  const sx = h.x - cam.x, sy = h.y - cam.y;
  ftaFlas();
  ftaSes("ftaCek");
  if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) {
    if (typeof showFloat === "function") showFloat(t("Kadrajda değil!"), game.player.x, game.player.y - 50, "#fca5a5");
    return false;
  }
  const d = Math.hypot(sx - W / 2, sy - H / 2) / (Math.min(W, H) / 2);
  const yildiz = d < 0.32 ? 3 : d < 0.62 ? 2 : 1;
  const k = ftaKayit(), onceki = k.f[h.no] || 0;
  let para = FTA.TEKRAR_ODUL;
  if (!onceki) para = h.no === FTA.ALTIN ? FTA.ALTIN_ODUL : FTA.ODUL;
  else if (yildiz > onceki) para = FTA.YILDIZ_ODUL;
  k.f[h.no] = Math.max(onceki, yildiz);
  game.runPara = (game.runPara || 0) + para;
  const buyuk = ftaAlbumOdulu();
  if (typeof persistSave === "function") persistSave();
  if (buyuk) setTimeout(() => ftaKutlama(buyuk), 2900);
  h.kacis = now; h.kacYon = 0; // fotoğrafı çekilen hayalet mutlu mutlu uçar
  ftaDugme(false);
  ftaFotoGoster(h.no, yildiz, !onceki, para, yildiz > onceki && onceki > 0);
  if (!onceki) setTimeout(() => ftaSes("ftaYeni"), 350);
  return { yildiz, para, yeni: !onceki };
}

// Albüm tamamlanınca büyük ödül (bir kez); hepsi 3 yıldızsa usta ödülü (bir kez)
function ftaAlbumOdulu() {
  const k = ftaKayit();
  let tamam = false, usta = false;
  if (!k.t && ftaSayi() === FTA.SAYI) {
    k.t = 1; tamam = true;
    save.para = (save.para || 0) + FTA.TAMAM_PARA;
    save.elmas = (save.elmas || 0) + FTA.TAMAM_ELMAS;
  }
  let hepsi3 = true;
  for (let i = 1; i <= FTA.SAYI; i++) if ((k.f[i] || 0) < 3) { hepsi3 = false; break; }
  if (!k.u && hepsi3) {
    k.u = 1; usta = true;
    save.elmas = (save.elmas || 0) + FTA.USTA_ELMAS;
  }
  if (typeof updateMenuStats === "function") try { updateMenuStats(); } catch (_) {}
  return tamam || usta ? { tamam, usta } : null;
}

// Kutlama: altın hayalet büyüyüp sallanır, konfeti patlar, ödül yazısı
function ftaKutlama(o) {
  const el = document.createElement("div");
  el.id = "fta-kutlama"; el.className = "fta-kutlama";
  let h = `<div class="fta-kutlama-kutu"><div class="fta-kutlama-resim"></div>`;
  if (o.tamam) h += `<h2>📸 ${escapeHtml(t("ALBÜM TAMAM!"))}</h2><p>${escapeHtml(t("24 komik hayaletin hepsinin fotoğrafını çektin!"))}</p><div class="fta-kutlama-odul">+${FTA.TAMAM_PARA.toLocaleString("tr-TR")} 💰  +${FTA.TAMAM_ELMAS} 💎</div>`;
  if (o.usta) h += `<h2>🏆 ${escapeHtml(t("USTA FOTOĞRAFÇI!"))}</h2><p>${escapeHtml(t("Bütün fotoğraflar 3 yıldız!"))}</p><div class="fta-kutlama-odul">+${FTA.USTA_ELMAS} 💎</div>`;
  h += `<button class="btn btn-big" type="button">${escapeHtml(t("Harika!"))}</button></div>`;
  el.innerHTML = h;
  el.querySelector(".fta-kutlama-resim").style.backgroundImage = `url("${ftaYol(FTA.ALTIN)}")`;
  const kapat = () => el.remove();
  el.querySelector("button").addEventListener("click", kapat);
  el.addEventListener("click", (e) => { if (e.target === el) kapat(); });
  const oyunda = bldOyunda(); // BLD1: oyun sürerken küçük kart olarak sağ üstte, kendiliğinden kapanır
  bildirimKap().appendChild(el);
  if (oyunda) setTimeout(kapat, 6500);
  const r = el.querySelector(".fta-kutlama-resim");
  r.animate && r.animate([{ transform: "scale(0.2) rotate(-20deg)" }, { transform: "scale(1.15) rotate(8deg)", offset: 0.4 }, { transform: "scale(1) rotate(-4deg)" }], { duration: 900, easing: "ease-out" });
  setTimeout(() => { r.animate && r.animate([{ transform: "translateY(0) rotate(-5deg)" }, { transform: "translateY(-10px) rotate(5deg)" }, { transform: "translateY(0) rotate(-5deg)" }], { duration: 1600, iterations: Infinity, easing: "ease-in-out" }); }, 900);
  if (typeof konfetiPatlat === "function") try { konfetiPatlat(); } catch (_) {}
  ftaSes("ftaYeni");
  setTimeout(() => ftaSes("ftaBelir"), 700);
}

function ftaFlas() {
  const el = document.createElement("div");
  el.style.cssText = "position:fixed;inset:0;background:#fff;pointer-events:none;z-index:70;opacity:0.35;"; // BLD1: flaş oyunu örtmesin, yarı saydam
  document.body.appendChild(el);
  const a = el.animate ? el.animate([{ opacity: 0.35 }, { opacity: 0 }], { duration: 260, easing: "ease-out" }) : null;
  setTimeout(() => el.remove(), 440);
  return a;
}

function ftaYildizMetni(n) { return "⭐".repeat(n) + "☆".repeat(3 - n); }

// Çekilen fotoğraf: polaroid çerçevede hayalet, yıldızlar ve ödül; büyüyüp sallanarak gelir, sonra kaybolur
function ftaFotoGoster(no, yildiz, yeni, para, dahaIyi) {
  if (fta.foto) fta.foto.remove();
  const el = document.createElement("div");
  el.id = "fta-foto"; el.className = "fta-foto";
  el.innerHTML = `<div class="fta-polaroid"><div class="fta-polaroid-ic"></div></div>` +
    `<div class="fta-foto-ad">${escapeHtml(t(FTA_ADLAR[no - 1]))}</div>` +
    `<div class="fta-foto-yildiz">${ftaYildizMetni(yildiz)}</div>` +
    `<div class="fta-foto-odul">${yeni ? escapeHtml(t("Yeni fotoğraf!")) + " " : dahaIyi ? escapeHtml(t("Daha iyi fotoğraf!")) + " " : ""}+${para} 💰</div>`;
  el.querySelector(".fta-polaroid-ic").style.backgroundImage = `url("${ftaYol(no)}")`;
  const oyunda = bldOyunda();
  bildirimKap().appendChild(el); // BLD1: oyunda sağ üstte küçük kart
  fta.foto = el;
  if (el.animate) {
    el.animate(oyunda ? [
      { transform: "translateX(60px) scale(0.6) rotate(10deg)", opacity: 0 },
      { transform: "translateX(0) scale(1.06) rotate(-3deg)", opacity: 1, offset: 0.14 },
      { transform: "translateX(0) scale(1) rotate(1.5deg)", opacity: 1, offset: 0.3 },
      { transform: "translateX(0) scale(1) rotate(-1.5deg)", opacity: 1, offset: 0.87 },
      { transform: "translateX(50px) scale(0.8) rotate(6deg)", opacity: 0 },
    ] : [
      { transform: "translate(-50%, -50%) scale(0.3) rotate(-14deg)", opacity: 0 },
      { transform: "translate(-50%, -50%) scale(1.08) rotate(4deg)", opacity: 1, offset: 0.16 },
      { transform: "translate(-50%, -50%) scale(1) rotate(-3deg)", opacity: 1, offset: 0.3 },
      { transform: "translate(-50%, -50%) scale(1) rotate(2deg)", opacity: 1, offset: 0.85 },
      { transform: "translate(-50%, -80%) scale(0.6) rotate(8deg)", opacity: 0 },
    ], { duration: 2800, easing: "ease-in-out" });
    const ic = el.querySelector(".fta-polaroid-ic");
    ic.animate && ic.animate([{ transform: "translateY(0) rotate(-5deg)" }, { transform: "translateY(-6px) rotate(5deg)" }, { transform: "translateY(0) rotate(-5deg)" }], { duration: 1200, iterations: 3 });
  }
  setTimeout(() => { if (fta.foto === el) fta.foto = null; el.remove(); }, 2850);
}

// ---- 📷 düğmesi ---------------------------------------------------------------------------------------------------
// FTA3: düğme başka bir şeyin üstüne binmesin (çevrimiçinde oyuncu listesinin 2.-4. satırlarını kapatıyordu).
// Alışılmış yeri (style.css) boşsa orada kalır; doluysa ona en yakın boş yere geçer. Oyuncunun taşıdığı düğmelere dokunulmaz, onlar engel sayılır.
const FTA_ENGEL = "button:not(#fta-btn), #takim .takim-oyuncu, #screen-game .hud-sira > *, .hud-left > *, #uh-harita, #joystick, #yolculuk-hud, #power-bar .buf";
function ftaYer(b) {
  if (typeof innerWidth !== "number") return;
  b.style.left = b.style.top = b.style.right = "";
  const w = b.offsetWidth, h = b.offsetHeight, W = innerWidth, H = innerHeight, PAY = 6; // pay: düğme nabız gibi büyür
  const gorunur = (e) => typeof e.checkVisibility !== "function" || e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const kutular = (sec) => [...document.querySelectorAll(sec)].map((e) => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width && r.height && r.right > 0 && r.bottom > 0 && r.left < W && r.top < H && gorunur(e)).map(([, r]) => r);
  const alan = (x, y, l) => l.reduce((t, r) => t + Math.max(0, Math.min(x + w + PAY, r.right) - Math.max(x - PAY, r.left)) * Math.max(0, Math.min(y + h + PAY, r.bottom) - Math.max(y - PAY, r.top)), 0);
  const engel = kutular(FTA_ENGEL), x0 = b.offsetLeft, y0 = b.offsetTop;
  const yigin = document.getElementById("bld-yigin"), yr = yigin && yigin.getBoundingClientRect();
  if (yr && yr.width) engel.push({ left: yr.left, right: yr.right, top: yr.top, bottom: yr.top + 170 }); // bulma kartı sonradan gelir, yeri hep boş kalsın
  if (!alan(x0, y0, engel)) { b._yer = null; return; }
  const G = typeof dugmeGuvenli === "function" ? dugmeGuvenli() : { l: 0, t: 0, r: 0, b: 0 };
  let yer = b._yer;
  if (!yer || yer.W !== W || yer.H !== H || alan(yer.x, yer.y, engel)) {
    const genis = engel.concat(kutular("#karakter-soz, .kol-bildirim")); // geçici balon ve kartlar yalnız yeni yer aranırken sayılır
    let iyi = null;
    const dene = (x, yy) => {
      const orta = Math.hypot(x + w / 2 - W / 2, yy + h / 2 - H / 2) < 100 ? 1e4 : 0; // oyuncunun kendisi
      const puan = (alan(x, yy, genis) + orta) * 100 + Math.hypot(x - x0, yy - y0);
      if (!iyi || puan < iyi.puan) iyi = { x, y: yy, W, H, puan };
    };
    for (let x = Math.ceil(G.l + PAY); x <= W - G.r - w - PAY; x += 6) for (let yy = Math.ceil(G.t + PAY); yy <= H - G.b - h - PAY; yy += 6) dene(x, yy);
    yer = b._yer = iyi;
  }
  if (yer) { b.style.right = "auto"; b.style.left = yer.x + "px"; b.style.top = yer.y + "px"; }
}
function ftaDugme(goster) {
  let b = fta.btn;
  if (!b) {
    if (!goster) return;
    b = fta.btn = document.createElement("button");
    b.id = "fta-btn"; b.className = "fta-btn"; b.type = "button";
    b.setAttribute("aria-label", t("Fotoğraf çek"));
    const den = new Image();
    den.onload = () => { b.style.backgroundImage = 'url("gorsel/fta/fta-kamera.webp")'; b.textContent = ""; };
    den.src = "gorsel/fta/fta-kamera.webp";
    b.textContent = "📷";
    const bas = (e) => { e.preventDefault(); e.stopPropagation(); ftaCek(); };
    b.addEventListener("pointerdown", bas);
    b.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    document.body.appendChild(b);
  }
  document.body.classList.toggle("fta-dugme-acik", !!goster); // BLD1: bildirimler düğmenin üstüne binmesin
  if (goster) {
    b.style.display = "block";
    ftaYer(b);
    if (b.animate && !b._oynuyor) {
      b._oynuyor = b.animate([{ transform: "scale(1) rotate(-6deg)" }, { transform: "scale(1.14) rotate(6deg)" }, { transform: "scale(1) rotate(-6deg)" }], { duration: 700, iterations: Infinity, easing: "ease-in-out" });
    }
  } else {
    b.style.display = "none";
    if (b._oynuyor) { b._oynuyor.cancel(); b._oynuyor = null; }
  }
}

// Oyun dışına çıkılınca (menü, duraklatma) düğme ve hayalet kalmasın; yeni oyunda bölüm yeniden başlar (k.n kayıtta kalır)
setInterval(() => {
  if (typeof game === "undefined" || !game) return;
  if (!game.running) { if (fta.h) fta.h = null; fta.bolum = 0; ftaDugme(false); }
  else if (game.paused || game.menude) ftaDugme(false);
  else if (fta.h && !fta.h.kacis) ftaDugme(true);
}, 400);

// F tuşu: klavyede fotoğraf çek
document.addEventListener("keydown", (e) => {
  if ((e.key === "f" || e.key === "F") && fta.h && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) ftaCek();
});

// ---- Ses (ElevenLabs) -----------------------------------------------------------------------------------------------
function ftaSes(ad) {
  if (typeof audio === "undefined" || !audio || !audio.enabled) return;
  if (typeof audio.init === "function" && !audio.ctx) audio.init();
  const ctx = audio.ctx;
  if (!ctx) return;
  const cal = (buf) => {
    try {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = 0.8; src.buffer = buf; src.connect(g); g.connect(typeof audio._cikis === "function" ? audio._cikis() : ctx.destination); src.start();
    } catch (_) {}
  };
  const tm = fta.ses[ad];
  if (tm && tm !== "yok" && tm !== "yukleniyor") return cal(tm);
  if (tm) return;
  fta.ses[ad] = "yukleniyor";
  fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ctx.decodeAudioData(b)).then((buf) => { fta.ses[ad] = buf; cal(buf); })
    .catch(() => { fta.ses[ad] = "yok"; });
}

// ---- 📸 Fotoğraf albümü --------------------------------------------------------------------------------------------
function ftaAlbumAc() {
  const f = ftaKayit().f;
  let el = document.getElementById("fta-album");
  if (!el) {
    el = document.createElement("div");
    el.id = "fta-album"; el.className = "kol-album fta-album";
    el.addEventListener("click", (e) => { if (e.target === el) ftaAlbumKapat(); });
    document.body.appendChild(el);
  }
  let h = `<div class="kol-album-kutu"><div class="kol-album-ust"><h2>📸 ${escapeHtml(t("Fotoğraflar"))}</h2><span class="kol-album-say">${ftaSayi()}/${FTA.SAYI}</span>` +
    `<button class="kol-kapat" onclick="ftaAlbumKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<p class="kol-album-ipucu">${escapeHtml(t("Nadir komik hayaletler birkaç saniyeliğine çıkar. Vurma! 📷 düğmesine bas, fotoğrafını çek. Ekranın ortasına ne kadar yakınsa o kadar çok yıldız."))}</p><div class="fta-izgara">`;
  for (let i = 1; i <= FTA.SAYI; i++) {
    const y = f[i] || 0;
    h += y > 0
      ? `<div class="fta-kart var${i === FTA.ALTIN ? " altin" : ""}"><div class="fta-kart-foto" style="background-image:url('${ftaYol(i)}');animation-delay:-${(i * 0.37) % 2}s"></div><span class="fta-kart-ad">${escapeHtml(t(FTA_ADLAR[i - 1]))}</span><span class="fta-kart-yildiz">${ftaYildizMetni(y)}</span></div>`
      : `<div class="fta-kart yok"><div class="fta-kart-foto golge" style="background-image:url('${ftaYol(i)}')"></div><span class="fta-kart-ad">?</span></div>`;
  }
  const k = ftaKayit();
  h += `</div><p class="kol-album-alt fta-album-odul">${k.t ? "✅" : "🎁"} ${escapeHtml(t("Albümü tamamla:"))} +${FTA.TAMAM_PARA.toLocaleString("tr-TR")} 💰 +${FTA.TAMAM_ELMAS} 💎<br>${k.u ? "✅" : "🏆"} ${escapeHtml(t("Hepsi 3 yıldız (Usta Fotoğrafçı):"))} +${FTA.USTA_ELMAS} 💎</p></div>`;
  el.innerHTML = h;
  el.classList.add("acik");
}

function ftaAlbumKapat() {
  const el = document.getElementById("fta-album");
  if (el) el.classList.remove("acik");
}
