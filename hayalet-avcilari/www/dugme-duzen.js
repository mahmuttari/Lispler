/* ============================================================
   DUG1 — DÜĞME YERLEŞİMİ (ayarlanabilir)
   Hazır ayarlar (fiziksel ekran tarafı, dilden bağımsız):
     otomatik  bugünkü yerleşim: joystick yazı yönünün başında, ana eylem düğmesi sonunda (Arapçada aynalı)
     sag       ✋ Sağ el: joystick solda, ana eylem düğmesi + yay + balon + totem + araç düğmeleri sağda
     sol       🤚 Sol el: sağ elin aynası
     ozel      ✏️ Özel: kullanıcının sürükleyip bıraktığı konumlar
   Kayıt: save.dugmeDuzen = { mod, olcek (0,8-1,3), konum: { joy | eylem | balon | totem | arac: { x, y } } }.
   x, y ekranın kesri (0..1), ÖĞE MERKEZİ; her yerleşimde piksele çevrilir ve güvenli alana kenetlenir.
   Öğeler: joy (joystick), eylem (#inv-btn + çevresindeki silah yayı, grup), balon, totem (3 düğme, satır), arac (Ateş + İn/Bin, satır).
   Yay yönü (layoutWeaponBar, balon, totem, araç): dugmeAyna() — ana eylem düğmesi ekranın solundaysa yay sağa açılır.
   Boyut: --dugme-olcek (CSS `scale`, yalnız ≠ 1 iken tanımlı); balon/totem/araç düğmeleri JS ile boyutlanır, en az 44 px kalır.
   DUG2 (30 Ara 2026, kullanıcı: "Butonların yeri ayarlanabilir olsun"): birlik ve sohbet düğmeleri de öğe; dikey ekranın konumları ayrı
     alanda (`dikey`; yatayınki `konum`). `dikey` yoksa eski kayıttır, dikeyde de `konum` geçerlidir. Boş küme = o yönde varsayılan yerleşim.
     Sürüklemek için ✏️ Özel'i seçmek gerekmez, ilk harekette kendiliğinden geçilir. ⏸ düğmesinin üstüne öğe bırakılamaz.
   Düzenleme ekranı: #screen-dugme (index.html); ızgara + hayalet örnekler, her öğe sürüklenir.
   ============================================================ */
const DUGME_MODLAR = ["otomatik", "sag", "sol", "ozel"];
const DUGME_OGELER = ["joy", "eylem", "balon", "totem", "arac", "birlik", "sohbet"];
const DUGME_OLCEK_MIN = 0.8, DUGME_OLCEK_MAX = 1.3;
const DUGME_MIN_HEDEF = 44;
const DUGME_ARALIK = 6;
const DUGME_ACILAR = [180, 216, 252, 288]; // game.js KNT_YAY_ACILAR ile aynı (derece; saat yönü, 0° sağ, 270° yukarı)
const DUGME_IKON = {
  joy: ["🕹"], eylem: ["🎒", "💣", "💣", "💣", "💣"], balon: ["🎈"], totem: ["🎯", "🛡", "⚡"], arac: ["💥", "🚗"], birlik: ["🪖"], sohbet: ["💬"],
};

const _dugmeTemiz = new WeakSet();
function _dd01(v) { return Math.max(0, Math.min(1, v)); }

// Kayıttan gelen değeri temizler: bilinmeyen alan atılır, sayılar sınırlanır; alan yoksa varsayılan = otomatik
function dugmeDuzenTemizle(d) {
  const o = { mod: "otomatik", olcek: 1, konum: {} };
  if (d && typeof d === "object") {
    if (DUGME_MODLAR.includes(d.mod)) o.mod = d.mod;
    if (typeof d.olcek === "number" && Number.isFinite(d.olcek)) o.olcek = Math.round(Math.max(DUGME_OLCEK_MIN, Math.min(DUGME_OLCEK_MAX, d.olcek)) * 100) / 100;
    const temizle = (kume) => {
      const K = {};
      for (const k of DUGME_OGELER) {
        const p = kume[k];
        if (p && typeof p.x === "number" && typeof p.y === "number" && Number.isFinite(p.x) && Number.isFinite(p.y)) K[k] = { x: _dd01(p.x), y: _dd01(p.y) };
      }
      return K;
    };
    if (d.konum && typeof d.konum === "object") o.konum = temizle(d.konum);
    if (d.dikey && typeof d.dikey === "object") o.dikey = temizle(d.dikey); // DUG2
  }
  _dugmeTemiz.add(o);
  return o;
}

