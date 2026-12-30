// SRV6: istemci ağ katmanı (sunucu otoriter oyuncu hareketi). `?sunucu=cf|tr|ev|yerel|oto|wss://adres` ile seçilir; BAY1'den beri varsayılan oto
// (index.html yükleyicisi; ?sunucu=0 ya da localStorage "0" iken bu dosya ve cekirdek/{rng,sabit-adim,protokol,dunya,aradeger}.js İNDİRİLMEZ).
// Lobi/eşleşme Firebase'de kalır; oda adı = Firebase oda kodu. Bu turda sunucudan gelen: oyuncu hareketi (yerel oyuncu tahmin +
// uzlaştırma, öteki oyuncular ara değerleme). Hayalet, mermi, hasar bugünkü yolda (Firebase / kurucu). Sunucuya ulaşılamazsa oyun
// kendi yürüme koduna ve Firebase konumlarına döner (AgSunucu.yuru → -1, uzakKonum → false).
// Üç bölüm (her biri kendi IIFE'si; ortak durum AgSunucu._k): A bağlantı (sunucu listesi, ping ile seçim, yeniden bağlanma, sürüm),
// C hareket (tahmin/uzlaştırma, dış yer değiştirme → ISINLA, uzak oyuncular), B harita (oyunun gerçek çarpışmasından hücre ızgarası).
// SRV8: dördüncü bölüm D (dosyanın sonunda): klasik haritalı odada temel hayalet, düz oyuncu mermisi ve temas hasarı kararı da sunucudan
// (cekirdek/hayalet.js de bu bayrakla yüklenir). Elit, boss, ateş eden hayalet, toplanabilir bugünkü yolda kalır.

// ---------------------------------------------------------------- A: bağlantı ----------------------------------------------------------------
(function () {
  'use strict';
  var AG = window.AgSunucu = window.AgSunucu || {};
  if (!window.Cekirdek || !Cekirdek.protokol) return;
  var P = Cekirdek.protokol, D = Cekirdek.dunya;
  AG._k = {
    ws: null, calisiyor: false, oda: '', uid: '',
    adaylar: [], adayIndeks: 0, deneme: 0,
    yenidenZamanlayici: null, pingZamanlayici: null
  };
  AG._simdi = function () {
    return (typeof agSaati === 'function') ? agSaati() : performance.now();
  };
  AG.secim = String(window.__agSunucuSecim || '');
  AG.SUNUCULAR = {
    cf: 'wss://hayalet-avcilari-oda.mahmuttari.workers.dev',
    tr: 'wss://oda-tr.oyundar.net', // 8 Ara: İstanbul VPS (Infrawire, Equinix IL4), doğrudan bağlantı — Türkiye'den ~6-20 ms
    ev: 'wss://oda-ev.oyundar.net', // 8 Ara: evdeki MT bilgisayarı (Node, kalıcı Cloudflare Tunnel)
    yerel: 'ws://127.0.0.1:8787'
  };
  AG.durum = 'kapali';
  AG.kimlik = 0;
  AG.hos = null;
  AG.taban = '';
  AG.ping = 0;
  AG.pingOrt = 0;
  AG.istatistik = {
    baglanma: 0, kopma: 0, red: 0,
    alinanBayt: 0, gonderilenBayt: 0, goruntu: 0,
    sonHata: ''
  };
  function hataYaz(m) { AG.istatistik.sonHata = m; }
  function adaylariKur() {
    var sec = AG.secim, list = [], k, v;
    if (sec === 'cf' || sec === 'tr' || sec === 'ev' || sec === 'yerel') {
      v = AG.SUNUCULAR[sec];
      if (!v && sec === 'cf') v = AG.SUNUCULAR.cf;
      if (v) list.push({ ad: sec, adres: v, ping: Infinity });
    } else if (/^wss?:\/\//.test(sec)) {
      var addr = sec.replace(/\/$/, '');
      var ok = /^wss:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(addr) ||
               /^ws:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(addr);
      if (ok) list.push({ ad: 'ozel', adres: addr, ping: Infinity });
      else list.push({ ad: 'cf', adres: AG.SUNUCULAR.cf, ping: Infinity });
    } else {
      for (k in AG.SUNUCULAR) {
        v = AG.SUNUCULAR[k];
        if (v && k !== 'yerel') list.push({ ad: k, adres: v, ping: Infinity }); // 'yerel' yalnız açıkça seçilince (oto, halka açık siteden yerel ağa istek atmasın)
      }
    }
    AG._k.adaylar = list;
    AG._k.adayIndeks = 0;
    return list;
  }
  var OTO_ONCELIK = { tr: 0, cf: 1, ev: 2 }; // BAY1
  function otoOncelik(ad) { return Object.prototype.hasOwnProperty.call(OTO_ONCELIK, ad) ? OTO_ONCELIK[ad] : 9; }
  AG._otoOncelik = otoOncelik; // BAY1: sınama için
  function pingOlc(adres, bitti) {
    var httpAdres = adres.replace(/^ws/, 'http') + '/saglik';
    var enKucuk = Infinity, sayac = 0;
    var bittiMi = false;
    if (typeof fetch !== 'function') { bitti(Infinity); return; }
    function dene() {
      if (bittiMi) return;
      if (sayac >= 2) { bittiMi = true; bitti(enKucuk); return; }
      sayac++;
      var basla = performance.now();
      var timeout = setTimeout(function () {
        if (bittiMi) return;
        dene();
      }, 1500);
      fetch(httpAdres, { mode: 'no-cors', cache: 'no-store' }).then(function () {
        clearTimeout(timeout);
        if (bittiMi) return;
        var gecen = performance.now() - basla;
        if (gecen < enKucuk) enKucuk = gecen;
        dene();
      })['catch'](function () {
        clearTimeout(timeout);
        if (bittiMi) return;
        dene();
      });
    }
    dene();
  }
  function bekleVeBaglan() {
    AG._k.deneme++;
    var bekleme = [1000, 2000, 4000, 8000, 15000][Math.min(AG._k.deneme - 1, 4)];
    AG.durum = 'bekliyor';
    AG._k.yenidenZamanlayici = setTimeout(baglan, bekleme);
  }
  function baglan() {
    AG._k.yenidenZamanlayici = null;
    if (!AG._k.calisiyor) return;
    var aday = AG._k.adaylar[AG._k.adayIndeks];
    if (!aday) { sonraki(); return; }
    AG.durum = 'baglaniyor';
    var url = aday.adres + '/oda/' + encodeURIComponent(AG._k.oda);
    var ws;
    try { ws = new WebSocket(url); } catch (e) { hataYaz('ws olusturma'); sonraki(); return; }
    AG._k.ws = ws;
    ws.binaryType = 'arraybuffer';
    var hosgeldinZamanlayici = setTimeout(function () {
      if (ws.readyState <= 1) ws.close();
    }, 8000);
    ws.onopen = function () {
      if (AG._k.ws !== ws) { try { ws.close(); } catch (e) {} return; }
      try {
        ws.send(P.katilYaz({
          sabitSurum: D.SABITLER_SURUMU,
          karakter: 0,
          kip: P.KIP.OYUN, // SRV8: hareket + (kurucu BOLUM iletisiyle açarsa) temel hayalet, mermi, temas kararı sunucuda
          etiket: P.etiketUret(AG._k.uid)
        }));
      } catch (e) { hataYaz('katil yaz'); ws.close(); }
    };
    ws.onmessage = function (e) {
      if (AG._k.ws !== ws) { try { ws.close(); } catch (e) {} return; }
      if (!(e.data instanceof ArrayBuffer)) return;
      var u = new Uint8Array(e.data);
      AG.istatistik.alinanBayt += u.length;
      var t = P.tur(u);
      if (t === P.TUR.HOSGELDIN) {
        clearTimeout(hosgeldinZamanlayici);
        var h = P.hosgeldinOku(u);
        if (!h) return;
        AG.hos = h;
        AG.kimlik = h.kimlik;
        AG.taban = aday.adres;
        aday.hata = 0; aday.girdi = true; // DNT-B-2: bağlanınca deneme sayacı sıfırlanır; GZD2: bu odada bu sunucuya bir kez girildi (oda orada)
        AG.durum = 'bagli';
        AG._k.deneme = 0;
        AG.istatistik.baglanma++;
        if (AG._k.pingZamanlayici) clearInterval(AG._k.pingZamanlayici);
        AG._k.pingZamanlayici = setInterval(function () {
          if (AG._k.ws && AG._k.ws.readyState === 1) {
            AG.gonder(P.pingYaz(performance.now() >>> 0));
          }
        }, 1000);
        if (typeof AG._hosgeldin === 'function') {
          try { AG._hosgeldin(h); } catch (err) { hataYaz('_hosgeldin hata'); }
        }
        if (typeof showToast === 'function') {
          var msg = '🛰 Sunucu: ' + aday.ad;
          if (isFinite(aday.ping)) msg += ' (' + Math.round(aday.ping) + ' ms)';
          showToast(msg);
        }
      } else if (t === P.TUR.GORUNTU) {
        var g = P.goruntuOku(u);
        if (g) {
          AG.istatistik.goruntu++;
          if (typeof AG._goruntu === 'function') {
            try { AG._goruntu(g, AG._simdi()); } catch (err) { hataYaz('_goruntu hata'); }
          }
        }
      } else if (t === P.TUR.PONG) {
        var p = P.pongOku(u);
        if (p) {
          var rtt = (performance.now() >>> 0) - p.ms;
          if (rtt >= 0 && rtt < 5000) {
            AG.ping = rtt;
            AG.pingOrt = AG.pingOrt ? AG.pingOrt + (rtt - AG.pingOrt) / 10 : rtt;
          }
        }
      } else if (t === P.TUR.LISTE) {
        var d = P.listeOku(u);
        if (d && typeof AG._liste === 'function') {
          try { AG._liste(d); } catch (err) { hataYaz('_liste hata'); }
        }
      } else if (t === P.TUR.HARITA_DURUM) {
        var k = P.haritaDurumOku(u);
        if (k !== null && typeof AG._haritaDurum === 'function') {
          try { AG._haritaDurum(k); } catch (err) { hataYaz('_haritaDurum hata'); }
        }
      } else if (t === P.TUR.OLAY) { // SRV8 (try/catch yok: oyun işlevindeki hata gizlenmesin)
        var ol = P.olayOku(u);
        if (ol && typeof AG._olay === 'function') AG._olay(ol);
      } else if (t === P.TUR.DMERMI) { // SRV10
        var dm = P.dmermiOku(u); // SRV10
        if (dm && typeof AG._dmermi === 'function') AG._dmermi(dm); // SRV10
      } else if (t === P.TUR.OYUN_DURUM) { // SRV13
        var od = P.oyunDurumOku(u); // SRV13
        if (od && typeof AG._oyunDurum === 'function') AG._oyunDurum(od); // SRV13
      } else if (t === P.TUR.YOL_SAYAC) { // SRV13
        var ys = P.yolSayacOku(u); // SRV13
        if (ys && typeof AG._yolSayac === 'function') AG._yolSayac(ys); // SRV13
      } else if (t === P.TUR.BOSS_DURUM) { // SRV15
        var bd = P.bossDurumOku(u); // SRV15
        if (bd && typeof AG._bossDurum === 'function') AG._bossDurum(bd); // SRV15
      } else if (t === P.TUR.BSALDIRI) { // SRV15
        var ba = P.bsaldiriOku(u); // SRV15
        if (ba && typeof AG._bsaldiri === 'function') AG._bsaldiri(ba); // SRV15
      } else if (t === P.TUR.RED) {
        AG.istatistik.red++;
        var kod = u[1];
        if (kod === P.RED.SURUM) aday.uyumsuz = true;
        hataYaz('red ' + kod);
      }
    };
    ws.onclose = function () {
      if (AG._k.ws !== ws) return;
      clearTimeout(hosgeldinZamanlayici);
      if (AG._k.pingZamanlayici) { clearInterval(AG._k.pingZamanlayici); AG._k.pingZamanlayici = null; }
      var bagliydi = AG.hos !== null;
      AG.hos = null;
      AG.kimlik = 0;
      if (bagliydi) {
        AG.istatistik.kopma++;
        if (typeof AG._koptu === 'function') {
          try { AG._koptu(); } catch (err) { hataYaz('_koptu hata'); }
        }
      }
      if (AG._k.calisiyor) {
        AG.durum = 'baglaniyor';
        if (bagliydi) {
          bekleVeBaglan();
        } else {
          sonraki();
        }
      }
    };
    ws.onerror = function () {
      hataYaz('ws hata');
    };
  }
  function sonraki() {
    if (!AG._k.calisiyor || AG.bagliMi()) return;
    var simdiki = AG._k.adaylar[AG._k.adayIndeks]; // DNT-B-2: ping'e yanıt veren (oto sırasındaki) sunucu anlık hatada hemen bırakılmaz
    if (simdiki && !simdiki.uyumsuz && isFinite(simdiki.ping) && (simdiki.hata || 0) < (simdiki.girdi ? 12 : 3)) { // GZD2: oda bu sunucudaysa (girdi) kendi ağımız kopunca ~2 dk aynı sunucu denenir; 7 sn'de başka sunucuya geçmek odayı bölüyordu
      // DNT-B-2: en çok 3 kez geri çekilerek aynı sunucuyu dene (oda iki sunucuya bölünmesin)
      if (!(simdiki.girdi && typeof navigator !== 'undefined' && navigator.onLine === false)) simdiki.hata = (simdiki.hata || 0) + 1; // DNT-B-2; GZD2: cihaz çevrimdışıyken deneme hakkı harcanmaz
      bekleVeBaglan(); // DNT-B-2
      return; // DNT-B-2
    } // DNT-B-2
    AG._k.adayIndeks++;
    while (AG._k.adayIndeks < AG._k.adaylar.length && AG._k.adaylar[AG._k.adayIndeks].uyumsuz) {
      AG._k.adayIndeks++;
    }
    if (AG._k.adayIndeks >= AG._k.adaylar.length) {
      var tumUyumsuz = true;
      for (var i = 0; i < AG._k.adaylar.length; i++) {
        if (!AG._k.adaylar[i].uyumsuz) { tumUyumsuz = false; break; }
      }
      if (tumUyumsuz) {
        AG.durum = 'uyumsuz';
        return;
      }
      for (var hi = 0; hi < AG._k.adaylar.length; hi++) AG._k.adaylar[hi].hata = 0; // DNT-B-2: liste başa dönünce yeniden deneme hakkı tazelenir
      AG._k.adayIndeks = 0;
      while (AG._k.adayIndeks < AG._k.adaylar.length && AG._k.adaylar[AG._k.adayIndeks].uyumsuz) {
        AG._k.adayIndeks++;
      }
      bekleVeBaglan();
    } else {
      baglan();
    }
  }
  AG.basla = function (oda, uid) {
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(oda)) { hataYaz('oda adi'); return; }
    if (AG._k.calisiyor) AG.dur();
    AG._k.calisiyor = true;
    AG._k.deneme = 0;
    AG._k.oda = oda;
    AG._k.uid = uid;
    var adaylar = adaylariKur();
    var pingGerekli = (AG.secim !== 'cf' && AG.secim !== 'ev' && AG.secim !== 'yerel' && !/^wss?:\/\//.test(AG.secim));
    if (pingGerekli) {
      AG.durum = 'seciliyor';
      var bekleyen = adaylar.length;
      if (bekleyen === 0) { baglan(); return; }
      for (var i = 0; i < adaylar.length; i++) {
        (function (ad) {
          pingOlc(ad.adres, function (p) {
            ad.ping = p;
            bekleyen--;
            if (bekleyen === 0) {
              // BAY1: aynı odadaki herkes AYNI sunucuya gitsin diye en düşük ping değil sabit öncelik (tr > cf > ev); ulaşılamayan sona.
              // Ping sırası iki oyuncuyu farklı sunuculara bölebilirdi (kurucusuz sunucu odasında hayalet doğmaz).
              adaylar.sort(function (a, b) {
                var ua = a.ping === Infinity ? 1 : 0, ub = b.ping === Infinity ? 1 : 0;
                if (ua !== ub) return ua - ub;
                return otoOncelik(a.ad) - otoOncelik(b.ad);
              });
              AG._k.adaylar = adaylar;
              AG._k.adayIndeks = 0;
              baglan();
            }
          });
        })(adaylar[i]);
      }
    } else {
      baglan();
    }
  };
  AG.dur = function () {
    AG._k.calisiyor = false;
    if (AG._k.yenidenZamanlayici) { clearTimeout(AG._k.yenidenZamanlayici); AG._k.yenidenZamanlayici = null; }
    if (AG._k.pingZamanlayici) { clearInterval(AG._k.pingZamanlayici); AG._k.pingZamanlayici = null; }
    var ws = AG._k.ws;
    if (ws && ws.readyState <= 1) {
      if (ws.readyState === 1) {
        try { ws.send(P.ayrilYaz()); } catch (e) {}
      }
      try { ws.close(); } catch (e) {}
    }
    AG._k.ws = null;
    var bagliydi = AG.hos !== null;
    AG.hos = null;
    AG.kimlik = 0;
    AG.durum = 'kapali';
    if (bagliydi && typeof AG._koptu === 'function') {
      AG._k.isteyerekKopma = true; // DNT-B-7: isteyerek kapatma (tur sonu, odadan çıkış): H bölümü yerel boss kurmasın
      try { AG._koptu(); } catch (err) { hataYaz('_koptu hata'); }
      AG._k.isteyerekKopma = false; // DNT-B-7
    }
  };
  AG.gonder = function (u8) {
    var ws = AG._k.ws;
    if (ws && ws.readyState === 1) {
      try {
        ws.send(u8);
        AG.istatistik.gonderilenBayt += u8.length;
        return true;
      } catch (e) { return false; }
    }
    return false;
  };
  AG.bagliMi = function () {
    return AG.durum === 'bagli' && AG.hos !== null;
  };
})();

