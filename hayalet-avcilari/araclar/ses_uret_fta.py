#!/usr/bin/env python3
# FTA1 (21 Aralık 2026): Fotoğraf avı ses efektleri ElevenLabs sound-generation ile (CLAUDE.md: ses efektleri ElevenLabs).
# Anahtar ortamdan (ELEVENLABS_API_KEY); dosyaya yazılmaz. Çıktı www/sfx/oyun/<ad>-1.m4a (ffmpeg ile, -14 LUFS civarı).
#   python araclar/ses_uret_fta.py [ad ...]
import os, sys, json, subprocess, urllib.request
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "sfx", "oyun")
SESLER = {
    "ftaBelir": ("Magical cartoon sparkle shimmer with a short cute giggle of a tiny friendly ghost, kids game, light and bright", 1.4),
    "ftaCek": ("Cartoon instant camera shutter click with a bright flash pop and a short film winding whirr, cheerful kids game", 1.0),
    "ftaYeni": ("Happy kids game reward jingle: sparkly chimes and a short cheerful marimba rising arpeggio, new album item unlocked", 1.6),
    "ftaKac": ("Cartoon ghost zooms away with a quick whoosh and a cheeky blowing raspberry giggle, friendly, kids game", 1.0),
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
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-af", "loudnorm=I=-16:TP=-1.5,afade=t=out:st=%.2f:d=0.08" % max(0, sure - 0.08),
                    "-c:a", "aac", "-b:a", "96k", hedef], check=True)
    os.remove(mp3)
    print(ad, "TAMAM", os.path.getsize(hedef), "bayt")