function dugmeKayit() {
  try {
    if (save) {
      if (!save.dugmeDuzen || !_dugmeTemiz.has(save.dugmeDuzen)) save.dugmeDuzen = dugmeDuzenTemizle(save.dugmeDuzen);
      return save.dugmeDuzen;
    }
  } catch (_) { /* save henüz yok */ }
  return dugmeDuzenTemizle(null);
}

function dugmeRtl() { return getComputedStyle(document.documentElement).direction === "rtl"; }
function dugmeEkran() { return { W: window.innerWidth, H: window.innerHeight }; }
function dugmeOlcek() { return dugmeKayit().olcek; }
// DUG2: ekranın şimdiki yönünün konumları (okuma)
function dugmeDikeyMi() { const e = dugmeEkran(); return e.H > e.W; }
function dugmeKonumlar() { const d = dugmeKayit(); return dugmeDikeyMi() && d.dikey ? d.dikey : d.konum; }
// Bu yönde gerçekten geçerli kip: özel kipte bu yön hiç düzenlenmediyse varsayılan yerleşim
function dugmeEtkinMod() { const d = dugmeKayit(); return d.mod === "ozel" && !dugmeKonumlar().eylem ? "otomatik" : d.mod; }

// Yay (silah, balon, totem, araç) ana eylem düğmesinin hangi yanına açılır: true = sağa (düğme ekranın solunda)
function dugmeAyna() {
  const d = dugmeKayit();
  if (d.mod === "sag") return false;
  if (d.mod === "sol") return true;
  const K = dugmeKonumlar();
  if (d.mod === "ozel" && K.eylem) return K.eylem.x < 0.5;
  return dugmeRtl();
}

// Çentik / sistem çubuğu payları (env()) gerçek piksele çözülür
let _ddProbe = null;
function dugmeGuvenli() {
  if (!_ddProbe) {
    _ddProbe = document.createElement("div");
    _ddProbe.setAttribute("aria-hidden", "true");
    _ddProbe.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--ust) var(--sag) var(--alt) var(--sol)";
    document.body.appendChild(_ddProbe);
  }
  const cs = getComputedStyle(_ddProbe);
  return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}

// Oyun ekranı görünmüyorsa (menüden düzenleme) ölçüm için görünmez biçimde açılır
function dugmeOlc(fn) {
  const g = document.getElementById("screen-game");
  if (!g || getComputedStyle(g).display !== "none") return fn();
  g.classList.add("dd-olcum");
  try { return fn(); } finally { g.classList.remove("dd-olcum"); }
}

// ---------- boyutlar (DOM görünürlüğünden bağımsız: hesaplanmış stil + ölçek) ----------
function dugmeTaban(id) {
  const el = document.getElementById(id);
  if (!el) return { w: 0, h: 0 };
  const cs = getComputedStyle(el);
  return { w: parseFloat(cs.width) || 0, h: parseFloat(cs.height) || 0 };
}
function dugmeSlot() { // --kn-slot (yay düğmesi tabanı)
  const bar = document.getElementById("weapon-bar");
  return (bar && parseFloat(getComputedStyle(bar).getPropertyValue("--kn-slot"))) || 56;
}
// balon / totem / araç düğmelerinin boyu: ölçekle çarpılır, en az 44 px
function dugmeBoy(tur) {
  const o = dugmeOlcek(), boy = dugmeSlot();
  const ham = tur === "balon" ? boy * o + 6 : tur === "totem" ? boy * o + 2 : tur === "ates" ? 66 * o : tur === "sohbet" ? 48 * o : 52 * o;
  if (tur === "birlik") return Math.max(48, dugmeBoy("totem") + 6); // birlik.js
  return Math.max(DUGME_MIN_HEDEF, Math.round(ham));
}
// Yay düğmelerinin ölçeği: CSS scale, ama düğme 44 px'in altına inmez (50 px'lik düğme %80'de 40 px olurdu)
function dugmeSlotOlcekle(cocuklar) {
  const o = dugmeOlcek();
  for (const c of cocuklar) {
    const w = c.offsetWidth || 50, f = Math.max(o, DUGME_MIN_HEDEF / w);
    c.style.scale = o === 1 ? "" : String(Math.round(f * 1000) / 1000);
  }
}
function dugmeInvCap() { return dugmeTaban("inv-btn").w * dugmeOlcek(); }
function dugmeYayYaricap(invW) { // layoutWeaponBar ile aynı
  const bo = dugmeSlot() * dugmeOlcek();
  return Math.max(bo * 1.8, invW / 2 + bo / 2 + 10);
}

