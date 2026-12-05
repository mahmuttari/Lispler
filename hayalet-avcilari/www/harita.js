/* ============================================================
   HAYALET AVCILARI — DOSTLUK HARİTASI (HRT1): 50 kaotik yırtık parça
   Dünya Turu'nun 1–50. ülkeleri birer parça verir (boss düşürür; bölüm sonunda yerde kaldıysa kendiliğinden gelir),
   51. ülkede parça yerine fener ışığı bulunur. Sahiplik yalnız ülke damgasından okunur: kayda ve ağa yeni alan eklenmez;
   "görüldü" izi yalnız süs için localStorage'dadır. Parçanın içi ChatGPT'nin H10 resmidir (hikaye-harita); kod yalnız
   maskeler, kenar ve gölge çizer. Biçim verisi harita-veri.js'te (üretici: araclar/harita_uret.mjs).
   Yükleme sırası: hikaye.js → harita-veri.js → harita.js → game.js. Sınama: test/hrt1.test.mjs.
   ============================================================ */
const HARITA_PARCA_SAYISI = 50;
const HARITA_PERDE_MS = 2400;
const HARITA_UCUS_MS = 700;
const HARITA_GORULEN_ANAHTAR = "hayaletAvcilariHaritaGorulen";
let haritaCizimSayaci = 0;
// Ülke damgalarından parça sahipliğini, bilmece durumunu ve feneri çıkarır.
function haritaDurum(k = hikayeKayit()) {
  const parcalar = HARITA_VERI.sira.map((parca, i) => ({
    sira: i + 1,
    parca,
    sahip: !!k.damgalar[ulkeSirada(i + 1).kod],
    canli: !!(k.bilmeceler || {})[Math.ceil((i + 1) / 5)]
  }));
  return { parcalar, fener: !!k.damgalar[ulkeSirada(51).kod], acik: parcalar.filter(p => p.sahip).length };
}

// Geçerli parça sıralarını tekilleştirip küçükten büyüğe dizer.
function haritaSiralar(dizi) {
  return [...new Set(dizi.filter(n => Number.isInteger(n) && n >= 1 && n <= 50))].sort((a, b) => a - b);
}

// Daha önce gösterilmiş parçaları yerel depodan okur; hata olursa boş liste döndürür.
function haritaGorulen() {
  try {
    return haritaSiralar((localStorage.getItem(HARITA_GORULEN_ANAHTAR) || "").split(",").map(Number));
  } catch (_) {
    return [];
  }
}

// Gösterilen parçaları öncekilerle birleştirip yerel depoya yazar.
function haritaGorulduYaz(dizi) {
  try {
    localStorage.setItem(HARITA_GORULEN_ANAHTAR, haritaSiralar([...haritaGorulen(), ...dizi]).join(","));
  } catch (_) {}
}

// Her parçanın açısını ve kaymasını tohumlu üreteçle sabit tutar.
function haritaParcaDurus(i) {
  const r = mulberry32(HARITA_VERI.tohum * 1000 + i);
  return { aci: (r() * 2 - 1) * 1.4, dx: (r() * 2 - 1) * 0.004, dy: (r() * 2 - 1) * 0.004 };
}

// Yollar resim pikseli uzayında bir kez hazırlanır.
const haritaYollar = HARITA_VERI.parca.map(p => {
  const yol = new Path2D();
  yol.moveTo(p[0] / 2, p[1] / 2);
  for (let j = 2; j < p.length; j += 2) yol.lineTo(p[j] / 2, p[j + 1] / 2);
  yol.closePath();
  return yol;
});

