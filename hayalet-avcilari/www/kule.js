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
   - KUL3 (kullanıcının onayladığı tasarım, 22-23 Ara 2026): dört tip. Mitralyöz tek hedefi tarar; Top 1,5 sn'de bir gülle atar, düştüğü
     yerdekilere vurup dağıtır; Saçma yelpaze gibi 5 mermi, kısa menzil; Buz sürekli püskürtür, az hasar, yavaşlatır. Tip bölümden
     bölüme değişir (kuleTipi: belirlenimli, odadaki herkes aynı tipi görür); iki kuleli bölümde ikisi farklıdır.
     Çevrimiçi: Top dağıtması kurucuda hayaletItmeUygula, istemcide areaDmg (r = BOMBA_R, hasar yok denecek kadar az); Buz yavaşlatması
     sunucuya kalkan totemi iletisiyle gider (totem.js totemKalkanBilgi → kuleBuzBilgi); yeni ağ alanı yok.
   Sınama: test/kul1.test.mjs, test/kul3.test.mjs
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

const KULE_TIP_SIRA = ["mitralyoz", "top", "sacma", "buz"];
const KULE_TIP = {
  mitralyoz: { ad: t("Mitralyöz"), ikon: "🔫", on: "kule", aralik: KULE.ARALIK, menzil: KULE.MENZIL, hasar: KULE.HASAR, enAz: 1 },
  top:   { ad: t("Top Kulesi"), ikon: "💥", on: "kule-top", aralik: 1.5, menzil: 340, hasar: 6, enAz: 6, alan: 120, ucus: 0.4 },
  sacma: { ad: t("Saçma Kulesi"), ikon: "🎆", on: "kule-sacma", aralik: 0.5, menzil: 250, hasar: 1.2, enAz: 1, mermi: 5, yay: 0.7, en: 26 },
  buz:   { ad: t("Buz Kulesi"), ikon: "❄️", on: "kule-buz", aralik: 0.25, eksen: 0.57, menzil: 280, hasar: 0.4, enAz: 0.4, yay: 0.8, yavas: 0.5, yavasMs: 700 },
};
// Bölümün kule tipi: 10. bölümde Mitralyöz, sonra sırayla; ikinci kule her zaman başka tiptir
function kuleTipi(lv, sira) {
  const a = Math.max(0, (lv || 0) - KULE.SEVIYE), i = a % 4;
  return KULE_TIP_SIRA[sira ? (i + 1 + Math.floor(a / 4) % 3) % 4 : i];
}

let _kul = null; // { anahtar, oyuncu, kuleler: [...], mermiler: [...] }

function kuleSayisi(lv) { return lv >= KULE.IKI_SEVIYE ? 2 : lv >= KULE.SEVIYE ? 1 : 0; }

function kuleAnahtar() {
  return `${game.level}|${game.worldW}|${game.worldH}|${game.walls ? game.walls.length : 0}`;
}