// Satır dizilimi (totem, araç): öğe boyları, merkez → her öğenin merkezi
function dugmeSatirBoylari(k) {
  if (k === "totem") { const s = dugmeBoy("totem"); return [s, s, s]; }
  if (k === "arac") return [dugmeBoy("ates"), dugmeBoy("bin")];
  return [dugmeBoy(k)]; // balon, birlik, sohbet
}
function dugmeSatirNoktalari(boylar, cx, cy) {
  const toplam = boylar.reduce((a, b) => a + b, 0) + DUGME_ARALIK * (boylar.length - 1);
  let x = cx - toplam / 2;
  return boylar.map((s) => { const p = { x: x + s / 2, y: cy, s }; x += s + DUGME_ARALIK; return p; });
}

// Öğenin, merkezine göre kapladığı kutu: { l, r, t, b } (pozitif uzaklıklar)
function dugmeKutu(k, ayna) {
  if (k === "joy") { const h = dugmeTaban("joystick").w * dugmeOlcek() / 2; return { l: h, r: h, t: h, b: h }; }
  if (k === "eylem") {
    const iw = dugmeInvCap(), ih = iw / 2, bo = dugmeSlot() * dugmeOlcek(), R = dugmeYayYaricap(iw);
    let l = ih, r = ih, t = ih;
    for (const a of DUGME_ACILAR) {
      const rad = a * Math.PI / 180, xx = Math.cos(rad) * R * (ayna ? -1 : 1), dy = Math.sin(rad) * R;
      l = Math.max(l, -(xx - bo / 2)); r = Math.max(r, xx + bo / 2); t = Math.max(t, -(dy - bo / 2));
    }
    return { l, r, t, b: ih };
  }
  const b = dugmeSatirBoylari(k);
  const w = b.reduce((x, y) => x + y, 0) + DUGME_ARALIK * (b.length - 1), h = Math.max(...b);
  return { l: w / 2, r: w / 2, t: h / 2, b: h / 2 };
}

// Merkezi güvenli alana kenetler (öğenin kutusu ekrandan taşmaz)
function dugmeKenet(k, cx, cy) {
  const e = dugmeEkran(), g = dugmeGuvenli(), m = 4;
  const kb = dugmeKutu(k, k === "eylem" ? cx < e.W / 2 : false);
  const lim = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  return { x: lim(cx, g.l + m + kb.l, e.W - g.r - m - kb.r), y: lim(cy, g.t + m + kb.t, e.H - g.b - m - kb.b) };
}

// Hazır ayardaki varsayılan merkezler (balon.js, totem.js, arac.js'teki bugünkü formüllerle aynı; test bunu gerçek düğmelerle karşılaştırır)
function dugmeVarsayilanMerkezler() {
  const e = dugmeEkran(), ayna = dugmeAyna(), M = {};
  dugmeOlc(() => {
    const j = document.getElementById("joystick"), iv = document.getElementById("inv-btn");
    const jr = j.getBoundingClientRect(), ir = iv.getBoundingClientRect();
    M.joy = { x: jr.left + jr.width / 2, y: jr.top + jr.height / 2 };
    M.eylem = { x: ir.left + ir.width / 2, y: ir.top + ir.height / 2 };
  });
  const cx = M.eylem.x, cy = M.eylem.y, iw = dugmeInvCap(), bo = dugmeSlot() * dugmeOlcek();
  const nokta = (acilar, R, sz) => acilar.map((d) => {
    const a = (ayna ? 180 - d : d) * Math.PI / 180;
    return { x: Math.max(sz / 2 + 4, Math.min(e.W - sz / 2 - 4, cx + Math.cos(a) * R)), y: Math.max(sz / 2 + 4, Math.min(e.H - sz / 2 - 4, cy + Math.sin(a) * R)) };
  });
  const balonYar = dugmeYayYaricap(iw) + bo + 8;
  M.balon = nokta([198], balonYar, dugmeBoy("balon"))[0];
  const tp = nokta([232, 262, 292], balonYar + 22, dugmeBoy("totem"));
  M.totem = { x: (tp[0].x + tp[1].x + tp[2].x) / 3, y: (tp[0].y + tp[1].y + tp[2].y) / 3 };
  const ay = 56 * dugmeOlcek();
  const ap = [216, 256].map((d, i) => { // arac.js: ates 66, bin 52
    const a = (ayna ? 180 - d : d) * Math.PI / 180, R = Math.max(ay * 1.8, iw / 2 + ay / 2 + 10);
    const sz = dugmeBoy(i ? "bin" : "ates");
    return { x: Math.max(sz / 2 + 4, Math.min(e.W - sz / 2 - 4, cx + Math.cos(a) * R)), y: Math.max(sz / 2 + 4, Math.min(e.H - sz / 2 - 4, cy + Math.sin(a) * R)) };
  });
  M.arac = { x: (ap[0].x + ap[1].x) / 2, y: (ap[0].y + ap[1].y) / 2 };
  const bs = dugmeBoy("birlik"), ba = (ayna ? 180 - 215 : 215) * Math.PI / 180, bR = dugmeYayYaricap(iw) + bo + 70; // birlik.js brlDugmeKonumla
  M.birlik = { x: Math.max(bs / 2 + 6, Math.min(e.W - bs / 2 - 6, cx + Math.cos(ba) * bR)), y: Math.max(bs / 2 + 6, Math.min(e.H - bs / 2 - 6, cy + Math.sin(ba) * bR)) };
  M.sohbet = dugmeSohbetVarsayilan();
  return M;
}

