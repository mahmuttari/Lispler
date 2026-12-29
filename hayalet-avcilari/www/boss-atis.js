/* ============================================================
   HAYALET AVCILARI — BOSS ATIŞ GÖRÜNÜŞLERİ (BMR2)
   Yalnız çizim: boss vuruşlarının süresi, yolu, hızı, hasarı ve isabet alanı boss-saldiri.js'tedir ve burada değişmez.
   Her ülkenin boss'u kendi bumerangını atar (sekiz çeşit; dönüşü ve iz rengi de ayrı). Resimler ChatGPT
   (gorsel/CHATGPT-ISTEMI-BOSS-ATIS.md); kod onları döndürür, büyütür, iz bıraktırır. Resim inmemişse eski çizim sürer.
   ============================================================ */
// renk: gidiş izi, renk2: dönüş izi, hiz: dönüş hızı (rad/sn), oyun: dönerkenki kendine özgü hareket
const BSA_TEMA = {
  buz: { renk: "#7dd3fc", renk2: "#e0f2fe", hiz: 15, oyun: "duz" },
  kemik: { renk: "#f87171", renk2: "#fef3c7", hiz: 13, oyun: "takla" },
  lav: { renk: "#fb923c", renk2: "#fde047", hiz: 18, oyun: "alev" },
  yaprak: { renk: "#86efac", renk2: "#f9a8d4", hiz: 11, oyun: "salla" },
  altin: { renk: "#fbbf24", renk2: "#5eead4", hiz: 14, oyun: "kanat" },
  simsek: { renk: "#fde047", renk2: "#93c5fd", hiz: 26, oyun: "adim" },
  deniz: { renk: "#5eead4", renk2: "#fda4af", hiz: 12, oyun: "dalga" },
  ay: { renk: "#a5b4fc", renk2: "#fef9c3", hiz: -16, oyun: "duz" },
};
const BSA_SIRA = Object.keys(BSA_TEMA);
// Bumerang atan 20 ülke: art arda gelen iki boss aynı bumerangı atmaz. Listede olmayan ülke ve Dünya Turu dışı: bölüm sırasıyla.
const BSA_ULKE = { UA: "buz", PL: "simsek", ES: "lav", GH: "yaprak", NG: "kemik", TZ: "yaprak", KE: "kemik", ET: "lav", SD: "kemik", EG: "altin",
  SA: "ay", IR: "simsek", AF: "buz", PK: "ay", IN: "yaprak", TH: "deniz", CN: "lav", US: "simsek", CO: "deniz", PE: "altin" };
function bsaTemaAdi() { return BSA_ULKE[bsUlke()] || BSA_SIRA[((game.level || 1) - 1) % BSA_SIRA.length]; }
function bsaResim(ad) { // ilk istekte indirir; inene dek null (çağıran eski çizime düşer)
  const k = "bsa-" + ad, im = typeof gorsel === "function" ? gorsel(k) : null;
  if (!im && typeof _gorselBaslat === "function") _gorselBaslat(k, "");
  return im || null;
}
const BSA_PARCA = ["uyari", "kanca", "halka-zincir", "yarik", "sok", "bicak", "girdap", "ruzgar"];
function bsaHazirla() { bsaResim(bsaTemaAdi()); for (const p of BSA_PARCA) bsaResim(p); } // boss doğunca: ilk vuruştan önce iner
function bsaCiz(ctx, ad, x, y, boy, ac, alfa, ex, ey) {
  const im = bsaResim(ad);
  if (!im) return false;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alfa));
  ctx.translate(x, y); ctx.rotate(ac);
  if (ex !== undefined) ctx.scale(ex, ey);
  ctx.drawImage(im, -boy / 2, -boy / 2, boy, boy);
  ctx.restore();
  return true;
}
// Boss'un üstünde yanıp sönen uyarı parıltısı: uyarının son üçte birinde büyür, "şimdi geliyor" der
function bsaUyari(ctx, s, x, y, az) {
  const q = s.t / s.d;
  if (q < 0.62 || q >= 1) return;
  const k = (q - 0.62) / 0.38;
  bsaCiz(ctx, "uyari", x, y, 26 + 26 * k, az ? 0 : s.t * 5, 0.55 + 0.45 * (az ? 1 : Math.abs(Math.sin(k * Math.PI * 2.5))));
}

