// SRV1 deneme istemcisi: çekirdeği (tahmin + ara değerleme) kullanan en küçük tuval istemcisi.
// Adres: istemci.html?sunucu=ws://127.0.0.1:8787/oda/ABCD  (otomatik bağlanır). Klavye: WASD/oklar, boşluk = ateş (fareyle nişan).
// Sınamalar window.__istemci API'sini kullanır (betikli girdi, hile, durum okuma).
(function () {
  'use strict';
  var C = window.Cekirdek, P = C.protokol, D = C.dunya, A = C.aradeger, SA = C.sabitAdim;
  var tuval = document.getElementById('tuval'), cx = tuval.getContext('2d');
  var hataKutusu = document.getElementById('hata');
  var sabitler = D.varsayilanSabitler(), engeller = D.varsayilanEngeller();

  var K = {
    ws: null, kimlik: 0, tickHz: 30, tick: 0, istemciTick: 0, hazir: false, baglandi: false, red: 0,
    tahmin: null, tampon: null, sabit: null, sonGoruntu: null, sonSunucuKonum: null,
    durum: new Map(), gecmis: new Map(), olaylar: [], goruntuSayisi: 0, deltaSayisi: 0, anahtarSayisi: 0, toplamBayt: 0, ilkAlisMs: 0, sonAlisMs: 0,
    ping: 0, pingOrt: 0, pingSayisi: 0, enBuyukPing: 0,
    girdi: { hx: 0, hy: 0, aci: 0, dugme: 0 }, betik: null, hile: 0,
    gonderilenGirdi: 0, gonderilenBayt: 0,
    oran: { t0: 0, goruntu: 0, bayt: 0, goruntuSn: 0, baytSn: 0 },
    sonKare: 0, bitti: false
  };
  var tuslar = {}, fare = { x: 0, y: 0 }, atesTusu = false, dokunma = null;

  function simdi() { return performance.now(); }

  // ---- ağ ----
  function baglan(url) {
    return new Promise(function (coz, red) {
      var ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';
      K.ws = ws;
      ws.onopen = function () { ws.send(P.katilYaz({ sabitSurum: sabitler.surum, karakter: 0 })); };
      ws.onerror = function () { if (!K.hazir) red(new Error('bağlanamadı')); };
      ws.onclose = function () { K.baglandi = false; if (!K.hazir) red(new Error('kapandı')); };
      ws.onmessage = function (e) {
        var u = new Uint8Array(e.data), t = P.tur(u), n = simdi();
        K.toplamBayt += u.length; K.oran.bayt += u.length;
        if (t === P.TUR.HOSGELDIN) {
          var h = P.hosgeldinOku(u);
          K.kimlik = h.kimlik; K.tickHz = h.tickHz; K.tick = h.tick; K.hazir = true; K.baglandi = true; K.hos = h;
          sabitler.tickHz = h.tickHz;
          K.tahmin = new A.TahminUzlastirma({ sabitler: sabitler, engeller: engeller, adimSn: 1 / h.tickHz });
          K.tampon = new A.AraDegerTampon({ tickHz: h.tickHz });
          K.sabit = SA.olustur({ adim: 1 / h.tickHz, enFazlaAdim: 5 });
          K.sonKare = n; K.oran.t0 = n;
          coz(h);
        } else if (t === P.TUR.GORUNTU) goruntuAl(P.goruntuOku(u), n);
        else if (t === P.TUR.PONG) {
          var p = P.pongOku(u), rtt = (n >>> 0) - p.ms;
          if (rtt >= 0 && rtt < 5000) { K.ping = rtt; K.pingSayisi++; K.pingOrt += (rtt - K.pingOrt) / Math.min(K.pingSayisi, 20); if (rtt > K.enBuyukPing) K.enBuyukPing = rtt; }
        } else if (t === P.TUR.OLAY) { var o = P.olayOku(u); o.alisMs = n; K.olaylar.push(o); if (K.olaylar.length > 200) K.olaylar.shift(); }
        else if (t === P.TUR.RED) { K.red = u[1]; }
      };
    });
  }

  function goruntuAl(g, n) {
    if (!g || !K.hazir) return;
    if (!K.ilkAlisMs) K.ilkAlisMs = n;
    K.sonAlisMs = n; K.sonGoruntu = g; K.tick = g.tick; K.goruntuSayisi++; K.oran.goruntu++;
    if (g.delta) K.deltaSayisi++; else K.anahtarSayisi++;
    K.tampon.ekle(g, n);
    // sunucu durumunu yeniden kur (anahtar kare: tam liste; delta: yalnız değişenler + silinenler). Sınama bunu tick'e göre karşılaştırır.
    if (g.anahtar) K.durum.clear();
    var j;
    for (j = 0; j < g.varliklar.length; j++) K.durum.set(g.varliklar[j].kimlik, g.varliklar[j]);
    for (j = 0; j < g.silinen.length; j++) K.durum.delete(g.silinen[j]);
    var kayit = [];
    K.durum.forEach(function (v) { kayit.push([v.kimlik, v.tur, v.x, v.y, v.can, v.bayrak]); });
    kayit.sort(function (a, b) { return a[0] - b[0]; });
    K.gecmis.set(g.tick, kayit);
    if (K.gecmis.size > 240) K.gecmis.delete(K.gecmis.keys().next().value);
    // kendi oyuncum: sunucunun onayladığı girdiden sonrakileri yeniden oynat
    var ben = null, i;
    for (i = 0; i < g.varliklar.length; i++) if (g.varliklar[i].kimlik === K.kimlik) { ben = g.varliklar[i]; break; }
    if (ben) K.sonSunucuKonum = { x: ben.x, y: ben.y, can: ben.can, bayrak: ben.bayrak };
    var ack = null;
    for (i = 0; i < g.ack.length; i++) if (g.ack[i].kimlik === K.kimlik) { ack = g.ack[i].sira; break; }
    if (K.sonSunucuKonum && ack !== null) K.tahmin.uzlastir(K.sonSunucuKonum.x, K.sonSunucuKonum.y, ack);
  }

  // ---- girdi ----
  function girdiOku() {
    if (K.betik) return K.betik;
    var hx = 0, hy = 0;
    if (tuslar.a || tuslar.ArrowLeft) hx -= 127; if (tuslar.d || tuslar.ArrowRight) hx += 127;
    if (tuslar.w || tuslar.ArrowUp) hy -= 127; if (tuslar.s || tuslar.ArrowDown) hy += 127;
    var g = K.tahmin.gorunen(), ax = fare.x - g.x, ay = fare.y - g.y;
    if (dokunma) { // telefon: parmağın olduğu yere doğru yürü (8 Ara, Cloudflare denemesi)
      var dx = dokunma.x - g.x, dy = dokunma.y - g.y, d = Math.hypot(dx, dy);
      if (d > sabitler.oyuncuYaricap) { hx = Math.round(dx / d * 127); hy = Math.round(dy / d * 127); }
      ax = dx; ay = dy;
    }
    return { hx: hx, hy: hy, aci: P.aciKodla(Math.atan2(ay, ax)), dugme: atesTusu ? P.DUGME.ATES : 0 };
  }
  var yollanacak = [];
  function adimAt() {
    var g = girdiOku(), tekrar = K.hile > 0 ? K.hile : 1, j, gi;
    K.istemciTick++;
    for (j = 0; j < tekrar; j++) {
      gi = K.tahmin.girdi(g, K.istemciTick);
      yollanacak.push(gi);
    }
    if (yollanacak.length > 8) yollanacak.splice(0, yollanacak.length - 8);
    // son 3 girdi her iletide (kayba karşı yineleme); hile kipinde hepsi
    var liste = K.hile > 0 ? yollanacak.slice(-8) : yollanacak.slice(-3);
    var u = P.girdiYaz(liste);
    if (K.ws && K.ws.readyState === 1) { K.ws.send(u); K.gonderilenGirdi++; K.gonderilenBayt += u.length; }
  }

  // ---- döngü ----
  var sonPing = 0;
  function dongu() {
    if (K.bitti) return;
    var n = simdi();
    if (K.hazir && K.sabit) {
      var adimlar = K.sabit.ilerle((n - K.sonKare) / 1000);
      K.sonKare = n;
      if (K.sonSunucuKonum) for (var i = 0; i < adimlar; i++) adimAt(); // ilk anlık görüntüden önce girdi yok (konum bilinmiyor)
      if (n - sonPing > 500 && K.ws && K.ws.readyState === 1) { sonPing = n; K.ws.send(P.pingYaz(n)); }
      if (n - K.oran.t0 >= 1000) { var s = (n - K.oran.t0) / 1000; K.oran.goruntuSn = K.oran.goruntu / s; K.oran.baytSn = K.oran.bayt / s; K.oran.t0 = n; K.oran.goruntu = 0; K.oran.bayt = 0; }
    }
    cizim(n);
  }
  var sonCizim = 0;
  function cizim(n) {
    var dt = sonCizim ? n - sonCizim : 16; sonCizim = n;
    if (!K.hazir) return;
    K.tahmin.yumusat(dt);
    var ol = K.tampon.degerle(n), olcek = tuval.width / sabitler.dunyaW;
    cx.clearRect(0, 0, tuval.width, tuval.height);
    cx.fillStyle = '#374151';
    engeller.forEach(function (e) { cx.fillRect(e.x * olcek, e.y * olcek, e.w * olcek, e.h * olcek); });
    ol.forEach(function (v, id) {
      if (id === K.kimlik) return;
      cx.beginPath();
      cx.fillStyle = v.tur === 1 ? '#60a5fa' : v.tur === 2 ? '#e5e7eb' : '#fbbf24';
      cx.arc(v.x * olcek, v.y * olcek, (v.tur === 3 ? 3 : 22) * olcek, 0, Math.PI * 2);
      cx.fill();
    });
    var g = K.tahmin.gorunen();
    cx.beginPath(); cx.fillStyle = '#34d399'; cx.arc(g.x * olcek, g.y * olcek, sabitler.oyuncuYaricap * olcek, 0, Math.PI * 2); cx.fill();
    if (K.sonSunucuKonum) { // sunucunun gördüğü yer (hata ayıklama: soluk halka)
      cx.beginPath(); cx.strokeStyle = '#f87171'; cx.arc(K.sonSunucuKonum.x * olcek, K.sonSunucuKonum.y * olcek, sabitler.oyuncuYaricap * olcek, 0, Math.PI * 2); cx.stroke();
    }
    cx.fillStyle = '#e5e7eb';
    var st = istatistik();
    cx.fillText('ping ' + st.ping.toFixed(0) + ' ms (ort ' + st.pingOrt.toFixed(0) + ')  sapma ' + st.sapma.toFixed(1) + ' px (en çok ' + st.enBuyukSapma.toFixed(1) + ')  gecikme ' + st.gecikme.toFixed(0) + ' ms', 8, 14);
    cx.fillText('görüntü ' + st.goruntuSn.toFixed(1) + '/sn  ' + (st.baytSn / 1024).toFixed(2) + ' KB/sn  tick ' + st.tick + '  oyuncu/hayalet/mermi ' + st.sayim, 8, 28);
  }

  function istatistik() {
    var say = { 1: 0, 2: 0, 3: 0 };
    K.durum.forEach(function (v) { say[v.tur]++; });
    return {
      ping: K.ping, pingOrt: K.pingOrt, enBuyukPing: K.enBuyukPing, sapma: K.tahmin ? K.tahmin.sonSapma : 0, enBuyukSapma: K.tahmin ? K.tahmin.enBuyukSapma : 0,
      oturtma: K.tahmin ? K.tahmin.oturtma : 0, gecikme: K.tampon ? K.tampon.gecikme : 0, goruntuSn: K.oran.goruntuSn, baytSn: K.oran.baytSn,
      tick: K.tick, sayim: say[1] + '/' + say[2] + '/' + say[3], toplamBayt: K.toplamBayt, goruntuSayisi: K.goruntuSayisi, deltaSayisi: K.deltaSayisi,
      anahtarSayisi: K.anahtarSayisi, ilkAlisMs: K.ilkAlisMs, sonAlisMs: K.sonAlisMs, gonderilenBayt: K.gonderilenBayt, gonderilenGirdi: K.gonderilenGirdi
    };
  }

  window.addEventListener('keydown', function (e) { tuslar[e.key] = true; if (e.key === ' ') atesTusu = true; });
  window.addEventListener('keyup', function (e) { tuslar[e.key] = false; if (e.key === ' ') atesTusu = false; });
  tuval.addEventListener('mousemove', function (e) { var r = tuval.getBoundingClientRect(); fare.x = (e.clientX - r.left) / r.width * sabitler.dunyaW; fare.y = (e.clientY - r.top) / r.height * sabitler.dunyaH; });
  tuval.addEventListener('mousedown', function () { atesTusu = true; });
  window.addEventListener('mouseup', function () { atesTusu = false; });
  function dokunmaKonum(e) { var r = tuval.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * sabitler.dunyaW, y: (e.clientY - r.top) / r.height * sabitler.dunyaH }; }
  tuval.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; dokunma = dokunmaKonum(e); e.preventDefault(); });
  tuval.addEventListener('pointermove', function (e) { if (dokunma && e.pointerType !== 'mouse') dokunma = dokunmaKonum(e); });
  window.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') dokunma = null; });
  window.addEventListener('pointercancel', function () { dokunma = null; });

  var zamanlayici = setInterval(dongu, 1000 / 60);

  // Sınama arayüzü
  window.__istemci = {
    baglan: baglan,
    ayril: function () { K.bitti = true; clearInterval(zamanlayici); if (K.ws) { try { K.ws.send(P.ayrilYaz()); } catch (e) { /* kapalı */ } K.ws.close(); } },
    kopar: function () { K.bitti = true; clearInterval(zamanlayici); if (K.ws) K.ws.close(); }, // AYRIL göndermeden bağlantıyı kes
    girdiAyarla: function (g) { K.betik = g ? { hx: g.hx | 0, hy: g.hy | 0, aci: g.aci | 0, dugme: g.dugme | 0 } : null; },
    hile: function (n) { K.hile = n | 0; },
    kimlik: function () { return K.kimlik; },
    istatistik: istatistik,
    goruntu: function () { return K.sonGoruntu; },
    durumSayim: function () { var r = { 1: 0, 2: 0, 3: 0 }; K.durum.forEach(function (v) { r[v.tur]++; }); return r; },
    gecmis: function (tick) { return K.gecmis.get(tick) || null; },
    gecmisTickler: function () { return Array.from(K.gecmis.keys()); },
    sunucuKonum: function () { return K.sonSunucuKonum; },
    ben: function () { return K.tahmin ? K.tahmin.gorunen() : null; },
    tahminKonum: function () { return K.tahmin ? { x: K.tahmin.o.x, y: K.tahmin.o.y } : null; },
    uzaklar: function () { var o = []; K.tampon.degerle(simdi()).forEach(function (v, id) { if (id !== K.kimlik) o.push({ id: id, tur: v.tur, bayrak: v.bayrak, can: v.can, x: v.x, y: v.y }); }); return o; },
    olaylar: function () { return K.olaylar.slice(); },
    red: function () { return K.red; },
    simdi: simdi,
    sifirlaSapma: function () { if (K.tahmin) { K.tahmin.enBuyukSapma = 0; K.tahmin.sonSapma = 0; } K.enBuyukPing = 0; }
  };

  // ?sunucu=ws://... verilmişse otomatik bağlan
  var q = new URLSearchParams(location.search).get('sunucu');
  // Worker'ın kendi adresinden açıldıysa (genel-hazirla.mjs işaret koyar): aynı adresteki odaya bağlan (?oda=AD, varsayılan DENEME)
  if (!q && window.SUNUCU_AYNI_KOKEN) q = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/oda/' + encodeURIComponent(new URLSearchParams(location.search).get('oda') || 'DENEME');
  if (q &&!new URLSearchParams(location.search).get('elle')) baglan(q).catch(function (e) { hataKutusu.textContent = String(e.message || e); });
})();
