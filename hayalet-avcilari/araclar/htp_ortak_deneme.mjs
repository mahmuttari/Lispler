// HTP2: Hayalet Topu'nu ev ağında telefonlarla deneme. CANLI SİTEYE, FIREBASE'E VE ODA SUNUCUSUNA HİÇBİR ŞEY GİTMEZ:
// oda verisi bu bilgisayardaki Firebase emülatöründe (gerçek kurallarla) durur; sayfaya konan CSP dışarıya bağlantıyı tarayıcıda da keser.
// Tek kapı (8799) hem oyunu verir hem emülatöre köprü olur: telefonlar yalnız bu kapıya bağlanır.
//   node araclar/htp_ortak_deneme.mjs [--www <klasör>] [--kapi 8799] [--acma] [--sorgu "hilk=1&hbolum=4"]
// Gerekenler: firebase (CLI) ve Java 21 (HTP_JAVA ya da Android Studio'nunki).
import http from 'node:http'; import net from 'node:net'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import dgram from 'node:dgram';
import { spawn, exec, execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const BURASI = path.dirname(fileURLToPath(import.meta.url)), al = (ad, v) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? process.argv[i + 1] : v; };
const WWW = path.resolve(al('www', path.join(BURASI, '..', 'www'))), KURAL = path.resolve(al('kural', path.join(BURASI, '..', 'firebase', 'database.rules.json')));
const KAPI = Number(al('kapi', 8799)), DB = Number(al('db', 9010)), AUTH = Number(al('auth', 9109)), SORGU = al('sorgu', 'hilk=1&hbolum=4'), NS = 'hayalet-avcilari-default-rtdb';
const JAVA = process.env.HTP_JAVA || 'C:/Program Files/Android/Android Studio/jbr/bin';
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

