/* Deneme sayfasına özel "tam güç" kipi (yalnız deneme; www/ ve Play paketine girmez).
   Kullanıcı (2 Aralık 2026): "yalnız denemem için, yayınlanmayacak şekilde, full güçlü bir karakter; tek seferde seriyi bitireyim".
   Açıkken: oyuncu hasar almaz (damagePlayer etkisiz), canı dolu kalır, atış hasarı 25 katı, atış aralığı yarıya iner.
   Sol üstteki 💪 rozetine dokununca açılır/kapanır (tercih bu cihazda saklanır). Takılma kaydedici "guc" alanını yazar. */
(function () {
  "use strict";
  let acik = true;
  try { acik = localStorage.getItem("deneme-guc") !== "0"; } catch (_) {}
  window.__denemeGuc = () => acik;
  const asil = window.damagePlayer;
  if (typeof asil === "function") {
    window.damagePlayer = function () {
      if (acik && typeof game !== "undefined" && game.player && !(typeof online !== "undefined" && online && online.mode)) return;
      return asil.apply(this, arguments);
    };
  }
  const uygula = () => {
    if (typeof game === "undefined" || !game.player) return;
    const p = game.player;
    if (typeof online !== "undefined" && online && online.mode) return; // çevrimiçinde hile yok
    if (acik) {
      if (p._denemeAsil == null) p._denemeAsil = { damage: p.damage, fireDelay: p.fireDelay };
      p.damage = p._denemeAsil.damage * 25;
      p.fireDelay = p._denemeAsil.fireDelay * 0.5;
      if (p.hp < p.maxHp && !p.dead) p.hp = p.maxHp;
    } else if (p._denemeAsil) {
      p.damage = p._denemeAsil.damage; p.fireDelay = p._denemeAsil.fireDelay; p._denemeAsil = null;
    }
  };
  setInterval(uygula, 250);
  // Bombardıman Balonu (yalnız deneme; kullanıcı 2 Aralık 2026: "Denemeye bombardıman balonunu direkt ekle"):
  // satın almadan sahip olunur; tam güç açıkken şarj 20 sn'ye kısalır ki sık denenebilsin.
  const balonVer = () => {
    if (typeof save !== "object" || !save) return;
    if (!save.balon) { save.balon = true; save.balonSarj = 0; try { if (typeof persistSave === "function") persistSave(); } catch (_) {} }
    if (typeof BALON === "object" && BALON) {
      if (BALON._denemeSarj == null) BALON._denemeSarj = BALON.sarj;
      BALON.sarj = acik ? 20 : BALON._denemeSarj;
      if (acik && (save.balonSarj || 0) > 20) save.balonSarj = 20;
    }
    if (typeof balonDugmeYaz === "function") { try { balonDugmeYaz(true); } catch (_) {} }
  };
  setInterval(balonVer, 1000);
  const rozet = document.createElement("button");
  rozet.type = "button";
  rozet.setAttribute("aria-label", "Deneme tam güç kipi");
  rozet.style.cssText = "position:fixed;z-index:99999;left:6px;top:calc(env(safe-area-inset-top,0px) + 116px);min-width:44px;min-height:44px;" +
    "border-radius:22px;border:1px solid rgba(255,255,255,.4);background:rgba(20,10,44,.6);color:#fff;font:600 13px system-ui,sans-serif;padding:0 10px;opacity:.75";
  const yaz = () => { rozet.textContent = acik ? "💪 Tam güç" : "💪 Kapalı"; rozet.style.opacity = acik ? ".85" : ".45"; };
  rozet.addEventListener("click", (e) => {
    e.stopPropagation(); acik = !acik;
    try { localStorage.setItem("deneme-guc", acik ? "1" : "0"); } catch (_) {}
    yaz(); uygula();
  });
  yaz();
  const ekle = () => document.body && document.body.appendChild(rozet);
  if (document.body) ekle(); else addEventListener("DOMContentLoaded", ekle);
})();
