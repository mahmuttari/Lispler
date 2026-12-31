"""Hayalet Avcıları: zengin avcı animasyonu (klip) — Blender'da armatür kurar, anahtar karelerle klip yazar, pişirir.

Çalıştırma (başsız):
  blender -b --python araclar/blender/anim_avci.py -- --iskelet araclar/blender/veri/kinkin-iskelet.json \
      --cikis araclar/blender/veri/kinkin-klip.json --gom www/uc-avci.js [--blend /yol/kinkin-anim.blend]

Girdi (--iskelet): `node araclar/blender/iskelet_dok.mjs <avcı>` ile iskeletten dökülen JSON: eklem adı, ebeveyn, dinlenme dönüşü
(three.js euler XYZ) ve dünya konumu. Betik PARAMETRİKTİR: eklem konumları ve uzunlukları girdiden gelir, eklem adları sözleşmedir
(kok, kalca, govde, bas, omuzSag/Sol, dirsekSag/Sol, elSag/Sol, bacakSag/Sol, dizSag/Sol, isteğe bağlı bilekSag/Sol). Aynı klipler,
aynı adlı eklemleri taşıyan başka bir iskeleti (ör. ileride Blender'da kurulacak GLB avcılar) sürebilir.

Eksenler: girdi three.js (Y yukarı, model +Z'ye bakar); Blender (Z yukarı, model -Y'ye bakar) eşlemesi M: (x, y, z) -> (x, -z, y).
Kemik yerel eksenleri, aşağı sarkan uzuvlarda (omuz, dirsek, bacak, diz, bilek) X çevresinde 180° döndürülmüştür (kemik +Y'si uzuv boyunca
aşağı bakar; IK bunu ister), yukarı bakan kemiklerde (kok, kalca, govde, bas) döndürülmez. Bu yüzden three euler (a, b, c) kemikte
(a, -b, -c) olur. Pişirmede kemik dünya dönüşünden three yerel euler'i (XYZ, three.js sırası: Rx·Ry·Rz) genel formülle çıkarılır;
kemik yönelimine bağlı değildir.

Çıktı (poz -> klip): { n, kok: [[x,y,z]] kalça ofseti, kokS: [[sx,sy,sz]] kök ölçeği (ezme/uzatma),
eklem: { ad: [[a,b,c]] radyan euler XYZ (dinlenme dönüşü dahil, mutlak) } }; kare başına bir değer.
Klip kareleri oyundaki pişirme karelerine eşittir: idle 4, walk 8, run 8, shoot 2, ozel:sevinc 8 (uc-avci.js kareAl/bakeSimdi).

Bacaklar: iki kemikli IK (uyluk+baldır) ayak hedefine (bilek) kilitlenir, hedef yerde sabit durur (ayak kaymaz); ayak açısı Copy Rotation ile
hedefin dönüşünden gelir. Duruş ayağı yere bastığı karelerde taban düzdür (topuk-ayak ucu devrilmesi hesaba katılır).
"""
import json
import math
import os
import re
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

# ---------------------------------------------------------------- yardımcılar

M3 = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # three -> Blender
M3_TERS = M3.inverted()
RX180 = Matrix.Rotation(math.pi, 3, 'X')
D = math.radians
ASAGI = {'omuzSag', 'omuzSol', 'dirsekSag', 'dirsekSol', 'elSag', 'elSol', 'bacakSag', 'bacakSol', 'dizSag', 'dizSol', 'bilekSag', 'bilekSol'}
UZUNLUK_VARSAYILAN = {'kok': 6.0, 'kalca': 6.0, 'govde': 20.0, 'bas': 20.0, 'el': 6.0, 'bilek': 4.0}


def three_euler_matrisi(a, b, c):
    """three.js Euler 'XYZ' matrisi: Rx(a)·Ry(b)·Rz(c)."""
    return Matrix.Rotation(a, 3, 'X') @ Matrix.Rotation(b, 3, 'Y') @ Matrix.Rotation(c, 3, 'Z')


def three_euler(m):
    """3x3 dönüş matrisinden three.js XYZ euler (setFromRotationMatrix)."""
    m13 = max(-1.0, min(1.0, m[0][2]))
    b = math.asin(m13)
    if abs(m13) < 0.9999999:
        a = math.atan2(-m[1][2], m[2][2])
        c = math.atan2(-m[0][1], m[0][0])
    else:
        a = math.atan2(m[2][1], m[1][1])
        c = 0.0
    return (a, b, c)


def arguman():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'iskelet': None, 'cikis': None, 'gom': None, 'blend': None}
    i = 0
    while i < len(a):
        if a[i].startswith('--') and a[i][2:] in o:
            o[a[i][2:]] = a[i + 1]
            i += 2
        else:
            i += 1
    if not o['iskelet']:
        raise SystemExit('--iskelet <json> gerekli')
    return o


# ---------------------------------------------------------------- armatür

