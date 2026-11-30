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
  AR: { dongu: "muzik/AR-dongu.ogg", bas: 0.1, son: 28.85854, giris: "muzik/AR-giris.ogg", girisSure: 5.4028, tempo: 100.03 },
  BD: { dongu: "muzik/BD-dongu.ogg", bas: 0.1, son: 30.93983, giris: "muzik/BD-giris.ogg", girisSure: 5.0777, tempo: 93.16 },
  BR: { dongu: "muzik/BR-dongu.ogg", bas: 0.1025, son: 31.32002, giris: "muzik/BR-giris.ogg", girisSure: 5.1474, tempo: 92.15 },
  CA: { dongu: "muzik/CA-dongu.ogg", bas: 0.1025, son: 27.22283, giris: "muzik/CA-giris.ogg", girisSure: 4.8919, tempo: 97.25 },
  CD: { surumler: [
      { dongu: "muzik/CD-1-dongu.ogg", bas: 0.1, son: 28.07394, giris: "muzik/CD-1-giris.ogg", girisSure: 5.1474, tempo: 137.36 },
      { dongu: "muzik/CD-2-dongu.ogg", bas: 0.1, son: 27.94615, giris: "muzik/CD-2-giris.ogg", girisSure: 5.1242, tempo: 137.52 },
  ] },
  CI: { surumler: [
      { dongu: "muzik/CI-1-dongu.ogg", bas: 0.1025, son: 27.30552, giris: "muzik/CI-1-giris.ogg", girisSure: 5.2171, tempo: 150.18 },
      { dongu: "muzik/CI-2-dongu.ogg", bas: 0.1025, son: 30.87438, giris: "muzik/CI-2-giris.ogg", girisSure: 5.1242, tempo: 155.78 },
  ] },
  CN: { dongu: "muzik/CN-dongu.ogg", bas: 0.1025, son: 32.38312, giris: "muzik/CN-giris.ogg", girisSure: 5.217, tempo: 89.61 },
  CO: { dongu: "muzik/CO-dongu.ogg", bas: 0.1, son: 27.93073, giris: "muzik/CO-giris.ogg", girisSure: 4.9152, tempo: 96.22 },
  DE: { dongu: "muzik/DE-dongu.ogg", bas: 0.1, son: 30.0971, giris: "muzik/DE-giris.ogg", girisSure: 4.9617, tempo: 95.64 },
  DZ: { dongu: "muzik/DZ-dongu.ogg", bas: 0.1025, son: 30.15456, giris: "muzik/DZ-giris.ogg", girisSure: 4.9849, tempo: 95.84 },
  EG: { dongu: "muzik/EG-dongu.ogg", bas: 0.1025, son: 31.3299, giris: "muzik/EG-giris.ogg", girisSure: 5.4028, tempo: 100.0 },
  ES: { dongu: "muzik/ES-dongu.ogg", bas: 0.11, son: 28.02852, giris: "muzik/ES-giris.ogg", girisSure: 5.2402, tempo: 103.75 },
  ET: { surumler: [
      { dongu: "muzik/ET-1-dongu.ogg", bas: 0.1, son: 28.56117, giris: "muzik/ET-1-giris.ogg", girisSure: 5.1474, tempo: 75.87 },
      { dongu: "muzik/ET-2-dongu.ogg", bas: 0.1175, son: 28.9175, giris: "muzik/ET-2-giris.ogg", girisSure: 5.2171, tempo: 150.28 },
  ] },
  FR: { surumler: [
      { dongu: "muzik/FR-1-dongu.ogg", bas: 0.105, son: 33.21627, giris: "muzik/FR-1-giris.ogg", girisSure: 5.3332, tempo: 145.03 },
      { dongu: "muzik/FR-2-dongu.ogg", bas: 0.105, son: 28.49231, giris: "muzik/FR-2-giris.ogg", girisSure: 5.3331, tempo: 143.97 },
  ] },
  GB: { dongu: "muzik/GB-dongu.ogg", bas: 0.1025, son: 32.99615, giris: "muzik/GB-giris.ogg", girisSure: 5.0081, tempo: 94.21 },
  GH: { surumler: [
      { dongu: "muzik/GH-1-dongu.ogg", bas: 0.1, son: 29.62577, giris: "muzik/GH-1-giris.ogg", girisSure: 5.1474, tempo: 121.84 },
      { dongu: "muzik/GH-2-dongu.ogg", bas: 0.1, son: 31.04215, giris: "muzik/GH-2-giris.ogg", girisSure: 5.0545, tempo: 124.26 },
  ] },
  ID: { dongu: "muzik/ID-dongu.ogg", bas: 0.1, son: 31.74335, giris: "muzik/ID-giris.ogg", girisSure: 5.1474, tempo: 90.99 },
  IN: { dongu: "muzik/IN-dongu.ogg", bas: 0.1, son: 28.93017, giris: "muzik/IN-giris.ogg", girisSure: 5.426, tempo: 99.63 },
  IQ: { dongu: "muzik/IQ-dongu.ogg", bas: 0.1, son: 30.20033, giris: "muzik/IQ-giris.ogg", girisSure: 4.7062, tempo: 95.92 },
  IR: { surumler: [
      { dongu: "muzik/IR-1-dongu.ogg", bas: 0.1075, son: 28.83144, giris: "muzik/IR-1-giris.ogg", girisSure: 5.2403, tempo: 133.72 },
      { dongu: "muzik/IR-2-dongu.ogg", bas: 0.1125, son: 29.13779, giris: "muzik/IR-2-giris.ogg", girisSure: 5.0545, tempo: 123.74 },
  ] },
  IT: { dongu: "muzik/IT-dongu.ogg", bas: 0.1, son: 28.33963, giris: "muzik/IT-giris.ogg", girisSure: 5.0777, tempo: 93.25 },
  JP: { dongu: "muzik/JP-dongu.ogg", bas: 0.1025, son: 27.4285, giris: "muzik/JP-giris.ogg", girisSure: 4.9384, tempo: 96.84 },
  KE: { surumler: [
      { dongu: "muzik/KE-1-dongu.ogg", bas: 0.1, son: 27.99356, giris: "muzik/KE-1-giris.ogg", girisSure: 5.2403, tempo: 136.56 },
      { dongu: "muzik/KE-2-dongu.ogg", bas: 0.1075, son: 33.89096, giris: "muzik/KE-2-giris.ogg", girisSure: 5.2171, tempo: 135.1 },
  ] },
  KR: { dongu: "muzik/KR-dongu.ogg", bas: 0.1, son: 27.58829, giris: "muzik/KR-giris.ogg", girisSure: 5.2867, tempo: 175.05 },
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
  MX: { dongu: "muzik/MX-dongu.ogg", bas: 0.105, son: 29.40762, giris: "muzik/MX-giris.ogg", girisSure: 5.3564, tempo: 130.73 },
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
  PH: { dongu: "muzik/PH-dongu.ogg", bas: 0.1, son: 33.47681, giris: "muzik/PH-giris.ogg", girisSure: 5.0777, tempo: 93.48 },
  PK: { surumler: [
      { dongu: "muzik/PK-1-dongu.ogg", bas: 0.1, son: 30.17358, giris: "muzik/PK-1-giris.ogg", girisSure: 5.3796, tempo: 143.32 },
      { dongu: "muzik/PK-2-dongu.ogg", bas: 0.1, son: 30.94702, giris: "muzik/PK-2-giris.ogg", girisSure: 5.0777, tempo: 140.11 },
  ] },
  PL: { dongu: "muzik/PL-dongu.ogg", bas: 0.1, son: 27.36954, giris: "muzik/PL-giris.ogg", girisSure: 5.1939, tempo: 105.51 },
  PS: { dongu: "muzik/PS-dongu.ogg", bas: 0.1, son: 27.74477, giris: "muzik/PS-giris.ogg", girisSure: 5.2403, tempo: 104.19 },
  RU: { dongu: "muzik/RU-dongu.ogg", bas: 0.1, son: 33.69635, giris: "muzik/RU-giris.ogg", girisSure: 5.4028, tempo: 100.01 },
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
  TR: { dongu: "muzik/TR-dongu.ogg", bas: 0.1175, son: 30.66446, giris: "muzik/TR-giris.ogg", girisSure: 5.0313, tempo: 110.0 },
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
  UZ: { dongu: "muzik/UZ-dongu.ogg", bas: 0.1, son: 27.93812, giris: "muzik/UZ-giris.ogg", girisSure: 5.4028, tempo: 129.28 },
  VN: { dongu: "muzik/VN-dongu.ogg", bas: 0.105, son: 28.32573, giris: "muzik/VN-giris.ogg", girisSure: 5.3099, tempo: 102.11 },
  YE: { surumler: [
      { dongu: "muzik/YE-1-dongu.ogg", bas: 0.1, son: 30.47719, giris: "muzik/YE-1-giris.ogg", girisSure: 5.2402, tempo: 118.42 },
      { dongu: "muzik/YE-2-dongu.ogg", bas: 0.1, son: 30.47413, giris: "muzik/YE-2-giris.ogg", girisSure: 5.2635, tempo: 118.33 },
  ] },
  ZA: { surumler: [
      { dongu: "muzik/ZA-1-dongu.ogg", bas: 0.115, son: 28.71685, giris: "muzik/ZA-1-giris.ogg", girisSure: 5.217, tempo: 134.59 },
      { dongu: "muzik/ZA-2-dongu.ogg", bas: 0.1, son: 33.63035, giris: "muzik/ZA-2-giris.ogg", girisSure: 5.1706, tempo: 136.01 },
  ] },
};
