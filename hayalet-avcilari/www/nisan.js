/* ============================================================
   HAYALET AVCILARI — ELLE NİŞAN (BEC1, gorsel/BECERI-SARTNAME.md §a)
   İlave güçler (silah çubuğu): dokunuş = bugünkü otomatik hedef (çocuklar için). Düğmeye basıp sürüklemek nişan kipidir:
   önizleme çizilir, bırakınca atılır, parmak halkanın ortasına geri getirilirse iptal. Masaüstü: fareyle aynı sürükleme;
   klavyede 1-2-3 (görünen yuvalar) basılı tutunca (200 ms) fare imlecine nişan, bırakınca atılır, Esc ya da sağ tık iptal;
   kısa basış otomatik. Bomba ve şimşek: ALAN, roket: YÖN. Öbürleri kendine: sürükleme yok sayılır (dokunuş gibi atar).
   Çevrimiçi olay türleri değişmez (areaDmg, rocketShot, hit); kural değişikliği gerekmez.
   ============================================================ */

const NISAN_AYAR = {
  esik: 14,           // px: bunun altı dokunuş / iptal
  enUzak: 70,         // px: sürükleme boyu bu kadar olunca alan menzili tavana varır
  klavyeBekle: 200,   // ms: tuş bu kadar basılı kalırsa nişan kipi
  simsekR: 150, simsekHasar: 6, simsekMenzil: 420,
  roketMenzil: 700, roketHiz: 720, roketHasar: 25,
  dondurR: 200, dondurMenzil: 260, dondurSure: 5000, // alan dondurma: bomba gibi menzil, 200 px'lik daire, 5 sn
};
const NISAN_TURLERI = { bomba: "alan", simsek: "alan", dondurma: "alan", roket: "yon" };

let _nisan = null;                 // { key, kaynak, id, x0, y0, x, y, aktif, klvT }
const _nisanFare = { x: 0, y: 0 }; // son fare konumu (klavye nişanı için)

function nisanTur(key) { return NISAN_TURLERI[key] || null; }
function nisanMenzil(key) {
  if (key === "bomba") return typeof BOMBA_MENZIL === "number" ? BOMBA_MENZIL : 260;
  if (key === "simsek") return NISAN_AYAR.simsekMenzil;
  if (key === "dondurma") return NISAN_AYAR.dondurMenzil;
  return NISAN_AYAR.roketMenzil;
}
function nisanYaricap(key) {
  if (key === "bomba") return typeof BOMBA_R === "number" ? BOMBA_R : 200;
  if (key === "simsek") return NISAN_AYAR.simsekR;
  if (key === "dondurma") return NISAN_AYAR.dondurR;
  return 0;
}
function nisanAktifMi() { return !!(_nisan && nisanAktifGuncelle()); }
function nisanDurum() { return _nisan ? { ..._nisan } : null; }

function nisanAktifGuncelle() {
  if (!_nisan) return false;
  if (_nisan.kaynak === "klavye" && !_nisan.aktif && performance.now() - _nisan.klvT >= NISAN_AYAR.klavyeBekle) _nisan.aktif = true;
  return _nisan.aktif;
}

function nisanBasla(key, cx, cy, kaynak = "dokunma", id = 0) {
  if (!game || !game.player || !game.running || game.paused || game.player.dead) return false;
  _nisan = { key, kaynak, id, x0: cx, y0: cy, x: cx, y: cy, aktif: false, klvT: performance.now() };
  return true;
}
function nisanHareket(cx, cy, id = 0) {
  if (!_nisan || _nisan.kaynak !== "dokunma" || _nisan.id !== id) return;
  _nisan.x = cx; _nisan.y = cy;
  if (!nisanTur(_nisan.key)) return; // nişansız güç: sürükleme yok sayılır
  if (!_nisan.aktif && Math.hypot(cx - _nisan.x0, cy - _nisan.y0) > NISAN_AYAR.esik) _nisan.aktif = true;
}
// BEC1 a4: halka bırakış/iptal anında gizlenir (eskiden yalnız sonraki oyun karesinde; kare gecikince asılı kalıyordu)
function nisanIptal() { _nisan = null; nisanDomGuncelle(); }

// Dünya konumu: ekran → dünya (game.viewScale, kamera)
function nisanDunya(cx, cy) {
  const vs = game.viewScale || 1;
  return { x: cx / vs + game.camera.x, y: cy / vs + game.camera.y };
}

