/* ============================================================
   HAYALET AVCILARI — LOBİ OYUNLARI (LBO1)
   Kullanıcı (29 Aralık 2026): "Lobide beklerken … küçük basit eğlenceli içerikler koyalım, oyunlar koyalım. Lobide oyuncular
   birbirlerine hazır mesajlar gönderebilsin."
   - Lobide üç küçük oyun: 1 Hayalet Yakala (20 sn), 2 Hızlı Parmak (5 el), 3 Taş Kâğıt Makas (5 el). Tek başına da oynanır.
   - Aynı turu (tur numarası) oynayanlar aynı hayaletleri, aynı bekleme sürelerini görür: puanlar adil karşılaştırılır.
   - Ağ: oyuncunun kendi kaydındaki gh alanına "LB|1|oyun|tur|durum|veri" yazılır (yalnız lobide; oyunda gh'yi Gizli Hayalet ve
     Hayalet Topu kullanır, ikisi de bu biçimi tanımaz ve atlar). Firebase kuralı ve oda sunucusu DEĞİŞMEZ. En çok saniyede bir yazılır.
     durum: 0 geri sayım, 1 oynuyor, 2 bitti. veri: puan | "312.280" (ms) | "TKM-" (seçimler; - = o elde yoktu).
   - Taş Kâğıt Makas'ta herkesin seçim listesi ağda durur; el, odadaki bütün katılanlar seçince açılır (saat gerekmez).
   - Para ya da ödül yok. Lobiden çıkınca (oyun başlayınca, odadan ayrılınca) pencere kendiliğinden kapanır.
   - Görseller ChatGPT (gorsel/CHATGPT-ISTEMI-LBO.md, araclar/lbo_kes.py); hayalet kareleri menü hayaletlerinden. Math.random yok.
   Sınama: test/emj1.test.mjs, test/lbo1-oda.test.mjs
   ============================================================ */

const LBO = {
  SURE: 20000, GERI: 3000, YAZ_ARA: 1000, PARMAK_EL: 5, PARMAK_SON: 1500, PARMAK_ERKEN: 1000, TKM_EL: 5, TKM_AC: 2200, TKM_BEKLE: 12000,
  DUYURU_ARA: 8000, REKOR: "hayaletLboRekor",
};
const LBO_OYUN = {
  1: { ad: "Hayalet Yakala", resim: "yakala", bilgi: "Kazandan çıkan hayaletlere dokun, balkabağına dokunma!" },
  2: { ad: "Hızlı Parmak", resim: "parmak", bilgi: "Hayalet gözlerini açınca hemen dokun!" },
  3: { ad: "Taş Kâğıt Makas", resim: "tkm", bilgi: "Birini seç! Herkes seçince eller açılır." },
};
const LBO_KARE = "gorsel/menu-hayalet/", LBO_RESIM = "gorsel/lbo/";
const lbo = { acik: 0, tur: 0, faz: "", v: "", puan: 0, el: 0, bas: 0, uzak: {}, oynanan: {}, zaman: [], saat: 0, sonYazi: "", sonYaz: -1e9, yazSaat: 0, duyuru: -1e9, sonTur: 0 };

