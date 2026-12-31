// Hayalet Avcıları: boss yüzü ve canlılığı (BYZ1). Kullanıcı (5 Aralık 2026): "Bölüm sonu boss yüz ifadesi daha sempatik ve hareketli olsun;
// kovalarken sempatik bir kızgınlık, dururken farklı gibi, daha hareketli bir yapısı olsun."
// Yalnız GÖRÜNTÜ: konum, can, çarpışma, kural, denge ve ağ aynen kalır; boss nesnesine yalnız "__by" görsel alanı eklenir (eşitlenmez, ağ alanı yok).
// Durum makinesi (hız, hedef ve olaylardan; çevrimiçi istemcide de yerel, çizilen konum farkından):
//   taban durum: "kovala" (oyuncuya doğru hızlı: sempatik kızgınlık, öne eğilme, hafif zıplama/ez-uzat), "bekle" (yavaş / duruyor: nefes, sağa sola bakma,
//   2-5 sn'de bir kırpma, ara sıra kıkırdama sallantısı), "ofke" (öfke evresi: kızgın yüz + titreme); saldırı ön işareti (BS.havuz uyarısı ya da kalkan
//   uyarısı) varken "kovala" yüzü + şişme; vurulunca "aci" yüzü 0,3 sn + sekme.
//   Taban durum en az BY.tutSn tutulur (ani kare atlaması yok); kare değişimi BY.gecisSn çapraz solmayla. Resim yoksa taban resim.
// Resimler: boss-<KOD>-<ifade> (Dünya Turu) ve hayalet-boss-<ifade> (klasik), ifade = kovala|bekle|kirp|aci|ofke (gorsel/BOSSYUZ-SARTNAME.md);
// resmi gorsel.js hayaletResmiCiz seçer (taban resmin YERİNE geçer). Az hareket kipinde (prefers-reduced-motion) salınım yok, yalnız ifade resmi değişir.
// Rastgelelik yalnız kimlikten türeyen belirlenimli tohumla (yuzRast, hayalet-yuz.js); Math.random yok.
const BY = {
  tutSn: 0.25,                  // taban durum (bekle / kovala / ofke) en az bu kadar sürer
  gecisSn: 0.11,                // kare geçişi çapraz solma süresi
  kovGir: 16, kovCik: 7,        // px/sn: oyuncuya doğru hız; girişte 16 üstü, çıkışta 7 altı (histerezis)
  aciSn: 0.3, aciAra: 0.9,      // acı yüzü süresi; küçük vuruşlarda iki acı arası en az
  aciBuyuk: 0.08,               // canın bu oranı tek vuruşta giderse acı aralığa bakmaz
  kirpAra: [2, 5], kirpSn: 0.14,
  kikirAra: [6, 11], kikirSn: 0.75,
  bakAra: [2.5, 5], donSn: 0.16, // sağa sola bakma: yatay aynalama
  ofkeEsik: 0.25,               // DENGE.boss.ofke.esik yoksa
  olcekAlt: 0.88, olcekUst: 1.2,
  egimEn: 8 * Math.PI / 180,
};
const _byEs = (v) => v < 0 ? -1 : 1;
const _byO = { a: null, onceki: null, k: 1 }; // hayaletResmiCiz'e verilen çıktı (tek nesne)

function bossYuzKapsam(g) { return !!g && g.isBoss === true && g.maxLife === undefined && g.type !== "ghostFade"; }
function bossYuzAz() { return typeof aeAzHareket === "function" ? aeAzHareket() : (typeof animAzHareket === "function" && animAzHareket()); }

// Boss'un saldırı hazırlığı (0-1 hedef): BS.havuz'daki uyarı aşamasındaki vuruş (kurucuda s.g = boss; istemcide s.g boş, tek boss varsa ona sayılır) ya da kalkan uyarısı
function bossYuzHazirlik(g) {
  if (g.bk > 0 && g.bkTel > 0) return 1;
  if (typeof BS === "undefined" || !BS || !BS.havuz || typeof game !== "object" || !game) return 0;
  let boss = 0;
  for (const h of game.ghosts) if (h.isBoss) boss++;
  for (const s of BS.havuz) {
    if (!s.k || !(s.d > 0) || s.t >= s.d) continue; // uyarı aşamasında değil
    if (s.g === g || (!s.g && boss === 1)) return 1;
  }
  return 0;
}
function bossYuzOfke(g) {
  if (g.ofke) return true;
  const esik = typeof DENGE === "object" && DENGE && DENGE.boss && DENGE.boss.ofke ? DENGE.boss.ofke.esik : BY.ofkeEsik;
  return g.maxHp > 0 && typeof g.hp === "number" && g.hp > 0 && g.hp / g.maxHp < esik; // istemcide g.ofke eşitlenmez: canlardan türer
}