// Şu anki nişan: { tur, x, y, aci, uzak, r } (alan: hedef nokta; yön: oyuncudan menzil sonuna)
function nisanHedef() {
  if (!_nisan || !game.player) return null;
  const tur = nisanTur(_nisan.key);
  if (!tur) return null;
  const px = game.player.x, py = game.player.y, menzil = nisanMenzil(_nisan.key);
  let aci, uzak;
  if (_nisan.kaynak === "klavye") {
    const w = nisanDunya(_nisan.x, _nisan.y);
    aci = Math.atan2(w.y - py, w.x - px);
    uzak = Math.min(menzil, Math.hypot(w.x - px, w.y - py));
  } else {
    const dx = _nisan.x - _nisan.x0, dy = _nisan.y - _nisan.y0, d = Math.hypot(dx, dy);
    aci = Math.atan2(dy, dx);
    uzak = Math.min(menzil, d / NISAN_AYAR.enUzak * menzil);
  }
  const u = tur === "yon" ? menzil : uzak;
  return { tur, key: _nisan.key, aci, uzak: u, x: px + Math.cos(aci) * u, y: py + Math.sin(aci) * u, r: nisanYaricap(_nisan.key) };
}

// Bırakma: 'dokunus' (otomatik hedefle atıldı), 'iptal', 'at' (elle nişanla atıldı), '' (işlem yok)
function nisanBirak(id = 0) {
  if (!_nisan || (_nisan.kaynak === "dokunma" && _nisan.id !== id)) return "";
  const n = _nisan; _nisan = null;
  const aktif = n.kaynak === "klavye" ? (n.aktif || performance.now() - n.klvT >= NISAN_AYAR.klavyeBekle) : n.aktif;
  if (!nisanTur(n.key) || !aktif) { useWeapon(n.key); return "dokunus"; }
  if (n.kaynak === "dokunma" && Math.hypot(n.x - n.x0, n.y - n.y0) <= NISAN_AYAR.esik) return "iptal"; // merkeze geri getirildi
  _nisan = n; const h = nisanHedef(); _nisan = null;
  if (!h) return "";
  useWeapon(n.key, h);
  return "at";
}

// ---- Atışlar (useWeapon çağırır; stok harcama ve gc bitleri useWeapon'da) ----
// Bomba hedef noktası duvarın içinde kalmasın: oyuncuya doğru 20 px'lik adımlarla çekilir (otomatik hedefle aynı kural)
function nisanBombaNokta(px, py, h) {
  let bx = h.x, by = h.y;
  for (let k = 0; k < 20 && collidesWalls(bx, by, 10); k++) {
    const dx = px - bx, dy = py - by, d = Math.hypot(dx, dy);
    if (d <= 20) { bx = px; by = py; break; }
    bx += dx / d * 20; by += dy / d * 20;
  }
  return { x: bx, y: by };
}

// Odaklı yıldırım: seçilen noktada simsekR içine simsekHasar (otomatik: ekrandaki hepsine 3)
function nisanSimsek(h) {
  const px = game.player.x, py = game.player.y, now = performance.now();
  const r = NISAN_AYAR.simsekR, dmg = NISAN_AYAR.simsekHasar, r2 = r * r;
  const client = online.mode === "client";
  let hit = 0;
  for (const g of game.ghosts) {
    if (g.hp <= 0 || g.cikis > 0 || gorunurPencereDisi(g.x, g.y)) continue;
    const dx = g.x - h.x, dy = g.y - h.y;
    if (dx * dx + dy * dy >= r2) continue;
    if (client) online.vurduklarim.set(g._idx, now); else g.hp -= bossHasarSinirla(g, dmg);
    spawnHitParticles(g.x, g.y);
    game.effects.push({ type: "spark", x: g.x, y: g.y, ghost: g, life: 0.5, maxLife: 0.5 });
    if (typeof aeSimsekVur === "function") aeSimsekVur(g, hit);
    if (typeof agEfekt === "function" && hit < 6) agEfekt("S", g.x, g.y); // FXA1
    hit++;
  }
  if (client) online.pendingEvents.push({ type: "areaDmg", x: Math.round(h.x), y: Math.round(h.y), r, dmg, by: online.uid });
  if (typeof agEfekt === "function") agEfekt("Z", h.x, h.y, r); // FXA1
  game.effects.push({ type: "boom", x: h.x, y: h.y, r: 0, rMax: r, life: 0.4, maxLife: 0.4 });
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    game.particles.push({ x: h.x, y: h.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 0.45, color: "#fde047" });
  }
  showFloat(`⚡ ${hit}`, h.x, h.y - 36);
  if (typeof audio.simsek === "function") audio.simsek(); else audio.gem();
  navigator.vibrate?.(30);
}

