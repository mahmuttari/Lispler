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
  NORMAL_OLAS: 0.012,         // kendi vurduğun hayaletten kart olasılığı (bölüm başına +0,0002; en çok 0,03)
  ELIT_OLAS: 0.15,
  TEKRAR_ALTIN: 25,           // tekrar kart: 25 × seri sırası (1-6) altın
  EKSIK_YENIDEN: 2,           // çıkan kart zaten varsa o seride kaç kez yeniden çekilir (eksik kart olasılığını artırır)
  KART_SN: 2600,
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
function kolKartVer(id, x, y) {
  const k = kolKayit();
  const kart = kolKartBul(id);
  if (!k || !kart) return null;
  const sonuc = { id, yeni: !(k.k[id] > 0), altin: 0, seri: null, hepsi: false };
  k.k[id] = (k.k[id] || 0) + 1;
  if (sonuc.yeni) {
    k.y++;
    const s = KOL_SERILER[kart.seri];
    if (!k.s.includes(s.id) && kolSeriSayi(kart.seri) === s.kartlar.length) {
      k.s.push(s.id); sonuc.seri = s.id; sonuc.altin += s.odul;
    }
    if (!k.h && kolToplamSayi() === kolKartlar.length) { k.h = true; sonuc.hepsi = true; save.elmas = (save.elmas || 0) + KOL.HEPSI_ELMAS; }
  } else sonuc.altin += KOL.TEKRAR_ALTIN * (kart.seri + 1);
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
  if (g.isBoss) olas = 1;
  else if (bana) olas = g.elit ? KOL.ELIT_OLAS : Math.min(0.03, KOL.NORMAL_OLAS + (game.level || 1) * 0.0002);
  if (!(olas > 0) || kolRast() >= olas) return null;
  return kolKartVer(kolKartSec(), g.x, g.y);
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
  const notalar = tur === "seri" ? [523, 659, 784, 1047, 784, 1047, 1319] : tur === "tekrar" ? [784, 988] : [880, 1109, 1319, 1760];
  const adim = tur === "seri" ? 0.11 : 0.07;
  const v = 0.15 * (typeof audio._v === "function" ? audio._v("sfx") : 1);
  const t0 = ctx.currentTime + 0.01;
  notalar.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = i % 2 ? "triangle" : "sine";
    const b = t0 + i * adim;
    o.frequency.setValueAtTime(f, b);
    g.gain.setValueAtTime(0.0001, b);
    g.gain.exponentialRampToValueAtTime(v, b + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, b + adim * (i === notalar.length - 1 ? 4 : 1.8));
    o.connect(g); g.connect(ctx.destination);
    o.start(b); o.stop(b + adim * 4.2);
  });
  return true;
}

// Kart açılış bildirimi (ekranın üstünde, dokunmayı engellemez)
function kolGoster(s, x, y) {
  const kart = kolKartBul(s.id);
  if (!kart) return;
  const seri = KOL_SERILER[kart.seri];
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
  document.body.appendChild(el);
  setTimeout(() => { el.classList.add("cik"); setTimeout(() => el.remove(), 450); }, KOL.KART_SN);
  kolSes("kart");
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
  document.body.appendChild(el);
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
  const toplam = kolToplamSayi();
  let h = `<div class="kol-album-kutu"><div class="kol-album-ust"><h2>📒 ${escapeHtml(t("Albüm"))}</h2><span class="kol-album-say">${toplam}/${kolKartlar.length}</span>` +
    `<button class="kol-kapat" onclick="albumKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<p class="kol-album-ipucu">${escapeHtml(t("Hayaletleri yakala, kartları topla! Boss her zaman kart bırakır. Seriyi tamamla, altını kap."))}</p>`;
  KOL_SERILER.forEach((s, si) => {
    const n = kolSeriSayi(si), tamam = k.s.includes(s.id);
    h += `<section class="kol-seri${tamam ? " tamam" : ""}"><div class="kol-seri-ust"><b>${s.e} ${escapeHtml(t(s.ad))}</b><span>${n}/${s.kartlar.length}</span>` +
      `<span class="kol-seri-odul">${tamam ? "✅ " : "🎁 "}${s.odul.toLocaleString("tr-TR")} 💰</span></div>` +
      `<div class="kol-cubuk"><i style="width:${Math.round((n / s.kartlar.length) * 100)}%"></i></div><div class="kol-kartlar">`;
    for (const [id] of s.kartlar) {
      const kart = kolKartBul(id), adet = k.k[id] || 0;
      h += adet > 0
        ? `<div class="kol-kart var" title="${escapeHtml(t(kart.ad))}">${kolSimgeHtml(kart)}<span class="kol-kart-ad">${escapeHtml(t(kart.ad))}</span>${adet > 1 ? `<span class="kol-adet">×${adet}</span>` : ""}</div>`
        : `<div class="kol-kart yok"><span class="kol-soru">?</span></div>`;
    }
    h += `</div></section>`;
  });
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