class Iskelet:
    def __init__(self, veri):
        self.veri = veri
        self.sira = [e['ad'] for e in veri['eklemler']]
        self.ebeveyn = {e['ad']: e['ebeveyn'] for e in veri['eklemler']}
        self.dunya = {e['ad']: Vector(e['dunya']) for e in veri['eklemler']}
        self.donme = {e['ad']: tuple(e['donme']) for e in veri['eklemler']}
        self.ad_var = set(self.sira)
        # dinlenme dünya dönüşü (three): ebeveyn zincirinin yerel dinlenme dönüşleri çarpımı
        self.w_dinlenme = {}
        for ad in self.sira:
            r = three_euler_matrisi(*self.donme[ad])
            p = self.ebeveyn[ad]
            self.w_dinlenme[ad] = (self.w_dinlenme[p] @ r) if p else r
        self.ters = {a: 'Tb' for a in ASAGI}
        self.bacakBoyu = veri.get('bacakBoyu', 32)
        ay = veri.get('ayak')
        if ay:   # ayak ölçüsü iskeletten (GLB ayağı kod ayağından farklı): topuk / ayak ucu devrilme eksenleri
            PIVOT['topuk'] = (ay['topuk'], PIVOT['topuk'][1])
            PIVOT['burun'] = (ay['burun'], PIVOT['burun'][1])
            PIVOT['top'] = (ay['burun'] - (11.9 - 8.5), PIVOT['top'][1])
        self.adimGenlik = veri.get('adimGenlik', 0.52)

    def tb(self, ad):
        return RX180 if ad in ASAGI else Matrix.Identity(3)

    def uzunluk(self, ad):
        for e in self.veri['eklemler']:
            if e['ebeveyn'] == ad and ad not in ('kok', 'kalca', 'govde'):
                return max(1.0, (self.dunya[e['ad']] - self.dunya[ad]).length)
        if ad == 'govde' and 'bas' in self.ad_var:
            return max(1.0, (self.dunya['bas'] - self.dunya['govde']).length)
        return UZUNLUK_VARSAYILAN.get(ad.replace('Sag', '').replace('Sol', ''), 5.0)


def armatur_kur(isk):
    sifirla()
    arm = bpy.data.armatures.new('avci')
    obj = bpy.data.objects.new('avci', arm)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for ad in isk.sira:
        b = arm.edit_bones.new(ad)
        bas = M3 @ isk.dunya[ad]
        rr = M3 @ isk.w_dinlenme[ad] @ isk.tb(ad)
        boy = isk.uzunluk(ad)
        b.head = bas
        b.tail = bas + (rr @ Vector((0, 1, 0))) * boy
        b.matrix = Matrix.Translation(bas) @ rr.to_4x4()
        b.length = boy
        eb[ad] = b
    for ad in isk.sira:
        if isk.ebeveyn[ad]:
            eb[ad].parent = eb[isk.ebeveyn[ad]]
            eb[ad].use_connect = False
    bpy.ops.object.mode_set(mode='POSE')
    for pb in obj.pose.bones:
        pb.rotation_mode = 'ZYX'  # Blender ZYX: matris Rx·Ry·Rz = three.js XYZ (bileşenler aynı sırada x, y, z)
    return obj


def sifirla():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def bos(ad, konum=(0, 0, 0)):
    e = bpy.data.objects.new(ad, None)
    e.empty_display_type = 'PLAIN_AXES'
    e.empty_display_size = 2.0
    bpy.context.scene.collection.objects.link(e)
    e.location = konum
    return e


# ---------------------------------------------------------------- klip yazımı (anahtar kareler)

class Klip:
    """Bir klibin anahtar kare tabloları. Açılar derece (yazım kolaylığı), konumlar three.js birimi."""

    def __init__(self, ad, n):
        self.ad, self.n = ad, n
        self.rot = {}      # eklem -> {kare: (a,b,c) derece}  three yerel delta euler (dinlenme dönüşüne eklenir)
        self.kalca = {}    # kare -> (x,y,z) kalça ofseti
        self.olcek = {}    # kare -> (sx,sy,sz)
        self.ayak = {'Sag': {}, 'Sol': {}}  # kare -> (x, y, z, eğim derece[burun yukarı +], ara-tür)

    def r(self, eklem, kare, a=0.0, b=0.0, c=0.0):
        self.rot.setdefault(eklem, {})[kare] = (a, b, c)

    def hepsi(self, eklem, degerler):
        """degerler: kare -> (a,b,c) ya da f(kare) -> (a,b,c) çağrılabilir."""
        for k, v in degerler.items():
            self.r(eklem, k, *v)


def eylem_yap(obj, ad):
    act = bpy.data.actions.new(ad)
    if not obj.animation_data:
        obj.animation_data_create()
    obj.animation_data.action = act
    return act


