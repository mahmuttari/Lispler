/* ============================================================
   HAYALET AVCILARI — HARİTA SANDIKLARI (SND2 + SND3)
   Kullanıcının isteği (SND2): "ara ara sandıklar içinden ilave güçler kalpler vs çıksın, hatta süreli olarak silahlar da
   çıkabilir […] çantaya girer ama bulundu olan silahlar tek sefer süreli oladak kullanılır". SND3: "sandıklar çeşit çeşit
   irili ufaklı olsun sandık açılınca içinden çıkanlar dinle 2 gibi etrafa açılsın bazen 2 ve 3 adet de çıkabilir nadiren,
   bazı çok nadir parçalar olsun binde bir pahalılığa göre nadirleşsin, her bos bölümünden 3 sandık olsun".
   - Yalnız yolculuk haritasında, bölüm başına 2 yol sandığı (biri 1-3., biri 4-6. bölgede); yeri bölüm + ülkeden tohumlu
     (yolculuk.js › yolculukSandiklariKur; aday hep en büyük kutuyla denenir). Çarpışma yok: sandık game.walls'a girmez.
   - Tür (küçük, orta, büyük, mücevherli: SANDIK.turler) ve ganimet sayısı (1-3) tuzdan; tuz tek kişilikte save.sandikSayac
     (her oyunda +1), çevrimiçinde oda kodu. Math.random yok. Canlı oyuncu sandığın yanında SANDIK.acmaSure durunca açılır.
   - Her ganimet ayrı pikaptır; pikabın x, y'si İNİŞ noktasıdır (ağa bu gider), sandıktan yay çizen uçuş yalnız çizimdedir
     (p.x0, p.y0, p.ucus, p.ucusT). Uçan pikap toplanmaz, mıknatıs çekmez (game.js › sandikPikapUcus). Az harekette uçuş yok.
   - Eşya ve silah alt tabloları mağaza fiyatından: ağırlık = fiyat^(−SANDIK.nadirUs). Kademe (nadir, destansı, efsane) pikabın
     türü ve değerinden her cihazda aynı hesaplanır (sandikKademe); işaretleri sandikPikapAlti çizer.
   - Kalıcı tek ödül ✨ kostümdür (binde bir; sandikKostumCoz): pet, bot, kalıcı silah, karakter çıkmaz. Bulunan silah
     save.bulunanSilah'ta (sahip olunmaz); çantadan bir kez, süreli kullanılır.
   - Boss ölünce arenaya 3 sandık düşer (bossSandiklariKur; sıra 3 orta, 4-5 yanlar), kendiliğinden açılır; bölüm
     SANDIK.bossAnSure'lik "ganimet anı"ndan sonra biter (game.bossGanimetBitis; oyun saatiyle, duraklatmada durur).
   - game.sandiklar her kayıtta i ve tur ("sandik") taşır; sıra 2 girilebilir evdir (EV2, game.ev): tek çekiliş, para × 1,5.
   - Çevrimiçi: açık/kapalı bilgisi kurucunun durumunda (state.sd bit maskesi: yol 0-1, ev 2, boss 3-5). İstemci "sandik" olayı
     (pi 0-2) gönderir, ganimeti kurucu ekler; boss sandıklarını yalnız kurucu açar. İstemci yeni gelen pikabı yerelde uçurur.
   - AZR1c: ganimet "azirh" (avcı zırhı; pikap değeri kademe sırası 0 sıradan, 1 iyi, 2 nadir). Pikap avcıdan bağımsızdır; ALAN oyuncunun
     avcısına göre zırh seçilir (avci-zirh.js › avciZirhPikapAl). 5'in katı bölümlerde boss sandıklarına ek NADİR SANDIK (sıra
     SANDIK.nadirSira = 6, state.sd bit 6; içerik avciZirhNadirSandikIcerik). Sınama: test/azr1c.test.mjs.
   Sabitler: SND3-SARTNAME §1-§5, SANDIK-SARTNAME §0, EV-SARTNAME §0. Sınama: test/snd3.test.mjs, snd1.test.mjs, ev1.test.mjs.
   ============================================================ */

const SANDIK = {
  adet: 2,             // bölüm başına sandık
  acmaSure: 0.8,       // sn, kesintisiz durma
  paraTaban: 0,
  paraBolum: 2,
  paraEnAz: 5,
  nadirUs: 0.6,
  telafiOran: 0.25,    // işe yaramayan ganimet (can dolu, stok dolu, silah zaten var) bu oranda paraya döner
  evParaKat: 1.5,      // girilebilir evin para ganimeti (ev işi)
  silahSure: 45,       // sn, bulunan süreli silah
  efsaneSure: 30,      // sn, efsane silah
  cantaTavan: 3,       // çantada en çok bulunan silah (toplam)
  ganimetOmur: 20,     // sn, sandıktan çıkan pikabın ömrü
  ipucuUzak: 200,      // ilk sandığa bu kadar yaklaşınca bir kez ipucu
  kapakSure: 0.35,     // sn, kapak açılma dönüşü
  // Ganimet tablosu (§3): sıra bağlayıcı, birikimli olasılık bu sırayla
  // AZR1c: avcı zırhı paranın hemen ardında; para 0,449 → 0,419 (toplam aynı, öbür türlerin aralıkları kaymaz). Denge onayı bekliyor.
  olasilik: [["para", 0.419], ["azirh", 0.03], ["esya", 0.14], ["kalp", 0.12], ["elmas", 0.12],
    ["guc", 0.06], ["zumrut", 0.06], ["silah", 0.05], ["kostum", 0.001]],
  elmasTablo: [[1, 0.70], [3, 0.25], [8, 0.045], [25, 0.005]],
  keseDeger: 25, kostumElmas: 10, kostumSira: 2,
  kademeRenk: { nadir: "#60a5fa", destansi: "#c084fc", efsane: "#fb923c" },
  kademeFiyat: { destansi: 5000, efsane: 50000 },
  normalSilahlar: ["baloncuk", "lazer", "yesil", "pompali", "bazuka"],
  efsaneSilahlar: ["yildiz", "ejder", "gokkusagi"],
  esyalar: ["bomba", "dondurma", "simsek", "kasirga", "ilkyrd", "roket", "gorunmez"],
  turSira: ["kucuk", "orta", "buyuk", "mucevher"],
  turler: {
    kucuk: { ad: "Küçük Sandık", boy: 40, yol: 0.55, bossOrta: 0, bossYan: 0.5, sayi: [0.90, 0.10, 0], paraKat: 0.6,
      parca: { taban: "pr-sandik-kucuk-taban", kapak: "pr-sandik-kucuk-kapak", kapali: null, acik: "sandik-kucuk-acik",
        olcekEn: 161, kapakBiner: 66, mentese: [0.5, 0.21], aci: 100 } },
    orta: { ad: "Sandık", boy: 52, yol: 0.30, bossOrta: 0, bossYan: 0.4, sayi: [0.75, 0.22, 0.03], paraKat: 1,
      parca: { taban: "pr-sandik-taban", kapak: "pr-sandik-kapak", kapali: "sandik-kapali", acik: "sandik-acik",
        olcekEn: 203, kapakBiner: 96, mentese: [0.5, 0.2], aci: 100 } },
    buyuk: { ad: "Altın Sandık", boy: 66, yol: 0.13, bossOrta: 0.8, bossYan: 0.1, sayi: [0.50, 0.38, 0.12], paraKat: 1.5,
      parca: { taban: "pr-sandik-buyuk-taban", kapak: "pr-sandik-buyuk-kapak", kapali: null, acik: "sandik-buyuk-acik",
        olcekEn: 228, kapakBiner: 108, mentese: [0.5, 0.19], aci: 100 } },
    mucevher: { ad: "Mücevherli Sandık", boy: 78, yol: 0.02, bossOrta: 0.2, bossYan: 0, sayi: [0, 0.60, 0.40], paraKat: 2.5,
      parca: { taban: "pr-sandik-mucevher-taban", kapak: "pr-sandik-mucevher-kapak", kapali: null, acik: "sandik-mucevher-acik",
        olcekEn: 239, kapakBiner: 80, mentese: [0.5, 0.35], aci: 100 } },
  },
  sacMin: 46, sacMax: 92,
  sacYelpaze: { 1: [90], 2: [45, 135], 3: [20, 90, 160] },
  sacSapma: { 1: 60, 2: 12, 3: 12 },
  sacAralik: 30, sacYedekDy: 34, sacAra: 0.08,
  ucusSure: 0.45, ucusTepe: 38, sekme: { sure: 0.15, yuk: 8 },
  bossAdet: 3, bossAralik: [96, 16],
  bossDusus: { sure: 0.25, ezilme: 0.18, sira: [0, 0.15, 0.30] },
  bossAcilis: [0.85, 0.45, 0.65], bossAnSure: 1.8, bossAnSureAz: 0.6,
  // AZR1c: 5 bölümde bir boss sandıklarına ek nadir sandık (hep mücevherli; boss sandıklarından sonra kendiliğinden açılır)
  nadirSira: 6, nadirAralik: 5, nadirDusus: 0.45, nadirAcilis: 1.05, nadirOnDy: 70,
  // EV2 (EV-SARTNAME §0): bölüm başına bir girilebilir ev, sandık sırası 2
  evTetik: 34,         // px, kapı noktasına (oyuncu yarıçapı 22 + 12 px pay)
  evBekleme: 0.5,      // sn, kapıda kesintisiz durma
  evPerde: 1.6,        // sn, "içeride arıyor" perdesi (az harekette 0)
  evKapiBosluk: 44,    // px, kapı önünde yürünebilir daire (çıkış ve ganimet yeri)
  evSandikUzak: 300,   // px, ev merkezi ile sandık arası en az
  evCikis: 28,         // px, çıkışta oyuncu kapı noktasının bu kadar altında belirir
  evGanimetDy: 48,     // px, ganimet pikabı kapının bu kadar altına düşer
  // Ev başına tablo (EV-SARTNAME §7, kesilmiş tabana oranlı): boy = çizilen yükseklik (px, 2,2-2,6 avcı boyu), kapi = kapalı
  // kapının alt orta noktası, kapiYer = açık kapı parçasının tabandaki sol-üst köşesi, kapiEn = parça eni / taban eni.
  // En-boy oranları GORSEL_LISTESI'nden (yüklenen resimden değil).
  evler: {
    tema1: { boy: 163, kapi: [0.421, 0.984], kapiYer: [0.146, 0.57], kapiEn: 0.541 },
    tema2: { boy: 163, kapi: [0.409, 0.969], kapiYer: [0.082, 0.555], kapiEn: 0.574 },
    tema3: { boy: 163, kapi: [0.364, 0.969], kapiYer: [0.114, 0.516], kapiEn: 0.487 },
    tema4: { boy: 150, kapi: [0.557, 0.983], kapiYer: [0.266, 0.469], kapiEn: 0.586 },
    tema5: { boy: 163, kapi: [0.539, 0.98], kapiYer: [0.234, 0.462], kapiEn: 0.652 },
    tema6: { boy: 150, kapi: [0.547, 0.972], kapiYer: [0.301, 0.492], kapiEn: 0.617 },
    K: { boy: 177, kapi: [0.451, 0.945], kapiYer: [0.25, 0.543], kapiEn: 0.361 },
    KS: { boy: 163, kapi: [0.451, 0.94], kapiYer: [0.242, 0.484], kapiEn: 0.383 },
    KP: { boy: 163, kapi: [0.438, 0.945], kapiYer: [0.23, 0.516], kapiEn: 0.352 },
    SH: { boy: 150, kapi: [0.548, 0.988], kapiYer: [0.338, 0.625], kapiEn: 0.481 },
    SV: { boy: 150, kapi: [0.52, 0.984], kapiYer: [0.285, 0.555], kapiEn: 0.547 },
    GA: { boy: 163, kapi: [0.571, 0.977], kapiYer: [0.361, 0.621], kapiEn: 0.482 },
    GDA: { boy: 177, kapi: [0.393, 0.956], kapiYer: [0.258, 0.586], kapiEn: 0.27 },
    DA: { boy: 177, kapi: [0.4, 0.98], kapiYer: [0.271, 0.631], kapiEn: 0.258 },
    KA: { boy: 163, kapi: [0.387, 0.962], kapiYer: [0.258, 0.589], kapiEn: 0.258 },
    LA: { boy: 177, kapi: [0.552, 0.918], kapiYer: [0.352, 0.566], kapiEn: 0.376 },
  },
};

