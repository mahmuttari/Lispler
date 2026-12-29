/* ============================================================
   HAYALET AVCILARI — SÜRELİ TOTEM KULELER (TOT1)
   Karakter geliştirildikçe açılan, savaşta oyuncunun durduğu yere dikilen süreli kuleler. Hiçbir satın alma gerekmez: açılma yalnız
   seçili karakterin toplam geliştirme seviyesine (hız + hasar + atış hızı + menzil, 0-40) bağlıdır (save.upgradesByChar[ck]).
     toplam ≥  8  🏹 Ok Totemi     (saldırı)  22 sn, 220 px, en yakın hayalete 0,6 sn'de bir ok; hasar karakterin hasar seviyesiyle büyür
     toplam ≥ 16  🛡️ Kalkan Totemi (savunma)  18 sn, 140 px aura: düşman mermisini söndürür, içerdeki oyuncu hasarın yarısını almaz
                                              (ikinci her vuruş emilir), aura içindeki hayaletler %30 yavaşlar
     toplam ≥ 24  ⚡ Şimşek Totemi (saldırı)  15 sn, 1,2 sn'de bir 3 hayalete zincir şimşek
   Her totemin bekleme süresi 75 sn (dikildiği andan); aynı türden aynı anda 1. Boss'a toplam hasar bir totem ömründe boss canının
   en çok %10'u. Sayılar DENGE.totem'de (game.js).
   TOT3: her totemin oyun parasıyla yükselen seviyesi 1-5 (save.totemSv; hesap geneli, açılma yine karakter geliştirmesine bağlı; değerler
   DENGE.totem.sv): süre, hasar, menzil/aura, bekleme, şimşek hedef sayısı, kalkan emme oranı ve sv5'te can yenileme, boss tavanı.
   Dikilen totem dikildiği andaki seviyesini taşır (tt.sv); sonradan yükseltme o totemi değiştirmez. Totemin tabanında seviye kadar yıldız,
   sv5'te altın parıltı. TOT4 (11 Ara 2026): totemler Firebase oyuncu kaydının `tt` alanıyla öbür oyunculara gider; onlarda yalnız görsel kopya çizilir (hasar ve etkiler sahibinde).
   Hepsi deterministiktir: Math.random yok (yer arama da sabit halka düzeninde). Hareketin hepsi kodla: yerden yükselme, sönme,
   ok uçuşu, aura nabzı, şimşek çizgisi; yalnız parçaların resmi ChatGPT'den (totem-ok, totem-kalkan, totem-simsek, totem-ok-mermi,
   totem-aura, totem-kivilcim). Az hareket tercihinde yükselme/nabız/titreme yoktur.
   Çevrimiçi: YENİ ALAN/OLAY YOK. İstemci hasarı mevcut "hit" olayıyla (uzaktanVur) yollar, söndürdüğü düşman mermisini mevcut
   "mermi" olayıyla (mermiBitti) bitirir; boss payı istemcide tavanlanır. Aura yavaşlatması hayaleti yöneten kurucuda/tek kişilikte
   işler (istemcide yavaşlatma yok); hasar azaltma ve mermi söndürme herkeste yerel çalışır.
   ============================================================ */

const TOTEM_TURLER = ["ok", "kalkan", "simsek"];
const TOTEM_IKON = { ok: "🏹", kalkan: "🛡️", simsek: "⚡" };
const TOTEM_RENK = { ok: "#f59e0b", kalkan: "#22d3ee", simsek: "#a78bfa" };
function totemAd(tur) { return tur === "ok" ? t("Ok Totemi") : tur === "kalkan" ? t("Kalkan Totemi") : t("Şimşek Totemi"); }
function totemAciklama(tur) {
  return tur === "ok" ? t("Yakındaki hayaletlere ok atar.")
    : tur === "kalkan" ? t("Düşman mermilerini söndürür, hasarı azaltır, hayaletleri yavaşlatır.")
      : t("Zincir şimşekle 3 hayalete vurur.");
}

// _tot: bir oyuna (game.player) bağlı durum. Havuzlar baştan kurulur: kare başına nesne yok.
let _tot = null;
let _totSonYazi = "";

function totemYeni() {
  const oklar = [], simsekler = [];
  for (let i = 0; i < 16; i++) oklar.push({ act: false, g: null, x0: 0, y0: 0, tx: 0, ty: 0, t: 0, dur: 0, dmg: 0, tt: null });
  for (let i = 0; i < 4; i++) simsekler.push({ act: false, t: 0, n: 0, x: [0, 0, 0, 0, 0, 0], y: [0, 0, 0, 0, 0, 0], tohum: 0 });
  return { oyuncu: game.player, bekle: { ok: 0, kalkan: 0, simsek: 0 }, bekleMax: { ok: DENGE.totem.bekleme, kalkan: DENGE.totem.bekleme, simsek: DENGE.totem.bekleme }, t: { ok: null, kalkan: null, simsek: null }, oklar, simsekler, say: 0, azaltBirik: 0, bildirildi: false };
}
function totemBayatTemizle() {
  if (!game || !game.player) { _tot = null; return null; }
  if (!_tot || _tot.oyuncu !== game.player) _tot = totemYeni();
  return _tot;
}
function totemDurum() { return totemBayatTemizle(); }
// DNT-C-7: bölüm değişince etkin totemler ve havadaki ok/şimşekler silinir (eski haritanın koordinatında kalmasın); bekleme süreleri kalır
function totemBolumSifirla() {
  const S = _tot;
  if (!S) return;
  for (const tur of TOTEM_TURLER) S.t[tur] = null; // DNT-C-7
  for (const o of S.oklar) { o.act = false; o.g = null; o.tt = null; } // DNT-C-7
  for (const s of S.simsekler) s.act = false; // DNT-C-7
  totemDugmeYaz(true); // DNT-C-7: düğme halkası güncellensin
}

// TOT4: kendi etkin totemlerini Firebase `tt` alanı için metne çevirir; imza kalan süre hariçtir.
function totemKodla() {
  if (!game || !game.player || game.player.dead) return { metin: "", imza: "" };
  const S = _tot;
  if (!S || S.oyuncu !== game.player) return { metin: "", imza: "" };
  const harf = { ok: "o", kalkan: "k", simsek: "s" };
  const metinP = [], imzaP = [];
  for (const tur of TOTEM_TURLER) {
    const tt = S.t[tur];
    if (!tt) continue;
    const x = Math.round(tt.x), y = Math.round(tt.y);
    const sv = Math.max(1, Math.min(5, Number(tt.sv) || 1));
    const sure10 = Math.round(tt.sure * 10);
    const kalan10 = Math.max(0, Math.round((tt.sure - tt.t) * 10));
    metinP.push(`${harf[tur]},${x},${y},${sv},${sure10},${kalan10}`);
    imzaP.push(`${harf[tur]},${x},${y},${sv},${sure10}`);
  }
  return { metin: metinP.join(";"), imza: imzaP.join(";") };
}

