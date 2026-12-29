#!/usr/bin/env python3
# BMR1 (29 Aralık 2026): bumerang ve pervaneli silahların sesleri, ElevenLabs sound-generation (ses_uret_kayik.py ile aynı yol).
# Anahtar ortamdan (ELEVENLABS_API_KEY); dosyaya yazılmaz. Çıktı www/sfx/oyun/<ad>-1.m4a
#   python araclar/ses_uret_bumerang.py [ad ...]
import os, sys, json, subprocess, urllib.request
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "sfx", "oyun")
SESLER = {
    "fireBumerang": ("Single soft wooden boomerang throw: quick airy whoosh with light fluttering spin, cute cartoon kids game, no music, no voice", 0.5),
    "firePervane": ("Single toy propeller blade launched: short bright whirring swish, light metal shimmer, cute cartoon kids game, no music, no voice", 0.5),
    "fireTestere": ("Single toy spinning disc launched: short round whirl swoosh with a gentle low hum, friendly cartoon kids game, no music, no voice", 0.55),
    "bumerangYakala": ("Hand catches a small wooden toy: soft friendly clap-like tap with tiny sparkle, cute cartoon kids game, no music", 0.5),
    "pervaneSek": ("Tiny bright metallic toy ricochet ting, playful and soft, cute cartoon kids game, no music", 0.5),
    "testereDon": ("Very short soft spinning top buzz pulse, round and gentle, cute cartoon kids game, no music", 0.5),
}
anahtar = os.environ.get("ELEVENLABS_API_KEY")
if not anahtar: sys.exit("ELEVENLABS_API_KEY yok")
for ad in (sys.argv[1:] or SESLER):
    metin, sure = SESLER[ad]
    istek = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation", method="POST",
        data=json.dumps({"text": metin, "duration_seconds": sure, "prompt_influence": 0.5}).encode(),
        headers={"xi-api-key": anahtar, "Content-Type": "application/json", "Accept": "audio/mpeg"})
    mp3 = os.path.join(KOK, ad + "-ham.mp3")
    with urllib.request.urlopen(istek, timeout=120) as y, open(mp3, "wb") as f: f.write(y.read())
    hedef = os.path.join(KOK, ad + "-1.m4a")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-af", "loudnorm=I=-17:TP=-1.5,afade=t=out:st=%.2f:d=0.1" % max(0, sure - 0.1),
                    "-c:a", "aac", "-b:a", "80k", hedef], check=True)
    os.remove(mp3)
    print(ad, "TAMAM", os.path.getsize(hedef), "bayt")