// ---------- saf işlevler (sınama doğrudan çağırır) ----------

function _sandikTohum(i, bolum, ulke, bolge) {
  const oyun = typeof game !== "undefined" && game;
  if (bolum === undefined) bolum = (oyun && oyun.level) || 1;
  if (ulke === undefined) ulke = typeof yolculukUlkeKodu === "function" ? yolculukUlkeKodu() : "-";
  if (bolge === undefined) {
    const s = oyun && (i === 2 ? oyun.ev : (oyun.sandiklar || []).find((q) => q.i === i));
    bolge = s ? s.bolge : 0;
  }
  return { bolum, ulke, bolge };
}

// Tohumlu [0, 1): yolculukRastgele'nin karması (FNV) yalnız SON karakteri değişen tohumlarda sabit bir kayma verir; ölçüldü:
// "…|tuz|0" ile "…|tuz|1" çekilişleri ve ardışık tuzlar tam bağımlı çıkıyor (200.000 sandıkta çift güç 0, beklenen 720).
// İlk karma yeniden karıştırılır; akışlar (7050 tür · 7150 sayı · 7200/7300 içerik · 7400 konum) ve j çekilişleri bağımsızlaşır.
function _sandikR(bolum, ulke, bolge, anahtar) {
  const ilk = Math.floor(yolculukRastgele(bolum, ulke, bolge, anahtar) * 1000000);
  return yolculukRastgele(ilk + "|" + bolum, ulke, bolge, anahtar);
}

function _sandikSec(tablo, r) {
  let birikim = 0, son = null;
  for (const [k, o] of tablo) {
    if (!(o > 0)) continue;
    son = k;
    birikim += o;
    if (r < birikim) return k;
  }
  return son;
}

function sandikTuru(i, tuz, bolum, ulke, bolge) {
  if (i === 2) return "ev";
  if (i === SANDIK.nadirSira) return "mucevher"; // AZR1c: nadir sandık
  ({ bolum, ulke, bolge } = _sandikTohum(i, bolum, ulke, bolge));
  const sutun = i === 3 ? "bossOrta" : i >= 4 ? "bossYan" : "yol";
  const r = _sandikR(bolum, ulke, bolge, "7050|" + i + "|" + tuz);
  return _sandikSec(SANDIK.turSira.map((k) => [k, SANDIK.turler[k][sutun]]), r);
}

function sandikGanimetSayisi(i, tuz, bolum, ulke, bolge) {
  if (i === 2) return 1;
  ({ bolum, ulke, bolge } = _sandikTohum(i, bolum, ulke, bolge));
  if (i === SANDIK.nadirSira) return _sandikNadirIcerik(tuz, bolum).length; // AZR1c
  const T = SANDIK.turler[sandikTuru(i, tuz, bolum, ulke, bolge)];
  const r = _sandikR(bolum, ulke, bolge, "7150|" + i + "|" + tuz);
  return _sandikSec(T.sayi.map((o, j) => [j + 1, o]), r);
}

function sandikAgirlikTablosu(kayitlar) {
  const tablo = kayitlar.filter(([, f]) => Number.isFinite(f) && f > 0)
    .map(([k, f]) => [k, Math.pow(f, -SANDIK.nadirUs)]);
  const toplam = tablo.reduce((a, [, o]) => a + o, 0);
  return tablo.map(([k, o]) => [k, o / toplam]);
}

function sandikSilahTablosu() {
  return sandikAgirlikTablosu(SANDIK.normalSilahlar.concat(SANDIK.efsaneSilahlar).map((k) => [k, GUNS[k].cost]));
}

function sandikEsyaTablosu() {
  return sandikAgirlikTablosu(SANDIK.esyalar.map((k) => [k, WEAPONS[k].cost]));
}

function sandikKademe(kind, value) {
  if (kind === "kostum" || kind === "tava") return "efsane"; // TAV1
  if (kind === "nsilah" || kind === "taki") return "destansi"; // AZR4
  if (kind === "silah") {
    const k = Object.keys(GUNS)[value], f = k && GUNS[k].cost;
    return f >= SANDIK.kademeFiyat.efsane ? "efsane" : f >= SANDIK.kademeFiyat.destansi ? "destansi" : "nadir";
  }
  if (kind === "azirh") return value >= 2 ? "destansi" : value >= 1 ? "nadir" : "siradan"; // AZR1c: iyi → nadir rengi, nadir → destansı
  if (kind === "elmas") return value >= SANDIK.keseDeger ? "destansi" : value >= 8 ? "nadir" : "siradan";
  return kind === "zumrut" || kind === "guc" ? "nadir" : "siradan";
}

function sandikParaMiktari(L, i, cesit) {
  L = Math.max(1, Math.floor(L) || 1);
  const taban = Math.max(SANDIK.paraEnAz, SANDIK.paraTaban + SANDIK.paraBolum * L);
  return Math.round(taban * (i === 2 ? SANDIK.evParaKat : (SANDIK.turler[cesit] || SANDIK.turler.orta).paraKat));
}

function sandikTelafi(L, i, cesit) {
  return Math.max(1, Math.round(SANDIK.telafiOran * sandikParaMiktari(L, i, cesit)));
}

function sandikGanimet(i, tuz, bolum, ulke, bolge, j = 0) {
  ({ bolum, ulke, bolge } = _sandikTohum(i, bolum, ulke, bolge));
  const ek = "|" + i + "|" + tuz + "|" + j;
  const r = _sandikR(bolum, ulke, bolge, "7200" + ek);
  const r2 = _sandikR(bolum, ulke, bolge, "7300" + ek);
  const tur = _sandikSec(SANDIK.olasilik, r), sonuc = { tur, deger: 1 };
  if (tur === "para") sonuc.deger = sandikParaMiktari(bolum, i, sandikTuru(i, tuz, bolum, ulke, bolge));
  else if (tur === "elmas") sonuc.deger = _sandikSec(SANDIK.elmasTablo, r2);
  else if (tur === "esya") {
    sonuc.anahtar = _sandikSec(sandikEsyaTablosu(), r2);
    sonuc.deger = Object.keys(WEAPONS).indexOf(sonuc.anahtar);
  } else if (tur === "silah") {
    sonuc.anahtar = _sandikSec(sandikSilahTablosu(), r2);
    sonuc.deger = -1;
    sonuc.efsane = SANDIK.efsaneSilahlar.includes(sonuc.anahtar);
  } else if (tur === "azirh") {
    // AZR1c: zırh kademesi (0 sıradan, 1 iyi); hangi zırh olduğunu pikabı alan oyuncunun avcısı belirler (avci-zirh.js)
    const tablo = typeof HZR === "object" && HZR && HZR.sandik ? [[0, HZR.sandik.siradan], [1, HZR.sandik.iyi]] : [[0, 1]];
    sonuc.deger = _sandikSec(tablo, r2);
  } else if (tur === "kostum") sonuc.deger = 0;
  return sonuc;
}

// AZR1c: nadir sandığın içeriği avci-zirh.js'ten (AZR4 nadir silah/takı ekleyecek); bozuk ya da boş dönüşte 3 elmas. Her çağrıda yeni dizi.
function _sandikNadirIcerik(tuz, bolum) {
  const ham = typeof avciZirhNadirSandikIcerik === "function" ? avciZirhNadirSandikIcerik(tuz, bolum) : null;
  const sonuc = [];
  if (Array.isArray(ham)) {
    for (const g of ham) {
      if (!g || typeof g.tur !== "string") continue;
      const k = { tur: g.tur, deger: Number.isFinite(g.deger) ? g.deger : 1 };
      if (typeof g.anahtar === "string") k.anahtar = g.anahtar;
      if (typeof g.efsane === "boolean") k.efsane = g.efsane;
      sonuc.push(k);
    }
  }
  return sonuc.length ? sonuc : [{ tur: "elmas", deger: 3 }];
}

function sandikIcerik(i, tuz, bolum, ulke, bolge) {
  ({ bolum, ulke, bolge } = _sandikTohum(i, bolum, ulke, bolge));
  if (i === SANDIK.nadirSira) return _sandikNadirIcerik(tuz, bolum); // AZR1c: nadir sandık
  const n = sandikGanimetSayisi(i, tuz, bolum, ulke, bolge), sonuc = [];
  for (let j = 0; j < n; j++) {
    let g = sandikGanimet(i, tuz, bolum, ulke, bolge, j);
    if (g.tur === "guc" && (i >= 3 || sonuc.some((q) => q.tur === "guc"))) g = { tur: "elmas", deger: 1 };
    if (g.tur === "silah" && sonuc.some((q) => q.tur === "silah")) {
      const r = _sandikR(bolum, ulke, bolge, "7300|" + i + "|" + tuz + "|" + j);
      const anahtar = _sandikSec(sandikEsyaTablosu(), r);
      g = { tur: "esya", anahtar, deger: Object.keys(WEAPONS).indexOf(anahtar) };
    }
    if (g.tur === "azirh" && sonuc.some((q) => q.tur === "azirh")) g = { tur: "elmas", deger: 1 }; // AZR1c: bir sandıktan en çok bir zırh
    sonuc.push(g);
  }
  return sonuc;
}

function sandikKostumCoz(kayit) {
  const sira = Object.keys(CHARACTERS), secili = sira.includes(kayit.selectedChar) ? kayit.selectedChar : "kinkin";
  const bas = sira.indexOf(secili), sn = SANDIK.kostumSira;
  for (let j = 0; j < sira.length; j++) {
    const k = sira[(bas + j) % sira.length];
    if (j && !(kayit.unlockedChars || {})[k]) continue;
    const sahip = (kayit.unlockedCostumes || {})[k];
    if (COSTUMES[k] && COSTUMES[k][sn] && !(Array.isArray(sahip) && sahip.includes(sn))) return { k };
  }
  return { elmas: SANDIK.kostumElmas };
}

