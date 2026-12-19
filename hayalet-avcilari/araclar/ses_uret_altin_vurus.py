#!/usr/bin/env python3
# SLS4 (6 Aralık 2026). Kullanıcı: "altın toplama efekti çok kötü, daha güzel bir ses belirleyip tonu ile çeşitlendirelim,
# bot atış sesi de öyle". ElevenLabs'ın 10 altın kaydı birbirinden çok farklı (cızırtılı zil, saf bip, metalik üçgen); botun
# atışının kendi sesi yok, duyulan bot mermisinin hayalete değdiğinde çalan "hit" sesi (3 ayrı çalgıdan karışık).
# Bu betik iki temiz ses üretir (rastgelelik yok, her çalıştırmada aynı dosya):
#   www/sfx/oyun/pickup-11.m4a : altın "ba-ding" — iki yükselen çan notası (Si5 → Mi6), yumuşak çan harmonikleri, cızırtısız
#   www/sfx/oyun/hit-11.m4a    : yumuşak "pok" — kısa perde düşüşlü tonal vuruş, sık çalınca yormaz
# Oyunda tek sürüm çalar; çeşitlilik yalnız perde (ses-sentez.js PERDE, altın-oran dizisi).
# Çalıştırma (hayalet-avcilari klasöründen): python araclar/ses_uret_altin_vurus.py   (ffmpeg gerekir)
import os, subprocess
import numpy as np

SR = 44100
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "sfx", "oyun")


def zarf(n, atak, sonum):
    t = np.arange(n) / SR
    a = np.minimum(1.0, t / atak)
    return a * np.exp(-t / sonum)


def can_notasi(f, sure, sonum):
    """Çan benzeri nota: temel + yumuşak harmonikler + hafif metalik kısmi (2.76x) hızlı söner."""
    n = int(SR * sure)
    t = np.arange(n) / SR
    g = (np.sin(2 * np.pi * f * t)
         + 0.30 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / (sonum * 0.6))
         + 0.10 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / (sonum * 0.4))
         + 0.12 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t / 0.035))
    return g * zarf(n, 0.002, sonum)


def altin():
    sure = 0.42
    x = np.zeros(int(SR * sure))
    n1 = can_notasi(987.77, 0.42, 0.045)          # Si5: kısa
    n2 = can_notasi(1318.51, 0.42 - 0.075, 0.13)  # Mi6: 75 ms sonra, çınlayarak söner
    x[:len(n1)] += 0.8 * n1
    b = int(SR * 0.075)
    x[b:b + len(n2)] += n2
    return x


def vurus():
    sure = 0.16
    n = int(SR * sure)
    t = np.arange(n) / SR
    f = 190 + 330 * np.exp(-t / 0.025)            # 520 Hz'den 190 Hz'e hızlı düşüş
    faz = 2 * np.pi * np.cumsum(f) / SR
    g = np.sin(faz) + 0.25 * np.sin(2 * faz) * np.exp(-t / 0.02)
    tik = np.sin(2 * np.pi * 2200 * t) * np.exp(-t / 0.003) * 0.25   # yumuşak çıt (gürültüsüz)
    return (g + tik) * zarf(n, 0.001, 0.045)


def yaz(ad, x, tepe):
    x = x / np.max(np.abs(x)) * tepe
    son = int(SR * 0.008)
    x[-son:] *= np.linspace(1, 0, son)            # sonda tık olmasın
    yol = os.path.join(KOK, ad)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-c:a", "aac", "-b:a", "96k", "-map_metadata", "-1", "-fflags", "+bitexact", yol],
                   input=x.astype(np.float32).tobytes(), check=True)
    print(ad, f"{len(x) / SR:.2f} sn", os.path.getsize(yol), "bayt")


if __name__ == "__main__":
    yaz("pickup-11.m4a", altin(), 0.80)
    yaz("hit-11.m4a", vurus(), 0.85)
