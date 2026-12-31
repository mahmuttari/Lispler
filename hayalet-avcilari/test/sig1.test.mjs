// Hayalet Avcıları SIG1: ekranlar telefona sığar — Geri / Hazır / Başlat / Tamam gibi düğmeler kaydırmadan görünür ve tıklanır; yalnız uzun
// listeler (karakter, mağaza …) kendi kutusunda kayar. Telefon dikey ve yatay ölçülür.
// Kullanıcı (29 Aralık 2026): "Ekranları fitle kaydırarak geri hazır başlat tuşları aramayalım sadece sığmayan karakter mağaza vs sayfalarda kaydırma gereksin".
// Çalıştırma: node test/sig1.test.mjs   (Playwright + Chromium; PLAYWRIGHT_MODULE, CHROMIUM)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.m4a': 'audio/mp4' };
// SIG2 (30 Ara): Android tarayıcısında vh, çubuklar gizliyken ki boydur (görünen alandan ~112 px uzun). Playwright bunu taklit etmez:
// style.css sunulurken vh büyük boya çevrilir, dvh görünen alan olarak kalır. ust/alt: Play uygulamasındaki sistem çubuğu payı.
let kip = null;
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
  if (f.endsWith('style.css') && kip) return r.end(fs.readFileSync(f, 'utf8').replace(/([\d.]+)vh\b/g, (_, n) => (n * (kip.boy + kip.cubuk) / 100).toFixed(2) + 'px') + `\n:root{--ust:${kip.ust}px !important;--alt:${kip.alt}px !important}`);
  fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
const sina = (ad, ok, ek = '') => sonuclar.push(ok ? `✓ ${ad}` : `✗ ${ad} ${ek}`);

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
async function sayfa(dil, en, boy) {
  const p = await b.newPage({ viewport: { width: en, height: boy }, hasTouch: true, isMobile: true });
  p.on('pageerror', (e) => hatalar.push(`${dil}: ${e.message}`));
  await p.addInitScript((d) => { localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof showScreen === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = save.playerName || 'Deniz'; goToMenu(); });
  return p;
}

const lobi = (kisi, host, tur) => `(()=>{const K=Object.keys(CHARACTERS);const pl={ben:{name:'Mahmut',charKey:K[0],ready:true}};['Ayşe','Bora','Can','Deniz','Ece'].slice(0,${kisi}-1).forEach((a,i)=>pl['o'+i]={name:a,charKey:K[i+1],ready:true});
 online.uid='ben';online.roomId='ABC234';online.isHost=${host};online.cachedRoom={name:'Eğlenceli oda',hostUid:${host}?'ben':'o0',maxPlayers:6,status:'lobby',players:pl${tur ? ",tur:1,ulke:'JP',turUlke:'JP'" : ''}};enterLobby(online.cachedRoom);showScreen('screen-lobby');online.isHost=${host};renderLobby();})()`;
