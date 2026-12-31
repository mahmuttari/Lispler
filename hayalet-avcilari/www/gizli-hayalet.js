/* ============================================================
   HAYALET AVCILARI — GİZLİ HAYALET (GZH1)
   Kullanıcı (20 Aralık 2026): "Hayalet olma sırası ... iyi fikir, kendi karakteri otomatik oynamalı o halde".
   Tasarım (kullanıcı onayı 20 Ara 19:01, "Güzel sorun yok"):
   - Yalnız çevrimiçi, en az 2 oyuncu, 2. bölümden başlayarak her bölümde bir oyuncu gizlice hayalet olur. Seçim
     belirlenimlidir (oda kodu + bölüm no + sıralı oyuncu listesi): her cihaz aynı kişiyi bulur, ağdan seçim gitmez.
     Sıra bölümden bölüme kayar, herkese gelir.
   - Hayalet olan oyuncu joystick/klavyeyle sıradan hayaletlere benzeyen bir hayaleti yönetir (duvardan geçer). Kamera
     hayaleti izler. Avcısını o bölümde yapay zekâ yürütür (hayaletlerden kaçar, menzile girer, otomatik ateş zaten var).
   - Hayalet bir avcıya dokununca avcı 2 sn korkudan donar, 5 parası hayalete geçer. Can götürmez.
   - Avcıların mermisi hayaleti vurur (3 can). Canı bitince kaybolur, 3 sn sonra uzakta yeniden çıkar, 5 para kaybeder.
   - Bölüm bitince (game.level değişince) 8 sn "Hayalet kimdi?" tahmini, sonra açıklama. Doğru bilen 20 para alır.
   Ağ: oyuncunun kendi kaydına gh metni (Firebase kuralı: rooms/$id/players/$uid/gh, metin ≤ 160):
     bolum|rol(H/A)|x|y|gizli|korkuttugu|korkutSira|korkutulanUid|vurusSira|tahminBolum|tahminUid|can
   Hayaletin konumunu ve korkutma olayını hayalet yazar; vuruşları ve tahmini avcılar yazar. Kural yayında değilse yazım
   reddedilir, 30 sn denenmez (oyun etkilenmez).
   game.js kancaları: update (gizliGirdi, gizliHedef, gizliMermiKontrol), render (gzhCiz), kameraGuncelle
   (gizliKameraHedef), nearestGhost/gorunurPencereDisi (gizliAvciKamera), kaydimiGonder (gizliGonder),
   uzakOyunculariGuncelle (gizliUzakGeldi).
   ============================================================
   Oyun modu (kullanıcı, 20 Ara 2026: "Bu gizli hayalet olayı oyun modu olsun. Açıkken çalışsın, kapalıyken
   çalışmasın."): odada rooms/$id/gzh (true/false). Kurucu lobide açar ya da kapatır, varsayılan kapalı. Kapalıyken
   kimse hayalet seçilmez. Lobi düğmesi #lobby-gzh-btn (gzhLobiYaz, gzhModDegistir), dinleyici gzhOdaDinle.
   Saklanma (kullanıcı, 21 Ara 2026: "gizli hayalet bütün nesnelerin içinde saklanabilsin, istediğinde oradan çıksın.
   Böylece hemen vurulmamış olur."): hayalet bir engelin (kaya, ağaç, ev; game.walls'taki iç engeller) içindeyken ya da
   kıyısındayken 🫥 düğmesi (ya da Q) ile saklanır. Saklıyken avcılar onu görmez ve vuramaz, o da kıpırdamaz, korkutamaz.
   Düğmeye yeniden basınca (ya da Q, ya da joystick) çıkar. Ağda gh'nin "gizli" alanı 2 olur (kural değişmez).
 */

const GZH = {
  MIN_BOLUM: 2, HIZ: 250 * SBT.hizOran, R: 22, KORKUT_R: 50, KORKUT_ARA: 4000, KORKUT_GENEL_ARA: 700, DONMA: 2000,
  KORKUT_PARA: 5, CAN: 3, CANLAN: 3000, CANLAN_PARA: 5, TAHMIN_MS: 8000, ACIKLAMA_MS: 4500, ODUL: 20,
  YAZ_ARA: 90, BEKLET: 30000, DOGUS_UZAK: 420, SAKLAN_PAY: 34, CIKIS_KORUMA: 600,
};

const gzh = {
  bolum: 0, hayaletUid: null, hayaletAd: "", ben: false,
  x: 0, y: 0, vx: 0, vy: 0, gizli: 0, sakli: 0, sakliBitis: 0, sakliNesne: null, can: GZH.CAN, canlanAn: 0, korkut: 0, kq: 0, kh: "", sonKorkut: {}, sonKorkutGenel: 0,
  vq: 0, tb: 0, tu: "", uzak: {}, korkuldu: {}, vurusGoruldu: {},
  sonYaz: 0, sonDeger: null, yolda: false, beklet: 0,
  ai: { vx: 0, vy: 0, yan: 1, yanDegis: 0, kacisAci: 0, kacisBitis: 0, izX: 0, izY: 0, izAn: 0 },
  vekil: null, avciKam: { x: 0, y: 0 }, tahmin: null, kolTop: null,
};

function gzhHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function gzhCevrimici() {
  return !!(typeof online !== "undefined" && online.mode && online.roomId && online.uid && game.running && game.player);
}

