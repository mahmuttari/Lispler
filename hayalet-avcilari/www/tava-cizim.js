// www/tava-cizim.js
// Tava (Hayalet Avcıları) çizim yardımcıları. Düz JS, global işlevler.

const TAVA_TANITIM_SURE = 2.6;

// 1) Tava şekli: tutma yeri (0,0), sap sağa, gövde merkezi (22s, 0), yarıçap 9s
function tavaSekilCiz(ctx, s) {
  if (typeof gorselKutuya === "function" && gorselKutuya(ctx, "esya-tava", -2 * s, -10 * s, 34 * s, 20 * s)) return;
  ctx.save();
  // Sap (kahverengi)
  ctx.fillStyle = "#7c4a1e";
  ctx.beginPath();
  ctx.moveTo(0, -2.2 * s);
  ctx.lineTo(14 * s, -2.2 * s);
  ctx.lineTo(14 * s, 2.2 * s);
  ctx.lineTo(0, 2.2 * s);
  ctx.closePath();
  ctx.fill();
  // Sap ucu (tutma yeri)
  ctx.fillStyle = "#5b3413";
  ctx.beginPath();
  ctx.arc(0, 0, 2.6 * s, 0, Math.PI * 2);
  ctx.fill();
  // Gövde (koyu gri döküm)
  ctx.fillStyle = "#2b2b2b";
  ctx.beginPath();
  ctx.arc(22 * s, 0, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  // İç taban (biraz daha açık)
  ctx.fillStyle = "#3a3a3a";
  ctx.beginPath();
  ctx.arc(22 * s, 0, 7.2 * s, 0, Math.PI * 2);
  ctx.fill();
  // Kenar halkası (açık gri)
  ctx.strokeStyle = "#9ca3af";
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.arc(22 * s, 0, 9 * s, 0, Math.PI * 2);
  ctx.stroke();
  // Küçük parlama
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(19 * s, -3.5 * s, 2.6 * s, 1.4 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 2) Simge URL (96x72, önbellekli)
let _tavaSimgeCache = null;
function tavaSimgeUrl() {
  if (_tavaSimgeCache) return _tavaSimgeCache;
  const cv = document.createElement("canvas");
  cv.width = 96; cv.height = 72;
  const ctx = cv.getContext("2d");
  ctx.translate(36, 40);
  tavaSekilCiz(ctx, 2.2);
  return (_tavaSimgeCache = cv.toDataURL());
}

// 3) Pikap çizimi (ctx pikap merkezine taşınmış gelir)
function tavaPikapCiz(ctx, p) {
  ctx.save();
  ctx.rotate(-0.5);
  tavaSekilCiz(ctx, 1);
  ctx.restore();
  // Sağ üstte süreli rozeti
  if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, "ui-sureli", 6, -18, 14, 14))) {
    ctx.font = "800 11px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("⏳", 13, -11);
  }
}

// 4) Kilit rozeti (dünya koordinatında)
function tavaKilitRozet(ctx, p) {
  ctx.save();
  ctx.fillStyle = "#111827";
  ctx.beginPath();
  ctx.arc(p.x + 12, p.y + 10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "800 10px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✓", p.x + 12, p.y + 10);
  ctx.restore();
}

// 5) Altınları çiz
function tavaAltinCiz(ctx) {
  if (!game.tava || !game.tava.altin) return;
  for (const a of game.tava.altin) {
    if (typeof drawPickup === "function") drawPickup(ctx, a);
  }
}

