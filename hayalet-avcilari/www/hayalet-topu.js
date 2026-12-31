// Hayalet Topu HTP1 + HTP2: 2'ye 2 maç ekranı ve oda bağlantısı. Kurallar, ağ yumuşatması ve oda paketi cekirdek/hayalet-topu.js'te.
// Çevrimiçi odada (en az 2 kişi, herkes sv >= 7) bölümler arasında kendiliğinden açılır; tek kişilik oyunda ve menüde yeri yok. Adres seçenekleri:
//   ?htp=0                                   kapatır (?hilk=1 ilk maç oyun başlayınca; ?hbolum=N kaç bölümde bir; ?hsure=N saniye)
//   ?htp=1                                   tek başına deneme: sen + 3 robot
//   ?htp=1&hoda=A&hn=4&hben=0..3             aynı bilgisayarda birden çok sekme (BroadcastChannel); boş koltukları robot doldurur
//   &gecikme=60&oyna=30                      yapay tek yön gecikme ve oynama (ms)
// Oda: her oyuncu saniyede 10 kez kendi kaydındaki gh alanına bir paket yazar (kural ve sunucu değişmez). Topu hakem hesaplar: önce odanın
// kurucusu; susarsa en küçük koltuklu oyuncu maçı son görüntüden sürdürür (devir sayısı büyük olan geçerlidir). Maçta oyun dünyası donar.
// Ayar: HTP_AYAR.
const HTP_AYAR = { sure: 90, kacBolumdeBir: 4, atlanabilir: true, ikiKisiBirlikte: true, odul: { kazanan: 600, kaybeden: 400, berabere: 500 }, hz: 20, odaHz: 10, sonucSn: 6 };
const HTP = Cekirdek.hayaletTopu, HTP_A = HTP.A;
const htp = { m: null, resim: {}, raf: 0, tus: {}, kol: null, cek: false };

function htpResim(ad) { if (!htp.resim[ad]) { const im = new Image(); im.src = "gorsel/htp/" + ad + ".webp"; htp.resim[ad] = im; } return htp.resim[ad]; }
function htpHazir(im) { return im && im.complete && im.naturalWidth > 0; }
function htpSes(ad, v) { try { if (typeof yrsSes === "function") yrsSes(ad, v); } catch (_) {} }

// ---- Yerel ağ: sekmeler arası, yapay gecikmeli, sıralı teslim ----
function htpAg(sec, al) {
  if (!sec.oda) return { yolla() {}, kapat() {} };
  const k = new BroadcastChannel("htp-" + sec.oda), r = HTP.rng(sec.ben + 5); let son = 0;
  k.onmessage = (e) => {
    const z = Date.now(), v = Math.max(son, z + sec.gecikme + r() * sec.oyna); son = v; // tek yönlü sıra: takılan arkadakini bekletir
    setTimeout(() => al(e.data.k, e.data.m), v - z);
  };
  return { yolla: (m) => k.postMessage({ k: "k" + sec.ben, m }), kapat: () => k.close() };
}