function sandikInisNoktalari(s, n, tuz, dolu = []) {
  n = Math.max(1, Math.min(3, Math.floor(n) || 1));
  const { bolum, ulke } = _sandikTohum(s.i);
  const sonuc = [], A = YOLCULUK_AYAR, duzen = game && game._yolculukDuzen;
  const uygun = (x, y) => {
    if (x < 20 || x > A.worldW - 20 || y < 20 || y > A.worldH - 20) return false;
    if (typeof yolculukYuruyebilir === "function" && !yolculukYuruyebilir(x, y, 12)) return false;
    if (typeof hangiBolge === "function" && hangiBolge(x, y) !== s.bolge) return false;
    if (duzen && duzen.egik ? yolculukYasakKutu(x - 6, y - 6, 12, 12, duzen, duzen.zones[s.bolge - 1] || duzen.zones[5], 0, 2) : duzen && duzen.zones.some((z) => x >= z.gate.x0 - 12 && x <= z.gate.x1 + 12)) return false;
    return !sonuc.concat(dolu).some((q) => Math.hypot(q.x - x, q.y - y) < SANDIK.sacAralik);
  };
  for (let j = 0; j < n; j++) {
    const ek = "7400|" + s.i + "|" + tuz + "|" + j;
    const ra = _sandikR(bolum, ulke, s.bolge, ek), ru = _sandikR(bolum, ulke, s.bolge, ek + "|u");
    const aci0 = SANDIK.sacYelpaze[n][j] + (2 * ra - 1) * SANDIK.sacSapma[n];
    const uzak0 = Math.max(SANDIK.sacMin + 1, Math.min(SANDIK.sacMax - 1, SANDIK.sacMin + ru * (SANDIK.sacMax - SANDIK.sacMin)));
    let nokta = null;
    for (const c of [1, 0.75, 0.5625]) {
      for (let k = 0; k < 8; k++) {
        const aci = (aci0 + 45 * k) * Math.PI / 180;
        const x = Math.round(s.x + Math.cos(aci) * uzak0 * c), y = Math.round(s.y + Math.sin(aci) * uzak0 * c);
        if (uygun(x, y)) { nokta = { x, y, yedek: c === 1 && k === 0 ? 0 : 1 }; break; }
      }
      if (nokta) break;
    }
    sonuc.push(nokta || { x: Math.round(s.x), y: Math.round(s.y + (s.i === 2 ? SANDIK.evGanimetDy : SANDIK.sacYedekDy)), yedek: 2 });
  }
  return sonuc;
}

function sandikInisNoktasi(s, j, n, tuz, dolu) {
  return sandikInisNoktalari(s, n, tuz, dolu)[j];
}

function sandikCesit(s) {
  if (s.i === 2) return "orta";
  const tuz = sandikTuz(), L = game.level || 1, ulke = yolculukUlkeKodu(), key = tuz + "|" + L + "|" + ulke;
  if (s._ckey !== key || !s.cesit) {
    s.cesit = sandikTuru(s.i, tuz, L, ulke, s.bolge);
    s._ckey = key;
  }
  return s.cesit;
}

function sandikAcmaYaricap(cesit) {
  return 30 + (SANDIK.turler[cesit] || SANDIK.turler.orta).boy / 2;
}

// Toplama anında çantaya girecek silah: çanta doluysa telafi; sahipse sıradaki sahip olunmayan normal silah
function sandikSilahCoz(k, sahip, bulunanToplam) {
  if (bulunanToplam >= SANDIK.cantaTavan) return { telafi: "canta" };
  if (!sahip || !sahip[k]) return { anahtar: k };
  const normal = SANDIK.normalSilahlar, sira = normal.indexOf(k);
  for (let q = 0; q < normal.length; q++) {
    const aday = normal[(sira + 1 + q) % normal.length];
    if (!sahip[aday]) return { anahtar: aday };
  }
  return { telafi: "var" };
}

// Kayıttaki bulunan silahlar: yalnız bilinen anahtar, tam sayı > 0, toplam en çok SANDIK.cantaTavan (tablo sırasıyla).
// loadSave GUNS tanımlanmadan çalıştığı için anahtar listesi sabit anahtar dizilerinden gelir.
function bulunanSilahTemizle(o) {
  const sonuc = {};
  if (!o || typeof o !== "object" || Array.isArray(o)) return sonuc;
  let toplam = 0;
  for (const k of SANDIK.normalSilahlar.concat(SANDIK.efsaneSilahlar)) {
    if (toplam >= SANDIK.cantaTavan) break;
    const v = Number.isFinite(o[k]) ? Math.floor(o[k]) : 0;
    if (v <= 0) continue;
    const al = Math.min(v, SANDIK.cantaTavan - toplam);
    sonuc[k] = al;
    toplam += al;
  }
  return sonuc;
}

function sandikSilahSure(k) {
  return SANDIK.efsaneSilahlar.indexOf(k) >= 0 ? SANDIK.efsaneSure : SANDIK.silahSure;
}

function bulunanSilahToplam() {
  const b = (typeof save !== "undefined" && save && save.bulunanSilah) || {};
  let n = 0;
  for (const k of Object.keys(b)) n += b[k] > 0 ? b[k] : 0;
  return n;
}

// ---------- oyun durumu ----------

// Sandık bu haritada var mı: yolculuk haritası; çevrimiçinde yalnız yeni oda sürümü (eski istemci bilinmeyen pikap görmesin)
function sandikAcik() {
  if (typeof yolculukAcik !== "function" || !yolculukAcik()) return false;
  if (typeof online !== "undefined" && online && online.mode) return typeof odaEskiMi === "function" && !odaEskiMi(online.cachedRoom);
  return true;
}

// İçerik tuzu: çevrimiçinde oda kodu (odada herkes aynı içeriği görür), tek kişilikte oyun sayacı
function sandikTuz() {
  if (typeof online !== "undefined" && online && online.mode && online.roomId) return String(online.roomId);
  return String((typeof save !== "undefined" && save && save.sandikSayac) || 0);
}

function _sandikOyuncuAcabilir() {
  const p = game && game.player;
  return !!(p && !p.dead && !game.evPerde && !game.menude && !game.levelTransitioning);
}

// Her kare (update): ipucu, açma ilerlemesi; tek kişilikte ve kurucuda açar, istemcide olay gönderir
function sandikGuncelle(dt) {
  if (!game) return;
  bossSandikGuncelle(dt);
  if (game.evPerde) _evPerdeGuncelle(dt); // perde, oda durumu değişse de biter
  if (!sandikAcik()) return;
  if (online.mode === "client") _sandikIstemciGuncelle(dt);
  const p = game.player;
  if (!p) return;
  const acabilir = _sandikOyuncuAcabilir();
  if (game.ev) _evGuncelle(dt, p, acabilir);
  for (const s of game.sandiklar || []) {
    if (s.tur !== "sandik" || s.boss) continue;
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (!s.acik && !save.sandikIpucu && acabilir && d < SANDIK.ipucuUzak) {
      save.sandikIpucu = true;
      try { persistSave(); } catch (e) { /* depolama kapalı: bellekte kalır */ }
      showToast(t("📦 Sandığın yanında dur, açılsın!"));
    }
    if (s.acik) { s.ilerleme = 0; continue; }
    if (!acabilir || d > sandikAcmaYaricap(sandikCesit(s))) { s.ilerleme = 0; continue; }
    s.ilerleme = (s.ilerleme || 0) + dt;
    if (s.ilerleme < SANDIK.acmaSure) continue;
    s.ilerleme = 0;
    if (online.mode === "client") {
      // Kurucu açar ve ganimeti ekler; burada yalnız görüntü (kurucunun sd biti de aynısını yazar)
      s.acik = true; s.acZaman = performance.now();
      audio.buy();
      online.pendingEvents.push({ type: "sandik", pi: s.i, by: online.uid });
    } else sandikAc(s.i);
  }
}

// İlk pikabı döndürür; ganimetlerin tamamı oyun listesine eklenir.
function sandikAc(i) {
  if (i === 2) return evAc(); // ev: game.ev
  if (!game || !Array.isArray(game.sandiklar)) return null;
  const s = game.sandiklar.find((q) => q.i === i);
  if (!s || s.acik) return null;
  if (s.tur !== "sandik") return null;
  s.acik = true; s.acZaman = performance.now(); s.ilerleme = 0;
  audio.buy();
  return _sandikGanimetDusur(s)[0] || null;
}

function _sandikGanimetDusur(s, dolu) {
  const L = game.level || 1, ulke = yolculukUlkeKodu(), tuz = sandikTuz();
  const icerik = sandikIcerik(s.i, tuz, L, ulke, s.bolge), ev = s.i === 2;
  const kaynak = ev ? { i: 2, x: s.kapi.x, y: s.kapi.y, bolge: s.bolge } : s;
  const inis = s.inis || sandikInisNoktalari(kaynak, icerik.length, tuz, dolu);
  const cesit = ev ? undefined : sandikCesit(s), az = typeof aeAzHareket === "function" && aeAzHareket();
  const sonuc = [], cevrimici = !!online.mode;
  for (let j = 0; j < icerik.length; j++) {
    // AZR1c: içerik iniş noktalarından uzunsa (nadir sandık, AZR4) son nokta kullanılır
    const g = icerik[j], nokta = inis[j] || inis[inis.length - 1] || { x: Math.round(kaynak.x), y: Math.round(kaynak.y + SANDIK.sacYedekDy) };
    const pk = { x: nokta.x, y: nokta.y, life: SANDIK.ganimetOmur, sandik: 1, sn: s.i, sj: j }; // AZR1c: sj ganimet sırası (zırh seçim tohumu)
    if (g.tur === "kalp" && !cevrimici && game.player && game.player.hp >= game.player.maxHp) {
      const n = sandikTelafi(L, s.i, cesit);
      Object.assign(pk, { kind: "para", value: n });
      showToast(t("Can dolu: +{n} 💰", { n }));
    } else if (g.tur === "guc") {
      const engel = cevrimici ? game.pickups.some((q) => q.kind === "guc")
        : (!!getActivePower() || performance.now() - (game.gucBitis || -Infinity) < DENGE.gucBekleme);
      Object.assign(pk, engel ? { kind: "elmas", value: 1 } : { kind: "guc" });
    } else if (g.tur === "silah") Object.assign(pk, { kind: "silah", value: Object.keys(GUNS).indexOf(g.anahtar) });
    else Object.assign(pk, { kind: g.tur, value: g.deger });
    pk.ucus = 0;
    if (!az) {
      pk.x0 = kaynak.x;
      pk.y0 = kaynak.y - (ev ? 0 : 0.3 * SANDIK.turler[cesit].boy);
      pk.ucusT = pk.ucus = j * SANDIK.sacAra + SANDIK.ucusSure + SANDIK.sekme.sure;
    }
    game.pickups.push(pk);
    sonuc.push(pk);
  }
  if (typeof tavaSandikCeker === "function" && tavaSandikCeker(s.i, tuz, L, ulke, s.bolge)) { // TAV1
    const ek = { x: kaynak.x + 28, y: kaynak.y + (ev ? SANDIK.evGanimetDy : SANDIK.sacYedekDy), life: SANDIK.ganimetOmur, sandik: 1, sn: s.i, kind: "tava", value: 0, ucus: 0 }; // TAV1
    if (!az) {
      ek.x0 = kaynak.x; // TAV1
      ek.y0 = kaynak.y - (ev ? 0 : 0.3 * SANDIK.turler[cesit].boy); // TAV1
      ek.ucusT = ek.ucus = icerik.length * SANDIK.sacAra + SANDIK.ucusSure + SANDIK.sekme.sure; // TAV1
    }
    game.pickups.push(ek); // TAV1
    sonuc.push(ek); // TAV1
  }
  return sonuc;
}

