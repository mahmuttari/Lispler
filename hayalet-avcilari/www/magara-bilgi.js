/* ============================================================
   HAYALET AVCILARI — MAĞARA CANLILARI BİLGİ KARTI (MGB1)
   Kullanıcı (25 Aralık 2026): böceklerin ezilmesi kalksın; böceğe dokununca korkunç olmadığını anlatan bilgi çıksın.
   - Mağarada bir canlıya dokununca canlı sevinçle zıplar, üstte adı ve kısa bilgisi olan kart belirir (6,5 sn; karta dokununca kapanır).
   - Oyun durmaz, can/puan/görev değişmez. Isırabilen ya da sokabilen türlerde "uzaktan izle, dokunma" yazar.
   - Bilgilerin kaynakları: MAGARA_BILGI_KAYNAK. 19-22 masal canlısıdır; bilgi gerçek akrabası içindir.
   Sınama: test/mgr1.test.mjs (8b)
   ============================================================ */
const MAGARA_BILGI = {
  1: ["Yer böceği", "Bahçenin dostudur: bitkilere zarar veren küçük böcekleri yer."],
  2: ["Hamam böceği", "Türlerinin çoğu evde değil doğada yaşar; kuru yaprakları toprağa geri kazandırır."],
  3: ["Çıyan", "Bacak çiftlerinin sayısı hep tektir! Sinek ve böcek avlar. Uzaktan izle, dokunma."],
  4: ["Karınca", "Kendi ağırlığının 10-50 katını taşıyabilir. Ağır yükleri arkadaşlarıyla birlikte çeker."],
  5: ["Sarı uğur böceği", "Yaprakların üstündeki küfü yer, yani bitkileri temizler."],
  6: ["Kulağakaçan", "Adına bakma, kulağa kaçmaz! Anne kulağakaçan yumurtalarını temizler ve korur."],
  7: ["Mağara örümceği", "Örümceklerin neredeyse hepsi insana zararsızdır ve pek çok böcek yer. Uzaktan izle."],
  8: ["Akrep", "Morötesi ışıkta mavi-yeşil parlar. Anne akrep yavrularını sırtında taşır. Uzaktan izle, dokunma."],
  9: ["Mağara çekirgesi", "Zehri yoktur. Karanlıkta yolunu upuzun antenleriyle bulur."],
  10: ["Tespih böceği", "Böcek değil, karidesin akrabasıdır! Korkunca top gibi yuvarlanır."],
  11: ["Kırkayak", "Isırmaz, sokmaz. Kuru yaprakları yiyip toprağa geri kazandırır."],
  12: ["Gümüşçün", "İnsanı ısırmaz. Adını gümüş gibi parlayan pullarından alır."],
  13: ["Mağara semenderi", "Çok uzun yaşar: 100 yılı aşabileceği hesaplanıyor. Biri yedi yıl neredeyse hiç kıpırdamadı!"],
  14: ["Fare", "Erkek fareler şarkı söyler! Sesleri o kadar incedir ki biz duyamayız."],
  15: ["Kara kurbağası", "Siğil yapmaz, bu yalnız bir masal. Sümüklü böcekleri yiyerek bahçeye yardım eder."],
  16: ["Salyangoz", "Ağzında binlerce minicik diş vardır; yiyeceğini onlarla törpüler."],
  17: ["Sümüklü böcek", "Sümüğü, yerde yumuşacık kaymasına yardım eder."],
  18: ["Yarasa", "Avını sesinin yankısıyla bulur ve her gece bir sürü böcek yer. Uzaktan izle, dokunma."],
  19: ["Kristal böceği", "Bu bir masal böceği! Gerçek mücevher böceklerinin parıltısı boyadan değil, kabuğunun yapısından gelir."],
  20: ["Buz örümceği", "Bu bir masal örümceği! Ama gerçekte de bazı örümcekler kışın karın altında dolaşır."],
  21: ["Lav böceği", "Bu bir masal böceği! Gerçekte bazı böcekler orman yangınının sıcaklığını kilometrelerce uzaktan sezer."],
  22: ["Maden sıçanı", "Sıçanlar gıdıklanınca bizim duyamadığımız incecik sesler çıkarır, sanki güler gibi!"],
  23: ["Işıldayan larva", "Mavi ışığıyla minik uçan böcekleri kendine çeker."],
  24: ["Tırtıl", "Büyürken yepyeni bir bedene dönüşür; sonunda kelebek ya da güve olur."],
};
const MAGARA_BILGI_KAYNAK = {
  1: "extension.colostate.edu", 2: "en.wikipedia.org/wiki/Cockroach, mdc.mo.gov", 3: "en.wikipedia.org/wiki/Centipede, ipm.ucanr.edu", 4: "askabiologist.asu.edu/content/ant-factoids",
  5: "wildlifetrusts.org", 6: "blog.nature.org, uwm.edu/field-station", 7: "smokieslife.org", 8: "earthsky.org/earth/scorpions-lifeform-of-the-week, mentalfloss.com/article/88898",
  9: "webmd.com, uwm.edu/field-station", 10: "mdc.mo.gov, a-z-animals.com", 11: "canada.ca, extension.colostate.edu", 12: "terminix.com, plunketts.net", 13: "PMC3030882 (Biology Letters 2010), sciencenews.org",
  14: "PMC1275525 (PLOS Biology 2005)", 15: "mdc.mo.gov, extension.psu.edu", 16: "nhm.org/stories/microscopic-look-snail-jaws", 17: "nhm.org, npr.org", 18: "usgs.gov/faqs/what-do-bats-eat",
  19: "livescience.com/7812", 20: "northernwoodlands.org/outside_story/article/snow-spiders", 21: "PMC3357417, amnh.org", 22: "scientificamerican.com/article/rats-laugh-but-not-like-human", 23: "teara.govt.nz/en/glow-worms", 24: "amnh.org/explore/news-blogs",
};
const MAGARA_BILGI_SURE = 6500;
let _magBilgiSayac = 0;

