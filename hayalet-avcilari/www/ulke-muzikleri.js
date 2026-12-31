/* HAYALET AVCILARI — DÜNYA TURU MÜZİKLERİ (3.15.0). araclar/muzik_kes.py üretir; elle düzenlenmez.
   bas/son: döngünün loopStart/loopEnd değeri (sn); girisSure: teaser süresi. Ülke başına ya da tek giriş
   (eski biçim) ya da `surumler` listesi (iki sürüm; oyun girişte sırayla çalar). Ek tasarım §7.
   tam: sürümün tam parçası (MUZ2); varsa oyun parçanın tamamını çalar, yoksa giriş + döngü. */
window.ULKE_MUZIKLERI = {
  AF: { surumler: [
      { dongu: "muzik/AF-1-dongu.ogg", bas: 0.10792, son: 30.86829, giris: "muzik/AF-1-giris.ogg", girisSure: 4.9849, tempo: 94.34 },
      { dongu: "muzik/AF-2-dongu.ogg", bas: 0.1075, son: 28.19365, giris: "muzik/AF-2-giris.ogg", girisSure: 5.3796, tempo: 128.81 },
  ] },
  AO: { surumler: [
      { dongu: "muzik/AO-1-dongu.ogg", bas: 0.1, son: 28.29577, giris: "muzik/AO-1-giris.ogg", girisSure: 5.101, tempo: 170.7 },
      { dongu: "muzik/AO-2-dongu.ogg", bas: 0.1025, son: 32.74315, giris: "muzik/AO-2-giris.ogg", girisSure: 5.0545, tempo: 96.25 },
  ] },
  AR: { surumler: [
      { dongu: "muzik/AR-1-dongu.ogg", bas: 0.1, son: 27.78369, giris: "muzik/AR-1-giris.ogg", girisSure: 5.2402, tempo: 104.1 },
      { dongu: "muzik/AR-2-dongu.ogg", bas: 0.1, son: 28.8985, giris: "muzik/AR-2-giris.ogg", girisSure: 5.426, tempo: 100.02 },
  ] },
  BD: { surumler: [
      { dongu: "muzik/BD-1-dongu.ogg", bas: 0.1075, son: 27.16502, giris: "muzik/BD-1-giris.ogg", girisSure: 5.3796, tempo: 115.37 },
      { dongu: "muzik/BD-2-dongu.ogg", bas: 0.1, son: 28.38485, giris: "muzik/BD-2-giris.ogg", girisSure: 5.2635, tempo: 118.69 },
  ] },
  BR: { surumler: [
      { dongu: "muzik/BR-1-dongu.ogg", bas: 0.1025, son: 32.19579, giris: "muzik/BR-1-giris.ogg", girisSure: 5.2402, tempo: 134.66 },
      { dongu: "muzik/BR-2-dongu.ogg", bas: 0.105, son: 28.51944, giris: "muzik/BR-2-giris.ogg", girisSure: 5.1938, tempo: 135.25 },
  ] },
  CA: { surumler: [
      { dongu: "muzik/CA-1-dongu.ogg", bas: 0.105, son: 27.83883, giris: "muzik/CA-1-giris.ogg", girisSure: 5.1706, tempo: 121.07 },
      { dongu: "muzik/CA-2-dongu.ogg", bas: 0.1025, son: 31.43917, giris: "muzik/CA-2-giris.ogg", girisSure: 5.1242, tempo: 122.5 },
  ] },
  CD: { surumler: [
      { dongu: "muzik/CD-1-dongu.ogg", bas: 0.1, son: 28.07394, giris: "muzik/CD-1-giris.ogg", girisSure: 5.1474, tempo: 137.36 },
      { dongu: "muzik/CD-2-dongu.ogg", bas: 0.1, son: 27.94615, giris: "muzik/CD-2-giris.ogg", girisSure: 5.1242, tempo: 137.52 },
  ] },
  CI: { surumler: [
      { dongu: "muzik/CI-1-dongu.ogg", bas: 0.1025, son: 27.30552, giris: "muzik/CI-1-giris.ogg", girisSure: 5.2171, tempo: 150.18 },
      { dongu: "muzik/CI-2-dongu.ogg", bas: 0.1025, son: 30.87438, giris: "muzik/CI-2-giris.ogg", girisSure: 5.1242, tempo: 155.78 },
  ] },
  CN: { surumler: [
      { dongu: "muzik/CN-1-dongu.ogg", bas: 0.1125, son: 34.08548, giris: "muzik/CN-1-giris.ogg", girisSure: 5.4492, tempo: 112.63 },
      { dongu: "muzik/CN-2-dongu.ogg", bas: 0.105, son: 27.94296, giris: "muzik/CN-2-giris.ogg", girisSure: 4.9617, tempo: 111.97 },
  ] },
  CO: { surumler: [
      { dongu: "muzik/CO-1-dongu.ogg", bas: 0.115, son: 31.0165, giris: "muzik/CO-1-giris.ogg", girisSure: 5.0545, tempo: 108.79 },
      { dongu: "muzik/CO-2-dongu.ogg", bas: 0.105, son: 28.72971, giris: "muzik/CO-2-giris.ogg", girisSure: 5.0778, tempo: 108.9 },
  ] },
  DE: { surumler: [
      { dongu: "muzik/DE-1-dongu.ogg", bas: 0.105, son: 33.56381, giris: "muzik/DE-1-giris.ogg", girisSure: 5.4028, tempo: 114.51 },
      { dongu: "muzik/DE-2-dongu.ogg", bas: 0.1175, son: 29.09696, giris: "muzik/DE-2-giris.ogg", girisSure: 5.3331, tempo: 115.15 },
  ] },
  DZ: { surumler: [
      { dongu: "muzik/DZ-1-dongu.ogg", bas: 0.105, son: 27.47362, giris: "muzik/DZ-1-giris.ogg", girisSure: 5.2171, tempo: 149.01 },
      { dongu: "muzik/DZ-2-dongu.ogg", bas: 0.1, son: 32.57887, giris: "muzik/DZ-2-giris.ogg", girisSure: 4.9848, tempo: 141.17 },
  ] },
  EG: { surumler: [
      { dongu: "muzik/EG-1-dongu.ogg", bas: 0.10583, son: 29.2556, giris: "muzik/EG-1-giris.ogg", girisSure: 5.1242, tempo: 106.7 },
      { dongu: "muzik/EG-2-dongu.ogg", bas: 0.1, son: 31.75683, giris: "muzik/EG-2-giris.ogg", girisSure: 5.1706, tempo: 106.47 },
  ] },
  ES: { surumler: [
      { dongu: "muzik/ES-1-dongu.ogg", bas: 0.1075, son: 27.75215, giris: "muzik/ES-1-giris.ogg", girisSure: 5.3796, tempo: 104.03 },
      { dongu: "muzik/ES-2-dongu.ogg", bas: 0.1, son: 29.15235, giris: "muzik/ES-2-giris.ogg", girisSure: 5.1939, tempo: 165.34 },
  ] },
  ET: { surumler: [
      { dongu: "muzik/ET-1-dongu.ogg", bas: 0.1, son: 28.56117, giris: "muzik/ET-1-giris.ogg", girisSure: 5.1474, tempo: 75.87 },
      { dongu: "muzik/ET-2-dongu.ogg", bas: 0.1175, son: 28.9175, giris: "muzik/ET-2-giris.ogg", girisSure: 5.2171, tempo: 150.28 },
  ] },
  FR: { surumler: [
      { dongu: "muzik/FR-1-dongu.ogg", bas: 0.1025, son: 28.28975, giris: "muzik/FR-1-giris.ogg", girisSure: 5.3563, tempo: 144.39 },
      { dongu: "muzik/FR-2-dongu.ogg", bas: 0.1075, son: 33.67325, giris: "muzik/FR-2-giris.ogg", girisSure: 5.4028, tempo: 142.99 },
  ] },
  GB: { surumler: [
      { dongu: "muzik/GB-1-dongu.ogg", bas: 0.1, son: 30.20169, giris: "muzik/GB-1-giris.ogg", girisSure: 4.9384, tempo: 111.57 },
      { dongu: "muzik/GB-2-dongu.ogg", bas: 0.1, son: 30.83846, giris: "muzik/GB-2-giris.ogg", girisSure: 5.0545, tempo: 109.22 },
  ] },
  GH: { surumler: [
      { dongu: "muzik/GH-1-dongu.ogg", bas: 0.1, son: 29.62577, giris: "muzik/GH-1-giris.ogg", girisSure: 5.1474, tempo: 121.84 },
      { dongu: "muzik/GH-2-dongu.ogg", bas: 0.1, son: 31.04215, giris: "muzik/GH-2-giris.ogg", girisSure: 5.0545, tempo: 124.26 },
  ] },
  ID: { surumler: [
      { dongu: "muzik/ID-1-dongu.ogg", bas: 0.10708, son: 27.94063, giris: "muzik/ID-1-giris.ogg", girisSure: 5.1009, tempo: 136.76 },
      { dongu: "muzik/ID-2-dongu.ogg", bas: 0.1075, son: 27.7046, giris: "muzik/ID-2-giris.ogg", girisSure: 5.2868, tempo: 146.13 },
  ] },
  IN: { surumler: [
      { dongu: "muzik/IN-1-dongu.ogg", bas: 0.1, son: 33.14979, giris: "muzik/IN-1-giris.ogg", girisSure: 5.2403, tempo: 153.43 },
      { dongu: "muzik/IN-2-dongu.ogg", bas: 0.1, son: 28.91929, giris: "muzik/IN-2-giris.ogg", girisSure: 5.2867, tempo: 159.23 },
  ] },
  IQ: { surumler: [
      { dongu: "muzik/IQ-1-dongu.ogg", bas: 0.1, son: 28.19771, giris: "muzik/IQ-1-giris.ogg", girisSure: 4.9384, tempo: 111.51 },
      { dongu: "muzik/IQ-2-dongu.ogg", bas: 0.1, son: 29.81648, giris: "muzik/IQ-2-giris.ogg", girisSure: 5.4028, tempo: 113.47 },
  ] },
  IR: { surumler: [
      { dongu: "muzik/IR-1-dongu.ogg", bas: 0.1075, son: 28.83144, giris: "muzik/IR-1-giris.ogg", girisSure: 5.2403, tempo: 133.72 },
      { dongu: "muzik/IR-2-dongu.ogg", bas: 0.1125, son: 29.13779, giris: "muzik/IR-2-giris.ogg", girisSure: 5.0545, tempo: 123.74 },
  ] },
  IT: { surumler: [
      { dongu: "muzik/IT-1-dongu.ogg", bas: 0.1, son: 28.90202, giris: "muzik/IT-1-giris.ogg", girisSure: 5.217, tempo: 150.29 },
      { dongu: "muzik/IT-2-dongu.ogg", bas: 0.1025, son: 28.89769, giris: "muzik/IT-2-giris.ogg", girisSure: 5.217, tempo: 150.43 },
  ] },
  JP: { surumler: [
      { dongu: "muzik/JP-1-dongu.ogg", bas: 0.1, son: 28.46729, giris: "muzik/JP-1-giris.ogg", girisSure: 5.4261, tempo: 128.0 },
      { dongu: "muzik/JP-2-dongu.ogg", bas: 0.1, son: 30.10604, giris: "muzik/JP-2-giris.ogg", girisSure: 5.426, tempo: 127.59 },
  ] },
  KE: { surumler: [
      { dongu: "muzik/KE-1-dongu.ogg", bas: 0.1, son: 27.99356, giris: "muzik/KE-1-giris.ogg", girisSure: 5.2403, tempo: 136.56 },
      { dongu: "muzik/KE-2-dongu.ogg", bas: 0.1075, son: 33.89096, giris: "muzik/KE-2-giris.ogg", girisSure: 5.2171, tempo: 135.1 },
  ] },
  KL: { surumler: [
      { dongu: "muzik/KL-1-dongu.ogg", bas: 0.105, son: 33.43708, giris: "muzik/KL-1-giris.ogg", girisSure: 5.3796, tempo: 144.01, tam: "muzik/KL-1-tam.ogg" },
      { dongu: "muzik/KL-2-dongu.ogg", bas: 0.1125, son: 27.34215, giris: "muzik/KL-2-giris.ogg", girisSure: 5.217, tempo: 149.47, tam: "muzik/KL-2-tam.ogg" },
      { dongu: "muzik/KL-3-dongu.ogg", bas: 0.1, son: 28.61675, giris: "muzik/KL-3-giris.ogg", girisSure: 5.2171, tempo: 134.76, tam: "muzik/KL-3-tam.ogg" },
      { dongu: "muzik/KL-4-dongu.ogg", bas: 0.1, son: 27.50475, giris: "muzik/KL-4-giris.ogg", girisSure: 5.2403, tempo: 148.38, tam: "muzik/KL-4-tam.ogg" },
  ] },
  KR: { surumler: [
      { dongu: "muzik/KR-1-dongu.ogg", bas: 0.105, son: 29.34835, giris: "muzik/KR-1-giris.ogg", girisSure: 5.3331, tempo: 146.86 },
      { dongu: "muzik/KR-2-dongu.ogg", bas: 0.1125, son: 30.21698, giris: "muzik/KR-2-giris.ogg", girisSure: 5.4028, tempo: 142.74 },
  ] },
  MA: { surumler: [
      { dongu: "muzik/MA-1-dongu.ogg", bas: 0.105, son: 30.04885, giris: "muzik/MA-1-giris.ogg", girisSure: 5.4261, tempo: 128.15 },
      { dongu: "muzik/MA-2-dongu.ogg", bas: 0.105, son: 28.46485, giris: "muzik/MA-2-giris.ogg", girisSure: 4.9849, tempo: 126.91 },
  ] },
  MG: { surumler: [
      { dongu: "muzik/MG-1-dongu.ogg", bas: 0.105, son: 33.988, giris: "muzik/MG-1-giris.ogg", girisSure: 5.426, tempo: 113.34 },
      { dongu: "muzik/MG-2-dongu.ogg", bas: 0.1025, son: 31.13873, giris: "muzik/MG-2-giris.ogg", girisSure: 5.3332, tempo: 116.01 },
  ] },
  MM: { surumler: [
      { dongu: "muzik/MM-1-dongu.ogg", bas: 0.1, son: 30.1085, giris: "muzik/MM-1-giris.ogg", girisSure: 5.2867, tempo: 144.33 },
      { dongu: "muzik/MM-2-dongu.ogg", bas: 0.1, son: 30.70215, giris: "muzik/MM-2-giris.ogg", girisSure: 5.1242, tempo: 141.08 },
  ] },
  MN: { surumler: [
      { dongu: "muzik/MN-1-dongu.ogg", bas: 0.1025, son: 29.29812, giris: "muzik/MN-1-giris.ogg", girisSure: 5.2171, tempo: 104.93, tam: "muzik/MN-1-tam.ogg" },
      { dongu: "muzik/MN-2-dongu.ogg", bas: 0.11, son: 30.11575, giris: "muzik/MN-2-giris.ogg", girisSure: 5.1938, tempo: 104.64, tam: "muzik/MN-2-tam.ogg" },
  ] },
  MX: { surumler: [
      { dongu: "muzik/MX-1-dongu.ogg", bas: 0.105, son: 27.25098, giris: "muzik/MX-1-giris.ogg", girisSure: 5.3099, tempo: 88.49 },
      { dongu: "muzik/MX-2-dongu.ogg", bas: 0.1125, son: 29.16146, giris: "muzik/MX-2-giris.ogg", girisSure: 5.3332, tempo: 132.14 },
  ] },
  MY: { surumler: [
      { dongu: "muzik/MY-1-dongu.ogg", bas: 0.1, son: 28.09171, giris: "muzik/MY-1-giris.ogg", girisSure: 5.1938, tempo: 120.01 },
      { dongu: "muzik/MY-2-dongu.ogg", bas: 0.1, son: 34.09, giris: "muzik/MY-2-giris.ogg", girisSure: 5.2171, tempo: 119.99 },
  ] },
  MZ: { surumler: [
      { dongu: "muzik/MZ-1-dongu.ogg", bas: 0.1075, son: 28.44973, giris: "muzik/MZ-1-giris.ogg", girisSure: 5.1706, tempo: 135.24 },
      { dongu: "muzik/MZ-2-dongu.ogg", bas: 0.11, son: 29.54644, giris: "muzik/MZ-2-giris.ogg", girisSure: 5.3332, tempo: 130.84 },
  ] },
  NG: { surumler: [
      { dongu: "muzik/NG-1-dongu.ogg", bas: 0.105, son: 33.0575, giris: "muzik/NG-1-giris.ogg", girisSure: 5.3331, tempo: 116.71 },
      { dongu: "muzik/NG-2-dongu.ogg", bas: 0.1, son: 29.62502, giris: "muzik/NG-2-giris.ogg", girisSure: 5.426, tempo: 113.78 },
  ] },
  PE: { surumler: [
      { dongu: "muzik/PE-1-dongu.ogg", bas: 0.1025, son: 30.28231, giris: "muzik/PE-1-giris.ogg", girisSure: 4.9384, tempo: 79.92 },
      { dongu: "muzik/PE-2-dongu.ogg", bas: 0.1025, son: 33.1866, giris: "muzik/PE-2-giris.ogg", girisSure: 5.0313, tempo: 108.93 },
  ] },
  PH: { surumler: [
      { dongu: "muzik/PH-1-dongu.ogg", bas: 0.11625, son: 30.49467, giris: "muzik/PH-1-giris.ogg", girisSure: 4.9849, tempo: 110.98 },
      { dongu: "muzik/PH-2-dongu.ogg", bas: 0.1025, son: 33.8644, giris: "muzik/PH-2-giris.ogg", girisSure: 5.4492, tempo: 113.85 },
  ] },
  PK: { surumler: [
      { dongu: "muzik/PK-1-dongu.ogg", bas: 0.1, son: 30.17358, giris: "muzik/PK-1-giris.ogg", girisSure: 5.3796, tempo: 143.32 },
      { dongu: "muzik/PK-2-dongu.ogg", bas: 0.1, son: 30.94702, giris: "muzik/PK-2-giris.ogg", girisSure: 5.0777, tempo: 140.11 },
  ] },
  PL: { surumler: [
      { dongu: "muzik/PL-1-dongu.ogg", bas: 0.1, son: 32.59135, giris: "muzik/PL-1-giris.ogg", girisSure: 5.2403, tempo: 147.65 },
      { dongu: "muzik/PL-2-dongu.ogg", bas: 0.1, son: 31.54983, giris: "muzik/PL-2-giris.ogg", girisSure: 5.3563, tempo: 144.99 },
  ] },
  PS: { surumler: [
      { dongu: "muzik/PS-1-dongu.ogg", bas: 0.1075, son: 28.82523, giris: "muzik/PS-1-giris.ogg", girisSure: 5.3099, tempo: 116.97 },
      { dongu: "muzik/PS-2-dongu.ogg", bas: 0.1175, son: 28.74021, giris: "muzik/PS-2-giris.ogg", girisSure: 5.2867, tempo: 117.4 },
  ] },
  RU: { surumler: [
      { dongu: "muzik/RU-1-dongu.ogg", bas: 0.105, son: 29.48958, giris: "muzik/RU-1-giris.ogg", girisSure: 5.2402, tempo: 164.04 },
      { dongu: "muzik/RU-2-dongu.ogg", bas: 0.1025, son: 30.09104, giris: "muzik/RU-2-giris.ogg", girisSure: 5.3332, tempo: 160.25 },
  ] },
  SA: { surumler: [
      { dongu: "muzik/SA-1-dongu.ogg", bas: 0.11, son: 28.67358, giris: "muzik/SA-1-giris.ogg", girisSure: 5.0313, tempo: 109.63 },
      { dongu: "muzik/SA-2-dongu.ogg", bas: 0.1075, son: 28.44854, giris: "muzik/SA-2-giris.ogg", girisSure: 5.0313, tempo: 110.04 },
  ] },
  SD: { surumler: [
      { dongu: "muzik/SD-1-dongu.ogg", bas: 0.11708, son: 30.07925, giris: "muzik/SD-1-giris.ogg", girisSure: 5.2403, tempo: 103.89 },
      { dongu: "muzik/SD-2-dongu.ogg", bas: 0.1, son: 27.91056, giris: "muzik/SD-2-giris.ogg", girisSure: 5.2867, tempo: 103.07 },
  ] },
  TH: { surumler: [
      { dongu: "muzik/TH-1-dongu.ogg", bas: 0.1, son: 27.375, giris: "muzik/TH-1-giris.ogg", girisSure: 5.2867, tempo: 132.0 },
      { dongu: "muzik/TH-2-dongu.ogg", bas: 0.1, son: 27.4185, giris: "muzik/TH-2-giris.ogg", girisSure: 5.31, tempo: 131.76 },
  ] },
  TR: { surumler: [
      { dongu: "muzik/TR-1-dongu.ogg", bas: 0.1, son: 29.71981, giris: "muzik/TR-1-giris.ogg", girisSure: 5.1242, tempo: 154.1, tam: "muzik/TR-1-tam.ogg" },
      { dongu: "muzik/TR-2-dongu.ogg", bas: 0.1, son: 28.14458, giris: "muzik/TR-2-giris.ogg", girisSure: 5.0778, tempo: 154.03, tam: "muzik/TR-2-tam.ogg" },
  ] },
  TZ: { surumler: [
      { dongu: "muzik/TZ-1-dongu.ogg", bas: 0.1, son: 27.34819, giris: "muzik/TZ-1-giris.ogg", girisSure: 5.1938, tempo: 149.82 },
      { dongu: "muzik/TZ-2-dongu.ogg", bas: 0.1, son: 27.30337, giris: "muzik/TZ-2-giris.ogg", girisSure: 5.2171, tempo: 149.99 },
  ] },
  UA: { surumler: [
      { dongu: "muzik/UA-1-dongu.ogg", bas: 0.1, son: 29.28198, giris: "muzik/UA-1-giris.ogg", girisSure: 5.3332, tempo: 158.54 },
      { dongu: "muzik/UA-2-dongu.ogg", bas: 0.1025, son: 29.89804, giris: "muzik/UA-2-giris.ogg", girisSure: 5.4492, tempo: 161.83 },
  ] },
  UG: { surumler: [
      { dongu: "muzik/UG-1-dongu.ogg", bas: 0.1, son: 33.33908, giris: "muzik/UG-1-giris.ogg", girisSure: 5.0777, tempo: 107.8 },
      { dongu: "muzik/UG-2-dongu.ogg", bas: 0.1, son: 28.46933, giris: "muzik/UG-2-giris.ogg", girisSure: 5.0545, tempo: 169.4 },
  ] },
  US: { surumler: [
      { dongu: "muzik/US-1-dongu.ogg", bas: 0.1025, son: 31.11602, giris: "muzik/US-1-giris.ogg", girisSure: 5.0778, tempo: 92.64 },
      { dongu: "muzik/US-2-dongu.ogg", bas: 0.1025, son: 28.83817, giris: "muzik/US-2-giris.ogg", girisSure: 5.008, tempo: 142.0 },
  ] },
  UZ: { surumler: [
      { dongu: "muzik/UZ-1-dongu.ogg", bas: 0.1, son: 32.14225, giris: "muzik/UZ-1-giris.ogg", girisSure: 5.3796, tempo: 142.54 },
      { dongu: "muzik/UZ-2-dongu.ogg", bas: 0.1, son: 30.09831, giris: "muzik/UZ-2-giris.ogg", girisSure: 5.3331, tempo: 72.05 },
  ] },
  VN: { surumler: [
      { dongu: "muzik/VN-1-dongu.ogg", bas: 0.11, son: 29.83627, giris: "muzik/VN-1-giris.ogg", girisSure: 5.1009, tempo: 152.67 },
      { dongu: "muzik/VN-2-dongu.ogg", bas: 0.1, son: 31.67019, giris: "muzik/VN-2-giris.ogg", girisSure: 5.1474, tempo: 151.99 },
  ] },
  YE: { surumler: [
      { dongu: "muzik/YE-1-dongu.ogg", bas: 0.105, son: 28.30108, giris: "muzik/YE-1-giris.ogg", girisSure: 5.2402, tempo: 119.02 },
      { dongu: "muzik/YE-2-dongu.ogg", bas: 0.11, son: 28.7009, giris: "muzik/YE-2-giris.ogg", girisSure: 5.2635, tempo: 117.4 },
  ] },
  ZA: { surumler: [
      { dongu: "muzik/ZA-1-dongu.ogg", bas: 0.11958, son: 28.06235, giris: "muzik/ZA-1-giris.ogg", girisSure: 5.1242, tempo: 137.4 },
      { dongu: "muzik/ZA-2-dongu.ogg", bas: 0.10292, son: 28.84417, giris: "muzik/ZA-2-giris.ogg", girisSure: 5.2635, tempo: 133.42 },
  ] },
};
