/* ÜLKE YERLEŞİM PLANI (YRL1, 28 Aralık 2026): gözle açık görünüp geçilemeyen aralıkları ve
   köprü ağızlarını tıkayan nesneleri düzelten elle yazılmış düzeltmeler. Koordinatlar oyun pikselidir.
   kay: [sınır 1-6, y, yarıçap, dx, daralt?] sınır çizgisi y çevresinde dx kadar kayar, daralt (0-0.3) dereyi inceltir
   sus: { sıra: [x, y] ya da [x, y, genişlik] ya da 0 (kaldır) }  sıra: UlkeVerisi[KOD].sus içindeki yer (ulke-kaos.js'ten sonra)
   yapi: { anahtar: [x, y] }   dolgu: [[resim, x, y, genişlik]] geçilmeyen dar aralığı kapatan kaya, ağaç, tepe */
window.UlkeYerlesim = {
  TR: {"sus":{"1":[2261,354],"8":[1991,1927],"15":[4709,1709],"20":[506,463]},"yapi":{"yapi-TR-6":[1299,1768]}},
  UA: {"sus":{"0":[776,2059]},"kay":[[5,2775,300,-60],[6,645,300,60]],"dolgu":[["toros",2720,1080,140],["cam",485,1895,110]]},
  PL: {"yapi":{"yapi-PL-5":[1825,655]},"kay":[[5,2900,300,-60]],"dolgu":[["cam",2410,3200,180]],"sus":{"11":[1413,2121]}},
  DE: {"sus":{"1":[2660,4414],"5":[2060,4050]},"yapi":{"yapi-DE-5":[1475,4000]},"kay":[[6,1105,300,60],[4,2095,300,60],[1,3555,300,-40],[2,3555,300,40],[3,3775,300,-60]],"dolgu":[["himalaya",2475,3385,110],["himalaya",1815,4065,110]]},
  GB: {"kay":[[6,2570,129,60],[2,4840,300,-60],[2,4840,300,-60]],"dolgu":[["toros",1905,2670,150],["cam",2855,4095,150],["cam",2940,6350,140],["cam",2800,4840,140]]},
  FR: {"kay":[[4,2915,300,-60]]},
  IT: {"kay":[[4,3280,202,-60],[3,2020,112,-60],[3,2875,300,-60]],"dolgu":[["palmiye",2905,2015,130]]},
  ES: {"kay":[[4,1685,149,-60]],"dolgu":[["yaprakli",3090,640,140],["yaprakli",2170,4030,140],["yaprakli",1475,3895,170],["toros",2830,1870,180]],"yapi":{"yapi-ES-5":[1847,3721]}},
  MA: {"yapi":{"yapi-MA-2":[2364,1905]},"kay":[[5,1495,300,60]],"dolgu":[["palmiye",2060,1950,110]]},
  DZ: {"kay":[[5,1955,300,-60]],"dolgu":[["toros",1570,3510,110],["toros",2430,3520,140]]},
  CI: {"yapi":{"yapi-CI-1":[2488,3916]},"kay":[[1,3780,300,-60]]},
  GH: {"sus":{"3":[1261,1451]}},
  NG: {"sus":{"3":[2629,1043]},"dolgu":[["akasya",755,1345,110],["akasya",2450,2800,180],["akasya",1190,885,180],["akasya",1245,825,150],["tepe",1870,2210,110]],"kay":[[2,940,300,60],[3,2310,149,60]]},
  CD: {"kay":[[3,3630,129,-60],[2,3850,300,60]]},
  AO: {"sus":{"0":[1549,877],"4":[2764,4454],"8":[1630,3951]},"dolgu":[["mesa",2035,3775,110],["yaprakli",3020,4670,140]],"kay":[[1,3660,111,-60]]},
  ZA: {"sus":{"3":[2938,1933]},"dolgu":[["akasya",1695,4550,110]]},
  MZ: {"kay":[[6,2840,145,60]],"dolgu":[["akasya",1130,7255,180],["akasya",2470,5280,110],["akasya",2450,5420,160],["akasya",1360,7480,160]]},
  MG: {"yapi":{"yapi-MG-1":[2700,4950],"yapi-MG-2":[1273,5060]},"dolgu":[["akasya",1225,2665,110]]},
  TZ: {"sus":{"0":[2547,926]},"kay":[[6,4395,300,60],[1,2575,300,60]],"dolgu":[["akasya",560,2725,170],["akasya",1540,3700,110]]},
  UG: {"yapi":{"yapi-UG-1":[2600,3300]},"kay":[[1,3450,152,-60]]},
  KE: {"sus":{"3":[2570,1276]},"kay":[[3,3215,137,-60],[5,3460,234,-40],[6,3460,300,40],[3,900,300,60]],"dolgu":[["mesa",1756,3390,110]]},
  SD: {"sus":{"1":[1771,779]}},
  EG: {"kay":[[4,1225,154,60],[4,970,300,60]],"yapi":{"yapi-EG-1":[2696,1132]}},
  YE: {"yapi":{"yapi-YE-4":[1029,1439]},"kay":[[2,2100,194,60],[3,2750,300,-60],[4,2900,300,-60]],"dolgu":[["kumul",1440,1495,110],["kumul",1150,2230,140]]},
  SA: {"komsu":[[[408,1005],[440,960],[760,920],[800,960],[660,1090],[430,1040]],[[2165,4185],[2200,4100],[2240,3900],[2384,3930],[2420,3990],[2230,4160]]],"sus":{"1":[2906,3273]},"yapi":{"yapi-SA-4":[1190,912],"yapi-SA-2":[1606,3080]},"dolgu":[["mesa",1370,2930,120],["mesa",3475,3185,110],["mesa",2690,3600,140]],"kay":[[6,3405,300,60]]},
  PS: {"sus":{"0":[6084,1477],"1":[6900,1570],"4":[8250,5480],"5":[7790,6210]}},
  IR: {"kay":[[2,1010,300,60],[3,1405,300,-40],[4,1405,266,40],[3,2900,300,-60]],"dolgu":[["palmiye",2490,1610,180],["palmiye",1280,2225,180]]},
  UZ: {"dolgu":[["toros",370,1585,130],["toros",1730,1955,180],["toros",2795,3015,110]]},
  AF: {"kay":[[5,1275,300,60],[6,2400,300,60],[3,3210,300,-60]],"dolgu":[["cam",1945,3300,130]]},
  PK: {"yapi":{"yapi-PK-2":[4483,3059]},"sus":{"3":[4300,1700]},"dolgu":[["toros",1965,3325,110],["toros",2105,3395,110],["toros",3305,2760,110],["palmiye",4773,3106,110]],"kay":[[3,3125,266,-60]]},
  BD: {"komsu":[[[4200,4700],[4263,4900],[4400,4870],[4400,4750]],[[5319,7764],[5290,7700],[5270,7400],[5240,7100],[5300,7100],[5378,7790]]]},
  IN: {"komsu":[[[330,3072],[165,3005],[330,2700],[805,2650],[960,2780],[960,2960],[454,2990]]],"yapi":{"yapi-IN-5":[4279,3013]},"dolgu":[["himalaya",1770,2190,120],["himalaya",1500,4805,170],["himalaya",1540,4610,120]]},
  MM: {"sus":{"0":[1643,2609]},"yapi":{"yapi-MM-2":[1057,3166]},"kay":[[1,6490,155,60],[1,6490,155,60]]},
  TH: {"kay":[[3,1505,300,60]],"dolgu":[["cengel",3480,2740,120],["cengel",3650,2740,120]]},
  ID: {"sus":{"10":[6755,1799],"12":[7049,2213]},"dolgu":[["cengel",1825,1915,150],["cengel",2570,2280,140],["cengel",2575,1035,110],["cengel",1265,975,130]]},
  PH: {"sus":{"0":[3186,1240]},"yapi":{"yapi-PH-3":[2627,694],"yapi-PH-5":[4670,6899]}},
  VN: {"yapi":{"yapi-VN-1":[4333,6191]},"dolgu":[["cengel",2582,3130,120],["toros",4220,5930,120],["cengel",3770,7990,180]]},
  CN: {"sus":{"1":[3712,3601]},"yapi":{"yapi-CN-4":[4465,3609]},"kay":[[4,1825,300,60],[4,3125,148,60]],"dolgu":[["cam",2295,2995,110],["himalaya",2440,3030,110],["himalaya",2000,3040,120]]},
  KR: {"sus":{"2":[1645,3335]},"yapi":{"yapi-KR-1":[1425,1801]}},
  JP: {"kay":[[4,5500,117,-60]],"dolgu":[["cam",3965,4645,150],["erciyes",4090,4770,160]]},
  RU: {"kay":[[4,890,300,60],[3,1055,300,60],[1,1210,300,60]],"dolgu":[["cam",2350,730,180],["cam",1355,2375,130]],"sus":{"0":[1314,1326]}},
  US: {"sus":{"6":[5525,1067]},"yapi":{"yapi-US-1":[5289,1244],"yapi-US-3":[729,1634]},"kay":[[3,2305,278,-60]],"dolgu":[["cam",595,1340,130]]},
  MX: {"kay":[[2,780,300,60],[4,1490,300,-60],[3,3125,300,-60],[4,1400,300,-60]],"dolgu":[["cengel",1730,660,140],["cengel",3610,3085,170]],"yapi":{"yapi-MX-1":[6096,3046]}},
  PE: {"dolgu":[["toros",2605,2440,130],["cengel",1745,4405,110],["cengel",2975,645,110]]},
  BR: {"kay":[[5,2185,210,-60]],"dolgu":[["yaprakli",1790,665,130],["yaprakli",2550,3550,110]],"sus":{"3":[2711,3163]}},
  AR: {"dolgu":[["toros",807,5348,110],["yaprakli",784,6879,120],["toros",1530,2140,120],["toros",1285,2645,110]]}
};
(function () {
  "use strict";
  for (const kod in window.UlkeYerlesim) {
    const V = window.UlkeVerisi && window.UlkeVerisi[kod], q = window.UlkeYerlesim[kod]; if (!V) continue;
    const lon = (x) => V.LON0 + x / V.KX, lat = (y) => V.LAT0 - y / V.KY;
    for (const [s, y0, ry, dx, dar] of q.kay || []) {
      const kg = V.LAT0 - V.kopruLat[s - 1], ky = kg * V.KY;
      V.kaos.forEach((k, i) => {
        if (i < s - 1) return;
        for (let j = 0; j < k.x.length; j++) {
          const y = j * 40, t = (y - y0) / ry; if (Math.abs(t) >= 1 || Math.abs(y - ky) < 200) continue;
          if (i > s - 1) { let bagli = true; for (let m = s; m <= i; m++) if (!V.kaos[m].bir.some(([a, b]) => y >= a - 40 && y <= b + 40)) bagli = false; if (!bagli) continue; } // birleşmiş kollar birlikte kayar
          const g = 0.5 * (1 + Math.cos(Math.PI * t)); k.x[j] += dx * g; if (dar) k.r[j] *= 1 - Math.min(0.3, dar) * g;
        }
      });
    }
    // YRL3: kara sınırı ile komşu toprak arasında açık kalan yer (ham deniz görünüyordu) komşu toprakla kapanır; ülke bunun üstüne çizilir
    const alan = (k) => k.reduce((t, a, i) => { const b = k[(i + 1) % k.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0);
    const icinde = (c, [x, y]) => { let ic = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) { const a = c[i], b = c[j]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) ic = !ic; } return ic; };
    for (const k of q.komsu || []) { const g = k.map(([x, y]) => [lon(x), lat(y)]); const r = V.komsu.find((c) => g.some((n) => icinde(c, n))); if (r && alan(g) * alan(r) < 0) g.reverse(); V.komsu.push(g); } // örtüştüğü komşuyla aynı yön: ters yön boşluk bırakır
    for (const no in q.sus || {}) { const s = V.sus[no], p = q.sus[no]; if (!s) continue; if (!p) { s.sil = 1; continue; } s[1] = lon(p[0]); s[2] = lat(p[1]); if (p[2]) s[3] = p[2]; }
    V.sus = V.sus.filter((s) => !s.sil);
    for (const a in q.yapi || {}) { const p = V.yapi.find((s) => s[0] === a); if (p) { p[1] = lon(q.yapi[a][0]); p[2] = lat(q.yapi[a][1]); } }
    for (const [k, x, y, w] of q.dolgu || []) V.sus.push([k, lon(x), lat(y), w]);
  }
})();