// Sohbet düğmesinin yeri style.css'ten okunur (yalnız çevrimiçi oyunda görünür; ölçerken kısa süre açılır)
function dugmeSohbetVarsayilan() {
  const el = document.getElementById("emoji-btn"), e = dugmeEkran();
  if (!el) return { x: e.W - 36, y: e.H * 0.4 + 24 };
  const eski = el.style.cssText;
  return dugmeOlc(() => {
    dugmeSatirTemizle(el);
    el.style.display = "block";
    if (typeof emojiDugmeYerlestir === "function") emojiDugmeYerlestir(el); // TTR4: yatayda canların yanında
    const q = el.getBoundingClientRect();
    el.style.cssText = eski;
    return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
  });
}

// Özel kipte kayıtlı merkez (piksel, kenetlenmiş); özel değilse ya da öğe kayıtlı değilse null
function dugmeOzelMerkez(k) {
  const K = dugmeKonumlar();
  if (dugmeKayit().mod !== "ozel" || !K[k]) return null;
  const e = dugmeEkran();
  return dugmeKenet(k, K[k].x * e.W, K[k].y * e.H);
}

// Bütün öğelerin şimdiki merkezleri (piksel)
function dugmeMerkezler() {
  let V = null;
  const M = {};
  for (const k of DUGME_OGELER) {
    const o = dugmeOzelMerkez(k);
    if (o) { M[k] = o; continue; }
    if (!V) V = dugmeVarsayilanMerkezler();
    M[k] = V[k];
  }
  return M;
}

// Modüllerin (balon.js, totem.js, arac.js) çağırdığı satır yerleştirici: özel kipteyse görünen düğmeleri satıra dizer, true döner
function dugmeSatir(k, els) {
  const c = dugmeOzelMerkez(k);
  if (!c) return false;
  const gor = els.filter((el) => el && el.style.display !== "none");
  if (!gor.length) return true;
  const boylar = gor.map((el) => (k === "totem" ? dugmeBoy("totem") : k === "arac" ? dugmeBoy(el.id === "arac-ates" ? "ates" : "bin") : dugmeBoy(k)));
  dugmeSatirNoktalari(boylar, c.x, c.y).forEach((p, i) => {
    gor[i].style.setProperty("--bd", p.s + "px");
    gor[i].style.left = Math.round(p.x - p.s / 2) + "px";
    gor[i].style.top = Math.round(p.y - p.s / 2) + "px";
  });
  return true;
}

// ---------- uygulama ----------
function dugmeSatirTemizle(el) { if (el) { el.style.left = ""; el.style.top = ""; el.style.right = ""; el.style.bottom = ""; } }
function dugmeOzelYerlestir(id, k) { // CSS ile konumlanan düğme (joystick, #inv-btn): özelde satır içi, değilse temiz
  const el = document.getElementById(id);
  if (!el) return;
  const c = dugmeOzelMerkez(k);
  if (!c) { dugmeSatirTemizle(el); if (k === "sohbet" && typeof emojiDugmeYerlestir === "function") emojiDugmeYerlestir(el); return; }
  const b = dugmeTaban(id);
  el.style.left = Math.round(c.x - b.w / 2) + "px";
  el.style.top = Math.round(c.y - b.h / 2) + "px";
  el.style.right = "auto";
  el.style.bottom = "auto";
}

