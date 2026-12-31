/* OLY4 (30 Aralık 2026, kullanıcı: "Yalnız hayvanların çıktığı yerler mantıklı olsun."): canlıların geldiği yerler.
   Tanımda nere: tercih sırası. "orman" ağaçların arasından, "dag" kaya ve kumul ardından, "su" gölden, nehirden ya da denizden,
   "kenar" ekran dışından yürüyerek, "gok" ekran dışından uçarak. Hiçbiri yakında yoksa olay bekler; uzun sürerse canlı ekran dışından gelir. */
const ULO_DAG = new Set(["toros", "agri", "erciyes", "uludag", "dogu", "himalaya", "mesa", "karst", "kilimanjaro", "kumul", "tepe", "b-alp", "b-yamac", "b-kizil", "b-kum", "b-eski", "b-buz", "b-kuru"]);
for (const b of "sct") for (let i = 1; i <= 4; i++) for (let n = 1; n <= 12; n++) { ULO_DAG.add(`${b}${i}-${n}`); if (b === "t" ? n >= 8 : b === "s" && n >= 11) ULO.orman.add(`${b}${i}-${n}`); } // DGS3: sıradağ parçaları (ulke-haritasi.js evreAd); ağaçla kaplı basamaklar orman da sayılır (Tayland'ın maymunları)
// Gerçekten görünen su mu: çarpışmada ülke dışı ve dağ sırasının altı da "su" sayılır, onlar elenir (UlkeHarita.suMu)
function uloSuda(x, y) {
  if (typeof collidesWaters !== "function" || !collidesWaters(x, y, 1) || collidesWalls(x, y, 4) || uloKapida(x, y)) return false;
  const U = window.UlkeHarita; if (!U || !U.acik || !U.suMu || U.suMu(x, y)) return true;
  return game.waters.some((w) => !w.gecit && !w.deniz && engelCarpisir([w], x, y, 1)); // göl
}
// Bölge kapısının, köprünün ya da kulenin üstü mü: oradan hayvan çıkmaz
function uloKapida(x, y) {
  return (game.kopruler || []).some((k) => { if (k.gecici) return false; const u = k.yatay ? x : y, v = k.yatay ? y : x; return u > k.a - 90 && u < k.b + 90 && Math.abs(v - k.c) < 170; })
    || game.walls.some((w) => !w.sus && w.w < 600 && w.h < 600 && x > w.x - 24 && x < w.x + w.w + 24 && y > w.y - 16 && y < w.y + w.h + 40);
}
function uloEkranda(x, y, pay) { const c = game.camera; return x > c.x - pay && x < c.x + game.W + pay && y > c.y - pay && y < c.y + game.H + pay; }

