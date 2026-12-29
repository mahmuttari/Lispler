/* ============================================================
   KSB1 (21 Aralık 2026): Ana menü kasabası.
   Kullanıcı: "her bir buton yerine küçük güzel bir görsel, bir kasaba / base gibi bir görüntü; gpt ile".
   Menü düğmeleri yerinde kalır (kimlikleri, onclick'leri, rozetleri, çevirileri değişmez); her biri bir yapı olur:
   ChatGPT'nin çizdiği yapı resmi (gorsel/kasaba/ksNN.webp) + altında tahta tabela. Süs ve efektler (duman, parıltı,
   ateşböceği, girdap, uçan hayalet, kalp) de ChatGPT resmi; hareketler yalnız CSS ile (kasaba.css). Hiçbir şey sabit
   durmaz: yapılar hafifçe soluklanır, balon salınır, kapının girdabı döner, bacalardan duman çıkar.
   Süs yerleşimi rastgele değildir: sabit yerler ve sabit gecikmeler (kullanıcı 20 Ara: "donatı rastgele olmasın").
   ============================================================ */

const KASABA_YAPILAR = [
  // [seçici, resim no, ızgara sınıfı, efektler]
  [".btn-tur", 1, "ks-tur", ["hayalet"]],
  [".btn-play", 2, "ks-oyna", ["girdap", "parilti"]],
  [".btn-online", 13, "ks-online", ["sinyal"]],
  ["[onclick='openCharacters()']", 3, "", ["parilti"]],
  ["[onclick='openShop()']", 4, "", ["parilti"]],
  ["[onclick='openLeaderboard()']", 5, "", ["parilti"]],
  ["#menu-album", 6, "", []],
  ["#menu-koy", 7, "", ["duman"]],
  ["#menu-yaris", 25, "", ["parilti"]], // ARY1: 🏁 Yarış garajı (ChatGPT YR07)
  ["#menu-cnv", 8, "", []],
  ["#menu-fta", 9, "", ["flas"]],
  ["#menu-gorev", 10, "", []],
  ["#menu-bulmaca", 11, "", ["parilti"]],
  ["#menu-sus", 12, "", ["kalp"]],
  ["#menu-arkadas", 14, "", ["kalp", "duman"]],
  ["#menu-onarim", 26, "", ["parilti"]], // ONR1: 🔧 Onarım Merkezi (ChatGPT KS26)
];
// Süsler: [resim no, sol %, üst %, genişlik %, sınıf] (yapıların arkasında, dokunulmaz)
const KASABA_SUSLER = [
  [15, -3, 24, 9, "ks-lamba"], [15, 94, 49, 9, "ks-lamba ks-g2"], [15, -3, 74, 9, "ks-lamba ks-g3"],
  [18, 92, 92, 10, "ks-kabak"], [18, -2, 50, 8, "ks-kabak ks-g2"],
  [16, -1, 74, 13, "ks-agac"], [16, 88, 72, 13, "ks-agac ks-g2"], [17, 7, 90, 8, "ks-tabela"],
];
const KASABA_ATESBOCEGI = 7; // sabit yollar (kasaba.css: .ks-ab1 … .ks-ab7)

function kasabaYol(no) { return "gorsel/kasaba/ks" + String(no).padStart(2, "0") + ".webp"; }

// Düğmenin yazısını (baştaki emoji ya da 3D simge hariç) tabelaya taşır; rozet düğmede kalır
function _kasabaTabela(btn) {
  const tabela = document.createElement("span");
  tabela.className = "kasaba-tabela";
  for (const n of [...btn.childNodes]) {
    if (n.nodeType === 1 && (n.classList.contains("rozet") || n.classList.contains("kasaba-resim"))) continue;
    if (n.nodeType === 1 && n.classList.contains("ui-simge")) { n.remove(); continue; }
    if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/^[\s\p{Extended_Pictographic}\u200d\ufe0f▶]+/u, "");
    tabela.appendChild(n);
  }
  if (!tabela.textContent.trim()) {
    const ad = btn.getAttribute("aria-label");
    if (ad) tabela.textContent = typeof t === "function" ? t(ad) : ad;
  }
  return tabela;
}

