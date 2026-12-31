/* ============================================================
   HAYALET AVCILARI — NADİR SİLAHLAR VE TAKILAR (AZR4)
   Kullanıcı (12 Aralık 2026): "nadir eşyalar olsun bunlar 5 bölümde bir çıksın"; seçim "nadir zırh + nadir silah + takı";
   "zırh avcıya özel; silahlar bugünkü gibi ortak". Nadir sandığın (sandik.js, 5., 10., 15. … bölüm) içeriği buradan seçilir:
   nadir zırh %50 · nadir silah %25 · takı %25, ardından 3 elmas. Nadir silahlar ortak ve kalıcıdır (save.ownedGuns), dükkânda
   satılmaz; görünüm, ses, iz ve süper atış için taban silahın kaydını kullanır (silahTaban). Takılar avcıya özeldir:
   save.takiByChar[avcı] = { sahip: { id: true }, takili }; tek yuva; etkiler yalnız yerel oyuncuda ve o avcı oynanırken.
   Seçimler belirlenimli (_azrRnd / elitRnd). HNS'deki bütün değerler kullanıcı onayı bekleyen varsayılanlardır.
   Sınama: test/azr4.test.mjs.
   ============================================================ */

// HNS: AZR4 denge değerleri (onay bekliyor)
const HNS = {
  silah: {
    // temel: GUNS kaydına yazılır; tek hedef sn hasarı = dmgMul / delayMul (buz 1,63 · fırtına 1,71 · kuyruklu 2,08)
    buzkristal: { temel: { delayMul: 0.8, dmgMul: 1.3, speed: 760, pierce: 1 }, yavasSure: 1500, yavasCarpan: 0.6, renk: "#67e8f9", emoji: "❄️" },
    firtina: { temel: { delayMul: 0.7, dmgMul: 1.2, speed: 520 }, zincirMenzil: 140, zincirPay: 0.5, simSure: 150, renk: "#c084fc", emoji: "⚡" },
    kuyruklu: { temel: { delayMul: 1.25, dmgMul: 2.6, speed: 430 }, alanYaricap: 60, alanPay: 0.5, halkaSure: 300, renk: "#fb923c", emoji: "☄️" },
  },
  silahSira: ["buzkristal", "firtina", "kuyruklu"],
  takiSira: ["sans", "miknatis", "ruzgar", "dikis", "nisan", "yildiztozu"],
  takilar: {
    sans: { tur: "altin", deger: 1.10, emoji: "🍀" },
    miknatis: { tur: "miknatis", deger: 1.40, emoji: "🧲" },
    ruzgar: { tur: "hiz", deger: 1.06, emoji: "🪶" },
    dikis: { tur: "dikis", her: 4, emoji: "🧵" },
    nisan: { tur: "atis", deger: 0.94, emoji: "🎯" },
    yildiztozu: { tur: "super", deger: 1.15, emoji: "✨" },
  },
  nadirSandik: { zirh: 0.5, silah: 0.25, taki: 0.25 },
};

