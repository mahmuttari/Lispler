/* GLTuval (WGL1, 7 Aralık 2026): Canvas 2D uyumlu WebGL2 çizim cephesi. YALNIZ bayrakla yüklenir (index.html; ?webgl=1, ?webgl=zorla ya da
   localStorage hayaletAvcilariWebgl = "1"); bayrak kapalıyken bu dosya hiç indirilmez, hiçbir prototip sarılmaz.
   Neden: zayıf Android tabletlerde 2D tuval işlemcide boyanıyor (arka tampon ≈ 2000×1120'de kare 113-145 ms; ONY2). Oyunun 55 bin satırlık
   anlık kip ctx.* kodu sahne grafiğine çevrilemez; bu yüzden aynı API'yi taşıyan bir CEPHE (façade) game.ctx yerine geçer:
   - drawImage (3/5/9 bağımsız değişken; kaynak img/canvas/ImageBitmap/OffscreenCanvas), düz renkli fillRect/clearRect/strokeRect, tam tur arc/ellipse dolgusu
     (uzaklık alanıyla yumuşatılmış), dışbükey ve içbükey (kulak kesme) çokgen dolgu (kenar yumuşatmalı), roundRect, ince çizgi/halka/eğri çizgisi (şerit, miter
     birleşim, kenar yumuşatmalı), CanvasPattern (repeat) ve doğrusal / eş merkezli parıltı (radyal) degrade dolgusu (önbellekli rampa dokusu), fillText/strokeText
     (metin dokusu önbelleği, LRU), globalAlpha, imageSmoothingEnabled, source-over / lighter / screen / destination-out, eksenlere hizalı dikdörtgen clip
     (scissor) GL'de, TOPLU (batch) sprite çizicisiyle yerli çizilir.
   - Yerli olmayan her şey (genel yol dolgusu/çizgisi, degrade, desen, gölge, filtre, karmaşık clip, metin...) aynı boyutta gizli 2D "katman"
     tuvaline gerçek 2D bağlamla çizilir; cephe kirli dikdörtgeni izler; sonraki GL işleminden önce (ve kare sonunda) yalnız o dikdörtgen
     dokuya yüklenip GL'de basılır ve katmanda temizlenir: ÇİZİM SIRASI birebir korunur. Katman durumu (dönüşüm, stiller, yol, clip) her
     yedek işlemden önce cepheden TEMBEL eşitlenir; save/restore katmana hiç iletilmez.
   Kaynak tuvallerin içeriği değişince dokuları yenilemek için (yalnız bayrak açıkken) CanvasRenderingContext2D çizen yöntemleri ve tuval
   width/height atamaları sarılır; "tuval.__glSurum" sayacı artar.
   Bağlam kaybı: çizim atlanır, bağlam dönünce kaynaklar yeniden kurulur; dönmezse ya da sık kaybolursa secenek.dusus(neden) çağrılır
   (game.js tuvali taze 2D'ye çevirir). Hata ayıklama: ?gldebug=1 → GLTuval.yedekDokum (yedek yola düşen işlem × çağıran satır). */
