/* ============================================================
   HAYALET AVCILARI — MİTRALYÖZ KULESİ (KUL1)
   Kullanıcı (19 Aralık 2026): "ileri bölümler biraz zorlaşıyor o bölümlerde bazı kolaylaştırıcı güçlü silahlar eklenebilir ...
   sabit kuleler olurdu kuleye veya mitralyöz gibi bir silaha geçip gelen hayaletleri hızlıca yok edebilir".
   - KULE.SEVIYE. bölümden (Dünya Turu'nda aynı sıradaki ülkeden) başlayarak haritada sabit mitralyöz kulesi durur (25. bölümden 2 tane).
     Yeri haritanın ortasına göre belirlenimlidir (odadaki herkes aynı yerde görür).
   - Avcı kulenin üstüne çıkınca kuleye geçer: kule en yakın hayalete çok hızlı ateş eder (avcının kendi silahı da atmaya devam eder).
     Binikken ısınır (enerjisi azalır) ve avcı vurulamaz (KUL2); KULE.SURE sn sonra avcı iner, kule KULE.BEKLEME sn soğur. Avcı inince ısı yavaşça düşer.
   - Boss'a bir binişte en çok boss canının KULE.BOSS_ORAN kadarı (boss savaşı kısalmasın).
   - Hasar totem.js'in totemVur yoluyla: tek kişilik/kurucu doğrudan, istemci mevcut "hit" olayıyla (yeni ağ alanı yok).
   - Görseller ChatGPT paftası KU01'den (kule-taban, kule-namlu, kule-namlu-sicak, kule-mermi, kule-alev, kule-simge); yoksa kod yedeği.
     Ses WebAudio ile üretilir (kredisiz). Rastgelelik yok.
   Sınama: test/kul1.test.mjs
   ============================================================ */

const KULE = {
  SEVIYE: 10, IKI_SEVIYE: 25,
  BINME: 34,          // px: avcı kule merkezine bu kadar yakınsa biner
  INME: 58,           // px: bu kadar uzaklaşınca iner
  ARALIK: 0.085,      // sn: iki atış arası
  MENZIL: 430,
  SURE: 9,            // sn: ısınmadan önce toplam ateş süresi
  SOGUMA: 0.05,       // inikken ısının saniyede düşen oranı (SURE'ye göre). KUL2: 0,35 idi; in-bin yaparak sürekli korunma olmasın
  BEKLEME: 22,        // sn: ısınınca soğuma
  HASAR: 0.6,         // avcı hasarının katı (en az 1)
  BOSS_ORAN: 0.08,
  MERMI_HIZ: 1500,
  YER: 30,
};

let _kul = null; // { anahtar, oyuncu, kuleler: [...], mermiler: [...] }

function kuleSayisi(lv) { return lv >= KULE.IKI_SEVIYE ? 2 : lv >= KULE.SEVIYE ? 1 : 0; }

function kuleAnahtar() {
  return `${game.level}|${game.worldW}|${game.worldH}|${game.walls ? game.walls.length : 0}`;
}

// Bölüm kurulunca (anahtar değişince) kuleleri haritanın ortasına göre yerleştirir
function kuleKur() {
  const mermiler = [];
  for (let i = 0; i < 24; i++) mermiler.push({ act: false, x0: 0, y0: 0, x1: 0, y1: 0, t: 0, dur: 0 });
  _kul = { anahtar: kuleAnahtar(), oyuncu: game.player, kuleler: [], mermiler, ipucu: false };
  const n = kuleSayisi(game.level || 0);
  if (!n || typeof totemYerBul !== "function") return _kul;
  const cx = game.worldW / 2, cy = game.worldH / 2;
  const adaylar = n === 1 ? [[cx, cy + 60]] : [[cx - game.worldW * 0.22, cy + 40], [cx + game.worldW * 0.22, cy + 40]];
  for (const [x, y] of adaylar) {
    const yer = totemYerBul(x, y, KULE.YER);
    if (!yer) continue;
    _kul.kuleler.push({ x: yer.x, y: yer.y, aci: -Math.PI / 4, isi: 0, bekle: 0, bekleMax: KULE.BEKLEME, binik: false, sayac: 0, alev: 0, tepme: 0,
      tt: { bossTavan: KULE.BOSS_ORAN, bossOran: 0, vurus: 0 }, atis: 0, sesSay: 0 });
  }
  return _kul;
}

function kuleDurum() {
  if (typeof game !== "object" || !game || !game.player) return null;
  if (!_kul || _kul.oyuncu !== game.player || _kul.anahtar !== kuleAnahtar()) kuleKur();
  return _kul;
}

