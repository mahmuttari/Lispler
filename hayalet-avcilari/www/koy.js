/* Hayalet Avcıları — 🏡 Köy kurma (KOY1, 21 Aralık 2026)
 *
 * Kullanıcının onayladığı tasarım (21 Ara): menüde "🏡 Köyüm" ekranı. Hayaletlerden kurtarılan çayıra parayla 8 yapı
 * kurulur (ev, fırın, kuyu, değirmen, demirci, bahçe, çeşme, gözetleme kulesi); her biri 3 seviyeye çıkar ve her
 * seviyede görünüşü değişir. Yapılar oyuna yardım eder; günde bir "Topla" ile birikmiş ödül alınır. Köy hareketlidir:
 * köylüler dolaşır, yapılar nefes alır, bacalardan duman çıkar, yeni yapıya köylüler sevinir.
 *
 * Görseller ChatGPT'nin (gorsel/CHATGPT-ISTEMI-KOY.md → araclar/koy_kes.py): k01..k24 = yapı i (0..7) seviye l (1..3)
 * → i*3+l; k25..k30 köylüler (kız dur/yürü, dede dur/yürü, çocuk sevinç/yürü); koy-cayir.webp çayır. Sesler ElevenLabs.
 *
 * Kayıt: save.koy = { y: { ev: 0..3, ... }, son: "YYYY-MM-DD" (son Topla günü) }.
 * Güçler: demirci hasar, çeşme hız, kule menzil (computeStats sarmalı); değirmen bölüm parası, fırın can
 * (nextLevelAdim sarmalı); ev/kuyu/bahçe günlük Topla ödülü.
 */
"use strict";

const KOY_YAPILAR = [
  { k: "ev", ad: "Ev", simge: "🏠", fiyat: [1500, 5000, 14000], etki: "Her gün para biriktirir: {d} 💰", d: [300, 800, 2000] },
  { k: "firin", ad: "Fırın", simge: "🍞", fiyat: [2000, 6000, 16000], etki: "Taze ekmek: her {d}. bölümde 1 ❤️ dolar", d: [3, 2, 1] },
  { k: "kuyu", ad: "Kuyu", simge: "🪣", fiyat: [2500, 7000, 18000], etki: "Her gün elmas biriktirir: {d} 💎", d: [5, 12, 25] },
  { k: "degirmen", ad: "Değirmen", simge: "🌾", fiyat: [3000, 8000, 20000], etki: "Her bölüm sonu +{d} 💰", d: [40, 90, 160] },
  { k: "demirci", ad: "Demirci", simge: "⚒️", fiyat: [3500, 9000, 22000], etki: "Hasarın +%{d}", d: [5, 10, 15] },
  { k: "bahce", ad: "Bahçe", simge: "🥕", fiyat: [2000, 6000, 15000], etki: "Her gün canavarına {d} bedava meyve (canavar yoksa para)", d: [1, 2, 3] },
  { k: "cesme", ad: "Çeşme", simge: "⛲", fiyat: [3000, 8000, 20000], etki: "Koşma hızın +%{d}", d: [4, 8, 12] },
  { k: "kule", ad: "Gözetleme Kulesi", simge: "🗼", fiyat: [4000, 10000, 24000], etki: "Hayaletleri daha uzaktan görüp vurursun: menzil +%{d}", d: [6, 12, 18] },
];
// KOY2 (kullanıcı, 21 Ara: "Köy yerleşimini biraz daha kaotik yapalım. Aralarında yollar olsun."): ChatGPT'nin yollu çayırı
// (KY07, 3:2) üzerinde yapılar yolların arasındaki çimen adacıklarına düzensiz, farklı boylarda oturur.
const KOY_YER = [ // [x %, yapının alt kenarı y %, boy çarpanı]
  [15, 45, 1.05], [45, 37, 1.1], [30, 22, 0.8], [81, 29, 1.05], [18, 73, 1], [55, 75, 0.95], [86, 61, 0.85], [73, 93, 1],
];
const KOY_KOYLU = [{ dur: 25, yuru: 26 }, { dur: 27, yuru: 28 }, { dur: 29, yuru: 30 }];
// KOY2 (kullanıcı, 21 Ara: "Köyde gezinen hayvanlar olsun. Koyunlar, keçiler, inekler."): k31..k36 = koyun, keçi, inek (duruş/adım)
const KOY_HAYVAN = [
  { dur: 31, yuru: 32, boy: 8, hiz: 3.2, ad: "koyun" }, { dur: 31, yuru: 32, boy: 7, hiz: 3.6, ad: "koyun" },
  { dur: 33, yuru: 34, boy: 8, hiz: 4.2, ad: "keci" }, { dur: 35, yuru: 36, boy: 11.5, hiz: 2.6, ad: "inek" },
];
const KOY_RESIM_SON = 36;

