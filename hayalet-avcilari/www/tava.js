// www/tava.js — TAV-A: tava (Hayalet Avcıları). Timsaha yaklaşınca avcı tavayı sallar; timsah kaçar, altın düşürür.

const TAVA = {
  fiyat: 50000,
  altin: 10,
  kiyiSure: 20,
  kiyiYaricap: 400,
  erisim: 110,
  ara: 0.5,
  sallaSure: 0.28,
  atilmaPay: 0.3,
  kacisKat: 1.8,
  viyakGecikme: 0.1,
  sureliSure: 90,
  sandikOlasilik: 0.02,
  altinOmur: 12,
  altinUcus: 0.4,
  altinTepe: 26,
  altinSac: [34, 78],
};

function tavaDurum() {
  if (!game.tava || game.tava.sular !== game.waters) {
    game.tava = { bekle: 0, salla: null, viyak: -1, korku: [], altin: [], sular: game.waters };
  }
  return game.tava;
}

function tavaSifirla() {
  game.tava = { bekle: 0, salla: null, viyak: -1, korku: [], altin: [], sular: game.waters };
  game.sureliTava = null;
  tavaDugmeGuncelle();
}

function tavaVar() {
  return !!(save.tava || game.sureliTava);
}

function tavaSallayabilir() {
  const p = game.player;
  if (!p || p.dead) return false;
  if (game.devamBekliyor || game.evPerde) return false;
  if (p.dusus) return false;
  if (typeof aracTank !== "undefined" && aracTank && aracTank.icinde) return false;
  return true;
}

function tavaVurulabilir(tm) {
  if (!tm || tm.tava) return false;
  if (tm.tur === "gez") {
    if (tm.faz === "cik" || tm.faz === "kov" || tm.faz === "isir") return true;
    return false;
  }
  if (tm.tur === "saldiri") {
    if (tm.isirdi) return false;
    const bas = TIMSAH.uyari + TIMSAH.atilma * TAVA.atilmaPay;
    const son = TIMSAH.uyari + TIMSAH.atilma;
    return tm.t >= bas && tm.t < son;
  }
  return false;
}

function tavaVur(tm) {
  const k = timsahKonum(tm);
  tm.tava = true;
  tm.isirdi = true;
  if (tm.tur === "gez") {
    if (tm.faz === "cik") {
      const u = Math.min(1, tm.ft / TIMSAH.gez.cikis);
      tm.faz = "gir";
      tm.ft = TIMSAH.gez.gir * (1 - u);
    } else if (tm.faz === "kov" || tm.faz === "isir") {
      tm.faz = "don";
      tm.ft = 0;
    }
  } else if (tm.tur === "saldiri") {
    const u = (tm.t - TIMSAH.uyari) / TIMSAH.atilma;
    tm.t = TIMSAH.uyari + TIMSAH.atilma + TIMSAH.batis * (1 - u);
  }
  const d = tavaDurum();
  const p = game.player;
  d.bekle = TAVA.ara;
  d.salla = { t: 0, a: Math.atan2(k.y - p.y, k.x - p.x), vx: k.x, vy: k.y };
  game._tavaAgSayac = ((game._tavaAgSayac || 0) + 1) % 170; // TAV-AG: öbür oyunculara sallama (game.js tavaGonder)
  d.viyak = TAVA.viyakGecikme;
  const ys = enYakinSu(tm.x, tm.y);
  d.korku.push({ su: ys.su, x: tm.x, y: tm.y, kalan: TAVA.kiyiSure });
  game._timsahAra = TIMSAH.ara;
  if (typeof audio.tavaVur === "function") audio.tavaVur();
  showFloat(t("🍳 Bonk!"), k.x, k.y - 34, "#fde047");
  if (typeof spawnHitParticles === "function") spawnHitParticles(k.x, k.y);
  if (navigator && navigator.vibrate) navigator.vibrate(40);
  tavaAltinSac(k.x, k.y, p.x, p.y);
  return true;
}

