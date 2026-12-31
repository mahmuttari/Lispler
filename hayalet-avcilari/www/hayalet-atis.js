/* ============================================================
   HAYALET AVCILARI — HAYALET ATIŞ ŞEKİLLERİ (ATS1)
   Atıcı hayaletler artık yalnız düz mermi atmaz; doğumda belirlenimli bir atış türü alır (tohum: hayalet kimliği + bölüm).
     🥜 parabol  ("muz"): oyuncunun durduğu yere yaydan balçık topu; havada yükselir, gölgesi yerde ilerler, duvarların üstünden geçer.
                  Düşeceği yerde kırmızı hedef halkası görünür (son DENGE.atis.parabol.uyari sn), yere değince küçük alan hasarı + sıçrama.
                  Oyuncu mermisi havadaki topu vuramaz (üstten geçer); Kalkan Totemi aurası söndürür.
     🔮 büyü:     mor-yeşil küre, hafif güdümlü (dönüş hızı sınırlı), 2,5 sn ömür, izli; oyuncu mermisiyle söndürülür.
     ⚽ top:      yerde yuvarlanan dikenli top: düz gider, duvardan en çok 2 kez seker, 3. çarpışmada ufalanır; 2 vuruşta kırılır.
     🧨 dinamit:  atıcı OLMAYAN bazı sıradan hayaletler (DENGE.atis.dinamitci) giderken arkalarına dinamit bırakır (hayalet başına en çok 1 aktif);
                  1,8 sn fitil + geri sayım halkası, sonra patlar (BOM1 patlaması, IZ2 yanık izi): oyuncuya yarıçap 70 alan hasarı,
                  hayaletlere zarar vermez. Oyuncu mermisi dinamiti erken patlatır (o zaman hayaletlere de zarar verir).
   Açılma (DENGE.atis.esik): normal oyun ve Dünya Turu'nda bölüm (ülke sırası) L1-2 yalnız düz, L3+ parabol, L5+ büyü, L7+ top, L9+ dinamit;
   Yolculukta (hayalet.bolge) bölge 2+ parabol, 3+ büyü, 4+ top, 5+ dinamit (DENGE.atis.esikBolge). Atıcı türü açılmış olanlardan eşit
   olasılıkla seçilir ("düz" her zaman listededir). Math.random YOK: aynı kimlik + bölüm her zaman aynı türü verir.
   Kalkan Totemi: aura parabol, büyü ve topu mevcut kuralıyla söndürür. Dinamit için seçim: auraya giren dinamit SÖNER (patlamaz,
   hasar vermez); kurucuda/tek kişilikte aura içindeki dinamit silinir, istemcide kendi aurasında patlayan dinamit yerelde sönmüş sayılır.
   ÇEVRİMİÇİ: kural dosyasında YENİ ALAN YOK. Düşman mermisinin mevcut `isBoss` sayısı tür kodudur (eski istemci: sıfır dışı = boss mermisi):
     0 normal, 1 boss, 2.xx parabol (xx = uçuşun yüzdesi 00-99), 3 büyü, 4.h top (h = kalan can/10: 4.1 ya da 4.2),
     5.xx dinamit (xx = fitil yüzdesi 00-89; 5.95 = patlıyor: istemci patlamayı yerelde uygular).
   İstemci parabolün başlangıcını/hedefini x, y, vx, vy ve yüzdeden türetir (hedef = konum + hız × T × (1 − yüzde)); alan hasarını kendi
   oyuncusuna kendisi uygular (kurucu yalnız kendi oyuncusuna). Oyuncu mermisi: büyü mevcut "mermi" olayıyla biter; top ve dinamit için
   aynı olay kurucuda can düşürür / erken patlatır.
   Hareket tamamen kodla: dönme, yükselme, gölge, toz, kıvılcım, halkalar. Resimler ChatGPT'den (atis-balcik, atis-buyu, atis-top,
   atis-dinamit, atis-leke, atis-hedef). Az hareket tercihinde dönme, nabız, toz ve iz azalır/yoktur.
   ============================================================ */

const ATIS_TUR = { parabol: 2, buyu: 3, top: 4, dinamit: 5 };
const ATIS_ADLAR = { 2: "parabol", 3: "buyu", 4: "top", 5: "dinamit" };

