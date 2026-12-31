/* ============================================================
   HAYALET AVCILARI — İNSAN YAPISI YERALTI YERLERİ (SRN1)
   Kullanıcı (29 Aralık 2026): "Bazı bölümlere sarnıçlar eklenebilir. Mesela İstanbul'da sarnıç var. İşte veya böyle yeraltı
   şehirleri eklenebilir bazı bölümlere."
   - İki yeni mağara türü: "sarnic" (sütunlu, sulu salonlar) ve "yeralti" (üç kat hâlinde odalar, dar tüneller, değirmen taşı kapılar).
   - Giriş, çıkış, hayalet, hazine, sandık ve keşif kuralları magara.js'in aynısıdır; burada yalnız yerleşim, süs ve canlandırma vardır.
   - Şimdilik yalnız Türkiye (örnek). Yer seçimi YAPI_ULKE tablosundan; ağız ülke haritasında gerçek yerine konur.
   - Resimler yalnız ChatGPT'den (gorsel/CHATGPT-ISTEMI-YERALTI.md); açılışta yüklenmez, ağız kurulunca istenir (magaraYapiYukle).
   ============================================================ */

const YAPI_TURLER = ["sarnic", "yeralti"];
// ülke → [tür, boylam, enlem]; ilk satır varsayılan
const YAPI_ULKE = { TR: [["sarnic", 28.97, 41.01], ["yeralti", 34.73, 38.37]] };
const YAPI_IZGARA = { sarnic: { C: 64, nx: 44, ny: 30 }, yeralti: { C: 48, nx: 58, ny: 34 } };

function magaraYapiMi(tur) { return YAPI_TURLER.includes(tur); }
function magaraYapiKaydi() {
  const u = typeof turUlkesi === "function" ? turUlkesi() : null, liste = u && YAPI_ULKE[u.kod];
  if (!liste) return null;
  // Çevrimiçi odada herkes aynı yapıyı görsün: hep ilk satır. Tek kişilikte yapılar gün gün sırayla gelir.
  if (typeof online !== "undefined" && online && online.mode) return liste[0];
  let ist = "";
  try { ist = new URLSearchParams(location.search).get("yer") || ""; } catch (e) { /* adres yok */ }
  return liste.find((q) => q[0] === ist) || liste[Math.floor(Date.now() / 864e5) % liste.length];
}
function magaraYapiSec() { const k = magaraYapiKaydi(); return k ? k[0] : null; }
// Ülke haritasında yapının gerçek yeri (dünya oranı); harita ülke biçiminde değilse null
function magaraYapiYeri() {
  const k = magaraYapiKaydi(), v = k && window.UlkeVerisi && window.UlkeVerisi[turUlkesi().kod];
  if (!v || !(v.W > 0) || game.worldW !== v.W) return null;
  return [(k[1] - v.LON0) * v.KX / v.W, (v.LAT0 - k[2]) * v.KY / v.H];
}
// Ağzın dünyadaki yeri: gerçek yerin çevresinde boş, köprü/bölge kapısından en az 260 px uzak ilk nokta (kapının üstüne binmesin)
function magaraYapiAgizYeri() {
  const o = magaraYapiYeri();
  if (!o) return null;
  const v = window.UlkeVerisi[turUlkesi().kod], x = o[0] * game.worldW, y = o[1] * game.worldH;
  const kopru = (v.sinirX || []).map((sx, i) => [sx, (v.LAT0 - (v.kopruLat || [])[i]) * v.KY]).filter((q) => Number.isFinite(q[1]));
  const bolge = (q) => (v.sinirX || []).filter((s) => s < q).length, asil = bolge(x - 60); // ağız gerçek yerin bölgesinde kalır (İstanbul: Trakya yakası)
  let yedek = null;
  for (const d of [0, 140, 240, 340, 440]) for (const r of [118, 70]) for (let k = 0; k < (d ? 12 : 1); k++) {
    const a = Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; // önce batı, sonra iki yana
    const s = totemYerBul(px, py, r, { x: px, y: py, r: 60, maxD: 60 });
    if (!s) continue;
    yedek = yedek || s;
    if (bolge(s.x) !== asil) continue;
    if (kopru.every((q) => Math.hypot(q[0] - s.x, q[1] - s.y) > 260)) return s;
  }
  return yedek;
}
function magaraYapiYukle(tur) {
  if (!magaraYapiMi(tur) || typeof GORSEL_LISTESI !== "object" || typeof _gorselBaslat !== "function") return;
  const re = new RegExp(`^mag-[a-z]+-${tur}(-|$)`);
  for (const k of Object.keys(GORSEL_LISTESI)) if (re.test(k)) _gorselBaslat(k, "");
}
// Ağız boyu resim inmeden de belli olsun (giriş noktası her cihazda aynı)
function magaraYapiBoy(k) {
  const b = typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI[k];
  return b ? { naturalWidth: b[0], naturalHeight: b[1] } : null;
}

