/* OLY3 (30 Aralık 2026, kullanıcı: "Ülkelere özgü olayların hepsini önerdiğin gibi uygula."): kalan yedi olay türü.
   yagmur, odul, suru, hava, yardim, buyu, bilmece. Ortak düzen ulke-olaylari.js'dedir (ULO, ulo, ulkeOlayiBaslat...).
   Canlılar ve eşyalar gerçek 3B model (olay-3b.js). Hiçbir tür altın kaybettirmez; ağa yalnız var olan dondurma olayı gider. */

// ---------- ortak yardımcılar ----------
// Oyuncudan min..max uzakta, görünen, yürünebilir ve oyuncuya yolu açık rastgele nokta; yoksa null
function uloNokta(enAz, enCok, pay, bolge) {
  const p = game.player;
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, d = enAz + Math.random() * (enCok - enAz), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (uloGorunur(x, y, pay) && y > game.camera.y + 115 && uloYurunur(x, y, bolge) && uloYolAcik(x, y, bolge)) return { x, y };
  }
  return null;
}
// (x, y) yakınında yürünebilir nokta (önce kendisi, sonra genişleyen halkalar); yoksa null
function uloYakinYer(x, y, bolge) {
  if (uloYurunur(x, y, bolge)) return { x, y };
  for (let d = 24; d <= 120; d += 24) for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d;
    if (uloYurunur(nx, ny, bolge)) return { x: nx, y: ny };
  }
  return null;
}
// 3B model + yer gölgesi. z: yerden yükseklik (px). aci: ekran yönü (rad). tur: hareket adı, t: evre (0..1 döner)
function uloModelCiz(ctx, kod, x, y, z, aci, tur, t, boy, alfa) {
  if (alfa !== undefined && alfa <= 0) return;
  ctx.globalAlpha = alfa === undefined ? 1 : Math.min(1, alfa);
  if (typeof zeminGolgesi === "function") zeminGolgesi(ctx, x, y, Math.max(0.35, boy / 84 * (1 - z / 260)));
  if (window.Olay3B) Olay3B.ciz(ctx, kod, x, y - z, aci, tur, t, boy);
  ctx.globalAlpha = 1;
}
// Yere düşen ödül. tur: "para" (deger altın), "kalp" (1 can), "kalkan" (4 sn dokunulmazlık). z yüksekliğinden süzülür.
function uloEsyaAt(o, tur, x, y, z, deger) {
  const q = uloYakinYer(x, y, o.bolge);
  if (!q) return false;
  (o.esyalar || (o.esyalar = [])).push({ kind: tur === "para" ? "para" : tur === "kalp" ? "kalp" : "guc", tur, value: deger || 1, x0: x, y0: y, x: q.x, y: q.y, z, z0: Math.max(1, z), t: 0 });
  return true;
}
function uloEsyaGuncelle(o, dt) {
  const p = game.player, l = o.esyalar;
  if (!l) return;
  for (let i = l.length - 1; i >= 0; i--) {
    const e = l[i];
    e.t += dt; e.z = Math.max(0, e.z0 * (1 - Math.pow(Math.min(1, e.t / 0.8), 2)));
    if (e.z <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < 42) {
      l.splice(i, 1);
      if (e.tur === "kalkan") uloKalkanVer(4);
      else if (e.tur === "kalp" && p.hp >= p.maxHp) collectPickup({ kind: "para", value: 5, x: e.x, y: e.y });
      else collectPickup({ kind: e.kind, value: e.value, x: e.x, y: e.y });
      o.toplanan = (o.toplanan || 0) + 1;
    } else if (e.t > 11) l.splice(i, 1);
  }
}
function uloEsyaCiz(o, ctx) {
  for (const e of o.esyalar || []) {
    const k = Math.min(1, e.t / 0.8), x = e.x0 + (e.x - e.x0) * k, y = e.y0 + (e.y - e.y0) * k - e.z;
    if (e.t > 9 && Math.floor(e.t * 8) % 2) continue; // son iki saniye yanıp söner
    if (typeof zeminGolgesi === "function") zeminGolgesi(ctx, x, y + e.z + 6, 0.35);
    drawPickup(ctx, { kind: e.kind, x, y, value: e.value });
  }
}
// Görünen (r verilirse (x,y)'ye r px'ten yakın) hayaletleri sn saniye durdurur; simge her birinin üstünde belirir. Dönüş: kaç hayalet
function uloHayaletDurdur(sn, simge, x, y, r) {
  const an = performance.now(), sinir = r || 0; let n = 0;
  if (online.mode === "client" && !sinir && typeof dondurYolla === "function") dondurYolla({ type: "freezeAll", by: online.uid }, sn * 1000);
  for (const g of game.ghosts || []) {
    if (!g || g.isBoss || g.cikis > 0 || !(g.hp > 0)) continue;
    if (sinir ? Math.hypot(g.x - x, g.y - y) > sinir : !uloGorunur(g.x, g.y, -60)) continue;
    if (online.mode === "client" && sinir && typeof g._idx === "number" && typeof dondurYolla === "function") dondurYolla({ type: "stun", gi: g._idx, by: online.uid }, sn * 1000);
    g.frozenUntil = Math.max(g.frozenUntil || 0, an + sn * 1000); n++;
    if (simge) showFloat(simge, g.x, g.y - 34);
  }
  return n;
}
// (x, y)'ye r'den yakın hayaletleri dışarı iter (yalnız tek kişilikte ve kurucuda; istemcide yerleri sunucudan gelir)
function uloHayaletIt(x, y, r, hiz, dt) {
  if (online.mode === "client") return;
  for (const g of game.ghosts || []) {
    if (!g || g.isBoss || g.sunucu || g.cikis > 0) continue;
    const dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy) || 1;
    if (d < r) { g.x = Math.max(30, Math.min(game.worldW - 30, g.x + dx / d * hiz * dt)); g.y = Math.max(30, Math.min(game.worldH - 30, g.y + dy / d * hiz * dt)); }
  }
}
// Kısa süreli hız (game.js yürüyüş hesabı uloHizCarpani'ni okur). Çevrimiçi odada hızı sunucu belirler: orada altın verilir.
function uloHizVer(carpan, sn) {
  if (online.mode) { if (carpan > 1) collectPickup({ kind: "para", value: 15, x: game.player.x, y: game.player.y }); return; }
  ulo.hiz = { carpan, bitis: performance.now() + sn * 1000 };
}
function uloHizCarpani() { return ulo.hiz && ulo.walls === game.walls && ulo.hiz.bitis > performance.now() ? ulo.hiz.carpan : 1; }
function uloKalkanVer(sn) {
  const p = game.player;
  p.invuln = Math.max(p.invuln || 0, sn); showFloat("🛡️", p.x, p.y - 44);
  if (typeof audio !== "undefined" && audio.unlock) audio.unlock();
}
function uloCanVer(n) {
  const p = game.player, once = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + n);
  if (p.hp > once) { showFloat("+" + (p.hp - once) + " ❤️", p.x, p.y - 36); if (typeof aeSifaEkle === "function") aeSifaEkle(p.x, p.y); if (audio.sifa) audio.sifa(); }
  else collectPickup({ kind: "para", value: 20, x: p.x, y: p.y });
}
// Canlıyı hedefe yürütür (engelde kayar). Dönüş: kalan uzaklık
function uloYuru(m, x, y, hiz, dt, bolge) {
  const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy);
  if (d > 4) uloAdim(m, dx / d * Math.min(hiz, d / Math.max(dt, 0.001)), dy / d * Math.min(hiz, d / Math.max(dt, 0.001)), dt, bolge);
  return d;
}

