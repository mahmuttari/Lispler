// Hayalet Avcıları MEN8: uyumlu alt menü düğmeleri, 3D simgeler, güçlü Geri düğmesi.
// Çalıştırma: node hayalet-avcilari/test/men8.test.mjs   (dosya okuma; tarayıcı gerekmez)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const oku = (a) => fs.readFileSync(path.join(WWW, a), 'utf8');
const html = oku('index.html');
const css = oku('style.css');
const liste = JSON.parse(oku('gorsel/liste.js').match(/const GORSEL_LISTESI = (\{.*?\});/s)[1]);
const YENI = ['ui-hesap', 'ui-ses', 'ui-dil', 'ui-sifirla', 'ui-geri', 'ui-gizlilik', 'ui-davet', 'ui-ev', 'ui-sil', 'ui-cikis', 'ui-yedek', 'ui-yedek-indir'];
const dugmeler = [...html.matchAll(/<button [^>]*>[^<]*<\/button>/g)].map((m) => m[0]);

test('yeni simgeler dosyada ve GORSEL_LISTESI\'nde var, saydam ve 128 px', () => {
  for (const a of YENI) {
    assert.ok(fs.existsSync(path.join(WWW, 'gorsel', a + '.webp')), a + '.webp yok');
    assert.ok(liste[a], a + ' listede yok');
    assert.ok(Math.max(...liste[a]) <= 128 && Math.max(...liste[a]) >= 96, a + ' boyutu ' + liste[a]);
  }
});

test('index.html: her data-ui-simge anahtarı listede var', () => {
  const eksik = [...html.matchAll(/data-ui-simge="([^"]+)"/g)].map((m) => m[1]).filter((k) => !liste[k]);
  assert.deepEqual([...new Set(eksik)], []);
});

test('Sıfırla düğmesi ui-sifirla; Gizlilik düğmesi cam + ui-gizlilik; alt sıra tam', () => {
  const sifirla = dugmeler.find((d) => d.includes('resetData()'));
  assert.match(sifirla, /data-ui-simge="ui-sifirla"/);
  const gizlilik = dugmeler.find((d) => d.includes('id="btn-reklam-gizlilik"'));
  assert.match(gizlilik, /data-menu-dugme="cam"/);
  assert.match(gizlilik, /data-ui-simge="ui-gizlilik"/);
  for (const [fn, simge] of [['openAccount()', 'ui-hesap'], ['openSoundSettings()', 'ui-ses'], ['openLanguage()', 'ui-dil']]) {
    const d = dugmeler.find((x) => x.includes(fn) && x.includes('data-menu-dugme="cam"'));
    assert.match(d, new RegExp(`data-ui-simge="${simge}"`));
  }
});

