// SRV1: Cloudflare Workers + Durable Objects. Oda mantığı sunucu/oda.js'tir (Node sunucusuyla aynı kod).
// 8 Aralık 2026: DENEME olarak yayınlandı (hayalet-avcilari-oda.<hesap>.workers.dev); oyuna BAĞLI DEĞİL.
// Oda başına bir Durable Object (idFromName(oda adı)); WebSocket'ler DO'ya kabul edilir.
//   istemci: wss://<worker>/oda/ABCD      deneme sayfası: https://<worker>/?oda=ABCD (durağan dosyalar: genel-hazirla.mjs → genel/)
// Döngü: DO bellekte tuttuğu sürece (bağlı WebSocket varken) setInterval ile oda.ilerle(); sigortalar 5 sn'lik denetimle, alarm yedek.
// Hibernation API KULLANILMAZ: 30 Hz simülasyon bellekte durmalıdır (uyuyan DO simülasyon koşturamaz).
// Masraf sigortaları (herkese açık uç; Workers Paid'de süre faturası işler): oda en çok ODA_EN_UZUN_MS açık kalır, BOSTA_ATMA_MS boyunca
// ileti göndermeyen bağlantı kapatılır, oda adı sınırlı, Origin başlığı varsa yalnız oyunun sitesi / bu Worker / yerel geliştirme kabul edilir.
import OdaModulu from '../oda.js';                 // CJS: varsayılan içe aktarma = module.exports (Node ESM ve esbuild'de aynı)
import Protokol from '../../www/cekirdek/protokol.js';
const { Oda } = OdaModulu;