// Bir parçayı gölgesi, kırpılmış görseli ve kâğıt kenarıyla çizer.
function haritaParcaCiz(ctx, im, i, canli, W, H, kenar, durus, ox = 0, oy = 0) {
  const sx = W / 1024,
    sy = H / 683,
    yol = haritaYollar[i];
  const [x0, y0, x1, y1] = HARITA_VERI.kutu[i].map(n => n / 2);
  const x = Math.max(0, x0 - 4),
    y = Math.max(0, y0 - 4);
  const w = Math.min(1024, x1 + 4) - x,
    h = Math.min(683, y1 + 4) - y;
  if (durus) {
    const d = haritaParcaDurus(i),
      [nx, ny] = HARITA_VERI.nokta[i].map(n => (n * W) / 2048);
    ctx.translate(nx + d.dx * W, ny + d.dy * W);
    ctx.rotate((d.aci * Math.PI) / 180);
    ctx.translate(-nx, -ny);
  }
  ctx.scale(sx, sy);
  ctx.translate(-ox, -oy);
  ctx.fillStyle = "rgba(0,0,0,.45)";
  ctx.shadowColor = "rgba(0,0,0,.45)";
  ctx.shadowBlur = W * 0.012;
  ctx.shadowOffsetY = W * 0.005;
  ctx.fill(yol);
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  // İçerik kırpılır, kâğıt kenarı ise yolun iki yanında kalır.
  ctx.save();
  ctx.clip(yol);
  ctx.drawImage(im, x, y, w, h, x, y, w, h);
  ctx.restore();
  ctx.lineJoin = "round";
  ctx.lineWidth = kenar / sx;
  ctx.strokeStyle = canli ? "#ffd166" : "#f4ead2";
  ctx.stroke(yol);
  ctx.resetTransform();
}

// Sahip olunan ve hariç tutulmayan parçaları harita tuvaline çizer.
function haritaTuvalCiz(cv, durum, secenek = {}) {
  const im = gorsel("hikaye-harita");
  if (!im) return false;
  const en = secenek.en ?? cv.clientWidth,
    dpr = secenek.dpr ?? Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(en * dpr),
    H = Math.round((en * dpr * 683) / 1024);
  if (cv.width !== W) cv.width = W;
  if (cv.height !== H) cv.height = H;
  const ctx = cv.getContext("2d");
  ctx.clearRect(0, 0, W, H);
  for (const p of durum.parcalar)
    if (p.sahip && !(secenek.haric || []).includes(p.sira))
      haritaParcaCiz(ctx, im, p.parca, p.canli, W, H, Math.max(1.5, en * 0.007) * dpr, true);
  haritaCizimSayaci++;
  return true;
}

// Uçuşta kullanılacak tek parçalık, kenar paylı tuvali hazırlar.
function haritaParcaTuvali(i, olcek) {
  const im = gorsel("hikaye-harita");
  if (!im) return null;
  const [x, y, X, Y] = HARITA_VERI.kutu[i].map(n => n / 2);
  const cv = document.createElement("canvas");
  cv.width = Math.ceil((X - x + 24) * olcek);
  cv.height = Math.ceil((Y - y + 24) * olcek);
  cv.dataset.x0 = x - 12;
  cv.dataset.y0 = y - 12;
  haritaParcaCiz(
    cv.getContext("2d"),
    im,
    i,
    false,
    1024 * olcek,
    683 * olcek,
    Math.max(1.5, 1024 * 0.007 * olcek),
    false,
    x - 12,
    y - 12
  );
  return cv;
}

// Silik harita arka planı ve çizim tuvali için HTML üretir.
function haritaSilikHtml() {
  return (
    `<img class="harita-silik" src="${escapeHtml(hikayeResimSrc("hikaye-harita"))}"` +
    ` alt="" draggable="false" aria-hidden="true">` +
    `<canvas class="harita-tuval" aria-hidden="true"></canvas>`
  );
}

// Defterdeki harita bölümünü sahiplik ve bilmece bilgileriyle oluşturur.
function haritaDefterHtml(v, k) {
  if (!gorsel("hikaye-harita")) return "";
  const d = haritaDurum(k),
    toplam = (v.bilmece || []).length || 10;
  const cozulen = Array.from({ length: toplam }, (_, i) => i + 1).filter(n => k.bilmeceler[n]).length;
  return (
    `<div class="defter-bolum defter-harita-bolum">` +
    `<div class="defter-harita" data-cozulen="${cozulen}" data-toplam="${toplam}" data-parca="50" data-acik="${d.acik}">` +
    `${haritaSilikHtml()}<span class="defter-fener" aria-hidden="true"></span></div></div>`
  );
}