function _ntNesne(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function _ntEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function _ntSave() { try { return typeof save === "object" && save ? save : null; } catch (_) { return null; } }
function _ntKaydet() { try { if (typeof persistSave === "function") persistSave(); } catch (_) { /* bellekte kalır */ } }
function _ntGuns() { try { return typeof GUNS === "object" && GUNS ? GUNS : null; } catch (_) { return null; } }
function _ntOyuncu() { try { return typeof game === "object" && game ? game.player : null; } catch (_) { return null; } }
function _ntAvciVar(ck) {
  if (typeof ck !== "string") return false;
  return typeof _avciZirhAvciVar === "function" ? _avciZirhAvciVar(ck) : /^[a-z]+$/.test(ck);
}
// Tohumlu [0,1): avci-zirh.js yardımcısı, yoksa elitRnd
function _ntRnd(tohum, n) {
  if (typeof _azrRnd === "function") return _azrRnd(tohum, n);
  if (typeof elitRnd === "function") { const v = Number(elitRnd(tohum, n)); if (Number.isFinite(v) && v >= 0 && v < 1) return v; }
  return 0;
}

// ---------- nadir silahlar ----------

// Silahın görünüm/ses/iz için taban kaydı: nadir silahta taban, öbürlerinde kendisi
function silahTaban(k) {
  const G = _ntGuns(), g = G && typeof k === "string" ? G[k] : null;
  return g && typeof g.taban === "string" ? g.taban : k;
}
function nadirSilahMi(k) { return HNS.silahSira.indexOf(k) >= 0; }
// GUNS kaydına yazılan temel değerler (game.js)
function nadirSilahTemel(k) { const S = HNS.silah[k]; return S ? Object.assign({}, S.temel) : {}; }
function _ntSilahEksik() {
  const G = _ntGuns(), sv = _ntSave(), sahip = sv && _ntNesne(sv.ownedGuns) ? sv.ownedGuns : {};
  return HNS.silahSira.filter((k) => G && G[k] && !sahip[k]);
}

// İz stili: taban silahın izi, ilk şerit (yoksa parçacık) silahın renginde; önbellekli
const _ntIz = {};
function nadirIzStil(k, tablo) {
  if (Object.prototype.hasOwnProperty.call(_ntIz, k)) return _ntIz[k];
  const S = HNS.silah[k], taban = tablo ? tablo[silahTaban(k)] : null;
  if (!S || !taban) return (_ntIz[k] = null);
  const r = S.renk, st = Object.assign({}, taban, { az: r });
  if (Array.isArray(taban.serit) && taban.serit.length) {
    st.serit = taban.serit.map((s, i) => Object.assign({}, s, i === 0 ? { renk: r } : {}));
    if (taban.kivilcim) st.kivilcim = r;
  } else if (taban.parca) {
    st.parca = Object.assign({}, taban.parca, { renk: [r].concat((taban.parca.renk || []).slice(1)) });
  }
  return (_ntIz[k] = st);
}

// Kısa ömürlü vuruş efektleri (şimşek çizgisi, patlama halkası); en çok 24
const _ntEfekt = [];
let _ntTohum = 0;
function _ntEfektEkle(o) { while (_ntEfekt.length >= 24) _ntEfekt.shift(); _ntEfekt.push(o); }
function nadirEfektleriCiz(ctx) {
  if (!_ntEfekt.length) return;
  const now = performance.now();
  for (let i = _ntEfekt.length - 1; i >= 0; i--) {
    const e = _ntEfekt[i], k = (now - e.bas) / e.sure;
    if (k >= 1) { _ntEfekt.splice(i, 1); continue; }
    if (k < 0) continue;
    ctx.save();
    if (e.tur === "sim") {
      const dx = e.x1 - e.x0, dy = e.y1 - e.y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let kat = 0; kat < 2; kat++) {
        ctx.globalAlpha = (1 - k) * (kat ? 1 : 0.6);
        ctx.strokeStyle = kat ? "#ffffff" : e.renk;
        ctx.lineWidth = kat ? 1.4 : 4;
        ctx.beginPath(); ctx.moveTo(e.x0, e.y0);
        for (let j = 1; j < 5; j++) {
          const f = j / 5, o = Math.sin(e.tohum * 3.7 + j * 2.1 + Math.floor(now / 40)) * 8;
          ctx.lineTo(e.x0 + dx * f + nx * o, e.y0 + dy * f + ny * o);
        }
        ctx.lineTo(e.x1, e.y1); ctx.stroke();
      }
    } else if (e.tur === "halka") {
      ctx.globalAlpha = 0.85 * (1 - k);
      ctx.strokeStyle = e.renk; ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(e.x, e.y, Math.max(1, e.r * (0.25 + 0.75 * k)), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.25 * (1 - k); ctx.fillStyle = e.renk; ctx.fill();
    }
    ctx.restore();
  }
}

// İkincil hasar: var olan hayalet hasar yolundan (çevrimiçi istemcide vuruş bildirimi, kurucuda doğrudan; ölüm ve ödül bugünkü gibi)
function _ntHasar(h, dmg) { if (dmg > 0 && typeof superHasar === "function") superHasar(h, dmg); }
function _ntAdaylar(g, p) {
  const L = (typeof game === "object" && game && Array.isArray(game.ghosts)) ? game.ghosts : [];
  return L.filter((h) => h && h !== g && !(h.cikis > 0) && h.hp > 0
    && !(p.oyuncuMermisi && typeof gorunurPencereDisi === "function" && gorunurPencereDisi(h.x, h.y)));
}
// Vuruş kancası (game.js mermi döngüsü): dmg = elit/boss düzeltmesinden önceki mermi hasarı
function nadirSilahVurus(p, g, now, dmg) {
  if (!p || !g || p.gorsel || typeof p.gun !== "string") return;
  const S = HNS.silah[p.gun];
  if (!S) return;
  now = now || performance.now();
  const d = Number.isFinite(dmg) && dmg > 0 ? dmg : (Number(p.dmg) > 0 ? Number(p.dmg) : 1);
  if (p.gun === "buzkristal") {
    // sunucu hayaletinin ve kurucudaki hayaletin konumu bu cihazda değil: yalnız yerelde yürüyen hayalet yavaşlar
    const istemci = typeof online === "object" && online && online.mode === "client";
    if (!g.sunucu && !istemci) g._buzYavasSon = Math.max(g._buzYavasSon || 0, now + S.yavasSure);
    if (typeof game === "object" && game && Array.isArray(game.particles)) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        game.particles.push({ x: g.x, y: g.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 20, life: 0.35, color: i % 2 ? "#e0f2fe" : S.renk });
      }
    }
  } else if (p.gun === "firtina") {
    let en = null, ed = S.zincirMenzil;
    for (const h of _ntAdaylar(g, p)) { const u = Math.hypot(h.x - g.x, h.y - g.y); if (u < ed) { ed = u; en = h; } }
    if (en) {
      _ntEfektEkle({ tur: "sim", x0: g.x, y0: g.y, x1: en.x, y1: en.y, bas: now, sure: S.simSure, renk: S.renk, tohum: ++_ntTohum });
      _ntHasar(en, d * S.zincirPay);
    }
  } else if (p.gun === "kuyruklu") {
    _ntEfektEkle({ tur: "halka", x: g.x, y: g.y, r: S.alanYaricap, bas: now, sure: S.halkaSure, renk: S.renk });
    if (typeof spawnHitParticles === "function") spawnHitParticles(g.x, g.y);
    const liste = _ntAdaylar(g, p).filter((h) => Math.hypot(h.x - g.x, h.y - g.y) < S.alanYaricap);
    for (const h of liste) if (game.ghosts.indexOf(h) >= 0) _ntHasar(h, d * S.alanPay);
  }
}

