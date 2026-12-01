/* HAYALET AVCILARI — DÜNYA TURU MÜZİKLERİ (3.15.0). araclar/muzik_kes.py üretir; elle düzenlenmez.
   bas/son: döngünün loopStart/loopEnd değeri (sn); girisSure: teaser süresi. Ülke başına ya da tek giriş
   (eski biçim) ya da `surumler` listesi (iki sürüm; oyun girişte sırayla çalar). Ek tasarım §7. */
window.ULKE_MUZIKLERI = {
  AF: { surumler: [
      { dongu: "muzik/AF-1-dongu.ogg", bas: 0.1, son: 30.86038, giris: "muzik/AF-1-giris.ogg", girisSure: 4.9849, tempo: 94.34 },
      { dongu: "muzik/AF-2-dongu.ogg", bas: 0.1075, son: 28.19365, giris: "muzik/AF-2-giris.ogg", girisSure: 5.3796, tempo: 128.81 },
  ] },
  AO: { surumler: [
      { dongu: "muzik/AO-1-dongu.ogg", bas: 0.1, son: 28.29577, giris: "muzik/AO-1-giris.ogg", girisSure: 5.101, tempo: 170.7 },
      { dongu: "muzik/AO-2-dongu.ogg", bas: 0.1025, son: 32.74315, giris: "muzik/AO-2-giris.ogg", girisSure: 5.0545, tempo: 96.25 },
  ] },
  AR: { surumler: [
      { dongu: "muzik/AR-1-dongu.ogg", bas: 0.1125, son: 31.69685, giris: "muzik/AR-1-giris.ogg", girisSure: 5.4028, tempo: 99.0 },
      { dongu: "muzik/AR-2-dongu.ogg", bas: 0.1125, son: 33.70679, giris: "muzik/AR-2-giris.ogg", girisSure: 5.426, tempo: 100.03 },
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
      { dongu: "muzik/CA-1-dongu.ogg", bas: 0.1, son: 29.84754, giris: "muzik/CA-1-giris.ogg", girisSure: 5.1707, tempo: 121.0 },
      { dongu: "muzik/CA-2-dongu.ogg", bas: 0.1025, son: 29.61071, giris: "muzik/CA-2-giris.ogg", girisSure: 5.1474, tempo: 122.12 },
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
      { dongu: "muzik/CO-1-dongu.ogg", bas: 0.1, son: 31.59873, giris: "muzik/CO-1-giris.ogg", girisSure: 5.3331, tempo: 160.31 },
      { dongu: "muzik/CO-2-dongu.ogg", bas: 0.1025, son: 32.26304, giris: "muzik/CO-2-giris.ogg", girisSure: 5.2403, tempo: 164.18 },
  ] },
  DE: { surumler: [
      { dongu: "muzik/DE-1-dongu.ogg", bas: 0.105, son: 33.8276, giris: "muzik/DE-1-giris.ogg", girisSure: 5.4028, tempo: 113.53 },
      { dongu: "muzik/DE-2-dongu.ogg", bas: 0.1025, son: 33.49312, giris: "muzik/DE-2-giris.ogg", girisSure: 5.101, tempo: 116.15 },
  ] },
  DZ: { surumler: [
      { dongu: "muzik/DZ-1-dongu.ogg", bas: 0.11, son: 28.36519, giris: "muzik/DZ-1-giris.ogg", girisSure: 5.1242, tempo: 152.96 },
      { dongu: "muzik/DZ-2-dongu.ogg", bas: 0.1, son: 27.81194, giris: "muzik/DZ-2-giris.ogg", girisSure: 5.0545, tempo: 156.03 },
  ] },
  EG: { surumler: [
      { dongu: "muzik/EG-1-dongu.ogg", bas: 0.1025, son: 29.18744, giris: "muzik/EG-1-giris.ogg", girisSure: 5.1939, tempo: 107.14 },
      { dongu: "muzik/EG-2-dongu.ogg", bas: 0.1025, son: 28.28594, giris: "muzik/EG-2-giris.ogg", girisSure: 5.0081, tempo: 112.03 },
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
      { dongu: "muzik/FR-1-dongu.ogg", bas: 0.105, son: 33.21627, giris: "muzik/FR-1-giris.ogg", girisSure: 5.3332, tempo: 145.03 },
      { dongu: "muzik/FR-2-dongu.ogg", bas: 0.105, son: 28.49231, giris: "muzik/FR-2-giris.ogg", girisSure: 5.3331, tempo: 143.97 },
  ] },
  GB: { surumler: [
      { dongu: "muzik/GB-1-dongu.ogg", bas: 0.105, son: 28.76985, giris: "muzik/GB-1-giris.ogg", girisSure: 5.0313, tempo: 108.68 },
      { dongu: "muzik/GB-2-dongu.ogg", bas: 0.1025, son: 30.82027, giris: "muzik/GB-2-giris.ogg", girisSure: 5.0313, tempo: 109.19 },
  ] },
  GH: { surumler: [
      { dongu: "muzik/GH-1-dongu.ogg", bas: 0.1, son: 29.62577, giris: "muzik/GH-1-giris.ogg", girisSure: 5.1474, tempo: 121.84 },
      { dongu: "muzik/GH-2-dongu.ogg", bas: 0.1, son: 31.04215, giris: "muzik/GH-2-giris.ogg", girisSure: 5.0545, tempo: 124.26 },
  ] },
  ID: { surumler: [
      { dongu: "muzik/ID-1-dongu.ogg", bas: 0.105, son: 27.93854, giris: "muzik/ID-1-giris.ogg", girisSure: 5.1009, tempo: 136.76 },
      { dongu: "muzik/ID-2-dongu.ogg", bas: 0.1, son: 27.6971, giris: "muzik/ID-2-giris.ogg", girisSure: 5.2868, tempo: 146.13 },
  ] },
  IN: { surumler: [
      { dongu: "muzik/IN-1-dongu.ogg", bas: 0.1, son: 33.14979, giris: "muzik/IN-1-giris.ogg", girisSure: 5.2403, tempo: 153.43 },
      { dongu: "muzik/IN-2-dongu.ogg", bas: 0.1, son: 28.91929, giris: "muzik/IN-2-giris.ogg", girisSure: 5.2867, tempo: 159.23 },
  ] },
  IQ: { surumler: [
      { dongu: "muzik/IQ-1-dongu.ogg", bas: 0.1, son: 32.47927, giris: "muzik/IQ-1-giris.ogg", girisSure: 5.2402, tempo: 163.21 },
      { dongu: "muzik/IQ-2-dongu.ogg", bas: 0.1, son: 31.61119, giris: "muzik/IQ-2-giris.ogg", girisSure: 5.4957, tempo: 83.63 },
  ] },
  IR: { surumler: [
      { dongu: "muzik/IR-1-dongu.ogg", bas: 0.1075, son: 28.83144, giris: "muzik/IR-1-giris.ogg", girisSure: 5.2403, tempo: 133.72 },
      { dongu: "muzik/IR-2-dongu.ogg", bas: 0.1125, son: 29.13779, giris: "muzik/IR-2-giris.ogg", girisSure: 5.0545, tempo: 123.74 },
  ] },
  IT: { surumler: [
      { dongu: "muzik/IT-1-dongu.ogg", bas: 0.1175, son: 31.98625, giris: "muzik/IT-1-giris.ogg", girisSure: 5.217, tempo: 149.92 },
      { dongu: "muzik/IT-2-dongu.ogg", bas: 0.1, son: 31.57158, giris: "muzik/IT-2-giris.ogg", girisSure: 5.3563, tempo: 144.32 },
  ] },
  JP: { surumler: [
      { dongu: "muzik/JP-1-dongu.ogg", bas: 0.1, son: 28.46729, giris: "muzik/JP-1-giris.ogg", girisSure: 5.4261, tempo: 128.0 },
      { dongu: "muzik/JP-2-dongu.ogg", bas: 0.1, son: 30.10604, giris: "muzik/JP-2-giris.ogg", girisSure: 5.426, tempo: 127.59 },
  ] },
  KE: { surumler: [
      { dongu: "muzik/KE-1-dongu.ogg", bas: 0.1, son: 27.99356, giris: "muzik/KE-1-giris.ogg", girisSure: 5.2403, tempo: 136.56 },
      { dongu: "muzik/KE-2-dongu.ogg", bas: 0.1075, son: 33.89096, giris: "muzik/KE-2-giris.ogg", girisSure: 5.2171, tempo: 135.1 },
  ] },
  KR: { surumler: [
      { dongu: "muzik/KR-1-dongu.ogg", bas: 0.1, son: 33.7754, giris: "muzik/KR-1-giris.ogg", girisSure: 5.2171, tempo: 149.89 },
      { dongu: "muzik/KR-2-dongu.ogg", bas: 0.1175, son: 27.32296, giris: "muzik/KR-2-giris.ogg", girisSure: 5.217, tempo: 150.21 },
  ] },
  MA: { surumler: [
      { dongu: "muzik/MA-1-dongu.ogg", bas: 0.1, son: 27.93763, giris: "muzik/MA-1-giris.ogg", girisSure: 5.3796, tempo: 129.36 },
      { dongu: "muzik/MA-2-dongu.ogg", bas: 0.1025, son: 27.85935, giris: "muzik/MA-2-giris.ogg", girisSure: 5.3563, tempo: 129.21 },
  ] },
  MG: { surumler: [
      { dongu: "muzik/MG-1-dongu.ogg", bas: 0.105, son: 33.988, giris: "muzik/MG-1-giris.ogg", girisSure: 5.426, tempo: 113.34 },
      { dongu: "muzik/MG-2-dongu.ogg", bas: 0.1025, son: 31.13873, giris: "muzik/MG-2-giris.ogg", girisSure: 5.3332, tempo: 116.01 },
  ] },
  MM: { surumler: [
      { dongu: "muzik/MM-1-dongu.ogg", bas: 0.105, son: 33.75121, giris: "muzik/MM-1-giris.ogg", girisSure: 5.4028, tempo: 142.76 },
      { dongu: "muzik/MM-2-dongu.ogg", bas: 0.1, son: 27.87523, giris: "muzik/MM-2-giris.ogg", girisSure: 5.1242, tempo: 138.45 },
  ] },
  MX: { surumler: [
      { dongu: "muzik/MX-1-dongu.ogg", bas: 0.105, son: 27.25098, giris: "muzik/MX-1-giris.ogg", girisSure: 5.3099, tempo: 88.49 },
      { dongu: "muzik/MX-2-dongu.ogg", bas: 0.1125, son: 29.16146, giris: "muzik/MX-2-giris.ogg", girisSure: 5.3332, tempo: 132.14 },
  ] },
  MY: { surumler: [
      { dongu: "muzik/MY-1-dongu.ogg", bas: 0.1125, son: 34.11394, giris: "muzik/MY-1-giris.ogg", girisSure: 5.2171, tempo: 120.01 },
      { dongu: "muzik/MY-2-dongu.ogg", bas: 0.1025, son: 30.40031, giris: "muzik/MY-2-giris.ogg", girisSure: 5.2403, tempo: 118.69 },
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
      { dongu: "muzik/PH-1-dongu.ogg", bas: 0.1025, son: 30.48092, giris: "muzik/PH-1-giris.ogg", girisSure: 4.9849, tempo: 110.98 },
      { dongu: "muzik/PH-2-dongu.ogg", bas: 0.1025, son: 33.8644, giris: "muzik/PH-2-giris.ogg", girisSure: 5.4492, tempo: 113.85 },
  ] },
  PK: { surumler: [
      { dongu: "muzik/PK-1-dongu.ogg", bas: 0.1, son: 30.17358, giris: "muzik/PK-1-giris.ogg", girisSure: 5.3796, tempo: 143.32 },
      { dongu: "muzik/PK-2-dongu.ogg", bas: 0.1, son: 30.94702, giris: "muzik/PK-2-giris.ogg", girisSure: 5.0777, tempo: 140.11 },
  ] },
  PL: { surumler: [
      { dongu: "muzik/PL-1-dongu.ogg", bas: 0.1, son: 28.24823, giris: "muzik/PL-1-giris.ogg", girisSure: 5.3332, tempo: 144.97 },
      { dongu: "muzik/PL-2-dongu.ogg", bas: 0.11, son: 27.98775, giris: "muzik/PL-2-giris.ogg", girisSure: 5.3099, tempo: 146.54 },
  ] },
  PS: { surumler: [
      { dongu: "muzik/PS-1-dongu.ogg", bas: 0.1025, son: 29.04158, giris: "muzik/PS-1-giris.ogg", girisSure: 5.3332, tempo: 116.01 },
      { dongu: "muzik/PS-2-dongu.ogg", bas: 0.1025, son: 29.12098, giris: "muzik/PS-2-giris.ogg", girisSure: 5.3563, tempo: 115.93 },
  ] },
  RU: { surumler: [
      { dongu: "muzik/RU-1-dongu.ogg", bas: 0.1025, son: 27.39077, giris: "muzik/RU-1-giris.ogg", girisSure: 5.3796, tempo: 157.91 },
      { dongu: "muzik/RU-2-dongu.ogg", bas: 0.1175, son: 28.6411, giris: "muzik/RU-2-giris.ogg", girisSure: 5.3332, tempo: 159.94 },
  ] },
  SA: { surumler: [
      { dongu: "muzik/SA-1-dongu.ogg", bas: 0.11, son: 28.67358, giris: "muzik/SA-1-giris.ogg", girisSure: 5.0313, tempo: 109.63 },
      { dongu: "muzik/SA-2-dongu.ogg", bas: 0.1075, son: 28.44854, giris: "muzik/SA-2-giris.ogg", girisSure: 5.0313, tempo: 110.04 },
  ] },
  SD: { surumler: [
      { dongu: "muzik/SD-1-dongu.ogg", bas: 0.1, son: 30.06217, giris: "muzik/SD-1-giris.ogg", girisSure: 5.2403, tempo: 103.89 },
      { dongu: "muzik/SD-2-dongu.ogg", bas: 0.1, son: 27.91056, giris: "muzik/SD-2-giris.ogg", girisSure: 5.2867, tempo: 103.07 },
  ] },
  TH: { surumler: [
      { dongu: "muzik/TH-1-dongu.ogg", bas: 0.1, son: 27.375, giris: "muzik/TH-1-giris.ogg", girisSure: 5.2867, tempo: 132.0 },
      { dongu: "muzik/TH-2-dongu.ogg", bas: 0.1, son: 27.4185, giris: "muzik/TH-2-giris.ogg", girisSure: 5.31, tempo: 131.76 },
  ] },
  TR: { surumler: [
      { dongu: "muzik/TR-1-dongu.ogg", bas: 0.1025, son: 27.9291, giris: "muzik/TR-1-giris.ogg", girisSure: 5.1241, tempo: 138.02 },
      { dongu: "muzik/TR-2-dongu.ogg", bas: 0.1, son: 31.41817, giris: "muzik/TR-2-giris.ogg", girisSure: 5.1242, tempo: 138.0 },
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
      { dongu: "muzik/UZ-1-dongu.ogg", bas: 0.1075, son: 27.20365, giris: "muzik/UZ-1-giris.ogg", girisSure: 5.4492, tempo: 71.0 },
      { dongu: "muzik/UZ-2-dongu.ogg", bas: 0.1175, son: 30.34608, giris: "muzik/UZ-2-giris.ogg", girisSure: 5.3796, tempo: 71.48 },
  ] },
  VN: { surumler: [
      { dongu: "muzik/VN-1-dongu.ogg", bas: 0.11, son: 29.83627, giris: "muzik/VN-1-giris.ogg", girisSure: 5.1009, tempo: 152.67 },
      { dongu: "muzik/VN-2-dongu.ogg", bas: 0.1, son: 31.67019, giris: "muzik/VN-2-giris.ogg", girisSure: 5.1474, tempo: 151.99 },
  ] },
  YE: { surumler: [
      { dongu: "muzik/YE-1-dongu.ogg", bas: 0.1, son: 30.47719, giris: "muzik/YE-1-giris.ogg", girisSure: 5.2402, tempo: 118.42 },
      { dongu: "muzik/YE-2-dongu.ogg", bas: 0.1, son: 30.47413, giris: "muzik/YE-2-giris.ogg", girisSure: 5.2635, tempo: 118.33 },
  ] },
  ZA: { surumler: [
      { dongu: "muzik/ZA-1-dongu.ogg", bas: 0.115, son: 28.71685, giris: "muzik/ZA-1-giris.ogg", girisSure: 5.217, tempo: 134.59 },
      { dongu: "muzik/ZA-2-dongu.ogg", bas: 0.1, son: 33.63035, giris: "muzik/ZA-2-giris.ogg", girisSure: 5.1706, tempo: 136.01 },
  ] },
};