function magaraBilgiKapat() {
  clearTimeout(_magBilgiSayac);
  const el = document.getElementById("mag-bilgi");
  if (el) el.classList.remove("show");
}
function magaraBilgiGoster(tip) {
  const b = MAGARA_BILGI[tip];
  if (!b) return false;
  let el = document.getElementById("mag-bilgi");
  if (!el) {
    el = document.createElement("div");
    el.id = "mag-bilgi"; el.className = "mag-bilgi"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = '<span class="mag-bilgi-resim"></span><span class="mag-bilgi-yazi"><b></b><span></span></span>';
    el.addEventListener("pointerdown", (e) => { e.stopPropagation(); magaraBilgiKapat(); });
    (document.getElementById("bnr-serit") || document.body.lastElementChild).insertAdjacentElement("afterend", el);
  }
  const r = el.querySelector(".mag-bilgi-resim"), g = magaraGorsel(`mag-canli-${tip}`);
  r.textContent = "";
  if (g) { const im = new Image(); im.src = g.currentSrc || g.src; im.alt = ""; r.appendChild(im); }
  el.dataset.tip = tip;
  el.querySelector("b").textContent = magaraT(b[0]);
  el.querySelector(".mag-bilgi-yazi > span").textContent = magaraT(b[1]);
  el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); // canlandırma her dokunuşta baştan
  clearTimeout(_magBilgiSayac);
  _magBilgiSayac = setTimeout(magaraBilgiKapat, MAGARA_BILGI_SURE);
  return true;
}
// Dünya konumuna dokunuldu: en yakın canlı (parmak payıyla) seçilir. Döner: canlıya denk geldi mi
function magaraDokun(wx, wy, olcek) {
  const S = _mag, ic = S && S.ic;
  if (!ic || S.perde) return false;
  let en = null, ed = Infinity;
  for (const c of ic.canlilar) {
    const d = Math.hypot(c.x - wx, c.y - wy);
    if (d < Math.max(c.boy * 0.7, 30 / (olcek || 1)) && d < ed) { en = c; ed = d; }
  }
  if (!en) return false;
  en.selam = 1.1; en.kac = 0; en.dur = true; en.sayac = 1.6;
  magaraCanliSes(magaraCanliSesAdi(en.tip, ic.canliSayac), en.x, en.y, 0.5);
  return magaraBilgiGoster(en.tip);
}
