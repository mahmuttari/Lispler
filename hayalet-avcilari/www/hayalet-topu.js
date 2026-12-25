// Hayalet Topu HTP1 (DENEME): 2'ye 2 maç ekranı. Kurallar ve ağ yumuşatması cekirdek/hayalet-topu.js'te. Yalnız adreste ?htp=1 varken yüklenir
// (index.html); menüde yeri yok, normal oyunu ve çevrimiçi odaları etkilemez, hiçbir sunucuya veri göndermez.
//   ?htp=1                                   tek başına: sen + 3 robot
//   ?htp=1&hoda=A&hn=4&hben=0..3             aynı bilgisayarda birden çok sekme (BroadcastChannel); boş koltukları robot doldurur
//   &gecikme=60&oyna=30                      yapay tek yön gecikme ve oynama (ms)
// Koltuk 0 hakemdir; giderse en küçük koltuklu oyuncu maçı son görüntüden sürdürür.
// Ayar (Mahmut onaylamadı, kolay değişsin): HTP_AYAR.
const HTP_AYAR = { sure: 90, kacBolumdeBir: 4, atlanabilir: true, odul: { kazanan: 600, kaybeden: 400, berabere: 500 }, topHz: 20, yerHz: 20 };
const HTP = Cekirdek.hayaletTopu, HTP_A = HTP.A;
const htp = { m: null, resim: {}, raf: 0, tus: {}, kol: null, cek: false };

function htpResim(ad) { if (!htp.resim[ad]) { const im = new Image(); im.src = "gorsel/htp/" + ad + ".webp"; htp.resim[ad] = im; } return htp.resim[ad]; }
function htpHazir(im) { return im && im.complete && im.naturalWidth > 0; }
function htpSes(ad, v) { try { if (typeof yrsSes === "function") yrsSes(ad, v); } catch (_) {} }

// ---- Yerel ağ: sekmeler arası, yapay gecikmeli, sıralı teslim ----
function htpAg(sec, al) {
  if (!sec.oda) return { yolla() {}, kapat() {} };
  const k = new BroadcastChannel("htp-" + sec.oda); let son = 0;
  k.onmessage = (e) => {
    const z = Date.now(), v = Math.max(son, z + sec.gecikme + Math.random() * sec.oyna); son = v; // tek yönlü sıra: takılan arkadakini bekletir
    setTimeout(() => al(e.data), v - z);
  };
  return { yolla: (m) => k.postMessage(m), kapat: () => k.close() };
}

