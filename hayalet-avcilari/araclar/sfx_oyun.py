#!/usr/bin/env python3
# Oyun efektleri (www/ses-sentez.js sentez sesleri) için ElevenLabs ses üretimi (sound-generation), 2 Aralık 2026.
# Kullanıcı: "Bomba ve elektrik efekti, dondurma efekti gibi bütün ElevenLabs'te üretilmemiş efektleri ElevenLabs'te ürettir."
# Anahtar dosyada yok: bulut ortamında vekil ekler; başka yerde ELEVENLABS_API_KEY ortam değişkeni xi-api-key başlığına konur.
#   python3 araclar/sfx_oyun.py [ad ...]        → www/sfx/oyun/<ad>-<n>.m4a (mevcut dosyaya dokunmaz)
#   python3 araclar/sfx_oyun.py --yeniden ad-n  → o dosyayı yeniden üretir (ör. bomba-1)
#   python3 araclar/sfx_oyun.py --olc           → yalnız ölçüm (kredi harcamaz), kaydı günceller
# Her dosya: baştaki sessizlik kırpılır, en fazla KES sn, son 60 ms yumuşar, mono, tepe 0,7'ye normalize (sentez tamponlarıyla
# aynı düzey; karışım SES_HACIM ile yapılır), AAC 64k. Kayıt: araclar/sfx-oyun-kayit.json (istem, sürüm, ölçüm, kredi).
import json, os, subprocess, sys, tempfile, time, urllib.request
import numpy as np
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'www', 'sfx', 'oyun')
KAYIT = os.path.join(KOK, 'araclar', 'sfx-oyun-kayit.json')
SR = 44100
ORTAK = ', short clean game sound effect for a cute cozy cartoon kids game, friendly, not scary, no music, no voice'
# ad: (öncelik grubu, [(üretilen_süre, kes_süre, istem), ...]); sürüm sayısı = liste uzunluğu
S = {
 # sık çalanlar: 3 sürüm
 'click': ('a', [
   (0.5, 0.18, 'a tiny soft button tap click, wooden plop'),
   (0.5, 0.18, 'a gentle cute ui tick, small bubble pop click'),
   (0.5, 0.18, 'a quick light finger tap on a toy button')]),
 'fire': ('a', [
   (0.5, 0.30, 'a quick cartoon pew shot from a toy ghost blaster, tiny zap'),
   (0.5, 0.30, 'a light snappy magic zip shot, bright pop and short whoosh'),
   (0.5, 0.30, 'a small bouncy plasma pew, cute short blaster')]),
 'fireBaloncuk': ('a', [
   (0.5, 0.35, 'a bubble gun shot, cute bubbly bloop with a soft pop'),
   (0.5, 0.35, 'a rising soapy bubble blow and pop, playful'),
   (0.5, 0.35, 'a springy bubble burst shot, blup blip')]),
 'fireLazer': ('a', [
   (0.5, 0.35, 'a cartoon laser blaster pew, bright falling zap'),
   (0.5, 0.35, 'a sci-fi toy ray gun zap, quick descending pew'),
   (0.5, 0.35, 'a short zippy laser beam shot, cute space blaster')]),
 'fireYesil': ('a', [
   (0.5, 0.40, 'two quick squishy green slime blaster shots, pew pew'),
   (0.5, 0.40, 'a double wet slime splat shot, quick two part squelch zap'),
   (0.5, 0.40, 'two fast gooey toy blaster pops in a row')]),
 'firePompali': ('a', [
   (0.8, 0.50, 'a cartoon shotgun blast, punchy pump boom with a short rattle, not violent'),
   (0.8, 0.50, 'a deep toy cannon boom and quick pump click, punchy'),
   (0.8, 0.50, 'a chunky cartoon scatter blast, thump with sprinkle of pellets')]),
 'hit': ('a', [
   (0.5, 0.22, 'a soft cartoon bonk thud impact, short'),
   (0.5, 0.22, 'a dull rubbery punch hit, quick thump'),
   (0.5, 0.22, 'a small bouncy smack impact, cute thwack')]),
 'kill': ('a', [
   (0.8, 0.50, 'a cute ghost defeated poof with a rising sparkle chime'),
   (0.8, 0.50, 'a little cartoon pop and twinkly upward swirl, ghost vanishing'),
   (0.8, 0.50, 'a puff of smoke pop followed by tiny sparkle, ghost banished')]),
 'pickup': ('a', [
   # 2 Aralık 2026: metalik yeni sürümler denendi; kullanıcı "önceki daha iyiydi, Mario tarzı" dedi, ilk sürümlere dönüldü.
   # Duyulma sorunu hacim (SES_HACIM 0,80) ve ses sınırı muafiyetiyle (ONCELIK) çözüldü.
   (0.5, 0.30, 'a bright little coin pickup bling, sparkly ding'),
   (0.5, 0.30, 'a cute collectible pop with a high chime'),
   (0.5, 0.30, 'a quick twinkling item grab sound, soft plink')]),
 # orta sıklıkta: 2 sürüm
 'toast': ('b', [
   (0.5, 0.25, 'a gentle notification bell ding, soft two note chime'),
   (0.5, 0.25, 'a soft friendly pop-up blip, warm little marimba tone')]),
 'damage': ('b', [
   (0.8, 0.55, 'a player takes damage, cartoon ouch bonk with a short descending wobble'),
   (0.8, 0.55, 'a soft hurt thud and a sad downward slide whistle blip')]),
 'gem': ('b', [
   (0.8, 0.60, 'a shiny gem collected, sparkling ascending glass chimes'),
   (0.8, 0.60, 'a crystal jewel pickup, quick glittery bell arpeggio')]),
 'emerald': ('b', [
   (1.0, 0.70, 'a magical emerald collected, rising shimmer with twinkling bells'),
   (1.0, 0.70, 'a precious green gem reward, swelling sparkle and glassy chimes')]),
 'buy': ('b', [
   (0.8, 0.55, 'a shop purchase, cash register ka-ching with a bright bell'),
   (0.8, 0.55, 'a cute coin drop and happy chime, buying an item')]),
 'fireBazuka': ('b', [
   (1.0, 0.65, 'a cartoon bazooka launch, deep thump and rushing whoosh'),
   (1.0, 0.65, 'a toy rocket launcher fwoomp, big soft boom and air blast')]),
 'bomba': ('a', [
   (1.5, 1.10, 'cartoon bomb explosion, punchy boom with debris, short, kid friendly game'),
   (1.5, 1.10, 'a big fluffy cartoon explosion, deep boom and rumbling falling debris')]),
 'simsek': ('a', [
   (1.2, 0.80, 'electric zap lightning crackle, sharp cartoon thunderbolt strike'),
   (1.2, 0.80, 'a crackling electric lightning bolt zap with a quick buzz and snap')]),
 'buz': ('a', [
   (1.5, 1.00, 'magical ice freeze crystallizing shimmer, glassy cracking and sparkle'),
   (1.5, 1.00, 'a frost spell freezing sound, icy crackle with a cold twinkling chime')]),
 'roket': ('b', [
   (1.5, 1.00, 'a cartoon rocket flying by, whooshing fire trail rising'),
   (1.5, 1.00, 'a small firework style rocket launch, hissing whoosh with a pop')]),
 # ZIR2 (2 Aralık 2026): zırhlı hayalete vuruş (12 sürüm, torba tekrar önler) ve zırh parçası kopup düşerken (3 sürüm)
 'zirh': ('b', [
   (0.5, 0.40, 'a bright little metal bell clink, tiny cartoon ting with a short ring'),
   (0.5, 0.40, 'a knight shield hit, solid mid pitched metal clank with a short ringing tail'),
   (0.5, 0.40, 'small riveted metal plates jingling, quick clinky rattle'),
   (0.5, 0.40, 'a light tap on a metal helmet, clear ringing ping'),
   (0.5, 0.40, 'a toy sword tapping a steel breastplate, loud crisp clang with a clear ring'),
   (0.5, 0.40, 'a tin toy armor hit, springy metallic boing clang'),
   (0.5, 0.40, 'a tiny steel anvil ting, short clean high ring'),
   (0.5, 0.40, 'a heavy iron pot lid bonk, deep dull metal clong'),
   (0.5, 0.40, 'a metal plate clink, quick double ting'),
   (0.5, 0.40, 'a tuning fork like metallic chime hit, pure ring that fades quickly'),
   (0.5, 0.40, 'an iron gate bar tapped, chunky clunk with a shimmer'),
   (0.5, 0.40, 'a small cymbal like metal splash, shimmering short clang')]),
 'zirhDus': ('b', [
   (0.8, 0.50, 'a piece of armor breaking off and clattering on the ground, metallic crash and bounce'),
   (0.8, 0.50, 'a metal plate popping off and spinning on the floor, rattling clang'),
   (0.8, 0.50, 'a cartoon knight armor piece falling, low clunk then clatter and a small ring')]),
 # ATS1 (2 Aralık 2026): hayalet atış şekilleri (hayalet-atis.js): yaydan fırlatma, büyü atışı, yuvarlanan top, dinamit fitili (kısa); patlama mevcut 'bomba'
 'firlat': ('b', [
   (0.6, 0.40, 'a cartoon lob throw, quick springy whoosh upward with a small thwip, playful'),
   (0.6, 0.40, 'a toy catapult fling, rubbery twang and a soft rising whoosh')]),
 'buyu': ('b', [
   (0.8, 0.55, 'a magic spell cast, sparkly shimmering whoosh with a little rising chime, cute wizard zap'),
   (0.8, 0.55, 'a glittery enchanted orb launched, airy swirl and a twinkling zing')]),
 'yuvarlan': ('b', [
   (0.6, 0.40, 'a heavy stone ball rolling on the ground, short low rumbling rumble with small pebble crackle'),
   (0.6, 0.40, 'a spiked boulder rolling, quick gravelly rolling rumble')]),
 'fitil': ('b', [
   (0.6, 0.40, 'a short sizzling firework fuse burning, crackling hiss with tiny sparks'),
   (0.6, 0.40, 'a candle wick fizz and crackle, quick sparkler sizzle')]),
 # seyrekler: 1 sürüm
 'boss': ('c', [(1.5, 1.20, 'a giant friendly ghost boss appearing, deep spooky rumbling growl, cartoon, not too scary')]),
 'bossDie': ('c', [(2.5, 2.00, 'a big boss ghost defeated, long dramatic cartoon fall-down wail then a triumphant sparkly chime')]),
 'unlock': ('c', [(1.2, 0.95, 'an item unlocked, magical click and bright ascending four note chime')]),
 'heart': ('c', [(1.2, 0.95, 'a heart restored, warm sweet ascending sparkle chime, healing life up')]),
 'levelUp': ('c', [(1.8, 1.40, 'a level up fanfare, cheerful rising little arpeggio with sparkle, game')]),
 'win': ('c', [(2.5, 2.10, 'a victory jingle, cheerful short triumphant fanfare with sparkles, level complete')]),
 'lose': ('c', [(2.5, 1.90, 'a game over sad descending wobbly trombone womp womp, cute and gentle')]),
 'guc': ('c', [(1.5, 1.20, 'a power up activated, rising energy whoosh with sparkly chimes, magical')]),
 'kasirga': ('c', [(2.5, 2.20, 'a whirling tornado wind swirl, rising and falling gusts, cartoon storm')]),
 'sifa': ('c', [(1.2, 0.95, 'a healing spell, soft glowing twinkles and gentle warm chime, restoring health')]),
 'gorunmez': ('c', [(1.2, 0.95, 'an invisibility spell, airy fading shimmer, magical vanishing whoosh')]),
 'gok': ('c', [(3.0, 2.60, 'a rolling thunder rumble far in the sky with a distant crack, cartoon storm')]),
 'su': ('c', [(0.8, 0.50, 'a quick water splash, small cute watery sploosh')]),
 'kopru': ('c', [(1.0, 0.75, 'a wooden bridge creaking and sliding into place, short creak and thump')]),
 'timsahCik': ('c', [(1.0, 0.75, 'a cartoon crocodile rising out of the water, splash and a low gurgle')]),
 'timsahIsir': ('c', [(0.6, 0.35, 'a cartoon crocodile snapping jaws chomp, quick snap')]),
 'yildiz': ('c', [(0.8, 0.60, 'a magical star collected, bright twinkling sparkle sweep')]),
}