// ---------- ortak tür iskeleti: kur(tanim) olay nesnesi ya da null; adim(o, dt) true dönünce olay kapanır (canlılar solar, yerdeki altın 6 sn daha toplanır) ----------
const ULO_AZAMI = 16;
function uloTur(kur, adim, ciz) {
  return {
    baslat(tanim) {
      const bolge = uloBolge(game.player.x, game.player.y), o = kur(tanim, bolge);
      if (!o) return null;
      Object.assign(o, { asama: "sur", t: 0, zaman: 0, son: 0, bolge, tanim, esyalar: o.esyalar || [] });
      if (o.giris && o.giris.tur === "su") uloSuSesi(o.x, o.y);
      if (o.giris && o.m) o.m.aci = uloGirisYer(o.giris, o.x, o.y).aci;
      if (tanim.basla) showToast(t(tanim.basla));
      uloSes(tanim.ses, o.x === undefined ? game.player.x : o.x, o.y === undefined ? game.player.y : o.y, tanim.perde || 1);
      return o;
    },
    guncelle(o, dt) {
      o.t += dt; o.zaman += dt; uloEsyaGuncelle(o, dt);
      if (o.giris && o.giris.k < 1 && o.asama !== "bitis") { o.t = o.zaman = 0; o.giris.k = Math.min(1, o.giris.k + dt / o.giris.sure); return false; } // canlı geldiği yerden yürüyor
      if (o.asama === "bitis") { o.son += dt; if (o.kapat) o.kapat(o); return !o.kopru && o.son > 1 && (!o.esyalar.length || o.son > 6); }
      if (adim(o, dt, o.tanim, game.player) || o.zaman > ULO_AZAMI) { o.asama = "bitis"; o.son = 0; }
      return false;
    },
    iptal(o) { o.asama = "bitis"; o.son = 0; o.esyalar = []; },
    ciz(o, ctx, katman) { if (o.giris && o.giris.k < 1 && o.asama !== "bitis") { uloGirisCiz(o, ctx, katman, o.tanim); return; } ciz(o, ctx, katman, o.asama === "bitis" ? Math.max(0, 1 - o.son) : 1, o.tanim); if (katman === "on") uloEsyaCiz(o, ctx); ctx.globalAlpha = 1; },
  };
}
// Yerdeki canlı oyuncunun arkasında mı önünde mi çizilecek
// uloKatman: ulke-olay-cikis.js
function uloSacil(o, x, y, adet, deger, z) {
  for (let i = 0; i < adet; i++) { const a = (i + Math.random() * 0.6) * Math.PI * 2 / adet, d = 34 + Math.random() * 26; uloEsyaAt(o, "para", x + Math.cos(a) * d, y + Math.sin(a) * d, z || 40, deger); }
}
function uloBuyume(t) { const k = Math.min(1, t / 0.5); return k < 1 ? k * (1.35 - 0.35 * k) : 1; }
const uloUzak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- yağmur: ucus (geçerken düşürür), agac (sallanıp düşürür), yuksel (altından geçince verir), kalk (yerden havalanır, altında altın kalır) ----------
ULO.turler.yagmur = uloTur((T, bolge) => {
  const p = game.player, c = game.camera, l = [];
  if (T.yol === "ucus") {
    const yon = Math.random() < 0.5 ? 1 : -1, yol = game.W + 160;
    for (let i = 0; i < T.adet; i++) l.push({ x: (yon > 0 ? c.x - 80 : c.x + game.W + 80) - yon * i * 110, y: p.y + (i - (T.adet - 1) / 2) * 62, yon, aci: yon > 0 ? 0 : Math.PI, hiz: Math.max(T.hiz || 170, (yol + T.adet * 110) / 11), f: Math.random() });
    return { canlilar: l, kalan: T.sayi, sira: 0, ara: yol / T.sayi * 0.72, yol: 0 };
  }
  for (let i = 0; i < T.adet; i++) { const q = uloNokta(T.yol === "agac" ? 95 : 70, 250, 55, bolge); if (q && l.every((m) => uloUzak(m, q) > 70)) l.push({ ...q, z: 0, f: Math.random(), bas: T.yol === "yuksel" ? i * 0.35 : i * 0.12, aci: Math.PI / 2 }); }
  return l.length ? { canlilar: l, kalan: T.sayi, sira: 0, ara: 0 } : null;
}, (o, dt, T, p) => {
  const l = o.canlilar, c = game.camera;
  if (T.yol === "ucus") {
    let icte = 0;
    for (const m of l) { m.x += m.yon * m.hiz * dt; if (m.yon > 0 ? m.x < c.x + game.W + 90 : m.x > c.x - 90) icte++; }
    o.yol += l[0].hiz * dt;
    if (o.kalan > 0 && o.yol > o.ara) { const u = l.filter((m) => m.x > c.x + 50 && m.x < c.x + game.W - 50), m = u[o.sira++ % (u.length || 1)]; if (m && uloEsyaAt(o, T.dusen, m.x, m.y, T.yukseklik, T.deger)) { o.kalan--; o.yol = 0; } }
    return !icte;
  }
  if (T.yol === "agac") {
    if (o.t > 0.9 && o.kalan > 0 && (o.ara += dt) > 3.6 / T.sayi) { o.ara = 0; o.kalan--; const m = l[o.sira++ % l.length], a = Math.random() * Math.PI * 2, d = 42 + Math.random() * 45; uloEsyaAt(o, T.dusen, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.8, 70, T.deger); }
    return o.kalan <= 0 && (o.t > 7 && !o.esyalar.length || o.t > 13);
  }
  let kalan = 0;
  for (const m of l) {
    const s = o.t - m.bas;
    if (m.alindi) { m.alindi += dt; continue; }
    if (T.yol === "yuksel") {
      m.z = s > 0 ? Math.min(66, s * 28) + Math.sin(s * 2 + m.f * 6) * 5 : 0; kalan++;
      if (s > 0.4 && uloUzak(m, p) < 40) { m.alindi = 0.01; collectPickup({ kind: "para", value: T.deger, x: m.x, y: m.y - m.z }); }
    } else { // kalk: oyuncu yaklaşınca ya da süre gelince havalanır
      if (!m.kalkti && (s > 5 + m.f * 2 || s > 0.6 && uloUzak(m, p) < 95)) { m.kalkti = 0.01; const a = Math.atan2(m.y - p.y, m.x - p.x); m.aci = a; m.vx = Math.cos(a) * 170; m.vy = Math.sin(a) * 90 - 40; if (o.kalan > 0) { o.kalan--; uloEsyaAt(o, T.dusen, m.x, m.y, 1, T.deger); } }
      if (m.kalkti) { m.kalkti += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += 70 * dt; if (m.kalkti < 1.8) kalan++; } else kalan++;
    }
  }
  return !kalan && !o.esyalar.length || o.t > 14;
}, (o, ctx, katman, alfa, T) => {
  for (const m of o.canlilar) {
    if (T.yol === "ucus") { if (katman === "on") uloModelCiz(ctx, T.model, m.x, m.y, T.yukseklik + Math.sin(o.t * 2.4 + m.f * 6) * 8, m.aci, "kos", o.t * (T.tempo || 1.6) + m.f, T.boy, alfa); continue; }
    const s = o.t - m.bas; if (s <= 0 || katman !== (m.kalkti ? "on" : uloKatman(m))) continue;
    const a = alfa * (m.alindi ? 1 - m.alindi * 3 : m.kalkti ? 1.8 - m.kalkti : 1);
    const kon = T.yol === "kalk" && !m.kalkti && s < 0.9 ? 1 - s / 0.9 : 0; // kuş gökten süzülüp konar
    uloModelCiz(ctx, T.model, m.x - kon * 120, m.y, m.z + kon * 150, kon ? 0 : m.aci, m.kalkti || kon ? "kos" : T.yol === "agac" && s > 0.5 && o.kalan > 0 ? "ozel" : "dur", o.t * (m.kalkti ? 2.6 : 1.1) + m.f, T.boy * (T.yol === "kalk" ? 1 : uloBuyume(s)), a);
  }
});