// Alan dondurma: seçilen noktada dondurR içindeki hayaletleri dondurSure ms dondurur (otomatik: hepsini). Çevrimiçi istemci:
// hayalet başına "stun" olayı (duration 5000; kurucu en çok 5 sn kabul eder), kurucu ve tek kişilik doğrudan donar.
function nisanDondur(h) {
  const now = performance.now();
  const r = NISAN_AYAR.dondurR, r2 = r * r, sure = NISAN_AYAR.dondurSure, client = online.mode === "client";
  game.player.dondurmaGosUntil = now + sure; // YSG1
  let n = 0;
  for (const g of game.ghosts) {
    if (g.hp <= 0 || g.cikis > 0) continue;
    const dx = g.x - h.x, dy = g.y - h.y;
    if (dx * dx + dy * dy >= r2) continue;
    if (client) { if (typeof g._idx === "number") online.pendingEvents.push({ type: "stun", gi: g._idx, duration: sure, by: online.uid }); }
    else { g.frozenUntil = Math.max(g.frozenUntil || 0, now + sure); if (typeof aeDonmaBasladi === "function") aeDonmaBasladi(g, g.frozenUntil); }
    n++;
  }
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 100;
    game.particles.push({ x: h.x, y: h.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.8, color: "#bae6fd" });
  }
  game.effects.push({ type: "boom", x: h.x, y: h.y, r: 0, rMax: r, life: 0.4, maxLife: 0.4 });
  showFloat(`❄️ ${n}`, h.x, h.y - 36);
  if (typeof agEfekt === "function") agEfekt("D", h.x, h.y, r); // FXA1
  if (typeof animEfektEkle === "function") animEfektEkle("kare", h.x, h.y, { ad: "buz", sure: 0.6, boyut: 220 });
  if (typeof audio.buz === "function") audio.buz(); else audio.unlock();
}

// Yönlü roket: düz uçar, yolundaki ilk hayalete çarpar (nisanRoketIsabet); çarpmazsa menzil sonunda patlar
function nisanRoket(h) {
  const px = game.player.x, py = game.player.y, now = performance.now();
  const sp = NISAN_AYAR.roketHiz, client = online.mode === "client";
  game.effects.push({
    type: "rocket", x: px, y: py, vx: Math.cos(h.aci) * sp, vy: Math.sin(h.aci) * sp,
    target: null, damage: client ? 0 : NISAN_AYAR.roketHasar, life: NISAN_AYAR.roketMenzil / sp, oyuncuSilahi: true, nisanli: true,
  });
  if (typeof aeRoketKalkis === "function") aeRoketKalkis(px, py, h.aci);
  game.player._gcRoket = now + ROKET_GC_MS;
  if (typeof audio.roket === "function") audio.roket(); else audio.unlock();
}
// updateEffects roket dalından: henüz hedefi olmayan nişanlı roket yoluna giren hayaleti bulur
function nisanRoketIsabet(e) {
  for (const g of game.ghosts) {
    if (g.hp <= 0 || g.cikis > 0) continue;
    if (Math.hypot(g.x - e.x, g.y - e.y) >= (g.r || 22) + 14) continue;
    if (online.mode === "client") {
      if (typeof g._idx === "number") {
        online.pendingEvents.push({ type: "rocketShot", x: Math.round(e.x), y: Math.round(e.y), gi: g._idx, by: online.uid });
        online.vurduklarim.set(g._idx, performance.now());
      }
      e.life = 0; // yerelde yalnız görsel patlama
    } else e.target = g;
    return;
  }
}

// ---- Çizim: oyun alanı önizlemesi + parmağın altındaki halka (DOM) ----
function nisanCiz(ctx) {
  nisanDomGuncelle();
  if (!_nisan || !nisanAktifGuncelle() || !game.player) return;
  const h = nisanHedef();
  if (!h) return;
  const px = game.player.x, py = game.player.y, now = performance.now();
  const iptal = _nisan.kaynak === "dokunma" && Math.hypot(_nisan.x - _nisan.x0, _nisan.y - _nisan.y0) <= NISAN_AYAR.esik;
  ctx.save();
  ctx.globalAlpha = iptal ? 0.35 : 1;
  if (h.tur === "alan") {
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -now / 50;
    ctx.strokeStyle = "rgba(253, 224, 71, 0.95)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(h.x, h.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(251, 146, 60, 0.18)"; ctx.strokeStyle = "rgba(251, 146, 60, 0.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(h.x - 10, h.y); ctx.lineTo(h.x + 10, h.y); ctx.moveTo(h.x, h.y - 10); ctx.lineTo(h.x, h.y + 10); ctx.stroke();
  } else {
    const L = h.uzak, c = Math.cos(h.aci), s = Math.sin(h.aci);
    ctx.translate(px, py); ctx.rotate(h.aci);
    ctx.fillStyle = "rgba(239, 68, 68, 0.16)"; ctx.fillRect(30, -18, L - 30, 36);
    ctx.setLineDash([12, 8]); ctx.lineDashOffset = -now / 40; ctx.strokeStyle = "rgba(254, 202, 202, 0.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "rgba(254, 226, 226, 0.95)";
    ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(L - 22, -12); ctx.lineTo(L - 22, 12); ctx.closePath(); ctx.fill();
    void c; void s;
  }
  ctx.restore();
}

