/* ============================================================
   HAYALET AVCILARI — ZENGİN SENTEZ SES EFEKTLERİ (3.20.0)
   İnce bip seslerinin yerine oyun kalitesinde, sentezlenmiş efektler.
   Ses dosyası yok: her efekt bir kez OfflineAudioContext ile AudioBuffer'a
   render edilir, önbelleğe alınır ve çalınır. Kayıtlı hayalet sesleri
   (audio.smallGhost / audio.bigGhost) DEĞİŞTİRİLMEZ; onlara dokunulmaz.
   game.js'ten SONRA yüklenir; `audio` globaline yeni metotlar ekler.
   3.21: efektlerin ElevenLabs dosyaları (sfx/oyun/) önce çalınır, sentez yedek kalır. Sınama: test/ses-sentez.test.mjs, test/sfx2.test.mjs.
   ============================================================ */

(function () {
  "use strict";

  const SS_SR = 44100;          // render örnekleme hızı (bellek için sabit)
  const SS_MAKS_SES = 10;       // aynı anda en çok ses
  const SS_TEPE = 0.7;          // her tamponun tepe genliği (0.3..0.9 arası)
  const SS_FADE = 0.002;        // baş/son 2 ms yumuşatma
  const ONCELIK = new Set(["win", "lose", "levelUp", "boss", "pickup", "gem", "emerald", "bomba", "bombaDus", "aracInfilak", "aracAtis", "tankTop", "tankPatlama"]); // ses sınırını aşabilenler (toplama sesleri ateş arasında düşmesin, 2 Aralık 2026; SFX3: 12-14 balon bombası sınıra takılmasın, ama MAKS_AYNI ile sınırlı)
  const BOSLUK = { aracAtis: 150, aracVurus: 60, tankTop: 150, tankPatlama: 90, atisSu: 120, atisIsik: 90, atisBalon: 200, atisPlazma: 150, atisKure: 150, atisYumruk: 200, yumrukVurus: 150, isinUv: 150, isinEmme: 150, // SES6: araç silahlarının kendi sesleri
    aracAlarm: 400, hit: 35, kill: 60, pickup: 120, zirh: 45, zirhDus: 80, kalkanVurus1: 70, kalkanVurus2: 70, kalkanVurus3: 70, kalkanVurus4: 70, kalkanKirilma: 150, bomba: 90,
    bombaDus: 120, hAtis: 70, bossAtis: 90, firlat: 80, buyu: 80, yuvarlan: 150, fitil: 150,
    damage: 80, gem: 40, emerald: 60, heart: 100, guc: 150, buz: 150, simsek: 120, kasirga: 400, roket: 120, sifa: 150, gorunmez: 150,
    yildiz: 50, su: 70, kopru: 150, timsahCik: 150, timsahIsir: 100, gok: 500,
    tavaVur: 150, timsahViyak: 200, camKir: 90, // CAM1
    botOl: 300, minyonOl: 70, // BTS1: yardımcı bot ve boss minyonu ölüm sesleri
    bossDuz: 90, bossBum: 150, bossKanca: 150, bossVurus: 150, bossYelpaze: 150, bossHalka: 150, bossAtilis: 150, bossMeteor: 600, bossSarmal: 150, bossKalkan: 150, // BSS1: boss vuruş efektleri (meteor yağmurunda her düşüş değil, ~0,6 sn'de bir)
    bossDuzNida: 5000, bossBumNida: 400, bossKancaNida: 400, bossVurusNida: 400, bossYelpazeNida: 400, bossHalkaNida: 400, bossAtilisNida: 400, bossMeteorNida: 400, bossSarmalNida: 400, bossKalkanNida: 400, // BSS1: boss nidaları (düz atışta seyrek: 5 sn'de bir)
    superEnerji: 150, superYildirim: 250, superYay: 150, superOk: 250, superKristal: 150, superKristalYagmur: 250, superSekme: 150, superSekmeBuyuk: 250, superSok: 150, superSokBuyuk: 250, superPatla: 150, superPatlaBuyuk: 250 };  // SFX4: yeni çok sürümlü efektler için de ara  // efekt başına en az ara (ms); SFX3: kalabalıkta aynı ses üst üste binmesin
  const MAKS_AYNI = { fire: 5, fireBaloncuk: 5, fireLazer: 5, fireYesil: 5, firePompali: 5, fireBazuka: 6, fireKinkin: 5, fireVeryi: 5, fireKornet: 5, fireMark: 5, fireKent: 5, firePonko: 5, fireGul: 5, fireRani: 5, fireBeti: 5, fireFanatik: 5, fireSilsen: 5, fireSercin: 5, fireYildiz: 5, fireEjder: 5, fireGokkusagi: 5, bombaDus: 3, bomba: 4, simsek: 3, buz: 3, roket: 4, guc: 3, kasirga: 2, gok: 2, sifa: 2, gorunmez: 2, kalkanVurus1: 2, kalkanVurus2: 2, kalkanVurus3: 2, kalkanVurus4: 2, kalkanKirilma: 2, atisIsik: 3, atisSu: 3, isinUv: 2, isinEmme: 2, atisPlazma: 3, atisKure: 3, atisBalon: 3, yumrukVurus: 2, timsahCik: 2, kopru: 2, su: 4, gem: 6, emerald: 4, heart: 3, yildiz: 5, damage: 3 };              // SFX3: aynı efektten aynı anda en çok (düşüş ıslığı 3)
  // SFX3: perde (playbackRate) aralıkları: kalın ↔ ince. Aralık, çağrıda ikinci bağımsız değişkenle ([en, en]) değiştirilebilir.
  const PERDE = { atisSu: [0.92, 1.08], atisIsik: [0.92, 1.08], atisBalon: [0.92, 1.1], atisPlazma: [0.92, 1.08], atisKure: [0.93, 1.07], atisYumruk: [0.92, 1.08], yumrukVurus: [0.9, 1.1], isinUv: [0.95, 1.05], isinEmme: [0.95, 1.05], // SES6
    bomba: [0.72, 1.35], bombaDus: [0.78, 1.32], hAtis: [0.88, 1.12], bossAtis: [0.88, 1.12],
    // BSS1 (kullanıcı 9 Aralık 2026, dinleme tablosunda her vuruşa bir perde seçti; efekt ve nida aynı perdede): Tiz = 2^(3/12) ≈ 1,19
    // (düz atış, yelpaze), Pes = 2^(-3/12) ≈ 0,84 (ötekiler); tonlar bu perdenin ±%4'ünde döner
    bossDuz: [1.14, 1.24], bossDuzNida: [1.14, 1.24], bossBum: [0.81, 0.88], bossBumNida: [0.81, 0.88], bossKanca: [0.81, 0.88], bossKancaNida: [0.81, 0.88], bossVurus: [0.81, 0.88], bossVurusNida: [0.81, 0.88], bossYelpaze: [1.14, 1.24], bossYelpazeNida: [1.14, 1.24],
    bossHalka: [0.81, 0.88], bossHalkaNida: [0.81, 0.88], bossAtilis: [0.81, 0.88], bossAtilisNida: [0.81, 0.88], bossMeteor: [0.81, 0.88], bossMeteorNida: [0.81, 0.88], bossSarmal: [0.81, 0.88], bossSarmalNida: [0.81, 0.88], bossKalkan: [0.81, 0.88], bossKalkanNida: [0.81, 0.88],
    firlat: [0.88, 1.12], buyu: [0.88, 1.12], yuvarlan: [0.88, 1.12], fitil: [0.88, 1.12], pickup: [0.93, 1.07], // SLS4: tek altın sesi, çeşitlilik tondan
    // SFX4: atışlar ve vuruşlar ±%10-12, ödül sesleri ±%5, büyük güçler ±%15
    fire: [0.89, 1.11], fireKinkin: [0.92, 1.08], fireVeryi: [0.92, 1.08], fireKornet: [0.92, 1.08], fireMark: [0.92, 1.08], fireKent: [0.92, 1.08],
    firePonko: [0.92, 1.08], fireGul: [0.92, 1.08], fireRani: [0.92, 1.08], fireBeti: [0.92, 1.08], fireFanatik: [0.92, 1.08], fireSilsen: [0.92, 1.08],
    fireSercin: [0.92, 1.08], fireYildiz: [0.92, 1.08], fireEjder: [0.92, 1.08], fireGokkusagi: [0.92, 1.08], // SLS1: her silahın kendi 10 sürümü var; perde oynaması dar (tını bozulmaz)
    fireBaloncuk: [0.89, 1.11], fireLazer: [0.89, 1.11], fireYesil: [0.89, 1.11], firePompali: [0.89, 1.11], fireBazuka: [0.88, 1.12],
    hit: [0.9, 1.1], kill: [0.96, 1.04], // SLS4: hit tek sürüm (üretilmiş yumuşak "pok"), perde ±%10 // SES5: vuruş/yok etme perdesi dar (geniş perde tuhaf tını veriyordu)
    damage: [0.9, 1.1], zirh: [0.94, 1.06], zirhDus: [0.94, 1.06], /* ZRH1: zırh tek kayıt, ton ±1 yarım ton */ kalkanVurus1: [0.94, 1.06], kalkanVurus2: [0.94, 1.06], kalkanVurus3: [0.94, 1.06], kalkanVurus4: [0.94, 1.06], kalkanKirilma: [0.95, 1.05], timsahIsir: [0.9, 1.1],
    gem: [0.95, 1.05], emerald: [0.95, 1.05], heart: [0.95, 1.05], yildiz: [0.95, 1.05],
    simsek: [0.85, 1.15], kasirga: [0.85, 1.15], buz: [0.85, 1.15], roket: [0.85, 1.15], gok: [0.85, 1.15],
    guc: [0.9, 1.1], sifa: [0.93, 1.07], gorunmez: [0.93, 1.07], su: [0.9, 1.1], kopru: [0.9, 1.1], timsahCik: [0.9, 1.1],
    tavaVur: [0.92, 1.08], timsahViyak: [0.9, 1.12], camKir: [0.90, 1.12], // CAM1
    botOl: [0.95, 1.06], minyonOl: [0.9, 1.14] }; // BTS1
  // SLS3: tek sürüme inen atışlarda perde aralığı tanımsız olanlar (varsayılan ±%3 çeşitlilik vermezdi)
  Object.assign(PERDE, { aracAtis: [0.92, 1.08], tankTop: [0.92, 1.08], superYay: [0.9, 1.1], superOk: [0.9, 1.1], superSekme: [0.9, 1.1],
    superSok: [0.9, 1.1], superPatla: [0.9, 1.1] });
  Object.assign(PERDE, { fireBumerang: [0.92, 1.08], firePervane: [0.92, 1.08], fireTestere: [0.92, 1.08], bumerangYakala: [0.94, 1.08], pervaneSek: [0.95, 1.15], testereDon: [0.94, 1.08] }); // BMR1
  Object.assign(MAKS_AYNI, { fireBumerang: 5, firePervane: 5, fireTestere: 5, bumerangYakala: 2, pervaneSek: 3, testereDon: 2 });
  const perdeDurum = Object.create(null);                   // ad -> { u: 0..1 konum, yon: ±1 }
  const aktifSay = Object.create(null);                     // ad -> çalan ses sayısı

  const SES_TARIFLERI = Object.create(null); // ad -> { sure, kategori, uret(b, sure) }
  const tamponlar = Object.create(null);      // ad -> AudioBuffer
  const sonZaman = Object.create(null);       // ad -> son çalma (performance.now)
  const ESKI = Object.create(null);           // ad -> dosya yüklenmeden önceki yöntem
  let anaZincir = null;
  let sesSayaci = 0;
  let sira = null;        // render sırası
  let siraNo = 0;
  let basladi = false;

  // ---------- çevrimdışı ses kurma yardımcıları ----------
  // Tek bir osilatör katmanı: frekans ve filtre zarfları, yumuşak atak, üstel sönüm
  function nota(b, o) {
    const t0 = o.t0 || 0, sure = o.sure;
    const osc = b.createOscillator();
    osc.type = o.tur || "sine";
    const f0 = o.f0 == null ? 440 : o.f0;
    osc.frequency.setValueAtTime(f0, t0);
    if (o.f1 != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + sure);
    if (o.detune) osc.detune.setValueAtTime(o.detune, t0);
    const g = b.createGain();
    const tepe = o.gain == null ? 0.3 : o.gain;
    const atak = Math.min(o.atak == null ? 0.005 : o.atak, sure * 0.5);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, tepe), t0 + atak);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    let dugum = osc;
    if (o.filtre) dugum = filtre(b, dugum, o, t0, sure);
    dugum.connect(g);
    let cikis = g;
    if (o.boz) { const ws = bozDugumu(b, o.boz); g.connect(ws); cikis = ws; }
    cikis.connect(b.destination);
    osc.start(t0);
    osc.stop(t0 + sure + 0.02);
  }

  function filtre(b, kaynak, o, t0, sure) {
    const f = b.createBiquadFilter();
    f.type = o.filtre || "bandpass";
    f.frequency.setValueAtTime(Math.max(40, o.ff || 800), t0);
    if (o.ff1 != null) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.ff1), t0 + sure);
    f.Q.value = o.q == null ? 1 : o.q;
    kaynak.connect(f);
    return f;
  }

  // Filtreli gürültü katmanı; yumusak: alçak geçirenli (pürüzsüz) gürültü
  function gurultu(b, o) {
    const t0 = o.t0 || 0, sure = o.sure;
    const len = Math.max(1, Math.floor(SS_SR * sure));
    const buf = b.createBuffer(1, len, SS_SR);
    const ch = buf.getChannelData(0);
    let son = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      son = o.yumusak ? son * 0.86 + w * 0.14 : w;
      ch[i] = son;
    }
    const src = b.createBufferSource();
    src.buffer = buf;
    let dugum = src;
    dugum = filtre(b, dugum, o, t0, sure);
    const g = b.createGain();
    const tepe = o.gain == null ? 0.2 : o.gain;
    const atak = Math.min(o.atak == null ? 0.004 : o.atak, sure * 0.4);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, tepe), t0 + atak);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    dugum.connect(g);
    let cikis = g;
    if (o.boz) { const ws = bozDugumu(b, o.boz); g.connect(ws); cikis = ws; }
    cikis.connect(b.destination);
    src.start(t0);
    src.stop(t0 + sure + 0.02);
  }

  // Yumuşak doyum (hafif bozulma) eğrisi
  function bozDugumu(b, miktar) {
    const ws = b.createWaveShaper();
    const n = 1024, egr = new Float32Array(n);
    const k = Math.max(0.1, miktar) * 50;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      egr[i] = Math.tanh(x * k) / Math.tanh(k);
    }
    ws.curve = egr;
    ws.oversample = "2x";
    return ws;
  }

  function tanim(ad, sure, kategori, uret) { SES_TARIFLERI[ad] = { sure, kategori, uret }; }

  // ---------- arayüz ve temel çatışma sesleri ----------
  tanim("click", 0.04, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 1500, f1: 900, sure: 0.04, gain: 0.25, atak: 0.002 });
    gurultu(b, { filtre: "highpass", ff: 3200, sure: 0.012, gain: 0.06 });
  });

  tanim("toast", 0.12, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 880, sure: 0.12, gain: 0.22, atak: 0.004 });
    nota(b, { tur: "sine", f0: 1320, sure: 0.10, gain: 0.12, t0: 0.01, atak: 0.004 });
  });

  tanim("fire", 0.09, "fire", (b) => {
    nota(b, { tur: "triangle", f0: 900, f1: 360, sure: 0.09, gain: 0.30 });
    nota(b, { tur: "sine", f0: 600, f1: 200, sure: 0.07, gain: 0.12 });
    gurultu(b, { filtre: "bandpass", ff: 2500, ff1: 800, q: 0.8, sure: 0.035, gain: 0.08 });
  });

  tanim("fireBaloncuk", 0.10, "fire", (b) => {
    nota(b, { tur: "sine", f0: 480, f1: 920, sure: 0.09, gain: 0.30 });
    nota(b, { tur: "sine", f0: 720, f1: 1200, sure: 0.07, gain: 0.12, t0: 0.005 });
    gurultu(b, { filtre: "bandpass", ff: 1400, q: 1.2, sure: 0.02, gain: 0.05 });
  });

  tanim("fireLazer", 0.12, "fire", (b) => {
    nota(b, { tur: "sawtooth", f0: 2200, f1: 420, sure: 0.12, gain: 0.22, filtre: "highpass", ff: 700 });
    nota(b, { tur: "square", f0: 1600, f1: 260, sure: 0.12, gain: 0.11, boz: 0.25 });
    gurultu(b, { filtre: "highpass", ff: 3200, sure: 0.05, gain: 0.06 });
  });

  tanim("fireYesil", 0.14, "fire", (b) => {
    nota(b, { tur: "triangle", f0: 820, f1: 340, sure: 0.07, gain: 0.26 });
    nota(b, { tur: "triangle", f0: 820, f1: 340, sure: 0.07, gain: 0.26, t0: 0.045 });
    gurultu(b, { filtre: "bandpass", ff: 2200, ff1: 900, sure: 0.03, gain: 0.06 });
  });

  tanim("firePompali", 0.16, "fire", (b) => {
    gurultu(b, { filtre: "lowpass", ff: 1800, ff1: 200, sure: 0.14, gain: 0.30, boz: 0.2 });
    nota(b, { tur: "sine", f0: 150, f1: 45, sure: 0.16, gain: 0.35 });
    nota(b, { tur: "square", f0: 300, f1: 120, sure: 0.06, gain: 0.11 });
  });

  tanim("fireBazuka", 0.28, "fire", (b) => {
    nota(b, { tur: "sine", f0: 100, f1: 35, sure: 0.28, gain: 0.40 });
    nota(b, { tur: "triangle", f0: 160, f1: 50, sure: 0.22, gain: 0.18, filtre: "lowpass", ff: 600 });
    gurultu(b, { filtre: "lowpass", ff: 500, ff1: 60, sure: 0.24, gain: 0.24, yumusak: true, boz: 0.2 });
  });

  // SLS1: her silahın kendi sentez yedeği (ElevenLabs dosyaları yüklenene dek ya da yüklenemezse); yumuşak, tonal, gürültüsüz
  const SILAH_YEDEK = {   // ad: [dalga, f0, f1, süre]
    fireKinkin: ["sine", 900, 420, 0.12], fireVeryi: ["sine", 180, 70, 0.18], fireKornet: ["sine", 1568, 1320, 0.20],
    fireMark: ["triangle", 520, 300, 0.10], fireKent: ["triangle", 1100, 700, 0.08], firePonko: ["triangle", 380, 150, 0.09],
    fireGul: ["sine", 440, 400, 0.20], fireRani: ["sine", 300, 700, 0.08], fireBeti: ["sine", 1318, 1760, 0.12],
    fireFanatik: ["triangle", 700, 520, 0.07], fireSilsen: ["sine", 988, 1318, 0.14], fireSercin: ["sine", 1175, 1568, 0.12],
    fireYildiz: ["sine", 1319, 1760, 0.16], fireEjder: ["sine", 140, 60, 0.22], fireGokkusagi: ["sine", 520, 1568, 0.18],
  };
  for (const ad of Object.keys(SILAH_YEDEK)) {
    const [tur, f0, f1, sure] = SILAH_YEDEK[ad];
    tanim(ad, sure, "fire", (b) => {
      nota(b, { tur, f0, f1, sure, gain: 0.30, atak: 0.006 });
      nota(b, { tur: "sine", f0: f0 * 1.5, f1: f1 * 1.5, sure: sure * 0.7, gain: 0.10, t0: 0.004, atak: 0.006 });
    });
  }

  tanim("hit", 0.08, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 190, f1: 70, sure: 0.08, gain: 0.40 });
    nota(b, { tur: "square", f0: 420, f1: 200, sure: 0.025, gain: 0.11 });
    gurultu(b, { filtre: "lowpass", ff: 1300, sure: 0.03, gain: 0.12 });
  });

  tanim("kill", 0.25, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 520, f1: 1250, sure: 0.22, gain: 0.22 });
    [0.06, 0.12, 0.18].forEach((t0, i) => {
      nota(b, { tur: "sine", f0: 1200 + i * 400, sure: 0.12, gain: 0.10, t0 });
    });
    gurultu(b, { filtre: "bandpass", ff: 2500, sure: 0.08, gain: 0.06 });
  });

  // ZIR2: zırhlı hayalete vuruş çıngısı (dosya yüklenmezse yedek): metalik, uyumsuz üst sesler; kısa ve neşeli
  tanim("zirh", 0.30, "sfx", (b) => {
    nota(b, { tur: "square", f0: 900, f1: 600, sure: 0.025, gain: 0.12 });
    [[1180, 0.30, 0.20], [1830, 0.22, 0.12], [2740, 0.14, 0.08], [3560, 0.09, 0.05]].forEach(([f, sure, gain]) => {
      nota(b, { tur: "sine", f0: f, sure, gain });
    });
    gurultu(b, { filtre: "highpass", ff: 3500, sure: 0.04, gain: 0.07 });
  });

  // ZIR2: zırh parçası kopup düşerken: çatırtı, tok metal ve sekme şangırtısı
  tanim("zirhDus", 0.45, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 2200, q: 0.8, sure: 0.05, gain: 0.16 });
    nota(b, { tur: "triangle", f0: 420, f1: 300, sure: 0.12, gain: 0.20 });
    [[0.00, 1250], [0.12, 1760], [0.21, 1480], [0.31, 2100]].forEach(([t0, f]) => {
      nota(b, { tur: "sine", f0: f, sure: 0.14, gain: 0.11, t0 });
      gurultu(b, { filtre: "highpass", ff: 3000, sure: 0.02, gain: 0.05, t0 });
    });
  });

  tanim("boss", 0.70, "ghost", (b) => {
    nota(b, { tur: "sawtooth", f0: 82, f1: 56, sure: 0.70, gain: 0.28, detune: -8,
      filtre: "lowpass", ff: 500, ff1: 180, q: 4 });
    nota(b, { tur: "sawtooth", f0: 86, f1: 60, sure: 0.70, gain: 0.24, detune: 8,
      filtre: "lowpass", ff: 520, ff1: 190, q: 4 });
    gurultu(b, { filtre: "lowpass", ff: 700, ff1: 120, sure: 0.70, gain: 0.14, yumusak: true, boz: 0.15 });
  });

  tanim("bossDie", 1.20, "ghost", (b) => {
    nota(b, { tur: "sawtooth", f0: 420, f1: 45, sure: 0.55, gain: 0.30,
      filtre: "lowpass", ff: 2000, ff1: 150, boz: 0.3 });
    gurultu(b, { filtre: "lowpass", ff: 1200, ff1: 80, sure: 0.50, gain: 0.24, yumusak: true });
    [523, 659, 784, 1047].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: i === 3 ? 0.25 : 0.14, gain: 0.15, t0: 0.64 + i * 0.09 });
    });
  });

  // ---------- ödül, mağaza ve kutlama sesleri ----------
  tanim("damage", 0.30, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 320, f1: 90, sure: 0.30, gain: 0.30, filtre: "lowpass", ff: 900 });
    nota(b, { tur: "sine", f0: 90, f1: 55, sure: 0.18, gain: 0.24 });
    gurultu(b, { filtre: "lowpass", ff: 700, sure: 0.08, gain: 0.10, yumusak: true });
  });

  tanim("pickup", 0.15, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 1200, sure: 0.15, gain: 0.22 });
    nota(b, { tur: "sine", f0: 1800, sure: 0.12, gain: 0.12, t0: 0.005 });
    nota(b, { tur: "sine", f0: 2400, sure: 0.08, gain: 0.05, t0: 0.01 });
  });

  tanim("gem", 0.35, "sfx", (b) => {
    [1200, 1500, 1800, 2400].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: 0.20, gain: 0.11, t0: i * 0.055 });
    });
    gurultu(b, { filtre: "highpass", ff: 4000, sure: 0.12, gain: 0.04 });
  });

  tanim("emerald", 0.40, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 600, f1: 2400, sure: 0.35, gain: 0.15, atak: 0.02 });
    [1600, 2000, 2600, 3200].forEach((f, i) => {
      nota(b, { tur: "sine", f0: f, sure: 0.14, gain: 0.06, t0: 0.10 + i * 0.075 });
    });
  });

  tanim("buy", 0.30, "sfx", (b) => {
    gurultu(b, { filtre: "highpass", ff: 3500, sure: 0.03, gain: 0.08 });
    nota(b, { tur: "triangle", f0: 1700, sure: 0.08, gain: 0.16 });
    nota(b, { tur: "triangle", f0: 2400, sure: 0.18, gain: 0.18, t0: 0.08 });
    nota(b, { tur: "sine", f0: 1200, sure: 0.10, gain: 0.08, t0: 0.08 });
  });

  tanim("unlock", 0.60, "sfx", (b) => {
    [660, 880, 1175, 1568].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: i === 3 ? 0.28 : 0.16, gain: 0.15, t0: i * 0.09 });
    });
  });

  tanim("heart", 0.60, "sfx", (b) => {
    [523, 659, 784, 1047].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: i === 3 ? 0.30 : 0.18, gain: 0.17, t0: i * 0.08 });
    });
  });

  tanim("levelUp", 0.90, "sfx", (b) => {
    [523, 659, 784, 1047].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: i === 3 ? 0.32 : 0.16, gain: 0.17, t0: i * 0.10 });
    });
    [1568, 2093].forEach((f, i) => {
      nota(b, { tur: "sine", f0: f, sure: 0.18, gain: 0.07, t0: 0.52 + i * 0.10 });
    });
  });

  tanim("win", 1.60, "sfx", (b) => {
    [523, 659, 784].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: 0.28, gain: 0.17, t0: i * 0.12 });
    });
    [523, 659, 784, 1047].forEach((f) => {
      nota(b, { tur: "triangle", f0: f, sure: 0.95, gain: 0.10, t0: 0.48, atak: 0.02 });
    });
    [1568, 2093].forEach((f, i) => {
      nota(b, { tur: "sine", f0: f, sure: 0.25, gain: 0.06, t0: 0.75 + i * 0.12 });
    });
  });

  tanim("lose", 1.40, "sfx", (b) => {
    nota(b, { tur: "sawtooth", f0: 440, f1: 220, sure: 0.35, gain: 0.22,
      filtre: "lowpass", ff: 1200, ff1: 300, q: 6, boz: 0.15 });
    nota(b, { tur: "sawtooth", f0: 330, f1: 110, sure: 0.90, gain: 0.22, t0: 0.30,
      filtre: "lowpass", ff: 1000, ff1: 200, q: 7, boz: 0.15 });
    nota(b, { tur: "sine", f0: 220, f1: 55, sure: 0.90, gain: 0.10, t0: 0.30 });
  });

  // ---------- güçlendirmeler, silahlar ve çevre sesleri ----------
  tanim("guc", 0.70, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 400, ff1: 2500, q: 1.4, sure: 0.65, gain: 0.18, yumusak: true });
    nota(b, { tur: "sine", f0: 300, f1: 1200, sure: 0.60, gain: 0.12, atak: 0.05 });
    [800, 1200, 1600].forEach((f, i) => {
      nota(b, { tur: "sine", f0: f, sure: 0.20, gain: 0.07, t0: 0.25 + i * 0.10 });
    });
  });

  tanim("bomba", 0.90, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 70, f1: 30, sure: 0.80, gain: 0.40 });
    gurultu(b, { filtre: "lowpass", ff: 900, ff1: 80, sure: 0.80, gain: 0.30, yumusak: true, boz: 0.3 });
    gurultu(b, { filtre: "highpass", ff: 2600, sure: 0.06, gain: 0.12 });
  });

  tanim("buz", 0.70, "sfx", (b) => {
    [0, 0.06, 0.13, 0.21].forEach((t0, i) => {
      gurultu(b, { filtre: "highpass", ff: 3200 + i * 400, sure: 0.05, gain: 0.08, t0 });
    });
    nota(b, { tur: "sine", f0: 2200, f1: 3000, sure: 0.50, gain: 0.11, atak: 0.01 });
    [2600, 3200].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: 0.25, gain: 0.08, t0: 0.20 + i * 0.10 });
    });
  });

  tanim("simsek", 0.50, "sfx", (b) => {
    nota(b, { tur: "sawtooth", f0: 3500, f1: 400, sure: 0.30, gain: 0.20,
      filtre: "highpass", ff: 600, boz: 0.4 });
    gurultu(b, { filtre: "highpass", ff: 2600, sure: 0.30, gain: 0.15 });
    nota(b, { tur: "square", f0: 800, f1: 200, sure: 0.15, gain: 0.10 });
  });

  tanim("kasirga", 1.50, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 300, ff1: 900, q: 1.1, sure: 1.40, gain: 0.16, yumusak: true });
    gurultu(b, { filtre: "bandpass", ff: 1100, ff1: 320, q: 1.4, sure: 1.20, gain: 0.12, t0: 0.20, yumusak: true });
    nota(b, { tur: "sine", f0: 90, f1: 60, sure: 1.30, gain: 0.10, atak: 0.10 });
  });

  tanim("roket", 0.80, "sfx", (b) => {
    gurultu(b, { filtre: "highpass", ff: 2200, sure: 0.25, gain: 0.14 });
    gurultu(b, { filtre: "bandpass", ff: 500, ff1: 2500, q: 1.2, sure: 0.55, gain: 0.20, t0: 0.20, yumusak: true });
    nota(b, { tur: "sine", f0: 120, f1: 300, sure: 0.60, gain: 0.10, atak: 0.05 });
  });

  tanim("sifa", 0.60, "sfx", (b) => {
    [659, 784, 988, 1319].forEach((f, i) => {
      nota(b, { tur: "sine", f0: f, sure: 0.45, gain: 0.10, t0: i * 0.05, atak: 0.04 });
    });
    gurultu(b, { filtre: "highpass", ff: 4000, sure: 0.30, gain: 0.03, atak: 0.05 });
  });

  tanim("gorunmez", 0.60, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 1200, f1: 2400, sure: 0.55, gain: 0.12, atak: 0.05 });
    gurultu(b, { filtre: "highpass", ff: 3000, sure: 0.50, gain: 0.05, atak: 0.08, yumusak: true });
    nota(b, { tur: "sine", f0: 1800, f1: 900, sure: 0.30, gain: 0.05, t0: 0.28 });
  });

  tanim("gok", 1.80, "sfx", (b) => {
    gurultu(b, { filtre: "lowpass", ff: 350, ff1: 60, sure: 1.70, gain: 0.30, yumusak: true, boz: 0.15 });
    gurultu(b, { filtre: "highpass", ff: 2400, sure: 0.08, gain: 0.12, t0: 0.05 });
    gurultu(b, { filtre: "highpass", ff: 2000, sure: 0.06, gain: 0.08, t0: 0.55 });
    nota(b, { tur: "sine", f0: 55, f1: 40, sure: 1.40, gain: 0.15, atak: 0.02 });
  });

  tanim("su", 0.35, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 900, ff1: 300, q: 1.1, sure: 0.30, gain: 0.18 });
    nota(b, { tur: "sine", f0: 700, f1: 250, sure: 0.20, gain: 0.10 });
  });

  tanim("kopru", 0.40, "sfx", (b) => {
    nota(b, { tur: "sawtooth", f0: 120, f1: 90, sure: 0.35, gain: 0.12,
      filtre: "lowpass", ff: 500, q: 5, boz: 0.1 });
    gurultu(b, { filtre: "lowpass", ff: 600, sure: 0.12, gain: 0.10, yumusak: true });
    nota(b, { tur: "sine", f0: 85, f1: 40, sure: 0.30, gain: 0.20 });
  });

  tanim("timsahCik", 0.40, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 400, ff1: 1400, q: 1.2, sure: 0.35, gain: 0.18 });
    nota(b, { tur: "sine", f0: 180, f1: 500, sure: 0.30, gain: 0.10 });
  });

  tanim("timsahIsir", 0.20, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 1800, q: 0.9, sure: 0.06, gain: 0.30 });
    nota(b, { tur: "square", f0: 160, f1: 70, sure: 0.12, gain: 0.22 });
    gurultu(b, { filtre: "highpass", ff: 3000, sure: 0.03, gain: 0.10 });
  });

  tanim("tavaVur", 0.22, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 240, f1: 150, sure: 0.18, gain: 0.32 });
    nota(b, { tur: "triangle", f0: 700, sure: 0.12, gain: 0.08 });
    nota(b, { tur: "triangle", f0: 1050, sure: 0.12, gain: 0.05 });
    gurultu(b, { filtre: "highpass", ff: 2500, sure: 0.015, gain: 0.12 });
  });
  tanim("camKir", 0.30, "sfx", (b) => { // CAM1
    gurultu(b, { filtre: "bandpass", ff: 3200, sure: 0.05, gain: 0.22 }); // CAM1: kısa çıtırtı patlaması
    nota(b, { tur: "sine", f0: 1400, f1: 1350, sure: 0.10, gain: 0.10 }); // CAM1: 1. çınlama
    nota(b, { tur: "triangle", f0: 1900, f1: 1850, sure: 0.08, gain: 0.07 }); // CAM1: 2. çınlama
    nota(b, { tur: "sine", f0: 2600, f1: 2500, sure: 0.06, gain: 0.05 }); // CAM1: 3. çınlama (tiz cızırtı yok, hızlı sönüm)
  }); // CAM1
  // BTS1 (11 Ara 2026; kullanıcı: "küçük botlara da ölüm sesi ekle tatlı korkutucu olmayan tarzda"): oyuncak robot kapanması —
  // iki küçük bip, aşağı kayan yumuşak "biyuuup", sonda minik çın (patlama, çığlık yok)
  tanim("botOl", 0.75, "sfx", (b) => {
    nota(b, { tur: "square", f0: 880, f1: 700, sure: 0.07, gain: 0.07, filtre: "lowpass", ff: 2200, q: 0.7 });
    nota(b, { tur: "square", f0: 660, f1: 520, sure: 0.07, gain: 0.07, t0: 0.09, filtre: "lowpass", ff: 2000, q: 0.7 });
    nota(b, { tur: "sine", f0: 640, f1: 150, sure: 0.42, gain: 0.24, t0: 0.18 });
    nota(b, { tur: "triangle", f0: 1760, f1: 1720, sure: 0.07, gain: 0.05, t0: 0.62 });
  });
  // BTS1: boss minyonu (küçük hayalet) — yumuşak "pof" ve yukarı kalkan baloncuk patlaması
  tanim("minyonOl", 0.30, "sfx", (b) => {
    gurultu(b, { filtre: "lowpass", ff: 1400, sure: 0.09, gain: 0.08 });
    nota(b, { tur: "sine", f0: 380, f1: 1050, sure: 0.12, gain: 0.2 });
    nota(b, { tur: "sine", f0: 1320, f1: 1280, sure: 0.08, gain: 0.06, t0: 0.11 });
  });

  tanim("timsahViyak", 0.45, "sfx", (b) => {
    nota(b, { tur: "square", f0: 520, f1: 900, sure: 0.18, gain: 0.18, filtre: "lowpass", ff: 2200, q: 0.7, boz: 0.3 });
    nota(b, { tur: "sawtooth", f0: 900, f1: 380, sure: 0.25, gain: 0.16, t0: 0.18, filtre: "lowpass", ff: 2200, q: 0.7, boz: 0.3 });
  });

  tanim("yildiz", 0.40, "sfx", (b) => {
    [1600, 2000, 2400, 3000].forEach((f, i) => {
      nota(b, { tur: "triangle", f0: f, sure: 0.16, gain: 0.10, t0: i * 0.05 });
    });
    gurultu(b, { filtre: "highpass", ff: 5000, sure: 0.15, gain: 0.03 });
  });

  // ATS1: hayalet atış şekilleri (hayalet-atis.js); ElevenLabs dosyası yüklenmemişse bu yedek çalar
  tanim("firlat", 0.35, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 300, f1: 900, sure: 0.22, gain: 0.14, atak: 0.01 });
    gurultu(b, { filtre: "bandpass", ff: 700, ff1: 2200, q: 1.2, sure: 0.25, gain: 0.10, yumusak: true });
  });
  tanim("buyu", 0.50, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 500, f1: 1500, sure: 0.40, gain: 0.10, atak: 0.04 });
    [1200, 1800, 2400].forEach((f, i) => nota(b, { tur: "triangle", f0: f, sure: 0.15, gain: 0.06, t0: 0.10 + i * 0.08 }));
  });
  tanim("yuvarlan", 0.35, "sfx", (b) => {
    gurultu(b, { filtre: "lowpass", ff: 500, ff1: 250, sure: 0.32, gain: 0.20, yumusak: true, boz: 0.3 });
  });
  tanim("fitil", 0.35, "sfx", (b) => {
    gurultu(b, { filtre: "highpass", ff: 4000, sure: 0.30, gain: 0.10, boz: 0.5 });
  });

  // SFX3: düşen bomba ıslığı, hayalet düz atışı, boss mermisi (ElevenLabs dosyası yüklenmemişse bu yedekler çalar)
  tanim("bombaDus", 0.60, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 1900, f1: 320, sure: 0.58, gain: 0.22, atak: 0.02 });
    nota(b, { tur: "triangle", f0: 1250, f1: 220, sure: 0.58, gain: 0.08, atak: 0.02 });
  });
  tanim("hAtis", 0.25, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 420, f1: 250, sure: 0.22, gain: 0.18, atak: 0.02 });
    gurultu(b, { filtre: "bandpass", ff: 1200, ff1: 500, q: 0.9, sure: 0.2, gain: 0.10, yumusak: true });
  });
  tanim("bossAtis", 0.35, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 180, f1: 70, sure: 0.30, gain: 0.34, atak: 0.008 });
    gurultu(b, { filtre: "lowpass", ff: 1400, ff1: 300, sure: 0.30, gain: 0.16, yumusak: true });
  });
  // BSS1: boss vuruş sesleri yedekleri (asıl ses www/sfx/oyun/boss*-1.m4a; kullanıcı 9 Aralık 2026 dinleme tablosundan seçti)
  tanim("bossDuz", 0.30, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 320, f1: 140, sure: 0.26, gain: 0.26, atak: 0.006 });
    gurultu(b, { filtre: "lowpass", ff: 900, ff1: 260, sure: 0.24, gain: 0.14, yumusak: true });
  });
  tanim("bossBum", 0.60, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 220, f1: 340, sure: 0.30, gain: 0.22, atak: 0.02 });
    nota(b, { tur: "triangle", f0: 340, f1: 200, sure: 0.28, gain: 0.20, t0: 0.30, atak: 0.02 });
    gurultu(b, { filtre: "bandpass", ff: 700, ff1: 400, q: 1.2, sure: 0.56, gain: 0.10, yumusak: true });
  });
  tanim("bossKanca", 0.45, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 1600, ff1: 900, q: 1.5, sure: 0.18, gain: 0.16, yumusak: true });
    nota(b, { tur: "sine", f0: 180, f1: 90, sure: 0.22, gain: 0.30, t0: 0.20, atak: 0.006 });
  });
  tanim("bossVurus", 0.50, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 120, f1: 55, sure: 0.44, gain: 0.34, atak: 0.008 });
    gurultu(b, { filtre: "lowpass", ff: 600, ff1: 180, sure: 0.40, gain: 0.18, yumusak: true });
  });
  tanim("bossYelpaze", 0.35, "sfx", (b) => {
    [0, 0.08, 0.16].forEach((t0) => {
      nota(b, { tur: "sine", f0: 300, f1: 150, sure: 0.14, gain: 0.22, t0, atak: 0.005 });
    });
    gurultu(b, { filtre: "lowpass", ff: 800, ff1: 300, sure: 0.30, gain: 0.10, yumusak: true });
  });
  tanim("bossHalka", 0.60, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 90, f1: 160, sure: 0.56, gain: 0.28, atak: 0.03 });
    nota(b, { tur: "sine", f0: 180, f1: 320, sure: 0.56, gain: 0.14, atak: 0.03 });
    gurultu(b, { filtre: "lowpass", ff: 500, ff1: 900, sure: 0.56, gain: 0.10, yumusak: true });
  });
  tanim("bossAtilis", 0.45, "sfx", (b) => {
    nota(b, { tur: "sawtooth", f0: 260, f1: 110, sure: 0.40, gain: 0.20, filtre: "lowpass", ff: 900, ff1: 300, q: 2 });
    gurultu(b, { filtre: "lowpass", ff: 1200, ff1: 400, sure: 0.40, gain: 0.16, yumusak: true });
  });
  tanim("bossMeteor", 0.60, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 900, f1: 200, sure: 0.40, gain: 0.16, atak: 0.02 });
    nota(b, { tur: "sine", f0: 130, f1: 60, sure: 0.18, gain: 0.32, t0: 0.40, atak: 0.005 });
    gurultu(b, { filtre: "lowpass", ff: 700, ff1: 200, sure: 0.18, gain: 0.16, t0: 0.40, yumusak: true });
  });
  tanim("bossSarmal", 0.25, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 420, f1: 260, sure: 0.20, gain: 0.20, atak: 0.005 });
    gurultu(b, { filtre: "lowpass", ff: 1000, ff1: 500, sure: 0.18, gain: 0.08, yumusak: true });
  });
  tanim("bossKalkan", 0.50, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 140, f1: 220, sure: 0.46, gain: 0.24, atak: 0.04 });
    nota(b, { tur: "sine", f0: 280, f1: 440, sure: 0.46, gain: 0.12, atak: 0.04 });
    gurultu(b, { filtre: "lowpass", ff: 600, ff1: 1000, sure: 0.46, gain: 0.08, yumusak: true });
  });
  tanim("bossDuzNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 260, f1: 180, sure: 0.34, gain: 0.26, atak: 0.01 });
    gurultu(b, { filtre: "lowpass", ff: 700, sure: 0.10, gain: 0.06, yumusak: true });
  });
  tanim("bossBumNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 300, f1: 480, sure: 0.34, gain: 0.24, atak: 0.01 });
    gurultu(b, { filtre: "lowpass", ff: 800, sure: 0.10, gain: 0.06, yumusak: true });
  });
  tanim("bossKancaNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 340, f1: 420, sure: 0.34, gain: 0.24, atak: 0.01 });
    gurultu(b, { filtre: "lowpass", ff: 900, sure: 0.10, gain: 0.05, yumusak: true });
  });
  tanim("bossVurusNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 220, f1: 140, sure: 0.34, gain: 0.28, atak: 0.008 });
    gurultu(b, { filtre: "lowpass", ff: 600, sure: 0.12, gain: 0.08, yumusak: true });
  });
  tanim("bossYelpazeNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 380, f1: 260, sure: 0.30, gain: 0.24, atak: 0.008 });
    gurultu(b, { filtre: "lowpass", ff: 900, sure: 0.08, gain: 0.05, yumusak: true });
  });
  tanim("bossHalkaNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 240, f1: 360, sure: 0.36, gain: 0.24, atak: 0.02 });
    gurultu(b, { filtre: "lowpass", ff: 700, sure: 0.10, gain: 0.05, yumusak: true });
  });
  tanim("bossAtilisNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 420, f1: 220, sure: 0.34, gain: 0.24, atak: 0.008 });
    gurultu(b, { filtre: "lowpass", ff: 1000, sure: 0.10, gain: 0.06, yumusak: true });
  });
  tanim("bossMeteorNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 200, f1: 380, sure: 0.36, gain: 0.24, atak: 0.02 });
    gurultu(b, { filtre: "lowpass", ff: 700, sure: 0.10, gain: 0.05, yumusak: true });
  });
  tanim("bossSarmalNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 460, f1: 340, sure: 0.30, gain: 0.22, atak: 0.008 });
    gurultu(b, { filtre: "lowpass", ff: 900, sure: 0.08, gain: 0.05, yumusak: true });
  });
  tanim("bossKalkanNida", 0.40, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 180, f1: 240, sure: 0.36, gain: 0.24, atak: 0.02 });
    gurultu(b, { filtre: "lowpass", ff: 600, sure: 0.10, gain: 0.05, yumusak: true });
  });

  // SLH3: süper atış sesleri (12 efekt; ElevenLabs dosyası yüklenmemişse bu yedekler çalar; çağıran: super-atis.js superSes)
  tanim("superEnerji", 0.30, "fire", (b) => {
    nota(b, { tur: "sawtooth", f0: 1800, f1: 400, sure: 0.22, gain: 0.14, filtre: "bandpass", ff: 2000, q: 1.5 });
    gurultu(b, { filtre: "highpass", ff: 2500, sure: 0.20, gain: 0.10 });
  });
  tanim("superYildirim", 0.50, "fire", (b) => {
    gurultu(b, { filtre: "lowpass", ff: 3000, ff1: 200, sure: 0.45, gain: 0.30, yumusak: true });
    nota(b, { tur: "sawtooth", f0: 2400, f1: 200, sure: 0.30, gain: 0.14 });
  });
  tanim("superYay", 0.30, "fire", (b) => {
    nota(b, { tur: "triangle", f0: 220, f1: 140, sure: 0.12, gain: 0.30 });
    gurultu(b, { filtre: "bandpass", ff: 1500, ff1: 3500, q: 1, sure: 0.26, gain: 0.12, yumusak: true });
  });
  tanim("superOk", 0.50, "fire", (b) => {
    nota(b, { tur: "triangle", f0: 160, f1: 90, sure: 0.2, gain: 0.34 });
    gurultu(b, { filtre: "bandpass", ff: 900, ff1: 3000, q: 1, sure: 0.45, gain: 0.14, yumusak: true });
  });
  tanim("superKristal", 0.35, "fire", (b) => {
    [1320, 1760, 2200].forEach((f, i) => nota(b, { tur: "sine", f0: f, sure: 0.25, gain: 0.12, t0: i * 0.04 }));
  });
  tanim("superKristalYagmur", 0.55, "fire", (b) => {
    [1000, 1320, 1760, 2200, 2640].forEach((f, i) => nota(b, { tur: "triangle", f0: f, sure: 0.22, gain: 0.10, t0: i * 0.07 }));
  });
  tanim("superSekme", 0.25, "fire", (b) => {
    nota(b, { tur: "sine", f0: 2400, f1: 1200, sure: 0.2, gain: 0.18, atak: 0.002 });
    nota(b, { tur: "triangle", f0: 3300, f1: 1800, sure: 0.12, gain: 0.08 });
  });
  tanim("superSekmeBuyuk", 0.45, "fire", (b) => {
    nota(b, { tur: "sine", f0: 2400, f1: 1200, sure: 0.18, gain: 0.18, atak: 0.002 });
    nota(b, { tur: "sine", f0: 2900, f1: 1500, sure: 0.22, gain: 0.16, t0: 0.15, atak: 0.002 });
  });
  tanim("superSok", 0.35, "fire", (b) => {
    nota(b, { tur: "sine", f0: 120, f1: 45, sure: 0.32, gain: 0.40, atak: 0.004 });
    gurultu(b, { filtre: "lowpass", ff: 800, ff1: 200, sure: 0.2, gain: 0.18, yumusak: true });
  });
  tanim("superSokBuyuk", 0.55, "fire", (b) => {
    nota(b, { tur: "sine", f0: 90, f1: 30, sure: 0.5, gain: 0.45, atak: 0.004 });
    gurultu(b, { filtre: "lowpass", ff: 1200, ff1: 120, sure: 0.5, gain: 0.26, yumusak: true });
  });
  tanim("superPatla", 0.35, "fire", (b) => {
    nota(b, { tur: "sine", f0: 500, f1: 180, sure: 0.18, gain: 0.26 });
    gurultu(b, { filtre: "bandpass", ff: 2200, ff1: 700, q: 0.8, sure: 0.25, gain: 0.14, yumusak: true });
  });
  tanim("superPatlaBuyuk", 0.55, "fire", (b) => {
    nota(b, { tur: "sine", f0: 260, f1: 60, sure: 0.4, gain: 0.36 });
    gurultu(b, { filtre: "lowpass", ff: 2500, ff1: 300, sure: 0.5, gain: 0.22, yumusak: true });
    [1800, 2400].forEach((f, i) => nota(b, { tur: "triangle", f0: f, sure: 0.15, gain: 0.06, t0: 0.1 + i * 0.07 }));
  });

  // EFR1: süper atış efor nidası; ElevenLabs kaydı yüklenmezse kısa yumuşak nefes yedeği
  function eforNefes(b, sure, ff) { gurultu(b, { filtre: "bandpass", ff, ff1: ff * 0.7, q: 1.2, sure, gain: 0.30, atak: 0.02, yumusak: true }); nota(b, { tur: "sine", f0: ff * 0.45, f1: ff * 0.3, sure: sure * 0.6, gain: 0.10, atak: 0.02 }); }
  tanim("eforKinkin", 0.30, "fire", (b) => eforNefes(b, 0.30, 900));
  tanim("eforKinkinBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 800));
  tanim("eforVeryi", 0.30, "fire", (b) => eforNefes(b, 0.30, 900));
  tanim("eforVeryiBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 800));
  tanim("eforKornet", 0.30, "fire", (b) => eforNefes(b, 0.30, 900));
  tanim("eforKornetBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 800));
  tanim("eforMark", 0.30, "fire", (b) => eforNefes(b, 0.30, 1200));
  tanim("eforMarkBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 1050));
  tanim("eforKent", 0.30, "fire", (b) => eforNefes(b, 0.30, 900));
  tanim("eforKentBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 800));
  tanim("eforPonko", 0.30, "fire", (b) => eforNefes(b, 0.30, 900));
  tanim("eforPonkoBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 800));
  tanim("eforGul", 0.30, "fire", (b) => eforNefes(b, 0.30, 1200));
  tanim("eforGulBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 1050));
  tanim("eforRani", 0.30, "fire", (b) => eforNefes(b, 0.30, 1200));
  tanim("eforRaniBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 1050));
  tanim("eforBeti", 0.30, "fire", (b) => eforNefes(b, 0.30, 1200));
  tanim("eforBetiBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 1050));
  tanim("eforFanatik", 0.30, "fire", (b) => eforNefes(b, 0.30, 900));
  tanim("eforFanatikBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 800));
  tanim("eforSilsen", 0.30, "fire", (b) => eforNefes(b, 0.30, 1200));
  tanim("eforSilsenBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 1050));
  tanim("eforSercin", 0.30, "fire", (b) => eforNefes(b, 0.30, 1200));
  tanim("eforSercinBuyuk", 0.55, "fire", (b) => eforNefes(b, 0.55, 1050));

  // ARC1: tank (arac.js); ElevenLabs dosyası yüklenmemişse bu yedekler çalar. Rölanti ve yürüyüş döngüleri yalnız dosyadır (arac.js)
  tanim("aracAtis", 0.45, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 150, f1: 42, sure: 0.34, gain: 0.42, atak: 0.004 });
    gurultu(b, { filtre: "lowpass", ff: 2200, ff1: 260, sure: 0.38, gain: 0.26, yumusak: true });
  });
  tanim("aracVurus", 0.35, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 240, f1: 70, sure: 0.26, gain: 0.30, atak: 0.004 });
    gurultu(b, { filtre: "bandpass", ff: 1600, ff1: 500, q: 0.8, sure: 0.28, gain: 0.18, yumusak: true });
  });
  // TNK1: tank topunun gür atışı ve mermisinin bomba patlaması (ElevenLabs dosyası yüklenmemişse bu yedekler çalar)
  tanim("tankTop", 0.9, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 120, f1: 32, sure: 0.8, gain: 0.5, atak: 0.003 });
    gurultu(b, { filtre: "lowpass", ff: 2600, ff1: 180, sure: 0.85, gain: 0.32, yumusak: true });
  });
  tanim("tankPatlama", 1.1, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 100, f1: 28, sure: 1.0, gain: 0.5, atak: 0.004 });
    gurultu(b, { filtre: "lowpass", ff: 1800, ff1: 120, sure: 1.05, gain: 0.34, yumusak: true });
    gurultu(b, { filtre: "bandpass", ff: 2400, ff1: 700, q: 0.7, sure: 0.4, gain: 0.14, t0: 0.04, yumusak: true });
  });
  tanim("aracAlarm", 0.50, "sfx", (b) => {
    [880, 660, 880].forEach((f, i) => nota(b, { tur: "square", f0: f, sure: 0.12, gain: 0.10, atak: 0.004, t0: i * 0.16 }));
  });
  tanim("aracBin", 0.25, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 180, f1: 340, sure: 0.2, gain: 0.22, atak: 0.01 });
    gurultu(b, { filtre: "highpass", ff: 2500, sure: 0.05, gain: 0.08 });
  });
  tanim("aracIn", 0.25, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 340, f1: 170, sure: 0.2, gain: 0.22, atak: 0.01 });
    gurultu(b, { filtre: "highpass", ff: 2500, sure: 0.05, gain: 0.08 });
  });
  tanim("aracInfilak", 1.6, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 95, f1: 26, sure: 1.45, gain: 0.52, atak: 0.006 });
    gurultu(b, { filtre: "lowpass", ff: 1500, ff1: 110, sure: 1.5, gain: 0.34, yumusak: true });
    gurultu(b, { filtre: "bandpass", ff: 2600, ff1: 600, q: 0.7, sure: 0.5, gain: 0.16, t0: 0.05, yumusak: true });
  });

  // SES6 (5 Aralık 2026, kullanıcı: "Atışlarda her zaman çeşitli ses efektleri olsun"): her araç silahının kendi 10 sürümlü
  // ElevenLabs sesi (grup d, araca binince yüklenir). Dosya yüklenmemişse bu kısa sentez yedekleri çalar.
  tanim("atisSu", 0.35, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 1400, ff1: 600, q: 1.1, sure: 0.3, gain: 0.3, yumusak: true });
    nota(b, { tur: "sine", f0: 420, f1: 220, sure: 0.18, gain: 0.16 });
  });
  tanim("atisIsik", 0.25, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 1300, f1: 2300, sure: 0.16, gain: 0.2, atak: 0.003 });
    nota(b, { tur: "sine", f0: 2600, f1: 1900, sure: 0.12, gain: 0.08, t0: 0.03 });
  });
  tanim("atisBalon", 0.4, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 260, f1: 620, sure: 0.22, gain: 0.3, atak: 0.01 });
    gurultu(b, { filtre: "lowpass", ff: 1200, ff1: 300, sure: 0.25, gain: 0.12, yumusak: true });
  });
  tanim("atisPlazma", 0.4, "sfx", (b) => {
    nota(b, { tur: "square", f0: 700, f1: 160, sure: 0.3, gain: 0.12, atak: 0.003 });
    nota(b, { tur: "sine", f0: 340, f1: 90, sure: 0.32, gain: 0.25 });
  });
  tanim("atisKure", 0.45, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 330, f1: 760, sure: 0.32, gain: 0.24, atak: 0.01 });
    [1320, 1760].forEach((f, i) => nota(b, { tur: "triangle", f0: f, sure: 0.12, gain: 0.06, t0: 0.08 + i * 0.07 }));
  });
  tanim("atisYumruk", 0.45, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 500, ff1: 1600, q: 0.9, sure: 0.38, gain: 0.28, yumusak: true });
    nota(b, { tur: "sine", f0: 110, f1: 70, sure: 0.2, gain: 0.22 });
  });
  tanim("yumrukVurus", 0.6, "sfx", (b) => {
    nota(b, { tur: "sine", f0: 170, f1: 45, sure: 0.5, gain: 0.48, atak: 0.003 });
    gurultu(b, { filtre: "lowpass", ff: 1800, ff1: 200, sure: 0.45, gain: 0.3, yumusak: true });
  });
  tanim("isinUv", 0.25, "sfx", (b) => {
    nota(b, { tur: "triangle", f0: 880, f1: 940, sure: 0.22, gain: 0.14, atak: 0.02 });
    nota(b, { tur: "sine", f0: 1760, sure: 0.2, gain: 0.05, atak: 0.02 });
  });
  tanim("isinEmme", 0.25, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 500, ff1: 1500, q: 1.0, sure: 0.22, gain: 0.24, yumusak: true });
  });

  // KLK2: kalkanlı elitin kalkanı her engellemede çatlar: kademe 1-4 çatlama artar, 5. engellemede kırılır (elit-hayalet.js elitKalkanSes).
  // Dosya yoksa bu sentez yedekleri çalar: metal/kristal tıngırtı + çatırtı; kademe arttıkça çatırtı çoğalır.
  [[1, 1760, 1], [2, 1480, 2], [3, 1180, 3], [4, 940, 4]].forEach(([kd, f, n]) => {
    tanim("kalkanVurus" + kd, 0.22 + 0.04 * kd, "sfx", (b) => {
      nota(b, { tur: "sine", f0: f, sure: 0.16, gain: 0.16 });
      nota(b, { tur: "triangle", f0: f * 0.5, f1: f * 0.4, sure: 0.10, gain: 0.14 });
      for (let i = 0; i < n + 1; i++) gurultu(b, { filtre: "bandpass", ff: 2400 - 250 * i, q: 1.2, sure: 0.025, gain: 0.10 + 0.02 * n, t0: 0.02 + i * 0.045 });
    });
  });
  tanim("kalkanKirilma", 0.60, "sfx", (b) => {
    gurultu(b, { filtre: "bandpass", ff: 2200, q: 0.8, sure: 0.10, gain: 0.22 });
    nota(b, { tur: "triangle", f0: 360, f1: 150, sure: 0.22, gain: 0.24 });
    [[0.00, 1500], [0.09, 1250], [0.17, 1850], [0.26, 1050], [0.36, 1600]].forEach(([t0, f]) => {
      nota(b, { tur: "sine", f0: f, sure: 0.13, gain: 0.10, t0 });
      gurultu(b, { filtre: "highpass", ff: 2800, sure: 0.03, gain: 0.07, t0 });
    });
  });

  // EFR1: süper atış efor nidaları — aynı adın en kısa arası (kısa 400 ms, büyük 600 ms), aynı addan tek ses, dar perde oynaması
  const EFOR_ADLARI = ["eforKinkin", "eforKinkinBuyuk", "eforVeryi", "eforVeryiBuyuk", "eforKornet", "eforKornetBuyuk", "eforMark", "eforMarkBuyuk", "eforKent", "eforKentBuyuk", "eforPonko", "eforPonkoBuyuk", "eforGul", "eforGulBuyuk", "eforRani", "eforRaniBuyuk", "eforBeti", "eforBetiBuyuk", "eforFanatik", "eforFanatikBuyuk", "eforSilsen", "eforSilsenBuyuk", "eforSercin", "eforSercinBuyuk"];
  Object.assign(BOSLUK, Object.fromEntries(EFOR_ADLARI.map((a) => [a, a.endsWith("Buyuk") ? 600 : 400])));
  Object.assign(MAKS_AYNI, Object.fromEntries(EFOR_ADLARI.map((a) => [a, 1])));
  Object.assign(PERDE, Object.fromEntries(EFOR_ADLARI.map((a) => [a, [0.97, 1.03]])));

  const SES_ADLARI = Object.keys(SES_TARIFLERI);
  const SES_HACIM = {
    click: 0.50, toast: 0.50, fire: 0.45, fireBaloncuk: 0.45, fireLazer: 0.45,
    fireYesil: 0.45, firePompali: 0.50, fireBazuka: 0.55,
    fireKinkin: 0.50, fireVeryi: 0.55, fireKornet: 0.50, fireMark: 0.50, fireKent: 0.50, firePonko: 0.50, fireGul: 0.50, fireRani: 0.50,
    fireBeti: 0.50, fireFanatik: 0.50, fireSilsen: 0.50, fireSercin: 0.50, fireYildiz: 0.50, fireEjder: 0.50, fireGokkusagi: 0.50, // SLS1: karakter ve efsane silah sesleri
    fireBumerang: 0.42, firePervane: 0.42, fireTestere: 0.42, bumerangYakala: 0.28, pervaneSek: 0.34, testereDon: 0.26, // BMR1
    hit: 0.60, kill: 0.55, zirh: 0.65, zirhDus: 0.70, kalkanVurus1: 0.60, kalkanVurus2: 0.65, kalkanVurus3: 0.70, kalkanVurus4: 0.75, kalkanKirilma: 0.85, boss: 0.85, bossDie: 0.80, damage: 0.60,
    pickup: 0.25, gem: 0.65, emerald: 0.65, // SLS5: 0,85 → 0,45 (7 Ara: "altın toplama sesleri çok baskın"); SLS6: 0,45 → 0,25 (8 Ara: "Altın toplama sesinin hala çok baskın. Onu zayıflatalım")
    buy: 0.55, unlock: 0.60,
    heart: 0.60, levelUp: 0.60, win: 0.70, lose: 0.65,
    guc: 0.60, bomba: 0.75, buz: 0.60, simsek: 0.65, kasirga: 0.60,
    roket: 0.65, sifa: 0.50, gorunmez: 0.50, gok: 0.80, su: 0.50,
    kopru: 0.55, timsahCik: 0.55, timsahIsir: 0.65, yildiz: 0.55,
    tavaVur: 0.70, timsahViyak: 0.60, camKir: 0.60, // CAM1
    botOl: 0.55, minyonOl: 0.45, // BTS1 (sentez; ElevenLabs kaydı yok)
    firlat: 0.55, buyu: 0.55, yuvarlan: 0.60, fitil: 0.85, // ATS1 (fitil dosyası sessiz kayıtlı: yüksek hacim)
    bombaDus: 0.60, hAtis: 0.50, bossAtis: 0.65, // SFX3
    bossDuz: 0.65, bossBum: 0.65, bossKanca: 0.55, bossVurus: 0.65, bossYelpaze: 0.65, bossHalka: 0.65, bossAtilis: 0.65, bossMeteor: 0.65, bossSarmal: 0.6, bossKalkan: 0.6, // BSS1 (kanca kaydı tizce: biraz kısık)
    bossDuzNida: 0.55, bossBumNida: 0.55, bossKancaNida: 0.55, bossVurusNida: 0.55, bossYelpazeNida: 0.55, bossHalkaNida: 0.55, bossAtilisNida: 0.55, bossMeteorNida: 0.55, bossSarmalNida: 0.55, bossKalkanNida: 0.55,
    superEnerji: 0.60, superYildirim: 0.80, superYay: 0.60, superOk: 0.80, superKristal: 0.60, superKristalYagmur: 0.80, // SLH3 süper atış (kademe 3 daha gür)
    superSekme: 0.60, superSekmeBuyuk: 0.80, superSok: 0.65, superSokBuyuk: 0.90, superPatla: 0.60, superPatlaBuyuk: 0.85,
    // EFR1: süper atış efor nidaları (efekt sesinden kısık)
    eforKinkin: 0.52, eforKinkinBuyuk: 0.60, eforVeryi: 0.52, eforVeryiBuyuk: 0.60, eforKornet: 0.52, eforKornetBuyuk: 0.60, eforMark: 0.52, eforMarkBuyuk: 0.60, eforKent: 0.52, eforKentBuyuk: 0.60, eforPonko: 0.52, eforPonkoBuyuk: 0.60, eforGul: 0.52, eforGulBuyuk: 0.60, eforRani: 0.52, eforRaniBuyuk: 0.60, eforBeti: 0.52, eforBetiBuyuk: 0.60, eforFanatik: 0.52, eforFanatikBuyuk: 0.60, eforSilsen: 0.52, eforSilsenBuyuk: 0.60, eforSercin: 0.52, eforSercinBuyuk: 0.60,
    aracAtis: 0.85, aracVurus: 0.75, tankTop: 0.95, tankPatlama: 0.9, atisSu: 0.7, atisIsik: 0.6, atisBalon: 0.75, atisPlazma: 0.75, atisKure: 0.75, atisYumruk: 0.8, yumrukVurus: 0.9, isinUv: 0.45, isinEmme: 0.5, // SES6
     aracAlarm: 0.55, aracBin: 0.55, aracIn: 0.55, aracInfilak: 1.0, // ARC1
  };

  // BMR1: bumerang ve pervaneli silahlar (dosya yüklenmediyse çalan yedekler)
  for (const [ad, f0] of [["fireBumerang", 520], ["firePervane", 760], ["fireTestere", 420]]) tanim(ad, 0.16, "fire", (b) => {
    gurultu(b, { filtre: "bandpass", ff: f0 * 2, ff1: f0 * 3, q: 1.4, sure: 0.15, gain: 0.22 });
    nota(b, { tur: "sine", f0, f1: f0 * 1.4, sure: 0.12, gain: 0.10 });
  });
  tanim("bumerangYakala", 0.08, "hit", (b) => { nota(b, { tur: "sine", f0: 520, f1: 700, sure: 0.07, gain: 0.20 }); });
  tanim("pervaneSek", 0.08, "hit", (b) => { nota(b, { tur: "triangle", f0: 1100, f1: 1400, sure: 0.07, gain: 0.16 }); });
  tanim("testereDon", 0.08, "hit", (b) => { nota(b, { tur: "triangle", f0: 300, f1: 340, sure: 0.07, gain: 0.18 }); });

  // ---------- ElevenLabs dosyaları (www/sfx/oyun/<ad>-<n>.m4a; araclar/sfx_oyun.py, kayıt araclar/sfx-oyun-kayit.json) ----------
  // Her ses için sürüm sayısı; yükleme sırası: sık sesler (a) önce, sonra b, sonra seyrekler (c). Dosya yüklenmemişse
  // (çevrimdışı/ilk açılış/404) sentez tamponu, o da yoksa eski bip yöntemi çalar.
  const SES_DOSYALARI = {
    a: { click: 3, fire: 10, fireBaloncuk: 10, fireLazer: 10, fireYesil: 10, firePompali: 10, hit: 11, kill: 10, pickup: 11, damage: 10, gem: 10,
         bomba: 10, bombaDus: 10, hAtis: 10, simsek: 10, buz: 10 }, // SFX4: tekrar tekrar çalan her efekt 10 sürüm (click arayüz sesi: 3 kalır)
    b: { toast: 2, emerald: 10, buy: 2, fireBazuka: 10, roket: 10, zirh: 12, zirhDus: 10, kalkanVurus1: 10, kalkanVurus2: 10, kalkanVurus3: 10, kalkanVurus4: 10, kalkanKirilma: 10, firlat: 10, buyu: 10, yuvarlan: 10, fitil: 10, bossAtis: 10, tankTop: 12, tankPatlama: 12 }, // SFX3: atış sesleri 10'ar sürüm; ZIR2: zırh vuruşu 12
    c: { boss: 1, bossDie: 1, unlock: 1, heart: 10, levelUp: 1, win: 1, lose: 1, guc: 10, kasirga: 10, sifa: 10, gorunmez: 10,
         gok: 10, su: 10, kopru: 10, timsahCik: 10, timsahIsir: 10, yildiz: 10,
         tavaVur: 1, // TAV-S1: ElevenLabs tek kayıt; çeşitlilik perdeden (PERDE tavaVur)
         camKir: 3, // CAM1: ElevenLabs 3 sürüm (istem A #1, #3, #4), çeşitlilik ayrıca perdeden
         bossDuz: 1, bossDuzNida: 1, bossBum: 1, bossBumNida: 1, bossKanca: 1, bossKancaNida: 1, bossVurus: 1, bossVurusNida: 1, bossYelpaze: 1, bossYelpazeNida: 1, bossHalka: 1, bossHalkaNida: 1, bossAtilis: 1, bossAtilisNida: 1, bossMeteor: 1, bossMeteorNida: 1, bossSarmal: 1, bossSarmalNida: 1, bossKalkan: 1, bossKalkanNida: 1, // BSS1: boss vuruş efektleri + nidaları, ElevenLabs tek kayıt; ton perdeden
         superEnerji: 10, superYildirim: 10, superYay: 10, superOk: 10, superKristal: 10, superKristalYagmur: 10, superSekme: 10, superSekmeBuyuk: 10,
         superSok: 10, superSokBuyuk: 10, superPatla: 10, superPatlaBuyuk: 10, // SES6: süper atışlar da 10 sürüm
         // EFR1: süper atış efor nidaları (tek sürüm)
         eforKinkin: 1, eforKinkinBuyuk: 1, eforVeryi: 1, eforVeryiBuyuk: 1, eforKornet: 1, eforKornetBuyuk: 1, eforMark: 1, eforMarkBuyuk: 1, eforKent: 1, eforKentBuyuk: 1, eforPonko: 1, eforPonkoBuyuk: 1, eforGul: 1, eforGulBuyuk: 1, eforRani: 1, eforRaniBuyuk: 1, eforBeti: 1, eforBetiBuyuk: 1, eforFanatik: 1, eforFanatikBuyuk: 1, eforSilsen: 1, eforSilsenBuyuk: 1, eforSercin: 1, eforSercinBuyuk: 1,
         aracRolanti: 1, aracYuru: 1, aracPalet: 1, aracPaletB: 1, aracAtis: 10, aracVurus: 10, aracAlarm: 1, aracBin: 1, aracIn: 1, aracInfilak: 6 }, // ARC1: tank (rölanti/yürüyüş döngüleri arac.js'te çalar); seyrek tek seferlik sesler (boss, bossDie, unlock, levelUp, win, lose) 1 sürüm
  };
  // SLS1: silah sesleri (grup d): her silahın kendi 10 sürümü; genel yükleme sırasına GİRMEZ, silah seçilince (audio.silahHazirla) yüklenir
  SES_DOSYALARI.d = { fireKinkin: 10, fireVeryi: 10, fireKornet: 10, fireMark: 10, fireKent: 10, firePonko: 10, fireGul: 10, fireRani: 10,
    fireBeti: 10, fireFanatik: 10, fireSilsen: 10, fireSercin: 10, fireYildiz: 10, fireEjder: 10, fireGokkusagi: 10,
    fireBumerang: 1, firePervane: 1, fireTestere: 1, bumerangYakala: 1, pervaneSek: 1, testereDon: 1, // BMR1: silah takılınca yüklenir
    // SES6: araç silahları; araca binince (audio.aracSesHazirla) ya da ilk çalışta yüklenir
    atisSu: 10, atisIsik: 10, atisBalon: 10, atisPlazma: 10, atisKure: 10, atisYumruk: 10, yumrukVurus: 10, isinUv: 10, isinEmme: 10,
    // ARS1: her aracın kendi rölanti/yürüyüş döngüsü (5 sn, kusursuz döngü) ve robotun "bip-bop" sesi; yalnız binilen aracınkiler yüklenir (aracSesHazirla(silah, tur))
    aracRolantiTank: 1, aracYuruTank: 1, aracRolantiCip: 1, aracYuruCip: 1, aracRolantiVakum: 1, aracYuruVakum: 1, aracRolantiRobot: 1, aracYuruRobot: 1,
    aracRolantiHover: 1, aracYuruHover: 1, aracRolantiMotor: 1, aracYuruMotor: 1, aracRolantiHeli: 1, aracYuruHeli: 1, aracRolantiZeplin: 1, aracYuruZeplin: 1,
    aracRolantiJet: 1, aracYuruJet: 1, aracRolantiHali: 1, aracYuruHali: 1, robotSes: 4,
    // ARS2: üç evreli araç sesi: ivmelenme (tek), sürüş (3 döngü klibi, arac.js parça parça çalar), yavaşlama (tek)
    aracIvmeTank: 1, aracSurusTank: 3, aracYavasTank: 1, aracIvmeCip: 1, aracSurusCip: 3, aracYavasCip: 1, aracIvmeVakum: 1, aracSurusVakum: 3, aracYavasVakum: 1,
    aracIvmeRobot: 1, aracSurusRobot: 3, aracYavasRobot: 1, aracIvmeHover: 1, aracSurusHover: 3, aracYavasHover: 1, aracIvmeMotor: 1, aracSurusMotor: 3, aracYavasMotor: 1,
    aracIvmeHeli: 1, aracSurusHeli: 3, aracYavasHeli: 1, aracIvmeZeplin: 1, aracSurusZeplin: 3, aracYavasZeplin: 1, aracIvmeJet: 1, aracSurusJet: 3, aracYavasJet: 1,
    aracIvmeHali: 1, aracSurusHali: 3, aracYavasHali: 1 };
  // SES5 (4 Aralık 2026): kullanıcı "altın toplama efektleri, vuruş efektleri çok garip sesler çıkıyor" dedi. Bu adların 10 sürümü
  // birbirinden çok farklı tınılı (zil, üçgen, ksilofon, eski oyun bipi, cızırtılı pof); torba rastgele karıştırınca tuhaf duyuluyor.
  // Ölçümle (araclar/ses_secim.py: spektral merkez, gürültü düzlüğü) tonal, orta perdeli, birbirine benzeyen sürümler seçildi;
  // ötekiler yüklenmez ve çalmaz (dosyalar kayıt için yerinde durur).
  // SLS2 (kullanıcı, 6 Aralık 2026: "sesler karışık efekt veriyor atışlarda"; "tutarlı alt kümeleri uygula"): SLS1 istemleri her silaha
  // 10 AYRI çalgı vermişti (pew, marimba, chiptune, cam, ukulele…); torba her atışta başka bir ses çalıyordu. Ölçümle (spektral merkez,
  // gürültü düzlüğü, 8 bant tını izi; en yoğun kümeyi seçen araç: küme içi uzaklık tümünün 1/3-1/8'i) birbirine benzeyen 3-5 sürüm
  // seçildi; çeşitlilik bunların arasında ve perde oynamasıyla sürer. Ötekiler yüklenmez ve çalmaz (dosyalar yerinde).
  const SES_SECIM = { pickup: [6, 10], hit: [1, 3, 4], kill: [2, 4, 7, 9], fire: [3, 4, 8], // SLS1: ortak "fire" yalnız yumuşak tonal 3 sürüm (totem, ayar önizlemesi, yedek); hışırtılı sürümler çalmaz
    fireKinkin: [2, 9, 10], fireVeryi: [1, 7, 10], fireKornet: [2, 4, 6, 10], fireMark: [1, 4, 5, 8], fireKent: [1, 9, 10], firePonko: [2, 9, 10], fireGul: [1, 3, 7], fireRani: [1, 3, 5, 8, 9], fireBeti: [1, 4, 5], fireFanatik: [1, 3, 7, 10], fireSilsen: [2, 7, 8], fireSercin: [2, 8, 10], fireYildiz: [1, 4, 7], fireEjder: [5, 6, 7], fireGokkusagi: [5, 6, 8], fireBaloncuk: [1, 4, 6, 9], fireLazer: [2, 5, 10], fireYesil: [1, 3, 5, 6], firePompali: [3, 4, 7], fireBazuka: [1, 4, 6, 9],
    // SLS2: aynı karışıklık hayalet/boss atışlarında, roket ve iki araç atışında, dört süper atışta da (tını yayılımı ≥ 1,0)
    hAtis: [1, 2, 7, 9], bossAtis: [1, 3, 6, 10], firlat: [3, 8, 9], buyu: [1, 2, 4, 5, 8], yuvarlan: [3, 4, 5, 7], atisBalon: [4, 6, 8], isinUv: [4, 9, 10], superYay: [6, 7, 8], superOk: [7, 8, 9], superSekme: [1, 2, 3, 4], superSok: [2, 4, 10], superPatla: [4, 6, 8], roket: [2, 3, 4, 7, 8] }; // SLS2
  // SLS3 (kullanıcı, 6 Aralık 2026 çevrimiçi deneme: "kinkin'in ilk silahının atışları çok alakasız ses efektleri çıkarıyor,
  // sesleri çeşitlendirirken sadece tonları değişecekti"): SLS2'nin 3-5 sürümlük kümeleri bile ayrı çalgılardı. Silah ve araç
  // atışları artık TEK sürüm çalar; çeşitlilik yalnız perdeden (PERDE aralığı, altın-oran dizisi). Sürüm, SLS2 kümesinin tınıca en
  // ortadaki (medoid: 8 bant enerji izi + spektral merkez + düzlük) kaydıdır. Öteki sürümler yüklenmez, dosyalar yerinde durur.
  const TEK_SURUM = { fire: 3, fireBaloncuk: 4, fireLazer: 2, fireYesil: 5, firePompali: 7, fireBazuka: 1,
    fireKinkin: 2, fireVeryi: 7, fireKornet: 10, fireMark: 4, fireKent: 9, firePonko: 2, fireGul: 1, fireRani: 1, fireBeti: 1,
    fireFanatik: 1, fireSilsen: 7, fireSercin: 10, fireYildiz: 1, fireEjder: 5, fireGokkusagi: 6,
    atisSu: 3, atisIsik: 9, atisBalon: 4, atisPlazma: 2, atisKure: 2, atisYumruk: 10, yumrukVurus: 7, isinUv: 4, isinEmme: 2,
    aracAtis: 6, tankTop: 9,
    // kullanıcı: "tüm atışlar benzer şekilde olmalı" → hayalet/boss atışları, fırlatma, büyü, roket ve süper atışlar da tek sürüm
    hAtis: 7, bossAtis: 1, firlat: 9, buyu: 8, roket: 2, superYay: 6, superOk: 8, superSekme: 2, superSok: 4, superPatla: 4,
    // SLS4 (kullanıcı: "altın toplama efekti çok kötü, daha güzel bir ses belirleyip tonu ile çeşitlendirelim, bot atış sesi de öyle"):
    // ElevenLabs sürümleri yerine araclar/ses_uret_altin_vurus.py'nin ürettiği temiz sesler: altın "ba-ding" (Si5→Mi6 çan) ve
    // yumuşak "pok" vuruş (botun atışının kendi sesi yok; duyulan, bot mermisi hayalete değince çalan hit sesiydi).
    pickup: 11, hit: 11,
    // ZRH1 (8 Aralık 2026, kullanıcı: "zırhların vuruluş efektleri çok güzeldi ilk başta. Sonradan bozuldu ... Çeşitlendirmek için tonlarıyla
    // oynayalım" + "çok ince tiz bir sesle çok basit bir ses olmamalı"): 12 zırh kaydının tınısı çok farklıydı (baskın 155-8548 Hz); orta perdede
    // dolgun, uzun tınlayan 5. kayıt (baskın 2972 Hz, sönüm 0,21 sn) tek başına çalar; kopma sesi ilk günün 1. kaydı. Çeşitlilik yalnız tondan.
    zirh: 5, zirhDus: 1 };
  for (const ad in TEK_SURUM) SES_SECIM[ad] = [TEK_SURUM[ad]];
  const DOSYA_SURUM = Object.create(null);   // ad -> sürüm sayısı
  for (const g of ["a", "b", "c", "d"]) Object.assign(DOSYA_SURUM, SES_DOSYALARI[g]);
  const dosyaTampon = Object.create(null);   // ad -> { 1: AudioBuffer, 2: ... } (yalnız yüklenenler)
  const dosyaTorba = Object.create(null);    // ad -> { torba: [], son: 0 } karıştırma torbası
  let dosyaYukleniyor = null;

  // Sıradaki sürüm numarası: torba boşalana dek tekrar yok; yeni torbanın ilki öncekinin sonuncusu olamaz.
  // tuket=false: yalnız bak (kapı denetimleri geçmeden torbadan düşmez).
  function dosyaSurumu(ad, tuket) {
    const yuklu = dosyaTampon[ad];
    if (!yuklu) return 0;
    const numaralar = Object.keys(yuklu).map(Number);
    if (!numaralar.length) return 0;
    let K = dosyaTorba[ad];
    if (!K) K = dosyaTorba[ad] = { torba: [], son: 0 };
    K.torba = K.torba.filter((n) => yuklu[n]);
    if (!K.torba.length) {
      const t = numaralar.slice();
      for (let i = t.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const x = t[i]; t[i] = t[j]; t[j] = x;
      }
      if (t.length > 1 && t[t.length - 1] === K.son) { const x = t[0]; t[0] = t[t.length - 1]; t[t.length - 1] = x; }
      K.torba = t; // torbadan sondan çekilir
    }
    const n = K.torba[K.torba.length - 1];
    if (tuket) { K.torba.pop(); K.son = n; }
    return n;
  }

  async function dosyaYukle(ad, n) {
    if (!audio.ctx || (dosyaTampon[ad] && dosyaTampon[ad][n]) || (SES_SECIM[ad] && !SES_SECIM[ad].includes(n))) return;
    try {
      const res = await fetch("sfx/oyun/" + ad + "-" + n + ".m4a");
      if (!res.ok) return;
      const buf = await audio.ctx.decodeAudioData(await res.arrayBuffer());
      (dosyaTampon[ad] || (dosyaTampon[ad] = {}))[n] = buf;
    } catch (_) {}
  }

  // SLS1: bir silahın 10 sürümünü yükler (küçük dosyalar, paralel); aynı ad için tek kez. Yüklenene dek sentez yedeği çalar.
  const silahYukleme = Object.create(null);
  function silahYukle(ad) {
    if (!SES_DOSYALARI.d[ad]) return Promise.resolve(false);
    if (silahYukleme[ad]) return silahYukleme[ad];
    const isler = [];
    for (let n = 1; n <= SES_DOSYALARI.d[ad]; n++) isler.push(dosyaYukle(ad, n));
    return (silahYukleme[ad] = Promise.all(isler).then(() => true));
  }

  // Bir adın çalınabilir sürüm numaraları (SES5 seçimi varsa yalnız onlar)
  function surumleri(ad) {
    const r = [];
    for (let n = 1; n <= (DOSYA_SURUM[ad] || 0); n++) if (!SES_SECIM[ad] || SES_SECIM[ad].includes(n)) r.push(n);
    return r;
  }
  const bosta = () => new Promise((r) => (typeof requestIdleCallback === "function" ? requestIdleCallback(r, { timeout: 150 }) : setTimeout(r, 0)));
  // TAK1/SES6: ilk geçişte her sesin yalnız ILK_SURUM sürümü yüklenir (600+ dosyalık kuyruk oyunun ilk ~2 dakikasını
  // meşgul ediyordu). Kalan sürümler o ses ilk kez çalınınca, sırayla ve boşta yüklenir; torba onları gelir gelmez katar.
  const ILK_SURUM = 3;
  const tamIstendi = Object.create(null);
  let kalanZincir = Promise.resolve();
  function tamYukle(ad) {
    if (tamIstendi[ad]) return tamIstendi[ad];
    const kalan = surumleri(ad).slice(ILK_SURUM);
    return (tamIstendi[ad] = (kalanZincir = kalanZincir.then(async () => {
      for (const n of kalan) { await dosyaYukle(ad, n); await bosta(); }
    })));
  }
  // Sıralı yükleme (aynı anda tek istek): önce a'nın 1. sürümleri, sonra 2., 3.; sonra b, sonra c.
  function dosyalariYukle() {
    if (dosyaYukleniyor) return dosyaYukleniyor;
    const sira = [];
    for (const g of ["a", "b", "c"]) {
      const adlar = Object.keys(SES_DOSYALARI[g]), listeler = adlar.map((ad) => surumleri(ad).slice(0, ILK_SURUM));
      for (let i = 0; i < ILK_SURUM; i++) adlar.forEach((ad, j) => { if (listeler[j][i]) sira.push([ad, listeler[j][i]]); });
    }
    dosyaYukleniyor = (async () => {
      for (const [ad, n] of sira) {
        await dosyaYukle(ad, n);
        await bosta();
      }
    })();
    return dosyaYukleniyor;
  }

  // ---------- ortak çıkış zinciri: Gain -> limiter -> hedef ----------
  function ana() {
    if (!audio.ctx) return null;
    if (!anaZincir || anaZincir.context !== audio.ctx) {
      const g = audio.ctx.createGain();
      g.gain.value = 0.9;
      const c = audio.ctx.createDynamicsCompressor();
      c.threshold.value = -12;
      c.knee.value = 24;
      c.ratio.value = 4;
      c.attack.value = 0.003;
      c.release.value = 0.25;
      g.connect(c).connect(audio._cikis ? audio._cikis() : audio.ctx.destination); // VSE1: ortak son sınırlayıcı
      anaZincir = g;
    }
    return anaZincir;
  }

  // ZRH1 (8 Aralık 2026, kullanıcı: "Tonlar birbirini izlesin çok alakasız tonlar peşi sıra gelmemeli ... ani geçiş tin sesleri olmasın zaten"):
  // perde artık adım adım kayar: her çağrıda normalize konum 0,05..0,18 kadar ilerler, yön kalıcıdır (0,2 olasılıkla döner),
  // uçta geri döner; konumdan perdeye geçiş geometriktir (kulak eşit duyar). Rastgelelik yalnız sestedir, oyun mantığına girmez.
  const perdeRast = (() => {                                // mulberry32: yalnız ses perdesi için yerel üreteç
    let a = (Date.now() ^ 0x9e3779b9) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  function perdeSec(ad, aralik) {
    const en = aralik[0], boy = aralik[1];
    let d = perdeDurum[ad];
    if (d === undefined) {
      d = perdeDurum[ad] = { u: 0.35 + perdeRast() * 0.3, yon: perdeRast() < 0.5 ? -1 : 1 };
    } else {
      if (perdeRast() < 0.2) d.yon = -d.yon;                // yön yalnız %20 olasılıkla döner
      const s = 0.05 + perdeRast() * 0.13;                   // adım 0,05..0,18
      let u = d.u + d.yon * s;
      if (u < 0 || u > 1) { d.yon = -d.yon; u = d.u + d.yon * s; } // uçta yön döner, adım içeri atılır (adım hiç küçülmez)
      d.u = u;
    }
    return en * Math.pow(boy / en, d.u);                     // geometrik geçiş: sonuç her zaman [en, boy] içinde
  }


  // VSE1 (6 Aralık 2026, kullanıcının 22 dakikalık oynanış videosu): dosya da sentez tamponu da henüz yokken eski bip/kayma
  // yöntemleri (game.js beep/slide) HİÇBİR sınıra uğramadan, sıkıştırıcısız çalıyordu: savaşta saniyede onlarca 600-4700 Hz
  // cıvıltı bulutu (gem 1500/2000, pickup 1100, kill 700→1100). Artık yedek de efekt arası, toplam ses ve aynı-ses sınırına
  // uyar, ana() zincirinden geçer; o sesin sentez tamponu sıranın önüne alınır (bir sonraki çalışta asıl ses).
  const ESKI_BOSLUK = 90, ESKI_MAKS_AYNI = 2;
  const eskiIstendi = Object.create(null);
  function eskiCal(ad, tarif) {
    if (typeof document !== "undefined" && document.hidden) return false; // DNT-D-D2-2
    if (!tamponlar[ad] && !eskiIstendi[ad]) { eskiIstendi[ad] = true; tamponUret(ad); }
    const e = ESKI[ad];
    if (!e) return false;
    const simdi = performance.now();
    const bosluk = Math.max(ESKI_BOSLUK, ad.indexOf("fire") === 0 ? 45 : (BOSLUK[ad] || 0));
    if (simdi - (sonZaman[ad] || -1e9) < bosluk) return false;
    if (sesSayaci >= SS_MAKS_SES) return false;
    if ((aktifSay[ad] || 0) >= Math.min(ESKI_MAKS_AYNI, MAKS_AYNI[ad] || ESKI_MAKS_AYNI)) return false;
    audio._eskiHedef = ana();
    try { e(); } catch (_) {} finally { audio._eskiHedef = null; }
    if (audio.sesGunlugu) audio.sesGunlugu.push({ ad, rate: 1, vol: 0, surum: -1, eski: true }); // sınama günlüğü
    sonZaman[ad] = simdi;
    aktifSay[ad] = (aktifSay[ad] || 0) + 1;
    sesSayaci++;
    setTimeout(() => {
      sesSayaci = Math.max(0, sesSayaci - 1);
      aktifSay[ad] = Math.max(0, (aktifSay[ad] || 0) - 1);
    }, Math.min(400, ((tarif && tarif.sure) || 0.15) * 1000) + 40);
    return true;
  }

  // ---------- çalma: ses sınırı, efekt arası, kategori sesi ----------
  function play(ad, vol, opts) {
    if (!audio.enabled || !audio.ctx) return false;
    if (typeof document !== "undefined" && document.hidden) return false; // DNT-D-D2-2: askıdaki bağlamda kaynak birikip dönüşte hep birden çalmasın
    const tarif = SES_TARIFLERI[ad];
    if (!tarif) return false;
    const dSurum = dosyaSurumu(ad, false);                      // ElevenLabs dosyası varsa o, yoksa sentez tamponu
    const buf = dSurum ? dosyaTampon[ad][dSurum] : tamponlar[ad];
    if (!buf) return eskiCal(ad, tarif);                          // VSE1: sınırlı yedek
    const simdi = performance.now();
    const bosluk = ad.indexOf("fire") === 0 ? 45 : (BOSLUK[ad] || 0);
    if (bosluk && simdi - (sonZaman[ad] || -1e9) < bosluk) return false;
    if (!ONCELIK.has(ad) && sesSayaci >= SS_MAKS_SES) return false;
    if (MAKS_AYNI[ad] && (aktifSay[ad] || 0) >= MAKS_AYNI[ad]) return false;
    const kazanc = Math.min(1, Math.max(0, (vol == null ? 0.5 : vol) * audio._v(tarif.kategori)));
    if (!(kazanc > 0)) return false;
    const kaynak = audio.ctx.createBufferSource();
    kaynak.buffer = buf;
    const g = audio.ctx.createGain();
    g.gain.value = kazanc;
    kaynak.connect(g).connect(ana());
    const det = opts && opts.detune != null ? opts.detune : 0;
    kaynak.detune.value = det + (Math.random() * 2 - 1) * 8;
    const aralik = (opts && opts.aralik) || PERDE[ad];
    const oran = opts && opts.rate != null ? opts.rate : aralik ? perdeSec(ad, aralik) : 1 + (Math.random() * 2 - 1) * 0.03;
    kaynak.playbackRate.value = oran;
    if (audio.sesGunlugu) audio.sesGunlugu.push({ ad, rate: oran, vol: kazanc, surum: dSurum });   // sınama günlüğü (varsayılan kapalı)
    aktifSay[ad] = (aktifSay[ad] || 0) + 1;
    sonZaman[ad] = simdi;
    if (dSurum) dosyaSurumu(ad, true); // çalma kesinleşti: torbadan düş
    if (!tamIstendi[ad] && !SES_DOSYALARI.d[ad] && (DOSYA_SURUM[ad] || 0) > ILK_SURUM) tamYukle(ad); // kalan sürümler
    sesSayaci++;
    let bitti = false;
    const bitir = () => {
      if (bitti) return;
      bitti = true;
      sesSayaci = Math.max(0, sesSayaci - 1);
      aktifSay[ad] = Math.max(0, (aktifSay[ad] || 0) - 1);
      try { g.disconnect(); } catch (_) {}
    };
    kaynak.onended = bitir;
    setTimeout(bitir, (buf.duration / oran) * 1000 + 120); // askıya alınan bağlamda da sayacı düşür
    try { kaynak.start(); } catch (_) { bitir(); return false; }
    return true;
  }

  // ---------- eski metotları sakla, yeni metotları bağla ----------
  const eskiInit = audio.init.bind(audio);
  const eskiFire = typeof audio.fire === "function" ? audio.fire.bind(audio) : null;
  for (const ad of SES_ADLARI) {
    const eski = typeof audio[ad] === "function" ? audio[ad].bind(audio) : null;
    if (eski) ESKI[ad] = eski;
    if (ad.indexOf("fire") === 0 && ad !== "fire" && eskiFire && !ESKI[ad]) ESKI[ad] = eskiFire;
    audio[ad] = function (carp, aralik) { if (SES_DOSYALARI.d[ad] && !silahYukleme[ad] && audio.ctx) silahYukle(ad); return play(ad, SES_HACIM[ad] * (carp > 0 && carp < 1 ? carp : 1), Array.isArray(aralik) ? { aralik } : undefined); }; // carp: isteğe bağlı kısma (BAL2: art arda balon bombaları); aralik: SFX3 perde aralığı [en, en]
  }
  // SLS1: silah anahtarı (envanter silahı ya da karakter anahtarı) → kendi ses kümesi. Karakterin ana silahı için oyun karakter anahtarını verir.
  const FIRE_VARYANT = {
    baloncuk: "fireBaloncuk", lazer: "fireLazer", yesil: "fireYesil", pompali: "firePompali", bazuka: "fireBazuka",
    yildiz: "fireYildiz", ejder: "fireEjder", gokkusagi: "fireGokkusagi",
    bumerang: "fireBumerang", pervane: "firePervane", testere: "fireTestere", // BMR1
    kinkin: "fireKinkin", veryi: "fireVeryi", kornet: "fireKornet", mark: "fireMark", kent: "fireKent", ponko: "firePonko",
    gul: "fireGul", rani: "fireRani", beti: "fireBeti", fanatik: "fireFanatik", silsen: "fireSilsen", sercin: "fireSercin",
  };
  audio.fire = function (gunKey, carp) { // SLS7: isteğe bağlı çarpan
    if (gunKey && !FIRE_VARYANT[gunKey] && !SES_TARIFLERI[gunKey] && typeof silahTaban === "function") gunKey = silahTaban(gunKey); // AZR4: nadir silah taban sesiyle
    // eşleme önce gelir: "yildiz" silahı eskiden altın-yıldız toplama sesine düşüyordu
    const ad = (gunKey && (FIRE_VARYANT[gunKey] || (SES_TARIFLERI[gunKey] ? gunKey : null))) || "fire";
    if (SES_DOSYALARI.d[ad] && !silahYukleme[ad]) silahYukle(ad); // ilk atıştan önce hazırlanmadıysa şimdi yüklenir (bu atışta sentez yedeği çalar)
    const _v = SES_HACIM[ad] || SES_HACIM.fire; // SLS7
    return play(SES_TARIFLERI[ad] ? ad : "fire", (carp > 0 && carp < 1) ? _v * carp : _v); // SLS7
  };
  // SLS1: silah seçilince / oyun başlayınca çağrılır: o silahın sesleri önceden yüklenir (açılışı yavaşlatmaz)
  let bekleyenSilah = null;
  audio.silahHazirla = function (gunKey) {
    if (gunKey && !FIRE_VARYANT[gunKey] && !SES_TARIFLERI[gunKey] && typeof silahTaban === "function") gunKey = silahTaban(gunKey); // AZR4
    const ad = gunKey && (FIRE_VARYANT[gunKey] || (SES_TARIFLERI[gunKey] ? gunKey : null));
    if (!ad) return Promise.resolve(false);
    const ek = { fireBumerang: ["bumerangYakala"], firePervane: ["bumerangYakala", "pervaneSek"], fireTestere: ["bumerangYakala", "testereDon"] }[ad]; // BMR1
    if (ek && audio.ctx) ek.forEach((a) => silahYukle(a));
    if (!audio.ctx) { bekleyenSilah = ad; return Promise.resolve(false); } // ses bağlamı henüz yok (ilk dokunuştan önce): init sonrası yüklenir
    return SES_DOSYALARI.d[ad] ? silahYukle(ad) : tamYukle(ad).then(() => true); // SES6: genel kuyruktaki silah sesinin kalan sürümleri de
  };
  // SES6: araç silahı → kendi ses kümesi (tank topu tankTop; bilinmeyen silah eski aracAtis)
  const ARAC_SILAH_SES = { top: "tankTop", su: "atisSu", isik: "atisIsik", balon: "atisBalon", plazma: "atisPlazma", kure: "atisKure",
    yumruk: "atisYumruk", uv: "isinUv", emme: "isinEmme" };
  audio.aracSilahSesAdi = (silah) => ARAC_SILAH_SES[silah] || "aracAtis";
  audio.aracSesHazirla = function (silah, tur) {
    const adlar = [audio.aracSilahSesAdi(silah)];
    if (silah === "yumruk") adlar.push("yumrukVurus");
    if (tur && typeof tur === "string") { // ARS1: türün kendi döngüleri (ve robotun sesi)
      const B = tur.charAt(0).toUpperCase() + tur.slice(1);
      for (const ad of ["aracRolanti" + B, "aracYuru" + B, "aracIvme" + B, "aracSurus" + B, "aracYavas" + B]) if (SES_DOSYALARI.d[ad]) adlar.push(ad); // ARS2: evre sesleri de
      if (tur === "robot") adlar.push("robotSes");
    }
    if (!audio.ctx) return Promise.resolve(false);
    return Promise.all(adlar.map((ad) => (SES_DOSYALARI.d[ad] ? silahYukle(ad) : tamYukle(ad)))).then(() => true); // tankTop genel kuyrukta: kalan sürümleri de
  };
  audio.silahSesAdi = (gunKey) => (gunKey && (FIRE_VARYANT[gunKey] || (SES_TARIFLERI[gunKey] ? gunKey : null))) || "fire";

  // ---------- tembel render: audio.init() sonrası tek tek ----------
  async function tamponUret(ad) {
    const tarif = SES_TARIFLERI[ad];
    if (!tarif) return null;
    const uzunluk = Math.ceil(SS_SR * tarif.sure);
    let b;
    try { b = new OfflineAudioContext(1, uzunluk, SS_SR); } catch (_) { return null; }
    try { tarif.uret(b, tarif.sure); } catch (_) { return null; }
    let buf;
    try { buf = await b.startRendering(); } catch (_) { return null; }
    const ch = buf.getChannelData(0);
    const n = ch.length;
    let toplam = 0, gecerli = 0;
    for (let i = 0; i < n; i++) {
      const v = ch[i];
      if (Number.isFinite(v)) { toplam += v; gecerli++; } else ch[i] = 0;
    }
    const ortalama = gecerli ? toplam / gecerli : 0;
    let tepe = 0;
    for (let i = 0; i < n; i++) {
      ch[i] -= ortalama; // DC ofsetini kaldır
      const a = Math.abs(ch[i]);
      if (a > tepe) tepe = a;
    }
    if (!(tepe > 1e-6)) return null;
    const k = SS_TEPE / tepe;
    const fade = Math.max(1, Math.floor(SS_SR * SS_FADE));
    for (let i = 0; i < n; i++) {
      let v = ch[i] * k;
      if (i < fade) v *= i / fade;
      if (i >= n - fade) v *= (n - 1 - i) / fade;
      ch[i] = v;
    }
    tamponlar[ad] = buf;
    return buf;
  }

  function hazirligiBaslat() {
    if (basladi || !audio.ctx) return;
    basladi = true;
    const liste = SES_ADLARI.filter((ad) => !tamponlar[ad]);
    let i = 0;
    const adim = () => {
      if (i >= liste.length) return;
      const ad = liste[i++];
      if (tamponlar[ad]) { setTimeout(adim, 0); return; } // VSE1: yedek çalınca öne alınıp hazırlanmış
      tamponUret(ad).then(() => {
        if (typeof requestIdleCallback === "function") requestIdleCallback(adim, { timeout: 120 });
        else setTimeout(adim, 0);
      }, () => setTimeout(adim, 0));
    };
    setTimeout(adim, 0);
    setTimeout(dosyalariYukle, 3000); // açılışı ağırlaştırma: müzik girişi ve canlı sesler (4 sn) ile yarışmaz
  }

  audio.init = function () {
    const r = eskiInit();
    hazirligiBaslat();
    if (bekleyenSilah && audio.ctx) { const s = bekleyenSilah; bekleyenSilah = null; if (SES_DOSYALARI.d[s]) silahYukle(s); else tamYukle(s); }
    return r;
  };
  audio.sesHazirMi = (ad) => !!tamponlar[ad];
  audio.sesHazirSayisi = () => Object.keys(tamponlar).length;
  audio.sesSure = (ad) => (tamponlar[ad] ? tamponlar[ad].duration : (SES_TARIFLERI[ad] ? SES_TARIFLERI[ad].sure : 0));
  audio.sesTampon = (ad) => tamponlar[ad] || null;
  audio.sesAdlari = SES_ADLARI.slice();
  audio.sesAktif = (ad) => aktifSay[ad] || 0;                   // SFX3: o efektten çalan ses sayısı (sınama)
  audio.sesSayisi = () => sesSayaci;                            // SFX3: çalan toplam ses
  audio.sesDosyalariYukle = () => dosyalariYukle().then(() =>   // sınama/önden yükleme: bütün sürümler yüklenince çözülür
    Promise.all(["a", "b", "c"].flatMap((g) => Object.keys(SES_DOSYALARI[g])).map(tamYukle)));
  audio.sesIlkYukle = dosyalariYukle;                           // yalnız ilk geçiş (her sesin ILK_SURUM sürümü)
  audio.sesDosyaSurumu = dosyaSurumu;                           // (ad, tuket) -> sıradaki sürüm no (0: dosya yok)
  audio.sesDosyaSayisi = (ad) => (dosyaTampon[ad] ? Object.keys(dosyaTampon[ad]).length : 0);
  audio.sesDosyaTampon = (ad, n) => (dosyaTampon[ad] && dosyaTampon[ad][n]) || null;
  window.SES_DOSYA_SURUM = Object.assign({}, DOSYA_SURUM);
  window.SES_SECIM = SES_SECIM; // SES5: yalnız bu sürümler çalar
  window.SES_ADLARI = SES_ADLARI.slice();
  window.sesDene = (ad) => audio[ad] && audio[ad]();
  if (audio.ctx) hazirligiBaslat();
})();
