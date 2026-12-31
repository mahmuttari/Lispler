/* ============================================================
   HAYALET AVCILARI
   Kızımız için yapılmış basit ve eğlenceli bir oyun.
   ============================================================ */
const SBT = Cekirdek.sabitler; // SRV6: oyun ve sunucu çekirdeği için ortak sabitler (cekirdek/sabitler.js)
const HIZ_ORAN = SBT.hizOran;  // HIZ1: hayalet, boss ve elit hızları eski değer × bu oran (tek ayar yeri: sabitler.js)

// ====== SES SİSTEMİ ======
const HIKAYE_SESLERI = ["hatira", "sahne", "dogru", "yanlis", "kopru-ac", "kopru-kilit", "harita", "arkadas", "rozet", "fener", "eve-donus"];
// SES1: canlı ülke objeleri, yuva canlıları ve ortam sesleri
const CANLI_SESLERI = ["panda", "komodo", "ejder-alev", "leylek", "fil", "penguen", "lemur", "zurafa",
  "flamingo", "gelada", "deve", "tavus", "kaplan", "kunduz", "aksolotl", "lama", "papagan", "yavru-ejder", "fare-kac", "yarasa-kac",
  "fare-cik", "selale", "lav", "timsah"];
// FSE1: fare çeşitleri. "fare-cik" ve "fare-kac" adları 10'ar sürüme (fare-cik-1..10) açılır; sürümler 4 sn sonra
// diğer canlı seslerle birlikte yüklenir. Eski iki dosya yalnız hiçbir sürüm yüklenmediyse yedek olarak çalar.
const FARE_SURUM = 10;
const FARE_VARYANT = { "fare-cik": "fare-cik-", "fare-kac": "fare-kac-" };
for (const ad of Object.keys(FARE_VARYANT)) for (let i = 1; i <= FARE_SURUM; i++) CANLI_SESLERI.push(FARE_VARYANT[ad] + i);
// MGR5: mağara canlıları (ElevenLabs, araclar/sfx_canli.py)
CANLI_SESLERI.push("mag-bocek-kac-1", "mag-bocek-kac-2", "mag-cirlak", "mag-kurbaga-1", "mag-kurbaga-2", "mag-sumuk", "mag-yarasa");
CANLI_SESLERI.push("yer-su-adim-1", "yer-su-adim-2", "yer-damla-1", "yer-damla-2", "yer-tas-kapi"); // SRN1
const audio = {
  ctx: null,
  enabled: true,
  samples: {},
  // Kategori ses seviyeleri (0..1). save.volumes ile değiştirilebilir
  volumes: { ghost: 1, fire: 1, sfx: 1, muzik: 0.6 },
  _preloaded: false,
  _lastSmallGhost: 0,
  _canliSon: {},        // SES1: canlı ses başına son çalma zamanı (ms)
  _canliAktif: 0,       // SES1: çalan canlı ses sayısı
  _ortam: { selale: null, lav: null }, // SES1: döngüsel ortam kaynakları
  _ortamBolum: 0,
  _canliRnd: 123456789, // SES1: tohumlu sayaç (Math.random yok)
  _fareTorba: new WeakMap(), // FSE1: yuva (anahtar nesne) başına { "fare-cik": {...}, "fare-kac": {...} } karıştırma torbası
  _fareGenel: {},            // FSE1: anahtarsız çağrılar için ortak torba
  // FSE1: bir sonraki sürüm numarası (1..10); torba boşalınca yeniden karıştırılır, yeni torbanın ilki öncekinin sonuncusu olamaz.
  // tuket=false: yalnız bakar (çalma reddedilirse sıra yanmaz). Yüklü olmayan sürüm atlanır; hiçbiri yüklü değilse 0.
  fareSurum(ad, anahtar, tuket = true) {
    const on = FARE_VARYANT[ad];
    if (!on) return 0;
    let kap = anahtar && typeof anahtar === "object" ? this._fareTorba.get(anahtar) : this._fareGenel;
    if (!kap) { kap = {}; this._fareTorba.set(anahtar, kap); }
    let K = kap[ad];
    if (!K) K = kap[ad] = { torba: [], son: 0 };
    if (!K.torba.length) {
      const t = [];
      for (let i = 1; i <= FARE_SURUM; i++) t.push(i);
      for (let i = t.length - 1; i > 0; i--) { // Fisher-Yates, tohumlu sayaç
        this._canliRnd = (Math.imul(this._canliRnd, 1103515245) + 12345) >>> 0;
        const j = (this._canliRnd >>> 8) % (i + 1);
        const x = t[i]; t[i] = t[j]; t[j] = x;
      }
      if (t[t.length - 1] === K.son) { const x = t[0]; t[0] = t[t.length - 1]; t[t.length - 1] = x; } // torba sondan çekilir
      K.torba = t;
    }
    for (let i = K.torba.length - 1; i >= 0; i--) {
      if (!this.samples["c:" + on + K.torba[i]]) continue; // henüz yüklenmemiş: bir sonrakine bak
      const n = K.torba[i];
      if (tuket) { K.torba.splice(i, 1); K.son = n; }
      return n;
    }
    // torbada yüklü sürüm kalmadı (kısmen yüklü): yüklü sürüm varsa torbayı yenile; hiç yoksa 0 (eski dosya yedek)
    let yuklu = false;
    for (let i = 1; i <= FARE_SURUM; i++) if (this.samples["c:" + on + i]) { yuklu = true; break; }
    if (!yuklu) return 0;
    K.torba = [];
    return this.fareSurum(ad, anahtar, tuket);
  },
  _v(cat) { const v = this.volumes && this.volumes[cat]; return v == null ? 1 : v; },
  init() {
    if (this.ctx) {
      if (this.ctx.state !== "running" && this.ctx.state !== "closed") { try { const sz = this.ctx.resume(); if (sz && sz.catch) sz.catch(() => {}); } catch (_) {} } // GZD1: iOS "interrupted" (arama/Siri sonrası) durumunda da uyanır
      this.preloadSamples();
      return;
    }
    try {
      // Android'de varsayılan "interactive" tampon donanımınki kadar küçüktür (~4 ms): işlemci yüklüyken (tek oyunculu
      // oyun ve oda kurucusu bütün benzetimi yürütür) tampon zamanında dolmazsa ses kesilir, sürekli müzikte cızırtı
      // olur. "balanced" Android'de 20 ms; efektler ~16 ms geç duyulur, fark edilmez (3.14.2)
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "balanced" });
      this.preloadSamples();
    } catch (e) {}
  },
  preloadSamples() {
    if (this._preloaded || !this.ctx) return;
    this._preloaded = true;
    this.loadSample("smallGhost", "sfx/kucuk-hayalet.m4a");
    this.loadSample("bigGhost", "sfx/buyuk-hayalet.m4a");
    for (const ad of HIKAYE_SESLERI) this.loadSample("h:" + ad, "sfx/hikaye/" + ad + ".m4a");
    // SES1: canlı sesler 4 sn sonra yüklenir; açılışta müzik girişinin çözülmesini geciktirmesin
    setTimeout(() => { for (const ad of CANLI_SESLERI) this.loadSample("c:" + ad, "sfx/canli/" + ad + ".m4a"); }, 4000);
  },
  async loadSample(key, url) {
    if (this.samples[key] || !this.ctx) return;
    try {
      const res = await fetch(url);
      const arr = await res.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(arr);
      this.samples[key] = buf;
    } catch (e) {}
  },
  // SES2: dünya noktasındaki sesin dinleyiciye göre { kazanc, pan, kesim } değeri.
  // Dinleyici: canlı oyuncu, yoksa kameranın ortası. Oyun yoksa null (konumsuz çalınır).
  konumSesi(x, y) {
    if (typeof game === "undefined" || !game) return null;
    const W = game.W || 360, H = game.H || 0, cam = game.camera || { x: 0, y: 0 };
    const p = game.player && !game.player.dead ? game.player : null;
    if (!p && !game.camera) return null;
    const lx = p ? p.x : cam.x + W / 2, ly = p ? p.y : cam.y + H / 2;
    const d = Math.hypot(x - lx, y - ly);
    // Kazanç (SES3, dik eğri): 140 px'e kadar tam; ötesinde (140/d)^1,6 (300 px ≈ 0,30; 400 px ≈ 0,19; 600 px ≈ 0,09);
    // 900 px'ten sonra ayrıca sıfıra doğru söner, 1100 px ve ötesi 0 (çalmaz)
    let kazanc = d <= 140 ? 1 : Math.pow(140 / d, 1.6);
    if (d >= 1100) kazanc = 0;
    else if (d > 900) kazanc *= (1100 - d) / 200;
    // Yön: tam sağ/sol değil, en çok 0,85
    const pan = Math.max(-1, Math.min(1, (x - lx) / (W * 0.6))) * 0.85;
    // Uzaktaki ses boğuk gelir: alçak geçiren süzgeç 18 kHz'den 1,2 kHz'e logaritmik iner
    const kesim = d <= 140 ? 18000 : d >= 1100 ? 1200 : 18000 * Math.pow(1200 / 18000, (d - 140) / 960);
    return { kazanc, pan, kesim };
  },
  // SES3: canlı konumlu sesler. Başlangıçta bir kez hesaplanan kazanç/yön, çok saniyelik hayalet sesi sürerken
  // hayalet yaklaşıp uzaklaşınca bayatlıyordu. Artık her ses bir "izle" nesnesini ({x, y, hp}) izler;
  // sesGuncelle() ~50 ms'de bir değerleri yeniden hesaplar, setTargetAtTime ile yumuşak uygular.
  _sesler: [],           // etkin konumlu sesler { src, gain, pan, suzgec, vol, izle }
  _sesSon: 0,
  SES_EN_COK: 6,
  _izleCanli(izle) {
    if (!izle) return false;
    if (izle.hp != null && izle.hp <= 0) return false;
    return typeof game !== "undefined" && !!game && !!game.ghosts && game.ghosts.indexOf(izle) >= 0;
  },
  _sesBitir(S, sonum) {
    if (S.bitti) return;
    S.bitti = true;
    const i = this._sesler.indexOf(S);
    if (i >= 0) this._sesler.splice(i, 1);
    const t = this.ctx ? this.ctx.currentTime : 0;
    if (sonum && this.ctx) {
      // ölen hayaletin sesi 0,15 sn'de söner, sonra kaynak durur
      if (S.gain.gain.setTargetAtTime) S.gain.gain.setTargetAtTime(0, t, 0.05);
      else S.gain.gain.setValueAtTime(0, t);
      try { S.src.stop(t + 0.2); } catch (e) {}
    } else {
      try { S.src.stop(); } catch (e) {}
    }
  },
  sesGuncelle(zorla) {
    const L = this._sesler;
    if (!L.length) return;
    if (!this.enabled || !this.ctx || typeof game === "undefined" || !game || !game.running) {
      while (L.length) this._sesBitir(L[L.length - 1], false);
      return;
    }
    const now = performance.now();
    if (!zorla && now - this._sesSon < 50) return;
    this._sesSon = now;
    const t = this.ctx.currentTime;
    for (let i = L.length - 1; i >= 0; i--) {
      const S = L[i];
      if (!this._izleCanli(S.izle)) { this._sesBitir(S, true); continue; }
      const k = this.konumSesi(S.izle.x, S.izle.y);
      if (!k) continue;
      const g = S.vol * k.kazanc;
      if (S.gain.gain.setTargetAtTime) S.gain.gain.setTargetAtTime(g, t, 0.06); else S.gain.gain.setValueAtTime(g, t);
      if (S.suzgec) { if (S.suzgec.frequency.setTargetAtTime) S.suzgec.frequency.setTargetAtTime(k.kesim, t, 0.06); else S.suzgec.frequency.setValueAtTime(k.kesim, t); }
      if (S.pan) { if (S.pan.pan.setTargetAtTime) S.pan.pan.setTargetAtTime(k.pan, t, 0.06); else S.pan.pan.setValueAtTime(k.pan, t); }
    }
  },
  playSample(key, vol, konum, izle) {
    if (!this.enabled || !this.ctx) return false;
    const buf = this.samples[key];
    if (!buf) return false;
    vol = vol == null ? 0.7 : vol;
    if (konum && !(konum.kazanc > 0)) return false;
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buf;
    let suzgec = null, panci = null;
    if (!konum) {
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      src.connect(gain).connect(this._cikis());
    } else {
      // SES2: kaynak → süzgeç → (varsa) sağ-sol → kazanç → çıkış
      suzgec = this.ctx.createBiquadFilter();
      suzgec.type = "lowpass";
      suzgec.frequency.setValueAtTime(konum.kesim, this.ctx.currentTime);
      gain.gain.setValueAtTime(vol * konum.kazanc, this.ctx.currentTime);
      src.connect(suzgec);
      let dugum = suzgec;
      if (this.ctx.createStereoPanner) {
        const pan = panci = this.ctx.createStereoPanner();
        pan.pan.setValueAtTime(konum.pan, this.ctx.currentTime);
        dugum.connect(pan);
        dugum = pan;
      }
      dugum.connect(gain).connect(this._cikis());
    }
    if (konum && izle) {
      // SES3: en çok SES_EN_COK canlı ses; doluysa en eskisi söndürülür
      if (this._sesler.length >= this.SES_EN_COK) this._sesBitir(this._sesler[0], true);
      const S = { src, gain, pan: panci, suzgec, vol, izle, bitti: false };
      this._sesler.push(S);
      src.onended = () => { if (!S.bitti) { S.bitti = true; const i = this._sesler.indexOf(S); if (i >= 0) this._sesler.splice(i, 1); } try { src.disconnect(); gain.disconnect(); } catch (e) {} };
    }
    src.start();
    return true;
  },
  smallGhost(x, y, izle) {
    // SES2: konum verilmişse duyulmayan uzak hayalet çalmaz ve kısıt yemez
    const konum = x == null || y == null ? null : this.konumSesi(x, y);
    if (konum && !(konum.kazanc > 0)) return;
    // Aynı anda 20+ hayalet patlamamak için 250 ms global throttle
    const now = performance.now();
    if (now - this._lastSmallGhost < 250) return;
    this._lastSmallGhost = now;
    this.playSample("smallGhost", 0.45 * this._v("ghost"), konum || undefined, izle);
  },
  // duyuru: boss doğuş anonsu; çok uzakta bile çok kısık duyulur (ekranda "BOSS!" yazısı da çıkar)
  bigGhost(x, y, duyuru, izle) {
    const konum = x == null || y == null ? null : this.konumSesi(x, y);
    if (konum && duyuru && konum.kazanc < 0.12) { konum.kazanc = 0.12; izle = undefined; } // duyuru: sabit asgari düzey, canlı izlenmez
    if (konum && !(konum.kazanc > 0)) return; // duyulmayan boss için bip yedeği de çalmaz
    if (!this.playSample("bigGhost", 0.8 * this._v("ghost"), konum || undefined, izle)) this.boss();
  },
  hikayeSes(ad, vol) {
    return this.playSample("h:" + ad, (vol == null ? 0.6 : vol) * this._v("sfx"));
  },
  // SES1: dünya noktasından canlı ses. En çok 450 ms'de bir aynı ses, aynı anda en çok 3 kaynak.
  // FSE1: fare adları (fare-cik, fare-kac) 10 sürümden birine açılır; anahtar (yuva nesnesi) o yuvanın torbasını seçer.
  // Hız sınırı çeşitten bağımsızdır (grup adıyla): aynı grup 450 ms'de bir.
  canliSes(ad, x, y, temel = 0.55, perde = 1, anahtar = null) {
    if (!this.enabled || !this.ctx) return false;
    if (typeof game === "undefined" || !game || !game.running || game.paused || game.menude) return false;
    const surum = FARE_VARYANT[ad] ? this.fareSurum(ad, anahtar, false) : 0;
    const buf = this.samples["c:" + (surum ? FARE_VARYANT[ad] + surum : ad)];
    if (!buf) return false;
    const W = game.W || 0, H = game.H || 0, cam = game.camera || { x: 0, y: 0 };
    const p = game.player && !game.player.dead ? game.player : null;
    const px = p ? p.x : cam.x + W / 2, py = p ? p.y : cam.y + H / 2;
    const d = Math.hypot(x - px, y - py);
    const vol = (temel == null ? 0.55 : temel) * this._v("sfx") * Math.max(0, Math.min(1, 1 - d / 700));
    if (vol < 0.04) return false;
    const now = performance.now();
    if (now - (this._canliSon[ad] || -1e9) < 450) return false;
    if (this._canliAktif >= 3) return false;
    this._canliSon[ad] = now;
    if (surum) this.fareSurum(ad, anahtar, true); // çalma kesinleşti: torbadan düş
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buf;
    if (perde !== 1 && src.playbackRate) src.playbackRate.value = perde; // YUV3: kaçış sesi perdesi (fare için FSE1: ±%7)
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    src.connect(gain);
    let node = gain;
    if (this.ctx.createStereoPanner) {
      const pan = this.ctx.createStereoPanner();
      const panDeger = W ? Math.max(-1, Math.min(1, (x - (cam.x + W / 2)) / (W / 2))) * 0.6 : 0;
      pan.pan.setValueAtTime(panDeger, this.ctx.currentTime);
      gain.connect(pan);
      node = pan;
    }
    node.connect(this._cikis());
    this._canliAktif++;
    let bitti = false;
    src.onended = () => { if (bitti) return; bitti = true; this._canliAktif = Math.max(0, this._canliAktif - 1); };
    try { src.start(); } catch (e) { src.onended(); return false; }
    return true;
  },
  // SES1: şelale/lav döngü kaynakları. En yakın kaynağa göre ses; 500 px içinde başlar, 560 px dışında durur.
  _ortamlariDurdur() {
    for (const tur of ["selale", "lav"]) {
      const O = this._ortam[tur];
      if (!O) continue;
      try { O.src.stop(); } catch (e) {}
      try { O.src.disconnect(); } catch (e) {}
      this._ortam[tur] = null;
    }
  },
  ortamDurdur() { this._ortamlariDurdur(); },
  _ortamKaynak(tur, d, x, y) {
    let O = this._ortam[tur];
    if (d > 560) { if (O) { try { O.src.stop(); } catch (e) {} try { O.src.disconnect(); } catch (e) {} this._ortam[tur] = null; } return; }
    if (d > 500 && !O) return;
    if (!O) {
      if (!this.ctx || !this.samples["c:" + tur]) return;
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = this.samples["c:" + tur];
      src.loop = true;
      gain.gain.setValueAtTime(0, this.ctx.currentTime);
      src.connect(gain).connect(this._cikis());
      try { src.start(); } catch (e) { return; }
      O = this._ortam[tur] = { src, gain, x, y };
    }
    const hedef = 0.35 * this._v("sfx") * Math.max(0, Math.min(1, 1 - d / 500));
    O.x = x; O.y = y;
    if (O.gain.gain.setTargetAtTime) O.gain.gain.setTargetAtTime(hedef, this.ctx.currentTime, 0.25);
    else O.gain.gain.setValueAtTime(hedef, this.ctx.currentTime);
  },
  ortamGuncelle() {
    this.sesGuncelle(); // SES3: konumlu hayalet seslerini güncel konuma göre ayarla
    if (!this.enabled || !this.ctx) { this._ortamlariDurdur(); return; }
    if (typeof game === "undefined" || !game || !game.running || game.paused || game.menude) { this._ortamlariDurdur(); return; }
    if (this._ortamBolum !== game.level) { this._ortamlariDurdur(); this._ortamBolum = game.level; }
    const W = game.W || 0, H = game.H || 0, cam = game.camera || { x: 0, y: 0 };
    const p = game.player && !game.player.dead ? game.player : null;
    const px = p ? p.x : cam.x + W / 2, py = p ? p.y : cam.y + H / 2;
    const gor = (x, y) => x > cam.x - 600 && x < cam.x + W + 600 && y > cam.y - 600 && y < cam.y + H + 600;
    let enSelale = null, enSelaleD = Infinity, enLav = null, enLavD = Infinity;
    if (typeof yolculukAcik === "function" && yolculukAcik() && game._yolculukDuzen) {
      for (const z of game._yolculukDuzen.zones || []) {
        for (const dm of z._gecitDusmeler || []) {
          const x = dm.x, y = dm.y;
          if (!gor(x, y)) continue;
          const d = Math.hypot(x - px, y - py);
          if (d < enSelaleD) { enSelaleD = d; enSelale = { x, y }; }
        }
      }
    }
    for (const o of game.lavas || []) {
      const x = o.x + o.w / 2, y = o.y + o.h / 2;
      if (!gor(x, y)) continue;
      const d = Math.hypot(x - px, y - py);
      if (d < enLavD) { enLavD = d; enLav = { x, y }; }
    }
    if (enSelale) this._ortamKaynak("selale", enSelaleD, enSelale.x, enSelale.y);
    else this._ortamKaynak("selale", Infinity, 0, 0);
    if (enLav) this._ortamKaynak("lav", enLavD, enLav.x, enLav.y);
    else this._ortamKaynak("lav", Infinity, 0, 0);
  },
  // VSE1 (6 Aralık 2026, oynanış videosu): müzik + bütün efektler tek son sınırlayıcıdan geçer; toplam 1'i aşıp kırpılmaz
  // (videoda dakikada bir tepe 1,0'a dayanıyordu, 226 kırpılmış örnek). Sıkıştırıcı + yumuşak tavan (tanh, ±0,98).
  _cikis() {
    const c = this.ctx;
    if (!c) return null;
    if (typeof c.createDynamicsCompressor !== "function") return c.destination; // sınırlayıcısız (eski/sahte) bağlam
    if (!this._sonCikis || this._sonCikisCtx !== c) {
      const l = c.createDynamicsCompressor();
      l.threshold.value = -6; l.knee.value = 4; l.ratio.value = 20; l.attack.value = 0.002; l.release.value = 0.15;
      let son = l;
      if (c.createWaveShaper) {
        const w = c.createWaveShaper(), N = 1025, egri = new Float32Array(N);
        for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 2 - 1; egri[i] = Math.abs(x) < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28)); }
        w.curve = egri;
        l.connect(w); son = w;
      }
      son.connect(c.destination);
      this._sonCikis = l; // giriş: sıkıştırıcının kendisi
      this._sonCikisCtx = c;
    }
    return this._sonCikis;
  },
  _eskiHedef: null, // VSE1: ses-sentez yedek (eski) sesi çalarken ana() zinciri
  beep(freq, dur, type, vol) {
    if (!this.enabled || !this.ctx) return;
    type = type || "sine";
    vol = vol == null ? 0.18 : vol;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this._eskiHedef || this._cikis());
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },
  slide(f1, f2, dur, type, vol) {
    if (!this.enabled || !this.ctx) return;
    type = type || "triangle";
    vol = vol == null ? 0.18 : vol;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this._eskiHedef || this._cikis());
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },
  noise(dur, vol) {
    if (!this.enabled || !this.ctx) return;
    vol = vol == null ? 0.15 : vol;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buf;
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    src.connect(gain).connect((this._eskiHedef || this._cikis()));
    src.start();
  },
  click()  { const v = this._v("sfx"); this.beep(900, 0.05, "square", 0.10 * v); },
  toast()  { const v = this._v("sfx"); this.beep(660, 0.07, "sine", 0.10 * v); },
  fire()   { const v = this._v("fire"); this.beep(820, 0.05, "triangle", 0.07 * v); },
  hit()    { const v = this._v("sfx"); this.beep(220, 0.06, "square", 0.10 * v); },
  zap()    { const v = this._v("sfx"); this.slide(1800, 2600, 0.10, "sawtooth", 0.12 * v); setTimeout(() => this.beep(3200, 0.06, "square", 0.10 * v), 70); setTimeout(() => this.beep(2400, 0.05, "square", 0.08 * v), 150); },
  kill()   { const v = this._v("sfx"); this.slide(700, 1100, 0.18, "triangle", 0.16 * v); },
  boss()   { const v = this._v("ghost"); this.slide(220, 90, 0.5, "sawtooth", 0.20 * v); },
  bossDie(){ const v = this._v("sfx"); this.slide(150, 800, 0.4, "sawtooth", 0.22 * v); setTimeout(() => this.beep(1000, 0.18, "triangle", 0.18 * v), 350); },
  damage() { const v = this._v("sfx"); this.slide(300, 90, 0.25, "sawtooth", 0.22 * v); },
  pickup() { const v = this._v("sfx"); this.beep(1100, 0.06, "sine", 0.04 * v); }, // SLS5/SLS6: yedek bip de kısık (0,12 → 0,07 → 0,04)
  gem()    { const v = this._v("sfx"); this.beep(1500, 0.10, "sine", 0.15 * v); setTimeout(() => this.beep(2000, 0.10, "sine", 0.13 * v), 60); },
  emerald(){ const v = this._v("sfx"); this.slide(800, 1600, 0.25, "sine", 0.16 * v); },
  win()    {
    const v = this._v("sfx");
    this.beep(523, 0.10, "triangle", 0.18 * v);
    setTimeout(() => this.beep(659, 0.10, "triangle", 0.18 * v), 110);
    setTimeout(() => this.beep(784, 0.18, "triangle", 0.18 * v), 220);
    setTimeout(() => this.beep(1047, 0.25, "triangle", 0.18 * v), 380);
  },
  lose()   {
    const v = this._v("sfx");
    this.slide(440, 220, 0.3, "sawtooth", 0.20 * v);
    setTimeout(() => this.slide(330, 110, 0.5, "sawtooth", 0.22 * v), 280);
  },
  buy()    { const v = this._v("sfx"); this.beep(700, 0.06, "square", 0.12 * v); setTimeout(() => this.beep(1100, 0.10, "triangle", 0.14 * v), 60); },
  unlock() {
    const v = this._v("sfx");
    this.beep(660, 0.08, "triangle", 0.16 * v);
    setTimeout(() => this.beep(880, 0.08, "triangle", 0.16 * v), 90);
    setTimeout(() => this.beep(1175, 0.16, "triangle", 0.18 * v), 180);
  },
  heart() {
    const v = this._v("sfx");
    this.beep(523, 0.08, "triangle", 0.20 * v);
    setTimeout(() => this.beep(659, 0.08, "triangle", 0.20 * v), 80);
    setTimeout(() => this.beep(880, 0.10, "triangle", 0.22 * v), 160);
    setTimeout(() => this.beep(1175, 0.18, "triangle", 0.24 * v), 260);
  },
  levelUp(){
    const v = this._v("sfx");
    this.beep(523, 0.08, "triangle", 0.16 * v);
    setTimeout(() => this.beep(784, 0.08, "triangle", 0.16 * v), 90);
    setTimeout(() => this.beep(1047, 0.18, "triangle", 0.18 * v), 180);
  },
};

// ====== ONLINE / MULTIPLAYER (Firebase JS SDK) ======
const RTDB_URL = "https://hayalet-avcilari-default-rtdb.europe-west1.firebasedatabase.app";
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCEEVvj49yaZBxAJe78EjeUZBlpJaFyouU",
  databaseURL: RTDB_URL,
  projectId: "hayalet-avcilari",
  authDomain: "hayalet-avcilari.firebaseapp.com", // GWB1: web sitesinde Google girişi açılır penceresi bu alan üzerinden döner
};
const ROOM_LIST_TTL_MS = 60000; // listener'lar real-time, sadece zombie temizlik için

// Firebase init
let _fbDb = null;
function fbDb() {
  if (_fbDb) return _fbDb;
  if (typeof firebase === "undefined") {
    console.error("Firebase SDK yüklenmedi");
    return null;
  }
  if (!firebase.apps || firebase.apps.length === 0) {
    firebase.initializeApp(FIREBASE_CONFIG);
  }
  _fbDb = firebase.database();
  return _fbDb;
}

// ====== FIREBASE AUTH (anonim giriş) ======
// Çevrimiçi oda, kodlu yedek ve şampiyonlar listesi kayıtları auth.uid'e bağlıdır (firebase/README.md).
// Oturum yoksa anonim giriş yapılır; Google ile girişte bu anonim hesap Google'a yükseltilir (uid aynı kalır).
function fbAuth() {
  try {
    if (!fbDb() || !firebase.auth) return null;
    return firebase.auth();
  } catch (_) { return null; }
}

// Kayıtlı oturum (anonim ya da Google) yüklenince çözülür; ondan önce anonim giriş Google oturumunu ezebilir
let _authIlkDurum = null;
function authIlkDurum(auth) {
  if (!_authIlkDurum) {
    _authIlkDurum = new Promise((resolve) => {
      let kapat = null, geldi = false;
      kapat = auth.onAuthStateChanged(() => { geldi = true; resolve(); if (kapat) kapat(); });
      if (geldi) kapat();
    });
  }
  return _authIlkDurum;
}

let _anonimGiris = null;
async function fbKullanici() {
  const auth = fbAuth(); if (!auth) return null;
  await authIlkDurum(auth);
  if (auth.currentUser) return auth.currentUser;
  if (!_anonimGiris) {
    _anonimGiris = auth.signInAnonymously()
      .then((r) => r.user, (e) => { console.error("signInAnonymously", e); return null; })
      .finally(() => { _anonimGiris = null; }); // başarısızsa sonraki çağrı yeniden dener
  }
  return _anonimGiris;
}

// Giriş en çok ms kadar beklenir (yavaş ağda ekran takılmasın); süre dolarsa null
function fbKullaniciBekle(ms) {
  return Promise.race([fbKullanici(), new Promise((r) => setTimeout(() => r(null), ms))]);
}

// Çevrimiçi oyuncu kimliği: auth.uid. Giriş olmazsa (internet yok, sağlayıcı kapalı) null: kurallar girişsiz
// yazımı reddeder, oda kurma/katılma "bağlanılamadı" der (3.10.2'deki eski "u_" kimliği yedeği 3.10.3'te kalktı).
async function onlineKimlik() {
  const u = await fbKullaniciBekle(10000);
  return (u && u.uid) || null;
}
function baglantiYok() {
  const msg = t("⚠ Firebase'e bağlanılamadı — internetini kontrol edip yeniden dene.");
  setOnlineStatus(msg);
  return msg;
}

// SDK helper — mevcut rtdb.X çağrıları için geri uyumlu wrapper
const rtdb = {
  get: async (path) => {
    try {
      const db = fbDb(); if (!db) return null;
      const snap = await db.ref(path).get();
      return snap.exists() ? snap.val() : null;
    } catch (e) { online.lastError = e.message; console.error("rtdb.get", path, e); return null; }
  },
  put: async (path, body) => {
    try {
      const db = fbDb(); if (!db) return null;
      await db.ref(path).set(body);
      return body;
    } catch (e) { online.lastError = e.message; console.error("rtdb.put", path, e); return null; }
  },
  patch: async (path, body) => {
    try {
      const db = fbDb(); if (!db) return null;
      await db.ref(path).update(body);
      return body;
    } catch (e) { online.lastError = e.message; console.error("rtdb.patch", path, e); return null; }
  },
  post: async (path, body) => {
    try {
      const db = fbDb(); if (!db) return null;
      const ref = await db.ref(path).push(body);
      return { name: ref.key };
    } catch (e) { online.lastError = e.message; console.error("rtdb.post", path, e); return null; }
  },
  remove: async (path) => {
    try {
      const db = fbDb(); if (!db) return null;
      await db.ref(path).remove();
      return null;
    } catch (e) { online.lastError = e.message; console.error("rtdb.remove", path, e); return null; }
  },
};

// Oturum durumu
const online = {
  uid: null,
  roomId: null,
  isHost: false,
  selectedMax: 6,        // Oda Kur'un varsayılanı: en büyük oda (3.12.2'den beri 6, kurallar 2–6)
  selectedKip: "normal", // Oda Kur: "normal" | "tur" (3.14.0 Dünya Turu odası)
  selectedUlke: 0,       // Oda Kur: Dünya Turu odasının ülkesi (açık ülkelerden; 0 = en ileri açık ülke)
  turSonUlke: null,      // istemci: son uygulanan ülke (damga için; ortadan katılanda ilk durumda null)
  ortadanKatildi: false, // oyun sürerken katıldı: müzik teaser'sız başlar
  cachedRoom: null,      // { name, maxPlayers, hostUid, hostName, status, players, tur, level, yj }
  // Oyun içi senkronizasyon
  mode: null,            // null | "host" | "client"
  pushTimer: null,       // MP_PUSH_MS'de bir mpPush
  remotePlayers: {},     // { uid: { name, charKey, costumeIdx, x, y, hp, maxHp, dead, … ara değerleme tamponu } }
  pendingEvents: [],     // istemci → host olay kuyruğu (vuruş, para alma, cephane)
  sonDurum: 0,           // istemci: host'tan son durumun geldiği an (performance.now)
  kurucuNabiz: 0,        // NBZ1 istemci: kurucunun oyuncu kaydındaki lastSeen'in son değiştiği an (performance.now)
  durumAkis: null,       // istemci: durum görüntülerinin geliş düzeni ve oynatma gecikmesi (akisYeni)
  sunucuFarki: 0,        // .info/serverTimeOffset
  alinanlar: new Set(),  // istemci: aldığım paraların kimlikleri (host silene kadar yeniden görünmesin)
  _aldBekleyen: new Map(), // istemci: host onayı bekleyen değerli toplanabilirler (kimlik → ödül)
  _aldYok: false,        // kural "ald" alanını kabul etmiyor: durum yazımı onsuz sürer
  _yjYok: false,         // kural yolculuk (kp/bz/ab/aw) alanlarını kabul etmiyor: eski harita
  _sdYok: false,         // SND2: kural sandık maskesini (sd) kabul etmiyor: durum yazımı onsuz sürer
  vuranlar: new Set(),   // istemci: bana çarpan / vurduğum düşman mermilerinin kimlikleri
  vurduklarim: new Map(),// istemci: hayalet kimliği → son vuruşum (yakalananı kendime saymak için)
  baslatiliyor: false,   // host BAŞLAT'a bastı, durum dinleyicisi oyunu ikinci kez açmasın
  ayriliyor: false,      // odadan çıkılıyor, dinleyici olayları yok sayılır
  // Firebase dinleyicileri
  _odaDinleyicileri: [],
  _durumDinleyici: null,
  _roomListRef: null,
  _roomListListener: null,
  _eventsRef: null,
  _eventsListener: null,
  _nabiz: null,
};

// Senk ayarları
const MP_PUSH_MS = 100;        // kendi kaydımı ve (host) oyun durumunu yazma aralığı (10 Hz)
const ARA_GECIKME_MS = 110;    // istemci görüntüleri en az bu kadar geriden ara değerler (düzenli ağda)
const ARA_GECIKME_TAVAN_MS = 350; // düzensiz ağda oynatma gecikmesi en çok buna çıkar
const ARA_KOPUK_MS = 600;      // bundan uzun sessizlik aralık ölçüsüne girmez; nesne o ana kadar yerinde sayılır
const ARA_ARALIK_ALT_MS = 80;  // iki görüntü bundan sık gönderilmiş olamaz (yazım aralığı 100 ms): yığılan görüntüler açılır
const ARA_DUZELTME_MS = 110;   // eğri değişince ekrandaki yer yeni eğriye bu sürede (üstel) yumuşakça oturur
const ARA_ERIME_GERI = 0.7;    // yürüyen nesnede düzeltme, karedeki adımın en çok bu kesri kadar geriye çeker (geri yürümez)
const ARA_ERIME_ILERI = 1;     // … ve en çok bu kesri kadar ileri iter (en çok iki kat hızla yetişir)
const ARA_ERIME_IVME = 0.35;   // yetişme hızı kareden kareye en çok adımın bu kesri kadar artar
const ARA_OTURT_MESAFE = 200;  // bundan büyük sapma eritilmez, nesne doğru yere oturtulur
const GORUNTU_SAYI = 8;        // nesne başına tutulan görüntü
const ILERI_KESTIRIM_MS = 120; // yeni görüntü gecikirse son hızla en çok bu kadar sürelik yol ileri kestirilir (hız üstel söner)
const AKIS_DAMGA_ESIK = 3;     // art arda bu kadar damgalı görüntüden sonra gönderenin saati kullanılır
const AKIS_DAMGA_SIK_MS = 15;  // damgalı akışta iki görüntü arası en az bu kadar
const AKIS_GEC_TAVAN_MS = 200; // geç kalma payı en çok bu kadar büyür (daha uzun takılmayı ileri kestirim ve yetişme karşılar)
const AKIS_SAAT_SICRAMA_MS = 1500; // gönderenin saati bu kadar oynarsa (kurucu değişti, saat ayarı) fark yeniden kurulur
const UZAK_YURU_HIZ = 35 * HIZ_ORAN;      // uzaktaki oyuncu bu hızın (px/sn) üstünde yürüyor sayılır …
const UZAK_DUR_HIZ = 12 * HIZ_ORAN;       // … bunun altına inince durur (iki eşik: canlandırma titremez)
const ISINLA_MESAFE = 260;     // bundan uzun sıçrama ara değerlenmez, ışınlanır
const HOST_BEKLEME_MS = 2500;  // host'tan bu kadar durum gelmezse "Host bekleniyor"
const MP_YOLDA_TAVAN = 5;      // onayı beklenen yazım bu sayıya varınca yenisi gönderilmez (yavaş ağda kuyruk büyümez)
let _mpYolda = 0, _durumYolda = 0;
let _sonPickupImza = "", _sonOyuncuKaydi = {}, _sonTamKayit = 0;
const AV_ARALIK_MS = 400;      // hayalet sayım (av) değişince en çok bu aralıkla yazılır (tur sonu sıralaması)
let _sonAv = -1, _avZamani = 0;

// ====== KAYIT SİSTEMİ ======
const SAVE_KEY = "hayaletAvcilariSave_v1";
const LEADERBOARD_KEY = "hayaletAvcilariLeaderboard_v1";
const LEADERBOARD_MAX = 500; // 3.16.1, kullanıcı: "Şampiyon listesi ilk 500 göstersin" (eskiden 10)
const VERSION_KEY = "hayaletAvcilariLastSeenVersion";

// ====== SÜRÜM NOTLARI ======
const APP_VERSION = "3.35.0";
const UPDATE_NOTES = {
  // Mağaza notu aynı satırlar; her dilde 500 karakterin altında kalsın diye Dünya Turu'nun satırları (3.14.0) yok
  // 3.15.0 incelemedeyken 3.15.1 gelebilir: 3.15.0'ın satırları ve düzeltme (mağaza notu aynı satırlar, ≤ 500)
  // 3.17.0 (kullanıcı: "Yarasalar uçuşsun ormanda. Arada şimşek çakan bulutlar gezinsin. Bosun üzerinde."): 3.16.2
  // gönderilmeden geldi, onun satırları da var; 🌉 ve 🌿 (3.15.0'dan beri yayında) 500 sınırı için çıktı
  // 3.18.0 (kullanıcı: "Animasyonlar ekleyebilirsin, statik olmak zorunda değil"; "tornado efekti çok güzel olsun,
  // hayaletleri savura savura yok etsin"): kod animasyonları (anim.js) ve yeni kasırga; 🎬 ve 🐊 (yayında) 500 sınırı
  // için çıktı
  // 3.19.0 (kullanıcı: "karakterleri mevcut görünümlerinden esinlenerek tamamen baştan oluşturt, 3D olsun, animasyonlu
  // duruş, hareket ve atış"): 3D görünümlü karakterler ve silahlar (ChatGPT; kod Evren); 🐾 (yayında) 500 sınırı için çıktı
  // 3.22.0 (kullanıcı, 29 Kasım: "Bitince yayınla"): ünlü yapılar, Dostluk Haritası, çeşit çeşit sandık, parlayan ev kapısı,
  // sürüye atılan bomba ve canlı hayvanlar, takılmayan hayaletler; 👥 ve ⚖️ satırları 500 sınırı için çıktı
  // 3.22.1 (kullanıcı, 29 Kasım: "Zemin takılmasını da düzelt, sonra yayınla"): zemin parçası, hayalet yol ızgarası ve
  // resim önbelleği takılmaları giderildi, 3D yavaş telefonda kapanmıyor; 3.22.0'ın 💣 ve 👻 satırları 500 sınırı için çıktı
  // 3.23.0 (kullanıcı, 1 Aralık: "Yayınla"): gezen hayvanlar ve sesleri, çevrimiçi akıcılık, yeni 3D avcılar, iki sürümlü
  // ülke müzikleri, fare/yarasa kaçışları
  // 3.24.0 (kullanıcı, 1 Aralık: "Yayınla"): BEC1/BEC2 elle nişan, elit hayaletler, boss vuruş ödülü; 3.23.0'ın iki satırı da
  // 3.24.1 (kullanıcı, 1 Aralık: "Bu hâliyle tekrar yayınla"): MEN4 menü avcısı kaidede, ışığın içinde
  // 3.25.0 (kullanıcı, 2 Aralık: "Tüm işler bitince yayınla"): bombardıman balonu, ülkeye özel hayalet/bot/yuva/donatı,
  // boss vuruşları, kodla patlama ve soğuyan iz, ElevenLabs ses efektleri, menü düzeni, akıcılık
  // 3.28.0 (kullanıcı, 4 Aralık: "Yayınla"; tam sınama temiz çıkınca): Meshy 3D avcılar ve 24 kostüm (MSH2-6), 3D'siz telefonda kare
  // tablosu (avcı ve araç: MSH6, ARC8), jet çanta sırtta (JET1), Güllu yay tutuşu (GUL2), canlı güç halkası (AUR2), timsah uçan
  // aracı ısırmaz ve araçlar köprü kenarına çıkmaz (ARC9), silah dengesi (DNG5), delen mermi (DLN1); mağaza notu 8 satır (≤ 500)
  // 3.28.1 (kullanıcı, 4 Aralık: "Kalkanı 5 atışta parçalansın … Hepsi bitince yayınla"): KLK1 kalkan 5 engellemede kırılır;
  // 3.28.0 henüz güncellemeyenler için onun satırları da gösterilir (ilk satır yeni)
  // 3.28.2 (kullanıcı, 5 Aralık: "Robotun atışı kendi üstünde patlıyor"): YMR1 yumruk hedefe iner, VKM1 vakum güçlü hayaleti
  // temas mesafesine çekmez, zeplin balonu hayaleti zepline savurmaz (ATS1: 10 aracın atışı); 3.28.1 satırları da gösterilir.
  // Ekler (5 Aralık): KLK2 kalkan çatlar, SLS1 silah sesleri, HYV1 3D timsah/pet, BYZ1 boss yüzü, TPM3 tepme, KLM1 orkestra, KPR4/ROB2, UBT1 ülke botu aksesuarları
  // 3.28.3 (kullanıcı, 5 Aralık: "sınamaları sen yap … gecikmeleri gör düzelt", "bitince yayınla", "A, Play'e sen yükle"): TAK2/BAS3 bölüm
  // başı takılması, ULK2 kutlama kartı, MNM1 menü müziği, TRK1 horon ve MUZ2 tam parça (TR/MN/KL), BOT4/BOT5 sakin bot, SES6/TNK1 sesler,
  // HVR1/ATS2 araç atışları; 3.28.2 satırları da gösterilir
  // 3.29.0 (kullanıcı, 7 Aralık: "devam eden işi bozma play de de yayınla"): MRK1 market, OYN1/NBZ1 çevrimiçi, SLS2-4 sesler, TAK4/SNR1
  // donmalar, ATK1 kuyruk, KSL1/KYT1-2 kayıt ve takılma işareti; 3.28.3'ün ilk 7 satırı da gösterilir
  // 3.30.0 (kullanıcı, 8 Aralık: "Güncelle de deneyelim"; yerel tam sınamadan sonra): GRI1-3 geri düğmeleri sol üstte, KLK1 kalkan totemi
  // kısa dokunulmazlık, SLS5/SLS6 altın sesi, MRK2/MRK3 ülkeye özel market binaları, BSL1 erken Başla hatası, ONY1/ONY2 çevrimiçi,
  // TBL1 zayıf tablette nehir/lav; 9 Aralık: TAV1 tava, ZYN1 harita yenilenmesi, SLS7 öbür oyuncunun atış sesi,
  // SU2 suya çizilmeme, ZRH1 zırh sesi; TAV-S1 tava sesi, ZTK1 boss giriş takı (kullanıcı onayı 9 Aralık: "Onaylıyorum, gönder");
  // 3.29.0'ın ilk 6 satırı da gösterilir
  // 3.31.0 (kullanıcı, 13 Aralık: "bitince yeni objelerle sen bütün haritaları bir önden güncelle ... o işlemde bitince hem web'e
  // hem de Play Store'a yayınla"): BS1-BS4 51 ülkeye yol bordürleri ve kültürel semboller, işaretli sembol Meshy 3B obje,
  // Dünya Turu haritalarına önden yerleşim, düzenleyicide yeni gruplar; 3.30.0'ın ilk 6 satırı da gösterilir
  // 3.33.0 (kullanıcı, 29 Aralık: "google play a da son halini yayınla"): 22 Aralık'tan beri yalnız web'de olan işler
  // 3.34.0 (kullanıcı, 30 Aralık: "Başla düzeltmesini ve hız ayarını oyundar.net'e yayınla, sonra yeni sürümü Google Play'e yayınla"):
  // SIG2, HIZ1, TLF1; 3.33.0 incelemedeyken geldi, onun satırları da gösterilir
  // 3.35.0: TTR1 düzeltmeleri; 3.34.0 incelemedeyken geldi, satırları da gösterilir
  "3.35.0": [
    t("🛠️ Evler ve ganimetler doğru yerde; yan tutulan telefonda hikâye ekrana sığar."),
    t("📱 Başla düğmesi her telefonda görünür; takılmayı azaltan düzeltmeler."),
    t("🏃 Avcı, hayalet ve boss hızları yeniden ayarlandı."),
    t("🗺️ 51 ülkenin haritası kendi biçiminde; dokunup büyüttüğün mini harita."),
    t("🏁 Orman, Kumsal ve Perili Mezarlık yarış pistleri yenilendi."),
    t("🪃 Yeni silahlar: bumerang, keskin pervane ve fırıldak testere."),
    t("⚽ Arkadaşlarla Hayalet Topu, lobide küçük oyunlar."),
    t("🎖️ Yardımcı birlik çağır; bombardıman balonu daha güçlü."),
    t("🐬 Denizlerde yunuslar ve balinalar; sarnıç ve yeraltı şehri."),
    t("🔧 Onarım Merkezi, daha canlı avcılar, ekrana sığan menüler."),
  ],
  "3.34.0": [
    t("📱 Başla düğmesi her telefonda görünür; takılmayı azaltan düzeltmeler."),
    t("🏃 Avcı, hayalet ve boss hızları yeniden ayarlandı."),
    t("🗺️ 51 ülkenin haritası kendi biçiminde; dokunup büyüttüğün mini harita."),
    t("🏁 Orman, Kumsal ve Perili Mezarlık yarış pistleri yenilendi."),
    t("🪃 Yeni silahlar: bumerang, keskin pervane ve fırıldak testere."),
    t("⚽ Arkadaşlarla Hayalet Topu, lobide küçük oyunlar."),
    t("🎖️ Yardımcı birlik çağır; bombardıman balonu daha güçlü."),
    t("🐬 Denizlerde yunuslar ve balinalar; sarnıç ve yeraltı şehri."),
    t("🔧 Onarım Merkezi, daha canlı avcılar, ekrana sığan menüler."),
  ],
  "3.33.0": [
    t("🗺️ 51 ülkenin haritası kendi biçiminde; dokunup büyüttüğün mini harita."),
    t("🏁 Orman, Kumsal ve Perili Mezarlık yarış pistleri yenilendi."),
    t("🪃 Yeni silahlar: bumerang, keskin pervane ve fırıldak testere."),
    t("⚽ Arkadaşlarla Hayalet Topu, lobide küçük oyunlar."),
    t("🎖️ Yardımcı birlik çağır; bombardıman balonu daha güçlü."),
    t("🐬 Denizlerde yunuslar ve balinalar; sarnıç ve yeraltı şehri."),
    t("🔧 Onarım Merkezi, daha canlı avcılar, ekrana sığan menüler."),
  ],
  "3.32.0": [
    t("🔥 Günlük seri: her gün oyna, 7. günde büyük ödül."),
    t("🃏 Kart albümü: yere düşen ışıltılı kartları topla, serileri tamamla."),
    t("☀️ Günün görevleri ve takım görevleri."),
    t("🔫 Mitralyöz kulesi ve süsler; çevrimiçi arkadaşın da görür."),
    t("😀 Oyunda emoji gönder, karekodla arkadaş ekle."),
    t("🚶 Avcın daha akıcı yürüyor, dururken poz veriyor."),
  ],
  "3.31.0": [
    t("🏺 Her ülkenin haritasında o ülkeye özgü kültürel semboller ve yol bordürleri."),
    t("🧊 51 ülkenin simge objesi artık 3B: çömlek, çaydanlık, davul, tuk-tuk ve daha fazlası."),
    t("🍳 Yeni efsane eşya Tava: timsaha yaklaşınca sallanır, timsah viyaklayıp kaçar, 10 altın düşürür."),
    t("🏛️ Boss arenasının girişinde yeni taş tak: ortasından geçilir."),
    t("🏪 Marketler artık ülkenin kendi binalarıyla."),
    t("↩️ Geri düğmeleri her ekranda sol üstte."),
    t("🛡️ Kalkan totemi vuruşu emince kısa süre dokunulmaz olursun."),
    t("🗺️ Harita aniden yenilenmiyor; zayıf tablette nehir ve lav akıcı."),
  ],
  "3.30.0": [
    t("🍳 Yeni efsane eşya Tava: timsaha yaklaşınca sallanır, timsah viyaklayıp kaçar, 10 altın düşürür."),
    t("🏛️ Boss arenasının girişinde yeni taş tak: ortasından geçilir."), // ZTK1; yalnız oyun içi (mağaza notu 500 sınırında)
    t("🏪 Marketler artık ülkenin kendi binalarıyla."),
    t("↩️ Geri düğmeleri her ekranda sol üstte."),
    t("🛡️ Kalkan totemi vuruşu emince kısa süre dokunulmaz olursun."),
    t("🗺️ Harita aniden yenilenmiyor; zayıf tablette nehir ve lav akıcı."),
    t("🌐 Çevrimiçi: öbür oyuncunun atışı duyulur, kimse suyun üstünde görünmez."),
    t("🔊 Altın ve zırh sesleri daha yumuşak."),
    t("🛒 Her 3 bölümde haritada market: güç, cephane ve silah al."),
    t("🌐 Çevrimiçi oyunda bölüm geçişi akıcı; yersiz \"Host bekleniyor\" uyarısı gitti."),
    t("🔊 Her silahın atışı tek ses, yalnız tonu değişir; altın ve vuruş sesleri yenilendi."),
    t("⚡ Menü ve bölüm geçişlerinde donmalar azaldı."),
    t("☄️ Yuvarlanan top ve büyü topu ışıltılı kuyrukla uçar."),
    t("🐢 Takılma olursa ⏸ menüsünde \"Az önce takıldı\"ya bas, düzeltelim."),
  ],
  "3.29.0": [
    t("🛒 Her 3 bölümde haritada market: güç, cephane ve silah al."),
    t("🌐 Çevrimiçi oyunda bölüm geçişi akıcı; yersiz \"Host bekleniyor\" uyarısı gitti."),
    t("🔊 Her silahın atışı tek ses, yalnız tonu değişir; altın ve vuruş sesleri yenilendi."),
    t("⚡ Menü ve bölüm geçişlerinde donmalar azaldı."),
    t("☄️ Yuvarlanan top ve büyü topu ışıltılı kuyrukla uçar."),
    t("🐢 Takılma olursa ⏸ menüsünde \"Az önce takıldı\"ya bas, düzeltelim."),
    t("⚡ Bölüm başlarken ve oynarken takılmalar azaldı."),
    t("🎉 Her ülkeyi bitirince o ülkenin kutlama kartı açılır."),
    t("🎵 Ana menüde neşeli orkestra müziği."),
    t("🥁 Türkiye'ye yeni horon müziği; menü, klasik oyun ve Türkiye müzikleri baştan sona çalar."),
    t("🤖 Botlar yanında sakin dolaşır, birbirine girmez, hedefe dönmeden ateş etmez."),
    t("🔊 Atış sesleri daha çeşitli; tank atışı daha haşmetli."),
    t("🚤 Hovercraft'ın su topu ileri doğru atar; araç atışları daha net görünür."),
  ],
  "3.28.3": [
    t("⚡ Bölüm başlarken ve oynarken takılmalar azaldı."),
    t("🎉 Her ülkeyi bitirince o ülkenin kutlama kartı açılır."),
    t("🎵 Ana menüde neşeli orkestra müziği."),
    t("🥁 Türkiye'ye yeni horon müziği; menü, klasik oyun ve Türkiye müzikleri baştan sona çalar."),
    t("🤖 Botlar yanında sakin dolaşır, birbirine girmez, hedefe dönmeden ateş etmez."),
    t("🔊 Atış sesleri daha çeşitli; tank atışı daha haşmetli."),
    t("🚤 Hovercraft'ın su topu ileri doğru atar; araç atışları daha net görünür."),
    t("🛡️ Kalkan her vuruşta çatlar, 5. atışta parçalanıp saçılır."),
    t("🔫 Her silahın kendi sesi var."),
    t("🐊 Timsah ve evcil hayvanlar 3D!"),
    t("👻 Boss'ların yüzü canlı: kovalarken kızar, dururken göz kırpar."),
    t("💥 Çok hızlı atışta vuruş güçlenir ve alanı genişler."),
    t("🎻 Klasik oyunda orkestra müziği."),
    t("🌍 Dünya Turu botları ülkesinin şapkası ve renkleriyle."),
    t("🌉 Araçlar köprüden akıcı geçer; robot adımları yere oturur."),
    t("🤖 Robotun yumruğu hedefe iner; vakum güçlü hayaleti üstüne çekmez."),
    t("🧑‍🎤 Bütün avcılar ve 24 kostüm yepyeni 3D modellerle!"),
    t("📱 3D açılmayan telefonlarda da avcılar yürür, döner, ateş eder."),
    t("🎒 Jet çanta avcının sırtında; 3D açılmayan telefonlarda araçlar kendi modeliyle görünür."),
    t("🏹 Güllu yayını gerçek bir yay gibi tutar."),
    t("✨ Güç halkaları artık canlı ve hareketli."),
    t("🚁 Timsah uçan araçtakini ısırmaz; araçlar köprü kenarına çıkmaz."),
    t("⭐ Efsane silahlar daha güçlü; ikiz ve saçmalı silahlar dengelendi."),
    t("🌪️ Kasırga boss'u tek seferde bitirmiyor; savaş daha adil."),
    t("🎯 Dikey ekranda mermiler hedefi tam vurur."),
    t("🚶 Daha doğal, sakin yürüyüş."),
    t("🔊 Daha yumuşak altın ve vuruş sesleri."),
    t("👀 Arkadaşın, taktığı silahla görünür."),
  ],
  "3.28.2": [
    t("🛡️ Kalkan her vuruşta çatlar, 5. atışta parçalanıp saçılır."),
    t("🔫 Her silahın kendi sesi var."),
    t("🐊 Timsah ve evcil hayvanlar 3D!"),
    t("👻 Boss'ların yüzü canlı: kovalarken kızar, dururken göz kırpar."),
    t("💥 Çok hızlı atışta vuruş güçlenir ve alanı genişler."),
    t("🎻 Klasik oyunda orkestra müziği."),
    t("🌍 Dünya Turu botları ülkesinin şapkası ve renkleriyle."),
    t("🌉 Araçlar köprüden akıcı geçer; robot adımları yere oturur."),
    t("🤖 Robotun yumruğu hedefe iner; vakum güçlü hayaleti üstüne çekmez."),
    t("🧑‍🎤 Bütün avcılar ve 24 kostüm yepyeni 3D modellerle!"),
    t("📱 3D açılmayan telefonlarda da avcılar yürür, döner, ateş eder."),
    t("🎒 Jet çanta avcının sırtında; 3D açılmayan telefonlarda araçlar kendi modeliyle görünür."),
    t("🏹 Güllu yayını gerçek bir yay gibi tutar."),
    t("✨ Güç halkaları artık canlı ve hareketli."),
    t("🚁 Timsah uçan araçtakini ısırmaz; araçlar köprü kenarına çıkmaz."),
    t("⭐ Efsane silahlar daha güçlü; ikiz ve saçmalı silahlar dengelendi."),
    t("🌪️ Kasırga boss'u tek seferde bitirmiyor; savaş daha adil."),
    t("🎯 Dikey ekranda mermiler hedefi tam vurur."),
    t("🚶 Daha doğal, sakin yürüyüş."),
    t("🔊 Daha yumuşak altın ve vuruş sesleri."),
    t("👀 Arkadaşın, taktığı silahla görünür."),
  ],
  "3.28.1": [
    t("🛡️ Kalkanlı hayaletin kalkanı 5 atışta parçalanır."),
    t("🧑‍🎤 Bütün avcılar ve 24 kostüm yepyeni 3D modellerle!"),
    t("📱 3D açılmayan telefonlarda da avcılar yürür, döner, ateş eder."),
    t("🎒 Jet çanta avcının sırtında; 3D açılmayan telefonlarda araçlar kendi modeliyle görünür."),
    t("🏹 Güllu yayını gerçek bir yay gibi tutar."),
    t("✨ Güç halkaları artık canlı ve hareketli."),
    t("🚁 Timsah uçan araçtakini ısırmaz; araçlar köprü kenarına çıkmaz."),
    t("⭐ Efsane silahlar daha güçlü; ikiz ve saçmalı silahlar dengelendi."),
    t("🌪️ Kasırga boss'u tek seferde bitirmiyor; savaş daha adil."),
    t("🎯 Dikey ekranda mermiler hedefi tam vurur."),
    t("🚶 Daha doğal, sakin yürüyüş."),
    t("🔊 Daha yumuşak altın ve vuruş sesleri."),
    t("👀 Arkadaşın, taktığı silahla görünür."),
  ],
  "3.28.0": [
    t("🧑‍🎤 Bütün avcılar ve 24 kostüm yepyeni 3D modellerle!"),
    t("📱 3D açılmayan telefonlarda da avcılar yürür, döner, ateş eder."),
    t("🎒 Jet çanta avcının sırtında; 3D açılmayan telefonlarda araçlar kendi modeliyle görünür."),
    t("🏹 Güllu yayını gerçek bir yay gibi tutar."),
    t("✨ Güç halkaları artık canlı ve hareketli."),
    t("🚁 Timsah uçan araçtakini ısırmaz; araçlar köprü kenarına çıkmaz."),
    t("⭐ Efsane silahlar daha güçlü; ikiz ve saçmalı silahlar dengelendi."),
    t("🌪️ Kasırga boss'u tek seferde bitirmiyor; savaş daha adil."),
    t("🎯 Dikey ekranda mermiler hedefi tam vurur."),
    t("🚶 Daha doğal, sakin yürüyüş."),
    t("🔊 Daha yumuşak altın ve vuruş sesleri."),
    t("👀 Arkadaşın, taktığı silahla görünür."),
  ],
  // 3.27.0 (kullanıcı, 3 Aralık: "Google play"; tam sınama temiz çıkınca): 10 araç ve uçan araçlar (ARC1-7), karakter 3D silahları,
  // imza ve süper atış (SLH2/SLH3), boss dengesi (BOS5), akıcı lav/ateş/su ve hareketli canlılar (LAV2/LAV3, CAN1), düğme yerleşimi
  // (DUG1: sağ/sol el), yenilenen ülke müzikleri, menü düğmeleri ve giriş posteri; mağaza notu aynı satırlar (≤ 500)
  "3.27.0": [
    t("🚜 Yeni: 10 araç! Tank, ışık cipi, vakum kamyonu, robot, hoverkraft ve sepetli motor."),
    t("🚁 4. bölümden sonra uçan araçlar: helikopter, zeplin, jet çanta ve uçan halı."),
    t("🔫 Her karaktere özel 3D silah, imza atış ve 3 kademeli süper atış."),
    t("👹 Boss'lar evre kalkanı ve öfkeyle daha zorlu; araçlar yalnız vuruldukça yıpranır."),
    t("🌋 Akıcı lav, ateş ve su; hareketli canlılar ve yeni sesler."),
    t("🎮 Düğmeleri taşı ve boyutla: sağ el, sol el hazır ayarı."),
    t("🎵 Yeni ülke müzikleri, menü düğmeleri ve giriş posteri."),
  ],
  // 3.26.3 (kullanıcı, 3 Aralık: "İşlemler bitince direkt yayınla"): SFX3 bomba düşüşü/patlama perdesi, hayalet atış sesleri, altın çın çın;
  // FSK1 gerçekçi ince havai fişek; notlar 3.26.0 ile aynı (mağaza notu 500 sınırında)
  "3.26.3": [
    t("🗿 Yeni: Totem kuleleri! Geliştirdikçe açılır; sürükleyip dik, parayla yükselt."),
    t("🛡️ Hayaletler güçlendikçe zırhlanıp şekil değiştiriyor; vurdukça zırh dökülüyor."),
    t("🍌 Yeni hayalet atışları: yaydan atış, büyü, yuvarlanan top ve dinamit!"),
    t("👑 Ülkeye özel elit hayaletler, giyinmiş 3D bot ve 3D silahlar."),
    t("💥 Yavaş balon, bol bomba, zemine göre saçılan patlamalar, sandık efektleri."),
    t("😀 Canlı hayalet yüzleri, akıllı bot, net altın sesi, Türkiye'ye yeni müzik."),
  ],
  // 3.26.2 (kullanıcı, 3 Aralık: "İşlemler bitince direkt yayınla"): mermi ve namlu alevi namlu ucundan (NML1), menü yarasası doğal hızda ve
  // kayan yıldıza hibrit renkli kuyruk (MEN7); notlar 3.26.0 ile aynı (mağaza notu 500 sınırında)
  "3.26.2": [
    t("🗿 Yeni: Totem kuleleri! Geliştirdikçe açılır; sürükleyip dik, parayla yükselt."),
    t("🛡️ Hayaletler güçlendikçe zırhlanıp şekil değiştiriyor; vurdukça zırh dökülüyor."),
    t("🍌 Yeni hayalet atışları: yaydan atış, büyü, yuvarlanan top ve dinamit!"),
    t("👑 Ülkeye özel elit hayaletler, giyinmiş 3D bot ve 3D silahlar."),
    t("💥 Yavaş balon, bol bomba, zemine göre saçılan patlamalar, sandık efektleri."),
    t("😀 Canlı hayalet yüzleri, akıllı bot, net altın sesi, Türkiye'ye yeni müzik."),
  ],
  // 3.26.1 (kullanıcı, 2 Aralık akşamı: "Yayınla"): 3.26.0 incelemedeyken totem düğmesi erken çağrı düzeltmesi; notlar 3.26.0 ile aynı
  "3.26.1": [
    t("🗿 Yeni: Totem kuleleri! Geliştirdikçe açılır; sürükleyip dik, parayla yükselt."),
    t("🛡️ Hayaletler güçlendikçe zırhlanıp şekil değiştiriyor; vurdukça zırh dökülüyor."),
    t("🍌 Yeni hayalet atışları: yaydan atış, büyü, yuvarlanan top ve dinamit!"),
    t("👑 Ülkeye özel elit hayaletler, giyinmiş 3D bot ve 3D silahlar."),
    t("💥 Yavaş balon, bol bomba, zemine göre saçılan patlamalar, sandık efektleri."),
    t("😀 Canlı hayalet yüzleri, akıllı bot, net altın sesi, Türkiye'ye yeni müzik."),
  ],
  // 3.26.0 (kullanıcı, 2 Aralık: "Yayınla"): totem kuleleri (sürükleme, yükseltme), zırhlanan ve şekil değiştiren hayaletler,
  // yeni hayalet atışları, ülke elitleri, 3D ülke botu, Blender 3D silahlar, yavaş balon ve zemine göre patlama, sandık efektleri,
  // canlı hayalet yüzleri, bot yol bulma, altın sesi, Türkiye müziği
  "3.26.0": [
    t("🗿 Yeni: Totem kuleleri! Geliştirdikçe açılır; sürükleyip dik, parayla yükselt."),
    t("🛡️ Hayaletler güçlendikçe zırhlanıp şekil değiştiriyor; vurdukça zırh dökülüyor."),
    t("🍌 Yeni hayalet atışları: yaydan atış, büyü, yuvarlanan top ve dinamit!"),
    t("👑 Ülkeye özel elit hayaletler, giyinmiş 3D bot ve 3D silahlar."),
    t("💥 Yavaş balon, bol bomba, zemine göre saçılan patlamalar, sandık efektleri."),
    t("😀 Canlı hayalet yüzleri, akıllı bot, net altın sesi, Türkiye'ye yeni müzik."),
  ],
  "3.25.0": [
    t("🎈 Yeni: Bombardıman Balonu! Arkandan gelip hayaletlere bomba yağdırır."),
    t("🌍 Her ülkenin kendi hayaletleri, botu, yuvaları ve hareketli süsleri var."),
    t("👹 Boss'lar artık bumerang, kanca, meteor ve kalkanla saldırıyor."),
    t("💥 Yeni patlamalar: hayaletler saçılıyor, yerde soğuyan bir iz kalıyor."),
    t("🔊 Yeni ses efektleri, toplu menü ve daha akıcı oyun."),
  ],
  "3.24.1": [
    t("✨ Menüde avcın artık kaidesinin üstünde, spot ışığının içinde parlıyor."),
    t("🎯 Güçlere nişan: bombayı, dondurmayı, şimşeği ve roketi sürükleyip istediğin yere at!"),
    t("👑 Her adada özel bir hayalet: kalkanlı, ışınlanan, bölünen, aynalı… Her birinin bir zayıf yanı var!"),
    t("💰 Boss'a vurdukça para düşer."),
  ],
  "3.24.0": [
    t("🎯 Güçlere nişan: bombayı, dondurmayı, şimşeği ve roketi sürükleyip istediğin yere at!"),
    t("👑 Her adada özel bir hayalet: kalkanlı, ışınlanan, bölünen, aynalı… Her birinin bir zayıf yanı var!"),
    t("💰 Boss'a vurdukça para düşer."),
    t("🦓 Haritalarda ülkeye has hayvanlar: otluyor, yatıyor, yaklaşınca kaçıyor ya da merakla geliyor!"),
    t("🌐 Çevrimiçi oyun akıcı: arkadaşlar ve hayaletler artık donmuyor, kaymıyor."),
  ],
  "3.23.0": [
    t("🦓 Haritalarda ülkeye has hayvanlar: otluyor, yatıyor, yaklaşınca kaçıyor ya da merakla geliyor!"),
    t("🌐 Çevrimiçi oyun akıcı: arkadaşlar ve hayaletler artık donmuyor, kaymıyor."),
    t("🧸 Bütün avcılar ve robot yepyeni 3D modelleriyle!"),
    t("🎵 Yeni ülke müzikleri: her ülkenin iki sürümü var, girişte sırayla değişir."),
    t("🦇 Fareler ve yarasalar daha yavaş, her seferinde başka türlü kaçıyor."),
  ],
  "3.22.1": [
    t("🚀 Daha akıcı oyun: harita açılırken ve ilerlerken takılmalar giderildi."),
    t("🧊 3D avcılar yavaş telefonda da 3D kalır; ses ayarlarından kapatılabilir."),
    t("🏛️ Her ülkede 6 ünlü yapı: Ayasofya'dan Eyfel Kulesi'ne, adı ve şehriyle haritada!"),
    t("🗺️ Dostluk Haritası: her ülkenin boss'u yırtık bir parça düşürür, 50 parçayla harita tamamlanır."),
    t("📦 Irili ufaklı sandıklar, boss'tan 3 sandık; ganimet etrafa saçılır, binde bir nadir kostüm!"),
    t("🏠 Her bölümde bir evin kapısı parlar: içeri gir, neler bulacaksın?"),
  ],
  "3.22.0": [
    t("🏛️ Her ülkede 6 ünlü yapı: Ayasofya'dan Eyfel Kulesi'ne, adı ve şehriyle haritada!"),
    t("🗺️ Dostluk Haritası: her ülkenin boss'u yırtık bir parça düşürür, 50 parçayla harita tamamlanır."),
    t("📦 Irili ufaklı sandıklar, boss'tan 3 sandık; ganimet etrafa saçılır, binde bir nadir kostüm!"),
    t("🏠 Her bölümde bir evin kapısı parlar: içeri gir, neler bulacaksın?"),
    t("💣 Bomba hayalet sürüsüne atılıyor; haritadaki hayvanlar canlandı!"),
    t("👻 Takılan hayaletler artık süzülüp gelir; kulelerin arkasında kaybolmazsın."),
  ],
  // 3.21.0 (kullanıcı, 28 Kasım: "Yayınla"): ChatGPT zemin uyumu, 50 ülke Suno müziği, timsah kovalaması, MOBA güç simgeleri,
  // boss bulutu; 3.20.1 satırının yalnız 🚀'si kaldı (500 sınırı)
  "3.21.0": [
    t("🎵 50 ülkenin yöresel çalgılarla yepyeni müzikleri!"),
    t("🎨 Dünya yeniden çizildi: dikenler, göller, nehir kıyıları, köprüler ve şelaleler."),
    t("🐊 Timsahlar sudan çıkıp seni kovalıyor; dikkatli ol!"),
    t("⚡ Güçler kenarda yuvarlak simgelerle; hayalet atışları ışıltılı iz bırakıyor."),
    t("⛈️ Kara bulut artık yalnız boss'un tepesinde şimşek çakıyor."),
    t("🚀 Avcılar artık akıcı: 3D çizimdeki takılmalar giderildi."),
  ],
  "3.20.1": [
    t("🚀 Avcılar artık akıcı: 3D çizimdeki takılmalar giderildi."),
    t("🧊 Avcılar artık gerçek 3D: her yöne dönüyor, yürüyor, koşuyor; silah hep elinde!"),
    t("👥 Yeni Karakterler ekranı: her avcının hikâyesi, gücü, yetenekleri ve kostümleri tek panelde."),
    t("⚡ Ek silahlar ve güçler animasyonlu: yıldırım, roket dumanı, buz bloğu, güç halesi!"),
    t("🔊 Bütün ses efektleri yenilendi; her mağaza silahının kendi atış sesi var."),
  ],
  "3.20.0": [
    t("🧊 Avcılar artık gerçek 3D: her yöne dönüyor, yürüyor, koşuyor; silah hep elinde!"),
    t("👥 Yeni Karakterler ekranı: her avcının hikâyesi, gücü, yetenekleri ve kostümleri tek panelde."),
    t("⚡ Ek silahlar ve güçler animasyonlu: yıldırım, roket dumanı, buz bloğu, güç halesi!"),
    t("🔊 Bütün ses efektleri yenilendi; her mağaza silahının kendi atış sesi var."),
    t("⚙️ Ses ayarlarında yeni \"3D karakterler\" düğmesi; yavaş telefonda 3D kendiliğinden kapanır."),
  ],
  "3.19.0": [
    t("🎮 Avcılar 3D görünümle yepyeni: nefes alıyor, yürüyor, ateş edince geri tepiyor; silahlar da yenilendi!"),
    t("✨ Hayaletler canlandı: süzülüyor, göz kırpıyor, vurulunca parlıyor, puf diye dağılıyor; paralar dönüyor!"),
    t("🌪️ Kasırga yenilendi: hayaletleri içine çekip döndürüyor ve savuruyor!"),
    t("🎨 Hayaletler, petler ve eşyalar yepyeni çizimlerle; kare kare animasyonlar!"),
    t("🦇 Ormanda yarasalar uçuşuyor; boss'un tepesinde şimşek çakan bir fırtına bulutu dolaşıyor!"),
  ],
  "3.18.0": [
    t("✨ Hayaletler canlandı: süzülüyor, göz kırpıyor, vurulunca parlıyor, puf diye dağılıyor; paralar dönüyor!"),
    t("🌪️ Kasırga yenilendi: hayaletleri içine çekip döndürüyor ve savuruyor!"),
    t("🎨 Karakterler, hayaletler, petler ve eşyalar yepyeni çizimlerle; kare kare animasyonlar!"),
    t("🦇 Ormanda yarasalar uçuşuyor; boss'un tepesinde şimşek çakan bir fırtına bulutu dolaşıyor!"),
    t("🐾 Petler geldi: kedi, köpek ya da kuşunu yanına al! Hayaletler de onlara vurur; her petin 5 canı var."),
  ],
  "3.17.0": [
    t("🦇 Ormanda yarasalar uçuşuyor; boss'un tepesinde şimşek çakan bir fırtına bulutu dolaşıyor!"),
    t("🎨 Yeni görünüm ve 🏆 ilk 500 şampiyon listesi."),
    t("🎬 Reklam izle: Dünya Turu'nda kaldığın yerden devam et (3 kez) ya da oyun sonunda paranı 2 katına çıkar."),
    t("🐊 Sulardan timsah çıkıyor: kıyıda oyalananı ısırabilir!"),
    t("🐾 Petler geldi: kedi, köpek ya da kuşunu yanına al! Hayaletler de onlara vurur; her petin 5 canı var."),
  ],
  // 3.16.2 (kullanıcının seçimi "2 ve 3"): ödüllü 2× para ve biraz daha sık geçiş reklamı; 🎬 satırı reklamla devamı ve
  // 2× parayı birlikte söyler (500 karakter sınırı)
  "3.16.2": [
    t("🎨 Yeni görünüm ve 🏆 ilk 500 şampiyon listesi."),
    t("🎬 Reklam izle: Dünya Turu'nda kaldığın yerden devam et (3 kez) ya da oyun sonunda paranı 2 katına çıkar."),
    t("🐊 Sulardan timsah çıkıyor: kıyıda oyalananı ısırabilir!"),
    t("🌉 Göllerde sallanan ip köprüler: hızlı geç, ortada oyalanırsan suya düşersin!"),
    t("🐾 Petler geldi: kedi, köpek ya da kuşunu yanına al! Hayaletler de onlara vurur; her petin 5 canı var."),
    t("🌿 Çalıya saklan, hayaletler seni göremez; hayaletler artık dibinde doğmaz."),
  ],
  // 3.16.1 (kullanıcı: "Şampiyon listesi ilk 500 göstersin"): 3.16.0 incelemedeyken yerini alabilir; 🎨 satırı ikisini birlikte
  // söyler (500 karakter sınırı)
  "3.16.1": [
    t("🎨 Yeni görünüm ve 🏆 ilk 500 şampiyon listesi."),
    t("🎬 Dünya Turu'nda canların bitince reklam izle, kaldığın yerden devam et (oyun başına 3 kez)."),
    t("🐊 Sulardan timsah çıkıyor: kıyıda oyalananı ısırabilir!"),
    t("🌉 Göllerde sallanan ip köprüler: hızlı geç, ortada oyalanırsan suya düşersin!"),
    t("🐾 Petler geldi: kedi, köpek ya da kuşunu yanına al! Hayaletler de onlara vurur; her petin 5 canı var."),
    t("🌿 Çalıya saklan, hayaletler seni göremez; hayaletler artık dibinde doğmaz."),
  ],
  // 3.16.0 (kullanıcı: "Oyun arayüzünü, kontrolleri, tuşları, tüm arayüzü daha profesyonel hale getir"): yeni görünüm;
  // 3.15.1 Play incelemesindeyken yerini aldı, onun satırları da var (🛠️ satırı 500 karakter sınırı için çıktı)
  "3.16.0": [
    t("🎨 Yeni görünüm: düğmeler, kontroller ve göstergeler yenilendi."),
    t("🎬 Dünya Turu'nda canların bitince reklam izle, kaldığın yerden devam et (oyun başına 3 kez)."),
    t("🐊 Sulardan timsah çıkıyor: kıyıda oyalananı ısırabilir!"),
    t("🌉 Göllerde sallanan ip köprüler: hızlı geç, ortada oyalanırsan suya düşersin!"),
    t("🐾 Petler geldi: kedi, köpek ya da kuşunu yanına al! Hayaletler de onlara vurur; her petin 5 canı var."),
    t("🌿 Çalıya saklan, hayaletler seni göremez; hayaletler artık dibinde doğmaz."),
  ],
  "3.15.1": [
    t("🎬 Dünya Turu'nda canların bitince reklam izle, kaldığın yerden devam et (oyun başına 3 kez)."),
    t("🐊 Sulardan timsah çıkıyor: kıyıda oyalananı ısırabilir!"),
    t("🌉 Göllerde sallanan ip köprüler: hızlı geç, ortada oyalanırsan suya düşersin!"),
    t("🐾 Petler geldi: kedi, köpek ya da kuşunu yanına al! Hayaletler de onlara vurur; her petin 5 canı var."),
    t("🌿 Çalıya saklan, hayaletler seni göremez; hayaletler artık dibinde doğmaz."),
    t("🛠️ Ayarlardan dönünce oyun artık durmuyor."),
  ],
  "3.15.0": [
    t("🎬 Dünya Turu'nda canların bitince reklam izle, kaldığın yerden devam et (oyun başına 3 kez)."),
    t("🐊 Sulardan timsah çıkıyor: kıyıda oyalananı ısırabilir!"),
    t("🌉 Göllerde sallanan ip köprüler: hızlı geç, ortada oyalanırsan suya düşersin!"),
    t("🐾 Petler geldi: kedi, köpek ya da kuşunu yanına al, hayaletlere birlikte saldırın!"),
    t("🌿 Çalıya saklan, hayaletler seni göremez; hayaletler artık dibinde doğmaz."),
  ],
  // 3.13.0'dan doğrudan gelen oyuncu 3.14.0'ı görmemiş olabilir: 3.14.0'ın satırları önce, 3.14.1'in düzeltmeleri sonda.
  // Mağaza notu (aynı satırlar) her dilde 500 karakterin altında kalsın diye sığmayan eski satırlar yok
  "3.14.2": [
    t("🌍 Dünya Turu: en kalabalık 50 ülke ve Filistin, her ülke kendi görselleri ve geleneksel kıyafetli bossuyla."),
    t("🛂 Ülkeyi geç, pasaportuna damga bas; arkadaşlarınla birlikte gez."),
    t("🎵 Her ülkenin kendi kültüründen giriş ve fon müziği; Ses Ayarları'nda yeni Müzik kaydırıcısı."),
    t("✈️ Arkadaşlarla oynarken de damga ve uçak geçişi görünür."),
    t("🛠️ Ses cızırtısına karşı düzeltmeler; müzik ve ülke geçişi düzeltildi; oyun sonu reklamı yeni oyunun üstüne gelmez."),
  ],
  "3.14.1": [
    t("🌍 Dünya Turu: en kalabalık 50 ülke ve Filistin, her ülke kendi görselleri ve geleneksel kıyafetli bossuyla."),
    t("🛂 Ülkeyi geç, pasaportuna damga bas; arkadaşlarınla birlikte gez."),
    t("🎵 Her ülkenin kendi kültüründen giriş ve fon müziği; Ses Ayarları'nda yeni Müzik kaydırıcısı."),
    t("✈️ Arkadaşlarla oynarken de damga ve uçak geçişi görünür."),
    t("🛠️ Oda kurucusundaki cızırtı giderildi; müzik ve ülke geçişi düzeltildi; oyun sonu reklamı yeni oyunun üstüne gelmez."),
  ],
  // 3.13.1 Play'e çıkmadı (reklam düzeltmesi bu sürümle gider); 3.13.0 incelemedeyse oyuncular onu görmeden geçer.
  // Mağaza notu (aynı satırlar) her dilde 500 karakterin altında kalsın diye 3.13.0'ın sığmayan son satırları yok
  "3.14.0": [
    t("🌍 Dünya Turu: en kalabalık 50 ülke ve Filistin, her ülke kendi görselleri ve geleneksel kıyafetli bossuyla."),
    t("🛂 Ülkeyi geç, pasaportuna damga bas; arkadaşlarınla birlikte gez."),
    t("🎵 Her ülkenin kendi kültüründen giriş ve fon müziği; Ses Ayarları'nda yeni Müzik kaydırıcısı."),
    t("😌 Reklamlar seyrekleşti; yeni oyuncuya ve kısa oyunlardan sonra reklam yok."),
    t("🛡️ Artık yalnızca her yaşa uygun reklamlar gösterilir."),
    t("👫 Arkadaş ekle: kodunu paylaş ya da lobide oyuncunun yanındaki ➕'ya dokun."),
  ],
  // 3.13.0 incelemedeyken gönderilirse oyuncular 3.13.0'ı görmeden geçer: notlar onu da anlatır. Mağaza notu (aynı
  // satırlar) İspanyolcada 500 karakteri aşmasın diye 👥 satırı (3.12.2) bu sürümde yok
  "3.13.1": [
    t("👫 Arkadaş ekle: kodunu paylaş ya da lobide oyuncunun yanındaki ➕'ya dokun."),
    t("📨 Arkadaşını odana çağır; davet gelince üstteki şeritten Katıl."),
    t("🟢 Arkadaşın çevrimiçi mi, odada mı gör; istemediğin kişiyi engelle."),
    t("🏰 Engeller yenilendi: kaleler, eğri kıyılı göller ve her temaya özel ürkünç ama sevimli objeler."),
    t("🏆 Online tur sonunda herkes yakaladığı hayalete göre sıralanır, birinci kupa kazanır."),
    t("🛡️ Artık yalnızca her yaşa uygun reklamlar gösterilir."),
  ],
  // 3.12.2 incelemedeyken gönderilirse oyuncular 3.11.0'dan doğrudan geçer: 👥 satırı bu yüzden. Satırlar kısa: mağaza
  // notu (aynı satırlar) her dilde 500 karakterin altında kalsın
  "3.13.0": [
    t("👫 Arkadaş ekle: kodunu paylaş ya da lobide oyuncunun yanındaki ➕'ya dokun."),
    t("📨 Arkadaşını odana çağır; davet gelince üstteki şeritten Katıl."),
    t("🟢 Arkadaşın çevrimiçi mi, odada mı gör; istemediğin kişiyi engelle."),
    t("👥 Online odalar artık 6 kişilik."),
    t("🏰 Engeller yenilendi: kaleler, eğri kıyılı göller ve her temaya özel ürkünç ama sevimli objeler."),
    t("🏆 Online tur sonunda herkes yakaladığı hayalete göre sıralanır, birinci kupa kazanır."),
  ],
  // 3.12.1 incelemedeyken 3.12.2 geldi: notlar 3.12.x'i de anlatır (oyuncular 3.11.0'dan doğrudan geçebilir;
  // mağaza notu 500 karakteri aşmasın diye 👻 satırı bu sürümde yok)
  "3.12.2": [
    t("👥 Online odalar artık 6 kişilik: altı avcı aynı odada birlikte oynar."),
    t("🌐 Online oyun yenilendi: donma ve hayalet sıçraması bitti, biri hayalet olunca da oyun akıcı sürüyor."),
    t("🔑 Lobideki oda kodunu arkadaşına söyle: Oda Listesi › Kodla Katıl ile gelir, oyun başlamış olsa da katılır."),
    t("🏁 Herkes hayalet olunca tur biter, kazançlar kaydedilir ve lobiye dönülür. Host çıkarsa oyun kapanmaz, sürer."),
  ],
  // 3.12.0 Play'e çıkmadan 3.12.1 geldi: notlar 3.12.0'ı da anlatır (oyuncular 3.11.0'dan doğrudan geçer)
  "3.12.1": [
    t("🌐 Online oyun yenilendi: donma ve hayalet sıçraması bitti, biri hayalet olunca da oyun akıcı sürüyor."),
    t("🔑 Lobideki oda kodunu arkadaşına söyle: Oda Listesi › Kodla Katıl ile gelir, oyun başlamış olsa da katılır."),
    t("👻 Hayaletler artık herkesi kovalar; senin vurduğun hayalet sana sayılır. Hayalet olan arkadaş sonraki bölümde yeniden doğar."),
    t("🏁 Herkes hayalet olunca tur biter, kazançlar kaydedilir ve lobiye dönülür. Host çıkarsa oyun kapanmaz, sürer."),
  ],
  "3.12.0": [
    t("🌐 Online oyun yenilendi: donma ve hayaletlerin ekranda sıçraması bitti, herkes akıcı hareket ediyor."),
    t("🔑 Lobideki oda kodunu arkadaşına söyle: Oda Listesi › Kodla Katıl ile gelir, oyun başlamış olsa da katılır."),
    t("👻 Hayaletler artık herkesi kovalar; senin vurduğun hayalet sana sayılır. Hayalet olan arkadaş sonraki bölümde yeniden doğar."),
    t("🏁 Herkes hayalet olunca tur biter, kazançlar kaydedilir ve lobiye dönülür. Host çıkarsa oyun kapanmaz, sürer."),
  ],
  "3.11.0": [
    t("👧 Yeni karakterler: Silsen çiçek top atar, Serçin tüy fırlatır — Karakterler menüsünde."),
    t("🐱 Serçin'e kulaklı, kanatlı kostüm: Kanatlı Kedi (Mağaza › Kostümler)."),
    t("🎒 Envanter: Mağaza › 🔫 Silahlar'dan 5 yeni silah al, oyunda 🎒 düğmesiyle değiştir; karakterin kendi silahı envanterde kalır."),
    t("🤖 Bot: tek kişilik oyunda yanında savaşır. Ona dokunursan ona ateş edersin; yenilince içinden 1 kalp çıkar."),
  ],
  "3.10.4": [
    t("🎮 Google Play Games: puanın Play Games skor tablosuna gider, 5 başarımın kilidini açabilirsin (Şampiyonlar ekranı)."),
    t("🔒 Çevrimiçi oda, kodlu yedek ve şampiyonlar listesi artık hep oyuncu kimliğinle korunuyor; bağlanılamazsa yeniden dene."),
  ],
  "3.10.3": [
    t("🔒 Çevrimiçi oda, kodlu yedek ve şampiyonlar listesi artık hep oyuncu kimliğinle korunuyor; bağlanılamazsa yeniden dene."),
  ],
  "3.10.2": [
    t("🔒 Çevrimiçi odan ve kodlu yedeğin artık sana bağlı: odanı yalnız sen kapatabilir, yedeğinin üzerine yalnız sen yazabilirsin."),
    t("✏️ İsmini değiştirince bu sürümden sonraki skorların şampiyonlar listesinde de yeni adınla görünür."),
  ],
  "3.10.1": [
    t("🎬 Oyun bitti ekranında reklam izleyerek +10 💚 zümrüt kazanabilirsin."),
    t("📺 Oyunu ücretsiz tutmak için oyun bitişlerinde arada bir reklam gösterilir; oyun sırasında reklam yok."),
  ],
  "3.10.0": [
    t("🌍 Yeni diller: English, Español, 简体中文, हिन्दी, العربية — Menü › 🌐 Dil."),
    t("🐛 Hayaletler artık engellerin içinde doğmuyor; engele sıkışan hayalet kendiliğinden dışarı çıkıyor — bölüm takılmadan bitiyor."),
    t("🌐 Çevrimiçi oyunda herkes aynı haritayı görüyor (engeller oyuncuya göre değişmiyor)."),
    t("🗑 Hesap ekranına “Hesabı Sil” eklendi: Google bulut yedeğini ve hesabını siler."),
  ],
  "3.9.0": [
    "🔐 Google ile Giriş eklendi — hesap kurtarma ve cihazlar arası senkron için.",
    "☁️ Bulut yedekleme: Google hesabınla otomatik yedek/geri yükleme.",
    "🔑 Manuel hesap kodu sistemi: internetsiz ortamlar için yedek olarak duruyor.",
    "✏️ İsim değiştirme: 50 💚 zümrüt karşılığında — şampiyonlar listesindeki ismi de güncellenir.",
    "🎚 Kategori bazlı ses seviyesi: 👻 Hayalet, 🔫 Atış, ✨ Diğer efektler için ayrı kaydırıcılar.",
  ],
  "3.8.4": [
    "📱 Daha fazla tablet artık Play Store'da uyumlu görünüyor (Lenovo TB350FU ve benzeri cihazlar dahil).",
  ],
  "3.8.3": [
    "🔊 Ses açma/kapama ayarı: Menü ve duraklat ekranında 🔊/🔇 butonu (kalıcı kayıt).",
    "👻 Hayalet sayısı 2 katına çıktı, daha hızlı spawn — daha yoğun aksiyon.",
    "👑 Boss artık 5 minik hayalet spawn ediyor; hepsi öldükten 5 sn sonra yenilerini gönderir.",
    "⏱ Boss geliş süreleri 10 sn daha kısaldı (Bölüm 1-10 için 20→10 sn).",
    "🔫 Karakter silahı artık nişan alınca yukarı kalkar, hedef yokken aşağıda durur.",
    "💥 Atış geri tepme animasyonu: silah kısa süreliğine geri yaslanır.",
    "🚶 Yürürken vücut hafifçe sağa-sola eğilir — daha canlı animasyon.",
  ],
  "3.8.2": [
    "👻 Küçük hayaletler artık hayatta oldukları sürece her 10 sn'de bir seslenir (önceden sadece spawn'da).",
    "👑 Boss her 3 sn'de bir kükrer.",
    "🔊 Aynı anda kalabalık seste karışma olmasın diye 250 ms global throttle.",
  ],
  "3.8.1": [
    "👻 Küçük hayalet sesi: hayaletler spawn olduğunda korkutucu sesleri duyulur (3.5 sn cooldown).",
    "👑 Boss sesi: bölüm bossu çıkınca büyük hayalet sesi çalar.",
  ],
  "3.7": [
    "📱 Tablet desteği eklendi — joystick, cephane butonları ve HUD tablet ekranında büyüdü.",
    "🔍 Tablette gameplay kamerası yakınlaştı; karakter ve hayaletler daha büyük görünüyor (telefon hissi korunuyor).",
    "🔄 Tablette hem yatay hem dik kullanım sorunsuz.",
    "🅰️ Menü, butonlar ve karakter önizlemesi tabletlerde okunaklı boyuta geldi.",
  ],
  "3.6": [
    "💰 Online'da kazandığın para/elmas/zümrüt menüye dönerken save'e yazılıyor (eskiden kayboluyordu).",
    "💣 Cephane silahları (bomba/şimşek/dondurma/roket) artık client modunda da hayalete etki ediyor — host'a event ile bildirilir.",
    "👻 Client'ta hayalet ölüm anında fade efekti + parçacıklar görünür (eskiden ışınlanarak yok oluyordu).",
  ],
  "3.5": [
    "👑 Host transferi: host ayrılırsa kalan en eski oyuncu otomatik host olur, oyun durmaz.",
    "👻 Spectator modu: ölen oyuncu mavi hayalet karakter olarak izleyici kalır, etrafta uçabilir, hasar almaz.",
  ],
  "3.4": [
    "🌊 Interpolation/Entity Smoothing eklendi — diğer oyuncular ve hayaletler akıcı hareket ediyor.",
    "⚡ Senk hızı 10 Hz'e çıktı, düşman mermileri hız vektörüyle akıcı uçuyor.",
    "🎯 Mesafesi 200 px üzerinde olan snapshot ışınlanır (lerp yerine), bölüm geçişi smooth.",
  ],
  "3.3": [
    "⚡ Online mod Firebase JS SDK'ya geçti — WebSocket üzerinden gerçek zamanlı senkronizasyon.",
    "🚀 Polling kaldırıldı, listener push: daha düşük gecikme + daha akıcı oyun.",
    "🔌 onDisconnect: bir cihaz çıkınca otomatik odadan kaldırılır, zombie odalar yok.",
  ],
  "3.2": [
    "🐛 Düzeltme: Boş ekran sorunu çözüldü (pickup scope hatası).",
    "🛡 Hata yakalayıcı eklendi — beklenmedik bir hatada üstte kırmızı bant görünür.",
  ],
  "3.1": [
    "🐛 Düzeltme: Oyuna girince boş ekran kalıyordu (kritik scope hatası).",
    "🎮 Lobi butonu netleştirildi: 'HAZIR OL' / '✓ HAZIRIM'.",
  ],
  "3.0": [
    "🌐 ONLINE ÇOKLU OYUNCU eklendi! Ana menüden 'Online Oyna' ile 5 kişilik odalara katıl.",
    "🎮 Oda kur, oda listesinden katıl, lobi'de hazır ol → birlikte oyna.",
    "👥 Aynı bölümde aynı hayaletlere karşı savaşın; diğer oyuncuların ismi + can çubuğu görünür.",
    "💰 Pickup yarışı: para/elmas kim önce alırsa onun olur.",
    "📡 Firebase Realtime Database üzerinden 10 Hz senkronizasyon.",
  ],
  "2.9": [
    "🎯 Her karakterin kendi mermi modeli: enerji topu, taş yumru, büyü yıldızı, ok, dönen bıçak, kurşun, sapan taşı, şeker top, enerji yumruğu...",
  ],
  "2.8": [
    "🗡 Her karakterin eline kendine özel silah tasarımı eklendi (tabanca, çekiç, asa, yay, sapan, nunchaku...).",
    "👑 Boss artık ateş ediyor; bölüm 8+ olunca 3'lü koni atışa geçiyor.",
    "👻 Bölüm 5+ : ara sıra ateş edebilen mor 'shooter' hayaletler çıkıyor.",
    "🛡 Düşman mermilerini oyuncu mermisiyle havada vurarak yok edebilirsin.",
  ],
  "2.7": [
    "🚶 Karakterlere yürüme animasyonu eklendi: adım atma + hafif zıplama.",
    "💥 Bomba ve roket ile vurulan hayaletler patlama merkezinden dışa savruluyor.",
  ],
  "2.6": [
    "🔥 Lav görseli yenilendi: parlak glow, magma kabuğu, çatlaklar ve çift kenar — su ile karışmıyor.",
    "💧 Su artık tüm bölümlerde sabit mavi; tema rengine göre değişmiyor.",
  ],
  "2.5": [
    "🦔 Yeni tehlike: Dikenlik alanlar — dokununca 1 saniye donarsın.",
    "🔥 Yeni tehlike: Lav — temas edince 1 can kaybedersin (3. bölümden itibaren çıkar).",
    "🚀 Roket artık çarptığı yerde 110 px alan hasarı veriyor.",
    "⚡ Şimşek silahı vurduğu hayaletlerin üzerinde elektrik spark efekti bırakıyor.",
    "👻 Ölen hayalet izi 1 sn'ye indi, daha canlı yukarı süzülüyor.",
  ],
  "2.4": [
    "💣 Bomba artık büyüyen patlama halkasıyla görsel olarak patlıyor.",
    "🚀 Roket ateş kuyruğuyla hedefe uçuyor, çarpınca patlama efekti veriyor.",
    "👻 Ölen hayaletler 3 saniye boyunca solarak arkasında iz bırakıyor.",
    "⚔️ İlk bölümlerdeki hayalet sayısı ve spawn hızı arttı.",
  ],
  "2.3": [
    "🎯 Yeni: Cephane sistemi! Mağaza → Cephane sekmesinden tek kullanımlık silahlar al.",
    "💣 7 silah eklendi: Bomba, Dondurma, Şimşek, Kasırga, İlk Yardım, Roket, Görünmezlik.",
    "👥 Karakter başına bağımsız yükseltme — her karakteri ayrı seviyele.",
    "❤️ Boss kalpleri artık max canı arttırmıyor; sadece eksik canı dolduruyor.",
  ],
};

// ====== FIRESTORE (online şampiyon listesi) ======
const FIREBASE = {
  projectId: "hayalet-avcilari",
  apiKey: "AIzaSyCEEVvj49yaZBxAJe78EjeUZBlpJaFyouU",
  collection: "scores",
};
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents`;

// Firestore REST oturumu: kimlik jetonu alınabilirse { uid, headers: Authorization }, yoksa { uid: null }
// (girişsiz skor yazımı kurallarca reddedilir; liste okumak için oturum gerekmez)
async function firestoreOturum() {
  const headers = { "Content-Type": "application/json" };
  const u = await fbKullaniciBekle(5000);
  if (u) {
    try { headers.Authorization = "Bearer " + await u.getIdToken(); return { uid: u.uid, headers }; } catch (_) {}
  }
  return { uid: null, headers };
}

async function submitOnlineScore(entry) {
  const doc = {
    fields: {
      name:   { stringValue:  entry.name },
      level:  { integerValue: String(entry.level) },
      ghosts: { integerValue: String(entry.ghosts) },
      para:   { integerValue: String(entry.para) },
      score:  { integerValue: String(scoreFor(entry)) },
      date:   { integerValue: String(entry.date) },
    }
  };
  try {
    const oturum = await firestoreOturum();
    if (!oturum.uid) return false;
    doc.fields.uid = { stringValue: oturum.uid }; // skorun sahibi; isim değişikliğinde yalnız kendi skorların
    const res = await fetch(`${FIRESTORE_BASE}/${FIREBASE.collection}?key=${FIREBASE.apiKey}`, {
      method: "POST",
      headers: oturum.headers,
      body: JSON.stringify(doc),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

// 3.16.1: tüm zamanların en iyileri. Eskiden son 200 kayıt (tarihe göre) alınıp içinden ilk 10 seçiliyordu; eski yüksek
// skorlar listeye giremiyordu. Artık skora göre azalan sırayla sayfa sayfa okunur, her isimden en yüksek skor kalır;
// `limit` farklı avcıya ulaşınca ya da kayıt bitince durur. Okuma sınırı: en çok SAMPIYON_SAYFA_SAYISI × SAMPIYON_SAYFA belge.
const SAMPIYON_SAYFA = 300, SAMPIYON_SAYFA_SAYISI = 6;
async function fetchOnlineLeaderboard(limit) {
  limit = limit || LEADERBOARD_MAX;
  const tam = (f, ad, varsayilan) => (f[ad] ? parseInt(f[ad].integerValue) : varsayilan);
  const seen = new Set();
  const unique = [];
  let imlec = null;
  try {
    for (let sayfa = 0; sayfa < SAMPIYON_SAYFA_SAYISI && unique.length < limit; sayfa++) {
      const query = {
        structuredQuery: {
          from: [{ collectionId: FIREBASE.collection }],
          orderBy: [
            { field: { fieldPath: "score" }, direction: "DESCENDING" },
            { field: { fieldPath: "__name__" }, direction: "DESCENDING" },
          ],
          limit: SAMPIYON_SAYFA,
        },
      };
      if (imlec) query.structuredQuery.startAt = { values: imlec, before: false };
      const res = await fetch(`${FIRESTORE_BASE}:runQuery?key=${FIREBASE.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      });
      if (!res.ok) return sayfa === 0 ? null : unique.slice(0, limit);
      const belgeler = (await res.json()).filter((d) => d.document).map((d) => d.document);
      for (const b of belgeler) {
        const f = b.fields || {};
        const e = {
          name:   f.name ? f.name.stringValue : t("Avcı"),
          level:  tam(f, "level", 1),
          ghosts: tam(f, "ghosts", 0),
          para:   tam(f, "para", 0),
          score:  tam(f, "score", 0),
          date:   tam(f, "date", 0),
        };
        // Skor sıralı geldiği için bir ismin ilk görülen kaydı en yükseğidir
        if (!e.name || seen.has(e.name)) continue;
        seen.add(e.name);
        unique.push(e);
      }
      if (belgeler.length < SAMPIYON_SAYFA) break;
      const son = belgeler[belgeler.length - 1];
      imlec = [son.fields.score || { integerValue: "0" }, { referenceValue: son.name }];
    }
    return unique.slice(0, limit);
  } catch (e) {
    return unique.length ? unique.slice(0, limit) : null;
  }
}

// Silah anahtarları (WEAPONS'tan önce, loadSave sırasında da kullanılır)
const SILAH_ANAHTARLARI = ["bomba", "dondurma", "simsek", "kasirga", "ilkyrd", "roket", "gorunmez"];
function silahSeciminiTemizle(arr) {
  const out = [];
  if (Array.isArray(arr)) for (const k of arr) {
    if (SILAH_ANAHTARLARI.includes(k) && !out.includes(k) && out.length < 3) out.push(k);
  }
  return out;
}

const defaultSave = {
  playerName: "",
  para: 0,
  elmas: 0,
  zumrut: 0,
  kupa: 0,             // çevrimiçi turu birinci bitirince (3.13.0)
  birincilik: { gun: "", adet: 0, odalar: [] }, // AYR1: birincilik ödülü günlük sayaç ve ödül alınan odalar
  selectedChar: "kinkin",
  selectedCostume: { kinkin: 0, veryi: 0, kornet: 0, mark: 0, kent: 0, ponko: 0, gul: 0, rani: 0, beti: 0, fanatik: 0, silsen: 0, sercin: 0 },
  unlockedChars: { kinkin: true, veryi: false, kornet: false, mark: false, kent: false, ponko: false, gul: false, rani: false, beti: false, fanatik: false, silsen: false, sercin: false },
  unlockedCostumes: { kinkin: [0], veryi: [0], kornet: [0], mark: [0], kent: [0], ponko: [0], gul: [0], rani: [0], beti: [0], fanatik: [0], silsen: [0], sercin: [0] },
  upgradesByChar: {
    kinkin:  { speed: 0, damage: 0, fireRate: 0, range: 0 },
    veryi:   { speed: 0, damage: 0, fireRate: 0, range: 0 },
    kornet:  { speed: 0, damage: 0, fireRate: 0, range: 0 },
    mark:    { speed: 0, damage: 0, fireRate: 0, range: 0 },
    kent:    { speed: 0, damage: 0, fireRate: 0, range: 0 },
    ponko:   { speed: 0, damage: 0, fireRate: 0, range: 0 },
    gul:     { speed: 0, damage: 0, fireRate: 0, range: 0 },
    rani:    { speed: 0, damage: 0, fireRate: 0, range: 0 },
    beti:    { speed: 0, damage: 0, fireRate: 0, range: 0 },
    fanatik: { speed: 0, damage: 0, fireRate: 0, range: 0 },
    silsen:  { speed: 0, damage: 0, fireRate: 0, range: 0 },
    sercin:  { speed: 0, damage: 0, fireRate: 0, range: 0 },
  },
  _charUpgradesIsolated: true,
  yetenekSv: 0, // YSG2: Yetenek Süresi geliştirmesi (0-5, bütün karakterler ortak)
  ammoByChar: {
    kinkin:  { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    veryi:   { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    kornet:  { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    mark:    { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    kent:    { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    ponko:   { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    gul:     { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    rani:    { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    beti:    { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    fanatik: { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    silsen:  { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
    sercin:  { bomba: 0, dondurma: 0, simsek: 0, kasirga: 0, ilkyrd: 0, roket: 0, gorunmez: 0 },
  },
  // Envanter silahları (bütün karakterler ortak): sahip olunanlar ve takılı olan ("" = karakterin kendi silahı)
  ownedGuns: {},
  equippedGun: "",
  // SND2 (sandik.js): sandıktan bulunan süreli silahlar (sahip olunmaz; { anahtar: adet }, toplam en çok SANDIK.cantaTavan),
  // ganimet tuzu (her oyunda +1) ve bir kerelik ipucu
  bulunanSilah: {},
  sandikSayac: 0,
  sandikIpucu: false,
  evIpucu: false,      // EV2: girilebilir evin bir kerelik ipucu gösterildi mi
  // Efsane özellikler: ikinci yardımcı bot ve +1 azami kalp
  extraBot: false,
  extraHeart: false,
  kayik: false, // KYK1: Beri'nin kayığı
  balon: false,    // BAL1: Bombardıman Balonu kalıcı satın alındı mı (balon.js)
  tava: false, // TAV1
  zirhByChar: {}, // AZR1: avcı zırhları { avcı: { sahip: { kimlik: kalan }, giyili } } (avci-zirh.js)
  takiByChar: {}, // AZR4: avcı takıları { avcı: { sahip: { id: true }, takili } } (avci-nadir.js)
  balonSarj: 0,    // BAL1: kalan şarj (sn; oyun süresi; 0 = hazır)
  totemGorulen: {}, // TOT1: karakter → bildirilen en yüksek totem kademesi (açılış bildirimi bir kez)
  totemSv: { ok: 1, kalkan: 1, simsek: 1 }, // TOT3: totem seviyeleri (1-5; oyun parasıyla yükselir; hesap geneli, karakterden bağımsız)
  bot1: false, // DNG2 (K1): Yardımcı Bot kalıcı satın alındı mı (ilk DENGE.botDeneme bölüm herkese bedava)
  dengeSurum: 3, // DNG2: 2'den eskide hız iadesi, 3'ten eskide bot1 = true (kurucu oyuncu hakkı) — dengeGocuUygula
  silahSecim: [], // silah çubuğunda gösterilecek en çok 3 tek kullanımlık silah
  dugmeDuzen: { mod: "otomatik", olcek: 1, konum: {} }, // DUG1 (dugme-duzen.js): düğme yerleşimi; mod otomatik | sag | sol | ozel
  // Petler (pet.js): sahip olunanlar ve yanına alınan ("" = petsiz)
  ownedPets: {},
  pet: "",
  highestLevel: 1,
  // Reklam sıklığı sayaçları (reklam.js › reklamOyunBitti)
  reklam: { oyun: 0, toplam: 0, sure: 0, son: [] },
  // Dünya Turu (dunya-turu.js): en ileri açık ülke, damgalar (ISO kodu → zaman), ilk tamamlanma zamanı
  dunyaTuru: { acik: 1, damgalar: {}, bitti: 0 },
  soundEnabled: true,
  ayar3d: true, // 3D avcılar açık; yalnız oyuncunun Ayarlar düğmesiyle değişir (UC3K). WebGL yoksa 2D çizilir
  ayar3dKaynak: "", // UC3K: "oyuncu" = ayar3d Ayarlar düğmesiyle seçildi; "" = hiç seçilmedi (varsayılan ya da eski kayıt)
  volumes: { ghost: 1, fire: 1, sfx: 1, muzik: 0.6 }, // muzik: Dünya Turu müziği (muzik.js)
  accountCode: "",
};

let save = loadSave();

// GL4 (6 Aralık 2026): oyun yalnız 3D'dir (WebGL2 zorunlu, gl2-denetim.js); "3D karakterler" kapatma ayarı kaldırıldı.
// Eski kayıtta 3D'yi kapatmış oyuncunun ayarı da açılır.
try {
  if (save.ayar3d === false) { save.ayar3d = true; save.ayar3dKaynak = ""; persistSave(); }
} catch (_) { /* depolama kapalıysa ayar yine de bellekte açık */ }

function loadSave() {
  let ham = null; // DNT-A-15
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    ham = raw; // DNT-A-15
    const fresh = JSON.parse(JSON.stringify(defaultSave));
    if (!raw) return fresh;
    const data = JSON.parse(raw);
    const merged = Object.assign(fresh, data);
    // Sığ alt nesneler için derin birleştir
    ["selectedCostume", "unlockedChars", "unlockedCostumes", "volumes"].forEach((key) => {
      merged[key] = Object.assign(JSON.parse(JSON.stringify(defaultSave[key])), data[key] || {});
    });
    // upgradesByChar: her karakter bağımsız
    merged.upgradesByChar = JSON.parse(JSON.stringify(defaultSave.upgradesByChar));
    if (data.upgradesByChar) {
      Object.keys(data.upgradesByChar).forEach((ck) => {
        if (merged.upgradesByChar[ck]) {
          Object.assign(merged.upgradesByChar[ck], data.upgradesByChar[ck]);
        }
      });
    }
    // Eski tek-üst yapıdan ilk göç: sadece Kinkin'e ata.
    if (!data.upgradesByChar && data.upgrades) {
      Object.assign(merged.upgradesByChar.kinkin, data.upgrades);
    }
    // Bir kerelik izolasyon: önceki sürümde tüm karakterlere kopyalanmış olabilir → Kinkin hariç sıfırla.
    if (!data._charUpgradesIsolated) {
      Object.keys(merged.upgradesByChar).forEach((ck) => {
        if (ck !== "kinkin") {
          merged.upgradesByChar[ck] = { speed: 0, damage: 0, fireRate: 0, range: 0 };
        }
      });
      merged._charUpgradesIsolated = true;
    }
    delete merged.upgrades;
    merged.extraBot = !!data.extraBot;
    merged.extraHeart = !!data.extraHeart;
    merged.kayik = data.kayik === true; // KYK1
    merged.bot1 = !!data.bot1;
    merged.balon = !!data.balon;
    merged.yetenekSv = Math.max(0, Math.min(5, Math.floor(Number(data.yetenekSv)) || 0)); // YSG2
    merged.tava = !!data.tava; // TAV1
    merged.karakterSes = data.karakterSes !== false; // NARA2
    merged.karakterYazi = data.karakterYazi !== false; // NARA2
    merged.balonSarj = merged.balon && Number.isFinite(data.balonSarj) ? Math.max(0, Math.min(90, data.balonSarj)) : 0; // BAL1
    merged.totemGorulen = {}; // TOT1: yalnız bilinen karakter, 0-3 tam sayı
    if (data.totemGorulen && typeof data.totemGorulen === "object") {
      Object.keys(data.totemGorulen).forEach((ck) => { if (merged.upgradesByChar[ck]) merged.totemGorulen[ck] = Math.max(0, Math.min(3, Number(data.totemGorulen[ck]) | 0)); });
    }
    merged.totemSv = { ok: 1, kalkan: 1, simsek: 1 }; // TOT3: alan yoksa varsayılan; tam sayı, 1-5
    if (data.totemSv && typeof data.totemSv === "object") {
      for (const tur of ["ok", "kalkan", "simsek"]) { const v = Math.floor(Number(data.totemSv[tur])); if (Number.isFinite(v)) merged.totemSv[tur] = Math.max(1, Math.min(5, v)); }
    }
    merged.dengeSurum = data.dengeSurum || 0; // DNG2: işaretsiz eski kayıt → UPGRADES tanımlanınca dengeGocuUygula iade eder
    merged.reklam = reklamKaydiniTemizle(data.reklam);
    merged.dunyaTuru = turKaydiniTemizle(data.dunyaTuru);
    // silahSecim: yalnız bilinen silahlar, en çok 3, tekrarsız
    merged.silahSecim = silahSeciminiTemizle(data.silahSecim);
    merged.dugmeDuzen = dugmeDuzenTemizle(data.dugmeDuzen); // DUG1: alan yoksa / bozuksa otomatik
    // SND2: bulunan silahlar yalnız bilinen anahtar, tam sayı, toplam ≤ tavan; alanı olmayan eski kayıt boş başlar
    merged.bulunanSilah = typeof bulunanSilahTemizle === "function" ? bulunanSilahTemizle(data.bulunanSilah) : {};
    merged.sandikSayac = Number.isFinite(data.sandikSayac) && data.sandikSayac >= 0 ? Math.floor(data.sandikSayac) : 0;
    merged.sandikIpucu = !!data.sandikIpucu;
    merged.evIpucu = !!data.evIpucu;
    // AZR1: avcı zırhları; yalnız bilinen avcı ve o avcının zırhı, kalan [0, azami], kırık giyili null (avci-zirh.js)
    if (typeof avciZirhKayitTemizle === "function") avciZirhKayitTemizle(merged);
    else if (!merged.zirhByChar || typeof merged.zirhByChar !== "object" || Array.isArray(merged.zirhByChar)) merged.zirhByChar = {};
    // AZR4: avcı takıları; yalnız bilinen avcı ve takı, tek takılı yuva (avci-nadir.js)
    if (typeof avciTakiKayitTemizle === "function") avciTakiKayitTemizle(merged);
    else if (!merged.takiByChar || typeof merged.takiByChar !== "object" || Array.isArray(merged.takiByChar)) merged.takiByChar = {};
    // ammoByChar göçü
    merged.ammoByChar = JSON.parse(JSON.stringify(defaultSave.ammoByChar));
    if (data.ammoByChar) {
      Object.keys(data.ammoByChar).forEach((ck) => {
        if (merged.ammoByChar[ck]) {
          Object.assign(merged.ammoByChar[ck], data.ammoByChar[ck]);
        }
      });
    }
    return merged;
  } catch (e) {
    // DNT-A-15: okunamayan kayıt ilk persistSave'de ezilmeden önce ayrı anahtara saklanır
    try { if (ham) localStorage.setItem(SAVE_KEY + "_bozuk", ham); } catch (_) {}
    return JSON.parse(JSON.stringify(defaultSave));
  }
}

function persistSave() {
  if (typeof BulutKayit !== "undefined" && BulutKayit.kaydedildi) BulutKayit.kaydedildi(save); // ESL1: damga + gecikmeli otomatik bulut eşitlemesi
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {} // GZD1: depolama dolu/kapalıyken çağıran yarıda kesilmesin
}

// Oyun içi onay penceresi (tarayıcının confirm() kutusu yerine). Claude denemesi korumalı çerçevede (sandbox) çalışır; orada confirm()
// soru göstermeden false döner ve karakter açma gibi onaylı işler hiç gerçekleşmezdi (kullanıcı, 3 Aralık 2026: "Deneme oyununda
// diğer karakterleri seçemiyoruz"). Söz (Promise) döner: Evet → true, Vazgeç / Escape / perdeye dokunma → false.
let _oyunOnayAcik = null;
function oyunOnay(metin, { evet, hayir } = {}) {
  if (_oyunOnayAcik) _oyunOnayAcik(false); // üst üste açılmaz: önceki soru vazgeçilmiş sayılır
  return new Promise((coz) => {
    const perde = document.createElement("div");
    perde.className = "screen modal active oyun-onay";
    perde.setAttribute("role", "alertdialog");
    perde.setAttribute("aria-modal", "true");
    const kart = document.createElement("div");
    kart.className = "modal-content";
    const yazi = document.createElement("p");
    yazi.className = "oyun-onay-metin";
    yazi.id = "oyun-onay-metin";
    yazi.dir = "auto";
    yazi.textContent = metin;
    perde.setAttribute("aria-describedby", yazi.id);
    const dEvet = document.createElement("button");
    dEvet.type = "button";
    dEvet.className = "btn btn-big btn-play";
    dEvet.textContent = evet || t("Evet");
    const dHayir = document.createElement("button");
    dHayir.type = "button";
    dHayir.className = "btn btn-geri";
    dHayir.textContent = hayir || t("Vazgeç");
    kart.append(yazi, dEvet, dHayir);
    perde.appendChild(kart);
    const onceki = document.activeElement;
    const bitir = (sonuc) => {
      if (_oyunOnayAcik !== bitir) return;
      _oyunOnayAcik = null;
      document.removeEventListener("keydown", tus, true);
      perde.remove();
      if (onceki && typeof onceki.focus === "function" && document.contains(onceki)) onceki.focus();
      coz(sonuc);
    };
    const tus = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); bitir(false); }
      else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === dEvet ? dHayir : dEvet).focus(); }
    };
    dEvet.addEventListener("click", () => { if (typeof audio === "object" && audio.click) audio.click(); bitir(true); });
    dHayir.addEventListener("click", () => bitir(false));
    perde.addEventListener("click", (e) => { if (e.target === perde) bitir(false); });
    document.addEventListener("keydown", tus, true);
    _oyunOnayAcik = bitir;
    document.body.appendChild(perde);
    dEvet.focus();
  });
}

async function resetData() {
  if (await oyunOnay(t("Tüm ilerleme silinsin mi?"))) {
    save = JSON.parse(JSON.stringify(defaultSave));
    if (typeof BulutKayit !== "undefined" && BulutKayit.sifirlandi) BulutKayit.sifirlandi(); // DNT-A-6: sıfırlama buluta da yazılsın, eski bulut geri gelmesin
    persistSave();
    refreshMenu();
    showToast(t("Sıfırlandı!"));
  }
}

// ====== KARAKTER TANIMLARI ======
const CHARACTERS = {
  kinkin: {
    name: "Kinkin",
    desc: t("Hızlı ve dengeli avcı."),
    cost: 0,
    baseSpeed: SBT.avciHiz.normal / 60, // HIZ1 (eski 3.2)
    baseDamage: 1,
    baseFireDelay: 600,
    baseRange: 165,
    color: { hair: "#7a3e1d", skin: "#f4d6b5", body: "#1d4ed8", legs: "#f4d6b5", weapon: "#e0e0e0" },
  },
  veryi: {
    name: "Veryi",
    desc: t("Güçlü vurucu."),
    cost: 5,
    baseSpeed: SBT.avciHiz.yavas / 60, // HIZ1 (eski 2.6)
    baseDamage: 2,
    baseFireDelay: 700,
    baseRange: 135,
    color: { hair: "#3a1d0a", skin: "#f4d6b5", body: "#6b3410", legs: "#4a8c2a", weapon: "#7a7a7a" },
  },
  kornet: {
    name: "Kornet",
    desc: t("Uzun menzilli sihirbaz."),
    cost: 10,
    baseSpeed: SBT.avciHiz.yavas / 60, // HIZ1 (eski 2.8)
    baseDamage: 1,
    baseFireDelay: 500,
    baseRange: 210,
    color: { hair: "#ffffff", skin: "#fafafa", body: "#9d4edd", legs: "#9d4edd", weapon: "#c026d3" },
  },
  mark: {
    name: "Marli",
    desc: t("Sırt çantalı maceracı."),
    cost: 25,
    baseSpeed: SBT.avciHiz.normal / 60, // HIZ1 (eski 3.0)
    baseDamage: 1,
    baseFireDelay: 580,
    baseRange: 175,
    color: { hair: "#5a3825", skin: "#f4d6b5", body: "#10b981", legs: "#374151", weapon: "#e0e0e0" },
  },
  kent: {
    name: "Kenit",
    desc: t("Karanlık hayalet pelerin, bıçaklı."),
    cost: 50,
    baseSpeed: SBT.avciHiz.hizli / 60, // HIZ1 (eski 3.4)
    baseDamage: 2,
    baseFireDelay: 480,
    baseRange: 150,
    color: { hair: "#1f1f1f", skin: "#e8e8f0", body: "#1a1a2e", legs: "#0f0f1a", weapon: "#9ca3af" },
  },
  ponko: {
    name: "Ponko",
    desc: t("Büyük şapkalı küçük kahraman."),
    cost: 30,
    baseSpeed: SBT.avciHiz.normal / 60, // HIZ1 (eski 3.0)
    baseDamage: 1,
    baseFireDelay: 450,
    baseRange: 165,
    color: { hair: "#3a1d0a", skin: "#f4d6b5", body: "#ef4444", legs: "#1f2937", weapon: "#e0e0e0" },
  },
  gul: {
    name: "Güllu",
    desc: t("Şapkalı dengeli avcı."),
    cost: 15,
    baseSpeed: SBT.avciHiz.normal / 60, // HIZ1 (eski 3.2)
    baseDamage: 1,
    baseFireDelay: 580,
    baseRange: 180,
    color: { hair: "#3a1d0a", skin: "#f4d6b5", body: "#ec4899", legs: "#831843", weapon: "#e0e0e0" },
  },
  rani: {
    name: "Rani",
    desc: t("Sevimli minik avcı."),
    cost: 35,
    baseSpeed: SBT.avciHiz.hizli / 60, // HIZ1 (eski 3.3)
    baseDamage: 1,
    baseFireDelay: 520,
    baseRange: 165,
    color: { hair: "#1f1f1f", skin: "#fce7d8", body: "#06b6d4", legs: "#0e7490", weapon: "#fde68a" },
  },
  beti: {
    name: "Beri",
    desc: t("Lolipop canavarı! Kayığıyla suyun üstünden geçer."),
    cost: 20,
    baseSpeed: SBT.avciHiz.normal / 60, // HIZ1 (eski 3.0)
    baseDamage: 2,
    baseFireDelay: 550,
    baseRange: 190,
    color: { hair: "#9d4edd", skin: "#fef3c7", body: "#f43f5e", legs: "#7c3aed", weapon: "#ec4899" },
    waterImmune: true, // KYK1: suyu ancak kayığı alınmışsa geçer (kayik.js kayikVar)
  },
  fanatik: {
    name: "Fanatik",
    desc: t("Yakışıklı efsanevi kunfucu, siyah kuşak."),
    cost: 200,
    baseSpeed: SBT.avciHiz.cokHizli / 60, // HIZ1 (eski 3.6)
    baseDamage: 3,
    baseFireDelay: 350,
    baseRange: 210,
    color: { hair: "#0a0a0a", skin: "#f4d6b5", body: "#fafafa", legs: "#fafafa", weapon: "#dc2626" },
  },
  silsen: {
    name: "Silsen",
    desc: t("Çiçek bayraklı avcı, vurunca çiçek top atar."),
    cost: 25,
    baseSpeed: SBT.avciHiz.normal / 60, // HIZ1 (eski 3.1)
    baseDamage: 1,
    baseFireDelay: 520,
    baseRange: 180,
    color: { hair: "#4a2511", skin: "#f4d6b5", body: "#4ade80", legs: "#f4d6b5", weapon: "#fbbf24" },
  },
  sercin: {
    name: "Serçin",
    desc: t("Serçe gibi çevik, tüy fırlatır."),
    cost: 30,
    baseSpeed: SBT.avciHiz.cokHizli / 60, // HIZ1 (eski 3.5)
    baseDamage: 1,
    baseFireDelay: 500,
    baseRange: 175,
    color: { hair: "#1f1f1f", skin: "#f4d6b5", body: "#a16207", legs: "#78350f", weapon: "#fef3c7" },
  },
};

// Kostümler: her karakter için (0 = orijinal, 1 = alternatif)
const EFSANE_KOSTUM = { name: t("💎 Efsane"), cost: 300, body: "#7c3aed", hair: "#fbbf24", efsane: true };
const COSTUMES = {
  kinkin: [
    { name: t("Mavi"), cost: 0, body: "#1d4ed8", hair: "#7a3e1d" },
    { name: t("Pembe Prenses"), cost: 5, body: "#ec4899", hair: "#fbbf24" },
    { name: t("✨ Altın Efsane"), cost: 80, body: "#f59e0b", hair: "#fef3c7" },
    EFSANE_KOSTUM,
  ],
  veryi: [
    { name: t("Klasik"), cost: 0, body: "#6b3410", hair: "#3a1d0a" },
    { name: t("Asker"), cost: 5, body: "#1f5e1a", hair: "#1f1f1f" },
    { name: t("✨ Bronz Şampiyon"), cost: 80, body: "#92400e", hair: "#fbbf24" },
    EFSANE_KOSTUM,
  ],
  kornet: [
    { name: t("Mor"), cost: 0, body: "#9d4edd", hair: "#ffffff" },
    { name: t("Şeker"), cost: 5, body: "#06d6a0", hair: "#fff7d6" },
    { name: t("✨ Galaksi Sihirbazı"), cost: 100, body: "#0ea5e9", hair: "#a78bfa" },
    EFSANE_KOSTUM,
  ],
  mark: [
    { name: t("Yeşil"), cost: 0, body: "#10b981", hair: "#5a3825" },
    { name: t("Mavi"), cost: 5, body: "#3b82f6", hair: "#1f2937" },
    { name: t("✨ Altın Maceracı"), cost: 80, body: "#fbbf24", hair: "#7c2d12" },
    EFSANE_KOSTUM,
  ],
  kent: [
    { name: t("Karanlık"), cost: 0, body: "#1a1a2e", hair: "#1f1f1f" },
    { name: t("Kanlı"), cost: 6, body: "#7f1d1d", hair: "#1f1f1f" },
    { name: t("✨ Hayalet Lordu"), cost: 120, body: "#3b0764", hair: "#0f172a" },
    EFSANE_KOSTUM,
  ],
  ponko: [
    { name: t("Kırmızı"), cost: 0, body: "#ef4444", hair: "#3a1d0a" },
    { name: t("Sarı"), cost: 5, body: "#f59e0b", hair: "#3a1d0a" },
    { name: t("✨ Altın Şapka"), cost: 80, body: "#fbbf24", hair: "#451a03" },
    EFSANE_KOSTUM,
  ],
  gul: [
    { name: t("Pembe"), cost: 0, body: "#ec4899", hair: "#3a1d0a" },
    { name: t("Mor"), cost: 5, body: "#8b5cf6", hair: "#3a1d0a" },
    { name: t("✨ Kraliçe"), cost: 100, body: "#f0abfc", hair: "#fbbf24" },
    EFSANE_KOSTUM,
  ],
  rani: [
    { name: t("Turkuaz"), cost: 0, body: "#06b6d4", hair: "#1f1f1f" },
    { name: t("Limon"), cost: 5, body: "#84cc16", hair: "#1f1f1f" },
    { name: t("✨ Pırıltı"), cost: 80, body: "#fde047", hair: "#7c3aed" },
    EFSANE_KOSTUM,
  ],
  beti: [
    { name: t("Şeker"), cost: 0, body: "#f43f5e", hair: "#9d4edd" },
    { name: t("Çikolata"), cost: 6, body: "#78350f", hair: "#fbbf24" },
    { name: t("✨ Gökkuşağı Lolipop"), cost: 100, body: "#22d3ee", hair: "#f472b6" },
    EFSANE_KOSTUM,
  ],
  fanatik: [
    { name: t("Beyaz Gi"), cost: 0, body: "#fafafa", hair: "#0a0a0a" },
    { name: t("Kırmızı Gi"), cost: 8, body: "#dc2626", hair: "#0a0a0a" },
    { name: t("✨ Ejder Ustası"), cost: 150, body: "#1e293b", hair: "#fbbf24" },
    EFSANE_KOSTUM,
  ],
  silsen: [
    { name: t("Bahar"), cost: 0, body: "#4ade80", hair: "#4a2511" },
    { name: t("Lale"), cost: 5, body: "#f43f5e", hair: "#1f1f1f" },
    { name: t("✨ Altın Lale"), cost: 80, body: "#fbbf24", hair: "#4a2511" },
    EFSANE_KOSTUM,
  ],
  sercin: [
    { name: t("Serçe"), cost: 0, body: "#a16207", hair: "#1f1f1f" },
    // Kulaklı ve kanatlı kostüm (çizim: Serçin'in kostümü)
    { name: t("Kanatlı Kedi"), cost: 8, body: "#fb923c", hair: "#7c2d12", ears: true, wings: true },
    { name: t("✨ Altın Kanat"), cost: 80, body: "#fbbf24", hair: "#7c2d12", ears: true, wings: true },
    EFSANE_KOSTUM,
  ],
};

// Bölüm temaları (sırayla döner)
const LEVEL_THEMES = [
  { name: t("Mor Şato"),     floor: "#1f1538", grid: "rgba(157, 78, 221, 0.10)", wall: "#5a3825", wallDark: "#3d2618", waterTop: "#1e7fd6", waterBot: "#0a3a8a" },
  { name: t("Yeşil Orman"),  floor: "#0f3d24", grid: "rgba(132, 204, 22, 0.12)", wall: "#365314", wallDark: "#1a2e0d", waterTop: "#22c55e", waterBot: "#15803d" },
  { name: t("Çöl"),          floor: "#3f2e0a", grid: "rgba(251, 191, 36, 0.12)", wall: "#92400e", wallDark: "#451a03", waterTop: "#06b6d4", waterBot: "#0c4a6e" },
  { name: t("Buz Mağarası"), floor: "#0c4a6e", grid: "rgba(186, 230, 253, 0.18)", wall: "#7dd3fc", wallDark: "#0369a1", waterTop: "#bae6fd", waterBot: "#0ea5e9" },
  { name: t("Volkan"),       floor: "#451a03", grid: "rgba(239, 68, 68, 0.12)",  wall: "#7f1d1d", wallDark: "#450a0a", waterTop: "#f97316", waterBot: "#dc2626" },
  { name: t("Uzay"),         floor: "#0c0a1e", grid: "rgba(192, 132, 252, 0.18)", wall: "#1e1b4b", wallDark: "#0f0a2e", waterTop: "#a855f7", waterBot: "#3b0764" },
];
function getTheme() {
  const u = turUlkesi(); // Dünya Turu'nda ülkenin teması (ulkeler.js ulkeTemasi)
  if (u) return ulkeTemasi(u);
  return LEVEL_THEMES[(game.level - 1) % LEVEL_THEMES.length];
}

// Boss bekleme süresi: 1-10 → 10sn, 11-20 → 15sn, 21-30 → 20sn ... her 10 bölümde +5sn
function getBossTimerForLevel(level) {
  return 10 + Math.floor((level - 1) / 10) * 5;
}

// DNG2 denge sayıları (şartname: hedef sürüm 3.22.0). Güçler "aşırı etkili" bulunduğu için çarpanlar ve süreler
// kısıldı; hız yükseltmesi azalan getiriyle +%40'a indi; bileşik hız ve hayalet hızları tavanlandı.
const DENGE = {
  gucHiz: 1.25,         // Kinkin gücü: yürüme hızı çarpanı (eski ×2, ×1,4; HIZ1)
  gucHasar: 2,          // Veryi gücü: mermi hasar çarpanı (eski ×3)
  gucAtis: 1.75,        // Ponko gücü: atış gecikmesi bölen (eski ÷3)
  gucDusme: 0.025,      // normal hayaletten güç yıldızı düşme olasılığı (eski %4)
  gucBekleme: 20000,    // güç bittikten sonra bu kadar ms normal hayaletten yıldız düşmez (yalnız tek kişilik)
  hizYuzde: [0, 3, 6, 8.5, 11, 13, 15, 16.5, 18, 19, 20], // kalıcı hız yükseltmesi: seviyeye göre taban hıza yüzde
  hizTavan: 1.4,        // geçici × kalıcı hız bileşiği en çok karakterin taban hızının bu katı
  hizIade: 0.5,         // eski kayıtlarda hıza harcanan paranın iade oranı (bir kerelik göç)
  hayaletHizTavan: 130 * HIZ_ORAN, // normal hayaletin taban hızı ((50 + L·6) × HIZ_ORAN) bu değerde kalır
  bossHizTavan: 150 * HIZ_ORAN,    // boss hızı ((38 + L·5) × HIZ_ORAN)
  minyonHizTavan: 165 * HIZ_ORAN,  // boss minyonu hızı ((90 + L·5) × HIZ_ORAN)
  // BOS5: boss canı, evreleri ve hasar sınırı (www/boss-evre.js). hp: [bölüm, can] tablosu, aralarda doğrusal; tipik oyuncunun boss'a
  // ortalama DPS'i × hedef süre (bölüm 1 ≈ 40 sn, 10 ≈ 64 sn, 20 ≈ 80 sn, 30 ≈ 86 sn; kalkan evreleri ≈ +5 sn dahil). Ölçüm: test/bos5.test.mjs.
  bossSuperTavan: 1.5,  // SLH3 süper atışın boss'a karşı çarpanı en çok bu (1,5× / 2× / 3× → en çok 1,5×)
  bossAracCarpan: 0.5,  // ARC1 tank topu ve infilakı boss'a bu çarpanla vurur
  kasirgaBossOran: 0.12, // DNG5: bir kasırga boss'a toplam en çok canının bu payı kadar hasar verir (eski: düz 64 → 1. bölüm boss'u tek kasırgada ölüyordu)
  boss: {
    hp: [[1, 55], [5, 300], [10, 850], [20, 1600], [30, 2030]],
    hpSonrasi: 25,      // 30. bölümden sonra bölüm başına ek can
    oyuncuArtis: 0.75,  // her fazladan insan oyuncu için taban canın bu oranı kadar artış
    botArtis: 0.12,     // 6. bölümden sonra yanında bot varsa (ilk 5 bölümde bot tablonun içinde)
    tekVurus: 0.06,     // tek seferlik hasar en çok maxHp'nin bu oranı
    kalkan: { esik: [0.66, 0.33], sn: 3, azalt: 0.8, minyon: 3, minyonTavan: 6 }, // evre kalkanı: hasarın %80'i emilir, minyon dalgası
    ofke: { esik: 0.25, hiz: 1.15, atis: 0.8, atisEn: 1100 }, // %25 altında bir kez: hız ×1,15 (tavanlı), atış aralığı ×0,8 (en az 1100 ms)
  },
  fanatikAralik: 0.75,  // Tornado Tekme darbe aralığı (sn; eski 0,5)
  mikYaricap: 600,      // Dev Mıknatıs çekim yarıçapı (px; eski 5000)
  bot1Fiyat: 60000,     // Yardımcı Bot (ilk bot) kalıcı satın alma bedeli
  botDeneme: 5,         // ilk bu kadar bölümde bot herkese bedava gelir
  balonFiyat: 400000,   // BAL1: Bombardıman Balonu kalıcı satın alma bedeli (mağazanın en pahalısı; ikinci bot 250000)
  // TOT1: Süreli totem kuleler (totem.js). Açılma: seçili karakterin toplam geliştirmesi (hız+hasar+atış+menzil, 0-40); satın alma yok.
  totem: {
    esik: { ok: 8, kalkan: 16, simsek: 24 }, // toplam geliştirme eşikleri
    bekleme: 75,        // sn: her totemin yeniden dikilme süresi (dikildiği andan; oyun süresi)
    bossOran: 0.10,     // bir totemin ömrü boyunca boss'a toplam hasarı en çok boss canının bu oranı
    yer: 20,            // px: totem tabanı yarıçapı (duvar/su/lav kontrolü)
    yerMenzil: 320,     // TOT2: sürükleyerek yer seçerken totem oyuncudan en çok bu kadar uzağa dikilir
    ok:     { sure: 22, menzil: 220, aralik: 0.6, hasar: 1, hasarSv: 0.3, hiz: 640 }, // hasar = hasar + karakterin hasar seviyesi × hasarSv
    kalkan: { sure: 18, aura: 140, hasarAzalt: 0.5, yavasla: 0.3 },                   // hasarAzalt: aura içinde emilen vuruş oranı
    simsek: { sure: 15, menzil: 260, zincir: 170, aralik: 1.2, hedef: 3, hasar: 2, hasarSv: 0.25 },
    // TOT3: totem seviyeleri 1-5 (oyun parası; açılınca seviye 1). Seviye s için etki (s-1) kademe üzerinden: süre ×(1+sure·(s-1)),
    // ok/şimşek hasarına +hasar·(s-1), menzil/aura ×(1+menzil·(s-1)), bekleme −bekleme·(s-1) sn. Dizilerde indeks = seviye-1.
    sv: {
      max: 5,
      maliyet: { ok: [2000, 5000, 12000, 25000], kalkan: [3000, 7500, 18000, 36000], simsek: [4000, 10000, 24000, 48000] }, // sv→sv+1
      sure: 0.15, hasar: 1, menzil: 0.08, bekleme: 6,
      simsekHedef: [3, 3, 4, 4, 5],                     // şimşek zincirindeki hedef sayısı
      bossOran: [0.10, 0.11, 0.12, 0.13, 0.14],         // boss hasar tavanı (totem ömründe boss canının oranı)
      emme: [0.5, 0.5, 2 / 3, 2 / 3, 2 / 3],           // kalkan: aura içinde emilen vuruş oranı (1/2, 3'te 2)
      yenileSv: 5, yenileSn: 10,                       // kalkan sv5: aura içindeyken 10 sn'de 1 can
    },
  },
  // ATS1: hayalet atış şekilleri (hayalet-atis.js). esik: bölüm (normal oyun ve Dünya Turu'nda ülke sırası); esikBolge: Yolculukta bölge numarası.
  atis: {
    esik: { parabol: 3, buyu: 5, top: 7, dinamit: 9 },
    esikBolge: { parabol: 2, buyu: 3, top: 4, dinamit: 5 },
    erkenAtici: 0.10,   // L3-4'te (L5'ten önce) sıradan hayaletin atıcı olma olasılığı: parabol açılınca atıcı görülsün
    dinamitci: 0.15,    // dinamit açıldıktan sonra atıcı OLMAYAN hayaletin dinamit bırakma olasılığı (kimlikten belirlenimli)
    kalabalik: 14,      // bu kadar düşman mermisinden sonra toz/iz/kıvılcım azalır
    efektTavan: 24,     // sıçrama lekesi / puf havuzu
    tavan: { parabol: 6, buyu: 10, top: 5, dinamit: 6 }, // aynı anda en çok (tür başına havuz sınırı)
    parabol: { ucus: 1.25, tepe: 90, min: 110, max: 560, yaricap: 40, uyari: 0.6 }, // sn, px; yaricap: oyuncu merkezine uzaklık
    buyu: { hiz: 150 * HIZ_ORAN, omur: 2.5 / HIZ_ORAN, donus: 1.5 * HIZ_ORAN, yaricap: 9 }, // HIZ1: avcıdan hızlı olmasın, menzili aynı kalsın
                             // donus: rad/sn (hafif güdüm)
    top: { hiz: 175, omur: 7, seke: 2, yaricap: 12, can: 2 },
    dinamit: { fitil: 1.8, yaricap: 70, bekle: 4.5, tut: 0.25, hayaletHasar: 3 },   // bekle: patlamadan sonra aynı hayaletin yenisi; tut: "patlıyor" paketi
  },
};

// Karakter başına özel güçler — süreler güç dengesine göre değişir
const CHAR_POWERS = {
  kinkin:  { name: t("Yıldırım Hızı"),     icon: "⚡", duration: 10000 }, // hız ×DENGE.gucHiz
  veryi:   { name: t("Süper Hasar"),       icon: "💥", duration: 10000 }, // hasar ×DENGE.gucHasar
  kornet:  { name: t("Üçlü Atış"),         icon: "🔱", duration: 12000 }, // 3 mermi koni
  mark:    { name: t("Dev Mıknatıs"),      icon: "🧲", duration: 15000 }, // pickup çek (DENGE.mikYaricap px; QoL)
  kent:    { name: t("Hayalet Modu"),      icon: "🌙", duration: 6000  }, // yenilmezlik (kısa, OP)
  ponko:   { name: t("Çabuk Ateş"),        icon: "🔥", duration: 10000 }, // fireDelay ÷DENGE.gucAtis
  gul:     { name: t("Patlama Vuruşu"),    icon: "💣", duration: 12000 }, // öldürünce çevreye hasar
  rani:    { name: t("Şifa Kalbi"),        icon: "💖", duration: 12000 }, // 5 sn'de bir +1 can
  beti:    { name: t("Lolipop Yağmuru"),   icon: "🍭", duration: 10000 }, // 5 yöne mermi
  fanatik: { name: t("Tornado Tekme"),     icon: "🥋", duration: 8000  }, // DENGE.fanatikAralik sn'de bir çevreye hasar
  silsen:  { name: t("Çiçek Halkası"),     icon: "🌸", duration: 10000 }, // 8 yöne çiçek
  sercin:  { name: t("Güdümlü Tüyler"),    icon: "🐦", duration: 12000 }, // tüyler hayaleti kovalar
};

function activatePower(charKey) {
  const def = CHAR_POWERS[charKey] || CHAR_POWERS.kinkin;
  const dur = Math.round((def.duration || 15000) * yetenekCarpani()); // YSG2
  game.player.power = {
    type: charKey,
    expires: performance.now() + dur,
    duration: dur,
    name: def.name,
    icon: def.icon,
  };
  game.healTimer = 0;
  game.pulseTimer = 0;
  // BUF1: ad artık simgenin yanındaki 2 sn'lik hapta gösterilir (updateHUD → bufGuncelle); ayrıca bildirim yok
  if (typeof aeGucPatlama === "function" && game.player) aeGucPatlama(charKey, game.player); // renkli patlama
  if (typeof audio.guc === "function") audio.guc(); else audio.unlock();
}

function getActivePower() {
  if (!game.player || !game.player.power) return null;
  if (performance.now() > game.player.power.expires) {
    game.gucBitis = game.player.power.expires; // DNG2: güç sonrası bekleme (DENGE.gucBekleme) bu andan sayılır
    game.player.power = null;
    return null;
  }
  return game.player.power;
}

// Tek kullanımlık silahlar — karakter başına ayrı stok
const WEAPONS = {
  bomba:    { name: t("Bomba"),       icon: "💣", cost: 80,  desc: t("200 px alandaki tüm hayaletlere 10 hasar. Sürükleyip bırakırsan seçtiğin yere atılır."), max: 9 },
  dondurma: { name: t("Dondurma"),    icon: "❄️", cost: 100, desc: t("Tüm hayaletleri 5 sn dondurur. Sürükleyip bırakırsan yalnız seçtiğin yerin 200 px çevresini."),          max: 9 },
  simsek:   { name: t("Şimşek"),      icon: "⚡", cost: 60,  desc: t("Ekrandaki tüm hayaletlere 3 hasar. Sürükleyip bırakırsan seçtiğin yerin 150 px çevresine 6 hasar."),       max: 9 },
  kasirga:  { name: t("Kasırga"),     icon: "🌪️", cost: 120, desc: t("8 sn kasırga: yakındaki hayaletleri içine çeker, döndürerek hasar verir."), max: 9 },
  ilkyrd:   { name: t("İlk Yardım"),  icon: "❤️", cost: 50,  desc: t("Anında 2 can yeniler (max'ı geçemez)."),   max: 9 },
  roket:    { name: t("Roket"),       icon: "🚀", cost: 90,  desc: t("En yakın hayalete 25 hasar, çevresine 12. Sürükleyip bırakırsan seçtiğin yöne uçar."),              max: 9 },
  gorunmez: { name: t("Görünmezlik"), icon: "🕵", cost: 70,  desc: t("5 sn hayaletler seni göremez."),            max: 9 },
};

function ensureAmmoStock(charKey) {
  if (!save.ammoByChar) save.ammoByChar = {};
  if (!save.ammoByChar[charKey]) save.ammoByChar[charKey] = {};
  Object.keys(WEAPONS).forEach((k) => {
    if (typeof save.ammoByChar[charKey][k] !== "number") save.ammoByChar[charKey][k] = 0;
  });
  return save.ammoByChar[charKey];
}

// Envanter silahları — kalıcı, bütün karakterler ortak. Takılan silah karakterin kendi mermisinin yerine geçer;
// karakterin kendi silahı envanterde "Normal silah" olarak kalır (çizimler: 5 silah + envanter).
const GUNS = {
  baloncuk: { name: t("Baloncuk Tabancası"), cost: 200,  desc: t("Hızlı atar: mavi baloncuklar."),             delayMul: 0.65, dmgMul: 1, speed: 460 },
  lazer:    { name: t("Kırmızı Lazer"),      cost: 350,  desc: t("Çok hızlı ışın, iki hayaleti birden deler."), delayMul: 0.85, dmgMul: 1, speed: 820, pierce: 1 },
  yesil:    { name: t("Yeşil Çiftli"),       cost: 500,  desc: t("Her atışta yan yana iki mermi."),             delayMul: 1,    dmgMul: 1, speed: 500, twin: true, pay: 0.85 },
  pompali:  { name: t("Saçmalı Top"),        cost: 800,  desc: t("Bir atışta üç saçma, kısa menzil."),          delayMul: 1.15, dmgMul: 1, speed: 520, spread: [-0.22, 0, 0.22], life: 0.4, pay: 0.75 },
  bazuka:   { name: t("Dev Bazuka"),         cost: 1200, desc: t("Yavaş ama üç kat hasar."),                    delayMul: 1.3,  dmgMul: 3, speed: 400 },
  // Efsane silahlar: pahalı, görünür biçimde özel; tek hedefte dükkân silahlarının biraz üstünde (DNG5: fiyatına değsin ama oyunu
  // bozmasın). pay: çok mermili silahta mermi başına hasar payı (DNG5) — ikiz/saçma mermiler hasarı katlamasın, yalnız biraz artırsın.
  // Tek hedefte saniyelik hasar (taban = 1): baloncuk 1,54 · lazer 1,18 (+1 delme) · yeşil 1,70 · saçmalı 1,96 (yakın) · bazuka 2,31 ·
  // yıldız 2,77 (+alan) · gökkuşağı 2,67 (+3 delme) · ejder 3,06 (kısa menzil, +yanma)
  yildiz:    { name: t("⭐ Yıldız Tüfeği"),  cost: 25000, desc: t("Her 5. atış büyük bir yıldız fırlatır; küçük alanda iki kat hasar."), delayMul: 0.65, dmgMul: 1.5, speed: 460, efsane: true, emoji: "⭐" },
  ejder:     { name: t("🐉 Ejder Nefesi"),   cost: 60000, desc: t("Kısa menzilli alev konisi; hayaletleri 1,5 sn yakar."),           delayMul: 1,    dmgMul: 1.2, speed: 330, spread: [-0.2, 0, 0.2], life: 0.32, pay: 0.85, efsane: true, emoji: "🐉" },
  gokkusagi: { name: t("🌈 Gökkuşağı Işını"), cost: 150000, desc: t("Üç hayaleti delen gökkuşağı ışını."),                  delayMul: 0.9,  dmgMul: 2.4, speed: 720, pierce: 3, efsane: true, emoji: "🌈" },
  // AZR4: nadir silahlar (yalnız nadir sandıktan; ortak, kalıcı; dükkânda satılmaz). Değerler avci-nadir.js HNS.silah'tan (onay bekliyor).
  // Tek hedef sn hasarı (taban 1): buz 1,63 (+delme, yavaşlatma) · fırtına 1,71 (+zincir) · kuyruklu 2,08 (+alan); dükkân (bazuka 2,31) ile efsane (2,67-3,06) arası.
  // taban: görünüm, ses, iz, süper atış ve 2B kutu için kullanılan var olan silah (silahTaban)
  buzkristal: Object.assign({ name: t("❄️ Buz Kristali"), cost: 0, desc: t("Hızlı buz ışını bir hayaleti deler, vurduğunu 1,5 sn yavaşlatır."), delayMul: 0.8, dmgMul: 1.3, speed: 760, pierce: 1, nadir: true, taban: "lazer", emoji: "❄️" }, typeof nadirSilahTemel === "function" ? nadirSilahTemel("buzkristal") : {}),
  firtina: Object.assign({ name: t("⚡ Fırtına Tabancası"), cost: 0, desc: t("Her vuruşta şimşek yakındaki bir hayalete de sıçrar."), delayMul: 0.7, dmgMul: 1.2, speed: 520, nadir: true, taban: "baloncuk", emoji: "⚡" }, typeof nadirSilahTemel === "function" ? nadirSilahTemel("firtina") : {}),
  kuyruklu: Object.assign({ name: t("☄️ Kuyruklu Yıldız"), cost: 0, desc: t("Ağır kuyruklu yıldız; çarptığı yerde küçük patlama yapar."), delayMul: 1.25, dmgMul: 2.6, speed: 430, nadir: true, taban: "bazuka", emoji: "☄️" }, typeof nadirSilahTemel === "function" ? nadirSilahTemel("kuyruklu") : {}),
  // BMR1: bumerang ve pervaneli silahlar (pervane.js; prv: davranış). Sandıktan çıkmaz, dükkânda satılır; anahtarlar SONA eklenir (sandık ve ağ sıra numarası kullanır).
  // Tek hedef sn hasarı (taban 1): bumerang 2,00 (gidiş + dönüş) · pervane 1,89 (+2 sekme) · testere 2,32 (5 vuruş; yanındakilere de). Fiyatlar kullanıcı onayı bekliyor.
  bumerang: { name: t("Bumerang"),         cost: 5000,  desc: t("Kavis çizip eline döner; giderken de dönerken de vurur."),     delayMul: 1.1,  dmgMul: 2.2, speed: 520, pay: 0.5, prv: "bumerang" },
  pervane:  { name: t("Keskin Pervane"),   cost: 15000, desc: t("Hayaletten hayalete seker, üç hayalete vurup eline döner."),   delayMul: 0.9,  dmgMul: 1.7, speed: 560, prv: "pervane" },
  testere:  { name: t("Fırıldak Testere"), cost: 40000, desc: t("Hedefin yanında havada döner, çevresine vurur, eline döner."), delayMul: 1.25, dmgMul: 2.9, speed: 520, pay: 0.2, prv: "testere" },
};

// SLH4: otomatik atışın hedef arama yarıçapı. Kısa ömürlü mermili silah (Saçmalı Top, Ejder Nefesi) merminin gerçekten gidebildiği
// yoldan (hız × ömür) uzağa ateş etmez; yoksa mermi hayalete varmadan söner (görünüşte ateş, gerçekte boşa atış).
function silahErisim() {
  const P = game.player, gun = GUNS[P.gun];
  return gun && gun.life ? Math.min(P.range, gun.speed * gun.life + 56) : P.range; // +56: namlu ucu (~30) + vuruş payı (g.r + 6)
}

// Takılı ve sahip olunan silahın anahtarı; yoksa "" (karakterin kendi silahı)
function equippedGun() {
  const k = save.equippedGun;
  return (k && GUNS[k] && save.ownedGuns && save.ownedGuns[k]) ? k : "";
}

function equipGun(key) {
  save.equippedGun = (key && GUNS[key] && save.ownedGuns[key]) ? key : "";
  persistSave();
  if (game.player) game.player.gun = save.equippedGun;
  if (typeof audio !== "undefined" && audio.silahHazirla) audio.silahHazirla(save.equippedGun || (game.player && game.player.charKey) || save.selectedChar); // SLS1: yeni silahın sesleri önceden yüklenir
}

const _gunIconCache = {};
function gunIconUrl(key) {
  // ChatGPT silah resmi yüklüyse onun adresi (paketli denemede data URL); yoksa koddan çizilen simge
  const im = typeof gorsel === "function" ? gorsel(`silah-${key}`) : null;
  if (im) return im.src;
  if (_gunIconCache[key]) return _gunIconCache[key];
  const cv = document.createElement("canvas");
  cv.width = 96; cv.height = 72;
  const ctx = cv.getContext("2d");
  ctx.translate(36, 40);
  drawGunShape(ctx, key, 2.2);
  return (_gunIconCache[key] = cv.toDataURL());
}

// PZM1: durağan simgeler (lobi, arkadaş, mağaza, kart, hikâye, paylaşım) pozlu çizilir. Pozu modele pişmiş avcının modeli henüz
// yüklenmediyse simge yüklemeyi tetiklemez (mağaza/liste 36 modeli birden indirmesin, ~33 MB): o an eski duruşla çizilir; model
// menü kürsüsü, hikâye ya da Karakterler ekranı yüzünden yüklendiğinde sonraki çizim pozlu olur.
function pozluSimge(key, idx) {
  const U = window.UcAvci;
  if (!U || !U.hazir || typeof U.pozModelDurum !== "function") return null;
  const d = U.pozModelDurum(key, idx || 0);
  return d === null || d === "hazir" ? "poz" : null;
}

function charIconUrl(charKey) {
  const cv = document.createElement("canvas");
  cv.width = 80; cv.height = 90;
  drawCharacter(cv.getContext("2d"), charKey, save.selectedCostume[charKey] || 0, 40, 60, 80, 0, 0, 0, 0, "", null, null, null, pozluSimge(charKey, save.selectedCostume[charKey])); // PZM1: simgeler de pozlu
  return cv.toDataURL();
}

// Oyun ekranındaki 🎒 düğmesi: takılı silahı gösterir; dokununca envanter açılır
function refreshInventoryButton() {
  const btn = document.getElementById("inv-btn");
  if (!btn || !game.player) return;
  const gun = game.player.gun;
  btn.style.backgroundImage = `url(${gun ? gunIconUrl(gun) : charIconUrl(game.player.charKey)})`;
}

function closeInventory() {
  const panel = document.getElementById("inv-panel");
  if (panel) panel.classList.remove("open");
  const bar = document.getElementById("weapon-bar");
  if (bar) bar.classList.remove("inv-acik");
}

function toggleInventory() {
  const panel = document.getElementById("inv-panel");
  if (!panel || !game.player) return;
  if (panel.classList.contains("open")) { closeInventory(); return; }
  panel.innerHTML = "";
  // SND2: süreli silah açıkken öbür yuvalar kapalı ("⏳ {sn} sn"): kazayla değiştirip süre yakılmaz
  const sureli = game.sureliSilah;
  const slot = (key, ad, resim) => {
    const b = document.createElement("button");
    b.className = "inv-slot" + ((game.player.gun || "") === key ? " on" : "");
    const yazi = sureli ? t("⏳ {sn} sn", { sn: Math.ceil(sureli.kalan) }) : ad;
    b.innerHTML = `<span class="inv-img" style="background-image:url(${resim})"></span><span class="inv-name">${escapeHtml(yazi)}</span>`;
    if (sureli) b.disabled = true;
    b.onclick = (e) => {
      e.stopPropagation();
      if (game.sureliSilah) return;
      equipGun(key);
      closeInventory();
      refreshInventoryButton();
      showToast(`🎒 ${ad}`);
    };
    panel.appendChild(b);
  };
  slot("", t("Normal silah"), charIconUrl(game.player.charKey));
  const sahip = Object.keys(GUNS).filter((k) => save.ownedGuns[k]);
  sahip.forEach((k) => slot(k, GUNS[k].name, gunIconUrl(k)));
  if (sahip.length === 0) {
    const ipucu = document.createElement("div");
    ipucu.className = "inv-empty";
    ipucu.textContent = t("Mağaza › 🔫 Silahlar bölümünden silah alabilirsin.");
    panel.appendChild(ipucu);
  }
  if (typeof bulunanSilahYuvalari === "function") bulunanSilahYuvalari(panel); // SND2: bulunan silahlar + olasılıklar
  if (typeof avciZirhEnvanterYuvalari === "function") avciZirhEnvanterYuvalari(panel); // AZR1b: avcının zırhları (giy/çıkar)
  if (typeof avciTakiEnvanterYuvalari === "function") avciTakiEnvanterYuvalari(panel); // AZR4: avcının takıları (tak/çıkar)
  panel.classList.add("open");
  if (typeof dugmeInvPanelKonumla === "function") dugmeInvPanelKonumla(); // DUG1: özel yerleşimde panel ana düğmenin üstünde
  const bar = document.getElementById("weapon-bar");
  if (bar) bar.classList.add("inv-acik");
}

// Silah çubuğu yerleşimi (KNT1): ana eylem düğmesi (#inv-btn) sağ altta; güç/eşya düğmeleri onun
// çevresinde yay (arc) biçiminde dizilir (sol-yukarı doğru, "⋯" yayın sonunda). Çubuk, ana düğmenin
// merkezinde sıfır boyutlu bir çapadır; düğmeler ona göre mutlak konumlanır. Arapçada x ekseni aynalanır.
const KNT_YAY_ACILAR = [180, 216, 252, 288]; // derece; saat yönünde, 0° sağ, 270° yukarı (ekran koordinatı)
function layoutWeaponBar() {
  const bar = document.getElementById("weapon-bar");
  const inv = document.getElementById("inv-btn");
  if (!bar || !inv) return;
  const invR = inv.getBoundingClientRect();
  if (invR.width === 0) return;
  const rtl = typeof dugmeAyna === "function" ? dugmeAyna() : getComputedStyle(document.documentElement).direction === "rtl"; // DUG1: true = yay sağa açılır
  const cx = invR.left + invR.width / 2, cy = invR.top + invR.height / 2;
  bar.style.left = Math.round(cx) + "px";
  bar.style.top = Math.round(cy) + "px";
  bar.style.right = "auto";
  bar.style.bottom = "auto";
  const cocuklar = [...bar.children];
  const boy = parseFloat(getComputedStyle(bar).getPropertyValue("--kn-slot")) || 56;
  const bo = boy * (typeof dugmeOlcek === "function" ? dugmeOlcek() : 1); // DUG1: düğme boyu ölçeği
  const yaricap = Math.max(bo * 1.8, invR.width / 2 + bo / 2 + 10);
  cocuklar.forEach((c, i) => {
    const aci = (KNT_YAY_ACILAR[Math.min(i, KNT_YAY_ACILAR.length - 1)] * Math.PI) / 180;
    const dx = Math.cos(aci) * yaricap * (rtl ? -1 : 1), dy = Math.sin(aci) * yaricap;
    c.style.left = Math.round(dx - boy / 2) + "px";
    c.style.top = Math.round(dy - boy / 2) + "px";
  });
  if (typeof dugmeSlotOlcekle === "function") dugmeSlotOlcekle(cocuklar); // DUG1: boy ölçeği (en az 44 px)
}

const SILAH_SECIM_MAX = 3;
let _silahSecDurakladi = false;

function silahSecimi() {
  save.silahSecim = silahSeciminiTemizle(save.silahSecim);
  return save.silahSecim;
}

// Görünen silahlar: önce seçilenler (stoğu olanlar), sonra boş slotlara WEAPONS sırasıyla diğerleri
function gorunurSilahlar(stock) {
  const sec = silahSecimi().filter((k) => (stock[k] || 0) > 0);
  const out = sec.slice(0, SILAH_SECIM_MAX);
  for (const k of SILAH_ANAHTARLARI) {
    if (out.length >= SILAH_SECIM_MAX) break;
    if ((stock[k] || 0) > 0 && !out.includes(k)) out.push(k);
  }
  return out;
}

function silahSecPanelAcikMi() {
  const p = document.getElementById("silah-sec-panel");
  return !!(p && p.classList.contains("open"));
}

function silahSecPanelKonumla() {
  const p = document.getElementById("silah-sec-panel");
  const inv = document.getElementById("inv-btn");
  if (!p || !inv) return;
  const h = window.innerHeight, w = window.innerWidth;
  const rtl = typeof dugmeAyna === "function" ? dugmeAyna() : getComputedStyle(document.documentElement).direction === "rtl"; // DUG1: true = yay sağa açılır
  const ir = inv.getBoundingClientRect();
  const bar = document.getElementById("weapon-bar");
  const boy = ((bar && parseFloat(getComputedStyle(bar).getPropertyValue("--kn-slot"))) || 56) * (typeof dugmeOlcek === "function" ? dugmeOlcek() : 1);
  const yaricap = Math.max(boy * 1.8, ir.width / 2 + boy / 2 + 10);
  // Panel yayın üstünde açılır; ana düğmeyle aynı kenara yaslanır.
  const yayUst = ir.top + ir.height / 2 - yaricap - boy / 2;
  p.style.maxWidth = Math.max(0, w - 16) + "px";
  p.style.maxHeight = Math.max(44, yayUst - 16) + "px";
  p.style.top = "auto";
  p.style.bottom = Math.max(8, Math.round(h - yayUst + 8)) + "px";
  const pw = p.getBoundingClientRect().width;
  let left = rtl ? ir.left : ir.right - pw;
  left = Math.max(8, Math.min(left, w - pw - 8));
  p.style.left = Math.round(left) + "px";
  p.style.right = "auto";
}

function silahSecPanelCiz() {
  const p = document.getElementById("silah-sec-panel");
  if (!p || !game || !game.player) return;
  const stock = ensureAmmoStock(game.player.charKey);
  const sec = silahSecimi();
  p.innerHTML = "";
  const bas = document.createElement("div");
  bas.className = "silah-sec-bas";
  bas.textContent = t("En çok 3");
  p.appendChild(bas);
  const izgara = document.createElement("div");
  izgara.className = "silah-sec-izgara";
  p.appendChild(izgara);
  SILAH_ANAHTARLARI.forEach((key) => {
    const count = stock[key] || 0;
    if (count <= 0) return;
    const w = WEAPONS[key];
    const secili = sec.includes(key);
    const b = document.createElement("button");
    b.className = "weapon-slot silah-sec-slot" + (secili ? " secili" : "");
    b.dataset.weapon = key;
    b.title = `${w.name}: ${w.desc}`;
    b.setAttribute("aria-pressed", secili ? "true" : "false");
    b.innerHTML = `<span>${typeof esyaSimgesiHTML === "function" ? esyaSimgesiHTML(key, w.icon, w.name) : w.icon}</span><span class="badge">${count}</span>` + (secili ? `<span class="sec-tik">✓</span>` : "");
    b.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (typeof aeDugmeZip === "function") aeDugmeZip(b);
      silahSecToggle(key);
    };
    izgara.appendChild(b);
  });
  const kapat = document.createElement("button");
  kapat.className = "silah-sec-kapat";
  kapat.textContent = "✓";
  kapat.setAttribute("aria-label", "✓");
  kapat.onclick = (e) => { e.preventDefault(); e.stopPropagation(); silahSecPanelKapat(); };
  p.appendChild(kapat);
}

function silahSecToggle(key) {
  if (!game || !game.player) return;
  const stock = ensureAmmoStock(game.player.charKey);
  if ((stock[key] || 0) <= 0) return;
  const sec = silahSecimi();
  const i = sec.indexOf(key);
  if (i >= 0) sec.splice(i, 1);
  else if (sec.length >= SILAH_SECIM_MAX) { sec.shift(); sec.push(key); }
  else sec.push(key);
  save.silahSecim = silahSeciminiTemizle(sec);
  persistSave();
  refreshWeaponBar();
}

function silahSecPanelAc() {
  const p = document.getElementById("silah-sec-panel");
  if (!p || !game || !game.player || !game.running || game.player.dead) return;
  p.classList.add("open");
  p.setAttribute("aria-label", t("Silah seç"));
  silahSecPanelCiz();
  silahSecPanelKonumla();
  if (!online.mode && typeof hikayeDuraklat === "function") _silahSecDurakladi = hikayeDuraklat();
  else _silahSecDurakladi = false;
}

function silahSecPanelKapat() {
  const p = document.getElementById("silah-sec-panel");
  if (p) p.classList.remove("open");
  if (_silahSecDurakladi) {
    if (typeof hikayeDevam === "function") hikayeDevam(true);
    _silahSecDurakladi = false;
  }
}

function refreshWeaponBar() {
  const bar = document.getElementById("weapon-bar");
  if (!bar) return;
  if (!game || !game.player || !game.running) { bar.innerHTML = ""; silahSecPanelKapat(); if (typeof balonDugmeYaz === "function") balonDugmeYaz(true); return; }
  const stock = ensureAmmoStock(game.player.charKey);
  const oldu = !!game.player.dead;
  if (oldu) silahSecPanelKapat();
  bar.innerHTML = "";
  const gorunur = gorunurSilahlar(stock);
  gorunur.forEach((key) => {
    const count = stock[key] || 0;
    const w = WEAPONS[key];
    const btn = document.createElement("button");
    const pasif = oldu;
    btn.className = "weapon-slot" + (pasif ? " ae-pasif" : "");
    btn.dataset.weapon = key;
    btn.setAttribute("aria-disabled", pasif ? "true" : "false");
    btn.title = `${w.name}: ${w.desc}`;
    btn.innerHTML = `<span>${typeof esyaSimgesiHTML === "function" ? esyaSimgesiHTML(key, w.icon, w.name) : w.icon}</span><span class="badge">${count}</span>`;
    if (typeof aeRozetPop === "function") aeRozetPop(key, btn.querySelector(".badge"), count); // stok değişince rozet zıplar
    const trigger = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (typeof aeDugmeZip === "function") aeDugmeZip(btn); // dokunma zıplaması
      useWeapon(key);
    };
    // BEC1: basınca nişan başlar; bırakınca dokunuşsa otomatik hedefle, sürüklenmişse elle nişanla atılır (nisan.js)
    if (typeof nisanBasla === "function" && !pasif) {
      btn.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        if (typeof aeDugmeZip === "function") aeDugmeZip(btn);
        nisanBasla(key, e.clientX, e.clientY, "dokunma", e.pointerId);
      });
      btn.addEventListener("click", (e) => { if (e.detail === 0) trigger(e); else e.stopPropagation(); }); // klavye/program tıklaması
    } else {
      btn.addEventListener("touchstart", trigger, { passive: false });
      btn.addEventListener("click", trigger);
    }
    bar.appendChild(btn);
  });
  const stoklu = SILAH_ANAHTARLARI.filter((k) => (stock[k] || 0) > 0);
  if (!oldu && stoklu.length >= 2) { // silah seç düğmesi (en çok 3 gösterilir)
    const gizli = stoklu.length - gorunur.length;
    const b = document.createElement("button");
    b.className = "weapon-more";
    b.dataset.rol = "silah-sec";
    b.title = t("Silah seç");
    b.setAttribute("aria-label", t("Silah seç"));
    b.innerHTML = `<span>⋯</span>` + (gizli > 0 ? `<span class="badge">+${gizli}</span>` : "");
    b.onclick = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (silahSecPanelAcikMi()) silahSecPanelKapat();
      else silahSecPanelAc();
    };
    bar.appendChild(b);
  }
  if (silahSecPanelAcikMi()) { silahSecPanelCiz(); silahSecPanelKonumla(); }
  layoutWeaponBar();
  if (typeof balonDugmeYaz === "function") balonDugmeYaz(true); // BAL1: düğme yalnız satın alınınca ve oyundayken
}

document.addEventListener("pointerdown", (e) => {
  if (!silahSecPanelAcikMi()) return;
  const p = document.getElementById("silah-sec-panel");
  const daha = document.querySelector("#weapon-bar .weapon-more");
  if (p.contains(e.target) || (daha && daha.contains(e.target))) return;
  silahSecPanelKapat();
}, true);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && silahSecPanelAcikMi()) { e.stopPropagation(); silahSecPanelKapat(); }
});

function useWeapon(key, nisanHdf) { // nisanHdf: elle nişan (nisan.js); yoksa otomatik hedef
  if (typeof magaraBireyselIc === "function" && magaraBireyselIc()) return magaraYerel(() => useWeapon(key, nisanHdf)); // MGR8
  if (!game || !game.player || !game.running || game.paused) return;
  if (game.player.dead) return; // hayalet (seyirci) silah kullanamaz
  if (game.evPerde) return; // EV: perdedeki oyuncunun girdisi yok sayılır
  const w = WEAPONS[key];
  if (!w) return;
  const stock = ensureAmmoStock(game.player.charKey);
  if ((stock[key] || 0) <= 0) return;

  let consumed = true;
  const now = performance.now();
  const px = game.player.x, py = game.player.y;

  switch (key) {
    case "bomba": {
      // PTL2: bomba oyuncunun ayağında değil, seçilen hedefe atılır; uçuş + fitil bitince patlar (bombaPatlat, updateEffects)
      bombaAt(px, py, game.player.facing, false, nisanHdf); // BEC1: nisanHdf varsa elle seçilen nokta
      game.player._gcBomba = now + BOMBA_GC_MS; // öbür oyuncular bit 2 ile görür
      break;
    }
    case "dondurma": {
      if (nisanHdf && typeof nisanDondur === "function") { nisanDondur(nisanHdf); break; } // BEC1: alan dondurma (elle nişan)
      if (online.mode === "client") {
        dondurYolla({ type: "freezeAll", by: online.uid }, yetenekSuresi("dondurma"));
      } else {
        const until = now + yetenekSuresi("dondurma");
        for (const g of game.ghosts) g.frozenUntil = until;
      }
      game.player.dondurmaGosUntil = now + yetenekSuresi("dondurma"); // YSG1: kalan süre göstergesi
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 100;
        game.particles.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.8, color: "#bae6fd" });
      }
      showFloat(t("❄️ Hayaletler dondu!"), px, py - 36); // SLH4: donan oyuncu değil hayaletler
      if (typeof agEfekt === "function") agEfekt("D", px, py, 0); // FXA1
      if (typeof animEfektEkle === "function") animEfektEkle("kare", px, py, { ad: "buz", sure: 0.6, boyut: 220 }); // N09
      // Her donan hayalete buz kaplaması: önce "donma", sonra blok, son 0,4 sn "cozulme" (anim-ek.js)
      if (typeof aeDonmaBasladi === "function") for (const g of game.ghosts) if ((g.frozenUntil || 0) > now) aeDonmaBasladi(g, g.frozenUntil);
      if (typeof audio.buz === "function") audio.buz(); else audio.unlock();
      break;
    }
    case "simsek": {
      if (nisanHdf && typeof nisanSimsek === "function") { nisanSimsek(nisanHdf); break; } // BEC1: odaklı yıldırım
      const mk = game.mantikKamera || game.camera, mW = game.mantikW || game.W, mH = game.mantikH || game.H; // KMR1
      const camX = mk.x, camY = mk.y; // KMR1
      let hit = 0;
      const visible = (g) => !(g.cikis > 0) && g.x > camX - 40 && g.x < camX + mW + 40 && g.y > camY - 40 && g.y < camY + mH + 40; // KMR1
      if (online.mode === "client") {
        // Ekrandaki her hayalete ayrı hit event (host gerçekten hp düşürür)
        for (let i = 0; i < game.ghosts.length; i++) {
          const g = game.ghosts[i];
          if (!visible(g)) continue;
          uzaktanVur(g, 3);
          spawnHitParticles(g.x, g.y);
          game.effects.push({ type: "spark", x: g.x, y: g.y, ghost: g, life: 0.5, maxLife: 0.5 });
          if (typeof aeSimsekVur === "function") aeSimsekVur(g, hit); // gökten inen yıldırım (40 ms arayla)
          if (typeof agEfekt === "function") agEfekt("S", g.x, g.y); // FXA1
          hit++;
        }
      } else {
        for (const g of game.ghosts) {
          if (!visible(g)) continue;
          g.hp -= bossHasarSinirla(g, 3);
          spawnHitParticles(g.x, g.y);
          game.effects.push({ type: "spark", x: g.x, y: g.y, ghost: g, life: 0.5, maxLife: 0.5 });
          if (typeof aeSimsekVur === "function") aeSimsekVur(g, hit); // gökten inen yıldırım (40 ms arayla)
          if (typeof agEfekt === "function") agEfekt("S", g.x, g.y); // FXA1
          hit++;
        }
      }
      showFloat(`⚡ ${hit}`, px, py - 36);
      if (typeof audio.simsek === "function") audio.simsek(); else audio.gem();
      navigator.vibrate?.(30);
      break;
    }
    case "kasirga": {
      if ((game.player.kasirgaUntil || 0) > now) { showFloat(t("Zaten açık"), px, py - 36); consumed = false; break; } // SLH4: süre uzamıyordu, stok boşa gidiyordu
      game.player.kasirgaUntil = now + yetenekSuresi("kasirga");
      showFloat(t("🌪️ Kasırga!"), px, py - 36);
      if (typeof audio.kasirga === "function") audio.kasirga(); else audio.unlock();
      break;
    }
    case "ilkyrd": {
      const before = game.player.hp;
      game.player.hp = Math.min(game.player.maxHp, game.player.hp + 2);
      const heal = game.player.hp - before;
      if (heal <= 0) {
        showFloat(t("Can dolu"), px, py - 36);
        consumed = false; // can doluysa silahı yakma
      } else {
        showFloat(`+${heal} ❤️`, px, py - 36);
        if (typeof aeSifaEkle === "function") aeSifaEkle(px, py); // yeşil-pembe halka, kalpler, artılar
        if (typeof agEfekt === "function") agEfekt("H", px, py); // FXA1
        if (typeof audio.sifa === "function") audio.sifa(); else audio.heart();
      }
      break;
    }
    case "roket": {
      if (nisanHdf && typeof nisanRoket === "function") { nisanRoket(nisanHdf); break; } // BEC1: yönlü roket
      const hedef = nearestGhost(99999, true); /* ENG1: füze düz gider, engelde patlar; önü kapalıysa atılmaz ve harcanmaz */ // "t" adı çeviri işlevini gölgeliyordu: hedef yokken "Hedef yok" yazılamıyordu
      if (hedef) {
        const dxr = hedef.x - px, dyr = hedef.y - py;
        const dist = Math.hypot(dxr, dyr) || 1;
        const speed = 720;
        if (online.mode === "client") {
          // Hasarı host hesaplasın (kendi roket effect'ini host kendi tarafında oynatır)
          online.pendingEvents.push({ type: "rocketShot", x: px, y: py, gi: hedef._idx, by: online.uid });
          online.vurduklarim.set(hedef._idx, performance.now());
          // Lokal görsel için kendi roket efektini de spawn et (sadece görsel, hasar yok)
          game.effects.push({
            type: "rocket",
            x: px, y: py,
            vx: (dxr / dist) * speed,
            vy: (dyr / dist) * speed,
            target: null, // hedef yok → hasar uygulanmaz, sadece görsel
            damage: 0,
            life: dist / speed, // GZD1: hedefsiz görsel roket hedefin yerinde patlar (360 px ötesinde değil)
          });
        } else {
          game.effects.push({
            type: "rocket",
            x: px, y: py,
            vx: (dxr / dist) * speed,
            vy: (dyr / dist) * speed,
            target: hedef,
            damage: 25,
            life: dist / speed + 0.5,
            oyuncuSilahi: true,
          });
        }
        if (typeof aeRoketKalkis === "function") aeRoketKalkis(px, py, Math.atan2(dyr, dxr)); // PTL2: namlu parlaması
        game.player._gcRoket = now + ROKET_GC_MS; // öbür oyuncular bit 3 ile görür
        if (typeof audio.roket === "function") audio.roket(); else audio.unlock();
      } else {
        showToast(t("Hedef yok"));
        consumed = false;
      }
      break;
    }
    case "gorunmez": {
      if ((game.player.invisibleUntil || 0) > now) { showFloat(t("Zaten açık"), px, py - 36); consumed = false; break; } // SLH4
      game.player.invisibleUntil = now + yetenekSuresi("gorunmez");
      game.player.gorunmezGosUntil = now + yetenekSuresi("gorunmez"); // YSG1: kalan süre göstergesi
      showFloat(t("🕵 Görünmez!"), px, py - 36);
      if (typeof aeGorunmezBasla === "function") aeGorunmezBasla(px, py, yetenekSuresi("gorunmez")); // başta ve sonda parıltı
      if (typeof audio.gorunmez === "function") audio.gorunmez(); else audio.unlock();
      break;
    }
    default:
      consumed = false;
  }

  if (consumed) {
    stock[key] = Math.max(0, (stock[key] || 0) - 1);
    persistSave();
  }
  refreshWeaponBar();
}

function updateEffects(dt) {
  if (!game.effects) return;
  for (let i = game.effects.length - 1; i >= 0; i--) {
    const e = game.effects[i];
    e.life -= dt;
    if (e.type === "ghostFade") {
      if (e.fir > 0) { // BAL2: fırlama evresi: ruh yukarı süzülmez, ömür harcanmaz; bitince ölüm pop'u ve parçacıklar
        e.life += dt; e.firT += dt;
        const kf = Math.min(1, e.firT / e.fir);
        e.zip = 16 * (1 - kf) * Math.abs(Math.sin(kf * Math.PI * 2)); // iki sönümlü sekme
        if (e.firT >= e.fir) {
          e.fir = 0; e.zip = 0; e.life = e.maxLife;
          spawnDeathParticles(e.x, e.y, e);
          if (typeof aeOlumPopEkle === "function") aeOlumPopEkle(e);
        }
      } else e.y -= 45 * dt;
      if (e.savrul) {
        const nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
        if (collidesWalls(nx, ny, 8)) { e.vx = 0; e.vy = 0; } else { e.x = nx; e.y = ny; } // duvarın içine girmez
        const sur = Math.max(0, 1 - 2.6 * dt); e.vx *= sur; e.vy *= sur;
        e.don += e.donHiz * dt;
      }
      if (e.life <= 0) game.effects.splice(i, 1);
    } else if (e.type === "spark") {
      // Hayalet hala canlıysa konumu takip et
      if (e.ghost && e.ghost.hp > 0 && game.ghosts.indexOf(e.ghost) !== -1) {
        e.x = e.ghost.x; e.y = e.ghost.y;
      }
      if (e.life <= 0) game.effects.splice(i, 1);
    } else if (e.type === "boom" || e.type === "tepAlan") {
      const t = 1 - Math.max(0, e.life / e.maxLife);
      e.r = e.rMax * (1 - Math.pow(1 - t, 2));
      if (e.life <= 0) game.effects.splice(i, 1);
    } else if (e.type === "efsane") {
      if (e.life <= 0) game.effects.splice(i, 1);
    } else if (e.type === "bomba") {
      // PTL2: uçuş + fitil süresi dolunca patlar (oyuncu ölse ya da duraklatma olsa da stok harcanmıştır)
      if (e.life <= 0) { game.effects.splice(i, 1); bombaPatlat(e); }
    } else if (e.type === "rocket") {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (typeof aeRoketGuncelle === "function") aeRoketGuncelle(e, dt, performance.now()); // duman izi
      let exploded = false;
      if (e.nisanli && !e.target && typeof nisanRoketIsabet === "function") nisanRoketIsabet(e); // BEC1: yönlü roket yolundaki hayaleti bulur
      const t = e.target;
      if (t && t.hp > 0 && game.ghosts.indexOf(t) !== -1) {
        if (!(e.oyuncuSilahi && gorunurPencereDisi(t.x, t.y)) &&
            Math.hypot(t.x - e.x, t.y - e.y) < (t.r || 22) + 14) {
          const vurus = bossHasarSinirla(t, e.damage, e.arac ? "arac" : undefined);
          t.hp -= vurus;
          if (e.uzak) t.uzakVurdu = true;
          if (vurus > 0) showFloat("🚀 -" + Math.round(vurus), t.x, t.y - 30); // SLH4: boss tavanından sonra gerçekte düşen hasar
          exploded = true;
          e.dogrudan = true;
        }
      }
      // Duvara çarptı veya zaman doldu
      if (!exploded && (e.life <= 0 || collidesWalls(e.x, e.y, 4))) {
        exploded = true;
      }
      // Ateş kuyruğu parçacığı
      if (!exploded && Math.random() < 0.7) {
        game.particles.push({
          x: e.x - e.vx * 0.01, y: e.y - e.vy * 0.01,
          vx: -e.vx * 0.2 + (Math.random() - 0.5) * 40,
          vy: -e.vy * 0.2 + (Math.random() - 0.5) * 40,
          life: 0.35, color: Math.random() < 0.5 ? "#fbbf24" : "#fb923c",
        });
      }
      if (exploded) {
        const splashR = ROKET_R, splashR2 = splashR * splashR, splashDmg = 12;
        if (!e.izle && online.mode !== "client") { // izle: öbür oyuncunun roketi, yalnız görsel (hasar ve itme kurucuda); DNT-A-5: istemcinin roketi de yalnız görsel (hasar rocketShot ile kurucuda)
          for (const og of game.ghosts) {
            if (og === t && e.dogrudan) continue; // ana hedef doğrudan vuruşu yedi (ıskaladıysa sıçramadan payını alır; SLH4)
            if (og.cikis > 0) continue; // SLH4: belirmekte olan hayalet vurulamaz
            if (e.oyuncuSilahi && gorunurPencereDisi(og.x, og.y)) continue; // görünüm dışına hasar yok
            const ddx = og.x - e.x, ddy = og.y - e.y;
            if (ddx * ddx + ddy * ddy < splashR2) {
              og.hp -= bossHasarSinirla(og, splashDmg, e.arac ? "arac" : undefined);
              if (e.uzak) og.uzakVurdu = true;
              spawnHitParticles(og.x, og.y);
            }
          }
          // PTL2: saçılma (hasar vermez; istemcide konum kurucudan gelir): ana hedef ROKET_ITME_ANA, çevre sönümlü
          if (online.mode !== "client") hayaletItmeUygula(e.x, e.y, splashR, "roket", t, !!e.oyuncuSilahi);
        }
        game.effects.push({ type: "boom", x: e.x, y: e.y, r: 0, rMax: splashR, life: 0.45, maxLife: 0.45 }); // kare yokken ateş yedeği
        if (typeof aePatlamaEkle === "function") aePatlamaEkle(e.x, e.y, splashR, "roket", !e.uzak && !e.izle);
        spawnDeathParticles(e.x, e.y);
        if (typeof audio.bomba === "function") audio.bomba(1, [0.95, 1.35]); else audio.bossDie();
        if (!e.izle) navigator.vibrate?.(60);
        game.effects.splice(i, 1);
      }
    }
  }
}

function drawGhostFades(ctx) {
  if (!game.effects) return;
  for (const e of game.effects) {
    if (e.type !== "ghostFade") continue;
    if (e.cam) { if (typeof camIzCiz === "function") camIzCiz(ctx, e, performance.now()); continue; } // CAM1
    const alpha = Math.max(0, e.life / e.maxLife);
    const k = 1 - alpha;
    if (e.fir > 0) { // BAL2: fırlayan hayalet tam görünür, dönerek ve sekerek uçar; altında yer gölgesi
      const sc = (e.size || 40) / 40;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath(); ctx.ellipse(e.x + 2, e.y + 22 * sc + 1, 17 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(e.x, e.y - (e.zip || 0)); ctx.rotate(e.don || 0); ctx.translate(-e.x, -e.y);
      drawGhost(ctx, e);
      ctx.restore();
      continue;
    }
    if (typeof olumAnimCiz === "function" && olumAnimCiz(ctx, e, k)) continue; // ChatGPT "puf" kareleri (N02, N05)
    ctx.save();
    ctx.globalAlpha = alpha * 0.7;
    if (e.don) { ctx.translate(e.x, e.y); ctx.rotate(e.don); ctx.translate(-e.x, -e.y); } // kasırgada savrulan
    if (typeof olumDonusumu === "function") olumDonusumu(ctx, e, k); // uzayarak dumana dönüşür
    drawGhost(ctx, e);
    ctx.restore();
    if (typeof olumPufuCiz === "function") olumPufuCiz(ctx, e, k);
  }
}

// IZ1: düşman mermisinin arkasında solan ışık izi (yalnız görsel; konum geçmişi mermi nesnesinde, oyun durumuna girmez).
// Kullanıcı (28 Kasım 2026): "atışlara animasyon ekle, arkaya ışıldama bıraksın".
function dusmanMermiIzi(ctx, p) {
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const iz = p._iz || (p._iz = []);
  const son = iz[iz.length - 1];
  if (!son || Math.hypot(p.x - son.x, p.y - son.y) >= 4) { iz.push({ x: p.x, y: p.y }); if (iz.length > (az ? 4 : 12)) iz.shift(); }
  if (iz.length < 2) return;
  const bt = p.isBoss && typeof bsaMermiTur === "function" ? bsaMermiTur(p) : ""; // BMR2: iz rengi atışa göre
  const renk = bt === "bicak" ? [244, 114, 182] : bt === "girdap" ? [163, 230, 53] : p.isBoss ? [251, 146, 60] : [192, 132, 252]; // boss turuncu, hayalet mor
  const r0 = p.isBoss ? 9 : 6, t = performance.now() / 1000;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < iz.length - 1; i++) {
    const k = (i + 1) / iz.length; // 0 eski → 1 yeni
    ctx.globalAlpha = 0.08 + k * 0.32;
    ctx.fillStyle = `rgb(${renk[0]},${renk[1]},${renk[2]})`;
    ctx.beginPath(); ctx.arc(iz[i].x, iz[i].y, r0 * (0.35 + k * 0.75), 0, Math.PI * 2); ctx.fill();
  }
  if (!az) { // izin içinde uçuşan iki kıvılcım
    for (let j = 0; j < 2; j++) {
      const q = iz[Math.max(0, iz.length - 3 - j * 3)];
      const s = Math.sin(t * 9 + j * 2.3 + (p.id || 0));
      ctx.globalAlpha = 0.5 + s * 0.3;
      ctx.fillStyle = "#fff7ed";
      ctx.beginPath(); ctx.arc(q.x + s * 4, q.y + Math.cos(t * 7 + j) * 4, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Başın çevresinde nabız gibi atan yumuşak parıltı
  const R = r0 * (2.4 + (az ? 0 : Math.sin(t * 8 + (p.id || 0)) * 0.35));
  const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
  gr.addColorStop(0, `rgba(${renk[0]},${renk[1]},${renk[2]},0.55)`);
  gr.addColorStop(1, `rgba(${renk[0]},${renk[1]},${renk[2]},0)`);
  ctx.globalAlpha = 0.9; ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawEnemyProjectile(ctx, p) {
  if (p.tur && typeof atisCiz === "function") { atisCiz(ctx, p); return; } // ATS1: büyü, top, dinamit (parabol üst katmanda)
  dusmanMermiIzi(ctx, p);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (typeof anmAcilis === "function") { const pop = anmAcilis(p, performance.now(), 180); if (pop !== 1) ctx.scale(pop, pop); } // ANM1: çıkışta pop
  const r = p.isBoss ? 9 : 6;
  if (p.isBoss && typeof bsaMermiCiz === "function" && bsaMermiCiz(ctx, p, r * 5)) { ctx.restore(); return; } // BMR2: yelpaze bıçağı, sarmal girdabı
  if (p.isBoss && typeof boss3dAtisCiz === "function" && boss3dAtisCiz(ctx, p, r * 5)) { ctx.restore(); return; } // BSM1: 3B atış küresi (boss-3d.js)
  if (typeof gorsel === "function" && typeof gorselKutuya === "function" && gorsel(p.isBoss ? "atis-boss" : "atis-hayalet")) {
    const boy = r * 5;
    const ang = Math.atan2(p.vy, p.vx);
    if (p.isBoss) {
      ctx.rotate(ang);
      gorselKutuya(ctx, "atis-boss", -boy / 2, -boy / 2, boy, boy);
    } else {
      // IZ1: resmin kuyruğu solda (sağa uçar): gidiş yönüne döndürülür, kuyruk hep arkada kalır. Sola giderken dikey
      // aynalanır ki yüz baş aşağı dönmesin. (Eskiden hiç döndürülmüyordu: kuyruk her yönde yatay duruyordu.)
      ctx.rotate(ang);
      if (Math.cos(ang) < 0) ctx.scale(1, -1);
      gorselKutuya(ctx, "atis-hayalet", -boy / 2, -boy / 2, boy, boy);
    }
    ctx.restore();
    return;
  }
  const color = p.isBoss ? "#dc2626" : "#a855f7";
  // Glow halo
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.5);
  glow.addColorStop(0, color);
  glow.addColorStop(0.4, color);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // Çekirdek
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  // Beyaz parıltı
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSparkBolt(ctx, x1, y1, x2, y2, segs) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let s = 1; s < segs; s++) {
    const t = s / segs;
    const mx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 12;
    const my = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 12;
    ctx.lineTo(mx, my);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawEffects(ctx) {
  if (!game.effects) return;
  for (const e of game.effects) {
    if (e.type === "efsane") {
      const a = Math.max(0, e.life / e.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(e.x, e.y);
      const sc = 1.2 + (1 - a) * 0.8;
      ctx.scale(sc, sc);
      if (typeof gorselKutuya !== "function" || !gorselKutuya(ctx, "efsane-parilti", -60, -60, 120, 120)) {
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    if (e.type === "spark") {
      const alpha = Math.max(0, e.life / e.maxLife);
      ctx.save();
      // Mavi-beyaz parlama (haleyle çevre)
      const flashGrad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 36);
      flashGrad.addColorStop(0,    `rgba(220, 240, 255, ${alpha * 0.7})`);
      flashGrad.addColorStop(0.5,  `rgba(125, 211, 252, ${alpha * 0.4})`);
      flashGrad.addColorStop(1,    "rgba(125, 211, 252, 0)");
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 36, 0, Math.PI * 2);
      ctx.fill();
      // Zigzag yıldırımlar (hayalet üzerinden 3 yöne)
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.shadowColor = "#7dd3fc";
      ctx.shadowBlur = 8;
      const boltCount = 4;
      for (let b = 0; b < boltCount; b++) {
        const a = Math.random() * Math.PI * 2;
        const len = 18 + Math.random() * 14;
        drawSparkBolt(ctx, e.x, e.y - 6, e.x + Math.cos(a) * len, e.y - 6 + Math.sin(a) * len, 4);
      }
      // Parlak spark noktaları
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fde047";
      for (let s = 0; s < 5; s++) {
        const a = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 18;
        ctx.beginPath();
        ctx.arc(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 1.5 + Math.random() * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (e.type === "prvParilti") { pervaneEfektCiz(ctx, e); // BMR1
    } else if (e.type === "tepAlan") { // TPM3: hızlı atışın yavaşlatılınca kazandığı vuruş alanı: genişleyip sönen ince halka
      const alpha = Math.max(0, e.life / e.maxLife);
      ctx.save();
      ctx.strokeStyle = `rgba(233, 213, 255, ${alpha * 0.8})`;
      ctx.lineWidth = 2 + 2 * alpha;
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(e.r, 1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(196, 181, 253, ${alpha * 0.18})`;
      ctx.fill();
      ctx.restore();
    } else if (e.type === "boom") {
      if (typeof aePatlamaEkle === "function") continue; // BOM1: patlama tamamen kodla çizilir (anim-ek.js); bu yalnız anim-ek yokken yedek
      const alpha = Math.max(0, e.life / e.maxLife);
      ctx.save();
      // İç dolgu (radyal gradient)
      const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, Math.max(e.r, 1));
      grad.addColorStop(0,    `rgba(254, 240, 138, ${alpha * 0.85})`);
      grad.addColorStop(0.55, `rgba(251, 146, 60, ${alpha * 0.55})`);
      grad.addColorStop(1,    "rgba(220, 38, 38, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(e.r, 1), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.type === "rocket") {
      if (typeof anmRoketIzi === "function") anmRoketIzi(ctx, e, performance.now()); // ANM1: ışık izi
      if (typeof aeRoketCiz === "function" && aeRoketCiz(ctx, e)) continue; // kareler ya da kod roketi (anim-ek.js)
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(Math.atan2(e.vy, e.vx));
      // Ateş kuyruğu
      const flameLen = 22 + Math.random() * 6;
      const flameGrad = ctx.createLinearGradient(-flameLen, 0, -2, 0);
      flameGrad.addColorStop(0,   "rgba(254, 240, 138, 0)");
      flameGrad.addColorStop(0.5, "rgba(251, 146, 60, 0.85)");
      flameGrad.addColorStop(1,   "rgba(220, 38, 38, 1)");
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(-flameLen, -4);
      ctx.lineTo(-2, -3);
      ctx.lineTo(-2,  3);
      ctx.lineTo(-flameLen,  4);
      ctx.closePath();
      ctx.fill();
      // Gövde
      ctx.fillStyle = "#e5e7eb";
      ctx.fillRect(-9, -5, 17, 10);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1;
      ctx.strokeRect(-9, -5, 17, 10);
      // Burun konisi
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.lineTo(15, 0);
      ctx.lineTo(8, 5);
      ctx.closePath();
      ctx.fill();
      // Üst kanat
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.moveTo(-6, -5);
      ctx.lineTo(-12, -10);
      ctx.lineTo(-2, -5);
      ctx.closePath();
      ctx.fill();
      // Alt kanat
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.lineTo(-12, 10);
      ctx.lineTo(-2, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

// Yükseltmeler: 10 seviye (geç seviyeler çok pahalı — para deposu)
const UPGRADES = {
  speed:    { name: t("Hız"),      icon: "👟", gorsel: "gel-hiz",    desc: t("Daha hızlı koş."),   max: 10, costs: [50,  100, 200, 400,  800,  1600, 3200, 6400,  12000, 24000] },
  damage:   { name: t("Hasar"),    icon: "💥", gorsel: "gel-hasar",  desc: t("Daha güçlü vur."),   max: 10, costs: [75,  150, 300, 600,  1200, 2400, 4800, 9600,  18000, 36000] },
  fireRate: { name: t("Atış Hızı"),icon: "⚡", gorsel: "gel-atis",   desc: t("Hızlı ateş et."),    max: 10, costs: [60,  120, 240, 480,  960,  1920, 3840, 7680,  15000, 30000] },
  range:    { name: t("Menzil"),   icon: "🎯", gorsel: "gel-menzil", desc: t("Uzaktan vur."),       max: 10, costs: [50,  100, 200, 400,  800,  1600, 3200, 6400,  12000, 24000] },
};

// YSG2 (kullanıcının onayladığı tasarım, 22-23 Ara 2026): tek geliştirme, bütün karakterlerde bütün süreli yetenekleri uzatır (karakter gücü,
// görünmezlik, kasırga, dondurma). Seviye başına %10, en çok %50; çevrimiçinde de aynı. Mitralyöz enerjisi uzamaz.
const YETENEK_GEL = { name: t("Yetenek Süresi"), icon: "⏳", gorsel: "gel-yetenek", max: 5, oran: 0.1, costs: [500, 1500, 4000, 10000, 25000] };
const YETENEK_SURE = { gorunmez: 5000, kasirga: 8000, dondurma: 5000 }; // ms, geliştirmesiz
function yetenekSeviye() { return Math.max(0, Math.min(YETENEK_GEL.max, Math.floor(Number(save && save.yetenekSv)) || 0)); }
function yetenekCarpani() { return Math.round((1 + yetenekSeviye() * YETENEK_GEL.oran) * 100) / 100; }
function yetenekSuresi(k) { return Math.round(YETENEK_SURE[k] * yetenekCarpani()); }
// Dondurma olayı ağda en çok 5 sn taşınır (veritabanı kuralı ve kurucu sınırı): uzun süre ikinci olayla tamamlanır
function dondurYolla(ev, sure) {
  const ilk = Math.min(5000, Math.round(sure));
  online.pendingEvents.push({ ...ev, duration: ilk });
  if (sure > ilk) (game.dondurBekleyen || (game.dondurBekleyen = [])).push({ an: performance.now() + sure - 5000, ev: { ...ev, duration: 5000 }, oyuncu: game.player });
}
function dondurBekleyenGonder(simdi) {
  const l = game.dondurBekleyen;
  if (!l || !l.length) return;
  for (let i = l.length - 1; i >= 0; i--) {
    if (l[i].oyuncu !== game.player || online.mode !== "client") { l.splice(i, 1); continue; }
    if (simdi >= l[i].an) { online.pendingEvents.push(l[i].ev); l.splice(i, 1); }
  }
}

// DNG2 kayıt göçü (bir kerelik, sürüm 3): kayıt VAR ve dengeSurum < 2 ise hız yükseltmesinin etkisi küçüldüğü için
// her karakterde hıza harcanan paranın %50'si (DENGE.hizIade) iade edilir (karakter başına yarım yukarı; iki kez
// iade olmaz: dengeSurum 2 olan deneme kayıtları yalnız bot hakkını alır). dengeSurum < 3 ise eski oyuncu bugüne
// kadar bedava kullandığı botu kalıcı korur (bot1 = true). Seviye düşürülmez, pet/kalp/öteki yükseltmeler aynen
// kalır. Sonra dengeSurum = 3; ikinci açılışta yinelenmez. UPGRADES'a bağlı olduğu için loadSave'den değil buradan
// (UPGRADES'ın hemen ardından) çağrılır; iade tutarı menü bildirimi için saklanır. Yeni kurulum 3 ile doğar: göç yok.
let dengeIadeMiktari = 0;
function dengeGocuUygula() {
  if (!save || (save.dengeSurum || 0) >= 3) return 0;
  const maliyet = UPGRADES.speed.costs;
  let toplam = 0;
  if ((save.dengeSurum || 0) < 2) {
    for (const ck of Object.keys(save.upgradesByChar || {})) {
      const sv = Math.max(0, Math.min(Number(save.upgradesByChar[ck] && save.upgradesByChar[ck].speed) | 0, maliyet.length));
      let harcanan = 0;
      for (let i = 0; i < sv; i++) harcanan += maliyet[i];
      toplam += Math.floor(harcanan * DENGE.hizIade + 0.5);
    }
    save.para = (save.para || 0) + toplam;
  }
  save.bot1 = true;
  save.dengeSurum = 3;
  dengeIadeMiktari = toplam;
  try { persistSave(); } catch (_) { /* depolama kapalıysa bellekte kalır */ }
  return toplam;
}
dengeGocuUygula();

// ====== ÇİZİM YARDIMCILARI ======
// Önizleme tuvalleri için kalıcı kimlik (uc-avci.js animasyon durumunu buna göre saklar)
let _zirhsizCiz = false; // AZR2: true iken çizimde zırh yok (öbür oyuncuların hayalet resmi, lobi simgeleri)
// AZR2: 3B çizimde giyili zırh kimliği: yalnız yerel oyuncu ("ben") ve seçili / ayrıntısı açık avcının önizlemeleri; öbürlerinde ""
function avciZirhCizimAnahtari(charKey, kimlik) {
  if (_zirhsizCiz || typeof avciZirhGorunumAnahtari !== "function") return "";
  const k = String(kimlik || "");
  let goster = k === "ben";
  if (!goster && k.indexOf("onizleme") === 0) {
    try { goster = charKey === save.selectedChar || (typeof charDetayKey === "string" && charKey === charDetayKey); } catch (_) { goster = false; }
  }
  return goster ? (avciZirhGorunumAnahtari(charKey) || "") : "";
}
// YZD2: canlı önizleme (kürsü, karakter kartı, ayrıntı) göz hizasından çizilirken { derece, aci }; yalnız çizim süresince dolu
let _onizlemeBakis = null;
let _onizlemeGolgesiz = false; // gorsel.js canliOnizlemeCiz yalnız çizim süresince açar (ayakAlt verilen önizleme)
const _onizlemeKimlikleri = new WeakMap();
let _onizlemeKimlikSayac = 0;
function _onizlemeKimlik(ctx) {
  const cv = ctx && ctx.canvas;
  if (!cv) return "onizleme-" + (++_onizlemeKimlikSayac);
  let k = _onizlemeKimlikleri.get(cv);
  if (!k) { k = "onizleme-" + (++_onizlemeKimlikSayac); _onizlemeKimlikleri.set(cv, k); }
  return k;
}
// 3D çizimi ölçer: UcAvci.ciz süresi başarım korumasına bildirilir (UC3K: yavaşlıkta 3D kapanmaz, hafif kipe geçer).
function ucCizOlc(ctx, o) {
  const bas = performance.now();
  const sonuc = window.UcAvci.ciz(ctx, o);
  if (window.UcAvci.sureEkle) window.UcAvci.sureEkle(performance.now() - bas);
  return sonuc;
}
// GLG1: karakterin ayak çizgisi (yerel birim). 3D model ayakları y + kk.alt*s'te durur; 2D kod gövdesinin tabanı 45*s.
const AYAK_DUZELT_3D = 0; // ölçüldü: 3D ayak tabanı ile kk.alt farkı <= 2 px (gölge yine tabana oturur)
function ayakY(charKey, costumeIdx, s) {
  const kk = typeof karakterKodKutusu === "function" ? karakterKodKutusu(charKey, costumeIdx) : null;
  const duzelt = (window.UcAvci && UcAvci.hazir && typeof UcAvci.destek === "function" && UcAvci.destek()) ? AYAK_DUZELT_3D : 0;
  return (kk && Number.isFinite(kk.alt) ? kk.alt : 45) * s + duzelt;
}
// GLG1: yere oturan gölge. Önce yumuşak düşen gölge (hafif sağa/aşağı), sonra temas gölgesi (kaymasız, ayak tabanına yapışır).
function zeminGolgesi(ctx, x, y, s, yumusak = true) {
  if (yumusak) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 22 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(x, y, 17 * s, 5.5 * s, 0, 0, Math.PI * 2); ctx.fill();
}
function drawCharacter(ctx, charKey, costumeIdx, x, y, size, faceDir = 0, walkPhase = 0, aimRaise = 0, shootRecoil = 0, gunKey = "", bakisSol = null, aci3d = null, kimlik3d = null, ozel3d = null, sadeceOnbellek = false, golgesiz = false) {
  if (!CHARACTERS[charKey] || !COSTUMES[charKey]) charKey = "kinkin"; // yeni sürümden gelen oyuncunun karakteri bende yoksa
  const s = size / 100;
  const isWalking = walkPhase > 0;
  const swing = isWalking ? Math.sin(walkPhase * 12) : 0;
  const kimlik = kimlik3d || (aci3d !== null ? "ben" : _onizlemeKimlik(ctx));
  const adm = isWalking && !ozel3d ? admDurumAl(kimlik) : null;
  // YUR1: gövde yalnız ayaklar havadayken yükselir (temas sırasında oynasa ayak yerde kayardı)
  const bob = adm ? admZipla(kimlik, walkPhase, size) : isWalking ? Math.abs(swing) * 1.5 * s : 0;
  // Yürürken hafif vücut salınımı (YUR1: ayak çizgisi çevresinde, ayağı yerinden oynatmaz)
  const torsoLean = swing * (adm ? 0.025 : 0.04), yalpaY = adm ? ayakY(charKey, costumeIdx, s) : 0;

  ctx.save();
  ctx.translate(x, y);
  // GLG1: gölge yerde, sallanmadan. MEN4: menü kaidesinde gölgeyi sahne çizer (style.css .hunter-havuz), tuval çizmez
  if (!_onizlemeGolgesiz && !golgesiz) zeminGolgesi(ctx, 0, ayakY(charKey, costumeIdx, s), s); // SUR1: araçta oturan sürücüde gölge yok
  ctx.translate(0, -bob);
  if (yalpaY) { ctx.translate(0, yalpaY); ctx.rotate(torsoLean); ctx.translate(0, -yalpaY); } else ctx.rotate(torsoLean);
  // HRK1: yaylı ağırlık hissi (kalkış, duruş, yatma, atış sallanması, darbe); yalnız oyun avcılarında, dururken dönüşüm yok
  if (typeof hrkAl === "function" && kimlik.indexOf("onizleme") !== 0 && !ozel3d) hrkUygula(ctx, hrkAl(kimlik, charKey, x, y, isWalking, shootRecoil, aci3d, performance.now()), ayakY(charKey, costumeIdx, s));
  // Dururken hafif nefes (anim.js): ayak hizası sabit, gövde çok az uzayıp kısalır
  const nefes = typeof avciNefes === "function" ? avciNefes(performance.now(), isWalking) : 0;
  if (nefes) { ctx.translate(0, 45 * s); ctx.scale(1 - nefes * 0.5, 1 + nefes); ctx.translate(0, -45 * s); }

  // MSH5: avcı YALNIZ Meshy modelidir. Önce canlı 3D (uc-avci.js, Meshy GLB); çizemezse (model yükleniyor, 3D kapalı, WebGL yok)
  // Meshy modelinin durağan karesi (gorsel.js meshyKareCiz: sola bakarken yatay aynalı); kare de yoksa yalnız gölge kalır.
  // Kod çizimi, ChatGPT karakter resmi ve kodla silah yoktur.
  if (window.UcAvci && window.UcAvci.hazir) {
    if (ucCizOlc(ctx, {
      charKey, costumeIdx, x: 0, y: 0, size, aci: _onizlemeBakis ? _onizlemeBakis.aci : aci3d, kameraDerece: _onizlemeBakis ? _onizlemeBakis.derece : undefined,
      yuruyor: isWalking, kosuyor: false, walkPhase, shootRecoil,
      aimRaise, nisan: aimRaise > 0.4, gunKey, kimlik, ozel: ozel3d || undefined, sadeceOnbellek, adm,
      zirh: avciZirhCizimAnahtari(charKey, kimlik), // AZR2: giyili avcı zırhı
    })) { ucNamluAlevi(ctx, kimlik, s, shootRecoil); ctx.restore(); return; } // NML1: alev görünen namlu ucunda
  }
  const solaBakar = bakisSol === null ? Math.cos(faceDir) < 0 : !!bakisSol;
  // GL4: WebGL2 zorunlu; 3D'siz kare tablosu (MSH6) kaldırıldı. Durağan kare yalnız model yüklenirken görünür.
  if (typeof meshyKareCiz === "function") meshyKareCiz(ctx, charKey, costumeIdx, s, solaBakar);
  ctx.restore();
}

// Hayalet olan oyuncunun görüntüsü (çevrimiçi oyunda ölen oyuncu): karakter bir kez ayrı bir tuvale çizilip mavi tonla
// boyanır, her karede tek drawImage ile süzülerek basılır. Eskiden ctx.filter (hue-rotate) kullanılıyordu; tuval
// filtresi karakterin onlarca çizim işleminin her birine ayrı uygulandığı için biri ölünce iki cihazda da kare
// 0,4–4 sn sürüyor, oyun donuyordu (test/cizim.test.mjs).
const _hayaletGorunumleri = {};
function hayaletGorunumu(charKey, costumeIdx) {
  const k = Math.min(window.devicePixelRatio || 1, 2) * (game.viewScale || 1); // ekran çözünürlüğünde, bulanık olmasın
  const anahtar = `${charKey}:${costumeIdx || 0}:${k.toFixed(2)}`;
  let g = _hayaletGorunumleri[anahtar];
  if (g) return g;
  const w = 140, h = 150, ox = 70, oy = 80;
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
  const c = cv.getContext("2d");
  c.scale(k, k);
  _zirhsizCiz = true; // AZR2: hayalet resmi zırhsız (öbür oyuncular da kullanır)
  try { drawCharacter(c, charKey, costumeIdx || 0, ox, oy, 70); } finally { _zirhsizCiz = false; }
  c.globalCompositeOperation = "source-atop"; // yalnız karakterin üstü boyanır
  c.fillStyle = "rgba(147, 197, 253, 0.6)";
  c.fillRect(0, 0, w, h);
  g = _hayaletGorunumleri[anahtar] = { cv, w, h, ox, oy };
  return g;
}
function hayaletOyuncuCiz(ctx, charKey, costumeIdx, x, y, alpha) {
  const g = hayaletGorunumu(charKey, costumeIdx);
  const suzul = Math.sin(performance.now() / 350 + x * 0.01) * 4; // hayalet gibi hafifçe süzülür
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(g.cv, x - g.ox, y - g.oy + suzul, g.w, g.h);
  ctx.restore();
}

// Papatya: beyaz yapraklar, sarı göbek (Silsen'in bayrağı ve mermisi)
function drawFlower(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = "#fdf2f8";
  ctx.strokeStyle = "#db2777";
  ctx.lineWidth = Math.max(0.6, r * 0.12);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.55, r * 0.3, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#facc15";
  ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#a16207";
  ctx.stroke();
  ctx.restore();
}

// Tüy: ucu sağa bakan, ortası çizgili (Serçin'in silahı ve mermisi)
function drawFeather(ctx, x, y, len) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#fef3c7";
  ctx.strokeStyle = "#92400e";
  ctx.lineWidth = Math.max(0.6, len * 0.05);
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(0, -len * 0.32, len / 2, 0);
  ctx.quadraticCurveTo(0, len * 0.32, -len / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.moveTo(len * 0.1, -len * 0.1);
  ctx.quadraticCurveTo(len * 0.3, -len * 0.08, len / 2, 0);
  ctx.quadraticCurveTo(len * 0.3, len * 0.08, len * 0.1, len * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len * 0.6, 0);
  ctx.lineTo(len / 2, 0);
  ctx.stroke();
  ctx.restore();
}

// Envanter silahları: sapı aşağıda, namlusu sağa bakan "L" biçimi (çizimlerdeki gibi). Birim: s.
// Silahların kod çizimindeki kutusu (s birimi; x, y, w, h): resim bu kutuya sığdırılır
const SILAH_KUTU = { baloncuk: [-2, -6, 21, 15], lazer: [-2, -5, 25, 14], yesil: [-1, -5, 16, 13], pompali: [-4, -6, 28, 15], bazuka: [-6, -8, 30, 18], bumerang: [-4, -11, 20, 20], pervane: [-4, -11, 20, 20], testere: [-4, -11, 20, 20] }; // BMR1

// Dükkân silahlarının 3D resim uzunluğu (s birimi; W3 paftası, gorsel.js)
const SILAH3D_DUKKAN = { baloncuk: 21, lazer: 25, yesil: 16, pompali: 28, bazuka: 30 };

function drawGunShape(ctx, gunKey, s) {
  if (typeof silahTaban === "function") gunKey = silahTaban(gunKey); // AZR4: nadir silah taban silahın çizimini kullanır
  // ChatGPT 3D silah resmi (W3 paftası, gorsel.js): tutma yeri (0, 0)'da, namlu sağa bakar
  if (typeof silah3d === "function" && silah3d(gunKey)) { silah3dCiz(ctx, gunKey, s, SILAH3D_DUKKAN[gunKey] || 22); return; }
  const kutuR = SILAH_KUTU[gunKey];
  if (kutuR && typeof gorselKutuya === "function" && gorselKutuya(ctx, `silah-${gunKey}`, kutuR[0] * s, kutuR[1] * s, kutuR[2] * s, kutuR[3] * s)) return;
  const kutu = (renk, x, y, w, h, kenar = "#0f172a") => {
    ctx.fillStyle = renk;
    ctx.fillRect(x * s, y * s, w * s, h * s);
    ctx.strokeStyle = kenar; ctx.lineWidth = 1 * s;
    ctx.strokeRect(x * s, y * s, w * s, h * s);
  };
  switch (gunKey) {
    case "baloncuk": // mavi, tıknaz
      kutu("#1e3a8a", 0, 0, 6, 9);
      kutu("#2563eb", -2, -6, 18, 8);
      kutu("#93c5fd", 16, -5, 3, 6);
      ctx.fillStyle = "#bfdbfe"; ctx.fillRect(1 * s, -4 * s, 10 * s, 1.5 * s);
      break;
    case "lazer": // kırmızı, ince uzun
      kutu("#7f1d1d", 0, 0, 5, 9);
      kutu("#dc2626", -2, -5, 22, 5);
      ctx.fillStyle = "#fecaca"; ctx.fillRect(20 * s, -4 * s, 3 * s, 3 * s);
      break;
    case "yesil": // küçük yeşil, siyah kabza
      kutu("#111827", 0, 0, 6, 8);
      kutu("#16a34a", -1, -5, 13, 6);
      kutu("#4ade80", 12, -4, 3, 4);
      break;
    case "pompali": // açık mavi gövde, uzun turuncu namlu
      kutu("#0c4a6e", 0, 1, 6, 8);
      kutu("#7dd3fc", -4, -6, 14, 9);
      kutu("#ea580c", 8, -5, 16, 5);
      break;
    case "bazuka": // siyah-beyaz çizgili kalın boru
      kutu("#111827", 2, 2, 6, 8);
      kutu("#111827", -6, -8, 30, 10);
      ctx.fillStyle = "#fafafa";
      for (let i = 0; i < 4; i++) ctx.fillRect((-3 + i * 7) * s, -8 * s, 3 * s, 10 * s);
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1 * s;
      ctx.strokeRect(-6 * s, -8 * s, 30 * s, 10 * s);
      break;
  }
}

function drawHeart(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.4);
  ctx.bezierCurveTo(r, -r * 0.5, r * 1.1, r * 0.3, 0, r);
  ctx.bezierCurveTo(-r * 1.1, r * 0.3, -r, -r * 0.5, 0, r * 0.4);
  ctx.fill();
  ctx.restore();
}

function drawGhost(ctx, g) {
  const size = g.size, hp = g.hp, maxHp = g.maxHp;
  ctx.save();
  ctx.translate(g.x, g.y);
  if (g._suzul) ctx.globalAlpha *= 0.55; // FIX4: süzülen hayalet yarı saydam
  if (g.elit && typeof elitAlfa === "function") ctx.globalAlpha *= elitAlfa(g); // BEC1: gölge elit görünmezken yalnız gölgesi çizilir
  // Yuvadan belirme (KAY1): 0.6 sn içinde büyüyüp saydamdan tam görünür
  if (g.cikis > 0) {
    const k = Math.max(0, Math.min(1, 1 - g.cikis / 0.6));
    ctx.globalAlpha *= k;
    ctx.translate(0, (1 - k) * 16);
    const sc = 0.35 + 0.65 * k;
    ctx.scale(sc, sc);
  }
  const s = size / 40;
  // Kod animasyonu (anim.js): süzülme, doğuş, vurulma, göz kırpma; yalnız görüntü
  const animSimdi = performance.now();
  const an = typeof hayaletAnim === "function" ? hayaletAnim(g, animSimdi) : null;
  if (an && an.inis) {
    // Boss iniş dalgası: ChatGPT kareleri (N05) hazırsa onlar, değilse kod halkası
    if (typeof animHazir === "function" && animHazir("boss-inis"))
      animEfektEkle("kare", g.x, g.y + 20 * s, { ad: "boss-inis", sure: 0.45, boyut: 2.6 * size });
    else animEfektEkle("dalga", g.x, g.y + 22 * s, { renk: "248, 113, 113", olcek: s * 0.9 });
  }
  // Dünya Turu bossu ülkenin geleneksel kıyafetini giyer (kostumler.js); kayıt bozuksa bugünkü taçlı kırmızı boss
  const turUlke = g.isBoss && game.dunyaTuru ? turUlkesi() : null;
  const kostum = turUlke && kostumGecerliMi(turUlke.kostum) ? turUlke.kostum : null;
  const kostumZamani = performance.now() / 1000;

  // Boss için kırmızı aura
  if (g.isBoss) {
    const t = performance.now() / 300;
    const auraR = size * 0.95 + Math.sin(t) * 4;
    if (typeof gorselKutuya === "function" && typeof gorsel === "function" && gorsel("tehlike-halka")) {
      ctx.save();
      ctx.globalAlpha = 0.75 + 0.2 * Math.sin(t);
      gorselKutuya(ctx, "tehlike-halka", -auraR, -auraR, 2 * auraR, 2 * auraR);
      ctx.restore();
    } else {
      const auraGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, auraR);
      auraGrad.addColorStop(0, "rgba(255, 70, 70, 0.45)");
      auraGrad.addColorStop(1, "rgba(255, 70, 70, 0)");
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ANM1: ateş eden hayaletin çevresinde nabız gibi atan mor ışık (atışa hazır olduğunu sezdirir)
  if (g.isShooter && !g.isBoss && typeof anmParlama === "function" && !animAzHareket()) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    anmParlama(ctx, 0, -4 * s, size * 0.9, "192,132,252", 0.28 + 0.12 * Math.sin(animSimdi / 260 + (g.x || 0) * 0.05));
    ctx.restore();
  }
  // Gölge (hayaletler havada durur: temas gölgesi yok; sol üst ışık 2 px sağa, 1 px aşağı)
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(2, 22 * s + 1, 18 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // PTL2: itilen hayalet 0,25 sn itme yönünde ez-uzat + 80 ms beyaz parıltı (anim-ek.js; az harekette null)
  const itm = typeof aeItmeDonusum === "function" ? aeItmeDonusum(g, animSimdi) : null;
  if (itm && an && itm.parla > an.beyaz) an.beyaz = itm.parla;
  if (an) {
    hayaletDogusGirdabi(ctx, g, s, animSimdi);
    ctx.translate(0, an.dy);
    if (an.alfa < 1) ctx.globalAlpha *= an.alfa;
    ctx.scale(an.sx, an.sy);
  }
  if (itm) { ctx.rotate(itm.aci); ctx.scale(itm.sx, itm.sy); ctx.rotate(-itm.aci); if (itm.zip) ctx.translate(0, -itm.zip); if (itm.don) ctx.rotate(itm.don); } // BOM1: bombayla savrulan döner; BAL2: yerden hafif sekerek
  if (kasirgadaMi(g)) {
    // Kasırgaya kapılan hayalet havaya kalkar ve takla atarak döner
    ctx.translate(0, -7 * s);
    ctx.rotate(animSimdi / 1000 * 7 + (g.__faz || 0));
  }

  // Tonlama (HP'ye göre renk)
  let bodyColor;
  if (g.isBoss) bodyColor = kostum ? "#ede9fe" : "#dc2626";
  else if (maxHp >= 5) bodyColor = "#a78bfa";
  else if (maxHp >= 3) bodyColor = "#fda4af";
  else if (maxHp >= 2) bodyColor = "#fde68a";
  else bodyColor = "#ffffff";
  // Shooter (ateş eden) hayalet: kırmızımsı mor + parlayan kontur
  if (g.isShooter) bodyColor = "#c084fc";
  // Donmuş hayalet: buz mavisi tonu
  const isFrozen = (g.frozenUntil || 0) > performance.now();
  if (isFrozen) bodyColor = "#bae6fd";

  // ChatGPT görseli varsa (gorsel.js) gövde, yüz ve atış parıltısı resimden; yoksa kod çizimi. Dünya Turu bossu ülkesinin
  // kıyafetli resmiyle (U paftaları), o ülkenin resmi yoksa kıyafet kodla
  // YUZ1: sıradan hayaletin canlılığı (yöne dönme, ez-uzat, eğilme, vurulma tepkisi, ifade karesi, etek sisi); dönüşüm yalnız gövdeyi kapsar (can çubuğu etkilenmez)
  ctx.save();
  if (typeof yuzUygula === "function" && yuzUygula(ctx, g, s, animSimdi, an, kasirgadaMi(g)) && typeof yuzParcacikCiz === "function") yuzParcacikCiz(ctx, g, s, animSimdi);
  else if (g.isBoss && typeof bossYuzUygula === "function") bossYuzUygula(ctx, g, s, animSimdi, an, kasirgadaMi(g)); // BYZ1: boss canlılığı ve yüz ifadesi (boss-yuz.js)
  const resimli = typeof hayaletResmiCiz === "function" && hayaletResmiCiz(ctx, g, s, bodyColor, isFrozen, an, kostum ? turUlke.kod : null);
  if (!resimli) {
    // Vücut
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(0, -5 * s, 18 * s, Math.PI, 0);
    ctx.lineTo(18 * s, 18 * s);
    const wave = 4;
    for (let i = wave; i >= 0; i--) {
      const wx = -18 * s + (i / wave) * 36 * s;
      const wy = (i % 2 === 0 ? 14 : 22) * s + (an && an.dalga ? Math.sin(an.dalga + i * 1.3) * 1.6 * s : 0);
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(-18 * s, 18 * s);
    ctx.closePath();
    ctx.fill();
    if (an && an.beyaz > 0) {
      // Vurulma parlaması: gövde kısa bir an beyaza döner
      ctx.save();
      ctx.globalAlpha *= an.beyaz * 0.75;
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    }
    if (kostum) bossKostumuCiz(ctx, s, kostum, kostumZamani, "govde");

    // Boss tacı (Dünya Turu'nda yerine ülkenin başlığı gelir)
    if (g.isBoss && !kostum) {
      ctx.save();
      if (an) ctx.translate(0, an.tacDy * s); // taç hafifçe sallanır
      ctx.fillStyle = "#ffd166";
      ctx.strokeStyle = "#a16207";
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      const cw = 20 * s;
      ctx.moveTo(-cw, -22 * s);
      ctx.lineTo(-cw + 2 * s, -34 * s);
      ctx.lineTo(-cw / 2, -28 * s);
      ctx.lineTo(0, -38 * s);
      ctx.lineTo(cw / 2, -28 * s);
      ctx.lineTo(cw - 2 * s, -34 * s);
      ctx.lineTo(cw, -22 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Mücevher
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(0, -29 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Gözler (kırparken ince çizgi)
    ctx.fillStyle = g.isBoss ? "#fde047" : "#222";
    ctx.beginPath();
    if (an && an.kirp) {
      ctx.ellipse(-6 * s, -5 * s, 3.2 * s, 0.9 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(6 * s, -5 * s, 3.2 * s, 0.9 * s, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(-6 * s, -5 * s, 3 * s, 0, Math.PI * 2);
      ctx.arc(6 * s, -5 * s, 3 * s, 0, Math.PI * 2);
    }
    ctx.fill();

    // Ağız
    ctx.fillStyle = g.isBoss ? "#7f1d1d" : "#222";
    ctx.beginPath();
    ctx.ellipse(0, 3 * s, g.isBoss ? 5 * s : 3 * s, g.isBoss ? 5 * s : 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    if (an) hayaletSarjCiz(ctx, s, an.sarj, g.isBoss); // atıştan önce ağzın önünde büyüyen küre
    if (kostum) bossKostumuCiz(ctx, s, kostum, kostumZamani, "bas");
  }
  ctx.restore(); // YUZ1

  // HP barı
  if (hp < maxHp) {
    const w = (g.isBoss ? 60 : 32) * s;
    const hpY = g.isBoss ? -44 * s : -28 * s;
    // GOR4: ChatGPT altın can çerçevesi (ui-can-cubugu) varsa canCubuguCiz (CAN1: dolgu çerçevenin oluğunun üstünde)
    if (!canCubuguCiz(ctx, 0, hpY + 2.5 * s, w, hp / maxHp, g.isBoss ? "#ef4444" : "#06d6a0")) {
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(-w / 2, hpY, w, 5 * s);
      ctx.fillStyle = g.isBoss ? "#ef4444" : "#06d6a0";
      ctx.fillRect(-w / 2, hpY, w * (hp / maxHp), 5 * s);
    }
  }

  ctx.restore();
}

// Efsane kostüm aurası: avcının altında altın-mor halka + yükselen pırıltılar (2D, ucuz)
function efsaneAuraCiz(ctx, x, y, now = performance.now()) {
  const sn = now / 1000;
  if (typeof animHazir === "function" && animHazir("efsane-aura") && typeof animDongu === "function") {
    const kare = animDongu("efsane-aura", sn, 10);
    if (kare && typeof animCiz === "function") { animCiz(ctx, "efsane-aura", kare, x - 46, y - 24, 92, 56); return; }
  }
  ctx.save();
  ctx.translate(x, y + 14);
  const nabiz = 1 + Math.sin(sn * 3) * 0.08;
  ctx.scale(nabiz, nabiz);
  ctx.shadowColor = "#a855f7"; ctx.shadowBlur = 12;
  ctx.fillStyle = "rgba(168,85,247,0.16)";
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(251,191,36,0.9)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 12, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  for (let i = 0; i < 6; i++) {
    const a = sn * 1.6 + i * Math.PI / 3;
    const px = Math.cos(a) * 30;
    const py = -((sn * 22 + i * 11) % 30);
    ctx.globalAlpha = 0.55 + Math.sin(sn * 4 + i) * 0.3;
    ctx.fillStyle = i % 2 ? "#fde047" : "#c4b5fd";
    ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// OKA1 (19 Ara 2026, kullanıcı: "Güllü'nün oku gittiği görünsün, ok atıyor, başka bir şey uçuyor havada"): Güllü'nün mermisi
// gerçek ok: Mark'ın ok resmi (ChatGPT) bir kez kopyalanır, yeşil tüyler Güllü'nün pembesine boyanır.
let _gulOk = null, _gulOkYukle = null;
function gulOkResmi() {
  if (_gulOk) return _gulOk;
  let im = typeof gorsel === "function" ? gorsel("mermi-mark") : null;
  if (!im) { // Mark'ın ülke resimleri henüz yüklenmemiş olabilir: ok resmi kendisi yüklenir
    if (!_gulOkYukle) { _gulOkYukle = new Image(); _gulOkYukle.src = "gorsel/mermi-mark.webp"; }
    im = _gulOkYukle;
  }
  if (!im || !im.complete || !im.naturalWidth) return null;
  try {
    const c = document.createElement("canvas");
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d");
    x.drawImage(im, 0, 0);
    const v = x.getImageData(0, 0, c.width, c.height), d = v.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (g > r + 20 && g > b + 10) { const l = g; d[i] = Math.min(255, l * 1.15 + 40); d[i + 1] = Math.round(l * 0.45); d[i + 2] = Math.min(255, Math.round(l * 0.8 + 20)); }
    }
    x.putImageData(v, 0, 0);
    _gulOk = c;
  } catch (_) { _gulOk = null; return null; }
  return _gulOk;
}
function drawProjectile(ctx, p) {
  if (p.prv) return; // BMR1: hayaletlerin üstünde çizilir (pervaneUstCiz)
  if (typeof aeMermiIziCiz === "function") aeMermiIziCiz(ctx, p); // iz ve parlama (anim-ek.js)
  if (p.sup && typeof superMermiCiz === "function") superMermiCiz(ctx, p); // SLH3: süper mermi ışığı, izi, pırıltıları
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.sup && typeof superMermiOlcek === "function") { const so = superMermiOlcek(p); ctx.scale(so, so); } // SLH3: kademe büyüklüğü
  const ang = Math.atan2(p.vy, p.vx);
  if (typeof aeMermiKareCiz === "function" && aeMermiKareCiz(ctx, p, ang)) { ctx.restore(); return; }
  if (!p.gun && p.charKey === "gul" && typeof gulOkResmi === "function") { // OKA1: Güllü gerçek ok atar (kalpli anahtar değil)
    const ok = gulOkResmi();
    if (ok) {
      const en = 50 * (p.k || 1), boy = en * ok.height / ok.width;
      ctx.save(); ctx.rotate(ang);
      ctx.drawImage(ok, -en / 2, -boy / 2, en, boy);
      ctx.restore(); ctx.restore(); return;
    }
  }
  if (!p.gun && p.charKey) {
    const yaricap = { kinkin: 8, veryi: 8, kornet: 9, mark: 13, gul: 13, kent: 9, ponko: 8, rani: 5.5, beti: 7, fanatik: 10, silsen: 7, sercin: 18 }[p.charKey];
    if (yaricap && typeof gorsel === "function" && gorsel("mermi-" + p.charKey) && typeof gorselKutuya === "function") {
      const boy = yaricap * 2.6 * (p.k || 1); // ATS2: çok mermili atışta küçük mermi
      ctx.save();
      if (p.charKey === "kent" || p.charKey === "silsen") { if (typeof aeAzHareket !== "function" || !aeAzHareket()) ctx.rotate(performance.now() / 90); }
      else ctx.rotate(ang);
      gorselKutuya(ctx, "mermi-" + p.charKey, -boy / 2, -boy / 2, boy, boy);
      ctx.restore();
      ctx.restore(); return;
    }
  }
  if (p.gun === "yildiz") {
    const boy = p.buyukYildiz ? 22 : 12;
    if (typeof animHazir === "function" && animHazir("mermi-yildiz") && typeof animDongu === "function" && typeof animCiz === "function") {
      const kare = animDongu("mermi-yildiz", performance.now() / 1000, 10);
      if (kare) { animCiz(ctx, "mermi-yildiz", kare, -boy, -boy, boy * 2, boy * 2); ctx.restore(); return; }
    }
    ctx.save();
    ctx.shadowColor = "#fde047"; ctx.shadowBlur = 14;
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? boy * 0.45 : boy;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore(); return;
  }
  if (p.gun === "gokkusagi") {
    // GOR4: ChatGPT gökkuşağı ışını (yatay ışın; mermi yönüne döndürülür). Yoksa kod çizimi.
    if (typeof gorsel === "function" && gorsel("efekt-gokkusagi")) {
      ctx.save(); ctx.rotate(ang);
      resmiKutuyaCiz(ctx, gorsel("efekt-gokkusagi"), -22, -8, 44, 16);
      ctx.restore(); ctx.restore(); return;
    }
    const g = ctx.createLinearGradient(-12, 0, 12, 0);
    g.addColorStop(0, "#ef4444"); g.addColorStop(0.25, "#f59e0b"); g.addColorStop(0.5, "#22c55e");
    g.addColorStop(0.75, "#3b82f6"); g.addColorStop(1, "#a855f7");
    ctx.save(); ctx.rotate(ang);
    ctx.shadowColor = "#a855f7"; ctx.shadowBlur = 12;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore(); return;
  }
  if (p.gun === "ejder") {
    // GOR4: ChatGPT alev nefesi (dar ucu arkada, geniş ucu gidilen yönde); mermi yönüne döndürülür
    if (typeof gorsel === "function" && gorsel("efekt-ejder-alev")) {
      ctx.save(); ctx.rotate(ang);
      resmiKutuyaCiz(ctx, gorsel("efekt-ejder-alev"), -18, -10, 36, 20);
      ctx.restore(); ctx.restore(); return;
    }
    ctx.save(); ctx.rotate(ang);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 11);
    g.addColorStop(0, "#fef3c7"); g.addColorStop(0.45, "#fb923c"); g.addColorStop(1, "rgba(220,38,38,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore(); return;
  }
  if (p.gun) { drawGunProjectile(ctx, p.gun, ang); ctx.restore(); return; }
  switch (p.charKey) {
    case "kinkin": {
      // Camgöbeği enerji topu
      ctx.shadowColor = "#22d3ee"; ctx.shadowBlur = 14;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 8);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, "#22d3ee");
      grad.addColorStop(1, "rgba(8, 145, 178, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "veryi": {
      // Gri taş yumru — düzensiz şekil
      ctx.rotate(ang);
      ctx.fillStyle = "#525252";
      ctx.beginPath();
      ctx.moveTo(-7, -5); ctx.lineTo(6, -7); ctx.lineTo(8, 0);
      ctx.lineTo(6, 7);  ctx.lineTo(-7, 5); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1f1f1f"; ctx.lineWidth = 1; ctx.stroke();
      // Üst parıltı
      ctx.fillStyle = "#a3a3a3";
      ctx.fillRect(-3, -3, 4, 1.5);
      break;
    }
    case "kornet": {
      // Mor büyü topu + dönen sarı yıldız
      ctx.shadowColor = "#a855f7"; ctx.shadowBlur = 16;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 9);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.4, "#c084fc");
      grad.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fde047";
      ctx.rotate(performance.now() / 100);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = (i / 5) * Math.PI * 2;
        const a2 = a1 + Math.PI / 5;
        ctx.lineTo(Math.cos(a1) * 3.5, Math.sin(a1) * 3.5);
        ctx.lineTo(Math.cos(a2) * 1.6, Math.sin(a2) * 1.6);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case "mark":
    case "gul": {
      // Tahta ok (Mark kırmızı tüy / Gül sarı tüy)
      ctx.rotate(ang);
      if (p.charKey === "gul") ctx.scale(1.7, 1.7); // OKA1: resim yoksa da ok seçilir boyda
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-9, -1, 16, 2);
      ctx.fillStyle = "#9ca3af";
      ctx.beginPath();
      ctx.moveTo(7, -3.5); ctx.lineTo(12, 0); ctx.lineTo(7, 3.5); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = p.charKey === "mark" ? "#dc2626" : "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(-9, -2.5); ctx.lineTo(-13, 0); ctx.lineTo(-9, 2.5); ctx.closePath();
      ctx.fill();
      break;
    }
    case "kent": {
      // Fırlatılan bıçak — hızla döner
      ctx.rotate(performance.now() / 50);
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(-1.5, -8); ctx.lineTo(1.5, -8); ctx.lineTo(2.5, 4); ctx.lineTo(-2.5, 4); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 0.5; ctx.stroke();
      // Sap (kahverengi)
      ctx.fillStyle = "#451a03";
      ctx.fillRect(-3, 4, 6, 5);
      // Metalik parıltı
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(-0.5, -7, 1, 9);
      break;
    }
    case "ponko": {
      // Altın tabanca kurşunu (kapsül şekli)
      ctx.rotate(ang);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(-5, -3); ctx.lineTo(3, -3);
      ctx.quadraticCurveTo(8, 0, 3, 3);
      ctx.lineTo(-5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#92400e"; ctx.lineWidth = 0.8; ctx.stroke();
      // Kovan kuyruk (kırmızı)
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-6, -2, 1.5, 4);
      ctx.shadowColor = "#fef3c7"; ctx.shadowBlur = 8;
      break;
    }
    case "rani": {
      // Yuvarlak taş — sapan mermisi
      ctx.fillStyle = "#a8a29e";
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#44403c"; ctx.lineWidth = 1; ctx.stroke();
      // Çatlaklar
      ctx.strokeStyle = "#57534e"; ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-2, -1); ctx.lineTo(0, 1); ctx.lineTo(2, -2);
      ctx.stroke();
      // Üst parıltı
      ctx.fillStyle = "#d6d3d1";
      ctx.beginPath(); ctx.arc(-1.5, -1.8, 1.2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "beti": {
      // Renkli şeker top (4 dilim, dönen)
      ctx.rotate(performance.now() / 200);
      const colors = ["#f43f5e", "#fbbf24", "#22d3ee", "#a855f7"];
      for (let i = 0; i < colors.length; i++) {
        ctx.fillStyle = colors[i];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 7, (i / colors.length) * Math.PI * 2, ((i + 1) / colors.length) * Math.PI * 2);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = "#222"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
      // Beyaz parıltı
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(-2, -2, 1.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "fanatik": {
      // Kırmızı-altın enerji yumruğu (yarım hilal)
      ctx.rotate(ang);
      ctx.shadowColor = "#dc2626"; ctx.shadowBlur = 12;
      const grad = ctx.createLinearGradient(-7, 0, 8, 0);
      grad.addColorStop(0, "rgba(220, 38, 38, 0)");
      grad.addColorStop(0.6, "#dc2626");
      grad.addColorStop(1, "#fde047");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-7, -5);
      ctx.quadraticCurveTo(0, 0, -7, 5);
      ctx.lineTo(7, 3);
      ctx.quadraticCurveTo(10, 0, 7, -3);
      ctx.closePath(); ctx.fill();
      // Sıcak çekirdek
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(4, 0, 2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "silsen": {
      // Dönen papatya top
      drawFlower(ctx, 0, 0, 7, performance.now() / 150);
      break;
    }
    case "sercin": {
      // Uçan tüy (gittiği yöne bakar)
      ctx.rotate(ang);
      drawFeather(ctx, 0, 0, 18);
      break;
    }
    case "bot": {
      // Bot'un camgöbeği kısa ışını
      ctx.rotate(ang);
      // GOR4: ChatGPT lazer ışını; uç başlıkları var, esnetilmez, bir kez çizilir (döşenmez)
      if (typeof gorsel === "function" && gorsel("efekt-bot-isin")) {
        resmiKutuyaCiz(ctx, gorsel("efekt-bot-isin"), -15, -4, 30, 8);
        break;
      }
      ctx.shadowColor = "#67e8f9"; ctx.shadowBlur = 10;
      ctx.fillStyle = "#a5f3fc";
      ctx.fillRect(-6, -2, 12, 4);
      break;
    }
    default: {
      // Fallback — eski sarı top
      ctx.fillStyle = "#ffd166";
      ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Envanter silahlarının mermileri (çizimlerdeki gibi: baloncuk, lazer çizgisi, yeşil nokta, saçma, çizgili kapsül)
function drawGunProjectile(ctx, gunKey, ang) {
  if (typeof silahTaban === "function") gunKey = silahTaban(gunKey); // AZR4: nadir silah mermisi taban biçimde (renk izden)
  switch (gunKey) {
    case "baloncuk": {
      const g = ctx.createRadialGradient(-2, -2, 0, 0, 0, 7);
      g.addColorStop(0, "#eff6ff");
      g.addColorStop(0.5, "#60a5fa");
      g.addColorStop(1, "rgba(37, 99, 235, 0.35)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 1; ctx.stroke();
      break;
    }
    case "lazer":
      if (typeof gorsel === "function" && gorsel("mermi-lazer") && typeof gorselKutuya === "function") {
        ctx.save(); ctx.rotate(ang); gorselKutuya(ctx, "mermi-lazer", -10, -10, 20, 20); ctx.restore(); return;
      }
      ctx.rotate(ang);
      ctx.shadowColor = "#f87171"; ctx.shadowBlur = 12;
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-10, -1.8, 20, 3.6);
      ctx.fillStyle = "#fee2e2";
      ctx.fillRect(-8, -0.6, 16, 1.2);
      break;
    case "yesil":
      if (typeof gorsel === "function" && gorsel("mermi-yesil") && typeof gorselKutuya === "function") {
        ctx.save(); ctx.rotate(ang); gorselKutuya(ctx, "mermi-yesil", -6.75, -6.75, 13.5, 13.5); ctx.restore(); return;
      }
      ctx.fillStyle = "#22c55e";
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1; ctx.stroke();
      break;
    case "pompali":
      if (typeof gorsel === "function" && gorsel("mermi-pompali") && typeof gorselKutuya === "function") {
        ctx.save(); ctx.rotate(ang); gorselKutuya(ctx, "mermi-pompali", -6, -6, 12, 12); ctx.restore(); return;
      }
      ctx.fillStyle = "#1f2937";
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#9ca3af";
      ctx.beginPath(); ctx.arc(-1.2, -1.2, 1.2, 0, Math.PI * 2); ctx.fill();
      break;
    case "bazuka":
      ctx.rotate(ang);
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.moveTo(-9, -5); ctx.lineTo(5, -5); ctx.quadraticCurveTo(12, 0, 5, 5); ctx.lineTo(-9, 5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fafafa";
      ctx.fillRect(-6, -5, 2.5, 10);
      ctx.fillRect(-1, -5, 2.5, 10);
      ctx.fillRect(4, -4.5, 2, 9);
      break;
  }
}

// ANM1: toplanabilire gölge, ışıltı, belirme pop'u ve kıvılcım (anim-ek.js); gövde drawPickupGovde'de (yalnız görüntü)
function drawPickup(ctx, p) {
  if (p.life !== undefined && p.life < 3 && Math.floor(p.life * 8) % 2 === 0) return;
  const cam = game.camera;
  if (cam && (p.x < cam.x - 40 || p.x > cam.x + game.W + 40 || p.y < cam.y - 40 || p.y > cam.y + game.H + 40)) return;
  const u = p.ucus > 0 && typeof sandikUcusKonum === "function" ? sandikUcusKonum(p) : null;
  if (u && u.gizli) return;
  if (typeof anmPickupAlti !== "function") { drawPickupGovde(ctx, p); return; }
  const now = performance.now();
  anmPickupAlti(ctx, p, now, u);
  const pop = anmAcilis(p, now);
  if (pop !== 1) {
    const x = p.x + (u ? u.dx : 0), y = p.y + (u ? u.dy : 0);
    ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop); ctx.translate(-x, -y);
    drawPickupGovde(ctx, p);
    ctx.restore();
  } else drawPickupGovde(ctx, p);
  anmPickupUstu(ctx, p, now, u);
}

function drawPickupGovde(ctx, p) {
  // Son 3 saniyede yanıp sön → bu kareyi atla
  if (p.life !== undefined && p.life < 3) {
    if (Math.floor(p.life * 8) % 2 === 0) return;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  const bob = typeof anmPickupBob === "function" ? anmPickupBob(p, performance.now()) : Math.sin(performance.now() / 200 + p.x) * 3;
  ctx.translate(0, bob);
  // SND3 (sandik.js): uçuş yayı, kademe halesi ve ışık sütunu; kendi çizdiği gövdede (Mücevher Kesesi) ya da henüz çıkmamış pikapta true
  if (typeof sandikPikapAlti === "function" && sandikPikapAlti(ctx, p)) { ctx.restore(); return; }

  // Elmas/zümrüt üstünde dört köşeli parıltı (N07): ~1,6 sn'de bir, konuma göre faz; yalnız ekrandaki mücevherlerde
  if ((p.kind === "elmas" || p.kind === "zumrut") && typeof animHazir === "function" && animHazir("mucevher-parilti")) {
    const cam = game.camera, W = game.W, H = game.H;
    const gorunur = !cam || (p.x > cam.x - 20 && p.x < cam.x + W + 20 && p.y > cam.y - 20 && p.y < cam.y + H + 20);
    if (gorunur) {
      const faz = p.x * 0.017 + p.y * 0.011;
      const dongu = (((performance.now() / 1000 + faz) / 1.6) % 1 + 1) % 1;
      const az = typeof animAzHareket === "function" && animAzHareket();
      if (az || dongu < 0.25) { // 0,4 sn parıltı / 1,6 sn döngü; az harekette tek sabit kare
        const n = animHazir("mucevher-parilti");
        const kare = az ? 1 : 1 + Math.min(n - 1, Math.floor((dongu / 0.25) * n));
        animCiz(ctx, "mucevher-parilti", kare, -14, -14, 28, 28);
      }
    }
  }

  if (p.kind === "kalp") {
    // Pulsing kırmızı kalp — çok dikkat çekici
    const t = performance.now() / 180;
    const sc = 1 + Math.sin(t) * 0.18;
    ctx.scale(sc, sc);
    // Aura
    // ChatGPT kalp aurası varsa resim (nabız bugünkü gibi), yoksa kod ışıması
    const kalpAura = typeof gorsel === "function" ? gorsel("kalp-aura") : null;
    if (kalpAura) {
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(t) * 0.2;
      resmiKutuyaCiz(ctx, kalpAura, -24, -24, 48, 48);
      ctx.restore();
    } else {
      const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
      aura.addColorStop(0, "rgba(252, 165, 165, 0.6)");
      aura.addColorStop(1, "rgba(252, 165, 165, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    // Kalp gövdesi
    if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, "kalp", -12, -13, 24, 22))) {
      ctx.shadowColor = "#fca5a5";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#ef4444";
      drawHeart(ctx, 0, -3, 11);
      // Parlama
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      drawHeart(ctx, -3, -5, 3);
    }
  } else if (p.kind === "guc") {
    // Dönen güç yıldızı + karakter ikonu
    const t = performance.now() / 300;
    ctx.save();
    if (typeof gorsel === "function" && gorsel("guc")) {
      ctx.rotate(Math.sin(t) * 0.35); // resim: sallanır (tam dönünce yıldızın şimşeği baş aşağı kalıyor)
      gorselKutuya(ctx, "guc", -17, -17, 34, 34);
    } else {
      ctx.rotate(t);
      ctx.fillStyle = "#fde047";
      ctx.shadowColor = "#fde047";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const a2 = a + Math.PI / 5;
        ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a2) * 6, Math.sin(a2) * 6);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // İçinde aktif karakterin ikonu
    ctx.shadowBlur = 0;
    // ChatGPT güç simgesi (guc-<karakter>) varsa yıldızın içine o çizilir; yoksa emoji yedek
    const gucKarakter = CHAR_POWERS[game.player && game.player.charKey] ? game.player.charKey : "kinkin";
    if (!(typeof gorselKutuya === "function" && typeof gorsel === "function" && gorsel("guc-" + gucKarakter)
      && gorselKutuya(ctx, "guc-" + gucKarakter, -10, -10, 20, 20))) {
      ctx.fillStyle = "#7c2d12";
      ctx.font = "800 14px Nunito, \"Baloo Bhaijaan 2\", sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(CHAR_POWERS[gucKarakter].icon, 0, 1);
    }
  } else if (p.kind === "para") {
    // Dönen para (anim.js): kenardan görünürken incelir, arka yüzde simge yok
    const don = typeof paraDonusu === "function" ? paraDonusu(performance.now(), p.x) : { sx: 1, on: true };
    ctx.scale(don.sx, 1);
    const paraKare = typeof animDongu === "function" ? animDongu("para", performance.now() / 1000 + p.x * 0.01, 10) : 0;
    if (paraKare) { // ChatGPT dönme kareleri (N06): ölçekle dönme yerine
      ctx.scale(1 / don.sx, 1);
      animGovdeCiz(ctx, "para", paraKare, -9.5, -9.5, 19, 19, false);
      ctx.restore();
      return;
    }
    if (typeof gorsel === "function" && gorsel("para")) {
      gorselKutuya(ctx, "para", -9.5, -9.5, 19, 19);
      if (!don.on) { ctx.fillStyle = "rgba(161, 98, 7, 0.35)"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); } // arka yüz
      ctx.restore();
      return;
    }
    ctx.fillStyle = don.on ? "#ffd166" : "#f2b84b";
    ctx.shadowColor = "#ffd166";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (don.on) {
      ctx.fillStyle = "#a16207";
      ctx.font = "800 11px Nunito, \"Baloo Bhaijaan 2\", sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", 0, 1);
    }
  } else if ((p.kind === "elmas" || p.kind === "zumrut") && typeof animDongu === "function" && animDongu(p.kind, 0, 1)) {
    // ChatGPT parıltı kareleri (N07)
    animGovdeCiz(ctx, p.kind, animDongu(p.kind, performance.now() / 1000 + p.x * 0.013, 5), -10, -12, 20, 24, false);
  } else if (p.kind === "elmas" && typeof gorselKutuya === "function" && gorselKutuya(ctx, "elmas", -10, -12, 20, 24)) {
    if (typeof mucevherParilti === "function") mucevherParilti(ctx, performance.now(), p.x);
  } else if (p.kind === "zumrut" && typeof gorselKutuya === "function" && gorselKutuya(ctx, "zumrut", -10, -12, 20, 24)) {
    if (typeof mucevherParilti === "function") mucevherParilti(ctx, performance.now(), p.x + 7);
  } else if (p.kind === "elmas") {
    ctx.fillStyle = "#60a5fa";
    ctx.shadowColor = "#60a5fa";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    if (typeof mucevherParilti === "function") mucevherParilti(ctx, performance.now(), p.x);
  } else if (p.kind === "zumrut") {
    ctx.fillStyle = "#10b981";
    ctx.shadowColor = "#10b981";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, -3);
    ctx.lineTo(6, 10);
    ctx.lineTo(-6, 10);
    ctx.lineTo(-8, -3);
    ctx.closePath();
    ctx.fill();
    if (typeof mucevherParilti === "function") mucevherParilti(ctx, performance.now(), p.x + 7);
  } else if ((p.kind === "esya" || p.kind === "silah" || p.kind === "kostum" || p.kind === "azirh" || p.kind === "nsilah" || p.kind === "taki" || p.kind === "tava") && typeof sandikPikapCiz === "function") { // AZR1c: zırh kalkanı; AZR4; GZD1: tava da çizilir
    sandikPikapCiz(ctx, p); // SND2: sandık ganimeti (eşya kesesi; silah + ⏳ rozeti); SND3: kostüm
  }
  ctx.restore();
}

// ====== AKI2: canlı arayüz (hareket, sayaç, giriş) ======
// Az hareket tercihi her çağrıda yeniden okunur (sınama emülasyonu sayfa açıldıktan sonra da çalışsın).
function akiAzHareket() {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Liste ögelerine sırayla giriş: 220 ms, 35 ms arayla, en çok 12 öge (sonrası 12'nin gecikmesiyle).
function akiListeGiris(kap, secici) {
  if (!kap || akiAzHareket()) return;
  const ogeler = [...kap.querySelectorAll(secici)];
  ogeler.forEach((el, i) => {
    el.style.animationDelay = `${Math.min(i, 11) * 35}ms`;
    el.classList.add("aki-giris");
  });
}

// Para/elmas/zümrüt sayaçları eski değerden yenisine yumuşak geçer (350 ms).
const _akiSayac = new WeakMap();
function akiSayacYaz(el, deger) {
  if (!el) return;
  const hedef = Number(deger) || 0;
  const onceki = Number(String(el.textContent).replace(/[^\d.-]/g, "")) || 0;
  const eski = _akiSayac.get(el);
  if (eski) cancelAnimationFrame(eski.raf);
  if (akiAzHareket()) { el.textContent = hedef; _akiSayac.delete(el); return; }
  // Aynı hedefe ikinci çağrı (ekran yeniden tazelenince): beklemeden bitir; metin hemen doğru okunur.
  if (eski && eski.hedef === hedef) { el.textContent = hedef; _akiSayac.delete(el); return; }
  if (onceki === hedef || !el.isConnected) { el.textContent = hedef; return; }
  const fark = hedef - onceki, bas = performance.now();
  const kayit = { hedef, raf: 0 };
  _akiSayac.set(el, kayit);
  const adim = (an) => {
    const k = Math.min(1, (an - bas) / 350);
    const yum = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(onceki + fark * yum);
    if (k < 1) kayit.raf = requestAnimationFrame(adim);
    else { el.textContent = hedef; _akiSayac.delete(el); }
  };
  kayit.raf = requestAnimationFrame(adim);
  if (hedef > onceki) { // artışta kısa bir "pop" (0.15 s)
    el.classList.remove("aki-sayi-pop");
    void el.offsetWidth;
    el.classList.add("aki-sayi-pop");
  }
}

// R49 menü-şeridi: dört sayaç hapının arkasına resim çerçeve (yüklenmemişse bugünkü görünüm kalır).
function menuSayacCercevesi() {
  const el = document.querySelector("#screen-menu .resources");
  if (!el) return;
  const im = typeof gorsel === "function" ? gorsel("menu-sayac") : null;
  if (!im) { el.classList.remove("aki-sayac-cerceve"); el.style.backgroundImage = ""; return; }
  el.classList.add("aki-sayac-cerceve");
  el.style.backgroundImage = `url("${im.src}")`;
}

// KNF1 konfeti (kullanıcı, 4 Aralık 2026: "Bu hiç güzel değil, daha küçük parçalardan ayrı ayrı üretip kodla karışık çalıştır"):
// ChatGPT'nin ayrı ayrı çizdiği küçük parçalar (PC04: kf-yildiz/kurdele/kagit/isilti-1..6) son dokunulan noktadan (dokunuş yoksa
// ortadan) yukarı saçılır. Hareket kodla: fırlama, yerçekimi, hava direnci, dönme; kâğıt takla atıp yaprak gibi salınır, kurdele
// dalgalanır, yıldız döner ve pırıldar; parçalar her patlamada karışık seçilir. Tek tuval, pointer-events yok; bitince kaldırılır.
// Parça resimleri yoksa eski tek resim (R49 menu-konfeti) yedek olarak patlar.
const KNF_TURLER = ["yildiz", "kurdele", "kagit", "isilti"];
const KNF_ADET = { yildiz: 7, kurdele: 8, kagit: 20, isilti: 10 };
// tür → [boy px (en az, en çok), hava direnci, ömür sn (en az, en çok)]
const KNF_AYAR = {
  yildiz: { boy: [20, 32], surtunme: 0.9, omur: [1.5, 2.1] },
  kurdele: { boy: [28, 40], surtunme: 1.5, omur: [1.7, 2.3] },
  kagit: { boy: [13, 20], surtunme: 2.1, omur: [1.8, 2.5] },
  isilti: { boy: [10, 17], surtunme: 2.4, omur: [0.9, 1.4] },
};
let _knf = null;      // { tuval, ctx, parcalar, raf, son } (çalışırken)
let _knfDokunus = null; // son dokunuş { x, y, t }: patlamanın çıkış noktası
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", (e) => { _knfDokunus = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
}
function knfResimleri() {
  if (typeof gorsel !== "function") return null;
  const r = {};
  let n = 0;
  for (const tur of KNF_TURLER) {
    r[tur] = [];
    for (let i = 1; i <= 6; i++) { const im = gorsel(`kf-${tur}-${i}`); if (im) { r[tur].push(im); n++; } }
  }
  return n ? r : null;
}
const knfAra = (a, b) => a + Math.random() * (b - a);
// kaynak: { x, y } (ekran px) verilmezse son dokunuş (0,8 sn içinde), o da yoksa ekranın ortası
function konfetiParcali(resimler, kaynak) {
  const W = window.innerWidth, H = window.innerHeight;
  const d = _knfDokunus && performance.now() - _knfDokunus.t < 800 ? _knfDokunus : null;
  const ox = kaynak ? kaynak.x : d ? d.x : W / 2, oy = kaynak ? kaynak.y : d ? d.y : H * 0.45;
  const olcek = Math.max(0.75, Math.min(1.3, Math.min(W, H) / 420)); // küçük ekranda biraz küçülür
  if (!_knf) {
    const tuval = document.createElement("canvas");
    tuval.className = "aki-konfeti-tuval";
    tuval.setAttribute("aria-hidden", "true");
    document.body.appendChild(tuval);
    _knf = { tuval, ctx: tuval.getContext("2d"), parcalar: [], raf: 0, son: performance.now() };
  }
  const parcalar = _knf.parcalar;
  // kenara yakın düğmede koni ekranın ortasına doğru eğilir (parçalar ekrandan kaçmasın)
  const kose = !!(kaynak && kaynak.kose);
  const egim = kose ? 0 : Math.max(-0.6, Math.min(0.6, ((W / 2 - ox) / W) * 1.4));
  for (const tur of KNF_TURLER) {
    const liste = resimler[tur];
    if (!liste.length) continue;
    const A = KNF_AYAR[tur];
    for (let i = 0; i < KNF_ADET[tur] * (kose ? 0.4 : 1); i++) {
      const aci = -Math.PI / 2 + egim + knfAra(-1.05, 1.05); // yukarı doğru geniş koni
      const hiz = knfAra(330, 720) * olcek * (tur === "isilti" ? 0.8 : 1) * (kose ? 0.4 : 1);
      parcalar.push({
        tur, im: liste[Math.floor(Math.random() * liste.length)],
        x: ox + knfAra(-10, 10), y: oy + knfAra(-6, 6),
        vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz,
        boy: knfAra(A.boy[0], A.boy[1]) * olcek,
        don: knfAra(0, Math.PI * 2), donHiz: knfAra(-1, 1) * (tur === "kagit" ? 7 : tur === "yildiz" ? 5 : 3),
        takla: knfAra(0, Math.PI * 2), taklaHiz: knfAra(6, 12), // kâğıt ve kurdelede kendi ekseninde dönüş (görünen en daralır)
        salin: knfAra(0, Math.PI * 2), salinHiz: knfAra(2.5, 4.5), salinGenlik: knfAra(18, 42) * olcek,
        yas: 0, omur: knfAra(A.omur[0], A.omur[1]), gecikme: tur === "isilti" ? knfAra(0, 0.25) : knfAra(0, 0.06),
      });
    }
  }
  if (!_knf.raf) { _knf.son = performance.now(); _knf.raf = requestAnimationFrame(konfetiKare); }
}
function konfetiKare(simdi) {
  const k = _knf;
  if (!k) return;
  const dt = Math.min(0.05, Math.max(0, (simdi - k.son) / 1000));
  k.son = simdi;
  const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  if (k.tuval.width !== Math.round(W * dpr) || k.tuval.height !== Math.round(H * dpr)) {
    k.tuval.width = Math.round(W * dpr); k.tuval.height = Math.round(H * dpr);
  }
  const c = k.ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  const g = 980 * Math.max(0.75, Math.min(1.3, Math.min(W, H) / 420));
  let kalan = 0;
  for (const p of k.parcalar) {
    if (p.gecikme > 0) { p.gecikme -= dt; kalan++; continue; }
    p.yas += dt;
    if (p.yas >= p.omur) continue;
    kalan++;
    const A = KNF_AYAR[p.tur];
    const sur = Math.exp(-A.surtunme * dt);
    p.vx *= sur; p.vy = p.vy * sur + g * dt * (p.tur === "kagit" || p.tur === "kurdele" ? 0.55 : p.tur === "isilti" ? 0.4 : 1);
    if (p.tur === "kagit" || p.tur === "kurdele") p.vy = Math.min(p.vy, 150); // düşüşte yaprak gibi yavaş süzülür
    p.salin += p.salinHiz * dt;
    // düşmeye geçince yana salınım (yükselirken yok)
    const sal = (p.tur === "kagit" || p.tur === "kurdele") && p.vy > 0 ? Math.sin(p.salin) * p.salinGenlik * dt * 3 : 0;
    p.x += p.vx * dt + sal; p.y += p.vy * dt;
    p.don += p.donHiz * dt; p.takla += p.taklaHiz * dt;
    const kalanOran = (p.omur - p.yas) / Math.min(0.45, p.omur * 0.4);
    let alfa = Math.min(1, kalanOran, p.yas / 0.06);
    let sx = 1, sy = 1;
    if (p.tur === "kagit") sx = Math.cos(p.takla);                 // takla: kâğıt dönerken incelir, ters yüzü görünür
    else if (p.tur === "kurdele") { sy = 0.75 + 0.25 * Math.cos(p.takla); sx = Math.cos(p.takla * 0.5) > 0 ? 1 : -1; }
    else if (p.tur === "yildiz") sx = 0.55 + 0.45 * Math.abs(Math.cos(p.takla * 0.35)); // yavaş döner, ara sıra daralır
    else if (p.tur === "isilti") { const t = 0.5 + 0.5 * Math.sin(p.yas * 18 + p.salin); alfa *= 0.45 + 0.55 * t; sx = sy = 0.7 + 0.5 * t; }
    if (alfa <= 0.01) continue;
    const r = p.im.naturalWidth && p.im.naturalHeight ? p.im.naturalWidth / p.im.naturalHeight : 1;
    const w = r >= 1 ? p.boy : p.boy * r, h = r >= 1 ? p.boy / r : p.boy;
    c.globalAlpha = alfa;
    c.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
    c.rotate(p.don);
    c.scale(Math.abs(sx) < 0.08 ? (sx < 0 ? -0.08 : 0.08) : sx, sy);
    if (p.tur === "kagit" && Math.cos(p.takla) < 0) c.filter = "brightness(0.78)"; // arka yüz biraz koyu
    c.drawImage(p.im, -w / 2, -h / 2, w, h);
    c.filter = "none";
  }
  c.globalAlpha = 1;
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (!kalan) { k.tuval.remove(); _knf = null; return; }
  k.parcalar = k.parcalar.filter((p) => p.gecikme > 0 || p.yas < p.omur);
  k.raf = requestAnimationFrame(konfetiKare);
}

// R49 konfeti yedeği: parça resimleri (PC04) yoksa satın alma ve bölüm kutlamasında ortada tek resim bir kez patlar
// (o da yoksa sessizce atlanır).
function konfetiPatlat(kaynak) {
  if (akiAzHareket()) return;
  if (!kaynak && document.body.classList.contains("oyunda")) kaynak = { x: document.documentElement.dir === "rtl" ? 70 : window.innerWidth - 70, y: 130, kose: true }; // BLD1: oyunda köşede küçük patlama
  const parcalar = knfResimleri();
  if (parcalar) { konfetiParcali(parcalar, kaynak); return; }
  const im = typeof gorsel === "function" ? gorsel("menu-konfeti") : null;
  if (!im) return;
  const kap = document.createElement("div");
  kap.className = "aki-konfeti";
  const resim = document.createElement("img");
  resim.src = im.src;
  resim.alt = "";
  kap.appendChild(resim);
  document.body.appendChild(kap);
  setTimeout(() => kap.remove(), 800);
}

// R49 parıltı: seçili karakter kartında ve sahip olunan efsane eşyalarda minik ışıltı.
function akiPariltiEkle(el) {
  if (!el) return;
  const im = typeof gorsel === "function" ? gorsel("menu-parilti") : null;
  if (!im || el.querySelector(".aki-parilti")) return;
  el.classList.add("aki-parilti-kap");
  const p = document.createElement("span");
  p.className = "aki-parilti";
  p.setAttribute("aria-hidden", "true");
  p.style.backgroundImage = `url("${im.src}")`;
  el.appendChild(p);
}

// ====== EKRAN YÖNETİMİ ======
function showScreen(id) {
  const yeni = document.getElementById(id);
  document.body.classList.toggle("oyunda", id === "screen-game"); // UYR2: oyun içi uyarılar küçük ve yarı saydam (style.css)
  const az = akiAzHareket();
  document.querySelectorAll(".screen").forEach((s) => {
    if (s === yeni) return;
    const eskiAktif = s.classList.contains("active");
    s.classList.remove("active", "screen-giris");
    if (eskiAktif && !az) { // eski ekran 120 ms solarken altta kalır (yeni ekran üstte)
      s.classList.add("screen-cikis");
      clearTimeout(s._akiCikis);
      s._akiCikis = setTimeout(() => s.classList.remove("screen-cikis"), 130);
    } else s.classList.remove("screen-cikis");
  });
  if (!yeni) return;
  if (id !== "screen-lobby" && typeof lboKapat === "function") lboKapat(); // LBO1: lobiden çıkınca lobi oyunu kapanır
  yeni.classList.remove("screen-cikis");
  yeni.classList.add("active"); // .active her zaman eşzamanlı (testler ve kod bunu bekler)
  if (typeof menuMuzigiDenetle === "function") setTimeout(menuMuzigiDenetle, 0); // MNM1: oyun dışı ekranlarda menü müziği
  if (id === "screen-menu" || id === "screen-lobby") setTimeout(() => { if (typeof surUyumDenetle === "function") surUyumDenetle(); }, 0); // SUR-UYUM
  if (!az) {
    yeni.classList.remove("screen-giris");
    void yeni.offsetWidth;
    yeni.classList.add("screen-giris");
    clearTimeout(yeni._akiGiris);
    yeni._akiGiris = setTimeout(() => yeni.classList.remove("screen-giris"), 200);
  }
  if (typeof menuDekorDurum === "function") menuDekorDurum(id === "screen-menu");
  eskiToastuKapat();
}

function goToMenu() {
  showScreen("screen-menu");
  if (typeof menuDekoruKur === "function") menuDekoruKur();
  refreshMenu();
  maybeShowUpdateNotes();
  if (dengeIadeMiktari > 0) { // DNG2 göçü: iade bildirimi bir kez
    showToast(t("⚖️ Denge güncellemesi: hız yükseltmelerin için {n} 💰 iade edildi; botun ve petlerin seninle.", { n: dengeIadeMiktari }));
    dengeIadeMiktari = 0;
  }
}

// ====== ONLINE / LOBİ ======
// 3.12.0'da yeniden yazıldı; veri düzeni ve Firebase kuralları aynı kaldı, eski sürümlerle aynı odada oynanır.
// - Oda tek bir "value" dinleyicisiyle değil hostUid / status / players / state için ayrı dinleyicilerle izlenir;
//   oda listesi dinleyicisi listeden çıkınca kapanır (eskiden oyun boyunca açık kalıyordu).
// - Hayalet, para ve düşman mermisi kimlikleri kalıcıdır: state'teki "i" alanı dizideki sıra değil kimliktir. Eski
//   istemciler bu sayıyı olaylarda (gi, pi) aynen geri gönderdiği için uyumludur. Eskiden bir hayalet ölünce
//   arkasındakilerin hepsi başka hayaletin yerine geçip ekranda yüzlerce piksel sıçrıyordu.
// - İstemci görüntüleri tamponlar ve ağın düzenine göre ayarlanan bir gecikmeyle geriden ara değerler (goruntuEkle,
//   aradegerle, akisGecikme): gönderenin saatine göre dizer (lastSeen damgası), hız sürekli eğriyle (Hermite) çizer,
//   tampon boşalınca kısa ve sönen ileri kestirim yapar, sapmayı ışınlamadan eritir. Konuğun kendi avcısı yereldir
//   (konumunu kendisi yazar; kurucu onu düzeltmez), bu yüzden kendi hareketinde gecikme ya da geri çekilme olmaz. Yazımlar onay beklemeden 100 ms'de bir gider; onayı gelmemiş en çok MP_YOLDA_TAVAN yazım
//   olur (yavaş ağda kuyruk birikip gecikme büyümez). Paralar yalnız değişince yazılır.
// - Herkes hayalet olunca tur biter (status "lobby"), kazançlar kaydedilir; ölen oyuncu sonraki bölümde doğar.
// - Host ayrılınca oda silinmez, en eski oyuncu host olur ve oyunu sürdürür.
// - Hayaletler yalnız host'u değil en yakın canlı oyuncuyu kovalar (update); istemcinin vurduğu hayalet ona sayılır.

function sunucuSimdi() { return Date.now() + (online.sunucuFarki || 0); }
function sunucuZamani() {
  return (window.firebase && firebase.database && firebase.database.ServerValue)
    ? firebase.database.ServerValue.TIMESTAMP : Date.now();
}

// Hayalet, para ve mermilerin kalıcı kimliği (host verir; state'te "i")
let _sonKimlik = 0;
function kimlik(o) {
  if (!o.id) o.id = ++_sonKimlik;
  return o.id;
}

// RTDB dizileri boşluklu dizi ya da nesne olarak gelebilir
function diziyeCevir(v) {
  if (!v) return [];
  return (Array.isArray(v) ? v : Object.values(v)).filter((x) => x && typeof x === "object");
}

let _sunucuSaatiDinleniyor = false;
function sunucuSaatiniDinle() {
  if (_sunucuSaatiDinleniyor) return;
  const db = fbDb(); if (!db) return;
  _sunucuSaatiDinleniyor = true;
  db.ref(".info/serverTimeOffset").on("value", (s) => { online.sunucuFarki = Number(s.val()) || 0; });
  // Bağlantı kopup gelince kopma temizliği yeniden kurulur; kayıt silindiyse yeniden yazılır
  db.ref(".info/connected").on("value", (s) => {
    if (s.val() === true && online.roomId && !online.ayriliyor) { setupOnDisconnect(); kaydimiTazele(true); }
  });
}

async function openOnline() {
  showScreen("screen-online");
  setOnlineStatus(t("Firebase'e bağlanıyor..."));
  online.uid = await onlineKimlik();
  if (online.uid) { setOnlineStatus(""); sunucuSaatiniDinle(); } else baglantiYok();
  geriDonusDenetle(false); // AYR1: yarım kalan oyun düğmesi
}
function leaveOnlineToOnline() {
  listeyiKapat();
  showScreen("screen-online");
  setOnlineStatus("");
}
function setOnlineStatus(msg) {
  const el = document.getElementById("online-status");
  if (el) el.textContent = msg || "";
}

function openCreateRoom() {
  showScreen("screen-create-room");
  const inp = document.getElementById("room-name-input");
  if (inp && !inp.value) inp.value = t("{ad}'in Odası", { ad: save.playerName || t("Avcı") });
  selectMaxPlayers(online.selectedMax || 6);
  odaKipiSec(online.selectedKip || "normal"); // dunya-turu.js
}
function selectMaxPlayers(n) {
  online.selectedMax = n;
  document.querySelectorAll(".max-btn").forEach((b) => {
    b.classList.toggle("active", parseInt(b.dataset.max, 10) === n);
  });
}

// Oda sürümü: yj (odada), sv (oyuncu kaydında). Harita yerleşimi ve obje çarpışma kutuları 3.21.0'dan sonra değişti;
// her istemci haritayı kendisi kurduğundan eski ve yeni sürüm aynı odada farklı harita görür. Kural yj >= 2 odaya sv >= 3 ister,
// yeni istemci de yj < 2 odaya girmez (katıl, kodla katıl, yeniden bağlan).
// BAY1: 3 = sunucu kipi varsayılan açık istemciler (eski sürüm sunucunun hayaletlerini görmez); kural yj >= 3 odada sv >= 4 ister.
// SUR-UYUM 12 Ara: 4 = 12 Ara sonrası (kurucu köprü güvenlik ağı, söz şeridi, sunucu kökü); eski istemci yeni odaya, yeni istemci eski odaya girmez
// HIZ1: 5 = yavaşlatılmış hızlar (tur odaları 7); eski ve yeni hızla oynayanlar aynı odaya giremez
const ODA_SURUM = 5;
// ULK1: 5 = ülke biçimli Dünya Turu haritası. Tur odalarının sürümü ayrı ilerler.
const TUR_ODA_SURUM = 7;
function odaSurumu(oda) { return oda && oda.tur ? TUR_ODA_SURUM : ODA_SURUM; }
const OYUNCU_SV = 8; // MGR8: 8 = mağaraya tek tek girilen sürüm. HTP2: 7 = Hayalet Topu'nu bilen istemci (odada daha eski avcı varsa maç açılmaz). MGR6: 6 = çevrimiçi mağarayı bilen istemci (kurucu odada daha eski avcı varsa mağaraya girmez)
function odaEskiMi(oda) { return !(oda && Number(oda.yj) >= odaSurumu(oda)); }
function odaYeniMi(oda) { return !!(oda && Number(oda.yj) > odaSurumu(oda)); } // SUR-UYUM: bu istemci eski
function eskiOdaBildir() { showToast(t("Bu oda eski sürümde. Arkadaşın oyunu güncellesin.")); }
function guncelOdaBildir() { showToast(t("Bu oda daha yeni sürümde. Oyunu güncelle.")); surUyumSeritGoster(true); }

// ====== SUR-UYUM: bayat sekme uyarısı (yalnız web; uygulamada hiç çalışmaz) ======
// Yayından önce açılmış sekme eski kodla oynar: dosyaların ETag'i açılışta saklanır, 120 sn'de bir ve menü/lobi açılınca
// yeniden sorulur; biri değiştiyse üstte "Yeni sürüm hazır · Yenile" şeridi çıkar. Hata/çevrimdışında sessiz geçilir.
const SUR_UYUM_DOSYALAR = ["game.js", "yolculuk.js", "ag-sunucu.js", "cekirdek/dunya.js", "nara.js"];
const SUR_UYUM_ARALIK_MS = 120000;
const _surEtag = {};
let _surDenetimSurer = false, _surSeritKapandi = false;
function surUyumNative() {
  try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } catch (_) { return false; }
}
async function surUyumDenetle() {
  if (surUyumNative() || typeof fetch !== "function" || _surDenetimSurer) return false;
  _surDenetimSurer = true;
  let degisti = false;
  try {
    for (const ad of SUR_UYUM_DOSYALAR) {
      let etag = "";
      try {
        const r = await fetch(ad, { method: "HEAD", cache: "no-store" });
        etag = (r && r.ok && r.headers && r.headers.get("ETag")) || "";
      } catch (_) { etag = ""; }
      if (!etag) continue;
      const eski = _surEtag[ad];
      if (!eski) _surEtag[ad] = etag;
      else if (eski !== etag) degisti = true;
    }
  } finally { _surDenetimSurer = false; }
  if (degisti) surUyumSeritGoster(false);
  return degisti;
}
// zorla: kullanıcı × ile kapatmış olsa da yeniden göster (yeni sürüm odasına girmeye çalıştı)
function surUyumSeritGoster(zorla) {
  if (surUyumNative() || !document.body) return;
  if (_surSeritKapandi && !zorla) return;
  if (document.getElementById("sur-uyum-serit")) return;
  const el = document.createElement("div");
  el.id = "sur-uyum-serit";
  el.className = "sur-uyum-serit";
  el.setAttribute("role", "status");
  const yazi = document.createElement("span");
  yazi.className = "sur-uyum-yazi";
  yazi.textContent = t("🔄 Yeni sürüm hazır");
  const yenile = document.createElement("button");
  yenile.type = "button";
  yenile.className = "sur-uyum-yenile";
  yenile.textContent = t("Yenile");
  yenile.addEventListener("click", (e) => { e.stopPropagation(); location.reload(); });
  const kapat = document.createElement("button");
  kapat.type = "button";
  kapat.className = "sur-uyum-kapat";
  kapat.textContent = "×";
  kapat.setAttribute("aria-label", t("Kapat"));
  kapat.addEventListener("click", (e) => { e.stopPropagation(); _surSeritKapandi = true; el.remove(); });
  el.append(yazi, yenile, kapat);
  document.body.appendChild(el);
}
// Sınama için: saklanan ETag'leri ve şeridi sıfırlar
function surUyumSifirla() {
  for (const k of Object.keys(_surEtag)) delete _surEtag[k];
  _surDenetimSurer = false; _surSeritKapandi = false;
  const el = document.getElementById("sur-uyum-serit");
  if (el) el.remove();
}
window.addEventListener("load", () => {
  if (surUyumNative()) return;
  surUyumDenetle();
  setInterval(() => { if (!document.hidden) surUyumDenetle(); }, SUR_UYUM_ARALIK_MS);
});

// GZD1: çift dokunuşta iki oda kurulmasın (ilk oda sahipsiz kalıp listede görünüyordu)
let _odaKuruluyor = false;
async function submitCreateRoom() {
  if (_odaKuruluyor) return;
  _odaKuruluyor = true;
  try { await submitCreateRoomIc(); } finally { _odaKuruluyor = false; }
}
async function submitCreateRoomIc() {
  if (!save.playerName) { showToast(t("Önce avcı adını ayarla")); return; }
  const name = (document.getElementById("room-name-input").value || "").trim() || t("Oda");
  showToast(t("⏳ Oda kuruluyor..."));
  setOnlineStatus(t("Firebase'e bağlanıyor..."));
  online.uid = await onlineKimlik(); // giriş bu arada tamamlanmış olabilir
  if (!online.uid) { showToast(baglantiYok()); return; }
  sunucuSaatiniDinle();
  online.lastError = null;
  const uid = online.uid;
  const tur = online.selectedKip === "tur";
  if (tur) odaUlkesiSec(online.selectedUlke || turKaydi().acik); // açık ülkelere sınırlanır
  let roomId = null, room = null, turReddi = false, izinReddi = false;
  for (let deneme = 0; deneme < 3 && !roomId; deneme++) { // aynı kodlu oda varsa (çok nadir) yeni kodla dene
    const id = makeRoomId();
    room = {
      name,
      hostUid: uid,
      hostName: save.playerName,
      level: tur ? online.selectedUlke : 1,
      status: "lobby",
      maxPlayers: online.selectedMax || 6,
      createdAt: sunucuZamani(),
      lastSeen: sunucuZamani(),
      players: { [uid]: makePlayerEntry(true) },
    };
    if (tur) room.tur = true; // normal odada alan yok: 3.13.x kuralları da kabul eder
    room.yj = odaSurumu(room); // çevrimiçi yolculuk haritası (yeni kurallar); yj'siz ya da eski haritalı oda KURULMAZ
    const yazildi = await rtdb.put(`rooms/${id}`, room);
    if (yazildi) roomId = id;
    else if (/permission/i.test(online.lastError || "")) {
      izinReddi = true;
      if (room.maxPlayers > 5) {
        // Konsoldaki kurallar 3.12.2'den eskiyse (en çok 5 kişi) 6 kişilik oda reddedilir: oda 5 kişilik kurulur
        room.maxPlayers = 5;
        if (await rtdb.put(`rooms/${id}`, room)) { roomId = id; izinReddi = false; }
      }
      // Reddin nedeni yj/sv'yi bilmeyen kurallar da olabilir, kod çakışması da: üç denemeden sonra karar verilir
    }
  }
  if (!roomId && izinReddi && !tur) { // kurallar yj/sv alanlarını bilmiyor: eski haritalı oda kurulmaz
    setOnlineStatus(t("⚠ Çevrimiçi yolculuk için güncelleme bekleniyor"));
    showToast(t("⚠ Çevrimiçi yolculuk için güncelleme bekleniyor"));
    return;
  }
  if (!roomId && izinReddi && tur) turReddi = true; // kurallar tur alanını bilmiyor
  if (turReddi) { // Dünya Turu odası kurulamaz; normal odaya dönülmez (oyuncu kipi kendisi değiştirir)
    setOnlineStatus(t("⚠ Dünya Turu odası şu an kurulamıyor"));
    showToast(t("⚠ Dünya Turu odası şu an kurulamıyor"));
    return;
  }
  if (!roomId) {
    const reason = online.lastError || t("bilinmeyen hata");
    setOnlineStatus(t("⚠ Oda kurulamadı: {neden}", { neden: reason }));
    showToast(`⚠ ${reason.slice(0, 60)}`);
    return;
  }
  setOnlineStatus("");
  online.roomId = roomId;
  online.isHost = true;
  enterLobby(room);
}

function makeRoomId() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // okunması kolay (I/L/O/0/1 yok)
  let id = "";
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

function makePlayerEntry(ready) {
  const kayit = {
    name: save.playerName || t("Avcı"),
    charKey: save.selectedChar || "kinkin",
    costumeIdx: (save.selectedCostume && save.selectedCostume[save.selectedChar]) || 0,
    ready: !!ready,
    joinedAt: sunucuZamani(),
    lastSeen: sunucuZamani(),
  };
  kayit.sv = OYUNCU_SV; // yolculuk protokolü sürümü: kural yj >= 2 odada sv >= 3, yj >= 3 odada sv >= 4 ister (BAY1)
  return kayit;
}

// --- Oda listesi: yalnız son dakikada lobisi açık odalar (oyundaki odaların lastSeen'i 0'dır) ---
let _listeYenile = null;
async function openRoomList() {
  showScreen("screen-room-list");
  odaListesiniDinle();
  clearInterval(_listeYenile);
  _listeYenile = setInterval(() => { // startAt sınırı ilerlesin diye ara ara yeniden sorulur
    if (document.getElementById("screen-room-list").classList.contains("active")) odaListesiniDinle();
    else listeyiKapat();
  }, 30000);
}

function odaListesiniDinle() {
  stopRoomListListener();
  const db = fbDb(); if (!db) return;
  sunucuSaatiniDinle();
  // Kurallarda rooms › .indexOn: lastSeen varsa süzme sunucuda yapılır; yoksa SDK listeyi indirip cihazda süzer
  online._roomListRef = db.ref("rooms").orderByChild("lastSeen").startAt(sunucuSimdi() - ROOM_LIST_TTL_MS).limitToLast(40);
  online._roomListListener = online._roomListRef.on("value", (snap) => {
    renderRoomList(snap.val());
  }, (err) => {
    console.error("rooms listener", err);
    setOnlineStatus(t("⚠ Bağlantı hatası: {hata}", { hata: err.message }));
  });
}

function stopRoomListListener() {
  if (online._roomListRef && online._roomListListener) {
    online._roomListRef.off("value", online._roomListListener);
  }
  online._roomListRef = null;
  online._roomListListener = null;
}

function listeyiKapat() {
  stopRoomListListener();
  clearInterval(_listeYenile);
  _listeYenile = null;
}

function refreshRoomList() {
  odaListesiniDinle();
}

function renderRoomList(all) {
  const list = document.getElementById("room-list");
  if (!list) return;
  const cutoff = sunucuSimdi() - ROOM_LIST_TTL_MS;
  const items = [];
  if (all) {
    Object.keys(all).forEach((id) => {
      const r = all[id];
      if (!r || !r.lastSeen || r.lastSeen < cutoff) return;
      if (r.status !== "lobby") return;
      const playerCount = r.players ? Object.keys(r.players).length : 0;
      if (!playerCount) return;
      items.push({ id, ...r, playerCount });
    });
  }
  items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  list.innerHTML = "";
  if (items.length === 0) {
    list.innerHTML = `<div class="room-list-empty">${t("Aktif oda yok. Sen kurar mısın?")}</div>`;
    return;
  }
  items.forEach((r) => {
    const card = document.createElement("div");
    card.className = "room-card";
    const full = r.playerCount >= r.maxPlayers;
    const eski = odaEskiMi(r); // eski sürüm odası: görünür ama katılınamaz
    const yeni = odaYeniMi(r); // SUR-UYUM: daha yeni sürüm odası: görünür ama katılınamaz
    if (eski || yeni) card.classList.add("eski");
    card.innerHTML = `
      <div class="room-info">
        <div class="room-name">${escapeHtml(r.name || t("Oda"))}</div>
        <div class="room-meta">👤 ${escapeHtml(r.hostName || "?")} · <b>${r.playerCount}/${r.maxPlayers}</b> ${t("oyuncu")}${turOdaUlkesi(r) ? ` · 🌍 <bdi>${escapeHtml(turOdaUlkesi(r).ad)}</bdi>` : ""}${eski ? ` · ⚠ ${t("eski sürüm")}` : ""}${yeni ? ` · ⚠ ${t("yeni sürüm")}` : ""}</div>
      </div>
      <button ${full ? "disabled" : ""}>${full ? t("DOLU") : (eski ? t("ESKİ SÜRÜM") : (yeni ? t("GÜNCELLE") : t("KATIL")))}</button>
    `;
    if (!full) {
      card.querySelector("button").onclick = eski ? eskiOdaBildir : (yeni ? guncelOdaBildir : () => joinRoom(r.id));
    }
    list.appendChild(card);
  });
}

// Lobideki 6 harfli kodla katılma (oyun başlamışsa da)
function kodlaKatil() {
  const inp = document.getElementById("room-code-input");
  const kod = ((inp && inp.value) || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (kod.length !== 6) { showToast(t("Oda kodu 6 haneli olmalı")); return; }
  joinRoom(kod);
}

async function joinRoom(roomId) {
  if (!save.playerName) { showToast(t("Önce avcı adını ayarla")); return; }
  setOnlineStatus("");
  const uid = online.uid = await onlineKimlik();
  if (!uid) { showToast(baglantiYok()); return; }
  sunucuSaatiniDinle();
  const room = await rtdb.get(`rooms/${roomId}`);
  if (!room || !room.hostUid) { showToast(t("Oda bulunamadı")); return; }
  if (odaEskiMi(room)) { eskiOdaBildir(); return; } // eski sürüm odası: hiçbir şey yazılmaz
  if (odaYeniMi(room)) { guncelOdaBildir(); return; } // SUR-UYUM: daha yeni sürüm odası: hiçbir şey yazılmaz
  const players = room.players || {};
  if (!players[uid] && Object.keys(players).length >= (room.maxPlayers || 5)) { showToast(t("Oda dolu")); return; }
  const ayr = room.status === "playing" && room.ayrilanlar && room.ayrilanlar[uid]; // AYR1: ayrılan geri dönüyor
  online.geriDonusAv = ayr && Number.isFinite(ayr.av) ? ayr.av : null;
  const giris = makePlayerEntry(room.status === "playing");
  if (players[uid] && players[uid].joinedAt) giris.joinedAt = players[uid].joinedAt;
  const katildi = await rtdb.put(`rooms/${roomId}/players/${uid}`, giris);
  if (!katildi) { showToast(t("Oda bulunamadı")); return; }
  if (room.status === "lobby") rtdb.patch(`rooms/${roomId}`, { lastSeen: sunucuZamani() });
  else showToast(t("🎮 Oyun sürüyor, hemen katılıyorsun!"));
  online.roomId = roomId;
  online.isHost = (room.hostUid === uid);
  online.ortadanKatildi = room.status === "playing";
  if (ayr) rtdb.remove(`rooms/${roomId}/ayrilanlar/${uid}`); // AYR1
  enterLobby(room);
}

function enterLobby(room) {
  listeyiKapat();
  if (typeof emojiSifirla === "function") emojiSifirla(); // EMJ1
  online.ayriliyor = false;
  online.cachedRoom = {
    name: room.name, maxPlayers: room.maxPlayers || 5, hostUid: room.hostUid, hostName: room.hostName,
    status: room.status || "lobby", players: room.players || {}, ayrilanlar: room.ayrilanlar || {}, tur: !!room.tur, level: room.level || 1,
    yj: Number(room.yj) || 0, gzh: room.gzh === true, // GZH1: Gizli Hayalet modu
  };
  online.alinanlar = new Set();
  online._aldBekleyen = new Map();
  online._aldYok = false;
  online._yjYok = false;
  online._sdYok = false;
  online._sdNadirYok = false; // AZR1c
  online._elYok = false; online._bsYok = false; // GZD1: önceki odadan kalmasın
  online.vuranlar = new Set();
  online.vurduklarim = new Map();
  showScreen("screen-lobby");
  renderLobby();
  startRoomListener();
  setupOnDisconnect();
  odaNabziniBaslat();
  durumumuYaz(); // arkadaşlara 🎮 Odada (arkadaslar.js)
}

function lobidemi() {
  const el = document.getElementById("screen-lobby");
  return !!(el && el.classList.contains("active"));
}

// --- Oda dinleyicileri ---
function startRoomListener() {
  stopRoomListener();
  const yol = `rooms/${online.roomId}`;
  odaDinle(`${yol}/hostUid`, (v) => hostDegisti(v));
  odaDinle(`${yol}/status`, (v) => durumDegisti(v));
  odaDinle(`${yol}/players`, (v) => oyuncularDegisti(v || {}));
  odaDinle(`${yol}/ayrilanlar`, (v) => { if (online.cachedRoom) online.cachedRoom.ayrilanlar = v || {}; }); // AYR1
  if (typeof gzhOdaDinle === "function") gzhOdaDinle(yol); // GZH1: Gizli Hayalet modu
  if (online.cachedRoom && online.cachedRoom.tur) { // Dünya Turu odası: kalınan ülke (kurucu tur sonunda yazar)
    odaDinle(`${yol}/level`, (v) => {
      if (typeof v !== "number" || !online.cachedRoom) return;
      online.cachedRoom.level = v;
      if (lobidemi()) renderLobby();
    });
  }
}

function odaDinle(yol, fn) {
  const db = fbDb(); if (!db) return;
  const ref = db.ref(yol);
  const dinleyici = ref.on("value", (s) => {
    try { fn(s.val()); } catch (e) { console.error("oda", yol, e); }
  }, (err) => {
    console.error("room listener", yol, err);
    setOnlineStatus(t("⚠ Bağlantı: {hata}", { hata: err.message }));
  });
  online._odaDinleyicileri.push({ ref, fn: dinleyici });
}

function stopRoomListener() {
  for (const d of online._odaDinleyicileri) d.ref.off("value", d.fn);
  online._odaDinleyicileri = [];
  hostBildirimBirak(); // TTR1
  durumDinlemeyiBirak();
}

function hostDegisti(hostUid, onayli) {
  if (!online.roomId || online.ayriliyor) return;
  if (!hostUid) { odaKapandi(); return; } // hostUid zorunlu alan: yoksa oda silinmiştir
  const r = online.cachedRoom;
  const onceki = r.hostUid;
  // TTR2 (30 Ara 2026): oyunda rolü kendim istediysem yerel iş (hostOl) sunucunun onayını bekler. Ağ takılınca reddedilen istek
  // konuğu 2 sn kurucu sayıyor, bu arada herkese Hayalet Topu açtırabiliyordu.
  _rolBekler = null;
  if (!onayli && hostUid === online.uid && onceki && onceki !== hostUid && _hostYazim > 0 && game.running && online.mode === "client") { _rolBekler = online.roomId; return; }
  r.hostUid = hostUid;
  const benim = hostUid === online.uid;
  online.isHost = benim;
  // MGR8: kurucu mağaraya girince rol haritadaki bir oyuncuya emanet edilir, çıkınca geri döner; ikisi de sessiz
  const oyuncular = r.players || {}, icerde = typeof magaraBireyselIc === "function" && magaraBireyselIc();
  const emanet = !!onceki && onceki !== hostUid && !!oyuncular[onceki] && (oyuncuMagarada(oyuncular[onceki]) || (onceki === online.uid && icerde));
  const donus = !!online._emanet && online._emanet === hostUid;
  if (donus) online._emanet = null;
  else if (emanet && !online._emanet) online._emanet = onceki;
  if (game.running && online.mode) {
    if (icerde) { if (benim !== (online.mode === "host")) magaraRolDegisti(benim); } // dünya mağarada: rolün işi çıkışta yapılır
    else if (benim && online.mode !== "host") hostOl();
    else if (!benim && online.mode === "host") istemciOl();
  }
  if (emanet || donus) hostBildirimBirak();
  else if (onceki && onceki !== hostUid) hostBildirimKur(onceki);
  if (lobidemi()) renderLobby();
}

// TTR1 (30 Ara 2026): kopup dönen konuk rolü yerelde iyimser yazar, sunucu geri çevirir; "Artık sen Host'sun!" boşuna görünüyordu.
// Bildirim, kendi kurucu yazımımın yanıtı gelip rol kısa süre oturunca çıkar; rol ilk sahibine döndüyse hiç çıkmaz.
const HOST_BILDIRIM_MS = 800;
let _hostBildirim = null, _hostYazim = 0, _rolBekler = null;
function hostBildirimBirak() { if (_hostBildirim) clearTimeout(_hostBildirim.zaman); _hostBildirim = null; }
function hostBildirimKur(onceki) {
  const ilk = _hostBildirim ? _hostBildirim.ilk : onceki;
  hostBildirimBirak();
  const b = _hostBildirim = { ilk, oda: online.roomId, oturdu: false, zaman: 0 };
  b.zaman = setTimeout(() => { b.oturdu = true; hostBildirimDenetle(); }, HOST_BILDIRIM_MS);
}
function hostBildirimDenetle() {
  const b = _hostBildirim;
  if (!b || !b.oturdu || _hostYazim > 0) return;
  _hostBildirim = null;
  const r = online.cachedRoom, son = r && r.hostUid;
  if (!son || online.ayriliyor || online.roomId !== b.oda || son === b.ilk) return;
  const p = r.players && r.players[son];
  showToast(son === online.uid ? t("👑 Artık sen Host'sun!") : t("👑 Yeni host: {ad}", { ad: (p && p.name) || "?" }));
}
async function hostYaz(uid, ad) {
  const oda = online.roomId;
  let ok = null;
  _hostYazim++;
  try { ok = await rtdb.patch(`rooms/${oda}`, { hostUid: uid, hostName: ad }); return ok; }
  finally {
    _hostYazim--;
    if (ok && uid === online.uid && _rolBekler === oda && online.roomId === oda) hostDegisti(uid, true); // TTR2: onay geldi
    hostBildirimDenetle();
  }
}

function durumDegisti(status) {
  if (!online.roomId || online.ayriliyor || !status) return;
  online.cachedRoom.status = status;
  if (status === "playing" && !game.running && !online.baslatiliyor) startMpGameClient();
  else if (status === "lobby" && game.running && online.mode) turSonu();
  if (lobidemi()) renderLobby();
}

function oyuncularDegisti(players) {
  if (!online.roomId || online.ayriliyor) return;
  const r = online.cachedRoom;
  const onceki = r.players || {};
  r.players = players;
  // NBZ1 (kayıtlardan, 7 Aralık 2026): kurucu kendi kaydının lastSeen'ini her yazımda (100 ms) değiştirir; değiştikçe kurucu canlıdır.
  // Oyun durumu değişmeyince (hayalet/mermi yok, bölüm geçişi, kutlama) Firebase durum olayı göndermez; yalnız duruma bakan
  // "Host bekleniyor" şeridi kurucu canlıyken 2-8 sn açılıyordu.
  const kurucu = r.hostUid && players[r.hostUid], kls = kurucu && kurucu.lastSeen;
  if (kls && r.hostUid !== online.uid && kls !== online._kurucuSonLs) { online._kurucuSonLs = kls; online.kurucuNabiz = performance.now(); }
  if (Object.keys(onceki).length) {
    for (const uid of Object.keys(players)) {
      if (!onceki[uid] && uid !== online.uid) showToast(t("👋 {ad} geldi", { ad: players[uid].name || "?" }));
    }
    for (const uid of Object.keys(onceki)) {
      if (!players[uid] && uid !== online.uid) showToast(t("👋 {ad} ayrıldı", { ad: onceki[uid].name || "?" }));
    }
  }
  // Kaydım silinmişse (bağlantı kopunca onDisconnect siler) yeniden yaz
  if (!players[online.uid]) kaydimiTazele(true);
  // Host odada değilse en eski oyuncu host olur
  if (r.hostUid && !players[r.hostUid] && Object.keys(players).length) maybeBecomeNewHost(players);
  uzakOyunculariGuncelle(players);
  if (lobidemi()) { if (typeof lboHafifMi === "function" && lboHafifMi(onceki, players)) lobiHafifGuncelle(players); else renderLobby(); } // LBO1: yalnız mesaj/oyun değiştiyse lobi baştan kurulmaz
  // Açıksa davet penceresi ("Bu odada", oda dolu) yalnız biri gelip gidince: oyunda her oyuncu saniyede 10 kez yazar,
  // her yazımda bütün listeyi yeniden kurmak kurucunun karesini düşürüyordu
  const uyeler = Object.keys(players);
  if (uyeler.length !== Object.keys(onceki).length || uyeler.some((uid) => !onceki[uid])) renderInviteModal();
}

let _tazeleZamani = 0;
function kaydimiTazele(zorla) {
  if (!online.roomId || online.ayriliyor || !online.uid) return;
  const r = online.cachedRoom;
  const benim = r && r.players && r.players[online.uid];
  if (benim && !zorla) return;
  const simdi = performance.now();
  if (simdi - _tazeleZamani < 2000) return;
  _tazeleZamani = simdi;
  if (r && odaEskiMi(r)) { eskiOdaBildir(); return; } // yeniden bağlanırken de eski sürüm odasına yazılmaz
  if (r && odaYeniMi(r)) { guncelOdaBildir(); return; } // SUR-UYUM: daha yeni sürüm odasına da yazılmaz
  const kayit = makePlayerEntry(benim ? !!benim.ready : (!!r && r.status === "playing"));
  if (benim && benim.joinedAt) kayit.joinedAt = benim.joinedAt;
  if (game.running && online.mode && game.player) Object.assign(kayit, oyuncuAnlik());
  _sonOyuncuKaydi = {}; // sonraki yazımda bütün alanlar yeniden gider
  _sonAv = -1;
  _sonGc = -1; _gcBeklet = 0;
  _sonGn = null; _gnBeklet = 0;
  _sonTt = null; _ttBeklet = 0; // TOT4: kayıt yeniden yazılınca totemler de yeniden gider
  _sonNr = -1; _nrBeklet = 0; // NARA-AG
  _sonTv = -1; _tvBeklet = 0; // TAV-AG
  if (typeof fxSifirla === "function") fxSifirla(); // FXA1
  rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, kayit);
  if (game.running && online.mode) ayrilmaKaydiHazirla(true); // AYR1: kopup geri gelen yeniden odada (ayrılan sayılmaz); kayıt yeni avla yazılır
}

function setupOnDisconnect() {
  const db = fbDb(); if (!db || !online.roomId || !online.uid) return;
  // Kopunca yalnız kendi kaydım silinir; host da öyle — kalanlardan biri host olur
  db.ref(`rooms/${online.roomId}`).onDisconnect().cancel().catch(() => {});
  db.ref(`rooms/${online.roomId}/players/${online.uid}`).onDisconnect().cancel().catch(() => {});
  db.ref(`rooms/${online.roomId}/players/${online.uid}`).onDisconnect().remove()
    .catch((e) => console.error("onDisconnect", e));
}

// Host arka plana geçince oda donmasın: hostluğu en eski diğer oyuncuya bırak (ayrılma ile aynı biçimde)
function hostuDevret() {
  const r = online.cachedRoom;
  if (!r || !online.roomId || online.mode !== "host") return;
  if (!game.running) return; // GZD2: lobide devir yok (kurucu davet için uygulama değiştirince tacı kaybetmesin); oyun içinde oda donmasın diye devredilir
  const players = r.players || {};
  // KRC2: arka plandaki (yazmayan) oyuncuya verilmez, verilseydi oda onda takılı kalırdı. Kimse yoksa rol bende kalır; ilk dönen kurucuYokDenetle ile alır
  const adaylar = Object.keys(players).filter((u) => u !== online.uid && oyuncuTaze(players[u]));
  if (!adaylar.length) return;
  adaylar.sort((a, b) => {
    const ma = oyuncuMagarada(players[a]), mb = oyuncuMagarada(players[b]);
    if (ma !== mb) return ma ? 1 : -1; // MGR8: önce haritada olan
    const ja = players[a].joinedAt || 0, jb = players[b].joinedAt || 0;
    if (ja !== jb) return ja - jb;
    return a < b ? -1 : 1;
  });
  hostuVer(adaylar[0]);
}
function hostuVer(uid) {
  const p = online.cachedRoom && online.cachedRoom.players && online.cachedRoom.players[uid];
  return hostYaz(uid, (p && p.name) || t("Avcı"));
}
// MGR8: oyuncu kaydındaki invisible 2 = tek başına mağarada (eski sürümler bunu "görünmez" okur, hedef almaz)
function oyuncuMagarada(p) { return !!p && Number(p.invisible) === 2; }

// KRC2: oyuncunun kaydı son 7 sn içinde yazıldı mı (duran oyuncu 5 sn'de bir yazar, arka plandaki hiç yazmaz)
function oyuncuTaze(p, ms) { return !!p && sunucuSimdi() - (Number(p.lastSeen) || 0) < (ms || 7000); }
// KRC2 (28 Ara 2026, kullanıcı: "Host ayrıldı bekliyor"): telefonu uyuyan ya da ağı kopan kurucunun kaydı odada kalabilir; rol yalnız kayıt
// silinince geçtiği için oda "Host bekleniyor"da kalıyordu. Kurucu 8 sn hiç yazmazsa haritadaki en eski oyuncu rolü alır (o da yoksa sıradaki,
// 2,5 sn arayla). Aynı 8 sn koşulu Firebase kuralında da var: canlı kurucunun rolü alınamaz.
// Yavaş telefonda yanlış devir olmasın: sessizlik yalnız benim oyunum akarken sayılır, bölüm yeni açıldıysa (herkes harita kurarken) 20 sn beklenir.
const KURUCU_YOK_MS = 8000, KURUCU_YOK_BOLUM_MS = 20000;
let _kurucuYokDeneme = 0;
const _kurucuSes = { son: 0, damga: 0, sure: 0, bolum: 0, bolumAn: 0 };
function kurucuYokDenetle(simdi) {
  const r = online.cachedRoom, players = r && r.players, K = _kurucuSes;
  const damga = Math.max(online.sonDurum || 0, online.kurucuNabiz || 0), dt = Math.min(300, Math.max(0, simdi - K.son));
  K.son = simdi;
  if (K.bolum !== game.level || game._yukle || game._bykTut) { K.bolum = game.level; K.bolumAn = simdi; }
  if (K.damga !== damga) { K.damga = damga; K.sure = 0; } else K.sure += dt;
  if (online.mode !== "client" || online.isHost || !players || !players[online.uid] || !players[r.hostUid] || simdi < _kurucuYokDeneme || _hostYazim) return; // TTR2: yanıtı beklenen istek varken yenisi yollanmaz
  const sessiz = Math.min(K.sure, sunucuSimdi() - (Number(players[r.hostUid].lastSeen) || 0));
  const esik = simdi - K.bolumAn < KURUCU_YOK_BOLUM_MS ? KURUCU_YOK_BOLUM_MS : KURUCU_YOK_MS + 300;
  if (sessiz < esik) return;
  const sira = Object.keys(players).filter((u) => u === online.uid || (u !== r.hostUid && oyuncuTaze(players[u]))).sort((a, b) =>
    (oyuncuMagarada(players[a]) - oyuncuMagarada(players[b])) || ((players[a].joinedAt || 0) - (players[b].joinedAt || 0)) || (a < b ? -1 : 1)).indexOf(online.uid);
  if (sessiz < esik + sira * 2500) return;
  _kurucuYokDeneme = simdi + 3000;
  hostuVer(online.uid);
}

// Mevcut host odada değilse deterministik olarak yeni host seç (herkes aynı kararı verir)
function maybeBecomeNewHost(players) {
  const r = online.cachedRoom;
  if (!players || !r || (r.hostUid && players[r.hostUid])) return;
  const uids = Object.keys(players).sort((a, b) => {
    const ma = oyuncuMagarada(players[a]), mb = oyuncuMagarada(players[b]);
    if (ma !== mb) return ma ? 1 : -1; // MGR8: önce haritada olan
    const ja = players[a].joinedAt || 0, jb = players[b].joinedAt || 0;
    if (ja !== jb) return ja - jb;
    return a < b ? -1 : 1;
  });
  if (uids[0] === online.uid && r.hostUid !== online.uid && !_hostYazim) { // TTR2: istek yoldayken yinelenmez
    hostYaz(online.uid, save.playerName || t("Avcı"));
  }
}

// Host lobideyken oda listede görünsün diye lastSeen'i yeniler
function odaNabziniBaslat() {
  odaNabziniDurdur();
  online._nabiz = setInterval(() => {
    const r = online.cachedRoom;
    if (online.roomId && online.isHost && r && r.status === "lobby") {
      rtdb.patch(`rooms/${online.roomId}`, { lastSeen: sunucuZamani() });
    }
  }, 15000);
}
function odaNabziniDurdur() {
  clearInterval(online._nabiz);
  online._nabiz = null;
}

// --- Lobi ---
const _simgeOnbellek = {};
function karakterSimgesi(charKey, costumeIdx) {
  const anahtar = `${charKey}:${costumeIdx || 0}`;
  if (_simgeOnbellek[anahtar]) return _simgeOnbellek[anahtar];
  const cv = document.createElement("canvas");
  cv.width = 80; cv.height = 90;
  _zirhsizCiz = true; // AZR2: lobi simgesi zırhsız (öbür oyuncular da kullanır)
  try { drawCharacter(cv.getContext("2d"), charKey, costumeIdx || 0, 40, 60, 80, 0, 0, 0, 0, "", null, null, null, pozluSimge(charKey, costumeIdx)); } finally { _zirhsizCiz = false; } // PZM1: pozlu
  const url = cv.toDataURL();
  if (pozluSimge(charKey, costumeIdx)) _simgeOnbellek[anahtar] = url; // PZM1: 3D hazır olmadan çizilen eski 2D görünüm önbelleğe girmesin
  return url;
}

function renderLobby() {
  const room = online.cachedRoom;
  if (!room) return;
  document.getElementById("lobby-title").textContent = "🎮 " + (room.name || t("Lobi"));
  const players = room.players || {};
  const uids = Object.keys(players);
  const max = room.maxPlayers || 5;
  const host = players[room.hostUid];
  document.getElementById("lobby-subtitle").textContent =
    `${t("{a}/{b} oyuncu", { a: uids.length, b: max })} · ${online.isHost ? t("Sen Host'sun") : t("Host: {ad}", { ad: (host && host.name) || room.hostName || "?" })}`;
  const kodEl = document.getElementById("lobby-kod");
  if (kodEl) kodEl.textContent = online.roomId || "";
  if (typeof karekodGuncelle === "function") karekodGuncelle(online.roomId || ""); // QR1
  if (typeof emojiUzakGeldi === "function") for (const [u, p] of Object.entries(players)) if (p) emojiUzakGeldi(u, p.name, p.em); // EMJ1
  if (typeof emojiSeritKur === "function") emojiSeritKur(document.getElementById("lobi-mesajlar")); // LBO1
  if (typeof lboGuncelle === "function") lboGuncelle(players); // LBO1
  const turEl = document.getElementById("lobby-tur"), turSatiri = odaTurSatiri(room);
  if (turEl) { turEl.textContent = turSatiri; turEl.style.display = turSatiri ? "" : "none"; }
  if (typeof lobiHaritaCiz === "function") lobiHaritaCiz(turOdaUlkesi(room)); // DHS1
  if (typeof gzhLobiYaz === "function") gzhLobiYaz(); // GZH1

  const list = document.getElementById("lobby-players");
  list.innerHTML = "";
  // Host önce, sonra katılma sırasına göre
  uids.sort((a, b) => {
    if (a === room.hostUid) return -1;
    if (b === room.hostUid) return 1;
    return (players[a].joinedAt || 0) - (players[b].joinedAt || 0);
  });
  uids.forEach((uid) => {
    const p = players[uid];
    if (!p) return;
    const row = document.createElement("div");
    row.className = "lobby-player";
    row.dataset.uid = uid;
    if (uid === room.hostUid) row.classList.add("is-host");
    if (uid === online.uid) row.classList.add("is-me");
    const charName = (CHARACTERS[p.charKey] || { name: "?" }).name;
    row.innerHTML = `
      <span class="lp-img" style="background-image:url(${karakterSimgesi(p.charKey, p.costumeIdx)})"></span>
      <span class="lp-name">${uid === room.hostUid ? "👑 " : ""}${escapeHtml(p.name || "?")}${uid === online.uid ? ` (${t("Sen")})` : ""}</span>
      <span class="lp-tag">${escapeHtml(charName)}</span>
      ${uid === online.uid ? "" : lobiArkadasDugmesi(uid, p.name)}
      <span class="lp-ready">${p.ready ? "✓" : "⏳"}</span>
    `;
    list.appendChild(row);
  });

  // Hazır düğmesi
  const me = players[online.uid];
  const readyBtn = document.getElementById("lobby-ready-btn");
  if (me) {
    readyBtn.classList.toggle("is-ready", !!me.ready);
    readyBtn.textContent = me.ready ? t("✓ HAZIRIM") : t("HAZIR OL");
  }
  // BAŞLAT yalnız host'ta ve herkes hazırsa
  const allReady = uids.length >= 2 && uids.every((u) => players[u] && players[u].ready);
  document.getElementById("lobby-start-btn").style.display = (online.isHost && allReady) ? "" : "none";
  document.getElementById("lobby-davet-btn").disabled = uids.length >= max; // oda doluyken davet yok
  const ipucu = document.getElementById("lobby-ipucu");
  if (ipucu) {
    ipucu.textContent = uids.length < 2
      ? (sosyalKullanilamaz() ? t("Arkadaşına oda kodunu söyle: Online Oyna › Oda Listesi › Kodla Katıl.") : t("Arkadaşını 📨 Davet et ile çağır ya da oda kodunu söyle."))
      : online.isHost ? (allReady ? "" : t("Herkes hazır olunca ▶ BAŞLAT çıkar."))
      : t("Host başlatınca oyun açılır.");
  }
}

function odaKodunuKopyala() {
  const kod = online.roomId;
  if (!kod) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(kod).then(() => showToast(t("📋 Kopyalandı: {kod}", { kod })), () => fallbackCopy(kod));
  } else {
    fallbackCopy(kod);
  }
}

async function toggleReady() {
  if (!online.roomId) return;
  const room = online.cachedRoom;
  const me = room && room.players && room.players[online.uid];
  await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { ready: !(me && me.ready), lastSeen: sunucuZamani() });
}

async function leaveRoom() {
  await odadanCik();
  showScreen("screen-online");
  setOnlineStatus(t("Odadan ayrıldın"));
}

// Odadan çık: host tek başınaysa oda silinir; başka oyuncu varsa yalnız kaydı silinir, en eski oyuncu host olur
async function odadanCik() {
  const roomId = online.roomId;
  if (!roomId) return;
  const oyunda = !!(game.running && online.mode); // AYR1
  online.ayriliyor = true;
  if (game.running && online.mode) flushOnlineRewards();
  stopMpSync();
  if (typeof gzhKapat === "function") gzhKapat(); // GZD1
  stopRoomListener();
  odaNabziniDurdur();
  const uid = online.uid;
  const players = (online.cachedRoom && online.cachedRoom.players) || {};
  const hostum = online.isHost && !(online._emanet && players[online._emanet]); // MGR8: rol emanetse (asıl kurucu mağarada) oda kapanmaz
  online.roomId = null;
  online.isHost = false;
  online.mode = null;
  online.remotePlayers = {};
  online.cachedRoom = null;
  const db = fbDb();
  if (db) db.ref(`rooms/${roomId}/players/${uid}`).onDisconnect().cancel().catch(() => {});
  if (db) db.ref(`rooms/${roomId}/ayrilanlar/${uid}`).onDisconnect().cancel().catch(() => {}); // AYR1
  // KPN1 (20 Ara 2026, kullanıcı: "Oda kurduğu yerden ayrılınca oda hala yerinde kalıyor. Oda kapansın kurucu ayrıldığında"):
  // kurucu kendisi ayrılınca oda öbür oyuncular varken de silinir; onlar "Oda kapandı" görür, kazançları kaydedilir (odaKapandi).
  // Bağlantı kopması (onDisconnect) ve arka plana geçiş eskisi gibi kurucuyu devreder: kısa kopmada oyun bitmesin.
  // GZD2: bağlantı yokken yazımlar yanıt vermez; eskiden "Odadan Ayrıl" sonsuza dek bekliyordu. En çok 2,5 sn beklenir, yazım SDK kuyruğunda kalır.
  const enCok = (soz) => Promise.race([Promise.resolve(soz).catch(() => {}), new Promise((coz) => setTimeout(coz, 2500))]);
  if (oyunda && !hostum) { await enCok(rtdb.put(`rooms/${roomId}/ayrilanlar/${uid}`, ayrilmaKaydi())); sonOdaYaz(roomId); } // AYR1: oyundan çıkan sıralamada kalır, geri dönebilir
  else sonOdaSil();
  if (hostum) await enCok(rtdb.remove(`rooms/${roomId}`));
  else await enCok(rtdb.remove(`rooms/${roomId}/players/${uid}`));
  online.ayriliyor = false;
  durumumuYaz(); // arkadaşlara yeniden 🟢
}

// Oda silindi (eski sürümlü host çıktı ya da oda kapandı): kazançlar kaydedilir
function odaKapandi() {
  if (game.running && online.mode) flushOnlineRewards();
  _yukleSayaci++; game._yukle = false; game._istemciBolumYukle = false; // GZD1: süren parçalı bölüm kurulumu menüde devam etmesin
  if (typeof audio !== "undefined" && audio.ortamDurdur) audio.ortamDurdur(); // GZD1: şelale/lav sesi menüde sürmesin
  if (typeof gzhKapat === "function") gzhKapat(); // GZD1
  stopMpSync();
  stopRoomListener();
  odaNabziniDurdur();
  online.roomId = null;
  online.isHost = false;
  online.mode = null;
  online.remotePlayers = {};
  online.cachedRoom = null;
  hostBeklemeGostergesi(0);
  if (game.running) {
    game.running = false;
    const wb = document.getElementById("weapon-bar");
    if (wb) wb.innerHTML = "";
  }
  game.menude = false;
  document.getElementById("screen-pause").classList.remove("active");
  document.getElementById("screen-gameover").classList.remove("active");
  if (typeof turPerdeleriniKapat === "function") turPerdeleriniKapat();
  if (typeof turMuzigiSondur === "function") turMuzigiSondur();
  showToast(t("Oda kapandı"));
  showScreen("screen-online");
  durumumuYaz();
}

// --- Oyun başlatma ---
async function startMpGame() {
  if (!online.isHost || online.baslatiliyor || !online.roomId) return;
  online.baslatiliyor = true; // durum dinleyicisi oyunu ikinci kez açmasın
  try {
    await rtdb.put(`rooms/${online.roomId}/state`, null);
    await rtdb.put(`rooms/${online.roomId}/events`, null);
    await rtdb.put(`rooms/${online.roomId}/ayrilanlar`, null); // AYR1: yeni turda eski ayrılanlar silinir
    // lastSeen 0: oyundaki oda listeye girmez (liste lastSeen'e göre sorulur)
    if (!await rtdb.patch(`rooms/${online.roomId}`, { status: "playing", lastSeen: 0 })) {
      showToast(t("⚠ Bağlantı: {hata}", { hata: online.lastError || t("bilinmeyen hata") }));
      return;
    }
    startMpGameClient();
  } finally {
    online.baslatiliyor = false;
  }
}

function startMpGameClient() {
  if (!online.roomId || (game.running && online.mode)) return; // zaten oyunda
  online.mode = online.isHost ? "host" : "client";
  online.remotePlayers = {};
  online.pendingEvents = [];
  online.alinanlar = new Set();
  online._aldBekleyen = new Map();
  online.vuranlar = new Set();
  online.vurduklarim = new Map();
  online.sonDurum = performance.now();
  game._alindi = [];
  document.getElementById("screen-gameover").classList.remove("active");
  showToast(online.isHost ? t("👑 Host olarak başlattın") : t("🌐 Bağlanıldı"));
  const turUlke = turOdaUlkesi(online.cachedRoom); // Dünya Turu odası: kalınan ülkeden
  online.turSonUlke = null;
  // Oyun sürerken katılan: ülkesini, müziğini (teaser'sız) ve tanıtımını kurucunun ilk durumu belirler (turDurumGeldi)
  startGame(turUlke ? { tur: true, ulke: turUlke.sira, ortadan: online.ortadanKatildi } : undefined);
  online.ortadanKatildi = false;
  if (Number.isFinite(online.geriDonusAv)) { game.totalCaught = Math.max(game.totalCaught || 0, online.geriDonusAv); showToast(t("↩ Oyuna geri döndün: {n} 👻", { n: game.totalCaught })); } // AYR1
  online.geriDonusAv = null;
  uzakOyunculariGuncelle((online.cachedRoom && online.cachedRoom.players) || {});
  startMpSync();
  ayrilmaKaydiHazirla(true); // AYR1
}

const SON_ODA_ANAHTARI = "hayaletAvcilariSonOda";
const GERI_DONUS_MS = 10 * 60 * 1000;
function sonOdaYaz(oda) { try { localStorage.setItem(SON_ODA_ANAHTARI, JSON.stringify({ oda, t: Date.now() })); } catch (_) {} }
function sonOdaSil() { try { localStorage.removeItem(SON_ODA_ANAHTARI); } catch (_) {} }
function sonOdaOku() { try { const o = JSON.parse(localStorage.getItem(SON_ODA_ANAHTARI) || "null"); return o && typeof o.oda === "string" && o.oda.length === 6 && typeof o.t === "number" && Date.now() - o.t <= GERI_DONUS_MS ? o : null; } catch (_) { return null; } }
async function geriDonusDenetle(soru) {
  const s = sonOdaOku();
  const btn = document.getElementById("geri-don-btn");
  if (btn) btn.style.display = "none";
  if (!s || online.roomId) return;
  const uid = online.uid || await onlineKimlik();
  if (!uid) return;
  online.uid = uid;
  online.lastError = null;
  const oda = await rtdb.get(`rooms/${s.oda}`);
  if (!oda && online.lastError) return; // GZD1: ağ hatası "oda yok" sayılmaz, geri dönüş kaydı korunur
  if (!oda || oda.status !== "playing") { sonOdaSil(); return; }
  if (btn) { btn.style.display = ""; btn.dataset.oda = s.oda; }
  if (soru && !game.running && document.getElementById("screen-menu").classList.contains("active")) {
    if (await oyunOnay(t("Yarım kalan çevrimiçi oyunun sürüyor. Geri dönmek ister misin?"), { evet: t("↩ Geri dön"), hayir: t("Şimdi değil") })) geriDonusKatil(); else sonOdaSil();
  }
}
function geriDonusKatil() {
  const s = sonOdaOku();
  const btn = document.getElementById("geri-don-btn");
  if (btn) btn.style.display = "none";
  if (!s) { showToast(t("Bu oyun bitmiş")); return; }
  sunucuSaatiniDinle();
  joinRoom(s.oda);
}
window.addEventListener("load", () => setTimeout(() => { if (sonOdaOku()) geriDonusDenetle(true); }, 3000)); // AYR1: uygulama kapanıp açılınca
// AYR1: oyun sürerken bağlantı koparsa (ağ düşer, uygulama kapanır) sıralamada kalmak için ayrılan kaydı; av değiştikçe tazelenir
let _ayrHazirAv = -1, _ayrHazirZaman = 0;
function ayrilmaKaydi() { return { name: String(save.playerName || t("Avcı")).slice(0, 50), av: Math.max(0, Math.min(100000, Math.floor(game.totalCaught || 0))), t: sunucuZamani() }; }
function ayrilmaKaydiHazirla(zorla) {
  if (!fbDb() || !online.roomId || !online.uid || !(game.running && online.mode)) return;
  const ilk = _ayrHazirAv === -1;
  if (!zorla && !ilk && (game.totalCaught === _ayrHazirAv || performance.now() - _ayrHazirZaman < 2000)) return;
  _ayrHazirAv = game.totalCaught; _ayrHazirZaman = performance.now();
  const db = fbDb(), yol = `rooms/${online.roomId}/ayrilanlar/${online.uid}`, kayit = ayrilmaKaydi();
  // Kural: ayrılan kaydını yalnız odada oyuncusu olan ya da kaydı zaten bulunan yazar (yabancı sahte satır ekleyemez). Bağlantı
  // kopunca oyuncu kaydı onDisconnect'le önce silinebilir: kayıt oyun başında (odadayken) bir kez gerçekten yazılır, kopunca
  // onDisconnect onu günceller. Odada olan oyuncu sıralamada ayrılan sayılmaz (turSiralamasi), kaydın erken var olması zararsız.
  if (zorla || ilk) Promise.resolve(rtdb.put(yol, kayit)).catch(() => {});
  db.ref(yol).onDisconnect().set(kayit).catch(() => {});
  sonOdaYaz(online.roomId);
}
function ayrilmaKaydiniIptal() {
  const db = fbDb();
  if (db && online.roomId && online.uid) db.ref(`rooms/${online.roomId}/ayrilanlar/${online.uid}`).onDisconnect().cancel().catch(() => {});
  _ayrHazirAv = -1;
}
function startMpSync() {
  stopMpSync();
  _sonOyuncuKaydi = {};
  _sonEk = {}; _ekBeklet = 0;
  _sonTamKayit = 0;
  _sonAv = -1;
  _ayrHazirAv = -1; // AYR1
  _sonGc = -1; _gcBeklet = 0;
  _sonGn = null; _gnBeklet = 0;
  _sonTt = null; _ttBeklet = 0; // TOT4: kayıt yeniden yazılınca totemler de yeniden gider
  _sonNr = -1; _nrBeklet = 0; // NARA-AG
  _sonTv = -1; _tvBeklet = 0; if (typeof fxSifirla === "function") fxSifirla(); // TAV-AG, FXA1
  _sonPickupImza = "";
  online._emanet = null; online._sayimKim = 0; // MGR8
  online.pushTimer = setInterval(mpPush, MP_PUSH_MS);
  if (online.mode === "host") startEventsListener();
  else durumDinle();
  if (window.AgSunucu && AgSunucu.basla) AgSunucu.basla(online.roomId, online.uid); // SRV6
}
function stopMpSync() {
  if (window.AgSunucu && AgSunucu.dur) AgSunucu.dur(); // SRV6
  if (online.pushTimer) { clearInterval(online.pushTimer); online.pushTimer = null; }
  stopEventsListener();
  durumDinlemeyiBirak();
}

// Host: istemcilerden gelen olaylar (vuruş, para alma, cephane)
function startEventsListener() {
  stopEventsListener();
  const db = fbDb(); if (!db || !online.roomId) return;
  online._eventsRef = db.ref(`rooms/${online.roomId}/events`);
  online._eventsListener = online._eventsRef.on("child_added", (snap) => {
    const ev = snap.val();
    if (ev) applyHostEvent(ev);
    snap.ref.remove();
  });
}
function stopEventsListener() {
  if (online._eventsRef && online._eventsListener) {
    online._eventsRef.off("child_added", online._eventsListener);
  }
  online._eventsRef = null;
  online._eventsListener = null;
}

// İstemci: host'un yazdığı oyun durumu
function durumDinle() {
  durumDinlemeyiBirak();
  const db = fbDb(); if (!db || !online.roomId) return;
  const ref = db.ref(`rooms/${online.roomId}/state`);
  const fn = ref.on("value", (s) => {
    try { durumGeldi(s.val()); } catch (e) { console.error("state", e); }
  });
  online._durumDinleyici = { ref, fn };
  online.durumAkis = null;
  online.sonDurum = performance.now();
}
function durumDinlemeyiBirak() {
  const d = online._durumDinleyici;
  if (d) d.ref.off("value", d.fn);
  online._durumDinleyici = null;
}

// --- Senkron yazımı ---
async function mpPush() {
  if (!online.roomId || !game.player || !game.running || !online.mode) return;
  if (document.hidden) return; // arka plandayken yazılmaz; diğerleri "Host bekleniyor" görür
  kurucuYokDenetle(performance.now()); // KRC2
  if (typeof htpTik === "function" && htpTik()) return; // HTP2: maç sürerken oyun donuk, saniyede bir yazılır
  // Yazım bir öncekinin onayını beklemez: bekleseydi gidiş-dönüşü 100 ms'yi aşan ağda (mobil veri) saniyede 10 yerine
  // 3-5 görüntü giderdi ve karşıdaki herkes kesik kesik hareket ederdi. Bağlantı takılırsa en çok MP_YOLDA_TAVAN yazım birikir.
  if (_mpYolda < MP_YOLDA_TAVAN) {
    _mpYolda++;
    kaydimiGonder().then((yazdi) => { if (yazdi) _agKesik.sure = 0; }).catch(() => {}).finally(() => { _mpYolda = Math.max(0, _mpYolda - 1); }); // yazdi: duran avcının boş turu yanıt sayılmaz
  }
  if (online.mode === "host") {
    if (_durumYolda < MP_YOLDA_TAVAN) {
      _durumYolda++;
      durumuGonder().catch((e) => console.error("state", e)).finally(() => { _durumYolda = Math.max(0, _durumYolda - 1); });
    }
  } else if (online.pendingEvents.length) {
    olaylariGonder();
  }
}

function oyuncuAnlik() {
  const p = game.player;
  const simdi = performance.now();
  const say = (v) => (Number.isFinite(v) ? v : 0);
  const dis = typeof magaraDisNokta === "function" ? magaraDisNokta() : null; // MGR8: mağaradayken ötekiler beni ağızda, görünmez bilir
  // MGR9: mağaranın içindeki yerim px/py'de (mağarada pet gönderilmez, alanlar boştur), yönüm ve adımım her zamanki alanlarda: aynı mağaradaki
  // arkadaş beni görür. Yeni alan yok, kural değişmez; eski sürüm mağaradakini hiç çizmez, bu değerlere bakmaz.
  if (dis) return { x: Math.round(dis.x), y: Math.round(dis.y), facing: Math.round(say(p.facing) * 100) / 100, hp: say(p.hp), maxHp: say(p.maxHp) || 3, walk: Math.round(say(p.walkTimer) * 10) / 10, invuln: true, invisible: 2, dead: p.dead ? 1 : 0, px: Math.round(say(p.x)), py: Math.round(say(p.y)) };
  return {
    x: Math.round(say(p.x)),
    y: Math.round(say(p.y)),
    facing: Math.round(say(p.facing) * 100) / 100,
    hp: say(p.hp),
    maxHp: say(p.maxHp) || 3,
    walk: Math.round(say(p.walkTimer) * 10) / 10,
    invuln: p.invuln > 0,
    invisible: ((p.invisibleUntil || 0) > simdi) ? 1 : 0,
    dead: p.dead ? 1 : 0,
  };
}

// Kendi kaydım: yalnız değişen alanlar (ad, karakter, kostüm odaya girerken yazıldı); 5 sn'de bir lastSeen
async function kaydimiGonder() {
  const anlik = oyuncuAnlik();
  const degisen = {};
  if (!("px" in anlik)) { delete _sonOyuncuKaydi.px; delete _sonOyuncuKaydi.py; } // MGR9: dışarıda px/py petindir (ekleriGonder)
  for (const k of Object.keys(anlik)) if (_sonOyuncuKaydi[k] !== anlik[k]) degisen[k] = anlik[k];
  const simdi = performance.now();
  // lastSeen = bu görüntünün gönderim anı (sunucu saatiyle, ms): alıcı görüntüyü geliş anına değil gönderildiği ana
  // yerleştirir (akisGeldi). Konum son karede hesaplandığı için karenin yaşı düşülür. Her konum yazımında gider; kurucu
  // her seferinde yazar (konuklar oyun durumunu bu damgayla zamanlar); duran konuk 5 sn'de bir. Alan eskiden de vardı
  // (5 sn'de bir sunucu zamanı): eski sürümler etkilenmez, kural değişmez.
  const hareket = "x" in degisen || "y" in degisen || "walk" in degisen || "px" in degisen || "py" in degisen;
  if (hareket || online.mode === "host" || simdi - _sonTamKayit > 5000) {
    degisen.lastSeen = Math.round(sunucuSimdi() - Math.max(0, Math.min(50, simdi - (game.lastFrame || simdi))));
    _sonTamKayit = simdi;
  }
  // Yakaladığım hayalet sayısı (tur sonu sıralaması): ayrı yazım — kural reddederse (eski kural) konum yazımı bozulmasın
  if (game.totalCaught !== _sonAv && simdi - _avZamani >= AV_ARALIK_MS) {
    _sonAv = game.totalCaught; _avZamani = simdi;
    rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { av: _sonAv });
    ayrilmaKaydiHazirla(); // AYR1
  }
  ekleriGonder();
  gucuGonder();
  silahiGonder();
  totemleriGonder();
  naraGonder(); // NARA-AG
  tavaGonder(); // TAV-AG
  if (typeof gizliGonder === "function") gizliGonder().catch(() => {}); // GZH1: gizli hayalet konumu, korkutma, vuruş, tahmin
  if (typeof efektGonder === "function") efektGonder().catch(() => {}); // FXA1: dondurma, şimşek, şifa, balon
  if (!Object.keys(degisen).length) return;
  Object.assign(_sonOyuncuKaydi, degisen);
  delete _sonOyuncuKaydi.lastSeen;
  await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, degisen);
  return true;
}

// 3.15.0: pet (tür ve konum), çalıda saklanma ve timsahlarım ayrı yazımla — kural yayınlanmamış bir veritabanında
// reddedilirse konum yazımı bozulmasın; reddedilince 30 sn denenmez
let _sonEk = {}, _ekBeklet = 0, _ekYolda = false;
async function ekleriGonder() {
  const simdi = performance.now();
  if (_ekYolda || simdi < _ekBeklet || !online.roomId) return;
  const mag = typeof magaraBireyselIc === "function" && magaraBireyselIc();
  const p = game.player, pet = mag ? null : game.pet, tm = timsahDizisi(); // MGR8: mağaradaki pet haritada görünmez
  const anlik = { pet: pet && !pet.baygin ? pet.tur : "", px: pet ? Math.round(pet.x) : 0, py: pet ? Math.round(pet.y) : 0, gz: p.gizli && !p.dead ? 1 : 0 };
  if (mag) { delete anlik.px; delete anlik.py; delete _sonEk.px; delete _sonEk.py; } // MGR9: mağarada px/py avcının yeridir (oyuncuAnlik)
  const degisen = {};
  for (const k of Object.keys(anlik)) if (_sonEk[k] !== anlik[k]) degisen[k] = anlik[k];
  if (_sonEk.tmImza !== tm.imza) degisen.tm = tm.metin;
  if (!Object.keys(degisen).length) return;
  _ekYolda = true;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, degisen)) {
      Object.assign(_sonEk, degisen);
      if ("tm" in degisen) _sonEk.tmImza = tm.imza;
    } else _ekBeklet = performance.now() + 30000;
  } finally { _ekYolda = false; }
}

// GUC1: etkin güç (gc bit alanı: bit 0 karakter gücü, bit 1 kasırga) — ayrı yazım: kural bilinmeyen alanı reddeden bir
// veritabanında konum, pet, çalı ve timsah yazımı bozulmasın; reddedilince 30 sn denenmez. Güç türü gönderilmez:
// alıcı oyuncunun charKey'inden bilir. Yalnız değer değişince yazılır; ölüyken 0
let _sonGc = -1, _gcBeklet = 0, _gcYolda = false;
async function gucuGonder() {
  const simdi = performance.now();
  if (_gcYolda || simdi < _gcBeklet || !online.roomId || !online.uid || !game.player) return;
  const p = game.player;
  const gc = p.dead ? 0 : (getActivePower() ? 1 : 0) | ((p.kasirgaUntil || 0) > simdi ? 2 : 0)
    | ((p._gcBomba || 0) > simdi ? 4 : 0) | ((p._gcRoket || 0) > simdi ? 8 : 0); // PTL2: bit 2 bomba havada, bit 3 füze attı
  if (gc === _sonGc) return;
  _gcYolda = true;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { gc })) _sonGc = gc;
    else _gcBeklet = performance.now() + 30000;
  } finally { _gcYolda = false; }
}

// DNG5: elimdeki envanter silahı (gn: GUNS anahtarı, yoksa "") — öbür oyuncular avcımı elinde bu silahla görür. Ayrı yazım:
// kural satırı yayınlanmamış bir veritabanında reddedilirse öteki yazımlar bozulmasın; reddedilince 30 sn denenmez.
// Yalnız görünüştür: hasar ve atış deseni ağdan gelmez
let _sonGn = null, _gnBeklet = 0, _gnYolda = false;
async function silahiGonder() {
  const simdi = performance.now();
  if (_gnYolda || simdi < _gnBeklet || !online.roomId || !online.uid || !game.player) return;
  const gn = game.player.gun && GUNS[game.player.gun] ? game.player.gun : "";
  if (gn === _sonGn) return;
  _gnYolda = true;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { gn })) _sonGn = gn;
    else _gnBeklet = performance.now() + 30000;
  } finally { _gnYolda = false; }
}

// TOT4: kendi totemlerini Firebase oyuncu kaydına yazar; imza değişmedikçe yazmaz, reddedilirse 30 sn beklemez.
let _sonTt = null, _ttBeklet = 0, _ttYolda = false;
async function totemleriGonder() {
  if (typeof magaraBireyselIc === "function" && magaraBireyselIc()) return; // MGR8: totem yerleri mağara koordinatında olurdu
  const simdi = performance.now();
  if (_ttYolda || simdi < _ttBeklet || !online.roomId || !online.uid || !game.player) return;
  const k = totemKodla();
  if (!k || k.imza === _sonTt) return;
  _ttYolda = true;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { tt: k.metin })) _sonTt = k.imza;
    else _ttBeklet = performance.now() + 30000;
  } finally { _ttYolda = false; }
}

// TAV-AG (kullanıcı, 19 Ara 2026: "Online oyunda tava vurma hareketini diğer oyuncular göremiyor"): her tava vuruşunda
// tv = sayaç × 360 + açı (derece, 0-359; sayaç 0-169, en çok 61.559) yazılır; öbür istemciler değer değişince sallamayı oynatır.
// Kural tv'yi henüz bilmiyorsa yazım reddedilir, 30 sn denenmez (oyun etkilenmez).
let _sonTv = -1, _tvBeklet = 0, _tvYolda = false;
async function tavaGonder() {
  const simdi = performance.now();
  if (_tvYolda || simdi < _tvBeklet || !online.roomId || !online.uid) return;
  const s = game.tava && game.tava.salla;
  if (!s || !(game._tavaAgSayac >= 0)) return;
  const tv = (game._tavaAgSayac % 170) * 360 + ((Math.round(s.a * 180 / Math.PI) % 360) + 360) % 360;
  if (tv === _sonTv) return;
  _tvYolda = true;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { tv })) _sonTv = tv;
    else _tvBeklet = performance.now() + 30000;
  } finally { _tvYolda = false; }
}
function tavaUzakGeldi(rp, tv) {
  if (!(tv >= 0)) return;
  if (rp._sonTv === undefined) { rp._sonTv = tv; return; } // katılırken eski değer oynatılmaz
  if (rp._sonTv === tv) return;
  rp._sonTv = tv;
  const a = (tv % 360) * Math.PI / 180;
  rp._tavaSalla = { t: 0, bas: performance.now(), a, vx: rp.x + Math.cos(a) * 60, vy: rp.y + Math.sin(a) * 60 };
  if (typeof audio !== "undefined" && typeof audio.tavaVur === "function" && game.player
    && Math.hypot(rp.x - game.player.x, rp.y - game.player.y) < 700) audio.tavaVur();
}

// NARA-AG: son karakter sözüm (nr = sıra × 64 + söz dizini, nara.js naraAgDeger) — öbür oyuncular sesini duyar, yazısını görür.
// Ayrı yazım: yalnız değer değişince; reddedilirse 30 sn denenmez; henüz söz yoksa (-1) yazılmaz
let _sonNr = -1, _nrBeklet = 0, _nrYolda = false;
async function naraGonder() {
  const simdi = performance.now();
  if (_nrYolda || simdi < _nrBeklet || !online.roomId || !online.uid || typeof naraAgDeger !== "function") return;
  const nr = naraAgDeger();
  if (!(nr >= 0) || nr === _sonNr) return;
  _nrYolda = true;
  try {
    if (await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { nr })) _sonNr = nr;
    else _nrBeklet = performance.now() + 30000;
  } finally { _nrYolda = false; }
}

// Host: hayaletler, düşman mermileri ve bölüm bilgisi her seferinde; paralar yalnız değişince
async function durumuGonder() {
  if (!online.roomId) return;
  if (typeof magaraBireyselIc === "function" && magaraBireyselIc()) return; // MGR8: mağaradaki kurucu kendi mağarasını odaya yazmaz
  const simdi = performance.now();
  const sayi = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0);
  const g = [];
  for (const h of game.ghosts) {
    if (!Number.isFinite(h.x) || !Number.isFinite(h.y) || h.sunucu) continue; // SRV8: sunucunun hayaleti Firebase durumuna yazılmaz
    const go = {
      i: kimlik(h), x: Math.round(h.x), y: Math.round(h.y),
      hp: sayi(h.hp), maxHp: sayi(h.maxHp) || 1, size: sayi(h.size) || 40,
      isBoss: h.isBoss ? 1 : 0, isShooter: h.isShooter ? 1 : 0,
      frozen: ((h.frozenUntil || 0) > simdi) ? 1 : 0,
    };
    if (h.elit && !online._elYok && typeof elitPaketle === "function") elitPaketle(h, go); // BEC1: isteğe bağlı el/ef/ex/ey
    if (h.isBoss && h.bk > 0 && !online._bsYok && typeof bossSaldiriPaketle === "function") bossSaldiriPaketle(h, go); // BOS2: isteğe bağlı bk/ba (kalkan)
    g.push(go);
  }
  const e = [];
  for (const p of game.enemyProjectiles) {
    if (p.sunucu) continue; // SRV10
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    e.push({ i: kimlik(p), x: Math.round(p.x), y: Math.round(p.y), vx: Math.round(sayi(p.vx)), vy: Math.round(sayi(p.vy)), isBoss: p.isBoss ? 1 : (p.tur && typeof atisPaketDegeri === "function" ? atisPaketDegeri(p) : 0) }); // ATS1: isBoss sayısı tür kodu (hayalet-atis.js başlığı)
  }
  const govde = {
    g, e,
    lvl: game.dunyaTuru && game.turBitti ? ULKE_SAYISI + 1 : game.level, // tur bitti: 52 (istemciler turu tamamlar)
    bd: game.bossDefeated ? 1 : 0,
    bt: Math.round((game.bossSpawnTimer || 0) * 10) / 10,
    lt: game.levelTransitioning ? 1 : 0,
  };
  // Yolculuk: bölge durumu kurucuda (istemciler köprüleri ve etkin bölgeyi bundan alır)
  if (typeof yolculukAcik === "function" && yolculukAcik() && Array.isArray(game.kopruAcik)) {
    let kp = 0;
    for (let i = 0; i < game.kopruAcik.length; i++) if (game.kopruAcik[i]) kp |= (1 << i);
    govde.kp = kp;
    govde.bz = game.bolge || 1;
    govde.ab = game._arenaBossDurum || 0;
    govde.aw = Math.max(0, Math.round(game._arenaBekleme || 0));
    // SND2: açık sandıkların bit maskesi (bit 0-1 sandık, bit 2 ev, SND3: bit 3-5 boss sandıkları; yalnız yeni oda sürümü)
    if (typeof sandikAcik === "function" && sandikAcik() && !online._sdYok) govde.sd = sandikDurumMaske() & (online._sdNadirYok ? 63 : 127); // AZR1c: bit 6 nadir sandık
  }
  if (!online._bsYok && typeof bossSaldiriListe === "function") { const bsl = bossSaldiriListe(); if (bsl.length) govde.bs = bsl; } // BOS2: boss vuruşları (isteğe bağlı)
  const p = [];
  for (const q of game.pickups) {
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) continue;
    const o = { i: kimlik(q), x: Math.round(q.x), y: Math.round(q.y), kind: q.kind };
    if (Number.isFinite(q.value)) o.value = q.value;
    p.push(o);
  }
  // Paralar yalnız değişince: imza gönderirken işlenir (onay beklenmediği için sonraki yazımlar yinelemesin),
  // yazım reddedilirse silinir ve liste sonraki yazımda yeniden gider
  const imza = JSON.stringify(p);
  if (imza !== _sonPickupImza) { govde.p = p; _sonPickupImza = imza; }
  if (game._alindi && game._alindi.length && !online._aldYok) govde.ald = game._alindi;
  if (!online._mgYok && typeof magaraAgPaket === "function") { const mg = magaraAgPaket(); if (mg) govde.mg = mg; } // MGR6: mağara durumu
  const durumYolu = `rooms/${online.roomId}/state`;
  online.lastError = null;
  let oldu = await rtdb.patch(durumYolu, govde);
  const izinReddi = !oldu && /permission/i.test(online.lastError || "");
  // DRE1 (kullanıcı, 19 Ara 2026: "Online oynuyoruz. Dere çıkmıyor"): aşağıdaki "kural bu alanı bilmiyor" yedekleri yalnız gerçek kural
  // reddinde (hâlâ kurucuyken) denenir. Kurucu el değiştirirken eski kurucunun yazımı da reddedilir; eskiden bu,
  // yolculuk alanlarını (_yjYok) kalıcı kapatıyor, sonraki bölüm nehirsiz eski arenada açılıyordu.
  const kurucuDegil = online.mode !== "host" || !!(online.cachedRoom && online.cachedRoom.hostUid && online.cachedRoom.hostUid !== online.uid);
  if (!oldu && kurucuDegil) {
    if (govde.p && _sonPickupImza === imza) _sonPickupImza = "";
    return;
  }
  // DRE2 (kullanıcı, 20 Ara 2026: "Dere kayboluyor", "sayfa yenilenmezse hayaletler çıkmıyor"): yazım kural reddi dışında bir nedenle
  // düştüyse (gövdede NaN / undefined, bağlantı) "kural bu alanı bilmiyor" yedekleri denenmez. Eskiden her başarısız yazım sandık
  // (_sdYok), yolculuk (_yjYok) ve ald alanlarını bu odada kalıcı kapatıyordu: yolculukAcik() kurucuda false oluyor, dere ve köprüler
  // kayboluyor, kurucu ile konuk ayrı harita kuruyor, oda sayfa yenilenene dek bozuk kalıyordu. Geçersiz sayı varsa temizlenmiş gövde denenir.
  if (!oldu && !izinReddi) {
    let temiz = null;
    try { temiz = JSON.parse(JSON.stringify(govde)); } catch (_) { temiz = null; }
    if (temiz) oldu = await rtdb.patch(durumYolu, temiz);
    if (!oldu) { if (govde.p && _sonPickupImza === imza) _sonPickupImza = ""; return; }
  }
  if (!oldu && !online._elYok && g.some((o) => "el" in o)) {
    // BEC1: kurallar elit alanlarını (el, ef, ex, ey) henüz bilmiyor: alansız dene; tutarsa bu odada elit yok (elitler sıradan hayalete döner)
    const g2 = g.map((o) => { const c = { ...o }; delete c.el; delete c.ef; delete c.ex; delete c.ey; return c; });
    if (await rtdb.patch(`rooms/${online.roomId}/state`, { ...govde, g: g2 })) {
      online._elYok = true;
      if (typeof elitleriSoy === "function") elitleriSoy();
      oldu = true;
    }
  }
  if (!oldu && !online._bsYok && ("bs" in govde || g.some((o) => "bk" in o))) {
    // BOS2: kurallar boss vuruş alanlarını (bs, bk, ba) henüz bilmiyor: alansız dene; tutarsa bu odada boss vuruşu yok (boss eskisi gibi)
    const g3 = g.map((o) => { const c = { ...o }; delete c.bk; delete c.ba; return c; });
    const g4 = { ...govde, g: g3 }; delete g4.bs;
    if (await rtdb.patch(`rooms/${online.roomId}/state`, g4)) {
      online._bsYok = true;
      if (typeof bossSaldiriKapat === "function") bossSaldiriKapat();
      oldu = true;
    }
  }
  if (!oldu) {
    // Kural yedekleri (AZR1c: sd'de nadir sandık biti; SND2: sd; yolculuk alanları kp/bz/ab/aw; ald). Alanlar sırayla, birikerek çıkarılır.
    // DRE2: bayrak ancak indirgenmiş gövde GEÇERSE ve hemen ardından tam gövde yine reddedilirse açılır. Eskiden bayraklar denemeden
    // önce açılıyordu: geçici bir ret (kurucu devri yarışı, oturum yenilenmesi) odada yolculuğu kalıcı kapatıyordu.
    const dene = { ...govde }, adimlar = [];
    if ("mg" in dene) adimlar.push(["_mgYok", () => { delete dene.mg; }]); // MGR6: kural mg'yi bilmiyorsa çevrimiçi mağara kapanır
    if ("sd" in dene && dene.sd > 63 && !online._sdNadirYok) adimlar.push(["_sdNadirYok", () => { dene.sd &= 63; }]);
    if ("sd" in dene) adimlar.push(["_sdYok", () => { delete dene.sd; }]);
    if ("kp" in dene && !online._yjYok) adimlar.push(["_yjYok", () => { delete dene.kp; delete dene.bz; delete dene.ab; delete dene.aw; }]);
    if (dene.ald) adimlar.push(["_aldYok", () => { delete dene.ald; }]);
    const acilan = [];
    for (const [bayrak, uygula] of adimlar) {
      uygula(); acilan.push(bayrak);
      if (await rtdb.patch(durumYolu, dene)) {
        if (!(await rtdb.patch(durumYolu, govde))) for (const b of acilan) online[b] = true;
        oldu = true;
        break;
      }
    }
  }
  if (!oldu && govde.p && _sonPickupImza === imza) _sonPickupImza = "";
}

// İstemci: olaylar; aynı hayalete aynı aralıkta gelen vuruşlar tek olayda toplanır
function olaylariGonder() {
  const evs = online.pendingEvents.splice(0);
  const hasar = new Map();
  const yol = `rooms/${online.roomId}/events`;
  for (const ev of evs) {
    if (ev.type === "hit") {
      if (typeof ev.gi === "number") hasar.set(ev.gi, (hasar.get(ev.gi) || 0) + (ev.dmg || 1));
      continue;
    }
    if (Object.values(ev).some((v) => v === undefined || (typeof v === "number" && !Number.isFinite(v)))) continue;
    rtdb.post(yol, ev);
  }
  for (const [gi, dmg] of hasar) rtdb.post(yol, { type: "hit", gi, dmg: Math.round(dmg * 100) / 100, by: online.uid });
}

// --- İstemci: gelen durumu uygula ---
// Ağ saati: görüntünün geldiği an, oyun döngüsünün kare saatiyle (requestAnimationFrame zamanı) aynı eksende.
// performance.now() yoğun karede kare saatinden ileridedir; iki ayrı saat kullanılırken her görüntüden sonraki
// karede nesne yerinde sayıyordu (kusursuz ağda bile karelerin %13'ü).
let _kareFarki = 0; // kare saati − performance.now() (gameLoop günceller)
function agSaati() { return performance.now() + _kareFarki; }

// Akış: bir kaynağın (kurucunun durumu, bir oyuncunun kaydı) görüntülerinin zaman çizgisi ve oynatma gecikmesi.
// Gönderenin saati varsa (lastSeen damgası; 3.22.1 ve öncesi göndermez) görüntü gönderildiği ana yerleştirilir: ağın oynaklığı nesnenin
// hızına yansımaz (geliş anına göre dizilen görüntülerde aynı hızla yürüyen oyuncu bir hızlanıp bir yavaşlıyordu).
// fark = gönderen saati → yerel kare saati; en hızlı gelen iletiye oturur, yavaşça yukarı kayar (saat kayması).
// Damgasız kaynakta (eski sürüm) geliş anı kullanılır: gecikme = ortalama aralık + 1,5 × sapma + 10 ms.
// Damgalı kaynakta gecikme = gönderim aralığı + geç kalma payı + 10 ms; pay hızla büyür, yavaş küçülür (gecikme
// sürekli değişirse hareket bir hızlanıp bir yavaşlar). ARA_GECIKME_MS … ARA_GECIKME_TAVAN_MS arası.
function akisYeni() {
  return { son: 0, ort: MP_PUSH_MS, sap: 15, gecikme: ARA_GECIKME_MS + 20, kare: 0, fark: null, gson: 0, damgali: 0, gec: 0, ust: 0, zaman: 0, sik: ARA_ARALIK_ALT_MS };
}
// t: geliş anı (kare saati), damga: gönderenin saati (ms; yoksa verilmez). Görüntünün zaman çizgisindeki yerini döndürür
function akisGeldi(a, t, damga) {
  const aralik = t - a.son;
  let z = t;
  a.sik = ARA_ARALIK_ALT_MS;
  if (Number.isFinite(damga) && damga > a.gson) {
    const f = t - damga, gAralik = damga - a.gson;
    if (a.fark === null || f < a.fark || f - a.fark > AKIS_SAAT_SICRAMA_MS) a.fark = f;
    else a.fark += Math.min(f - a.fark, 60) * 0.02;
    if (a.damgali >= AKIS_DAMGA_ESIK) {
      z = damga + a.fark;
      a.sik = AKIS_DAMGA_SIK_MS;
      const gecKalma = Math.min(t - z, AKIS_GEC_TAVAN_MS);
      a.gec += (gecKalma - a.gec) * 0.1;
      // geç kalma payı: yukarı hızlı, aşağı yavaş (yarılanma ~5 sn)
      a.ust = gecKalma > a.ust ? a.ust + (gecKalma - a.ust) * 0.5 : a.ust * Math.exp(-Math.max(0, Math.min(gAralik, 1000)) / 7000);
      if (a.gson && gAralik < ARA_KOPUK_MS) a.ort += (gAralik - a.ort) * 0.1;
    } else if (a.son && aralik > 0 && aralik < ARA_KOPUK_MS) {
      a.sap += (Math.abs(aralik - a.ort) - a.sap) * 0.1;
      a.ort += (aralik - a.ort) * 0.1;
    }
    a.gson = damga;
    a.damgali = Math.min(a.damgali + 1, AKIS_DAMGA_ESIK + 4);
  } else {
    if (a.damgali >= AKIS_DAMGA_ESIK) z = t - a.gec; // damgalı akışta damgasız görüntü: ortalama geç kalma kadar önce gönderilmiştir
    else if (a.son && aralik > 0 && aralik < ARA_KOPUK_MS) {
      a.sap += (Math.abs(aralik - a.ort) - a.sap) * 0.1;
      a.ort += (aralik - a.ort) * 0.1;
    }
    a.damgali = Math.max(0, a.damgali - 1);
  }
  a.son = t;
  a.zaman = z;
  return z;
}
// Kare başına bir kez: gecikme hedefe yavaşça yaklaşır (büyürken hareket en çok %12 yavaşlar, küçülürken %3 hızlanır);
// hedef birkaç milisaniye oynadıkça gecikme kıpırdamaz (ölü bölge)
function akisGecikme(a, simdi) {
  const pay = a.damgali >= AKIS_DAMGA_ESIK ? a.ust : 1.5 * a.sap;
  const hedef = Math.max(ARA_GECIKME_MS, Math.min(ARA_GECIKME_TAVAN_MS, a.ort + pay + 10));
  const dt = a.kare ? Math.max(0, Math.min(100, simdi - a.kare)) : 0;
  a.kare = simdi;
  const fark = hedef - a.gecikme;
  if (Math.abs(fark) > 6) a.gecikme += Math.max(-0.03 * dt, Math.min(0.12 * dt, fark));
  return a.gecikme;
}

// Görüntü tamponu: o._gt = { t, x, y, vx, vy } (son GORUNTU_SAYI görüntü, zaman çizgisindeki yerine göre; vx, vy
// gönderenin verdiği hız, px/ms, yoksa NaN). Ekranda (şimdi − gecikme) anındaki yer çizilir.
// - İki görüntü arası: hız sürekli üçüncü derece (Hermite) eğri. Düğümdeki eğim iki komşu aralığın hızından
//   çıkar, yön değiştiren ya da duran nesnede sıfırlanır (eğri görüntünün ötesine taşmaz: durana geri çekilme olmaz).
// - Tampon boşalınca (yeni görüntü gecikti): son hızla ileri kestirim; hız yumuşakça söner, nesne en çok
//   ILERI_KESTIRIM_MS'lik yol gidip durur (duran nesnede hız sıfırdır: ileri taşma olmaz).
// sik: iki görüntü arasındaki en kısa süre (geliş anına göre dizilen akışta yığılan görüntüleri açar);
// duruyordu: gönderen son görüntüde duruyordu (uzun aradan sonra gelen görüntüde nesne yola yeni çıkmıştır)
function goruntuEkle(o, x, y, simdi, sik, vx, vy, duruyordu) {
  const b = o._gt;
  const son = b ? b.t.length - 1 : -1;
  const hx = Number.isFinite(vx) ? vx / 1000 : NaN, hy = Number.isFinite(vy) ? vy / 1000 : NaN;
  if (!b || !Number.isFinite(o.x) || Math.hypot(x - b.x[son], y - b.y[son]) > ISINLA_MESAFE) {
    o._gt = { t: [simdi], x: [x], y: [y], vx: [hx], vy: [hy] };
    o.x = x; o.y = y; o._kx = 0; o._ky = 0; o._hx = undefined;
    return;
  }
  // Uzun aradan sonra gelen görüntü. Nesne duruyorduysa (duran oyuncu yeniden yürüdü) bir yazım aralığı öncesine kadar
  // yerinde sayılır. Yürüyorduysa (bağlantı takıldı, gönderen yazamadı) aradaki yolu o sürede yürümüştür: araya durak konmaz
  // (konsaydı bütün yol 100 ms'ye sığar, son hız olduğundan kat kat büyük çıkar ve ileri kestirim nesneyi fırlatırdı).
  if (simdi - b.t[son] > ARA_KOPUK_MS && (duruyordu || son === 0 || (b.x[son] === b.x[son - 1] && b.y[son] === b.y[son - 1]))) {
    b.t.push(simdi - MP_PUSH_MS); b.x.push(b.x[son]); b.y.push(b.y[son]); b.vx.push(0); b.vy.push(0);
  }
  b.t.push(simdi); b.x.push(x); b.y.push(y); b.vx.push(hx); b.vy.push(hy);
  // Ağın bekletip art arda teslim ettiği görüntüler aynı anda gönderilmiş olamaz: öncekiler geriye, gönderildikleri
  // aralığa çekilir (yoksa bekleyen hareket birkaç milisaniyede oynar: sıçrama)
  const enAz = sik || ARA_ARALIK_ALT_MS;
  for (let i = b.t.length - 2; i >= 0; i--) {
    const ust = b.t[i + 1] - enAz;
    if (b.t[i] <= ust) break;
    b.t[i] = ust;
  }
  while (b.t.length > GORUNTU_SAYI) { b.t.shift(); b.x.shift(); b.y.shift(); b.vx.shift(); b.vy.shift(); }
  // Eğri değiştiyse ekrandaki yer sıçramasın: fark düzeltme payına alınır, aradegerle onu eritir.
  // Çok büyük fark (ARA_OTURT_MESAFE) eritilmez, nesne doğru yere oturtulur.
  if (o._tr !== undefined) {
    goruntuKonum(b, o._tr);
    o._kx = o.x - _gk.x; o._ky = o.y - _gk.y;
    if (Math.hypot(o._kx, o._ky) > ARA_OTURT_MESAFE) { o._kx = 0; o._ky = 0; }
    o._hx = _gk.x; o._hy = _gk.y;
  }
}
// Düğümdeki eğim (px/ms): gönderenin hızı varsa o; yoksa iki komşu aralığın hızlarından, taşmayı önleyen sınırla
function goruntuEgim(t, p, v, i) {
  if (Number.isFinite(v[i])) return v[i];
  const n = t.length;
  if (n < 2) return 0;
  if (i === 0) return (p[1] - p[0]) / Math.max(1, t[1] - t[0]);
  if (i === n - 1) return (p[i] - p[i - 1]) / Math.max(1, t[i] - t[i - 1]);
  const h0 = Math.max(1, t[i] - t[i - 1]), h1 = Math.max(1, t[i + 1] - t[i]);
  const d0 = (p[i] - p[i - 1]) / h0, d1 = (p[i + 1] - p[i]) / h1;
  if (d0 * d1 <= 0) return 0;
  const m = (d0 * h1 + d1 * h0) / (h0 + h1), sinir = 3 * Math.min(Math.abs(d0), Math.abs(d1));
  return Math.abs(m) > sinir ? Math.sign(m) * sinir : m;
}
const _gk = { x: 0, y: 0 }; // goruntuKonum'un sonucu (kare başına nesne üretmemek için tek nesne)
function goruntuKonum(b, tr) {
  const t = b.t, n = t.length;
  if (n === 1 || tr <= t[0]) { _gk.x = b.x[0]; _gk.y = b.y[0]; return; }
  if (tr >= t[n - 1]) { // yeni görüntü gecikti: son hızla ileri; hız üstel olarak söner, yol en çok ILERI_KESTIRIM_MS'lik olur
    const k = ILERI_KESTIRIM_MS * (1 - Math.exp(-(tr - t[n - 1]) / ILERI_KESTIRIM_MS));
    _gk.x = b.x[n - 1] + goruntuEgim(t, b.x, b.vx, n - 1) * k;
    _gk.y = b.y[n - 1] + goruntuEgim(t, b.y, b.vy, n - 1) * k;
    return;
  }
  let i = n - 2;
  while (i > 0 && t[i] > tr) i--;
  const h = Math.max(1, t[i + 1] - t[i]), u = (tr - t[i]) / h, u2 = u * u, u3 = u2 * u;
  const a0 = 2 * u3 - 3 * u2 + 1, a1 = (u3 - 2 * u2 + u) * h, c0 = -2 * u3 + 3 * u2, c1 = (u3 - u2) * h;
  _gk.x = a0 * b.x[i] + a1 * goruntuEgim(t, b.x, b.vx, i) + c0 * b.x[i + 1] + c1 * goruntuEgim(t, b.x, b.vx, i + 1);
  _gk.y = a0 * b.y[i] + a1 * goruntuEgim(t, b.y, b.vy, i) + c0 * b.y[i + 1] + c1 * goruntuEgim(t, b.y, b.vy, i + 1);
}
function aradegerle(o, simdi, gecikme) {
  const b = o._gt;
  if (!b) return;
  const tr = simdi - (gecikme || ARA_GECIKME_MS);
  goruntuKonum(b, tr);
  if (o._kx || o._ky) {
    // Düzeltme payı üstel olarak erir. Nesne yürürken erime o karedeki adımın bir kesrini geçmez: geride kalan
    // nesne en çok iki kat hızla yetişir, öne geçmiş nesne yavaşlar ama geri yürümez (çekilme görünmez).
    const s = Math.exp(-Math.max(0, simdi - (o._gkare || simdi)) / ARA_DUZELTME_MS);
    let ex = o._kx * s, ey = o._ky * s;
    if (o._hx !== undefined) {
      const ax = _gk.x - o._hx, ay = _gk.y - o._hy, adim = Math.hypot(ax, ay);
      if (adim > 0.05) {
        const boy = ((ex - o._kx) * ax + (ey - o._ky) * ay) / adim; // erimenin gidiş yönündeki payı (eksi: geriye)
        // büyük sapmada (uzun kesinti) yetişme hızlanır: 40 px başına bir adım daha; hız kareden kareye en çok
        // ARA_ERIME_IVME adım artar (duran nesne bir karede fırlamaz, hızlanarak yetişir)
        const sinir = boy < 0 ? -ARA_ERIME_GERI * adim
          : Math.min((ARA_ERIME_ILERI + Math.hypot(o._kx, o._ky) / 40) * adim, (o._kb || 0) + ARA_ERIME_IVME * adim);
        if (Math.abs(boy) > Math.abs(sinir)) { const k = sinir / boy; ex = o._kx + (ex - o._kx) * k; ey = o._ky + (ey - o._ky) * k; o._kb = Math.max(0, sinir); }
        else o._kb = Math.max(0, boy);
      } else o._kb = 0;
    }
    o._kx = Math.abs(ex) < 0.05 ? 0 : ex;
    o._ky = Math.abs(ey) < 0.05 ? 0 : ey;
  } else o._kb = 0;
  o._gkare = simdi; o._tr = tr; o._hx = _gk.x; o._hy = _gk.y;
  o.x = _gk.x + (o._kx || 0);
  o.y = _gk.y + (o._ky || 0);
}

// YAT1 (kullanıcı, 19 Ara 2026: "atış yaparken ve yürürken ayakları duruyormuş gibi oluyor; bir anlık duraklayıp yürümeye devam
// etsin ama ani olmasın, yavaşça yavaşlayıp yavaşça hızlansın"): yürürken her atışta hız kısa bir eğriyle düşer ve geri gelir
// (50 ms yumuşak iniş, 20 ms bekleme, 130 ms yumuşak çıkış; en düşük %45). Bu eğri oyuncunun yürüme hızına
// uygulanır; adım fazı gidilen yoldan aktığı için bacaklar da aynı oranda yavaşlar (ayak kaymaz).
const YAT_IN = 50, YAT_BEKLE = 20, YAT_CIK = 130, YAT_ALT = 0.45;
function yatYumusak(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
function atisYavaslama(t) {
  if (!(t >= 0)) return 1;
  if (t < YAT_IN) return 1 - (1 - YAT_ALT) * yatYumusak(t / YAT_IN);
  if (t < YAT_IN + YAT_BEKLE) return YAT_ALT;
  if (t < YAT_IN + YAT_BEKLE + YAT_CIK) return YAT_ALT + (1 - YAT_ALT) * yatYumusak((t - YAT_IN - YAT_BEKLE) / YAT_CIK);
  return 1;
}
// YAT1: uc-avci.js yürürken atışta alt gövdeyi yürüyüş klibinden alır (ayaklar donmaz).

// ADM1: yürüme fazı zamandan değil gidilen yoldan akar (adım attığı kadar ilerler, ilerlediği kadar adım atar).
// o[alan] fazdır (walkPhase birimi; 12 ile çarpılınca radyan, bir devir ADM_PERIYOT = bir tam adım çifti); 0 = duruyor.
// dx, dy: bu karedeki gerçek yer değiştirme (duvara çarpan ya da yavaşlatan bölge zaten küçük yol verir; hız yükseltmesi,
// Kinkin gücü, joystick'in kısmi eğimi hep aynı yoldan geçer). Duruşta ayaklar en yakın "bacaklar yan yana" duruşuna
// oturur (ani sıçrama olmaz). bilgi: { charKey, costumeIdx, gunKey, size, aci } (aci: modelin bakış açısı, yoksa gidiş yönü).
const ADM_PERIYOT = 2 * Math.PI / 12;
// YUR1 (26 Aralık 2026, kullanıcı: "Kayıyorlar. Kayarak gidiyorlar. Yürüsünler."): kısa (chibi) bacak ≈190 px/sn'yi ayak
// kaymadan ancak saniyede 10-12 "pır pır" adımla karşılar (YRY1'de kullanıcı bunu istemedi); eskiden adım seyrekleşince ayak
// yolun yarısı kadar yerde kayıyordu (ADM_KADANS 0,5). Şimdi gerçek koşu gibi: ayak yerdeyken YERE KİLİTLİDİR (gövde ne kadar
// giderse faz tam o kadar akar), aradaki yol iki adım arasındaki kısa sıçramada havada alınır. Yavaş gidişte sıçrama yoktur
// (düz yürüyüş), hız arttıkça sıçrama uzar; adım sıklığı saniyede ≈2,6-3,3 çiftte kalır.
const ADM_UCUS = 0.2;         // adımın iki ucunda havada geçen faz payı (yarı devir birimi)
const ADM_YURU_DEVIR = 2.6;   // bu sıklığa kadar (devir/sn) düz yürüyüş
const ADM_KOSU_ARTIS = 0.12;  // üstünde sıklık yavaşça artar, kalan yolu sıçrama alır
const ADM_ZIPLA_PX = 6;       // en çok sıçrama yüksekliği (size 70)
const ADM_OTURMA_HIZ = 2.5;   // durunca oturma hızı: devir/sn
const ADM_YEDEK_UZ = 21;      // 3D ölçü yokken bir adımın yolu (size 70'te piksel)
// Kimlik başına son adım durumu (çizim okur): k = adım sıklığı payı (1: düz yürüyüş), (mx, my) = ekranda gidiş yönü,
// yon = 1 ileri / -1 geri yürüyüş, uz = bir adımda yerde kalan ayağın yolu (size için piksel)
const _admDurum = new Map();
function admDurumAl(kimlik) { return _admDurum.get(kimlik) || null; }
// Fazın adım içindeki yeri: en yakın adım sınırına (ayak değişimi) uzaklık / ADM_UCUS; |x| < 1 iken iki ayak da havadadır
function admUcusX(cevrim) { const q = cevrim * 2 + 0.5; return (q - Math.round(q)) / ADM_UCUS; }
function admUcusC(k) { return (1 / Math.max(0.12, k) - 1) * 3 / (4 * ADM_UCUS); }
// Çizimde gövdenin yerden yüksekliği (piksel): yolun fonksiyonu olarak parabol, temas sırasında 0
function admZipla(kimlik, faz, size) {
  const a = faz > 0 ? _admDurum.get(kimlik) : null;
  if (!a || !(a.k < 0.999)) return 0;
  const x = admUcusX(faz / ADM_PERIYOT);
  if (Math.abs(x) >= 1) return 0;
  const c = admUcusC(a.k), s = (x + c * (x - x * x * x / 3)) / (1 + 2 * c / 3);
  return Math.min(1, (1 - a.k) * 1.8) * ADM_ZIPLA_PX * (size || 70) / 70 * (1 - s * s);
}
// YUR1: pet ve canavar gibi küçük yaratıklar zıplaya zıplaya yürür: ayak yerdeyken gövde ancak bacağın süpürdüğü kadar
// ilerler, kalan yolu havada alır. rad: yürüyüş evresi (ayak ortada iken sin = 0), L: bir adımda gövdenin yolu (px),
// uz: bacağın yerde süpürdüğü yol (tek resimlik yaratıkta 0), temas: yerde geçen pay, dilim: bir devirdeki kare sayısı
// (0: sürekli). kay: gidiş yönünde çizim kaydırması, zip: yerden yükseklik payı (0..1).
function hopAdim(rad, L, uz, temas, dilim) {
  const y = rad / Math.PI, u = y - Math.round(y), t = temas / 2;
  const g = (v) => uz / 2 * Math.sin(Math.PI * (dilim ? Math.round(v * dilim / 2) * 2 / dilim : v));
  if (Math.abs(u) <= t) return { kay: g(u) - u * L, zip: 0 };
  const w = (u > 0 ? u - t : u + 1 - t) / (1 - temas), son = g(t - 1e-6); // havada: 0..1
  const yer = son + (L - 2 * son) * w - (u > 0 ? 0 : L);
  return { kay: yer - u * L, zip: 4 * w * (1 - w) };
}
// bilgi.cevrimPx verilirse (2D petler) adım uzunluğu o sabittir, bilgi.periyot fazın bir devrinin birimidir.
function adimIlerlet(o, alan, dx, dy, dt, bilgi) {
  let faz = o[alan] || 0;
  const periyot = (bilgi && bilgi.periyot) || ADM_PERIYOT;
  const yariDevir = periyot / 2;
  let mesafe = Math.hypot(dx, dy);
  if (mesafe > 0.02 && dt > 0) {
    const tavan = 700 * dt; // ışınlanma/sıçrama adım hızını şişirmesin
    if (mesafe > tavan) { dx *= tavan / mesafe; dy *= tavan / mesafe; mesafe = tavan; }
    let devir;
    if (bilgi.cevrimPx) { devir = mesafe / bilgi.cevrimPx; o._admMx = dx / mesafe; o._admMy = dy / mesafe; }
    else {
      const uc = typeof window !== "undefined" ? window.UcAvci : null, size = bilgi.size || 70;
      const gidis = Math.atan2(dx, dy);
      // Bacaklar gidiş yönüne adımlar (nişan başka yöndeyken üst gövde hedefe bakar); bakışa ters gidişte geri geri yürünür
      const aci = Number.isFinite(bilgi.aci) ? bilgi.aci : gidis;
      const ayri = Math.abs(Math.atan2(Math.sin(gidis - aci), Math.cos(gidis - aci)));
      if (!o._admYon) o._admYon = ayri > 1.6 ? -1 : 1;
      else if (ayri > 1.92) o._admYon = -1; else if (ayri < 1.4) o._admYon = 1;
      const bacAci = o._admYon > 0 ? gidis : gidis + Math.PI;
      // ADM2: avcının Meshy modeli henüz yüklenmediyse ölçü yoktur; yedek adım boyu kullanılır
      const uz = (uc && uc.hazir && typeof uc.adimUz === "function"
        ? uc.adimUz(bilgi.charKey, bilgi.costumeIdx || 0, bilgi.gunKey || "", size, bacAci, false) : null) || ADM_YEDEK_UZ * size / 70;
      const hiz = mesafe / dt;
      o._admHiz = faz > 0 && o._admHiz ? o._admHiz + (hiz - o._admHiz) * (1 - Math.exp(-dt / 0.08)) : hiz;
      const ham = o._admHiz / (2 * uz); // hiç sıçramadan gereken sıklık
      const k = ham <= ADM_YURU_DEVIR ? 1 : (ADM_YURU_DEVIR + (ham - ADM_YURU_DEVIR) * ADM_KOSU_ARTIS) / ham;
      if (bilgi.kimlik) _admDurum.set(bilgi.kimlik, { k, mx: dx / mesafe, my: dy / mesafe, yon: o._admYon, uz, size, bacAci });
      // Yol küçük parçalarla faza çevrilir: temas sırasında dq = yol / uz (ayak yerde sabit), havada bacaklar yavaşlar
      const c = admUcusC(k), yon = o._admYon;
      let q = faz / yariDevir + 0.5, kalan = mesafe / uz;
      while (kalan > 1e-9) {
        const h = Math.min(kalan, 0.04), x = (q - Math.round(q)) / ADM_UCUS;
        q += yon * h / (Math.abs(x) < 1 ? 1 + c * (1 - x * x) : 1);
        kalan -= h;
      }
      devir = (q - 0.5) / 2 - faz / periyot;
    }
    faz += devir * periyot;
    const tam = periyot * 2; // 12× ve 6× sinüsler (adım, gövde yalpası) birlikte sürekli kalır
    if (faz <= 0) { faz = ((faz % tam) + tam) % tam; if (faz < 1e-6) faz = tam; }
    else if (faz > 1000) faz %= tam;
  } else if (faz > 0 && dt > 0) {
    const m = faz % yariDevir;
    const gerisi = m, ilerisi = yariDevir - m;
    if (gerisi < 1e-4 || ilerisi < 1e-4) faz = 0;
    else {
      const adim = ADM_OTURMA_HIZ * periyot * dt;
      if (gerisi <= ilerisi) { faz -= Math.min(adim, gerisi); if (faz < 1e-4 || gerisi <= adim) faz = 0; }
      else { faz += Math.min(adim, ilerisi); if (ilerisi <= adim) faz = 0; }
    }
    o._admYon = 0;
  }
  o[alan] = faz;
  return faz;
}

// Uzaktaki oyuncunun duruşu ekrandaki (gecikmeli) hareketinden çıkar: yürüme canlandırması eşik çevresinde titremesin
// diye yumuşatılmış hız ve iki eşik (UZAK_YURU_HIZ üstünde başlar, UZAK_DUR_HIZ altında biter); bakış yönü de konumla
// aynı gecikmeyle uygulanır ve kısa yoldan yumuşakça döner (eskiden yön konumdan 110-350 ms önce dönüyordu).
function uzakDurus(rp, ox, oy, dt) {
  const hiz = dt > 0 && Number.isFinite(ox) && Number.isFinite(rp.x) ? Math.hypot(rp.x - ox, rp.y - oy) / dt : 0;
  rp._hiz = (rp._hiz || 0) + (Math.min(hiz, 600) - (rp._hiz || 0)) * (1 - Math.exp(-dt / 0.08));
  if (rp._yuruyor) { if (rp._hiz < UZAK_DUR_HIZ) rp._yuruyor = false; }
  else if (rp._hiz > UZAK_YURU_HIZ) rp._yuruyor = true;
  // ADM1: adım, ekrandaki (ara değerlenmiş, yumuşatılmış) gerçek yer değiştirmeden akar; ham anlık görüntüden değil
  if (rp._yuruyor && !rp.dead && Number.isFinite(ox) && Number.isFinite(rp.x)) {
    adimIlerlet(rp, "yurume", rp.x - ox, rp.y - oy, dt, { kimlik: rp._kimlik, charKey: rp.charKey || "kinkin", costumeIdx: rp.costumeIdx || 0, gunKey: rp.gun || "", size: 70, aci: typeof rp.aci3d === "number" ? rp.aci3d : undefined, nisan: (rp.aimRaise || 0) > 0.4 });
  } else if (rp.yurume > 0 && !rp.dead) adimIlerlet(rp, "yurume", 0, 0, dt, null);
  else rp.yurume = 0;
  const y = rp._yon;
  if (y && y.length) {
    const tr = rp._tr;
    while (y.length > 1 && (tr === undefined || y[1].t <= tr)) y.shift();
    const hedef = y[0].a;
    if (typeof rp.facing !== "number" || !Number.isFinite(rp.facing)) rp.facing = hedef;
    else {
      let f = hedef - rp.facing;
      f -= Math.round(f / (2 * Math.PI)) * 2 * Math.PI;
      rp.facing += f * (1 - Math.exp(-dt / 0.06));
      if (rp.facing > Math.PI) rp.facing -= 2 * Math.PI; else if (rp.facing < -Math.PI) rp.facing += 2 * Math.PI;
    }
  }
}

// MGR8: istemci de bölgede doğan hayaletleri sayar (kimlikler artar); kurucu olunca bölge baştan doğurulmasın
function bolgeSayimi(st) {
  if (game._yukle || st.lvl !== game.level || !game.bolgeDogan || !game.bolgeKota) return;
  const once = online._sayimKim || 0, z = Number(st.bz) || 0;
  let en = once;
  for (const s of diziyeCevir(st.g)) {
    if (!(s.i > once)) continue;
    if (s.i > en) en = s.i;
    if (!s.isBoss && (s.size || 40) > 30 && z >= 1 && (game.bolgeDogan[z] || 0) < (game.bolgeKota[z] || 0)) game.bolgeDogan[z] = (game.bolgeDogan[z] || 0) + 1;
  }
  online._sayimKim = en;
}

function durumGeldi(st) {
  if (online.mode !== "client" || !game.running) return;
  const simdi = performance.now();
  online.sonDurum = simdi;
  if (!st) return;
  // Görüntünün zaman çizgisindeki yeri (kare saatinde; ara değerleme onunla yürür). Kurucu durumu yazmadan hemen önce
  // kendi kaydına gönderim anını (lastSeen) yazar: aynı bağlantıdan sırayla geldiği için buradaki son değer bu durumundur.
  const oda = online.cachedRoom, kurucuUid = oda && oda.hostUid, kurucu = kurucuUid && oda.players && oda.players[kurucuUid];
  let akis = online.durumAkis;
  if (!akis || akis.kim !== kurucuUid) { akis = online.durumAkis = akisYeni(); akis.kim = kurucuUid; }
  const ag = akisGeldi(akis, agSaati(), kurucu ? kurucu.lastSeen : undefined);
  const sik = akis.sik;
  // Değerli toplama onayları: host yalnız ilk toplayanın kimliğini yazar
  const ald = st.ald ? (Array.isArray(st.ald) ? st.ald : Object.values(st.ald)) : [];
  for (const e of ald) {
    const d = Array.isArray(e) ? e : Object.values(e || {});
    const id = Number(d[0]);
    if (!online._aldBekleyen || !online._aldBekleyen.has(id)) continue;
    const b = online._aldBekleyen.get(id);
    online._aldBekleyen.delete(id);
    if (String(d[1]) === online.uid) collectPickup(b); // benim toplamam onaylandı
  }
  if (game.baslangicBolum == null && typeof st.lvl === "number") game.baslangicBolum = st.lvl; // ilk durum: katıldığı bölüm
  if (typeof magaraDurumTut === "function" && magaraDurumTut(st)) return; // MGR8: ben mağaradayım, harita çıkışta güncellenir
  bolgeSayimi(st); // MGR8
  online._sonMg = st.mg || null; // MGR8
  if (st.mg && typeof magaraAgGeldi === "function") magaraAgGeldi(st.mg); // MGR6: mağara dünyası g/p'den önce değişir
  const turdaUygulandi = game.dunyaTuru && turDurumGeldi(st); // damga, tur sonu ve müzik (dunya-turu.js)
  if (!turdaUygulandi && typeof st.lvl === "number" && st.lvl !== game.level) {
    if (st.lvl === game.level + 1 && game.running && typeof bykBaslat === "function") bykBaslat(st.lvl); // BYK1: bir sonraki bölüm perde ardında
    clientApplyLevelParcali(st.lvl);
  } // OYN1: karelere bölünmüş kurulum
  if (st.bd && !game.bossDefeated && typeof haritaBossYenildi === "function") haritaBossYenildi();
  if (st.lt && !game.levelTransitioning && typeof gec1Basla === "function") gec1Basla(); // kurucu bölümü bitirdi: kutlama
  game.bossDefeated = !!st.bd;
  game.bossSpawnTimer = st.bt || 0;
  game.levelTransitioning = !!st.lt;

  // Yolculuk: kurucunun bölge durumu (köprüler bir kez açılır, etkin bölge sayacı bz'den)
  if (Number.isFinite(st.kp) && Array.isArray(game.kopruAcik) && typeof yolculukKopruAc === "function") {
    for (let i = 0; i < game.kopruAcik.length; i++) {
      if ((st.kp & (1 << i)) && !game.kopruAcik[i]) yolculukKopruAc(i);
    }
  }
  if (Number.isFinite(st.bz)) game.bolge = st.bz;
  // Arena: boss bekleme durumu ve geri sayım bildirimi (10/5/3 sn)
  if (Number.isFinite(st.ab)) game._arenaBossDurum = st.ab;
  if (Number.isFinite(st.aw)) game._arenaBekleme = st.aw;
  if (game._arenaBossDurum === 1 && typeof yolculukArenaToastKontrol === "function") yolculukArenaToastKontrol();
  if (Number.isFinite(st.sd) && typeof sandikDurumUygula === "function") sandikDurumUygula(st.sd & 127); // AZR1c: bit 6 nadir sandık // SND2: açık sandıklar (SND3: bit 3-5 boss sandıkları)

  // Hayaletler (kimliğe göre)
  const eski = new Map();
  const yeni = [];
  for (const g of game.ghosts) { if (g.sunucu) yeni.push(g); else eski.set(g._idx, g); } // SRV8: sunucunun hayaletleri kurucu durumunda yoktur, korunur
  for (const s of diziyeCevir(st.g)) {
    let g = eski.get(s.i);
    if (g) eski.delete(s.i);
    else {
      g = { _idx: s.i, nextSound: simdi + Math.random() * 5000 };
      if (s.isBoss) { showToast(t("👑 BÖLÜM {n} BOSS!", { n: game.level })); audio.bigGhost(s.x, s.y, true); }
    }
    g.hp = s.hp;
    g.maxHp = s.maxHp || 1;
    g.size = s.size || 40;
    g.isBoss = !!s.isBoss;
    g.isShooter = !!s.isShooter;
    g.r = g.isBoss ? 44 : (g.size <= 30 ? 14 : 22);
    if (typeof elitIstemciUygula === "function") elitIstemciUygula(g, s); // BEC1: elit türü ve evresi (eski kurucuda alan yok)
    if (typeof bossSaldiriIstemciGhost === "function") bossSaldiriIstemciGhost(g, s); // BOS2: boss kalkanı (eski kurucuda alan yok)
    // FXA1: buz kaplaması istemcide de baştan oynar (donma başında tahmini 5 sn, bitince kısa çözülme); önceden hep "çözülme" evresindeydi
    if (s.frozen) {
      if (!(g.frozenUntil > simdi)) { g.frozenUntil = simdi + 5000; if (typeof aeDonmaBasladi === "function") aeDonmaBasladi(g, g.frozenUntil); }
      else if (g.frozenUntil < simdi + 300) g.frozenUntil = simdi + 300;
    } else if (g.frozenUntil > simdi + 400) g.frozenUntil = simdi + 400;
    goruntuEkle(g, s.x, s.y, ag, sik);
    yeni.push(g);
  }
  for (const g of eski.values()) hayaletGitti(g);
  game.ghosts = yeni;
  if (typeof bossSaldiriIstemciUygula === "function" && !(window.AgSunucu && AgSunucu.bossSaldiriSunucuda && AgSunucu.bossSaldiriSunucuda())) bossSaldiriIstemciUygula(st.bs); // SRV16

  // Düşman mermileri
  const eskiE = new Map();
  const eskiSunucu = []; // SRV10
  for (const p of game.enemyProjectiles) { // SRV10
    if (p.sunucu) { eskiSunucu.push(p); continue; } // SRV10
    eskiE.set(p._idx, p); // SRV10
  } // SRV10
  game.enemyProjectiles = diziyeCevir(st.e).filter((s) => !online.vuranlar.has(s.i)).map((s) => {
    const p = eskiE.get(s.i) || { _idx: s.i };
    p.vx = s.vx; p.vy = s.vy; p.life = 1;
    if (typeof atisIstemciPaket === "function") atisIstemciPaket(p, s); else p.isBoss = !!s.isBoss; // ATS1: isBoss = tür kodu (2.xx parabol, 3 büyü, 4.h top, 5.xx dinamit)
    goruntuEkle(p, s.x, s.y, ag, sik, s.vx, s.vy);
    return p;
  });
  for (const p of eskiSunucu) game.enemyProjectiles.push(p); // SRV10
  if (typeof atisIstemciKalkti === "function" && eskiE.size) { // ATS1: paketten düşen parabol/dinamit/top için yerel iniş, sönme, ufalanma
    const yeniKim = new Set(game.enemyProjectiles.map((q) => q._idx));
    for (const [k, q] of eskiE) if (q.tur && !yeniKim.has(k)) atisIstemciKalkti(q, simdi);
  }

  // Paralar ve güçler (aldıklarım tekrar görünmez)
  const eskiP = new Map();
  for (const p of game.pickups) eskiP.set(p._idx, p);
  game.pickups = diziyeCevir(st.p).filter((s) => !online.alinanlar.has(s.i)).map((s) => {
    let p = eskiP.get(s.i);
    if (!p) p = { _idx: s.i, x: s.x, y: s.y, life: s.kind === "guc" ? 18 : s.kind === "kalp" ? 4 : (s.kind === "esya" || s.kind === "silah" || s.kind === "kostum" || s.kind === "tava" || s.kind === "azirh" || s.kind === "nsilah" || s.kind === "taki") ? 20 : 12 }; // TAV1; AZR1c
    else if (!p.cekiliyor) { p.x = s.x; p.y = s.y; } // mıknatısıma kapılan parayı host geri çekmesin
    p.kind = s.kind; p.value = s.value;
    return p;
  });
}

// İstemci: hayalet durumdan düştü (öldü) — solma izi, parçacık; ben vurduysam yakaladıklarıma sayılır
function hayaletGitti(g) {
  const iz = { type: "ghostFade", x: g.x, y: g.y, size: g.size || 40, hp: 0, maxHp: g.maxHp || 1, isBoss: !!g.isBoss, life: 1, maxLife: 1,
    zirh: typeof zirhKademesi === "function" ? zirhKademesi(g) : 0 }; // ZIR1
  kasirgaSavur(iz, g);
  if (!iz.savrul) olumFirlat(iz, g); // PTL2/BAL2: patlamayla ölen hayaletin izi merkezden dışa fırlar
  if (typeof olumIziHazirla === "function") olumIziHazirla(iz, g); // KAR1: ölüm tonunun girdisi
  if (typeof camOlum === "function") camOlum(iz, g, performance.now(), 250); // CAM1
  game.effects.push(iz);
  if (typeof zirhOlum === "function") zirhOlum(g, iz); // ZIR2
  if (!iz.fir && !iz.cam) spawnDeathParticles(g.x, g.y, g); // CAM1
  if (!iz.fir && !iz.cam && typeof aeOlumPopEkle === "function") aeOlumPopEkle(g); // CAM1
  if (g.isBoss) { showToast(t("👑 BOSS YENİLDİ! Kalan hayaletleri temizle!")); audio.bossDie(); }
  if (iz.cam && iz.camSes && typeof audio.camKir === "function") audio.camKir(g.isBoss ? 0.8 : 1); // CAM1
  const vurus = online.vurduklarim.get(g._idx);
  online.vurduklarim.delete(g._idx);
  if (vurus && performance.now() - vurus < 3000) {
    // Güllü: benim vuruşumla ölen hayalet patlar; hasarı host uygular
    const cp = getActivePower();
    if (!g.isBoss && cp && cp.type === "gul") {
      online.pendingEvents.push({ type: "areaDmg", x: g.x, y: g.y, r: 90, dmg: Math.max(1, game.player.damage), by: online.uid });
    }
    game.totalCaught++;
    pgsHayalet(game.totalCaught);
    if (typeof bulmacaAvSans === "function") bulmacaAvSans(g); // GZD1: konuk da bulmaca bulur (yalnız kurucuda düşüyordu)
    if (!(iz.cam && iz.camSes)) { if (g.fromBoss && typeof audio.minyonOl === "function") audio.minyonOl(); else audio.kill(); } // CAM1: cam sesi çaldıysa kill çalmaz (çift ses yok); BTS1: minyonun tatlı "pof"u
  }
  if (typeof kolOlum === "function") kolOlum(g, !!(vurus && performance.now() - vurus < 3000)); // KOL1: istemcide kart (boss herkese)
  if (typeof gorevOlum === "function") gorevOlum(g, !!(vurus && performance.now() - vurus < 3000)); // GOR1: görev ilerlemesi
}

// --- Host olma / bırakma ---
// İstemcideki hayaletlerde yalnız görüntü var; host olunca yapay zekâ alanları (hız, atış, boss minyonları) kurulur
function hostOl() {
  online.mode = "host";
  durumDinlemeyiBirak();
  const lv = game.level, simdi = performance.now();
  _sonKimlik = Math.max(_sonKimlik, online._sayimKim || 0); // MGR8: eski kurucunun verdiği kimlikler yeniden kullanılmaz
  for (const g of game.ghosts) {
    if (g.sunucu) continue; // SRV8
    g.id = g._idx;
    if (Number.isFinite(g._idx)) _sonKimlik = Math.max(_sonKimlik, g._idx);
    if (!Number.isFinite(g.x) || !Number.isFinite(g.y)) { g.x = game.worldW / 2; g.y = game.worldH / 2; }
    if (!g.speed) {
      if (g.isBoss) {
        Object.assign(g, { r: 44, speed: Math.min(DENGE.bossHizTavan, (38 + lv * 5) * HIZ_ORAN), canShoot: true, fireRate: Math.max(1500, 2600 - (lv - 1) * 80) * bossSeyrekKat(lv), nextShot: simdi + 1500, minionState: "waiting", minionTimer: 5 });
      } else if ((g.size || 40) <= 30) {
        Object.assign(g, { r: 14, speed: Math.min(DENGE.minyonHizTavan, (90 + lv * 5) * HIZ_ORAN), fromBoss: true });
      } else {
        g.r = 22;
        g.speed = (Math.min(DENGE.hayaletHizTavan, (50 + lv * 6) * HIZ_ORAN) + 10 * HIZ_ORAN) * (g.isShooter ? 0.7 : 1);
        if (g.isShooter) Object.assign(g, { canShoot: true, fireRate: 2400, nextShot: simdi + 1500 });
      }
    }
  }
  // DNT-D-D2-1: istemciyken bölge sayaçları ilerlemez; açık köprülerin bölgeleri temiz sayılır, devralınan hayaletlere bölge verilir
  if (typeof yolculukAcik === "function" && yolculukAcik() && Array.isArray(game.kopruAcik) && game.bolgeTemiz && game.bolgeDogan && game.bolgeKota) {
    for (let z = 1; z <= game.kopruAcik.length; z++) if (game.kopruAcik[z - 1]) { game.bolgeTemiz[z] = true; game.bolgeDogan[z] = game.bolgeKota[z] || 0; }
    for (const g of game.ghosts) if (!g.sunucu && !g.isBoss && g.bolge == null && typeof hangiBolge === "function") { const b = hangiBolge(g.x, g.y); if (b >= 1) g.bolge = b; }
  }
  if (typeof elitHostOl === "function") elitHostOl(); // BEC1: elit hayaletlerin yapay zekâ alanları
  if (typeof bossSaldiriHostOl === "function") bossSaldiriHostOl(); // BOS2: boss vuruşlarının kurucu alanları
  for (const p of game.pickups) { p.id = p._idx; if (Number.isFinite(p._idx)) _sonKimlik = Math.max(_sonKimlik, p._idx); }
  for (const p of game.enemyProjectiles) { if (p.sunucu) continue; p.id = p._idx; p.life = 2; if (Number.isFinite(p._idx)) _sonKimlik = Math.max(_sonKimlik, p._idx); } // SRV10
  if (typeof atisHostOl === "function") atisHostOl(); // ATS1: istemcide kurulmuş parabol/top/dinamit kurucu alanlarını alır
  game.spawnTimer = 0;
  game.levelTransitioning = false; // geçişin zamanlayıcısı eski host'taydı; bölüm temizse yeniden başlar
  game.gec1 = null; // istemciyken başlayan kutlama yeni host geçişini bastırmasın
  if (typeof gec1BannerKapat === "function") gec1BannerKapat();
  game._turGeciste = false; game._turJeton = null; // istemcinin Dünya Turu geçişi bırakılır; host akışı yeniden yürütür
  _sonPickupImza = "";
  startEventsListener();
}

function istemciOl() {
  online.mode = "client";
  stopEventsListener();
  game.gec1 = null; // host geçişi istemcide yarıda kalmasın
  if (typeof gec1BannerKapat === "function") gec1BannerKapat();
  istemciDunya();
  durumDinle();
}
function istemciDunya() {
  online._sayimKim = _sonKimlik; // MGR8
  // Kurucuyken yerel yürüyen nesnelerin eski görüntü tamponu geçersiz: ilk durumda yeniden kurulur
  for (const g of game.ghosts) { g._idx = kimlik(g); g._gt = undefined; g._tr = undefined; }
  for (const p of game.pickups) p._idx = kimlik(p);
  for (const p of game.enemyProjectiles) { if (p.sunucu) continue; p._idx = kimlik(p); p._gt = undefined; p._tr = undefined; } // SRV10
  online.durumAkis = null;
  online.sonDurum = performance.now();
}

// --- Tur sonu: herkes hayalet olunca host turu bitirir ---
function herkesOlduMu() {
  if (!online.mode || !game.player || !game.player.dead) return false;
  // KRC2: 20 sn'dir hiç yazmayan (telefonu uyuyan) oyuncu beklenmez, yoksa hayalet kalanlar için tur hiç bitmezdi
  const oda = (online.cachedRoom && online.cachedRoom.players) || {};
  return Object.entries(online.remotePlayers).every(([uid, rp]) => rp.dead || (oda[uid] && !oyuncuTaze(oda[uid], 20000)));
}

async function turuBitir() {
  if (!online.roomId || online.mode !== "host") return;
  const yol = `rooms/${online.roomId}`, govde = { status: "lobby", lastSeen: sunucuZamani() };
  // Dünya Turu odası kalınan ülkeden sürer; tur tamamlandıysa baştan
  if (online.cachedRoom && online.cachedRoom.tur) govde.level = game.turBitti ? 1 : Math.min(game.level, ULKE_SAYISI);
  await rtdb.patch(yol, govde);
  rtdb.put(`${yol}/state`, null);
  rtdb.put(`${yol}/events`, null);
  turMuzigiSondur();
}

// --- Tur sıralaması: herkes kendi yakaladığı hayalete göre (oda kaydındaki av; benimki game.totalCaught) ---
// Eşitlikte sıra paylaşılır (1, 1, 3) ve kimliğe göre dizilir: her cihazda aynı liste. Sayısı gelmeyen oyuncu (eski
// sürüm) sıralamaya girmez, sonda "?" ile. Tur herkes hayalet olduktan 2,5 sn sonra biter: sayılar o an oturmuştur.
function turSiralamasi(oyuncular, benUid, benimAv, benimAd, ayrilanlar) {
  const satirlar = [];
  for (const [uid, p] of Object.entries(oyuncular || {})) {
    if (!p || uid === benUid) continue;
    satirlar.push({ uid, ad: String(p.name || "?"), av: Number.isFinite(p.av) ? p.av : null, ben: false });
  }
  for (const [uid, a] of Object.entries(ayrilanlar || {})) { // AYR1: ayrılan oyuncu sıralamada kalır
    if (!a || uid === benUid || (oyuncular && oyuncular[uid])) continue;
    satirlar.push({ uid, ad: String(a.name || "?"), av: Number.isFinite(a.av) ? a.av : null, ben: false, ayrildi: true });
  }
  const benim = oyuncular && oyuncular[benUid];
  satirlar.push({ uid: benUid, ad: String((benim && benim.name) || benimAd || "?"), av: benimAv, ben: true });
  const deger = (s) => (s.av === null ? -1 : s.av);
  satirlar.sort((a, c) => deger(c) - deger(a) || (a.uid < c.uid ? -1 : a.uid > c.uid ? 1 : 0));
  let onceki = null, sira = 0;
  satirlar.forEach((s, i) => {
    if (s.av === null) { s.sira = null; return; }
    if (s.av !== onceki) { sira = i + 1; onceki = s.av; }
    s.sira = sira;
  });
  return satirlar;
}
// Kupa: birinci (berabereyse hepsi), sayısı bilinen en az 2 oyuncu ve en az 1 hayalet (tek başına kupa toplanmasın)
function kupaSatiri(s, satirlar) {
  return !!s && s.sira === 1 && s.av >= 1 && satirlar.filter((x) => x.sira !== null).length >= 2;
}
function kupaKazandimMi(satirlar) {
  return !!satirlar && kupaSatiri(satirlar.find((s) => s.ben), satirlar);
}
const BIRINCILIK_ODULU = 1000, BIRINCILIK_GUNLUK = 3, BIRINCILIK_EN_AZ_AV = 5;
function yerelGun(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
// AYR1: birincilik ödülü (kullanıcı seçimi "Koşullu"): sayısı bilinen ≥ 2 oyuncu, birinci (beraberlikte her biri) ≥ 5 hayalet, aynı oda bir kez, günde ≤ 3
function birincilikOdulu(satirlar, odaKod, kayit, gun) {
  const k0 = kayit && typeof kayit === "object" ? kayit : {}; const k = { gun: String(k0.gun || ""), adet: Number(k0.adet) || 0, odalar: Array.isArray(k0.odalar) ? k0.odalar.slice(-30) : [] };
  if (k.gun !== gun) { k.gun = gun; k.adet = 0; }
  const ben = (satirlar || []).find((s) => s.ben);
  const bilinen = (satirlar || []).filter((s) => s.sira !== null).length;
  if (!ben || ben.sira !== 1 || !(ben.av >= BIRINCILIK_EN_AZ_AV) || bilinen < 2 || typeof odaKod !== "string" || !odaKod || k.adet >= BIRINCILIK_GUNLUK || k.odalar.includes(odaKod)) return { ver: false, kayit: k };
  k.adet += 1; k.odalar.push(odaKod); if (k.odalar.length > 30) k.odalar = k.odalar.slice(-30);
  return { ver: true, kayit: k };
}
function turSiraYazisi(satirlar, kupa) {
  const ben = (satirlar || []).find((s) => s.ben);
  if (!ben || ben.sira === null || satirlar.filter((s) => s.sira !== null).length < 2) return "";
  if (ben.sira === 1) return kupa ? t("🥇 Turu 1. bitirdin! 🏆 Kupa senin!") : ""; // hepsi 0 hayalet: yazı yok
  if (ben.sira === 2) return t("🥈 Turu 2. bitirdin!");
  if (ben.sira === 3) return t("🥉 Turu 3. bitirdin!");
  return t("🏅 Turu {n}. bitirdin!", { n: ben.sira });
}
// Sonuç ekranındaki sıralama listesi (satirlar null: tek kişilik oyun, liste gizli). Sayısı bilinen oyuncu 2'den azsa
// (kurallar yayınlanmamış ya da ötekiler eski sürüm) sıra yoktur: madalya gösterilmez, yalnız sayılar.
function turSiralamasiniGoster(satirlar) {
  const kutu = document.getElementById("tur-siralama");
  if (!satirlar) { kutu.style.display = "none"; return; }
  const siraVar = satirlar.filter((s) => s.sira !== null).length >= 2;
  const madalya = (sira) => (!siraVar || !sira ? "" : sira === 1 ? "🥇" : sira === 2 ? "🥈" : sira === 3 ? "🥉" : `${sira}.`);
  document.getElementById("tur-siralama-liste").innerHTML = satirlar.map((s) => `<li class="ts-satir${s.ben ? " ben" : ""}">` +
    `<span class="ts-sira">${madalya(s.sira)}</span><bdi class="ts-ad">${escapeHtml(s.ad)}</bdi>` +
    (s.ben ? `<span class="ts-sen">(${escapeHtml(t("Sen"))})</span>` : "") +
    (s.ayrildi ? `<span class="ts-ayr">(${escapeHtml(t("ayrıldı"))})</span>` : "") +
    `<span class="ts-av">${s.av === null ? "?" : `${s.av} 👻`}</span>` +
    (kupaSatiri(s, satirlar) ? `<span class="ts-kupa">🏆</span>` : "") + `</li>`).join("");
  document.getElementById("kupa-sayisi").textContent = t("🏆 Kupaların: {n}", { n: save.kupa || 0 });
  kutu.style.display = "";
}

// Herkeste (host dahil) status "lobby" olunca: ödüller, şampiyon listesi, sonuç ekranı; oda ve lobi sürer
function turSonu() {
  if (!game.running) return;
  const siralama = turSiralamasi((online.cachedRoom && online.cachedRoom.players) || {}, online.uid, game.totalCaught, save.playerName || t("Avcı"), (online.cachedRoom && online.cachedRoom.ayrilanlar) || {});
  stopMpSync();
  ayrilmaKaydiniIptal(); // AYR1: tur bitti, lobide çıkan ayrılan sayılmaz
  sonOdaSil();
  const hostum = online.isHost;
  online.mode = null;
  online.remotePlayers = {};
  hostBeklemeGostergesi(0);
  game.menude = false;
  document.getElementById("screen-pause").classList.remove("active");
  oyunSonu(false, true, false, siralama);
  if (online.roomId) {
    rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { ready: hostum, dead: 0, hp: 3, maxHp: 3, lastSeen: sunucuZamani() });
  }
}

function lobiyeDon() {
  document.getElementById("screen-gameover").classList.remove("active");
  if (!online.roomId) { showScreen("screen-online"); return; }
  showScreen("screen-lobby");
  renderLobby();
}

// Host: istemciden gelen olayı uygula (gi/pi = kimlik)
function hayaletBul(id) {
  if (typeof id !== "number") return null;
  return game.ghosts.find((g) => g.id === id) || null;
}
function applyHostEvent(ev) {
  if (!ev || !ev.type) return;
  if (typeof magaraBireyselIc === "function" && magaraBireyselIc()) return; // MGR8: olay haritaya ait, burada mağaranın dünyası var
  if (ev.type === "hit") {
    const g = hayaletBul(ev.gi);
    if (g) {
      g.hp -= bossHasarSinirla(g, ev.dmg || 1);
      g.uzakVurdu = true; // ölürse host'un yakaladıklarına sayılmaz (vuran oyuncu kendine sayar)
      spawnHitParticles(g.x, g.y);
      // Vuruş sesini vuran oyuncunun cihazı çalar: kurucu da çalsaydı 6 kişilik odada saniyede ~25 kare dalga, olaylar
      // paketlerle geldiği için 2–3'ü aynı anda başlayıp cızırtı yapıyordu (3.14.1)
      if (g.hp <= 0) killGhost(g, game.ghosts.indexOf(g));
    }
  } else if (ev.type === "mermi") {
    // İstemci bir düşman mermisini vurdu ya da mermi ona çarptı: host'ta da biter
    const k = game.enemyProjectiles.findIndex((p) => p.id === ev.gi);
    if (k >= 0 && !(game.enemyProjectiles[k].tur && typeof atisMermiOlayi === "function" && atisMermiOlayi(game.enemyProjectiles[k]))) game.enemyProjectiles.splice(k, 1); // ATS1: top can düşer, dinamit erken patlar
  } else if (ev.type === "pickup") {
    const k = game.pickups.findIndex((p) => p.id === ev.pi);
    if (k >= 0) {
      const p = game.pickups[k];
      game.pickups.splice(k, 1);
      // Değerli toplama: yalnız ilk gelen olay onaylanır, istemci ödülü bu onayla alır
      if (degerliToplama(p.kind)) { // elmas, zümrüt, güç, kalp; SND2: eşya ve silah
        game._alindi.push([ev.pi, String(ev.by || "")]);
        if (game._alindi.length > 20) game._alindi.splice(0, game._alindi.length - 20);
      }
    }
  } else if (ev.type === "sandik") {
    // SND2: istemci sandığın yanında süreyi doldurdu (pi 0-2; 2 ev). İlk geçerli olay açar, ganimet pikabı kurucunun durumuna
    // eklenir (state.p ile herkese gider); aynı sandık için sonraki olaylar yok sayılır
    if (typeof sandikOlayi === "function") sandikOlayi(ev);
  } else if (ev.type === "stun") {
    // İstemcinin köpeği hayaleti sersemletti: host kendi peti gibi dondurur (süre kurallarda izinli "duration" alanında)
    const g = hayaletBul(ev.gi);
    // BEC1: alan dondurma istemciden hayalet başına stun olarak gelir (5 sn); en çok 5 sn. Eski kurucu 3 sn'de keser (zararsız)
    if (g) g.frozenUntil = Math.max(g.frozenUntil || 0, performance.now() + Math.max(0, Math.min(5000, ev.duration || 600)));
  } else if (ev.type === "areaDmg") {
    // {x,y,r,dmg} — bomba
    const r2 = (ev.r || 100) * (ev.r || 100);
    for (let i = game.ghosts.length - 1; i >= 0; i--) {
      const g = game.ghosts[i];
      if (g.cikis > 0) continue; // SLH4: yuvasından belirmekte olan hayalet vurulamaz (mermide olduğu gibi)
      const dx = g.x - (ev.x || 0), dy = g.y - (ev.y || 0);
      if (dx * dx + dy * dy < r2) {
        // BAL1: balon bombası (r = BALON_BOMBA_R) boss'a hasarı tavanlanır (altı bombada toplam ≤ BALON.bossOran × maxHp)
        const balB = typeof BALON_BOMBA_R === "number" && ev.r === BALON_BOMBA_R;
        g.hp -= bossHasarSinirla(g, balB && g.isBoss ? Math.min(ev.dmg || 1, g.maxHp * BALON.bossOran / BALON.bomba) : (ev.dmg || 1));
        g.uzakVurdu = true;
        spawnHitParticles(g.x, g.y);
        if (g.hp <= 0) killGhost(g, i);
      }
    }
    if (typeof BALON_BOMBA_R === "number" && ev.r === BALON_BOMBA_R) hayaletItmeUygula(ev.x || 0, ev.y || 0, BALON_BOMBA_R, "balon"); // BAL1/BAL2: saçılma
    // PTL2: yalnız bomba (r = BOMBA_R) hayaletleri savurur; pet vuruşu (r 90) itmez. Merkez gönderenden en çok MENZIL + 80 px uzak.
    if (ev.r === BOMBA_R) {
      let cx = ev.x || 0, cy = ev.y || 0;
      const rp = online.remotePlayers && online.remotePlayers[ev.by];
      if (rp && Number.isFinite(rp.x) && Number.isFinite(rp.y)) {
        const ddx = cx - rp.x, ddy = cy - rp.y, dd = Math.hypot(ddx, ddy), mx = BOMBA_MENZIL + 80;
        if (dd > mx) { cx = rp.x + ddx / dd * mx; cy = rp.y + ddy / dd * mx; }
      }
      hayaletItmeUygula(cx, cy, BOMBA_R, "bomba");
    }
  } else if (ev.type === "yansit") {
    if (typeof elitYansitOlayi === "function") elitYansitOlayi(ev); // BEC1: aynalı elit mermiyi geri yansıttı
  } else if (ev.type === "freezeAll") {
    const until = performance.now() + (ev.duration || 5000);
    for (const g of game.ghosts) g.frozenUntil = until;
  } else if (ev.type === "rocketShot") {
    // İstemci roket attı — host hayata geçirir. Hedef host'ta ölmüşse en yakın hayalet (300 px içinde) seçilir.
    let hedef = hayaletBul(ev.gi);
    if (!hedef) {
      let enIyi = null, enIyiD2 = 300 * 300;
      for (const g of game.ghosts) {
        const dx = g.x - (ev.x || 0), dy = g.y - (ev.y || 0), d2 = dx * dx + dy * dy;
        if (d2 < enIyiD2) { enIyiD2 = d2; enIyi = g; }
      }
      hedef = enIyi;
    }
    if (hedef) {
      const dxr = hedef.x - (ev.x || 0), dyr = hedef.y - (ev.y || 0);
      const dist = Math.hypot(dxr, dyr) || 1;
      const sp = 720;
      game.effects.push({
        type: "rocket",
        x: ev.x, y: ev.y,
        vx: (dxr / dist) * sp,
        vy: (dyr / dist) * sp,
        target: hedef,
        damage: 25,
        life: dist / sp + 0.5,
        uzak: true,
      });
    } else {
      // Hedef yok: yalnız olay noktasındaki çarpma hasarı (yakında hayalet yoksa hiçbir şey olmaz)
      const sr = 110, sr2 = sr * sr;
      for (let i = game.ghosts.length - 1; i >= 0; i--) {
        const g = game.ghosts[i];
        const dx = g.x - (ev.x || 0), dy = g.y - (ev.y || 0);
        if (dx * dx + dy * dy < sr2) {
          g.hp -= bossHasarSinirla(g, 12);
          g.uzakVurdu = true;
          spawnHitParticles(g.x, g.y);
          if (g.hp <= 0) killGhost(g, i);
        }
      }
    }
  }
}

// OYN1 (kullanıcı, 6 Aralık 2026 çevrimiçi deneme: "oyunda ağırlaşmalar oluyor, ekranda harita aniden yükleniyor"): istemci yeni
// bölümü Firebase iletisinin içinde TEK SEFERDE ve ısıtmasız kuruyordu (duvarlar, zemin); kurucu aynı işi nextLevelAdim ile karelere
// bölüp zemin parçalarını, desenini ve 3D avcıları önden pişiriyordu. İstemcide ilk kareler zemin parçası/duvar tuvali kurarken
// takılıyor, harita parça parça beliriyordu. Artık istemci de aynı adımlarla (parcaliCalistir, kare başına ≤10 ms) ve ısıtmayla kurar.
function clientApplyLevel(newLevel) { // eşzamanlı sarmalayıcı (sınamalar)
  const g = clientApplyLevelAdim(newLevel);
  while (!g.next().done);
}
function clientApplyLevelParcali(newLevel) {
  // başka türlü bir yükleme sürüyorsa eşzamanlı kurulur (eski yol); süren istemci bölüm kurulumunun yerini yenisi alır
  if (game._yukle && !game._istemciBolumYukle) { clientApplyLevel(newLevel); return; }
  game._yukle = true; game._yukleOlcum = null; game._istemciBolumYukle = true;
  game.level = newLevel; // sonraki durum iletisi (ilk adımdan önce gelebilir) aynı bölümü yeniden başlatmasın
  parcaliCalistir(clientApplyLevelAdim(newLevel), () => { game._istemciBolumYukle = false; });
}
function* clientApplyLevelAdim(newLevel) {
  game.level = newLevel;
  if (typeof ilkGoruntuBasla === "function") ilkGoruntuBasla(false); // ILK1
  game.levelTimer = 0;
  game.ghostsCaught = 0;
  if (typeof totemBolumSifirla === "function") totemBolumSifirla(); // DNT-C-7: istemcide de eski bölümün totemleri silinir
  yield;
  // Engeller bölüme bağlı ve dünya merkezine göre kurulur: herkeste aynı harita
  yield* buildWallsAdim();
  buildWaters();
  buildHazards();
  yield;
  // Yolculuk: yeni bölümde herkes (hayalet olanlar dahil) başlangıçtan başlar
  if (typeof yolculukAcik === "function" && yolculukAcik() && typeof yolculukBaslangic === "function" && game.player) {
    const b = yolculukBaslangic();
    game.player.x = b.x; game.player.y = b.y;
  }
  petKur(); // yanına alınan pet (pet.js): baygın pet yeni bölüme tam canla başlar
  havaKur(); // yarasalar ve fırtına bulutu (hava.js)
  if (typeof aracKur === "function") aracKur(); // ARC1: çevrimiçi bölüm değişiminde tank sıfırlanır (çevrimdışıysa ~%25 çıkar)
  ensurePlayerSafe();
  kameraAniKonumla();
  yield;
  if (typeof zeminKatmaniKurAdim === "function") yield* zeminKatmaniKurAdim(); else if (typeof zeminKatmaniKur === "function") zeminKatmaniKur();
  yenidenDog();
  yield;
  yield* ilkCizimIsitAdim(); // OYN1: görünür zemin parçaları, zemin deseni, 3D avcılar (uzak oyuncular dahil) önden
  yield* avciTamIsitAdim(); // ONY1: kalan avcı duruşları da yükleme sırasında pişer (oyun ortasında pişirme olmasın)
  bolumBildir();
  // Çevrimiçi istemci: kutlama gördüyse yeni bölümde başlık kartı (perde yok)
  if (game.gec1 && game.gec1.istemci) {
    const now = performance.now();
    gec1BannerKapat(); // TTR2: kutlama bitmeden yeni bölüm gelirse "Bölüm N tamam!" kutusu bölüm boyunca kalmasın
    game.gec1.asama = "kart"; game.gec1.wipeBas = now - 600; game.gec1.kartBas = now;
    game.gec1.n = game.level; game.gec1.baslik = t("Bölüm {n}", { n: game.level }); game.gec1.tema = getTheme().name;
  }
  if (typeof hikayeBolumBasladi === "function") hikayeBolumBasladi(); // hikâye: istemcide hatıra (sahne yok)
}

// Çevrimiçi oyunda hayalet olan oyuncu yeni bölümde doğar
function yenidenDog() {
  if (!game.player || !game.player.dead) return;
  game.player.dead = false;
  game.player.hp = game.player.maxHp;
  game.player.invuln = 2;
  turDirilTeklifi();
  showToast(t("💖 Yeniden doğdun!"));
  audio.heart();
}

// Oyun yarıda bırakılınca (odadan çıkma, oda kapanması) o ana kadarki kazançlar kaydedilir
function flushOnlineRewards() {
  if (game.runPara)   save.para   += game.runPara;
  if (game.runElmas)  save.elmas  += game.runElmas;
  if (game.runZumrut) save.zumrut += game.runZumrut;
  if (!game.dunyaTuru && game.baslangicBolum === 1 && game.level > save.highestLevel) save.highestLevel = game.level;
  game.runPara = 0; game.runElmas = 0; game.runZumrut = 0;
  persistSave();
}

// --- Oyun içi çevrimiçi yardımcılar ---
// İstemci: hayalete hasarı host'a bildirir; hayalet 3 sn içinde ölürse yakaladıklarıma sayılır
// GZD2: konuğun Ejder Nefesi yanığı. Hayalet döngüsü yalnız kurucuda çalışır; konuğun yaktığı hayalet 1,5 sn boyunca 0,5 sn'de bir
// 1 hasarı vuruş olarak kurucuya/sunucuya yollar (eskiden konukta yanık hiç işlemiyordu).
function konukYanikGuncelle(now, dt) {
  for (const g of game.ghosts) {
    if (!g._benYaktim) continue;
    if (!(g.burnUntil > now)) { g._benYaktim = false; continue; }
    if (Math.random() < dt * 12) game.particles.push({ x: g.x + (Math.random() - 0.5) * g.r, y: g.y + (Math.random() - 0.5) * g.r, vx: 0, vy: -40, life: 0.35, color: Math.random() < 0.5 ? "#fb923c" : "#fde047" });
    if (now >= (g.burnNext || 0)) { g.burnNext = now + 500; uzaktanVur(g, 1); }
  }
}

function uzaktanVur(g, dmg) {
  if (g.sunucu) { if (window.AgSunucu && AgSunucu.vurus) AgSunucu.vurus(g, g.isBoss && typeof bossHasarSinirla === "function" ? bossHasarSinirla(g, dmg) : dmg); return; } // SRV15
  if (typeof g._idx !== "number") return;
  online.pendingEvents.push({ type: "hit", gi: g._idx, dmg, by: online.uid });
  online.vurduklarim.set(g._idx, performance.now());
}

// İstemci: düşman mermisi bana çarptı ya da onu vurdum; host'tan tekrar gelmesin, host'ta da bitsin
function mermiBitti(p) {
  if (p.sunucu) { if (window.AgSunucu && AgSunucu.dmermiVur) AgSunucu.dmermiVur(p); return; } // SRV10
  if (typeof p._idx !== "number") return;
  online.vuranlar.add(p._idx);
  online.pendingEvents.push({ type: "mermi", gi: p._idx, by: online.uid });
}

// GUC1: öbür oyuncunun gc bitleri → yerelde görsel durum. Bit 0 (karakter gücü): 0→1'de rp.guc (aura için; bağlantısı
// kopan oyuncuda halka takılı kalmasın diye süre + 1 sn üst sınır) ve bir kez patlama; 1→0'da aura kendi sönümüyle
// (300 ms) kapanır. Bit 1 (kasırga): rp.kasirgaUntil aynı desenle; açılınca kasırganın tam süresi, kapanınca şimdi
function uzakGucGuncelle(rp, np, gc, simdi) {
  const guc = (gc & 1) === 1, kas = (gc & 2) === 2;
  if (guc && !rp.gcGuc) {
    const sure = (CHAR_POWERS[rp.charKey] || CHAR_POWERS.kinkin).duration || 15000;
    rp.guc = { type: rp.charKey || "kinkin", expires: simdi + sure * 1.5 + 1000 }; // YSG2: arkadaşın süresi en çok %50 uzun; bitişini kendi biti kapatır
    const yer = Number.isFinite(rp.x) ? rp : (Number.isFinite(np.x) && Number.isFinite(np.y) ? np : null); // ilk kayıtta ara değerleme henüz yok
    if (yer && typeof aeGucPatlama === "function") aeGucPatlama(rp.guc.type, yer);
  } else if (!guc && rp.gcGuc && rp.guc) rp.guc.expires = simdi + 300;
  rp.gcGuc = guc;
  if (kas && !rp.gcKas) rp.kasirgaUntil = simdi + YETENEK_SURE.kasirga * 1.5; // YSG2
  else if (!kas && rp.gcKas) rp.kasirgaUntil = simdi;
  rp.gcKas = kas;
  // PTL2: bit 2 (bomba havada) ve bit 3 (füze attı) yükselen kenarda yerel görsel: hedef izleyende hesaplanır (birkaç on px sapabilir);
  // hasar ve itme yok. Füzeyi host zaten kendi oynatır (rocketShot), orada yinelenmez.
  const bom = (gc & 4) === 4, rok = (gc & 8) === 8;
  if ((bom && !rp.gcBomba) || (rok && !rp.gcRoket)) {
    const yer = typeof magaraIcinde === "function" && magaraIcinde() ? null : Number.isFinite(rp.x) ? rp : (Number.isFinite(np.x) && Number.isFinite(np.y) ? np : null); // MGR8: mağaradayken haritadaki bomba görünmez
    if (yer && bom && !rp.gcBomba) bombaAt(yer.x, yer.y, typeof np.facing === "number" ? np.facing : rp.facing, true);
    if (yer && rok && !rp.gcRoket && online.mode !== "host") roketGorselBasla(yer.x, yer.y);
  }
  rp.gcBomba = bom; rp.gcRoket = rok;
}

// Uzaktaki oyuncuların kayıtları (ara değerleme tamponuyla)
function uzakOyunculariGuncelle(players) {
  const simdi = performance.now();
  const yeni = {};
  for (const [uid, np] of Object.entries(players || {})) {
    if (uid === online.uid || !np) continue;
    const rp = online.remotePlayers[uid] || {};
    rp.uid = uid; // SRV6
    rp.name = np.name;
    rp.charKey = np.charKey;
    rp.sv = Number(np.sv) || 0; // MGR6: oyuncu sürümü (çevrimiçi mağara için ≥ 6)
    rp.costumeIdx = np.costumeIdx || 0;
    rp.gun = typeof np.gn === "string" && GUNS[np.gn] ? np.gn : ""; // DNG5: envanter silahı (eski sürüm/kural: alan yok → "")
    rp.totemler = totemAyristir(np.tt, rp.totemler, simdi); // TOT4: öbür oyuncunun totemleri (eski sürüm/kural: alan yok → [])
    if (typeof np.nr === "number" && typeof naraUzakGeldi === "function") naraUzakGeldi(uid, rp, np.nr); // NARA-AG: öbür oyuncunun karakter sözü
    if (typeof np.tv === "number") tavaUzakGeldi(rp, np.tv); // TAV-AG: öbür oyuncunun tava sallaması
    if (typeof gizliUzakGeldi === "function") gizliUzakGeldi(uid, rp, np.gh); // GZH1: gizli hayalet
    if (typeof htpUzakGeldi === "function") htpUzakGeldi(uid, np.gh); // HTP2: Hayalet Topu maçı
    if (typeof efektUzakGeldi === "function") efektUzakGeldi(rp, np.fx, np.bl); // FXA1
    if (typeof emojiUzakGeldi === "function") emojiUzakGeldi(uid, np.name, np.em); // EMJ1: emojili kısa mesaj
    if (typeof gorevUzakAv === "function") gorevUzakAv(uid, np.av); // GOR1: takım görevi (avcıların yakaladığı toplam)
    if (typeof susUzakGeldi === "function") susUzakGeldi(rp, np.sb); // AVS2: arkadaşın izi, halesi ve binik olduğu kule
    rp.hp = typeof np.hp === "number" ? np.hp : 3;
    rp.maxHp = np.maxHp || 3;
    rp.dead = !!np.dead;
    rp.invisible = !!np.invisible;
    rp.magarada = oyuncuMagarada(np); // MGR8: çizilmez, hedef olmaz
    uzakGucGuncelle(rp, np, typeof np.gc === "number" ? np.gc : 0, simdi); // GUC1: etkin güç (eski sürümde alan yok: 0)
    // 3.15.0: pet, çalıda saklanma ve timsahlar (pet.js, cali.js, timsah.js)
    rp.gizli = !!np.gz;
    rp.pet = typeof np.pet === "string" && PETLER[np.pet] ? np.pet : "";
    // Pet de sahibiyle aynı gecikmeyle ara değerlenir (eskiden sahibinden 110-350 ms önde koşuyordu)
    if (!rp.magarada && typeof np.px === "number" && typeof np.py === "number" && (np.px !== rp.spx || np.py !== rp.spy)) {
      rp.spx = np.px; rp.spy = np.py;
      goruntuEkle(rp._petG || (rp._petG = {}), np.px, np.py, agSaati() - (rp.akis ? rp.akis.gec : 0));
      if (!Number.isFinite(rp.petHx)) { rp.petHx = np.px; rp.petHy = np.py; }
    }
    if (typeof np.tm === "string" && np.tm !== rp.tmMetin) { rp.tmMetin = np.tm; rp.timsahlar = uzakTimsahlariAl(np.tm); }
    let ag = 0;
    const magHareket = rp.magarada && (np.px !== rp.smx || np.py !== rp.smy); // MGR9
    rp.smx = rp.magarada ? np.px : undefined; rp.smy = rp.magarada ? np.py : undefined;
    if (typeof np.x === "number" && typeof np.y === "number" && (np.x !== rp.sx || np.y !== rp.sy || np.walk !== rp.sw || magHareket)) {
      const duruyordu = !rp.sw;
      rp.sx = np.x; rp.sy = np.y; rp.sw = np.walk;
      const akis = rp.akis || (rp.akis = akisYeni());
      // Gönderim anı: konumla aynı yazımdaki lastSeen; eski sürümde (3.22.1 ve öncesi) 5 sn'de bir değişir, geliş anı kullanılır
      ag = akisGeldi(akis, agSaati(), np.lastSeen !== rp.sls ? np.lastSeen : undefined);
      rp.sls = np.lastSeen;
      // walk 0: gönderen duruyor, hızı sıfır (son yerinde ileri kestirilmez; eskiden duran oyuncu son hızıyla 160 ms'lik
      // yol daha gidip orada kalıyor, yeniden yürüyünce geri çekiliyordu)
      const durdu = !(np.walk > 0) ? 0 : undefined;
      goruntuEkle(rp, np.x, np.y, ag, akis.sik, durdu, durdu, duruyordu);
    }
    // Bakış yönü konumla aynı zaman çizgisinde tutulur (uzakDurus gecikmeli uygular)
    if (typeof np.facing === "number" && np.facing !== rp.sf) {
      rp.sf = np.facing;
      const y = rp._yon || (rp._yon = []);
      y.push({ t: ag || (agSaati() - (rp.akis ? rp.akis.gec : 0)), a: np.facing });
      if (y.length > 12) y.shift();
    }
    if (typeof magaraArkadasGeldi === "function") magaraArkadasGeldi(uid, rp, np, ag); // MGR9: aynı mağaradaki arkadaşın yeri
    yeni[uid] = rp;
  }
  online.remotePlayers = yeni;
}

// GUC1: güç açıkken uzak oyuncunun görsel atış deseni, yerel fireProjectile ile aynı (kornet 3'lü, beti 5'li, silsen 8 yön)
const UZAK_TEK_ATIS = [0];
const UZAK_GUC_DESEN = {
  kornet: [-0.22, 0, 0.22],
  beti: [-0.5, -0.25, 0, 0.25, 0.5],
  silsen: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4),
};

// Uzaktaki oyuncuların atışları yalnız görüntüdür (hasarı kendi cihazları host'a bildirir): en yakın hayalete
// karakterinin atış aralığıyla mermi uçar, silahı kalkar — arkadaşın savaştığı görülür
let _uzakAtisSesSon = 0; // SLS7: son öbür-oyuncu atış sesi zamanı
function uzaktakiAtislar(dt, simdi) {
  for (const [uid, rp] of Object.entries(online.remotePlayers)) {
    if (!rp || rp.dead || rp.magarada || typeof rp.x !== "number") { if (rp) rp.aimRaise = 0; continue; }
    const c = CHARACTERS[rp.charKey] || CHARACTERS.kinkin;
    let hedef = null, en = rp.atisMz > 0 ? rp.atisMz + 20 : c.baseRange * 1.25; // MZA1: öbür oyuncunun gerçek erişimi (+20: konum gecikmesi payı)
    for (const g of game.ghosts) {
      const d = Math.hypot(g.x - rp.x, g.y - rp.y);
      if (d < en && atisYoluAcik(rp.x, rp.y, g)) { en = d; hedef = g; } // ENG1
    }
    rp.aimRaise = hedef ? Math.min(1, (rp.aimRaise || 0) + dt * 6) : Math.max(0, (rp.aimRaise || 0) - dt * 4);
    // 3D karelerin bakış yönü (yerel hesaplanır, ağa gitmez): hedef varsa hedefe bak; yoksa yürüme yönü,
    // yalnız belirgin yatay hareketle değişir (|cos| > 0.2), dururken son yön korunur
    if (hedef) rp.bakisSol = hedef.x < rp.x;
    else if (Math.abs(Math.cos(rp.facing || 0)) > 0.2) rp.bakisSol = Math.cos(rp.facing || 0) < 0;
    // 3D model dönüşü: hedefe, yoksa yürüme yönüne; veri yoksa bakisSol → ±π/2
    if (hedef) rp.aci3d = Math.atan2(hedef.x - rp.x, hedef.y - rp.y);
    else if ((rp.yurume || 0) > 0 && typeof rp.facing === "number") rp.aci3d = Math.atan2(Math.cos(rp.facing), Math.sin(rp.facing));
    else if (typeof rp.aci3d !== "number") rp.aci3d = rp.bakisSol ? -Math.PI / 2 : Math.PI / 2;
    rp.recoil = Math.max(0, (rp.recoil || 0) - dt * 6);
    const gucAcik = !!(rp.gcGuc && rp.guc && simdi < rp.guc.expires);
    const ugun = GUNS[rp.gun]; // DNG5: elindeki envanter silahı (görünüş: hız, desen, mermi biçimi; hasar yok)
    // Ponko gücü ve silah hızı yereldeki gibi toplanır: 1 + (DENGE.gucAtis - 1) + (1 / delayMul - 1) (SLH4, DNG5)
    const uHiz = 1 + (gucAcik && rp.charKey === "ponko" ? DENGE.gucAtis - 1 : 0) + (ugun ? 1 / ugun.delayMul - 1 : 0);
    const aralik = tepmeAtisAyari(rp.gun || "", Math.max(60, (rp.atisAh > 0 ? rp.atisAh : c.baseFireDelay) / uHiz)).aralik; // MZA1: geliştirilmiş atış hızı // TPM3: yereldeki gibi tepme döngüsünden hızlı değil
    if (hedef && simdi - (rp.sonAtis || 0) >= aralik) {
      rp.sonAtis = simdi;
      rp.recoil = 1;
      // NML1: görsel mermi öbür oyuncunun görünen namlu ucundan çıkar (ağdan yeni alan gelmez; yerelde hesaplanır)
      const mz = namluYolKontrol(rp.x, rp.y, namluDuvarKontrol(rp.x, rp.y, atisNoktasi({
        kimlik: uid, charKey: rp.charKey || "kinkin", costumeIdx: rp.costumeIdx || 0, gunKey: rp.gun || "", size: 70,
        x: rp.x, y: rp.y, aci3d: Math.atan2(hedef.x - rp.x, hedef.y - rp.y), bakisSol: hedef.x < rp.x, walk: rp.yurume || 0,
      })), hedef);
      const a0 = Math.hypot(hedef.x - mz.x, hedef.y - mz.y) > 24 ? Math.atan2(hedef.y - mz.y, hedef.x - mz.x) : Math.atan2(hedef.y - rp.y, hedef.x - rp.x); // NML2
      const gucDesen = gucAcik && UZAK_GUC_DESEN[rp.charKey];
      // ATS2: öbür oyuncunun atışı da karakterine özel görünür (desen karakter anahtarından türer; ağdan alan gelmez, hasar yok)
      // DNG5: silahlıysa yereldeki gibi silahın deseni (saçma yelpazesi, ikiz namlu) ve mermi biçimi
      const uzakListe = gucDesen || ugun ? null : atisDeseni(rp.charKey);
      const uHizPx = ugun ? ugun.speed : 480;
      for (const off of (gucDesen || UZAK_TEK_ATIS)) for (const goff of ((ugun && ugun.spread) || UZAK_TEK_ATIS)) {
        for (const e of (ugun && ugun.twin ? ATIS_IKIZ : (uzakListe || ATIS_TEK))) {
          const a = a0 + off + goff + e.aci;
          game.projectiles.push({
            x: mz.x - Math.sin(a) * e.yan, y: mz.y + Math.cos(a) * e.yan, yeni: true, vx: Math.cos(a) * uHizPx, vy: Math.sin(a) * uHizPx,
            life: ugun && ugun.life ? ugun.life : Math.min(1.5, en / uHizPx + 0.15), dmg: 0, charKey: rp.charKey, gorsel: true,
            gun: rp.gun || undefined,
            k: e.olcek !== 1 ? e.olcek : undefined, dalga: uzakListe ? atisDalga(rp.charKey, (rp.sonAtis | 0) >> 8) : undefined,
          });
          if (ugun && ugun.prv) pervaneKur(game.projectiles[game.projectiles.length - 1], hedef, uid); // BMR1: aynı yol, yalnız görüntü
        }
      }
      // SLS7: öbür oyuncunun atışı duyulsun (konum kazancıyla, en az 90 ms aralıkla)
      if (typeof audio !== "undefined" && audio && typeof audio.konumSesi === "function" && typeof audio.fire === "function") {
        const konum = audio.konumSesi(rp.x, rp.y);
        const k = konum ? konum.kazanc : 0;
        if (k > 0 && simdi - _uzakAtisSesSon >= 90) {
          audio.fire(rp.gun || rp.charKey, Math.max(0.05, Math.min(0.95, k * 0.6)));
          _uzakAtisSesSon = simdi;
        }
      }
    }
  }
}

// TTR4 (30 Ara 2026): interneti kopan oyuncu 18 sn "bağlı" görünüp habersiz tek başına oynuyordu. Tarayıcı çevrimdışıysa hemen, değilse
// yazımlarım 4 sn onaysız kalınca kopuk sayılır (yalnız oyunun aktığı süre sayılır: takılan telefonda yanlış uyarı çıkmasın).
const AG_KESIK_MS = 4000, _agKesik = { son: 0, sure: 0 };
function agKesikIzle(simdi) {
  const dt = Math.min(300, Math.max(0, simdi - _agKesik.son)); _agKesik.son = simdi;
  if (_mpYolda > 0) _agKesik.sure += dt; else _agKesik.sure = 0;
}
function agKesikMi() { return !!online.mode && ((typeof navigator !== "undefined" && navigator.onLine === false) || _agKesik.sure > AG_KESIK_MS); }

// İstemci: host'tan bir süredir görüntü gelmiyorsa uyarı; kendi bağlantım koptuysa kurucu da ben de olsam o yazar
let _beklemeAcik = "";
function hostBeklemeGostergesi(simdi) {
  if (typeof magaraYerelMi === "function" && magaraYerelMi()) return; // MGR8: magaraKare gerçek oda durumuyla çağırır
  const canli = Math.max(online.sonDurum || 0, online.kurucuNabiz || 0); // NBZ1: durum ya da kurucunun kendi kaydı
  if (simdi) agKesikIzle(simdi); else _agKesik.sure = 0; // 0: odadan çıkıldı
  const acik = !game.running || !online.mode ? "" : agKesikMi() ? "ag" : online.mode === "client" && simdi - canli > HOST_BEKLEME_MS ? "host" : "";
  if (acik === _beklemeAcik) return;
  _beklemeAcik = acik;
  const el = document.getElementById("bekleme");
  if (!el) return;
  if (acik) el.textContent = acik === "ag" ? t("📡 Bağlantı koptu, yeniden bağlanılıyor…") : t("⏳ Host bekleniyor…");
  el.classList.toggle("acik", !!acik);
}

// HUD'daki takım listesi: her oyuncunun adı ve canı (300 ms'de bir)
let _takimZamani = 0;
function takimCiz(simdi) {
  const el = document.getElementById("takim");
  if (!el) return;
  if (typeof magaraYerelMi === "function" && magaraYerelMi()) return; // MGR8
  if (!online.mode) { if (el.innerHTML) el.innerHTML = ""; return; }
  if (simdi - _takimZamani < 300) return;
  _takimZamani = simdi;
  const hostUid = online.cachedRoom && online.cachedRoom.hostUid;
  // Canlar #lives gibi ChatGPT kalp resmiyle (boş can aynı resmin sönük hâli); resim yoksa emoji yedek (KLP1)
  const kalp = typeof gorsel === "function" ? gorsel("kalp") : null;
  const satir = (ad, hp, maxHp, olu, host, mag) => { // mag: MGR8, mağaradaki oyuncu
    const dolu = Math.max(0, Math.min(hp, maxHp)), bos = Math.max(0, maxHp - dolu);
    const can = olu ? "👻"
      : kalp ? `<img class="can-kalp" src="${kalp.src}" alt="" draggable="false">`.repeat(dolu)
        + `<img class="can-kalp bos" src="${kalp.src}" alt="" draggable="false">`.repeat(bos)
      : "❤️".repeat(dolu) + "🖤".repeat(bos);
    const etiket = !olu && kalp ? ` role="img" aria-label="${dolu}/${maxHp}"` : "";
    return { olu: !!olu, ad: `${host ? "👑 " : ""}${mag ? "🕳️ " : ""}${String(ad || "?").slice(0, 10)}`, dolu, kalpSay: !olu && kalp ? dolu + bos : 0, etiket: `${dolu}/${maxHp}`,
      html: `<bdi>${host ? "👑 " : ""}${mag ? "🕳️ " : ""}${escapeHtml(String(ad || "?").slice(0, 10))}</bdi> <span${etiket}>${can}</span>` };
  };
  const satirlar = [satir(save.playerName || t("Avcı"), game.player.hp, game.player.maxHp, game.player.dead, hostUid === online.uid, typeof magaraBireyselIc === "function" && magaraBireyselIc())];
  for (const [uid, rp] of Object.entries(online.remotePlayers)) satirlar.push(satir(rp.name, rp.hp, rp.maxHp, rp.dead, uid === hostUid, rp.magarada));
  // KLP2: yalnız değişen satıra dokunulur, kalp resimleri yerinde kalır. Liste 300 ms'de bir baştan yazılıyordu; bir bilgisayarda kalpler ara ara görünmüyordu, olası neden yeni <img>'lerin geç çizilmesi.
  while (el.children.length > satirlar.length) el.lastElementChild.remove();
  satirlar.forEach((s, i) => {
    let d = el.children[i];
    if (!d) { d = document.createElement("div"); el.appendChild(d); }
    const sinif = s.olu ? "takim-oyuncu olu" : "takim-oyuncu";
    if (d.className !== sinif) d.className = sinif;
    if (d._html === s.html) return;
    d._html = s.html;
    const resimler = d.querySelectorAll("img.can-kalp");
    if (!s.kalpSay || resimler.length !== s.kalpSay || resimler[0].src !== kalp.src) { d.innerHTML = s.html; return; }
    d.querySelector("bdi").textContent = s.ad;
    d.querySelector("span").setAttribute("aria-label", s.etiket);
    resimler.forEach((k, j) => k.classList.toggle("bos", j >= s.dolu));
  });
}

function maybeShowUpdateNotes() {
  let last;
  try { last = localStorage.getItem(VERSION_KEY); } catch (e) { return; }
  if (last === APP_VERSION) return;
  // Hiç oynamamış yeni kullanıcıya patch notes gösterme
  const hasSave = (() => { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } })();
  if (last === null && !hasSave) {
    try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (e) {}
    return;
  }
  showUpdateModal(APP_VERSION, UPDATE_NOTES[APP_VERSION] || []);
}

function showUpdateModal(version, notes) {
  let modal = document.getElementById("screen-update");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "screen-update";
    modal.className = "screen modal";
    document.body.appendChild(modal);
  }
  const list = notes.length
    ? `<ul class="update-notes">${notes.map((n) => `<li>${n}</li>`).join("")}</ul>`
    : `<p>${t("Yeni sürüm yüklendi.")}</p>`;
  modal.innerHTML = `
    <div class="modal-content">
      <h2>${t("🎉 Güncelleme v{surum}", { surum: version })}</h2>
      ${list}
      <button class="btn btn-big" onclick="dismissUpdateModal()">${t("Tamam ▶")}</button>
    </div>
  `;
  modal.classList.add("active");
}

function dismissUpdateModal() {
  try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (e) {}
  const modal = document.getElementById("screen-update");
  if (modal) modal.classList.remove("active");
}

function openCharacters() {
  showScreen("screen-characters");
  refreshCharacters();
}

function openShop() {
  showScreen("screen-shop");
  showShopTab("upgrades");
}

// ====== HESAP / İSİM ======
function welcomeContinue() {
  if (!save.playerName) openName(false);
  else goToMenu();
}

function openName(fromMenu) {
  showScreen("screen-name");
  const inp = document.getElementById("name-input");
  inp.value = save.playerName || "";
  inp.dataset.fromMenu = fromMenu ? "1" : "0";
  // İsim değişikliği maliyet ipucu (sadece zaten ismi varken)
  const hint = document.getElementById("name-cost-hint");
  const promptEl = document.getElementById("name-prompt");
  const zumLbl = document.getElementById("name-zumrut");
  if (save.playerName) {
    if (hint) hint.style.display = "";
    if (zumLbl) zumLbl.textContent = String(save.zumrut || 0);
    if (promptEl) promptEl.innerHTML = t("Yeni avcı adın ne olsun?");
  } else {
    if (hint) hint.style.display = "none";
    if (promptEl) promptEl.innerHTML = t("Avcımızın adı ne olsun?");
  }
  setTimeout(() => inp.focus(), 100);
}

function submitName() {
  const inp = document.getElementById("name-input");
  let name = (inp.value || "").trim();
  if (!name) { showToast(t("Bir isim yaz!")); return; }
  if (name.length > 14) name = name.slice(0, 14);
  const oldName = save.playerName || "";
  const isChange = oldName && oldName !== name;
  const NAME_CHANGE_COST = 50;
  if (isChange) {
    if ((save.zumrut || 0) < NAME_CHANGE_COST) {
      showToast(t("💚 {n} zümrüt gerekli (sende {var})", { n: NAME_CHANGE_COST, var: save.zumrut || 0 }));
      return;
    }
    save.zumrut -= NAME_CHANGE_COST;
  }
  save.playerName = name;
  persistSave();
  sosyalAdGuncelle(); // arkadaş kodundaki ve çevrimiçi durumdaki ad (arkadaslar.js)
  if (isChange) {
    showToast(t("✏️ İsim değişti: {ad} (−{n}💚)", { ad: name, n: NAME_CHANGE_COST }));
    renameInLeaderboard(oldName, name);
  } else {
    showToast(t("Hoş geldin, {ad}!", { ad: name }));
  }
  goToMenu();
}

async function renameInLeaderboard(oldName, newName) {
  // 1) Yerel şampiyon listesi
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      let changed = false;
      for (const e of list) {
        if (e && e.name === oldName) { e.name = newName; changed = true; }
      }
      if (changed) localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list));
    }
  } catch (_) {}
  // 2) Online (Firestore): bu oyuncunun (uid) eski adlı skorlarının name alanını güncelle. Kural yalnız kendi
  //    uid'li skorun adını değiştirmeye izin verir; 3.10.2'den önceki uid'siz skorlar eski adla kalır.
  try {
    const oturum = await firestoreOturum();
    if (!oturum.uid) return;
    const query = {
      structuredQuery: {
        from: [{ collectionId: FIREBASE.collection }],
        where: {
          fieldFilter: {
            field: { fieldPath: "uid" },
            op: "EQUAL",
            value: { stringValue: oturum.uid },
          },
        },
        limit: 200,
      },
    };
    const res = await fetch(`${FIRESTORE_BASE}:runQuery?key=${FIREBASE.apiKey}`, {
      method: "POST",
      headers: oturum.headers,
      body: JSON.stringify(query),
    });
    if (!res.ok) return;
    const data = await res.json();
    const docs = (data || []).filter((d) => d.document && d.document.fields && d.document.fields.name
      && d.document.fields.name.stringValue === oldName);
    for (const d of docs) {
      const docUrl = `https://firestore.googleapis.com/v1/${d.document.name}?updateMask.fieldPaths=name&key=${FIREBASE.apiKey}`;
      try {
        await fetch(docUrl, {
          method: "PATCH",
          headers: oturum.headers,
          body: JSON.stringify({ fields: { name: { stringValue: newName } } }),
        });
      } catch (_) { /* tek tek hata yutulur */ }
    }
  } catch (_) { /* sessizce geç */ }
}

// ====== ŞAMPİYON LİSTESİ ======
function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) { return []; }
}

function saveLeaderboard(list) {
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list));
}

function scoreFor(entry) {
  return entry.level * 1000 + entry.ghosts * 10 + entry.para;
}

function addLeaderboardEntry(entry) {
  const list = loadLeaderboard();
  // Aynı isim varsa onu güncelle (en son kayıt kalsın)
  const existingIdx = list.findIndex((e) => e.name === entry.name);
  if (existingIdx >= 0) list[existingIdx] = entry;
  else list.push(entry);
  list.sort((a, b) => scoreFor(b) - scoreFor(a));
  const trimmed = list.slice(0, LEADERBOARD_MAX);
  saveLeaderboard(trimmed);
  return trimmed.findIndex((e) => e === entry);
}

function openLeaderboard() {
  document.getElementById("screen-pause").classList.remove("active");
  document.getElementById("screen-gameover").classList.remove("active");
  showScreen("screen-leaderboard");
  refreshLeaderboard();
}

let leaderboardSource = "online"; // "online" | "local"

function setLeaderboardSource(src) {
  leaderboardSource = src;
  document.querySelectorAll(".lb-tab").forEach((b) => b.classList.toggle("active", b.dataset.src === src));
  refreshLeaderboard();
}

function renderLeaderboard(list, sourceLabel) {
  const container = document.getElementById("leaderboard-list");
  container.innerHTML = "";
  if (!list || list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "leaderboard-empty";
    empty.textContent = sourceLabel === "online"
      ? t("Henüz online şampiyon yok. İlk sıraya geç! 🌟")
      : t("Bu cihazda kayıtlı şampiyon yok.");
    container.appendChild(empty);
    return;
  }
  list.forEach((entry, i) => {
    const row = document.createElement("div");
    row.className = "leaderboard-row";
    if (i === 0) row.classList.add("rank-gold");
    else if (i === 1) row.classList.add("rank-silver");
    else if (i === 2) row.classList.add("rank-bronze");
    if (entry.name === save.playerName) row.classList.add("is-me");

    const rank = document.createElement("div");
    rank.className = "lb-rank";
    rank.textContent = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`;
    row.appendChild(rank);

    const name = document.createElement("div");
    name.className = "lb-name";
    name.textContent = entry.name;
    row.appendChild(name);

    const stats = document.createElement("div");
    stats.className = "lb-stats";
    stats.innerHTML = `<span>📚 ${t("Bölüm {n}", { n: entry.level })}</span><span>👻 ${entry.ghosts}</span><span>💰 ${entry.para}</span>`;
    row.appendChild(stats);

    container.appendChild(row);
  });
  akiListeGiris(container, ".leaderboard-row");
  // Uzun listede kendi satırına git (ilk 10'da değilse)
  const ben = list.findIndex((e) => e.name === save.playerName);
  if (ben >= 10) {
    const git = document.createElement("button");
    git.className = "btn-tiny lb-ben";
    git.textContent = t("📍 Senin sıran: {n}", { n: ben + 1 });
    git.onclick = () => container.querySelectorAll(".leaderboard-row")[ben].scrollIntoView({ block: "center", behavior: "smooth" });
    container.prepend(git);
  }
}

let sampiyonIstegi = 0; // yalnız en son istenen liste çizilir (yüklenirken sekme değişirse eski yanıt yazmasın)
async function refreshLeaderboard() {
  const container = document.getElementById("leaderboard-list");
  const istek = ++sampiyonIstegi;
  if (leaderboardSource === "online") {
    container.innerHTML = `<div class="leaderboard-empty">${t("🌐 Yükleniyor...")}</div>`;
    const online = await fetchOnlineLeaderboard(LEADERBOARD_MAX);
    if (istek !== sampiyonIstegi) return;
    if (online === null) {
      // İnternet yok ya da hata — yerele düş
      container.innerHTML = `<div class="leaderboard-empty">${t("⚠ İnternete bağlanılamadı, yerel liste gösteriliyor.")}</div>`;
      setTimeout(() => { if (istek === sampiyonIstegi) renderLeaderboard(loadLeaderboard(), "local"); }, 600);
      return;
    }
    renderLeaderboard(online, "online");
  } else {
    renderLeaderboard(loadLeaderboard(), "local");
  }
}

async function clearLeaderboard() {
  if (await oyunOnay(t("Şampiyon listesi temizlensin mi?"))) {
    saveLeaderboard([]);
    refreshLeaderboard();
    showToast(t("Liste temizlendi."));
  }
}

// ====== AÇILIŞ EKRANI KARAKTER ÇİZİMİ ======
// Açılışta 3D avcılardan bir grup (kullanıcı: "burada karakterlerin 3D görünümleri olmalı"): seçili avcı ortada ve
// büyük, dört arkadaşı iki yanında; her biri canlı önizleme (gorsel.js canliOnizleme; 3D hazır değilse 2D yedek).
// Atış kıpırtıları sırayla kaydırılır, hep birlikte ateş etmezler.
// PST1: giriş posteri (kullanıcı, 3 Aralık 2026: "Bu giriş ekranına güzel bir poster yap. Arkada hayaletler, yeni yaptığımız o
// modeller, bu karakterler arasında güzel bir ilişki varmış gibi bir görüntü."). ChatGPT posteri: telefonda dikey, geniş ekranda
// yatay. Resim yüklenince ekran "poster-hazir" olur (canlı avcı grubu gizlenir, başlık üste, balon ve düğmeler alta); yüklenemezse
// bugünkü canlı avcı grubu kalır.
// GOR3B (kullanıcı: "karakterlerin görüntüsü bizim üretip düzelttiğimiz güzel görüntüler olsun"): eski 2B poster (giris-poster-*, eski
// karakterler) kullanılmaz. Arka plan karaktersiz menü resmi (menu-arka; yoksa bugünkü welcome-bg); üstünde bizim 3B avcılar (UcAvci,
// pozlu model) CHARACTERS sırasıyla yan yana, seçili avcı ortada ve biraz büyük. Dizi tek tuvale bir kez çizilir (tuval önbellektir);
// 3B'si hazır olmayan avcı çizilmez, model gelince (uc-avci-model) dizi yeniden çizilir. Ekran kapalıyken çizim yapılmaz.
let _girisDizi = null, _girisZaman = 0;
// GRS1 (kullanıcı, 20 Ara 2026: "Bu duruş açısı güzel değil, daha önce ChatGPT'nin hazırladığı görsel gibi dursunlar"): açılış avcıları
// posterdeki gibi göz hizasından görünür (kamera eğimi 47° yerine GIRIS_KAMERA) ve yüzleri izleyiciye, yandakiler hafif ortaya döner.
const GIRIS_KAMERA = 10, GIRIS_ACI_ORTA = 0, GIRIS_ACI_YAN = 0.45;
function girisAcik() {
  const e = document.getElementById("screen-welcome");
  return !!(e && e.classList.contains("active"));
}
function girisArkaKur() {
  const bg = document.querySelector("#screen-welcome .welcome-bg");
  const im = typeof gorsel === "function" ? gorsel("menu-arka") : null;
  if (!bg || !im || !im.src) return;
  bg.style.backgroundImage = `linear-gradient(180deg, rgba(12, 6, 24, 0.35) 0%, rgba(12, 6, 24, 0) 30%, rgba(12, 6, 24, 0.55) 100%), url("${im.src}")`;
  bg.style.backgroundSize = "cover";
  bg.style.backgroundPosition = "center";
}
function girisDiziSira(n, secili) {
  const diger = Object.keys(CHARACTERS).filter((k) => k !== secili).slice(0, n - 1);
  const orta = Math.floor(diger.length / 2);
  return [...diger.slice(0, orta), secili, ...diger.slice(orta)];
}
// GOR3B: açılış avcılarının yeri. Tuval tam ekrandır. Ayaklar alt %22'deki zemin çizgisinde durur, dizi hafif yay çizer, seçili avcı ortada ve %15 büyüktür.
// Yatayda tek sıra (boy ≈ ekran yüksekliğinin %42'si); dikeyde iki sıra (önde 3, arkada kalanlar).
function girisYerlesim(G, w, h) {
  const n = G.sira.length, orta = Math.max(0, G.sira.indexOf(G.secili)), zemin = h * 0.78, L = [];
  if (G.yon === "yatay") {
    const adim = w / n, boy0 = h * 0.42, kenar = Math.max(1, orta, n - 1 - orta);
    for (let i = 0; i < n; i++) {
      const d = Math.abs(i - orta) / kenar;
      L.push({ k: G.sira[i], x: adim * (i + 0.5), ayak: zemin - h * 0.05 * d * d,
        boy: i === orta ? boy0 * 1.15 : boy0 * (1 - 0.06 * d), z: i === orta ? 2 : 1 - d });
    }
  } else {
    const on = [orta - 1, orta, orta + 1].filter((i) => i >= 0 && i < n);
    const arka = G.sira.map((_, i) => i).filter((i) => !on.includes(i));
    const boyOn = Math.min(h * 0.3, w * 0.55);
    on.forEach((i, j) => {
      L.push({ k: G.sira[i], x: w / on.length * (j + 0.5), ayak: zemin - h * 0.015 * Math.abs(i - orta),
        boy: i === orta ? boyOn * 1.15 : boyOn, z: i === orta ? 2 : 1 });
    });
    arka.forEach((i, j) => {
      const u = arka.length > 1 ? j / (arka.length - 1) * 2 - 1 : 0;
      L.push({ k: G.sira[i], x: w / arka.length * (j + 0.5), ayak: zemin - h * 0.1 - h * 0.03 * u * u, boy: boyOn * 0.8, z: -1 });
    });
  }
  for (const o of L) { const u = Math.max(-1, Math.min(1, (o.x - w / 2) / (w / 2))); o.aci = GIRIS_ACI_ORTA - GIRIS_ACI_YAN * u; } // GRS1
  return L.sort((a, b) => a.z - b.z || a.x - b.x); // arkadakiler önce, seçili avcı en son (önde)
}
function girisDiziCiz() {
  const G = _girisDizi, U = window.UcAvci;
  if (!G || !G.cv.isConnected || !girisAcik() || !U || !U.hazir) return 0;
  const cv = G.cv, dpr = Math.min(window.devicePixelRatio || 1, 3); // PZM3: 3x telefonda keskin (eskiden 2)
  const w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext("2d");
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.clearRect(0, 0, w, h);
  const yer = girisYerlesim(G, w, h);
  let say = 0;
  for (const o of yer) {
    const k = o.k, kostum = (save.selectedCostume && save.selectedCostume[k]) || 0;
    const kk = typeof karakterKodKutusu === "function" ? karakterKodKutusu(k, kostum) : { alt: 50 };
    let ok = false;
    try {
      ok = !!U.ciz(c, { charKey: k, costumeIdx: kostum, x: o.x, y: o.ayak - kk.alt * o.boy / 100, size: o.boy,
        aci: o.aci, kameraDerece: GIRIS_KAMERA, kimlik: "onizleme-giris-" + k, ozel: "poz" });
    } catch (_) { ok = false; }
    if (ok) say++;
  }
  cv.dataset.cizilen = String(say);
  if (say > 0) cv.style.opacity = "1";
  if (/[?&]tani=giris/.test(location.search) && U.tani) { // TNI1: çözünürlük tanısı ekrana yazılır (kullanıcı ekran görüntüsü yollar)
    const satir = [`dpr ${window.devicePixelRatio} tuval ${w}x${h} css ${cv.clientWidth}x${cv.clientHeight}`];
    yer.forEach((o, i) => { const x = U.tani("onizleme-giris-" + o.k); if (i === 0) satir.push(`gpu ${x.gpu} tampon ${x.tampon} aa ${x.aa} hafif ${x.hafif} poz ${x.poz}`); satir.push(`${o.k}: boy ${x.boy} n ${x.n} olcek ${x.olcek}`); });
    c.save(); c.font = `${Math.round(13 * dpr)}px sans-serif`; c.fillStyle = "rgba(0,0,0,0.75)"; const y0 = Math.round(h * 0.28); c.fillRect(0, y0, w, satir.length * 17 * dpr + 8 * dpr);
    c.fillStyle = "#fff"; satir.forEach((s, i) => c.fillText(s, 6 * dpr, y0 + (i + 1) * 17 * dpr)); c.restore();
  }
  return say;
}
function girisDiziDongu() {
  clearTimeout(_girisZaman); _girisZaman = 0;
  if (!_girisDizi || !girisAcik()) return; // ekrandan çıkınca çizim durur
  if (girisDiziCiz() < _girisDizi.sira.length) _girisZaman = setTimeout(girisDiziDongu, 500);
}
window.addEventListener("resize", () => {
  if (!girisAcik()) return;
  const yon = window.innerWidth > window.innerHeight * 1.05 ? "yatay" : "dikey";
  if (!_girisDizi || _girisDizi.yon !== yon) drawGreeter(); else girisDiziDongu();
});

function drawGreeter() {
  welcomeAmblemiKur();
  girisArkaKur();
  const el = document.getElementById("kinkin-greeter");
  if (!el) return;
  canliOnizlemeTemizle(el);
  el.classList.remove("greeter-grup");
  el.innerHTML = "";
  el.style.display = "none"; // GOR3B: avcılar ayrı, tam ekran tuvalde; düzen akışında yer kaplamaz (BAŞLA ekranın altına itilmesin)
  const ekran = document.getElementById("screen-welcome");
  if (!ekran) return;
  ekran.classList.add("giris-3b");
  const yon = window.innerWidth > window.innerHeight * 1.05 ? "yatay" : "dikey";
  const secili = (typeof save !== "undefined" && save.selectedChar && CHARACTERS[save.selectedChar]) ? save.selectedChar : "kinkin";
  let cv = document.getElementById("giris-avcilar");
  if (!cv) {
    cv = document.createElement("canvas");
    cv.id = "giris-avcilar";
    cv.className = "giris-avcilar";
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:0;transition:opacity .6s ease";
    const bg = ekran.querySelector(".welcome-bg");
    ekran.insertBefore(cv, bg ? bg.nextSibling : ekran.firstChild); // arka planın üstünde, içeriğin (z-index 1) altında
  }
  cv.dataset.cizilen = "0";
  _girisDizi = { yon, secili, sira: girisDiziSira(7, secili), cv };
  girisDiziDongu();
}

// GOR3B: 3B hazır olunca ya da bir avcının modeli yüklenince (uc-avci.js "uc-avci-model") önbelleğe alınmış avcı resimleri
// (lobi simgeleri, hayalet görünümleri) atılır; açık ekrandaki önizlemeler, açılış dizisi ve 🎒 düğmesi yeniden çizilir
let _gor3bZaman = 0;
function gor3bYenile() {
  clearTimeout(_gor3bZaman);
  _gor3bZaman = setTimeout(() => {
    _gor3bZaman = 0;
    for (const k of Object.keys(_simgeOnbellek)) delete _simgeOnbellek[k];
    for (const k of Object.keys(_hayaletGorunumleri)) delete _hayaletGorunumleri[k];
    const acik = (id) => { const e = document.getElementById(id); return !!(e && e.classList.contains("active")); };
    if (girisAcik()) girisDiziDongu();
    if (acik("screen-characters")) refreshCharacters();
    if (acik("screen-shop")) refreshShop();
    if (acik("screen-lobby") && online.cachedRoom) renderLobby();
    if (acik("screen-menu")) refreshMenu(); // GOR3B: kürsüdeki avcı da yeniden kurulur
    if (game.running && game.player) refreshInventoryButton();
  }, 250);
}
window.addEventListener("uc-avci-hazir", gor3bYenile);
window.addEventListener("uc-avci-model", gor3bYenile);

// ====== MENÜ ======
function refreshMenu() {
  document.getElementById("menu-player").textContent = save.playerName || t("Avcı");
  if (typeof mertebeYaz === "function") mertebeYaz(); // MRT1
  akiSayacYaz(document.getElementById("menu-para"), save.para);
  akiSayacYaz(document.getElementById("menu-elmas"), save.elmas);
  akiSayacYaz(document.getElementById("menu-zumrut"), save.zumrut);
  akiSayacYaz(document.getElementById("menu-kupa"), save.kupa || 0);
  menuSayacCercevesi();

  // Karakter önizleme: canlı (gorsel.js canliOnizleme); eskiden data URL'e bir kez çizilirdi
  const charKey = save.selectedChar;
  const c = CHARACTERS[charKey];
  const costumeIdx = save.selectedCostume[charKey];
  canliOnizleme(document.getElementById("character-preview"), charKey, costumeIdx, { ayakAlt: MENU_AYAK_ALT, boyOran: MENU_BOY_ORAN, atis: false, poz: true, dolDenet: true, gozHizasi: true }); // GOR3B: kürsü boş kalmasın; PZM1: kürsüde kendi duruş pozu (kullanıcı: "Burada da", donuk durmasın)

  document.getElementById("character-name").textContent = c.name;
  const stats = computeStats(charKey);
  document.getElementById("character-stats").textContent =
    t("🏃 Hız {hiz} · 💥 Hasar {hasar} · 🎯 Menzil {menzil}", { hiz: Math.round(stats.speed * 60), hasar: stats.damage, menzil: Math.round(stats.range) });
  rozetiGuncelle(); // 👫 düğmesindeki istek + davet sayısı (arkadaslar.js)
}

// Menü simgeleri (3.20.0): resmi GORSEL_LISTESI'nde olan [data-ui-simge] ögelerinin yalnız baştaki emojisini
// uiSimgeHTML ile değiştirir; çevrilmiş sözcükler olduğu gibi kalır. Uygulanan öge işaretlenir (idempotent).
function menuSimgeleriniUygula() {
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) return;
  for (const el of document.querySelectorAll("[data-ui-simge]")) {
    if (el.dataset.uiSimgeUygulandi === "1") continue;
    const key = el.dataset.uiSimge;
    if (!GORSEL_LISTESI[key]) continue;
    const dugum = [...el.childNodes].find((n) => n.nodeType === 3 && /\S/.test(n.textContent));
    if (!dugum) continue;
    const m = dugum.textContent.match(/^(\s*)([^\p{L}\s]+)(?:(\s+)([\s\S]*))?$/u);
    if (!m) { el.dataset.uiSimgeUygulandi = "1"; continue; }
    const emoji = m[2];
    const kalan = (m[3] || "") + (m[4] || "");
    const ad = (m[4] || "").trim() || emoji;
    const kap = document.createElement("span");
    kap.innerHTML = uiSimgeHTML(key, emoji, ad);
    const resim = kap.firstChild;
    el.insertBefore(resim, dugum);
    dugum.textContent = kalan;
    el.dataset.uiSimgeUygulandi = "1";
  }
}

// Oyun sonu ödül sandığı: data-ui-sandik kabı bir kez doldurulur (resim listede yoksa boş kalır)
function odulSandigiKur() {
  const el = document.querySelector("[data-ui-sandik]");
  if (!el) return;
  el.innerHTML = uiSimgeHTML("ui-sandik", "", "");
}

// Açılış ve isim ekranı amblemi (menu-amblem gibi): resim yoksa kap gizli kalır
function welcomeAmblemiKur() {
  const g = gorsel("amblem-hayalet");
  for (const am of document.querySelectorAll("[data-welcome-amblem]")) {
    am.hidden = !g;
    am.innerHTML = g ? `<img class="menu-resim" src="${g.src}" alt="" draggable="false">` : "";
  }
}

// Ana menü süsü (3.21.0): dekoratif katmanlar yalnız menü açıkken çalışır. Resim varsa gorsel() ile,
// yoksa emoji/hayalet-normal ile çizilir; hiçbiri dokunuşu engellemez (bakan hayalet dışında).
const _menuDekor = { kuruldu: false, acik: false };
// MEN4: menü avcısı kaidenin üst yüzeyinde durur. Önizleme kutusu sahnenin alt %86'sıdır (style.css); ayak tabanı kutunun
// %75'ine gelir = sahnenin ≈ %77,5'i (ölçülen) = kaide resmindeki camgöbeği diskin ortası (%77,6). Boy kutu yüksekliğinin %58'i.
const MENU_AYAK_ALT = 0.75;
const MENU_BOY_ORAN = 0.58;
// Işık konisindeki toz zerreleri: sabit tablo (rastgelelik yok, her açılışta aynı).
// [yatay %, başlangıç yüksekliği %, çap px, süre sn, gecikme sn]
// MEN7: kayan yıldızın izinden dökülen parçalar [resim, boy px, geri kayma px, yanal px, dönüş °, doğuş gecikmesi sn]; sabit dizi (rastgelelik yok)
const MENU_KAYAN_PARCALAR = [
  ["kayan-yildiz-pembe", 19, 46, -9, 220, 0], ["kayan-parilti-cam", 18, 64, 8, -260, 0.12],
  ["kayan-top-gunes", 14, 80, -4, 120, 0.24], ["kayan-yildiz-sari", 18, 58, 11, 200, 0.36],
  ["kayan-kivilcim", 21, 92, -10, -180, 0.48], ["kayan-top-mor", 13, 104, 5, 90, 0.6],
  ["kayan-parilti-cam", 16, 72, -12, 300, 0.72], ["kayan-yildiz-pembe", 16, 96, 9, -200, 0.84],
];
// YLD1: [x %, y %, boy px, süre sn, gecikme sn] — koninin içinde, avcının çevresinde
const MENU_YILDIZLAR = [[18, 62, 14, 2.6, 0], [78, 48, 11, 3.1, -1.2], [30, 30, 9, 2.2, -0.6], [66, 78, 13, 2.8, -2.0],
  [50, 18, 8, 3.4, -1.7], [86, 70, 9, 2.4, -0.3], [10, 40, 8, 3.0, -2.4]];
const MENU_TOZLAR = [
  [22, 18, 3, 7.5, -1.2], [36, 46, 4, 9, -5.5], [48, 10, 3, 8.2, -3.1], [58, 34, 5, 10.5, -7.4],
  [70, 22, 3, 7.8, -2.6], [80, 52, 4, 9.6, -6.2], [30, 70, 3, 8.8, -4.3], [64, 64, 4, 11, -0.6],
];
function _menuAzHareket() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function _menuResimVeyaEmoji(k, emoji) {
  const im = gorsel(k); // yüklü resmin kendi adresi (paketli denemede data URL, uygulamada dosya)
  return im ? `<img class="menu-resim" src="${im.src}" alt="" draggable="false">` : emoji;
}
// Uzun menü düğmeleri: 3 parçalı (uç + orta + uç) resim, boyuta göre BİR KEZ tuvale çizilip arka plan yapılır.
// CSS border-image dilim sınırlarında bilineer örnekleme / kesirli piksel yüzünden ince koyu çizgi bırakıyordu (MEN3);
// tuvalde her parça tam sayı cihaz pikselinde ve kaynak dikdörtgenine kenetlenerek çizilir, dikiş oluşmaz.
// uc: kaynak resimde uç genişliği (px), ust: kaynakta çizilmeyen şeffaf üst pay (yeşil resimde 78 px).
const _MENU_DUGME_DILIM = { yesil: { uc: 60, ust: 78 }, mor: { uc: 56, ust: 0 }, turuncu: { uc: 56, ust: 0 }, camgobegi: { uc: 64, ust: 0 } };
const _menuDugmeOnbellek = new Map(); // "anahtar|G|Y|dpr" → data URL
let _menuDugmeGozlemci = null;
function _menuDugmeUcGenisligi(uc, ust, im, Y) { // hedefte uç genişliği: oran korunur (cihaz pikseli, tam sayı)
  return Math.max(1, Math.round(uc * Y / (im.naturalHeight - ust)));
}
function menuDugmeTuvaliCiz(anahtar, im, G, Y, dpr) {
  const dilim = _MENU_DUGME_DILIM[anahtar];
  if (!dilim || !im || G < 2 || Y < 2) return "";
  const kimlik = `${anahtar}|${G}|${Y}|${dpr}|${im.naturalWidth}`;
  if (_menuDugmeOnbellek.has(kimlik)) return _menuDugmeOnbellek.get(kimlik);
  const gw = Math.max(2, Math.round(G * dpr)), gh = Math.max(2, Math.round(Y * dpr));
  const iw = im.naturalWidth, sh = im.naturalHeight - dilim.ust, sy = dilim.ust;
  let uc = _menuDugmeUcGenisligi(dilim.uc, dilim.ust, im, gh);
  if (uc * 2 >= gw) uc = Math.max(1, Math.floor((gw - 1) / 2));
  const t = document.createElement("canvas");
  t.width = gw; t.height = gh;
  const c = t.getContext("2d");
  if (!c) return "";
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
  c.drawImage(im, dilim.uc, sy, iw - 2 * dilim.uc, sh, uc, 0, gw - 2 * uc, gh); // orta (uçlar bittiği tam sayı sınırda)
  c.drawImage(im, 0, sy, dilim.uc, sh, 0, 0, uc, gh);                           // sol uç
  c.drawImage(im, iw - dilim.uc, sy, dilim.uc, sh, gw - uc, 0, uc, gh);          // sağ uç (resim simetrik, aynalama gerekmez)
  let url = "";
  try { url = t.toDataURL("image/png"); } catch (e) { url = ""; }
  if (_menuDugmeOnbellek.size > 48) _menuDugmeOnbellek.clear();
  _menuDugmeOnbellek.set(kimlik, url);
  return url;
}
function _menuDugmeyiCiz(el) {
  const anahtar = el.dataset.menuDugme, im = gorsel("menu-dugme-" + anahtar);
  if (!im || !el.classList.contains("menu-dugme-resim") || el.classList.contains("btn-small")) return;
  const G = el.offsetWidth, Y = el.offsetHeight;
  if (!G || !Y) return; // gizli ekran: görününce gözlemci yeniden çağırır
  const url = menuDugmeTuvaliCiz(anahtar, im, G, Y, window.devicePixelRatio || 1);
  if (url) { el.style.backgroundImage = `url("${url}")`; el.style.backgroundSize = "100% 100%"; el.style.backgroundOrigin = "border-box"; }
}
function _menuDekorDugmeleriKur() {
  if (!_menuDugmeGozlemci && typeof ResizeObserver === "function") {
    _menuDugmeGozlemci = new ResizeObserver((kayitlar) => { for (const k of kayitlar) _menuDugmeyiCiz(k.target); });
    window.addEventListener("resize", () => { for (const el of document.querySelectorAll(".menu-dugme-resim[data-menu-dugme]")) _menuDugmeyiCiz(el); });
  }
  for (const el of document.querySelectorAll("[data-menu-dugme]")) {
    const k = "menu-dugme-" + el.dataset.menuDugme;
    const uzun = !el.classList.contains("btn-small");
    // TAK4: her menüye dönüşte düğme arka planı silinip ölçülerek (offsetWidth: zorunlu yerleşim, düğme başına) yeniden kuruluyordu
    // (menüye dönüş CPU 4× yavaşken ~300 ms). Aynı resimle kurulmuş düğme atlanır; boy değişimini ResizeObserver zaten izler.
    const im0 = gorsel(k);
    if (im0 && el.dataset.mdKur === im0.src && el.style.backgroundImage) continue;
    if (im0) el.dataset.mdKur = im0.src; else delete el.dataset.mdKur;
    if (gorsel(k)) {
      el.style.backgroundSize = "100% 100%";
      el.style.backgroundRepeat = "no-repeat";
      el.classList.add("menu-dugme-resim");
      if (uzun) {
        el.style.backgroundImage = ""; // tuval hazır olana dek CSS yedeği
        _menuDugmeyiCiz(el);
        if (_menuDugmeGozlemci) _menuDugmeGozlemci.observe(el);
        if (!el.style.backgroundImage) el.style.backgroundImage = `url("${gorsel(k).src}")`; // ölçü yoksa yedek: düz gerilmiş resim
      } else el.style.backgroundImage = `url("${gorsel(k).src}")`;
    } else {
      if (_menuDugmeGozlemci) _menuDugmeGozlemci.unobserve(el);
      el.style.backgroundImage = "";
      el.classList.remove("menu-dugme-resim");
    }
  }
}
function menuDekoruKur() {
  const em = document.getElementById("menu-amblem");
  if (em) {
    const g = gorsel("menu-amblem");
    em.hidden = !g;
    em.innerHTML = g ? `<img class="menu-resim" src="${g.src}" alt="" draggable="false">` : ""; // yüklü resmin adresi (denemede data URL)
  }
  const spot = document.getElementById("hunter-spot");
  if (spot) spot.innerHTML = gorsel("menu-spot") ? `<img class="menu-resim" src="${gorsel("menu-spot").src}" alt="" draggable="false">` : "";
  // MEN4: aynı spot resmi avcının önünde de çok hafif durur (ekran karışımı): avcı ışığın içinde kalır
  const isikOn = document.getElementById("hunter-isik-on");
  if (isikOn) isikOn.innerHTML = gorsel("menu-spot") ? `<img class="menu-resim" src="${gorsel("menu-spot").src}" alt="" draggable="false">` : "";
  const toz = document.getElementById("hunter-toz");
  if (toz && !toz.firstChild) { // bir kez kurulur; hareket tümüyle CSS'te (kare başına JS yok)
    for (const [x, y, cap, sure, gecikme] of MENU_TOZLAR) {
      const z = document.createElement("span");
      z.className = "toz";
      z.style.cssText = `--x:${x}%;--y:${y}%;--cap:${cap}px;--sure:${sure}s;--gecikme:${gecikme}s`;
      toz.appendChild(z);
    }
    // YLD1 (kullanıcı, 19 Ara 2026: "haleli ışığın içinde görünen parıltı yıldızları hareketli olsun"): ışık konisinin içinde
    // dört köşeli yıldızlar parlayıp söner, döner ve yavaşça süzülür (sabit yerler; hareket CSS'te)
    for (const [x, y, cap, sure, gecikme] of MENU_YILDIZLAR) {
      const z = document.createElement("span");
      z.className = "yildiz";
      z.style.cssText = `--x:${x}%;--y:${y}%;--cap:${cap}px;--sure:${sure}s;--gecikme:${gecikme}s`;
      toz.appendChild(z);
    }
  }
  const kaide = document.getElementById("hunter-kaide");
  if (kaide) kaide.innerHTML = gorsel("menu-kaide") ? `<img class="menu-resim" src="${gorsel("menu-kaide").src}" alt="" draggable="false">` : "";
  const kayan = document.getElementById("dekor-kayan");
  if (kayan) { // KYL2/MEN7: hibrit kuyruk = renkli CSS izi + izden dökülen parça resimleri (KY01); hareket tümüyle CSS
    const parcalar = MENU_KAYAN_PARCALAR.map(([ad, ps, dx, dy, rot, d]) => {
      const im = gorsel(ad);
      return im ? `<img class="kayan-p" src="${im.src}" alt="" draggable="false" style="--ps:${ps}px;--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg;--d:${d}s">` : "";
    }).join("");
    kayan.innerHTML = '<span class="kayan-iz"></span>' + parcalar + _menuResimVeyaEmoji("menu-kayan", "✨");
  }
  const yarasa = document.getElementById("dekor-yarasa");
  if (yarasa) { // YRS1: resim üç parçaya bölünür (sol kanat, sağ kanat, gövde); kanatlar CSS ile omuzdan çırpar
    const yim = gorsel("menu-yarasa");
    yarasa.innerHTML = yim
      ? `<span class="yar-g">${["sol", "sag", "govde"].map((k) => `<img class="menu-resim yar-${k}" src="${yim.src}" alt="" draggable="false">`).join("")}</span>`
      : "🦇";
  }
  const bakan = document.getElementById("dekor-bakan");
  menuHayaletKur(); // MNH1: dört hayalet (menu-hayalet.js); fener artık bekçi hayaletin elinde
  _menuDekorDugmeleriKur();
  if (!_menuDekor.kuruldu) {
    _menuDekor.kuruldu = true;
    if (bakan) bakan.addEventListener("click", () => {
      bakan.classList.add("gizli");
      setTimeout(() => { if (_menuDekor.acik) bakan.classList.remove("gizli"); }, 8000);
    });
  }
}
// Menü animasyonlarını açar/kapatır: oyun ekranı açılınca dekor katmanı durur (CSS play-state + JS sayacı).
function menuDekorDurum(acik) {
  const el = document.getElementById("screen-menu");
  if (!el) return;
  _menuDekor.acik = !!acik;
  el.classList.toggle("dekor-durgun", !acik);
  menuHayaletDurum(acik); // MNH1
}

// ====== KARAKTERLER EKRANI (3.20.0) ======
// Kart ızgarası + ayrıntı paneli. Kart dokunuşu artık satın alma/seçme yapmaz; yalnız paneli açar.
// Satın alma ve seçme tek yerde: karakterAlVeyaSec (kart ve panel düğmesi buradan çağırır).
let charDetayKey = null;   // açık panelin karakteri; null ise panel kapalı
let charDetayKostum = 0;   // panelde önizlenen kostüm sırası

function karakterZorlukYildiz(n) {
  const d = Math.max(1, Math.min(3, n || 1));
  return "★".repeat(d) + "☆".repeat(3 - d);
}

function karakterZorlukAd(n) {
  return n === 1 ? t("Kolay") : n === 2 ? t("Orta") : t("Usta"); // anahtarlar.mjs düz t("…") çağrılarını toplar
}

// Stat çubuklarının ortak ölçeği: bütün karakterlerin en yüksek değeri (computeStats yükseltmeleri de içerir)
function karakterStatEnBuyuk() {
  const en = { speed: 0, damage: 0, fireRate: 0, range: 0 };
  Object.keys(CHARACTERS).forEach((k) => {
    const s = computeStats(k);
    en.speed = Math.max(en.speed, s.speed);
    en.damage = Math.max(en.damage, s.damage);
    en.fireRate = Math.max(en.fireRate, 1000 / s.fireDelay);
    en.range = Math.max(en.range, s.range);
  });
  return en;
}

// Kart resmi: canlı 3D avcı (gorsel.js canliOnizleme, yalniz3d). Altında yedek durur: GORSEL kart resmi yüklendiyse
// <img>, yoksa drawCharacter ile statik tuval; 3D çizilince kap "uc3d" sınıfını alır ve yedek gizlenir.
function karakterKartResmi(key) {
  const kap = document.createElement("div");
  kap.className = "char-kart-canli";
  // MSH5: ChatGPT kart resmi kalktı; 3D çizilene dek avcının durağan Meshy karesi (drawCharacter yedeği) görünür
  const cv = document.createElement("canvas");
  cv.className = "char-kart-tuval";
  // PZM3 (kullanıcı, 19 Ara 2026: "karakter seçim ekranında da çok düşük çözünürlüktüler"): tuval ekranın piksel yoğunluğunda
  // (en çok 3x) çizilir; eskiden 160×180 sabit tuval telefonda 3 kat büyütülüp bulanıklaşıyordu
  const kd = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  cv.width = Math.round(160 * kd); cv.height = Math.round(180 * kd);
  const kc = cv.getContext("2d");
  kc.imageSmoothingEnabled = true; kc.imageSmoothingQuality = "high";
  kc.scale(kd, kd);
  drawCharacter(kc, key, save.selectedCostume[key] || 0, 80, 120, 160, 0, 0, 0, 0, "", null, null, null, pozluSimge(key, save.selectedCostume[key])); // PZM1
  kap.appendChild(cv);
  return kap;
}

function refreshCharacters() {
  akiSayacYaz(document.getElementById("char-zumrut"), save.zumrut);
  const list = document.getElementById("character-list");
  canliOnizlemeTemizle(list);
  list.innerHTML = "";

  Object.keys(CHARACTERS).forEach((key) => {
    const c = CHARACTERS[key];
    const detay = (typeof KARAKTER_DETAY === "object" && KARAKTER_DETAY[key]) || {};
    const power = CHAR_POWERS[key] || { name: "", icon: "✨" };
    const unlocked = !!save.unlockedChars[key];
    const selected = save.selectedChar === key;

    const card = document.createElement("button");
    card.type = "button";
    card.className = "char-card" + (selected ? " selected" : "") + (unlocked ? "" : " locked");
    card.dataset.key = key;

    const img = document.createElement("div");
    img.className = "char-img";
    img.appendChild(karakterKartResmi(key));
    card.appendChild(img);

    const label = document.createElement("div");
    label.className = "char-ad";
    label.textContent = c.name;
    card.appendChild(label);

    const unvan = document.createElement("div");
    unvan.className = "char-unvan";
    // Çeviriler sonradan eklenecek: henüz çevrilmemiş Türkçe unvan yabancı dilde gösterilmez
    const unvanMetin = String(detay.unvan || c.desc || "");
    unvan.textContent = (typeof DIL !== "undefined" && DIL !== "tr" && /[ğışĞİŞ]/.test(unvanMetin)) ? "" : unvanMetin;
    card.appendChild(unvan);

    const rozet = document.createElement("div");
    rozet.className = "char-rozet";
    const guc = document.createElement("span");
    guc.className = "char-guc";
    guc.innerHTML = uiSimgeHTML(`guc-${key}`, power.icon, power.name);
    rozet.appendChild(guc);
    const yildiz = document.createElement("span");
    yildiz.className = "char-yildiz";
    yildiz.textContent = karakterZorlukYildiz(detay.zorluk);
    rozet.appendChild(yildiz);
    card.appendChild(rozet);

    const durum = document.createElement("div");
    durum.className = "char-durum";
    if (!unlocked) {
      durum.classList.add("kilit");
      durum.textContent = `💚 ${c.cost}`;
    } else if (selected) {
      durum.classList.add("secili");
      durum.textContent = t("✓ Seçili");
    }
    card.appendChild(durum);

    card.addEventListener("click", () => karakterDetayAc(key));
    if (selected) akiPariltiEkle(card); // R49: seçili kartta pırıltı
    list.appendChild(card);
    // Canlı 3D: atışsız, en çok 10 kare/sn; ekran dışındaki kart çizilmez
    canliOnizleme(img.firstChild, key, save.selectedCostume[key] || 0, { atis: false, yalniz3d: true, aralikMs: 100, olcek: 1.2, ayak: 0.56, poz: true, gozHizasi: true }); // POZ1
  });
  akiListeGiris(list, ".char-card");

  // Panel açıksa yerinde tazelenir (satın alma, seçme, görsel yüklemesi sonrası)
  if (charDetayKey && CHARACTERS[charDetayKey]) karakterDetayCiz();
}

function karakterDetayAc(key) {
  if (!CHARACTERS[key]) return;
  charDetayKey = key;
  charDetayKostum = save.selectedCostume[key] || 0;
  const panel = document.getElementById("character-detail");
  if (panel) {
    panel.hidden = false;
    panel.classList.add("open");
  }
  karakterDetayCiz();
}

function karakterDetayKapat() {
  charDetayKey = null;
  const panel = document.getElementById("character-detail");
  if (panel) {
    panel.hidden = true;
    panel.classList.remove("open");
    canliOnizlemeTemizle(panel);
    panel.innerHTML = "";
  }
}

function karakterDetayGez(yon) {
  const anahtarlar = Object.keys(CHARACTERS);
  const i = anahtarlar.indexOf(charDetayKey);
  if (i < 0) return;
  const yeni = anahtarlar[(i + yon + anahtarlar.length) % anahtarlar.length];
  charDetayKey = yeni;
  charDetayKostum = save.selectedCostume[yeni] || 0;
  karakterDetayCiz();
}

// Mağazayı kostümler sekmesinde açar (paneldeki "Mağazada aç" bağlantısı)
function karakterMagazaKostum() {
  karakterDetayKapat();
  showScreen("screen-shop");
  showShopTab("costumes");
}

// Satın alma/seçme: eski kart davranışının tek yeri (aynı bildirim metinleri korunur)
async function karakterAlVeyaSec(key) {
  const c = CHARACTERS[key];
  if (!c) return;
  if (!save.unlockedChars[key]) {
    if (save.zumrut >= c.cost) {
      if (await oyunOnay(t("{ad} {n} 💚 zümrüt karşılığında alınsın mı?", { ad: c.name, n: c.cost })) && !save.unlockedChars[key] && save.zumrut >= c.cost) {
        save.zumrut -= c.cost;
        save.unlockedChars[key] = true;
        save.selectedChar = key;
        persistSave();
        refreshCharacters();
        refreshMenu();
        konfetiPatlat();
        showToast(t("🎉 {ad} açıldı!", { ad: c.name }));
        audio.unlock();
      }
    } else {
      showToast(t("Yeterli zümrüt yok 💚"));
    }
    return;
  }
  if (save.selectedChar !== key) {
    save.selectedChar = key;
    persistSave();
    refreshCharacters();
    refreshMenu();
    showToast(t("{ad} seçildi!", { ad: c.name }));
  }
}

function karakterDetayCiz() {
  const panel = document.getElementById("character-detail");
  if (!panel || !charDetayKey || !CHARACTERS[charDetayKey]) return;
  const key = charDetayKey;
  const c = CHARACTERS[key];
  const detay = (typeof KARAKTER_DETAY === "object" && KARAKTER_DETAY[key]) || {};
  const power = CHAR_POWERS[key] || { name: "", icon: "✨", duration: 0 };
  const unlocked = !!save.unlockedChars[key];
  const selected = save.selectedChar === key;

  const s = computeStats(key);
  const en = karakterStatEnBuyuk();
  const atisHizi = 1000 / s.fireDelay;
  const statlar = [
    { k: "hiz", ad: t("Hız"), deger: s.speed, en: en.speed, metin: String(Math.round(s.speed * 60)) },
    { k: "hasar", ad: t("Hasar"), deger: s.damage, en: en.damage, metin: String(s.damage) },
    { k: "atis", ad: t("Atış hızı"), deger: atisHizi, en: en.fireRate, metin: atisHizi.toFixed(1) },
    { k: "menzil", ad: t("Menzil"), deger: s.range, en: en.range, metin: String(Math.round(s.range)) },
  ];
  const statHTML = statlar.map((st) => {
    const yuzde = st.en > 0 ? Math.max(0, Math.min(100, (st.deger / st.en) * 100)) : 0;
    return `<div class="stat-satir"><span class="stat-ad">${escapeHtml(st.ad)}</span>` +
      `<span class="stat-cubuk"><span class="stat-dolu" data-stat="${st.k}" style="width:${yuzde.toFixed(1)}%"></span></span>` +
      `<span class="stat-deger">${escapeHtml(st.metin)}</span></div>`;
  }).join("");

  canliOnizlemeTemizle(panel);
  panel.innerHTML =
    `<div class="char-detay-kart">` +
      `<button type="button" class="char-detay-kapat" aria-label="${escapeHtml(t("Kapat"))}">✕</button>` +
      `<div class="char-detay-govde">` + // SIG1: yalnız bu bölüm kayar; ✕ ve alttaki Seç/Al düğmesi sabit
      `<div class="char-detay-ust">` +
        `<button type="button" class="char-detay-gezin char-detay-onceki" aria-label="${escapeHtml(t("Önceki karakter"))}">‹</button>` +
        `<div class="char-detay-onizleme"></div>` +
        `<button type="button" class="char-detay-gezin char-detay-sonraki" aria-label="${escapeHtml(t("Sonraki karakter"))}">›</button>` +
      `</div>` +
      `<h3 class="char-detay-ad" id="char-detay-ad">${escapeHtml(c.name)}</h3>` +
      `<p class="char-detay-unvan">${escapeHtml(detay.unvan || "")}</p>` +
      `<p class="char-detay-zorluk"><span>${escapeHtml(t("Zorluk"))}</span> ` +
        `<span class="char-yildiz">${karakterZorlukYildiz(detay.zorluk)}</span> ` +
        `<span>${escapeHtml(karakterZorlukAd(detay.zorluk))}</span></p>` +
      `<div class="char-kostumlar"></div>` +
      `<div class="char-kayik"></div>` + // KYK1: Beri'nin kayığı
      `<div class="char-zirh"></div>` + // AZR1b: avcının zırhları
      `<div class="char-taki"></div>` + // AZR4: avcının takıları
      `<div class="char-statlar">${statHTML}</div>` +
      `<div class="char-guc-kutu"><div class="char-guc-baslik">` +
        `<span class="char-guc">${uiSimgeHTML(`guc-${key}`, power.icon, power.name)}</span>` +
        `<strong>${escapeHtml(power.name)}</strong>` +
        `<span class="char-guc-sure">${escapeHtml(t("{n} sn", { n: Math.round(power.duration * yetenekCarpani() / 100) / 10 }))}</span></div>` +
        `<p>${escapeHtml((detay.guc || "").replace(/\{sn\}/g, String(Math.round(power.duration * yetenekCarpani() / 100) / 10)))}</p></div>` + // SLH4: süre koddan (rozetle aynı)
      (typeof totemListeHTML === "function" ? `<div class="char-totem"><div class="char-totem-baslik">${escapeHtml(t("🗿 Totem Kuleler"))}</div>${totemListeHTML(key)}</div>` : "") +
      `<div class="char-bilgi">` +
        `<p><strong>${escapeHtml(t("Silah"))}:</strong> ` +
          (ATIS_PROFIL[key] ? `<img src="gorsel/silah-k-${key}.webp" alt="" width="40" style="vertical-align:middle;margin-inline-end:6px"><strong>${escapeHtml(t(ATIS_PROFIL[key].ad))}</strong>` : "") +
          // SLH4: imza silahının adı ile detay.silah aynı silahı anlatır; ikisi aynıysa ad iki kez yazılmaz
          ((ATIS_PROFIL[key] && detay.silah && t(ATIS_PROFIL[key].ad).toLocaleLowerCase(DIL) === detay.silah.toLocaleLowerCase(DIL)) ? "" :
            `${ATIS_PROFIL[key] ? ": " : ""}${escapeHtml(detay.silah || "")}`) + `</p>` +
        `<p class="char-hikaye">${escapeHtml(detay.hikaye || "")}</p>` +
        `<p class="char-ipucu">💡 ${escapeHtml(detay.ipucu || "")}</p></div></div>` +
      `<button type="button" class="btn btn-big char-eylem"></button>` +
    `</div>`;

  canliOnizleme(panel.querySelector(".char-detay-onizleme"), key, charDetayKostum, { silah: true, poz: true, gozHizasi: true }); // DTP1: kartlar gibi pozlu (kullanıcı: "Evet, pozlu olsun"); envanter silahı takılıysa silahlı eski görünüm

  // Kostüm çipleri: sahip olunanlar önizlenir/seçilir, olmayanlar yalnız önizlenir
  const chipKap = panel.querySelector(".char-kostumlar");
  (COSTUMES[key] || []).forEach((cos, idx) => {
    const sahip = idx === 0 || (save.unlockedCostumes[key] || []).includes(idx);
    const giyili = (save.selectedCostume[key] || 0) === idx;
    const chip = document.createElement("div");
    chip.className = "char-kostum" + (charDetayKostum === idx ? " onizle" : "") +
      (giyili ? " giyili" : "") + (sahip ? "" : " kilitli");
    chip.dataset.costume = String(idx);
    chip.setAttribute("role", "button");
    chip.setAttribute("tabindex", "0");
    const cv = document.createElement("canvas");
    cv.width = 48; cv.height = 56;
    drawCharacter(cv.getContext("2d"), key, idx, 24, 38, 52, 0, 0, 0, 0, "", null, null, null, pozluSimge(key, idx)); // PZM1
    chip.appendChild(cv);
    const ad = document.createElement("span");
    ad.className = "char-kostum-ad";
    ad.textContent = cos.name;
    if (cos.name !== EFSANE_KOSTUM.name) chip.appendChild(ad); // TTR1: adı zaten "Efsane" olan kostümde rozet yeter
    if (cos.efsane) {
      const rozet = document.createElement("span");
      rozet.className = "efsane-rozet";
      rozet.style.color = "#fbbf24";
      rozet.textContent = t("✨ Efsane");
      chip.appendChild(rozet);
    }
    if (!sahip) {
      const fiyat = document.createElement("span");
      fiyat.className = "char-kostum-fiyat";
      fiyat.textContent = `💎 ${cos.cost}`; // mağaza kostümleri elmasla satılır
      chip.appendChild(fiyat);
      const bag = document.createElement("span");
      bag.className = "char-kostum-magaza";
      bag.setAttribute("role", "link");
      bag.setAttribute("tabindex", "0");
      bag.textContent = t("Mağazada aç");
      bag.addEventListener("click", (e) => { e.stopPropagation(); karakterMagazaKostum(); });
      bag.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); karakterMagazaKostum(); }
      });
      chip.appendChild(bag);
    }
    chip.addEventListener("click", () => {
      charDetayKostum = idx;
      if (sahip && unlocked) {
        save.selectedCostume[key] = idx;
        persistSave();
        refreshCharacters();
        refreshMenu();
      } else {
        karakterDetayCiz();
      }
    });
    chip.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chip.click(); }
    });
    chipKap.appendChild(chip);
  });

  if (typeof avciZirhKartKur === "function") avciZirhKartKur(panel.querySelector(".char-zirh"), key, unlocked); // AZR1b: kilitli avcıda yalnız göz atma
  kayikKartKur(panel.querySelector(".char-kayik"), key, unlocked); // KYK1
  if (typeof avciTakiKartKur === "function") avciTakiKartKur(panel.querySelector(".char-taki"), key, unlocked); // AZR4: takı satırı
  panel.querySelector(".char-detay-kapat").addEventListener("click", karakterDetayKapat);
  panel.querySelector(".char-detay-onceki").addEventListener("click", () => karakterDetayGez(-1));
  panel.querySelector(".char-detay-sonraki").addEventListener("click", () => karakterDetayGez(1));
  const eylem = panel.querySelector(".char-eylem");
  if (!unlocked) {
    eylem.textContent = t("💚 {n} ile aç", { n: c.cost });
    if (save.zumrut < c.cost) eylem.classList.add("yetersiz");
    eylem.addEventListener("click", () => karakterAlVeyaSec(key));
  } else if (!selected) {
    eylem.textContent = t("Seç");
    eylem.addEventListener("click", () => karakterAlVeyaSec(key));
  } else {
    eylem.textContent = t("✓ Seçili");
    eylem.disabled = true;
  }
}

// Escape paneli kapatır (masaüstü klavye); Android geri tuşu için oyunda ayrı bir işleyici yok.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && charDetayKey) {
    e.stopPropagation();
    karakterDetayKapat();
  }
});

// Görseller yüklenince açık ekranın kartları (ve paneli) yeniden çizilir: kart-* resimleri <img> olur
window.addEventListener("gorsel-yuklendi", () => {
  ekranGorselleriKur();
  menuSimgeleriniUygula();
  menuSayacCercevesi();
  welcomeAmblemiKur();
  girisArkaKur(); // GOR3B: menu-arka resmi sonradan yüklendiyse açılış arka planı
  odulSandigiKur();
  if (typeof menuDekoruKur === "function") menuDekoruKur();
  const ekran = document.getElementById("screen-characters");
  if (ekran && ekran.classList.contains("active")) refreshCharacters();
});
// 3D avcı modülü hazır olunca açık karakter ekranındaki kartlar yeniden çizilir (önizlemeler 3D'ye geçer)
window.addEventListener("uc-avci-hazir", () => {
  const ekran = document.getElementById("screen-characters");
  if (ekran && ekran.classList.contains("active")) refreshCharacters();
});

let currentShopTab = "upgrades";
function showShopTab(tab) {
  currentShopTab = tab;
  const buttons = document.querySelectorAll(".tab-btn");
  buttons.forEach((b) => b.classList.remove("active"));
  const idx = ({ upgrades: 0, costumes: 1, ammo: 2, guns: 3, armor: 4, pets: 5 })[tab] ?? 0; // AZR1b: Zırhlar Silahlar'dan sonra
  if (buttons[idx]) buttons[idx].classList.add("active");
  refreshShop();
}

// MGZ1 (19 Ara 2026, kullanıcı: "Mağazadan cephane satın alırken sayfa yenilenir gibi oluyor, yok olup geri geliyor"): liste yeniden
// kurulurken yüksekliği ve kaydırma konumu korunur, resimler önceki kareden hazır kalır; satın alınca sayfa başa sıçramaz, boş görünmez.
function refreshShop() {
  const content = document.getElementById("shop-content");
  if (!content) return _refreshShopIc();
  const kaplar = [];
  for (let e = content; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0) kaplar.push([e, e.scrollTop]);
  const yuk = content.offsetHeight;
  if (yuk) content.style.minHeight = yuk + "px";
  try { _refreshShopIc(); } finally {
    for (const [e, st] of kaplar) e.scrollTop = st;
    content.style.minHeight = "";
    for (const [e, st] of kaplar) if (e.scrollTop !== st) e.scrollTop = st;
  }
}
function _refreshShopIc() {
  akiSayacYaz(document.getElementById("shop-para"), save.para);
  akiSayacYaz(document.getElementById("shop-elmas"), save.elmas);
  const content = document.getElementById("shop-content");
  content.innerHTML = "";
  if (typeof marketAracBolumu === "function") marketAracBolumu(content); // MRK-A1: yalnız market kapısından açılınca satılık araçlar

  if (currentShopTab === "upgrades") {
    const activeChar = save.selectedChar;
    const charName = (CHARACTERS[activeChar] || { name: t("Avcı") }).name;
    const u4char = save.upgradesByChar[activeChar];

    // Karakter başlığı (yükseltmeler bu karaktere özel)
    const header = document.createElement("div");
    header.className = "upgrade-header";
    header.innerHTML = t("🛠 <b>{ad}</b> için yükseltmeler", { ad: charName }) + `<br><span class="hint">${t("(Karakter değiştirmek için Karakterler menüsüne git)")}</span>`;
    content.appendChild(header);

    Object.keys(UPGRADES).forEach((key) => {
      const u = UPGRADES[key];
      const lv = u4char[key];
      const item = document.createElement("div");
      item.className = "shop-item";

      const icon = document.createElement("div");
      icon.className = "item-icon";
      icon.innerHTML = uiSimgeHTML(u.gorsel, u.icon, u.name);
      item.appendChild(icon);

      const info = document.createElement("div");
      info.className = "item-info";
      info.innerHTML = `<div class="item-name">${u.name} (${t("Sv {a}/{b}", { a: lv, b: u.max })})</div>
                        <div class="item-desc">${u.desc}</div>`;
      item.appendChild(info);

      const btn = document.createElement("button");
      if (lv >= u.max) {
        btn.textContent = "MAX";
        btn.disabled = true;
      } else {
        const cost = u.costs[lv];
        btn.textContent = `💰 ${cost}`;
        btn.disabled = save.para < cost;
        btn.onclick = () => {
          if (save.para >= cost) {
            save.para -= cost;
            save.upgradesByChar[activeChar][key]++;
            persistSave();
            if (typeof totemAcilisKontrol === "function") totemAcilisKontrol(activeChar); // TOT1: yeni totem açıldıysa bir kez bildirim
            refreshShop();
            konfetiPatlat();
            showToast(t("{ad} {yukseltme} yükseltildi!", { ad: charName, yukseltme: u.name }));
            audio.buy();
          }
        };
      }
      item.appendChild(btn);

      content.appendChild(item);
    });

    // YSG2: bütün avcılarda ortak Yetenek Süresi geliştirmesi
    const yBas = document.createElement("div");
    yBas.className = "upgrade-header";
    yBas.innerHTML = t("⏳ <b>Bütün avcılar için</b>");
    content.appendChild(yBas);
    const ySv = yetenekSeviye(), yOge = document.createElement("div");
    yOge.className = "shop-item yetenek-gel";
    const yOran = (n) => Math.round(n * YETENEK_GEL.oran * 100);
    yOge.innerHTML = `<div class="item-icon">${uiSimgeHTML(YETENEK_GEL.gorsel, YETENEK_GEL.icon, YETENEK_GEL.name)}</div>` +
      `<div class="item-info"><div class="item-name">${YETENEK_GEL.name} (${t("Sv {a}/{b}", { a: ySv, b: YETENEK_GEL.max })})</div>` +
      `<div class="item-desc">${t("Karakter gücü, görünmezlik, kasırga ve dondurma daha uzun sürer.")} ` +
      `${ySv >= YETENEK_GEL.max ? t("Şimdi: +%{a}", { a: yOran(ySv) }) : t("Şimdi: +%{a} → +%{b}", { a: yOran(ySv), b: yOran(ySv + 1) })}</div></div>`;
    const yBtn = document.createElement("button");
    if (ySv >= YETENEK_GEL.max) { yBtn.textContent = "MAX"; yBtn.disabled = true; }
    else {
      const bedel = YETENEK_GEL.costs[ySv];
      yBtn.textContent = `💰 ${bedel}`;
      yBtn.disabled = save.para < bedel;
      yBtn.onclick = () => {
        if (save.para < bedel || yetenekSeviye() !== ySv) return;
        save.para -= bedel;
        save.yetenekSv = ySv + 1;
        persistSave();
        refreshShop();
        konfetiPatlat();
        showToast(t("⏳ Yetenek süresi +%{a} oldu!", { a: yOran(ySv + 1) }));
        audio.buy();
      };
    }
    yOge.appendChild(yBtn);
    content.appendChild(yOge);

    if (typeof brlMarketBolumu === "function") brlMarketBolumu(content); // BRL1: yardımcı birlikler (zümrüt ve elmasla)

    // TOT1: totem kuleler: geliştirmeyle açılır (kilit ve koşul görünür)
    if (typeof totemListeHTML === "function") {
      const toHeader = document.createElement("div");
      toHeader.className = "upgrade-header";
      toHeader.innerHTML = t("🗿 <b>Totem Kuleler</b>") + `<br><span class="hint">${t("Geliştirdikçe açılır; savaşta düğmeyle dikilir, süre bitince söner.")}</span>`;
      content.appendChild(toHeader);
      const toKutu = document.createElement("div");
      toKutu.className = "totem-kutu";
      toKutu.innerHTML = totemListeHTML(activeChar);
      content.appendChild(toKutu);
    }

    // Efsane özellikler: pahalı, kalıcı (para ile)
    const efHeader = document.createElement("div");
    efHeader.className = "upgrade-header";
    efHeader.innerHTML = uiSimgeHTML("efsane-sandik", "", "") + t("✨ <b>Efsane Özellikler</b>");
    content.appendChild(efHeader);
    const ozellikler = [
      { key: "bot1", ad: t("🤖 Yardımcı Bot"), desc: t("6. bölümden sonra da yanında savaşır. (İlk 5 bölümde herkese gelir.)"), cost: DENGE.bot1Fiyat },
      { key: "extraBot", ad: t("🤖 İkinci Bot"), desc: t("Yanında ikinci bir yardımcı bot savaşır."), cost: 250000 },
      { key: "extraHeart", ad: t("❤️ Fazladan Kalp"), desc: t("Bütün karakterlerde azami kalp 3 yerine 4 olur."), cost: 80000 },
      { key: "balon", ad: t("🎈 Bombardıman Balonu"), desc: t("Düğmesine basınca kalkar, doğrudan hayaletlerin üstüne gider ve hedefini izleyen bombalar yağdırır. 90 saniyede yeniden şarj olur."), cost: DENGE.balonFiyat },
      { key: "kayik", ad: t("🛶 Beri'nin Kayığı"), desc: t("Beri suyun üstünden kayığıyla geçer. Bölge temizlenmeden karşı kıyıya çıkamaz."), cost: KYK.BEDEL }, // KYK1
    ];
    ozellikler.forEach((oz) => {
      const item = document.createElement("div");
      item.className = "shop-item";
      item.style.border = "2px solid #fbbf24";
      item.style.boxShadow = "0 0 10px rgba(251,191,36,0.35)";
      const icon = document.createElement("div");
      icon.className = "item-icon";
      icon.innerHTML = oz.key === "kayik" ? `<img src="gorsel/kayik/simge.webp" alt="" width="52" height="52">` : oz.key === "bot1" ? uiSimgeHTML("bot", "🤖", t("Yardımcı Bot")) : oz.key === "extraBot" ? uiSimgeHTML("bot", "🤖", t("İkinci Bot")) : oz.key === "balon" ? uiSimgeHTML("balon-simge", "🎈", t("Bombardıman Balonu")) : uiSimgeHTML("gel-can", "❤️", t("Fazladan Kalp"));
      item.appendChild(icon);
      const info = document.createElement("div");
      info.className = "item-info";
      info.innerHTML = `<div class="item-name">${oz.ad} <span style="color:#fbbf24">${t("✨ Efsane")}</span></div><div class="item-desc">${oz.desc}</div>`;
      item.appendChild(info);
      const btn = document.createElement("button");
      if ((oz.key === "extraBot" || oz.key === "bot1") && online.mode) {
        btn.textContent = t("Yalnız tek kişilik");
        btn.disabled = true;
      } else if (oz.key === "extraBot" && !save.bot1 && !save.extraBot) { // DNG2: ikinci bot, ilk bot alınmadan satılmaz
        btn.textContent = t("Önce Yardımcı Bot");
        btn.disabled = true;
      } else if (save[oz.key]) {
        btn.textContent = t("✓ Alındı");
        btn.disabled = true;
      } else {
        btn.textContent = `💰 ${oz.cost}`;
        btn.disabled = save.para < oz.cost;
        btn.onclick = () => {
          if (save.para < oz.cost) return;
          save.para -= oz.cost;
          save[oz.key] = true;
          persistSave();
          efsaneHemenUygula(oz.key); // K3: süren oyunda hemen etkili
          refreshShop();
          efsaneKutlama();
          konfetiPatlat();
          showToast(t("✨ {ad} alındı!", { ad: oz.ad }));
          audio.buy();
        };
      }
      item.appendChild(btn);
      if (save[oz.key]) akiPariltiEkle(item);
      content.appendChild(item);
    });
    if (typeof botTamirSatiri === "function" && (save.bot1 || save.extraBot)) content.appendChild(botTamirSatiri()); // BDY1
    if (typeof tavaMagazaSatiri === "function") content.appendChild(tavaMagazaSatiri()); // TAV1
  } else if (currentShopTab === "ammo") {
    const activeChar = save.selectedChar;
    const charName = (CHARACTERS[activeChar] || { name: t("Avcı") }).name;
    const stock = ensureAmmoStock(activeChar);

    const header = document.createElement("div");
    header.className = "upgrade-header";
    header.innerHTML = t("🎯 <b>{ad}</b> için cephane", { ad: charName }) + `<br><span class="hint">${t("(Tek kullanımlık · karakter başına ayrı stok · max 9)")}</span>`;
    content.appendChild(header);

    Object.keys(WEAPONS).forEach((key) => {
      const w = WEAPONS[key];
      const own = stock[key] || 0;
      const item = document.createElement("div");
      item.className = "shop-item";

      const icon = document.createElement("div");
      icon.className = "item-icon";
      if (typeof esyaSimgesiHTML === "function") icon.innerHTML = esyaSimgesiHTML(key, w.icon, w.name); // resim ya da emoji
      else icon.textContent = w.icon;
      item.appendChild(icon);

      const info = document.createElement("div");
      info.className = "item-info";
      info.innerHTML = `<div class="item-name">${w.name} <span style="opacity:0.7">x${own}/${w.max}</span></div>
                        <div class="item-desc">${w.desc}</div>`;
      item.appendChild(info);

      const btn = document.createElement("button");
      if (own >= w.max) {
        btn.textContent = t("DOLU");
        btn.disabled = true;
      } else {
        btn.textContent = `💰 ${w.cost}`;
        btn.disabled = save.para < w.cost;
        btn.onclick = () => {
          if (save.para >= w.cost) {
            save.para -= w.cost;
            stock[key] = (stock[key] || 0) + 1;
            persistSave();
            refreshShop();
            showToast(`${w.icon} ${w.name} +1`);
            audio.buy();
          }
        };
      }
      item.appendChild(btn);
      content.appendChild(item);
    });
  } else if (currentShopTab === "guns") {
    const header = document.createElement("div");
    header.className = "upgrade-header";
    header.innerHTML = t("🔫 <b>Silahlar</b> — bütün karakterler kullanır") + `<br><span class="hint">${t("(Oyunda 🎒 Envanter'e dokunup silah değiştir)")}</span>`;
    content.appendChild(header);

    const takili = equippedGun();
    const satir = (key, ad, aciklama, resim) => {
      const g = GUNS[key];
      const item = document.createElement("div");
      item.className = "shop-item";
      if (key) item.dataset.gun = key;
      if (g && g.nadir) item.classList.add("ant-nadir"); // AZR4: nadir silah çerçevesi (avci-nadir.css)
      if (g && g.efsane) {
        item.style.border = "2px solid #fbbf24";
        item.style.boxShadow = "0 0 12px rgba(251,191,36,0.45)";
      }
      const icon = document.createElement("div");
      icon.className = "item-icon";
      if (g && g.nadir && typeof avciNadirSimgeHtml === "function") { // AZR4: nadir silah simgesi (resim ya da emoji)
        icon.innerHTML = avciNadirSimgeHtml(key, g.emoji, 40);
      } else if (g && g.efsane && !(typeof gorsel === "function" && gorsel(`silah-${key}`)) &&
          !(typeof silah3d === "function" && silah3d(key))) {
        icon.textContent = g.emoji || "✨";
        icon.style.fontSize = "26px";
        icon.style.display = "flex";
        icon.style.alignItems = "center";
        icon.style.justifyContent = "center";
      } else {
        icon.style.backgroundImage = `url(${resim})`;
        icon.style.backgroundSize = "contain";
        icon.style.backgroundRepeat = "no-repeat";
        icon.style.backgroundPosition = "center";
      }
      icon.style.height = "44px";
      item.appendChild(icon);
      const info = document.createElement("div");
      info.className = "item-info";
      const rozet = g && g.efsane ? ` <span style="color:#fbbf24">${t("✨ Efsane")}</span>` : g && g.nadir ? ` <span class="ant-rozet">${t("✨ Nadir")}</span>` : "";
      info.innerHTML = `<div class="item-name">${ad}${rozet}</div><div class="item-desc">${aciklama}</div>`;
      item.appendChild(info);
      const btn = document.createElement("button");
      if (g && g.nadir && !save.ownedGuns[key]) { // AZR4: nadir silah satılmaz
        btn.textContent = t("🔒 Yalnız nadir sandıktan");
        btn.disabled = true;
      } else if (key && !save.ownedGuns[key]) {
        btn.textContent = `💰 ${g.cost}`;
        btn.disabled = save.para < g.cost;
        btn.onclick = () => {
          if (save.para < g.cost) return;
          save.para -= g.cost;
          save.ownedGuns[key] = true;
          equipGun(key);
          refreshShop();
          if (g.efsane) efsaneKutlama();
          konfetiPatlat();
          showToast(t("🔫 {ad} alındı ve takıldı!", { ad: g.name }));
          audio.buy();
        };
      } else if (takili === key) {
        btn.textContent = t("✓ Takılı");
        btn.disabled = true;
      } else {
        btn.textContent = t("Tak");
        btn.onclick = () => { equipGun(key); refreshShop(); showToast(`🎒 ${ad}`); };
      }
      item.appendChild(btn);
      if (g && g.efsane && save.ownedGuns[key]) akiPariltiEkle(item);
      content.appendChild(item);
    };
    satir("", t("Normal silah"), t("Karakterin kendi silahı ve mermisi."), charIconUrl(save.selectedChar));
    Object.keys(GUNS).forEach((key) => satir(key, GUNS[key].name, GUNS[key].desc, gunIconUrl(key)));
  } else if (currentShopTab === "armor") {
    // AZR1b: avcı zırhları: rastgele tezgâh ve onarım (avci-zirh.js)
    if (typeof avciZirhDukkanCiz === "function") avciZirhDukkanCiz(content);
  } else if (currentShopTab === "pets") {
    // Petler (pet.js): biri yanına alınır, oyunda hayaletlere saldırır
    const header = document.createElement("div");
    header.className = "upgrade-header";
    header.innerHTML = t("🐾 <b>Petler</b> — yanında koşar, hayaletlere saldırır");
    content.appendChild(header);
    const secili = petSecili();
    const satir = (key) => {
      const item = document.createElement("div");
      item.className = "shop-item";
      const icon = document.createElement("div");
      icon.className = "item-icon";
      if (key) icon.appendChild(petSimgesi(key)); else icon.textContent = "🚫";
      item.appendChild(icon);
      const info = document.createElement("div");
      info.className = "item-info";
      const pt = PETLER[key];
      info.innerHTML = key ? `<div class="item-name">${pt.ad} · ❤️ ${pt.can}</div><div class="item-desc">${pt.desc}</div>`
        : `<div class="item-name">${t("Petsiz")}</div><div class="item-desc">${t("Yalnız savaş.")}</div>`;
      item.appendChild(info);
      const btn = document.createElement("button");
      if (key && !save.ownedPets[key]) {
        btn.textContent = `💰 ${pt.cost}`;
        btn.disabled = save.para < pt.cost;
        btn.onclick = () => {
          if (save.para < pt.cost) return;
          save.para -= pt.cost;
          save.ownedPets[key] = true;
          save.pet = key;
          persistSave();
          refreshShop();
          konfetiPatlat();
          showToast(t("🐾 {ad} artık yanında!", { ad: pt.ad }));
          audio.buy();
        };
      } else if (secili === key) {
        btn.textContent = t("✓ Yanında");
        btn.disabled = true;
      } else {
        btn.textContent = key ? t("Yanına al") : t("Bırak");
        btn.onclick = () => { save.pet = key; persistSave(); refreshShop(); if (key) showToast(`${pt.simge} ${pt.ad}`); };
      }
      item.appendChild(btn);
      content.appendChild(item);
    };
    satir("");
    Object.keys(PETLER).forEach(satir);
  } else {
    // Kostümler
    Object.keys(COSTUMES).forEach((charKey) => {
      COSTUMES[charKey].forEach((cos, idx) => {
        if (idx === 0) return; // ilk kostüm zaten ücretsiz
        const owned = save.unlockedCostumes[charKey].includes(idx);
        const item = document.createElement("div");
        item.className = "shop-item";
        if (cos.efsane) {
          item.style.border = "2px solid #fbbf24";
          item.style.boxShadow = "0 0 12px rgba(168,85,247,0.55)";
        }

        const cv = document.createElement("canvas");
        cv.width = 50; cv.height = 60;
        const ctx = cv.getContext("2d");
        drawCharacter(ctx, charKey, idx, 25, 40, 56, 0, 0, 0, 0, "", null, null, null, pozluSimge(charKey, idx)); // PZM1
        const icon = document.createElement("div");
        icon.className = "item-icon";
        icon.style.backgroundImage = `url(${cv.toDataURL()})`;
        icon.style.backgroundSize = "contain";
        icon.style.backgroundRepeat = "no-repeat";
        icon.style.backgroundPosition = "center";
        icon.style.height = "50px";
        item.appendChild(icon);

        const info = document.createElement("div");
        info.className = "item-info";
        const cosRozet = cos.efsane ? ` <span style="color:#fbbf24">${t("✨ Efsane")}</span>` : "";
        info.innerHTML = `<div class="item-name">${CHARACTERS[charKey].name} - ${cos.name}${cos.name === EFSANE_KOSTUM.name ? "" : cosRozet}</div>
                          <div class="item-desc">${t("Kostüm")}</div>`;
        item.appendChild(info);

        const btn = document.createElement("button");
        if (owned) {
          if (save.selectedCostume[charKey] === idx) {
            btn.textContent = t("✓ Aktif");
            btn.disabled = true;
          } else {
            btn.textContent = t("Giy");
            btn.onclick = () => {
              save.selectedCostume[charKey] = idx;
              persistSave();
              refreshShop();
              showToast(t("Kostüm değişti!"));
            };
          }
        } else {
          btn.textContent = `💎 ${cos.cost}`;
          btn.disabled = save.elmas < cos.cost;
          btn.onclick = () => {
            if (save.elmas >= cos.cost) {
              save.elmas -= cos.cost;
              save.unlockedCostumes[charKey].push(idx);
              save.selectedCostume[charKey] = idx;
              persistSave();
              refreshShop();
              if (cos.efsane) { efsaneKutlama(); audio.buy(); }
              konfetiPatlat();
              showToast(t("🎉 Yeni kostüm!"));
              audio.unlock();
            }
          };
        }
        item.appendChild(btn);
        if (owned && cos.efsane) akiPariltiEkle(item);

        content.appendChild(item);
      });
    });
  }
  akiListeGiris(content, ".shop-item");
}

// ====== STAT HESAPLAMA ======
function getCharUpgrades(charKey) {
  if (save.upgradesByChar && save.upgradesByChar[charKey]) return save.upgradesByChar[charKey];
  return { speed: 0, damage: 0, fireRate: 0, range: 0 };
}

function computeStats(charKey) {
  const c = CHARACTERS[charKey];
  const u = getCharUpgrades(charKey);
  return {
    speed: c.baseSpeed * (1 + DENGE.hizYuzde[Math.max(0, Math.min(u.speed | 0, 10))] / 100), // DNG2: azalan getiri, sv10 +%40
    damage: c.baseDamage + u.damage,
    fireDelay: Math.round(c.baseFireDelay - (c.baseFireDelay - 150) * Math.min(u.fireRate, 10) / 10),
    range: c.baseRange + u.range * 35,
  };
}

// ====== TOAST ======
let toastTimer, toastZamani = 0;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("ortulu"); // TTR1
  t.classList.add("show");
  toastZamani = performance.now();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
  audio.toast();
}

// 3.16.0: ekran ya da pencere değişince önceki ekranın bildirimi yeni ekranın üstünde kalmasın. Ekran değişmeden hemen
// önce gösterilen bildirim (ör. "kopyalandı", sonra geri dönüş) yeni ekranda kalır.
// BUF1: dar bildirim şeridi (ilerleme çubuğunun hemen altı, üst orta). Tıklamayı engellemez; ~1,9 sn.
let bnrZamanlayici = null;
function showBanner(metin, simgeAnahtari, emoji) {
  const el = document.getElementById("bnr-serit");
  if (!el) { showToast(`${emoji || ""} ${metin}`.trim()); return; }
  // Simge yüklenmiş resmin kendi adresinden alınır (paketlenmiş sürümde gorsel/<anahtar>.webp dosyası olmayabilir: kırık resim)
  const im = simgeAnahtari && typeof gorsel === "function" ? gorsel(simgeAnahtari) : null;
  const src = im && im.src && !/["<>]/.test(im.src) ? im.src : "";
  const simge = src ? `<img class="ui-simge" src="${src}" alt="" draggable="false">` : (emoji || "");
  el.innerHTML = `<span class="bnr-simge${simge.startsWith("<img") ? " bnr-resim" : ""}" aria-hidden="true">${simge}</span><span class="bnr-metin"></span>`;
  el.querySelector(".bnr-metin").textContent = metin;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  document.body.classList.add("bnr-acik");
  clearTimeout(bnrZamanlayici);
  bnrZamanlayici = setTimeout(() => { el.classList.remove("show"); document.body.classList.remove("bnr-acik"); }, 1900);
  audio.toast();
}

// BUF1: aktif güç simgeleri. Süre/uzatma/duraklatma mantığı değişmez (power.expires); yalnız sunum.
// YSG1: karakter gücünün yanında süreli yetenekler de (görünmezlik, kasırga, dondurma, mitralyöz; bildirim.js yetenekSureleri)
// alt alta dizilir; her birinin yanında kalan saniye yazar.
function bufGuncelle(power) {
  const kap = document.getElementById("power-bar");
  if (!kap) return;
  const simdi = performance.now();
  const liste = typeof yetenekSureleri === "function" ? yetenekSureleri(simdi) : [];
  if (power) liste.unshift({ k: "guc", power, kalan: Math.max(0, power.expires - simdi), sure: power.duration || 15000, ad: power.name, simge: () => uiSimgeHTML(`guc-${power.type}`, power.icon, "") });
  let degisti = false;
  for (let i = kap.children.length - 1; i >= 0; i--) {
    const el = kap.children[i];
    if (!liste.some((y) => y.k === el._k && y.power === el._power)) { el.remove(); degisti = true; }
  }
  for (const y of liste) {
    let el = null;
    for (const c of kap.children) if (c._k === y.k) { el = c; break; }
    if (!el) {
      el = document.createElement("div");
      el.className = "buf";
      el._k = y.k; el._power = y.power;
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", y.ad);
      el.innerHTML =
        `<span class="buf-halka power-ring" aria-hidden="true"><span class="buf-ic">${y.simge()}</span><span class="buf-sweep"></span></span>` +
        `<span class="buf-sn" dir="ltr"></span><span class="buf-ad"></span>`;
      el.querySelector(".buf-ad").textContent = y.ad;
      kap.appendChild(el); degisti = true;
    }
    const oran = Math.max(0, Math.min(1, y.kalan / y.sure));
    if (!(Math.abs((el._oran ?? -1) - oran) < 0.004)) {
      el._oran = oran;
      el.querySelector(".buf-halka").style.setProperty("--ae-p", String(oran));
    }
    const sn = Math.ceil(y.kalan / 1000);
    if (el._sn !== sn) { el._sn = sn; el.querySelector(".buf-sn").textContent = String(sn); }
    el.classList.toggle("bitiyor", y.kalan < 2000);
  }
  if (degisti && typeof naraSeritYerlestir === "function") naraSeritYerlestir(); // TTR1: simgeler küçük ülke haritasının altında kalmaz
}

function eskiToastuKapat() {
  if (performance.now() - toastZamani < 300) return;
  const el = document.getElementById("toast");
  if (el) el.classList.remove("show");
}

// ====== OYUN MOTORU ======
const game = {
  running: false,
  paused: false,
  canvas: null,
  ctx: null,
  W: 0, H: 0,
  worldW: SBT.dunyaW,
  worldH: SBT.dunyaH,
  camera: { x: 0, y: 0 },
  mantikKamera: { x: 0, y: 0 }, // KMR1: denge için eski görüş alanı kamerası
  player: null,
  ghosts: [],
  projectiles: [],
  pickups: [],
  _alindi: [], // host: onaylanan değerli toplamalar [kimlik, oyuncu] (son 20)
  walls: [],
  waters: [],
  particles: [],
  effects: [],
  spikes: [],
  lavas: [],
  enemyProjectiles: [],
  boss: null,
  spawnTimer: 0,
  level: 1,
  dunyaTuru: false, // Dünya Turu kipi: bölüm = rota sırası, tema ve engeller ülkeden (dunya-turu.js)
  levelTimer: 0,
  levelDuration: 25, // saniye
  ghostsRequired: 8,
  ghostsCaught: 0,
  totalCaught: 0,
  runPara: 0,
  runElmas: 0,
  runZumrut: 0,
  lastFire: 0,
  inputDir: { x: 0, y: 0 },
  lastFrame: 0,
};

// Engellerin "oyuncuya yakın olmasın" merkezi. Çevrimiçi oyunda herkesin konumu farklı olduğundan dünya
// merkezi kullanılır; yoksa host ile katılanın haritası ayrışır ve katılanın ekranında hayalet duvarın
// içinde görünür, mermisi duvara çarpar. Oyun başında (startGame) önceki turun konumu da kullanılmaz.
function layoutCenter() {
  if (game.player && !online.mode) return { cx: game.player.x, cy: game.player.y };
  return { cx: game.worldW / 2, cy: game.worldH / 2 };
}

// (x, y) engel içindeyse en yakın boş noktayı bulur: halka halka dışa doğru arar.
// blocked(x, y, r) varsayılanı duvarlardır. Hiç yer yoksa dünya merkezine en yakın boş ızgara noktası.
function freeSpot(x, y, r, blocked) {
  blocked = blocked || collidesWalls;
  const minX = 30 + r, maxX = game.worldW - 30 - r;
  const minY = 30 + r, maxY = game.worldH - 30 - r;
  const clampX = (v) => Math.max(minX, Math.min(maxX, v));
  const clampY = (v) => Math.max(minY, Math.min(maxY, v));
  x = clampX(x); y = clampY(y);
  if (!blocked(x, y, r)) return { x, y };
  for (let d = 16; d <= 480; d += 16) {
    const steps = Math.max(8, Math.round((2 * Math.PI * d) / 24));
    const a0 = Math.random() * Math.PI * 2;
    for (let k = 0; k < steps; k++) {
      const a = a0 + (k / steps) * Math.PI * 2;
      const tx = clampX(x + Math.cos(a) * d), ty = clampY(y + Math.sin(a) * d);
      if (!blocked(tx, ty, r)) return { x: tx, y: ty };
    }
  }
  let best = { x: game.worldW / 2, y: game.worldH / 2 }, bestD = Infinity;
  for (let gx = minX; gx <= maxX; gx += 20) {
    for (let gy = minY; gy <= maxY; gy += 20) {
      if (blocked(gx, gy, r)) continue;
      const dd = Math.hypot(gx - x, gy - y);
      if (dd < bestD) { bestD = dd; best = { x: gx, y: gy }; }
    }
  }
  return best;
}

// FIX1: hayaletin çevresinde 8 yönde 24 px serbestlik var mı? (hareket kodu yalnız duvarları engel sayar)
function hayaletYolAcik(x, y, r) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (!collidesWalls(x + Math.cos(a) * 24, y + Math.sin(a) * 24, r)) return true;
  }
  return false;
}

// Sıkışan doğum noktası çevresinde (30-90 px) serbest yönü olan bir yer ara.
function hayaletYakinYer(x, y, r) {
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2, rr = 30 + Math.random() * 60;
    const p = freeSpot(x + Math.cos(a) * rr, y + Math.sin(a) * rr, r);
    if (hayaletYolAcik(p.x, p.y, r)) return p;
  }
  return null;
}

const HYOL_HUC = 20;
const HYOL_MENZIL = 50;        // BFS hedeften en çok 50 hücre (1000 px) yayılır; daha uzaktaki hayalet dümdüz gelir
const HYOL_SONSUZ = 65535;
const HYOL_YARICAPLAR = [22, 14, 44]; // hayalet, boss minyonu, boss
const SUZUL_BEKLE = 1.5;
const SUZUL_HIZ = 70 * HIZ_ORAN;
const hayaletIzgaralar = new Map();
const hayaletAlanlar = [];
let hayaletIzgaraSurum = 0, hayaletKuyruk = null; // BFS kuyruğu yeniden kullanılır

// Yarıçapa ve haritaya göre tembel çarpışma ızgarası.
function hayaletIzgara(r) {
  const kopru = (game.kopruAcik || []).join(",");
  let G = hayaletIzgaralar.get(r);
  if (!G || G.walls !== game.walls || G.wallCount !== game.walls.length ||
      G.w !== game.worldW || G.h !== game.worldH || G.kopru !== kopru) {
    const nx = Math.ceil(game.worldW / HYOL_HUC), ny = Math.ceil(game.worldH / HYOL_HUC);
    // TAK1: yalnız köprü değiştiyse hücreler taşınır; durumu değişen köprünün kutusu (bir hücre paylı) yeniden hesaplanır
    let kapali;
    if (G && G.walls === game.walls && G.wallCount === game.walls.length &&
        G.w === game.worldW && G.h === game.worldH && G.kopru !== kopru) {
      const eski = G.kopru.split(","), yeni = kopru.split(",");
      if (eski.length === yeni.length) {
        kapali = G.kapali.slice();
        for (let i = 0; i < yeni.length; i++) {
          if (eski[i] === yeni[i]) continue;
          const k = game._yolculukDuzen && game._yolculukDuzen.zones[i] && game._yolculukDuzen.zones[i].gate;
          if (!k) { kapali = undefined; break; }
          for (let ix = 0; ix < nx; ix++) {
            const x = (ix + 0.5) * HYOL_HUC;
            if (!(x > k.x0 - 6 - r - HYOL_HUC && x < k.x1 + 6 + r + HYOL_HUC)) continue;
            for (let iy = 0; iy < ny; iy++) {
              const y = (iy + 0.5) * HYOL_HUC;
              if (y > k.bridgeY0 - r - HYOL_HUC && y < k.bridgeY1 + r + HYOL_HUC) kapali[iy * nx + ix] = -1;
            }
          }
        }
      }
    }
    let soguk = nx * ny;
    if (kapali) {
      soguk = 0;
      for (const v of kapali) if (v === -1) soguk++;
    } else {
      kapali = new Int8Array(nx * ny).fill(-1);
    }
    G = { nx, ny, kapali, soguk, surum: ++hayaletIzgaraSurum,
      walls: game.walls, wallCount: game.walls.length, w: game.worldW, h: game.worldH, kopru };
    hayaletIzgaralar.set(r, G);
  }
  return G;
}

function hayaletHucreKapali(G, r, ix, iy) {
  if (ix < 0 || iy < 0 || ix >= G.nx || iy >= G.ny) return true;
  const c = iy * G.nx + ix;
  if (G.kapali[c] < 0) {
    G.kapali[c] = collidesWalls((ix + 0.5) * HYOL_HUC, (iy + 0.5) * HYOL_HUC, r) ? 1 : 0;
    G.soguk--;
  }
  return G.kapali[c] === 1;
}

function hayaletGorus(G, r, x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
  for (let i = 0; i <= n; i++) {
    const ix = Math.floor((x0 + (x1 - x0) * i / n) / HYOL_HUC);
    const iy = Math.floor((y0 + (y1 - y0) * i / n) / HYOL_HUC);
    if (hayaletHucreKapali(G, r, ix, iy)) return false;
  }
  return true;
}

// Hedeften yayılan ortak uzaklık alanı.
function hayaletAlan(G, r, tx, ty, now) {
  const hx = Math.floor(tx / HYOL_HUC), hy = Math.floor(ty / HYOL_HUC);
  const hucre = hy * G.nx + hx;
  for (const k of hayaletAlanlar) {
    if (k.r !== r || k.surum !== G.surum) continue;
    if (k.hucre === hucre || (now - k.t < 400 &&
        Math.abs(k.hucre % G.nx - hx) <= 1 && Math.abs(Math.floor(k.hucre / G.nx) - hy) <= 1)) return k.alan;
  }
  const alan = new Uint16Array(G.nx * G.ny).fill(HYOL_SONSUZ);
  if (!hayaletKuyruk || hayaletKuyruk.length < alan.length) hayaletKuyruk = new Int32Array(alan.length);
  const kuyruk = hayaletKuyruk;
  let son = 0;
  for (let iy = hy - 2; iy <= hy + 2; iy++) {
    for (let ix = hx - 2; ix <= hx + 2; ix++) {
      if (hayaletHucreKapali(G, r, ix, iy)) continue;
      const c = iy * G.nx + ix;
      alan[c] = 0; kuyruk[son++] = c;
    }
  }
  for (let q = 0; q < son; q++) {
    const c = kuyruk[q], ix = c % G.nx, iy = Math.floor(c / G.nx);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const jx = ix + ox, jy = iy + oy, j = jy * G.nx + jx;
        if (Math.abs(jx - hx) > HYOL_MENZIL || Math.abs(jy - hy) > HYOL_MENZIL) continue;
        if (alan[j] !== HYOL_SONSUZ || hayaletHucreKapali(G, r, jx, jy)) continue;
        if (ox && oy && (hayaletHucreKapali(G, r, jx, iy) || hayaletHucreKapali(G, r, ix, jy))) continue;
        alan[j] = alan[c] + 1; kuyruk[son++] = j;
      }
    }
  }
  if (hayaletAlanlar.length >= 6) hayaletAlanlar.shift();
  hayaletAlanlar.push({ r, surum: G.surum, hucre, t: now, alan });
  return alan;
}

// TAK1: bölüm kurulurken avcının BFS penceresi üç yarıçap için bir kez doldurulur (oyun ortasında soğuk BFS olmasın)
function hayaletIzgaraHazirla() {
  const g = hayaletIzgaraHazirlaAdim();
  while (!g.next().done);
}
function* hayaletIzgaraHazirlaAdim() {
  if (online.mode === "client" || !game.player || !game.walls) return;
  const hx = Math.floor(game.player.x / HYOL_HUC);
  for (const r of HYOL_YARICAPLAR) {
    const G = hayaletIzgara(r);
    for (let ix = Math.max(0, hx - HYOL_MENZIL - 2); ix <= Math.min(G.nx - 1, hx + HYOL_MENZIL + 2); ix++) {
      for (let iy = 0; iy < G.ny; iy++) {
        if (G.kapali[iy * G.nx + ix] < 0) hayaletHucreKapali(G, r, ix, iy);
      }
    }
    yield;
  }
}

const hayaletMesafe = (x, y, r) => engelMesafesi(game.walls, x, y, r);
function hayaletHareket(g, tx, ty, hedefVar, hiz, dt, now, itmeAktif) {
  const r = g.r, G = hayaletIzgara(r);
  if (g._suzul) {
    g._suzul.t += dt;
    const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
    if (d > 2) {
      const adim = Math.min(d, Math.max(hiz, SUZUL_HIZ) * dt);
      g.x += dx / d * adim; g.y += dy / d * adim;
    }
    g.x = Math.max(30 + r, Math.min(game.worldW - 30 - r, g.x));
    g.y = Math.max(30 + r, Math.min(game.worldH - 30 - r, g.y));
    if (g._suzul.t >= 0.3 && !collidesWalls(g.x, g.y, r) &&
        (hayaletGorus(G, r, g.x, g.y, tx, ty) ||
         hayaletAlan(G, r, tx, ty, now)[Math.floor(g.y / HYOL_HUC) * G.nx + Math.floor(g.x / HYOL_HUC)] < HYOL_SONSUZ ||
         g._suzul.t >= 1.5)) {
      g._suzul = null;
      g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
    }
    return;
  }

  if (hiz > 0) {
    let yonX = tx, yonY = ty;
    if (hedefVar && !hayaletGorus(G, r, g.x, g.y, tx, ty)) {
      const alan = hayaletAlan(G, r, tx, ty, now);
      let ix = Math.floor(g.x / HYOL_HUC), iy = Math.floor(g.y / HYOL_HUC);
      const c = iy * G.nx + ix;
      if (alan[c] === HYOL_SONSUZ) {
        let en = Infinity;
        for (let jy = iy - 2; jy <= iy + 2; jy++) {
          for (let jx = ix - 2; jx <= ix + 2; jx++) {
            if (jx < 0 || jy < 0 || jx >= G.nx || jy >= G.ny || alan[jy * G.nx + jx] === HYOL_SONSUZ) continue;
            const x = (jx + 0.5) * HYOL_HUC, y = (jy + 0.5) * HYOL_HUC;
            const puan = alan[jy * G.nx + jx] * HYOL_HUC + Math.hypot(x - g.x, y - g.y);
            if (puan < en) { en = puan; yonX = x; yonY = y; }
          }
        }
      } else {
        for (let adim = 0; adim < 6; adim++) {
          let en = alan[iy * G.nx + ix], enD = Infinity, ex = ix, ey = iy;
          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
              const jx = ix + ox, jy = iy + oy;
              if (jx < 0 || jy < 0 || jx >= G.nx || jy >= G.ny) continue;
              const v = alan[jy * G.nx + jx];
              if (v >= alan[iy * G.nx + ix] || v > en) continue;
              if (ox && oy && (hayaletHucreKapali(G, r, jx, iy) || hayaletHucreKapali(G, r, ix, jy))) continue;
              const d = Math.hypot((jx + 0.5) * HYOL_HUC - tx, (jy + 0.5) * HYOL_HUC - ty);
              if (v < en || d < enD) { en = v; enD = d; ex = jx; ey = jy; }
            }
          }
          if (ex === ix && ey === iy) break;
          ix = ex; iy = ey;
          const x = (ix + 0.5) * HYOL_HUC, y = (iy + 0.5) * HYOL_HUC;
          if (adim === 0 || hayaletGorus(G, r, g.x, g.y, x, y)) { yonX = x; yonY = y; }
        }
      }
    }
    const dx = yonX - g.x, dy = yonY - g.y, d = Math.hypot(dx, dy) || 1;
    kayarakYuru(g, dx / d * hiz * dt, dy / d * hiz * dt, collidesWalls, hayaletMesafe);
  }

  if (g._sikisBasX === undefined) {
    g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
  }
  if (!itmeAktif && collidesWalls(g.x, g.y, r)) {
    g._suzul = { t: 0 };
  } else if (hedefVar && !itmeAktif && hiz > 0 && Math.hypot(tx - g.x, ty - g.y) > r + 30) {
    g._sikisSay += dt;
    if (Math.hypot(g.x - g._sikisBasX, g.y - g._sikisBasY) > Math.min(16, hiz * 0.6)) { // yavaş hayalet (yumuşak başlangıç) sıkışmış sayılmaz
      g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
    }
    if (g._sikisSay >= SUZUL_BEKLE) {
      g._suzul = { t: 0 }; g._sikisSay = 0;
    }
  } else {
    g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0;
  }
}

// BAS2: buildWalls eşzamanlı sarmalayıcı; asıl iş aşamalı üreteç (yolculuk haritası adım adım, yield'ler arasında ~25 ms'yi aşmaz)
function buildWalls() {
  const g = buildWallsAdim();
  while (!g.next().done);
}
function* buildWallsAdim() {
  if (typeof engelTuvalleriBirak === "function") engelTuvalleriBirak(); // GPU1: eski bölümün engel resimleri (listeler yenilenecek)
  if (typeof dunyaBoyutunuAyarla === "function") dunyaBoyutunuAyarla();
  if (typeof yolculukAcik === "function" && yolculukAcik() && typeof yolculukHaritaKur === "function") {
    if (typeof yolculukHaritaKurAdim === "function") yield* yolculukHaritaKurAdim(); else yolculukHaritaKur();
    return;
  }
  game.yuvalar = [];
  const W = game.worldW, H = game.worldH;
  game.walls = [];
  // Dış sınır
  game.walls.push({ x: 0, y: 0, w: W, h: 30 });
  game.walls.push({ x: 0, y: H - 30, w: W, h: 30 });
  game.walls.push({ x: 0, y: 0, w: 30, h: H });
  game.walls.push({ x: W - 30, y: 0, w: 30, h: H });

  // İçerideki engeller — bölüme göre farklı seed
  const seed = 7 + game.level * 13;
  function rand(n) { return ((Math.sin((seed + n) * 99.123) + 1) / 2); }
  const blockCount = Math.min(10, 6 + Math.floor((game.level - 1) / 2));
  const { cx, cy } = layoutCenter();
  for (let i = 0; i < blockCount; i++) {
    const w = 80 + rand(i) * 100;
    const h = 80 + rand(i + 50) * 100;
    const x = 100 + rand(i * 3) * (W - 200 - w);
    const y = 100 + rand(i * 7) * (H - 200 - h);
    // Oyuncunun bulunduğu yere çok yakın olmasın
    if (Math.hypot(x + w/2 - cx, y + h/2 - cy) < 200) continue;
    game.walls.push({ x, y, w, h });
  }
  engelBicimleriniKur();
}

function buildWaters() {
  if (typeof yolculukAcik === "function" && yolculukAcik()) { if (typeof engelBicimleriniKur === "function") engelBicimleriniKur(); return; }
  const W = game.worldW, H = game.worldH;
  game.waters = [];
  const seed = 23 + game.level * 17;
  function rand(n) { return ((Math.sin((seed + n) * 77.456) + 1) / 2); }
  const count = 4;
  const { cx, cy } = layoutCenter();
  let placed = 0;
  for (let i = 0; i < 25 && placed < count; i++) {
    const w0 = 110 + rand(i) * 90;
    const h0 = 80 + rand(i + 31) * 80;
    // Göller ~1,6 kat alan (kenarlar ×1,25); büyük hâli kurallara sığmazsa o göl eski boyunda kalır.
    // Büyük boy için birkaç aday konum denenir (kurallar aynı), sonra eski boya dönülür.
    let eklendi = false;
    for (const [w, h] of [[w0 * 1.25, h0 * 1.25], [w0, h0]]) {
      const deneme = w > w0 ? 40 : 1;
      for (let t = 0; t < deneme; t++) {
        const x = 80 + rand(i * 5 + t * 97) * (W - 160 - w);
        const y = 80 + rand(i * 11 + t * 89) * (H - 160 - h);
        // Oyuncu spawn alanına yakın olmasın
        if (Math.hypot(x + w/2 - cx, y + h/2 - cy) < 200) continue;
        // Duvarlarla çakışmasın
        let overlap = false;
        for (const wall of game.walls) {
          if (x < wall.x + wall.w && x + w > wall.x && y < wall.y + wall.h && y + h > wall.y) {
            overlap = true; break;
          }
        }
        if (overlap) continue;
        game.waters.push({ x, y, w, h });
        placed++;
        eklendi = true;
        break;
      }
      if (eklendi) break;
    }
  }
  engelBicimleriniKur();
}

function collidesWaters(x, y, r) {
  return engelCarpisir(game.waters, x, y, r);
}

function buildHazards() {
  if (typeof yolculukAcik === "function" && yolculukAcik()) { if (typeof engelBicimleriniKur === "function") engelBicimleriniKur(); return; }
  const W = game.worldW, H = game.worldH;
  game.spikes = [];
  game.lavas  = [];
  const lvl = game.level;
  const spikeCount = Math.min(3, Math.floor((lvl - 1) / 2)); // L1-2:0, L3-4:1, L5-6:2, L7+:3
  const lavaCount  = Math.min(2, Math.floor((lvl - 2) / 3)); // L1-4:0, L5-7:1, L8+:2
  const seed = 41 + lvl * 29;
  function rand(n) { return ((Math.sin((seed + n) * 53.317) + 1) / 2); }
  const { cx, cy } = layoutCenter();

  function place(arr, w, h, gap) {
    for (let i = 0; i < 30; i++) {
      const rx = 100 + rand(arr.length * 9 + i * 3) * (W - 200 - w);
      const ry = 100 + rand(arr.length * 11 + i * 7) * (H - 200 - h);
      // Spawn alanına yakın olmasın
      if (Math.hypot(rx + w / 2 - cx, ry + h / 2 - cy) < 240) continue;
      // Duvar/su ile çakışmasın
      let overlap = false;
      const all = game.walls.concat(game.waters, game.spikes, game.lavas);
      for (const o of all) {
        if (rx < o.x + o.w + gap && rx + w + gap > o.x && ry < o.y + o.h + gap && ry + h + gap > o.y) {
          overlap = true; break;
        }
      }
      if (overlap) continue;
      arr.push({ x: rx, y: ry, w, h });
      return;
    }
  }

  for (let i = 0; i < spikeCount; i++) place(game.spikes, 90, 90, 18);
  for (let i = 0; i < lavaCount;  i++) place(game.lavas,  110, 90, 18);
  engelBicimleriniKur();
}

function collidesSpikes(x, y, r) {
  return engelCarpisir(game.spikes, x, y, r);
}

function collidesLavas(x, y, r) {
  return engelCarpisir(game.lavas, x, y, r);
}

let _donguNo = 0; // her startGame yeni döngü açar; eski döngü kendini bitirir (iki döngü aynı anda koşmasın)

// secenek: { tur: true, ulke: <rota sırası> } Dünya Turu'nu o ülkeden başlatır (bölüm = ülke sırası); verilmezse normal oyun
// BAS2: startGame eşzamanlı sarmalayıcıdır (testler ve çevrimiçi yol: dönüşte durum hazır). OYNA düğmesi startGameParcali'yı
// kullanır: aynı üreteç, adımlar arasında tarayıcıya nefes verilir (hiçbir görev ~50 ms'yi aşmaz); bitince ekran açılır.
function startGame(secenek) {
  // OYN1: süren parçalı yükleme (ör. istemcinin bölüm kurulumu) yeni oyunun içine sızmasın: iptal edilir
  _yukleSayaci++; game._yukle = false; game._istemciBolumYukle = false;
  if (typeof bykSifirla === "function") bykSifirla(); // BYK1: eski oyunun geçiş perdesi kalmasın
  if (typeof bulmacaOyunBasi === "function") bulmacaOyunBasi(); // BUL1
  if (typeof magaraOyunBasi === "function") magaraOyunBasi(); // MGR1
  const g = startGameAdim(secenek, false);
  while (!g.next().done);
}
let _yukleSayaci = 0;
let _parcaliIcinde = false;
// Üreteci kareler arasına dağıtır: her görev en çok ~10 ms + tek adım; bitince bitti() çağrılır
function parcaliCalistir(gen, bitti) {
  const no = ++_yukleSayaci;
  ONY1.icinde = false; // yarıda bırakılmış bir önceki yüklemenin bayrağı kalmasın
  const adim = () => {
    if (no !== _yukleSayaci) return; // yeni yükleme eskisinin yerini aldı
    const t0 = performance.now();
    const O = game._yukleOlcum || (game._yukleOlcum = { adim: 0, enUzunAdim: 0, enUzunGorev: 0 });
    _parcaliIcinde = true; // ONY1: üreteç kareler arasına dağıtılıyor (eşzamanlı sarmalayıcılarda false: uzun adımlar atlanır)
    try {
      for (;;) {
        const ta = performance.now();
        const r = gen.next();
        const tb = performance.now();
        // ONY1: avcı pişirme adımının süreleri bölüm kurulumunun ölçüsüne katılmaz (ayrı ölçülür: ONY1.son.enUzunDilim). Soğuk bir
        // pişirme (modelin ilk çizimi: doku yükleme, gölgelendirici) bölünemeyen tek GL işidir; eskiden oyun sırasında oluyordu
        const ony = ONY1.icinde;
        O.adim++; if (!ony && tb - ta > O.enUzunAdim) O.enUzunAdim = tb - ta; // tanı: tek adımın en uzun süresi (ms)
        if (r.done) { if (!ony && tb - t0 > O.enUzunGorev) O.enUzunGorev = tb - t0; game._yukle = false; _parcaliIcinde = false; if (bitti) bitti(); return; }
        if (tb - t0 >= 10) { if (!ony && tb - t0 > O.enUzunGorev) O.enUzunGorev = tb - t0; break; }
      }
    } catch (e) {
      // HB1: bir adım hata verirse yükleme sessizce yarım kalmaz: hata gösterilir, bitiş geri çağrısı yine çalışır
      // (geçiş perdesi ve doğum kilidi açılır; eskiden bölüm "boss yenildi" durumunda kalıyor, hayalet doğmuyordu)
      game._yukle = false; ONY1.icinde = false;
      console.error("parcali", e);
      if (window.showErrBanner) window.showErrBanner("yukle@" + (e.stack || e.message));
      if (bitti) { try { bitti(); } catch (e2) { console.error("parcali bitti", e2); } }
      return;
    }
    finally { _parcaliIcinde = false; }
    setTimeout(adim, 0);
  };
  setTimeout(adim, 0);
}
function startGameParcali(secenek) {
  if (game._yukle) return; // yükleme sürerken ikinci OYNA dokunuşu yok sayılır
  if (typeof bulmacaOyunBasi === "function") bulmacaOyunBasi(); // BUL1
  if (typeof magaraOyunBasi === "function") magaraOyunBasi(); // MGR1
  game._yukle = true; game._yukleOlcum = null;
  parcaliCalistir(startGameAdim(secenek, true), null);
}
function* startGameAdim(secenek, parcali) {
  if (!parcali) showScreen("screen-game");
  if (typeof naraSifirla === "function") naraSifirla(); // NARA1
  if (typeof naraBolum === "function") naraBolum(performance.now()); // NARA2
  // GPU1: önceki oyunun önbellek tuvalleri ana tuvale dokunulmadan önce bırakılır; çözünürlük bir kademe geri denenir
  oyunTuvalleriniBirak();
  cozOyunBasi();
  setupCanvas();
  if (typeof dugmeDuzenUygula === "function") dugmeDuzenUygula(); // DUG1: kayıtlı düğme yerleşimi (kayıt geri yüklenmiş olabilir)

  game.running = true;
  game.paused = false;
  if (muzik.duraklatildi) muzikDuraklat(false); // duraklatılıp menüye dönülen oyunun kısıklığı yeni oyuna taşınmaz
  game.menude = false;   // çevrimiçi menü açık (oyun durmaz)
  game.turBitisi = 0;    // çevrimiçi: herkes hayalet olunca turun biteceği an
  game.inputDir.x = 0; game.inputDir.y = 0;
  game.ghosts = [];
  game.projectiles = [];
  game.enemyProjectiles = [];
  game.pickups = [];
  game.particles = [];
  game.effects = [];
  game.spawnTimer = 0;
  game.dunyaTuru = !!(secenek && secenek.tur);
  game.level = game.dunyaTuru ? ulkeSirada(secenek.ulke).sira : 1;
  game.baslangicBolum = online.mode === "client" ? null : 1; // ortadan katılan istemci: ilk gelen durumun bölümü
  game.turBaslangic = game.level; // Dünya Turu: tamamlanma ödülü bu oyunda geçilen ülkelerden
  game.turOrtadan = game.dunyaTuru && !!secenek.ortadan; // çevrimiçi turda ortadan katılan: tanıtım ve müzik ilk durumla
  game.turBitti = false;
  game.turDevamKalan = game.dunyaTuru ? TUR_DEVAM_HAKKI : 0; // reklamla devam hakkı (dunya-turu.js)
  game.devamBekliyor = false;
  document.getElementById("screen-tur-devam").classList.remove("active");
  document.getElementById("btn-tur-diril").style.display = "none";
  game._turGeciste = false;
  game._turSonraki = null;
  game._turJeton = null;          // önceki oyunun damga/uçak geçişi bu oyunu ilerletmez
  game._turDamgali = null;        // bu oyunda damgası basılmış son ülke (istemci geçişi ve host olma)
  turPerdeleriniKapat();
  game.levelTimer = 0;
  game.ghostsCaught = 0;
  game.totalCaught = 0;
  game.runPara = 0;
  game.runElmas = 0;
  game.runZumrut = 0;
  game.lastFire = 0;
  game.oynananSure = 0; // reklam sıklığı: bu oyunda geçen oyun süresi (sn; duraklatma sayılmaz)

  game.player = null; // önceki turun konumu yeni haritayı etkilemesin
  if (window.HaritaYama) HaritaYama.onden(); // HDZ1: bu haritanın yaması önden çekilir (kurulum beklemez)
  // SND2: sandık ganimeti tuzu her oyunda değişir (1. bölümü yeniden başlatarak aynı ganimet alınamaz); önceki oyunun
  // süreli silahı yanar; ev perdesi (ev işi) yok
  save.sandikSayac = (save.sandikSayac || 0) + 1;
  try { persistSave(); } catch (e) { /* depolama kapalı: sayaç bellekte artar */ }
  game.sandiklar = [];
  game.sureliSilah = null;
  if (typeof tavaSifirla === "function") tavaSifirla(); // TAV1
  game.evPerde = null;
  game.ev = null; // EV2: girilebilir ev (yolculuk haritası kurulumunda yeniden konur)
  yield;
  yield* buildWallsAdim();
  buildWaters();
  buildHazards();
  yield;

  // Oyuncu - güvenli bir alana koy
  const charKey = save.selectedChar;
  const stats = computeStats(charKey);
  const baslangic = (typeof yolculukAcik === "function" && yolculukAcik() && typeof yolculukBaslangic === "function")
    ? yolculukBaslangic() : { x: game.worldW / 2, y: game.worldH / 2 };
  game.player = {
    x: baslangic.x,
    y: baslangic.y,
    r: SBT.oyuncuYaricap,
    hp: save.extraHeart ? 4 : 3,
    maxHp: save.extraHeart ? 4 : 3,
    invuln: 0,
    speed: stats.speed * 60, // px / saniye yerine ölçek
    damage: stats.damage,
    fireDelay: stats.fireDelay,
    range: stats.range,
    charKey: charKey,
    costumeIdx: save.selectedCostume[charKey],
    facing: 0,
    bakisSol: false, // 3D kareler sağa dönük: sola bakarken yatay aynalanır (ateşte hedefe, yoksa yürüme yönüne bakar)
    aci3d: null, // 3D modelin dönüşü (atan2(dx, dy)); hedefe, yoksa hareket yönüne bakar, dururken korunur
    waterImmune: typeof kayikVar === "function" && kayikVar(charKey), // KYK1
    power: null,
    aimRaise: 0,
    shootRecoil: 0,
    gun: equippedGun(),
    botTargetUntil: 0,
  };
  if (typeof audio !== "undefined" && audio.silahHazirla) audio.silahHazirla(game.player.gun || game.player.charKey); // SLS1: oyuncunun silah sesleri (10 sürüm) açılışta tembel yüklenir
  game.healTimer = 0;
  game.pulseTimer = 0;
  // Oyuncu duvar/su içinde kalmasın
  ensurePlayerSafe();
  kameraAniKonumla();
  if (window.HaritaYama) HaritaYama.bolumKuruldu(); // HDZ1: yama üretimden sonra, ızgaralar ve önbellekler kurulmadan önce
  yield* hayaletIzgaraHazirlaAdim(); // TAK1: yol ızgarası bölüm yüklenirken dolar (oyun ortasında soğuk BFS olmasın)
  yield* botIzgaraIsitAdim(); // BOT2: bot yol ızgarası da önden dolar
  if (typeof zeminKatmaniKurAdim === "function") yield* zeminKatmaniKurAdim(); else if (typeof zeminKatmaniKur === "function") zeminKatmaniKur();
  yield;
  if (parcali) showScreen("screen-game");
  spawnBot();
  petKur(); // yanına alınan pet (pet.js)
  havaKur(); // yarasalar ve fırtına bulutu (hava.js)
  if (typeof aracKur === "function") aracKur(); // ARC1: bölümde ~%25 tank (arac.js)
  yield;
  // BAS3: envanter simgesi (charIconUrl) 3D tuvali önizleme boyutuna getirir; TAK2 ısıtmasından SONRA olursa setSize bekleyen
  // GL işini (ısıtmanın pişirmeleri) boşaltmak zorunda kalıyordu (yazılım GL'de 160-200 ms tek adım). Isıtmadan önce, kendi adımında.
  closeInventory();
  refreshInventoryButton();
  yield;
  yield* ilkCizimIsitAdim(); // TAK2: ilk oyun karesi senkron 3D pişirmesin
  yield* avciTamIsitAdim(); // ONY1: kalan avcı duruşları da yükleme sırasında pişer (oyun ortasında pişirme olmasın)
  if (typeof sureliDugmeGuncelle === "function") sureliDugmeGuncelle(); // önceki oyunun süre halkası kalmasın
  // Dünya Turu'nda önce ülkenin tanıtım satırı; bot bildirimi okunabilsin diye sonra gelir
  if (game.dunyaTuru && !game.turOrtadan) bolumBildir();
  if (game.bot) setTimeout(() => { if (game.running && game.bot) showToast(t("🤖 Bot seninle savaşıyor! Ona dokunursan ona ateş edersin.")); }, game.dunyaTuru ? 2000 : 600);

  setupJoystick();
  setupKeyboard();
  yield; // TAK2: kalan kurulum (HUD, silah çubuğu, müzik, hikâye) ayrı adımda; tek adım 80 ms'yi aşmasın

  // Boss bölüm seviyesine göre belli bir süre sonra gelir
  game.bossSpawnTimer = getBossTimerForLevel(game.level);
  game.bossDefeated = false;
  game.levelTransitioning = false;
  game.gec1 = null; // yeni oyun önceki geçişin perdesini/kartını devralmaz
  if (typeof fsTemizle === "function") fsTemizle(); // FSK1: önceki kutlamanın fişekleri yeni oyuna taşmaz
  if (typeof gec1BannerKapat === "function") gec1BannerKapat();

  updateHUD();
  refreshWeaponBar();
  yield; // BAS3: müzik başlatma (ses bağlamı, ilk parça) HUD kurulumuyla aynı adımda olmasın
  // Dünya Turu'nda ülkenin teaser'ı ve döngüsü (muzik.js). KLM1: klasik (düz) oyunda evrensel orkestra müziği "KL"
  // (4 sürüm, sırayla); ULKE_MUZIKLERI.KL yoksa (dosyalar gelmeden) eskisi gibi müziksiz.
  // KLM2 (5 Aralık 2026): düz oyun çevrimdışı HER ZAMAN yolculuk haritasıdır (yolculukAcik), game.yolculuk da hiç sıfırlanmaz;
  // eski "!game.yolculuk" şartı yüzünden KL hiç çalmıyordu. Şart kaldırıldı: Dünya Turu dışındaki her oyun KL çalar.
  if (game.dunyaTuru && !game.turOrtadan) turMuzigiBaslat(turUlkesi().kod);
  else if (!game.dunyaTuru && window.ULKE_MUZIKLERI && ULKE_MUZIKLERI.KL) turMuzigiBaslat("KL");
  else turMuzigiSondur(0);
  if (typeof hikayeBolumBasladi === "function") hikayeBolumBasladi(); // hikâye: hatıra, gezgin, sahne (hikaye.js)
  if (typeof ilkGoruntuBasla === "function") ilkGoruntuBasla(true); // ILK1
  game.lastFrame = performance.now();
  const no = ++_donguNo;
  requestAnimationFrame((zaman) => gameLoop(zaman, no));
}

// TAK2 (5 Aralık 2026, kullanıcı: "oynarken takılmalar oluyor"; deneme takılma kaydı): oyunun ilk karesinde çizilecek 3D
// avcıların (oyuncu, bot, ikinci bot) ve aracın hiç pişmiş duruşu yoksa ilk oyun karesi senkron pişiriyordu (cihazda ilk
// karelerde 50-110 ms betik, masaüstü yazılım GL'de tek karede 240 ms bot + 110 ms araç). Dünya Turu'nda bot her ülkede yeni
// giysiyle yeni gruptur, yani her ülkenin başında bu oluyordu. Bölüm yüklenirken (perde arkasında, her biri ayrı karede) aynı
// çizim yolu görünmeyen bir tuvale bir kez çalıştırılır: duruş önbelleğe girer, ilk oyun karesi hazır resmi basar.
// ONY1 (7 Aralık 2026, kullanıcı: "Brawl Stars en dandik telefonda bile akıcı oynuyor. Biz neden hala donuyoruz? ... aynı
// mantıkla"): oyun ortasında pişirme olmasın. Ölçüm (takilma_olc, CPU 4x, 3 dk 🤖, OYNA'ya menüde beklemeden basılır): oyun
// başında 3D avcı ısınma kuyruğunda 416 duruş kalıyor ve oyun boyunca boş zamanda pişiyordu; her pişirme ana iş parçacığında GPU
// beklemeli bir görevdir (uzun karelerin çoğunda oyun betiği kısa, yanında 60-250 ms'lik pişirme görevi). Bölümün parçalı
// kurulumunun son adımı kuyruğu burada boşaltır (UcAvci.yuklemePisir): oyun karesi henüz dönmez, ekranda ilerleme çubuğu olur.
// Süre sınırlıdır (ONY1.tavanMs; çevrimiçinde ONY1.tavanCevrimiciMs: konuk geç kalırsa avcısı kurucunun dünyasında savunmasız
// bekler); sınır dolarsa kalan duruşlar eskisi gibi boş zamanda pişer. Eşzamanlı sarmalayıcılarda (startGame, nextLevel,
// clientApplyLevel: sınamalar) hiçbir şey yapmaz. Oyun kuralı, rastgelelik ve ağ değişmez.
const ONY1 = { tavanMs: 6000, tavanCevrimiciMs: 2500, dilimMs: 8, gostergeMs: 250, son: null, icinde: false };
window.ONY1 = ONY1;
let _ony1El = null, _ony1Zaman = 0, _ony1Bekci = 0;
function ony1Goster(oran) {
  _ony1Zaman = performance.now();
  if (!_ony1El) {
    _ony1El = document.createElement("div");
    _ony1El.id = "ony1-yukleme";
    _ony1El.setAttribute("aria-hidden", "true");
    _ony1El.innerHTML = '<span class="ony1-kum">⏳</span><span class="ony1-cubuk"><i></i></span>';
    document.body.appendChild(_ony1El);
  }
  _ony1El.classList.add("acik");
  const i = _ony1El.querySelector("i");
  if (i) i.style.width = Math.round(Math.max(0, Math.min(1, oran)) * 100) + "%";
  // Yükleme yarıda bırakılırsa (yeni yükleme eskisinin yerini aldı) üreteç bir daha çağrılmaz: gösterge kendiliğinden kapanır
  if (!_ony1Bekci) _ony1Bekci = setInterval(() => { if (performance.now() - _ony1Zaman > 600) ony1Gizle(); }, 200);
}
function ony1Gizle() {
  if (_ony1Bekci) { clearInterval(_ony1Bekci); _ony1Bekci = 0; }
  if (_ony1El) _ony1El.classList.remove("acik");
}
function* avciTamIsitAdim() {
  if (!_parcaliIcinde || !game.running) return;
  const U = window.UcAvci;
  if (!U || !U.hazir || typeof U.yuklemePisir !== "function" || typeof U._sayac !== "function") return;
  const bas = performance.now();
  const tavan = online.mode ? ONY1.tavanCevrimiciMs : ONY1.tavanMs;
  const ilk = U._sayac().isinmaKalan;
  const olcum = ONY1.son = { ilk, pisen: 0, kalan: ilk, ms: 0, tavan: false, enUzunDilim: 0 };
  if (!ilk) return;
  let kalan = ilk, gosterildi = false;
  yield; // önceki adımın süresi bölüm kurulumunun ölçüsünde kalsın
  ONY1.icinde = true;
  for (;;) {
    const d0 = performance.now();
    try { kalan = U.yuklemePisir(ONY1.dilimMs); } catch (_) { break; }
    const gecen = performance.now() - bas;
    if (performance.now() - d0 > olcum.enUzunDilim) olcum.enUzunDilim = Math.round(performance.now() - d0);
    olcum.kalan = kalan; olcum.pisen = Math.max(0, ilk - kalan); olcum.ms = Math.round(gecen);
    if (!kalan) break;
    if (gecen >= tavan) { olcum.tavan = true; break; }
    if (gecen >= ONY1.gostergeMs || gosterildi) { gosterildi = true; ony1Goster(1 - kalan / Math.max(1, ilk)); }
    yield;
    if (!_parcaliIcinde || !game.running) break;
  }
  if (gosterildi) ony1Gizle();
  try { if (window.oyunKaydi && olcum.ms >= 100) window.oyunKaydi.yaz("süreç", "yükleme pişirmesi " + olcum.pisen + "/" + ilk + " duruş, " + olcum.ms + " ms, en uzun dilim " + olcum.enUzunDilim + " ms" + (olcum.tavan ? " (süre sınırı)" : "")); } catch (_) {}
  yield; // son dilim de ölçünün dışında kalsın
  ONY1.icinde = false;
}

let _isitTuval = null;
function* ilkCizimIsitAdim() {
  if (!game.running || online.mode === "client" && !game.player) return;
  try {
    if (!_isitTuval) { _isitTuval = document.createElement("canvas"); _isitTuval.width = _isitTuval.height = 320; } // >= 256 px: Chrome tuvali GPU'da tutar (küçük yazılım tuvaline GPU resmi basmak geri okuma ister)
  } catch (_) { return; }
  const c = _isitTuval.getContext("2d");
  if (!c) return;
  const ciz = (f) => { try { c.save(); f(c); } catch (_) { /* ısıtma yan iştir: hata oyunu durdurmaz */ } finally { try { c.restore(); } catch (_) {} } };
  const p = game.player;
  if (p && !p.dead && window.UcAvci && UcAvci.hazir) {
    ciz((x) => oyuncuCiz(x, p.charKey, p.costumeIdx, p.x, p.y, 70, p.facing, 0, 0, 0, p.gun, !!p.bakisSol, p.aci3d, "ben", null));
    yield;
  }
  // SUR1: bölümde açık araç varsa avcının oturuş duruşu da (şimdiki yönde) önden pişer: binince ilk karede ayakta görünmesin
  const binT = typeof aracTank !== "undefined" && aracTank && typeof aracTr === "function" ? aracTr(aracTank).binici : null;
  if (p && !p.dead && binT && window.UcAvci && UcAvci.hazir) {
    ciz((x) => oyuncuCiz(x, p.charKey, p.costumeIdx, p.x, p.y, 70, p.facing, 0, 0, 0, p.gun, !!p.bakisSol, p.aci3d, "ben", binT.poz));
    yield;
  }
  for (const b of [game.bot, game.bot2]) {
    if (!b || !(window.UcAvci && UcAvci.hazir)) continue;
    ciz((x) => drawBot(x, b));
    yield;
  }
  // OYN1: çevrimiçide uzaktaki oyuncuların avcısı (karakter, kostüm, silah) ilk çizimde pişiyordu; yükleme sırasında önden
  if (online.mode && online.remotePlayers && window.UcAvci && UcAvci.hazir) {
    for (const [uid, rp] of Object.entries(online.remotePlayers)) {
      if (!rp || !rp.charKey || rp.dead) continue;
      ciz((x) => drawCharacter(x, rp.charKey, rp.costumeIdx || 0, rp.x || 0, rp.y || 0, 70, rp.facing || 0, 0, 0, 0, rp.gun || "", !!rp.bakisSol,
        typeof rp.aci3d === "number" ? rp.aci3d : null, uid, null, false));
      yield;
    }
  }
  if (typeof aracTank !== "undefined" && aracTank && typeof aracCiz === "function") { ciz((x) => aracCiz(x)); yield; }
  // Görünür zemin parçaları: zeminKatmaniCiz karede en çok birini kurar; ilk karelerde 4-6 parça art arda kurulup
  // ilk oyun karelerini uzatıyordu (ölçüm: ~30-60 ms). Kamera bölüm başı konumuna oturtulur, parçalar burada yükleme
  // sırasında adım başına bir tane kurulur; hiçbir şey çizilmez (zeminGorunurKur, zemin-katmani.js).
  // Zemin dokusu deseni (temaZeminiCiz / turZeminCiz) ilk karede ekran ölçeğinde bir kez hazırlanıyordu (ölçüm: 30-57 ms).
  // Desenin anahtarı tuvalin ölçeğidir: oyun tuvalinin dönüşümü kopyalanıp burada hazırlanır.
  if (game.ctx && typeof game.ctx.getTransform === "function") {
    ciz((x) => {
      x.setTransform(game.ctx.getTransform());
      x.translate(-(game.camera ? game.camera.x : 0), -(game.camera ? game.camera.y : 0));
      if (window.turZeminCiz && turZeminCiz(x)) return;
      const th = typeof getTheme === "function" ? getTheme() : null;
      if (th && typeof temaZeminiCiz === "function") temaZeminiCiz(x, LEVEL_THEMES.indexOf(th) + 1, game.camera.x, game.camera.y, 2, 2);
    });
    yield;
  }
  if (typeof zeminGorunurKur === "function" && game.player && typeof kameraAniKonumla === "function") {
    try { kameraAniKonumla(); } catch (_) {}
    for (let i = 0; i < 16; i++) {
      let kurdu = false;
      try { kurdu = zeminGorunurKur(); } catch (_) {}
      if (!kurdu) break;
      yield;
    }
  }
}

function setupCanvas() {
  game.canvas = document.getElementById("game-canvas");
  // WGL1: bayrak açıksa (?webgl=1, ?webgl=zorla) Canvas 2D uyumlu WebGL2 cephesi; kurulamazsa (WebGL yok/yazılım) gerçek 2D bağlam
  game.ctx = (window.GLTuval && GLTuval.istenen() && GLTuval.kur(game.canvas, { dusus: glTuvalDus })) || game.canvas.getContext("2d");
  if (!game.canvas._botaDokun) {
    game.canvas._botaDokun = true;
    game.canvas.addEventListener("pointerdown", (e) => { closeInventory(); botaDokun(e.clientX, e.clientY); });
  }
  applyTabletClass();
  resizeCanvas();
  if (game.canvas._boyutDinleniyor) return; // her oyunda yeniden eklenmesin
  game.canvas._boyutDinleniyor = true;
  window.addEventListener("resize", () => {
    applyTabletClass();
    resizeCanvas();
  });
  if (screen && screen.orientation && screen.orientation.addEventListener) {
    screen.orientation.addEventListener("change", () => {
      applyTabletClass();
      resizeCanvas();
    });
  }
}

// WGL1: GL cephesi kalıcı bozulursa (bağlam dönmedi, sık kayıp) tuval öğesi taze bir kopyayla değiştirilir (bir tuval tek bağlam türü alır)
// ve oyun 2D ile sürer. Dinleyiciler yeni tuvale taşınır (_botaDokun, _boyutDinleniyor bayraklarına dikkat).
function glTuvalDus(neden) {
  try { if (window.GLTuval) GLTuval.kapat(neden); } catch (_) {}
  const eski = game.canvas;
  if (!eski || !eski.parentNode) return;
  const yeni = eski.cloneNode(false);
  yeni._boyutDinleniyor = true; // pencere dinleyicileri game.canvas'a bakar, yenisi eklenmesin
  yeni._botaDokun = true;
  yeni.addEventListener("pointerdown", (e) => { closeInventory(); botaDokun(e.clientX, e.clientY); });
  eski.parentNode.replaceChild(yeni, eski);
  game.canvas = yeni; game.ctx = yeni.getContext("2d");
  try { if (window.oyunKaydi) window.oyunKaydi.yaz("uyarı", "WebGL çizici bırakıldı: " + neden); } catch (_) {}
  resizeCanvas();
}

// Kısa kenar >= 600 CSS px ise tablet sayılır (Android tablet tanımı)
function isTabletDevice() {
  return Math.min(window.innerWidth, window.innerHeight) >= 600;
}

function applyTabletClass() {
  if (!document.body) return;
  document.body.classList.toggle("is-tablet", isTabletDevice());
}

// ===== GPU1: ana tuvalin arka tamponu ve çözünürlük koruması =====
// Saha ölçümü (Android, dpr 2,81, 120 Hz): aynı kod bir oturumda 8 ms, başka oturumda 35-80 ms kare veriyordu; update+render
// 1-2 ms, uzun görev yok. Çizilen iş iki kipte de aynı (kare başına ~2,3-3,4 ekran piksel, 55-150 drawImage): fark tuvalin
// ekran kartında mı işlemcide mi boyandığında. Tarayıcı, tuval belleği/sayısı sınırı doluyken KURULAN tuvali işlemcide boyar;
// eskiden her startGame ve her "resize" olayı ana tuvali (boyutu aynı olsa bile) yeniden kuruyordu, tam o anda önceki oyunun
// ~170 MB'lık önbellek tuvalleri de yaşıyordu. Çözüm üç parça:
//  1) boyut değişmediyse arka tampon yeniden kurulmaz (tuval ekran kartında kalır);
//  2) eski önbellek tuvalleri bırakılırken belleği hemen geri verilir (oyunTuvalleriniBirak; çöp toplayıcı beklenmez);
//  3) yine de boyama yetişmiyorsa (kare aralığı uzun, kod kısa) çizim çözünürlüğü kademeli düşer (cozKarar).
// Arka tamponun cihaz piksel oranı: en çok 2, çözünürlük koruması devredeyse daha az (en az 1).
const COZ = {
  kat: 1,            // çözünürlük katı (1 = tam; arka tampon dpr'si = min(dpr, 2) × kat)
  sonCb: 0, pBas: 0, ara: [], is: [], // pencere: rAF aralıkları ve çizilen karelerin kod süresi (ms)
  yavas: 0, bekle: 0, dusme: 0, sonNeden: "",
  // ONY2: çizim kodu yavaş yolu (cozKarar). ciz: penceredeki render() süreleri; kodYavas: art arda yavaş pencere; deneme: son
  // düşüşün sınaması { onceki kat, onceki render ortancası, pencere sayacı, ölçülen render ortancaları }; kodKilit: düşüş işe
  // yaramadı (render süresi piksele bağlı değil), bu oturumda bu yoldan bir daha düşülmez
  ciz: [], kodYavas: 0, deneme: null, kodKilit: false, kodDusme: 0, geriAlma: 0
};
// ONY2 (7 Aralık 2026; saha kayıtları, çevrimiçi deneme): iki Android tablette (1280-1333 × 750 CSS px, dpr 1,5; arka tampon
// ≈ 2000 × 1120) oyun tek kişilikte de 6-8 kare/sn; uzun kare kayıtlarında karenin kendisi game.js kare işlevidir (ortalama
// 113-145 ms), yani tuval işlemcide boyanıyor ve çizim çağrıları kodun içinde piksel sayısıyla orantılı sürüyor. Eski kural
// "kod yavaşsa çözünürlüğe dokunma" bu cihazlarda korumayı hiç çalıştırmıyordu. Yeni yol: ortanca kare aralığı COZ_KOD_YAVAS_MS'yi
// aşıyor VE render() süresi aralığın COZ_CIZ_ORAN'ından fazlaysa (darboğaz çizim kodu) art arda 3 pencerede bir kademe düşülür;
// taban bu yolda daha aşağıdadır (arka tampon dpr'si en az 0,75). Düşüşten sonra render ortancası en az %15 kısalmadıysa (çizim
// piksele bağlı değilmiş) kademe geri alınır ve yol oturum boyunca kilitlenir. Tutunan kademe cihazda saklanır (7 gün): sonraki
// açılış doğrudan o kademeyle başlar, her oyunun başında yeniden 6-8 kare/sn'lik ölçüm dönemi yaşanmaz.
const COZ_KOD_YAVAS_MS = 40, COZ_CIZ_ORAN = 0.5, COZ_KAZANC_ORAN = 0.85, COZ_SAKLA_ANAHTAR = "hayaletAvcilariCozKat", COZ_SAKLA_GUN = 7;
// TBL1 (8 Aralık 2026): saklı kademenin sürümü. Eski kayıtlar (sürümsüz) yok sayılır: klasik bölümde nehir geçidinin resim kaynaklı
// su deseni çizim kodunu 35-70 ms'ye çıkarıyor, koruma da bunu "cihaz yetmiyor" sayıp kademeyi 0,5'e indirip 7 gün saklıyordu
// (zayıf tablet kaydı: çöz 0,5, 600×909). Neden düzeldi (gorsel.js desenKaynagi); cihaz bir kez yeniden ölçülür.
const COZ_SAKLA_SURUM = 2;
function cozKodTabanKat() { return Math.max(0.5, 0.75 / Math.min(window.devicePixelRatio || 1, 2)); }
function cozSakla() {
  try { localStorage.setItem(COZ_SAKLA_ANAHTAR, JSON.stringify({ kat: COZ.kat, t: Date.now(), s: COZ_SAKLA_SURUM })); } catch (_) { /* depolama kapalı */ }
}
function cozSakliYukle() {
  try {
    const v = JSON.parse(localStorage.getItem(COZ_SAKLA_ANAHTAR) || "null");
    if (!v || v.s !== COZ_SAKLA_SURUM || !(Date.now() - v.t < COZ_SAKLA_GUN * 86400000)) return;
    if (COZ_KATLAR.indexOf(v.kat) > 0 && v.kat >= cozKodTabanKat() - 1e-9) { COZ.kat = v.kat; COZ.sakli = true; }
  } catch (_) { /* bozuk kayıt: tam çözünürlük */ }
}
const COZ_KATLAR = [1, 0.75, 0.625, 0.5];
const COZ_PENCERE_MS = 1500, COZ_YAVAS_MS = 25, COZ_KOD_ORAN = 0.4, COZ_PENCERE_SAY = 3, COZ_BEKLE_MS = 5000, COZ_EN_COK_DUSME = 3;
function cozTabanKat() { return Math.max(0.5, 1 / Math.min(window.devicePixelRatio || 1, 2)); } // dpr 1'in altına inilmez
function cizimDpr() { return Math.min(window.devicePixelRatio || 1, 2) * COZ.kat; }
function cozPencereSifirla(now) { COZ.pBas = now || 0; COZ.ara.length = 0; COZ.is.length = 0; COZ.ciz.length = 0; }
function cozOrtanca(d) { const s = d.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; }
// Her rAF çağrısında çağrılır (kare çizilsin çizilmesin). isMs: bu çağrıda çizildiyse update+render süresi, çizilmediyse -1.
// Ortanca rAF aralığı 25 ms'yi (40 fps altı; hiçbir ekranın yenileme aralığı bu kadar uzun değil) aşıyor VE kodun payı
// aralığın %40'ından azsa darboğaz boyamadır (piksel sayısı). Art arda 3 pencere (≈4,5 sn) böyleyse bir kademe düşülür.
// Kod yavaşsa (asıl iş update/render) çözünürlüğe dokunulmaz: düşürmek işe yaramaz. true dönerse kademe değişti.
function cozKarar(now, isMs, cizMs) {
  const d = now - COZ.sonCb;
  COZ.sonCb = now;
  if (!(d > 0) || d >= 250) { cozPencereSifirla(now); COZ.yavas = 0; return false; } // duraklama, sekme arka planı: ölçü baştan
  if (now < COZ.bekle) { cozPencereSifirla(now); return false; } // kademe yeni değişti: önbellekler kurulurken ölçülmez
  if (!COZ.pBas) COZ.pBas = now - d;
  COZ.ara.push(d);
  if (isMs >= 0) COZ.is.push(isMs);
  if (cizMs >= 0) COZ.ciz.push(cizMs);
  if (now - COZ.pBas < COZ_PENCERE_MS) return false;
  const ara = COZ.ara.slice().sort((x, y) => x - y), is = COZ.is.slice().sort((x, y) => x - y);
  const ort = ara[Math.floor(ara.length / 2)], is90 = is.length ? is[Math.floor(is.length * 0.9)] : 0;
  const yavas = ara.length >= 8 && ort > COZ_YAVAS_MS && is90 < COZ_KOD_ORAN * ort;
  const cizOrt = cozOrtanca(COZ.ciz), cizSay = COZ.ciz.length;
  cozPencereSifirla(now);
  // ONY2: son kod-yavaş düşüşünün sınaması (3 pencere): render kısalmadıysa geri al ve yolu kilitle; kısaldıysa kademe saklanır
  if (COZ.deneme && cizSay >= 3) {
    const D = COZ.deneme;
    D.olcum.push(cizOrt);
    if (D.olcum.length >= COZ_PENCERE_SAY) {
      const yeniCiz = cozOrtanca(D.olcum);
      COZ.deneme = null; COZ.kodYavas = 0; COZ.yavas = 0;
      if (yeniCiz > D.cizOnce * COZ_KAZANC_ORAN) {
        COZ.kat = D.katOnce; COZ.kodKilit = true; COZ.geriAlma++; COZ.bekle = now + COZ_BEKLE_MS;
        COZ.sonNeden = `geri alındı: çizim ${Math.round(D.cizOnce)} → ${Math.round(yeniCiz)} ms (piksele bağlı değil)`;
        cozSakla();
        return true;
      }
      COZ.sonNeden += ` → ${Math.round(yeniCiz)} ms`;
      COZ.sakli = true; // tutundu: bu oturumda da yeni oyunda yukarı denenmez
      cozSakla();
    }
    return false;
  }
  if (!COZ.kodKilit && !COZ.deneme && ara.length >= 4 && cizSay >= 4 && ort > COZ_KOD_YAVAS_MS && cizOrt >= COZ_CIZ_ORAN * ort) {
    if (++COZ.kodYavas >= COZ_PENCERE_SAY) {
      COZ.kodYavas = 0; COZ.yavas = 0;
      const i = COZ_KATLAR.indexOf(COZ.kat), yeni = i >= 0 && i + 1 < COZ_KATLAR.length ? COZ_KATLAR[i + 1] : COZ.kat;
      if (yeni < COZ.kat && yeni >= cozKodTabanKat() - 1e-9) {
        COZ.deneme = { katOnce: COZ.kat, cizOnce: cizOrt, olcum: [] };
        COZ.kat = yeni; COZ.dusme++; COZ.kodDusme++; COZ.bekle = now + COZ_BEKLE_MS;
        COZ.sonNeden = `çizim kodu yavaş: aralık ${Math.round(ort)} ms, çizim ${Math.round(cizOrt)} ms`;
        return true;
      }
    }
    return false;
  }
  COZ.kodYavas = 0;
  if (!yavas) { COZ.yavas = 0; return false; }
  if (++COZ.yavas < COZ_PENCERE_SAY) return false;
  COZ.yavas = 0;
  const i = COZ_KATLAR.indexOf(COZ.kat), taban = cozTabanKat();
  const yeni = i >= 0 && i + 1 < COZ_KATLAR.length ? COZ_KATLAR[i + 1] : COZ.kat;
  if (yeni >= COZ.kat || yeni < taban - 1e-9) return false; // daha aşağısı yok
  COZ.kat = yeni; COZ.dusme++; COZ.bekle = now + COZ_BEKLE_MS;
  COZ.sonNeden = `aralık ${Math.round(ort)} ms, kod ${Math.round(is90 * 10) / 10} ms`;
  cozSakla(); // ONY2: boyama yolundan düşülen kademe de saklanır
  return true;
}
// Yeni oyun: önceki oyunda düşülen çözünürlük bir kademe geri denenir (geçici bir yavaşlık kalıcı bulanıklık bırakmasın).
// Oturumda 3 kez düşüldüyse cihaz gerçekten yetmiyor demektir; artık yükseltilmez.
function cozOyunBasi() {
  COZ.sonCb = 0; COZ.yavas = 0; COZ.bekle = 0; cozPencereSifirla(0);
  COZ.kodYavas = 0; COZ.deneme = null;
  if (!COZ.sakliBakildi) { COZ.sakliBakildi = true; cozSakliYukle(); if (COZ.sakli) return; } // ONY2: cihazda saklı kademe (ilk oyun)
  if (COZ.sakli) return; // saklı kademe 7 gün boyunca yukarı denenmez (her oyunda yeniden yavaş ölçüm dönemi olmasın)
  const i = COZ_KATLAR.indexOf(COZ.kat);
  if (i > 0 && COZ.dusme < COZ_EN_COK_DUSME) COZ.kat = COZ_KATLAR[i - 1];
}
// Sınama için salt okunur durum
window.__cozunurluk = function () {
  return { kat: COZ.kat, dpr: cizimDpr(), dusme: COZ.dusme, taban: cozTabanKat(), neden: COZ.sonNeden,
    kodTaban: cozKodTabanKat(), kodDusme: COZ.kodDusme, geriAlma: COZ.geriAlma, kodKilit: COZ.kodKilit, sakli: !!COZ.sakli, cizMs: COZ.sonCiz || 0,
    tuval: game.canvas ? [game.canvas.width, game.canvas.height] : null };
};
// Bölümün büyük önbellek tuvalleri (zemin parçaları ≈ 112 MB, engel resimleri ≈ 25 MB) bellekleriyle birlikte bırakılır.
// Bölüm yeniden kurulmadan ve ana tuvalin arka tamponu yeniden kurulmadan ÖNCE çağrılır.
function oyunTuvalleriniBirak() {
  if (typeof engelTuvalleriBirak === "function") engelTuvalleriBirak();
  if (typeof zeminKatmaniSil === "function") zeminKatmaniSil();
}

const KAMERA_UZUN_KENAR = 913; // KMR1: görünen dünyanın uzun kenarı en az bu kadar (Brawl Stars benzeri çerçeve); KMR2 (11 Ara 2026, kullanıcı: "1050 (biraz daha yakın)") 1150 → 1050; KMR4 (29 Ara 2026, kullanıcı: "Birazcık daha yakın oynayalım karaktere.") 1050 → 950; aynı gün seçimi "%15" → 913
function resizeCanvas() {
  if (!game.canvas) return;
  const dpr = cizimDpr();
  // Tablette gameplay görüş alanını telefon hissine yakın tut: kamerayı yakınlaştır
  const eskiOlcek = isTabletDevice() ? 1.35 : 1.0; // KMR1: eski ölçek; oyun mantığı görüşü bununla hesaplanır
  const viewScale = Math.min(eskiOlcek, Math.max(window.innerWidth, window.innerHeight) / KAMERA_UZUN_KENAR); // KMR1
  game.viewScale = viewScale;
  game.eskiOlcek = eskiOlcek; // KMR1: engel önbelleği ölçeği (engeller.js engelOlcegi) eski netlikte kalır
  // GPU1: boyut aynıysa atama yapılmaz (atama, değer aynı olsa bile arka tamponu atıp yeniden kurar)
  const gw = Math.floor(window.innerWidth * dpr), gh = Math.floor(window.innerHeight * dpr);
  if (game.canvas.width !== gw || game.canvas.height !== gh) {
    // ZYN1: önbellekleri bırakma; ölçek değişirse engeller ve zemin kendini yeniler
    game.canvas.width = gw;
    game.canvas.height = gh;
  } else {
    // Arka tampon korundu: önceki oyundan kalan çizim durumu (yarım kalmış save, saydamlık, karışım) temizlenir
    const c = game.ctx;
    for (let i = 0; i < 32; i++) c.restore();
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.filter = "none";
    c.shadowBlur = 0; c.shadowColor = "rgba(0, 0, 0, 0)"; c.shadowOffsetX = 0; c.shadowOffsetY = 0;
    c.imageSmoothingEnabled = true; c.setLineDash([]); c.lineWidth = 1; c.lineCap = "butt"; c.lineJoin = "miter";
    c.textAlign = "start"; c.textBaseline = "alphabetic"; c.beginPath();
    if (!game.running) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, gw, gh); } // yeni oyun: eski oyunun son karesi görünmesin
  }
  if (game.ctx.boyutla) game.ctx.boyutla(); // WGL1: GL cephesi görüntü alanını ve katman tuvalini yeni boyuta uydurur
  game.canvas.style.width = window.innerWidth + "px";
  game.canvas.style.height = window.innerHeight + "px";
  game.ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, 0, 0);
  // game.W/H artık "dünya birimi cinsinden görüş alanı" — kamera ve görünürlük testleri bunu kullanır
  game.W = window.innerWidth / viewScale;
  game.H = window.innerHeight / viewScale;
  game.mantikW = window.innerWidth / eskiOlcek; // KMR1: denge için eski görüş alanı
  game.mantikH = window.innerHeight / eskiOlcek; // KMR1: denge için eski görüş alanı
  if (game.running) layoutWeaponBar(); // ekran dönünce silah çubuğu HUD'a binmesin
}

// ====== EKRAN GÖRSELLERİ (GOR2) ======
// Menü dışı ekranların arka planı ve joystick resimleri: gorsel(k).src ile, görsel yoksa CSS bugünkü gibi kalır.
// Arka planın üstünde koyu katman var (metin okunurluğu); resim cover, ekranı taşırmaz (yatay taşma yok).
function ekranGorselleriKur() {
  if (typeof gorsel !== "function") return;
  const arka = (id, k) => {
    const kap = document.getElementById(id), bg = kap && kap.querySelector(".menu-bg");
    const im = gorsel(k);
    if (!bg || !im || !im.src) return;
    bg.style.background = `linear-gradient(rgba(10, 8, 30, 0.55), rgba(10, 8, 30, 0.55)), url("${im.src}") center / cover no-repeat`;
  };
  for (const id of ["screen-shop", "screen-characters", "screen-account"]) arka(id, "arka-gece");
  for (const id of ["screen-online", "screen-friends", "screen-room-list", "screen-create-room", "screen-lobby"]) arka(id, "arka-kasaba");
  const simge = (el, k) => {
    const im = gorsel(k);
    if (!el || !im || !im.src) return;
    el.style.backgroundImage = `url("${im.src}")`;
    el.style.backgroundSize = "cover";
    el.style.backgroundPosition = "center";
    el.style.backgroundRepeat = "no-repeat";
  };
  { // HUD2: taban resmi CSS değişkeniyle ::after katmanına gider (topuz tabandan ayrı saydamlıkta kalsın)
    const jt = document.getElementById("joystick"), im = gorsel("joystick-taban");
    if (jt) { if (im && im.src) jt.style.setProperty("--joy-resim", `url("${im.src}")`); else jt.style.removeProperty("--joy-resim"); }
  }
  simge(document.getElementById("joystick-knob"), "joystick-topuz");
}

// ====== JOYSTICK ======
// HUD2: işaretçi (pointer) olayları. Parmak joystick üzerine inince o işaretçi yakalanır (setPointerCapture) ve
// yalnız KENDİ pointerup / pointercancel olayında bırakılır: parmak joystick'ten ya da ekrandan dışarı kaysa da yön
// sürer (topuz halkaya kenetlenir, yön vektörden gelir). Başka parmaklar (ateş, MOBA nişanı) kendi kimlikleriyle çalışır.
function setupJoystick() {
  const stick = document.getElementById("joystick");
  const knob = document.getElementById("joystick-knob");
  if (stick._kuruldu) return; // her oyunda yeni dinleyici eklenirse bir dokunuş N kez işlenir
  stick._kuruldu = true;
  let ptr = null; // etkin işaretçi kimliği
  let centerX = 0, centerY = 0;
  // maxR: knob'un merkezden uzaklaşabileceği max yarıçap. Joystick'in gerçek boyutuna göre dinamik.
  function getMaxR() {
    const rect = stick.getBoundingClientRect();
    // Joystick yarıçapının ~%38'i (knob yarıçapı kadar pay bırakır)
    return Math.max(40, Math.min(rect.width, rect.height) * 0.38);
  }

  function uygula(cx, cy) {
    let dx = cx - centerX;
    let dy = cy - centerY;
    const dist = Math.hypot(dx, dy);
    const maxR = getMaxR();
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; } // halkaya kenetle, yön vektörden
    const os = typeof dugmeOlcek === "function" ? dugmeOlcek() : 1; // DUG1: halka ölçekli; topuz ekran pikseliyle oynar
    knob.style.transform = `translate(calc(-50% + ${dx / os}px), calc(-50% + ${dy / os}px))`;
    game.inputDir.x = dx / maxR;
    game.inputDir.y = dy / maxR;
  }

  function birak() {
    if (ptr === null) return;
    const id = ptr;
    ptr = null;
    try { if (stick.hasPointerCapture && stick.hasPointerCapture(id)) stick.releasePointerCapture(id); } catch (err) { /* yakalama yok */ }
    stick.classList.remove("aktif");
    knob.style.transform = "translate(-50%, -50%)";
    game.inputDir.x = 0;
    game.inputDir.y = 0;
  }

  function start(e) {
    if (ptr !== null) return; // ikinci parmak joystick'i çalmaz
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    ptr = e.pointerId;
    const rect = stick.getBoundingClientRect();
    centerX = rect.left + rect.width / 2;
    centerY = rect.top + rect.height / 2;
    try { stick.setPointerCapture(ptr); } catch (err) { /* yakalanamazsa pencere dinleyicileri yine izler */ }
    stick.classList.add("aktif");
    uygula(e.clientX, e.clientY);
  }

  function move(e) {
    if (e.pointerId !== ptr) return;
    e.preventDefault();
    uygula(e.clientX, e.clientY);
  }

  function end(e) {
    if (e.pointerId !== ptr) return;
    birak();
  }

  stick.addEventListener("pointerdown", start);
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  // yakalama parmak kalkmadan düşerse (öğe gizlendi, ekran değişti) ya da uygulama arka plana giderse bırak
  stick.addEventListener("lostpointercapture", (e) => { if (e.pointerId === ptr) birak(); });
  window.addEventListener("blur", birak);
  document.addEventListener("visibilitychange", () => { if (document.hidden) birak(); });
}

// ====== KLAVYE (masaüstü test için) ======
const keys = {};
function setupKeyboard() {
  if (window._kbInited) return;
  window._kbInited = true;
  window.addEventListener("keydown", (e) => { if (e.key) keys[e.key.toLowerCase()] = true; }); // GZD1: otomatik doldurma key'siz olay üretir
  window.addEventListener("keyup", (e) => { if (e.key) keys[e.key.toLowerCase()] = false; });
  window.addEventListener("blur", () => { for (const k in keys) keys[k] = false; }); // GZD1: odak gidince tuş basılı kalmasın
}

function readKeyboardInput() {
  let dx = 0, dy = 0;
  if (keys["arrowleft"] || keys["a"]) dx -= 1;
  if (keys["arrowright"] || keys["d"]) dx += 1;
  if (keys["arrowup"] || keys["w"]) dy -= 1;
  if (keys["arrowdown"] || keys["s"]) dy += 1;
  if (dx === 0 && dy === 0) return null;
  const len = Math.hypot(dx, dy);
  return { x: dx / len, y: dy / len };
}

// ====== OYUN DÖNGÜSÜ ======
// ===== AKC1: kare tempo ayarı (frame pacing) =====
// Yüksek yenileme hızlı ekranda (≈144 Hz) iş 1 vsync'e sığıp sığmayarak değişince kare süreleri 7/14 ms arasında gidip gelir:
// ortalama iyi görünür ama görüntü sarsılır. Çözüm: rAF aralığından ekranın yenileme aralığı (taban) ölçülür; pencere
// (~1 sn) içinde karelerin %12'sinden fazlası 1,5 × hedef periyodu aşarsa her BÖLEN'inci rAF'te çizilir (144 Hz → 72 Hz,
// 120 Hz → 60 Hz). Atlanan rAF çağrıları yalnız bir sonrakini kurar. Kaynak boluyorsa (birkaç sn rahat) bölen bir adım iner;
// hemen geri düşerse bekleme süresi ikiye katlanır (titreşim olmasın). 60 Hz'de 30'a düşüş yalnız son çaredir.
const KT = {
  halka: new Float64Array(96), n: 0, i: 0, // son rAF aralıkları (ms)
  sonCb: 0, cbSay: 0,
  taban: 0, // ekran yenileme aralığı (ms); 0 = henüz bilinmiyor
  bolen: 1, sayac: 0,
  sonCizim: 0, atla: true, // atla: bölen/duraklama sonrası ilk aralık ölçüye girmez
  pBas: 0, pKare: 0, pKacan: 0, pIs: [], // pencere
  rahat: 0, bekle: 4, yukselme: 0, sonYukselme: -1e9, sonCare: 0,
  borc: 0, toplamCb: 0, toplamCizim: 0
};
const KT_PENCERE_MS = 1000, KT_KACAN_ORAN = 0.12, KT_SON_CARE_ORAN = 0.35, KT_HEDEF_MIN_FPS = 55;
function ktTabanGuncelle() {
  const a = [];
  for (let k = 0; k < KT.n; k++) a.push(KT.halka[k]);
  if (a.length < 30) return;
  a.sort((x, y) => x - y);
  const ref = a[Math.floor(a.length * 0.2)];
  let top = 0, c = 0;
  for (const v of a) if (v >= ref * 0.75 && v <= ref * 1.3) { top += v; c++; }
  if (!c) return;
  const yeni = Math.max(4, Math.min(34, top / c));
  if (!KT.taban || Math.abs(yeni - KT.taban) / KT.taban > 0.04) KT.taban = yeni;
}
function ktEnBolen() { // normalde ≥55 fps veren en büyük bölen; en az 1
  return Math.max(1, Math.floor((1000 / KT_HEDEF_MIN_FPS) / KT.taban + 1e-6));
}
function ktPencereBitti(now) {
  const kare = KT.pKare, oran = kare ? KT.pKacan / kare : 0;
  let is90 = 0;
  if (KT.pIs.length) { const s = KT.pIs.slice().sort((x, y) => x - y); is90 = s[Math.floor(s.length * 0.9)]; }
  const enB = ktEnBolen();
  let degisti = false;
  if (kare >= 20 && oran > KT_KACAN_ORAN && KT.bolen < enB) {
    KT.bolen++; degisti = true;
    if (now - KT.sonYukselme < 6000) KT.bekle = Math.min(60, KT.bekle * 2); // yükselme tutmadı: bir dahaki sefere daha uzun bekle
  } else if (kare >= 20 && oran > KT_SON_CARE_ORAN && KT.bolen >= enB && KT.bolen < 4 && KT.taban * (KT.bolen + 1) <= 34) {
    if (++KT.sonCare >= 2) { KT.bolen++; degisti = true; KT.sonCare = 0; } // aygıt gerçekten yetmiyor: son çare
  } else {
    KT.sonCare = 0;
    if (KT.bolen > 1 && kare >= 20 && oran < 0.03 && is90 < 0.55 * KT.taban * (KT.bolen - 1)) {
      if (++KT.rahat >= KT.bekle) { KT.bolen--; degisti = true; KT.sonYukselme = now; KT.yukselme++; }
    } else KT.rahat = 0;
    if (KT.bolen === 1 && KT.sonYukselme > 0 && now - KT.sonYukselme > 20000) KT.bekle = 4; // uzun süre tuttu: bekleme sıfırlanır
  }
  if (degisti) { KT.rahat = 0; KT.sayac = 0; KT.atla = true; KT.borc = 0; }
  KT.pBas = now; KT.pKare = 0; KT.pKacan = 0; KT.pIs.length = 0;
}
// Her rAF çağrısında çağrılır; true = bu çağrıda güncelle ve çiz.
function kareTempoKarar(now) {
  KT.toplamCb++;
  const d = now - KT.sonCb;
  KT.sonCb = now;
  if (d > 0 && d < 100) {
    KT.halka[KT.i] = d; KT.i = (KT.i + 1) % KT.halka.length; if (KT.n < KT.halka.length) KT.n++;
    if (++KT.cbSay >= 20) { KT.cbSay = 0; ktTabanGuncelle(); }
  } else if (d >= 100) KT.atla = true; // uzun duraklama (sekme arka planı, kapak): ölçüye girmesin
  if (!KT.taban) return true;
  // Zamana göre (sayaca değil): çizim vsync'i aşarsa bir callback kaçar; sayaç ritmi bozardı. Eşik = periyot − yarım vsync.
  if (KT.bolen > 1 && KT.sonCizim && now - KT.sonCizim < KT.taban * (KT.bolen - 0.5)) return false;
  return true;
}
// Çizilen karenin aralığı pencereye işlenir (periyodun 1,5 katını aşan = kaçan kare).
function kareTempoKaydi(now, isMs) {
  KT.toplamCizim++;
  if (!KT.pBas) KT.pBas = now;
  if (KT.sonCizim && !KT.atla && KT.taban) {
    const r = now - KT.sonCizim;
    if (r < 250) { KT.pKare++; if (r > 1.5 * KT.taban * KT.bolen) KT.pKacan++; KT.pIs.push(isMs); }
  }
  KT.atla = false;
  KT.sonCizim = now;
  if (now - KT.pBas >= KT_PENCERE_MS) ktPencereBitti(now);
}
// Çizilen kare için dt: ritimdeyken periyot (düzgün), gerçek takılmada ölçülen (eskisi gibi kenetli).
function kareTempoDt(olcu) {
  const p = KT.taban * KT.bolen / 1000;
  if (!KT.taban || KT.atla || olcu < 0.5 * p || olcu > 2 * p) { KT.borc = 0; return Math.max(0, Math.min(0.05, olcu)); }
  // Saat kayması: ölçülen ile kullanılan arasındaki fark yavaşça geri verilir (oyun saati duvar saatinden uzaklaşmasın)
  const d = p + Math.max(-0.1 * p, Math.min(0.1 * p, KT.borc * 0.25));
  KT.borc = Math.max(-2 * p, Math.min(2 * p, KT.borc + olcu - d));
  return Math.max(0, Math.min(0.05, d));
}
// Sınama için salt okunur durum
window.__kareTempo = function () {
  return {
    taban: Math.round(KT.taban * 100) / 100, bolen: KT.bolen, periyot: Math.round(KT.taban * KT.bolen * 100) / 100,
    hz: KT.taban ? Math.round(1000 / (KT.taban * KT.bolen) * 10) / 10 : 0, bekle: KT.bekle, yukselme: KT.yukselme,
    cagri: KT.toplamCb, cizim: KT.toplamCizim, enBolen: KT.taban ? ktEnBolen() : 1
  };
};

function gameLoop(now, no) {
  if (!game.running || no !== _donguNo) return;
  if (game._htpMac && typeof magaraBireyselIc === "function" && magaraBireyselIc()) magaraSunucuKare(now); // MGR8
  else if (game._htpMac && online.mode && window.AgSunucu && AgSunucu.yuru) AgSunucu.yuru(game.player, 0, 0, -1, 0, now); // HTP2: maçta sunucuya "duruyor, görünmez, hasarsız" gider (yoksa sunucu öldürür)
  if (game._yukle || game._bykTut || game._htpMac) { game.lastFrame = now; requestAnimationFrame((zaman) => gameLoop(zaman, no)); return; } // BAS2 (BYK1: geçiş perdesi açıkken de): bölüm adım adım kuruluyor; dünya yarım, kare ilerlemez
  if (!kareTempoKarar(now)) { cozKarar(now, -1); requestAnimationFrame((zaman) => gameLoop(zaman, no)); return; } // atlanan rAF: yalnız sonrakini kur
  const kareBas = performance.now();
  _kareFarki = now - kareBas;
  // rAF'in kare zamanı startGame'de kurulan lastFrame'den eski olabilir: eksi dt efekt sürelerini geri sarmasın (DT0)
  const dt = kareTempoDt((now - game.lastFrame) / 1000);
  game.lastFrame = now;
  if (!game.paused && now >= (game._hitStopUntil || 0)) { // AKI1: kısa vuruş donması (yalnız tek kişilik)
    game.oynananSure = (game.oynananSure || 0) + dt;
    try { update(dt, now); }
    catch (e) {
      if (window.showErrBanner) window.showErrBanner("update@" + (e.stack || e.message));
      console.error("update", e);
    }
  }
  // TAK4 (6 Aralık 2026): tek kişilik duraklatmada dünya durur, duraklatma perdesi tuvalin üstündedir; eskiden yine her karede
  // bütün harita çiziliyordu (takılma kayıtlarında "durdu" ekranının ağır parçaları; CPU 4× yavaşken 3 sn'de ~1,2 sn çizim).
  // Duraklatma perdesi açıkken bir kare çizilir, sonra yalnız tuval boyu değişince ya da saniyede bir (ayar değişiklikleri görünsün).
  if (game.paused && !online.mode && (game._perdeEl || (game._perdeEl = document.getElementById("screen-pause"))).classList.contains("active")) {
    const c = game.canvas || document.getElementById("game-canvas"), boy = c ? c.width + "x" + c.height : "";
    if (game._durduBoy === boy && now - (game._durduCizim || 0) < 1000) { requestAnimationFrame((zaman) => gameLoop(zaman, no)); return; }
    game._durduBoy = boy; game._durduCizim = now;
  } else game._durduBoy = "";
  const cizBas = performance.now();
  try { render(); }
  catch (e) {
    if (window.showErrBanner) window.showErrBanner("render@" + (e.stack || e.message));
    console.error("render", e);
  }
  if (game.ctx.kareBitir) game.ctx.kareBitir(); // WGL1: toplu GL çizimi kare sonunda basılır
  const cizMs = COZ.sonCiz = performance.now() - cizBas; // ONY2: çizim kodunun süresi (çözünürlük koruması)
  // 3D başarım koruması: kare başına bir kez, tüm karenin süresi (3D payıyla birlikte) bildirilir.
  const kareMs = performance.now() - kareBas;
  if (window.UcAvci && window.UcAvci.kareBitti) window.UcAvci.kareBitti(kareMs);
  kareTempoKaydi(now, kareMs);
  // GPU1: boyama yetişmiyorsa çözünürlük bir kademe düşer; önbellekler yeni ölçekte kendiliğinden yeniden kurulur
  if (!document.hidden && cozKarar(now, kareMs, cizMs)) {
    resizeCanvas(); // ZYN1: önbellekleri bırakma
    try { if (window.oyunKaydi) window.oyunKaydi.yaz("süreç", "çözünürlük katı " + COZ.kat + " (" + COZ.sonNeden + ")"); } catch (_) {}
  }
  requestAnimationFrame((zaman) => gameLoop(zaman, no));
}

// Hayaletin periyodik sesi (hayatta olduğu sürece): boss 3 sn, küçükler 10 sn arayla
function hayaletSesi(g, now) {
  if (!g.nextSound || now < g.nextSound) return;
  if (g.isBoss) {
    audio.bigGhost(g.x, g.y, false, g);
    g.nextSound = now + 3000;
  } else {
    audio.smallGhost(g.x, g.y, g);
    g.nextSound = now + 10000;
  }
}

// Hayaletin kovalayacağı en yakın hedef (çevrimiçi oyunda her canlı oyuncu avlanır)
function enYakinHedef(g, hedefler) {
  let en = null, enD = Infinity;
  for (const h of hedefler) {
    const d = (h.x - g.x) * (h.x - g.x) + (h.y - g.y) * (h.y - g.y);
    if (d < enD) { enD = d; en = h; }
  }
  return en;
}

const KASIRGA_R = 130;           // 3.18.0: 110'du; hayaletler biraz daha uzaktan içine çekilir
const KASIRGA_DPS = 8;           // boss'a (yakalanmaz, yerinde hasar alır)
const KASIRGA_YAKALA_DPS = 3;    // yakalanan hayalete: hemen ölmesin, birkaç tur dönüp savrulsun

// DNG5: kasırganın boss'a bütçesi. Her kasırga (kasirgaUntil kimliği) boss başına en çok maxHp × DENGE.kasirgaBossOran hasar verir;
// bütçe dolunca boss kasırgadan hasar almaz. Boss değilse dmg aynen döner. Dönüş: düşülecek (ya da host'a gönderilecek) hasar
function kasirgaBossPay(g, dmg) {
  if (!g || !g.isBoss || !(dmg > 0)) return dmg;
  const id = game.player.kasirgaUntil || 0;
  if (g._kasId !== id) { g._kasId = id; g._kasHasar = 0; }
  const kalan = (g.maxHp || g.hp) * DENGE.kasirgaBossOran - g._kasHasar;
  if (!(kalan > 0)) return 0;
  const v = Math.min(dmg, kalan);
  g._kasHasar += v;
  return v;
}
const KASIRGA_DONUS = 3.4;       // rad/sn; yörüngede dönüş hızı (içe yaklaştıkça artar)
const KASIRGA_CEKIM = 2.4;       // yörünge yarıçapına yaklaşma hızı
const KASIRGA_YORUNGE = [58, 92]; // px; yakalanan hayaletin döndüğü yarıçap aralığı (oyuncuya değmez)
// PTL2 (PATLAMA-SARTNAME §1, §4): bomba atışı, füze ve hayaletlerin saçılması. Hasar ve yarıçap eskisi gibi.
const BOMBA_R = 200, BOMBA_HASAR = 10;
const BOMBA_MENZIL = 260;        // px; hedef seçiminde oyuncudan en çok bu kadar uzak hayalet aday olur
const BOMBA_UCUS = 0.40, BOMBA_FITIL = 0.20; // sn; yay çizerek uçuş + yerde yanan fitil
const BOMBA_GC_MS = 600, ROKET_GC_MS = 300;  // gc bit 2 (bomba havada) ve bit 3 (füze attı) süreleri
const ROKET_R = 110;             // füze sıçrama yarıçapı (hasar 12, eskisi gibi)
const ITME_SONUM = 6;            // /sn; hız v(t) = v0·e^(−6t): yolun %95'i 0,5 sn'de, birden durma yok
const ITME_SURE = 0.6, ITME_SERSEM = 0.35; // sn; itme en çok bu kadar sürer; ilk 0,25 sn yapay zekâ hızı 0
const BOMBA_ITME_UC = 80, BOMBA_ITME_FARK = 60; // px; bomba saçılması: yarıçapın kenarında 80, merkezde 140 (× itmeKatsayi); BOM1
const ROKET_ITME_ANA = 140, ROKET_ITME_CEVRE = 110; // px; füzenin ana hedefi ve çevrede en çok itme yolu
const BALON_ITME_UC = 44, BALON_ITME_FARK = 120;    // px; balon bombası saçılması (BAL2): kenarda 44, merkezde 164; boss itilmez; dönerek ve sekerek
const FIRLAMA_SN = 0.42;                            // sn; patlamayla ölen hayalet ölüm efektinden önce bu kadar fırlar (BAL2)
function itmeKatsayi(g) { return g.isBoss ? 0.25 : (g.r <= 16 ? 1.25 : 1); } // boss kaymaz gibi, küçük hayalet fazla savrulur

// Kasırga (3.18.0, kullanıcı: "hayaletleri savura savura yok etsin veya hasar versin"): yakalanan hayalet oyuncunun
// çevresinde döner, içe çekilir, hasar alır; temas hasarı veremez ve ateş edemez. Yalnız host ve tek kişilik oyunda
// konum değişir (çevrimiçi istemcide hasar host'a gider, dönme görüntüsü yerel çizilir).
function kasirgaDondur(g, dt) {
  const P = game.player;
  let y = g.kasirgaYorunge;
  if (!y) {
    y = g.kasirgaYorunge = { a: Math.atan2(g.y - P.y, g.x - P.x), r: Math.hypot(g.x - P.x, g.y - P.y) || 1,
      hedefR: KASIRGA_YORUNGE[0] + Math.random() * (KASIRGA_YORUNGE[1] - KASIRGA_YORUNGE[0]) };
  }
  y.a += KASIRGA_DONUS * dt * (1 + Math.max(0, KASIRGA_R - y.r) / KASIRGA_R);
  y.r += (y.hedefR - y.r) * Math.min(1, KASIRGA_CEKIM * dt);
  const nx = P.x + Math.cos(y.a) * y.r, ny = P.y + Math.sin(y.a) * y.r;
  if (!collidesWalls(nx, ny, g.r)) { g.x = nx; g.y = ny; }
  else { y.a = Math.atan2(g.y - P.y, g.x - P.x); y.r = Math.hypot(g.x - P.x, g.y - P.y) || 1; } // duvara takıldı: yerinden devam
}

// Bu hayalet yerel oyuncunun kasırgasında mı (çizim ve ölüm savrulması için; istemcide de çalışır)
function kasirgadaMi(g) {
  if (!g || g.isBoss || !game.player || game.player.dead) return false;
  if (g.kasirgaYorunge) return true;
  if (!((game.player.kasirgaUntil || 0) > performance.now())) return false;
  const dx = g.x - game.player.x, dy = g.y - game.player.y;
  return dx * dx + dy * dy < KASIRGA_R * KASIRGA_R;
}

// Kasırgada ölen hayaletin solan izi dönerek dışarı savrulur
// ---- PTL2: bomba hedefi, patlaması ve hayaletlerin saçılması ----
// Hedef: oyuncunun kendi noktası + ekrandaki ve BOMBA_MENZIL içindeki her hayaletin konumu aday; puan = adayın BOMBA_R'sindeki
// hayalet sayısı, eşitlikte oyuncuya yakın olan. Kendi noktası da aday olduğundan vurulan sayı eskisinden az olamaz.
// Hayalet yoksa bakış yönünde 140 px; nokta duvar içindeyse oyuncuya doğru 20 px'lik adımlarla çekilir.
function bombaHedefSec(px, py, aci = 0) { // aci: bakış yönü (radyan; player.facing)
  const r2 = BOMBA_R * BOMBA_R, m2 = BOMBA_MENZIL * BOMBA_MENZIL;
  let bx = px, by = py, bs = -1, bd = 0, aday = 0;
  const say = (cx, cy, d2) => {
    let n = 0;
    for (const g of game.ghosts) {
      if (g.hp <= 0) continue;
      const dx = g.x - cx, dy = g.y - cy;
      if (dx * dx + dy * dy < r2) n++;
    }
    if (n > bs || (n === bs && d2 < bd)) { bs = n; bx = cx; by = cy; bd = d2; }
  };
  say(px, py, 0);
  for (const g of game.ghosts) {
    if (g.hp <= 0 || gorunurPencereDisi(g.x, g.y)) continue;
    const dx = g.x - px, dy = g.y - py, d2 = dx * dx + dy * dy;
    if (d2 > m2) continue;
    aday++;
    say(g.x, g.y, d2);
  }
  if (!aday && bs <= 0) { const a = Number.isFinite(aci) ? aci : 0; bx = px + Math.cos(a) * 140; by = py + Math.sin(a) * 140; }
  for (let k = 0; k < 20 && collidesWalls(bx, by, 10); k++) {
    const dx = px - bx, dy = py - by, d = Math.hypot(dx, dy);
    if (d <= 20) { bx = px; by = py; break; }
    bx += dx / d * 20; by += dy / d * 20;
  }
  return { x: bx, y: by };
}

// Bombanın uçuşunu başlatır (hem kendi atışım hem öbür oyuncununki: izle = yalnız görsel, hasar ve itme yok)
function bombaAt(px, py, aci, izle, hedef) {
  const h = hedef && typeof nisanBombaNokta === "function" ? nisanBombaNokta(px, py, hedef) : bombaHedefSec(px, py, aci); // BEC1: elle nişan
  game.effects.push({ type: "bomba", x0: px, y0: py, x1: h.x, y1: h.y, life: BOMBA_UCUS + BOMBA_FITIL, izle });
  if (typeof aeBombaAt === "function") aeBombaAt(px, py, h.x, h.y, BOMBA_UCUS, BOMBA_FITIL);
  if (!izle && typeof audio.bombaDus === "function") audio.bombaDus(0.9, [0.72, 1.0]); // SFX3: kısa düşüş ıslığı (büyük bomba: kalın); patlama bombaPatlat'ta
}

// Uçuş + fitil bitti: hasar (BOMBA_R içinde BOMBA_HASAR), saçılma, patlama görseli
function bombaPatlat(e) {
  const x = e.x1, y = e.y1, r = BOMBA_R, r2 = r * r;
  if (!e.izle) {
    let hit = 0;
    if (online.mode === "client") {
      // Hasarı host'a bildir; itmeyi host uygular, konum ondan gelir
      online.pendingEvents.push({ type: "areaDmg", x, y, r, dmg: BOMBA_HASAR, by: online.uid });
      for (const g of game.ghosts) {
        const dx = g.x - x, dy = g.y - y;
        if (g.cikis > 0) continue; // SLH4: belirmekte olan hayalet vurulamaz
        if (dx * dx + dy * dy < r2) { hit++; spawnHitParticles(g.x, g.y); online.vurduklarim.set(g._idx, performance.now()); }
      }
    } else {
      for (const g of game.ghosts) {
        const dx = g.x - x, dy = g.y - y;
        if (g.cikis > 0) continue; // SLH4: belirmekte olan hayalet vurulamaz
        if (dx * dx + dy * dy < r2) { g.hp -= bossHasarSinirla(g, BOMBA_HASAR); hit++; spawnHitParticles(g.x, g.y); }
      }
      hayaletItmeUygula(x, y, r, "bomba");
    }
    showFloat(`💣 ${hit}`, x, y - 36);
    navigator.vibrate?.(80);
  }
  game.effects.push({ type: "boom", x, y, r: 0, rMax: r, life: 0.55, maxLife: 0.55 }); // kare yokken ateş yedeği
  if (typeof aePatlamaEkle === "function") aePatlamaEkle(x, y, r, "bomba", !e.izle);
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 160;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, color: "#fb923c" });
  }
  if (typeof audio.bomba === "function") audio.bomba(1, [0.72, 1.05]); else audio.bossDie();
}

// Öbür oyuncunun füzesi (gc bit 3): en yakın hayalete uçan, hasarsız görsel füze
function roketGorselBasla(px, py) {
  let hedef = null, en = Infinity;
  for (const g of game.ghosts) { const d = Math.hypot(g.x - px, g.y - py); if (d < en && atisYoluAcik(px, py, g)) { en = d; hedef = g; } } // ENG1
  if (!hedef) return;
  const dx = hedef.x - px, dy = hedef.y - py, dist = Math.hypot(dx, dy) || 1, sp = 720;
  game.effects.push({ type: "rocket", x: px, y: py, vx: dx / dist * sp, vy: dy / dist * sp, target: null, damage: 0, life: dist / sp + 0.5, izle: true });
  if (typeof aeRoketKalkis === "function") aeRoketKalkis(px, py, Math.atan2(dy, dx));
}

// Patlamadan dışa saçılma: yalnız konum değişir, hasar vermez. g.itme = {vx, vy, t}; detour* alanlarına yazılmaz.
// Yol (px): bomba 24 + 104·(1 − d/r); füze ana hedef ROKET_ITME_ANA, çevre en çok ROKET_ITME_CEVRE. × itmeKatsayi.
// Donmuş, kasırgadaki ve yuvadan çıkmakta olan hayalet itilmez; ölmek üzere olan itilmez, ölüm izi savrulur.
function hayaletItmeUygula(cx, cy, r, tur, anaHedef = null, pencere = false) {
  if (online.mode && window.AgSunucu && AgSunucu.itmeBildir) AgSunucu.itmeBildir(cx, cy, r, tur, anaHedef); // SRV14
  const now = performance.now(), roket = tur === "roket", balon = tur === "balon";
  for (const g of game.ghosts) {
    const dx = g.x - cx, dy = g.y - cy, d = Math.hypot(dx, dy);
    let yol;
    if (roket && g === anaHedef) yol = ROKET_ITME_ANA;
    else if (d < r) yol = roket ? Math.min(ROKET_ITME_CEVRE, 20 + 90 * (1 - d / r)) : balon ? BALON_ITME_UC + BALON_ITME_FARK * (1 - d / r) : BOMBA_ITME_UC + BOMBA_ITME_FARK * (1 - d / r);
    else continue;
    if (pencere && gorunurPencereDisi(g.x, g.y)) continue;
    if (balon && g.isBoss) continue; // BAL2: balon bombası boss'u itmez
    const ac = d < 1 ? (balon ? (g._idx || 0) * 2.399963 : Math.random() * Math.PI * 2) : Math.atan2(dy, dx);
    if (g.hp <= 0) { g._savurA = ac; g._savurTur = tur; continue; }
    if ((g.frozenUntil || 0) > now || g.kasirgaYorunge || g.cikis > 0) continue;
    const kat = itmeKatsayi(g), cs = Math.cos(ac), sn = Math.sin(ac), v0 = yol * kat * ITME_SONUM;
    const it = g.itme || (g.itme = { vx: 0, vy: 0, t: 0 });
    it.vx = cs * v0; it.vy = sn * v0; it.t = 0;
    if (g.sunucu) g.itme = null; // SRV14
    if (typeof aeItmeBasla === "function") { // BOM1: boss dönmez; BAL2: balon bombasında daha çok döner, iki kez sekerek durur
      const don = g.isBoss ? 0 : (cs >= 0 ? 1 : -1) * (roket ? 3.2 : balon ? 8.5 : 5.5);
      aeItmeBasla(g, cs, sn, Math.min(1, yol * kat / (balon ? 160 : 128)), now, don, balon ? 14 : 0, balon ? 700 : 0);
    }
  }
}

// Bir adım: hız üstel söner (yol = v·(1 − e^(−6dt))/6); eksen eksen, hayaletin kendi çarpışma sınamasıyla: girilemeyen
// yere itmeyle de girilemez, kenarda durur (sekme yok). true: itme sürüyor; false: bitti (yapay zekâ kaldığı yerden döner).
function hayaletItmeAdim(g, dt) {
  const it = g.itme;
  if (!it) return false;
  it.t += dt;
  const e = Math.exp(-ITME_SONUM * dt), k = (1 - e) / ITME_SONUM;
  let dx = it.vx * k, dy = it.vy * k;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
  for (let i = 0; i < n; i++) {
    if (dx !== 0) { const nx = g.x + dx / n; if (!collidesWalls(nx, g.y, g.r)) g.x = nx; else { it.vx = 0; dx = 0; } }
    if (dy !== 0) { const ny = g.y + dy / n; if (!collidesWalls(g.x, ny, g.r)) g.y = ny; else { it.vy = 0; dy = 0; } }
  }
  it.vx *= e; it.vy *= e;
  if (it.t < ITME_SURE && Math.hypot(it.vx, it.vy) >= 20) return true;
  g.itme = null;
  g.detourTime = 0; g._kacisT = 0; g._bfsUntil = 0; g._bfsHedef = null;
  g._sikisBasX = g.x; g._sikisBasY = g.y; g._sikisSay = 0; g._sikisT = 0;
  g._sikisUzunX = g.x; g._sikisUzunY = g.y; g._sikisUzunSay = 0;
  return false;
}

function kasirgaSavur(e, g) {
  if (!kasirgadaMi(g)) return;
  const a = Math.atan2(g.y - game.player.y, g.x - game.player.x) + 0.6; // dışa ve dönüş yönüne
  e.vx = Math.cos(a) * 460; e.vy = Math.sin(a) * 460;
  e.don = 0; e.donHiz = 16; e.savrul = true;
}

// Engele değen adım yüzey boyunca kayar (3.13.0: engeller eğri; eksen eksen denemek eğride ve sınırın mazgal
// başlarında takılıyordu). Hedef engele girerse uzaklık alanının eğiminden (yüzey normali) batma kadar dışarı itilir;
// adım yalnız girdi yönünde ilerliyor ve uzamıyorsa kabul edilir, olmazsa eskisi gibi eksen eksen denenir.
// engel(x, y, r): çarpışma; mesafe(x, y, r): en yakın engelin işaretli uzaklığı (engelMesafesi). Yürüdüyse true.
function kayarakYuru(o, dx, dy, engel, mesafe) {
  const r = o.r, boy = Math.hypot(dx, dy);
  let qx = o.x + dx, qy = o.y + dy;
  if (!engel(qx, qy, r)) { o.x = qx; o.y = qy; return true; }
  for (let k = 0; k < 3; k++) {
    const d = mesafe(qx, qy, r + 2);
    if (!(d < r)) break;
    const gx = mesafe(qx + 1, qy, r + 2) - mesafe(qx - 1, qy, r + 2), gy = mesafe(qx, qy + 1, r + 2) - mesafe(qx, qy - 1, r + 2);
    const gl = Math.hypot(gx, gy);
    if (!(gl > 1e-6)) break;
    qx += (gx / gl) * (r - d + 0.05); qy += (gy / gl) * (r - d + 0.05);
    if (!engel(qx, qy, r)) {
      const ex = qx - o.x, ey = qy - o.y;
      if (ex * dx + ey * dy > 0 && Math.hypot(ex, ey) <= boy * 1.05 + 0.05) { o.x = qx; o.y = qy; return true; }
      break;
    }
  }
  let yurudu = false;
  if (!engel(o.x + dx, o.y, r)) { o.x += dx; yurudu = true; }
  if (!engel(o.x, o.y + dy, r)) { o.y += dy; yurudu = true; }
  return yurudu;
}

// ====== AKI1: yumuşak kamera (yalnız görüntü) ======
// Kamera hedefi: oyuncu merkezde + hareket yönünde küçük ileri bakış (en çok 36 px), dünyaya kenetli.
function kameraGuncelle(dt, ani) {
  const p = (online.mode && typeof gizliKameraHedef === "function" && gizliKameraHedef()) || game.player; // GZH1: gizli hayaletsem kamera hayaleti izler
  if (!p) return;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  let hedefBakX = 0, hedefBakY = 0;
  if (!ani && !az) {
    const dx = p.x - (game._kameraOyuncuX ?? p.x);
    const dy = p.y - (game._kameraOyuncuY ?? p.y);
    const d = Math.hypot(dx, dy);
    if (d > 0.01) { hedefBakX = (dx / d) * 36; hedefBakY = (dy / d) * 36; }
  }
  game._kameraOyuncuX = p.x; game._kameraOyuncuY = p.y;
  const kb = ani ? 1 : 1 - Math.exp(-dt * 4);
  game.kameraBakX = (game.kameraBakX || 0) + (hedefBakX - (game.kameraBakX || 0)) * kb;
  game.kameraBakY = (game.kameraBakY || 0) + (hedefBakY - (game.kameraBakY || 0)) * kb;
  let tx = p.x + (game.kameraBakX || 0) - game.W / 2;
  let ty = p.y + (game.kameraBakY || 0) - game.H / 2;
  tx = game.W >= game.worldW ? (game.worldW - game.W) / 2 : Math.max(0, Math.min(game.worldW - game.W, tx)); // KMR1
  ty = game.H >= game.worldH ? (game.worldH - game.H) / 2 : Math.max(0, Math.min(game.worldH - game.H, ty)); // KMR1
  // KMR1: denge için eski görüş alanıyla ikinci hedef (mantık kamerası)
  const mW = game.mantikW || game.W, mH = game.mantikH || game.H; // KMR1
  if (!game.mantikKamera) game.mantikKamera = { x: 0, y: 0 }; // KMR1
  let mx = p.x + (game.kameraBakX || 0) - mW / 2; // KMR1
  let my = p.y + (game.kameraBakY || 0) - mH / 2; // KMR1
  mx = mW >= game.worldW ? (game.worldW - mW) / 2 : Math.max(0, Math.min(game.worldW - mW, mx)); // KMR1
  my = mH >= game.worldH ? (game.worldH - mH) / 2 : Math.max(0, Math.min(game.worldH - mH, my)); // KMR1
  if (ani) {
    game.camera.x = tx; game.camera.y = ty;
    game.mantikKamera.x = mx; game.mantikKamera.y = my; // KMR1
    game.kameraBakX = 0; game.kameraBakY = 0;
    return;
  }
  const k = 1 - Math.exp(-dt * 9);
  game.camera.x += (tx - game.camera.x) * k;
  game.camera.y += (ty - game.camera.y) * k;
  game.mantikKamera.x += (mx - game.mantikKamera.x) * k; // KMR1
  game.mantikKamera.y += (my - game.mantikKamera.y) * k; // KMR1
}
// Bölüm başında/ışınlanmada kamerayı anında hedefe oturt (uçarak gelmesin)
function kameraAniKonumla() {
  if (game.player) { game._kameraOyuncuX = game.player.x; game._kameraOyuncuY = game.player.y; }
  kameraGuncelle(0, true);
}

// AKI1: yön ters dönüşünde kısa ezilme ile avcıyı çiz (yalnız görüntü).
function oyuncuCiz(...a) {
  const ctx = a[0];
  // SUR1: açık araçta oturan sürücünün kendi yer gölgesi çizilmez (aracın gölgesi yeter)
  if ((typeof aracBinici === "function" && aracBinici()) || kayikta("ben")) { // KYK1: kayıkta da; aracBinici araç içinde değilken null (kanca sınırı)
    if (a[15] === undefined) a[15] = false; a[16] = true; }
  const bas = game.player && game.player.__aeDonus;
  let q = 0;
  if (bas) {
    q = 1 - Math.min(1, (performance.now() - bas) / 120);
    if (q > 0 && !(typeof aeAzHareket === "function" && aeAzHareket())) {
      const p = game.player;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(1 + 0.12 * q, 1 - 0.10 * q);
      ctx.translate(-p.x, -p.y);
    } else q = 0;
  }
  // TPM2: geri tepme avcıyı kaydırmaz (ayaklar sabit); belden yukarısı 3D duruşta geri yatar (uc-avci.js govdeTepmesi)
  drawCharacter(...a);
  if (q > 0) ctx.restore();
}

// KIS1 (22 Ara 2026, kullanıcı: "hayalet sayısı kişi başına %20-25 artsın"): tek kişilik sayı taban, her ek oyuncu +%25.
// Sunucudaki karşılığı cekirdek/dunya.js kisiArtis.
const KISI_ARTIS = 0.25;
function odaKisiSayisi() {
  if (!online || !online.mode) return 1;
  const oda = online.cachedRoom && online.cachedRoom.players ? Object.keys(online.cachedRoom.players).length : 0;
  const n = oda || 1 + Object.keys(online.remotePlayers || {}).length;
  return Math.max(1, Math.min(6, n));
}
function kisiCarpani(n = odaKisiSayisi()) { return 1 + KISI_ARTIS * (n - 1); }

// ===== KTR1 (22 Ara 2026, kullanıcı: "karakterlerin dönüşleri, yürüyüşleri, atışları ... yeniden oluşturalım") =====
const KTR = { hizlan: 13, dur: 17, atisAci: 0.5, atisBekle: 0.2, tutPay: 1.3, yakin: 85 };
function girdiYumusat(x, y, dt, kilit) {
  const g = game._girdi || (game._girdi = { x: 0, y: 0 });
  if (kilit) { g.x = 0; g.y = 0; return g; }
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy);
  const adim = (m > SBT.oluBolge ? KTR.hizlan : KTR.dur) * Math.max(0, dt || 0);
  if (d <= adim) { g.x = x; g.y = y; } else { g.x += dx / d * adim; g.y += dy / d * adim; }
  return g;
}
// Gövde dönüşü: büyük farkta hızlı, hedefe yaklaşırken yumuşak durur (180° ≈ 0,25 sn). uc-avci.js çizimde aynı adımı kullanır.
function donusAdim(fark, dt) {
  const f = Math.atan2(Math.sin(fark), Math.cos(fark)), a = Math.abs(f);
  return Math.sign(f) * Math.min(a, (2 + Math.min(18, a * 12)) * Math.max(0, dt || 0));
}
// Hedef tutma: seçili hayalet erişimde kaldıkça bırakılmaz; başka biri belirgin yakınsa ya da dibe girdiyse ona geçilir
function hedefTut(yeni, erisim) {
  const P = game.player, e = game._atisHedef;
  let h = yeni;
  if (yeni && e && e !== yeni && e.hp > 0 && game.ghosts.includes(e) && !(e.elit && typeof elitHedefDisi === "function" && elitHedefDisi(e)) && !gorunurPencereDisi(e.x, e.y, 30)) {
    const de = Math.hypot(e.x - P.x, e.y - P.y), dy = Math.hypot(yeni.x - P.x, yeni.y - P.y);
    if (de < erisim && dy > KTR.yakin && de < dy * KTR.tutPay && atisYoluAcik(P.x, P.y, e)) h = e; // ENG1
  }
  game._atisHedef = h;
  return h;
}

function update(dt, now) {
  if (typeof magaraKare === "function" && magaraKare(dt, now)) return; // MGR8: çevrimiçinde tek başına mağara (yerel dünya)
  // MGR1: mağara (magara.js; MGR6'dan beri çevrimiçide de: kurucu karar verir, istemci mg durumunu izler). İçerideyken dış dünyanın bölüm akışı ve harita modülleri bekler.
  const _mg = typeof magaraGuncelle === "function" ? (magaraGuncelle(dt), magaraIcinde()) : false; // MGR6: çevrimiçide de
  if (typeof ilkGoruntuGuncelle === "function") ilkGoruntuGuncelle(dt); // ILK1: oyuncunun gördüğü süre
  game._sonDt = dt; // NML1: atış anında çizilecek geri tepme (1 − dt·6) için
  if (online.mode && window.AgSunucu && AgSunucu.oyunKare) AgSunucu.oyunKare(now, dt); // SRV8: sunucudaki hayaletler game.ghosts'a işlenir, kurucu bölümü bildirir
  if (!_mg && typeof audio !== "undefined" && audio.ortamGuncelle) audio.ortamGuncelle(); // SES1: şelale/lav döngüleri
  if (!_mg && typeof yuvaCanlilariGuncelle === "function") yuvaCanlilariGuncelle(dt); // YUV1: yuva fareleri/yarasaları
  if (!_mg && typeof hayvanlariGuncelle === "function") hayvanlariGuncelle(dt); // HAY1: çayırda gezen hayvanlar (hayvanlar.js)
  if (!_mg && typeof ulkeOlaylariGuncelle === "function") ulkeOlaylariGuncelle(dt); // OLY1: ülkelere özel olaylar (ulke-olaylari.js)
  if (!_mg && typeof balonGuncelle === "function") balonGuncelle(dt); // BAL1: bombardıman balonu uçuşu ve şarjı (balon.js)
  if (!_mg && typeof totemGuncelle === "function") totemGuncelle(dt); // TOT1: süreli totem kuleler (totem.js)
  dondurBekleyenGonder(performance.now()); // YSG2
  if (!_mg && typeof kuleGuncelle === "function") kuleGuncelle(dt); // KUL1: ileri bölümlerde binilen mitralyöz kulesi (kule.js)
  if (!_mg && typeof brlGuncelle === "function") brlGuncelle(dt); // BRL1: yardımcı birlik (birlik.js)
  if (typeof susGuncelle === "function") susGuncelle(dt); // AVS1: avcı izi parçacıkları (avci-sus.js)
  if (!_mg && typeof kolGuncelle === "function") kolGuncelle(dt); // KOL2: yerdeki ışıltılı kartlar (koleksiyon.js)
  if (!_mg && typeof aracGuncelle === "function") aracGuncelle(dt, now); // ARC1: tank sürüşü, top, dayanım, infilak (arac.js)
  if (typeof naraGuncelle === "function") naraGuncelle(dt, now); // NARA1
  if (typeof atisGuncelle === "function") atisGuncelle(dt, now); // ATS1: hayalet atış efektleri; istemcide yerel parabol ilerlemesi, iniş, dinamit patlaması (hayalet-atis.js)
  // Oyuncu hareketi
  let dirX = game.inputDir.x;
  let dirY = game.inputDir.y;
  const kb = readKeyboardInput();
  if (kb) { dirX = kb.x; dirY = kb.y; }
  if (typeof gizliKare === "function") gizliKare(dt); // GZH1: uzak gizli hayaletin konumu
  if (!_mg && typeof ftaKare === "function") ftaKare(dt, now); // FTA1: nadir komik hayalet (foto-avi.js)
  if (typeof cnvKare === "function") cnvKare(dt, now); // CNV1: canavar yumurtası, ateş topu, kristal kalkan (canavar.js)
  { const gz = typeof gizliGirdi === "function" ? gizliGirdi(dirX, dirY, dt, now) : null; if (gz) { dirX = gz.x; dirY = gz.y; } } // GZH1: gizli hayaletsem girdi hayaleti, yapay zekâ avcımı yürütür
  if (game.menude) { dirX = 0; dirY = 0; } // çevrimiçi menü açıkken oyun sürer, oyuncu durur
  if (game._aracIci) { dirX = 0; dirY = 0; } // ARC1: tankın içindeyken tank sürülür (arac.js), oyuncu yürümez
  // HB1: portalın otomatik yürüyüşünde ve perde kapanırken girdi yok sayılır (basılı ok tuşu / joystick avcıyı portaldan uzak tutup
  // geçişi, dolayısıyla doğum kilidini sonsuza dek sürdüremez)
  const _kilit = !!(game.menude || game._aracIci); // KTR1
  { const g1 = game.gec1; if (g1 && g1.aktif && ((g1.asama === "portal" && performance.now() >= g1.otoBas) || g1.asama === "kapan" || g1.asama === "fadeKapan")) { dirX = 0; dirY = 0; } }
  // EV (sandik.js, ev işi): perdedeki oyuncu yürümez, ateş etmez; hasar ve hayalet hedeflemesi Görünmezlik alanıyla
  // (invisibleUntil) atlanır, perde bitince 0,4 sn daha sürer. game.evPerde yoksa (null) hiçbir şey değişmez.
  if (game.evPerde || (typeof magaraPerdede === "function" && magaraPerdede())) { // MGR1: mağara perdesinde de
    dirX = 0; dirY = 0;
    game.player.invisibleUntil = Math.max(game.player.invisibleUntil || 0, now + 400);
  }
  const playerFrozen = (game.player.frozenUntil || 0) > now || !!game.player.dusus; // dusus: köprüden suya düştü (kopru.js)
  // KTR1: girdi tek karede değil ~0,1 sn'de tam hıza çıkar ve ~0,07 sn'de durur; dönüş kısa bir yay çizer. Sunucuya da bu yumuşak girdi gider.
  const hamX = dirX, hamY = dirY;
  { const y = girdiYumusat(dirX, dirY, dt, _kilit || playerFrozen || !!game.evPerde); dirX = y.x; dirY = y.y; }
  const mag = Math.hypot(dirX, dirY);
  const isSpectator = !!game.player.dead;
  let movedThisFrame = false;
  const _ag = online.mode && window.AgSunucu && AgSunucu.yuru ? AgSunucu : null; // SRV6
  let _agCagri = false; // SRV6
  const adimX0 = game.player.x, adimY0 = game.player.y; // ADM1: bu karedeki gerçek yer değiştirme için
  if (mag > SBT.oluBolge && (isSpectator || !playerFrozen)) {
    let mx = dirX, my = dirY;
    if (mag > 1) { mx /= mag; my /= mag; }
    // AKI1: yön tersine dönünce kısa ezilme (yalnız görüntü)
    const yon = mx > 0.15 ? 1 : mx < -0.15 ? -1 : 0;
    if (yon && game._sonYonX && yon !== game._sonYonX) game.player.__aeDonus = performance.now();
    if (yon) game._sonYonX = yon;
    game.player.facing = Math.atan2(my, mx);
    // 3D karelerin bakış yönü: yalnız belirgin yatay hareketle değişsin (|cos| > 0.2), dururken son yön korunur
    if (Math.abs(Math.cos(game.player.facing)) > 0.2) game.player.bakisSol = Math.cos(game.player.facing) < 0;
    if (isSpectator) {
      // Hayalet: duvar/su/hazard collide yok, biraz hızlı uçar
      const sp = game.player.speed * 1.4;
      const _agS = _ag ? _ag.yuru(game.player, mx, my, sp, 1, now) : -1; _agCagri = true; // SRV6
      if (_agS < 0) {
        game.player.x += mx * sp * dt;
        game.player.y += my * sp * dt;
        game.player.x = Math.max(SBT.kenar, Math.min(game.worldW - SBT.kenar, game.player.x));
        game.player.y = Math.max(SBT.kenar, Math.min(game.worldH - SBT.kenar, game.player.y));
      }
      movedThisFrame = _agS !== 0;
    } else {
      const power = getActivePower();
      const speedMul = (power && power.type === "kinkin") ? DENGE.gucHiz : 1.0;
      // DNG2: geçici × kalıcı hız bileşiği karakterin taban hızının DENGE.hizTavan katını aşmaz
      const hizSinir = (CHARACTERS[game.player.charKey] || CHARACTERS.kinkin).baseSpeed * 60 * DENGE.hizTavan;
      const tabanYurume = Math.min(game.player.speed * speedMul * (typeof avciTakiCarpan === "function" ? avciTakiCarpan("hiz") : 1), hizSinir) * (typeof uloHizCarpani === "function" ? uloHizCarpani() : 1); // AZR4: Rüzgâr Tüyü; OLY3: ülke olayı hızı (kısa süreli)
      // YAT1: atışta bir anlık yumuşak duraklama. ISN1 (20 Ara 2026, kullanıcı: "Online oyunda ışınlanma var"): sunucu kipinde
      // duraklama uygulanmaz; her atışta hız 16'lık adımlarla değişip AYAR olarak sunucuya gidiyor, sunucu hızı tahminden birkaç
      // adım geç uyguladığı için düzeltmeler avcıyı ileri geri sıçratıyordu. Sunucuya hep taban hız gider.
      const _agHareket = !!(_ag && typeof _ag.hareketEtkin === "function" && _ag.hareketEtkin());
      const yurumeHizi = tabanYurume * (!_agHareket && game.player._yatT ? atisYavaslama(performance.now() - game.player._yatT) : 1);
      if (game.player.waterImmune) { const ky = kayikYonu(game.player, mx, my, yurumeHizi * dt); mx = ky.x; my = ky.y; } // KYK1: kilitli geçidin karşı kıyısına geçilmez
      const nx = game.player.x + mx * yurumeHizi * dt;
      const ny = game.player.y + my * yurumeHizi * dt;
      const waterBlock = !game.player.waterImmune;
      // KPR1: köprü yan kuleleri yürünemez; içeride kalan oyuncu hapsolmaz
      const yanAcik = typeof kopruYanEngel === "function" && !kopruYanEngel(game.player.x, game.player.y, game.player.r);
      // Köprünün şeridinde su engel değil (kopru.js)
      const engel = (x, y, r) => collidesWalls(x, y, r) || (waterBlock && kopruluSuCarpar(x, y, r)) || (yanAcik && kopruYanEngel(x, y, r));
      const mesafe = (x, y, r) => Math.min(engelMesafesi(game.walls, x, y, r), waterBlock ? kopruluSuMesafesi(x, y, r) : Infinity);
      // KPR2: köprü ağızlarında huni yönlendirmesi + köşe kurtarma (kopru.js); su bağışık oyuncuya uygulanmaz
      const _agY = _ag ? _ag.yuru(game.player, mx, my, yurumeHizi, waterBlock ? 0 : 2, now) : -1; _agCagri = true; // SRV6
      const adimYurudu = _agY >= 0 ? _agY > 0 : (typeof kopruAdimi === "function"
        ? kopruAdimi(game.player, nx - game.player.x, ny - game.player.y, engel, mesafe, waterBlock)
        : kayarakYuru(game.player, nx - game.player.x, ny - game.player.y, engel, mesafe));
      if (_agY < 0 && !waterBlock && kayikSinir(adimX0, adimY0, game.player.x, game.player.y)) { game.player.x = adimX0; game.player.y = adimY0; } // KYK1: duvara sürtünürken de çizgi aşılmaz
      if (adimYurudu) movedThisFrame = true;
      else if (typeof yolculukKopruKapaliNokta === "function" && yolculukKopruKapaliNokta(nx, ny, game.player.r)) {
        const simdi = performance.now();
        if (simdi - (game._kopruKilitSes || 0) > 1500) {
          game._kopruKilitSes = simdi;
          if (typeof audio !== "undefined" && audio.hikayeSes) audio.hikayeSes("kopru-kilit");
        }
      }
    }
  }
  if (_ag && !_agCagri) _ag.yuru(game.player, 0, 0, -1, 0, now); // SRV6: duran oyuncu da her karede sunucuya girdi yollar
  // TPM1: silah tepmesi (hayalet seyirci ve araçtayken yok)
  if (!isSpectator && (game.player.tepVx || game.player.tepVy)) {
    const P = game.player, suEngel = !P.waterImmune;
    tepmeIlerlet(P, dt, (x, y, r) => collidesWalls(x, y, r) || (!suEngel && kayikSinir(P.x, P.y, x, y)) || (suEngel && kopruluSuCarpar(x, y, r)),
      (x, y, r) => Math.min(engelMesafesi(game.walls, x, y, r), suEngel ? kopruluSuMesafesi(x, y, r) : Infinity));
    P.x = Math.max(SBT.kenar, Math.min(game.worldW - SBT.kenar, P.x)); P.y = Math.max(SBT.kenar, Math.min(game.worldH - SBT.kenar, P.y));
  }
  // 3D bakış: hedef yokken hareket yönü (atan2(dx, dy)); dururken önceki yön korunur
  if (movedThisFrame) game.player.aci3d = Math.hypot(hamX, hamY) > SBT.oluBolge ? Math.atan2(hamX, hamY) : Math.atan2(dirX, dirY); // KTR1: gövde istenen yöne hemen dönmeye başlar
  // Yürüme animasyonu fazı
  // ADM1: adım fazı gidilen yoldan akar (hız yükseltmesi, güç, yavaşlatıcı bölge, joystick eğimi ayağı kaydırmaz);
  // durunca ayaklar yan yana duruşa oturur. Bakış: ateş hedefi varsa onun yönü (önceki karenin değeri), yoksa gidiş yönü.
  if (!_mg) kayikGuncelle(dt); else kayikSifirla(); // KYK1
  const adimAtar = movedThisFrame && !kayikta("ben"); // KYK1: kayıkta ayakta durur, adım atmaz
  adimIlerlet(game.player, "walkTimer", adimAtar ? game.player.x - adimX0 : 0, adimAtar ? game.player.y - adimY0 : 0, dt,
    { kimlik: "ben", charKey: game.player.charKey, costumeIdx: game.player.costumeIdx || 0, gunKey: game.player.gun || "", size: 70, aci: game.player._adimBakis, nisan: (game.player.aimRaise || 0) > 0.4 });
  if (adimAtar) {
    // AKI1: yürürken ayak tozları (0.22 sn'de bir, havuzlu)
    game._tozZaman = (game._tozZaman || 0) + dt;
    if (game._tozZaman >= 0.22) {
      game._tozZaman = 0;
      if (typeof aeTozEkle === "function") aeTozEkle(game.player.x, game.player.y + 22);
    }
  } else {
    game._tozZaman = 0;
  }

  // Tehlike temasları (spectator iken atla)
  if (!isSpectator && !(typeof aracTehlikeBagisik === "function" && aracTehlikeBagisik("diken")) && collidesSpikes(game.player.x, game.player.y, game.player.r)) { // ARC6: robot ve uçanlar dikenden etkilenmez
    if (!game.player.spikeContact) {
      game.player.frozenUntil = now + 1000;
      showFloat(t("❄️ Donduruldu!"), game.player.x, game.player.y - 30);
      audio.hit();
      navigator.vibrate?.(40);
      game.player.spikeContact = true;
    }
  } else {
    game.player.spikeContact = false;
  }
  if (!isSpectator && game.player.invuln <= 0 && !bossSonrasiGuvende() && !(typeof aracTehlikeBagisik === "function" && aracTehlikeBagisik("lav")) && collidesLavas(game.player.x, game.player.y, game.player.r)) { // ARC6: hoverkraft ve uçanlar lavdan etkilenmez
    damagePlayer();
    showFloat(t("🔥 Lav!"), game.player.x, game.player.y - 30);
  }
  if (!_mg) kopruGuncelle(dt, movedThisFrame); // MGR1: mağarada dış dünya modülleri bekler
  if (!_mg && typeof yolculukGuncelle === "function") yolculukGuncelle(dt);
  if (!_mg && typeof sandikGuncelle === "function") sandikGuncelle(dt);           // SND2: sandık açma (sandik.js)
  if (typeof sureliSilahGuncelle === "function") sureliSilahGuncelle(dt); // SND2: bulunan silahın süresi
  if (!_mg) caliGuncelle(dt); // çalıda saklanma (cali.js) // sallanan ip köprü: suyun üstünde oyalanan düşer (kopru.js)
  if (!_mg && typeof tavaGuncelle === "function") tavaGuncelle(dt); // TAV1
  if (!_mg) timsahGuncelle(dt); // sudan çıkan timsahlar: kıyıda duranı bazen ısırır (timsah.js)

  // ========== HOST-ONLY blok (spawn, AI, transition, AOE güç efektleri) ==========
  // Client modunda bu blok atlanır — state host'tan snapshot olarak gelir
  if (online.mode === "client") konukYanikGuncelle(now, dt); // GZD2
  if (online.mode !== "client") {

  if (!_mg) { // MGR1: mağaradayken bölüm sayacı, boss, doğum ve bölüm sonu bekler (girinti değişmedi)
  // Bölüm zamanlayıcısı
  game.levelTimer += dt;
  bossVurusOdulu(); // BEC1: büyük hayalete hasar verirken küçük vuruş ödülü (kurucu ve tek kişilik)

  const yolculuk = typeof yolculukAcik === "function" && yolculukAcik();
  // Boss zamanlayıcısı: 60 sn sonra boss gelir (yalnız eski harita; yolculukta boss arenada çıkar)
  if (!yolculuk && game.bossSpawnTimer > 0 && !game.bossDefeated) {
    game.bossSpawnTimer -= dt;
    if (game.bossSpawnTimer <= 0) {
      game.bossSpawnTimer = 0;
      spawnBoss();
    }
  }

  // Hayalet spawn — boss yenildikten sonra yeni hayalet gelmesin (2 katı: hem cap hem hız)
  // Yolculuk haritasında Y2 denge ölçümüne göre daha seyrek doğum ve daha az aynı anda hayalet (bölge kotaları
  // zaten uzun bir bölüm demek); eski harita ve çevrimiçi eski harita değişmez: 0.8 - 0.06·bölüm, 12 + 4·bölüm (en çok 40)
  // KIS1: çevrimiçinde odadaki her ek oyuncu %25 daha çok hayalet getirir; aynı anda ekranda olan yolculukta 22'yi, klasikte 40'ı aşmaz
  const kisiK = kisiCarpani();
  const spawnInterval = (yolculuk ? Math.max(0.3, 0.9 - game.level * 0.05) : Math.max(0.25, 0.8 - game.level * 0.06)) / kisiK;
  const maxTaban = yolculuk ? Math.min(15, 7 + game.level) : Math.min(40, 12 + game.level * 4);
  const maxGhosts = kisiK > 1 ? Math.max(maxTaban, Math.min(yolculuk ? 22 : 40, Math.round(maxTaban * kisiK))) : maxTaban;
  if (yolculuk) {
    if (!gec1SpawnKilit() && typeof yolculukSpawnGuncelle === "function") yolculukSpawnGuncelle(dt, spawnInterval, maxGhosts);
  } else {
    game.spawnTimer -= dt;
    if (!gec1SpawnKilit() && !game.bossDefeated && game.spawnTimer <= 0 && game.ghosts.length < maxGhosts &&
        !(online.mode && window.AgSunucu && AgSunucu.hayaletKipi && AgSunucu.hayaletKipi())) { // SRV8: sunucu kipinde temel hayaleti sunucu doğurur
      spawnGhost();
      game.spawnTimer = spawnInterval;
    }
    if (typeof elitKlasikGuncelle === "function") elitKlasikGuncelle(); // BEC1: klasik haritada bölüm başına bir elit
  }

  // Bölüm tamamlandı mı? Boss öldü VE diğer tüm hayaletler bitti (SND3: boss sandıklarının "ganimet anı" da geçti)
  if (game.bossDefeated && game.ghosts.length === 0 && !game.levelTransitioning && performance.now() >= (game.bossGanimetBitis || 0) && !(online.mode && window.AgSunucu && AgSunucu.hayaletKipi && AgSunucu.hayaletKipi() && AgSunucu.kalanHayalet && AgSunucu.kalanHayalet() > 0)) { // SRV15
    game.levelTransitioning = true;
    if (typeof gec1Basla === "function") gec1Basla(); // kutlama her yolda önce gelir
    if (game.dunyaTuru) {
      if (typeof gec1Basla !== "function") turUlkesiBitti(); // damga, uçak geçişi, sıradaki ülke
    } else if (online.mode) {
      // Çevrimiçi: zamanlama ve lt eşitlemesi eskisi gibi (kutlama + başlık kartı)
      showToast(t("🌟 Bölüm temiz! Sıradaki bölüm geliyor..."));
      const no = _donguNo; // yeni oyun başlarsa eski geçiş onu ilerletmesin
      const gecis = () => {
        if (!game.running || no !== _donguNo) return;
        if (game.paused) { setTimeout(gecis, 200); return; } // duraklatma bitince devam
        // BYK1: yeni bölüm "Bölüm n hazırlanıyor" perdesinin ardında karelere bölünerek kurulur; perde herkes hazır olunca kalkar
        if (typeof bykBaslat === "function" && !game._yukle) { bykBaslat(game.level + 1); nextLevelParcali(() => {}); }
        else nextLevel();
      };
      setTimeout(gecis, 1800);
    }
    // Tek kişilik normal oyun: gec1Guncelle kutlama → portal/perde → kart akışını yürütür
  }

  // Çevrimiçi: herkes hayalet olduysa tur 2,5 sn sonra biter (yazım tutmazsa 5 sn sonra yeniden denenir)
  if (online.mode === "host") {
    if (!herkesOlduMu()) game.turBitisi = 0;
    else if (!game.turBitisi) game.turBitisi = now + 2500;
    else if (now >= game.turBitisi) { game.turBitisi = now + 5000; turuBitir(); }
  }
  } // MGR1

  // Hayaletler hareket eder (duvardan dolaşma mantığı ile)
  const power = getActivePower();
  const ghostMode = power && power.type === "kent"; // Kenit: hayaletler hasar veremez
  const playerInvisible = (game.player.invisibleUntil || 0) > now || !!game.player.gizli; // gizli: çalıda (cali.js)
  const playerKasirga   = (game.player.kasirgaUntil   || 0) > now;
  // Boss minion durumu: kalan boss minion sayısı bir kere hesapla
  const bossMinionsAlive = game.ghosts.some(o => o.fromBoss);
  // Kovalanacaklar: ben (görünmez ya da hayalet değilsem) ve çevrimiçi oyunda canlı, görünür diğer oyuncular
  const hedefler = [];
  if (!game.player.dead && !playerInvisible) hedefler.push({ x: game.player.x, y: game.player.y, ben: true });
  if (online.mode === "host") {
    for (const rp of Object.values(online.remotePlayers)) {
      if (rp && !rp.dead && !rp.invisible && !rp.gizli && Number.isFinite(rp.x) && Number.isFinite(rp.y)) hedefler.push({ x: rp.x, y: rp.y, ben: false });
    }
  }

  for (const g of game.ghosts) {
    // Periyodik hayalet sesi (hayatta olduğu sürece)
    hayaletSesi(g, now);
    if (g.sunucu) { // SRV8: sunucunun hayaleti (konum, temas, can sunucudan); kurucuda yalnız yanma ve kasırga hasarı işlenir, sunucuya vuruş olarak gider
      if (g.burnUntil > now && now >= (g.burnNext || 0)) { g.burnNext = now + 500; g.hp -= bossHasarSinirla(g, 1); } // SRV15
      if (playerKasirga && !game.player.dead) {
        const sdx = g.x - game.player.x, sdy = g.y - game.player.y;
        if (sdx * sdx + sdy * sdy < KASIRGA_R * KASIRGA_R) g.hp -= g.isBoss ? bossHasarSinirla(g, kasirgaBossPay(g, KASIRGA_DPS * dt)) : KASIRGA_YAKALA_DPS * dt; // SRV15
      }
      continue;
    }
    // Yuvadan belirme: süre boyunca hareket etmez, hasar vermez, vurulamaz
    if (g.cikis > 0) { g.cikis = Math.max(0, g.cikis - dt); continue; }

    // Ejder Nefesi yanması: 1,5 sn boyunca 0,5 sn'de bir 1 hasar + turuncu kıvılcım
    if (g.burnUntil > now) {
      if (Math.random() < dt * 12) {
        game.particles.push({ x: g.x + (Math.random() - 0.5) * g.r, y: g.y + (Math.random() - 0.5) * g.r, vx: 0, vy: -40, life: 0.35, color: Math.random() < 0.5 ? "#fb923c" : "#fde047" });
      }
      if (now >= (g.burnNext || 0)) {
        g.burnNext = now + 500;
        if (online.mode !== "client") {
          g.hp -= bossHasarSinirla(g, 1);
          if (g.hp <= 0) { killGhost(g, game.ghosts.indexOf(g)); continue; }
        }
      }
    }

    // Boss minion state machine
    if (g.isBoss && g.minionState) {
      if (g.minionState === "minions_alive") {
        if (!bossMinionsAlive) {
          // Tüm minion'lar öldü → 5 sn beklemeye başla
          g.minionState = "waiting";
          g.minionTimer = 5;
        }
      } else if (g.minionState === "waiting") {
        g.minionTimer -= dt;
        if (g.minionTimer <= 0) {
          // 5 minik hayaletçik spawn et
          for (let i = 0; i < 5; i++) spawnBossMinion(g);
          g.minionState = "minions_alive";
        }
      }
    }
    // Donmuş hayalet: hareket yok, hasar yok, kasırga + temas dışında her şey atlanır
    if ((g.frozenUntil || 0) > now) {
      // Kasırga donmuş hayaleti de ezsin (hayalet oyuncu kasırga kullanamaz)
      if (playerKasirga && !game.player.dead) {
        const ddx = g.x - game.player.x, ddy = g.y - game.player.y;
        if (ddx * ddx + ddy * ddy < KASIRGA_R * KASIRGA_R) g.hp -= bossHasarSinirla(g, kasirgaBossPay(g, (g.isBoss ? KASIRGA_DPS : KASIRGA_YAKALA_DPS) * dt));
      }
      g.itme = null; // donmuş hayalet itilmez
      continue;
    }

    // Kasırga: yakındaki hayaleti içine çeker ve döndürür (boss yakalanmaz, aşağıda yerinde hasar alır)
    if (playerKasirga && !g.isBoss && !game.player.dead) {
      const kx = g.x - game.player.x, ky = g.y - game.player.y;
      if (g.kasirgaYorunge || kx * kx + ky * ky < KASIRGA_R * KASIRGA_R) {
        kasirgaDondur(g, dt);
        g.itme = null;
        g.hp -= KASIRGA_YAKALA_DPS * dt;
        continue; // yakalanan hayalet kovalamaz, değemez, ateş edemez
      }
    } else if (g.kasirgaYorunge) delete g.kasirgaYorunge; // kasırga bitti: kaldığı yerden kovalamaya döner

    // PTL2: patlamanın saçması (yapay zekâ hareketinden önce); ilk ITME_SERSEM sn hayalet hareket etmez
    const itmeAktif = g.itme ? hayaletItmeAdim(g, dt) : false;
    const itmeSersem = itmeAktif && g.itme.t < ITME_SERSEM;
    // En yakın hedefi kovalar; hedef yoksa (görünmezlik, herkes hayalet) rastgele dolaşır
    const hedef = enYakinHedef(g, hedefler);
    let tx, ty;
    if (!hedef) {
      if (!g.wanderUntil || g.wanderUntil < now) {
        g.wanderAngle = Math.random() * Math.PI * 2;
        g.wanderUntil = now + 800 + Math.random() * 1400;
      }
      tx = g.x + Math.cos(g.wanderAngle) * 200;
      ty = g.y + Math.sin(g.wanderAngle) * 200;
    } else {
      tx = hedef.x; ty = hedef.y;
    }
    // Y2D: yuvadan yeni çıkan hayalet kısa süre yarı hızda yaklaşır
    let hiz = itmeSersem ? 0 : g.speed;
    if (g._yumusakBas > 0) {
      g._yumusakBas -= dt;
      hiz *= 0.5;
    }
    if ((g._aracYavasSon || 0) > now) hiz *= 0.5; // ARC6: ışık cipinin UV ışını / vakum huni yavaşlatır (arac.js)
    if (typeof totemYavasla === "function") hiz *= totemYavasla(g); // TOT1: kalkan totemi aurasında %30 yavaş
    if ((g._kuleBuzSon || 0) > now) hiz *= KULE_TIP.buz.yavas; // KUL3: Buz kulesi
    if ((g._buzYavasSon || 0) > now) hiz *= (typeof HNS === "object" && HNS ? HNS.silah.buzkristal.yavasCarpan : 0.6); // AZR4: Buz Kristali
    // FIX4: yol alanı + kayarak adım + süzülerek kurtulma (hayaletHareket)
    g.temassiz = false;
    if (g.elit && typeof elitHareket === "function") { // BEC1: elit hayalet yeteneği (elit-hayalet.js); hareketi değiştirebilir
      const eo = elitHareket(g, hedef, dt, now, hiz);
      if (eo) { if (eo.tx !== undefined) { tx = eo.tx; ty = eo.ty; } if (eo.hiz !== undefined) hiz = eo.hiz; }
    }
    if (g.isBoss && g.bs && typeof bossSaldiriHareket === "function") { // BOS2: boss vuruş kararı; vuruş çekerken yerinde durur
      const bo = bossSaldiriHareket(g, hedef, dt, now);
      if (bo && bo.hiz !== undefined) hiz = bo.hiz;
    }
    hayaletHareket(g, tx, ty, !!hedef, hiz, dt, now, itmeAktif);

    // Kasırga: oyuncuya yakın hayaletlere DPS (hayalet oyuncu kasırga kullanamaz)
    if (playerKasirga && !game.player.dead) {
      const ddx = g.x - game.player.x, ddy = g.y - game.player.y;
      if (ddx * ddx + ddy * ddy < KASIRGA_R * KASIRGA_R) g.hp -= bossHasarSinirla(g, kasirgaBossPay(g, KASIRGA_DPS * dt));
    }

    // Oyuncuya değme (görünmezken hasar yok, spectator iken yok)
    if (!game.player.dead && !ghostMode && !playerInvisible && game.player.invuln <= 0 && !g.temassiz) {
      const d2 = Math.hypot(g.x - game.player.x, g.y - game.player.y);
      if (d2 < g.r + game.player.r) {
        damagePlayer();
      }
    }
    if ((game.bot || game.bot2) && typeof botTemasHasar === "function") botTemasHasar(g); // BDY1: hayalet bota da çarpar

    if (!g.isBoss && !g.canShoot && typeof atisHayalet === "function") atisHayalet(g, hedef, now); // ATS1: dinamit bırakan hayalet
    // Ateş edebilen hayaletler / boss: kovaladığı hedefe
    if (g.canShoot && (g.nextShot || 0) <= now && hedef) {
      const dxf = hedef.x - g.x;
      const dyf = hedef.y - g.y;
      const df = Math.hypot(dxf, dyf) || 1;
      // Sadece hedefin ekranı civarında ve yeterince yakınsa ateş et
      const mk = game.mantikKamera || game.camera, mW = game.mantikW || game.W, mH = game.mantikH || game.H; // KMR1
      const benimEkranimda = g.x > mk.x - 80 && g.x < mk.x + mW + 80 &&
                             g.y > mk.y - 80 && g.y < mk.y + mH + 80; // KMR1
      const onScreen = hedef.ben ? benimEkranimda
        : Math.abs(dxf) < mW / 2 + 80 && Math.abs(dyf) < mH / 2 + 80; // KMR1
      if (onScreen && df < 700) {
        const projSpeed = g.isBoss ? 280 : 240;
        // Boss çoklu mermi (geç bölümlerde 3'lü)
        const offsets = (g.isBoss && game.level >= 8) ? [-0.18, 0, 0.18] : [0];
        const atisTur = !g.isBoss && !g.elit && typeof atisTurunu === "function" ? atisTurunu(g) : "duz"; // ATS1: parabol / büyü / top
        let atisAtildi = false;
        if (atisTur !== "duz") {
          atisAtildi = atisAt(g, hedef, atisTur, now);
          if (!atisAtildi) offsets.length = 0; // tür havuzu dolu: bu atış ertelenir
        }
        if (atisTur === "duz" || !atisAtildi) for (const off of offsets) {
          const ang = Math.atan2(dyf, dxf) + off;
          game.enemyProjectiles.push({
            x: g.x, y: g.y,
            vx: Math.cos(ang) * projSpeed,
            vy: Math.sin(ang) * projSpeed,
            life: 3,
            isBoss: !!g.isBoss,
          });
        }
        if (benimEkranimda && atisTur === "duz") { if (g.isBoss && typeof audio.bossDuz === "function") { audio.bossDuz(); if (typeof audio.bossDuzNida === "function") audio.bossDuzNida(); } else if (typeof audio.hAtis === "function") audio.hAtis(); else audio.fire(); } // BSS1: boss düz atışı bossDuz + seyrek nida (BOSLUK 5 sn); SFX3: hayalet atışı kendi sesi
        g.nextShot = now + (atisTur !== "duz" && !atisAtildi ? 600 : (g.fireRate || 2400));
      } else {
        // Görüş yoksa kısa beklet
        g.nextShot = now + 500;
      }
    }
  }
  bossEvreAdim(dt); // BOS5: boss evre kalkanı (%66/%33) ve öfke (%25)
  if (typeof bossSaldiriAdim === "function" && !(window.AgSunucu && AgSunucu.bossSaldiriSunucuda && AgSunucu.bossSaldiriSunucuda())) bossSaldiriAdim(dt); // SRV16
  if (game.player.invuln > 0) game.player.invuln -= dt;

  // Düşman mermileri
  for (let i = game.enemyProjectiles.length - 1; i >= 0; i--) {
    const p = game.enemyProjectiles[i];
    if (p.sunucu) continue; // SRV10
    if (p.tur && typeof atisMermiAdim === "function") { // ATS1: parabol, büyü, top, dinamit (hayalet-atis.js)
      if (atisMermiAdim(p, dt, now) === "sil") game.enemyProjectiles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0 || collidesWalls(p.x, p.y, 4)) {
      game.enemyProjectiles.splice(i, 1);
      continue;
    }
    if ((game.bot || game.bot2) && typeof botMermiHasar === "function" && botMermiHasar(p)) { game.enemyProjectiles.splice(i, 1); continue; } // BDY1
    // Oyuncuya isabet
    if (!ghostMode && !playerInvisible && game.player.invuln <= 0) {
      const d = Math.hypot(p.x - game.player.x, p.y - game.player.y);
      if (d < game.player.r + 7) {
        damagePlayer("mermi"); // AZR1: düşman mermisi = atış
        spawnHitParticles(p.x, p.y);
        game.enemyProjectiles.splice(i, 1);
      }
    }
  }

  // Aktif güç efektleri (timer'lar). Hayalet (ölü) oyuncunun Fanatik hortumu hasar vermez.
  if (power && power.type === "fanatik" && !game.player.dead) {
    game.pulseTimer = (game.pulseTimer || 0) + dt;
    if (game.pulseTimer >= DENGE.fanatikAralik) {
      game.pulseTimer = 0;
      let any = false;
      for (const g of game.ghosts) {
        if (g.cikis > 0) continue;
        if (Math.hypot(g.x - game.player.x, g.y - game.player.y) < 110) {
          g.hp -= bossHasarSinirla(g, game.player.damage);
          any = true;
          // Itme efekti
          const ax = g.x - game.player.x, ay = g.y - game.player.y;
          const al = Math.hypot(ax, ay) || 1;
          const pushX = g.x + (ax / al) * 25, pushY = g.y + (ay / al) * 25;
          if (!collidesWalls(pushX, g.y, g.r)) g.x = pushX;
          if (!collidesWalls(g.x, pushY, g.r)) g.y = pushY;
        }
      }
      // Tornado görseli
      for (let p = 0; p < 12; p++) {
        const a = Math.random() * Math.PI * 2;
        const r = 60 + Math.random() * 50;
        game.particles.push({
          x: game.player.x + Math.cos(a) * r,
          y: game.player.y + Math.sin(a) * r,
          vx: Math.cos(a + Math.PI/2) * 80, vy: Math.sin(a + Math.PI/2) * 80,
          life: 0.4, color: "#fde047",
        });
      }
      if (any) audio.hit();
      // Ölmüş hayaletleri temizle
      for (let i = game.ghosts.length - 1; i >= 0; i--) {
        if (game.ghosts[i].hp <= 0) killGhost(game.ghosts[i], i);
      }
    }
  }

  } // ========== HOST-ONLY blok bitiş ==========
  if (typeof bossSaldiriOyuncu === "function") bossSaldiriOyuncu(dt); // BOS2: kendi oyuncuma değen boss vuruşu ve kanca çekmesi (her kip)

  // ========== CLIENT-ONLY: ara değerleme + invuln + hayalet-temas + düşman mermisi temas + güç hasarları ==========
  if (online.mode === "client") {
    // Host'un görüntüleri akışın gecikmesi kadar geriden ara değerlenir (sıçramasız, akıcı hareket)
    const dg = akisGecikme(online.durumAkis || (online.durumAkis = akisYeni()), now);
    for (const g of game.ghosts) {
      if (!g.sunucu) aradegerle(g, now, dg); // SRV8: sunucunun hayaleti AgSunucu.oyunKare'de ara değerlenir
      hayaletSesi(g, now);
    }
    for (const p of game.enemyProjectiles) { if (p.sunucu) continue; aradegerle(p, now, dg); } // SRV10
    if (game.player.invuln > 0) game.player.invuln -= dt;
    const cpower = getActivePower();
    const cghostMode = cpower && cpower.type === "kent";
    const cinvisible = (game.player.invisibleUntil || 0) > now || !!game.player.gizli; // çalıda saklanma: gizli gibi
    const ckasirga = (game.player.kasirgaUntil || 0) > now;
    if (!game.player.dead && !cghostMode && !cinvisible && game.player.invuln <= 0) {
      for (const g of game.ghosts) {
        if ((g.frozenUntil || 0) > now || g.temassiz || g.sunucu) continue; // donmuş hayalet değemez (BEC1: totem de); SRV8: sunucunun hayaletinde temas kararı sunucuda
        const dg = Math.hypot(g.x - game.player.x, g.y - game.player.y);
        if (ckasirga && !g.isBoss && dg < KASIRGA_R) continue; // kasırgaya yakalanan hayalet değemez
        if (dg < g.r + game.player.r) {
          damagePlayer();
          break;
        }
      }
    }
    for (let i = game.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = game.enemyProjectiles[i];
      if (p.sunucu) continue; // SRV10
      if (p.tur && typeof atisTemasEder === "function" && !atisTemasEder(p)) continue; // ATS1: havadaki parabol ve dinamit dokunma hasarı vermez
      if (!game.player.dead && !cghostMode && !cinvisible && game.player.invuln <= 0) {
        const d = Math.hypot(p.x - game.player.x, p.y - game.player.y);
        if (d < game.player.r + (p.tur ? atisTemasYaricapi(p) : 7)) {
          damagePlayer("mermi"); // AZR1: düşman mermisi = atış
          spawnHitParticles(p.x, p.y);
          if (p.tur) atisIstemciTemas(p);
          mermiBitti(p);
          game.enemyProjectiles.splice(i, 1);
        }
      }
    }
    // Fanatik gücü (DENGE.fanatikAralik) ve kasırga (0,5 sn): hasar host'a vuruş olarak gider
    const fanatik = cpower && cpower.type === "fanatik";
    const kasirga = (game.player.kasirgaUntil || 0) > now;
    if (!game.player.dead && (fanatik || kasirga)) {
      // SLH4: iki ayrı sayaç; ikisi birlikte açıkken Fanatik tekmesi kasırganın 0,5 sn aralığına inmez (tek kişilik oyunla aynı)
      const tekmeVakti = fanatik && (game.pulseTimer = (game.pulseTimer || 0) + dt) >= DENGE.fanatikAralik;
      const kasirgaVakti = kasirga && (game.kasirgaTimer = (game.kasirgaTimer || 0) + dt) >= 0.5; // DNG2: kasırga silahının aralığı değişmez
      if (tekmeVakti) game.pulseTimer = 0;
      if (kasirgaVakti) game.kasirgaTimer = 0;
      if (tekmeVakti || kasirgaVakti) {
        let any = false;
        for (const g of game.ghosts) {
          if (g.cikis > 0) continue; // belirmekte olan hayalet vurulamaz
          const d = Math.hypot(g.x - game.player.x, g.y - game.player.y);
          let dmg = 0;
          if (tekmeVakti && d < 110) dmg += game.player.damage;
          if (kasirgaVakti && d < KASIRGA_R) dmg += kasirgaBossPay(g, (g.isBoss ? KASIRGA_DPS : KASIRGA_YAKALA_DPS) * 0.5); // DNG5: boss bütçesi
          if (dmg > 0) { uzaktanVur(g, dmg); spawnHitParticles(g.x, g.y); any = true; }
        }
        if (tekmeVakti) {
          for (let k = 0; k < 12; k++) {
            const a = Math.random() * Math.PI * 2;
            const r = 60 + Math.random() * 50;
            game.particles.push({
              x: game.player.x + Math.cos(a) * r,
              y: game.player.y + Math.sin(a) * r,
              vx: Math.cos(a + Math.PI / 2) * 80, vy: Math.sin(a + Math.PI / 2) * 80,
              life: 0.4, color: "#fde047",
            });
          }
        }
        if (any) audio.hit();
      }
    }
  }

  // Rani gücü: 5 sn'de bir 1 can (her modda kendi canıma)
  const raniGucu = getActivePower();
  if (raniGucu && raniGucu.type === "rani" && !game.player.dead) {
    game.healTimer = (game.healTimer || 0) + dt;
    if (game.healTimer >= 5) {
      game.healTimer = 0;
      if (game.player.hp < game.player.maxHp) {
        game.player.hp++;
        audio.pickup();
        showFloat("+1 ❤️", game.player.x, game.player.y - 30);
      }
    }
  }

  // Diğer oyuncular: ara değerleme, yürüme adımı, görüntü atışları; "Host bekleniyor" şeridi ve takım listesi
  if (online.mode) {
    for (const [uid, rp] of Object.entries(online.remotePlayers)) {
      const ox = rp.x, oy = rp.y;
      const gecikme = rp.akis ? akisGecikme(rp.akis, now) : 0;
      aradegerle(rp, now, gecikme);
      if (window.AgSunucu && AgSunucu.uzakKonum) AgSunucu.uzakKonum(rp, now); // SRV6
      // SU2: öbür oyuncu suyun üstünden kaymasın; en yeni gerçek görüntü de sudaysa dokunma,
      // değilse ara değerleme zamanındaki düz çizgi noktasını (karadaysa) hedefle
      if (!rp.dead && !(CHARACTERS[rp.charKey] && CHARACTERS[rp.charKey].waterImmune)
          && typeof collidesWaters === "function" && collidesWaters(rp.x, rp.y, 6)
          && !(typeof koprudeMi === "function" && koprudeMi(rp.x, rp.y))) {
        const b = rp._gt;
        if (b && b.t && b.t.length > 0) {
          const n = b.t.length;
          const sx = b.x[n - 1], sy = b.y[n - 1];
          const yeniSuda = collidesWaters(sx, sy, 6) && !(typeof koprudeMi === "function" && koprudeMi(sx, sy));
          if (!yeniSuda) { // SU2: en yeni gerçek görüntü karadaysa düzelt
            let hx = sx, hy = sy, dokunma = false; // SU2
            if (n >= 2) {
              const tr = now - (gecikme || ARA_GECIKME_MS);
              let i = n - 2;
              while (i > 0 && b.t[i] > tr) i--;
              const h = Math.max(1, b.t[i + 1] - b.t[i]);
              let u = (tr - b.t[i]) / h;
              if (u < 0) u = 0; else if (u > 1) u = 1;
              // SU2: çizilen anı çevreleyen iki gerçek görüntüden biri sudaysa dokunma (oyuncu o anda gerçekten sudaydı)
              const iSuda = collidesWaters(b.x[i], b.y[i], 6) && !(typeof koprudeMi === "function" && koprudeMi(b.x[i], b.y[i]));
              const jSuda = collidesWaters(b.x[i + 1], b.y[i + 1], 6) && !(typeof koprudeMi === "function" && koprudeMi(b.x[i + 1], b.y[i + 1]));
              if (iSuda || jSuda) dokunma = true; // SU2: oyuncu o anda gerçekten sudaydı
              else {
                const lx = b.x[i] + (b.x[i + 1] - b.x[i]) * u;
                const ly = b.y[i] + (b.y[i + 1] - b.y[i]) * u;
                if (!collidesWaters(lx, ly, 6)) { hx = lx; hy = ly; }
                else if (!collidesWaters(b.x[i], b.y[i], 6)) { hx = b.x[i]; hy = b.y[i]; }
              }
            }
            if (!dokunma) { // SU2
              rp.x = hx; rp.y = hy;
              rp._kx = 0; rp._ky = 0;
            }
          }
        }
      }
      rp._kimlik = uid; uzakDurus(rp, ox, oy, dt);
      if (rp._petG && rp._petG._gt) { aradegerle(rp._petG, now, gecikme); rp.petHx = rp._petG.x; rp.petHy = rp._petG.y; }
    }
    uzaktakiAtislar(dt, now);
  }
  hostBeklemeGostergesi(now);
  takimCiz(now);

  // Otomatik atış (en yakın hayalete) — güçle hızlanır (spectator atış yapamaz)
  const firePower = getActivePower();
  let fireDelay = game.player.fireDelay;
  // Güç ve silah hız çarpanları çarpılmaz, toplanır: Ponko (÷1,75) + Baloncuk (0.65) → /(1 + 0.75 + 0.538...)
  let hizCarpani = 1;
  if (firePower && firePower.type === "ponko") hizCarpani += DENGE.gucAtis - 1;
  if (GUNS[game.player.gun]) hizCarpani += 1 / GUNS[game.player.gun].delayMul - 1;
  fireDelay = Math.max(60, fireDelay / hizCarpani * (typeof avciTakiCarpan === "function" ? avciTakiCarpan("atis") : 1)); // AZR4: Keskin Nişan
  game.player.tepAyar = tepmeAtisAyari(game.player.gun || "", fireDelay); // TPM3: tepme döngüsünden hızlı atış hasara ve alana çevrilir
  fireDelay = game.player.tepAyar.aralik;
  updateBot(dt, now);
  if (game.bot2) updateBot(dt, now, game.bot2);
  petGuncelle(dt, now); // pet: oyuncuyu izler, yakındaki hayalete saldırır (pet.js)
  botPetAyir(); // bot ile pet üst üste binmesin
  if (!_mg) havaGuncelle(dt); // yarasalar ve fırtına bulutu: yalnız görsel (hava.js)
  if (online.mode) uzakPetleriGuncelle(dt);
  if (keys["b"] && game.bot) game.player.botTargetUntil = now + 300; // klavye: B'ye basılıyken Bot'a ateş
  let fireTarget = (!game.player.dead && !game.player.gizli && !game.evPerde && !(online.mode && typeof ilkGoruntuBekliyor === "function" && ilkGoruntuBekliyor())) ? hedefTut(nearestGhost(silahErisim(), true), silahErisim()) : null; // çalıda ve ev perdesinde ateş yok; SLH4: kısa menzilli silah erişemediğine ateş etmez
  const bot = game.bot;
  if (bot && !game.player.dead && !game.evPerde && game.player.botTargetUntil > now &&
      Math.hypot(bot.x - game.player.x, bot.y - game.player.y) < game.player.range * 1.5) {
    fireTarget = bot;
  }
  if (online.mode && typeof gizliHedef === "function") fireTarget = gizliHedef(fireTarget, silahErisim()); // GZH1
  if (fireTarget && (fireTarget === bot || fireTarget.gzh) && !atisYoluAcik(game.player.x, game.player.y, fireTarget)) fireTarget = null; // ENG1
  // KTR1: gövde hedefe dönmeden mermi çıkmaz (en çok 0,2 sn beklenir; hazırlık sürerken de döndüğü için atış hızı düşmez)
  {
    const P = game.player, aci = fireTarget ? Math.atan2(fireTarget.x - P.x, fireTarget.y - P.y) : P.aci3d;
    if (!Number.isFinite(P._govdeAci)) P._govdeAci = Number.isFinite(aci) ? aci : 0;
    else if (Number.isFinite(aci)) P._govdeAci += donusAdim(aci - P._govdeAci, dt);
    if (fireTarget && now - game.lastFire >= fireDelay) {
      P._nisanBek = (P._nisanBek || 0) + dt;
      const fark = Math.abs(Math.atan2(Math.sin(aci - P._govdeAci), Math.cos(aci - P._govdeAci)));
      if (fark < KTR.atisAci || P._nisanBek >= KTR.atisBekle) { fireProjectile(fireTarget); game.lastFire = now; P._nisanBek = 0; }
    } else P._nisanBek = 0;
  }
  // Silah yükseltme/indirme animasyonu: hedef varken yukarı çekilir, yoksa iner
  if (fireTarget) {
    game.player.bakisSol = fireTarget.x < game.player.x; // 3D kareler: ateş edilen hedefe bak
    game.player.aci3d = Math.atan2(fireTarget.x - game.player.x, fireTarget.y - game.player.y);
    game.player._adimBakis = game.player.aci3d; // ADM1: hedefe bakarken yan/geri yürüyüş adımı bakış eksenine göre
    game.player.aimRaise = Math.min(1, (game.player.aimRaise || 0) + dt * 6);
  } else {
    game.player._adimBakis = undefined; // hedef yok: model gidiş yönüne bakar
    game.player.aimRaise = Math.max(0, (game.player.aimRaise || 0) - dt * 4);
  }
  // Geri tepme: atışta 1'e fırlar, hızlıca söner
  game.player.shootRecoil = Math.max(0, (game.player.shootRecoil || 0) - dt * 6);

  // Mermiler
  if (online.mode && typeof gizliMermiKontrol === "function") gizliMermiKontrol(); // GZH1: gizli hayalete değen mermiler
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    if (p.prv) { if (pervaneIlerle(p, dt, now)) { const z = game.projectiles.indexOf(p); if (z >= 0) game.projectiles.splice(z, 1); } continue; } // BMR1
    if (p.homing) steerHoming(p, dt);
    if (p.yeni) p.yeni = false; // NML1: doğduğu karede ilerlemez (ilk çizim namlu ucunda)
    else { p.x += p.vx * dt; p.y += p.vy * dt; if (p.dalga) atisDalgaIlerle(p, dt); }
    if (typeof aeMermiIziGuncelle === "function") aeMermiIziGuncelle(p); // kısa iz (en çok 4 nokta)
    // Oyuncu mermisi görünür alanın (24 px pay) dışına çıkınca silinir; ekran dışına hasar gitmez
    if (p.oyuncuMermisi && gorunurPencereDisi(p.x, p.y)) {
      game.projectiles.splice(i, 1);
      continue;
    }
    p.life -= dt;
    if (p.life <= 0 || collidesWalls(p.x, p.y, SBT.mermiDuvarYaricap)) {
      game.projectiles.splice(i, 1);
      continue;
    }
    // Diğer oyuncunun atışı yalnız görüntüdür (hasarı kendi cihazı bildirir): hayalete değince söner
    if (p.gorsel) {
      for (const g of game.ghosts) {
        if (Math.hypot(p.x - g.x, p.y - g.y) < g.r + SBT.mermiVurusPay) {
          spawnHitParticles(p.x, p.y);
          game.projectiles.splice(i, 1);
          break;
        }
      }
      continue;
    }
    // Bot'a nişanlı mermi Bot'a değdi mi?
    if (p.atBot && game.bot && Math.hypot(p.x - game.bot.x, p.y - game.bot.y) < game.bot.r + 8) {
      game.projectiles.splice(i, 1);
      damageBot(p.dmg);
      continue;
    }
    // Düşman mermisini vurdu mu? (havada engelleme)
    let blockedEnemy = false;
    for (let k = game.enemyProjectiles.length - 1; k >= 0; k--) {
      const ep = game.enemyProjectiles[k];
      const hitR = ep.tur && typeof atisVurusYaricapi === "function" ? atisVurusYaricapi(ep) : (ep.isBoss ? 11 : 8) + 4;
      if (Math.hypot(p.x - ep.x, p.y - ep.y) < hitR) {
        if (ep.tur && typeof atisOyuncuMermisi === "function" && atisOyuncuMermisi(ep, p) === "tuket") { // ATS1: top 2 vuruş, dinamit erken patlar
          game.projectiles.splice(i, 1); audio.hit(); blockedEnemy = true; break;
        }
        spawnHitParticles(ep.x, ep.y);
        // Küçük kıvılcım patlaması
        for (let z = 0; z < 6; z++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 60 + Math.random() * 80;
          game.particles.push({ x: ep.x, y: ep.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3, color: ep.isBoss ? "#fb923c" : "#c4b5fd" });
        }
        if (online.mode === "client" || ep.sunucu) mermiBitti(ep); // SRV10
        game.enemyProjectiles.splice(k, 1);
        game.projectiles.splice(i, 1);
        audio.hit();
        blockedEnemy = true;
        break;
      }
    }
    if (blockedEnemy) continue;
    // Hayalete vurdu mu?
    for (let j = game.ghosts.length - 1; j >= 0; j--) {
      const g = game.ghosts[j];
      if (g.cikis > 0) continue; // yuvadan yeni çıkan hayalet kısa süre vurulamaz
      if (p.hits && p.hits.includes(g)) continue; // delen mermi aynı hayalete iki kez vurmaz
      if (p.oyuncuMermisi && gorunurPencereDisi(g.x, g.y)) continue; // görünüm dışındaki hayalete hasar yok
      if (Math.hypot(p.x - g.x, p.y - g.y) < g.r + SBT.mermiVurusPay) {
        let _elitPd = p.dmg;
        if (p.sunucuMermi && g.sunucu) { spawnHitParticles(p.x, p.y); audio.hit(); game.projectiles.splice(i, 1); break; } // SRV8: düz mermi sunucuda da uçuyor; burada yalnız görsel tahmin (hasar ve ölüm sunucudan)
        if (p.sup && g.isBoss && typeof superVurusHasari === "function") p.dmg = superVurusHasari(p, g); // SLH3/BOS5: boss'a süper çarpanı ≤ 1,5×
        if (g.elit && typeof elitMermiKarar === "function") { // BEC1: kalkan söndürür, ayna yansıtır, gölge geçirir, sersem elit 2 kat hasar alır
          const ek = elitMermiKarar(g, p, now);
          if (ek.k === "gec") continue;
          if (ek.k) { game.projectiles.splice(i, 1); elitMermiSondur(g, p, ek.k); break; }
          if (ek.c !== 1) p.dmg = _elitPd * ek.c;
        }
        if (g.isBoss && g.bk > 0 && typeof bossKalkanKarar === "function" && bossKalkanKarar(g, p)) { // BOS2: boss kalkanı önden gelen mermiyi söndürür
          game.projectiles.splice(i, 1);
          if (typeof elitMermiSondur === "function") elitMermiSondur(g, p, "blok");
          break;
        }
        spawnHitParticles(p.x, p.y);
        if (p.alan > 0) {
          // Büyük yıldız: küçük alanda iki kat hasar (görsel patlama)
          game.projectiles.splice(i, 1);
          const yildizlar = [];
          for (const g2 of game.ghosts) {
            if (g2.cikis > 0) continue;
            if (p.oyuncuMermisi && g2 !== g && gorunurPencereDisi(g2.x, g2.y)) continue; // SLH4: görünüm dışına hasar yok (tek mermide olduğu gibi)
            if (Math.hypot(p.x - g2.x, p.y - g2.y) < p.alan + g2.r) yildizlar.push(g2);
          }
          for (const g2 of yildizlar) {
            if (game.ghosts.indexOf(g2) < 0) continue; // DNT-C-1: alandaki önceki ölüm (Çağıran → totem) bu hayaleti diziden çıkardıysa vurulmaz
            // SLH4: çarpılan hayaletin elit/boss düzeltmesi (p.dmg) yalnız ona; alandaki ötekiler ham hasarı, boss ise süper tavanını alır
            const yd = g2 === g ? p.dmg : (p.sup && g2.isBoss && typeof superVurusHasari === "function" ? superVurusHasari({ ...p, dmg: _elitPd }, g2) : _elitPd);
            if (online.mode === "client") uzaktanVur(g2, yd);
            else {
              g2.hp -= bossHasarSinirla(g2, yd);
              if (g2.hp <= 0) killGhost(g2, game.ghosts.indexOf(g2));
            }
          }
          for (let z = 0; z < 14; z++) {
            const a = Math.random() * Math.PI * 2;
            game.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 0.45, color: p.buyukYildiz ? "#fde047" : "#e9d5ff" });
          }
          if (!p.buyukYildiz) game.effects.push({ type: "tepAlan", x: p.x, y: p.y, r: 0, rMax: p.alan, life: 0.28, maxLife: 0.28 }); // TPM3: vuruş alanı görünsün (hafif halka; patlama izi bırakmaz)
          audio.hit();
          if (p.sup && typeof superVurus === "function") superVurus(p, g, now); // SLH3
          break;
        }
        if (p.maksVurus > 0) {
          // Gökkuşağı: tam 3 hayaleti deler (pierce alanı yine 3 kalır)
          (p.hits || (p.hits = [])).push(g);
          if (p.hits.length >= p.maksVurus) game.projectiles.splice(i, 1);
          else delenYonu(p);
        } else if (p.pierce > 0) { p.pierce--; (p.hits || (p.hits = [])).push(g); delenYonu(p); }
        else game.projectiles.splice(i, 1);
        if (online.mode === "client") {
          // Client: host'a hit event gönder
          uzaktanVur(g, p.dmg);
          if (p.yaki) { g._benYaktim = true; g.burnUntil = Math.max(g.burnUntil || 0, now + 1500); if (!g.burnNext || g.burnNext < now) g.burnNext = now + 500; } // GZD2: konukta Ejder Nefesi yanığı (eskiden yalnız kurucuda yakıyordu)
          if (!(typeof zirhVurus === "function" && zirhVurus(g, p.x, p.y))) audio.hit(); // ZIR2: zırhlıda demir sesi
        } else {
          g.hp -= bossHasarSinirla(g, p.dmg);
          if (p.yaki) {
            g.burnUntil = Math.max(g.burnUntil || 0, now + 1500);
            if (!g.burnNext || g.burnNext < now) g.burnNext = now + 500;
          }
          g.uzakVurdu = false; // son vuruş benim: ölürse bana sayılır
          if (g.hp <= 0) {
            if (typeof zirhVurus === "function") zirhVurus(g, p.x, p.y, true); // ZIR2: öldürücü vuruşta kıvılcım
            killGhost(g, j);
          } else {
            hasarPuani(g, p.dmg, false); // AKI1: uçan hasar sayısı
            vurusGeriIt(g, p.vx, p.vy);  // AKI1: mermi yönünde 6 px geri itme
            if (!(typeof zirhVurus === "function" && zirhVurus(g, p.x, p.y))) audio.hit(); // ZIR2
          }
        }
        if (p.sup && typeof superVurus === "function") superVurus(p, g, now); // SLH3: süper vuruş (patlama, zincir, sekme, geri itme)
        if (p.gun && typeof nadirSilahVurus === "function") nadirSilahVurus(p, g, now, _elitPd); // AZR4: buz yavaşlatma, fırtına zinciri, kuyruklu alan
        p.dmg = _elitPd;
        break;
      }
    }
  }

  // Toplanabilirler — ömür dolunca yokol, mıknatıs alanı değişir
  const pickPower = getActivePower();
  const magnetR = ((pickPower && pickPower.type === "mark") ? DENGE.mikYaricap : 80) * (typeof avciTakiCarpan === "function" ? avciTakiCarpan("miknatis") : 1); // AZR4: Mıknatıs Kolye
  const magnetSpeed = (pickPower && pickPower.type === "mark") ? 420 : 200;
  const istemci = online.mode === "client";
  for (let i = game.pickups.length - 1; i >= 0; i--) {
    const p = game.pickups[i];
    if (p.ucus > 0 && typeof sandikPikapUcus === "function" && sandikPikapUcus(p, dt)) continue; // SND3: sandıktan uçan ganimet toplanmaz, çekilmez
    if (p.life === undefined) p.life = (p.kind === "guc") ? 18 : 12;
    if (!istemci && !p._yer) { p._yer = true; pikapYereAl(p); } // TTR1
    if (istemci) {
      p.life = Math.max(0.05, p.life - dt); // ömrü host bilir: süresi dolanı host siler, burada yalnız yanıp söner
    } else {
      p.life -= dt;
      if (p.life <= 0) { game.pickups.splice(i, 1); continue; }
    }
    if (typeof pikapAlinamaz === "function" && pikapAlinamaz(p)) { // TAV1
      if (!game.player.dead && Math.hypot(p.x - game.player.x, p.y - game.player.y) < game.player.r + 8) pikapAlinamazBildir(p); // TAV1
      continue;
    }
    const d = Math.hypot(p.x - game.player.x, p.y - game.player.y);
    if (d < magnetR && !game.player.dead) {
      const dx = (game.player.x - p.x) / Math.max(d, 1);
      const dy = (game.player.y - p.y) / Math.max(d, 1);
      p.x += dx * magnetSpeed * dt;
      p.y += dy * magnetSpeed * dt;
      p.cekiliyor = true;
    }
    if (!game.player.dead && d < game.player.r + 8) {
      const degerli = istemci && degerliToplama(p.kind);
      if (degerli && typeof p._idx === "number") {
        // Değerli toplama: ödül hemen verilmez; host onayı (ald) gelince verilir
        online.alinanlar.add(p._idx);
        online.pendingEvents.push({ type: "pickup", pi: p._idx, by: online.uid });
        online._aldBekleyen.set(p._idx, { kind: p.kind, value: p.value, x: p.x, y: p.y, t: performance.now(),
          sn: p.sn, sj: p.sj !== undefined ? p.sj : p._idx }); // AZR1c: zırh seçim tohumu (sandık sırası, ganimet sırası)
      } else {
        collectPickup(p);
        if (!istemci && online.mode === "host" && degerliToplama(p.kind)) {
          game._alindi.push([kimlik(p), String(online.uid || "")]); // host kendi aldı: istemciler onaylansın
          if (game._alindi.length > 20) game._alindi.splice(0, game._alindi.length - 20);
        }
        if (istemci && typeof p._idx === "number") {
          // Client: lokal sil + host'a sildirme event'i gönder; host silene kadar yeniden görünmesin
          online.alinanlar.add(p._idx);
          online.pendingEvents.push({ type: "pickup", pi: p._idx, by: online.uid });
        }
      }
      game.pickups.splice(i, 1);
    }
  }
  aldBekleyenleriGuncelle(performance.now()); // host onayı gelmezse eski davranış: 1,5 sn sonra yerel ödül
  if (!_mg && typeof hikayeGuncelle === "function") hikayeGuncelle(); // hatıraya değme (mıknatıs çekmez)
  if (!_mg && typeof haritaGuncelle === "function") haritaGuncelle();

  // Parçacıklar
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    if (p.life <= 0) game.particles.splice(i, 1);
  }

  // Efektler (bomba halkası, roket)
  updateEffects(dt);

  // Silah/kasırga ile düşen hp'leri toplu temizle
  for (let i = game.ghosts.length - 1; i >= 0; i--) {
    if (game.ghosts[i].hp <= 0) killGhost(game.ghosts[i], i);
  }

  // GEC1: bölüm geçişi (duraklatılmışken update çalışmaz, sayaçlar da durur)
  if (typeof gec1Guncelle === "function") gec1Guncelle(dt, now);

  // Kasırga görseli render'da çizilir (anim.js kasirgaCiz: dönen hortumlar, rüzgâr halkası, uçuşan yapraklar)

  // Kamera takibi: kare hızından bağımsız yumuşatma + ileri bakış (AKI1)
  kameraGuncelle(dt, false);
  if (typeof balonSikistir === "function") balonSikistir(); // BAL3: balon konumu oyuncu ve kamera güncellendikten sonra menzile ve pencereye yeniden kıstırılır (balon.js)
  if (!_mg && typeof yon1Guncelle === "function") yon1Guncelle(dt); // YON1: hayaletler bitince "bu yöne git" ipucu (yalnız görüntü)

  updateHUD();
}

// ====== GEC1: bölüm geçişi (kutlama → portal → iris → başlık kartı) ======
function gec1Aktif() { return !!(game.gec1 && game.gec1.aktif); }
function gec1SpawnKilit() { return gec1Aktif() || (typeof ilkGoruntuKilit === "function" && ilkGoruntuKilit()); } // ILK1: oyuncu ekranı görmeden hayalet doğmaz

function gec1BannerKapat() {
  const el = document.getElementById("gec1-banner");
  if (el) el.classList.remove("show");
}

// Kutlama şeridi: para/elmas sayaçları kutlama boyunca yukarı sayar
function gec1BannerYaz(now, zorla) {
  const s = game.gec1, el = document.getElementById("gec1-banner");
  if (!s || !el) return;
  if (!zorla && now - (s.sonYazi || 0) < 100) return;
  s.sonYazi = now;
  const k = Math.max(0, Math.min(1, (now - s.bas) / Math.max(1, s.kutlamaSure)));
  const para = Math.round(s.para0 + (game.runPara - s.para0) * k);
  const elmas = Math.round(s.elmas0 + (game.runElmas - s.elmas0) * k);
  el.textContent = t("🎉 Bölüm {n} tamam!", { n: s.n }) + `  💰 ${para}  💎 ${elmas}`;
  el.classList.add("show");
}

// Kutlama: havai fişek kareleri varsa animasyon, yoksa mevcut parçacık patlaması
function gec1Fisek(s, now) {
  if (s.mod === "fade" || !game.player) return;
  const gecen = (now - s.bas) / 1000;
  const ates = [0.25, 0.85, 1.45];
  const ofs = [[-70, -60], [70, -75], [0, 55]];
  while (s.fisekIdx < ates.length && gecen >= ates[s.fisekIdx]) {
    const i = s.fisekIdx++;
    const x = game.player.x + ofs[i][0], y = game.player.y + ofs[i][1];
    if (typeof fsKutlamaAt === "function") { // FSK1: roketlar farklı yerlerden kalkar, farklı türlerde patlar (havai-fisek.js); eski kare efekti yalnız yedek
      fsKutlamaAt(i, game.player.x, game.player.y, false);
    } else if (typeof animHazir === "function" && animHazir("havai-fisek") && typeof animEfektEkle === "function") {
      animEfektEkle("kare", x, y, { ad: "havai-fisek", sure: 0.8, boyut: 120 });
    } else {
      for (let j = 0; j < 18; j++) {
        const a = j * (Math.PI * 2 / 18), sp = 70 + Math.random() * 90;
        game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7, color: ["#fde047", "#fb7185", "#38bdf8", "#34d399", "#c084fc", "#fb923c"][j % 6] });
      }
      if (typeof aeParlama === "function") aeParlama(0.12);
    }
  }
}

// Haritada kalan toplanabilirler avcıya uçar ve toplanır (istemcide para host'a aittir)
function gec1Miknatis(dt) {
  const P = game.player;
  if (!P) return;
  for (let i = game.pickups.length - 1; i >= 0; i--) {
    const p = game.pickups[i];
    if (p.ucus > 0) continue; // SND3: uçuş bitince çekilir
    if (typeof pikapAlinamaz === "function" && pikapAlinamaz(p)) continue; // TAV1
    const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy);
    if (d < P.r + 14) {
      collectPickup(p);
      if (online.mode === "host" && degerliToplama(p.kind) && game._alindi) game._alindi.push([kimlik(p), String(online.uid || "")]); // GZD1: mıknatısla alınan değerli de onaylanır (çift ödül olmasın)
      game.pickups.splice(i, 1);
      continue;
    }
    const adim = Math.max(700 * dt, d * Math.min(1, dt * 6));
    p.x += (dx / Math.max(d, 1)) * adim;
    p.y += (dy / Math.max(d, 1)) * adim;
  }
}

function gec1Basla() {
  if (game.gec1) return;
  const now = performance.now();
  const az = typeof aeAzHareket === "function" ? aeAzHareket() : false;
  const P = game.player;
  game.gec1 = {
    aktif: true, asama: "kutlama", mod: az ? "fade" : "iris",
    online: !!online.mode, istemci: online.mode === "client",
    dunya: !!game.dunyaTuru,
    yolculuk: !!(typeof yolculukAcik === "function" && yolculukAcik()),
    bas: now, kutlamaSure: online.mode ? 1600 : 2200,
    n: game.level, para0: game.runPara, elmas0: game.runElmas,
    portalX: Math.min(game.worldW - 60, (P ? P.x : game.worldW / 2) + 140),
    portalY: P ? P.y : game.worldH / 2,
    portalBas: 0, portalAcik: false, otoBas: 0,
    wipeX: P ? P.x : 0, wipeY: P ? P.y : 0,
    wipeBas: 0, kartBas: 0, fisekIdx: 0, sonYazi: 0, baslik: "", tema: "",
  };
  if (P && !P.dead) P.sevincUntil = now + 2200; // mevcut sevinç pozu
  konfetiPatlat();
  gec1BannerYaz(now, true);
  let caldi = false;
  try { if (typeof audio.hikayeSes === "function") caldi = !!audio.hikayeSes("rozet"); } catch (e) { caldi = false; }
  if (!caldi) { try { if (typeof audio.yildiz === "function") audio.yildiz(); else audio.levelUp(); } catch (e) { /* ses yoksa geçiş sürer */ } }
  if (typeof haritaBolumTemiz === "function") haritaBolumTemiz();
}

// Bölüm yüklendi: perde açılır, başlık kartı başlar (nextLevelParcali bitişi ve HB1 bekçisi ortak)
function gec1KartAc(s) {
  s.yukleniyor = false;
  if (game.gec1 !== s || !game.player) return;
  const sn = performance.now();
  s.wipeX = game.player.x; s.wipeY = game.player.y; s.wipeBas = sn; s.kartBas = sn;
  s.n = game.level; s.baslik = t("Bölüm {n}", { n: game.level }); s.tema = getTheme().name;
  s.asama = s.mod === "fade" ? "fadeAc" : "kart";
}

// Tek kişilik akışı ilerletir; çevrimiçi zamanlama (lt + 1,8 sn) eskisi gibi kalır
function gec1Guncelle(dt, now) {
  const s = game.gec1;
  if (!s || !s.aktif) return;
  if (s.asama === "kutlama") {
    if (!s.istemci) gec1Miknatis(dt);
    gec1Fisek(s, now);
    gec1BannerYaz(now);
    if (now - s.bas >= s.kutlamaSure) {
      gec1BannerKapat();
      if (s.dunya) {
        game.gec1 = null;
        if (!s.istemci && typeof turUlkesiBitti === "function") turUlkesiBitti(); // damga + uçak yolu korunur
        return;
      }
      if (s.online) { s.asama = "bekle"; return; }
      if (s.yolculuk) { s.asama = "portal"; s.portalBas = now; s.portalAcik = false; s.otoBas = now + 3000; return; }
      s.asama = s.mod === "fade" ? "fadeKapan" : "kapan";
      s.wipeX = game.player.x; s.wipeY = game.player.y; s.wipeBas = now;
    }
    return;
  }
  if (s.asama === "portal") {
    if (!s.portalAcik && now - s.portalBas > 400) s.portalAcik = true;
    if (game.player && !game.player.dead) {
      const d = Math.hypot(s.portalX - game.player.x, s.portalY - game.player.y);
      if (now >= s.otoBas && d > 6) { // 3 sn içinde girilmezse avcı kendiliğinden yürür (girdi yok sayılır)
        const adim = Math.min(d, 190 * dt), ox = game.player.x, oy = game.player.y; // DNT-C-3: araçtaki oyuncunun adımı araca da aktarılır
        game.player.x += ((s.portalX - game.player.x) / (d || 1)) * adim;
        game.player.y += ((s.portalY - game.player.y) / (d || 1)) * adim;
        if (typeof aracTank !== "undefined" && aracTank && aracTank.icinde) { aracTank.x += game.player.x - ox; aracTank.y += game.player.y - oy; } // DNT-C-3: aracSur oyuncuyu her karede araca geri yazıyordu; araç da portala yürür
        game.player.facing = Math.atan2(s.portalY - game.player.y, s.portalX - game.player.x);
        game.player.aci3d = Math.atan2(s.portalX - game.player.x, s.portalY - game.player.y);
        const kalanD = Math.hypot(s.portalX - game.player.x, s.portalY - game.player.y) || 1; // hareketten sonra: yön aynı
        adimIlerlet(game.player, "walkTimer", ((s.portalX - game.player.x) / kalanD) * adim, ((s.portalY - game.player.y) / kalanD) * adim, dt,
          { kimlik: "ben", charKey: game.player.charKey, costumeIdx: game.player.costumeIdx || 0, gunKey: game.player.gun || "", size: 70 }); // ADM1
      }
      if (s.portalAcik && d < 38) {
        s.girisX = game.player.x; s.girisY = game.player.y; // PRT2: portala girilen nokta
        s.asama = s.mod === "fade" ? "fadeKapan" : "kapan";
        s.wipeX = game.player.x; s.wipeY = game.player.y; s.wipeBas = now;
      }
    }
    if (s.asama === "portal" && now >= s.otoBas + 6000) {
      // HB1: avcı 6 sn içinde portala varamazsa (hayalet olmuş, takılmış) geçiş yine olur; doğum kilidi sürmez
      s.girisX = s.portalX; s.girisY = s.portalY;
      s.asama = s.mod === "fade" ? "fadeKapan" : "kapan";
      s.wipeX = s.portalX; s.wipeY = s.portalY; s.wipeBas = now;
    }
    return;
  }
  if (s.asama === "kapan" || s.asama === "fadeKapan") {
    // PRT2: portala giren avcı bölüm yüklenene dek giriş noktasında kalır (portaldan öbür yana çıkmasın)
    if (s.yolculuk && Number.isFinite(s.girisX) && game.player && game.level === s.n) {
      const P = game.player, dx = s.girisX - P.x, dy = s.girisY - P.y;
      P.x += dx; P.y += dy;
      if (typeof aracTank !== "undefined" && aracTank && aracTank.icinde) { aracTank.x += dx; aracTank.y += dy; } // DNT-C-3 deseni
      if ("vx" in P) P.vx = 0;
      if ("vy" in P) P.vy = 0;
    }
    if (now - s.wipeBas >= 600 && !s.yukleniyor) {
      s.yukleniyor = true;
      s.yukBas = now;
      // perde karanlıkken bölüm ilerler (BAS2: adım adım; kare donuk, perde kapalı kalır)
      nextLevelParcali(() => gec1KartAc(s));
    } else if (s.yukleniyor && !game._yukle && now - (s.yukBas || s.wipeBas) > 4000) {
      // HB1 bekçi: yüklemenin bitiş haberi kaybolduysa (yarıda kesilen ya da yeri başka yüklemeye geçen parçalı yükleme) perde ve
      // doğum kilidi sonsuza dek kalmasın: bölüm ilerlediyse kart açılır, ilerlemediyse yükleme yeniden denenir
      if (game.level !== s.n) gec1KartAc(s); else s.yukleniyor = false;
    }
    return;
  }
  if (s.asama === "bekle") {
    // HB1: çevrimiçi kutlamadan sonra bölüm haberi (kurucuda nextLevel, konukta bölüm durumu) gelmezse kilit 8 sn sonra kalkar
    if (now - s.bas > s.kutlamaSure + 8000) { s.aktif = false; game.gec1 = null; }
    return;
  }
  if (s.asama === "kart" || s.asama === "fadeAc") {
    if (now - s.kartBas >= 1400) { s.aktif = false; game.gec1 = null; } // kart bitince hayalet doğar
  }
  // "bekle": çevrimiçi kendi zamanlamasıyla nextLevel çağırır; kart nextLevel'de kurulur
}

// BAS2: nextLevel eşzamanlı sarmalayıcı; geçiş perdesi kapalıyken nextLevelParcali aynı üreteci adım adım koşturur
function nextLevel() {
  const g = nextLevelAdim();
  while (!g.next().done);
}
function nextLevelParcali(bitti) {
  if (game._yukle) return;
  game._yukle = true; game._yukleOlcum = null;
  parcaliCalistir(nextLevelAdim(), bitti);
}
function* nextLevelAdim() {
  game.level++;
  if (window.HaritaYama) HaritaYama.onden(); // HDZ1
  if (typeof naraBolum === "function") naraBolum(performance.now()); // NARA2
  if (game.player && !game.player.dead) game.player.sevincUntil = performance.now() + 1400; // kısa sevinç pozu
  if (!game.dunyaTuru) pgsBolum(game.level); // Dünya Turu Play Games'e yazılmaz
  game.levelTimer = 0;
  game.ghostsCaught = 0;
  if (typeof aeSeviyeEkle === "function") aeSeviyeEkle(game.player, game.level); // seviye patlaması + "Bölüm n" yazısı
  if (typeof audio.yildiz === "function") audio.yildiz(); else audio.levelUp();
  // Sahneyi yeniden kur
  game.ghosts = [];
  game.projectiles = [];
  game.enemyProjectiles = [];
  game.effects = [];
  if (typeof totemBolumSifirla === "function") totemBolumSifirla(); // DNT-C-7: eski haritanın totemleri yeni bölüme taşınmaz
  // HB1: doğum kapıları bölümün ilk adımında açılır (eskiden yalnız üretecin sonunda): yükleme yarıda kalırsa bölüm "boss yenildi"
  // durumunda kalıp yolculukSpawnGuncelle hiç doğum yapmıyordu. Sayaçlar startGame ile aynı başlar.
  game.bossDefeated = false;
  game.levelTransitioning = false;
  game.bossSpawnTimer = getBossTimerForLevel(game.level);
  game.spawnTimer = 0;
  if (typeof ilkGoruntuBasla === "function") ilkGoruntuBasla(false); // ILK1
  yield;
  yield* buildWallsAdim();
  buildWaters();
  buildHazards();
  yield;
  // Yolculuk haritası: yeni bölüm en soldan başlar (oyuncu önceki bölümün arenasında, kapalı köprülerin ardında kalmasın)
  if (typeof yolculukAcik === "function" && yolculukAcik() && typeof yolculukBaslangic === "function" && game.player) {
    const b = yolculukBaslangic();
    game.player.x = b.x; game.player.y = b.y;
  }
  ensurePlayerSafe();
  kameraAniKonumla();
  if (window.HaritaYama) HaritaYama.bolumKuruldu(); // HDZ1
  yield* hayaletIzgaraHazirlaAdim(); // TAK1: yol ızgarası bölüm yüklenirken dolar (oyun ortasında soğuk BFS olmasın)
  yield* botIzgaraIsitAdim(); // BOT2: bot yol ızgarası da önden dolar
  if (typeof zeminKatmaniKurAdim === "function") yield* zeminKatmaniKurAdim(); else if (typeof zeminKatmaniKur === "function") zeminKatmaniKur();
  yield;
  spawnBot();
  petKur(); // yanına alınan pet (pet.js)
  havaKur(); // yarasalar ve fırtına bulutu (hava.js)
  if (typeof aracKur === "function") aracKur(); // ARC1: bölümde ~%25 tank (arac.js)
  if (online.mode) yenidenDog();
  yield;
  yield* ilkCizimIsitAdim(); // TAK2: yeni bölümün ilk karesi senkron 3D pişirmesin (Dünya Turu'nda bot her ülkede yeni giysi)
  yield* avciTamIsitAdim(); // ONY1: kalan avcı duruşları da yükleme sırasında pişer (oyun ortasında pişirme olmasın)
  bolumBildir();
  // DNG2 (K1): deneme bitti, botsuz 6. bölüme giren oyuncuya bir kez (bölüm bildiriminin ardından; yeni bölümde bir daha tetiklenmez)
  if (game.level === DENGE.botDeneme + 1 && !save.bot1 && !game.dunyaTuru && !online.mode) {
    const lv = game.level;
    setTimeout(() => { if (game.running && game.level === lv && !save.bot1) showToast(t("🤖 Bot burada ayrılıyor. Mağazadan kalıcı alabilirsin.")); }, 2000);
  }
  // Boss bölüm seviyesine göre belli bir süre sonra
  game.bossSpawnTimer = getBossTimerForLevel(game.level);
  game.bossDefeated = false;
  game.levelTransitioning = false;
  game._turGeciste = false;
  game._turSonraki = null;
  // Çevrimiçi: geçiş zamanlaması korunur; bölüm yenilenince başlık kartı görünür (perde yok)
  if (game.gec1 && game.gec1.online) {
    const now = performance.now();
    gec1BannerKapat(); // TTR2: kutlama bitmeden yeni bölüm gelirse "Bölüm N tamam!" kutusu bölüm boyunca kalmasın
    game.gec1.asama = "kart"; game.gec1.wipeBas = now - 600; game.gec1.kartBas = now;
    game.gec1.n = game.level; game.gec1.baslik = t("Bölüm {n}", { n: game.level }); game.gec1.tema = getTheme().name;
  }
  if (typeof hikayeBolumBasladi === "function") hikayeBolumBasladi(); // hikâye: yeni ülkenin hatırası ve sahnesi
}

// Bölüm başı bildirimi: Dünya Turu'nda ülkenin tanıtım satırı ("✈️ 7. İtalya — Kolezyum ve …")
function bolumBildirimi() {
  const u = turUlkesi();
  return u ? ulkeTanitimi(u) : t("📚 Bölüm {n} — {tema}", { n: game.level, tema: getTheme().name });
}

// TTR1: açılışta büyük harita, uçuş ya da hikâye sahnesi ekranı kaplarken tanıtım satırı üstüne binmesin (arkada yarım görünmesin):
// örtü varken gizli bekler, kalkınca sesi tekrarlanmadan gösterilir.
let _bolumBldZaman = 0;
function bolumBildirimiOrtulu() {
  const U = window.UlkeHarita;
  return !!(U && U.perdeAcik && U.perdeAcik()) || !!document.querySelector(".hikaye-perde.active, .tur-perde.active");
}
function bolumBildir() {
  const metin = bolumBildirimi(), duzey = game.level, el = document.getElementById("toast"), bas = performance.now();
  let gizli = false;
  showToast(metin);
  clearInterval(_bolumBldZaman);
  if (!game.dunyaTuru || !el) return;
  const bak = () => {
    const gecen = performance.now() - bas, ayni = el.textContent === metin;
    if (!game.dunyaTuru || game.level !== duzey || gecen > 120000) { clearInterval(_bolumBldZaman); el.classList.remove("ortulu"); return; }
    if (bolumBildirimiOrtulu()) { gizli = true; if (ayni) el.classList.add("ortulu"); return; }
    if (!gizli) { if (gecen > 1800) clearInterval(_bolumBldZaman); return; }
    if (!game.running || (!ayni && el.classList.contains("show"))) return; // araya giren başka bildirim okunup bitsin
    clearInterval(_bolumBldZaman);
    el.classList.remove("ortulu");
    el.textContent = metin;
    el.classList.add("show");
    toastZamani = performance.now();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  };
  _bolumBldZaman = setInterval(bak, 100);
  bak();
}

function ensurePlayerSafe() {
  if (!game.player) return;
  const r = game.player.r;
  const safe = (x, y) => !collidesWalls(x, y, r) && (game.player.waterImmune || !collidesWaters(x, y, r)) && !collidesSpikes(x, y, r) && !collidesLavas(x, y, r);
  if (safe(game.player.x, game.player.y)) return;
  if (typeof yolculukAcik === "function" && yolculukAcik() && typeof yolculukBaslangic === "function") {
    const b = yolculukBaslangic();
    if (safe(b.x, b.y)) { game.player.x = b.x; game.player.y = b.y; return; }
  }
  for (let i = 0; i < 60; i++) {
    const x = 100 + Math.random() * (game.worldW - 200);
    const y = 100 + Math.random() * (game.worldH - 200);
    if (safe(x, y)) { game.player.x = x; game.player.y = y; return; }
  }
  game.player.x = game.worldW / 2;
  game.player.y = game.worldH / 2;
}

function spawnBoss() {
  if (online.mode && window.AgSunucu && AgSunucu.hayaletKipi && AgSunucu.hayaletKipi()) { if (AgSunucu.bossIste) AgSunucu.bossIste(); return; } // SRV15
  let x = game.worldW / 2, y = 200;
  let placed = false;
  if (typeof yolculukAcik === "function" && yolculukAcik() && game._yolculukDuzen) {
    // Yolculuk: boss arenanın sağ tarafında çıkar
    const ar = game._yolculukDuzen.arena;
    x = ar.x1 - (window.UlkeHarita && window.UlkeHarita.acik ? Math.min(220, Math.max(90, ar.x1 - ar.x0 - 470)) : 220); y = yolculukOrtaY(); // ULK1: dar arenada boss girişten uzakta doğar
    ({ x, y } = freeSpot(x, y, 60, (px, py, pr) => collidesWalls(px, py, pr) || collidesWaters(px, py, pr)));
    placed = true;
  }
  for (let attempts = 0; !placed && attempts < 30; attempts++) {
    const tx = 120 + Math.random() * (game.worldW - 240);
    const ty = 120 + Math.random() * (game.worldH - 240);
    if (oyunculardanUzaklik(tx, ty) < 380) continue;
    if (collidesWalls(tx, ty, 60)) continue;
    if (collidesWaters(tx, ty, 60)) continue;
    x = tx; y = ty; placed = true; break;
  }
  if (!placed) ({ x, y } = freeSpot(x, y, 60, (px, py, pr) => collidesWalls(px, py, pr) || collidesWaters(px, py, pr)));
  const insan = 1 + (online.mode === "host" ? Object.values(online.remotePlayers).filter((rp) => rp && !rp.dead).length : 0); // BOS5: çok oyunculuda can artar
  const hp = bossHpHesapla(game.level, insan, !!game.bot);
  const fireRate = Math.max(1500, 2600 - (game.level - 1) * 80) * bossSeyrekKat(game.level); // BSY1
  game.ghosts.push({
    x, y, r: 44,
    speed: Math.min(DENGE.bossHizTavan, (38 + game.level * 5) * HIZ_ORAN),
    hp, maxHp: hp,
    size: 95,
    isBoss: true,
    canShoot: true,
    fireRate,
    nextShot: performance.now() + 2000,
    // İlk büyük hayalet sesi spawn anında, sonra her 3 sn'de bir
    nextSound: performance.now() + 3000,
    // Minion state machine: spawn'dan 1.5 sn sonra ilk parti gelir
    minionState: "waiting",
    minionTimer: 1.5,
    ev: [false, false], kalkan: 0, // BOS5: evre eşikleri (boss-evre.js)
  });
  if (typeof bossSaldiriKur === "function") bossSaldiriKur(game.ghosts[game.ghosts.length - 1]); // BOS2: boss vuruşları (boss-saldiri.js)
  const u = turUlkesi();
  showToast(u ? t("👻 {ad} geldi!", { ad: u.bossAd }) : t("👑 BÖLÜM {n} BOSS!", { n: game.level }));
  audio.bigGhost(x, y, true);
}

function spawnBossMinion(boss) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 70 + Math.random() * 50;
  let x = boss.x + Math.cos(angle) * dist;
  let y = boss.y + Math.sin(angle) * dist;
  x = Math.max(40, Math.min(game.worldW - 40, x));
  y = Math.max(40, Math.min(game.worldH - 40, y));
  // Duvar/su içinde kalmasın
  ({ x, y } = freeSpot(x, y, 18, (px, py, pr) => collidesWalls(px, py, pr) || collidesWaters(px, py, pr)));
  // Y2D: yolculukta erken bölümlerin boss minyonları da yumuşak başlar (eski: 90 + game.level * 5)
  const minyonHiz = (typeof yolculukAcik === "function" && yolculukAcik() && game.level <= 3) ? 55 * HIZ_ORAN : Math.min(DENGE.minyonHizTavan, (90 + game.level * 5) * HIZ_ORAN);
  game.ghosts.push({
    x, y, r: 14,
    speed: minyonHiz,
    hp: 1, maxHp: 1,
    size: 26,
    fromBoss: true,
    nextSound: performance.now() + Math.random() * 5000,
  });
}

// Hayalet oyuncunun dibinde doğmasın (3.15.0, kullanıcı: "hayaletler üzerimize doğuyor, bir anda can gidiyor"):
// doğduğu yer bütün canlı oyunculara (çevrimiçinde kurucu öbürlerini de bilir) en az bu kadar uzak
const HAYALET_DOGUM_UZAKLIK = 320;
function oyunculardanUzaklik(x, y) {
  let m = Infinity;
  if (game.player && !game.player.dead) m = Math.hypot(x - game.player.x, y - game.player.y);
  if (online.mode === "host") {
    for (const rp of Object.values(online.remotePlayers)) {
      if (rp && !rp.dead && Number.isFinite(rp.x) && Number.isFinite(rp.y)) m = Math.min(m, Math.hypot(x - rp.x, y - rp.y));
    }
  }
  return m;
}

function spawnGhost(aralik) {
  // aralik: { x0, x1, bolge } — yolculukta bölgenin x aralığı ve bölge numarası (isteğe bağlı)
  const range = aralik && Number.isFinite(aralik.x0) && Number.isFinite(aralik.x1) ? aralik : null;
  const margin = 60;
  let x = 0, y = 0, enIyi = -1;
  // Yolculukta (KAY1) hayalet, bölgenin hayalet yuvalarından (bölge başına 4) çıkar. Oyunculardan yeterince uzak
  // yuvalardan rastgele biri seçilir, art arda aynı yuva seçilmez (kullanıcı: "hepsi tek yuvadan yığın hâlinde
  // çıkıyor"); uzak yuva yoksa en uzağı. Çıkış noktası yuvanın önünde bir yay üzerinde dağılır (üst üste binmez).
  // Çevrimdışı eski harita ve çevrimiçi oyun değişmez.
  let kaynak = null, kaynakAgiz = null;
  if (range && Number.isFinite(range.bolge) && Array.isArray(game.yuvalar) && game.yuvalar.length && typeof yolculukYuvaAgzi === "function") {
    let enIyiD = -1, enUzak = null;
    const uygun = [];
    for (const yv of game.yuvalar) {
      if (yv.bolge !== range.bolge || yv.ulasilir === false) continue; // ağzı kapalı cepteki yuvadan doğum yok
      const agiz = yolculukYuvaAgzi(yv);
      const d = oyunculardanUzaklik(agiz.x, agiz.y);
      if (d >= HAYALET_DOGUM_UZAKLIK) uygun.push(yv);
      if (d > enIyiD) { enIyiD = d; enUzak = yv; }
    }
    const secilebilir = uygun.length > 1 ? uygun.filter((yv) => yv !== game._sonYuva) : uygun;
    kaynak = secilebilir.length ? secilebilir[Math.floor(Math.random() * secilebilir.length)] : enUzak;
    if (kaynak) {
      game._sonYuva = kaynak;
      const r = kaynak.r || 32, aci = Math.PI / 2 + (Math.random() - 0.5) * 2.2, R = r + 16 + Math.random() * 12;
      kaynakAgiz = freeSpot(kaynak.x + Math.cos(aci) * R, kaynak.y + Math.sin(aci) * R, 24);
    }
  }
  if (kaynak) {
    // FIX1: ağzında hiçbir yöne çıkamayan (duvara sıkışmış) yuvadan doğum yapma.
    let yer = kaynakAgiz;
    if (!hayaletYolAcik(yer.x, yer.y, 24)) {
      const yakin = hayaletYakinYer(yer.x, yer.y, 24);
      if (yakin) yer = yakin;
      else {
        for (const yv of game.yuvalar) {
          if (yv === kaynak || yv.bolge !== range.bolge || yv.ulasilir === false) continue;
          const p = freeSpot(yolculukYuvaAgzi(yv).x, yolculukYuvaAgzi(yv).y, 24);
          if (!hayaletYolAcik(p.x, p.y, 24)) continue;
          kaynak = yv; game._sonYuva = yv;
          yer = hayaletYakinYer(p.x, p.y, 24) || p;
          break;
        }
      }
    }
    if (typeof yuvaCanlilariUrkut === "function") yuvaCanlilariUrkut(kaynak); // YUV1: yuvadan hayalet çıkınca kaçış
    kaynak._dogumAn = performance.now();
    kaynakAgiz = yer;
    x = yer.x; y = yer.y;
  } else {
    // FIX5: boş yere çekme (freeSpot, FIX1) seçilen yeri oyuncuya yaklaştırabilir (ölçüm: 320 → 314 px). Uzak bir yer
    // bulunmuşken çekme sınırın altına düşürdüyse seçim yinelenir (en çok 3 tur; uzak yer hiç yoksa ilk tur kalır).
    for (let tur = 0; tur < 3; tur++) {
      enIyi = -1;
      for (let deneme = 0; deneme < 16; deneme++) {
        let ax, ay;
        if (range) {
          // Bölgenin sol/sağ kenarından doğar
          const kirp = Math.min(80, Math.max(1, (range.x1 - range.x0) * 0.25));
          ax = Math.random() < 0.5 ? range.x0 + Math.random() * kirp : range.x1 - Math.random() * kirp;
          ay = margin + Math.random() * (game.worldH - margin * 2);
        } else {
          // Haritanın kenarlarından rastgele yerler denenir; oyunculara yeterince uzak ilk yer, yoksa en uzağı
          const side = Math.floor(Math.random() * 4);
          if (side === 0) { ax = margin; ay = margin + Math.random() * (game.worldH - margin * 2); }
          else if (side === 1) { ax = game.worldW - margin; ay = margin + Math.random() * (game.worldH - margin * 2); }
          else if (side === 2) { ax = margin + Math.random() * (game.worldW - margin * 2); ay = margin; }
          else { ax = margin + Math.random() * (game.worldW - margin * 2); ay = game.worldH - margin; }
        }
        const d = oyunculardanUzaklik(ax, ay);
        if (d > enIyi) { enIyi = d; x = ax; y = ay; }
        if (d >= HAYALET_DOGUM_UZAKLIK) break;
      }
      // Duvarın içinde doğmasın: en yakın boş noktaya al (yalnız seçilen yer için; her denemede aramak kare hızını düşürür)
      ({ x, y } = freeSpot(x, y, 24));
      // FIX1: doğduğu noktadan hiçbir yöne çıkamıyorsa çevresinde (30-90 px) açık bir yer ara.
      if (!hayaletYolAcik(x, y, 24)) {
        const p = hayaletYakinYer(x, y, 24);
        if (p) { x = p.x; y = p.y; }
      }
      if (enIyi < HAYALET_DOGUM_UZAKLIK || oyunculardanUzaklik(x, y) >= HAYALET_DOGUM_UZAKLIK) break;
    }
  }

  const tier = 1 + Math.floor(game.level / 3);
  // Y2D: yolculukta erken bölümler daha yumuşak başlar, 5. bölümde bugünkü hıza ulaşır.
  // eski: const speed = 50 + game.level * 6 + Math.random() * 20;
  let hizTaban = Math.min(DENGE.hayaletHizTavan, (50 + game.level * 6) * HIZ_ORAN); // DNG2: L ≥ 14'te sabit
  if (typeof yolculukAcik === "function" && yolculukAcik()) {
    const erken = { 1: 32, 2: 30, 3: 26, 4: 44 }[game.level];
    if (erken) hizTaban = erken * HIZ_ORAN;
  }
  const speed = hizTaban + Math.random() * 20 * HIZ_ORAN;
  const hp = tier;
  const bolge = range && Number.isFinite(range.bolge) ? range.bolge : null;
  const Z = YOLCULUK_AYAR && YOLCULUK_AYAR.zorluk;
  // Bölüm 5+: %18 ihtimalle ateş edebilen yavaş hayalet; yolculukta bölgeyle oran artar
  let atesSans = (game.level >= 5 ? 0.18 : (!bolge && game.level >= DENGE.atis.esik.parabol ? DENGE.atis.erkenAtici : 0)) + (bolge && Z ? Z.ates(bolge) : 0); // ATS1: L3-4'te az atıcı
  // Y2D: yolculukta 1-2. bölümlerde ateş eden hayalet yok (bölge çarpanı sonraki bölgelerde devreye girer)
  if (bolge && game.level <= 2) atesSans = 0;
  const isShooter = Math.random() < atesSans;
  const ghost = {
    x, y, r: SBT.hayaletYaricap,
    speed: isShooter ? speed * 0.7 : speed,
    hp: isShooter ? Math.max(2, tier) : hp,
    maxHp: isShooter ? Math.max(2, tier) : hp,
    size: 40, // ZIR1: boy kademeyle büyümez; dayanıklılık zırh emareleriyle (gorsel.js zirhKademesi) anlatılır
  };
  if (bolge && Z) {
    ghost.hp += Z.can(bolge);
    ghost.maxHp = ghost.hp;
    ghost.speed *= Z.hiz(bolge);
    ghost.bolge = bolge;
  }
  if (isShooter) {
    ghost.isShooter = true;
    ghost.canShoot = true;
    ghost.fireRate = 2400;
    ghost.nextShot = performance.now() + 1500 + Math.random() * 1500;
  }
  // Y2D: yuvasından yeni çıkan hayalet ilk 1,5 sn yarı hızda (yalnız yolculuk)
  if (bolge) ghost._yumusakBas = 1.5;
  // İlk ses 0-5 sn arası rastgele zamanda, sonra her 10 sn'de bir
  ghost.nextSound = performance.now() + Math.random() * 5000;
  // Yuvalar: 0.6 sn belirme (vurulamaz, hasar veremez), birkaç toz/sis parçacığı
  if (kaynak) {
    ghost.cikis = 0.6;
    if (Array.isArray(game.particles)) {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2, s = 18 + Math.random() * 26;
        game.particles.push({ x: kaynakAgiz.x, y: kaynakAgiz.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 18, life: 0.6, color: "#cbd5e1" });
      }
    }
  }
  game.ghosts.push(ghost);
}

// BEC1: büyük hayalet (boss) hasar alırken ara sıra küçük para patlaması düşer. Tohumsuz ve deterministik: boss canının
// her %20'sinde bir (en çok 4 kez, boss başına) iki para; yer açısı sıraya bağlı (Math.random yok). Yalnız var olan para
// türü; ödül ortak yerdedir, yakındaki herkes alır (çevrimiçinde pikap kurucunun durumuyla herkese gider, toplayan kendine sayar).
// Can geri gelirse yeniden sayılmaz (sayaç yalnız düşüşü toplar); ölümdeki asıl ödül ayrıca durur.
const BOSS_VURUS = { oran: 0.2, tavan: 4, adet: 2 };
function bossVurusOdulu() {
  for (const g of game.ghosts) {
    if (!g.isBoss || !(g.maxHp > 0)) continue;
    if (typeof g._vurusHp !== "number") { g._vurusHp = g.hp; g._vurusBirikim = 0; g._vurusSayi = 0; }
    if (g.hp < g._vurusHp) g._vurusBirikim += g._vurusHp - g.hp;
    g._vurusHp = g.hp;
    if (g.hp <= 0) continue; // ölüm ödülü killGhost'ta
    const esik = g.maxHp * BOSS_VURUS.oran;
    while (g._vurusBirikim >= esik && g._vurusSayi < BOSS_VURUS.tavan) {
      g._vurusBirikim -= esik;
      const n = g._vurusSayi++;
      for (let k = 0; k < BOSS_VURUS.adet; k++) {
        const a = (n * 2 + k) * 2.399963 + 0.5; // altın açı: her damlama farklı yönde
        const r = (g.r || 44) + 26 + k * 14;
        game.pickups.push({ x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r, kind: "para", value: 3 + (game.level || 1) });
      }
      showFloat("💰", g.x, g.y - (g.r || 44) - 10);
    }
  }
}

// BAL2: patlamayla ölen hayalet ölüm efektinden önce merkezden dışa fırlar (dönerek, yerden sekerek, duvara girmeden), sonra ölüm pop'u oynar.
// Yön: kurucuda/tek kişilikte hayaletItmeUygula'nın yazdığı g._savurA; istemcide anim-ek.js'in son patlama kaydı (yeni ağ alanı yok).
// true: fırlama başlatıldı (pop ve parçacıklar fırlama bitince, iz nesnesinin son konumunda). Az harekette fırlama yok, hemen pop.
function olumFirlat(iz, g) {
  let a = g._savurA, tur = g._savurTur || "bomba";
  if (a === undefined && online.mode === "client" && typeof aePatlamaYonu === "function") { const y = aePatlamaYonu(g.x, g.y); if (y) { a = y.aci; tur = y.tur; } }
  if (a === undefined || iz.savrul) return false;
  const cs = Math.cos(a), k = tur === "balon" ? 1.3 : 1;
  iz.vx = cs * 460 * k; iz.vy = Math.sin(a) * 460 * k; // BOM1: ~160 px uçar (balonda ~210)
  iz.don = 0; iz.donHiz = (cs >= 0 ? 1 : -1) * (tur === "balon" ? 16 : 12); iz.savrul = true;
  if (!(typeof aeAzHareket === "function" && aeAzHareket())) { iz.fir = FIRLAMA_SN; iz.firT = 0; iz.zip = 0; }
  return true;
}

function killGhost(g, idx) {
  if (typeof idx === "number" && idx < 0) return; // DNT-C-1: dizide olmayan (zaten silinmiş) hayalet; splice(-1) sondaki ilgisiz hayaleti silip ödülü ikinci kez veriyordu
  if (g.sunucu && !g._sunucuOldu) return; // SRV8: sunucunun hayaleti ancak sunucunun ölüm olayıyla ölür (yerel hasar AgSunucu.oyunKare'de vuruş olarak gider)
  // Solan iz: ölen hayaletin silüeti 1 sn boyunca yavaş kaybolur (kasırgada ölen dönerek savrulur)
  const iz = {
    type: "ghostFade",
    x: g.x, y: g.y,
    size: g.size,
    hp: 0,
    maxHp: g.maxHp,
    isBoss: !!g.isBoss,
    zirh: typeof zirhKademesi === "function" ? zirhKademesi(g) : 0, // ZIR1
    life: 1, maxLife: 1,
  };
  kasirgaSavur(iz, g);
  if (!iz.savrul) olumFirlat(iz, g); // PTL2/BAL2: patlamayla ölen hayaletin izi merkezden dışa fırlar
  if (typeof olumIziHazirla === "function") olumIziHazirla(iz, g); // KAR1: ölüm tonunun girdisi
  if (typeof camOlum === "function") camOlum(iz, g, performance.now(), g.sunucu ? 250 : 0); // CAM1
  game.effects.push(iz);
  if (typeof zirhOlum === "function") zirhOlum(g, iz); // ZIR2: kalan zırh parçaları dağılır
  game.ghosts.splice(idx, 1);
  if (g.isBoss && typeof bossSaldiriBitir === "function") bossSaldiriBitir(g); // BOS2: boss ölünce vuruşları söner
  if (g.elit && typeof elitOlum === "function") elitOlum(g); // BEC1: bölünme, totem temizliği, elit ödülü
  if (!iz.fir && !iz.cam) spawnDeathParticles(g.x, g.y, g); // CAM1
  // AKI1: ölüm popu + altın hasar sayısı + vuruş donması (tek kişilik)
  if (!iz.fir && !iz.cam && typeof aeOlumPopEkle === "function") aeOlumPopEkle(g); // CAM1
  if (!g.uzakVurdu) hasarPuani(g, game.player ? game.player.damage : 1, true);
  if (!online.mode && !(typeof aeAzHareket === "function" && aeAzHareket())) {
    if (g.isBoss) hitStopBaslat();
    else {
      const sn = performance.now();
      game._olumler = game._olumler || [];
      game._olumler.push(sn);
      while (game._olumler.length && sn - game._olumler[0] > 200) game._olumler.shift();
      if (game._olumler.length >= 3) { game._olumler.length = 0; hitStopBaslat(); }
    }
  }
  const bana = !g.uzakVurdu; // son vuruş başka oyuncudansa o kendine sayar (hayaletGitti)
  if (typeof kolOlum === "function") kolOlum(g, bana); // KOL1: toplanabilir kart (yerel albüm)
  if (typeof gorevOlum === "function") gorevOlum(g, bana); // GOR1: görev ilerlemesi (boss, elit)
  if (bana && typeof naraOlum === "function") naraOlum(g, performance.now()); // NARA2

  if (g.isBoss) {
    if (bana) { game.totalCaught++; pgsHayalet(game.totalCaught); }
    game.bossDefeated = true;
    if (typeof haritaBossYenildi === "function") haritaBossYenildi(g.x, g.y);
    showToast(t("👑 BOSS YENİLDİ! Kalan hayaletleri temizle!"));
    audio.bossDie();
    if (iz.cam && iz.camSes && typeof audio.camKir === "function") audio.camKir(0.8); // CAM1: boss buz gibi kırılır
    navigator.vibrate?.([100, 50, 100, 50, 200]);

    // Çoklu para patlaması
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 30 + Math.random() * 50;
      game.pickups.push({
        x: g.x + Math.cos(a) * r,
        y: g.y + Math.sin(a) * r,
        kind: "para",
        value: 12 + game.level * 3,
      });
    }
    // Garantili elmaslar
    game.pickups.push({ x: g.x - 20, y: g.y - 30, kind: "elmas", value: 1 });
    game.pickups.push({ x: g.x + 20, y: g.y - 30, kind: "elmas", value: 1 });
    // Garantili zümrüt
    game.pickups.push({ x: g.x, y: g.y - 40, kind: "zumrut", value: 1 });
    // Boss her zaman güç yıldızı düşürür
    game.pickups.push({ x: g.x, y: g.y, kind: "guc" });
    // Her 5 bölümde bir KALP düşer (4 sn'lik kısa ömür)
    if (game.level % 5 === 0) {
      game.pickups.push({ x: g.x, y: g.y - 60, kind: "kalp", life: 4 });
      showToast(t("💖 KALP! 4 saniyede topla!"));
    }

    // SND3: arenaya 3 sandık düşer, kendiliğinden açılır (tek kişilik ve kurucu; istemci sd bitleriyle görür)
    if (typeof bossSandiklariKur === "function" && online.mode !== "client") bossSandiklariKur(g.x, g.y);

    if (!iz.cam) { spawnDeathParticles(g.x + 30, g.y); spawnDeathParticles(g.x - 30, g.y); } // CAM1
    return;
  }

  game.ghostsCaught++;
  if (bana) { game.totalCaught++; pgsHayalet(game.totalCaught); if (typeof bulmacaAvSans === "function") bulmacaAvSans(g); } // BUL1: ara sıra bulmaca düşer
  if (iz.cam && iz.camSes && typeof audio.camKir === "function") audio.camKir(); else if (g.fromBoss && typeof audio.minyonOl === "function") audio.minyonOl(); else audio.kill(); // CAM1; BTS1: minyon

  // Patlama gücü: çevreye AOE hasar (yalnız öldüren yerel oyuncunun Güllü gücü varsa)
  const patlasin = !g._explodedFrom;
  delete g._explodedFrom; // işaret yalnız aynı patlamada zinciri engeller, kalıcı değil
  const power = getActivePower();
  if (bana && power && power.type === "gul" && patlasin) {
    for (const other of game.ghosts) {
      if (other === g) continue;
      if (Math.hypot(other.x - g.x, other.y - g.y) < 90) {
        other.hp -= bossHasarSinirla(other, Math.max(1, game.player.damage));
        if (other.hp <= 0) other._explodedFrom = true; // yalnız bu patlamada ölen zincirlemesin
      }
    }
    // Patlama görseli
    for (let p = 0; p < 14; p++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 100 + Math.random() * 120;
      game.particles.push({ x: g.x, y: g.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5, color: "#fde047" });
    }
    audio.bossDie();
  }

  // Para düşür
  game.pickups.push({ x: g.x, y: g.y, kind: "para", value: 5 + g.maxHp * 2 });
  // Bazen elmas
  if (Math.random() < 0.12) {
    game.pickups.push({ x: g.x + 10, y: g.y, kind: "elmas", value: 1 });
  }
  // Nadiren zümrüt
  if (Math.random() < 0.04 + game.level * 0.005) {
    game.pickups.push({ x: g.x - 10, y: g.y, kind: "zumrut", value: 1 });
  }
  // Bazen güç yıldızı (%2,5). Çevrimiçinde kurucunun kendi gücüne değil, yalnız şansa ve haritada başka
  // güç yıldızı olmamasına bakılır (tek kişilik oyunda eski kural korunur). DNG2: tek kişilikte güç bittikten
  // sonra DENGE.gucBekleme ms normal hayaletten yıldız düşmez (boss yıldızı her zaman düşer).
  const gucYerde = game.pickups.some((p) => p.kind === "guc");
  const gucAcik = online.mode ? false : !!getActivePower(); // önce çağrılır: süresi dolmuşsa gucBitis yazılsın
  const gucBeklemede = performance.now() - (game.gucBitis || -Infinity) < DENGE.gucBekleme;
  const gucDuser = online.mode ? (!gucYerde && Math.random() < DENGE.gucDusme) : (!gucAcik && !gucBeklemede && Math.random() < DENGE.gucDusme);
  if (gucDuser) {
    game.pickups.push({ x: g.x, y: g.y - 10, kind: "guc" });
  }
}

// TTR1: suyun, dağın ya da kapalı bir cebin içinde yenilen hayaletin ganimeti ulaşılmaz yerde kalmasın: düştüğünde bir kez,
// en yakın yürünebilir ve cep olmayan yere alınır. Mıknatısla (80 px) alınabilecek kadar yakın olana dokunulmaz.
const PIKAP_YER = { para: 1, elmas: 1, zumrut: 1, guc: 1, kalp: 1 };
function pikapAcikMi(x, y, avcisiz) { // yürünebilir ve en az 60 hücrelik (40 px) alana ya da avcının yanına bağlı
  if (!yolculukYuruyebilir(x, y, 22)) return false;
  const P = avcisiz ? null : game.player, gor = new Set(["0,0"]), kuy = [[0, 0]];
  for (let q = 0; q < kuy.length; q++) {
    const [i, j] = kuy[q];
    if (kuy.length >= 60 || (P && Math.hypot(P.x - x - i * 40, P.y - y - j * 40) < 60)) return true;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (i + a) + "," + (j + b);
      if (gor.has(k)) continue;
      gor.add(k);
      const nx = x + (i + a) * 40, ny = y + (j + b) * 40;
      if (nx > 20 && ny > 20 && nx < game.worldW - 20 && ny < game.worldH - 20 && yolculukYuruyebilir(nx, ny, 22)) kuy.push([i + a, j + b]);
    }
  }
  return false;
}
function pikapYereAl(p) {
  if (!PIKAP_YER[p.kind] || typeof yolculukYuruyebilir !== "function" || typeof yolculukAcik !== "function" || !yolculukAcik()) return false;
  if (typeof magaraIcinde === "function" && magaraIcinde()) return false;
  if (pikapAcikMi(p.x, p.y)) return false;
  for (let i = 0; i < 8; i++) if (pikapAcikMi(p.x + Math.cos(i * Math.PI / 4) * 50, p.y + Math.sin(i * Math.PI / 4) * 50)) return false;
  const P = game.player;
  for (let r = 90; r <= 650; r += 40) { // halka halka uzaklaş; her halkada avcıya en yakın iki yer denenir (biri aynı cepte kalabilir)
    const aday = [];
    for (let i = 0; i < 16; i++) {
      const x = p.x + Math.cos(i * Math.PI / 8) * r, y = p.y + Math.sin(i * Math.PI / 8) * r;
      if (x < 40 || y < 40 || x > game.worldW - 40 || y > game.worldH - 40 || !yolculukYuruyebilir(x, y, 22)) continue;
      aday.push({ x, y, s: P ? Math.hypot(P.x - x, P.y - y) : 0 });
    }
    aday.sort((a, b) => a.s - b.s);
    for (const a of aday.slice(0, 2)) if (pikapAcikMi(a.x, a.y)) { p.x = a.x; p.y = a.y; return true; }
  }
  return false;
}

function degerliToplama(kind) {
  return kind === "elmas" || kind === "zumrut" || kind === "guc" || kind === "kalp" || kind === "esya" || kind === "silah" || kind === "kostum" || kind === "tava" || kind === "azirh" || kind === "nsilah" || kind === "taki"; // TAV1; AZR1c; AZR4
}
// İstemci: host onayı gelmeyen değerli toplamalar 1,5 sn sonra eski davranışla yerel verilir
function aldBekleyenleriGuncelle(simdi) {
  if (!online._aldBekleyen || !online._aldBekleyen.size) return;
  for (const [id, b] of online._aldBekleyen) {
    if (simdi - b.t >= 1500) {
      online._aldBekleyen.delete(id);
      collectPickup(b);
    }
  }
}

function collectPickup(p) {
  if (typeof toplamaEfekti === "function") toplamaEfekti(p);
  if (p.kind === "para") {
    const pv = typeof avciTakiAltin === "function" ? avciTakiAltin(p.value) : p.value; // AZR4: Şans Yoncası takısı
    game.runPara += pv;
    showFloat(`+${pv} 💰`, p.x, p.y, "#fbbf24");
    if (typeof aeUcusEkle === "function") aeUcusEkle(p.x, p.y, "para"); // HUD sayacına uçuş (AKI1)
    audio.pickup();
  } else if (p.kind === "elmas") {
    game.runElmas += p.value;
    showFloat(`+${p.value} 💎`, p.x, p.y, "#93c5fd");
    if (typeof aeUcusEkle === "function") aeUcusEkle(p.x, p.y, "elmas");
    audio.gem();
    if (typeof sandikKeseBildir === "function" && typeof SANDIK === "object" && p.value >= SANDIK.keseDeger) sandikKeseBildir(p); // SND3: Mücevher Kesesi
  } else if (p.kind === "zumrut") {
    game.runZumrut += p.value;
    showFloat(`+${p.value} 💚`, p.x, p.y, "#34d399");
    if (typeof aeUcusEkle === "function") aeUcusEkle(p.x, p.y, "para");
    audio.emerald();
  } else if (p.kind === "guc") {
    activatePower(game.player.charKey);
  } else if (p.kind === "kalp") {
    // Sadece eksik canı doldur; max can sayısını artırma
    if (game.player.hp < game.player.maxHp) {
      game.player.hp += 1;
      showFloat("+1 ❤️", p.x, p.y);
      showToast(t("💖 Can yenilendi!"));
      audio.heart();
    } else {
      showFloat(t("Can dolu"), p.x, p.y);
      audio.pickup();
    }
  } else if ((p.kind === "esya" || p.kind === "silah" || p.kind === "kostum" || p.kind === "tava" || p.kind === "azirh" || p.kind === "nsilah" || p.kind === "taki") && typeof sandikPikapTopla === "function") { // TAV1; AZR1c: avcı zırhı; AZR4: nadir silah, takı
    sandikPikapTopla(p); // SND2: stok/çanta dönüşümleri toplayanın cihazında (sandik.js); SND3: kalıcı ✨ kostüm
  }
}

function showFloat(text, x, y, renk) {
  // Yalnız "+N" ödül sayıları kısa uçan sayı havuzuna (AKI1); uyarı yazıları ("🌿 Saklandın!" gibi) okunur kalsın diye eski yolda
  if (typeof aePuanEkle === "function" && /^[+-]?\d/.test(String(text))) { aePuanEkle(x, y, text, renk || "#ffd166"); return; }
  game.particles.push({ x, y, vx: 0, vy: -40, life: 0.8, text, color: renk || "#ffd166" });
}

// AKI1: vuruş donması — yalnız tek kişilik oyunda ve hareket azaltma kapalıyken 45 ms simülasyon durur.
function hitStopBaslat() {
  if (online.mode) return;
  if (typeof aeAzHareket === "function" && aeAzHareket()) return;
  game._hitStopUntil = performance.now() + 45;
}
// AKI1: mermi yönünde 6 px geri itme; hayaleti duvarın içine sokmaz.
function vurusGeriIt(g, dx, dy) {
  if (!g) return;
  const d = Math.hypot(dx, dy) || 1;
  const nx = g.x + (dx / d) * 6, ny = g.y + (dy / d) * 6;
  if (!collidesWalls(nx, g.y, g.r)) g.x = nx;
  if (!collidesWalls(g.x, ny, g.r)) g.y = ny;
}
// AKI1: uçan hasar sayısı (öldürmede altın).
function hasarPuani(g, dmg, oldu) {
  if (typeof aePuanEkle !== "function" || !g) return;
  aePuanEkle(g.x, g.y - (g.r || 20), String(Math.max(1, Math.round(dmg || 1))), oldu ? "#fde047" : "#ffffff");
}

function spawnHitParticles(x, y) {
  if (typeof animEfektEkle === "function") animEfektEkle("kare", x, y, { ad: "vurus", sure: 0.22, boyut: 26 }); // N08
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 50 + Math.random() * 80;
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3, color: "#ffd166" });
  }
}

function spawnDeathParticles(x, y, g) {
  // KAR1: hayalet verildiyse parçacıklar onun ölüm tonunda (üç parçadan biri açık ton, biri ton, biri beyaz); boss beyaz kalır
  const ton = g && !g.isBoss && typeof olumTonu === "function" ? olumTonu(g) : null;
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 80 + Math.random() * 100;
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6, color: ton ? (i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? ton.hex : ton.acik) : "#ffffff" });
  }
}

// Efsane alım kutlaması: kısa altın-mor pırıltı patlaması (resim varsa resim, yoksa kod parçacıkları)
function efsaneKutlama() {
  const x = game.player ? game.player.x : game.camera.x + game.W / 2;
  const y = game.player ? game.player.y : game.camera.y + game.H / 2;
  const renkler = ["#fde047", "#fbbf24", "#a855f7", "#e9d5ff"];
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 60 + Math.random() * 180;
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.8, color: renkler[i % renkler.length] });
  }
  if (typeof gorsel === "function" && gorsel("efsane-parilti")) {
    game.effects.push({ type: "efsane", x, y, life: 0.9, maxLife: 0.9 });
  }
  if (typeof animEfektEkle === "function") animEfektEkle("kare", x, y, { ad: "efsane-parilti", sure: 0.6, boyut: 90 });
  // FSK1: efsane kutlamasında daha bol ve büyük fişek dizisi (altın-mor)
  if (typeof fsKutlamaAt === "function") for (let i = 0; i < 3; i++) fsKutlamaAt(i, x, y, true, i * 0.45);
}

// ===== NML1: mermi doğum noktası = görünen namlu ucu =====
// 3D avcı çiziliyorsa pişmiş atış duruşunun namlu ucu (UcAvci.namluAtis: önbellekten okunur, atışta hesap yok). Namlu alevi aynı noktada çizilir.
// Atış anında namlu ucunun dünya noktası. o: { kimlik, charKey, costumeIdx, gunKey, size, x, y, aci3d (hedefe bakış, atan2(dx, dy)),
// bakisSol, walk }. Atıştan sonraki karede çizilecek duruş: nişan 1, geri tepme ~1.
// MSH5: avcı yalnız Meshy'dir. 3D çiziliyorsa pişmiş atış duruşunun namlu ucu; durağan Meshy karesi çiziliyorsa (model yükleniyor,
// 3D kapalı) bakış yönünde yaklaşık nokta (kodla silah çizimi yok).
function atisNoktasi(o) {
  const uc = typeof window !== "undefined" ? window.UcAvci : null;
  const uc3d = !!(uc && uc.hazir && typeof uc.destek === "function" && uc.destek());
  if (uc3d) {
    const n = uc.namluAtis ? uc.namluAtis(o.kimlik, o.aci3d, 1 - (game._sonDt || 0.016) * 6) : null; // atıştan sonra çizilecek geri tepme
    if (n) return { x: o.x + n.x, y: o.y + n.y - (o.walk > 0 ? admZipla(o.kimlik, o.walk, o.size) : 0) }; // YUR1
  }
  // MSH5: 3D çizilmiyorsa avcı durağan Meshy karesidir: mermi karedeki imza silahın görünen namlu ucundan çıkar
  const n = typeof meshyKareNamlu === "function" ? meshyKareNamlu(o.charKey, o.costumeIdx || 0, (o.size || 70) / 100, !!o.bakisSol) : null;
  if (n) return { x: o.x + n.x, y: o.y + n.y };
  const a = Number.isFinite(o.aci3d) ? o.aci3d : 0.5;
  return { x: o.x + Math.sin(a) * 22, y: o.y + Math.cos(a) * 12 - 8 };
}
// Namlu ucu duvarın içine düşerse (oyuncu duvara yaslanmışken) mermi, oyuncu ile namlu ucu arasındaki en uzak boş noktadan çıkar
function namluDuvarKontrol(px, py, m) {
  if (!collidesWalls(m.x, m.y, 4)) return m;
  for (const t of [0.75, 0.5, 0.25]) {
    const x = px + (m.x - px) * t, y = py + (m.y - py) * t;
    if (!collidesWalls(x, y, 4)) return { x, y };
  }
  return { x: px, y: py };
}
// 3D avcıda namlu alevi (vurus kareleri) görünen namlu ucunda
function ucNamluAlevi(ctx, kimlik, s, shootRecoil) {
  if (!(shootRecoil > 0.6) || typeof namluAlevi !== "function" || !window.UcAvci || !window.UcAvci.namluYerel) return;
  const n = window.UcAvci.namluYerel(kimlik);
  if (!n) return;
  ctx.save();
  ctx.translate(n.x, n.y);
  namluAlevi(ctx, s, shootRecoil, 0);
  ctx.restore();
}

// DLN1 (4 Aralık 2026; telefondaki derin sınama: "mark/gul/sercin → delen: ikinci hedef hasar almadı"): mermi namludan hedefe gider (NML2);
// namlu gövdenin yanında/üstünde olduğundan bu çizgi hedeften sonra avcı→hedef doğrusundan ayrılır. Oyuncunun gözünde "arkadaki" hayalet
// o doğrudadır: delip geçen mermi (delen süper ok, lazer, gökkuşağı) ilk vuruşta avcı→hedef doğrultusuna döner. Güdümlü mermi kendi yolunda kalır.
function delenYonu(p) {
  if (p.mAci === undefined || p.homing) return;
  const sp = Math.hypot(p.vx, p.vy) || 0;
  p.vx = Math.cos(p.mAci) * sp; p.vy = Math.sin(p.mAci) * sp;
  p.mAci = undefined; // bir kez
}

// ===== ATS2: karakterin normal atışı (imza silah) =====
// Her karakterin atışı kendine özel görünür (mermi resmi + atış izi: anim-ek.js atisIziStil) ve hafif oynanış farkı taşır. DENGE: atış başına
// toplam hasar (Σ pay = 1), atış aralığı (baseFireDelay) ve menzil (baseRange) değişmez; çok mermili atışta hasar bölünür. Görünüm yalnız
// karakter anahtarından türer (ağa yeni alan girmez). Envanter silahı takılıysa ya da güç deseni (üçlü, beşli, çiçek) açıksa profil uygulanmaz.
const ATIS_PROFIL = { // ad: Türkçe anahtar; ekrana t() ile basılır (dil sonradan değişse de doğru dil)
  kinkin: { desen: "tek", ad: "Enerji Tabancası" },
  veryi: { desen: "tek", ad: "Dev Savaş Çekici", olcek: 1.25 },
  kornet: { desen: "dalga", ad: "Kristal Asa", genlik: 5, hiz: 11 },
  mark: { desen: "tek", ad: "Kompakt Arbalet", olcek: 0.95 },
  kent: { desen: "yelpaze", ad: "Gölge Hançeri", n: 3, aci: 0.12 },
  ponko: { desen: "tek", ad: "Kovboy Tabancası" },
  gul: { desen: "cift", ad: "Kraliyet Yayı", yan: 4 },
  rani: { desen: "tek", ad: "Taş Sapan", olcek: 1.05 },
  beti: { desen: "yelpaze", ad: "Lolipop Asası", n: 3, aci: 0.08 },
  fanatik: { desen: "cift", ad: "Nunçaku", yan: 5 },
  silsen: { desen: "tek", ad: "Çiçekli Bayrak Asa", olcek: 1.1 },
  sercin: { desen: "dalga", ad: "Kanat Tüyleri", genlik: 3.5, hiz: 9 },
};
const ATIS_TEK = [{ aci: 0, yan: 0, pay: 1, olcek: 1 }];
const ATIS_IKIZ = [-3.5, 3.5].map((y) => ({ aci: 0, yan: y, pay: 1, olcek: 1 }));
const _atisDesenOnbellek = {};
// Karakterin atış deseni: [{ aci (rad), yan (px, namlu eksenine dik), pay (hasar payı; Σ = 1), olcek (görünüm) }]
function atisDeseni(charKey) {
  const pr = ATIS_PROFIL[charKey];
  if (!pr) return ATIS_TEK;
  if (_atisDesenOnbellek[charKey]) return _atisDesenOnbellek[charKey];
  let l;
  if (pr.desen === "cift") l = [-1, 1].map((y) => ({ aci: 0, yan: y * pr.yan / 2, pay: 0.5, olcek: 0.8 }));
  else if (pr.desen === "yelpaze") l = Array.from({ length: pr.n }, (_, i) => ({ aci: (i - (pr.n - 1) / 2) * pr.aci, yan: 0, pay: 1 / pr.n, olcek: 0.75 }));
  else l = [{ aci: 0, yan: 0, pay: 1, olcek: pr.olcek || 1 }];
  return (_atisDesenOnbellek[charKey] = l);
}
// Hafif dalgalı yol (kornet, güllü, serçin): yan kayma sinüstür, hız ve menzil aynı kalır; mermi o yolda vurur.
function atisDalga(charKey, tohum) {
  const pr = ATIS_PROFIL[charKey];
  if (!pr || pr.desen !== "dalga") return undefined;
  return { g: pr.genlik * (tohum % 2 ? 1 : -1), h: pr.hiz, t: 0, o: 0 };
}
function atisDalgaIlerle(p, dt) {
  const d = p.dalga;
  d.t += dt;
  const o = d.g * Math.sin(d.h * d.t) * Math.min(1, d.t * 6);
  const sp = Math.hypot(p.vx, p.vy) || 1, k = (o - d.o) / sp;
  p.x += -p.vy * k; p.y += p.vx * k;
  d.o = o;
}

// TPM1 (4 Aralık 2026, kullanıcı: "silahlara gücüne göre tepme ekleyelim"); TPM2 (5 Aralık): itme kaldırıldı, aşağıdaki itme notu
// tarihçedir, tepme artık yalnız gövde yatması + sarsıntı. Eski not: her atış avcıyı nişanın tersine iter. Güç, atışın
// bir defada verdiği hasarla orantılı (bazuka 3× tek mermi en güçlü, saçmalı top 3 saçma; baloncuk hızlı ama hafif).
// Toplam itme ≈ TEPME_HIZ · itme / TEPME_SONUM piksel (bazuka ≈ 14 px, saçmalı ≈ 10 px; hafif silah itmez); duvar ve su engeli kayarakYuru ile
// gözetilir, ayak adımı sayılmaz. Güçlü atışta (≥ 0,6) ekran da kısa sarsılır; görsel tepme (shootRecoil) güçle büyür.
const TEPME = { "": 0.25, baloncuk: 0.15, lazer: 0.2, yesil: 0.3, pompali: 0.8, bazuka: 1, yildiz: 0.4, ejder: 0.5, gokkusagi: 0.45, bumerang: 0.25, pervane: 0.2, testere: 0.35 };
const TEPME_HIZ = 200, TEPME_SONUM = 14;
function tepmeGucu(gun, sup, buyukYildiz) {
  let g = TEPME[gun || ""] !== undefined ? TEPME[gun || ""]
    : (gun && typeof silahTaban === "function" && TEPME[silahTaban(gun)] !== undefined ? TEPME[silahTaban(gun)] : TEPME[""]); // AZR4: nadir silah taban tepmesi
  if (buyukYildiz) g = Math.max(g, 0.8);
  if (sup && sup.kademe) g = Math.min(1.4, g + 0.25 * sup.kademe);
  return g;
}
// TPM3 (5 Aralık 2026, kullanıcı: "tepme ile atış hızı arasında bir tezatlık olursa atış hızını azaltıp vuruş gücünü ve etki alanını
// genişlet"): bir tepme döngüsü (ani geri yatma + yavaş toparlanma) silahın gücüyle uzar: baloncuk ~200 ms, karakter silahı 225 ms,
// saçmalı ~370 ms, bazuka 420 ms. Atış aralığı bu döngüden kısa olursa (atış hızı yükseltmesi, Ponko gücü, hızlı silah birlikte) avcı
// toparlanamadan yeniden yatar. Böyle bir çelişkide aralık döngüye çekilir; kaybolan atışlar hasara (çarpan = döngü / aralık, saniyelik
// hasar aynı kalır) ve vuruş alanına çevrilir (çarpan ≥ 1,2 iken çarpılan noktada alan hasarı; delen silahlar zaten çok hedef vurduğu için
// alan almaz). Görsel döngü uc-avci.js ciz()'de aynı süreden okunur (tepmeDonguMs).
const TEPME_DONGU_TABAN = 160, TEPME_DONGU_EK = 260;
function tepmeDonguMs(gun) { return TEPME_DONGU_TABAN + TEPME_DONGU_EK * Math.min(1, tepmeGucu(gun)); }
function tepmeAtisAyari(gun, aralik) {
  const D = tepmeDonguMs(gun);
  if (!(aralik < D)) return { aralik, carpan: 1, alan: 0 };
  const carpan = D / aralik, g = GUNS[gun];
  const delen = !!(g && (g.pierce || g.prv || gun === "gokkusagi"));
  return { aralik: D, carpan, alan: !delen && carpan >= 1.2 ? Math.round(Math.min(72, 22 + 30 * (carpan - 1))) : 0 };
}
// Fiziksel itme yalnız güçlü atışta (güç > TEPME_ESIK): hafif silahla dururken sürekli ateş avcıyı geriye kaydırıp hedefi menzilden
// çıkarmasın; hafif atış yalnız görsel sıçrama (oyuncuCiz) verir.
const TEPME_ESIK = 0.3;
function tepmeVer(o, aci, guc) {
  if (!o || !(guc > 0)) return;
  o.tepmeGuc = guc; o.tepmeAci = aci;
  // TPM2 (5 Aralık 2026, kullanıcı: "komple karakteri geri çekerek yapılmış, öyle değil; ayaklar sabit"): avcı itilmez, yerinde kalır.
  // Tepmeyi gövde yatması (uc-avci.js govdeTepmesi) ve güçlü atışta ekran sarsıntısı verir.
  if (guc >= 0.6 && typeof aeSarsinti === "function") aeSarsinti(0.08 + 0.06 * guc, 1.5 * guc); // az harekette kendiliğinden keser
}
// Her karede: tepme hızı sönümlenerek avcıyı iter (engellere çarpmadan kayar)
function tepmeIlerlet(o, dt, engel, mesafe) {
  if (!o || !(o.tepVx || o.tepVy) || !(dt > 0)) return;
  const dx = o.tepVx * dt, dy = o.tepVy * dt;
  if (engel && mesafe) kayarakYuru(o, dx, dy, engel, mesafe);
  else { o.x += dx; o.y += dy; }
  const k = Math.exp(-TEPME_SONUM * dt);
  o.tepVx *= k; o.tepVy *= k;
  if (Math.hypot(o.tepVx, o.tepVy) < 4) { o.tepVx = 0; o.tepVy = 0; }
}

function fireProjectile(target) {
  game.shotCount = (game.shotCount || 0) + 1;
  const yildizBuyuk = game.player.gun === "yildiz" && game.shotCount % 5 === 0;
  const dx = target.x - game.player.x;
  const dy = target.y - game.player.y;
  const d = Math.hypot(dx, dy) || 1;
  const gun = GUNS[game.player.gun];
  const speed = gun ? gun.speed : SBT.mermiHiz;
  // NML1: mermi görünen namlu ucundan çıkar (karakter merkezinden değil)
  const mz = namluYolKontrol(game.player.x, game.player.y, namluDuvarKontrol(game.player.x, game.player.y, atisNoktasi({
    kimlik: "ben", charKey: game.player.charKey, costumeIdx: game.player.costumeIdx || 0, gunKey: game.player.gun || "", size: 70,
    x: game.player.x, y: game.player.y, aci3d: Math.atan2(dx, dy), bakisSol: dx < 0, walk: game.player.walkTimer || 0,
  })), target); // ENG1
  // NML2 (4 Aralık 2026): yön namlu ucundan hedefe ölçülür. Önce merkezden ölçülüyordu: mermi namludan merkez→hedef çizgisine
  // paralel gidiyor, namlu merkezden ~25 px yukarıdaysa (dikey telefon ekranı, kare tablosu yedeği) hayaletin üstünden ıskalıyordu
  // (kullanıcının telefonundaki sınama: "bazuka/kinkin/yagmur: hayalet hasar almadı"). Hedef namluya çok yakınsa merkez yönü kalır.
  const mdx = target.x - mz.x, mdy = target.y - mz.y;
  const baseAng = Math.hypot(mdx, mdy) > 24 ? Math.atan2(mdy, mdx) : Math.atan2(dy, dx);
  const power = getActivePower();
  // Güç ve silah hasar çarpanları çarpılmaz, toplanır: Veryi (×DENGE.gucHasar = ×2) + Bazuka (×3) → ×4
  let dmgCarpani = 1;
  if (power && power.type === "veryi") dmgCarpani += DENGE.gucHasar - 1;
  if (gun) dmgCarpani += gun.dmgMul - 1;
  const tepAyar = game.player.tepAyar && game.player.tepAyar.carpan > 1 ? game.player.tepAyar : null; // TPM3
  let dmg = game.player.damage * dmgCarpani * ((gun && gun.pay) || 1) * (tepAyar ? tepAyar.carpan : 1); // DNG5: çok mermili silahta mermi başına pay

  // Mermi deseni
  let offsets = [0]; // tek mermi varsayılan
  if (power && power.type === "kornet") offsets = [-0.22, 0, 0.22]; // 3'lü koni
  else if (power && power.type === "beti") offsets = [-0.5, -0.25, 0, 0.25, 0.5]; // 5'li yayılım
  else if (power && power.type === "silsen") offsets = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4); // 8 yöne çiçek
  const gunOffsets = (gun && gun.spread) || [0];
  const homing = !!(power && power.type === "sercin");
  const atisListe = gun ? null : (offsets.length === 1 ? atisDeseni(game.player.charKey) : null); // ATS2
  // SLH3: atış başına tek zar (tohumlu; super-atis.js). Süperse bu atışın bütün mermileri çarpanla hasar verir; ağa yeni alan girmez
  const sup = typeof superKarar === "function" ? superKarar(game.player.gun || game.player.charKey) : null;
  const supCarpan = sup ? sup.carpan : 1;

  for (const off of offsets) {
    for (const goff of gunOffsets) {
      const a0 = baseAng + off + goff;
      // Yeşil Çiftli: namlunun iki yanından paralel iki mermi
      const yanlar = (gun && gun.twin) ? ATIS_IKIZ : (atisListe || ATIS_TEK); // NML1: iki namlunun ağzı arası (model: ±3.3 birim)
      for (const e of yanlar) {
        const a = a0 + e.aci, yan = e.yan;
        game.projectiles.push({
          x: mz.x - Math.sin(a) * yan,
          y: mz.y + Math.cos(a) * yan,
          yeni: true, // ilk karede namlu ucunda görünsün: doğduğu karede ilerletilmez
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: (gun && gun.life) || (homing ? 2.2 : SBT.mermiOmur), // SLH4: kısa menzilli silah (saçmalı, ejder) güdümlü tüyde de kısa kalır
          dmg: (yildizBuyuk ? dmg * 2 : dmg) * e.pay * supCarpan,
          sup: sup ? sup.kademe : undefined, supTur: sup ? sup.tur : undefined, supAnahtar: sup ? sup.anahtar : undefined, supCarpan: sup ? supCarpan : undefined, // SLH3
          k: e.olcek !== 1 ? e.olcek : undefined, // ATS2: görünüm ölçeği
          dalga: atisListe && !homing ? atisDalga(game.player.charKey, game.shotCount) : undefined,
          charKey: game.player.charKey,
          gun: game.player.gun || undefined,
          pierce: ((gun && gun.pierce) || 0) + (sup && sup.tur === "delen" ? 1 : 0), // SLH3: delen süper ok bir hayalet daha deler
          mAci: Math.atan2(dy, dx) + off + goff + e.aci, // DLN1: delip geçince avcı→hedef doğrultusunda sürer (namlu yana kaymış olsa da arkadaki hayalete)
          maksVurus: game.player.gun === "gokkusagi" ? 3 : 0,
          homing,
          buyukYildiz: yildizBuyuk,
          alan: yildizBuyuk ? 85 : (tepAyar ? tepAyar.alan : 0), // TPM3: yavaşlatılan hızlı atışın vuruş alanı
          yaki: game.player.gun === "ejder",
          atBot: target === game.bot,
          oyuncuMermisi: true,
        });
        if (gun && gun.prv) { // BMR1: gidip dönen silah; sunucuya düz mermi diye bildirilmez (hasar "vuruş" yoluyla)
          const q = game.projectiles[game.projectiles.length - 1];
          pervaneKur(q, Math.abs(off) > 0.6 ? { x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d } : target);
        } else if (online.mode && window.AgSunucu && AgSunucu.atesBildir) AgSunucu.atesBildir(game.projectiles[game.projectiles.length - 1]); // SRV8: düz mermi sunucuya bildirilir
      }
    }
  }
  game.player.shootRecoil = 1;
  game.player._yatT = performance.now(); // YAT1: kısa, yumuşak yavaşlama
  game.player.aimRaise = 1;
  tepmeVer(game.player, baseAng, tepmeGucu(game.player.gun, sup, yildizBuyuk)); // TPM1: silahın gücüne göre geri tepme
  // SLS2: ses mermiyle aynı silahtan: game.player.gun (takılı envanter silahı ya da sandıktan bulunan süreli silah), yoksa karakterin
  // kendi silahı. Eskiden equippedGun() kullanılıyordu: süreli silahla atarken takılı silahın/karakterin sesi çalıyordu.
  audio.fire(game.player.gun || game.player.charKey); // SLS1: her silahın kendi ses kümesi
  if (sup && typeof superSes === "function") superSes(sup); // SLH3: süper atış sesi (12 efekt, tür ve kademeye göre)
  if (sup && typeof eforSes === "function") eforSes(game.player.charKey, sup); // EFR1: süper atışta avcının efor nidası (silaha değil avcıya bağlı)
}

// SLH3: süper atışın ikinci hedef hasarı (zincir, sekme): çevrimiçi istemcide hit olayı (mevcut alanlar), kurucuda/tek kişide doğrudan
function superHasar(g, dmg) {
  if (!g || !(dmg > 0)) return;
  if (online.mode === "client") { uzaktanVur(g, dmg); return; } // kurucu "hit" olayında boss sınırını uygular
  if (g.isBoss && typeof bossHasarSinirla === "function") dmg = bossHasarSinirla(g, dmg); // BOS5: tek vuruş tavanı ve evre kalkanı
  g.hp -= dmg;
  g.uzakVurdu = false;
  if (g.hp <= 0) killGhost(g, game.ghosts.indexOf(g));
  else hasarPuani(g, dmg, false);
}

// Oyuncu mermisi kamera görünümünün 24 px dışına çıktı mı? (görünüm dışındaki hayaletlere hasar yok)
function gorunurPencereDisi(x, y, pay = 24) {
  const cam = (online.mode && typeof gizliAvciKamera === "function" && gizliAvciKamera()) || game.camera; // GZH1
  return x < cam.x - pay || x > cam.x + game.W + pay ||
         y < cam.y - pay || y > cam.y + game.H + pay;
}

function nearestGhost(maxR, yolAcik = false) { // ENG1: yolAcik: yalnız düz merminin ulaşabildiği hayaletler
  let best = null;
  let bestD = maxR;
  const cam = (online.mode && typeof gizliAvciKamera === "function" && gizliAvciKamera()) || game.camera; // GZH1: gizli hayaletsem avcım kendi çevresine ateş eder
  const pad = 30;
  for (const g of game.ghosts) {
    // Sadece ekrana girmiş hayaletleri hedefle (kamera viewport)
    if (g.x < cam.x - pad || g.x > cam.x + game.W + pad ||
        g.y < cam.y - pad || g.y > cam.y + game.H + pad) continue;
    if (g.elit && typeof elitHedefDisi === "function" && elitHedefDisi(g)) continue; // BEC1: görünmez gölge hedef olmaz
    const d = Math.hypot(g.x - game.player.x, g.y - game.player.y);
    if (d < bestD && (!yolAcik || atisYoluAcik(game.player.x, game.player.y, g))) { best = g; bestD = d; }
  }
  return best;
}

// Serçin gücü: tüy en yakın hayalete doğru döner
function steerHoming(p, dt) {
  let best = null, bestD = 320;
  for (const g of game.ghosts) {
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d < bestD) { best = g; bestD = d; }
  }
  if (!best) return;
  const sp = Math.hypot(p.vx, p.vy);
  const cur = Math.atan2(p.vy, p.vx);
  let fark = Math.atan2(best.y - p.y, best.x - p.x) - cur;
  while (fark > Math.PI) fark -= Math.PI * 2;
  while (fark < -Math.PI) fark += Math.PI * 2;
  const a = cur + Math.max(-7 * dt, Math.min(7 * dt, fark));
  p.vx = Math.cos(a) * sp;
  p.vy = Math.sin(a) * sp;
}

// ====== BOT ======
// Tek kişilik oyunda oyuncunun yanında savaşan yardımcı (çizim: "Adı: Bot"). Hayaletler ona zarar vermez;
// oyuncu ona dokunursa (klavyede B) ona ateş eder, yenilince içinden 1 kalp çıkar. Her bölüm başında yeniden gelir.
// Çevrimiçi oyunda yok: konumu ve canı odaya senkronlanmaz.
const BOT_MAX_HP = 6;
// Bot için de köprünün yan kuleleri (yürünebilir şeridin dışı) kapalı; şeritte kalınca geçiş engellenmez
// BOT3: lav botlar için de engeldir (oyuncunun collidesLavas denetimi, hasar alanı aynı biçim); BOT_LAV_PAY kadar pay bırakılır ki
// bot kenara sürtünüp titremesin. Yalnız kaçınma: botlar lavdan hasar almaz.
const BOT_LAV_PAY = 6;
const botLavda = (x, y, r) => !!(game.lavas && game.lavas.length) && collidesLavas(x, y, r + BOT_LAV_PAY);
const botEngel = (x, y, r) => collidesWalls(x, y, r) || kopruluSuCarpar(x, y, r) || botLavda(x, y, r) || (typeof kopruYanEngel === "function" && kopruYanEngel(x, y, r));
const botMesafe = (x, y, r) => Math.min(engelMesafesi(game.walls, x, y, r), kopruluSuMesafesi(x, y, r),
  game.lavas && game.lavas.length ? engelMesafesi(game.lavas, x, y, r + BOT_LAV_PAY) - BOT_LAV_PAY : Infinity);

// ====== BOT2: yol bulma ======
// Botun çarpışma kuralıyla (botEngel: duvar + köprüsüz su + köprü yan engeli) tembel ızgara ve oyuncudan yayılan ortak BFS
// uzaklık alanı (hayaletIzgara / hayaletAlan örneği). İki bot aynı alanı paylaşır. Görüş açıksa düz yürür; değilse en düşük
// uzaklıklı komşu hücrelere (köşe kesmeden) gider. Alan ulaşılamıyorsa eski köprü ara hedefi (botKopruNoktasi) yedek kalır.
const BOT_R = 18;
const BOT_HUC = 20;
const BOT_MENZIL = 50;       // BFS oyuncudan en çok 50 hücre (1000 px) yayılır
const BOT_SONSUZ = 65535;
let botIzgaraG = null, botAlanKaydi = null, botKuyruk = null, botIzgaraSurum = 0;

function botGerekli() {
  return !online.mode && !!(save.bot1 || game.level <= DENGE.botDeneme || game.dunyaTuru);
}

// Haritaya göre tembel kapalı-hücre ızgarası; harita ya da köprü durumu değişince geçersizleşir (kapalı köprü: yalnız kutusu yenilenir)
function botIzgara() {
  if (typeof koprulerHazir === "function") koprulerHazir();
  const kopru = (game.kopruAcik || []).join(",");
  let G = botIzgaraG;
  const suSay = game.waters ? game.waters.length : 0;
  const ayni = G && G.walls === game.walls && G.wallCount === game.walls.length && G.waters === game.waters &&
    G.suSay === suSay && G.lavas === game.lavas && G.lavSay === (game.lavas ? game.lavas.length : 0) && G.kopruler === game.kopruler && G.w === game.worldW && G.h === game.worldH;
  if (ayni && G.kopru === kopru) return G;
  const nx = Math.ceil(game.worldW / BOT_HUC), ny = Math.ceil(game.worldH / BOT_HUC);
  let kapali = null;
  if (ayni) {
    const eski = G.kopru.split(","), yeni = kopru.split(",");
    if (eski.length === yeni.length) {
      kapali = G.kapali.slice();
      for (let i = 0; i < yeni.length; i++) {
        if (eski[i] === yeni[i]) continue;
        const k = game._yolculukDuzen && game._yolculukDuzen.zones[i] && game._yolculukDuzen.zones[i].gate;
        if (!k) { kapali = null; break; }
        for (let ix = 0; ix < nx; ix++) {
          const x = (ix + 0.5) * BOT_HUC;
          if (!(x > k.x0 - 6 - BOT_R - BOT_HUC && x < k.x1 + 6 + BOT_R + BOT_HUC)) continue;
          for (let iy = 0; iy < ny; iy++) {
            const y = (iy + 0.5) * BOT_HUC;
            if (y > k.bridgeY0 - BOT_R - BOT_HUC && y < k.bridgeY1 + BOT_R + BOT_HUC) kapali[iy * nx + ix] = -1;
          }
        }
      }
    }
  }
  if (!kapali) kapali = new Int8Array(nx * ny).fill(-1);
  G = { nx, ny, kapali, alan: new Uint16Array(nx * ny).fill(BOT_SONSUZ), win: null, surum: ++botIzgaraSurum,
    walls: game.walls, wallCount: game.walls.length, waters: game.waters, suSay, lavas: game.lavas, lavSay: game.lavas ? game.lavas.length : 0, kopruler: game.kopruler,
    w: game.worldW, h: game.worldH, kopru };
  botIzgaraG = G;
  botAlanKaydi = null;
  return G;
}

function botHucreKapali(G, ix, iy) {
  if (ix < 0 || iy < 0 || ix >= G.nx || iy >= G.ny) return true;
  const c = iy * G.nx + ix;
  if (G.kapali[c] < 0) G.kapali[c] = botEngel((ix + 0.5) * BOT_HUC, (iy + 0.5) * BOT_HUC, BOT_R) ? 1 : 0;
  return G.kapali[c] === 1;
}

function botGorus(G, x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
  for (let i = 0; i <= n; i++) {
    if (botHucreKapali(G, Math.floor((x0 + (x1 - x0) * i / n) / BOT_HUC), Math.floor((y0 + (y1 - y0) * i / n) / BOT_HUC))) return false;
  }
  return true;
}

// Oyuncudan yayılan uzaklık alanı (G.alan, yerinde). Aynı hücrede ya da 400 ms içinde en çok 1 hücre oynayınca yeniden kullanılır.
function botAlan(G, tx, ty, now) {
  const hx = Math.floor(tx / BOT_HUC), hy = Math.floor(ty / BOT_HUC);
  const k = botAlanKaydi;
  if (k && k.surum === G.surum && (k.hx === hx && k.hy === hy ||
      (now - k.t < 400 && Math.abs(k.hx - hx) <= 1 && Math.abs(k.hy - hy) <= 1))) return k;
  const alan = G.alan, nx = G.nx;
  if (G.win) {
    for (let iy = G.win.y0; iy <= G.win.y1; iy++) alan.fill(BOT_SONSUZ, iy * nx + G.win.x0, iy * nx + G.win.x1 + 1);
  }
  const win = { x0: Math.max(0, hx - BOT_MENZIL), x1: Math.min(nx - 1, hx + BOT_MENZIL),
    y0: Math.max(0, hy - BOT_MENZIL), y1: Math.min(G.ny - 1, hy + BOT_MENZIL) };
  G.win = win;
  // Tohum: oyuncuya en yakın açık hücre (oyuncu duvar kıyısındaysa kendi hücresi kapalı olabilir)
  // BOT3: oyuncu lavın içindeyse en yakın açık hücre uzakta olabilir; yarıçap 4 hücreden başlayıp 12'ye kadar genişler
  let sx = -1, sy = -1, en = Infinity;
  for (const yc of [4, 12]) {
    for (let iy = hy - yc; iy <= hy + yc; iy++) {
      for (let ix = hx - yc; ix <= hx + yc; ix++) {
        if (botHucreKapali(G, ix, iy)) continue;
        const d = Math.hypot((ix + 0.5) * BOT_HUC - tx, (iy + 0.5) * BOT_HUC - ty);
        if (d < en) { en = d; sx = ix; sy = iy; }
      }
    }
    if (sx >= 0) break;
  }
  const yeni = { surum: G.surum, hx, hy, t: now, ok: sx >= 0 };
  botAlanKaydi = yeni;
  if (sx < 0) return yeni;
  if (!botKuyruk || botKuyruk.length < alan.length) botKuyruk = new Int32Array(alan.length);
  const kuyruk = botKuyruk;
  let son = 0;
  alan[sy * nx + sx] = 0; kuyruk[son++] = sy * nx + sx;
  for (let q = 0; q < son; q++) {
    const c = kuyruk[q], ix = c % nx, iy = (c - ix) / nx, v = alan[c] + 1;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const jx = ix + ox, jy = iy + oy;
        if (jx < win.x0 || jx > win.x1 || jy < win.y0 || jy > win.y1) continue;
        const j = jy * nx + jx;
        if (alan[j] !== BOT_SONSUZ || botHucreKapali(G, jx, jy)) continue;
        if (ox && oy && (botHucreKapali(G, jx, iy) || botHucreKapali(G, ix, jy))) continue;
        alan[j] = v; kuyruk[son++] = j;
      }
    }
  }
  return yeni;
}

// Bölüm kurulurken oyuncunun BFS penceresi (ızgara hücreleri) önden doldurulur: oyun ortasında soğuk hücre hesabı olmasın.
function* botIzgaraIsitAdim() {
  if (!botGerekli() || !game.player || !game.walls) return;
  const G = botIzgara();
  const hx = Math.floor(game.player.x / BOT_HUC), hy = Math.floor(game.player.y / BOT_HUC);
  for (let ix = Math.max(0, hx - BOT_MENZIL - 1); ix <= Math.min(G.nx - 1, hx + BOT_MENZIL + 1); ix++) {
    for (let iy = Math.max(0, hy - BOT_MENZIL - 1); iy <= Math.min(G.ny - 1, hy + BOT_MENZIL + 1); iy++) botHucreKapali(G, ix, iy);
    if ((ix - hx) % 10 === 0) yield;
  }
}

// Botun şimdi yürüyeceği nokta ve kalan yol uzaklığı (px); yol alanı yoksa null.
function botYol(G, b, px, py, dar) {
  const alan = G.alan, nx = G.nx;
  let ix = Math.floor(b.x / BOT_HUC), iy = Math.floor(b.y / BOT_HUC);
  if (ix < 0 || iy < 0 || ix >= nx || iy >= G.ny) return null;
  const cur = alan[iy * nx + ix];
  if (cur === BOT_SONSUZ) {
    // Botun hücresi kapalı sayılıyorsa (duvar kıyısı) çevresindeki en iyi hücreye yönel
    let en = Infinity, yx = 0, yy = 0;
    for (let jy = iy - 2; jy <= iy + 2; jy++) {
      for (let jx = ix - 2; jx <= ix + 2; jx++) {
        if (jx < 0 || jy < 0 || jx >= nx || jy >= G.ny || alan[jy * nx + jx] === BOT_SONSUZ) continue;
        const x = (jx + 0.5) * BOT_HUC, y = (jy + 0.5) * BOT_HUC;
        const puan = alan[jy * nx + jx] * BOT_HUC + Math.hypot(x - b.x, y - b.y);
        if (puan < en) { en = puan; yx = x; yy = y; }
      }
    }
    return en === Infinity ? null : { x: yx, y: yy, kalan: en };
  }
  // BOT3: hedef lavın içindeyse içine girmez; lavın kenarında (en yakın açık hücreye 1 hücre kala) bekler
  if (cur <= 1 && botLavda(px, py, 1)) return { x: b.x, y: b.y, kalan: 0, bekle: true };
  if (cur === 0) return { x: px, y: py, kalan: 0 };
  const kalan = cur * BOT_HUC;
  let yonX = (ix + 0.5) * BOT_HUC, yonY = (iy + 0.5) * BOT_HUC;
  const adimSay = dar ? 1 : 8;
  for (let adim = 0; adim < adimSay; adim++) {
    const vc = alan[iy * nx + ix];
    let en = vc, enD = Infinity, ex = ix, ey = iy;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const jx = ix + ox, jy = iy + oy;
        if (jx < 0 || jy < 0 || jx >= nx || jy >= G.ny) continue;
        const v = alan[jy * nx + jx];
        if (v >= vc || v > en) continue;
        if (ox && oy && (botHucreKapali(G, jx, iy) || botHucreKapali(G, ix, jy))) continue;
        const d = Math.hypot((jx + 0.5) * BOT_HUC - px, (jy + 0.5) * BOT_HUC - py);
        if (v < en || d < enD) { en = v; enD = d; ex = jx; ey = jy; }
      }
    }
    if (ex === ix && ey === iy) break;
    const x = (ex + 0.5) * BOT_HUC, y = (ey + 0.5) * BOT_HUC;
    if (adim > 0 && !botGorus(G, b.x, b.y, x, y)) break;
    ix = ex; iy = ey; yonX = x; yonY = y;
    if (alan[iy * nx + ix] === 0) { yonX = px; yonY = py; if (botGorus(G, b.x, b.y, px, py)) break; }
  }
  return { x: yonX, y: yonY, kalan };
}

// Takılma kurtarması: yol alanı ve hücre önbelleği yenilenir, bir süre hücre hücre (dar) yürünür
function botYolYenile(b) {
  botAlanKaydi = null;
  if (botIzgaraG) botIzgaraG.kapali.fill(-1);
  b.darSure = 2;
}

// İki nokta arasındaki düz yol köprü dışında sudan geçiyor mu?
function suCizgisiKesiyor(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(2, Math.ceil(d / 20));
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    if (collidesWaters(x, y, 1) && !koprudeMi(x, y)) return true;
  }
  return false;
}

// Oyuncunun yanında, oyuncuya düz yolu köprü dışında sudan geçmeyen boş bir nokta
function suGecidiTemizYer(cx, cy, r, engel, tercih) {
  const adaylar = tercih ? [tercih] : [];
  adaylar.push([-50, 30], [50, 30], [-50, -30], [50, -30], [0, 55], [0, -55], [-70, 0], [70, 0]);
  let son = null;
  for (const [ox, oy] of adaylar) {
    const yer = freeSpot(cx + ox, cy + oy, r, engel);
    if (!suCizgisiKesiyor(yer.x, yer.y, cx, cy)) return yer;
    if (!son) son = yer;
  }
  return son || freeSpot(cx, cy, r, engel);
}

// Bot suyun öbür yanındaysa en yakın açık köprüden geçirecek ara hedef; yoksa null
function botKopruNoktasi(b, px, py) {
  if (!b.kopru || b.kopruAsama >= 2) {
    b.kopru = null; b.kopruAsama = 0;
    if (!suCizgisiKesiyor(b.x, b.y, px, py)) return null;
    const liste = (typeof koprulerHazir === "function" ? koprulerHazir() : []) || [];
    const mx = (b.x + px) / 2, my = (b.y + py) / 2;
    let en = Infinity, sec = null;
    for (const k of liste) {
      const kx = k.yatay ? (k.a + k.b) / 2 : k.c, ky = k.yatay ? k.c : (k.a + k.b) / 2;
      const dd = Math.hypot(kx - mx, ky - my);
      if (dd < en) { en = dd; sec = k; }
    }
    if (!sec) return null;
    // Giriş ucu botun bulunduğu yan, çıkış ucu oyuncunun bulunduğu yan (geçiş boyunca sabit)
    const uclar = kopruUclari(sec);
    const karsi = Math.hypot(uclar[0].x - px, uclar[0].y - py) <= Math.hypot(uclar[1].x - px, uclar[1].y - py) ? uclar[0] : uclar[1];
    b.kopru = sec; b.kopruAsama = 0;
    b.kopruKarsi = karsi;
    b.kopruKendi = karsi === uclar[0] ? uclar[1] : uclar[0];
  }
  const kendi = b.kopruKendi, karsi = b.kopruKarsi;
  if (!kendi || !karsi) { b.kopru = null; b.kopruAsama = 0; return null; }
  // Köprü ucuna varınca değil, şeride girince öteki uca yönel: uzaktan dönünce bot suya girmesin
  const seritte = Math.abs(b.kopru.yatay ? b.y - b.kopru.c : b.x - b.kopru.c) <= KOPRU.serbest - 6;
  if (b.kopruAsama === 0 && Math.hypot(b.x - kendi.x, b.y - kendi.y) < 24 && seritte) b.kopruAsama = 1;
  // Karşı uçtan ancak 10 px kalınca çık: 24 px erken bırakınca bot gölün çarpışmasına girip kilitleniyordu
  if (b.kopruAsama >= 1 && Math.hypot(b.x - karsi.x, b.y - karsi.y) < 10) {
    b.kopru = null; b.kopruAsama = 0; b.kopruKendi = null; b.kopruKarsi = null; return null;
  }
  return b.kopruAsama === 0 ? kendi : karsi;
}

// Bot ile pet üst üste binmesin: pet saldırırken yalnız bot itilir
function botPetAyir() {
  const b = game.bot, p = game.pet;
  if (!b || !p || online.mode) return;
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
  const min = b.r + p.r + 14;
  if (d >= min || d < 1e-6) return;
  const it = (min - d) / 2, ux = dx / d, uy = dy / d;
  kayarakYuru(b, -ux * it, -uy * it, botEngel, botMesafe);
  if (p.saldiriyor) return;
  if (PETLER[p.tur].ucar) { p.x += ux * it; p.y += uy * it; }
  else kayarakYuru(p, ux * it, uy * it, petEngel, petMesafe);
}

function spawnBot() {
  game.bot = null;
  game.bot2 = null;
  if (online.mode || !game.player) return;
  // DNG2 (K1): ilk DENGE.botDeneme bölümde herkese, Dünya Turu'nda (game.level ülke sırasıdır) her zaman, sonra yalnız satın alana
  if (!botGerekli()) return;
  game.bot = botYeni(freeSpot(game.player.x + 60, game.player.y + 10, 18, botEngel));
  if (save.extraBot && save.bot1) game.bot2 = botYeni(freeSpot(game.player.x - 60, game.player.y + 10, 18, botEngel));
  if (typeof botBaslangicDenetle === "function") botBaslangicDenetle(); // BDY1: bozuk bot oyuna gelmez
}

// K3: yeni bot nesnesi (spawnBot ve efsaneHemenUygula ortak)
function botYeni(yer) {
  return {
    x: yer.x, y: yer.y, r: 18, hp: BOT_MAX_HP, maxHp: BOT_MAX_HP,
    walkTimer: 0, lastFire: 0, aimRaise: 0, shootRecoil: 0, hitFlash: 0, stuck: 0,
    sonMesafe: 1e9, ilerlemeSure: 0, kopru: null, kopruAsama: 0,
  };
}

// K3 (bulgu A11): mağazadan alınan efsane eşya süren tek kişilik oyunda hemen etkili olur (yeni oyunu beklemez)
function efsaneHemenUygula(key) {
  if (key === "kayik") return kayikUygula(); // KYK1: çevrimiçinde de (bayrak sunucuya kendiliğinden gider)
  if (online.mode || !game.player) return;
  const P = game.player;
  if (key === "extraHeart") {
    if (P.maxHp < 4) {
      P.maxHp = 4;
      if (P.hp > 0 && !P.dead) P.hp = Math.min(P.maxHp, P.hp + 1); // ölü oyuncu diriltilmez
    }
    if (game.running) { try { updateHUD(); } catch (_) { /* HUD bir sonraki karede yenilenir */ } }
  } else if (key === "bot1") {
    if (!game.bot && botGerekli()) game.bot = botYeni(freeSpot(P.x + 60, P.y + 10, 18, botEngel));
  } else if (key === "extraBot") {
    if (save.bot1 && !game.bot2) game.bot2 = botYeni(freeSpot(P.x - 60, P.y + 10, 18, botEngel));
  }
}

// BOT4 (kullanıcı, 5 Aralık 2026: "Bot biraz daha akıllı olsun. Bu tamamen elemanın arkasına takılıp gidiyor. Kendisi sağa sola
// gidebilir."): oyuncuyu görürken ve yakınken bot artık oyuncunun ardına yapışmaz; oyuncunun yanına (sağına ya da soluna, birkaç
// saniyede bir yan değiştirerek) açılır, yürürken ileri geri salınır. Oyuncunun çevresinde hayalet varsa hayaleti yandan sıkıştırır
// (oyuncu-hayalet çizgisine dik konumdan ateş eder). Nokta duvarda, lavda ya da görüş dışındaysa öbür yan denenir; ikisi de
// olmazsa eski davranış (oyuncuyu izle). Rastgelelik yok: yan, yarıçap ve süre sayaçtan türetilir (bot2 ters yandan başlar).
function botKanatNoktasi(b, P, G, dt) {
  if (b._pX === undefined) { b._pX = P.x; b._pY = P.y; b._pvx = 0; b._pvy = 0; b._fx = 0; b._fy = 1; }
  const idt = 1 / Math.max(dt, 1e-3);
  b._pvx = b._pvx * 0.9 + (P.x - b._pX) * idt * 0.1; b._pvy = b._pvy * 0.9 + (P.y - b._pY) * idt * 0.1;
  b._pX = P.x; b._pY = P.y;
  b.kanatSure = (b.kanatSure || 0) - dt;
  if (!(b.kanatSure > 0)) {
    if (b.kanatN === undefined) b.kanatN = b === game.bot2 ? 1 : 0;
    const n = ++b.kanatN;
    // BOT5: yan daha seyrek değişir; iki bot varsa yanlar sabit ve karşılıklı (yan değiştirirken birbirinin içinden geçmesinler)
    b.kanatYan = game.bot && game.bot2 ? (b === game.bot2 ? -1 : 1) : (n % 2 ? 1 : -1);
    b.kanatR = 90 + (n * 37 % 5) * 12; b.kanatSure = 4.5 + (n * 53 % 7) * 0.5;
  }
  b.kanatKay = (b.kanatKay || 0) + dt * 0.55; // BOT5: ileri geri salınım daha yavaş
  // YLD1: bot hedefini kendi seçer (yoldas.js); BOT5'teki "her karede hedef değiştirmesin" payı orada
  const av = b._av = yoldasHedefSec(b, (g) => !g.temassiz && !(g.hp <= 0), 340);
  if (!av) { // boşta: kendi noktasına gider, durur, bakınır; açık yer yoksa aşağıdaki eski yan nokta
    const y = yoldasGez(b, { rMin: 80, rMax: 165, varis: 26, engel: (x, yy) => botEngel(x, yy, b.r + 4) }, dt);
    if (y) return y;
  } else if (b.yg) b.yg.var = false;
  const hz = Math.hypot(b._pvx, b._pvy);
  if (hz > 25) { b._fx = b._pvx / hz; b._fy = b._pvy / hz; }
  const nokta = (yan) => {
    let nx, ny;
    if (av) { // hayaleti yandan sıkıştır
      const ax = av.x - P.x, ay = av.y - P.y, ad = Math.hypot(ax, ay) || 1, ux = ax / ad, uy = ay / ad;
      const uz = Math.min(150, Math.max(90, ad * 0.8));
      nx = av.x - ux * uz * 0.5 - uy * yan * uz * 0.85; ny = av.y - uy * uz * 0.5 + ux * yan * uz * 0.85;
    } else { // oyuncunun yanında, ileri geri salınarak
      const fx = b._fx, fy = b._fy, ileri = 0.3 + Math.sin(b.kanatKay) * 0.25;
      nx = P.x + (-fy * yan * 0.9 + fx * ileri) * b.kanatR; ny = P.y + (fx * yan * 0.9 + fy * ileri) * b.kanatR;
    }
    const dx = nx - P.x, dy = ny - P.y, d = Math.hypot(dx, dy);
    const enCok = av ? 250 : 170; // YLD1: kendi hayaletinin peşinde avcıdan biraz daha açılabilir
    if (d > enCok) { nx = P.x + dx / d * enCok; ny = P.y + dy / d * enCok; }
    if (nx < 30 || ny < 30 || nx > game.worldW - 30 || ny > game.worldH - 30) return null;
    if (botEngel(nx, ny, b.r + 4) || !botGorus(G, P.x, P.y, nx, ny) || !botGorus(G, b.x, b.y, nx, ny)) return null;
    return { x: nx, y: ny };
  };
  const k = nokta(b.kanatYan) || nokta(-b.kanatYan);
  return k;
}

// BOT5: botları birbirinden (95 px) ve oyuncudan (52 px) uzaklaştıran itme hızı (px/sn). Üst üste binen iki bot sabit yönle ayrılır.
function botAyrisma(b, P) {
  let x = 0, y = 0;
  const it = (ox, oy, R, guc, sabit) => {
    const ax = b.x - ox, ay = b.y - oy, d = Math.hypot(ax, ay);
    if (d >= R) return;
    const s = (1 - d / R) * guc;
    if (d < 0.5) x += sabit * s; else { x += (ax / d) * s; y += (ay / d) * s; }
  };
  const o = b === game.bot ? game.bot2 : game.bot;
  if (o && o !== b) it(o.x, o.y, 95, P.speed * 2.6, b === game.bot2 ? -1 : 1);
  if (P) it(P.x, P.y, 52, P.speed * 0.8, 1);
  return { x, y };
}

function updateBot(dt, now, b = game.bot) {
  if (!b || online.mode) return;
  if (b.hitFlash > 0) b.hitFlash -= dt;
  if (typeof botBozukGuncelle === "function" && botBozukGuncelle(b, dt)) return; // BDY1: bozuk bot durur, ateş etmez
  b.shootRecoil = Math.max(0, b.shootRecoil - dt * 6);
  const P = game.player;
  const dp = Math.hypot(P.x - b.x, P.y - b.y) || 1;
  if (b.darSure > 0) b.darSure -= dt;
  // BOT2: yol alanı (botEngel ızgarası + oyuncudan BFS). Görüş açıksa düz yürür; değilse alan boyunca; alan yoksa eski köprü hedefi
  const G = botIzgara();
  const ak = botAlan(G, P.x, P.y, now);
  const gorus = botGorus(G, b.x, b.y, P.x, P.y);
  let hedefX = P.x, hedefY = P.y, kalan = dp, durMesafe = 80, kip = 0; // kip 0 düz, 1 yol alanı, 2 yedek (köprü noktası)
  let lavBekle = false; // BOT3: hedef lavın içinde, bot kenarda bekliyor
  // BOT4: görüş açık ve oyuncu yakınsa bot oyuncunun yanına / hayaletin yanına açılır (botKanatNoktasi)
  const kanat = gorus && dp < 340 && !(b.darSure > 0) && !botLavda(P.x, P.y, 1) ? botKanatNoktasi(b, P, G, dt) : null;
  b.kanatVar = !!kanat;
  if (kanat) { hedefX = kanat.x; hedefY = kanat.y; durMesafe = 8; }
  if (!kanat && !(gorus && (!(b.darSure > 0) || dp < 100))) {
    const y = ak.ok ? botYol(G, b, P.x, P.y, b.darSure > 0) : null;
    if (y) { hedefX = y.x; hedefY = y.y; kalan = y.kalan; durMesafe = 3; kip = 1; lavBekle = !!y.bekle; }
    else if (!gorus && botLavda(P.x, P.y, 1)) { hedefX = b.x; hedefY = b.y; durMesafe = 3; lavBekle = true; } // açık hücre yok: yerinde bekle
    else if (!gorus) {
      const pk = botKopruNoktasi(b, P.x, P.y);
      if (pk) { hedefX = pk.x; hedefY = pk.y; durMesafe = 6; kip = 2; }
    }
  }
  if (kip !== 2) { b.kopru = null; b.kopruAsama = 0; }
  const dx = hedefX - b.x, dy = hedefY - b.y;
  const d = Math.hypot(dx, dy) || 1;
  let yurudu = false;
  const botX0 = b.x, botY0 = b.y; // ADM1
  // BOT5 (kullanıcı, 5 Aralık 2026: "Botlar çok ani deli deli hareket ediyor ... geçişler daha sakin olsun ve birbirlerine
  // girişmesinler"): düz izlemede (kip 0) hedef noktası yumuşatılır, hız ivmeyle değişir, varışta yavaşlar; her kipte öteki bottan
  // ve oyuncudan uzaklaştıran itme eklenir. Yol alanı ve köprü kiplerinde (kip 1, 2) yön dolaysız kalır (dar geçitte sapmasın).
  let istX = 0, istY = 0;
  if (kip === 0) {
    if (b.yhX === undefined || b.yhKip !== 0) { b.yhX = hedefX; b.yhY = hedefY; }
    const yk = 1 - Math.exp(-dt / 0.3);
    b.yhX += (hedefX - b.yhX) * yk; b.yhY += (hedefY - b.yhY) * yk;
  }
  b.yhKip = kip;
  const gX = kip === 0 ? b.yhX - b.x : dx, gY = kip === 0 ? b.yhY - b.y : dy, gd = Math.hypot(gX, gY) || 1;
  if (gd > durMesafe && !(kanat && kanat.dur)) { // YLD1: noktasına varınca gerçekten durur
    const hizMax = P.speed * (kanat && kanat.hizKat ? kanat.hizKat : kanat ? (gd > 140 ? 1.35 : gd > 60 ? 1.2 : gd > 30 ? 1.0 : 0.9) : 0.95) // uzaksa yetişir, yakında sakin
      * (typeof botHizCarpan === "function" ? botHizCarpan(b) : 1); // BDY1: hasarlı bot yavaşlar
    const yav = kip === 0 ? Math.min(1, 0.15 + (gd - durMesafe) / 60) : 1;
    istX = (gX / gd) * hizMax * yav; istY = (gY / gd) * hizMax * yav;
  }
  const ay = botAyrisma(b, P);
  istX += ay.x; istY += ay.y;
  if (b.hzX === undefined) { b.hzX = 0; b.hzY = 0; }
  if (kip === 0) { const ik = 1 - Math.exp(-dt / 0.2); b.hzX += (istX - b.hzX) * ik; b.hzY += (istY - b.hzY) * ik; }
  else { b.hzX = istX; b.hzY = istY; }
  if (Math.hypot(b.hzX, b.hzY) > 6) {
    const mx = b.hzX * dt, my = b.hzY * dt;
    yurudu = typeof kopruAdimi === "function" ? kopruAdimi(b, mx, my, botEngel, botMesafe) : kayarakYuru(b, mx, my, botEngel, botMesafe); // KPR2: aynı huni
  }
  const botYolX = b.x - botX0, botYolY = b.y - botY0; // ADM1: ışınlanmadan önceki gerçek yol
  // İlerleme: kalan yol 2,5 sn'de 20 px azalmadıysa (ya da bot 60 px'ten fazla yer değiştirmediyse) önce yol alanı yenilenir,
  // 1,5 sn sonra da düzelmediyse oyuncunun yanına ışınlanır (köprü çevresi dahil her durumda)
  if (b.sonMesafe === undefined || b.ilerlemeSure === undefined) { b.sonMesafe = kalan; b.ilerlemeSure = 0; }
  if (b.ankX === undefined) { b.ankX = b.x; b.ankY = b.y; }
  if (b.kip !== kip) { b.kip = kip; b.sonMesafe = kalan; }
  if ((gorus && dp <= 110) || (kanat && dp <= 340) || (lavBekle && dp <= 650)) { // izleme mesafesinde ya da lav kenarında duruyor: takılma sayılmaz
    b.sonMesafe = kalan; b.ilerlemeSure = 0; b.ankX = b.x; b.ankY = b.y; b.yolYenilendi = false;
  } else {
    b.ilerlemeSure += dt;
    if (kalan <= b.sonMesafe - 20 || Math.hypot(b.x - b.ankX, b.y - b.ankY) > 60) {
      b.sonMesafe = kalan; b.ilerlemeSure = 0; b.ankX = b.x; b.ankY = b.y; b.yolYenilendi = false;
    }
    if (b.ilerlemeSure > 2.5 && !b.yolYenilendi && dp <= 650) {
      botYolYenile(b); b.yolYenilendi = true; b.ilerlemeSure = 1.0;
    }
    if (dp > 650 || b.ilerlemeSure > 2.5) {
      const yer = suGecidiTemizYer(P.x, P.y, b.r, botEngel, [-50, 30]);
      b.x = yer.x; b.y = yer.y; b.ilerlemeSure = 0; b.sonMesafe = 1e9; b.kopru = null; b.kopruAsama = 0;
      b.ankX = b.x; b.ankY = b.y; b.yolYenilendi = false; b.darSure = 0;
      b.isinlanma = (b.isinlanma || 0) + 1; // yalnız sınama için sayaç
    }
  }
  // En yakın hayalete ateş
  let hedef = null, en = 240;
  for (const g of game.ghosts) {
    const gd = Math.hypot(g.x - b.x, g.y - b.y);
    if (gd < en && atisYoluAcik(b.x, b.y, g)) { en = gd; hedef = g; } // ENG1
  }
  b.aimRaise = hedef ? Math.min(1, b.aimRaise + dt * 6) : Math.max(0, b.aimRaise - dt * 4);
  // BAK1: bot nişan alırken hedefine döner (oyuncunun ateşte hedefe bakması gibi); hedef kaybolunca silah inene
  // kadar son hedef yönünde kalır, sonra yine oyuncuya bakar. drawBot, adım ve namlu ucu bu tek açıyı kullanır.
  if (hedef) b.hedefAci = Math.atan2(hedef.x - b.x, hedef.y - b.y);
  else if ((b.aimRaise || 0) <= 0.4) b.hedefAci = null;
  const bakisHedef = Number.isFinite(b.hedefAci) ? b.hedefAci : kanat && Math.hypot(b.hzX || 0, b.hzY || 0) > 30 ? Math.atan2(b.hzX, b.hzY) // YLD1: gezerken gittiği yere bakar
      : kanat && kanat.dur && b.yg ? (b.bakisAci || 0) + Math.sin(now / 900 + b.yg.tempo * 20) * 0.35 * dt // dururken hafifçe bakınır
        : Math.atan2(P.x - b.x, P.y - b.y);
  if (!Number.isFinite(b.bakisAci)) b.bakisAci = bakisHedef;
  else { // BOT5: bakış hedefler arasında anında sıçramaz, saniyede en çok 9 rad döner (180° ≈ 0,35 sn)
    const bf = Math.atan2(Math.sin(bakisHedef - b.bakisAci), Math.cos(bakisHedef - b.bakisAci)), bm = 9 * dt;
    b.bakisAci += Math.max(-bm, Math.min(bm, bf));
  }
  // ADM1: bot adımı da gidilen yoldan akar; bakış drawBot ile aynı
  adimIlerlet(b, "walkTimer", yurudu ? botYolX : 0, yurudu ? botYolY : 0, dt,
    { kimlik: "bot", charKey: "bot", costumeIdx: 0, gunKey: "", size: 62, aci: b.bakisAci, nisan: (b.aimRaise || 0) > 0.4 });
  // BOT5: bakış yumuşak döndüğü için bot hedefe aşağı yukarı dönmeden ateş etmez (mermi görünen namludan, hedef yönünde çıksın)
  const bakisHizali = !Number.isFinite(b.hedefAci) || Math.abs(Math.atan2(Math.sin(b.hedefAci - b.bakisAci), Math.cos(b.hedefAci - b.bakisAci))) < 0.35;
  if (hedef && bakisHizali && now - b.lastFire >= 750) {
    // NML1: bot mermisi de botun görünen namlu ucundan çıkar (drawBot ile aynı açı: hedefe dönük)
    const mz = namluYolKontrol(b.x, b.y, namluDuvarKontrol(b.x, b.y, atisNoktasi({
      kimlik: "bot", charKey: "bot", costumeIdx: 0, gunKey: "", size: 62, x: b.x, y: b.y,
      aci3d: b.bakisAci, bakisSol: Math.sin(b.bakisAci) < 0, walk: b.walkTimer || 0,
    })), hedef);
    const a = Math.hypot(hedef.x - mz.x, hedef.y - mz.y) > 24 ? Math.atan2(hedef.y - mz.y, hedef.x - mz.x) : Math.atan2(hedef.y - b.y, hedef.x - b.x); // NML2
    game.projectiles.push({
      x: mz.x, y: mz.y, yeni: true, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, life: 1.2,
      dmg: 1 + Math.floor(game.level / 5), charKey: "bot",
    });
    b.lastFire = now;
    b.shootRecoil = 1;
  }
}

function damageBot(dmg) {
  const b = game.bot;
  if (!b) return;
  b.hp -= dmg;
  b.hitFlash = 0.25;
  if (typeof hrkDarbe === "function") hrkDarbe("bot", 0); // HRK1: büzülüp toparlanır
  spawnHitParticles(b.x, b.y);
  audio.hit();
  if (b.hp > 0) {
    showFloat(t("Ay!"), b.x, b.y - 40);
    return;
  }
  spawnDeathParticles(b.x, b.y);
  if (typeof audio.botOl === "function") audio.botOl(); // BTS1: tatlı robot kapanma sesi (eskiden sessiz)
  game.pickups.push({ x: b.x, y: b.y, kind: "kalp" });
  showToast(t("💔 Bot yenildi! İçinden kalp çıktı."));
  game.bot = null;
  game.player.botTargetUntil = 0;
}

// Ekrana dokunuş Bot'un üstündeyse 2,5 sn boyunca ona ateş et
function botaDokun(clientX, clientY) {
  const b = game.bot;
  if (!game.running || game.paused || !game.player || game.player.dead) return;
  const vs = game.viewScale || 1;
  const wx = clientX / vs + game.camera.x;
  const wy = clientY / vs + game.camera.y;
  if (typeof magaraDokun === "function" && magaraDokun(wx, wy, vs)) return; // MGB1: mağara canlısına dokunuş bilgi kartı açar
  if (!b) return;
  if (Math.hypot(wx - b.x, wy - (b.y - 8)) > 46) return;
  game.player.botTargetUntil = performance.now() + 2500;
}

// Can çubuğu (bot, öteki oyuncular, pet): ChatGPT altın çerçevesi (ui-can-cubugu, 256x64) ve iç boşluğa dolgu (drawGhost'taki
// oranlar: iç boşluk genişliğin %88'i, yüksekliğin %58'i). cx: orta, cy: orta çizgi, w: iç genişlik, oran 0..1.
// Çerçeve resmi yoksa false döner: çağıran eski düz dikdörtgenleri çizer. window'a açılır (pet.js kullanır).
function canCubuguCiz(ctx, cx, cy, w, oran, dolgu, arka) {
  const cerceve = typeof gorsel === "function" ? gorsel("ui-can-cubugu") : null;
  if (!cerceve) return false;
  const wf = w / 0.88, hf = wf / 4, o = Math.max(0, Math.min(1, oran));
  // CAN1: çerçevenin içi opak koyu bir oluk (boş çubuğun arkası o; `arka` yalnız resimsiz yedekte). Dolgu çerçeveden önce
  // çizilince örtülüyordu: önce çerçeve, sonra oluğun içine (oluk resimde yüksekliğin %22-%78'i) yuvarlak uçlu dolgu.
  ctx.drawImage(cerceve, cx - wf / 2, cy - hf * 0.48, wf, hf);
  if (o > 0) {
    const x0 = cx - w / 2 + hf * 0.04, y0 = cy - hf * 0.235, yuk = hf * 0.5, gen = (w - hf * 0.08) * o;
    ctx.fillStyle = dolgu;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x0, y0, gen, yuk, Math.min(yuk / 2, gen / 2)); else ctx.rect(x0, y0, gen, yuk);
    ctx.fill();
  }
  return true;
}
window.canCubuguCiz = canCubuguCiz;

// Bot etiketi: isim, can çubuğu, hedef işareti (3D ve 2D çizimde ortak)
function botEtiketi(ctx, b) {
  ctx.save();
  ctx.font = "800 12px Nunito, \"Baloo Bhaijaan 2\", sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#67e8f9";
  ctx.strokeText("🤖 Bot", b.x, b.y - 46);
  ctx.fillText("🤖 Bot", b.x, b.y - 46);
  if (b.hp < b.maxHp) {
    const w = 34, oran = Math.max(0, b.hp / b.maxHp);
    if (!canCubuguCiz(ctx, b.x, b.y - 38, w, oran, "#10b981", "#dc2626")) {
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(b.x - w / 2 - 1, b.y - 41, w + 2, 6);
      ctx.fillStyle = "#dc2626"; ctx.fillRect(b.x - w / 2, b.y - 40, w, 4);
      ctx.fillStyle = "#10b981"; ctx.fillRect(b.x - w / 2, b.y - 40, w * oran, 4);
    }
  }
  if (typeof botDayanimCiz === "function") botDayanimCiz(ctx, b); // BDY1
  if (game.player && game.player.botTargetUntil > performance.now()) {
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, b.y - 8, 34, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// Bot'un görünüşü (çizimdeki gibi): uzun saç, kocaman gözler, tırtıklı ağız, köşeli gövde ve eller
function drawBot(ctx, b) {
  const size = 62, s = size / 100;
  const walk = b.walkTimer > 0 ? Math.sin(b.walkTimer * 12) : 0;
  const adm = b.walkTimer > 0 ? admDurumAl("bot") : null;
  const bob = adm ? admZipla("bot", b.walkTimer, size) : Math.abs(walk) * 1.5 * s; // YUR1
  ctx.save();
  ctx.translate(b.x, b.y);
  zeminGolgesi(ctx, 0, 45 * s, s); // GLG1: gölge yerde, sallanmadan
  ctx.translate(0, -bob);
  if (b.walkTimer > 0 && typeof anmYalpa === "function") { // ANM1: yürürken hafif yalpa (ayak hizasından)
    ctx.translate(0, 45 * s); ctx.rotate(anmYalpa(b.walkTimer * 12, 0.025)); ctx.translate(0, -45 * s);
  }
  if (typeof hrkAl === "function") hrkUygula(ctx, hrkAl("bot", "bot", b.x, b.y, b.walkTimer > 0, b.shootRecoil || 0, Number.isFinite(b.bakisAci) ? b.bakisAci : null, performance.now()), 45 * s); // HRK1
  // KAR3: Dünya Turu'nda bot yine 3D modelle (yürüme/nişan animasyonu) çizilir; MSH5: ülke botu da bot'un Meshy modelidir (ülke yalnız
  // önbellek anahtarını ayırır). 3D hazır değilse / kapalıysa bot'un durağan Meshy karesi çizilir.
  const turKodu = game.dunyaTuru && typeof olumUlkeKodu === "function" ? olumUlkeKodu() : null;
  // 3D bot (uc-avci.js): hazırsa gövdeyi UcAvci çizer, etiket yine burada kalır.
  if (window.UcAvci && window.UcAvci.hazir) {
    const px = (game.player && Number.isFinite(game.player.x)) ? game.player.x : b.x;
    const py = (game.player && Number.isFinite(game.player.y)) ? game.player.y : b.y + 1;
    // BAK1: updateBot'un bakış açısı (nişanda hedefe, yoksa oyuncuya); henüz hesaplanmadıysa oyuncuya
    const aci = Number.isFinite(b.bakisAci) ? b.bakisAci : Math.atan2(px - b.x, py - b.y);
    if (ucCizOlc(ctx, {
      charKey: "bot", costumeIdx: 0, x: 0, y: 0, size, aci,
      yuruyor: b.walkTimer > 0, walkPhase: b.walkTimer,
      aimRaise: b.aimRaise || 0, nisan: (b.aimRaise || 0) > 0.4,
      shootRecoil: b.shootRecoil || 0, kimlik: "bot", ulke: turKodu || undefined, adm,
    })) { ucNamluAlevi(ctx, "bot", s, b.shootRecoil || 0); ctx.restore(); botEtiketi(ctx, b); return; }
  }
  // MSH5: bot da yalnız Meshy modelidir: 3D çizilemezse (model yükleniyor, 3D kapalı) bot'un durağan Meshy karesi; kod çizimi yok.
  if (typeof meshyKareCiz === "function") meshyKareCiz(ctx, "bot", 0, s, false); // GL4: kare tablosu (MSH6) kaldırıldı
  // Vuruş parlaması: üstüne beyaz ışık (eskiden ctx.filter brightness idi; tuval filtresi her çizime ayrı uygulanıp
  // vurulurken oyunu donduruyordu — test/cizim.test.mjs)
  if (b.hitFlash > 0) {
    ctx.globalAlpha = 0.55 * Math.min(1, b.hitFlash / 0.25);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(0, -4 * s, 34 * s, 46 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  botEtiketi(ctx, b);
}

// TTR1: boss öldükten sonra bölüm bitene dek avcı hasar almaz. Kalan minyonun ya da havadaki merminin vuruşu kazanılmış bölümü
// "Yakalandın!" ile bitiriyordu. Bayrak yeni bölüm kurulurken iner; konukta kurucunun durumundan gelir (st.bd).
function bossSonrasiGuvende() { return !!game.bossDefeated; }
function damagePlayer(kaynak) { // AZR1: kaynak "mermi" = atış hasarı (giyili avcı zırhı yutar); verilmezse temas
  if (game.player.dead || game.devamBekliyor) return;
  if (online.mode && typeof ilkGoruntuBekliyor === "function" && ilkGoruntuBekliyor()) return; // ILK1: ekranı açılmamış oyuncu hasar almaz
  if (game.evPerde) return; // EV: perdedeki oyuncu lav/timsah gibi temaslardan da hasar almaz (hayalet ve mermi invisibleUntil ile atlanır)
  if (typeof kuleBinik === "function" && kuleBinik()) return; // KUL2: mitralyözdeyken vurulamaz (enerjisi bitene kadar)
  if (game._turGeciste || bossSonrasiGuvende()) return; // ülkeden ülkeye uçak geçişinde ve boss yenildikten sonra oyuncu güvende
  if (typeof aracHasarYut === "function" && aracHasarYut()) return; // ARC1: tankın içindeyken vuruşu tank yer
  if (typeof totemHasarSoger === "function" && totemHasarSoger()) return; // TOT1: kalkan totemi aurasında her ikinci vuruş emilir
  if (typeof avciZirhHasarYut === "function" && avciZirhHasarYut(kaynak)) return; // AZR1: avcı zırhı atış hasarını yutar (avci-zirh.js)
  game.player.hp--;
  game.player.invuln = SBT.dokunulmazSn;
  if (typeof hrkDarbe === "function") hrkDarbe("ben", game.player.bakisSol ? 1 : -1); // HRK1: baktığı yönün tersine savrulur
  if (typeof aeHasarEkle === "function") aeHasarEkle(game.player.x, game.player.y); // hasar patlaması, kırmızı vinyet, sarsıntı
  audio.damage();
  navigator.vibrate?.(120);
  if (game.player.hp <= 0) {
    if (typeof magaraOldu === "function" && magaraOldu()) return; // MGR8: önce mağaradan çıkar, sonra haritada hayalet olur
    if (online.mode) {
      becomeSpectator();
    } else if (!turDevamTeklifi()) { // Dünya Turu: "Reklam izle, devam et" (dunya-turu.js)
      endGame(false);
    }
  }
}

function becomeSpectator() {
  if (typeof magaraOldu === "function" && magaraOldu()) return; // MGR8
  game.player.dead = true;
  game.player.hp = 0;
  game.player.invuln = 999999; // hasar almasın
  showToast(t("👻 Hayalet oldun! Takımın bölümü bitirince yeniden doğarsın."));
  audio.damage();
  turDirilTeklifi(); // Dünya Turu: "Reklam izle, diril" (dunya-turu.js)
}

function collidesWalls(x, y, r) {
  if (engelCarpisir(game.walls, x, y, r)) return true;
  return (typeof yolculukKopruKapaliNokta === "function" && yolculukKopruKapaliNokta(x, y, r)) || (typeof yolculukTakCarpisir === "function" && yolculukTakCarpisir(x, y, r)); // ZTK1: takın ayakları katı
}

// ENG1 (29 Aralık 2026, kullanıcı: "atış mümkün değilse atmasın ama havan atışı tipi bomba atışı atılabilir"): düz giden mermi (x, y)'den
// g'ye varabiliyor mu? Merminin duvar kuralıyla aynı engeller (collidesWalls); mermi hayaletin gövdesine değince durduğu için yol orada biter.
// Kavisli atışlar (bomba, Top kulesi, topçu birliği, zeplin balonu) buna bakmaz.
function atisYoluAcik(x, y, g) {
  const r = SBT.mermiDuvarYaricap, dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy), ulas = d - (g.r || 22) - SBT.mermiVurusPay;
  if (ulas <= 0) return true;
  if (engelYoluKeser(game.walls, x, y, x + dx / d * ulas, y + dy / d * ulas, r)) return false;
  const kopru = typeof yolculukKopruKapaliNokta === "function", tak = typeof yolculukTakCarpisir === "function";
  if (!game._yolculukDuzen || !(kopru || tak)) return true;
  for (let n = Math.ceil(ulas / 8), i = 1; i <= n; i++) {
    const nx = x + dx / d * ulas * i / n, ny = y + dy / d * ulas * i / n;
    if ((kopru && yolculukKopruKapaliNokta(nx, ny, r)) || (tak && yolculukTakCarpisir(nx, ny, r))) return false;
  }
  return true;
}
// ENG1: avcının önü açıkken yandaki namlu ucu engele takılıyorsa mermi gövde ekseninden çıkar
function namluYolKontrol(px, py, m, g) {
  if (atisYoluAcik(m.x, m.y, g) || !atisYoluAcik(px, py, g)) return m;
  const d = Math.hypot(g.x - px, g.y - py) || 1, k = Math.min(14, d / 2) / d;
  return { x: px + (g.x - px) * k, y: py + (g.y - py) * k };
}

// ====== ÇİZİM ======
function render() {
  if (typeof magaraBireyselIc === "function" && magaraBireyselIc()) return magaraYerel(render); // MGR8
  const ctx = game.ctx;
  ctx.clearRect(0, 0, game.W, game.H);

  // Arka plan grid
  ctx.save();
  const sars = typeof aeSarsintiOfset === "function" ? aeSarsintiOfset() : { x: 0, y: 0 };
  ctx.translate(-game.camera.x + sars.x, -game.camera.y + sars.y);
  const _mg = typeof magaraIcinde === "function" && magaraIcinde(); // MGR1: mağara içi kendi zeminini çizer
  if (_mg) magaraIcZeminCiz(ctx);
  if (!_mg) { // MGR1 (girinti değişmedi)

  // Zemin: Dünya Turu'nda ailenin deseni (dunya-turu.js turZeminCiz), değilse bölüm temasının rengi ve ızgara
  if (!(window.turZeminCiz && turZeminCiz(ctx))) {
    const th = getTheme();
    // ChatGPT zemin dokusu (gorsel.js temaZeminiCiz) varsa dikişsiz döşenir; yalnız ekranda görünen alan boyanır
    const zx = Math.max(0, Math.floor(game.camera.x)), zy = Math.max(0, Math.floor(game.camera.y));
    const zw = Math.min(game.worldW, Math.ceil(game.camera.x + game.W) + 2) - zx;
    const zh = Math.min(game.worldH, Math.ceil(game.camera.y + game.H) + 2) - zy;
    if (typeof temaZeminiCiz === "function" && temaZeminiCiz(ctx, LEVEL_THEMES.indexOf(th) + 1, zx, zy, zw, zh)) {
      // zemin çizildi
    } else {
    ctx.fillStyle = th.floor;
    ctx.fillRect(zx, zy, zw, zh);

    // Grid
    ctx.strokeStyle = th.grid;
    ctx.lineWidth = 1;
    const gridSize = 80;
    const gx0 = Math.max(0, Math.floor(game.camera.x / gridSize) * gridSize);
    const gx1 = Math.min(game.worldW, game.camera.x + game.W + gridSize);
    const gy0 = Math.max(0, Math.floor(game.camera.y / gridSize) * gridSize);
    const gy1 = Math.min(game.worldH, game.camera.y + game.H + gridSize);
    for (let x = gx0; x < gx1; x += gridSize) {
      ctx.beginPath(); ctx.moveTo(x, gy0); ctx.lineTo(x, gy1); ctx.stroke();
    }
    for (let y = gy0; y < gy1; y += gridSize) {
      ctx.beginPath(); ctx.moveTo(gx0, y); ctx.lineTo(gx1, y); ctx.stroke();
    }
    }
  }

  // BAL3: patlama yanık/krater izi YALNIZ zemin katmanındadır: zemin dokusundan hemen sonra, yollar/su/köprü/bina/engel/toplanabilir/
  // karakter/hayalet/mermi hepsinden ÖNCE çizilir (hiçbirini örtmez). Soluk (alfa <= 0,45), birkaç sn'de söner (anim-ek.js).
  if (typeof aePatlamaZeminCiz === "function") aePatlamaZeminCiz(ctx, performance.now()); // PTL2: patlamanın yanık izi
  if (typeof camZeminCiz === "function") camZeminCiz(ctx, performance.now()); // CAM1
  if (typeof aracZeminCiz === "function") aracZeminCiz(ctx); // ARC1: palet izi, yanık leke, şok halkası (bomba iziyle aynı zemin katmanı; hiçbir şeyi örtmez)

  // Engeller: su, diken, lav, duvar ve objeler — eğri hatlı, temaya özel, önbellekli (engeller.js)
  if (typeof zeminKatmaniCiz === "function") zeminKatmaniCiz(ctx); // zemin yolları (zemin-katmani.js)
  if (typeof ulkeOlaylariCiz === "function") ulkeOlaylariCiz(ctx, "dip"); // OLY5: yapının arkasındaki canlı
  engelleriCiz(ctx, "arka");
  if (typeof yolculukGecitCiz === "function") yolculukGecitCiz(ctx); // yolculuk geçit nehirleri (yolculuk.js)
  koprulerCiz(ctx);   // sallanan ip köprüler (kopru.js)
  if (typeof yolculukCiz === "function") yolculukCiz(ctx); // yolculuk geçitleri (yolculuk.js)
  if (typeof ulkeOlaylariCiz === "function") ulkeOlaylariCiz(ctx, "arka-alt"); // OLY5: süslerin arkasındaki canlı
  if (typeof yolculukDonatilariCiz === "function") yolculukDonatilariCiz(ctx, "arka"); // yolculuk süs objeleri (yolculuk.js)
  if (typeof ulkeDonatiCiz === "function") ulkeDonatiCiz(ctx, "arka"); // DON3 (ulke-canli-donati.js)
  if (typeof bsKatmanCiz === "function") bsKatmanCiz(ctx, "arka"); // BSK1: bordür + avcının gerisindeki sembol/3B obje (harita-yama.js)
  if (typeof sandiklariCiz === "function") sandiklariCiz(ctx, "arka"); // SND2: hazine sandıkları (süslerle aynı katman)
  if (typeof yolculukTemaParcalariCiz === "function") yolculukTemaParcalariCiz(ctx, "arka"); // tema parçaları (GOR1C)
  if (typeof yolculukYuvalariCiz === "function") yolculukYuvalariCiz(ctx, "arka"); // yolculuk hayalet yuvaları (yolculuk.js)
  if (typeof yuvaCanlilariCiz === "function") yuvaCanlilariCiz(ctx, "arka"); // YUV1: yuva fareleri (yolculuk.js)
  if (typeof hayvanlariCiz === "function") hayvanlariCiz(ctx, "arka"); // HAY1: gezen hayvanlar (hayvanlar.js)
  if (typeof ulkeOlaylariCiz === "function") ulkeOlaylariCiz(ctx, "arka"); // OLY1: ağaçların arasındaki maymun
  timsahlariCiz(ctx); // sudaki timsahlar (timsah.js)
  calilariCiz(ctx);   // saklanma çalıları (cali.js)
  if (typeof magaraDisCiz === "function") magaraDisCiz(ctx, "arka"); // MGR1: mağara ağzı
  } // MGR1

  // Toplanabilirler
  for (const p of game.pickups) { // TAV1
    if (typeof pikapAlinamaz === "function" && pikapAlinamaz(p)) { // TAV1: sende olanın süreli kopyası soluk + ✓
      ctx.save(); ctx.globalAlpha *= 0.45; drawPickup(ctx, p); ctx.restore(); // TAV1
      if (typeof tavaKilitRozet === "function") tavaKilitRozet(ctx, p); // TAV1
    } else drawPickup(ctx, p); // TAV1
  }
  if (!_mg && typeof tavaAltinCiz === "function") tavaAltinCiz(ctx); // TAV1
  if (!_mg && typeof hikayeCiz === "function") hikayeCiz(ctx); // parlayan hatıra baloncuğu
  if (!_mg && typeof haritaDunyaCiz === "function") haritaDunyaCiz(ctx);

  // Mermiler
  if (typeof atisIzleriCiz === "function") atisIzleriCiz(ctx, performance.now()); // ATS2: havuzlu ince atış izleri
  for (const p of game.projectiles) drawProjectile(ctx, p);

  // Düşman mermileri (boss + shooter ghost)
  for (const p of (game.enemyProjectiles || [])) drawEnemyProjectile(ctx, p);
  if (typeof atisZeminCiz === "function") atisZeminCiz(ctx); // ATS1: parabol hedef halkası ve gölgesi, dinamit geri sayım halkası, sıçrama lekesi

  // Ölen hayaletlerin solan izleri (canlı hayaletlerin altında)
  drawGhostFades(ctx);
  if (typeof aeTozlariCiz === "function") aeTozlariCiz(ctx, performance.now()); // ayak tozları (AKI1)
  if (typeof balonZeminCiz === "function") balonZeminCiz(ctx); // BAL1: balonun yer gölgesi, bomba hedef halkaları
  if (!_mg && typeof totemZeminCiz === "function") totemZeminCiz(ctx); // TOT1: totem gövdesi, kalkan aurası
  if (!_mg && typeof kuleZeminCiz === "function") kuleZeminCiz(ctx); // KUL1: mitralyöz kulesinin tabanı
  if (!_mg && typeof brlZeminCiz === "function") brlZeminCiz(ctx); // BRL1: yardımcı birliğin askerleri
  if (typeof susZeminCiz === "function") susZeminCiz(ctx); // AVS1: avcının ayak halesi ve iz parçacıkları
  if (!_mg && typeof kolYerCiz === "function") kolYerCiz(ctx); // KOL2: yerde ışıldayan kartlar

  // Hayaletler (boss en üstte)
  if (typeof bossSaldiriAltCiz === "function") bossSaldiriAltCiz(ctx); // BOS2: boss vuruş uyarıları (halka, şerit, kanca, ok)
  if (typeof elitAltCiz === "function") elitAltCiz(ctx); // BEC1: elit uyarıları (şifa halkası, ışınlanma işareti, atılış çizgisi, gölge)
  for (const g of game.ghosts) if (!g.isBoss) drawGhost(ctx, g);
  for (const g of game.ghosts) if (g.isBoss) drawGhost(ctx, g);
  if (online.mode && typeof gzhCiz === "function") gzhCiz(ctx); // GZH1: gizli hayalet (oyuncunun yönettiği)
  if (typeof ftaCiz === "function") ftaCiz(ctx); // FTA1: fotoğrafı çekilecek nadir hayalet
  if (typeof cnvCiz === "function") cnvCiz(ctx); // CNV1: canavar yumurtası ve ateş topları
  if (typeof zirhEfektCiz === "function") zirhEfektCiz(ctx); // ZIR2: kıvılcım ve uçan zırh parçaları
  if (typeof bossEvreUstCiz === "function") bossEvreUstCiz(ctx); // BOS5: evre kalkanı kabarcığı, öfke halkası
  if (typeof bossSaldiriUstCiz === "function") bossSaldiriUstCiz(ctx); // BOS2: bumerang, boss kalkanı
  pervaneUstCiz(ctx); // BMR1
  if (typeof elitUstCiz === "function") elitUstCiz(ctx); // BEC1: kalkan, ayna parlaması
  if (typeof aeOlumPoplariCiz === "function") aeOlumPoplariCiz(ctx, performance.now()); // ölüm popu (AKI1)
  // Donmuş hayaletlerin buz kaplaması (anim-ek.js)
  if (typeof aeBuzKaplamaCiz === "function") for (const g of game.ghosts) aeBuzKaplamaCiz(ctx, g, performance.now());

  // Bomba/roket görselleri (hayaletlerin üstünde)
  drawEffects(ctx);
  if (typeof nisanCiz === "function") nisanCiz(ctx); // BEC1: elle nişan önizlemesi (nisan.js)
  if (typeof aeBombalariCiz === "function") aeBombalariCiz(ctx, performance.now()); // PTL2: havadaki ve fitildeki bombalar
  if (typeof animEfektleriCiz === "function") animEfektleriCiz(ctx); // toplama halkası, boss iniş dalgası (anim.js)
  if (typeof superEfektleriCiz === "function") superEfektleriCiz(ctx); // SLH3: süper atış vuruş efektleri (super-atis.js)
  if (typeof nadirEfektleriCiz === "function") nadirEfektleriCiz(ctx); // AZR4: fırtına şimşeği, kuyruklu patlama halkası
  if (typeof aeEfektleriCiz === "function") aeEfektleriCiz(ctx, performance.now()); // şifa, yıldırım, duman, hasar (anim-ek.js)
  if (typeof aePatlamaCiz === "function") aePatlamaCiz(ctx, performance.now()); // PTL2: halka, enkaz, duman, parlama (kare dizisinin üstünde)
  if (typeof ppCiz === "function") ppCiz(ctx, performance.now()); // BOM2: zemine göre savrulan resimli parçalar (patlama-parca.js)
  if (typeof camCiz === "function") camCiz(ctx, performance.now()); // CAM1
  if (typeof fsCiz === "function") fsCiz(ctx, performance.now()); // FSK1: gerçekçi havai fişek (roket, ince izli yıldızlar, çıtırtı, duman; havai-fisek.js)
  if (!_mg && typeof totemUstCiz === "function") totemUstCiz(ctx); // TOT1: totem okları, şimşek çizgisi
  if (!_mg && typeof kuleUstCiz === "function") kuleUstCiz(ctx); // KUL1: namlu, mermiler, ısı çubuğu
  if (!_mg && typeof brlUstCiz === "function") brlUstCiz(ctx); // BRL1: ok, gülle, buz topu
  if (typeof atisUstCiz === "function") atisUstCiz(ctx); // ATS1: havadaki parabol topu
  if (!_mg && typeof yolculukKilitleriCiz === "function") yolculukKilitleriCiz(ctx); // KLT1: köprü kilidi açılma görseli (yolculuk.js)
  if (typeof kasirgaCiz === "function" && !game.player.dead && (game.player.kasirgaUntil || 0) > performance.now()) {
    kasirgaCiz(ctx, game.player.x, game.player.y, performance.now(), game.player.kasirgaUntil, yetenekSuresi("kasirga"));
  }

  // Diğer oyuncular (multiplayer)
  const magArk = _mg && typeof magaraArkadaslar === "function" ? magaraArkadaslar() : null; // MGR9: aynı mağaradaki arkadaşlar
  if (online.mode || magArk) {
    const rps = magArk || online.remotePlayers || {};
    const hostUid = online.cachedRoom && online.cachedRoom.hostUid;
    Object.keys(rps).forEach((uid, sira) => {
      const rp = rps[uid];
      if (!rp || rp.magarada || !Number.isFinite(rp.x) || !Number.isFinite(rp.y)) return; // MGR8
      const yuk = typeof kopruYukselti === "function" ? kopruYukselti(rp.x, rp.y) : 0; // KPR1: köprü kemeri (çizim)
      const siluet = !rp.dead && typeof caliSiluetMi === "function" && caliSiluetMi(rp); // CIM1: çimde silüet
      if (siluet) {
        caliSiluetCiz(ctx, rp.x, rp.y, (c) => drawCharacter(c, rp.charKey || "kinkin", rp.costumeIdx || 0, rp.x, rp.y, 70, rp.facing || 0, rp.yurume || 0, 0, 0, "", !!rp.bakisSol, typeof rp.aci3d === "number" ? rp.aci3d : null, uid, null, sira >= 3, true)); // silahsız
        if (rp.gizli) return;
      } else if (rp.gizli && !rp.dead) { caliGozleri(ctx, rp.x, rp.y, performance.now() / 1000); return; } // çalıda saklanıyor
      const cizimAni = performance.now();
      // GUC1: öbür oyuncunun kasırgası (yereldeki çağrının aynısı; karakterin altında)
      if (!rp.dead && (rp.kasirgaUntil || 0) > cizimAni && typeof kasirgaCiz === "function") kasirgaCiz(ctx, rp.x, rp.y, cizimAni, rp.kasirgaUntil, YETENEK_SURE.kasirga * 1.5);
      if (rp.dead) {
        hayaletOyuncuCiz(ctx, rp.charKey || "kinkin", rp.costumeIdx || 0, rp.x, rp.y, 0.45); // mavi hayalet
      } else if (!siluet) {
        ctx.save();
        if (rp.invisible) ctx.globalAlpha = 0.4;
        if (yuk) ctx.translate(0, -yuk);
        // GUC1: karakter gücü aurası karakterin altında. aeGucAuraCiz kendi saydamlığını kurar (globalAlpha'yı ezer):
        // görünmez oyuncuda sönüm payı 200 ms'ye çekilir, böylece aura karakterle aynı ~0,4 saydamlıkta çizilir
        if (rp.guc && cizimAni < rp.guc.expires && typeof aeGucAuraCiz === "function") {
          let gg = rp.guc;
          if (rp.invisible) {
            gg = rp._gucGoz || (rp._gucGoz = { type: "", expires: 0 });
            gg.type = rp.guc.type; gg.expires = Math.min(rp.guc.expires, cizimAni + 200);
          }
          aeGucAuraCiz(ctx, rp, gg, cizimAni);
        }
        const _ky = !magArk && kayikta(uid), _kyS = magArk ? 0 : kayikSalinim(uid); // KYK1
        if (!magArk) kayikArkaCiz(ctx, uid);
        drawCharacter(ctx, rp.charKey || "kinkin", rp.costumeIdx || 0, rp.x, rp.y + _kyS, 70, rp.facing || 0, _ky ? 0 : rp.yurume || 0,
          rp.aimRaise || 0, rp.recoil || 0, rp.gun || "", !!rp.bakisSol,
          typeof rp.aci3d === "number" ? rp.aci3d : null, uid, null, sira >= 3, _ky);
        if (!magArk) kayikOnCiz(ctx, uid);
        ctx.restore();
      }
      // İsim etiketi (host'un adında taç)
      const etiket = (uid === hostUid ? "👑 " : "") + (rp.name || "?");
      ctx.save();
      if (yuk) ctx.translate(0, -yuk);
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      ctx.font = "800 12px Nunito, \"Baloo Bhaijaan 2\", sans-serif";
      ctx.textAlign = "center";
      ctx.strokeText(etiket, rp.x, rp.y - 50);
      ctx.fillText(etiket, rp.x, rp.y - 50);
      // Mini can çubuğu
      const w = 36, h = 4;
      const ratio = Math.max(0, Math.min(1, (rp.hp || 0) / (rp.maxHp || 3)));
      if (!canCubuguCiz(ctx, rp.x, rp.y - 41, w, ratio, "#10b981", "#dc2626")) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(rp.x - w / 2 - 1, rp.y - 44, w + 2, h + 2);
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(rp.x - w / 2, rp.y - 43, w, h);
        ctx.fillStyle = "#10b981";
        ctx.fillRect(rp.x - w / 2, rp.y - 43, w * ratio, h);
      }
      ctx.restore();
    });
  }

  // KPR1: botlar da köprü kemerinde yükselir (etiketleriyle birlikte)
  for (const _b of [game.bot, game.bot2]) {
    if (!_b) continue;
    const _yuk = typeof kopruYukselti === "function" ? kopruYukselti(_b.x, _b.y) : 0;
    ctx.save();
    if (_yuk) ctx.translate(0, -_yuk);
    drawBot(ctx, _b);
    ctx.restore();
  }
  petCiz(ctx, false); // kedi, köpek (pet.js)
  uzakPetleriCiz(ctx, false); // çevrimiçi: öbür oyuncuların petleri

  // Karakter gücü aurası (oyuncunun altında; anim-ek.js)
  const aktifGucAura = typeof getActivePower === "function" ? getActivePower() : null;
  if (typeof aeGucAuraCiz === "function" && !game.player.dead) aeGucAuraCiz(ctx, game.player, aktifGucAura, performance.now());

  if (!_mg && typeof aracCiz === "function") aracCiz(ctx); // ARC1: tank gövdesi (park ya da sürülürken)
  // Oyuncu (yanıp sönme efekti yaralandığında, görünmez iken yarı saydam, ölü iken hayalet)
  const blink = !game.player.dead && game.player.invuln > 0 && !(typeof kuleBinik === "function" && kuleBinik()) && Math.floor(game.player.invuln * 10) % 2 === 0;
  const batma = kopruBatma(); // köprüden suya düşen: belinden aşağısı suda (kopru.js)
  if (batma) {
    ctx.save();
    ctx.beginPath(); ctx.rect(game.player.x - 90, game.player.y - 160, 180, 168); ctx.clip();
    ctx.translate(0, batma);
  }
  // KPR1: oyuncu köprü kemerinde yükselir (düşerken/ölüyken değil)
  const binici = !game.player.dead && typeof aracBinici === "function" ? aracBinici() : null; // SUR1: açık araçta oturan sürücü
  const binOlcek = binici && Number.isFinite(binici.olcek) && binici.olcek > 0 ? binici.olcek : 1; // SUR2: sürücü ölçeği (halı, motor 0,85); yoksa/geçersizse 1
  const yuk = ((typeof kopruYukselti === "function" && !game.player.dusus && !game.player.dead) ? kopruYukselti(game.player.x, game.player.y) : 0) + (typeof aracOyuncuYuk === "function" ? aracOyuncuYuk() : 0)
    + (binici ? ayakY(game.player.charKey, game.player.costumeIdx, 0.7 * binOlcek) : 0); // SUR2: ayak payı sürücü ölçeğiyle // SUR1: oturuşta rig orijini (oturma yüzeyi) ayak çizgisinde basılır; ayak payı geri alınır // ARC6: jet çantadaki oyuncu havada
  if (yuk) { ctx.save(); ctx.translate(0, -yuk); }
  kayikArkaCiz(ctx, "ben"); // KYK1: kayık avcının altında
  const kykS = kayikSalinim("ben");
  if (kykS) { ctx.save(); ctx.translate(0, kykS); }
  const portalaGirer = typeof aePortalOyuncu === "function" && aePortalOyuncu(ctx, game.player); // PRT1: avcı portala çekilir
  const _cosEfs = !game.player.dead && (COSTUMES[game.player.charKey] || [])[game.player.costumeIdx];
  if (_cosEfs && _cosEfs.efsane) efsaneAuraCiz(ctx, game.player.x, game.player.y, performance.now());
  const atlama = !game.evPerde && typeof aracGecisPoz === "function" ? aracGecisPoz() : null; // KTR2: araca binerken / inerken atlayış
  if (atlama) {
    ctx.save(); ctx.translate(atlama.x, atlama.y + yuk); ctx.scale(atlama.olcek, atlama.olcek);
    oyuncuCiz(ctx, game.player.charKey, game.player.costumeIdx, 0, 0, 70, game.player.facing, 0, 0, 0, game.player.gun, !!game.player.bakisSol, game.player.aci3d, "ben", null, false, true);
    ctx.restore();
  }
  else if ((game.evPerde || (game._aracIci && !(typeof aracOyuncuGorunur === "function" && aracOyuncuGorunur()))) && !game.player.dead) { /* EV: içeride arıyor; ARC1: tankın içinde. Oyuncu çizilmez */ }
  else if (typeof caliSiluetMi === "function" && caliSiluetMi(game.player)) caliSiluetCiz(ctx, game.player.x, game.player.y, (c) => oyuncuCiz(c, game.player.charKey, game.player.costumeIdx, game.player.x, game.player.y, 70, game.player.facing, game.player.walkTimer || 0, 0, 0, "", !!game.player.bakisSol, game.player.aci3d, "ben", null, false, true)); // CIM1: çimde silüet (normal çizim, silahsız)
  else if (game.player.gizli && !game.player.dead) gizliCiz(ctx); // çalıda yalnız gözler (cali.js)
  else if (!blink) {
    const isInvisible = (game.player.invisibleUntil || 0) > performance.now();
    const wp = game.player.walkTimer || 0;
    // Spectator iken silah indirilmiş kalsın
    const ar = game.player.dead ? 0 : (game.player.aimRaise || 0);
    const rc = game.player.dead ? 0 : (game.player.shootRecoil || 0);
    const aktifGuc = typeof getActivePower === "function" ? getActivePower() : null;
    const ozel3d = binici ? binici.poz : (aktifGuc && aktifGuc.type === "fanatik") ? "tekme" // SUR1: sürücü oturur (Fanatik tekmesinden önce)
      : ((game.player.sevincUntil || 0) > performance.now() ? "sevinc" : null);
    if (game.player.dead) {
      hayaletOyuncuCiz(ctx, game.player.charKey, game.player.costumeIdx, game.player.x, game.player.y, 0.5);
    } else if (isInvisible) {
      if (typeof aeGorunmezParilti === "function") aeGorunmezParilti(ctx, game.player, performance.now());
      ctx.save();
      ctx.globalAlpha = typeof aeGorunmezAlfa === "function" ? aeGorunmezAlfa(performance.now()) : 0.4;
      oyuncuCiz(ctx, game.player.charKey, game.player.costumeIdx, game.player.x, game.player.y, 70 * binOlcek, game.player.facing, wp, ar, rc, game.player.gun, !!game.player.bakisSol, game.player.aci3d, "ben", ozel3d); // SUR2: sürücü ölçeği
      ctx.restore();
    } else {
      oyuncuCiz(ctx, game.player.charKey, game.player.costumeIdx, game.player.x, game.player.y, 70 * binOlcek, game.player.facing, wp, ar, rc, game.player.gun, !!game.player.bakisSol, game.player.aci3d, "ben", ozel3d); // SUR2: sürücü ölçeği
    }
  }
  if (portalaGirer) ctx.restore();
  if (kykS) ctx.restore();
  kayikOnCiz(ctx, "ben"); // KYK1: ön borda ayakları örter
  if (yuk) ctx.restore();
  if (typeof caliOnCiz === "function") caliOnCiz(ctx); // CIM1: çimin ön yaprakları silüetin önünde
  // NARA2: baş üstü balon kaldırıldı; karakter sözleri sol kenar şeridinde (nara.js)
  if (batma) ctx.restore();
  dususCiz(ctx);
  petCiz(ctx, true); // kuş oyuncunun üstünde uçar (pet.js)
  uzakPetleriCiz(ctx, true);

  // ZEM3A: oyuncunun önünde kalan yüksek nesneler (duvar/obje, yolculuk süsü, tema parçası, yuva) oyuncudan sonra
  if (_mg) magaraIcOnCiz(ctx); // MGR1: avcının önündeki mağara kayaları
  if (!_mg) { // MGR1 (girinti değişmedi)
  if (typeof magaraDisCiz === "function") magaraDisCiz(ctx, "on"); // MGR1: avcı mağara ağzının arkasındayken
  if (typeof ulkeOlaylariCiz === "function") ulkeOlaylariCiz(ctx, "on-alt"); // OLY5
  engelleriCiz(ctx, "on");
  if (typeof yolculukDonatilariCiz === "function") yolculukDonatilariCiz(ctx, "on");
  if (typeof ulkeDonatiCiz === "function") ulkeDonatiCiz(ctx, "on");
  if (typeof bsKatmanCiz === "function") bsKatmanCiz(ctx, "on"); // BSK1: avcının önündeki sembol/3B obje (örterse solar)
  if (typeof sandiklariCiz === "function") sandiklariCiz(ctx, "on");
  if (typeof yolculukTemaParcalariCiz === "function") yolculukTemaParcalariCiz(ctx, "on");
  if (typeof yolculukYuvalariCiz === "function") yolculukYuvalariCiz(ctx, "on");
  if (typeof yuvaCanlilariCiz === "function") yuvaCanlilariCiz(ctx, "on"); // YUV1: yuva yarasaları her şeyin üstünde
  if (typeof hayvanlariCiz === "function") hayvanlariCiz(ctx, "on"); // HAY1: havalanan kuşlar
  if (typeof ulkeOlaylariCiz === "function") ulkeOlaylariCiz(ctx, "on"); // OLY1
  if (typeof yapiEtiketleriCiz === "function") yapiEtiketleriCiz(ctx, performance.now()); // YAP-P: ünlü yapının "ad · şehir" etiketi
  } // MGR1

  // Parçacıklar
  for (const p of game.particles) {
    ctx.save();
    if (p.text) {
      ctx.fillStyle = p.color;
      ctx.font = "800 14px Nunito, \"Baloo Bhaijaan 2\", sans-serif";
      ctx.textAlign = "center";
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillText(p.text, p.x, p.y);
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life * 1.5);
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.restore();
  }
  if (typeof aePuanlariCiz === "function") aePuanlariCiz(ctx, performance.now()); // uçan hasar/ödül sayıları (AKI1)
  if (!_mg) havaCiz(ctx); // yarasalar, fırtına bulutu ve şimşek (hava.js)
  if (typeof gec1DunyaCiz === "function") gec1DunyaCiz(ctx, performance.now()); // portal + konfeti (GEC1)
  if (!_mg && typeof aracUstCiz === "function") aracUstCiz(ctx); // ARC1: tank dumanı, ateşi, infilak, enkaz, kabuklar, dayanım çubuğu
  if (!_mg && typeof balonUstCiz === "function") balonUstCiz(ctx); // BAL1: balon, sepet, pervane, düşen bombalar; BAL4: karakterlerin ve araçların üstünde
  if (!_mg && typeof tavaUstCiz === "function") tavaUstCiz(ctx); // TAV1

  ctx.restore();
  // ZEM3B: oyuncu çevresinde ekran uzayında yumuşak ışık halkası (dünyanın üstünde, HUD'un altında)
  if (typeof isikHalkasiCiz === "function" && game.player) {
    isikHalkasiCiz(ctx, game.player.x - game.camera.x + sars.x, game.player.y - game.camera.y + sars.y);
  }
  if (typeof aeUcuslarCiz === "function") aeUcuslarCiz(ctx, performance.now()); // HUD'a para uçuşu (AKI1)
  if (!_mg && typeof yon1Ciz === "function") yon1Ciz(ctx); // YON1: kenar oku + göz atan hayalet
  if (!_mg && typeof magaraKenarCiz === "function") magaraKenarCiz(ctx); // MGR7: ekran dışındaki mağara ağzının kenar işareti
  if (typeof gec1EkranCiz === "function") gec1EkranCiz(ctx, performance.now()); // iris/soluk perde + başlık kartı
  if (typeof aeEkranEfektleriCiz === "function") aeEkranEfektleriCiz(ctx, performance.now());
  havaParlamaCiz(ctx); // şimşeğin ekran parlaması
  if (typeof evPerdeCiz === "function") evPerdeCiz(ctx); // EV (ev işi, sandik.js): "İçeride arıyor…" perdesi, HUD üstünde
  if (typeof magaraPerdeCiz === "function") magaraPerdeCiz(ctx); // MGR1: mağaraya giriş/çıkış kararması
}

// Yolculuk çubuğu simgesi: resim yüklüyse arka plan resmi, değilse bugünkü kod simgesi kalır
function ycSimge(el, key) {
  if (!el) return;
  if (typeof gorsel === "function" && gorsel(key)) {
    if (el.dataset.k !== key) {
      el.style.backgroundImage = `url("${gorsel(key).src}")`;
      el.classList.add("yc-resim");
      el.dataset.k = key;
    }
  } else if (el.dataset.k) {
    el.classList.remove("yc-resim");
    el.style.backgroundImage = "";
    delete el.dataset.k;
  }
}

// BAR1: avatar ve kilit rozeti resmi. ycSimge'den ayrı sınıf (yc-foto) kullanır: yol-cubuk-* resimlerinin yedek denetimi
// (.yc-resim sayımı) bu resimlere takılmasın; resim yoksa dataset.k düşer, kod yedeği (baş harf, 🔒) görünür.
function ycFoto(el, key) {
  if (!el) return;
  if (key && typeof gorsel === "function" && gorsel(key)) {
    if (el.dataset.k !== key) { el.style.backgroundImage = `url("${gorsel(key).src}")`; el.classList.add("yc-foto"); el.dataset.k = key; }
  } else if (el.dataset.k) {
    el.classList.remove("yc-foto"); el.style.backgroundImage = ""; delete el.dataset.k;
  }
}

// BAR1: geçit simgesi. Kilitliyse kararır ve üstüne kilit rozeti konur; açılınca rozet kalkar ve kısa "açıldı" animasyonu oynar.
// Durum dataset.kilit ("1" kilitli / "0" açık) içinde tutulur: kareler arasında yalnız değişince DOM'a dokunulur.
function ycKapiGuncelle(cubuk, el, i, acik, sonraki) {
  if (!el || !cubuk) return;
  const onceki = el.dataset.kilit;
  const yeni = acik ? "0" : "1";
  // Rozet kapının çocuğu değil kardeşidir: kapının kararma süzgeci rozetin altın rengini sönükleştirmesin
  let rozet = cubuk.querySelector(`.yc-kilit[data-g="${i}"]`);
  if (onceki !== yeni) {
    el.dataset.kilit = yeni;
    el.classList.toggle("yc-kilitli", !acik);
    if (acik) {
      if (rozet) { rozet.remove(); rozet = null; }
      if (onceki === "1") { // kilitliyken açıldı: pırıltı (yalnız görüntü)
        el.classList.add("yc-acildi");
        setTimeout(() => el.classList.remove("yc-acildi"), 900);
      }
    } else if (!rozet) {
      rozet = document.createElement("b"); rozet.className = "yc-kilit"; rozet.dataset.g = String(i);
      cubuk.appendChild(rozet);
    }
  }
  if (rozet) {
    if (rozet.style.left !== el.style.left) rozet.style.left = el.style.left;
    ycFoto(rozet, "kilit");
    if (!rozet.dataset.k && rozet.textContent !== "🔒") rozet.textContent = "🔒";
    else if (rozet.dataset.k && rozet.textContent) rozet.textContent = "";
    rozet.classList.toggle("yc-sonraki", !!sonraki);
  }
}

// BAR1: çubuktaki oyuncu işareti. Kart resminden yuvarlak kırpma (CSS); resim yoksa avcının renginde daire ve baş harf.
function ycAvatar(el, charKey, ad) {
  const ch = typeof CHARACTERS !== "undefined" && CHARACTERS[charKey];
  ycFoto(el, charKey ? `meshy-${charKey}` : ""); // MSH5: avcının Meshy durağan karesi (kostüm 1)
  if (el.dataset.k) {
    if (el.textContent) el.textContent = "";
    if (el.dataset.bg) { el.style.backgroundColor = ""; delete el.dataset.bg; }
  } else {
    const harf = String((ch && ch.name) || ad || "?").charAt(0).toUpperCase();
    if (el.textContent !== harf) el.textContent = harf;
    const renk = ch && ch.color ? ch.color.body : "";
    if (renk && el.dataset.bg !== renk) { el.style.backgroundColor = renk; el.dataset.bg = renk; }
  }
}

// BAR1: çubukta HER oyuncunun yeri. Kendi oyuncun #yc-nokta (altın çerçeve), öbürleri uid'ye bağlı düğümler; düğümler
// kareler arasında korunur, oyuncu ayrılınca kalkar. Aynı noktada toplananlar yatayda hafifçe kaydırılır.
const ycOyuncuDugumleri = new Map();
let ycOyuncuSayac = 0;
const YC_RENKLER = ["#38bdf8", "#f472b6", "#4ade80", "#a78bfa", "#fb923c"];
function ycOyuncularGuncelle(cubuk, pct) {
  const nokta = document.getElementById("yc-nokta");
  const liste = [];
  if (nokta && game.player) {
    ycAvatar(nokta, game.player.charKey, save && save.playerName);
    nokta.classList.toggle("yc-olu", !!game.player.dead);
    liste.push({ el: nokta, x: pct(game.player.x, game.player.y) });
  }
  const canli = new Set();
  const uzaklar = (typeof online !== "undefined" && online && online.remotePlayers) || {};
  for (const uid of Object.keys(uzaklar)) {
    const rp = uzaklar[uid];
    if (!rp || !Number.isFinite(rp.x)) continue;
    canli.add(uid);
    let el = ycOyuncuDugumleri.get(uid);
    if (!el) {
      el = document.createElement("i"); el.className = "yc-oyuncu";
      el.style.setProperty("--yc-renk", YC_RENKLER[ycOyuncuSayac++ % YC_RENKLER.length]);
      el.dataset.uid = uid;
      cubuk.appendChild(el);
      ycOyuncuDugumleri.set(uid, el);
    }
    ycAvatar(el, rp.charKey, rp.name);
    el.classList.toggle("yc-olu", !!rp.dead);
    liste.push({ el, x: pct(rp.x, rp.y) });
  }
  for (const [uid, el] of ycOyuncuDugumleri) {
    if (!canli.has(uid)) { el.remove(); ycOyuncuDugumleri.delete(uid); }
  }
  // Yakın olanları gruplayıp ortalı kaydır (yüzde cinsinden eşik: çubuğun ~%7'si)
  liste.sort((a, b) => a.x - b.x);
  let bas = 0;
  while (bas < liste.length) {
    let son = bas;
    while (son + 1 < liste.length && liste[son + 1].x - liste[son].x < 7) son++;
    const n = son - bas + 1;
    for (let k = 0; k < n; k++) {
      // DON2: konum %0,2 adımla yazılır (çubukta yarım piksel kadar). %0,01 adımda işaret yürürken her karede kıpırdıyor,
      // HUD her karede yeniden yerleşiyordu; şimdi ancak görünür bir fark olunca yazılır.
      const o = liste[bas + k], kay = ((k - (n - 1) / 2) * 8).toFixed(1) + "px", sol = (Math.round(o.x * 5) / 5).toFixed(1) + "%";
      if (o.el.dataset.kay !== kay) { o.el.style.setProperty("--kay", kay); o.el.dataset.kay = kay; }
      if (o.el.dataset.sol !== sol) { o.el.style.left = sol; o.el.dataset.sol = sol; }
    }
    bas = son + 1;
  }
}

// DON2: HUD metnini yalnız değiştiyse yazar (aynı metni yeniden yazmak da DOM'u kirletir)
function hudYaz(el, deger) {
  if (!el) return;
  const s = String(deger);
  if (el.textContent !== s) el.textContent = s;
}

let _hudUlkeEl = null, _hudUlkeSon = null; // ULK-AD1: HUD ülke adı öğesi ve son yazılan ad (önbellek)
function updateHUD() {
  // Canlar: ChatGPT kalp resmi (dolu) ve aynı resmin sönük hâli (boş; CSS süzgeci, yeni resim yok); resim yoksa emoji yedek
  const canEl = document.getElementById("lives"), canResim = typeof gorsel === "function" && gorsel("kalp");
  const canMax = game.player.maxHp, canDolu = Math.max(0, Math.min(game.player.hp, canMax));
  const hzrBilgi = typeof avciZirhGiyili === "function" && !game.player.dead ? avciZirhGiyili(game.player.charKey) : null; // AZR1: giyili avcı zırhı
  const canAnahtar = `${canResim ? "r" : "e"}|${canDolu}|${canMax}` + (hzrBilgi ? `|z${hzrBilgi.tanim.id}:${hzrBilgi.kalan}` : ""); // AZR1: zırh değişince yeniden kurulur
  if (canEl.dataset.can !== canAnahtar) {
    canEl.dataset.can = canAnahtar;
    canEl.classList.toggle("can-resim", !!canResim);
    if (canResim) {
      canEl.textContent = "";
      for (let i = 0; i < canMax; i++) {
        const k = document.createElement("img");
        k.className = i < canDolu ? "can-kalp" : "can-kalp bos";
        k.src = canResim.src; k.alt = ""; k.draggable = false;
        canEl.appendChild(k);
      }
      canEl.setAttribute("role", "img");
      canEl.setAttribute("aria-label", `${canDolu}/${canMax}` + (hzrBilgi ? ` · 🛡️ ${hzrBilgi.kalan}/${hzrBilgi.azami}` : "")); // AZR1
    } else {
      let lives = "";
      for (let i = 0; i < canMax; i++) lives += i < canDolu ? "❤️" : "🖤";
      canEl.textContent = lives;
      canEl.removeAttribute("role"); canEl.removeAttribute("aria-label");
    }
    if (hzrBilgi && typeof avciZirhHudOgesi === "function") canEl.appendChild(avciZirhHudOgesi(hzrBilgi)); // AZR1: kalkan simgesi + dayanım noktaları
  }
  // DON2: sayaçlar yalnız değişince yazılır. Her karede textContent yazmak metin düğümünü yeniliyor, tarayıcı da HUD'un
  // biçim ve yerleşimini her karede baştan hesaplıyordu (kare başına boşa giden ana iş parçacığı süresi).
  hudYaz(document.getElementById("level-num"), game.level);
  { // ULK-AD1: Dünya Turu'nda bölüm etiketinin altında ülke adı (dar ekranda satır kırılır, taşmaz)
    const ad = game.dunyaTuru && typeof turHudUlkeAdi === "function" ? turHudUlkeAdi() : "";
    if (ad !== _hudUlkeSon) {
      let ue = _hudUlkeEl;
      if (!ue) {
        ue = document.getElementById("hud-ulke");
        const lv = document.getElementById("level-num"), kap = lv && lv.parentElement;
        if (!ue && kap) {
          ue = document.createElement("bdi");
          ue.id = "hud-ulke";
          ue.className = "hud-ulke";
          ue.style.cssText = "display:none;font-size:0.78em;line-height:1.15;white-space:normal;overflow-wrap:anywhere;max-width:42vw";
          kap.appendChild(ue);
        }
        _hudUlkeEl = ue || null;
      }
      if (ue) {
        ue.textContent = ad ? "· " + ad : "";
        ue.style.display = ad ? "block" : "none";
        _hudUlkeSon = ad;
      }
    }
  }
  hudYaz(document.getElementById("ghost-count"), game.totalCaught);
  hudYaz(document.getElementById("run-para"), game.runPara);
  if (typeof aeHudKontrol === "function") aeHudKontrol(game); // sayaçlar artınca kısa zıplama

  // Yolculuk çubuğu: harita, geçitler, etkin bölge, oyuncu noktası ve bölgede kalan hayalet
  const yHud = document.getElementById("yolculuk-hud");
  const yolculuk = typeof yolculukAcik === "function" && yolculukAcik();
  if (yHud) {
    yHud.style.display = yolculuk && game._yolculukDuzen ? "flex" : "none";
    if (yolculuk && game._yolculukDuzen) {
      const W = game.worldW || 1;
      const d = game._yolculukDuzen;
      const pct = (x, y) => Math.max(0, Math.min(100, d.egik && y != null ? window.UlkeHarita.ilerleme(x, y) * 100 : (x / W) * 100)); // EGK1: eğik bölmede çubuk, geçilen yolu gösterir
      const kapilar = yHud.querySelectorAll(".yc-kapi");
      let sonrakiKilit = -1;
      for (let i = 0; i < d.zones.length && game.kopruAcik; i++) {
        if (!game.kopruAcik[i] && (!game.player || (d.egik ? hangiBolge(game.player.x, game.player.y) <= i + 1 : d.zones[i].gate.x1 > game.player.x - 4))) { sonrakiKilit = i; break; }
      }
      for (let i = 0; i < kapilar.length && i < d.zones.length; i++) {
        kapilar[i].style.left = (d.egik ? (i + 1) / 7 * 100 : pct(d.zones[i].gate.x1)) + "%";
        const acik = !!(game.kopruAcik && game.kopruAcik[i]);
        ycSimge(kapilar[i], acik ? "yol-cubuk-kopru" : "yol-cubuk-kilit");
        // BAR1: oyuncunun önündeki ilk kilit (sıradaki hedef) ayrıca vurgulanır
        ycKapiGuncelle(document.getElementById("yc-cubuk"), kapilar[i], i, acik, i === sonrakiKilit);
      }
      // Başlangıç simgesi bir kez çubuğa eklenir (mutlak konumlu, çubuğun kutusunu değiştirmez)
      const cubuk = document.getElementById("yc-cubuk");
      let basEl = cubuk && cubuk.querySelector(".yc-bas");
      if (cubuk && !basEl) {
        basEl = document.createElement("i"); basEl.className = "yc-bas";
        cubuk.insertBefore(basEl, document.getElementById("yc-nokta"));
      }
      ycSimge(basEl, "yol-cubuk-baslangic");
      ycSimge(yHud.querySelector(".yc-tac"), "yol-cubuk-boss");
      ycOyuncularGuncelle(cubuk, pct);
      if (typeof magaraCubukGuncelle === "function") magaraCubukGuncelle(cubuk, pct); // MGR7: çubukta mağara ağzının yeri
      const aktif = game.bolge || 1;
      const bolgeEl = document.getElementById("yc-bolge");
      if (bolgeEl) {
        let b = null;
        if (aktif >= 1 && aktif <= 6) b = d.zones[aktif - 1];
        else if (aktif === 7) b = d.arena;
        if (b) {
          bolgeEl.style.display = "block";
          bolgeEl.style.left = (d.egik ? (aktif - 1) / 7 * 100 : pct(b.x0)) + "%";
          bolgeEl.style.width = (d.egik ? 100 / 7 : Math.max(0, pct(b.x1) - pct(b.x0))) + "%";
        } else bolgeEl.style.display = "none";
      }
      const kalanEl = document.getElementById("yc-kalan");
      if (kalanEl) {
        let kalan = 0;
        if (aktif >= 1 && aktif <= 6) {
          kalan = Math.max(0, (game.bolgeKota[aktif] || 0) - (game.bolgeDogan[aktif] || 0));
          if (online.mode && window.AgSunucu && AgSunucu.hayaletKipi && AgSunucu.hayaletKipi()) { // SRV13
            kalan += AgSunucu.bolgeCanli(aktif); // SRV13
            for (const g of game.ghosts) if (!g.sunucu && !g.isBoss && g.bolge === aktif) kalan++; // SRV13
          } else { // SRV13
            for (const g of game.ghosts) if (!g.isBoss && g.bolge === aktif) kalan++; // SRV13
          } // SRV13
        } else {
          for (const g of game.ghosts) if (!g.isBoss) kalan++;
        }
        // Sayaç yapısı bir kez kurulur: <i class="yc-hayalet">👻</i> <span id="yc-kalan-sayi">N</span>
        let hayEl = kalanEl.querySelector(".yc-hayalet");
        let sayiEl = kalanEl.querySelector("#yc-kalan-sayi");
        if (!hayEl || !sayiEl) {
          kalanEl.textContent = "";
          hayEl = document.createElement("i"); hayEl.className = "yc-hayalet"; hayEl.textContent = "👻";
          sayiEl = document.createElement("span"); sayiEl.id = "yc-kalan-sayi";
          kalanEl.appendChild(hayEl);
          kalanEl.appendChild(document.createTextNode(" "));
          kalanEl.appendChild(sayiEl);
        }
        ycSimge(hayEl, "yol-cubuk-hayalet");
        if (sayiEl.dataset.v !== String(kalan)) { sayiEl.textContent = kalan; sayiEl.dataset.v = String(kalan); }
      }
    }
  }

  // Boss durumu: innerHTML yalnız durum/yazı değişince kurulur (resim düğümü kareler arasında korunur)
  const bossEl = document.getElementById("boss-status");
  if (bossEl) {
    bossEl.style.display = yolculuk ? "none" : "";
    let metin, sinif;
    if (game.bossDefeated) {
      const remain = game.ghosts.length;
      metin = remain > 0 ? t("🧹 Kalan: {n}", { n: remain }) : t("✓ Bölüm temiz!");
      sinif = "boss-status boss-cleared";
    } else if (game.bossSpawnTimer > 0) {
      metin = t("⏳ Boss: {n}s", { n: Math.ceil(game.bossSpawnTimer) });
      sinif = "boss-status";
    } else {
      metin = t("👑 BOSS!");
      sinif = "boss-status boss-active";
    }
    if (bossEl.className !== sinif) bossEl.className = sinif; // DON2: aynı sınıfı her karede yazmak biçimi kirletir
    const imgeVar = !game.bossDefeated && !(game.bossSpawnTimer > 0)
      && typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI["ui-boss"];
    if (imgeVar) {
      const imza = "boss|" + metin;
      if (bossEl.dataset.hudDurum !== imza) {
        bossEl.innerHTML = uiSimgeHTML("ui-boss", "👑", "BOSS") + " " + metin.replace(/^👑\s*/, "");
        bossEl.dataset.hudDurum = imza;
      }
    } else {
      const imza = "metin|" + metin;
      if (bossEl.dataset.hudDurum !== imza) {
        bossEl.textContent = metin;
        bossEl.dataset.hudDurum = imza;
      }
    }
  }

  // Aktif güç simgeleri (BUF1)
  bufGuncelle(getActivePower());
}

// ====== DURAKLAT / ÇIK ======
// Duraklatmada geçen gerçek süreyi mutlak zaman alanlarına ekler (oyun saati değil, küçük yama).
// Gelecekteki *Until alanları, oyuncu gücünün expires'ı ve hayaletlerin nextShot'ı kaydırılır.
function oyunSaatiniKaydir(ms) {
  if (!(ms > 0)) return;
  const simdi = performance.now();
  const kaydir = (o) => {
    if (!o) return;
    for (const k in o) {
      if (!k.endsWith("Until")) continue;
      if (typeof o[k] === "number" && o[k] > simdi) o[k] += ms;
    }
  };
  if (game.player) {
    kaydir(game.player);
    if (game.player.power && typeof game.player.power.expires === "number" && game.player.power.expires > simdi) game.player.power.expires += ms;
  }
  if (Array.isArray(game.ghosts)) {
    for (const g of game.ghosts) {
      kaydir(g);
      if (typeof g.nextShot === "number" && g.nextShot > simdi) g.nextShot += ms;
    }
  }
  if (game.activePower && typeof game.activePower.expires === "number" && game.activePower.expires > simdi) game.activePower.expires += ms;
  // GZD1: bölüm geçişi damgaları ve ganimet/güç bekleme süreleri de duraklamada erimesin
  const gs = game.gec1;
  if (gs) for (const k in gs) if (k.endsWith("Bas") && typeof gs[k] === "number" && gs[k] > 0) gs[k] += ms;
  if (typeof game.bossGanimetBitis === "number" && game.bossGanimetBitis > simdi) game.bossGanimetBitis += ms;
  if (typeof game.gucBitis === "number" && game.gucBitis > 0) game.gucBitis += ms;
}

// Çevrimiçi oyunda menü oyunu durdurmaz: host dursa herkesin oyunu donardı
function pauseGame() {
  if (!game.running) return;
  const cevrimici = !!online.mode;
  game.paused = !cevrimici;
  game.menude = cevrimici;
  if (!cevrimici) game._duraklamaBas = performance.now(); // tek kişilik: duraklama süresi sayaçlardan düşülür
  document.getElementById("pause-title").textContent = cevrimici ? t("⏸ Menü") : t("⏸ Duraklatıldı");
  const not = document.getElementById("pause-not");
  not.textContent = cevrimici ? t("Çevrimiçi oyun durmaz: hayaletler gelmeye devam eder.") : "";
  not.style.display = cevrimici ? "" : "none";
  const kod = document.getElementById("pause-kod");
  kod.textContent = (cevrimici && online.roomId) ? t("🔑 Oda kodu: {kod}", { kod: online.roomId }) : "";
  kod.style.display = (cevrimici && online.roomId) ? "" : "none";
  const davet = document.getElementById("pause-davet");
  davet.style.display = (cevrimici && online.roomId) ? "" : "none";
  davet.disabled = odaDolu();
  document.getElementById("screen-pause").classList.add("active");
  eskiToastuKapat();
  if (!cevrimici) { muzikDuraklat(true); if (typeof audio !== "undefined" && audio.ortamDurdur) audio.ortamDurdur(); if (typeof aracSesDurdur === "function") aracSesDurdur(); } // DNT-C-5: duraklatmada update çalışmaz; araç motor döngüleri susar (devamda aracSesGuncelle yeniden kurar)
}

function resumeGame() {
  if (game._duraklamaBas) { oyunSaatiniKaydir(performance.now() - game._duraklamaBas); game._duraklamaBas = 0; }
  document.getElementById("screen-pause").classList.remove("active");
  game.paused = false;
  game.menude = false;
  game.lastFrame = performance.now();
  muzikDuraklat(false);
}

function quitToMenu() {
  // DNT-A-4: süren parçalı yükleme (Tekrar Oyna) iptal edilir; yoksa menüye dönüldükten sonra oyun ekranı donuk açılıyordu
  _yukleSayaci++; game._yukle = false; game._istemciBolumYukle = false;
  if (typeof bykSifirla === "function") bykSifirla(); // BYK1: eski oyunun geçiş perdesi kalmasın
  // Odadaysa (oyunda ya da tur sonu ekranında) odadan çık; kazançlar kaydedilir
  if (online.roomId) odadanCik();
  // Tek kişilikte yarıda bırakılan oyunun kazançları kaybolmasın (bölüm bonusu ve rekor değişmez)
  if (game.running && !online.mode) {
    save.para += game.runPara;
    save.elmas += game.runElmas;
    save.zumrut += game.runZumrut;
    game.runPara = 0; game.runElmas = 0; game.runZumrut = 0;
    persistSave();
  }
  if (typeof kolYerdekileriVer === "function") kolYerdekileriVer(); // GZD1: menüye dönerken yerde kalan kart kaybolmasın
  game._duraklamaBas = 0;
  game.running = false;
  if (typeof audio !== "undefined" && audio.ortamDurdur) audio.ortamDurdur(); // GZD1
  game.menude = false;
  turPerdeleriniKapat();
  turMuzigiSondur();
  turDevamKapat();
  if (typeof aracSesDurdur === "function") aracSesDurdur(); // DNT-C-5: oyun döngüsü durur; motor sesi menüde sürmesin
  if (typeof aracHudGizle === "function") aracHudGizle(); // DNT-C-5: araç düğmeleri ve arac-icinde sınıfı kalmasın
  document.getElementById("screen-pause").classList.remove("active");
  document.getElementById("screen-gameover").classList.remove("active");
  const wb = document.getElementById("weapon-bar");
  if (wb) wb.innerHTML = "";
  hostBeklemeGostergesi(0);
  goToMenu();
}

// Arka plana geçince tek kişilik oyun duraklatılır; dönüşte sayaçlar duraklama süresi kadar kaydırılır.
// Çevrimiçi oyun duraklatılmaz (diğerleri oynamaya devam eder).
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (game.running && !game.paused && !online.mode) pauseGame();
    hostuDevret(); // arka planda durum yazılamaz: hostluk kalan en eski oyuncuya geçer
  } else if (game._duraklamaBas) {
    oyunSaatiniKaydir(performance.now() - game._duraklamaBas);
    game._duraklamaBas = game.paused ? performance.now() : 0; // duraklatma ekranı açık kaldıysa süre yeniden sayılır
  }
});

// ====== OYUN BİTTİ ======
function endGame(won) {
  oyunSonu(won, false);
}

// Oyun sonu ödülleri (3.20.0): dört sayı 0'dan değerine ~0.8 sn'de sayılır. Az hareket tercihinde
// doğrudan son değer yazılır. Değerler yalnız gösterilir; kazanç hesabı ve kaydı değişmez.
let _odulSayacRaf = 0;
function odulSayaclariGoster(degerler) {
  const hedefler = [
    [document.getElementById("final-ghosts"), degerler.hayalet],
    [document.getElementById("final-para"), degerler.para],
    [document.getElementById("final-elmas"), degerler.elmas],
    [document.getElementById("final-zumrut"), degerler.zumrut],
  ];
  // Son değer data-son'da durur: reklam ödülü (reklam.js) ve sınamalar sayaç sürerken de doğru değeri okur
  for (const [el, hedef] of hedefler) if (el) el.dataset.son = String(hedef || 0);
  const yaz = (k) => { for (const [el, hedef] of hedefler) if (el) el.textContent = Math.round((hedef || 0) * k); };
  if (_odulSayacRaf) { cancelAnimationFrame(_odulSayacRaf); _odulSayacRaf = 0; }
  const azHareket = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (azHareket) { yaz(1); return; }
  const sure = 800, baslangic = performance.now();
  yaz(0);
  const adim = (an) => {
    const k = Math.min(1, (an - baslangic) / sure);
    yaz(k);
    if (k < 1) _odulSayacRaf = requestAnimationFrame(adim); else _odulSayacRaf = 0;
  };
  _odulSayacRaf = requestAnimationFrame(adim);
}

// Sayaç sürüyorsa durdurur ve dört ödülü son değerleriyle yazar (reklam ödülü eklemeden önce çağırır)
function odulSayaclariniBitir() {
  if (_odulSayacRaf) { cancelAnimationFrame(_odulSayacRaf); _odulSayacRaf = 0; }
  for (const id of ["final-ghosts", "final-para", "final-elmas", "final-zumrut"]) {
    const el = document.getElementById(id);
    if (el && el.dataset.son !== undefined) el.textContent = el.dataset.son;
  }
}

// Tek kişilik oyunun sonu ya da çevrimiçi turun sonu (turSonu): kazançlar kaydedilir, sonuç ekranı açılır.
// reklamsiz: arkadaşın davetiyle odaya geçerken (arkadaslar.js davetiKabulEt) oyun sonu reklamı gösterilmez
// siralama: çevrimiçi turun sıralaması (turSiralamasi); birinci kupa kazanır
function oyunSonu(won, cevrimici, reklamsiz = false, siralama = null) {
  if (typeof dugmeDuzenAcikMi === "function" && dugmeDuzenAcikMi() && typeof dugmeDuzenKapat === "function") dugmeDuzenKapat(); // GZD1: düğme düzenleyici sonuç ekranının üstünde kalmasın
  if (typeof kolYerdekileriVer === "function") kolYerdekileriVer(); // KOL2: yerde kalan kartlar kaybolmaz
  game.running = false;
  game.menude = false;
  if (typeof audio !== "undefined" && audio.ortamDurdur) audio.ortamDurdur(); // SES1
  if (typeof aracSesDurdur === "function") aracSesDurdur(); // DNT-C-5: oyun bitince araç sesi susar
  if (typeof aracHudGizle === "function") aracHudGizle(); // DNT-C-5
  turPerdeleriniKapat(); // damga ya da uçak geçişi sırasında biten oyunda perde ekranda kalmasın
  turMuzigiSondur();
  // Dünya Turu skorları Şampiyonlar'a, buluta ve Play Games'e yazılmaz, bölüm rekorunu değiştirmez (spec §3)
  const tur = game.dunyaTuru, turBitti = tur && game.turBitti;

  // Bonus para: geçilen bölüm başına 50. Dünya Turu'nda bu oyunda geçilen ülkeler sayılır (ortadan başlayan oyuncu
  // geçmediği ülkelerin ödülünü almaz; son ülke bitince o da sayılır)
  // (eski sürümlü kurucuyla 52, 53… bölüm oynanabilir: ülke sayısı 51'de sınırlı)
  const gecilen = tur ? Math.max(0, Math.min(game.level, ULKE_SAYISI) - (game.turBaslangic || game.level) + (turBitti ? 1 : 0)) : Math.max(0, game.level - (game.baslangicBolum || 1));
  const completionBonus = gecilen * 50;
  if (typeof mertebeIlerle === "function") mertebeIlerle(gecilen); // MRT1: geçilen bölümler mertebeye sayılır
  const finalPara = game.runPara + completionBonus;

  // Yüksek bölüm rekoru (yeni rekor sevinç anıdır: geçiş reklamı gösterilmez). Ortadan katılan istemci rekor kırmaz.
  const rekorKirilir = game.baslangicBolum === 1;
  const yeniRekor = !tur && rekorKirilir && game.level > save.highestLevel;
  if (yeniRekor) save.highestLevel = game.level;

  save.para += finalPara;
  save.elmas += game.runElmas;
  save.zumrut += game.runZumrut;
  const kupa = cevrimici && kupaKazandimMi(siralama);
  if (kupa) save.kupa = (save.kupa || 0) + 1;
  const birincilik = cevrimici ? birincilikOdulu(siralama, online.roomId, save.birincilik, yerelGun()) : null; // AYR1
  if (birincilik) { save.birincilik = birincilik.kayit; if (birincilik.ver) save.para += BIRINCILIK_ODULU; }
  persistSave();

  // Şampiyon listesine ekle (yerel + buluta). Ortadan katılan istemci kayıtlı seviyeden yukarı yazmaz.
  const entryLevel = rekorKirilir ? game.level : Math.max(1, save.highestLevel || 1);
  const entry = {
    name: save.playerName || t("Avcı"),
    level: entryLevel,
    ghosts: game.totalCaught,
    para: finalPara,
    date: Date.now(),
  };
  let rank = -1;
  if (!tur) {
    rank = addLeaderboardEntry(entry);
    submitOnlineScore(entry); // sessizce buluta yolla, sonucu beklemiyoruz
    pgsOyunBitti(scoreFor(entry), save.highestLevel, game.totalCaught); // Android: Play Games skor + başarımlar
  }
  const rankEl = document.getElementById("gameover-rank");
  if (cevrimici) {
    // Çevrimiçi turda odadaki sıra yazılır. Eskiden yerel Şampiyonlar sırası yazılıyordu: liste aynı adı tek kayıtta
    // tuttuğu için çoğu cihazda sıra 0 çıkıyor, herkese "1. SIRA! Şampiyonsun!" yazıyordu.
    rankEl.textContent = turSiraYazisi(siralama, kupa);
    if (birincilik && birincilik.ver) rankEl.textContent += (rankEl.textContent ? " " : "") + t("🎁 Birincilik ödülü: +{n} 💰", { n: BIRINCILIK_ODULU }); // AYR1
  } else if (rank >= 0) {
    if (rank === 0) rankEl.textContent = t("🥇 1. SIRA! Şampiyonsun!");
    else if (rank === 1) rankEl.textContent = t("🥈 2. sıraya girdin!");
    else if (rank === 2) rankEl.textContent = t("🥉 3. sıraya girdin!");
    else rankEl.textContent = t("🏆 Şampiyonlar listesinde {n}. sıradasın!", { n: rank + 1 });
  } else {
    rankEl.textContent = "";
  }

  turSiralamasiniGoster(cevrimici ? siralama : null);
  document.getElementById("gameover-title").textContent = cevrimici ? t("🏁 Tur bitti!") : turBitti ? t("🌍 Dünya turu tamamlandı!")
    : won ? t("🌟 Harika!") : t("👻 Yakalandın!");
  // Oyun sonu resmi: rekor > zafer > yenilgi. Resim listede yoksa başlık emojisi olduğu gibi kalır.
  const benSira = cevrimici && siralama ? siralama.find((s) => s.ben) : null;
  const birinci = !!(benSira && benSira.sira === 1);
  const goKey = yeniRekor ? "ui-rekor" : (won || turBitti || birinci) ? "ui-zafer" : "ui-yenilgi";
  const goResim = document.getElementById("gameover-resim");
  if (goResim) {
    const goImg = typeof GORSEL_LISTESI === "object" && GORSEL_LISTESI && GORSEL_LISTESI[goKey] && typeof gorsel === "function" ? gorsel(goKey) : null; // yüklü resmin adresi (paketli denemede de çalışır)
    if (goImg) {
      goResim.innerHTML = `<img src="${goImg.src}" alt="" draggable="false">`;
      goResim.hidden = false;
    } else { goResim.innerHTML = ""; goResim.hidden = true; }
  }
  odulSayaclariGoster({ hayalet: game.totalCaught, para: finalPara, elmas: game.runElmas, zumrut: game.runZumrut });
  // Kazançlar kaydedildi: odadan çıkarken (flushOnlineRewards) ikinci kez eklenmesin
  game.runPara = 0; game.runElmas = 0; game.runZumrut = 0;
  // Çevrimiçi turdan sonra "Tekrar Oyna" tek kişilik oyun açardı: yerine lobiye dönülür
  document.getElementById("btn-tekrar").style.display = cevrimici ? "none" : "";
  document.getElementById("btn-lobiye-don").style.display = cevrimici ? "" : "none";
  document.getElementById("screen-gameover").classList.add("active");
  if (won) audio.win(); else audio.lose();
  if (!reklamsiz) reklamOyunBitti({ cevrimici, sureSn: game.oynananSure || 0, kutlama: !cevrimici && (yeniRekor || turBitti), para: finalPara });
  else { reklam.oyunPara = 0; odulDugmesiniGuncelle(); } // önceki oyunun 2× parası bu ekranda sunulmasın
}

// ====== BAŞLAT ======
function init() {
  // Ses ayarlarını save'den uygula
  audio.enabled = save.soundEnabled !== false;
  audio.volumes = Object.assign({ ghost: 1, fire: 1, sfx: 1, muzik: 0.6 }, save.volumes || {});
  refreshSoundButtons();
  refreshSoundSliders();
  uc3dUygula(); // GL4: 3D her zaman açık
  // Firebase + auth state listener; oturum yoksa (ilk açılış, Google'dan çıkış, hesap silme) anonim giriş
  try {
    const auth = fbAuth();
    if (auth) {
      auth.onAuthStateChanged((u) => {
        refreshAccountScreen();
        if (!u) fbKullanici();
        // Arkadaşlar (arkadaslar.js): istek, davet ve çevrimiçi durum dinleyicileri bu kimlikle kurulur
        if (u) sosyalBaslat(); else sosyalDurdur();
        if (typeof BulutKayit !== "undefined") BulutKayit.oturumDegisti(u); // ESL1
      });
    }
    // Google Auth plugin'i arka planda hazırla (native)
    initGoogleAuth().catch(() => {});
  } catch (_) {}
  // AdMob (yalnız Android uygulamasında; web'de eklenti yok)
  reklamBaslat();
  drawGreeter();
  menuSimgeleriniUygula(); // dilUygula sonrası: resmi olan menü simgeleri emojinin yerine geçer
  odulSandigiKur(); // oyun sonu ödül sandığı (bir kez)
  menuDekoruKur(); // ana menü süsü (emblem, kaide, dekoratif katmanlar)
  if (typeof kasabaKur === "function") kasabaKur(); // KSB1: menü düğmeleri kasaba yapılarına dönüşür
  ekranGorselleriKur(); // dükkân/karakter/hesap ve çevrimiçi ekranlarının arka planı, joystick resimleri
  // Hoşgeldin ekranında ismi varsa göster
  if (save.playerName) {
    const hg = document.getElementById("welcome-text"), hgAnahtar = "Merhaba <b>{ad}</b>! Ben <b>Kinkin</b>, hadi hayalet avına!";
    hg.setAttribute("data-i18n-html", hgAnahtar); hg.setAttribute("data-i18n-ad", escapeHtml(save.playerName)); // dil değişince adla yeniden çevrilir
    hg.innerHTML = t(hgAnahtar, { ad: escapeHtml(save.playerName) });
  }
  // İsim ekranında Enter ile gönder
  const nameInput = document.getElementById("name-input");
  if (nameInput) {
    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submitName();
    });
  }
  // Tüm butonlarda tıklama sesi + ilk etkileşimde audio başlat
  document.addEventListener("click", (e) => {
    audio.init();
    const btn = e.target.closest("button");
    if (btn) audio.click();
    if (typeof menuMuzigiDenetle === "function") setTimeout(menuMuzigiDenetle, 0); // MNM1: ses bağlamı ilk dokunuşta açılır
  }, true);
  document.addEventListener("touchstart", () => { audio.init(); }, { once: true, passive: true });
  // Çift dokunmayla zoom engelle
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("touchmove", (e) => {
    if (e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  // BSL1: BAŞLA'ya oyun hazır olmadan dokunulduysa (index.html baslaTikla) şimdi bir kez devam et
  if (window.__baslaBekliyor) {
    window.__baslaBekliyor = false;
    welcomeContinue();
  }
}

// ====== GOOGLE SIGN-IN ======
const GOOGLE_WEB_CLIENT_ID = "247289107945-6lbcnt8bvn0u1cqi4dgod63coo0g9218.apps.googleusercontent.com";

function googleAuthPlugin() {
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.GoogleAuth) {
    return window.Capacitor.Plugins.GoogleAuth;
  }
  return null;
}

let _googleAuthInited = false;
async function initGoogleAuth() {
  if (_googleAuthInited) return true;
  const ga = googleAuthPlugin();
  if (!ga) return false;
  try {
    await ga.initialize({
      clientId: GOOGLE_WEB_CLIENT_ID,
      scopes: ["profile", "email"],
      grantOfflineAccess: false,
    });
    _googleAuthInited = true;
    return true;
  } catch (e) {
    console.error("GoogleAuth.initialize", e);
    return false;
  }
}

// GWB1 (kullanıcı, 6 Aralık 2026: "sitede google ile giriş mümkün olamaz mı?"): web sitesinde (oyundar.net) Capacitor GoogleAuth
// eklentisi yok; giriş Firebase Auth açılır penceresiyle yapılır. Anonim hesap Google'a yükseltilir (uid korunur), Google hesabı
// zaten kullanılmışsa o hesaba geçilir (Android yolu ile aynı). Alan adı Firebase > Authentication > Settings > Authorized
// domains listesinde olmalı; yoksa "auth/unauthorized-domain" döner ve kullanıcıya açık bir ileti gösterilir.
async function googleWebGiris() {
  const auth = fbAuth();
  if (!auth || !firebase.auth.GoogleAuthProvider) { showToast(t("Firebase Auth SDK yok")); return null; }
  const saglayici = new firebase.auth.GoogleAuthProvider();
  saglayici.addScope("profile"); saglayici.addScope("email");
  await authIlkDurum(auth);
  const simdiki = auth.currentUser;
  if (simdiki && simdiki.isAnonymous) {
    try { return (await simdiki.linkWithPopup(saglayici)).user; }
    catch (e) {
      if (!e || e.code !== "auth/credential-already-in-use" || !e.credential) throw e;
      return (await auth.signInWithCredential(e.credential)).user; // bu Google hesabının yedeği o hesapta (accounts_google/{uid})
    }
  }
  return (await auth.signInWithPopup(saglayici)).user;
}
function googleWebHataIletisi(e) {
  const k = e && e.code;
  if (k === "auth/popup-closed-by-user" || k === "auth/cancelled-popup-request" || k === "auth/user-cancelled") return t("Google girişi iptal");
  if (k === "auth/popup-blocked") return t("Tarayıcı giriş penceresini engelledi; açılır pencerelere izin verip yeniden dene");
  if (k === "auth/unauthorized-domain" || k === "auth/operation-not-allowed") return t("Google ile giriş bu sitede henüz açık değil");
  return t("Google girişi hatası: {hata}", { hata: (e && e.message) || e });
}

async function signInWithGoogle() {
  try {
    const ok = await initGoogleAuth();
    if (!ok) {
      if (googleAuthPlugin()) { showToast(t("Google giriş bu cihazda kullanılamıyor")); return; }
      let u = null;
      try { u = await googleWebGiris(); }
      catch (e) { if (typeof oyunKaydi !== "undefined") oyunKaydi.yaz("hata", "Google web girişi: " + ((e && e.code) || (e && e.message) || e)); showToast(googleWebHataIletisi(e)); return; }
      if (u) { showToast(t("✅ Hoş geldin, {ad}", { ad: googleAdi(u) || googleEpostasi(u) })); refreshAccountScreen(); }
      return;
    }
    const ga = googleAuthPlugin();
    const guser = await ga.signIn();
    if (!guser || !guser.authentication || !guser.authentication.idToken) {
      showToast(t("Google girişi iptal"));
      return;
    }
    // Firebase Auth ile credential dönüştür
    const auth = fbAuth();
    if (!auth) { showToast(t("Firebase Auth SDK yok")); return; }
    const credential = firebase.auth.GoogleAuthProvider.credential(guser.authentication.idToken);
    await authIlkDurum(auth);
    const simdiki = auth.currentUser;
    let u;
    if (simdiki && simdiki.isAnonymous) {
      // Anonim hesabı Google'a yükselt: uid aynı kalır, oda/kodlu yedek/skor sahipliği korunur
      try {
        u = (await simdiki.linkWithCredential(credential)).user;
      } catch (e) {
        if (!e || e.code !== "auth/credential-already-in-use") throw e;
        // Bu Google hesabı daha önce kullanılmış (eski sürüm ya da başka cihaz): o hesaba geç,
        // accounts_google/{uid} yedeği oradadır
        u = (await auth.signInWithCredential(e.credential || credential)).user;
      }
    } else {
      u = (await auth.signInWithCredential(credential)).user;
    }
    if (u) {
      showToast(t("✅ Hoş geldin, {ad}", { ad: googleAdi(u) || googleEpostasi(u) }));
      refreshAccountScreen();
    }
  } catch (e) {
    console.error("signInWithGoogle", e);
    showToast(t("Google girişi hatası: {hata}", { hata: (e && e.message) || e }));
  }
}

async function signOutGoogle() {
  try {
    const ga = googleAuthPlugin();
    if (ga) { try { await ga.signOut(); } catch (_) {} }
    if (firebase && firebase.auth) { try { await firebase.auth().signOut(); } catch (_) {} }
    showToast(t("✓ Çıkış yapıldı"));
    refreshAccountScreen();
  } catch (e) { console.error("signOutGoogle", e); }
}

// Hesap silme (Google Play kuralı): Google bulut yedeği, kodlu yedek ve Firebase hesabı silinir.
async function deleteAccountGoogle() {
  const u = currentFirebaseUser();
  if (!u) { showToast(t("Önce Google ile giriş yap")); return; }
  if (!await oyunOnay(t("Google hesabına bağlı bulut yedeğin ve oyundaki hesabın kalıcı olarak silinecek.\nBu cihazdaki ilerleme kalır. Devam edilsin mi?"))) return;
  // Önce arkadaşlık verisi (arkadaslar.js): hesap silinince bu kayıtları kimse silemez. Silinemezse hesap da silinmez;
  // kurallar yayınlanmamışsa ("izin") arkadaşlık verisi hiç yazılamamıştır
  if (!(await arkadaslikVerisiniSil()) && sosyal.hata !== "izin") { showToast(t("⚠ Bağlanılamadı, yeniden dene")); return; }
  await rtdb.remove(`accounts_google/${u.uid}`);
  if (save.accountCode) {
    await rtdb.remove(`accounts/${save.accountCode.replace("-", "_")}`);
    save.accountCode = "";
    persistSave();
  }
  let tamam = true;
  try { await u.delete(); } catch (e) { tamam = false; console.error("deleteAccountGoogle", e); }
  const ga = googleAuthPlugin();
  if (ga) { try { await ga.signOut(); } catch (_) {} }
  // Silinen kullanıcı zaten çıkmış olur; ardından yeni anonim oturum açılır (init › onAuthStateChanged)
  if (!tamam) { try { await firebase.auth().signOut(); } catch (_) {} }
  showToast(tamam ? t("🗑 Hesabın silindi") : t("🗑 Yedeğin silindi; hesabı silmek için yeniden giriş yapıp tekrar dene"));
  refreshAccountScreen();
}

// Google ile girmiş Firebase kullanıcısı; anonim oturum sayılmaz
function currentFirebaseUser() {
  try {
    const u = firebase.auth().currentUser;
    return u && !u.isAnonymous ? u : null;
  } catch (_) { return null; }
}

// Anonimden yükseltilen hesapta ad/e-posta üst düzeyde boş kalabilir; Google sağlayıcı kaydına bakılır
function googleAdi(u) {
  const g = (u.providerData || []).find((p) => p && p.providerId === "google.com") || {};
  return u.displayName || g.displayName || "";
}
function googleEpostasi(u) {
  const g = (u.providerData || []).find((p) => p && p.providerId === "google.com") || {};
  return u.email || g.email || "";
}

async function backupAccountGoogle() {
  const u = currentFirebaseUser();
  if (!u) { showToast(t("Önce Google ile giriş yap")); return; }
  if (!save.playerName) { showToast(t("Önce avcı adını ayarla")); return; }
  const payload = {
    name: save.playerName,
    googleName: googleAdi(u),
    googleEmail: googleEpostasi(u),
    save: JSON.stringify(save),
    updatedAt: Date.now(),
  };
  const ok = await rtdb.put(`accounts_google/${u.uid}`, payload);
  if (ok) { showToast(t("✅ Bulut yedeği güncellendi")); if (typeof BulutKayit !== "undefined") BulutKayit.isaretle(u.uid, payload.updatedAt); }
  else showToast(t("❌ Yedekleme başarısız"));
  refreshAccountScreen();
}

async function restoreAccountGoogle() {
  const u = currentFirebaseUser();
  if (!u) { showToast(t("Önce Google ile giriş yap")); return; }
  showToast(t("📥 İndiriliyor..."));
  const data = await rtdb.get(`accounts_google/${u.uid}`);
  if (!data || !data.save) { showToast(t("Bu Google hesabı için yedek yok")); return; }
  const who = data.name || googleAdi(u) || "?";
  if (!await oyunOnay(t("Bu cihazdaki ilerleme silinip \"{ad}\" hesabıyla değiştirilecek.\nDevam edilsin mi?", { ad: who }))) return;
  try {
    const parsed = JSON.parse(data.save);
    const cihaz = {}; for (const k of (typeof BulutKayit !== "undefined" ? BulutKayit.CIHAZ_ALANLARI : [])) if (k !== "guncellenme" && save[k] !== undefined) cihaz[k] = save[k];
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, parsed, cihaz);
    persistSave();
    Object.assign(save, loadSave()); // eski yedekte olmayan karakter/silah alanlarını tamamla
    dengeGocuUygula(); // eski yedek: DNG2 hız iadesi
    audio.enabled = save.soundEnabled !== false;
    audio.volumes = Object.assign({ ghost: 1, fire: 1, sfx: 1, muzik: 0.6 }, save.volumes || {});
    refreshSoundButtons();
    refreshSoundSliders();
    if (typeof BulutKayit !== "undefined") BulutKayit.isaretle(u.uid, Number(data.updatedAt) || Date.now()); // ESL1
    showToast(t("✅ Geri yüklendi: {ad}", { ad: who }));
    goToMenu();
  } catch (e) {
    showToast(t("❌ Veri bozuk"));
  }
}

// ====== HESAP YEDEKLEME ======
function genAccountCode() {
  // Karıştırılabilir karakterler yok (0/O, 1/I/L)
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code.slice(0, 3) + "-" + code.slice(3); // "ABC-D23"
}

function getOrCreateAccountCode() {
  if (!save.accountCode) {
    save.accountCode = genAccountCode();
    persistSave();
  }
  return save.accountCode;
}

function openAccount() {
  refreshAccountScreen();
  showScreen("screen-account");
}

function refreshAccountScreen() {
  const codeEl = document.getElementById("account-code");
  const code = save.accountCode || "—";
  if (codeEl) codeEl.textContent = code;
  const nameEl = document.getElementById("account-player");
  if (nameEl) nameEl.textContent = save.playerName || "—";
  const statsEl = document.getElementById("account-stats");
  if (statsEl) {
    statsEl.innerHTML =
      `💰 ${save.para || 0} &nbsp; 💎 ${save.elmas || 0} &nbsp; 💚 ${save.zumrut || 0} &nbsp; ⭐ ${t("En yüksek bölüm: {n}", { n: save.highestLevel || 1 })}`;
  }
  // Google sign-in durumu
  const u = currentFirebaseUser();
  const signedInPane  = document.getElementById("google-signed-in");
  const signedOutPane = document.getElementById("google-signed-out");
  const gNameEl  = document.getElementById("google-display-name");
  const gEmailEl = document.getElementById("google-email");
  if (u) {
    if (signedInPane)  signedInPane.style.display  = "";
    if (signedOutPane) signedOutPane.style.display = "none";
    if (gNameEl)  gNameEl.textContent  = googleAdi(u);
    if (gEmailEl) gEmailEl.textContent = googleEpostasi(u);
  } else {
    if (signedInPane)  signedInPane.style.display  = "none";
    if (signedOutPane) signedOutPane.style.display = "";
  }
  if (typeof BulutKayit !== "undefined") BulutKayit.durumGuncelle(); // ESL1
}

async function backupAccount() {
  if (!save.playerName) {
    showToast(t("Önce avcı adını ayarla"));
    return;
  }
  const u = await fbKullaniciBekle(10000);
  if (!u) { showToast(t("❌ Yedekleme başarısız (internet?)")); return; }
  const uid = u.uid;
  let ok = await kodluYedekYaz(uid);
  if (!ok) {
    // Kodun sahibi başka bir kullanıcı (kod başka cihazdan geri yüklendi ya da Google hesabı değişti):
    // o yedeğin üzerine yalnız sahibi yazabilir, bu cihaz yeni bir kod alır
    const mevcut = await rtdb.get(`accounts/${save.accountCode.replace("-", "_")}`);
    if (mevcut && mevcut.ownerUid && mevcut.ownerUid !== uid) {
      save.accountCode = genAccountCode();
      persistSave();
      if (await kodluYedekYaz(uid)) {
        showToast(t("✅ Yedeklendi — bu cihazın yeni kodu: {kod}", { kod: save.accountCode }));
        refreshAccountScreen();
        return;
      }
    }
  }
  if (ok) {
    showToast(t("✅ Yedeklendi"));
    refreshAccountScreen();
  } else {
    showToast(t("❌ Yedekleme başarısız (internet?)"));
  }
}

// accounts/{kod}: ownerUid = auth.uid (zorunlu; sahipsiz kaydı ilk yedekleyen sahiplenir)
function kodluYedekYaz(uid) {
  const key = getOrCreateAccountCode().replace("-", "_");
  return rtdb.put(`accounts/${key}`, {
    name: save.playerName,
    save: JSON.stringify(save),
    updatedAt: Date.now(),
    ownerUid: uid,
  });
}

async function restoreAccount() {
  const inp = document.getElementById("restore-code-input");
  let raw = ((inp && inp.value) || "").trim().toUpperCase();
  if (!raw) { showToast(t("Hesap kodunu yaz")); return; }
  raw = raw.replace(/[^A-Z0-9]/g, "");
  if (raw.length !== 6) { showToast(t("Kod 6 karakter olmalı")); return; }
  const key = raw.slice(0, 3) + "_" + raw.slice(3);
  const display = raw.slice(0, 3) + "-" + raw.slice(3);
  showToast(t("📥 İndiriliyor..."));
  const data = await rtdb.get(`accounts/${key}`);
  if (!data || !data.save) { showToast(t("❌ Hesap bulunamadı")); return; }
  const who = data.name || "?";
  if (!await oyunOnay(t("Bu cihazdaki ilerleme silinip \"{ad}\" hesabıyla değiştirilecek.\nDevam edilsin mi?", { ad: who }))) return;
  try {
    const parsed = JSON.parse(data.save);
    // Sıfırdan yükle: parsed save'i mevcut save'in üzerine yaz, accountCode'u koru
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, parsed);
    save.accountCode = display;
    persistSave();
    Object.assign(save, loadSave()); // eski yedekte olmayan karakter/silah alanlarını tamamla
    dengeGocuUygula(); // eski yedek: DNG2 hız iadesi
    // Ses ayarlarını yeniden uygula
    audio.enabled = save.soundEnabled !== false;
    audio.volumes = Object.assign({ ghost: 1, fire: 1, sfx: 1, muzik: 0.6 }, save.volumes || {});
    refreshSoundButtons();
    refreshSoundSliders();
    showToast(t("✅ Geri yüklendi: {ad}", { ad: who }));
    goToMenu();
  } catch (e) {
    showToast(t("❌ Veri bozuk"));
  }
}

function copyAccountCode() {
  const code = save.accountCode || getOrCreateAccountCode();
  // Modern API → fallback
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(
      () => showToast(t("📋 Kopyalandı: {kod}", { kod: code })),
      () => fallbackCopy(code)
    );
  } else {
    fallbackCopy(code);
  }
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast(t("📋 Kopyalandı: {kod}", { kod: text }));
  } catch (_) {
    showToast(t("Kodun: {kod}", { kod: text }));
  }
}

function toggleSound() {
  save.soundEnabled = !audio.enabled;
  audio.enabled = save.soundEnabled;
  persistSave();
  refreshSoundButtons();
  // Açıldıysa kısa onay sesi
  if (audio.enabled) {
    audio.init();
    audio.toast();
  }
  // Dünya Turu müziği: kapanınca 0,2 sn'de söner; açılınca oyun sürüyorsa teaser'sız döngü (geçişte sıradaki ülkenin,
  // damga anında hiçbiri: dunya-turu.js turMuzikUlkesi)
  muzikSesiniUygula();
  const u = turMuzikUlkesi();
  if (!audio.enabled) turMuzigiSondur(0.2);
  else if (u) turMuzigiBaslat(u.kod, { giris: false });
  // KLM2: düz oyunda ses yeniden açılınca orkestra (KL) teaser'sız döner
  else if (game.running && !game.dunyaTuru && window.ULKE_MUZIKLERI && ULKE_MUZIKLERI.KL && muzik.kod !== "KL") turMuzigiBaslat("KL", { giris: false });
  else if (!game.running && typeof menuMuzigiDenetle === "function") menuMuzigiDenetle(); // MNM1
}

function refreshSoundButtons() {
  const on = audio.enabled !== false;
  const label = on ? t("🔊 Ses Açık") : t("🔇 Ses Kapalı");
  document.querySelectorAll(".sound-toggle").forEach((el) => {
    el.textContent = label;
    el.classList.toggle("sound-off", !on);
  });
  refreshKarakterButonlari(); // NARA2
}

// NARA2: karakter sesleri / yazıları ayarlardan ayrı ayrı aç-kapa (save.karakterSes, save.karakterYazi; varsayılan açık)
function toggleKarakterSes() {
  save.karakterSes = save.karakterSes === false;
  persistSave();
  refreshKarakterButonlari();
}
function toggleKarakterYazi() {
  save.karakterYazi = save.karakterYazi === false;
  persistSave();
  refreshKarakterButonlari();
}
function refreshKarakterButonlari() {
  [["btn-karakter-ses", "karakterSes"], ["btn-karakter-yazi", "karakterYazi"]].forEach(([id, k]) => {
    const el = document.getElementById(id);
    if (!el) return;
    const on = !save || save[k] !== false;
    el.textContent = on ? t("Açık") : t("Kapalı");
    el.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

// GL4: 3D her zaman açık (kapatma ayarı yok); modül kapalı kalmışsa açılır
function uc3dUygula() {
  if (!window.UcAvci) return;
  if (!window.UcAvci.hazir && window.UcAvci.ac) window.UcAvci.ac();
}

// Açılırken açık olan bütün ekranlar hatırlanır, kapanınca hepsine dönülür. Oyun içinde iki ekran açıktır (oyun +
// üstünde ⏸ menüsü); 3.15.0'a kadar yalnız ilki hatırlanıyordu: ⏸ menüsü kayboluyor, oyun duraklatılmış kalıyor,
// "Devam" görünmüyordu (3.15.1, test/ayarlar.test.mjs)
let _soundReturnScreens = ["screen-menu"];
function openSoundSettings() {
  const acik = [...document.querySelectorAll(".screen.active")].map((s) => s.id).filter((id) => id && id !== "screen-sound");
  _soundReturnScreens = acik.length ? acik : ["screen-menu"];
  refreshSoundButtons();
  refreshSoundSliders();
  showScreen("screen-sound");
}

function closeSoundSettings() {
  showScreen(_soundReturnScreens[0]);
  for (const id of _soundReturnScreens.slice(1)) document.getElementById(id).classList.add("active");
}

function setVolume(cat, valStr) {
  const v = Math.max(0, Math.min(1, parseFloat(valStr) / 100));
  audio.volumes = Object.assign({}, audio.volumes, { [cat]: v });
  save.volumes = Object.assign({}, save.volumes || {}, { [cat]: v });
  persistSave();
  // Slider yanındaki yüzde rakamını güncelle
  const pct = Math.round(v * 100) + "%";
  const lbl = document.getElementById("vol-label-" + cat);
  if (lbl) lbl.textContent = pct;
  audio.init();
  // Müzik çalıyorsa önizleme odur: kazanç anında ayarlanır
  if (cat === "muzik") { muzikSesiniUygula(); return; }
  // Kategoriye uygun anında önizleme sesi (throttled)
  const now = performance.now();
  if (!audio._lastPreview || now - audio._lastPreview > 200) {
    audio._lastPreview = now;
    if (cat === "fire") audio.fire(typeof equippedGun === "function" && equippedGun() || (typeof game !== "undefined" && game && game.player ? game.player.charKey : save.selectedChar));
    else if (cat === "ghost") audio.bigGhost();
    else audio.pickup();
  }
}

function refreshSoundSliders() {
  const cats = ["muzik", "ghost", "fire", "sfx"];
  for (const cat of cats) {
    const v = audio.volumes && audio.volumes[cat] != null ? audio.volumes[cat] : cat === "muzik" ? 0.6 : 1;
    const slider = document.getElementById("vol-slider-" + cat);
    if (slider) slider.value = Math.round(v * 100);
    const lbl = document.getElementById("vol-label-" + cat);
    if (lbl) lbl.textContent = Math.round(v * 100) + "%";
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

window.addEventListener("DOMContentLoaded", init);