def egri_bicimle(act, ara_tur=None):
    """Bezier + otomatik sınırlı tutamak + döngü değiştirici; ara_tur: {(yol, indeks): {kare: 'LINEAR'}}"""
    for fc in act.fcurves:
        has_cycle = any(m.type == 'CYCLES' for m in fc.modifiers)
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'
            kp.handle_left_type = 'AUTO_CLAMPED'
            kp.handle_right_type = 'AUTO_CLAMPED'
        if ara_tur:
            tur = ara_tur.get((fc.data_path, fc.array_index))
            if tur:
                for kp in fc.keyframe_points:
                    t = tur.get(int(round(kp.co[0])))
                    if t:
                        kp.interpolation = t
        if not has_cycle:
            fc.modifiers.new('CYCLES')
        fc.update()


def anahtar(obj, yol, indeks, kare, deger):
    obj.keyframe_insert(data_path=yol, index=indeks, frame=kare)


# ---------------------------------------------------------------- ayak hesabı (düz taban, topuk/burun devrilmesi)

PIVOT = {'duz': (0.0, 0.0), 'topuk': (-6.0, 4.0), 'top': (8.5, 4.0), 'burun': (11.9, 4.0)}  # (bilekten pivota z ofseti)
TABAN_YUKSEK = 4.0   # bilek yüksekliği (taban altı yerde): iskeletten (bilek y)


def dondur(dz, dy, aci):
    """(z, y) vektörünü yan düzlemde burun-yukarı açıyla döndür (aci radyan, burun yukarı +)."""
    return (dz * math.cos(aci) - dy * math.sin(aci), dz * math.sin(aci) + dy * math.cos(aci))


def ayak_yerde(z_duz, pivot, aci_derece, bilek_y):
    """Yerde duran ayağın bilek konumu: ayak, düz-ayak bilek konumuna (z_duz) göre pivot çevresinde devrilir; pivot yerde kalır."""
    a = D(aci_derece)
    if pivot == 'duz' or abs(a) < 1e-9:
        return (z_duz, bilek_y)
    pz, _ = PIVOT[pivot]
    # bilekin pivota göre düz konumu: (-pz, bilek_y)
    dz, dy = dondur(-pz, bilek_y, a)
    return (z_duz + pz + dz, dy)


# ---------------------------------------------------------------- klipler

def klip_idle(isk):
    """4 kare, 1,6 sn döngü: nefes (göğüs + omuz), küçük ağırlık aktarımı, hafif baş eğimi. Ayaklar yerde sabit."""
    k = Klip('idle', 4)
    by = isk.dunya['bilekSag'].y if 'bilekSag' in isk.ad_var else TABAN_YUKSEK
    for f in (0, 1, 2, 3, 4):
        ph = 2 * math.pi * f / 4
        nef = math.sin(ph)              # 1: iç çekme
        kay = math.cos(ph)              # ağırlık aktarımı (nefesten çeyrek faz geride)
        k.kalca[f] = (0.7 * kay, -0.12 - 0.12 * (1 - nef) * 0.5 - 0.1 * abs(kay), 0.0)
        k.r('kalca', f, 0, 0, 1.3 * kay)
        k.r('govde', f, -1.3 * nef, 0.8 * kay, -1.0 * kay)
        k.r('bas', f, 1.1 * nef + 0.3, -0.5 * kay, 2.4 * math.sin(ph - math.pi / 3))
        # omuzlar nefeste kalkar (dışa hafif), kollar geriden sürüklenir (takip hareketi)
        lag = math.sin(ph - math.pi / 3)
        for yan, y in (('Sag', 1), ('Sol', -1)):
            if yan == 'Sag':   # silah kolu: eski dinlenme açısı (-0.45 rad) omuz + dirsek arasında bölünür
                k.r('omuzSag', f, -14.0 - 1.2 * lag, 0, 2.2 + 0.8 * nef)
                k.r('dirsekSag', f, -(12 + 2.5 * lag), 0, 0)
            else:
                k.r('omuzSol', f, 2.0 - 1.2 * lag, 0, -(2.2 + 0.8 * nef))
                k.r('dirsekSol', f, -(8 + 2.5 * lag), 0, 0)
            k.r('el' + yan, f, 0, 0, 0)
        k.ayak['Sag'][f] = (7.0, by, 0.0 + 0.4 * kay, 0.0, 'BEZIER')
        k.ayak['Sol'][f] = (-7.0, by, 1.0 - 0.4 * kay, 0.0, 'BEZIER')
    return k


def _yurume_ayak(f_ayak, S, by, yuk_gecis):
    """Sağ ayak için yürüme: f_ayak = (kare - 6) % 8 (0: temas, ... 4: itme sonu, 5-7: sallanma). (z, y, eğim derece, ara-tür)."""
    t = f_ayak
    if t <= 4:
        z_duz = S - t * (S / 2.0)
        pivot, ang = [('topuk', 12), ('duz', 0), ('duz', 0), ('top', -9), ('burun', -26)][t]
        z, y = ayak_yerde(z_duz, pivot, ang, by)
        return (z, y, float(ang), 'LINEAR' if t < 4 else 'BEZIER')
    sal = {5: (-9.0, by + 6.5, -35.0), 6: (1.0, by + 4.5, -12.0), 7: (9.5, by + 4.0, 5.0)}[t]
    return (sal[0], sal[1], sal[2], 'BEZIER')