// DON2: halkanın biçim sayfası ve öğesi sayfa açılırken kurulur. Eskiden ilk nişanın alındığı KAREDE belgeye biçim
// sayfası ekleniyordu (tarayıcı bütün sayfanın biçimini baştan hesaplar): ilk elle nişanda takılma.
function nisanDomKur() {
  if (typeof document === "undefined" || !document.head || !document.body) return null;
  let el = document.getElementById("nisan-halka");
  if (!el) {
    el = document.createElement("div"); el.id = "nisan-halka"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<i></i>';
    const st = document.createElement("style");
    st.textContent = `#nisan-halka{position:fixed;z-index:40;pointer-events:none;width:${NISAN_AYAR.enUzak * 2}px;height:${NISAN_AYAR.enUzak * 2}px;margin:-${NISAN_AYAR.enUzak}px 0 0 -${NISAN_AYAR.enUzak}px;
      border-radius:50%;border:3px dashed rgba(253,224,71,.85);background:rgba(0,0,0,.25);display:none}
      #nisan-halka::after{content:"";position:absolute;left:50%;top:50%;width:${NISAN_AYAR.esik * 2}px;height:${NISAN_AYAR.esik * 2}px;margin:-${NISAN_AYAR.esik}px 0 0 -${NISAN_AYAR.esik}px;border-radius:50%;border:2px solid rgba(255,255,255,.6)}
      #nisan-halka i{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(253,224,71,.95);box-shadow:0 0 10px rgba(0,0,0,.5)}`;
    document.head.appendChild(st);
    document.body.appendChild(el);
  }
  return el;
}
try { nisanDomKur(); } catch (e) { /* belge hazır değil: ilk nişanda kurulur */ }

function nisanDomGuncelle() {
  if (typeof document === "undefined") return;
  let el = document.getElementById("nisan-halka");
  const goster = _nisan && _nisan.kaynak === "dokunma" && nisanTur(_nisan.key) && nisanAktifGuncelle();
  if (!goster) { if (el && el.style.display !== "none") el.style.display = "none"; return; }
  if (!el) el = nisanDomKur();
  if (!el) return;
  el.style.display = "block";
  el.style.left = _nisan.x0 + "px"; el.style.top = _nisan.y0 + "px";
  const dx = _nisan.x - _nisan.x0, dy = _nisan.y - _nisan.y0, d = Math.hypot(dx, dy) || 1, k = Math.min(1, NISAN_AYAR.enUzak / d);
  const i = el.firstChild;
  i.style.left = (NISAN_AYAR.enUzak + dx * k) + "px"; i.style.top = (NISAN_AYAR.enUzak + dy * k) + "px";
}

// ---- Girdi bağlama ----
if (typeof window !== "undefined") {
  window.addEventListener("pointermove", (e) => {
    _nisanFare.x = e.clientX; _nisanFare.y = e.clientY;
    if (_nisan && _nisan.kaynak === "klavye") { _nisan.x = e.clientX; _nisan.y = e.clientY; }
    nisanHareket(e.clientX, e.clientY, e.pointerId);
  }, true);
  window.addEventListener("pointerup", (e) => { nisanBirak(e.pointerId); nisanDomGuncelle(); }, true);
  window.addEventListener("pointercancel", () => { if (_nisan && _nisan.kaynak === "dokunma") nisanIptal(); }, true);
  window.addEventListener("contextmenu", (e) => { if (_nisan) { nisanIptal(); e.preventDefault(); } }, true);
  window.addEventListener("pointerdown", (e) => { if (_nisan && e.button === 2) nisanIptal(); }, true);
  window.addEventListener("blur", () => nisanIptal());
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && _nisan) { nisanIptal(); return; }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-3]$/.test(e.key)) return;
    const hdf = e.target && e.target.tagName;
    if (hdf === "INPUT" || hdf === "TEXTAREA" || hdf === "SELECT") return;
    const slotlar = document.querySelectorAll("#weapon-bar .weapon-slot");
    const sl = slotlar[Number(e.key) - 1];
    if (!sl || !sl.dataset.weapon || !game || !game.running) return;
    if (nisanBasla(sl.dataset.weapon, _nisanFare.x, _nisanFare.y, "klavye")) { _nisan.x = _nisanFare.x; _nisan.y = _nisanFare.y; e.preventDefault(); }
  }, true);
  window.addEventListener("keyup", (e) => {
    if (_nisan && _nisan.kaynak === "klavye" && /^[1-3]$/.test(e.key)) { nisanBirak(0); nisanDomGuncelle(); }
  }, true);
}