function sandikPikapUcus(p, dt) {
  if (!(p.ucus > 0)) return false;
  p.ucus -= dt;
  if (p.ucus > 1e-9) return true;
  p.ucus = 0;
  const kd = sandikKademe(p.kind, p.value);
  if (kd === "efsane") {
    if (typeof audio.yildiz === "function") audio.yildiz();
    else audio.levelUp();
  } else if (kd === "destansi") audio.gem();
  return false;
}

// Boss sandığı yeri: (x0, y0) uygun değilse 40 px adımlı halkalarda taranır (arena içi, yürünebilir, öbür sandıklardan ≥ 60 px)
function _bossSandikYeri(ar, H, x0, y0, boy, sonuc) {
  const uygun = (px, py) => px >= ar.x0 + 40 && px <= ar.x1 - 40 && py >= 40 && py <= H - 40
    && yolculukYuruyebilir(px, py, boy / 2) && sonuc.every((s) => Math.hypot(s.x - px, s.y - py) >= 60);
  let px = x0, py = y0;
  if (!uygun(px, py)) {
    tara: for (let h = 1; h <= 10; h++) {
      for (let j = 0; j < 8 * h; j++) {
        const a = j * Math.PI * 2 / (8 * h);
        const xx = Math.round(x0 + 40 * h * Math.cos(a)), yy = Math.round(y0 + 40 * h * Math.sin(a));
        if (uygun(xx, yy)) { px = xx; py = yy; break tara; }
      }
    }
  }
  return { px, py };
}

function bossSandiklariKur(x, y, istemci) {
  if (!game || !sandikAcik() || !game._yolculukDuzen || !Array.isArray(game.sandiklar)
    || game.sandiklar.some((s) => s.boss)) return null;
  const ar = game._yolculukDuzen.arena, H = YOLCULUK_AYAR.worldH;
  const [dx, dy] = SANDIK.bossAralik, az = typeof aeAzHareket === "function" && aeAzHareket();
  x = Math.max(ar.x0 + 60 + dx, Math.min(ar.x1 - 60 - dx, x));
  y = Math.max(60, Math.min(H - 60 - dy, y));
  const L = game.level || 1, ulke = yolculukUlkeKodu(), tuz = sandikTuz(), sonuc = [];
  for (let k = 0; k < SANDIK.bossAdet; k++) {
    const i = k + 3, boy = SANDIK.turler[sandikTuru(i, tuz, L, ulke, 7)].boy;
    const x0 = Math.round(x + (k === 1 ? -dx : k === 2 ? dx : 0)), y0 = Math.round(y + (k ? dy : 0));
    const { px, py } = _bossSandikYeri(ar, H, x0, y0, boy, sonuc);
    const s = { i, tur: "sandik", boss: true, x: px, y: py, bolge: 7, acik: false, ilerleme: 0, t: 0,
      dus: az ? 0 : SANDIK.bossDusus.sira[k], acT: az ? 0 : SANDIK.bossAcilis[k] };
    sonuc.push(s);
    game.sandiklar.push(s);
  }
  // AZR1c: 5 bölümde bir (5, 10, 15 …) boss sandıklarına ek nadir sandık: ortalarının biraz önünde, aynı yer taramasıyla.
  // İstemci de bölümden aynı kararı verir (state.sd bit 6 yalnız açıklığını taşır).
  let nadirS = null;
  if (L % SANDIK.nadirAralik === 0) {
    const i = SANDIK.nadirSira, boy = SANDIK.turler[sandikTuru(i, tuz, L, ulke, 7)].boy;
    const { px, py } = _bossSandikYeri(ar, H, Math.round(x), Math.round(y + dy + SANDIK.nadirOnDy), boy, sonuc);
    nadirS = { i, tur: "sandik", boss: true, nadir: true, x: px, y: py, bolge: 7, acik: false, ilerleme: 0, t: 0,
      dus: az ? 0 : SANDIK.nadirDusus, acT: az ? 0 : SANDIK.nadirAcilis };
    sonuc.push(nadirS);
    game.sandiklar.push(nadirS);
  }
  if (!istemci) {
    const dolu = [];
    for (const s of sonuc) {
      s.inis = sandikInisNoktalari(s, sandikGanimetSayisi(s.i, tuz, L, ulke, 7), tuz, dolu);
      dolu.push(...s.inis);
    }
    const sure = az ? SANDIK.bossAnSureAz : SANDIK.bossAnSure;
    game.bossGanimet = { t: 0, sure };
    game.bossGanimetBitis = performance.now() + sure * 1000;
    showToast(t("👑 Boss sandıkları düştü!"));
  }
  if (nadirS) setTimeout(() => { // AZR1c: boss bildirimi okunsun diye biraz sonra; bölüm değiştiyse gösterilmez
    if (game && Array.isArray(game.sandiklar) && game.sandiklar.includes(nadirS) && typeof showToast === "function") showToast(t("✨ Nadir sandık düştü!"));
  }, 1000);
  return sonuc;
}

function bossSandikGuncelle(dt) {
  const sandiklar = (game.sandiklar || []).filter((s) => s.boss), bg = game.bossGanimet;
  if (bg) {
    bg.t += dt;
    const kalan = bg.sure - bg.t;
    if (sandiklar.length && kalan > 1e-9) game.bossGanimetBitis = performance.now() + kalan * 1000;
    else { game.bossGanimetBitis = 0; game.bossGanimet = null; }
  }
  for (const s of sandiklar) {
    s.t = (s.t || 0) + dt;
    if (online.mode !== "client" && !s.acik && s.t >= s.acT - 1e-9) sandikAc(s.i);
  }
}

function _sandikIstemciGuncelle(dt) {
  const boss = (game.ghosts || []).find((g) => g.isBoss);
  if (boss) game.bossSon = { x: boss.x, y: boss.y };
  const az = typeof aeAzHareket === "function" && aeAzHareket(), simdi = performance.now();
  const kaynaklar = (game.sandiklar || []).concat(game.ev || []).filter((s) => s.acik && Math.abs(simdi - s.acZaman) < 700);
  for (const p of game.pickups || []) {
    if (p._snd) continue;
    p._snd = 1;
    if (az || p.ucus !== undefined) continue;
    let yakin = null, uzak = SANDIK.sacMax + 20;
    for (const s of kaynaklar) {
      const k = s.i === 2 ? s.kapi : s, d = Math.hypot(p.x - k.x, p.y - k.y);
      if (d <= uzak) { yakin = s; uzak = d; }
    }
    if (yakin) {
      const ev = yakin.i === 2, k = ev ? yakin.kapi : yakin;
      p.x0 = k.x; p.y0 = k.y - (ev ? 0 : 0.3 * SANDIK.turler[sandikCesit(yakin)].boy);
      p.ucusT = p.ucus = SANDIK.ucusSure + SANDIK.sekme.sure;
      p.sandik = 1; p.sn = yakin.i;
    }
  }
  const oyuncu = game.player;
  if (game.levelTransitioning && oyuncu && !oyuncu.dead) {
    for (const p of game.pickups || []) {
      if (!p.sandik || p.ucus > 0) continue;
      const dx = oyuncu.x - p.x, dy = oyuncu.y - p.y, d = Math.hypot(dx, dy);
      const f = d ? Math.min(1, 700 * dt / d) : 0;
      p.x += dx * f; p.y += dy * f; p.cekiliyor = true;
    }
  }
}

// ---------- girilebilir ev (EV2) ----------

// Bu haritanın evi: Dünya Turu'nda ülkenin duvar ailesi, klasikte (bölüm − 1) % 6 teması. Tablo satırı ve GORSEL_LISTESI'ndeki
// taban/kapı boyları (yüklenen resim değil: kurulum her cihazda aynı). Resim kaydı ya da tablo satırı yoksa null (ev kurulmaz).
// TTR1: SV (savan) evinin resmi Orta Asya çadırıydı; Afrika evi çizilene dek Sahel'in saz damlı evi kullanılır
const EV_AILE_YERINE = { SV: "SH" };
function evBilgisi() {
  if (typeof GORSEL_LISTESI !== "object" || !GORSEL_LISTESI) return null;
  let k = null;
  try { const u = typeof turUlkesi === "function" ? turUlkesi() : null; if (u) k = EV_AILE_YERINE[u.aile] || u.aile || null; else k = "tema" + ((((game.level || 1) - 1) % 6 + 6) % 6 + 1); }
  catch (e) { return null; }
  const tab = k && SANDIK.evler[k], GL = GORSEL_LISTESI;
  const taban = GL["pr-ev-" + k + "-taban"], kapi = GL["pr-ev-" + k + "-kapi"];
  if (!tab || !taban || !kapi || !(taban[0] > 0 && taban[1] > 0 && kapi[0] > 0 && kapi[1] > 0)) return null;
  const h = tab.boy, w = h * taban[0] / taban[1];
  return { k, anahtar: "ev-" + k, tab, w, h, kapiOran: kapi[1] / kapi[0] };
}

// Evin dünya geometrisi (sol-üst x, y): çizilen resim kutusu, çarpışma (ayak izi), kapı noktası ve kapı önü
function evGeometri(bilgi, x, y) {
  const { w, h, tab } = bilgi;
  const bicim = [{ t: "k", x: 0.08 * w, y: 0.5 * h, w: 0.84 * w, h: 0.42 * h, rr: 10 }];
  const kapi = { x: x + tab.kapi[0] * w, y: y + tab.kapi[1] * h };
  return {
    resim: { x, y, w, h }, bicim,
    carpismaKutu: { x: x + bicim[0].x, y: y + bicim[0].y, w: bicim[0].w, h: bicim[0].h },
    kapi, cikis: { x: kapi.x, y: kapi.y + SANDIK.evCikis },
  };
}