// [ad, açılış, kaydırmadan görünmesi gereken düğmeler, kaymaması gereken kutu]
const GERI = '.menu-content > .btn-geri', M = '.menu-content';
const EKRANLAR = [
  ['lobi (6 kişi, Host)', lobi(6, true), ['#lobby-ready-btn', '#lobby-start-btn', '#lobby-davet-btn', GERI], M],
  ['Dünya Turu lobisi', lobi(4, true, true), ['#lobby-ready-btn', '#lobby-start-btn', GERI], M],
  ['Oda Kur', 'openCreateRoom()', ['[onclick="submitCreateRoom()"]', GERI], M],
  ['Oda Kur (Dünya Turu)', "openCreateRoom();odaKipiSec('tur')", ['[onclick="submitCreateRoom()"]', GERI], M],
  ['Dünya Turu', 'openDunyaTuru()', ['#tur-basla', GERI], M],
  ['Dünya Turu pasaport', "openDunyaTuru();turSekmesi('pasaport')", ['#tur-basla', GERI], M],
  ['Oyun Bitti', "showScreen('screen-gameover');['btn-reklam-ikikat','btn-reklam-odul','btn-bulmaca-son'].forEach(i=>document.getElementById(i).style.display='')", ['#btn-tekrar', '[onclick="quitToMenu()"]'], '.modal-content'],
  ['Ses', 'openSoundSettings()', ['.modal-content > .btn-big:last-child', '#btn-dugmeler'], '.modal-content'],
  ['Dil', 'openLanguage()', ['.btn-geri'], '.modal-content'],
  ['İsim', 'openName(true)', ['.btn-big'], '.welcome-content'],
  ['Hesap', 'openAccount()', [GERI, '[onclick="restoreAccount()"]', '[onclick="kayitlariAc()"]'], M],
  ['Karakterler', 'openCharacters()', [GERI], M],
  ['Karakter ayrıntısı', 'openCharacters();karakterDetayAc(Object.keys(CHARACTERS)[3])', ['.char-eylem', '.char-detay-kapat, .char-detay-kart > button'], '.char-detay-kart'],
  ['Mağaza', 'openShop()', [GERI, '.shop-tabs .tab-btn:last-child'], M],
];
try {
  for (const [en, boy, cubuk = 0, ust = 0, alt = 0] of [[360, 607], [384, 696], [607, 360], [696, 384], [360, 610, 112], [412, 730, 112], [780, 320, 60], [360, 780, 0, 32, 48]]) {
    kip = cubuk || ust ? { boy, cubuk, ust, alt } : null; const ek = kip ? ` (çubuk ${cubuk}, pay ${ust}/${alt})` : '';
    const p = await sayfa('tr', en, boy);
    await p.evaluate(() => { save.para = 99999; save.zumrut = 999; });
    for (const [ad, ac, dugmeler, kutu] of EKRANLAR) {
      await p.evaluate(() => { document.getElementById('character-detail')?.classList.remove('open'); goToMenu(); });
      await p.evaluate(ac); await p.waitForTimeout(350);
      const bak = () => p.evaluate(([dugmeler, kutu]) => {
        const kok = document.querySelector('.char-detay.open') || [...document.querySelectorAll('.screen.active')].pop(), kotu = [];
        for (const s of dugmeler) { const g = kok.querySelector(s); if (!g) { kotu.push(s + ' yok'); continue; }
          const r = g.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (r.height < 28 || r.top < 0 || r.left < 0 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || !e || !(e === g || g.contains(e))) kotu.push(`${s} ${Math.round(r.top)}-${Math.round(r.bottom)}`); }
        const k = kok.querySelector(kutu); return { kok: kok.id, kotu, tasma: k ? k.scrollHeight - k.clientHeight : -1 };
      }, [dugmeler, kutu]);
      let o = await bak(); // açılış canlandırması (panel aşağıdan gelir) bitene dek en çok 2 sn bekle
      for (let i = 0; i < 10 && (o.kotu.length || o.tasma > 2); i++) { await p.waitForTimeout(200); o = await bak(); }
      sina(`${en}×${boy}${ek} ${ad}: düğmeler kaydırmadan görünür`, !o.kotu.length, JSON.stringify(o));
      sina(`${en}×${boy}${ek} ${ad}: ekran kaymaz`, o.tasma >= 0 && o.tasma <= 2, JSON.stringify(o));
    }
    // Kullanıcı (30 Ara, canlı): "Hiç tıklanamıyor başlaya" — uzun adlı ülke seçiliyken Başla'ya gerçekten dokunulur, oyun açılır
    {
      await p.evaluate(() => { document.getElementById('character-detail')?.classList.remove('open'); goToMenu(); turKaydi().acik = 46; openDunyaTuru(); }); await p.waitForTimeout(700);
      const r = await p.evaluate(() => { const r = document.getElementById('tur-basla').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await p.touchscreen.tap(...r); const acildi = await p.waitForFunction(() => document.getElementById('screen-game').classList.contains('active') && game.running, null, { timeout: 15000 }).then(() => true, () => false);
      sina(`${en}×${boy}${ek} Başla'ya dokununca Dünya Turu başlar (46. ülke açık)`, r[1] < boy && acildi);
      await p.evaluate(() => goToMenu());
    }
    // Listeler hâlâ kaydırılabilir
    await p.evaluate(() => { document.getElementById('character-detail')?.classList.remove('open'); openShop(); }); await p.waitForTimeout(250);
    sina(`${en}×${boy}${ek} mağaza listesi kendi içinde kayar`, await p.evaluate(() => { const l = document.querySelector('#screen-shop .shop-content'); l.scrollTop = 200; return l.scrollTop > 100; }));
    await p.close();
  }
} finally { await b.close(); sunucu.close(); }
sina('sayfa hatası yok', !hatalar.length, hatalar.join(' | '));
console.log(sonuclar.join('\n'));
const kotu = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - kotu}/${sonuclar.length} geçti`);
process.exit(kotu ? 1 : 0);