// ---- Açılma ve tür seçimi (saf: testte doğrudan çağrılır) ----
function atisAcik(bolum, bolge) {
  const E = bolge ? DENGE.atis.esikBolge : DENGE.atis.esik, v = bolge || bolum;
  return { parabol: v >= E.parabol, buyu: v >= E.buyu, top: v >= E.top, dinamit: v >= E.dinamit };
}
function atisHash(id, bolum, tuz) {
  let h = Math.imul((id | 0) + 0x9e3779b9, 374761393) + Math.imul((bolum | 0) + (tuz | 0) * 977, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
// Atıcı hayaletin atış türü: "duz" | "parabol" | "buyu" | "top"
function atisTuru(id, bolum, bolge) {
  const a = atisAcik(bolum, bolge), liste = ["duz"];
  for (const k of ["parabol", "buyu", "top"]) if (a[k]) liste.push(k);
  return liste[atisHash(id, bolum, 1) % liste.length];
}
// Atıcı olmayan hayalet dinamit bırakır mı (yüzde DENGE.atis.dinamitci)
function atisDinamitci(id, bolum, bolge) {
  return atisAcik(bolum, bolge).dinamit && atisHash(id, bolum, 2) % 100 < Math.round(DENGE.atis.dinamitci * 100);
}
function atisTurunu(g) {
  if (g.atisTur === undefined) g.atisTur = atisTuru(kimlik(g), game.level, g.bolge);
  return g.atisTur;
}

// ---- Yardımcılar ----
let _atis = null;
function atisDurum() {
  if (!_atis || _atis.oyun !== game) _atis = { oyun: game, efekt: [], sonYuvarlan: 0, sonFitil: 0 };
  return _atis;
}
function atisAz() { return typeof aeAzHareket === "function" && aeAzHareket(); }
function atisEkranda(x, y, pay = 40) {
  const c = game.camera;
  return x > c.x - pay && x < c.x + game.W + pay && y > c.y - pay && y < c.y + game.H + pay;
}
function atisSay(tur) { let n = 0; for (const p of game.enemyProjectiles) if (p.tur === tur) n++; return n; }
function atisKalabalik() { return game.enemyProjectiles.length > DENGE.atis.kalabalik; }
function atisSes(ad, x, y) { if (atisEkranda(x, y) && typeof audio === "object" && typeof audio[ad] === "function") audio[ad](); }
// Yerel oyuncu şu an vurulabilir mi (invuln, Kenit gücü, görünmezlik)
function atisVurulabilir(now) {
  const P = game.player;
  if (!P || P.dead || P.invuln > 0) return false;
  const gc = typeof getActivePower === "function" ? getActivePower() : null;
  if (gc && gc.type === "kent") return false;
  return !(((P.invisibleUntil || 0) > now) || P.gizli);
}
function atisParcacik(x, y, n, renk, hiz, omur) {
  if (atisAz()) n = Math.min(n, 2);
  if (atisKalabalik()) n = Math.min(n, 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (x + y) * 0.013, s = hiz * (0.6 + 0.4 * ((i * 7) % 5) / 4);
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: omur, color: renk });
  }
}
function atisEfektEkle(tur, x, y, sure) {
  const S = atisDurum();
  if (S.efekt.length >= DENGE.atis.efektTavan) S.efekt.shift();
  S.efekt.push({ tur, x, y, t: 0, sure });
}
// Alan hasarı: yerel oyuncu merkezi r içindeyse bir hasar. true = hasar verildi
function atisAlanHasari(x, y, r, now) {
  if (!atisVurulabilir(now)) return false;
  if (Math.hypot(game.player.x - x, game.player.y - y) >= r) return false;
  damagePlayer("mermi"); // AZR1: yaydan atış / dinamit alan hasarı = atış
  if (typeof spawnHitParticles === "function") spawnHitParticles(game.player.x, game.player.y);
  return true;
}

// ---- Atış (kurucu / tek kişilik; game.js ateş bloğundan) ----
// true: atıldı. Tür havuzu doluysa false (atış kısa süre ertelenir).
function atisAt(g, hedef, tur, now) {
  const D = DENGE.atis, T = ATIS_TUR[tur];
  if (!T || atisSay(T) >= D.tavan[tur]) return false;
  const dx = hedef.x - g.x, dy = hedef.y - g.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const p = { x: g.x, y: g.y, vx: 0, vy: 0, life: 6, isBoss: false, tur: T };
  if (T === ATIS_TUR.parabol) {
    const c = D.parabol, m = Math.max(c.min, Math.min(c.max, d));
    p.sx = g.x; p.sy = g.y;
    p.tx = Math.max(24, Math.min(game.worldW - 24, g.x + ux * m));
    p.ty = Math.max(24, Math.min(game.worldH - 24, g.y + uy * m));
    p.T = c.ucus; p.t = 0;
    p.vx = (p.tx - p.sx) / p.T; p.vy = (p.ty - p.sy) / p.T;
    p.life = p.T + 2;
    atisSes("firlat", g.x, g.y);
  } else if (T === ATIS_TUR.buyu) {
    const c = D.buyu;
    p.vx = ux * c.hiz; p.vy = uy * c.hiz; p.life = c.omur;
    atisSes("buyu", g.x, g.y);
  } else if (T === ATIS_TUR.top) {
    const c = D.top;
    p.vx = ux * c.hiz; p.vy = uy * c.hiz; p.life = c.omur; p.hp = c.can; p.seke = 0; p.donus = 0;
    atisSes("yuvarlan", g.x, g.y);
  }
  game.enemyProjectiles.push(p);
  return true;
}