def anahtar_baslik():
    k = os.environ.get('ELEVENLABS_API_KEY')
    return {'xi-api-key': k} if k else {}


def kredi():
    r = urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription', headers=anahtar_baslik())
    d = json.load(urllib.request.urlopen(r, timeout=60))
    return d['character_count'], d['character_limit']


def uret(sure, istem):
    r = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',
        data=json.dumps({'text': istem + ORTAK, 'duration_seconds': sure, 'prompt_influence': 0.55}).encode(),
        headers={'Content-Type': 'application/json', **anahtar_baslik()}, method='POST')
    return urllib.request.urlopen(r, timeout=120).read()


def coz(yol):
    ham = subprocess.run(['ffmpeg', '-v', 'error', '-i', yol, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(ham, dtype=np.float32).copy()


def isle(x, kes):
    """Baştaki sessizliği kırp, kes sn'ye sınırla, sonu yumuşat, tepeyi 0,7'ye getir."""
    tepe0 = float(np.max(np.abs(x))) if len(x) else 0.0
    if tepe0 < 1e-4:
        return None
    esik = tepe0 * 0.03  # ≈ -30 dB
    ilk = int(np.argmax(np.abs(x) > esik))
    ilk = max(0, ilk - int(SR * 0.004))
    x = x[ilk:]
    x = x[:int(SR * kes)]
    n = int(SR * 0.06)
    if len(x) > n:
        x[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
    a = int(SR * 0.002)
    x[:a] *= np.linspace(0, 1, a, dtype=np.float32)
    x = x - float(np.mean(x))
    x = x * (0.7 / float(np.max(np.abs(x))))
    return x


def yaz_m4a(x, yol):
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f:
        f.write(x.astype(np.float32).tobytes()); gecici = f.name
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', gecici,
                    '-c:a', 'aac', '-b:a', '64k', yol], check=True)
    os.unlink(gecici)
    # AAC kodlaması tepeyi şişirebilir: kodla-çöz sonrası tepe 0,75'i aşarsa kazancı düşürüp yeniden kodla
    for _ in range(3):
        t = float(np.max(np.abs(coz(yol))))
        if 0.62 <= t <= 0.78:
            break
        x = x * (0.7 / t)
        yaz_m4a_ham(x, yol)


def yaz_m4a_ham(x, yol):
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f:
        f.write(x.astype(np.float32).tobytes()); gecici = f.name
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', gecici,
                    '-c:a', 'aac', '-b:a', '64k', yol], check=True)
    os.unlink(gecici)