const koy = { resim: {}, ses: {}, secili: 0, koyluZaman: null };

function koyYol(no) { return no === 0 ? "gorsel/koy/koy-cayir.webp" : "gorsel/koy/k" + String(no).padStart(2, "0") + ".webp"; }
setTimeout(() => { for (let i = 0; i <= KOY_RESIM_SON; i++) { const im = new Image(); im.decoding = "async"; im.src = koyYol(i); koy.resim[i] = im; } }, 0);

function koyKayit() {
  if (typeof save !== "object" || !save) return { y: {}, son: "" };
  const k = save.koy && typeof save.koy === "object" ? save.koy : (save.koy = {});
  if (!k.y || typeof k.y !== "object") k.y = {};
  for (const y of KOY_YAPILAR) { const v = k.y[y.k] | 0; k.y[y.k] = Math.max(0, Math.min(3, v)); }
  if (typeof k.son !== "string") k.son = "";
  return k;
}
function koySeviye(ad) { return koyKayit().y[ad] | 0; }
function koyDeger(ad) { const s = koySeviye(ad); return s ? KOY_YAPILAR.find((y) => y.k === ad).d[s - 1] : 0; }
function koyBugun() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

// ---- Güçler ----
const _koyEskiComputeStats = computeStats;
computeStats = function (charKey) {
  const s = _koyEskiComputeStats(charKey);
  if (!s) return s;
  return Object.assign({}, s, {
    damage: s.damage * (1 + koyDeger("demirci") / 100),
    speed: s.speed * (1 + koyDeger("cesme") / 100),
    range: s.range * (1 + koyDeger("kule") / 100),
  });
};

const _koyEskiNextLevelAdim = nextLevelAdim;
nextLevelAdim = function* () {
  koyBolumGecti();
  yield* _koyEskiNextLevelAdim.apply(this, arguments);
};
function koyBolumGecti() {
  if (typeof game !== "object" || !game || game.dunyaTuru) return;
  const p = game.player;
  const para = koyDeger("degirmen");
  if (para && Number.isFinite(game.runPara)) {
    game.runPara += para;
    if (p && typeof showFloat === "function") try { showFloat("🌾 +" + para + " 💰", p.x, p.y - 40, "#ffd84a"); } catch (_) {}
  }
  const her = koyDeger("firin");
  if (her && p && !p.dead && p.hp < p.maxHp && ((game.level | 0) % her === 0)) {
    p.hp++;
    if (typeof showFloat === "function") try { showFloat("🍞 +1 ❤️", p.x, p.y - 62, "#ff8a8a"); } catch (_) {}
  }
}

