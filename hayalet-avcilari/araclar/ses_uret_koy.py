#!/usr/bin/env python3
# FTA1 (21 Aralık 2026): Fotoğraf avı ses efektleri ElevenLabs sound-generation ile (CLAUDE.md: ses efektleri ElevenLabs).
# Anahtar ortamdan (ELEVENLABS_API_KEY); dosyaya yazılmaz. Çıktı www/sfx/oyun/<ad>-1.m4a (ffmpeg ile, -14 LUFS civarı).
#   python araclar/ses_uret_koy.py [ad ...]
import os, sys, json, subprocess, urllib.request
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "sfx", "oyun")
SESLER = {
    "koyKur": ("Cartoon building construction: quick hammer taps, wood thunks and a happy magical pop when finished, kids game", 1.6),
    "koySeviye": ("Kids game building upgrade: rising sparkly chime arpeggio with a soft magical whoosh and a cheerful ding", 1.6),
    "koyTopla": ("Cartoon coins collected: bright jingling coin shower with a happy sparkle, kids game reward", 1.2),
    "koyYasasin": ("Small crowd of cute cartoon villagers cheering hooray and clapping happily, kids game, short", 1.6),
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