// sec: { ben: koltuk | null (izleyici), koltuk: [kimlik özeti | ''], hakem: ilk hakem miyim, mac, sure, saat(), hz, ag, kisi(özet) → { ad, karakter, kostum } }
function htpBaslat(sec) {
  htpKapat();
  const karakterler = Object.keys(CHARACTERS), oy = {}, n = sec.koltuk.length, z = Date.now();
  for (let i = 0; i < n; i++) {
    const takim = i % 2, sat = i >> 1;
    const o = oy[i] = { id: String(i), takim, robot: !sec.koltuk[i], x: takim ? HTP_A.W - 300 : 300, y: 200 + 300 * sat / Math.max(1, n / 2 - 1), aci: takim ? Math.PI : 0, cek: false, yurume: 0, karakter: karakterler[(i * 3 + 1) % karakterler.length], kostum: 0, ad: "", sonGelen: z, rnd: HTP.rng(i + 11) };
    o.hx = o.x; o.hy = o.y; o.ha = o.aci;
  }
  const m = htp.m = { sec, oy, ben: sec.ben === null ? null : String(sec.ben), mac: sec.mac, koltuk: sec.koltuk.slice(), v: HTP.gorunum({ ben: sec.ben === null ? null : String(sec.ben), takim: (sec.ben || 0) % 2 }), d: null, tmp: HTP.tampon(), sonYolla: 0, birikim: 0,
    hakemGorulen: z, hakem: null, devir: 0, gec: undefined, kay: null, kayL: [], pay: 0, dinlen: false, t: 0, olay: 0, parca: [], sarsinti: 0, yazi: null, rnd: HTP.rng(z), olcum: { kare: 0, zip: 0, ek: 0, sx: null, sy: null, devral: 0, uzun: 0 }, bitti: false };
  htpKisiler(m);
  if (sec.hakem) { m.d = HTP.olustur({ tohum: z & 0xffff, sure: sec.sure || HTP_AYAR.sure, oyuncular: Object.values(oy).map((o) => ({ id: o.id, takim: o.takim })) }); m.d.ara = 3; m.hakem = sec.ben; }
  m.ag = sec.ag ? sec.ag(m) : htpAg(sec, (kim, x) => { const p = HTP.paketCoz(x, m.sec.saat()); if (p) htpGeldi(m, HTP.ozet(kim), p); });
  htpEkran(m);
  let once = performance.now();
  const kare = (an) => { if (htp.m !== m) return; const dt = Math.max(0, Math.min(0.1, (an - once) / 1000)); once = an; htpKare(m, dt); if (htp.m !== m) return; htpCiz(m); htp.raf = requestAnimationFrame(kare); };
  htp.raf = requestAnimationFrame(kare);
  htpSes("yrsBasla", 0.7);
}
// Koltuklardaki kişilerin adı ve avcısı
function htpKisiler(m) { m.koltuk.forEach((h, i) => { const o = m.oy[i], k = h && m.sec.kisi ? m.sec.kisi(h) : null; o.ad = k ? k.ad : ""; if (k && CHARACTERS[k.karakter]) { o.karakter = k.karakter; o.kostum = k.kostum || 0; } }); }
function htpKoltukDegisti(m, yeni) {
  let fark = false;
  yeni.forEach((h, i) => { if (!m.oy[i] || m.koltuk[i] === h) return; fark = true; m.koltuk[i] = h; m.oy[i].robot = !h; m.oy[i].sonGelen = Date.now(); m.tmp.unut(String(i)); });
  if (!fark) return;
  if (m.sec.benOzet) { const b = m.koltuk.indexOf(m.sec.benOzet), y = b < 0 ? null : String(b); if (y !== m.ben) { m.ben = y; m.v.ben = y; m.v.takim = (b < 0 ? 0 : b) % 2; } }
  htpKisiler(m);
}
function htpGeldi(m, kim, p) { // kim: gönderenin özeti
  if (htp.m !== m || p.mac !== m.mac) return;
  const z = Date.now(), an = m.sec.saat(), h = p.hakem, kol = m.koltuk.indexOf(kim);
  if (h) {
    const hk = h.k.indexOf(kim), kolt = hk < 0 ? 9 : hk; // hakemin koltuğu
    const eski = h.e < m.devir || (h.e === m.devir && m.hakem !== null && m.hakem !== kolt && kolt > m.hakem);
    if (!eski) {
      if (h.e > m.devir) m.v.g && (m.v.g.s = -1);
      if (m.d && h.e === m.devir && m.hakem === kolt) return; // kendi eski paketim
      if (m.hakem !== kolt || m.d) { m.gec = undefined; m.kay = null; } // yeni hakem: yeni saat
      m.d = null; m.devir = h.e; m.hakem = kolt; m.kayL = h.kay; m.hakemGorulen = z; m.pay = h.p;
      htpKoltukDegisti(m, h.k);
      m.gec = HTP.gecikmeOrt(m.gec, an - p.z);
      const kay = m.ben === null ? 0 : h.kay[+m.ben] || 0; m.kay = m.kay === null || Math.abs(kay - m.kay) > 400 ? kay : m.kay + (kay - m.kay) * 0.25;
      const bek = p.z + h.p - an - m.kay, koy = () => { if (htp.m === m && !m.d) { m.v.al(h.g); for (const id in m.oy) { const o = m.oy[id], r = h.r[id]; if (id === m.ben && !m.dinlen) continue; if (r) { o.robot = true; htpYer(o, r); } else o.robot = false; } } };
      bek > 0 ? setTimeout(koy, bek) : koy(); // adalet payı: erken alan bekler
    }
  }
  if (kol < 0 || String(kol) === m.ben) return;
  const o = m.oy[kol]; o.sonGelen = z;
  if (!p.ben) { if (m.d) { o.robot = true; o.dinlen = true; } return; } // dinleniyor: yerine robot oynar
  o.dinlen = false; if (m.d) { if (o.robot) { o.robot = false; m.tmp.unut(o.id); } m.tmp.ekle(o.id, p.ben, p.z, an); if (p.gec !== undefined) m.tmp.asagi[o.id] = p.gec; }
  const bek = m.d ? p.z + m.tmp.kay(o.id) + m.tmp.pay - an : p.z + (m.kayL[kol] || 0) + m.pay - an - (m.kay || 0), koy = () => { if (htp.m === m && !o.robot) htpYer(o, p.ben); };
  bek > 0 ? setTimeout(koy, bek) : koy();
}
function htpYer(o, y) { o.hx = y.x; o.hy = y.y; o.ha = y.aci; o.cekU = y.cek; }
function htpYon() {
  let x = 0, y = 0; const k = htp.tus;
  if (k.sol) x--; if (k.sag) x++; if (k.ust) y--; if (k.alt) y++;
  if (htp.kol) { x = htp.kol.dx; y = htp.kol.dy; }
  const u = Math.hypot(x, y); return u > 1 ? [x / u, y / u] : u < 0.15 ? [0, 0] : [x, y];
}
function htpKare(m, dt) {
  if (m.sec.canli && !m.sec.canli()) return htpKapat(); // oda kapandı ya da oyundan çıkıldı
  const z = Date.now(), an = m.sec.saat(), hak = m.d ? an : an + (m.kay || 0) /* hakemin saati */, ben = m.ben !== null && !m.dinlen ? m.oy[m.ben] : null, g = m.v.g, tutan = m.v.atis ? null : g && g.k; m.t += dt;
  // Kendi oyuncum: gecikmesiz
  if (ben) {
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
    if (once && !ben.cek && m.v.birakildi(hak, m.oy)) htpSes("yrsTurbo", 0.6);
  }
  for (const id in m.oy) { const o = m.oy[id], ox = o._cx === undefined ? o.x : o._cx, oy = o._cx === undefined ? o.y : o._cy; // önceki kare: kendi oyuncum yukarıda yürüdü, onun da yolu sayılsın
    if (o !== ben) {
      if (m.d && !o.robot && (id === m.ben || z - o.sonGelen > 4000)) o.robot = true; // düşen ya da dinlenen oyuncunun yerini robot alır
      if (m.d && o.robot) { if (!m.bitti) HTP.robot(o, m.v, tutan, m.oy, o.rnd, dt); o.hx = o.x; o.hy = o.y; o.ha = o.aci; o.cekU = o.cek; }
      else { const s = Math.min(1, 12 * dt); o.x += (o.hx - o.x) * s; o.y += (o.hy - o.y) * s; o.aci += HTP.aciFark(o.ha, o.aci) * s; o.cek = !!o.cekU; }
    } else o.robot = false;
    const h = dt > 0 ? Math.hypot(o.x - ox, o.y - oy) / dt : 0, yur = h > 25; // YUR1: adım gidilen yoldan akar, ayak kaymaz
    adimIlerlet(o, "yurume", yur ? o.x - ox : 0, yur ? o.y - oy : 0, dt, { kimlik: "htp" + o.id, charKey: o.karakter, costumeIdx: o === ben ? (save.selectedCostume[o.karakter] || 0) : o.kostum, gunKey: "", size: 92, aci: Math.PI / 2 - o.aci }); o._cx = o.x; o._cy = o.y;
  }
  // Hakem görevi: hakem 1,5 sn susarsa yaşayan en küçük koltuk devralır
  if (!m.d && m.ben !== null && g && !g.son && z - m.hakemGorulen > 1500 && !Object.values(m.oy).some((o) => +o.id < +m.ben && +o.id !== m.hakem && m.koltuk[o.id] && z - o.sonGelen < 1000)) {
    m.d = HTP.devral(g, Object.values(m.oy).map((o) => ({ id: o.id, takim: o.takim })), z & 0xffff); m.tmp = HTP.tampon(); m.devir++; m.hakem = +m.ben; m.kay = null; m.gec = undefined; m.olcum.devral++;
  }
  if (m.d) {
    if (m.sec.uyeler && z - (m.sonUye || 0) > 500) { m.sonUye = z; htpKoltukDegisti(m, m.sec.uyeler(m.koltuk)); }
    for (const id in m.oy) { const o = m.oy[id]; if (o === ben || o.robot) m.tmp.ekle(id, { x: o.x, y: o.y, aci: o.aci, cek: o.cek }, an, an); }
    m.tmp.uygula(m.d, an); m.birikim += dt;
    while (m.birikim >= 1 / 30) { m.birikim -= 1 / 30; HTP.adim(m.d, 1 / 30); }
  }
  if (z - m.sonYolla >= 1000 / m.sec.hz) { m.sonYolla = z;
    const p = { mac: m.mac, z: an, gec: m.gec, ben: ben && { x: ben.x, y: ben.y, aci: ben.aci, cek: ben.cek }, hakem: null };
    if (m.d) {
      const s = HTP.goruntu(m.d, an), r = {}, pay = Math.round(m.tmp.pay); for (const id in m.oy) if (m.oy[id].robot) r[id] = m.oy[id];
      p.hakem = { e: m.devir, p: pay, k: m.koltuk, kay: m.koltuk.map((_, i) => m.tmp.kay(String(i))), g: s, r }; setTimeout(() => { if (htp.m === m && m.d) m.v.al(s); }, pay);
    }
    const metin = HTP.paket(p); m.olcum.uzun = Math.max(m.olcum.uzun, metin.length); m.ag.yolla(metin); }
  // Topu çizilecek yere getir ve kendi ekranımdaki zıplamayı ölç
  const gol = m.v.sicra; m.v.kare(hak, dt, m.oy);
  const O = m.olcum; if (O.sx !== null && !gol && g && !g.ara) { const ek = Math.hypot(m.v.x - O.sx, m.v.y - O.sy) - Math.max(HTP_A.ATIS * dt * 1.15, 1); O.kare++; if (ek > Math.max(20, 1200 * dt)) O.zip++; O.ek = Math.max(O.ek, ek); }
  O.sx = m.v.x; O.sy = m.v.y;
  if (m.v.g && m.v.g.o !== m.olay) { m.olay = m.v.g.o; htpOlay(m, m.v.g.ot, m.v.g.ok); }
  m.parca.forEach((p) => { p.o -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }); m.parca = m.parca.filter((p) => p.o > 0); m.sarsinti = Math.max(0, m.sarsinti - dt);
  const u = m.v.g; if (u) { const e = m.el; e.skor0.textContent = u.a; e.skor1.textContent = u.b; const k = Math.ceil(u.kalan); e.sure.textContent = Math.floor(k / 60) + ":" + String(k % 60).padStart(2, "0"); if (u.son && !m.bitti) htpSonuc(m); }
  if (m.bitti && m.sec.canli && z - m.bittiZ > HTP_AYAR.sonucSn * 1000) htpKapat();
}
function htpOlay(m, tur, kim) {
  if (tur === "yakala") htpSes("yrsJeton", 0.5); else if (tur === "kacti" || tur === "kopar") htpSes("yrsKikir", 0.8);
  else if (tur === "at" && kim !== m.ben) htpSes("yrsTurbo", 0.4);
  else if (tur === "gol") { htpSes("yrsBitis", 0.7); m.sarsinti = 0.4; const x = kim === "0" ? HTP_A.W - 40 : 40; for (let i = 0; i < 60; i++) m.parca.push({ x, y: 350, vx: (kim === "0" ? -1 : 1) * m.rnd() * 420, vy: (m.rnd() - 0.5) * 520, o: 1 + m.rnd() * 0.6, d: m.rnd() * 6 }); m.yazi = { t: m.t, takim: +kim }; }
}
function htpEkran(m) {
  const el = document.createElement("div"); el.id = "htp-ekran"; el.className = "kol-album yrs-ekran acik";
  el.innerHTML = `<div class="htp-saha"><canvas id="htp-cv" width="${HTP_A.W}" height="${HTP_A.H}"></canvas><div class="yrs-hud htp-hud"><span class="htp-mavi">0</span><span class="htp-sure">1:30</span><span class="htp-turuncu">0</span></div>` +
    `<div class="htp-kol"><i></i></div><button class="htp-cek" aria-label="Çek"></button><button class="kol-kapat yrs-cik" aria-label="Kapat">✕</button><div class="yrs-sonuc"></div></div>`;
  document.body.appendChild(el);
  const q = (s) => el.querySelector(s); m.el = { el, cv: q("canvas"), skor0: q(".htp-mavi"), skor1: q(".htp-turuncu"), sure: q(".htp-sure"), kol: q(".htp-kol"), cek: q(".htp-cek"), sonuc: q(".yrs-sonuc") };
  const cik = q(".yrs-cik"); cik.style.display = m.sec.canli && !HTP_AYAR.atlanabilir ? "none" : ""; cik.onclick = () => htpCik(m, cik);
  const cb = m.el.cek, bas = (v) => (e) => { e.preventDefault(); htp.cek = v; cb.classList.toggle("basili", v); if (v && cb.setPointerCapture && e.pointerId !== undefined) try { cb.setPointerCapture(e.pointerId); } catch (_) {} };
  cb.addEventListener("pointerdown", bas(true)); for (const a of ["pointerup", "pointercancel"]) cb.addEventListener(a, bas(false));
  const cv = m.el.cv, kol = m.el.kol; let no = null, bx = 0, by = 0;
  // Çubuk ekranın her yerinde çalışır (dik tutuşta sahanın altındaki boşlukta da)
  el.addEventListener("pointerdown", (e) => { if (no !== null || e.target.closest("button, .yrs-sonuc.acik")) return; no = e.pointerId; bx = e.clientX; by = e.clientY; try { el.setPointerCapture(no); } catch (_) {} const r = cv.getBoundingClientRect(); kol.style.left = bx - r.left + "px"; kol.style.top = by - r.top + "px"; kol.classList.add("acik"); htp.kol = { dx: 0, dy: 0 }; });
  el.addEventListener("pointermove", (e) => { if (e.pointerId !== no) return; let dx = (e.clientX - bx) / 46, dy = (e.clientY - by) / 46; const u = Math.max(1, Math.hypot(dx, dy)); dx /= u; dy /= u; htp.kol = { dx, dy }; kol.firstChild.style.transform = `translate(${dx * 30}px,${dy * 30}px)`; });
  for (const a of ["pointerup", "pointercancel"]) el.addEventListener(a, (e) => { if (e.pointerId !== no) return; no = null; htp.kol = null; kol.classList.remove("acik"); kol.firstChild.style.transform = ""; });
  for (const a of ["saha", "hayalet-1", "hayalet-2", "hayalet-3", "hayalet-4", "girdap", "halka-mavi", "halka-turuncu"]) htpResim(a);
}
const HTP_TUS = { ArrowLeft: "sol", KeyA: "sol", ArrowRight: "sag", KeyD: "sag", ArrowUp: "ust", KeyW: "ust", ArrowDown: "alt", KeyS: "alt", Space: "cek" };
for (const [olay, deger] of [["keydown", true], ["keyup", false]]) window.addEventListener(olay, (e) => { if (!htp.m || !HTP_TUS[e.code]) return; e.preventDefault(); e.stopPropagation(); htp.tus[HTP_TUS[e.code]] = deger; }, true);
window.addEventListener("blur", () => { htp.tus = {}; htp.cek = false; });

