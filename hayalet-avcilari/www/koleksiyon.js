/* ============================================================
   HAYALET AVCILARI — TOPLANABİLİR KARTLAR VE ALBÜM (KOL1)
   Kullanıcı (19 Aralık 2026): "Toplanabilir şeyleri yapalım, bazıları seri olabilir seri tamamlanınca ödül koyabiliriz 50000 altın gibi".
   - 6 seri × 6 kart = 36 kart. Seri tamamlanınca altın ödülü (5.000 → 50.000); hepsi bitince ayrıca elmas.
   - Kart düşüşü yereldir (ağ alanı yok): herkes kendi albümünü doldurur. Boss yenilince herkese 1 kart; kendi vurduğun
     hayaletten küçük olasılıkla (elitte daha yüksek). Nadir seriler daha seyrek düşer; eksik kart çıkma olasılığı yüksektir.
   - Aynı kart tekrar çıkarsa altına çevrilir. Kart açılınca ekranın üstünde kısa bir kart gösterilir ve şirin bir ses çalar.
   - Kayıt: save.koleksiyon = { k: {kartId: adet}, s: [tamamlanan seri], r: rastgele durum, y: yeni görülmemiş, h: hepsi ödülü }.
   - Görseller ChatGPT paftasından (kol-<kart>.webp); yoksa emoji yedeği. Ses WebAudio ile üretilir (kredisiz). Rastgelelik kayıtlı tohumdan (belirlenimli).
   Sınama: test/kol1.test.mjs
   ============================================================ */

const KOL_SERILER = [
  { id: "oyuncak", e: "🧸", ad: "Hayalet Oyuncakları", odul: 5000, agirlik: 30, kartlar: [
    ["ayicik", "🧸", "Peluş Ayı"], ["yoyo", "🪀", "Yoyo"], ["ucurtma", "🪁", "Uçurtma"], ["robot", "🤖", "Robot"], ["tren", "🚂", "Oyuncak Tren"], ["balon", "🎈", "Balon"]] },
  { id: "tatli", e: "🍭", ad: "Tatlı Dükkânı", odul: 10000, agirlik: 24, kartlar: [
    ["lolipop", "🍭", "Lolipop"], ["kek", "🧁", "Kek"], ["halka", "🍩", "Halka Tatlı"], ["kurabiye", "🍪", "Kurabiye"], ["dondurma", "🍦", "Dondurma"], ["seker", "🍬", "Şeker"]] },
  { id: "fener", e: "🏮", ad: "Sihirli Fenerler", odul: 15000, agirlik: 18, kartlar: [
    ["kfener", "🏮", "Kırmızı Fener"], ["mum", "🕯️", "Mum"], ["elfeneri", "🔦", "El Feneri"], ["ampul", "💡", "Ampul"], ["kandil", "🪔", "Kandil"], ["yildiztozu", "✨", "Yıldız Tozu"]] },
  { id: "hayvan", e: "🐾", ad: "Hayvan Dostlar", odul: 20000, agirlik: 14, kartlar: [
    ["kedi", "🐱", "Kedi"], ["kopek", "🐶", "Köpek"], ["tilki", "🦊", "Tilki"], ["panda", "🐼", "Panda"], ["baykus", "🦉", "Baykuş"], ["kaplumbaga", "🐢", "Kaplumbağa"]] },
  { id: "uzay", e: "🚀", ad: "Uzay Macerası", odul: 30000, agirlik: 9, kartlar: [
    ["roket", "🚀", "Roket"], ["ufo", "🛸", "Uçan Daire"], ["gezegen", "🪐", "Gezegen"], ["ay", "🌙", "Ay"], ["kuyruklu", "☄️", "Kuyruklu Yıldız"], ["uzayli", "👽", "Uzaylı"]] },
  { id: "hazine", e: "👑", ad: "Altın Hazine", odul: 50000, agirlik: 5, kartlar: [
    ["tac", "👑", "Taç"], ["yuzuk", "💍", "Yüzük"], ["kupa", "🏆", "Kupa"], ["anahtar", "🗝️", "Altın Anahtar"], ["kese", "💰", "Hazine Kesesi"], ["tekboynuz", "🦄", "Tekboynuz"]] },
];
const KOL = {
  HEPSI_ELMAS: 200,           // bütün seriler tamamlanınca
  NORMAL_OLAS: 0.005,         // kendi vurduğun hayaletten kart olasılığı (bölüm başına +0,0001; en çok 0,012). KOL3 (kullanıcı, 19 Ara 2026:
                              // "çok çabuk bulundu bunlar") eskiden 0,012 / +0,0002 / 0,03, elit 0,15, boss her zaman
  ELIT_OLAS: 0.06,
  BOSS_OLAS: 0.5,
  TEKRAR_ALTIN: 25,           // tekrar kart: 25 × seri sırası (1-6) altın
  EKSIK_YENIDEN: 2,           // çıkan kart zaten varsa o seride kaç kez yeniden çekilir (eksik kart olasılığını artırır)
  KART_SN: 2600,
  // KPA1 (kullanıcı, 21 Ara 2026: "çok nadir bulunan kartlar olsun, ışıltılı, parıltılı, animasyonlu"): düşen her kart
  // %3 olasılıkla parıltılı çıkar. Albümde ayrı sayılır, gökkuşağı ışıltısıyla oynar; yeni parıltılı kart elmas verir.
  PARILTI_OLAS: 0.03,
  PARILTI_ELMAS: 30,
  PARILTI_SN: 3600,
};
const kolKartlar = []; // düz liste: { id, e, ad, seri, sira }
KOL_SERILER.forEach((s, si) => s.kartlar.forEach(([id, e, ad]) => kolKartlar.push({ id, e, ad, seri: si })));
const kolKartBul = (id) => kolKartlar.find((k) => k.id === id) || null;