function avciNadirSilahVer(k) {
  const sv = _ntSave(), G = _ntGuns();
  if (!sv || !G || !G[k] || !nadirSilahMi(k)) return null;
  if (!_ntNesne(sv.ownedGuns)) sv.ownedGuns = {};
  if (sv.ownedGuns[k]) return "zaten";
  sv.ownedGuns[k] = true;
  _ntKaydet();
  return "yeni";
}

// ---------- takılar ----------

function avciTakiAd(id) {
  switch (id) {
    case "sans": return t("🍀 Şans Yoncası");
    case "miknatis": return t("🧲 Mıknatıs Kolye");
    case "ruzgar": return t("🪶 Rüzgâr Tüyü");
    case "dikis": return t("🧵 Usta Dikiş");
    case "nisan": return t("🎯 Keskin Nişan");
    case "yildiztozu": return t("✨ Yıldız Tozu");
    default: return String(id || "");
  }
}
function avciTakiAciklama(id) {
  switch (id) {
    case "sans": return t("Hayaletten ve sandıktan gelen altın %10 artar.");
    case "miknatis": return t("Altın ve eşyaları %40 daha uzaktan çeker.");
    case "ruzgar": return t("Yürüme hızın %6 artar.");
    case "dikis": return t("Giyili zırhın her 4. atışta dayanım kaybetmez.");
    case "nisan": return t("Daha sık ateş edersin (%6).");
    case "yildiztozu": return t("Süper atış olasılığın %15 artar.");
    default: return "";
  }
}

