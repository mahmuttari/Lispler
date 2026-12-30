// Hayalet Avcıları OLY5: ülke olayları iki kişilik Dünya Turu odasında. Java ve Firebase emülatörü gerekmez: oda verisi bu dosyadaki
// bellek içi taklitte durur (dışarıya hiçbir bağlantı açılmaz). Güvenlik kurallarını SINAMAZ; onlar cevrimici.test.mjs'nin işi.
// Çalıştırma: PLAYWRIGHT_MODULE=... KANAL=msedge node test/ulke-olay-oda.test.mjs [KOD ...]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const b = await chromium.launch({ ...(process.env.KANAL ? { channel: process.env.KANAL } : { executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' }), args: ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--mute-audio'] });
const uyu = (ms) => new Promise((r) => setTimeout(r, ms)), hatalar = [], sonuc = [];
const sina = (ad, ok, ek = '') => { sonuc.push(ok); console.log(`${ok ? '✓' : '✗'} ${ad}${ok ? '' : ' → ' + JSON.stringify(ek)}`); };

// ---------- bellek içi oda verisi ----------
let kok = {}; const sayfalar = [];
const bol = (y) => String(y).split('/').filter(Boolean);
const oku = (y) => { let n = kok; for (const k of bol(y)) { if (n === null || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; };
const temiz = (v) => { if (v === undefined) return null; if (v && typeof v === 'object') { if (v['.sv'] === 'timestamp') return Date.now(); const o = Array.isArray(v) ? [] : {}; let n = 0; for (const k in v) { const x = temiz(v[k]); if (x !== null) { o[k] = x; n++; } } return n ? o : null; } return v; };
const yaz = (y, v) => { const p = bol(y); v = temiz(v); if (!p.length) { kok = v || {}; return; } let n = kok; for (const k of p.slice(0, -1)) { if (!n[k] || typeof n[k] !== 'object') { if (v === null) return; n[k] = {}; } n = n[k]; } if (v === null) delete n[p.at(-1)]; else n[p.at(-1)] = v; };
const duyur = () => { for (const s of sayfalar) { const L = []; for (const [id, a] of s.abone) { const j = JSON.stringify(oku(a.y)); if (j !== a.son) { a.son = j; L.push([id, j]); } } if (L.length && !s.kapali) s.p.evaluate((L) => __dbGeldi(L), L).catch(() => {}); } };
const islem = (s) => (op, y, v, onceki) => {
  if (op === 'abone') { const j = JSON.stringify(oku(y)); s.abone.set(v, { y, son: j }); return j; }
  if (op === 'birak') { s.abone.delete(v); return null; }
  if (op === 'oku') return JSON.stringify(oku(y));
  if (op === 'cas') { const j = JSON.stringify(oku(y)); if (j !== onceki) return j; yaz(y, v); duyur(); return null; }
  if (op === 'kopunca') { s.kopunca.push([y, v]); return null; }
  if (op === 'yaz') yaz(y, v); else if (op === 'ekle') for (const k in v) yaz(y + '/' + k, v[k]);
  duyur(); return null;
};
const taklit = (uid) => {
  const abone = new Map(); let no = 0; const D = (op, y, v, o) => __db(op, y, v === undefined ? null : v, o);
  window.__dbGeldi = (L) => { for (const [id, j] of L) { const a = abone.get(id); if (a) a(JSON.parse(j)); } };
  const anlik = (y, v) => ({ key: y.split('/').pop(), ref: ref(y), val: () => v, exists: () => v !== null && v !== undefined, child: (k) => anlik(y + '/' + k, k.split('/').reduce((n, q) => (n && n[q] !== undefined ? n[q] : null), v)), hasChild: (k) => !!(v && v[k] !== undefined), numChildren: () => (v ? Object.keys(v).length : 0), forEach: (f) => { for (const k in v || {}) if (f(anlik(y + '/' + k, v[k]))) return true; return false; } });
  const F = new Map(), kimlik = () => 'k' + Date.now().toString(36).padStart(9, '0') + (no++).toString(36).padStart(4, '0') + uid;
  function ref(y) {
    y = y.replace(/^\/+|\/+$/g, '');
    const r = {
      key: y.split('/').pop(), child: (k) => ref(y + '/' + k), get parent() { return ref(y.split('/').slice(0, -1).join('/')); }, toString: () => y,
      set: (v) => D('yaz', y, v), update: (v) => D('ekle', y, v), remove: () => D('yaz', y, null),
      push: (v) => { const c = ref(y + '/' + kimlik()), s = v === undefined ? Promise.resolve() : c.set(v); c.then = (a, h) => s.then(() => { delete c.then; return c; }).then(a, h); c.catch = (h) => s.catch(h); return c; },
      once: async (_t, f) => { const v = y === '.info/connected' ? true : y === '.info/serverTimeOffset' ? 0 : JSON.parse(await D('oku', y)), s = anlik(y, v); if (f) f(s); return s; },
      get: () => r.once('value'),
      on: (t, f) => {
        if (y.startsWith('.info/')) { setTimeout(() => f(anlik(y, y === '.info/connected' ? true : 0)), 0); return f; }
        const id = ++no, gorulen = new Set(); const ver = (v) => { if (t === 'value') f(anlik(y, v)); else if (t === 'child_added') for (const k in v || {}) if (!gorulen.has(k)) { gorulen.add(k); f(anlik(y + '/' + k, v[k])); } };
        abone.set(id, ver); F.set(id, [y, t, f]); D('abone', y, id).then((j) => { if (abone.has(id)) ver(JSON.parse(j)); }); return f;
      },
      off: (t, f) => { for (const [id, a] of [...F]) if (a[0] === y && (!t || a[1] === t) && (!f || a[2] === f)) { F.delete(id); abone.delete(id); D('birak', y, id); } },
      transaction: async (f, bitti) => { let j = await D('oku', y); for (let i = 0; i < 30; i++) { const v = f(JSON.parse(j)); if (v === undefined) { const s = { committed: false, snapshot: anlik(y, JSON.parse(j)) }; if (bitti) bitti(null, false, s.snapshot); return s; } const k = await D('cas', y, v, j); if (k === null) { const s = { committed: true, snapshot: anlik(y, v) }; if (bitti) bitti(null, true, s.snapshot); return s; } j = k; } throw new Error('işlem'); },
      onDisconnect: () => ({ remove: () => D('kopunca', y, null), set: (v) => D('kopunca', y, v), update: async (v) => { for (const k in v) await D('kopunca', y + '/' + k, v[k]); }, cancel: async () => {} }),
    };
    for (const k of ['orderByChild', 'orderByKey', 'limitToLast', 'limitToFirst', 'startAt', 'endAt', 'equalTo']) r[k] = () => r; // sorgular süzülmez: oda oyununa gerekmez
    return r;
  }
  const db = { ref: (y) => ref(y || ''), goOnline() {}, goOffline() {} }, kul = { uid, isAnonymous: true, providerData: [], getIdToken: async () => 'x' };
  const auth = { currentUser: kul, onAuthStateChanged: (f) => { setTimeout(() => f(kul), 0); return () => {}; }, signInAnonymously: async () => ({ user: kul }) };
  window.firebase = { apps: [1], initializeApp() {}, database: Object.assign(() => db, { ServerValue: { TIMESTAMP: { '.sv': 'timestamp' }, increment: (n) => n } }), auth: Object.assign(() => auth, { GoogleAuthProvider: function () {} }) };
};
async function ac(ad) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }), p = await ctx.newPage(), s = { ad, ctx, p, abone: new Map(), kopunca: [] }; sayfalar.push(s);
  p.on('pageerror', (e) => hatalar.push(ad + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && /^(update|render|state|oda|ülke)/.test(m.text())) hatalar.push(ad + ': ' + m.text().slice(0, 200)); });
  await p.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());
  await p.exposeFunction('__db', islem(s)); await p.addInitScript(taklit, 'oyuncu' + ad);
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html?sunucu=0`, { waitUntil: 'load', timeout: 60000 });
  await p.waitForFunction(() => typeof startMpGame === 'function' && typeof ulkeOlayiBaslat === 'function' && typeof save === 'object');
  await p.evaluate((ad) => { save.playerName = ad; save.dunyaTuru = { acik: 51, damgalar: {}, bitti: 0 }; persistSave(); try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch (_) {} setInterval(() => { if (game.player && !game.player.dead) { game.player.invuln = 2; game.player.hp = 3; } }, 100); }, ad);
  return s;
}
const bekle = (s, f, a, ms = 25000) => s.p.waitForFunction(f, a, { timeout: ms, polling: 50 });
const S = [];
const kodlar = process.argv.slice(2).length ? process.argv.slice(2) : ['TH', 'DE', 'CI', 'SA'];
for (const kod of kodlar) {
  const K = await ac('Kurucu'), U = await ac('Konuk'); S.push(K, U);
  const no = await K.p.evaluate((k) => ulkeKodla(k).sira, kod);
  await K.p.evaluate(async (no) => { await openOnline(); openCreateRoom(); odaKipiSec('tur'); odaUlkesiSec(no); await submitCreateRoom(); }, no);
  const oda = await K.p.evaluate(() => online.roomId);
  await U.p.evaluate(async (k) => { await openOnline(); await openRoomList(); document.getElementById('room-code-input').value = k; kodlaKatil(); }, oda);
  await bekle(U, () => online.cachedRoom && online.cachedRoom.players && online.cachedRoom.players[online.uid]); await U.p.evaluate(() => toggleReady());
  await bekle(K, () => document.getElementById('lobby-start-btn').style.display !== 'none'); await K.p.evaluate(() => startMpGame());
  for (const s of S) await bekle(s, () => game.running && online.mode && !game._yukle && !game._bykTut);
  for (const s of S) { await s.p.evaluate(() => { ulo.bekle = 1e9; game.runPara = 400; }); await bekle(s, () => { ulo.bekle = 1e9; return uloModelHazir(uloTanim()); }); }
  await uyu(1500);
  const rol = await Promise.all(S.map((s) => s.p.evaluate(() => [online.mode, yolculukUlkeKodu(), Object.keys(online.remotePlayers).length])));
  sina(`${kod}: iki oyuncu aynı ülkede, biri kurucu biri konuk`, rol[0][0] === 'host' && rol[1][0] === 'client' && rol.every((r) => r[1] === kod && r[2] === 1), rol);
  // Olay sırayla önce konukta, sonra kurucuda; öteki oyuncunun altını, olayı ve oyunu etkilenmemeli
  for (const [ben, oteki] of [[U, K], [K, U]]) {
    await ben.p.evaluate(() => { ulo.olay = null; ulo.bekle = 1e9; });
    const o0 = await oteki.p.evaluate(() => { game.runPara = 400; ulo.olay = null; ulo.bekle = 1e9; return { sayi: ulo.sayi }; });
    const basladi = await ben.p.evaluate(async () => { game.runPara = 400; ulo.olay = null;
      const A = YOLCULUK_AYAR; for (let i = 0; i < 4000; i++) { const x = 100 + Math.random() * (A.worldW - 200), y = 100 + Math.random() * (A.worldH - 200); if (uloBolge(x, y) !== uloBolge(game.player.x, game.player.y) || !yolculukYuruyebilir(x, y, 30)) continue; const e = [game.player.x, game.player.y]; game.player.x = x; game.player.y = y; game.camera.x = x - game.W / 2; game.camera.y = y - game.H / 2; if (ulkeOlayiBaslat()) return true; if (i % 40 === 0) await new Promise((r) => setTimeout(r, 0)); } return false; });
    let don = 0, enAz = 400, tut = 0; const G = new Set();
    for (let i = 0; i < 40; i++) { const [a, c] = await Promise.all([ben.p.evaluate(() => [!!ulo.olay, game.runPara, ulo.hata]), oteki.p.evaluate(() => [game.ghosts.filter((g) => g.frozenUntil > performance.now()).length, game.runPara, !!ulo.olay, game.ghosts.length])]); don = Math.max(don, c[0]); enAz = Math.min(enAz, c[1]); if (c[2]) tut++; G.add(c[3]); if (!a[0] && i > 8) break; if (a[2]) { hatalar.push(kod + ' olay hatası'); break; } await uyu(300); }
    const [a, c] = await Promise.all([ben.p.evaluate(() => ({ hata: ulo.hata, mod: online.mode, oda: online.roomId })), oteki.p.evaluate(() => ({ hata: ulo.hata, mod: online.mode, oda: online.roomId, sayi: ulo.sayi, kos: game.running }))]);
    sina(`${kod} olayı ${ben.ad} ekranında: oynandı, ${oteki.ad} altın kaybetmedi, oyunu sürdü${kod === 'DE' ? `, onun ekranında ${don} hayalet dondu` : ''}`,
      basladi && !a.hata && !c.hata && a.oda === c.oda && a.mod !== c.mod && enAz >= 400 && !tut && c.sayi === o0.sayi && c.kos && (kod !== 'DE' || ben === K || don > 0 || Math.max(...G) === 0), { basladi, a, c, o0, enAz, tut, don, G: [...G] });
  }
  for (const s of S.splice(0)) await s.ctx.close(); sayfalar.length = 0; kok = {};
}
sina('sayfa hatası yok', !hatalar.length, hatalar.slice(0, 4));
console.log(`${sonuc.filter(Boolean).length}/${sonuc.length}`); await b.close(); sunucu.close(); process.exit(sonuc.every(Boolean) ? 0 : 1);