// Kapıda duruş, giriş, ipucu (sandikGuncelle içinden; p canlı oyuncu)
function _evGuncelle(dt, p, acabilir) {
  const ev = game.ev;
  const d = Math.hypot(p.x - ev.kapi.x, p.y - ev.kapi.y);
  if (!ev.acik && !save.evIpucu && acabilir && d < SANDIK.ipucuUzak) {
    save.evIpucu = true; // loadSave bilinmeyen alanı korur (Object.assign); defaultSave'e eklenince varsayılan da olur
    try { persistSave(); } catch (e) { /* depolama kapalı: bellekte kalır */ }
    showToast(t("🏠 Kapıya gel, içeri gir!"));
  }
  if (ev.acik) {
    ev.ilerleme = 0;
    if (acabilir && d <= SANDIK.evTetik) {
      if (!ev._uyarildi) { ev._uyarildi = true; showToast(t("Bu ev zaten arandı")); }
    } else if (d > SANDIK.evTetik + 24) ev._uyarildi = false;
    return;
  }
  if (!acabilir || d > SANDIK.evTetik) { ev.ilerleme = 0; return; }
  ev.ilerleme = (ev.ilerleme || 0) + dt;
  if (ev.ilerleme < SANDIK.evBekleme) return;
  ev.ilerleme = 0;
  _evGir();
}

// Giriş: kapı hemen açık çizilir; istemci olayı gönderir (ganimeti kurucu ekler). Az harekette perde yok, çıkış aynı karede.
function _evGir() {
  const ev = game.ev, p = game.player, simdi = performance.now();
  ev.acik = true; ev.acZaman = simdi; ev._uyarildi = true;
  if (typeof audio !== "undefined" && audio.click) audio.click();
  if (online.mode === "client") online.pendingEvents.push({ type: "sandik", pi: 2, by: online.uid });
  if (typeof aeAzHareket === "function" && aeAzHareket()) { _evCik(); return; }
  game.evPerde = { kalan: SANDIK.evPerde, sure: SANDIK.evPerde };
  p.invisibleUntil = Math.max(p.invisibleUntil || 0, simdi + 400); // bu karede de hedeflenmez; game.js perde boyunca her karede +0,4 sn uzatır
}

function _evPerdeGuncelle(dt) {
  const pd = game.evPerde;
  if (!game.player) { game.evPerde = null; return; }
  pd.kalan -= dt;
  if (pd.kalan <= 0) _evCik();
}

// Çıkış: oyuncu kapının altında aşağı bakarak belirir; tek kişilik ve kurucuda ganimet kapı önüne düşer
function _evCik() {
  const ev = game.ev, p = game.player;
  game.evPerde = null;
  if (!ev || !p) return;
  p.x = ev.kapi.x; p.y = ev.kapi.y + SANDIK.evCikis; p.facing = Math.PI / 2;
  if (online.mode === "client") { if (typeof audio !== "undefined" && audio.buy) audio.buy(); }
  else evAc();
  showToast(t("🏠 Evi aradın!"));
}

// Evin ganimeti yalnız bir kez kapı önüne saçılır.
function evAc() {
  const ev = game && game.ev;
  if (!ev || ev.ganimet) return null;
  ev.acik = true; ev.ganimet = true; ev.ilerleme = 0;
  if (!ev.acZaman) ev.acZaman = performance.now();
  audio.buy();
  return _sandikGanimetDusur(ev)[0] || null;
}

// ---------- çevrimiçi ----------

// Kurucu: açık sandıkların bit maskesi (bit i = sıra i; 7 bit: yol 0-1, ev 2, boss 3-5, AZR1c: nadir sandık 6)
function sandikDurumMaske() {
  let m = 0;
  for (const s of (game && game.sandiklar) || []) if (s.acik && s.i >= 0 && s.i <= SANDIK.nadirSira && s.i !== 2) m |= (1 << s.i);
  if (game && game.ev && game.ev.acik) m |= 4;
  return m;
}

// İstemci: kurucunun maskesi; açılan sandık bir kez açılır (bölüm değişince harita yeniden kurulur, hepsi kapalı başlar)
function sandikDurumUygula(m) {
  if (!Number.isFinite(m) || !game || !Array.isArray(game.sandiklar)) return;
  m &= 127; // AZR1c: bit 6 nadir sandık
  const ilk = !game.sandiklar._sdIlk, simdi = performance.now() - (ilk ? 10000 : 0);
  game.sandiklar._sdIlk = true;
  let yeniBoss = false;
  if ((m & 120) && !game.sandiklar.some((s) => s.boss) && game._yolculukDuzen) {
    const ar = game._yolculukDuzen.arena;
    const nokta = game.bossSon || { x: (ar.x0 + ar.x1) / 2, y: yolculukOrtaY() };
    yeniBoss = !!bossSandiklariKur(nokta.x, nokta.y, true);
  }
  for (const s of game.sandiklar) {
    if (yeniBoss && s.boss) s.t = Math.max(s.t || 0, s.dus + SANDIK.bossDusus.sure);
    if ((m & (1 << s.i)) && !s.acik) { s.acik = true; s.acZaman = simdi; s.ilerleme = 0; }
  }
  const ev = game.ev;
  if ((m & 4) && ev && !ev.acik) { ev.acik = true; ev.acZaman = simdi; ev.ilerleme = 0; }
}

// Kurucu: istemcinin "sandik" olayı (pi 0-2). İlk geçerli olay açar; sonrakiler yok sayılır.
function sandikOlayi(ev) {
  if (!ev || !sandikAcik()) return false;
  const i = ev.pi;
  if (!Number.isInteger(i) || i < 0 || i > 2) return false;
  if (i === 2) { const ev = game.ev; return !!(ev && !ev.acik && !ev.ganimet && evAc()); } // ev: kurucu kendi girdiyse yok sayılır
  const s = (game.sandiklar || []).find((q) => q.i === i);
  if (!s || s.acik || s.boss) return false;
  return !!sandikAc(i);
}

// ---------- toplama (collectPickup) ----------

function _sandikTelafiVer(p, n, metin) {
  game.runPara += n;
  showFloat(`+${n} 💰`, p.x, p.y, "#fbbf24");
  showToast(metin);
  audio.pickup();
}

// "esya" ve "silah" pikapları: stok/sahiplik dönüşümleri toplayanın cihazında
function sandikPikapTopla(p) {
  const L = game.level || 1;
  if (p.kind === "esya") {
    const k = Object.keys(WEAPONS)[p.value];
    if (!k) return;
    const stok = ensureAmmoStock(game.player.charKey);
    if ((stok[k] || 0) >= (WEAPONS[k].max || 9)) {
      const n = sandikTelafi(L, 0);
      _sandikTelafiVer(p, n, t("Çanta dolu: +{n} 💰", { n }));
      return;
    }
    stok[k] = (stok[k] || 0) + 1;
    try { persistSave(); } catch (e) { /* bellekte kalır */ }
    showFloat("+1 " + WEAPONS[k].icon, p.x, p.y, "#fde68a");
    showToast(t("🎁 {ad} +1", { ad: WEAPONS[k].name }));
    audio.pickup();
    if (typeof refreshWeaponBar === "function") refreshWeaponBar();
  } else if (p.kind === "silah") {
    const k0 = Object.keys(GUNS)[p.value];
    if (!k0) return;
    const c = sandikSilahCoz(k0, save.ownedGuns || {}, bulunanSilahToplam());
    if (c.telafi) {
      const n = sandikTelafi(L, 0);
      _sandikTelafiVer(p, n, c.telafi === "canta" ? t("Çanta dolu: +{n} 💰", { n }) : t("Zaten var: +{n} 💰", { n }));
      return;
    }
    const k = c.anahtar;
    if (!save.bulunanSilah || typeof save.bulunanSilah !== "object") save.bulunanSilah = {};
    save.bulunanSilah[k] = (save.bulunanSilah[k] || 0) + 1;
    try { persistSave(); } catch (e) { /* bellekte kalır */ }
    showToast(t("🔫 {ad} çantana girdi! (⏳ {sn} sn)", { ad: GUNS[k].name, sn: sandikSilahSure(k) }));
    audio.gem();
  } else if (p.kind === "azirh") { // AZR1c: avcı zırhı; zırhı ALAN oyuncunun avcısı için seçilir (avci-zirh.js)
    const ck = game.player && game.player.charKey;
    const tohum = [sandikTuz(), L, p.sn !== undefined ? p.sn : "-", p.sj !== undefined ? p.sj : 0, ck || "-"].join("|");
    const r = ck && typeof avciZirhPikapAl === "function" ? avciZirhPikapAl(p.value, tohum, p) : null;
    if (!r || (r.sonuc !== "yeni" && r.sonuc !== "onarildi")) { // hepsi tam ya da avcının bu kademede zırhı yok: altın telafisi
      const n = sandikTelafi(L, 0);
      _sandikTelafiVer(p, n, t("Zaten var: +{n} 💰", { n }));
    }
  } else if (p.kind === "nsilah" || p.kind === "taki") { // AZR4: nadir silah ve takı (avci-nadir.js)
    if (!(typeof avciNadirPikapTopla === "function" && avciNadirPikapTopla(p))) {
      const n = sandikTelafi(L, 0);
      _sandikTelafiVer(p, n, t("Zaten var: +{n} 💰", { n }));
    }
  } else if (p.kind === "tava") { // TAV1
    if (typeof tavaSureliBaslat === "function" && tavaSureliBaslat()) { // TAV1
      showFloat("🍳", p.x, p.y, "#fde68a"); // TAV1
      audio.gem();
    }
  } else if (p.kind === "kostum") {
    const c = sandikKostumCoz(save);
    if (c.k) {
      if (!Array.isArray(save.unlockedCostumes[c.k])) save.unlockedCostumes[c.k] = [0];
      if (!save.unlockedCostumes[c.k].includes(SANDIK.kostumSira)) save.unlockedCostumes[c.k].push(SANDIK.kostumSira);
      try { persistSave(); } catch (e) { /* bellekte kalır */ }
      const ad = COSTUMES[c.k][SANDIK.kostumSira].name.replace(/^✨ /, "");
      showToast(t("✨ {ad} kostümü senin oldu!", { ad }) + " " + t("Kostümler'den giyebilirsin"));
      showFloat("✨", p.x, p.y, SANDIK.kademeRenk.efsane);
      if (typeof audio.yildiz === "function") audio.yildiz();
      else audio.levelUp();
    } else {
      game.runElmas += c.elmas;
      showFloat("+" + c.elmas + " 💎", p.x, p.y, "#93c5fd");
      showToast(t("Kostümlerin tamam: +{n} 💎", { n: c.elmas }));
      audio.gem();
    }
  }
}

function sandikKeseBildir(p) {
  showToast(t("💎 Mücevher Kesesi: +{n} 💎", { n: p.value }));
}

// ---------- süreli silah ----------

