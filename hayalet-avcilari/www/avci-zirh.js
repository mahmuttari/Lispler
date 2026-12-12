/* ============================================================
   HAYALET AVCILARI — AVCI ZIRHI ÇEKİRDEĞİ (AZR1a)
   Kullanıcı (12 Aralık 2026): "Karakterlerin kendi envanterleri olsun her karaktere en az 10 farklı zırh üret bu zırhlar eskiyip
   kırılana kadar karakteri atış hasarlarından korusun". Zırh avcıya özeldir (silahlar ortak kalır). Giyili zırh yalnız ATIŞ hasarını
   (düşman mermisi, yaydan atış, büyü, yuvarlanan top, dinamit, sunucu mermisi) yutar; TEMAS hasarını (hayalet gövdesi, timsah, lav,
   boss yakın saldırısı, araç patlaması) yutmaz. Her yutma dayanımı 1 azaltır; 0'da zırh kırılır (kayıtta 0 olarak kalır), altınla onarılır.
   Kayıt: save.zirhByChar = { <avcı>: { sahip: { <zırh kimliği>: kalan (tamsayı, 0 = kırık) }, giyili: <kimlik> | null } }.
   Veri: avci-zirh-veri.js (AVCI_ZIRH_VERI). Arayüz (envanter, kart, dükkân), sandık ve 3B giysi sonraki işlerde (AZR1b, AZR1c, AZR2);
   onlar buradaki işlevleri ve "avcizirh" olayını kullanır. Çevrimiçi: protokol değişmez, zırh yerel cihazda yutar. Rastgelelik yok.
   ============================================================ */

// HZR: avcı zırhı denge değerleri — kullanıcı onayı bekliyor; tek yerde dursun.
// dayanim: kaç atışı yutar; fiyat: altın karşılığı; onarimOran: tam onarımın fiyata oranı; renk: kademe rengi (HUD)
const HZR = {
  dayanim: { siradan: 3, iyi: 5, nadir: 8 },
  fiyat: { siradan: 400, iyi: 2000, nadir: 15000 },
  onarimOran: 0.75,
  renk: { siradan: "#9ca3af", iyi: "#38bdf8", nadir: "#f59e0b" },
  // AZR1b: dükkân tezgâhı (Diablo gibi): en çok `yuva` teklif; her yuva `cikma` olasılıkla dolu; kademe ağırlıkları
  dukkan: { yuva: 3, cikma: 0.6, kademe: { siradan: 0.70, iyi: 0.25, nadir: 0.05 } },
  // AZR1c: sandıktan düşen zırhın kademe olasılığı (nadir kademe yalnız nadir sandıktan; denge kullanıcı onayı bekliyor)
  sandik: { siradan: 0.8, iyi: 0.2 },
  // AZR1c: pikap değeri (kind "azirh") ↔ kademe sırası: 0 sıradan, 1 iyi, 2 nadir
  kademeSira: ["siradan", "iyi", "nadir"],
};