// ---- Yerleşim ----
function _yapiKur(tur, odalar, baglar, su, rnd) {
  const { C, nx, ny } = YAPI_IZGARA[tur], hucre = new Uint8Array(nx * ny), koridorlar = [];
  const oy = (x0, y0, x1, y1) => {
    for (let y = Math.max(2, y0); y <= Math.min(ny - 3, y1); y++) for (let x = Math.max(2, x0); x <= Math.min(nx - 3, x1); x++) hucre[y * nx + x] = 1;
  };
  const merkez = (o) => [Math.floor(o.x + o.w / 2), Math.floor(o.y + o.h / 2)];
  for (const o of odalar) { o.bag = []; oy(o.x, o.y, o.x + o.w - 1, o.y + o.h - 1); }
  for (const [a, b, en, yatayOnce] of baglar) {
    odalar[a].bag.push(b); odalar[b].bag.push(a); koridorlar.push({ a, b, yatayOnce });
    let [ax, ay] = merkez(odalar[a]), [bx, by] = merkez(odalar[b]);
    if (!yatayOnce) [ax, ay, bx, by] = [bx, by, ax, ay];
    oy(Math.min(ax, bx) - 1, ay - 1, Math.max(ax, bx) + en - 2, ay + en - 2);
    oy(bx - 1, Math.min(ay, by) - 1, bx + en - 2, Math.max(ay, by) + en - 2);
  }
  const uzak = new Int32Array(nx * ny).fill(-1), [sx, sy] = merkez(odalar[0]), kuyruk = [sy * nx + sx];
  uzak[kuyruk[0]] = 0;
  for (let q = 0; q < kuyruk.length; q++) for (const d of [1, -1, nx, -nx]) { // kenarda hep 2 hücre kaya: satır taşması olmaz
    const n = kuyruk[q] + d;
    if (hucre[n] && uzak[n] < 0) { uzak[n] = uzak[kuyruk[q]] + 1; kuyruk.push(n); }
  }
  let son = 0;
  odalar.forEach((o, i) => { const [x, y] = merkez(o); o.uzak = uzak[y * nx + x]; if (i && (!son || o.uzak > odalar[son].uzak)) son = i; });
  const cikmazlar = odalar.map((o, i) => i).filter((i) => i && i !== son && odalar[i].bag.length === 1);
  return { C, nx, ny, W: nx * C, H: ny * C, hucre, odalar, koridorlar, baslangic: 0, son, cikmazlar, uzak, yapi: tur, su };
}