// TOT4: Firebase `tt` metnini uzak totem görsellerine ayırır; aynı imzada bitiş ve görsel kopya korunur.
function totemAyristir(metin, onceki, simdiMs) {
  if (typeof metin !== "string" || !metin) return [];
  const harfTur = { o: "ok", k: "kalkan", s: "simsek" };
  const eski = Array.isArray(onceki) ? onceki : [];
  const sonuc = [];
  for (const parca of metin.split(";")) {
    if (sonuc.length >= 3) break;
    const p = parca.split(",");
    if (p.length < 6) continue;
    const tur = harfTur[p[0]];
    if (!tur) continue;
    const x = Number(p[1]), y = Number(p[2]), svHam = Number(p[3]), sure10 = Number(p[4]), kalan10 = Number(p[5]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(svHam) || !Number.isFinite(sure10) || !Number.isFinite(kalan10)) continue;
    const sv = Math.max(1, Math.min(5, Math.round(svHam)));
    const sure = sure10 / 10;
    const imza = `${tur},${x},${y},${sv},${sure}`;
    const o = { tur, x, y, sv, sure, bitis: simdiMs + kalan10 * 100, imza };
    for (const e of eski) {
      if (e && e.imza === imza) { o.bitis = e.bitis; if (e._g) o._g = e._g; break; }
    }
    sonuc.push(o);
  }
  return sonuc;
}

// ---- Açılma ----
function totemToplamSv(ck) {
  const u = typeof save === "object" && save && save.upgradesByChar && save.upgradesByChar[ck];
  if (!u) return 0;
  let n = 0;
  for (const k of ["speed", "damage", "fireRate", "range"]) n += Math.max(0, Math.min(10, Number(u[k]) | 0));
  return n;
}
function totemEsik(tur) { return DENGE.totem.esik[tur]; }
function totemAcikMi(tur, ck) {
  ck = ck || (game && game.player && game.player.charKey) || (save && save.selectedChar);
  return totemToplamSv(ck) >= totemEsik(tur);
}
function totemKademe(ck) { let n = 0; for (const tur of TOTEM_TURLER) if (totemAcikMi(tur, ck)) n++; return n; }
function totemSeviye(ck) {
  const u = typeof save === "object" && save && save.upgradesByChar && save.upgradesByChar[ck];
  return u ? Math.max(0, Math.min(10, Number(u.damage) | 0)) : 0;
}

// ---- TOT3: seviyeler (hesap geneli; oyun parasıyla 1-5) ----
function totemSvAl(tur) {
  const v = typeof save === "object" && save && save.totemSv ? Math.floor(Number(save.totemSv[tur])) : 1;
  return Number.isFinite(v) ? Math.max(1, Math.min(DENGE.totem.sv.max, v)) : 1;
}
// Bir totemin seviye sv'deki sayıları (dikildiği anda tt'ye kopyalanır)
function totemParam(tur, sv) {
  const c = DENGE.totem, k = c.sv, d = Math.max(0, Math.min(k.max, sv) - 1), o = c[tur];
  const p = { sv: d + 1, sure: o.sure * (1 + k.sure * d), bekleme: c.bekleme - k.bekleme * d, bossOran: k.bossOran[d] };
  if (tur === "kalkan") { p.aura = o.aura * (1 + k.menzil * d); p.emme = k.emme[d]; p.yenile = d + 1 >= k.yenileSv; }
  else {
    p.menzil = o.menzil * (1 + k.menzil * d); p.hasarEk = k.hasar * d;
    if (tur === "simsek") p.hedef = k.simsekHedef[d];
  }
  return p;
}
function totemYukseltBilgi(tur, ck) {
  const k = DENGE.totem.sv, sv = totemSvAl(tur), son = sv >= k.max;
  const maliyet = son ? 0 : k.maliyet[tur][sv - 1];
  return { sv, max: k.max, acik: totemAcikMi(tur, ck), son, maliyet, eksik: Math.max(0, maliyet - ((save && save.para) || 0)) };
}
// Oyun parasıyla bir seviye yükseltir (yalnız para; açılmamış totem yükseltilemez). true = yapıldı
function totemYukselt(tur, ck) {
  if (TOTEM_TURLER.indexOf(tur) < 0 || !save) return false;
  ck = ck || save.selectedChar;
  const b = totemYukseltBilgi(tur, ck);
  if (!b.acik || b.son || b.eksik > 0) return false;
  save.para -= b.maliyet;
  if (!save.totemSv || typeof save.totemSv !== "object") save.totemSv = { ok: 1, kalkan: 1, simsek: 1 };
  save.totemSv[tur] = b.sv + 1;
  try { persistSave(); } catch (_) { /* depolama kapalı */ }
  if (typeof audio === "object" && typeof audio.buy === "function") audio.buy();
  return true;
}
function totemSayiYaz(n) { // dile göre ondalık/binlik ayracı (Arapçada Latin rakam)
  try { const d = (document.documentElement.lang || "tr").slice(0, 2); return Number(n).toLocaleString(d === "ar" || d === "hi" || d === "zh" ? "en" : d, { maximumFractionDigits: 1 }); } catch (_) { return String(Math.round(n * 10) / 10); }
}
// Bir sonraki seviyenin farkı (kısa): "Süre 22→25,3 sn · Hasar 2→3 · Alan 220→238 · Bekleme 75→69 sn"
function totemFarkYazi(tur, ck) {
  const k = DENGE.totem.sv, sv = totemSvAl(tur);
  if (sv >= k.max) return "";
  const a = totemParam(tur, sv), b = totemParam(tur, sv + 1), y = [];
  const yaz = totemSayiYaz;
  y.push(t("Süre {a}→{b} sn", { a: yaz(a.sure), b: yaz(b.sure) }));
  if (tur !== "kalkan") y.push(t("Hasar {a}→{b}", { a: yaz(totemHasarDegeri(tur, ck, sv)), b: yaz(totemHasarDegeri(tur, ck, sv + 1)) }));
  if (tur === "simsek" && a.hedef !== b.hedef) y.push(t("Hedef {a}→{b}", { a: a.hedef, b: b.hedef }));
  if (tur === "kalkan" && a.emme !== b.emme) y.push(t("Emme {a}→{b}", { a: "1/2", b: "2/3" }));
  if (tur === "kalkan" && !a.yenile && b.yenile) y.push(t("Can yenileme: 10 sn'de 1"));
  y.push(t("Alan {a}→{b}", { a: yaz(tur === "kalkan" ? a.aura : a.menzil), b: yaz(tur === "kalkan" ? b.aura : b.menzil) }));
  y.push(t("Bekleme {a}→{b} sn", { a: yaz(a.bekleme), b: yaz(b.bekleme) }));
  return y.join(" · ");
}

// Yeni totem açıldıysa bir kez bildirim (save.totemGorulen[ck] = bildirilen en yüksek kademe; eski kayıtlarda oyuna girişte bir kez)
function totemAcilisKontrol(ck) {
  if (!save || typeof save !== "object") return false;
  ck = ck || (game && game.player && game.player.charKey) || save.selectedChar;
  if (!save.totemGorulen || typeof save.totemGorulen !== "object") save.totemGorulen = {};
  const kademe = totemKademe(ck), once = Math.max(0, Number(save.totemGorulen[ck]) | 0);
  if (kademe <= once) return false;
  save.totemGorulen[ck] = kademe;
  try { persistSave(); } catch (_) { /* depolama kapalı */ }
  const ad = (typeof CHARACTERS === "object" && CHARACTERS[ck] && CHARACTERS[ck].name) || "";
  if (typeof showToast === "function") showToast(t("🗿 {ad} için yeni totem: {totem}!", { ad, totem: totemAd(TOTEM_TURLER[kademe - 1]) }) + " " + t("Basılı tutup sürükleyerek yerini seç."));
  return true;
}

