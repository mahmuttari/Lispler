// www/bulmaca-seri.js — BUL3 (21 Ara 2026, kullanıcı: "Fable 5.2 ile bu bulmaca serisini zenginleştirelim. Görselleri yine ChatGPT
// hazırlasın. Kurguyu, organizasyonu Fable yapsın"; "Hareketlere de ses efekti, çeşitli animasyonlar eklenebilir").
// Kurgu "Hayalet Dosyaları": 20 boss × 5 adım. Oyunda bulunan (ya da günde bir kez gelen) ipucu zarfı sıradaki adıma bağlanır.
// Her adım 1–3 yıldız verir; dosya bitince rozet + 1000 💰 + 25 💎, 15 yıldızın hepsi olunca +25 💎. Çözülen adım yıldız için
// yeniden oynanabilir (para vermez). Gün serisi: her gün ilk çözümde seri kadar 💎 (en çok 7).
// Yeni türler: hafıza (boss çiftleri), sıralama (hikâye kareleri), fark bul (hikâye resmine ChatGPT nesneleri yerleştirilir).
// Görsellerin hepsi ChatGPT resmi; kod çizmez, yalnız yerleştirir. Math.random yok.
const BUL_DOSYA = { SAYI: 20, ADIM: 5, ZOR: ["kolay", "kolay", "orta", "orta", "zor"], PARA: 1000, ELMAS: 25, USTA_ELMAS: 25, SERI_AZAMI: 7 };