// ---------- kaçan ödül ----------
ULO.turler.odul = uloTur((T, bolge) => { const q = uloCikis(T, 150, 300, 50, bolge); return q && { giris: q.giris, x: q.x, y: q.y, m: { x: q.x, y: q.y, aci: Math.PI / 2 }, can: T.can, boy: T.boy, kac: 0, dok: 0 }; },
  (o, dt, T, p) => {
    const m = o.m; o.dok -= dt;
    if (o.t < 0.6) return false;
    if (!o.can) return true;
    const faz = (o.t - 0.6) % 2.7; o.durdu = faz > 2.2 && o.dok <= 0; // arada durup soluklanır: yetişme fırsatı
    if (!o.durdu) uloKac(m, p.speed * 0.8 * (o.dok > 0 ? 1.8 : 1), dt, o.bolge); else uloDon(m, Math.atan2(p.y - m.y, p.x - m.x), dt);
    if (o.dok <= 0 && uloUzak(m, p) < 42) {
      o.can--; o.dok = 0.8; uloSacil(o, m.x, m.y, 3, Math.round(T.deger / T.can / 3), 30); uloSes(T.ses, m.x, m.y, 1.25); spawnHitParticles(m.x, m.y - 14);
      if (T.kucul) o.boy *= 0.78;
      if (!o.can) { showToast(t("🎉 Yakaladın!")); return true; }
    }
    return o.t > 12;
  }, (o, ctx, katman, alfa, T) => { if (katman === uloKatman(o.m)) uloModelCiz(ctx, T.model, o.m.x, o.m.y, T.z ? T.z + Math.sin(o.t * 4) * 6 : 0, o.m.aci, o.t < 0.6 || !o.can ? "ozel" : o.durdu ? "dur" : "kos", o.t * (o.durdu ? 1 : 2.4), o.boy * (o.giris ? 1 : uloBuyume(o.t)), alfa); });

