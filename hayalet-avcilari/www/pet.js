/* ============================================================
   HAYALET AVCILARI — PETLER (3.15.0)
   Kullanıcının isteği: "Saldırabilen pet ekleyelim karakterlerin yanına kedi köpek kuş gibi."
   - Mağaza › 🐾 Petler: kedi, köpek, kuş paraya alınır; biri "yanına alınır" (save.pet), save.ownedPets sahip olunanlar.
   - Pet oyuncuyu izler. Oyuncuya PET_TASMA px'ten yakın bir hayalet varsa ona koşar ve saldırır; tasmadan uzaklaşınca
     oyuncuya döner, çok geride kalırsa yanına ışınlanır.
   - Kedi: çevik, sık pençe. Köpek: güçlü ısırık, hayaleti bir an sersemletir. Kuş: uçar (duvar ve su engel değil),
     tepeden gagalar. Hasar bölümle biraz artar (her 6 bölümde +1).
   - 3.15.1, kullanıcının istekleri: "Hayaletler petlere de vursun, köpeklerin 5 canı olsun.", "Bütün petlerin 5 canı
     olsun." Her petin 5 canı var. Hayalete değince ve düşman mermisi çarpınca 1 can (boss 2) gider; sonra PET_KORUMA
     sn dokunulmaz.
     Sersemlemiş hayalet ısırmaz. Can bitince pet bayılır, PET_DIRILME sn sonra oyuncunun yanında tam canla döner.
     Her bölümde tam canla başlar. Canı eksikken başının üstünde kalpler görünür.
   - Çevrimiçinde de her oyuncunun peti kendi cihazında koşar; vuruşu mermi gibi kurucuya gider (uzaktanVur). Türü ve
     konumu oda kaydına yazılır (players/$uid/pet, px, py): ötekiler onu görür (uzakPetleriCiz).
   Sınama: test/pet.test.mjs.
   ============================================================ */

const PETLER = {
  kedi:  { ad: t("Kedi"),  simge: "🐱", cost: 12000, desc: t("Çevik: hayalete atlayıp pençeler."), hiz: 1.15, hasar: 1, ara: 0.55, uzanma: 16, can: 5 },
  kopek: { ad: t("Köpek"), simge: "🐶", cost: 30000, desc: t("Güçlü ısırık: hayaleti bir an sersemletir."), hiz: 1.0, hasar: 2, ara: 1.0, uzanma: 18, sersem: 0.6, can: 5 },
  kus:   { ad: t("Kuş"),   simge: "🐦", cost: 60000, desc: t("Uçar: duvar ve suyun üstünden geçip tepeden gagalar."), hiz: 1.25, hasar: 2, ara: 0.8, uzanma: 12, ucar: true, can: 5 },
};
const PET_TASMA = 260;   // oyuncudan bu kadar uzaktaki hayaletle uğraşmaz (px)
const PET_IZ = 56;       // takipte oyuncunun bu kadar gerisinde durur (px)
const PET_KORUMA = 1.2;  // vurulduktan sonra dokunulmaz (sn)
const PET_DIRILME = 15;  // bayılan pet bu kadar sonra döner (sn)

const petEngel = (x, y, r) => collidesWalls(x, y, r) || kopruluSuCarpar(x, y, r);
const petMesafe = (x, y, r) => Math.min(engelMesafesi(game.walls, x, y, r), kopruluSuMesafesi(x, y, r));

function petSecili() {
  const k = save.pet;
  return k && PETLER[k] && save.ownedPets && save.ownedPets[k] ? k : "";
}

// startGame ve her yeni bölüm çağırır
function petKur() {
  game.pet = null;
  const tur = petSecili();
  if (!tur || !game.player) return;
  const yer = PETLER[tur].ucar ? { x: game.player.x + 45, y: game.player.y - 5 } : suGecidiTemizYer(game.player.x, game.player.y, 14, petEngel, [45, 25]);
  const can = PETLER[tur].can;
  game.pet = { tur, x: yer.x, y: yer.y, r: 14, yon: 1, yurume: 0, sonVurus: -1e9, saldiri: 0, saldiriyor: false, takili: 0, sonMesafe: 1e9, ilerlemeSure: 0, kanat: 0, can, maxCan: can, koruma: 0, baygin: 0 };
}

