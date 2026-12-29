/* DENİZ CANLILARI (DNZ1, 27 Aralık 2026; Mahmut: "denizlerde yunuslar, köpek balıkları, balinalar, foklar gibi deniz hayvanlarında yüzdürelim …
   ChatGPT ile tasarlayıp Meshi AI ile 3 boyutlu hale getirip öyle ekleyelim"). Ülke haritalarının denizinde gerçek 3B modeller yüzer.
   Model: model/dc-<kod>.glb (ChatGPT paftası → Meshy → Blender ile sadeleştirme; burun +x, sırt +y, boy 1). Kuyruk, gövde ve yüzgeçler köşe
   gölgelendiricisinde bükülür; her canlı ekrandaki gerçek boyunda ayrı WebGL2 tuvaline çizilip oyuna basılır (kare tablosu yok, bulanıklaşmaz).
   Köpük, dalga ve ses (28 Aralık 2026; Mahmut: "yüzen atlayıp dalan canlılara köpük dalga efekti uygula ayrıca ses efekti de"): görseller
   ChatGPT, hareket kod; sesler ElevenLabs (ses_uret_dnz.py), oyunun ses ayarına, kameraya uzaklığa ve en az araya uyar.
   Yalnız görüntü ve ses: çarpışma, ağ ve kayıt alanı yok. Su efektleri gorsel/dc-*.webp (ChatGPT). ?denizcanli=0 kapatır. */