// Tek kaynak: { x, y: basacağı kara noktası, giris: { ix, iy, tur, sure, k } } ya da null
function uloKaynak(tur, T, enAz, enCok, pay, bolge) {
  const hiz = (T.agir ? 0.75 : 1.25) * game.player.speed, yap = (q, ix, iy, enAzSure) => ({ x: q.x, y: q.y, giris: { ix, iy, tur, k: 0, sure: Math.min(2.6, Math.max(enAzSure, Math.hypot(q.x - ix, q.y - iy) / hiz)) } });
  if (tur === "orman" || tur === "dag") {
    const n = uloOrmandanCikis(bolge, 1, tur === "dag" ? ULO_DAG : ULO.orman, Math.min(enAz, ULO.ayar.ormanYakin), Math.max(enCok, ULO.ayar.ormanUzak), pay);
    return n ? yap(n[0], n[0].ix, n[0].iy, 0.42) : null;
  }
  for (let i = 0; i < (tur === "su" ? 24 : 8); i++) {
    const q = uloNokta(Math.min(enAz, 80), Math.max(enCok, 300), pay, bolge); if (!q) return null;
    if (tur === "su") { // kıyıda, suyun içi en az bir gövde boyu geniş
      const b = Math.random() * 8 | 0;
      for (let j = 0; j < 8; j++) {
        const a = (b + j) * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
        for (let u = 16; u <= 72; u += 8) if (uloSuda(q.x + c * u, q.y + s * u)) {
          const ix = q.x + c * (u + 26), iy = q.y + s * (u + 26);
          if (uloSuda(ix, iy) && uloSuda(ix + c * 12, iy + s * 12) && !collidesWalls(ix, iy, 6)) return yap(q, ix, iy, 0.8);
          break;
        }
      }
    } else { // ekran dışı: uçan için her yön, yürüyen için yalnız açık yol
      const c = game.camera, l = [];
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4, X = Math.cos(a), Y = Math.sin(a); let u = 0, acik = true;
        while (acik && uloEkranda(q.x + X * u, q.y + Y * u, 46)) { u += 16; if (tur === "kenar" && !uloYurunur(q.x + X * u, q.y + Y * u, 0)) acik = false; }
        if (acik && u <= 620) l.push([u, q.x + X * u, q.y + Y * u]);
      }
      if (l.length) { l.sort((a, b) => a[0] - b[0]); const s = l[Math.floor(Math.random() * Math.min(2, l.length))]; return yap(q, s[1], s[2], 0.5); }
    }
  }
  return null;
}
// Canlının geliş noktası; T.nere yoksa eskisi gibi düz nokta. Uygun yer bulunamadıkça null (olay sonra yeniden dener)
function uloCikis(T, enAz, enCok, pay, bolge) {
  if (!T.nere) return uloNokta(enAz, enCok, pay, bolge);
  for (const tur of T.nere) { const q = uloKaynak(tur, T, enAz, enCok, pay, bolge); if (q) { ulo.yerBekle = 0; return q; } }
  if ((ulo.yerBekle = (ulo.yerBekle || 0) + 1) > 20) { const q = uloKaynak("kenar", T, enAz, enCok, pay, bolge); if (q) { ulo.yerBekle = 0; return q; } }
  return null;
}
function uloGirisYer(g, x, y) { return { x: g.ix + (x - g.ix) * g.k, y: g.iy + (y - g.iy) * g.k, aci: Math.atan2(y - g.iy, x - g.ix) }; }
// Kaynağın içindeyken: ağaç ve kaya üstünü örter
function uloOrtu(ctx, x, y, boy) {
  const U = window.UlkeHarita, e = Math.max(50, boy * 0.65), h = Math.max(90, boy + 24);
  if (!U || !U.acik || !U.parcaUst) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x - e, y - h, e * 2, h + 20); ctx.clip(); U.parcaUst(ctx, x - e, y - h, e * 2, h + 20); ctx.restore();
}
// Sudan yükseliş: su çizgisinin altı görünmez, çevresinde su sıçrar. ciz(y) canlıyı çizer; k 0..1
function uloSudanCiz(ctx, x, y, boy, k, ciz) {
  ctx.save(); ctx.beginPath(); ctx.rect(x - boy, y - boy * 1.5, boy * 2, boy * 1.5 + 2); ctx.clip(); ciz(y + boy * 0.75 * (1 - Math.min(1, k * 1.7))); ctx.restore();
  const s = uloDosya("gorsel/dc-sicrama.webp"); if (!s) return;
  const b = boy * (0.9 + 0.5 * k), h = b * s.naturalHeight / s.naturalWidth;
  ctx.globalAlpha = Math.max(0, 0.9 * (1 - k)); ctx.drawImage(s, x - b / 2, y - h * 0.7, b, h); ctx.globalAlpha = 1;
}
function uloSuSesi(x, y) { uloSes("yer-su-adim-1", x, y, 0.8); }
// Ortak tür iskeletinin geliş çizimi
function uloGirisCiz(o, ctx, katman, T) {
  const g = o.giris, m = uloGirisYer(g, o.x, o.y), icte = (g.tur === "orman" || g.tur === "dag") && g.k < 0.62;
  if (katman !== (icte ? "arka" : uloKatman(m))) return;
  const z = (T.z || 0) + (g.tur === "gok" ? 70 * (1 - g.k) : 0) + (!T.agir && T.boy < 62 && g.tur === "orman" ? Math.sin(g.k * Math.PI) * 26 : 0);
  const ciz = (y) => uloModelCiz(ctx, T.model, m.x, y, z, m.aci, "kos", g.k * g.sure * (T.agir ? 1.5 : 2.3), T.boy, 1);
  if (g.tur === "su" && uloSuda(m.x, m.y)) uloSudanCiz(ctx, m.x, m.y, T.boy, g.k, ciz); else ciz(m.y);
  if (icte) uloOrtu(ctx, m.x, m.y, T.boy);
}
// Sürünün geçtiği şeridin ucu nasıl bir yer: [tür, şeridin o yere girmesi için uzatma]; anlamsızsa null
function uloUcTuru(x, y, yon) {
  if (!uloEkranda(x, y, 46)) return ["kenar", 0];
  for (let u = 16; u <= 56; u += 8) if (uloSuda(x + yon * u, y)) return uloSuda(x + yon * (u + 34), y) ? ["su", u + 26] : null;
  for (let u = 34; u <= 106; u += 18) { // OLY6: sıradağın çarpışma alanı resimden geniştir; dağın kendisi 100 birim öteye kadar aranır, arada yapı varsa şerit olmaz
    const X = x + yon * u; let sus = null;
    for (const w of game.walls) if (X > w.x && X < w.x + w.w && y > w.y && y < w.y + w.h) { if (!w.sus) return null; if (!sus || ULO.orman.has(w.sus)) sus = w.sus; }
    if (sus) return ULO.orman.has(sus) ? ["orman", u + 6] : ULO_DAG.has(sus) ? ["dag", u + 6] : null;
  }
  return null;
}

