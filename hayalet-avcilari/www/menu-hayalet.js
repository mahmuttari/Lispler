/* ============================================================
   MNH1 (27 Aralık 2026): Ana menünün dört hayaleti.
   Kullanıcı: "Bu hayaletler çok anlamsızca elini kaldırıp indirip duruyor. Daha makul, daha mantıklı, eğlenceli, sevecen
   hareketler yapsınlar. Bir de böyle üst üste gelmesinler bir şeylerle."
   Her hayaletin küçük bir öyküsü var: "ceee" oynayan, fener bekçisi, bulutunda uyuyan, bulutun arkasına saklanan.
   Pozlar ChatGPT resmi (gorsel/menu-hayalet/<ad>-1…6.webp, istem gorsel/CHATGPT-ISTEMI-MENU-HAYALET.md); poz geçişi ve
   gövde hareketi kodla (Web Animations: yalnız transform/opacity, kare başına JS yok). Sıralar sabittir, rastgelelik yok.
   Yerleşim sahnenin ölçüsünden hesaplanır: her hayaletin kendi yeri vardır, yer yoksa alttaki/üstteki gösterilmez.
   ============================================================ */
const MENU_HAYALET_OYKU = {
  // [poz, süre ms, gövde hareketi, ek]
  ceee: [
    [1, 2600, "salin"], [2, 1500, "kapan"], [3, 1100, "egilSol"], [2, 900, "kapan"], [4, 1500, "zipla"], [5, 1900, "kikir"],
    [1, 2400, "salin"], [6, 2800, "saril", "kalp"], [1, 2200, "salin"],
  ],
  fener: [
    [1, 2600, "salin"], [2, 1900, "egilSol"], [1, 1100, "dogrul"], [3, 1900, "uzan", "ates"], [4, 2300, "dur"], [6, 1600, "zipla"],
    [1, 2200, "salin"], [5, 3000, "saril"],
  ],
  uyku: [
    [1, 2600, "soluk"], [2, 2600, "soluk"], [1, 2600, "soluk"], [2, 1900, "soluk"], [3, 1300, "irkil"], [4, 1700, "esne"],
    [5, 1700, "gerin"], [6, 3000, "uyukla"],
  ],
  bakan: [
    [1, 1900, "dur"], [2, 1500, "yuksel"], [3, 1500, "dur"], [1, 1100, "sin"], [4, 1700, "yuksel"], [5, 1800, "kikir"], [4, 1500, "dur"], [6, 1000, "sin"],
  ],
};
// Gövde hareketleri: dönüşüm kökü alt orta. Küçük tutulur; kutudan taşmaz.
const MENU_HAYALET_HAREKET = {
  salin: [["none", "translateY(-3%) rotate(-2.5deg)", "none", "translateY(-3%) rotate(2.5deg)", "none"], 0],
  dur: [["none", "scale(1.012,0.985)", "none"], 0],
  dogrul: [["rotate(-3deg)", "rotate(1.5deg)", "none"], 600],
  kapan: [["none", "scale(1.05,0.92)", "scale(0.98,1.02)", "none"], 520],
  egilSol: [["none", "rotate(-7deg) translateX(-2%)", "rotate(-6deg) translateX(-2%)", "none"], 0],
  uzan: [["none", "scale(0.97,1.05) rotate(3deg)", "scale(0.97,1.05) rotate(3deg)", "none"], 0],
  zipla: [["none", "scale(1.08,0.88)", "translateY(-7%) scale(0.95,1.05)", "scale(1.05,0.94)", "none"], 760],
  kikir: [["none", "translateY(-2.5%) rotate(-2deg)", "translateY(0) rotate(1.5deg)", "translateY(-2.5%) rotate(2deg)", "none"], 420, 4],
  saril: [["none", "rotate(-5deg) scale(1.03)", "rotate(4deg) scale(1.03)", "rotate(-4deg) scale(1.03)", "none"], 0],
  soluk: [["none", "scale(1.03,1.05)", "none"], 0],
  irkil: [["none", "translateY(-5%) scale(0.97,1.04)", "scale(1.04,0.95)", "none"], 480],
  esne: [["none", "scale(0.97,1.06)", "scale(0.97,1.06)", "scale(1.02,0.97)", "none"], 0],
  gerin: [["none", "scale(0.96,1.05) rotate(-3deg)", "scale(0.96,1.05) rotate(3deg)", "none"], 0],
  uyukla: [["none", "rotate(3deg)", "rotate(6deg)", "rotate(1deg)", "rotate(6deg)", "none"], 0],
  yuksel: [["translateY(5%) scale(1.03,0.94)", "translateY(-2%) scale(0.98,1.03)", "none"], 460],
  sin: [["translateY(-3%)", "scale(1.03,0.95)", "none"], 380],
};
const _menuHayalet = { liste: [], acik: false, gozlemci: null };