// ---- Dinamit bırakan hayalet (game.js hayalet döngüsünden; atıcı olmayan, boss olmayan) ----
function atisHayalet(g, hedef, now) {
  if (g._din === undefined) {
    g._din = atisDinamitci(kimlik(g), game.level, g.bolge);
    g._dinBekle = now + 1200 + (atisHash(kimlik(g), game.level, 3) % 2400);
  }
  if (g._magUyku) return; // GZD1: uyuyan mağara hayaleti dinamit bırakmaz
  if (!g._din || !hedef || !(g.hp > 0) || (g.frozenUntil || 0) > now || g._dinBekle > now) return;
  if (g._dinP && game.enemyProjectiles.indexOf(g._dinP) >= 0) return; // hayalet başına en çok 1 aktif
  const dx = hedef.x - g.x, dy = hedef.y - g.y;
  if (!atisEkranda(g.x, g.y, 80) || Math.hypot(dx, dy) > 700) { g._dinBekle = now + 500; return; }
  if (atisSay(ATIS_TUR.dinamit) >= DENGE.atis.tavan.dinamit) { g._dinBekle = now + 800; return; }
  const p = { x: g.x, y: g.y, vx: 0, vy: 0, life: 99, isBoss: false, tur: ATIS_TUR.dinamit, t: 0, pat: 0, sahip: g };
  game.enemyProjectiles.push(p);
  g._dinP = p;
  g._dinBekle = now + DENGE.atis.dinamit.bekle * 1000 + DENGE.atis.dinamit.fitil * 1000;
  atisSes("fitil", g.x, g.y);
}

// ---- Dinamit patlaması (kurucu/tek kişilik gerçek; istemci yalnız yerel görünüm + kendi hasarı) ----
function atisDinamitPatlat(p, erken, now) {
  const c = DENGE.atis.dinamit;
  p.pat = c.tut; // paketlerde "patlıyor" durumu kısa süre kalır: istemciler patlamayı görür
  if (p.sahip) p.sahip._dinBekle = now + c.bekle * 1000;
  atisDinamitYerel(p, now);
  if (erken && online.mode !== "client") { // yalnız erken patlamada hayaletler de zarar görür
    for (const g of game.ghosts) {
      if (!(g.hp > 0) || g.cikis > 0) continue;
      if (Math.hypot(g.x - p.x, g.y - p.y) < c.yaricap + g.r * 0.5) g.hp -= bossHasarSinirla(g, g.isBoss ? Math.min(c.hayaletHasar, g.maxHp * 0.05) : c.hayaletHasar);
    }
    if (typeof hayaletItmeUygula === "function") hayaletItmeUygula(p.x, p.y, c.yaricap, "bomba");
  }
}
// Yerel patlama: kalkan aurasındaysa söner (puf), değilse efekt + ses + oyuncuya alan hasarı
function atisDinamitYerel(p, now) {
  const c = DENGE.atis.dinamit;
  if (p._patYerel) return;
  p._patYerel = true;
  if (typeof totemKalkanIcinde === "function" && totemKalkanIcinde(p.x, p.y)) { atisSondu(p); return; }
  game.effects.push({ type: "boom", x: p.x, y: p.y, r: 0, rMax: c.yaricap, life: 0.55, maxLife: 0.55 }); // kare yokken ateş yedeği
  if (typeof aePatlamaEkle === "function") aePatlamaEkle(p.x, p.y, c.yaricap, "bomba", true); // BOM1 patlaması + IZ2 yanık izi
  atisParcacik(p.x, p.y, 10, "#fb923c", 200, 0.5);
  if (typeof audio === "object" && typeof audio.bomba === "function" && atisEkranda(p.x, p.y)) audio.bomba(1, [0.72, 1.05]); // SFX3: dinamit büyük patlama: kalına yatkın
  atisAlanHasari(p.x, p.y, c.yaricap, now);
}
function atisSondu(p) { // fitil söndü: gri puf, patlama ve hasar yok
  atisParcacik(p.x, p.y, 6, "#cbd5e1", 60, 0.5);
  atisEfektEkle("puf", p.x, p.y, 0.4);
}