function tavaAltinSac(x, y, px, py) {
  const d = tavaDurum();
  const adet = TAVA.altin;
  const mx = x + (px - x) * 0.3;
  const my = y + (py - y) * 0.3;
  const ww = typeof game.worldW === "number" ? game.worldW : null;
  const wh = typeof game.worldH === "number" ? game.worldH : null;
  for (let i = 0; i < adet; i++) {
    const a = i * 2 * Math.PI / adet + timsahRast() * 0.5;
    let uz = TAVA.altinSac[0] + timsahRast() * (TAVA.altinSac[1] - TAVA.altinSac[0]);
    let hx = mx + Math.cos(a) * uz;
    let hy = my + Math.sin(a) * uz;
    const gecerli = () => {
      if (ww !== null && (hx < 20 || hx > ww - 20)) return false;
      if (wh !== null && (hy < 20 || hy > wh - 20)) return false;
      if (typeof collidesWalls === "function" && collidesWalls(hx, hy, 10)) return false;
      if (typeof timsahSudanUzak === "function" && !timsahSudanUzak(hx, hy, 6)) return false;
      return true;
    };
    if (!gecerli()) {
      uz *= 0.5;
      hx = mx + Math.cos(a) * uz;
      hy = my + Math.sin(a) * uz;
      if (!gecerli()) {
        uz *= 0.5;
        hx = mx + Math.cos(a) * uz;
        hy = my + Math.sin(a) * uz;
        if (!gecerli()) { hx = px; hy = py; }
      }
    }
    d.altin.push({
      kind: "para", value: 1,
      x, y, x0: x, y0: y, hx, hy,
      t: 0, ucus: TAVA.altinUcus + i * 0.03, life: TAVA.altinOmur,
    });
  }
}

function tavaGuncelle(dt) {
  const d = tavaDurum();
  const p = game.player;
  if (!p) return;

  if (game.sureliTava) {
    if (!p.dead && !game.levelTransitioning && !game.gec1) game.sureliTava.kalan -= dt;
    if (game.sureliTava.kalan <= 0) tavaSureliBitir();
    else tavaDugmeGuncelle();
  }

  if (d.bekle > 0) d.bekle = Math.max(0, d.bekle - dt);
  if (d.salla) {
    d.salla.t += dt;
    if (d.salla.t >= TAVA.sallaSure) d.salla = null;
  }
  if (d.viyak >= 0) {
    d.viyak -= dt;
    if (d.viyak < 0) {
      if (typeof audio.timsahViyak === "function") audio.timsahViyak();
      d.viyak = -1;
    }
  }

  for (let i = d.korku.length - 1; i >= 0; i--) {
    d.korku[i].kalan -= dt;
    if (d.korku[i].kalan <= 0) d.korku.splice(i, 1);
  }

  for (let i = d.altin.length - 1; i >= 0; i--) {
    const a = d.altin[i];
    a.t += dt;
    if (a.t < a.ucus) {
      const k = a.t / a.ucus;
      const f = 1 - (1 - k) * (1 - k);
      a.x = a.x0 + (a.hx - a.x0) * f;
      a.y = a.y0 + (a.hy - a.y0) * f - TAVA.altinTepe * 4 * k * (1 - k);
      continue; // TAV1: uçarken çekilmez, toplanmaz
    } else {
      a.x = a.hx;
      a.y = a.hy;
      a.life -= dt;
      if (a.life <= 0) { d.altin.splice(i, 1); continue; }
    }
    if (!p.dead) {
      const dx = p.x - a.x, dy = p.y - a.y;
      const uz = Math.hypot(dx, dy);
      if (game.gec1) {
        const hiz = 700 * dt;
        if (uz > 0.001) {
          const nx = dx / uz, ny = dy / uz;
          a.x += nx * hiz; a.y += ny * hiz;
          a.hx = a.x; a.hy = a.y;
        }
      } else if (uz < 80 && uz > 0.001) {
        const hiz = 200 * dt;
        const nx = dx / uz, ny = dy / uz;
        a.x += nx * hiz; a.y += ny * hiz;
        a.hx = a.x; a.hy = a.y;
      }
      const dx2 = p.x - a.x, dy2 = p.y - a.y;
      if (Math.hypot(dx2, dy2) < (p.r || 12) + 8) {
        collectPickup({ kind: "para", value: 1, x: a.x, y: a.y });
        d.altin.splice(i, 1);
      }
    }
  }

  if (tavaVar() && tavaSallayabilir() && d.bekle <= 0 && game.timsahlar) {
    for (const tm of game.timsahlar) {
      if (!tavaVurulabilir(tm)) continue;
      const k = timsahKonum(tm);
      if (Math.hypot(p.x - k.x, p.y - k.y) <= TAVA.erisim) {
        tavaVur(tm);
        break;
      }
    }
  }
}

