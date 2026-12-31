/* DENİZ CANLILARI (DNZ1, 27 Aralık 2026; Mahmut: "denizlerde yunuslar, köpek balıkları, balinalar, foklar gibi deniz hayvanlarında yüzdürelim …
   ChatGPT ile tasarlayıp Meshi AI ile 3 boyutlu hale getirip öyle ekleyelim"). Ülke haritalarının denizinde gerçek 3B modeller yüzer.
   Model: model/dc-<kod>.glb (ChatGPT paftası → Meshy → Blender ile sadeleştirme; burun +x, sırt +y, boy 1). Kuyruk, gövde ve yüzgeçler köşe
   gölgelendiricisinde bükülür; her canlı ekrandaki gerçek boyunda ayrı WebGL2 tuvaline çizilip oyuna basılır (kare tablosu yok, bulanıklaşmaz).
   Köpük, dalga ve ses (28 Aralık 2026; Mahmut: "yüzen atlayıp dalan canlılara köpük dalga efekti uygula ayrıca ses efekti de"): görseller
   ChatGPT, hareket kod; sesler ElevenLabs (ses_uret_dnz.py), oyunun ses ayarına, kameraya uzaklığa ve en az araya uyar.
   Oyun (29 Aralık 2026; Mahmut: "daha hareketli olsunlar oynaşsınlar"): sürüler kovalaşır, yan yana atlar, çember çizer, kuyruk üstünde dikilir;
   foklar sırtüstü döner ve bakışır; köpek balığı atağa kalkar; balina fırlar ve kuyruğunu suya vurur. Gemilerin ardında dalga izi (gemiIzi).
   Yalnız görüntü ve ses: çarpışma, ağ ve kayıt alanı yok. Su efektleri gorsel/dc-*.webp (ChatGPT). ?denizcanli=0 kapatır. */