// ---- Günlük Topla ----
// KOY3 (29 Ara, kullanıcı: "Köyde biriken malzemeleri belirten bir işaret olsun."): bugün toplanmayı bekleyen ürünler, yapı yapı
const KOY_URUN_SIMGE = { para: "💰", elmas: "💎", meyve: "🍓" };
function koyUrunler() {
  const l = [];
  if (koyKayit().son === koyBugun()) return l;
  const ev = koyDeger("ev"), kuyu = koyDeger("kuyu"), b = koyDeger("bahce");
  if (ev) l.push({ k: "ev", tur: "para", n: ev });
  if (kuyu) l.push({ k: "kuyu", tur: "elmas", n: kuyu });
  if (b) {
    const cnvK = typeof cnvKayit === "function" ? cnvKayit() : null;
    l.push(cnvK && cnvK.cikti ? { k: "bahce", tur: "meyve", n: b } : { k: "bahce", tur: "para", n: b * 250 });
  }
  return l;
}
function koyBirikim() {
  const l = koyUrunler();
  if (!l.length) return null;
  const o = { para: 0, elmas: 0, meyve: 0 };
  for (const u of l) o[u.tur] += u.n;
  return o;
}
function koyTopla() {
  const o = koyBirikim(), urunler = koyUrunler();
  if (!o) return false;
  const k = koyKayit();
  k.son = koyBugun();
  save.para = (save.para || 0) + o.para;
  save.elmas = (save.elmas || 0) + o.elmas;
  if (o.meyve && typeof cnvKayit === "function") cnvKayit().yem.r += o.meyve;
  if (typeof persistSave === "function") persistSave();
  koySes("koyTopla");
  const el = document.getElementById("koy-ekran");
  const btn = el && el.querySelector(".koy-topla");
  if (btn) {
    urunler.forEach((u, i) => { // KOY3: her ürün kendi yapısının üstünden uçar
      const r = (el.querySelector(`.koy-urun[data-k="${u.k}"]`) || btn).getBoundingClientRect();
      const s = document.createElement("div");
      s.className = "koy-ucan"; s.textContent = "+" + u.n.toLocaleString("tr-TR") + " " + KOY_URUN_SIMGE[u.tur];
      s.style.left = (r.left + r.width / 2) + "px"; s.style.top = (r.top - 10) + "px"; s.style.animationDelay = (i * 0.18) + "s";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 2200);
    });
  }
  if (typeof refreshMenu === "function") try { refreshMenu(); } catch (_) {}
  koyEkranYaz();
  return true;
}

// ---- Kur / yükselt ----
function koyKur(i) {
  const y = KOY_YAPILAR[i];
  if (!y) return false;
  const k = koyKayit(), s = k.y[y.k];
  if (s >= 3) return false;
  const f = y.fiyat[s];
  if ((save.para || 0) < f) {
    if (typeof showToast === "function") showToast("💰 " + t("Paran yetmiyor"));
    return false;
  }
  save.para -= f;
  k.y[y.k] = s + 1;
  if (typeof persistSave === "function") persistSave();
  koySes(s ? "koySeviye" : "koyKur");
  setTimeout(() => koySes("koyYasasin"), 650);
  koy.secili = i;
  koy.yeni = { i, an: performance.now() };
  koyEkranYaz();
  if (typeof konfetiPatlat === "function") try { konfetiPatlat(); } catch (_) {}
  if (typeof refreshMenu === "function") try { refreshMenu(); } catch (_) {}
  return true;
}

function koySes(ad) {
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
  const tm = koy.ses[ad];
  if (tm && tm !== "yok" && tm !== "yukleniyor") return cal(tm);
  if (tm) return;
  koy.ses[ad] = "yukleniyor";
  fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ctx.decodeAudioData(b)).then((buf) => { koy.ses[ad] = buf; cal(buf); })
    .catch(() => { koy.ses[ad] = "yok"; });
}

// ---- 🏡 Köyüm ekranı ----
function koyEkranAc() {
  let el = document.getElementById("koy-ekran");
  if (!el) {
    el = document.createElement("div");
    el.id = "koy-ekran"; el.className = "kol-album koy-ekran";
    el.addEventListener("click", (e) => { if (e.target === el) koyEkranKapat(); });
    document.body.appendChild(el);
  }
  koy.yeni = null;
  koyEkranYaz();
  el.classList.add("acik");
}
function koyEkranKapat() {
  const el = document.getElementById("koy-ekran");
  if (el) el.classList.remove("acik");
}
function koySec(i) { koy.secili = i; koyEkranYaz(); }