// Her gösterimin kendi zamanlayıcıları vardır; kapanınca hepsi iptal edilir.
const haritaIsler = new WeakMap();
// Gösterime bağlı zamanlayıcı kurar; kap artık bağlı değilse işi çalıştırmaz.
function haritaSonra(kap, ms, fn) {
  let set = haritaIsler.get(kap);
  if (!set) haritaIsler.set(kap, (set = new Set()));
  const id = setTimeout(() => {
    set.delete(id);
    if (kap.isConnected) fn();
  }, ms);
  set.add(id);
  return id;
}

// Kapanan gösterimin zamanlayıcılarını ve animasyonlarını iptal eder.
function haritaIsleriSil(kap) {
  for (const id of haritaIsler.get(kap) || []) clearTimeout(id);
  haritaIsler.delete(kap);
  kap.getAnimations({ subtree: true }).forEach(a => a.cancel());
}

// Ses modülü hazırsa ilgili hikâye sesini çalar.
function haritaSes(ad) {
  if (typeof audio !== "undefined" && audio.hikayeSes) audio.hikayeSes(ad);
}

// Belirtilen konuma pırıltı ekler; kalıcı değilse 700 ms sonra kaldırır.
function haritaPariltiEkle(kap, x, y, kalici) {
  const im = hikayeAnimImg("hikaye-parilti", "harita-parilti", { fps: 8 });
  if (!im) return;
  im.style.left = x + "%";
  im.style.top = y + "%";
  kap.appendChild(im);
  if (!kalici) haritaSonra(kap, 700, () => im.remove());
}

// Parçayı hedef konuma uçurur ve iniş tamamlanınca geri çağrıyı çalıştırır.
function haritaUcur(kap, sira, secenek = {}) {
  const { sure = HARITA_UCUS_MS, gecikme = 0, tam = false, bitince = () => {} } = secenek;
  // Uçuşu başlatır ve parçanın hedef konumunu hesaplar.
  const basla = () => {
    const i = HARITA_VERI.sira[sira - 1],
      d = haritaParcaDurus(i),
      [nx, ny] = HARITA_VERI.nokta[i].map(n => n / 2);
    const W = kap.clientWidth,
      s = W / 1024,
      r = mulberry32(sira),
      a = (Math.floor(r() * 8) * Math.PI) / 4;
    // İniş efektlerini çalıştırır ve tamamlanmayı bildirir.
    const inis = () => {
      if (tam) {
        if (!animAzHareket()) {
          kap.classList.add("sars");
          haritaSonra(kap, 120, () => kap.classList.remove("sars"));
        }
        haritaSes("harita");
        haritaPariltiEkle(
          kap,
          (nx / 1024) * 100 + d.dx * 100,
          (ny / 683) * 100 + ((d.dy * W) / kap.clientHeight) * 100
        );
      }
      bitince();
    };
    if (animAzHareket()) {
      inis();
      return;
    }
    const cv = haritaParcaTuvali(i, s * Math.min(window.devicePixelRatio || 1, 2));
    if (!cv) {
      inis();
      return;
    }
    const x = Number(cv.dataset.x0),
      y = Number(cv.dataset.y0),
      [x0, y0, x1, y1] = HARITA_VERI.kutu[i].map(n => n / 2);
    cv.className = "harita-ucan";
    cv.dataset.sira = sira;
    Object.assign(cv.style, {
      left: x * s + d.dx * W + "px",
      top: y * s + d.dy * W + "px",
      width: (x1 - x0 + 24) * s + "px",
      height: (y1 - y0 + 24) * s + "px",
      transformOrigin: `${(nx - x) * s}px ${(ny - y) * s}px`
    });
    kap.appendChild(cv);
    const son = `translate(0px,0px) rotate(${d.aci}deg) scale(1)`;
    cv.style.transform = son;
    cv.animate(
      [
        {
          transform:
            `translate(${Math.cos(a) * W * 0.55}px,${Math.sin(a) * W * 0.55}px) ` +
            `rotate(${r() < 0.5 ? -35 : 35}deg) scale(2)`,
          opacity: 0
        },
        { opacity: 1, offset: 0.15 },
        { transform: son, opacity: 1 }
      ],
      { duration: sure, easing: "cubic-bezier(.2,.9,.25,1.12)", fill: "forwards" }
    );
    haritaSonra(kap, sure, () => {
      cv.className = "harita-inen";
      inis();
    });
  };
  if (gecikme) haritaSonra(kap, gecikme, basla);
  else basla();
}