// ---- Kurucu / tek kişilik: mermi adımı. "sil" → game.js mermiyi listeden çıkarır ----
function atisEnYakinHedef(p) {
  let en = Infinity, hx = null, hy = null;
  const P = game.player;
  if (P && !P.dead && !(P.gizli || (P.invisibleUntil || 0) > performance.now())) { hx = P.x; hy = P.y; en = Math.hypot(P.x - p.x, P.y - p.y); }
  if (online.mode === "host") {
    for (const rp of Object.values(online.remotePlayers)) {
      if (!rp || rp.dead || rp.invisible || rp.gizli || !Number.isFinite(rp.x)) continue;
      const d = Math.hypot(rp.x - p.x, rp.y - p.y);
      if (d < en) { en = d; hx = rp.x; hy = rp.y; }
    }
  }
  return hx === null ? null : { x: hx, y: hy };
}
function atisMermiAdim(p, dt, now) {
  const D = DENGE.atis, T = p.tur;
  const P = game.player;
  if (T === ATIS_TUR.parabol) {
    p.t += dt;
    const u = Math.min(1, p.t / p.T);
    p.x = p.sx + (p.tx - p.sx) * u; p.y = p.sy + (p.ty - p.sy) * u; // yerdeki izdüşüm; duvara çarpmaz
    if (u < 1) return true;
    atisParabolIndi(p, now);
    return "sil";
  }
  if (T === ATIS_TUR.buyu) {
    const c = D.buyu;
    p.life -= dt;
    const h = atisEnYakinHedef(p);
    if (h) {
      const hedefA = Math.atan2(h.y - p.y, h.x - p.x), mevcutA = Math.atan2(p.vy, p.vx);
      let fark = hedefA - mevcutA;
      while (fark > Math.PI) fark -= Math.PI * 2;
      while (fark < -Math.PI) fark += Math.PI * 2;
      const a = mevcutA + Math.max(-c.donus * dt, Math.min(c.donus * dt, fark));
      p.vx = Math.cos(a) * c.hiz; p.vy = Math.sin(a) * c.hiz;
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life <= 0 || collidesWalls(p.x, p.y, 4)) { atisParcacik(p.x, p.y, 5, "#c4b5fd", 90, 0.3); return "sil"; }
    if (atisVurulabilir(now) && Math.hypot(p.x - P.x, p.y - P.y) < P.r + c.yaricap) {
      damagePlayer("mermi"); if (typeof spawnHitParticles === "function") spawnHitParticles(p.x, p.y); return "sil"; // AZR1: büyü = atış
    }
    return true;
  }
  if (T === ATIS_TUR.top) {
    const c = D.top;
    p.life -= dt;
    p.donus += dt * c.hiz / c.yaricap; // yuvarlanma açısı (görsel)
    const adim = Math.max(1, Math.ceil(c.hiz * dt / 6));
    for (let i = 0; i < adim; i++) {
      const nx = p.x + p.vx * dt / adim, ny = p.y + p.vy * dt / adim;
      let vurdu = false;
      if (nx < 8 || nx > game.worldW - 8 || collidesWalls(nx, p.y, c.yaricap * 0.6)) { p.vx = -p.vx; vurdu = true; } else p.x = nx;
      if (ny < 8 || ny > game.worldH - 8 || collidesWalls(p.x, ny, c.yaricap * 0.6)) { p.vy = -p.vy; vurdu = true; } else p.y = ny;
      if (vurdu) {
        p.seke++;
        if (p.seke > c.seke) { atisTopUfala(p); return "sil"; }
        atisSes("yuvarlan", p.x, p.y);
        atisParcacik(p.x, p.y, 3, "#a8a29e", 60, 0.3);
        break;
      }
    }
    if (p.life <= 0) { atisTopUfala(p); return "sil"; }
    if (atisVurulabilir(now) && Math.hypot(p.x - P.x, p.y - P.y) < P.r + c.yaricap * 0.8) {
      damagePlayer("mermi"); atisTopUfala(p); return "sil"; // AZR1: yuvarlanan top = atış
    }
    return true;
  }
  if (T === ATIS_TUR.dinamit) {
    if (p.pat > 0) { p.pat -= dt; return p.pat > 0 ? true : "sil"; }
    p.t += dt;
    if (typeof totemKalkanIcinde === "function" && totemKalkanIcinde(p.x, p.y)) { p._patYerel = true; atisSondu(p); return "sil"; } // kalkan aurası: fitil söner
    if (p.t >= D.dinamit.fitil) atisDinamitPatlat(p, false, now);
    return true;
  }
  return "sil";
}
function atisParabolIndi(p, now) {
  const c = DENGE.atis.parabol;
  atisEfektEkle("leke", p.tx !== undefined ? p.tx : p.x, p.ty !== undefined ? p.ty : p.y, 0.7);
  atisParcacik(p.tx !== undefined ? p.tx : p.x, p.ty !== undefined ? p.ty : p.y, 8, "#a3e635", 150, 0.45);
  atisAlanHasari(p.tx !== undefined ? p.tx : p.x, p.ty !== undefined ? p.ty : p.y, c.yaricap, now);
}
function atisTopUfala(p) {
  atisParcacik(p.x, p.y, 8, "#a8a29e", 130, 0.45);
  atisEfektEkle("puf", p.x, p.y, 0.4);
}

