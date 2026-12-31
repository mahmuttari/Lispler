#!/usr/bin/env python3
# FTA1 (21 Aralık 2026): Fotoğraf avı ses efektleri ElevenLabs sound-generation ile (CLAUDE.md: ses efektleri ElevenLabs).
# Anahtar ortamdan (ELEVENLABS_API_KEY); dosyaya yazılmaz. Çıktı www/sfx/oyun/<ad>-1.m4a (ffmpeg ile, -14 LUFS civarı).
#   python araclar/ses_uret_yaris.py [ad ...]
import os, sys, json, subprocess, urllib.request
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "sfx", "oyun")
SESLER = {
    "yrsMotor": ("Cute small go-kart engine idling and revving smoothly, light toy-like buzz, seamless loop, kids game", 2.0),
    "yrsBip": ("Single short race countdown beep, clean arcade tone, kids game", 0.5),
    "yrsBasla": ("Race start: high arcade GO beep followed by a cheerful whoosh of karts accelerating, kids game", 1.4),
    "yrsTurbo": ("Cartoon speed boost: rising zippy whoosh with sparkle, kids kart game", 1.0),
    "yrsBalcik": ("Cartoon car slipping on slime: squelchy splat and a funny wobbly skid, kids game", 1.2),
    "yrsJeton": ("Single bright coin pickup ding, arcade, kids game", 0.5),
    "yrsBitis": ("Race finish: short triumphant cartoon fanfare with crowd cheer, kids game", 2.5),
    "yrsUcak": ("Cute cartoon propeller airplane takes off cheerfully, flies by with light engine hum, then soft landing touch, kids game", 5.0),
    "yrsKikir": ("Mischievous cute cartoon ghost giggling playfully, short, kids game", 1.2),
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
