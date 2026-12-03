/* ============================================================
   HAYALET AVCILARI — BOMBARDIMAN BALONU (BAL1)
   Mağazadan kalıcı satın alınan, çok pahalı yetenek. Düğmeye basınca balon ekranın ARKASINDAN (oyuncunun baktığı yönün
   tersinden) girer, en yoğun hayalet kümelerinin üstünden YAVAŞÇA süzülür (BAL2: sabit 150 px/sn, ~8-10 sn), 12-14 bomba bırakır,
   öbür uçtan çıkar. BAL2: bomba başı hasar 28 (toplam eskisinden güçlü), patlama ortak kod + resim kitiyle (anim-ek.js), hayaletler savrulur.
   Şarj 300 sn ve OYUN süresine göre işler (duraklatmada, menüde durur); kayda yazılır (save.balonSarj).
   Hepsi deterministiktir: Math.random yok; hedefler, yol ve düşüş anları yalnız basış anındaki duruma (oyuncu, hayalet
   konumları) bağlıdır. Hareketin hepsi kodla: süzülme, sepet sallanması, pervane, yer gölgesi, bomba düşüşü. Yalnız parçaların
   resmi ChatGPT'den (balon-govde, balon-sepet, balon-pervane, balon-bomba, balon-simge).
   Çevrimiçi: kurucu ve tek kişilik doğrudan hasar verir; istemci mevcut "areaDmg" olayını yollar (r = BALON.bombaR; kurucu
   boss hasarını tavanlar). Olay alanları değişmez: Firebase kuralı gerekmez.
   ============================================================ */