// ---------------------------------------------------------------- C: hareket ----------------------------------------------------------------
(function () {
  'use strict';
  var AG = window.AgSunucu;
  if (!AG || !AG._k) return;
  var K = AG._k, C = window.Cekirdek, P = C.protokol, D = C.dunya, A = C.aradeger, SA = C.sabitAdim;

  K.tahmin = null; K.tampon = null; K.sabit = null; K.sonKare = 0; K.sonX = 0; K.sonY = 0; K.ilkKonum = true; K.onX = 0; K.onY = 0; K.sonAyarHiz = -1; K.sonAyarBayrak = -1;
  K.isinlaSira = 0; K.isinlaBekliyor = false; K.yollanacak = []; K.istemciTick = 0; K.etiketKimlik = new Map(); K.degerZaman = -1; K.deger = null; K.isinlaSayisi = 0;
  if (K.izgara === undefined) K.izgara = null; if (K.haritaKimlik === undefined) K.haritaKimlik = 0;
  if (K.sunucuHaritaKimlik === undefined) K.sunucuHaritaKimlik = 0; if (K.haritaGonderimSayisi === undefined) K.haritaGonderimSayisi = 0; if (K.haritaMs === undefined) K.haritaMs = 0;
  if (K.haritaRle === undefined) K.haritaRle = null;

  AG._hosgeldin = function (h) {
    var s = D.varsayilanSabitler();
    s.tickHz = h.tickHz;
    try {
      if (typeof game !== 'undefined' && game) {
        if (typeof game.worldW === 'number') s.dunyaW = game.worldW;
        if (typeof game.worldH === 'number') s.dunyaH = game.worldH;
      }
    } catch (e) {}
    K.tahmin = new A.TahminUzlastirma({ sabitler: s, engeller: K.izgara || [], adimSn: 1 / h.tickHz });
    K.tampon = new A.AraDegerTampon({ tickHz: h.tickHz });
    K.sabit = SA.olustur({ adim: 1 / h.tickHz, enFazlaAdim: 5 });
    K.sonKare = 0;
    K.ilkKonum = true;
    K.sonAyarHiz = -1;
    K.sonAyarBayrak = -1;
    K.isinlaBekliyor = false;
    K.yollanacak = [];
    K.etiketKimlik = new Map();
    K.deger = null;
    K.degerZaman = -1;
    K.sunucuHaritaKimlik = 0;
    K.haritaGonderimMs = -1e9;
  };

  AG._koptu = function () {
    K.tahmin = null;
    K.tampon = null;
    K.sabit = null;
    K.etiketKimlik = new Map();
    K.deger = null;
  };

  AG._liste = function (dizi) {
    var m = new Map();
    if (dizi) {
      for (var i = 0; i < dizi.length; i++) {
        var o = dizi[i];
        if (!o) continue;
        if (o.kimlik === AG.kimlik) continue;
        if (o.etiket === 0) continue;
        m.set(o.etiket, o.kimlik);
      }
    }
    K.etiketKimlik = m;
  };

  AG._goruntu = function (g, alisMs) {
    if (!K.tampon) return;
    K.tampon.ekle(g, alisMs);
    if (!K.tahmin) return;
    var ben = null, ack = null, i;
    if (g.varliklar) {
      for (i = 0; i < g.varliklar.length; i++) {
        if (g.varliklar[i].kimlik === AG.kimlik) { ben = g.varliklar[i]; break; }
      }
    }
    if (g.ack) {
      for (i = 0; i < g.ack.length; i++) {
        if (g.ack[i].kimlik === AG.kimlik) { ack = g.ack[i]; break; }
      }
    }
    if (!ack) return;
    if (!ben) {
      if (K.isinlaBekliyor) {
        if (P.siraFark(ack.sira, K.isinlaSira) < 0) return;
        K.isinlaBekliyor = false;
      }
      var b = K.tahmin.bekleyen;
      while (b.length && P.siraFark(b[0].sira, ack.sira) <= 0) b.shift();
      return;
    }
    if (K.isinlaBekliyor) {
      if (P.siraFark(ack.sira, K.isinlaSira) < 0) return;
      K.isinlaBekliyor = false;
    }
    K.tahmin.uzlastir(ben.x, ben.y, ack.sira);
  };

  function isinla(x, y) {
    var t = K.tahmin;
    if (!t) return;
    var fx = Math.fround(x), fy = Math.fround(y);
    t.o.x = fx;
    t.o.y = fy;
    K.onX = fx;
    K.onY = fy;
    t.bekleyen.length = 0;
    t.sapX = 0;
    t.sapY = 0;
    t.sira = (t.sira + 1) & 0xffff;
    K.isinlaSira = t.sira;
    K.isinlaBekliyor = true;
    K.yollanacak.length = 0;
    K.isinlaSayisi++;
    AG.gonder(P.isinlaYaz({ sira: t.sira, x: fx, y: fy }));
  }

  // KPF1 (Mahmut, 28 Aralık: "Şuan boss bölümündeyim?"): eldeki ızgara şimdiki haritanın mı? Yeni bölüm başlarken eski ülkenin ızgarası süren
  // kurulum bitene dek yürürlükte kalıyor, oyuncu eski dünyanın sınırına kırpılıp kilitli kapıların ötesine yürüyebiliyordu.
  K.haritaUygun = function () {
    if (typeof magaraBireyselIc === 'function' && magaraBireyselIc()) return true; // MGR8: ağızda bekleyen bedenin haritası sunucuda değişmedi, görünmez + hasarsız bayrağı gitmeyi sürdürmeli
    if (!K.haritaW || typeof game === 'undefined' || !game || typeof game.worldW !== 'number') return true;
    return K.haritaW === game.worldW && K.haritaH === game.worldH && K.haritaSeviye === (game.level || 0);
  };
  AG.hareketEtkin = function () {
    return !!(AG.bagliMi() && K.tahmin && K.izgara && K.haritaUygun());
  };

  AG.yuru = function (p, mx, my, hiz, bayrak, simdiMs) {
    if (typeof AG.haritaDenetle === 'function') { try { AG.haritaDenetle(simdiMs); } catch (e) { AG.istatistik.sonHata = 'harita hata'; } } // oyun döngüsünü düşürmesin
    if (!AG.hareketEtkin()) { K.ilkKonum = true; return -1; }
    var t = K.tahmin;
    if (t.engeller !== K.izgara) t.engeller = K.izgara;

    if (K.ilkKonum || Math.abs(p.x - K.sonX) > 0.01 || Math.abs(p.y - K.sonY) > 0.01) {
      isinla(p.x, p.y);
      K.ilkKonum = false;
      K.sonKare = simdiMs;
      K.sabit.sifirla();
    }

    // SRV8: duran oyuncuda da (hiz < 0) bayraklar güncel kalsın: ölü → seyirci, görünmez / hasarsız ek bitleri
    if (hiz < 0 && K.sonAyarHiz >= 0) { hiz = K.sonAyarHiz / 16; bayrak = (K.sonAyarBayrak & 2) | ((p && p.dead) ? 1 : 0); }
    else if (hiz < 0 && p) { hiz = (typeof p.speed === 'number' && isFinite(p.speed) && p.speed > 0) ? p.speed : 0; bayrak = (p.waterImmune ? 2 : 0) | (p.dead ? 1 : 0); } // DNT-B-16: hiç yürümeyen oyuncu da bir kez AYAR yollasın (görünmezlik, çalı, dokunulmazlık bayrakları sunucuya ulaşsın)
    if (AG.ekBayrak) bayrak |= AG.ekBayrak();
    var h16 = Math.round(hiz * 16);
    if (hiz >= 0 && (h16 !== K.sonAyarHiz || bayrak !== K.sonAyarBayrak)) {
      AG.gonder(P.ayarYaz({ hiz: h16 / 16, bayrak: bayrak }));
      K.sonAyarHiz = h16;
      K.sonAyarBayrak = bayrak;
      t.o.hiz = h16 / 16;
      t.o.seyirci = !!(bayrak & P.AYAR_BAYRAK.SEYIRCI);
      t.o.suBagisik = !!(bayrak & P.AYAR_BAYRAK.SU_BAGISIK);
    }

    var dt = K.sonKare ? (simdiMs - K.sonKare) : 0;
    K.sonKare = simdiMs;
    var n = K.sabit.ilerle(dt / 1000);
    var hx = Math.round(mx * 127), hy = Math.round(my * 127);
    if (hx > 127) hx = 127; else if (hx < -127) hx = -127;
    if (hy > 127) hy = 127; else if (hy < -127) hy = -127;
    for (var i = 0; i < n; i++) {
      K.onX = t.o.x;
      K.onY = t.o.y;
      K.istemciTick = (K.istemciTick + 1) & 0xffff;
      var gi = t.girdi({ hx: hx, hy: hy, aci: 0, dugme: 0 }, K.istemciTick);
      K.yollanacak.push(gi);
      if (K.yollanacak.length > 3) K.yollanacak.shift();
      AG.gonder(P.girdiYaz(K.yollanacak));
    }

    t.yumusat(dt);

    var a = K.sabit.alfa;
    var dx = t.o.x - K.onX, dy = t.o.y - K.onY;
    if (dx * dx + dy * dy > 64 * 64) { K.onX = t.o.x; K.onY = t.o.y; }
    var x = K.onX + (t.o.x - K.onX) * a + t.sapX;
    var y = K.onY + (t.o.y - K.onY) * a + t.sapY;
    var yurudu = Math.abs(x - p.x) > 0.01 || Math.abs(y - p.y) > 0.01;
    p.x = x;
    p.y = y;
    K.sonX = x;
    K.sonY = y;
    return (yurudu && (hx !== 0 || hy !== 0)) ? 1 : 0;
  };

  AG.uzakKonum = function (rp, simdiMs) {
    if (!K.tampon) return false;
    if (!rp.uid) return false;
    var e = rp._agE || (rp._agE = P.etiketUret(String(rp.uid)));
    var kimlik = K.etiketKimlik.get(e);
    if (kimlik === undefined) return false;
    if (K.degerZaman !== simdiMs) {
      K.deger = K.tampon.degerle(AG._simdi());
      K.degerZaman = simdiMs;
    }
    if (!K.deger) return false;
    var v = K.deger.get(kimlik);
    if (!v) return false;
    rp.x = v.x;
    rp.y = v.y;
    rp._agSon = simdiMs;
    return true;
  };

  AG.istatistikAl = function () {
    var t = K.tahmin, b = K.tampon, st = AG.istatistik || {};
    return {
      durum: AG.durum,
      taban: AG.taban,
      kimlik: AG.kimlik,
      ping: AG.ping,
      pingOrt: AG.pingOrt,
      etkin: AG.hareketEtkin(),
      sapma: t ? t.sonSapma : 0,
      enBuyukSapma: t ? t.enBuyukSapma : 0,
      oturtma: t ? t.oturtma : 0,
      bekleyen: t ? t.bekleyen.length : 0,
      gecikme: b ? b.gecikme : 0,
      isinla: K.isinlaSayisi,
      uzak: K.etiketKimlik.size,
      haritaKimlik: K.haritaKimlik,
      sunucuHaritaKimlik: K.sunucuHaritaKimlik,
      hucre: K.izgara ? K.izgara.hucre : 0,
      haritaMs: K.haritaMs,
      haritaBayt: K.haritaRle ? K.haritaRle.length : 0,
      haritaGonderim: K.haritaGonderimSayisi,
      isinlaBekliyor: K.isinlaBekliyor,
      tick: K.tampon ? K.tampon.sonTick : -1,
      baglanma: st.baglanma,
      kopma: st.kopma,
      red: st.red,
      alinanBayt: st.alinanBayt,
      gonderilenBayt: st.gonderilenBayt,
      goruntu: st.goruntu,
      sonHata: st.sonHata
    };
  };
})();