(function () {
  "use strict";
  const U = window.UlkeHarita, D = window.DenizCanlilari = { hazir: false, liste: [], sayac: 0, bos: 0 };
  if (!U || !U.istek || !window.turZeminCiz || /[?&]denizcanli=0/.test(location.search)) return;

  // boy: ekranda oyun pikseli; hiz: px/sn; yan: kuyruk yana (balık) mı aşağı yukarı (memeli) mı; gen: kuyruk genliği; tempo: kuyruk vuruşu; acik: karadan en az uzaklık
  const TUR = {
    yunus: { boy: 145, hiz: 62, yan: 0, gen: 0.075, tempo: 7.5, kanat: 0.10, acik: 125, kopuk: { en: 0.38, akis: 0.10, dalga: 0.10, sol: 0.42 } },
    kopekbaligi: { boy: 172, hiz: 46, yan: 1, gen: 0.085, tempo: 4.6, kanat: 0.03, acik: 145, kopuk: { en: 0.36, akis: 0.13, dalga: 0.07, sol: 0.34 } },
    balina: { boy: 330, hiz: 26, yan: 0, gen: 0.06, tempo: 1.9, kanat: 0.16, acik: 255, kopuk: { en: 0.34, akis: 0.05, dalga: 0.02, sol: 0.16 } },
    fok: { boy: 108, hiz: 40, yan: 1, gen: 0.07, tempo: 6, kanat: 0.20, acik: 100, kopuk: { en: 0.40, akis: 0.06, dalga: 0.04, sol: 0.55 } },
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
  // Türe özel yüzme köpüğü (DNZ3): canlının geçtiği yol boyunca bükülen şerit. Doku ChatGPT (gorsel/dc-kopuk-<tür>.webp), akış ve dağılma kod.
  // Su yüzeyi düzleminde, derinlik sınamasıyla basılır: gövdenin su üstünde kalan yeri köpüğü örter, su altındaki yeri örtmez.
  const NK = 13, KVS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; uniform vec4 nk[${NK}]; uniform vec4 hucre; uniform float en; out vec3 vk;
void main(){ int i=int(p.x), a=max(i-1,0), b=min(i+1,${NK - 1}); vec2 q=nk[i].xy, t=normalize(nk[a].xy-nk[b].xy+vec2(1e-5,0.)), g=q+vec2(-t.y,t.x)*p.y*en;
 vk=vec3((nk[i].w*0.42+0.63)/0.96, 0.5+0.5*p.y, nk[i].z); gl_Position=vec4(hucre.xy+vec2(g.x,-g.y*${SIN.toFixed(5)})*hucre.zw, -g.y*${COS.toFixed(5)}*0.4, 1.); }`;
  const KFS = `#version 300 es
precision highp float; in vec3 vk; uniform sampler2D doku; uniform float t, akis, dalga, faz, guc; out vec4 c;
vec4 al(vec2 u){ return texture(doku,clamp(u,0.002,0.998)); }
void main(){ float ark=clamp((0.44-vk.x)/0.44,0.,1.), yn=vk.y-0.5; vec2 u=vk.xy; u.y+=dalga*ark*sin(faz+vk.x*11.)*0.5;
 float f1=fract(t*0.55), f2=fract(t*0.55+0.5), w=abs(2.*f1-1.); vec2 y=vec2(akis*(0.3+0.7*ark),-yn*akis*0.9*ark);
 vec4 r=mix(al(u+y*(f1-0.5)), al(u+y*(f2-0.5)+vec2(0.,0.012)), w);
 float n=0.5+0.25*sin(vk.x*41.+t*1.7+sin(vk.y*23.+t))+0.25*sin(vk.y*37.-t*1.3+vk.x*19.), es=0.02+0.42*ark*n+0.5*(1.-vk.z)*n;
 float a=r.a*smoothstep(es,es+0.22,r.a)*vk.z*guc*smoothstep(0.,0.06,vk.x)*smoothstep(0.,0.05,vk.y)*smoothstep(0.,0.05,1.-vk.y);
 vec3 k=r.a>0.001?r.rgb/r.a:vec3(1.); c=vec4(clamp(k,0.,1.)*a,a); }`;
  let kprog = null, kyer = {}, kvao = null; const KD = {};
  function kopukKur() {
    const g = (tip, m) => { const s = gl.createShader(tip); gl.shaderSource(s, m); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    kprog = gl.createProgram(); gl.attachShader(kprog, g(gl.VERTEX_SHADER, KVS)); gl.attachShader(kprog, g(gl.FRAGMENT_SHADER, KFS)); gl.linkProgram(kprog); if (!gl.getProgramParameter(kprog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(kprog));
    for (const k of ["nk", "hucre", "en", "doku", "t", "akis", "dalga", "faz", "guc"]) kyer[k] = gl.getUniformLocation(kprog, k);
    const v = []; for (let i = 0; i < NK; i++) v.push(i, -1, 0, i, 1, 0); kvao = gl.createVertexArray(); gl.bindVertexArray(kvao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    for (const k in KD) kopukYukle(k);
  }
  function kopukYukle(k) {
    const t = KD[k].t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, KD[k].im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  // Şeridin noktaları (boy birimi, yer düzlemi): önde gövdenin doğrusu, kuyruktan geride canlının gerçekten geçtiği yol
  const ONDE = [0.74, 0.5, 0.25, 0, -0.12], ADIM = 0.165;
  function kopukYolu(c, dt) { // gövde yüzeyde ve yatayken köpük var; dalınca, dikilince ve havadayken sönüp geride kalır
    const g = c.gec || (c.gec = []), ist = c.zip && c.zip.t > 0 ? 0 : sikis((c.h + 0.15) * 14, 0, 1) * sikis((0.09 - c.h) * 20, 0, 1) * sikis(2.2 - Math.abs(c.bas) * 3.4, 0, 1);
    c.kg = (c.kg || 0) + (ist - (c.kg || 0)) * Math.min(1, dt * (ist ? 2.5 : 7)); for (const q of g) q.a -= dt * c.T.kopuk.sol;
    const dx = g.length ? c.x - g[0].x : 0, dy = g.length ? (c.y - g[0].y) / SIN : 0; if (g.length && Math.hypot(dx, dy) < c.boy * 0.1) return;
    if (g.length > 1 && dx * (g[0].x - g[1].x) + dy * (g[0].y - g[1].y) / SIN < 0.35 * Math.hypot(dx, dy) * Math.hypot(g[0].x - g[1].x, (g[0].y - g[1].y) / SIN)) { g[0].x = c.x; g[0].y = c.y; g.splice(1, 1); return; } // geri süzülme ve keskin itilme izi kırıştırmasın
    g.unshift({ x: c.x, y: c.y, a: c.kg }); if (g.length > 16) g.length = 16;
  }
  function kopukSerit(c) {
    const n = c.nk || (c.nk = new Float32Array(NK * 4)), ca = Math.cos(c.yon), sa = Math.sin(c.yon); let i = 0;
    for (const d of ONDE) { n[i++] = ca * d; n[i++] = sa * d; n[i++] = c.kg; n[i++] = d; }
    let px = ca * -0.12, py = sa * -0.12, ux = -ca, uy = -sa, a = c.kg, j = 0, d = -0.12; const g = c.gec || []; while (g[j] && Math.hypot((g[j].x - c.x) / c.boy, (g[j].y - c.y) / SIN / c.boy) < 0.2) j++;
    while (i < NK * 4) { let kal = ADIM; d -= ADIM;
      while (kal > 1e-4) { const q = g[j]; if (!q) { px += ux * kal; py += uy * kal; a = 0; break; } const qx = (q.x - c.x) / c.boy, qy = (q.y - c.y) / SIN / c.boy, dx = qx - px, dy = qy - py, l = Math.hypot(dx, dy); if (l <= kal) { px = qx; py = qy; kal -= l; a = q.a; j++; if (l > 1e-4) { ux = dx / l; uy = dy / l; } } else { ux = dx / l; uy = dy / l; px += ux * kal; py += uy * kal; a += (q.a - a) * (kal / l); kal = 0; } }
      const w = yumus((-d - 0.3) / 0.75); // kuyruğa kadar gövdenin doğrusu, sonrası yumuşakça geçilen yol
      n[i++] = ca * d * (1 - w) + px * w; n[i++] = sa * d * (1 - w) + py * w; n[i++] = Math.max(0, c.kg * (1 - w) + a * w); n[i++] = d; }
    let yo = Math.atan2(-sa, -ca); const X = Array.from({ length: NK }, (_, k) => n[k * 4]), Y = Array.from({ length: NK }, (_, k) => n[k * 4 + 1]);
    for (let k = 5; k < NK; k++) { const b = k * 4; yo += sikis(fark(Math.atan2(Y[k] - n[b - 3], X[k] - n[b - 4]) - yo), -0.34, 0.34); n[b] = n[b - 4] + Math.cos(yo) * ADIM; n[b + 1] = n[b - 3] + Math.sin(yo) * ADIM; } // şerit en çok bu kadar bükülür: katlanmaz, köşe yapmaz
    const ek = -Math.min(0, c.h) * COS / SIN * 0.6; for (let k = 0; k < NK; k++) n[k * 4 + 1] += ek * (k < 7 ? 1 : (NK - k) / 7); // gövde suyun altına indikçe köpük onu izler
    return n;
  }
  const kopukGucu = (c) => (KD[c.k] ? 0.95 * sikis(((c.suan || 0) / c.T.hiz - 0.15) * 1.8, 0, 1) : 0);
  function glKur() {
    if (!tuval) { tuval = document.createElement("canvas"); tuval.width = 1024; tuval.height = 512; }
    gl = tuval.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
    if (!gl) return false;
    const g = (tip, m) => { const s = gl.createShader(tip); gl.shaderSource(s, m); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, g(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, g(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    for (const k of ["faz", "gen", "yan", "kanat", "don", "bas", "yat", "yon", "h", "olc", "hucre", "doku", "t", "sol"]) yer[k] = gl.getUniformLocation(prog, k);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); kopukKur();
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
    for (const k in TUR) if (TUR[k].kopuk) { const im = new Image(); im.onload = () => { KD[k] = { im }; try { if (gl && kprog) kopukYukle(k); } catch (_) { delete KD[k]; } }; im.src = `gorsel/dc-kopuk-${k}.webp`; }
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
    const i = sikis(Math.floor(x / HUCRE), 0, alan.gw - 1), j = sikis(Math.floor(y / HUCRE), 0, alan.gh - 1); // harita kenarı kara değil: gövde biraz dışarı taşabilir
    return Math.min(alan.hepsi[j * alan.gw + i], x + 150, y + 150, U.W - x + 150, U.H - y + 150);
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
  // Dolaşacak yeri var mı: kendi çevresinde dönebilir ve bir boy ötede en az üç yönde de dönebilir (dar koya, boğaza hayvan konmaz)
  const donus = (k, o) => KIYI + TUR[k].boy * o * 1.1 * 0.61, ferah = (k, x, y, o = 1) => { if (acik(x, y) < donus(k, o)) return false; let n = 0; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, u = TUR[k].boy * o; if (acik(x + Math.cos(a) * u, y + Math.sin(a) * u) >= donus(k, o) && x + Math.cos(a) * u > 0 && y + Math.sin(a) * u > 0 && x + Math.cos(a) * u < U.W && y + Math.sin(a) * u < U.H) n++; } return n >= 3; };
  const KUCUK = 0.62; // dar denizde balina yavru boyunda (yine en büyüğü)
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
    for (const [k, n] of [["balina", 3], ["kopekbaligi", 3]]) { let m = 0; for (const q of ada) { if (m >= n) break; const o_ = k === "balina" ? KUCUK : 1; if (q[2] < TUR[k].acik * o_ || !ferah(k, q[0], q[1], o_) || zor.some((z) => Math.hypot(z[0] - q[0], z[1] - q[1]) < 900)) continue; const o = turUygun(k, ...V_(q[0], q[1])); if (o) { zor.push([...q, k]); m++; } } }
    for (const [x, y, a, r, z_] of [...zor, ...ada]) {
      if (secilen.length >= EN_COK) break;
      if (secilen.some((s) => Math.hypot(s.x - x, s.y - y) < ARA)) continue;
      let k = z_ || turSec(...V_(x, y), a, kar(r * 991, 3)); const kb = k === "balina" && !ferah(k, x, y) ? KUCUK : 1; if ((a < TUR[k].acik * kb || !ferah(k, x, y, kb)) && !hazar(...V_(x, y))) k = a > TUR.yunus.acik ? "yunus" : Math.abs(V.LAT0 - y / V.KY) > 30 ? "fok" : ""; const o = k === "balina" ? kb : 1; if (!k || a < TUR[k].acik * o || !ferah(k, x, y, o)) continue;
      secilen.push({ x, y }); say[k] = (say[k] || 0) + 1;
      const n = k === "yunus" ? 2 + (kar(r, 5) > 0.55 ? 1 : 0) : k === "fok" ? 2 : 1, G = { u: [], mod: "gez", t: 0, sure: 1.2 + 3 * kar(r, 11), toh: r * 977, no: 0, son: "", kare: 0 }; let bas = null;
      for (let q = 0; q < n; q++) {
        const f = kar(x + q * 13, y), c = { k, T: TUR[k], x: x - q * 34, y: y + (q % 2 ? 46 : -40) * (q ? 1 : 0), evx: x, evy: y, yon: f * TAU, don: 0, faz: f * 20, h: -0.12, bas: 0, yat: 0, hiz: TUR[k].hiz, boy: TUR[k].boy * (0.9 + 0.2 * f) * (q ? 0.92 : 1) * o, f, saat: f * 9, evre: 0, lider: bas, sira: q, no: 0, G, kan: TUR[k].kanat, gen: TUR[k].gen, ef: [] };
        let en = -1e9; for (let i = 0; i < 12; i++) { const a = c.yon + i * TAU / 12, p = acikBoy(c, c.x, c.y, a) - i * 0.5; if (p > en) { en = p; c.yonEn = a; } } c.yon = c.yonEn;
        if (q && acikBoy(c, c.x, c.y, c.yon) < 0) continue; // sürü arkadaşı kıyıya konmasın
        if (!q) bas = c; c.no = G.u.length; G.u.push(c); D.liste.push(c);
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
  // Kıyı payı: gövdenin burnu, ortası ve kuyruğu kıyı köpüğünün (~45 px) dışında kalır; sonuç eksiyse gövde kıyıya taşıyor demektir
  const KIYI = 50, ihtiyac = (c) => KIYI + c.boy * 0.15;
  const acikBoy = (c, x, y, a) => { const ux = Math.cos(a) * c.boy * 0.46, uy = Math.sin(a) * c.boy * 0.46 * SIN; return Math.min(acik(x, y), acik(x + ux, y + uy), acik(x - ux, y - uy)) - ihtiyac(c); };
  const yonu = (dx, dy) => Math.atan2(dy / SIN, dx), yumus = (v) => { v = sikis(v, 0, 1); return v * v * (3 - 2 * v); };

  // Sudan sıçrama: gerçek atış eğrisi (tepe: boy oranı); burnu yörüngeyi izler. Yolu ve ineceği yer açık değilse olmaz.
  const zipHiz = (c) => c.T.hiz * (c.k === "balina" ? 2.5 : 1.95);
  function atla(c, burgu, tepe, sure, gec) {
    if (c.zip) return false; tepe = tepe || 0.6; sure = sure || 1.45; const yol = zipHiz(c) * sure;
    for (const o of [0.4, 0.75, 1.05]) { const x = c.x + Math.cos(c.yon) * yol * o, y = c.y + Math.sin(c.yon) * yol * o * SIN; if (gemiYerleri.some((g) => Math.hypot(g.x - x, g.y - y) < g.w * 0.55 + c.boy * 0.5) || acikBoy(c, x, y, c.yon) < 0 || (o > 1 && acik(x, y) < c.boy * 0.62)) return false; }
    c.zip = { t: -(gec || 0), sure, tepe, burgu: burgu || 0, e: 0 }; return true;
  }
  // Grup oyunları: gezinti araya girer, art arda aynı oyun gelmez
  const OYUN = { yunus: [["kovala", 6.5], ["birlikte", 5.2], ["halka", 6], ["kuyruk", 3.4]], fok: [["kovala", 6], ["halka", 5], ["sirtustu", 5], ["bak", 4.8]], kopekbaligi: [["atak", 1.9], ["donus", 5]], balina: [] };
  const zar = (G) => kar(G.toh + ++G.no * 1.7, G.no * 0.37);
  function mod(G, ad, sure) { G.mod = ad; G.t = 0; G.sure = sure; G.adim = 0; G.sobe = 0; G.fi = 0; G.kacan = Math.floor(zar(G) * G.u.length); const L = G.u[0]; G.yn = zar(G) > 0.5 ? 1 : -1;
    let x = 0, y = 0; for (const c of G.u) { x += c.x; y += c.y; } G.cx = x / G.u.length; G.cy = y / G.u.length;
    if (ad === "halka") { const a = G.u.length > 1 ? 0 : L.yon + G.yn * Math.PI / 2, r = G.u.length > 1 ? 0 : L.boy * 0.72; G.cx += Math.cos(a) * r; G.cy += Math.sin(a) * r * SIN; const c = G.u[0]; G.fi = yonu(c.x - G.cx, c.y - G.cy); } }
  function grupYurut(G, dt, az) {
    G.t += dt; if (az) { G.mod = "gez"; return; }
    if (G.t < G.sure) return; const L = G.u[0];
    if (G.mod !== "gez" || !OYUN[L.k].length) { if (G.mod === "halka") for (const c of G.u) if (c.k === "yunus") atla(c, 0, 0.6, 1.45, c.sira * 0.12); mod(G, "gez", 2.2 + zar(G) * 2.6); return; }
    const uz = Math.max(...G.u.map((c) => Math.hypot(c.x - L.x, c.y - L.y))), l = OYUN[L.k].filter(([ad]) => ad !== G.son && (G.u.length > 1 || (ad !== "kovala" && ad !== "halka")) && uz < 330 && (ad !== "halka" && ad !== "kuyruk" || acik(L.x, L.y) > L.boy * 1.25 + KIYI));
    if (!l.length) { G.son = ""; return mod(G, "gez", 2); }
    const [ad, sure] = l[Math.floor(zar(G) * l.length)]; G.son = ad; mod(G, ad, sure); if (ad !== "atak" && ad !== "donus") ses(L, L.k === "fok" ? "dnzFok" : "dnzYunus", 0.24, 3500);
  }
  // Çemberde yüzme: (cx,cy) çevresinde, sıradaki yerine doğru hızlanıp yavaşlayarak
  function cember(c, G, cx, cy, R, no, n) {
    const a = yonu(c.x - cx, c.y - cy), q = Math.hypot(c.x - cx, (c.y - cy) / SIN), yn = G.yn;
    return [a + yn * (Math.PI / 2 + sikis((q - R) / R * 1.6, -1.1, 1.3)), c.T.hiz * (1.65 + sikis(fark(G.fi + no * TAU / n - a) * yn, -0.7, 0.9) * 0.5)];
  }
  let gemiYerleri = []; const gemileriBul = () => { const t = U.gemiAn ? U.gemiAn() : 0; gemiYerleri = (U.gemiler || []).map((_, i) => U.gemiYer(i, t)); };
  function yuzdur(c, dt, az) {
    const T = c.T, G = c.G, s = (c.saat += dt), m = az ? "gez" : G.mod, L = G.u[0], n = G.u.length; let hedef = c.yon, hv = T.hiz, cev = 1.1, h = -0.12, b = null, rulo = 0, kan = 1;
    const eve = Math.hypot(c.x - c.evx, c.y - c.evy) > (m === "gez" ? 300 : 360) ? yonu(c.evx - c.x, c.evy - c.y) : null;
    // ---- nereye, ne hızla
    if (m === "kovala" && n > 1) {
      const K = G.u[G.kacan % n];
      if (c === K) { hedef = eve !== null ? eve : c.yon + Math.sin(G.t * 2.1 + c.f * 6) * 1.25; hv = T.hiz * 2; cev = 2.4; }
      else { const [kx, ky] = burun(K, -0.62), yn = c.sira % 2 ? 1 : -1, x = kx - Math.sin(K.yon) * 26 * yn, y = ky + Math.cos(K.yon) * 26 * yn * SIN, u = Math.hypot(x - c.x, y - c.y); hedef = yonu(x - c.x, y - c.y); hv = T.hiz * (1.75 + sikis(u / 190, 0, 0.9)); cev = 2.9;
        if (u < c.boy * 0.42 && G.t > G.sobe + 1.7) { G.sobe = G.t; G.kacan = G.u.indexOf(c); if (c.k === "yunus") atla(K, G.no % 2, 0.55); else carp(K, ...burun(K, -0.3), 0.7, false, az); ses(c, c.k === "fok" ? "dnzFok" : "dnzYunus", 0.24, 2500); } }
    } else if (m === "halka" && n > 1) { if (c === L) G.fi += G.yn * dt * T.hiz * 1.65 / (c.boy * 0.74); [hedef, hv] = cember(c, G, G.cx, G.cy, c.boy * 0.74, c.no, n); cev = 3.2; }
    else if (m === "kuyruk" && c !== L) { if (c.no === 1) G.fi += G.yn * dt * T.hiz * 1.5 / (c.boy * 0.95); [hedef, hv] = cember(c, G, L.x, L.y, c.boy * 0.95, c.no, Math.max(1, n - 1)); cev = 3; }
    else if (c !== L && (m === "gez" || m === "birlikte")) { // sürü: gezintide çaprazda, birlikte atlarken yan yana
      const yn = c.sira % 2 ? 1 : -1, g = m === "birlikte" ? 14 : 66 * c.sira, w = m === "birlikte" ? c.boy * 0.74 : 92, x = L.x - Math.cos(L.yon) * g - Math.sin(L.yon) * w * yn, y = L.y + (-Math.sin(L.yon) * g + Math.cos(L.yon) * w * yn) * SIN, u = Math.hypot(x - c.x, y - c.y), on = Math.cos(yonu(x - c.x, y - c.y) - L.yon);
      hedef = L.yon + fark(yonu(x - c.x, y - c.y) - L.yon) * yumus(u / 90) * (on > 0 ? 1 : 0.55); hv = (L.hc || T.hiz) * (1 + sikis(u * on / 120, -0.45, 0.8)); cev = 2;
    } else { // önder ya da tek: geniş, tatlı kıvrımlar
      const k = c.k === "kopekbaligi" ? 1.25 : 1; hedef = eve !== null ? eve : c.yon + (Math.sin(s * 0.37 * k + c.f * 9) * 0.6 + Math.sin(s * 0.17 + c.f * 31) * 0.45) * k; hv = T.hiz * (1 + 0.18 * Math.sin(s * 0.5 + c.f * 20)); if (eve !== null) cev = 1.5;
      if (m === "birlikte") hv = T.hiz * 1.6; if (m === "donus") { hedef = c.yon + G.yn * (G.t < G.sure / 2 ? 1.3 : -1.3); hv = T.hiz * 1.35; cev = 1.7; } if (m === "atak") { hv = T.hiz * 3; cev = 0.7; }
    }
    // ---- türe özgü numaralar
    if (c.k === "yunus") {
      h = -0.02 + 0.05 * Math.sin(s * 2.1 + c.f * 6); if (m === "kuyruk" && c === L) { // kuyruk üstünde dikilip döner
        const e = yumus(Math.min(G.t, G.sure - G.t) * 1.7); h = -0.02 + 0.21 * e + 0.018 * Math.sin(s * 14) * e; b = 1.22 * e + 0.07 * Math.sin(s * 11) * e; hv *= 1 - 0.97 * e; c.yon += e * G.yn * 1.5 * dt; hedef = c.yon; kan = 1 + 2.2 * e;
        if (e > 0.6 && s > (c.kop || 0)) { c.kop = s + 0.26; efekt(c, "kopuk", c.x, c.y, c.boy * 0.42, 1.3); sacil(c.x, c.y, 2, 85, 7); if (G.adim++ % 5 === 0) { efekt(c, "halka", c.x, c.y, c.boy * 0.9, 1.5); ses(c, "dnzYunus", 0.24, 2600); } } }
      if (!az && m === "birlikte" && ((G.t > 1.5 && !(c.bir & 1)) || (G.t > 3.6 && !(c.bir & 2)))) { c.bir |= G.t > 3.6 ? 3 : 1; atla(c, G.t > 3.6 && G.no % 2 ? 1 : 0, 0.62, 1.5, c.no * 0.13); } if (m !== "birlikte") c.bir = 0;
      if (!az && m === "gez" && s > (c.siradaki || (c.siradaki = s + 1.5 + c.f * 5))) { c.siradaki = s + 5 + kar(c.f * 97, s) * 5; atla(c, kar(s, c.f) > 0.7 ? 1 : 0); }
    } else if (c.k === "kopekbaligi") { // sırt yüzgeci suyun üstünde; ara sıra derine iner, atakta hızlanıp yarı beline kadar fırlar
      const q = Math.sin(s * 0.33 + c.f * 6), derin = m === "gez" && q > 0.55; h = m === "gez" ? -0.025 - 0.19 * Math.max(0, q - 0.45) : 0.0;
      if (derin && !c.evre) { c.evre = 1; dal(c, ...burun(c, 0.1), 0.6); ses(c, "dnzDalis", 0.20, 900); }
      else if (!derin && c.evre) { c.evre = 0; efekt(c, "halka", ...burun(c, 0.1), c.boy * 0.8, 1.5); efekt(c, "kopuk", ...burun(c, 0.1), c.boy * 0.5, 2.2); if (!az) sacil(...burun(c, 0.1), 5, 80, 7); ses(c, "dnzYuzme", 0.24, 1200); }
      if (m === "atak" && G.t > 1.0 && !G.adim) { G.adim = 1; atla(c, 0, 0.34, 1.15); }
    } else if (c.k === "balina") { // yüzeye çıkar, fıskiye atar; sonra sırayla: kuyruğunu kaldırıp dalar, gövdesiyle fırlar, kuyruğunu suya vurur
      const per = 15 + c.f * 5, u = (s % per) / per, tur = Math.floor(s / per + c.f * 3) % 3, y = Math.sin(u * TAU); h = -0.05 + 0.065 * y - 0.05 * (y < 0 ? -y : 0);
      if (u > 0.2 && u < 0.35) { if (!c.evre) { c.evre = 1; efekt(c, "fiskiye", 0, 0, c.boy * 0.42, 1.9); efekt(c, "halka", c.x, c.y, c.boy * 0.8, 2.2); efekt(c, "halka", c.x, c.y, c.boy * 1.15, 2.6, 0.5); if (!az) sacil(...burun(c, 0.27), 14, 170, 6, c.boy * 0.45); ses(c, "dnzFiskiye", 0.42, 1500); } }
      else if (u > 0.5 && u < 0.78) {
        const e = yumus(Math.min(u - 0.5, 0.78 - u) * per * 0.75);
        if (!c.evre) { c.evre = 1; c.oyun = tur; if (az || (tur === 1 && !atla(c, 0.22, 0.34, 2.5))) c.oyun = 0; if (!c.oyun) { dal(c, c.x, c.y, 0.75); efekt(c, "kopuk", c.x, c.y, c.boy * 0.8, 3.4); ses(c, "dnzBuyukDalis", 0.42, 2500); } }
        if (c.oyun === 0) { b = -0.42 * e; h = -0.07; } else if (c.oyun === 2) { const v = Math.sin(s * 3.1); h = -0.06; hv *= 1 - 0.7 * e; b = e * (-0.30 + 0.26 * v); if (v > 0.9 && !c.vur && e > 0.5) { c.vur = 1; const q = burun(c, -0.42); efekt(c, "sicrama", ...q, c.boy * 0.34, 0.7); efekt(c, "halka", ...q, c.boy * 0.7, 1.5); efekt(c, "kopuk", ...q, c.boy * 0.45, 2.2); sacil(...q, 9, 130, 8); ses(c, "dnzBuyukDalis", 0.30, 900); } else if (v < 0) c.vur = 0; }
      } else c.evre = 0;
    } else { // fok: başını çıkarıp eşine bakar, sırtüstü döner, kovalaşır
      h = -0.02 + 0.02 * Math.sin(s * 2.2); const o = n > 1 ? G.u[c === L ? 1 : 0] : null, yalniz = n < 2 && m === "gez" && (s % (11 + c.f * 5)) < 4.6;
      if (m === "bak" || yalniz) { const u = yalniz ? s % (11 + c.f * 5) : G.t, sr = yalniz ? 4.6 : G.sure, e = yumus(Math.min(u - c.no * 0.3, sr - u) * 1.5); h = -0.02 - 0.02 * e + 0.014 * Math.sin(s * 4) * e; b = 0.98 * e + 0.08 * Math.sin(s * 3.3 + c.no) * e; hv *= 1 - 0.95 * e; if (o) { hedef = yonu(o.x - c.x, o.y - c.y); cev = 1.8; } else hedef = c.yon + Math.sin(s * 1.1) * 0.5; kan = 1 + e;
        if (e > 0.5 && !c.evre) { c.evre = 1; efekt(c, "halka", c.x, c.y, c.boy * 0.8, 1.4); efekt(c, "kopuk", c.x, c.y, c.boy * 0.6, 2.4); if (!az) sacil(c.x, c.y, 5, 80, 7); ses(c, "dnzYuzme", 0.22, 1200); ses2(c, "dnzFok", 0.26, 1800, 500 + c.no * 1300); } else if (e < 0.1 && c.evre) { c.evre = 0; dal(c, c.x, c.y, 0.7); ses(c, "dnzDalis", 0.22, 900); }
      } else { c.evre = 0; if (m === "sirtustu") { const e = yumus(Math.min(G.t - c.no * 0.4, G.sure - G.t) * 1.3); rulo = Math.PI * e; h = 0.0 + 0.015 * Math.sin(s * 3); b = 0.05 * Math.sin(s * 2.4); hv *= 1 - 0.6 * e; kan = 1 + 2.4 * e; } }
    }
    // ---- sıçrama
    let z = c.zip, hava = false; if (z) { z.t += dt; const u = z.t / z.sure; if (u >= 1) { c.zip = z = null; } else if (u > 0) { hava = true; hedef = c.yon; hv = zipHiz(c); h = -0.10 + z.tepe * 4 * u * (1 - u); b = null; rulo = TAU * z.burgu * yumus((u - 0.12) / 0.76) * (c.no % 2 ? -1 : 1);
      if (z.e < 1 && c.h > -0.02) { z.e = 1; carp(c, ...burun(c, 0.25), c.k === "balina" ? 0.8 : 1, false, az); ses(c, c.k === "balina" ? "dnzBuyukDalis" : "dnzSicrama", 0.34, 420); if (c.k === "yunus" && !c.sira) ses2(c, "dnzYunus", 0.22, 5000, 240); }
      else if (z.e === 1 && u > 0.5 && c.h < 0.12) { z.e = 2; carp(c, ...burun(c, 0.36), c.k === "balina" ? 0.95 : 1, true, az); ses(c, c.k === "balina" ? "dnzBuyukDalis" : "dnzDalis", 0.42, 420); } } }
    // ---- kıyıdan kaçış: önü daralınca isteğe en yakın açık yön seçilir
    const ih = ihtiyac(c); if (!hava) {
      if (s > (c.bakAn || 0)) { c.bakAn = s + 0.1; const on = c.boy * 0.55 + (c.hc || T.hiz) * 0.9, ol = (a) => Math.min(acik(c.x + Math.cos(a) * on * 0.6, c.y + Math.sin(a) * on * 0.6 * SIN), acik(c.x + Math.cos(a) * on, c.y + Math.sin(a) * on * SIN)) - ih; c.kac = null;
        if (ol(c.yon) < 24 || ol(hedef) < 0) { let en = -1e9; for (let i = 0; i < 13; i++) { const a = c.yon + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.48, p = Math.min(ol(a), 60) - Math.abs(fark(a - hedef)) * 10 - Math.abs(fark(a - c.yon)) * 7; if (p > en) { en = p; c.kac = a; } } } }
      if (c.kac !== null) { hedef = c.kac; cev = Math.max(cev, 2.3); }
    }
    if (T.boy > 200) cev *= 0.5; if (az) { cev *= 0.5; hv *= 0.4; }
    const f = fark(hedef - c.yon); if (!hava) hv *= 1 - 0.35 * yumus(Math.abs(f) / 2.4); // keskin dönüşte yavaşlar
    c.hc = (c.hc === undefined ? T.hiz : c.hc); c.hc += (hv - c.hc) * Math.min(1, dt * (hava ? 5 : 1.9)); const hc = c.hc;
    c.don += (sikis(f * 1.7, -cev, cev) - c.don) * Math.min(1, dt * 4.2); c.yt = (c.yt || 0) + (sikis(c.don * 0.36, -0.6, 0.6) - (c.yt || 0)) * Math.min(1, dt * 3.5); c.rulo = rulo; c.yat = c.yt + rulo;
    const eski = c.h; c.h += (h - c.h) * Math.min(1, dt * (hava ? 22 : 7)); if (b === null && dt > 0) b = sikis(Math.atan2((c.h - eski) / dt * c.boy, Math.max(hc, 24)), -1.15, 1.15); // burun yörüngeyi izler
    c.bas += ((b || 0) - c.bas) * Math.min(1, dt * (hava ? 16 : 6)); c.suan = hc;
    c.kan += (T.kanat * kan - c.kan) * Math.min(1, dt * 5); c.gen = T.gen * (0.8 + 0.3 * sikis(hc / T.hiz, 0, 2.2)); c.faz -= dt * T.tempo * (0.35 + 0.65 * sikis(hc / T.hiz, 0, 2.1)) * (kan > 1.5 ? 1.5 : 1);
    // ---- ilerleme: gövde kıyı payına girmez, yaklaşınca suyun içine doğru yumuşakça itilir
    const pay = 12 + c.boy * 0.03, su = acikBoy(c, c.x, c.y, c.yon), kabul = (x, y, a) => { const q = acikBoy(c, x, y, a); return q >= 0 || q >= su; }, ya = c.yon + c.don * dt;
    if (kabul(c.x, c.y, ya) || acikBoy(c, c.x, c.y, ya) > -pay) c.yon = ya; else c.don *= 0.5;
    const nx = c.x + Math.cos(c.yon) * hc * dt, ny = c.y + Math.sin(c.yon) * hc * dt * SIN; if (kabul(nx, ny, c.yon)) { c.x = nx; c.y = ny; } else { c.hc *= 1 - Math.min(1, dt * 4); const gx = c.x - Math.cos(c.yon) * 14 * dt, gy = c.y - Math.sin(c.yon) * 14 * dt * SIN; if (kabul(gx, gy, c.yon) || acikBoy(c, gx, gy, c.yon) > -pay) { c.x = gx; c.y = gy; } } // önü kapalıysa geri süzülüp döner
    if (su < 22) { const gx = acik(c.x + 30, c.y) - acik(c.x - 30, c.y), gy = acik(c.x, c.y + 30) - acik(c.x, c.y - 30), q = Math.hypot(gx, gy); if (q > 1) { const it = sikis((22 - su) * 1.5, 0, T.boy > 200 ? 26 : 50) * dt; const x = c.x + gx / q * it, y = c.y + gy / q * it; if (kabul(x, y, c.yon) || acikBoy(c, x, y, c.yon) > -pay) { c.x = x; c.y = y; } } }
    for (const o of D.liste) if (o !== c && !hava && !o.zip) { const ayni = o.G === G, r = (c.boy + o.boy) * (ayni ? (m === "gez" || m === "bak" || m === "sirtustu" ? 0.38 : m === "birlikte" ? 0.36 : 0.29) : 0.6), ax = c.x - o.x, ay = c.y - o.y; if (Math.abs(ax) > r || Math.abs(ay) > r) continue; const q = Math.hypot(ax, ay) || 1; if (q < r) { const it = Math.min(46, (r - q) * 1.2) * dt, x = c.x + ax / q * it, y = c.y + ay / q * it; if (kabul(x, y, c.yon)) { c.x = x; c.y = y; } if (!ayni) c.don += sikis(fark(yonu(ax, ay) - c.yon), -1, 1) * dt * 1.2; } } // üst üste binmesinler
    for (const g of gemiYerleri) { const ax = c.x - g.x, ay = c.y - g.y - g.boyY * 0.3, r = g.w * 0.5 + c.boy * 0.42, q = Math.hypot(ax, ay) || 1; if (q > r + 60) continue; // gemiye yol verir
      c.don += sikis(fark(yonu(ax, ay) - c.yon), -1.4, 1.4) * dt * 2.2; if (q < r && !hava) { const it = Math.min(60, (r - q) * 2) * dt, x = c.x + ax / q * it, y = c.y + ay / q * it; if (kabul(x, y, c.yon)) { c.x = x; c.y = y; } } }
    // Yüzerken: kuyruğun ardında dağılan köpük, arada yana açılan dalga yayı
    const yuzeyde = c.h > -0.17 && c.h < 0.06; c.yol = (c.yol || 0) + (yuzeyde ? hc * dt : 0);
    if (T.kopuk) kopukYolu(c, dt);
    if (!az && !KD[c.k] && yuzeyde && c.yol > c.boy * 0.27) { c.yol = 0; c.ad = (c.ad || 0) + 1; const q = burun(c, -0.46); efekt(c, c.ad % 2 ? "kopuk" : "tutam", q[0], q[1], c.boy * (c.ad % 2 ? 0.30 : 0.13), hc > T.hiz * 1.5 ? 1.7 : 2.4); }
    if (yuzeyde && hc > T.hiz * 0.5 && s > (c.sonrakiSes || 0)) { c.sonrakiSes = s + 5 + c.f * 5; ses(c, "dnzYuzme", 0.15, 2600); }
    for (const e of c.ef) e.t += dt; c.ef = c.ef.filter((e) => e.t < e.sure);
  }

  // ---------- gemilerin ardındaki dalga (Mahmut, 29 Aralık 2026: "Yüzen gemiler de dalga bıraksın arkasında") ----------
  // Geminin yeri yalnız zamana bağlı: iz de geçmiş anlardaki yerinden bulunur, kayıt tutulmaz. Karanın altına çizilir.
  function gemiIzi(ctx) {
    const l = U.gemiler, t = U.gemiAn && U.gemiAn(), k = game.camera; if (!l || !l.length || !S.kopuk || !S.yay || !S.iz) return; D.gemi = 0;
    for (let i = 0; i < l.length; i++) {
      const g = U.gemiYer(i, t); if (!g || g.x < k.x - g.w * 2.2 || g.x > k.x + game.W + g.w * 2.2 || g.y < k.y - g.w * 1.4 || g.y > k.y + game.H + g.w * 1.4) continue; D.gemi++;
      const su = g.boyY * 0.43, omur = sikis(1.7 * g.w / g.hiz, 4, 11), ara = omur / 9, son = Math.floor(t / ara);
      for (let j = 9; j >= 0; j--) { // eskiden yeniye: ortada dağılan köpük, iki yanda açılan dalga yayları
        const tz = (son - j) * ara, u = (t - tz) / omur; if (u <= 0 || u >= 1) continue; const q = U.gemiYer(i, tz), x = q.x - q.dx * g.w * 0.40, y = q.y + su - q.dy * g.w * 0.2, a = Math.min(1, u * 7) * (1 - u), f = kar(son - j, i);
        resim(ctx, S.kopuk, x, y + (f - 0.5) * 5, g.w * (0.26 + 0.26 * Math.sqrt(u)), 0.62 * a);
        const ac = g.w * (0.05 + 0.27 * u), aci = Math.atan2(q.dy, q.dx); for (const y2 of [1, -1]) yatik(ctx, S.yay, x - q.dy * ac * y2, y + q.dx * ac * y2 * 0.62, g.w * 0.085 * (0.8 + 0.7 * u), 0.75 * a, aci + y2 * 1.05);
      }
      const nab = 1 + 0.05 * Math.sin(t * 4 + i), aci = Math.atan2(g.dy, g.dx); ctx.save(); ctx.translate(g.x + g.dx * g.w * 0.02, g.y + su); ctx.scale(1, 0.42); ctx.rotate(aci); ctx.globalAlpha = 0.8; const h = g.w * 1.12 * nab, r = S.iz.naturalHeight / S.iz.naturalWidth; ctx.drawImage(S.iz, -h * 0.58, -h * r / 2, h, h * r); ctx.restore(); // burundan açılan V
    }
  }

  // ---------- çizim ----------
  const gorunen = [];
  // Köşe gölgelendiricisindeki bükülmenin aynısı dilim köşelerine uygulanır: canlının o anki ekran kutusu (boy birimi, y aşağı)
  function kutuBul(c) {
    const T = c.T, don = sikis(c.don * 0.35, -0.4, 0.4), kf = c.kan * Math.sin(c.faz * 0.5) * 2.4;
    const cy = Math.cos(c.yat), sy = Math.sin(c.yat), cb = Math.cos(c.bas), sb = Math.sin(c.bas), ca = Math.cos(c.yon), sa = Math.sin(c.yon);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const d of M[c.k].dilim) for (let i = 0; i < 8; i++) {
      const px = d[i & 1]; let y = d[2 + (i >> 1 & 1)], z = d[4 + (i >> 2 & 1)];
      const k = sikis((0.22 - px) / 0.72, 0, 1), o = c.gen * k * k * Math.sin(c.faz + px * 4.2);
      y += kf * Math.max(Math.abs(z) - 0.13, 0); if (T.yan > 0.5) z += o; else y += o;
      z += px < 0 ? -0.9 * don * (px * px - 0.04) : don * px * px * 0.35;
      const y2 = cy * y - sy * z, z2 = sy * y + cy * z, x3 = cb * px - sb * y2, H = sb * px + cb * y2 + c.h, ex = ca * x3 - sa * z2, ey = (sa * x3 + ca * z2) * SIN - H * COS;
      if (ex < x0) x0 = ex; if (ex > x1) x1 = ex; if (ey < y0) y0 = ey; if (ey > y1) y1 = ey;
    }
    c.guc = kopukGucu(c);
    if (c.guc > 0.02) { const n = kopukSerit(c), e = T.kopuk.en; let son = 0; for (let i = 0; i < NK; i++) if (n[i * 4 + 2] > 0.02) son = i; if (son) for (let i = 0; i <= Math.min(NK - 1, son + 1); i++) { const x = n[i * 4], y = n[i * 4 + 1] * SIN; if (x - e < x0) x0 = x - e; if (x + e > x1) x1 = x + e; if (y - e * SIN < y0) y0 = y - e * SIN; if (y + e * SIN > y1) y1 = y + e * SIN; } else c.guc = 0; }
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
      gl.uniform1f(yer.faz, c.faz); gl.uniform1f(yer.gen, c.gen); gl.uniform1f(yer.yan, T.yan); gl.uniform1f(yer.kanat, c.kan); gl.uniform1f(yer.don, sikis(c.don * 0.35, -0.4, 0.4)); gl.uniform1f(yer.bas, c.bas); gl.uniform1f(yer.yat, c.yat); gl.uniform1f(yer.yon, c.yon); gl.uniform1f(yer.h, c.h); gl.uniform1f(yer.sol, 1);
      gl.bindTexture(gl.TEXTURE_2D, m.t); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.say, m.tip, 0);
      if (c.guc > 0.02 && KD[c.k] && KD[c.k].t) { const K = T.kopuk; gl.useProgram(kprog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.uniform4f(kyer.hucre, 2 * (c.dx - c.ex) / c.pw - 1, 1 - 2 * (c.dy - c.ey) / c.ph, 2 * c.s / c.pw, 2 * c.s / c.ph); gl.uniform4fv(kyer.nk, c.nk); gl.uniform1i(kyer.doku, 0); gl.uniform1f(kyer.t, t + c.f * 7); gl.uniform1f(kyer.en, K.en); gl.uniform1f(kyer.akis, K.akis * sikis(c.suan / T.hiz, 0.4, 1.8)); gl.uniform1f(kyer.dalga, K.dalga); gl.uniform1f(kyer.faz, c.faz * 0.5); gl.uniform1f(kyer.guc, c.guc);
        gl.bindTexture(gl.TEXTURE_2D, KD[c.k].t); gl.bindVertexArray(kvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, NK * 2); gl.depthMask(true); gl.disable(gl.BLEND); gl.useProgram(prog); }
    }
    gl.bindVertexArray(null);
  }
  const resim = (ctx, im, x, y, w, a, tabanda, aci) => { if (!im || a <= 0.01) return; const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); if (aci !== undefined) ctx.rotate(aci); ctx.drawImage(im, -w / 2, tabanda ? -h : -h / 2, w, h); ctx.restore(); };
  // Suyun yüzünde yatan resim: önce yöne döner, sonra bakış açısı kadar basılır
  const yatik = (ctx, im, x, y, w, a, aci) => { if (!im || a <= 0.01) return; const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, SIN); ctx.rotate(aci); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); };
  function yuzeyCiz(ctx, c, now) {
    const g = sikis((c.h + 0.17) * 14, 0, 1) * sikis((0.12 - c.h) * 12, 0, 1), nab = 1 + 0.05 * Math.sin(now * 5 + c.f * 9);
    if (!KD[c.k] && g > 0 && c.suan > c.T.hiz * 0.25) { const [bx, by] = burun(c, 0.40), [ix, iy] = burun(c, -0.12);
      yatik(ctx, S.iz, ix, iy, c.boy * (c.k === "fok" ? 0.75 : 0.95) * nab, 0.58 * g, c.yon); yatik(ctx, S.bas, bx, by, c.boy * 0.21 * nab, 0.72 * g, c.yon); }
    if (!KD[c.k] && g > 0) for (let i = 0; i < 2; i++) { const u = (now * 0.55 + c.f + i * 0.5) % 1; for (const yn of [1, -1]) { const a = c.yon + yn * 1.9, r = c.boy * (0.16 + 0.30 * u); yatik(ctx, S.yay, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * SIN, c.boy * 0.075 * (0.7 + 0.6 * u), 0.55 * g * Math.sin(u * Math.PI), a); } }
    for (const e of c.ef) { if (!YERDE[e.ad] || e.t < 0) continue; const u = e.t / e.sure;
      if (e.ad === "halka") resim(ctx, S.halka, e.x, e.y, e.w * (0.35 + 0.85 * u), (1 - u) * 0.8);
      else if (e.ad === "kopuk") resim(ctx, S.kopuk, e.x, e.y, e.w * (0.6 + 0.55 * Math.sqrt(u)), 0.62 * Math.min(1, u * 8) * (1 - u));
      else if (e.ad === "dalis") yatik(ctx, S.dalis, e.x, e.y, e.w * (1.05 - 0.45 * u), 0.8 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 2), e.a - e.t * 2.6); }
  }
  let son = 0;
  function ciz(ctx) {
    if (olu || !U.acik || !U.V || !game || ctx !== game.ctx && ctx.canvas !== (game.ctx && game.ctx.canvas)) return;
    if ((U.V.yunus || []).length || (U.gemiler || []).length) iste();
    if (U.resimHazir) gemiIzi(ctx);
    if (!D.hazir || !U.resimHazir) return;
    if (alanKod !== U.V.kod || D.duzen !== game._yolculukDuzen) { D.duzen = game._yolculukDuzen; yerlestir(); }
    if (!D.liste.length) return;
    const now = performance.now() / 1000, dt = sikis(now - son, 0, 0.05), az = typeof yolculukAzHareket === "function" && yolculukAzHareket(), k = game.camera; son = now; gorunen.length = 0; if (dt > 0) gemileriBul();
    for (const c of D.liste) {
      const u = Math.max(k.x - c.x, c.x - k.x - game.W, k.y - c.y, c.y - k.y - game.H);
      if (u > 700) continue; if (dt > 0) { if (c.G.kare !== now) { c.G.kare = now; grupYurut(c.G, dt, az); } yuzdur(c, dt, az); } // uzaktakiler bekler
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
  D._t = { KD, yerlestir, acik, acikBoy, mod, atla, adim: (dt) => { gemileriBul(); const g = new Set(); for (const c of D.liste) { if (!g.has(c.G)) { g.add(c.G); grupYurut(c.G, dt, false); } yuzdur(c, dt, false); } }, TUR, M, tuval: () => tuval, alan: () => alan };
})();