// ---- Oyuncu mermisi düşman mermisine değdi (game.js): "tuket" = oyuncu mermisi harcandı, düşman mermisi kalır ----
function atisVurusYaricapi(ep) {
  const T = ep.tur;
  if (T === ATIS_TUR.parabol) return 0; // havada, oyuncu mermisi üstten geçer
  if (T === ATIS_TUR.buyu) return 12;
  if (T === ATIS_TUR.top) return DENGE.atis.top.yaricap + 4;
  return 16;
}
function atisOyuncuMermisi(ep, pm) {
  if (ep.sunucu) return atisSunucuVurus(ep); // SRV12
  const T = ep.tur;
  if (T === ATIS_TUR.top) {
    ep.hp = (ep.hp || 1) - 1;
    if (typeof spawnHitParticles === "function") spawnHitParticles(ep.x, ep.y);
    if (online.mode === "client") {
      if (ep.hp > 0) { if (typeof ep._idx === "number") online.pendingEvents.push({ type: "mermi", gi: ep._idx, by: online.uid }); return "tuket"; }
      atisTopUfala(ep); return false; // ikinci vuruş: genel yol (mermiBitti + sil)
    }
    if (ep.hp > 0) return "tuket";
    atisTopUfala(ep); return false;
  }
  if (T === ATIS_TUR.dinamit) {
    if (ep.pat > 0 || ep._vurdum) return "tuket";
    if (online.mode === "client") {
      ep._vurdum = true;
      if (typeof ep._idx === "number") online.pendingEvents.push({ type: "mermi", gi: ep._idx, by: online.uid });
    } else atisDinamitPatlat(ep, true, performance.now());
    return "tuket";
  }
  if (T === ATIS_TUR.buyu) atisParcacik(ep.x, ep.y, 6, "#c4b5fd", 100, 0.3);
  return false;
}
// Kurucuya gelen "mermi" olayı (istemci vurdu/çarptı/aura): true = mermi kalır
function atisMermiOlayi(p) {
  if (p.tur === ATIS_TUR.top) { p.hp = (p.hp || 1) - 1; if (p.hp > 0) return true; atisTopUfala(p); return false; }
  if (p.tur === ATIS_TUR.dinamit) { if (!(p.pat > 0)) atisDinamitPatlat(p, true, performance.now()); return true; }
  return false;
}
// SRV12: sunucu düzenindeki düşman mermileri (yerel hasar yok; sunucu karar verir)
function atisSunucuVurus(ep) { // SRV12
  if (ep.tur === ATIS_TUR.top) { // SRV12
    ep.hp = (ep.hp || 1) - 1; // SRV12
    if (typeof spawnHitParticles === "function") spawnHitParticles(ep.x, ep.y); // SRV12
    if (ep.hp > 0) { if (window.AgSunucu && AgSunucu.dmermiCan) AgSunucu.dmermiCan(ep); return "tuket"; } // SRV12
    atisTopUfala(ep); return false; // SRV12
  } // SRV12
  if (ep.tur === ATIS_TUR.dinamit) { // SRV12
    if (ep._vurdum) return "tuket"; // SRV12
    ep._vurdum = true; // SRV12
    if (window.AgSunucu && AgSunucu.dmermiCan) AgSunucu.dmermiCan(ep); // SRV12
    return "tuket"; // SRV12
  } // SRV12
  if (ep.tur === ATIS_TUR.buyu) { atisParcacik(ep.x, ep.y, 6, "#c4b5fd", 100, 0.3); return false; } // SRV12
  return false; // SRV12
} // SRV12
function atisDinamitGorsel(p) { // SRV12
  const c = DENGE.atis.dinamit; // SRV12
  if (p._patYerel) return; // SRV12
  p._patYerel = true; // SRV12
  game.effects.push({ type: "boom", x: p.x, y: p.y, r: 0, rMax: c.yaricap, life: 0.55, maxLife: 0.55 }); // SRV12
  if (typeof aePatlamaEkle === "function") aePatlamaEkle(p.x, p.y, c.yaricap, "bomba", true); // SRV12
  atisParcacik(p.x, p.y, 10, "#fb923c", 200, 0.5); // SRV12
  if (typeof audio === "object" && typeof audio.bomba === "function" && atisEkranda(p.x, p.y)) audio.bomba(1, [0.72, 1.05]); // SRV12
} // SRV12
function atisParabolGorsel(p) { // SRV12
  if (p._indi) return; // SRV12
  p._indi = true; // SRV12
  const x = p._tx !== undefined ? p._tx : p.x; // SRV12
  const y = p._ty !== undefined ? p._ty : p.y; // SRV12
  atisEfektEkle("leke", x, y, 0.7); // SRV12
  atisParcacik(x, y, 8, "#a3e635", 150, 0.45); // SRV12
} // SRV12

