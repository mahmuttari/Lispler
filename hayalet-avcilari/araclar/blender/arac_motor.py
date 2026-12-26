"""Hayalet Avcıları TR06: sepetli motosiklet (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR06.png'ye göre: neşeli, tombul oyuncak
pembe-nane yeşili skuter + yan sepet. Pembe gövde, nane yeşili çamurluklar ve alt etek, krom gidon/ayna/korkuluk, şeffaf ön cam, sarı yuvarlak
farlar (skuterde nane halkalı, sepet burnunda gri halkalı), kahverengi deri koltuklar (sepette dikişli), sepet arkasında anten (turuncu top),
arkada kırmızı stop ve gri egzoz.
Kaynak betik; çıktı www/model/arac-motor.glb (<= 600 KB, <= ~25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_motor.py
Koordinat (Blender): önü +X, sol +Y, yukarı +Z; sepet +Y yanında (pafta: önden bakınca sağda). Boy ~51, en ~37, yükseklik ~36 (aynalar).
Düğümler:
  motor           kök
    govde_*       gövde (pembe, nane, krom, deri, cam, anten, egzoz...) + kontur_govde
    silah         DÖNER: pivot (4,0 ; 18,0 ; 11,8) sepet burnundaki far; içinde gri halka, sarı far kubbesi, 'namlu_ucu' (far önü), 'isik_sepet'
    tekerlek_s0   arka motor tekerleği (döner, glTF Z ekseni etrafında); tekerlek_s1 ön motor tekerleği; tekerlek_sepet sepet tekerleği.
                  (Sol/sağ çifti yok: tek sıra motor + tek sepet tekerleği; denetçi 's' ve 'd' eşitliği ister, bu araçta eşit değildir.)
    egzoz         boş nesne (egzoz borusu ağzı)
    isik_far, isik_stop   boş nesneler
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok: bütün renkler malzemeyle. Ön cam alfa BLEND.
"""
import math
import os
import sys

import bpy
from mathutils import Euler, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402
import arac_ortak as A  # noqa: E402
from arac_ortak import Kova, Kutle, M, Z2X, Z2Y, yon_don, bos, ebeveyn, sgn  # noqa: E402

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-motor.glb')

WR, WG = 7.0, 6.4                 # motor tekerleği
XF, XR = 18.6, -17.6              # ön / arka motor tekerleği x
SR, SG = 6.2, 5.2                 # sepet tekerleği
SX, SYW = -15.8, 25.2             # sepet tekerleği x, y
SY = 17.0                         # sepet gövdesi merkez y
SEP_X = -8.8                     # sepet gövdesi merkez x
LAMBA = (4.4, SY, 12.6)     # sepet far pivotu


def malzemeler():
    return {
        'pembe': O.malzeme('pembe', '#f0508c', 0.3),
        'nane': O.malzeme('nane', '#8fd8bd', 0.36),
        'deri': O.malzeme('deri', '#a35a22', 0.5),
        'deri_koyu': O.malzeme('deri_koyu', '#7e4217', 0.55),
        'krom': O.malzeme('krom', '#d6dae2', 0.22, 0.7),
        'gri': O.malzeme('gri', '#8c8f98', 0.4, 0.4),
        'gri_koyu': O.malzeme('gri_koyu', '#3b383f', 0.5),
        'lastik': O.malzeme('lastik', '#2a262b', 0.8),
        'jant': O.malzeme('jant', '#b9bcc4', 0.35, 0.4),
        'jant_ic': O.malzeme('jant_ic', '#8a8d96', 0.5, 0.3),
        'metal': O.malzeme('metal', '#d0d0d8', 0.35, 0.5),
        'koyu': O.malzeme('koyu', '#17141b', 0.7),
        'sari': O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'stop': O.malzeme('stop', '#e63a2c', 0.3, 0.0, isik='#ef4444', isik_guc=0.8),
        'turuncu': O.malzeme('turuncu', '#f5821c', 0.36),
        'cam': O.malzeme('cam', '#a9d9ef', 0.06, 0.0, alfa=0.8),
    }


def sup(a, b, n, t):
    c, s = math.cos(t), math.sin(t)
    return (a * sgn(c) * abs(c) ** (2 / n), b * sgn(s) * abs(s) ** (2 / n))


