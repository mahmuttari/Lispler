// SRV6: istemci ağ katmanı (sunucu otoriter oyuncu hareketi). YALNIZ `?sunucu=cf|ev|yerel|oto|wss://adres` bayrağıyla yüklenir
// (index.html yükleyicisi; bayraksızken bu dosya ve cekirdek/{rng,sabit-adim,protokol,dunya,aradeger}.js İNDİRİLMEZ).
// Lobi/eşleşme Firebase'de kalır; oda adı = Firebase oda kodu. Bu turda sunucudan gelen: oyuncu hareketi (yerel oyuncu tahmin +
// uzlaştırma, öteki oyuncular ara değerleme). Hayalet, mermi, hasar bugünkü yolda (Firebase / kurucu). Sunucuya ulaşılamazsa oyun
// kendi yürüme koduna ve Firebase konumlarına döner (AgSunucu.yuru → -1, uzakKonum → false).
// Üç bölüm (her biri kendi IIFE'si; ortak durum AgSunucu._k): A bağlantı (sunucu listesi, ping ile seçim, yeniden bağlanma, sürüm),
// C hareket (tahmin/uzlaştırma, dış yer değiştirme → ISINLA, uzak oyuncular), B harita (oyunun gerçek çarpışmasından hücre ızgarası).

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
    ev: '',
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
    if (sec === 'cf' || sec === 'ev' || sec === 'yerel') {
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
          kip: P.KIP.HAREKET,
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
              adaylar.sort(function (a, b) { return a.ping - b.ping; });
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
      try { AG._koptu(); } catch (err) { hataYaz('_koptu hata'); }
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

  AG.hareketEtkin = function () {
    return !!(AG.bagliMi() && K.tahmin && K.izgara);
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

  function imzaAl() {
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
    parcalar.push(g.kopruAcik ? JSON.stringify(g.kopruAcik) : '');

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

    // harita değişti: yenisi kurulana dek eski ızgarayla yürünmez (oyun kendi yürüme koduna döner; AgSunucu.yuru → -1)
    K.izgara = null; K.haritaRle = null; K.haritaKimlik = 0;
    K.haritaIs = {
      imza: imza,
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

  function surdur() {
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

    var collidesWallsFn = typeof collidesWalls === 'function' ? collidesWalls : null;
    var kopruYanEngelFn = typeof kopruYanEngel === 'function' ? kopruYanEngel : null;
    var kopruluSuCarparFn = typeof kopruluSuCarpar === 'function' ? kopruluSuCarpar : null;
    var collidesWatersFn = typeof collidesWaters === 'function' ? collidesWaters : null;

    while (by < blokSatir) {
      var x0 = bx * BLOK;
      var y0 = by * BLOK;
      var cx = x0 + BLOK * 0.5;
      var cy = y0 + BLOK * 0.5;

      var duvarVar = collidesWallsFn && collidesWallsFn(cx, cy, R);
      var suVar = collidesWatersFn ? collidesWatersFn(cx, cy, R) : kopruluSuCarparFn;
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

      if (duvarVar || suVar || yanVar) {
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
              veri[sy * sutun + sx] = v;
            }
          }
        } catch (e) {
          for (var sy = syBas; sy < syBit; sy++) {
            for (var sx = sxBas; sx < sxBit; sx++) {
              veri[sy * sutun + sx] = 1;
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

      if (performance.now() - baslaZaman >= 6) break;
    }

    is.ms += performance.now() - baslaZaman;

    if (by >= blokSatir) {
      K.izgara = D.izgaraOlustur(is.W, is.H, is.hucre, veri);
      K.haritaW = is.W;
      K.haritaH = is.H;
      K.haritaKimlik = P.izgaraOzet(is.W, is.H, is.hucre, veri);
      K.haritaRle = P.izgaraKodla(veri);

      if (!K.izgara) {
        K.haritaRle = null;
        K.haritaKimlik = 0;
      }

      K.haritaImza = is.imza;
      K.haritaMs = is.ms;
      K.haritaBlok = { toplam: is.blokToplam, ince: is.blokInce };
      K.haritaIs = null;
      K.haritaGonderimMs = -1e9;

      if (K.tahmin) {
        K.tahmin.engeller = K.izgara;
        K.tahmin.s.dunyaW = is.W;
        K.tahmin.s.dunyaH = is.H;
      }
    }
  }

  function gonderimDenetle(simdiMs) {
    if (!AG.bagliMi() || !K.haritaRle || K.haritaKimlik === K.sunucuHaritaKimlik) return;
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
    if (K.haritaIs) {
      surdur();
      return;
    }

    if (simdiMs - K.haritaImzaZaman >= 500) {
      K.haritaImzaZaman = simdiMs;
      var imza = imzaAl();
      if (imza !== '' && imza !== K.haritaImza) {
        baslat(imza);
      }
    }

    gonderimDenetle(simdiMs);
  };

  AG._haritaDurum = function (kimlik) {
    K.sunucuHaritaKimlik = kimlik >>> 0;
  };
})();