def klip_walk(isk):
    """8 kare: temas(2,6) / aşağı(3,7) / geçiş(0,4) / yukarı(1,5). Kalça yalpası (z) ve dönüşü (y), gövde karşı dönüşü, baş sabitleme,
    sallanan bacakta diz kırılması, kolda dirsek bükülmesi (çapraz kol-bacak). Ayaklar IK ile yerde, sağ ayak 6'da önde / 2'de arkada."""
    k = Klip('walk', 8)
    by = isk.dunya['bilekSag'].y
    S = 13.5
    kalca_y = {0: -0.7, 1: -0.3, 2: -1.8, 3: -2.4, 4: -0.7, 5: -0.3, 6: -1.8, 7: -2.4}
    for f in range(0, 9):
        g = f % 8
        a = math.sin(2 * math.pi * g / 8)           # +1: sol bacak önde (kare 2), -1: sağ bacak önde (kare 6)
        c = math.cos(2 * math.pi * g / 8)           # +1: sağ destek geçişi (0), -1: sol destek geçişi (4)
        a2 = math.sin(2 * math.pi * (g - 1) / 8)    # kol/baş bir kare geriden gelir
        z_ = math.cos(math.pi * (g - 3) / 2)        # +1: aşağı kareleri (3, 7), -1: yukarı (1, 5)
        k.kalca[f] = (1.0 * c, kalca_y[g], 0.0)
        k.r('kalca', f, 0.5, 5.0 * a, 3.0 * c)      # kalça dönüşü (y) ve yalpa (z): geçişte sallanan taraf düşer
        k.r('govde', f, 2.0 + 1.2 * z_, -9.0 * a, -1.8 * c)  # öne eğim, omuz karşı dönüşü, yan dengeleme
        k.r('bas', f, -2.0 - 0.8 * z_ + 0.0, 3.6 * a, 1.2 * math.cos(2 * math.pi * (g - 1) / 8))
        # çapraz kollar: sol kol sağ bacakla birlikte öne
        k.r('omuzSol', f, 24.0 * a, 0, -3.5)
        k.r('dirsekSol', f, -(16 - 12 * a2), 0, 0)
        k.r('omuzSag', f, -26.0 - 4.0 * a, 0, 3.5)  # silah kolu: yarı kalkık (toplam ~ -0,85 rad), az salınır
        k.r('dirsekSag', f, -(22 + 4 * a2), 0, 0)
        k.r('elSol', f, -4 * a2, 0, 0)
        k.r('elSag', f, 0, 0, 0)
        for yan, x, off in (('Sag', 7.0, 6), ('Sol', -7.0, 2)):
            z, y, ang, tur = _yurume_ayak((g - off) % 8, S, by, 0)
            k.ayak[yan][f] = (x, y, z, ang, tur)
    return k


def _taban_bilek_y(aci, by):
    """Ayak burun-yukarı `aci` derece döndüğünde en alçak taban noktası (topuk ya da ayak ucu) yerde kalacak bilek yüksekliği."""
    a = D(aci)
    return -min(dondur(PIVOT[p][0], -by, a)[1] for p in ('topuk', 'burun'))


def _kos_ayak(t, by):
    """Koşu: sağ ayak için t = (kare - 6) % 8: 0 temas, 1 aşağı, 2 orta duruş, 3 itme/uçuş, 4-6 uçuş (arkadan öne), 7 öne uzanma.
    (z, y, eğim derece)."""
    tablo = {
        0: (11.5, _taban_bilek_y(18.0, by), 18.0),     # temas: topuk (yükseklik ayak ölçüsünden)
        1: (5.5, by, 0.0),             # aşağı: ayak düz
        2: (-2.0, _taban_bilek_y(-8.0, by), -8.0),     # orta duruş sonu (ayak ucu yerde)
        3: (-10.5, by + 11.0, -45.0),  # uçuş: ayak arkada, topuk yukarıda
        4: (-6.0, by + 10.0, -50.0),   # toparlama: diz öne
        5: (4.0, by + 7.0, -25.0),
        6: (10.5, by + 4.0, -5.0),
        7: (12.0, by + 7.0, 12.0),     # temasa hazır uzanma
    }
    return tablo[t]