function dugmeInvPanelKonumla() { // açık envanter paneli, ana düğmenin üstünde (özel kipte satır içi)
  const p = document.getElementById("inv-panel"), iv = document.getElementById("inv-btn");
  if (!p || !iv) return;
  if (dugmeKayit().mod !== "ozel" || !dugmeKonumlar().eylem) { dugmeSatirTemizle(p); p.style.maxWidth = ""; return; }
  const ir = iv.getBoundingClientRect();
  if (ir.width === 0) return;
  const e = dugmeEkran(), ayna = dugmeAyna();
  p.style.maxWidth = Math.max(0, e.W - 16) + "px";
  const pw = p.getBoundingClientRect().width || 0;
  let left = ayna ? ir.left : ir.right - pw;
  left = Math.max(8, Math.min(left, e.W - pw - 8));
  p.style.left = Math.round(left) + "px";
  p.style.right = "auto";
  p.style.top = "auto";
  p.style.bottom = Math.max(8, Math.round(e.H - ir.top + 10)) + "px";
}

function dugmeDuzenUygula() {
  const body = document.body;
  if (!body) return;
  const d = dugmeKayit(), rtl = dugmeRtl(), mod = dugmeEtkinMod();
  body.classList.toggle("dd-ters", (d.mod === "sag" && rtl) || (d.mod === "sol" && !rtl)); // CSS mantıksal konumları ters çevirir
  body.classList.toggle("dd-ozel", d.mod === "ozel");
  // güç çubuğu eylem tarafının karşısında: yay sağa açılıyorsa (eylem solda) çubuk sağ kenarda
  const solda = mod !== "otomatik" && dugmeAyna();
  body.classList.toggle("dd-guc-sag", solda);
  body.classList.toggle("dd-guc-sol", mod !== "otomatik" && !solda);
  const root = document.documentElement;
  if (d.olcek !== 1) root.style.setProperty("--dugme-olcek", String(d.olcek)); else root.style.removeProperty("--dugme-olcek");
  dugmeOzelYerlestir("joystick", "joy");
  dugmeOzelYerlestir("inv-btn", "eylem");
  dugmeOzelYerlestir("emoji-btn", "sohbet");
  dugmeInvPanelKonumla();
  try { if (typeof layoutWeaponBar === "function") layoutWeaponBar(); } catch (_) {}
  try { if (typeof balonDugmeKonumla === "function") balonDugmeKonumla(); } catch (_) {}
  try { if (typeof totemDugmeKonumla === "function") totemDugmeKonumla(); } catch (_) {}
  try { const bb = document.getElementById("birlik-btn"); if (bb && bb.style.display !== "none" && typeof brlDugmeKonumla === "function") brlDugmeKonumla(bb); } catch (_) {}
  try { if (typeof aracHudKonumla === "function") aracHudKonumla(); } catch (_) {}
  try { if (typeof silahSecPanelAcikMi === "function" && silahSecPanelAcikMi()) silahSecPanelKonumla(); } catch (_) {}
}

// ---------- ayar işlemleri ----------
function dugmeKaydet() { try { persistSave(); } catch (_) {} }
function _dugmeDoldur(M) { // M (piksel merkezler) → ekranın şimdiki yönünün kümesi
  const d = dugmeKayit(), e = dugmeEkran(), K = {};
  for (const k of DUGME_OGELER) { const p = dugmeKenet(k, M[k].x, M[k].y); K[k] = { x: _dd01(p.x / e.W), y: _dd01(p.y / e.H) }; }
  if (dugmeDikeyMi()) d.dikey = K; else d.konum = K;
}
// Sürüklemeden önce: bu yönün kendi kümesi olsun (eski kayıtta dikey ve yatay ortaktı)
function dugmeYonHazirla() {
  const d = dugmeKayit();
  if (d.mod !== "ozel") { dugmeModSec("ozel"); return; }
  if (!d.dikey) d.dikey = JSON.parse(JSON.stringify(d.konum));
  if (!dugmeKonumlar().eylem) _dugmeDoldur(dugmeMerkezler());
}
function dugmeModSec(mod) {
  const d = dugmeKayit();
  if (!DUGME_MODLAR.includes(mod) || d.mod === mod) return;
  if (mod === "ozel") { // başlangıç: o anki yerleşim
    const M = dugmeMerkezler();
    d.konum = {}; d.dikey = {}; // öbür yön varsayılan yerleşimde kalır
    _dugmeDoldur(M);
  }
  d.mod = mod;
  dugmeKaydet();
  dugmeDuzenUygula();
}
function dugmeOlcekSec(o) {
  const d = dugmeKayit();
  d.olcek = Math.round(Math.max(DUGME_OLCEK_MIN, Math.min(DUGME_OLCEK_MAX, Number(o) || 1)) * 100) / 100;
  dugmeKaydet();
  dugmeDuzenUygula();
}
function dugmeSifirla() {
  save.dugmeDuzen = dugmeDuzenTemizle(null);
  dugmeKaydet();
  dugmeDuzenUygula();
}
function dugmeKonumYaz(k, x, y) { // x, y piksel (merkez); kayıtta kesir
  const e = dugmeEkran(), p = dugmeKenet(k, x, y);
  dugmeKonumlar()[k] = { x: _dd01(p.x / e.W), y: _dd01(p.y / e.H) };
}