// ---------------------------------------------------------------- B: harita ----------------------------------------------------------------
(function () {
  'use strict';
  var AG = window.AgSunucu;
  if (!AG || !AG._k) return;
  var K = AG._k;
  var C = window.Cekirdek;
  var P = C.protokol;
  var D = C.dunya;

  K.izgara = null;
  K.haritaKimlik = 0;
  K.haritaRle = null;
  K.sunucuHaritaKimlik = 0;
  K.haritaImza = '';
  K.haritaIs = null;
  K.haritaMs = 0;
  K.haritaGonderimMs = -1e9;
  K.haritaGonderimSayisi = 0;
  K.haritaImzaZaman = -1e9;
  K.haritaW = 0;
  K.haritaH = 0;
  K._haritaNo = 0;
  K._sonWalls = null;
  K._sonWaters = null;

  function imzaAl(temel) { // temel: köprü durumu dışındaki her şey (KPF1)
    var g;
    try { g = game; } catch (e) { return ''; }
    if (!g || !g.walls) return '';

    var parcalar = [];
    parcalar.push(g.level || 0);
    parcalar.push(g.worldW || 0);
    parcalar.push(g.worldH || 0);
    parcalar.push(g.walls.length);
    parcalar.push(g.waters ? g.waters.length : 0);
    parcalar.push(g.kopruler ? g.kopruler.length : 0);
    if (!temel) parcalar.push(g.kopruAcik ? JSON.stringify(g.kopruAcik) : '');

    if (g.walls !== K._sonWalls || g.waters !== K._sonWaters) {
      K._haritaNo = (K._haritaNo || 0) + 1;
      K._sonWalls = g.walls;
      K._sonWaters = g.waters;
    }
    parcalar.push(K._haritaNo);

    return parcalar.join('|');
  }

  function baslat(imza) {
    var g;
    try { g = game; } catch (e) { return; }
    if (!g) return;

    var W = g.worldW;
    var H = g.worldH;
    var r = (g.player && g.player.r) || 22;
    var hucre = (W * H <= 2200000) ? 4 : 8;
    var sutun = Math.ceil(W / hucre);
    var satir = Math.ceil(H / hucre);

    var BLOK = 32;
    var hucreBasinaBlok = BLOK / hucre;
    var blokSutun = Math.ceil(sutun / hucreBasinaBlok);
    var blokSatir = Math.ceil(satir / hucreBasinaBlok);

    // HZK1 (20 Ara 2026, kullanıcı: "Online oyunda ışınlanma var", canlı ölçüm): harita aynı bölümde yeniden kurulurken (köprü açıldı)
    // eski ızgara yerinde kalır; eskiden ızgara hemen bırakılıyor, yenisi kurulana dek (masaüstünde 1,6 sn, telefonda 15-20 sn) oyuncu
    // yerel yürüme koduna dönüyor, sunucuya girdi gitmiyor, öbür oyuncular onu donmuş görüp kurulum bitince ışınlanmış görüyordu.
    // Bölüm ya da dünya boyutu değiştiyse eski ızgara yanlış haritadır: bırakılır (oyun kendi yürüme koduna döner; AgSunucu.yuru → -1).
    var seviye = g.level || 0;
    if (!(K.izgara && K.haritaSeviye === seviye && K.haritaW === W && K.haritaH === H)) { K.izgara = null; K.haritaRle = null; K.haritaKimlik = 0; }
    K.haritaIs = {
      imza: imza,
      temel: imzaAl(true), // KPF1
      kopru: (g.kopruAcik || []).slice(),
      duvar: g.walls,
      seviye: seviye,
      hizli: !K.haritaHizliYok && hizliOlur(),
      ust: null,
      denetim: 0,
      W: W,
      H: H,
      r: r,
      hucre: hucre,
      sutun: sutun,
      satir: satir,
      veri: new Uint8Array(sutun * satir),
      by: 0,
      bx: 0,
      BLOK: BLOK,
      hb: hucreBasinaBlok,
      bs: blokSutun,
      ms: 0,
      blokToplam: blokSutun * blokSatir,
      blokInce: 0
    };
  }

  function surdurYavas(butce) {
    var is = K.haritaIs;
    if (!is) return;

    var baslaZaman = performance.now();
    var sutun = is.sutun;
    var satir = is.satir;
    var hucre = is.hucre;
    var r = is.r;
    var veri = is.veri;
    var by = is.by;
    var bx = is.bx;
    var BLOK = is.BLOK;
    var hb = is.hb;
    var bs = is.bs;
    var blokSatir = Math.ceil(satir / hb);
    var W = is.W;
    var H = is.H;
    var R = r + BLOK * 0.7072;
    var R44 = Math.max(r, 44) + BLOK * 0.7072; // SRV15

    var collidesWallsFn = typeof collidesWalls === 'function' ? collidesWalls : null;
    var kopruYanEngelFn = typeof kopruYanEngel === 'function' ? kopruYanEngel : null;
    var kopruluSuCarparFn = typeof kopruluSuCarpar === 'function' ? kopruluSuCarpar : null;
    var collidesWatersFn = typeof collidesWaters === 'function' ? collidesWaters : null;
    var collidesLavasFn = typeof collidesLavas === 'function' ? collidesLavas : null; // SRV15

    while (by < blokSatir) {
      var x0 = bx * BLOK;
      var y0 = by * BLOK;
      var cx = x0 + BLOK * 0.5;
      var cy = y0 + BLOK * 0.5;

      var duvarVar = collidesWallsFn && collidesWallsFn(cx, cy, R);
      var duvar44Var = !!(collidesWallsFn && collidesWallsFn(cx, cy, R44)); // SRV15
      var suVar = collidesWatersFn ? collidesWatersFn(cx, cy, R) : kopruluSuCarparFn;
      var lavVar = !!(collidesLavasFn && collidesLavasFn(cx, cy, R)); // SRV15
      var yanVar = false;

      if (kopruYanEngelFn) {
        for (var xi = 0; xi < 3 && !yanVar; xi++) {
          for (var yi = 0; yi < 3; yi++) {
            if (kopruYanEngelFn(x0 + xi * 16, y0 + yi * 16, r)) {
              yanVar = true;
              break;
            }
          }
        }
      }

      if (duvarVar || suVar || yanVar || duvar44Var || lavVar) { // SRV15
        is.blokInce++;

        var syBas = by * hb;
        var syBit = Math.min(satir, syBas + hb);
        var sxBas = bx * hb;
        var sxBit = Math.min(sutun, sxBas + hb);

        try {
          for (var sy = syBas; sy < syBit; sy++) {
            var hy = (sy + 0.5) * hucre;
            for (var sx = sxBas; sx < sxBit; sx++) {
              var hx = (sx + 0.5) * hucre;
              var v = 0;

              if ((duvarVar || yanVar) && ((collidesWallsFn && collidesWallsFn(hx, hy, r)) || (kopruYanEngelFn && kopruYanEngelFn(hx, hy, r)))) {
                v |= 1;
              }
              if (suVar && kopruluSuCarparFn && kopruluSuCarparFn(hx, hy, r)) {
                v |= 2;
              }
              if ((v & 1) && collidesWallsFn && collidesWallsFn(hx, hy, 4)) v |= 4; // SRV8: mermi duvarı (game.js: collidesWalls(p.x, p.y, SBT.mermiDuvarYaricap))
              if (duvar44Var && collidesWallsFn && collidesWallsFn(hx, hy, 44)) v |= 8; // SRV15
              if (lavVar && collidesLavasFn && collidesLavasFn(hx, hy, r)) v |= 16; // SRV15
              veri[sy * sutun + sx] = v;
            }
          }
        } catch (e) {
          for (var sy = syBas; sy < syBit; sy++) {
            for (var sx = sxBas; sx < sxBit; sx++) {
              veri[sy * sutun + sx] = 13; // SRV15
            }
          }
        }
      }

      bx++;
      if (bx >= bs) {
        bx = 0;
        by++;
      }
      is.bx = bx;
      is.by = by;

      if (performance.now() - baslaZaman >= butce) break;
    }

    is.ms += performance.now() - baslaZaman;

    if (by >= blokSatir) bitir(is);
  }

  function bitir(is) {
    var veri = is.veri;
    K.izgara = D.izgaraOlustur(is.W, is.H, is.hucre, veri);
    K.haritaW = is.W;
    K.haritaH = is.H;
    K.haritaSeviye = is.seviye; // HZK1
    K.haritaKimlik = P.izgaraOzet(is.W, is.H, is.hucre, veri);
    K.haritaRle = P.izgaraKodla(veri);

    if (!K.izgara) {
      K.haritaRle = null;
      K.haritaKimlik = 0;
    }

    K.haritaImza = is.imza;
    K.haritaTemel = is.temel; K.haritaKopru = is.kopru; K.yamaOnceki = 0; // KPF1
    K.haritaMs = is.ms;
    K.haritaBlok = { toplam: is.blokToplam, ince: is.blokInce, hizli: !!is.hizli, denetim: is.denetim || 0 };
    K.haritaIs = null;
    K.haritaGonderimMs = -1e9;

    if (K.tahmin) {
      K.tahmin.engeller = K.izgara;
      K.tahmin.s.dunyaW = is.W;
      K.tahmin.s.dunyaH = is.H;
    }
  }

  // ---- HZK1: hızlı kurucu ----
  // Canlı ölçüm (20 Ara 2026, bölüm 1 yolculuk haritası 7200 × 1000): eski kurucu 780-960 ms sürüyordu (4 kat yavaş işlemcide 4 sn;
  // karede 6 ms'lik dilimlerle telefonda 15-20 sn). O sürede sunucuda harita yoktur: hayalet doğmaz, hareket sunucuya gitmez.
  // Sürenin dörtte üçü üst ve alt sınır duvarının 361 parçalı biçiminin her hücrede üç yarıçapla baştan gezilmesiydi.
  // Hızlı kurucu aynı sonucu (bayt bayt aynı ızgara) verir: 256 px'lik üst bloklar için engellerin yalnız yakındaki biçim parçaları
  // ayıklanır (uzak parça hiçbir eşiği geçemez), hücrede engel başına uzaklık bir kez ölçülüp üç yarıçap birlikte sınanır.
  // Güvence: örnek bloklar ve hücreler oyunun kendi çarpışma işlevleriyle (collidesWalls, kopruluSuCarpar…) karşılaştırılır; tek
  // uyuşmazlıkta hızlı yol bu oturumda kapanır ve harita eski kurucuyla baştan kurulur.
  var UST = 256, HZK_PAY = 16;
  function hizliOlur() {
    return typeof engelUzaklik === 'function' && typeof collidesWalls === 'function' && typeof collidesWaters === 'function' &&
      typeof kopruluSuCarpar === 'function' && typeof koprudeMi === 'function' && typeof game !== 'undefined' && !!game && Array.isArray(game.walls);
  }
  function parcaUz(q, x, y) {
    if (window.ENGEL && typeof window.ENGEL.parcaUzaklik === 'function') return window.ENGEL.parcaUzaklik(q, x, y);
    return engelUzaklik([q], x, y);
  }
  // Üst blok (x0, y0, UST × UST) için listedeki engellerden yakın olanlar, biçimleri yakın parçalara indirgenmiş
  function ayikla(liste, x0, y0, enR) {
    var cikis = [];
    if (!liste) return cikis;
    var x1 = x0 + UST, y1 = y0 + UST, mx = x0 + UST / 2, my = y0 + UST / 2;
    var esik = enR + UST * 0.7072 + HZK_PAY;
    for (var i = 0; i < liste.length; i++) {
      var o = liste[i];
      if (!o) continue;
      if (x0 - enR >= o.x + o.w || x1 + enR <= o.x || y0 - enR >= o.y + o.h || y1 + enR <= o.y) continue; // hiçbir sorgunun ön elemesinden geçemez
      if (!o.carpisma) { cikis.push({ o: o, p: null }); continue; }
      var p = [];
      for (var j = 0; j < o.carpisma.length; j++) {
        var q = o.carpisma[j];
        if (!(parcaUz(q, mx - o.x, my - o.y) >= esik)) p.push(q); // NaN dâhil: emin değilsek parça kalır
      }
      if (p.length) cikis.push({ o: o, p: p });
    }
    return cikis;
  }
  // engelCarpisir'in (engeller.js) üç yarıçap için birlikte hesabı: bit 0 → r1, bit 1 → r2, bit 2 → r3 (r3 en büyük)
  function carp3(L, x, y, r1, r2, r3) {
    var m = 0;
    for (var i = 0; i < L.length; i++) {
      var o = L[i].o;
      if (x + r3 <= o.x || x - r3 >= o.x + o.w || y + r3 <= o.y || y - r3 >= o.y + o.h) continue;
      var d;
      if (L[i].p) d = engelUzaklik(L[i].p, x - o.x, y - o.y);
      else { var cx = Math.max(o.x, Math.min(x, o.x + o.w)), cy = Math.max(o.y, Math.min(y, o.y + o.h)); d = Math.hypot(x - cx, y - cy); }
      if (d < r3) m |= 4;
      if (d < r1 && !(x + r1 <= o.x || x - r1 >= o.x + o.w || y + r1 <= o.y || y - r1 >= o.y + o.h)) m |= 1;
      if (d < r2 && !(x + r2 <= o.x || x - r2 >= o.x + o.w || y + r2 <= o.y || y - r2 >= o.y + o.h)) m |= 2;
      if (m === 7) break;
    }
    return m;
  }
  function kapaliTak(x, y, r) { // collidesWalls'un (game.js) engel listesi dışındaki iki terimi
    return (typeof yolculukKopruKapaliNokta === 'function' && yolculukKopruKapaliNokta(x, y, r)) || (typeof yolculukTakCarpisir === 'function' && yolculukTakCarpisir(x, y, r));
  }
  // Köprü yan kulelerinin (kopruYanEngel) olabileceği x aralıkları; bilinemiyorsa null (her yerde sorulur)
  function yanAraliklar() {
    try {
      if (typeof kopruYanEngel !== 'function') return [];
      if (typeof koprulerHazir !== 'function' || typeof yolculukKopruKutu !== 'function' || typeof yolculukKopruTabloAnahtari !== 'function') return null;
      var a = [], ks = koprulerHazir(), anahtar = yolculukKopruTabloAnahtari();
      for (var i = 0; i < ks.length; i++) {
        var k = ks[i];
        if (!k.su || !k.su.gecit) continue;
        var kutu = yolculukKopruKutu(anahtar, (k.a + k.b) / 2, k.c);
        a.push(kutu.x + 6, kutu.x + kutu.w - 6);
      }
      return a;
    } catch (e) { return null; }
  }
  function yanOlabilir(a, xa, xb) {
    if (a === null) return true;
    for (var i = 0; i < a.length; i += 2) if (xb >= a[i] && xa <= a[i + 1]) return true;
    return false;
  }
  function hizliVazgec(is, neden) {
    K.haritaHizliYok = true;
    K.haritaHizliHata = neden;
    AG.istatistik.sonHata = 'harita hizli: ' + neden;
    is.hizli = false; is.ust = null; is.by = 0; is.bx = 0; is.blokInce = 0; is.denetim = 0;
    is.veri = new Uint8Array(is.sutun * is.satir);
  }
  function surdurHizli(butce) {
    var is = K.haritaIs;
    if (!is) return;
    var baslaZaman = performance.now();
    var sutun = is.sutun, satir = is.satir, hucre = is.hucre, r = is.r, veri = is.veri, BLOK = is.BLOK, hb = is.hb, bs = is.bs;
    var blokSatir = Math.ceil(satir / hb);
    var R = r + BLOK * 0.7072, R44 = Math.max(r, 44) + BLOK * 0.7072;
    var lavVarMi = typeof collidesLavas === 'function', yanFn = typeof kopruYanEngel === 'function' ? kopruYanEngel : null;
    var ustSutun = Math.ceil(is.W / UST) + 1;
    try {
      if (!is.ust) is.ust = { m: new Map(), yan: yanAraliklar() };
      var U = is.ust, by = is.by, bx = is.bx, sayac = 0;
      while (by < blokSatir) {
        var x0 = bx * BLOK, y0 = by * BLOK, cx = x0 + BLOK * 0.5, cy = y0 + BLOK * 0.5;
        var ua = Math.floor(x0 / UST) + Math.floor(y0 / UST) * ustSutun, u = U.m.get(ua);
        if (!u) {
          var ux = Math.floor(x0 / UST) * UST, uy = Math.floor(y0 / UST) * UST;
          u = { d: ayikla(game.walls, ux, uy, R44), s: ayikla(game.waters, ux, uy, R), l: lavVarMi ? ayikla(game.lavas, ux, uy, R) : [] };
          U.m.set(ua, u);
        }
        var md = carp3(u.d, cx, cy, R, R, R44);
        var duvarVar = !!(md & 1) || kapaliTak(cx, cy, R);
        var duvar44Var = !!(md & 4) || kapaliTak(cx, cy, R44);
        var suVar = !!(carp3(u.s, cx, cy, R, R, R) & 4);
        var lavVar = lavVarMi && !!(carp3(u.l, cx, cy, R, R, R) & 4);
        var yanVar = false, xi, yi;
        if (yanFn && yanOlabilir(U.yan, x0, x0 + 32)) {
          for (xi = 0; xi < 3 && !yanVar; xi++) for (yi = 0; yi < 3; yi++) if (yanFn(x0 + xi * 16, y0 + yi * 16, r)) { yanVar = true; break; }
        }
        var blokNo = by * bs + bx;
        if ((blokNo & 15) === 5) { // güvence: kaba karar oyunun kendi işlevleriyle aynı mı
          var yy = false;
          if (yanFn) for (xi = 0; xi < 3 && !yy; xi++) for (yi = 0; yi < 3; yi++) if (yanFn(x0 + xi * 16, y0 + yi * 16, r)) { yy = true; break; }
          if (!!collidesWalls(cx, cy, R) !== duvarVar || !!collidesWalls(cx, cy, R44) !== duvar44Var || !!collidesWaters(cx, cy, R) !== suVar ||
              (lavVarMi && !!collidesLavas(cx, cy, R) !== lavVar) || yy !== yanVar) { hizliVazgec(is, 'kaba ' + bx + ',' + by); return; }
          is.denetim++;
        }
        if (duvarVar || suVar || yanVar || duvar44Var || lavVar) {
          is.blokInce++;
          var syBas = by * hb, syBit = Math.min(satir, syBas + hb), sxBas = bx * hb, sxBit = Math.min(sutun, sxBas + hb);
          var dsx = -1, dsy = -1;
          if ((is.blokInce & 7) === 3) { dsx = sxBas + (is.blokInce >> 3) % (sxBit - sxBas); dsy = syBas + (is.blokInce >> 5) % (syBit - syBas); }
          for (var sy = syBas; sy < syBit; sy++) {
            var hy = (sy + 0.5) * hucre;
            for (var sx = sxBas; sx < sxBit; sx++) {
              var hx = (sx + 0.5) * hucre, v = 0, c = 0;
              if (duvarVar || duvar44Var || yanVar) c = carp3(u.d, hx, hy, r, 4, 44); // bit 0: r, bit 1: 4 (mermi duvarı), bit 2: 44 (boss)
              if ((duvarVar || yanVar) && ((c & 1) || kapaliTak(hx, hy, r) || (yanFn && yanOlabilir(U.yan, hx, hx) && yanFn(hx, hy, r)))) v |= 1;
              if (suVar && (carp3(u.s, hx, hy, r, r, r) & 4) && !koprudeMi(hx, hy, r)) v |= 2;
              if ((v & 1) && ((c & 2) || kapaliTak(hx, hy, 4))) v |= 4;
              if (duvar44Var && ((c & 4) || kapaliTak(hx, hy, 44))) v |= 8;
              if (lavVar && (carp3(u.l, hx, hy, r, r, r) & 4)) v |= 16;
              veri[sy * sutun + sx] = v;
              if (sx === dsx && sy === dsy) { // güvence: hücre değeri eski kurucunun formülüyle aynı mı
                var e = 0;
                if ((duvarVar || yanVar) && (collidesWalls(hx, hy, r) || (yanFn && yanFn(hx, hy, r)))) e |= 1;
                if (suVar && kopruluSuCarpar(hx, hy, r)) e |= 2;
                if ((e & 1) && collidesWalls(hx, hy, 4)) e |= 4;
                if (duvar44Var && collidesWalls(hx, hy, 44)) e |= 8;
                if (lavVar && collidesLavas(hx, hy, r)) e |= 16;
                if (e !== v) { hizliVazgec(is, 'hucre ' + sx + ',' + sy + ' ' + v + '/' + e); return; }
                is.denetim++;
              }
            }
          }
        }
        bx++;
        if (bx >= bs) { bx = 0; by++; }
        is.bx = bx; is.by = by;
        if ((++sayac & 7) === 0 && performance.now() - baslaZaman >= butce) break;
      }
    } catch (e) { hizliVazgec(is, 'hata ' + (e && e.message ? String(e.message).slice(0, 40) : '')); return; }
    is.ms += performance.now() - baslaZaman;
    if (is.by >= blokSatir) bitir(is);
  }

  // KPF1 (Mahmut, 28 Aralık: "Bazen köprüden geçemiyoruz"): köprü ya da kapı açılınca bütün harita baştan kuruluyordu; telefonda 8-28 sn boyunca
  // hem oyuncu hem sunucu geçidi kapalı sayıyordu. Yalnız geçidin çevresindeki hücreler oyunun kendi çarpışma işlevleriyle yeniden ölçülür.
  function yamala(imza) {
    var g = game, d = g._yolculukDuzen, yeni = g.kopruAcik, eski = K.haritaKopru, G = K.izgara;
    if (!d || !Array.isArray(yeni) || !eski || eski.length !== yeni.length || !G || !G.veri || typeof collidesWalls !== 'function' || typeof kopruluSuCarpar !== 'function') return false;
    var t0 = performance.now(), veri = new Uint8Array(G.veri), h = G.hucre, sutun = Math.ceil(K.haritaW / h), satir = Math.ceil(K.haritaH / h), r = (g.player && g.player.r) || 22, PAY = 60;
    if (veri.length !== sutun * satir) return false;
    var yan = typeof kopruYanEngel === 'function' ? kopruYanEngel : null;
    for (var i = 0; i < yeni.length; i++) {
      if (!!yeni[i] === !!eski[i]) continue;
      if (!yeni[i]) return false; // yeniden kapanan geçit: baştan kurulum
      var k = d.zones[i] && d.zones[i].gate; if (!k) return false;
      var sx0 = Math.max(0, Math.floor((k.x0 - PAY) / h)), sx1 = Math.min(sutun - 1, Math.ceil((k.x1 + PAY) / h));
      var sy0 = Math.max(0, Math.floor((k.bridgeY0 - PAY) / h)), sy1 = Math.min(satir - 1, Math.ceil((k.bridgeY1 + PAY) / h));
      for (var sy = sy0; sy <= sy1; sy++) for (var sx = sx0; sx <= sx1; sx++) {
        var x = (sx + 0.5) * h, y = (sy + 0.5) * h, no = sy * sutun + sx, v = veri[no] & 18; // su ve lav geçidin kilidine bağlı değil
        if (!veri[no] || !(veri[no] & 13)) continue; // açılan geçit yeni engel getirmez
        if (collidesWalls(x, y, 44)) v |= 8;
        if (((v & 8) && collidesWalls(x, y, r)) || (yan && yan(x, y, r))) v |= 1;
        if ((v & 9) === 9 && collidesWalls(x, y, 4)) v |= 4;
        veri[sy * sutun + sx] = v;
      }
    }
    var onceki = K.haritaKimlik;
    bitir({ W: K.haritaW, H: K.haritaH, hucre: h, veri: veri, seviye: K.haritaSeviye, imza: imza, temel: K.haritaTemel, kopru: yeni.slice(), ms: performance.now() - t0, blokToplam: 0, blokInce: 0 });
    K.yamaOnceki = onceki; K.yamaMs = performance.now(); K.yamaSayisi = (K.yamaSayisi || 0) + 1;
    return !!K.izgara;
  }

  function surdur() {
    var is = K.haritaIs;
    if (!is) return;
    // Izgara hiç yokken (oyun başı, bölüm geçişi) kurulum öne alınır: o sırada hareket sunucuda değildir, hayalet doğmaz.
    var butce = K.izgara ? 4 : 10;
    if (is.hizli) surdurHizli(butce); else surdurYavas(K.izgara ? 6 : 8);
  }

  function gonderimDenetle(simdiMs) {
    if (!AG.bagliMi() || !K.haritaRle || K.haritaKimlik === K.sunucuHaritaKimlik) return;
    // SRV8: sunucuda harita varken yalnız kurucu yenisini yollar (iki istemcinin haritası farklıysa sunucudaki harita gidip gelmesin; kurucununki geçerli)
    // KPF1: sunucudaki harita bu istemcinin yama öncesi haritasıyla aynıysa (yalnız köprü açıldı) kurucu 0,7 sn içinde yollamadıysa istemci yollar
    if (K.sunucuHaritaKimlik !== 0 && typeof online !== 'undefined' && online.mode === 'client' &&
        !(K.yamaOnceki && K.yamaOnceki === K.sunucuHaritaKimlik && performance.now() - K.yamaMs > 700)) return;
    if (simdiMs - K.haritaGonderimMs < 3000) return;

    K.haritaGonderimMs = simdiMs;
    K.haritaGonderimSayisi++;

    var EN = P.HARITA_PARCA_EN_COK;
    var n = Math.max(1, Math.ceil(K.haritaRle.length / EN));
    if (n > 255) return;

    var W = K.haritaW;
    var H = K.haritaH;
    var hucre = K.izgara ? K.izgara.hucre : 0;

    for (var i = 0; i < n; i++) {
      var bas = i * EN;
      var son = Math.min(K.haritaRle.length, (i + 1) * EN);
      var parcaVeri = K.haritaRle.subarray(bas, son);
      var paket = P.haritaYaz({
        kimlik: K.haritaKimlik,
        parca: i,
        parcaSayisi: n,
        dunyaW: W,
        dunyaH: H,
        hucre: hucre,
        veri: parcaVeri
      });
      AG.gonder(paket);
    }
  }

  AG.haritaDenetle = function (simdiMs) {
    if (typeof magaraBireyselIc === 'function' && magaraBireyselIc()) return; // MGR8: game.walls şimdi mağaranın, sunucudaki harita değişmez
    // KPF1: harita değiştiyse (yeni bölüm) süren kurulum eskidir: bırakılır, yenisi hemen başlar
    if (K.haritaIs && typeof game !== 'undefined' && game && (K.haritaIs.W !== game.worldW || K.haritaIs.H !== game.worldH || K.haritaIs.seviye !== (game.level || 0) || K.haritaIs.duvar !== game.walls)) { K.haritaIs = null; K.haritaImzaZaman = -1e9; }
    if (K.izgara && !K.haritaIs && !K.haritaUygun()) K.haritaImzaZaman = -1e9;
    if (K.haritaIs) {
      surdur();
      return;
    }

    if (simdiMs - K.haritaImzaZaman >= 200) {
      K.haritaImzaZaman = simdiMs;
      var imza = imzaAl();
      if (imza !== '' && imza !== K.haritaImza && !(K.izgara && K.haritaUygun() && K.haritaTemel === imzaAl(true) && yamala(imza))) {
        baslat(imza);
      }
    }

    gonderimDenetle(simdiMs);
  };

  AG._haritaDurum = function (kimlik) {
    K.sunucuHaritaKimlik = kimlik >>> 0;
  };
})();

