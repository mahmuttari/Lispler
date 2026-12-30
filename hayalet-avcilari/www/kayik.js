/* ============================================================
   HAYALET AVCILARI — BERİ'NİN KAYIĞI (KYK1)
   Mahmut (29 Aralık 2026): "Beri suyun üstünde yürüyebiliyor. Bu özelliğini açabilmesi paralı olsun. 50.000 lira gibi iyi bir para. Bir de
   bu özelliğini kullanırken altına bir tane kayık gibi bir şey koyalım. Onunla gerçekleştirsin ... Bölüm bitmeden karşıya geçemesin."
   - Kayık oyun parasıyla (💰) bir kez açılır: mağazada Efsane Özellikler ya da Beri'nin sayfası. Kayıt: save.kayik (true/false).
     Açılmadan Beri için de su engeldir. CHARACTERS.beti.waterImmune "kayığı olabilir" demektir; oyuncunun kendi bayrağı kayikVar() ile kurulur.
   - Kilitli geçidin nehrinde orta çizgi geçilmez (kayikYonu): kayık nehre girer, karşıya ancak bölge temizlenip geçit açılınca varır.
     Çizgi haritanın bütün boyunda sürer, deniz üzerinden dolaşmak da kapalıdır. Yön sunucuya gitmeden düzeltilir: çevrimiçinde de aynı
     kural geçerlidir, oda sunucusu değişmez.
   - Görüntü: gorsel/kayik/kayik.webp, 5 yön × 2 satır (üst: bütün kayık, alt: yalnız ön bordası; avcı ikisinin arasında çizilir).
     Görsel ChatGPT (gorsel/CHATGPT-ISTEMI-KAYIK.md → araclar/kayik_kes.py), köpük ve halkalar DNZ1'in ChatGPT resimleri, sesler
     ElevenLabs (araclar/ses_uret_kayik.py). Sınama: test/kyk1.test.mjs
   ============================================================ */

const KYK = {
  BEDEL: 50000,     // 💰
  EN: 104,          // px: karenin oyundaki kenarı
  HUCRE: 256,       // px: sayfadaki karenin kenarı
  AYAK: 25,         // px: kayığın ortası avcının merkezinden bu kadar aşağıda
  PAY: 12,          // px: kilitli çizgiden bu kadar önce durulur
  DERIN: 60,        // px: çizginin bu kadar ötesindeki oyuncu (sonradan katılan) serbesttir
  IZ: 30,           // px: iki köpük arası yol
  EFEKT: 14,        // bir kayığın en çok köpüğü
};
const kyk = { resim: {}, kayit: {}, sesAn: {}, durum: new Map(), uyariAn: -1e9, ipucuBolum: -1 };

function kayikVar(charKey) { return !!(CHARACTERS[charKey] && CHARACTERS[charKey].waterImmune && save.kayik); }

// ---- Satın alma ----
function kayikAl() {
  if (save.kayik || (save.para || 0) < KYK.BEDEL) return false;
  save.para -= KYK.BEDEL;
  save.kayik = true;
  persistSave();
  kayikUygula();
  return true;
}
function kayikUygula() { if (game.player) game.player.waterImmune = kayikVar(game.player.charKey); } // süren oyunda hemen etkili

// Beri'nin sayfasındaki satır (karakterDetayCiz)
function kayikKartKur(kap, key, acik) {
  if (!kap || !CHARACTERS[key] || !CHARACTERS[key].waterImmune) return;
  kap.className = "char-guc-kutu char-kayik";
  kap.innerHTML = `<div class="char-guc-baslik"><img src="gorsel/kayik/simge.webp" alt="" width="44" height="44"><strong>${escapeHtml(t("🛶 Beri'nin Kayığı").replace(/^🛶\s*/u, ""))}</strong></div>` +
    `<p>${escapeHtml(t("Beri suyun üstünden kayığıyla geçer. Bölge temizlenmeden karşı kıyıya çıkamaz."))}</p>`;
  const d = document.createElement("button");
  d.type = "button";
  d.className = "btn char-kayik-al";
  if (save.kayik) { d.textContent = t("✓ Alındı"); d.disabled = true; }
  else {
    d.textContent = `💰 ${KYK.BEDEL}`;
    d.disabled = !acik || (save.para || 0) < KYK.BEDEL;
    d.addEventListener("click", async () => {
      if (!(await oyunOnay(t("{ad} {n} 💰 karşılığında alınsın mı?", { ad: t("🛶 Beri'nin Kayığı"), n: KYK.BEDEL }))) || !kayikAl()) return;
      refreshCharacters();
      refreshMenu();
      konfetiPatlat();
      showToast(t("✨ {ad} alındı!", { ad: t("🛶 Beri'nin Kayığı") }));
      audio.buy();
    });
  }
  kap.appendChild(d);
}