// Kimlik → tanım ve bilinen avcılar (veri bir kez okunur; CHARACTERS'a bakılmaz: loadSave game.js'te CHARACTERS'tan önce çalışır)
let _avciZirhHarita = null, _avciZirhAvcilar = null;
function _avciZirhHazirla() {
  if (_avciZirhHarita) return;
  _avciZirhHarita = new Map();
  _avciZirhAvcilar = new Set();
  const veri = typeof AVCI_ZIRH_VERI !== "undefined" && Array.isArray(AVCI_ZIRH_VERI) ? AVCI_ZIRH_VERI : [];
  for (const z of veri) {
    if (!z || typeof z.id !== "string" || typeof z.avci !== "string") continue;
    _avciZirhHarita.set(z.id, z);
    _avciZirhAvcilar.add(z.avci);
  }
}
function _avciZirhNesne(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function _avciZirhAvciVar(ck) { _avciZirhHazirla(); return typeof ck === "string" && _avciZirhAvcilar.has(ck); }

// Tanım (yoksa null)
function avciZirhTanim(id) {
  if (typeof id !== "string") return null;
  _avciZirhHazirla();
  return _avciZirhHarita.get(id) || null;
}

// Bir avcının zırhları, kimlik sırasıyla
function avciZirhListesi(charKey) {
  _avciZirhHazirla();
  const liste = [];
  for (const z of _avciZirhHarita.values()) if (z.avci === charKey) liste.push(z);
  return liste.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

// Azami dayanım (tanım ya da kimlik); bilinmeyen kademe sıradan sayılır
function avciZirhAzami(tanim) {
  const tn = typeof tanim === "string" ? avciZirhTanim(tanim) : tanim;
  if (!tn || typeof tn !== "object") return 0;
  return Object.prototype.hasOwnProperty.call(HZR.dayanim, tn.kademe) ? HZR.dayanim[tn.kademe] : HZR.dayanim.siradan;
}

// Kayıt temizleyici (loadSave): yalnız bilinen avcı ve onun zırhı; kalan tamsayı [0, azami]; kırık ya da sahipsiz giyili null. Hata fırlatmaz.
function avciZirhKayitTemizle(s) {
  const temiz = {};
  try {
    const ham = _avciZirhNesne(s) ? s.zirhByChar : null;
    if (_avciZirhNesne(ham)) {
      for (const ck of Object.keys(ham)) {
        if (!_avciZirhAvciVar(ck)) continue;
        const k = ham[ck];
        if (!_avciZirhNesne(k)) continue;
        const hs = _avciZirhNesne(k.sahip) ? k.sahip : {};
        const sahip = {};
        for (const id of Object.keys(hs)) {
          const tn = avciZirhTanim(id);
          if (!tn || tn.avci !== ck) continue; // bilinmeyen ya da başka avcının zırhı
          let v = Math.round(Number(hs[id]));
          if (!Number.isFinite(v)) v = 0; // bozuk değer: sahiplik kalır, kırık sayılır (onarılabilir)
          sahip[id] = Math.max(0, Math.min(avciZirhAzami(tn), v));
        }
        const giyili = typeof k.giyili === "string" && Object.prototype.hasOwnProperty.call(sahip, k.giyili) && sahip[k.giyili] > 0 ? k.giyili : null;
        temiz[ck] = { sahip, giyili };
      }
    }
  } catch (_) { /* bozuk veri: eldeki temiz kısım kalır */ }
  if (_avciZirhNesne(s)) s.zirhByChar = temiz;
  return temiz;
}

// save erişimi (game.js'teki let save; hazır değilse null)
function _avciZirhSave() {
  try { return typeof save === "object" && save ? save : null; } catch (_) { return null; }
}
// Salt okuma: avcının kaydı (yoksa null, oluşturmaz; HUD her karede çağırır)
function _avciZirhOku(ck) {
  const sv = _avciZirhSave();
  if (!sv || !_avciZirhAvciVar(ck) || !_avciZirhNesne(sv.zirhByChar)) return null;
  const d = sv.zirhByChar[ck];
  return _avciZirhNesne(d) && _avciZirhNesne(d.sahip) ? d : null;
}
function _avciZirhSahip(d, id) { return Object.prototype.hasOwnProperty.call(d.sahip, id); }
function _avciZirhKalan(d, id) { const v = Number(d.sahip[id]); return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0; }
function _avciZirhKaydet() { try { if (typeof persistSave === "function") persistSave(); } catch (_) { /* depolama kapalı: bellekte kalır */ } }

// Avcının kaydı (yoksa oluşturur); bilinmeyen avcıda null
function avciZirhDurum(charKey) {
  const sv = _avciZirhSave();
  if (!sv || !_avciZirhAvciVar(charKey)) return null;
  if (!_avciZirhNesne(sv.zirhByChar)) sv.zirhByChar = {};
  let d = sv.zirhByChar[charKey];
  if (!_avciZirhNesne(d)) d = sv.zirhByChar[charKey] = { sahip: {}, giyili: null };
  if (!_avciZirhNesne(d.sahip)) d.sahip = {};
  if (typeof d.giyili !== "string") d.giyili = null;
  return d;
}

// Giyili ve kırık olmayan zırh: { tanim, kalan, azami } | null
function avciZirhGiyili(charKey) {
  const d = _avciZirhOku(charKey);
  if (!d || typeof d.giyili !== "string") return null;
  const tn = avciZirhTanim(d.giyili);
  if (!tn || tn.avci !== charKey || !_avciZirhSahip(d, d.giyili)) return null;
  const azami = avciZirhAzami(tn);
  const kalan = Math.min(_avciZirhKalan(d, d.giyili), azami);
  if (kalan <= 0) return null;
  return { tanim: tn, kalan, azami };
}

// AZR2'nin 3B giysi önbellek anahtarı: giyili ve sağlam zırhın kimliği, yoksa ""
function avciZirhGorunumAnahtari(charKey) {
  const g = avciZirhGiyili(charKey);
  return g ? g.tanim.id : "";
}

// Zırh ver: "yeni" | "onarildi" | "zaten" | null (geçersiz kimlik ya da başka avcının zırhı)
function avciZirhVer(charKey, id) {
  const tn = avciZirhTanim(id);
  if (!tn || tn.avci !== charKey) return null;
  const d = avciZirhDurum(charKey);
  if (!d) return null;
  const azami = avciZirhAzami(tn);
  let sonuc;
  if (!_avciZirhSahip(d, id)) sonuc = "yeni";
  else if (_avciZirhKalan(d, id) < azami) sonuc = "onarildi";
  else return "zaten";
  d.sahip[id] = azami;
  _avciZirhKaydet();
  avciZirhDegisti();
  return sonuc;
}

// Giy: yalnız sahip olunan ve kırık olmayan zırh
function avciZirhGiy(charKey, id) {
  const tn = avciZirhTanim(id);
  if (!tn || tn.avci !== charKey) return false;
  const d = avciZirhDurum(charKey);
  if (!d || !_avciZirhSahip(d, id) || _avciZirhKalan(d, id) <= 0) return false;
  if (d.giyili !== id) {
    d.giyili = id;
    _avciZirhKaydet();
    avciZirhDegisti();
  }
  return true;
}

// Çıkar: giyili zırh varsa çıkarır (true)
function avciZirhCikar(charKey) {
  const d = _avciZirhOku(charKey);
  if (!d || !d.giyili) return false;
  d.giyili = null;
  _avciZirhKaydet();
  avciZirhDegisti();
  return true;
}

// Onarım bedeli (altın): fiyat × onarimOran × eksik / azami, yukarı yuvarlanır; tam ya da sahip olunmayan zırhta 0
function avciZirhOnarimBedeli(charKey, id) {
  const tn = avciZirhTanim(id);
  if (!tn || tn.avci !== charKey) return 0;
  const d = _avciZirhOku(charKey);
  if (!d || !_avciZirhSahip(d, id)) return 0;
  const azami = avciZirhAzami(tn);
  const eksik = azami - Math.min(_avciZirhKalan(d, id), azami);
  if (!(eksik > 0) || !(azami > 0)) return 0;
  const fiyat = Object.prototype.hasOwnProperty.call(HZR.fiyat, tn.kademe) ? HZR.fiyat[tn.kademe] : HZR.fiyat.siradan;
  return Math.ceil(fiyat * HZR.onarimOran * eksik / azami);
}

// Onar: altın yetiyorsa düşer ve zırhı tama getirir
function avciZirhOnar(charKey, id) {
  const bedel = avciZirhOnarimBedeli(charKey, id);
  const sv = _avciZirhSave();
  if (!(bedel > 0) || !sv) return false;
  const para = Number(sv.para) || 0;
  if (para < bedel) return false;
  const d = avciZirhDurum(charKey);
  if (!d) return false;
  sv.para = para - bedel;
  d.sahip[id] = avciZirhAzami(id);
  _avciZirhKaydet();
  avciZirhDegisti();
  return true;
}

// damagePlayer kancası: yalnız atış ("mermi") hasarını, oyun sürerken, oyuncunun avcısının giyili sağlam zırhı yutar. true = hasar yok
function avciZirhHasarYut(kaynak) {
  if (kaynak !== "mermi") return false;
  if (typeof game === "undefined" || !game || !game.running || !game.player || game.player.dead) return false;
  const P = game.player, ck = P.charKey;
  const d = _avciZirhOku(ck);
  if (!d || typeof d.giyili !== "string") return false;
  const id = d.giyili, tn = avciZirhTanim(id);
  if (!tn || tn.avci !== ck || !_avciZirhSahip(d, id)) return false;
  const kalan = Math.min(_avciZirhKalan(d, id), avciZirhAzami(tn));
  if (kalan <= 0) { d.giyili = null; return false; }
  const koru = typeof avciTakiDikisKoru === "function" && avciTakiDikisKoru(ck); // AZR4: Usta Dikiş, her 4. vuruşta dayanım kaybı yok
  const yeni = koru ? kalan : kalan - 1;
  d.sahip[id] = yeni;
  // Normal vuruştaki kadar dokunulmazlık (sunucu kipinde sunucu da aynısını koyar)
  P.invuln = Math.max(P.invuln || 0, typeof SBT === "object" && SBT && SBT.dokunulmazSn > 0 ? SBT.dokunulmazSn : 1.2);
  // Kıvılcım halkası (sabit açılar), vuruş parçacıkları, yüzen kalkan
  const renk = HZR.renk[tn.kademe] || HZR.renk.siradan;
  const az = typeof aeAzHareket === "function" && aeAzHareket();
  if (Array.isArray(game.particles)) {
    const n = az ? 3 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, sp = 70 + (i % 3) * 30;
      game.particles.push({ x: P.x, y: P.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 25, life: 0.35, color: i % 2 ? "#ffffff" : renk });
    }
  }
  if (typeof spawnHitParticles === "function") spawnHitParticles(P.x, P.y);
  if (typeof showFloat === "function") showFloat("🛡️", P.x, P.y - 34);
  const sesVar = typeof audio === "object" && audio;
  if (yeni <= 0) {
    d.giyili = null; // kırıldı: sahip kaydında 0 kalır
    if (typeof showToast === "function") showToast(t("🛡️ Zırhın kırıldı! Onarmak için dükkâna ya da karakter kartına git."));
    if (sesVar && typeof audio.kalkanKirilma === "function") audio.kalkanKirilma();
  } else if (sesVar && typeof audio.zirh === "function") audio.zirh();
  _avciZirhKaydet();
  avciZirhDegisti();
  return true;
}

// Değişiklik bildirimi: "avcizirh" olayı (AZR2 3B giysi dinler) ve açık envanterin tazelenmesi
function avciZirhDegisti() {
  try {
    if (typeof document !== "undefined" && typeof CustomEvent === "function") document.dispatchEvent(new CustomEvent("avcizirh"));
  } catch (_) { /* olay kurulamadı */ }
  try {
    const p = typeof document !== "undefined" ? document.getElementById("inv-panel") : null;
    if (p && p.classList.contains("open") && typeof closeInventory === "function" && typeof toggleInventory === "function") {
      closeInventory();
      toggleInventory();
    }
  } catch (_) { /* envanter yok */ }
}

// HUD: kalplerin yanında kademe renginde kalkan + kalan/azami kadar küçük nokta (dar ekranda en çok 23 px genişlikte iki satır)
function avciZirhHudOgesi(bilgi) {
  const kap = document.createElement("span");
  kap.className = "avci-zirh-hud";
  kap.style.cssText = "display:inline-flex;align-items:center;gap:2px;margin-inline-start:4px;vertical-align:middle;line-height:0;pointer-events:none;";
  if (!bilgi || !bilgi.tanim) return kap;
  const renk = HZR.renk[bilgi.tanim.kademe] || HZR.renk.siradan;
  kap.setAttribute("role", "img");
  kap.setAttribute("aria-label", `🛡️ ${bilgi.kalan}/${bilgi.azami}`);
  kap.title = String(bilgi.tanim.ad || "");
  kap.innerHTML = `<svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M6 0.6 L11.2 2.4 V6.6 C11.2 9.8 9 12.2 6 13.4 C3 12.2 0.8 9.8 0.8 6.6 V2.4 Z" fill="${renk}" stroke="rgba(0,0,0,0.55)" stroke-width="1"/></svg>`;
  const noktalar = document.createElement("span");
  noktalar.style.cssText = "display:inline-flex;flex-wrap:wrap;gap:1px;max-width:23px;";
  for (let i = 0; i < bilgi.azami; i++) {
    const n = document.createElement("i");
    const dolu = i < bilgi.kalan;
    n.className = dolu ? "dolu" : "bos";
    n.style.cssText = `display:block;width:4px;height:4px;border-radius:50%;background:${dolu ? renk : "rgba(255,255,255,0.22)"};`;
    noktalar.appendChild(n);
  }
  kap.appendChild(noktalar);
  return kap;
}

// ---------- AZR1c: sandık ganimeti ----------

// Sandıktan düşen "azirh" pikabını ALAN yerel oyuncunun avcısı için kademesinden bir zırh (pikap avcıdan bağımsızdır: çevrimiçinde
// herkes aynı pikabı görür, alan kendi avcısına göre kazanır). Önce sahip olunmayanlar; hepsine sahipse eksik dayanımlı olan onarılır.
// Seçim tohumlu (elitRnd; tohum: sandikTuz()|bölüm|sandık sırası|j|avcı), Math.random yok. konum: { x, y } yüzen simge için (isteğe bağlı).
// Dönüş: { sonuc, tanim }; sonuc "yeni" | "onarildi" (bildirim ve ses burada, kayıt avciZirhVer'de) ya da "tam" (hepsi tam) |
// null (avcının o kademede zırhı yok): bu ikisinde altın telafisini çağıran verir (sandik.js › sandikPikapTopla).
function avciZirhPikapAl(kademeSira, tohum, konum) {
  const P = typeof game !== "undefined" && game ? game.player : null;
  if (!P || !_avciZirhAvciVar(P.charKey)) return { sonuc: null, tanim: null };
  const ck = P.charKey, siralar = HZR.kademeSira;
  let sira = Math.floor(Number(kademeSira));
  if (!Number.isFinite(sira)) sira = 0;
  sira = Math.max(0, Math.min(siralar.length - 1, sira));
  const kademe = siralar[sira];
  const liste = avciZirhListesi(ck).filter((z) => z.kademe === kademe);
  if (!liste.length) return { sonuc: null, tanim: null };
  const d = _avciZirhOku(ck);
  // önce sahip olunmayanlar; hepsine sahipse eksik dayanımlılar
  let adaylar = liste.filter((z) => !d || !_avciZirhSahip(d, z.id));
  if (!adaylar.length) adaylar = liste.filter((z) => _avciZirhKalan(d, z.id) < avciZirhAzami(z));
  if (!adaylar.length) return { sonuc: "tam", tanim: null };
  const r = typeof elitRnd === "function" ? elitRnd("azirh|" + String(tohum), sira) : 0;
  const tn = adaylar[Math.max(0, Math.min(adaylar.length - 1, Math.floor(r * adaylar.length)))];
  const sonuc = avciZirhVer(ck, tn.id); // kaydeder ve "avcizirh" olayını yayar
  if (sonuc === "yeni" || sonuc === "onarildi") {
    const ad = String(tn.ad || tn.id);
    if (typeof showToast === "function") showToast(sonuc === "yeni" ? t("🛡️ {ad} senin oldu!", { ad }) : t("🛡️ {ad} onarıldı!", { ad }));
    if (konum && Number.isFinite(konum.x) && Number.isFinite(konum.y) && typeof showFloat === "function") {
      showFloat("🛡️", konum.x, konum.y, HZR.renk[kademe] || HZR.renk.siradan);
    }
    // ses: nadir ganimet sesleri (sandikPikapUcus düzeni): nadirde yıldız, öbürlerinde mücevher
    if (typeof audio === "object" && audio) {
      if (sira >= 2 && typeof audio.yildiz === "function") audio.yildiz();
      else if (sira >= 2 && typeof audio.levelUp === "function") audio.levelUp();
      else if (typeof audio.gem === "function") audio.gem();
    }
  }
  return { sonuc, tanim: tn };
}

// AZR1c: nadir sandığın içeriği (sandik.js › _sandikNadirIcerik çağırır; her çağrıda yeni dizi). AZR4 nadir silah ve takı dallarını
// buraya ekleyecek: tuz ve bölüm tohumlu seçim için verilir (Math.random yok). Şimdilik nadir kademeli zırh pikabı + 3 elmas.
function avciZirhNadirSandikIcerik(tuz, level) {
  if (typeof avciNadirSandikIcerik === "function") return avciNadirSandikIcerik(tuz, level); // AZR4: zırh / nadir silah / takı dalı
  return [{ tur: "azirh", deger: HZR.kademeSira.indexOf("nadir") }, { tur: "elmas", deger: 3 }];
}

// ====== AZR1b: zırh arayüzü (simge, 🎒 envanter, karakter kartı, dükkân tezgâhı ve onarım) ======
// Simge gorsel/azirh-<id>.webp; yüklenemezse kademe renginde CSS kalkan (içinde zırhın ana rengi). Tezgâh Diablo gibi: her yuva
// HZR.dukkan.cikma olasılıkla dolar, kademe ağırlıkla seçilir; elitRnd ile belirlenimli (aynı tuz → aynı tezgâh).
const _azrSimgeYok = new Set();      // yüklenemeyen simgeler: bir daha istenmez (her çizimde 404 olmasın)
const _azrStokOnbellek = new Map();  // tohum → teklif kimlikleri: satın alınca tezgâh kaymasın
let _azrKartSecim = null;            // karakter kartında seçili hücre { ck, id }

function _azrEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function _azrRenk(v, yedek) { return typeof v === "string" && /^#[0-9a-fA-F]{3,8}$/.test(v) ? v : yedek; }
function _azrKademeRenk(tn) {
  return _azrRenk(tn && Object.prototype.hasOwnProperty.call(HZR.renk, tn.kademe) ? HZR.renk[tn.kademe] : null, HZR.renk.siradan);
}
function _azrFiyat(tn) { return tn && Object.prototype.hasOwnProperty.call(HZR.fiyat, tn.kademe) ? HZR.fiyat[tn.kademe] : HZR.fiyat.siradan; }
function _azrPara() { const sv = _avciZirhSave(); const v = sv ? Number(sv.para) : 0; return Number.isFinite(v) ? v : 0; }
function _azrBildir(m) { if (typeof showToast === "function") showToast(m); }
function _azrSes() { if (typeof audio === "object" && audio && typeof audio.buy === "function") audio.buy(); }

// Kademe adı (arayüz)
function avciZirhKademeAd(k) { return k === "nadir" ? t("Nadir") : k === "iyi" ? t("İyi") : t("Sıradan"); }

// Zırh simgesi: resim + altında CSS kalkan yedeği (resim yüklenince yedek gizlenir, yüklenemezse resim kaldırılır)
function avciZirhSimgeHtml(tanim, boyutPx) {
  const tn = typeof tanim === "string" ? avciZirhTanim(tanim) : tanim;
  if (!tn || typeof tn.id !== "string") return "";
  const b = Math.max(12, Math.min(256, Math.round(Number(boyutPx)) || 40));
  const ana = _azrRenk(Array.isArray(tn.renk) ? tn.renk[0] : null, "#64748b");
  let img = "";
  if (/^[a-z0-9-]+$/.test(tn.id) && !_azrSimgeYok.has(tn.id)) {
    const k = "azirh-" + tn.id;
    const paket = typeof window !== "undefined" && window.GORSEL_PAKET ? window.GORSEL_PAKET[k] : null;
    const src = typeof paket === "string" && paket ? paket : "gorsel/" + k + ".webp";
    img = `<img src="${_azrEsc(src)}" alt="" draggable="false" data-azr="${tn.id}" onload="avciZirhSimgeYuklendi(this)" onerror="avciZirhSimgeHata(this)">`;
  }
  return `<span class="azr-simge" style="width:${b}px;height:${b}px;--azr-kad:${_azrKademeRenk(tn)};--azr-ana:${ana}" aria-hidden="true"><span class="azr-yedek"></span>${img}</span>`;
}
function avciZirhSimgeYuklendi(im) { try { if (im && im.parentNode) im.parentNode.classList.add("yuklu"); } catch (_) { /* yok */ } }
function avciZirhSimgeHata(im) {
  try {
    if (!im) return;
    if (im.dataset && im.dataset.azr) _azrSimgeYok.add(im.dataset.azr);
    if (im.parentNode) im.parentNode.classList.remove("yuklu");
    im.remove();
  } catch (_) { /* yok */ }
}

// Dayanım noktaları (renk üst öğedeki --azr-kad)
function _azrNoktaHtml(kalan, azami) {
  let s = '<span class="azr-nokta" aria-hidden="true">';
  for (let i = 0; i < azami; i++) s += i < kalan ? '<i class="dolu"></i>' : "<i></i>";
  return s + "</span>";
}

// Avcının bu zırhla durumu: { sahip, kalan, azami, kirik, giyili }
function _azrDurumu(charKey, tn) {
  const d = _avciZirhOku(charKey), azami = avciZirhAzami(tn);
  const sahip = !!d && _avciZirhSahip(d, tn.id);
  const kalan = sahip ? Math.min(_avciZirhKalan(d, tn.id), azami) : 0;
  return { sahip, kalan, azami, kirik: sahip && kalan <= 0, giyili: sahip && kalan > 0 && d.giyili === tn.id };
}
function _azrDayanimHtml(z) {
  const yazi = z.sahip ? t("Dayanım: {kalan}/{azami}", { kalan: z.kalan, azami: z.azami }) : t("Dayanım: {n}", { n: z.azami });
  return `<span class="azr-dayanim">${_azrEsc(yazi)}${z.sahip ? _azrNoktaHtml(z.kalan, z.azami) : ""}${z.kirik ? " " + _azrEsc(t("💔 Kırık")) : ""}</span>`;
}

// Tohumlu [0,1): elitRnd (elit-hayalet.js) varsa o; yoksa aynı biçimde FNV yedeği
function _azrRnd(tohum, n) {
  if (typeof elitRnd === "function") {
    const v = Number(elitRnd(tohum, n));
    if (Number.isFinite(v) && v >= 0 && v < 1) return v;
  }
  const s = tohum + "#" + n;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// Tezgâh: en çok HZR.dukkan.yuva teklif (tanım dizisi), aynı stokta tekrar yok, sahip olunmayanlar önce. Aynı tuz → aynı sonuç
function avciZirhStok(charKey, tuz) {
  const liste = avciZirhListesi(charKey);
  if (!liste.length) return [];
  const tohum = `${tuz}|${charKey}|azr`;
  const eski = _azrStokOnbellek.get(tohum);
  if (eski) return eski.map(avciZirhTanim).filter(Boolean);
  const D = HZR.dukkan && typeof HZR.dukkan === "object" ? HZR.dukkan : {};
  const yuva = Math.max(0, Math.min(liste.length, Math.floor(Number(D.yuva)) || 0));
  const cikma = Number.isFinite(Number(D.cikma)) ? Number(D.cikma) : 0;
  const agir = D.kademe && typeof D.kademe === "object" ? D.kademe : {};
  const kademeler = ["siradan", "iyi", "nadir"];
  const toplam = kademeler.reduce((s, k) => s + Math.max(0, Number(agir[k]) || 0), 0);
  const d = _avciZirhOku(charKey);
  const secilen = [];
  let n = 0;
  for (let y = 0; y < yuva; y++) {
    // her yuva hep 3 sayı tüketir: bir yuvanın sonucu sonrakileri kaydırmaz
    const dolu = _azrRnd(tohum, n++) < cikma;
    const r0 = _azrRnd(tohum, n++), r1 = _azrRnd(tohum, n++);
    if (!dolu || !(toplam > 0)) continue;
    let r = r0 * toplam, kademe = null;
    for (const k of kademeler) {
      const w = Math.max(0, Number(agir[k]) || 0);
      if (!(w > 0)) continue;
      kademe = k;
      if (r < w) break;
      r -= w;
    }
    const aday = liste.filter((z) => z.kademe === kademe && !secilen.includes(z));
    if (!aday.length) continue;
    const yeni = aday.filter((z) => !(d && _avciZirhSahip(d, z.id)));
    const havuz = yeni.length ? yeni : aday;
    secilen.push(havuz[Math.min(havuz.length - 1, Math.floor(r1 * havuz.length))]);
  }
  if (_azrStokOnbellek.size > 64) _azrStokOnbellek.clear();
  _azrStokOnbellek.set(tohum, secilen.map((z) => z.id));
  return secilen.slice();
}

// Dükkânın avcısı ve tuzu: markette oyuncunun avcısı ve o ziyaretin tuzu; menüde seçili avcı, her oyun turunda değişen tuz
function _azrMarkette() {
  return !!(typeof marketAcikMi === "function" && marketAcikMi() && typeof game !== "undefined" && game && game.player);
}
function avciZirhDukkanAvci() {
  if (_azrMarkette()) return game.player.charKey;
  const sv = _avciZirhSave();
  return sv && typeof sv.selectedChar === "string" ? sv.selectedChar : "kinkin";
}
function avciZirhDukkanTuz() {
  if (_azrMarkette()) {
    let tz = "oyun";
    try { if (typeof sandikTuz === "function") tz = String(sandikTuz()); } catch (_) { /* tuz yok */ }
    return tz + "|" + game.level;
  }
  const sv = _avciZirhSave();
  const s = sv && Number.isFinite(Number(sv.sandikSayac)) ? Math.floor(Number(sv.sandikSayac)) : 0;
  return "menu|" + s;
}

// Satın al: sahip olunmayan, o avcının zırhı; altın yetiyorsa düşer ve zırh tam dayanımla verilir
function avciZirhSatinAl(charKey, id) {
  const tn = avciZirhTanim(id);
  if (!tn || tn.avci !== charKey) return false;
  const d = _avciZirhOku(charKey);
  if (d && _avciZirhSahip(d, id)) return false;
  const sv = _avciZirhSave();
  if (!sv) return false;
  const fiyat = _azrFiyat(tn), para = _azrPara();
  if (!(fiyat > 0) || para < fiyat) return false;
  sv.para = para - fiyat;
  if (avciZirhVer(charKey, id) !== "yeni") { sv.para = para; _avciZirhKaydet(); return false; }
  return true;
}

// 🎒 envanter: oyuncunun avcısının sahip olduğu zırhlar (yoksa bölüm yok). Dokun: giyiliyse çıkar, sağlamsa giy, kırıksa bildirim
function avciZirhEnvanterYuvalari(panel) {
  if (!panel || typeof document === "undefined" || typeof game === "undefined" || !game || !game.player) return;
  const ck = game.player.charKey;
  const sahipler = avciZirhListesi(ck).filter((tn) => _azrDurumu(ck, tn).sahip);
  if (!sahipler.length) return;
  const bas = document.createElement("div");
  bas.className = "inv-baslik azr-inv-baslik";
  bas.textContent = t("🛡️ Zırh");
  panel.appendChild(bas);
  for (const tn of sahipler) {
    const z = _azrDurumu(ck, tn);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "inv-slot azr-inv" + (z.giyili ? " on" : "") + (z.kirik ? " kirik" : "");
    b.dataset.zirh = tn.id;
    b.style.setProperty("--azr-kad", _azrKademeRenk(tn));
    b.setAttribute("aria-pressed", z.giyili ? "true" : "false");
    b.innerHTML = `<span class="inv-img azr-inv-img">${avciZirhSimgeHtml(tn, 40)}</span><span class="inv-name">${_azrEsc(tn.ad)}</span>${_azrNoktaHtml(z.kalan, z.azami)}`;
    b.onclick = (e) => {
      e.stopPropagation();
      const s = _azrDurumu(ck, tn);
      if (s.kirik) { _azrBildir(t("Kırık zırh: karakter kartında ya da dükkânda {bedel} altına onarılır.", { bedel: avciZirhOnarimBedeli(ck, tn.id) })); return; }
      if (s.giyili) avciZirhCikar(ck);
      else if (avciZirhGiy(ck, tn.id)) _azrBildir("🛡️ " + tn.ad);
    };
    panel.appendChild(b);
  }
}

// Karakter kartı: avcının 10 zırhı (5 × 2), seçilince altta ayrıntı; acik = avcı açık (kilitliyse yalnız göz atma)
function avciZirhKartKur(kap, charKey, acik) {
  if (!kap) return;
  const liste = avciZirhListesi(charKey);
  if (!liste.length) { kap.innerHTML = ""; return; }
  const secId = _azrKartSecim && _azrKartSecim.ck === charKey ? _azrKartSecim.id : null;
  let sahipSay = 0;
  const hucreler = liste.map((tn) => {
    const z = _azrDurumu(charKey, tn);
    if (z.sahip) sahipSay++;
    const secili = secId === tn.id;
    const sinif = "azr-hucre azr-" + tn.kademe + (z.sahip ? " sahip" : " yok") + (z.giyili ? " giyili" : "") + (z.kirik ? " kirik" : "") + (secili ? " secili" : "");
    const ic = z.sahip ? avciZirhSimgeHtml(tn, 34) + _azrNoktaHtml(z.kalan, z.azami) : '<span class="azr-siluet" aria-hidden="true">?</span>';
    const etiket = z.sahip ? tn.ad : avciZirhKademeAd(tn.kademe) + " ?";
    return `<button type="button" class="${sinif}" data-zirh="${_azrEsc(tn.id)}" style="--azr-kad:${_azrKademeRenk(tn)}" aria-label="${_azrEsc(etiket)}" aria-pressed="${secili ? "true" : "false"}">${ic}</button>`;
  }).join("");
  kap.innerHTML = `<div class="char-zirh-baslik">${_azrEsc(t("🛡️ Zırhlar"))} <small>${sahipSay}/${liste.length}</small></div>` +
    `<div class="azr-izgara">${hucreler}</div><div class="azr-ayrinti" aria-live="polite"></div>`;
  kap.querySelectorAll(".azr-hucre").forEach((b) => b.addEventListener("click", () => {
    _azrKartSecim = { ck: charKey, id: b.dataset.zirh };
    avciZirhKartKur(kap, charKey, acik);
  }));
  const sec = secId ? avciZirhTanim(secId) : null;
  if (!sec || sec.avci !== charKey) return;
  const z = _azrDurumu(charKey, sec);
  const ay = kap.querySelector(".azr-ayrinti");
  ay.style.setProperty("--azr-kad", _azrKademeRenk(sec));
  const resim = z.sahip ? avciZirhSimgeHtml(sec, 44) : '<span class="azr-siluet-kutu" aria-hidden="true"><span class="azr-siluet">?</span></span>';
  const kaynak = sec.kademe === "nadir" ? t("Nadir: 5 bölümde bir gelen nadir sandıktan ya da şanslıysan dükkândan.") : t("Dükkânda ya da sandıklarda çıkabilir.");
  let html = `<div class="azr-ayrinti-ust">${resim}<div class="azr-ayrinti-metin"><b class="azr-ad">${_azrEsc(sec.ad)}</b> <span class="azr-kademe">${_azrEsc(avciZirhKademeAd(sec.kademe))}</span>` +
    `<p>${_azrEsc(sec.aciklama)}</p><p>${_azrDayanimHtml(z)}</p>` + (z.sahip ? "" : `<p class="azr-kaynak">${_azrEsc(kaynak)}</p>`) + "</div></div>";
  if (acik && z.sahip) {
    let dugme = "";
    if (!z.kirik) {
      dugme += z.giyili
        ? `<button type="button" class="btn btn-small" data-eylem="cikar">${_azrEsc(t("Çıkar"))}</button>`
        : `<button type="button" class="btn btn-small btn-play" data-eylem="giy">${_azrEsc(t("Giy"))}</button>`;
    }
    if (z.kalan < z.azami) {
      const bedel = avciZirhOnarimBedeli(charKey, sec.id);
      dugme += `<button type="button" class="btn btn-small" data-eylem="onar"${_azrPara() < bedel ? " disabled" : ""}>${_azrEsc(t("Onar: {bedel} 🪙", { bedel }))}</button>`;
    }
    if (dugme) html += `<div class="azr-eylem">${dugme}</div>`;
  }
  ay.innerHTML = html;
  ay.querySelectorAll("[data-eylem]").forEach((btn) => btn.addEventListener("click", () => {
    const e = btn.dataset.eylem;
    if (e === "giy") avciZirhGiy(charKey, sec.id);
    else if (e === "cikar") avciZirhCikar(charKey);
    else if (e === "onar") {
      if (!avciZirhOnar(charKey, sec.id)) return;
      _azrSes();
      _azrBildir(t("🔧 {ad} onarıldı!", { ad: sec.ad }));
    }
    avciZirhKartKur(kap, charKey, acik);
  }));
}

// Dükkân satırı (tur: "teklif" tezgâh, "onarim" onarım listesi); var olan .shop-item biçemi
function _azrDukkanSatir(ck, tn, tur, para) {
  const z = _azrDurumu(ck, tn);
  const item = document.createElement("div");
  item.className = `shop-item azr-${tur} azr-${tn.kademe}`;
  item.dataset.zirh = tn.id;
  item.style.setProperty("--azr-kad", _azrKademeRenk(tn));
  const icon = document.createElement("div");
  icon.className = "item-icon";
  icon.innerHTML = avciZirhSimgeHtml(tn, 44);
  item.appendChild(icon);
  const info = document.createElement("div");
  info.className = "item-info";
  info.innerHTML = `<div class="item-name">${_azrEsc(tn.ad)} <span class="azr-kademe">${_azrEsc(avciZirhKademeAd(tn.kademe))}</span></div>` +
    `<div class="item-desc">${_azrEsc(tn.aciklama)}</div>${_azrDayanimHtml(z)}`;
  item.appendChild(info);
  const btn = document.createElement("button");
  btn.type = "button";
  if (!z.sahip) {
    const fiyat = _azrFiyat(tn);
    btn.className = "azr-al";
    btn.textContent = `${t("Satın al")} 💰 ${fiyat}`;
    btn.disabled = para < fiyat;
    btn.onclick = () => {
      if (!avciZirhSatinAl(ck, tn.id)) return;
      if (typeof refreshShop === "function") refreshShop();
      if (typeof konfetiPatlat === "function") konfetiPatlat();
      _azrBildir(t("🛡️ {ad} alındı!", { ad: tn.ad }));
      _azrSes();
    };
  } else if (z.kalan < z.azami) {
    const bedel = avciZirhOnarimBedeli(ck, tn.id);
    btn.className = "azr-onar";
    btn.textContent = t("Onar: {bedel} 🪙", { bedel });
    btn.disabled = para < bedel;
    btn.onclick = () => {
      if (!avciZirhOnar(ck, tn.id)) return;
      if (typeof refreshShop === "function") refreshShop();
      _azrBildir(t("🔧 {ad} onarıldı!", { ad: tn.ad }));
      _azrSes();
    };
  } else {
    btn.textContent = t("Sahipsin");
    btn.disabled = true;
  }
  item.appendChild(btn);
  if (tur === "teklif" && tn.kademe === "nadir" && typeof akiPariltiEkle === "function") akiPariltiEkle(item);
  return item;
}

// Dükkânın 🛡️ Zırhlar sekmesi (refreshShop çağırır): bilgi, tezgâh, onarım
function avciZirhDukkanCiz(content) {
  if (!content || typeof document === "undefined") return;
  const ck = avciZirhDukkanAvci();
  const ad = typeof CHARACTERS === "object" && CHARACTERS && CHARACTERS[ck] ? CHARACTERS[ck].name : t("Avcı");
  const para = _azrPara();
  const bas = document.createElement("div");
  bas.className = "upgrade-header";
  bas.innerHTML = t("🛡️ <b>{ad}</b> için zırhlar", { ad: _azrEsc(ad) }) +
    `<br><span class="hint azr-bilgi">${_azrEsc(t("Zırh yalnız hayaletlerin ATIŞLARINDAN korur; her atış dayanımı 1 azaltır."))}</span>`;
  content.appendChild(bas);
  const alt = (yazi, sinif) => {
    const el = document.createElement("div");
    el.className = "azr-alt-baslik " + sinif;
    el.textContent = yazi;
    content.appendChild(el);
  };
  const bos = (yazi) => {
    const el = document.createElement("div");
    el.className = "azr-bos";
    el.textContent = yazi;
    content.appendChild(el);
  };
  alt(t("🛒 Tezgâh"), "azr-tezgah-baslik");
  const stok = avciZirhStok(ck, avciZirhDukkanTuz());
  if (!stok.length) bos(t("Bugün tezgâhta zırh yok. Bir sonraki markette yeniden bak!"));
  for (const tn of stok) content.appendChild(_azrDukkanSatir(ck, tn, "teklif", para));
  alt(t("🔧 Onarım"), "azr-onarim-baslik");
  const eksik = avciZirhListesi(ck).filter((tn) => { const z = _azrDurumu(ck, tn); return z.sahip && z.kalan < z.azami; });
  if (!eksik.length) bos(t("Onarılacak zırh yok."));
  for (const tn of eksik) content.appendChild(_azrDukkanSatir(ck, tn, "onarim", para));
}