const lboAd = (o) => t(LBO_OYUN[o].ad);
const lboId = (id) => document.getElementById(id);
const lboLobide = () => typeof lobidemi === "function" && lobidemi();
function lboSes(ad, v = 0.6) { if (typeof yrsSes === "function" && typeof audio !== "undefined" && audio.enabled) yrsSes(ad, v * (typeof audio._v === "function" ? audio._v("sfx") : 1)); }
// Oyunun zamanlayıcıları: pencere kapanınca ya da yeni tur başlayınca hepsi birden iptal edilir
function lboSonra(ms, fn) { const z = setTimeout(fn, ms); lbo.zaman.push(z); return z; }
function lboZamanSil() { lbo.zaman.forEach(clearTimeout); lbo.zaman = []; clearInterval(lbo.saat); lbo.saat = 0; }
function lboRng(tohum) { let s = (tohum * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---- Ağ paketi ----
function lboPaket() { return lbo.acik ? ["LB", 1, lbo.acik, lbo.tur, lbo.faz === "geri" ? 0 : lbo.faz === "bitti" ? 2 : 1, lbo.v].join("|") : ""; }
function lboCoz(gh) {
  const m = typeof gh === "string" ? /^LB\|1\|([123])\|(\d{1,12})\|([012])\|([0-9.TKM-]{0,60})$/.exec(gh) : null;
  return m ? { o: +m[1], tur: +m[2], d: +m[3], v: m[4] } : null;
}
function lboYaz() {
  if (lbo.yazSaat || !online.roomId || !online.uid) return;
  const bekle = Math.max(0, lbo.sonYaz + LBO.YAZ_ARA - performance.now());
  lbo.yazSaat = setTimeout(async () => {
    lbo.yazSaat = 0;
    const p = lboPaket(), oda = online.roomId;
    if (p === lbo.sonYazi || !oda || !online.uid) return;
    lbo.sonYaz = performance.now(); lbo.sonYazi = p;
    try { if (!await rtdb.patch(`rooms/${oda}/players/${online.uid}`, { gh: p || null })) lbo.sonYazi = "?"; } catch (_) { lbo.sonYazi = "?"; }
  }, bekle);
}

// Aynı oyunun aynı turundaki öbür oyuncular
const lboRakipler = () => Object.entries(lbo.uzak).filter(([, u]) => u.o === lbo.acik && u.tur === lbo.tur);
const lboEnYeni = (o) => Object.values(lbo.uzak).filter((u) => u.o === o).reduce((a, u) => Math.max(a, u.tur), 0);

// Oda kayıtları geldi (renderLobby ve yalnız mesaj/oyun değişen kayıtlar)
function lboGuncelle(players) {
  const uzak = {}, ben = online.uid;
  for (const [uid, p] of Object.entries(players || {})) {
    if (!p || uid === ben) continue;
    const c = lboCoz(p.gh); if (!c) continue;
    c.ad = String(p.name || "?"); uzak[uid] = c;
    const e = lbo.uzak[uid];
    if (lbo.hazir && !lbo.acik && (!e || e.o !== c.o) && performance.now() - lbo.duyuru > LBO.DUYURU_ARA) {
      lbo.duyuru = performance.now(); showToast(t("🎮 {ad} oynuyor: {oyun}. Sen de katıl!", { ad: c.ad, oyun: lboAd(c.o) }));
    }
  }
  lbo.uzak = uzak; lbo.hazir = true;
  const benim = players && players[ben];
  if (lbo.acik && benim && !benim.gh && lbo.sonYazi && performance.now() - lbo.sonYaz > 3000) { lbo.sonYazi = "?"; lboYaz(); } // kayıt yeniden kurulmuş
  lboKartlar();
  if (!lbo.acik) return;
  const yeni = lboEnYeni(lbo.acik);
  if (yeni > lbo.tur && (lbo.faz === "geri" || lbo.acik === 3)) { lboTur(yeni); return; } // aynı anda iki tur açılırsa büyük numara kalır
  if (lbo.acik === 3) lboTkmBak();
  lboTablo(); lboAltDugme();
}

// Kayıtlarda yalnız em/gh değiştiyse lobi baştan kurulmaz (oyun sırasında saniyede birkaç kayıt gelir)
function lboHafifMi(a, b) {
  const x = Object.keys(a || {}), y = Object.keys(b || {});
  if (!x.length || x.length !== y.length) return false;
  for (const u of y) {
    const p = a[u], q = b[u]; if (!p || !q) return false;
    for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) if (k !== "em" && k !== "gh" && p[k] !== q[k]) return false;
  }
  return true;
}
function lobiHafifGuncelle(players) {
  for (const [u, p] of Object.entries(players)) if (p) emojiUzakGeldi(u, p.name, p.em);
  lboGuncelle(players);
}

// ---- Lobideki oyun kartları ----
function lboKartlar() {
  const kap = lboId("lobi-oyunlar"); if (!kap) return;
  if (!kap.firstChild) {
    kap.innerHTML = `<p class="lbo-baslik"></p><div class="lbo-kartlar">${[1, 2, 3].map((o) => `<button type="button" class="lbo-kart" data-o="${o}" onclick="lboAc(${o})">
      <img src="${LBO_RESIM}${LBO_OYUN[o].resim}.webp" alt="" draggable="false"><b></b><small></small></button>`).join("")}</div>`;
  }
  kap.querySelector(".lbo-baslik").textContent = t("🎮 Beklerken oyna");
  kap.querySelectorAll(".lbo-kart").forEach((k) => {
    const o = +k.dataset.o, kisi = Object.values(lbo.uzak).filter((u) => u.o === o);
    const yazi = kisi.length ? t("▶ {ad} oynuyor", { ad: kisi.length > 1 ? kisi[0].ad + " +" + (kisi.length - 1) : kisi[0].ad }) : "";
    k.querySelector("b").textContent = lboAd(o);
    const s = k.querySelector("small"); if (s.textContent !== yazi) s.textContent = yazi;
    k.classList.toggle("dolu", !!kisi.length);
  });
}

// ---- Pencere ----
function lboAc(o) {
  if (!LBO_OYUN[o] || !lboLobide()) return;
  let p = lboId("lbo-ekran");
  if (!p) {
    p = document.createElement("div"); p.id = "lbo-ekran"; p.className = "lbo-ekran";
    p.innerHTML = `<div class="lbo-ust"><img id="lbo-simge" alt=""><div class="lbo-ustyazi"><b id="lbo-ad"></b><small id="lbo-bilgi"></small></div>
      <button type="button" id="lbo-kapat" class="lbo-kapat" onclick="lboKapat()" aria-label="✕">✕</button></div>
      <div class="lbo-orta"><div id="lbo-saha" class="lbo-saha"></div><div class="lbo-yan"><div id="lbo-tablo" class="lbo-tablo"></div>
      <button type="button" id="lbo-tekrar" class="btn btn-big btn-play" onclick="lboTekrar()"></button>
      <div class="lbo-mesajlar" id="lbo-mesajlar"></div>
      <button type="button" id="lbo-alt" class="btn"></button></div></div>`;
    document.body.appendChild(p);
    emojiSeritKur(lboId("lbo-mesajlar"));
  }
  lbo.acik = o;
  lboId("lbo-simge").src = `${LBO_RESIM}${LBO_OYUN[o].resim}.webp`;
  lboId("lbo-ad").textContent = lboAd(o); lboId("lbo-bilgi").textContent = t(LBO_OYUN[o].bilgi);
  p.classList.add("acik");
  lboTur(lboTurSec(o));
}
function lboKapat() {
  if (!lbo.acik) return;
  lboZamanSil(); lbo.acik = 0; lbo.faz = ""; lbo.v = "";
  const p = lboId("lbo-ekran"); if (p) p.classList.remove("acik");
  if (online.roomId) lboYaz();
}
function lboSifirla() { lboZamanSil(); clearTimeout(lbo.yazSaat); lbo.yazSaat = 0; lbo.uzak = {}; lbo.hazir = false; lbo.oynanan = {}; lbo.sonYazi = ""; if (lbo.acik) { lbo.acik = 0; const p = lboId("lbo-ekran"); if (p) p.classList.remove("acik"); } }

// Oynamadığım en yeni tur varsa ona katılırım, yoksa yeni tur açarım
function lboTurSec(o) {
  const y = lboEnYeni(o), k = Object.values(lbo.uzak).filter((u) => u.o === o && u.tur === y);
  const yeni = Math.max(Math.floor(Date.now() / 1000), y + 1, lbo.sonTur + 1);
  if (!y || lbo.oynanan[o] === y) return yeni;
  if (o === 3 && (k.every((u) => u.v.length >= LBO.TKM_EL) || (k.length === 1 && k[0].v.length))) return yeni; // bitmiş ya da tek başına süren karşılaşma baştan
  return y;
}
function lboTekrar() { if (lbo.acik) lboTur(lboTurSec(lbo.acik)); }

function lboTur(tur) {
  const o = lbo.acik; if (!o) return;
  lboZamanSil();
  Object.assign(lbo, { tur, sonTur: Math.max(lbo.sonTur, tur), v: "", puan: 0, el: 0, faz: "geri", secili: "", aciliyor: false, sonSira: "" });
  lbo.oynanan[o] = tur;
  const saha = lboId("lbo-saha"); saha.className = "lbo-saha lbo-saha-" + o; saha.onpointerdown = null;
  if (o === 3) { // geri sayım yok; süren karşılaşmaya katılan, açılmış elleri boş geçer
    const r = lboRakipler(); lbo.faz = "oyun"; lbo.el = r.length ? Math.min(...r.map(([, u]) => u.v.length)) : 0; lbo.v = "-".repeat(lbo.el);
    lboTkmKur();
  } else {
    saha.innerHTML = `<div class="lbo-geri" id="lbo-geri"></div>`;
    const n = LBO.GERI / 1000;
    for (let i = 0; i <= n; i++) lboSonra(i * 1000, () => {
      if (i === n) { lbo.faz = "oyun"; lboSes("yrsBasla", 0.5); (o === 1 ? lboYakalaBasla : lboParmakBasla)(); lboYaz(); return; }
      const g = lboId("lbo-geri"); if (g) { g.textContent = String(n - i); g.classList.remove("vur"); void g.offsetWidth; g.classList.add("vur"); }
      lboSes("yrsBip", 0.45);
    });
  }
  lboTablo(); lboAltDugme(); lboYaz();
}
function lboBitir() {
  lbo.faz = "bitti"; lboYaz(); lboRekorYaz(); lboTablo();
  const r = lboSiralama(), ben = r.find((x) => x.ben);
  lboSes(ben && ben.sira === 1 ? "win" : "pickup", 0.5);
}

// ---- Puan tablosu ----
const lboMs = (v) => { const a = v ? v.split(".").map(Number).filter(Number.isFinite) : []; return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0; };
function lboTkmPuan(listeler) { // her elde yenilen her rakip için 1 puan; yalnız herkesin seçtiği eller sayılır
  const n = Math.min(LBO.TKM_EL, lbo.el), YENER = { T: "M", M: "K", K: "T" };
  return listeler.map((a) => { let p = 0; for (let i = 0; i < n; i++) for (const b of listeler) if (b !== a && YENER[a[i]] && YENER[a[i]] === b[i]) p++; return p; });
}
function lboRobotSecim(el) { const r = lboRng(lbo.tur * 7 + el * 131 + 5); r(); r(); return "TKM"[Math.floor(r() * 3)]; }
function lboSiralama() {
  const o = lbo.acik, l = [{ ad: save.playerName || t("Sen"), ben: true, v: lbo.v, d: lbo.faz === "bitti" ? 2 : 1 }, ...lboRakipler().map(([, u]) => ({ ad: u.ad, v: u.v, d: u.d }))];
  if (o === 3 && l.length === 1) { let v = ""; for (let i = 0; i < Math.max(lbo.el, 0); i++) v += lboRobotSecim(i); l.push({ ad: t("👻 Hayalet"), v, d: 1, robot: true }); }
  if (o === 1) l.forEach((x) => { x.p = Number(x.v) || 0; x.yazi = "👻 " + x.p; });
  else if (o === 2) l.forEach((x) => { const m = lboMs(x.v), n = x.v ? x.v.split(".").length : 0; x.p = m ? -m : -1e6; x.yazi = m ? t("{ms} ms", { ms: m }) + (x.d === 2 ? "" : ` · ${n}/${LBO.PARMAK_EL}`) : "…"; });
  else { const p = lboTkmPuan(l.map((x) => new String(x.v))); l.forEach((x, i) => { x.p = p[i]; x.yazi = "⭐ " + p[i]; }); }
  l.sort((a, b) => b.p - a.p); l.forEach((x, i) => { x.sira = i && l[i - 1].p === x.p ? l[i - 1].sira : i + 1; });
  return l;
}
function lboTablo() {
  const kap = lboId("lbo-tablo"); if (!kap || !lbo.acik) return;
  const l = lboSiralama(), herkes = lbo.faz === "bitti" && l.every((x) => x.d === 2 || x.robot || lbo.acik === 3);
  let bas = "";
  if (lbo.faz === "bitti") {
    const bir = l.filter((x) => x.sira === 1);
    if (l.length < 2) bas = lbo.rekorYeni ? t("🏅 Yeni rekor!") : t("🏅 Rekorun: {puan}", { puan: lboRekorYazi() });
    else if (!herkes) bas = t("⏳ Öbürleri bitiriyor…");
    else bas = bir.length > 1 ? t("🤝 Berabere!") : bir[0].ben ? t("🏆 Sen kazandın!") : t("🏆 {ad} kazandı!", { ad: bir[0].ad });
  }
  const h = (bas ? `<p class="lbo-sonuc">${escapeHtml(bas)}</p>` : "") + l.map((x) => {
    const bekle = lbo.acik === 3 && lbo.faz === "oyun" && !x.robot && !lbo.aciliyor ? (x.v.length > lbo.el ? " ✓" : " 💭") : "";
    return `<div class="lbo-kisi${x.ben ? " ben" : ""}"><span>${x.p > 0 && x.sira === 1 || lbo.acik === 2 && x.sira === 1 && x.p > -1e6 ? "🏆" : x.sira + "."}</span><b>${escapeHtml(x.ad)}${bekle}</b><i>${escapeHtml(x.yazi)}</i></div>`;
  }).join("");
  if (kap._h !== h) { kap._h = h; kap.innerHTML = h; }
  const d = lboId("lbo-tekrar"), y = lboEnYeni(lbo.acik), katil = y > lbo.tur && lbo.acik !== 3;
  d.style.display = lbo.faz === "bitti" ? "" : "none";
  d.textContent = katil ? t("▶ Yeni tura katıl") : t("🔁 Tekrar oyna");
  d.classList.toggle("cagri", katil);
}
// Pencere açıkken de hazır olunur, kurucu oyunu başlatır
function lboAltDugme() {
  const d = lboId("lbo-alt"), r = online.cachedRoom; if (!d || !r) return;
  const P = r.players || {}, ben = P[online.uid], u = Object.keys(P), basla = online.isHost && u.length >= 2 && u.every((x) => P[x] && P[x].ready);
  d.textContent = basla ? t("▶ BAŞLAT") : ben && ben.ready ? t("✓ HAZIRIM") : t("HAZIR OL");
  d.classList.toggle("hazir", !basla && !!(ben && ben.ready));
  d.onclick = basla ? () => startMpGame() : () => toggleReady();
}

// ---- Kişisel rekor (yalnız bu cihazda) ----
function lboRekorlar() { try { return JSON.parse(localStorage.getItem(LBO.REKOR)) || {}; } catch (_) { return {}; } }
function lboRekorYaz() {
  const o = lbo.acik, r = lboRekorlar(), p = o === 1 ? Number(lbo.v) || 0 : o === 2 ? lboMs(lbo.v) : 0;
  lbo.rekorYeni = o !== 3 && p > 0 && (!r[o] || (o === 1 ? p > r[o] : p < r[o]));
  if (lbo.rekorYeni) { r[o] = p; try { localStorage.setItem(LBO.REKOR, JSON.stringify(r)); } catch (_) {} }
}
function lboRekorYazi() { const x = lboRekorlar()[lbo.acik]; return x ? (lbo.acik === 1 ? "👻 " + x : t("{ms} ms", { ms: x })) : "–"; }

// ---- 1: Hayalet Yakala ----
// Çizelge turdan üretilir: [çıkış anı, kazan, tür (0 hayalet +1, 1 fenerli +3, 2 balkabağı −1), kalma süresi]
function lboCizelge(tur) {
  const r = lboRng(tur), l = [], dolu = new Array(9).fill(0); r(); r();
  for (let z = 200; z < LBO.SURE - 700;) {
    const k = z / LBO.SURE, kal = 1350 - 500 * k, bos = []; for (let i = 0; i < 9; i++) if (dolu[i] <= z) bos.push(i);
    const h = bos[Math.floor(r() * bos.length)], s = r(), tip = s < 0.1 ? 1 : s < 0.28 ? 2 : 0, sure = Math.round(tip === 1 ? kal * 0.75 : kal);
    if (h !== undefined) { l.push([Math.round(z), h, tip, sure]); dolu[h] = z + sure + 350; }
    z += (720 - 300 * k) * (0.75 + r() * 0.5);
  }
  return l;
}
function lboYakalaBasla() {
  const saha = lboId("lbo-saha");
  saha.innerHTML = `<div class="lbo-sure"><i id="lbo-sure"></i></div><div class="lbo-izgara">${Array.from({ length: 9 }, (_, i) =>
    `<div class="lbo-goz" data-i="${i}"><img class="lbo-kazan" src="${LBO_RESIM}kazan.webp" alt="" draggable="false"><div class="lbo-pencere"><img class="lbo-cikan" alt="" draggable="false"></div></div>`).join("")}</div>`;
  const s = lboId("lbo-sure"); s.style.transitionDuration = LBO.SURE + "ms"; void s.offsetWidth; s.style.transform = "scaleX(0)";
  const goz = [...saha.querySelectorAll(".lbo-goz")];
  lbo.v = "0";
  for (const [z, h, tip, sure] of lboCizelge(lbo.tur)) lboSonra(z, () => {
    const g = goz[h], im = g.querySelector(".lbo-cikan");
    im.src = tip === 2 ? LBO_RESIM + "balkabagi.webp" : LBO_KARE + (tip === 1 ? "fener-1.webp" : "ceee-4.webp");
    g._tip = tip; g.classList.remove("vuruldu"); g.classList.add("acik");
    lboSonra(sure, () => g.classList.remove("acik"));
  });
  saha.onpointerdown = (ev) => {
    const g = ev.target.closest && ev.target.closest(".lbo-goz"); if (!g || lbo.faz !== "oyun" || !g.classList.contains("acik")) return;
    ev.preventDefault(); g.classList.remove("acik"); g.classList.add("vuruldu");
    const p = [1, 3, -1][g._tip]; lbo.puan = Math.max(0, lbo.puan + p); lbo.v = String(lbo.puan);
    if (g._tip !== 2) g.querySelector(".lbo-cikan").src = LBO_KARE + "ceee-5.webp";
    const y = document.createElement("span"); y.className = "lbo-arti" + (p < 0 ? " eksi" : ""); y.textContent = (p > 0 ? "+" : "−") + Math.abs(p); g.appendChild(y); setTimeout(() => y.remove(), 700);
    lboSes(p < 0 ? "bulYanlis" : p > 1 ? "yrsJeton" : "pickup", 0.55);
    lboTablo(); lboYaz();
  };
  lboSonra(LBO.SURE, () => { goz.forEach((g) => g.classList.remove("acik")); lboBitir(); });
}

// ---- 2: Hızlı Parmak ----
function lboParmakBasla() {
  const saha = lboId("lbo-saha"), r = lboRng(lbo.tur), sureler = []; let durum = "", t0 = 0;
  r(); r(); const bekleme = Array.from({ length: LBO.PARMAK_EL }, () => 1300 + r() * 2400);
  saha.innerHTML = `<div class="lbo-parmak"><img src="${LBO_KARE}ceee-2.webp" alt="" draggable="false"><p></p></div>`;
  const kap = saha.firstChild, im = kap.querySelector("img"), yazi = kap.querySelector("p");
  new Image().src = LBO_KARE + "ceee-4.webp"; // ilk açılış resmi beklemesin
  const goster = (s, kare, y) => { durum = s; kap.className = "lbo-parmak " + s; im.src = LBO_KARE + kare + ".webp"; yazi.textContent = y; };
  const elBitti = (ms, y) => {
    lboZamanSil(); sureler.push(Math.round(ms)); lbo.v = sureler.join(".");
    goster("ara", ms >= LBO.PARMAK_ERKEN ? "ceee-3" : "ceee-5", y); lboTablo(); lboYaz();
    lboSonra(1300, () => (sureler.length >= LBO.PARMAK_EL ? lboBitir() : elBasla()));
  };
  const elBasla = () => {
    goster("bekle", "ceee-2", t("Bekle…"));
    lboSonra(bekleme[sureler.length], () => {
      goster("simdi", "ceee-4", t("ŞİMDİ!")); t0 = 0; lboSes("ftaBelir", 0.5);
      requestAnimationFrame(() => { t0 = performance.now(); });
      lboSonra(LBO.PARMAK_SON, () => elBitti(LBO.PARMAK_SON, t("Geç kaldın!")));
    });
  };
  saha.onpointerdown = (ev) => {
    ev.preventDefault();
    if (durum === "bekle") { lboSes("bulYanlis", 0.5); elBitti(LBO.PARMAK_ERKEN, t("Erken bastın!")); }
    else if (durum === "simdi" && t0) { const ms = Math.max(1, performance.now() - t0); lboSes("pickup", 0.6); elBitti(Math.min(ms, LBO.PARMAK_SON), t("{ms} ms", { ms: Math.round(ms) })); }
  };
  elBasla();
}

// ---- 3: Taş Kâğıt Makas ----
const LBO_EL = { T: ["tas", "Taş"], K: ["kagit", "Kâğıt"], M: ["makas", "Makas"] };
function lboTkmKur() {
  const saha = lboId("lbo-saha");
  saha.innerHTML = `<div class="lbo-tkm"><p id="lbo-tkm-yazi"></p><div id="lbo-eller" class="lbo-eller"></div><div class="lbo-secim">${Object.entries(LBO_EL).map(([k, [r, a]]) =>
    `<button type="button" data-s="${k}" onclick="lboTkmSec('${k}')"><img src="${LBO_RESIM}${r}.webp" alt="" draggable="false"><b>${escapeHtml(t(a))}</b></button>`).join("")}</div></div>`;
  lboTkmYeniEl();
}
function lboTkmYeniEl() {
  lbo.aciliyor = false; lbo.secili = lbo.v[lbo.el] || ""; clearInterval(lbo.saat); lbo.saat = 0;
  const e = lboId("lbo-eller"); if (e) e.innerHTML = "";
  lboTkmDugmeler();
  let tek = 0; // herkes seçti, bir ben kaldım: 12 sn sonra kendiliğinden seçilir ki kimse beklemesin
  lbo.saat = setInterval(() => { const r = lboRakipler(); if (lbo.v.length > lbo.el || !r.length || r.some(([, u]) => u.v.length <= lbo.el)) { tek = 0; return; } tek += 1000; if (tek >= LBO.TKM_BEKLE) lboTkmSec(lboRobotSecim(lbo.el + 50)); }, 1000);
  lboTkmBak();
}
function lboTkmDugmeler() {
  const y = lboId("lbo-tkm-yazi"), sec = lbo.v.length > lbo.el;
  if (y) y.textContent = `${Math.min(lbo.el + 1, LBO.TKM_EL)}/${LBO.TKM_EL} · ${sec ? t("Öbürleri seçiyor…") : t("Birini seç!")}`;
  document.querySelectorAll("#lbo-saha .lbo-secim button").forEach((b) => { b.disabled = sec || lbo.aciliyor || lbo.faz !== "oyun"; b.classList.toggle("secili", b.dataset.s === lbo.secili); });
}
function lboTkmSec(s) {
  if (lbo.acik !== 3 || lbo.faz !== "oyun" || lbo.aciliyor || lbo.v.length > lbo.el || !LBO_EL[s]) return;
  lbo.v += s; lbo.secili = s; lboSes("click", 0.7); lboTkmDugmeler(); lboTablo(); lboYaz(); lboTkmBak();
}
function lboTkmBak() {
  if (lbo.acik !== 3 || lbo.faz !== "oyun" || lbo.aciliyor || lbo.v.length <= lbo.el) return;
  const r = lboRakipler(); if (r.some(([, u]) => u.v.length <= lbo.el)) return;
  const el = lbo.el, l = r.length ? r.map(([, u]) => [u.ad, u.v[el]]) : [[t("👻 Hayalet"), lboRobotSecim(el)]];
  lbo.aciliyor = true; lboTkmDugmeler();
  const e = lboId("lbo-eller");
  e.innerHTML = [[save.playerName || t("Sen"), lbo.v[el]], ...l].map(([ad, s]) => `<div><img src="${LBO_RESIM}${(LBO_EL[s] || LBO_EL.T)[0]}.webp" alt="" class="${LBO_EL[s] ? "" : "yok"}"><small>${escapeHtml(ad)}</small></div>`).join("");
  const once = lboSiralama().find((x) => x.ben).p; lbo.el = el + 1; const fark = lboSiralama().find((x) => x.ben).p - once;
  const y = lboId("lbo-tkm-yazi"); if (y) y.textContent = fark ? t("⭐ +{n} puan!", { n: fark }) : t("Bu el puan yok");
  lboSes(fark ? "pickup" : "bulBirak", 0.6); lboTablo();
  lboSonra(LBO.TKM_AC, () => { if (lbo.el >= LBO.TKM_EL) { lboBitir(); lboTkmDugmeler(); const z = lboId("lbo-tkm-yazi"); if (z) z.textContent = ""; } else lboTkmYeniEl(); lboTablo(); });
}

// Uygulama arka plana geçince öbürleri beni beklemesin
document.addEventListener("visibilitychange", () => { if (document.hidden && lbo.acik) lboKapat(); });
