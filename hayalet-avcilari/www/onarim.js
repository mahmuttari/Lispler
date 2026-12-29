/* Hayalet Avcıları — 🔧 Onarım Merkezi (ONR1, 29 Aralık 2026)
 *
 * Kullanıcı (29 Ara): "Onarmaları da ana ekranda anımsattırabilirsin. Hatta onarım merkezi diye bir yer açıp orada onarılabilir".
 * Oyunda yıpranan iki şey vardır: avcı zırhları (avci-zirh.js, bütün avcılar) ve satın alınmış yardımcı botlar (bot-dayanim.js).
 * Merkez ikisini tek listede toplar; bedeller ve kurallar o dosyalardadır, burada yeni fiyat yoktur. Dükkân ve karakter
 * kartındaki onarım da durur. Ana ekrandaki yapıda (ChatGPT, gorsel/kasaba/ks26.webp) onarım bekleyenlerin sayısı görünür;
 * kırık ya da bozuk bir şey varsa rozet kırmızı, yalnız yıpranmışsa turuncudur.
 */
"use strict";

// Onarım bekleyenler: önce kırıklar, sonra seçili avcınınkiler, sonra en yıpranmış olan
function onrListe() {
  const liste = [];
  const zirhlar = typeof save === "object" && save && save.zirhByChar;
  if (zirhlar && typeof avciZirhListesi === "function") {
    for (const ck of Object.keys(zirhlar)) {
      if (typeof CHARACTERS === "object" && CHARACTERS && !CHARACTERS[ck]) continue;
      for (const tn of avciZirhListesi(ck)) {
        const bedel = avciZirhOnarimBedeli(ck, tn.id);
        if (!(bedel > 0)) continue;
        const z = _azrDurumu(ck, tn);
        liste.push({ tur: "zirh", ck, tn, bedel, oran: z.kalan / z.azami, kirik: z.kirik, z, secili: ck === save.selectedChar });
      }
    }
  }
  if (typeof botTamirBedeli === "function") {
    for (const [a, var_] of [["b1", save.bot1], ["b2", save.extraBot]]) {
      const bedel = var_ ? botTamirBedeli(a) : 0;
      if (!(bedel > 0)) continue;
      const d = Math.max(0, Math.min(100, botDayanimKayit()[a]));
      liste.push({ tur: "bot", a, bedel, oran: d / 100, kirik: d <= 0, secili: true });
    }
  }
  return liste.sort((x, y) => (y.kirik - x.kirik) || (y.secili - x.secili) || (x.oran - y.oran));
}

function _onrYap(o) { return o.tur === "bot" ? botTamirEt(o.a) : avciZirhOnar(o.ck, o.tn.id); }
function _onrBitti(mesaj) {
  if (typeof audio === "object" && audio && audio.buy) audio.buy();
  if (typeof showToast === "function") showToast(mesaj);
  if (typeof refreshMenu === "function") try { refreshMenu(); } catch (_) {}
  onrEkranYaz();
}
function onrOnar(i) {
  const o = onr.liste[i];
  if (!o || !_onrYap(o)) return false;
  _onrBitti(o.tur === "bot" ? t("🔧 Bot tamir edildi!") : t("🔧 {ad} onarıldı!", { ad: o.tn.ad }));
  return true;
}
function onrHepsi() {
  const l = onrListe(), top = l.reduce((a, o) => a + o.bedel, 0);
  if (!l.length || (save.para || 0) < top) return false;
  for (const o of l) _onrYap(o);
  _onrBitti(t("🔧 Hepsi onarıldı!"));
  if (typeof konfetiPatlat === "function") try { konfetiPatlat(); } catch (_) {}
  return true;
}