const ODA_EN_UZUN_MS = 6 * 60 * 60 * 1000; // GZD1: 30 dk idi; süre odanın kuruluşundan sayıldığı için uzun oyun (Dünya Turu) ortasında herkes atılıyordu
const BOSTA_ATMA_MS = 60 * 1000;     // ek sigorta; oda.js sessiz oyuncuyu zaten 10 sn'de çıkarır (cikinca → bağlantı kapanır)
const KATIL_BEKLE_MS = 10 * 1000;
// Yerel denemede kısaltılabilir: wrangler dev --var BOSTA_ATMA_SN:5 --var ODA_EN_UZUN_SN:20 (yayında değişken yok → varsayılanlar)
function sinirlar(env) {
  const b = Number(env && env.BOSTA_ATMA_SN), u = Number(env && env.ODA_EN_UZUN_SN);
  const bosta = b > 0 ? b * 1000 : BOSTA_ATMA_MS, enUzun = u > 0 ? u * 1000 : ODA_EN_UZUN_MS;
  return { bosta, enUzun, aralik: Math.min(60000, bosta) };
}
const ODA_ADI = /^[A-Za-z0-9_-]{1,32}$/;
const IZINLI_KOKEN = /^(https:\/\/(www\.)?oyundar\.net|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

export class OdaNesnesi {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.oda = null;
    this.baslangic = 0;
    this.baglantilar = new Map(); // oyuncu kimliği → WebSocket
    this.izle = new Map();        // WebSocket → { id, t (son ileti) }
  }

  _odaKur(kimlik) {
    const kendisi = this;
    this.baslangic = Date.now();
    // Sigorta denetimi oda açıkken 5 sn'de bir kendi zamanlayıcısıyla (alarm yalnız yedek: yerel denemede 60 sn'lik alarm tetiklenmedi)
    this.denetim = setInterval(() => this._sigorta(), 5000);
    this.oda = new Oda({
      kimlik,
      simdi: () => Date.now(),                 // Workers'ta Date.now() yalnız G/Ç sonrası ilerler; sınır zamanlayıcı içinde yeterli
      zamanlayici: { kur: (fn, ms) => setInterval(fn, ms), kaldir: (t) => clearInterval(t) },
      gonder: (id, u8) => { const ws = kendisi.baglantilar.get(id); if (ws) { try { ws.send(u8); } catch (_) { /* kapanmış */ } } },
      baglan: (id, ws) => kendisi.baglantilar.set(id, ws),
      // Oda oyuncuyu çıkardı (10 sn sessizlik, AYRIL ya da sigorta): bağlantı kapatılır; açık kalan bağlantı DO'yu bellekte tutar
      cikinca: (id) => {
        const ws = kendisi.baglantilar.get(id);
        kendisi.baglantilar.delete(id);
        if (ws) { kendisi.izle.delete(ws); try { ws.close(4001, 'odadan cikti'); } catch (_) { /* kapalı */ } }
      },
      kapaninca: () => {
        clearInterval(kendisi.denetim);
        for (const ws of kendisi.izle.keys()) { try { ws.close(4002, 'oda kapandi'); } catch (_) { /* kapalı */ } }
        kendisi.oda = null; kendisi.izle.clear(); kendisi.baglantilar.clear(); kendisi.state.storage.deleteAlarm();
      }
    });
  }

  // Bağlantıyı odadan çıkar (kapanış olayı ya da sigorta; ikinci çağrı etkisizdir)
  _cikar(ws) {
    const k = this.izle.get(ws);
    if (!k) return;
    this.izle.delete(ws);
    this.baglantilar.delete(k.id);
    if (this.oda) this.oda.ayril(k.id);
  }

  async fetch(istek) {
    if (istek.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket gerekli', { status: 426 });
    const kimlik = decodeURIComponent(new URL(istek.url).pathname.replace(/^\/oda\//, ''));
    const cift = new WebSocketPair();
    const [istemci, sunucu] = Object.values(cift);
    sunucu.accept();                            // standart (hibernation'sız) kabul
    // KATIL gelmeyen bağlantı 10 sn'de kapatılır (odaya girmeden açık kalan bağlantı da DO'yu bellekte tutar)
    const katilBekle = setTimeout(() => { if (!this.izle.has(sunucu)) { try { sunucu.close(4003, 'katil gelmedi'); } catch (_) { /* kapalı */ } } }, KATIL_BEKLE_MS);
    sunucu.addEventListener('message', (e) => {
      if (typeof e.data === 'string') return;   // protokol yalnız ikili
      const u8 = new Uint8Array(e.data);        // binaryType Workers'ta ArrayBuffer
      const k = this.izle.get(sunucu);
      if (!k) {
        if (Protokol.tur(u8) !== Protokol.TUR.KATIL) { sunucu.close(1008, 'KATIL bekleniyordu'); return; }
        if (!this.oda) this._odaKur(kimlik);
        const id = this.oda.katil(sunucu, Protokol.katilOku(u8), (kod) => { sunucu.send(Protokol.redYaz(kod)); sunucu.close(1008, 'red'); });
        if (id === null) { if (this.oda && this.oda.oyuncuSayisi() === 0) this.oda.kapat(); return; }
        clearTimeout(katilBekle);
        this.izle.set(sunucu, { id, t: Date.now() });
        this.state.storage.setAlarm(Date.now() + sinirlar(this.env).aralik); // sigorta: en geç 60 sn'de bir bak
        return;
      }
      k.t = Date.now();
      if (this.oda) this.oda.mesaj(k.id, u8);
    });
    const bitir = () => this._cikar(sunucu);
    sunucu.addEventListener('close', bitir);
    sunucu.addEventListener('error', bitir);
    return new Response(null, { status: 101, webSocket: istemci });
  }

  // Sigorta: süresi dolan odayı ve boşta kalan bağlantıları kapatır; oyuncu kalmadıysa oda kapanır (bellekten düşer).
  _sigorta() {
    if (!this.oda) return;
    const S = sinirlar(this.env), simdi = Date.now(), sureDoldu = simdi - this.baslangic >= S.enUzun;
    for (const [ws, k] of [...this.izle]) {
      if (sureDoldu || simdi - k.t >= S.bosta) {
        console.log('sigorta: baglanti kapatildi (' + (sureDoldu ? 'oda suresi doldu' : 'bosta') + ')');
        try { ws.close(4000, sureDoldu ? 'oda suresi doldu' : 'bosta'); } catch (_) { /* kapalı */ }
        this._cikar(ws);
      }
    }
    if (this.oda && this.oda.oyuncuSayisi() === 0) this.oda.kapat();
  }

  async alarm() {
    this._sigorta();
    if (this.oda) this.state.storage.setAlarm(Date.now() + sinirlar(this.env).aralik);
  }
}

export default {
  async fetch(istek, env) {
    const url = new URL(istek.url);
    if (url.pathname === '/saglik') return new Response('ok');
    if (!url.pathname.startsWith('/oda/')) return new Response('Bulunamadi', { status: 404 }); // deneme sayfası durağan dosyalardan gelir
    let kimlik = '';
    try { kimlik = decodeURIComponent(url.pathname.slice(5)); } catch (_) { /* bozuk kodlama */ }
    if (!ODA_ADI.test(kimlik)) return new Response('Gecersiz oda adi', { status: 400 });
    const koken = istek.headers.get('Origin');
    if (koken && koken !== url.origin && !IZINLI_KOKEN.test(koken)) return new Response('Koken izinli degil', { status: 403 });
    if (istek.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket gerekli', { status: 426 });
    return env.ODA.get(env.ODA.idFromName(kimlik)).fetch(istek);
  }
};