// Kayıt temizleyici (loadSave): yalnız bilinen avcı ve takı, takılı yalnız sahip olunan. Hata fırlatmaz.
function avciTakiKayitTemizle(s) {
  const temiz = {};
  try {
    const ham = _ntNesne(s) ? s.takiByChar : null;
    if (_ntNesne(ham)) {
      for (const ck of Object.keys(ham)) {
        if (!_ntAvciVar(ck)) continue;
        const k = ham[ck];
        if (!_ntNesne(k)) continue;
        const hs = _ntNesne(k.sahip) ? k.sahip : {}, sahip = {};
        for (const id of HNS.takiSira) if (hs[id] === true) sahip[id] = true;
        const takili = typeof k.takili === "string" && sahip[k.takili] ? k.takili : null;
        temiz[ck] = { sahip, takili };
      }
    }
  } catch (_) { /* bozuk veri: temiz kısım kalır */ }
  if (_ntNesne(s)) s.takiByChar = temiz;
  return temiz;
}

function _ntTakiOku(ck) {
  const sv = _ntSave();
  if (!sv || !_ntAvciVar(ck) || !_ntNesne(sv.takiByChar)) return null;
  const d = sv.takiByChar[ck];
  return _ntNesne(d) && _ntNesne(d.sahip) ? d : null;
}
function _ntTakiDurum(ck) {
  const sv = _ntSave();
  if (!sv || !_ntAvciVar(ck)) return null;
  if (!_ntNesne(sv.takiByChar)) sv.takiByChar = {};
  let d = sv.takiByChar[ck];
  if (!_ntNesne(d)) d = sv.takiByChar[ck] = { sahip: {}, takili: null };
  if (!_ntNesne(d.sahip)) d.sahip = {};
  if (typeof d.takili !== "string") d.takili = null;
  return d;
}
function _ntDegisti() { if (typeof avciZirhDegisti === "function") avciZirhDegisti(); } // olay + açık envanterin tazelenmesi
function avciTakiTakili(ck) {
  const d = _ntTakiOku(ck);
  return d && typeof d.takili === "string" && d.sahip[d.takili] === true && HNS.takilar[d.takili] ? d.takili : null;
}
function _ntTakiEksik(ck) { const d = _ntTakiOku(ck); return HNS.takiSira.filter((id) => !(d && d.sahip[id] === true)); }
function avciTakiVer(ck, id) {
  if (!HNS.takilar[id]) return null;
  const d = _ntTakiDurum(ck);
  if (!d) return null;
  if (d.sahip[id] === true) return "zaten";
  d.sahip[id] = true;
  _ntKaydet(); _ntDegisti();
  return "yeni";
}
function avciTakiTak(ck, id) {
  const d = _ntTakiOku(ck);
  if (!d || d.sahip[id] !== true) return false;
  if (d.takili !== id) { d.takili = id; _ntKaydet(); _ntDegisti(); }
  return true;
}
function avciTakiCikar(ck) {
  const d = _ntTakiOku(ck);
  if (!d || !d.takili) return false;
  d.takili = null; _ntKaydet(); _ntDegisti();
  return true;
}

// Etki çarpanı ("altin", "miknatis", "hiz", "atis", "super"): yalnız yerel oyuncunun avcısının takılı takısı; değilse 1
function avciTakiCarpan(tur) {
  const P = _ntOyuncu();
  if (!P) return 1;
  const id = avciTakiTakili(P.charKey), tn = id ? HNS.takilar[id] : null;
  return tn && tn.tur === tur && Number.isFinite(tn.deger) ? tn.deger : 1;
}
function avciTakiAltin(v) {
  const c = avciTakiCarpan("altin");
  return c !== 1 && Number.isFinite(v) ? Math.ceil(v * c) : v;
}
// Usta Dikiş: atış vuruşu sayacı (oyun nesnesinde, belirlenimli); her HNS.takilar.dikis.her'inci vuruşta true
function avciTakiDikisKoru(ck) {
  if (avciTakiTakili(ck) !== "dikis" || typeof game !== "object" || !game) return false;
  game._dikisSay = (game._dikisSay | 0) + 1;
  const her = Math.max(1, HNS.takilar.dikis.her | 0);
  return game._dikisSay % her === 0;
}