function koyEkranYaz() {
  const el = document.getElementById("koy-ekran");
  if (!el) return;
  const k = koyKayit();
  const kurulu = KOY_YAPILAR.filter((y) => k.y[y.k]).length;
  let h = `<div class="kol-album-kutu koy-kutu"><div class="kol-album-ust"><h2>🏡 ${escapeHtml(t("Köyüm"))}</h2>` +
    `<button class="kol-kapat" onclick="koyEkranKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<div class="koy-sahne" style="background-image:url('${koyYol(0)}')">`;
  // Köylüler: yapı sayısı kadar (en az 1, en çok 3) dolaşır
  const koyluSay = Math.max(1, Math.min(3, Math.ceil(kurulu / 2)));
  const gezenler = KOY_HAYVAN.map((a) => Object.assign({ hayvan: 1 }, a)).concat(KOY_KOYLU.slice(0, koyluSay));
  for (let j = 0; j < gezenler.length; j++) {
    const kl = gezenler[j];
    h += `<div class="koy-koylu${kl.hayvan ? " koy-hayvan koy-" + kl.ad : ""}" data-j="${j}"${kl.boy ? ` style="width:${kl.boy}%"` : ""}><div class="koy-koylu-govde"><div class="koy-koylu-resim kare-dur" style="background-image:url('${koyYol(kl.dur)}')"></div>` +
      `<div class="koy-koylu-resim kare-yuru" style="background-image:url('${koyYol(kl.yuru)}')"></div></div></div>`;
  }
  KOY_YAPILAR.forEach((y, i) => {
    const s = k.y[y.k], [x, yy, boy] = KOY_YER[i];
    const yeni = koy.yeni && koy.yeni.i === i;
    h += `<button type="button" class="koy-arsa${s ? " dolu" : ""}${koy.secili === i ? " secili" : ""}${yeni ? " yeni" : ""}" style="left:${x}%;top:${yy}%;width:${20 * boy}%;z-index:${2 + yy}" onclick="koySec(${i})" aria-label="${escapeHtml(t(y.ad))}">`;
    if (s) {
      h += `<span class="koy-yapi s${s} y-${y.k}" style="background-image:url('${koyYol(i * 3 + s)}');animation-delay:${-i * 0.37}s"></span>`;
      if (y.k === "ev" || y.k === "firin" || y.k === "demirci") h += `<span class="koy-duman"><i></i><i></i><i></i></span>`;
      if (yeni) h += `<span class="koy-sevinc" style="background-image:url('${koyYol(29)}')"></span><span class="koy-sevinc iki" style="background-image:url('${koyYol(25)}')"></span>`;
    } else {
      h += `<span class="koy-bos">＋<small>${y.simge}</small></span>`;
    }
    h += `</button>`;
  });
  // KOY3: ürünü biriken yapının üstünde malzemenin simgesi zıplar; dokununca toplanır, toplanınca kaybolur
  koyUrunler().forEach((u, i) => {
    const yi = KOY_YAPILAR.findIndex((y) => y.k === u.k), [x, yy, boy] = KOY_YER[yi];
    const ust = yy - 30 * boy + 3; // yapının tepesi; kuyununki sahnenin dışında kalır, balonu ayağının önüne konur (kuyu ve evin balonu örtülmez)
    h += `<button type="button" class="koy-urun" data-k="${u.k}" style="left:${x}%;top:${ust < 10 ? yy + 5 : ust}%;animation-delay:${-i * 0.45}s" onclick="koyTopla()" ` +
      `aria-label="${escapeHtml(t("Topla"))}: ${u.n} ${KOY_URUN_SIMGE[u.tur]}"><i>${KOY_URUN_SIMGE[u.tur]}</i>${u.n.toLocaleString("tr-TR")}</button>`;
  });
  h += `</div>`;
  // Seçili yapının paneli
  const y = KOY_YAPILAR[koy.secili] || KOY_YAPILAR[0], s = k.y[y.k];
  h += `<div class="koy-panel"><div class="koy-panel-resim" style="background-image:url('${koyYol(koy.secili * 3 + Math.max(1, s))}')${s ? "" : ";filter:grayscale(1) opacity(.55)"}"></div><div class="koy-panel-yazi">` +
    `<p class="koy-panel-ad">${y.simge} ${escapeHtml(t(y.ad))} <span class="koy-seviye">${s ? "⭐".repeat(s) : escapeHtml(t("Kurulmadı"))}</span></p>` +
    `<p class="koy-panel-etki">${escapeHtml(t(y.etki, { d: y.d[Math.max(0, s - 1)] }))}</p>`;
  if (s < 3) {
    const f = y.fiyat[s], yeter = (save.para || 0) >= f;
    const sonraki = s ? " → " + escapeHtml(t(y.etki, { d: y.d[s] })) : "";
    h += `<button class="btn koy-kur${yeter ? "" : " yetmez"}" type="button" onclick="koyKur(${koy.secili})">${s ? "⬆️ " + escapeHtml(t("Yükselt")) : "🔨 " + escapeHtml(t("Kur"))} · ${f.toLocaleString("tr-TR")} 💰</button>`;
    if (sonraki) h += `<p class="koy-sonraki">${sonraki}</p>`;
  } else h += `<p class="koy-tam">🏆 ${escapeHtml(t("En yüksek seviye!"))}</p>`;
  h += `</div></div>`;
  const b = koyBirikim();
  if (b) {
    const p = [];
    if (b.para) p.push(b.para.toLocaleString("tr-TR") + " 💰");
    if (b.elmas) p.push(b.elmas + " 💎");
    if (b.meyve) p.push(b.meyve + " 🍓");
    h += `<button class="btn btn-big koy-topla" type="button" onclick="koyTopla()">🎁 ${escapeHtml(t("Topla"))}: ${p.join(" + ")}</button>`;
  } else if (kurulu) h += `<p class="kol-album-ipucu">${escapeHtml(t("Bugünkü ürünü topladın. Yarın yine gel!"))}</p>`;
  else h += `<p class="kol-album-ipucu">${escapeHtml(t("Boş bir arsaya dokun ve ilk yapını kur!"))}</p>`;
  h += `<p class="cnv-para">💰 ${(save.para || 0).toLocaleString("tr-TR")} · 💎 ${(save.elmas || 0).toLocaleString("tr-TR")}</p></div>`;
  el.innerHTML = h;
  koy.yeni = null;
  koyKoyluBasla();
}

