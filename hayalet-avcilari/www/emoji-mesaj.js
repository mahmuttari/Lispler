/* ============================================================
   HAYALET AVCILARI — EMOJİLİ KISA MESAJLAR (EMJ1)
   Kullanıcı (19 Aralık 2026): "güzel eğlenceli kısa emojili mesajlar atılabilir şirin sesler ekleyerek".
   - Çevrimiçi oyunda 💬 düğmesi; açılan panelde 10 hazır mesaj. Tek dokunuşla gönderilir.
   - LBO1 (29 Aralık 2026): lobide bütün hazır mesajlar (16) her zaman görünen bir şeritte durur, son mesajlar altında yazılı kalır.
     Son 6 mesaj lobiye özgüdür (eski sürümler bu dizinleri tanımaz, sessizce atlar).
   - Gelen ve giden mesaj ekranın üstünde baloncukla görünür ("Ad: 👻 Buradayım!") ve mesaja özgü şirin bir ses çalar.
   - Ses dosyası yok: her mesajın kısa ezgisi WebAudio osilatörüyle üretilir (kredisiz). Ses kapalıysa (audio.enabled) çalmaz.
   - Ağ: oyuncunun kendi kaydına em = sıra × 16 + mesaj dizini (0–64000) yazılır (NARA-AG'deki nr gibi). Öbür oyuncular kaydı
     okuyunca (lobide renderLobby, oyunda uzakOyunculariGuncelle) her yeni değer bir mesajdır; kayıtla birlikte gelen ilk değer yalnız kaydedilir.
     Firebase kuralı gerekir: rooms/$id/players/$uid/em (sayı, 0–64000). Kural yayında değilse yazım reddedilir, 30 sn denenmez;
     gönderenin kendi baloncuğu yine görünür.
   - Aşırı gönderim yok: iki mesaj arası en az 1,5 sn. Math.random yok.
   Sınama: test/emj1.test.mjs
   ============================================================ */

const EMJ_MESAJLAR = [
  { e: "👋", m: "Selam!", notalar: [660, 880] },
  { e: "👻", m: "Buradayım!", notalar: [520, 780, 620] },
  { e: "🆘", m: "Yardım et!", notalar: [880, 660, 880, 660] },
  { e: "🎉", m: "Süper!", notalar: [523, 659, 784, 1047] },
  { e: "😂", m: "Hahaha!", notalar: [700, 820, 700, 820, 700] },
  { e: "👍", m: "Tamam!", notalar: [600, 900] },
  { e: "🏃", m: "Hadi gidelim!", notalar: [440, 554, 659, 880] },
  { e: "❤️", m: "Teşekkürler!", notalar: [784, 659, 784] },
  { e: "😱", m: "Eyvah!", notalar: [900, 500] },
  { e: "🏆", m: "Kazandık!", notalar: [523, 784, 1047, 1319] },
  { e: "✅", m: "Ben hazırım!", notalar: [587, 880, 1175] }, // 10–15: LBO1, lobi mesajları
  { e: "❓", m: "Hazır mısın?", notalar: [587, 740, 988] },
  { e: "⏳", m: "Bekle, geliyorum!", notalar: [494, 494, 659] },
  { e: "🚀", m: "Başlatalım!", notalar: [392, 523, 659, 1047] },
  { e: "🎮", m: "Oyun oynayalım mı?", notalar: [659, 784, 659, 988] },
  { e: "🍀", m: "İyi oyunlar!", notalar: [698, 880, 1047] },
];
const EMJ_OYUNDA = 10; // oyundaki panelde yalnız ilk 10 mesaj
const EMJ_LOBI = [0, 11, 10, 14, 12, 13, 2, 4, 3, 5, 7, 8, 15, 1, 6, 9]; // lobi şeridindeki sıra
const EMJ = { ARA: 1500, SURE: 3200, EN_COK: 3, BEKLET: 30000 };
const emjDurum = { sira: Math.floor(Date.now() / 1000) % 4000, /* sayfa yenilenince eski değer yinelenmesin */  son: -1e9, gorulen: {}, yolda: false, beklet: 0, sonDeger: -1 };

function emjMetin(i) {
  const x = EMJ_MESAJLAR[i];
  return x ? x.e + " " + t(x.m) : "";
}