def halka_yol(cx, cy, z, a, b, n, N=40):
    return [Vector((cx + sup(a, b, n, 2 * math.pi * k / N)[0], cy + sup(a, b, n, 2 * math.pi * k / N)[1], z)) for k in range(N)]


# sepet gövdesi (pembe tekne) ve skuter arka kasası: süper elips loftlar
SEPET = Kutle([(5.2, SEP_X + 0.5, 13.0, 7.6, 3.0), (7.4, SEP_X + 0.3, 14.6, 9.0, 3.0), (11.2, SEP_X, 15.0, 9.2, 2.9),
               (14.4, SEP_X - 0.4, 14.0, 8.7, 2.7), (16.6, SEP_X - 0.8, 11.8, 7.4, 2.5), (17.6, SEP_X - 1.0, 9.6, 5.6, 2.3)])
# ön kalkan (ince, geriye yatık bacak siperi)
KALKAN = Kutle([(5.0, 8.8, 1.8, 5.6, 2.6), (10.0, 9.8, 2.0, 6.0, 2.6), (16.0, 11.8, 2.3, 6.4, 2.6), (22.0, 13.6, 2.7, 6.8, 2.6),
                (24.6, 14.8, 2.9, 6.6, 2.4)])
KASA = Kutle([(8.0, -14.5, 7.6, 6.4, 2.8), (12.0, -14.0, 9.0, 7.8, 2.8), (17.0, -13.4, 9.2, 8.4, 2.7),
              (21.0, -12.6, 8.4, 7.6, 2.5), (23.2, -12.0, 6.6, 6.0, 2.3)])