// Çantadan bulunan silahı kullan: kayıttan hemen düşer (çıkıp girerek geri alınamaz); aynı anda tek süreli silah
function sureliSilahBaslat(k) {
  if (!game || !game.player || game.player.dead || game.sureliSilah) return false;
  if (!GUNS[k] || !save.bulunanSilah || !(save.bulunanSilah[k] > 0)) return false;
  save.bulunanSilah[k]--;
  if (save.bulunanSilah[k] <= 0) delete save.bulunanSilah[k];
  try { persistSave(); } catch (e) { /* bellekte kalır */ }
  const sure = sandikSilahSure(k);
  game.sureliSilah = { k, kalan: sure, sure, onceki: game.player.gun || "" };
  game.player.gun = k;
  if (typeof audio.silahHazirla === "function") audio.silahHazirla(k); // SLS2: süreli silahın atış sesleri hemen yüklenir (sentez yedeği çalmasın)
  if (typeof audio.levelUp === "function") audio.levelUp();
  showToast(t("⏳ {ad} başladı: {sn} sn", { ad: GUNS[k].name, sn: sure }));
  if (typeof refreshInventoryButton === "function") refreshInventoryButton();
  sureliDugmeGuncelle();
  return true;
}

// Süre oyun saatiyle akar (update'in dt'si): duraklatmada (update çağrılmaz), bölüm geçişinde ve seyirciyken durur
function sureliSilahGuncelle(dt) {
  const ss = game && game.sureliSilah;
  if (!ss || !game.player) return;
  if (game.player.gun !== ss.k) game.player.gun = ss.k; // oyuncu yeniden kurulsa da silah sürer
  if (!game.player.dead && !game.levelTransitioning && !game.gec1) ss.kalan -= dt;
  if (ss.kalan <= 0) sureliSilahBitir();
  else sureliDugmeGuncelle();
}

function sureliSilahBitir(sessiz) {
  const ss = game && game.sureliSilah;
  if (!ss) return;
  game.sureliSilah = null;
  if (game.player) game.player.gun = equippedGun(); // satın alınmış takılı silah, yoksa karakterin kendi silahı
  if (!sessiz) {
    if (typeof audio.toast === "function") audio.toast();
    showToast(t("⏳ {ad} bitti", { ad: GUNS[ss.k] ? GUNS[ss.k].name : ss.k }));
  }
  if (typeof refreshInventoryButton === "function") refreshInventoryButton();
  sureliDugmeGuncelle();
}

// 🎒 düğmesinde geri sayım halkası ve saniye; son 5 sn yanıp söner (az harekette sabit)
function sureliDugmeGuncelle() {
  const btn = typeof document !== "undefined" && document.getElementById("inv-btn");
  if (!btn) return;
  let h = btn.querySelector(".sureli-halka");
  const ss = game && game.sureliSilah;
  if (!ss) { if (h) h.remove(); return; }
  if (!h) {
    h = document.createElement("span");
    h.className = "sureli-halka";
    h.setAttribute("aria-hidden", "true");
    h.style.cssText = "position:absolute;inset:-5px;border-radius:50%;pointer-events:none;" +
      "-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 5px));" +
      "mask:radial-gradient(farthest-side,transparent calc(100% - 6px),#000 calc(100% - 5px));";
    const y = document.createElement("span");
    y.className = "sureli-sn";
    y.style.cssText = "position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);padding:0 6px;border-radius:9px;" +
      "background:rgba(10,5,24,0.85);color:#fde047;font:800 12px Nunito,sans-serif;pointer-events:none;white-space:nowrap;";
    btn.appendChild(h);
    btn.appendChild(y);
  }
  const oran = Math.max(0, Math.min(1, ss.kalan / (ss.sure || 1)));
  h.style.background = `conic-gradient(#fde047 ${Math.round(oran * 360)}deg, rgba(0,0,0,0.35) 0)`;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  h.style.opacity = (!az && ss.kalan < 5 && Math.floor(ss.kalan * 4) % 2 === 0) ? "0.25" : "1";
  const y = btn.querySelector(".sureli-sn");
  if (y) y.textContent = `⏳ ${Math.ceil(ss.kalan)}`;
}

// Çanta paneli: bulunan silah yuvaları (⏳ rozetli, ×n, süre) ve sandık olasılık tablosu (S3: oyunda açık yazılır)
function bulunanSilahYuvalari(panel) {
  const b = save.bulunanSilah || {};
  const anahtarlar = Object.keys(GUNS).filter((k) => b[k] > 0);
  if (anahtarlar.length) {
    const bas = document.createElement("div");
    bas.className = "inv-empty";
    bas.style.flexBasis = "100%";
    bas.style.maxWidth = "none";
    bas.textContent = t("⏳ Bulunan silahlar (tek kullanımlık, süreli)");
    panel.appendChild(bas);
    const rozet = typeof gorsel === "function" && gorsel("ui-sureli");
    for (const k of anahtarlar) {
      const el = document.createElement("button");
      el.className = "inv-slot sureli";
      el.style.position = "relative";
      const kilit = !!game.sureliSilah;
      const alt = kilit ? t("⏳ {sn} sn", { sn: Math.ceil(game.sureliSilah.kalan) }) : t("{sn} sn", { sn: sandikSilahSure(k) });
      el.innerHTML = `<span class="inv-img" style="background-image:url(${gunIconUrl(k)})"></span>` +
        `<span class="inv-name">${escapeHtml(GUNS[k].name)} ×${b[k]}</span><span class="inv-name">${escapeHtml(alt)}</span>` +
        `<span style="position:absolute;top:2px;inset-inline-end:2px;width:22px;height:22px;display:flex;align-items:center;justify-content:center;` +
        (rozet ? `background:url(${rozet.src}) center/contain no-repeat;">` : `font-size:14px;">⏳`) + `</span>`;
      if (kilit) el.disabled = true;
      el.onclick = (e) => {
        e.stopPropagation();
        if (game.sureliSilah) return;
        if (sureliSilahBaslat(k)) closeInventory();
      };
      panel.appendChild(el);
    }
  }
  // Olasılık tablosu
  const tablo = document.createElement("details");
  tablo.className = "inv-empty sandik-olasilik";
  tablo.style.flexBasis = "100%";
  tablo.style.maxWidth = "none";
  const sim = { para: "💰", kalp: "❤️", elmas: "💎", esya: "🎁", silah: "🔫", guc: "⭐", zumrut: "💚", kostum: "✨", azirh: "🛡️" };
  const ad = { para: t("Para"), kalp: t("Kalp"), elmas: t("Elmas"), esya: t("Tek kullanımlık eşya"),
    silah: t("Süreli silah"), guc: t("Güç yıldızı"), zumrut: t("Zümrüt"), kostum: t("Kostüm"), azirh: t("Avcı zırhı") };
  const turAd = { kucuk: t("Küçük Sandık"), orta: t("Sandık"), buyuk: t("Altın Sandık"), mucevher: t("Mücevherli Sandık") };
  const kademeAd = { nadir: t("Nadir"), destansi: t("Destansı"), efsane: t("Efsane") };
  const yuzde = (o) => String(o < 0.001 ? Math.round(o * 100000) / 1000 : Math.round(o * 1000) / 10).replace(".", ",");
  let html = `<summary>${escapeHtml(t("📦 Sandıklardan ve evlerden ne çıkar?"))}</summary>`;
  const satir = (metin) => { html += `<div>${escapeHtml(metin)}</div>`; };
  for (const k of SANDIK.turSira) {
    const T = SANDIK.turler[k];
    const sayilar = T.sayi.map((o, j) => o > 0 ? "×" + (j + 1) + " %" + yuzde(o) : "").filter(Boolean);
    satir(turAd[k] + " %" + yuzde(T.yol) + " · 🎁" + sayilar.join(" · "));
  }
  satir("👑 ×3: " + SANDIK.turSira.filter((k) => SANDIK.turler[k].bossOrta > 0)
    .map((k) => turAd[k] + " %" + yuzde(SANDIK.turler[k].bossOrta)).join(" · "));
  for (const [k, o] of SANDIK.olasilik) {
    satir(sim[k] + " " + ad[k] + " %" + yuzde(o) + (k === "kostum" ? " (" + kademeAd.efsane + ")" : ""));
  }
  if (typeof avciNadirYardimSatiri === "function") satir(avciNadirYardimSatiri(yuzde)); // AZR4: nadir sandığın üç dalı
  satir(SANDIK.elmasTablo.map(([n, o]) => (n >= SANDIK.keseDeger
    ? t("💎 Mücevher Kesesi: +{n} 💎", { n }) : (n === 1 ? "💎 " : "") + "×" + n) + " %" + yuzde(o)).join(" · "));
  for (const [k, o] of sandikSilahTablosu()) {
    const kd = sandikKademe("silah", Object.keys(GUNS).indexOf(k));
    satir(GUNS[k].name + " %" + yuzde(o) + " (" + kademeAd[kd] + ")");
  }
  if (typeof TAVA === "object") satir("🍳 " + t("Süreli tava") + " %" + yuzde(TAVA.sandikOlasilik) + " (" + kademeAd.efsane + ")"); // TAV1
  satir(sandikEsyaTablosu().map(([k, o]) => WEAPONS[k].icon + " %" + yuzde(o)).join(" · "));
  satir(t("Pahalı parçalar daha nadir çıkar. Pet, bot ve kalıcı silah sandıktan çıkmaz."));
  html += `<div>${escapeHtml(t("Her bölümde bir eve girilebilir; kapısı parlar."))}</div>`;
  html += `<div>${escapeHtml(t("Sandıklar satılmaz; yalnız oyunda bulunur."))}</div>`;
  tablo.innerHTML = html;
  tablo.addEventListener("click", (e) => e.stopPropagation());
  panel.appendChild(tablo);
}

// ---------- çizim ----------

// Çizilen kutu (UST1 defteri; açık sandığın resmi kutudan ~%15 yüksek): merkez (x, y), kutu tür boyunda
function sandikCizilenKutu(x, y, boy) {
  const b = boy === undefined ? SANDIK.turler.mucevher.boy : boy;
  return { x: x - b / 2 - 2, y: y + b / 2 - b * 1.15, w: b + 4, h: b * 1.15 };
}

// Süslerle aynı katman: kip "arka" oyuncunun arkasında kalanlar, "on" önünde kalanlar (ZEM3A)
function sandiklariCiz(ctx, kip) {
  if (!game || !sandikAcik()) return;
  const cam = game.camera || { x: 0, y: 0 }, W = game.W || 0, H = game.H || 0, Z = window.ZEM3A;
  const simdi = performance.now();
  if (game.ev) evCiz(ctx, kip, cam, W, H, Z, simdi);
  for (const s of game.sandiklar || []) {
    if (s.tur !== "sandik" || (s.boss && s.t < s.dus)) continue;
    const b = SANDIK.turler[sandikCesit(s)].boy;
    if (s.x + b < cam.x || s.x - b > cam.x + W || s.y + b < cam.y || s.y - b * 1.5 > cam.y + H) continue;
    const bx = s.x - b / 2, by = s.y - b / 2;
    const on = Z ? Z.onKutu(bx, by, b, b, s.y + b / 2) : false;
    if (kip === "arka" && on) continue;
    if (kip === "on" && !on) continue;
    const eski = ctx.globalAlpha;
    if (on) { const a = Z.alfa(s, bx, by, b, b); if (a !== 1) ctx.globalAlpha = eski * a; }
    sandikCiz(ctx, s, simdi);
    ctx.globalAlpha = eski;
  }
  if (kip === "on" && typeof sandikEfektCiz === "function") sandikEfektCiz(ctx, simdi); // SAN1: açılma efektleri (sandik-efekt.js)
}

