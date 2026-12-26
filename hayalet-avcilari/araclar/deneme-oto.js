/* Deneme sayfasına özel otomatik oynatıcı (yalnız deneme; www/ ve Play paketine girmez).
   Kullanıcı (2 Aralık 2026): "Denemenin içine bir oynatıcı koy. Açayım, kendi kendine oynasın. Hem test edilmiş olur."
   Sol üstte 💪'nin altındaki 🤖 düğmesiyle açılır/kapanır (tercih localStorage "deneme-oto"; ilerleme "deneme-oto-ilerleme").
   Açıkken oyunu insan gibi sürer: menüden Dünya Turu ülkelerini ve klasik bölümleri sırayla başlatır (sıra tohumludur, kalınan yer
   saklanır), avcıyı sanal joystick işaretçi olaylarıyla yürütür (oyunun gerçek girdi yolu; ışınlama yok), ateşi oyunun kendi otomatik
   nişanı yapar, düşenleri toplar, sandıkların ve evin yanında durur, köprü geçitlerinden ilerler, silah çubuğu ve balon düğmesine
   tıklar, hikâye/bilmece/oyun sonu pencerelerini kapatır, ölünce yeniden başlar. Satın alma YAPMAZ, çevrimiçi ekranlara girmez.
   Sınama kaydı: window.__denemeOtoRapor() (takilma-kaydi.js belgeye "oto" olarak yazar). 🤖 açılınca 💪 de açılır.
   Her açılışta KAPALI başlar (kullanıcı, 3 Aralık 2026: "Bot daha oyunun başında açık geldi"); yalnız ilerleme saklanır.
   Tank (ARC1, kullanıcı 3 Aralık 2026: "Otomatik oyuncu tankı kullanmayı bilsin"): park halindeki tanka yürür, gerçek "Bin" düğmesine
   basar, içindeyken joystick'le sürer (aracGirdi aynı girdiyi okur), hayaletlere top menzilinde durup "Ateş" düğmesine basar,
   dayanım bitmeden ("Tank yanıyor" eşiği) "İn" düğmesiyle iner; takılırsa da iner.
   Rastgelelik: yalnız tohumlu mulberry32 (Math.random yok). */