function htpBaslat(sec) {
  htpKapat();
  const n = Math.max(2, Math.min(6, sec.n || 4)), karakterler = Object.keys(CHARACTERS), benK = save.selectedChar || "kinkin";
  const oy = {};
  for (let i = 0; i < n; i++) {
    const takim = i % 2, sat = i >> 1, o = { id: String(i), takim, robot: i !== sec.ben, x: takim ? HTP_A.W - 300 : 300, y: n > 2 ? 200 + 300 * sat / Math.max(1, Math.ceil(n / 2) - 1) : 350, aci: takim ? Math.PI : 0, cek: false,
      yurume: 0, karakter: i === sec.ben ? benK : karakterler[(i * 3 + 1) % karakterler.length], sonGelen: 0, rnd: HTP.rng(i + 11) };
    o.hx = o.x; o.hy = o.y; o.ha = o.aci; oy[i] = o;
  }
  const m = htp.m = { sec, oy, ben: String(sec.ben), v: HTP.gorunum({ ben: String(sec.ben), takim: sec.ben % 2 }), d: null, tmp: HTP.tampon(), sonG: 0, sonY: 0, birikim: 0, hakemGorulen: Date.now(), t: 0,
    olay: 0, parca: [], sarsinti: 0, yazi: null, olcum: { kare: 0, zip: 0, ek: 0, sx: null, sy: null, devral: 0 }, bitti: false };
  if (sec.ben === 0) m.d = HTP.olustur({ tohum: Date.now() & 0xffff, sure: sec.sure || HTP_AYAR.sure, oyuncular: Object.values(oy).map((o) => ({ id: o.id, takim: o.takim })) });
  m.ag = htpAg(sec, (x) => htpGeldi(m, x));
  htpEkran(m);
  let once = performance.now();
  const kare = (an) => { if (htp.m !== m) return; const dt = Math.max(0, Math.min(0.1, (an - once) / 1000)); once = an; htpKare(m, dt); htpCiz(m); htp.raf = requestAnimationFrame(kare); };
  htp.raf = requestAnimationFrame(kare);
  htpSes("yrsBasla", 0.7);
}
function htpGeldi(m, x) {
  if (htp.m !== m) return;
  const z = Date.now();
  if (x.g) { // hakem görüntüsü (metin). Adalet payı: erken alan bekler
    if (m.d) { if (x.h < m.sec.ben) m.d = null; else return; } // iki hakem kaldıysa küçük koltuk sürdürür
    m.hakemGorulen = z; m.hakem = x.h; if (x.r) for (const id in m.oy) if (id !== m.ben) m.oy[id].robot = x.r.includes(id);
    const g = HTP.coz(x.g); if (!g) return;
    const bek = Math.max(0, g.z + (x.p || 0) - z); bek > 0 ? setTimeout(() => m.v.al(g), bek) : m.v.al(g);
  } else if (x.y && m.oy[x.y] && x.y !== m.ben) {
    const o = m.oy[x.y]; o.hx = x.x; o.hy = x.yy; o.ha = x.a; if (x.k) o.karakter = x.k; o.cekU = x.c;
    if (!x.b) { o.robot = false; o.sonGelen = z; }
    if (m.d && !o.robot) m.tmp.ekle(o.id, { x: x.x, y: x.yy, aci: x.a, cek: x.c }, x.z, z);
  }
}
function htpYon() {
  let x = 0, y = 0; const k = htp.tus;
  if (k.sol) x--; if (k.sag) x++; if (k.ust) y--; if (k.alt) y++;
  if (htp.kol) { x = htp.kol.dx; y = htp.kol.dy; }
  const u = Math.hypot(x, y); return u > 1 ? [x / u, y / u] : u < 0.15 ? [0, 0] : [x, y];
}
function htpKare(m, dt) {
  const z = Date.now(), ben = m.oy[m.ben], g = m.v.g, tutan = m.v.atis ? null : g && g.k; m.t += dt;
  // Kendi oyuncum: gecikmesiz
  const [yx, yy] = htpYon(), once = ben.cek;
  if (!m.bitti) {
    if (m.sec.oto) HTP.robot(ben, m.v, tutan, m.oy, ben.rnd, dt);
    else {
      ben.x = Math.max(HTP_A.OYUNCU_R, Math.min(HTP_A.W - HTP_A.OYUNCU_R, ben.x + yx * HTP_A.YURU * dt)); ben.y = Math.max(HTP_A.OYUNCU_R, Math.min(HTP_A.H - HTP_A.OYUNCU_R, ben.y + yy * HTP_A.YURU * dt));
      ben.cek = htp.cek || !!htp.tus.cek;
      const tx = m.v.x - ben.x, ty = m.v.y - ben.y; // çekerken yakındaki hayalete kendiliğinden döner (küçük çocuk için)
      const hedef = ben.cek && tutan !== m.ben && Math.hypot(tx, ty) < HTP_A.CEK_R * 1.2 ? Math.atan2(ty, tx) : yx || yy ? Math.atan2(yy, yx) : null;
      if (hedef !== null) ben.aci += HTP.aciFark(hedef, ben.aci) * Math.min(1, 14 * dt);
    }
  }
  if (once && !ben.cek && m.v.birakildi(z, m.oy)) htpSes("yrsTurbo", 0.6);
  for (const id in m.oy) { const o = m.oy[id], ox = o.x, oy = o.y;
    if (id !== m.ben) {
      if (!o.robot && z - o.sonGelen > 4000) o.robot = true; // düşen oyuncunun yerini robot alır
      if (m.d && o.robot) { if (!m.bitti) HTP.robot(o, m.v, tutan, m.oy, o.rnd, dt); o.hx = o.x; o.hy = o.y; o.ha = o.aci; o.cekU = o.cek; }
      else { const s = Math.min(1, 12 * dt); o.x += (o.hx - o.x) * s; o.y += (o.hy - o.y) * s; o.aci += HTP.aciFark(o.ha, o.aci) * s; o.cek = !!o.cekU; }
    }
    const h = dt > 0 ? Math.hypot(o.x - ox, o.y - oy) / dt : 0; o.yurume = h > 25 ? (o.yurume || 0.01) + dt : 0;
  }
  // Hakem görevi
  if (!m.d && g && !g.son && z - m.hakemGorulen > 1500) { // hakem sustu: yaşayan en küçük koltuk devralır
    const once2 = Object.values(m.oy).some((o) => +o.id < m.sec.ben && !o.robot && z - o.sonGelen < 1000);
    if (!once2) { m.d = HTP.devral(g, Object.values(m.oy).map((o) => ({ id: o.id, takim: o.takim })), z & 0xffff); m.d.sure = Math.max(m.d.t + g.kalan, HTP_AYAR.sure); m.d.t = m.d.sure - g.kalan; m.tmp = HTP.tampon(); m.olcum.devral++; }
  }
  if (m.d) {
    for (const id in m.oy) { const o = m.oy[id]; if (id === m.ben || o.robot) m.tmp.ekle(id, { x: o.x, y: o.y, aci: o.aci, cek: o.cek }, z, z); }
    m.tmp.uygula(m.d, z); m.birikim += dt;
    while (m.birikim >= 1 / 30) { m.birikim -= 1 / 30; HTP.adim(m.d, 1 / 30); }
    if (z - m.sonG >= 1000 / HTP_AYAR.topHz) { m.sonG = z; const s = HTP.metin(HTP.goruntu(m.d, z)), pay = Math.round(m.tmp.pay);
      m.ag.yolla({ g: s, h: m.sec.ben, p: pay, r: Object.values(m.oy).filter((o) => o.robot && o.id !== m.ben).map((o) => o.id) });
      setTimeout(() => { if (htp.m === m) m.v.al(HTP.coz(s)); }, pay); }
  }
  if (z - m.sonY >= 1000 / HTP_AYAR.yerHz) { m.sonY = z;
    for (const id in m.oy) { const o = m.oy[id]; if (id === m.ben || (m.d && o.robot)) m.ag.yolla({ y: id, x: Math.round(o.x), yy: Math.round(o.y), a: +o.aci.toFixed(2), c: o.cek, z, k: o.karakter, b: id !== m.ben }); } }
  // Topu çizilecek yere getir ve kendi ekranımdaki zıplamayı ölç
  const gol = m.v.sicra; m.v.kare(z, dt, m.oy);
  const O = m.olcum; if (O.sx !== null && !gol && g && !g.ara) { const ek = Math.hypot(m.v.x - O.sx, m.v.y - O.sy) - Math.max(HTP_A.ATIS * dt * 1.15, 1); O.kare++; if (ek > Math.max(20, 1200 * dt)) O.zip++; O.ek = Math.max(O.ek, ek); }
  O.sx = m.v.x; O.sy = m.v.y;
  if (m.v.g && m.v.g.o !== m.olay) { m.olay = m.v.g.o; htpOlay(m, m.v.g.ot, m.v.g.ok); }
  m.parca.forEach((p) => { p.o -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }); m.parca = m.parca.filter((p) => p.o > 0); m.sarsinti = Math.max(0, m.sarsinti - dt);
  const u = m.v.g; if (u) { const e = m.el; e.skor0.textContent = u.a; e.skor1.textContent = u.b; const k = Math.ceil(u.kalan); e.sure.textContent = Math.floor(k / 60) + ":" + String(k % 60).padStart(2, "0"); if (u.son && !m.bitti) htpSonuc(m); }
}
function htpOlay(m, tur, kim) {
  if (tur === "yakala") htpSes("yrsJeton", 0.5); else if (tur === "kacti" || tur === "kopar") htpSes("yrsKikir", 0.8);
  else if (tur === "at" && kim !== m.ben) htpSes("yrsTurbo", 0.4);
  else if (tur === "gol") { htpSes("yrsBitis", 0.7); m.sarsinti = 0.4; const x = kim === "0" ? HTP_A.W - 40 : 40; for (let i = 0; i < 60; i++) m.parca.push({ x, y: 350, vx: (kim === "0" ? -1 : 1) * Math.random() * 420, vy: (Math.random() - 0.5) * 520, o: 1 + Math.random() * 0.6, d: Math.random() * 6 }); m.yazi = { t: m.t, takim: +kim }; }
}
function htpEkran(m) {
  const el = document.createElement("div"); el.id = "htp-ekran"; el.className = "kol-album yrs-ekran acik";
  el.innerHTML = `<div class="htp-saha"><canvas id="htp-cv" width="${HTP_A.W}" height="${HTP_A.H}"></canvas><div class="yrs-hud htp-hud"><span class="htp-mavi">0</span><span class="htp-sure">1:30</span><span class="htp-turuncu">0</span></div>` +
    `<div class="htp-kol"><i></i></div><button class="htp-cek" aria-label="Çek"></button><button class="kol-kapat yrs-cik" aria-label="Kapat">✕</button><div class="yrs-sonuc"></div></div>`;
  document.body.appendChild(el);
  const q = (s) => el.querySelector(s); m.el = { el, cv: q("canvas"), skor0: q(".htp-mavi"), skor1: q(".htp-turuncu"), sure: q(".htp-sure"), kol: q(".htp-kol"), cek: q(".htp-cek"), sonuc: q(".yrs-sonuc") };
  q(".yrs-cik").onclick = htpKapat;
  const cb = m.el.cek, bas = (v) => (e) => { e.preventDefault(); htp.cek = v; cb.classList.toggle("basili", v); if (v && cb.setPointerCapture && e.pointerId !== undefined) try { cb.setPointerCapture(e.pointerId); } catch (_) {} };
  cb.addEventListener("pointerdown", bas(true)); for (const a of ["pointerup", "pointercancel"]) cb.addEventListener(a, bas(false));
  const cv = m.el.cv, kol = m.el.kol; let no = null, bx = 0, by = 0;
  cv.addEventListener("pointerdown", (e) => { if (no !== null) return; no = e.pointerId; bx = e.clientX; by = e.clientY; try { cv.setPointerCapture(no); } catch (_) {} const r = cv.getBoundingClientRect(); kol.style.left = bx - r.left + "px"; kol.style.top = by - r.top + "px"; kol.classList.add("acik"); htp.kol = { dx: 0, dy: 0 }; });
  cv.addEventListener("pointermove", (e) => { if (e.pointerId !== no) return; let dx = (e.clientX - bx) / 46, dy = (e.clientY - by) / 46; const u = Math.max(1, Math.hypot(dx, dy)); dx /= u; dy /= u; htp.kol = { dx, dy }; kol.firstChild.style.transform = `translate(${dx * 30}px,${dy * 30}px)`; });
  for (const a of ["pointerup", "pointercancel"]) cv.addEventListener(a, (e) => { if (e.pointerId !== no) return; no = null; htp.kol = null; kol.classList.remove("acik"); kol.firstChild.style.transform = ""; });
  for (const a of ["saha", "hayalet-1", "hayalet-2", "hayalet-3", "hayalet-4", "girdap", "halka-mavi", "halka-turuncu"]) htpResim(a);
}
const HTP_TUS = { ArrowLeft: "sol", KeyA: "sol", ArrowRight: "sag", KeyD: "sag", ArrowUp: "ust", KeyW: "ust", ArrowDown: "alt", KeyS: "alt", Space: "cek" };
for (const [olay, deger] of [["keydown", true], ["keyup", false]]) window.addEventListener(olay, (e) => { if (!htp.m || !HTP_TUS[e.code]) return; e.preventDefault(); e.stopPropagation(); htp.tus[HTP_TUS[e.code]] = deger; }, true);
window.addEventListener("blur", () => { htp.tus = {}; htp.cek = false; });

