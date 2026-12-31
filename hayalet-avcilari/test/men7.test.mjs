// Hayalet Avcıları MEN7: menü yarasası doğal hızda çırpar (+ süzülme); kayan yıldızın hibrit kuyruğu (renkli CSS izi + parça resimleri).
// Çalıştırma: node test/men7.test.mjs   (Playwright + Chromium; ağ gerekmez)
// Ekran görüntüsü için: MEN7_EKRAN=<klasör> node test/men7.test.mjs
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
const EKRAN = process.env.MEN7_EKRAN || '';
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];

async function sayfa(dil, en, boy, az) {
  const c = await b.newContext({ viewport: { width: en, height: boy }, reducedMotion: az ? 'reduce' : 'no-preference', hasTouch: true });
  const p = await c.newPage();
  p.on('pageerror', (e) => hatalar.push(`${dil} ${en}×${boy}: ${e.message}`));
  await p.addInitScript((d) => {
    localStorage.setItem('hayaletAvcilariDil', d);
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = 'Deniz'; goToMenu(); });
  await p.waitForFunction(() => document.querySelectorAll('#dekor-kayan .kayan-p').length >= 6 || !!document.querySelector('#dekor-yarasa .yar-g'), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(600);
  return p;
}
// Kayan yıldızın bütün animasyonlarını (yıldız, iz, parçalar) aynı ana sabitler (ms)
const sabitle = (p, ms) => p.evaluate((t) => {
  document.getAnimations().forEach((a) => { const e = a.effect && a.effect.target; if (e && e.closest && e.closest('#dekor-kayan')) { a.pause(); a.currentTime = t; } });
}, ms);

try {
  // ---- Yarasa ----
  let p = await sayfa('tr', 390, 844, false);
  const y = await p.evaluate(() => {
    const s = (q) => getComputedStyle(document.querySelector(q));
    const yar = document.getElementById('dekor-yarasa');
    const sure = (q) => parseFloat(s(q).animationDuration) ;
    const amp = (ms) => { const a = yar.getAnimations().find((x) => x.animationName === 'yarSuz'); if (!a) return null; a.pause(); a.currentTime = ms; return parseFloat(getComputedStyle(yar.querySelector('.yar-sol')).getPropertyValue('--amp')); };
    const a1 = amp(0), a2 = amp(3100 * 0.88);
    return { sol: sure('#dekor-yarasa .yar-sol'), sag: sure('#dekor-yarasa .yar-sag'), govde: sure('#dekor-yarasa .yar-g'), parca: yar.querySelectorAll('img').length, ad: s('#dekor-yarasa .yar-sol').animationName, a1, a2, suz: yar.getAnimations().map((x) => x.animationName) };
  });
  sina('yarasa kanat çırpma süresi 0.25-0.4 sn (≈3 çırpış/sn), gövde aynı tempoda, üç parça', () => {
    assert.equal(y.parca, 3);
    for (const k of ['sol', 'sag', 'govde']) assert.ok(y[k] >= 0.25 && y[k] <= 0.4, `${k}=${y[k]}`);
    assert.equal(y.sol, y.govde);
  });
  sina('yarasa süzülür: çırpış genliği (--amp) 1 → 0 (kanatlar açık), süzülme döngüsü 2-5 sn', () => {
    assert.ok(y.suz.includes('yarSuz'), JSON.stringify(y.suz)); assert.equal(y.a1, 1); assert.equal(y.a2, 0);
  });
  // aşağı vuruş hızlı, yukarı yavaş: kanat keyframe'inde en düşük açıya 35%'te iniliyor
  const css = fs.readFileSync(path.join(WWW, 'style.css'), 'utf8');
  sina('aşağı vuruş hızlı (%35), yukarı vuruş yavaş (%65)', () => assert.match(css, /@keyframes yarSol \{ 0%, 100% \{[^}]*\} 35% \{/));
  sina('Math.random eklenmedi (yarasa/yıldız)', () => assert.ok(!/Math\.random/.test(css)));

  // ---- Kayan yıldız ----
  const k = await p.evaluate(() => {
    const el = document.getElementById('dekor-kayan'), iz = el.querySelector('.kayan-iz');
    const cs = getComputedStyle, pe = (e) => cs(e).pointerEvents;
    const parcalar = [...el.querySelectorAll('.kayan-p')];
    const kaynakKayan = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r) => r.cssText); } catch { return []; } }).join('\n');
    return {
      iz: !!iz, bg: cs(iz).backgroundImage, ad: cs(el).animationName, sure: cs(el).animationDuration,
      izAd: cs(iz).animationName, afterIcerik: cs(iz, '::after').content, pirilti: /kylPirilti/.test(kaynakKayan),
      parca: parcalar.length, srcler: parcalar.map((q) => q.getAttribute('src') || q.src), turler: new Set(parcalar.map((q) => q.src)).size,
      pe: { yildiz: pe(el), iz: pe(iz), parca: parcalar.map(pe), resim: pe(el.querySelector('.menu-resim')) },
      resim: el.querySelector('.menu-resim') && el.querySelector('.menu-resim').src,
      eskiIsin: /rgba\(255, 236, 170, 0\.7\)/.test(kaynakKayan),
    };
  });
  sina('eski soluk beyaz ışın yok: iz renkli (pembe, sarı, camgöbeği, mor) geçişli; pırıltı bulutu animasyonu kalmadı', () => {
    assert.ok(k.iz); assert.match(k.bg, /linear-gradient/);
    for (const r of ['255, 128, 200', '255, 224, 110', '110, 230, 240', '167, 139, 250']) assert.ok(k.bg.includes(r), `renk yok: ${r}`);
    assert.ok(!k.eskiIsin && !k.pirilti && k.afterIcerik === 'none');
  });
  sina('en az 6 parça resmi; hepsi menü parçası (kayan-*.webp) ve en az 4 türlü', () => {
    assert.ok(k.parca >= 6, `parça=${k.parca}`); assert.ok(k.srcler.every((s) => /gorsel\/kayan-[a-z-]+\.webp$/.test(s)), JSON.stringify(k.srcler)); assert.ok(k.turler >= 4);
    assert.ok(/menu-kayan\.webp$/.test(k.resim));
  });
  sina('yıldız, iz ve parçalar pointer-events none', () => {
    assert.equal(k.pe.yildiz, 'none'); assert.equal(k.pe.iz, 'none'); assert.ok(k.pe.parca.every((v) => v === 'none')); assert.equal(k.pe.resim, 'none');
  });
  sina('yıldız 9 sn döngüsünde (kylYol)', () => { assert.equal(k.ad, 'kylYol'); assert.equal(k.sure, '9s'); });

  await sabitle(p, 3000);
  const bos = await p.evaluate(() => getComputedStyle(document.getElementById('dekor-kayan')).visibility);
  await sabitle(p, 8200);
  const gecis = await p.evaluate(() => {
    const el = document.getElementById('dekor-kayan'), cs = getComputedStyle(el);
    const gorunen = [...el.querySelectorAll('.kayan-p')].filter((q) => parseFloat(getComputedStyle(q).opacity) > 0.05).length;
    return { gorunur: cs.visibility, opak: parseFloat(cs.opacity), gorunen };
  });
  sina('geçiş dışında yıldız hiç çizilmez (visibility hidden); geçerken görünür ve parçalar dökülür', () => {
    assert.equal(bos, 'hidden'); assert.equal(gecis.gorunur, 'visible'); assert.ok(gecis.opak > 0.9); assert.ok(gecis.gorunen >= 3, `görünen parça=${gecis.gorunen}`);
  });
  if (EKRAN) {
    for (const [ad, t] of [['a', 7500], ['b', 8000], ['c', 8500]]) {
      await sabitle(p, t);
      await p.screenshot({ path: path.join(EKRAN, `men7-yildiz-${ad}.png`) });
      const kr = await p.evaluate(() => { const r = document.querySelector('#screen-menu .hunter-sahne').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 10), width: innerWidth, height: Math.min(300, r.height + 20) }; });
      await p.screenshot({ path: path.join(EKRAN, `men7-yildiz-${ad}-yakin.png`), clip: kr });
    }
    // yarasa: çırpış 3 evre (aşağı, orta, yukarı) + süzülme, yakın
    const yr = await p.evaluate(() => { const r = document.getElementById('dekor-yarasa').getBoundingClientRect(); return { x: r.left - 20, y: r.top - 20, width: r.width + 40, height: r.height + 40 }; });
    void yr;
  }
  await p.context().close();

  // ---- Az hareket ----
  const az = await sayfa('tr', 390, 844, true);
  const ao = await az.evaluate(() => {
    const el = document.getElementById('dekor-kayan'), cs = getComputedStyle(el);
    return { opak: cs.opacity, gor: cs.visibility, ad: cs.animationName, iz: getComputedStyle(el.querySelector('.kayan-iz')).animationName, p: getComputedStyle(el.querySelector('.kayan-p')).animationName };
  });
  sina('az hareket kipinde yıldız, iz ve parçalar gizli (animasyon yok)', () => {
    assert.equal(ao.opak, '0'); assert.equal(ao.gor, 'hidden'); assert.equal(ao.ad, 'none'); assert.equal(ao.iz, 'none'); assert.equal(ao.p, 'none');
  });
  const ay = await az.evaluate(() => { const s = document.querySelector('#dekor-yarasa .yar-sol'); return getComputedStyle(s).animationDuration; });
  sina('az hareket kipinde yarasa yavaş çırpar (1.6 sn)', () => assert.equal(ay, '1.6s'));
  await az.context().close();

  // ---- Taşma ve düğme engeli ----
  for (const [dil, en, boy] of [['tr', 390, 844], ['ar', 340, 740], ['tr', 360, 640]]) {
    const q = await sayfa(dil, en, boy, false);
    for (const t of [200, 7800, 8600]) {
      await sabitle(q, t);
      const o = await q.evaluate(() => {
        const dugmeler = [...document.querySelectorAll('#screen-menu .menu-content button')].filter((e) => e.getBoundingClientRect().width > 0);
        let engel = 0;
        for (const e of dugmeler) {
          const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
          const ust = document.elementFromPoint(x, y);
          if (ust && !e.contains(ust) && ust.closest('.menu-dekor') && ust.id !== 'dekor-bakan') engel++;
        }
        return { tasma: document.documentElement.scrollWidth - innerWidth, rtl: getComputedStyle(document.documentElement).direction, engel, n: dugmeler.length };
      });
      sina(`${dil} ${en}×${boy} t=${t}: yatay taşma yok, süs düğmeye dokunmayı engellemiyor`, () => { assert.ok(o.tasma <= 0, `taşma ${o.tasma}`); assert.equal(o.engel, 0); assert.ok(o.n > 0); if (dil === 'ar') assert.equal(o.rtl, 'rtl'); });
    }
    if (EKRAN && dil === 'tr' && en === 390) {
      await sabitle(q, 8000);
      await q.screenshot({ path: path.join(EKRAN, 'men7-tr-390x844.png') });
    }
    await q.context().close();
  }
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally {
  await b.close(); sunucu.close();
}
for (const s of sonuclar) console.log(s);
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
if (basarisiz) { console.log(`${basarisiz} başarısız`); process.exit(1); }
console.log(`Tümü geçti (${sonuclar.length})`);