// ---- Kilitli geçit: karşı kıyıya geçilmez ----
// Kilitli geçitlerin orta çizgisine göre işaretli uzaklık (artı = öte yan); (x, y) → (x1, y1) adımı bir çizgiyi aşıyorsa o geçit, yoksa null
function kayikSinir(x, y, x1, y1) {
  if (typeof yolculukAcik !== "function" || !yolculukAcik() || !game.kopruAcik || !game._yolculukDuzen) return null;
  const Z = game._yolculukDuzen.zones;
  for (let i = 0; i < Z.length; i++) {
    if (game.kopruAcik[i]) continue;
    const e = Z[i]._gecitEgri, m = (Z[i].gate.x0 + Z[i].gate.x1) / 2;
    const s0 = x - (e ? e.merkez + e.offset(y) : m), s1 = x1 - (e ? e.merkez + e.offset(y1) : m);
    if (s1 > 0 && s1 > s0 && s0 < KYK.DERIN) return Z[i];
  }
  return null;
}
// Girdi yönü: çizgiyi aşacaksa çizgi boyunca kayar, o da olmazsa durur. Dönüş: { x, y }
const _kykYon = { x: 0, y: 0 };
// SUD1: kayık ülke dışındaki gri toprağa çıkmaz (orası çarpışmada su sayılır); kıyısı boyunca kayar
function kayikYonu(P, mx, my, adim) {
  const y = kayikGeri(P, kayikGecitYonu(P, mx, my, adim), Math.hypot(mx, my)), U = window.UlkeHarita;
  if (!P.waterImmune || !U || !U.acik || !U.suMu || !(y.x || y.y)) return y;
  const kuru = (a, b) => !U.karada(a, b) && !U.suMu(a, b), k = (a, b) => { const L = Math.hypot(a, b); return L > 1e-6 && kuru(P.x + a / L * (adim + 24), P.y + b / L * (adim + 24)); };
  if (kuru(P.x, P.y) || !k(y.x, y.y)) return y;
  if (y.x && !k(y.x, 0)) y.y = 0; else if (y.y && !k(0, y.y)) y.x = 0; else y.x = y.y = 0;
  return y;
}
// HIZ1: haritanın kenarında ya da bir duvara sürtünürken adımın yalnız bir ekseni gerçekleşir; eğik çizgi böyle azar azar aşılıyordu.
// Bu yüzden adımın bütünü de tek tek eksenleri de sınanır, hedef dünyanın içine kırpılır.
function kayikAsar(P, dx, dy) {
  const k = SBT.kenar, x = Math.max(k, Math.min(game.worldW - k, P.x + dx)), y = Math.max(k, Math.min(game.worldH - k, P.y + dy));
  return kayikSinir(P.x, P.y, x, y) || kayikSinir(P.x, P.y, x, P.y) || kayikSinir(P.x, P.y, P.x, y);
}
// HIZ1: yuvarlak bir engelin çevresinde kayarken ya da sunucu düzeltmesiyle çizgiye taşan kayık, taştığı kadar yumuşakça geri çekilir
function kayikGeri(P, y, boy) {
  if (!P.waterImmune || boy < 1e-6 || typeof yolculukAcik !== "function" || !yolculukAcik() || !game.kopruAcik || !game._yolculukDuzen) return y;
  const Z = game._yolculukDuzen.zones;
  for (let i = 0; i < Z.length; i++) {
    if (game.kopruAcik[i]) continue;
    const e = Z[i]._gecitEgri, s = P.x - (e ? e.merkez + e.offset(P.y) : (Z[i].gate.x0 + Z[i].gate.x1) / 2);
    if (s <= -6 || s >= KYK.DERIN) continue;
    y.x = Math.min(y.x, -Math.min(1, (s + 6) / 12) * boy);
    const L = Math.hypot(y.x, y.y); if (L > boy) { y.x *= boy / L; y.y *= boy / L; }
    break;
  }
  return y;
}
function kayikGecitYonu(P, mx, my, adim) {
  _kykYon.x = mx; _kykYon.y = my;
  const boy = Math.hypot(mx, my);
  if (!P.waterImmune || boy < 1e-6) return _kykYon;
  const uz = adim + KYK.PAY, z = kayikAsar(P, (mx / boy) * uz, (my / boy) * uz);
  if (!z) return _kykYon;
  if (typeof yolculukKopruKapaliNokta === "function" && enYakinSu(P.x, P.y).d < 0) kayikKilitUyar(P);
  const e = z._gecitEgri;
  let tx = e ? (e.offset(P.y + 8) - e.offset(P.y - 8)) / 16 : 0, ty = 1;
  const tb = Math.hypot(tx, ty), ic = (mx * tx + my * ty) / tb;
  tx = (tx / tb) * ic; ty = (ty / tb) * ic;
  const kb = Math.abs(ic);
  if (kb < 0.15 || kayikAsar(P, (tx / kb) * uz - 1, (ty / kb) * uz)) { _kykYon.x = _kykYon.y = 0; return _kykYon; }
  _kykYon.x = tx; _kykYon.y = ty;
  return _kykYon;
}
function kayikKilitUyar(P) {
  const an = performance.now();
  if (an - kyk.uyariAn < 2600) return;
  kyk.uyariAn = an;
  showFloat(t("🔒 Önce bu bölgeyi temizle!"), P.x, P.y - 48);
  if (audio.hikayeSes) audio.hikayeSes("kopru-kilit");
}