// ---------- sürü geçişi: en uzun açık şeritten geçer; çarpan kısa süre yavaşlar, can gitmez ----------
ULO.turler.suru = uloTur((T, bolge) => {
  const p = game.player, c = game.camera, nere = T.nere || ["kenar"], tek = (ulo.serit = (ulo.serit || 0) + 1) % 2, X = p.x + [0, 0, -170, -170, 170, 170, -300, -300, 300, 300][ulo.serit % 10]; let iyi = null; // OLY6: her denemede yarım tarama (telefonda takılmasın), sırayla oyuncunun iki yanından da
  for (let i = tek; i < 13; i += 2) {
    const y = p.y + ((i >> 1) % 2 ? 1 : -1) * Math.ceil(i / 2) * 30, s = { y, sol: X, sag: X };
    if (y < c.y + 80 || y > c.y + game.H - 20 || !uloZemin(X, y, bolge)) continue;
    for (const [k, d] of [["sol", -16], ["sag", 16]]) for (let j = 0; j < 40 && uloEkranda(s[k], y, 60) && uloZemin(s[k] + d, y, 0); j++) s[k] += d;
    s.uz = s.sag - s.sol; if (s.uz < (T.enKisa || 260)) continue;
    const kayma = uloSeritKayma(y, s.sol, s.sag); if (!kayma) continue;
    for (const yon of [1, -1]) { // çıkış ucu canlıya uygun olmalı; öbür uç da bir yere varmalı
      const a = uloUcTuru(yon > 0 ? s.sol : s.sag, y, -yon), b = uloUcTuru(yon > 0 ? s.sag : s.sol, y, yon), bas = a ? nere.indexOf(a[0]) : -1;
      if (bas < 0 || !b || T.kuru && b[0] === "su") continue; // kuru: deve ve kamyon suya girmez
      const puan = s.uz - bas * 300 + Math.random() * 60;
      const disari = (x, n) => { for (let d = 0; d <= Math.abs(n); d += 14) for (const e of [-16, 0, 16]) if (uloSusVar(x + Math.sign(n) * d, y + kayma(x + Math.sign(n) * d) + e)) return true; return false; };
      if (disari(s.sol, -(yon > 0 ? a : b)[1]) || disari(s.sag, (yon > 0 ? b : a)[1])) continue; // giriş ve çıkış uzantısında süs varsa başka şerit
      if (!iyi || puan > iyi.puan) iyi = { y, sol: s.sol - (yon > 0 ? a : b)[1], sag: s.sag + (yon > 0 ? b : a)[1], uz: s.uz + a[1] + b[1], yon, puan, kayma, bas: a[0], son: b[0] };
    }
  }
  if (!iyi) return null;
  const yon = iyi.yon, bas = yon > 0 ? iyi.sol : iyi.sag, ara = (T.aralik || 74) / T.hiz;
  return { x: bas, y: iyi.y, uz: iyi.uz, uc: [iyi.bas, iyi.son], kayma: iyi.kayma, canlilar: Array.from({ length: T.adet }, (_, i) => ({ x: bas, x0: bas, y: iyi.y + (i % 2 ? 1 : -1) * (6 + Math.random() * 10), yon, aci: yon > 0 ? 0 : Math.PI, bas: 0.5 + i * ara, f: Math.random() })), kalan: T.sayi, sira: 0, ara: iyi.uz / T.hiz / T.sayi };
}, (o, dt, T, p) => {
  let bitmeyen = 0; o.sayac = (o.sayac || 0) + dt;
  for (const m of o.canlilar) {
    const s = o.t - m.bas; if (s < 0) { bitmeyen++; continue; }
    m.yol = Math.min(o.uz, s * T.hiz); m.x = m.x0 + m.yon * m.yol; if (m.y0 === undefined) m.y0 = m.y;
    const ky = o.kayma(m.x); m.y = m.y0 + ky; m.aci = Math.atan2(o.kayma(m.x + m.yon * 10) - ky, m.yon * 10); if (m.yol < o.uz) bitmeyen++;
    if (!m.carpti && m.yol < o.uz && Math.hypot(m.x - p.x, m.y - p.y) < 27) { m.carpti = true; uloHizVer(0.55, 0.8); showFloat("💫", p.x, p.y - 40); if (T.tukur) uloHayaletDurdur(1.5, "💦", m.x, m.y, 170); }
    if (T.tukur && !m.tukurdu && m.yol > o.uz * 0.3 && uloHayaletDurdur(1.8, "💦", m.x, m.y, 190)) m.tukurdu = true;
  }
  const u = o.canlilar.filter((m) => m.yol > 30 && m.yol < o.uz - 30);
  if (o.kalan > 0 && u.length && o.sayac > o.ara) { o.sayac = 0; o.kalan--; const m = u[o.sira++ % u.length]; uloEsyaAt(o, "para", m.x - m.yon * 26, m.y + 10, 26, T.deger); }
  return !bitmeyen;
}, (o, ctx, katman, alfa, T) => {
  for (const m of o.canlilar) if (m.yol !== undefined && m.yol < o.uz && katman === uloKatman(m)) {
    const bas = m.yol / 46, son = (o.uz - m.yol) / 46, uc = bas < son ? o.uc[0] : o.uc[1], k = Math.min(1, bas, son);
    const ciz = (y) => uloModelCiz(ctx, T.model, m.x, y, 0, m.aci, "kos", m.yol / (T.adim || 70) + m.f, T.boy, uc === "su" || uc === "kenar" ? alfa : alfa * k);
    if (uc === "su" && k < 1) uloSudanCiz(ctx, m.x, m.y, T.boy, k, ciz); else ciz(m.y);
    if (k < 0.9 && (uc === "orman" || uc === "dag")) uloOrtu(ctx, m.x, m.y, T.boy);
  }
});

