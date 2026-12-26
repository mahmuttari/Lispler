// Hayalet Avcıları: GPU2 — zemin parça önbelleği dünya boyunca birikmez. Telefonda bölge 3'ten sonra (x > 3000) başlayan
// 70-90 ms'lik GPU takılmasının nedeni tuval belleğinin yürüdükçe artmasıydı (zemin parçaları: 6 → 28 adet, 24 → 112 MB;
// çözünürlük kademesi inince eski ölçeğin parçaları da kalıyordu). Bu sınama boyama süresini değil BELLEĞİ ölçer (yazılım
// boyayan sınama makinesinde süre gürültülüdür, tuval belleği ise burada da sayılabilir):
//  - klasik oyunda x = 1200 → 3200 → 5000 → 6500 → 3200 → 500 gezilirken zemin parçası sayısı ve baytı sabit sınırı aşmaz;
//  - önbellekteki her parça görünüm + 1 parça halkasının içinde ve geçerli ölçektedir; görünür parçalar geri dönüşte yeniden kurulur;
//  - çözünürlük kademesi inince eski ölçeğin parçaları bırakılır (tuvalleri boyut 0);
//  - zemin parçası + engel resimleri + avcı önbelleği toplamı uzak bölgede de sınır altındadır;
//  - Dünya Turu'nda da aynı sınır geçerlidir.
// Çalıştırma: node test/gpu2.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}
const MB = 1024 * 1024;

const tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await tarayici.newPage({ viewport: { width: 384, height: 711 }, deviceScaleFactor: 2.8125 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof zeminParcaOzet === 'function' && typeof cozKarar === 'function');
  await p.waitForTimeout(1500);

  // Sayfa içi ölçüm: oyuncuyu ışınlar, parçalar kurulsun diye bekler, önbelleğin durumunu döndürür
  const gez = (baslat, xs) => p.evaluate(async ([baslat, xs]) => {
    online.mode = null; startGame(baslat || undefined);
    await new Promise((r) => setTimeout(r, 2500));
    const PARCA = 512, out = [];
    for (const x of xs) {
      game.player.x = x; game.player.y = game.worldH / 2; game.player.invuln = 1e9; game.player.dead = false; game.player.hp = game.player.maxHp || 3;
      await new Promise((r) => setTimeout(r, 1600));
      game.player.x = x; game.player.y = game.worldH / 2;
      await new Promise((r) => setTimeout(r, 400));
      const cam = game.camera, s = engelOlcegi();
      const x0 = Math.floor(cam.x / PARCA), x1 = Math.floor((cam.x + game.W) / PARCA), y0 = Math.floor(cam.y / PARCA), y1 = Math.floor((cam.y + game.H) / PARCA);
      const anahtarlar = [...game._zeminParcalari.keys()], dis = [], eskiOlcek = [];
      for (const k of anahtarlar) {
        const [cx, cy, ks] = k.split('|').map(Number);
        if (ks !== s) eskiOlcek.push(k);
        else if (cx < x0 - 1 || cx > x1 + 1 || cy < y0 - 1 || cy > y1 + 1) dis.push(k);
      }
      const gorunurEksik = []; // görünür hücrelerden anahtarı hiç olmayan (kurulmamış)
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (!game._zeminParcalari.has(cx + '|' + cy + '|' + s)) gorunurEksik.push(cx + '|' + cy);
      const z = zeminParcaOzet();
      let engel = 0; for (const l of [game.walls, game.waters, game.spikes, game.lavas]) for (const o of l) if (o._resim && o._resim.c) engel += o._resim.c.width * o._resim.c.height * 4;
      const uc = (window.UcAvci && UcAvci._sayac) ? UcAvci._sayac().onbellekBayt : 0;
      let hata = ''; try { render(); } catch (e) { hata = e.message; }
      out.push({ x, parca: z.adet, bayt: z.bayt, dis, eskiOlcek, gorunurEksik, toplam: z.bayt + engel + uc, hata, atilan: zeminKatmaniSayac().atilan });
    }
    return out;
  }, [baslat, xs]);

  // ---- 1) Klasik oyun: yürüdükçe parça belleği birikmez ----
  const klasik = await gez(null, [1200, 3200, 5000, 6500, 3200, 500]);
  console.log(JSON.stringify(klasik.map((k) => ({ x: k.x, parca: k.parca, MB: +(k.bayt / MB).toFixed(1), toplam: +(k.toplam / MB).toFixed(1), atilan: k.atilan }))));
  for (const k of klasik) {
    // KMR1/KMR2: görüş 1050 birime açıldı: telefonda halka 12 → en çok 14 parça (+%10 bellek), bütçeler buna göre
    sina(`klasik x=${k.x}: zemin parçası ≤ 14 adet / 57 MB (${k.parca} adet, ${(k.bayt / MB).toFixed(1)} MB; önceden 28 adet, 112 MB'a çıkıyordu)`, () => {
      assert.ok(k.parca >= 1, 'hiç parça kurulmadı'); assert.ok(k.parca <= 14, `${k.parca} parça`); assert.ok(k.bayt <= 57 * MB, `${(k.bayt / MB).toFixed(1)} MB`);
    });
    sina(`klasik x=${k.x}: önbellekte görünüm halkası dışı ya da eski ölçekte parça yok`, () => {
      assert.deepEqual(k.dis, []); assert.deepEqual(k.eskiOlcek, []);
    });
    sina(`klasik x=${k.x}: görünür parçalar (geri dönüşte de) yeniden kurulmuş, çizim hatasız`, () => {
      assert.deepEqual(k.gorunurEksik, []); assert.equal(k.hata, '');
    });
    sina(`klasik x=${k.x}: zemin parçası + engel resimleri + avcı önbelleği ≤ 110 MB (${(k.toplam / MB).toFixed(1)} MB)`, () => assert.ok(k.toplam <= 110 * MB, `${(k.toplam / MB).toFixed(1)} MB`));
  }
  sina('uzak bölge (x=6500) bellek yakın bölgeden (x=1200) en çok 2 parça (8,4 MB) fazla; yürümekle birikmiyor', () => {
    const a = klasik.find((k) => k.x === 1200), b = klasik.find((k) => k.x === 6500);
    assert.ok(b.bayt <= a.bayt + 2 * 4 * MB + 1, `${(b.bayt / MB).toFixed(1)} MB, başlangıç ${(a.bayt / MB).toFixed(1)} MB`);
  });
  sina('gezerken eski parçalar bırakıldı (atılan sayacı arttı)', () => assert.ok(klasik[klasik.length - 1].atilan >= 6, `atılan ${klasik[klasik.length - 1].atilan}`));

  // ---- 2) Çözünürlük kademesi inince eski ölçeğin parçaları bırakılır ----
  const olcek = await p.evaluate(async () => {
    online.mode = null; startGame();
    await new Promise((r) => setTimeout(r, 2000));
    game.player.x = 3200; game.player.y = game.worldH / 2; game.player.invuln = 1e9;
    await new Promise((r) => setTimeout(r, 1500));
    const eski = [...game._zeminParcalari.values()].filter((v) => v && v.width);
    const s0 = engelOlcegi(), bayt0 = zeminParcaOzet().bayt;
    COZ.kat = 0.75; resizeCanvas();
    await new Promise((r) => setTimeout(r, 1800));
    game.player.x = 3200;
    await new Promise((r) => setTimeout(r, 600));
    const s1 = engelOlcegi(), anahtarlar = [...game._zeminParcalari.keys()];
    const ozet = zeminParcaOzet();
    const out = { s0, s1, eskiSay: eski.length, eskiAnahtar: anahtarlar.filter((k) => +k.split('|')[2] !== s1).length, eskiDolu: eski.filter((c) => c.width > 0).length, bayt0, bayt1: ozet.bayt, adet1: ozet.adet, hata: '' };
    try { render(); render(); } catch (e) { out.hata = e.message; }
    COZ.kat = 1; endGame(false);
    return out;
  });
  console.log(JSON.stringify(olcek));
  sina('kademe inince önbellekte eski ölçeğin anahtarı kalmaz, eski parçaların tuvali boş (boyut 0)', () => {
    assert.ok(olcek.eskiSay >= 2, 'ölçülecek eski parça yok'); assert.ok(olcek.s1 < olcek.s0, `ölçek ${olcek.s0} → ${olcek.s1}`);
    assert.equal(olcek.eskiAnahtar, 0, `${olcek.eskiAnahtar} eski ölçek anahtarı`); assert.equal(olcek.eskiDolu, 0, `${olcek.eskiDolu} eski parça hâlâ dolu`);
  });
  sina('kademe inince parça belleği düşer ve çizim hatasız', () => {
    assert.ok(olcek.adet1 >= 1 && olcek.adet1 <= 14); assert.ok(olcek.bayt1 < olcek.bayt0, `${olcek.bayt0} → ${olcek.bayt1}`); assert.equal(olcek.hata, '');
  });

  // ---- 3) Dünya Turu: aynı sınır ----
  const tur = await gez({ tur: true, ulke: 1 }, [1200, 5000, 6500]);
  console.log(JSON.stringify(tur.map((k) => ({ x: k.x, parca: k.parca, MB: +(k.bayt / MB).toFixed(1) }))));
  for (const k of tur) {
    sina(`Dünya Turu x=${k.x}: zemin parçası ≤ 14 adet / 57 MB (${k.parca} adet), halka dışı ve eski ölçek yok, çizim hatasız`, () => {
      assert.ok(k.parca <= 14 && k.bayt <= 57 * MB); assert.deepEqual(k.dis, []); assert.deepEqual(k.eskiOlcek, []); assert.equal(k.hata, '');
    });
  }
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await tarayici.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
