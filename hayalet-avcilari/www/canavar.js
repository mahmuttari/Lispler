/* ============================================================
   HAYALET AVCILARI — CANAVAR YETİŞTİRME (CNV1)
   Kullanıcı (21 Aralık 2026, tasarım onayı: "Başlasın bu tasarım."):
   - Mağarada parıldayan bir yumurta bulunur (yumurtası olmayana her mağarada; mağaralar çevrimiçinde de var, MGR6). Mağara
     kapalıysa (çevrimiçi oda kuralı mg alanını bilmiyorsa) 4. bölümden sonra bazen haritada çıkar. Yumurta 3 bölüm sonra çatlar, yavru canavar çıkar.
   - Menüdeki "🥚 Canavarım" ekranında parayla üç yem verilir: 🍖 et (ateş), 🍓 meyve (rüzgâr), 💎 kristal (kristal).
     10 yemde gençleşir, 30 yemde yetişkin olur; şekli en çok yediği yeme göre değişir.
   - "Yanına al" deyince pet gibi oyuncuyla gelir (save.pet = "canavar"; aynı anda ya pet ya canavar). Ateşli canavar
     ateş topu atar, rüzgâr canavarı hızlı çarpar (yetişkini uçar), kristal canavar oyuncuya gelen düşman mermilerini
     kırar. Çevrimiçinde tür adı (cnvY, cnvGa … cnvTk) pet alanından gider, arkadaşlar da görür.
   - Görseller ChatGPT (gorsel/CHATGPT-ISTEMI-CNV.md, CV01-CV02 → gorsel/cnv/c01..c12), kodla oynatılır. Sesler ElevenLabs.
   Kayıt: save.canavar = { yum, bolum, cikti, gor, yem: { a, r, k } }.
   Pet altyapısı (pet.js) kullanılır: PETLER'e sayılmayan (mağazada görünmeyen) cnv türleri eklenir, petSecili, petResmi
   ve petVur sarılır. game.js kancaları: update (cnvKare), render (cnvCiz).
   CNV3B (29 Aralık 2026, kullanıcı: "Canavarı tamamen 3b hale getir yemesi sevinmesi sevimli hareketleri tamamen gerçek olsun"):
   canavar-3b.js modeli çizer ve oynatır (ekran, pet, yumurta, ateş topu); hazır değilse buradaki 2B resimler görünür.
   Sınama: test/cnv1.test.mjs.
   ============================================================ */

const CNV = {
  CATLAMA: 3, GENC: 10, YETISKIN: 30, YEM_FIYAT: 400,
  YUMURTA_R: 40, ATES_HIZ: 520, KALKAN_R: { Gk: 95, Tk: 120 }, KALKAN_ARA: { Gk: 2.0, Tk: 1.0 },
  HARITA_SANS: 0.25, HARITA_ILK: 4,
};
const CNV_YEMLER = [
  { k: "a", ad: "Et", simge: "🍖", resim: 10, eleman: "ates" },
  { k: "r", ad: "Meyve", simge: "🍓", resim: 11, eleman: "ruzgar" },
  { k: "k", ad: "Kristal", simge: "💎", resim: 12, eleman: "kristal" },
];
// Tür kodu: Y yavru; G genç, T yetişkin; a ateş, r rüzgâr, k kristal
const CNV_TURLER = {
  cnvY:  { resim: 2, boy: 40, ad: "Yavru Canavar", simge: "🐣", desc: "Minik ama cesur.", hiz: 1.1, hasar: 1, ara: 0.8, uzanma: 14, can: 4 },
  cnvGa: { resim: 3, boy: 52, ad: "Genç Ateş Canavarı", simge: "🔥", desc: "Ateş topu atar.", hiz: 1.0, hasar: 2, ara: 1.0, uzanma: 150, can: 5, ates: true },
  cnvGr: { resim: 4, boy: 52, ad: "Genç Rüzgâr Canavarı", simge: "🌪️", desc: "Rüzgâr gibi hızlı çarpar.", hiz: 1.5, hasar: 1, ara: 0.35, uzanma: 16, can: 5 },
  cnvGk: { resim: 5, boy: 52, ad: "Genç Kristal Canavarı", simge: "💠", desc: "Sana gelen mermileri kırar.", hiz: 1.0, hasar: 1, ara: 0.8, uzanma: 16, can: 7, kalkan: "Gk" },
  cnvTa: { resim: 7, boy: 68, ad: "Ateş Canavarı", simge: "🔥", desc: "Güçlü ateş topları atar.", hiz: 1.05, hasar: 4, ara: 0.8, uzanma: 210, can: 7, ates: true },
  cnvTr: { resim: 8, boy: 66, ad: "Rüzgâr Canavarı", simge: "🌪️", desc: "Uçar, şimşek gibi çarpar.", hiz: 1.7, hasar: 2, ara: 0.3, uzanma: 14, can: 7, ucar: true },
  cnvTk: { resim: 9, boy: 68, ad: "Kristal Canavarı", simge: "💠", desc: "Mermi kalkanı, sağlam gövde.", hiz: 1.0, hasar: 2, ara: 0.7, uzanma: 18, can: 10, kalkan: "Tk" },
};
const CNV_ASAMA_AD = { Y: "Yavru", G: "Genç", T: "Yetişkin" };