function _kasabaEfekt(kap, tur) {
  const ek = (no, sinif) => {
    const i = document.createElement("img");
    i.className = "kasaba-efekt " + sinif; i.src = kasabaYol(no); i.alt = ""; i.draggable = false;
    i.setAttribute("aria-hidden", "true"); kap.appendChild(i);
  };
  if (tur === "duman") { ek(19, "ks-duman"); ek(19, "ks-duman ks-g2"); ek(19, "ks-duman ks-g3"); }
  else if (tur === "parilti") { ek(20, "ks-parilti"); ek(20, "ks-parilti ks-g2"); }
  else if (tur === "girdap") ek(22, "ks-girdap");
  else if (tur === "hayalet") ek(23, "ks-ucan");
  else if (tur === "kalp") { ek(24, "ks-kalp"); ek(24, "ks-kalp ks-g2"); }
  else if (tur === "sinyal") { ek(21, "ks-sinyal"); ek(21, "ks-sinyal ks-g2"); }
  else if (tur === "flas") ek(20, "ks-flas");
}

function kasabaKur() {
  const menu = document.querySelector("#screen-menu .menu-buttons");
  if (!menu || menu.classList.contains("kasaba")) return;
  if (/[?&]kasaba=0\b/.test(location.search)) return; // eski hap düğmeli menü (men3/men5 sınamaları bununla koşar)
  const sag = menu.parentElement;
  menu.classList.add("kasaba");
  document.getElementById("screen-menu").classList.add("kasaba-menu");
  // Dünya Turu, OYNA ve Online/Arkadaşlar satırı kasaba ızgarasına girer (DOM'da yer değiştirir, olaylar korunur)
  const satir = menu.querySelector(".menu-satir");
  for (const [sec, no, sinif, efektler] of KASABA_YAPILAR) {
    const btn = sag.querySelector(sec);
    if (!btn) continue;
    btn.classList.add("kasaba-yapi");
    btn.dataset.ks = String(no); // efektlerin yeri kasaba.css'te yapıya göre
    if (sinif) btn.classList.add(sinif);
    btn.classList.remove("menu-dugme-resim");
    btn.style.backgroundImage = "";
    delete btn.dataset.menuDugme; // 9 dilimli düğme resmi çizilmez
    const resim = document.createElement("span");
    resim.className = "kasaba-resim";
    resim.innerHTML = `<img src="${kasabaYol(no)}" alt="" draggable="false">`;
    for (const e of efektler) _kasabaEfekt(resim, e);
    const tabela = _kasabaTabela(btn);
    btn.insertBefore(resim, btn.firstChild);
    btn.insertBefore(tabela, resim.nextSibling);
    menu.appendChild(btn);
  }
  if (satir && !satir.children.length) satir.remove();
  // Süsler ve ateşböcekleri
  const sus = document.createElement("div");
  sus.className = "kasaba-sus"; sus.setAttribute("aria-hidden", "true");
  for (const [no, x, y, w, sinif] of KASABA_SUSLER) {
    const i = document.createElement("img");
    i.src = kasabaYol(no); i.alt = ""; i.draggable = false; i.className = sinif;
    i.style.cssText = `left:${x}%;top:${y}%;width:${w}%`;
    sus.appendChild(i);
  }
  for (let k = 1; k <= KASABA_ATESBOCEGI; k++) {
    const i = document.createElement("img");
    i.src = kasabaYol(21); i.alt = ""; i.draggable = false; i.className = "ks-ab ks-ab" + k;
    sus.appendChild(i);
  }
  menu.insertBefore(sus, menu.firstChild);
  // Dokununca yapı zıplar (yazı yerinde kalır), sonra asıl işlev çalışır
  menu.addEventListener("pointerdown", (e) => {
    const y = e.target.closest(".kasaba-yapi");
    if (!y) return;
    y.classList.remove("ks-zipla"); void y.offsetWidth; y.classList.add("ks-zipla");
  });
}