// Sahip olunan parçaları çizer, görülmemişleri ve yeni parçayı sırayla uçurur.
function haritaGoster(kap, d, yeni, gecikme = 0, bitince = () => {}, yagissiz = false) {
  if (yeni >= 1 && yeni <= 50) d.parcalar[yeni - 1].sahip = true;
  d.acik = d.parcalar.filter(p => p.sahip).length;
  const gorulen = haritaGorulen(),
    gorulmemis = d.parcalar.filter(p => p.sahip && p.sira !== yeni && !gorulen.includes(p.sira)).map(p => p.sira),
    // Süreli (otomatik) perdede yağış yok: görülmemişler yerinde çizilip görüldü sayılır, yalnız yeni parça uçar. Yağış + uçuş
    // 2,3 sn'ye varır; perde 1,3–1,9 sn görünür, yeni parça damga ya da uçak perdesi açılmadan inebilsin.
    yagis = yagissiz ? [] : gorulmemis;
  if (yagissiz) haritaGorulduYaz(gorulmemis);
  const ucacak = [...yagis, ...(yeni >= 1 && yeni <= 50 ? [yeni] : [])];
  const cv = kap.querySelector(".harita-tuval");
  // Yerleşen parçaları çizer; metin yalnız inmemiş yeni parçayı eksik sayar.
  const ciz = haric => {
    haritaTuvalCiz(cv, d, { en: kap.clientWidth, haric });
    const n = d.acik - haric.length;
    kap.dataset.acik = n;
    const sayac = kap.querySelector(".harita-sayac bdi");
    if (sayac) sayac.textContent = d.acik - (haric.includes(yeni) ? 1 : 0) + "/50";
  };
  ciz(ucacak);
  if (!ucacak.length) {
    bitince();
    return [];
  }
  let kalan = ucacak.length;
  // Son inişte geçici tuvallerin yerine haritayı çizer ve gösterimi kaydeder.
  const son = () => {
    if (--kalan === 0) {
      ciz([]);
      kap.querySelectorAll(".harita-inen").forEach(c => c.remove());
      haritaGorulduYaz(ucacak);
      bitince();
    }
  };
  if (animAzHareket()) {
    haritaSonra(kap, Math.min(gecikme, 150), () => {
      if (yeni >= 1 && yeni <= 50) haritaUcur(kap, yeni, { tam: true, bitince: () => {} });
      kalan = 1;
      son();
    });
  } else {
    const aralik = Math.min(70, 1100 / Math.max(1, yagis.length));
    // Büyük göçlerde aynı anda en fazla on uçan tuval tutulur.
    const sure = Math.min(420, aralik * 10);
    yagis.forEach((n, j) => haritaUcur(kap, n, { sure, gecikme: gecikme + j * aralik, bitince: son }));
    if (yeni >= 1 && yeni <= 50)
      haritaUcur(kap, yeni, {
        tam: true,
        gecikme: gecikme + (yagis.length ? (yagis.length - 1) * aralik + sure : 0),
        bitince: son
      });
  }
  return ucacak;
}

// Defter haritasını genişliği hazır olduğunda kurar.
function haritaDefterKur(el) {
  const kap = el.querySelector(".defter-harita");
  if (!kap) return;
  // Kap görünür ve ölçülebilir olduğunda haritayı gösterir.
  const kur = () => {
    if (kap.isConnected && kap.clientWidth) haritaGoster(kap, haritaDurum());
  };
  if (kap.clientWidth) kur();
  else requestAnimationFrame(kur);
}