// Şirin ses: kısa, yumuşak zarflı üçgen/sinüs notaları, hafif titreşimle
function emjSes(i) {
  const x = EMJ_MESAJLAR[i];
  if (!x || typeof audio === "undefined" || !audio || !audio.enabled) return false;
  if (typeof audio.init === "function" && !audio.ctx) audio.init();
  const ctx = audio.ctx;
  if (!ctx) return false;
  const v = 0.16 * (typeof audio._v === "function" ? audio._v("sfx") : 1);
  const t0 = ctx.currentTime + 0.01, adim = 0.085;
  x.notalar.forEach((f, k) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = k % 2 ? "sine" : "triangle";
    const bas = t0 + k * adim;
    o.frequency.setValueAtTime(f * 0.94, bas);
    o.frequency.exponentialRampToValueAtTime(f, bas + 0.03);
    lfo.frequency.value = 18; lg.gain.value = f * 0.02; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, bas);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v || 0), /* SHB1: ses kapalıyken v=0 üstel rampada hata veriyordu */ bas + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, bas + adim * 1.6);
    o.connect(g); g.connect(ctx.destination);
    o.start(bas); lfo.start(bas); o.stop(bas + adim * 1.7); lfo.stop(bas + adim * 1.7);
  });
  return true;
}

// LBO1: lobide (ve lobi oyunlarında) kaydırılan hazır mesaj şeridi
function emojiSeritKur(kap) {
  if (!kap) return;
  if (!kap.firstChild) for (const i of EMJ_LOBI) {
    const d = document.createElement("button");
    d.type = "button"; d.className = "emoji-cip"; d.dataset.i = i;
    d.onclick = () => { if (!emojiGonder(i)) return; d.classList.remove("gitti"); void d.offsetWidth; d.classList.add("gitti"); };
    kap.appendChild(d);
  }
  for (const d of kap.children) { const y = emjMetin(+d.dataset.i); if (d.textContent !== y) d.textContent = y; } // dil değişince yenilenir
}
// Lobide son 4 mesaj yazılı kalır (baloncuk 3 sn'de kaybolur)
function emjSohbetYaz(ad, i, ben) {
  const kap = document.getElementById("lobi-sohbet"); if (!kap) return;
  const p = document.createElement("p"); if (ben) p.className = "ben";
  p.innerHTML = "<b></b> <span></span>"; p.firstChild.textContent = (ad || "?") + ":"; p.lastChild.textContent = emjMetin(i);
  kap.appendChild(p); while (kap.children.length > 4) kap.removeChild(kap.firstChild);
}

// Ekranın üstünde baloncuk (en çok 3 tane; en eskisi çıkar)
function emjBaloncuk(ad, i, ben) {
  let kap = document.getElementById("emoji-akis");
  if (!kap) {
    kap = document.createElement("div");
    kap.id = "emoji-akis"; kap.className = "emoji-akis"; kap.setAttribute("aria-live", "polite");
    document.body.appendChild(kap);
  }
  const b = document.createElement("div");
  b.className = "emoji-balon" + (ben ? " ben" : "");
  const x = EMJ_MESAJLAR[i];
  emjSohbetYaz(ad, i, ben);
  b.innerHTML = `<span class="emoji-buyuk">${x.e}</span><span class="emoji-yazi"><b></b> ${escapeHtml(t(x.m))}</span>`;
  b.querySelector("b").textContent = (ad || "?") + ":";
  kap.appendChild(b);
  while (kap.children.length > EMJ.EN_COK) kap.removeChild(kap.firstChild);
  setTimeout(() => { b.classList.add("cik"); setTimeout(() => b.remove(), 400); }, EMJ.SURE);
}

function emjCevrimici() {
  return typeof online !== "undefined" && online && online.roomId && online.uid;
}

// Paneli aç/kapat (lobide ve oyunda aynı panel)
function emojiPanelAc(ac) {
  let p = document.getElementById("emoji-panel");
  if (!p) {
    p = document.createElement("div");
    p.id = "emoji-panel"; p.className = "emoji-panel";
    EMJ_MESAJLAR.slice(0, EMJ_OYUNDA).forEach((x, i) => {
      const d = document.createElement("button");
      d.type = "button"; d.className = "emoji-sec";
      d.innerHTML = `<span class="emoji-buyuk">${x.e}</span><span>${escapeHtml(t(x.m))}</span>`;
      d.onclick = (ev) => { ev.stopPropagation(); emojiGonder(i); emojiPanelAc(false); };
      p.appendChild(d);
    });
    p.addEventListener("pointerdown", (ev) => { if (ev.target === p) emojiPanelAc(false); });
    document.body.appendChild(p);
  }
  const acik = ac === undefined ? !p.classList.contains("acik") : !!ac;
  p.classList.toggle("acik", acik);
}