// ---- Ekran ----
const onr = { liste: [] };
function onrEkranAc() {
  let el = document.getElementById("onr-ekran");
  if (!el) {
    el = document.createElement("div");
    el.id = "onr-ekran"; el.className = "kol-album onr-ekran";
    el.addEventListener("click", (e) => { if (e.target === el) onrEkranKapat(); });
    document.body.appendChild(el);
  }
  onrEkranYaz();
  el.classList.add("acik");
}
function onrEkranKapat() {
  const el = document.getElementById("onr-ekran");
  if (el) el.classList.remove("acik");
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") onrEkranKapat(); });

function onrEkranYaz() {
  const el = document.getElementById("onr-ekran");
  if (!el) return;
  const l = onr.liste = onrListe(), para = save.para || 0, top = l.reduce((a, o) => a + o.bedel, 0);
  const sayi = (n) => n.toLocaleString("tr-TR");
  let h = `<div class="kol-album-kutu onr-kutu"><div class="kol-album-ust"><h2>🔧 ${escapeHtml(t("Onarım Merkezi"))}</h2>` +
    `<button class="kol-kapat" onclick="onrEkranKapat()" aria-label="${escapeHtml(t("Kapat"))}">✕</button></div>` +
    `<div class="onr-bas"><img class="onr-yapi" src="gorsel/kasaba/ks26.webp" alt=""><div>` +
    `<p>${escapeHtml(l.length ? t("Onarım bekleyen: {n}", { n: l.length }) : t("Her şey sağlam! Onarılacak bir şey yok."))}</p>` +
    `<p class="cnv-para">💰 ${sayi(para)}</p></div></div>`;
  if (l.length > 1) h += `<button type="button" class="btn onr-hepsi" onclick="onrHepsi()"${para < top ? " disabled" : ""}>🔧 ${escapeHtml(t("Hepsini onar"))} · ${sayi(top)} 💰</button>`;
  l.forEach((o, i) => {
    const bot = o.tur === "bot";
    const ad = bot ? (o.a === "b1" ? t("🤖 Yardımcı Bot") : t("🤖 İkinci Bot")) : o.tn.ad;
    const alt = bot ? (o.kirik ? t("Bozuk: tamir edilmeden oyuna gelmez.") : t("Dayanıklılık: %{d}. Hasar aldıkça yavaşlar.", { d: Math.round(o.oran * 100) }))
      : CHARACTERS[o.ck].name + " · " + (o.kirik ? t("💔 Kırık") : t("Dayanım: {kalan}/{azami}", { kalan: o.z.kalan, azami: o.z.azami }));
    h += `<div class="shop-item onr-satir${o.kirik ? " kirik" : ""}"><div class="item-icon">${bot ? `<img src="gorsel/kol-robot.webp" alt="" width="44" height="44">` : avciZirhSimgeHtml(o.tn, 44)}</div>` +
      `<div class="item-info"><div class="item-name">${escapeHtml(ad)}</div><div class="item-desc">${escapeHtml(alt)}</div>` +
      `<div class="kol-cubuk onr-cubuk"><i style="width:${Math.round(o.oran * 100)}%"></i></div></div>` +
      `<button type="button" onclick="onrOnar(${i})" aria-label="${escapeHtml(ad)}"${para < o.bedel ? " disabled" : ""}>🔧 ${sayi(o.bedel)} 💰</button></div>`;
  });
  if (l.length && para < Math.min(...l.map((o) => o.bedel))) h += `<p class="kol-album-ipucu">${escapeHtml(t("Paran yetmiyor"))}</p>`;
  el.innerHTML = h + `</div>`;
}

// ---- Ana ekranda anımsatma ----
function onrRozetYaz() {
  const d = document.getElementById("menu-onarim"), r = document.getElementById("menu-onarim-rozet");
  if (!d || !r) return;
  const l = onrListe(), kirik = l.some((o) => o.kirik), yazi = l.length ? String(l.length) : "";
  if (r.textContent !== yazi) r.textContent = yazi;
  r.style.display = l.length ? "" : "none";
  d.classList.toggle("onr-bekliyor", l.length > 0);
  d.classList.toggle("onr-kirik", kirik);
}
const _onrEskiRefreshMenu = refreshMenu;
refreshMenu = function () {
  const s = _onrEskiRefreshMenu.apply(this, arguments);
  onrRozetYaz();
  return s;
};
setTimeout(onrRozetYaz, 700);