function gzhModAcik() {
  return !!(typeof online !== "undefined" && online.cachedRoom && online.cachedRoom.gzh === true);
}

// Lobi: kurucu için açma-kapama düğmesi, öbürleri için durum
function gzhLobiYaz() {
  const d = document.getElementById("lobby-gzh-btn");
  if (!d || typeof online === "undefined" || !online.cachedRoom) return;
  const acik = gzhModAcik();
  d.textContent = "👻 " + t("Gizli Hayalet modu") + ": " + (acik ? t("AÇIK") : t("KAPALI"));
  d.classList.toggle("gzh-acik", acik);
  d.disabled = !online.isHost;
  d.title = online.isHost ? t("Açıkken 2. bölümden başlayarak her bölüm bir oyuncu gizlice hayalet olur") : t("Modu kurucu seçer");
}

async function gzhModDegistir() {
  if (typeof online === "undefined" || !online.isHost || !online.roomId || !online.cachedRoom) return;
  const yeni = !gzhModAcik();
  online.cachedRoom.gzh = yeni; gzhLobiYaz();
  const ok = await rtdb.patch(`rooms/${online.roomId}`, { gzh: yeni });
  if (!ok) { online.cachedRoom.gzh = !yeni; gzhLobiYaz(); setOnlineStatus(t("Gizli Hayalet modu şu an değiştirilemedi")); }
}

function gzhOdaDinle(yol) {
  if (typeof odaDinle !== "function") return;
  odaDinle(`${yol}/gzh`, (v) => {
    if (!online.cachedRoom) return;
    online.cachedRoom.gzh = v === true;
    gzhLobiYaz();
  });
}

function gzhOyuncular() {
  return [online.uid].concat(Object.keys(online.remotePlayers || {})).filter((u, i, a) => u && a.indexOf(u) === i).sort();
}

function gzhAd(uid) {
  if (uid === online.uid) return (typeof save !== "undefined" && save.playerName) || t("Sen");
  const rp = online.remotePlayers && online.remotePlayers[uid];
  return (rp && rp.name) || t("Bir oyuncu");
}

function gzhSifirla() {
  gzh.bolum = 0; gzh.hayaletUid = null; gzh.ben = false; gzh.uzak = {}; gzh.korkuldu = {}; gzh.vurusGoruldu = {};
  gzh.tb = 0; gzh.tu = ""; gzh.vq = 0; gzh.sakli = 0; gzh.sakliNesne = null;
  gzhRozetGoster(false);
}

// GZD1: odadan çıkınca / oda kapanınca rozet, tahmin paneli ve sayacı menüde kalmasın; uzak durum sonraki oyuna taşınmasın
function gzhKapat() {
  gzhSifirla();
  clearInterval(gzh._tahminZ);
  for (const id of ["gzh-tahmin", "gzh-afis"]) { const el = document.getElementById(id); if (el) el.style.display = "none"; }
}

// Bölüm değişimi: önceki turun tahmini açılır, yeni tur kurulur
function gzhTur(now) {
  if (!gzhCevrimici()) { if (gzh.bolum) gzhSifirla(); return; }
  if (game.level === gzh.bolum) return;
  const eski = gzh.bolum, eskiHayalet = gzh.hayaletUid, eskiAd = gzh.hayaletAd, eskiKorkut = gzhKorkutSayisi(eskiHayalet);
  gzh.bolum = game.level;
  if (eski && eskiHayalet && game.level > eski) gzhTahminBaslat(eski, eskiHayalet, eskiAd, eskiKorkut);
  const liste = gzhOyuncular();
  gzh.hayaletUid = null; gzh.ben = false; gzh.sakli = 0; gzh.vq = 0; gzh.korkuldu = {}; gzh.vurusGoruldu = {};
  if (gzhModAcik() && liste.length >= 2 && game.level >= GZH.MIN_BOLUM && !game.dunyaTuruBekle) {
    const i = (game.level * 7 + gzhHash(String(online.roomId))) % liste.length;
    gzh.hayaletUid = liste[i];
    gzh.hayaletAd = gzhAd(gzh.hayaletUid);
    gzh.ben = gzh.hayaletUid === online.uid;
  }
  if (gzh.ben) {
    const p = game.player, a = (gzhHash(online.roomId + ":" + game.level) % 628) / 100;
    gzh.x = Math.max(60, Math.min(game.worldW - 60, p.x + Math.cos(a) * GZH.DOGUS_UZAK));
    gzh.y = Math.max(60, Math.min(game.worldH - 60, p.y + Math.sin(a) * GZH.DOGUS_UZAK));
    gzh.gizli = 0; gzh.sakli = 0; gzh.sakliNesne = null; gzh.can = GZH.CAN; gzh.korkut = 0; gzh.sonKorkut = {};
    gzhAfis("🤫 " + t("Bu bölüm SEN gizli hayaletsin!"), t("Arkadaşlarına dokun, korkut. Bir nesnenin içine girip 🫥 ile saklanabilirsin. Kimseye söyleme!"), 4200);
    gzhSes("gzhBasla");
  } else if (gzh.hayaletUid) {
    gzhAfis("👀 " + t("Aranızda gizli bir hayalet var!"), t("Bölüm sonunda kim olduğunu tahmin et."), 3200);
    gzhSes("gzhBasla");
  }
  gzhRozetGoster(gzh.ben);
  if (gzh.ben) gzhRozetYaz();
}