function kuleBinik() {
  const S = _kul;
  return !!(S && S.oyuncu === game.player && S.kuleler.some((k) => k.binik));
}

// KUL2 (kullanıcı, 22 Ara 2026: "mitralyoze binince vurulamasın. Mitralyozun enerjisi bitene kadar vurulamasın."): enerji binikken
// ateş edilmese de azalır (sınırsız korunma olmasın); bitince avcı iner ve koruma kalkar. Kalan enerji güç sütununda görünür (YSG1).
function kuleEnerji() {
  const S = _kul;
  const k = S && S.oyuncu === game.player && !game.player.dead ? S.kuleler.find((x) => x.binik) : null;
  return k ? { kalan: Math.max(0, 1 - k.isi) * KULE.SURE, sure: KULE.SURE } : null;
}

// AVS2: kendi binik kulenin sırası ve namlu açısı (avci-sus.js oyuncu kaydının "sb" alanıyla arkadaşlara yollar)
function kuleBinikBilgi() {
  const S = _kul;
  if (!S || S.oyuncu !== game.player) return null;
  const i = S.kuleler.findIndex((k) => k.binik);
  return i < 0 ? null : { i, aci: S.kuleler[i].aci };
}
// AVS2: çevrimiçi arkadaş bu kuleye binmiş mi (kayıttaki kule sırası + kuleye yakınlık)
function kuleUzakBinen(k, i) {
  if (typeof online !== "object" || !online || !online.mode || !online.remotePlayers) return null;
  for (const uid in online.remotePlayers) {
    const rp = online.remotePlayers[uid];
    if (rp && !rp.dead && rp.kuleI === i && Number.isFinite(rp.x) && Math.hypot(rp.x - k.x, rp.y - k.y) < KULE.INME + 30) return rp;
  }
  return null;
}

function kuleGuncelle(dt) {
  if (!game.running || game.paused) return;
  const S = kuleDurum();
  if (!S) return;
  const P = game.player;
  if (S.kuleler.length && !S.ipucu) {
    S.ipucu = true;
    const n = Number(save.kuleIpucu) || 0;
    if (n < 3 && typeof showToast === "function") { showToast(t("🔫 Haritada mitralyöz kulesi var! Üstüne çık, hayaletleri tara!")); save.kuleIpucu = n + 1; if (typeof persistSave === "function") persistSave(); }
  }
  for (let ki = 0; ki < S.kuleler.length; ki++) {
    const k = S.kuleler[ki];
    // AVS2: arkadaş bu kuleye binmişse: namlusu onun açısına döner, görsel atış yapar (hasarı arkadaşın oyunu verir); sen binemezsin
    const uzak = k.binik ? null : kuleUzakBinen(k, ki);
    k.uzak = !!uzak;
    if (uzak) {
      let fark = uzak.kuleA - k.aci;
      while (fark > Math.PI) fark -= Math.PI * 2;
      while (fark < -Math.PI) fark += Math.PI * 2;
      k.aci += fark * Math.min(1, dt * 14);
      k.alev = Math.max(0, k.alev - dt); k.tepme = Math.max(0, k.tepme - dt * 10);
      k.sayac -= dt;
      if (k.sayac <= 0) { k.sayac += KULE.ARALIK * 1.5; kuleGorselAtis(k); }
      continue;
    }
    if (k.bekle > 0) { k.bekle = Math.max(0, k.bekle - dt); if (!k.bekle) k.isi = 0; }
    k.alev = Math.max(0, k.alev - dt);
    k.tepme = Math.max(0, k.tepme - dt * 10);
    const d = P && !P.dead ? Math.hypot(P.x - k.x, P.y - k.y) : 1e9;
    if (!k.binik && !k.bekle && d < KULE.BINME) {
      k.binik = true; k.tt.bossOran = 0; k.sayac = 0;
      if (typeof showToast === "function") showToast(t("🔫 Mitralyöze geçtin! Enerjisi bitene kadar vurulamazsın!"));
      kuleSes("bin");
      if (typeof navigator !== "undefined") navigator.vibrate?.(30);
    } else if (k.binik && (d > KULE.INME || (P && P.dead))) k.binik = false;
    if (!k.binik) { k.isi = Math.max(0, k.isi - dt * KULE.SOGUMA); continue; }
    // KUL2: enerji her durumda azalır; invuln çevrimiçi oyunda sunucuya ve kurucuya da gider (temas, mermi, lav, boss vuruşu)
    k.isi += dt / KULE.SURE;
    P.invuln = Math.max(P.invuln || 0, 0.3);
    if (k.isi >= 1) {
      k.isi = 1; k.binik = false; k.bekle = KULE.BEKLEME;
      if (typeof showToast === "function") showToast(t("🔥 Mitralyöz ısındı! {sn} sn soğuyacak.", { sn: KULE.BEKLEME }));
      kuleSes("isindi");
      continue;
    }
    // binik: en yakın hayalete dön ve ateş et
    const g = typeof totemEnYakin === "function" ? totemEnYakin(k.x, k.y - 14, KULE.MENZIL) : null;
    if (!g) continue;
    const hedefAci = Math.atan2(g.y - (k.y - 14), g.x - k.x);
    let fark = hedefAci - k.aci;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    k.aci += fark * Math.min(1, dt * 18);
    k.sayac -= dt;
    while (k.sayac <= 0) {
      k.sayac += KULE.ARALIK;
      kuleAtes(k, g);
      if (!(g.hp > 0) || game.ghosts.indexOf(g) < 0) break;
    }
  }
  for (const m of S.mermiler) if (m.act) { m.t += dt; if (m.t >= m.dur) m.act = false; }
}