(function () {
  "use strict";
  const ANAHTAR = "deneme-oto", ILERLEME = "deneme-oto-ilerleme";
  const depoOku = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const depoYaz = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  let acik = false; // her açılışta kapalı (eski sürümün sakladığı "1" yok sayılır)

  // ---------- tohumlu rastgelelik ----------
  let ilr = { faz: "tur", ulke: 1, kalan: 0, rs: 20261202, bolumTamam: 0, ulkeTamam: 0, olum: 0, oldurme: 0, takilma: 0 };
  try { const j = JSON.parse(depoOku(ILERLEME) || "null"); if (j && typeof j === "object") ilr = Object.assign(ilr, j); } catch (_) {}
  const kaydet = () => depoYaz(ILERLEME, JSON.stringify(ilr));
  function rnd() { // mulberry32; durum ilr.rs'de saklanır
    ilr.rs = (ilr.rs + 0x6D2B79F5) | 0;
    let t = ilr.rs;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ---------- rapor ----------
  const hatalar = [];
  let hataSay = 0, girdiSay = 0, satinAlma = 0, bolumBas = 0, toplamBas = performance.now();
  let takilmaSon = null;
  const oturum = { oldurme: 0, olum: 0, takilma: 0, bolumTamam: 0, ulkeTamam: 0, yenidenBaslat: 0, tankBin: 0, tankIn: 0, tankAtes: 0, tankPatladi: 0, hasar: 0, cekil: 0, temkin: 0, kacis: 0 };
  function hataYaz(m) {
    hataSay++;
    hatalar.push(String(m).slice(0, 200));
    if (hatalar.length > 10) hatalar.shift();
  }
  addEventListener("error", (e) => { if (e && e.message) hataYaz(e.message + (e.filename ? " @" + String(e.filename).split("/").pop() + ":" + e.lineno : "")); });
  addEventListener("unhandledrejection", (e) => { const r = e && e.reason; hataYaz("ret: " + (r && (r.message || r.code) || r)); });
  const oyun = () => (typeof game !== "undefined" ? game : null);
  function mod() {
    const g = oyun();
    if (!g || !g.running) return "menu";
    return g.dunyaTuru ? "tur" : "klasik";
  }
  window.__denemeOtoRapor = () => {
    const g = oyun();
    let ulke = null;
    try { const u = typeof turUlkesi === "function" ? turUlkesi() : null; ulke = u ? u.kod : null; } catch (_) {}
    return {
      acik, faz: ilr.faz, mod: mod(), ulke, bolum: g && g.running ? g.level : null,
      oldurme: ilr.oldurme, olum: ilr.olum, takilma: ilr.takilma, bolumTamam: ilr.bolumTamam, ulkeTamam: ilr.ulkeTamam,
      oturum: Object.assign({}, oturum), tankInNeden: Object.assign({}, tankInNeden), girdi: girdiSay, satinAlma, hataSay, sonHatalar: hatalar.slice(), takilmaSon,
      sureSn: Math.round((performance.now() - toplamBas) / 1000),
    };
  };
  window.__denemeOto = () => acik;

  // ---------- sayaçlar: öldürme, ölüm ----------
  function sar(ad, kanca) {
    const asil = window[ad];
    if (typeof asil !== "function" || asil.__oto) return;
    const yeni = function () { try { kanca.apply(this, arguments); } catch (_) {} return asil.apply(this, arguments); };
    yeni.__oto = true; window[ad] = yeni;
  }
  sar("killGhost", () => { ilr.oldurme++; oturum.oldurme++; sonIlerleme = performance.now(); });
  sar("oyunSonu", (won) => { if (!won && oyun() && !oyun().turBitti) { ilr.olum++; oturum.olum++; } kaydet(); });
  sar("turDevamTeklifi", () => { ilr.olum++; oturum.olum++; });
  sar("aracPatlat", () => { if (acik) oturum.tankPatladi++; });
  sar("damagePlayer", () => { const g = oyun(); if (acik && g && g.player && !(g.player.invuln > 0) && !g.player.dead) oturum.hasar++; }); // DKK1: alınan vuruş
  // Bot mağazaya, karakter seçimine ve çevrimiçi ekranlara hiç girmez; açılırsa sayılır (satın alma kapıları bu ekranlardadır)
  for (const ad of ["openShop", "openCharacters", "openOnline", "openCreateRoom", "openRoomList", "openFriends"]) sar(ad, () => { satinAlma++; });

  // ---------- düğme ve durum yazısı ----------
  const rozet = document.createElement("button");
  rozet.type = "button";
  rozet.setAttribute("aria-label", "Deneme otomatik oynatıcı");
  rozet.style.cssText = "position:fixed;z-index:99999;left:6px;top:calc(env(safe-area-inset-top,0px) + 168px);min-width:44px;min-height:44px;" +
    "border-radius:22px;border:1px solid rgba(255,255,255,.4);background:rgba(20,10,44,.6);color:#fff;font:600 13px system-ui,sans-serif;padding:0 10px;opacity:.75";
  const durumEl = document.createElement("div");
  durumEl.style.cssText = "position:fixed;z-index:99998;left:6px;top:calc(env(safe-area-inset-top,0px) + 216px);max-width:62vw;pointer-events:none;" +
    "font:600 11px/1.25 system-ui,sans-serif;color:#fff;background:rgba(20,10,44,.55);border-radius:8px;padding:2px 7px;display:none";
  const yaz = () => { rozet.textContent = acik ? "🤖 Oto" : "🤖 Kapalı"; rozet.style.opacity = acik ? ".9" : ".45"; durumEl.style.display = acik ? "" : "none"; };
  rozet.addEventListener("click", (e) => {
    e.stopPropagation(); acik = !acik;
    if (acik) gucuAc(); else joystickBirak();
    yaz();
  });
  yaz();
  const ekle = () => { if (document.body) { document.body.appendChild(rozet); document.body.appendChild(durumEl); } };
  if (document.body) ekle(); else addEventListener("DOMContentLoaded", ekle);
  function gucuAc() { // 🤖 açılınca 💪 de açılır (kullanıcı yorulmasın, seri ilerlesin)
    try { if (window.__denemeGuc && !window.__denemeGuc()) { for (const b of document.querySelectorAll("button")) if (/💪/.test(b.textContent)) { b.click(); break; } } } catch (_) {}
  }
  const bicim = (sn) => Math.floor(sn / 60) + ":" + String(Math.floor(sn % 60)).padStart(2, "0");
  function durumYaz() {
    if (!acik) return;
    const g = oyun(), r = window.__denemeOtoRapor();
    const modAd = r.mod === "tur" ? "Dünya Turu" : r.mod === "klasik" ? "Klasik" : "Menü";
    durumEl.textContent = "🤖 " + modAd + (r.ulke && r.mod === "tur" ? " · " + r.ulke : "") + (g && g.running ? " · bölüm " + g.level : "") + " · " + bicim(r.sureSn) +
      " · 👻" + ilr.oldurme + (ilr.olum ? " · 💀" + ilr.olum : "") + (ilr.takilma ? " · ⚠" + ilr.takilma : "") +
      (tank() && tank().icinde ? " · 🚜 " + Math.round(tankOran() * 100) + "%" : oturum.tankBin ? " · 🚜×" + oturum.tankBin : "");
  }

  // ---------- sanal joystick (gerçek işaretçi olayları) ----------
  const PID = 7771;
  let basili = false;
  const joy = () => document.getElementById("joystick");
  function olay(tur, x, y, hedef) {
    const ev = new PointerEvent(tur, { pointerId: PID, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: tur === "pointerup" ? 0 : 1 });
    (hedef || window).dispatchEvent(ev);
  }
  function girdi(dx, dy) { // dx, dy: -1..1
    const g = oyun(), st = joy();
    if (!g || !st) return;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    if (m > 0.02) girdiSay++;
    const rc = st.getBoundingClientRect();
    if (rc.width < 10) { g.inputDir.x = dx; g.inputDir.y = dy; return; } // joystick görünmüyorsa doğrudan girdi durumu
    const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
    const maxR = Math.max(40, Math.min(rc.width, rc.height) * 0.38);
    if (!basili) { olay("pointerdown", cx, cy, st); basili = true; }
    olay("pointermove", cx + dx * maxR, cy + dy * maxR, st);
  }
  function joystickBirak() {
    const st = joy(), g = oyun();
    if (basili && st) { const rc = st.getBoundingClientRect(); olay("pointerup", rc.left + rc.width / 2, rc.top + rc.height / 2, st); }
    basili = false;
    if (g && g.inputDir) { g.inputDir.x = 0; g.inputDir.y = 0; }
  }

  // ---------- yürünebilirlik ızgarası ve yol bulma ----------
  const CH = 20;
  // yol bulma yarıçapı: tankın içindeyken tankın gövdesi (ARAC.R), yoksa oyuncu
  const yaricap = () => { const p = oyun().player; return game._aracIci && typeof ARAC === "object" ? ARAC.R + 2 : p.r; };
  let Z = null; // { nx, ny, yur: Int8Array(-1 bilinmiyor), anahtar }
  const ONLUK = 3;
  function yurunur(x, y, r) {
    if (game._aracIci && typeof aracYuruyebilir === "function") return aracYuruyebilir(x, y, r); // tank: köprüye/suya giremez
    if (collidesWalls(x, y, r)) return false;
    if (!oyun().player.waterImmune && typeof kopruluSuCarpar === "function" && kopruluSuCarpar(x, y, r)) return false;
    if (typeof kopruYanEngel === "function" && kopruYanEngel(x, y, r)) return false;
    if (collidesSpikes(x, y, r) || collidesLavas(x, y, r)) return false;
    return true;
  }
  function izgara() {
    const g = oyun(), p = g.player;
    const a = [g.worldW, g.worldH, (g.kopruAcik || []).join(","), yaricap()].join("|");
    if (!Z || Z.walls !== g.walls || Z.nlen !== g.walls.length || Z.waters !== g.waters || Z.anahtar !== a || Z.lavas !== g.lavas) {
      const nx = Math.ceil(g.worldW / CH), ny = Math.ceil(g.worldH / CH);
      Z = { nx, ny, yur: new Int8Array(nx * ny).fill(-1), anahtar: a, walls: g.walls, nlen: g.walls.length, waters: g.waters, lavas: g.lavas };
    }
    return Z;
  }
  function hucreYur(ix, iy) {
    if (ix < 0 || iy < 0 || ix >= Z.nx || iy >= Z.ny) return false;
    const c = iy * Z.nx + ix;
    if (Z.yur[c] < 0) Z.yur[c] = yurunur((ix + 0.5) * CH, (iy + 0.5) * CH, yaricap() + ONLUK) ? 1 : 0;
    return Z.yur[c] === 1;
  }
  const ix0 = (x) => Math.floor(x / CH), iy0 = (y) => Math.floor(y / CH);
  // Dijkstra: oyuncunun hücresinden her yöne (8 komşu). Yığın dizilerle.
  let mes = null, ata = null;
  function alanHesapla() {
    const g = oyun(), p = g.player;
    izgara();
    const N = Z.nx * Z.ny;
    if (!mes || mes.length !== N) { mes = new Float32Array(N); ata = new Int32Array(N); }
    mes.fill(1e9); ata.fill(-1);
    // başlangıç hücresi kapalıysa yakın açık hücre
    let sx = Math.max(0, Math.min(Z.nx - 1, ix0(p.x))), sy = Math.max(0, Math.min(Z.ny - 1, iy0(p.y)));
    if (!hucreYur(sx, sy)) {
      let en = 1e9, bx = sx, by = sy;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (hucreYur(sx + dx, sy + dy)) { const d = dx * dx + dy * dy; if (d < en) { en = d; bx = sx + dx; by = sy + dy; } }
      sx = bx; sy = by;
    }
    const baslangic = sy * Z.nx + sx;
    mes[baslangic] = 0;
    const yigin = [baslangic];
    const yukari = (i) => { while (i > 0) { const pa = (i - 1) >> 1; if (mes[yigin[pa]] <= mes[yigin[i]]) break; const t = yigin[pa]; yigin[pa] = yigin[i]; yigin[i] = t; i = pa; } };
    const asagi = (i) => { const n = yigin.length; for (;;) { let k = i, l = 2 * i + 1, r = l + 1; if (l < n && mes[yigin[l]] < mes[yigin[k]]) k = l; if (r < n && mes[yigin[r]] < mes[yigin[k]]) k = r; if (k === i) break; const t = yigin[k]; yigin[k] = yigin[i]; yigin[i] = t; i = k; } };
    const gorulen = new Uint8Array(N);
    while (yigin.length) {
      const c = yigin[0], son = yigin.pop();
      if (yigin.length) { yigin[0] = son; asagi(0); }
      if (gorulen[c]) continue;
      gorulen[c] = 1;
      const ix = c % Z.nx, iy = (c - ix) / Z.nx;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const jx = ix + ox, jy = iy + oy;
        if (!hucreYur(jx, jy)) continue;
        if (ox && oy && (!hucreYur(jx, iy) || !hucreYur(ix, jy))) continue;
        const j = jy * Z.nx + jx, nd = mes[c] + (ox && oy ? 1.414 : 1) * CH;
        if (nd < mes[j]) { mes[j] = nd; ata[j] = c; yigin.push(j); yukari(yigin.length - 1); }
      }
    }
    return baslangic;
  }
  // hedefe en yakın ulaşılabilir hücre (hedef kapalıysa çevresinde ara)
  function hedefHucre(x, y) {
    const hx = Math.max(0, Math.min(Z.nx - 1, ix0(x))), hy = Math.max(0, Math.min(Z.ny - 1, iy0(y)));
    for (let r = 0; r <= 4; r++) {
      let en = 1e9, bc = -1;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const jx = hx + dx, jy = hy + dy;
        if (jx < 0 || jy < 0 || jx >= Z.nx || jy >= Z.ny) continue;
        const c = jy * Z.nx + jx;
        if (mes[c] < 1e8 && mes[c] < en) { en = mes[c]; bc = c; }
      }
      if (bc >= 0) return bc;
    }
    return -1;
  }
  const mesafeAl = (x, y) => { const c = hedefHucre(x, y); return c < 0 ? 1e9 : mes[c]; };
  // hücre hattı açık mı (Bresenham benzeri örnekleme)
  function hatAcik(ax, ay, bx, by) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CH * 0.6)));
    for (let i = 1; i < n; i++) if (!hucreYur(ix0(ax + (bx - ax) * i / n), iy0(ay + (by - ay) * i / n))) return false;
    return true;
  }
  // hedefe giden yol üzerindeki ara nokta (görüş hattı içinde en uzak olan, en çok 9 hücre ileri)
  function araNokta(bas, hx, hy, hedefHam) {
    const c0 = hedefHucre(hx, hy);
    if (c0 < 0) return null;
    const yol = [];
    for (let c = c0, s = 0; c >= 0 && c !== bas && s < 4000; c = ata[c], s++) yol.push(c);
    yol.reverse(); // başlangıçtan hedefe
    const p = oyun().player;
    let secilen = null;
    for (let i = 0; i < Math.min(yol.length, 10); i++) {
      const c = yol[i], x = ((c % Z.nx) + 0.5) * CH, y = (Math.floor(c / Z.nx) + 0.5) * CH;
      if (i === 0 || hatAcik(p.x, p.y, x, y)) secilen = { x, y }; else break;
    }
    if (!secilen) return null;
    if (yol.length <= 10 && hedefHam && hatAcik(p.x, p.y, hedefHam.x, hedefHam.y)) return { x: hedefHam.x, y: hedefHam.y, son: true };
    return secilen;
  }
  function yonSec(tx, ty, enIyi) { // tercih vektörüne en yakın, önü yürünebilir yön (16 yön)
    const p = oyun().player, r = yaricap() + 2;
    let bs = -1e9, by = null;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
      if (!yurunur(p.x + dx * 36, p.y + dy * 36, r) || !yurunur(p.x + dx * 72, p.y + dy * 72, r)) continue;
      const puan = dx * tx + dy * ty + (enIyi ? enIyi(dx, dy) : 0);
      if (puan > bs) { bs = puan; by = { x: dx, y: dy }; }
    }
    return by;
  }

  // ---------- karar ----------
  let zorlaYon = null, zorlaBitis = 0;   // takılma kurtarma: seçilen yön, bitiş zamanı
  let yanYon = 1, yanDegis = 0;           // kaçınma yönü (tohumlu)
  let sonKonum = null, sonKonumZaman = 0, hareketsizBas = 0;
  let sonIlerleme = performance.now(), sonIlerlemeKonum = null, kurtarmaAsama = 0;
  const sandikSure = new WeakMap();       // sandık -> bekleme başlangıcı
  const vazgecilen = new WeakSet();
  let silahSon = {}, balonSon = 0, totemSon = 0;

  // ---------- DKK1: dikkatli oyun (kullanıcı, 4 Aralık 2026: "Bot biraz akıllı olsun, dalıyor her yere. Biraz daha dikkatli oynasın insan gibi.") ----------
  // Tehlike haritası: hayaletlerin temas halkası (boss daha geniş ve ağır) ve düz düşman mermilerinin 0,6 sn'lik yolu.
  // Hareket yönü 16 aday arasından "tercih − ağırlık × risk" ile seçilir; tepki insan gibi yumuşatılır (anında dönüş yok).
  let oncekiX = 0, oncekiY = 0, hedefSon = null, hedefSonZaman = 0;
  function riskNokta(x, y) {
    const g = oyun(), p = g.player, pr = p.r || 18;
    let r = 0;
    for (const h of g.ghosts) {
      if (h.temassiz || h.cikis > 0) continue;
      const R = h.isBoss ? 210 : 125, d = Math.hypot(h.x - x, h.y - y) - (h.r || 22) - pr;
      if (d < R) { const w = 1 - Math.max(0, d) / R; r += w * w * (h.isBoss ? 2.4 : 1); }
    }
    for (const ep of g.enemyProjectiles || []) {
      if (ep.tur === 2 || ep.tur === 5 || !Number.isFinite(ep.vx) || !Number.isFinite(ep.vy)) continue;
      for (const t of [0.12, 0.3, 0.55]) {
        const d = Math.hypot(ep.x + ep.vx * t - x, ep.y + ep.vy * t - y);
        if (d < 48) { r += 0.4 + 1.4 * (1 - d / 48); break; }
      }
    }
    return r;
  }
  function guvenliYon(tx, ty, agirlik) { // tercih yönü + tehlikeden kaçınma; hiç yürünebilir yön yoksa null
    const p = oyun().player;
    return yonSec(tx, ty, (dx, dy) => -agirlik * (riskNokta(p.x + dx * 34, p.y + dy * 34) * 0.6 + riskNokta(p.x + dx * 68, p.y + dy * 68) * 0.4));
  }
  function toplamaGuvenli(k, temkin) { // düşen eşyanın yanında hayalet yoksa (dalmadan) toplanır
    if (k.u) return true; // mıknatısla uçan eşya zaten gelir
    let en = 1e9;
    for (const h of oyun().ghosts) { if (h.temassiz) continue; en = Math.min(en, Math.hypot(h.x - k.x, h.y - k.y) - (h.r || 22)); }
    return en > (k.kalp && temkin ? 70 : temkin ? 150 : 105);
  }
  function ekrandaMi(o) { const c = oyun().camera, W = oyun().W, H = oyun().H; return o.x > c.x - 30 && o.x < c.x + W + 30 && o.y > c.y - 30 && o.y < c.y + H + 30; }
  // TOT2: saldırı/kalkan totemini hayaletlerin en yoğun olduğu yere sürükleyerek diker (sentetik pointer olaylarıyla); olmazsa false (dokun-bırak kalır)
  function totemSurukleDene(tur, b) {
    try {
      const g = oyun(), p = g.player, vs = g.viewScale || 1, menzil = DENGE.totem.yerMenzil - 20;
      let en = null, enN = 1;
      for (const h of g.ghosts) {
        if (h.cikis > 0 || Math.hypot(h.x - p.x, h.y - p.y) > menzil || !ekrandaMi(h)) continue;
        let n = 0;
        for (const k of g.ghosts) if (k.cikis <= 0 && Math.hypot(k.x - h.x, k.y - h.y) < 120) n++;
        if (n > enN) { enN = n; en = h; }
      }
      if (!en) return false;
      const sx = (en.x - g.camera.x) * vs, sy = (en.y - g.camera.y) * vs + TOTEM_SURUKLE.ofset;
      if (sx < 8 || sy < 8 || sx > innerWidth - 8 || sy > innerHeight - 8) return false;
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, id = 9100;
      const ol = (tip, x, y) => b.dispatchEvent(new PointerEvent(tip, { pointerId: id, pointerType: "touch", isPrimary: true, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }));
      ol("pointerdown", cx, cy);
      ol("pointermove", (cx + sx) / 2, (cy + sy) / 2);
      ol("pointermove", sx, sy);
      ol("pointerup", sx, sy);
      const d = totemDurum();
      return !!(d && d.t[tur]);
    } catch (e) { return false; }
  }

  // ---------- tank (ARC1) ----------
  const TANK_BIN_ORAN = 0.35;   // dayanımı bunun altındaki tanka binilmez
  const TANK_IN_ORAN = 0.18;    // içindeyken bunun altına düşünce inilir (infilak bir kalp götürür)
  let tankSonBas = 0, tankAtesSon = 0, tankHareketsiz = 0, tankSonKonum = null, tankVazgec = null;
  const tank = () => (typeof aracTank !== "undefined" && aracTank ? aracTank : null);
  const tankOran = () => (typeof aracOran === "function" ? aracOran() : 0);
  function dugmeBas(id) { // oyunun kendi HUD düğmesine gerçek işaretçi olayı (oyun pointerdown dinler)
    const el = document.getElementById(id);
    if (!el || el.style.display === "none") return false;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const ol = (tip) => el.dispatchEvent(new PointerEvent(tip, { pointerId: 9200, pointerType: "touch", isPrimary: true, button: 0, buttons: tip === "pointerup" ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    ol("pointerdown"); ol("pointerup");
    return true;
  }
  function tankBin() {
    const T = tank(), now = performance.now();
    if (!T || T.icinde || now - tankSonBas < 800) return false;
    if (typeof aracYakin === "function" && !aracYakin()) return false;
    tankSonBas = now;
    if (dugmeBas("arac-bin") && T.icinde) { oturum.tankBin++; tankHareketsiz = 0; tankSonKonum = null; return true; }
    return false;
  }
  const tankInNeden = {};
  function tankIn(neden) {
    const T = tank(), now = performance.now();
    if (!T || !T.icinde || now - tankSonBas < 800) return false;
    tankSonBas = now;
    if (dugmeBas("arac-bin") && !T.icinde) { oturum.tankIn++; tankInNeden[neden] = (tankInNeden[neden] || 0) + 1; tankVazgec = T; joystickBirak(); return true; }
    return false;
  }
  // içindeyken: yanmaya başladıysa ya da uzun süre kıpırdamıyorsa in; hedef namlunun önündeyse "Ateş"e bas
  function tankYonet() {
    const T = tank(), g = oyun(), now = performance.now();
    if (!T || !T.icinde || T.durum === "patliyor") return;
    if (tankOran() < TANK_IN_ORAN) { tankIn("yanıyor"); return; }
    if (tankSonKonum && Math.hypot(T.x - tankSonKonum.x, T.y - tankSonKonum.y) < 2 && Math.hypot(g.inputDir.x, g.inputDir.y) > 0.3) {
      if (!tankHareketsiz) tankHareketsiz = now;
      if (now - tankHareketsiz > 4000) { tankIn("takıldı"); tankHareketsiz = 0; return; }
    } else tankHareketsiz = 0;
    tankSonKonum = { x: T.x, y: T.y };
    const h = T.hedef;
    if (h && T.topT <= 0 && now - tankAtesSon > 300) {
      const a = Math.atan2(h.y - T.y, h.x - T.x);
      let d = (a - T.taretA) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) < 0.3 && dugmeBas("arac-ates")) { tankAtesSon = now; oturum.tankAtes++; }
    }
  }

  function kullan() {
    const g = oyun(), p = g.player, now = performance.now();
    if (!p || p.dead || g.paused || g.evPerde) return;
    let yakin = 0, ekran = 0, boss = null, bossD = 1e9;
    for (const h of g.ghosts) {
      if (h.cikis > 0) continue;
      const d = Math.hypot(h.x - p.x, h.y - p.y);
      if (d < 190) yakin++;
      if (ekrandaMi(h)) ekran++;
      if (h.isBoss && d < bossD) { boss = h; bossD = d; }
    }
    const tikla = (anahtar) => {
      if (now - (silahSon[anahtar] || 0) < 2500) return false;
      const el = document.querySelector('#weapon-bar .weapon-slot[data-weapon="' + anahtar + '"]');
      if (!el) return false;
      silahSon[anahtar] = now; el.click(); return true;
    };
    if (p.hp <= p.maxHp - 2 && tikla("ilkyrd")) return;
    if (p.hp <= 1 && yakin >= 2 && tikla("gorunmez")) return;
    if ((yakin >= 3 || (boss && bossD < 230)) && tikla("bomba")) return;
    if ((ekran >= 5 || boss) && tikla("simsek")) return;
    if (boss && bossD < 400 && tikla("roket")) return;
    if (yakin >= 4 && tikla("dondurma")) return;
    if (yakin >= 3 && tikla("kasirga")) return;
    // Bombardıman balonu: hazırsa ve kalabalık ya da boss varsa
    if ((ekran >= 3 || boss) && now - balonSon > 4000 && typeof balonHazirMi === "function" && balonHazirMi()) {
      balonSon = now;
      const b = document.getElementById("balon-btn");
      if (b) b.click(); else if (typeof balonKullan === "function") balonKullan();
    }
    // Süreli totem kuleler (TOT1): açık ve hazırsa; saldırı totemleri yakında hayalet varken, kalkan yakında kalabalık/boss varken
    if (typeof totemAcikMi === "function" && now - totemSon > 3000) {
      const durum = typeof totemDurum === "function" ? totemDurum() : null;
      for (const tur of ["kalkan", "simsek", "ok"]) {
        if (!durum || durum.t[tur] || durum.bekle[tur] > 0 || !totemAcikMi(tur)) continue;
        if (!(tur === "kalkan" ? (yakin >= 2 || (boss && bossD < 300)) : (yakin >= 1 || ekran >= 2))) continue;
        totemSon = now;
        const b = document.getElementById("totem-" + tur);
        if (!(b && totemSurukleDene(tur, b))) { if (b) b.click(); else totemKullan(tur); } // TOT2: önce yoğun yere sürükle, olmazsa dokun-bırak
        break;
      }
    }
  }

  function karar() {
    const g = oyun(), p = g.player, now = performance.now();
    const gecis = !!(g.gec1 && g.gec1.aktif) || g.levelTransitioning || g._turGeciste || g._yukle || g.devamBekliyor || g.paused ||
      !!document.querySelector(".hikaye-perde.active");
    if (p.dead || gecis || g.evPerde) { girdi(0, 0); return gecis ? "gecis" : "bekle"; }

    const bas = alanHesapla();
    // DKK1: canı azsa temkinli; menzil daha iyi kullanılır (eskiden 150 px'te dalıyordu)
    const temkin = (p.maxHp > 1 && p.hp <= 1) || p.hp / Math.max(1, p.maxHp) <= 0.34;
    const D = Math.min((p.range || 250) * (temkin ? 0.88 : 0.76), 260);
    // adaylar
    let hedef = null, tur = "", hx = 0, hy = 0;
    // 1) yakındaki toplanabilirler (para, elmas, kalp, güç, silah, eşya) ve hatıra/harita parçası
    const topla = [];
    for (const k of g.pickups || []) topla.push({ x: k.x, y: k.y, u: k.ucus > 0, kalp: k.kind === "heart" || k.kind === "kalp" });
    if (g.hatira) topla.push({ x: g.hatira.x, y: g.hatira.y });
    if (g.haritaParca && !g.haritaParca.ucus) topla.push({ x: g.haritaParca.x, y: g.haritaParca.y });
    let enTopla = null, enTD = 1e9;
    for (const k of topla) {
      const ed = Math.hypot(k.x - p.x, k.y - p.y);
      if (ed > 900 || !toplamaGuvenli(k, temkin)) continue;
      const d = mesafeAl(k.x, k.y);
      if (d < enTD) { enTD = d; enTopla = k; }
    }
    // 2) hayaletler: en yakın yol mesafesi
    let enHay = null, enHD = 1e9, enEuc = 1e9, merkezX = 0, merkezY = 0, yakinSay = 0, kalabalik = 0, kmX = 0, kmY = 0;
    for (const h of g.ghosts) {
      const ed = Math.hypot(h.x - p.x, h.y - p.y);
      if (ed < 130) { merkezX += h.x; merkezY += h.y; yakinSay++; }
      if (ed < 240 && !h.temassiz) { const w = h.isBoss ? 3 : 1; kmX += h.x * w; kmY += h.y * w; kalabalik += w; }
      const d = mesafeAl(h.x, h.y);
      if (d < enHD) { enHD = d; enHay = h; enEuc = ed; }
    }
    // DKK1: hedefe bağlılık: az önce seçilen hayalet hâlâ varsa ve yenisi belirgin yakın değilse hedef değişmez (insan gibi odak)
    if (hedefSon && g.ghosts.includes(hedefSon) && enHay && hedefSon !== enHay && performance.now() - hedefSonZaman < 2500) {
      const ed = Math.hypot(hedefSon.x - p.x, hedefSon.y - p.y);
      if (ed < enEuc * 1.35 && ed < (p.range || 250)) { enHay = hedefSon; enEuc = ed; }
    }
    if (enHay && enHay !== hedefSon) { hedefSon = enHay; hedefSonZaman = performance.now(); }
    // 3) sandıklar ve ev
    const acilacak = [];
    for (const s of g.sandiklar || []) {
      if (s.tur !== "sandik" || s.boss || s.acik || vazgecilen.has(s)) continue;
      let yr = 60; try { yr = sandikAcmaYaricap(sandikCesit(s)); } catch (_) {}
      acilacak.push({ o: s, x: s.x, y: s.y, yr });
    }
    if (g.ev && !g.ev.acik && !vazgecilen.has(g.ev)) acilacak.push({ o: g.ev, x: g.ev.kapi.x, y: g.ev.kapi.y, yr: (typeof SANDIK === "object" && SANDIK.evTetik) || 60 });
    let enAc = null, enAD = 1e9;
    for (const a of acilacak) { const d = mesafeAl(a.x, a.y); if (d < enAD) { enAD = d; enAc = a; } }

    // 4) tank: park halinde, dayanımı yeterli ve ulaşılabilirse ona yürü, yanına gelince bin
    const T = tank(), tankta = !!(T && T.icinde);
    let tankHedef = null;
    if (T && !tankta && T.durum === "park" && T !== tankVazgec && tankOran() >= TANK_BIN_ORAN) {
      const td = mesafeAl(T.x, T.y);
      if (td < 1400) tankHedef = { x: T.x, y: T.y, d: td };
    }
    if (tankHedef && Math.hypot(tankHedef.x - p.x, tankHedef.y - p.y) <= ((typeof ARAC === "object" && ARAC.BIN_MESAFE) || 74) - 8) {
      girdi(0, 0); tankBin(); return "tank-bin";
    }

    // karar
    if (tankHedef && !(enHay && enEuc < 200) && !(enTopla && enTD < 90)) { tur = "tank"; hx = tankHedef.x; hy = tankHedef.y; }
    else if (enTopla && ((enHay && enEuc < 150 && enTD < 150) || (enTD < 260 && enEuc > 160) || (!enHay && enTD < 1200) || enTD < 90)) { tur = "topla"; hx = enTopla.x; hy = enTopla.y; }
    else if (enHay) { tur = "avla"; hx = enHay.x; hy = enHay.y; hedef = enHay; }
    else if (enAc && enAD < 900) { tur = "ac"; hx = enAc.a = enAc.x; hy = enAc.y; hedef = enAc; }
    if (tur === "ac" && enHay && enEuc < 220) tur = "avla";
    if (!tur) { // ilerle: etkin bölgenin girişi ya da arena
      const d = g._yolculukDuzen;
      if (d) {
        const z = g.bolge >= 1 && g.bolge <= d.zones.length ? d.zones[g.bolge - 1] : null;
        if (z) { hx = z.x0 + Math.min(420, (z.x1 - z.x0) * 0.4); hy = z.gate.cy; }
        else { hx = d.arena.x0 + 460; hy = g.worldH / 2; }
      } else { hx = g.worldW / 2; hy = g.worldH / 2; }
      tur = "ilerle";
    }
    // tankla ilerlenecek yer erişilemiyorsa (köprü, su geçidi) in, yürüyerek geç
    if (tankta && tur === "ilerle") {
      const c = hedefHucre(hx, hy);
      if (c < 0 || Math.hypot(((c % Z.nx) + 0.5) * CH - hx, (Math.floor(c / Z.nx) + 0.5) * CH - hy) > 90) { girdi(0, 0); tankIn("geçit"); return "tank-in"; }
    }
    // sandık/ev bekleme: yarıçapın içindeyse dur
    let dx = 0, dy = 0;
    if (tur === "ac") {
      const ed = Math.hypot(hx - p.x, hy - p.y);
      if (ed < Math.max(14, enAc.yr * 0.55)) {
        const b = sandikSure.get(enAc.o) || now;
        sandikSure.set(enAc.o, b);
        if (now - b > 6000) vazgecilen.add(enAc.o);
        girdi(0, 0); return "ac-bekle";
      }
    }
    // kovalama / mesafe koruma
    const yolYon = () => {
      const a = araNokta(bas, hx, hy, { x: hx, y: hy });
      if (!a) return null;
      const vx = a.x - p.x, vy = a.y - p.y, m = Math.hypot(vx, vy) || 1;
      return { x: vx / m, y: vy / m, m, son: !!a.son };
    };
    if (tur === "avla" && hedef && tankta) { // tankla: top menzilinde (~260-380 px) dur, taret döner; çok yaklaşanı geri çekilerek karşıla
      const ed = Math.hypot(hx - p.x, hy - p.y), gorus = hatAcikMermi(p.x, p.y, hx, hy);
      if (gorus && ed < 150) {
        const ax = p.x - hx, ay = p.y - hy, m = Math.hypot(ax, ay) || 1, y = yonSec(ax / m, ay / m);
        if (y) { dx = y.x; dy = y.y; }
      } else if (!(gorus && ed < 360)) { const q = yolYon(); if (q) { dx = q.x; dy = q.y; } }
    } else if (!tankta && kalabalik >= (temkin ? 2 : 3) && tur !== "tank") { // DKK1: kalabalığa dalma: ağırlık merkezinden geri çekil, menzilden vur
      const ax = p.x - kmX / kalabalik, ay = p.y - kmY / kalabalik, m = Math.hypot(ax, ay) || 1;
      const y = guvenliYon(ax / m, ay / m, 1.6);
      if (y) { dx = y.x; dy = y.y; }
      if (tur !== "cekil") oturum.cekil++;
      tur = "cekil";
    } else if (tur === "avla" && hedef) {
      const ed = Math.hypot(hx - p.x, hy - p.y);
      const gorus = hatAcikMermi(p.x, p.y, hx, hy);
      const kopruda = typeof koprudeMi === "function" && koprudeMi(p.x, p.y, p.r);
      const W = temkin ? 1.5 : 1.0; // tehlike ağırlığı
      if (temkin) oturum.temkin++;
      if (gorus && ed < D * 0.62 && !kopruda) { // fazla yakın: uzaklaş (tehlikesi az yöne)
        const ax = p.x - (yakinSay ? merkezX / yakinSay : hx), ay = p.y - (yakinSay ? merkezY / yakinSay : hy), m = Math.hypot(ax, ay) || 1;
        const y = guvenliYon(ax / m, ay / m, W);
        if (y) { dx = y.x; dy = y.y; } else { const q = yolYon(); if (q) { dx = q.x; dy = q.y; } }
      } else if (gorus && ed < D * 1.08 && !kopruda) { // uygun aralık: yanlara dön, otomatik nişan vursun
        if (now - yanDegis > 1800 + rnd() * 1500) { yanDegis = now; if (rnd() < 0.5) yanYon = -yanYon; }
        const vx = hx - p.x, vy = hy - p.y, m = Math.hypot(vx, vy) || 1;
        let y = guvenliYon(-vy / m * yanYon, vx / m * yanYon, W);
        if (!y) { yanYon = -yanYon; y = guvenliYon(-vy / m * yanYon, vx / m * yanYon, W); }
        if (y) { dx = y.x * 0.7; dy = y.y * 0.7; }
      } else if (temkin && gorus && ed < (p.range || 250) * 1.15) { // temkinli: kovalamaz, menzile girmesini bekler
        if (riskNokta(p.x, p.y) > 0.25) { const y = guvenliYon(0, 0, 2); if (y) { dx = y.x * 0.6; dy = y.y * 0.6; } }
      } else {
        const q = yolYon();
        if (q) {
          const y = guvenliYon(q.x, q.y, 0.8 * W); // yolda tehlikeye girmeden yaklaş
          if (y && y.x * q.x + y.y * q.y > 0.2) { dx = y.x; dy = y.y; } else { dx = q.x; dy = q.y; }
        }
      }
    } else {
      const q = yolYon();
      if (q) { dx = q.x; dy = q.y; if (q.son && q.m < 8) { dx = 0; dy = 0; } }
    }
    // ATS1: parabol hedef halkasından ve dinamit patlama bölgesinden kaç (basit itme: bölgenin merkezinden dışa, yürünebilir en yakın yöne)
    let kx = 0, ky = 0;
    for (const ep of g.enemyProjectiles || []) {
      if (ep.tur !== 2 && ep.tur !== 5) continue;
      const tx = ep.tur === 2 ? (ep.tx !== undefined ? ep.tx : ep._tx) : ep.x, ty = ep.tur === 2 ? (ep.ty !== undefined ? ep.ty : ep._ty) : ep.y;
      if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
      const R = (ep.tur === 2 ? DENGE.atis.parabol.yaricap : DENGE.atis.dinamit.yaricap) + 30, ed = Math.hypot(p.x - tx, p.y - ty);
      if (ed >= R) continue;
      const w = 1 - ed / R, m = ed || 1;
      kx += (ed ? (p.x - tx) / m : 1) * (0.6 + w); ky += (ed ? (p.y - ty) / m : 0) * (0.6 + w);
    }
    if (kx || ky) {
      const m = Math.hypot(kx, ky), y = yonSec(kx / m, ky / m);
      if (y) { dx = y.x; dy = y.y; }
    }
    // DKK1: üstüne gelen düz mermi: bulunduğu yer tehlikeliyse en güvenli yana kay
    if (!(kx || ky) && !tankta) {
      let mermi = false;
      for (const ep of g.enemyProjectiles || []) {
        if (ep.tur === 2 || ep.tur === 5 || !Number.isFinite(ep.vx)) continue;
        for (const t of [0.12, 0.3, 0.55]) if (Math.hypot(ep.x + ep.vx * t - p.x, ep.y + ep.vy * t - p.y) < 40) { mermi = true; break; }
        if (mermi) break;
      }
      if (mermi) { const y = guvenliYon(dx, dy, 3); if (y) { dx = y.x; dy = y.y; oturum.kacis++; kx = 1e-9; } }
    }
    // takılma kurtarma: seçilen rastgele yön
    if (zorlaYon && now < zorlaBitis && !(kx || ky)) { dx = zorlaYon.x; dy = zorlaYon.y; }
    // DKK1: insan gibi tepki: yön ani değişmez (kaçışta daha hızlı)
    const k = (kx || ky) ? 0.7 : (zorlaYon && now < zorlaBitis) ? 1 : 0.45;
    dx = oncekiX + (dx - oncekiX) * k; dy = oncekiY + (dy - oncekiY) * k;
    if (Math.hypot(dx, dy) < 0.05) { dx = 0; dy = 0; }
    oncekiX = dx; oncekiY = dy;
    girdi(dx, dy);
    return tur;
  }
  function hatAcikMermi(ax, ay, bx, by) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 14));
    for (let i = 1; i < n; i++) if (collidesWalls(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 4)) return false;
    return true;
  }

  // ---------- takılma izleme ----------
  function takilmaIzle(tur) {
    const g = oyun(), p = g.player, now = performance.now();
    if (!sonIlerlemeKonum) sonIlerlemeKonum = { x: p.x, y: p.y };
    if (tur === "gecis" || tur === "bekle" || tur === "ac-bekle") { sonIlerleme = now; sonIlerlemeKonum = { x: p.x, y: p.y }; return; }
    if (Math.hypot(p.x - sonIlerlemeKonum.x, p.y - sonIlerlemeKonum.y) > 120) { sonIlerleme = now; sonIlerlemeKonum = { x: p.x, y: p.y }; kurtarmaAsama = 0; }
    // kısa hareketsizlik (duvara sürtünme): 2,5 sn
    if (sonKonum && Math.hypot(p.x - sonKonum.x, p.y - sonKonum.y) < 3 && tur !== "avla") {
      if (!hareketsizBas) hareketsizBas = now;
      if (now - hareketsizBas > 2500) { yonDegistir(1200); hareketsizBas = 0; }
    } else hareketsizBas = 0;
    sonKonum = { x: p.x, y: p.y };
    if (now - sonIlerleme > 20000) {
      ilr.takilma++; oturum.takilma++;
      takilmaSon = { zaman: Date.now(), tur, mod: mod(), bolum: g.level, bolge: g.bolge, x: Math.round(p.x), y: Math.round(p.y), hay: g.ghosts.length, asama: kurtarmaAsama };
      kaydet();
      sonIlerleme = now; sonIlerlemeKonum = { x: p.x, y: p.y };
      if (kurtarmaAsama === 0) { yonDegistir(2500); kurtarmaAsama = 1; }
      else { kurtarmaAsama = 0; bolumuYenidenBaslat(); }
    }
  }
  function yonDegistir(ms) {
    const a = rnd() * Math.PI * 2;
    zorlaYon = yonSec(Math.cos(a), Math.sin(a)) || { x: Math.cos(a), y: Math.sin(a) };
    zorlaBitis = performance.now() + ms;
  }
  function bolumuYenidenBaslat() {
    const g = oyun();
    oturum.yenidenBaslat++;
    joystickBirak();
    try {
      if (g.dunyaTuru) startGame({ tur: true, ulke: Math.min(g.level, ULKE_SAYISI) });
      else startGame();
    } catch (e) { hataYaz("yeniden başlat: " + (e && e.message)); }
  }

  // ---------- menü ve pencereler ----------
  const aktifEkran = () => { const el = document.querySelector(".screen.active:not(.modal)"); return el ? el.id : ""; };
  const modalAktif = () => [...document.querySelectorAll(".screen.modal.active")];
  const tik = (el) => { if (el) { el.click(); return true; } return false; };
  let sonMenuIs = 0;
  function pencereler() {
    // hikâye sahnesi: ▶; bilmece: doğru seçenek (bilinmezse "Sonra"); harita perdesi kendiliğinden kapanır
    const bil = document.querySelector("#hikaye-bilmece.active");
    if (bil) {
      let i = -1;
      try { if (typeof _bilmece !== "undefined" && _bilmece && _bilmece.b) i = Number(_bilmece.b.dogru); } catch (_) {}
      const dogru = i >= 0 && bil.querySelector('.hikaye-secenek[data-i="' + i + '"]');
      return tik(dogru) || tik(bil.querySelector(".hikaye-sonra"));
    }
    if (document.querySelector("#hikaye-sahne.active")) return tik(document.querySelector("#hikaye-sahne .hikaye-ileri")) || (typeof hikayeSahneIleri === "function" && (hikayeSahneIleri(), true));
    const harita = document.querySelector("#tur-harita.active");
    if (harita) { tik(harita.querySelector(".harita-kapat")); harita.click(); return true; }
    return false;
  }
  function modalKapat() {
    const m = modalAktif();
    if (!m.length) return false;
    for (const el of m) {
      if (el.id === "screen-pause") { if (typeof resumeGame === "function") resumeGame(); continue; }
      if (el.id === "screen-tur-devam") { if (typeof turDevamVazgec === "function") turDevamVazgec(); continue; }
      if (el.id === "screen-update") { if (typeof dismissUpdateModal === "function") dismissUpdateModal(); continue; }
      if (el.id === "screen-davet") { if (typeof closeInviteModal === "function") closeInviteModal(); else el.classList.remove("active"); continue; }
      if (el.id === "screen-gameover") { oyunSonuIsle(); continue; }
      // bilinmeyen pencere: geri/kapat düğmesi, yoksa gizle
      tik(el.querySelector(".btn-geri, .btn-small, [data-kapat]")) || el.classList.remove("active");
    }
    return true;
  }
  function oyunSonuIsle() {
    const g = oyun();
    if (g && g.turBitti) { ilr.faz = "klasik"; ilr.ulke = 1; ilr.kalan = 2; kaydet(); return tik(document.querySelector("#screen-gameover .btn-geri:last-of-type")) || (typeof quitToMenu === "function" && (quitToMenu(), true)); }
    oturum.yenidenBaslat++;
    return tik(document.getElementById("btn-tekrar")) || (typeof quitToMenu === "function" && (quitToMenu(), true));
  }
  function menuIsle() {
    const e = aktifEkran(), g = oyun();
    if (online && online.mode) { try { quitToMenu(); } catch (_) {} return; } // çevrimiçine girilmişse çık
    if (e === "screen-welcome") { tik(document.querySelector("#screen-welcome .btn-big")) || welcomeContinue(); return; }
    if (e === "screen-name") {
      const inp = document.getElementById("name-input");
      if (inp && !inp.value) inp.value = "Oto";
      submitName(); return;
    }
    if (g && g.running) return;
    if (e === "screen-menu") { // plana göre başlat
      if (ilr.kalan <= 0) {
        if (ilr.faz === "tur") ilr.kalan = 3 + Math.floor(rnd() * 3); else ilr.kalan = 2;
        kaydet();
      }
      if (ilr.faz === "klasik") { tik(document.querySelector("#screen-menu .btn-play")) || startGameParcali(); }
      else tik(document.querySelector("#screen-menu .btn-tur")) || openDunyaTuru();
      return;
    }
    if (e === "screen-dunya-turu") {
      if (ilr.faz === "klasik") { goToMenu(); return; }
      const k = turKaydi();
      const hedef = Math.max(1, Math.min(ilr.ulke || 1, k.acik, ULKE_SAYISI));
      turUlkeSec(hedef);
      tik(document.getElementById("tur-basla"));
      return;
    }
    if (e === "screen-game") return; // oyun sürüyor ama running değil (yükleniyor)
    // başka ekran (mağaza, karakter, şampiyon, çevrimiçi...): menüye dön; hiçbir şey satın alınmaz
    if (typeof goToMenu === "function") goToMenu();
  }
  // bölüm ilerlemesi: ülke/bölüm sayacı ve segment bitişi
  let izlenen = null;
  function bolumIzle() {
    const g = oyun();
    if (!g || !g.running || !g.player) { izlenen = null; return; }
    if (!izlenen || izlenen.player !== g.player) {
      izlenen = { player: g.player, level: g.level };
      if (g.dunyaTuru) { ilr.ulke = Math.min(g.level, ULKE_SAYISI); kaydet(); }
      bolumBas = performance.now();
      return;
    }
    if (g.level > izlenen.level) {
      izlenen.level = g.level;
      ilr.bolumTamam++; oturum.bolumTamam++;
      if (g.dunyaTuru) { ilr.ulkeTamam++; oturum.ulkeTamam++; ilr.ulke = Math.min(g.level, ULKE_SAYISI); }
      ilr.kalan--;
      sonIlerleme = performance.now(); kurtarmaAsama = 0;
      if (ilr.kalan <= 0) { // segment bitti: diğer kipe geç
        ilr.faz = ilr.faz === "tur" ? "klasik" : "tur";
        if (ilr.faz === "tur" && ilr.ulke >= ULKE_SAYISI) ilr.ulke = 1;
        ilr.kalan = 0;
        kaydet();
        joystickBirak();
        setTimeout(() => { try { if (acik && oyun().running) quitToMenu(); } catch (_) {} }, 1200);
        return;
      }
      kaydet();
    }
  }

  // ---------- ana döngü ----------
  let menuSon = 0, durumSon = 0, kurulumHata = false;
  setInterval(() => {
    if (!acik) return;
    const now = performance.now();
    try {
      const g = oyun();
      if (!g) return;
      if (now - menuSon > 500) {
        menuSon = now;
        if (!(g.running && !g.paused && !modalAktif().length) || true) {
          if (modalKapat()) { joystickBirak(); }
          else if (pencereler()) { /* sahne ilerletildi */ }
          else menuIsle();
        }
      }
      if (now - durumSon > 500) { durumSon = now; durumYaz(); }
      if (!g.running || !g.player) { if (basili) joystickBirak(); sonIlerlemeKonum = null; sonIlerleme = now; return; }
      bolumIzle();
      if (g.running && g.player && !(online && online.mode)) {
        const tur = karar();
        if (tur !== "gecis") { kullan(); tankYonet(); }
        takilmaIzle(tur);
      }
      kurulumHata = false;
    } catch (e) {
      if (!kurulumHata) hataYaz("oto: " + (e && e.stack ? String(e.stack).split("\n").slice(0, 2).join(" | ") : e));
      kurulumHata = true;
    }
  }, 100);
  if (acik) setTimeout(gucuAc, 600);
})();