// PETLER'e sayılmayan (Object.keys'te görünmeyen, mağazaya düşmeyen) türler: pet.js ve ağ kodu PETLER[tur] ile okur
for (const [k, v] of Object.entries(CNV_TURLER)) {
  Object.defineProperty(PETLER, k, { value: { ...v, ad: t(v.ad), desc: t(v.desc) }, enumerable: false, configurable: true });
}

const cnv = { resim: {}, ses: {}, sonLevel: 0, yumurta: null, ateslar: [], kalkanAn: 0 };

function cnvYol(no) { return "gorsel/cnv/c" + String(no).padStart(2, "0") + ".webp"; }
function cnvResim(no) {
  let im = cnv.resim[no];
  if (!im) { im = new Image(); im.decoding = "async"; im.src = cnvYol(no); cnv.resim[no] = im; }
  return im.complete && im.naturalWidth ? im : null;
}
setTimeout(() => { for (let i = 1; i <= 12; i++) cnvResim(i); }, 0);

function cnvKayit() {
  if (typeof save !== "object" || !save) return { yum: 0, bolum: 0, cikti: 0, gor: 0, yem: { a: 0, r: 0, k: 0 } };
  const k = save.canavar && typeof save.canavar === "object" ? save.canavar : (save.canavar = {});
  for (const a of ["yum", "bolum", "cikti", "gor"]) if (!Number.isFinite(k[a])) k[a] = 0;
  if (!k.yem || typeof k.yem !== "object") k.yem = {};
  for (const a of ["a", "r", "k"]) if (!Number.isFinite(k.yem[a])) k.yem[a] = 0;
  return k;
}
function cnvYemToplam(k = cnvKayit()) { return k.yem.a + k.yem.r + k.yem.k; }
// En çok yenen yem (eşitlikte et > meyve > kristal)
function cnvEleman(k = cnvKayit()) {
  const y = k.yem;
  return y.a >= y.r && y.a >= y.k ? "a" : y.r >= y.k ? "r" : "k";
}
function cnvTur(k = cnvKayit()) {
  if (!k.cikti) return "";
  const n = cnvYemToplam(k);
  if (n < CNV.GENC) return "cnvY";
  return (n < CNV.YETISKIN ? "cnvG" : "cnvT") + cnvEleman(k);
}

// ---- Pet altyapısına bağlanma ----
const _cnvEskiPetSecili = petSecili;
// eslint-disable-next-line no-global-assign
petSecili = function () {
  if (typeof save === "object" && save && save.pet === "canavar") return cnvTur();
  return _cnvEskiPetSecili();
};

const _cnvEskiPetResmi = petResmi;
// eslint-disable-next-line no-global-assign
petResmi = function (ctx, tur, s, durum = {}) {
  if (typeof tur === "string" && CNV_TURLER[tur] && cnvResmi(ctx, tur, s, durum)) return;
  return _cnvEskiPetResmi(ctx, CNV_TURLER[tur] ? "kopek" : tur, s, durum); // resim yoksa kod yedeği
};