function _sandikParca(cesit) {
  const T = SANDIK.turler[cesit] || SANDIK.turler.orta;
  const yuklu = (P) => typeof gorsel === "function" && gorsel(P.taban) && gorsel(P.kapak) && gorsel(P.acik);
  const P = yuklu(T.parca) ? T.parca : yuklu(SANDIK.turler.orta.parca) ? SANDIK.turler.orta.parca : null;
  return { P, o: T.boy / (P ? P.olcekEn : T.parca.olcekEn) };
}

function sandikCiz(ctx, s, simdi) {
  const b = SANDIK.turler[sandikCesit(s)].boy, alt = s.y + b / 2;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  const D = SANDIK.bossDusus, td = s.boss && !az ? s.t - s.dus : Infinity;
  if (td < 0) return;
  const k = Math.min(1, td / D.sure), golge = 0.35 + 0.65 * k;
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.beginPath(); ctx.ellipse(s.x, alt - 2, b * 0.46 * golge, b * 0.12 * golge, 0, 0, Math.PI * 2); ctx.fill();
  if (s.nadir && typeof sandikNadirHaleCiz === "function") sandikNadirHaleCiz(ctx, s.x, alt, b, simdi, s.acik ? 0.5 * k : k); // AZR1c: mor/altın halka ve parıltı (sandik-efekt.js)
  if (td < D.sure) {
    ctx.translate(0, -((1 - k) ** 2) * 180);
    ctx.globalAlpha *= Math.min(1, 2 * k);
  } else if (td < D.sure + D.ezilme) {
    const q = (td - D.sure) / D.ezilme, e = 1 + 2.70158 * (q - 1) ** 3 + 1.70158 * (q - 1) ** 2;
    ctx.translate(s.x, alt);
    ctx.scale(1.25 - 0.25 * e, 0.75 + 0.25 * e);
    ctx.translate(-s.x, -alt);
  }
  _sandikGovdeCiz(ctx, s, simdi);
  ctx.restore();
}

