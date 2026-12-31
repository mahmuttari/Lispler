/* GL4 (6 Aralık 2026, kullanıcı: "WebGL2 ile açılmasın zaten yedek falan gerek yok"): oyun yalnız WebGL2 ile çalışır.
   three.js r170 WebGL2 ister; 2D yedek çizim (MSH6 avcı ve ARC8 araç kare tabloları) ve "3D karakterler" kapatma ayarı
   kaldırıldı. WebGL2 yoksa oyun açılmaz, "Bu cihaz desteklenmiyor" ekranı çıkar (Android'de GL3: Play zaten göstermez).
   Otomasyon tarayıcısı (navigator.webdriver; sınamalar, mağaza görseli üretimi) ekranı görmez: GPU'suz sunucuda da koşabilsin.
   <head>'de, oyun betiklerinden önce yüklenir: belgeye ilk yakalama dinleyicisini o koyar, dokunuş oyuna (ses, menü) inmez. */
(function () {
  "use strict";
  let var2 = false;
  // WGL1 (7 Aralık 2026): tanılama (bayraktan bağımsız, zararsız): GPU çizici adı ve "büyük başarım eksikliği olmadan" bağlam açılıp açılmadığı
  // (açılmıyorsa WebGL yazılımla çalışıyor demektir). kayit.js oturum özetine yazar; zayıf tabletlerin gerçek GPU'su var mı öğrenmek için.
  const bilgi = { cizici: "", satici: "", yazilim: null };
  window.GL2_BILGI = bilgi;
  try {
    const c = document.createElement("canvas");
    const g = c.getContext("webgl2");
    var2 = !!g;
    if (g) {
      try { const e = g.getExtension("WEBGL_debug_renderer_info"); if (e) { bilgi.cizici = String(g.getParameter(e.UNMASKED_RENDERER_WEBGL) || "").slice(0, 120); bilgi.satici = String(g.getParameter(e.UNMASKED_VENDOR_WEBGL) || "").slice(0, 60); } } catch (_) { /* eklenti yok */ }
      const k = g.getExtension("WEBGL_lose_context"); if (k) k.loseContext(); // denetim bağlamı sayfa sınırından düşsün
      try {
        const c2 = document.createElement("canvas"), g2 = c2.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
        bilgi.yazilim = !g2 || /swiftshader|llvmpipe|software|basic render/i.test(bilgi.cizici);
        if (g2) { const k2 = g2.getExtension("WEBGL_lose_context"); if (k2) k2.loseContext(); }
      } catch (_) { /* denetlenemedi */ }
    }
  } catch (_) { var2 = false; }
  window.GL2_VAR = var2;
  window.GL2_YOK = !var2 && !navigator.webdriver;
  if (!window.GL2_YOK) return;
  const METIN = {
    tr: ["Bu cihaz desteklenmiyor", "Hayalet Avcıları 3D grafik (WebGL 2) ister; bu tarayıcı ya da cihaz bunu sağlamıyor.", "Tarayıcını güncellemeyi ya da başka bir cihaz denemeyi unutma."],
    en: ["This device isn't supported", "Ghost Hunters needs 3D graphics (WebGL 2), which this browser or device doesn't provide.", "Try updating your browser or using another device."],
    es: ["Este dispositivo no es compatible", "Cazadores de Fantasmas necesita gráficos 3D (WebGL 2) y este navegador o dispositivo no los ofrece.", "Prueba a actualizar el navegador o a usar otro dispositivo."],
    zh: ["不支持此设备", "幽灵猎人需要 3D 图形（WebGL 2），此浏览器或设备不支持。", "请尝试更新浏览器或换一台设备。"],
    hi: ["यह डिवाइस समर्थित नहीं है", "भूत शिकारी को 3D ग्राफ़िक्स (WebGL 2) चाहिए, जो यह ब्राउज़र या डिवाइस नहीं देता।", "ब्राउज़र अपडेट करें या कोई दूसरा डिवाइस आज़माएँ।"],
    ar: ["هذا الجهاز غير مدعوم", "تحتاج لعبة صائدو الأشباح إلى رسومات ثلاثية الأبعاد (WebGL 2)، وهذا المتصفح أو الجهاز لا يوفرها.", "جرّب تحديث المتصفح أو استخدام جهاز آخر."],
  };
  let dil = "";
  try { dil = localStorage.getItem("hayaletAvcilariDil") || ""; } catch (_) { /* depolama kapalı */ }
  if (!METIN[dil]) dil = String(navigator.language || "tr").slice(0, 2).toLowerCase();
  if (!METIN[dil]) dil = "en";
  const m = METIN[dil];
  // Oyunun dokunuş dinleyicilerinden (ses bağlamı, menü müziği, düğme sesi) önce: hiçbir dokunuş oyuna inmez
  for (const tur of ["click", "touchstart", "pointerdown", "keydown"]) {
    document.addEventListener(tur, (e) => { if (!(e.target && e.target.closest && e.target.closest("#gl2-yok"))) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true, passive: false });
  }
  const kur = () => {
    if (document.getElementById("gl2-yok")) return;
    const d = document.createElement("div");
    d.id = "gl2-yok";
    d.setAttribute("role", "alertdialog");
    if (dil === "ar") d.dir = "rtl";
    d.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;" +
      "gap:14px;padding:24px;box-sizing:border-box;background:#0c0618;color:#fff;font:16px/1.45 system-ui,sans-serif;text-align:center";
    const simge = document.createElement("img"); simge.src = "icon-192.png"; simge.alt = ""; simge.width = 96; simge.height = 96; simge.style.borderRadius = "20px";
    const b = document.createElement("h1"); b.textContent = m[0]; b.style.cssText = "margin:0;font-size:22px";
    const p1 = document.createElement("p"); p1.textContent = m[1]; p1.style.cssText = "margin:0;max-width:420px;opacity:.9";
    const p2 = document.createElement("p"); p2.textContent = m[2]; p2.style.cssText = "margin:0;max-width:420px;opacity:.7;font-size:14px";
    d.append(simge, b, p1, p2);
    document.body.appendChild(d);
  };
  if (document.body) kur(); else document.addEventListener("DOMContentLoaded", kur);
})();