let haritaPerdeDurum = null,
  haritaOto = 0,
  haritaJeton = 0;
// Harita perdesini açar ve parçaların gösterimini başlatır.
function haritaPerdeAc(secenek = {}) {
  if (!gorsel("hikaye-harita")) return false;
  try {
    if (localStorage.getItem("hayaletAvcilariHikayeSahnesiz") === "1") return false;
  } catch (_) {}
  const el = document.getElementById("tur-harita");
  if (!el) return false;
  haritaPerdeTemizle();
  const { yeni, elle } = secenek,
    d = haritaDurum(),
    ikon = gorsel("ikon-harita");
  el.innerHTML =
    `<div class="harita-kart" role="img" aria-label="${escapeHtml(t("Dostluk Haritası"))}" data-parca="50">` +
    haritaSilikHtml() +
    `<span class="harita-sayac">` +
    (ikon ? `<img class="harita-sayac-ikon" alt="" src="${escapeHtml(ikon.src)}">` : "🗺️") +
    ` <bdi dir="ltr"></bdi></span>` +
    (elle ? `<button class="harita-kapat" type="button" aria-label="${escapeHtml(t("Kapat"))}">✕</button>` : "") +
    `</div>`;
  el.classList.add("active");
  el.classList.toggle("elle", !!elle);
  const kap = el.firstElementChild;
  haritaPerdeDurum = { kap, iz: [], durakladi: false };
  el.onclick = e => {
    if (elle || kap.contains(e.target)) haritaPerdeKapat();
  };
  if (yeni === 51 || d.fener) {
    kap.classList.add("fener");
    haritaPariltiEkle(kap, (HARITA_VERI.fener[0] / 2048) * 100, (HARITA_VERI.fener[1] / 1366) * 100, true);
    if (yeni === 51) haritaSes("fener");
  }
  // Damga açıksa uçuş damga kalkınca başlar. Süre damganın açılışından sayılır: istemcide damga kutlamayla aynı anda açılır,
  // perde 250–350 ms sonra gelir (sabit TUR_DAMGA_MS + 50 eklenirse parça, uçak perdesi açılmadan inemiyordu).
  const gecikme = document.getElementById("tur-damga").classList.contains("active")
    ? Math.max(0, ((game.gec1 && game.gec1.bas) || performance.now()) + TUR_DAMGA_MS + 50 - performance.now())
    : 0;
  haritaPerdeDurum.iz = haritaGoster(kap, d, yeni, gecikme, () => {
    if (yeni === 50) {
      showToast(t("🗺️ Dostluk Haritası tamamlandı!"));
      haritaSes("rozet");
    }
  }, !elle);
  if (!elle) haritaSonra(kap, HARITA_PERDE_MS, haritaPerdeKapat);
  return true;
}

// Perdeyi kapatır, işleri temizler ve gerekiyorsa oyunu sürdürür.
function haritaPerdeKapat() {
  const el = document.getElementById("tur-harita"),
    p = haritaPerdeDurum;
  haritaPerdeDurum = null;
  if (p) {
    haritaIsleriSil(p.kap);
    haritaGorulduYaz(p.iz);
    if (p.durakladi && game.running) hikayeDevam(true);
  }
  if (el) {
    el.classList.remove("active", "elle");
    el.querySelectorAll("canvas").forEach(c => (c.width = 0));
    el.innerHTML = "";
    el.onclick = null;
  }
}

// Bekleyen otomatik açılışı geçersiz kılar ve mevcut perdeyi kapatır.
function haritaPerdeTemizle() {
  clearTimeout(haritaOto);
  haritaOto = 0;
  haritaJeton++;
  haritaPerdeKapat();
  if (typeof game !== "undefined" && !game.running) haritaCipGuncelle();
}