const BALON = {
  sarj: 300,        // sn: kullanımdan sonra yeniden hazır olana dek (oyun süresi)
  sure: 9.6,        // sn: ekranı geçiş süresi (ANMA değeri; gerçek süre yol uzunluğu / hiz, 7-16 sn arası)
  hiz: 150,         // px/sn: sabit uçuş hızı (BAL1'de ~290-310 px/sn idi: yaklaşık yarıya indi, balon ~2 kat uzun kalır)
  sureEnaz: 7, sureEnCok: 16,
  bomba: 14,        // bırakılan EN ÇOK bomba (boss tavanı bu sayıya bölünür: toplam ≤ bossOran)
  bombaEnaz: 12,    // hayalet kümesi yetmezse bu kadarına tek tek hayaletlerle, sonra oyuncunun önüne yayılarak tamamlanır
  bombaR: 170,      // px: patlama yarıçapı (normal bomba 200, ama 12-14 bomba ardı ardına)
  hasar: 28,        // normal hayalete hasar (normal bomba 10); bomba başı eskisinden (40) az, 12-14 bombayla toplam güçlü
  bossOran: 0.14,   // bütün bombaların boss'a toplam hasarı en çok boss canının bu oranı (bomba başı tavan = bossOran / bomba)
  dusus: 0.62,      // sn: bombanın havada kalışı
  sesAralik: 3,     // her bu kadar patlamadan biri tam ses; aradakiler kısık (ses sınırına takılmasın)
  sesKisik: 0.45,   // kısık patlama sesinin çarpanı
  sesPerde: [0.76, 1.35],     // SFX3: patlama sesi perde aralığı (kalın ↔ ince; küçük bombalar inceye yatkın, ardışık iki bomba uzak perdeye düşer)
  sesDusPerde: [0.80, 1.32],  // SFX3: düşüş ıslığı perde aralığı
  irtifa: 80,       // px: sepetin yerden görünür yüksekliği (gövde bunun üstünde ~100 px)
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

// Hedef seçimi: ekrandaki (pencere + pay) canlı hayaletlerden açgözlü yoğunluk. Aday = hayaletin kendi konumu; puan = bombaR*0.9
// içindeki hayalet sayısı (boss 1,5 puan, en çok 2 kez hedeflenir); seçilen kümenin merkezi bomba noktasıdır, kümedekiler
// listeden çıkar. Eşitlikte dizideki ilk hayalet (deterministik). BAL2: bomba sayısı 12-14 (hayalet sayısına göre: ≥10 → 13, ≥20 → 14):
// 1) kümeler, 2) küme yetmezse kalan hayaletlerin her birine (önceki noktalara bombaR*0.55'ten yakın olmayan), 3) hâlâ yetmezse oyuncunun
// önüne üç şeritli yayılım. Dönüş: [{x, y}].
function balonHedefSec(px, py, aci) {
  const R = BALON.bombaR * 0.9, R2 = R * R;
  const aday = [], tumu = [];
  for (const g of game.ghosts) {
    if (!(g.hp > 0) || g.cikis > 0) continue;
    if (typeof gorunurPencereDisi === "function" && gorunurPencereDisi(g.x, g.y, 60)) continue;
    aday.push(g); tumu.push(g);
  }
  const N = Math.min(BALON.bomba, BALON.bombaEnaz + (tumu.length >= 20 ? 2 : tumu.length >= 10 ? 1 : 0));
  const hedef = [], vuruldu = new Map();
  while (hedef.length < N && aday.length) {
    let en = -1, enIdx = -1;
    for (let i = 0; i < aday.length; i++) {
      const a = aday[i];
      let puan = 0;
      for (const b of aday) { const dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy <= R2) puan += b.isBoss ? 1.5 : 1; }
      if (puan > en) { en = puan; enIdx = i; }
    }
    const a = aday[enIdx];
    let sx = 0, sy = 0, n = 0;
    for (const b of aday) { const dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy <= R2) { sx += b.x; sy += b.y; n++; } }
    hedef.push({ x: sx / n, y: sy / n });
    for (let i = aday.length - 1; i >= 0; i--) {
      const b = aday[i], dx = b.x - a.x, dy = b.y - a.y;
      if (dx * dx + dy * dy > R2) continue;
      if (b.isBoss) { const k = (vuruldu.get(b) || 0) + 1; vuruldu.set(b, k); if (k >= 2) aday.splice(i, 1); } else aday.splice(i, 1);
    }
  }
  // Küme yetmedi: kalan hayaletlerin kendi üstüne (komşu noktadan yeterince uzaksa: önce 0,55 R, sonra 0,3 R), dizideki sırayla
  for (const oran of [0.55, 0.3]) {
    const yakinR2 = (BALON.bombaR * oran) * (BALON.bombaR * oran);
    for (const g of tumu) {
      if (hedef.length >= N) break;
      let uzak = true;
      for (const h of hedef) { const dx = h.x - g.x, dy = h.y - g.y; if (dx * dx + dy * dy < yakinR2) { uzak = false; break; } }
      if (uzak) hedef.push({ x: g.x, y: g.y });
    }
  }
  // Hâlâ yetmedi: oyuncunun baktığı yönde, üç şeritli ve yola göre aralıklı noktalarla tamamla (boş yere değil, oyuncunun önüne)
  const d = { x: Math.cos(aci), y: Math.sin(aci) };
  for (let k = 0; hedef.length < N; k++) {
    const ileri = 100 + 70 * (k % 4), yan = (((k / 4) | 0) % 3 - 1) * 110;
    hedef.push({ x: px + d.x * ileri - d.y * yan, y: py + d.y * ileri + d.x * yan });
  }
  return hedef;
}