// Bırakılan öğe başkasının üstündeyse en yakın boş yere itilir
function dugmeKutular(M, hariç) {
  const e = dugmeEkran(), R = {};
  for (const k of DUGME_OGELER) {
    if (k === hariç) continue;
    const kb = dugmeKutu(k, k === "eylem" ? M[k].x < e.W / 2 : false);
    R[k] = { l: M[k].x - kb.l, r: M[k].x + kb.r, t: M[k].y - kb.t, b: M[k].y + kb.b };
  }
  const pq = document.querySelector("#screen-game .pause-btn"); // DUG2: duraklat düğmesi hep basılabilir kalsın (bu ekrana oradan girilir)
  if (pq) { const q = dugmeOlc(() => pq.getBoundingClientRect()); if (q.width) R.durakla = { l: q.left, r: q.right, t: q.top, b: q.bottom }; }
  return R;
}
// Aynı anda görünmeyen öğeler üst üste gelebilir: birlik yalnız tek kişilik oyunda, sohbet yalnız çevrimiçi
function dugmeBirlikteDegil(a, b) { return (a === "birlik" && b === "sohbet") || (a === "sohbet" && b === "birlik"); }
function dugmeCakisir(k, x, y, R) {
  const e = dugmeEkran(), ic = dugmeInvCap() / 2;
  const kutu = (ad, cx, cy, kb) => ({ l: cx - kb.l, r: cx + kb.r, t: cy - kb.t, b: cy + kb.b, ad });
  const a = kutu(k, x, y, dugmeKutu(k, k === "eylem" ? x < e.W / 2 : false));
  for (const j of Object.keys(R)) {
    if (dugmeBirlikteDegil(k, j)) continue;
    // araç düğmeleri silah yayının, balonun ve totemlerin YERİNE geçer (araçtayken gizlenirler): onlarla çakışması sorun değil
    if ((k === "arac" && (j === "balon" || j === "totem")) || (j === "arac" && (k === "balon" || k === "totem"))) continue;
    const g = (k === "arac" || j === "arac") ? 2 : DUGME_ARALIK;
    let o = R[j], aa = a;
    if (k === "arac" && j === "eylem") { const cx = (o.l + o.r) / 2; o = { l: cx - ic, r: cx + ic, t: o.b - 2 * ic, b: o.b }; } // yalnız ana düğme
    if (j === "arac" && k === "eylem") aa = { l: x - ic, r: x + ic, t: y - ic, b: y + ic };
    if (aa.l < o.r + g && aa.r > o.l - g && aa.t < o.b + g && aa.b > o.t - g) return true;
  }
  return false;
}

function dugmeItele(k, x0, y0) {
  const M = dugmeMerkezler(), R = dugmeKutular(M, k), e = dugmeEkran();
  const sec = (x, y) => { const p = dugmeKenet(k, x, y); return dugmeCakisir(k, p.x, p.y, R) ? null : p; };
  let en = sec(x0, y0);
  if (en) return en;
  let bulunan = 0;
  for (let rho = 8; rho <= Math.hypot(e.W, e.H); rho += 8) {
    for (let a = 0; a < 360; a += 12) {
      const p = sec(x0 + Math.cos(a * Math.PI / 180) * rho, y0 + Math.sin(a * Math.PI / 180) * rho);
      if (!p) continue;
      const dist = Math.hypot(p.x - x0, p.y - y0);
      if (!en || dist < Math.hypot(en.x - x0, en.y - y0)) en = p;
    }
    if (en && !bulunan) bulunan = rho;
    if (bulunan && rho >= bulunan + 16) break;
  }
  return en;
}

// ---------- düzenleme ekranı ----------
let _ddAcik = false;
let _ddSurukle = null; // { k, id, dx, dy, onceki }
function dugmeDuzenAcikMi() { return _ddAcik; }