let haritaCipOnbellek = null;
// Harita çipinin sayısını ve küçük görselini günceller; gereksiz çizimi önler.
function haritaCipGuncelle() {
  const el = document.getElementById("harita-cip");
  if (!el) return;
  el.style.display = game.dunyaTuru && game.running ? "" : "none";
  if (el.style.display === "none") return;
  const d = haritaDurum();
  if (game.haritaToplandi && game.level <= 50 && !d.parcalar[game.level - 1].sahip) {
    d.parcalar[game.level - 1].sahip = true;
    d.acik++;
  }
  el.querySelector(".harita-cip-sayi").textContent = String(d.acik).padStart(2, "0");
  el.setAttribute("aria-label", t("Dostluk Haritası"));
  const im = gorsel("hikaye-harita"),
    ikon = gorsel("ikon-harita"),
    cv = el.querySelector("canvas"),
    anahtar = d.parcalar.map(p => +p.sahip).join("");
  if (haritaCipOnbellek?.im === im && haritaCipOnbellek?.ikon === ikon && haritaCipOnbellek?.anahtar === anahtar)
    return;
  haritaCipOnbellek = { im, ikon, anahtar };
  const ctx = cv.getContext("2d");
  ctx.clearRect(0, 0, 56, 38);
  if (im) {
    ctx.fillStyle = "#cdb98c";
    ctx.fillRect(0, 0, 56, 38);
    ctx.globalAlpha = 0.28;
    ctx.drawImage(im, 0, 0, 56, 38);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.scale(56 / 1024, 38 / 683);
    const yol = new Path2D();
    for (const p of d.parcalar) if (p.sahip) yol.addPath(haritaYollar[p.parca]);
    ctx.clip(yol);
    ctx.drawImage(im, 0, 0, 1024, 683);
    ctx.restore();
  } else ctx.drawImage(ikon || hikayeSimgeResmi("🗺️"), 9, 0, 38, 38);
}

// Oyun uygunsa elle harita perdesini açar ve gerekirse oyunu duraklatır.
function haritaCipTikla() {
  if (
    !game.running ||
    game.paused ||
    game.gec1 ||
    game.levelTransitioning ||
    game._turGeciste ||
    game.devamBekliyor ||
    document.querySelector(".hikaye-perde.active,.screen.modal.active,#tur-harita.active")
  )
    return;
  const durakladi = !online.mode && hikayeDuraklat();
  if (haritaPerdeAc({ elle: true })) haritaPerdeDurum.durakladi = durakladi;
  else hikayeDevam(durakladi);
}

window.addEventListener("gorsel-yuklendi", () => {
  if (typeof game !== "undefined") haritaCipGuncelle();
});

// Yeni bölümün harita durumunu sıfırlar ve yeni parça hakkını belirler.
function haritaBolumBasladi() {
  haritaPerdeTemizle();
  game.haritaParca = null;
  game.haritaToplandi = false;
  game.haritaPerdeGosterildi = false;
  const u = turUlkesi();
  game.haritaYeni = !!game.dunyaTuru && !!u && !turKaydi().damgalar[u.kod];
  haritaCipGuncelle();
}

// Uygun bölümde boss yenilince toplanabilir parça veya feneri doğurur.
function haritaBossYenildi(x, y) {
  if (!game.dunyaTuru || !game.haritaYeni || game.haritaParca || game.haritaToplandi) return;
  const p = game.ghosts.find(g => g.isBoss) || { x: game.player.x, y: game.player.y - 80 };
  x = x ?? p.x;
  // SND3 boss sandıkları: ortadaki tam boss noktasına, yanlar aşağıya düşer; parça onları örtmesin diye 70 birim yukarıda
  y = (y ?? p.y) - 70;
  if (!hikayeYerBosta(x, y)) {
    const b = freeSpot(x, y, 18, (a, b) => !hikayeYerBosta(a, b));
    x = b.x;
    y = b.y;
  }
  game.haritaParca = {
    x,
    y,
    tur: game.level >= 51 ? "isik" : "parca",
    sira: turUlkesi().sira,
    bas: performance.now()
  };
}