function gzhKorkutSayisi(uid) {
  if (!uid) return 0;
  if (uid === online.uid) return gzh.korkut;
  const u = gzh.uzak[uid];
  return u ? u.ks : 0;
}

// ---- Hayaletin kendi cihazı ----------------------------------------------------------------------------------------
// update() oyuncu girdisini okuduktan hemen sonra çağırır. Hayaletsem girdi hayaleti yürütür, avcıya yapay zekâ yönü döner.
function gizliGirdi(dirX, dirY, dt, now) {
  gzhTur(now);
  if (!gzh.ben) return null;
  if (gzh.gizli) {
    if (now >= gzh.canlanAn) gzhCanlan();
  } else if (gzh.sakli) {
    // Saklıyken kıpırdamaz; joystick bir an tam itilirse (0,6 sn sonra) çıkar
    if (Math.hypot(dirX, dirY) > 0.85 && now - gzh.sakliBitis > 600) gzhSaklan(false);
  } else if (!game.menude && !game.evPerde) {
    let mx = dirX, my = dirY; const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    if (m < 0.15) { mx = 0; my = 0; }
    gzh.vx = mx * GZH.HIZ; gzh.vy = my * GZH.HIZ;
    gzh.x = Math.max(40, Math.min(game.worldW - 40, gzh.x + gzh.vx * dt));
    gzh.y = Math.max(40, Math.min(game.worldH - 40, gzh.y + gzh.vy * dt));
    gzhKorkutDenetle(now);
  }
  return gzhYapayZeka(dt, now);
}

function gzhKorkutDenetle(now) {
  if (gzh.sakli) return;
  if (now - gzh.sonKorkutGenel < GZH.KORKUT_GENEL_ARA) return;
  for (const [uid, rp] of Object.entries(online.remotePlayers || {})) {
    if (!rp || rp.dead || !Number.isFinite(rp.x)) continue;
    if (now - (gzh.sonKorkut[uid] || 0) < GZH.KORKUT_ARA) continue;
    if (Math.hypot(rp.x - gzh.x, rp.y - gzh.y) > GZH.KORKUT_R) continue;
    gzh.sonKorkut[uid] = now; gzh.sonKorkutGenel = now;
    gzh.korkut++; gzh.kq++; gzh.kh = uid;
    game.runPara = (game.runPara || 0) + GZH.KORKUT_PARA;
    if (typeof showFloat === "function") showFloat("+" + GZH.KORKUT_PARA, gzh.x, gzh.y - 30, "#ffd166");
    gzhSes("gzhBo");
    gzhRozetYaz();
    gzh.sonYaz = 0; // hemen yazılsın
    break;
  }
}

function gzhCanlan() {
  // Avcılardan uzakta (en yakın avcıya en uzak köşeye yakın bir yer) yeniden çıkar
  const avcilar = Object.values(online.remotePlayers || {}).filter((r) => r && Number.isFinite(r.x));
  let enIyi = null, enIyiD = -1;
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2;
    const x = Math.max(60, Math.min(game.worldW - 60, game.player.x + Math.cos(a) * 520));
    const y = Math.max(60, Math.min(game.worldH - 60, game.player.y + Math.sin(a) * 520));
    let d = 1e9;
    for (const r of avcilar) d = Math.min(d, Math.hypot(r.x - x, r.y - y));
    if (d > enIyiD) { enIyiD = d; enIyi = { x, y }; }
  }
  if (enIyi) { gzh.x = enIyi.x; gzh.y = enIyi.y; }
  gzh.gizli = 0; gzh.can = GZH.CAN; gzh.sakli = 0;
  gzh.sonYaz = 0;
}

// ---- Saklanma ----------------------------------------------------------------------------------------------------------
// Hayaletin içinde ya da kıyısında olduğu iç engel (dünya kenarındaki sınır duvarları sayılmaz)
function gzhSaklanabilir() {
  if (!gzh.ben || gzh.gizli || !game.walls) return null;
  const W = game.worldW, H = game.worldH, pay = GZH.SAKLAN_PAY;
  let en = null, enD = 1e9;
  for (const w of game.walls) {
    if (!w || w.x <= 5 || w.y <= 5 || w.x + w.w >= W - 5 || w.y + w.h >= H - 5) continue;
    const dx = Math.max(w.x - gzh.x, 0, gzh.x - (w.x + w.w));
    const dy = Math.max(w.y - gzh.y, 0, gzh.y - (w.y + w.h));
    const d = Math.hypot(dx, dy);
    if (d <= pay && d < enD) { enD = d; en = w; }
  }
  return en;
}

function gzhSaklan(gir) {
  const now = performance.now();
  if (gir) {
    const w = gzhSaklanabilir();
    if (!w || gzh.sakli) return false;
    gzh.sakli = 1; gzh.sakliNesne = w; gzh.sakliBitis = now;
    // Nesnenin içine süzülür (ortasına doğru), kıyıda kalıp görünmesin
    gzh.x = Math.max(w.x + 8, Math.min(w.x + w.w - 8, gzh.x));
    gzh.y = Math.max(w.y + 8, Math.min(w.y + w.h - 8, gzh.y));
    gzh.vx = 0; gzh.vy = 0;
    if (typeof spawnHitParticles === "function") spawnHitParticles(gzh.x, gzh.y);
    if (typeof showFloat === "function") showFloat("🫥 " + t("Saklandın!"), gzh.x, gzh.y - 40, "#c4b5fd");
    gzhSes("gzhKac");
  } else {
    if (!gzh.sakli) return false;
    gzh.sakli = 0; gzh.sakliNesne = null; gzh.sakliBitis = now;
    if (typeof spawnHitParticles === "function") spawnHitParticles(gzh.x, gzh.y);
    gzhSes("gzhBo");
  }
  gzh.sonYaz = 0;
  gzhSaklaDugme();
  return true;
}