// Çizim: ChatGPT resimleri kodla oynatılır, hiçbiri sabit durmaz
function htpCiz(m) {
  const c = m.el.cv.getContext("2d"), T = m.t, v = m.v, g = v.g, tutan = v.atis ? null : g && g.k;
  c.setTransform(1, 0, 0, 1, 0, 0); if (m.sarsinti > 0) c.translate((m.rnd() - 0.5) * 18 * m.sarsinti, (m.rnd() - 0.5) * 18 * m.sarsinti);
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
  L.forEach((o) => { if (!cizildi && v.y < o.y) { top(); cizildi = true; } try { drawCharacter(c, o.karakter, o.id === m.ben ? (save.selectedCostume[o.karakter] || 0) : o.kostum, o.x, o.y - 26, 92, o.aci, o.yurume, o.cek ? 1 : 0, 0, "", null, Math.PI / 2 - o.aci, "htp" + o.id); } catch (_) {} });
  if (!cizildi) top();
  c.font = "800 20px sans-serif"; c.textAlign = "center"; c.lineWidth = 5; c.lineJoin = "round"; c.strokeStyle = "rgba(20,10,50,.75)";
  L.forEach((o) => { const ad = o.robot ? "🤖" : o.ad; if (!ad) return; c.fillStyle = o.takim ? "#ffd2a1" : "#c4e2ff"; c.strokeText(ad, o.x, o.y + 56); c.fillText(ad, o.x, o.y + 56); });
  m.parca.forEach((p) => { const b = 26 * Math.min(1, p.o); resim("hayalet-1", p.x, p.y, b, b, p.d + T * 5, Math.min(1, p.o)); });
  if (m.yazi && m.t - m.yazi.t < 1.5) { const f = m.t - m.yazi.t, b = 300 * Math.min(1, f * 5) * (1 + Math.sin(f * 14) * 0.06); resim(m.yazi.takim ? "halka-turuncu" : "halka-mavi", HTP_A.W / 2, HTP_A.H / 2, b * 1.5, b * 1.5, f * 2); resim("hayalet-4", HTP_A.W / 2, HTP_A.H / 2, b, b, Math.sin(f * 12) * 0.2); }
}
function htpSonuc(m) {
  m.bitti = true; m.bittiZ = Date.now(); const g = m.v.g, takim = +(m.ben || 0) % 2, d = Math.sign(takim ? g.b - g.a : g.a - g.b), o = HTP_AYAR.odul;
  // Ödül kayda yazılmaz: tek başına denemede yalnız gösterilir, odada hiç gösterilmez (kaybedene de ödül Mahmut'un onayını bekliyor)
  const odul = m.sec.canli ? "" : `<p class="yrs-odul">+${d > 0 ? o.kazanan : d < 0 ? o.kaybeden : o.berabere} 💰</p>`; htpSes("yrsBitis", 0.9);
  m.el.sonuc.innerHTML = `<div class="yrs-sonuc-kutu"><img class="yrs-sonuc-resim" src="gorsel/yaris/${d < 0 ? "madalya-gumus" : "kupa"}.webp" alt=""><h3><span class="htp-mavi">${g.a}</span> - <span class="htp-turuncu">${g.b}</span></h3>${odul}${m.sec.canli ? "" : '<div class="yrs-sonuc-dugme"><button class="btn yrs-basla">🔁</button></div>'}</div>`;
  m.el.sonuc.classList.add("acik"); if (!m.sec.canli) m.el.sonuc.querySelector("button").onclick = () => htpBaslat(m.sec);
}
// ✕: tek başına kapatır. Odada kurucu maçı herkes için bitirir; öbür oyuncu dinlenir (yerine robot oynar), yeniden basınca döner.
function htpCik(m, dugme) {
  if (!m.sec.canli || m.bitti) return htpKapat();
  if (m.sec.kurucu() && m.d) { m.d.t = m.d.sure; m.d.ara = 0; return; }
  m.dinlen = !m.dinlen; dugme.textContent = m.dinlen ? "↩" : "✕";
}
function htpKapat() { cancelAnimationFrame(htp.raf); const m = htp.m; htp.m = null; htp.kol = null; htp.cek = false; htp.tus = {}; if (m) { m.ag.kapat(); m.el.el.remove(); if (m.sec.kapaninca) m.sec.kapaninca(m); } }