def govde(K, mz):
    g = 'govde'
    pem, nan, deri, krom, gri, gk, koyu, metal = (mz[k] for k in ('pembe', 'nane', 'deri', 'krom', 'gri', 'gri_koyu', 'koyu', 'metal'))

    # ================= sepet
    K.ekle(g, pem, SEPET.bm(SEPET.zler(1), 30), M((0, SY, 0)), 0.6)
    K.boru(g, halka_yol(SEP_X - 0.9, SY, 17.0, 11.8, 7.3, 2.7), 1.5, pem, 0, 10, kapali=True)                # pembe üst kenar
    K.boru(g, halka_yol(SEP_X + 0.3, SY, 6.3, 15.4, 9.8, 3.0), 2.1, nan, 0, 10, kapali=True)       # nane etek
    K.kemer(g, (SX, SYW + 0.3, SR), SR + 1.4, 2.6, SG + 1.0, -10, 190, nan, adim=8)           # sepet tekerleği çamurluğu
    # koltuk (dikişli deri) ve sırt
    K.kutu(g, (7.4, 9.4, 3.0), (SEP_X - 5.2, SY, 18.8), deri, 1.4, seg=4)
    K.kutu(g, (3.2, 9.4, 7.4), (SEP_X - 7.4, SY, 21.8), deri, 1.4, don=(0, math.radians(-10), 0), seg=4)
    for dy in (-2.6, -0.9, 0.9, 2.6):
        K.kutu(g, (0.5, 0.6, 5.4), (SEP_X - 8.6, SY + dy, 21.9), mz['deri_koyu'], 0.2, don=(0, math.radians(-10), 0), seg=1)
    # krom korkuluk
    ry = 7.5
    K.boru(g, [(SEP_X + 11.0, SY - ry, 18.6), (SEP_X + 5.0, SY - ry, 22.2), (SEP_X - 8.0, SY - ry, 23.0), (SEP_X - 8.6, SY - ry, 19.8),
               (SEP_X - 8.6, SY + ry, 19.8), (SEP_X - 8.0, SY + ry, 23.0), (SEP_X + 5.0, SY + ry, 22.2), (SEP_X + 11.0, SY + ry, 18.6)],
           0.95, krom, 4.0, 8, uc='yuvarlak', kontur=0.25)
    # yan yuvalar ve perçinler
    for k, dz in enumerate((-1.6, 0.2, 2.0)):
        K.kutu(g, (5.4, 0.7, 0.9), (SEP_X - 5.5, SY + SEPET.yan(SEP_X - 5.5, 13.0, 1).y + 0.0, 12.0 + dz), nan, 0.3, seg=1)
    for (dx, dz) in ((SEP_X + 8.0, 13.5), (SEP_X - 10.5, 13.5), (SEP_X + 5, 8.6), (SEP_X - 9.5, 8.6)):
        yy = SY + SEPET.yan(dx, dz, 1).y
        K.civata(g, (dx, yy + 0.3, dz), (0, 1, 0), metal, 0.65, 0.5, 6)
    # arka panel perçinleri
    for dy in (-4.0, 4.0):
        for dz in (8.8, 13.5):
            x = SEPET.on(dy, dz, -1)
            K.civata(g, (x.x - 0.3, SY + dy, dz), (-1, 0, 0), metal, 0.65, 0.5, 6)
    # anten (koyu çubuk + turuncu top), sepet arka dış köşesi
    ax, ay = SEP_X - 12.0, SY + 6.6
    K.kutu(g, (2.0, 2.0, 1.6), (ax, ay, 14.6), gk, 0.6, seg=1)
    K.donel(g, A.yuv_profil(0, 0.55, 0, 9.6, 0.2, 1), gk, M((ax, ay, 15.2)), 8)
    K.kure(g, (ax, ay, 25.0), 1.55, mz['turuncu'], seg=12, halka=8)

    # ================= skuter
    K.ekle(g, pem, KASA.bm(KASA.zler(1), 24), None, 0.55)
    K.kutu(g, (13.0, 9.6, 1.8), (-1.0, 0, 22.2), pem, 0.8, seg=2)                          # koltuk altı gövde
    # koltuk
    K.kutu(g, (15.5, 10.2, 5.0), (-4.4, 0, 22.4), deri, 2.2, seg=4, kontur=0.4)
    K.kure(g, (-9.0, 0, 23.6), 1.0, deri, (5.0, 5.2, 2.2), 12, 8)
    # kasa mint etek ve arka çamurluk
    K.kemer(g, (XR, 0, WR), WR + 1.6, 2.5, WG + 1.2, 20, 175, nan, adim=8)
    K.kutu(g, (13.0, 9.0, 1.8), (6.0, 0, 7.8), nan, 0.8, seg=3)                             # zemin
    K.kure(g, (-0.5, 0, 14.0), 1.0, nan, (4.6, 7.0, 7.2), 12, 8)                             # iç siperlik
    # ön gövde (pembe yuvarlak siperlik) + far
    K.kure(g, (15.8, 0, 25.4), 1.0, pem, (4.9, 7.2, 5.6), 20, 12, kontur=0.5, don=(0, math.radians(-8), 0))
    K.ekle(g, pem, KALKAN.bm(KALKAN.zler(1), 24), None, 0.5)
    p = Vector((20.8, 0, 25.4))
    K.tor(g, tuple(p), Z2X, 3.6, 1.0, nan, 18, 7)
    K.kubbe(g, tuple(p - Vector((0.6, 0, 0))), Z2X, 3.3, 2.4, mz['sari'], 16, 5, 0.6)
    for sy in (1, -1):
        K.civata(g, (15.6, sy * 7.0, 24.0), (0, sy, 0), metal, 0.7, 0.5, 6)
        K.civata(g, (12.4, sy * 6.3, 15.0), (0, sy, 0), metal, 0.6, 0.5, 6)
    # çatal (pembe) ve ön çamurluk
    for sy in (1, -1):
        K.boru(g, [(18.2, sy * 4.5, 21.5), (18.8, sy * 4.5, 12.0), (XF, sy * 4.2, WR)], 1.25, pem, 3.0, 8, uc='duz')
    K.kemer(g, (XF, 0, WR), WR + 1.7, 2.6, WG + 1.4, -18, 150, nan, kontur=0.45, adim=9)
    # gidon: krom boru, siyah tutacaklar, aynalar
    K.boru(g, [(14.0, 0, 28.6), (6.2, 0, 28.6)], 1.1, krom, 0, 8, uc='duz')
    K.boru(g, [(5.2, -9.0, 28.2), (4.6, 0, 28.6), (5.2, 9.0, 28.2)], 0.85, krom, 2.0, 8, uc='duz')
    for sy in (1, -1):
        K.boru(g, [(5.2, sy * 8.0, 28.2), (5.5, sy * 12.2, 28.0)], 1.55, gk, 0, 8, uc='yuvarlak', kontur=0.3)
        K.boru(g, [(5.2, sy * 9.0, 28.5), (4.4, sy * 10.4, 31.5), (3.8, sy * 10.8, 33.8)], 0.45, krom, 0, 6, uc='duz')
        K.donel(g, A.yuv_profil(0, 3.0, 0, 0.8, 0.25, 1), gri, M((3.4, sy * 10.9, 34.4), Z2X.inverted()), 16, False, 0.2)
        K.donel(g, A.yuv_profil(0, 2.5, 0.5, 1.0, 0.15, 1), krom, M((3.4, sy * 10.9, 34.4), Z2X.inverted()), 14)
    # ön cam (çerçeveli, geriye yatık)
    don = (0, math.radians(33), 0)
    K.kutu(g, (0.7, 10.4, 7.6), (11.0, 0, 32.8), mz['cam'], 0.3, don=don, seg=2)
    K.kutu(g, (1.1, 11.2, 1.1), (13.1, 0, 29.6), krom, 0.4, don=don, seg=2)
    K.kutu(g, (1.1, 11.2, 1.1), (8.9, 0, 36.0), krom, 0.4, don=don, seg=2)
    # arka: stop, egzoz
    K.kutu(g, (1.2, 5.6, 4.8), (-21.2, 0, 17.6), mz['stop'], 0.9, seg=3)
    K.kure(g, (-20.4, -5.6, 17.6), 0.9, mz['turuncu'], seg=8, halka=6)
    K.kure(g, (-20.4, 5.6, 17.6), 0.9, mz['turuncu'], seg=8, halka=6)
    K.silindir_x(g, -24.2, -16.4, 2.0, gri, (-8.4, 8.4), 0.8, 0.3, 14)
    K.halka_x(g, -24.6, -23.4, 1.4, 2.3, krom, (-8.4, 8.4), 0.3, None, 14)
    K.kutu(g, (3.0, 1.8, 1.4), (-17.4, -6.6, 9.8), gk, 0.4, seg=1)
    for dx, dz in ((-16.5, 14.5), (-16.5, 20.0)):
        pass