// ---- Köylüler yürür (kullanıcı, 21 Ara: "Karakterler yürümüyor ... yürüsünler, resim kod karışık çalışsın") ----
// Resim: yürürken iki ChatGPT karesi (duruş ↔ adım) sırayla değişir; dururken duruş karesi sallanıp el sallar.
// Kod: köylü çayırda bir yapının önüne ya da yola yürür, gövdesi adımla zıplar ve öne eğilir, yönüne döner, varınca durup bekler.
// Köylüler yollarda yürür; hayvanlar boş çimenlerde otlar
const KOY_DURAK = [[6, 93], [19, 76], [33, 58], [49, 52], [63, 44], [77, 36], [95, 31], [26, 22], [36, 6], [8, 58], [69, 13], [69, 60], [74, 70], [47, 74], [41, 96], [88, 64]];
const KOY_OTLAK = [[30, 84], [40, 90], [10, 64], [62, 64], [86, 47], [38, 22], [90, 18], [60, 27], [22, 92], [56, 88]];
function koyDuraklari(k) { return k.hayvan ? KOY_OTLAK : KOY_DURAK; }
koy.koylular = [];
function koyKoyluBasla() {
  const el = document.getElementById("koy-ekran");
  if (!el) return;
  el.querySelectorAll(".koy-koylu").forEach((d, j) => {
    let k = koy.koylular[j];
    if (!k) {
      const a = j < KOY_HAYVAN.length ? KOY_HAYVAN[j] : null;
      const liste = a ? KOY_OTLAK : KOY_DURAK, [x, y] = liste[(j * 5 + 2) % liste.length];
      k = koy.koylular[j] = { x, y, hx: x, hy: y, bekle: 300 + j * 700, faz: j * 1.7, yon: j % 2 ? -1 : 1, hiz: a ? a.hiz : 7.5 + j * 1.6, hayvan: !!a };
    }
    k.el = d;
    koyKoyluYerlestir(k, performance.now());
  });
  if (!koy.koyluDongu) {
    let once = performance.now();
    const adim = (an) => {
      const ekran = document.getElementById("koy-ekran");
      if (!ekran || !ekran.classList.contains("acik")) { koy.koyluDongu = 0; return; }
      const dt = Math.min(0.05, Math.max(0, (an - once) / 1000)); once = an;
      for (const k of koy.koylular) if (k && k.el && k.el.isConnected) koyKoyluKare(k, dt, an);
      koy.koyluDongu = requestAnimationFrame(adim);
    };
    koy.koyluDongu = requestAnimationFrame(adim);
  }
}
// Adımın yerden yüksekliği (0..1): her adımın başında ve sonunda ayak bir süre yerde (0); ortalaması KOY_ADIM_ORT
function koyAdimYuk(faz) { return Math.max(0, Math.abs(Math.sin(faz)) - 0.25) / 0.75; }
const KOY_ADIM_ORT = 0.542;
function koyKoyluKare(k, dt, an) {
  if (k.bekle > 0) {
    k.bekle -= dt * 1000;
    if (k.bekle <= 0) { // yeni hedef: uzakça başka bir durak
      const liste = koyDuraklari(k); let n; do { n = liste[Math.floor(Math.random() * liste.length)]; } while (Math.hypot(n[0] - k.x, n[1] - k.y) < 15);
      k.hx = n[0]; k.hy = n[1];
    }
    k.yuruyor = false;
  } else {
    const dx = k.hx - k.x, dy = (k.hy - k.y) * 2, u = Math.hypot(dx, dy); // sahne yatayda iki kat geniş: dikey adım ölçeklenir
    if (u < 0.6) { k.bekle = k.hayvan ? 2500 + Math.random() * 4500 : 1200 + Math.random() * 2200; k.yuruyor = false; } // hayvan varınca otlar
    else {
      // YUR1: köylü adım adım yürür: ayağı yerdeyken durur, yolu zıplarken alır (kaymaz)
      k.faz += dt * (k.hayvan ? 7 : 9);
      const ad = Math.min(u, k.hiz * dt * koyAdimYuk(k.faz) / KOY_ADIM_ORT);
      k.x += dx / u * ad; k.y += dy / u * ad / 2;
      if (Math.abs(dx) > 0.2) k.yon = dx > 0 ? 1 : -1;
      k.yuruyor = true;
    }
  }
  koyKoyluYerlestir(k, an);
}
function koyKoyluYerlestir(k, an) {
  const d = k.el;
  if (!d) return;
  d.style.left = k.x + "%"; d.style.top = k.y + "%";
  d.style.zIndex = String(2 + Math.round(k.y));
  const govde = d.firstElementChild;
  if (!govde) return;
  if (k.yuruyor) {
    govde.classList.toggle("adim", Math.floor(k.faz / Math.PI) % 2 === 1); // her adımda resim karesi değişir
    const zip = koyAdimYuk(k.faz) * (k.hayvan ? 4 : 9);
    govde.style.transform = `scaleX(${k.yon}) translateY(${-zip}%) rotate(${(k.hayvan ? 1 : 4) + Math.sin(k.faz) * (k.hayvan ? 1.5 : 3)}deg)`;
  } else if (k.hayvan) {
    // Otlama: başını eğip kaldırır (öne doğru eğilme), karnı nefesle şişer, arada kuyruk sallar gibi kıpırdar
    govde.classList.remove("adim");
    const t = an / 1000 + k.faz, egil = Math.max(0, Math.sin(t * 0.9));
    govde.style.transform = `scaleX(${k.yon}) rotate(${egil * 7 + Math.sin(t * 9) * egil * 1.2}deg) scale(${1 + Math.sin(t * 2.4) * 0.025}, ${1 - Math.sin(t * 2.4) * 0.02})`;
  } else {
    govde.classList.remove("adim");
    const t = an / 1000 + k.faz;
    govde.style.transform = `scaleX(${k.yon}) translateY(${-Math.abs(Math.sin(t * 3)) * 3}%) rotate(${Math.sin(t * 2.2) * 5}deg) scale(${1 + Math.sin(t * 3) * 0.02}, ${1 - Math.sin(t * 3) * 0.02})`;
  }
}

// Menü düğmesinde günlük ürün hazırsa işaret: KOY3'ten beri bekleyen malzemelerin simgeleri (eski parlama kasaba menüsünde görünmüyordu)
function koyMenuIsaret() {
  const d = document.getElementById("menu-koy"), r = document.getElementById("menu-koy-isaret");
  if (!d) return;
  const yazi = [...new Set(koyUrunler().map((u) => KOY_URUN_SIMGE[u.tur]))].join("");
  d.classList.toggle("koy-hazir", !!yazi);
  if (!r) return;
  if (r.textContent !== yazi) r.textContent = yazi;
  r.style.display = yazi ? "" : "none";
}
const _koyEskiRefreshMenu = refreshMenu;
refreshMenu = function () {
  const s = _koyEskiRefreshMenu.apply(this, arguments);
  koyMenuIsaret();
  return s;
};
setInterval(koyMenuIsaret, 2000);