// ---------- hava ----------
ULO.turler.hava = uloTur((T, bolge) => {
  const q = T.model ? uloNokta(120, 240, 60, bolge) : { x: game.player.x, y: game.player.y };
  if (!q) return null;
  const o = { x: q.x, y: q.y, yon: Math.random() < 0.5 ? 1 : -1, parca: Array.from({ length: T.hava === "kum" ? 30 : 14 }, () => ({ x: Math.random(), y: Math.random(), b: Math.random() })), esyalar: [], bolge, sayac: 0, n: 0, vx: 0, vy: 0, px: game.player.x, py: game.player.y };
  if (T.hava === "kum" || T.hava === "buz") for (let i = 0; i < 6; i++) { const k = uloNokta(70, 230, 40, bolge); if (k) uloEsyaAt(o, "para", k.x, k.y, 40, T.deger); }
  return o;
}, (o, dt, T, p) => {
  if (T.hava === "ruzgar" && o.t > 0.8) {
    const it = 55 * dt * o.yon;
    if (!online.mode) { if (uloYurunur(p.x + it, p.y, o.bolge)) p.x += it; for (const g of game.ghosts || []) if (g && !g.isBoss && !(g.cikis > 0)) g.x = Math.max(30, Math.min(game.worldW - 30, g.x + it)); }
    if (o.n < 5 && (o.sayac += dt) > 1.2) { o.sayac = 0; o.n++; uloEsyaAt(o, "para", o.x + o.yon * (50 + o.n * 22), o.y + (o.n % 2 ? 30 : -20), 60, T.deger); }
  } else if (T.hava === "kum" && !o.n && o.t > 0.8) { o.n = 1; uloHayaletDurdur(T.sure - 1.5, "❓"); }
  else if (T.hava === "gokkusagi" && !o.n && o.t > 0.5 && uloUzak(o, p) < 62) { o.n = 1; uloHizVer(1.35, 7); showFloat("🌈", p.x, p.y - 44); uloSacil(o, o.x, o.y, 4, T.deger); }
  else if (T.hava === "buz" && !online.mode) {
    const gx = p.x - o.px, gy = p.y - o.py, k = Math.min(1, dt / 0.55); // gerçek yürüyüş hızı gecikmeyle izlenir; fark kayma olur
    if (Math.hypot(gx, gy) < 60) { o.vx += (gx / (dt || 1) - o.vx) * k; o.vy += (gy / (dt || 1) - o.vy) * k; }
    const kx = o.vx * 0.55 * dt, ky = o.vy * 0.55 * dt;
    if (uloYurunur(p.x + kx, p.y + ky, o.bolge)) { p.x += kx; p.y += ky; }
    o.px = p.x; o.py = p.y;
  }
  return o.t > T.sure || T.hava === "gokkusagi" && o.n === 1 && !o.esyalar.length;
}, (o, ctx, katman, alfa, T) => {
  const c = game.camera, g = alfa * Math.min(1, o.t);
  if (T.model && katman === uloKatman(o)) uloModelCiz(ctx, T.model, o.x, o.y, 0, Math.PI / 2, "ozel", o.t * (T.tempo || 0.5), T.boy * uloBuyume(o.t), alfa);
  if (katman !== "on" || T.hava === "gokkusagi") return;
  if (T.hava === "kum") { ctx.fillStyle = "rgba(214,170,98," + (0.42 * g).toFixed(3) + ")"; ctx.fillRect(c.x, c.y, game.W, game.H); }
  ctx.fillStyle = T.hava === "kum" ? "rgba(150,104,48," + (0.7 * g).toFixed(3) + ")" : "rgba(255,255,255," + (0.55 * g).toFixed(3) + ")";
  if (uloAzHareket()) return;
  for (const q of o.parca) { // akan kum, rüzgâr çizgisi, kar tanesi
    const h = T.hava === "buz" ? 0.05 : 0.45 + q.b * 0.4, x = (((q.x + o.yon * o.t * h) % 1) + 1) % 1, y = T.hava === "buz" ? (q.y + o.t * (0.12 + q.b * 0.1)) % 1 : q.y + Math.sin(o.t * 3 + q.b * 9) * 0.01;
    if (T.hava === "ruzgar") ctx.fillRect(c.x + x * game.W, c.y + y * game.H, 26 + q.b * 40, 2); else ctx.fillRect(c.x + x * game.W, c.y + y * game.H, 2 + q.b * 3, 2 + q.b * 3);
  }
});