// Durumu ilerletir (kare başına bir kez; aynı karede ikinci çağrı önbelleği kullanır); çıktı: g.__by.o
function bossYuzDurum(g, now, an) {
  let st = g.__by;
  if (!st) {
    const tohum = typeof yuzTohum === "function" ? yuzTohum({ id: g.id !== undefined ? "boss" + g.id : "boss" }) : 12345;
    st = g.__by = { tohum, t0: now, pt: -1, px: g.x, py: g.y, vx: 0, vy: 0, hiz: 0, toward: 0, mod: "bekle", modBas: -1e9, yon: 1, f: 1,
      kare: "bekle", onceki: null, kareBas: -1e9, egim: 0, hopF: 0, c: 0, hazir: 0, hp: g.hp, aci: -1e9, aciKaynak: -1e9, hit: -1e9, hitYon: 1, hitGuc: 1,
      kirp: { n: tohum ^ 0xB055B055 }, kikir: { n: tohum ^ 0x0DDBA11 }, bakN: tohum ^ 0x51ED270B, bakSon: 0,
      faz: (typeof yuzRast === "function" ? yuzRast(tohum ^ 0x7654321).v : 0.37) * Math.PI * 2 };
    st.bakSon = 2.5;
  }
  const o = st.o || (st.o = { kare: "bekle", onceki: null, k: 1, mod: "bekle", dx: 0, dy: 0, sx: 1, sy: 1, aci: 0, fx: 1, hazir: 0, ofke: false });
  if (st.pt === now) return o;
  const az = bossYuzAz();
  const oyuncu = typeof game === "object" && game && game.player && !game.player.dead && typeof game.player.x === "number" ? game.player : null;
  const dt = st.pt < 0 ? 0 : (now - st.pt) / 1000;
  const sn = (now - st.t0) / 1000;
  const donmus = typeof g.frozenUntil === "number" && g.frozenUntil > now;
  // ---- hız ve oyuncuya yaklaşma hızı (çizilen konumlardan; ışınlanma ve uzun aradan sonra sıfırlanır) ----
  if (dt > 0 && dt <= 0.25) {
    const dx = g.x - st.px, dy = g.y - st.py;
    if (Math.abs(dx) < 120 && Math.abs(dy) < 120) {
      const k = Math.min(1, dt * 10), vx = dx / dt, vy = dy / dt;
      st.vx += (Math.max(-400, Math.min(400, vx)) - st.vx) * k;
      st.vy += (Math.max(-400, Math.min(400, vy)) - st.vy) * k;
    }
    st.hiz = Math.hypot(st.vx, st.vy);
  } else { st.vx = st.vy = st.hiz = 0; }
  st.px = g.x; st.py = g.y; st.pt = now;
  let ux = 0, uy = 0;
  if (oyuncu) { const ex = oyuncu.x - g.x, ey = oyuncu.y - g.y, e = Math.hypot(ex, ey) || 1; ux = ex / e; uy = ey / e; }
  st.toward = oyuncu ? st.vx * ux + st.vy * uy : 0;
  // ---- saldırı hazırlığı (yumuşatılmış: hızlı yükselir, yavaş söner) ----
  const hedefHaz = bossYuzHazirlik(g) > 0 ? 1 : 0;
  st.hazir += (hedefHaz - st.hazir) * Math.min(1, dt * (hedefHaz > st.hazir ? 9 : 5));
  // ---- taban durum (histerezis ve en az tutma süresi) ----
  const ofke = bossYuzOfke(g);
  let hedefMod;
  if (ofke) hedefMod = "ofke";
  else if (st.hazir > 0.3) hedefMod = "kovala";
  else if (st.mod === "kovala") hedefMod = st.toward > BY.kovCik ? "kovala" : "bekle";
  else hedefMod = st.toward > BY.kovGir ? "kovala" : "bekle";
  if (st.pt0 === undefined) { st.pt0 = 1; st.mod = hedefMod; st.modBas = now; }
  else if (hedefMod !== st.mod && now - st.modBas >= BY.tutSn * 1000) { st.mod = hedefMod; st.modBas = now; }
  // ---- vurulma: acı yüzü (küçük vuruşlarda aralıklı: boss'a sürekli ateş edilince sürekli acı çekmesin) ----
  if (typeof g.hp === "number") {
    if (g.hp < st.hp - 0.001) {
      const oran = (st.hp - g.hp) / Math.max(1, g.maxHp || 1);
      if (now - st.hit > 120) { st.hit = now; st.hitYon = oyuncu ? _byEs(g.x - oyuncu.x) : -st.yon; st.hitGuc = oran >= BY.aciBuyuk ? 1 : 0.5; }
      if (oran >= BY.aciBuyuk ? now - st.aci > 400 : now - st.aci > BY.aciAra * 1000) st.aci = now;
    }
    st.hp = g.hp;
  }
  // ---- kare: acı > (bekle durumunda) kıkırdama / kırpma > taban durum ----
  const aciSn = (now - st.aci) / 1000;
  let kare = st.mod;
  let kikirK = -1;
  if (aciSn >= 0 && aciSn < BY.aciSn) kare = "aci";
  else if (st.mod === "bekle" && !donmus && typeof yuzZamanla === "function") {
    kikirK = yuzZamanla(st.kikir, sn, BY.kikirAra, BY.kikirSn);
    if (kikirK >= 0 || yuzZamanla(st.kirp, sn, BY.kirpAra, BY.kirpSn) >= 0) kare = "kirp";
  }
  if (st.kare !== kare) { st.onceki = st.kare; st.kare = kare; st.kareBas = now; }
  const kk = az || st.onceki === null ? 1 : Math.max(0, Math.min(1, (now - st.kareBas) / 1000 / BY.gecisSn));
  if (kk >= 1) st.onceki = null;
  o.kare = st.kare; o.onceki = st.onceki; o.k = kk; o.mod = st.mod; o.hazir = st.hazir; o.ofke = ofke;
  // ---- bakış yönü: yalnız bekleyince 2,5-5 sn'de bir sağa sola bakar (oyuncuya ya da öbür yana) ----
  if (st.mod === "bekle" && !donmus && sn >= st.bakSon && typeof yuzRast === "function") {
    const r = yuzRast(st.bakN); st.bakN = r.t;
    const r2 = yuzRast(st.bakN); st.bakN = r2.t;
    st.bakSon = sn + BY.bakAra[0] + r2.v * (BY.bakAra[1] - BY.bakAra[0]);
    st.yon = oyuncu && Math.abs(oyuncu.x - g.x) > 40 && r.v < 0.5 ? _byEs(oyuncu.x - g.x) : -st.yon;
  }
  if (az) st.f = st.yon; else st.f += Math.max(-dt * 2 / BY.donSn, Math.min(dt * 2 / BY.donSn, st.yon - st.f));
  // ---- çıktı: dönüşüm ----
  o.dx = o.dy = o.aci = 0; o.sx = o.sy = 1;
  o.fx = Math.abs(st.f) < 0.06 ? (st.f < 0 ? -0.06 : 0.06) : st.f;
  if (az || donmus) return o; // az hareket: salınım yok (yalnız ifade resmi değişir); donmuş boss kıpırdamaz
  const s = (g.size || 95) / 40;
  const kovuyor = st.mod !== "bekle";
  const hareketli = st.hiz > 10;
  st.c += ((kovuyor && hareketli ? 1 : 0) - st.c) * Math.min(1, dt * 6);
  // eğilme: hız yönüne en çok 8° (bekleyince az)
  st.egim += (Math.max(-1, Math.min(1, st.vx / 70)) * BY.egimEn * (kovuyor ? 1 : 0.35) - st.egim) * Math.min(1, dt * 7);
  o.aci = st.egim;
  // zıplama ve ez-uzat (yalnız kovalarken, hıza göre ritim)
  st.hopF += dt * (6.5 + Math.min(st.hiz, 150) * 0.02);
  const h = Math.abs(Math.sin(st.hopF)), e = 0.5 - h;
  o.dy -= h * 2.4 * s * st.c; o.sx *= 1 + 0.06 * st.c * e; o.sy *= 1 - 0.06 * st.c * e;
  if (!kovuyor) { // bekleme: yavaş nefes ve hafif sallanma
    const nef = Math.sin(sn * 2.0 + st.faz) * 0.03;
    o.sx *= 1 + nef; o.sy *= 1 - nef;
    o.aci += Math.sin(sn * 0.8 + st.faz) * 0.05;
  }
  if (kikirK >= 0) { // kıkırdama: küçük zıplamalı sallantı
    const p = Math.sin(kikirK * Math.PI * 6);
    o.aci += p * (1 - kikirK) * 0.1; o.dy -= Math.abs(p) * 1.3 * s * (1 - kikirK);
  }
  if (st.mod === "ofke") { // öfke: ince titreme
    o.dx += Math.sin(sn * 43 + st.faz) * 0.55 * s; o.dy += Math.sin(sn * 37 + st.faz * 2) * 0.35 * s;
    o.aci += Math.sin(sn * 29 + st.faz) * 0.012;
    const nb = Math.sin(sn * 18) * 0.015; o.sx *= 1 + nb; o.sy *= 1 - nb;
  }
  if (st.hazir > 0.01) { // saldırı hazırlığı: şişme ve ince tir tir
    o.sx *= 1 + 0.09 * st.hazir; o.sy *= 1 + 0.12 * st.hazir;
    o.dx += Math.sin(sn * 61) * 0.4 * s * st.hazir;
  }
  const hitSn = (now - st.hit) / 1000;
  if (hitSn >= 0 && hitSn < 0.22) { // sekme ve ezilme
    const k = hitSn / 0.22, a = st.hitGuc;
    o.dx += st.hitYon * 6 * s * 0.5 * a * (1 - k) + Math.sin(k * 40) * (1 - k) * 1.2 * a;
    o.sx *= 1 + 0.06 * a * Math.sin(k * Math.PI); o.sy *= 1 - 0.07 * a * Math.sin(k * Math.PI);
  }
  o.sx = Math.max(BY.olcekAlt, Math.min(BY.olcekUst, o.sx));
  o.sy = Math.max(BY.olcekAlt, Math.min(BY.olcekUst, o.sy));
  return o;
}