const _cnvEskiPetVur = petVur;
// eslint-disable-next-line no-global-assign
petVur = function (g, dmg) {
  const p = game.pet, tn = p && CNV_TURLER[p.tur];
  if (tn && tn.ates) {
    // Ateşli canavar: ateş topu uçar, değince vurur
    cnv.ateslar.push({ x: p.x + p.yon * 18, y: p.y - tn.boy * 0.45, g, dmg, yas: 0 });
    cnvSes("cnvAtes");
    return;
  }
  return _cnvEskiPetVur(g, dmg);
};

// Canavarın resmi (merkez ayak hizası 0,+10): nefes alır, yürürken zıplar, saldırırken öne atılır
function cnvResmi(ctx, tur, s, durum) {
  const tn = CNV_TURLER[tur];
  if (window.Canavar3B && window.Canavar3B.pet(ctx, tur, s, durum, tn.boy)) return true; // CNV3B: pişmiş 3B kare
  const im = cnvResim(tn.resim);
  if (!im) return false;
  const { yurume = 0, saldiri = 0, kanat = 0 } = durum;
  const zaman = performance.now() / 1000;
  const boy = tn.boy * s, nefes = Math.sin(zaman * 3.2) * 0.06;
  // Dururken de kıpır kıpır: hafif zıplama ve sağa sola sallanma; yürürken adım zıplaması; uçan canavar süzülür
  const durus = yurume > 0 ? 0 : Math.abs(Math.sin(zaman * 2.6)) * 3 * s;
  const hop = yurume > 0 ? 0 : durus; // YUR1: yürürken zıplama pet.js petAdimKay ile gelir
  ctx.save();
  ctx.translate(saldiri * 9 * s, 10 * s - hop - (tn.ucar ? Math.sin(zaman * 2.4) * 5 * s : 0));
  ctx.rotate(tn.ucar ? Math.sin(kanat * 4) * 0.08 : Math.sin(zaman * 1.9) * 0.06 + (yurume > 0 ? Math.sin(yurume * 16) * 0.06 : 0));
  ctx.scale(1 + nefes + saldiri * 0.1, 1 - nefes);
  ctx.drawImage(im, -boy / 2, -boy, boy, boy);
  ctx.restore();
  return true;
}

// ---- Her kare ----
function cnvKare(dt, now) {
  if (!game || !game.running || !game.player) return;
  const k = cnvKayit();
  // Yumurta bölüm sayar
  if (cnv.sonLevel && game.level > cnv.sonLevel && k.yum && !k.cikti) {
    k.bolum = Math.min(CNV.CATLAMA, k.bolum + (game.level - cnv.sonLevel));
    if (k.bolum >= CNV.CATLAMA) {
      k.cikti = 1; k.gor = 0;
      if (typeof showToast === "function") showToast("🐣 " + t("Yumurtan çatladı! Menüde 🥚 Canavarım'a bak."));
      cnvSes("cnvCatla");
    }
    if (typeof persistSave === "function") persistSave();
  }
  if (game.level !== cnv.sonLevel) { cnv.sonLevel = game.level; cnv.yumurta = null; cnv.haritaBakti = false; }
  cnvYumurtaYerlestir();
  const y = cnv.yumurta, P = game.player;
  if (y && !P.dead && Math.hypot(P.x - y.x, P.y - y.y) < CNV.YUMURTA_R) {
    cnv.yumurta = null;
    k.yum = 1; k.bolum = 0; k.cikti = 0;
    if (typeof persistSave === "function") persistSave();
    if (typeof showFloat === "function") showFloat("🥚 " + t("Canavar yumurtası!"), y.x, y.y - 40, "#e9d5ff");
    if (typeof showToast === "function") showToast("🥚 " + t("Canavar yumurtası buldun! {n} bölüm sonra çatlayacak.", { n: CNV.CATLAMA }));
    if (typeof spawnHitParticles === "function") spawnHitParticles(y.x, y.y);
    cnvSes("cnvBuyu");
  }
  cnvAtesKare(dt);
  cnvKalkan(now);
}

