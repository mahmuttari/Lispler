#!/usr/bin/env python3
"""Hayalet Avcıları: ChatGPT paftalarını keser, kırpar, küçültür ve WebP'ye çevirir (3.18.0).

Kullanım:  python3 hayalet-avcilari/araclar/gorsel_kes.py
Girdi:     hayalet-avcilari/gorsel/ham/<PAFTA>.png  (1536 × 1024, saydam, 3 sütun × 2 satır, 512 px hücre)
Çıktı:     hayalet-avcilari/www/gorsel/<anahtar>.webp ve www/gorsel/liste.js (anahtar → [genişlik, yükseklik])

Kurallar (gorsel/CHATGPT-ISTEMI.md): hücre sırası üst satır 1-2-3, alt satır 4-5-6. Alfa değeri 40'ın altındaki soluk
pikseller silinir (ChatGPT'nin köşelerde bıraktığı görünmez lekeler). Gelmeyen pafta atlanır; oyun o görselin yerine
bugünkü kod çizimini kullanır. Yalnız oyunda kullanılan hücreler yazılır (KULLANILAN).
"""
import json
import os
import sys
from collections import deque

from PIL import Image

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
HAM = os.path.join(KOK, 'gorsel', 'ham')
HAMUI = os.path.join(KOK, 'gorsel', 'hamui')
HAMEK = os.path.join(KOK, 'gorsel', 'hamek')
HAMYENI = os.path.join(KOK, 'gorsel', 'hamyeni')  # yenileme paftaları R01–R49  # ek paftalar (CHATGPT-ISTEMI-EK.md, K01–K04)
HAMELIT = os.path.join(KOK, 'gorsel', 'hamelit')  # elit hayalet paftaları EL1-EL2 (CHATGPT-ISTEMI-ELIT.md)
HAMKALKAN = os.path.join(KOK, 'gorsel', 'hamkalkan')  # KLK2: kalkan hasar kademeleri ve kırık parçalar KL1-KL2 (CHATGPT-ISTEMI-KALKAN.md)
HAMYOL = os.path.join(KOK, 'gorsel', 'hamyol')  # yolculuk paftaları J01–J12 (CHATGPT-ISTEMI-YOLCULUK.md)
HAMZEMIN = os.path.join(KOK, 'gorsel', 'hamzemin')  # zemin süsleri ve yollar Z01–Z04 (CHATGPT-ISTEMI-ZEMIN.md)
CIKTI = os.path.join(KOK, 'www', 'gorsel')

# Pafta → hücre anahtarları (None: kullanılmaz). Anahtar → en uzun kenar (px).
PAFTALAR = {
    'H1': ['hayalet-normal', 'hayalet-atici', 'hayalet-mini', 'hayalet-boss', 'oyuncu-ruh', None],
    'P1': ['pet-kedi', 'pet-kopek', 'pet-kus', 'timsah', 'yarasa', 'bulut'],
    'P2': ['cali', 'kopru', 'para', 'elmas', 'zumrut', 'kalp'],
    'P3': ['guc', 'silah-baloncuk', 'silah-lazer', 'silah-yesil', 'silah-pompali', 'silah-bazuka'],
    'P4': ['esya-bomba', 'esya-dondurma', 'esya-simsek', 'esya-kasirga', 'esya-ilkyrd', 'esya-roket'],
    'K6': [None, None, None, None, 'bot', 'esya-gorunmez'],
}
BOYUT = {
    'hayalet-normal': 160, 'hayalet-atici': 160, 'hayalet-mini': 160, 'hayalet-boss': 256, 'oyuncu-ruh': 160,
    'pet-kedi': 160, 'pet-kopek': 160, 'pet-kus': 128, 'yarasa': 128, 'bulut': 256,
    'cali': 192, 'para': 96, 'elmas': 96, 'zumrut': 96, 'kalp': 96, 'guc': 128,
    'silah-baloncuk': 160, 'silah-lazer': 160, 'silah-yesil': 160, 'silah-pompali': 160, 'silah-bazuka': 192,
    'esya-bomba': 128, 'esya-dondurma': 128, 'esya-simsek': 128, 'esya-kasirga': 128, 'esya-ilkyrd': 128,
    'esya-roket': 128, 'esya-gorunmez': 128, 'bot': 160,
}
# Tema paftaları (T1–T6): 1. hücre zemin, 3. hücre su dokusu. Dikişsiz hâle getirilip DOKU px'e küçültülür
# (anahtar: tema<n>-zemin, tema<n>-su). Duvar ve objeler kod çizimiyle kalır: çarpışma biçimlerine oturan, derinlikli
# ayrıntılı çizimler; düz doku onların yerini tutmaz.
TEMA_HUCRE = {'zemin': 0, 'su': 2}
DOKU = 512          # px; oyunda 256 birimlik döşeme (2× ekranda net)
DOKU_KENAR = 6      # ChatGPT'nin hücre kenarında bıraktığı ince çizgi kırpılır
DOKU_KARISIM = 0.28  # kenarın bu oranı karşı kenarla yumuşak geçişle harmanlanır
# Kullanılmayan dokular: Volkan'ın "su" hücresi lav olarak çizildi; Volkan bölümünde lav ayrı, can yakan bir tuzak.
# Su lav gibi görünürse oyuncu ikisini karıştırır: Volkan suyu kod çizimiyle (sıcak su) kalır.
DOKU_HARIC = {'tema5-su'}

# Dünya Turu paftaları (U01–U26): her paftada iki ülke, 3. ve 6. hücre ülkenin bossu (kıyafetli hayalet). Hangi
# hücrenin hangi ülke olduğu istem dosyasından okunur ("Cell 3: Türkiye (TR) BOSS: …"). Anahtar: boss-<KOD>.
# Ülke objeleri (1, 2, 4, 5) bağlanmaz: engel olarak çarpışma biçimleri kod çizimine göre; resim o biçime oturmaz.
ISTEM = os.path.join(KOK, 'gorsel', 'CHATGPT-ISTEMI.md')
BOSS_BOYUT = 256


def ulke_bosslari():
    """İstem dosyasından {pafta: {hücre_no: ülke_kodu}} (yalnız BOSS hücreleri)."""
    import re
    metin = open(ISTEM, encoding='utf-8').read()
    sonuc = {}
    for m in re.finditer(r'^### (U\d\d) .*?(?=^### |\Z)', metin, re.S | re.M):
        for h in re.finditer(r'^Cell (\d): [^\n(]*\(([A-Z]{2})\) BOSS', m.group(0), re.M):
            sonuc.setdefault(m.group(1), {})[int(h.group(1))] = h.group(2)
    return sonuc


# Elleri boş karakter paftaları (KS1–KS6): karakter <anahtar>-<kostüm sırası>. Oyunda kod çiziminin boyuna ve ayak
# hizasına ölçeklenir (gorsel.js karakterResmiCiz); silahı kod çizer. Bot (KS6 5. hücre) kod çiziminde kalır.
KARAKTER = {
    'KS1': [('kinkin', 0), ('kinkin', 1), ('kinkin', 2), ('veryi', 0), ('veryi', 1), ('veryi', 2)],
    'KS2': [('kornet', 0), ('kornet', 1), ('kornet', 2), ('mark', 0), ('mark', 1), ('mark', 2)],
    'KS3': [('kent', 0), ('kent', 1), ('kent', 2), ('ponko', 0), ('ponko', 1), ('ponko', 2)],
    'KS4': [('gul', 0), ('gul', 1), ('gul', 2), ('rani', 0), ('rani', 1), ('rani', 2)],
    'KS5': [('beti', 0), ('beti', 1), ('beti', 2), ('fanatik', 0), ('fanatik', 1), ('fanatik', 2)],
    'KS6': [('silsen', 0), ('silsen', 1), ('sercin', 0), ('sercin', 1), None, None],
}
KARAKTER_BOYUT = 256

# Animasyon paftaları (N01–N13): her animasyonun kareleri an-<ad>-<n>.webp. Bir animasyonun bütün kareleri aynı
# kutudan kesilir (karelerin birleşik dolu alanı): ChatGPT'nin çizdiği hareket (atılma, uzama) korunur, kare boyu aynı
# kalır. hucreler: 1-6 sırası; boyut: en uzun kenar (px).
ANIMASYON = {
    'N01': [('hayalet-suzul', [1, 2, 3, 4, 5, 6], 160)],
    'N02': [('hayalet-puf', [1, 2, 3, 4, 5, 6], 192)],
    'N03': [('atici-saldiri', [1, 2, 3, 4, 5, 6], 192)],
    'N04': [('boss-bekle', [1, 2, 3], 256), ('boss-kukre', [4, 5, 6], 256)],
    'N05': [('boss-yenilgi', [1, 2, 3, 4, 5, 6], 256)],
    'N06': [('para', [1, 2, 3, 4, 5, 6], 96)],
    'N07': [('elmas', [1, 2, 3], 96), ('zumrut', [4, 5, 6], 96)],
    'N08': [('vurus', [1, 2, 3], 128), ('patlama', [4, 5, 6], 256)],
    'N09': [('buz', [1, 2, 3], 256), ('kasirga', [4, 5, 6], 192)],
    'N10': [('kedi', [1, 2, 3], 160), ('kopek', [4, 5, 6], 160)],
    'N11': [('kus', [1, 2, 3], 128), ('yarasa', [4, 5, 6], 128)],
    'N12': [('timsah', [1, 2, 3, 4, 5, 6], 192)],
    'N13': [('kalp-topla', [1, 2, 3], 160), ('yildiz-topla', [4, 5, 6], 160)],
    # 3.20.0 ek animasyonlar (CHATGPT-ISTEMI-ARAYUZ.md › N14–N20): ek cephane, güç, mermi, olaylar
    'N14': [('simsek', [1, 2, 3, 4, 5, 6], 256)],
    'N15': [('roket', [1, 2, 3], 128), ('duman', [4, 5, 6], 128)],
    'N16': [('sifa', [1, 2, 3], 192), ('gorunmez', [4, 5, 6], 192)],
    'N17': [('guc-patlama', [1, 2, 3], 256), ('guc-aura', [4, 5, 6], 192)],
    'N18': [('mermi-enerji', [1, 2, 3], 64), ('mermi-baloncuk', [4, 5, 6], 64)],
    'N19': [('seviye', [1, 2, 3], 256), ('hasar', [4, 5, 6], 160)],
    'N20': [('donma', [1, 2, 3], 160), ('cozulme', [4, 5, 6], 160)],
    # Ek paftalar (gorsel/hamek, CHATGPT-ISTEMI-EK.md): yıldırım çarpma efekti (hava.js)
    'K01': [('carpilma', [1, 2, 3, 4, 5, 6], 192)],
    'K05': [('kopru-in', [2, 3], 256)],
    'K10': [('mermi-yildiz', [4, 5, 6], 64)],
    'K11': [('efsane-aura', [1, 2, 3], 256)],
    'K12': [('yuva-sis', [1, 2, 3], 256), ('yuva-duman', [4, 5, 6], 256)],  # yuvaların hareketli sisi (yolculuk.js)
    'K13': [('kopru-in', [2, 3], 256)],
    'K14': [('fare-kos', [1, 2, 3], 128), ('fare-bekle', [4, 5, 6], 128)],  # yuvanın kaçışan fareleri (yuva-canlilar.js)  # dik duran kilitli köprü, kapı açılışı (K05'in yerine geçer)
    # K17: karaya çıkan timsah (tam beden; TMS1 'timsah-yuru' kullanır)
    'K17': [('timsah-yuru', [1, 2, 3, 4], 256), ('timsah-cik', [5], 256), ('timsah-dur', [6], 256)],
    'R48': [('menu-hayalet', [1, 2, 3], 160)],
    'R04': [('hayalet-dogus', [1, 2, 3], 192), ('hayalet-sarj', [4, 5, 6], 128)],  # yuvadan doğuş girdabı, atıcının şarjı
    'R05': [('toplama-halka', [1, 2, 3], 192), ('mucevher-parilti', [4, 5, 6], 128)],  # toplama halkası, mücevher pırıltısı
    'R06': [('boss-inis', [1, 2, 3], 256), ('seviye-atla', [4, 5, 6], 256)],  # boss iniş şok halkası, seviye atlama patlaması
    'R07': [('hasar-patlama', [1, 2, 3], 192), ('gorunmez-parilti', [4, 5, 6], 192)],  # oyuncu hasar alınca, görünmezlik
    'R10': [('lav', [2, 3, 4], 256)],  # kayalık kıyılı lav gölü, kabarcık ve alev
    'R42': [('selale', [1, 2, 3], 256)],  # dere üstündeki küçük şelale basamağı (köpük bandı)
    # Z32-Z33 (CHATGPT-ISTEMI-UYUM.md): dereyle uyumlu şelale (yalnız su, kenarları saydama söner; A tek basamak, B çağlayan)
    # ve dikine zıplayan balık (oyun yönünü aynalar)
    'Z32': [('selale2', [1, 2, 3], 256), ('selale3', [4, 5, 6], 256)],
    'Z33': [('balik', [1, 2, 3, 4, 5, 6], 192)],
    # R51–R59 (ülke objelerindeki canlıların an-<obje>-1..3 kare dizileri) kaldırıldı (GRS1, kullanıcı onayı): kare dizisi çizilmiyor
    # (engeller.js OBJE_KARE_DIZISI = false), canlanma pr-* parçalarıyla; bu paftalar yeniden kesilse de kare üretilmez.
    # HIK3: hikâye animasyonları (gorsel/hamhikaye/A01–A03): eve dönen hayalet (final), yanan fener (defter), hatıra pırıltısı
    'A01': [('hikaye-hayalet', [1, 2, 3, 4, 5, 6], 192)],
    'A02': [('hikaye-fener', [1, 2, 3, 4, 5, 6], 256)],
    'A03': [('hikaye-parilti', [1, 2, 3, 4, 5, 6], 192)],
    'R50': [('havai-fisek', [2, 3, 4], 256)],  # kilitli köprünün inişi (1. kare K05 hücre 1: kopru-kapali)
}


def ham_yolu(pafta):
    """Paftanın ham PNG yolu: gorsel/ham, yoksa gorsel/hamek (K paftaları)."""
    yol = os.path.join(HAM, f'{pafta}.png')
    return yol if os.path.exists(yol) else os.path.join(HAMEK, f'{pafta}.png')


def karakterler(liste):
    for pafta, hucreler in KARAKTER.items():
        yol = os.path.join(HAM, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i, h in enumerate(hucreler):
            if not h:
                continue
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            kutu = hucre.getbbox()
            if not kutu:
                sys.exit(f'{pafta} hücre {i + 1} boş')
            hucre = hucre.crop(kutu)
            oran = KARAKTER_BOYUT / max(hucre.size)
            if oran < 1:
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            anahtar = f'kar-{h[0]}-{h[1]}'
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (karakter)')


ANIM_GOVDE = {}  # ad → ilk karenin dolu alanı, birleşik kutuya oranla [x, y, w, h]: oyun gövdeyi bu kutuya oturtur


# --ek ardından pafta kodları verilirse (ör. --ek R47 J02) yalnız onlar kesilir; verilmezse bütün ek paftalar
SECILI = set()


def secili_mi(kod):
    return not SECILI or kod in SECILI


def animasyonlar(liste):
    for pafta, animler in ANIMASYON.items():
        if not secili_mi(pafta):
            continue
        yol = ham_yolu(pafta)
        if not os.path.exists(yol):
            yol = os.path.join(HAMYENI, f'{pafta}.png')
        if not os.path.exists(yol) and pafta in ('A01', 'A02', 'A03'):
            yol = os.path.join(HAMHIKAYE, f'{pafta}.png')  # HIK3: hikâye animasyonları
        if not os.path.exists(yol) and pafta.startswith('Z'):
            yol = os.path.join(HAMZEMIN, f'{pafta}.png')  # Z32-Z33: zemin uyumu animasyonları (Codex)
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for ad, hucreler, en in animler:
            if yerine_gecildi(ad, pafta):
                continue
            kareler = []
            for no in hucreler:
                i = no - 1
                x0, y0 = (i % 3) * 512, (i // 3) * 512
                kareler.append(soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512))))
            kutular = [k.getbbox() for k in kareler if k.getbbox()]
            if not kutular:
                sys.exit(f'{pafta} {ad}: kareler boş')
            birlesik = (min(b[0] for b in kutular), min(b[1] for b in kutular), max(b[2] for b in kutular), max(b[3] for b in kutular))
            w, h = birlesik[2] - birlesik[0], birlesik[3] - birlesik[1]
            ilk = kareler[0].getbbox() or birlesik
            ANIM_GOVDE[ad] = [round((ilk[0] - birlesik[0]) / w, 4), round((ilk[1] - birlesik[1]) / h, 4),
                              round((ilk[2] - ilk[0]) / w, 4), round((ilk[3] - ilk[1]) / h, 4)]
            oran = min(1, en / max(w, h))
            for n, k in enumerate(kareler, 1):
                kare = k.crop(birlesik)
                if oran < 1:
                    kare = kare.resize((max(1, round(w * oran)), max(1, round(h * oran))), Image.LANCZOS)
                anahtar = f'an-{ad}-{n}'
                kare.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=86, method=6)
                liste[anahtar] = [kare.width, kare.height]
        print(f'✓ {pafta} (animasyon: {", ".join(a[0] for a in animler)})')


# 3D görünümlü karakterler (CHATGPT-ISTEMI-3D.md): animasyon paftaları A01–A34 (gorsel/ham3d), her kostüm için bir
# pafta. Izgara 4 sütun × 2 satır, hücre 384 × 512; kare 1-4 yürüyüş, 5-6 nefes, 7-8 atış. Karelerin hepsi 8 karenin
# dolu alanlarının BİRLEŞİMİNDEN kesilir: ayak hizası ve karakterin yeri kareden kareye korunur, boyu değişmez (oyunda
# karakter kareden kareye zıplamaz). Pafta tablosundaki adlar oyundaki anahtarlardır (Marli → mark, Kenit → kent,
# Güllu → gul, Beri → beti).
HAM3D = os.path.join(KOK, 'gorsel', 'ham3d')
KARAKTER3D = {
    'A01': ('kinkin', 0), 'A02': ('kinkin', 1), 'A03': ('kinkin', 2),
    'A04': ('veryi', 0), 'A05': ('veryi', 1), 'A06': ('veryi', 2),
    'A07': ('kornet', 0), 'A08': ('kornet', 1), 'A09': ('kornet', 2),
    'A10': ('mark', 0), 'A11': ('mark', 1), 'A12': ('mark', 2),
    'A13': ('kent', 0), 'A14': ('kent', 1), 'A15': ('kent', 2),
    'A16': ('ponko', 0), 'A17': ('ponko', 1), 'A18': ('ponko', 2),
    'A19': ('gul', 0), 'A20': ('gul', 1), 'A21': ('gul', 2),
    'A22': ('rani', 0), 'A23': ('rani', 1), 'A24': ('rani', 2),
    'A25': ('beti', 0), 'A26': ('beti', 1), 'A27': ('beti', 2),
    'A28': ('fanatik', 0), 'A29': ('fanatik', 1), 'A30': ('fanatik', 2),
    'A31': ('silsen', 0), 'A32': ('silsen', 1),
    'A33': ('sercin', 0), 'A34': ('sercin', 1),
}
KARAKTER3D_YUKSEKLIK = 256  # px; kare yüksekliği bu değeri geçmeyecek (hepsi aynı oranla küçültülür)