// Kayıt alanını kurar / onarır (bozuk veride sessizce sıfırlar)
function kolKayit() {
  if (typeof save !== "object" || !save) return null;
  let k = save.koleksiyon;
  if (!k || typeof k !== "object" || Array.isArray(k)) k = save.koleksiyon = {};
  if (!k.k || typeof k.k !== "object" || Array.isArray(k.k)) k.k = {};
  for (const id of Object.keys(k.k)) { const n = Math.floor(Number(k.k[id])); if (!kolKartBul(id) || !(n > 0)) delete k.k[id]; else k.k[id] = Math.min(n, 9999); }
  if (!k.p || typeof k.p !== "object" || Array.isArray(k.p)) k.p = {};
  for (const id of Object.keys(k.p)) { const n = Math.floor(Number(k.p[id])); if (!kolKartBul(id) || !(n > 0)) delete k.p[id]; else k.p[id] = Math.min(n, 9999); }
  if (!Array.isArray(k.s)) k.s = [];
  k.s = k.s.filter((s, i, a) => KOL_SERILER.some((x) => x.id === s) && a.indexOf(s) === i);
  if (!Number.isFinite(k.r) || k.r <= 0) k.r = ((Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0) || 0x9E3779B9;
  k.y = Math.max(0, Math.floor(Number(k.y) || 0));
  k.h = !!k.h;
  return k;
}

// Kalıcı rastgele üreteç (mulberry32): durum kayıtta durur
function kolRast() {
  const k = kolKayit();
  let a = (k.r = (k.r + 0x6D2B79F5) >>> 0);
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}

function kolSeriSayi(si) {
  const k = kolKayit();
  return KOL_SERILER[si].kartlar.filter(([id]) => k && k.k[id] > 0).length;
}
function kolToplamSayi() {
  const k = kolKayit();
  return k ? kolKartlar.filter((x) => k.k[x.id] > 0).length : 0;
}

// Ağırlıklı seri, sonra seride kart; kart zaten varsa EKSIK_YENIDEN kez yeniden çekilir
function kolKartSec() {
  const k = kolKayit();
  const top = KOL_SERILER.reduce((a, s) => a + s.agirlik, 0);
  let r = kolRast() * top, si = 0;
  for (; si < KOL_SERILER.length - 1; si++) { r -= KOL_SERILER[si].agirlik; if (r < 0) break; }
  const kartlar = KOL_SERILER[si].kartlar;
  let id = kartlar[Math.floor(kolRast() * kartlar.length)][0];
  for (let i = 0; i < KOL.EKSIK_YENIDEN && k.k[id] > 0; i++) id = kartlar[Math.floor(kolRast() * kartlar.length)][0];
  return id;
}

// Kartı albüme ekler; tekrar ise altın, seri tamamlanırsa ödül. Döner: { id, yeni, altin, seri: tamamlanan seri | null, hepsi }
function kolKartVer(id, x, y, parilti = false) {
  const k = kolKayit();
  const kart = kolKartBul(id);
  if (!k || !kart) return null;
  const sonuc = { id, yeni: !(k.k[id] > 0), altin: 0, seri: null, hepsi: false, parilti: !!parilti, pYeni: false, elmas: 0 };
  k.k[id] = (k.k[id] || 0) + 1;
  if (parilti) {
    sonuc.pYeni = !(k.p[id] > 0);
    k.p[id] = (k.p[id] || 0) + 1;
    if (sonuc.pYeni) { sonuc.elmas = KOL.PARILTI_ELMAS; save.elmas = (save.elmas || 0) + KOL.PARILTI_ELMAS; k.y++; }
  }
  if (sonuc.yeni) {
    k.y++;
    const s = KOL_SERILER[kart.seri];
    if (!k.s.includes(s.id) && kolSeriSayi(kart.seri) === s.kartlar.length) {
      k.s.push(s.id); sonuc.seri = s.id; sonuc.altin += s.odul;
    }
    if (!k.h && kolToplamSayi() === kolKartlar.length) { k.h = true; sonuc.hepsi = true; save.elmas = (save.elmas || 0) + KOL.HEPSI_ELMAS; }
  } else if (!parilti) sonuc.altin += KOL.TEKRAR_ALTIN * (kart.seri + 1);
  if (sonuc.altin) save.para = (save.para || 0) + sonuc.altin;
  if (typeof gorevOlay === "function") gorevOlay("kart"); // GOR1
  if (typeof persistSave === "function") persistSave();
  kolGoster(sonuc, x, y);
  kolRozetGuncelle();
  return sonuc;
}

// Hayalet ölümü (killGhost ve istemcide hayaletGitti çağırır). bana: son vuruş bu oyuncunun
function kolOlum(g, bana) {
  if (!g || typeof game !== "object" || !game) return null;
  let olas = 0;
  if (g.isBoss) olas = KOL.BOSS_OLAS;
  else if (bana) olas = g.elit ? KOL.ELIT_OLAS : Math.min(0.012, KOL.NORMAL_OLAS + (game.level || 1) * 0.0001);
  if (!(olas > 0) || kolRast() >= olas) return null;
  const id = kolKartSec();
  return kolYereBirak(id, g.x, g.y, kolRast() < KOL.PARILTI_OLAS);
}

// ---- KOL2: kart yere düşer, ışıldar; avcı üstünden geçince toplanır (bulma hissi) ----
// Kart hayaletin düştüğü yerde zıplayarak belirir, ters yüzü (seri simgesi) görünür; yaklaşınca avcıya doğru süzülür.
// Bölüm değişince ya da oyun bitince yerde kalan kartlar kaybolmaz: hemen albüme eklenir (çocuk kartını kaçırmasın).
const KOL_YER = { TOPLA: 40, CEK: 85, CEK_HIZ: 520, DUSUS: 0.55 };
const kolYerdekiler = []; // { id, x, y, t, sx, sy, cek }
let _kolYerBolum = null;
function kolYereBirak(id, x, y, parilti = false) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || typeof game !== "object" || !game || !game.running) return kolKartVer(id, x, y, parilti);
  const n = kolYerdekiler.length;
  const yan = ((n * 37) % 5 - 2) * 14; // aynı yere düşenler üst üste binmesin
  kolYerdekiler.push({ id, x: x + yan, y: y + 18, t: 0, sx: x, sy: y, cek: false, parilti: !!parilti });
  _kolYerBolum = game.level;
  kolSes(parilti ? "parilti" : "dus");
  return { id, yerde: true, parilti: !!parilti };
}
const kolPatlamalar = []; // toplama anındaki yıldız halkası { x, y, t }
function kolYerdekiTopla(i) {
  const o = kolYerdekiler[i];
  kolYerdekiler.splice(i, 1);
  if (kolPatlamalar.length < 6) kolPatlamalar.push({ x: o.x, y: o.y - 22, t: 0 });
  return kolKartVer(o.id, o.x, o.y, o.parilti);
}
function kolYerdekileriVer() { while (kolYerdekiler.length) kolYerdekiTopla(0); }
function kolGuncelle(dt) {
  for (let i = kolPatlamalar.length - 1; i >= 0; i--) if ((kolPatlamalar[i].t += dt) > 0.5) kolPatlamalar.splice(i, 1);
  if (!kolYerdekiler.length) return;
  if (typeof game !== "object" || !game || !game.running || game.level !== _kolYerBolum) { kolYerdekileriVer(); return; }
  if (game.paused) return;
  const P = game.player;
  for (let i = kolYerdekiler.length - 1; i >= 0; i--) {
    const o = kolYerdekiler[i];
    o.t += dt;
    if (o.t < KOL_YER.DUSUS || !P || P.dead) continue;
    const dx = P.x - o.x, dy = P.y - o.y, d = Math.hypot(dx, dy);
    if (d < KOL_YER.CEK) o.cek = true;
    if (o.cek && d > 1) { const a = Math.min(d, KOL_YER.CEK_HIZ * dt * (1 + o.t * 0.5)); o.x += dx / d * a; o.y += dy / d * a; }
    if (Math.hypot(P.x - o.x, P.y - o.y) < KOL_YER.TOPLA) kolYerdekiTopla(i);
  }
}
// Görseller ChatGPT paftası KD01'den (kolyer-*); resim yüklenmemişse basit kod yedeği
function kolResim(ctx, ad, x, y, w, h, alfa = 1) {
  const im = typeof gorsel === "function" ? gorsel(ad) : null;
  if (!im) return false;
  ctx.save(); ctx.globalAlpha *= alfa; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.restore();
  return true;
}
function kolYerCiz(ctx) {
  if (typeof game !== "object" || !game || !game.running) return;
  const az = typeof aeAzHareket === "function" && aeAzHareket(), simdi = performance.now() / 1000;
  for (const p of kolPatlamalar) {
    const f = p.t / 0.5, r = 50 + f * 70;
    if (!kolResim(ctx, "kolyer-patlama", p.x, p.y, r * 2, r * 2, 1 - f)) {
      ctx.save(); ctx.globalAlpha = 1 - f; ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.7, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  for (const o of kolYerdekiler) {
    const kart = kolKartBul(o.id);
    if (!kart) continue;
    const seri = KOL_SERILER[kart.seri];
    const f = Math.min(1, o.t / KOL_YER.DUSUS);
    // düşüş: hayaletin yerinden kavisle yere; sonra yavaşça süzülür
    const x = o.sx + (o.x - o.sx) * (o.cek ? 1 : f), zip = o.cek ? 0 : Math.sin(f * Math.PI) * 46;
    const yer = o.cek ? o.y : o.sy + (o.y - o.sy) * f;
    const y = yer - zip - (az || f < 1 ? 4 : 10 + Math.sin(simdi * 3 + o.sx) * 5);
    const isik = 0.75 + (az ? 0 : Math.sin(simdi * 4 + o.sy) * 0.25);
    if (o.parilti) { // KPA1: yerdeki parıltılı kartın çevresinde dönen gökkuşağı halesi
      const hue = (simdi * 120 + o.sx) % 360, r0 = 34 + (az ? 0 : Math.sin(simdi * 6) * 5);
      const g = ctx.createRadialGradient(x, yer - 28, 4, x, yer - 28, r0 * 1.6);
      g.addColorStop(0, `hsla(${hue},100%,80%,0.75)`); g.addColorStop(0.5, `hsla(${(hue + 120) % 360},100%,65%,0.35)`); g.addColorStop(1, `hsla(${(hue + 240) % 360},100%,60%,0)`);
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yer - 28, r0 * 1.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // yerde ışık havuzu ve yükselen ışın
    if (!kolResim(ctx, "kolyer-havuz", x, yer, 104, 46, isik)) {
      const g = ctx.createRadialGradient(x, yer, 2, x, yer, 44);
      g.addColorStop(0, `rgba(255,236,140,${0.6 * isik})`); g.addColorStop(1, "rgba(255,236,140,0)");
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, yer, 44, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (!az) kolResim(ctx, "kolyer-isin", x, yer - 58, 40, 120, 0.55 * isik);
    // ters yüzü dönük kart (seri resmi); ne çıkacağı toplanınca görünür
    const don = az ? 1 : Math.abs(Math.cos(simdi * 1.6 + o.sx * 0.01)) * 0.7 + 0.3, w = 38, h = 50;
    ctx.save();
    ctx.translate(x, y - h / 2);
    ctx.scale(don, 1);
    kolResim(ctx, "kolyer-kure", 0, 0, 70, 70, 0.5 * isik);
    if (!kolResim(ctx, "kolyer-arka-" + seri.id, 0, 0, w, h)) {
      ctx.fillStyle = "#7c3aed"; ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
      ctx.font = "20px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(seri.e, 0, 1);
    }
    ctx.restore();
    // ışıltı yıldızcıkları kartın çevresinde döner
    if (!az) for (let k = 0, kn = o.parilti ? 8 : 3; k < kn; k++) {
      const a = simdi * 2 + k * 2.1 + o.sx, r = 24 + (k * 7) % 10, sn = (Math.sin(simdi * 5 + k * 1.7) + 1) / 2;
      const yx = x + Math.cos(a) * r, yy = y - h / 2 + Math.sin(a) * r * 0.8, b = 10 + sn * 8;
      if (!kolResim(ctx, "kolyer-parilti", yx, yy, b, b, sn)) {
        ctx.save(); ctx.globalAlpha = sn; ctx.fillStyle = "#fffbe6"; ctx.fillRect(yx - 2, yy - 2, 4, 4); ctx.restore();
      }
    }
  }
}

// KPA1: parıltılı kartın ışıltı katmanları (gökkuşağı süpürmesi, dönen yıldızcıklar: ChatGPT parıltı resmi kodla oynatılır)
function kolParlakKatman() {
  const yildiz = typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI["kolyer-parilti"]
    ? '<img src="gorsel/kolyer-parilti.webp" alt="" draggable="false">' : "✦";
  return `<span class="kol-holo" aria-hidden="true"></span><span class="kol-yildizlar" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="y${i}">${yildiz}</i>`).join("")}</span>`;
}
function kolSimgeHtml(kart, sinif = "") {
  const ad = "kol-" + kart.id;
  if (typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[ad]) return `<img class="kol-resim ${sinif}" src="gorsel/${ad}.webp" alt="" draggable="false">`;
  return `<span class="kol-emoji ${sinif}">${kart.e}</span>`;
}

// Şirin sesler: kart (parlak arpej), tekrar (iki kısa nota), seri (küçük fanfar)
function kolSes(tur) {
  if (typeof audio === "undefined" || !audio || !audio.enabled) return false;
  if (typeof audio.init === "function" && !audio.ctx) audio.init();
  const ctx = audio.ctx;
  if (!ctx) return false;
  const notalar = tur === "parilti" ? [1047, 1319, 1568, 2093, 2637, 2093, 2637, 3136] : tur === "dus" ? [1319, 1568, 2093] : tur === "seri" ? [523, 659, 784, 1047, 784, 1047, 1319] : tur === "tekrar" ? [784, 988] : [880, 1109, 1319, 1760];
  const adim = tur === "seri" ? 0.11 : tur === "parilti" ? 0.06 : tur === "dus" ? 0.05 : 0.07;
  const v = 0.15 * (typeof audio._v === "function" ? audio._v("sfx") : 1);
  const t0 = ctx.currentTime + 0.01;
  notalar.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = i % 2 ? "triangle" : "sine";
    const b = t0 + i * adim;
    o.frequency.setValueAtTime(f, b);
    g.gain.setValueAtTime(0.0001, b);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v || 0), /* SHB1: ses kapalıyken v=0 üstel rampada hata veriyordu */ b + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, b + adim * (i === notalar.length - 1 ? 4 : 1.8));
    o.connect(g); g.connect(ctx.destination);
    o.start(b); o.stop(b + adim * 4.2);
  });
  return true;
}

// Kart açılış bildirimi (BLD1: oyunda sağ üstteki yığında; dokunmayı engellemez)
function kolGoster(s, x, y) {
  const kart = kolKartBul(s.id);
  if (!kart) return;
  const seri = KOL_SERILER[kart.seri];
  if (s.parilti) {
    document.querySelectorAll(".kol-bildirim").forEach((e) => e.remove());
    const el = document.createElement("div");
    el.className = "kol-bildirim parilti";
    el.innerHTML = `<div class="kol-bildirim-simge kol-parlak">${kolSimgeHtml(kart)}${kolParlakKatman()}</div><div class="kol-bildirim-yazi"><b class="kol-yeni">✨ ${escapeHtml(t("PARILTILI KART!"))}</b>` +
      `<span class="kol-ad"></span><small>${s.pYeni ? `+${KOL.PARILTI_ELMAS} 💎` : escapeHtml(t("Çok nadir!"))}</small></div>`;
    el.querySelector(".kol-ad").textContent = t(kart.ad);
    bildirimKap().appendChild(el);
    setTimeout(() => { el.classList.add("cik"); setTimeout(() => el.remove(), 450); }, KOL.PARILTI_SN);
    try { kolSes("parilti"); } catch (_) { /* ses hatası oyunu kesmesin */ }
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([40, 30, 40, 30, 120]);
    if (s.seri || s.hepsi) setTimeout(() => kolSeriKutla(s), 1400);
    return;
  }
  if (!s.yeni) {
    if (typeof showFloat === "function" && Number.isFinite(x)) showFloat(`${kart.e} +${s.altin} 💰`, x, y - 30, "#fbbf24");
    kolSes("tekrar");
    return;
  }
  document.querySelectorAll(".kol-bildirim").forEach((e) => e.remove()); // üst üste binmesin
  const el = document.createElement("div");
  el.className = "kol-bildirim";
  el.innerHTML = `<div class="kol-bildirim-simge">${kolSimgeHtml(kart)}</div><div class="kol-bildirim-yazi"><b class="kol-yeni">${escapeHtml(t("YENİ KART!"))}</b>` +
    `<span class="kol-ad"></span><small>${seri.e} ${escapeHtml(t(seri.ad))} ${kolSeriSayi(kart.seri)}/${seri.kartlar.length}</small></div>`;
  el.querySelector(".kol-ad").textContent = t(kart.ad);
  bildirimKap().appendChild(el);
  setTimeout(() => { el.classList.add("cik"); setTimeout(() => el.remove(), 450); }, KOL.KART_SN);
  try { kolSes("kart"); } catch (_) { /* SHB1: ses hatası oyun karesini kesmesin */ }
  if (s.seri || s.hepsi) setTimeout(() => kolSeriKutla(s), 900);
}

function kolSeriKutla(s) {
  const seri = KOL_SERILER.find((x) => x.id === s.seri);
  document.querySelectorAll(".kol-kutlama").forEach((e) => e.remove()); // üst üste binmesin: yalnız en yenisi
  const el = document.createElement("div");
  el.className = "kol-kutlama";
  const satirlar = [];
  if (seri) satirlar.push(`<div class="kol-kutlama-simge">${seri.e}</div><h3>${escapeHtml(t("SERİ TAMAM!"))}</h3><p>${escapeHtml(t(seri.ad))}</p><p class="kol-kutlama-odul">+${seri.odul.toLocaleString("tr-TR")} 💰</p>`);
  if (s.hepsi) satirlar.push(`<h3>${escapeHtml(t("BÜTÜN ALBÜM TAMAM!"))}</h3><p class="kol-kutlama-odul">+${KOL.HEPSI_ELMAS} 💎</p>`);
  el.innerHTML = `<div class="kol-kutlama-kutu">${satirlar.join("")}<small>${escapeHtml(t("Kapatmak için dokun"))}</small></div>`;
  const kapat = () => { el.classList.add("cik"); setTimeout(() => el.remove(), 350); };
  el.addEventListener("click", kapat);
  bildirimKap().appendChild(el);
  setTimeout(kapat, 4500);
  kolSes("seri");
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([80, 40, 80, 40, 160]);
}

// Albüm ekranı
function albumAc() {
  const k = kolKayit();
  if (!k) return;
  let el = document.getElementById("kol-album");
  if (!el) {
    el = document.createElement("div");
    el.id = "kol-album"; el.className = "kol-album";
    el.addEventListener("click", (e) => { if (e.target === el) albumKapat(); });
    document.body.appendChild(el);
  }
  const toplam = kolToplamSayi(), pToplam = kolKartlar.filter((x) => k.p[x.id] > 0).length;
  let h = `<div class="kol-album-kutu"><div class="kol-album-ust"><h2>📒 ${escapeHtml(t("Albüm"))}</h2><span class="kol-album-say">${toplam}/${kolKartlar.length}</span><span class="kol-album-say kol-p-say">✨ ${pToplam}/${kolKartlar.length}</span>` +
    `<button class="kol-kapat" onclick="albumKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<p class="kol-album-ipucu">${escapeHtml(t("Hayaletleri yakala, kartları topla! Boss'tan kart çıkma şansı yüksek. Seriyi tamamla, altını kap."))}</p>`;
  KOL_SERILER.forEach((s, si) => {
    const n = kolSeriSayi(si), tamam = k.s.includes(s.id);
    h += `<section class="kol-seri${tamam ? " tamam" : ""}"><div class="kol-seri-ust"><b>${s.e} ${escapeHtml(t(s.ad))}</b><span>${n}/${s.kartlar.length}</span>` +
      `<span class="kol-seri-odul">${tamam ? "✅ " : "🎁 "}${s.odul.toLocaleString("tr-TR")} 💰</span></div>` +
      `<div class="kol-cubuk"><i style="width:${Math.round((n / s.kartlar.length) * 100)}%"></i></div><div class="kol-kartlar">`;
    for (const [id] of s.kartlar) {
      const kart = kolKartBul(id), adet = k.k[id] || 0, pa = k.p[id] || 0;
      h += adet > 0
        ? `<div class="kol-kart var${pa ? " kol-parlak" : ""}" title="${escapeHtml(t(kart.ad))}">${kolSimgeHtml(kart)}<span class="kol-kart-ad">${escapeHtml(t(kart.ad))}</span>${adet > 1 ? `<span class="kol-adet">×${adet}</span>` : ""}${pa ? `<span class="kol-p-rozet">✨${pa > 1 ? pa : ""}</span>${kolParlakKatman()}` : ""}</div>`
        : `<div class="kol-kart yok"><span class="kol-soru">?</span></div>`;
    }
    h += `</div></section>`;
  });
  h += `<p class="kol-album-alt">✨ ${escapeHtml(t("Çok nadiren parıltılı kart çıkar; her yeni parıltılı kart"))} +${KOL.PARILTI_ELMAS} 💎</p>`;
  h += `<p class="kol-album-alt">${escapeHtml(t("Aynı kart tekrar çıkarsa altına dönüşür."))} · ${escapeHtml(t("Bütün albüm:"))} +${KOL.HEPSI_ELMAS} 💎</p></div>`;
  el.innerHTML = h;
  el.classList.add("acik");
  k.y = 0;
  if (typeof persistSave === "function") persistSave();
  kolRozetGuncelle();
}
function albumKapat() {
  const el = document.getElementById("kol-album");
  if (el) el.classList.remove("acik");
}

function kolRozetGuncelle() {
  const r = document.getElementById("menu-album-rozet");
  if (!r) return;
  const k = kolKayit(), n = k ? k.y : 0;
  r.textContent = n > 9 ? "9+" : String(n);
  r.style.display = n > 0 ? "" : "none";
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") albumKapat(); });
setTimeout(kolRozetGuncelle, 500);