function magaraYapiYerlesim(tur, rnd) {
  const { nx, ny } = YAPI_IZGARA[tur];
  if (tur === "sarnic") {
    // Büyük orta salon, iki yanda birer salon, üstte bekçi salonu; aralarında üç hücrelik kemer geçitleri
    const ay = rnd("ayna") < 0.5;
    let odalar = [
      { x: 18, y: 22, w: 7, h: 5 },
      { x: 13, y: 10, w: 17, h: 9 },
      { x: 2, y: 9, w: 9, h: 11 },
      { x: 32, y: 9, w: 9, h: 11 },
      { x: 14, y: 2, w: 15, h: 5 },
    ];
    const Y = _yapiKur(tur, odalar, [[0, 1, 3, true], [1, 2, 3, true], [1, 3, 3, true], [ay ? 2 : 3, 4, 3, false]], new Uint8Array(nx * ny), rnd);
    // su: salonların içi; ortadan geçen iki hücrelik taş yol ve kenar taşı kuru kalır
    [1, 2, 3].forEach((i) => {
      const o = Y.odalar[i], cx = Math.floor(o.x + o.w / 2), cy = Math.floor(o.y + o.h / 2);
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
        if (y >= cy - 1 && y <= cy + 1) continue; // yatay yol
        if (x >= cx - 1 && x <= cx + 1) continue; // dikey yol
        Y.su[y * nx + x] = 1;
      }
    });
    return Y;
  }
  // Yeraltı şehri: üç kat, her katta dört oda; katlar yılan gibi birbirine bağlanır, bir de kestirme
  const odalar = [], baglar = [], no = {};
  const ekle = (kat, sira) => {
    const w = 6 + Math.floor(rnd(`w${kat}|${sira}`) * 3), h = 4 + Math.floor(rnd(`h${kat}|${sira}`) * 2);
    const x = 3 + sira * 13 + Math.floor(rnd(`x${kat}|${sira}`) * (12 - w)), y = [25, 14, 3][kat] + (5 - h);
    no[`${kat}|${sira}`] = odalar.length; odalar.push({ x, y, w, h, kat });
  };
  const yon = rnd("yon") < 0.5 ? 1 : -1, sirala = (kat) => { const q = [0, 1, 2, 3]; return (kat % 2 ? -yon : yon) > 0 ? q : q.reverse(); };
  for (let kat = 0; kat < 3; kat++) for (const s of sirala(kat)) ekle(kat, s);
  for (let i = 0; i + 1 < odalar.length; i++) baglar.push([i, i + 1, 2, odalar[i].kat === odalar[i + 1].kat ? rnd(`l${i}`) < 0.5 : false]);
  const s = 1 + Math.floor(rnd("kestirme") * 2);
  baglar.push([no[`0|${s}`], no[`1|${s}`], 2, false]);
  return _yapiKur(tur, odalar, baglar, null, rnd);
}