function gzhSaklaDegistir() { return gzhSaklan(!gzh.sakli); }

// Sağda süzülen 🫥 düğmesi: saklanılabilir yerdeyken "Saklan", saklıyken "Çık"
function gzhSaklaDugme() {
  let b = document.getElementById("gzh-sakla-btn");
  const goster = gzh.ben && gzhCevrimici() && game.running && !game.paused && !gzh.gizli && (gzh.sakli || !!gzhSaklanabilir());
  if (!goster) { if (b) b.style.display = "none"; return; }
  if (!b) {
    b = document.createElement("button");
    b.id = "gzh-sakla-btn"; b.type = "button"; b.className = "gzh-sakla-btn";
    b.innerHTML = '<span class="gzh-sakla-resim"></span><span class="gzh-sakla-yazi"></span>';
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); gzhSaklaDegistir(); });
    document.body.appendChild(b);
  }
  b.style.display = "";
  b.classList.toggle("sakli", !!gzh.sakli);
  const yazi = gzh.sakli ? "🚪 " + t("Çık") : "🫥 " + t("Saklan");
  const y = b.querySelector(".gzh-sakla-yazi");
  if (y.textContent !== yazi) y.textContent = yazi;
}
setInterval(() => { try { if (typeof game !== "undefined" && game) gzhSaklaDugme(); } catch (_) {} }, 200);
document.addEventListener("keydown", (e) => {
  if ((e.key === "q" || e.key === "Q") && !e.repeat && gzh.ben && typeof game !== "undefined" && game.running && !game.paused) {
    const el = document.activeElement;
    if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") && el.offsetParent !== null) return; // görünür yazı alanında Q yazılır
    gzhSaklaDegistir();
  }
});

// Hayaletin avcısını yürüten basit yapay zekâ: yakın hayaletten kaçar, uzaktakine yaklaşır, arada yan yan dolaşır,
// takılınca kısa bir kaçış yönü dener. Ateşi oyunun otomatik atışı yapar.
function gzhYapayZeka(dt, now) {
  const p = game.player, a = gzh.ai;
  if (!p || p.dead) return { x: 0, y: 0 };
  let best = null, bd = 1e9;
  for (const g of game.ghosts) {
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d < bd) { bd = d; best = g; }
  }
  if (now > a.yanDegis) { a.yan = -a.yan; a.yanDegis = now + 1800 + (gzhHash(String(now | 0)) % 1600); }
  let vx = 0, vy = 0;
  if (best && bd < 900) {
    const dx = best.x - p.x, dy = best.y - p.y, d = bd || 1;
    if (d < 150) { vx = -dx / d; vy = -dy / d; }
    else if (d > 320) { vx = dx / d * 0.85; vy = dy / d * 0.85; }
    else { vx = -dy / d * a.yan * 0.7; vy = dx / d * a.yan * 0.7; }
  } else {
    // Hayalet yoksa en yakın arkadaşa doğru, o da yakınsa yavaşça gezin
    let r = null, rd = 1e9;
    for (const rp of Object.values(online.remotePlayers || {})) {
      if (!rp || !Number.isFinite(rp.x)) continue;
      const d = Math.hypot(rp.x - p.x, rp.y - p.y);
      if (d < rd) { rd = d; r = rp; }
    }
    if (r && rd > 260) { vx = (r.x - p.x) / rd * 0.8; vy = (r.y - p.y) / rd * 0.8; }
    else { const t0 = now / 1700; vx = Math.cos(t0) * 0.45; vy = Math.sin(t0 * 1.3) * 0.45; }
  }
  // Takılma: istenen hareket varken 0,8 sn'de 6 px'ten az ilerlediyse 0,7 sn başka bir yöne
  if (now - a.izAn > 800) {
    if (Math.hypot(vx, vy) > 0.3 && Math.hypot(p.x - a.izX, p.y - a.izY) < 6) {
      a.kacisAci = Math.atan2(vy, vx) + (a.yan > 0 ? 1.9 : -1.9);
      a.kacisBitis = now + 700;
    }
    a.izX = p.x; a.izY = p.y; a.izAn = now;
  }
  if (now < a.kacisBitis) { vx = Math.cos(a.kacisAci); vy = Math.sin(a.kacisAci); }
  const k = Math.min(1, dt * 6);
  a.vx += (vx - a.vx) * k; a.vy += (vy - a.vy) * k;
  return { x: a.vx, y: a.vy };
}

// Kamera hayaleti izler (yalnız hayaletin kendi cihazında)
function gizliKameraHedef() {
  if (!gzh.ben || !gzhCevrimici()) return null;
  return gzh;
}