def olc(yol):
    x = coz(yol)
    tepe = float(np.max(np.abs(x)))
    rms = float(np.sqrt(np.mean(x ** 2)))
    ilk = int(np.argmax(np.abs(x) > tepe * 0.03))
    sp = np.abs(np.fft.rfft(x * np.hanning(len(x))))
    baskin = float(np.fft.rfftfreq(len(x), 1 / SR)[int(np.argmax(sp[1:])) + 1])
    return {'sure': round(len(x) / SR, 3), 'tepe': round(tepe, 3), 'rms_db': round(float(20 * np.log10(max(rms, 1e-9))), 1),
            'bas_sessizlik_ms': round(ilk / SR * 1000, 1), 'baskin_hz': round(baskin), 'bayt': os.path.getsize(yol)}


def kayit_oku():
    try:
        return json.load(open(KAYIT, encoding='utf-8'))
    except Exception:
        return {'sesler': {}, 'kredi': {'baslangic': None, 'son': None, 'harcanan': 0, 'limit': None}}


def kayit_yaz(k):
    # sürüm sayıları ve gruplar tarifler tablosundan (S) yenilenir
    for ad, (grup, surumler) in S.items():
        e = k['sesler'].setdefault(ad, {})
        e['grup'] = grup
        e['surum_sayisi'] = len(surumler)
        e['surumler'] = e.get('surumler') or [{} for _ in surumler]
        while len(e['surumler']) < len(surumler):
            e['surumler'].append({})
        for i, (d, kes, ist) in enumerate(surumler):
            e['surumler'][i].update({'dosya': f'sfx/oyun/{ad}-{i + 1}.m4a', 'istem': ist, 'uretilen_sure': d, 'en_cok_sure': kes})
    json.dump(k, open(KAYIT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(KAYIT, 'a').write('\n')


def main():
    arg = sys.argv[1:]
    yeniden = set()
    yalniz_olc = False
    if arg and arg[0] == '--yeniden':
        yeniden = set(arg[1:]); arg = []
    elif arg and arg[0] == '--olc':
        yalniz_olc = True; arg = []
    adlar = arg or list(S)
    os.makedirs(CIKTI, exist_ok=True)
    k = kayit_oku()
    kayit_yaz(k)
    if not yalniz_olc:
        bas, lim = kredi()
        if k['kredi']['baslangic'] is None:
            k['kredi']['baslangic'] = bas
        k['kredi']['limit'] = lim
        print('kredi sayacı', bas, '/', lim)
    for ad in (list(S) if yeniden else adlar):
        for i, (d, kes, ist) in enumerate(S[ad][1]):
            dosya = f'{ad}-{i + 1}'
            yol = os.path.join(CIKTI, dosya + '.m4a')
            if yeniden and dosya not in yeniden:
                continue
            if not yalniz_olc and (dosya in yeniden or not os.path.exists(yol)):
                try:
                    mp3 = uret(d, ist)
                except Exception as e:
                    print(dosya, 'HATA', e, getattr(e, 'read', lambda: b'')()[:300]); continue
                with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f:
                    f.write(mp3); gecici = f.name
                x = isle(coz(gecici), kes)
                os.unlink(gecici)
                if x is None:
                    print(dosya, 'BOŞ ses, atlandı'); continue
                yaz_m4a(x, yol)
            if os.path.exists(yol):
                k['sesler'][ad]['surumler'][i]['olcum'] = olc(yol)
                print(dosya, k['sesler'][ad]['surumler'][i]['olcum'])
    if not yalniz_olc:
        son, _ = kredi()
        k['kredi']['son'] = son
        k['kredi']['harcanan'] = son - k['kredi']['baslangic']
        print('kredi sayacı', son, 'harcanan', k['kredi']['harcanan'])
    json.dump(k, open(KAYIT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(KAYIT, 'a').write('\n')


main()
