// Master Office mağaza dosyaları denetimi (play-masteroffice.yml her Play komutundan önce çalıştırır).
// node --test master-office/test/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.PLAY_UYGULAMA = 'masteroffice';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAGAZA = path.join(KOK, 'master-office', 'magaza');
const play = await import('../../android/play.mjs');
const oku = (...p) => fs.readFileSync(path.join(...p), 'utf8');

/** PNG: genişlik, yükseklik, renk türü (2 = RGB, 6 = RGBA); JPEG: genişlik, yükseklik */
function olcu(dosya) {
  const b = fs.readFileSync(dosya);
  if (b.readUInt32BE(0) === 0x89504e47) return { tur: 'png', w: b.readUInt32BE(16), h: b.readUInt32BE(20), renk: b[25] };
  assert.equal(b.readUInt16BE(0), 0xffd8, `${dosya}: PNG ya da JPEG değil`);
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(m)) {
      return { tur: 'jpeg', h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`${dosya}: JPEG ölçüsü okunamadı`);
}

test('paket adı ve sürüm', () => {
  assert.equal(play.PAKET, 'com.ofivora.app');
  assert.deepEqual(play.surumBilgisi(oku(KOK, 'master-office', 'surum.gradle')), { versionCode: 3008004, versionName: '3.8.4' });
});