def klip_run(isk):
    """8 kare: temas(2,6) / aşağı(3,7) / orta duruş(4,0) / uçuş(5,1). Öne eğim, derin diz ve dirsek bükülmesi, havada kalma."""
    k = Klip('run', 8)
    by = isk.dunya['bilekSag'].y
    # kalça yüksekliği (ofset): temas, derin aşağı, orta duruş, uçuş
    ky = {6: -1.6, 7: -5.2, 0: -3.2, 1: 3.6, 2: -1.6, 3: -5.2, 4: -3.2, 5: 3.6}
    for f in range(0, 9):
        g = f % 8
        a = math.sin(2 * math.pi * g / 8)
        c = math.cos(2 * math.pi * g / 8)
        a2 = math.sin(2 * math.pi * (g - 1) / 8)
        k.kalca[f] = (0.9 * c, ky[g], 0.0)
        k.r('kalca', f, 3.0, 7.0 * a, 3.5 * c)
        k.r('govde', f, 11.0 + 2.0 * (1 if g in (3, 7) else -1 if g in (1, 5) else 0), -12.0 * a, -2.0 * c)
        k.r('bas', f, -9.0, 5.0 * a, 1.5 * c)
        k.r('omuzSol', f, 42.0 * a, 0, -4)
        k.r('dirsekSol', f, -(70 - 22 * a2), 0, 0)
        k.r('omuzSag', f, -30 - 8 * a, 0, 4)
        k.r('dirsekSag', f, -(50 + 8 * a2), 0, 0)
        k.r('elSol', f, 0, 0, 0)
        k.r('elSag', f, 0, 0, 0)
        for yan, x, off in (('Sag', 7.0, 6), ('Sol', -7.0, 2)):
            z, y, ang = _kos_ayak((g - off) % 8, by)
            tur = 'LINEAR' if ((g - off) % 8) in (0, 1) else 'BEZIER'
            k.ayak[yan][f] = (x, y, z, ang, tur)
    return k


def klip_shoot(isk):
    """2 kare: 0 hazırlık (ön eğilme, sıkma), 1 geri tepme (gövde ve baş geri, dizler emer). Sağ kol nişan katmanından gelir."""
    k = Klip('shoot', 2)
    by = isk.dunya['bilekSag'].y
    veri = {
        0: dict(h=(0.2, -1.4, 0.3), kal=(0, 2.0, 0.0), gv=(4.0, -3.0, 0.0), bas=(2.5, -2.0, 0.0), sol=(-26, -7), ayak=((7.5, 3.2), (-8.0, -4.2))),
        1: dict(h=(0.0, -2.4, -1.0), kal=(1.0, 3.5, 0.0), gv=(-3.0, -5.0, 0.0), bas=(-4.0, -3.0, 1.0), sol=(-38, -20), ayak=((7.5, 3.2), (-8.0, -4.2))),
    }
    for f in (0, 1):
        v = veri[f]
        k.kalca[f] = v['h']
        k.r('kalca', f, *v['kal'])
        k.r('govde', f, *v['gv'])
        k.r('bas', f, *v['bas'])
        k.r('omuzSag', f, -90.0, 0, 2.0)
        k.r('dirsekSag', f, -(3.5 + 7 * f), 0, 0)
        k.r('elSag', f, -8.6 * f, 0, 0)
        k.r('omuzSol', f, v['sol'][0], 0, -5.0)
        k.r('dirsekSol', f, v['sol'][1] - 10, 0, 0)
        k.r('elSol', f, 0, 0, 0)
        (rx, rz), (lx, lz) = v['ayak']
        k.ayak['Sag'][f] = (rx, by, rz, 0.0, 'BEZIER')
        k.ayak['Sol'][f] = (lx, by, lz, 0.0, 'BEZIER')
    return k


def klip_sevinc(isk):
    """8 kare, 1 sn: çömelme (0), fırlama (1), zirve (2), iniş hazırlığı (3), temas (4), emme (5), toparlanma (6), yüklenme (7).
    Ezme-uzatma (kök ölçeği), iki kol havada V, baş geriye."""
    k = Klip('ozel:sevinc', 8)
    by = isk.dunya['bilekSag'].y
    #       kalça y  ölçek(y)  ayak yük. (bilek y)   ayak eğim  kol (omuz x)  baş x
    T = {
        0: (-4.2, 0.90, by, 0, 28, 6),
        1: (3.4, 1.10, by + 6.5, -48, -120, -4),
        2: (9.0, 1.06, by + 16.0, -20, -165, -12),
        3: (5.5, 1.02, by + 10.5, 5, -160, -8),
        4: (-1.8, 0.93, by + 0.2, 0, -150, -2),
        5: (-4.8, 0.88, by, 0, -132, 4),
        6: (-1.0, 0.99, by, 0, -156, 0),
        7: (-3.0, 0.94, by, 0, -122, 5),
    }
    for f in range(9):
        g = f % 8
        hy, sy, yy, ang, kol, bas = T[g]
        sx = 1.0 + (1.0 - sy) * 0.55
        k.kalca[f] = (0.0, hy, 0.0)
        k.olcek[f] = (sx, sy, sx)
        yer = g in (0, 4, 5, 6, 7)
        k.r('kalca', f, 4.0 if g in (0, 5) else -2.0 if g == 2 else 0.0, 0, 0)
        k.r('govde', f, 8.0 if g in (0, 5, 7) else -6.0 if g in (1, 2, 3) else 2.0, 5.0 * math.sin(2 * math.pi * g / 8), 0)
        k.r('bas', f, bas, -4.0 * math.sin(2 * math.pi * g / 8), 3.0 * math.sin(2 * math.pi * g / 8 + 1))
        for yan, y in (('Sag', 1), ('Sol', -1)):
            ac = 30.0 * (1 if g in (1, 2, 3, 4, 6) else 0.5)
            k.r('omuz' + yan, f, kol, 0, y * (ac if kol < -100 else 6))
            k.r('dirsek' + yan, f, -(14 if kol < -100 else 55 if g in (5, 6, 7) else 25), 0, 0)
            k.r('el' + yan, f, 0, 0, 0)
        gap = 0.0 if yer else 1.0
        x = 7.0 - 0.5 * gap
        k.ayak['Sag'][f] = (x, yy, 0.8 if gap else 0.0, ang, 'BEZIER')
        k.ayak['Sol'][f] = (-x, yy, -0.8 if gap else 0.0, ang, 'BEZIER')
    return k


