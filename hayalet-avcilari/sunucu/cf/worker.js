// SRV1: Cloudflare Workers + Durable Objects İSKELETİ. Oda mantığı sunucu/oda.js'tir (Node sunucusuyla aynı kod).
// YAYINLANMADI, `wrangler login` yapılmadı. Oda başına bir Durable Object (idFromName(oda kimliği)); WebSocket'ler DO'ya kabul edilir.
//   istemci: wss://<worker>/oda/ABCD
// Döngü: DO bellekte tuttuğu sürece (bağlı WebSocket varken) setInterval ile oda.ilerle(); alarm() boş/ölü odayı temizleyen sigortadır.
// Hibernation API KULLANILMAZ: 30 Hz simülasyon bellekte durmalıdır (uyuyan DO simülasyon koşturamaz).
import OdaModulu from '../oda.js';                 // CJS: varsayılan içe aktarma = module.exports (Node ESM ve esbuild'de aynı)
import Protokol from '../../www/cekirdek/protokol.js';
const { Oda } = OdaModulu;

export class OdaNesnesi {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.oda = null;
    this.baglantilar = new Map(); // oyuncu kimliği → WebSocket
  }

  _odaKur(kimlik) {
    const kendisi = this;
    this.oda = new Oda({
      kimlik,
      simdi: () => Date.now(),                 // Workers'ta Date.now() yalnız G/Ç sonrası ilerler; sınır zamanlayıcı içinde yeterli
      zamanlayici: { kur: (fn, ms) => setInterval(fn, ms), kaldir: (t) => clearInterval(t) },
      gonder: (id, u8) => { const ws = kendisi.baglantilar.get(id); if (ws) { try { ws.send(u8); } catch (_) { /* kapanmış */ } } },
      baglan: (id, ws) => kendisi.baglantilar.set(id, ws),
      kapaninca: () => { kendisi.oda = null; kendisi.state.storage.deleteAlarm(); }
    });
  }

  async fetch(istek) {
    if (istek.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket gerekli', { status: 426 });
    const kimlik = new URL(istek.url).pathname.replace(/^\/+/, '').replace(/^oda\//, '') || 'varsayilan';
    const cift = new WebSocketPair();
    const [istemci, sunucu] = Object.values(cift);
    sunucu.accept();                            // standart (hibernation'sız) kabul
    let oyuncu = null;
    sunucu.addEventListener('message', (e) => {
      const u8 = new Uint8Array(e.data);        // binaryType Workers'ta ArrayBuffer
      if (oyuncu === null) {
        if (Protokol.tur(u8) !== Protokol.TUR.KATIL) { sunucu.close(1008, 'KATIL bekleniyordu'); return; }
        if (!this.oda) this._odaKur(kimlik);
        const id = this.oda.katil(sunucu, Protokol.katilOku(u8), (kod) => { sunucu.send(Protokol.redYaz(kod)); sunucu.close(1008, 'red'); });
        if (id === null) { if (this.oda && this.oda.oyuncuSayisi() === 0) this.oda.kapat(); return; }
        oyuncu = id;
        this.state.storage.setAlarm(Date.now() + 60000); // sigorta: 60 sn sonra boş mu diye bak
        return;
      }
      this.oda.mesaj(oyuncu, u8);
    });
    const bitir = () => { if (oyuncu !== null && this.oda) { this.baglantilar.delete(oyuncu); this.oda.ayril(oyuncu); } oyuncu = null; };
    sunucu.addEventListener('close', bitir);
    sunucu.addEventListener('error', bitir);
    return new Response(null, { status: 101, webSocket: istemci });
  }

  // Sigorta: oda hâlâ varsa 60 sn'de bir yeniden kurulur; yoksa DO boşa düşer ve bellekten atılır.
  async alarm() {
    if (this.oda && this.oda.oyuncuSayisi() > 0) this.state.storage.setAlarm(Date.now() + 60000);
    else if (this.oda) this.oda.kapat();
  }
}

export default {
  async fetch(istek, env) {
    const url = new URL(istek.url);
    if (url.pathname === '/saglik') return new Response('ok');
    const kimlik = url.pathname.replace(/^\/+/, '').replace(/^oda\//, '') || 'varsayilan';
    const id = env.ODA.idFromName(kimlik);
    return env.ODA.get(id).fetch(istek);
  }
};