// Yol: başlangıç (arka, ekran dışı) → bomba noktaları (yola göre sıralı) → bitiş (ön, ekran dışı). Catmull-Rom eğrisi her noktadan geçer.
function balonKur(px, py, aci) {
  const hedef = balonHedefSec(px, py, aci);
  const d = { x: Math.cos(aci), y: Math.sin(aci) };
  const cam = game.camera, cx = cam.x + game.W / 2, cy = cam.y + game.H / 2;
  const L = Math.hypot(game.W, game.H) / 2 + 140;
  hedef.sort((a, b) => ((a.x - cx) * d.x + (a.y - cy) * d.y) - ((b.x - cx) * d.x + (b.y - cy) * d.y));
  const ilk = hedef[0], son = hedef[hedef.length - 1];
  const pa = (ilk.x - cx) * d.x + (ilk.y - cy) * d.y, pb = (son.x - cx) * d.x + (son.y - cy) * d.y;
  const ba = Math.max(L, -pa + 160), bi = Math.max(L, pb + 160);
  const nokta = [{ x: cx - d.x * ba + (ilk.x - cx - d.x * pa) * 0.4, y: cy - d.y * ba + (ilk.y - cy - d.y * pa) * 0.4 }];
  for (const h of hedef) nokta.push({ x: h.x, y: h.y });
  nokta.push({ x: cx + d.x * bi + (son.x - cx - d.x * pb) * 0.4, y: cy + d.y * bi + (son.y - cy - d.y * pb) * 0.4 });
  const cum = [0];
  for (let i = 1; i < nokta.length; i++) cum.push(cum[i - 1] + Math.hypot(nokta[i].x - nokta[i - 1].x, nokta[i].y - nokta[i - 1].y));
  const bomba = hedef.map((h, i) => ({ x: h.x, y: h.y, s: cum[i + 1], t: 0, durum: 0, dusus: 0, don: 0 })); // durum 0 bekler, 1 düşüyor, 2 patladı
  const iz = []; // balonun ilk kare izi (yalnız çizim): yer gölgesi için
  const toplam = cum[cum.length - 1];
  const dur = Math.max(BALON.sureEnaz, Math.min(BALON.sureEnCok, toplam / BALON.hiz)); // BAL2: sabit hız (yol uzunluğu / hız)
  return {
    oyuncu: game.player, t: 0, dur, n: nokta.length, nokta, cum, toplam, bomba, sesSay: 0,
    x: nokta[0].x, y: nokta[0].y, yon: d.x < 0 ? -1 : 1, iz,
    sallan: 0, irtifa: BALON.irtifa, tohum: Math.floor(Math.abs(px * 7 + py * 13)) % 100000,
    vurulan: 0, oldu: 0,
  };
}

function balonCR(p0, p1, p2, p3, u) { // Catmull-Rom (düzgün), p1→p2 arası
  const u2 = u * u, u3 = u2 * u;
  return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}
function balonKonum(b, s, cikis) { // yol uzunluğu s'deki yer; cikis doldurulur (nesne üretmez)
  const c = b.cum, n = b.n, N = b.nokta;
  let i = 1;
  while (i < n - 1 && c[i] < s) i++;
  const seg = Math.max(1e-6, c[i] - c[i - 1]);
  const u = Math.max(0, Math.min(1, (s - c[i - 1]) / seg));
  const P0 = N[Math.max(0, i - 2)], P1 = N[i - 1], P2 = N[i], P3 = N[Math.min(n - 1, i + 1)];
  cikis.x = balonCR(P0.x, P1.x, P2.x, P3.x, u); cikis.y = balonCR(P0.y, P1.y, P2.y, P3.y, u);
  return cikis;
}
const _balonKonum = { x: 0, y: 0 };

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
    else g.hp -= g.isBoss ? Math.min(BALON.hasar, bossTavan(g)) : BALON.hasar;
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