// ---- İstemci ----
function atisPaketDegeri(p) {
  if (!p.tur) return 0;
  if (p.tur === ATIS_TUR.parabol) return 2 + Math.min(0.99, Math.round(Math.min(1, p.t / p.T) * 100) / 100);
  if (p.tur === ATIS_TUR.top) return 4 + Math.max(1, Math.min(2, p.hp || 1)) / 10;
  if (p.tur === ATIS_TUR.dinamit) {
    if (p.pat > 0) return 5.95;
    return 5 + Math.min(0.89, Math.round(p.t / DENGE.atis.dinamit.fitil * 90) / 100);
  }
  return p.tur;
}
// Paketten gelen isBoss sayısını çözer (game.js istemci anlık görüntü); ilk görüşte hedefi türetir
function atisIstemciPaket(p, s) {
  const v = Number(s.isBoss) || 0;
  if (v < 2) { p.isBoss = !!v; p.tur = 0; return; }
  p.isBoss = false;
  const tur = Math.floor(v + 1e-9), fr = Math.round((v - tur) * 100) / 100;
  p.tur = tur;
  if (tur === ATIS_TUR.parabol) {
    p.T = DENGE.atis.parabol.ucus;
    if (p._tx === undefined) { p._tx = s.x + s.vx * p.T * (1 - fr); p._ty = s.y + s.vy * p.T * (1 - fr); p._pf = fr; }
    else if (Math.abs(fr - p._pf) > 0.12) p._pf = fr; // yerel ilerleme sapmışsa paketten düzelt
  } else if (tur === ATIS_TUR.top) p.hp = Math.max(1, Math.round(fr * 10));
  else if (tur === ATIS_TUR.dinamit) { p._fr = fr; if (fr >= 0.95) p.pat = 0.1; }
}
// Kurucu olunca istemcide kurulmuş mermilere kurucu alanlarını verir (game.js hostOl)
function atisHostOl() {
  const c = DENGE.atis;
  for (const p of game.enemyProjectiles) {
    if (!p.tur || p.sunucu) continue; // SRV12
    if (p.tur === ATIS_TUR.parabol) {
      p.T = c.parabol.ucus; p.tx = p._tx !== undefined ? p._tx : p.x; p.ty = p._ty !== undefined ? p._ty : p.y;
      p.t = Math.min(1, p._pf || 0) * p.T; p.sx = p.x - p.vx * p.t; p.sy = p.y - p.vy * p.t; p.life = p.T + 2;
    } else if (p.tur === ATIS_TUR.buyu) p.life = c.buyu.omur;
    else if (p.tur === ATIS_TUR.top) { p.life = c.top.omur; p.seke = 0; p.donus = 0; }
    else if (p.tur === ATIS_TUR.dinamit) { p.t = (p._fr || 0) / 0.9 * c.dinamit.fitil; p.pat = p.pat > 0 ? p.pat : 0; p.life = 99; }
  }
}
// İstemci: dokunma hasarı alanları
function atisTemasEder(p) { return p.tur !== ATIS_TUR.parabol && p.tur !== ATIS_TUR.dinamit; }
function atisTemasYaricapi(p) { return p.tur === ATIS_TUR.top ? DENGE.atis.top.yaricap * 0.8 : p.tur === ATIS_TUR.buyu ? DENGE.atis.buyu.yaricap : 7; }
function atisIstemciTemas(p) { // top çarpınca kurucuda da kırılsın (olay bir kez daha: can 2 → 0)
  if (p.tur === ATIS_TUR.top && typeof p._idx === "number") online.pendingEvents.push({ type: "mermi", gi: p._idx, by: online.uid });
}
// İstemci: paketten düşen mermi (havada vurulup sönmüş olabilir). yeniIds: bu paketteki kimlikler
function atisIstemciKalkti(p, now) {
  if (online.vuranlar.has(p._idx)) return;
  if (p.tur === ATIS_TUR.parabol && !p._indi && (p._pf || 0) >= 0.8) { p._indi = true; atisIstemciParabolIndi(p, now); }
  else if (p.tur === ATIS_TUR.dinamit && !p._patYerel && !(p._fr >= 0.95)) atisSondu(p);
  else if (p.tur === ATIS_TUR.top) atisTopUfala(p);
}
function atisIstemciParabolIndi(p, now) {
  atisEfektEkle("leke", p._tx, p._ty, 0.7);
  atisParcacik(p._tx, p._ty, 8, "#a3e635", 150, 0.45);
  atisAlanHasari(p._tx, p._ty, DENGE.atis.parabol.yaricap, now);
}

// ---- Her kare (game.js update) ----
function atisGuncelle(dt, now) {
  if (!game || !game.player) return;
  const S = atisDurum();
  for (let i = S.efekt.length - 1; i >= 0; i--) { const e = S.efekt[i]; e.t += dt; if (e.t >= e.sure) S.efekt.splice(i, 1); }
  const L = game.enemyProjectiles;
  if (!L || !L.length) return;
  const az = atisAz(), kal = atisKalabalik();
  const istemci = online.mode === "client";
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i];
    if (!p.tur) continue;
    if (istemci && !p.sunucu) { // kurucu adımı yok: yerel ilerleme ve olaylar // SRV12
      if (p.tur === ATIS_TUR.parabol && !p._indi) {
        p._pf = Math.min(1, (p._pf || 0) + dt / p.T);
        if (p._pf >= 1) { p._indi = true; atisIstemciParabolIndi(p, now); }
      } else if (p.tur === ATIS_TUR.dinamit && p.pat > 0 && !p._patYerel) {
        atisDinamitYerel(p, now);
      }
    }
    // görsel: top tozu, dinamit kıvılcımı (yalnız ekranda; kalabalıkta ve az harekette yok)
    if (az || kal || !atisEkranda(p.x, p.y)) continue;
    if (p.tur === ATIS_TUR.top) {
      p._toz = (p._toz || 0) - dt;
      if (p._toz <= 0) { p._toz = 0.09; game.particles.push({ x: p.x - p.vx * 0.02, y: p.y + 8, vx: -p.vx * 0.1, vy: -14, life: 0.35, color: "#d6d3d1" }); }
      if (now - S.sonYuvarlan > 520) { S.sonYuvarlan = now; atisSes("yuvarlan", p.x, p.y); }
    } else if (p.tur === ATIS_TUR.dinamit && !(p.pat > 0)) {
      p._kv = (p._kv || 0) - dt;
      if (p._kv <= 0) { p._kv = 0.07; game.particles.push({ x: p.x + 12, y: p.y - 14, vx: (i % 3 - 1) * 40, vy: -50, life: 0.3, color: "#fde047" }); }
    }
  }
}