def lamba(K, mz):
    g = 'silah'
    px, py, pz = LAMBA
    K.silindir_x(g, px - 0.2, px + 1.6, 3.7, mz['gri'], (py, pz), 0.5, 0.3, 18)
    K.halka_x(g, px + 1.2, px + 2.5, 2.7, 3.7, mz['krom'], (py, pz), 0.4, None, 18)
    K.kubbe(g, (px + 1.8, py, pz), Z2X, 3.0, 2.0, mz['sari'], 16, 5, 0.6)


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('motor', (0, 0, 0))
    govde(K, mz)
    lamba(K, mz)
    K.teker('teker', mz, WR, WG, lug=9, sira=1, jant=0.5, lug_h=1.0, seg=14)
    K.teker('tekerS', mz, SR, SG, lug=8, sira=1, jant=0.52, lug_h=0.9, seg=14, omuz=False)

    pg, kg = K.nesneler('govde', 'govde_'), K.konturlar('govde', 'kontur_govde')
    ps, ks = K.nesneler('silah', 'silah_'), K.konturlar('silah', 'kontur_silah')
    ag = A.tekerlek_agi(K, 'ag_teker', 'teker')
    ags = A.tekerlek_agi(K, 'ag_sepet', 'tekerS')
    tekerler = []
    for ad, a, yer in (('tekerlek_s0', ag, (XR, 0, WR)), ('tekerlek_s1', ag, (XF, 0, WR)), ('tekerlek_sepet', ags, (SX, SYW, SR))):
        o = bpy.data.objects.new(ad, a.data)
        bpy.context.collection.objects.link(o)
        o.location = yer
        tekerler.append(o)
    bpy.data.objects.remove(ag, do_unlink=True)
    bpy.data.objects.remove(ags, do_unlink=True)

    si = bos('silah', LAMBA)
    nu = bos('namlu_ucu', (LAMBA[0] + 4.2, LAMBA[1], LAMBA[2]))
    isb = bos('isik_sepet', (LAMBA[0] + 3.4, LAMBA[1], LAMBA[2]))
    egz = bos('egzoz', (-24.8, -8.4, 8.4))
    isikler = [bos('isik_far', (23.4, 0, 24.4)), bos('isik_stop', (-22.0, 0, 17.6))]
    ebeveyn(pg + kg + [egz] + isikler + tekerler, kok)
    ebeveyn(ps + ks + [nu, isb], si)
    ebeveyn([si], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'motor')