test('bütün "⬅ Geri" düğmelerinde ui-geri ve btn-geri var', () => {
  const geriler = dugmeler.filter((d) => /⬅/.test(d));
  assert.ok(geriler.length >= 11, 'Geri düğmesi sayısı ' + geriler.length);
  for (const g of geriler) {
    assert.match(g, /data-ui-simge="ui-geri"/, g);
    assert.match(g, /class="btn btn-geri"/, g);
  }
  const i18n = oku('i18n.js');
  assert.match(i18n, /btn btn-geri" data-ui-simge="ui-geri" onclick="closeLanguage\(\)"/);
  assert.match(i18n, /menuSimgeleriniUygula/);
});

test('diğer ekran düğmeleri 3D simgeye bağlı (duraklat, oyun sonu, hesap, çevrimiçi)', () => {
  const eslesme = { 'resumeGame()': 'ui-oyna', 'quitToMenu()': 'ui-ev', 'tekrarOyna(true)': 'ui-sifirla', 'signOutGoogle()': 'ui-cikis',
    'deleteAccountGoogle()': 'ui-sil', 'backupAccount()': 'ui-yedek', 'restoreAccount()': 'ui-yedek-indir', 'leaveRoom()': 'ui-cikis', 'openFriends()': 'ui-arkadas' };
  for (const [fn, simge] of Object.entries(eslesme)) {
    const d = dugmeler.filter((x) => x.includes(`onclick="${fn}"`));
    assert.ok(d.length, fn);
    for (const x of d) assert.match(x, new RegExp(`data-ui-simge="${simge}"`), x);
  }
  assert.ok(dugmeler.filter((x) => x.includes('openInviteModal()') && x.includes('ui-davet')).length >= 2);
});

test('CSS: alt sıra cam düğme, simge 30-34 px, tek satır, 44 px üstü hedef', () => {
  const kisim = css.slice(css.indexOf('MEN8: uyumlu alt menü'));
  assert.ok(kisim.length > 500);
  assert.match(kisim, /\.menu-footer-row \.btn \.ui-simge \{ width: 32px; height: 32px;/);
  assert.match(kisim, /max-height: 700px\), \(max-width: 350px\) \{[^}]*width: 30px; height: 30px/);
  assert.match(kisim, /min-height: 54px; height: max\(var\(--m-alt\), 54px\)/);
  assert.match(kisim, /white-space: nowrap/);
  assert.match(kisim, /border-radius: 18px/);
  assert.match(kisim, /backdrop-filter: blur\(8px\)/);
  assert.match(kisim, /@supports not \(\(backdrop-filter/);
  assert.match(kisim, /var\(--cam-kenar\)/);
  assert.match(kisim, /--cam-kenar: rgba\(214, 196, 255, 0\.16\)/); // düşük kontrastlı kenar
});

test('CSS: .btn-geri kalın ve dolgun (52 px, 800, simge 28 px) ve RTL\'de ok döner', () => {
  const kisim = css.slice(css.indexOf('MEN8: uyumlu alt menü'));
  const blok = kisim.match(/\.btn-geri \{\s*min-height: 52px;[^}]*\}/s);
  assert.ok(blok, '.btn-geri bloğu');
  assert.match(blok[0], /font-weight: 800/);
  assert.match(blok[0], /box-shadow:/);
  assert.match(kisim, /\.btn-geri \.ui-simge \{ width: 28px; height: 28px;/);
  assert.match(kisim, /html\[dir="rtl"\] \.btn-geri \.ui-simge\[src\*="ui-geri"\] \{ transform: scaleX\(-1\)/);
});

test('CSS: menüdeki sert kenarlar yumuşatıldı; azaltılmış hareket destekli', () => {
  const kisim = css.slice(css.indexOf('MEN8: uyumlu alt menü'));
  assert.match(kisim, /\.menu-dugme-resim:not\(\.btn-small\)::after/);
  assert.match(kisim, /#screen-menu \.resource \{\s*border-color: rgba\(255, 255, 255, 0\.12\)/);
  assert.match(kisim, /prefers-reduced-motion: reduce\) \{\s*\.btn, \.btn-small, \.btn-geri \{ transition: none; \}/);
  assert.match(css, /--cizgi-2: rgba\(255, 255, 255, 0\.13\)/);
});

test('gorsel_kes.py: U11 ve U12 tablosu; U08 hesap/ses/dil artık kesilmez', () => {
  const kes = fs.readFileSync(path.join(WWW, '..', 'araclar', 'gorsel_kes.py'), 'utf8');
  assert.match(kes, /'U11': \(128, \['ui-hesap', 'ui-ses', 'ui-dil', 'ui-sifirla', 'ui-geri', 'ui-gizlilik'\]\)/);
  assert.match(kes, /'U12': \(128, \['ui-davet', 'ui-ev', 'ui-sil', 'ui-cikis', 'ui-yedek', 'ui-yedek-indir'\]\)/);
  assert.match(kes, /'U08': \(128, \['ui-arkadas', None, None, None, 'ui-basarim', 'ui-ayar'\]\)/);
});
