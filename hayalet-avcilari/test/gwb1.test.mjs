// Hayalet Avcıları GWB1: web sitesinde (Capacitor eklentisi yokken) Google girişi Firebase açılır penceresiyle yapılır.
// Gerçek Google'a gidilmez: firebase.auth sayfada sahte nesneyle değiştirilir. Çalıştırma: node test/gwb1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
function sina(ad, fn) { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const kaynak = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
sina('Firebase yapılandırmasında authDomain var', () => assert.match(kaynak, /authDomain: "hayalet-avcilari\.firebaseapp\.com"/));
sina('yeni iletiler 5 dilde', () => {
  for (const d of ['en', 'es', 'zh', 'hi', 'ar']) {
    const s = fs.readFileSync(path.join(WWW, 'i18n', d + '.js'), 'utf8');
    for (const k of ['Tarayıcı giriş penceresini engelledi; açılır pencerelere izin verip yeniden dene', 'Google ile giriş bu sitede henüz açık değil']) assert.ok(s.includes(JSON.stringify(k) + ':'), d + ': ' + k);
  }
});

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof signInWithGoogle === 'function' && window.oyunKaydi);
  const r = await p.evaluate(async () => {
    const toastlar = []; const eskiToast = window.showToast; window.showToast = (m) => { toastlar.push(String(m)); };
    const gUser = (uid) => ({ uid, isAnonymous: false, providerData: [{ providerId: 'google.com', displayName: 'Deneme Avcı', email: 'deneme@example.com' }], email: 'deneme@example.com', displayName: 'Deneme Avcı' });
    const cagri = [];
    let senaryo = 'link';
    const auth = {
      currentUser: null,
      onAuthStateChanged(fn) { setTimeout(fn, 0); return () => {}; },
      async signInWithPopup() { cagri.push('signInWithPopup'); if (senaryo === 'kapali') { const e = new Error('closed'); e.code = 'auth/popup-closed-by-user'; throw e; } if (senaryo === 'alan') { const e = new Error('domain'); e.code = 'auth/unauthorized-domain'; throw e; } this.currentUser = gUser('g2'); return { user: this.currentUser }; },
      async signInWithCredential(c) { cagri.push('signInWithCredential:' + c.id); this.currentUser = gUser('eski'); return { user: this.currentUser }; },
      async signOut() { this.currentUser = null; },
    };
    const anonim = () => ({ uid: 'anon', isAnonymous: true, providerData: [],
      async linkWithPopup() { cagri.push('linkWithPopup'); if (senaryo === 'kullanilmis') { const e = new Error('used'); e.code = 'auth/credential-already-in-use'; e.credential = { id: 'k1' }; throw e; } auth.currentUser = gUser('anon'); return { user: auth.currentUser }; } });
    const authFn = () => auth; authFn.GoogleAuthProvider = class { constructor() { this.kapsam = []; } addScope(k) { this.kapsam.push(k); } };
    window.firebase = { apps: [1], initializeApp() {}, database: () => ({}), auth: authFn };
    _fbDb = {}; _authIlkDurum = null; _googleAuthInited = false;
    const sonuc = {};
    for (const s of ['link', 'kullanilmis', 'kapali', 'alan']) {
      senaryo = s; toastlar.length = 0; cagri.length = 0;
      auth.currentUser = (s === 'link' || s === 'kullanilmis') ? anonim() : null;
      await signInWithGoogle();
      sonuc[s] = { toast: toastlar.slice(), cagri: cagri.slice(), uid: auth.currentUser && auth.currentUser.uid };
    }
    window.showToast = eskiToast;
    sonuc.kayit = oyunKaydi.metin();
    return sonuc;
  });
  sina('anonim hesap Google\'a yükseltilir (linkWithPopup, uid korunur)', () => {
    assert.deepEqual(r.link.cagri, ['linkWithPopup']); assert.equal(r.link.uid, 'anon'); assert.ok(r.link.toast.some((m) => m.includes('Hoş geldin')), r.link.toast.join('|'));
  });
  sina('Google hesabı zaten kullanılmışsa o hesaba geçilir', () => { assert.deepEqual(r.kullanilmis.cagri, ['linkWithPopup', 'signInWithCredential:k1']); assert.equal(r.kullanilmis.uid, 'eski'); });
  sina('pencere kapatılınca "iptal" iletisi', () => assert.ok(r.kapali.toast.includes('Google girişi iptal'), r.kapali.toast.join('|')));
  sina('yetkisiz alan adında açık ileti ve kayıt satırı (e-posta yazılmaz)', () => {
    assert.ok(r.alan.toast.includes('Google ile giriş bu sitede henüz açık değil'), r.alan.toast.join('|'));
    assert.match(r.kayit, /\[hata\] Google web girişi: auth\/unauthorized-domain/);
    assert.ok(!r.kayit.includes('deneme@example.com'));
  });
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((s) => s.startsWith('✗'))) process.exit(1);
