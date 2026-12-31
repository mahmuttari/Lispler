// EMJ1: emojili kısa mesajlar (panel, baloncuk, ses, ağ değeri em, lobi/oyun alımı). Çalıştırma: node test/emj1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = process.env.WWW || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const sonuc = []; let hata = 0;
const sina = (ad, kosul, ek = '') => { if (kosul) sonuc.push('✓ ' + ad); else { hata++; sonuc.push('✗ ' + ad + ' ' + ek); } };
const EKRAN = process.env.EKRAN;
try {
  const p = await b.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: EKRAN ? 2 : 1 });
  const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  const r = await p.evaluate(async () => {
    const yazilan = [];
    rtdb.patch = async (yol, v) => { yazilan.push([yol, v]); return true; };
    save.playerName = 'Mahmut';
    audio.init();
    online.roomId = 'K7M2QX'; online.uid = 'ben';
    online.cachedRoom = { hostUid: 'ben', maxPlayers: 5, status: 'lobby', players: { ben: { name: 'Mahmut', charKey: Object.keys(CHARACTERS)[0] }, o: { name: 'Ayşe', charKey: Object.keys(CHARACTERS)[1], em: 50 } } };
    enterLobby(online.cachedRoom); showScreen('screen-lobby');
    const ilkBalon = document.querySelectorAll('.emoji-balon').length; // ilk görülen değer mesaj sayılmaz
    const serit = document.querySelectorAll('#lobi-mesajlar .emoji-cip').length; // LBO1: lobide 16 mesaj şeritte
    emojiPanelAc();
    const panel = document.getElementById('emoji-panel');
    const panelAcik = panel.classList.contains('acik'), secenek = panel.querySelectorAll('.emoji-sec').length;
    panel.querySelectorAll('.emoji-sec')[1].click();
    await new Promise((r) => setTimeout(r, 50));
    const panelKapandi = !panel.classList.contains('acik');
    const benBalon = document.querySelectorAll('.emoji-balon.ben').length;
    const ikinci = emojiGonder(3); // 1,5 sn dolmadan
    // öbür oyuncu yeni mesaj: em 50 → 2*16+4=36 (Süper değil; 36%16=4 → Hahaha)
    online.cachedRoom.players.o.em = 36; renderLobby();
    await new Promise((r) => setTimeout(r, 50));
    const balonlar = [...document.querySelectorAll('.emoji-balon')].map((x) => x.textContent);
    // oyunda alım: uzakOyunculariGuncelle
    uzakOyunculariGuncelle({ o: { name: 'Ayşe', charKey: Object.keys(CHARACTERS)[1], em: 3 * 16 + 3 } });
    const sonBalon = document.querySelector('#emoji-akis').lastChild.textContent;
    return { serit, sohbet: document.querySelectorAll('#lobi-sohbet p').length, ilkBalon, panelAcik, secenek, panelKapandi, benBalon, ikinci, yazilan, balonlar, sonBalon, ses: !!audio.ctx };
  });
  sina('ilk görülen değer mesaj sayılmaz', r.ilkBalon === 0, String(r.ilkBalon));
  sina('lobide 16 mesajlık şerit var, mesajlar yazılı kalır', r.serit === 16 && r.sohbet >= 2, `${r.serit} ${r.sohbet}`);
  sina('💬 paneli açılır, 10 mesaj', r.panelAcik && r.secenek === 10, `${r.panelAcik} ${r.secenek}`);
  sina('seçince panel kapanır, kendi baloncuğum çıkar', r.panelKapandi && r.benBalon === 1);
  sina('ağa em = sıra×16 + dizin yazıldı', r.yazilan.length === 1 && r.yazilan[0][0] === 'rooms/K7M2QX/players/ben' && r.yazilan[0][1].em % 16 === 1 && r.yazilan[0][1].em <= 64000, JSON.stringify(r.yazilan));
  sina('1,5 sn dolmadan ikinci mesaj gitmez', r.ikinci === false);
  sina('lobide öbür oyuncunun mesajı görünür', r.balonlar.some((x) => x.includes('Ayşe:') && x.includes('Hahaha')), JSON.stringify(r.balonlar));
  sina('oyunda öbür oyuncunun mesajı görünür', r.sonBalon.includes('Ayşe:') && r.sonBalon.includes('Süper'), r.sonBalon);
  sina('en çok 3 baloncuk', r.balonlar.length <= 3);
  const ilk = await p.evaluate(() => { // LBO1: kaydında henüz mesaj olmayan oyuncunun ilk mesajı kaybolmaz
    emojiUzakGeldi('yeni', 'Can', undefined); return [emojiUzakGeldi('yeni', 'Can', 16 * 9 + 14), document.querySelector('#emoji-akis').lastChild.textContent];
  });
  sina('oyuncunun ilk mesajı da görünür', ilk[0] === true && ilk[1].includes('Can:'), JSON.stringify(ilk));
  // ses: osilatör kuruluyor mu (ses bağlamı varsa)
  const ses = await p.evaluate(() => { audio.enabled = true; const a = emjSes(4); audio.enabled = false; const b2 = emjSes(4); return [a, b2]; });
  sina('ses çalar; ses kapalıyken çalmaz', ses[0] === true && ses[1] === false, JSON.stringify(ses));
  // reddedilen yazım 30 sn beklenir
  const red = await p.evaluate(async () => {
    let say = 0; rtdb.patch = async () => { say++; return false; };
    emjDurum.son = -1e9; emojiGonder(0); await new Promise((r) => setTimeout(r, 20));
    emjDurum.son = -1e9; emojiGonder(0); await new Promise((r) => setTimeout(r, 20));
    return say;
  });
  sina('kural yoksa (red) 30 sn yeniden denenmez', red === 1, String(red));
  if (EKRAN) {
    await p.evaluate(() => { emojiPanelAc(true); });
    await p.screenshot({ path: EKRAN + '/emj1-panel.png' });
    await p.evaluate(() => { emojiPanelAc(false); emjDurum.son = -1e9; emojiGonder(6); online.cachedRoom.players.o.em = 99 * 16 + 3; renderLobby(); });
    await p.waitForTimeout(500);
    await p.screenshot({ path: EKRAN + '/emj1-balon.png' });
  }
  sina('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuc.join('\n'));
console.log(hata ? `EMJ1: ${hata} hata` : `EMJ1: ${sonuc.length}/${sonuc.length} geçti`);
process.exit(hata ? 1 : 0);