// ---- Süsler ve engeller ----
function magaraYapiSuslar(Y, tur, hazineler) {
  const { C, nx, ny } = Y, isim = (n) => `mag-sus-${tur}-${n}`, dikili = [], dehlizler = [], hareketli = [], kapilar = [];
  const yurur = (x, y) => x >= 0 && y >= 0 && x < nx && y < ny && !!Y.hucre[y * nx + x];
  const icinde = (o, x, y) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h;
  // Hücre koridor ağzına bitişikse ya da hazineye yakınsa süs konmaz (yol kapanmaz)
  const uygun = (o, ix, iy, yan = 1) => {
    for (let y = iy - 1; y <= iy + 1; y++) for (let x = ix - yan; x <= ix + yan; x++) if (yurur(x, y) && !icinde(o, x, y)) return false;
    const x = (ix + 0.5) * C, y = (iy + 0.5) * C;
    return icinde(o, ix, iy) && !hazineler.some((h) => Math.hypot(h.x - x, h.y - y) < 90) && !dehlizler.some((q) => Math.hypot(q.x - x, q.y - y) < 124 + (yan > 1 ? 26 : 0)) && !dikili.some((q) => Math.hypot(q.x - x, q.y - y) < 80 + (yan > 1 ? 50 : 0));
  };
  const koy = (x, y, sus, boy, w, h, taban = 14) => { const q = { x, y, sus, boy, taban, duvar: { x: x - w / 2, y: y - h / 2, w, h } }; dikili.push(q); return q; };
  const isikli = (x, y, a, b, boy, w, h) => { // iki kareli lamba: sus her çizimde o anki kareyi verir
    const q = koy(x, y, a, boy, w, h), faz = (x * 7 + y * 3) % 900;
    if (b) Object.defineProperty(q, "sus", { get: () => (typeof aeAzHareket === "function" && aeAzHareket() ? a : Math.floor((performance.now() + faz) / 190) % 3 === 1 ? b : a) });
    hareketli.push({ tip: "isik", x, y: y - boy * 0.35, faz });
  };
  const dehliz = (i, x, y) => dehlizler.push({ x, y, oda: i, kalan: MAGARA.DEHLIZ_HAYALET(game.level || 1), sayac: 0.6 + dehlizler.length % 2, isik: 0 });
  if (tur === "sarnic") {
    // sütun sıraları: salonun eksenlerine simetrik, üç hücrede bir; taş yollar açık
    Y.odalar.forEach((o, i) => {
      if (!i) { for (const x of [o.x, o.x + o.w - 1]) isikli((x + 0.5) * C, (o.y + 0.7) * C, isim(5), null, 74, 26, 18); return; }
      const cx = o.x + Math.floor(o.w / 2) + 0.5, cy = o.y + Math.floor(o.h / 2) + 0.5;
      const xs = i === 1 ? [-7.2, -4.8, -2.4, 2.4, 4.8, 7.2] : i === Y.son ? [-6, -3.5, 3.5, 6] : [-3, 3], ys = i === 1 ? [-3, 3.9] : i === Y.son ? [0.2] : [-3.4, 4.6];
      for (const dy of ys) for (const dx of xs) {
        const x = (cx + dx) * C, y = (cy + dy) * C, bati = i === 2 && dy < 0 && dx < 0, damla = i === 3 && dy < 0 && dx > 0;
        if (hazineler.some((h) => Math.hypot(h.x - x, h.y - y) < 70)) continue;
        koy(x, y, isim(bati ? 3 : damla ? 2 : 1), 176, 40, 26, 16); // ters yüz kaidesi gerçekteki gibi kuzeybatı köşede
      }
    });
    dehliz(1, (Y.odalar[1].x + 8.5) * C, (Y.odalar[1].y + 1) * C);
    dehliz(2, (Y.odalar[2].x + 4.5) * C, (Y.odalar[2].y + 9.8) * C);
    dehliz(3, (Y.odalar[3].x + 4.5) * C, (Y.odalar[3].y + 9.8) * C);
    const s = Y.odalar[Y.son];
    for (const x of [s.x + 0.6, s.x + s.w - 0.6]) isikli(x * C, (s.y + s.h - 0.5) * C, isim(5), null, 74, 26, 18);
    for (const [i, dx, dy] of [[1, 3.2, 2.2], [1, 13.8, 7.6], [2, 1.6, 9.6], [3, 7.4, 9.6]]) hareketli.push({ tip: "huzme", x: (Y.odalar[i].x + dx) * C, y: (Y.odalar[i].y + dy) * C, faz: dx * 700 });
    // sazanlar: suyun dikdörtgen parçalarında dolaşır
    const kutular = magaraDuvarlarIzgara({ C, nx, ny, hucre: Y.su }, 1).filter((r) => r.w >= 2 * C && r.h >= 2 * C);
    for (let k = 0; k < 12 && kutular.length; k++) {
      const r = kutular[k % kutular.length];
      hareketli.push({ tip: "balik", r, faz: magaraRastgele(`blk${k}`) * 100, hiz: 0.16 + magaraRastgele(`blh${k}`) * 0.12, boy: 56 + magaraRastgele(`blb${k}`) * 18 });
    }
  } else {
    let esya = 0;
    Y.odalar.forEach((o, i) => {
      const sol = o.x, sag = o.x + o.w - 1, ust = o.y, alt = o.y + o.h - 1;
      // kandiller: üst duvarın iki ucunda
      for (const x of [sol, sag]) if (uygun(o, x, ust)) isikli((x + 0.5) * C, (ust + 0.55) * C, isim(5), isim(6), 58, 24, 16);
      if (i === Y.son) { for (const x of [sol, sag]) if (uygun(o, x, alt)) koy((x + (x === sol ? 0.7 : 0.3)) * C, (alt + 0.4) * C, isim(1), 104, 40, 26); return; }
      if (!i) return;
      // oda işi: kiler, yemekhane, havalandırma bacası, ambar
      if (i % 3 === 1) { // hayalet kuyusu: odanın üst yarısında, tünel ağzından ve hazineden uzakta
        const sut = [Math.floor(o.x + o.w / 2), sol + 1, sag - 1, sol + 2, sag - 2].find((x) => !yurur(x, ust - 1) && !yurur(x - 1, ust - 1) && !hazineler.some((h) => Math.hypot(h.x - (x + 0.5) * C, h.y - (ust + 1.1) * C) < 100));
        dehliz(i, ((sut === undefined ? Math.floor(o.x + o.w / 2) : sut) + 0.5) * C, (ust + 1.1) * C);
      }
      const is = esya++ % 4, orta = [sol + 1, sag - 1, sol, sag];
      const yer = (yan, satirlar) => { for (const y of satirlar) for (const x of orta) if (uygun(o, x, y, yan)) return [(x + 0.5) * C, (y + 0.5) * C]; return null; };
      const p = yer(is === 1 ? 2 : 1, is === 1 ? [alt, ust + 1] : [alt, ust + 1, ust]);
      if (is === 2) hareketli.push({ tip: "huzme", x: (o.x + o.w / 2) * C, y: (o.y + o.h / 2 + 0.6) * C, faz: i * 500 });
      if (p) { if (is === 0) koy(p[0], p[1], isim(3), 96, 62, 28); else if (is === 1) koy(p[0], p[1], isim(7), 128, 96, 28); else if (is === 2) koy(p[0], p[1], isim(9), 62, 34, 18); else koy(p[0], p[1], isim(8), 100, 60, 28); }
    });
    // değirmen taşı kapılar: dikey tünelin odaya açıldığı yerde; avcı yaklaşınca yana yuvarlanır (yalnız görüntü, yolu kapatmaz)
    for (const k of Y.koridorlar) {
      const A = Y.odalar[k.a], B = Y.odalar[k.b];
      if (A.kat === B.kat || kapilar.length >= 3) continue;
      const altO = A.y > B.y ? A : B;
      for (let x = altO.x; x < altO.x + altO.w - 1; x++) if (yurur(x, altO.y - 1) && yurur(x + 1, altO.y - 1) && yurur(x, altO.y - 2)) { kapilar.push({ x: (x + 1) * C, y: altO.y * C - 4, acik: 0 }); break; }
    }
  }
  return { duz: [], dikili, dehlizler, hareketli, kapilar };
}