// drawGhost çağırır (ctx.save içinde; çağıran restore eder): dönüşümü uygular, an.byuz'e ifadeyi yazar. Kapsam dışıysa false.
// Pivot boss'un eteği (alt-orta); aynalama dikey eksende.
function bossYuzUygula(ctx, g, s, now, an, kasirga = false) {
  if (!bossYuzKapsam(g)) return false;
  const o = bossYuzDurum(g, now, an);
  if (an) an.byuz = o;
  const pv = 23 * s;
  if (o.fx !== 1 || o.aci !== 0 || o.sx !== 1 || o.sy !== 1 || o.dx !== 0 || o.dy !== 0) {
    ctx.translate(o.dx, pv + o.dy);
    if (o.aci && !kasirga) ctx.rotate(o.aci);
    ctx.scale(o.fx * o.sx, o.sy);
    ctx.translate(0, -pv);
  }
  return true;
}

// gorsel.js hayaletResmiCiz: taban resim anahtarına göre çizilecek ifade karesi (ve solan önceki kare); hazır değilse null (taban resim çizilir)
function bossYuzResim(o, taban) {
  if (!o || typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) return null;
  const hazir = (a) => !!GORSEL_LISTESI[a] && !!gorsel(a);
  const a = `${taban}-${o.kare}`;
  if (!hazir(a)) return null;
  const b = o.onceki ? `${taban}-${o.onceki}` : null;
  _byO.a = a; _byO.onceki = b && hazir(b) ? b : null; _byO.k = _byO.onceki ? o.k : 1;
  return _byO;
}
