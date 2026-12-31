/* ============================================================
   HAYALET AVCILARI — YOLDAŞLARIN SERBEST HAREKETİ (YLD1)
   Mahmut (30 Aralık 2026): "Yardımcı birlikler, bot, canavar, bunlar biraz daha kendi başına hareket edebilmeli. Sanki birebir
   karakteri takip ediyor gibiler."
   Eskiden üçü de avcıya göre sabit bir noktaya koşuyordu (pet hep sağında, birlik arkasındaki sırada, bot yanında), avcı ne
   yaparsa aynısını yapıyorlardı. Şimdi her yoldaş:
   - boştayken haritada DURAN bir nokta seçer, kendi temposuyla oraya gider, biraz durup bakınır, sonra başka nokta seçer;
   - avcı uzaklaşınca kendi tepki süresinden sonra avcının gittiği yönün çevresinde yeni nokta seçer, çok geride kalınca koşar;
   - hedefini kendi seçer, başka yoldaşın uğraştığı hayalete daha az ister; avcı zordaysa (tek can ya da 3 hayalet) onun yanına gelir.
   Kullananlar: botKanatNoktasi (game.js), petGuncelle (pet.js; canavar da pettir), brlAskerAdim (birlik.js).
   Çevrimiçinde bot ve birlik yoktur; petin gerçek yeri ağdan gittiği için herkes aynı hareketi görür.
   Rastgelelik sayaçtan türetilir. Sınama: test/yld1.test.mjs
   ============================================================ */
const YLD = { TEPKI: 0.18, AYRI: 74, ZOR_R: 170, VARIS: 12 };
let yldSayac = 0;

// Işınlanan ya da ayılan yoldaş önce avcının yanında biraz durur
function yoldasDinlen(o, sn) { if (o.yg) { o.yg.x = o.x; o.yg.y = o.y; o.yg.var = true; o.yg.gec = 0; o.yg.bekle = sn; } else o._ylDinlen = sn; }

function yldZar(g) { g.t = (g.t * 16807) % 2147483647; return g.t / 2147483647; }

function yoldasListe() {
  const l = [];
  if (game.bot) l.push(game.bot);
  if (game.bot2) l.push(game.bot2);
  if (game.pet && !(game.pet.baygin > 0)) l.push(game.pet);
  if (typeof brl !== "undefined") for (const a of brl.asker) l.push(a);
  return l;
}
function yoldasHedefi(o) { return o._av || o._hdf || o.hedef || null; }

// Avcı zorda mı: tek canı kaldı ya da çevresinde en az 3 hayalet var
function yoldasZor() {
  const P = game.player;
  if (!P || P.dead) return false;
  let n = 0;
  for (const g of game.ghosts) if (Math.hypot(g.x - P.x, g.y - P.y) < YLD.ZOR_R && ++n >= 3) return true;
  return n > 0 && P.hp <= 1;
}

// Kendi hedefini seçer: kendine yakın olan, öteki yoldaşların uğraşmadığı; avcı zordaysa avcıya en yakın olan
function yoldasHedefSec(o, uygunMu, menzil) {
  const P = game.player, zor = yoldasZor(), digerleri = yoldasListe(), eski = yoldasHedefi(o);
  let en = null, enP = Infinity;
  for (const g of game.ghosts) {
    const dp = Math.hypot(g.x - P.x, g.y - P.y);
    if (dp > menzil + (g === eski ? 40 : 0) || !uygunMu(g)) continue;
    const d = Math.hypot(g.x - o.x, g.y - o.y);
    let puan = zor ? dp * 1.2 + d * 0.3 : d + dp * 0.25;
    for (const b of digerleri) if (b !== o && yoldasHedefi(b) === g) puan += 110;
    if (g === eski) puan -= 80; // her karede hedef değiştirmesin
    if (puan < enP) { enP = puan; en = g; }
  }
  return en;
}