function _mhAz() { return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches; }

function _mhOyuncu(kap, ad, gecikme) {
  const govde = document.createElement("span");
  govde.className = "mh-govde";
  const pozlar = [];
  for (let i = 1; i <= 6; i++) {
    const im = document.createElement("img");
    im.className = "mh-poz"; im.alt = ""; im.draggable = false; im.decoding = "async";
    im.src = `gorsel/menu-hayalet/${ad}-${i}.webp`;
    if (i === 1) im.classList.add("acik");
    govde.appendChild(im); pozlar.push(im);
  }
  kap.textContent = "";
  kap.appendChild(govde);
  const ek = { fener: ["ks21", "mh-ates"], ceee: ["ks24", "mh-kalp"] }[ad];
  let ekIm = null;
  if (ek) { ekIm = document.createElement("img"); ekIm.className = ek[1]; ekIm.alt = ""; ekIm.draggable = false; ekIm.src = `gorsel/kasaba/${ek[0]}.webp`; kap.appendChild(ekIm); }
  return { kap, ad, govde, pozlar, ekIm, adim: 0, poz: 1, saat: 0, gecikme, gorunur: true, bekle: false };
}
function _mhPoz(h, no, ani) {
  if (no === h.poz) return;
  const eski = h.pozlar[h.poz - 1], yeni = h.pozlar[no - 1];
  h.poz = no;
  for (const p of h.pozlar) { for (const a of p.getAnimations()) a.cancel(); p.classList.toggle("acik", p === yeni); }
  if (ani || !yeni.animate) return;
  // Çok kısa geçiş: eski poz alttayken yenisi belirir, sonra eski kalkar (uzun geçişte iki yüz üst üste görünüyordu)
  yeni.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60 });
  eski.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 60 });
}
function _mhHareket(h, ad, sure) {
  const t = MENU_HAYALET_HAREKET[ad];
  if (!t || !h.govde.animate) return;
  h.govde.animate(t[0].map((d) => ({ transform: d })), { duration: t[1] || sure, iterations: t[2] || 1, easing: "ease-in-out" });
}
function _mhEk(h, ek, sure) {
  if (!h.ekIm || !h.ekIm.animate) return;
  if (ek === "ates") { // ateşböceği yukarıdan süzülür, buruna konar; sonraki pozda (4) resimde burundadır
    h.ekIm.animate([
      { opacity: 0, transform: "translate(150%,-90%) scale(0.7)" }, { opacity: 1, transform: "translate(70%,-120%) scale(0.9)", offset: 0.25 },
      { opacity: 1, transform: "translate(90%,-30%) scale(1)", offset: 0.55 }, { opacity: 1, transform: "translate(-10%,-60%) scale(0.9)", offset: 0.8 },
      { opacity: 1, transform: "translate(0,0) scale(0.6)" },
    ], { duration: sure, easing: "ease-in-out" });
  } else if (ek === "kalp") {
    h.ekIm.animate([
      { opacity: 0, transform: "translate(0,40%) scale(0.4)" }, { opacity: 1, transform: "translate(18%,-10%) scale(1)", offset: 0.35 },
      { opacity: 0, transform: "translate(-12%,-90%) scale(0.8)" },
    ], { duration: 1500, delay: 500, easing: "ease-out" });
  }
}
function _mhAdim(h) {
  h.saat = 0;
  if (!_menuHayalet.acik || !h.gorunur || h.bekle) return;
  const o = MENU_HAYALET_OYKU[h.ad], [poz, sure, hareket, ek] = o[h.adim % o.length];
  h.adim = (h.adim + 1) % o.length;
  _mhPoz(h, poz); _mhHareket(h, hareket, sure);
  if (ek) _mhEk(h, ek, sure);
  h.saat = setTimeout(_mhAdim, sure, h);
}
function _mhBaslat(h, ms) { clearTimeout(h.saat); h.saat = setTimeout(_mhAdim, ms, h); }
function _mhDurdur(h) {
  clearTimeout(h.saat); h.saat = 0;
  for (const e of [h.govde, h.ekIm, ...h.pozlar]) if (e && e.getAnimations) for (const a of e.getAnimations()) a.cancel();
}

/* Yerler: ışığın iki yanında birer sütun; sütun üst ve alt göze bölünür. Kısa sahnede tek göz kalır.
   Yarasa üst gözlerle ışığın arasındaki boşlukta uçar (genişliği burada ölçülür). */