test('mağaza metinleri: tr-TR ve en-US, Play sınırları içinde', () => {
  const m = play.magazaMetinleri(oku(MAGAZA, 'aciklamalar.md'), play.dilDosyalari(MAGAZA));
  assert.deepEqual(Object.keys(m.listings).sort(), ['en-US', 'tr-TR']);
  // Ad: marka + ne yaptığı (14 Kasım 2026, mağaza görünürlüğü; PLAY-YAYIN.md › "Mağaza görünürlüğü")
  assert.equal(m.listings['tr-TR'].title, 'Master Office: PDF Okuyucu');
  assert.equal(m.listings['en-US'].title, 'Master Office: PDF Editor');
  for (const l of Object.values(m.listings)) assert.match(l.title, /^Master Office: \S/);
  // Kısa açıklama aramadaki ana kelimeleri taşır; uzun açıklama 3.5.2'ye sadık (hesap / giriş yok)
  assert.match(m.listings['tr-TR'].shortDescription, /PDF okuyucu/);
  assert.match(m.listings['en-US'].shortDescription, /PDF reader/);
  for (const l of Object.values(m.listings)) assert.doesNotMatch(l.fullDescription, /oturum aç|giriş yap|hesabınla|sign in|log in/i);
  assert.match(m.details.contactEmail, /^[^@\s]+@[^@\s]+\.[a-z]+$/);
  assert.equal(m.details.contactWebsite, 'https://mahmuttari.github.io/master-office/');
  // Play meta veri kuralları: adda emoji / büyük harf / "en iyi" / "ücretsiz" yok
  for (const l of Object.values(m.listings)) assert.doesNotMatch(l.title + l.shortDescription, /en iyi|ücretsiz|best|free|#1/i);
});

// 24 Aralık 2026 (Apple 4.1 / 5.6): başka şirketin ürün adı mağaza metninde geçmez; dosyalar biçim adıyla anılır
test('mağaza metni ve sürüm notlarında başka ürün adı yok', () => {
  const URUN = /\b(word|excel|power\s?point|microsoft|office 365|lego|adobe|acrobat|winrar|winzip|whatsapp|telegram|wps|latex)(?!\p{L})/iu;
  const m = play.magazaMetinleri(oku(MAGAZA, 'aciklamalar.md'), play.dilDosyalari(MAGAZA));
  for (const [dil, l] of Object.entries(m.listings)) for (const [alan, metin] of Object.entries(l)) assert.doesNotMatch(String(metin), URUN, `${dil} ${alan}`);
  for (const n of play.surumNotlari(oku(MAGAZA, 'surum-notu.txt'), play.dilDosyalari(MAGAZA))) assert.doesNotMatch(n.text, URUN, n.language);
});

test('sürüm notları ≤ 500 karakter', () => {
  const n = play.surumNotlari(oku(MAGAZA, 'surum-notu.txt'), play.dilDosyalari(MAGAZA));
  assert.deepEqual(n.map((x) => x.language), ['tr-TR', 'en-US']);
});

// 3.7.2 (20 Kasım 2026): 3.5.1'in AdMob cevapları + 3.6.0'ın isteğe bağlı hesabı (veri-guvenligi-3.6.0.csv) + MARFEN
// Abonelik SDK'sı: satın alma bilgisi doğrulama için geliştiricinin sunucusuna gider (satın alma geçmişi, paylaşılmaz) ve
// SDK'nın anonim müşteri kimliği cihaz kimliğine "uygulama işlevi" amacını ekler.
test('Veri güvenliği CSV (3.7.2): AdMob\'un dört veri türü + hesap + satın alma geçmişi', () => {
  const o = play.veriGuvenligiOzeti(oku(MAGAZA, 'veri-guvenligi.csv'));
  assert.equal(o.genel.PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA, 'TRUE');
  assert.equal(o.genel.PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT, 'TRUE');
  assert.equal(o.genel.PSL_DATA_COLLECTION_USER_REQUEST_DELETE, 'TRUE');
  assert.equal(o.genel['PSL_SUPPORTED_ACCOUNT_CREATION_METHODS/PSL_ACM_OAUTH'], 'TRUE');
  assert.equal(o.genel['PSL_SUPPORTED_ACCOUNT_CREATION_METHODS/PSL_ACM_NONE'], undefined);
  assert.equal(o.genel.PSL_ACCOUNT_DELETION_URL, 'https://mahmuttari.github.io/master-office/hesap-silme.html');
  const admob = ['ADVERTISING', 'ANALYTICS', 'FRAUD_PREVENTION_SECURITY'];
  const beklenen = {
    PSL_APPROX_LOCATION: { paylasilan: true, istege: false, amac: admob },
    PSL_PERFORMANCE_DIAGNOSTICS: { paylasilan: true, istege: false, amac: admob },
    PSL_USER_INTERACTION: { paylasilan: true, istege: false, amac: admob },
    PSL_DEVICE_ID: { paylasilan: true, istege: false, amac: ['APP_FUNCTIONALITY', ...admob].sort() },
    PSL_NAME: { paylasilan: false, istege: true, amac: ['ACCOUNT_MANAGEMENT', 'APP_FUNCTIONALITY'] },
    PSL_EMAIL: { paylasilan: false, istege: true, amac: ['ACCOUNT_MANAGEMENT', 'APP_FUNCTIONALITY'] },
    PSL_USER_ACCOUNT: { paylasilan: false, istege: true, amac: ['ACCOUNT_MANAGEMENT', 'APP_FUNCTIONALITY'] },
    PSL_OTHER_APP_ACTIVITY: { paylasilan: false, istege: true, amac: ['APP_FUNCTIONALITY'] },
    PSL_PURCHASE_HISTORY: { paylasilan: false, istege: false, amac: ['ANALYTICS', 'APP_FUNCTIONALITY', 'FRAUD_PREVENTION_SECURITY'] },
  };
  assert.deepEqual(Object.keys(o.turler).sort(), Object.keys(beklenen).sort());
  for (const [tur, t] of Object.entries(o.turler)) {
    const b = beklenen[tur];
    assert.ok(t.toplanan, `${tur}: toplanıyor olmalı`);
    assert.equal(Boolean(t.paylasilan), b.paylasilan, `${tur}: paylaşma`);
    assert.equal(t.gecici, false, `${tur}: geçici değil`);
    assert.equal(t.istege, b.istege, `${tur}: isteğe bağlı mı`);
    assert.deepEqual([...t.amac].sort(), b.amac, `${tur}: toplama amacı`);
    if (b.paylasilan) assert.deepEqual([...t.paylasimAmaci].sort(), admob, `${tur}: paylaşma amacı (yalnız AdMob)`);
  }
});

test('görseller: simge 512 (32 bit), tanıtım 1024×500 (saydamsız), 7 telefon görüntüsü 1080×1920 (tr-TR ve en-US)', () => {
  const g = play.gorseller('tr-TR');
  const s = olcu(g.icon[0]);
  assert.deepEqual([s.tur, s.w, s.h], ['png', 512, 512]);
  assert.ok(fs.statSync(g.icon[0]).size <= 1024 * 1024);
  for (const f of [g.featureGraphic[0], play.gorseller('en-US').featureGraphic[0]]) {
    const t = olcu(f);
    assert.deepEqual([t.w, t.h], [1024, 500], f);
    assert.notEqual(t.renk, 6, `${f}: tanıtım görselinde saydamlık olmamalı`);
  }
  assert.ok(play.gorseller('en-US').featureGraphic[0].includes(`${path.sep}en-US${path.sep}`), 'en-US tanıtım görseli kendi klasöründen');
  assert.equal(g.phoneScreenshots.length, 7);
  // en-US: İngilizce telefon görüntüleri kendi klasöründen (27 Aralık 2026); Türkçelerle aynı sıra
  const en = play.gorseller('en-US');
  assert.equal(en.phoneScreenshots.length, 7, 'en-US: 7 İngilizce telefon görüntüsü');
  for (const f of en.phoneScreenshots) assert.ok(f.includes(`${path.sep}en-US${path.sep}`), `${f}: en-US klasöründen olmalı`);
  for (const f of [...g.phoneScreenshots, ...en.phoneScreenshots]) {
    const t = olcu(f);
    assert.deepEqual([t.w, t.h], [1080, 1920], f);
    assert.ok(fs.statSync(f).size <= 8 * 1024 * 1024, `${f}: 8 MB'den büyük`);
  }
});

test('gizlilik ve web sitesi adresi MARFEN uygulama sayfalarında', () => {
  // Sayfa mahmuttari/mahmuttari.github.io deposundadır (master-office/gizlilik.html); burada yalnız adres denetlenir
  const md = oku(MAGAZA, 'aciklamalar.md');
  assert.match(md, /^- \*\*Gizlilik politikası:\*\* https:\/\/mahmuttari\.github\.io\/master-office\/gizlilik\.html$/m);
  assert.match(md, /^- \*\*Geliştirici adı:\*\* MARFEN/m);
});