// Her kare (update): uçuşu ilerletir, bombaları bırakır/patlatır, şarjı sayar. Duraklatmada update çağrılmaz: şarj durur.
function balonGuncelle(dt) {
  if (!game || !game.player) return;
  balonBayatTemizle();
  if (!balonSahipMi()) return;
  if (_balon) {
    const b = _balon;
    b.t += dt;
    const k = Math.min(1, b.t / b.dur), s = b.toplam * k;
    balonKonum(b, s, _balonKonum);
    b.x = _balonKonum.x; b.y = _balonKonum.y;
    const az = typeof aeAzHareket === "function" && aeAzHareket();
    b.sallan = az ? 0 : Math.sin(b.t * 5.2) * 0.07;
    b.irtifa = BALON.irtifa + (az ? 0 : Math.sin(b.t * 3.1) * 7);
    for (const bm of b.bomba) {
      if (bm.durum === 0 && s >= bm.s - 4) { bm.durum = 1; bm.t = 0; if (typeof audio === "object" && typeof audio.bombaDus === "function") audio.bombaDus(1, BALON.sesDusPerde); } // SFX3: düşüş ıslığı (aynı anda en çok 3, ses-sentez.js)
      if (bm.durum === 1) { bm.t += dt; if (bm.t >= BALON.dusus) { bm.durum = 2; balonBombaPatlat(bm); } }
    }
    if (k >= 1) {
      let bitti = true;
      for (const m of b.bomba) if (m.durum !== 2) bitti = false;
      if (bitti) _balon = null;
    }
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
  const rtl = getComputedStyle(document.documentElement).direction === "rtl";
  const cx = ir.left + ir.width / 2, cy = ir.top + ir.height / 2;
  const yaricap = Math.max(boy * 1.8, ir.width / 2 + boy / 2 + 10) + boy + 8; // yayın bir halka dışı
  const aci = (rtl ? 180 - 198 : 198) * Math.PI / 180; // RTL'de yalnız x aynalanır
  const w = window.innerWidth, h = window.innerHeight, sz = boy + 6;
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
function balonZeminCiz(ctx) {
  const b = _balon;
  if (!b) return;
  const cam = game.camera;
  if (b.x < cam.x - 200 || b.x > cam.x + game.W + 200 || b.y < cam.y - 200 || b.y > cam.y + game.H + 200) return;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 50, 17, 0, 0, Math.PI * 2); ctx.fill();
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

// Balon, sepet, pervane ve düşen bombalar (her şeyin üstünde)
function balonUstCiz(ctx) {
  const b = _balon;
  if (!b) return;
  const cam = game.camera;
  const yerde = b.x > cam.x - 220 && b.x < cam.x + game.W + 220 && b.y - b.irtifa > cam.y - 320 && b.y - b.irtifa < cam.y + game.H + 220;
  // Düşen bombalar: yukarıdan (balon yüksekliği) yere, küçülerek ve hafif dönerek
  const gB = typeof gorsel === "function" ? gorsel("balon-bomba") : null;
  for (const bm of b.bomba) {
    if (bm.durum !== 1) continue;
    const k = Math.min(1, bm.t / BALON.dusus), e = k * k; // yerçekimi: hızlanarak
    const yy = bm.y - BALON.irtifa * (1 - e), olcek = 1 - 0.55 * e, dn = (bm.s % 7 - 3.5) * 0.05 + k * 0.9 * (bm.s % 2 ? 1 : -1);
    ctx.save();
    ctx.translate(bm.x, yy); ctx.rotate(dn); ctx.scale(olcek, olcek);
    if (gB) { const w = 30, h = w * gB.naturalHeight / gB.naturalWidth; ctx.drawImage(gB, -w / 2, -h / 2, w, h); }
    else { ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); } // resim yüklenemezse yedek
    ctx.restore();
  }
  if (!yerde) return;
  const gG = gorsel("balon-govde"), gS = gorsel("balon-sepet"), gP = gorsel("balon-pervane");
  const bx = b.x, by = b.y - b.irtifa, yon = b.yon;
  ctx.save();
  ctx.translate(bx, by);
  if (yon < 0) ctx.scale(-1, 1); // sola uçarken aynalanır
  // Sepet ve gövde, sepetin tutunma noktasından (üst orta) hafifçe sallanır
  const SW = 58, SH = gS ? SW * gS.naturalHeight / gS.naturalWidth : 54;
  const GW = 118, GH = gG ? GW * gG.naturalHeight / gG.naturalWidth : 150;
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