// ---------- nadir sandık ----------

function _ntAvciAnahtar() {
  const P = _ntOyuncu(), sv = _ntSave();
  return P && P.charKey ? P.charKey : (sv && typeof sv.selectedChar === "string" ? sv.selectedChar : "kinkin");
}
// İlk eşya tohumlu daldan; dal boşsa (hepsine sahip) nadir zırh; sonra 3 elmas. Her çağrıda yeni dizi.
function avciNadirSandikIcerik(tuz, level) {
  const tohum = "nadir|" + tuz + "|" + level, O = HNS.nadirSandik, r = _ntRnd(tohum, 0);
  let ilk = null;
  if (r >= O.zirh && r < O.zirh + O.silah) {
    const yok = _ntSilahEksik();
    if (yok.length) {
      const k = yok[Math.min(yok.length - 1, Math.floor(_ntRnd(tohum, 1) * yok.length))];
      ilk = { tur: "nsilah", anahtar: k, deger: Object.keys(_ntGuns()).indexOf(k) };
    }
  } else if (r >= O.zirh + O.silah) {
    const yok = _ntTakiEksik(_ntAvciAnahtar());
    if (yok.length) {
      const id = yok[Math.min(yok.length - 1, Math.floor(_ntRnd(tohum, 2) * yok.length))];
      ilk = { tur: "taki", deger: HNS.takiSira.indexOf(id) };
    }
  }
  if (!ilk) ilk = { tur: "azirh", deger: typeof HZR === "object" && HZR ? HZR.kademeSira.indexOf("nadir") : 2 };
  return [ilk, { tur: "elmas", deger: 3 }];
}

// Sandık bilgi tablosunun nadir sandık satırı
function avciNadirYardimSatiri(yuzde) {
  const O = HNS.nadirSandik, y = typeof yuzde === "function" ? yuzde : (v) => String(Math.round(v * 100));
  return t("✨ Nadir sandık (5 bölümde bir):") + " 🛡️ " + t("Nadir zırh") + " %" + y(O.zirh) + " · ⚔️ " + t("Nadir silah") + " %" + y(O.silah)
    + " · 💍 " + t("Takı") + " %" + y(O.taki) + " · +3 💎";
}

// Pikap alındı (sandik.js sandikPikapTopla). Verildiyse true; işe yaramadıysa false (çağıran altın telafisi verir)
function avciNadirPikapTopla(p) {
  const P = _ntOyuncu(), G = _ntGuns();
  if (!P || !p) return false;
  let ad = "", simge = "✨";
  if (p.kind === "nsilah") {
    let k = G ? Object.keys(G)[p.value] : null;
    if (!k || !nadirSilahMi(k)) return false;
    if (avciNadirSilahVer(k) !== "yeni") {
      const yok = _ntSilahEksik();
      if (!yok.length) return false;
      k = yok[0];
      if (avciNadirSilahVer(k) !== "yeni") return false;
    }
    ad = G[k].name; simge = HNS.silah[k].emoji;
    if (typeof showToast === "function") showToast(t("{ad} senin oldu!", { ad }));
  } else if (p.kind === "taki") {
    const ck = P.charKey;
    let id = HNS.takiSira[p.value];
    if (!_ntAvciVar(ck)) return false;
    if (!id || avciTakiVer(ck, id) !== "yeni") {
      const yok = _ntTakiEksik(ck);
      if (!yok.length) return false;
      id = yok[0];
      if (avciTakiVer(ck, id) !== "yeni") return false;
    }
    ad = avciTakiAd(id); simge = HNS.takilar[id].emoji;
    if (typeof showToast === "function") showToast(t("{ad} takısı bulundu!", { ad }));
  } else return false;
  if (typeof showFloat === "function" && Number.isFinite(p.x) && Number.isFinite(p.y)) showFloat(simge, p.x, p.y, "#c084fc");
  if (typeof audio === "object" && audio) {
    if (typeof audio.yildiz === "function") audio.yildiz();
    else if (typeof audio.gem === "function") audio.gem();
  }
  return true;
}