// AVS2: arkadaşın kulesinde yalnız görüntü: namlu yönünde mermi izi ve ağız alevi (hasar yok)
function kuleGorselAtis(k) {
  const S = _kul, uzun = 46, nx = k.x + Math.cos(k.aci) * uzun, ny = k.y - 14 + Math.sin(k.aci) * uzun, d = KULE.MENZIL * 0.7;
  const m = S.mermiler.find((x) => !x.act);
  if (m) { m.act = true; m.x0 = nx; m.y0 = ny; m.x1 = nx + Math.cos(k.aci) * d; m.y1 = ny + Math.sin(k.aci) * d; m.t = 0; m.dur = d / KULE.MERMI_HIZ; }
  k.alev = 0.06; k.tepme = 1;
  if (k.sesSay++ % 4 === 0) kuleSes("ates");
}

function kuleAtes(k, g) {
  const S = _kul;
  const uzun = 46, nx = k.x + Math.cos(k.aci) * uzun, ny = k.y - 14 + Math.sin(k.aci) * uzun;
  const m = S.mermiler.find((x) => !x.act);
  if (m) { m.act = true; m.x0 = nx; m.y0 = ny; m.x1 = g.x; m.y1 = g.y; m.t = 0; m.dur = Math.max(0.05, Math.hypot(g.x - nx, g.y - ny) / KULE.MERMI_HIZ); }
  k.alev = 0.06; k.tepme = 1; k.atis++;
  const dmg = Math.max(1, ((game.player && game.player.damage) || 1) * KULE.HASAR);
  if (typeof totemVur === "function") totemVur(k.tt, g, dmg);
  if (k.sesSay++ % 2 === 0) kuleSes("ates");
}

// Sentez sesler: kısa "tak" (alçak kare dalga + gürültü), biniş "çık-çık", ısınma "fısss"
let _kulGurultu = null;
function kuleSes(tur) {
  if (typeof audio === "undefined" || !audio || !audio.enabled || !audio.ctx) return false;
  const ctx = audio.ctx, t0 = ctx.currentTime + 0.005;
  const v = (tur === "ates" ? 0.06 : 0.14) * (typeof audio._v === "function" ? audio._v("sfx") : 1);
  if (!_kulGurultu) {
    _kulGurultu = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const d = _kulGurultu.getChannelData(0); let s = 98765;
    for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
  }
  const cik = ctx.createGain(); cik.gain.value = v; cik.connect(ctx.destination);
  if (tur === "ates") {
    const o = ctx.createOscillator(), z = ctx.createGain();
    o.type = "square"; o.frequency.setValueAtTime(220, t0); o.frequency.exponentialRampToValueAtTime(90, t0 + 0.05);
    z.gain.setValueAtTime(1, t0); z.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
    o.connect(z); z.connect(cik); o.start(t0); o.stop(t0 + 0.07);
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = _kulGurultu; f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.8;
    ng.gain.setValueAtTime(0.8, t0); ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04);
    n.connect(f); f.connect(ng); ng.connect(cik); n.start(t0); n.stop(t0 + 0.05);
  } else if (tur === "bin") {
    [520, 780].forEach((fr, i) => {
      const o = ctx.createOscillator(), z = ctx.createGain(), b = t0 + i * 0.08;
      o.type = "triangle"; o.frequency.value = fr;
      z.gain.setValueAtTime(0.0001, b); z.gain.exponentialRampToValueAtTime(1, b + 0.01); z.gain.exponentialRampToValueAtTime(0.001, b + 0.1);
      o.connect(z); z.connect(cik); o.start(b); o.stop(b + 0.12);
    });
  } else {
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = _kulGurultu; f.type = "highpass"; f.frequency.value = 3000;
    ng.gain.setValueAtTime(0.9, t0); ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
    n.connect(f); f.connect(ng); ng.connect(cik); n.start(t0); n.stop(t0 + 0.4);
  }
  return true;
}