function emojiGonder(i) {
  if (!EMJ_MESAJLAR[i]) return false;
  const simdi = performance.now();
  if (simdi - emjDurum.son < EMJ.ARA) return false;
  emjDurum.son = simdi;
  emjDurum.sira = (emjDurum.sira + 1) % 4000;
  emjBaloncuk(typeof save !== "undefined" && save.playerName ? save.playerName : t("Sen"), i, true);
  emjSes(i);
  emjAgaYaz(emjDurum.sira * 16 + i);
  return true;
}

async function emjAgaYaz(deger) {
  if (!emjCevrimici() || emjDurum.yolda || performance.now() < emjDurum.beklet || typeof rtdb === "undefined") return;
  emjDurum.yolda = true;
  try {
    const ok = await rtdb.patch(`rooms/${online.roomId}/players/${online.uid}`, { em: deger });
    if (ok) emjDurum.sonDeger = deger; else emjDurum.beklet = performance.now() + EMJ.BEKLET;
  } catch (_) { emjDurum.beklet = performance.now() + EMJ.BEKLET; }
  finally { emjDurum.yolda = false; }
}

// Öbür oyuncunun kaydı geldi (lobi ve oyun): yeni em değeri bir mesajdır
function emojiUzakGeldi(uid, ad, em) {
  // LBO1: kayıtta henüz mesaj yok; bundan sonra gelen ilk değer gerçek bir mesajdır (önceden herkesin ilk mesajı kayboluyordu)
  if (uid && (em === undefined || em === null) && emjDurum.gorulen[uid] === undefined) { emjDurum.gorulen[uid] = -1; return false; }
  if (!uid || typeof em !== "number" || !Number.isFinite(em) || em < 0) return false;
  if (emjCevrimici() && uid === online.uid) return false;
  const onceki = emjDurum.gorulen[uid];
  emjDurum.gorulen[uid] = em;
  if (onceki === undefined || onceki === em) return false;
  const i = em % 16;
  if (!EMJ_MESAJLAR[i]) return false;
  emjBaloncuk(ad, i, false);
  emjSes(i);
  return true;
}

// Odadan çıkınca ya da yeni odaya girince eski değerler unutulur
function emojiSifirla() {
  emjDurum.gorulen = {}; emojiPanelAc(false);
  const s = document.getElementById("lobi-sohbet"); if (s) s.innerHTML = "";
  if (typeof lboSifirla === "function") lboSifirla(); // LBO1
}

// Oyunda 💬 düğmesi yalnız çevrimiçi oyunda görünür
// Varsayılan yer (dugme-duzen.js önizlemesi de bunu kullanır)
function emojiDugmeYerlestir(d) {
  // TTR2/TTR4: yatay telefonda sağ kenar dolu (takım listesi, totemler, bulma kartları); düğme can göstergesinin yanına geçer
  const s = d.style, h = innerHeight <= 500 && document.querySelector("#screen-game .hud-left"), r = h ? h.getBoundingClientRect() : null;
  const sag = !!r && r.left > innerWidth / 2; // sağdan sola yazılan diller
  const yer = r && r.width ? [Math.round(r.top) + "px", sag ? "auto" : Math.round(r.right + 8) + "px", sag ? Math.round(innerWidth - r.left + 8) + "px" : "auto"] : ["", "", ""];
  if (s.top !== yer[0]) s.top = yer[0];
  if (s.left !== yer[1]) s.left = yer[1];
  if (s.right !== yer[2]) s.right = yer[2];
}
function emojiDugmeGuncelle() {
  const d = document.getElementById("emoji-btn");
  if (!d) return;
  const goster = !!(emjCevrimici() && typeof game !== "undefined" && game.running && online.mode);
  if (d.style.display !== (goster ? "" : "none")) d.style.display = goster ? "" : "none";
  if (!goster) return;
  if (!(typeof dugmeOzelMerkez === "function" && dugmeOzelMerkez("sohbet"))) emojiDugmeYerlestir(d); // DUG2: oyuncunun seçtiği yer önce gelir
}
setInterval(emojiDugmeGuncelle, 1000);