(function () {
  "use strict";
  const U = window.UlkeHarita, D = window.DenizCanlilari = { hazir: false, liste: [], sayac: 0, bos: 0 };
  if (!U || !U.istek || !window.turZeminCiz || /[?&]denizcanli=0/.test(location.search)) return;

  // boy: ekranda oyun pikseli; hiz: px/sn; yan: kuyruk yana (balık) mı aşağı yukarı (memeli) mı; gen: kuyruk genliği; tempo: kuyruk vuruşu; acik: karadan en az uzaklık
  const TUR = {
    yunus: { boy: 145, hiz: 62, yan: 0, gen: 0.075, tempo: 7.5, kanat: 0.10, acik: 85 },
    kopekbaligi: { boy: 172, hiz: 46, yan: 1, gen: 0.085, tempo: 4.6, kanat: 0.03, acik: 95 },
    balina: { boy: 330, hiz: 26, yan: 0, gen: 0.06, tempo: 1.9, kanat: 0.16, acik: 190 },
    fok: { boy: 108, hiz: 40, yan: 1, gen: 0.07, tempo: 6, kanat: 0.20, acik: 62 },
  };
  const EN_COK = 26, ARA = 400, HUCRE = 24, TAU = Math.PI * 2, SIN = Math.sin(50 * Math.PI / 180), COS = Math.cos(50 * Math.PI / 180);
  const kar = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const sikis = (v, a, b) => (v < a ? a : v > b ? b : v), fark = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------- WebGL2 ----------
  let gl = null, tuval = null, prog = null, yer = {}, olu = false;
  const M = {}, S = {};
  const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 u;
uniform float faz, gen, yan, kanat, don, bas, yat, yon, h, olc; uniform vec4 hucre; out vec2 vu; out vec3 vn; out float vh; out vec3 vp;
void main(){ vec3 q=p, m=n; float k=clamp((0.22-p.x)/0.72,0.,1.), a=gen*k*k, s=faz+p.x*4.2;
 float o=a*sin(s), d=a*4.2*cos(s)-gen*2.*k/0.72*sin(s)*step(p.x,0.22);
 float z=abs(p.z), c=max(z-0.13,0.); q.y+=kanat*c*sin(faz*0.5)*2.4;
 if(yan>0.5){ q.z+=o; m.x-=d*n.z; } else { q.y+=o; m.x-=d*n.y; }
 q.z+=don*(p.x*p.x-0.04)*sign(-p.x)*-0.9*step(p.x,0.)+don*p.x*p.x*0.35*step(0.,p.x);
 float cy=cos(yat), sy=sin(yat); q.yz=mat2(cy,sy,-sy,cy)*q.yz; m.yz=mat2(cy,sy,-sy,cy)*m.yz;
 float cb=cos(bas), sb=sin(bas); q.xy=mat2(cb,sb,-sb,cb)*q.xy; m.xy=mat2(cb,sb,-sb,cb)*m.xy;
 float ca=cos(yon), sa=sin(yon); vec2 g=mat2(ca,sa,-sa,ca)*q.xz; m.xz=mat2(ca,sa,-sa,ca)*m.xz;
 float H=q.y+h; vec2 e=vec2(g.x, -(g.y*${SIN.toFixed(5)}-H*${COS.toFixed(5)}));
 float der=g.y*${COS.toFixed(5)}+H*${SIN.toFixed(5)};
 vu=u; vn=normalize(m); vh=H; vp=vec3(g.x,H,g.y); gl_Position=vec4(hucre.xy+e*olc*hucre.zw, -der*0.4, 1.); }`;
  const FS = `#version 300 es
precision highp float; in vec2 vu; in vec3 vn; in float vh; in vec3 vp; uniform sampler2D doku; uniform float t, sol; out vec4 c;
void main(){ vec3 n=normalize(vn), r=pow(texture(doku,vu).rgb,vec3(0.80)); r=clamp(mix(vec3(dot(r,vec3(0.3,0.59,0.11))),r,1.45),0.,1.); vec3 L=normalize(vec3(-0.45,0.8,0.42)), G=vec3(0.,${SIN.toFixed(5)},${COS.toFixed(5)});
 float i=0.90+0.42*max(dot(n,L),0.), s=pow(max(dot(n,normalize(L+G)),0.),38.)*0.30; r=r*i+s;
 float dal=0.012*sin(vp.x*19.+t*2.6)+0.010*sin(vp.z*23.-t*2.1), y=vh-dal, d=clamp(-y/0.42,0.,1.), su=step(y,0.);
 vec3 deniz=vec3(0.07,0.46,0.75); float kos=0.05*sin(vp.x*31.+t*3.)*sin(vp.z*27.-t*2.3);
 r=mix(r, mix(r*vec3(0.74,0.92,1.0), deniz, 0.12+0.66*d)+kos*(1.-d), su);
 r=mix(r, vec3(0.93,0.99,1.), 0.50*(1.-smoothstep(0.002,0.012,abs(y)))*step(0.2,n.y+0.7));
 float a=mix(1., 0.97-0.55*d, su)*sol; c=vec4(clamp(r,0.,1.)*a,a); }`;
  function glKur() {
    if (!tuval) { tuval = document.createElement("canvas"); tuval.width = 1024; tuval.height = 512; }
    gl = tuval.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
    if (!gl) return false;
    const g = (tip, m) => { const s = gl.createShader(tip); gl.shaderSource(s, m); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, g(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, g(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    for (const k of ["faz", "gen", "yan", "kanat", "don", "bas", "yat", "yon", "h", "olc", "hucre", "doku", "t", "sol"]) yer[k] = gl.getUniformLocation(prog, k);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    return true;
  }
  async function modelAl(kod) {
    const y = await fetch(`model/dc-${kod}.glb`); if (!y.ok) throw new Error(kod + " " + y.status);
    const b = await y.arrayBuffer(), dv = new DataView(b), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, jl))), bin = 28 + jl;
    const pr = j.meshes[0].primitives[0], al = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]; return new ({ 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType])(b.slice(bin + (v.byteOffset || 0) + (a.byteOffset || 0), bin + (v.byteOffset || 0) + (a.byteOffset || 0) + n * { 5126: 4, 5123: 2, 5125: 4 }[a.componentType])); };
    const im = j.images[0], v = j.bufferViews[im.bufferView], resim = await createImageBitmap(new Blob([new Uint8Array(b, bin + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType }));
    return { p: al(pr.attributes.POSITION), n: al(pr.attributes.NORMAL), u: al(pr.attributes.TEXCOORD_0), i: al(pr.indices), resim };
  }
  function yukle(m) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[m.p, 3], [m.n, 3], [m.u, 2]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindVertexArray(null);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m.resim); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (!m.dilim) { // gövdenin boyuna 10 dilimi: sıkı ekran kutusu için (kutuBul)
      const N = 10, d = Array.from({ length: N }, () => [9, -9, 9, -9, 9, -9]);
      for (let i = 0; i < m.p.length; i += 3) { const b = d[sikis(Math.floor((m.p[i] + 0.5) * N), 0, N - 1)]; for (let k = 0; k < 3; k++) { const v = m.p[i + k]; if (v < b[2 * k]) b[2 * k] = v; if (v > b[2 * k + 1]) b[2 * k + 1] = v; } }
      m.dilim = d.filter((b) => b[0] <= b[1]);
    }
    m.vao = vao; m.t = t; m.say = m.i.length; m.tip = m.i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  }
  let istendi = false;
  function iste() { // yalnız denizi olan bir ülke haritası açılınca bir kez iner
    if (istendi) return; istendi = true;
    for (const k of ["sicrama", "sicrama2", "halka", "fiskiye", "iz", "kabarcik", "kopuk", "tutam", "bas", "yay", "damla", "dalis"]) { const im = new Image(); im.onload = () => { S[k] = im; }; im.src = `gorsel/dc-${k}.webp`; }
    Promise.all(Object.keys(TUR).map((k) => modelAl(k).then((m) => { M[k] = m; }))).then(() => {
      if (!glKur()) throw new Error("webgl2 yok");
      Object.values(M).forEach(yukle);
      tuval.addEventListener("webglcontextlost", (e) => { e.preventDefault(); D.hazir = false; });
      tuval.addEventListener("webglcontextrestored", () => { try { olu = !glKur(); if (!olu) Object.values(M).forEach(yukle); D.hazir = !olu; } catch (_) { olu = true; } });
      D.hazir = true;
    }).catch((e) => { olu = true; if (window.console) console.warn("Deniz canlıları açılamadı:", e && e.message); }); // olmazsa eski zıplayan yunus resmi kalır
  }
  // ---------- deniz alanı: karaya uzaklık tablosu ----------
  let alan = null, alanKod = "";
  function alanKur() {
    const V = U.V, gw = Math.ceil(U.W / HUCRE), gh = Math.ceil(U.H / HUCRE), X = (l) => (l - V.LON0) * V.KX, Y = (e) => (V.LAT0 - e) * V.KY;
    const c = document.createElement("canvas"); c.width = gw; c.height = gh; const x = c.getContext("2d", { willReadFrequently: true });
    const oku = (ciz) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, gw, gh); x.setTransform(1 / HUCRE, 0, 0, 1 / HUCRE, 0, 0); x.fillStyle = "#000"; ciz(); const d = x.getImageData(0, 0, gw, gh).data, u = new Float32Array(gw * gh); for (let i = 0; i < u.length; i++) u[i] = d[i * 4 + 3] > 20 ? 0 : 1e6; return uzaklik(u, gw, gh); };
    const yol = (q, f) => { x.beginPath(); q.forEach((p, i) => { const a = f ? X(p[0]) : p.x, b = f ? Y(p[1]) : p.y; if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath(); x.fill(); };
    const kara = oku(() => U.kara.forEach((k) => yol(k)));
    const hepsi = oku(() => { U.kara.forEach((k) => yol(k)); (V.komsu || []).forEach((k) => yol(k, true)); for (const k of game.kopruler || []) if (Number.isFinite(k.x) && Number.isFinite(k.w)) x.fillRect(k.x - 20, k.y - 20, k.w + 40, k.h + 40); });
    alan = { gw, gh, kara, hepsi };
  }
  function uzaklik(u, w, h) { // iki geçişli yaklaşık uzaklık (px)
    const a = HUCRE, b = HUCRE * 1.4142;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let m = u[i]; if (x) m = Math.min(m, u[i - 1] + a); if (y) { m = Math.min(m, u[i - w] + a); if (x) m = Math.min(m, u[i - w - 1] + b); if (x + 1 < w) m = Math.min(m, u[i - w + 1] + b); } u[i] = m; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let m = u[i]; if (x + 1 < w) m = Math.min(m, u[i + 1] + a); if (y + 1 < h) { m = Math.min(m, u[i + w] + a); if (x) m = Math.min(m, u[i + w - 1] + b); if (x + 1 < w) m = Math.min(m, u[i + w + 1] + b); } u[i] = m; }
    return u;
  }
  const acik = (x, y) => { // karaya ve harita kenarına uzaklık
    const i = Math.floor(x / HUCRE), j = Math.floor(y / HUCRE); if (i < 0 || j < 0 || i >= alan.gw || j >= alan.gh) return -1;
    return Math.min(alan.hepsi[j * alan.gw + i], x + 40, y + 40, U.W - x + 40, U.H - y + 40);
  };

  // ---------- yerleşim ----------
  const hazar = (lon, lat) => lon > 46 && lon < 55 && lat > 36 && lat < 47.5; // yalnız Hazar foku
  const karadeniz = (lon, lat) => lon > 26.8 && lon < 42 && lat > 40.2 && lat < 47.5; // Karadeniz ve Marmara: balina yok
  const turUygun = (k, lon, lat) => !hazar(lon, lat) && !(k === "balina" && karadeniz(lon, lat));
  function turSec(lon, lat, yerAcik, r) {
    if (hazar(lon, lat)) return "fok";
    if (!karadeniz(lon, lat) && yerAcik > TUR.balina.acik + 25 && r < 0.42) return "balina";
    if (Math.abs(lat) > 30 && r > 0.72) return "fok"; // foklar ılıman ve soğuk denizlerde
    return r < 0.62 ? "yunus" : "kopekbaligi";
  }
  function yerlestir() {
    D.liste = []; damlalar = []; D.say = {}; alanKod = U.V.kod;
    if (!(U.V.yunus || []).length) return; // yalnız göl kıyısı olan ya da denizsiz ülke
    alanKur();
    const ada = [], t0 = alanKod.charCodeAt(0) * 7 + alanKod.charCodeAt(1), V = U.V;
    for (let j = 1; j < alan.gh - 1; j++) for (let i = 1; i < alan.gw - 1; i++) { const x = (i + 0.5) * HUCRE, y = (j + 0.5) * HUCRE, k = alan.kara[j * alan.gw + i], a = acik(x, y); if (a > 75 && k < 330) ada.push([x, y, a, kar(i + t0, j)]); }
    ada.sort((p, q) => q[3] - p[3]);
    const secilen = [], say = {};
    const V_ = (x, y) => [V.LON0 + x / V.KX, V.LAT0 - y / V.KY];
    const zor = []; // her denizde sığan türlerden en az birkaçı bulunsun
    for (const [k, n] of [["balina", 3], ["kopekbaligi", 3]]) { let m = 0; for (const q of ada) { if (m >= n) break; if (q[2] < TUR[k].acik || zor.some((z) => Math.hypot(z[0] - q[0], z[1] - q[1]) < 900)) continue; const o = turUygun(k, ...V_(q[0], q[1])); if (o) { zor.push([...q, k]); m++; } } }
    for (const [x, y, a, r, z_] of [...zor, ...ada]) {
      if (secilen.length >= EN_COK) break;
      if (secilen.some((s) => Math.hypot(s.x - x, s.y - y) < ARA)) continue;
      let k = z_ || turSec(...V_(x, y), a, kar(r * 991, 3)); if (a < TUR[k].acik && !hazar(...V_(x, y))) k = a > TUR.yunus.acik ? "yunus" : Math.abs(V.LAT0 - y / V.KY) > 30 ? "fok" : ""; if (!k || (a < TUR[k].acik)) continue;
      secilen.push({ x, y }); say[k] = (say[k] || 0) + 1;
      const n = k === "yunus" ? 2 + (kar(r, 5) > 0.55 ? 1 : 0) : 1; let bas = null;
      for (let q = 0; q < n; q++) {
        const f = kar(x + q * 13, y), c = { k, T: TUR[k], x: x - q * 34, y: y + (q % 2 ? 46 : -40) * (q ? 1 : 0), evx: x, evy: y, yon: f * TAU, don: 0, faz: f * 20, h: -0.12, bas: 0, yat: 0, hiz: TUR[k].hiz, boy: TUR[k].boy * (0.9 + 0.2 * f) * (q ? 0.92 : 1), f, saat: f * 9, evre: 0, lider: bas, sira: q, ef: [] };
        if (q && acik(c.x, c.y) < c.boy * 0.55) continue; // sürü arkadaşı karaya konmasın
        if (!q) bas = c; D.liste.push(c);
      }
    }
    D.say = say;
  }

  // ---------- davranış ----------
  const efekt = (c, ad, x, y, w, sure, gec) => { if (c.ef.length < 26) c.ef.push({ ad, x, y, w, sure, t: -(gec || 0), a: Math.random() * TAU }); }; // gec: gecikme (sn)
  const YERDE = { halka: 1, kopuk: 1, dalis: 1, yay: 1 }; // suyun yüzünde yatan efektler; ötekiler suyun üstünde
  const burun = (c, o) => [c.x + Math.cos(c.yon) * c.boy * o, c.y + Math.sin(c.yon) * c.boy * o * SIN];
  let damlalar = [];
  function sacil(x, y, n, guc, bo, z0) { // damlalar: yerden (x,y) havaya (z) fırlar, düşünce kaybolur
    for (let i = 0; i < n && damlalar.length < 70; i++) { const a = Math.random() * TAU, v = guc * (0.25 + 0.6 * Math.random()); damlalar.push({ x, y, z: z0 || 4, vx: Math.cos(a) * v * 0.6, vy: Math.sin(a) * v * 0.35, vz: guc * (0.8 + 0.8 * Math.random()), w: bo * (0.6 + 0.8 * Math.random()) }); }
  }
  // Sudan çıkış ya da suya giriş: sıçrama, art arda açılan halkalar, yerinde kalıp dağılan köpük, damlalar
  function carp(c, x, y, g, giris, az) {
    const b = c.boy * g; efekt(c, giris ? "sicrama2" : "sicrama", x, y, b * (giris ? 0.72 : 0.55), giris ? 0.8 : 0.6);
    efekt(c, "halka", x, y, b * 0.9, 1.3); efekt(c, "kopuk", x, y, b * (giris ? 0.95 : 0.6), giris ? 3.2 : 2.2);
    if (giris) { efekt(c, "halka", x, y, b * 1.35, 1.9, 0.22); if (!az) efekt(c, "halka", x, y, b * 1.75, 2.4, 0.5); }
    if (!az) sacil(x, y, giris ? 12 : 7, giris ? 150 : 115, 9);
  }
  function dal(c, x, y, g) { efekt(c, "dalis", x, y, c.boy * g, 2.1); efekt(c, "halka", x, y, c.boy * g * 1.5, 2.0, 0.15); efekt(c, "kabarcik", x, y, c.boy * g * 0.5, 1.5, 0.3); }

  // ---------- ses ----------
  const sesler = {}, sesAn = {}; D.calinan = {};
  function ses(c, ad, duzey, ara) {
    if (typeof audio === "undefined" || !audio.enabled || !audio.ctx || !game || !game.running || game.paused) return;
    const k = game.camera, dx = (c.x - k.x - game.W / 2) / game.W, dy = (c.y - k.y - game.H / 2) / game.H, yakin = sikis(1.35 - Math.hypot(dx, dy) * 1.5, 0, 1), an = performance.now();
    if (yakin < 0.05 || an - (sesAn[ad] || -1e9) < ara || an - (sesAn.hepsi || -1e9) < 140) return;
    const v = sesler[ad]; if (v === "yok" || v === "yukleniyor") return;
    sesAn[ad] = sesAn.hepsi = an;
    const cal = (buf) => {
      const s = audio.ctx.createBufferSource(), g = audio.ctx.createGain(); g.gain.value = duzey * yakin * (typeof audio._v === "function" ? audio._v("sfx") : 1);
      s.buffer = buf; s.playbackRate.value = 0.93 + Math.random() * 0.14; s.connect(g);
      if (audio.ctx.createStereoPanner) { const p = audio.ctx.createStereoPanner(); p.pan.value = sikis(dx * 1.2, -0.7, 0.7); g.connect(p); p.connect(audio.ctx.destination); } else g.connect(audio.ctx.destination);
      s.start(); D.calinan[ad] = (D.calinan[ad] || 0) + 1;
    };
    if (v) return cal(v);
    sesler[ad] = "yukleniyor";
    fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((ab) => audio.ctx.decodeAudioData(ab))
      .then((buf) => { sesler[ad] = buf; if (performance.now() - an < 500) cal(buf); }).catch(() => { sesler[ad] = "yok"; });
  }
  const ses2 = (c, ad, duzey, ara, gec) => setTimeout(() => ses(c, ad, duzey, ara), gec);
  function yuzdur(c, dt, az) {
    const T = c.T, v = c.hiz * (az ? 0.4 : 1); c.saat += dt;
    // Yön: önündeki açıklık azalınca daha açık yana, evinden uzaklaşınca eve, yoksa tatlı kıvrımlar
    let hedef = c.yon + Math.sin(c.saat * 0.37 + c.f * 9) * 0.55 + Math.sin(c.saat * 0.17 + c.f * 31) * 0.4, sert = 0.9;
    if (c.lider) { const L = c.lider, a = L.yon, yn = c.sira % 2 ? 1 : -1, gx = L.x - Math.cos(a) * 62 * c.sira - Math.sin(a) * 92 * yn, gy = L.y - Math.sin(a) * 62 * c.sira + Math.cos(a) * 92 * yn, u = Math.hypot(gx - c.x, gy - c.y); hedef = u > 26 ? Math.atan2(gy - c.y, gx - c.x) : L.yon; c.hiz = sikis(L.hiz * (0.8 + u / 130), T.hiz * 0.6, T.hiz * 1.7); sert = 1.8; }
    else if (Math.hypot(c.x - c.evx, c.y - c.evy) > 300) hedef = Math.atan2(c.evy - c.y, c.evx - c.x);
    const on = c.boy * 0.95, ol = (a) => acik(c.x + Math.cos(a) * on, c.y + Math.sin(a) * on);
    if (ol(c.yon) < T.acik) { let en = -1e9, ea = c.yon; for (let i = 0; i < 12; i++) { const a = c.yon + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, p = Math.min(ol(a), T.acik * 1.3) - Math.abs(fark(a - c.yon)) * 9; if (p > en) { en = p; ea = a; } } hedef = ea; sert = 2.6; }
    const d = sikis(fark(hedef - c.yon) * 1.4, -sert, sert) * (az ? 0.4 : 1) * (T.boy > 200 ? 0.45 : 1); c.don += (d - c.don) * Math.min(1, dt * 2.4); c.yon += c.don * dt;
    let hc = v; c.yat += (sikis(c.don * 0.35, -0.5, 0.5) - c.yat) * Math.min(1, dt * 3);
    let h = -0.12, b = 0; const s = c.saat;
    if (c.k === "yunus") { // hafif dalıp çıkma; aralıklarla sudan sıçrama
      h = -0.02 + 0.05 * Math.sin(s * 2.1 + c.f * 6); b = 0.16 * Math.cos(s * 2.1 + c.f * 6);
      const per = 7 + c.f * 5, u = (s % per) / 1.35;
      if (u < 0.08 && !c.evre) c.atla = acik(c.x + Math.cos(c.yon) * c.boy * 1.1, c.y + Math.sin(c.yon) * c.boy * 1.1) > c.boy * 0.62; // kıyıya doğru atlamasın
      if (!az && u < 1 && c.atla) {
        hc *= 1.75; h = -0.10 + Math.sin(u * Math.PI) * 0.62; b = Math.cos(u * Math.PI) * 0.95;
        if (!c.evre && u > 0.08) { c.evre = 1; carp(c, ...burun(c, 0.25), 1, false, az); ses(c, "dnzSicrama", 0.34, 500); if (c.f > 0.35 && !c.sira) ses2(c, "dnzYunus", 0.22, 6000, 260); }
        else if (c.evre === 1 && u > 0.84) { c.evre = 2; carp(c, ...burun(c, 0.38), 1, true, az); ses(c, "dnzDalis", 0.42, 450); }
      } else c.evre = 0;
    } else if (c.k === "kopekbaligi") { // sırt yüzgeci suyun üstünde; ara sıra derine iner
      h = -0.025 - 0.19 * Math.max(0, Math.sin(s * 0.33 + c.f * 6) - 0.45); b = -0.10 * Math.cos(s * 0.33 + c.f * 6) * (Math.sin(s * 0.33 + c.f * 6) > 0.45 ? 1 : 0);
      const derin = Math.sin(s * 0.33 + c.f * 6) > 0.55;
      if (derin && !c.evre) { c.evre = 1; dal(c, ...burun(c, 0.1), 0.6); ses(c, "dnzDalis", 0.20, 900); }
      else if (!derin && c.evre) { c.evre = 0; efekt(c, "halka", ...burun(c, 0.1), c.boy * 0.8, 1.5); efekt(c, "kopuk", ...burun(c, 0.1), c.boy * 0.5, 2.2); if (!az) sacil(...burun(c, 0.1), 5, 80, 7); ses(c, "dnzYuzme", 0.24, 1200); }
    } else if (c.k === "balina") { // yavaşça yüzeye çıkar, fıskiye atar, yeniden dalar
      const per = 15 + c.f * 5, u = (s % per) / per, y = Math.sin(u * TAU); h = -0.05 + 0.065 * y - 0.05 * (y < 0 ? -y : 0); b = 0.10 * Math.cos(u * TAU);
      if (u > 0.2 && u < 0.35) { if (!c.evre) { c.evre = 1; efekt(c, "fiskiye", 0, 0, c.boy * 0.42, 1.9); efekt(c, "halka", c.x, c.y, c.boy * 0.8, 2.2); efekt(c, "halka", c.x, c.y, c.boy * 1.15, 2.6, 0.5); if (!az) sacil(...burun(c, 0.27), 14, 170, 6, c.boy * 0.45); ses(c, "dnzFiskiye", 0.42, 1500); } }
      else if (u > 0.56 && u < 0.7) { if (!c.evre) { c.evre = 1; dal(c, c.x, c.y, 0.75); efekt(c, "kopuk", c.x, c.y, c.boy * 0.8, 3.4); ses(c, "dnzBuyukDalis", 0.42, 2500); } } else c.evre = 0;
    } else { // fok: yüzer, sonra durup başını sudan çıkarır ve çevresine bakar
      const per = 11 + c.f * 5, u = s % per, g = sikis(Math.min(u - 0.2, 4.6 - u) * 1.6, 0, 1), e = g * g * (3 - 2 * g);
      h = -0.02 * (1 - e) - 0.04 * e + 0.02 * Math.sin(s * 2.2); b = 0.10 * Math.sin(s * 1.7) * (1 - e) + 0.95 * e; hc *= 1 - 0.95 * e; c.don += e * Math.sin(s * 1.1) * 0.5 * dt;
      if (e > 0.5 && !c.evre) { c.evre = 1; efekt(c, "halka", c.x, c.y, c.boy * 0.8, 1.4); efekt(c, "kopuk", c.x, c.y, c.boy * 0.6, 2.4); if (!az) sacil(c.x, c.y, 5, 80, 7); ses(c, "dnzYuzme", 0.22, 1200); if (c.f > 0.3) ses2(c, "dnzFok", 0.26, 7000, 700); } else if (e < 0.1 && c.evre) { c.evre = 0; dal(c, c.x, c.y, 0.7); ses(c, "dnzDalis", 0.22, 900); }
    }
    c.h += (h - c.h) * Math.min(1, dt * 9); c.bas += (b - c.bas) * Math.min(1, dt * 9); c.suan = hc;
    const nx = c.x + Math.cos(c.yon) * hc * dt, ny = c.y + Math.sin(c.yon) * hc * dt;
    if (acik(nx, ny) > c.boy * 0.45 || acik(nx, ny) >= acik(c.x, c.y)) { c.x = nx; c.y = ny; } else c.yon += dt * 1.8;
    for (const o of D.liste) if (o !== c) { const r = (c.boy + o.boy) * (c.lider === o || o.lider === c ? 0.40 : 0.6), ax = c.x - o.x, ay = c.y - o.y, q = Math.hypot(ax, ay) || 1; if (q < r) { const it = Math.min(70, (r - q) * 1.5) * dt, x = c.x + ax / q * it, y = c.y + ay / q * it; if (acik(x, y) > c.boy * 0.5) { c.x = x; c.y = y; } if (!c.lider) c.yon += sikis(fark(Math.atan2(ay, ax) - c.yon), -1, 1) * dt * 0.8; } } // üst üste binmesinler
    c.faz -= dt * T.tempo * (0.45 + 0.55 * hc / T.hiz);
    // Yüzerken: kuyruğun ardında dağılan köpük, arada yana açılan dalga yayı
    const yuzeyde = c.h > -0.17 && c.h < 0.06; c.yol = (c.yol || 0) + (yuzeyde ? hc * dt : 0);
    if (!az && yuzeyde && c.yol > c.boy * 0.27) { c.yol = 0; c.ad = (c.ad || 0) + 1; const q = burun(c, -0.46); efekt(c, c.ad % 2 ? "kopuk" : "tutam", q[0], q[1], c.boy * (c.ad % 2 ? 0.30 : 0.13), 2.4); }
    if (yuzeyde && hc > T.hiz * 0.5 && s > (c.sonrakiSes || 0)) { c.sonrakiSes = s + 5 + c.f * 5; ses(c, "dnzYuzme", 0.15, 2600); }
    for (const e of c.ef) e.t += dt; c.ef = c.ef.filter((e) => e.t < e.sure);
  }

  // ---------- çizim ----------
  const gorunen = [];
  // Köşe gölgelendiricisindeki bükülmenin aynısı dilim köşelerine uygulanır: canlının o anki ekran kutusu (boy birimi, y aşağı)
  function kutuBul(c) {
    const T = c.T, don = sikis(c.don * 0.35, -0.4, 0.4), kf = T.kanat * Math.sin(c.faz * 0.5) * 2.4;
    const cy = Math.cos(c.yat), sy = Math.sin(c.yat), cb = Math.cos(c.bas), sb = Math.sin(c.bas), ca = Math.cos(c.yon), sa = Math.sin(c.yon);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const d of M[c.k].dilim) for (let i = 0; i < 8; i++) {
      const px = d[i & 1]; let y = d[2 + (i >> 1 & 1)], z = d[4 + (i >> 2 & 1)];
      const k = sikis((0.22 - px) / 0.72, 0, 1), o = T.gen * k * k * Math.sin(c.faz + px * 4.2);
      y += kf * Math.max(Math.abs(z) - 0.13, 0); if (T.yan > 0.5) z += o; else y += o;
      z += px < 0 ? -0.9 * don * (px * px - 0.04) : don * px * px * 0.35;
      const y2 = cy * y - sy * z, z2 = sy * y + cy * z, x3 = cb * px - sb * y2, H = sb * px + cb * y2 + c.h, ex = ca * x3 - sa * z2, ey = (sa * x3 + ca * z2) * SIN - H * COS;
      if (ex < x0) x0 = ex; if (ex > x1) x1 = ex; if (ey < y0) y0 = ey; if (ey > y1) y1 = ey;
    }
    return [x0 - 0.02, x1 + 0.02, y0 - 0.02, y1 + 0.02];
  }
  // Rafa dizme: w genişliğinde gereken yükseklik (sığmazsa 0); yük verilirse yerleri yazar
  function diz(l, w, yuk) {
    let x = 0, y = 0, sat = 0;
    for (const c of l) { if (c.pw > w) return 0; if (x + c.pw > w) { x = 0; y += sat; sat = 0; } if (yuk) { c.px = x; c.py = y; if (y + c.ph > yuk) c.p = 0; } x += c.pw; if (c.ph > sat) sat = c.ph; }
    const h = Math.ceil((y + sat) / 64) * 64; return yuk || h <= 2048 ? h : 0;
  }
  function modelleriCiz(ctx, t) {
    const mt = ctx.getTransform ? ctx.getTransform() : null, olcek = sikis(mt ? Math.hypot(mt.a, mt.b) || 1 : 1, 0.5, 4);
    // Eksenler düzse her canlı ekranın kendi piksellerine oturur: ölçeksiz basılır, ekran dışı hiç çizilmez
    D.duz = !!mt && Math.abs(mt.b) < 1e-6 && Math.abs(mt.c) < 1e-6 && Math.abs(mt.a - mt.d) < 1e-6 && mt.a === olcek;
    const ox = D.duz ? mt.e : 0, oy = D.duz ? mt.f : 0, sira = [];
    for (const c of gorunen) {
      const q = kutuBul(c), s = c.s = olcek * c.boy; c.dx = c.x * olcek + ox; c.dy = c.y * olcek + oy;
      let x0 = Math.floor(c.dx + q[0] * s) - 2, x1 = Math.ceil(c.dx + q[1] * s) + 2, y0 = Math.floor(c.dy + q[2] * s) - 2, y1 = Math.ceil(c.dy + q[3] * s) + 2;
      if (D.duz) { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(ctx.canvas.width, x1); y1 = Math.min(ctx.canvas.height, y1); }
      c.ex = x0; c.ey = y0; c.pw = x1 - x0; c.ph = y1 - y0; c.p = c.pw > 0 && c.ph > 0 && c.pw <= 2048 && c.ph <= 2048 ? 1 : 0; if (c.p) sira.push(c);
    }
    if (!sira.length) return;
    // Tuvalin oyuna kopyalanma süresi alanıyla artar (AKC2): en küçük tuval aranır; büyüme hemen, küçülme bir saniye sonra
    sira.sort((a, b) => b.ph - a.ph);
    let W = 0, H = 0; const sig = diz(sira, tuval.width);
    for (let w = 128; w <= 2048; w += 128) { const h = diz(sira, w); if (h && (!W || w * h < W * H)) { W = w; H = h; } }
    if (!W) { W = H = 2048; }
    if (!sig || sig > tuval.height || (W * H < tuval.width * tuval.height * 0.75 && ++D.bos > 60)) { tuval.width = W; tuval.height = H; D.bos = 0; } else if (W * H >= tuval.width * tuval.height * 0.75) D.bos = 0;
    diz(sira, tuval.width, tuval.height);
    const tw = tuval.width, th = tuval.height;
    gl.viewport(0, 0, tw, th); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(prog); gl.enable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(yer.doku, 0); gl.uniform1f(yer.t, t);
    for (const c of sira) {
      if (!c.p) continue; const m = M[c.k], T = c.T; gl.viewport(c.px, th - c.py - c.ph, c.pw, c.ph); gl.scissor(c.px, th - c.py - c.ph, c.pw, c.ph);
      gl.uniform4f(yer.hucre, 2 * (c.dx - c.ex) / c.pw - 1, 1 - 2 * (c.dy - c.ey) / c.ph, 2 * c.s / c.pw, 2 * c.s / c.ph); gl.uniform1f(yer.olc, 1);
      gl.uniform1f(yer.faz, c.faz); gl.uniform1f(yer.gen, T.gen); gl.uniform1f(yer.yan, T.yan); gl.uniform1f(yer.kanat, T.kanat); gl.uniform1f(yer.don, sikis(c.don * 0.35, -0.4, 0.4)); gl.uniform1f(yer.bas, c.bas); gl.uniform1f(yer.yat, c.yat); gl.uniform1f(yer.yon, c.yon); gl.uniform1f(yer.h, c.h); gl.uniform1f(yer.sol, 1);
      gl.bindTexture(gl.TEXTURE_2D, m.t); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.say, m.tip, 0);
    }
    gl.bindVertexArray(null);
  }
  const resim = (ctx, im, x, y, w, a, tabanda, aci) => { if (!im || a <= 0.01) return; const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); if (aci !== undefined) ctx.rotate(aci); ctx.drawImage(im, -w / 2, tabanda ? -h : -h / 2, w, h); ctx.restore(); };
  // Suyun yüzünde yatan resim: önce yöne döner, sonra bakış açısı kadar basılır
  const yatik = (ctx, im, x, y, w, a, aci) => { if (!im || a <= 0.01) return; const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, SIN); ctx.rotate(aci); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); };
  function yuzeyCiz(ctx, c, now) {
    const g = sikis((c.h + 0.17) * 14, 0, 1) * sikis((0.12 - c.h) * 12, 0, 1), nab = 1 + 0.05 * Math.sin(now * 5 + c.f * 9);
    if (g > 0 && c.suan > c.T.hiz * 0.25) { const [bx, by] = burun(c, 0.40), [ix, iy] = burun(c, -0.12);
      yatik(ctx, S.iz, ix, iy, c.boy * (c.k === "fok" ? 0.75 : 0.95) * nab, 0.58 * g, c.yon); yatik(ctx, S.bas, bx, by, c.boy * 0.21 * nab, 0.72 * g, c.yon); }
    if (g > 0) for (let i = 0; i < 2; i++) { const u = (now * 0.55 + c.f + i * 0.5) % 1; for (const yn of [1, -1]) { const a = c.yon + yn * 1.9, r = c.boy * (0.16 + 0.30 * u); yatik(ctx, S.yay, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * SIN, c.boy * 0.075 * (0.7 + 0.6 * u), 0.55 * g * Math.sin(u * Math.PI), a); } }
    for (const e of c.ef) { if (!YERDE[e.ad] || e.t < 0) continue; const u = e.t / e.sure;
      if (e.ad === "halka") resim(ctx, S.halka, e.x, e.y, e.w * (0.35 + 0.85 * u), (1 - u) * 0.8);
      else if (e.ad === "kopuk") resim(ctx, S.kopuk, e.x, e.y, e.w * (0.6 + 0.55 * Math.sqrt(u)), 0.62 * Math.min(1, u * 8) * (1 - u));
      else if (e.ad === "dalis") yatik(ctx, S.dalis, e.x, e.y, e.w * (1.05 - 0.45 * u), 0.8 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 2), e.a - e.t * 2.6); }
  }
  let son = 0;
  function ciz(ctx) {
    if (olu || !U.acik || !U.V || !game || ctx !== game.ctx && ctx.canvas !== (game.ctx && game.ctx.canvas)) return;
    if ((U.V.yunus || []).length) iste();
    if (!D.hazir || !U.resimHazir) return;
    if (alanKod !== U.V.kod || D.duzen !== game._yolculukDuzen) { D.duzen = game._yolculukDuzen; yerlestir(); }
    if (!D.liste.length) return;
    const now = performance.now() / 1000, dt = sikis(now - son, 0, 0.05), az = typeof yolculukAzHareket === "function" && yolculukAzHareket(), k = game.camera; son = now; gorunen.length = 0;
    for (const c of D.liste) {
      const u = Math.max(k.x - c.x, c.x - k.x - game.W, k.y - c.y, c.y - k.y - game.H);
      if (u > 700) continue; if (dt > 0) yuzdur(c, dt, az); // uzaktakiler bekler
      if (u < c.boy) gorunen.push(c);
    }
    D.sayac = gorunen.length; if (!gorunen.length) return;
    gorunen.sort((a, b) => a.y - b.y); modelleriCiz(ctx, now);
    for (const c of gorunen) yuzeyCiz(ctx, c, now); // önce suyun yüzündeki izler
    for (const c of gorunen) {
      if (c.p && D.duz) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(tuval, c.px, c.py, c.pw, c.ph, c.ex, c.ey, c.pw, c.ph); ctx.restore(); }
      else if (c.p) { const o = c.boy / c.s; ctx.drawImage(tuval, c.px, c.py, c.pw, c.ph, c.ex * o, c.ey * o, c.pw * o, c.ph * o); }
      for (const e of c.ef) {
        if (YERDE[e.ad] || e.t < 0 || e.t >= e.sure) continue; const u = e.t / e.sure, a = Math.min(1, u * 7) * Math.min(1, (1 - u) * 2.2);
        if (e.ad === "fiskiye") resim(ctx, S.fiskiye, c.x + Math.cos(c.yon) * c.boy * 0.27, c.y + Math.sin(c.yon) * c.boy * 0.27 * SIN - c.boy * (c.h + 0.17) * COS, e.w * (0.45 + 0.6 * Math.sqrt(u)), a * 0.92, true);
        else if (e.ad === "kabarcik") resim(ctx, S.kabarcik, e.x, e.y - u * 14, e.w * (0.7 + 0.4 * u), a * 0.8);
        else if (e.ad === "tutam") resim(ctx, S.tutam, e.x, e.y, e.w * (0.7 + 0.8 * u), a * 0.5 * (1 - u));
        else resim(ctx, S[e.ad], e.x, e.y + e.w * 0.16, e.w * (0.5 + 0.65 * Math.sqrt(u)), a, true);
      }
    }
    for (const q of damlalar) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 330 * dt; resim(ctx, S.damla, q.x, q.y - q.z * COS, q.w, sikis(q.z / 8, 0, 0.95), false, q.vz > 0 ? 0 : Math.PI * 0.06 * Math.sign(q.vx)); }
    if (dt > 0) damlalar = damlalar.filter((q) => q.z > 0);
  }
  const o_zemin = window.turZeminCiz;
  window.turZeminCiz = function (ctx) { const r = o_zemin(ctx); ciz(ctx); return r; };
  D._t = { yerlestir, acik, TUR, M, tuval: () => tuval, alan: () => alan };
})();