// ---- Dikme ----
function totemEngelli(x, y, r) {
  return collidesWalls(x, y, r) || (typeof collidesWaters === "function" && collidesWaters(x, y, r)) || (typeof collidesLavas === "function" && collidesLavas(x, y, r));
}
// freeSpot düzeni, ama sabit halka sırasıyla (Math.random yok): önce istenen yer, sonra 16 px'lik halkalar.
// sinir (TOT2, sürükleyerek yerleştirme): { x, y, r, maxD } — aday yer (x, y)'ye en çok r uzaklıkta olmalı, arama en çok maxD'ye kadar.
// KPB1: nokta bir köprü kapısının resmine (yaklaşık 244 × 170) en/boy payıyla değiyor mu (kule ve mağara ağzı kapının üstüne biniyordu)
function kapiyaBiner(x, y, en, boy) {
  const d = game._yolculukDuzen;
  if (!d || !Array.isArray(d.zones)) return false;
  return d.zones.some((z) => z.gate && Math.abs(x - (z.gate.x0 + z.gate.x1) / 2) < 122 + en && Math.abs(y - z.gate.cy) < 85 + boy);
}

// kapiPay (isteğe bağlı): { en, boy } yarı ölçüleri; verilirse köprü kapılarının üstüne binen yer seçilmez
function totemYerBul(px, py, r, sinir, kapiPay) {
  const minX = 30 + r, maxX = game.worldW - 30 - r, minY = 30 + r, maxY = game.worldH - 30 - r;
  const kx = (v) => Math.max(minX, Math.min(maxX, v)), ky = (v) => Math.max(minY, Math.min(maxY, v));
  const iceride = (x, y) => !sinir || Math.hypot(x - sinir.x, y - sinir.y) <= sinir.r + 0.5;
  px = kx(px); py = ky(py);
  const uygun = (x, y) => !totemEngelli(x, y, r) && iceride(x, y) && !(kapiPay && kapiyaBiner(x, y, kapiPay.en, kapiPay.boy));
  if (uygun(px, py)) return { x: px, y: py };
  const enUzak = (sinir && sinir.maxD) || 320;
  for (let d = 16; d <= enUzak; d += 16) {
    const adim = Math.max(8, Math.round((2 * Math.PI * d) / 24));
    for (let k = 0; k < adim; k++) {
      const a = (k / adim) * Math.PI * 2, x = kx(px + Math.cos(a) * d), y = ky(py + Math.sin(a) * d);
      if (uygun(x, y)) return { x, y };
    }
  }
  return null;
}

function totemKullanilabilir() {
  return !!(game && game.player && game.running && !game.paused && !game.player.dead && !game.evPerde && !game.devamBekliyor);
}

// hedef (TOT2, isteğe bağlı): { x, y } dünya noktası; verilmezse oyuncunun yeri. Sürükleyerek verilen nokta oyuncudan en çok yerMenzil uzakta kalır.
function totemKullan(tur, hedef) {
  if (!totemKullanilabilir() || TOTEM_TURLER.indexOf(tur) < 0) return false;
  const S = totemBayatTemizle();
  if (!S || !totemAcikMi(tur)) return false;
  if (S.t[tur]) return false; // aynı türden aynı anda 1
  if (S.bekle[tur] > 0) {
    if (typeof showToast === "function") showToast(t("⏳ {ad} {sn} sonra hazır", { ad: totemAd(tur), sn: totemSureYazi(S.bekle[tur]) }));
    return false;
  }
  const cfg = DENGE.totem, P = game.player;
  const yer = hedef
    ? totemYerBul(hedef.x, hedef.y, cfg.yer, { x: P.x, y: P.y, r: cfg.yerMenzil, maxD: 240 })
    : totemYerBul(P.x, P.y, cfg.yer);
  if (!yer) return false; // geçerli boş yer yok: dikilmez, bekleme başlamaz
  S.say++;
  const pr = totemParam(tur, totemSvAl(tur));
  S.t[tur] = { tur, x: yer.x, y: yer.y, t: 0, sure: pr.sure, sv: pr.sv, menzil: pr.menzil || 0, aura: pr.aura || 0, hedef: pr.hedef || 0, hasarEk: pr.hasarEk || 0, emme: pr.emme || 0, yenile: !!pr.yenile, yenSay: 0, bossTavan: pr.bossOran, sayac: tur === "simsek" ? cfg.simsek.aralik * 0.5 : 0, tepki: 0, bossOran: 0, vurus: 0, tohum: S.say * 977 + (tur === "ok" ? 1 : tur === "kalkan" ? 2 : 3) };
  S.bekle[tur] = pr.bekleme; S.bekleMax[tur] = pr.bekleme;
  if (typeof audio === "object" && typeof audio.guc === "function") audio.guc();
  if (typeof aeAzHareket !== "function" || !aeAzHareket()) { // dikilme tozu (tohumsuz, sabit yön düzeni)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, sp = 60 + (i % 3) * 25;
      game.particles.push({ x: yer.x, y: yer.y + 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.5 - 20, life: 0.45, color: "#d6c7a1" });
    }
  }
  if (typeof navigator !== "undefined") navigator.vibrate?.(25);
  totemDugmeYaz(true);
  return true;
}

function totemSureYazi(sn) {
  const s = Math.ceil(sn);
  return s >= 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : String(s);
}

// ---- Hasar ----
function totemHasarDegeri(tur, ck, tsv) { // tsv: totem seviyesi (verilmezse 1); +hasar·(tsv-1)
  const c = DENGE.totem[tur], sv = totemSeviye(ck || (game.player && game.player.charKey || save.selectedChar));
  return c.hasar + sv * c.hasarSv + DENGE.totem.sv.hasar * Math.max(0, (tsv || 1) - 1);
}

// Bir hayalete totem hasarı: tek kişilik/kurucu doğrudan, istemci mevcut "hit" olayıyla. Boss payı totem ömründe en çok DENGE.totem.bossOran.
// Dönüş: verilen hasar.
function totemVur(tt, g, dmg) {
  if (!g || !(g.hp > 0) || !(dmg > 0)) return 0;
  if (game.ghosts.indexOf(g) < 0) return 0; // DNT-C-1: zincirdeki önceki ölüm (Çağıran → totemi) bu hayaleti diziden çıkardıysa vurulmaz
  if (g.isBoss) {
    const izin = ((tt.bossTavan || DENGE.totem.bossOran) - tt.bossOran) * (g.maxHp || g.hp);
    dmg = Math.min(dmg, Math.max(0, izin));
    if (!(dmg > 0)) return 0;
    tt.bossOran += dmg / (g.maxHp || g.hp);
  }
  tt.vurus++;
  if (typeof spawnHitParticles === "function") spawnHitParticles(g.x, g.y);
  if (online.mode === "client") { uzaktanVur(g, Math.round(dmg * 100) / 100); return dmg; }
  g.hp -= bossHasarSinirla(g, dmg);
  g.uzakVurdu = false;
  if (g.hp <= 0) killGhost(g, game.ghosts.indexOf(g));
  else if (typeof hasarPuani === "function") hasarPuani(g, dmg, false);
  return dmg;
}

function totemHedefMi(g) { return g.hp > 0 && !(g.cikis > 0); }

