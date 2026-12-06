#!/usr/bin/env node
// Hayalet Avcıları — oyuncu tanı kayıtlarını okur (KYT2, 6 Aralık 2026).
// Oyun (www/kayit.js) sorunlu oturumların kayıt satırlarını Firebase RTDB'ye yazar: kayitlar/{uid}/{oturum}/p0..p59.
// Okuma kuralı kapalıdır; bu araç proje yöneticisi olarak okur: firebase/node_modules içindeki firebase-tools oturumunun
// belirtecini kullanır (önce bir kez `cd firebase && npx firebase login`). Belirteç ekrana ya da dosyaya yazılmaz.
//
// Kullanım (hayalet-avcilari klasöründen):
//   node araclar/kayit_oku.mjs                 son 3 günün sorunlu oturumları: özet + tüm satırlar
//   node araclar/kayit_oku.mjs --ozet          yalnız oturum başına bir satır özet
//   node araclar/kayit_oku.mjs --gun 7         son 7 gün
//   node araclar/kayit_oku.mjs --hata          yalnız hata/uyarı satırı olan oturumlar
//   node araclar/kayit_oku.mjs --ara "söz reddi"   bu metni içeren satırlar (oturum başlığıyla)
//   node araclar/kayit_oku.mjs --surum 3.30.0  yalnız bu sürüm
//   node araclar/kayit_oku.mjs --uid <uid> --oturum <oturum>   tek oturum
//   node araclar/kayit_oku.mjs --temizle 30    30 günden eski oturumları listeler; --evet eklenirse siler
//   node araclar/kayit_oku.mjs --sil <uid>/<oturum> --evet     tek oturumu siler
import { createRequire } from "node:module";

const DB = "https://hayalet-avcilari-default-rtdb.europe-west1.firebasedatabase.app";
const require = createRequire(import.meta.url);

function argumanlar(argv) {
  const a = { gun: 3 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === "--ozet") a.ozet = true;
    else if (k === "--hata") a.hata = true;
    else if (k === "--evet") a.evet = true;
    else if (k === "--gun") { a.gun = Number(v); i++; }
    else if (k === "--ara") { a.ara = String(v || "").toLocaleLowerCase("tr"); i++; }
    else if (k === "--surum") { a.surum = v; i++; }
    else if (k === "--uid") { a.uid = v; i++; }
    else if (k === "--oturum") { a.oturum = v; i++; }
    else if (k === "--temizle") { a.temizle = Number(v); i++; }
    else if (k === "--sil") { a.sil = v; i++; }
    else if (k === "-h" || k === "--yardim") a.yardim = true;
    else throw new Error("bilinmeyen seçenek: " + k);
  }
  if (!(a.gun > 0)) throw new Error("--gun pozitif sayı olmalı");
  return a;
}

async function belirtec() {
  let auth;
  try { auth = require("../firebase/node_modules/firebase-tools/lib/auth.js"); }
  catch (_) { throw new Error("firebase-tools bulunamadı: önce `cd firebase && npm ci`"); }
  const h = auth.getGlobalDefaultAccount();
  if (!h || !h.tokens || !h.tokens.refresh_token) throw new Error("firebase-tools oturumu yok: `cd firebase && npx firebase login`");
  return (await auth.getAccessToken(h.tokens.refresh_token, [])).access_token;
}

let TOKEN = "";
async function istek(yol, sorgu = "", yontem = "GET") {
  const r = await fetch(`${DB}/${yol}.json${sorgu}`, { method: yontem, headers: { Authorization: "Bearer " + TOKEN } });
  if (!r.ok) throw new Error(`${yontem} ${yol}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
const anahtarlar = async (yol) => Object.keys((await istek(yol, "?shallow=true")) || {});

// Oturum kimliği oyunun başladığı anın base36 zamanıdır (Date.now().toString(36)).
const oturumZamani = (o) => { const n = parseInt(o, 36); return Number.isFinite(n) ? n : 0; };
const tarih = (ms) => { const d = new Date(ms), i = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${i(d.getMonth() + 1)}-${i(d.getDate())} ${i(d.getHours())}:${i(d.getMinutes())}`; };
const TURLER = ["hata", "uyarı", "işaret", "takılma", "kasılma", "ağ", "dış", "kare", "süreç", "ekran"];

function oturumuCoz(uid, oturum, veri) {
  const parcalar = Object.keys(veri || {}).filter((k) => /^p\d+$/.test(k)).sort((x, y) => x.slice(1) - y.slice(1)).map((k) => veri[k]);
  const satirlar = parcalar.flatMap((p) => String(p.l || "").split("\n").filter(Boolean));
  const sayim = {};
  for (const s of satirlar) { const m = /^\S+ \S+ \[([^\]]+)\]/.exec(s); if (m) sayim[m[1]] = (sayim[m[1]] || 0) + 1; }
  const ilk = parcalar[0] || {};
  return { uid, oturum, bas: oturumZamani(oturum), son: Math.max(0, ...parcalar.map((p) => p.z || 0)), surum: ilk.v || "?", cihaz: ilk.b || "", satirlar, sayim, parca: parcalar.length };
}