function bulTurVar(tur) { return tur !== "fark" || BUL.FARK_HAZIR; }
// Dosya d, adım a için tür, zorluk, tohum (sabit plan: bir dosyadaki beş adım beş ayrı türdür)
function bulDosyaPlan(d, a) {
  let tur = BUL.TURLER[(d + a * 3) % BUL.TURLER.length];
  if (!bulTurVar(tur)) tur = "golge";
  return { tur, zor: BUL_DOSYA.ZOR[a], tohum: (Math.imul((d + 1) * 7919 + (a + 1) * 104729, 2654435761) >>> 0) % 2147483647 };
}
function bulDosyaYildiz(k, d) { const y = k.dy[d] || []; let n = 0; for (let a = 0; a < BUL_DOSYA.ADIM; a++) n += y[a] || 0; return n; }
function bulDosyaBitti(k, d) { const y = k.dy[d] || []; for (let a = 0; a < BUL_DOSYA.ADIM; a++) if (!y[a]) return false; return true; }
// Sıradaki boş adım: çözülmemiş ve listede bekleyen zarfı olmayan ilk adım
function bulDosyaSiradaki(k) {
  for (let d = 0; d < BUL_DOSYA.SAYI; d++) for (let a = 0; a < BUL_DOSYA.ADIM; a++) {
    if ((k.dy[d] || [])[a]) continue;
    if (k.liste.some((b) => b.d === d && b.a === a)) continue;
    return { d, a };
  }
  return null;
}
function bulDosyaAktif(k) { for (let d = 0; d < BUL_DOSYA.SAYI; d++) if (!bulDosyaBitti(k, d)) return d; return BUL_DOSYA.SAYI - 1; }
function bulDosyaIsle(k, b, yildiz, ek) {
  if (!Array.isArray(k.dy[b.d])) k.dy[b.d] = [];
  for (let i = 0; i < b.d; i++) if (!Array.isArray(k.dy[i])) k.dy[i] = []; // JSON'da boşluk kalmasın
  k.dy[b.d][b.a] = Math.max(k.dy[b.d][b.a] || 0, yildiz);
  if (bulDosyaBitti(k, b.d) && !k.dodul[b.d]) { k.dodul[b.d] = 1; ek.dosya = true; ek.dosyaPara += BUL_DOSYA.PARA; ek.elmas += BUL_DOSYA.ELMAS; }
  if (k.dodul[b.d] === 1 && bulDosyaYildiz(k, b.d) >= BUL_DOSYA.ADIM * 3) { k.dodul[b.d] = 2; ek.usta = true; ek.elmas += BUL_DOSYA.USTA_ELMAS; }
}
function bulGunAd(ms) { const d = new Date(ms); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
// Gün serisi: günün ilk çözümünde seri ilerler (dün de çözdüyse), seri kadar elmas verir
function bulSeriIsle(k, ek) {
  const bugun = bulGun();
  if (k.seriGun === bugun) return;
  k.seri = k.seriGun === bulGunAd(bulSimdi() - 86400e3) ? (k.seri || 0) + 1 : 1;
  k.seriGun = bugun;
  ek.seri = k.seri;
  ek.elmas += Math.min(k.seri, BUL_DOSYA.SERI_AZAMI);
}
// Günün ipucu zarfı: bulmaca sayfası günde ilk açıldığında bir zarf gelir
function bulGunlukZarf() {
  const k = bulKayit(), bugun = bulGun();
  if (k.gunZarf === bugun || k.liste.length >= BUL.AZAMI) return;
  k.gunZarf = bugun;
  k.say = (k.say + 1) >>> 0;
  bulmacaEkle();
  bulSes("bulAc");
  if (typeof showToast === "function") showToast(t("📩 Günün ipucu zarfı geldi!"));
}
function bulYildizHtml(n) { let h = `<span class="bul-yildiz-sira">`; for (let i = 0; i < 3; i++) h += `<span class="bul-yildiz kucuk ${i < n ? "dolu" : "bos"}"></span>`; return h + `</span>`; }
// Rozet: bossun resmi, ChatGPT çerçevesinin (bul-rozet.webp, 6 karelik şerit) içinde; çerçeve kare kare oynar
function bulRozetHtml(d, buyuk) {
  return `<div class="bul-rozet${buyuk ? " buyuk bul-canlan" : ""}"><img src="gorsel/boss-${BUL.BOSS[d]}.webp" alt="" draggable="false"><i></i></div>`;
}
function bulAdimHtml(k, d, tikla) {
  let h = `<div class="bul-adimlar">`;
  for (let a = 0; a < BUL_DOSYA.ADIM; a++) {
    const y = (k.dy[d] || [])[a] || 0, bekleyen = k.liste.some((b) => b.d === d && b.a === a), pl = bulDosyaPlan(d, a);
    const ic = `<b>${BUL_IKON[pl.tur]}</b>` + (y ? bulYildizHtml(y) : `<small>${bekleyen ? "📩" : "🔒"}</small>`);
    h += y && tikla ? `<button class="bul-adim cozuldu" onclick="bulTekrar(${d},${a})" ${k.kalp > 0 ? "" : "disabled"} aria-label="${escapeHtml(t("Yeniden çöz"))}">${ic}</button>` :
      `<span class="bul-adim ${y ? "cozuldu" : bekleyen ? "bekliyor" : "kilitli"}">${ic}</span>`;
  }
  return h + `</div>`;
}
function bulDosyaKartHtml(k) {
  const d = bulDosyaAktif(k), hepsi = bulDosyaBitti(k, BUL_DOSYA.SAYI - 1) && d === BUL_DOSYA.SAYI - 1;
  return `<div class="bul-dosya-kart"><div class="bul-dosya-kapak"><img src="gorsel/boss-${BUL.BOSS[d]}.webp" alt="" draggable="false"></div>` +
    `<div class="bul-dosya-govde"><b>📁 ${escapeHtml(t("Hayalet Dosyası"))} ${d + 1}/${BUL_DOSYA.SAYI}</b>` +
    (k.seri > 0 && k.seriGun ? ` <span class="bul-seri">🔥 ${k.seri}</span>` : "") +
    bulAdimHtml(k, d, false) +
    `<small>${escapeHtml(hepsi ? t("Bütün dosyaları kapattın!") : t("Her ipucu zarfı dosyanın bir adımını açar. 5 adım bitince rozet senin."))}</small></div>` +
    `<button class="btn bul-tum" onclick="bulDosyalarCiz()">📂 ${escapeHtml(t("Dosyalar"))}</button></div>`;
}
function bulDosyalarCiz() {
  const el = document.getElementById("bulmaca-panel");
  if (!el) return;
  bulAktifBitir();
  const k = bulKayit();
  let top = 0; for (let d = 0; d < BUL_DOSYA.SAYI; d++) top += bulDosyaYildiz(k, d);
  let h = `<div class="kol-album-kutu bul-kutu">` + bulUstHtml(`📂 ${escapeHtml(t("Hayalet Dosyaları"))}`, true) + bulKalpHtml(k) +
    `<p class="kol-album-ipucu">⭐ ${top}/${BUL_DOSYA.SAYI * BUL_DOSYA.ADIM * 3} · ${escapeHtml(t("Çözdüğün adıma dokunup daha çok yıldız için yeniden çözebilirsin."))}</p><div class="bul-dosyalar">`;
  const aktif = bulDosyaAktif(k);
  for (let d = 0; d < BUL_DOSYA.SAYI; d++) {
    h += `<div class="bul-dosya-satir${k.dodul[d] ? " bitti" : d > aktif ? " uzak" : ""}">` + (k.dodul[d] ? bulRozetHtml(d, false) : `<div class="bul-dosya-kapak kucuk"><img src="gorsel/boss-${BUL.BOSS[d]}.webp" alt="" draggable="false"></div>`) +
      `<div class="bul-dosya-govde"><b>${escapeHtml(t("Dosya"))} ${d + 1}</b> <small>⭐ ${bulDosyaYildiz(k, d)}/${BUL_DOSYA.ADIM * 3}${k.dodul[d] === 2 ? " 🏅" : ""}</small>` + bulAdimHtml(k, d, true) + `</div></div>`;
  }
  el.innerHTML = h + `</div></div>`;
}
function bulTekrar(d, a) {
  const k = bulKayit();
  if (!(k.dy[d] || [])[a]) return;
  const pl = bulDosyaPlan(d, a);
  bulBaslat({ id: 0, tur: pl.tur, zor: pl.zor, tohum: pl.tohum, d, a, tekrar: true });
}

// --- Hafıza: kapalı kartlarda boss çiftleri. İki kart açılır; eş değilse kapanır. Serbest deneme bitince her yanlış çift = hata ---
function bulHafizaKur(a) {
  const ayar = { kolay: [6, 4, 7], orta: [8, 4, 8], zor: [10, 5, 9] }[a.b.zor]; // [çift, sütun, serbest yanlış]
  const cift = bulKarisik(BUL.BOSS, a.r).slice(0, ayar[0]);
  a.kart = bulKarisik([...cift, ...cift], a.r);
  a.bulunan = a.kart.map(() => false); a.acik = []; a.yanlis = 0; a.kilit = false; a.serbest = ayar[2];
  a.ciz = (alan) => {
    let h = `<p class="bul-ipucu" id="bul-hafiza-ipucu"></p><div class="bul-hafiza" style="grid-template-columns:repeat(${ayar[1]},1fr);max-width:max(240px, calc((var(--boy) - 215px) * ${ayar[1]} / ${Math.ceil(a.kart.length / ayar[1])}))">`;
    a.kart.forEach((kod, i) => {
      h += `<button class="bul-kart${a.bulunan[i] ? " bulundu acik" : a.acik.includes(i) ? " acik" : ""}" data-kart="${i}"><span class="bul-kart-ic">` +
        `<span class="bul-kart-arka"></span><span class="bul-kart-on"><img src="gorsel/boss-${kod}.webp" alt="" draggable="false"></span></span></button>`;
    });
    alan.innerHTML = h + `</div>`;
    const ipucu = () => { const e = document.getElementById("bul-hafiza-ipucu"); if (e) e.textContent = t("Aynı iki kartı bul.") + " " + t("Hatasız deneme hakkı: {n}", { n: Math.max(0, a.serbest - a.yanlis) }); };
    ipucu();
    const kartEl = (i) => alan.querySelector(`[data-kart="${i}"]`);
    alan.querySelectorAll("[data-kart]").forEach((d) => d.onclick = () => {
      const i = +d.dataset.kart;
      if (a.kilit || a.bulunan[i] || a.acik.includes(i)) return;
      a.acik.push(i); d.classList.add("acik"); bulSes("bulKart");
      if (a.acik.length < 2) return;
      const [x, y] = a.acik;
      if (a.kart[x] === a.kart[y]) {
        a.bulunan[x] = a.bulunan[y] = true; a.acik = [];
        kartEl(x).classList.add("bulundu"); kartEl(y).classList.add("bulundu");
        bulSes("bulDogru");
        if (a.bulunan.every(Boolean)) bulCozuldu();
        return;
      }
      a.yanlis++; a.kilit = true; ipucu();
      const kapandi = a.yanlis > a.serbest && bulHata(alan.querySelector(".bul-hafiza"));
      if (kapandi) return;
      setTimeout(() => {
        if (_bulAktif !== a) return;
        a.acik = []; a.kilit = false;
        const ex = kartEl(x), ey = kartEl(y);
        if (ex) ex.classList.remove("acik"); if (ey) ey.classList.remove("acik");
        bulSes("bulKart");
      }, 750);
    });
  };
}

// --- Sıralama: hikâye kareleri karışık verilir; iki kareye dokununca yer değiştirir, "Kontrol et" ile bakılır. Yanlışsa hata,
// doğru yerdeki kareler işaretlenir ---
function bulSiralaKur(a) {
  const n = { kolay: 3, orta: 4, zor: 5 }[a.b.zor];
  const sec = bulKarisik([...BUL.RESIM.keys()], a.r).slice(0, n).sort((x, y) => x - y);
  a.dogru = sec; a.sira = bulKarisik(sec, a.r);
  if (a.sira.every((v, i) => v === sec[i])) a.sira.push(a.sira.shift());
  a.secili = -1; a.isaret = false; a.resim = BUL.RESIM[sec[n - 1]]; a.degisen = [];
  a.ciz = (alan) => {
    let h = `<p class="bul-ipucu">${escapeHtml(t("Hikâyeyi baştan sona sırala. İki kareye dokun, yer değiştirsinler."))}</p><div class="bul-sirala">`;
    a.sira.forEach((v, i) => {
      h += `<button class="bul-kare${a.secili === i ? " secili" : ""}${a.isaret && v === a.dogru[i] ? " dogru-yer" : ""}${a.degisen.includes(i) ? " bul-birak" : ""}" data-kare="${i}">` +
        `<img src="gorsel/${BUL.RESIM[v]}.webp" alt="" draggable="false"><em>${i + 1}</em></button>`;
    });
    alan.innerHTML = h + `</div><button class="btn bul-kontrol" id="bul-kontrol">✔ ${escapeHtml(t("Kontrol et"))}</button>`;
    a.degisen = [];
    alan.querySelectorAll("[data-kare]").forEach((d) => d.onclick = () => {
      const i = +d.dataset.kare;
      if (a.secili < 0) { a.secili = i; bulSes("bulAl"); }
      else if (a.secili === i) { a.secili = -1; bulSes("bulBirak"); }
      else { [a.sira[a.secili], a.sira[i]] = [a.sira[i], a.sira[a.secili]]; a.degisen = [a.secili, i]; a.secili = -1; a.isaret = false; bulSes("bulKay"); }
      a.ciz(alan);
    });
    document.getElementById("bul-kontrol").onclick = () => {
      if (a.sira.every((v, i) => v === a.dogru[i])) { bulSes("bulDogru"); bulCozuldu(); return; }
      a.isaret = true; a.secili = -1;
      if (!bulHata(alan.querySelector(".bul-sirala"))) a.ciz(alan);
    };
  };
}

// --- Fark bul: aynı hikâye resmi iki kez gösterilir; üstüne ChatGPT nesneleri yerleştirilir. Bazı nesneler iki resimde aynıdır,
// farklar: nesne yalnız bir resimde var, ya da öbüründe ters dönük / küçük. Farka dokun; boş yere dokunmak hata ---
function bulFarkKur(a) {
  const ayar = { kolay: [3, 2], orta: [4, 3], zor: [5, 4] }[a.b.zor]; // [fark, ortak nesne]
  a.resim = BUL.RESIM[Math.floor(a.r() * BUL.RESIM.length)];
  const hucre = bulKarisik([...Array(15).keys()], a.r).slice(0, ayar[0] + ayar[1]); // 5 × 3 ızgara, hücre başına bir nesne
  const nesne = bulKarisik([...Array(BUL.NESNE).keys()], a.r);
  a.nokta = hucre.map((hc, i) => {
    const fark = i < ayar[0];
    const tur = !fark ? "ortak" : (a.b.zor !== "kolay" && a.r() < 0.4) ? (a.r() < 0.5 ? "ayna" : "boy") : (a.r() < 0.5 ? "sol" : "sag");
    return { x: 12 + (hc % 5) * 19 + Math.floor(a.r() * 7) - 3, y: 20 + Math.floor(hc / 5) * 30 + Math.floor(a.r() * 9) - 4, n: nesne[i % nesne.length], boy: 11 + Math.floor(a.r() * 4), tur, bulundu: false };
  });
  a.kalan = () => a.nokta.filter((p) => p.tur !== "ortak" && !p.bulundu).length;
  a.ciz = (alan) => {
    const pano = (yan) => {
      let h = `<div class="bul-fark-pano" data-yan="${yan}"><img class="bul-fark-zemin" src="gorsel/${a.resim}.webp" alt="" draggable="false">`;
      a.nokta.forEach((p, i) => {
        const var_ = p.tur === "ortak" || p.tur === "ayna" || p.tur === "boy" || p.tur === (yan ? "sag" : "sol");
        const donusum = yan && p.tur === "ayna" ? "scaleX(-1)" : yan && p.tur === "boy" ? "scale(0.62)" : "none";
        if (var_) h += `<img class="bul-fark-nesne" src="gorsel/bul-nesne-${p.n}.webp" alt="" draggable="false" style="left:${p.x}%;top:${p.y}%;width:${p.boy}%;transform:translate(-50%,-50%) ${donusum === "none" ? "" : donusum}">`;
        if (p.tur !== "ortak") h += `<button class="bul-fark-hedef${p.bulundu ? " bulundu" : ""}" data-fark="${i}" style="left:${p.x}%;top:${p.y}%;width:${p.boy + 5}%" aria-label="${escapeHtml(t("Fark"))}"></button>`;
      });
      return h + `</div>`;
    };
    alan.innerHTML = `<p class="bul-ipucu" id="bul-fark-ipucu">${escapeHtml(t("İki resim arasındaki farkları bul."))} (${ayar[0] - a.kalan()}/${ayar[0]})</p><div class="bul-fark">${pano(0)}${pano(1)}</div>`;
    alan.querySelectorAll("[data-fark]").forEach((d) => d.onclick = (e) => {
      e.stopPropagation();
      const p = a.nokta[+d.dataset.fark];
      if (p.bulundu) return;
      p.bulundu = true; bulSes("bulDogru");
      if (!a.kalan()) { bulCozuldu(); return; }
      a.ciz(alan);
    });
    alan.querySelectorAll(".bul-fark-pano").forEach((d) => d.onclick = () => { bulHata(d); });
  };
}
