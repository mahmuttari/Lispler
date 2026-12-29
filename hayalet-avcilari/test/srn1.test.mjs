// Hayalet Avcıları SRN1: sarnıç ve yeraltı şehri (www/magara-yapi.js). Yerleşimler 150 tohumda ulaşılır mı, iki örnek baştan sona oynanır mı.
// Çalıştırma: node test/srn1.test.mjs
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
const sonuclar = [], hatalar = [];
function ok(ad, kosul, ek = '') { sonuclar.push(`${kosul ? '✓' : '✗'} ${ad}${kosul ? '' : ' ' + ek}`); }
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'domcontentloaded', timeout: 200000 });
  await p.waitForFunction(() => typeof startGame === 'function' && window.MAGARA_TEST && typeof magaraYapiYerlesim === 'function', null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    window.__adim = (sn) => { game.paused = false; for (let t = 0; t < sn; t += 1 / 60) update(1 / 60, performance.now()); game.paused = true; };
    window.__git = (x, y) => { game.player.x = x; game.player.y = y; };
  });
  ok('resimler açılışta istenmez', await p.evaluate(() => !Object.keys(GORSEL).some((k) => /-(sarnic|yeralti)(-|$)/.test(k))));
  for (const tur of ['sarnic', 'yeralti']) {
    const y = await p.evaluate((tur)=>{ // çok tohumda: her oda, hazine ve dehliz avcı yarıçapıyla ulaşılır mı
  let kotu=[],n=0;
  for(let t=0;t<150;t++){ const rnd=(k)=>{let h=2166136261;for(const c of t+'|'+k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return (h>>>0)/4294967296;};
   const Y=magaraYapiYerlesim(tur,rnd),H=magaraHazineler(Y),S=magaraYapiSuslar(Y,tur,H),D=magaraDuvarlarIzgara(Y).concat(S.dikili.map(d=>d.duvar)),G=16,W=Math.floor(Y.W/G),B=Math.floor(Y.H/G),R=18,dolu=new Uint8Array(W*B);
   for(const d of D)for(let y=Math.max(0,Math.floor((d.y-R)/G));y<=Math.min(B-1,Math.ceil((d.y+d.h+R)/G));y++)for(let x=Math.max(0,Math.floor((d.x-R)/G));x<=Math.min(W-1,Math.ceil((d.x+d.w+R)/G));x++){const X=(x+.5)*G,Z=(y+.5)*G,dx=X-Math.max(d.x,Math.min(X,d.x+d.w)),dy=Z-Math.max(d.y,Math.min(Z,d.y+d.h));if(dx*dx+dy*dy<R*R)dolu[y*W+x]=1;}
   const i0=magaraOdaPx(Y,Y.odalar[0]),q=[Math.floor((i0.y+i0.h-40)/G)*W+Math.floor(i0.cx/G)],gor=new Uint8Array(W*B); if(dolu[q[0]])kotu.push([t,'tünel']); gor[q[0]]=1;
   for(let i=0;i<q.length;i++)for(const d of[1,-1,W,-W]){const n=q[i]+d;if(!dolu[n]&&!gor[n]){gor[n]=1;q.push(n);}}
   const ul=(x,y,r)=>{for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++)if(gor[(Math.floor(y/G)+a)*W+Math.floor(x/G)+c])return true;return false;};
   Y.odalar.forEach((o,i)=>{const m=magaraOdaPx(Y,o);if(!ul(m.cx,m.cy,2))kotu.push([t,'oda',i]);n++;});H.forEach((h,i)=>{if(!ul(h.x,h.y,1))kotu.push([t,'hazine',i]);});S.dehlizler.forEach((h,i)=>{if(!ul(h.x,h.y,2))kotu.push([t,'dehliz',i]);});
   if(S.dikili.some((d,i)=>S.dikili.some((e,j)=>j>i&&Math.hypot(d.x-e.x,d.y-e.y)<40)))kotu.push([t,'süs üst üste']);
  } return {oda:n,kotu:kotu.length,ilk:kotu.slice(0,6)};}, tur);
    ok(`${tur}: 150 kurulumda her oda, hazine ve kuyuya yürünür`, y.oda > 0 && y.kotu === 0, JSON.stringify(y));
    const a = await p.evaluate((tur) => {
      history.replaceState(null, '', '?yer=' + tur);
      if (game.running) endGame(false);
      online.mode = null; startGame({ tur: true }); game.paused = true; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; __adim(0.05);
      const a = MAGARA_TEST.durum().agiz, v = UlkeVerisi.TR;
      const kopru = a ? Math.min(...v.sinirX.map((x, i) => Math.hypot(x - a.x, (v.LAT0 - v.kopruLat[i]) * v.KY - a.y)).filter(Number.isFinite)) : 0;
      if (a) { __git(a.nokta.x, a.nokta.y); __adim(2.2); }
      return { ulke: turUlkesi().kod, tur: a && a.tur, kopru, ic: !!MAGARA_TEST.durum().ic };
    }, tur);
    ok(`${tur}: Türkiye'de ağzı var, bölge kapısından uzak, girilir`, a.ulke === 'TR' && a.tur === tur && a.kopru > 260 && a.ic, JSON.stringify(a));
    if (!a.ic) continue;
    const o = await p.evaluate(()=>{const S=MAGARA_TEST.durum(),ic=S.ic,Y=ic.Y;game.player.dead=false;let d=0;
  for(let tur=0;tur<4;tur++)for(let i=1;i<Y.odalar.length;i++){const R=magaraOdaPx(Y,Y.odalar[i]);game.player.hp=game.player.maxHp||99;game.player.invuln=99;__git(R.cx,R.cy);__adim(0.3);for(let k=0;k<6;k++){game.ghosts=[];__adim(k?2.6:0.1);if(!ic.dehlizler.some(q=>q.kalan>0&&q.oda===i))break;}d++;if(ic.temiz)break;}
  for(const h of ic.hazineler){__git(h.x,h.y);__adim(0.2);}
  const r={temiz:ic.temiz,kirik:ic.hazineler.filter(h=>h.kirik).length,sandik:!!ic.sandik,cikis:ic.cikisAcik};
  if(ic.sandik){__git(ic.sandik.x,ic.sandik.y+30);__adim(3);r.sandikAcik=!!ic.sandik.acik;r.cikis=ic.cikisAcik;}
  __git(ic.tunel.x,ic.tunel.y-200);__adim(0.3);__git(ic.tunel.x,ic.tunel.y);__adim(3);r.disarida=!MAGARA_TEST.durum().ic;r.W=game.worldW;r.bitti=MAGARA_TEST.durum().temiz;return r;});
    ok(`${tur}: temizlenir, hazineler kırılır, sandık açılır, dışarı çıkılır`, o.temiz && o.kirik === 4 && o.sandikAcik && o.disarida && o.bitti, JSON.stringify(o));
  }
  const sira = await p.evaluate(() => {
    history.replaceState(null, '', '?'); if (game.running) endGame(false); online.mode = null; startGame({ tur: true }); game.paused = true;
    const D = Date.now, gun = (n) => { Date.now = () => 864e5 * n + 5; return magaraYapiSec(); };
    const r = [gun(20000), gun(20001), gun(20002)]; online.mode = 'host'; r.push(gun(20001)); online.mode = null; Date.now = D; return r.join();
  });
  ok('tek kişilikte gün gün sırayla, çevrimiçi odada hep sarnıç', sira === 'sarnic,yeralti,sarnic,sarnic', sira);
  const eski = await p.evaluate(() => { endGame(false); startGame(); game.paused = true; game.level = 2; __adim(0.05); return MAGARA_TEST.durum().agiz && MAGARA_TEST.durum().agiz.tur; });
  ok('öteki bölümlerde eski mağara türleri', ['kristal', 'buz', 'lav', 'maden', 'orman'].includes(eski), String(eski));
  ok('sayfa hatası yok', !hatalar.length, hatalar.slice(0, 3).join(' | '));
} catch (e) { ok('sınama', false, String(e).slice(0, 400)); } finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
const iyi = sonuclar.filter((q) => q.startsWith('✓')).length;
console.log(`\nSRN1: ${iyi}/${sonuclar.length}`);
process.exit(iyi === sonuclar.length ? 0 : 1);