// Pete vurulur (hayalet teması, düşman mermisi); can biterse bayılır
function petHasar(miktar) {
  const p = game.pet;
  if (!p || p.baygin > 0 || p.koruma > 0) return false;
  p.can = Math.max(0, p.can - miktar);
  p.koruma = PET_KORUMA;
  spawnHitParticles(p.x, p.y);
  if (p.can <= 0) {
    p.baygin = PET_DIRILME;
    showFloat(t("{simge} {ad} bayıldı!", { simge: PETLER[p.tur].simge, ad: PETLER[p.tur].ad }), p.x, p.y - 30);
  }
  return true;
}

// Hayalet teması ve düşman mermileri (her karede, petGuncelle'den)
function petDarbeleri(now) {
  const p = game.pet;
  if (!p || p.baygin > 0 || p.koruma > 0) return;
  for (const g of game.ghosts) {
    if ((g.frozenUntil || 0) > now) continue; // sersemlemiş hayalet ısırmaz
    if (Math.hypot(g.x - p.x, g.y - p.y) < g.r + p.r) { petHasar(g.isBoss ? 2 : 1); return; }
  }
  const dizi = game.enemyProjectiles || [];
  for (let i = dizi.length - 1; i >= 0; i--) {
    const m = dizi[i];
    if (Math.hypot(m.x - p.x, m.y - p.y) >= p.r + 7) continue;
    petHasar(m.isBoss ? 2 : 1);
    if (online.mode === "client" || m.sunucu) mermiBitti(m); // SRV10
    dizi.splice(i, 1);
    return;
  }
}

// Bir hayalete vur: tek kişilikte ve kurucuda doğrudan, istemcide kurucuya olay (mermi vuruşuyla aynı yol)
function petVur(g, dmg) {
  spawnHitParticles(g.x, g.y);
  if (online.mode === "client") { uzaktanVur(g, dmg); audio.hit(); return; }
  g.hp -= bossHasarSinirla(g, dmg);
  g.uzakVurdu = false;
  if (g.hp <= 0) killGhost(g, game.ghosts.indexOf(g));
  else audio.hit();
}

function petHedefi(p) {
  // YLD1: hedefini kendi seçer (yoldas.js): yakın olanı, öteki yoldaşların uğraşmadığını yeğler
  return (p._hdf = yoldasHedefSec(p, (g) => !(g.cikis > 0) // DNT-A-12: yuvadan belirmekte olan hayalet vurulamaz (mermide olduğu gibi)
    && !(g.elit && typeof elitHedefDisi === "function" && elitHedefDisi(g)), PET_TASMA)); // DNT-A-12: görünmez gölge elit hedef olmaz
}