// ---------- süsler: haritada çarpışması olmayan kulübe, ağaç, sandık, taş, yuva... Canlı tabanlarına basmaz, çevrelerinden dolanır ----------
const ULO_YASSI = new Set(["yaprak", "orumcek"]); // yere serili ya da havada: üstünden geçilir
const uloSus = { im: "", liste: [], izgara: new Map() };
function uloSusler() { // liste: [sol, üst, sağ, alt] resim kutuları
  const s = uloSus, D = game._yolculukDonatilar || [], U = game._ulkeDonatilar || [], B = game._bsOgeler || [], Y = game.yuvalar || [], S = game.sandiklar || [], C = typeof calilarHazir === "function" ? calilarHazir() : [];
  const im = [D.length, U.length, B.length, Y.length, S.length, C.length, game.ev ? game.ev.x : 0].join();
  if (s.walls === game.walls && s.im === im) return s;
  s.walls = game.walls; s.im = im; s.liste = []; s.izgara = new Map();
  const ekle = (x, y, w, h) => {
    const k = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }; s.liste.push(k);
    for (let i = Math.floor((k.x0 - 30) / 128); i <= Math.floor((k.x1 + 30) / 128); i++) for (let j = Math.floor((k.y0 - 60) / 128); j <= Math.floor((k.y1 + 60) / 128); j++) { const a = i * 4096 + j, h2 = s.izgara.get(a); if (h2) h2.push(k); else s.izgara.set(a, [k]); }
  };
  for (const p of D) if (!ULO_YASSI.has(p.tur)) ekle(p.x, p.y, p.w, p.h);
  for (const p of U) if (p.b) ekle(p.x, p.y, p.b.gw, p.b.gh);
  for (const p of B) if (p.bs !== "bordur" && p.w < 400) ekle(p.x, p.y, p.w, p.h);
  for (const p of Y) ekle(p.x, p.y, (p.r || 32) * 2, (p.r || 32) * 2);
  for (const p of S) ekle(p.x, p.y, 46, 46);
  for (const p of C) ekle(p.x, p.y, CALI.r * 1.6, CALI.r * 1.6);
  if (game.ev) ekle(game.ev.x + game.ev.w / 2, game.ev.y + game.ev.h / 2, game.ev.w, game.ev.h);
  return s;
}
function uloTaban(k) { const w = k.x1 - k.x0, h = k.y1 - k.y0; return { x0: k.x0 + w * 0.12 - 9, x1: k.x1 - w * 0.12 + 9, y0: k.y1 - h * 0.42 - 4, y1: k.y1 + 5 }; }
function uloSusVar(x, y) {
  const l = uloSusler().izgara.get(Math.floor(x / 128) * 4096 + Math.floor(y / 128));
  if (l) for (const k of l) { const t = k.t || (k.t = uloTaban(k)); if (x > t.x0 && x < t.x1 && y > t.y0 && y < t.y1) return true; }
  return false;
}
// Canlının önünde (daha aşağıda) duran, onu örtmesi gereken süs, yapı ya da dağ var mı
function uloArkada(m) {
  const orter = (x0, y0, x1, y1) => y1 > m.y + 2 && x0 < m.x + 16 && x1 > m.x - 16 && y0 < m.y;
  const l = uloSusler().izgara.get(Math.floor(m.x / 128) * 4096 + Math.floor(m.y / 128));
  if (l) for (const k of l) if (orter(k.x0, k.y0, k.x1, k.y1)) return true;
  return false;
}
// Yapının/dağın çizilen kutusu (engeller.js'deki sıralamayla aynı; duvar resmi çarpışma kutusundan yüksektir)
function uloDuvarKutu(w) {
  const b = w.bicim, q = b && (b._objeYerlesim && b._objeYerlesim.kayit && b._objeYerlesim.kayit[0] || b._duvarYerlesim && b._duvarYerlesim.kutu);
  return q ? [w.x + q[0], w.y + q[1], w.x + q[0] + q[2], w.y + q[1] + q[3]] : [w.x, w.y, w.x + w.w, w.y + w.h];
}
// Canlı bir yapının arkasında mı: tabanı canlının altında, resmi canlıya değen duvar. Hem arkada hem önde yapı varsa ya da canlı
// göldeyse hayır (dip katmanı sudan ve öteki yapılardan önce çizilir, canlı büsbütün kaybolurdu).
function uloDipte(m) {
  let ortu = false;
  for (const w of game.walls) {
    if (w.x > m.x + 200 || w.x + w.w < m.x - 200 || w.y > m.y + 300 || w.y + w.h < m.y - 60) continue;
    const k = uloDuvarKutu(w); if (k[0] >= m.x + 18 || k[2] <= m.x - 18) continue;
    if (w.y + w.h > m.y + 2) { if (k[1] < m.y) ortu = true; } else if (k[3] > m.y - 50) return false;
  }
  return ortu && !(game.waters || []).some((s) => !s.gecit && !s.deniz && s.x < m.x + 24 && s.x + s.w > m.x - 24 && s.y < m.y + 8 && s.y + s.h > m.y - 50);
}
// Yerdeki canlının katmanı: "dip" yapılardan önce; oyuncunun arkası/önü, "-alt" ise süslerden önce çizilir (süs onu örter)
function uloKatman(m) { return uloDipte(m) ? "dip" : (m.y < game.player.y ? "arka" : "on") + (uloArkada(m) ? "-alt" : ""); }
// Sürü şeridi süslerin çevresinden kıvrılır: x'e göre y kayması; geçit yoksa null
function uloSeritKayma(y, sol, sag) {
  const G = [];
  for (const k of uloSusler().liste) { const t = uloTaban(k); if (t.x1 > sol && t.x0 < sag && t.y0 < y + 32 && t.y1 > y - 32) G.push({ x0: t.x0 - 14, x1: t.x1 + 14, ust: t.y0 - 32 - y, alt: t.y1 + 32 - y }); }
  G.sort((a, b) => a.x0 - b.x0); const B = [];
  for (const g of G) { const s = B[B.length - 1]; if (s && g.x0 < s.x1 + 90) { s.x1 = Math.max(s.x1, g.x1); s.ust = Math.min(s.ust, g.ust); s.alt = Math.max(s.alt, g.alt); } else B.push({ ...g }); }
  for (const b of B) b.d = -b.ust < b.alt ? b.ust : b.alt;
  const kayma = (x) => { let e = 0; for (const b of B) { const u = x < b.x0 ? b.x0 - x : x > b.x1 ? x - b.x1 : 0, a = u >= 80 ? 0 : b.d * (0.5 + 0.5 * Math.cos(u / 80 * Math.PI)); if (Math.abs(a) > Math.abs(e)) e = a; } return e; };
  const acik = () => { for (let x = sol; x <= sag; x += 12) { const k = y + kayma(x); if (!uloYurunur(x, k, 0) || uloSusVar(x, k - 16) || uloSusVar(x, k + 16)) return false; } return true; }; // sürü şeridin iki yanına da taşar
  if (acik()) return kayma;
  for (const b of B) { b.d = b.d === b.ust ? b.alt : b.ust; if (acik()) return kayma; }
  return null;
}
