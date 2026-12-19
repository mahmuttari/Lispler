/* ============================================================
   HAYALET AVCILARI — BOSS CANI, EVRELERİ VE HASAR SINIRI (BOS5)
   Kullanıcı: "Boss çok kolay ölmesin, onu iyi ayarla." Eski can 8 + 4·bölüm idi; tipik oyuncu boss'u 3-8 sn'de indiriyordu.
   - bossHpHesapla(bölüm, oyuncu, bot): DENGE.boss.hp tablosundan (bölüm → can) doğrusal ara değer; tablo, tipik oyuncunun
     boss'a ortalama DPS'i × hedef süredir (test/bos5.test.mjs'te ölçüm). Her fazladan oyuncu için DENGE.boss.oyuncuArtis,
     6. bölümden sonra yanında bot varsa DENGE.boss.botArtis kadar artar.
   - Evre kalkanı: can %66 ve %33'e inince boss kısa süre (DENGE.boss.kalkan.sn) kalkan açar: hasarın %80'i emilir, minyon dalgası çağırır.
   - Öfke: can %25'in altında boss biraz hızlanır ve sık atış yapar (tek sefer, sınırlı).
   - bossHasarSinirla(g, dmg, kaynak, carpan): boss'a hasar verilen HER yol buradan geçer. Sıra: kaynak çarpanı ("super": çarpan en çok
     DENGE.bossSuperTavan; "arac": ×DENGE.bossAracCarpan) → tek vuruş tavanı (maxHp × DENGE.boss.tekVurus) → kalkan emilimi.
   Kurucu ve tek kişilik simüle eder; istemci vuruşu "hit" olayıyla kurucuya yollar, azaltma orada uygulanır (ağ paketine alan eklenmedi).
   Math.random yok; zaman dt ile akar (duraklatmada kalkan süresi de durur).
   ============================================================ */

// Boş yer tutucu: DENGE.boss tanımsızsa (çok eski yükleme) sınırlama yapılmaz.
function bossAyar() { return (typeof DENGE !== "undefined" && DENGE && DENGE.boss) || null; }

// Bölüme göre taban can: tablodaki iki komşu bölüm arasında doğrusal; 30'dan sonra bölüm başına hpSonrasi
function bossTabanHp(bolum) {
  const B = bossAyar();
  const L = Math.max(1, Math.floor(bolum || 1));
  const T = B.hp;
  if (L >= T[T.length - 1][0]) return T[T.length - 1][1] + (L - T[T.length - 1][0]) * B.hpSonrasi;
  for (let i = 1; i < T.length; i++) {
    if (L <= T[i][0]) {
      const a = T[i - 1], b = T[i];
      return a[1] + (b[1] - a[1]) * (L - a[0]) / (b[0] - a[0]);
    }
  }
  return T[0][1];
}
// oyuncu: sahnedeki insan oyuncu sayısı (≥ 1); bot: yanında yardımcı bot var mı (yalnız botDeneme'den sonraki bölümlerde sayılır)
function bossHpHesapla(bolum, oyuncu, bot) {
  const B = bossAyar();
  if (!B) return 8 + (bolum || 1) * 4;
  let hp = bossTabanHp(bolum);
  hp *= 1 + B.oyuncuArtis * (Math.max(1, oyuncu | 0 || 1) - 1);
  if (bot && (bolum || 1) > DENGE.botDeneme) hp *= 1 + B.botArtis;
  return Math.max(1, Math.round(hp));
}

// Süper atış çarpanını boss için tavanlar (SLH3 çağırınca kullanır): 1,5 / 2 / 3 → 1,5 / 1,5 / 1,5
function bossSuperCarpan(m) { return Math.min(m, DENGE.bossSuperTavan); }

// Boss'a gelen hasarı sınırlar. Boss değilse ya da hasar ≤ 0 ise dmg aynen döner.
// kaynak: "super" (carpan = uygulanmış süper çarpanı; dmg zaten çarpılmıştır, tavan aşılıyorsa oranlanır),
//         "arac" (tank topu ve infilakı: ×bossAracCarpan), ya da boş. Dönüş: boss'tan DÜŞÜLECEK hasar.
function bossHasarSinirla(g, dmg, kaynak, carpan) {
  if (!g || !g.isBoss || !(dmg > 0)) return dmg;
  const B = bossAyar();
  if (!B) return dmg;
  if (kaynak === "super" && carpan > DENGE.bossSuperTavan) dmg = dmg * DENGE.bossSuperTavan / carpan;
  else if (kaynak === "arac") dmg *= DENGE.bossAracCarpan;
  const tavan = (g.maxHp || g.hp) * B.tekVurus;
  if (dmg > tavan) dmg = tavan;
  if (g.kalkan > 0 && !g.sunucu) dmg *= 1 - B.kalkan.azalt; // SRV15
  return dmg;
}

