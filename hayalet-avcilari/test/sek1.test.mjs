// Hayalet Avcıları SEK1: sıradan hayaletler güçlendikçe silüetleri de değişir (şekil 0 mevcut, s1 sivri, s2 pençeli); boy sabit (size 40).
// Şekil, zırh kademesinden türer (0-1 → şekil 0, 2-3 → s1, 4 → s2); ülke resimleri tembel yüklenir; resim yoksa bir alt şekle düşer.
// Çalıştırma: node test/sek1.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;

const SS = process.env.SEK1_EKRAN || '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/sek1';
fs.mkdirSync(SS, { recursive: true });
const sonuclar = [];
const hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof hayaletSekli === 'function' && typeof ulkeKodla === 'function');
  await p.evaluate(() => {
    window.__kur = (tur = null) => {
      if (game.running) endGame(false);
      online.mode = null;
      startGame(tur ? { tur: true, ulke: ulkeKodla(tur).sira } : undefined);
      game.paused = true; game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      game.player.invuln = 1e9; game.player.dead = false; game.player.dusus = null;
      game.level = tur ? ulkeKodla(tur).sira : 1; buildWalls(); buildWaters(); buildHazards();
      game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
      return game;
    };
    window.__bekle = async (k) => { for (let i = 0; i < 100; i++) { if (gorsel(k)) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
    window.__g = (m, ek = {}) => Object.assign({ x: 0, y: 0, r: 22, size: 40, hp: m, maxHp: m, speed: 50, __faz: 0.3, __dogus: -1e6 }, ek);
  });

  // 1) Listede 51 × 4 + 4 resim, dosyalar var, uzun kenar ≤ 160
  const liste = await p.evaluate(() => GORSEL_LISTESI);
  const kodlar = await p.evaluate(() => ULKELER.map((u) => u.kod.toLowerCase()));
  const beklenen = [];
  for (const k of kodlar) for (const t of ['normal', 'atici']) for (const s of ['s1', 's2']) beklenen.push(`hayalet-${t}-${k}-${s}`);
  for (const t of ['normal', 'atici']) for (const s of ['s1', 's2']) beklenen.push(`hayalet-${t}-${s}`);
  const eksik = beklenen.filter((k) => !liste[k] || !fs.existsSync(path.join(WWW, 'gorsel', `${k}.webp`)));
  ok(`51×4 + 4 = ${beklenen.length} şekil resmi listede ve diskte`, beklenen.length === 208 && eksik.length === 0, eksik.slice(0, 6).join(','));
  const buyuk = beklenen.filter((k) => liste[k] && Math.max(...liste[k]) > 160);
  ok('uzun kenar ≤ 160 px', buyuk.length === 0, buyuk.slice(0, 5).join(','));

  // 2) Klasik: bölüm 1 / 12 / 24 hayaletlerinde anahtar şekil 0 / s1 / s2; size sabit
  for (const k of ['hayalet-normal', 'hayalet-normal-s1', 'hayalet-normal-s2', 'hayalet-atici', 'hayalet-atici-s1', 'hayalet-atici-s2']) {
    ok(`klasik resim yüklü: ${k}`, await p.evaluate((k) => window.__bekle(k), k));
  }
  const bol = { 1: 'hayalet-normal', 12: 'hayalet-normal-s1', 24: 'hayalet-normal-s2' };
  for (const L of [1, 12, 24]) {
    const r = await p.evaluate((L) => {
      __kur(); game.level = L; game.ghosts = [];
      for (let i = 0; i < 12; i++) spawnGhost();
      const duz = game.ghosts.filter((g) => !g.isShooter);
      return { sizes: [...new Set(game.ghosts.map((g) => g.size))], anahtar: [...new Set(duz.map((g) => hayaletResmiAnahtari(g)))], atici: [...new Set(game.ghosts.filter((g) => g.isShooter).map((g) => hayaletResmiAnahtari(g)))] };
    }, L);
    ok(`bölüm ${L}: size sabit 40`, r.sizes.length === 1 && r.sizes[0] === 40, JSON.stringify(r));
    ok(`bölüm ${L}: anahtar ${bol[L]}`, r.anahtar.length === 1 && r.anahtar[0] === bol[L], JSON.stringify(r));
    ok(`bölüm ${L}: atıcı anahtarı ${bol[L].replace('normal', 'atici')} (varsa)`, r.atici.every((a) => a === bol[L].replace('normal', 'atici')), JSON.stringify(r));
  }
  const sek = await p.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8, 12].map((m) => hayaletSekli(__g(m))));
  ok('maxHp → şekil 0,0,0,1,1,1,1,2,2... (zırh 0-1 → 0, 2-3 → 1, 4 → 2)', JSON.stringify(sek) === '[0,0,0,1,1,1,1,2,2]', JSON.stringify(sek));

  // 3) Dünya Turu TR: hayalet-normal-tr-s2 (tembel yüklenir)
  await p.evaluate(() => __kur('TR'));
  ok('TR ülke şekil resimleri yüklenir', await p.evaluate(async () => (await window.__bekle('hayalet-normal-tr-s2')) && (await window.__bekle('hayalet-atici-tr-s1'))));
  const tr = await p.evaluate(() => ({ s0: hayaletResmiAnahtari(__g(1)), s1: hayaletResmiAnahtari(__g(5)), s2: hayaletResmiAnahtari(__g(9)), a2: hayaletResmiAnahtari(__g(9, { isShooter: true })) }));
  ok('Dünya Turu TR: hayalet-normal-tr / -tr-s1 / -tr-s2, atıcı -tr-s2', tr.s0 === 'hayalet-normal-tr' && tr.s1 === 'hayalet-normal-tr-s1' && tr.s2 === 'hayalet-normal-tr-s2' && tr.a2 === 'hayalet-atici-tr-s2', JSON.stringify(tr));
  const tembel = await p.evaluate(() => { const o = {}; for (const k of ['hayalet-normal-jp-s1', 'hayalet-atici-de-s2', 'hayalet-normal-s1']) o[k] = !!GORSEL[k]; return o; });
  ok('öbür ülkelerin şekil resimleri yüklenmez (tembel), klasik olanlar açılışta yüklü', !tembel['hayalet-normal-jp-s1'] && !tembel['hayalet-atici-de-s2'] && tembel['hayalet-normal-s1'], JSON.stringify(tembel));

  // 4) Klasikte ülke resmi yok: hayalet-normal-s2
  await p.evaluate(() => __kur());
  const kl = await p.evaluate(() => hayaletResmiAnahtari(__g(9)));
  ok('klasik: hayalet-normal-s2', kl === 'hayalet-normal-s2', kl);

  // 5) Resim silinince alt şekle, sonra mevcut resme düşer
  const dus = await p.evaluate(() => {
    __kur(); const yedek = { ...GORSEL };
    const a = hayaletResmiAnahtari(__g(9));
    delete GORSEL['hayalet-normal-s2']; const b1 = hayaletResmiAnahtari(__g(9));
    delete GORSEL['hayalet-normal-s1']; const c = hayaletResmiAnahtari(__g(9));
    const kaydet = GORSEL_LISTESI['hayalet-normal-s1']; delete GORSEL_LISTESI['hayalet-normal-s1'];
    Object.assign(GORSEL, yedek); const d = hayaletResmiAnahtari(__g(9)); // s2 var
    delete GORSEL['hayalet-normal-s2']; const e = hayaletResmiAnahtari(__g(9)); // s1 listede yok → mevcut resim
    GORSEL_LISTESI['hayalet-normal-s1'] = kaydet; Object.assign(GORSEL, yedek);
    let hata = null; try { const cv = document.createElement('canvas'); const x = cv.getContext('2d'); delete GORSEL['hayalet-normal-s2']; drawGhost(x, __g(9)); } catch (er) { hata = er.message; }
    Object.assign(GORSEL, yedek);
    return { a, b1, c, d, e, hata };
  });
  ok('s2 silinince s1, ikisi de silinince hayalet-normal', dus.a === 'hayalet-normal-s2' && dus.b1 === 'hayalet-normal-s1' && dus.c === 'hayalet-normal', JSON.stringify(dus));
  ok('listede olmayan şekil atlanır; çizim hatasız', dus.d === 'hayalet-normal-s2' && dus.e === 'hayalet-normal' && !dus.hata, JSON.stringify(dus));

  // 6) Mini, elit, boss, totem etkilenmez
  const dis = await p.evaluate(() => __kur() && ({
    mini: hayaletResmiAnahtari(__g(9, { fromBoss: true, size: 26 })), mini2: hayaletResmiAnahtari(__g(9, { size: 26 })),
    boss: hayaletResmiAnahtari(__g(9, { isBoss: true, size: 95 })),
    elit: hayaletResmiAnahtari(__g(9, { elit: 'kalkanli', size: 52 })), totem: hayaletSekli(__g(9, { elit: 'totem', size: 44 })),
  }));
  ok('mini → hayalet-mini, boss → hayalet-boss, elit şekil değil, totem şekil 0',
    dis.mini === 'hayalet-mini' && dis.mini2 === 'hayalet-mini' && dis.boss === 'hayalet-boss' && !/-s[12]$/.test(dis.elit) && dis.totem === 0, JSON.stringify(dis));

  // 7) Ölüm izi kademeyi taşır → şekli de taşır
  const olum = await p.evaluate(() => {
    __kur(); const g = __g(9, { x: 100, y: 100, id: 'z1' }); game.ghosts.push(g);
    let hata = null; try { killGhost(g, 0); } catch (e) { hata = e.message; }
    const iz = game.effects.find((e) => e.type === 'ghostFade');
    return { hata, anahtar: iz ? hayaletResmiAnahtari(iz) : null };
  });
  ok('ölüm izi aynı şekil resmini kullanır', !olum.hata && olum.anahtar === 'hayalet-normal-s2', JSON.stringify(olum));

  // 8) Math.random yok
  const kaynak = fs.readFileSync(path.join(WWW, 'gorsel.js'), 'utf8');
  const blok = kaynak.slice(kaynak.indexOf('function hayaletResmiAnahtari'), kaynak.indexOf('// drawGhost çağırır'));
  ok('şekil seçiminde Math.random yok', blok.length > 400 && !/Math\.random/.test(blok));

  // 9) Ekran görüntüleri 390 × 844: kademe 0-4 (maxHp 1, 2, 4, 6, 8), satırlar normal ve atıcı; zırhla birlikte
  for (const [ad, tur] of [['klasik', null], ['tr', 'TR'], ['ng', 'NG'], ['jp', 'JP']]) {
    await p.evaluate((t) => __kur(t), tur);
    if (tur) await p.evaluate(async (t) => { const k = t.toLowerCase(); for (const s of ['', '-s1', '-s2']) for (const u of ['normal', 'atici']) await window.__bekle(`hayalet-${u}-${k}${s}`); }, tur);
    else await p.evaluate(async () => { for (const s of ['', '-s1', '-s2']) for (const u of ['normal', 'atici']) await window.__bekle(`hayalet-${u}${s}`); });
    await p.evaluate(() => {
      const c = document.createElement('canvas'); c.id = 'sek-sahne'; c.width = 780; c.height = 560;
      c.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:280px;z-index:99999';
      document.body.appendChild(c);
      const x = c.getContext('2d'); x.scale(2, 2);
      x.fillStyle = '#3b5a3b'; x.fillRect(0, 0, 390, 280);
      [1, 2, 4, 6, 8].forEach((m, i) => {
        [[0, {}], [1, { isShooter: true }]].forEach(([sat, ek]) => {
          x.save(); x.translate(39 + i * 78, 70 + sat * 120); x.scale(1.7, 1.7);
          drawGhost(x, __g(m, ek));
          x.restore();
          x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.textAlign = 'center'; x.fillText(`k${zirhKademesi(__g(m, ek))} ${hayaletResmiAnahtari(__g(m, ek)).replace(/^hayalet-/, '')}`, 39 + i * 78, 125 + sat * 120);
        });
      });
    });
    await p.locator('#sek-sahne').screenshot({ path: `${SS}/kademe-${ad}.png` });
    await p.evaluate(() => document.getElementById('sek-sahne').remove());
  }
  ok('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