function _ntPikapBilgi(p) {
  if (p.kind === "nsilah") {
    const G = _ntGuns(), k = G ? Object.keys(G)[p.value] : null;
    if (k && HNS.silah[k]) return { id: k, emoji: HNS.silah[k].emoji, renk: HNS.silah[k].renk, ad: G[k].name };
  } else {
    const id = HNS.takiSira[p.value];
    if (id) return { id, emoji: HNS.takilar[id].emoji, renk: "#c084fc", ad: avciTakiAd(id) };
  }
  return { id: null, emoji: "✨", renk: "#a855f7", ad: "" };
}
function avciNadirPikapAd(p) { return _ntPikapBilgi(p).ad; }

// ---------- simgeler ----------

const _ntSimgeYok = new Set();
const _ntResim = {};
function _ntKaynak(id) {
  const k = "nadir-" + id, paket = typeof window !== "undefined" && window.GORSEL_PAKET ? window.GORSEL_PAKET[k] : null;
  return typeof paket === "string" && paket ? paket : "gorsel/" + k + ".webp";
}
function _ntResimAl(id) {
  if (!id || _ntSimgeYok.has(id) || typeof Image === "undefined") return null;
  let im = _ntResim[id];
  if (!im) { im = _ntResim[id] = new Image(); im.onerror = () => _ntSimgeYok.add(id); im.src = _ntKaynak(id); }
  return im.complete && im.naturalWidth ? im : null;
}
// HTML simge: resim + altta emoji yedeği (resim yüklenince yedek gizlenir, yüklenemezse resim kaldırılır)
function avciNadirSimgeHtml(id, emoji, boyutPx) {
  const b = Math.max(12, Math.min(256, Math.round(Number(boyutPx)) || 40));
  let img = "";
  if (/^[a-z0-9]+$/.test(String(id)) && !_ntSimgeYok.has(id)) {
    img = `<img src="${_ntEsc(_ntKaynak(id))}" alt="" draggable="false" data-nt="${id}" onload="this.parentNode.classList.add('yuklu')" onerror="avciNadirSimgeHata(this)">`;
  }
  return `<span class="ant-simge" style="width:${b}px;height:${b}px;font-size:${Math.round(b * 0.62)}px" aria-hidden="true"><span class="ant-yedek">${_ntEsc(emoji || "✨")}</span>${img}</span>`;
}
function avciNadirSimgeHata(im) {
  try {
    if (!im) return;
    if (im.dataset && im.dataset.nt) _ntSimgeYok.add(im.dataset.nt);
    if (im.parentNode) im.parentNode.classList.remove("yuklu");
    im.remove();
  } catch (_) { /* yok */ }
}
// Pikap gövdesi (sandik.js sandikPikapCiz; ctx pikabın merkezinde)
function avciNadirPikapCiz(ctx, p) {
  const bi = _ntPikapBilgi(p), az = typeof aeAzHareket === "function" && aeAzHareket();
  const nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() / 220);
  ctx.save();
  const a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * (0.25 + 0.2 * nabiz);
  ctx.fillStyle = bi.renk;
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = a0;
  const im = _ntResimAl(bi.id);
  if (im) ctx.drawImage(im, -13, -13, 26, 26);
  else {
    ctx.font = "800 20px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(bi.emoji, 0, 1);
  }
  ctx.restore();
}

// ---------- arayüz ----------

