/* ============================================================
   HAYALET AVCILARI — GÜNLÜK GÖREVLER VE TAKIM GÖREVLERİ (GOR1)
   Kullanıcı (19 Aralık 2026): "ortak görev mantıklı münferit ortaklı oyun görevleri ayrıca kurgulanmış".
   - Tek kişilik (münferit) günlük görevler: her gün 3 görev (tarihten belirlenimli seçilir). Bitince "Al" ile ödül; üçü de
     alınınca ek elmas. Görevler: hayalet yakala, boss yen, elit yen, bölüm geç, kart bul, takım görevi bitir.
   - Ortak (takım) görevler: çevrimiçi odada en az 2 avcıyla oynarken kendiliğinden başlar. Herkesin yakaladığı hayalet toplanır
     (oda kaydındaki av alanı; yeni ağ alanı yok): "Birlikte N hayalet yakalayın" (N = 50 × avcı sayısı). Bir de takım bossu:
     odada boss yenilince. Ödülü her avcı kendi cihazında alır.
   - İlerleme 1 sn'lik yoklamayla izlenir (game.totalCaught, game.level farkı); boss ve elit gorevOlum kancasıyla (killGhost,
     hayaletGitti), kart koleksiyon.js'ten. Kayıt: save.gorev. Rastgelelik tarihten (belirlenimli).
   Sınama: test/gor1.test.mjs
   ============================================================ */

const GOR_HAVUZ = [
  { id: "yakala", e: "👻", m: "{n} hayalet yakala", n: [40, 60, 80], odul: [300, 400, 500] },
  { id: "boss", e: "👑", m: "{n} boss yen", n: [1, 2, 3], odul: [400, 600, 800] },
  { id: "elit", e: "🛡️", m: "{n} elit hayalet yen", n: [3, 5, 8], odul: [400, 600, 800] },
  { id: "bolum", e: "🚩", m: "{n} bölüm geç", n: [3, 5, 8], odul: [300, 500, 700] },
  { id: "kart", e: "📒", m: "{n} kart bul", n: [1, 2, 3], odul: [300, 500, 700] },
  { id: "takim", e: "🤝", m: "{n} takım görevi bitir", n: [1, 1, 2], odul: [600, 600, 1000] },
];
const GOR = { GUNLUK: 3, HEPSI_ELMAS: 5, TAKIM_KISI: 50, TAKIM_ODUL: 1000, TAKIM_BOSS_ODUL: 500 };

function gorGun(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function gorHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// Günün görevleri: tarih tohumundan 3 farklı tür ve zorluk
function gorGunGorevleri(gun) {
  let h = gorHash("gorev:" + gun);
  const sec = () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9E3779B9) >>> 0; return h / 4294967296; };
  const turler = GOR_HAVUZ.map((x) => x.id);
  const liste = [];
  while (liste.length < GOR.GUNLUK) {
    const id = turler.splice(Math.floor(sec() * turler.length), 1)[0];
    const x = GOR_HAVUZ.find((y) => y.id === id), z = Math.floor(sec() * 3);
    liste.push({ id, n: x.n[z], odul: x.odul[z] });
  }
  return liste;
}

function gorKayit() {
  if (typeof save !== "object" || !save) return null;
  let g = save.gorev;
  if (!g || typeof g !== "object" || Array.isArray(g)) g = save.gorev = {};
  const gun = gorGun();
  if (g.gun !== gun) { g.gun = gun; g.i = {}; g.al = {}; g.b = false; } // yeni gün: görevler yenilenir
  if (!g.i || typeof g.i !== "object") g.i = {};
  if (!g.al || typeof g.al !== "object") g.al = {};
  for (const k of Object.keys(g.i)) { const n = Math.floor(Number(g.i[k])); if (!GOR_HAVUZ.some((x) => x.id === k) || !(n > 0)) delete g.i[k]; else g.i[k] = Math.min(n, 99999); }
  g.b = !!g.b;
  g.tk = Math.max(0, Math.floor(Number(g.tk) || 0)); // toplam bitirilen takım görevi (bilgi)
  return g;
}

function gorevOlay(tur, adet = 1) {
  const g = gorKayit();
  if (!g || !(adet > 0)) return;
  const once = gorGunGorevleri(g.gun).map((x) => (g.i[x.id] || 0) >= x.n);
  g.i[tur] = (g.i[tur] || 0) + adet;
  gorGunGorevleri(g.gun).forEach((x, k) => {
    if (x.id === tur && !once[k] && g.i[tur] >= x.n && typeof showToast === "function") showToast(t("🎯 Görev tamam: {g}! Ödülünü Görevler'den al.", { g: gorMetin(x) }));
  });
  if (typeof persistSave === "function") persistSave();
  gorRozetGuncelle();
}