// Çizim: ChatGPT resimleri kodla oynatılır, hiçbiri sabit durmaz
function htpCiz(m) {
  const c = m.el.cv.getContext("2d"), T = m.t, v = m.v, g = v.g, tutan = v.atis ? null : g && g.k;
  c.setTransform(1, 0, 0, 1, 0, 0); if (m.sarsinti > 0) c.translate((Math.random() - 0.5) * 18 * m.sarsinti, (Math.random() - 0.5) * 18 * m.sarsinti);
  const s = htpResim("saha"); if (htpHazir(s)) c.drawImage(s, 0, 0, HTP_A.W, HTP_A.H); else { c.fillStyle = "#2f7d4a"; c.fillRect(0, 0, HTP_A.W, HTP_A.H); }
  const resim = (ad, x, y, w, h, a, al, ayna) => { const r = htpResim(ad); if (!htpHazir(r)) return; c.save(); c.translate(x, y); c.rotate(a || 0); if (ayna) c.scale(1, -1); c.globalAlpha = al === undefined ? 1 : al; c.drawImage(r, -w / 2, -h / 2, w, h); c.restore(); };
  const L = Object.values(m.oy).sort((a, b) => a.y - b.y);
  L.forEach((o) => { const k = 92 + Math.sin(T * 4 + +o.id) * 6; resim(o.takim ? "halka-turuncu" : "halka-mavi", o.x, o.y + 14, o.id === m.ben ? k * 1.18 : k, (o.id === m.ben ? k * 1.18 : k) * 0.62, 0, 0.95); });
  // Vakum rüzgârı: elden topa doğru akar
  L.forEach((o) => { if (!o.cek || m.bitti) return; const u = tutan === o.id ? 90 : HTP_A.CEK_R * 0.85; for (let i = 0; i < 3; i++) { const f = 1 - ((T * 1.6 + i / 3) % 1), b = u * (0.45 + 0.55 * f); resim("girdap", o.x + Math.cos(o.aci) * (24 + b / 2), o.y + Math.sin(o.aci) * (24 + b / 2), b, b * 0.75, o.aci, 0.5 * (1 - Math.abs(f - 0.5)), i % 2); } });
  const top = () => { const cekilen = L.find((o) => o.cek && tutan !== o.id && Math.hypot(o.x - v.x, o.y - v.y) < HTP_A.CEK_R), kacan = L.some((o) => Math.hypot(o.x - v.x, o.y - v.y) < HTP_A.KAC_R);
    const poz = tutan !== null && tutan !== undefined ? 4 : cekilen ? 3 : kacan || v.atis ? 2 : 1, b = 88 * (1 + Math.sin(T * 6) * 0.05), sal = tutan ? Math.sin(T * 26) * 0.16 : poz === 3 ? Math.atan2(cekilen.y - v.y, cekilen.x - v.x) : Math.sin(T * 3) * 0.14;
    const sol = poz === 3 && Math.abs(sal) > Math.PI / 2; c.fillStyle = "rgba(20,10,50,.25)"; c.beginPath(); c.ellipse(v.x, v.y + 36, 26, 8, 0, 0, 7); c.fill(); resim("hayalet-" + poz, v.x, v.y + Math.sin(T * 5) * 4, b * (1 + Math.sin(T * 7) * 0.04), b, sal, 1, sol); };
  let cizildi = !g;
  L.forEach((o) => { if (!cizildi && v.y < o.y) { top(); cizildi = true; } try { drawCharacter(c, o.karakter, o.id === m.ben ? (save.selectedCostume[o.karakter] || 0) : 0, o.x, o.y - 26, 92, o.aci, o.yurume, o.cek ? 1 : 0, 0, "", null, o.aci, "htp" + o.id); } catch (_) {} });
  if (!cizildi) top();
  m.parca.forEach((p) => { const b = 26 * Math.min(1, p.o); resim("hayalet-1", p.x, p.y, b, b, p.d + T * 5, Math.min(1, p.o)); });
  if (m.yazi && m.t - m.yazi.t < 1.5) { const f = m.t - m.yazi.t, b = 300 * Math.min(1, f * 5) * (1 + Math.sin(f * 14) * 0.06); resim(m.yazi.takim ? "halka-turuncu" : "halka-mavi", HTP_A.W / 2, HTP_A.H / 2, b * 1.5, b * 1.5, f * 2); resim("hayalet-4", HTP_A.W / 2, HTP_A.H / 2, b, b, Math.sin(f * 12) * 0.2); }
}
function htpSonuc(m) {
  m.bitti = true; const g = m.v.g, takim = m.sec.ben % 2, benim = takim ? g.b : g.a, onlar = takim ? g.a : g.b, d = Math.sign(benim - onlar); // ödül yalnız gösterilir: deneme kayda yazmaz
  const o = HTP_AYAR.odul, odul = d > 0 ? o.kazanan : d < 0 ? o.kaybeden : o.berabere; htpSes("yrsBitis", 0.9);
  m.el.sonuc.innerHTML = `<div class="yrs-sonuc-kutu"><img class="yrs-sonuc-resim" src="gorsel/yaris/${d < 0 ? "madalya-gumus" : "kupa"}.webp" alt=""><h3><span class="htp-mavi">${g.a}</span> - <span class="htp-turuncu">${g.b}</span></h3><p class="yrs-odul">+${odul} 💰</p><div class="yrs-sonuc-dugme"><button class="btn yrs-basla">🔁</button></div></div>`;
  m.el.sonuc.classList.add("acik"); m.el.sonuc.querySelector("button").onclick = () => htpBaslat(m.sec);
}
function htpKapat() { cancelAnimationFrame(htp.raf); const m = htp.m; htp.m = null; htp.kol = null; htp.cek = false; htp.tus = {}; if (m) { m.ag.kapat(); m.el.el.remove(); } }
(function () {
  const p = new URLSearchParams(location.search), sayi = (k, v) => { const x = Number(p.get(k)); return p.has(k) && Number.isFinite(x) ? x : v; };
  const ac = () => htpBaslat({ oda: p.get("hoda") || "", n: sayi("hn", 4), ben: Math.max(0, Math.min(5, sayi("hben", 0))), gecikme: sayi("gecikme", 0), oyna: sayi("oyna", 0), oto: p.has("oto"), sure: sayi("hsure", 0) });
  if (document.readyState === "complete") ac(); else window.addEventListener("load", ac);
})();
