/* OLY4 (30 Aralık 2026, kullanıcı: "Yalnız hayvanların çıktığı yerler mantıklı olsun."): canlıların geldiği yerler.
   Tanımda nere: tercih sırası. "orman" ağaçların arasından, "dag" kaya ve kumul ardından, "su" gölden, nehirden ya da denizden,
   "kenar" ekran dışından yürüyerek, "gok" ekran dışından uçarak. Hiçbiri yakında yoksa olay bekler; uzun sürerse canlı ekran dışından gelir. */
const ULO_DAG = new Set(["toros", "agri", "erciyes", "uludag", "dogu", "himalaya", "mesa", "karst", "kilimanjaro", "kumul", "tepe", "b-alp", "b-yamac", "b-kizil", "b-kum", "b-eski", "b-buz", "b-kuru"]);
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
  for (const w of game.walls) if (w.sus && x + yon * 34 > w.x && x + yon * 34 < w.x + w.w && y > w.y && y < w.y + w.h) return ULO.orman.has(w.sus) ? ["orman", 40] : ULO_DAG.has(w.sus) ? ["dag", 40] : null;
  return null;
}