// (x, y)'ye en yakın hedef (menzil içinde); haric: zincirde zaten seçilenler
function totemEnYakin(x, y, menzil, h0, h1, haric, yolAcik) { // ENG1: yolAcik: yalnız düz atışın ulaşabildikleri
  let en = null, enD = menzil * menzil;
  for (const g of game.ghosts) {
    if (!totemHedefMi(g) || g === h0 || g === h1 || (haric && haric.indexOf(g) >= 0)) continue;
    const dx = g.x - x, dy = g.y - y, d = dx * dx + dy * dy;
    if (d < enD && (!yolAcik || typeof atisYoluAcik !== "function" || atisYoluAcik(x, y, g))) { enD = d; en = g; }
  }
  return en;
}

function totemOkAt(tt, g) {
  const S = _tot;
  let o = null;
  for (const k of S.oklar) if (!k.act) { o = k; break; }
  if (!o) return false;
  o.act = true; o.g = g; o.tt = tt; o.x0 = tt.x; o.y0 = tt.y - 58; o.tx = g.x; o.ty = g.y; o.t = 0;
  o.dur = Math.max(0.08, Math.hypot(g.x - o.x0, g.y - o.y0) / DENGE.totem.ok.hiz);
  o.dmg = totemHasarDegeri("ok", null, tt.sv);
  tt.tepki = 1;
  if (typeof audio === "object" && typeof audio.fire === "function") audio.fire();
  return true;
}

function totemSimsekAt(tt) {
  const c = DENGE.totem.simsek, S = _tot;
  const g1 = totemEnYakin(tt.x, tt.y, tt.menzil || c.menzil, null, null);
  if (!g1) return false;
  const zincir = [g1], hedefN = Math.min(5, tt.hedef || c.hedef);
  while (zincir.length < hedefN) {
    const son = zincir[zincir.length - 1], sg = totemEnYakin(son.x, son.y, c.zincir, null, null, zincir);
    if (!sg) break;
    zincir.push(sg);
  }
  let s = null;
  for (const k of S.simsekler) if (!k.act) { s = k; break; }
  if (!s) s = S.simsekler[0];
  s.act = true; s.t = 0; s.n = 1; s.x[0] = tt.x; s.y[0] = tt.y - 64; s.tohum = tt.tohum + tt.sayac * 13;
  const dmg = totemHasarDegeri("simsek", null, tt.sv);
  for (const g of zincir) {
    s.x[s.n] = g.x; s.y[s.n] = g.y; s.n++;
    totemVur(tt, g, dmg);
  }
  tt.tepki = 1;
  if (typeof audio === "object" && typeof audio.simsek === "function") audio.simsek();
  return true;
}

// ---- Kalkan etkileri (diğer kodlardan çağrılır) ----
// Oyuncunun içinde durduğu kalkan totemi (yoksa null)
function totemKalkanIcinde(x, y) {
  const S = _tot;
  const k = S && S.t.kalkan;
  if (!k) return null;
  const r = k.aura || DENGE.totem.kalkan.aura, dx = x - k.x, dy = y - k.y;
  return dx * dx + dy * dy <= r * r ? k : null;
}
// SRV14: kendi kalkan totemi (sunucuya bildirilir); yoksa null
function totemKalkanBilgi() { // SRV14
  const S = _tot; // SRV14
  if (!game || !game.player) return null; // SRV14
  const k = S && S.oyuncu === game.player ? S.t.kalkan : null; // SRV14
  if (!k) return typeof kuleBuzBilgi === "function" ? kuleBuzBilgi() : null; // KUL3: Buz kulesi aynı iletiyle yavaşlatır; kalkan totemi önceliklidir
  const kalan = Math.max(0, k.sure - k.t); // SRV14
  return { x: k.x, y: k.y, aura: k.aura || DENGE.totem.kalkan.aura, kalan: kalan }; // SRV14
} // SRV14
// Hayalet için hız çarpanı (game.js hayalet hareketi): aura içinde 1 - yavasla
function totemYavasla(g) {
  const S = _tot;
  if (!S || !S.t.kalkan || !game || !game.player || S.oyuncu !== game.player) return 1;
  return totemKalkanIcinde(g.x, g.y) ? 1 - DENGE.totem.kalkan.yavasla : 1;
}
// damagePlayer girişi: aura içindeyken her ikinci vuruş emilir (DENGE.totem.kalkan.hasarAzalt = emilen oran). true = hasar yok
function totemHasarSoger() {
  const S = _tot;
  if (!S || !game || !game.player || S.oyuncu !== game.player) return false;
  const k = totemKalkanIcinde(game.player.x, game.player.y);
  if (!k) return false;
  S.azaltBirik += k.emme || DENGE.totem.kalkan.hasarAzalt;
  if (S.azaltBirik < 1 - 1e-9) return false;
  S.azaltBirik -= 1;
  // KLK1: emilen vuruştan sonra da normal vuruştaki kadar (1,2 sn) koruma; 0,6 sn iken hayaletler daha sık vurup kalkanın
  // yarıya (sv3+ üçte bire) indirmesi gereken hasar ancak %38 azalıyordu. Kullanıcı onayı (7 Aralık 2026): "Evet, 1,2 sn yap".
  game.player.invuln = Math.max(game.player.invuln || 0, 1.2);
  if (typeof showFloat === "function") showFloat("🛡️", game.player.x, game.player.y - 34);
  if (typeof spawnHitParticles === "function") spawnHitParticles(game.player.x, game.player.y);
  return true;
}

// ---- Her kare ----
function totemGuncelle(dt) {
  if (!game || !game.player) return;
  const S = totemBayatTemizle();
  if (!S) return;
  if (!S.bildirildi) { S.bildirildi = true; totemAcilisKontrol(game.player.charKey); }
  const cfg = DENGE.totem;
  for (const tur of TOTEM_TURLER) {
    if (S.bekle[tur] > 0) S.bekle[tur] = Math.max(0, S.bekle[tur] - dt);
    const tt = S.t[tur];
    if (!tt) continue;
    tt.t += dt;
    tt.tepki = Math.max(0, tt.tepki - dt * 5);
    if (tt.t >= tt.sure) { S.t[tur] = null; continue; }
    if (game.player.dead) continue;
    if (tur === "ok") {
      tt.sayac += dt;
      if (tt.sayac >= cfg.ok.aralik && tt.t > 0.4) {
        const g = totemEnYakin(tt.x, tt.y, tt.menzil || cfg.ok.menzil, null, null, null, true); // ENG1
        if (g && totemOkAt(tt, g)) tt.sayac = 0; else tt.sayac = cfg.ok.aralik; // hedef yoksa hazır bekler
      }
    } else if (tur === "simsek") {
      tt.sayac += dt;
      if (tt.sayac >= cfg.simsek.aralik && tt.t > 0.4) {
        if (totemSimsekAt(tt)) tt.sayac = 0; else tt.sayac = cfg.simsek.aralik;
      }
    } else { // kalkan: aura içine giren düşman mermisi söner
      const r2 = (tt.aura || cfg.kalkan.aura) * (tt.aura || cfg.kalkan.aura);
      const P = game.player; // TOT3: sv5 — aura içinde 10 sn'de 1 can yenilenir
      if (tt.yenile && P.hp < P.maxHp && totemKalkanIcinde(P.x, P.y)) {
        tt.yenSay += dt;
        if (tt.yenSay >= cfg.sv.yenileSn) {
          tt.yenSay -= cfg.sv.yenileSn; P.hp = Math.min(P.maxHp, P.hp + 1);
          if (typeof showFloat === "function") showFloat("+1 ❤️", P.x, P.y - 34);
        }
      }
      for (let i = game.enemyProjectiles.length - 1; i >= 0; i--) {
        const p = game.enemyProjectiles[i], dx = p.x - tt.x, dy = p.y - tt.y;
        if (p.tur === 5) continue; // ATS1: dinamit aurada söner (hayalet-atis.js atisMermiAdim / yerel patlama), mermi gibi silinmez
        if (dx * dx + dy * dy > r2) continue;
        if (online.mode === "client" || p.sunucu) mermiBitti(p); // SRV10
        game.enemyProjectiles.splice(i, 1);
        tt.vurus++;
        if (typeof spawnHitParticles === "function") spawnHitParticles(p.x, p.y);
        game.particles.push({ x: p.x, y: p.y, vx: 40, vy: -50, life: 0.3, color: "#67e8f9" });
        game.particles.push({ x: p.x, y: p.y, vx: -40, vy: -50, life: 0.3, color: "#ffffff" });
      }
    }
  }
  // Havadaki oklar: varınca hedef hâlâ canlıysa hasar
  for (const o of S.oklar) {
    if (!o.act) continue;
    if (o.g && o.g.hp > 0) { o.tx = o.g.x; o.ty = o.g.y; }
    o.t += dt;
    if (o.t < o.dur) continue;
    o.act = false;
    const g = o.g; o.g = null;
    if (g && g.hp > 0 && game.ghosts.indexOf(g) >= 0) totemVur(o.tt, g, o.dmg);
    o.tt = null;
  }
  for (const s of S.simsekler) if (s.act) { s.t += dt; if (s.t >= 0.3) s.act = false; }
  totemDugmeYaz(false);
}

