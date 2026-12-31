// Hayalet Avcıları — BSY1 (31 Aralık 2026, Mahmut: "ilk bölümlerin boss saldırılarını da seyrelt"). Sınanan: 1-4. bölümlerde boss'un vuruş
// ve düz mermi aralığı iki kat, 5. bölümden sonra eskisiyle aynı; istemci ile oda sunucusunun çekirdeği eş; eski sabit sürümü (1) ve boss
// canı değişmedi. Tarayıcı gerekmez: node test/bsy1.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www'), require = createRequire(import.meta.url);
const D = require(path.join(WWW, 'cekirdek/dunya.js')), SBT = require(path.join(WWW, 'cekirdek/sabitler.js'));
let kalan = 0; const sina = (ad, fn) => { try { fn(); console.log('✓', ad); } catch (e) { kalan++; console.log('✗', ad + ':', e.message.split('\n')[0]); } };
const oku = (f) => fs.readFileSync(path.join(WWW, f), 'utf8'), bs = oku('boss-saldiri.js'), oyun = oku('game.js');
const kap = { Cekirdek: { sabitler: SBT } }; vm.createContext(kap);
vm.runInContext(bs.match(/function bossSeyrekKat[^\n]*/)[0] + '\n' + bs.match(/function bsAralik\(b, bolum\) \{[\s\S]*?\n\}/)[0], kap);
const atis = oyun.match(/const fireRate = (Math\.max\(1500, 2600[^;]*);/)[1], devir = oyun.match(/canShoot: true, fireRate: (Math\.max\(1500, 2600.*?), nextShot/)[1];
const istemciAtis = (n) => vm.runInContext(`((game, lv) => [${atis}, ${devir}])({ level: ${n} }, ${n})`, kap);
const eskiVurus = (n, buyuk) => buyuk ? Math.max(2.2, 3.6 - 0.04 * n) : Math.max(2.6, 4.2 - 0.05 * n), eskiAtis = (n) => Math.max(1500, 2600 - (n - 1) * 80);
const cekirdek = (n, surum) => ({ ...D.varsayilanSabitler(surum), bolum: n });
sina('1-4. bölümlerde iki kat, sonrasında eskisi gibi (vuruş ve düz mermi)', () => { for (let n = 1; n <= 60; n++) { const k = n <= 4 ? 2 : 1, buyuk = n % 5 === 0;
  assert.ok(Math.abs(kap.bsAralik({ buyuk, faz: 0 }, n) - eskiVurus(n, buyuk) * k) < 0.011, 'vuruş ' + n); assert.deepEqual([...istemciAtis(n)], [eskiAtis(n) * k, eskiAtis(n) * k], 'mermi ' + n); } });
sina('istemci ile oda sunucusu aynı aralığı bulur', () => { for (let n = 1; n <= 60; n++) for (const faz of [0, 2]) { const buyuk = n % 5 === 0; assert.equal(D.bsAralik(cekirdek(n), { buyuk, bs: { faz } }), kap.bsAralik({ buyuk, faz }, n), 'bölüm ' + n); } });
sina('sunucunun düz mermi aralığı da aynı', () => { for (const n of [1, 2, 3, 4, 5, 6, 12]) { const d = D.olustur({ tohum: 7 }); d.oyun = true; const id = D.oyuncuEkle(d); D.haritaAyarla(d, 1600, 1200, 4, new Uint8Array(400 * 300)); D.oyuncuIsinla(d, id, 800, 600); D.oyunAyarla(d, n, 2); D.adim(d, 1 / 30); D.bossDog(d, 0, 0, 1); assert.ok(Math.abs(D.bossBul(d).atisAralik * 1000 - istemciAtis(n)[0]) < 1e-3, 'bölüm ' + n); } });
sina('eski uygulamanın odası (sabit sürümü 1) eski sıklıkta kalır', () => { for (const n of [1, 4, 6]) assert.ok(Math.abs(D.bsAralik(cekirdek(n, 1), { buyuk: false, bs: { faz: 0 } }) - eskiVurus(n)) < 0.011); });
console.log(kalan ? `KALDI: ${kalan}` : 'TAMAM'); process.exit(kalan ? 1 : 0);