// ---- Evreler ----
function bossEvreKalkanAc(g) {
  const K = bossAyar().kalkan;
  g.kalkan = K.sn; g.kalkanSn = K.sn;
  const n = Math.min(K.minyonTavan, K.minyon + Math.floor((game.level || 1) / 10));
  if (typeof spawnBossMinion === "function") for (let i = 0; i < n; i++) spawnBossMinion(g);
  g.minionState = "minions_alive"; g.minionTimer = 5; // olağan minyon sayacı çakışmasın
  if (typeof showFloat === "function") showFloat("🛡️", g.x, g.y - 74);
  if (game.particles) for (let i = 0; i < 14; i++) game.particles.push({ x: g.x, y: g.y, vx: Math.cos(i * 0.449) * 150, vy: Math.sin(i * 0.449) * 150, life: 0.45, color: "#7dd3fc" });
}
function bossEvreOfkeAc(g) {
  const O = bossAyar().ofke, T = DENGE.bossHizTavan * O.hiz;
  g.speed = Math.min(T, g.speed * O.hiz);
  g.fireRate = Math.max(O.atisEn, (g.fireRate || 2400) * O.atis);
  g.ofke = true;
  if (typeof showFloat === "function") showFloat("🔥", g.x, g.y - 74);
}
// Her karede (kurucu / tek kişilik) çağrılır
function bossEvreAdim(dt) {
  const B = bossAyar();
  if (!B || (typeof online !== "undefined" && online && online.mode === "client")) return;
  for (const g of game.ghosts) {
    if (!g.isBoss || !(g.maxHp > 0) || g.hp <= 0 || g.sunucu) continue; // SRV15
    const oran = g.hp / g.maxHp, es = B.kalkan.esik;
    if (!g.ev) { // ilk görülüşte: aşılmış eşikler kalkansız işaretlenir (kurucu devri, eski kayıt)
      g.ev = es.map((e) => oran <= e); g.kalkan = 0;
      if (oran < B.ofke.esik && !g.ofke) g.ofke = true;
    }
    if (g.kalkan > 0) {
      g.kalkan -= dt;
      if (g.kalkan <= 0) { g.kalkan = 0; if (game.particles) for (let i = 0; i < 10; i++) game.particles.push({ x: g.x, y: g.y, vx: Math.cos(i * 0.628) * 120, vy: Math.sin(i * 0.628) * 120, life: 0.35, color: "#e0f2fe" }); }
      continue;
    }
    let ac = false;
    for (let i = 0; i < es.length; i++) if (!g.ev[i] && oran <= es[i]) { g.ev[i] = true; ac = true; }
    if (ac) bossEvreKalkanAc(g);
    if (!g.ofke && oran < B.ofke.esik) bossEvreOfkeAc(g);
  }
}

// Kalkan kabarcığı ve öfke halkası (boss'un üstünde; kodla çizilen yedek efekt: resim gerekmez)
function bossEvreUstCiz(ctx) {
  const az = typeof bsAzHareket === "function" ? bsAzHareket() : false, t = (typeof performance !== "undefined" ? performance.now() : 0) / 1000;
  for (const g of game.ghosts) {
    if (!g.isBoss || !(g.kalkan > 0 || g.ofke)) continue;
    if (typeof bsGorunur === "function" && !bsGorunur(g.x, g.y, 120)) continue;
    ctx.save();
    ctx.translate(g.x, g.y);
    if (g.kalkan > 0) {
      const kalan = g.kalkanSn ? Math.min(1, g.kalkan / g.kalkanSn) : 1, R = 64 + (az ? 0 : 2 * Math.sin(t * 9));
      ctx.globalAlpha = 0.18 + 0.12 * kalan; ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * kalan); ctx.stroke(); // kalan süre yayı
      ctx.globalAlpha = 0.7; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, R - 4, 0, Math.PI * 2); ctx.stroke();
    }
    if (g.ofke) {
      ctx.globalAlpha = 0.35 + (az ? 0 : 0.2 * Math.sin(t * 8)); ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}