// Hayaletsem avcımın hedef seçimi ve mermi silinmesi kendi çevresine göre (kamera hayalette olduğu için)
function gizliAvciKamera() {
  if (!gzh.ben || !gzhCevrimici()) return null;
  const p = game.player, c = gzh.avciKam;
  c.x = Math.max(0, Math.min(Math.max(0, game.worldW - game.W), p.x - game.W / 2));
  c.y = Math.max(0, Math.min(Math.max(0, game.worldH - game.H), p.y - game.H / 2));
  return c;
}

// ---- Avcıların cihazı ------------------------------------------------------------------------------------------------
function gzhUzakHayalet() {
  if (gzh.ben || !gzh.hayaletUid) return null;
  const u = gzh.uzak[gzh.hayaletUid];
  if (!u || u.rol !== "H" || u.bolum !== game.level || u.gizli || !Number.isFinite(u.cx)) return null;
  if (!gzh.vekil) gzh.vekil = { x: 0, y: 0, r: GZH.R, size: 40, hp: GZH.CAN, maxHp: GZH.CAN, speed: 100, gzh: true };
  const v = gzh.vekil;
  v.x = u.cx; v.y = u.cy; v.hp = Math.max(1, u.can || GZH.CAN); v.maxHp = GZH.CAN;
  return v;
}

// update(): oyunun otomatik atışı gizli hayaleti de hedefleyebilsin (ekranda ve menzildeyse, daha yakınsa)
function gizliHedef(hedef, menzil) {
  const v = gzhUzakHayalet();
  if (!v || game.player.dead || game.player.gizli || game.evPerde) return hedef;
  const cam = game.camera, pad = 30;
  if (v.x < cam.x - pad || v.x > cam.x + game.W + pad || v.y < cam.y - pad || v.y > cam.y + game.H + pad) return hedef;
  const d = Math.hypot(v.x - game.player.x, v.y - game.player.y);
  if (d > menzil) return hedef;
  if (hedef && (hedef === game.bot || Math.hypot(hedef.x - game.player.x, hedef.y - game.player.y) <= d)) return hedef;
  return v;
}

// update(): mermiler ilerlemeden önce gizli hayalete değenleri sayar (kendi mermim) ya da yalnız söndürür (öbürlerinin)
function gizliMermiKontrol() {
  const v = gzhUzakHayalet();
  if (!v) return;
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    if (!p || p.dusman || (!p.oyuncuMermisi && !p.gorsel)) continue;
    if (Math.hypot(p.x - v.x, p.y - v.y) > v.r + 6) continue;
    game.projectiles.splice(i, 1);
    if (typeof spawnHitParticles === "function") spawnHitParticles(p.x, p.y);
    if (!p.gorsel) { gzh.vq++; gzh.sonYaz = 0; if (typeof audio !== "undefined" && audio.hit) audio.hit(); }
  }
}

// ---- Çizim -------------------------------------------------------------------------------------------------------------
function gzhCiz(ctx) { // GZD1: adı cali.js'teki gizliCiz ile çakışıyordu (çalıda gözler ve süre halkası çizilmiyordu)
  if (!gzhCevrimici() || typeof drawGhost !== "function") return;
  if (gzh.ben) {
    if (gzh.gizli) return;
    if (gzh.sakli) {
      // Kendi ekranımda: nesnenin içinde yarı saydam, nefes alır gibi; üstünde "Saklı" yazısı
      if (!gzh.benVekil) gzh.benVekil = { x: 0, y: 0, r: GZH.R, size: 40, hp: GZH.CAN, maxHp: GZH.CAN, speed: 100, gzh: true };
      const v = gzh.benVekil, tt = performance.now() / 1000;
      v.x = gzh.x; v.y = gzh.y + Math.sin(tt * 2.2) * 2; v.hp = gzh.can; v.vx = 0; v.vy = 0;
      ctx.save(); ctx.globalAlpha = 0.32 + Math.sin(tt * 2.2) * 0.08; drawGhost(ctx, v); ctx.restore();
      ctx.save();
      ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "#ede9fe"; ctx.strokeStyle = "rgba(30, 27, 75, 0.8)"; ctx.lineWidth = 3;
      const ys = gzh.y - 36 - Math.sin(tt * 3) * 3, yz = "🫥 " + t("Saklı");
      ctx.strokeText(yz, gzh.x, ys); ctx.fillText(yz, gzh.x, ys);
      ctx.restore();
      return;
    }
    if (!gzh.benVekil) gzh.benVekil = { x: 0, y: 0, r: GZH.R, size: 40, hp: GZH.CAN, maxHp: GZH.CAN, speed: 100, gzh: true };
    const v = gzh.benVekil;
    v.x = gzh.x; v.y = gzh.y; v.hp = gzh.can; v.vx = gzh.vx; v.vy = gzh.vy;
    // Yalnız kendi ekranımda: hayaletin üstünde süzülen "SEN" yazısı
    const tt = performance.now() / 1000;
    drawGhost(ctx, v);
    ctx.save();
    ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "#ede9fe"; ctx.strokeStyle = "rgba(30, 27, 75, 0.8)"; ctx.lineWidth = 3;
    const ys = v.y - 36 - Math.sin(tt * 3) * 3;
    ctx.strokeText(t("SEN"), v.x, ys); ctx.fillText(t("SEN"), v.x, ys);
    ctx.restore();
    return;
  }
  const v = gzhUzakHayalet();
  if (v) drawGhost(ctx, v);
}