const PET_ADIM_PERIYOT = 2 * Math.PI / 16; // yurume*16 radyan: bir devir = bir yürüyüş döngüsü
// YUR1: bir döngüde (iki adım) gövdenin yolu (piksel). Bacaklı 3B pet kısa ve sık adımlar, tek resimlik canavar daha uzun zıplar
const PET_ADIM_CEVRIM = 46, PET_HOP_CEVRIM = 58;
const PET_BACAK_YOLU = { kedi: 13.5, kopek: 13.5 }; // yerdeki ayağın gövdeye göre süpürdüğü yol (3B modelden ölçüldü)
function petCevrim(tur) { return PET_BACAK_YOLU[tur] ? PET_ADIM_CEVRIM : PET_HOP_CEVRIM; }
// Çizim kaydırması: ayak yerdeyken yerinde durur, gövde kalan yolu havada alır
function petAdimKay(o, tur, yurume) {
  if (!(yurume > 0)) return { x: 0, y: 0, zip: 0 };
  if (window.Canavar3B && window.Canavar3B.uc3(tur)) return { x: 0, y: 0, zip: 0 }; // CNV3B-2: 3B canavar kendi adımını atar
  const uc3 = PET_BACAK_YOLU[tur] && window.Hayvan3D && window.Hayvan3D.hazirMi(tur);
  const h = uc3 ? hopAdim(yurume * 16, PET_ADIM_CEVRIM / 2, PET_BACAK_YOLU[tur], 0.75, 8) : hopAdim(yurume * 16, petCevrim(tur) / 2, 0, 0.35, 0);
  return { x: (o._admMx || 0) * h.kay, y: (o._admMy || 0) * h.kay, zip: h.zip * (uc3 ? 3 : 6) };
}
function petYuru(p, hx, hy, hiz, dt) {
  const dx = hx - p.x, dy = hy - p.y, d = Math.hypot(dx, dy);
  if (d < 1) return false;
  const adim = Math.min(d, hiz * dt);
  if (Math.abs(dx) > 2) p.yon = dx > 0 ? 1 : -1;
  if (PETLER[p.tur].ucar) { p.x += (dx / d) * adim; p.y += (dy / d) * adim; return true; }
  return kayarakYuru(p, (dx / d) * adim, (dy / d) * adim, petEngel, petMesafe);
}