function gorMetin(x) {
  const h = GOR_HAVUZ.find((y) => y.id === x.id);
  return h ? h.e + " " + t(h.m, { n: x.n }) : "";
}

function gorevAl(k) {
  const g = gorKayit();
  const x = gorGunGorevleri(g.gun)[k];
  if (!x || g.al[k] || (g.i[x.id] || 0) < x.n) return false;
  g.al[k] = true;
  save.para = (save.para || 0) + x.odul;
  let ek = "";
  if (!g.b && gorGunGorevleri(g.gun).every((_, j) => g.al[j])) { g.b = true; save.elmas = (save.elmas || 0) + GOR.HEPSI_ELMAS; ek = ` +${GOR.HEPSI_ELMAS} 💎`; }
  if (typeof persistSave === "function") persistSave();
  if (typeof kolSes === "function") kolSes(ek ? "seri" : "kart");
  if (typeof showToast === "function") showToast(`🎁 +${x.odul} 💰${ek}`);
  if (typeof akiSayacYaz === "function") { // menüdeki altın ve elmas sayacı
    const mp = document.getElementById("menu-para"), me = document.getElementById("menu-elmas");
    if (mp) akiSayacYaz(mp, save.para);
    if (me) akiSayacYaz(me, save.elmas);
  }
  gorPanelCiz();
  gorRozetGuncelle();
  return true;
}

// Hayalet ölümü kancası (killGhost: bana = son vuruş benim; istemcide hayaletGitti)
function gorevOlum(g, bana) {
  if (!g) return;
  if (g.isBoss) {
    gorevOlay("boss");
    if (gorTakimAcik()) gorTakimBoss();
  } else if (bana && g.elit) gorevOlay("elit");
}

// ---- Takım (ortak) görevleri: çevrimiçi oyunda ----
const gorTakim = { anahtar: "", taban: {}, av: {}, hedef: 0, bitti: false, bossBitti: false, yari: false };
function gorTakimAcik() {
  return typeof online === "object" && online && online.roomId && online.mode && typeof game === "object" && game && game.running;
}
function gorevUzakAv(uid, av) {
  if (!uid || !Number.isFinite(av)) return;
  const tb = gorTakim.taban;
  if (!(uid in tb)) tb[uid] = av; // ilk görülen değer taban (oyun başındaki eski sayı sayılmaz)
  else if (av < (gorTakim.av[uid] ?? 0)) tb[uid] = 0; // sayı düştüyse yeni oyun: taban 0
  gorTakim.av[uid] = av;
}
function gorTakimToplam() {
  let n = Math.max(0, (game.totalCaught || 0) - (gorTakim.benTaban || 0));
  for (const [u, av] of Object.entries(gorTakim.av)) n += Math.max(0, av - (gorTakim.taban[u] || 0));
  return n;
}
function gorTakimKisi() { return 1 + Object.keys(gorTakim.av).length; }
function gorTakimBitir(odul, metin) {
  save.para = (save.para || 0) + odul;
  const g = gorKayit(); g.tk++;
  if (typeof persistSave === "function") persistSave();
  if (typeof kolSes === "function") kolSes("seri");
  if (typeof showToast === "function") showToast(metin + ` +${odul} 💰`);
  gorevOlay("takim");
}
function gorTakimBoss() {
  if (gorTakim.bossBitti || gorTakimKisi() < 2) return;
  gorTakim.bossBitti = true;
  gorTakimBitir(GOR.TAKIM_BOSS_ODUL, t("🤝👑 Takım görevi: Bossu birlikte yendiniz!"));
}

// ---- 1 sn'lik yoklama: tek kişilik ilerleme ve takım görevi ----
const _gr = { kosu: false, tc: 0, lv: 0 };
function gorYokla() {
  if (typeof game !== "object" || !game) return;
  if (game.running && (!_gr.kosu || (game.totalCaught || 0) < _gr.tc)) { // yeni oyun başladı (sayı sıfırlandıysa da)
    _gr.kosu = true; _gr.tc = game.totalCaught || 0; _gr.lv = game.level || 0;
    Object.assign(gorTakim, { anahtar: "", taban: {}, av: {}, hedef: 0, bitti: false, bossBitti: false, yari: false, benTaban: game.totalCaught || 0 });
  } else if (!game.running && _gr.kosu) _gr.kosu = false;
  if (!game.running) return;
  const tc = game.totalCaught || 0, lv = game.level || 0;
  if (tc > _gr.tc) gorevOlay("yakala", tc - _gr.tc);
  if (lv > _gr.lv && _gr.lv > 0) gorevOlay("bolum", lv - _gr.lv);
  _gr.tc = Math.max(_gr.tc, tc); _gr.lv = Math.max(_gr.lv, lv);
  if (!gorTakimAcik()) return;
  const kisi = gorTakimKisi();
  if (kisi < 2 || gorTakim.bitti) return;
  if (!gorTakim.hedef) {
    gorTakim.hedef = GOR.TAKIM_KISI * kisi;
    if (typeof showToast === "function") showToast(t("🤝 Takım görevi: birlikte {n} hayalet yakalayın!", { n: gorTakim.hedef }));
  }
  const n = gorTakimToplam();
  if (!gorTakim.yari && n >= gorTakim.hedef / 2 && n < gorTakim.hedef) {
    gorTakim.yari = true;
    if (typeof showToast === "function") showToast(t("🤝 Takım görevi yarılandı: {n}/{h}", { n, h: gorTakim.hedef }));
  }
  if (n >= gorTakim.hedef) { gorTakim.bitti = true; gorTakimBitir(GOR.TAKIM_ODUL, t("🤝 Takım görevi tamam: {h} hayalet!", { h: gorTakim.hedef })); }
}
setInterval(gorYokla, 1000);

