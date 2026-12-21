#!/usr/bin/env python3
# BUL3 (21 Aralık 2026): Bulmaca hareket sesleri ElevenLabs sound-generation ile (kullanıcı: "Hareketlere de ses efekti, çeşitli
# animasyonlar eklenebilir. Ses efektlerini de yine Eleven Labs ile yapalım."). Sık çalan hareketler 10 sürüm (tekrar hissi olmasın).
# Anahtar ortamdan (ELEVENLABS_API_KEY); dosyaya yazılmaz. Çıktı www/sfx/oyun/<ad>-<n>.m4a; mevcut dosyaya dokunmaz.
#   python araclar/ses_uret_bul.py [ad ...]      (--kredi: yalnız kredi sayacını yazar)
import os, sys, json, subprocess, urllib.request
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "www", "sfx", "oyun")
ORTAK = ", short clean game sound effect for a cute cozy cartoon kids puzzle game, friendly, no music, no voice"
# 12 farklılaştırıcı (sfx_oyun.py SES6 ile aynı fikir): çekirdek istem + biri
FARK = ["", ", slightly higher pitched", ", slightly lower pitched", ", softer and rounder", ", a bit brighter", ", wooden character",
        ", a little snappier", ", warm and mellow", ", with a tiny bounce", ", crisp and light", ", hollow toy block character", ", gentle and short"]
# ad: (sürüm sayısı, üretilen süre, kesilen süre, çekirdek istem)
SESLER = {
    "bulAl":    (4, 0.5, 0.22, "a tiny soft pick up pop of a cardboard jigsaw piece being lifted, light pluck"),
    "bulOtur":  (10, 0.5, 0.30, "a satisfying jigsaw puzzle piece snapping into place, soft wooden click with a tiny bright sparkle"),
    "bulKay":   (10, 0.5, 0.28, "a wooden sliding puzzle tile sliding one step on a board and stopping with a soft tock"),
    "bulDon":   (6, 0.5, 0.26, "a quick light whoosh swish of a small wooden shape spinning a quarter turn, ending with a soft tick"),
    "bulBirak": (4, 0.5, 0.22, "a small wooden puzzle piece put down softly on a table, gentle tap"),
    "bulYanlis": (4, 0.5, 0.38, "a gentle wrong answer sound, soft low double buzz boop, kind and not harsh"),
    "bulDogru": (4, 0.6, 0.50, "a correct answer chime, two quick bright rising marimba and bell notes"),
    "bulHak":   (2, 1.0, 0.90, "a sad little heart lost sound, soft descending three note xylophone with a tiny glass crack"),
    "bulSure":  (2, 0.8, 0.70, "a hurry up warning, three quick soft clock ticks getting slightly louder"),
    "bulAc":    (2, 0.9, 0.80, "a paper envelope opening with a magical sparkle shimmer, a mystery puzzle revealed"),
    "bulCoz":   (3, 2.0, 1.90, "a happy puzzle solved victory jingle, sparkly rising chimes and a cheerful short marimba flourish, ta-da"),
    "bulKart":  (6, 0.5, 0.24, "a single playing card flipped over on a table, quick soft paper flick"),
    "bulDosya": (2, 2.5, 2.40, "a grand but cute case closed fanfare, a rubber stamp thump followed by triumphant sparkly bells and a short brass ta-da"),
    "bulYildiz": (3, 0.7, 0.60, "a single shiny star awarded, bright twinkling bell ding with glitter"),
}
anahtar = os.environ.get("ELEVENLABS_API_KEY")
if not anahtar: sys.exit("ELEVENLABS_API_KEY yok")
def kredi():
    r = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": anahtar})
    d = json.load(urllib.request.urlopen(r, timeout=60))
    return d["character_count"], d["character_limit"]
bas, lim = kredi()
print("kredi sayacı", bas, "/", lim, flush=True)
if "--kredi" in sys.argv: sys.exit(0)
for ad in ([a for a in sys.argv[1:] if not a.startswith("--")] or SESLER):
    say, sure, kes, cekirdek = SESLER[ad]
    for n in range(1, say + 1):
        hedef = os.path.join(KOK, "%s-%d.m4a" % (ad, n))
        if os.path.exists(hedef): continue
        metin = cekirdek + FARK[(n - 1) % len(FARK)] + ORTAK
        istek = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", method="POST",
            data=json.dumps({"text": metin, "duration_seconds": sure, "prompt_influence": 0.55}).encode(),
            headers={"xi-api-key": anahtar, "Content-Type": "application/json"})
        mp3 = os.path.join(KOK, "%s-%d-ham.mp3" % (ad, n))
        with urllib.request.urlopen(istek, timeout=120) as y, open(mp3, "wb") as f: f.write(y.read())
        # baştaki sessizlik kırpılır, kes sn'de kesilir, son 60 ms yumuşar, mono, düzey eşitlenir
        suzgec = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.005,atrim=0:%.2f,"
                  "loudnorm=I=-17:TP=-2,areverse,afade=t=in:d=0.06,areverse" % kes)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-af", suzgec, "-ac", "1", "-ar", "44100",
                        "-c:a", "aac", "-b:a", "64k", hedef], check=True)
        os.remove(mp3)
        # kısa seslerde loudnorm tutarsız: tepe -3 dB'ye getirilir
        olcum = subprocess.run(["ffmpeg", "-hide_banner", "-i", hedef, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
        tepe = float(olcum.split("max_volume:")[1].split("dB")[0])
        gecici = hedef[:-4] + "-t.m4a"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", hedef, "-af", "volume=%.1fdB" % (-3.0 - tepe), "-ac", "1", "-ar", "44100",
                        "-c:a", "aac", "-b:a", "64k", gecici], check=True)
        os.replace(gecici, hedef)
        print(ad, n, "TAMAM", os.path.getsize(hedef), "bayt", flush=True)
son, _ = kredi()
print("kredi sayacı", son, "harcanan", son - bas)