# ---------------------------------------------------------------- Blender'a uygulama ve pişirme

class Sahne:
    def __init__(self, isk):
        self.isk = isk
        self.obj = armatur_kur(isk)
        self.ik = {}
        self.pitch = {}
        bacak_var = all(a in isk.ad_var for a in ('bacakSag', 'dizSag', 'bacakSol', 'dizSol'))
        self.bilek_var = 'bilekSag' in isk.ad_var
        if bacak_var:
            for yan, x in (('Sag', 1), ('Sol', -1)):
                self.ik_kur(yan, x)

    def ik_kur(self, yan, xi):
        isk = self.isk
        hedef = bos('ik_ayak' + yan, M3 @ isk.dunya['bilek' + yan] if self.bilek_var else M3 @ isk.dunya['diz' + yan])
        hedef.rotation_mode = 'QUATERNION'
        pole = bos('ik_diz_' + yan, M3 @ (isk.dunya['diz' + yan] + Vector((0, 0, 40))))
        pb = self.obj.pose.bones['diz' + yan]
        c = pb.constraints.new('IK')
        c.target = hedef
        c.pole_target = pole
        c.chain_count = 2
        c.use_tail = True
        c.use_stretch = False
        c.pole_angle = self.pole_acisi_bul(yan, hedef, c)
        if self.bilek_var:
            bp = self.obj.pose.bones['bilek' + yan]
            cr = bp.constraints.new('COPY_ROTATION')
            cr.target = hedef
            cr.target_space = 'WORLD'
            cr.owner_space = 'WORLD'
        self.ik[yan] = (hedef, pole, c)

    def pole_acisi_bul(self, yan, hedef, c):
        """Diz öne (three +Z) baksın: aday açılardan, bükülü bir bacakta dizi hip-bilek doğrusunun önüne koyan açı seçilir."""
        isk = self.isk
        eski = hedef.location.copy()
        hip = M3 @ isk.dunya['bacak' + yan]
        # bilek 6 birim geri, 5 yukarı (diz bükülür)
        hedef.location = M3 @ (isk.dunya['bilek' + yan] + Vector((0, 5.0, -6.0)))
        en, en_aci = None, 0.0
        for aci in (0, 90, 180, 270, -90):
            c.pole_angle = D(aci)
            bpy.context.view_layer.update()
            dg = bpy.context.evaluated_depsgraph_get()
            ev = self.obj.evaluated_get(dg)
            diz = ev.pose.bones['diz' + yan].head.copy()
            ilerlet = (M3_TERS @ diz).z - (M3_TERS @ ((hip + hedef.location) / 2)).z
            if en is None or ilerlet > en:
                en, en_aci = ilerlet, aci
        hedef.location = eski
        return D(en_aci)

    def temizle(self):
        for pb in self.obj.pose.bones:
            pb.rotation_euler = (0, 0, 0)
            pb.location = (0, 0, 0)
            pb.scale = (1, 1, 1)

    def anahtarla(self, klip):
        isk, obj = self.isk, self.obj
        self.temizle()
        # IK düz (tam gerilmiş) zincirde bükülemez: diz hafif bükülü başlatılır (çözücü bu duruştan hedefe gider)
        for yan in ('Sag', 'Sol'):
            if yan in self.ik:
                obj.pose.bones['diz' + yan].rotation_euler = (0.35, 0, 0)
        act = eylem_yap(obj, 'klip_' + klip.ad)
        n = klip.n
        # döngü: son kare = ilk kare
        for tablo in list(klip.rot.values()) + [klip.kalca, klip.olcek]:
            if n not in tablo and 0 in tablo:
                tablo[n] = tablo[0]
        for yan in ('Sag', 'Sol'):
            if n not in klip.ayak[yan] and 0 in klip.ayak[yan]:
                klip.ayak[yan][n] = klip.ayak[yan][0]
        ara = {}
        # FK eklemleri: kemik yerel euler = Tb^-1 E Tb (aşağı kemiklerde (a, -b, -c))
        ik_kemik = set()
        if self.ik:
            ik_kemik |= {'bacakSag', 'dizSag', 'bacakSol', 'dizSol'}
            if self.bilek_var:
                ik_kemik |= {'bilekSag', 'bilekSol'}
        for ad, tablo in klip.rot.items():
            if ad not in isk.ad_var or ad in ik_kemik:
                continue
            pb = obj.pose.bones[ad]
            for f, (a, b, c) in sorted(tablo.items()):
                ters = ad in ASAGI
                pb.rotation_euler = (D(a), D(-b if ters else b), D(-c if ters else c))
                for i in range(3):
                    pb.keyframe_insert('rotation_euler', index=i, frame=f)
        # kalça konumu (kemik yerel eksenleri = three eksenleri)
        pb = obj.pose.bones['kalca']
        for f, v in sorted(klip.kalca.items()):
            pb.location = v
            for i in range(3):
                pb.keyframe_insert('location', index=i, frame=f)
        # kök ölçeği: nesne özel özelliği (kemik ölçeği çocuklara kayar; pişirme yalnız değeri okur)
        for i, ad in enumerate(('sx', 'sy', 'sz')):
            obj[ad] = 1.0
        for f, v in sorted(klip.olcek.items()):
            for i, ad in enumerate(('sx', 'sy', 'sz')):
                obj[ad] = v[i]
                obj.keyframe_insert('["%s"]' % ad, frame=f)
        if not klip.olcek:
            for ad in ('sx', 'sy', 'sz'):
                obj[ad] = 1.0
                obj.keyframe_insert('["%s"]' % ad, frame=0)
        # ayak hedefleri ve eğim
        for yan in ('Sag', 'Sol'):
            if yan not in self.ik:
                continue
            hedef, pole, c = self.ik[yan]
            hedef.animation_data_create()
            hedef.animation_data.action = bpy.data.actions.new('ayak_%s_%s' % (klip.ad, yan))
            onceki = None
            rest_bilek = self.isk.w_dinlenme['bilek' + yan] if self.bilek_var else Matrix.Identity(3)
            rr = (self.obj.pose.bones['bilek' + yan].bone.matrix_local.to_3x3()) if self.bilek_var else Matrix.Identity(3)
            ara_ayak = {}
            for f, (x, y, z, egim, tur) in sorted(klip.ayak[yan].items()):
                hedef.location = M3 @ Vector((x, y, z))
                for i in range(3):
                    hedef.keyframe_insert('location', index=i, frame=f)
                # kemiğin dünya yönü: M·Rx(-eğim)·M^-1 · Rr (burun yukarı eğim: three X dönüşü -eğim)
                d = M3 @ Matrix.Rotation(-D(egim), 3, 'X') @ M3_TERS
                q = (d @ rr).to_quaternion()
                if onceki is not None:
                    q.make_compatible(onceki)
                onceki = q.copy()
                hedef.rotation_quaternion = q
                for i in range(4):
                    hedef.keyframe_insert('rotation_quaternion', index=i, frame=f)
                ara_ayak[f] = tur
            # sarmal ara tür: LINEAR anahtarlar yalnız 'LINEAR' işaretli karelerde
            a2 = hedef.animation_data.action
            for fc in a2.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = 'BEZIER'
                    kp.handle_left_type = 'AUTO_CLAMPED'
                    kp.handle_right_type = 'AUTO_CLAMPED'
                    t = ara_ayak.get(int(round(kp.co[0])))
                    if t == 'LINEAR' and fc.data_path == 'location':
                        kp.interpolation = 'LINEAR'
                if not any(m.type == 'CYCLES' for m in fc.modifiers):
                    fc.modifiers.new('CYCLES')
                fc.update()
        egri_bicimle(act)
        return act

    def piskir(self, klip):
        """Her kare için eklem euler'ları (three XYZ), kalça ofseti, kök ölçeği ve IK hata ölçüleri."""
        isk, obj = self.isk, self.obj
        sc = bpy.context.scene
        rr = {ad: obj.pose.bones[ad].bone.matrix_local.to_3x3() for ad in isk.sira}
        rt = {ad: obj.pose.bones[ad].bone.matrix_local.translation.copy() for ad in isk.sira}
        cikti = {'n': klip.n, 'kok': [], 'kokS': [], 'eklem': {ad: [] for ad in isk.sira if ad != 'kok'}}
        hatalar = []
        ayak_log = []
        for f in range(klip.n):
            sc.frame_set(f)
            bpy.context.view_layer.update()
            dg = bpy.context.evaluated_depsgraph_get()
            ev = obj.evaluated_get(dg)
            W = {}
            for ad in isk.sira:
                pb = ev.pose.bones[ad]
                rp = pb.matrix.to_3x3().normalized()
                delta_b = rp @ rr[ad].inverted()
                delta_j = M3_TERS @ delta_b @ M3
                wj = delta_j @ isk.w_dinlenme[ad]
                W[ad] = wj
                p = isk.ebeveyn[ad]
                rl = (W[p].inverted() @ wj) if p else wj
                if ad != 'kok':
                    cikti['eklem'][ad].append([round(v, 4) for v in three_euler(rl)])
            pbk = ev.pose.bones['kalca']
            ofs = M3_TERS @ (pbk.matrix.translation - rt['kalca'])
            cikti['kok'].append([round(ofs.x, 3), round(ofs.y, 3), round(ofs.z, 3)])
            sx, sy, sz = self.olcek_oku(f)
            cikti['kokS'].append([round(sx, 4), round(sy, 4), round(sz, 4)])
            # ayak hata ölçüsü: bilek başı ile hedef arası (hedef erişilemiyorsa büyür)
            for yan in ('Sag', 'Sol'):
                if yan in self.ik and self.bilek_var:
                    hedef = self.ik[yan][0]
                    bil = ev.pose.bones['bilek' + yan].head
                    hatalar.append((bil - hedef.matrix_world.translation).length)
                    if os.environ.get('ANIM_HATA'):
                        kalca_b = ev.pose.bones['bacak' + yan].head
                        print('  %s f%d %s erisim=%.2f hata=%.2f' % (klip.ad, f, yan, (hedef.matrix_world.translation - kalca_b).length, hatalar[-1]))
                    ayak_log.append((f, yan, (M3_TERS @ bil)[:], (M3_TERS @ hedef.matrix_world.translation)[:]))
        cikti['_ikHata'] = round(max(hatalar), 4) if hatalar else 0.0
        cikti['_ayak'] = ayak_log
        return cikti

    def olcek_oku(self, f):
        """Kök ölçeğinin kare f'deki değeri (nesne özel özelliği eğrilerinden)."""
        obj = self.obj
        v = []
        for ad in ('sx', 'sy', 'sz'):
            fc = obj.animation_data.action.fcurves.find('["%s"]' % ad)
            v.append(fc.evaluate(f) if fc else 1.0)
        return v


