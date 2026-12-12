#!/usr/bin/env python3
"""Model ile paftayı karşılaştırır (kredisiz): levha + siluet puanları.

  python3 araclar/model_karsilastir.py <pafta.png> <model.glb> [--cikis klasor] [--render-yok] [--on +X] [--gorunus tr|ms] [--ornek 16]

1. GLB'yi paftanın açılarından render eder (araclar/blender/glb_alti_gorunus.py; aynı anda tek Blender: başka Blender
   çalışıyorsa bitmesini bekler). --render-yok: <cikis>/render içindeki eski render'ları kullanır.
2. Paftayı görünüşlere böler (araclar/pafta.py), her görünüşte siluet örtüşmesini (IoU) ve en/boy farkını ölçer;
   üst görünüşte ayna da denenir (paftanın üst görünüşü bazen ters yöndendir).
3. Levha: üst satır pafta, alt satır model (pafta fonu üstünde), altında puan. <cikis>/karsilastirma.png, <cikis>/puan.json
Varsayılan çıkış: scratchpad yoksa /tmp/model-karsilastir/<glb adı>.

Puan okuma: IoU ≥ 0,85 siluet iyi; 0,75-0,85 oran ya da çıkıntı farkı var; < 0,75 biçim farklı. oran_fark_yuzde en/boy farkı (+ model daha geniş).
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pafta as P  # noqa: E402

KOK = Path(__file__).resolve().parent.parent
BETIK = KOK / "araclar/blender/glb_alti_gorunus.py"


def blender_bekle():
    while subprocess.run(["pgrep", "-x", "blender"], capture_output=True).returncode == 0:
        print("başka Blender çalışıyor, bekleniyor…", flush=True)
        time.sleep(10)


def render(glb, kl, on, gorunus, ornek):
    blender_bekle()
    r = subprocess.run(["blender", "-b", "-P", str(BETIK), "--", str(glb), str(kl), f"on={on}", f"gorunus={gorunus}",
                        f"ornek={ornek}", "oyun=1"], capture_output=True, text=True)
    if r.returncode != 0 or "GORUNUS" not in r.stdout:
        print(r.stdout[-3000:], r.stderr[-2000:])
        raise SystemExit("render başarısız")


def yazi_tipi(boy):
    for y in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"):
        if os.path.exists(y):
            return ImageFont.truetype(y, boy)
    return ImageFont.load_default()


def sigdir(im, h):
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)


def kirp_alfa(im):
    a = np.asarray(im)[..., 3]
    ys, xs = np.where(a > 8)
    if len(ys) == 0:
        return im
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    pafta, glb = Path(argv[0]), Path(argv[1])
    def sec(ad, vars_):
        return argv[argv.index(ad) + 1] if ad in argv else vars_
    S = os.environ.get("SCRATCHPAD") or "/tmp/model-karsilastir"
    cik = Path(sec("--cikis", f"{S}/{glb.stem}"))
    on, gorunus, ornek = sec("--on", "+X"), sec("--gorunus", "tr"), sec("--ornek", "16")
    rk = cik / "render"
    if "--render-yok" not in argv:
        render(glb, rk, on, gorunus, ornek)
    gor = P.gorunusler(pafta)
    fon = tuple(int(v) for v in P.fon_rengi(np.asarray(Image.open(pafta).convert("RGB")).astype(int)))
    H = 230
    sutun = []
    puan = {}
    for ad, g, m in gor:
        rp = rk / f"{ad}.png"
        if not rp.exists():
            continue
        ri = Image.open(rp).convert("RGBA")
        rm = np.asarray(ri)[..., 3] > 127
        p = P.iou(m, rm, ayna_dene=(ad == "ust"))
        puan[ad] = p
        model = Image.new("RGBA", ri.size, fon + (255,))
        model.alpha_composite(ri)
        model = model.crop(Image.fromarray((rm * 255).astype(np.uint8)).getbbox() or (0, 0, ri.width, ri.height))
        if p["ayna"]:
            model = model.transpose(Image.FLIP_LEFT_RIGHT)
        sutun.append((ad, sigdir(g, H), sigdir(model.convert("RGB"), H), p))
    if not sutun:
        raise SystemExit("eşleşen görünüş yok")
    gen = [max(a.width, b.width) + 24 for _, a, b, _ in sutun]
    lev = Image.new("RGB", (sum(gen), 2 * H + 110), fon)
    d = ImageDraw.Draw(lev)
    f1, f2 = yazi_tipi(20), yazi_tipi(17)
    x = 0
    for (ad, a, b, p), w in zip(sutun, gen):
        lev.paste(a, (x + (w - a.width) // 2, 30))
        lev.paste(b, (x + (w - b.width) // 2, H + 50))
        d.text((x + 10, 4), ad, fill=(40, 40, 60), font=f1)
        renk = (20, 120, 40) if p["iou"] >= 0.85 else (170, 110, 0) if p["iou"] >= 0.75 else (180, 30, 30)
        d.text((x + 10, 2 * H + 62), f"IoU {p['iou']:.2f}  oran {p['oran_fark_yuzde']:+.0f}%" + ("  (ayna)" if p["ayna"] else ""), fill=renk, font=f2)
        x += w
    d.text((6, 2 * H + 86), f"{glb.name} / {pafta.name}   ortalama IoU {np.mean([p['iou'] for p in puan.values()]):.3f}   üst: pafta, alt: model",
           fill=(40, 40, 60), font=f2)
    cik.mkdir(parents=True, exist_ok=True)
    lev.save(cik / "karsilastirma.png")
    if (rk / "oyun.png").exists():
        o = kirp_alfa(Image.open(rk / "oyun.png").convert("RGBA"))
        for boy in (90,):
            k = o.resize((max(1, round(o.width * boy / o.height)), boy), Image.LANCZOS)
            t = Image.new("RGBA", (k.width + 20, boy + 20), (58, 52, 46, 255))
            t.alpha_composite(k, (10, 10))
            t.convert("RGB").save(cik / f"oyun-{boy}px.png")
    ort = float(np.mean([p["iou"] for p in puan.values()]))
    (cik / "puan.json").write_text(json.dumps({"pafta": str(pafta), "model": str(glb), "ortalama_iou": round(ort, 3), "gorunus": puan},
                                              ensure_ascii=False, indent=1))
    for ad, p in puan.items():
        print(f"{ad:15s} IoU {p['iou']:.3f}  oran farkı {p['oran_fark_yuzde']:+6.1f}%{'  ayna' if p['ayna'] else ''}")
    print(f"ortalama IoU {ort:.3f}\nlevha: {cik / 'karsilastirma.png'}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