// update() her karede çağırır
function petGuncelle(dt, now) {
  const p = game.pet;
  if (!p || !game.player) return;
  const tanim = PETLER[p.tur], oy = game.player;
  if (p.baygin > 0) {
    p.baygin -= dt;
    if (p.baygin > 0) return;
    const yer = tanim.ucar ? { x: oy.x + 45, y: oy.y - 5 } : suGecidiTemizYer(oy.x, oy.y, p.r, petEngel, [45, 25]);
    Object.assign(p, { x: yer.x, y: yer.y, can: p.maxCan, baygin: 0, koruma: PET_KORUMA, takili: 0 });
    yoldasDinlen(p, 2.5); // YLD1: döndüğünde önce avcının yanında durur
    showFloat(t("{simge} {ad} geri döndü!", { simge: tanim.simge, ad: tanim.ad }), p.x, p.y - 30);
  }
  p.koruma = Math.max(0, p.koruma - dt);
  if (!oy.dead) petDarbeleri(now);
  if (p.baygin > 0) return;
  const hiz = oy.speed * tanim.hiz;
  const petX0 = p.x, petY0 = p.y; // ADM1
  p.saldiri = Math.max(0, p.saldiri - dt * 4);
  p.kanat += dt;
  const hedef = oy.dead ? null : petHedefi(p);
  let yurudu = false, vuruyor = false, dinleniyor = false;
  if (hedef) {
    if (p.yg) p.yg.var = false;
    const menzil = hedef.r + p.r + tanim.uzanma;
    const d = Math.hypot(hedef.x - p.x, hedef.y - p.y);
    if (d > menzil || (tanim.ates && typeof atisYoluAcik === "function" && !atisYoluAcik(p.x, p.y, hedef))) yurudu = petYuru(p, hedef.x, hedef.y, hiz * 1.1, dt);
    else {
      vuruyor = true;
      p.yon = hedef.x >= p.x ? 1 : -1;
      if (now - p.sonVurus >= tanim.ara * 1000) {
        p.sonVurus = now;
        p.saldiri = 1;
        if (tanim.sersem) {
          if (online.mode === "client") {
            // İstemcinin köpeği sersemletti: host kendi peti gibi dondursun
            if (typeof hedef._idx === "number") online.pendingEvents.push({ type: "stun", gi: hedef._idx, duration: Math.min(5000, Math.round(tanim.sersem * 1000)), by: online.uid }); // KRL1: kural "by" ister, yoksa olay reddedilirdi
          } else {
            hedef.frozenUntil = Math.max(hedef.frozenUntil || 0, performance.now() + tanim.sersem * 1000);
          }
        }
        petVur(hedef, tanim.hasar + Math.floor((game.level - 1) / 6));
      }
    }
  } else {
    // YLD1: kendi başına gezer (yoldas.js); açık yer bulamazsa oyuncunun sağına döner
    const y = yoldasGez(p, { rMin: 60, rMax: 170, engel: tanim.ucar ? () => false : (x, yy) => petEngel(x, yy, p.r + 2) }, dt);
    if (y) { dinleniyor = y.dur; if (!y.dur) yurudu = petYuru(p, y.x, y.y, hiz * y.hizKat, dt); }
    else {
      const hx = oy.x + 45, hy = oy.y + 25 + (tanim.ucar ? -30 : 0);
      if (Math.hypot(hx - p.x, hy - p.y) > 18) yurudu = petYuru(p, hx, hy, hiz, dt);
    }
  }
  p.saldiriyor = vuruyor;
  // ADM1: pet adımı da gidilen yoldan akar (yurume * 16 = radyan; bir devir ≈ bir tam yürüyüş döngüsü, PET_ADIM_CEVRIM px)
  adimIlerlet(p, "yurume", yurudu ? p.x - petX0 : 0, yurudu ? p.y - petY0 : 0, dt, { cevrimPx: petCevrim(p.tur), periyot: PET_ADIM_PERIYOT });
  // Yürüyen pet oyuncuya dönerken 2,5 sn'de 20 px yaklaşamadıysa (suda kayarak takılma) yanına ışınlan
  if (!tanim.ucar && !hedef) {
    if (p.sonMesafe === undefined) { p.sonMesafe = 1e9; p.ilerlemeSure = 0; }
    const dp = Math.hypot(oy.x - p.x, oy.y - p.y) || 1;
    if (dp <= (p.yg && p.yg.var ? 260 : 110) || dp <= p.sonMesafe - 20) { p.sonMesafe = dp; p.ilerlemeSure = 0; } // yanında duruyorsa takılma sayılmaz
    else p.ilerlemeSure += dt;
    if (p.ilerlemeSure > 2.5) {
      const yer = suGecidiTemizYer(oy.x, oy.y, p.r, petEngel, [45, 25]);
      p.x = yer.x; p.y = yer.y; p.ilerlemeSure = 0; p.sonMesafe = 1e9; p.takili = 0;
    }
  }
  // Gitmek isteyip gidemiyorsa (duvar, su) takılmıştır: 2 sn sonra oyuncunun yanına
  p.takili = dinleniyor ? 0 : !yurudu && !vuruyor && Math.hypot(oy.x - p.x, oy.y - p.y) > PET_IZ + 30 ? p.takili + dt : (hedef && !yurudu && !vuruyor ? p.takili + dt : 0);
  if (Math.hypot(oy.x - p.x, oy.y - p.y) > 650 || p.takili > 2) {
    const yer = tanim.ucar ? { x: oy.x + 45, y: oy.y - 5 } : suGecidiTemizYer(oy.x, oy.y, p.r, petEngel, [45, 25]);
    p.x = yer.x; p.y = yer.y; p.takili = 0; yoldasDinlen(p, 1); // YLD1
  }
}