// ---------- yardımcı: korkut (yanında yürür), goster (gizli altına götürür), yuvarlan (hayaletleri devirir), kopru (gölün üstüne kütük köprü) ----------
function uloGecitliKopru() { // yakındaki bir göl için geçici köprü; yalnız tek kişilikte (çevrimiçinde suyu sunucu bilir)
  if (online.mode || typeof kopruDene !== "function" || typeof koprulerHazir !== "function") return null;
  const p = game.player; let iyi = null;
  for (const s of game.waters || []) {
    if (s.deniz || s.gecit || Math.max(s.w, s.h) > 420 || Math.hypot(s.x + s.w / 2 - p.x, s.y + s.h / 2 - p.y) > 340 + Math.max(s.w, s.h) / 2 || koprulerHazir().some((k) => k.su === s)) continue;
    for (const yatay of [s.w <= s.h, s.w > s.h]) {
      const k = kopruDene(s, yatay); if (!k) continue;
      const u = yatay ? [{ x: k.a, y: k.c }, { x: k.b, y: k.c }] : [{ x: k.c, y: k.a }, { x: k.c, y: k.b }];
      u.sort((a, b) => uloUzak(a, p) - uloUzak(b, p));
      const d = uloUzak(u[0], p); if (uloBolge(u[0].x, u[0].y) === uloBolge(p.x, p.y) && uloBolge(u[1].x, u[1].y) === uloBolge(p.x, p.y) && d < 330 && (!iyi || d < iyi.d)) iyi = { k, d, u };
      break;
    }
  }
  return iyi;
}
function uloKopruKaldir(o) { // üstünde oyuncu varken kalkmaz
  const k = o.kopru, p = game.player; if (!k) return;
  if (game.running && !p.dead && collidesWaters(p.x, p.y, 16)) return; // oyuncu suyun üstünde: karaya çıkmasını bekle
  const i = (game.kopruler || []).indexOf(k); if (i >= 0) game.kopruler.splice(i, 1); o.kopru = null; o.son = Math.min(o.son, 0.3);
}
ULO.turler.yardim = uloTur((T, bolge) => {
  let q = null, is = T.is, g = null, hazine = null;
  if (is === "kopru") { g = uloGecitliKopru(); if (g) q = uloYakinYer(g.u[0].x, g.u[0].y, bolge);
    if (!q && !online.mode && (ulo.golBekle = (ulo.golBekle || 0) + 1) < 12) return null; // önce oyuncunun bir göle yaklaşması beklenir
    if (!q) is = "goster"; }
  if (!q) q = uloCikis(T, 90, is === "goster" ? 200 : 240, 50, bolge);
  if (!q) return null;
  if (is === "goster") { for (let i = 0; i < 6 && !hazine; i++) { const h = uloNokta(180, 420, 40, bolge); if (h && uloUzak(h, q) > 130) hazine = h; } if (!hazine) return null; }
  ulo.golBekle = 0; const o = { giris: q.giris, x: q.x, y: q.y, m: { x: q.x, y: q.y, aci: Math.PI / 2 }, is, hazine, hareket: "ozel", ozel: 0, vurulan: [] };
  if (g) { // kunduz gölden çıkar
    const [a, b] = g.u, u = Math.hypot(b.x - a.x, b.y - a.y) || 1; o.giris = { ix: a.x + (b.x - a.x) / u * 62, iy: a.y + (b.y - a.y) / u * 62, tur: "su", k: 0, sure: 0.9 };
    o.kopru = Object.assign(g.k, { gecici: true }); o.uc = g.u; game.kopruler.push(o.kopru); o.kapat = uloKopruKaldir; }
  return o;
}, (o, dt, T, p) => {
  const m = o.m, d = uloUzak(m, p); o.hareket = "dur";
  if (o.t < 0.6) { o.hareket = "ozel"; return false; }
  if (o.is === "korkut") {
    if (o.ozel > 0) { o.ozel -= dt; o.hareket = "ozel"; uloHayaletIt(m.x, m.y, 210, 220, dt); }
    else {
      if (d > 74) { uloYuru(m, p.x, p.y, p.speed * 1.05, dt, o.bolge); o.hareket = "kos"; }
      if ((o.say = (o.say === undefined ? 2 : o.say) + dt) > 2.6) { o.say = 0; o.ozel = 1; uloHayaletDurdur(T.don || 1.4, "💨", m.x, m.y, 210); uloSes(T.ses, m.x, m.y, 1); }
    }
    return o.t > T.sure;
  }
  if (o.is === "goster") {
    if (o.vardi) { o.hareket = "ozel"; if (!o.buldu && uloUzak(o.hazine, p) < 74) { o.buldu = 0.01; uloSacil(o, o.hazine.x, o.hazine.y, 5, T.deger || 12, 50); showToast(t("🎁 Gizli altını buldun!")); } return o.buldu ? (o.buldu += dt) > 1.6 : false; }
    if (d > 190) { uloDon(m, Math.atan2(p.y - m.y, p.x - m.x), dt); return false; }
    o.hareket = "kos"; const u = uloYuru(m, o.hazine.x, o.hazine.y, p.speed * 0.85, dt, o.bolge);
    if (o.enYakin === undefined || u < o.enYakin - 8) { o.enYakin = u; o.takil = 0; } else o.takil += dt;
    if (u < 8 || o.takil > 1.4) { o.vardi = true; o.hazine = { x: m.x, y: m.y }; } // engel yüzünden yaklaşamıyorsa hazine burasıdır
    return false;
  }
  if (o.is === "kopru") { // iki uç arasında gider gelir, karşı kıyıya altın bırakır
    if (!o.kondu) { o.kondu = true; const k = o.uc[1]; uloSacil(o, k.x, k.y, 5, T.deger || 12, 40); }
    o.hareket = "ozel"; return o.t > 13;
  }
  // yuvarlan
  let h = null, en = 440;
  if (o.vurulan.length < 5 && o.t < 9) for (const g of game.ghosts || []) if (g && g.hp > 0 && !g.isBoss && !(g.cikis > 0) && !o.vurulan.includes(g) && uloUzak(g, m) < en) { en = uloUzak(g, m); h = g; }
  o.hareket = "kos";
  if (h) { if (en < 44) { uloHayaletDurdur(2.5, "💫", m.x, m.y, 80); o.vurulan.push(h); } else { const x = m.x, y = m.y; uloYuru(m, h.x, h.y, 300, dt, o.bolge); if (Math.hypot(m.x - x, m.y - y) < 0.3) o.vurulan.push(h); } return false; }
  if (!o.geldi && d > 60 && o.t < 11) { uloYuru(m, p.x, p.y, 300, dt, o.bolge); return false; }
  if (!o.geldi) { o.geldi = 0.01; uloSacil(o, m.x, m.y, 4, T.deger || 10, 40); }
  o.hareket = "ozel"; return (o.geldi += dt) > 1.6;
}, (o, ctx, katman, alfa, T) => {
  if (o.kopru && katman === "arka" && window.Olay3B) { // kütükler sırayla dizilir
    const k = o.kopru, L = k.b - k.a, n = Math.max(1, Math.ceil(L / (k.yatay ? 42 : 19))), a = L / n; // yandan ve önden görünen kütük eni farklıdır
    for (let i = 0; i < n; i++) { const s = Math.min(1, Math.max(0, o.zaman * n / 1.6 - i)); if (!s) continue; const x = k.yatay ? k.a + a * (i + 0.5) : k.c, y = k.yatay ? k.c : k.a + a * (i + 0.5); Olay3B.ciz(ctx, "kutukkopru", x, y + (k.yatay ? 26 : 10) - (1 - s) * 40, k.yatay ? 0 : Math.PI / 2, "dur", 0, 78); }
  }
  if (katman === uloKatman(o.m)) uloModelCiz(ctx, T.model, o.m.x, o.m.y, T.z ? T.z + Math.sin(o.t * 3) * 10 : 0, o.m.aci, o.hareket, o.t * (o.hareket === "kos" ? T.tempo || 2 : 1.1), T.boy * (o.giris ? 1 : uloBuyume(o.zaman)), alfa);
});