// ---- Zemin tuvali (girişte bir kez) ----
function magaraYapiResimHazir(tur) {
  return ["mag-zemin-", "mag-duvar-", "mag-yuz-"].every((k) => magaraGorsel(k + tur)) && (tur !== "sarnic" || !!magaraGorsel("mag-su-sarnic"));
}
function magaraYapiTuval(ic) {
  const Y = ic.Y, { C, nx, ny, hucre, W, H } = Y, K = 0.75, tur = ic.tur;
  const tv = document.createElement("canvas"); tv.width = Math.round(W * K); tv.height = Math.round(H * K);
  const c = tv.getContext("2d");
  if (!c) return null;
  c.scale(K, K);
  const doku = (ad) => { const g = magaraGorsel(ad); return g ? c.createPattern(g, "repeat") : null; };
  const renk = MAGARA_RENK[tur], kutu = (liste) => { const p = new Path2D(); for (const r of liste) p.rect(r.x, r.y, r.w, r.h); return p; };
  c.fillStyle = doku(`mag-duvar-${tur}`) || renk.tas; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(0,0,0,0.42)"; c.fillRect(0, 0, W, H); // kütle, yüzlerden ve zeminden koyu
  const zemin = kutu(magaraDuvarlarIzgara(Y, 1));
  c.fillStyle = doku(`mag-zemin-${tur}`) || renk.zemin; c.fill(zemin);
  if (Y.su) {
    const su = kutu(magaraDuvarlarIzgara({ C, nx, ny, hucre: Y.su }, 1));
    c.save(); c.globalAlpha = 0.72; c.fillStyle = doku("mag-su-sarnic") || "#2b8a94"; c.fill(su); c.restore();
  }
  const dolu = (x, y) => x >= 0 && y >= 0 && x < nx && y < ny && !!hucre[y * nx + x], sulu = (x, y) => !!(Y.su && Y.su[y * nx + x]);
  const golge = (x, y, w, h, x0, y0, x1, y1, a) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x, y, w, h); };
  const yuz = magaraGorsel(`mag-yuz-${tur}`), YB = 2 * 64; // duvar yüzü 128 px yüksek
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    if (!dolu(x, y)) continue;
    const X = x * C, Yp = y * C;
    if (!dolu(x, y - 1)) { // yukarısı duvar: önden görünen yüz, dibinde gölge
      let kat = 1; while (kat * C < YB && !dolu(x, y - 1 - kat)) kat++;
      const boy = Math.min(YB, kat * C);
      if (yuz) { const p = yuz.naturalWidth / 192, sx = (X % 192) * p, yh = yuz.naturalHeight * (Y.su && !sulu(x, y) ? 0.92 : 1); c.drawImage(yuz, sx, yh * (1 - boy / YB), C * p, yh * boy / YB, X, Yp - boy, C + 0.5, boy); } // kuru zeminde yüzün dibindeki su şeridi alınmaz
      golge(X, Yp, C, 34, X, Yp, X, Yp + 34, 0.5);
    }
    if (!dolu(x, y + 1)) { golge(X, Yp + C - 14, C, 14, X, Yp + C, X, Yp + C - 14, 0.45); }
    if (!dolu(x - 1, y)) golge(X, Yp, 26, C, X, Yp, X + 26, Yp, 0.45);
    if (!dolu(x + 1, y)) golge(X + C - 26, Yp, 26, C, X + C, Yp, X + C - 26, Yp, 0.45);
    if (sulu(x, y)) { // taş yolun kenarı suya gölge düşürür
      if (dolu(x, y - 1) && !sulu(x, y - 1)) golge(X, Yp, C, 20, X, Yp, X, Yp + 20, 0.55);
      if (dolu(x - 1, y) && !sulu(x - 1, y)) golge(X, Yp, 12, C, X, Yp, X + 12, Yp, 0.4);
      if (dolu(x + 1, y) && !sulu(x + 1, y)) golge(X + C - 8, Yp, 8, C, X + C, Yp, X + C - 8, Yp, 0.3);
    }
  }
  const ilk = magaraOdaPx(Y, Y.odalar[0]); // çıkış tüneli
  c.fillStyle = "#0b0806"; c.beginPath(); c.ellipse(ilk.cx, ilk.y + ilk.h, 74, 44, 0, Math.PI, 0); c.fill();
  return tv;
}

