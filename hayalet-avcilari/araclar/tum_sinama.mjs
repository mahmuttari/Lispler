#!/usr/bin/env node
// Bütün sınamaları koşar (kredisiz): test/*.test.mjs (+ araclar/test_*.py), sonuçları kaydeder, kalanları yük yokken tek başına yeniden dener.
//   node araclar/tum_sinama.mjs [--es 2] [--sure 900] [--yalniz desen] [--atla desen] [--rapor yol.json] [--yeniden-yok]
// --es: aynı anda koşan dosya sayısı (varsayılan 2; süreye duyarlı sınamalar yük altında kırılabilir, kalanlar sonda TEK BAŞINA yeniden koşulur).
// Sonuç: dosya başına geçti / kaldı / kaldı→geçti (yük kaynaklı) ve süre; çıkış kodu kalan varsa 1.
// Rapor varsayılanı: $SCRATCHPAD/tum-sinama.json (yoksa /tmp/tum-sinama.json); her dosyanın son 60 satırı 'kuyruk' alanında.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv.slice(2);
const sec = (ad, v) => (arg.includes(ad) ? arg[arg.indexOf(ad) + 1] : v);
const ES = Number(sec('--es', 2));
const SURE = Number(sec('--sure', 900)) * 1000;
const yalniz = sec('--yalniz', null), atla = sec('--atla', null);
const RAPOR = sec('--rapor', path.join(process.env.SCRATCHPAD || '/tmp', 'tum-sinama.json'));

let isler = fs.readdirSync(path.join(KOK, 'test')).filter((f) => f.endsWith('.test.mjs')).sort().map((f) => ({ ad: f, kom: ['node', [`test/${f}`]] }));
for (const f of fs.readdirSync(path.join(KOK, 'araclar')).filter((f) => /^test_.*\.py$/.test(f)).sort()) {
  isler.push({ ad: f, kom: f === 'test_gorsel_kes.py' ? ['python3', ['-m', 'pytest', '-q', `araclar/${f}`]] : ['python3', [`araclar/${f}`]] });
}
if (yalniz) isler = isler.filter((i) => new RegExp(yalniz).test(i.ad));
if (atla) isler = isler.filter((i) => !new RegExp(atla).test(i.ad));

function kos(is) {
  return new Promise((coz) => {
    const t0 = Date.now();
    const c = spawn(is.kom[0], is.kom[1], { cwd: KOK, env: { ...process.env, FORCE_COLOR: '0' } });
    let cikti = '';
    c.stdout.on('data', (d) => { cikti += d; if (cikti.length > 400000) cikti = cikti.slice(-200000); });
    c.stderr.on('data', (d) => { cikti += d; if (cikti.length > 400000) cikti = cikti.slice(-200000); });
    const zaman = setTimeout(() => { cikti += `\n[tum_sinama] ZAMAN AŞIMI ${SURE / 1000} sn\n`; c.kill('SIGKILL'); }, SURE);
    c.on('close', (kod) => {
      clearTimeout(zaman);
      const satir = cikti.split('\n');
      const kalanSatir = satir.filter((s) => /✗|BAŞARISIZ|FAIL|Error:|AssertionError|ZAMAN AŞIMI/.test(s)).slice(0, 12);
      coz({ ad: is.ad, kod, gecti: kod === 0, sn: Math.round((Date.now() - t0) / 100) / 10, kalanSatir, kuyruk: satir.slice(-60).join('\n') });
    });
  });
}

const sonuc = new Map();
const t0 = Date.now();
let sira = 0, biten = 0;
async function isci() {
  while (sira < isler.length) {
    const is = isler[sira++];
    const r = await kos(is);
    sonuc.set(is.ad, r);
    biten++;
    console.log(`${r.gecti ? '✓' : '✗'} [${biten}/${isler.length}] ${is.ad} (${r.sn} sn)${r.gecti ? '' : '  ' + (r.kalanSatir[0] || 'çıkış ' + r.kod).slice(0, 160)}`);
  }
}
await Promise.all(Array.from({ length: Math.max(1, ES) }, isci));

const kalanlar = [...sonuc.values()].filter((r) => !r.gecti);
if (kalanlar.length && !arg.includes('--yeniden-yok')) {
  console.log(`\n${kalanlar.length} kalan dosya tek başına yeniden koşuluyor (yük kaynaklı mı?)`);
  for (const r of kalanlar) {
    const is = isler.find((i) => i.ad === r.ad);
    const r2 = await kos(is);
    r.yeniden = { gecti: r2.gecti, sn: r2.sn, kalanSatir: r2.kalanSatir, kuyruk: r2.kuyruk };
    console.log(`${r2.gecti ? '✓ (yük kaynaklı)' : '✗ (gerçek)'} ${r.ad}${r2.gecti ? '' : '  ' + (r2.kalanSatir[0] || '').slice(0, 160)}`);
  }
}
const hepsi = [...sonuc.values()];
const gercek = hepsi.filter((r) => !r.gecti && !(r.yeniden && r.yeniden.gecti));
const yuk = hepsi.filter((r) => !r.gecti && r.yeniden && r.yeniden.gecti);
const ozet = { tarih: new Date().toISOString(), sure_dk: Math.round((Date.now() - t0) / 6000) / 10, toplam: hepsi.length,
  gecti: hepsi.filter((r) => r.gecti).length, yuk_kaynakli: yuk.map((r) => r.ad), kalan: gercek.map((r) => r.ad) };
fs.mkdirSync(path.dirname(RAPOR), { recursive: true });
fs.writeFileSync(RAPOR, JSON.stringify({ ozet, dosyalar: hepsi }, null, 1));
console.log(`\nÖZET: ${ozet.toplam} dosya, ${ozet.gecti} ilk koşuda geçti, ${yuk.length} yük kaynaklı (tek başına geçti), ${gercek.length} gerçek kalan; ${ozet.sure_dk} dk`);
if (gercek.length) console.log('KALAN: ' + ozet.kalan.join(', '));
console.log(`rapor: ${RAPOR}`);
process.exit(gercek.length ? 1 : 0);