// ---------------------------------------------------------------- D: hayalet + mermi + hasar (SRV8) ----------------------------------------------------------------
// OYUN kipli odada (HOSGELDIN.kip = 2) ve kurucu BOLUM iletisiyle açtıysa: temel hayaletler sunucudan gelir (game.ghosts'a `sunucu: true`
// nesneleri olarak işlenir, ara değerlenir), düz oyuncu mermisi sunucuya ATES ile bildirilir (yerel mermi yalnız görsel tahmin), özel silah /
// güç hasarı VURUS ile gider, ölüm ve temas hasarı OLAY ile gelir (can sayacı istemcide: damagePlayer). Elit, boss, ateş eden hayalet,
// toplanabilir, yolculuk haritası bugünkü yolda (kurucu / Firebase).
(function () {
  'use strict';
  var AG = window.AgSunucu;
  if (!AG || !AG._k) return;
  var K = AG._k, C = window.Cekirdek, P = C.protokol;

  K.oyunDurum = { bolum: 0, bayrak: 0 };
  K.hayaletler = new Map();
  K.olenler = new Map();
  K.vurusKuyruk = new Map();
  K.vurusZaman = 0;
  K.bolumZaman = -1e9;
  K.atesSira = 0;
  K.hSay = { olum: 0, hasar: 0, vurusGiden: 0, atesGiden: 0, uzakVurus: 0, sonOlumMs: 0, sonAtesMs: 0 };

  function klasik() { // SRV13
    if (typeof game === 'undefined') return false; // SRV13
    if (typeof yolculukAcik === 'function' && yolculukAcik()) return false; // SRV13
    return !game.dunyaTuru; // SRV13
  } // SRV13

  function sunucuKipi() { // SRV13
    if (klasik()) return true; // SRV13
    return !!(typeof yolculukAcik === 'function' && yolculukAcik() && game._yolculukDuzen && game.bolgeKota && game.yuvalar); // SRV13
  } // SRV13

  function temizle() {
    if (K.hayaletler.size > 0 && typeof game !== 'undefined' && game.ghosts) {
      game.ghosts = game.ghosts.filter(function (g) { return !g.sunucu; });
    }
    K.hayaletler.clear();
    K.vurusKuyruk.clear();
  }

  AG.magaraTemizle = temizle; // MGR8
  function magarada() { return typeof magaraIcinde === 'function' && magaraIcinde(); } // MGR6: mağarada hayaletler kurucuda (Firebase yolu)
  AG.hayaletKipi = function () { // SRV13
    return AG.bagliMi() && AG.hos && AG.hos.kip === 2 && sunucuKipi() && !magarada(); // SRV13 // MGR6
  }; // SRV13
  AG.sunucuKipi = sunucuKipi; // SRV13: sınamalar ve HUD için

  AG.hayaletEtkin = function () {
    return AG.bagliMi() && AG.hos && AG.hos.kip === 2 && (K.oyunDurum.bayrak & 2) !== 0;
  };

  AG._oyunDurum = function (o) {
    if (o.bolum !== K.oyunDurum.bolum) {
      var simdi = performance.now();
      K.hayaletler.forEach(function (g, kimlik) {
        K.olenler.set(kimlik, simdi);
      });
      temizle();
    }
    K.oyunDurum = { bolum: o.bolum | 0, bayrak: o.bayrak | 0 };
  };

  var _eskiHosgeldin = AG._hosgeldin;
  AG._hosgeldin = function (h) {
    if (typeof _eskiHosgeldin === 'function') _eskiHosgeldin(h);
    K.oyunDurum = { bolum: 0, bayrak: 0 };
    K.olenler.clear();
    K.bolumZaman = -1e9;
    temizle();
  };

  var _eskiKoptu = AG._koptu;
  AG._koptu = function () {
    if (typeof _eskiKoptu === 'function') _eskiKoptu();
    K.oyunDurum = { bolum: 0, bayrak: 0 };
    temizle();
  };

  AG.ekBayrak = function () {
    if (typeof game === 'undefined' || !game.player) return 0;
    if (typeof magaraBireyselIc === 'function' && magaraBireyselIc()) return 12; // MGR8: haritada görünmez ve hasarsız
    var bayrak = 0;
    var simdi = performance.now();
    if ((game.player.invisibleUntil || 0) > simdi || game.player.gizli) bayrak |= 4;
    var guc = typeof getActivePower === 'function' ? getActivePower() : null;
    if (game.player.invuln > 0 || (typeof ilkGoruntuBekliyor === 'function' && ilkGoruntuBekliyor()) /* ILK1 */ || (typeof bossSonrasiGuvende === 'function' && bossSonrasiGuvende()) /* TTR1 */ || (guc && guc.type === 'kent')) bayrak |= 8;
    if (guc && guc.type === 'kent') bayrak |= 32; // SRV15
    return bayrak;
  };

  AG.vurus = function (g, hasar) {
    if (!g || !g.sunucu || !(hasar > 0)) return false;
    var sk = g.sk;
    var onceki = K.vurusKuyruk.get(sk) || 0;
    K.vurusKuyruk.set(sk, onceki + hasar);
    return true;
  };

  AG.atesBildir = function (p) {
    if (!AG.hayaletEtkin() || typeof game === 'undefined' || !game.player) return false;
    if (p.homing || p.alan > 0 || p.maksVurus > 0 || p.pierce > 0 || p.dalga || p.sup || p.yaki || p.atBot) return false;
    var vx = p.vx, vy = p.vy;
    var hiz = Math.sqrt(vx * vx + vy * vy);
    if (!(hiz >= 60 && hiz <= 1500)) return false;
    var dx = p.x - game.player.x;
    var dy = p.y - game.player.y;
    if (Math.abs(dx) > 127 || Math.abs(dy) > 127) return false;
    if (!(p.dmg > 0) || !(p.life > 0)) return false;
    var omur = p.life;
    if (typeof gorunurPencereDisi === 'function') {
      for (var t = 0.05; t <= p.life; t += 0.05) {
        if (gorunurPencereDisi(p.x + p.vx * t, p.y + p.vy * t)) {
          omur = t;
          break;
        }
      }
    }
    if (omur > 5) omur = 5;
    K.atesSira = (K.atesSira + 1) & 0xffff;
    var aci = P.aciKodla(Math.atan2(vy, vx));
    var paket = P.atesYaz([{ sira: K.atesSira, dx: dx, dy: dy, aci: aci, hiz: hiz, omur: omur, hasar: p.dmg }]);
    if (!AG.gonder(paket)) return false;
    p.sunucuMermi = true;
    K.hSay.atesGiden++;
    K.hSay.sonAtesMs = performance.now();
    return true;
  };

  AG._olay = function (e) {
    var tur = e.tur, a = e.a, b = e.b;
    if (tur === 1) {
      K.olenler.set(a, performance.now());
      var g = K.hayaletler.get(a);
      if (!g) return;
      K.hayaletler.delete(a);
      K.vurusKuyruk.delete(a);
      var idx = -1;
      if (typeof game !== 'undefined' && game.ghosts) {
        idx = game.ghosts.indexOf(g);
      }
      if (idx < 0) return;
      g._sunucuOldu = true;
      g.hp = 0;
      K.hSay.olum++;
      K.hSay.sonOlumMs = performance.now();
      if (typeof online !== 'undefined' && online.mode === 'client') {
        if (b === AG.kimlik && typeof online.vurduklarim !== 'undefined') {
          online.vurduklarim.set(g._idx, performance.now());
        }
        game.ghosts.splice(idx, 1);
        if (typeof hayaletGitti === 'function') hayaletGitti(g);
      } else {
        g.uzakVurdu = (b !== AG.kimlik);
        if (typeof killGhost === 'function') killGhost(g, idx);
      }
    } else if (tur === 2) {
      if (a === AG.kimlik) {
        K.hSay.hasar++;
        if (typeof game !== 'undefined' && game.player && !game.player.dead && !(game.player.invuln > 0) && (AG.ekBayrak() & 12) === 0 && !game._bykTut && !game._yukle) { // GZD1: geçiş perdesi açıkken (kare ilerlemiyor) hasar işlenmez
          if (typeof damagePlayer === 'function') {
            if (e._mermi || (K.dmermiler && K.dmermiler.has(b))) damagePlayer('mermi'); // AZR1: sunucu mermisi = atış (avcı zırhı yutar)
            else damagePlayer(); // hayalet teması, boss, alan: eskisi gibi
          }
        }
      }
    } else if (tur === 5) {
      if (b !== AG.kimlik) {
        var g2 = K.hayaletler.get(a);
        if (g2) {
          K.hSay.uzakVurus++;
          if (typeof spawnHitParticles === 'function') spawnHitParticles(g2.x, g2.y);
        }
      }
    }
  };

  AG.oyunKare = function (simdiMs, dt) {
    if (typeof game === 'undefined' || typeof online === 'undefined') return;
    if (!AG.bagliMi() || !AG.hos || AG.hos.kip !== 2) { temizle(); return; }

    if (online.mode === 'host') {
      // HB1: bölüm değişince game.walls yenilenir ama harita imzası 500 ms'de bir yoklanır ve D bölümü F'den önce çalışır; o arada eski
      // haritanın kimliği "eşit", K.yolGonderildi eski bölümden true görünüp sunucuya yeni bölüm eski harita ve eski yolculuk kurulumuyla
      // doğum açık gidiyordu. Harita ancak şimdiki duvar dizisinden kurulduysa, yolculuk ancak şimdiki düzen gönderildiyse hazırdır.
      var haritaGuncel = K._sonWalls === game.walls && K._sonWaters === game.waters;
      var esit = K.haritaKimlik !== 0 && K.haritaKimlik === K.sunucuHaritaKimlik && haritaGuncel;
      var tut = !esit && K.sunucuHaritaKimlik !== 0 && (K.oyunDurum.bayrak & 2) !== 0; // DNT-B-10: harita yeniden kurulurken (köprü açıldı) sunucudaki hayaletler silinmesin; yalnız doğum bekler
      var yolHazir = K.yolGonderildi && K.yolDuzen === game._yolculukDuzen; // HB1
      var dogum = !game.bossDefeated && !(typeof gec1SpawnKilit === 'function' && gec1SpawnKilit());
      var bayrak = klasik() ? ((esit) ? (2 | (dogum ? 1 : 0)) : (tut ? 2 : 0)) : ((esit && yolHazir) ? (2 | 4 | (dogum ? 1 : 0)) : (((tut || esit) && K.yolGonderildi) ? (2 | 4) : 0)); // SRV13 // DNT-B-10 // HB1
      if (magarada()) bayrak = 0; // MGR6: mağaradayken sunucu hayalet doğurmaz (çıkışta yeniden açılır, hayaletler sunucudan yeniden gelir)
      var bolum = game.level | 0;
      if (bolum < 1) bolum = 1;
      if (bolum > 200) bolum = 200;
      if ((bolum !== K.oyunDurum.bolum || bayrak !== K.oyunDurum.bayrak) && simdiMs - K.bolumZaman >= 250) {
        K.bolumZaman = simdiMs;
        AG.gonder(P.bolumYaz({ bolum: bolum, bayrak: bayrak }));
      }
    }

    if ((K.oyunDurum.bayrak & 2) === 0 || !K.tampon || magarada()) { temizle(); return; } // MGR6

    if (K.degerZaman !== simdiMs) {
      K.deger = K.tampon.degerle(AG._simdi());
      K.degerZaman = simdiMs;
    }

    var mevcut = new Set();
    if (game.ghosts) {
      for (var i = 0; i < game.ghosts.length; i++) mevcut.add(game.ghosts[i]);
    }

    var silinecekler = [];
    K.hayaletler.forEach(function (g, kimlik) {
      if (!mevcut.has(g)) {
        silinecekler.push(kimlik);
      } else if (!K.deger.has(kimlik)) {
        silinecekler.push(kimlik);
      }
    });

    for (var s = 0; s < silinecekler.length; s++) {
      var k = silinecekler[s], silinenG = K.hayaletler.get(k);
      if (!mevcut.has(silinenG)) K.olenler.set(k, performance.now()); // yalnız oyunun kendi listesinden düşürdüğü (bölüm geçişi) yeniden kurulmaz; sunucuda kalkan zaten gelmez
      K.hayaletler.delete(k);
      K.vurusKuyruk.delete(k);
      if (game.ghosts) {
        var idx2 = game.ghosts.indexOf(silinenG);
        if (idx2 >= 0) game.ghosts.splice(idx2, 1);
      }
    }

    K.deger.forEach(function (v, kimlik) {
      if (v.tur === 2 && !K.olenler.has(kimlik)) {
        var g = K.hayaletler.get(kimlik);
        if (!g) {
          var tavan = 1 + Math.floor(K.oyunDurum.bolum / 3);
          var bossBayrak = v.bayrak & 1; // SRV15
          var kucukBayrak = v.bayrak & 128; // SRV15
          var isBoss = !!bossBayrak; // SRV15
          var r = isBoss ? 44 : (kucukBayrak ? 14 : C.sabitler.hayaletYaricap); // SRV15
          var size = isBoss ? 95 : (kucukBayrak ? 26 : 40); // SRV15
          var fromBoss = !!kucukBayrak; // SRV15
          g = {
            sunucu: true,
            sk: kimlik,
            _idx: -kimlik,
            x: v.x,
            y: v.y,
            r: r,
            size: size,
            hp: v.can,
            maxHp: Math.max(tavan, v.can, 1),
            speed: 0,
            _sCan: v.can,
            _sHp: v.can,
            _sifirMs: 0, // SRV13
            nextSound: performance.now() + ((kimlik * 2654435761) >>> 0) % 5000, // SRV13
            bolge: (v.bayrak & 28) >> 2, // SRV13
            cikis: (v.bayrak & 32) ? 0.6 : 0, // SRV13
            isBoss: isBoss, // SRV15
            fromBoss: fromBoss // SRV15
          }; // SRV13
          if (isBoss && game.ghosts) { // DNT-B-7: kopmada yerelde kurulan boss, sunucunun boss'u gelince kalkar (iki boss olmasın)
            for (var lb = game.ghosts.length - 1; lb >= 0; lb--) { // DNT-B-7
              var yb = game.ghosts[lb]; // DNT-B-7
              if (yb && yb.isBoss && !yb.sunucu) { if (typeof bossSaldiriBitir === 'function') bossSaldiriBitir(yb); game.ghosts.splice(lb, 1); } // DNT-B-7
            } // DNT-B-7
          } // DNT-B-7
          K.hayaletler.set(kimlik, g);
          if (game.ghosts) game.ghosts.push(g);
          if (isBoss && K.bossDuyuru !== kimlik) { // SRV15 (Claude: boss başına bir kez; görüşten çıkıp dönünce yinelenmez)
            K.bossDuyuru = kimlik; // SRV15
            if (typeof showToast === 'function' && typeof t === 'function') showToast(t("👑 BÖLÜM {n} BOSS!", { n: game.level })); // SRV15
            if (typeof audio !== 'undefined' && audio && audio.bigGhost) audio.bigGhost(g.x, g.y, true); // SRV15
          } // SRV15
        }
        g.x = v.x; // SRV13
        g.y = v.y; // SRV13
        g.bolge = (v.bayrak & 28) >> 2; // SRV13
        g._sBayrak = v.bayrak; // SRV14: G bölümü DONUK bitini buradan okur
        if (v.bayrak & 32) { // SRV13
          if (!(g.cikis > 0)) g.cikis = 0.6; // SRV13
          g.cikis = Math.max(0.05, g.cikis - dt); // SRV13
        } else { // SRV13
          g.cikis = 0; // SRV13
        } // SRV13
        var sc; // SRV15
        if (g.isBoss && K.boss && K.boss.kimlik === kimlik) { // SRV15
          sc = K.boss.can; // SRV15
        } else if (!g.isBoss) { // SRV15
          sc = v.can; // SRV15
        } // SRV15
        if (typeof sc !== 'undefined') { // SRV15
          if (sc !== g._sCan) { // SRV15
            g._sCan = sc; // SRV15
            g.hp = sc; // SRV15
            g._sHp = sc; // SRV15
            g._sifirMs = 0; // SRV15
          } else if (g.hp < g._sHp) { // SRV15
            AG.vurus(g, g._sHp - g.hp); // SRV15
            g._sHp = g.hp; // SRV15
          } // SRV15
          if (g.hp <= 0) { // SRV15
            if (!g._sifirMs) g._sifirMs = simdiMs; // SRV15
            else if (simdiMs - g._sifirMs > 1500) { // SRV15
              g.hp = g._sCan; // SRV15
              g._sHp = g._sCan; // SRV15
              g._sifirMs = 0; // SRV15
            } // SRV15
          } else { // SRV15
            g._sifirMs = 0; // SRV15
          } // SRV15
        } // SRV15
        if (g.isBoss && K.boss && K.boss.kimlik === kimlik) { // SRV15
          g.maxHp = K.boss.maxCan; // SRV15
          g.kalkan = (K.boss.bayrak & 1) ? K.boss.kalkan / 20 : 0; // SRV15
          g.kalkanSn = 3; // SRV15
          g.ofke = !!(K.boss.bayrak & 2); // SRV15
        } // SRV15
      }
    });

    var simdiPerf = performance.now();
    K.olenler.forEach(function (zaman, kimlik) {
      if (simdiPerf - zaman > 3000) {
        K.olenler.delete(kimlik);
      }
    });

    if (K.vurusKuyruk.size > 0 && simdiMs - K.vurusZaman >= 50) {
      var dizi = [];
      K.vurusKuyruk.forEach(function (hasar, kimlik) {
        if (dizi.length < 32) dizi.push({ kimlik: kimlik, hasar: hasar });
      });
      if (dizi.length > 0) {
        if (AG.gonder(P.vurusYaz(dizi))) {
          for (var d = 0; d < dizi.length; d++) K.vurusKuyruk.delete(dizi[d].kimlik);
          K.hSay.vurusGiden += dizi.length;
        }
        K.vurusZaman = simdiMs;
      }
    }
  };

  AG.hayaletIstatistik = function () {
    var kimlikler = [];
    K.hayaletler.forEach(function (v, k) { kimlikler.push(k); });
    return {
      etkin: AG.hayaletEtkin(),
      kipi: AG.hayaletKipi(),
      bolum: K.oyunDurum.bolum,
      bayrak: K.oyunDurum.bayrak,
      sayi: K.hayaletler.size,
      olum: K.hSay.olum,
      hasar: K.hSay.hasar,
      vurusGiden: K.hSay.vurusGiden,
      atesGiden: K.hSay.atesGiden,
      uzakVurus: K.hSay.uzakVurus,
      sonOlumMs: K.hSay.sonOlumMs,
      sonAtesMs: K.hSay.sonAtesMs,
      kimlikler: kimlikler
    };
  };
})();

