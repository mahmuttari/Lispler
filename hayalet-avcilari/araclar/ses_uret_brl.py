#!/usr/bin/env python3
# BRL1 (27 Aralık 2026): yardımcı birlik sesleri, ElevenLabs sound-generation (ses_uret_kule.py ile aynı yol).
# Anahtar ortamdan (ELEVENLABS_API_KEY); dosyaya yazılmaz. Çıktı www/sfx/oyun/<ad>-1.m4a
#   python araclar/ses_uret_brl.py [ad ...]
import os, sys, json, subprocess, urllib.request
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "sfx", "oyun")
SESLER = {
    "brlBoru": ("Short bright heroic toy war horn call, two rising notes, cheerful cartoon rally signal, kids game, no music bed", 1.3),
    "brlOk": ("Single cartoon bow shot: soft string twang and light arrow whoosh, kids game, clean", 0.5),
    "brlMizrak": ("Quick cartoon spear thrust: light swish ending with a soft bouncy poke, kids game, not violent", 0.5),
    "brlBuz": ("Small magic ice spell cast: sparkling frosty chime with a short airy whoosh, kids game", 0.7),
    "brlTop": ("Small cartoon hand cannon shot: round puffy pop thoomp, short, kids game, not scary", 0.6),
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
