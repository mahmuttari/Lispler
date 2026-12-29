/* ============================================================
   BMR1 (29 Aralık 2026): bumerang ve pervaneli silahlar. Kullanıcı: "Bumerang atışlarını güzelleştirelim Bumerang a benzeyen
   keskili pervaneli silahlar türet". Kayıtları game.js GUNS'ta (prv: davranış):
   - bumerang: geniş kavisle gider, avcının eline döner; giderken bir, dönerken bir kez vurur. Kavis yanı önü açık olana göre seçilir.
   - pervane : hayaletten hayalete seker (en çok 3), sonra ele döner.
   - testere : hedefin yerinde ~1 sn havada dönüp yakınındakilere aralıkla vurur, sonra ele döner.
   Hepsi düz uçar: engele gelince içinden geçmez, geri döner; dönüşte de engel varsa pırıltıyla biter (ENG1 ile uyumlu).
   Ağa yeni alan girmez: hasar mevcut "hit" yoluyla, öbür oyuncunun atışı aynı yolla yalnız görüntü (p.gorsel).
   Görsel ChatGPT (gorsel/CHATGPT-ISTEMI-BUMERANG.md → araclar/bmr_kes.py), ses ElevenLabs (araclar/ses_uret_bumerang.py).
   Sınama: test/bmr1.test.mjs
   ============================================================ */
"use strict";

const PRV = {
  vurusR: 8,           // bıçak payı: hayalet yarıçapına eklenir
  donusHiz: 560, donusIvme: 520, donusSure: 2.2, yakala: 24,
  sek: 3, sekR: 210,   // pervane: en çok vuruş, sekme uzaklığı
  don: 1.1, donAra: 0.22, donR: 30, donKay: 55, donEnCok: 3, // testere: havada dönme (sn), vuruş aralığı, alan, kayma hızı, avcı başına
};
const PRV_BOY = { bumerang: 42, pervane: 44, testere: 46 };       // ekrandaki çap (dünya birimi)
const PRV_DONUS = { bumerang: 17, pervane: 21, testere: 25 };     // rad/sn
const PRV_RENK = { bumerang: "#fdba74", pervane: "#bef264", testere: "#c4b5fd" };

function pervaneMi(k) { return k === "bumerang" || k === "pervane" || k === "testere"; }
if (typeof _gorselBaslat === "function") for (const k of ["silah-bumerang", "silah-pervane", "silah-testere", "bmr-boss", "bmr-iz", "bmr-parilti"]) _gorselBaslat(k, "");