// ---- Ses ve resim ----
function kykSes(ad, duzey, araMs) {
  if (typeof audio === "undefined" || !audio.enabled || !audio.ctx) return;
  const an = performance.now();
  if (an - (kyk.sesAn[ad] || -1e9) < araMs) return;
  kyk.sesAn[ad] = an;
  const v = kyk.kayit[ad];
  if (v === "yok" || v === "yukleniyor") return;
  const cal = (buf) => {
    const s = audio.ctx.createBufferSource(), g = audio.ctx.createGain();
    g.gain.value = duzey * (typeof audio._v === "function" ? audio._v("sfx") : 1);
    s.playbackRate.value = 0.94 + Math.random() * 0.12;
    s.buffer = buf; s.connect(g); g.connect(audio.ctx.destination); s.start();
  };
  if (v) return cal(v);
  kyk.kayit[ad] = "yukleniyor";
  fetch("sfx/oyun/" + ad + "-1.m4a").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((ab) => audio.ctx.decodeAudioData(ab))
    .then((buf) => { kyk.kayit[ad] = buf; if (performance.now() - an < 700) cal(buf); }).catch(() => { kyk.kayit[ad] = "yok"; });
}
function kykResim(yol) {
  let im = kyk.resim[yol];
  if (!im) { im = new Image(); im.decoding = "async"; im.src = "gorsel/" + yol + ".webp"; kyk.resim[yol] = im; }
  return im.complete && im.naturalWidth ? im : null;
}

// ---- Durum: her karede bir kez (update) ----
function kykSuda(x, y, esik) { return enYakinSu(x, y).d < esik && !koprudeMi(x, y); }
function kykEfekt(s, ad, x, y, w, sure) { if (s.ef.length >= KYK.EFEKT) s.ef.shift(); s.ef.push({ ad, x, y, w, sure, t: 0 }); }
function kykIlerlet(kimlik, x, y, uygun, dt) {
  let s = kyk.durum.get(kimlik);
  if (!s) {
    if (!uygun || !kykSuda(x, y, -1)) return;
    s = { acik: false, k: 0, x, y, yon: 0, yol: 0, hiz: 0, ef: [], sira: 0 };
    kyk.durum.set(kimlik, s);
  }
  const ben = kimlik === "ben", ay = y + KYK.AYAK;
  const suda = uygun && kykSuda(x, y, s.acik ? 8 : -1);
  if (suda !== s.acik) {
    s.acik = suda;
    kykEfekt(s, "dc-halka", x, ay, 84, 0.9);
    if (suda) { kykEfekt(s, "dc-kopuk", x, ay, 66, 1.1); if (ben) kykSes("kayikBin", 0.5, 700); }
  }
  s.k += ((suda ? 1 : 0) - s.k) * Math.min(1, dt * 9);
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
  s.x = x; s.y = y;
  s.hiz += ((dt > 0 && d < 60 ? d / dt : 0) - s.hiz) * Math.min(1, dt * 8);
  if (d > 0.4 && d < 60) { // sekiz yön (0 = sağ, saat yönünde); sınırda titremesin diye pay bırakılır
    const a = Math.atan2(dy, dx) / (Math.PI / 4), f = ((a - s.yon + 12) % 8) - 4;
    if (Math.abs(f) > 0.65) s.yon = (Math.round(a) + 8) % 8;
  }
  if (suda && d < 60) {
    s.yol += d;
    if (s.yol > KYK.IZ) {
      s.yol = 0; s.sira++;
      const a = s.yon * Math.PI / 4;
      kykEfekt(s, s.sira % 2 ? "dc-kopuk" : "dc-tutam", x - Math.cos(a) * 40, ay - Math.sin(a) * 28, s.sira % 2 ? 42 : 24, 1.3);
    }
    if (ben && s.hiz > 60) kykSes("kayikKurek", 0.32, 900);
  }
  for (const e of s.ef) e.t += dt;
  while (s.ef.length && s.ef[0].t >= s.ef[0].sure) s.ef.shift();
  if (!suda && s.k < 0.02 && !s.ef.length) kyk.durum.delete(kimlik);
}
function kayikGuncelle(dt) {
  const P = game.player;
  if (!P) return;
  kykIlerlet("ben", P.x, P.y, P.waterImmune && kayikVar(P.charKey) && !P.dead && !game._aracIci && !game.evPerde, dt);
  if (!P.waterImmune && !P.dead && !save.kayik && CHARACTERS[P.charKey].waterImmune && kyk.ipucuBolum !== game.level && enYakinSu(P.x, P.y).d < P.r + 6 && !koprudeMi(P.x, P.y)) {
    kyk.ipucuBolum = game.level; // bölümde bir kez: özellik nereden açılır
    showFloat(t("🛶 Kayığı mağazadan aç, suyu geç!"), P.x, P.y - 48);
  }
  if (online.mode) {
    const R = online.remotePlayers || {};
    for (const uid in R) {
      const rp = R[uid], c = rp && CHARACTERS[rp.charKey];
      if (c && c.waterImmune && Number.isFinite(rp.x)) kykIlerlet(uid, rp.x, rp.y, !rp.dead && !rp.magarada && !rp.gizli, dt);
    }
    for (const id of kyk.durum.keys()) if (id !== "ben" && !R[id]) kyk.durum.delete(id);
  }
}
function kayikSifirla() { kyk.durum.clear(); }
function kayikta(kimlik) { const s = kyk.durum.get(kimlik); return !!s && s.acik; }