// Uzak hayaletin konumu her karede yumuşakça hedefe kayar (ağdan ~10 görüntü/sn gelir)
function gzhUzakIlerlet(dt) {
  for (const u of Object.values(gzh.uzak)) {
    if (!Number.isFinite(u.x)) continue;
    if (!Number.isFinite(u.cx) || Math.hypot(u.x - u.cx, u.y - u.cy) > 400) { u.cx = u.x; u.cy = u.y; continue; }
    const k = Math.min(1, dt * 12);
    u.cx += (u.x - u.cx) * k; u.cy += (u.y - u.cy) * k;
  }
}

// ---- Ağ ---------------------------------------------------------------------------------------------------------------
function gzhDeger() {
  if (!gzh.bolum) return "";
  if (!gzhModAcik() && !gzh.hayaletUid && !gzh.tb) return gzh.sonDeger || ""; // GZD1: mod kapalıyken odaya hiçbir şey yazılmaz
  const rol = gzh.ben ? "H" : "A";
  return [gzh.bolum, rol, gzh.ben ? Math.round(gzh.x) : 0, gzh.ben ? Math.round(gzh.y) : 0, gzh.ben ? (gzh.gizli ? 1 : gzh.sakli ? 2 : 0) : 0,
    gzh.ben ? gzh.korkut : 0, gzh.kq, gzh.ben ? gzh.kh : "", gzh.vq, gzh.tb, gzh.tu, gzh.ben ? gzh.can : 0].join("|").slice(0, 160);
}

// kaydimiGonder() her ağ adımında çağırır
async function gizliGonder() {
  const simdi = performance.now();
  if (gzh.yolda || simdi < gzh.beklet || !online.roomId || !online.uid) return;
  if (simdi - gzh.sonYaz < GZH.YAZ_ARA) return;
  const gh = gzhDeger();
  if (gh === gzh.sonDeger) return;
  gzh.yolda = true; gzh.sonYaz = simdi;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { gh })) gzh.sonDeger = gh;
    else gzh.beklet = performance.now() + GZH.BEKLET;
  } finally { gzh.yolda = false; }
}

function gzhAyristir(gh) {
  if (typeof gh !== "string" || !gh) return null;
  const s = gh.split("|");
  if (s.length < 12) return null;
  const n = (i) => { const v = Number(s[i]); return Number.isFinite(v) ? v : 0; };
  return { bolum: n(0), rol: s[1], x: n(2), y: n(3), gizli: n(4), ks: n(5), kq: n(6), kh: s[7], vq: n(8), tb: n(9), tu: s[10], can: n(11) };
}

// uzakOyunculariGuncelle() her oyuncu kaydı için çağırır
function gizliUzakGeldi(uid, rp, gh) {
  const v = gzhAyristir(gh);
  if (!v) return;
  const u = gzh.uzak[uid] || (gzh.uzak[uid] = { cx: NaN, cy: NaN });
  const ilk = u.kq === undefined;
  const eskiKq = u.kq, eskiVq = u.vq, eskiBolum = u.bolum;
  Object.assign(u, v);
  if (!game || !game.player) return;
  const simdi = performance.now();
  // Beni korkuttu mu? (yalnız bu bölümün hayaleti; katılırken görülen eski değer sayılmaz)
  if (v.rol === "H" && uid === gzh.hayaletUid && v.bolum === game.level && !ilk && v.kq !== eskiKq && v.kh === online.uid) {
    const p = game.player;
    p.frozenUntil = Math.max(p.frozenUntil || 0, simdi + GZH.DONMA);
    const kayip = Math.min(GZH.KORKUT_PARA, game.runPara || 0);
    game.runPara = (game.runPara || 0) - kayip;
    if (typeof showFloat === "function") showFloat("😱 " + t("Bö!"), p.x, p.y - 50, "#c4b5fd");
    if (kayip > 0 && typeof showFloat === "function") showFloat("-" + kayip, p.x, p.y - 30, "#f87171");
    gzhSes("gzhBo");
  }
  // Hayaletsem: avcıların vuruş sırası arttıysa can düşer
  if (gzh.ben && v.rol === "A" && v.bolum === gzh.bolum) {
    const gor = gzh.vurusGoruldu[uid];
    if (gor === undefined || eskiBolum !== v.bolum) gzh.vurusGoruldu[uid] = (eskiBolum === v.bolum && eskiVq !== undefined) ? Math.min(eskiVq, v.vq) : 0;
    const fark = v.vq - gzh.vurusGoruldu[uid];
    if (fark > 0) {
      gzh.vurusGoruldu[uid] = v.vq;
      if (!gzh.gizli) gzhVuruldum(fark, simdi);
    }
  }
}

function gzhVuruldum(adet, simdi) {
  gzh.can -= adet;
  if (typeof spawnHitParticles === "function") spawnHitParticles(gzh.x, gzh.y);
  if (gzh.can > 0) { gzhRozetYaz(); return; }
  gzh.gizli = 1; gzh.canlanAn = simdi + GZH.CANLAN;
  const kayip = Math.min(GZH.CANLAN_PARA, game.runPara || 0);
  game.runPara = (game.runPara || 0) - kayip;
  if (typeof showFloat === "function") showFloat(kayip ? "-" + kayip : "💨", gzh.x, gzh.y - 30, "#f87171");
  gzhSes("gzhKac");
  gzh.sonYaz = 0;
  gzhRozetYaz();
}