function _sandikGovdeCiz(ctx, s, simdi) {
  const cesit = sandikCesit(s), b = SANDIK.turler[cesit].boy, { P, o } = _sandikParca(cesit);
  const alt = s.y + b / 2, az = typeof aeAzHareket === "function" && aeAzHareket();
  const im = (k) => (k && typeof gorsel === "function" ? gorsel(k) : null);
  const taban = P && im(P.taban), kapak = P && im(P.kapak);
  const ciz = (k, alfa) => { // birleşik resim: alt-orta hizalı, aynı ölçek
    const r = im(k);
    if (!r) return false;
    const w = r.naturalWidth * o, h = r.naturalHeight * o, e = ctx.globalAlpha;
    ctx.globalAlpha = e * alfa;
    ctx.drawImage(r, s.x - w / 2, alt - h, w, h);
    ctx.globalAlpha = e;
    return true;
  };
  if (!s.acik) {
    if (!az) { // hafif parıltı, 2 sn dönemli
      const nabiz = 0.5 + 0.5 * Math.sin((simdi / 2000) * Math.PI * 2 + s.x * 0.01);
      const g = ctx.createRadialGradient(s.x, alt - b * 0.45, 0, s.x, alt - b * 0.45, b * 0.85);
      const renk = cesit === "mucevher" ? "192, 132, 252" : "253, 224, 71";
      const alfa = (0.18 + 0.22 * nabiz) * (cesit === "kucuk" ? 0.5 : 1);
      g.addColorStop(0, `rgba(${renk}, ${alfa})`);
      g.addColorStop(1, `rgba(${renk}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, alt - b * 0.45, b * 0.85, 0, Math.PI * 2); ctx.fill();
    }
    if (!ciz(P && P.kapali, 1) && !(taban && kapak && sandikParcaCiz(ctx, s, 0)) && !ciz("donati-sandik", 1)) sandikYedekCiz(ctx, s, false);
    if (s.ilerleme > 0) { // açma halkası
      const f = Math.min(1, s.ilerleme / SANDIK.acmaSure), cy = alt - b * 0.45, r = b * 0.66;
      ctx.save();
      ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath(); ctx.arc(s.x, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#fde047";
      ctx.beginPath(); ctx.arc(s.x, cy, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    return;
  }
  const t01 = (simdi - (s.acZaman || 0)) / (SANDIK.kapakSure * 1000);
  if (!az && t01 < 1 && taban && kapak) { sandikParcaCiz(ctx, s, t01); return; }
  if (!ciz(P && P.acik, 0.85) && !ciz("donati-sandik", 0.6)) sandikYedekCiz(ctx, s, true);
}

// Ev (büyük süslerle aynı katman kuralı: oyuncu evin arkasındayken ev önde ve solar). Taban resmi kutusuna; arandıysa açık kapı
// parçası tabandaki yerinde. Kod çizimi yalnız gölge, kapı parıltısı ve bekleme halkası; resim yoksa ev çizilmez.
function evCiz(ctx, kip, cam, W, H, Z, simdi) {
  const ev = game.ev;
  if (ev.x + ev.w < cam.x || ev.x > cam.x + W || ev.y + ev.h < cam.y || ev.y > cam.y + H) return;
  const alt = ev.y + ev.h * 0.92; // ayak izinin alt kenarı
  const on = Z ? Z.onKutu(ev.x, ev.y, ev.w, ev.h, alt) : false;
  if (kip === "arka" && on) return;
  if (kip === "on" && !on) return;
  const taban = typeof gorsel === "function" ? gorsel("pr-ev-" + ev.k + "-taban") : null;
  if (!taban) return;
  const eski = ctx.globalAlpha;
  if (on) { const a = Z.alfa(ev, ev.x, ev.y, ev.w, ev.h); if (a !== 1) ctx.globalAlpha = eski * a; }
  else ev._solma = 1;
  const az = typeof aeAzHareket === "function" && aeAzHareket(), tab = SANDIK.evler[ev.k];
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.beginPath(); ctx.ellipse(ev.x + ev.w / 2, alt - 2, ev.w * 0.44, ev.h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.drawImage(taban, ev.x, ev.y, ev.w, ev.h);
  const pw = tab.kapiEn * ev.w, ph = pw * ev.kapiOran, px = ev.x + tab.kapiYer[0] * ev.w, py = ev.y + tab.kapiYer[1] * ev.h;
  if (ev.acik) {
    const kapi = gorsel("pr-ev-" + ev.k + "-kapi");
    if (kapi) ctx.drawImage(kapi, px, py, pw, ph);
  } else {
    const cx = ev.kapi.x, cy = py + ph * 0.55, r = Math.max(pw, ph) * 0.75;
    const nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin((simdi / 2000) * Math.PI * 2 + ev.x * 0.01);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(253, 224, 71, ${0.24 + 0.26 * nabiz})`);
    g.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    if (ev.ilerleme > 0) { // bekleme halkası kapının üstünde
      const f = Math.min(1, ev.ilerleme / SANDIK.evBekleme), hr = Math.max(18, pw * 0.42);
      ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath(); ctx.arc(cx, cy, hr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#fde047";
      ctx.beginPath(); ctx.arc(cx, cy, hr, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = eski;
}

// "İçeride arıyor…" perdesi (HUD üstünde, ekran uzayında): kenarlardan kararma, ortada arama simgesi ve metin.
// Az harekette perde kurulmaz (_evGir), bu yüzden burada hareket ayrımı yok; açılış ve kapanış 0,2 sn'de yumuşar.
function evPerdeCiz(ctx) {
  const pd = game && game.evPerde;
  if (!pd || !game.W || !game.H) return;
  const W = game.W, H = game.H, gecen = pd.sure - pd.kalan;
  const k = Math.max(0, Math.min(1, gecen / 0.2, pd.kalan / 0.2));
  const R = Math.hypot(W, H) / 2;
  ctx.save();
  ctx.globalAlpha = k;
  const g = ctx.createRadialGradient(W / 2, H / 2, R * 0.12, W / 2, H / 2, R);
  g.addColorStop(0, "rgba(8, 4, 18, 0.2)");
  g.addColorStop(1, "rgba(8, 4, 18, 0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const cy = H * 0.42;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const simge = typeof gorsel === "function" ? gorsel("ui-ev-ara") : null;
  if (simge) ctx.drawImage(simge, W / 2 - 48, cy - 48, 96, 96);
  else { ctx.font = "800 44px Nunito, sans-serif"; ctx.fillText("🏠🔎", W / 2, cy); }
  ctx.font = "800 20px Nunito, sans-serif";
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10, 5, 24, 0.85)"; ctx.fillStyle = "#fff";
  const metin = t("İçeride arıyor…");
  ctx.strokeText(metin, W / 2, cy + 72);
  ctx.fillText(metin, W / 2, cy + 72);
  ctx.restore();
}

// Taban + kapak (ANM2 parça kalıbı). a: 0 kapalı … 1 açık (kapak menteşesinden türün parça açısı derece döner).
// Üçte-bir bakışta kapağın derinliği ekranda cos θ, dikliği sin θ ile görünür: dikey ölçek cos θ − 0,8·sin θ.
function sandikParcaCiz(ctx, s, a) {
  const cesit = sandikCesit(s), b = SANDIK.turler[cesit].boy, { P, o } = _sandikParca(cesit), alt = s.y + b / 2;
  if (!P) return false;
  const taban = gorsel(P.taban), kapak = gorsel(P.kapak);
  if (!taban || !kapak) return false;
  const tw = taban.naturalWidth * o, th = taban.naturalHeight * o;
  const kw = kapak.naturalWidth * o, kh = kapak.naturalHeight * o;
  const tUst = alt - th;
  ctx.drawImage(taban, s.x - tw / 2, tUst, tw, th);
  const kx = s.x - kw / 2, ky = tUst + P.kapakBiner * o - kh;
  const mx = kx + P.mentese[0] * kw, my = ky + P.mentese[1] * kh;
  const e = Math.max(0, Math.min(1, a)), yum = 1 - (1 - e) * (1 - e) * (1 - e); // yavaşlayarak açılır
  const th0 = (P.aci * Math.PI / 180) * yum, sy = Math.cos(th0) - 0.8 * Math.sin(th0);
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(1, Math.abs(sy) < 0.02 ? 0.02 * Math.sign(sy || 1) : sy);
  ctx.translate(-mx, -my);
  ctx.drawImage(kapak, kx, ky, kw, kh);
  ctx.restore();
  return true;
}

// Resim yüklenmezse yedek (kod çizimi): kahverengi kutu, altın şerit
function sandikYedekCiz(ctx, s, acik) {
  const b = SANDIK.turler[sandikCesit(s)].boy, x = s.x - b / 2, y = s.y - b / 2 + b * 0.25, w = b, h = b * 0.7;
  ctx.save();
  if (acik) ctx.globalAlpha *= 0.6;
  ctx.fillStyle = "#8b5a2b"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#fbbf24"; ctx.fillRect(x, y + h * 0.38, w, h * 0.12); ctx.fillRect(x + w * 0.44, y, w * 0.12, h);
  ctx.strokeStyle = "#3f2a14"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function sandikPikapAd(p) {
  if (p.kind === "silah") {
    const k = Object.keys(GUNS)[p.value];
    return k ? GUNS[k].name : "";
  }
  if (p.kind === "tava") return t("🍳 Tava"); // TAV1
  if (p.kind === "azirh") return "🛡️ " + t("Avcı zırhı"); // AZR1c
  if ((p.kind === "nsilah" || p.kind === "taki") && typeof avciNadirPikapAd === "function") return avciNadirPikapAd(p); // AZR4
  if (p.kind === "kostum") return t("Kostüm");
  if (p.kind === "elmas" && p.value >= SANDIK.keseDeger) return p.value + " 💎";
  return "";
}

// FIX5: uçan ganimetin iniş noktasına (p.x, p.y) göre çizim konumu; uçmuyorsa null. drawPickup gölgeyi, ışıltıyı ve belirme
// pop'unu, sandikPikapAlti gövdeyi buna göre koyar. gizli: henüz sandıktan çıkmadı; dx, dy: gövde; gx, gy: yerdeki izdüşüm
// (tepe yüksekliği yok); yuk: havadaki yükseklik / ucusTepe.
function sandikUcusKonum(p) {
  if (!(p.ucus > 0)) return null;
  const gecen = p.ucusT - p.ucus, bas = p.ucusT - SANDIK.ucusSure - SANDIK.sekme.sure;
  if (gecen < bas - 1e-9) return { gizli: true, dx: 0, dy: 0, gx: 0, gy: 0, yuk: 0 };
  const k = Math.max(0, (gecen - bas) / SANDIK.ucusSure);
  if (k < 1) {
    const f = 1 - (1 - k) ** 2;
    const gx = (p.x0 - p.x) * (1 - f), gy = (p.y0 - p.y) * (1 - f);
    const h = SANDIK.ucusTepe * 4 * k * (1 - k);
    return { gizli: false, dx: gx, dy: gy - h, gx, gy, yuk: h / SANDIK.ucusTepe };
  }
  const q = (gecen - bas - SANDIK.ucusSure) / SANDIK.sekme.sure;
  const dy = -SANDIK.sekme.yuk * 4 * q * (1 - q);
  return { gizli: false, dx: 0, dy, gx: 0, gy: 0, yuk: Math.max(0, -dy / SANDIK.ucusTepe) };
}

function sandikPikapAlti(ctx, p) {
  const kd = sandikKademe(p.kind, p.value), renk = SANDIK.kademeRenk[kd];
  const az = typeof aeAzHareket === "function" && aeAzHareket(), simdi = performance.now();
  const u = sandikUcusKonum(p);
  if (u) {
    if (u.gizli) return true;
    const gecen = p.ucusT - p.ucus, bas = p.ucusT - SANDIK.ucusSure - SANDIK.sekme.sure;
    const k = Math.max(0, (gecen - bas) / SANDIK.ucusSure);
    if (k < 1 && renk) {
      const yay = (q) => {
        const f = 1 - (1 - q) ** 2;
        return [(p.x0 - p.x) * (1 - f), (p.y0 - p.y) * (1 - f) - SANDIK.ucusTepe * 4 * q * (1 - q)];
      };
      ctx.save();
      ctx.fillStyle = renk;
      const alfa = ctx.globalAlpha;
      for (let j = 1; j <= 2; j++) {
        const q = k - j * 0.1;
        if (q < 0) continue;
        const [x, y] = yay(q);
        ctx.globalAlpha = alfa * (j === 1 ? 0.35 : 0.18);
        ctx.beginPath(); ctx.arc(x, y, j === 1 ? 6 : 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.translate(u.dx, u.dy);
  }
  if (renk) {
    const efsane = kd === "efsane", yuksek = efsane || kd === "destansi", silah = p.kind === "silah" || p.kind === "tava"; // TAV1
    const r = silah ? (efsane ? 30 : 28) : (efsane ? 24 : 20);
    const tabanAlfa = silah ? 0.6 : 0.45;
    const alfa = az ? tabanAlfa : tabanAlfa + 0.1 * Math.sin(simdi / 250);
    ctx.save();
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, renk + Math.round(alfa * 255).toString(16).padStart(2, "0"));
    g.addColorStop(1, renk + "00");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    // FIX5: Kademe halkası gövdenin altında belirgin kalır.
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, silah ? 22 : 17, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(10, 5, 24, 0.55)"; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.globalAlpha *= az ? 0.9 : 0.75 + 0.2 * Math.sin(simdi / 300);
    ctx.strokeStyle = renk; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
    if (yuksek) {
      const h = efsane ? 70 : 40, w = efsane ? 14 : 10;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const sutun = ctx.createLinearGradient(0, 0, 0, -h);
      sutun.addColorStop(0, renk + "8c"); sutun.addColorStop(1, renk + "00");
      ctx.fillStyle = sutun; ctx.fillRect(-w / 2, -h, w, h);
      if (efsane) {
        ctx.strokeStyle = renk; ctx.lineWidth = 1.5;
        const eski = ctx.globalAlpha;
        for (let j = 0; j < 3; j++) {
          const faz = simdi / 450 + j * 2, x = (j - 1) * 12, y = -12 - j * 19 - (az ? 0 : 4 * Math.sin(faz));
          const rr = 3 + j % 2;
          ctx.globalAlpha = eski * (az ? 1 : 0.65 + 0.35 * Math.sin(faz));
          ctx.beginPath();
          ctx.moveTo(x, y - rr); ctx.lineTo(x, y + rr); ctx.moveTo(x - rr, y); ctx.lineTo(x + rr, y); ctx.stroke();
        }
      }
      ctx.restore();
      const ad = sandikPikapAd(p);
      ctx.font = "800 11px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10, 5, 24, 0.85)"; ctx.fillStyle = renk;
      ctx.strokeText(ad, 0, -26); ctx.fillText(ad, 0, -26);
    }
    ctx.restore();
  }
  if (p.kind === "elmas" && p.value >= SANDIK.keseDeger) {
    return typeof gorselKutuya === "function" && gorselKutuya(ctx, "pk-kese", -15, -15, 30, 29);
  }
  return false;
}

// AZR1c: zırh pikabı: kademe renginde kalkan (avcıdan bağımsız, resim yok); nadirde altın parıltı ve dönen yıldız
function _sandikAzirhCiz(ctx, p) {
  const H = typeof HZR === "object" && HZR ? HZR : null;
  let sira = Math.floor(Number(p.value));
  if (!Number.isFinite(sira)) sira = 0;
  sira = Math.max(0, Math.min(2, sira));
  const kademe = H && Array.isArray(H.kademeSira) ? H.kademeSira[sira] : "siradan";
  const renk = (H && H.renk && H.renk[kademe]) || "#9ca3af";
  const az = typeof aeAzHareket === "function" && aeAzHareket(), simdi = performance.now();
  ctx.save();
  if (sira >= 2) { // nadir: nabız gibi atan altın parıltı
    const nabiz = az ? 0.5 : 0.5 + 0.5 * Math.sin(simdi / 220);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
    g.addColorStop(0, `rgba(255, 214, 64, ${0.3 + 0.25 * nabiz})`);
    g.addColorStop(1, "rgba(255, 214, 64, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
  }
  // kalkan (HUD kalkanıyla aynı biçim, 2 kat)
  ctx.beginPath();
  ctx.moveTo(0, -12.8); ctx.lineTo(10.4, -9.2); ctx.lineTo(10.4, -0.8);
  ctx.bezierCurveTo(10.4, 5.6, 6, 10.4, 0, 12.8);
  ctx.bezierCurveTo(-6, 10.4, -10.4, 5.6, -10.4, -0.8);
  ctx.lineTo(-10.4, -9.2); ctx.closePath();
  ctx.fillStyle = renk; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = "rgba(10, 5, 24, 0.75)"; ctx.stroke();
  // orta şerit
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 9.5);
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255, 255, 255, 0.45)"; ctx.stroke();
  if (sira >= 2) { // köşede dönen yıldız
    const rr = az ? 4 : 3.5 + 1.2 * Math.sin(simdi / 180);
    ctx.translate(8, -10); ctx.rotate(az ? 0 : simdi / 400);
    ctx.lineWidth = 1.6; ctx.strokeStyle = "#fff7d6";
    ctx.beginPath(); ctx.moveTo(-rr, 0); ctx.lineTo(rr, 0); ctx.moveTo(0, -rr); ctx.lineTo(0, rr); ctx.stroke();
  }
  ctx.restore();
}

// Sandık pikapları (drawPickupGovde içinden; ctx pikabın merkezine taşınmış): eşya kesesi, silah + ⏳ rozeti
function sandikPikapCiz(ctx, p) {
  if (p.kind === "esya") {
    if (typeof gorselKutuya === "function" && gorselKutuya(ctx, "pk-esya", -14, -15, 28, 30)) return;
    const k = Object.keys(WEAPONS)[p.value];
    ctx.font = "800 20px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(k ? WEAPONS[k].icon : "🎁", 0, 0);
  } else if (p.kind === "silah") {
    const k = Object.keys(GUNS)[p.value];
    const resim = k && typeof gorselKutuya === "function" && gorselKutuya(ctx, "silah-" + k, -18, -12, 36, 24);
    if (!resim) {
      if (k && typeof drawGunShape === "function") { ctx.save(); drawGunShape(ctx, k, 1); ctx.restore(); }
      else { ctx.font = "800 20px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🔫", 0, 0); }
    }
    if (!(typeof gorselKutuya === "function" && gorselKutuya(ctx, "ui-sureli", 6, -18, 14, 14))) {
      ctx.font = "800 11px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("⏳", 13, -11);
    }
  } else if (p.kind === "tava") { // TAV1
    if (typeof tavaPikapCiz === "function") tavaPikapCiz(ctx, p); // TAV1
    else { ctx.font = "800 20px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🍳", 0, 0); } // TAV1
  } else if ((p.kind === "nsilah" || p.kind === "taki") && typeof avciNadirPikapCiz === "function") { // AZR4
    avciNadirPikapCiz(ctx, p);
  } else if (p.kind === "azirh") { // AZR1c
    _sandikAzirhCiz(ctx, p);
  } else if (p.kind === "kostum") {
    if (typeof gorselKutuya === "function" && gorselKutuya(ctx, "pk-kostum", -14, -16, 28, 31)) return;
    ctx.font = "800 20px Nunito, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("✨", 0, 0);
  }
}
