/* ============================================================
   HAYALET AVCILARI: DÜNYA TURU ÜLKE SEÇİMİ DÜNYA HARİTASINDA (DHS1, 26 Aralık 2026)
   Kullanıcı: "Dünya turunu seçtiğimizde dünya haritası üzerinde gibi görünsün, liste şeklinde olmasın. Bir de online oyunda
   dünya turunu yine aynı şekilde hangi bölümden başlayacağımızı seçerken dünya haritası çıksın."
   - Harita, bayrak ve uçak resimleri uçuş perdesininkiler (tur-ucus.js): yeni resim yok, paket büyümez.
   - Kilit kuralı turDurumu()'nunki; seçim turUlkeSec / odaUlkesiSec üstünden yürür.
   - Tek parmak kaydırır, iki parmak/tekerlek/+ − yakınlaştırır. Sıkışık yerde iki ülkenin arasına dokunulursa önce yakınlaşır.
   tur-ucus.js'ten sonra yüklenir; tuval görünmüyorken çizim durur.
   ============================================================ */
(function () {
  const TUT = 28; // dokunma yarıçapı (CSS px)
  const yollar = new Map();
  const yol = (a, b, W, H) => { const k = a + b + W; if (!yollar.has(k)) yollar.set(k, turUcusYolu(a, b, W, H, 28)); return yollar.get(k); };
  const az = () => typeof animAzHareket === "function" && animAzHareket();

  // sec(sira): dokunulan açık ülke; kilitli(u): dokunulan kilitli ülke; durum(u): "damgali" | "acik" | "kilitli"
  function kur(kap, { sec, kilitli, durum, sabit, genis }) {
    kap.classList.add("th-kap");
    kap.innerHTML = `<canvas class="th-tuval"${sabit ? ' aria-hidden="true"' : ' tabindex="0" role="img"'}></canvas>` + (sabit ? "" :
      `<div class="th-dugmeler"><button type="button" class="th-dugme" data-y="0.6" aria-label="+">+</button>` +
      `<button type="button" class="th-dugme" data-y="1.67" aria-label="−">−</button></div>`);
    const tuval = kap.querySelector("canvas"), ctx = tuval.getContext("2d");
    const G = { cx: 0, cy: 0, w: 0 }, parmak = new Map();
    let W = 4096, H = 2048, cw = 0, ch = 0, dpr = 1, secili = 0, jest = null, gez = null, raf = 0, sonCizim = 0, tasidi = false, liste = [];
    const enDar = () => W * 9 / 360;
    const kisitla = () => {
      const oran = cw / ch;
      G.w = Math.max(enDar(), Math.min(W, H * oran, G.w)); // harita tuvali her zaman doldurur
      const h = G.w / oran; G.cy = Math.max(h / 2, Math.min(H - h / 2, G.cy)); G.cx = ((G.cx % W) + W) % W;
    };
    function olc() {
      const w = tuval.clientWidth, h = tuval.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return false;
      if (w !== cw || h !== ch || d !== dpr) { cw = w; ch = h; dpr = d; tuval.width = Math.round(w * d); tuval.height = Math.round(h * d); if (G.w) kisitla(); }
      return true;
    }
    const ekran = (p) => { let x = p.x; while (x - G.cx > W / 2) x -= W; while (G.cx - x > W / 2) x += W; const o = cw / G.w; return { x: (x - G.cx) * o + cw / 2, y: (p.y - G.cy) * o + ch / 2 }; };
    const nokta = (u) => turKonumXY(u.kod, W, H);
    function git(sira, animasyon) {
      const p = nokta(ulkeSirada(sira)); if (!p) return;
      const w = Math.min(G.w || Infinity, W * (genis || 62) / 360);
      if (!animasyon || az() || !G.w) { G.cx = p.x; G.cy = p.y; G.w = w; gez = null; if (cw) kisitla(); return; }
      let dx = p.x - G.cx; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W;
      gez = { t: performance.now(), a: { ...G }, dx, dy: p.y - G.cy, w };
    }
    function yaklas(k, x = cw / 2, y = ch / 2) {
      gez = null; const o = cw / G.w, hx = G.cx + (x - cw / 2) / o, hy = G.cy + (y - ch / 2) / o, oran = cw / ch;
      const w = Math.max(enDar(), Math.min(W, H * oran, G.w * k)), o2 = cw / w;
      G.cx = hx - (x - cw / 2) / o2; G.cy = hy - (y - ch / 2) / o2; G.w = w; kisitla(); cizIste();
    }
    function dokun(x, y) {
      const y2 = liste.map((q) => ({ q, d: Math.hypot(q.e.x - x, q.e.y - y) })).filter((v) => v.d < TUT).sort((a, b) => a.d - b.d);
      if (!y2.length) return;
      if (y2[1] && y2[1].d - y2[0].d < 9 && G.w > enDar() * 1.2) { yaklas(0.5, x, y); return; } // iki ülke de olabilir: önce yakınlaş
      const u = y2[0].q.u;
      if (durum(u) === "kilitli") kilitli(u); else sec(u.sira);
    }

    if (!sabit) {
      const yer = (e) => { const r = tuval.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const jestBaslat = () => {
        const p = [...parmak.values()];
        jest = { g: { ...G }, m: p[1] ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0], d: p[1] ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
      };
      tuval.addEventListener("pointerdown", (e) => {
        try { tuval.setPointerCapture(e.pointerId); } catch (h) { /* yakalamasız sürer */ }
        if (!parmak.size) tasidi = false; else tasidi = true;
        parmak.set(e.pointerId, yer(e)); gez = null; jestBaslat();
      });
      tuval.addEventListener("pointermove", (e) => {
        if (!parmak.has(e.pointerId) || !jest) return;
        parmak.set(e.pointerId, yer(e));
        const p = [...parmak.values()], m = p[1] ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0];
        if (!tasidi && Math.hypot(m.x - jest.m.x, m.y - jest.m.y) < 8) return;
        tasidi = true;
        const g0 = jest.g, o0 = cw / g0.w;
        let w = g0.w; if (p[1] && jest.d > 8) w *= jest.d / Math.max(8, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y));
        w = Math.max(enDar(), Math.min(W, H * cw / ch, w));
        const o = cw / w; G.w = w; G.cx = g0.cx + (jest.m.x - cw / 2) / o0 - (m.x - cw / 2) / o; G.cy = g0.cy + (jest.m.y - ch / 2) / o0 - (m.y - ch / 2) / o;
        kisitla(); cizIste(); e.preventDefault();
      });
      const birak = (e, iptal) => {
        if (!parmak.has(e.pointerId)) return;
        const p = yer(e); parmak.delete(e.pointerId);
        if (parmak.size) jestBaslat(); else { jest = null; if (!tasidi && !iptal) dokun(p.x, p.y); }
      };
      tuval.addEventListener("pointerup", (e) => birak(e)); tuval.addEventListener("pointercancel", (e) => birak(e, true));
      tuval.addEventListener("wheel", (e) => { e.preventDefault(); const p = yer(e); yaklas(Math.pow(1.0015, e.deltaY), p.x, p.y); }, { passive: false });
      kap.querySelectorAll(".th-dugme").forEach((b) => b.addEventListener("click", () => yaklas(+b.dataset.y)));
    }

    function cizIste() { if (!raf) raf = requestAnimationFrame(kare); }
    function kare(an) {
      raf = 0;
      if (!tuval.isConnected || !tuval.offsetParent || !olc()) return; // ekran kapandı: durur, goster() yeniden başlatır
      if (!az() || gez || parmak.size || !turResim("tur-dunya")) raf = requestAnimationFrame(kare);
      if (!gez && !parmak.size && an - sonCizim < 30) return; // boştayken saniyede ~30 kare yeter
      sonCizim = an;
      const im = turResim("tur-dunya");
      if (im && im.naturalWidth !== W) { const k = im.naturalWidth / W; W = im.naturalWidth; H = im.naturalHeight; G.cx *= k; G.cy *= k; G.w *= k; if (gez) { gez = null; git(secili); } }
      if (gez) {
        const f = Math.min(1, (an - gez.t) / 450), s = f * f * (3 - 2 * f);
        G.cx = gez.a.cx + gez.dx * s; G.cy = gez.a.cy + gez.dy * s; G.w = gez.a.w + (gez.w - gez.a.w) * s; if (f >= 1) gez = null; kisitla();
      }
      const o = cw / G.w, ox = G.cx - G.w / 2, oy = G.cy - ch / o / 2, t = az() ? 0 : an / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = TUR_DENIZ; ctx.fillRect(0, 0, cw, ch);
      if (im) { const h = turHaritaHazir(im); for (const k of [-W, 0, W]) if (ox + G.w >= k && ox <= k + W) ctx.drawImage(h, (k - ox) * o, -oy * o, W * o, H * o); }
      // Tur sırası: geçilen yol dolu altın, kalan yol soluk ve kesikli
      ctx.lineCap = ctx.lineJoin = "round";
      for (let i = 0; i + 1 < ULKELER.length; i++) {
        const y = yol(ULKELER[i].kod, ULKELER[i + 1].kod, W, H), acik = durum(ULKELER[i + 1]) !== "kilitli";
        ctx.setLineDash(acik ? [] : [2, 7]); ctx.lineWidth = acik ? 2.5 : 2; ctx.strokeStyle = acik ? "rgba(255,209,102,0.85)" : "rgba(255,255,255,0.45)";
        for (const k of [-W, 0, W]) { ctx.beginPath(); y.forEach((p, j) => ctx[j ? "lineTo" : "moveTo"]((p.x + k - ox) * o, (p.y - oy) * o)); ctx.stroke(); }
      }
      ctx.setLineDash([]);
      liste = ULKELER.map((u) => ({ u, d: durum(u), e: ekran(nokta(u)) })).filter((q) => q.e.x > -40 && q.e.x < cw + 40 && q.e.y > -40 && q.e.y < ch + 40);
      liste.sort((a, b) => (a.u.sira === secili) - (b.u.sira === secili) || a.e.y - b.e.y);
      const bayrak = turResim("tur-bayrak"), ucak = turResim("tur-ucak-ust"), kilit = typeof gorsel === "function" ? gorsel("tur-kilit") : null;
      const yakin = Math.max(0.62, Math.min(1, o * W / 360 / 9)); // uzaktan bakınca işaretler küçülür
      for (const { u, d, e } of liste) {
        const s = u.sira === secili, r = (s ? 8 : d === "kilitli" ? 5 : 6.5) * yakin;
        if (s) { const n = 0.5 + 0.5 * Math.sin(t * 4); ctx.beginPath(); ctx.arc(e.x, e.y, 13 + n * 6, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,209,102,${0.95 - n * 0.55})`; ctx.stroke(); }
        ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 7); ctx.fillStyle = d === "kilitli" ? "#64748b" : s ? "#ffd166" : d === "damgali" ? "#34d399" : "#fff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#0f0a23"; ctx.stroke();
        if (d === "damgali" && bayrak) { const h = 30 * yakin, w = h * bayrak.naturalWidth / bayrak.naturalHeight; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.sin(t * 2 + u.sira) * 0.06); ctx.drawImage(bayrak, -w * TUR_BAYRAK_DIP[0], -h * TUR_BAYRAK_DIP[1], w, h); ctx.restore(); }
        else if (d === "kilitli" && kilit && kilit.naturalWidth && yakin === 1) ctx.drawImage(kilit, e.x - 8, e.y - 20, 16, 16);
        if (s && ucak) { const h = 34, w = h * ucak.naturalWidth / ucak.naturalHeight, y = e.y - (d === "damgali" ? 46 : 34) + Math.sin(t * 2.6) * 4; ctx.save(); ctx.translate(e.x, y); ctx.rotate(Math.PI + Math.sin(t * 1.7) * 0.08); ctx.drawImage(ucak, -w / 2, -h / 2, w, h); ctx.restore(); }
      }
      // Adlar: seçili önce; çakışan ad yazılmaz (yakınlaşınca çıkar)
      const dolu = []; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.lineJoin = "round";
      const onem = (q) => (q.u.sira === secili ? 3 : q.d === "acik" ? 2 : q.d === "damgali" ? 1 : 0);
      for (const q of [...liste].sort((a, b) => onem(b) - onem(a))) {
        const s = q.u.sira === secili, bo = s ? 15 : 12; ctx.font = `800 ${bo}px system-ui, sans-serif`;
        const w = ctx.measureText(q.u.ad).width + 8, x = Math.max(w / 2 + 2, Math.min(cw - w / 2 - 2, q.e.x)), k = [x - w / 2, q.e.y + 10, x + w / 2, q.e.y + 12 + bo];
        if (!s && (x !== q.e.x || dolu.some((b) => k[0] < b[2] && k[2] > b[0] && k[1] < b[3] && k[3] > b[1]))) continue;
        dolu.push(k); ctx.lineWidth = 4; ctx.strokeStyle = "rgba(15,10,35,0.9)"; ctx.strokeText(q.u.ad, x, q.e.y + 11); ctx.fillStyle = s ? "#ffd166" : q.d === "kilitli" ? "#cbd5e1" : "#fff"; ctx.fillText(q.u.ad, x, q.e.y + 11);
      }
    }
    if (typeof ResizeObserver === "function") new ResizeObserver(() => cizIste()).observe(tuval);
    return { goster(sira, animasyon) { const yeni = sira !== secili; secili = sira; if (yeni || !G.w) git(sira, animasyon); const u = ulkeSirada(sira); if (!sabit) tuval.setAttribute("aria-label", `${u.sira}. ${u.ad}`); cizIste(); }, isaretle(sira) { secili = sira; cizIste(); }, G, yer: (kod) => ekran(turKonumXY(kod, W, H)), yaklas, tuval };
  }

  const _h = {};
  const salla = (el) => { if (el) { el.classList.remove("salla"); void el.offsetWidth; el.classList.add("salla"); } };
  // turKaydi() her çağrıda kaydı baştan temizler: çizimde 51 ülke için 51 kez çağrılmasın, 250 ms'de bir okunur
  let kayit = null, kayitAn = -1e9;
  const durumum = (u) => { const an = performance.now(); if (!kayit || an - kayitAn > 250) { kayit = turKaydi(); kayitAn = an; } return turDurumu(u, kayit); };

  // ---------- Dünya Turu ekranı ----------
  let kilitZaman = 0, resimZaman = 0;
  const hazirlanan = new Set();
  // Küçük resim ülkenin resimlerinden yapılır: onlar inmeden üretilirse boş kalıp öyle saklanıyordu. İnince bir kez baştan üretilir.
  function kucukResim(u, durum, kalanDeneme) {
    clearTimeout(resimZaman);
    if (durum === "kilitli") return "";
    if (hazirlanan.has(u.kod)) return ulkeKucukResmi(u);
    if (window.gorselUlkeHazirla) window.gorselUlkeHazirla(u.kod);
    const y = typeof gorselUlkeKalan === "function" ? gorselUlkeKalan(u.kod) : { kalan: 0 };
    if (y.kalan > 0 && kalanDeneme > 0) { resimZaman = setTimeout(() => panel(u, durum, kalanDeneme - 1), 300); return ""; }
    hazirlanan.add(u.kod); _kucukResimler.delete(u.kod);
    return ulkeKucukResmi(u);
  }
  function panel(u, durum, kalanDeneme = 60) {
    const p = document.getElementById("tur-secili"); if (!p) return;
    const resim = kucukResim(u, durum, kalanDeneme);
    p.className = `tur-kart th-panel ${durum} secili`; p.dataset.sira = u.sira;
    p.innerHTML = `<span class="tur-sira">${u.sira}</span>` + (resim ? `<img class="tur-resim" src="${resim}" alt="">` : `<span class="tur-resim bos" aria-hidden="true"${ulkeKucukBekliyor(u) ? ` data-kucuk="${u.kod}"` : ""}></span>`) +
      `<bdi class="tur-ad">${escapeHtml(u.ad)}</bdi><span class="tur-durum">${turDurumSimgeHTML(durum)}</span>`;
  }
  window.turHaritaCiz = function (sira, animasyon) {
    const kap = document.getElementById("tur-harita-sec"); if (!kap) return;
    clearTimeout(kilitZaman);
    if (!_h.tur) _h.tur = kur(kap, {
      durum: durumum, sec: (n) => { _h.tur.isaretle(n); turUlkeSec(n); },
      kilitli: (u) => { panel(u, "kilitli"); salla(document.getElementById("tur-secili")); clearTimeout(kilitZaman); kilitZaman = setTimeout(() => window.turHaritaCiz(turSeciliUlke()), 1600); },
    });
    _h.tur.goster(sira, animasyon);
    const u = ulkeSirada(sira), acik = turKaydi().acik; panel(u, durumum(u));
    const g = document.getElementById("tur-onceki"), i = document.getElementById("tur-sonraki");
    if (g) g.disabled = sira <= 1; if (i) i.disabled = sira >= acik;
  };
  window.turUlkeKaydir = function (d) { const n = Math.max(1, Math.min(turKaydi().acik, turSeciliUlke() + d)); if (n !== turSeciliUlke()) turUlkeSec(n, true); };

  // ---------- Oda Kur ve lobi ----------
  window.odaHaritaCiz = function (sira) {
    const kap = document.getElementById("oda-ulke-harita"); if (!kap) return;
    if (!_h.oda) _h.oda = kur(kap, { durum: durumum, sec: (n) => { _h.oda.isaretle(n); odaUlkesiSec(n); }, kilitli: () => salla(document.getElementById("oda-ulke-ad")) });
    _h.oda.goster(sira, true);
  };
  // Lobi: odadaki herkes kurucunun seçtiği ülkeyi görür (yalnız bakılır; kilitler oyuncuya göre değişmesin diye odanın ülkesine göre)
  let lobiSira = 0;
  window.lobiHaritaCiz = function (u) {
    const kap = document.getElementById("lobby-harita"); if (!kap) return;
    kap.style.display = u ? "" : "none"; if (!u) return;
    lobiSira = u.sira;
    if (!_h.lobi) _h.lobi = kur(kap, { durum: (q) => (q.sira <= lobiSira ? "acik" : "kilitli"), sabit: true, genis: 80 });
    _h.lobi.goster(u.sira, true);
  };
  window._turHaritalar = _h; // sınamalar için
})();
