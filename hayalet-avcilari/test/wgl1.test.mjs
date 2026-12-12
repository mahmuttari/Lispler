// WGL1 (7 Aralık 2026): GLTuval cephesi birim eşdeğerlik sınaması. Aynı çizim senaryosu gerçek CanvasRenderingContext2D'ye ve cepheye
// uygulanır; piksel farkı (önceden çarpılmış RGBA; 2D getImageData ↔ gl.readPixels, kareBitir'den hemen sonra) ölçülür.
// Eşik: piksellerin ≥ %99'u kanal başına ±8 içinde VE ortalama mutlak fark ≤ 1,5 (senaryo başına; AA / dönüşüm farkı payı).
// Çalıştırma: PLAYWRIGHT_MODULE=... CHROMIUM=... node test/wgl1.test.mjs   (GL_ARGS="--use-angle=d3d11 ..." ile gerçek GPU denenir)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const CIKTI = process.env.WGL_CIKTI || '';
const SAYFA = `<!doctype html><meta charset=utf-8><body><script src="gl-tuval.js"></script><script>
// tohumlu sahte rastgele (yeni kodda Math.random yok)
function tohum(s) { let x = s >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }
function kaynaklar() {
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); return c; };
  const R = {};
  R.a = mk(64, 48, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f00'); g.addColorStop(0.5, 'rgba(0,255,0,0.6)'); g.addColorStop(1, 'rgba(0,0,255,0.2)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(4, 4, 10, 10); x.fillStyle = '#000'; x.fillRect(w - 14, h - 14, 10, 10); x.clearRect(20, 18, 14, 12); });
  R.b = mk(32, 32, (x) => { x.fillStyle = '#fa0'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 0, 32, 8); });
  R.sheet = mk(128, 64, (x) => { for (let i = 0; i < 4; i++) { x.fillStyle = 'hsl(' + i * 80 + ',80%,50%)'; x.fillRect(i * 32, 0, 32, 64); x.fillStyle = '#fff'; x.fillRect(i * 32 + 8, 8, 16, 16); } });
  R.pix = mk(8, 8, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) & 1 ? '#fff' : '#06c'; x.fillRect(i, j, 1, 1); } });
  return R;
}
const SEN = {};
SEN.resim3 = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.drawImage(R.a, 10, 10); c.drawImage(R.b, 100, 20); c.drawImage(R.a, 150, 100); };
SEN.resim5 = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.drawImage(R.a, 10, 10, 128, 96); c.drawImage(R.a, 150, 10, 32, 24); c.drawImage(R.b, 100, 120, 20, 20); };
SEN.resim9 = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.drawImage(R.sheet, 32, 0, 32, 64, 10, 10, 32, 64); c.drawImage(R.sheet, 64, 0, 32, 64, 60, 10, 64, 128); c.drawImage(R.sheet, 0, 0, 32, 64, 150, 10, 16, 32); };
SEN.resimKesir = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.drawImage(R.a, 10.5, 10.25); c.drawImage(R.a, 100.3, 20.7, 50.6, 40.2); c.drawImage(R.b, 20.5, 100.5, 17.3, 17.3); };
SEN.yumusatma = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.imageSmoothingEnabled = false; c.drawImage(R.pix, 10, 10, 80, 80); c.imageSmoothingEnabled = true; c.drawImage(R.pix, 100, 10, 80, 80); c.drawImage(R.pix, 10, 100, 20, 20); };
SEN.donusum = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(80, 90); c.rotate(0.5); c.scale(1.5, 1); c.drawImage(R.a, -32, -24); c.restore(); c.save(); c.setTransform(1, 0.3, -0.2, 1, 150, 40); c.drawImage(R.b, 0, 0, 40, 40); c.restore(); c.drawImage(R.b, 200, 140); };
SEN.alfa = (c, R) => { c.fillStyle = '#e8e'; c.fillRect(0, 0, 240, 180); c.globalAlpha = 0.5; c.drawImage(R.a, 10, 10); c.fillStyle = '#00f'; c.fillRect(100, 10, 60, 60); c.globalAlpha = 0.25; c.drawImage(R.b, 90, 40, 80, 80); c.globalAlpha = 1; c.drawImage(R.b, 10, 100); };
SEN.renkler = (c) => { c.fillStyle = '#222'; c.fillRect(0, 0, 240, 180); const cs = ['red', '#0f0', '#00f8', 'rgb(255, 128, 0)', 'rgba(10,200,200,0.5)', 'hsl(200, 70%, 50%)', 'hsla(30,90%,60%,0.7)', 'rgb(10% 50% 90% / 0.4)', 'transparent', 'white']; cs.forEach((s, i) => { c.fillStyle = s; c.fillRect(8 + (i % 5) * 46, 10 + Math.floor(i / 5) * 40, 40, 34); }); };
SEN.temizle = (c, R) => { c.fillStyle = '#c33'; c.fillRect(0, 0, 240, 180); c.clearRect(20, 20, 60, 50); c.drawImage(R.b, 30, 30); c.clearRect(100, 60, 50, 50); c.save(); c.translate(180, 90); c.rotate(0.6); c.clearRect(-20, -20, 40, 40); c.restore(); };
SEN.parlak = (c, R) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.globalCompositeOperation = 'lighter'; c.drawImage(R.b, 20, 20, 80, 80); c.drawImage(R.b, 60, 40, 80, 80); c.fillStyle = 'rgba(0,80,160,0.6)'; c.fillRect(150, 10, 60, 60); c.globalCompositeOperation = 'screen'; c.fillStyle = '#a40'; c.fillRect(120, 60, 100, 80); c.drawImage(R.a, 20, 120); c.globalCompositeOperation = 'source-over'; };
SEN.silme = (c, R) => { c.fillStyle = '#3a3'; c.fillRect(0, 0, 240, 180); c.globalCompositeOperation = 'destination-out'; c.drawImage(R.b, 20, 20, 90, 90); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(120, 20, 60, 100); c.globalCompositeOperation = 'source-over'; c.drawImage(R.a, 100, 120); };
SEN.daire = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.fillStyle = '#fc0'; c.beginPath(); c.arc(60, 60, 40, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(255,0,0,0.5)'; c.beginPath(); c.arc(100.4, 70.6, 30, 0, Math.PI * 2); c.fill(); c.fillStyle = '#0f8'; c.beginPath(); c.arc(30.5, 140.5, 3, 0, 7); c.fill(); c.beginPath(); c.arc(200, 40, 0.7, 0, 7); c.fill(); };
SEN.elips = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.fillStyle = '#8cf'; c.beginPath(); c.ellipse(70, 70, 50, 20, 0.5, 0, Math.PI * 2); c.fill(); c.save(); c.translate(170, 110); c.scale(1.5, 0.6); c.fillStyle = '#f8a'; c.beginPath(); c.arc(0, 0, 30, 0, Math.PI * 2); c.fill(); c.restore(); c.save(); c.translate(60, 140); c.rotate(0.7); c.fillStyle = '#ff6'; c.beginPath(); c.ellipse(0, 0, 8, 25, 0, 0, 6.3); c.fill(); c.restore(); };
SEN.yolDikdortgen = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.fillStyle = '#6cf'; c.beginPath(); c.rect(20, 20, 80, 50); c.fill(); c.save(); c.translate(150, 90); c.rotate(0.4); c.fillStyle = '#fc6'; c.beginPath(); c.rect(-30, -20, 60, 40); c.fill(); c.restore(); };
SEN.kirp = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.save(); c.beginPath(); c.rect(30, 30, 100, 80); c.clip(); c.drawImage(R.a, 0, 0, 200, 150); c.fillStyle = 'rgba(255,255,0,0.5)'; c.fillRect(0, 0, 240, 60); c.save(); c.beginPath(); c.rect(80, 60, 100, 100); c.clip(); c.drawImage(R.b, 70, 50, 100, 100); c.restore(); c.drawImage(R.b, 100, 90); c.restore(); c.drawImage(R.b, 180, 130); };
SEN.kirpDonus = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(60, 20); c.scale(2, 1.5); c.beginPath(); c.rect(0, 0, 50, 50); c.clip(); c.drawImage(R.a, -10, -10); c.restore(); };
SEN.cizgi = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 10); c.lineTo(100, 80); c.lineTo(30, 150); c.closePath(); c.stroke(); c.strokeStyle = 'rgba(255,0,0,0.6)'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(140, 20); c.lineTo(220, 40); c.stroke(); c.strokeRect(120.5, 100.5, 80, 50); };
SEN.degrade = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); const g = c.createRadialGradient(60, 60, 0, 60, 60, 50); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 130, 130); const l = c.createLinearGradient(130, 0, 230, 0); l.addColorStop(0, '#f00'); l.addColorStop(1, '#00f'); c.fillStyle = l; c.fillRect(130, 20, 100, 60); };
SEN.metin = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.fillStyle = '#fff'; c.font = '20px sans-serif'; c.fillText('Merhaba GL', 10, 40); c.strokeStyle = '#f80'; c.lineWidth = 1; c.font = 'bold 28px serif'; c.strokeText('Kontur', 20, 90); c.textAlign = 'center'; c.fillStyle = '#8f8'; c.fillText('orta', 120, 140); };
SEN.golge = (c, R) => { c.fillStyle = '#ddd'; c.fillRect(0, 0, 240, 180); c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 10; c.shadowOffsetX = 5; c.shadowOffsetY = 5; c.drawImage(R.b, 30, 30, 60, 60); c.fillStyle = '#c00'; c.fillRect(120, 40, 50, 50); c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; c.shadowColor = 'rgba(0,0,0,0)'; c.fillStyle = '#00c'; c.fillRect(30, 120, 50, 40); };
SEN.karisik = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.drawImage(R.a, 10, 10, 100, 80); c.strokeStyle = '#ff0'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, 20); c.lineTo(180, 120); c.stroke(); c.drawImage(R.b, 60, 40, 60, 60); c.font = '24px sans-serif'; c.fillStyle = '#fff'; c.fillText('ABC', 70, 70); c.fillStyle = 'rgba(255,0,0,0.5)'; c.beginPath(); c.arc(120, 80, 40, 0, 7); c.fill(); c.strokeStyle = '#0ff'; c.beginPath(); c.moveTo(0, 150); c.lineTo(240, 100); c.stroke(); c.fillStyle = '#0a0'; c.fillRect(150, 30, 60, 60); const g = c.createLinearGradient(0, 0, 240, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 150, 240, 20); c.drawImage(R.b, 180, 140); };
SEN.karmasikKirp = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.drawImage(R.b, 5, 5); c.save(); c.beginPath(); c.arc(100, 90, 60, 0, 7); c.clip(); c.drawImage(R.a, 40, 40, 128, 96); c.fillStyle = 'rgba(255,200,0,0.6)'; c.fillRect(0, 0, 240, 90); c.globalCompositeOperation = 'lighter'; c.drawImage(R.b, 90, 60, 60, 60); c.restore(); c.drawImage(R.b, 190, 10); };
// DER1 (8 Aralık): dönüşüm altında clip(Path2D) — yolculuk nehri böyle çizilir (kamera ötelemesi + ölçek); cephe eskiden yolu
// katmanda birim dönüşümle kırpıyordu: kırpma yanlış yere düşüyor, telefonda (?webgl=1) dere suyu hiç görünmüyordu
SEN.yolKirpDonus = (c, R) => { c.fillStyle = '#4a6'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(-260, -40); c.scale(1.25, 1.25); const yol = new Path2D(); yol.moveTo(240, 30); yol.bezierCurveTo(300, 80, 220, 120, 260, 200); yol.lineTo(320, 200); yol.bezierCurveTo(280, 120, 360, 80, 300, 30); yol.closePath(); c.clip(yol); const d = c.createPattern(R.a, 'repeat'); d.setTransform(new DOMMatrix([1, 0, 0, 1, 7, 13])); c.fillStyle = d; c.fillRect(200, 0, 200, 220); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 8; c.stroke(yol); c.restore(); c.drawImage(R.b, 190, 130); };
SEN.yolKirpIc = (c, R) => { c.fillStyle = '#4a6'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(30, 10); const dis = new Path2D(); dis.rect(0, 0, 150, 150); c.clip(dis); c.scale(2, 2); const ic = new Path2D(); ic.arc(40, 40, 35, 0, 7); c.clip(ic); c.fillStyle = '#18c'; c.fillRect(-50, -50, 300, 300); c.restore(); c.drawImage(R.b, 190, 130); };
SEN.karmasikKirpSil =(c, R) => { c.fillStyle = '#c63'; c.fillRect(0, 0, 240, 180); c.save(); c.beginPath(); c.arc(100, 90, 50, 0, 7); c.clip(); c.clearRect(60, 60, 80, 60); c.restore(); c.drawImage(R.b, 180, 130); };
SEN.parlakYedek = (c, R) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.drawImage(R.b, 10, 10, 60, 60); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,100,0,0.8)'; c.lineWidth = 10; c.beginPath(); c.moveTo(20, 100); c.lineTo(220, 40); c.stroke(); c.beginPath(); c.moveTo(20, 130); c.lineTo(220, 70); c.stroke(); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#0f0'; c.lineWidth = 4; c.beginPath(); c.moveTo(30, 160); c.lineTo(210, 160); c.stroke(); c.drawImage(R.b, 100, 20, 60, 60); };
SEN.kaynakTasma = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.drawImage(R.a, -10, -10, 32, 32, 10, 10, 64, 64); c.drawImage(R.a, 40, 30, 50, 50, 100, 10, 100, 100); c.drawImage(R.a, 32, 24, -32, -24, 100, 120, 64, 48); c.drawImage(R.b, 0, 0, 32, 32, 200, 150, -30, -30); };
SEN.durum = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); c.save(); c.fillStyle = '#f00'; c.globalAlpha = 0.5; c.translate(50, 50); c.save(); c.fillStyle = '#0f0'; c.rotate(0.3); c.fillRect(0, 0, 40, 40); c.restore(); c.fillRect(0, 0, 40, 40); c.restore(); c.fillRect(150, 100, 40, 40); c.restore(); c.restore(); c.drawImage(R.b, 100, 100); };
SEN.rastgele = (c, R) => {
  const r = tohum(12345); c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180);
  for (let i = 0; i < 160; i++) {
    c.save(); c.translate(r() * 240, r() * 180); if (r() < 0.5) c.rotate(r() * 6.28); if (r() < 0.3) c.scale(0.5 + r(), 0.5 + r());
    c.globalAlpha = r() < 0.7 ? 1 : 0.2 + r() * 0.6; if (r() < 0.15) c.globalCompositeOperation = 'lighter';
    if (r() < 0.12) { c.beginPath(); c.rect(-20, -20, 40, 40); c.clip(); }
    const t = r();
    if (t < 0.35) c.drawImage(r() < 0.5 ? R.a : R.b, -16, -12, 10 + r() * 40, 10 + r() * 30);
    else if (t < 0.55) { c.fillStyle = 'hsl(' + ((r() * 360) | 0) + ',70%,55%)'; c.fillRect(-10, -8, 6 + r() * 30, 6 + r() * 30); }
    else if (t < 0.7) { c.fillStyle = 'rgba(' + ((r() * 255) | 0) + ',100,200,0.6)'; c.beginPath(); c.arc(0, 0, 3 + r() * 20, 0, 6.3); c.fill(); }
    else if (t < 0.8) { c.strokeStyle = '#fff'; c.lineWidth = 1 + r() * 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(r() * 60 - 30, r() * 60 - 30); c.stroke(); }
    else if (t < 0.88) { c.fillStyle = '#fff'; c.font = '14px sans-serif'; c.fillText('x' + i, 0, 0); }
    else if (t < 0.94) c.clearRect(-5, -5, 12, 12);
    else { const g = c.createRadialGradient(0, 0, 0, 0, 0, 20); g.addColorStop(0, 'rgba(255,255,0,0.9)'); g.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g; c.fillRect(-20, -20, 40, 40); }
    c.restore();
  }
};
SEN.desen = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); const d = c.createPattern(R.a, 'repeat'); c.fillStyle = d; c.fillRect(10, 10, 100, 70); c.save(); c.translate(7.3, 5.1); c.fillRect(120, 10, 100, 70); c.restore(); const d2 = c.createPattern(R.b, 'repeat'); d2.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 3, 2])); c.fillStyle = d2; c.beginPath(); c.rect(10, 100, 100, 60); c.fill(); c.save(); c.scale(1.5, 1.5); c.fillRect(80, 70, 40, 30); c.restore(); c.globalAlpha = 0.5; c.fillRect(130, 100, 80, 60); };
SEN.degrade2 = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); let g = c.createRadialGradient(60, 60, 0, 60, 60, 50); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,128,0,0.5)'); g.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 130, 130); c.save(); c.translate(160, 50); c.scale(1.3, 0.8); const g2 = c.createRadialGradient(0, 0, 0, 0, 0, 30); g2.addColorStop(0, '#0ff'); g2.addColorStop(1, 'rgba(0,255,255,0)'); c.fillStyle = g2; c.fillRect(-40, -40, 80, 80); c.restore(); const l = c.createLinearGradient(10, 0, 110, 0); l.addColorStop(0, '#f00'); l.addColorStop(0.5, '#ff0'); l.addColorStop(1, 'rgba(0,0,255,0.3)'); c.fillStyle = l; c.fillRect(10, 130, 100, 30); const l2 = c.createLinearGradient(130, 130, 220, 170); l2.addColorStop(0, 'rgba(255,255,255,0)'); l2.addColorStop(1, '#fff'); c.fillStyle = l2; c.beginPath(); c.rect(130, 130, 90, 40); c.fill(); c.globalCompositeOperation = 'lighter'; const g3 = c.createRadialGradient(100, 100, 0, 100, 100, 40); g3.addColorStop(0, 'rgba(0,255,0,0.8)'); g3.addColorStop(1, 'rgba(0,255,0,0)'); c.fillStyle = g3; c.fillRect(60, 60, 80, 80); };
SEN.metin2 = (c) => { c.fillStyle = '#446'; c.fillRect(0, 0, 240, 180); c.font = '800 12px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#000'; c.fillStyle = '#67e8f9'; c.strokeText('🤖 Bot', 60, 30); c.fillText('🤖 Bot', 60, 30); c.save(); c.scale(2, 2); c.font = '10px sans-serif'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText('ölçekli', 60, 20); c.restore(); c.globalAlpha = 0.5; c.font = '24px serif'; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillStyle = '#ff0'; c.fillText('Sağ 123', 230, 80); c.globalAlpha = 1; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = 'bold 16px monospace'; c.fillStyle = 'rgba(255,100,100,0.8)'; c.fillText('x=12.5', 20.4, 140.6); c.save(); c.translate(150, 150); c.rotate(0.5); c.fillText('dönük', 0, 0); c.restore(); };
SEN.cizgi2 = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(10, 10.5); c.lineTo(110, 10.5); c.moveTo(10, 20); c.lineTo(110, 24); c.stroke(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,200,0,0.7)'; c.beginPath(); c.moveTo(20, 40); c.lineTo(60, 80); c.lineTo(100, 40); c.lineTo(130, 90); c.stroke(); c.strokeStyle = '#0f8'; c.lineWidth = 4; c.beginPath(); c.moveTo(150, 30); c.lineTo(200, 30); c.lineTo(200, 80); c.closePath(); c.stroke(); c.strokeStyle = '#f0f'; c.lineWidth = 3; c.beginPath(); c.arc(60, 130, 30, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(130, 130, 25, 0.3, 2.5); c.stroke(); c.strokeStyle = '#8cf'; c.lineWidth = 2; c.beginPath(); c.moveTo(160, 110); c.quadraticCurveTo(190, 90, 220, 120); c.bezierCurveTo(200, 150, 180, 170, 160, 150); c.stroke(); c.lineCap = 'square'; c.lineWidth = 6; c.strokeStyle = '#fa0'; c.beginPath(); c.moveTo(140, 175); c.lineTo(230, 175); c.stroke(); c.strokeRect(15.5, 160.5, 30, 15); c.lineCap = 'butt'; c.strokeStyle = '#f66'; c.lineWidth = 3; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(10, 95); c.lineTo(230, 95); c.stroke(); };
SEN.cizgiYedek = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(20, 20); c.lineTo(100, 40); c.lineTo(30, 70); c.stroke(); c.lineCap = 'butt'; c.lineJoin = 'miter'; c.lineWidth = 6; c.strokeStyle = '#ff0'; c.beginPath(); c.moveTo(140, 20); c.lineTo(200, 60); c.lineTo(140, 62); c.stroke(); c.save(); c.scale(3, 1); c.strokeStyle = '#0ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 120); c.lineTo(60, 150); c.stroke(); c.restore(); };
SEN.poligon = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.fillStyle = '#6cf'; c.beginPath(); c.moveTo(20, 20); c.lineTo(100, 30); c.lineTo(60, 90); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,128,0,0.6)'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(160 + 40 * Math.cos(a), 60 + 40 * Math.sin(a)); } c.closePath(); c.fill(); c.fillStyle = '#8f8'; c.beginPath(); c.moveTo(60, 140); c.arc(60, 140, 35, -0.5, 1.5); c.closePath(); c.fill(); c.fillStyle = '#f8f'; c.beginPath(); c.moveTo(130, 120); c.lineTo(150, 170); c.lineTo(170, 130); c.lineTo(190, 170); c.lineTo(210, 120); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(220.5, 20.5); c.lineTo(223.2, 22.1); c.lineTo(221, 24); c.fill(); };
SEN.karisik2 = (c, R) => { c.fillStyle = '#334'; c.fillRect(0, 0, 240, 180); const d = c.createPattern(R.a, 'repeat'); c.fillStyle = d; c.fillRect(0, 0, 240, 90); c.drawImage(R.b, 30, 30); c.strokeStyle = '#ff0'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 20); c.lineTo(230, 120); c.stroke(); c.font = '20px sans-serif'; c.fillStyle = '#fff'; c.fillText('Merhaba', 40, 60); c.fillStyle = 'rgba(255,0,0,0.5)'; c.beginPath(); c.moveTo(100, 100); c.lineTo(180, 110); c.lineTo(140, 170); c.fill(); const g = c.createRadialGradient(120, 90, 0, 120, 90, 60); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(60, 30, 120, 120); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(0,128,255,0.7)'; c.lineWidth = 8; c.beginPath(); c.arc(120, 90, 50, 0, 7); c.stroke(); c.drawImage(R.b, 190, 130); };
SEN.poligon2 = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.fillStyle = '#fc4'; c.beginPath(); const a = 22, b = 12; c.moveTo(0 + 50, -a + 50); c.lineTo(b + 50, -b + 50); c.lineTo(a + 50, 0 + 50); c.lineTo(b + 50, b + 50); c.lineTo(0 + 50, a + 50); c.lineTo(-b + 50, b + 50); c.lineTo(-a + 50, 0 + 50); c.lineTo(-b + 50, -b + 50); c.closePath(); c.fill(); c.fillStyle = 'rgba(80,200,255,0.7)'; c.beginPath(); c.moveTo(110, 20); c.lineTo(190, 20); c.lineTo(190, 80); c.lineTo(150, 50); c.lineTo(110, 80); c.closePath(); c.fill(); c.fillStyle = '#f66'; c.beginPath(); c.roundRect(20, 100, 80, 40, 10); c.fill(); c.fillStyle = '#6f6'; c.beginPath(); c.roundRect(120, 100, 90, 50, [20, 5, 20, 5]); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.roundRect(120.5, 100.5, 90, 50, 12); c.stroke(); c.beginPath(); c.fill(); c.stroke(); c.fillStyle = '#f0f'; c.beginPath(); c.moveTo(20, 160); c.lineTo(40, 175); c.lineTo(60, 160); c.lineTo(40, 168); c.fill(); };
SEN.halkaDolgu = (c) => { c.fillStyle = '#223'; c.fillRect(0, 0, 240, 180); c.save(); c.translate(60, 60); const g = c.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, 'rgba(255,200,0,0.9)'); g.addColorStop(1, 'rgba(255,200,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 40, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(100, 0, 60, 0, 7); const g2 = c.createRadialGradient(100, 0, 0, 100, 0, 30); g2.addColorStop(0, '#0ff'); g2.addColorStop(1, '#0ff0'); c.fillStyle = g2; c.fill(); c.restore(); };
function karsilastir(ad, W, H) {
  W = W || 240; H = H || 180;
  const R = kaynaklar();
  const a = document.createElement('canvas'); a.width = W; a.height = H; const c2 = a.getContext('2d');
  SEN[ad](c2, R);
  const A = c2.getImageData(0, 0, W, H).data;
  const b = document.createElement('canvas'); b.width = W; b.height = H;
  const cg = GLTuval.kur(b, {});
  if (!cg) return { ad, hata: 'cephe yok: ' + GLTuval.neden };
  const R2 = kaynaklar();
  let hata = '';
  try { SEN[ad](cg, R2); cg.kareBitir(); } catch (e) { hata = String(e && e.stack || e); }
  const gl = cg._gl, G = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, G);
  let iyi = 0, topl = 0, mx = 0; const fark = new Uint8ClampedArray(W * H * 4), gl2 = new Uint8ClampedArray(W * H * 4), d2 = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, al = A[i + 3];
    let m = 0;
    for (let k = 0; k < 4; k++) {
      const p = k < 3 ? Math.round(A[i + k] * al / 255) : al, q = G[j + k]; // 2D: önceden çarpılmış
      d2[i + k] = p; gl2[i + k] = q;
      const f = Math.abs(p - q); topl += f; if (f > m) m = f;
    }
    d2[i + 3] = 255; gl2[i + 3] = 255;
    if (m <= 8) iyi++; if (m > mx) mx = m;
    fark[i] = Math.min(255, m * 8); fark[i + 1] = fark[i]; fark[i + 2] = fark[i]; fark[i + 3] = 255;
  }
  const out = { ad, pct: +(iyi / (W * H) * 100).toFixed(2), ort: +(topl / (W * H * 4)).toFixed(3), max: mx, hata, sayac: JSON.stringify(GLTuval.sayac) };
  const png = (arr) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(arr, W, H), 0, 0); return c.toDataURL('image/png'); };
  out.png = { d2: png(d2), gl: png(gl2), fark: png(fark) };
  cg.baglamiKaybet && cg.baglamiKaybet();
  return out;
}
</script>`;
// Eşikler [pct, ort]: varsayılan [99, 1.5]. 'rastgele': dönmüş/ölçekli sprite ve dikdörtgenlerin kenarında 2D yumuşatma yapar, cephe yapmaz (bilinen fark)
// 'metin2': yerli metin piksele hizalı (en çok 0,5 px kayma); 'cizgi2': yerli çizgi/halka kenar yumuşatması 2D'den az farklı
// Yazılım 2D (CPU) hızlandırmasında 2D'nin süzgeç/kenar hesabı GPU'dan farklıdır: 'yumusatma' (büyütülmüş küçük desen), 'karisik2', 'rastgele' için payı geniş tutulmuştur
const ESIK = { rastgele: [94, 1.1], metin2: [98, 0.5], cizgi2: [97, 0.5], yumusatma: [95, 0.5], karisik2: [97, 0.4] };
const TUR = { '.js': 'text/javascript', '.html': 'text/html' };
const sunucu = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(SAYFA); }
  // Kurulu Chrome (CHROMIUM) /favicon.ico ister; 404 "sayfa hatası" sayılıp 36/36 geçse de sınamayı düşürüyordu (8 Aralık, 1. bilgisayar)
  if (u.pathname === '/favicon.ico') { r.writeHead(204); return r.end(); }
  const f = path.join(WWW, decodeURIComponent(u.pathname).replace(/^\/+/, ''));
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/?webgl=zorla`;
const arglar = (process.env.GL_ARGS || '--enable-unsafe-swiftshader').split(' ').filter(Boolean);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: arglar });
const p = await b.newPage({ viewport: { width: 400, height: 300 } });
const hatalar = [];
p.on('pageerror', (e) => hatalar.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') hatalar.push('[' + m.type() + '] ' + m.text()); });
await p.goto(adres, { waitUntil: 'load' });
const adlar = await p.evaluate(() => Object.keys(SEN));
const bilgi = await p.evaluate(() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); if (!g) return 'webgl2 yok'; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'bilinmiyor'; });
console.log('çizici:', bilgi);
const sonuc = [];
let gecen = 0;
for (const ad of adlar) {
  const s = await p.evaluate((a) => karsilastir(a), ad);
  const esik = ESIK[ad] || [99, 1.5];
  const tamam = !s.hata && s.pct >= esik[0] && s.ort <= esik[1];
  if (tamam) gecen++;
  sonuc.push(s);
  console.log(`${tamam ? '✓' : '✗'} ${ad.padEnd(18)} pct=${s.pct} ort=${s.ort} max=${s.max} ${s.hata ? 'HATA ' + s.hata.split('\n')[0] : ''}`);
  if (CIKTI && s.png) for (const k of ['d2', 'gl', 'fark']) fs.writeFileSync(path.join(CIKTI, `wgl1-${ad}-${k}.png`), Buffer.from(s.png[k].split(',')[1], 'base64'));
}
console.log(`\n${gecen}/${adlar.length} geçti`);
if (hatalar.length) console.log('sayfa hataları:', hatalar.slice(0, 10));
await b.close(); sunucu.close();
process.exit(gecen === adlar.length && !hatalar.some((h) => !/GPU stall|swiftshader|GroupMarker/i.test(h)) ? 0 : 1);