function dugmeDuzenAc() {
  const ek = document.getElementById("screen-dugme");
  if (!ek) return;
  _ddAcik = true;
  for (const id of ["screen-pause", "screen-sound"]) { const s = document.getElementById(id); if (s) s.style.visibility = "hidden"; }
  ek.classList.add("active");
  dugmeDuzenUygula();
  dugmePanelYaz();
  dugmeSahneCiz();
  const b = document.getElementById("dd-bitti");
  if (b) try { b.focus({ preventScroll: true }); } catch (_) {}
}
function dugmeDuzenKapat() {
  const ek = document.getElementById("screen-dugme");
  if (ek) ek.classList.remove("active", "dd-suruk");
  _ddAcik = false; _ddSurukle = null;
  for (const id of ["screen-pause", "screen-sound"]) { const s = document.getElementById(id); if (s) s.style.visibility = ""; }
  dugmeDuzenUygula();
}

function dugmePanelYaz() {
  const d = dugmeKayit();
  document.querySelectorAll("#screen-dugme .dd-cip").forEach((b) => {
    const sec = b.dataset.mod === d.mod;
    b.classList.toggle("secili", sec);
    b.setAttribute("aria-pressed", sec ? "true" : "false");
  });
  const sl = document.getElementById("dd-boy"), yz = document.getElementById("dd-boy-yuzde");
  if (sl) sl.value = String(Math.round(d.olcek * 100));
  if (yz) yz.textContent = Math.round(d.olcek * 100) + "%";
  const ek = document.getElementById("screen-dugme");
  if (ek) ek.classList.toggle("dd-ozelmod", d.mod === "ozel");
}

function dugmeParcalar(k, c) { // hayalet örneğin parçaları (piksel, merkez + boy)
  const e = dugmeEkran();
  if (k === "joy") return [{ x: c.x, y: c.y, s: dugmeTaban("joystick").w * dugmeOlcek(), ikon: DUGME_IKON.joy[0], tur: "joy" }];
  if (k === "eylem") {
    const iw = dugmeInvCap(), R = dugmeYayYaricap(iw), ayna = c.x < e.W / 2 && dugmeKayit().mod === "ozel" ? true : dugmeAyna();
    const bo = dugmeSlot() * dugmeOlcek();
    const P = [{ x: c.x, y: c.y, s: iw, ikon: DUGME_IKON.eylem[0], tur: "ana" }];
    DUGME_ACILAR.forEach((a, i) => {
      const r = a * Math.PI / 180;
      P.push({ x: c.x + Math.cos(r) * R * (ayna ? -1 : 1), y: c.y + Math.sin(r) * R, s: bo, ikon: DUGME_IKON.eylem[i + 1], tur: "yay" });
    });
    return P;
  }
  return dugmeSatirNoktalari(dugmeSatirBoylari(k), c.x, c.y).map((p, i) => ({ x: p.x, y: p.y, s: p.s, ikon: DUGME_IKON[k][i], tur: k }));
}

function dugmeSahneCiz() {
  const sahne = document.getElementById("dd-sahne");
  if (!sahne) return;
  const d = dugmeKayit(), e = dugmeEkran(), g = dugmeGuvenli(), M = dugmeMerkezler();
  sahne.innerHTML = "";
  sahne.classList.toggle("dd-izgara", d.mod === "ozel");
  const cerceve = document.createElement("div");
  cerceve.className = "dd-guvenli";
  cerceve.style.cssText = `left:${g.l + 4}px;top:${g.t + 4}px;right:${g.r + 4}px;bottom:${g.b + 4}px`;
  sahne.appendChild(cerceve);
  for (const k of DUGME_OGELER) {
    const parca = dugmeParcalar(k, M[k]);
    const kb = dugmeKutu(k, k === "eylem" ? M[k].x < e.W / 2 : false);
    const kutu = document.createElement("div");
    kutu.className = "dd-kutu dd-" + k;
    kutu.dataset.oge = k;
    kutu.style.left = Math.round(M[k].x - kb.l) + "px";
    kutu.style.top = Math.round(M[k].y - kb.t) + "px";
    kutu.style.width = Math.round(kb.l + kb.r) + "px";
    kutu.style.height = Math.round(kb.t + kb.b) + "px";
    parca.forEach((p) => {
      const el = document.createElement("span");
      el.className = "dd-parca dd-p-" + p.tur;
      el.textContent = p.ikon;
      el.style.width = el.style.height = Math.round(p.s) + "px";
      el.style.fontSize = Math.round(p.s * 0.46) + "px";
      el.style.left = Math.round(p.x - M[k].x + kb.l - p.s / 2) + "px";
      el.style.top = Math.round(p.y - M[k].y + kb.t - p.s / 2) + "px";
      kutu.appendChild(el);
    });
    sahne.appendChild(kutu);
  }
}