// ---------- çizim ----------
function kediCiz(ctx, s, yurume, saldiri) {
  const ad = Math.sin(yurume * 16) * 3 * s;
  ctx.fillStyle = "#f59e0b"; ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 1.5 * s;
  ctx.beginPath(); ctx.moveTo(-14 * s, -6 * s); ctx.quadraticCurveTo(-26 * s, -22 * s, -18 * s, -30 * s); ctx.stroke(); // kuyruk
  ctx.lineWidth = 4 * s; ctx.strokeStyle = "#f59e0b"; ctx.stroke();
  ctx.fillStyle = "#d97706";
  for (const [x, f] of [[-8, ad], [8, -ad]]) { ctx.fillRect((x - 2) * s, 2 * s + f * 0.3, 4 * s, 8 * s); }      // bacaklar
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath(); ctx.ellipse(0, 0, 15 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();                               // gövde
  ctx.beginPath(); ctx.arc(14 * s, -9 * s, 9 * s, 0, Math.PI * 2); ctx.fill();                                     // baş
  for (const x of [9, 18]) { ctx.beginPath(); ctx.moveTo((x - 4) * s, -14 * s); ctx.lineTo(x * s, -23 * s); ctx.lineTo((x + 4) * s, -14 * s); ctx.fill(); }
  ctx.fillStyle = "#fef3c7"; ctx.beginPath(); ctx.ellipse(17 * s, -6 * s, 4.5 * s, 3.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.ellipse(12 * s, -11 * s, 1.4 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.ellipse(18 * s, -11 * s, 1.4 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.arc(19 * s, -7 * s, 1.4 * s, 0, Math.PI * 2); ctx.fill();
  if (saldiri > 0) {                                                                                                // pençe izleri
    ctx.strokeStyle = `rgba(255,255,255,${saldiri})`; ctx.lineWidth = 2 * s;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(26 * s, (-16 + i * 6) * s); ctx.lineTo(36 * s, (-10 + i * 6) * s); ctx.stroke(); }
  }
}

function kopekCiz(ctx, s, yurume, saldiri, zaman) {
  const ad = Math.sin(yurume * 14) * 3 * s, kuyruk = Math.sin(zaman * 14) * 0.5;
  ctx.save(); ctx.translate(-15 * s, -4 * s); ctx.rotate(-0.8 + kuyruk);
  ctx.fillStyle = "#92400e"; ctx.fillRect(-2 * s, -12 * s, 4 * s, 12 * s); ctx.restore();                        // kuyruk
  ctx.fillStyle = "#78350f";
  for (const [x, f] of [[-9, ad], [9, -ad]]) ctx.fillRect((x - 2.5) * s, 3 * s + f * 0.3, 5 * s, 9 * s);           // bacaklar
  ctx.fillStyle = "#b45309";
  ctx.beginPath(); ctx.ellipse(0, 0, 17 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();                               // gövde
  ctx.beginPath(); ctx.arc(15 * s, -10 * s, 10 * s, 0, Math.PI * 2); ctx.fill();                                   // baş
  ctx.fillStyle = "#d6a36b"; ctx.beginPath(); ctx.ellipse(23 * s, -7 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill(); // ağız
  ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(28 * s, -9 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();           // burun
  ctx.beginPath(); ctx.arc(16 * s, -13 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();                                   // göz
  ctx.fillStyle = "#78350f"; ctx.beginPath(); ctx.ellipse(9 * s, -9 * s, 4 * s, 9 * s, 0.35, 0, Math.PI * 2); ctx.fill(); // sarkık kulak
  if (saldiri > 0) {                                                                                                // havlama / ısırık
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo((20 + i * 3) * s, -3 * s); ctx.lineTo((21.5 + i * 3) * s, 0); ctx.lineTo((23 + i * 3) * s, -3 * s); ctx.fill(); }
    ctx.strokeStyle = `rgba(253,224,71,${saldiri})`; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.arc(30 * s, -8 * s, 9 * s, -0.9, 0.9); ctx.stroke();
  }
}

function kusCiz(ctx, s, kanat, saldiri) {
  const cirp = Math.sin(kanat * 22) * 0.9;
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath(); ctx.moveTo(-10 * s, 0); ctx.lineTo(-20 * s, -5 * s); ctx.lineTo(-19 * s, 4 * s); ctx.closePath(); ctx.fill(); // kuyruk
  ctx.beginPath(); ctx.ellipse(0, 0, 12 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();                                  // gövde
  ctx.fillStyle = "#e0f2fe"; ctx.beginPath(); ctx.ellipse(3 * s, 3 * s, 7 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill(); // göğüs
  ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(10 * s, -6 * s, 7 * s, 0, Math.PI * 2); ctx.fill();             // baş
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath(); ctx.moveTo(16 * s, -7 * s); ctx.lineTo((23 + saldiri * 4) * s, -5 * s); ctx.lineTo(16 * s, -3 * s); ctx.closePath(); ctx.fill(); // gaga
  ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(12 * s, -8 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(-2 * s, -3 * s); ctx.scale(1, cirp);                                                      // kanat
  ctx.fillStyle = "#0284c7"; ctx.beginPath(); ctx.ellipse(0, -7 * s, 9 * s, 7 * s, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Petin kendisi (merkez 0,0; sağa bakar); mağaza simgesi de bunu kullanır
// Resim kutuları (s birimi; x, y, w, h): kod çiziminin kapladığı alan, alt kenar ayak hizası
const PET_KUTU = { kedi: [-24, -31, 48, 42], kopek: [-21, -21, 52, 33], kus: [-21, -15, 45, 24] };

function petResmi(ctx, tur, s, durum = {}) {
  const { yurume = 0, saldiri = 0, kanat = 0, zaman = 0 } = durum;
  const kutu = PET_KUTU[tur];
  // HYV1: Meshy 3B modeli (hayvan-3d.js, pişmiş kare önbelleği); WebGL ya da model yoksa aşağıdaki 2B resim çizimi
  if (window.Hayvan3D && window.Hayvan3D.pet(ctx, tur, s, { yurume, saldiri, kanat })) { petSaldiriIzi(ctx, tur, s, saldiri); return; }
  // ChatGPT yürüyüş / kanat kareleri (N10, N11): adım ve kanat evresi kod animasyonuyla aynı ritimde
  const evre = tur === "kus" ? kanat * 22 / (Math.PI * 2) : yurume * 16 / (Math.PI * 2);
  const kare = kutu && typeof animDongu === "function" ? animDongu(tur, evre, 3) : 0;
  if (kare) {
    ctx.save();
    ctx.translate(saldiri * 5 * s, 0);
    // LAV3b: adım kareleri çapraz karışır (3 kare/tur kesik görünürdü)
    if (!(typeof animGovdeCizKarisik === "function" && animGovdeCizKarisik(ctx, tur, evre, 3, kutu[0] * s, kutu[1] * s, kutu[2] * s, kutu[3] * s, true))) animGovdeCiz(ctx, tur, kare, kutu[0] * s, kutu[1] * s, kutu[2] * s, kutu[3] * s, true);
    ctx.restore();
    petSaldiriIzi(ctx, tur, s, saldiri);
    return;
  }
  if (kutu && typeof gorsel === "function" && gorsel(`pet-${tur}`)) {
    // ChatGPT görseli (gorsel.js): yürürken sallanır, kuş kanat çırparken hafifçe kabarır, saldırırken öne atılır
    ctx.save();
    if (tur === "kus") ctx.scale(1, 1 + Math.sin(kanat * 22) * 0.06);
    else ctx.rotate(Math.sin(yurume * 16) * 0.07);
    ctx.translate(saldiri * 5 * s, 0);
    gorselKutuya(ctx, `pet-${tur}`, kutu[0] * s, kutu[1] * s, kutu[2] * s, kutu[3] * s, true);
    ctx.restore();
    petSaldiriIzi(ctx, tur, s, saldiri);
    return;
  }
  if (tur === "kedi") kediCiz(ctx, s, yurume, saldiri);
  else if (tur === "kopek") kopekCiz(ctx, s, yurume, saldiri, zaman);
  else kusCiz(ctx, s, kanat, saldiri);
}

// Saldırı izi resimli petlerde de görünsün: kedide pençe, köpekte havlama, kuşta gaga darbesi
function petSaldiriIzi(ctx, tur, s, saldiri) {
  if (!(saldiri > 0)) return;
  ctx.save();
  ctx.lineWidth = 2.5 * s;
  if (tur === "kedi" && typeof gorsel === "function" && gorsel("efekt-pence")) {
    // GOR4: ChatGPT pençe izi (efekt-pence); kod çizgilerinin kapladığı alana, saldırı gücüyle solar
    ctx.globalAlpha *= Math.min(1, saldiri);
    gorselKutuya(ctx, "efekt-pence", 22 * s, -24 * s, 30 * s, 26 * s);
  } else if (tur === "kedi") {
    ctx.strokeStyle = `rgba(255,255,255,${saldiri})`;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(26 * s, (-16 + i * 6) * s); ctx.lineTo(36 * s, (-10 + i * 6) * s); ctx.stroke(); }
  } else if (tur === "kopek") {
    ctx.strokeStyle = `rgba(253,224,71,${saldiri})`;
    ctx.beginPath(); ctx.arc(32 * s, -8 * s, 9 * s, -0.9, 0.9); ctx.stroke();
  } else {
    ctx.strokeStyle = `rgba(255,255,255,${saldiri})`;
    ctx.beginPath(); ctx.arc(28 * s, -6 * s, 6 * s, -0.8, 0.8); ctx.stroke();
  }
  ctx.restore();
}

// render() oyuncudan önce (kara petleri) ve sonra (kuş) çağırır
function petCiz(ctx, ucanlar) {
  const p = game.pet;
  if (!p || p.baygin > 0 || !!PETLER[p.tur].ucar !== !!ucanlar) return;
  const zaman = performance.now() / 1000, ucar = PETLER[p.tur].ucar;
  if (p.koruma > 0 && Math.floor(p.koruma * 10) % 2 === 0) return; // vurulunca yanıp söner
  const yuk = ucar ? 24 + Math.sin(zaman * 3) * 3 - p.saldiri * 14 : p.saldiri * 6;
  const adk = ucar ? null : petAdimKay(p, p.tur, p.yurume); // YUR1
  const kopruYuk = (!ucar && typeof kopruYukselti === "function") ? kopruYukselti(p.x, p.y) : 0; // GLG1: yer peti köprü kemerinde yükselir
  ctx.save();
  if (kopruYuk) ctx.translate(0, -kopruYuk);
  if (adk) ctx.translate(adk.x, adk.y);
  ctx.fillStyle = "rgba(0,0,0,0.25)";                                                                                // gölge
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, ucar ? 9 : 15, ucar ? 4 : 5, 0, 0, Math.PI * 2); ctx.fill();
  if (!ucar) { // GLG1: yer petinin ayaklarına temas gölgesi
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.translate(p.x, p.y - yuk - (adk ? adk.zip : 0));
  if (typeof anmYalpa === "function") ctx.rotate(ucar ? anmYalpa(zaman * 3, 0.05) : (p.yurume > 0 ? anmYalpa(p.yurume * 16, 0.06) : 0)); // ANM1: yalpa
  ctx.scale(p.yon, 1);
  petResmi(ctx, p.tur, 1, { yurume: p.yurume, saldiri: p.saldiri, kanat: p.kanat, zaman, o: p, x: p.x, y: p.y, yon: p.yon, kendi: true });
  ctx.restore();
  if (p.can < p.maxCan) petCanCiz(ctx, p.x, p.y - yuk - 34, p.can, p.maxCan);
}

// Başın üstünde can kalpleri (dolu ve boş)
function petCanCiz(ctx, x, y, can, maxCan) {
  // ChatGPT can çerçevesi (ui-can-cubugu) varsa: kalpler yerine çubuk (dolgu can/maxCan); yoksa kod kalpleri
  if (typeof canCubuguCiz === "function" && canCubuguCiz(ctx, x, y - 1, 28, maxCan > 0 ? can / maxCan : 0, "#ef4444", "rgba(0,0,0,0.7)")) return;
  const ara = 9, bas = x - ((maxCan - 1) * ara) / 2;
  ctx.save();
  for (let i = 0; i < maxCan; i++) {
    const cx = bas + i * ara;
    ctx.fillStyle = i < can ? "#ef4444" : "rgba(0,0,0,0.45)";
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, y + 3);
    ctx.bezierCurveTo(cx - 6, y - 1, cx - 3, y - 6, cx, y - 3);
    ctx.bezierCurveTo(cx + 3, y - 6, cx + 6, y - 1, cx, y + 3);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Mağaza kartındaki simge (canvas)
function petSimgesi(tur) {
  const cv = document.createElement("canvas");
  cv.width = 64; cv.height = 52;
  const ctx = cv.getContext("2d");
  ctx.translate(30, 32);
  petResmi(ctx, tur, 1.15, { kanat: 0.05 });
  return cv;
}

// ---------- çevrimiçi: öbür oyuncuların petleri (yalnız görüntü) ----------
// Konum oda kaydından gelir (players/$uid/px, py); arası yumuşak izlenir, yürüme ve yön hareketten çıkarılır
function uzakPetleriGuncelle(dt) {
  for (const rp of Object.values(online.remotePlayers)) {
    if (!rp || !rp.pet || !Number.isFinite(rp.petHx)) continue;
    if (!Number.isFinite(rp.petX) || Math.hypot(rp.petHx - rp.petX, rp.petHy - rp.petY) > 400) {
      rp.petX = rp.petHx; rp.petY = rp.petHy; rp.petYurume = 0; rp.petYon = 1;
      continue;
    }
    const dx = rp.petHx - rp.petX, dy = rp.petHy - rp.petY, k = Math.min(1, dt * 10);
    rp.petX += dx * k; rp.petY += dy * k;
    if (Math.abs(dx) > 1.5) rp.petYon = dx > 0 ? 1 : -1;
    // ADM1: uzak petin adımı da ekrandaki gerçek yer değiştirmeden akar
    const adimDx = dx * k, adimDy = dy * k;
    adimIlerlet(rp, "petYurume", Math.hypot(dx, dy) > 2 ? adimDx : 0, Math.hypot(dx, dy) > 2 ? adimDy : 0, dt, { cevrimPx: petCevrim(rp.pet), periyot: PET_ADIM_PERIYOT });
    rp.petKanat = (rp.petKanat || 0) + dt;
  }
}

function uzakPetleriCiz(ctx, ucanlar) {
  if (!online.mode) return;
  const zaman = performance.now() / 1000;
  for (const rp of Object.values(online.remotePlayers)) {
    if (!rp || !rp.pet || !Number.isFinite(rp.petX) || !!PETLER[rp.pet].ucar !== !!ucanlar) continue;
    const yuk = ucanlar ? 24 + Math.sin(zaman * 3) * 3 : 0;
    const adk = ucanlar ? null : petAdimKay(rp, rp.pet, rp.petYurume || 0); // YUR1
    const kopruYuk = (!ucanlar && typeof kopruYukselti === "function") ? kopruYukselti(rp.petX, rp.petY) : 0;
    ctx.save();
    if (kopruYuk) ctx.translate(0, -kopruYuk);
    if (adk) ctx.translate(adk.x, adk.y);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath(); ctx.ellipse(rp.petX, rp.petY + 10, ucanlar ? 9 : 15, ucanlar ? 4 : 5, 0, 0, Math.PI * 2); ctx.fill();
    if (!ucanlar) {
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath(); ctx.ellipse(rp.petX, rp.petY + 10, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.translate(rp.petX, rp.petY - yuk - (adk ? adk.zip : 0));
    if (typeof anmYalpa === "function") ctx.rotate(ucanlar ? anmYalpa(zaman * 3, 0.05) : ((rp.petYurume || 0) > 0 ? anmYalpa(rp.petYurume * 16, 0.06) : 0));
    ctx.scale(rp.petYon || 1, 1);
    petResmi(ctx, rp.pet, 1, { yurume: rp.petYurume || 0, kanat: rp.petKanat || 0, zaman, o: rp, x: rp.petX, y: rp.petY, yon: rp.petYon || 1 });
    ctx.restore();
  }
}