function tavaKiyiYasak(o, x, y) {
  const d = tavaDurum();
  for (const k of d.korku) {
    if (k.su !== o) continue;
    if (!o.gecit || Math.hypot(k.x - x, k.y - y) < TAVA.kiyiYaricap) return true;
  }
  return false;
}

function tavaSureliBaslat() {
  if (save.tava) return false;
  game.sureliTava = { kalan: TAVA.sureliSure, sure: TAVA.sureliSure };
  if (typeof audio.levelUp === "function") audio.levelUp();
  showToast(t("🍳 Süreli tava: {sn} sn", { sn: TAVA.sureliSure }));
  tavaDugmeGuncelle();
  return true;
}

function tavaSureliBitir(sessiz) {
  if (!game.sureliTava) return;
  game.sureliTava = null;
  if (!sessiz) {
    if (typeof audio.toast === "function") audio.toast();
    showToast(t("🍳 Süreli tava bitti"));
  }
  tavaDugmeGuncelle();
}

let _tavaSilahAnahtar = null; // TAV1: silah anahtarları bir kez (her karede her pikap için dizi kurulmasın)
function pikapAlinamaz(p) {
  if (!p) return false;
  if (p.kind === "silah") {
    const k = (_tavaSilahAnahtar || (_tavaSilahAnahtar = Object.keys(GUNS)))[p.value];
    return !!(k && save.ownedGuns && save.ownedGuns[k]);
  }
  if (p.kind === "tava") return !!save.tava;
  return false;
}

function pikapAlinamazBildir(p) {
  const simdi = performance.now();
  if (simdi - (p._zs || 0) >= 1500) {
    p._zs = simdi;
    showFloat(t("Zaten sende"), p.x, p.y - 24, "#cbd5e1");
  }
}

function tavaSandikCeker(i, tuz, bolum, ulke, bolge) {
  if (typeof _sandikR !== "function") return false;
  return _sandikR(bolum, ulke, bolge, "7500|" + i + "|" + tuz) < TAVA.sandikOlasilik;
}

function tavaDugmeGuncelle() {
  if (typeof document === "undefined") return;
  const btn = document.getElementById("inv-btn");
  if (!btn) return;
  let span = btn.querySelector(".tava-sn");
  if (!game.sureliTava) {
    if (span) span.remove();
    return;
  }
  if (!span) {
    span = document.createElement("span");
    span.className = "tava-sn";
    span.setAttribute("aria-hidden", "true");
    span.style.cssText = "position:absolute;left:50%;top:-10px;transform:translateX(-50%);padding:0 6px;border-radius:9px;" +
      "background:rgba(10,5,24,0.85);color:#fde047;font:800 12px Nunito,sans-serif;pointer-events:none;white-space:nowrap;";
    btn.appendChild(span);
  }
  const v = Math.ceil(game.sureliTava.kalan); // TAV1: yalnız sayı değişince yaz (her kare DOM yazımı yok)
  if (span._v !== v) { span._v = v; span.textContent = "🍳 " + v; }
}