// ---- HUD düğmeleri (#totem-ok / #totem-kalkan / #totem-simsek): yalnız açık totemler; bekleme halkası ----
function totemDugmeler() { return TOTEM_TURLER.map((tur) => document.getElementById("totem-" + tur)); }

function totemDugmeYaz(zorla) {
  const els = totemDugmeler();
  if (!els[0]) return;
  const S = _tot;
  const oyunda = typeof game !== "undefined" && !!game && !!game.running && !!game.player && !game.player.dead && !game.evPerde;
  const ck = oyunda ? game.player.charKey : null;
  let anahtar = oyunda ? "1" : "0";
  for (const tur of TOTEM_TURLER) {
    const acik = oyunda && totemAcikMi(tur, ck);
    anahtar += "|" + (acik ? (S && S.t[tur] ? "u" : Math.ceil(S ? S.bekle[tur] : 0)) : "x");
  }
  if (!zorla && anahtar === _totSonYazi) return;
  _totSonYazi = anahtar;
  let gorunen = 0;
  TOTEM_TURLER.forEach((tur, i) => {
    const el = els[i];
    if (!el) return;
    const acik = oyunda && totemAcikMi(tur, ck);
    el.style.display = acik ? "" : "none";
    if (!acik) return;
    gorunen++;
    const aktif = !!(S && S.t[tur]);
    const kalan = S ? S.bekle[tur] : 0;
    const sarjda = aktif || kalan > 0;
    el.classList.toggle("sarjda", sarjda && !aktif);
    el.classList.toggle("hazir", !sarjda);
    el.classList.toggle("aktif", aktif);
    el.style.setProperty("--p", aktif ? String(Math.max(0, Math.min(1, 1 - S.t[tur].t / S.t[tur].sure))) : String(Math.max(0, Math.min(1, 1 - kalan / (S && S.bekleMax[tur] || DENGE.totem.bekleme)))));
    const yz = el.querySelector(".totem-sure");
    if (yz) yz.textContent = aktif ? "" : (kalan > 0 ? totemSureYazi(kalan) : "");
    el.setAttribute("aria-disabled", sarjda ? "true" : "false");
  });
  if (gorunen) totemDugmeKonumla();
}

// Düğmeler, silah yayının ve balon düğmesinin DIŞINDA, daha büyük bir halkada durur (RTL'de yalnız x aynalanır); ekrana sığdırılır
function totemDugmeKonumla() {
  const inv = document.getElementById("inv-btn");
  if (!inv) return;
  const ir = inv.getBoundingClientRect();
  if (ir.width === 0) return;
  const bar = document.getElementById("weapon-bar");
  const boy = (bar && parseFloat(getComputedStyle(bar).getPropertyValue("--kn-slot"))) || 47;
  const rtl = typeof dugmeAyna === "function" ? dugmeAyna() : getComputedStyle(document.documentElement).direction === "rtl"; // DUG1: true = yay sağa açılır
  const cx = ir.left + ir.width / 2, cy = ir.top + ir.height / 2;
  const bo = boy * (typeof dugmeOlcek === "function" ? dugmeOlcek() : 1); // DUG1
  const balonYar = Math.max(bo * 1.8, ir.width / 2 + bo / 2 + 10) + bo + 8;
  const yaricap = balonYar + 22;
  const w = window.innerWidth, h = window.innerHeight, sz = typeof dugmeBoy === "function" ? dugmeBoy("totem") : Math.max(44, boy + 2);
  const acilar = [232, 262, 292];
  const els = totemDugmeler();
  if (typeof dugmeSatir === "function" && dugmeSatir("totem", els)) return; // DUG1: özel yerleşim
  els.forEach((el, i) => {
    if (!el || el.style.display === "none") return;
    const aci = (rtl ? 180 - acilar[i] : acilar[i]) * Math.PI / 180;
    let x = cx + Math.cos(aci) * yaricap, y = cy + Math.sin(aci) * yaricap;
    x = Math.max(sz / 2 + 4, Math.min(w - sz / 2 - 4, x)); y = Math.max(sz / 2 + 4, Math.min(h - sz / 2 - 4, y));
    el.style.setProperty("--bd", sz + "px");
    el.style.left = Math.round(x - sz / 2) + "px";
    el.style.top = Math.round(y - sz / 2) + "px";
  });
}

// ---- TOT2: sürükleyerek yer seçme ----
// Düğmeden basılı tutup 14 px'ten fazla sürüklenince yerleştirme kipi açılır: parmağın (dokunmada 64 px yukarıda, örtmesin) dünyadaki
// noktasına yarı saydam totem + etki halkası çizilir; nokta oyuncudan en çok DENGE.totem.yerMenzil uzağa kenetlenir. Bırakınca orada dikilir
// (geçersizse en yakın boş yere kayar); parmak düğmenin üstüne geri getirilip bırakılırsa, ikinci parmak (joystick dışında) dokunursa,
// sağ tık / Esc / pointercancel olursa dikilmez. Oyun durmaz; her şey pointerId ile ayrılır, çevrimiçi alan/olay yoktur.
const TOTEM_SURUKLE = { esik: 14, ofset: 64 };
let _totSur = null;          // { tur, id, tip, x0, y0, x, y, aktif, el }
let _totBastirT = -1e9;      // son işaretçi bırakışının zamanı (ardından gelen click yinelenmesin)