// ---- HTP2: çevrimiçi oda ----
const htpOda = { acik: false, ilk: false, her: HTP_AYAR.kacBolumdeBir, oyun: -1, lv: 0, gecilen: 0, bas: 0, biten: "", son: {}, sonNabiz: 0, tur: 0, yolda: 0, dondu: 0 };
function htpOyuncular() { return (online.cachedRoom && online.cachedRoom.players) || {}; }
function htpKisi(h) { const P = htpOyuncular(); for (const uid in P) if (HTP.ozet(uid) === h) return { ad: String(P[uid].name || "").slice(0, 12), karakter: P[uid].charKey, kostum: P[uid].costumeIdx }; return null; }
// mpPush'tan saniyede 10 kez. true: maç sürüyor, oyunun kendi yazımı bu kez atlansın (saniyede bir yazılır: "Host bekleniyor" çıkmasın)
function htpTik() {
  if (!htpOda.acik) return false;
  const z = performance.now();
  if (htp.m && htp.m.sec.canli) { if (z - htpOda.sonNabiz < 1000) return true; htpOda.sonNabiz = z; return false; }
  htpOyunEsitle(z);
  if (game._yukle || game._bykTut) return false;
  if (typeof magaraIcinde === "function" && magaraIcinde()) { htpOda.bas = z; return false; } // mağaradayken açılmaz, çıkışı bekler
  htpBolumEsitle(z);
  if (online.mode === "host" && z - htpOda.bas > 2500 && (htpOda.bekleyen || (htpOda.ilk && !htpOda.ilkBitti))) { htpOda.bekleyen = false; htpOda.ilkBitti = true; if (htpUygun()) htpOdaMaci(null); }
  return false;
}
// Odadaki herkes Hayalet Topu'nu bilen sürümde olmalı; gizli hayalet odası aynı alanı (gh) kullanır, orada maç açılmaz
function htpUygun() { const P = Object.values(htpOyuncular()); return P.length >= 2 && P.every((p) => Number(p.sv) >= 7) && !(online.cachedRoom && online.cachedRoom.gzh); }
function htpUyeler(koltuk) { // hakem: gidenin koltuğu robota, yeni gelene boş koltuk
  const h = Object.keys(htpOyuncular()).map(HTP.ozet), k = koltuk.map((x) => (h.includes(x) ? x : ""));
  for (const x of h) if (!k.includes(x)) { const b = k.indexOf(""); if (b >= 0) k[b] = x; }
  return k;
}
function htpOyunEsitle(z) { if (htpOda.oyun !== _donguNo) Object.assign(htpOda, { oyun: _donguNo, lv: game.level, gecilen: 0, bas: z, ilkBitti: false, bekleyen: false }); }
function htpBolumEsitle(z) { if (game.level !== htpOda.lv) { htpOda.lv = game.level; htpOda.gecilen++; htpOda.bekleyen = htpOda.gecilen % htpOda.her === 0; htpOda.bas = z; } }
function htpOdaMaci(p) { // p yoksa kurucu maçı açar; varsa hakemin paketinden katılınır
  const P = htpOyuncular(), ben = HTP.ozet(online.uid), sira = Object.keys(P).sort((a, b) => (P[a].joinedAt || 0) - (P[b].joinedAt || 0) || (a < b ? -1 : 1));
  const koltuk = p ? p.hakem.k : HTP.koltukla(sira, htpOda.tur++, HTP_AYAR.ikiKisiBirlikte), b = koltuk.indexOf(ben), oda = online.roomId;
  htpOda.dondu = performance.now(); game._htpMac = true;
  htpOyunEsitle(htpOda.dondu); htpBolumEsitle(htpOda.dondu); htpOda.bekleyen = false; htpOda.ilkBitti = true; // TTR2: konukta da oynandı sayılır; rol sonradan ona geçerse maç yinelenmez
  htpBaslat({ ben: b < 0 ? null : b, benOzet: ben, koltuk, hakem: !p, mac: p ? p.mac : Math.floor(sunucuSimdi() / 1000 % 46656).toString(36), sure: htpOda.sure, oto: htpOda.oto, saat: sunucuSimdi, hz: HTP_AYAR.odaHz, kisi: htpKisi, uyeler: htpUyeler,
    canli: () => !!online.mode && online.roomId === oda && game.running, kurucu: () => online.mode === "host",
    ag: () => ({ yolla: htpOdaYaz, kapat: () => htpOdaYaz("") }),
    kapaninca: (m) => { htpOda.biten = m.mac; htpOda.bas = performance.now(); game._htpMac = false; if (typeof oyunSaatiniKaydir === "function") oyunSaatiniKaydir(performance.now() - htpOda.dondu); game.lastFrame = performance.now();
      if (game.player && !game.player.dead) game.player.invuln = Math.max(game.player.invuln || 0, 3); } }); // sunucudaki hayaletler maçta da yürür: dönünce 3 sn dokunulmazlık
  if (p) htpGeldi(htp.m, p.kim, p);
}
function htpOdaYaz(gh) {
  if (!online.roomId || !online.uid || (gh && htpOda.yolda >= 8)) return; // bağlantı takılınca yazım birikmesin
  htpOda.yolda++; Promise.resolve(rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { gh })).finally(() => { htpOda.yolda--; });
}
// uzakOyunculariGuncelle: oyuncu kaydındaki gh değişti
function htpUzakGeldi(uid, gh) {
  if (!htpOda.acik || !game.running || typeof gh !== "string" || htpOda.son[uid] === gh) return;
  htpOda.son[uid] = gh; const p = gh ? HTP.paketCoz(gh, sunucuSimdi()) : null; if (!p) return;
  p.kim = HTP.ozet(uid);
  if (htp.m) htpGeldi(htp.m, p.kim, p);
  else if (p.hakem && !p.hakem.g.son && p.mac !== htpOda.biten && online.mode && game.running && Math.abs(sunucuSimdi() - p.z) < 5000) htpOdaMaci(p);
}
(function () {
  const p = new URLSearchParams(location.search), sayi = (k, v) => { const x = Number(p.get(k)); return p.has(k) && Number.isFinite(x) ? x : v; };
  if (p.get("htp") !== "1") { Object.assign(htpOda, { acik: p.get("htp") !== "0", ilk: p.has("hilk"), her: Math.max(1, sayi("hbolum", HTP_AYAR.kacBolumdeBir)), sure: Math.min(120, sayi("hsure", 0)), oto: p.has("oto") }); return; }
  const ac = () => { const n = Math.max(2, Math.min(6, sayi("hn", 4))), oda = p.get("hoda") || "", ben = Math.max(0, Math.min(n - 1, sayi("hben", 0)));
    const koltuk = Array.from({ length: Math.max(4, n + n % 2) }, (_, i) => (oda ? i < n : i === ben) ? HTP.ozet("k" + i) : "");
    htpBaslat({ oda, ben, koltuk, hakem: ben === 0, mac: "d", gecikme: sayi("gecikme", 0), oyna: sayi("oyna", 0), oto: p.has("oto"), sure: sayi("hsure", 0), saat: Date.now, hz: HTP_AYAR.hz, kisi: (h) => (h === HTP.ozet("k" + ben) ? { ad: "", karakter: save.selectedChar || "kinkin" } : null) }); };
  if (document.readyState === "complete") ac(); else window.addEventListener("load", ac);
})();
