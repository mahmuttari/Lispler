// www/ag-efekt.js — FXA1 (20 Ara 2026, kullanıcı: "bir tarafta oluşan görüntü diğer online oyuncularda da eksik olmayacaksa
// sorun yok"): yerelde çizilip ağa gitmeyen görüntüler öbür oyunculara da gider. Yalnız görüntüdür: hasar ve itme yok.
//  - fx: kendi kaydımda kısa olay listesi "sıra|t,x,y[,r];..." (en çok 8 olay, ≤ 200 harf). Türler:
//      D dondurma patlaması (r > 0: nişanlı alan), S şimşek vuruşu (hayaletin yerinde), Z nişanlı şimşek alanı,
//      H şifa, b balon bombası bırakıldı (r = düşüş yüksekliği)
//  - bl: uçan bombardıman balonum "x,y,irtifa,yön,ölçek%,alfa%,sallanma%" (yoksa ""); bombalar alıcıda düşüp patlar.
// Alıcı ilk gördüğü fx'i oynatmaz (odaya sonradan giren eski olayı görmesin). Kural: players/$uid/fx ve bl (FXA1).

const FXA = { EN_COK: 8 };
let _fxKuyruk = [], _fxSira = 0, _blSon = null, _fxBeklet = 0, _fxYolda = false;

function fxSifirla() { _fxKuyruk = []; _blSon = null; _fxBeklet = 0; }

function agEfekt(tur, x, y, r) {
  if (typeof online === "undefined" || !online || !online.mode || !online.roomId) return;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (_fxKuyruk.length >= FXA.EN_COK) _fxKuyruk.shift();
  _fxKuyruk.push(tur + "," + Math.round(x) + "," + Math.round(y) + (Number.isFinite(r) && r ? "," + Math.round(r) : ""));
}

function balonAgDurum() {
  const b = typeof balonAktifMi === "function" && balonAktifMi() ? balonDurum() : null;
  if (!b || !Number.isFinite(b.x)) return "";
  return [Math.round(b.x), Math.round(b.y), Math.round(b.irtifa || 0), b.yon < 0 ? -1 : 1,
    Math.round((b.olcek || 1) * 100), Math.round((b.alfa || 0) * 100), Math.round((b.sallan || 0) * 100)].join(",");
}

async function efektGonder() {
  const simdi = performance.now();
  if (_fxYolda || simdi < _fxBeklet || !online.roomId || !online.uid) return;
  const degisen = {};
  if (_fxKuyruk.length) {
    _fxSira = (_fxSira + 1) % 1000;
    degisen.fx = (_fxSira + "|" + _fxKuyruk.join(";")).slice(0, 200);
    _fxKuyruk = [];
  }
  const bl = balonAgDurum();
  if (bl !== _blSon) degisen.bl = bl;
  if (!Object.keys(degisen).length) return;
  _fxYolda = true;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, degisen)) { if ("bl" in degisen) _blSon = degisen.bl; }
    else _fxBeklet = performance.now() + 30000;
  } finally { _fxYolda = false; }
}

// ---- Alıcı ----
function _fxKazanc(x, y) {
  const k = typeof audio === "object" && audio && typeof audio.konumSesi === "function" ? audio.konumSesi(x, y) : null;
  return k ? k.kazanc : 0;
}
function _fxParcacik(x, y, n, renk, hiz, omur) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, sp = hiz * (0.6 + 0.4 * ((i * 7) % 5) / 4);
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: omur, color: renk });
  }
}
function _fxEnYakinHayalet(x, y, sinir) {
  let en = sinir, bul = null;
  for (const g of game.ghosts) { const d = Math.hypot(g.x - x, g.y - y); if (d < en) { en = d; bul = g; } }
  return bul;
}