def karakterler3d(liste):
    """A paftalarını (gorsel/ham3d) keser: k3-<karakter>-<kostüm>-<n>.webp (n: 1-8). Pafta gelmemişse sessizce atlanır."""
    for pafta, (karakter, kostum) in KARAKTER3D.items():
        yol = os.path.join(HAM3D, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        kareler = []
        for n in range(1, 9):
            x0, y0 = ((n - 1) % 4) * 384, ((n - 1) // 4) * 512
            kare = soluklari_sil(resim.crop((x0, y0, x0 + 384, y0 + 512)))
            if not kare.getbbox():
                sys.exit(f'{pafta} kare {n} boş')
            kareler.append(kare)
        kutular = [k.getbbox() for k in kareler]
        birlesik = (min(b[0] for b in kutular), min(b[1] for b in kutular),
                    max(b[2] for b in kutular), max(b[3] for b in kutular))
        w, h = birlesik[2] - birlesik[0], birlesik[3] - birlesik[1]
        oran = min(1, KARAKTER3D_YUKSEKLIK / h)
        for n, kare in enumerate(kareler, 1):
            k = kare.crop(birlesik)
            if oran < 1:
                k = k.resize((max(1, round(w * oran)), max(1, round(h * oran))), Image.LANCZOS)
            anahtar = f'k3-{karakter}-{kostum}-{n}'
            k.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [k.width, k.height]
        print(f'✓ {pafta} (3D karakter)')


# 3D silah paftaları (W1–W3): ızgara 3 sütun × 2 satır, 512 px hücre; namlu sağa, tutma yeri solda. Karakter silahları
# s3-<karakter>, dükkân silahları s3-<silah> anahtarıyla kaydedilir (None: hücre boş).
SILAH3D = {
    'W1': ['kinkin', 'veryi', 'mark', 'ponko', 'gul', 'rani'],
    'W2': ['fanatik', 'kornet', 'kent', 'silsen', 'sercin', None],
    'W3': ['baloncuk', 'lazer', 'yesil', 'pompali', 'bazuka', None],
}
SILAH3D_KENAR = 192  # px; en uzun kenar bu değeri geçmeyecek


def silahlar3d(liste):
    """W paftalarını (gorsel/ham3d) keser: s3-<anahtar>.webp. Pafta gelmemişse sessizce atlanır."""
    for pafta, anahtarlar in SILAH3D.items():
        yol = os.path.join(HAM3D, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i, ad in enumerate(anahtarlar):
            if not ad:
                continue
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            kutu = hucre.getbbox()
            if not kutu:
                sys.exit(f'{pafta} hücre {i + 1} boş')
            hucre = hucre.crop(kutu)
            oran = min(1, SILAH3D_KENAR / max(hucre.size))
            if oran < 1:
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            hucre.save(os.path.join(CIKTI, f's3-{ad}.webp'), 'WEBP', quality=88, method=6)
            liste[f's3-{ad}'] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (3D silah)')


# Arayüz paftaları (gorsel/hamui, CHATGPT-ISTEMI-ARAYUZ.md): ızgara 3 sütun × 2 satır, 512 px hücre. Değer: (en uzun
# kenar, hücre anahtarları 1-6). U09 ayrı: tek dikey resim (1024 × 1536) ayrı tabloda.
ARAYUZ = {
    'U01': (320, ['kart-kinkin', 'kart-veryi', 'kart-kornet', 'kart-mark', 'kart-kent', 'kart-ponko']),
    'U02': (320, ['kart-gul', 'kart-rani', 'kart-beti', 'kart-fanatik', 'kart-silsen', 'kart-sercin']),
    'U03': (160, ['guc-kinkin', 'guc-veryi', 'guc-kornet', 'guc-mark', 'guc-kent', 'guc-ponko']),
    'U04': (160, ['guc-gul', 'guc-rani', 'guc-beti', 'guc-fanatik', 'guc-silsen', 'guc-sercin']),
    'U05': (128, ['gel-hiz', 'gel-hasar', 'gel-atis', 'gel-menzil', 'gel-can', 'gel-miknatis']),
    'U06': (128, ['ui-para', 'ui-elmas', 'ui-zumrut', 'ui-kupa', 'ui-madalya', 'ui-sandik']),
    'U07': (128, ['ui-oyna', 'ui-karakterler', 'ui-magaza', 'ui-sampiyon', 'ui-dunya', 'ui-online']),
    # MEN8: U08'in hesap/ses/dil hücreleri U11'in yeni 3D simgeleriyle değişti (None: kesilmez)
    'U08': (128, ['ui-arkadas', None, None, None, 'ui-basarim', 'ui-ayar']),
    'U10': (256, ['ui-zafer', 'ui-yenilgi', 'ui-rekor', 'ui-boss', 'ui-seviye', 'ui-hediye']),
    'U12': (128, ['ui-davet', 'ui-ev', 'ui-sil', 'ui-cikis', 'ui-yedek', 'ui-yedek-indir']),  # MEN8: ekran düğmeleri
    'U11': (128, ['ui-hesap', 'ui-ses', 'ui-dil', 'ui-sifirla', 'ui-geri', 'ui-gizlilik']),  # MEN8: alt menü + Geri düğmeleri
    'U13': (128, ['ui-dugmeler', 'ui-reklam', 'ui-bitir', None, None, None]),  # duraklatma/oyun sonu düğmeleri (4 Aralık 2026)
}
ARAYUZ_TEK = {'U09': ('giris-kahraman', 768)}  # anahtar, en çok genişlik (px)


def arayuz(liste, sadece=None):
    """U paftalarını (gorsel/hamui) keser: kart-*, guc-*, gel-*, ui-* ve giriş kahramanı. Pafta yoksa sessizce atlanır.
    sadece verilirse (--ek U11) yalnız o paftalar kesilir."""
    for pafta, (en, anahtarlar) in ARAYUZ.items():
        yol = os.path.join(HAMUI, f'{pafta}.png')
        if not os.path.exists(yol) or (sadece and pafta not in sadece):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i, anahtar in enumerate(anahtarlar):
            if not anahtar:
                continue
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            kutu = hucre.getbbox()
            if not kutu:
                sys.exit(f'{pafta} hücre {i + 1} ({anahtar}) boş')
            hucre = hucre.crop(kutu)
            oran = min(1, en / max(hucre.size))
            if oran < 1:
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (arayüz)')
    for pafta, (anahtar, en) in ARAYUZ_TEK.items():
        yol = os.path.join(HAMUI, f'{pafta}.png')
        if not os.path.exists(yol) or (sadece and pafta not in sadece):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1024, 1536):
            sys.exit(f'{pafta}: boyut {resim.size}, 1024 × 1536 olmalı')
        kutu = soluklari_sil(resim).getbbox()
        if not kutu:
            sys.exit(f'{pafta} boş')
        resim = resim.crop(kutu)
        oran = min(1, en / resim.width)
        if oran < 1:
            resim = resim.resize((max(1, round(resim.width * oran)), max(1, round(resim.height * oran))), Image.LANCZOS)
        resim.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
        liste[anahtar] = [resim.width, resim.height]
        print(f'✓ {pafta} (giriş kahramanı)')


NAMUL_UCU = {}  # k4-<karakter>-<kostüm> → yan karelerin namlu ucu, dört kare [fx, fy] (kırpılmış kareye oranla)
YONLER = ('yan', 'on', 'arka')


def _namlu_ucu(kare):
    """20%–60% yükseklik bandındaki en sağdaki alfa > 200 pikselin oranı; yoksa None."""
    px = kare.getchannel('A').load()
    w, h = kare.size
    y0, y1 = max(0, round(h * 0.2)), min(h, round(h * 0.6))
    for x in range(w - 1, -1, -1):
        uygun = [y for y in range(y0, y1) if px[x, y] > 200]
        if uygun:
            y = max(uygun, key=lambda yy: px[x, yy])
            return [round(x / w, 4), round(y / h, 4)]
    return None


def karakterler_yon(liste):
    """Y paftalarını (gorsel/ham3d) keser: k4-<karakter>-<kostüm>-<yon>-<n>.webp. Izgara 4 sütun × 3 satır (384 × 341,
    son satır 342 px); satırlar yan/on/arka, dört yürüyüş karesi. On iki kare birleşik kutudan kesilir."""
    for pafta, (karakter, kostum) in KARAKTER3D.items():
        ad = f'Y{pafta[1:]}'
        yol = os.path.join(HAM3D, f'{ad}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{ad}: boyut {resim.size}, 1536 × 1024 olmalı')
        kareler = []
        for r in range(3):
            y0 = r * 341
            for c in range(4):
                kare = soluklari_sil(resim.crop((c * 384, y0, c * 384 + 384, min(y0 + 341, 1024))))
                if not kare.getbbox():
                    sys.exit(f'{ad} {YONLER[r]} kare {c + 1} boş')
                kareler.append(kare)
        kutular = [k.getbbox() for k in kareler]
        birlesik = (min(b[0] for b in kutular), min(b[1] for b in kutular),
                    max(b[2] for b in kutular), max(b[3] for b in kutular))
        w, h = birlesik[2] - birlesik[0], birlesik[3] - birlesik[1]
        oran = min(1, KARAKTER3D_YUKSEKLIK / h)
        uc = []
        for i, kare in enumerate(kareler):
            k = kare.crop(birlesik)
            if i < 4:
                uc.append(_namlu_ucu(k) or [0.0, 0.0])
            if oran < 1:
                k = k.resize((max(1, round(w * oran)), max(1, round(h * oran))), Image.LANCZOS)
            anahtar = f'k4-{karakter}-{kostum}-{YONLER[i // 4]}-{i % 4 + 1}'
            k.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [k.width, k.height]
        NAMUL_UCU[f'k4-{karakter}-{kostum}'] = uc
        print(f'✓ {ad} (yön karakter)')


# Oyunda bağlı olanlar (timsah, köprü ve oyuncu ruhu kendi animasyonlarını kodla çizer; kare kare paftaları gelince)
KULLANILAN = set(BOYUT) - {'oyuncu-ruh'}  # bot: yardımcı botun resmi (27 Kasım 2026, kalan kod çizimleri)
# Atıcı hayaletin yanındaki mor küre silinir (oyun mermiyi ve atış öncesi parıltıyı kendisi çizer): sol yarı aynalanır.
SAG_KES = {'hayalet-atici'}
ALFA_ESIK = 40


def soluklari_sil(hucre):
    a = hucre.getchannel('A').point(lambda v: 0 if v < ALFA_ESIK else v)
    hucre.putalpha(a)
    return hucre


def boyundan_kes(hucre):
    """Gövdenin sağındaki küreyi siler. Küre gövdenin sağ kenarına bindiği için altındaki gövde resimde yok; hayalet
    simetrik olduğundan sol yarı sağa aynalanır. Gövdenin eni normal hayaletle aynı oranda (en/boy ≈ 0,80): orta çizgi
    soldan boyun 0,40'ı kadar içeride."""
    kutu = hucre.getbbox()
    if not kutu:
        return hucre
    x0, y0, x1, y1 = kutu
    orta = x0 + round((y1 - y0) * 0.40)
    sol = hucre.crop((x0, 0, orta, hucre.height))
    yeni = Image.new('RGBA', hucre.size, (0, 0, 0, 0))
    yeni.paste(sol, (x0, 0))
    yeni.paste(sol.transpose(Image.FLIP_LEFT_RIGHT), (orta, 0))
    return yeni


def en_buyuk_parca(hucre):
    """Saydam olmayan piksellerin 4-komşulu en büyük bileşenini bırakır (küçük ölçekte bulup büyütür)."""
    k = 4
    w, h = hucre.size
    kucuk = hucre.getchannel('A').resize((w // k, h // k), Image.NEAREST)
    kw, kh = kucuk.size
    px = kucuk.load()
    etiket = [[0] * kw for _ in range(kh)]
    boyut = {}
    n = 0
    for y in range(kh):
        for x in range(kw):
            if px[x, y] > 0 and not etiket[y][x]:
                n += 1
                q = deque([(x, y)]); etiket[y][x] = n; say = 0
                while q:
                    cx, cy = q.popleft(); say += 1
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < kw and 0 <= ny < kh and px[nx, ny] > 0 and not etiket[ny][nx]:
                            etiket[ny][nx] = n; q.append((nx, ny))
                boyut[n] = say
    if not boyut:
        return hucre
    en = max(boyut, key=boyut.get)
    maske = Image.new('L', (kw, kh), 0)
    mp = maske.load()
    for y in range(kh):
        for x in range(kw):
            if etiket[y][x] == en:
                mp[x, y] = 255
    maske = maske.resize((w, h), Image.NEAREST)
    a = Image.composite(hucre.getchannel('A'), Image.new('L', (w, h), 0), maske)
    hucre.putalpha(a)
    return hucre


def dikissiz(doku):
    """Kenarları karşı kenarla birleşen doku: yarım kaydırılmış kopya (kenarları süreklidir) kenarlarda, asıl resim
    ortada; aradaki bant yumuşak geçişle harmanlanır."""
    import numpy as np
    a = np.asarray(doku.convert('RGB'), dtype=np.float32)
    h, w, _ = a.shape
    b = np.roll(np.roll(a, h // 2, axis=0), w // 2, axis=1)
    def egri(n):
        x = np.arange(n, dtype=np.float32)
        d = np.minimum(x, n - 1 - x) / (n * DOKU_KARISIM)
        d = np.clip(d, 0, 1)
        return d * d * (3 - 2 * d)  # smoothstep: kenarda 0, içeride 1
    m = np.minimum.outer(egri(h), egri(w))[:, :, None]
    c = a * m + b * (1 - m)
    return Image.fromarray(np.clip(c + 0.5, 0, 255).astype(np.uint8), 'RGB')


def tema_dokulari(liste):
    for n in range(1, 7):
        yol = os.path.join(HAM, f'T{n}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'T{n}: boyut {resim.size}, 1536 × 1024 olmalı')
        for tur, i in TEMA_HUCRE.items():
            x0 = i * 512
            if f'tema{n}-{tur}' in DOKU_HARIC or yeni_zemin_var(f'tema{n}-{tur}'):
                continue
            hucre = resim.crop((x0 + DOKU_KENAR, DOKU_KENAR, x0 + 512 - DOKU_KENAR, 512 - DOKU_KENAR))
            doku = dikissiz(hucre).resize((DOKU, DOKU), Image.LANCZOS)
            anahtar = f'tema{n}-{tur}'
            doku.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=84, method=6)
            liste[anahtar] = [DOKU, DOKU]
        print(f'✓ T{n} (zemin, su)')



# Hikâye hatıra paftaları (gorsel/hamhikaye/H01–H09, CHATGPT-ISTEMI-HIKAYE.md): hücreler rota sırasıyla ülke 1–51
# (H01 ülke 1–6 … H09 ülke 49–51). Anahtar: hatira-<KOD> (hikaye.js resim varsa emoji yerine bunu gösterir).
HAMHIKAYE = os.path.join(KOK, 'gorsel', 'hamhikaye')
HATIRA_BOYUT = 128


def hatiralar(liste):
    ulkeler = json.load(open(os.path.join(KOK, 'hikaye-taslaklari', 'ulkeler.json')))
    kodlar = [u['kod'] for u in sorted(ulkeler, key=lambda u: u['sira'])]
    for p in range(9):
        if not secili_mi(f'H{p + 1:02d}'):
            continue
        yol = os.path.join(HAMHIKAYE, f'H{p + 1:02d}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'H{p + 1:02d}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i in range(6):
            n = p * 6 + i
            if n >= len(kodlar):
                break
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            kutu = hucre.getbbox()
            if not kutu:
                sys.exit(f'H{p + 1:02d} hücre {i + 1} boş')
            hucre = hucre.crop(kutu)
            oran = HATIRA_BOYUT / max(hucre.size)
            if oran < 1:
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            anahtar = f'hatira-{kodlar[n]}'
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = list(hucre.size)

# HIK3: hikâye resimleri (opak 1536 × 1024 → 1024 px genişlikte WebP): H10 Dostluk Haritası (defter), H11 açılış sahnesi,
# H12 final sahnesi, B01–B10 bölüm resimleri (bilmece çözülünce okunan bölüm sahnesi).
HIKAYE_RESIMLER = {'H10': 'hikaye-harita', 'H11': 'hikaye-acilis', 'H12': 'hikaye-final',
                   **{f'B{n:02d}': f'hikaye-bolum-{n}' for n in range(1, 11)}}
HIKAYE_RESIM_EN = 1024


def hikaye_resimleri(liste):
    for pafta, anahtar in HIKAYE_RESIMLER.items():
        yol = os.path.join(HAMHIKAYE, f'{pafta}.png')
        if not secili_mi(pafta) or not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGB')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        resim = resim.resize((HIKAYE_RESIM_EN, round(resim.height * HIKAYE_RESIM_EN / resim.width)), Image.LANCZOS)
        resim.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=78, method=6)
        liste[anahtar] = list(resim.size)
        print(f'✓ {pafta} ({anahtar})')


# SLH1 (SL01): beş temel silahın simgeleri Blender renderlarıdır (araclar/blender/silah_<ad>.py --render →
# gorsel/hamsilah2/silah-<ad>.png, saydam). P3'teki aynı anahtarlı eski hücrelerin YERİNE geçer (anahtar ve boyut aynı).
# `--ek SL01` yalnız bunları keser. Kesim kuralları P3 ile aynı: soluk pikseller silinir, kutuya kırpılır, en uzun kenar BOYUT.
HAMSILAH2 = os.path.join(KOK, 'gorsel', 'hamsilah2')
BLENDER_SILAH = ('silah-baloncuk', 'silah-lazer', 'silah-yesil', 'silah-pompali', 'silah-bazuka')


def blender_silahlar(liste):
    for anahtar in BLENDER_SILAH:
        yol = os.path.join(HAMSILAH2, f'{anahtar}.png')
        if not os.path.exists(yol):
            continue
        hucre = soluklari_sil(Image.open(yol).convert('RGBA'))
        kutu = hucre.getbbox()
        if not kutu:
            sys.exit(f'{anahtar}: Blender render boş')
        hucre = hucre.crop(kutu)
        oran = BOYUT[anahtar] / max(hucre.size)
        if oran < 1:
            hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
        hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
        liste[anahtar] = [hucre.width, hucre.height]
    print('✓ SL01 (Blender silah simgeleri)')


def kes():
    os.makedirs(CIKTI, exist_ok=True)
    liste = {}
    for pafta, anahtarlar in PAFTALAR.items():
        yol = os.path.join(HAM, f'{pafta}.png')
        if not os.path.exists(yol):
            print(f'- {pafta}: yok, atlandı')
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i, anahtar in enumerate(anahtarlar):
            if not anahtar or anahtar not in KULLANILAN:
                continue
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            if anahtar in SAG_KES:
                hucre = boyundan_kes(hucre)
            kutu = hucre.getbbox()
            if not kutu:
                sys.exit(f'{pafta} hücre {i + 1} ({anahtar}) boş')
            hucre = hucre.crop(kutu)
            en = BOYUT[anahtar]
            oran = en / max(hucre.size)
            if oran < 1:
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [hucre.width, hucre.height]
        print(f'✓ {pafta}')
    blender_silahlar(liste)  # SLH1: P3'teki beş silahın yerine Blender renderları
    tema_dokulari(liste)
    karakterler3d(liste)
    silahlar3d(liste)
    arayuz(liste)
    karakterler_yon(liste)
    karakterler(liste)
    animasyonlar(liste)
    hatiralar(liste)
    hikaye_resimleri(liste)
    # Menü arka planı (A1, 1024 × 1536 dikey, opak): ana menü ve açılış ekranında (style.css), 768 px genişlikte
    yol = os.path.join(HAM, 'A1.png')
    if os.path.exists(yol):
        arka = Image.open(yol).convert('RGB')
        arka = arka.resize((768, round(arka.height * 768 / arka.width)), Image.LANCZOS)
        arka.save(os.path.join(CIKTI, 'menu-arka.webp'), 'WEBP', quality=80, method=6)
        liste['menu-arka'] = [arka.width, arka.height]
        print('✓ A1 (menü arka planı)')
    for pafta, hucreler in ulke_bosslari().items():
        yol = os.path.join(HAM, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for no, kod in hucreler.items():
            i = no - 1
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            kutu = hucre.getbbox()
            if not kutu:
                sys.exit(f'{pafta} hücre {no} (boss {kod}) boş')
            hucre = hucre.crop(kutu)
            oran = BOSS_BOYUT / max(hucre.size)
            if oran < 1:
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            anahtar = f'boss-{kod}'
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (boss: {", ".join(hucreler.values())})')
    with open(os.path.join(CIKTI, 'liste.js'), 'w', encoding='utf-8', newline=chr(10)) as f:  # MRK2: Windows'ta da LF
        f.write('// Üretilen dosya: araclar/gorsel_kes.py. Elle düzenleme.\n')
        f.write('// ChatGPT paftalarından kesilen görseller: anahtar → [genişlik, yükseklik] (px)\n')
        f.write('const GORSEL_LISTESI = ' + json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ') + ';\n')
        f.write('// Animasyonların gövde kutusu (ilk kare, birleşik kare kutusuna oranla [x, y, w, h])\n')
        f.write('const ANIM_GOVDE = ' + json.dumps(ANIM_GOVDE, ensure_ascii=False, sort_keys=True) + ';\n')
        f.write('// Yön paftalarında yan karelerin namlu ucu (kırpılmış kareye oranla [fx, fy], dört kare)\n')
        f.write('const NAMLU_UCU = ' + json.dumps(NAMUL_UCU, ensure_ascii=False, sort_keys=True) + ';\n')
    toplam = sum(os.path.getsize(os.path.join(CIKTI, f'{k}.webp')) for k in liste)
    print(f'{len(liste)} görsel, {toplam / 1024:.0f} KB')


# Ek paftaların tek hücreleri (gorsel/hamek): anahtar → en uzun kenar (px). K01 animasyondur (ANIMASYON).
EK_PAFTALAR = {
    # EL1-EL2 (CHATGPT-ISTEMI-ELIT.md, BECERI-SARTNAME.md): elit hayaletler (www/elit-hayalet.js)
    'EL1': [('elit-kalkanli', 160), ('elit-isinlanan', 160), ('elit-bolunen', 160), ('elit-cagiran', 160), ('elit-atilgan', 160), ('elit-kalkan', 128)],
    'EL2': [('elit-ayna', 160), ('elit-golge', 160), ('elit-sifaci', 160), ('elit-totem', 160), ('elit-bolunen-mini', 128), ('elit-isaret', 192)],
    'K02': [('dere-sus-1', 160), ('dere-sus-2', 160), ('dere-sus-3', 160), ('dere-sus-4', 160), ('dere-sus-5', 160), ('dere-sus-6', 160)],
    'K03': [('bulut-2', 256), ('bulut-3', 256), ('bulut-4', 256), ('simsek-1', 256), ('simsek-2', 256), ('simsek-3', 256)],
    'K05': [('kopru-kapali', 256), None, None, ('kopru-acik', 256), ('kilit', 128), ('kilit-acik', 128)],
    # J07-J11: Dünya Turu aile yolculuk parçaları (CHATGPT-ISTEMI-YOLCULUK.md): yolA-<aile>-kopru-acik / -kopru-kapali / -arena
    'J07': [('yolA-K-kopru-acik', 256), ('yolA-K-kopru-kapali', 256), ('yolA-K-arena', 256), ('yolA-KS-kopru-acik', 256), ('yolA-KS-kopru-kapali', 256), ('yolA-KS-arena', 256)],
    'J08': [('yolA-KP-kopru-acik', 256), ('yolA-KP-kopru-kapali', 256), ('yolA-KP-arena', 256), ('yolA-SH-kopru-acik', 256), ('yolA-SH-kopru-kapali', 256), ('yolA-SH-arena', 256)],
    'J09': [('yolA-SV-kopru-acik', 256), ('yolA-SV-kopru-kapali', 256), ('yolA-SV-arena', 256), ('yolA-GA-kopru-acik', 256), ('yolA-GA-kopru-kapali', 256), ('yolA-GA-arena', 256)],
    'J10': [('yolA-GDA-kopru-acik', 256), ('yolA-GDA-kopru-kapali', 256), ('yolA-GDA-arena', 256), ('yolA-DA-kopru-acik', 256), ('yolA-DA-kopru-kapali', 256), ('yolA-DA-arena', 256)],
    'J11': [('yolA-KA-kopru-acik', 256), ('yolA-KA-kopru-kapali', 256), ('yolA-KA-arena', 256), ('yolA-LA-kopru-acik', 256), ('yolA-LA-kopru-kapali', 256), ('yolA-LA-arena', 256)],
    # J12: ortak parçalar; 1. hücre nehir karosu DOKU_PAFTALARI'nda, 2-6 yolculuk çubuğu simgeleri
    'J12': [None, ('yol-cubuk-baslangic', 128), ('yol-cubuk-kopru', 128), ('yol-cubuk-kilit', 128), ('yol-cubuk-boss', 128), ('yol-cubuk-hayalet', 128)],
    # K13: kilitli köprü yeniden (kullanıcı: görseller yatık duruyor): dik, düz köprü + kilitli kapı; K05 ve J01 3. hücrenin yerine geçer
    # K6 (ham/ klasöründeki eski pafta): yalnız yardımcı bot hücresi --ek ile de kesilebilsin
    'K6': [None, None, None, None, ('bot', 160), None],
    # K15-K16: hâlâ kodla çizilen küçük efektler ve parçalar (CHATGPT-ISTEMI-EK.md; kullanıcı: kalan iş olmasın)
    'K15': [('efekt-gokkusagi', 256), ('efekt-ejder-alev', 256), ('efekt-bot-isin', 256), ('efekt-kasirga', 256), ('efekt-cali-goz', 128), ('timsah-bakis', 192)],
    # K18: dikey duvar parçaları (tema 1-6); dikey duvarda yığma yerine tek parça (bağlama ayrı görev)
    'K18': [(f'tema{n}-duvar-dikey', 320) for n in range(1, 7)],
    'K16': [('efekt-pence', 160), ('efekt-toz', 128), ('efekt-olum-pop', 160), ('gol-kopru-tahta', 256), ('efekt-parilti-kucuk', 64), ('ui-can-cubugu', 256)],
    # 5. hücre (yol1-kopru-kapali) artık J01'in yenilenen 3. hücresinden (açık köprüyle aynı çerçeve; 27 Kasım 2026)
    'K13': [('kopru-kapali', 256), None, None, ('kopru-acik', 256), None, None],
    # R01–R02: karakter mermileri (anahtar CHARACTERS: mermi-<karakter>; yön sağa)
    'R01': [('mermi-kinkin', 128), ('mermi-veryi', 128), ('mermi-kornet', 128), ('mermi-mark', 128), ('mermi-kent', 128), ('mermi-ponko', 128)],
    'R02': [('mermi-gul', 128), ('mermi-rani', 128), ('mermi-beti', 128), ('mermi-fanatik', 128), ('mermi-silsen', 128), ('mermi-sercin', 128)],
    # R03: silah mermileri (mermi-<silah>; yesil ve pompali hücrelerinde birden çok saçma var, HUCRE_KIRP / TEK_PARCA ile yalnız biri alınır)
    # ve düşman atışları
    'R03': [('mermi-lazer', 128), ('mermi-yesil', 64), ('mermi-pompali', 64), ('atis-hayalet', 96), ('atis-boss', 128), ('tehlike-halka', 192)],
    # R08–R09: güç aurası (avcının etrafında, ortası boş): guc-imza-<karakter>
    'R08': [('guc-imza-kinkin', 192), ('guc-imza-veryi', 192), ('guc-imza-kornet', 192), ('guc-imza-mark', 192), ('guc-imza-kent', 192), ('guc-imza-ponko', 192)],
    # R09 istemi: 4 çiçek yaprağı (silsen), 5 tüy (sercin), 6 genel mermi izi parıltısı; Fanatik'in (Tornado Tekme) aurası yok
    'R09': [('guc-imza-gul', 192), ('guc-imza-rani', 192), ('guc-imza-beti', 192), ('guc-imza-silsen', 192), ('guc-imza-sercin', 192), ('mermi-iz-parilti', 128)],
    # R10: diken plakası, kalp toplama aurası, yerdeki hatıranın parıltısı (2-4. hücreler lav animasyonu: ANIMASYON)
    'R10': [('diken-plaka', 192), None, None, None, ('kalp-aura', 128), ('hatira-parilti', 160)],
    # R11: engel üstü küçük canlılar (engeller.js ENGEL_CANLI anahtarları; 6-15 px çizilir)
    'R11': [('canli-mum', 64), ('canli-goz', 64), ('canli-parilti', 64), ('canli-buhar', 64), ('canli-alevruhu', 64), ('canli-atesbocegi', 64)],
    # R12–R17: klasik temaların engel parçaları (tema<n>: game.js THEMES sırası). Adlar temadan bağımsız: duvar (duvar parçası),
    # buyuk (büyük obje: kule, ağaç…), obje1, obje2 (iki obje), gol (göl kıyısı), sinir (yatayda dikişsiz sınır şeridi, YATAY_DIKISSIZ)
    'R12': [('tema1-duvar', 256), ('tema1-buyuk', 256), ('tema1-obje1', 256), ('tema1-obje2', 256), ('tema1-gol', 256), ('tema1-sinir', 512)],
    'R13': [('tema2-duvar', 256), ('tema2-buyuk', 256), ('tema2-obje1', 256), ('tema2-obje2', 256), ('tema2-gol', 256), ('tema2-sinir', 512)],
    'R14': [('tema3-duvar', 256), ('tema3-buyuk', 256), ('tema3-obje1', 256), ('tema3-obje2', 256), ('tema3-gol', 256), ('tema3-sinir', 512)],
    'R15': [('tema4-duvar', 256), ('tema4-buyuk', 256), ('tema4-obje1', 256), ('tema4-obje2', 256), ('tema4-gol', 256), ('tema4-sinir', 512)],
    'R16': [('tema5-duvar', 256), ('tema5-buyuk', 256), ('tema5-obje1', 256), ('tema5-obje2', 256), ('tema5-gol', 256), ('tema5-sinir', 512)],
    'R17': [('tema6-duvar', 256), ('tema6-buyuk', 256), ('tema6-obje1', 256), ('tema6-obje2', 256), ('tema6-gol', 256), ('tema6-sinir', 512)],
    # R18–R22: Dünya Turu bölge aileleri (ulkeler.js aile kodu): aile-<KOD>-duvar, -kule, -gol; üst satır 1. aile, alt satır 2. aile
    'R18': [('aile-K-duvar', 256), ('aile-K-kule', 256), ('aile-K-gol', 256), ('aile-KS-duvar', 256), ('aile-KS-kule', 256), ('aile-KS-gol', 256)],
    'R19': [('aile-KP-duvar', 256), ('aile-KP-kule', 256), ('aile-KP-gol', 256), ('aile-SH-duvar', 256), ('aile-SH-kule', 256), ('aile-SH-gol', 256)],
    'R20': [('aile-SV-duvar', 256), ('aile-SV-kule', 256), ('aile-SV-gol', 256), ('aile-GA-duvar', 256), ('aile-GA-kule', 256), ('aile-GA-gol', 256)],
    'R21': [('aile-GDA-duvar', 256), ('aile-GDA-kule', 256), ('aile-GDA-gol', 256), ('aile-DA-duvar', 256), ('aile-DA-kule', 256), ('aile-DA-gol', 256)],
    'R22': [('aile-KA-duvar', 256), ('aile-KA-kule', 256), ('aile-KA-gol', 256), ('aile-LA-duvar', 256), ('aile-LA-kule', 256), ('aile-LA-gol', 256)],
    # R25–R41: ülke objeleri (her ülkeye iki ikonik obje: ulke-<KOD>-1, -2; sıra ve kod CHATGPT-ISTEMI-YENILEME.md'den)
    'R25': [('ulke-TR-1', 256), ('ulke-TR-2', 256), ('ulke-UA-1', 256), ('ulke-UA-2', 256), ('ulke-PL-1', 256), ('ulke-PL-2', 256)],  # peri bacaları; lale bahçesi; ayçiçeği tarlası; saman çatılı beyaz ev; Wawel ejderi; leylek yuvaları
    'R26': [('ulke-DE-1', 256), ('ulke-DE-2', 256), ('ulke-GB-1', 256), ('ulke-GB-2', 256), ('ulke-FR-1', 256), ('ulke-FR-2', 256)],  # guguklu saat evi; yarım ahşap evler; kırmızı telefon kulübeleri; saat kulesi; Eyfel Kulesi; lavanta tarlası
    'R27': [('ulke-IT-1', 256), ('ulke-IT-2', 256), ('ulke-ES-1', 256), ('ulke-ES-2', 256), ('ulke-MA-1', 256), ('ulke-MA-2', 256)],  # Kolezyum; gondollu kanal iskelesi; La Mancha yel değirmenleri; Elhamra'nın Aslanlı Çeşmesi; Şefşavan'ın mavi sokakları; fenerli çarşı tezgâhı
    'R28': [('ulke-DZ-1', 256), ('ulke-DZ-2', 256), ('ulke-CI-1', 256), ('ulke-CI-2', 256), ('ulke-GH-1', 256), ('ulke-GH-2', 256)],  # Sahra kumulları; Tassili n'Ajjer kaya kemerleri; kakao bahçesi; fil ailesi; kente dokuma tezgâhı; Kakum kanopi köprüsü
    'R29': [('ulke-NG-1', 256), ('ulke-NG-2', 256), ('ulke-CD-1', 256), ('ulke-CD-2', 256), ('ulke-AO-1', 256), ('ulke-AO-2', 256)],  # Zuma Kayası; konuşan davullar; okapi ormanı; Kongo Nehri pirogları; Kalandula Şelalesi; welwitschia bitkisi
    'R30': [('ulke-ZA-1', 256), ('ulke-ZA-2', 256), ('ulke-MZ-1', 256), ('ulke-MZ-2', 256), ('ulke-MG-1', 256), ('ulke-MG-2', 256)],  # Masa Dağı; Afrika penguenleri; dau yelkenlileri; kaju ağaçları; Baobab Caddesi; lemurlar
    'R31': [('ulke-TZ-1', 256), ('ulke-TZ-2', 256), ('ulke-UG-1', 256), ('ulke-UG-2', 256), ('ulke-KE-1', 256), ('ulke-KE-2', 256)],  # Kilimanjaro; Zanzibar oyma kapıları; dağ gorilleri; Murchison Şelalesi; zürafalar ve akasya; flamingolu göl
    'R32': [('ulke-ET-1', 256), ('ulke-ET-2', 256), ('ulke-SD-1', 256), ('ulke-SD-2', 256), ('ulke-EG-1', 256), ('ulke-EG-2', 256)],  # Aksum dikili taşları; gelada maymunları; Meroe piramitleri; deve pazarı; Gize piramitleri ve Sfenks; Nil'de feluka yelkenlileri
    'R33': [('ulke-YE-1', 256), ('ulke-YE-2', 256), ('ulke-SA-1', 256), ('ulke-SA-2', 256), ('ulke-PS-1', 256), ('ulke-PS-2', 256)],  # Sokotra ejder kanı ağaçları; Sana'a kule evleri; hurma bahçesi; AlUla Fil Kayası; zeytin bahçesi; Hayat Ağacı mozaiği
    'R34': [('ulke-IQ-1', 256), ('ulke-IQ-2', 256), ('ulke-IR-1', 256), ('ulke-IR-2', 256), ('ulke-UZ-1', 256), ('ulke-UZ-2', 256)],  # kamış mudhif evleri; şenaşil ahşap balkonlar; Siose Pol köprüsü; Yezd rüzgâr kuleleri; İpek Yolu kervanı; kavun pazarı
    'R35': [('ulke-AF-1', 256), ('ulke-AF-2', 256), ('ulke-PK-1', 256), ('ulke-PK-2', 256), ('ulke-IN-1', 256), ('ulke-IN-2', 256)],  # uçurtmalı tepe; nar bahçesi; süslü kamyonlar; Hunza kayısı bahçesi; Hawa Mahal; lotus göleti ve tavus kuşları
    'R36': [('ulke-BD-1', 256), ('ulke-BD-2', 256), ('ulke-MM-1', 256), ('ulke-MM-2', 256), ('ulke-TH-1', 256), ('ulke-TH-2', 256)],  # süslü rikşalar; Sundarbans ve Bengal kaplanı; Inle Gölü balıkçıları; Pathein şemsiyeleri; yüzen pazar; tuk-tuk
    'R37': [('ulke-MY-1', 256), ('ulke-MY-2', 256), ('ulke-ID-1', 256), ('ulke-ID-2', 256), ('ulke-PH-1', 256), ('ulke-PH-2', 256)],  # Petronas İkiz Kuleleri; Rafflesia çiçeği; Komodo ejderleri; pirinç terasları; Çikolata Tepeleri; jeepney
    'R38': [('ulke-VN-1', 256), ('ulke-VN-2', 256), ('ulke-CN-1', 256), ('ulke-CN-2', 256), ('ulke-KR-1', 256), ('ulke-KR-2', 256)],  # Ha Long Körfezi; Hoi An fenerleri; pandalar ve bambu; ejder dansı; hanok evleri; kimçi küpleri
    'R39': [('ulke-JP-1', 256), ('ulke-JP-2', 256), ('ulke-RU-1', 256), ('ulke-RU-2', 256), ('ulke-CA-1', 256), ('ulke-CA-2', 256)],  # kiraz ağaçları; Fuji Dağı; matruşka bebekleri; oymalı ahşap izba; akçaağaç ormanı ve şurup; kunduz barajı
    'R40': [('ulke-US-1', 256), ('ulke-US-2', 256), ('ulke-MX-1', 256), ('ulke-MX-2', 256), ('ulke-CO-1', 256), ('ulke-CO-2', 256)],  # Özgürlük Heykeli; Büyük Kanyon; papel picado süslü pazar; ajolote göleti; Kokora mum palmiyeleri; Cartagena'nın balkonlu evleri
    'R41': [('ulke-PE-1', 256), ('ulke-PE-2', 256), ('ulke-BR-1', 256), ('ulke-BR-2', 256), ('ulke-AR-1', 256), ('ulke-AR-2', 256)],  # Machu Picchu terasları; lamalar; Amazon tukanları ve araları; Şeker Somunu Dağı; Perito Moreno Buzulu; Caminito'nun renkli evleri
    # R42: yağmur çizgisi + sıçrama, suya düşme halkaları (1-3 şelale animasyonu, 6 opak dere suyu dokusu: DOKU_PAFTALARI)
    'R42': [None, None, None, ('yagmur-damla', 128), ('su-halka', 160), None],
    # R43: Dünya Turu pasaport damgası, uçak (yandan / üstten) ve harita simgeleri (kilitli, şimdiki, gezilmiş)
    'R43': [('tur-damga', 192), ('tur-ucak-yan', 192), ('tur-ucak-ust', 192), ('tur-kilit', 96), ('tur-ucak-simge', 96), ('tur-pasaport', 96)],
    # R44: oyun arayüzü: joystick tabanı ve topuzu, fenerli hayalet amblemi, anlatıcı parşömeni, boş defter yuvası, güç yıldızı
    'R44': [('joystick-taban', 192), ('joystick-topuz', 128), ('amblem-hayalet', 192), ('ikon-parsomen', 96), ('ikon-defter-bos', 128), ('ikon-guc-yildiz', 96)],
    # Z02–Z03: engel ve donatı diplerine, yol kenarlarına zemin süsleri (CHATGPT-ISTEMI-ZEMIN.md)
    'Z02': [('sus-cimen', 192), ('sus-kaya', 192), ('sus-cicek', 160), ('sus-cimen-serit', 256), ('sus-cakil', 160), ('sus-yaprak', 192)],
    'Z03': [('sus-basamak', 192), ('sus-tahta-yol', 192), ('sus-su-birikintisi', 192), ('sus-yosun', 192), ('sus-cali', 160), ('sus-mantar', 128)],
    # Z04: patika ayrımlarında tabelalar ve yol kenarı süsleri (CHATGPT-ISTEMI-ZEMIN.md; tabelada yazı yok)
    # Z24-Z29: zemin uyumu (CHATGPT-ISTEMI-UYUM.md): diken öbekleri, kenar şeritleri (YATAY_HARMAN), göl süsleri
    'Z25': [(f'tema{n}-diken', 128) for n in range(1, 7)],
    'Z26': [(f'tema{n}-kenar', 384) for n in range(1, 7)],
    'Z27': [(f'aile-{a}-kenar', 384) for a in ('K', 'KS', 'KP', 'SH', 'SV', 'GA')],
    'Z28': [(f'aile-{a}-kenar', 384) for a in ('GDA', 'DA', 'KA', 'LA')] + [None, None],
    'Z29': [('gol-sus-buz', 160), ('gol-sus-palmiye', 192), ('gol-sus-bambu', 160), ('gol-sus-koi', 160),
            ('gol-sus-iskele', 192), ('gol-sus-yildiz', 128)],
    'Z04': [('tabela-1', 192), ('tabela-2', 192), ('tabela-tas', 160), ('sus-yol-taslari', 256), ('sus-toprak-leke', 192), ('sus-uzun-cimen', 192)],
    'K06': [('donati-fici', 160), ('donati-sandik', 160), ('donati-fener', 192), ('donati-bank', 160), ('donati-tabela', 160), ('donati-saman', 192)],
    'K07': [('donati-cali', 160), ('donati-ciceklik', 160), ('donati-mantar', 128), ('donati-kutuk', 160), ('donati-tas', 160), ('donati-yaprak', 160)],
    'K08': [('donati-balkabagi', 128), ('donati-araba', 192), ('donati-cit', 160), ('donati-korkuluk', 192), ('donati-mum', 128), ('donati-orumcek', 160)],
    'K10': [('silah-yildiz', 192), ('silah-ejder', 192), ('silah-gokkusagi', 192), None, None, None],
    'K11': [None, None, None, ('efsane-rozet', 128), ('efsane-sandik', 192), ('efsane-parilti', 192)],
    'R47': [('menu-amblem', 256), ('menu-kaide', 256), ('menu-spot', 256), ('menu-dugme-yesil', 256), ('menu-dugme-mor', 256), ('menu-dugme-turuncu', 256)],
    'R49': [('menu-dugme-camgobegi', 256), ('menu-dugme-cam', 192), ('menu-sayac', 192), ('menu-konfeti', 192), ('menu-parilti', 128), ('menu-bakan', 192)],
    'R50': [('kutlama-serit', 256), None, None, None, ('gecit-kapali', 256), ('gecit-acik', 256)],
    'R48': [None, None, None, ('menu-kayan', 192), ('menu-yarasa', 128), ('menu-fener', 128)],
    'K04': [('yuva-mezarlik', 256), ('yuva-magara', 256), ('yuva-izbe', 256), ('yuva-kovuk', 256), ('yuva-kuyu', 256), ('yuva-kripta', 256)],
    # Ünlü yapılar (YAPI-SARTNAME.md §4): Z(52 + ülke sırası), ülke başına 6 yapı; var olan objeyle karşılanan sıra None
    'Z53': [('yapi-TR-1', 256), ('yapi-TR-2', 256), ('yapi-TR-3', 256), ('yapi-TR-4', 256), ('yapi-TR-5', 256), ('yapi-TR-6', 256)],
    'Z54': [('yapi-UA-1', 256), ('yapi-UA-2', 256), ('yapi-UA-3', 256), ('yapi-UA-4', 256), ('yapi-UA-6', 256), None],  # UA
    'Z55': [('yapi-PL-1', 256), ('yapi-PL-2', 256), ('yapi-PL-3', 256), ('yapi-PL-4', 256), ('yapi-PL-5', 256), ('yapi-PL-6', 256)],  # PL
    'Z56': [('yapi-DE-1', 256), ('yapi-DE-2', 256), ('yapi-DE-3', 256), ('yapi-DE-4', 256), ('yapi-DE-6', 256), None],  # DE
    'Z57': [('yapi-GB-1', 256), ('yapi-GB-2', 256), ('yapi-GB-3', 256), ('yapi-GB-4', 256), ('yapi-GB-5', 256), ('yapi-GB-6', 256)],  # GB
    'Z58': [('yapi-FR-2', 256), ('yapi-FR-3', 256), ('yapi-FR-4', 256), ('yapi-FR-5', 256), ('yapi-FR-6', 256), None],  # FR
    'Z59': [('yapi-IT-2', 256), ('yapi-IT-3', 256), ('yapi-IT-4', 256), ('yapi-IT-5', 256), ('yapi-IT-6', 256), None],  # IT
    'Z60': [('yapi-ES-2', 256), ('yapi-ES-4', 256), ('yapi-ES-5', 256), ('yapi-ES-6', 256), None, None],  # ES
    'Z61': [('yapi-MA-1', 256), ('yapi-MA-2', 256), ('yapi-MA-4', 256), ('yapi-MA-5', 256), ('yapi-MA-6', 256), None],  # MA
    'Z62': [('yapi-DZ-1', 256), ('yapi-DZ-2', 256), ('yapi-DZ-3', 256), ('yapi-DZ-4', 256), ('yapi-DZ-5', 256), None],  # DZ
    'Z63': [('yapi-CI-1', 256), ('yapi-CI-2', 256), ('yapi-CI-3', 256), ('yapi-CI-4', 256), ('yapi-CI-5', 256), ('yapi-CI-6', 256)],  # CI
    'Z64': [('yapi-GH-1', 256), ('yapi-GH-2', 256), ('yapi-GH-3', 256), ('yapi-GH-5', 256), ('yapi-GH-6', 256), None],  # GH
    'Z65': [('yapi-NG-1', 256), ('yapi-NG-2', 256), ('yapi-NG-4', 256), ('yapi-NG-5', 256), ('yapi-NG-6', 256), None],  # NG
    'Z66': [('yapi-CD-1', 256), ('yapi-CD-2', 256), ('yapi-CD-3', 256), ('yapi-CD-4', 256), ('yapi-CD-5', 256), ('yapi-CD-6', 256)],  # CD
    'Z67': [('yapi-AO-1', 256), ('yapi-AO-2', 256), ('yapi-AO-3', 256), ('yapi-AO-5', 256), ('yapi-AO-6', 256), None],  # AO
    'Z68': [('yapi-ZA-1', 256), ('yapi-ZA-2', 256), ('yapi-ZA-3', 256), ('yapi-ZA-5', 256), ('yapi-ZA-6', 256), None],  # ZA
    'Z69': [('yapi-MZ-1', 256), ('yapi-MZ-2', 256), ('yapi-MZ-3', 256), ('yapi-MZ-4', 256), ('yapi-MZ-5', 256), ('yapi-MZ-6', 256)],  # MZ
    'Z70': [('yapi-MG-1', 256), ('yapi-MG-3', 256), ('yapi-MG-4', 256), ('yapi-MG-5', 256), ('yapi-MG-6', 256), None],  # MG
    'Z71': [('yapi-TZ-2', 256), ('yapi-TZ-4', 256), ('yapi-TZ-5', 256), ('yapi-TZ-6', 256), None, None],  # TZ
    'Z72': [('yapi-UG-1', 256), ('yapi-UG-2', 256), ('yapi-UG-4', 256), ('yapi-UG-5', 256), ('yapi-UG-6', 256), None],  # UG
    'Z73': [('yapi-KE-1', 256), ('yapi-KE-2', 256), ('yapi-KE-3', 256), ('yapi-KE-4', 256), ('yapi-KE-5', 256), ('yapi-KE-6', 256)],  # KE
    'Z74': [('yapi-ET-2', 256), ('yapi-ET-3', 256), ('yapi-ET-4', 256), ('yapi-ET-5', 256), ('yapi-ET-6', 256), None],  # ET
    'Z75': [('yapi-SD-2', 256), ('yapi-SD-3', 256), ('yapi-SD-4', 256), ('yapi-SD-5', 256), ('yapi-SD-6', 256), None],  # SD
    'Z76': [('yapi-EG-2', 256), ('yapi-EG-3', 256), ('yapi-EG-4', 256), ('yapi-EG-5', 256), ('yapi-EG-6', 256), None],  # EG
    'Z77': [('yapi-YE-2', 256), ('yapi-YE-3', 256), ('yapi-YE-4', 256), ('yapi-YE-5', 256), None, None],  # YE
    'Z78': [('yapi-SA-1', 256), ('yapi-SA-2', 256), ('yapi-SA-3', 256), ('yapi-SA-4', 256), ('yapi-SA-5', 256), None],  # SA
    'Z79': [('yapi-PS-1', 256), ('yapi-PS-2', 256), ('yapi-PS-3', 256), ('yapi-PS-4', 256), ('yapi-PS-5', 256), ('yapi-PS-6', 256)],  # PS
    'Z80': [('yapi-IQ-1', 256), ('yapi-IQ-2', 256), ('yapi-IQ-3', 256), ('yapi-IQ-4', 256), ('yapi-IQ-5', 256), None],  # IQ
    'Z81': [('yapi-IR-1', 256), ('yapi-IR-3', 256), ('yapi-IR-4', 256), ('yapi-IR-6', 256), None, None],  # IR
    'Z82': [('yapi-UZ-1', 256), ('yapi-UZ-2', 256), ('yapi-UZ-3', 256), ('yapi-UZ-4', 256), ('yapi-UZ-5', 256), ('yapi-UZ-6', 256)],  # UZ
    'Z83': [('yapi-AF-1', 256), ('yapi-AF-2', 256), ('yapi-AF-3', 256), ('yapi-AF-4', 256), ('yapi-AF-5', 256), ('yapi-AF-6', 256)],  # AF
    'Z84': [('yapi-PK-1', 256), ('yapi-PK-2', 256), ('yapi-PK-3', 256), ('yapi-PK-4', 256), ('yapi-PK-5', 256), ('yapi-PK-6', 256)],  # PK
    'Z85': [('yapi-IN-1', 256), ('yapi-IN-3', 256), ('yapi-IN-4', 256), ('yapi-IN-5', 256), ('yapi-IN-6', 256), None],  # IN
    'Z86': [('yapi-BD-1', 256), ('yapi-BD-2', 256), ('yapi-BD-3', 256), ('yapi-BD-4', 256), ('yapi-BD-5', 256), None],  # BD
    'Z87': [('yapi-MM-1', 256), ('yapi-MM-2', 256), ('yapi-MM-3', 256), ('yapi-MM-4', 256), ('yapi-MM-5', 256), ('yapi-MM-6', 256)],  # MM
    'Z88': [('yapi-TH-1', 256), ('yapi-TH-2', 256), ('yapi-TH-3', 256), ('yapi-TH-4', 256), ('yapi-TH-5', 256), ('yapi-TH-6', 256)],  # TH
    'Z89': [('yapi-MY-2', 256), ('yapi-MY-3', 256), ('yapi-MY-4', 256), ('yapi-MY-5', 256), ('yapi-MY-6', 256), None],  # MY
    'Z90': [('yapi-ID-1', 256), ('yapi-ID-2', 256), ('yapi-ID-3', 256), ('yapi-ID-4', 256), ('yapi-ID-5', 256), ('yapi-ID-6', 256)],  # ID
    'Z91': [('yapi-PH-1', 256), ('yapi-PH-2', 256), ('yapi-PH-3', 256), ('yapi-PH-4', 256), ('yapi-PH-5', 256), None],  # PH
    'Z92': [('yapi-VN-1', 256), ('yapi-VN-2', 256), ('yapi-VN-3', 256), ('yapi-VN-4', 256), ('yapi-VN-5', 256), None],  # VN
    'Z93': [('yapi-CN-1', 256), ('yapi-CN-2', 256), ('yapi-CN-3', 256), ('yapi-CN-4', 256), ('yapi-CN-5', 256), ('yapi-CN-6', 256)],  # CN
    'Z94': [('yapi-KR-1', 256), ('yapi-KR-3', 256), ('yapi-KR-4', 256), ('yapi-KR-5', 256), ('yapi-KR-6', 256), None],  # KR
    'Z95': [('yapi-JP-1', 256), ('yapi-JP-3', 256), ('yapi-JP-4', 256), ('yapi-JP-5', 256), ('yapi-JP-6', 256), None],  # JP
    'Z96': [('yapi-RU-1', 256), ('yapi-RU-2', 256), ('yapi-RU-3', 256), ('yapi-RU-4', 256), ('yapi-RU-6', 256), None],  # RU
    'Z97': [('yapi-CA-1', 256), ('yapi-CA-2', 256), ('yapi-CA-3', 256), ('yapi-CA-4', 256), ('yapi-CA-5', 256), ('yapi-CA-6', 256)],  # CA
    'Z98': [('yapi-US-3', 256), ('yapi-US-4', 256), ('yapi-US-5', 256), ('yapi-US-6', 256), None, None],  # US
    'Z99': [('yapi-MX-1', 256), ('yapi-MX-2', 256), ('yapi-MX-3', 256), ('yapi-MX-4', 256), ('yapi-MX-5', 256), ('yapi-MX-6', 256)],  # MX
    'Z100': [('yapi-CO-2', 256), ('yapi-CO-3', 256), ('yapi-CO-4', 256), ('yapi-CO-5', 256), None, None],  # CO
    'Z101': [('yapi-PE-2', 256), ('yapi-PE-3', 256), ('yapi-PE-4', 256), ('yapi-PE-5', 256), ('yapi-PE-6', 256), None],  # PE
    'Z102': [('yapi-BR-2', 256), ('yapi-BR-3', 256), ('yapi-BR-4', 256), ('yapi-BR-5', 256), ('yapi-BR-6', 256), None],  # BR
    'Z103': [('yapi-AR-1', 256), ('yapi-AR-3', 256), ('yapi-AR-4', 256), ('yapi-AR-5', 256), ('yapi-AR-6', 256), None],  # AR
}



# Fırtına bulutları gri-kara olmalı (kullanıcı: "önceki gibi gri kara renkli olsun, böyle çok renkli değil"): K03'ün mor bulutları
# parlaklığına göre arduvaz griye boyanır; bulut-4'ün çizili damlaları silinir (yağmur kodla, canlı çizilir).
GRI_BULUT = {'bulut-2', 'bulut-3', 'bulut-4'}


def bulutu_grile(hucre, damla_sil):
    px = hucre.load()
    w, h = hucre.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if not a:
                continue
            if damla_sil and g > r + 60 and b > r + 80:  # mavi-camgöbeği damla (mor bulutta g < r)
                px[x, y] = (0, 0, 0, 0)
                continue
            l = (0.3 * r + 0.59 * g + 0.11 * b) / 255
            # kara arduvaz (#2c313d) → orta gri (#868c9a), hafif mavi ton
            px[x, y] = (round(44 + l * 90), round(49 + l * 90), round(61 + l * 90), a)
    if damla_sil:
        hucre = en_buyuk_parca(hucre)  # damla kalıntıları (kenar pikselleri) gövdeden ayrık: yalnız bulut kalır
    kutu = hucre.getbbox()
    return hucre.crop(kutu) if kutu else hucre

# Arka planı saydam yerine hafif gri pusla gelen paftalar: belirgin nesneden (alfa ≥ 150) ~7 px'ten uzak pus silinir
PUS_PAFTALAR = {'R49', 'K07', 'R28'}
# Hücrede aynı nesneden birkaç tane var, oyun her birini ayrı çizer: yalnız en büyük parça kesilir
# Yeniden üretilen paftalar: diskte varsa aynı adlı resimleri ve animasyonları eski paftalar yazmaz
YERINE_GECEN = {'K13': {'kopru-kapali', 'kopru-acik', 'kopru-in'}}


def yerine_gecildi(anahtar, pafta):
    """Anahtar (resim ya da animasyon adı), diskte bulunan daha yeni bir paftada üretiliyorsa True (pafta o pafta değilse)."""
    for yeni, adlar in YERINE_GECEN.items():
        if yeni != pafta and anahtar in adlar and os.path.exists(os.path.join(HAMEK, f'{yeni}.png')):
            return True
    return False


TEK_PARCA = {'mermi-pompali', 'mermi-yesil', 'tema6-gol', 'tema1-gol'}
# Parıltısı komşusuna değen nesneler: hücre içinde elle kırpılır (x0, y0, x1, y1; sütun yoğunluğunun en düşük yerinden)
YATAY_DIKISSIZ = {f'tema{n}-sinir' for n in range(1, 7)}  # yan yana döşenen sınır şeritleri
# Kenar şeritleri (düzensiz taş/toprak): dönem aranmaz, uçlar yatayda harmanlanır
YATAY_HARMAN = {f'tema{n}-kenar' for n in range(1, 7)} | {f'aile-{a}-kenar' for a in ('K', 'KS', 'KP', 'SH', 'SV', 'GA', 'GDA', 'DA', 'KA', 'LA')}
HARMAN_PAY = 40
HUCRE_KIRP = {'mermi-yesil': (0, 0, 297, 512)}


# Pusu koyu ve nesneye yapışık gelen paftalar: dar kenar payı (≈2 px) ve yüksek eşik (alfa < 90 silinir), hale kalmasın
PUS_GUCLU = {'R28'}


def pusu_sil(hucre, guclu=False):
    from PIL import ImageChops, ImageFilter
    a = hucre.getchannel('A')
    esik, pay, alt = (200, 5, 90) if guclu else (150, 15, 30)
    yakin = a.point(lambda v: 255 if v >= esik else 0).filter(ImageFilter.MaxFilter(pay))
    hucre = hucre.copy()
    hucre.putalpha(ImageChops.multiply(a, yakin).point(lambda v: 0 if v < alt else v))
    return hucre


def kenar_temizle(hucre, pay=6):
    """Yolculuk paftalarında hücre sınırında ChatGPT'nin bıraktığı 1-2 px ızgara çizgisi: hücrenin dış pay'ı saydam yapılır
    (parçaların payı istemde ≥ 27 px, nesneye dokunmaz)."""
    hucre = hucre.copy()
    w, h = hucre.size
    bos = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    maske = Image.new('L', (w, h), 255)
    maske.paste(0, (pay, pay, w - pay, h - pay))
    hucre.paste(bos, (0, 0), maske)
    return hucre


def kirinti_sil(hucre, oran=0.003):
    """Yolculuk hücrelerinde komşu hücreden taşan küçük kopuk parçalar (birkaç düzine piksel) silinir: 8-komşulu bileşenlerden
    alanı toplam opak alanın oran'ından küçük olanlar saydam yapılır (kristal, çiçek gibi gerçek süsler bundan büyüktür)."""
    import numpy as np
    from scipy import ndimage
    a = np.asarray(hucre.getchannel('A'))
    etiket, n = ndimage.label(a > 40, structure=np.ones((3, 3)))
    if n < 2:
        return hucre
    alan = ndimage.sum(np.ones_like(a), etiket, range(1, n + 1))
    kucuk = [i + 1 for i, v in enumerate(alan) if v < alan.sum() * oran]
    if not kucuk:
        return hucre
    sil = ndimage.binary_dilation(np.isin(etiket, kucuk), iterations=2)
    yeni = a.copy(); yeni[sil] = 0
    hucre = hucre.copy(); hucre.putalpha(Image.fromarray(yeni))
    return hucre


def ek_hucreler(liste):
    for pafta, hucreler in EK_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMEK, f'{pafta}.png')
        if not os.path.exists(yol):
            yol = os.path.join(HAMELIT, f'{pafta}.png')
        if not os.path.exists(yol):
            yol = os.path.join(HAMYENI, f'{pafta}.png')  # R paftaları (CHATGPT-ISTEMI-YENILEME.md)
        if not os.path.exists(yol):
            yol = os.path.join(HAMZEMIN, f'{pafta}.png')  # Z paftaları (CHATGPT-ISTEMI-ZEMIN.md)
        if not os.path.exists(yol):
            yol = os.path.join(HAMYOL, f'{pafta}.png')  # J07-J12 (CHATGPT-ISTEMI-YOLCULUK.md)
        if not os.path.exists(yol):
            yol = os.path.join(HAM, f'{pafta}.png')  # eski ana paftalar (K6 bot)
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i, hc in enumerate(hucreler):
            if not hc:
                continue
            anahtar, en = hc
            if yerine_gecildi(anahtar, pafta):
                continue
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            if pafta == 'Z28':
                hucre = kenar_temizle(hucre, 8)  # hücre ızgara çizgileri
            if yol.startswith(HAMYOL):
                hucre = kirinti_sil(pusu_sil(kenar_temizle(hucre), True))  # J07-J11: kulelerin üstünde soluk hale kalıyordu (alfa ~50)
            if anahtar in HUCRE_KIRP:
                hucre = hucre.crop(HUCRE_KIRP[anahtar])
            if anahtar in TEK_PARCA:
                hucre = en_buyuk_parca(hucre)
            if pafta in PUS_PAFTALAR:
                hucre = pusu_sil(hucre, pafta in PUS_GUCLU)
            if anahtar.startswith('yapi-'):
                hucre = kirinti_sil(hucre)  # ünlü yapılar: hücrede kalan küçük kopuk kırıntılar (komşu hücreden taşan uçlar)
            kutu = hucre.getbbox()
            if not kutu:
                sys.exit(f'{pafta} hücre {i + 1} ({anahtar}) boş')
            hucre = hucre.crop(kutu)
            if anahtar in YATAY_DIKISSIZ:
                hucre = donem_kirp(hucre)
            if anahtar in YATAY_HARMAN:
                hucre = dikissiz_dikey(hucre.transpose(Image.ROTATE_90), HARMAN_PAY).transpose(Image.ROTATE_270)
            if anahtar in GRI_BULUT:
                hucre = bulutu_grile(hucre, anahtar == 'bulut-4')
            oran = en / max(hucre.size)
            if oran < 1:
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [hucre.width, hucre.height]
        print(f'✓ {pafta}')


# Yolculuk paftaları (gorsel/hamyol, CHATGPT-ISTEMI-YOLCULUK.md): J01–J06 normal oyunun 6 teması (tema sırası game.js THEMES).
# Hücre 1 opak, dikeyde dikişsiz nehir dokusu; öbürleri saydam (pusla gelir, pusu_sil). Anahtar: yol<tema>-<parça>.
YOL_HUCRELER = [('nehir', 256), ('kopru-acik', 256), ('kopru-kapali', 256), ('arena', 256), ('tabela', 160), ('bayrak', 128)]


def dikissiz_dikey(im, k=48):
    """ChatGPT'nin "dikişsiz" dokusu tam dikişsiz gelmez: alt k satır üst k satırla yumuşak geçişle karıştırılıp kesilir
    (çıktının son satırı ilk satırına komşu olur, dikeyde döşenince dikiş görünmez)."""
    w, h = im.size
    out = im.crop((0, 0, w, h - k))
    for y in range(k):
        t = (y + 0.5) / k
        satir = Image.blend(im.crop((0, h - k + y, w, h - k + y + 1)), im.crop((0, y, w, y + 1)), t)
        out.paste(satir, (0, y))
    return out


def donem_kirp(im):
    """Yan yana döşenecek şerit: desenin tekrar aralığı (sütun benzerliğiyle) bulunur, şerit tam sayıda aralıktan kesilir;
    sağ uç sol uca kendiliğinden oturur (geçişli karıştırma kemer gibi belirgin desende hayalet çift görüntü bırakıyor)."""
    import numpy as np
    a = np.asarray(im.convert('RGBA'), dtype=np.float32)
    w = a.shape[1]
    pay = max(4, w // 20)
    en_iyi = None
    for p in range(max(16, w // 10), w // 2):
        fark = np.abs(a[:, pay:w - pay - p] - a[:, pay + p:w - pay]).mean()
        if en_iyi is None or fark < en_iyi[0] - 1e-6:
            en_iyi = (fark, p)
    p = en_iyi[1]
    n = max(1, (w - 2 * pay) // p)
    serit = im.crop((pay, 0, pay + n * p + 6, im.height))
    # ek yerindeki küçük renk sıçraması için 6 px geçiş (dönem kesiminden sonra çift görüntü bırakmaz)
    return dikissiz_dikey(serit.transpose(Image.ROTATE_90), 6).transpose(Image.ROTATE_270)


# Opak döşeme dokuları (gorsel/hamyeni): anahtar → (yön); 'iki' her yönde, 'dikey' yalnız alt-üst dikişsiz. Tam hücre alınır,
# dikissiz_dikey ile önce dikey, sonra (90° çevrilerek) yatay ek yeri giderilir, 256 px kareye indirilir.
DOKU_PAFTALARI = {
    'R23': [('aile-K-zemin', 'iki'), ('aile-KS-zemin', 'iki'), ('aile-KP-zemin', 'iki'), ('aile-SH-zemin', 'iki'),
            ('aile-SV-zemin', 'iki'), ('doku-kaplica', 'iki')],
    'R24': [('aile-GA-zemin', 'iki'), ('aile-GDA-zemin', 'iki'), ('aile-DA-zemin', 'iki'), ('aile-KA-zemin', 'iki'),
            ('aile-LA-zemin', 'iki'), ('nehir-doku', 'dikey')],
    'R42': [None, None, None, None, None, ('dere-su', 'iki')],
    'Z24': [(f'tema{n}-diken-taban', 'iki') for n in range(1, 7)],
    'Z28': [None, None, None, None, ('doku-lav-1', 'iki'), ('doku-lav-2', 'iki')],
    'J12': [('yol-nehir-ortak', 'dikey'), None, None, None, None, None],
    # Z01: zemin katmanı dokuları (yollar ve alan lekeleri; CHATGPT-ISTEMI-ZEMIN.md)
    'Z01': [('zemin-yol-toprak', 'iki'), ('zemin-yol-tas', 'iki'), ('zemin-cimen', 'iki'), ('zemin-kuru', 'iki'),
            ('zemin-kum', 'iki'), ('zemin-yosunlu-tas', 'iki')],
    # Z05–Z07: üç çeyrek açılı, ışığı işlenmiş el boyaması zeminler (kullanıcı, 26 Kasım 2026). Diskte varsa eski kaynakların
    # (tema paftaları, R23/R24) aynı adlı zeminlerinin yerine geçer: bkz. yeni_zemin_var.
    'Z05': [(f'tema{n}-zemin', 'iki') for n in range(1, 7)],
    # Hücre → aile, ailenin karakterine göre (ulke-aileleri.js ULKE_AILELERI): K Avrupa çayır, KS Anadolu/Ortadoğu taşlı yamaç,
    # SV savan kuru bozkır, KP Kuzey Afrika çölü, SH Sahel kızıl toprak, GA Güney Asya tropik toprak; LA Latin Amerika nemli
    # yeşil, DA Doğu Asya dağ kayası, GDA Güneydoğu Asya teras yeşili, KA Kuzey Amerika orman tabanı (iğne yaprak)
    'Z06': [('aile-K-zemin', 'iki'), ('aile-KS-zemin', 'iki'), ('aile-SV-zemin', 'iki'), ('aile-KP-zemin', 'iki'),
            ('aile-SH-zemin', 'iki'), ('aile-GA-zemin', 'iki')],
    'Z07': [('aile-LA-zemin', 'iki'), ('aile-DA-zemin', 'iki'), ('zemin-kiragi', 'iki'), ('aile-GDA-zemin', 'iki'),
            ('aile-KA-zemin', 'iki'), ('zemin-catlak-tas', 'iki')],
}
YENI_ZEMIN_PAFTALARI = ('Z05', 'Z06', 'Z07')
# Z08-Z23: TEK PARÇA kaotik zemin dokuları (kullanıcı: "zemin görselleri çok fazla kendini tekrar ediyor, daha kaotik
# olmalı"; hamzemin/DURUM.md). Bütün resim alınır, iki yönde dikişsiz yapılır, 768 px'e indirilir; oyunda 768 birimde
# döşenir (gorsel.js zeminBirimi). Diskte varsa Z05-Z07 ve eski kaynakların aynı adlı zeminlerinin yerine geçer.
TEK_DOKU = {f'Z{8 + i:02d}': f'tema{i + 1}-zemin' for i in range(6)}
TEK_DOKU.update({f'Z{14 + i:02d}': f'aile-{a}-zemin' for i, a in enumerate(['K', 'KS', 'KP', 'SH', 'SV', 'GA', 'GDA', 'DA', 'KA', 'LA'])})
TEK_DOKU_BOY = 768
TEMA_ZEMIN_HEDEF = (68, 18)  # Z05 tema zeminleri: koyu denge ama boyamanın ayrıntısı korunur (sapma 10'da desen düzleşiyordu)
KATMAN_HEDEF = (80, 16)  # Z01 yol ve leke dokuları: koyu tema zemininde (35) seçilir ama göz almaz; ayrıntı korunur


def tek_doku_var(anahtar):
    """Anahtar, diskte bulunan tek parça bir Z08–Z23 dokusunda kesiliyorsa True."""
    return any(k == anahtar and os.path.exists(os.path.join(HAMZEMIN, f'{p}.png')) for p, k in TEK_DOKU.items())


def yeni_zemin_var(anahtar):
    """Anahtar, diskte bulunan bir Z05–Z07 paftasında ya da tek parça Z08–Z23 dokusunda kesiliyorsa True: eski kaynak bu
    zemini yazmaz."""
    if tek_doku_var(anahtar):
        return True
    for pafta in YENI_ZEMIN_PAFTALARI:
        if any(hc and hc[0] == anahtar for hc in DOKU_PAFTALARI[pafta]) and \
                os.path.exists(os.path.join(HAMZEMIN, f'{pafta}.png')):
            return True
    return False
# Dünya Turu zeminleri ChatGPT'den parlak (120-180) ve çok desenli (sapma 12-29) geliyor; oyunun renk dengesi koyu zemine
# kurulu (klasik temalar 35 / 5-10). Her aile zemini rengini koruyarak bu parlaklığa ve en çok bu desen sapmasına çekilir.
ZEMIN_HEDEF = (95, 9)  # (ortalama parlaklık, en büyük parlaklık sapması), 0-255


def zemin_sakinlestir(im, hedef=None):
    """Zemin dokusunu ZEMIN_HEDEF'e çeker: desen sapması (parlaklık) en çok hedef kadar, ortalama parlaklık hedefte; renk tonu korunur."""
    import numpy as np
    a = np.asarray(im.convert('RGB'), dtype=np.float32)
    lum = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    m, sd = float(lum.mean()), float(lum.std()) or 1.0
    hedef_m, hedef_sd = hedef or ZEMIN_HEDEF
    k = min(1.0, hedef_sd / sd)
    ort = a.reshape(-1, 3).mean(axis=0)
    a = ort + (a - ort) * k            # deseni sakinleştir (ortalama renge yaklaştır)
    a = a * (hedef_m / max(1.0, m))    # parlaklığı hedefe çek (ton ve doygunluk oranı korunur)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def doku_hucreleri(liste):
    for pafta, hucreler in DOKU_PAFTALARI.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMYENI, f'{pafta}.png')
        if not os.path.exists(yol):
            yol = os.path.join(HAMZEMIN, f'{pafta}.png')
        if not os.path.exists(yol):
            yol = os.path.join(HAMYOL, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGB')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i, hc in enumerate(hucreler):
            if not hc:
                continue
            anahtar, yon = hc
            if (pafta not in YENI_ZEMIN_PAFTALARI and yeni_zemin_var(anahtar)) or tek_doku_var(anahtar):
                continue
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = dikissiz_dikey(resim.crop((x0, y0, x0 + 512, y0 + 512)))
            if yon == 'iki':
                hucre = dikissiz_dikey(hucre.transpose(Image.ROTATE_90)).transpose(Image.ROTATE_270)
            boy = DOKU if anahtar.startswith('tema') else 256  # tema zeminleri eskisi gibi 512 px (oyunda 256 birim)
            hucre = hucre.resize((boy, boy), Image.LANCZOS)
            if anahtar.startswith('aile-') and anahtar.endswith('-zemin'):
                hucre = zemin_sakinlestir(hucre)
            elif anahtar.startswith('tema') and anahtar.endswith('-zemin'):
                hucre = zemin_sakinlestir(hucre, TEMA_ZEMIN_HEDEF)
            elif anahtar.startswith('zemin-'):
                hucre = zemin_sakinlestir(hucre, KATMAN_HEDEF)
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=86, method=6)
            liste[anahtar] = [boy, boy]
        print(f'✓ {pafta} (doku)')


def tek_dokular(liste):
    for pafta, anahtar in TEK_DOKU.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMZEMIN, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGB')
        k = min(resim.size)
        resim = resim.crop(((resim.width - k) // 2, (resim.height - k) // 2, (resim.width - k) // 2 + k, (resim.height - k) // 2 + k))
        doku = dikissiz_dikey(resim, 64)
        doku = dikissiz_dikey(doku.transpose(Image.ROTATE_90), 64).transpose(Image.ROTATE_270)
        doku = doku.resize((TEK_DOKU_BOY, TEK_DOKU_BOY), Image.LANCZOS)
        doku = zemin_sakinlestir(doku, TEMA_ZEMIN_HEDEF if anahtar.startswith('tema') else ZEMIN_HEDEF)
        doku.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=84, method=6)
        liste[anahtar] = [TEK_DOKU_BOY, TEK_DOKU_BOY]
        print(f'✓ {pafta} (tek doku: {anahtar})')


def yol_hucreleri(liste):
    for n in range(1, 7):
        if not secili_mi(f'J{n:02d}'):
            continue
        yol = os.path.join(HAMYOL, f'J{n:02d}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'J{n:02d}: boyut {resim.size}, 1536 × 1024 olmalı')
        for i, (parca, en) in enumerate(YOL_HUCRELER):
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucre = resim.crop((x0, y0, x0 + 512, y0 + 512))
            if parca == 'nehir':
                hucre = dikissiz_dikey(hucre.convert('RGB')).resize((en, en), Image.LANCZOS)
            else:
                hucre = kirinti_sil(pusu_sil(soluklari_sil(kenar_temizle(hucre))))
                kutu = hucre.getbbox()
                if not kutu:
                    sys.exit(f'J{n:02d} hücre {i + 1} ({parca}) boş')
                hucre = hucre.crop(kutu)
                oran = en / max(hucre.size)
                if oran < 1:
                    hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
            anahtar = f'yol{n}-{parca}'
            if yerine_gecildi(anahtar, f'J{n:02d}'):
                continue
            hucre.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
            liste[anahtar] = [hucre.width, hucre.height]
        print(f'✓ J{n:02d} (yol{n})')


# Z34-Z35 (CHATGPT-ISTEMI-UYUM.md): animasyon pilotunun parça resimleri. 1. hücre taban (parçasız nesne), öbürleri tabanla
# AYNI ölçekte ayrı parça; tek ölçek = en / taban kutusunun en büyük kenarı, bütün hücrelere aynı (parça yerinde kalır).
# Çıktı pr-<obje>-<parça>.webp; PARCA_YER: parça kutusunun merkezi, taban kutusuna oranla [x, y] (liste.js).
PARCA_PAFTALAR_OBJE = {
    'Z34': ('ulke-PL-2', ['taban', 'govde', 'bas', 'kanat-kapali', 'kanat-on', 'kanat-arka'], 256),
    'Z35': ('ulke-ES-1', ['taban', 'pervane', None, None, None, None], 256),
    # Parti 1: iki obje bir paftada (üst satır, alt satır); her satırın kendi tabanı kendi ölçeğini belirler (taban en büyük kenar 256 px)
    'Z36': [('ulke-PL-1', ['taban', 'alev', None], 256), ('ulke-BR-1', ['taban', 'kanat-kapali', 'kanat-acik'], 256)],
    'Z37': [('ulke-IN-2', ['taban', 'kuyruk-kapali', 'kuyruk-acik'], 256), ('ulke-CI-2', ['taban', 'hortum', 'hortum-kalkik'], 256)],
    # Parti 2
    'Z38': [('ulke-ZA-2', ['taban', 'yuzgec-sol', 'yuzgec-sag'], 256), ('ulke-KE-2', ['taban', 'boyun', None], 256)],
    'Z39': [('ulke-MG-2', ['taban', 'kuyruk', None], 256), ('ulke-CA-2', ['taban', 'kuyruk', None], 256)],
    'Z41': [('ulke-KE-1', ['taban', 'bas', None], 256), ('tema5-obje1', ['taban', 'kanat-sol', 'kanat-sag'], 256)],
    # Parti 3 (Z52: deve başı + yalnız yeni hortumsuz fil tabanı)
    'Z42': [('ulke-CN-1', ['taban', 'kol', None], 256), ('ulke-PE-2', ['taban', 'kulak', None], 256)],
    'Z43': [('ulke-MX-2', ['taban', 'solungac-sol', 'solungac-sag'], 256), ('ulke-BD-2', ['taban', 'kuyruk', None], 256)],
    'Z44': [('ulke-ID-1', ['taban', 'dil', None], 256), ('ulke-ET-2', ['taban', 'kol', None], 256)],
    'Z52': [('ulke-SD-2', ['taban', 'bas', None], 256), ('ulke-CI-2', ['taban', None, None], 256)],
    # CAN1 (3 Aralık 2026): bütün canlılar hareketli; taban + parça yeni objeler
    'CA01': [('ulke-DE-1', ['taban', 'kus', None], 256), ('ulke-CD-1', ['taban', 'kulak', None], 256)],
    'CA02': [('ulke-CN-2', ['taban', 'kuyruk', None], 256)],
    'CA03': ('ulke-UZ-1', ['taban', 'bas', None], 256),
    'CA04': [('ulke-UG-1', ['taban', 'bas', None], 256), ('ulke-MM-1', ['taban', 'sepet', None], 256)],
    # Sandık: 1-4 ortak ölçek (taban en büyük kenar 192 px), 5-6 kendi ölçeğinde (en büyük kenar 128 / 96 px); anahtarlar tam yazılı
    'Z40': {'adlar': ['pr-sandik-taban', 'pr-sandik-kapak', 'sandik-kapali', 'sandik-acik', 'pk-esya', 'ui-sureli'], 'en': 192, 'tek': {4: 128, 5: 96}},
    # Girilebilir evler (EV-SARTNAME.md §7): sütun sütun; üst satır taban (kapalı kapı), alt satır aynı sütunun açık kapı parçası
    # (tabanın ölçeğiyle). 'tek': {hücre: (anahtar, en büyük kenar)} kendi ölçeğinde (arama simgesi).
    'Z45': {'sutun': [('ev-tema1', ['taban', 'kapi'], 256), ('ev-tema2', ['taban', 'kapi'], 256), ('ev-tema3', ['taban', 'kapi'], 256)]},
    'Z46': {'sutun': [('ev-tema4', ['taban', 'kapi'], 256), ('ev-tema5', ['taban', 'kapi'], 256), ('ev-tema6', ['taban', 'kapi'], 256)]},
    'Z47': {'sutun': [('ev-K', ['taban', 'kapi'], 256), ('ev-KS', ['taban', 'kapi'], 256), ('ev-KP', ['taban', 'kapi'], 256)]},
    'Z48': {'sutun': [('ev-SH', ['taban', 'kapi'], 256), ('ev-SV', ['taban', 'kapi'], 256), ('ev-GA', ['taban', 'kapi'], 256)]},
    'Z49': {'sutun': [('ev-GDA', ['taban', 'kapi'], 256), ('ev-DA', ['taban', 'kapi'], 256), ('ev-KA', ['taban', 'kapi'], 256)]},
    'Z50': {'sutun': [('ev-LA', ['taban', 'kapi'], 256)], 'tek': {1: ('ui-ev-ara', 96)}},
    # SND3 (sandık türleri): satır başına bir sandık (taban ölçüsü, en büyük parça 256 px'i aşmasın diye: büyük 212, mücevherli 226); "=" önekli ad tam anahtardır (açık hâl tek parça, pr- öneki almaz).
    # Sözlük satırı: her hücre kendi ölçeğinde (en büyük kenar 'en'), anahtarlar tam yazılı.
    'S01': [('sandik-kucuk', ['taban', 'kapak', '=sandik-kucuk-acik'], 160), ('sandik-buyuk', ['taban', 'kapak', '=sandik-buyuk-acik'], 212)],
    'S02': [('sandik-mucevher', ['taban', 'kapak', '=sandik-mucevher-acik'], 226), {'adlar': ['pk-kese', 'pk-kostum', None], 'en': 128}],
    # Dostluk Haritası (HARITA-SARTNAME §5): yırtık parça nesneleri, HUD simgesi, fener ışığı; her hücre kendi ölçeğinde
    'H13': [{'adlar': ['harita-parca-1', 'harita-parca-2', 'harita-parca-3'], 'en': 128}, {'adlar': ['ikon-harita', 'harita-isik', None], 'en': 128}],
}


def tasmayi_tabana_kat(resim, hucreler, i, pay=48):
    """Taban hücresinin sağ kenarına değen nesne komşu hücreye birkaç piksel taşmışsa (ChatGPT tabanı hücreye sığdırmaz): taşan
    kısmı tabana katar, komşu hücreden siler. Taşma, kenardan itibaren kesintisiz dolu sütunlar kadardır; boş sütunda biter."""
    if i % 3 == 2:
        return
    kutu = hucreler[i].getbbox()
    if not kutu or kutu[2] < 511:
        return
    x0, y0 = (i % 3) * 512, (i // 3) * 512
    genis = soluklari_sil(resim.crop((x0, y0, x0 + 512 + pay, y0 + 512)))
    a = genis.getchannel('A').point(lambda v: 255 if v >= ALFA_ESIK else 0)
    tas = 0
    while tas < pay and a.crop((512 + tas, 0, 513 + tas, 512)).getbbox():
        tas += 1
    if tas >= pay:
        sys.exit(f'hücre {i + 1}: taşma {pay} px ve fazlası, paftayı yeniden ürettir')
    hucreler[i] = genis
    hucreler[i + 1].paste((0, 0, 0, 0), (0, 0, tas + 1, 512))
    print(f'  hücre {i + 1}: sağ kenara {tas} px taşan kısım tabana katıldı')


def sandik_hucreleri(liste, yer, pafta, tarif, resim, hucreler):
    """Z40: hücreler 1-4 taban ölçeğini paylaşır (taban 192 px), 5-6 kendi büyük kenarına göre; kapak yeri tabana oranla yazılır."""
    for i in range(4):
        tasmayi_tabana_kat(resim, hucreler, i)
    taban = hucreler[0].getbbox()
    if not taban:
        sys.exit(f'{pafta}: taban hücresi boş')
    oran = tarif['en'] / max(taban[2] - taban[0], taban[3] - taban[1])
    tw, th = taban[2] - taban[0], taban[3] - taban[1]
    for i, ad in enumerate(tarif['adlar']):
        hucre = hucreler[i]
        kutu = hucre.getbbox()
        if not kutu:
            sys.exit(f'{pafta} hücre {i + 1} ({ad}) boş')
        if kutu[0] <= 1 or kutu[1] <= 1 or kutu[2] >= hucre.width - 1 or kutu[3] >= 511:
            sys.exit(f'{pafta} hücre {i + 1} ({ad}) hücre kenarına değiyor {kutu}: paftayı yeniden ürettir')
        o = oran if i not in tarif['tek'] else tarif['tek'][i] / max(kutu[2] - kutu[0], kutu[3] - kutu[1])
        parca = hucre.crop(kutu)
        parca = parca.resize((max(1, round(parca.width * o)), max(1, round(parca.height * o))), Image.LANCZOS)
        parca.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
        liste[ad] = [parca.width, parca.height]
        if i < 4:
            yer[ad] = [round(((kutu[0] + kutu[2]) / 2 - taban[0]) / tw, 4), round(((kutu[1] + kutu[3]) / 2 - taban[1]) / th, 4)]
    print(f'✓ {pafta} (sandık, ölçek {oran:.4f})')


# Evler 16 resim + 16 parça: öbür pr-* parçalarıyla aynı standart kalite (GRS1: canlı obje kare dizileri paketten çıkınca bütçede yer açıldı;
# EV1'de bütçe sınırda olduğundan geçici olarak 60 idi)
EV_KALITE = 88


def ev_seritleri(resim, ara=64, bosluk=6):
    """Z45-Z50: ChatGPT evi 512 px'lik hücreye sığdırmaz (ev alt satıra, bazen komşu sütuna taşar); bu yüzden her SÜTUN tam yükseklikte
    bir şerit sayılır. Sütun sınırı 512 / 1024 çevresinde (± `ara` px) tam boş sütunların en uzun öbeğinin ortasından geçer: böylece
    kenara taşan ya da komşuya sızan birkaç piksel doğru eve kalır. Şeridin içindeki dolu satır öbekleri (aralarında en az `bosluk`
    boş satır) yukarıdan aşağı ayrılır: 1. öbek taban, 2. öbek kapı parçası. Dönen: [(şerit resmi, [(y0, y1), ...])] her sütun için."""
    resim = soluklari_sil(resim.copy())
    dolu = [resim.getchannel('A').crop((x, 0, x + 1, resim.height)).getbbox() is not None for x in range(resim.width)]
    kesim = [0]
    for sinir in (512, 1024):
        en, enbas, i = 0, None, max(1, sinir - ara)
        while i < min(resim.width - 1, sinir + ara):
            if not dolu[i]:
                j = i
                while j < min(resim.width - 1, sinir + ara) and not dolu[j]:
                    j += 1
                if j - i > en or (j - i == en and abs((i + j) / 2 - sinir) < abs((enbas[0] + enbas[1]) / 2 - sinir)):
                    en, enbas = j - i, (i, j)
                i = j
            else:
                i += 1
        if not enbas:
            sys.exit(f'sütun sınırı {sinir} çevresinde (± {ara} px) boş sütun yok: evler birbirine değiyor, paftayı yeniden ürettir')
        kesim.append((enbas[0] + enbas[1]) // 2)
        if kesim[-1] != sinir:
            print(f'  sütun sınırı {sinir} yerine {kesim[-1]} (boşluk {en} px)')
    kesim.append(resim.width)
    seritler = []
    for c in range(3):
        serit = resim.crop((kesim[c], 0, kesim[c + 1], resim.height))
        a = serit.getchannel('A')
        satir = [a.crop((0, y, serit.width, y + 1)).getbbox() is not None for y in range(serit.height)]
        oble, ilk, bos = [], None, 0
        for y, d in enumerate(satir):
            if d:
                if ilk is None:
                    ilk = y
                bos = 0
            elif ilk is not None:
                bos += 1
                if bos >= bosluk:
                    oble.append((ilk, y - bos + 1)); ilk = None; bos = 0
        if ilk is not None:
            oble.append((ilk, len(satir)))
        seritler.append((serit, oble))
    return seritler


def ev_hucreleri(liste, yer, pafta, tarif, resim, hucreler):
    """Z45-Z50: her sütun bir ev (1. öbek taban, 2. öbek açık kapı parçası; ev_seritleri). Kapı parçası tabanın ölçeğiyle kesilir; yeri
    (parça kutusunun merkezi) tabanın kutusuna oranla yer[] içine yazılır. 'tek' hücreler (arama simgesi) kendi ölçeğinde kesilir."""
    seritler = ev_seritleri(resim)
    for c, (ev, adlar, en) in enumerate(tarif['sutun']):
        serit, oble = seritler[c]
        if len(oble) != 2:
            sys.exit(f'{pafta} sütun {c + 1} ({ev}): {len(oble)} öbek bulundu {oble}; taban + kapı parçası = 2 olmalı, paftayı yeniden ürettir')
        kutular = []
        for y0, y1 in oble:
            k = serit.crop((0, y0, serit.width, y1)).getbbox()
            kutular.append((k[0], k[1] + y0, k[2], k[3] + y0))
            if k[0] <= 1 or k[2] >= serit.width - 1 or y0 <= 1 or y1 >= resim.height - 1:
                sys.exit(f'{pafta} sütun {c + 1} ({ev}) şerit kenarına değiyor {kutular[-1]}: paftayı yeniden ürettir')
        taban = kutular[0]
        tw, th = taban[2] - taban[0], taban[3] - taban[1]
        oran = en / max(tw, th)
        for ad, kutu in zip(adlar, kutular):
            parca = serit.crop(kutu)
            parca = parca.resize((max(1, round(parca.width * oran)), max(1, round(parca.height * oran))), Image.LANCZOS)
            anahtar = f'pr-{ev}-{ad}'
            parca.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=EV_KALITE, method=6)
            liste[anahtar] = [parca.width, parca.height]
            yer[anahtar] = [round(((kutu[0] + kutu[2]) / 2 - taban[0]) / tw, 4), round(((kutu[1] + kutu[3]) / 2 - taban[1]) / th, 4)]
        print(f'✓ {pafta} ({ev}, ölçek {oran:.4f}, taban {tw}x{th}, kapı parçası {kutular[1][2] - kutular[1][0]}x{kutular[1][3] - kutular[1][1]})')
    kullanilan = len(tarif['sutun'])
    for i, (anahtar, en) in tarif.get('tek', {}).items():
        serit, oble = seritler[i]
        if len(oble) != 1:
            sys.exit(f'{pafta} sütun {i + 1} ({anahtar}): {len(oble)} öbek bulundu {oble}; 1 olmalı, paftayı yeniden ürettir')
        k = serit.crop((0, oble[0][0], serit.width, oble[0][1])).getbbox()
        parca = serit.crop((k[0], k[1] + oble[0][0], k[2], k[3] + oble[0][0]))
        o = en / max(parca.size)
        parca = parca.resize((max(1, round(parca.width * o)), max(1, round(parca.height * o))), Image.LANCZOS)
        parca.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=EV_KALITE, method=6)
        liste[anahtar] = [parca.width, parca.height]
        print(f'✓ {pafta} ({anahtar})')
    for c in range(3):
        if c >= len(tarif['sutun']) and c not in tarif.get('tek', {}) and seritler[c][1]:
            print(f'UYARI {pafta} sütun {c + 1}: boş olması gerekirken dolu {seritler[c][1]}')


def parca_paftalari(liste, yer):
    for pafta, tarif in PARCA_PAFTALAR_OBJE.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMZEMIN, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        hucreler = []
        for i in range(6):
            x0, y0 = (i % 3) * 512, (i // 3) * 512
            hucreler.append(soluklari_sil(resim.crop((x0, y0, x0 + 512, y0 + 512))))
        if isinstance(tarif, dict) and 'sutun' in tarif:
            ev_hucreleri(liste, yer, pafta, tarif, resim, hucreler)
            continue
        if isinstance(tarif, dict):
            sandik_hucreleri(liste, yer, pafta, tarif, resim, hucreler)
            continue
        # tek obje: altı hücre bir tabanı paylaşır; liste: her satır (3 hücre) kendi objesi ve tabanı
        if isinstance(tarif, tuple):
            satirlar = [(tarif[0], tarif[1], tarif[2], 0)]
        else:
            satirlar = [(x[0], x[1], x[2], 3 * s) for s, x in enumerate(tarif) if not isinstance(x, dict)]
            for s, x in enumerate(tarif):
                if isinstance(x, dict):  # S02 alt satırı: her hücre kendi ölçeğinde, anahtar tam yazılı
                    for j, ad in enumerate(x['adlar']):
                        i = 3 * s + j
                        kutu = hucreler[i].getbbox()
                        if ad is None:
                            if kutu:
                                print(f'UYARI {pafta} hücre {i + 1}: boş olması gerekirken dolu {kutu}')
                            continue
                        if not kutu:
                            sys.exit(f'{pafta} hücre {i + 1} ({ad}) boş')
                        parca = hucreler[i].crop(kutu)
                        o = x['en'] / max(parca.size)
                        parca = parca.resize((max(1, round(parca.width * o)), max(1, round(parca.height * o))), Image.LANCZOS)
                        parca.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                        liste[ad] = [parca.width, parca.height]
                    print(f'✓ {pafta} (tek hücreler: {", ".join(a for a in x["adlar"] if a)})')
        for obje, adlar, en, ilk in satirlar:
            if isinstance(tarif, list):
                tasmayi_tabana_kat(resim, hucreler, ilk)
            taban = hucreler[ilk].getbbox()
            if not taban:
                sys.exit(f'{pafta}: taban hücresi ({obje}) boş')
            tw, th = taban[2] - taban[0], taban[3] - taban[1]
            oran = en / max(tw, th)
            for j, ad in enumerate(adlar):
                i = ilk + j
                hucre = hucreler[i]
                kutu = hucre.getbbox()
                if ad is None:
                    if kutu:
                        print(f'UYARI {pafta} hücre {i + 1}: boş olması gerekirken dolu {kutu}')
                    continue
                if not kutu:
                    sys.exit(f'{pafta} hücre {i + 1} ({ad}) boş')
                if isinstance(tarif, list) and (kutu[0] <= 1 or kutu[1] <= 1 or kutu[2] >= hucre.width - 1 or kutu[3] >= 511):
                    sys.exit(f'{pafta} hücre {i + 1} ({ad}) hücre kenarına değiyor {kutu}: nesne komşu hücreye taşmış olabilir, paftayı yeniden ürettir')
                parca = hucre.crop(kutu)
                parca = parca.resize((max(1, round(parca.width * oran)), max(1, round(parca.height * oran))), Image.LANCZOS)
                anahtar = ad[1:] if ad.startswith('=') else f'pr-{obje}-{ad}'
                parca.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
                liste[anahtar] = [parca.width, parca.height]
                if not ad.startswith('='):
                    yer[anahtar] = [round(((kutu[0] + kutu[2]) / 2 - taban[0]) / tw, 4), round(((kutu[1] + kutu[3]) / 2 - taban[1]) / th, 4)]
            print(f'✓ {pafta} (parçalar: {obje}, ölçek {oran:.4f})')


def balik_turleri(liste):
    """F01 (BLK2): derede sıçrayan 6 balık türü, her hücrede tek balık, saydam. Altısı AYNI ölçekle kesilir: en uzun balığın
    en büyük kenarı 96 px (ölçek en büyük kutuya göre tek; sazan kısa, alabalık uzun kalır). Çıktı balik-tur-1 … balik-tur-6."""
    if not secili_mi('F01'):
        return
    yol = os.path.join(HAMZEMIN, 'F01.png')
    if not os.path.exists(yol):
        return
    resim = Image.open(yol).convert('RGBA')
    if resim.size != (1536, 1024):
        sys.exit(f'F01: boyut {resim.size}, 1536 × 1024 olmalı')
    hucreler = []
    for i in range(6):
        x0, y0 = (i % 3) * 512, (i // 3) * 512
        hucre = resim.crop((x0, y0, x0 + 512, y0 + 512))
        hucre = kirinti_sil(soluklari_sil(hucre))  # önce hafif pus ve kopuk kırıntılar silinir, kenar denetimi ondan sonra
        kutu = hucre.getbbox()
        if kutu and (kutu[0] <= 1 or kutu[1] <= 1 or kutu[2] >= 511 or kutu[3] >= 511):
            sys.exit(f'F01 hücre {i + 1} hücre kenarına değiyor {kutu}: balık komşu hücreye taşmış olabilir, paftayı yeniden ürettir')
        if not kutu:
            sys.exit(f'F01 hücre {i + 1} boş')
        hucreler.append(hucre.crop(kutu))
    oran = 96 / max(max(h.size) for h in hucreler)
    for n, h in enumerate(hucreler, 1):
        h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
        h.save(os.path.join(CIKTI, f'balik-tur-{n}.webp'), 'WEBP', quality=88, method=6)
        liste[f'balik-tur-{n}'] = [h.width, h.height]
    print(f'✓ F01 (balık türleri: 6, ölçek {oran:.4f})')


# Haritalarda gezen hayvanlar (gorsel/hamhayvan, CHATGPT-ISTEMI-HAYVAN.md, HAYVAN-SARTNAME.md): pafta 6 sütun × 3 satır,
# her satır bir tür, parçalar soldan sağa sabit sırada. Hareketi kod verir (kare kare animasyon yok): gövde, baş, bacaklar, kuyruk
# ayrı resimdir, 6. parça yatan/dinlenen bütün hayvandır. Tablo: pafta → [(tür, tip, oyundaki ayakta yükseklik px)] (üstten alta).
HAMHAYVAN = os.path.join(KOK, 'gorsel', 'hamhayvan')
HAYVAN_PARCALAR = {'D': ['govde', 'bas', 'on-bacak', 'arka-bacak', 'kuyruk', 'yatan'],  # dört ayaklı
                   'K': ['govde', 'bas', 'bacak', 'kanat', 'kuyruk', 'yatan']}          # kuş
HAYVAN_PAFTALAR = {
    'HY01': [('tiftik-kecisi', 'D', 50), ('zebra', 'D', 76), ('geyik', 'D', 67)],   # pilot: Türkiye, Kenya, Japonya
    'HY02': [('van-kedisi', 'D', 29), ('devekusu', 'K', 99), ('turna', 'K', 76)],
    'HY03': [('koyun', 'D', 52), ('keci', 'D', 54), ('esek', 'D', 70)],
    'HY04': [('at', 'D', 88), ('sigir', 'D', 79), ('manda', 'D', 82)],
    'HY05': [('bizon', 'D', 88), ('mus', 'D', 99), ('deve', 'D', 99)],
    'HY06': [('fil', 'D', 116), ('suaygiri', 'D', 60), ('tapir', 'D', 63)],
    'HY07': [('antilop', 'D', 63), ('ceylan', 'D', 56), ('oriks', 'D', 73)],
    'HY08': [('markhor', 'D', 73), ('yaban-domuzu', 'D', 50), ('kapibara', 'D', 44)],
    'HY09': [('vasak', 'D', 46), ('col-tilkisi', 'D', 29), ('sincap', 'D', 23)],
    'HY10': [('tavsan', 'D', 26), ('kirpi', 'D', 20), ('armadillo', 'D', 26)],
    'HY11': [('kaplumbaga', 'D', 26), ('cayir-kopegi', 'D', 29), ('kaz', 'K', 52)],
    'HY12': [('horoz', 'K', 39), ('ordek', 'K', 35), ('keklik', 'K', 29)],
    'HY13': [('sulun', 'K', 37), ('saksagan', 'K', 26), ('balikcil', 'K', 39)],
    'HY14': [('tacli-turna', 'K', 60), ('gri-papagan', 'K', 31), ('kaya-horozu', 'K', 29)],
}
HAYVAN_YATAN_ORAN = 0.85  # yatan pozun uzunluğu / ayaktaki dizilişin uzunluğu (pilotta gözle ayarlandı)
HAYVAN_KAT = 3  # resim, oyundaki boyun bu kadar katı (3× ekranda net)
# Parçanın gövdeye tutunduğu yer: gövde resminin kutusuna oranla [x, y]. Tür adıyla verilen değer tipin varsayılanını ezer.
HAYVAN_TUTUNMA = {
    'D': {'bas': (0.84, 0.30), 'on-bacak': (0.74, 0.62), 'arka-bacak': (0.20, 0.62), 'kuyruk': (0.05, 0.28)},
    'K': {'bas': (0.80, 0.28), 'bacak': (0.50, 0.78), 'kanat': (0.58, 0.38), 'kuyruk': (0.10, 0.45)},
}
HAYVAN_TUTUNMA_TUR = {
    'tiftik-kecisi': {'bas': (0.78, 0.31)},  # pilotta baş gövdenin biraz önüne çıkıyordu
    'van-kedisi': {'arka-bacak': (0.27, 0.60)},  # pilotta arka but gövdenin dışına taşıyordu
}
# Parçanın kendi mafsalı resimden ölçülür: bas → alt %22'lik dilimin ağırlık merkezi (boyun kökü), bacak → üst %15,
# kuyruk (D) → sağ %25 ile üst %40'ın kesişimi, kuyruk (K) → sağ %20, kanat → alt %25 ile sağ yarının kesişimi.
HAYVAN_MAFSAL = {'bas': (0, 0.78, 1, 1), 'on-bacak': (0, 0, 1, 0.15), 'arka-bacak': (0, 0, 1, 0.15), 'bacak': (0, 0, 1, 0.15),
                 'kuyruk': (0.75, 0, 1, 0.4), 'kuyruk-K': (0.8, 0, 1, 1), 'kanat': (0.5, 0.75, 1, 1)}


def _hayvan_mafsal(parca, ad, tip):
    """Parçanın mafsalı, parça kutusuna oranla [x, y]: tarif edilen dilimdeki opak piksellerin ağırlık merkezi."""
    import numpy as np
    a = np.asarray(parca.getchannel('A')) > 40
    h, w = a.shape
    x0, y0, x1, y1 = HAYVAN_MAFSAL['kuyruk-K' if (ad == 'kuyruk' and tip == 'K') else ad]
    dilim = a[int(y0 * h):max(int(y0 * h) + 1, int(y1 * h)), int(x0 * w):max(int(x0 * w) + 1, int(x1 * w))]
    ys, xs = np.nonzero(dilim)
    if not len(xs):
        return [round((x0 + x1) / 2, 4), round((y0 + y1) / 2, 4)]
    return [round((xs.mean() + int(x0 * w)) / w, 4), round((ys.mean() + int(y0 * h)) / h, 4)]


def hayvan_parcalarini_bul(resim, satir_sayisi=3, adet=6):
    """Paftadaki parçaları bağlı bileşenlerden bulur: satır satır (üstten alta), her satırda soldan sağa kutular.
    Küçük kopuk kırıntılar (toplam opak alanın binde 1,5'inden küçük) silinir; yakın duran bileşenler (≤ 6 px) tek parça sayılır."""
    import numpy as np
    from scipy import ndimage
    a = np.asarray(resim.getchannel('A'))
    dolu = ndimage.binary_dilation(a > 40, iterations=3)
    etiket, n = ndimage.label(dolu, structure=np.ones((3, 3)))
    alan = ndimage.sum(a > 40, etiket, range(1, n + 1))
    kutular = ndimage.find_objects(etiket)
    satirlar = [[] for _ in range(satir_sayisi)]
    maske = np.zeros_like(a, dtype=bool)
    for i, k in enumerate(kutular):
        if alan[i] < alan.sum() * 0.0015:
            continue
        y0, y1, x0, x1 = k[0].start, k[0].stop, k[1].start, k[1].stop
        s = min(satir_sayisi - 1, int(((y0 + y1) / 2) / (a.shape[0] / satir_sayisi)))
        satirlar[s].append((x0, y0, x1, y1, i + 1))
        maske |= etiket == i + 1
    temiz = resim.copy()
    temiz.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
    for s in satirlar:
        s.sort(key=lambda k: (k[0] + k[2]) / 2)
    return temiz, etiket, satirlar


def hayvan_paftalari(liste, hayvan):
    import numpy as np
    for pafta, turler in HAYVAN_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMHAYVAN, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        temiz, etiket, satirlar = hayvan_parcalarini_bul(resim, len(turler))
        for (tur, tip, boy), kutular in zip(turler, satirlar):
            adlar = HAYVAN_PARCALAR[tip]
            if len(kutular) != len(adlar):
                sys.exit(f'{pafta} {tur}: satırda {len(kutular)} parça bulundu, {len(adlar)} olmalı (parçalar birbirine değiyor ya da '
                         f'eksik): paftayı yeniden ürettir')
            parcalar = {}
            for ad, (x0, y0, x1, y1, no) in zip(adlar, kutular):
                if x0 <= 1 or y0 <= 1 or x1 >= 1535 or y1 >= 1023:
                    sys.exit(f'{pafta} {tur}-{ad} pafta kenarına değiyor: paftayı yeniden ürettir')
                # yalnız bu bileşenin pikselleri (komşu parçanın kutuya giren ucu alınmaz)
                p = temiz.crop((x0, y0, x1, y1))
                kendi = (etiket[y0:y1, x0:x1] == no)
                alfa = np.asarray(p.getchannel('A'))
                p.putalpha(Image.fromarray(np.where(kendi, alfa, 0).astype('uint8')))
                kutu = p.getbbox()
                parcalar[ad] = p.crop(kutu)
            # Ayakta yükseklik: parçalar tutunma noktalarına göre dizilince başın tepesinden ayağın altına
            g = parcalar['govde']
            tut = dict(HAYVAN_TUTUNMA[tip]); tut.update(HAYVAN_TUTUNMA_TUR.get(tur, {}))
            yer, ust, alt, sol, sag = {}, 0.0, float(g.height), 0.0, float(g.width)
            for ad in adlar[1:-1]:
                m = _hayvan_mafsal(parcalar[ad], ad, tip)
                yer[ad] = [tut[ad][0], tut[ad][1], m[0], m[1]]
                if ad == 'kanat':
                    continue  # açık kanat yalnız uçarken çizilir, boya girmez
                y = tut[ad][1] * g.height - m[1] * parcalar[ad].height
                ust, alt = min(ust, y), max(alt, y + parcalar[ad].height)
                x = tut[ad][0] * g.width - m[0] * parcalar[ad].width
                sol, sag = min(sol, x), max(sag, x + parcalar[ad].width)
            oran = boy * HAYVAN_KAT / (alt - ust)
            # Yatan poz: ChatGPT bütün hayvanı parçalardan küçük çiziyor; uzunluğu ayaktaki hayvanın uzunluğunun 0,85'ine getirilir
            yatan_oran = HAYVAN_YATAN_ORAN * (sag - sol) * oran / parcalar['yatan'].width
            for ad in adlar:
                p = parcalar[ad]
                o = yatan_oran if ad == 'yatan' else oran
                p = p.resize((max(1, round(p.width * o)), max(1, round(p.height * o))), Image.LANCZOS)
                anahtar = f'hayvan-{tur}-{ad}'
                p.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=88, method=6)
                liste[anahtar] = [p.width, p.height]
            hayvan[tur] = {'tip': tip, 'boy': boy, 'yer': yer}
            print(f'✓ {pafta} (hayvan: {tur}, ölçek {oran:.4f})')


# Ülkeye özel hayalet yuvaları (YUV4; gorsel/YUVA-SARTNAME.md, CHATGPT-ISTEMI-YUVA.md): her pafta 3 ülke, 4 sütun × 3 satır, hücre 384 × 341.
# Satır = ülke (üstten alta), sütun = yuva 1-4. Çıktı yuva-<kod küçük>-<n>.webp, uzun kenar 256 px (mevcut yuva-*.webp ile aynı).
HAMYUVA = os.path.join(KOK, 'gorsel', 'hamyuva')
YUVA_PAFTALAR = {
    'YV01': ['TR', 'UA', 'PL'], 'YV02': ['DE', 'GB', 'FR'], 'YV03': ['IT', 'ES', 'MA'], 'YV04': ['DZ', 'CI', 'GH'],
    'YV05': ['NG', 'CD', 'AO'], 'YV06': ['ZA', 'MZ', 'MG'], 'YV07': ['TZ', 'UG', 'KE'], 'YV08': ['ET', 'SD', 'EG'],
    'YV09': ['YE', 'SA', 'PS'], 'YV10': ['IQ', 'IR', 'UZ'], 'YV11': ['AF', 'PK', 'IN'], 'YV12': ['BD', 'MM', 'TH'],
    'YV13': ['MY', 'ID', 'PH'], 'YV14': ['VN', 'CN', 'KR'], 'YV15': ['JP', 'RU', 'CA'], 'YV16': ['US', 'MX', 'CO'],
    'YV17': ['PE', 'BR', 'AR'],
}
YUVA_UZUN_KENAR = 256


def yuva_hucreleri(resim, satir_sayisi=3, sutun_sayisi=4, genis=4):
    """Paftadaki yuvaları bağlı bileşenlerden bulur ve merkezlerine göre 4 × 3 hücreye atar (ChatGPT yuvaları hücre çizgisine tam
    oturtmuyor: kenara taşan yuva da kesilir). Dönüş: {(satır, sütun): RGBA resim}. Hücrede bileşen yoksa ya da hücreye birden çok
    büyük bileşen düşerse (yuva ikiye bölünmüş / komşuya karışmış) kesim durur."""
    import numpy as np
    from scipy import ndimage
    a = np.asarray(resim.getchannel('A'))
    dolu = ndimage.binary_dilation(a > ALFA_ESIK, iterations=genis) if genis else a > ALFA_ESIK  # KOL1: genis=0 (yakın simgeler birleşmesin)
    etiket, n = ndimage.label(dolu, structure=np.ones((3, 3)))
    alan = ndimage.sum(a > ALFA_ESIK, etiket, range(1, n + 1))
    kutular = ndimage.find_objects(etiket)
    hucreler = {}
    for i, k in enumerate(kutular):
        if alan[i] < alan.sum() * 0.0008:
            continue  # kırıntı
        cy, cx = ndimage.center_of_mass(a > ALFA_ESIK, etiket, i + 1)
        anahtar = (min(satir_sayisi - 1, int(cy // (1024 // satir_sayisi))), min(sutun_sayisi - 1, int(cx // (1536 // sutun_sayisi))))
        hucreler.setdefault(anahtar, []).append((alan[i], i + 1, k))
    sonuc = {}
    for anahtar, liste in hucreler.items():
        liste.sort(key=lambda t: -t[0])
        en = liste[0][0]
        tut = [t for t in liste if t[0] >= en * 0.04]  # asıl gövde + büyükçe parçalar (sis, ağaç dalı); küçükler kırıntı
        if len(tut) > 1 and tut[1][0] >= en * 0.35:
            sys.exit(f'hücre {anahtar}: birden çok büyük parça (yuva bölünmüş ya da komşuya karışmış): paftayı yeniden ürettir')
        maske = np.isin(etiket, [t[1] for t in tut]) & (ndimage.binary_dilation(a > ALFA_ESIK, iterations=2) | (a > 0))
        yy, xx = np.nonzero(maske & (a > ALFA_ESIK))  # gerçek kutu (etiketler genişletilmişti: kenara 4 px kala değer sayılmasın)
        y0, y1, x0, x1 = int(yy.min()), int(yy.max()) + 1, int(xx.min()), int(xx.max()) + 1
        if x0 <= 1 or y0 <= 1 or x1 >= 1535 or y1 >= 1023:
            sys.exit(f'hücre {anahtar}: yuva pafta kenarına değiyor: paftayı yeniden ürettir')
        h = resim.copy()
        h.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
        sonuc[anahtar] = h.crop((x0, y0, x1, y1))
    return sonuc


def yuva_paftalari(liste):
    for pafta, ulkeler in YUVA_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMYUVA, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        hucreler = yuva_hucreleri(resim)
        for sat, kod in enumerate(ulkeler):
            for sut in range(4):
                ad = f'yuva-{kod.lower()}-{sut + 1}'
                hucre = hucreler.get((sat, sut))
                if hucre is None:
                    sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
                kutu = hucre.getbbox()
                hucre = hucre.crop(kutu)
                oran = YUVA_UZUN_KENAR / max(hucre.size)
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
                hucre.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                liste[ad] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (yuvalar: {", ".join(ulkeler)})')


# Ülkeye özel yardımcı bot ve hayaletler (KAR1; gorsel/ULKEKARAKTER-SARTNAME.md, CHATGPT-ISTEMI-ULKEKARAKTER.md): yuva paftasıyla aynı
# ülke sırası (UK01 = YV01). Satır = ülke, sütun = bot, normal, mini, atıcı. Uzun kenar 160 px (genel bot ve hayalet resimleri gibi).
HAMKARAKTER = os.path.join(KOK, 'gorsel', 'hamkarakter')
KARAKTER_PAFTALAR = {f'UK{i + 1:02d}': u for i, u in enumerate(YUVA_PAFTALAR.values())}
KARAKTER_SUTUN = ['bot', 'hayalet-normal', 'hayalet-mini', 'hayalet-atici']
KARAKTER_UZUN_KENAR = 160


def karakter_paftalari(liste):
    for pafta, ulkeler in KARAKTER_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMKARAKTER, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        hucreler = yuva_hucreleri(resim)
        for sat, kod in enumerate(ulkeler):
            for sut, tur in enumerate(KARAKTER_SUTUN):
                ad = f'{tur}-{kod.lower()}'
                hucre = hucreler.get((sat, sut))
                if hucre is None:
                    sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
                hucre = hucre.crop(hucre.getbbox())
                oran = KARAKTER_UZUN_KENAR / max(hucre.size)
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
                hucre.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                liste[ad] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (ülke karakterleri: {", ".join(ulkeler)})')



# Ülkeye özel hareketli donatılar (DON3; gorsel/DONATI-SARTNAME.md, CHATGPT-ISTEMI-DONATI.md): her pafta 3 ülke, 6 sütun × 3 satır,
# hücre 256 × 341. Satır = ülke, sütunlar 1-2 / 3-4 / 5-6 = donatı 1-3 (gövde, parça). Gövdede macenta (#FF00FF) nokta parçanın
# bağlanacağı yerdir: bulunur, konumu DONATI_PARCA'ya yazılır (gövde kutusuna oranla [x, y]) ve nokta çevre renkle silinir.
# Çıktı donati-<kod küçük>-<n>-govde.webp ve -parca.webp; gövdenin yüksekliği oyundaki boyun 3 katı, parça aynı oranla.
HAMDONATI = os.path.join(KOK, 'gorsel', 'hamdonati')
DONATI_PAFTALAR = {
    'DN01': ['TR', 'UA', 'PL'], 'DN02': ['DE', 'GB', 'FR'], 'DN03': ['IT', 'ES', 'MA'], 'DN04': ['DZ', 'CI', 'GH'],
    'DN05': ['NG', 'CD', 'AO'], 'DN06': ['ZA', 'MZ', 'MG'], 'DN07': ['TZ', 'UG', 'KE'], 'DN08': ['ET', 'SD', 'EG'],
    'DN09': ['YE', 'SA', 'PS'], 'DN10': ['IQ', 'IR', 'UZ'], 'DN11': ['AF', 'PK', 'IN'], 'DN12': ['BD', 'MM', 'TH'],
    'DN13': ['MY', 'ID', 'PH'], 'DN14': ['VN', 'CN', 'KR'], 'DN15': ['JP', 'RU', 'CA'], 'DN16': ['US', 'MX', 'CO'],
    'DN17': ['PE', 'BR', 'AR'],
}
DONATI_KAT = 3
DONATI_MAFSAL = {'don': (0.5, 0.5), 'eks': (0.5, 0.5), 'sal': (0.5, 0), 'yal': (0.5, 1), 'bob': (0.5, 0.5), 'yuk': (0.5, 1), 'dus': (0.5, 0), 'kay': (0.5, 0.5)}  # www/ulke-canli-donati.js ile aynı


def donati_birlesik_yukseklik(g, p, ax, ay, tip):
    """Gövde (g) ve parçanın (p) mafsal noktasına oturmuş birleşik yüksekliği (resim pikseli); gövdenin sol-üstü (0, 0), bağlantı (ax, ay) oran."""
    mx, my = DONATI_MAFSAL[tip]
    y0 = ay * g.height - my * p.height
    return max(g.height, y0 + p.height) - min(0, y0)


def donati_boylari():
    """donati_veri.py'deki boy ve hareket türü tablosu: {(kod, n): (px, tip)}. Boy = gövde + parçanın (dinlenme konumunda) birleşik yüksekliği."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import donati_veri as dv
    return {(k, n): (dv.BOY[g[2]], g[1]) for k, v in dv.D.items() for n, g in enumerate(v, 1)}


def donati_macenta(resim):
    """Macenta kayıt noktalarını bulur ve siler. Dönüş: (nokta merkezleri [(x, y)], temiz resim)."""
    import numpy as np
    from scipy import ndimage
    a = np.asarray(resim).astype('int32')
    m = (a[..., 0] > 150) & (a[..., 2] > 130) & (a[..., 0] - a[..., 1] > 110) & (a[..., 2] - a[..., 1] > 90) & (abs(a[..., 0] - a[..., 2]) < 75) & (a[..., 1] < 110) & (a[..., 3] > 200)  # ChatGPT noktayı (≈ 247,3,186 / 182,45,200) macentadan pembeye kadar çiziyor
    etiket, n = ndimage.label(m)
    noktalar = []
    for i in range(1, n + 1):
        yy, xx = np.nonzero(etiket == i)
        if 40 <= len(xx) <= 1500 and len(xx) >= 0.55 * (np.ptp(xx) + 1) * (np.ptp(yy) + 1):  # yuvarlak ve yoğun: nokta
            noktalar.append((float(xx.mean()), float(yy.mean()), len(xx)))
    gen = ndimage.binary_dilation(m, iterations=3)
    iyi = (a[..., 3] > 200) & ~gen
    _, (iy, ix) = ndimage.distance_transform_edt(~iyi, return_indices=True)
    cikis = a.copy()
    cikis[gen] = a[iy[gen], ix[gen]]
    cikis[gen, 3] = a[gen, 3]
    return noktalar, Image.fromarray(cikis.astype('uint8'), 'RGBA')


def donati_hucreleri(resim):
    """Paftadaki öğeleri bağlı bileşenlerden bulur, merkezlerine göre 6 × 3 hücreye atar. Dönüş: {(satır, sütun): (RGBA kırpık, x0, y0)}."""
    import numpy as np
    from scipy import ndimage
    a = np.asarray(resim.getchannel('A'))
    dolu = ndimage.binary_dilation(a > ALFA_ESIK, iterations=3)
    etiket, n = ndimage.label(dolu, structure=np.ones((3, 3)))
    alan = ndimage.sum(a > ALFA_ESIK, etiket, range(1, n + 1))
    hucreler = {}
    for i in range(n):
        if alan[i] < alan.sum() * 0.0006:
            continue
        cy, cx = ndimage.center_of_mass(a > ALFA_ESIK, etiket, i + 1)
        hucreler.setdefault((min(2, int(cy // 341)), min(5, int(cx // 256))), []).append((alan[i], i + 1))
    sonuc = {}
    for anahtar, liste in hucreler.items():
        liste.sort(key=lambda t: -t[0])
        en = liste[0][0]
        tut = [t for t in liste if t[0] >= en * 0.03]
        if len(tut) > 1 and tut[1][0] >= en * 0.45:
            sys.exit(f'hücre {anahtar}: birden çok büyük parça: paftayı yeniden ürettir')
        maske = np.isin(etiket, [t[1] for t in tut]) & (ndimage.binary_dilation(a > ALFA_ESIK, iterations=2) | (a > 0))
        yy, xx = np.nonzero(maske & (a > ALFA_ESIK))
        y0, y1, x0, x1 = int(yy.min()), int(yy.max()) + 1, int(xx.min()), int(xx.max()) + 1
        if x0 <= 1 or y0 <= 1 or x1 >= 1535 or y1 >= 1023:
            sys.exit(f'hücre {anahtar}: öğe pafta kenarına değiyor: paftayı yeniden ürettir')
        h = resim.copy()
        h.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
        sonuc[anahtar] = (h.crop((x0, y0, x1, y1)), x0, y0)
    return sonuc


def donati_paftalari(liste, parca_yer):
    boylar = donati_boylari()
    for pafta, ulkeler in DONATI_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMDONATI, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = Image.open(yol).convert('RGBA')
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        noktalar, resim = donati_macenta(resim)
        resim = soluklari_sil(resim)
        hucreler = donati_hucreleri(resim)
        for sat, kod in enumerate(ulkeler):
            for n in range(1, 4):
                gh, ph = hucreler.get((sat, 2 * n - 2)), hucreler.get((sat, 2 * n - 1))
                if gh is None or ph is None:
                    sys.exit(f'{pafta} {kod}-{n}: hücre boş: paftayı yeniden ürettir')
                (g, gx0, gy0), (p, _, _) = gh, ph
                nokta = sorted((q for q in noktalar if (min(2, int(q[1] // 341)), int(q[0] // 256)) == (sat, 2 * n - 2)), key=lambda q: -q[2])
                if nokta:
                    ax, ay = round((nokta[0][0] - gx0) / g.width, 4), round((nokta[0][1] - gy0) / g.height, 4)
                    ax, ay = min(1, max(0, ax)), min(1, max(0, ay))
                else:
                    print(f'  ! {pafta} {kod}-{n}: macenta nokta yok (varsayılan bağlantı)')
                    ax, ay = 0.5, 0.5
                boy, tip = boylar[(kod, n)]
                oran = boy * DONATI_KAT / donati_birlesik_yukseklik(g, p, ax, ay, tip)
                for ad, im in (('govde', g), ('parca', p)):
                    k = f'donati-{kod.lower()}-{n}-{ad}'
                    r = im.resize((max(1, round(im.width * oran)), max(1, round(im.height * oran))), Image.LANCZOS)
                    r.save(os.path.join(CIKTI, f'{k}.webp'), 'WEBP', quality=88, method=6)
                    liste[k] = [r.width, r.height]
                parca_yer[f'{kod.lower()}-{n}'] = [ax, ay]
        print(f'✓ {pafta} (donatılar: {", ".join(ulkeler)})')

# Ülkeye özel elit hayaletler (KAR2; gorsel/ULKEELIT-SARTNAME.md, CHATGPT-ISTEMI-ULKEELIT.md): pafta başına 2 ülke (EL26 tek), 4 sütun × 4 satır;
# ülke = 2 satır × 4 sütun, sıra ELIT_TUR sırası (üst satır kalkanlı, ışınlanan, bölünen, çağıran; alt satır atılgan, aynalı, gölge, şifacı).
# Ülke sırası yuva paftasıyla aynı (51 ülke düz sıra). Uzun kenar 192 px.
_ULKE_SIRA = [k for u in YUVA_PAFTALAR.values() for k in u]
ELIT_PAFTALAR = {f'EL{i + 1:02d}': _ULKE_SIRA[i * 2:i * 2 + 2] for i in range(26)}
ELIT_TURLER = ['kalkanli', 'isinlanan', 'bolunen', 'cagiran', 'atilgan', 'ayna', 'golge', 'sifaci']
ELIT_UZUN_KENAR = 192


def elit_satir_dikisi(resim):
    """Elitler hücreyi doldurduğu için komşu satırlara (halka, toz, duman) değebilir ve tek bağlı parça olur. Her satır sınırının (256 px'in
    katları) ±50 px'inde dolu piksel sayısı en az olan satırı bulur ve çevresindeki 11 satırı (bileşen genişletmesi 4 px) saydamlaştırır; sınırda boşluk varsa hiçbir şey
    değişmez, değen yerde yalnızca ince bir temas kesilir."""
    import numpy as np
    a = np.array(resim.getchannel('A'))
    for sinir in (256, 512, 768):
        satirlar = list(range(sinir - 50, sinir + 50))
        say = [int((a[y] > ALFA_ESIK).sum()) for y in satirlar]
        y = satirlar[min(range(len(say)), key=lambda i: (say[i], abs(satirlar[i] - sinir)))]
        if (a[y - 5:y + 6] > ALFA_ESIK).any():
            a[y - 5:y + 6] = 0
    resim = resim.copy()
    resim.putalpha(Image.fromarray(a))
    return resim


def elit_paftalari(liste):
    for pafta, ulkeler in ELIT_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMELIT, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        resim = elit_satir_dikisi(resim)
        hucreler = yuva_hucreleri(resim, 4)
        for u, kod in enumerate(ulkeler):
            for n, tur in enumerate(ELIT_TURLER):
                ad = f'elit-{tur}-{kod.lower()}'
                hucre = hucreler.get((2 * u + n // 4, n % 4))
                if hucre is None:
                    sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
                hucre = hucre.crop(hucre.getbbox())
                oran = ELIT_UZUN_KENAR / max(hucre.size)
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
                hucre.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                liste[ad] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (ülke elitleri: {", ".join(ulkeler)})')


# Sıradan hayaletlerin güçlenmiş şekilleri (SEK1; gorsel/SEKIL-SARTNAME.md, CHATGPT-ISTEMI-SEKIL.md): 13 pafta (SK01-SK13), 4 sütun × 4 satır;
# her satır bir ülke (51 ülke yuva sırasında + 52. satır klasik genel hayalet), sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2. Uzun kenar 160 px.
HAMSEKIL = os.path.join(KOK, 'gorsel', 'hamsekil')
SEKIL_SATIRLAR = _ULKE_SIRA + ['']  # '' = klasik (kodsuz) satır
SEKIL_PAFTALAR = {f'SK{i + 1:02d}': SEKIL_SATIRLAR[i * 4:i * 4 + 4] for i in range(13)}
SEKIL_SUTUN = [('hayalet-normal', 's1'), ('hayalet-normal', 's2'), ('hayalet-atici', 's1'), ('hayalet-atici', 's2')]
SEKIL_UZUN_KENAR = 160


def sekil_paftalari(liste):
    for pafta, satirlar in SEKIL_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMSEKIL, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        resim = elit_satir_dikisi(resim)
        hucreler = yuva_hucreleri(resim, 4)
        for sat, kod in enumerate(satirlar):
            for sut, (tur, sekil) in enumerate(SEKIL_SUTUN):
                ad = f'{tur}-{kod.lower()}-{sekil}' if kod else f'{tur}-{sekil}'
                hucre = hucreler.get((sat, sut))
                if hucre is None:
                    sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
                hucre = hucre.crop(hucre.getbbox())
                oran = SEKIL_UZUN_KENAR / max(hucre.size)
                hucre = hucre.resize((max(1, round(hucre.width * oran)), max(1, round(hucre.height * oran))), Image.LANCZOS)
                hucre.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                liste[ad] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (hayalet şekilleri: {", ".join(k or "klasik" for k in satirlar)})')


# Hayalet yüz ifadeleri (YUZ1; gorsel/YUZ-SARTNAME.md, CHATGPT-ISTEMI-YUZ.md): 13 pafta (YZ01-YZ13), 6 sütun × 4 satır (hücre 256 × 256); satırlar SEK1 ile aynı
# (51 ülke yuva sırasında + 52. satır klasik). Sütunlar normal-kirp, normal-aci, mini-kirp, mini-aci, atici-kirp, atici-aci. Kesilen resim MEVCUT resmin
# boyutuna (klasik atıcıda kare animasyonunun gövde kutusuna) tam oturtulur: ifade karesi oyunda mevcut resmin yerine geçer, gövde konumu ve boyu kaymasın.
HAMYUZ = os.path.join(KOK, 'gorsel', 'hamyuz')
YUZ_PAFTALAR = {f'YZ{i + 1:02d}': SEKIL_SATIRLAR[i * 4:i * 4 + 4] for i in range(13)}
YUZ_SUTUN = [('normal', 'kirp'), ('normal', 'aci'), ('mini', 'kirp'), ('mini', 'aci'), ('atici', 'kirp'), ('atici', 'aci')]


def yuz_taban_boyu(liste, govde, tur, kod):
    """İfade karesinin oturacağı boyut: mevcut resmin boyutu (klasik atıcıda kare animasyonunun 1. karesinin gövde kutusu)."""
    anim = {'normal': 'hayalet-suzul', 'atici': 'atici-saldiri'}.get(tur) if not kod else None  # klasik normal ve atıcı kare animasyonunda çizilir
    if anim:
        W, H = liste[f'an-{anim}-1']
        g = govde[anim]
        return max(1, round(g[2] * W)), max(1, round(g[3] * H))
    ad = f'hayalet-{tur}-{kod.lower()}' if kod else f'hayalet-{tur}'
    return tuple(liste[ad])


# GUL1 (CHATGPT-ISTEMI-GUL.md, araclar/gul_istem.py): sevimli ifadeler, 13 pafta (GL01-GL13), aynı ızgara ve satırlar; sütunlar
# normal-gul, normal-dil, mini-gul, mini-dil, atici-gul, atici-dil (gul: kıkırdama, dil: göz kırpıp dil çıkarma). Kesim YUZ1 ile aynı.
HAMGUL = os.path.join(KOK, 'gorsel', 'hamgul')
GUL_PAFTALAR = {f'GL{i + 1:02d}': SEKIL_SATIRLAR[i * 4:i * 4 + 4] for i in range(13)}
GUL_SUTUN = [('normal', 'gul'), ('normal', 'dil'), ('mini', 'gul'), ('mini', 'dil'), ('atici', 'gul'), ('atici', 'dil')]


def yuz_paftalari(liste, govde, paftalar=None, ham=None, sutunlar=None, etiket='yüz ifadeleri'):
    paftalar, ham, sutunlar = paftalar or YUZ_PAFTALAR, ham or HAMYUZ, sutunlar or YUZ_SUTUN
    for pafta, satirlar in paftalar.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(ham, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        resim = elit_satir_dikisi(resim)
        hucreler = yuva_hucreleri(resim, 4, 6)
        for sat, kod in enumerate(satirlar):
            for sut, (tur, ifade) in enumerate(sutunlar):
                ad = f'hayalet-{tur}-{kod.lower()}-{ifade}' if kod else f'hayalet-{tur}-{ifade}'
                hucre = hucreler.get((sat, sut))
                if hucre is None:
                    sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
                hucre = hucre.crop(hucre.getbbox())
                bw, bh = yuz_taban_boyu(liste, govde, tur, kod)
                hucre = hucre.resize((bw, bh), Image.LANCZOS)
                hucre.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                liste[ad] = [hucre.width, hucre.height]
        print(f'✓ {pafta} ({etiket}: {", ".join(k or "klasik" for k in satirlar)})')


# KOL1 (CHATGPT-ISTEMI-KOL.md): toplanabilir kart simgeleri, 2 pafta × 3 satır × 6 sütun; satır = seri, sütun = kart (www/koleksiyon.js
# KOL_SERILER sırası). Çıktı kol-<kart>.webp, uzun kenar KOL_UZUN.
HAMKOL = os.path.join(KOK, 'gorsel', 'hamkol')
KOL_UZUN = 192
KOL_PAFTALAR = {
    'KO1': [['ayicik', 'yoyo', 'ucurtma', 'robot', 'tren', 'balon'],
            ['lolipop', 'kek', 'halka', 'kurabiye', 'dondurma', 'seker'],
            ['kfener', 'mum', 'elfeneri', 'ampul', 'kandil', 'yildiztozu']],
    'KO2': [['kedi', 'kopek', 'tilki', 'panda', 'baykus', 'kaplumbaga'],
            ['roket', 'ufo', 'gezegen', 'ay', 'kuyruklu', 'uzayli'],
            ['tac', 'yuzuk', 'kupa', 'anahtar', 'kese', 'tekboynuz']],
    # AVS1 (CHATGPT-ISTEMI-AVCISUS.md): avcı izi parçacıkları ve ayak haleleri; tam ad verilir (kol- öneki yok), 2 satır
    'AS01': [['avs-iz-yildiz', 'avs-iz-kalp', 'avs-iz-kar', 'avs-iz-balon', 'avs-iz-nota', 'avs-iz-cicek'],
             ['avs-hale-pembe', 'avs-hale-mavi', 'avs-hale-yesil', 'avs-hale-altin', 'avs-hale-mor', 'avs-hale-gokkusagi']],
    # AVS3: araç boyası simgeleri (1 satır)
    'AS02': [['avs-boya-pembe', 'avs-boya-mor', 'avs-boya-mavi', 'avs-boya-yesil', 'avs-boya-kirmizi', 'avs-boya-altin']],
    # KOL2 (CHATGPT-ISTEMI-KOLYER.md): yerde ışıldayan kartların arka yüzleri ve ışıltıları; tam ad, 2 satır
    'KD01': [['kolyer-arka-oyuncak', 'kolyer-arka-tatli', 'kolyer-arka-fener', 'kolyer-arka-hayvan', 'kolyer-arka-uzay', 'kolyer-arka-hazine'],
             ['kolyer-havuz', 'kolyer-isin', 'kolyer-parilti', 'kolyer-patlama', 'kolyer-pariltilar', 'kolyer-kure']],
}
KOL_OZEL_UZUN = {'avs-iz': 64, 'avs-boya': 128, 'avs-hale': 192, 'kolyer-arka': 128, 'kolyer-havuz': 192, 'kolyer-isin': 256,
                 'kolyer-parilti': 96, 'kolyer-patlama': 96, 'kolyer-pariltilar': 96, 'kolyer-kure': 96}


def kol_paftalari(liste):
    for pafta, satirlar in KOL_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMKOL, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        esik = 20 if pafta.startswith(('AS', 'KD')) else 100  # AVS1, KOL2: yumuşak ışıma korunur
        resim.putalpha(resim.getchannel('A').point(lambda v, e=esik: 0 if v < e else v))  # yarı saydam hale komşu simgeyi birleştirmesin (KO2 ufo-gezegen)
        if pafta.startswith('KD'):  # KOL2: ışıltılar dağınık parçalı (yıldız halkası); sabit ızgarayla kesilir
            hucreler = {(r, c): resim.crop((c * 256, r * 512, c * 256 + 256, r * 512 + 512)) for r in range(len(satirlar)) for c in range(6)}
        else:
            hucreler = yuva_hucreleri(resim, len(satirlar), 6, genis=0)
        for sat, kartlar in enumerate(satirlar):
            for sut, kart in enumerate(kartlar):
                hucre = hucreler.get((sat, sut))
                if hucre is None:
                    sys.exit(f'{pafta} kol-{kart}: hücre boş: paftayı yeniden ürettir')
                ad = kart if '-' in kart else f'kol-{kart}'
                hucre = hucre.crop(hucre.getbbox())
                o = next((v for k, v in KOL_OZEL_UZUN.items() if ad.startswith(k)), KOL_UZUN) / max(hucre.size)
                hucre = hucre.resize((max(1, round(hucre.width * o)), max(1, round(hucre.height * o))), Image.LANCZOS)
                hucre.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                liste[ad] = [hucre.width, hucre.height]
        print(f'✓ {pafta} (kart simgeleri: {len(satirlar) * 6})')


# KLK2 (CHATGPT-ISTEMI-KALKAN.md): KL1 hücre 1-4 = aynı kalkanın dört hasar kademesi (sağlam → hafif → derin çatlak → kırılmak üzere),
# hücre 5-6 + KL2 hücre 1-6 = kırık kalkan parçaları. Kademeler AYNI kare kutuyla kesilir (kutu, sağlam kalkanın merkezinde; en geniş
# kademeyi (saçılan kırıntılar) kapsar), böylece aynı boyut ve hizada kalır ve oyunda üst üste bindirilince oynamaz. Ölçek: sağlam kalkanın
# uzun kenarı KALKAN_UZUN px; parçalar aynı ölçekle küçülür (oyunda hepsi aynı çarpanla çizilir: elit-hayalet.js ELIT_KALKAN_OLCEK).
KALKAN_UZUN = 120
KALKAN_PARCALAR = [('KL1', 4), ('KL1', 5), ('KL2', 0), ('KL2', 1), ('KL2', 2), ('KL2', 3), ('KL2', 4), ('KL2', 5)]


def kalkan_paftalari(liste):
    if not (secili_mi('KL1') or secili_mi('KL2')):
        return
    hamlar = {}
    for kod in ('KL1', 'KL2'):
        yol = os.path.join(HAMKALKAN, f'{kod}.png')
        if not os.path.exists(yol):
            continue
        im = Image.open(yol).convert('RGBA')
        if im.size != (1536, 1024):
            sys.exit(f'{kod}: boyut {im.size}, 1536 × 1024 olmalı')
        hamlar[kod] = im

    def hucre_al(kod, i):
        x0, y0 = (i % 3) * 512, (i // 3) * 512
        return soluklari_sil(hamlar[kod].crop((x0, y0, x0 + 512, y0 + 512)))

    olcek = None
    if 'KL1' in hamlar:
        kademeler = [hucre_al('KL1', i) for i in range(4)]
        kutular = [h.getbbox() for h in kademeler]
        if not all(kutular):
            sys.exit('KL1: bir hasar kademesi hücresi boş')
        x0, y0, x1, y1 = kutular[0]
        merkez = ((x0 + x1) / 2, (y0 + y1) / 2)
        olcek = KALKAN_UZUN / max(x1 - x0, y1 - y0)
        yari = max(max(abs(k[0] - merkez[0]), abs(k[2] - merkez[0]), abs(k[1] - merkez[1]), abs(k[3] - merkez[1])) for k in kutular)
        kenar = round(yari * 2 * olcek / 2) * 2  # çift sayı: merkez tam ortada kalır
        for n, h in enumerate(kademeler):
            sol, ust = round(merkez[0] - yari), round(merkez[1] - yari)
            lado = round(yari * 2)
            kare = h.crop((sol, ust, sol + lado, ust + lado))  # PIL kırpması görüntü dışını saydam doldurur
            kare = kare.resize((kenar, kenar), Image.LANCZOS)
            kare.save(os.path.join(CIKTI, f'elit-kalkan-h{n}.webp'), 'WEBP', quality=88, method=6)
            liste[f'elit-kalkan-h{n}'] = [kenar, kenar]
        print(f'✓ KL1 kademeler (h0-h3, {kenar} × {kenar}; ölçek {olcek:.3f})')
    if olcek is None:
        sys.exit('KL1 yok: parça ölçeği sağlam kalkandan alınır, önce KL1 üretilmeli')
    for n, (kod, i) in enumerate(KALKAN_PARCALAR, 1):
        if kod not in hamlar:
            continue
        h = hucre_al(kod, i)
        kutu = h.getbbox()
        if not kutu:
            sys.exit(f'{kod} hücre {i + 1} (kalkan-parca-{n}) boş')
        h = h.crop(kutu)
        h = h.resize((max(1, round(h.width * olcek)), max(1, round(h.height * olcek))), Image.LANCZOS)
        h.save(os.path.join(CIKTI, f'kalkan-parca-{n}.webp'), 'WEBP', quality=88, method=6)
        liste[f'kalkan-parca-{n}'] = [h.width, h.height]
        print(f'✓ {kod} hücre {i + 1} → kalkan-parca-{n} ({h.width} × {h.height})')


# Boss yüz ifadeleri (BYZ1; gorsel/BOSSYUZ-SARTNAME.md, CHATGPT-ISTEMI-BOSSYUZ.md): 13 pafta (BY01-BY13), 5 sütun × 4 satır (hücre 307 × 256); satırlar SEK1 ile aynı
# (51 ülke yuva sırasında + 52. satır klasik boss). Sütunlar kovala, bekle, kirp, aci, ofke. Çıktı boss-<KOD>-<ifade>.webp, klasik hayalet-boss-<ifade>.webp.
# Kesilen resim MEVCUT boss resminin boyutuna (boss-<KOD> / hayalet-boss) oranı bozulmadan, alt-orta hizalı oturur (ifade karesi mevcut resmin yerine geçer);
# ölçek satırın beş karesinin ortancasıdır (kareler arası yüz yeri kaymasın), kenarı aşan kare sığacak kadar küçülür.
HAMBOSSYUZ = os.path.join(KOK, 'gorsel', 'hambossyuz')
BOSSYUZ_PAFTALAR = {f'BY{i + 1:02d}': SEKIL_SATIRLAR[i * 4:i * 4 + 4] for i in range(13)}
BOSSYUZ_SUTUN = ['kovala', 'bekle', 'kirp', 'aci', 'ofke']


def bossyuz_paftalari(liste):
    for pafta, satirlar in BOSSYUZ_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMBOSSYUZ, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        if resim.size != (1536, 1024):
            sys.exit(f'{pafta}: boyut {resim.size}, 1536 × 1024 olmalı')
        resim = elit_satir_dikisi(resim)
        hucreler = yuva_hucreleri(resim, 4, 5)
        for sat, kod in enumerate(satirlar):
            taban = f'boss-{kod}' if kod else 'hayalet-boss'
            bw, bh = liste[taban]
            kareler = []
            for sut, ifade in enumerate(BOSSYUZ_SUTUN):
                hucre = hucreler.get((sat, sut))
                if hucre is None:
                    sys.exit(f'{pafta} {taban}-{ifade}: hücre boş: paftayı yeniden ürettir')
                kareler.append(hucre.crop(hucre.getbbox()))
            oranlar = sorted(min(bw / k.width, bh / k.height) for k in kareler)
            satir_orani = oranlar[len(oranlar) // 2]
            for ifade, k in zip(BOSSYUZ_SUTUN, kareler):
                o = min(satir_orani, bw / k.width, bh / k.height)
                k = k.resize((max(1, round(k.width * o)), max(1, round(k.height * o))), Image.LANCZOS)
                tuval = Image.new('RGBA', (bw, bh), (0, 0, 0, 0))
                tuval.alpha_composite(k, ((bw - k.width) // 2, bh - k.height))
                ad = f'{taban}-{ifade}'
                tuval.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=86, method=6)
                liste[ad] = [bw, bh]
        print(f'✓ {pafta} (boss yüz ifadeleri: {", ".join(k or "klasik" for k in satirlar)})')


def ek_kes():
    """Yalnız ek paftaları (K01–K04) ve hatıraları (H01–H09) keser; öbür görsellere dokunmaz, liste.js'e ekler.
    Kullanım: python3 hayalet-avcilari/araclar/gorsel_kes.py --ek [PAFTA …]  (pafta verilirse yalnız onlar kesilir)"""
    import re
    metin = open(os.path.join(CIKTI, 'liste.js'), encoding='utf-8').read()
    al = lambda ad: json.loads(re.search(r'const ' + ad + r' = (\{.*?\});', metin, re.S).group(1))
    liste, govde, namlu = al('GORSEL_LISTESI'), al('ANIM_GOVDE'), al('NAMLU_UCU')
    parca_yer = al('PARCA_YER') if 'const PARCA_YER = ' in metin else {}
    hayvan = al('HAYVAN_PARCA') if 'const HAYVAN_PARCA = ' in metin else {}
    donati = al('DONATI_PARCA') if 'const DONATI_PARCA = ' in metin else {}
    eski_anim = dict(ANIMASYON)
    # K/R animasyonları her zaman; öbürleri (N…) yalnız adıyla seçilince (--ek N14): bütün N kesimi uzun sürer
    ANIMASYON.clear(); ANIMASYON.update({k: v for k, v in eski_anim.items() if k[0] in 'KR' or (SECILI and k in SECILI)})
    animasyonlar(liste)
    ANIMASYON.clear(); ANIMASYON.update(eski_anim)
    if secili_mi('SL01'):
        blender_silahlar(liste)
    parca_paftalari(liste, parca_yer)
    balik_turleri(liste)
    hayvan_paftalari(liste, hayvan)
    yuva_paftalari(liste)
    karakter_paftalari(liste)
    elit_paftalari(liste)
    if SECILI & {'KL1', 'KL2'}:
        kalkan_paftalari(liste)  # KLK2: yalnız adıyla seçilince (--ek KL1 KL2)
    sekil_paftalari(liste)
    yuz_paftalari(liste, govde)
    yuz_paftalari(liste, govde, GUL_PAFTALAR, HAMGUL, GUL_SUTUN, 'sevimli ifadeler')  # GUL1
    kol_paftalari(liste)  # KOL1
    bossyuz_paftalari(liste)  # BYZ1
    balon_paftalari(liste)
    zirh_paftalari(liste)
    totem_paftalari(liste)
    atis_paftalari(liste)
    kayan_paftalari(liste)
    super_paftalari(liste)  # SLH3
    market_paftalari(liste)  # MRK2
    donati_paftalari(liste, donati)
    patlama_paftalari(liste)
    arac_paftalari(liste)
    fisek_paftalari(liste)
    zemin_parca_paftalari(liste)
    if SECILI & (set(ARAYUZ) | set(ARAYUZ_TEK)):
        arayuz(liste, SECILI)  # MEN8: --ek U11
    ek_hucreler(liste)
    yol_hucreleri(liste)
    doku_hucreleri(liste)
    tek_dokular(liste)
    hatiralar(liste)
    hikaye_resimleri(liste)
    # K09: opak tek resim (Yakında önizlemesi), 768 px genişlik
    yol = os.path.join(HAMEK, 'K09.png')
    if secili_mi('K09') and os.path.exists(yol):
        r9 = Image.open(yol).convert('RGB')
        r9 = r9.resize((768, round(r9.height * 768 / r9.width)), Image.LANCZOS)
        r9.save(os.path.join(CIKTI, 'yakinda-pamukkale.webp'), 'WEBP', quality=82, method=6)
        liste['yakinda-pamukkale'] = [r9.width, r9.height]
        print('✓ K09 (yakında: Pamukkale)')
    # R45-R46: opak dikey ekran arka planları (menü ekranları; çevrimiçi/arkadaş ekranları), 768 × 1152
    for pafta, anahtar in (('R45', 'arka-gece'), ('R46', 'arka-kasaba')):
        yol = os.path.join(HAMYENI, f'{pafta}.png')
        if secili_mi(pafta) and os.path.exists(yol):
            ra = Image.open(yol).convert('RGB').resize((768, 1152), Image.LANCZOS)
            ra.save(os.path.join(CIKTI, f'{anahtar}.webp'), 'WEBP', quality=80, method=6)
            liste[anahtar] = [768, 1152]
            print(f'✓ {pafta} (arka plan: {anahtar})')
    govde.update(ANIM_GOVDE)
    with open(os.path.join(CIKTI, 'liste.js'), 'w', encoding='utf-8', newline=chr(10)) as f:  # MRK2: Windows'ta da LF
        f.write('// Üretilen dosya: araclar/gorsel_kes.py. Elle düzenleme.\n')
        f.write('// ChatGPT paftalarından kesilen görseller: anahtar → [genişlik, yükseklik] (px)\n')
        f.write('const GORSEL_LISTESI = ' + json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ') + ';\n')
        f.write('// Animasyonların gövde kutusu (ilk kare, birleşik kare kutusuna oranla [x, y, w, h])\n')
        f.write('const ANIM_GOVDE = ' + json.dumps(govde, ensure_ascii=False, sort_keys=True) + ';\n')
        f.write('// Yön paftalarında yan karelerin namlu ucu (kırpılmış kareye oranla [fx, fy], dört kare)\n')
        f.write('const NAMLU_UCU = ' + json.dumps(namlu, ensure_ascii=False, sort_keys=True) + ';\n')
        if parca_yer:
            f.write('// Parça resimlerinin yeri (pr-<obje>-<parça>): parça kutusunun merkezi, taban kutusuna oranla [x, y]\n')
            f.write('const PARCA_YER = ' + json.dumps(parca_yer, ensure_ascii=False, sort_keys=True) + ';\n')
        if hayvan:
            f.write('// Gezen hayvanlar (hayvan-<tür>-<parça>): tip D dört ayaklı / K kuş, boy = oyunda ayakta yükseklik (px), yer[parça] =\n')
            f.write('// [gövde kutusuna oranla tutunma x, y, parça kutusuna oranla mafsal x, y]\n')
            f.write('const HAYVAN_PARCA = ' + json.dumps(hayvan, ensure_ascii=False, sort_keys=True) + ';\n')
        if donati:
            f.write('// Ülke donatıları (donati-<kod>-<n>-govde|parca): parçanın gövdeye bağlandığı yer, gövde kutusuna oranla [x, y]\n')
            f.write('const DONATI_PARCA = ' + json.dumps(donati, ensure_ascii=False, sort_keys=True) + ';\n')
    print(f'{len(liste)} görsel (ek kesim)')


# Bombardıman balonu parçaları (BAL1; gorsel/CHATGPT-ISTEMI-BALON.md): tek pafta BL01, 3 sütun × 2 satır (hücre 512 px).
# Hücre → (anahtar, uzun kenar px). Bağlı bileşenler merkezlerine göre hücreye atanır; 6. hücre boş kalır.
HAMBALON = os.path.join(KOK, 'gorsel', 'hambalon')
BALON_PAFTALAR = {
    'BL01': {(0, 0): ('balon-govde', 320), (0, 1): ('balon-sepet', 200), (0, 2): ('balon-pervane', 160),
             (1, 0): ('balon-bomba', 128), (1, 1): ('balon-simge', 128)},
}


def balon_paftalari(liste):
    import numpy as np
    from scipy import ndimage
    for pafta, hucre_tablo in BALON_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMBALON, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        a = np.asarray(resim.getchannel('A'))
        dolu = ndimage.binary_dilation(a > ALFA_ESIK, iterations=5)
        etiket, n = ndimage.label(dolu, structure=np.ones((3, 3)))
        alan = ndimage.sum(a > ALFA_ESIK, etiket, range(1, n + 1))
        hucreler = {}
        for i in range(n):
            if alan[i] < alan.sum() * 0.004:
                continue  # kırıntı
            cy, cx = ndimage.center_of_mass(a > ALFA_ESIK, etiket, i + 1)
            hucreler.setdefault((min(1, int(cy // 512)), min(2, int(cx // 512))), []).append((alan[i], i + 1))
        for anahtar, (ad, uzun) in hucre_tablo.items():
            liste_h = sorted(hucreler.get(anahtar, []), key=lambda t: -t[0])
            if not liste_h:
                sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
            tut = [t for t in liste_h if t[0] >= liste_h[0][0] * 0.04]
            if len(tut) > 1 and tut[1][0] >= liste_h[0][0] * 0.35:
                sys.exit(f'{pafta} {ad}: hücrede birden çok büyük parça: paftayı yeniden ürettir')
            maske = np.isin(etiket, [t[1] for t in tut])
            yy, xx = np.nonzero(maske & (a > ALFA_ESIK))
            y0, y1, x0, x1 = int(yy.min()), int(yy.max()) + 1, int(xx.min()), int(xx.max()) + 1
            if x0 <= 1 or y0 <= 1 or x1 >= 1535 or y1 >= 1023:
                sys.exit(f'{pafta} {ad}: parça pafta kenarına değiyor: paftayı yeniden ürettir')
            h = resim.copy()
            h.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
            h = h.crop((x0, y0, x1, y1))
            oran = uzun / max(h.size)
            h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
            h.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
            liste[ad] = [h.width, h.height]
        print(f'✓ {pafta} (balon parçaları)')


# Süreli totem kuleler (TOT1; gorsel/CHATGPT-ISTEMI-TOTEM.md): tek pafta TT01, 3 sütun × 2 satır (hücre 512 px), 6 hücre dolu.
HAMTOTEM = os.path.join(KOK, 'gorsel', 'hamtotem')
TOTEM_PAFTALAR = {
    'TT01': {(0, 0): ('totem-ok', 256), (0, 1): ('totem-kalkan', 256), (0, 2): ('totem-simsek', 256),
             (1, 0): ('totem-ok-mermi', 128), (1, 1): ('totem-aura', 256), (1, 2): ('totem-kivilcim', 128)},
    # KUL1 (CHATGPT-ISTEMI-KULE.md): mitralyöz kulesi parçaları
    'KU01': {(0, 0): ('kule-taban', 192), (0, 1): ('kule-namlu', 160), (0, 2): ('kule-namlu-sicak', 160),
             (1, 0): ('kule-mermi', 64), (1, 1): ('kule-alev', 96), (1, 2): ('kule-simge', 128)},
    # KUL3: top, saçma ve buz kuleleri; YSG2 geliştirme simgesi
    'KU02': {(0, 0): ('kule-top-namlu', 160), (0, 1): ('kule-sacma-namlu', 160), (0, 2): ('kule-buz-namlu', 160),
             (1, 0): ('kule-top-namlu-sicak', 160), (1, 1): ('kule-sacma-namlu-sicak', 160), (1, 2): ('kule-buz-namlu-sicak', 160)},
    'KU03': {(0, 0): ('kule-gulle', 64), (0, 1): ('kule-buz-puf', 96), (0, 2): ('gel-yetenek', 128),
             (1, 0): ('kule-top-simge', 128), (1, 1): ('kule-sacma-simge', 128), (1, 2): ('kule-buz-simge', 128)},
}


def totem_paftalari(liste):
    import numpy as np
    from scipy import ndimage
    for pafta, hucre_tablo in TOTEM_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMTOTEM, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        a = np.asarray(resim.getchannel('A'))
        dolu = ndimage.binary_dilation(a > ALFA_ESIK, iterations=5)
        etiket, n = ndimage.label(dolu, structure=np.ones((3, 3)))
        alan = ndimage.sum(a > ALFA_ESIK, etiket, range(1, n + 1))
        hucreler = {}
        for i in range(n):
            if alan[i] < alan.sum() * 0.004:
                continue  # kırıntı
            cy, cx = ndimage.center_of_mass(a > ALFA_ESIK, etiket, i + 1)
            hucreler.setdefault((min(1, int(cy // 512)), min(2, int(cx // 512))), []).append((alan[i], i + 1))
        for anahtar, (ad, uzun) in hucre_tablo.items():
            liste_h = sorted(hucreler.get(anahtar, []), key=lambda t: -t[0])
            if not liste_h:
                sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
            tut = [t for t in liste_h if t[0] >= liste_h[0][0] * 0.04]
            if len(tut) > 1 and tut[1][0] >= liste_h[0][0] * 0.35:
                sys.exit(f'{pafta} {ad}: hücrede birden çok büyük parça: paftayı yeniden ürettir')
            maske = np.isin(etiket, [t[1] for t in tut])
            yy, xx = np.nonzero(maske & (a > ALFA_ESIK))
            y0, y1, x0, x1 = int(yy.min()), int(yy.max()) + 1, int(xx.min()), int(xx.max()) + 1
            if x0 <= 1 or y0 <= 1 or x1 >= 1535 or y1 >= 1023:
                sys.exit(f'{pafta} {ad}: parça pafta kenarına değiyor: paftayı yeniden ürettir')
            h = resim.copy()
            h.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
            h = h.crop((x0, y0, x1, y1))
            oran = uzun / max(h.size)
            h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
            h.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
            liste[ad] = [h.width, h.height]
        print(f'✓ {pafta} (totem kuleler)')



# Hayalet atış parçaları (ATS1; gorsel/CHATGPT-ISTEMI-ATIS.md): tek pafta AT01, 3 sütun × 2 satır (hücre 512 px), 6 hücre dolu.
HAMATIS = os.path.join(KOK, 'gorsel', 'hamatis')
ATIS_PAFTALAR = {
    'AT01': {(0, 0): ('atis-balcik', 128), (0, 1): ('atis-buyu', 128), (0, 2): ('atis-top', 128),
             (1, 0): ('atis-dinamit', 160), (1, 1): ('atis-leke', 160), (1, 2): ('atis-hedef', 192)},
}


def atis_paftalari(liste):
    import numpy as np
    from scipy import ndimage
    for pafta, hucre_tablo in ATIS_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMATIS, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        a = np.asarray(resim.getchannel('A'))
        dolu = ndimage.binary_dilation(a > ALFA_ESIK, iterations=5)
        etiket, n = ndimage.label(dolu, structure=np.ones((3, 3)))
        alan = ndimage.sum(a > ALFA_ESIK, etiket, range(1, n + 1))
        hucreler = {}
        for i in range(n):
            if alan[i] < alan.sum() * 0.004:
                continue  # kırıntı
            cy, cx = ndimage.center_of_mass(a > ALFA_ESIK, etiket, i + 1)
            hucreler.setdefault((min(1, int(cy // 512)), min(2, int(cx // 512))), []).append((alan[i], i + 1))
        for anahtar, (ad, uzun) in hucre_tablo.items():
            liste_h = sorted(hucreler.get(anahtar, []), key=lambda t: -t[0])
            if not liste_h:
                sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
            tut = [t for t in liste_h if t[0] >= liste_h[0][0] * 0.04]
            if len(tut) > 1 and tut[1][0] >= liste_h[0][0] * 0.35:
                sys.exit(f'{pafta} {ad}: hücrede birden çok büyük parça: paftayı yeniden ürettir')
            maske = np.isin(etiket, [t[1] for t in tut])
            yy, xx = np.nonzero(maske & (a > ALFA_ESIK))
            y0, y1, x0, x1 = int(yy.min()), int(yy.max()) + 1, int(xx.min()), int(xx.max()) + 1
            if x0 <= 1 or y0 <= 1 or x1 >= 1535 or y1 >= 1023:
                sys.exit(f'{pafta} {ad}: parça pafta kenarına değiyor: paftayı yeniden ürettir')
            h = resim.copy()
            h.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
            h = h.crop((x0, y0, x1, y1))
            oran = uzun / max(h.size)
            h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
            h.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
            liste[ad] = [h.width, h.height]
        print(f'✓ {pafta} (atış parçaları)')




# Kayan yıldız kuyruk parçaları (MEN7; gorsel/CHATGPT-ISTEMI-KAYAN.md): tek pafta KY01, 3 sütun × 2 satır (hücre 512 px), 6 hücre dolu.
# Menüde hemen gerekir: küçük tutulur (en uzun kenar 48-64 px).
HAMKAYAN = os.path.join(KOK, 'gorsel', 'hamkayan')
KAYAN_PAFTALAR = {
    'KY01': {(0, 0): ('kayan-yildiz-pembe', 56), (0, 1): ('kayan-yildiz-sari', 56), (0, 2): ('kayan-parilti-cam', 64),
             (1, 0): ('kayan-top-mor', 48), (1, 1): ('kayan-top-gunes', 48), (1, 2): ('kayan-kivilcim', 64)},
}


def kayan_paftalari(liste):
    global HAMATIS, ATIS_PAFTALAR
    eski = (HAMATIS, ATIS_PAFTALAR)
    HAMATIS, ATIS_PAFTALAR = HAMKAYAN, KAYAN_PAFTALAR  # aynı hücre kesicisi (atis_paftalari) kullanılır
    try:
        atis_paftalari(liste)
    finally:
        HAMATIS, ATIS_PAFTALAR = eski


# Süper atış efekt parçaları (SLH3; gorsel/CHATGPT-ISTEMI-SUPER.md): üç pafta (SU01 sade, SU02 belirgin, SU03 görkemli), her biri 3 sütun × 2 satır.
# Renksiz inci beyazı çizilir; oyun (www/super-atis.js) her silahın rengine boyar. Aynı hücre kesicisi (atis_paftalari) kullanılır.
HAMSUPER = os.path.join(KOK, 'gorsel', 'hamsuper')
SUPER_PAFTALAR = {
    f'SU0{k}': {(0, 0): (f'super-t{k}-isik', b[0]), (0, 1): (f'super-t{k}-halka', b[1]), (0, 2): (f'super-t{k}-yildiz', b[2]),
                (1, 0): (f'super-t{k}-parca1', b[3]), (1, 1): (f'super-t{k}-parca2', b[4]), (1, 2): (f'super-t{k}-iz', b[5])}
    for k, b in ((1, (96, 128, 96, 64, 64, 112)), (2, (128, 160, 128, 96, 96, 144)), (3, (160, 192, 160, 128, 128, 160)))
}


def super_paftalari(liste):
    global HAMATIS, ATIS_PAFTALAR
    eski = (HAMATIS, ATIS_PAFTALAR)
    HAMATIS, ATIS_PAFTALAR = HAMSUPER, SUPER_PAFTALAR
    try:
        atis_paftalari(liste)
    finally:
        HAMATIS, ATIS_PAFTALAR = eski


# Oyun içi market binaları (MRK2; gorsel/CHATGPT-ISTEMI-MARKET.md, üretici araclar/market_istem.py): MK01-MK10, 3 sütun × 2 satır,
# her hücrede bir ülkeye / klasik temaya özel bina (MK10'da 3). Aynı hücre kesicisi (atis_paftalari) kullanılır; en büyük kenar 320 px.
HAMMARKET = os.path.join(KOK, 'gorsel', 'hammarket')


def _market_tablosu():
    import importlib.util
    yol = os.path.join(KOK, 'araclar', 'market_istem.py')
    sp = importlib.util.spec_from_file_location('market_istem', yol); mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
    tablo = {}
    for n in range(0, len(mod.M), 6):
        tablo[f'MK{n // 6 + 1:02d}'] = {(i // 3, i % 3): (f'pr-market-{m[0]}', 320) for i, m in enumerate(mod.M[n:n + 6])}
    return tablo


MARKET_PAFTALAR = _market_tablosu()


def market_paftalari(liste):
    global HAMATIS, ATIS_PAFTALAR
    eski = (HAMATIS, ATIS_PAFTALAR)
    HAMATIS, ATIS_PAFTALAR = HAMMARKET, MARKET_PAFTALAR
    try:
        atis_paftalari(liste)
    finally:
        HAMATIS, ATIS_PAFTALAR = eski


# Hayalet zırh parçaları (ZIR1; gorsel/CHATGPT-ISTEMI-ZIRH.md): tek pafta ZR01, 3 sütun × 2 satır (hücre 512 px).
HAMZIRH = os.path.join(KOK, 'gorsel', 'hamzirh')
ZIRH_PAFTALAR = {
    'ZR01': {(0, 0): ('zirh-alin', 192), (0, 1): ('zirh-omuz-sol', 128), (0, 2): ('zirh-omuz-sag', 128),
             (1, 0): ('zirh-gogus', 160), (1, 1): ('zirh-gogus-kemer', 160)},
}


def zirh_paftalari(liste):
    import numpy as np
    from scipy import ndimage
    for pafta, hucre_tablo in ZIRH_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMZIRH, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        a = np.asarray(resim.getchannel('A'))
        dolu = ndimage.binary_dilation(a > ALFA_ESIK, iterations=5)
        etiket, n = ndimage.label(dolu, structure=np.ones((3, 3)))
        alan = ndimage.sum(a > ALFA_ESIK, etiket, range(1, n + 1))
        hucreler = {}
        for i in range(n):
            if alan[i] < alan.sum() * 0.004:
                continue  # kırıntı
            cy, cx = ndimage.center_of_mass(a > ALFA_ESIK, etiket, i + 1)
            hucreler.setdefault((min(1, int(cy // 512)), min(2, int(cx // 512))), []).append((alan[i], i + 1))
        for anahtar, (ad, uzun) in hucre_tablo.items():
            liste_h = sorted(hucreler.get(anahtar, []), key=lambda t: -t[0])
            if not liste_h:
                sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
            tut = [t for t in liste_h if t[0] >= liste_h[0][0] * 0.04]
            maske = np.isin(etiket, [t[1] for t in tut])
            yy, xx = np.nonzero(maske & (a > ALFA_ESIK))
            y0, y1, x0, x1 = int(yy.min()), int(yy.max()) + 1, int(xx.min()), int(xx.max()) + 1
            h = resim.copy()
            h.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
            h = h.crop((x0, y0, x1, y1))
            oran = uzun / max(h.size)
            h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
            h.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
            liste[ad] = [h.width, h.height]
        print(f'✓ {pafta} (zırh parçaları)')


# Bomba patlaması kiti (BAL2; gorsel/CHATGPT-ISTEMI-PATLAMA.md): tek pafta PT01, 4 sütun × 3 satır (hücre 384 × 341 px), 12 hücre dolu.
# Kare dizisi ve halka SABİT hücre kutusundan kesilir (merkez kaymasın); duman, yıldız, çatlak içerik kutusuna kırpılır.
# Üretim aracı "saydam" arka planı çoğu kez ~%70 opak beyaz sis olarak verir: açık beyaz + yarı saydam piksel silinir.
HAMPATLAMA = os.path.join(KOK, 'gorsel', 'hampatlama')
PATLAMA_HUCRE_Y = 1024 / 3  # 1536 × 1024 paftada 3 satır: hücre 384 × 341 (üretim aracı kareye değil, bu ızgaraya yerleştirir)
PATLAMA_PAFTALAR = {
    'PT01': [('ptl-ates-1', 192, 0), ('ptl-ates-2', 192, 0), ('ptl-ates-3', 192, 0), ('ptl-ates-4', 192, 0),
             ('ptl-ates-5', 192, 0), ('ptl-ates-6', 192, 0), ('ptl-ates-7', 192, 0), ('ptl-ates-8', 192, 0),
             ('ptl-duman', 128, 1), ('ptl-yildiz', 96, 1), ('ptl-sok', 256, 0), ('ptl-catlak', 192, 1)],
    # Kırılan buz/cam hayalet bloğu (CAM1; gorsel/CHATGPT-ISTEMI-CAM.md): tek pafta CM01, 4 sütun × 3 satır (hücre 384 × 341 px), 12 hücre dolu.
    # Kırılma kareleri SABİT hücre kutusundan kesilir (merkez kaymasın); kıymıklar, pırıltı, yer öbeği içerik kutusuna kırpılır.
    'CM01': [('cam-kir-1', 192, 0), ('cam-kir-2', 192, 0), ('cam-kir-3', 192, 0), ('cam-kir-4', 192, 0),  # CAM1
             ('cam-parca-1', 64, 1), ('cam-parca-2', 64, 1), ('cam-parca-3', 64, 1),  # CAM1
             ('cam-parca-4', 64, 1), ('cam-parca-5', 64, 1), ('cam-parca-6', 64, 1),  # CAM1
             ('cam-pirilti', 96, 1), ('cam-yer', 160, 1)],  # CAM1
}


# Tank (araç) efektleri (ARC1; gorsel/CHATGPT-ISTEMI-ARAC.md): AR01 (4 sütun × 3 satır, hücre 384 × 341: infilak kare dizisi, duman, alev, şok halkası, yanık iz)
# ve AR02 (3 sütun × 2 satır, hücre 512: metal parçalar, palet izi, namlu alevi, kıvılcım). (ad, en uzun kenar, kırp): kırp=0 ise hücre merkezli
# sabit kutu (kare dizisinde merkez kaymaz), kırp=1 ise içeriğe kırpılır.
HAMARAC = os.path.join(KOK, 'gorsel', 'hamarac')
ARAC_PAFTALAR = {
    'AR01': (4, 3, [('arac-ates-1', 256, 0), ('arac-ates-2', 256, 0), ('arac-ates-3', 256, 0), ('arac-ates-4', 256, 0),
                    ('arac-ates-5', 256, 0), ('arac-ates-6', 256, 0), ('arac-ates-7', 256, 0), ('arac-ates-8', 256, 0),
                    ('arac-duman', 160, 1), ('arac-alev', 128, 1), ('arac-sok', 256, 0), ('arac-yanik', 224, 1)]),
    'AR02': (3, 2, [('arac-parca-1', 128, 1), ('arac-parca-2', 128, 1), ('arac-parca-3', 128, 1),
                    ('arac-palet', 256, 1), ('arac-namlu', 192, 1), ('arac-kivilcim', 96, 1)]),
}


def arac_paftalari(liste):
    import numpy as np
    from scipy import ndimage
    for pafta, (sut, sat, hucreler) in ARAC_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMARAC, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        ham = Image.open(yol).convert('RGBA')
        resim, yumusak = sisi_sil(ham), sisi_sil(ham, True)
        hw, hh = 1536 / sut, 1024 / sat
        a = np.asarray(yumusak.getchannel('A')) > ALFA_ESIK
        etiket, n = ndimage.label(ndimage.binary_dilation(a, iterations=12), structure=np.ones((3, 3)))
        sahip = {}
        for k in range(1, n + 1):
            alan = (etiket == k) & a
            if alan.sum() < a.sum() * 0.0008:
                continue
            cy, cx = ndimage.center_of_mass(alan)
            sahip.setdefault((min(sat - 1, int(cy // hh)), min(sut - 1, int(cx // hw))), []).append(k)
        for i, (ad, uzun, kirp) in enumerate(hucreler):
            r, c = divmod(i, sut)
            if not sahip.get((r, c)):
                sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
            maske = np.isin(etiket, sahip[(r, c)])
            kaynak = yumusak if ad in ('arac-ates-8', 'arac-ates-7', 'arac-duman') else resim
            h = kaynak.copy()
            h.putalpha(Image.fromarray(np.where(maske & (np.asarray(kaynak.getchannel('A')) > 0), np.asarray(kaynak.getchannel('A')), 0).astype('uint8')))
            mx, my = round(c * hw + hw / 2), round(r * hh + hh / 2)
            h = h.crop((mx - 256, my - 256, mx + 256, my + 256))
            if kirp:
                h = h.crop(h.getbbox())
                oran = uzun / max(h.size)
            else:
                oran = uzun / 384
            h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
            h.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
            liste[ad] = [h.width, h.height]
        print(f'✓ {pafta} (tank efektleri)')


def sisi_sil(resim, yumusak=False):
    import numpy as np
    a = np.asarray(resim).copy()
    if yumusak:  # açık gri duman karesi: sert sis silme dumanı da siler
        acik = a[..., :3].min(axis=2) >= 222
        a[..., 3] = np.where(acik & (a[..., 3] < 228), 0, a[..., 3])
        a[..., 3] = np.where(a[..., 3] < ALFA_ESIK, 0, a[..., 3])
        return Image.fromarray(a, 'RGBA')
    from scipy import ndimage
    acik = a[..., :3].min(axis=2) >= 190
    a[..., 3] = np.where(acik & (a[..., 3] < 246), 0, a[..., 3])
    kenar = ndimage.binary_dilation(a[..., 3] == 0, iterations=2) & (a[..., :3].min(axis=2) >= 150) & (a[..., 3] < 255)
    a[..., 3] = np.where(kenar, 0, a[..., 3])  # açık gri çerçeve (sis kalıntısı)
    a[..., 3] = np.where(a[..., 3] < ALFA_ESIK, 0, a[..., 3])
    return Image.fromarray(a, 'RGBA')


def patlama_paftalari(liste):
    import numpy as np
    from scipy import ndimage
    for pafta, hucreler in PATLAMA_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMPATLAMA, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        ham = Image.open(yol).convert('RGBA')
        resim, yumusak = sisi_sil(ham), sisi_sil(ham, True)
        a = np.asarray(yumusak.getchannel('A')) > ALFA_ESIK
        # Parçalar hücre çizgisini birkaç piksel aşabilir: bağlı bileşenler (boşluk < 24 px birleşir) merkezlerine göre hücreye atanır,
        # hücre merkezli 512 px kutudan yalnız o hücrenin bileşenleri alınır (komşu hücrenin taşan ucu girmez).
        etiket, n = ndimage.label(ndimage.binary_dilation(a, iterations=12), structure=np.ones((3, 3)))
        sahip = {}
        for k in range(1, n + 1):
            alan = (etiket == k) & a
            if alan.sum() < a.sum() * 0.0008:
                continue
            cy, cx = ndimage.center_of_mass(alan)
            sahip.setdefault((min(2, int(cy // PATLAMA_HUCRE_Y)), min(3, int(cx // 384))), []).append(k)
        for i, (ad, uzun, kirp) in enumerate(hucreler):
            r, c = divmod(i, 4)
            if not sahip.get((r, c)):
                sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
            maske = np.isin(etiket, sahip[(r, c)])
            kaynak = yumusak if ad == 'ptl-ates-8' else resim
            h = kaynak.copy()
            h.putalpha(Image.fromarray(np.where(maske & (np.asarray(kaynak.getchannel('A')) > 0), np.asarray(kaynak.getchannel('A')), 0).astype('uint8')))
            mx, my = c * 384 + 192, round(r * PATLAMA_HUCRE_Y + PATLAMA_HUCRE_Y / 2)
            h = h.crop((mx - 256, my - 256, mx + 256, my + 256))  # hücre merkezli 512 px kutu: kare dizisinde merkez kaymaz
            if kirp:
                h = h.crop(h.getbbox())
                oran = uzun / max(h.size)
            else:
                oran = uzun / 384
            h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
            h.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
            liste[ad] = [h.width, h.height]
        print(f'✓ {pafta} (patlama kiti)')


# Havai fişek ışık parçaları (FSK1; gorsel/CHATGPT-ISTEMI-FISEK.md): tek pafta FS01, SİYAH zeminli, 4 sütun × 3 satır (hücre 384 × 341 px).
# Saydamlık siyahtan çıkarılır: alfa = en parlak kanal, renk = ham renk / alfa (ışık gibi; oyunda ekleme karışımıyla çizilir ve renk tonu kodla verilir).
# Çıktı kutusu içeriğin merkezli kare kutusudur (dönen/ölçeklenen parçalarda merkez kaymaz); fs-cizgi kıvılcım çizgisi içerik kutusuna kırpılır.
HAMFISEK = os.path.join(KOK, 'gorsel', 'hamfisek')
FISEK_PAFTALAR = {
    'FS01': [('fs-nokta', 64, 'k'), ('fs-cizgi', 128, 'b'), ('fs-yildiz', 160, 'k'), ('fs-parilti', 96, 'k'),
             ('fs-duman-1', 224, 'k'), ('fs-duman-2', 224, 'k'), ('fs-kor', 64, 'k'), ('fs-yildiz6', 192, 'k'),
             ('fs-isik', 192, 'k'), ('fs-catirti', 64, 'k'), ('fs-duman-3', 224, 'k'), ('fs-patlak', 256, 'k')],
}


def fisek_paftalari(liste):
    import numpy as np
    for pafta, hucreler in FISEK_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMFISEK, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        ham = np.asarray(Image.open(yol).convert('RGB')).astype('float32')
        for i, (ad, uzun, mod) in enumerate(hucreler):
            r, c = divmod(i, 4)
            y0, y1 = round(r * PATLAMA_HUCRE_Y), round((r + 1) * PATLAMA_HUCRE_Y)
            h = ham[y0:y1, c * 384:(c + 1) * 384]
            m = h.max(axis=2)
            alfa = np.clip((m - 5) / 250.0, 0, 1) ** 0.9
            rgb = np.where(m[..., None] > 1, h / np.maximum(m[..., None], 1) * 255, 255)
            cik = np.dstack([rgb, alfa * 255]).clip(0, 255).astype('uint8')
            ys, xs = np.nonzero(m > 12)
            if not len(ys):
                sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
            x0, x1, ya, yb = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            im = Image.fromarray(cik, 'RGBA')
            if mod == 'k':  # içerik merkezli kare kutu
                cx, cy, yar = (x0 + x1) / 2, (ya + yb) / 2, max(x1 - x0, yb - ya) / 2 + 2
                kare = Image.new('RGBA', (round(2 * yar), round(2 * yar)), (0, 0, 0, 0))
                kare.paste(im, (round(yar - cx), round(yar - cy)))
                im = kare
            else:
                im = im.crop((x0, ya, x1, yb))
            oran = uzun / max(im.size)
            im = im.resize((max(1, round(im.width * oran)), max(1, round(im.height * oran))), Image.LANCZOS)
            im.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=90, method=6)
            liste[ad] = [im.width, im.height]
        print(f'✓ {pafta} (havai fişek ışık parçaları)')


# Patlamada zemine göre savrulan parçalar (BOM2; gorsel/CHATGPT-ISTEMI-PARCA.md): PC01-PC02, 6 sütun × 4 satır (hücre 256 px).
# Her SATIR bir zemin türü, her sütun bir parça: çıktı pp-<tür>-<1..6>. Bağlı bileşenler (boşluk < 12 px birleşir) merkezlerine göre hücreye
# atanır, hücrenin bileşenleri tek parça olarak içerik kutusuna kırpılır, uzun kenar PARCA_BOYUT px.
HAMPARCA = os.path.join(KOK, 'gorsel', 'hamparca')
PARCA_BOYUT = 96
PARCA_PAFTALAR = {
    'PC01': ['cimen', 'tas', 'kum', 'kar'],
    'PC02': ['tahta', 'su', 'kul', 'orman'],
    'PC03': ['altin', 'kivilcim', 'isima', 'parilti'],  # TOP1: altın toplama parçaları (tp-<tür>-<n>)
    'PC04': ['yildiz', 'kurdele', 'kagit', 'isilti'],  # KNF1: satın alma kutlaması konfeti parçaları (kf-<tür>-<n>)
}
PARCA_ONEK = {'PC03': 'tp', 'PC04': 'kf'}  # varsayılan 'pp'


def zemin_parca_paftalari(liste):
    import numpy as np
    from scipy import ndimage
    for pafta, turler in PARCA_PAFTALAR.items():
        if not secili_mi(pafta):
            continue
        yol = os.path.join(HAMPARCA, f'{pafta}.png')
        if not os.path.exists(yol):
            continue
        resim = soluklari_sil(Image.open(yol).convert('RGBA'))
        a = np.asarray(resim.getchannel('A'))
        dolu = a > ALFA_ESIK
        etiket, n = ndimage.label(ndimage.binary_dilation(dolu, iterations=6), structure=np.ones((3, 3)))
        sahip = {}
        for k in range(1, n + 1):
            alan = (etiket == k) & dolu
            if alan.sum() < dolu.sum() * 0.0006:
                continue  # kırıntı
            cy, cx = ndimage.center_of_mass(alan)
            sahip.setdefault((min(3, int(cy // 256)), min(5, int(cx // 256))), []).append(k)
        for r, tur in enumerate(turler):
            for c in range(6):
                ad = f'{PARCA_ONEK.get(pafta, "pp")}-{tur}-{c + 1}'
                if not sahip.get((r, c)):
                    sys.exit(f'{pafta} {ad}: hücre boş: paftayı yeniden ürettir')
                maske = np.isin(etiket, sahip[(r, c)])
                h = resim.copy()
                h.putalpha(Image.fromarray(np.where(maske, a, 0).astype('uint8')))
                h = h.crop(h.getbbox())
                oran = PARCA_BOYUT / max(h.size)
                h = h.resize((max(1, round(h.width * oran)), max(1, round(h.height * oran))), Image.LANCZOS)
                h.save(os.path.join(CIKTI, f'{ad}.webp'), 'WEBP', quality=88, method=6)
                liste[ad] = [h.width, h.height]
        print(f'✓ {pafta} (zemin parçaları)')


if __name__ == '__main__':
    if '--ek' in sys.argv:
        SECILI.update(a for a in sys.argv[sys.argv.index('--ek') + 1:] if not a.startswith('-'))
        ek_kes()
    else:
        kes()
