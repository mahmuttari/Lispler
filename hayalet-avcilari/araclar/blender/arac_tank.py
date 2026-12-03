"""Hayalet Avcıları ARC1: tank (araç) 3D modeli. Neşeli oyuncak tank: gökyüzü mavisi gövde, turuncu süsler, kalın gri metal,
yuvarlatılmış kutular. Kaynak betik; çıktı www/model/arac-tank.glb (<= 150 KB).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_tank.py
Koordinat (Blender): tank önü +X, sol +Y, yukarı +Z; boy yaklaşık 64, en 44. glTF'ye Y-yukarı yazılır (önü +X kalır).
Düğümler (oyun arac-3d.js bunları ada göre bulur):
  tank            kök
    govde_*       gövde parçaları (malzemeye göre birleşik) + kontur
    taret         DÖNER: pivot (0, 0, 20); içinde taret_* parçaları, kontur ve 'namlu_ucu' (boş nesne)
    egzoz         boş nesne (egzoz borusunun ağzı; duman buradan çıkar)
    tekerlek_s<i>, tekerlek_d<i>  DÖNER (glTF Z ekseni etrafında): sol/sağ 5'er tekerlek
    palet_s_f0..f2, palet_d_f0..f2  palet tırnak halkasının 3 evresi (yalnız biri görünür: kod sırayla açar, kayma yanılsaması)
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

AD = 'tank'
CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-tank.glb')

PIVOT = (0.0, 0.0, 20.0)
TEKERLEK_X = (-22.0, -11.0, 0.0, 11.0, 22.0)
RAY_Y = 19.5
TIRNAK_SAY = 22
PALET_UZUN = 48.0   # düz kısım uzunluğu
PALET_R = 6.0       # yarım daire yarıçapı
PALET_MERKEZ_Z = 6.0


def bos(ad, yer):
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=yer, radius=1.0)
    o = bpy.context.object
    o.name = ad
    return o


def ebeveyn(cocuklar, ebv):
    for c in cocuklar:
        m = c.matrix_world.copy()
        c.parent = ebv
        c.matrix_parent_inverse = ebv.matrix_world.inverted()
        c.matrix_world = m


def tirnak_noktalari(faz):
    """Stadyum çevresinde TIRNAK_SAY eşit aralıklı nokta; faz 0..1 (aralığın kesri). (x, z, teğet açısı)"""
    L, R = PALET_UZUN, PALET_R
    cevre = 2 * L + 2 * math.pi * R
    adim = cevre / TIRNAK_SAY
    sonuc = []
    for k in range(TIRNAK_SAY):
        s = (k + faz) * adim
        # üst düz: soldan sağa (x -L/2 .. L/2), sağ yay, alt düz sağdan sola, sol yay
        if s < L:
            x, z, a = -L / 2 + s, PALET_MERKEZ_Z + R, 0.0
        elif s < L + math.pi * R:
            t = (s - L) / R  # 0..pi: üstten alta, sağ uçta
            x = L / 2 + R * math.sin(t)
            z = PALET_MERKEZ_Z + R * math.cos(t)
            a = -t
        elif s < 2 * L + math.pi * R:
            x, z, a = L / 2 - (s - L - math.pi * R), PALET_MERKEZ_Z - R, math.pi
        else:
            t = (s - 2 * L - math.pi * R) / R
            x = -L / 2 - R * math.sin(t)
            z = PALET_MERKEZ_Z - R * math.cos(t)
            a = math.pi - t
        sonuc.append((x, z, a))
    return sonuc


def kur():
    O.sifirla()
    mavi = O.malzeme('mavi', '#38bdf8', 0.42)
    koyu_mavi = O.malzeme('koyu_mavi', '#0284c7', 0.45)
    turuncu = O.malzeme('turuncu', '#fb923c', 0.4)
    gri = O.malzeme('gri', '#64748b', 0.4, 0.5)
    koyu = O.malzeme('koyu', '#1f2937', 0.7)
    lastik = O.malzeme('lastik', '#111827', 0.8)
    sari = O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0)
    krem = O.malzeme('krem', '#fef3c7', 0.4)

    kok = bos('tank', (0, 0, 0))
    hepsi_govde, hepsi_taret = [], []

    # ---- Gövde ----
    alt = O.kutu('alt_govde', (52, 30, 9), (0, 0, 11.0), mavi, 1.8)
    ust = O.kutu('ust_govde', (46, 28, 5.5), (-1.5, 0, 17.2), mavi, 1.6)
    burun = O.kutu('burun', (10, 28, 6.5), (25.0, 0, 13.6), koyu_mavi, 2.0, don=(0, math.radians(-18), 0))
    arka = O.kutu('arka', (6, 26, 7), (-25.5, 0, 14.5), koyu_mavi, 1.6)
    seritler = []
    for sy in (1, -1):
        seritler.append(O.kutu('camurluk', (58, 10.5, 1.8), (0, sy * RAY_Y, 14.4), turuncu, 0.8))
        seritler.append(O.kutu('yan_serit', (30, 1.2, 3.0), (-3, sy * 14.3, 13.2), turuncu, 0.5))
    on_plaka = O.kutu('on_plaka', (2.2, 18, 3.6), (30.0, 0, 13.0), turuncu, 0.8, don=(0, math.radians(-18), 0))
    farlar = [O.kure(f'far{i}', 2.1, (29.6, y, 15.3), sari, parca=8, halka=5) for i, y in enumerate((8.5, -8.5))]
    egzoz_boru = O.silindir('egzoz_boru', 1.9, 7, (-27.2, 9.5, 18.0), gri, 'z', 10, 1.9)
    egzoz_halka = O.silindir('egzoz_halka', 2.4, 1.2, (-27.2, 9.5, 21.4), turuncu, 'z', 10, 2.4)
    govde_listesi = [alt, ust, burun, arka] + seritler + [on_plaka] + farlar + [egzoz_boru, egzoz_halka]

    # ---- Paletler: taban bandı + tekerlekler + 3 evreli tırnak halkası ----
    tekerlekler = []
    palet_bant = []
    for yon, ek in ((1, 's'), (-1, 'd')):
        y = yon * RAY_Y
        bant = O.kutu('bant', (PALET_UZUN + 2 * PALET_R - 1.0, 8.6, 2 * PALET_R - 3.2), (0, y, PALET_MERKEZ_Z), koyu, 2.4, bolum=2)
        palet_bant.append(bant)
        for i, x in enumerate(TEKERLEK_X):
            r = 4.7 if 0 < i < 4 else 5.4
            lastik_o = O.silindir(f'lastik{i}', r, 5.2, (x, y + yon * 2.2, PALET_MERKEZ_Z), lastik, 'y', 10)
            jant = O.silindir(f'jant{i}', r * 0.62, 5.8, (x, y + yon * 2.2, PALET_MERKEZ_Z), gri, 'y', 8)
            civata = O.silindir(f'civata{i}', 1.1, 6.4, (x, y + yon * 2.2, PALET_MERKEZ_Z + r * 0.34), turuncu, 'y', 6)
            # sırayla birleştir: etkin nesne (lastik) kökeni tekerlek merkezi olur
            t = O.uygula_ve_birlestir([lastik_o, jant, civata], f'tekerlek_{ek}{i}')
            tekerlekler.append(t)
    tirnak_evreleri = {}
    for yon, ek in ((1, 's'), (-1, 'd')):
        for f in range(3):
            parcalar = []
            for (x, z, a) in tirnak_noktalari(f / 3.0):
                b = O.kutu(f'tirnak', (1.5, 9.6, 1.3), (x, yon * RAY_Y, z), gri, 0.0, don=(0, -a, 0))
                parcalar.append(b)
            m = O.uygula_ve_birlestir(parcalar, f'palet_{ek}_f{f}')
            tirnak_evreleri[(ek, f)] = m

    # ---- Taret (pivot PIVOT) ----
    px, py, pz = PIVOT
    t_taban = O.silindir('t_taban', 13.2, 3.4, (px, py, pz - 0.6), koyu_mavi, 'z', 16, 13.8)
    t_govde = O.silindir('t_govde', 12.8, 8.0, (px + 1.0, py, pz + 3.8), mavi, 'z', 16, 11.6)
    t_kubbe = O.kure('t_kubbe', 10.8, (px + 1.0, py, pz + 7.2), mavi, (1.0, 1.0, 0.5), parca=14, halka=6)
    t_halka = O.silindir('t_halka', 13.4, 1.6, (px, py, pz + 1.7), turuncu, 'z', 16, 13.4)
    kapak = O.silindir('kapak', 4.6, 1.8, (px - 3.2, py, pz + 10.6), turuncu, 'z', 12, 4.2)
    kapak_sap = O.silindir('kapak_sap', 1.0, 2.4, (px - 3.2, py, pz + 12.3), gri, 'z', 6)
    mantlet = O.kutu('mantlet', (7, 12, 7), (px + 12.8, py, pz + 3.6), gri, 1.8)
    namlu = O.silindir('namlu', 2.5, 26, (px + 24.5, py, pz + 3.6), gri, 'x', 12)
    ag_koy = O.silindir('namlu_koyu', 3.5, 3.0, (px + 36.5, py, pz + 3.6), koyu, 'x', 12, 3.5)
    ag_serit = O.silindir('namlu_serit', 3.0, 2.2, (px + 18.5, py, pz + 3.6), turuncu, 'x', 12, 3.0)
    ust_anten = O.silindir('anten', 0.5, 11, (px - 8.5, py - 7.0, pz + 11.5), gri, 'z', 6)
    anten_top = O.kure('anten_top', 1.6, (px - 8.5, py - 7.0, pz + 17.4), turuncu, parca=8, halka=5)
    taret_listesi = [t_taban, t_govde, t_kubbe, t_halka, kapak, kapak_sap, mantlet, namlu, ag_koy, ag_serit, ust_anten, anten_top]
    namlu_ucu = O.namlu_ucu((px + 38.3, py, pz + 3.6))
    namlu_ucu.name = 'namlu_ucu'

    # ---- Konturlar ve birleştirme ----
    govde_kontur = O.kontur([alt, ust, burun, arka, on_plaka] + seritler, 0.9)
    govde_kontur.name = 'kontur_govde'
    taret_kontur = O.kontur([t_taban, t_govde, t_kubbe, mantlet, namlu, ag_koy], 0.8)
    taret_kontur.name = 'kontur_taret'
    bant_kontur = O.kontur(palet_bant, 0.7)
    bant_kontur.name = 'kontur_palet'

    govde_parca = O.grupla(govde_listesi)
    for g in govde_parca:
        g.name = 'govde_' + g.name
    taret_parca = O.grupla(taret_listesi)
    for g in taret_parca:
        g.name = 'taret_' + g.name
    bant_parca = O.grupla(palet_bant)
    for g in bant_parca:
        g.name = 'palet_bant_' + g.name

    taret = bos('taret', PIVOT)
    egzoz = bos('egzoz', (-27.2, 9.5, 21.8))
    ebeveyn(govde_parca + [govde_kontur, egzoz] + bant_parca + [bant_kontur] + tekerlekler + list(tirnak_evreleri.values()), kok)
    ebeveyn(taret_parca + [taret_kontur, namlu_ucu], taret)
    ebeveyn([taret], kok)
    return kok


def disa_aktar():
    os.makedirs(O.MODEL_KLASOR, exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=CIKTI, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
        export_materials='EXPORT', export_image_format='NONE', export_cameras=False, export_texcoords=False, export_lights=False,
        export_draco_mesh_compression_enable=False,
    )
    print(f'GLB tank: {os.path.getsize(CIKTI)} bayt, {O.ucgen_say()} üçgen')


kur()
disa_aktar()