// ---- Görevler paneli ----
function gorevlerAc() {
  let el = document.getElementById("gorev-panel");
  if (!el) {
    el = document.createElement("div");
    el.id = "gorev-panel"; el.className = "kol-album gorev-panel";
    el.addEventListener("click", (e) => { if (e.target === el) gorevlerKapat(); });
    document.body.appendChild(el);
  }
  el.classList.add("acik");
  gorPanelCiz();
}
function gorevlerKapat() { const el = document.getElementById("gorev-panel"); if (el) el.classList.remove("acik"); }
function gorPanelCiz() {
  const el = document.getElementById("gorev-panel");
  if (!el || !el.classList.contains("acik")) return;
  const g = gorKayit();
  const liste = gorGunGorevleri(g.gun);
  let h = `<div class="kol-album-kutu"><div class="kol-album-ust"><h2>🎯 ${escapeHtml(t("Görevler"))}</h2>` +
    `<button class="kol-kapat" onclick="gorevlerKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<h3 class="gorev-baslik">☀️ ${escapeHtml(t("Günün görevleri"))}</h3>`;
  liste.forEach((x, k) => {
    const n = Math.min(g.i[x.id] || 0, x.n), bitti = n >= x.n, alindi = !!g.al[k];
    h += `<div class="gorev-satir${bitti ? " bitti" : ""}${alindi ? " alindi" : ""}"><div class="gorev-yazi"><b>${escapeHtml(gorMetin(x))}</b>` +
      `<div class="kol-cubuk"><i style="width:${Math.round((n / x.n) * 100)}%"></i></div><small>${n}/${x.n} · 🎁 ${x.odul} 💰</small></div>` +
      (alindi ? `<span class="gorev-tik">✅</span>` : bitti ? `<button class="btn gorev-al" onclick="gorevAl(${k})">${escapeHtml(t("Al"))} 🎁</button>` : "") + `</div>`;
  });
  h += `<p class="kol-album-ipucu">${escapeHtml(t("Üç görevin ödülünü de alırsan:"))} +${GOR.HEPSI_ELMAS} 💎${g.b ? " ✅" : ""}. ${escapeHtml(t("Görevler her gün yenilenir."))}</p>` +
    `<h3 class="gorev-baslik">🤝 ${escapeHtml(t("Takım görevleri"))}</h3>` +
    `<div class="gorev-satir"><div class="gorev-yazi"><b>👻 ${escapeHtml(t("Birlikte hayalet yakalayın"))}</b><small>${escapeHtml(t("Çevrimiçi odada en az 2 avcıyla: avcı başına 50 hayalet."))} 🎁 ${GOR.TAKIM_ODUL} 💰</small></div></div>` +
    `<div class="gorev-satir"><div class="gorev-yazi"><b>👑 ${escapeHtml(t("Bossu birlikte yenin"))}</b><small>${escapeHtml(t("Çevrimiçi odada boss yenilince herkese ödül."))} 🎁 ${GOR.TAKIM_BOSS_ODUL} 💰</small></div></div>` +
    `<p class="kol-album-alt">${escapeHtml(t("Bitirdiğin takım görevi:"))} ${g.tk}</p></div>`;
  el.innerHTML = h;
}

function gorRozetGuncelle() {
  const r = document.getElementById("menu-gorev-rozet");
  if (!r) return;
  const g = gorKayit();
  if (!g) return;
  const n = gorGunGorevleri(g.gun).filter((x, k) => !g.al[k] && (g.i[x.id] || 0) >= x.n).length;
  r.textContent = String(n);
  r.style.display = n > 0 ? "" : "none";
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") gorevlerKapat(); });
setTimeout(gorRozetGuncelle, 600);