(function () {
  "use strict";
  if (window.GLTuval) return;

  // ---------- bayrak ----------
  let kapali = "";
  function parametre(ad) { try { return new URLSearchParams(location.search).get(ad); } catch (_) { return null; } }
  function bayrakDegeri() {
    const p = parametre("webgl");
    if (p === "0") return "";
    if (p === "1" || p === "zorla") return p;
    try { const v = localStorage.getItem("hayaletAvcilariWebgl"); if (v === "1" || v === "zorla") return v; } catch (_) { /* depolama kapalı */ }
    return "";
  }
  const DEBUG = parametre("gldebug") === "1";
  function istenen() { return !kapali && !!bayrakDegeri(); }

  // ---------- sayaçlar ----------
  const yeniSayac = () => ({ dortgen: 0, cizim: 0, bosaltma: 0, yedekIslem: 0, yuklenenPx: 0, dokuYukleme: 0, dokuPx: 0, yaklasik: 0, dokuBellekMB: 0, dokuSayisi: 0 });
  let kare = yeniSayac();
  const toplam = yeniSayac(); toplam.kare = 0;
  const yedekDokum = {};
  // TBL1: BÜYÜK katman boşaltmalarının (kirli bölge tuvalin ≥ %20'si) kaynağı. gldebug gerekmez: bölgeyi büyüten yedek işlemin
  // çağıran satırı en çok saniyede bir kez yığından okunur; kayit.js 30 sn'lik özetine en sık 3 yeri yazar (buyukAl).
  const buyuk = { say: 0, px: 0, yer: new Map(), son: -1e9 };
  function buyukAl() {
    if (!buyuk.say) return "";
    const y = [...buyuk.yer.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + " ×" + v).join("; ");
    const m = "büyük boşaltma " + buyuk.say + " (ort " + Math.round(buyuk.px / buyuk.say) + " px)" + (y ? ": " + y : "");
    buyuk.say = 0; buyuk.px = 0; buyuk.yer.clear(); buyuk.son = -1e9;
    return m;
  }
  // TBL1: Path2D sınır kutusu. Path2D'nin geometrisi okunamadığından fill(p2d) / stroke(p2d) / clip(p2d) yedek bölgesi TAM EKRAN
  // açılıyordu (yolculuk nehri: her kare tam ekran doku yüklemesi). Yol kurulurken yerel koordinatta muhafazakâr kutu tutulur
  // (bezier: kontrol noktaları; yay: merkez ± yarıçap). Bilinmeyen yol (SVG dizgisi, izleme öncesi kurulmuş) → null → tam ekran.
  function p2dKutuKur(win) {
    if (!win.Path2D || win.__p2dKutu) return win.__p2dKutu || null;
    const Ozgun = win.Path2D;
    const harita = new WeakMap();
    const yeniKayit = () => ({ x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, bos: true, kotu: false });
    const ekle = (k, x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (x < k.x0) k.x0 = x; if (y < k.y0) k.y0 = y;
      if (x > k.x1) k.x1 = x; if (y > k.y1) k.y1 = y;
      k.bos = false;
    };
    class Path2D extends Ozgun {
      constructor(a) {
        if (a === undefined) { super(); harita.set(this, yeniKayit()); return; }
        const k = a !== null && typeof a === "object" ? harita.get(a) : undefined;
        super(a);
        if (k) harita.set(this, { x0: k.x0, y0: k.y0, x1: k.x1, y1: k.y1, bos: k.bos, kotu: k.kotu });
        else { const n = yeniKayit(); n.kotu = true; harita.set(this, n); }
      }
      static [Symbol.hasInstance](o) { return Ozgun.prototype.isPrototypeOf(o); } // izleme öncesi kurulmuş yollar da Path2D sayılır
    }
    Object.defineProperty(Path2D, "name", { value: "Path2D" });
    const sar = (ad, fn) => {
      const o = Ozgun.prototype[ad];
      if (typeof o !== "function") return;
      Ozgun.prototype[ad] = function () {
        const k = harita.get(this);
        if (k) fn(k, arguments);
        return o.apply(this, arguments);
      };
    };
    sar("moveTo", (k, a) => ekle(k, +a[0], +a[1]));
    sar("lineTo", (k, a) => ekle(k, +a[0], +a[1]));
    sar("bezierCurveTo", (k, a) => { ekle(k, +a[0], +a[1]); ekle(k, +a[2], +a[3]); ekle(k, +a[4], +a[5]); });
    sar("quadraticCurveTo", (k, a) => { ekle(k, +a[0], +a[1]); ekle(k, +a[2], +a[3]); });
    sar("arc", (k, a) => { const x = +a[0], y = +a[1], r = Math.abs(+a[2]); ekle(k, x - r, y - r); ekle(k, x + r, y + r); });
    sar("ellipse", (k, a) => { const x = +a[0], y = +a[1], m = Math.max(Math.abs(+a[2]), Math.abs(+a[3])); ekle(k, x - m, y - m); ekle(k, x + m, y + m); });
    sar("arcTo", (k, a) => { ekle(k, +a[0], +a[1]); ekle(k, +a[2], +a[3]); });
    sar("rect", (k, a) => { const x = +a[0], y = +a[1]; ekle(k, x, y); ekle(k, x + +a[2], y + +a[3]); });
    sar("roundRect", (k, a) => { const x = +a[0], y = +a[1]; ekle(k, x, y); ekle(k, x + +a[2], y + +a[3]); });
    sar("addPath", (k, a) => {
      const yol = a[0], d = a[1];
      const ky = yol !== null && typeof yol === "object" ? harita.get(yol) : undefined;
      if (!ky || ky.kotu) { k.kotu = true; return; }
      if (ky.bos) return;
      let A = 1, B = 0, C = 0, D = 1, E = 0, F = 0;
      if (d != null) {
        A = d.a === undefined ? (d.m11 === undefined ? 1 : +d.m11) : +d.a; B = d.b === undefined ? (d.m12 === undefined ? 0 : +d.m12) : +d.b;
        C = d.c === undefined ? (d.m21 === undefined ? 0 : +d.m21) : +d.c; D = d.d === undefined ? (d.m22 === undefined ? 1 : +d.m22) : +d.d;
        E = d.e === undefined ? (d.m41 === undefined ? 0 : +d.m41) : +d.e; F = d.f === undefined ? (d.m42 === undefined ? 0 : +d.m42) : +d.f;
        if (!Number.isFinite(A + B + C + D + E + F)) { k.kotu = true; return; }
      }
      const xs = [ky.x0, ky.x1, ky.x1, ky.x0], ys = [ky.y0, ky.y0, ky.y1, ky.y1];
      for (let i = 0; i < 4; i++) ekle(k, A * xs[i] + C * ys[i] + E, B * xs[i] + D * ys[i] + F);
    });
    win.Path2D = Path2D;
    const api = {
      // null: bilinmiyor (tam ekran); [0,0,0,0] + bos: boş yol; yoksa yerel [x0,y0,x1,y1]
      al(yol) {
        const k = yol !== null && typeof yol === "object" ? harita.get(yol) : undefined;
        if (!k || k.kotu) return null;
        if (k.bos) { const r = [0, 0, 0, 0]; r.bos = true; return r; }
        return [k.x0, k.y0, k.x1, k.y1];
      }
    };
    win.__p2dKutu = api;
    return api;
  }
  let p2dKutu = null;
  function cagiran(ad) {
    let s = "";
    try {
      const st = new Error().stack.split("\n");
      for (let i = 2; i < st.length; i++) if (st[i].indexOf("gl-tuval") < 0) { s = st[i].trim().replace(/^at /, "").replace(/\(?https?:\/\/[^/]+\//, "(").replace(/\)$/, ""); break; }
    } catch (_) { /* yığın yok */ }
    return ad + " @ " + s;
  }

  // ---------- renk ----------
  const renkOnbellek = new Map();
  let renkCx = null;
  const RGB_RE = /^rgba?\(\s*([\d.]+)(%?)\s*[,\s]\s*([\d.]+)(%?)\s*[,\s]\s*([\d.]+)(%?)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/i;
  function kanal(v, yuzde) { v = parseFloat(v); if (yuzde) v = v * 2.55; return v < 0 ? 0 : v > 255 ? 255 : Math.round(v); }
  function renkAyrisTir(s) {
    if (s.charCodeAt(0) === 35) { // #
      const n = s.length;
      if (n === 7 || n === 9) {
        const v = parseInt(s.slice(1, 7), 16);
        if (v !== v) return null;
        return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255, a: n === 9 ? parseInt(s.slice(7, 9), 16) / 255 : 1 };
      }
      if (n === 4 || n === 5) {
        const h = (i) => parseInt(s[i] + s[i], 16);
        const r = h(1), g = h(2), b = h(3), a = n === 5 ? h(4) / 255 : 1;
        return r !== r || g !== g || b !== b || a !== a ? null : { r, g, b, a };
      }
      return null;
    }
    const m = RGB_RE.exec(s);
    if (m) {
      let a = m[7] === undefined ? 1 : parseFloat(m[7]) / (m[8] ? 100 : 1);
      a = a < 0 ? 0 : a > 1 ? 1 : a;
      return { r: kanal(m[1], m[2]), g: kanal(m[3], m[4]), b: kanal(m[5], m[6]), a };
    }
    return undefined;
  }
  // null: tanınmayan / geçersiz (yedek yol); {r,g,b,a}: a 0..1
  function renkCoz(s) {
    let r = renkOnbellek.get(s);
    if (r !== undefined) return r;
    r = renkAyrisTir(s);
    if (r === undefined) { // adlandırılmış, hsl, modern biçimler: 2D bağlam kurallı biçime çevirir
      r = null;
      try {
        if (!renkCx) renkCx = document.createElement("canvas").getContext("2d");
        renkCx.fillStyle = "#010203"; renkCx.fillStyle = s;
        const v = renkCx.fillStyle;
        if (v !== "#010203" || /^#0?10203$/i.test(s)) { const k = renkAyrisTir(v); if (k) r = k; }
      } catch (_) { r = null; }
    }
    if (renkOnbellek.size > 3000) renkOnbellek.clear();
    renkOnbellek.set(s, r);
    return r;
  }
  function paketle(c, ga) {
    const k = c.a * ga;
    return ((((k * 255 + 0.5) | 0) << 24) | (((c.b * k + 0.5) | 0) << 16) | (((c.g * k + 0.5) | 0) << 8) | ((c.r * k + 0.5) | 0)) >>> 0;
  }

  // ---------- kaynak tuvallerin değişim izleme (yalnız bayrak açıkken) ----------
  const izleme = { kurulu: false, asil: [], cephe: null };
  const nesne = new WeakMap(); // CanvasPattern / CanvasGradient → { tur: "D" | "L" | "R", ... }
  const FONT_BOYUT_RE = /(\d*\.?\d+)px/, TAU = Math.PI * 2;
  function tersle(m) { // DOMMatrix2DInit → ters 2×3 [a b c d e f] ya da null
    if (m === undefined || m === null) return [1, 0, 0, 1, 0, 0];
    const a = m.a, b = m.b, c = m.c, d = m.d, e = m.e, f = m.f, det = a * d - b * c;
    if (!isFinite(a + b + c + d + e + f) || Math.abs(det) < 1e-12) return null;
    return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
  }
  const CIZEN = ["fill", "stroke", "fillRect", "strokeRect", "clearRect", "drawImage", "putImageData", "fillText", "strokeText", "reset", "drawFocusIfNeeded"];
  function izlemeKur() {
    if (izleme.kurulu) return;
    izleme.kurulu = true;
    const bagla = (proto, ad, yeni) => { const d = Object.getOwnPropertyDescriptor(proto, ad); if (d) { izleme.asil.push([proto, ad, d]); Object.defineProperty(proto, ad, yeni(d)); } };
    for (const Sinif of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!Sinif) continue;
      const proto = Sinif.prototype;
      // desen ve degradeler: GL'de yerli doldurmak için kayıt (WeakMap); CanvasPattern/CanvasGradient nesneleri gerçek kalır
      bagla(proto, "createPattern", (d) => {
        const o = d.value;
        return { value: function (img, rep) {
          const p = o.apply(this, arguments);
          if (p) {
            const k = { tur: "D", src: img, rep: rep == null ? "repeat" : String(rep), inv: null, bad: false }; nesne.set(p, k);
            try { const st = p.setTransform; if (typeof st === "function") p.setTransform = function (m) { k.inv = tersle(m); if (k.inv === null) k.bad = true; return st.apply(this, arguments); }; } catch (_) { k.bad = true; }
          }
          return p;
        }, writable: true, configurable: true, enumerable: d.enumerable };
      });
      bagla(proto, "createLinearGradient", (d) => { const o = d.value; return { value: function () { const g = o.apply(this, arguments); if (g) nesne.set(g, { tur: "L", a: [arguments[0], arguments[1], arguments[2], arguments[3]], stops: [] }); return g; }, writable: true, configurable: true, enumerable: d.enumerable }; });
      bagla(proto, "createRadialGradient", (d) => { const o = d.value; return { value: function () { const g = o.apply(this, arguments); if (g) nesne.set(g, { tur: "R", a: [arguments[0], arguments[1], arguments[2], arguments[3], arguments[4], arguments[5]], stops: [] }); return g; }, writable: true, configurable: true, enumerable: d.enumerable }; });
      for (const ad of CIZEN) {
        bagla(proto, ad, (d) => {
          const o = d.value;
          if (typeof o !== "function") return d;
          return { value: function () { const c = this.canvas; if (c) c.__glSurum = (c.__glSurum | 0) + 1; return o.apply(this, arguments); }, writable: true, configurable: true, enumerable: d.enumerable };
        });
      }
    }
    if (window.CanvasGradient) bagla(window.CanvasGradient.prototype, "addColorStop", (d) => {
      const o = d.value;
      return { value: function (off, renk) { const k = nesne.get(this); if (k) k.stops.push([+off, String(renk)]); return o.apply(this, arguments); }, writable: true, configurable: true, enumerable: d.enumerable };
    });
    for (const Sinif of [window.HTMLCanvasElement, window.OffscreenCanvas]) {
      if (!Sinif) continue;
      const proto = Sinif.prototype;
      bagla(proto, "getContext", (d) => {
        const o = d.value;
        return { value: function (tip) { const r = o.apply(this, arguments); if (r) this.__gltip = tip; return r; }, writable: true, configurable: true, enumerable: d.enumerable };
      });
      for (const ad of ["width", "height"]) {
        bagla(proto, ad, (d) => ({
          get: d.get,
          set: function (v) {
            d.set.call(this, v);
            this.__glSurum = (this.__glSurum | 0) + 1;
            const c = izleme.cephe; if (c) c._tuvalDegisti(this);
          },
          configurable: true, enumerable: d.enumerable
        }));
      }
    }
  }
  function izlemeKaldir() {
    if (!izleme.kurulu) return;
    for (const [proto, ad, d] of izleme.asil) Object.defineProperty(proto, ad, d);
    izleme.asil.length = 0; izleme.kurulu = false;
  }

  // ---------- GL kabuğu ----------
  const VS = "#version 300 es\nin vec2 aPos;in vec2 aUV;in vec4 aCol;in float aK;uniform vec2 uRes;out vec2 vUV;out vec4 vCol;out float vK;\n" +
    "void main(){vUV=aUV;vCol=aCol;vK=aK;gl_Position=vec4(aPos.x*2.0/uRes.x-1.0,1.0-aPos.y*2.0/uRes.y,0.0,1.0);}";
  // aK: 4 = radyal degrade (uv yerel normal koordinat; 256×1 rampada yarıçapla örneklenir), 0 = dokulu, -1 = düz renk, 1 = elips (uv yerel normal koordinat; f = 1 sınır; türevle piksel uzaklığı), 2 = kapsama (uv.x), 3 = çizgi şeridi (uv = işaretli uzaklık px, yarım kalınlık px)
  const FS = "#version 300 es\nprecision highp float;uniform sampler2D uTex;in vec2 vUV;in vec4 vCol;in float vK;out vec4 o;\n" +
    "void main(){float f=length(vUV);vec2 d=vec2(dFdx(f),dFdy(f));float g=max(length(d),1e-6);\n" +
    "if(vK>3.5){o=textureLod(uTex,vec2((0.5+clamp(f,0.0,1.0)*255.0)/256.0,0.5),0.0)*vCol;return;}\n" +
    "if(vK>2.5){float ad=abs(vUV.x);float lo=max(-vUV.y,ad-0.5),hi=min(vUV.y,ad+0.5);o=vCol*max(hi-lo,0.0);return;}\n" +
    "if(vK>1.5){o=vCol*clamp(vUV.x,0.0,1.0);return;}\n" +
    "if(vK>0.5){o=vCol*clamp(0.5-(f-1.0)/g,0.0,1.0);return;}\n" +
    "if(vK<-0.5){o=vCol;return;}\n" +
    "o=textureLod(uTex,vUV,0.0)*vCol;}";
  const MAXV = 24576, MAXI = 65532, SAYI_STRIDE = 6; // köşe başına 6 sözcük: x y u v renk(uint32) k
  const BLEND_OVER = 0, BLEND_LIGHTER = 1, BLEND_SCREEN = 2, BLEND_DSTOUT = 3, BLEND_CLEAR = 4;
  const BLEND_AD = { "source-over": BLEND_OVER, "lighter": BLEND_LIGHTER, "screen": BLEND_SCREEN, "destination-out": BLEND_DSTOUT };
  const SEG_AD = ["source-over", "lighter", "screen", "source-over", "source-over"]; // katmanda bu kipte çizilir, GL'de BLEND_* ile basılır
  const FILTRE_YAYILAN = /blur|drop-shadow|url/i;
  const BUTCE_MB = 320; // doku bellek bütçesi (tahmin; LRU)

  // gldebug: yerli yola girilemeyen işlemin NEDENİ (yedekDokum anahtarına eklenir)
  function ned(c, m) { if (DEBUG) c._neden = m; return false; }
  function Kare() { // durum yığını kaydı
    this.fillStyle = ""; this.strokeStyle = ""; this.globalAlpha = 1; this.globalCompositeOperation = ""; this.lineWidth = 1; this.lineCap = "";
    this.lineJoin = ""; this.miterLimit = 10; this.lineDashOffset = 0; this.font = ""; this.textAlign = ""; this.textBaseline = ""; this.direction = "";
    this.shadowBlur = 0; this.shadowColor = ""; this.shadowOffsetX = 0; this.shadowOffsetY = 0; this.filter = ""; this.imageSmoothingEnabled = true;
    this.imageSmoothingQuality = ""; this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0; this.clip = null; this.dash = null;
  }
  function Eslesen() { this.sifirla(); } // katman bağlamına en son eşitlenen değerler
  Eslesen.prototype.sifirla = function () {
    this.fillStyle = "#000000"; this.strokeStyle = "#000000"; this.globalAlpha = 1; this.gco = "source-over"; this.lineWidth = 1; this.lineCap = "butt";
    this.lineJoin = "miter"; this.miterLimit = 10; this.lineDashOffset = 0; this.font = "10px sans-serif"; this.textAlign = "start"; this.textBaseline = "alphabetic";
    this.direction = "ltr"; this.shadowBlur = 0; this.shadowColor = "rgba(0, 0, 0, 0)"; this.shadowOffsetX = 0; this.shadowOffsetY = 0; this.filter = "none";
    this.imageSmoothingEnabled = true; this.imageSmoothingQuality = "low"; this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
    this.clip = null; this.pv = -1; this.dash = BOS_DASH;
  };
  const BOS_DASH = [];

  // yol komutları (düz sayı dizisi): kod, bağımsız değişkenler
  const C_M = 1, C_L = 2, C_Q = 3, C_B = 4, C_ARC = 5, C_ARCTO = 6, C_ELL = 7, C_RECT = 8, C_CLOSE = 9, C_RR = 10, C_SETM = 11, C_RAW = 12;
  const TAM_TUR = Math.PI * 2 - 1e-6;

  function Cephe(canvas, gl, secenek) {
    this.canvas = canvas; this._secenek = secenek || {}; this._kok = gl;
    // --- 2D yüzeyi: düz alanlar ---
    this.fillStyle = "#000000"; this.strokeStyle = "#000000"; this.globalAlpha = 1; this.globalCompositeOperation = "source-over";
    this.lineWidth = 1; this.lineCap = "butt"; this.lineJoin = "miter"; this.miterLimit = 10; this.lineDashOffset = 0;
    this.font = "10px sans-serif"; this.textAlign = "start"; this.textBaseline = "alphabetic"; this.direction = "ltr";
    this.shadowBlur = 0; this.shadowColor = "rgba(0, 0, 0, 0)"; this.shadowOffsetX = 0; this.shadowOffsetY = 0; this.filter = "none";
    this.imageSmoothingEnabled = true; this.imageSmoothingQuality = "low";
    this._a = 1; this._b = 0; this._c = 0; this._d = 1; this._e = 0; this._f = 0; this._clip = null; this._dash = BOS_DASH;
    this._yigin = []; this._sp = 0;
    // --- yol ---
    this._pc = []; this._raw = []; this._pv = 0; this._pn = 0; this._pk = 0; this._pi = 0; this._pclosed = false; this._pbad = false;
    this._pm = [1, 0, 0, 1, 0, 0]; this._pgm = [1, 0, 0, 1, 0, 0]; this._pfm = [1, 0, 0, 1, 0, 0];
    this._bx0 = Infinity; this._by0 = Infinity; this._bx1 = -Infinity; this._by1 = -Infinity;
    // --- GL ---
    this._gl = null; this._kayip = false; this._oldu = false; this._epoch = 0; this._kareNo = 0; this._islem = false; this._mt = false;
    this._dm = new WeakMap(); this._kayit = new Set(); this._bayt = 0;
    this._vf = new Float32Array(MAXV * SAYI_STRIDE); this._vu = new Uint32Array(this._vf.buffer); this._ix = new Uint16Array(MAXI);
    this._nv = 0; this._ni = 0;
    this._bTex = null; this._bSmp = 0; this._bBlend = 0; this._bClip = null;
    this._glTex = null; this._glBlend = -1; this._glScis = undefined; this._glSmp = -1;
    // --- katman ---
    this._lyrC = null; this._L = null; this._S = new Eslesen(); this._seg = 0; this._dirty = false;
    this._dx0 = 0; this._dy0 = 0; this._dx1 = 0; this._dy1 = 0; this._lyrTex = null; this._skipOK = false; this._scratch = null;
    this._gaS = ""; this._gaG = -1; this._gaC = 0;
    this._neden = ""; this._mc = new Map(); this._rmp = new Map(); this._mcx = null; this._cap = "butt"; this._pmulti = false;
    this._W = 0; this._H = 0; this._kayipSay = 0; this._kayipZaman = [];
    const self = this;
    this._mtFn = () => { self._mt = false; if (self._islem) self._bosalt(); };
    this._glKur();
    canvas.__glCephe = this;
    try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => self._metinTemizle()); } catch (_) { /* yazı tipi olayı yok */ }
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); self._baglamKaybi(); }, false);
    canvas.addEventListener("webglcontextrestored", () => { self._baglamGeldi(); }, false);
  }
  const P = Cephe.prototype;

  // ----- GL kurulumu -----
  P._glKur = function () {
    const gl = this._kok;
    this._gl = gl;
    const derle = (tur, kod) => { const s = gl.createShader(tur); gl.shaderSource(s, kod); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("gölgelendirici: " + gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, derle(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, derle(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(pr, 0, "aPos"); gl.bindAttribLocation(pr, 1, "aUV"); gl.bindAttribLocation(pr, 2, "aCol"); gl.bindAttribLocation(pr, 3, "aK");
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("program: " + gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    this._uRes = gl.getUniformLocation(pr, "uRes");
    gl.uniform1i(gl.getUniformLocation(pr, "uTex"), 0);
    this._vao = gl.createVertexArray(); gl.bindVertexArray(this._vao);
    this._vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this._vb); gl.bufferData(gl.ARRAY_BUFFER, this._vf.byteLength, gl.STREAM_DRAW);
    this._ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this._ix.byteLength, gl.STREAM_DRAW);
    const st = SAYI_STRIDE * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, st, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, st, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, st, 20);
    this._smp = []; // 0 doğrusal/kenar, 1 en yakın/kenar, 2 doğrusal/yineleme, 3 en yakın/yineleme
    for (let q = 0; q < 4; q++) {
      const sm = gl.createSampler(), fl = q & 1 ? gl.NEAREST : gl.LINEAR, wr = q & 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.samplerParameteri(sm, gl.TEXTURE_MIN_FILTER, fl); gl.samplerParameteri(sm, gl.TEXTURE_MAG_FILTER, fl);
      gl.samplerParameteri(sm, gl.TEXTURE_WRAP_S, wr); gl.samplerParameteri(sm, gl.TEXTURE_WRAP_T, wr);
      this._smp.push(sm);
    }
    this._beyaz = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._beyaz);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.DITHER); gl.enable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    this._maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE); this._loseExt = gl.getExtension("WEBGL_lose_context");
    this._glTex = null; this._glBlend = -1; this._glScis = undefined; this._glSmp = -1; this._bTex = null; this._nv = 0; this._ni = 0;
    this._lyrTex = null; this._epoch++; this._dm = new WeakMap(); this._kayit.clear(); this._bayt = 0;
    this._skipOK = this._skipDene();
    this._W = 0; this._H = 0;
    this.boyutla();
  };
  P._skipDene = function () {
    const gl = this._gl;
    try {
      const c = document.createElement("canvas"); c.width = 4; c.height = 4; const x = c.getContext("2d");
      x.fillStyle = "#f00"; x.fillRect(0, 0, 4, 4); x.fillStyle = "#0f0"; x.fillRect(2, 2, 2, 2);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 2); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 2);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, 2, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(t);
      return px[0] === 0 && px[1] === 255 && px[2] === 0;
    } catch (_) { try { gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } catch (__) { /* yok */ } return false; }
  };
  // Tuval boyutu (arka tampon) değiştiyse çağrılır: game.js resizeCanvas ve kareBitir
  P.boyutla = function () {
    const gl = this._gl, c = this.canvas;
    if (!gl || this._kayip) return;
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (this._W === w && this._H === h) return;
    this._bosaltIc();
    this._W = w; this._H = h;
    gl.viewport(0, 0, w, h); gl.uniform2f(this._uRes, w, h);
    if (this._lyrC) { this._lyrC.width = w; this._lyrC.height = h; this._L = this._lyrC.getContext("2d"); this._L.save(); this._S.sifirla(); this._dirty = false; }
    if (this._lyrTex) { gl.deleteTexture(this._lyrTex.t); this._bayt -= this._lyrTex.w * this._lyrTex.h * 4; if (this._bTex === this._lyrTex) this._bTex = null; if (this._glTex === this._lyrTex) this._glTex = null; this._lyrTex = null; }
    this._glScis = undefined; this._glBlend = -1;
  };
  P._baglamKaybi = function () {
    this._kayip = true; this._nv = 0; this._ni = 0; this._dirty = false; this._bTex = null;
    const t = performance.now(); this._kayipZaman.push(t);
    while (this._kayipZaman.length && t - this._kayipZaman[0] > 20000) this._kayipZaman.shift();
    if (this._kayipZaman.length > 3) { this._dus("baglam-sik-kaybi"); return; }
    clearTimeout(this._kayipT); this._kayipT = setTimeout(() => { if (this._kayip) this._dus("baglam-donmedi"); }, 5000);
  };
  P._baglamGeldi = function () {
    clearTimeout(this._kayipT);
    try { this._kayip = false; this._glKur(); } catch (e) { this._kayip = true; this._dus("baglam-yeniden-kurulamadi"); }
  };
  P._dus = function (neden) {
    if (this._oldu) return;
    this._oldu = true; this._kayip = true;
    try { if (this._secenek.dusus) this._secenek.dusus(neden); } catch (_) { /* oyun yedeği kendisi yürütür */ }
  };

  // ----- GL toplu çizim -----
  P._glHazir = function () { // her yerli işlemin girişi: bekleyen yedek-yol çizimi önce basılır
    if (!this._islem) { this._islem = true; if (!this._mt) { this._mt = true; queueMicrotask(this._mtFn); } }
    if (this._dirty) this._layerBosalt();
  };
  P._ciz = function () {
    if (!this._ni) return;
    const gl = this._gl;
    if (this._bTex !== this._glTex) { gl.bindTexture(gl.TEXTURE_2D, this._bTex ? this._bTex.t : this._beyaz); this._glTex = this._bTex; }
    const smp = this._bSmp;
    if (smp !== this._glSmp) { gl.bindSampler(0, this._smp[smp]); this._glSmp = smp; }
    const bl = this._bBlend;
    if (bl !== this._glBlend) {
      if (bl === BLEND_OVER) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      else if (bl === BLEND_LIGHTER) gl.blendFunc(gl.ONE, gl.ONE);
      else if (bl === BLEND_SCREEN) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      else if (bl === BLEND_DSTOUT) gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.ZERO, gl.ZERO);
      this._glBlend = bl;
    }
    this._scissor(this._bClip);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this._vf, 0, this._nv * SAYI_STRIDE);
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, this._ix, 0, this._ni);
    gl.drawElements(gl.TRIANGLES, this._ni, gl.UNSIGNED_SHORT, 0);
    kare.cizim++;
    this._nv = 0; this._ni = 0;
  };
  P._scissor = function (node) {
    const want = node !== null && node.sc ? node : null;
    if (want === this._glScis) return;
    const gl = this._gl;
    if (want === null) gl.disable(gl.SCISSOR_TEST);
    else {
      if (this._glScis === null || this._glScis === undefined) gl.enable(gl.SCISSOR_TEST);
      const c = want.sc; gl.scissor(c[0], this._H - c[3], c[2] - c[0], c[3] - c[1]);
    }
    this._glScis = want;
  };
  // Parti anahtarı: doku (null = düz/elips; mevcut dokuya katılır), örnekleyici, karışım, clip düğümü
  P._parti = function (tex, smp, blend, clip, nv, ni) {
    if (this._nv + nv > MAXV || this._ni + ni > MAXI) this._ciz();
    if (blend !== this._bBlend || clip !== this._bClip || (tex !== null && this._bTex !== null && (tex !== this._bTex || smp !== this._bSmp))) this._ciz();
    this._bBlend = blend; this._bClip = clip;
    if (tex !== null) { this._bTex = tex; this._bSmp = smp; }
  };
  P._bosaltIc = function () { if (this._gl && !this._kayip) { if (this._dirty) this._layerBosalt(); this._ciz(); } };
  P._bosalt = function () { this._bosaltIc(); };
  // Köşe yazıcı: düz dörtgen (dört nokta)
  P._dortgen = function (x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1, u2, v2, u3, v3, col, k) {
    const vf = this._vf, vu = this._vu, n = this._nv, o = n * SAYI_STRIDE, ix = this._ix;
    vf[o] = x0; vf[o + 1] = y0; vf[o + 2] = u0; vf[o + 3] = v0; vu[o + 4] = col; vf[o + 5] = k;
    vf[o + 6] = x1; vf[o + 7] = y1; vf[o + 8] = u1; vf[o + 9] = v1; vu[o + 10] = col; vf[o + 11] = k;
    vf[o + 12] = x2; vf[o + 13] = y2; vf[o + 14] = u2; vf[o + 15] = v2; vu[o + 16] = col; vf[o + 17] = k;
    vf[o + 18] = x3; vf[o + 19] = y3; vf[o + 20] = u3; vf[o + 21] = v3; vu[o + 22] = col; vf[o + 23] = k;
    const i = this._ni;
    ix[i] = n; ix[i + 1] = n + 1; ix[i + 2] = n + 2; ix[i + 3] = n; ix[i + 4] = n + 2; ix[i + 5] = n + 3;
    this._nv = n + 4; this._ni = i + 6; kare.dortgen++;
  };

  // ----- doku yönetimi -----
  // Kaynak → { t, w, h, surum, src, bayt, kare, epoch, dyn }; null: yedek yol
  P._dokuAl = function (src) {
    let w, h, surum = 0, dyn = false, ad = "";
    if (src instanceof HTMLImageElement) {
      if (!src.complete || !src.naturalWidth) return null;
      w = src.naturalWidth; h = src.naturalHeight; ad = src.src;
    } else if (src instanceof HTMLCanvasElement || (typeof OffscreenCanvas !== "undefined" && src instanceof OffscreenCanvas)) {
      w = src.width; h = src.height;
      if (!w || !h) return null;
      const tip = src.__gltip;
      if (tip && tip !== "2d") dyn = true; else surum = src.__glSurum | 0;
    } else if (typeof ImageBitmap !== "undefined" && src instanceof ImageBitmap) {
      w = src.width; h = src.height; if (!w || !h) return null;
    } else return null;
    if (w > this._maxTex || h > this._maxTex) return null;
    let r = this._dm.get(src);
    if (r === undefined || r.epoch !== this._epoch) {
      r = { t: this._gl.createTexture(), w: 0, h: 0, surum: -1, ad: "", bayt: 0, kare: 0, epoch: this._epoch };
      this._dm.set(src, r); this._kayit.add(r);
    }
    r.kare = this._kareNo;
    if (dyn || r.surum !== surum || r.ad !== ad || r.w !== w || r.h !== h) this._dokuYukle(r, src, w, h, surum, ad);
    return r;
  };
  P._dokuYukle = function (r, src, w, h, surum, ad) {
    const gl = this._gl;
    if (r === this._bTex && this._ni) this._ciz(); // bekleyen çizimler eski içeriği görsün
    gl.bindTexture(gl.TEXTURE_2D, r.t); this._glTex = r;
    if (r.w !== w || r.h !== h) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      this._bayt += w * h * 4 - r.bayt; r.bayt = w * h * 4; r.w = w; r.h = h;
    } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    r.surum = surum; r.ad = ad;
    kare.dokuYukleme++; kare.dokuPx += w * h; kare.yuklenenPx += w * h;
  };
  P._tuvalDegisti = function (c) { // tuval boyutu atandı: bırakılan (0) tuvalin dokusu silinir
    if (c === this.canvas) return; // ana tuval: boyutla() game.js'ten çağrılır
    const r = this._dm.get(c);
    if (!r || (c.width && c.height)) return;
    if (this._bTex === r) { if (!this._kayip) this._ciz(); this._bTex = null; } // bekleyen çizimler silinen dokunun son içeriğiyle basılır
    try { this._gl.deleteTexture(r.t); } catch (_) { /* bağlam yok */ }
    this._bayt -= r.bayt; r.bayt = 0; r.epoch = -1; this._kayit.delete(r); this._dm.delete(c);
  };
  P._dokuTemizle = function () {
    const gl = this._gl, t = this._kareNo, butce = BUTCE_MB * 1048576;
    let sil = [];
    for (const r of this._kayit) if (t - r.kare > 1800) sil.push(r);
    if (this._bayt > butce) {
      const hepsi = [...this._kayit].filter((r) => t - r.kare > 2).sort((a, b) => a.kare - b.kare);
      let b = this._bayt; for (const r of sil) b -= r.bayt;
      for (const r of hepsi) { if (b <= butce * 0.85) break; if (sil.indexOf(r) < 0) { sil.push(r); b -= r.bayt; } }
    }
    for (const r of sil) { if (this._bTex === r) { this._ciz(); this._bTex = null; } gl.deleteTexture(r.t); this._bayt -= r.bayt; r.bayt = 0; r.epoch = -1; this._kayit.delete(r); }
  };

  // ----- durum -----
  P.save = function () {
    let k = this._yigin[this._sp];
    if (k === undefined) k = this._yigin[this._sp] = new Kare();
    this._sp++;
    k.fillStyle = this.fillStyle; k.strokeStyle = this.strokeStyle; k.globalAlpha = this.globalAlpha; k.globalCompositeOperation = this.globalCompositeOperation;
    k.lineWidth = this.lineWidth; k.lineCap = this.lineCap; k.lineJoin = this.lineJoin; k.miterLimit = this.miterLimit; k.lineDashOffset = this.lineDashOffset;
    k.font = this.font; k.textAlign = this.textAlign; k.textBaseline = this.textBaseline; k.direction = this.direction; k.shadowBlur = this.shadowBlur;
    k.shadowColor = this.shadowColor; k.shadowOffsetX = this.shadowOffsetX; k.shadowOffsetY = this.shadowOffsetY; k.filter = this.filter;
    k.imageSmoothingEnabled = this.imageSmoothingEnabled; k.imageSmoothingQuality = this.imageSmoothingQuality;
    k.a = this._a; k.b = this._b; k.c = this._c; k.d = this._d; k.e = this._e; k.f = this._f; k.clip = this._clip; k.dash = this._dash;
  };
  P.restore = function () {
    if (this._sp === 0) return;
    const k = this._yigin[--this._sp];
    this.fillStyle = k.fillStyle; this.strokeStyle = k.strokeStyle; this.globalAlpha = k.globalAlpha; this.globalCompositeOperation = k.globalCompositeOperation;
    this.lineWidth = k.lineWidth; this.lineCap = k.lineCap; this.lineJoin = k.lineJoin; this.miterLimit = k.miterLimit; this.lineDashOffset = k.lineDashOffset;
    this.font = k.font; this.textAlign = k.textAlign; this.textBaseline = k.textBaseline; this.direction = k.direction; this.shadowBlur = k.shadowBlur;
    this.shadowColor = k.shadowColor; this.shadowOffsetX = k.shadowOffsetX; this.shadowOffsetY = k.shadowOffsetY; this.filter = k.filter;
    this.imageSmoothingEnabled = k.imageSmoothingEnabled; this.imageSmoothingQuality = k.imageSmoothingQuality;
    this._a = k.a; this._b = k.b; this._c = k.c; this._d = k.d; this._e = k.e; this._f = k.f; this._clip = k.clip; this._dash = k.dash;
  };
  P.reset = function () { this._sp = 0; this._a = 1; this._b = 0; this._c = 0; this._d = 1; this._e = 0; this._f = 0; this._clip = null; this._dash = BOS_DASH; this.beginPath(); this._varsayilan(); };
  P._varsayilan = function () {
    this.fillStyle = "#000000"; this.strokeStyle = "#000000"; this.globalAlpha = 1; this.globalCompositeOperation = "source-over"; this.lineWidth = 1; this.lineCap = "butt";
    this.lineJoin = "miter"; this.miterLimit = 10; this.lineDashOffset = 0; this.font = "10px sans-serif"; this.textAlign = "start"; this.textBaseline = "alphabetic";
    this.direction = "ltr"; this.shadowBlur = 0; this.shadowColor = "rgba(0, 0, 0, 0)"; this.shadowOffsetX = 0; this.shadowOffsetY = 0; this.filter = "none";
    this.imageSmoothingEnabled = true; this.imageSmoothingQuality = "low";
  };
  P.translate = function (x, y) { if (!isFinite(x + y)) return; this._e += this._a * x + this._c * y; this._f += this._b * x + this._d * y; };
  P.scale = function (x, y) { if (!isFinite(x + y)) return; this._a *= x; this._b *= x; this._c *= y; this._d *= y; };
  P.rotate = function (r) {
    if (!isFinite(r)) return;
    const c = Math.cos(r), s = Math.sin(r), a = this._a, b = this._b, cc = this._c, d = this._d;
    this._a = a * c + cc * s; this._b = b * c + d * s; this._c = -a * s + cc * c; this._d = -b * s + d * c;
  };
  P.transform = function (a, b, c, d, e, f) {
    if (!isFinite(a + b + c + d + e + f)) return;
    const A = this._a, B = this._b, C = this._c, D = this._d;
    this._a = A * a + C * b; this._b = B * a + D * b; this._c = A * c + C * d; this._d = B * c + D * d;
    this._e += A * e + C * f; this._f += B * e + D * f;
  };
  P.setTransform = function (a, b, c, d, e, f) {
    if (a !== null && typeof a === "object") { const m = a; a = m.a; b = m.b; c = m.c; d = m.d; e = m.e; f = m.f; }
    else if (arguments.length === 0) { a = 1; b = 0; c = 0; d = 1; e = 0; f = 0; }
    if (!isFinite(a + b + c + d + e + f)) return;
    this._a = a; this._b = b; this._c = c; this._d = d; this._e = e; this._f = f;
  };
  P.resetTransform = function () { this._a = 1; this._b = 0; this._c = 0; this._d = 1; this._e = 0; this._f = 0; };
  P.getTransform = function () { return new DOMMatrix([this._a, this._b, this._c, this._d, this._e, this._f]); };
  P.setLineDash = function (a) { this._dash = a && a.length ? Array.prototype.slice.call(a) : BOS_DASH; };
  P.getLineDash = function () { return this._dash.slice(); };
  P.getContextAttributes = function () { return { alpha: true, colorSpace: "srgb", desynchronized: false, willReadFrequently: false }; };

  // ----- yol kaydı -----
  P.beginPath = function () { this._pc.length = 0; this._raw.length = 0; this._pv++; this._pn = 0; this._pk = 0; this._pclosed = false; this._pbad = false; this._pmulti = false; this._bx0 = Infinity; this._by0 = Infinity; this._bx1 = -Infinity; this._by1 = -Infinity; this._pm[0] = 1e300; };
  P._mk = function () { // dönüşüm son kayıttan farklıysa işaretçi koy
    const m = this._pm, a = this._a, b = this._b, c = this._c, d = this._d, e = this._e, f = this._f;
    if (m[0] !== a || m[1] !== b || m[2] !== c || m[3] !== d || m[4] !== e || m[5] !== f) {
      m[0] = a; m[1] = b; m[2] = c; m[3] = d; m[4] = e; m[5] = f;
      if (this._pn > 0) this._pmulti = true;
      this._pc.push(C_SETM, a, b, c, d, e, f);
    }
  };
  P._nok = function (x, y) {
    const X = this._a * x + this._c * y + this._e, Y = this._b * x + this._d * y + this._f;
    if (X < this._bx0) this._bx0 = X; if (X > this._bx1) this._bx1 = X; if (Y < this._by0) this._by0 = Y; if (Y > this._by1) this._by1 = Y;
  };
  P._geo = function (kod) { // geometri komutu sayacı: ilkinin yeri ve dönüşümü saklanır
    if (this._pn === 0) { this._pk = kod; this._pi = this._pc.length; const g = this._pgm; g[0] = this._a; g[1] = this._b; g[2] = this._c; g[3] = this._d; g[4] = this._e; g[5] = this._f; }
    this._pn++;
  };
  P.moveTo = function (x, y) { if (!isFinite(x + y)) return; this._mk(); this._geo(C_M); this._pc.push(C_M, x, y); this._nok(x, y); };
  P.lineTo = function (x, y) { if (!isFinite(x + y)) return; this._mk(); this._geo(C_L); this._pc.push(C_L, x, y); this._nok(x, y); };
  P.quadraticCurveTo = function (a, b, x, y) { if (!isFinite(a + b + x + y)) return; this._mk(); this._geo(C_Q); this._pc.push(C_Q, a, b, x, y); this._nok(a, b); this._nok(x, y); };
  P.bezierCurveTo = function (a, b, c, d, x, y) { if (!isFinite(a + b + c + d + x + y)) return; this._mk(); this._geo(C_B); this._pc.push(C_B, a, b, c, d, x, y); this._nok(a, b); this._nok(c, d); this._nok(x, y); };
  P.arc = function (x, y, r, s, e, ccw) {
    if (!isFinite(x + y + r + s + e)) return;
    this._mk(); this._geo(C_ARC); this._pc.push(C_ARC, x, y, r, s, e, ccw ? 1 : 0);
    this._nok(x - r, y - r); this._nok(x + r, y - r); this._nok(x + r, y + r); this._nok(x - r, y + r);
  };
  P.ellipse = function (x, y, rx, ry, rot, s, e, ccw) {
    if (!isFinite(x + y + rx + ry + rot + s + e)) return;
    this._mk(); this._geo(C_ELL); this._pc.push(C_ELL, x, y, rx, ry, rot, s, e, ccw ? 1 : 0);
    const m = Math.max(Math.abs(rx), Math.abs(ry)); this._nok(x - m, y - m); this._nok(x + m, y - m); this._nok(x + m, y + m); this._nok(x - m, y + m);
  };
  P.arcTo = function (x1, y1, x2, y2, r) {
    if (!isFinite(x1 + y1 + x2 + y2 + r)) return;
    this._mk(); this._geo(C_ARCTO); this._pc.push(C_ARCTO, x1, y1, x2, y2, r); this._nok(x1, y1); this._nok(x2, y2);
    this._nok(x1 - r, y1 - r); this._nok(x1 + r, y1 + r);
  };
  P.rect = function (x, y, w, h) {
    if (!isFinite(x + y + w + h)) return;
    this._mk(); this._geo(C_RECT); this._pc.push(C_RECT, x, y, w, h);
    this._nok(x, y); this._nok(x + w, y); this._nok(x + w, y + h); this._nok(x, y + h);
  };
  P.roundRect = function (x, y, w, h, r) {
    this._mk(); this._geo(C_RR);
    const idx = this._raw.length; this._raw.push(["roundRect", [x, y, w, h, r]]);
    this._pc.push(C_RAW, idx);
    if (isFinite(x + y + w + h)) { this._nok(x, y); this._nok(x + w, y); this._nok(x + w, y + h); this._nok(x, y + h); } else this._pbad = true;
  };
  P.closePath = function () { this._mk(); this._pc.push(C_CLOSE); this._pclosed = true; };
  // yol komutlarını katman bağlamına oynat (dönüşüm işaretçileriyle)
  P._oynat = function (L, pc, raw) {
    for (let i = 0, n = pc.length; i < n;) {
      const k = pc[i];
      switch (k) {
        case C_M: L.moveTo(pc[i + 1], pc[i + 2]); i += 3; break;
        case C_L: L.lineTo(pc[i + 1], pc[i + 2]); i += 3; break;
        case C_Q: L.quadraticCurveTo(pc[i + 1], pc[i + 2], pc[i + 3], pc[i + 4]); i += 5; break;
        case C_B: L.bezierCurveTo(pc[i + 1], pc[i + 2], pc[i + 3], pc[i + 4], pc[i + 5], pc[i + 6]); i += 7; break;
        case C_ARC: L.arc(pc[i + 1], pc[i + 2], pc[i + 3], pc[i + 4], pc[i + 5], pc[i + 6] === 1); i += 7; break;
        case C_ARCTO: L.arcTo(pc[i + 1], pc[i + 2], pc[i + 3], pc[i + 4], pc[i + 5]); i += 6; break;
        case C_ELL: L.ellipse(pc[i + 1], pc[i + 2], pc[i + 3], pc[i + 4], pc[i + 5], pc[i + 6], pc[i + 7], pc[i + 8] === 1); i += 9; break;
        case C_RECT: L.rect(pc[i + 1], pc[i + 2], pc[i + 3], pc[i + 4]); i += 5; break;
        case C_CLOSE: L.closePath(); i += 1; break;
        case C_SETM: L.setTransform(pc[i + 1], pc[i + 2], pc[i + 3], pc[i + 4], pc[i + 5], pc[i + 6]); i += 7; break;
        case C_RAW: { const r = raw[pc[i + 1]]; L[r[0]].apply(L, r[1]); i += 2; break; }
        default: return;
      }
    }
  };

  // ----- katman (yedek yol) -----
  P._layerKur = function () {
    const c = document.createElement("canvas"); c.width = this._W; c.height = this._H;
    this._lyrC = c; this._L = c.getContext("2d"); this._L.save(); this._S.sifirla();
  };
  // Yedek işlem girişi. Dönüş: katman bağlamı ya da null (bağlam kayıp). sinir: cihaz pikseli [x0,y0,x1,y1] (NaN = tam ekran)
  P._fbAc = function (ad, x0, y0, x1, y1) {
    if (this._kayip) return null;
    if (!this._islem) { this._islem = true; if (!this._mt) { this._mt = true; queueMicrotask(this._mtFn); } }
    kare.yedekIslem++;
    if (DEBUG) { const k = cagiran(ad) + (this._neden ? " [" + this._neden + "]" : ""); yedekDokum[k] = (yedekDokum[k] || 0) + 1; this._neden = ""; }
    let seg = BLEND_AD[this.globalCompositeOperation];
    if (seg === undefined) { seg = BLEND_OVER; kare.yaklasik++; }
    if (this._dirty && this._seg !== seg) this._layerBosalt();
    this._seg = seg;
    if (!this._lyrC) this._layerKur();
    this._lyrEsle(seg);
    if (x0 !== x0) { x0 = 0; y0 = 0; x1 = this._W; y1 = this._H; }
    // clip sınırı ve tuval sınırı
    const cl = this._clip;
    if (cl !== null && cl.bb) { if (x0 < cl.bb[0]) x0 = cl.bb[0]; if (y0 < cl.bb[1]) y0 = cl.bb[1]; if (x1 > cl.bb[2]) x1 = cl.bb[2]; if (y1 > cl.bb[3]) y1 = cl.bb[3]; }
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > this._W) x1 = this._W; if (y1 > this._H) y1 = this._H;
    x0 = Math.floor(x0 - 1); y0 = Math.floor(y0 - 1); x1 = Math.ceil(x1 + 1); y1 = Math.ceil(y1 + 1);
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > this._W) x1 = this._W; if (y1 > this._H) y1 = this._H;
    if (x1 > x0 && y1 > y0) {
      if (!this._dirty) { this._dirty = true; this._dx0 = x0; this._dy0 = y0; this._dx1 = x1; this._dy1 = y1; }
      else { if (x0 < this._dx0) this._dx0 = x0; if (y0 < this._dy0) this._dy0 = y0; if (x1 > this._dx1) this._dx1 = x1; if (y1 > this._dy1) this._dy1 = y1; }
      // TBL1: kirli bölge tuvalin ≥ %20'sine çıktıysa bu işlemin çağıran satırı örneklenir (en çok saniyede bir; yığın okuma pahalı)
      if ((this._dx1 - this._dx0) * (this._dy1 - this._dy0) * 5 >= this._W * this._H) {
        const t = performance.now();
        if (t - buyuk.son > 1000) { buyuk.son = t; if (buyuk.yer.size < 24) { const k = cagiran(ad); buyuk.yer.set(k, (buyuk.yer.get(k) || 0) + 1); } }
      }
    }
    return this._L;
  };
  // Katman bağlamını cephe durumuyla eşitle (tembel)
  P._lyrEsle = function (seg) {
    const L = this._L, S = this._S;
    if (this._clip !== S.clip) {
      L.restore(); L.save(); S.sifirla();
      const zincir = [];
      for (let n = this._clip; n !== null; n = n.ust) zincir.push(n);
      for (let i = zincir.length - 1; i >= 0; i--) {
        const n = zincir[i];
        L.setTransform(1, 0, 0, 1, 0, 0); L.beginPath();
        if (n.p2d) { const m = n.m; L.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); L.clip(n.p2d, n.kural); } else { this._oynat(L, n.pc, n.raw); L.clip(n.kural); }
      }
      L.setTransform(1, 0, 0, 1, 0, 0); // Path2D kırpması dönüşümü değiştirmiş olabilir: aşağıdaki S kaydıyla eşleşsin
      S.clip = this._clip; S.pv = -1; S.a = 1; S.b = 0; S.c = 0; S.d = 1; S.e = 0; S.f = 0;
    }
    if (S.a !== this._a || S.b !== this._b || S.c !== this._c || S.d !== this._d || S.e !== this._e || S.f !== this._f) {
      L.setTransform(this._a, this._b, this._c, this._d, this._e, this._f); S.a = this._a; S.b = this._b; S.c = this._c; S.d = this._d; S.e = this._e; S.f = this._f;
    }
    let v;
    if (S.fillStyle !== (v = this.fillStyle)) { L.fillStyle = v; S.fillStyle = v; }
    if (S.strokeStyle !== (v = this.strokeStyle)) { L.strokeStyle = v; S.strokeStyle = v; }
    if (S.globalAlpha !== (v = this.globalAlpha)) { L.globalAlpha = v; S.globalAlpha = v; }
    v = SEG_AD[seg]; if (S.gco !== v) { L.globalCompositeOperation = v; S.gco = v; }
    if (S.lineWidth !== (v = this.lineWidth)) { L.lineWidth = v; S.lineWidth = v; }
    if (S.lineCap !== (v = this.lineCap)) { L.lineCap = v; S.lineCap = v; }
    if (S.lineJoin !== (v = this.lineJoin)) { L.lineJoin = v; S.lineJoin = v; }
    if (S.miterLimit !== (v = this.miterLimit)) { L.miterLimit = v; S.miterLimit = v; }
    if (S.lineDashOffset !== (v = this.lineDashOffset)) { L.lineDashOffset = v; S.lineDashOffset = v; }
    if (S.dash !== (v = this._dash)) { L.setLineDash(v); S.dash = v; }
    if (S.font !== (v = this.font)) { L.font = v; S.font = v; }
    if (S.textAlign !== (v = this.textAlign)) { L.textAlign = v; S.textAlign = v; }
    if (S.textBaseline !== (v = this.textBaseline)) { L.textBaseline = v; S.textBaseline = v; }
    if (S.direction !== (v = this.direction)) { L.direction = v; S.direction = v; }
    if (S.shadowBlur !== (v = this.shadowBlur)) { L.shadowBlur = v; S.shadowBlur = v; }
    if (S.shadowColor !== (v = this.shadowColor)) { L.shadowColor = v; S.shadowColor = v; }
    if (S.shadowOffsetX !== (v = this.shadowOffsetX)) { L.shadowOffsetX = v; S.shadowOffsetX = v; }
    if (S.shadowOffsetY !== (v = this.shadowOffsetY)) { L.shadowOffsetY = v; S.shadowOffsetY = v; }
    if (S.filter !== (v = this.filter)) { L.filter = v; S.filter = v; }
    if (S.imageSmoothingEnabled !== (v = this.imageSmoothingEnabled)) { L.imageSmoothingEnabled = v; S.imageSmoothingEnabled = v; }
    if (S.imageSmoothingQuality !== (v = this.imageSmoothingQuality)) { L.imageSmoothingQuality = v; S.imageSmoothingQuality = v; }
  };
  // Yolu katmana oynat (fill/stroke/clip/isPoint... öncesi); çağrı sonunda katman dönüşümü cephe dönüşümüne döndürülür
  P._lyrYol = function () {
    const S = this._S;
    if (S.pv === this._pv) return;
    const L = this._L;
    L.setTransform(1, 0, 0, 1, 0, 0); L.beginPath(); this._oynat(L, this._pc, this._raw);
    L.setTransform(this._a, this._b, this._c, this._d, this._e, this._f);
    S.a = this._a; S.b = this._b; S.c = this._c; S.d = this._d; S.e = this._e; S.f = this._f; S.pv = this._pv;
  };
  // Gölge / filtre payı (cihaz pikseli); tam ekran için Infinity
  P._pad = function () {
    let p = 2;
    // TBL1: yalnız piksel rengini değiştiren filtre (brightness, contrast, saturate...) taşmaz; bulanıklık / gölge / url ise tam ekran
    if (this.filter !== "none" && FILTRE_YAYILAN.test(this.filter)) return Infinity;
    if (this.shadowBlur !== 0 || this.shadowOffsetX !== 0 || this.shadowOffsetY !== 0) {
      const c = renkCoz(this.shadowColor);
      if (c === null || c.a > 0) p += this.shadowBlur * 2 + Math.abs(this.shadowOffsetX) + Math.abs(this.shadowOffsetY);
    }
    return p;
  };
  P._fbSinir = function (x0, y0, x1, y1, ek) { // ek: ek pay (çizgi kalınlığı vb.)
    const p = this._pad() + ek;
    if (p === Infinity || x0 !== x0) return [NaN, 0, 0, 0];
    return [x0 - p, y0 - p, x1 + p, y1 + p];
  };
  P._dortSinir = function (x, y, w, h, ek) {
    const a = this._a, b = this._b, c = this._c, d = this._d, e = this._e, f = this._f;
    const xs = [a * x + c * y + e, a * (x + w) + c * y + e, a * (x + w) + c * (y + h) + e, a * x + c * (y + h) + e];
    const ys = [b * x + d * y + f, b * (x + w) + d * y + f, b * (x + w) + d * (y + h) + f, b * x + d * (y + h) + f];
    return this._fbSinir(Math.min(xs[0], xs[1], xs[2], xs[3]), Math.min(ys[0], ys[1], ys[2], ys[3]), Math.max(xs[0], xs[1], xs[2], xs[3]), Math.max(ys[0], ys[1], ys[2], ys[3]), ek);
  };
  P._cizgiPay = function () {
    const sc = Math.max(Math.hypot(this._a, this._b), Math.hypot(this._c, this._d)), h = this.lineWidth * sc * 0.5;
    return this.lineJoin === "miter" ? h * Math.max(1.5, this.miterLimit) : h * 1.5;
  };
  // TBL1: Path2D'nin yerel kutusu o anki dönüşümle cihaz pikseline (bilinmiyorsa NaN = tam ekran)
  P._p2dSinir = function (yol, ek) {
    const k = p2dKutu ? p2dKutu.al(yol) : null;
    if (k === null) return [NaN, 0, 0, 0];
    if (k.bos) return null; // boş yol: çizilecek bir şey yok
    return this._dortSinir(k[0], k[1], k[2] - k[0], k[3] - k[1], ek);
  };
  P._yolSinir = function (ek) {
    if (this._pbad) return [NaN, 0, 0, 0];
    if (this._bx0 === Infinity) return [0, 0, 0, 0];
    return this._fbSinir(this._bx0, this._by0, this._bx1, this._by1, ek);
  };

  // Katmanı GL'ye bas ve kirli bölgeyi temizle
  P._layerBosalt = function () {
    if (!this._dirty) return;
    this._dirty = false;
    if (this._kayip) return;
    const gl = this._gl, x0 = this._dx0, y0 = this._dy0, w = this._dx1 - x0, h = this._dy1 - y0, W = this._W, H = this._H;
    this._ciz();
    if (!this._lyrTex) {
      this._lyrTex = { t: gl.createTexture(), w: W, h: H };
      gl.bindTexture(gl.TEXTURE_2D, this._lyrTex.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this._bayt += W * H * 4;
    } else gl.bindTexture(gl.TEXTURE_2D, this._lyrTex.t);
    this._glTex = this._lyrTex;
    if (this._skipOK) {
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, this._lyrC);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    } else {
      let sc = this._scratch;
      if (!sc || sc.width < w || sc.height < h) { sc = this._scratch = document.createElement("canvas"); sc.width = Math.max(w, 256); sc.height = Math.max(h, 256); sc.__sx = sc.getContext("2d"); }
      sc.__sx.clearRect(0, 0, w, h); sc.__sx.drawImage(this._lyrC, x0, y0, w, h, 0, 0, w, h);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, sc);
    }
    kare.bosaltma++; kare.yuklenenPx += w * h;
    if (w * h * 5 >= W * H) { buyuk.say++; buyuk.px += w * h; }
    // GL'de bas: katmanın kirli bölgesi; kendi clip'i zaten katmanda uygulanmış → scissor yok
    this._parti(this._lyrTex, 1, this._seg, null, 4, 6);
    const u0 = x0 / W, v0 = y0 / H, u1 = (x0 + w) / W, v1 = (y0 + h) / H;
    this._dortgen(x0, y0, x0 + w, y0, x0 + w, y0 + h, x0, y0 + h, u0, v0, u1, v0, u1, v1, u0, v1, 0xffffffff, 0);
    // katmanda bölgeyi temizle (clip ve dönüşümden bağımsız)
    const L = this._L, S = this._S;
    L.restore(); L.save(); S.sifirla();
    L.clearRect(x0, y0, w, h);
    S.a = 1; S.b = 0; S.c = 0; S.d = 1; S.e = 0; S.f = 0;
  };

  // ----- yerli çizim koşulu -----
  // Dönüş: karışım kipi (BLEND_*) ya da -1 (yedek yol)
  P._yerliKip = function () {
    if (this._kayip) return -1;
    if (this._clip !== null && this._clip.karmasik) return ned(this, "karmaşık clip") || -1;
    if (this.filter !== "none") return ned(this, "filter") || -1;
    if (this.shadowBlur !== 0 || this.shadowOffsetX !== 0 || this.shadowOffsetY !== 0) { const c = renkCoz(this.shadowColor); if (c === null || c.a > 0) return ned(this, "gölge") || -1; }
    const k = BLEND_AD[this.globalCompositeOperation];
    return k === undefined ? (ned(this, "karışım " + this.globalCompositeOperation) || -1) : k;
  };
  P._renk = function (stil, ga) {
    if (typeof stil !== "string" || !(ga >= 0 && ga <= 1)) return -1;
    if (stil === this._gaS && ga === this._gaG) return this._gaC;
    const c = renkCoz(stil);
    if (c === null) return -1;
    const k = paketle(c, ga);
    this._gaS = stil; this._gaG = ga; this._gaC = k;
    return k;
  };

  // ----- çizim: drawImage -----
  P.drawImage = function (img, a, b, c, d, e, f, g, h) {
    const n = arguments.length;
    let blend = this._yerliKip(), rec = null;
    if (blend >= 0) { rec = this._dokuAl(img); if (rec === null) blend = -1; }
    let sx, sy, sw, sh, dx, dy, dw, dh;
    if (n === 3) { dx = a; dy = b; }
    else if (n === 5) { dx = a; dy = b; dw = c; dh = d; }
    else if (n === 9) { sx = a; sy = b; sw = c; sh = d; dx = e; dy = f; dw = g; dh = h; }
    else return this._fbResim(arguments);
    if (blend < 0) return this._fbResim(arguments);
    const iw = rec.w, ih = rec.h;
    if (n !== 9) { sx = 0; sy = 0; sw = iw; sh = ih; if (n === 3) { dw = iw; dh = ih; } }
    if (!isFinite(sx + sy + sw + sh + dx + dy + dw + dh)) return;
    if (sw === 0 || sh === 0 || dw === 0 || dh === 0) return;
    // negatif boyutlar: iki dikdörtgen de bağımsız normalleşir (Chrome yansıtmaz); sonra kaynak görüntü sınırına kırpılır (hedef orantılı)
    if (sw < 0) { sx += sw; sw = -sw; }
    if (sh < 0) { sy += sh; sh = -sh; }
    if (dw < 0) { dx += dw; dw = -dw; }
    if (dh < 0) { dy += dh; dh = -dh; }
    if (sx < 0 || sy < 0 || sx + sw > iw || sy + sh > ih) {
      const fx = dw / sw, fy = dh / sh, cx0 = Math.max(0, sx), cx1 = Math.min(iw, sx + sw), cy0 = Math.max(0, sy), cy1 = Math.min(ih, sy + sh);
      if (cx1 <= cx0 || cy1 <= cy0) return;
      dx += (cx0 - sx) * fx; dw = (cx1 - cx0) * fx; dy += (cy0 - sy) * fy; dh = (cy1 - cy0) * fy; sx = cx0; sw = cx1 - cx0; sy = cy0; sh = cy1 - cy0;
    }
    this._glHazir();
    const col = this._renkAlfa(this.globalAlpha);
    if (col === 0) return;
    const smp = this.imageSmoothingEnabled ? 0 : 1;
    this._parti(rec, smp, blend, this._clip, 4, 6);
    const A = this._a, B = this._b, C = this._c, D = this._d, E = this._e, F = this._f;
    const x0 = dx, x1 = dx + dw, y0 = dy, y1 = dy + dh;
    const u0 = sx / iw, u1 = (sx + sw) / iw, v0 = sy / ih, v1 = (sy + sh) / ih;
    this._dortgen(A * x0 + C * y0 + E, B * x0 + D * y0 + F, A * x1 + C * y0 + E, B * x1 + D * y0 + F, A * x1 + C * y1 + E, B * x1 + D * y1 + F, A * x0 + C * y1 + E, B * x0 + D * y1 + F,
      u0, v0, u1, v0, u1, v1, u0, v1, col, 0);
  };
  P._renkAlfa = function (ga) { // globalAlpha → önceden çarpılmış beyaz
    if (!(ga >= 0 && ga <= 1)) ga = 1;
    const k = (ga * 255 + 0.5) | 0;
    return ((k << 24) | (k << 16) | (k << 8) | k) >>> 0;
  };
  P._fbResim = function (args) {
    const n = args.length, img = args[0];
    let dx, dy, dw, dh;
    if (n === 9) { dx = args[5]; dy = args[6]; dw = args[7]; dh = args[8]; }
    else {
      dx = args[1]; dy = args[2];
      if (n === 5) { dw = args[3]; dh = args[4]; } else { dw = img && (img.naturalWidth || img.videoWidth || img.width) || 0; dh = img && (img.naturalHeight || img.videoHeight || img.height) || 0; }
    }
    const s = this._dortSinir(dx, dy, dw, dh, 1);
    const L = this._fbAc("drawImage", s[0], s[1], s[2], s[3]);
    if (L) L.drawImage.apply(L, args);
  };

  // ----- çizim: dikdörtgenler -----
  P.fillRect = function (x, y, w, h) {
    const blend = this._yerliKip(), st = this.fillStyle;
    let col = -1;
    if (blend >= 0) {
      if (typeof st === "string") col = this._renk(st, this.globalAlpha);
      else if (st !== null && typeof st === "object" && isFinite(x + y + w + h) && w !== 0 && h !== 0 && this._nesneDortgen(x, y, x + w, y + h, this._a, this._b, this._c, this._d, this._e, this._f, blend)) return;
    }
    if (col === -1) {
      const s = this._dortSinir(x, y, w, h, 1), L = this._fbAc("fillRect", s[0], s[1], s[2], s[3]);
      if (L) L.fillRect(x, y, w, h);
      return;
    }
    if (!isFinite(x + y + w + h) || w === 0 || h === 0 || col === 0) return;
    this._glHazir();
    this._parti(null, 0, blend, this._clip, 4, 6);
    const A = this._a, B = this._b, C = this._c, D = this._d, E = this._e, F = this._f, x1 = x + w, y1 = y + h;
    this._dortgen(A * x + C * y + E, B * x + D * y + F, A * x1 + C * y + E, B * x1 + D * y + F, A * x1 + C * y1 + E, B * x1 + D * y1 + F, A * x + C * y1 + E, B * x + D * y1 + F, 0, 0, 0, 0, 0, 0, 0, 0, col, -1);
  };
  P.clearRect = function (x, y, w, h) {
    if (this._kayip) return;
    if (!isFinite(x + y + w + h) || w === 0 || h === 0) return;
    if (this._clip !== null && this._clip.karmasik) { // karmaşık clip: katmanda kırpılmış şekil, GL'de silme karışımı
      const s = this._dortSinir(x, y, w, h, 1);
      const saklaGco = this.globalCompositeOperation, saklaFill = this.fillStyle, saklaGa = this.globalAlpha;
      this.globalCompositeOperation = "destination-out"; this.fillStyle = "#000"; this.globalAlpha = 1;
      const L = this._fbAc("clearRect", s[0], s[1], s[2], s[3]);
      if (L) L.fillRect(x, y, w, h);
      this.globalCompositeOperation = saklaGco; this.fillStyle = saklaFill; this.globalAlpha = saklaGa;
      return;
    }
    this._glHazir();
    const A = this._a, B = this._b, C = this._c, D = this._d, E = this._e, F = this._f;
    // tüm tuvali kaplayan eksenlere hizalı silme: gl.clear (clip yoksa)
    if (B === 0 && C === 0 && this._clip === null) {
      const X0 = A * x + E, X1 = A * (x + w) + E, Y0 = D * y + F, Y1 = D * (y + h) + F;
      if (Math.min(X0, X1) <= 0 && Math.max(X0, X1) >= this._W && Math.min(Y0, Y1) <= 0 && Math.max(Y0, Y1) >= this._H) {
        this._ciz(); const gl = this._gl;
        if (this._glScis !== null) { this._scissor(null); }
        gl.clear(gl.COLOR_BUFFER_BIT); return;
      }
    }
    this._parti(null, 0, BLEND_CLEAR, this._clip, 4, 6);
    const x1 = x + w, y1 = y + h;
    this._dortgen(A * x + C * y + E, B * x + D * y + F, A * x1 + C * y + E, B * x1 + D * y + F, A * x1 + C * y1 + E, B * x1 + D * y1 + F, A * x + C * y1 + E, B * x + D * y1 + F, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
  };
  P.strokeRect = function (x, y, w, h) {
    const blend = this._yerliKip();
    if (blend >= 0 && typeof this.strokeStyle === "string" && isFinite(x + y + w + h) && w !== 0 && h !== 0) {
      const col = this._renk(this.strokeStyle, this.globalAlpha), hw = col === -1 ? -1 : this._cizgiUygun();
      if (col !== -1 && hw >= 0) {
        if (col === 0) return;
        const A = this._a, B = this._b, C = this._c, D = this._d, E = this._e, F = this._f, x1 = x + w, y1 = y + h;
        this._cap = this.lineCap;
        if (this._seritBas([{ p: [A * x + C * y + E, B * x + D * y + F, A * x1 + C * y + E, B * x1 + D * y + F, A * x1 + C * y1 + E, B * x1 + D * y1 + F, A * x + C * y1 + E, B * x + D * y1 + F], kapali: true }], hw, kare, col, blend)) return;
      }
    }
    const s = this._dortSinir(x, y, w, h, this._cizgiPay());
    const L = this._fbAc("strokeRect", s[0], s[1], s[2], s[3]);
    if (L) L.strokeRect(x, y, w, h);
  };

  // ----- çizim: yol dolgusu / çizgisi / clip -----
  // Tek geometri komutlu yolu inceler. Dönüş: 1 elips (tam), 2 dikdörtgen, 0 diğer
  P._yolTur = function () {
    if (this._pn !== 1 || this._pbad) return 0;
    const pc = this._pc, i = this._pi, k = pc[i];
    if (k === C_ARC) { const s = pc[i + 4], e = pc[i + 5]; return Math.abs(e - s) >= TAM_TUR && pc[i + 3] >= 0 ? 1 : 0; }
    if (k === C_ELL) { const s = pc[i + 6], e = pc[i + 7]; return Math.abs(e - s) >= TAM_TUR && pc[i + 3] >= 0 && pc[i + 4] >= 0 ? 1 : 0; }
    if (k === C_RECT) return 2;
    return 0;
  };
  P.fill = function (a, b) {
    if (a !== undefined && typeof a === "object" && a !== null) return this._fbDolgu(a, b);
    if (this._pn === 0 && !this._pbad) return; // boş yol: boyanacak bir şey yok
    const blend = this._yerliKip();
    if (blend >= 0) {
      const tur = this._yolTur(), st = this.fillStyle;
      if (typeof st === "string") {
        const col = this._renk(st, this.globalAlpha);
        if (col !== -1) {
          if (tur !== 0) { if (col !== 0) this._yerliDolgu(tur, blend, col); return; }
          if (this._pn >= 1 && col !== 0 && this._yerliPoligon(blend, col)) return;
          if (col === 0 && this._pn > 0) return;
        }
      } else if (tur === 2 && st !== null && typeof st === "object" && this._esitMat(this._pgm)) {
        const pc = this._pc, i = this._pi, m = this._pgm, x = pc[i + 1], y = pc[i + 2];
        if (this._nesneDortgen(x, y, x + pc[i + 3], y + pc[i + 4], m[0], m[1], m[2], m[3], m[4], m[5], blend)) return;
      } else if (tur === 1 && st !== null && typeof st === "object" && this._esitMat(this._pgm)) {
        // eş merkezli daire dolgusu, degrade çemberini tamamen kapsıyorsa (parıltı): degrade karesi basılır
        const k = nesne.get(st), pc = this._pc, i = this._pi, m = this._pgm;
        if (k !== undefined && k.tur === "R") {
          const cx = pc[i + 1], cy = pc[i + 2], r = pc[i] === C_ARC ? pc[i + 3] : (pc[i + 3] === pc[i + 4] ? pc[i + 3] : -1);
          if (r >= 0 && k.a[0] === cx && k.a[1] === cy && r >= k.a[5] && this._nesneDortgen(cx - r, cy - r, cx + r, cy + r, m[0], m[1], m[2], m[3], m[4], m[5], blend)) return;
        }
      }
    }
    if (DEBUG && !this._neden) this._neden = "dolgu " + (typeof this.fillStyle === "string" ? "yol türü " + this._yolTur() + " pn=" + this._pn : (nesne.get(this.fillStyle) ? "nesne " + nesne.get(this.fillStyle).tur : "nesne ?"));
    this._fbDolgu(null, a);
  };
  P._yerliDolgu = function (tur, blend, col) {
    const pc = this._pc, i = this._pi, m = this._pgm;
    const A = m[0], B = m[1], C = m[2], D = m[3], E = m[4], F = m[5];
    this._glHazir();
    this._parti(null, 0, blend, this._clip, 4, 6);
    if (tur === 2) {
      const x = pc[i + 1], y = pc[i + 2], x1 = x + pc[i + 3], y1 = y + pc[i + 4];
      this._dortgen(A * x + C * y + E, B * x + D * y + F, A * x1 + C * y + E, B * x1 + D * y + F, A * x1 + C * y1 + E, B * x1 + D * y1 + F, A * x + C * y1 + E, B * x + D * y1 + F, 0, 0, 0, 0, 0, 0, 0, 0, col, -1);
      return;
    }
    let cx, cy, ux, uy, vx, vy; // yerel merkez ve iki yarı eksen vektörü
    if (pc[i] === C_ARC) { cx = pc[i + 1]; cy = pc[i + 2]; ux = pc[i + 3]; uy = 0; vx = 0; vy = pc[i + 3]; }
    else { const rx = pc[i + 3], ry = pc[i + 4], rot = pc[i + 5], cs = Math.cos(rot), sn = Math.sin(rot); cx = pc[i + 1]; cy = pc[i + 2]; ux = rx * cs; uy = rx * sn; vx = -ry * sn; vy = ry * cs; }
    const Ux = A * ux + C * uy, Uy = B * ux + D * uy, Vx = A * vx + C * vy, Vy = B * vx + D * vy;
    const lu = Math.hypot(Ux, Uy), lv = Math.hypot(Vx, Vy);
    if (lu < 1e-9 || lv < 1e-9) return;
    const pu = 1 + 1.5 / lu, pv = 1 + 1.5 / lv; // 1,5 piksellik yumuşatma payı
    const X = A * cx + C * cy + E, Y = B * cx + D * cy + F;
    const ax = Ux * pu, ay = Uy * pu, bx = Vx * pv, by = Vy * pv;
    this._dortgen(X - ax - bx, Y - ay - by, X + ax - bx, Y + ay - by, X + ax + bx, Y + ay + by, X - ax + bx, Y - ay + by, -pu, -pv, pu, -pv, pu, pv, -pu, pv, col, 1);
  };
  P._fbDolgu = function (yol, kural) {
    const s = yol ? this._p2dSinir(yol, 0) : this._yolSinir(0);
    if (s === null) return;
    const L = this._fbAc("fill", s[0], s[1], s[2], s[3]);
    if (!L) return;
    if (yol) { if (kural === undefined) L.fill(yol); else L.fill(yol, kural); return; }
    this._lyrYol();
    if (kural === undefined) L.fill(); else L.fill(kural);
  };
  P.stroke = function (yol) {
    if (yol !== undefined && yol !== null) {
      const s = this._p2dSinir(yol, this._cizgiPay());
      if (s === null) return;
      const L = this._fbAc("stroke", s[0], s[1], s[2], s[3]); if (L) L.stroke(yol); return;
    }
    if (this._pn === 0 && !this._pbad) return; // boş yol
    const blend = this._yerliKip();
    if (blend >= 0 && typeof this.strokeStyle === "string") {
      const col = this._renk(this.strokeStyle, this.globalAlpha);
      if (col !== -1 && (col === 0 || this._yerliCizgi(blend, col))) return;
    }
    if (DEBUG && !this._neden && typeof this.strokeStyle !== "string") this._neden = "strokeStyle nesne";
    const s = this._yolSinir(this._cizgiPay());
    const L = this._fbAc("stroke", s[0], s[1], s[2], s[3]);
    if (!L) return;
    this._lyrYol(); L.stroke();
  };
  P.clip = function (a, b) {
    let p2d = null, kural = "nonzero";
    if (a !== undefined && a !== null && typeof a === "object") { p2d = a; if (b) kural = b; } else if (a) kural = a;
    const ust = this._clip;
    // DER1: Path2D yerel koordinattadır; kırpıldığı andaki dönüşüm (m) saklanır, katmanda onunla kırpılır (eskiden birim dönüşüm: yolculuk nehri görünmüyordu)
    const dugum = { ust, kural, p2d, m: p2d ? [this._a, this._b, this._c, this._d, this._e, this._f] : null, pc: null, raw: null, karmasik: !!(ust && ust.karmasik), sc: null, rect: null, bb: ust ? ust.bb : null };
    let basit = false;
    if (!p2d && this._yolTur() === 2 && !this._pbad) {
      const pc = this._pc, i = this._pi, m = this._pgm;
      if ((m[1] === 0 && m[2] === 0) || (m[0] === 0 && m[3] === 0)) {
        const x = pc[i + 1], y = pc[i + 2], x1 = x + pc[i + 3], y1 = y + pc[i + 4];
        const X0 = m[0] * x + m[2] * y + m[4], Y0 = m[1] * x + m[3] * y + m[5], X1 = m[0] * x1 + m[2] * y1 + m[4], Y1 = m[1] * x1 + m[3] * y1 + m[5];
        let r = [Math.min(X0, X1), Math.min(Y0, Y1), Math.max(X0, X1), Math.max(Y0, Y1)];
        if (ust && ust.rect) { r = [Math.max(r[0], ust.rect[0]), Math.max(r[1], ust.rect[1]), Math.min(r[2], ust.rect[2]), Math.min(r[3], ust.rect[3])]; }
        if (!ust || (!ust.karmasik)) {
          basit = true; dugum.rect = r;
          const sx0 = Math.round(r[0]), sy0 = Math.round(r[1]), sx1 = Math.max(sx0, Math.round(r[2])), sy1 = Math.max(sy0, Math.round(r[3]));
          dugum.sc = [Math.max(0, sx0), Math.max(0, sy0), Math.max(0, sx1), Math.max(0, sy1)];
          dugum.bb = [r[0], r[1], r[2], r[3]];
        }
      }
    }
    if (!p2d) { dugum.pc = this._pc.slice(); dugum.raw = this._raw.slice(); }
    if (!basit) {
      dugum.karmasik = true;
      if (p2d) { // TBL1: kırpma kutusu = yolun kutusu (o anki dönüşümle) ∩ üst kırpma; bilinmiyorsa üstünki kalır
        const k = p2dKutu ? p2dKutu.al(p2d) : null;
        if (k !== null) {
          let bb;
          if (k.bos) bb = [0, 0, 0, 0];
          else {
            const a = this._a, b = this._b, c = this._c, d = this._d, e = this._e, f = this._f;
            const X0 = a * k[0] + c * k[1] + e, X1 = a * k[2] + c * k[1] + e, X2 = a * k[2] + c * k[3] + e, X3 = a * k[0] + c * k[3] + e;
            const Y0 = b * k[0] + d * k[1] + f, Y1 = b * k[2] + d * k[1] + f, Y2 = b * k[2] + d * k[3] + f, Y3 = b * k[0] + d * k[3] + f;
            bb = [Math.min(X0, X1, X2, X3), Math.min(Y0, Y1, Y2, Y3), Math.max(X0, X1, X2, X3), Math.max(Y0, Y1, Y2, Y3)];
          }
          if (bb[0] === bb[0] && bb[1] === bb[1] && bb[2] === bb[2] && bb[3] === bb[3]) {
            if (ust && ust.bb) { bb[0] = Math.max(bb[0], ust.bb[0]); bb[1] = Math.max(bb[1], ust.bb[1]); bb[2] = Math.min(bb[2], ust.bb[2]); bb[3] = Math.min(bb[3], ust.bb[3]); }
            dugum.bb = bb;
          }
        }
      }
      if (!p2d) { if (!this._pbad && this._bx0 !== Infinity) { const bb = [this._bx0, this._by0, this._bx1, this._by1]; if (ust && ust.bb) { bb[0] = Math.max(bb[0], ust.bb[0]); bb[1] = Math.max(bb[1], ust.bb[1]); bb[2] = Math.min(bb[2], ust.bb[2]); bb[3] = Math.min(bb[3], ust.bb[3]); } dugum.bb = bb; } else if (this._bx0 === Infinity && !this._pbad) dugum.bb = [0, 0, 0, 0]; }
    }
    this._clip = dugum;
  };

  // ----- metin ve diğerleri: katmana -----
  P.fillText = function (t, x, y, mw) { if (mw === undefined && this._metinYerli("fillText", t, x, y)) return; this._metin("fillText", t, x, y, mw); };
  P.strokeText = function (t, x, y, mw) { if (mw === undefined && this._metinYerli("strokeText", t, x, y)) return; this._metin("strokeText", t, x, y, mw); };
  P._metin = function (ad, t, x, y, mw) {
    if (this._kayip) return;
    if (!this._lyrC) { if (!this._W) return; this._layerKur(); }
    // ölçü için katman bağlamı: yalnız yazı tipi eşitlenir
    this._lyrEsle(BLEND_OVER);
    const L = this._L, m = L.measureText(String(t));
    const w = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width || 0), asc = m.actualBoundingBoxAscent || 0, dsc = m.actualBoundingBoxDescent || 0;
    const sz = Math.max(asc + dsc, 16);
    const bx0 = x - (m.actualBoundingBoxLeft || 0) - sz * 0.25, bx1 = x + w + sz * 0.25;
    const s = this._dortSinir(bx0, y - asc - sz * 0.25, bx1 - bx0, asc + dsc + sz * 0.5, ad === "strokeText" ? this._cizgiPay() : 0);
    const L2 = this._fbAc(ad, s[0], s[1], s[2], s[3]);
    if (!L2) return;
    if (mw === undefined) L2[ad](t, x, y); else L2[ad](t, x, y, mw);
  };
  P._katman = function () { if (!this._lyrC) { if (!this._W) return null; this._layerKur(); } this._lyrEsle(BLEND_OVER); return this._L; };
  P.measureText = function (t) { const L = this._katman(); return L ? L.measureText(t) : { width: 0 }; };
  P.createLinearGradient = function () { const L = this._katman(); return L.createLinearGradient.apply(L, arguments); };
  P.createRadialGradient = function () { const L = this._katman(); return L.createRadialGradient.apply(L, arguments); };
  P.createConicGradient = function () { const L = this._katman(); return L.createConicGradient.apply(L, arguments); };
  P.createPattern = function () { const L = this._katman(); return L.createPattern.apply(L, arguments); };
  P.createImageData = function () { const L = this._katman(); return L.createImageData.apply(L, arguments); };
  P.isPointInPath = function () { const L = this._katman(); if (!L) return false; this._lyrYol(); return L.isPointInPath.apply(L, arguments); };
  P.isPointInStroke = function () { const L = this._katman(); if (!L) return false; this._lyrYol(); return L.isPointInStroke.apply(L, arguments); };
  P.drawFocusIfNeeded = function () { /* kullanılmıyor */ };
  P.getImageData = function (x, y, w, h) { // GL çerçevesinden okunur (sınama ve araçlar için; yavaş)
    this._bosaltIc(); const gl = this._gl, px = new Uint8Array(w * h * 4), out = new ImageData(w, h);
    gl.readPixels(x, this._H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const s = ((h - 1 - r) * w + c) * 4, d = (r * w + c) * 4, a = px[s + 3];
      out.data[d] = a ? Math.min(255, Math.round(px[s] * 255 / a)) : 0; out.data[d + 1] = a ? Math.min(255, Math.round(px[s + 1] * 255 / a)) : 0;
      out.data[d + 2] = a ? Math.min(255, Math.round(px[s + 2] * 255 / a)) : 0; out.data[d + 3] = a;
    }
    return out;
  };
  P.putImageData = function () { console.warn("GLTuval: putImageData desteklenmiyor"); };

  // ----- yerli yollar: degrade / desen dolgusu, metin dokusu, çizgi ve çokgen (WGL1b) -----
  P._esitMat = function (m) { return m[0] === this._a && m[1] === this._b && m[2] === this._c && m[3] === this._d && m[4] === this._e && m[5] === this._f; };
  // Önbellekli küçük tuval (degrade rampası) → doku kaydı
  P._rampa = function (anahtar, yap) {
    let r = this._rmp.get(anahtar);
    if (r === undefined) {
      if (this._rmp.size > 96) { for (const k of this._rmp.values()) k.c.width = 0; this._rmp.clear(); }
      const c = document.createElement("canvas"); yap(c); r = { c }; this._rmp.set(anahtar, r);
    }
    return this._dokuAl(r.c);
  };
  function durakAnahtari(st) { let s = ""; for (let i = 0; i < st.length; i++) s += st[i][0] + st[i][1] + "|"; return s; }
  // fillStyle bir CanvasPattern / CanvasGradient ise yerel dikdörtgeni (x0,y0,x1,y1; dönüşüm A..F) GL'de basar. true: işlendi (boş çizim dahil)
  P._nesneDortgen = function (x0, y0, x1, y1, A, B, C, D, E, F, blend) {
    const k = nesne.get(this.fillStyle);
    if (k === undefined) return false;
    const ga = this.globalAlpha;
    if (!(ga >= 0 && ga <= 1)) return false;
    let rec, smp = 0, u0, v0, u1, v1, u2, v2, u3, v3, aK = 0;
    if (k.tur === "D") {
      if (k.rep !== "repeat" || k.bad) return ned(this, "desen " + k.rep);
      rec = this._dokuAl(k.src);
      if (rec === null) return false;
      smp = (this.imageSmoothingEnabled ? 0 : 1) | 2;
      const inv = k.inv, ia = inv ? inv[0] : 1, ib = inv ? inv[1] : 0, ic = inv ? inv[2] : 0, id = inv ? inv[3] : 1, ie = inv ? inv[4] : 0, jf = inv ? inv[5] : 0, tw = rec.w, th = rec.h;
      u0 = (ia * x0 + ic * y0 + ie) / tw; v0 = (ib * x0 + id * y0 + jf) / th;
      u1 = (ia * x1 + ic * y0 + ie) / tw; v1 = (ib * x1 + id * y0 + jf) / th;
      u2 = (ia * x1 + ic * y1 + ie) / tw; v2 = (ib * x1 + id * y1 + jf) / th;
      u3 = (ia * x0 + ic * y1 + ie) / tw; v3 = (ib * x0 + id * y1 + jf) / th;
    } else if (k.tur === "L") {
      const a = k.a, dx = a[2] - a[0], dy = a[3] - a[1], l2 = dx * dx + dy * dy, st = k.stops;
      if (!(l2 > 0) || st.length === 0) return true; // degrade boş: hiçbir şey boyanmaz
      rec = this._rampa("L" + durakAnahtari(st), (c) => {
        c.width = 256; c.height = 1; const x = c.getContext("2d"), g = x.createLinearGradient(0.5, 0, 255.5, 0);
        for (let i = 0; i < st.length; i++) g.addColorStop(st[i][0], st[i][1]);
        x.fillStyle = g; x.fillRect(0, 0, 256, 1);
      });
      if (rec === null) return false;
      const t = (x, y) => (0.5 + ((x - a[0]) * dx + (y - a[1]) * dy) / l2 * 255) / 256;
      u0 = t(x0, y0); u1 = t(x1, y0); u2 = t(x1, y1); u3 = t(x0, y1); v0 = v1 = v2 = v3 = 0.5;
    } else if (k.tur === "R") {
      const a = k.a, st = k.stops;
      if (st.length === 0) return true;
      const son = renkCoz(st[st.length - 1][1]);
      // yalnız eş merkezli, iç yarıçap 0 ve son durağı saydam (parıltı) degrade; kare dışı boyanmaz
      if (a[0] !== a[3] || a[1] !== a[4] || a[2] !== 0 || !(a[5] > 0) || son === null || son.a !== 0) return ned(this, "radyal degrade (eş merkezsiz / iç yarıçap / son durak opak)");
      for (let i = 0; i < st.length; i++) { const c = renkCoz(st[i][1]); if (c === null || st[i][0] > 1) return false; }
      const r1 = a[5], cx = a[0], cy = a[1];
      x0 = Math.max(x0, cx - r1); x1 = Math.min(x1, cx + r1); y0 = Math.max(y0, cy - r1); y1 = Math.min(y1, cy + r1);
      if (!(x1 > x0 && y1 > y0)) return true;
      // TBL1: eskiden degrade başına S×S (≤ 512²) tuval + doku kuruluyordu; alfası her kare değişen parıltılar her kare yeni doku
      // yüklüyordu (tablette doku belleği 50 → 87 MB). Şimdi doğrusal degradeyle ORTAK 256×1 rampa; yarıçap gölgelendiricide (aK = 4).
      rec = this._rampa("L" + durakAnahtari(st), (c) => {
        c.width = 256; c.height = 1; const x = c.getContext("2d"), g = x.createLinearGradient(0.5, 0, 255.5, 0);
        for (let i = 0; i < st.length; i++) g.addColorStop(st[i][0], st[i][1]);
        x.fillStyle = g; x.fillRect(0, 0, 256, 1);
      });
      if (rec === null) return false;
      u0 = (x0 - cx) / r1; u1 = (x1 - cx) / r1; u2 = u1; u3 = u0;
      v0 = (y0 - cy) / r1; v1 = v0; v2 = (y1 - cy) / r1; v3 = v2;
      aK = 4;
    } else return false;
    this._glHazir();
    this._parti(rec, smp, blend, this._clip, 4, 6);
    this._dortgen(A * x0 + C * y0 + E, B * x0 + D * y0 + F, A * x1 + C * y0 + E, B * x1 + D * y0 + F, A * x1 + C * y1 + E, B * x1 + D * y1 + F, A * x0 + C * y1 + E, B * x0 + D * y1 + F,
      u0, v0, u1, v1, u2, v2, u3, v3, this._renkAlfa(ga), aK);
    return true;
  };

  // ----- metin: küçük tuvale bir kez yazılır (font|metin|renk|çizgi anahtarıyla, LRU), piksele hizalı basılır -----
  P._metinTemizle = function () { for (const e of this._mc.values()) e.c.width = 0; this._mc.clear(); };
  P._metinYerli = function (ad, t, x, y) {
    const blend = this._yerliKip();
    if (blend < 0 || !(isFinite(x + y))) return false;
    const stroke = ad === "strokeText", stil = stroke ? this.strokeStyle : this.fillStyle;
    if (typeof stil !== "string") return false;
    const A = this._a;
    if (this._b !== 0 || this._c !== 0 || Math.abs(A - this._d) > 1e-9 || !(A > 0)) return ned(this, "dönük/düzgün olmayan ölçekli metin");
    const ga = this.globalAlpha;
    if (!(ga >= 0 && ga <= 1) || renkCoz(stil) === null) return false;
    const font = this.font, fm = FONT_BOYUT_RE.exec(font);
    if (fm === null) return false;
    t = String(t);
    const lw = stroke ? this.lineWidth : 0;
    const anahtar = (stroke ? "S" + lw + this.lineJoin + this.miterLimit : "F") + "|" + font + "|" + this.textAlign + "|" + this.textBaseline + "|" + this.direction + "|" + A.toFixed(4) + "|" + stil + "|" + t;
    let e = this._mc.get(anahtar);
    if (e === undefined) {
      if (!this._mcx) { this._mcx = document.createElement("canvas").getContext("2d"); }
      const mx = this._mcx, f2 = font.replace(FONT_BOYUT_RE, (_, n) => (parseFloat(n) * A) + "px");
      mx.font = f2; mx.textAlign = this.textAlign; mx.textBaseline = this.textBaseline; mx.direction = this.direction;
      const m = mx.measureText(t), abl = m.actualBoundingBoxLeft, abr = m.actualBoundingBoxRight, asc = m.actualBoundingBoxAscent, dsc = m.actualBoundingBoxDescent;
      if (!isFinite(abl + abr + asc + dsc)) return false;
      const pad = Math.ceil(lw * A * Math.min(this.miterLimit, 3) * 0.5) + 2, w = Math.ceil(abl + abr) + 2 * pad, h = Math.ceil(asc + dsc) + 2 * pad;
      if (w <= 0 || h <= 0 || w * h > 1048576) return false;
      if (this._mc.size >= 400) { const ilk = this._mc.keys().next().value, o = this._mc.get(ilk); o.c.width = 0; this._mc.delete(ilk); }
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const cx = c.getContext("2d"); cx.font = f2; cx.textAlign = this.textAlign; cx.textBaseline = this.textBaseline; cx.direction = this.direction;
      if (stroke) { cx.strokeStyle = stil; cx.lineWidth = lw * A; cx.lineJoin = this.lineJoin; cx.miterLimit = this.miterLimit; cx.strokeText(t, pad + abl, pad + asc); }
      else { cx.fillStyle = stil; cx.fillText(t, pad + abl, pad + asc); }
      e = { c, ox: pad + abl, oy: pad + asc, w, h };
      this._mc.set(anahtar, e);
    } else { this._mc.delete(anahtar); this._mc.set(anahtar, e); }
    const rec = this._dokuAl(e.c);
    if (rec === null) return false;
    const dx = Math.round(A * x + this._e - e.ox), dy = Math.round(A * y + this._f - e.oy);
    this._glHazir();
    this._parti(rec, 1, blend, this._clip, 4, 6);
    this._dortgen(dx, dy, dx + e.w, dy, dx + e.w, dy + e.h, dx, dy + e.h, 0, 0, 1, 0, 1, 1, 0, 1, this._renkAlfa(ga), 0);
    return true;
  };

  // ----- yol → çokgen çizgileri (cihaz pikseli) -----
  // Tek dönüşümle kurulmuş (SETM yok) ve yalnız moveTo/lineTo/eğri/arc/ellipse/rect/close içeren yolu düzleştirir. Dönüş: [{ n, p: [x,y,...], kapali }] ya da null
  P._duzlestir = function () {
    if (this._pbad || this._pmulti) return ned(this, this._pbad ? "yol bilinmiyor" : "yol sırasında dönüşüm değişti") || null;
    const pc = this._pc, m = this._pgm, a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], sc = Math.sqrt(Math.abs(a * d - b * c));
    const alt = []; let cur = null, bx = 0, by = 0, lx = 0, ly = 0, basVar = false, top = 0;
    const nok = (x, y) => { cur.p.push(a * x + c * y + e, b * x + d * y + f); top++; lx = x; ly = y; };
    const yeni = () => { cur = { p: [], kapali: false }; alt.push(cur); };
    for (let i = 0, n = pc.length; i < n;) {
      const k = pc[i];
      switch (k) {
        case C_SETM: i += 7; break;
        case C_M: yeni(); bx = pc[i + 1]; by = pc[i + 2]; basVar = true; nok(bx, by); i += 3; break;
        case C_L: {
          const x = pc[i + 1], y = pc[i + 2];
          if (cur === null) { yeni(); if (basVar) nok(bx, by); else { bx = x; by = y; basVar = true; } }
          nok(x, y); i += 3; break;
        }
        case C_Q: case C_B: {
          if (cur === null) { yeni(); if (basVar) nok(bx, by); else { bx = pc[i + 1]; by = pc[i + 2]; basVar = true; nok(bx, by); } }
          const x0 = lx, y0 = ly;
          let len;
          if (k === C_Q) { len = Math.hypot(pc[i + 1] - x0, pc[i + 2] - y0) + Math.hypot(pc[i + 3] - pc[i + 1], pc[i + 4] - pc[i + 2]); }
          else { len = Math.hypot(pc[i + 1] - x0, pc[i + 2] - y0) + Math.hypot(pc[i + 3] - pc[i + 1], pc[i + 4] - pc[i + 2]) + Math.hypot(pc[i + 5] - pc[i + 3], pc[i + 6] - pc[i + 4]); }
          const ns = Math.min(48, Math.max(4, Math.ceil(Math.sqrt(len * sc))));
          for (let s = 1; s <= ns; s++) {
            const t = s / ns, u = 1 - t;
            if (k === C_Q) nok(u * u * x0 + 2 * u * t * pc[i + 1] + t * t * pc[i + 3], u * u * y0 + 2 * u * t * pc[i + 2] + t * t * pc[i + 4]);
            else nok(u * u * u * x0 + 3 * u * u * t * pc[i + 1] + 3 * u * t * t * pc[i + 3] + t * t * t * pc[i + 5], u * u * u * y0 + 3 * u * u * t * pc[i + 2] + 3 * u * t * t * pc[i + 4] + t * t * t * pc[i + 6]);
          }
          i += k === C_Q ? 5 : 7; break;
        }
        case C_ARC: case C_ELL: {
          let cx, cy, rx, ry, rot, s, en, ccw;
          if (k === C_ARC) { cx = pc[i + 1]; cy = pc[i + 2]; rx = ry = pc[i + 3]; rot = 0; s = pc[i + 4]; en = pc[i + 5]; ccw = pc[i + 6] === 1; i += 7; }
          else { cx = pc[i + 1]; cy = pc[i + 2]; rx = pc[i + 3]; ry = pc[i + 4]; rot = pc[i + 5]; s = pc[i + 6]; en = pc[i + 7]; ccw = pc[i + 8] === 1; i += 9; }
          if (rx < 0 || ry < 0) return ned(this, "eksi yarıçap") || null;
          let dl = en - s;
          if (!ccw) { if (dl >= TAU) dl = TAU; else { dl %= TAU; if (dl < 0) dl += TAU; } }
          else { if (dl <= -TAU) dl = -TAU; else { dl %= TAU; if (dl > 0) dl -= TAU; } }
          const rd = Math.max(rx, ry) * sc, da = 2 * Math.acos(Math.max(0, 1 - 0.1 / Math.max(rd, 0.2))) || 1, ns = Math.min(180, Math.max(4, Math.ceil(Math.abs(dl) / da)));
          const cr = Math.cos(rot), sr = Math.sin(rot);
          const pt = (ang) => { const ex = rx * Math.cos(ang), ey = ry * Math.sin(ang); nok(cx + ex * cr - ey * sr, cy + ex * sr + ey * cr); };
          const tam = Math.abs(dl) >= TAU - 1e-9;
          if (cur === null) { yeni(); pt(s); } else pt(s);
          for (let q = 1; q <= ns; q++) pt(s + dl * q / ns);
          if (tam) cur.kapali = true;
          break;
        }
        case C_RECT: {
          const x = pc[i + 1], y = pc[i + 2], w = pc[i + 3], h = pc[i + 4];
          yeni(); nok(x, y); nok(x + w, y); nok(x + w, y + h); nok(x, y + h); cur.kapali = true; bx = x; by = y; basVar = true; lx = x; ly = y; cur = null; i += 5; break;
        }
        case C_CLOSE: if (cur !== null) { cur.kapali = true; lx = bx; ly = by; cur = null; } i += 1; break;
        case C_RAW: {
          const ham = this._raw[pc[i + 1]];
          if (ham[0] !== "roundRect") return ned(this, "yol komutu " + ham[0]) || null;
          const q = ham[1]; let x = q[0], y = q[1], w = q[2], h = q[3], r = q[4];
          if (!isFinite(x + y + w + h) || w < 0 || h < 0) return ned(this, "roundRect eksi boyut") || null;
          let tl, tr, br, bl;
          if (r === undefined) tl = tr = br = bl = 0;
          else if (typeof r === "number") tl = tr = br = bl = r;
          else if (Array.isArray(r) && r.length >= 1 && r.length <= 4 && r.every((v) => typeof v === "number")) {
            if (r.length === 1) tl = tr = br = bl = r[0]; else if (r.length === 2) { tl = br = r[0]; tr = bl = r[1]; } else if (r.length === 3) { tl = r[0]; tr = bl = r[1]; br = r[2]; } else { tl = r[0]; tr = r[1]; br = r[2]; bl = r[3]; }
          } else return ned(this, "roundRect yarıçap biçimi") || null;
          if (!(tl >= 0 && tr >= 0 && br >= 0 && bl >= 0) || !isFinite(tl + tr + br + bl)) return ned(this, "roundRect yarıçap") || null;
          let fk = 1;
          if (tl + tr > 0) fk = Math.min(fk, w / (tl + tr)); if (bl + br > 0) fk = Math.min(fk, w / (bl + br)); if (tl + bl > 0) fk = Math.min(fk, h / (tl + bl)); if (tr + br > 0) fk = Math.min(fk, h / (tr + br));
          tl *= fk; tr *= fk; br *= fk; bl *= fk;
          yeni(); bx = x + tl; by = y; basVar = true;
          const kose = (cx, cy, rr, a0) => { if (!(rr > 0)) { nok(cx, cy); return; } const ns = Math.min(40, Math.max(3, Math.ceil(1.5708 / (2 * Math.acos(Math.max(0, 1 - 0.1 / Math.max(rr * sc, 0.2))) || 1)))); for (let q2 = 0; q2 <= ns; q2++) { const an = a0 + 1.5707963267948966 * q2 / ns; nok(cx + rr * Math.cos(an), cy + rr * Math.sin(an)); } };
          kose(x + tl, y + tl, tl, Math.PI); kose(x + w - tr, y + tr, tr, -Math.PI / 2); kose(x + w - br, y + h - br, br, 0); kose(x + bl, y + h - bl, bl, Math.PI / 2);
          cur.kapali = true; lx = bx; ly = by; cur = null; i += 2; break;
        }
        default: return ned(this, "yol komutu " + k) || null;
      }
      if (top > 6000) return ned(this, "çok nokta") || null;
    }
    return alt;
  };
  // Basit (kendini kesmeyen) çokgen mi: kenar çiftlerinin kesişimi
  function basitMi(p, n) {
    const kes = (ax, ay, bx, by, cx, cy, dx, dy) => {
      const d1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), d2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax), d3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), d4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
      return d1 * d2 < 0 && d3 * d4 < 0;
    };
    for (let i = 0; i < n; i++) {
      const i2 = (i + 1) % n;
      for (let j = i + 2; j < n; j++) {
        const j2 = (j + 1) % n;
        if (j2 === i) continue;
        if (kes(p[i * 2], p[i * 2 + 1], p[i2 * 2], p[i2 * 2 + 1], p[j * 2], p[j * 2 + 1], p[j2 * 2], p[j2 * 2 + 1])) return false;
      }
    }
    return true;
  }
  // Kulak kesme üçgenlemesi: ccw = (shoelace > 0) yönlü basit çokgen; dönüş üçlü indeks listesi ya da null
  function kulakKes(q, n, ccw) {
    const idx = []; for (let i = 0; i < n; i++) idx.push(ccw ? i : n - 1 - i);
    const out = []; let guard = n * n + 8;
    while (idx.length > 3 && guard-- > 0) {
      let kesti = false;
      for (let i = 0; i < idx.length; i++) {
        const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
        const ax = q[a * 2], ay = q[a * 2 + 1], bx = q[b * 2], by = q[b * 2 + 1], cx = q[c * 2], cy = q[c * 2 + 1];
        if ((bx - ax) * (cy - by) - (by - ay) * (cx - bx) <= 1e-9) continue; // dışbükey değil
        let icinde = false;
        for (let j = 0; j < idx.length && !icinde; j++) {
          const v = idx[j]; if (v === a || v === b || v === c) continue;
          const px = q[v * 2], py = q[v * 2 + 1];
          if ((bx - ax) * (py - ay) - (by - ay) * (px - ax) >= -1e-9 && (cx - bx) * (py - by) - (cy - by) * (px - bx) >= -1e-9 && (ax - cx) * (py - cy) - (ay - cy) * (px - cx) >= -1e-9) icinde = true;
        }
        if (icinde) continue;
        out.push(a, b, c); idx.splice(i, 1); kesti = true; break;
      }
      if (!kesti) return null;
    }
    if (idx.length === 3) out.push(idx[0], idx[1], idx[2]);
    return out;
  }
  // Çokgen noktalarını temizler (art arda yinelenenler; kapalıda son = ilk)
  function temizNokta(p, kapali) {
    const o = [];
    for (let i = 0; i < p.length; i += 2) { const n = o.length; if (n === 0 || Math.abs(p[i] - o[n - 2]) > 1e-6 || Math.abs(p[i + 1] - o[n - 1]) > 1e-6) o.push(p[i], p[i + 1]); }
    if (kapali && o.length >= 4 && Math.abs(o[0] - o[o.length - 2]) < 1e-6 && Math.abs(o[1] - o[o.length - 1]) < 1e-6) o.length -= 2;
    return o;
  }
  // Miter kaydırma vektörleri: her köşe için (ox, oy) birim normal × ölçek (uzaklık 1'e göre). sag: +1 sol normal, orient: çokgen yönü
  // Dönüş: Float64Array(2n) ya da null (çok sivri / kısa kenar)
  function miterler(p, kapali, mesafe, orient) {
    const n = p.length / 2, ox = new Float64Array(n * 2), seg = new Float64Array(n * 3); // her kenar: nx, ny, uzunluk
    const kn = kapali ? n : n - 1;
    for (let i = 0; i < kn; i++) {
      const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dy = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dy);
      if (l < 1e-9) return null;
      seg[i * 3] = -dy / l * orient; seg[i * 3 + 1] = dx / l * orient; seg[i * 3 + 2] = l;
    }
    for (let i = 0; i < n; i++) {
      let n0x, n0y, n1x, n1y, kisa;
      if (!kapali && i === 0) { n0x = n1x = seg[0]; n0y = n1y = seg[1]; kisa = seg[2]; }
      else if (!kapali && i === n - 1) { n0x = n1x = seg[(i - 1) * 3]; n0y = n1y = seg[(i - 1) * 3 + 1]; kisa = seg[(i - 1) * 3 + 2]; }
      else { const a = (i - 1 + n) % n; n0x = seg[a * 3]; n0y = seg[a * 3 + 1]; n1x = seg[i * 3]; n1y = seg[i * 3 + 1]; kisa = Math.min(seg[a * 3 + 2], seg[i * 3 + 2]); }
      let bx = n0x + n1x, by = n0y + n1y; const bl = Math.hypot(bx, by);
      if (bl < 1e-9) return null;
      bx /= bl; by /= bl;
      const ch = bx * n0x + by * n0y; // cos(yarım dönüş)
      if (ch < 0.25) return null; // çok sivri: yedek yol
      const ms = 1 / ch;
      if (ms > 1.0001 && mesafe * Math.sqrt(ms * ms - 1) > 0.5 * kisa) return null; // iç taraf kendini keser
      ox[i * 2] = bx * ms; ox[i * 2 + 1] = by * ms;
    }
    return ox;
  }
  // AA'lı çizgi (şerit): köşe başına iki nokta (±), uv = (işaretli uzaklık, yarım kalınlık), k = 3
  P._seritBas = function (alt, hw, kare, col, blend) {
    let nv = 0, ni = 0; const hazir = [];
    const D = hw + 1;
    for (let s = 0; s < alt.length; s++) {
      const a = alt[s], p = temizNokta(a.p, a.kapali), n = p.length / 2;
      if (n < 2) continue;
      if (n === 2 && a.kapali) continue;
      const mo = miterler(p, a.kapali, D, 1);
      if (mo === null) return ned(this, "sivri köşe / kısa kenar");
      hazir.push({ p, mo, n, kapali: a.kapali }); nv += n * 2; ni += (a.kapali ? n : n - 1) * 6;
    }
    if (nv === 0) return true;
    if (nv > MAXV - 8 || ni > MAXI - 12) return ned(this, "çok köşe");
    this._glHazir();
    this._parti(null, 0, blend, this._clip, nv, ni);
    const sq = this._cap === "square" || this._cap === "round" ? hw : 0;
    for (const h of hazir) {
      const { p, mo, n } = h, ilk = this._nv;
      for (let i = 0; i < n; i++) {
        let x = p[i * 2], y = p[i * 2 + 1];
        if (sq && !h.kapali && (i === 0 || i === n - 1)) { // kare uç: yön boyunca hw uzat
          const j = i === 0 ? 1 : n - 2, dx = x - p[j * 2], dy = y - p[j * 2 + 1], l = Math.hypot(dx, dy) || 1; x += dx / l * sq; y += dy / l * sq;
        }
        const ex = mo[i * 2] * D, ey = mo[i * 2 + 1] * D;
        this._v(x + ex, y + ey, D, hw, col, 3); this._v(x - ex, y - ey, -D, hw, col, 3);
      }
      const kn = h.kapali ? n : n - 1;
      for (let i = 0; i < kn; i++) {
        const j = (i + 1) % n, a = ilk + i * 2, b = ilk + j * 2;
        this._t(a, a + 1, b); this._t(a + 1, b + 1, b);
      }
    }
    kare.dortgen += ni / 6;
    return true;
  };
  P._v = function (x, y, u, v, col, k) {
    const o = this._nv * SAYI_STRIDE, vf = this._vf;
    vf[o] = x; vf[o + 1] = y; vf[o + 2] = u; vf[o + 3] = v; this._vu[o + 4] = col; vf[o + 5] = k;
    return this._nv++;
  };
  P._t = function (a, b, c) { const i = this._ni, ix = this._ix; ix[i] = a; ix[i + 1] = b; ix[i + 2] = c; this._ni = i + 3; };
  // çizgi koşulları: kesikli yok, miter birleşim, düz/kare uç, benzerlik dönüşümü (düzgün ölçek)
  P._cizgiUygun = function () {
    if (this._dash.length !== 0) return ned(this, "kesikli") || -1;
    const A = this._a, B = this._b, C = this._c, D = this._d, s1 = Math.hypot(A, B), s2 = Math.hypot(C, D);
    if (!(s1 > 0) || Math.abs(s1 - s2) > 1e-6 * s1 || Math.abs(A * C + B * D) > 1e-6 * s1 * s2) return ned(this, "düzgün olmayan ölçek") || -1;
    const lw = this.lineWidth; if (!(lw > 0) || !isFinite(lw)) return ned(this, "lineWidth") || -1;
    const hw = lw * s1 * 0.5;
    // yuvarlak birleşim/uç yalnız ince çizgide (yarım kalınlık ≤ 2,5 px) dik birleşim / kare uçla yaklaşıklanır
    if (this.lineJoin !== "miter" && !(hw <= 2.5 && (this.lineJoin === "round" || this.lineJoin === "bevel"))) return ned(this, "birleşim " + this.lineJoin) || -1;
    const cap = this.lineCap; if (cap !== "butt" && cap !== "square" && !(cap === "round" && hw <= 2.5)) return ned(this, "uç " + cap) || -1;
    return hw;
  };
  P._yerliCizgi = function (blend, col) {
    const hw = this._cizgiUygun();
    if (hw < 0) return false;
    const alt = this._duzlestir();
    if (alt === null) return false;
    this._cap = this.lineCap;
    return this._seritBas(alt, hw, kare, col, blend);
  };
  P._yerliPoligon = function (blend, col) {
    const alt = this._duzlestir();
    if (alt === null) return false;
    if (alt.length !== 1) return ned(this, "çok altyol");
    const p = temizNokta(alt[0].p, true), n = p.length / 2;
    if (n < 3 || n > 600) return ned(this, "köşe sayısı " + n);
    // dışbükeylik ve yön
    let isr = 0, a2 = 0, konveks = true;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, l = (i + 2) % n, cr = (p[j * 2] - p[i * 2]) * (p[l * 2 + 1] - p[j * 2 + 1]) - (p[j * 2 + 1] - p[i * 2 + 1]) * (p[l * 2] - p[j * 2]);
      if (cr > 1e-9) { if (isr < 0) konveks = false; if (isr === 0) isr = 1; } else if (cr < -1e-9) { if (isr > 0) konveks = false; if (isr === 0) isr = -1; }
      a2 += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1];
    }
    if (isr === 0 || Math.abs(a2) < 1e-9) return true; // çizgi/nokta: boyanacak alan yok
    if (!konveks && (n > 64 || !basitMi(p, n))) return ned(this, "içbükey/kendini kesen çokgen");
    const orient = a2 > 0 ? 1 : -1; // dışa normal yönü: miterler() sol normal (-dy,dx) × orient; a2 > 0 → iç sol, dış sağ → orient = -1 kullan
    const mo = miterler(p, true, 0.5, -orient);
    if (mo === null) { // küçük/sivri çokgen: kenar yumuşatmasız, düz doldurulur (üçgenlenebiliyorsa)
      const tri = konveks ? null : kulakKes(p, n, a2 > 0);
      if (!konveks && tri === null) return ned(this, "çokgen üçgenlenemedi");
      this._glHazir();
      this._parti(null, 0, blend, this._clip, n, (n - 2) * 3);
      const b0 = this._nv;
      for (let i = 0; i < n; i++) this._v(p[i * 2], p[i * 2 + 1], 0, 0, col, -1);
      if (tri === null) { for (let i = 1; i < n - 1; i++) this._t(b0, b0 + i, b0 + i + 1); }
      else for (let i = 0; i < tri.length; i += 3) this._t(b0 + tri[i], b0 + tri[i + 1], b0 + tri[i + 2]);
      kare.dortgen += n - 2;
      return true;
    }
    let kulak = null;
    if (!konveks) { // içbükey: iç halkanın kulak kesme üçgenlemesi
      const q = new Float64Array(n * 2);
      for (let i = 0; i < n; i++) { q[i * 2] = p[i * 2] - mo[i * 2] * 0.5; q[i * 2 + 1] = p[i * 2 + 1] - mo[i * 2 + 1] * 0.5; }
      kulak = kulakKes(q, n, a2 > 0);
      if (kulak === null) return ned(this, "çokgen üçgenlenemedi");
    }
    this._glHazir();
    this._parti(null, 0, blend, this._clip, n * 2, n * 6 + (n - 2) * 3);
    const ilk = this._nv, H = 0.5;
    for (let i = 0; i < n; i++) { // iç halka (kapsama 1), dış halka (kapsama 0)
      const x = p[i * 2], y = p[i * 2 + 1], ex = mo[i * 2] * H, ey = mo[i * 2 + 1] * H;
      this._v(x - ex, y - ey, 1, 0, col, 2); this._v(x + ex, y + ey, 0, 0, col, 2);
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ilk + i * 2, b = ilk + j * 2; this._t(a, a + 1, b); this._t(a + 1, b + 1, b); }
    if (kulak === null) { for (let i = 1; i < n - 1; i++) this._t(ilk, ilk + i * 2, ilk + (i + 1) * 2); }
    else for (let i = 0; i < kulak.length; i += 3) this._t(ilk + kulak[i] * 2, ilk + kulak[i + 1] * 2, ilk + kulak[i + 2] * 2);
    kare.dortgen += n * 2 + (n - 2);
    return true;
  };

  // ----- kare sonu -----
  P.kareBitir = function () {
    if (this._kayip) { this._islem = false; return; }
    this._bosaltIc();
    this._islem = false;
    this._kareNo++;
    const gl = this._gl;
    if (this.canvas.width !== this._W || this.canvas.height !== this._H) this.boyutla();
    if ((this._kareNo & 63) === 0) this._dokuTemizle();
    kare.dokuBellekMB = Math.round(this._bayt / 1048576 * 10) / 10; kare.dokuSayisi = this._kayit.size;
    for (const k in kare) toplam[k] = (toplam[k] || 0) + kare[k];
    toplam.kare++;
    GLTuval.sayac = kare; kare = yeniSayac();
  };
  P.baglamiKaybet = function () { const k = this._loseExt; if (k) k.loseContext(); return !!k; }; // sınama: WEBGL_lose_context (kayıpta getExtension null döner: önceden saklanır)
  P.baglamiGetir = function () { const k = this._loseExt; if (k) k.restoreContext(); return !!k; };

  // ---------- kurucu ----------
  function kur(canvas, secenek) {
    if (canvas.__glCephe) return canvas.__glCephe._oldu ? null : canvas.__glCephe;
    if (kapali) return null;
    const zorla = bayrakDegeri() === "zorla";
    const nitelik = { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !zorla };
    // Başarısızlık kalıcıdır (aynı oturumda yeniden denenmez; her oyun başında yeni bağlam açılıp kapanmasın)
    const yok = (neden) => { GLTuval.neden = neden; kapali = neden; izlemeKaldir(); return null; };
    try { // önce deneme tuvali: oyun tuvali boşuna GL'ye kilitlenmesin
      const d = document.createElement("canvas"), g = d.getContext("webgl2", nitelik);
      if (!g) return yok("webgl2-yok-ya-da-yazilim");
      const k = g.getExtension("WEBGL_lose_context"); if (k) k.loseContext();
    } catch (e) { return yok("deneme-hatasi"); }
    let gl = null;
    try { gl = canvas.getContext("webgl2", nitelik); } catch (_) { gl = null; }
    if (!gl) return yok("baglam-yok");
    try {
      izlemeKur();
      if (!p2dKutu) p2dKutu = p2dKutuKur(window);
      const c = new Cephe(canvas, gl, secenek);
      izleme.cephe = c; GLTuval.son = c; GLTuval.neden = "";
      return c;
    } catch (e) {
      // GL bağlamı bu tuvale alındı: tuval artık 2D alamaz. Oyuna taze tuvalle 2D'ye geçmesi bildirilir (game.js glTuvalDus)
      const neden = "kurulum: " + (e && e.message);
      yok(neden); if (window.console) console.warn("GLTuval kurulamadı", e);
      try { if (secenek && secenek.dusus) secenek.dusus(neden); } catch (_) { /* oyun yedeği kendisi yürütür */ }
      return null;
    }
  }
  function kapat(neden) { kapali = neden || "kapali"; izlemeKaldir(); izleme.cephe = null; }

  const GLTuval = window.GLTuval = { istenen, kur, kapat, sayac: kare, toplam, yedekDokum, neden: "", son: null, zorla: () => bayrakDegeri() === "zorla", debug: DEBUG, buyukAl, izlemeKur, izlemeKaldir, bellekMB: () => (GLTuval.son ? Math.round(GLTuval.son._bayt / 1048576 * 10) / 10 : 0) };
  if (istenen()) { izlemeKur(); try { p2dKutu = p2dKutuKur(window); } catch (_) { p2dKutu = null; } } // kaynak tuvaller game.js'ten önce oluşabilir: değişim izleme baştan açık
})();