# ---------------------------------------------------------------- ana akış

KLIPLER = [('idle', klip_idle), ('walk', klip_walk), ('run', klip_run), ('shoot', klip_shoot), ('ozel:sevinc', klip_sevinc)]


def uc_avci_gom(yol, veri_json):
    """www/uc-avci.js içindeki üretilen bloğu (ZENGIN-KLIP-BASLA/BITIS) yeniler; blok dışına dokunulmaz."""
    with open(yol, encoding='utf-8') as h:
        s = h.read()
    kalip = re.compile(r'(// ==== ZENGIN-KLIP-BASLA[^\n]*\n)(.*?)(// ==== ZENGIN-KLIP-BITIS ====)', re.S)
    if not kalip.search(s):
        raise SystemExit('uc-avci.js içinde ZENGIN-KLIP işaretleri yok')
    govde = 'const ZENGIN_KLIP = ' + veri_json + ';\n'
    s = kalip.sub(lambda m: m.group(1) + govde + m.group(3), s, count=1)
    with open(yol, 'w', encoding='utf-8') as h:
        h.write(s)


def main():
    o = arguman()
    with open(o['iskelet'], encoding='utf-8') as h:
        veri = json.load(h)
    isk = Iskelet(veri)
    sah = Sahne(isk)
    sonuc = {}
    for poz, fn in KLIPLER:
        kl = fn(isk)
        sah.anahtarla(kl)
        b = sah.piskir(kl)
        print('%-12s n=%d  IK hata en çok %.4f' % (poz, kl.n, b['_ikHata']))
        ayak = b.pop('_ayak')
        b.pop('_ikHata')
        sonuc[poz] = b
        if poz == 'walk':
            sonuc['_walkAyak'] = ayak
    ayak_log = sonuc.pop('_walkAyak', None)
    veri_cikti = {veri.get('avci', 'avci'): sonuc}
    js = json.dumps(veri_cikti, separators=(',', ':'))
    if o['cikis']:
        os.makedirs(os.path.dirname(os.path.abspath(o['cikis'])), exist_ok=True)
        with open(o['cikis'], 'w', encoding='utf-8') as h:
            h.write(js + '\n')
        print('yazıldı', o['cikis'], len(js), 'bayt')
    if o['gom']:
        uc_avci_gom(o['gom'], js)
        print('gömüldü', o['gom'])
    if o['blend']:
        bpy.ops.wm.save_as_mainfile(filepath=o['blend'])
        print('blend', o['blend'])


main()