// ---- Arayüz: afiş, rozet, tahmin ve açıklama -----------------------------------------------------------------------------
function gzhKutu(id, css) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    el.style.cssText = css;
    document.body.appendChild(el);
  }
  return el;
}

const GZH_PANEL_CSS = "position:fixed;left:50%;top:18%;transform:translate(-50%,0);z-index:9000;min-width:260px;max-width:88vw;" +
  "padding:16px 20px;border-radius:18px;background:linear-gradient(160deg,rgba(49,46,129,.95),rgba(30,27,75,.95));" +
  "border:2px solid rgba(196,181,253,.7);box-shadow:0 10px 40px rgba(0,0,0,.45);color:#f5f3ff;text-align:center;" +
  "font-family:system-ui,sans-serif;pointer-events:auto;";

function gzhAfis(baslik, alt, sure) {
  const el = gzhKutu("gzh-afis", GZH_PANEL_CSS + "pointer-events:none;");
  el.innerHTML = "";
  const oyunda = bldOyunda(); // BLD1: oyunda sağ üstte küçük kart
  bildirimKap().appendChild(el);
  el.style.minWidth = oyunda ? "0" : "260px"; el.style.padding = oyunda ? "6px 10px" : "16px 20px";
  el.appendChild(gzhResim(oyunda ? 44 : 96));
  const b = document.createElement("div"); b.style.cssText = `font-size:${oyunda ? 13 : 20}px;font-weight:800;margin:${oyunda ? 2 : 4}px 0;`; b.textContent = baslik;
  const a = document.createElement("div"); a.style.cssText = `font-size:${oyunda ? 11 : 14}px;opacity:.9;`; a.textContent = alt;
  el.appendChild(b); el.appendChild(a);
  el.style.display = "block";
  if (!oyunda) el.animate && el.animate([{ transform: "translate(-50%,-14px) scale(.85)", opacity: 0 }, { transform: "translate(-50%,0) scale(1)", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,1.4,.4,1)" });
  clearTimeout(gzh._afisZ);
  gzh._afisZ = setTimeout(() => { el.style.display = "none"; }, sure || 3000);
}

// Hayalet resmi (ChatGPT çizimi, gorsel/gzh-*.webp); yüklenemezse 👻 yazısı. Hep süzülür (CLAUDE.md: hareketli).
function gzhResim(boy, ad) {
  const kap = document.createElement("div");
  kap.style.cssText = `width:${boy}px;height:${boy}px;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:${Math.round(boy * 0.6)}px;`;
  // Resim arka plan olarak verilir (oyunun genel img kuralları panelde <img>'i gizleyebiliyor); inmezse 👻
  const yol = "gorsel/" + (ad || "gzh-hayalet") + ".webp";
  kap.style.backgroundImage = `url("${yol}")`;
  kap.style.backgroundSize = "contain"; kap.style.backgroundRepeat = "no-repeat"; kap.style.backgroundPosition = "center";
  const den = new Image();
  den.onerror = () => { kap.style.backgroundImage = "none"; kap.textContent = "👻"; };
  den.src = yol;
  kap.animate && kap.animate([{ transform: "translateY(0) rotate(-4deg)" }, { transform: "translateY(-8px) rotate(4deg)" }, { transform: "translateY(0) rotate(-4deg)" }], { duration: 1800, iterations: Infinity, easing: "ease-in-out" });
  return kap;
}

function gzhRozetGoster(acik) {
  const el = gzhKutu("gzh-rozet", "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 58px);transform:translateX(-50%);z-index:8500;" +
    "padding:5px 12px;border-radius:999px;background:rgba(76,29,149,.85);border:1px solid rgba(196,181,253,.8);color:#f5f3ff;" +
    "font:700 13px system-ui,sans-serif;pointer-events:none;white-space:nowrap;");
  el.style.display = acik ? "block" : "none";
  if (acik && el.animate && !gzh._rozetAnim) gzh._rozetAnim = el.animate([{ boxShadow: "0 0 0 rgba(167,139,250,0)" }, { boxShadow: "0 0 16px rgba(167,139,250,.9)" }, { boxShadow: "0 0 0 rgba(167,139,250,0)" }], { duration: 1600, iterations: Infinity });
}

function gzhRozetYaz() {
  const el = document.getElementById("gzh-rozet");
  if (!el) return;
  el.textContent = "👻 " + t("Gizli hayaletsin") + " · 😱 " + gzh.korkut + (gzh.gizli ? " · 💨" : " · " + "❤".repeat(Math.max(0, gzh.can)));
}

function gzhTahminBaslat(bolum, hayaletUid, hayaletAd, korkut) {
  const el = gzhKutu("gzh-tahmin", GZH_PANEL_CSS);
  el.innerHTML = "";
  el.style.display = "block";
  const benim = hayaletUid === online.uid;
  const tur = { bolum, hayaletUid, hayaletAd, korkut, secim: "" };
  gzh.tahmin = tur;
  el.appendChild(gzhResim(84));
  const b = document.createElement("div");
  b.style.cssText = "font-size:19px;font-weight:800;margin:4px 0 8px;";
  b.textContent = benim ? "🤫 " + t("Arkadaşların seni tahmin ediyor…") : "🕵️ " + t("Hayalet kimdi?");
  el.appendChild(b);
  if (!benim) {
    const kutu = document.createElement("div");
    kutu.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;";
    for (const uid of gzhOyuncular()) {
      if (uid === online.uid) continue;
      const d = document.createElement("button");
      d.type = "button";
      d.textContent = gzhAd(uid);
      d.style.cssText = "padding:9px 14px;border-radius:12px;border:2px solid rgba(196,181,253,.6);background:rgba(91,33,182,.6);color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;";
      d.onclick = () => {
        tur.secim = uid; gzh.tb = bolum; gzh.tu = uid; gzh.sonYaz = 0;
        for (const x of kutu.children) x.style.background = x === d ? "rgba(234,179,8,.85)" : "rgba(91,33,182,.6)";
        if (typeof audio !== "undefined" && audio.pickup) audio.pickup();
      };
      kutu.appendChild(d);
    }
    el.appendChild(kutu);
  }
  const sayac = document.createElement("div");
  sayac.style.cssText = "margin-top:10px;font:700 14px system-ui,sans-serif;opacity:.85;";
  el.appendChild(sayac);
  const bitis = performance.now() + GZH.TAHMIN_MS;
  clearInterval(gzh._tahminZ);
  gzh._tahminZ = setInterval(() => {
    const kalan = Math.ceil((bitis - performance.now()) / 1000);
    sayac.textContent = "⏳ " + Math.max(0, kalan);
    if (kalan <= 0) { clearInterval(gzh._tahminZ); gzhAcikla(tur); }
  }, 200);
}

function gzhAcikla(tur) {
  const el = gzhKutu("gzh-tahmin", GZH_PANEL_CSS);
  el.innerHTML = "";
  const benim = tur.hayaletUid === online.uid;
  el.appendChild(gzhResim(110, "gzh-aciklama"));
  const b = document.createElement("div");
  b.style.cssText = "font-size:21px;font-weight:800;margin:6px 0;";
  b.textContent = "👻 " + t("Hayalet") + ": " + tur.hayaletAd + "!";
  el.appendChild(b);
  const k = document.createElement("div");
  k.style.cssText = "font-size:15px;margin-bottom:6px;";
  k.textContent = "😱 " + tur.korkut + " " + t("kez korkuttu");
  el.appendChild(k);
  const s = document.createElement("div");
  s.style.cssText = "font-size:16px;font-weight:700;";
  if (benim) {
    const bilen = Object.entries(gzh.uzak).filter(([, u]) => u.tb === tur.bolum && u.tu === online.uid).map(([uid]) => gzhAd(uid));
    s.textContent = bilen.length ? "🎯 " + bilen.join(", ") + " " + t("seni buldu!") : "🏆 " + t("Kimse bulamadı, harikaydın!");
  } else if (tur.secim === tur.hayaletUid) {
    game.runPara = (game.runPara || 0) + GZH.ODUL;
    s.textContent = "🎯 " + t("Doğru bildin!") + " +" + GZH.ODUL + " 💰";
    if (typeof audio !== "undefined" && audio.gem) audio.gem();
  } else {
    s.textContent = tur.secim ? "🙈 " + t("Bilemedin!") : "⌛ " + t("Tahmin etmedin.");
  }
  el.appendChild(s);
  gzhSes("gzhAcikla");
  el.animate && el.animate([{ transform: "translate(-50%,0) scale(.7)", opacity: 0 }, { transform: "translate(-50%,0) scale(1.06)", opacity: 1 }, { transform: "translate(-50%,0) scale(1)" }], { duration: 450, easing: "ease-out" });
  clearTimeout(gzh._acZ);
  gzh._acZ = setTimeout(() => { el.style.display = "none"; }, GZH.ACIKLAMA_MS);
}

// ---- Ses (ElevenLabs kayıtları sfx/oyun/gzh*.m4a; yoksa sessiz) ---------------------------------------------------------
const gzhSesTampon = {};
function gzhSes(ad) {
  if (typeof audio === "undefined" || !audio || !audio.enabled) return;
  if (typeof audio.init === "function" && !audio.ctx) audio.init();
  const ctx = audio.ctx;
  if (!ctx) return;
  const cal = (buf) => {
    try {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = 0.8; src.buffer = buf; src.connect(g); g.connect(typeof audio._cikis === "function" ? audio._cikis() : ctx.destination); src.start();
    } catch (_) {}
  };
  const tm = gzhSesTampon[ad];
  if (tm && tm !== "yok" && tm !== "yukleniyor") return cal(tm);
  if (tm) return;
  gzhSesTampon[ad] = "yukleniyor";
  fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((ab) => ctx.decodeAudioData(ab)).then((buf) => { gzhSesTampon[ad] = buf; cal(buf); })
    .catch(() => { gzhSesTampon[ad] = "yok"; });
}

// update() her karede (gizliGirdi'den bağımsız) uzak konumları ilerletir
function gizliKare(dt) {
  if (!gzhCevrimici()) return;
  gzhUzakIlerlet(dt);
}

// Afiş ve açıklama resimleri ilk gösterimde boş kalmasın diye önceden indirilir
const gzhOnYukle = ["gzh-hayalet", "gzh-aciklama"].map((ad) => { const im = new Image(); im.src = "gorsel/" + ad + ".webp"; return im; });