// ---- E: atıcı hayalet + düşman mermisi (SRV10, SRV12) ----
(function () {
  'use strict';
  var AG = window.AgSunucu;
  if (!AG || !AG._k) return;
  var K = AG._k, C = window.Cekirdek, P = C.protokol;

  K.dmermiler = new Map(); // SRV10
  K.gorusW = 0; // SRV10
  K.gorusH = 0; // SRV10
  K.dSay = { gelen: 0, biten: 0, vurulan: 0, tur: { 0: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }; // SRV12

  function dTemizle() { // SRV10
    try { // SRV10
      if (typeof game !== 'undefined' && game.enemyProjectiles) { // SRV10
        K.dmermiler.forEach(function (m) { // SRV10
          var i = game.enemyProjectiles.indexOf(m); // SRV10
          if (i >= 0) game.enemyProjectiles.splice(i, 1); // SRV10
        }); // SRV10
      } // SRV10
    } catch (e) {} // SRV10
    K.dmermiler.clear(); // SRV10
  } // SRV10
  var _eskiMagaraTemizle = AG.magaraTemizle; // MGR8
  AG.magaraTemizle = function () { _eskiMagaraTemizle(); dTemizle(); }; // MGR8: tek başına mağaraya girerken; çıkışta sunucudan yeniden gelir

  function dSil(p) { // SRV12
    if (typeof game !== 'undefined' && game.enemyProjectiles) { // SRV12
      var i = game.enemyProjectiles.indexOf(p); // SRV12
      if (i >= 0) game.enemyProjectiles.splice(i, 1); // SRV12
    } // SRV12
  } // SRV12

  function dSes(ad, x, y) { // SRV12
    if (typeof atisSes === 'function') atisSes(ad, x, y); // SRV12
  } // SRV12

  AG._dmermi = function (m) { // SRV10
    try { // SRV10
      if (!AG.hayaletEtkin()) return; // SRV10
      if (!m || !m.liste) return; // SRV10
      var S = C.dunya.varsayilanSabitler(); // SRV12
      for (var i = 0; i < m.liste.length; i++) { // SRV10
        var k = m.liste[i]; // SRV10
        if (K.olenler.has(k.kimlik)) continue; // SRV12
        if (K.dmermiler.has(k.kimlik)) { // SRV12
          var mev = K.dmermiler.get(k.kimlik); // SRV12
          if (k.tur !== 3 && k.tur !== 4) continue; // SRV12
          var aa = k.a / 65536 * Math.PI * 2; // SRV12
          var hz = k.tur === 4 ? (k.b & 4095) : k.b; // SRV12
          mev.vx = Math.cos(aa) * hz; // SRV12
          mev.vy = Math.sin(aa) * hz; // SRV12
          var ex = k.x - mev.x, ey = k.y - mev.y; // SRV12
          if (ex * ex + ey * ey > 48 * 48) { mev.x = k.x; mev.y = k.y; } // SRV12
          else { mev.x += ex * 0.5; mev.y += ey * 0.5; } // SRV12
          mev.life = k.omur; // SRV12
          if (k.tur === 4) mev.hp = (k.b >> 12) || 1; // SRV12
          continue; // SRV12
        } // SRV12
        if (k.tur !== 0 && k.tur !== 1 && k.tur !== 2 && k.tur !== 3 && k.tur !== 4 && k.tur !== 5) continue; // SRV15
        var a = k.a / 65536 * Math.PI * 2; // SRV10
        var p = { // SRV10
          sunucu: true, // SRV10
          sk: k.kimlik, // SRV10
          _idx: -k.kimlik, // SRV10
          x: k.x, // SRV10
          y: k.y, // SRV10
          vx: Math.cos(a) * k.b, // SRV10
          vy: Math.sin(a) * k.b, // SRV10
          life: k.omur, // SRV10
          isBoss: k.tur === 1 // SRV15
        }; // SRV10
        if (k.tur !== 0 && k.tur !== 1) p.tur = k.tur; // SRV12 // DNT-B-1: boss düz mermisi (tür 1) düz mermi gibi ilerler (isBoss: true yeter)
        if (k.tur === 2) { // SRV12
          p.T = S.parabolUcus; // SRV12
          p._tx = k.a; // SRV12
          p._ty = k.b; // SRV12
          p._pf = 1 - k.omur / p.T; // SRV12
          if (p._pf < 0) p._pf = 0; // SRV12
          if (p._pf > 1) p._pf = 1; // SRV12
          p.vx = (k.a - k.x) / Math.max(0.04, k.omur); // SRV12
          p.vy = (k.b - k.y) / Math.max(0.04, k.omur); // SRV12
        } else if (k.tur === 3) { // SRV12
          p.vx = Math.cos(a) * k.b; // SRV12
          p.vy = Math.sin(a) * k.b; // SRV12
        } else if (k.tur === 4) { // SRV12
          var h4 = k.b & 4095; // SRV12
          p.vx = Math.cos(a) * h4; // SRV12
          p.vy = Math.sin(a) * h4; // SRV12
          p.hp = (k.b >> 12) || 1; // SRV12
          p.donus = 0; // SRV12
        } else if (k.tur === 5) { // SRV12
          p._fit = Math.max(0.1, k.b / 1000); // SRV12
          p._gec = k.a / 1000; // SRV12
          p._fr = Math.min(0.89, p._gec / p._fit * 0.9); // SRV12
          p.pat = 0; // SRV12
        } // SRV12
        K.dmermiler.set(k.kimlik, p); // SRV10
        if (typeof game !== 'undefined' && game.enemyProjectiles) game.enemyProjectiles.push(p); // SRV10
        K.dSay.gelen++; // SRV10
        if (K.dSay.tur[k.tur] !== undefined) K.dSay.tur[k.tur]++; // SRV12
        if (k.tur === 0) { // SRV12
          if (typeof game !== 'undefined' && typeof audio !== 'undefined') { // SRV10
            var cx = game.camera ? game.camera.x : 0; // SRV10
            var cy = game.camera ? game.camera.y : 0; // SRV10
            if (p.x > cx - 80 && p.x < cx + game.W + 80 && p.y > cy - 80 && p.y < cy + game.H + 80) { // SRV10
              if (typeof audio.hAtis === 'function') audio.hAtis(); // SRV10
              else if (typeof audio.fire === 'function') audio.fire(); // SRV10
            } // SRV10
          } // SRV10
        } else if (k.tur === 2) { // SRV12
          if (p._pf < 0.2) dSes("firlat", p.x, p.y); // SRV12
        } else if (k.tur === 3) { // SRV12
          dSes("buyu", p.x, p.y); // SRV12
        } else if (k.tur === 4) { // SRV12
          dSes("yuvarlan", p.x, p.y); // SRV12
        } else if (k.tur === 5) { // SRV12
          if (p._gec < 0.3) dSes("fitil", p.x, p.y); // SRV12
        } // SRV12
      } // SRV10
    } catch (e) {} // SRV10
  }; // SRV10

  AG.dmermiVur = function (p) { // SRV10
    try { // SRV10
      if (!p || !p.sunucu) return false; // SRV10
      var sk = p.sk; // SRV10
      var onceki = K.vurusKuyruk.get(sk) || 0; // SRV10
      K.vurusKuyruk.set(sk, onceki + 8); // SRV12
      K.dmermiler.delete(sk); // SRV10
      K.olenler.set(sk, performance.now()); // SRV10
      if (typeof game !== 'undefined' && game.enemyProjectiles) { // SRV10
        var i = game.enemyProjectiles.indexOf(p); // SRV10
        if (i >= 0) game.enemyProjectiles.splice(i, 1); // SRV10
      } // SRV10
      K.dSay.vurulan++; // SRV10
      return true; // SRV10
    } catch (e) { return false; } // SRV10
  }; // SRV10

  AG.dmermiCan = function (p) { // SRV12
    try { // SRV12
      if (!p || !p.sunucu) return false; // SRV12
      var sk = p.sk; // SRV12
      var onceki = K.vurusKuyruk.get(sk) || 0; // SRV12
      K.vurusKuyruk.set(sk, onceki + 1); // SRV12
      K.dSay.vurulan++; // SRV12
      return true; // SRV12
    } catch (e) { return false; } // SRV12
  }; // SRV12

  var _eskiOlay = AG._olay; // SRV10
  AG._olay = function (e) { // SRV10
    try { // SRV10
      var kim = 0; // SRV10
      if (e.tur === 2) kim = e.b; // SRV10
      else if (e.tur === 6) kim = e.a; // SRV10
      if (kim && K.dmermiler.has(kim)) { // SRV10
        var m = K.dmermiler.get(kim); // SRV10
        if (e.tur === 2) e._mermi = true; // AZR1: vuran sunucu mermisi (D bölümü bundan sonra çalışır; mermi burada silinebilir)
        if (e.tur === 2) { // SRV12
          if (m.tur !== 2 && m.tur !== 5) { // SRV12
            dSil(m); // SRV12
            if (typeof spawnHitParticles === 'function') spawnHitParticles(m.x, m.y); // SRV12
            if (m.tur === 4 && typeof atisTopUfala === 'function') atisTopUfala(m); // SRV12
            K.dmermiler.delete(kim); // SRV12
            K.dSay.biten++; // SRV12
          } // SRV12
        } else { // SRV12
          var neden = e.b; // SRV12
          if (neden === 4) { // SRV12
            m.hp = 1; // SRV12
            if (typeof spawnHitParticles === 'function') spawnHitParticles(m.x, m.y); // SRV12
          } else if (neden === 3) { // SRV12
            if (m.tur === 2 && typeof atisParabolGorsel === 'function') atisParabolGorsel(m); // SRV12
            if (m.tur === 5 && typeof atisDinamitGorsel === 'function') atisDinamitGorsel(m); // SRV12
            dSil(m); // SRV12
            K.dmermiler.delete(kim); // SRV12
            K.dSay.biten++; // SRV12
          } else if (neden === 5) { // SRV12
            if (m.tur === 4 && typeof atisTopUfala === 'function') atisTopUfala(m); // SRV12
            if (m.tur === 5 && typeof atisSondu === 'function') atisSondu(m); // SRV12
            if (m.tur === 3 && typeof atisParcacik === 'function') atisParcacik(m.x, m.y, 5, "#c4b5fd", 90, 0.3); // SRV12
            dSil(m); // SRV12
            K.dmermiler.delete(kim); // SRV12
            K.dSay.biten++; // SRV12
          } else { // SRV12
            if (typeof spawnHitParticles === 'function') spawnHitParticles(m.x, m.y); // SRV12
            if (m.tur === 4 && typeof atisTopUfala === 'function') atisTopUfala(m); // SRV12
            if (m.tur === 5 && typeof atisSondu === 'function') atisSondu(m); // SRV12
            dSil(m); // SRV12
            K.dmermiler.delete(kim); // SRV12
            K.dSay.biten++; // SRV12
          } // SRV12
        } // SRV12
      } // SRV10
    } catch (err) {} // SRV10
    if (typeof _eskiOlay === 'function') _eskiOlay(e); // SRV10
  }; // SRV10

  var _eskiHosgeldin = AG._hosgeldin; // SRV10
  AG._hosgeldin = function (h) { // SRV10
    if (typeof _eskiHosgeldin === 'function') _eskiHosgeldin(h); // SRV10
    dTemizle(); // SRV10
    K.gorusW = 0; // SRV10
    K.gorusH = 0; // SRV10
  }; // SRV10

  var _eskiKoptu = AG._koptu; // SRV10
  AG._koptu = function () { // SRV10
    if (typeof _eskiKoptu === 'function') _eskiKoptu(); // SRV10
    dTemizle(); // SRV10
    K.gorusW = 0; // SRV10
    K.gorusH = 0; // SRV10
  }; // SRV10

  var _eskiOyunDurum = AG._oyunDurum; // SRV10
  AG._oyunDurum = function (o) { // SRV10
    try { // SRV10
      if (o.bolum !== K.oyunDurum.bolum || (o.bayrak & 2) === 0) dTemizle(); // SRV10
    } catch (e) {} // SRV10
    if (typeof _eskiOyunDurum === 'function') _eskiOyunDurum(o); // SRV10
  }; // SRV10

  var _eskiOyunKare = AG.oyunKare; // SRV10
  AG.oyunKare = function (simdiMs, dt) { // SRV10
    if (typeof _eskiOyunKare === 'function') _eskiOyunKare(simdiMs, dt); // SRV10
    try { // SRV10
      if (typeof game === 'undefined') return; // SRV10
      if (AG.bagliMi() && AG.hos && AG.hos.kip === 2) { // SRV10
        var w = Math.round(game.mantikW || game.W), h = Math.round(game.mantikH || game.H); // KMR1: sunucuya mantık görüşü (denge aynı)
        if (w !== K.gorusW || h !== K.gorusH) { // SRV10
          if (AG.gonder(P.gorusYaz({ w: w, h: h }))) { K.gorusW = w; K.gorusH = h; } // SRV10
        } // SRV10
      } // SRV10
      if (!AG.hayaletEtkin()) { dTemizle(); return; } // SRV10
      K.hayaletler.forEach(function (g) { // SRV10
        if (!g.isShooter && K.deger && K.deger.has(g.sk)) { // SRV10
          var v = K.deger.get(g.sk); // SRV10
          if (v && (v.bayrak & 2)) g.isShooter = true; // SRV10
        } // SRV10
      }); // SRV10
      var S = C.dunya.varsayilanSabitler(); // SRV12
      var sil = []; // SRV10
      K.dmermiler.forEach(function (p, sk) { // SRV10
        if (!game.enemyProjectiles || game.enemyProjectiles.indexOf(p) < 0) { sil.push(sk); return; } // SRV10
        var tur = p.tur || 0; // SRV12
        if (tur === 0) { // SRV12
          p.x += p.vx * dt; // SRV10
          p.y += p.vy * dt; // SRV10
          p.life -= dt; // SRV10
          if (p.life <= 0 || (typeof collidesWalls === 'function' && collidesWalls(p.x, p.y, 4))) { // SRV10
            var i = game.enemyProjectiles.indexOf(p); // SRV10
            if (i >= 0) game.enemyProjectiles.splice(i, 1); // SRV10
            sil.push(sk); // SRV10
          } // SRV10
        } else if (tur === 2) { // SRV12
          p._pf = Math.min(1, p._pf + dt / p.T); // SRV12
          p.x += p.vx * dt; // SRV12
          p.y += p.vy * dt; // SRV12
          if (p._pf >= 1) { p.x = p._tx; p.y = p._ty; } // SRV12
          p.life -= dt; // SRV12
          if (p.life < -0.5) { // SRV12
            if (typeof atisParabolGorsel === 'function') atisParabolGorsel(p); // SRV12
            dSil(p); // SRV12
            sil.push(sk); // SRV12
          } // SRV12
        } else if (tur === 3) { // SRV12
          p.x += p.vx * dt; // SRV12
          p.y += p.vy * dt; // SRV12
          p.life -= dt; // SRV12
          if (p.life < -0.6) { dSil(p); sil.push(sk); } // SRV12
        } else if (tur === 4) { // SRV12
          var hiz = Math.sqrt(p.vx * p.vx + p.vy * p.vy); // SRV12
          p.donus += dt * hiz / S.topYaricap; // SRV12
          var yar = S.topYaricap * S.topDuvarCarpan; // SRV12
          var nx = p.x + p.vx * dt; // SRV12
          if (typeof collidesWalls === 'function' && collidesWalls(nx, p.y, yar)) p.vx = -p.vx; // SRV12
          else p.x = nx; // SRV12
          var ny = p.y + p.vy * dt; // SRV12
          if (typeof collidesWalls === 'function' && collidesWalls(p.x, ny, yar)) p.vy = -p.vy; // SRV12
          else p.y = ny; // SRV12
          p.life -= dt; // SRV12
          if (p.life < -0.6) { dSil(p); sil.push(sk); } // SRV12
        } else if (tur === 5) { // SRV12
          p._gec += dt; // SRV12
          p._fr = Math.min(0.89, p._gec / p._fit * 0.9); // SRV12
          if (typeof totemKalkanIcinde === 'function' && totemKalkanIcinde(p.x, p.y)) { // SRV12
            if (typeof atisSondu === 'function') atisSondu(p); // SRV12
            AG.dmermiVur(p); // SRV12
            sil.push(sk); // SRV12
          } else { // SRV12
            p.life -= dt; // SRV12
            if (p.life < -0.6) { dSil(p); sil.push(sk); } // SRV12
          } // SRV12
        } // SRV12
      }); // SRV10
      for (var s = 0; s < sil.length; s++) K.dmermiler.delete(sil[s]); // SRV10
    } catch (e) {} // SRV10
  }; // SRV10

  AG.dmermiIstatistik = function () { // SRV10
    var kimlikler = []; // SRV10
    K.dmermiler.forEach(function (v, k) { kimlikler.push(k); }); // SRV10
    var turler = { 0: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; // SRV12
    K.dmermiler.forEach(function (v) { // SRV12
      var t = v.tur || 0; // SRV12
      if (turler[t] !== undefined) turler[t]++; // SRV12
    }); // SRV12
    var gelenTur = { 0: K.dSay.tur[0], 2: K.dSay.tur[2], 3: K.dSay.tur[3], 4: K.dSay.tur[4], 5: K.dSay.tur[5] }; // SRV12
    return { // SRV10
      sayi: K.dmermiler.size, // SRV10
      gelen: K.dSay.gelen, // SRV10
      biten: K.dSay.biten, // SRV10
      vurulan: K.dSay.vurulan, // SRV10
      gorusW: K.gorusW, // SRV10
      gorusH: K.gorusH, // SRV10
      kimlikler: kimlikler, // SRV10
      turler: turler, // SRV12
      gelenTur: gelenTur // SRV12
    }; // SRV10
  }; // SRV10
})(); // SRV10

// ---------------------------------------------------------------- F: yolculuk protokolü (SRV13) ----------------------------------------------------------------
(function () { // SRV13
  'use strict'; // SRV13
  var AG = window.AgSunucu; // SRV13
  if (!AG || !AG._k) return; // SRV13
  var K = AG._k, C = window.Cekirdek, P = C.protokol; // SRV13

  K.yolKurulum = 0; // SRV13
  K.yolDuzen = null; // SRV13
  K.yolGonderildi = false; // SRV13
  K.yolSayac = null; // SRV13
  K.yolDurumSon = null; // SRV13
  K.yolDurumZaman = -1e9; // SRV13
  K.yolSeri = K.yolSeri || 0; // SRV13

  AG._yolSayac = function (s) { // SRV13
    K.yolSayac = s; // SRV13
    if (typeof game === 'undefined') return; // SRV13
    if (!AG.hayaletEtkin()) return; // SRV13
    if (typeof yolculukAcik !== 'function' || !yolculukAcik()) return; // SRV13
    if (!game.bolgeDogan) return; // SRV13
    for (var z = 1; z <= 6; z++) game.bolgeDogan[z] = s.dogan[z - 1]; // SRV13
  }; // SRV13

  AG.bolgeCanli = function (z) { // SRV13
    return K.yolSayac ? K.yolSayac.canli[z - 1] : 0; // SRV13
  }; // SRV13

  function devirMi() { // DNT-B-8, KRC1: sunucu bu bölümün yolculuğunu zaten yürütüyor (bölüm durumunda 4 biti geri bildirilmez, sayaç gelmesi yeter)
    return K.yolGorulen === game._yolculukDuzen && !!K.yolSayac && (K.oyunDurum.bayrak & 2) !== 0 && K.oyunDurum.bolum === (game.level | 0);
  }
  function devral() {
    K.yolDuzen = game._yolculukDuzen;
    K.yolKurulum = 0; // yeniden bağlanırsa eskisi gibi yeni kurulum seçilir
    K.yolGonderildi = true;
  }
  function yolKurulumSec() { // SRV13
    K.yolSeri = (K.yolSeri || 0) + 1; // SRV13
    return 1 + ((Date.now() + K.yolSeri * 7919) % 65534); // SRV13
  } // SRV13

  function yolIcerik() { // SRV13
    var d = K.yolDuzen; // SRV13
    var bolgeler = []; // SRV13
    for (var z = 1; z <= 6; z++) { // SRV13
      var zone = d.zones[z - 1]; // SRV13
      var gx0 = (zone.gecitSol != null) ? zone.gecitSol : zone.gate.x0; // SRV13
      bolgeler.push({ // SRV13
        zx0: zone.x0, // SRV13
        zx1: zone.x1, // SRV13
        dx0: zone.x0 + 20, // SRV13
        dx1: d.egik ? zone.x1 : Math.min(zone.gate.x0 - 20, gx0 - 30), // SRV13
        kota: game.bolgeKota[z] // SRV13
      }); // SRV13
    } // SRV13
    bolgeler.push({ // SRV13
      zx0: d.arena.x0, // SRV13
      zx1: d.arena.x1, // SRV13
      dx0: d.arena.x0 + 40, // SRV13
      dx1: d.arena.x1 - 40, // SRV13
      kota: window.UlkeHarita && window.UlkeHarita.acik ? Math.round(yolculukOrtaY()) : 0 // ULK1: ülke haritasında arenanın orta y'si (sunucu boss'u oraya koyar)
    }); // SRV13
    var yuvalar = []; // SRV13
    if (game.yuvalar) { // SRV13
      for (var i = 0; i < game.yuvalar.length; i++) { // SRV13
        var y = game.yuvalar[i]; // SRV13
        if (y.ulasilir === false) continue; // SRV13
        yuvalar.push({ x: y.x, y: y.y, r: y.r, bolge: y.bolge }); // SRV13
      } // SRV13
    } // SRV13
    var sinirlar = null; // EGK1: eğik bölmede altı sınır (nehrin sağ kıyısı), harita boyunca eşit aralıklı 129 satırda x
    if (d.egik) { sinirlar = []; for (var q = 0; q < 6; q++) { var e = d.zones[q]._gecitEgri, dizi = []; for (var j = 0; j <= 128; j++) { var sy = game.worldH * j / 128; dizi.push(Math.max(0, Math.min(65535, Math.round(e.merkez + e.offset(sy) + e.yari(sy))))); } sinirlar.push(dizi); } }
    return { kurulum: K.yolKurulum, bolgeler: bolgeler, yuvalar: yuvalar, sinirlar: sinirlar }; // SRV13
  } // SRV13

  function kurucuMu() { return typeof online !== 'undefined' && online.mode === 'host'; } // SRV13: YOLCULUK / YOL_DURUM yalnız kurucudan
  function yolGonder() { // SRV13
    if (typeof game === 'undefined' || !kurucuMu()) return; // SRV13
    if (!AG.bagliMi() || !AG.hos || AG.hos.kip !== 2) return; // SRV13
    if (typeof yolculukAcik !== 'function' || !yolculukAcik()) return; // SRV13
    if (!game._yolculukDuzen || !game.bolgeKota || !game.yuvalar) return; // SRV13
    K.yolDuzen = game._yolculukDuzen; // SRV13
    if (!K.yolKurulum) K.yolKurulum = yolKurulumSec(); // SRV13
    if (AG.gonder(P.yolculukYaz(yolIcerik()))) K.yolGonderildi = true; // SRV13
  } // SRV13

  function yolDurumGonder(simdiMs) { // SRV13
    if (typeof game === 'undefined' || !kurucuMu()) return; // SRV13
    if (!AG.bagliMi() || !AG.hos || AG.hos.kip !== 2) return; // SRV13
    if (typeof yolculukAcik !== 'function' || !yolculukAcik()) return; // SRV13
    var aktif = game.bolge || 1; // SRV13
    var bayrak = 0; // SRV13
    if (game.ghosts) { // SRV13
      for (var i = 0; i < game.ghosts.length; i++) { // SRV13
        if (game.ghosts[i].isBoss) { bayrak |= 1; break; } // SRV13
      } // SRV13
    } // SRV13
    var kopru = 0; // SRV13: game.kopruAcik bir boolean dizisi (game.js 4780 gibi bit maskesine çevrilir)
    if (Array.isArray(game.kopruAcik)) for (var k = 0; k < game.kopruAcik.length && k < 8; k++) if (game.kopruAcik[k]) kopru |= (1 << k); // SRV13
    var dis = 0; // SRV13
    if (game.ghosts) { // SRV13
      for (var j = 0; j < game.ghosts.length; j++) { // SRV13
        if (!game.ghosts[j].sunucu) dis++; // SRV13
      } // SRV13
    } // SRV13
    if (dis > 255) dis = 255; // SRV13
    var o = { aktif: aktif, bayrak: bayrak, kopru: kopru, dis: dis }; // SRV13
    var son = K.yolDurumSon; // SRV13
    var degisti = !son || son.aktif !== o.aktif || son.bayrak !== o.bayrak || son.kopru !== o.kopru || son.dis !== o.dis; // SRV13
    if (!degisti && simdiMs - K.yolDurumZaman < 1000) return; // SRV13
    if (AG.gonder(P.yolDurumYaz(o))) { K.yolDurumSon = o; K.yolDurumZaman = simdiMs; } // SRV13
  } // SRV13

  var _eskiOyunKare = AG.oyunKare; // SRV13
  AG.oyunKare = function (simdiMs, dt) { // SRV13
    // KRC1: kuruculuk bölüm ortasında bana geçtiyse, bölüm iletisinden (D) ÖNCE yolculuk "gönderildi" sayılır. Eskiden devirden sonraki ilk
    // karede kurucu bayrağı 0 gidiyor, sunucu bölgenin hayaletlerini siliyor ve bir daha doğurmuyordu: harita boş kalıyor, köprü açılmıyordu.
    if (typeof game !== 'undefined' && typeof online !== 'undefined' && online.mode === 'host' && game._yolculukDuzen && K.yolDuzen !== game._yolculukDuzen && devirMi()) devral();
    if (typeof _eskiOyunKare === 'function') _eskiOyunKare(simdiMs, dt); // SRV13
    if (typeof game === 'undefined' || typeof online === 'undefined') return; // SRV13
    if (online.mode === 'client' && game._yolculukDuzen) K.yolGorulen = game._yolculukDuzen; // DNT-B-8: konukken görülen bölüm düzeni (kurucu devrinde tanınır)
    if (online.mode !== 'host') return; // SRV13
    if (!AG.bagliMi() || !AG.hos || AG.hos.kip !== 2) return; // SRV13
    if (typeof yolculukAcik !== 'function' || !yolculukAcik()) return; // SRV13
    if (!game._yolculukDuzen || !game.bolgeKota || !game.yuvalar) return; // SRV13
    if (K.yolDuzen !== game._yolculukDuzen) { // SRV13
      if (devirMi()) { // DNT-B-8: bölüm ortasında kurucu oldu; sunucu bu bölümün yolculuğunu yürütüyor, yeni kurulum yollanırsa hayaletler ve sayaçlar silinirdi
        devral(); // DNT-B-8
      } else { // DNT-B-8
      K.yolDuzen = game._yolculukDuzen; // SRV13
      K.yolKurulum = yolKurulumSec(); // SRV13
      K.yolGonderildi = false; // SRV13
      K.yolSayac = null; // HB1: eski bölümün sayaçları yeni bölümün bolgeDogan / bolgeCanli değerlerini ezmesin
      } // DNT-B-8
    } // SRV13
    if (!K.yolGonderildi) yolGonder(); // SRV13
    yolDurumGonder(simdiMs); // SRV13
  }; // SRV13

  var _eskiOyunDurumF = AG._oyunDurum; // HB1
  AG._oyunDurum = function (o) { // HB1: bölüm değişince eski bölümün yolculuk sayaçları bırakılır
    if (o && o.bolum !== K.oyunDurum.bolum) {
      K.yolSayac = null; // HB1
      // YBG1 (20 Ara 2026, kullanıcı: "Yine yeni bölümde hayaletler çıkmadı", canlıda iki oyuncuyla üretildi): yolculuk kurulumu
      // bölüm iletisinden ÖNCE sunucuya varırsa sunucu bölümü değiştirirken onu siler (dunya.js oyunAyarla: d.yolc = null); kurucu
      // "gönderildi" sandığı için bir daha yollamaz ve yeni bölümde hiç hayalet doğmaz. Sunucu yeni bölüme geçtiğini bildirince kurulum
      // yeniden gider; sunucu aynı kurulumu ikinci kez almaz (yolculukAyarla aynı kimliği yok sayar), yani fazladan gönderim zararsızdır.
      K.yolGonderildi = false;
    }
    if (typeof _eskiOyunDurumF === 'function') _eskiOyunDurumF(o); // HB1
  }; // HB1

  var _eskiHosgeldin = AG._hosgeldin; // SRV13
  AG._hosgeldin = function (h) { // SRV13
    if (typeof _eskiHosgeldin === 'function') _eskiHosgeldin(h); // SRV13
    K.yolGonderildi = false; // SRV13
    K.yolSayac = null; // SRV13
    if (K.yolKurulum) yolGonder(); // SRV13
  }; // SRV13

  var _eskiKoptu = AG._koptu; // SRV13
  AG._koptu = function () { // SRV13
    if (typeof _eskiKoptu === 'function') _eskiKoptu(); // SRV13
    K.yolGonderildi = false; // SRV13
    K.yolSayac = null; // SRV13
  }; // SRV13
})(); // SRV13

// ---------------------------------------------------------------- G: itme, donma, kasırga, totem (SRV14) ----------------------------------------------------------------
(function () { // SRV14
  'use strict'; // SRV14
  var AG = window.AgSunucu; // SRV14
  if (!AG || !AG._k) return; // SRV14
  var K = AG._k, C = window.Cekirdek, P = C.protokol; // SRV14
  K._totemSon = null; // SRV14
  K._totemZaman = 0; // SRV14

  AG.itmeBildir = function (cx, cy, r, tur, anaHedef) { // SRV14
    if (typeof AG.hayaletEtkin !== 'function' || !AG.hayaletEtkin()) return; // SRV14
    if (typeof online === 'undefined' || online.mode !== 'host') return; // SRV14
    var t = 0; // SRV14
    if (tur === 'bomba') t = 1; // SRV14
    else if (tur === 'roket') t = 2; // SRV14
    else if (tur === 'balon') t = 3; // SRV14
    if (!t) return; // SRV14
    var ana = (anaHedef && anaHedef.sunucu) ? anaHedef.sk : 0; // SRV14
    AG.gonder(P.itmeYaz({ tur: t, x: cx, y: cy, r: r, ana: ana })); // SRV14
  }; // SRV14

  var _eskiEkBayrak = AG.ekBayrak; // SRV14
  AG.ekBayrak = function () { // SRV14
    if (typeof game !== 'undefined' && game._htpMac) return P.AYAR_BAYRAK.GORUNMEZ | P.AYAR_BAYRAK.HASARSIZ; // HTP2: Hayalet Topu maçında dünya donuk; sunucudaki hayaletler oyuncuyu görmez, değemez
    var bayrak = (typeof _eskiEkBayrak === 'function') ? _eskiEkBayrak() : 0; // SRV14
    if (typeof online !== 'undefined' && online.mode === 'host' && // SRV14
        typeof game !== 'undefined' && game.player && // SRV14
        (game.player.kasirgaUntil || 0) > performance.now()) bayrak |= 16; // SRV14
    return bayrak; // SRV14
  }; // SRV14

  var _eskiOyunKareG = AG.oyunKare; // SRV14
  AG.oyunKare = function (simdiMs, dt) { // SRV14
    if (typeof _eskiOyunKareG === 'function') _eskiOyunKareG(simdiMs, dt); // SRV14
    if (typeof game === 'undefined' || typeof online === 'undefined') return; // SRV14
    if (!AG.bagliMi() || !AG.hos || AG.hos.kip !== 2) return; // SRV14
    var kurucu = online.mode === 'host'; // SRV14: donma görüntüsü herkeste, DONDUR yalnız kurucudan; TOTEM herkesten (TOT4)
    var simdi = performance.now(); // SRV14
    K.hayaletler.forEach(function (g) { // SRV14
      if (!g || !g.sunucu) return; // SRV14
      if (g._sBayrak & 64) { // SRV14: bayrak her karede ag-sunucu.js D bölümünde g._sBayrak'a yazılır
        if (!(g.frozenUntil > simdi + 300)) g.frozenUntil = simdi + 300; // SRV14
        if (!g._sDonBitti) { // SRV14
          if (typeof aeDonmaBasladi === 'function') aeDonmaBasladi(g, g.frozenUntil); // SRV14
          g._sDonBitti = true; // SRV14
        } // SRV14
        g._sDon = g.frozenUntil; // SRV14
      } else { // SRV14
        g._sDonBitti = false; // SRV14
      } // SRV14
      if (kurucu && g.frozenUntil > (g._sDon || 0) + 50) { // SRV14
        AG.gonder(P.dondurYaz({ kimlik: g.sk, sure: g.frozenUntil - simdi })); // SRV14
        g._sDon = g.frozenUntil; // SRV14
      } // SRV14
    }); // SRV14
    if (typeof totemKalkanBilgi === 'function') { // SRV14 + TOT4: konuğun kalkan totemi de sunucuya gider (sunucu oyuncu kimliğiyle tutar)
      var tb = totemKalkanBilgi(); // SRV14
      if (tb) { // SRV14
        var anahtar = Math.round(tb.x) + '|' + Math.round(tb.y) + '|' + Math.round(tb.aura); // SRV14: kalan süre anahtara girmez (her karede değişir)
        if (K._totemSon !== anahtar || simdi - (K._totemZaman || 0) >= 500) { // SRV14
          AG.gonder(P.totemYaz({ x: tb.x, y: tb.y, aura: tb.aura, sure: Math.round(tb.kalan * 10) })); // SRV14
          K._totemSon = anahtar; // SRV14
          K._totemZaman = simdi; // SRV14
        } // SRV14
      } else if (K._totemSon !== null) { // SRV14
        AG.gonder(P.totemYaz({ x: 0, y: 0, aura: 0, sure: 0 })); // SRV14
        K._totemSon = null; // SRV14
        K._totemZaman = simdi; // SRV14
      } // SRV14
    } // SRV14
  }; // SRV14
})(); // SRV14

// H bölümü (SRV15): boss sunucuda — doğum isteği, boss durumu, kalan hayalet, kopunca yerel boss
(function () { // SRV15
  'use strict'; // SRV15
  var AG = window.AgSunucu; // SRV15
  if (!AG || !AG._k) return; // SRV15
  var K = AG._k, C = window.Cekirdek, P = C.protokol; // SRV15

  K.boss = null; // SRV15
  K.bossIstek = false; // SRV15
  K.bossIstekMs = 0; // SRV15
  var VURUS_KOD = { bum: 1, kanca: 2, vurus: 3, yelpaze: 4 }; // SRV15 (Claude: blok içi işlev yerine)
  function kod(ad) { return VURUS_KOD[ad] || 0; } // SRV15

  AG._bossDurum = function (m) { // SRV15
    K.boss = m; // SRV15
    if (m.kimlik !== 0 || (m.bayrak & 4)) { // SRV15
      K.bossIstek = false; // SRV15
    } // SRV15
  }; // SRV15

  AG.bossIste = function () { // SRV15
    if (typeof game === 'undefined' || !game || typeof online === 'undefined' || !online || online.mode !== 'host') return false; // SRV15
    K.bossIstek = true; // SRV15
    K.bossIstekMs = performance.now(); // SRV15 (Claude: ilk istek de zamanlanır)
    if (!AG.hayaletEtkin()) return true; // SRV15 (Claude: harita eşitlenmeden istek kaybolmasın; hazır olunca yeniden denenir, koparsa yerelde kurulur)
    var bolum = (typeof game !== 'undefined' && game.level) ? game.level : 1; // SRV15
    var bayrak = 0; // SRV15
    if (typeof bossBuyukMu === 'function' && bossBuyukMu(bolum)) bayrak = 1; // SRV15
    var secim = 0; // SRV15
    if (typeof bossKucukVurusSec === 'function') { // SRV15
      var ulke = typeof bsUlke === 'function' ? bsUlke() : '-'; // SRV15
      var v = bossKucukVurusSec(bolum + '|' + ulke); // SRV15
      if (v && v[0] && v[1]) { // SRV15
        secim = kod(v[0]) | (kod(v[1]) << 4); // SRV15
      } // SRV15
    } // SRV15
    var insan = 1; // SRV15
    if (typeof online !== 'undefined' && online.remotePlayers) { // SRV15
      for (var k in online.remotePlayers) { // SRV15
        var p = online.remotePlayers[k]; // SRV15
        if (p && !p.dead) insan++; // SRV15
      } // SRV15
    } // SRV15
    if (insan < 1) insan = 1; // SRV15
    if (insan > 6) insan = 6; // SRV15
    var u8 = P.bossDogYaz({ bolum: bolum, bayrak: bayrak, secim: secim, insan: insan }); // SRV15
    if (u8) AG.gonder(u8); // SRV15
    return true; // SRV15
  }; // SRV15

  var _eskiOyunKare = AG.oyunKare; // SRV15
  AG.oyunKare = function (simdiMs, dt) { // SRV15
    if (typeof _eskiOyunKare === 'function') _eskiOyunKare(simdiMs, dt); // SRV15 (Claude: dt geçirilir)
    if (K.bossIstek && simdiMs - K.bossIstekMs >= 1000) { // SRV15
      if (!AG.bossIste()) K.bossIstek = false; // SRV15
    } // SRV15
  }; // SRV15

  AG.kalanHayalet = function () { // SRV15
    if (K.boss) return K.boss.canli; // SRV15
    return K.hayaletler.size; // SRV15
  }; // SRV15

  var _eskiHosgeldin2 = AG._hosgeldin; // SRV15
  AG._hosgeldin = function (h) { // SRV15
    if (typeof _eskiHosgeldin2 === 'function') _eskiHosgeldin2(h); // SRV15
    K.boss = null; // SRV15
  }; // SRV15

  var _eskiKoptu2 = AG._koptu; // SRV15
  AG._koptu = function () { // SRV15
    if (typeof _eskiKoptu2 === 'function') _eskiKoptu2(); // SRV15
    var yerelBoss = false; // SRV15
    if (typeof game !== 'undefined' && game && typeof online !== 'undefined' && online && online.mode === 'host') { // SRV15
      if (!game.bossDefeated && (K.bossIstek || (K.boss && K.boss.kimlik !== 0 && !(K.boss.bayrak & 4)))) { // SRV15
        yerelBoss = true; // SRV15
      } // SRV15
    } // SRV15
    K.boss = null; // SRV15
    K.bossIstek = false; // SRV15
    if (yerelBoss && !K.isteyerekKopma && typeof spawnBoss === 'function') spawnBoss(); // SRV15 // DNT-B-7: AG.dur yolunda (oyun biterken) yerel boss doğmaz
  }; // SRV15
})(); // SRV15

// I bölümü (SRV16): oyuncu canı sunucuya, ölüm / kanca olayları, boss vuruşlarının görüntüsü sunucudan
(function () { // SRV16
  'use strict'; // SRV16
  var AG = window.AgSunucu; // SRV16
  if (!AG || !AG._k) return; // SRV16
  var K = AG._k, P = window.Cekirdek.protokol; // SRV16

  K.canGiden = -1; // SRV16
  K.canMaxGiden = -1; // SRV16
  K.canMs = 0; // SRV16
  K.canZorla = false; // SRV16

  var _eskiOyunKare = AG.oyunKare; // SRV16
  AG.oyunKare = function (simdiMs, dt) { // SRV16
    if (typeof _eskiOyunKare === 'function') _eskiOyunKare(simdiMs, dt); // SRV16
    var simdi = performance.now(); // SRV16
    if (AG.hayaletEtkin() && typeof game !== 'undefined' && game.player) { // SRV16
      var can = game.player.dead ? 0 : (game.player.hp > 0 ? game.player.hp : 0); // SRV16
      var maxCan = game.player.maxHp; // SRV16
      var gonder = false; // SRV16
      var neden = 5; // SRV16
      if (K.canGiden < 0) { // SRV16
        neden = 5; // SRV16
        gonder = true; // SRV16
      } else if (K.canZorla) { // SRV16
        neden = 3; // SRV16
        gonder = true; // SRV16
      } else if (can > K.canGiden && K.canGiden === 0) { // SRV16
        neden = 4; // SRV16
        gonder = true; // SRV16
      } else if (can > K.canGiden) { // SRV16
        neden = 2; // SRV16
        gonder = true; // SRV16
      } else if (can < K.canGiden) { // SRV16
        neden = 1; // SRV16
        gonder = true; // SRV16
      } else if (simdi - K.canMs >= 1000) { // SRV16
        neden = 5; // SRV16
        gonder = true; // SRV16
      } // SRV16
      if (gonder && simdi - K.canMs >= 100) { // SRV16
        var msg = P.canYaz({ can: can, maxCan: maxCan, neden: neden }); // SRV16
        if (AG.gonder(msg)) { // SRV16
          K.canGiden = can; // SRV16
          K.canMaxGiden = maxCan; // SRV16
          K.canMs = simdi; // SRV16
          K.canZorla = false; // SRV16
        } // SRV16
      } // SRV16
    } // SRV16
  }; // SRV16

  var _eskiOlay = AG._olay; // SRV16
  AG._olay = function (e) { // SRV16
    if (typeof _eskiOlay === 'function') _eskiOlay(e); // SRV16
    var tur = e.tur, a = e.a, b = e.b; // SRV16
    if (tur === 2 && a === AG.kimlik) { // SRV16
      K.canZorla = true; // SRV16
    } else if (tur === 3 && a === AG.kimlik) { // SRV16
      if (typeof game !== 'undefined' && game.player && !game.player.dead) { // SRV16
        game.player.hp = 0; // SRV16
        if (typeof becomeSpectator === 'function') becomeSpectator(); // SRV16
      } // SRV16
    } else if (tur === 8 && a === AG.kimlik) { // SRV16
      if (typeof spawnHitParticles === 'function' && typeof game !== 'undefined' && game.player) { // SRV16
        spawnHitParticles(game.player.x, game.player.y); // SRV16
      } // SRV16
    } // SRV16
  }; // SRV16

  AG._bsaldiri = function (m) { // SRV16
    if (typeof magaraBireyselIc === 'function' && magaraBireyselIc()) return; // MGR8
    if (!m || !AG.hayaletEtkin()) return; // Claude: bağlantı dışında yerel boss'un vuruşlarını silmesin // SRV16
    if (typeof bossSaldiriIstemciUygula === 'function') { // SRV16
      var liste = m.liste || []; // SRV16
      var arr = []; // SRV16
      for (var i = 0; i < liste.length; i++) { // SRV16
        var e = liste[i]; // SRV16
        arr.push({ k: e.k, i: e.id, x: e.x, y: e.y, a: e.a, b: e.b, t: e.t, d: e.d, c: e.c }); // SRV16
      } // SRV16
      bossSaldiriIstemciUygula(arr); // SRV16
    } // SRV16
    var bossGhost = null; // SRV16
    K.hayaletler.forEach(function (g) { // SRV16
      if (g.isBoss) bossGhost = g; // SRV16
    }); // SRV16
    if (bossGhost && typeof bossSaldiriIstemciGhost === 'function') { // SRV16
      bossSaldiriIstemciGhost(bossGhost, { bk: m.bk, ba: Math.round(m.ba * 100) }); // SRV16
    } // SRV16
  }; // SRV16

  AG.bossSaldiriSunucuda = function () { // SRV16
    return AG.hayaletEtkin() && !!K.boss && K.boss.kimlik !== 0; // SRV16
  }; // SRV16

  var _eskiHosgeldin = AG._hosgeldin; // SRV16
  AG._hosgeldin = function (h) { // SRV16
    if (typeof _eskiHosgeldin === 'function') _eskiHosgeldin(h); // SRV16
    K.canGiden = -1; // SRV16
    K.canMaxGiden = -1; // SRV16
  }; // SRV16

  var _eskiKoptu = AG._koptu; // SRV16
  AG._koptu = function () { // SRV16
    if (typeof _eskiKoptu === 'function') _eskiKoptu(); // SRV16
    if (typeof bossSaldiriIstemciUygula === 'function') bossSaldiriIstemciUygula([]); // SRV16
    K.canGiden = -1; // SRV16
    K.canMaxGiden = -1; // SRV16
  }; // SRV16
})(); // SRV16

// AGP1 (11 Ara 2026, kullanıcı: "ping üstte bir yerde görünsün"): sunucuya bağlıyken üst bilgi şeridinde gecikme (ms) rozeti.
(function () {
  var AG = window.AgSunucu;
  if (!AG) return;
  function pingSinif(ms) {
    if (ms <= 80) return 'iyi';
    if (ms <= 160) return 'orta';
    return 'kotu';
  }
  function pingGoster() {
    var el = document.getElementById('ag-ping');
    if (!el) return;
    var goster = AG.durum === 'bagli' && AG.pingOrt > 0 && !(typeof agKesikMi === 'function' && agKesikMi()); // TTR4: kopukken eski ping görünmesin
    if (!goster) {
      if (!el.hidden) el.hidden = true;
      return;
    }
    var ms = Math.round(AG.pingOrt);
    var metin = '📶 ' + ms + ' ms';
    if (el.textContent !== metin) el.textContent = metin;
    var sinif = 'ag-ping ' + pingSinif(ms);
    if (el.className !== sinif) el.className = sinif;
    el.hidden = false;
    el.title = 'Sunucu gecikmesi';
  }
  setInterval(pingGoster, 1000);
  pingGoster();
  AG._pingSinif = pingSinif;
  AG._pingGoster = pingGoster;
})();

// YNO1 (19 Ara 2026, kullanıcı: "Oyunu yenilemezsek hayaletler çıkmıyor online oyunda"): yeni oyun için sunucuya yeniden bağlanırken
// önceki oyunun harita / yolculuk / hayalet durumu taşınmaz; bağlantı sayfa yenilenmiş gibi sıfırdan kurulur (harita yeniden ölçülür,
// yolculuk kurulumu yeniden yollanır, eski hayalet kimlikleri "ölü" sayılmaz).
(function () {
  'use strict';
  var AG = window.AgSunucu;
  if (!AG || !AG._k || typeof AG.basla !== 'function') return;
  var K = AG._k;
  AG.durumSifirla = function () {
    K.haritaIs = null; K.izgara = null; K.haritaRle = null; K.haritaKimlik = 0; K.sunucuHaritaKimlik = 0; K.haritaSeviye = -1;
    K.haritaImza = ''; K.haritaImzaZaman = -1e9; K.haritaGonderimMs = -1e9; K._sonWalls = null; K._sonWaters = null;
    K.yolDuzen = null; K.yolKurulum = 0; K.yolGonderildi = false; K.yolSayac = null; K.yolGorulen = null;
    K.oyunDurum = { bolum: 0, bayrak: 0 }; K.bolumZaman = -1e9;
    if (K.olenler && K.olenler.clear) K.olenler.clear();
    if (K.vurusKuyruk && K.vurusKuyruk.clear) K.vurusKuyruk.clear();
    if (K.hayaletler && K.hayaletler.clear) {
      if (K.hayaletler.size > 0 && typeof game !== 'undefined' && game && game.ghosts) game.ghosts = game.ghosts.filter(function (g) { return !g.sunucu; });
      K.hayaletler.clear();
    }
    K.deger = null; K.degerZaman = -1;
  };
  var eskiBasla = AG.basla;
  AG.basla = function (oda, uid) {
    if (K.calisiyor) AG.dur();
    try { AG.durumSifirla(); } catch (e) { AG.istatistik.sonHata = 'sifirla hata'; }
    return eskiBasla.call(this, oda, uid);
  };
})();