// ---- Canlandırma (her kare) ----
function _yapiGorunur(x, y, p) { const k = game.camera || { x: 0, y: 0 }; return x > k.x - p && x < k.x + (game.W || 0) + p && y > k.y - p && y < k.y + (game.H || 0) + p; }
function _yapiCiz(ctx, ad, x, y, w, alfa = 1, taban = 0.5) {
  const g = magaraGorsel(ad);
  if (!g || alfa <= 0) return;
  const h = w * g.naturalHeight / g.naturalWidth;
  ctx.globalAlpha = Math.min(1, alfa); ctx.drawImage(g, x - w / 2, y - h * taban, w, h); ctx.globalAlpha = 1;
}
function magaraYapiSulu(Y, x, y) { return !!(Y.su && Y.su[Math.floor(y / Y.C) * Y.nx + Math.floor(x / Y.C)]); }
function magaraYapiSes(ad, x, y, vol) { if (typeof audio === "object" && audio && audio.canliSes) audio.canliSes(ad, x, y, vol); }

function magaraYapiZeminCiz(ctx, ic) {
  const Y = ic.Y, C = Y.C, su = Y.su, simdi = performance.now(), az = typeof aeAzHareket === "function" && aeAzHareket(), h = ic.hareketli || [];
  const S = ic.yapi || (ic.yapi = { halka: [], damla: simdi + 600, adim: {}, son: simdi });
  if (su) {
    // akan su: ikinci kat, tam piksele oturan desen (AKC1: ölçek 1 olmazsa yavaş)
    const g = magaraGorsel("mag-su-sarnic");
    if (g && !az) {
      // TLF1: resimden kurulan ölçekli desen her karede yeniden örnekleniyordu (telefonda karenin çoğu); aygıt ölçeğinde pişmiş tuval deseni
      const m = ctx.getTransform(), px = Math.max(1, Math.round(g.naturalWidth * m.a)), py = Math.max(1, Math.round(g.naturalHeight * m.d));
      if (!S.desen || S.desenG !== g || S.desenA !== m.a) { const c = document.createElement("canvas"); c.width = px; c.height = py; c.getContext("2d").drawImage(g, 0, 0, px, py); S.desen = ctx.createPattern(c, "repeat"); S.desenG = g; S.desenA = m.a; }
      const p = S.desen;
      if (!S.kutular) S.kutular = magaraDuvarlarIzgara({ C, nx: Y.nx, ny: Y.ny, hucre: su }, 1);
      const ox = Math.round(simdi / 60 % g.naturalWidth), oy = Math.round(Math.sin(simdi / 2600) * 14) + 256;
      if (p.setTransform) p.setTransform(new DOMMatrix([1 / m.a, 0, 0, 1 / m.d, (Math.round(m.a * ox + m.e) - m.e) / m.a, (Math.round(m.d * oy + m.f) - m.f) / m.d]));
      ctx.save(); ctx.globalAlpha = 0.34; ctx.fillStyle = p;
      const k = game.camera, W = game.W || 0, H = game.H || 0;
      for (const r of S.kutular) {
        const x0 = Math.max(r.x, Math.floor(k.x)), y0 = Math.max(r.y, Math.floor(k.y)), x1 = Math.min(r.x + r.w, Math.ceil(k.x + W)), y1 = Math.min(r.y + r.h, Math.ceil(k.y + H));
        if (x1 > x0 && y1 > y0) ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      ctx.restore();
    }
    // sazanlar: su deseninin üstünde, hafif saydam
    for (const b of h) {
      if (b.tip !== "balik") continue;
      const yer = (t) => [b.r.x + b.r.w / 2 + Math.sin(t) * (b.r.w / 2 - 30), b.r.y + b.r.h / 2 + Math.sin(t * 1.7 + b.faz) * (b.r.h / 2 - 30)];
      const t = b.faz + (az ? 0 : simdi / 1000 * b.hiz), [x, y] = yer(t);
      if (!_yapiGorunur(x, y, 60)) continue;
      const [x2, y2] = yer(t + 0.02), g = magaraGorsel(`mag-sus-sarnic-${Math.floor(simdi / 260 + b.faz) % 2 ? 7 : 8}`);
      if (!g) continue;
      const o = b.boy / g.naturalHeight;
      ctx.save(); ctx.globalAlpha = 0.92; ctx.translate(x, y); ctx.rotate(Math.atan2(y2 - y, x2 - x) + Math.PI / 2); ctx.drawImage(g, -g.naturalWidth * o / 2, -b.boy / 2, g.naturalWidth * o, b.boy); ctx.restore();
    }
    // yürüyenlerin ayağında halka; tavandan damla
    const yuruyen = [game.player, game.bot, game.bot2, game.pet];
    yuruyen.forEach((q, i) => {
      if (!q || q.dead) return;
      const e = S.adim[i] || (S.adim[i] = { x: q.x, y: q.y, z: 0 });
      if (Math.hypot(q.x - e.x, q.y - e.y) > 34) {
        e.x = q.x; e.y = q.y;
        if (magaraYapiSulu(Y, q.x, q.y + 14)) { S.halka.push({ x: q.x, y: q.y + 16, t: simdi, b: 62 }); if (!i) magaraYapiSes(`yer-su-adim-${1 + (S.no = (S.no || 0) + 1) % 2}`, q.x, q.y, 0.3); }
      }
    });
    if (simdi > S.damla) {
      S.damla = simdi + 500 + (S.no2 = (S.no2 || 0) + 1) * 377 % 900;
      const k = game.camera, x = k.x + (S.no2 * 211 % (game.W || 1)), y = k.y + (S.no2 * 157 % (game.H || 1));
      if (magaraYapiSulu(Y, x, y)) { S.halka.push({ x, y, t: simdi, b: 46, damla: true }); if (S.no2 % 3 === 0) magaraYapiSes(`yer-damla-${1 + S.no2 % 2}`, x, y, 0.35); }
    }
    S.halka = S.halka.filter((q) => simdi - q.t < 900);
    for (const q of S.halka) {
      const o = (simdi - q.t) / 900;
      _yapiCiz(ctx, "mag-sus-sarnic-6", q.x, q.y, q.b * (0.35 + o), 0.85 * (1 - o));
      if (q.damla && o < 0.35) _yapiCiz(ctx, "mag-sus-sarnic-9", q.x, q.y, 26, 1 - o * 2, 0.85);
    }
  }
  for (const q of h) if (q.tip === "isik" && _yapiGorunur(q.x, q.y, 130)) magaraIsik(ctx, q.x, q.y + 26, 120, "rgba(255,190,92,0.95)", az ? 0.42 : 0.4 + 0.07 * Math.sin((simdi + q.faz) / 210) + 0.04 * Math.sin((simdi + q.faz) / 83));
}

// Avcının önünde/arkasında: değirmen taşı kapılar; üstte: ışık huzmeleri
function magaraYapiKapiCiz(ctx, ic, on) {
  const simdi = performance.now(), P = game.player, g = magaraGorsel(`mag-sus-${ic.tur}-2`);
  if (!g || !ic.kapilar) return;
  const dt = on ? 0 : Math.min(0.05, (simdi - (ic.kapiAn || simdi)) / 1000);
  if (!on) ic.kapiAn = simdi;
  for (const k of ic.kapilar) {
    const hedef = Math.hypot(P.x - k.x, P.y - k.y) < 190 ? 1 : 0;
    if (hedef && !k.ses && k.acik < 0.1) { k.ses = true; magaraYapiSes("yer-tas-kapi", k.x, k.y, 0.5); }
    if (!hedef && k.acik <= 0) k.ses = false;
    k.acik = Math.max(0, Math.min(1, k.acik + (hedef ? 1.5 : -0.8) * dt));
    if ((k.y > P.y) !== on || !_yapiGorunur(k.x, k.y, 160)) continue;
    const u = k.acik * k.acik * (3 - 2 * k.acik), b = 104, o = b / Math.max(g.naturalWidth, g.naturalHeight), x = k.x + u * 100;
    ctx.save(); ctx.translate(x, k.y - b / 2 + 6); ctx.rotate(u * 100 / (b / 2)); ctx.drawImage(g, -g.naturalWidth * o / 2, -g.naturalHeight * o / 2, g.naturalWidth * o, g.naturalHeight * o); ctx.restore();
  }
}
function magaraYapiOnCiz(ctx, ic) {
  const simdi = performance.now(), az = typeof aeAzHareket === "function" && aeAzHareket();
  magaraYapiKapiCiz(ctx, ic, true);
  for (const q of ic.hareketli || []) {
    if (q.tip !== "huzme" || !_yapiGorunur(q.x, q.y, 260)) continue;
    _yapiCiz(ctx, `mag-sus-${ic.tur}-10`, q.x + (az ? 0 : Math.sin((simdi + q.faz) / 2300) * 5), q.y, 150, az ? 0.5 : 0.48 + 0.14 * Math.sin((simdi + q.faz) / 900), 0.94);
  }
}

if (typeof MAGARA_RENK === "object") {
  MAGARA_RENK.sarnic = { tas: "#2b1a14", zemin: "#8d8675", vurgu: "#5eead4" };
  MAGARA_RENK.yeralti = { tas: "#3a2615", zemin: "#cfae83", vurgu: "#fdba74" };
}