// 6) Üst katman çizimi (sallama + timsah yıldızları)
// TAV-AG (kullanıcı, 19 Ara 2026: "Online oyunda tava vurma hareketini diğer oyuncular göremiyor"): sallama çizimi her
// avcı için (kendi avcımız ve çevrimiçindeki öbür oyuncular, game.js tavaUzakGeldi) aynı işlevle çizilir.
function tavaUstCiz(ctx) {
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const t = game.tava;
  if (t && t.salla && game.player && !game.player.olu) tavaSallaCiz(ctx, t.salla, game.player.x, game.player.y, az);
  if (typeof online !== "undefined" && online && online.mode && online.remotePlayers) {
    const simdi = performance.now();
    for (const rp of Object.values(online.remotePlayers)) {
      const s = rp && rp._tavaSalla;
      if (!s) continue;
      s.t = (simdi - s.bas) / 1000;
      if (s.t > TAVA.sallaSure || rp.dead || !Number.isFinite(rp.x)) { rp._tavaSalla = null; continue; }
      tavaSallaCiz(ctx, s, rp.x, rp.y, az);
    }
  }
  tavaTimsahYildizCiz(ctx, az);
}
function tavaSallaCiz(ctx, salla, px, py, az) {
  {
    const u = Math.min(1, salla.t / TAVA.sallaSure);
    const aci = salla.a - 1.2 + 2.4 * (1 - Math.pow(1 - u, 2));
    // Yay izi
    if (!az) {
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - u);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px, py, 34, salla.a - 1.2, aci);
      ctx.stroke();
      ctx.restore();
    }
    // Tava
    ctx.save();
    ctx.translate(px + Math.cos(aci) * 16, py + Math.sin(aci) * 16);
    ctx.rotate(aci);
    tavaSekilCiz(ctx, 1.3);
    ctx.restore();
    // Çarpma yıldızı
    if (!az && u >= 0.5) {
      const cx = salla.vx;
      const cy = salla.vy;
      const alfa = 1 - u;
      ctx.save();
      ctx.globalAlpha = alfa;
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r1 = 10;
        const r2 = 22;
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
}
function tavaTimsahYildizCiz(ctx, az) {
  // Vurulan timsahların üstünde yıldızlar
  if (game.timsahlar) {
    const now = performance.now();
    for (const tm of game.timsahlar) {
      if (!tm.tava) continue;
      const kon = typeof timsahKonum === "function" ? timsahKonum(tm) : { x: tm.kx, y: tm.ky };
      const cx = kon.x;
      const cy = kon.y - 34;
      for (let i = 0; i < 3; i++) {
        const a = az ? i * 2.09 : now / 200 + i * 2.09;
        const sx = cx + Math.cos(a) * 12;
        const sy = cy + Math.sin(a) * 12;
        ctx.save();
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
          const r1 = 4;
          const r2 = 1.8;
          const x1 = sx + Math.cos(ang) * r1;
          const y1 = sy + Math.sin(ang) * r1;
          const x2 = sx + Math.cos(ang + Math.PI / 5) * r2;
          const y2 = sy + Math.sin(ang + Math.PI / 5) * r2;
          if (k === 0) ctx.moveTo(x1, y1); else ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

// 7) Mağaza tanıtımı
function tavaTanitimCiz(ctx, w, h, z) {
  // Yerel yardımcılar
  const yuvarlakYol = (x, y, gw, gh, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + gw - r, y);
    ctx.quadraticCurveTo(x + gw, y, x + gw, y + r);
    ctx.lineTo(x + gw, y + gh - r);
    ctx.quadraticCurveTo(x + gw, y + gh, x + gw - r, y + gh);
    ctx.lineTo(x + r, y + gh);
    ctx.quadraticCurveTo(x, y + gh, x, y + gh - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };
  const yildizCiz = (cx, cy, r1, r2, n, renk) => {
    ctx.save();
    ctx.fillStyle = renk;
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? r1 : r2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  ctx.clearRect(0, 0, w, h);

  // 1) Zemin: çimen + su, yuvarlak köşe kırpma
  ctx.save();
  yuvarlakYol(0, 0, w, h, 6);
  ctx.clip();

  // Çimen (sol %62)
  const cGrad = ctx.createLinearGradient(0, 0, 0, h);
  cGrad.addColorStop(0, "#65a30d");
  cGrad.addColorStop(1, "#4d7c0f");
  ctx.fillStyle = cGrad;
  ctx.fillRect(0, 0, w * 0.62, h);

  // Su (sağ)
  const sGrad = ctx.createLinearGradient(0, 0, 0, h);
  sGrad.addColorStop(0, "#1d4ed8");
  sGrad.addColorStop(1, "#2563eb");
  ctx.fillStyle = sGrad;
  ctx.fillRect(w * 0.62, 0, w * 0.38, h);

  // Kıyı çizgisi (hafif dalgalı, z ile kayan)
  ctx.save();
  ctx.strokeStyle = "#a3e635";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let y = 0; y <= h; y += 2) {
    const x = w * 0.62 + Math.sin(y * 0.35 + z * 1.5) * 1.6;
    if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // Suda ince dalga çizgileri
  ctx.save();
  ctx.strokeStyle = "rgba(191,219,254,0.55)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 3; i++) {
    const wy = h * (0.25 + i * 0.22);
    const kay = Math.sin(z * 2 + i) * 2;
    ctx.beginPath();
    for (let x = w * 0.66; x <= w * 0.96; x += 2) {
      const yy = wy + Math.sin(x * 0.35 + z * 3 + i) * 1.2 + kay * 0.2;
      if (x === w * 0.66) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 2) Avcı
  const ax = w * 0.24;
  const ay = h * 0.80;
  const aboy = h * 0.62;
  if (typeof drawCharacter === "function" && typeof save !== "undefined") {
    const charKey = save.selectedChar;
    const costume = (save.selectedCostume || {})[charKey] || 0;
    drawCharacter(ctx, charKey, costume, ax, ay, aboy, 0, 0, 0, 0, "", null, null, null, typeof pozluSimge === "function" ? pozluSimge(charKey, costume) : null); // PZM1: paylaşım resminde pozlu
  } else {
    ctx.save();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(ax, ay - aboy * 0.55, aboy * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f2937";
    ctx.beginPath();
    ctx.ellipse(ax, ay - aboy * 0.15, aboy * 0.22, aboy * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tava açısı (zamanla)
  let tavaAci = -20 * Math.PI / 180; // dinlenme: 20° yukarı
  if (z >= 0.75 && z < 0.95) {
    const u = (z - 0.75) / 0.20;
    tavaAci = (-20 + (-60 - (-20)) * u) * Math.PI / 180;
  } else if (z >= 0.95 && z < 1.05) {
    const u = (z - 0.95) / 0.10;
    tavaAci = (-60 + (70 - (-60)) * u) * Math.PI / 180;
  } else if (z >= 1.05 && z < 1.4) {
    const u = (z - 1.05) / 0.35;
    tavaAci = (70 + (-20 - 70) * u) * Math.PI / 180;
  }
  const tx = w * 0.33;
  const ty = h * 0.55;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(tavaAci);
  if (typeof tavaSekilCiz === "function") tavaSekilCiz(ctx, 0.36);
  ctx.restore();

  // 3) Timsah
  const suX = w * 0.86;
  const suY = h * 0.62;
  const hedefX = w * 0.50;
  const hedefY = h * 0.60;
  let tmX = suX;
  let tmY = suY;
  let tmAgiz = 0;
  let tmGorunur = false;
  if (z < 0.85) {
    const k = z / 0.85;
    tmX = suX + (hedefX - suX) * k;
    tmY = suY + (hedefY - suY) * k;
    tmAgiz = 0.4 + 0.4 * Math.sin(z * 12);
    tmGorunur = true;
  } else if (z < 1.0) {
    tmX = hedefX;
    tmY = hedefY;
    tmAgiz = 0.4 + 0.4 * Math.sin(z * 12);
    tmGorunur = true;
  } else if (z < 1.9) {
    const k = Math.min(1, (z - 1.05) / 0.85);
    tmX = hedefX + (suX - hedefX) * k;
    tmY = hedefY + (suY - hedefY) * k;
    tmAgiz = 0;
    tmGorunur = true;
  }

  // TAV-B4: 3B timsah → 2B kareler → elle çizilmiş yedek
  if (tmGorunur) {
    // TAV-B4: az hareket ayarı
    const aeAz = (typeof aeAzHareket === "function" && aeAzHareket());
    // TAV-B4: ölçek (oyunda 1 iken ≈96 px geniş)
    const tmOlcek = (0.34 * w) / 96;
    // TAV-B4: yön / adım / ağız hesapları (konum/zaman aynen korunur)
    let tmA = Math.PI;
    let tmAdim = 0;
    let tmAgizDeger = 0.5;
    if (z < 1.0) {
      tmA = Math.PI;
      tmAdim = (z < 0.85) ? (z * 2.2) : (0.85 * 2.2);
      tmAgizDeger = (tmAgiz >= 0.6) ? 1 : 0.5;
    } else if (z < 1.05) {
      tmA = Math.PI;
      tmAdim = 0.85 * 2.2;
      tmAgizDeger = 1;
    } else if (z < 1.9) {
      tmA = 0;
      tmAdim = (z - 1.05) * 4;
      tmAgizDeger = 0.5;
    }
    if (aeAz) tmAdim = 0;

    // TAV-B4: 1) 3B timsah
    let tmCizildi = false;
    if (window.Hayvan3D && Hayvan3D.hazir && typeof Hayvan3D.timsah === "function") {
      try {
        tmCizildi = Hayvan3D.timsah(ctx, tmX, tmY, tmA, {
          adim: tmAdim,
          agiz: tmAgizDeger,
          atil: 0,
          olcek: tmOlcek
        }) === true;
      } catch (e) {
        tmCizildi = false;
      }
    }

    // TAV-B4: 2) 2B kareler (ChatGPT/3B kareler)
    if (!tmCizildi && typeof animHazir === "function" && typeof animCiz === "function") {
      const sola = (tmA > Math.PI / 2 || tmA < -Math.PI / 2);
      const s = tmOlcek;
      let ad = null;
      let kare = 1;
      const yuruN = animHazir("timsah-yuru");
      const durN = animHazir("timsah-dur");
      const yuruyor = (z < 0.85) || (z >= 1.05 && z < 1.9);
      if (yuruyor && yuruN) {
        ad = "timsah-yuru";
        kare = 1 + (Math.floor(tmAdim * 4) % yuruN);
      } else if (!yuruyor && durN) {
        ad = "timsah-dur";
        kare = 1;
      }
      if (ad) {
        ctx.save();
        ctx.translate(tmX, tmY);
        ctx.scale(sola ? -s : s, s);
        try {
          tmCizildi = animCiz(ctx, ad, kare, -48, -42, 96, 48, true) === true;
        } catch (e) {
          tmCizildi = false;
        }
        ctx.restore();
      }
    }

    // TAV-B4: 3) Son yedek: elle çizilmiş kafa
    if (!tmCizildi && typeof timsahKafa === "function") {
      ctx.save();
      ctx.translate(tmX, tmY);
      ctx.scale(-0.34, 0.34); // sola baksın
      timsahKafa(ctx, 0, tmAgiz);
      ctx.restore();
    }
  }

  // Dönen yıldızlar (kaçarken)
  if (z >= 1.05 && z < 1.9) {
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI + z * 5;
      const sx = tmX + Math.cos(a) * 8;
      const sy = tmY - 12 + Math.sin(a) * 3;
      yildizCiz(sx, sy, 2.2, 1.0, 5, "#facc15");
    }
  }

  // Konuşma balonu "!" (1.25-1.6)
  if (z >= 1.25 && z < 1.6) {
    const u = (z - 1.25) / 0.35;
    const alfa = u < 0.15 ? u / 0.15 : (u > 0.85 ? (1 - u) / 0.15 : 1);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alfa));
    const bx = tmX;
    const by = tmY - 20;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f2937";
    ctx.font = "800 6px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", bx, by + 0.5);
    ctx.restore();
  }

  // Suya dalış halkası (z >= 1.9, 0.4 sn)
  if (z >= 1.9 && z < 2.3) {
    const u = (z - 1.9) / 0.4;
    ctx.save();
    ctx.globalAlpha = 1 - u;
    ctx.strokeStyle = "#bfdbfe";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(suX, suY + 4, 4 + u * 10, 1.5 + u * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Vuruş efekti: çarpma yıldızı + "Bonk!" (z 1.0 civarı, 0.35 sn söner)
  if (z >= 1.0 && z < 1.35) {
    const u = (z - 1.0) / 0.35;
    const cx = hedefX;
    const cy = hedefY;
    ctx.save();
    ctx.globalAlpha = 1 - u;
    // 8 kollu yıldız
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(a) * 2, cy + Math.sin(a) * 2);
      ctx.lineTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
    }
    ctx.stroke();
    // "Bonk!" yazısı
    ctx.font = "800 7px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#000000";
    ctx.strokeText("Bonk!", cx, cy - 10);
    ctx.fillStyle = "#fde047";
    ctx.fillText("Bonk!", cx, cy - 10);
    ctx.restore();
  }

  // 4) Altınlar (z 1.0'da saçılır, sadece çimene)
  if (z >= 1.0 && z < 2.3) {
    const cx = hedefX;
    const cy = hedefY;
    const cimMaxX = w * 0.58;
    for (let i = 0; i < 10; i++) {
      // Belirlenimli açı/uzaklık (sol yarıya doğru)
      const a = Math.PI * (0.5 + ((i * 0.618034) % 1));
      const mesafe = 6 + ((i * 7) % 11) * 1.4;
      const hedefGx = (cx - 16) + Math.cos(a) * mesafe;
      const hedefGy = cy + Math.sin(a) * mesafe * 0.8 + 4;
      const gxHedef = Math.max(4, Math.min(hedefGx, cimMaxX - 2));
      const gyHedef = Math.max(h * 0.18, Math.min(hedefGy, h - 4));

      let gx;
      let gy;
      let alfa = 1;
      if (z < 1.35) {
        // Parabolik uçuş (0.35 sn)
        const u = (z - 1.0) / 0.35;
        gx = cx + (gxHedef - cx) * u;
        gy = cy + (gyHedef - cy) * u - Math.sin(u * Math.PI) * 8;
      } else if (z < 1.9) {
        gx = gxHedef;
        gy = gyHedef;
      } else {
        // Avcıya çekilme (0.4 sn)
        const u = Math.min(1, (z - 1.9) / 0.4);
        gx = gxHedef + (ax - gxHedef) * u;
        gy = gyHedef + (ay - aboy * 0.3 - gyHedef) * u;
        alfa = 1 - u;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, alfa);
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a16207";
      ctx.lineWidth = 1;
      ctx.stroke();
      // Parıltı noktası
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(gx - 0.6, gy - 0.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore(); // yuvarlak köşe kırpma sonu
}

// 8) Mağaza satırı
function tavaMagazaSatiri() {
  const item = document.createElement("div");
  item.className = "shop-item";
  item.style.border = "2px solid #fbbf24";
  item.style.boxShadow = "0 0 10px rgba(251,191,36,0.35)";

  const icon = document.createElement("div");
  icon.className = "item-icon";
  icon.style.width = "72px";
  const cv = document.createElement("canvas");
  cv.width = 144;
  cv.height = 96;
  cv.style.width = "72px";
  cv.style.height = "48px";
  cv.style.borderRadius = "8px";
  icon.appendChild(cv);
  item.appendChild(icon);

  const info = document.createElement("div");
  info.className = "item-info";
  info.innerHTML = `<div class="item-name">${t("🍳 Tava")} <span style="color:#fbbf24">${t("✨ Efsane")}</span></div><div class="item-desc">${t("Timsaha yaklaşınca avcın tavayı kendisi sallar: timsah viyaklayıp suya kaçar, 10 altın düşürür. Yalnız timsaha işler.")}</div>`;
  item.appendChild(info);

  const btn = document.createElement("button");
  if (save.tava) {
    btn.textContent = t("✓ Alındı");
    btn.disabled = true;
  } else {
    btn.textContent = "💰 " + TAVA.fiyat;
    btn.disabled = save.para < TAVA.fiyat;
    btn.onclick = () => {
      if (save.para < TAVA.fiyat) return;
      save.para -= TAVA.fiyat;
      save.tava = true;
      persistSave();
      if (typeof tavaSureliBitir === "function") tavaSureliBitir(true);
      refreshShop();
      efsaneKutlama();
      konfetiPatlat();
      showToast(t("✨ {ad} alındı!", { ad: t("🍳 Tava") }));
      audio.buy();
    };
  }
  item.appendChild(btn);

  if (save.tava && typeof akiPariltiEkle === "function") akiPariltiEkle(item);

  // Animasyon
  const ctx = cv.getContext("2d");
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  if (az) {
    ctx.save();
    ctx.scale(2, 2);
    tavaTanitimCiz(ctx, 72, 48, 1.1);
    ctx.restore();
  } else {
    const bas = performance.now();
    let bagli = false;
    const dongu = () => {
      if (!bagli) {
        if (cv.isConnected) bagli = true;
        else if (performance.now() - bas > 3000) return; // TAV1: belgeye hiç bağlanmayan tuvalde döngü sonsuza dek beklemesin
        else { requestAnimationFrame(dongu); return; }
      }
      if (!cv.isConnected) return;
      const ekranTava = document.getElementById("screen-shop"); // DNT-C-4: mağaza kapalıyken (Geri, oyun) görünmeyen tuval çizilmez
      if (ekranTava && !ekranTava.classList.contains("active")) { requestAnimationFrame(dongu); return; } // DNT-C-4: mağaza yeniden açılınca kaldığı yerden sürer
      const z = ((performance.now() - bas) / 1000) % TAVA_TANITIM_SURE;
      ctx.save();
      ctx.scale(2, 2);
      tavaTanitimCiz(ctx, 72, 48, z);
      ctx.restore();
      requestAnimationFrame(dongu);
    };
    requestAnimationFrame(dongu);
  }

  return item;
}