// Yumurta: yumurtası olmayan oyuncu için mağaranın ortadaki odasında; mağara kapalıysa 4. bölümden sonra bazen haritada
function cnvYumurtaYerlestir() {
  const k = cnvKayit();
  if (k.yum || cnv.yumurta) return;
  if (typeof magaraIcinde === "function" && magaraIcinde() && typeof _mag !== "undefined" && _mag && _mag.ic && _mag.ic.Y) {
    const ic = _mag.ic;
    const Y = ic.Y, oi = Math.max(1, Math.floor(Y.odalar.length / 2)) % Y.odalar.length;
    const R = magaraOdaPx(Y, Y.odalar[oi]);
    cnv.yumurta = { x: R.cx + 40, y: R.cy - 30 };
    return;
  }
  if (!(typeof magaraKapali === "function" && magaraKapali()) || cnv.haritaBakti || game.level < CNV.HARITA_ILK) return;
  cnv.haritaBakti = true;
  const tohum = ((Math.sin(game.level * 91.7 + 3.1) + 1) / 2);
  if (tohum > CNV.HARITA_SANS) return;
  const P = game.player;
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39, d = 320 + (i % 5) * 60;
    const x = Math.max(80, Math.min(game.worldW - 80, P.x + Math.cos(a) * d));
    const y = Math.max(80, Math.min(game.worldH - 80, P.y + Math.sin(a) * d));
    if (typeof collidesWalls === "function" && collidesWalls(x, y, 26)) continue;
    if (typeof collidesWaters === "function" && collidesWaters(x, y, 26)) continue;
    cnv.yumurta = { x, y };
    return;
  }
}

function cnvAtesKare(dt) {
  for (let i = cnv.ateslar.length - 1; i >= 0; i--) {
    const f = cnv.ateslar[i];
    f.yas += dt;
    const g = f.g, canli = g && game.ghosts.indexOf(g) >= 0 && g.hp > 0;
    if (!canli || f.yas > 1.6) { cnv.ateslar.splice(i, 1); continue; }
    const dx = g.x - f.x, dy = g.y - f.y, d = Math.hypot(dx, dy);
    f.aci = Math.atan2(dy, dx);
    if (d < (g.r || 16) + 6) {
      cnv.ateslar.splice(i, 1);
      _cnvEskiPetVur(g, f.dmg);
      continue;
    }
    const adim = Math.min(d, CNV.ATES_HIZ * dt);
    f.x += dx / d * adim; f.y += dy / d * adim;
  }
}

// Kristal canavar: oyuncunun yakınına gelen bir düşman mermisini belli aralıkla kırar
function cnvKalkan(now) {
  const p = game.pet, tn = p && CNV_TURLER[p.tur];
  if (!tn || !tn.kalkan || p.baygin > 0) return;
  if (now - cnv.kalkanAn < CNV.KALKAN_ARA[tn.kalkan] * 1000) return;
  const P = game.player, R = CNV.KALKAN_R[tn.kalkan], dizi = game.enemyProjectiles || [];
  for (let i = dizi.length - 1; i >= 0; i--) {
    const m = dizi[i];
    if (Math.hypot(m.x - P.x, m.y - P.y) > R) continue;
    if ((typeof online === "object" && online && online.mode === "client") || m.sunucu) { if (typeof mermiBitti === "function") mermiBitti(m); }
    dizi.splice(i, 1);
    cnv.kalkanAn = now;
    p.saldiri = 1;
    if (typeof spawnHitParticles === "function") spawnHitParticles(m.x, m.y);
    if (typeof showFloat === "function") showFloat("🛡️", m.x, m.y - 14, "#a5b4fc");
    return;
  }
}