// 🎒 envanter: sahip olunan takılar (yoksa satır yok); dokun: tak / çıkar
function avciTakiEnvanterYuvalari(panel) {
  if (!panel || typeof document === "undefined") return;
  const P = _ntOyuncu();
  if (!P) return;
  const ck = P.charKey, d = _ntTakiOku(ck);
  const sahip = HNS.takiSira.filter((id) => d && d.sahip[id] === true);
  if (!sahip.length) return;
  const bas = document.createElement("div");
  bas.className = "inv-baslik azr-inv-baslik ant-inv-baslik";
  bas.textContent = t("💍 Takı") + " " + sahip.length + "/" + HNS.takiSira.length;
  panel.appendChild(bas);
  for (const id of sahip) {
    const on = d.takili === id;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "inv-slot ant-inv" + (on ? " on" : "");
    b.dataset.taki = id;
    b.title = avciTakiAciklama(id);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.innerHTML = `<span class="inv-img ant-inv-img">${avciNadirSimgeHtml(id, HNS.takilar[id].emoji, 40)}</span><span class="inv-name">${_ntEsc(avciTakiAd(id))}</span>`;
    b.onclick = (e) => {
      e.stopPropagation();
      if (avciTakiTakili(ck) === id) avciTakiCikar(ck);
      else if (avciTakiTak(ck, id) && typeof showToast === "function") showToast(avciTakiAd(id) + ": " + avciTakiAciklama(id));
    };
    panel.appendChild(b);
  }
  const tk = avciTakiTakili(ck);
  if (tk) {
    const ac = document.createElement("div");
    ac.className = "ant-aciklama";
    ac.textContent = avciTakiAd(tk) + ": " + avciTakiAciklama(tk);
    panel.appendChild(ac);
  }
}

// Karakter kartı: 6 takı; sahip olunmayanlar soluk kilitli; acik = avcı açık (kilitliyse yalnız göz atma)
let _ntKartSecim = null;
function avciTakiKartKur(kap, ck, acik) {
  if (!kap) return;
  const d = _ntTakiOku(ck);
  let say = 0;
  const secId = _ntKartSecim && _ntKartSecim.ck === ck ? _ntKartSecim.id : null;
  const hucre = HNS.takiSira.map((id) => {
    const s = !!(d && d.sahip[id] === true), on = s && d.takili === id, sec = secId === id;
    if (s) say++;
    const ic = s ? avciNadirSimgeHtml(id, HNS.takilar[id].emoji, 30) : '<span class="azr-siluet" aria-hidden="true">🔒</span>';
    return `<button type="button" class="azr-hucre ant-hucre${s ? " sahip" : " yok"}${on ? " giyili" : ""}${sec ? " secili" : ""}" data-taki="${id}" aria-label="${_ntEsc(avciTakiAd(id))}" aria-pressed="${on ? "true" : "false"}">${ic}</button>`;
  }).join("");
  kap.innerHTML = `<div class="char-zirh-baslik">${_ntEsc(t("💍 Takı"))} <small>${say}/${HNS.takiSira.length}</small></div>` +
    `<div class="azr-izgara ant-izgara">${hucre}</div><div class="azr-ayrinti ant-ayrinti" aria-live="polite"></div>`;
  kap.querySelectorAll(".ant-hucre").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.taki;
    _ntKartSecim = { ck, id };
    const dd = _ntTakiOku(ck);
    if (acik && dd && dd.sahip[id] === true) { if (dd.takili === id) avciTakiCikar(ck); else avciTakiTak(ck, id); }
    avciTakiKartKur(kap, ck, acik);
  }));
  if (!secId) return;
  const s = !!(d && d.sahip[secId] === true), on = s && d.takili === secId;
  const ay = kap.querySelector(".ant-ayrinti");
  const durum = s ? (on ? t("✓ Takılı") : (acik ? t("Dokun: tak") : "")) : t("🔒 Yalnız nadir sandıktan");
  ay.innerHTML = `<b class="azr-ad">${_ntEsc(avciTakiAd(secId))}</b><p>${_ntEsc(avciTakiAciklama(secId))}</p>` + (durum ? `<p class="azr-kaynak">${_ntEsc(durum)}</p>` : "");
}