function totemHazirMi(tur) {
  if (!totemKullanilabilir() || TOTEM_TURLER.indexOf(tur) < 0) return false;
  const S = totemBayatTemizle();
  return !!S && totemAcikMi(tur) && !S.t[tur] && !(S.bekle[tur] > 0);
}
function totemSurukleDurum() { return _totSur ? { tur: _totSur.tur, aktif: _totSur.aktif, id: _totSur.id } : null; }
function totemSurukleBasla(tur, e, el) {
  if (_totSur) totemSurukleIptal();
  if (!totemHazirMi(tur)) return false; // bekleme/kilit: sürüklenemez (tıklama bildirimi gösterir)
  _totSur = { tur, id: e.pointerId, tip: e.pointerType || "mouse", x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, aktif: false, el };
  return true;
}
function totemSurukleIptal() {
  const s = _totSur; _totSur = null;
  if (s && s.el) s.el.classList.remove("suruk");
}
function totemSinirIci(x, y, r) {
  return x >= 30 + r && x <= game.worldW - 30 - r && y >= 30 + r && y <= game.worldH - 30 - r;
}
// Şu anki hedef: { x, y, kenetli, gecerli, iptal } (dünya noktası, oyuncudan yerMenzil içinde)
function totemSurukleHedef() {
  const s = _totSur, P = game.player, cfg = DENGE.totem;
  if (!s || !P) return null;
  const vs = game.viewScale || 1, ofs = s.tip === "mouse" ? 0 : TOTEM_SURUKLE.ofset;
  let x = s.x / vs + game.camera.x, y = (s.y - ofs) / vs + game.camera.y;
  const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy);
  const kenetli = d > cfg.yerMenzil;
  if (kenetli) { x = P.x + dx / d * cfg.yerMenzil; y = P.y + dy / d * cfg.yerMenzil; }
  const ekranDisi = s.x < 0 || s.y < 0 || s.x > window.innerWidth || s.y > window.innerHeight;
  const gecerli = !ekranDisi && totemSinirIci(x, y, cfg.yer) && !totemEngelli(x, y, cfg.yer);
  let iptal = false;
  if (s.el) { const r = s.el.getBoundingClientRect(); iptal = s.x >= r.left && s.x <= r.right && s.y >= r.top && s.y <= r.bottom; }
  return { x, y, kenetli, gecerli, iptal };
}
function totemSurukleBirak(e) {
  const s = _totSur;
  if (!s || e.pointerId !== s.id) return;
  _totBastirT = performance.now();
  s.x = e.clientX; s.y = e.clientY;
  if (!s.aktif) { totemSurukleIptal(); totemKullan(s.tur); return; } // dokun-bırak: oyuncunun yerine
  const h = totemSurukleHedef();
  totemSurukleIptal();
  if (!h || h.iptal || !totemKullanilabilir()) return;
  totemKullan(s.tur, { x: h.x, y: h.y }); // geçerli yer yoksa dikilmez, bekleme başlamaz
}
function totemOnizUcuz() { return totemAz() || (game.ghosts && game.ghosts.length >= 40); }
function totemOnizCiz(ctx) {
  const s = _totSur;
  if (!s || !s.aktif || !game.player) return;
  if (!totemHazirMi(s.tur)) { totemSurukleIptal(); return; } // oyun durdu/bitti ya da totem başka yoldan dikildi
  const h = totemSurukleHedef();
  if (!h) return;
  const P = game.player, tur = s.tur, ucuz = totemOnizUcuz();
  const pp = totemParam(tur, totemSvAl(tur)), r = tur === "kalkan" ? pp.aura : pp.menzil; // TOT3: seviyeye göre
  const renk = h.gecerli ? TOTEM_RENK[tur] : "#ef4444";
  ctx.save();
  ctx.globalAlpha = h.iptal ? 0.1 : 0.24; // yerleştirme sınırı: soluk
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(P.x, P.y, DENGE.totem.yerMenzil, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = h.iptal ? 0.25 : 0.75; // etki halkası: tek halka (ucuz kipte kesikli çizgi ve dolgu yok)
  ctx.strokeStyle = renk; ctx.lineWidth = 3;
  if (!ucuz) { ctx.setLineDash([10, 9]); ctx.lineDashOffset = -performance.now() / 60; }
  ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, Math.PI * 2); ctx.stroke();
  if (!ucuz) { ctx.setLineDash([]); ctx.globalAlpha *= 0.18; ctx.fillStyle = renk; ctx.fill(); }
  const g = typeof gorsel === "function" ? gorsel("totem-" + tur) : null; // yarı saydam totem (mevcut resim)
  const H = TOTEM_Y, W = g ? H * g.naturalWidth / g.naturalHeight : 44;
  ctx.globalAlpha = h.iptal ? 0.2 : 0.55;
  if (g) ctx.drawImage(g, h.x - W / 2, h.y + 8 - H, W, H);
  else { ctx.fillStyle = renk; ctx.fillRect(h.x - 16, h.y + 8 - H, 32, H); }
  if (!h.gecerli) { // renk tek başına anlam taşımasın: kırmızı çarpı
    ctx.globalAlpha = 0.9; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(h.x - 14, h.y - 14); ctx.lineTo(h.x + 14, h.y + 14); ctx.moveTo(h.x + 14, h.y - 14); ctx.lineTo(h.x - 14, h.y + 14); ctx.stroke();
  }
  ctx.restore();
}
function totemOnizBilgi() { const h = _totSur && _totSur.aktif ? totemSurukleHedef() : null; return h ? { ...h, tur: _totSur.tur, ucuz: totemOnizUcuz() } : null; }

if (typeof window !== "undefined") {
  window.addEventListener("pointermove", (e) => {
    const s = _totSur;
    if (!s || e.pointerId !== s.id) return;
    s.x = e.clientX; s.y = e.clientY;
    if (!s.aktif && Math.hypot(s.x - s.x0, s.y - s.y0) > TOTEM_SURUKLE.esik) { s.aktif = true; if (s.el) s.el.classList.add("suruk"); }
  }, true);
  window.addEventListener("pointerup", totemSurukleBirak, true);
  window.addEventListener("pointercancel", (e) => { if (_totSur && e.pointerId === _totSur.id) totemSurukleIptal(); }, true);
  window.addEventListener("pointerdown", (e) => { // ikinci parmak (joystick dışında) ya da sağ tık: iptal
    if (!_totSur) return;
    if (e.pointerId === _totSur.id && e.button !== 2) return;
    const joy = e.target && e.target.closest ? e.target.closest("#joystick") : null;
    if (joy && e.button !== 2) return;
    totemSurukleIptal();
  }, true);
  window.addEventListener("contextmenu", (e) => { if (_totSur) { totemSurukleIptal(); e.preventDefault(); } }, true);
  window.addEventListener("blur", () => totemSurukleIptal());
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && _totSur) totemSurukleIptal(); }, true);
}

function totemDugmeKur() {
  TOTEM_TURLER.forEach((tur) => {
    const el = document.getElementById("totem-" + tur);
    if (!el || el._totemKurulu) return;
    el._totemKurulu = true;
    const ad = typeof t === "function" ? totemAd(tur) : tur;
    el.setAttribute("aria-label", ad); el.title = ad;
    const ik = el.querySelector(".totem-ikon");
    if (ik) ik.innerHTML = typeof uiSimgeHTML === "function" ? uiSimgeHTML("totem-" + tur, TOTEM_IKON[tur], ad) : TOTEM_IKON[tur];
    // TOT2: kısa dokunuş = oyuncunun yerine dik; basılı tutup sürükleme = yeri seç (nisan.js ile aynı davranış dili)
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); // joystick/nişan başlamasın
      if (e.pointerType === "mouse" && e.button !== 0) return;
      totemSurukleBasla(tur, e, el);
    });
    el.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      if (e.detail !== 0 && performance.now() - _totBastirT < 500) return; // işaretçi bırakışı zaten işledi
      totemKullan(tur); // klavye/program tıklaması ya da hazır olmayan düğme (bildirim)
    });
  });
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", totemDugmeKur); else totemDugmeKur();
  window.addEventListener("resize", () => totemDugmeYaz(true));
}

