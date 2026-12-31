#!/usr/bin/env python3
# ARS2 (13 Aralık 2026, kullanıcı: "araç sesleri sinir bozucu bir şekilde kendi içinde tekrar edip duruyor, araç ivmelenme sürüş ve
# yavaşlama olarak üç fasılalı çalışsın"): her araç türü için ElevenLabs ile üç evrenin sesleri üretilir:
#   aracIvme<Tur>-1.m4a (tek seferlik), aracSurus<Tur>-1..3.m4a (kusursuz döngü, küçük farklı üç sürüm), aracYavas<Tur>-1.m4a (tek seferlik).
# Oyun (www/arac.js) sürüş evresinde bu üç klipten tohumlu rastgele parçalar çalar.
#   python3 araclar/sfx_arac_evre.py [--tur tank,cip] [--kuru]   → eksik dosyaları üretir (mevcut dosyaya dokunmaz)
#   python3 araclar/sfx_arac_evre.py --yeniden aracSurusTank-2 … → yalnız verilen dosyaları yeniden üretir
# Anahtar yalnız ortam değişkeninden (sfx_oyun.anahtar_baslik); hiçbir zaman yazdırılmaz. sfx_oyun.py değiştirilmez.
import os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfx_oyun  # noqa: E402
from sfx_oyun import uret, coz, isle, yaz_m4a, kredi, kayit_oku, kayit_yaz, SR  # noqa: E402,F401

TURLER = {
 'tank': 'chunky toy tank diesel engine with soft track clatter',
 'cip': 'small cartoon jeep petrol engine',
 'vakum': 'cartoon ghost vacuum truck, engine plus a whirring suction fan',
 'robot': 'big toy robot walker, servo whine and soft mechanical hum',
 'hover': 'toy hovercraft, big fan whoosh and air cushion hiss (soft, not harsh)',
 'motor': 'cartoon sidecar motorcycle, small two stroke engine putt putt',
 'heli': 'toy helicopter, rotor wop wop and turbine hum',
 'zeplin': 'slow airship, gentle propeller drone and soft hum',
 'jet': 'toy jet, turbine whine and soft jet roar (kid friendly, not loud)',
 'hali': 'magic flying carpet, airy magical whoosh with soft shimmering chimes, no engine',
}
SURUS_FARK = ['steady even cruising', 'cruising with a slight gentle variation', 'cruising, a bit more distant and smooth']


def buyuk(k):
    return k[0].upper() + k[1:]


def tarifler(turler):
    """(ad, sürüm, toplam sürüm, üretilen süre, kes, döngü mü, istem) listesi"""
    out = []
    for k in turler:
        t, B = TURLER[k], buyuk(k)
        out.append((f'aracIvme{B}', 1, 1, 2.0, 1.8, False, f'{t}, revving up from idle and accelerating away, rising pitch, one shot'))
        for i, f in enumerate(SURUS_FARK, 1):
            out.append((f'aracSurus{B}', i, 3, 6.0, 5.5, True, f'{t}, {f}, seamless loop, no gear changes, no revving'))
        out.append((f'aracYavas{B}', 1, 1, 2.0, 1.8, False, f'{t}, slowing down and winding down to idle, falling pitch, one shot'))
    return out


def kayda(k, ad, n, toplam, d, kes, ist, yol):
    e = k['sesler'].setdefault(ad, {})
    e['grup'] = 'd'
    e['surum_sayisi'] = toplam
    s = e.setdefault('surumler', [])
    while len(s) < toplam:
        s.append({})
    s[n - 1].update({'dosya': f'sfx/oyun/{ad}-{n}.m4a', 'istem': ist, 'uretilen_sure': d, 'en_cok_sure': kes})
    if os.path.exists(yol):
        s[n - 1]['olcum'] = sfx_oyun.olc(yol)


def kredi_oku():
    try:
        return kredi()
    except Exception as e:
        print('kredi okunamadı:', type(e).__name__)
        return None, None


def main():
    arg = sys.argv[1:]
    turler, kuru, yeniden = list(TURLER), False, set()
    i = 0
    while i < len(arg):
        a = arg[i]
        if a == '--tur' and i + 1 < len(arg):
            turler = [x for x in arg[i + 1].split(',') if x]; i += 2
        elif a == '--kuru':
            kuru = True; i += 1
        elif a == '--yeniden':
            yeniden.update(arg[i + 1:]); break
        else:
            print('bilinmeyen seçenek:', a); sys.exit(2)
    bilinmeyen = [t for t in turler if t not in TURLER]
    if bilinmeyen:
        print('bilinmeyen tür:', ','.join(bilinmeyen)); sys.exit(2)
    os.makedirs(sfx_oyun.CIKTI, exist_ok=True)
    k = None
    if not kuru:
        k = kayit_oku()
        bas, lim = kredi_oku()
        if bas is not None:
            if k['kredi']['baslangic'] is None:
                k['kredi']['baslangic'] = bas
            elif k['kredi'].get('son') is not None and bas < k['kredi']['son']:
                k['kredi']['onceki_donemler'] = k['kredi'].get('onceki_donemler', 0) + k['kredi']['son'] - k['kredi']['baslangic']
                k['kredi']['baslangic'] = bas
            k['kredi']['limit'] = lim
            print('kredi sayacı', bas, '/', lim)
    uretilen, atlanan, var = [], [], []
    for ad, n, toplam, d, kes, dongu, ist in tarifler(turler):
        dosya = f'{ad}-{n}'
        yol = os.path.join(sfx_oyun.CIKTI, dosya + '.m4a')
        if yeniden:
            if dosya not in yeniden:
                continue
        elif os.path.exists(yol):
            var.append(dosya)
            if k is not None:
                kayda(k, ad, n, toplam, d, kes, ist, yol)
            continue
        if kuru:
            print('üretilecek', dosya, f'{d} sn → {kes} sn', 'döngü' if dongu else 'tek', '|', ist)
            uretilen.append(dosya)
            continue
        try:
            mp3 = uret(d, ist)
        except Exception as e:
            print(dosya, 'HATA (istek)', type(e).__name__); atlanan.append(dosya); continue
        try:
            with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f:
                f.write(mp3); gecici = f.name
            x = isle(coz(gecici), kes, dongu)
            os.unlink(gecici)
            if x is None:
                print(dosya, 'BOŞ ses, atlandı'); atlanan.append(dosya); continue
            yaz_m4a(x, yol)
            kayda(k, ad, n, toplam, d, kes, ist, yol)
        except Exception as e:
            print(dosya, 'HATA (işleme)', type(e).__name__); atlanan.append(dosya); continue
        uretilen.append(dosya)
        print(dosya, k['sesler'][ad]['surumler'][n - 1].get('olcum'))
    harcanan = None
    if not kuru:
        son, _ = kredi_oku()
        if son is not None and k['kredi'].get('baslangic') is not None:
            k['kredi']['son'] = son
            k['kredi']['harcanan'] = k['kredi'].get('onceki_donemler', 0) + son - k['kredi']['baslangic']
            harcanan = k['kredi']['harcanan']
        kayit_yaz(k)
    print('ÖZET', 'kuru' if kuru else '', '| üretilen:', len(uretilen), '| atlanan:', len(atlanan), (' ' + ','.join(atlanan)) if atlanan else '',
          '| zaten var:', len(var), '| kredi harcanan (toplam):', harcanan)


if __name__ == '__main__':
    main()