// ---- Bumerang ----
const _bsaP = { x: 0, y: 0 };
function bsaBumDon(ctx, T, ad, x, y, boy, e, alfa, az) { // e: dönmenin başından geçen süre
  let ac = az ? 0 : e * T.hiz, ex = 1, ey = 1;
  if (!az) switch (T.oyun) {
    case "takla": ey = 0.72 + 0.28 * Math.cos(e * 9); break;
    case "alev": ex = ey = 1 + 0.07 * Math.sin(e * 31); break;
    case "salla": ac += 0.5 * Math.sin(e * 8); break;
    case "kanat": ex = 0.86 + 0.16 * Math.cos(e * 14); break;
    case "adim": ac = Math.round(ac / (Math.PI / 5)) * (Math.PI / 5); break;
    case "dalga": ex = 1 + 0.09 * Math.sin(e * 10); ey = 1 - 0.09 * Math.sin(e * 10); break;
  }
  return bsaCiz(ctx, ad, x, y, boy, ac, alfa, ex, ey);
}
// Zemindeki yol: noktalar atılacak eğriyi, üstünde akan küçük bumeranglar yönünü gösterir. false: resim yok
function bsaBumYol(ctx, s, az) {
  const ad = bsaTemaAdi(), T = BSA_TEMA[ad];
  if (!bsaResim(ad)) return false;
  const q0 = Math.max(0, s.t / s.d), t0 = s.t, top = BS_AC[BS_BUM];
  ctx.save();
  for (let q = 1; q <= 22; q++) {
    s.t = s.d + top * (q / 23); bsBumKonum(s, _bsaP);
    ctx.fillStyle = q <= 11 ? T.renk : T.renk2; // gidiş ve dönüş yarısı ayrı renkte
    ctx.globalAlpha = 0.35 + 0.35 * q0;
    ctx.beginPath(); ctx.arc(_bsaP.x, _bsaP.y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  if (!az) for (let j = 0; j < 3; j++) {
    const u = (t0 * 0.9 + j / 3) % 1;
    s.t = s.d + top * u; bsBumKonum(s, _bsaP);
    bsaCiz(ctx, ad, _bsaP.x, _bsaP.y, 28, t0 * 9 + j, 0.85 * Math.sin(Math.PI * u) * (0.4 + 0.6 * q0));
  }
  s.t = t0;
  ctx.strokeStyle = T.renk; ctx.lineWidth = 3; ctx.globalAlpha = 0.4 + 0.4 * q0;
  ctx.beginPath(); ctx.arc(s.x, s.y, 52 - 22 * q0, 0, Math.PI * 2); ctx.stroke(); // toplanan halka: kapanınca atar
  ctx.restore();
  return true;
}
function bsaBumCiz(ctx, s, az) {
  const ad = bsaTemaAdi(), T = BSA_TEMA[ad];
  if (!bsaResim(ad)) return false;
  const e = s.t - s.d, top = BS_AC[BS_BUM];
  if (e < 0) { // hazırlık: atışın tersine gerilir, büyür, dönüşü hızlanır
    const q = Math.max(0, s.t / s.d), ger = az ? 0 : 38 * Math.sin(Math.min(1, q * 1.08) * Math.PI * 0.86);
    const x = s.x - Math.cos(s.a) * ger, y = s.y - 6 - Math.sin(s.a) * ger;
    bsaBumDon(ctx, T, ad, x, y, 58 * (0.4 + 0.6 * q), s.t * (0.25 + 0.75 * q), 0.55 + 0.45 * q, az);
    bsaUyari(ctx, s, s.x, s.y - 58, az);
    return true;
  }
  if (e <= top) {
    const u = e / top, donus = u > 0.5, t0 = s.t;
    if (!az) {
      ctx.save(); ctx.lineCap = "round";
      for (let kat = 0; kat < 2; kat++) { // renkli geniş şerit, üstünde ince ak çizgi
        ctx.strokeStyle = kat ? "#ffffff" : donus ? T.renk2 : T.renk;
        s.t = t0; bsBumKonum(s, _bsaP);
        let x = _bsaP.x, y = _bsaP.y;
        for (let q = 1; q <= 12; q++) {
          s.t = t0 - q * 0.028; if (s.t < s.d) break;
          bsBumKonum(s, _bsaP);
          const k = 1 - q / 13;
          ctx.globalAlpha = (kat ? 0.55 : 0.6) * k; ctx.lineWidth = (kat ? 4 : 17) * k;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(_bsaP.x, _bsaP.y); ctx.stroke();
          x = _bsaP.x; y = _bsaP.y;
        }
      }
      ctx.restore();
      for (let q = 3; q >= 1; q--) { // dönen gölgeler
        s.t = t0 - q * 0.055; if (s.t < s.d) continue;
        bsBumKonum(s, _bsaP);
        bsaBumDon(ctx, T, ad, _bsaP.x, _bsaP.y, 54 - 7 * q, e - q * 0.055, 0.34 - 0.08 * q, az);
      }
      s.t = t0;
      if (donus) { // boss elini açar: dönüş yeri belli olsun
        const k = (u - 0.5) * 2;
        ctx.save(); ctx.strokeStyle = T.renk2; ctx.lineWidth = 3; ctx.globalAlpha = 0.25 + 0.5 * k;
        ctx.beginPath(); ctx.arc(s.x, s.y, 30 + 6 * Math.sin(e * 12), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    }
    bsBumKonum(s, _bsaP);
    bsaBumDon(ctx, T, ad, _bsaP.x, _bsaP.y, 58 * (az ? 1 : 1 + 0.12 * Math.sin(Math.PI * u)), e, 1, az);
  }
  const yak = e - top + 0.14; // boss yakalar
  if (!az && yak > 0 && yak < 0.24 && typeof pervaneEfektCiz === "function") pervaneEfektCiz(ctx, { x: s.x, y: s.y - 6, boy: 84, maxLife: 0.24, life: 0.24 - yak });
  return true;
}

// ---- Kanca: gerilen pençe, bakla bakla zincir ----
function bsaKanca(ctx, s, az) {
  if (!bsaResim("kanca") || !bsaResim("halka-zincir")) return false;
  const e = s.t - s.d, ca = Math.cos(s.a), sa = Math.sin(s.a);
  if (e < 0) {
    const q = Math.max(0, s.t / s.d), ger = az ? 0 : 30 * q, tit = az || q < 0.7 ? 0 : 0.12 * Math.sin(s.t * 60);
    bsaCiz(ctx, "kanca", s.x - ca * ger + ca * 26, s.y - sa * ger + sa * 26, 34 + 16 * q, s.a + tit, 0.5 + 0.5 * q);
    bsaUyari(ctx, s, s.x, s.y - 58, az);
    return true;
  }
  const uc = bsKancaUc(s);
  if (uc <= 2) return true;
  for (let q = 12, n = 0; q < uc - 16; q += 15, n++) bsaCiz(ctx, "halka-zincir", s.x + ca * q, s.y + sa * q, 21, s.a, 1, 1, n % 2 ? 0.45 : 1);
  bsaCiz(ctx, "kanca", s.x + ca * (uc - 14), s.y + sa * (uc - 14), 50, s.a, 1, e > BS_AC[BS_KANCA] ? 0.9 : 1.08, e > BS_AC[BS_KANCA] ? 0.8 : 1);
  return true;
}

// ---- Yer vuruşu ve dev halka (resmin kenarı, vuruşun gerçek sınırına oturur) ----
function bsaDaire(ctx, s, az) {
  const e = s.t - s.d, ac = BS_AC[s.k], son = BS_SON[s.k];
  if (s.k === BS_HALKA) {
    if (e < 0) { const q = Math.max(0, s.t / s.d); bsaCiz(ctx, "sok", s.x, s.y, 2 * s.b * (az ? 1 : q), az ? 0 : s.t * 1.6, 0.25 + 0.3 * q); }
    else { const k = Math.min(1, e / 0.16); bsaCiz(ctx, "sok", s.x, s.y, 2 * s.b * (az ? 1 : 0.35 + 0.65 * k), az ? 0 : s.t * 5, e <= ac ? 1 : 1 - (e - ac) / son); }
  } else if (s.k === BS_VURUS && e >= 0) {
    const k = Math.min(1, e / 0.09);
    bsaCiz(ctx, "yarik", s.x, s.y, 2 * s.b * (az ? 1 : 0.55 + 0.5 * k - 0.05 * Math.min(1, e / 0.2)), s.id % 6, e <= ac ? 1 : 1 - (e - ac) / son);
  }
}
// ---- Atılış: şeritte akan rüzgâr, boss'un önünde rüzgâr dalgası ----
function bsaAtilis(ctx, s, az) {
  const e = s.t - s.d, ca = Math.cos(s.a), sa = Math.sin(s.a);
  if (e < 0) {
    const q = Math.max(0, s.t / s.d);
    for (let j = 0; j < 3; j++) { const u = az ? 0.3 + 0.25 * j : (s.t * 0.8 + j / 3) % 1; bsaCiz(ctx, "ruzgar", s.x + ca * s.b * u, s.y + sa * s.b * u, 40, s.a, (az ? 0.6 : 0.75 * Math.sin(Math.PI * u)) * (0.4 + 0.6 * q)); }
    bsaUyari(ctx, s, s.x, s.y - 58, az);
  } else if (e <= BS_AC[BS_ATILIS] + 0.12) {
    const u = Math.min(1, e / BS_AC[BS_ATILIS]), sol = e > BS_AC[BS_ATILIS] ? 1 - (e - BS_AC[BS_ATILIS]) / 0.12 : 1;
    if (!az) for (let j = 3; j >= 1; j--) { const v = u - 0.12 * j; if (v > 0) bsaCiz(ctx, "ruzgar", s.x + ca * (s.b * v + 12), s.y + sa * (s.b * v + 12), 92 - 12 * j, s.a, (0.4 - 0.1 * j) * sol); }
    bsaCiz(ctx, "ruzgar", s.x + ca * (s.b * u + 16), s.y + sa * (s.b * u + 16), 100, s.a, 0.95 * sol);
  }
}
// ---- Yelpaze ve sarmal: hazırlıkta mermiler boss'un çevresinde belirir ----
function bsaMermiHazirlik(ctx, s, az) {
  const q = Math.max(0, s.t / s.d);
  if (q >= 1) return;
  for (let j = 0; j < 3; j++) {
    const yelp = s.k === BS_YELPAZE, an = yelp ? s.a + (j - 1) * 0.55 : s.a + (az ? 0 : s.t * 3) + j * Math.PI * 2 / 3, r = yelp ? 56 - (az ? 0 : 14 * q) : 66 - 16 * q;
    bsaCiz(ctx, yelp ? "bicak" : "girdap", s.x + Math.cos(an) * r, s.y + Math.sin(an) * r, 42 * (0.35 + 0.65 * q), az ? 0 : s.t * (6 + 16 * q), 0.5 + 0.5 * q);
  }
  bsaUyari(ctx, s, s.x, s.y - 58, az);
}
// Boss'un ve hayaletlerin üstündeki katman (bumerang dışındakiler)
function bsaUst(ctx, s, az) {
  if (s.k === BS_KANCA) bsaKanca(ctx, s, az);
  else if (s.k === BS_ATILIS) bsaAtilis(ctx, s, az);
  else if (s.k === BS_YELPAZE || s.k === BS_SARMAL) bsaMermiHazirlik(ctx, s, az);
  else if (s.k === BS_HALKA) bsaUyari(ctx, s, s.x, s.y - 58, az);
}
// Havadaki boss mermisinin türü hızından okunur (düz 280, yelpaze 250, sarmal 150 px/sn): ağ paketine alan eklenmez
function bsaMermiTur(p) {
  if (!p.isBoss || p.tur) return "";
  const v = Math.hypot(p.vx, p.vy);
  return v > 235 && v < 265 ? "bicak" : v > 135 && v < 165 ? "girdap" : "";
}
function bsaMermiCiz(ctx, p, boy) { // ctx mermiye taşınmıştır
  const tur = bsaMermiTur(p);
  return !!tur && bsaCiz(ctx, tur, 0, 0, boy, bsAzHareket() ? 0 : performance.now() / 1000 * (tur === "bicak" ? 17 : -9) + (p.id || 0), 1);
}