// ---- Karakter ekranı / geliştirme menüsü: kilit ve koşul listesi ----
function totemListeHTML(ck) {
  const toplam = totemToplamSv(ck);
  const esc = typeof escapeHtml === "function" ? escapeHtml : (s) => String(s);
  const satir = TOTEM_TURLER.map((tur) => {
    const acik = toplam >= totemEsik(tur), ad = totemAd(tur);
    const durum = acik ? t("✓ Açık") : `${t("🔒 Toplam geliştirme {n}", { n: totemEsik(tur) })} (${toplam}/${totemEsik(tur)})`;
    let gel = "";
    if (acik) { // TOT3: seviye göstergesi, bir sonraki seviyenin farkı ve "Geliştir" düğmesi (oyun parası)
      const b = totemYukseltBilgi(tur, ck);
      const yildiz = Array.from({ length: b.max }, (_, i) => `<span class="${i < b.sv ? "dolu" : "bos"}" aria-hidden="true">${i < b.sv ? "★" : "☆"}</span>`).join("");
      const sv = `<span class="totem-yildiz" role="img" aria-label="${esc(t("Seviye {n}/{m}", { n: b.sv, m: b.max }))}">${yildiz}</span>`;
      let alt;
      if (b.son) alt = `<small class="totem-fark">${esc(t("En üst seviye"))}</small>`;
      else {
        const eksik = b.eksik > 0 ? `<small class="totem-eksik">${esc(t("💰 {n} eksik", { n: totemSayiYaz(b.eksik) }))}</small>` : "";
        alt = `<small class="totem-fark">${esc(totemFarkYazi(tur, ck))}</small>` +
          `<span class="totem-gel-eylem"><button type="button" class="totem-gelistir" data-tur="${tur}" data-ck="${esc(ck || "")}"${b.eksik > 0 ? ' disabled aria-disabled="true"' : ""}>${esc(t("Geliştir 💰 {n}", { n: totemSayiYaz(b.maliyet) }))}</button>${eksik}</span>`;
      }
      gel = `<div class="totem-gel">${sv}${alt}</div>`;
    }
    return `<div class="totem-satir ${acik ? "acik" : "kilit"}" data-totem="${tur}">` +
      `<span class="totem-simge">${typeof uiSimgeHTML === "function" ? uiSimgeHTML("totem-" + tur, TOTEM_IKON[tur], ad) : TOTEM_IKON[tur]}</span>` +
      `<span class="totem-bilgi"><b>${esc(ad)}</b><small>${esc(totemAciklama(tur))}</small></span>` +
      `<span class="totem-durum">${esc(durum)}</span>${gel}</div>`;
  }).join("");
  return `<div class="totem-liste" data-ck="${esc(ck || "")}">${satir}</div>`;
}

// TOT3: "Geliştir" düğmesi (geliştirme menüsü ve karakter paneli; liste yerinde yenilenir)
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const bt = e.target && e.target.closest ? e.target.closest(".totem-gelistir") : null;
    if (!bt) return;
    e.preventDefault(); e.stopPropagation();
    const tur = bt.getAttribute("data-tur"), ck = bt.getAttribute("data-ck") || save.selectedChar;
    if (bt.disabled || !totemYukselt(tur, ck)) return;
    if (typeof showToast === "function") showToast(t("🗿 {totem}: seviye {n}!", { totem: totemAd(tur), n: totemSvAl(tur) }));
    const kutu = bt.closest(".totem-liste");
    const dukkan = bt.closest("#shop-content");
    if (dukkan && typeof refreshShop === "function") { refreshShop(); }
    else if (kutu) { kutu.outerHTML = totemListeHTML(ck); }
    if (typeof akiSayacYaz === "function") for (const id of ["menu-para", "shop-para"]) { const el = document.getElementById(id); if (el) akiSayacYaz(el, save.para); }
    if (typeof totemDugmeYaz === "function") totemDugmeYaz(true);
  }, true);
}

// ---- Çizim ----
function totemAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function totemRast(s) { const x = Math.sin(s * 127.1 + 0.7) * 43758.5453; return x - Math.floor(x); }
const TOTEM_Y = 88; // px: gövdenin görünür yüksekliği

// Yükselme (ilk 0,5 sn) ve sönme (son 0,7 sn) için görünür oran 0-1 ve saydamlık
function totemOran(tt, az) {
  const kalan = tt.sure - tt.t;
  if (az) return { e: 1, a: kalan < 1 ? Math.max(0.2, kalan) : 1 };
  const k = Math.min(1, tt.t / 0.5), yuk = 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * 0.06;
  let bat = 1, a = 1;
  if (kalan < 0.7) { bat = Math.max(0, kalan / 0.7); a = 0.4 + 0.6 * bat; }
  if (kalan < 2.2 && kalan >= 0.7) a = 0.55 + 0.45 * Math.abs(Math.sin(kalan * 7)); // bitmek üzere: yanıp söner
  return { e: Math.min(yuk, bat), a };
}

// TOT3: seviye göstergesi — tabanda seviye kadar küçük parlayan yıldız; sv5'te altın parıltı (hepsi kodla, tohumsuz)
function totemYildizYol(ctx, x, y, R) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.45 : R;
    if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
function totemSvCiz(ctx, tt, tur, a, az) {
  const sv = tt.sv || 1, altin = sv >= 5, renk = altin ? "#fbbf24" : TOTEM_RENK[tur];
  const nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin(tt.t * 4);
  ctx.save();
  if (altin) { // hafif altın parıltı: gövdenin çevresinde yumuşak halka
    ctx.globalAlpha = a * (0.16 + 0.1 * nabiz);
    const gr = ctx.createRadialGradient(tt.x, tt.y - TOTEM_Y * 0.4, 6, tt.x, tt.y - TOTEM_Y * 0.4, 70);
    gr.addColorStop(0, "rgba(253,224,71,0.9)"); gr.addColorStop(1, "rgba(251,191,36,0)");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(tt.x, tt.y - TOTEM_Y * 0.4, 70, 0, Math.PI * 2); ctx.fill();
  }
  const ara = 14, x0 = tt.x - (sv - 1) * ara / 2, y = tt.y + 15;
  for (let i = 0; i < sv; i++) {
    ctx.globalAlpha = a * (0.35 + 0.25 * nabiz); ctx.fillStyle = renk;
    totemYildizYol(ctx, x0 + i * ara, y, 10.5); ctx.fill(); // parıltı
    ctx.globalAlpha = a; ctx.fillStyle = renk; ctx.strokeStyle = "rgba(0,0,0,0.65)"; ctx.lineWidth = 1.5;
    totemYildizYol(ctx, x0 + i * ara, y, 7); ctx.stroke(); ctx.fill();
  }
  ctx.restore();
}