// Parçayı toplar ve çipi günceller; sessiz toplamada kutlama efektlerini atlar.
function haritaTopla(sessiz) {
  if (sessiz) {
    game.haritaToplandi = true;
    game.haritaParca = null;
    haritaCipGuncelle();
    return;
  }
  const p = game.haritaParca || { x: game.player.x, y: game.player.y, tur: game.level >= 51 ? "isik" : "parca" };
  game.haritaToplandi = true;
  game.haritaParca = null;
  haritaSes("hatira");
  if (animHazir("hikaye-parilti"))
    animEfektEkle("kare", p.x, p.y - 10, { ad: "hikaye-parilti", sure: 0.7, boyut: 96 });
  else animEfektEkle("topla", p.x, p.y - 10, { renk: "255, 210, 102" });
  haritaCipGuncelle();
  if (p.tur === "isik") haritaSes("fener");
  else
    showToast(
      t("🗺️ Harita parçası! {n}/{toplam}", {
        n: Number(document.querySelector(".harita-cip-sayi").textContent),
        toplam: 50
      })
    );
  const el = document.getElementById("harita-cip");
  el.classList.remove("zipla");
  void el.offsetWidth;
  el.classList.add("zipla");
  el.addEventListener("animationend", () => el.classList.remove("zipla"), { once: true });
}

// Oyuncuya uçan veya temasla toplanan parçanın durumunu günceller.
function haritaGuncelle() {
  const p = game.haritaParca,
    a = game.player;
  if (!p || !a) return;
  if (p.ucus) {
    const f = Math.min(1, (performance.now() - p.ucus.bas) / 350);
    p.x = p.ucus.x + (a.x - p.ucus.x) * f;
    p.y = p.ucus.y + (a.y - p.ucus.y) * f;
    if (f === 1) haritaTopla();
  } else if (!a.dead && Math.hypot(p.x - a.x, p.y - a.y) < a.r + 18) haritaTopla();
}

// Dünyadaki toplanabilir nesneyi doğuş ve salınım animasyonuyla çizer.
function haritaDunyaCiz(ctx) {
  const p = game.haritaParca;
  if (!p) return;
  const sn = performance.now() / 1000,
    f = Math.min(1, (performance.now() - p.bas) / 400),
    s = f < 0.7 ? (f / 0.7) * 1.15 : 1.15 - ((f - 0.7) / 0.3) * 0.15;
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(sn * 2) * 4);
  ctx.scale(s, s);
  if (!gorselKutuya(ctx, "hatira-parilti", -34, -34, 68, 68)) ctx.drawImage(hikayeParilti(), -34, -34, 68, 68);
  const im =
    gorsel(p.tur === "isik" ? "harita-isik" : "harita-parca-" + (1 + (p.sira % 3))) ||
    hikayeSimgeResmi(p.tur === "isik" ? "🔥" : "🗺️");
  ctx.drawImage(im, -22, -22, 44, 44);
  ctx.restore();
}

// Kalan parçayı toplatır ve perdeyi kutlamanın başlangıç saatine göre açar.
function haritaBolumTemiz() {
  if (!game.dunyaTuru || !game.haritaYeni || game.haritaPerdeGosterildi) return;
  game.haritaPerdeGosterildi = true;
  const p = game.haritaParca,
    yeni = turUlkesi().sira,
    jeton = haritaJeton,
    oyuncu = game.player;
  const bas = (game.gec1 && game.gec1.bas) || performance.now();
  if (p) p.ucus = { x: p.x, y: p.y, bas };
  else if (!game.haritaToplandi) haritaTopla(true);
  haritaOto = setTimeout(
    () => {
      haritaOto = 0;
      if (!game.running || haritaJeton !== jeton || game.player !== oyuncu || game.level !== yeni) return;
      if (!game.haritaToplandi) haritaTopla();
      haritaPerdeAc({ yeni });
    },
    Math.max(0, bas + (p ? 350 : 250) - performance.now())
  );
}