// ---------- büyülü an ----------
const ULO_SIMGE = { don: "⏰", uyku: "💤", dans: "🎵", yavas: "🌧️" };
ULO.turler.buyu = uloTur((T, bolge) => { const q = uloCikis(T, 100, 220, 60, bolge); return q && { giris: q.giris, x: q.x, y: q.y, say: 0 }; },
  (o, dt, T, p) => {
    const E = T.etki, d = uloUzak(o, p);
    if (o.t < 0.8) return false;
    if (E === "kalkan" || E === "can") { // yanına varılınca bir kez
      if (!o.verildi && d < (E === "can" ? 48 : 82)) { o.verildi = 0.01; if (E === "can") uloCanVer(2); else uloKalkanVer(6); }
      return o.verildi ? (o.verildi += dt) > (E === "can" ? 0.3 : 1.6) : o.t > 13;
    }
    if (!o.verildi) { o.verildi = 1; if (ULO_SIMGE[E]) uloHayaletDurdur(T.sure, ULO_SIMGE[E]); if (E === "hiz") { uloHizVer(1.35, T.sure); showFloat("⚡", p.x, p.y - 44); } uloSacil(o, o.x, o.y, 4, T.deger, 50); }
    if (E === "koku") uloHayaletIt(o.x, o.y, 200, 210, dt);
    if (E === "dans" && (o.say += dt) > 0.8) { o.say = 0; let n = 0; for (const g of game.ghosts || []) if (g && !g.isBoss && !(g.cikis > 0) && uloGorunur(g.x, g.y, 0) && n++ < 5) showFloat("🎶", g.x, g.y - 34); }
    return o.t > T.sure + 0.8;
  }, (o, ctx, katman, alfa, T) => {
    if (T.etki === "yavas" && katman === "on" && !uloAzHareket()) { ctx.fillStyle = "rgba(190,220,255," + (0.5 * alfa).toFixed(3) + ")"; const c = game.camera; for (let i = 0; i < 26; i++) ctx.fillRect(c.x + (i * 0.381 % 1) * game.W, c.y + ((i * 0.617 + o.t * 1.4) % 1) * game.H, 2, 13); }
    if (katman === uloKatman(o)) uloModelCiz(ctx, T.model, o.x, o.y, T.z ? T.z + Math.sin(o.t * 2.4) * 8 : 0, Math.PI / 2, o.t < 0.8 || T.etki === "can" ? "dur" : "ozel", o.t * (T.tempo || 1), T.boy * (o.giris ? 1 : uloBuyume(o.t)), alfa);
  });