// TOT4: tek totemin zemin katmanı (kendi ve uzak görsel kopya aynı çizimi kullanır)
function totemTekCiz(ctx, tt, tur, az) {
  const cam = game.camera;
  if (tt.x < cam.x - 260 || tt.x > cam.x + game.W + 260 || tt.y < cam.y - 260 || tt.y > cam.y + game.H + 260) return;
  const { e, a } = totemOran(tt, az);
  // Kalkan aurası: yumuşak dolgu + dönen yüzük
  if (tur === "kalkan") {
    const r = tt.aura || DENGE.totem.kalkan.aura, nabiz = az ? 0 : Math.sin(tt.t * 3.2) * 0.12;
    const f = Math.min(1, e);
    ctx.save();
    ctx.globalAlpha = (0.16 + nabiz * 0.4) * a * f;
    const gr = ctx.createRadialGradient(tt.x, tt.y, r * 0.1, tt.x, tt.y, r);
    gr.addColorStop(0, "rgba(103,232,249,0.0)"); gr.addColorStop(1, "rgba(34,211,238,0.9)");
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(tt.x, tt.y, r * f, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = (0.5 + nabiz) * a * f;
    const gA = typeof gorsel === "function" ? gorsel("totem-aura") : null;
    if (gA) {
      ctx.translate(tt.x, tt.y); if (!az) ctx.rotate(tt.t * 0.35);
      const d = r * 2 * f * (1 + nabiz * 0.15);
      ctx.drawImage(gA, -d / 2, -d / 2, d, d);
    } else { ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(tt.x, tt.y, r * f, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  } else if (tt.t < 1.3) { // menzil işareti: dikilirken kısa süre
    const r = tt.menzil || DENGE.totem[tur].menzil;
    ctx.save();
    ctx.globalAlpha = 0.5 * (1 - tt.t / 1.3);
    ctx.strokeStyle = TOTEM_RENK[tur]; ctx.lineWidth = 3; ctx.setLineDash([10, 9]);
    ctx.beginPath(); ctx.arc(tt.x, tt.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Gölge + gövde
  ctx.save();
  ctx.globalAlpha = 0.25 * a;
  ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.ellipse(tt.x, tt.y + 6, 26 * Math.min(1, 0.4 + e), 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const g = typeof gorsel === "function" ? gorsel("totem-" + tur) : null;
  const H = TOTEM_Y * (1 + (az ? 0 : tt.tepki * 0.05)), W = g ? H * g.naturalWidth / g.naturalHeight : 44;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.beginPath(); ctx.rect(tt.x - W, tt.y - H - 30, W * 2, H + 30 + 8); ctx.clip(); // zemin çizgisinin altına inmez
  const yer = tt.y + 8 + (1 - Math.min(1, e)) * H;
  if (g) ctx.drawImage(g, tt.x - W / 2, yer - H, W, H);
  else { ctx.fillStyle = TOTEM_RENK[tur]; ctx.fillRect(tt.x - 16, yer - H, 32, H); } // resim yüklenemezse yedek
  ctx.restore();
  totemSvCiz(ctx, tt, tur, a, az);
  // Kalan süre çubuğu (gövdenin üstünde)
  if (e >= 1) {
    const bw = 34, k = Math.max(0, 1 - tt.t / tt.sure);
    ctx.save(); ctx.globalAlpha = 0.85;
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(tt.x - bw / 2 - 1, tt.y - TOTEM_Y - 12, bw + 2, 6);
    ctx.fillStyle = TOTEM_RENK[tur]; ctx.fillRect(tt.x - bw / 2, tt.y - TOTEM_Y - 11, bw * k, 4);
    ctx.restore();
  }
}

// TOT4: uzak oyuncuların totemlerini yalnız görsel kopya olarak çizer.
function uzakTotemleriCiz(ctx) {
  if (typeof online !== "object" || !online || !online.mode || !online.remotePlayers) return;
  const az = totemAz();
  for (const uid in online.remotePlayers) {
    const rp = online.remotePlayers[uid];
    if (!rp || !Array.isArray(rp.totemler)) continue;
    for (const o of rp.totemler) {
      if (!o) continue;
      const kalan = (o.bitis - performance.now()) / 1000;
      if (kalan <= 0) continue;
      if (!o._g) {
        o._g = {
          tur: o.tur, x: o.x, y: o.y, sv: o.sv, sure: o.sure, t: 0, tepki: 0,
          aura: o.tur === "kalkan" ? (totemParam("kalkan", o.sv).aura || DENGE.totem.kalkan.aura) : 0,
          menzil: o.tur !== "kalkan" ? (totemParam(o.tur, o.sv).menzil || DENGE.totem[o.tur].menzil) : 0
        };
      }
      o._g.t = Math.max(0, o.sure - kalan);
      totemTekCiz(ctx, o._g, o.tur, az);
    }
  }
}

// Zemin katmanı (hayaletlerin altında): gölge, kalkan aurası, menzil işareti, totem gövdesi
function totemZeminCiz(ctx) {
  uzakTotemleriCiz(ctx); // TOT4
  const S = _tot;
  if (!S || S.oyuncu !== game.player) return;
  const az = totemAz();
  for (const tur of TOTEM_TURLER) {
    const tt = S.t[tur];
    if (!tt) continue;
    totemTekCiz(ctx, tt, tur, az);
  }
}

// Üst katman: uçan oklar, şimşek çizgisi, kıvılcımlar
function totemUstCiz(ctx) {
  totemOnizCiz(ctx); // TOT2: sürüklerken yerleştirme önizlemesi
  const S = _tot;
  if (!S || S.oyuncu !== game.player) return;
  const az = totemAz();
  const gO = typeof gorsel === "function" ? gorsel("totem-ok-mermi") : null;
  for (const o of S.oklar) {
    if (!o.act) continue;
    const k = Math.min(1, o.t / o.dur);
    const x = o.x0 + (o.tx - o.x0) * k, y = o.y0 + (o.ty - o.y0) * k - Math.sin(k * Math.PI) * 10;
    const ang = Math.atan2(o.ty - o.y0, o.tx - o.x0);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    if (gO) { const w = 34, h = w * gO.naturalHeight / gO.naturalWidth; ctx.drawImage(gO, -w / 2, -h / 2, w, h); }
    else { ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke(); }
    ctx.restore();
  }
  const gK = typeof gorsel === "function" ? gorsel("totem-kivilcim") : null;
  for (const s of S.simsekler) {
    if (!s.act) continue;
    const f = 1 - s.t / 0.3;
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let gec = 0; gec < 2; gec++) {
      ctx.strokeStyle = gec === 0 ? "rgba(167,139,250,0.55)" : "#fff8c4";
      ctx.lineWidth = (gec === 0 ? 9 : 3.4) * (az ? 1 : 0.5 + f * 0.5);
      ctx.globalAlpha = Math.max(0.15, f);
      ctx.beginPath(); ctx.moveTo(s.x[0], s.y[0]);
      for (let i = 1; i < s.n; i++) {
        const ax = s.x[i - 1], ay = s.y[i - 1], bx = s.x[i], by = s.y[i], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
        const nx = -dy / L, ny = dx / L, parca = 5;
        for (let j = 1; j <= parca; j++) {
          const u = j / parca, sap = j === parca || az ? 0 : (totemRast(s.tohum + i * 11 + j + Math.floor(s.t * 40)) - 0.5) * 26;
          ctx.lineTo(ax + dx * u + nx * sap, ay + dy * u + ny * sap);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 1; i < s.n; i++) { // vuruş kıvılcımları
      ctx.save();
      ctx.globalAlpha = Math.max(0.2, f); ctx.translate(s.x[i], s.y[i]); if (!az) ctx.rotate(s.t * 9 + i);
      const d = 40 * (az ? 1 : 0.7 + f * 0.5);
      if (gK) ctx.drawImage(gK, -d / 2, -d / 2, d, d);
      else { ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
  }
}