// ---- Çizim ----
function atisYedekTop(ctx, r, renk) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2);
  g.addColorStop(0, renk); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = renk; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
}
function atisYukseklik(p) {
  const u = p.T ? Math.min(1, (p.t !== undefined ? p.t : (p._pf || 0) * p.T) / p.T) : 0;
  return DENGE.atis.parabol.tepe * 4 * u * (1 - u);
}
function atisParabolU(p) { return Math.min(1, p.t !== undefined && online.mode !== "client" ? p.t / p.T : (p._pf || 0)); }
// ATK1 (YEREL-TAM D4: "atış toplarının kuyruğu gidiş yönünün tersine döner ve ışıltı bırakır"): büyü topu, yuvarlanan top ve
// parabol (balçık) atışının kuyruğu. Son konumlar tutulur, kuyruk her zaman gidişin tersine uzanır (yön değişince, sekince ya da
// parabolde yükselip alçalınca kendiliğinden döner); başa doğru kalınlaşıp parlar, kuyruk boyunca ışıltılar (dört köşeli yıldız)
// yanıp söner. Az harekette ve kalabalıkta kısa kuyruk, ışıltı yok. Math.random YOK: ışıltının yeri ve evresi nokta sırasından.
// ctx çağrıda dönüştürülmemiş (dünya koordinatı) olmalı; x, y topun ekranda çizildiği nokta (parabolde havadaki yeri).
const ATIS_KUYRUK = {
  buyu: { renk: ["#c084fc", "#a3e635"], isilti: "#f5d0fe", n: 9, adim: 5, r0: 3, r1: 6 },
  top: { renk: ["#d6d3d1", "#fde68a"], isilti: "#fffbeb", n: 8, adim: 6, r0: 2, r1: 7 },
  parabol: { renk: ["#bef264", "#4ade80"], isilti: "#ecfccb", n: 10, adim: 6, r0: 2, r1: 6 },
};
function atisKuyruk(ctx, p, x, y, A) {
  const az = atisAz(), kisa = az || atisKalabalik(), enCok = kisa ? 3 : A.n;
  const iz = p._izK || (p._izK = []), son = iz[iz.length - 1];
  if (!son || Math.hypot(x - son.x, y - son.y) >= A.adim) iz.push({ x, y, s: son ? son.s + 1 : 0 });
  while (iz.length > enCok) iz.shift();
  if (iz.length < 2) return 0;
  const zaman = performance.now() / 1000;
  let isilti = 0;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < iz.length - 1; i++) { // son nokta topun altında kalır, çizilmez
    const k = (i + 1) / iz.length;
    ctx.globalAlpha = 0.1 + k * 0.35;
    ctx.fillStyle = A.renk[iz[i].s % 2];
    ctx.beginPath(); ctx.arc(iz[i].x, iz[i].y, A.r0 + k * A.r1, 0, Math.PI * 2); ctx.fill();
  }
  if (!kisa) {
    ctx.fillStyle = A.isilti;
    for (let i = 0; i < iz.length - 1; i++) {
      const q = iz[i];
      if (q.s % 3 !== 0) continue; // her üç noktada bir ışıltı; nokta kuyrukta kalır, top ilerledikçe geride söner
      const yas = (iz.length - 1 - i) / enCok, par = 0.5 + 0.5 * Math.sin(zaman * 14 + q.s * 1.7);
      const b = (2.5 + 2.5 * par) * (1 - yas * 0.6);
      ctx.globalAlpha = (0.35 + 0.6 * par) * (1 - yas * 0.7);
      const ox = ((q.s * 7) % 9) - 4, oy = ((q.s * 5) % 9) - 4; // kuyruk çizgisinden hafif sapma (sabit, sıradan)
      ctx.beginPath();
      ctx.moveTo(q.x + ox, q.y + oy - b * 1.6); ctx.lineTo(q.x + ox + b * 0.35, q.y + oy - b * 0.35);
      ctx.lineTo(q.x + ox + b * 1.6, q.y + oy); ctx.lineTo(q.x + ox + b * 0.35, q.y + oy + b * 0.35);
      ctx.lineTo(q.x + ox, q.y + oy + b * 1.6); ctx.lineTo(q.x + ox - b * 0.35, q.y + oy + b * 0.35);
      ctx.lineTo(q.x + ox - b * 1.6, q.y + oy); ctx.lineTo(q.x + ox - b * 0.35, q.y + oy - b * 0.35);
      ctx.closePath(); ctx.fill();
      isilti++;
    }
  }
  ctx.restore();
  return isilti;
}
// Büyü, top, dinamit: düşman mermisi katmanında (drawEnemyProjectile)
function atisCiz(ctx, p) {
  const T = p.tur, az = atisAz(), zaman = performance.now() / 1000;
  if (T === ATIS_TUR.parabol || (T === ATIS_TUR.dinamit && p.pat > 0)) return;
  if (T === ATIS_TUR.buyu) atisKuyruk(ctx, p, p.x, p.y, ATIS_KUYRUK.buyu); // kuyruk dünya koordinatında, topun altında
  else if (T === ATIS_TUR.top) atisKuyruk(ctx, p, p.x, p.y, ATIS_KUYRUK.top);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (T === ATIS_TUR.buyu) {
    const nab = az ? 1 : 1 + Math.sin(zaman * 10 + (p.id || 0)) * 0.08;
    ctx.rotate(az ? 0 : zaman * 3);
    ctx.scale(nab, nab);
    if (!gorselKutuya(ctx, "atis-buyu", -15, -15, 30, 30)) atisYedekTop(ctx, 8, "#a855f7");
  } else if (T === ATIS_TUR.top) {
    const r = DENGE.atis.top.yaricap;
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(0, r * 0.7, r * 0.9, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(az ? 0 : (p.donus || zaman * 6));
    if (p.hp === 1 && !az) ctx.globalAlpha = 0.85 + Math.sin(zaman * 30) * 0.15; // son can: titrer
    if (!gorselKutuya(ctx, "atis-top", -r * 1.4, -r * 1.4, r * 2.8, r * 2.8)) atisYedekTop(ctx, r * 0.8, "#78716c");
  } else if (T === ATIS_TUR.dinamit) {
    const fr = p._fr !== undefined ? p._fr / 0.9 : Math.min(1, p.t / DENGE.atis.dinamit.fitil);
    const yan = fr > 0.72 && !az && Math.floor(zaman * 12) % 2 === 0; // son 0,5 sn: yanıp söner
    ctx.rotate(-0.15);
    if (!gorselKutuya(ctx, "atis-dinamit", -16, -16, 32, 32)) atisYedekTop(ctx, 9, "#dc2626");
    if (yan) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5; gorselKutuya(ctx, "atis-dinamit", -16, -16, 32, 32); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
    // fitil ucundaki kıvılcım (resmin sağ üstü)
    const sx = 16 * 0.88, sy = -16 * 0.9, k = az ? 1 : 0.7 + Math.sin(zaman * 40 + (p.id || 0)) * 0.3;
    ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(sx, sy, 3.4 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fb923c"; ctx.beginPath(); ctx.arc(sx, sy, 5.5 * k, 0, Math.PI * 2); ctx.globalAlpha = 0.5; ctx.fill();
  }
  ctx.restore();
}
// Zemin katmanı (hayaletlerin altında): hedef halkası, gölge, patlama bölgesi ve geri sayım halkası, lekeler
function atisZeminCiz(ctx) {
  const L = game.enemyProjectiles, az = atisAz(), zaman = performance.now() / 1000, D = DENGE.atis;
  if (L) for (const p of L) {
    if (!p.tur) continue;
    if (p.tur === ATIS_TUR.parabol) {
      const tx = p.tx !== undefined ? p.tx : p._tx, ty = p.ty !== undefined ? p.ty : p._ty;
      if (tx === undefined || p._indi) continue;
      const u = atisParabolU(p), kalanSn = (1 - u) * p.T, c = D.parabol;
      const z = atisYukseklik(p);
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.25)"; // gölge yerde ilerler, yükseldikçe küçülür
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 11 * (1 - z / (c.tepe * 3)), 4.5, 0, 0, Math.PI * 2); ctx.fill();
      if (kalanSn <= c.uyari) { // hedef halkası: son uyari sn'de görünür, yaklaştıkça netleşir ve daralır
        const k = 1 - kalanSn / c.uyari, R = c.yaricap, nab = az ? 0 : Math.sin(zaman * 14) * 0.05;
        ctx.globalAlpha = 0.45 + 0.5 * k;
        ctx.translate(tx, ty);
        if (!az) ctx.rotate(zaman * 0.8);
        const s = (1 + (1 - k) * 0.35 + nab) * 2 * R;
        if (!gorselKutuya(ctx, "atis-hedef", -s / 2, -s / 2, s, s)) {
          ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R * (1 + (1 - k) * 0.35), 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
    } else if (p.tur === ATIS_TUR.dinamit && !(p.pat > 0)) {
      const fr = p._fr !== undefined ? Math.min(1, p._fr / 0.9) : Math.min(1, p.t / D.dinamit.fitil), R = D.dinamit.yaricap;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = 0.14 + fr * 0.2; ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); // patlama bölgesi
      ctx.globalAlpha = 0.9; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.strokeStyle = fr > 0.72 ? "#ef4444" : "#fde047";
      ctx.beginPath(); ctx.arc(0, 0, R * 0.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr); ctx.stroke(); // geri sayım halkası
      ctx.restore();
    }
  }
  const S = _atis && _atis.oyun === game ? _atis : null;
  if (S) for (const e of S.efekt) {
    if (e.tur !== "leke") continue;
    const k = e.t / e.sure, boy = 70 + k * 18;
    ctx.save(); ctx.globalAlpha = 1 - k * k;
    if (!gorselKutuya(ctx, "atis-leke", e.x - boy / 2, e.y - boy / 2, boy, boy)) { ctx.fillStyle = "#84cc16"; ctx.beginPath(); ctx.arc(e.x, e.y, boy * 0.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
// Üst katman: havadaki parabol topu
function atisUstCiz(ctx) {
  const L = game.enemyProjectiles, az = atisAz(), zaman = performance.now() / 1000;
  if (!L) return;
  for (const p of L) {
    if (p.tur !== ATIS_TUR.parabol || p._indi) continue;
    const z = atisYukseklik(p);
    ctx.save();
    atisKuyruk(ctx, p, p.x, p.y - z - 8, ATIS_KUYRUK.parabol);
    ctx.translate(p.x, p.y - z - 8);
    if (!az) ctx.rotate(zaman * 9 + (p.id || 0));
    const bo = 28 + z * 0.08; // yükseldikçe biraz büyür
    if (!gorselKutuya(ctx, "atis-balcik", -bo / 2, -bo / 2, bo, bo)) atisYedekTop(ctx, 9, "#84cc16");
    ctx.restore();
  }
  const S = _atis && _atis.oyun === game ? _atis : null;
  if (S) for (const e of S.efekt) {
    if (e.tur !== "puf") continue;
    const k = e.t / e.sure;
    ctx.save(); ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = "#cbd5e1";
    ctx.beginPath(); ctx.arc(e.x, e.y - k * 14, 8 + k * 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