// ---- Çizim (dünya) ----
function cnvCiz(ctx) {
  const zaman = performance.now() / 1000;
  const y = cnv.yumurta, im = y && cnvResim(1);
  if (y) {
    const sal = Math.sin(zaman * 5) * 0.18 * (Math.sin(zaman * 1.3) > 0.2 ? 1 : 0.25);
    ctx.save();
    ctx.translate(y.x, y.y);
    ctx.globalAlpha = 0.35 + Math.sin(zaman * 4) * 0.15;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(0, 16, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowColor = "#e9d5ff"; ctx.shadowBlur = 18 + Math.sin(zaman * 4) * 8;
    ctx.translate(0, 16); ctx.rotate(sal);
    if (window.Canavar3B && window.Canavar3B.nesne(ctx, "yumurta", 0, -28, 58, zaman * 0.25)) { /* CNV3B */ }
    else if (im) ctx.drawImage(im, -24, -56, 48, 56);
    else { ctx.fillStyle = "#c4b5fd"; ctx.beginPath(); ctx.ellipse(0, -26, 20, 26, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  const ates = cnvResim(6);
  for (const f of cnv.ateslar) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.aci || 0); // resimde top sağda, kuyruk solda: top uçuş yönüne bakar
    const s = 1 + Math.sin(zaman * 30 + f.yas * 10) * 0.08;
    ctx.scale(s, s);
    if (window.Canavar3B && window.Canavar3B.nesne(ctx, "ates", -8, 0, 46, f.yas * 3)) { /* CNV3B */ }
    else if (ates) ctx.drawImage(ates, -22, -11, 44, 22);
    else { ctx.fillStyle = "#fb923c"; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

// ---- Ses ----
function cnvSes(ad) {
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
  const tm = cnv.ses[ad];
  if (tm && tm !== "yok" && tm !== "yukleniyor") return cal(tm);
  if (tm) return;
  cnv.ses[ad] = "yukleniyor";
  fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ctx.decodeAudioData(b)).then((buf) => { cnv.ses[ad] = buf; cal(buf); })
    .catch(() => { cnv.ses[ad] = "yok"; });
}

// ---- 🥚 Canavarım ekranı ----
function cnvEkranAc() {
  let el = document.getElementById("cnv-ekran");
  if (!el) {
    el = document.createElement("div");
    el.id = "cnv-ekran"; el.className = "kol-album cnv-ekran";
    el.addEventListener("click", (e) => { if (e.target === el) cnvEkranKapat(); });
    document.body.appendChild(el);
  }
  cnvEkranYaz();
  el.classList.add("acik");
  if (window.Canavar3B) window.Canavar3B.dongu();
  const k = cnvKayit();
  if (k.cikti && !k.gor) {
    // İlk açılışta çatlama gösterisi
    k.gor = 1;
    if (typeof persistSave === "function") persistSave();
    el.querySelector(".cnv-sahne").classList.add("catliyor");
    if (window.Canavar3B && window.Canavar3B.catla()) { setTimeout(() => cnvSes("cnvCatla"), 900); setTimeout(() => cnvSes("cnvKukre"), 2100); } // CNV3B: yumurta sarsılır, sonra çatlar
    else { cnvSes("cnvCatla"); setTimeout(() => cnvSes("cnvKukre"), 1300); }
  }
}

function cnvEkranKapat() {
  const el = document.getElementById("cnv-ekran");
  if (el) el.classList.remove("acik");
}

// CNV3B: canlı 3B sahneyi ekrana koyar (tek tuval, her yazışta yeni kutuya taşınır). gosterilen: büyürken önce eski biçim yer.
function cnv3bKoy(el, k, tur) {
  const kutu = el.querySelector(".cnv-sahne");
  if (!window.Canavar3B || !kutu) return;
  window.Canavar3B.dokunma = (ad) => { const s = performance.now(); if (ad === "gidik" && s - (cnv.dokunAn || -1e9) > 2500) { cnv.dokunAn = s; cnvSes("cnvKukre"); } };
  window.Canavar3B.yerlestir(kutu, { mod: !k.yum ? "yok" : !k.cikti ? "yumurta" : "canavar", tur, bolum: k.bolum, bolumEn: CNV.CATLAMA, gor: k.gor });
}

function cnvEkranYaz(gosterilen) {
  const el = document.getElementById("cnv-ekran");
  if (!el) return;
  const k = cnvKayit(), tur = cnvTur(k), n = cnvYemToplam(k);
  const yanimda = save.pet === "canavar" && !!tur;
  let h = `<div class="kol-album-kutu cnv-kutu"><div class="kol-album-ust"><h2>🥚 ${escapeHtml(t("Canavarım"))}</h2>` +
    `<button class="kol-kapat" onclick="cnvEkranKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>`;
  if (!k.yum) {
    h += `<div class="cnv-sahne"><div class="cnv-resim cnv-golge" style="background-image:url('${cnvYol(1)}')"></div></div>` +
      `<p class="cnv-baslik">${escapeHtml(t("Henüz yumurtan yok"))}</p>` +
      `<p class="kol-album-ipucu">${escapeHtml(t("Mağaralarda parıldayan bir canavar yumurtası ara! Üstünden geçince senin olur."))}</p>`;
  } else if (!k.cikti) {
    h += `<div class="cnv-sahne"><div class="cnv-resim cnv-yumurta" style="background-image:url('${cnvYol(1)}')"></div></div>` +
      `<p class="cnv-baslik">${escapeHtml(t("Yumurta ısınıyor…"))}</p>` +
      `<div class="cnv-cubuk"><div style="width:${Math.round(k.bolum / CNV.CATLAMA * 100)}%"></div></div>` +
      `<p class="kol-album-ipucu">${escapeHtml(t("{n} bölüm daha oyna, çatlasın!", { n: CNV.CATLAMA - k.bolum }))}</p>`;
  } else {
    const tn = CNV_TURLER[tur], asama = tur === "cnvY" ? "Y" : tur[3];
    const hedef = n < CNV.GENC ? CNV.GENC : CNV.YETISKIN, taban = n < CNV.GENC ? 0 : CNV.GENC;
    const oran = n >= CNV.YETISKIN ? 100 : Math.round((n - taban) / (hedef - taban) * 100);
    h += `<div class="cnv-sahne"><div class="cnv-resim cnv-canli${tn.ucar ? " ucar" : ""}" style="background-image:url('${cnvYol(tn.resim)}')"></div></div>` +
      `<p class="cnv-baslik">${tn.simge} ${escapeHtml(PETLER[tur].ad)} <span class="cnv-asama">${escapeHtml(t(CNV_ASAMA_AD[asama]))}</span></p>` +
      `<p class="cnv-aciklama">${escapeHtml(PETLER[tur].desc)} · ❤️ ${tn.can}</p>` +
      `<div class="cnv-cubuk"><div style="width:${oran}%"></div></div>` +
      `<p class="kol-album-ipucu">${n >= CNV.YETISKIN ? escapeHtml(t("Tam büyüdü! Yine de besleyebilirsin; şekli en çok yediğine göre değişir."))
        : escapeHtml(t("{n} yem sonra {a} olacak. En çok yediği yem şeklini belirler.", { n: hedef - n, a: t(hedef === CNV.GENC ? "genç" : "yetişkin") }))}</p>` +
      `<div class="cnv-yemler">`;
    for (const y of CNV_YEMLER) {
      const yeter = (save.para || 0) >= CNV.YEM_FIYAT;
      h += `<button class="cnv-yem${yeter ? "" : " yetmez"}" type="button" data-y="${y.k}" onclick="cnvBesle('${y.k}')"><span class="cnv-yem-resim" style="background-image:url('${cnvYol(y.resim)}')"></span>` +
        `<span class="cnv-yem-ad">${escapeHtml(t(y.ad))} ×${k.yem[y.k]}</span><span class="cnv-yem-fiyat">${CNV.YEM_FIYAT} 💰</span></button>`;
    }
    h += `</div><button class="btn btn-big cnv-yanina" type="button" onclick="cnvYaninaAl()">${yanimda ? "👋 " + escapeHtml(t("Yanımdan ayır")) : "🐾 " + escapeHtml(t("Yanına al"))}</button>`;
    if (yanimda) h += `<p class="cnv-not">✅ ${escapeHtml(t("Canavarın seninle savaşıyor. (Petin yerine geçer.)"))}</p>`;
  }
  h += `<p class="cnv-para">💰 ${(save.para || 0).toLocaleString("tr-TR")}</p></div>`;
  el.innerHTML = h;
  cnv3bKoy(el, k, gosterilen || tur);
}

function cnvBesle(yk) {
  const k = cnvKayit();
  if (!k.cikti) return false;
  if ((save.para || 0) < CNV.YEM_FIYAT) {
    if (typeof showToast === "function") showToast("💰 " + t("Paran yetmiyor"));
    return false;
  }
  const eskiTur = cnvTur(k);
  save.para -= CNV.YEM_FIYAT;
  k.yem[yk] = (k.yem[yk] || 0) + 1;
  const yeniTur = cnvTur(k);
  if (typeof persistSave === "function") persistSave();
  if (typeof refreshMenu === "function") try { refreshMenu(); } catch (_) {}
  cnvEkranYaz(yeniTur !== eskiTur ? eskiTur : "");
  const el = document.getElementById("cnv-ekran");
  const sahne = el && el.querySelector(".cnv-sahne");
  if (sahne && cnvBesle3B(sahne, yk, yeniTur !== eskiTur ? yeniTur : "")) return true;
  if (sahne) {
    const yem = CNV_YEMLER.find((y) => y.k === yk);
    const uc = document.createElement("div");
    uc.className = "cnv-yem-uc";
    uc.style.backgroundImage = `url('${cnvYol(yem.resim)}')`;
    sahne.appendChild(uc);
    setTimeout(() => uc.remove(), 900);
    if (yeniTur !== eskiTur) {
      sahne.classList.add("buyuyor");
      setTimeout(() => {
        cnvSes("cnvBuyu");
        const yz = document.createElement("div");
        yz.className = "cnv-buyudu";
        yz.textContent = "✨ " + t("Büyüdü!") + " ✨";
        sahne.appendChild(yz);
        if (typeof konfetiPatlat === "function") try { konfetiPatlat(); } catch (_) {}
      }, 500);
      setTimeout(() => cnvSes("cnvKukre"), 1500);
    } else {
      sahne.classList.add("yiyor");
    }
  }
  cnvSes("cnvYe");
  return true;
}

// CNV3B: yemi gerçekten yer; ses ilk ısırıkta, "Büyüdü!" yazısı ve konfeti biçim değiştiği anda gelir. 3B hazır değilse false.
function cnvBesle3B(sahne, yk, yeni) {
  if (!window.Canavar3B || !window.Canavar3B.aktif()) return false;
  const buyudu = () => {
    cnvSes("cnvBuyu");
    const kutu = document.querySelector("#cnv-ekran .cnv-sahne") || sahne, yz = document.createElement("div");
    yz.className = "cnv-buyudu"; yz.textContent = "✨ " + t("Büyüdü!") + " ✨";
    kutu.appendChild(yz); setTimeout(() => yz.remove(), 1700);
    if (typeof konfetiPatlat === "function") try { konfetiPatlat(); } catch (_) {}
    setTimeout(() => cnvSes("cnvKukre"), 700);
  };
  if (!window.Canavar3B.ye(yk, yeni, { ses: () => cnvSes("cnvYe"), buyudu: yeni ? buyudu : undefined })) return false;
  sahne.classList.add(yeni ? "buyuyor" : "yiyor");
  return true;
}

function cnvYaninaAl() {
  const tur = cnvTur();
  if (!tur) return;
  if (save.pet === "canavar") save.pet = "";
  else { save.pet = "canavar"; cnvSes("cnvKukre"); }
  if (typeof persistSave === "function") persistSave();
  if (typeof refreshShop === "function") try { refreshShop(); } catch (_) {}
  cnvEkranYaz();
  if (save.pet === "canavar" && window.Canavar3B && window.Canavar3B.aktif()) window.Canavar3B.sevin();
}