function fxOynat(rp, ogeler) {
  let simsekSira = 0;
  for (const oge of ogeler) {
    const p = oge.split(",");
    const t = p[0], x = +p[1], y = +p[2], r = p.length > 3 ? +p[3] : 0;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (t === "D") {
      _fxParcacik(x, y, 18, "#bae6fd", 110, 0.8);
      if (r > 0) game.effects.push({ type: "boom", x, y, r: 0, rMax: r, life: 0.4, maxLife: 0.4 });
      if (typeof animEfektEkle === "function") animEfektEkle("kare", x, y, { ad: "buz", sure: 0.6, boyut: 220 });
      if (_fxKazanc(x, y) > 0.25 && typeof audio.buz === "function") audio.buz();
    } else if (t === "S") {
      const g = _fxEnYakinHayalet(x, y, 70);
      if (g) {
        spawnHitParticles(g.x, g.y);
        game.effects.push({ type: "spark", x: g.x, y: g.y, ghost: g, life: 0.5, maxLife: 0.5 });
        if (typeof aeSimsekVur === "function") aeSimsekVur(g, simsekSira++);
      } else _fxParcacik(x, y, 8, "#fde047", 120, 0.4);
      if (simsekSira === 1 && _fxKazanc(x, y) > 0.25 && typeof audio.simsek === "function") audio.simsek();
    } else if (t === "Z") {
      game.effects.push({ type: "boom", x, y, r: 0, rMax: r || 120, life: 0.4, maxLife: 0.4 });
      _fxParcacik(x, y, 14, "#fde047", 140, 0.45);
    } else if (t === "H") {
      if (typeof aeSifaEkle === "function") aeSifaEkle(x, y);
    } else if (t === "b") {
      if (!rp._balon) rp._balon = { x, y, tx: x, ty: y, irtifa: r, yon: 1, olcek: 1, alfa: 0, sallan: 0, t: 0, bomba: [], bitiyor: true, _son: performance.now() };
      rp._balon.bomba.push({ x, y, irt: r || 120, durum: 1, t: 0, s: rp._balon.bomba.length + 1 });
    }
  }
}

function efektUzakGeldi(rp, fx, bl) {
  if (typeof fx === "string" && fx) {
    const bar = fx.indexOf("|");
    const sira = bar > 0 ? fx.slice(0, bar) : fx;
    if (rp._fxSira === undefined) rp._fxSira = sira; // ilk görülen: eski olay oynatılmaz
    else if (sira !== rp._fxSira) {
      rp._fxSira = sira;
      if (bar > 0 && typeof game === "object" && game && game.running && !(typeof magaraIcinde === "function" && magaraIcinde())) fxOynat(rp, fx.slice(bar + 1).split(";"));
    }
  }
  if (typeof bl === "string" && bl) {
    const v = bl.split(",").map(Number);
    if (v.length >= 7 && v.every(Number.isFinite)) {
      const b = rp._balon || (rp._balon = { x: v[0], y: v[1], t: 0, bomba: [], _son: performance.now() });
      b.tx = v[0]; b.ty = v[1]; b.irtifa = v[2]; b.yon = v[3]; b.olcek = v[4] / 100; b.alfa = v[5] / 100; b.sallan = v[6] / 100;
      b.bitiyor = false;
    }
  } else if (rp._balon) rp._balon.bitiyor = true;
}

// Uzak balonları ilerletir (konum yumuşatma, düşen bombalar, patlama görüntüsü) ve çizilecekleri döndürür
function fxUzakBalonlar() {
  const liste = [];
  if (typeof online === "undefined" || !online || !online.mode || !online.remotePlayers) return liste;
  const simdi = performance.now();
  for (const rp of Object.values(online.remotePlayers)) {
    const b = rp && rp._balon;
    if (!b) continue;
    const dt = Math.min(0.1, Math.max(0, (simdi - (b._son || simdi)) / 1000));
    b._son = simdi;
    b.t += dt;
    const k = Math.min(1, dt * 10);
    b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k;
    if (b.bitiyor) b.alfa = Math.max(0, b.alfa - dt * 2);
    const dusus = typeof BALON === "object" ? BALON.dusus : 0.7, R = typeof BALON === "object" ? BALON.bombaR : 90;
    for (const bm of b.bomba) {
      if (bm.durum !== 1) continue;
      bm.t += dt;
      if (bm.t >= dusus) {
        bm.durum = 2;
        game.effects.push({ type: "boom", x: bm.x, y: bm.y, r: 0, rMax: R, life: 0.55, maxLife: 0.55 });
        if (typeof aePatlamaEkle === "function") aePatlamaEkle(bm.x, bm.y, R, "balon", false);
        _fxParcacik(bm.x, bm.y, 8, "#fb923c", 160, 0.55);
        const kz = _fxKazanc(bm.x, bm.y);
        if (kz > 0.1 && typeof audio.bomba === "function") audio.bomba(Math.min(1, kz), typeof BALON === "object" ? BALON.sesPerde : undefined);
      }
    }
    b.bomba = b.bomba.filter((bm) => bm.durum === 1);
    if (b.bitiyor && b.alfa <= 0 && !b.bomba.length) { rp._balon = null; continue; }
    liste.push(b);
  }
  return liste;
}