function menuHayaletYerles() {
  const dekor = document.getElementById("menu-dekor");
  if (!dekor || !_menuHayalet.liste.length) return;
  const W = dekor.clientWidth, H = dekor.clientHeight;
  if (W < 50 || H < 50) return;
  const ka = document.getElementById("hunter-kaide");
  const kaide = (ka && ka.offsetWidth) || H * 0.57, yan = (W - kaide) / 2, ara = 6, kenar = 4;
  let g = Math.floor((H - ara - 2 * kenar) / 2);
  const tek = g < 46;
  if (tek) g = H - 2 * kenar;
  g = Math.max(46, Math.min(g, Math.floor(yan - 10), 150));
  const yer = (h, sol, ust, goster) => {
    if (h.gorunur !== goster) { h.gorunur = goster; if (goster && _menuHayalet.acik && !_mhAz()) _mhBaslat(h, 300); else if (!goster) _mhDurdur(h); }
    h.kap.style.cssText = goster ? `left:${Math.round(sol)}px;top:${Math.round(ust)}px;width:${g}px;height:${g}px` : "display:none";
  };
  const [ceee, fener, uyku, bakan] = _menuHayalet.liste;
  const alt = H - g - kenar, ic = Math.min(10, Math.max(0, yan - g - 12));
  yer(ceee, kenar, tek ? alt : kenar, true);
  yer(fener, W - g - kenar, kenar, !tek);
  yer(uyku, kenar + ic, alt, !tek);
  yer(bakan, W - g - kenar - (tek ? 0 : ic), alt, true);
  const yolKenar = kenar + g + (tek ? 0 : ic) + 2;
  dekor.style.setProperty("--yol-kenar", yolKenar + "px");
  dekor.style.setProperty("--yol-boy", Math.round((W - 2 * yolKenar) * 1.06 + 210) + "px"); // kuyruğuyla birlikte tümüyle çıkar
  // Yarasa boşluğu: ışık huzmesi yukarıda dar olduğundan üst yarıda yer vardır
  const y0 = kenar + g + 4, y1 = W / 2 - H * 0.2 - 4, boy = Math.min(44, (y1 - y0) * 0.72);
  const yarasa = document.getElementById("dekor-yarasa");
  if (yarasa) {
    yarasa.classList.toggle("yer-yok", boy < 20);
    const orta = (y0 + y1) / 2, gez = Math.max(0, (y1 - y0 - boy) / 2);
    yarasa.style.width = boy + "px"; yarasa.style.height = boy * 0.83 + "px";
    yarasa.style.setProperty("--yar-x", orta - boy / 2 + "px");
    yarasa.style.setProperty("--yar-sag", W - 2 * orta + "px"); // sağ boşluğun aynası
    yarasa.style.setProperty("--yar-gez", gez + "px");
    yarasa.style.setProperty("--yar-in", Math.max(4, H * 0.1) + "px");
  }
}
function menuHayaletKur() {
  const kutu = document.getElementById("dekor-hayaletler"), bakan = document.getElementById("dekor-bakan"), dekor = document.getElementById("menu-dekor");
  if (!kutu || !bakan || !dekor || _menuHayalet.liste.length) return;
  document.getElementById("screen-menu").classList.add("mnh");
  kutu.textContent = "";
  ["ceee", "fener", "uyku"].forEach((ad, i) => {
    const h = document.createElement("div");
    h.className = "dekor-hayalet dekor-hayalet-" + (i + 1) + " mh-" + ad;
    kutu.appendChild(h);
    _menuHayalet.liste.push(_mhOyuncu(h, ad, [900, 2300, 400][i])); // sabit gecikmeler: dördü birden oynamaz
  });
  const b = _mhOyuncu(bakan, "bakan", 3200);
  _menuHayalet.liste.push(b);
  // Dokununca ürker, bulutun arkasına siner; 8 sn sonra (game.js "gizli" sınıfını kaldırınca) oyuna döner
  bakan.addEventListener("click", () => {
    b.bekle = true; clearTimeout(b.saat);
    _mhPoz(b, 6); _mhHareket(b, "irkil", 480);
    b.saat = setTimeout(() => {
      _mhPoz(b, 1); _mhHareket(b, "sin", 380);
      b.saat = setTimeout(() => { b.bekle = false; b.adim = 1; _mhAdim(b); }, 7400);
    }, 700);
  });
  if (typeof ResizeObserver === "function") { _menuHayalet.gozlemci = new ResizeObserver(menuHayaletYerles); _menuHayalet.gozlemci.observe(dekor); }
  else window.addEventListener("resize", menuHayaletYerles);
  menuHayaletYerles();
}
function menuHayaletDurum(acik) {
  acik = !!acik;
  if (acik && !_menuHayalet.liste.length) menuHayaletKur();
  if (acik === _menuHayalet.acik) return;
  _menuHayalet.acik = acik;
  for (const h of _menuHayalet.liste) {
    _mhDurdur(h); h.bekle = false;
    if (acik && !_mhAz()) _mhBaslat(h, h.gecikme);
  }
  if (acik) menuHayaletYerles();
}