function _ddSurukleBasla(ev) {
  const kutu = ev.target.closest && ev.target.closest(".dd-kutu");
  if (!kutu || _ddSurukle) return;
  const k = kutu.dataset.oge, M = dugmeMerkezler();
  ev.preventDefault();
  _ddSurukle = { k, id: ev.pointerId, dx: M[k].x - ev.clientX, dy: M[k].y - ev.clientY, onceki: { x: M[k].x, y: M[k].y }, bx: ev.clientX, by: ev.clientY, basladi: false };
  try { kutu.setPointerCapture(ev.pointerId); } catch (_) {}
  kutu.classList.add("tutulu");
}
function _ddSurukleTasi(ev) {
  const s = _ddSurukle;
  if (!s || ev.pointerId !== s.id) return;
  ev.preventDefault();
  if (!s.basladi) { // DUG2: dokunup bırakmak bir şey değiştirmez; ilk gerçek hareket özel kipe geçirir
    if (Math.hypot(ev.clientX - s.bx, ev.clientY - s.by) < 6) return;
    s.basladi = true; document.getElementById("screen-dugme").classList.add("dd-suruk"); // panel saydamlaşır, altına da bırakılabilir
    dugmeYonHazirla();
    dugmePanelYaz();
  }
  dugmeKonumYaz(s.k, ev.clientX + s.dx, ev.clientY + s.dy);
  dugmeDuzenUygula();
  dugmeSahneCiz();
  const kutu = document.querySelector(`#dd-sahne .dd-kutu[data-oge="${s.k}"]`);
  if (kutu) kutu.classList.add("tutulu");
}
function _ddSurukleBitir(ev) {
  const s = _ddSurukle;
  if (!s || ev.pointerId !== s.id) return;
  _ddSurukle = null; document.getElementById("screen-dugme").classList.remove("dd-suruk");
  if (!s.basladi) { dugmeSahneCiz(); return; }
  const M = dugmeMerkezler(), p = dugmeItele(s.k, M[s.k].x, M[s.k].y) || s.onceki;
  dugmeKonumYaz(s.k, p.x, p.y);
  dugmeKaydet();
  dugmeDuzenUygula();
  dugmeSahneCiz();
}

function dugmeDuzenKur() {
  const ek = document.getElementById("screen-dugme");
  if (!ek || ek._ddKurulu) return;
  ek._ddKurulu = true;
  ek.querySelectorAll(".dd-cip").forEach((b) => b.addEventListener("click", () => { dugmeModSec(b.dataset.mod); dugmePanelYaz(); dugmeSahneCiz(); }));
  const sl = document.getElementById("dd-boy");
  if (sl) sl.addEventListener("input", () => { dugmeOlcekSec(Number(sl.value) / 100); dugmePanelYaz(); dugmeSahneCiz(); });
  const sf = document.getElementById("dd-sifirla");
  if (sf) sf.addEventListener("click", () => { dugmeSifirla(); dugmePanelYaz(); dugmeSahneCiz(); });
  const bt = document.getElementById("dd-bitti");
  if (bt) bt.addEventListener("click", dugmeDuzenKapat);
  const yer = document.getElementById("dd-yer");
  if (yer) yer.addEventListener("click", () => ek.classList.toggle("dd-alta"));
  const sahne = document.getElementById("dd-sahne");
  if (sahne) {
    sahne.addEventListener("pointerdown", _ddSurukleBasla);
    // DNT-A-10: sahne her harekette yeniden kurulduğundan yakalama düşer; parmak ayar panelindeyken de hareket ve bırakma alınsın
    window.addEventListener("pointermove", _ddSurukleTasi);
    window.addEventListener("pointerup", _ddSurukleBitir);
    window.addEventListener("pointercancel", _ddSurukleBitir);
  }
  window.addEventListener("keydown", (e) => { if (_ddAcik && e.key === "Escape") dugmeDuzenKapat(); });
}

if (typeof window !== "undefined") {
  const kur = () => { dugmeDuzenKur(); dugmeDuzenUygula(); };
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", kur); else kur();
  // ekran dönünce / tablet sınıfı değişince (game.js dinleyicilerinden SONRA) yeniden yerleştir
  const yeniden = () => setTimeout(() => { _ddSurukle = null; const ek = document.getElementById("screen-dugme"); if (ek) ek.classList.remove("dd-suruk"); dugmeDuzenUygula(); if (_ddAcik) dugmeSahneCiz(); }, 0);
  window.addEventListener("resize", yeniden);
  window.addEventListener("orientationchange", yeniden);
}