function _prvAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function _prvSes(ad, x, y, carp) {
  if (typeof audio === "undefined" || typeof audio[ad] !== "function") return;
  audio[ad](carp);
}
function _prvSahip(p) {
  if (!p.gorsel) return game.player && !game.player.dead ? game.player : null;
  const rp = typeof online !== "undefined" && online.remotePlayers ? online.remotePlayers[p.prv.uid] : null;
  return rp && !rp.dead && !rp.magarada && typeof rp.x === "number" ? rp : null;
}
// (x0, y0) → (x1, y1) arası engelsiz mi (ENG1 varsa onun kuralı; yoksa aynı duvar yarıçapıyla örnekleme)
function _prvAcik(x0, y0, x1, y1) {
  if (typeof atisYoluAcik === "function") return atisYoluAcik(x0, y0, { x: x1, y: y1, r: 0 });
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14));
  for (let i = 1; i <= n; i++) if (collidesWalls(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, SBT.mermiDuvarYaricap)) return false;
  return true;
}
// Bumerang kavisi: ileri b·(1−cos2πu)/2, yana k·b·sin2πu (boss bumerangıyla aynı aile); hedef u ≈ 0,5'te
function _prvKavis(s, u, o) {
  const ileri = s.b * (1 - Math.cos(2 * Math.PI * u)) / 2, yan = s.kv * s.b * Math.sin(2 * Math.PI * u);
  o.x = s.x0 + s.ca * ileri - s.sa * yan; o.y = s.y0 + s.sa * ileri + s.ca * yan;
  return o;
}
const _prvP = { x: 0, y: 0 };
function _prvKavisAcik(s) { // yalnız gidiş yarısı şart; dönüşte engel çıkarsa doğrudan ele yönelir
  for (let i = 1; i <= 12; i++) { _prvKavis(s, i / 24, _prvP); if (collidesWalls(_prvP.x, _prvP.y, SBT.mermiDuvarYaricap)) return false; }
  return true;
}
let _prvYan = 1;
// Yeni atışı kurar: p düz mermi olarak eklenmiştir (konum, hız, hasar hazır); hedef: nişan alınan
function pervaneKur(p, hedef, uid) {
  const hiz = Math.hypot(p.vx, p.vy) || 1, tip = GUNS[p.gun].prv, uzak = Math.hypot(hedef.x - p.x, hedef.y - p.y);
  const s = p.prv = { tip, faz: "git", t: 0, hiz, uid: uid || "", ca: p.vx / hiz, sa: p.vy / hiz, x0: p.x, y0: p.y, tohum: Math.random() * 6.28 };
  p.homing = false; p.alan = 0; p.dalga = undefined;
  if (tip === "bumerang") {
    s.b = Math.max(110, uzak + 14); s.hedef = hedef;
    _prvYan = -_prvYan;
    s.kv = 0;
    for (const k of [0.34, 0.18]) for (const y of [_prvYan, -_prvYan]) if (!s.kv) { s.kv = k * y; if (!_prvKavisAcik(s)) s.kv = 0; }
    s.sure = Math.max(0.55, s.b * 2.35 / hiz);
    s.vur = [];
  } else if (tip === "pervane") { s.hedef = hedef; s.vur = []; s.yol = 0; s.enYol = Math.max(200, uzak + 110); }
  else {
    s.b = Math.max(30, uzak);
    if (!p.gorsel) { // avcı başına en çok donEnCok testere: en eskisi eve döner
      const ac = game.projectiles.filter((q) => q !== p && q.prv && q.prv.tip === "testere" && !q.gorsel && q.prv.faz !== "don");
      if (ac.length >= PRV.donEnCok) _prvDon(ac[0]);
    }
  }
  return p;
}
function _prvDon(p) { if (p.prv.faz === "don") return; p.prv.faz = "don"; p.prv.t = 0; }
function _prvParilti(x, y, boy) {
  if (typeof game === "undefined" || !game.effects) return;
  game.effects.push({ type: "prvParilti", x, y, boy: boy || 40, life: 0.26, maxLife: 0.26 });
}
// Tek vuruş. Dönüş: "gec" (değmedi), "blok" (söndürüldü → geri döner), "vur"
function _prvVur(p, g, now) {
  if (p.gorsel) { spawnHitParticles(p.x, p.y); return "vur"; }
  const ham = p.dmg;
  let dmg = p.sup && g.isBoss && typeof superVurusHasari === "function" ? superVurusHasari(p, g) : ham;
  if (g.elit && typeof elitMermiKarar === "function") {
    const ek = elitMermiKarar(g, p, now);
    if (ek.k === "gec") return "gec";
    if (ek.k) { elitMermiSondur(g, p, ek.k); return "blok"; }
    if (ek.c !== 1) dmg = ham * ek.c;
  }
  if (g.isBoss && g.bk > 0 && typeof bossKalkanKarar === "function" && bossKalkanKarar(g, p)) {
    if (typeof elitMermiSondur === "function") elitMermiSondur(g, p, "blok");
    return "blok";
  }
  spawnHitParticles(p.x, p.y);
  const zirh = (son) => typeof zirhVurus === "function" && zirhVurus(g, p.x, p.y, son);
  if (online.mode === "client") { uzaktanVur(g, dmg); if (!zirh()) audio.hit(); }
  else {
    g.hp -= bossHasarSinirla(g, dmg);
    g.uzakVurdu = false;
    if (g.hp <= 0) { zirh(true); killGhost(g, game.ghosts.indexOf(g)); }
    else { hasarPuani(g, dmg, false); if (p.prv.faz !== "havada") vurusGeriIt(g, p.vx, p.vy); if (!zirh()) audio.hit(); }
  }
  if (p.sup && !p.prv.supBitti && typeof superVurus === "function") { p.prv.supBitti = true; superVurus(p, g, now); } // atış başına bir gösteri
  return "vur";
}
function _prvVurulur(g, p) { return !(g.cikis > 0) && !(g.hp <= 0) && (p.gorsel || !gorunurPencereDisi(g.x, g.y)); }
// Sıradaki pervane hedefi: vurulmamış, görünen, önü açık en yakın hayalet
function _prvSonraki(p) {
  let en = PRV.sekR, h = null;
  for (const g of game.ghosts) {
    if (p.prv.vur.includes(g) || !_prvVurulur(g, p) || (g.elit && typeof elitHedefDisi === "function" && elitHedefDisi(g))) continue;
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d < en && _prvAcik(p.x, p.y, g.x, g.y)) { en = d; h = g; }
  }
  return h;
}
// Düşman mermisini havada keser (atış başına bir kez; silah sönmez)
function _prvKes(p) {
  if (p.gorsel || p.prv.kesti) return;
  for (let k = game.enemyProjectiles.length - 1; k >= 0; k--) {
    const ep = game.enemyProjectiles[k];
    const r = ep.tur && typeof atisVurusYaricapi === "function" ? atisVurusYaricapi(ep) : (ep.isBoss ? 11 : 8) + 4;
    if (Math.hypot(p.x - ep.x, p.y - ep.y) >= r + 4) continue;
    p.prv.kesti = true; audio.hit();
    if (ep.tur && typeof atisOyuncuMermisi === "function" && atisOyuncuMermisi(ep, p) === "tuket") return;
    spawnHitParticles(ep.x, ep.y);
    if (online.mode === "client" || ep.sunucu) mermiBitti(ep);
    const i = game.enemyProjectiles.indexOf(ep); if (i >= 0) game.enemyProjectiles.splice(i, 1);
    return;
  }
}
// Bir kare ilerletir; true: bitti (çağıran diziden siler)
function pervaneIlerle(p, dt, now) {
  const s = p.prv;
  if (p.yeni) { p.yeni = false; return false; } // NML1: ilk karede elde görünür
  s.t += dt; s.yas = (s.yas || 0) + dt;
  if (s.yas > 6) return true;
  const ox = p.x, oy = p.y, sahip = _prvSahip(p);
  if (s.faz === "don") {
    if (!sahip || s.t > PRV.donusSure) { _prvParilti(p.x, p.y, 34); return true; }
    const dx = sahip.x - p.x, dy = sahip.y - 8 - p.y, d = Math.hypot(dx, dy) || 1, h = PRV.donusHiz + PRV.donusIvme * s.t;
    if (d <= Math.max(PRV.yakala, h * dt)) { // ele geldi
      _prvParilti(sahip.x + (p.x - sahip.x) * 0.5, sahip.y - 10, 44);
      if (!p.gorsel) _prvSes("bumerangYakala", p.x, p.y);
      return true;
    }
    // hız yönü yumuşak döner: keskin köşe yapmadan ele kıvrılır
    const k = Math.min(1, dt * (5 + 16 * s.t));
    p.vx += (dx / d * h - p.vx) * k; p.vy += (dy / d * h - p.vy) * k;
    p.x += p.vx * dt; p.y += p.vy * dt;
  } else if (s.faz === "havada") {
    const g = _prvYakin(p, 95);
    p.vx = p.vy = 0;
    if (g) { const d = Math.hypot(g.x - p.x, g.y - p.y) || 1; if (d > 6) { p.vx = (g.x - p.x) / d * PRV.donKay; p.vy = (g.y - p.y) / d * PRV.donKay; } }
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (!collidesWalls(nx, ny, SBT.mermiDuvarYaricap)) { p.x = nx; p.y = ny; }
    if (s.t >= PRV.don) _prvDon(p);
  } else if (s.tip === "bumerang") {
    const u = Math.min(1, s.t / s.sure), g = s.hedef;
    if (u < 0.5 && g && g.r && game.ghosts.includes(g)) { // kavisin ucu yürüyen hayaletle birlikte kayar (hayalet yerinde durmaz)
      const dx = g.x - s.x0, dy = g.y - s.y0, d = Math.hypot(dx, dy) || 1, b = Math.max(110, d + 14);
      if (Math.abs(b - s.b) < 120) { s.ca = dx / d; s.sa = dy / d; s.b = b; }
    }
    _prvKavis(s, u, _prvP);
    if (u > 0.5 && sahip) { // dönüş yarısı avcının o anki yerine kayar
      if (s.sx === undefined) { s.sx = s.x0; s.sy = s.y0; }
      const w = (u - 0.5) * 2, k = w * w * (3 - 2 * w);
      _prvP.x += (sahip.x - s.sx) * k; _prvP.y += (sahip.y - 8 - s.sy) * k;
    }
    p.vx = (_prvP.x - p.x) / Math.max(dt, 1e-3); p.vy = (_prvP.y - p.y) / Math.max(dt, 1e-3);
    p.x = _prvP.x; p.y = _prvP.y;
    if (u >= 0.82) { const h = Math.hypot(p.vx, p.vy); if (h > PRV.donusHiz) { p.vx *= PRV.donusHiz / h; p.vy *= PRV.donusHiz / h; } _prvDon(p); } // son parça: ele kilitlen
  } else {
    if (s.tip === "pervane") {
      const g = s.hedef;
      if (g && game.ghosts.includes(g) && _prvVurulur(g, p)) {
        const a = Math.atan2(g.y - p.y, g.x - p.x), b = Math.atan2(p.vy, p.vx), f = Math.atan2(Math.sin(a - b), Math.cos(a - b));
        const y = b + Math.max(-9 * dt, Math.min(9 * dt, f)); // döner ama hedefe yapışmaz
        p.vx = Math.cos(y) * s.hiz; p.vy = Math.sin(y) * s.hiz;
      }
      s.yol += s.hiz * dt;
      if (s.yol > s.enYol) _prvDon(p);
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (s.tip === "testere" && Math.hypot(p.x - s.x0, p.y - s.y0) >= s.b) { s.faz = "havada"; s.t = 0; s.ara = 0; }
  }
  if (typeof aeMermiIziGuncelle === "function") aeMermiIziGuncelle(p);
  // Engel ya da görünümün dışı: içinden geçmez, eline döner; dönerken de engel varsa biter
  if (collidesWalls(p.x, p.y, SBT.mermiDuvarYaricap) || (!p.gorsel && gorunurPencereDisi(p.x, p.y))) {
    if (s.faz === "don" && s.t > 0) { _prvParilti(ox, oy, 34); return true; }
    p.x = ox; p.y = oy; spawnHitParticles(ox, oy);
    p.vx = p.vy = 0;
    if (s.tip === "bumerang") s.vur.length = 0;
    _prvDon(p);
    return false;
  }
  if (p.atBot && game.bot && !p.gorsel) {
    if (s.faz !== "don" && Math.hypot(p.x - game.bot.x, p.y - game.bot.y) < game.bot.r + PRV.vurusR) { damageBot(p.dmg); _prvDon(p); }
    return false;
  }
  _prvKes(p);
  if (s.faz === "havada") {
    s.ara -= dt;
    if (s.ara > 0) return false;
    s.ara += PRV.donAra;
    let vurdu = false;
    for (const g of game.ghosts.slice()) {
      if (!_prvVurulur(g, p) || Math.hypot(g.x - p.x, g.y - p.y) >= g.r + PRV.donR) continue;
      const r = _prvVur(p, g, now);
      if (r === "blok") { _prvDon(p); break; }
      if (r === "vur") vurdu = true;
    }
    if (vurdu && !p.gorsel) _prvSes("testereDon", p.x, p.y);
    return false;
  }
  if (s.tip === "testere" || (s.tip === "pervane" && s.faz === "don")) return false; // testere yolda vurmaz; pervane dönüşte vurmaz
  if (s.tip === "bumerang") {
    const donus = s.faz === "don" || s.t > s.sure * 0.5;
    if (donus && !s.dv) { s.dv = true; s.dvT = s.yas; s.vur.length = 0; } // dönüşte aynı hayalete bir kez daha
    if (donus && s.yas - s.dvT < 0.03) return false; // tepe noktasında iki vuruş üst üste binmesin (arası ~0,1 sn)
  }
  for (const g of game.ghosts.slice()) {
    if (!_prvVurulur(g, p) || s.vur.includes(g) || Math.hypot(p.x - g.x, p.y - g.y) >= g.r + PRV.vurusR) continue;
    const r = _prvVur(p, g, now);
    if (r === "gec") continue;
    s.vur.push(g);
    if (r === "blok") { _prvDon(p); break; }
    if (s.tip === "pervane") {
      const h = s.vur.length < PRV.sek ? _prvSonraki(p) : null;
      if (!h) { _prvDon(p); break; }
      s.hedef = h; s.yol = 0; s.enYol = PRV.sekR + 90;
      const d = Math.hypot(h.x - p.x, h.y - p.y) || 1; p.vx = (h.x - p.x) / d * s.hiz; p.vy = (h.y - p.y) / d * s.hiz;
      if (!p.gorsel) _prvSes("pervaneSek", p.x, p.y);
      break;
    }
  }
  return false;
}
function _prvYakin(p, en) {
  let h = null;
  for (const g of game.ghosts) { if (!_prvVurulur(g, p)) continue; const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < en) { en = d; h = g; } }
  return h;
}