// ---------- bilmece: üç kutudan birinde altın var; yanlış seçim bir şey götürmez ----------
ULO.turler.bilmece = uloTur((T, bolge) => {
  for (let i = 0; i < 12; i++) {
    const q = uloCikis(T, 120, 230, 70, bolge); if (!q) return null;
    const d = uloUzak(q, game.player) || 1, c = (game.player.x - q.x) / d, s = (game.player.y - q.y) / d; // kutular oyuncuya karşı yan yana: hiçbiri ötekinin yolunu kesmez
    const kutular = [-1, 0, 1].map((k) => ({ x: q.x + c * 42 - s * k * 66, y: q.y + s * 42 + c * k * 66 }));
    if (kutular.every((k) => uloYurunur(k.x, k.y, bolge) && uloUzak(k, game.player) > 62)) return { giris: q.giris, x: q.x, y: q.y, kutular, dogru: Math.floor(Math.random() * 3), secilen: -1 };
  }
  return null;
}, (o, dt, T, p) => {
  if (o.secilen >= 0) return (o.sonra += dt) > 1.5;
  if (o.t > 0.6) for (let i = 0; i < 3; i++) if (uloUzak(o.kutular[i], p) < 30) {
    const k = o.kutular[i]; o.secilen = i; o.sonra = 0;
    if (i === o.dogru) { uloSacil(o, k.x, k.y, 5, Math.round(T.deger / 5), 50); showToast(t("🎉 Doğru seçim!")); if (audio.gem) audio.gem(); } else showToast(t("💨 Boş çıktı! Bir dahaki sefere."));
    break;
  }
  return o.t > 13;
}, (o, ctx, katman, alfa, T) => {
  if (T.model !== T.kutu && katman === uloKatman(o)) uloModelCiz(ctx, T.model, o.x, o.y, 0, Math.PI / 2, o.secilen >= 0 || o.t < 0.8 ? "ozel" : "dur", o.t, T.boy * (o.giris ? 1 : uloBuyume(o.t)), alfa);
  o.kutular.forEach((k, i) => { if (katman === uloKatman(k)) uloModelCiz(ctx, T.kutu, k.x, k.y, T.kutuZ ? T.kutuZ + Math.sin(o.t * 2.6 + i) * 6 : 0, Math.PI / 2, o.secilen === i ? "ozel" : "dur", o.t * (o.secilen === i ? 1.2 : 0.8) + i * 0.33, T.kutuBoy * uloBuyume(o.t - i * 0.12), o.secilen >= 0 && o.secilen !== i ? alfa * Math.max(0, 1 - o.sonra) : alfa); });
});