// ---- Çizim ----
function kuleZeminCiz(ctx) {
  const S = _kul;
  if (!S || S.oyuncu !== game.player) return;
  for (const k of S.kuleler) {
    if (typeof gorselKutuya === "function" && gorselKutuya(ctx, "kule-taban", k.x - 48, k.y - 44, 96, 80, true)) continue;
    // kod yedeği (resim yüklenemezse): kum torbası halkası
    ctx.save();
    ctx.fillStyle = "#c8b07a"; ctx.strokeStyle = "#5b4a2a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(k.x, k.y, 40, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6b7280"; ctx.beginPath(); ctx.ellipse(k.x, k.y - 4, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function kuleUstCiz(ctx) {
  const S = _kul;
  if (!S || S.oyuncu !== game.player) return;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const simdi = performance.now() / 1000;
  const gM = typeof gorsel === "function" ? gorsel("kule-mermi") : null;
  for (const m of S.mermiler) {
    if (!m.act) continue;
    const f = Math.min(1, m.t / m.dur), x = m.x0 + (m.x1 - m.x0) * f, y = m.y0 + (m.y1 - m.y0) * f, a = Math.atan2(m.y1 - m.y0, m.x1 - m.x0);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (gM) ctx.drawImage(gM, -16, -6, 32, 12);
    else { ctx.strokeStyle = "#bef264"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke(); }
    ctx.restore();
  }
  for (const k of S.kuleler) {
    const geri = az ? 0 : k.tepme * 3;
    const sicak = k.bekle > 0 || k.isi > 0.75;
    const gN = typeof gorsel === "function" ? gorsel(sicak ? "kule-namlu-sicak" : "kule-namlu") || gorsel("kule-namlu") : null;
    ctx.save();
    ctx.translate(k.x, k.y - 14); ctx.rotate(k.aci); ctx.translate(-geri, 0);
    if (gN) { const w = 84, h = w * gN.naturalHeight / gN.naturalWidth; ctx.drawImage(gN, -w * 0.45, -h / 2, w, h); }
    else {
      ctx.fillStyle = sicak ? "#f97316" : "#374151"; ctx.strokeStyle = "#111827"; ctx.lineWidth = 2;
      ctx.fillRect(-10, -6, 50, 12); ctx.strokeRect(-10, -6, 50, 12);
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (k.alev > 0) {
      const gA = typeof gorsel === "function" ? gorsel("kule-alev") : null;
      if (gA) ctx.drawImage(gA, 46, -14, 28, 28);
      else { ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(54, 0, 8, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    // ısı çubuğu (binikken) ya da soğuma halkası; boşta hazırken üstünde zıplayan simge
    if (k.binik || (k.isi > 0 && !k.bekle)) {
      const w = 56;
      ctx.save();
      ctx.fillStyle = "rgba(15,10,30,0.7)"; ctx.fillRect(k.x - w / 2, k.y + 30, w, 7);
      ctx.fillStyle = k.isi > 0.75 ? "#ef4444" : k.isi > 0.45 ? "#f59e0b" : "#4ade80";
      ctx.fillRect(k.x - w / 2 + 1, k.y + 31, (w - 2) * Math.min(1, k.isi), 5);
      ctx.restore();
    } else if (k.bekle > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(k.x, k.y - 62, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(k.x, k.y - 62, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k.bekle / k.bekleMax)); ctx.stroke();
      ctx.fillStyle = "white"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(Math.ceil(k.bekle)), k.x, k.y - 62);
      ctx.restore();
    } else if (!k.uzak) { // AVS2: arkadaş binikken üstte simge yok
      const zip = az ? 0 : Math.sin(simdi * 4) * 5;
      if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, "kule-simge", k.x - 18, k.y - 92 + zip, 36, 36))) {
        ctx.save(); ctx.fillStyle = "#fde047"; ctx.beginPath();
        ctx.moveTo(k.x - 9, k.y - 76 + zip); ctx.lineTo(k.x + 9, k.y - 76 + zip); ctx.lineTo(k.x, k.y - 64 + zip); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
  }
}