// Bölüm kurulunca (anahtar değişince) kuleleri haritanın ortasına göre yerleştirir
function kuleKur() {
  const mermiler = [];
  for (let i = 0; i < 40; i++) mermiler.push({ act: false, x0: 0, y0: 0, x1: 0, y1: 0, t: 0, dur: 0, tip: "mitralyoz", k: null });
  _kul = { anahtar: kuleAnahtar(), oyuncu: game.player, kuleler: [], mermiler, ipucu: false };
  const n = kuleSayisi(game.level || 0);
  if (!n || typeof totemYerBul !== "function") return _kul;
  const cx = game.worldW / 2, cy = game.worldH / 2;
  const adaylar = n === 1 ? [[cx, cy + 60]] : [[cx - game.worldW * 0.22, cy + 40], [cx + game.worldW * 0.22, cy + 40]];
  for (let ai = 0; ai < adaylar.length; ai++) {
    const [x, y] = adaylar[ai];
    const yer = totemYerBul(x, y, KULE.YER, null, { en: 56, boy: 52 }) || totemYerBul(x, y, KULE.YER);
    if (!yer) continue;
    _kul.kuleler.push({ tip: kuleTipi(game.level, ai), x: yer.x, y: yer.y, aci: -Math.PI / 4, isi: 0, bekle: 0, bekleMax: KULE.BEKLEME, binik: false, sayac: 0, alev: 0, tepme: 0,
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
  return k ? { kalan: Math.max(0, 1 - k.isi) * KULE.SURE, sure: KULE.SURE, tip: k.tip } : null;
}

// KUL3: Buz kulesi ateş ederken sunucudaki hayaletler de yavaşlar (kalkan totemiyle aynı ileti; totem.js totemKalkanBilgi)
function kuleBuzBilgi() {
  const S = _kul;
  if (!S || S.oyuncu !== game.player || game.player.dead) return null;
  const k = S.kuleler.find((x) => x.binik && x.tip === "buz" && x.buzKalan > 0);
  return k ? { x: k.x, y: k.y, aura: KULE_TIP.buz.menzil, kalan: 1 } : null;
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
    const k = S.kuleler[ki], T = KULE_TIP[k.tip];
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
      if (k.sayac <= 0) { k.sayac += k.tip === "mitralyoz" ? T.aralik * 1.5 : T.aralik; kuleGorselAtis(k); }
      continue;
    }
    if (k.bekle > 0) { k.bekle = Math.max(0, k.bekle - dt); if (!k.bekle) k.isi = 0; }
    k.alev = Math.max(0, k.alev - dt);
    k.tepme = Math.max(0, k.tepme - dt * 10);
    k.buzKalan = Math.max(0, (k.buzKalan || 0) - dt);
    const d = P && !P.dead ? Math.hypot(P.x - k.x, P.y - k.y) : 1e9;
    if (!k.binik && !k.bekle && d < KULE.BINME) {
      k.binik = true; k.tt.bossOran = 0; k.sayac = 0;
      if (typeof showToast === "function") showToast(k.tip === "mitralyoz" ? t("🔫 Mitralyöze geçtin! Enerjisi bitene kadar vurulamazsın!") : T.ikon + " " + t("{ad}: enerjisi bitene kadar vurulamazsın!", { ad: T.ad }));
      kuleSes("bin");
      if (typeof navigator !== "undefined") navigator.vibrate?.(30);
    } else if (k.binik && (d > KULE.INME || (P && P.dead))) k.binik = false;
    if (!k.binik) { k.isi = Math.max(0, k.isi - dt * KULE.SOGUMA); continue; }
    // KUL2: enerji her durumda azalır; invuln çevrimiçi oyunda sunucuya ve kurucuya da gider (temas, mermi, lav, boss vuruşu)
    k.isi += dt / KULE.SURE;
    P.invuln = Math.max(P.invuln || 0, 0.3);
    if (k.isi >= 1) {
      k.isi = 1; k.binik = false; k.bekle = KULE.BEKLEME;
      if (typeof showToast === "function") showToast(k.tip === "mitralyoz" ? t("🔥 Mitralyöz ısındı! {sn} sn soğuyacak.", { sn: KULE.BEKLEME })
        : k.tip === "buz" ? t("🧊 Buz Kulesi dondu! {sn} sn çözülecek.", { sn: KULE.BEKLEME }) : t("🔥 {ad} ısındı! {sn} sn soğuyacak.", { ad: T.ad, sn: KULE.BEKLEME }));
      kuleSes("isindi");
      continue;
    }
    // binik: en yakın hayalete dön ve ateş et
    const g = typeof totemEnYakin === "function" ? totemEnYakin(k.x, k.y - 14, T.menzil, null, null, null, k.tip !== "top") : null; // ENG1: gülle yay çizer, engeli aşar
    if (!g) { k.sayac = Math.max(0, k.sayac - dt); continue; } // hedef yokken de yeniden dolar
    const hedefAci = Math.atan2(g.y - (k.y - 14), g.x - k.x);
    let fark = hedefAci - k.aci;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    k.aci += fark * Math.min(1, dt * 18);
    k.sayac -= dt;
    while (k.sayac <= 0) {
      k.sayac += T.aralik;
      kuleAtes(k, g);
      if (!(g.hp > 0) || game.ghosts.indexOf(g) < 0) break;
    }
  }
  for (const m of S.mermiler) if (m.act) { m.t += dt; if (m.t >= m.dur) { m.act = false; if (m.tip === "top") kuleGullePatla(m); } }
}

// KUL3: mermi havuzundan bir görsel mermi
function kuleMermi(k, x1, y1, dur, sahip) {
  const m = _kul.mermiler.find((x) => !x.act);
  if (!m) return null;
  const uzun = 46;
  m.act = true; m.tip = k.tip; m.k = sahip ? k : null; m.t = 0; m.dur = dur;
  m.x0 = k.x + Math.cos(k.aci) * uzun; m.y0 = k.y - 14 + Math.sin(k.aci) * uzun; m.x1 = x1; m.y1 = y1;
  return m;
}
function kuleAciFark(a, b) { let f = a - b; while (f > Math.PI) f -= Math.PI * 2; while (f < -Math.PI) f += Math.PI * 2; return f; }
function kuleHasar(T) { return Math.max(T.enAz, ((game.player && game.player.damage) || 1) * T.hasar); }

// Top: gülle düştüğü yerdeki bütün hayaletlere vurur ve onları dağıtır. m.k yoksa (arkadaşın güllesi) yalnız görüntü.
function kuleGullePatla(m) {
  const T = KULE_TIP.top, x = m.x1, y = m.y1;
  game.effects.push({ type: "boom", x, y, r: 0, rMax: T.alan, life: 0.4, maxLife: 0.4 });
  if (!m.k) return;
  const dmg = kuleHasar(T);
  for (const g of game.ghosts.slice()) if (totemHedefMi(g) && Math.hypot(g.x - x, g.y - y) < T.alan + (g.r || 0) * 0.5) totemVur(m.k.tt, g, dmg);
  if (online.mode === "client") online.pendingEvents.push({ type: "areaDmg", x: Math.round(x), y: Math.round(y), r: BOMBA_R, dmg: 0.01, by: online.uid });
  else if (typeof hayaletItmeUygula === "function") hayaletItmeUygula(x, y, T.alan, "bomba");
}

function kuleYolAcik(k, g) { return typeof atisYoluAcik !== "function" || atisYoluAcik(k.x, k.y - 14, g); } // ENG1

// Saçma: yelpazedeki her mermi kendi yolundaki ilk hayalete vurur
function kuleSacmaAt(k, vur) {
  const T = KULE_TIP.sacma, dmg = kuleHasar(T);
  for (let i = 0; i < T.mermi; i++) {
    const a = k.aci + T.yay * (i / (T.mermi - 1) - 0.5), c = Math.cos(a), s = Math.sin(a);
    let en = null, enB = T.menzil;
    if (vur) for (const g of game.ghosts) {
      if (!totemHedefMi(g)) continue;
      const dx = g.x - k.x, dy = g.y - (k.y - 14), b = dx * c + dy * s;
      if (b > 0 && b < enB && Math.abs(dy * c - dx * s) < T.en && kuleYolAcik(k, g)) { enB = b; en = g; }
    }
    kuleMermi(k, k.x + c * enB, k.y - 14 + s * enB, Math.max(0.05, (enB - 46) / 900), false);
    if (en) totemVur(k.tt, en, dmg);
  }
}

// Buz: konideki bütün hayaletler az hasar alır ve yavaşlar (game.js hayalet hareketi: _kuleBuzSon)
function kuleBuzPuskurt(k, vur) {
  const T = KULE_TIP.buz, sap = (((k.atis * 7) % 5) / 4 - 0.5) * T.yay * 0.7;
  for (const s of [sap, -sap * 0.5]) kuleMermi(k, k.x + Math.cos(k.aci + s) * T.menzil, k.y - 14 + Math.sin(k.aci + s) * T.menzil, 0.55, false);
  if (!vur) return;
  k.buzKalan = 0.6;
  const dmg = kuleHasar(T), son = performance.now() + T.yavasMs;
  for (const g of game.ghosts.slice()) {
    if (!totemHedefMi(g)) continue;
    const dx = g.x - k.x, dy = g.y - (k.y - 14);
    if (Math.hypot(dx, dy) > T.menzil || Math.abs(kuleAciFark(Math.atan2(dy, dx), k.aci)) > T.yay / 2 || !kuleYolAcik(k, g)) continue;
    g._kuleBuzSon = son;
    totemVur(k.tt, g, dmg);
  }
}

// AVS2: arkadaşın kulesinde yalnız görüntü: namlu yönünde mermi izi ve ağız alevi (hasar yok)
function kuleGorselAtis(k) {
  if (k.tip !== "mitralyoz") {
    const T = KULE_TIP[k.tip], d = T.menzil * 0.7;
    k.atis++; k.alev = 0.06; k.tepme = 1;
    if (k.tip === "top") kuleMermi(k, k.x + Math.cos(k.aci) * d, k.y - 14 + Math.sin(k.aci) * d, T.ucus, false);
    else if (k.tip === "sacma") kuleSacmaAt(k, false);
    else kuleBuzPuskurt(k, false);
    if (k.tip !== "buz" || k.sesSay++ % 3 === 0) kuleSes(k.tip);
    return;
  }
  const S = _kul, uzun = 46, nx = k.x + Math.cos(k.aci) * uzun, ny = k.y - 14 + Math.sin(k.aci) * uzun, d = KULE.MENZIL * 0.7;
  const m = S.mermiler.find((x) => !x.act);
  if (m) { m.act = true; m.tip = "mitralyoz"; m.k = null; m.x0 = nx; m.y0 = ny; m.x1 = nx + Math.cos(k.aci) * d; m.y1 = ny + Math.sin(k.aci) * d; m.t = 0; m.dur = d / KULE.MERMI_HIZ; }
  k.alev = 0.06; k.tepme = 1;
  if (k.sesSay++ % 4 === 0) kuleSes("ates");
}

function kuleAtes(k, g) {
  if (k.tip !== "mitralyoz") {
    k.atis++; k.alev = 0.06; k.tepme = 1;
    if (k.tip === "top") kuleMermi(k, g.x, g.y, KULE_TIP.top.ucus, true);
    else if (k.tip === "sacma") kuleSacmaAt(k, true);
    else kuleBuzPuskurt(k, true);
    if (k.tip !== "buz" || k.sesSay++ % 3 === 0) kuleSes(k.tip);
    return;
  }
  const S = _kul;
  const uzun = 46, nx = k.x + Math.cos(k.aci) * uzun, ny = k.y - 14 + Math.sin(k.aci) * uzun;
  const m = S.mermiler.find((x) => !x.act);
  if (m) { m.act = true; m.tip = "mitralyoz"; m.k = null; m.x0 = nx; m.y0 = ny; m.x1 = g.x; m.y1 = g.y; m.t = 0; m.dur = Math.max(0.05, Math.hypot(g.x - nx, g.y - ny) / KULE.MERMI_HIZ); }
  k.alev = 0.06; k.tepme = 1; k.atis++;
  const dmg = Math.max(1, ((game.player && game.player.damage) || 1) * KULE.HASAR);
  if (typeof totemVur === "function") totemVur(k.tt, g, dmg);
  if (k.sesSay++ % 2 === 0) kuleSes("ates");
}

// Sentez sesler: kısa "tak" (alçak kare dalga + gürültü), biniş "çık-çık", ısınma "fısss"
let _kulGurultu = null;
// KUL3: Top, Saçma ve Buz atışları ElevenLabs kaydı (sfx/oyun/kule<Tip>-1.m4a; araclar/ses_uret_kule.py); kayıt gelene dek kısa "tak"
const KULE_KAYIT = { top: ["kuleTop", 0.8], sacma: ["kuleSacma", 0.55], buz: ["kuleBuz", 0.4] };
const _kulKayit = {};
function kuleKayitCal(tur) {
  const [ad, duzey] = KULE_KAYIT[tur], ctx = audio.ctx, v = _kulKayit[ad];
  if (v && typeof v === "object") {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    g.gain.value = duzey * (typeof audio._v === "function" ? audio._v("sfx") : 1);
    src.buffer = v; src.connect(g); g.connect(ctx.destination); src.start();
    return true;
  }
  if (!v) {
    _kulKayit[ad] = "yukleniyor";
    fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((ab) => ctx.decodeAudioData(ab)).then((buf) => { _kulKayit[ad] = buf; }).catch(() => { _kulKayit[ad] = "yok"; });
  }
  return false;
}
function kuleSes(tur) {
  if (typeof audio === "undefined" || !audio || !audio.enabled || !audio.ctx) return false;
  if (KULE_KAYIT[tur]) { if (kuleKayitCal(tur)) return true; tur = "ates"; }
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
    if (m.tip === "top" || m.tip === "buz") { // KUL3: yay çizen gülle; büyüyüp sönen buz pufu
      const top = m.tip === "top", gP = typeof gorsel === "function" ? gorsel(top ? "kule-gulle" : "kule-buz-puf") : null;
      const boy = top ? 30 + Math.sin(f * Math.PI) * 10 : 18 + f * 46, yuk = top && !az ? Math.sin(f * Math.PI) * 46 : 0;
      ctx.save(); ctx.translate(x, y - yuk); ctx.rotate(az ? 0 : f * (top ? 7 : 2.4));
      if (!top) ctx.globalAlpha = 0.85 * Math.min(1, (1 - f) * 2);
      if (gP) ctx.drawImage(gP, -boy / 2, -boy / 2, boy, boy * gP.naturalHeight / gP.naturalWidth);
      else { ctx.fillStyle = top ? "#f97316" : "#bae6fd"; ctx.beginPath(); ctx.arc(0, 0, boy / 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      continue;
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (gM) ctx.drawImage(gM, -16, -6, 32, 12);
    else { ctx.strokeStyle = "#bef264"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke(); }
    ctx.restore();
  }
  for (const k of S.kuleler) {
    const geri = az ? 0 : k.tepme * 3;
    const sicak = k.bekle > 0 || k.isi > 0.75;
    const on = KULE_TIP[k.tip].on;
    const gN = typeof gorsel === "function" ? gorsel(on + (sicak ? "-namlu-sicak" : "-namlu")) || gorsel(on + "-namlu") || gorsel("kule-namlu") : null;
    ctx.save();
    ctx.translate(k.x, k.y - 14); ctx.rotate(k.aci); ctx.translate(-geri, 0);
    if (gN) { const w = 84, h = w * gN.naturalHeight / gN.naturalWidth; ctx.drawImage(gN, -w * 0.45, -h * (KULE_TIP[k.tip].eksen || 0.5), w, h); }
    else {
      ctx.fillStyle = sicak ? "#f97316" : "#374151"; ctx.strokeStyle = "#111827"; ctx.lineWidth = 2;
      ctx.fillRect(-10, -6, 50, 12); ctx.strokeRect(-10, -6, 50, 12);
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (k.alev > 0 && k.tip !== "buz") {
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
      if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, KULE_TIP[k.tip].on + "-simge", k.x - 18, k.y - 92 + zip, 36, 36))) {
        ctx.save(); ctx.fillStyle = "#fde047"; ctx.beginPath();
        ctx.moveTo(k.x - 9, k.y - 76 + zip); ctx.lineTo(k.x + 9, k.y - 76 + zip); ctx.lineTo(k.x, k.y - 64 + zip); ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
  }
}
