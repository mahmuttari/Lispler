#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""BMD1: Hayalet Avcıları 52 boss için Meshy model paftası istem dosyası üretir."""

import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
ULKELER_JS = KOK / "www" / "ulkeler.js"
CIKTI = KOK / "gorsel" / "hammeshy" / "BOSS-MODEL-ISTEM.md"

INGILIZCE = {
    "TR": "Turkey",
    "UA": "Ukraine",
    "PL": "Poland",
    "DE": "Germany",
    "GB": "United Kingdom",
    "FR": "France",
    "IT": "Italy",
    "ES": "Spain",
    "MA": "Morocco",
    "DZ": "Algeria",
    "CI": "Ivory Coast",
    "GH": "Ghana",
    "NG": "Nigeria",
    "CD": "DR Congo",
    "AO": "Angola",
    "ZA": "South Africa",
    "MZ": "Mozambique",
    "MG": "Madagascar",
    "TZ": "Tanzania",
    "UG": "Uganda",
    "KE": "Kenya",
    "ET": "Ethiopia",
    "SD": "Sudan",
    "EG": "Egypt",
    "YE": "Yemen",
    "SA": "Saudi Arabia",
    "PS": "Palestine",
    "IQ": "Iraq",
    "IR": "Iran",
    "UZ": "Uzbekistan",
    "AF": "Afghanistan",
    "PK": "Pakistan",
    "IN": "India",
    "BD": "Bangladesh",
    "MM": "Myanmar",
    "TH": "Thailand",
    "MY": "Malaysia",
    "ID": "Indonesia",
    "PH": "Philippines",
    "VN": "Vietnam",
    "CN": "China",
    "KR": "South Korea",
    "JP": "Japan",
    "RU": "Russia",
    "CA": "Canada",
    "US": "United States",
    "MX": "Mexico",
    "CO": "Colombia",
    "PE": "Peru",
    "BR": "Brazil",
    "AR": "Argentina",
}

ULKE_RE = re.compile(
    r'U\(\s*"([A-Z]{2})"\s*,\s*"[^"]*"\s*,\s*t\(\s*"([^"]*)"\s*\)\s*,\s*t\(\s*"([^"]*)"\s*\)'
)


def ulkeleri_oku():
    metin = ULKELER_JS.read_text(encoding="utf-8")
    sonuc = []
    for m in ULKE_RE.finditer(metin):
        kod, _ulke_tr, boss_tr = m.group(1), m.group(2), m.group(3)
        sonuc.append((kod, boss_tr))
    return sonuc


def ingilizce_istem(ulke_en, boss_tr, klasik=False):
    if klasik:
        kimlik = (
            "Kids' cartoon ghost-hunting game, the BOSS ghost: "
            "a crowned king ghost: red chubby ghost body, golden crown with a red gem, no clothes."
        )
        kostum = (
            "Recreate EXACTLY the character in the attached image (the game's current 2D boss art): "
            "same red chubby ghost body with a wavy skirt-like bottom edge instead of legs (it floats), "
            "same big round yellow eyes and small open \"o\" mouth, NO arms (a simple rounded ghost shape "
            "without any glow), and the SAME golden crown with a red gem as in the attached image; keep every element, "
            "simplify only tiny details."
        )
    else:
        kimlik = (
            "Kids' cartoon ghost-hunting game, the BOSS ghost of "
            + ulke_en
            + " called \""
            + boss_tr
            + "\"."
        )
        kostum = (
            "Recreate EXACTLY the character in the attached image (the game's current 2D boss art): "
            "same red chubby ghost body with a wavy skirt-like bottom edge instead of legs (it floats), "
            "same big round yellow eyes and small open \"o\" mouth, same two short stubby rounded arms, "
            "and the SAME traditional costume, headwear, patterns, colours and accessories of "
            + ulke_en
            + " as in the attached image; keep every costume element, simplify only tiny details."
        )

    parcalar = [
        "CHARACTER MODEL SHEET (turnaround) for a 3D modeler. " + kimlik,
        kostum,
        "Chunky toy-like proportions, round and soft, friendly-funny, not scary; "
        + ("" if klasik else "arms slightly away from the body (not touching the torso) so a modeler can separate them; ")
        + "the body bottom edge clearly visible; solid volume (front-to-back depth about 70% of width).",
        "NO text, NO letters, NO logos, NO flags with text, NO weapons; OPAQUE image, "
        "plain flat light grey background (#d9d9d9); NO labels, NO grid, NO frames, NO floor shadow.",
        "LAYOUT: four ORTHOGRAPHIC views (no perspective) of the same character side by side, "
        "left to right: 1) FRONT, 2) SIDE profile (facing right), 3) BACK, 4) THREE-QUARTER view "
        "from the front-left and slightly above. Same scale, same height, generous spacing so nothing "
        "touches. Glossy stylized 3D render look (soft clay/vinyl toy, saturated but soft colours, "
        "soft studio light from the upper left). The back view must show the back of the costume "
        "(not a mirrored front). The attached image is the design source; copy its design, not its "
        "flat 2D drawing style.",
    ]
    return " ".join(parcalar)


def bolum_yaz(kod, ekler, istem):
    return (
        "### " + kod + "\n"
        "\n"
        "Ekler: " + ekler + "\n"
        "\n"
        "```\n"
        + istem + "\n"
        "```\n"
    )


def main():
    ulkeler = ulkeleri_oku()
    if len(ulkeler) != 51:
        sys.exit("HATA: ulkeler.js'te 51 ülke bekleniyordu, bulunan: %d" % len(ulkeler))

    eksik = [k for k, _ in ulkeler if k not in INGILIZCE]
    if eksik:
        sys.exit("HATA: İngilizce ad sözlüğünde eksik kodlar: " + ", ".join(eksik))

    parcalar = []
    parcalar.append("# Hayalet Avcıları: boss modelleri için Meshy paftaları (BMD1)\n")
    parcalar.append(
        "Kullanıcı 10 Aralık 2026'da istedi: *\"Büyük Bosları da 3d ye çevirelim tamamını "
        "atışları da 3d olsun\"*; kapsam sorusuna yanıtı: \"52 bossun tamamı\". "
        "Pafta oyuna girmez; Meshy çoklu görünüş girdisidir "
        "(`araclar/meshy_girdi.py boss-<kod>`). Oyuna Meshy modelinden fırınlanan "
        "8 yön × 3 satır sayfa girer (`araclar/boss_kare.mjs`).\n"
    )
    parcalar.append(
        "Üretim (çalışma klasörü `hayalet-avcilari/`):\n"
        "`CODEX_HOME=~/.codex-chatgpt CODEX_ISTEM=hammeshy/BOSS-MODEL-ISTEM.md "
        "CODEX_CIKIS=gorsel/hammeshy/pafta python araclar/codex_gorsel.py "
        "boss-klasik boss-TR ...`\n"
    )

    parcalar.append(
        bolum_yaz(
            "boss-klasik",
            "`www/gorsel/hayalet-boss.webp`",
            ingilizce_istem("", "", klasik=True),
        )
    )

    for kod, boss_tr in ulkeler:
        parcalar.append(
            bolum_yaz(
                "boss-" + kod,
                "`www/gorsel/boss-" + kod + ".webp`",
                ingilizce_istem(INGILIZCE[kod], boss_tr, klasik=False),
            )
        )

    CIKTI.parent.mkdir(parents=True, exist_ok=True)
    with open(CIKTI, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(parcalar))

    toplam = 1 + len(ulkeler)
    print("Yazıldı: %s (%d bölüm)" % (CIKTI, toplam))


if __name__ == "__main__":
    main()