// ---- Çizim: ChatGPT resmi, önceden küçültülmüş kopyadan döndürülür (büyük resmi her karede küçültmek pahalı) ----
const _prvTuval = new Map();
function _prvResim(k, boy) {
  const im = typeof gorsel === "function" ? gorsel(k) : null;
  if (!im) return null;
  const px = Math.min(192, Math.max(16, Math.ceil(boy * Math.min(3, (window.devicePixelRatio || 1) * 1.25) / 16) * 16)), a = k + px;
  let c = _prvTuval.get(a);
  if (!c) {
    if (_prvTuval.size > 24) _prvTuval.clear();
    c = document.createElement("canvas"); c.width = c.height = px;
    const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, px, px);
    _prvTuval.set(a, c);
  }
  return c;
}
// Dönen bıçak: hareket halkası + iki soluk geri kare + kendisi. (x, y) ortası; ac açı; yat: 0..1 yan yatma
function pervaneResimCiz(ctx, k, x, y, boy, ac, halka) {
  const r = _prvResim(k, boy);
  if (!r) return false;
  const az = _prvAz(), ga = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y);
  if (halka > 0 && !az) {
    const h = _prvResim("bmr-iz", boy * 1.3);
    if (h) { ctx.save(); ctx.rotate(ac * 0.8); ctx.globalAlpha = ga * halka; const b = boy * 1.3; ctx.drawImage(h, -b / 2, -b / 2, b, b); ctx.restore(); }
    ctx.save(); ctx.rotate(ac - 0.42); ctx.globalAlpha = ga * 0.28; ctx.drawImage(r, -boy / 2, -boy / 2, boy, boy); ctx.restore();
  }
  ctx.rotate(ac); ctx.drawImage(r, -boy / 2, -boy / 2, boy, boy);
  ctx.restore();
  return true;
}
function pervaneCiz(ctx, p) {
  const s = p.prv, az = _prvAz(), yas = s.yas || 0;
  if (typeof aeMermiIziCiz === "function" && s.faz !== "havada") aeMermiIziCiz(ctx, p);
  if (p.sup && typeof superMermiCiz === "function") superMermiCiz(ctx, p);
  let boy = PRV_BOY[s.tip] * (p.sup && typeof superMermiOlcek === "function" ? Math.min(1.5, superMermiOlcek(p)) : 1);
  if (!az) {
    boy *= Math.min(1, 0.55 + yas * 5); // elden çıkarken büyür
    if (s.faz === "havada") boy *= 1.12 + 0.07 * Math.sin(yas * 22);
    else if (s.tip === "bumerang") boy *= 1 + 0.12 * Math.sin(Math.PI * Math.min(1, s.t / (s.sure || 1))); // kavisin tepesinde yükselir
  }
  if (s.faz === "havada") { // vuruş alanı: açılıp kapanan ince halka
    const u = (yas * 2.2) % 1;
    ctx.save(); ctx.strokeStyle = PRV_RENK.testere; ctx.lineWidth = 2; ctx.globalAlpha = az ? 0.4 : 0.55 * (1 - u);
    ctx.beginPath(); ctx.arc(p.x, p.y, az ? PRV.donR : 16 + (PRV.donR - 6) * u, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  const ac = az ? s.tohum : s.tohum + yas * PRV_DONUS[s.tip] * (s.kv < 0 ? -1 : 1);
  if (pervaneResimCiz(ctx, "silah-" + s.tip, p.x, p.y, boy, ac, 0.4)) return;
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ac); ctx.fillStyle = PRV_RENK[s.tip]; ctx.fillRect(-14, -3, 28, 6); ctx.restore(); // resim inmediyse
}
// Hayaletlerin üstünde çizilir (altta kalınca bıçak hayaletin arkasında kayboluyordu)
function pervaneUstCiz(ctx) {
  for (const p of game.projectiles) if (p.prv) pervaneCiz(ctx, p);
}
// Yakalama/dağılma pırıltısı (game.effects "prvParilti")
function pervaneEfektCiz(ctx, e) {
  const u = 1 - e.life / e.maxLife, r = _prvResim("bmr-parilti", e.boy);
  if (!r) return;
  const b = e.boy * (0.35 + 0.8 * Math.sin(Math.min(1, u * 1.25) * Math.PI / 2));
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(_prvAz() ? 0 : u * 1.3); ctx.globalAlpha = Math.max(0, 1 - u * u); ctx.drawImage(r, -b / 2, -b / 2, b, b); ctx.restore();
}
