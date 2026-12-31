"""Hayalet Avcıları web paketi (GL4, 6 Aralık 2026).

Kullanıcı: oyun kendi alan adında web uygulaması olarak da yayınlansın (Apple cihazlar tarayıcıdan oynasın), reklamlı.
www/ olduğu gibi dist/web/ altına kopyalanır; ek olarak:
  - muzik/*.ogg (Opus) yanına AAC .m4a kopyası (Safari'nin eski sürümleri Opus çalamaz; muzik.js › muzikAdres seçer).
    Kopyalar dist/web-m4a-onbellek/'te saklanır, kaynak değişmedikçe yeniden kodlanmaz.
  - ads.txt kökte durur (www/ads.txt; AdSense yayıncı satırı).
Android paketine (Capacitor, www/) m4a kopyası girmez: WebView Opus çalar, AAB boyut bütçesi.

Çalıştırma:  python araclar/web_paketi.py [--cikti DİZİN]
Gerekenler: ffmpeg (PATH'te).
"""
from __future__ import annotations

import argparse
import hashlib
import shutil
import subprocess
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
WWW = KOK / "www"
VARSAYILAN_CIKTI = KOK / "dist" / "web"
ONBELLEK = KOK / "dist" / "web-m4a-onbellek"
# Web'e gerekmeyenler (Capacitor/Android'e özgü ya da geliştirme artığı)
ATLA = {"__pycache__", ".DS_Store", "Thumbs.db"}


def ozet(yol: Path) -> str:
    h = hashlib.sha1()
    with yol.open("rb") as f:
        for parca in iter(lambda: f.read(1 << 20), b""):
            h.update(parca)
    return h.hexdigest()[:16]


def m4a_yap(ogg: Path, hedef: Path) -> None:
    """Opus → AAC. Tam parçalar 128k, kısa döngü/girişler 96k. Döngü noktaları saniyeyle verildiği için ffmpeg'in
    yazdığı düzenleme listesi (encoder gecikmesi) korunur; örnekleme hızı aynı kalır (48 kHz)."""
    ONBELLEK.mkdir(parents=True, exist_ok=True)
    anahtar = ONBELLEK / f"{ogg.stem}-{ozet(ogg)}.m4a"
    if not anahtar.exists():
        hiz = "128k" if ogg.stem.endswith("-tam") else "96k"
        gecici = anahtar.with_suffix(".gecici.m4a")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(ogg), "-vn", "-c:a", "aac", "-b:a", hiz,
                        "-ar", "48000", "-movflags", "+faststart", str(gecici)], check=True)
        gecici.replace(anahtar)
    shutil.copyfile(anahtar, hedef)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--cikti", type=Path, default=VARSAYILAN_CIKTI)
    a = ap.parse_args()
    cikti: Path = a.cikti.resolve()
    if cikti == WWW.resolve() or WWW.resolve() in cikti.parents:
        print("çıktı www/ içinde olamaz", file=sys.stderr)
        return 2
    if cikti.exists():
        shutil.rmtree(cikti)
    shutil.copytree(WWW, cikti, ignore=lambda d, ad: [x for x in ad if x in ATLA])
    if not (cikti / "ads.txt").exists():
        print("uyarı: www/ads.txt yok", file=sys.stderr)
    ogglar = sorted((cikti / "muzik").glob("*.ogg"))
    for i, ogg in enumerate(ogglar, 1):
        m4a_yap(WWW / "muzik" / ogg.name, ogg.with_suffix(".m4a"))
        if i % 25 == 0 or i == len(ogglar):
            print(f"m4a {i}/{len(ogglar)}")
    toplam = sum(p.stat().st_size for p in cikti.rglob("*") if p.is_file())
    print(f"web paketi hazır: {cikti}  ({toplam / 1e6:.1f} MB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