// ---- Çizim: arka (iz, köpük, kayık) → avcı → ön borda ----
const KYK_KARE = [[2, 1], [1, 1], [0, 1], [1, -1], [2, -1], [3, -1], [4, 1], [3, 1]]; // yön → [sayfadaki sütun, ayna]
function kykKare(ctx, s, satir) {
  const im = kykResim("kayik/kayik");
  if (!im) return;
  const [sutun, ayna] = KYK_KARE[s.yon], b = KYK.EN * (0.7 + 0.3 * s.k), H = KYK.HUCRE;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, s.k * 1.4);
  ctx.translate(s.x, s.y + KYK.AYAK);
  if (ayna < 0) ctx.scale(-1, 1);
  ctx.drawImage(im, sutun * H, satir * H, H, H, -b / 2, -b / 2, b, b);
  ctx.restore();
}
// Avcının ve kayığın ortak salınımı (px); kayık yoksa 0
function kayikSalinim(kimlik) {
  const s = kyk.durum.get(kimlik);
  if (!s || s.k < 0.02 || (typeof aeAzHareket === "function" && aeAzHareket())) return 0;
  return Math.sin(performance.now() / 1000 * (s.hiz > 40 ? 5.2 : 2.4)) * 1.8 * s.k;
}
function kayikArkaCiz(ctx, kimlik) {
  const s = kyk.durum.get(kimlik);
  if (!s) return;
  for (const e of s.ef) {
    const im = kykResim(e.ad), u = e.t / e.sure;
    if (!im || u >= 1) continue;
    const w = e.w * (0.55 + 0.6 * Math.sqrt(u)), h = w * im.naturalHeight / im.naturalWidth;
    ctx.save(); ctx.globalAlpha = 0.75 * Math.min(1, u * 8) * (1 - u); ctx.drawImage(im, e.x - w / 2, e.y - h / 2, w, h); ctx.restore();
  }
  if (s.k < 0.02) return;
  const hk = kykResim("dc-halka"), u = (performance.now() / 1700) % 1; // duran kayığın çevresinde de su halkalanır
  if (hk) { const w = KYK.EN * (0.8 + 0.5 * u), h = w * hk.naturalHeight / hk.naturalWidth; ctx.save(); ctx.globalAlpha = 0.5 * Math.sin(u * Math.PI) * s.k; ctx.drawImage(hk, s.x - w / 2, s.y + KYK.AYAK + 10 - h / 2, w, h); ctx.restore(); }
  ctx.save(); ctx.translate(0, kayikSalinim(kimlik)); kykKare(ctx, s, 0); ctx.restore();
}
function kayikOnCiz(ctx, kimlik) {
  const s = kyk.durum.get(kimlik);
  if (!s || s.k < 0.02) return;
  ctx.save(); ctx.translate(0, kayikSalinim(kimlik)); kykKare(ctx, s, 1); ctx.restore();
}