// Emülatörler
const gecici = fs.mkdtempSync(path.join(os.tmpdir(), 'htp-')); fs.copyFileSync(KURAL, path.join(gecici, 'kurallar.json'));
fs.writeFileSync(path.join(gecici, 'firebase.json'), JSON.stringify({ database: { rules: 'kurallar.json' }, emulators: { database: { host: '127.0.0.1', port: DB }, auth: { host: '127.0.0.1', port: AUTH }, hub: { host: '127.0.0.1', port: DB + 1 }, logging: { host: '127.0.0.1', port: DB + 2 }, ui: { enabled: false }, singleProjectMode: true } }));
const em = spawn('firebase emulators:start --only database,auth --project demo-hayalet-avcilari', { cwd: gecici, shell: true, env: { ...process.env, PATH: path.normalize(JAVA) + path.delimiter + process.env.PATH, JAVA_HOME: path.dirname(path.normalize(JAVA)) } });
let gunluk = ''; for (const a of [em.stdout, em.stderr]) a.on('data', (d) => { gunluk = (gunluk + d).slice(-4000); });
let kapaniyor = false;
const bitir = (kod) => { if (kapaniyor) return; kapaniyor = true; if (em.pid && em.exitCode === null) { if (process.platform === 'win32') execFile('taskkill', ['/pid', String(em.pid), '/T', '/F'], () => process.exit(kod)); else { em.kill(); process.exit(kod); } } else process.exit(kod); };
em.on('exit', (k) => { if (!kapaniyor) { console.error('Yerel veritabanı açılamadı (' + k + '):\n' + gunluk); bitir(1); } });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(s, () => bitir(0));
const bekle = async (is, ad) => { for (let i = 0; i < 120; i++) { try { return await is(); } catch (_) { await new Promise((r) => setTimeout(r, 500)); } } console.error(ad + ' açılmadı.\n' + gunluk); bitir(1); };
const kuralYaz = async () => { const r = await fetch(`http://127.0.0.1:${DB}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: fs.readFileSync(KURAL, 'utf8') }); if (r.status !== 200) throw new Error(await r.text()); };
await bekle(kuralYaz, 'Yerel veritabanı'); await bekle(() => fetch(`http://127.0.0.1:${AUTH}/`), 'Yerel giriş');

// Sayfaya eklenen: Firebase'i bu bilgisayara çevirir; lobideki kare kod da canlı siteye değil buraya götürür
const EK = `<script>(function(){var o=firebase.initializeApp;firebase.initializeApp=function(c,n){var a=o.call(this,c,n);a.database().useEmulator(location.hostname,Number(location.port));a.auth().useEmulator(location.origin,{disableWarnings:true});return a;};
window.addEventListener("load",function(){window.karekodAdres=function(k){return location.origin+"/index.html?sunucu=0&htp=oda&${SORGU}&oda="+k;};});})();</script>`;
const CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://www.gstatic.com/firebasejs/; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob: ws:; img-src 'self' data: blob:; media-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'none'; form-action 'none'";
const giris = '/index.html?sunucu=0&htp=oda&' + SORGU;
const evAdresi = () => new Promise((r) => { const s = dgram.createSocket('udp4'); s.on('error', () => r('127.0.0.1')); s.connect(53, '192.0.2.1', () => { const a = s.address().address; s.close(); r(a); }); }); // paket gönderilmez, yalnız çıkış kartı öğrenilir
const EV = await evAdresi();
const hedef = (u) => (/^\/(identitytoolkit|securetoken|emulator|__\/auth|www\.googleapis)/.test(u) ? AUTH : /^\/\.(ws|lp|info|settings)|[?&]ns=/.test(u) ? DB : 0);
const sv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), h = hedef(q.url);
  if (h) { if (/^\/(\.settings|emulator)/.test(q.url)) { r.writeHead(403); return r.end(); } const i = http.request({ host: '127.0.0.1', port: h, path: q.url, method: q.method, headers: q.headers }, (c) => { r.writeHead(c.statusCode, c.headers); c.pipe(r); }); i.on('error', () => { r.writeHead(502); r.end(); }); return q.pipe(i); }
  if (u.pathname === '/') { r.writeHead(302, { location: giris }); return r.end(); }
  if (u.pathname === '/basla') { r.writeHead(200, { 'content-type': TUR['.html'] }); return r.end(basla()); }
  const f = path.join(WWW, decodeURIComponent(u.pathname));
  if (!f.startsWith(WWW + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const bas = { 'content-type': TUR[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store', 'content-security-policy': CSP };
  if (path.basename(f) === 'index.html') { const s = fs.readFileSync(f, 'utf8'), i = s.lastIndexOf('firebasejs/'), j = s.indexOf('</script>', i) + 9; r.writeHead(200, bas); return r.end(s.slice(0, j) + EK + s.slice(j)); }
  r.writeHead(200, bas); fs.createReadStream(f).pipe(r);
});
sv.on('upgrade', (q, s, bas) => { const c = net.connect(DB, '127.0.0.1', () => { c.write(`${q.method} ${q.url} HTTP/1.1\r\n` + q.rawHeaders.reduce((a, x, i) => a + (i % 2 ? x + '\r\n' : x + ': '), '') + '\r\n'); if (bas.length) c.write(bas); s.pipe(c); c.pipe(s); }); c.on('error', () => s.destroy()); s.on('error', () => c.destroy()); });
function basla() { const a = `http://${EV}:${KAPI}/`; return `<!doctype html><html lang="tr"><meta name="viewport" content="width=device-width"><title>Hayalet Topu: birlikte dene</title><body style="font:20px sans-serif;max-width:760px;margin:30px auto;padding:0 16px;background:#160a2e;color:#fff"><h1>Hayalet Topu: birlikte dene</h1><p>Telefonlar bu bilgisayarla aynı Wi-Fi'da olmalı. Kamerayla kare kodu okutun:</p><div id="k" style="background:#fff;width:260px;padding:12px;border-radius:12px"></div><p>ya da yazın: <b>${a}</b></p><ol><li>Biri Çevrimiçi bölümünden oda kursun, öbürleri odaya katılsın.</li><li>Herkes hazır olunca başlatın; maç birkaç saniye sonra kendiliğinden açılır.</li><li>Sonraki maç birkaç bölüm sonra gelir.</li></ol><p><a style="color:#9cf" href="${giris}">Bu bilgisayarda da oyna</a></p><script src="/lib/qrcode.js"></script><script>var q=qrcode(0,"M");q.addData("${a}");q.make();document.getElementById("k").innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true});</script>`; }
sv.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `${KAPI} kapısı dolu: deneme zaten açık olabilir.` : e.message); bitir(1); });
sv.listen(KAPI, '0.0.0.0', () => { console.log(`Hayalet Topu hazır.\n  Telefonlar (aynı Wi-Fi): http://${EV}:${KAPI}/\n  Bu bilgisayar:           http://127.0.0.1:${KAPI}/\nBu pencere kapanınca deneme durur.`); if (!process.argv.includes('--acma') && process.platform === 'win32') exec(`start "" "http://127.0.0.1:${KAPI}/basla"`); });