function ozetSatiri(o) {
  const say = TURLER.filter((t) => o.sayim[t]).map((t) => `${t} ${o.sayim[t]}`).join(", ");
  const yer = /\| (android|web) \|/.exec(o.cihaz);
  return `${tarih(o.bas)}  v${o.surum}  ${yer ? yer[1] : "?"}  uid ${o.uid.slice(0, 6)}…  oturum ${o.oturum}  ${o.satirlar.length} satır  (${say || "—"})`;
}

async function oturumlariTopla(a, sinirMs) {
  const uidler = a.uid ? [a.uid] : await anahtarlar("kayitlar");
  const liste = [];
  for (const uid of uidler) {
    const oturumlar = a.oturum ? [a.oturum] : await anahtarlar(`kayitlar/${uid}`);
    for (const o of oturumlar) if (a.oturum || oturumZamani(o) >= sinirMs) liste.push({ uid, oturum: o });
  }
  return liste;
}

async function ana() {
  const a = argumanlar(process.argv.slice(2));
  if (a.yardim) { console.log("Kullanım için dosyanın başındaki açıklamaya bakın: araclar/kayit_oku.mjs"); return; }
  TOKEN = await belirtec();

  if (a.sil) {
    const [uid, oturum] = a.sil.split("/");
    if (!uid || !oturum) throw new Error("--sil <uid>/<oturum>");
    if (!a.evet) { console.log(`silinecek: kayitlar/${uid}/${oturum} (silmek için --evet ekleyin)`); return; }
    await istek(`kayitlar/${uid}/${oturum}`, "", "DELETE");
    console.log(`silindi: kayitlar/${uid}/${oturum}`);
    return;
  }

  if (a.temizle != null) {
    if (!(a.temizle >= 1)) throw new Error("--temizle en az 1 gün");
    const sinir = Date.now() - a.temizle * 86400000;
    const eski = [];
    for (const uid of await anahtarlar("kayitlar")) for (const o of await anahtarlar(`kayitlar/${uid}`)) if (oturumZamani(o) < sinir) eski.push(`${uid}/${o}`);
    console.log(`${a.temizle} günden eski oturum: ${eski.length}`);
    if (!a.evet) { if (eski.length) console.log("silmek için --evet ekleyin"); return; }
    for (const y of eski) await istek(`kayitlar/${y}`, "", "DELETE");
    console.log(`silindi: ${eski.length}`);
    return;
  }

  const sinirMs = Date.now() - a.gun * 86400000;
  const hedefler = await oturumlariTopla(a, sinirMs);
  const oturumlar = [];
  for (const h of hedefler) oturumlar.push(oturumuCoz(h.uid, h.oturum, await istek(`kayitlar/${h.uid}/${h.oturum}`)));
  let secili = oturumlar.filter((o) => o.parca > 0);
  if (a.surum) secili = secili.filter((o) => o.surum === a.surum);
  if (a.hata) secili = secili.filter((o) => o.sayim["hata"] || o.sayim["uyarı"]);
  secili.sort((x, y) => x.bas - y.bas);

  console.log(`kayitlar: ${secili.length} oturum (son ${a.gun} gün${a.hata ? ", yalnız hatalı" : ""}${a.surum ? ", sürüm " + a.surum : ""})`);
  // Aynı hata metni kaç oturumda görülmüş: en sık hatalar başta
  const hataSay = new Map();
  for (const o of secili) for (const m of new Set(o.satirlar.filter((s) => / \[(hata|uyarı)\] /.test(s)).map((s) => s.replace(/^\S+ \S+ /, "").replace(/ \(×\d+\)$/, "")))) hataSay.set(m, (hataSay.get(m) || 0) + 1);
  if (hataSay.size) {
    console.log("\nEn sık hatalar (oturum sayısı):");
    for (const [m, n] of [...hataSay].sort((x, y) => y[1] - x[1]).slice(0, 15)) console.log(`  ${String(n).padStart(3)}  ${m.slice(0, 220)}`);
  }
  console.log("\nOturumlar:");
  for (const o of secili) console.log("  " + ozetSatiri(o));
  if (a.ozet) return;

  for (const o of secili) {
    const satirlar = a.ara ? o.satirlar.filter((s) => s.toLocaleLowerCase("tr").includes(a.ara)) : o.satirlar;
    if (a.ara && !satirlar.length) continue;
    console.log(`\n==== ${ozetSatiri(o)}`);
    if (o.cihaz) console.log(`     cihaz: ${o.cihaz}`);
    for (const s of satirlar) console.log("  " + s);
  }
}

ana().catch((e) => { console.error("kayit_oku: " + String(e && e.message || e).slice(0, 300)); process.exit(1); });