// İlk adım sayılmaz: duvara yaslanmış avcı ya da yoldaş hattı kapatmasın
function yldHatAcik(x0, y0, x1, y1, engel) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 16));
  for (let i = n > 2 ? 2 : 1; i <= n; i++) if (engel(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}

function yldNoktaSec(o, g, s, zor) {
  const P = game.player, hz = Math.hypot(g.vx, g.vy), rMax = zor ? s.rMax * 0.6 : s.rMax, rMin = Math.min(s.rMin, rMax * 0.7);
  const yuru = hz > 40, vx = yuru ? g.vx / hz : 0, vy = yuru ? g.vy / hz : 0;
  const ileri = yuru ? Math.min(170, hz * 1.4) / hz : 0; // yürüyen avcının ilerisi: oraya varınca yanında olur
  const mx = P.x + g.vx * ileri, my = P.y + g.vy * ileri;
  const digerleri = yoldasListe();
  let en = null, enP = Infinity;
  for (let k = 0; k < 16; k++) {
    const a = yldZar(g) * Math.PI * 2, r = rMin + (rMax - rMin) * yldZar(g);
    const x = mx + Math.cos(a) * r, y = my + Math.sin(a) * r * 0.85;
    if (x < 45 || y < 45 || x > game.worldW - 45 || y > game.worldH - 45) continue;
    if (Math.hypot(x - P.x, y - P.y) < rMin * 0.8) continue;
    const yol = Math.hypot(x - o.x, y - o.y);
    let puan = Math.abs(yol - 120) * 0.35;
    for (const b of digerleri) {
      if (b === o) continue;
      const d = b.yg ? Math.min(Math.hypot(x - b.yg.x, y - b.yg.y), Math.hypot(x - b.x, y - b.y)) : Math.hypot(x - b.x, y - b.y);
      const ayri = (o === game.bot || o === game.bot2) && (b === game.bot || b === game.bot2) ? 112 : YLD.AYRI; // botAyrisma 95 px'te iter: dururken itişmesinler
      if (d < ayri) puan += (ayri - d) * 5;
    }
    if (yuru) { // avcı yürürken: ardına dizilme, sırayla bir sağını bir solunu kullan
      const boy = (x - P.x) * vx + (y - P.y) * vy, en2 = (y - P.y) * vx - (x - P.x) * vy;
      if (boy < 20) puan += 110 + (20 - boy) * 0.5;
      if (en2 * g.yan < 45) puan += 150;
    }
    // yolu avcının üstünden geçmesin
    const ux = x - o.x, uy = y - o.y, f = Math.max(0, Math.min(1, ((P.x - o.x) * ux + (P.y - o.y) * uy) / (yol * yol || 1)));
    if (Math.hypot(o.x + ux * f - P.x, o.y + uy * f - P.y) < 38) puan += yuru ? 25 : 90;
    if (puan >= enP || s.engel(x, y) || !yldHatAcik(P.x, P.y, x, y, s.engel) || !yldHatAcik(o.x, o.y, x, y, s.engel)) continue;
    enP = puan; en = { x, y };
  }
  return en;
}

// Boştaki yoldaşın gideceği yer. s: { rMin, rMax, engel(x, y), varis? }
// Dönüş: { x, y, dur, hizKat } ya da null (açık yer yok: çağıran kendi eski izleme yolunu kullanır)
function yoldasGez(o, s, dt) {
  const P = game.player, varis = s.varis || YLD.VARIS;
  let g = o.yg;
  if (!g) {
    g = o.yg = { t: 7919 + (++yldSayac) * 104729, x: o.x, y: o.y, var: false, bekle: 0, gec: 0, tikali: 0, ara: 0, vx: 0, vy: 0, px: P.x, py: P.y, sx: o.x, sy: o.y, kos: false };
    g.tepki = YLD.TEPKI + yldZar(g) * 0.45;
    g.tempo = 0.5 + yldZar(g) * 0.2;
    g.yan = yldSayac % 2 ? 1 : -1; g.yanSure = 2.8 + yldZar(g) * 2;
  }
  if (o._ylDinlen > 0) { const sn = o._ylDinlen; o._ylDinlen = 0; yoldasDinlen(o, sn); }
  const px = P.x - g.px, py = P.y - g.py;
  if (Math.hypot(px, py) < 80 && dt > 0) { const f = Math.min(1, dt * 5); g.vx += (px / dt - g.vx) * f; g.vy += (py / dt - g.vy) * f; }
  g.px = P.x; g.py = P.y;
  const zor = yoldasZor(), rMax = zor ? s.rMax * 0.6 : s.rMax, dp = Math.hypot(o.x - P.x, o.y - P.y);
  const d = Math.hypot(g.x - o.x, g.y - o.y);
  g.ara = Math.max(0, g.ara - dt);
  const pHiz = Math.hypot(g.vx, g.vy), yuru = pHiz > 40;
  // Yürüyen avcının neresinde: artı ilerisi, eksi ardı (px)
  const boyu = (x, y) => yuru ? ((x - P.x) * g.vx + (y - P.y) * g.vy) / pHiz : 0;
  if (yuru && (g.yanSure -= dt) <= 0) { g.yan = -g.yan; g.yanSure = 2.8 + yldZar(g) * 2; if (g.var) g.gec = 1; }
  // Avcı noktadan uzaklaştı ya da noktayı geçti: hemen değil, kendi tepki süresinden sonra
  g.gec = !g.var || Math.hypot(g.x - P.x, g.y - P.y) > rMax + 45 || boyu(g.x, g.y) < -15 ? g.gec + dt : g.gec >= 1 ? g.gec : 0;
  if (g.var && dp > rMax * 0.9) g.bekle = Math.min(g.bekle, 0.35); // uzakta uzun durmaz
  let yeni = !g.var || g.gec > g.tepki;
  if (g.var && d <= varis) { g.bekle -= dt; if (g.bekle <= 0) yeni = true; g.tikali = 0; }
  else if (g.var) { // yürüyor ama ilerlemiyor: başka nokta
    g.tikali = Math.hypot(o.x - g.sx, o.y - g.sy) < 12 * dt ? g.tikali + dt : 0;
    if (g.tikali > 0.5) yeni = true;
  }
  g.sx = o.x; g.sy = o.y;
  if (yeni && g.ara <= 0) {
    const n = yldNoktaSec(o, g, s, zor);
    g.ara = 0.15; g.tikali = 0;
    if (!n) { g.var = false; return null; }
    g.x = n.x; g.y = n.y; g.var = true; g.gec = 0; g.bekle = 0.6 + yldZar(g) * 1.9;
  }
  if (!g.var) return null;
  if (dp > rMax + 90) g.kos = true; else if (dp < rMax + 20) g.kos = false;
  return { x: g.x, y: g.y, dur: Math.hypot(g.x - o.x, g.y - o.y) <= varis, hizKat: g.kos || boyu(o.x, o.y) < -10 ? 1.35 : yuru || zor ? 1.12 : g.tempo };
}
