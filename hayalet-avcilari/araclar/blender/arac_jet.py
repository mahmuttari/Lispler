"""Hayalet Avcıları TR09: jet çanta (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR09.png'ye göre: neşeli, tombul oyuncak jet sırt çantası.
Turuncu tombul gövde, koyu gri yastıklı askılar (gri tokalı), üstte camgöbeği kubbe lamba ve kadranlı gösterge, iki yanda turuncu-sarı şeritli
kanatçıklar, yanlarda koyu gri halkalı tutamaklar (turuncu topuzlu, gri borulu), altta sarı-siyah tehlike şeritli bilezikler ve gri nozullar,
nozul altında camgöbeği alev konisi (yarı saydam), arkada gri ızgaralı kapak ve tehlike şeritli üst panel.
Kaynak betik; çıktı www/model/arac-jet.glb (<= 600 KB, <= 25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_jet.py
Koordinat (Blender): ÖN (askılı yüz) +X, sol +Y, yukarı +Z. Oyun çantayı oyuncunun SIRTINA takar: askılı yüz oyuncuya bakar, ızgaralı arka yüz dışarıdır.
Köken gövde ortası (Z=0 ~ gövde yüksekliğinin ortası); alt uç (alev ucu) Z ~ -29,5, lamba üstü Z ~ +18,5; en ~49 (kanatçıklar), derinlik ~39 (askı halkaları ve tutamaklar dahil).
glTF'ye Y-yukarı yazılır.
Düğümler:
  jet               kök
    govde_*         gövde, askılar, tokalar, tutamaklar, kanatçıklar, nozullar, bilezikler, ızgara + kontur_govde
    alev_s, alev_d  camgöbeği alev konisi (BLEND); pivot = nozul çıkışı (konik üstü) ; oyun Z'de ölçekleyip titreştirir (alt uç aşağı uzar)
    silah           gösterge lambası (üst camgöbeği kubbe) ; namlu_ucu lambanın tepesi
    isik_lamba      boş nesne (lamba ışığı)
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok. Tekerlek yok (uçan/giyilen).
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402
import arac_ortak as A  # noqa: E402
from arac_ortak import Kova, Kutle, M, Z2X, Z2Y, yon_don, bos, ebeveyn, sgn, egri  # noqa: E402

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-jet.glb')
ZO = 29.5                       # köken kaydırma (yerden ölçülen z - ZO)
NY = 9.3                        # nozul y
NX = 0.5                        # nozul x
NZ = 12.0                       # nozul üstü (bilezik altı) z


def malzemeler():
    return {
        'turuncu': O.malzeme('turuncu', '#f4700a', 0.38),
        'turuncu_acik': O.malzeme('turuncu_acik', '#f98c1e', 0.36),
        'sari': O.malzeme('sari', '#fdc41a', 0.34),
        'siyah': O.malzeme('siyah', '#2a2424', 0.6),
        'askı': O.malzeme('askı', '#57515a', 0.55),
        'pano': O.malzeme('pano', '#3b363c', 0.6),
        'koyu_gri': O.malzeme('koyu_gri', '#4a454d', 0.5),
        'gri': O.malzeme('gri', '#8b8d96', 0.38, 0.3),
        'toka': O.malzeme('toka', '#b4b3b8', 0.35, 0.45),
        'cam': O.malzeme('cam', '#7be8f3', 0.1, 0.0, isik='#22d3ee', isik_guc=1.2),
        'alev': O.malzeme('alev', '#8aeefc', 0.2, 0.0, isik='#22d3ee', isik_guc=3.0, alfa=0.72),
    }


GOV = Kutle([(13.6, -0.3, 6.4, 12.0, 3.0), (16.0, -0.3, 6.9, 14.0, 3.2), (24.0, -0.3, 6.9, 14.6, 3.2), (33.0, -0.3, 6.9, 13.6, 3.0),
             (39.0, -0.3, 6.6, 11.6, 2.6), (43.5, -0.4, 5.6, 8.8, 2.4), (45.6, -0.5, 4.2, 6.6, 2.3)])


def hull_yuzler(K, g, noktalar, mat_ana, mat_serit, serit_y, pah):
    """Dışbükey zarf; yüz merkezi |y| serit_y aralıklarından birindeyse sarı."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in noktalar]
    r = bmesh.ops.convex_hull(bm, input=vs)
    sil = [x for x in r['geom_interior'] + r['geom_unused'] if isinstance(x, bmesh.types.BMVert)]
    if sil:
        bmesh.ops.delete(bm, geom=sil, context='VERTS')
    A.duzelt(bm)
    bm = A.pahla(bm, pah, 3)
    sg = 1.0 if sum(v.co.y for v in bm.verts) > 0 else -1.0
    for lo, hi in serit_y:
        for yy in (lo, hi):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, sg * yy, 0), plane_no=(0, 1, 0))
    sari = bm.copy()
    ana = bm
    ya = [f for f in ana.faces if any(lo <= abs(f.calc_center_median().y) < hi for lo, hi in serit_y)]
    ys = [f for f in sari.faces if not any(lo <= abs(f.calc_center_median().y) < hi for lo, hi in serit_y)]
    kont = ana.copy()
    bmesh.ops.delete(ana, geom=ya, context='FACES')
    bmesh.ops.delete(sari, geom=ys, context='FACES')
    K.ekle(g, mat_ana, ana, None, 0.5, kont)
    K.ekle(g, mat_serit, sari)


def serit_halka(K, g, yer, r, z0, z1, m1, m2, n=18, kay=0.5, kal=0.0):
    """Z ekseni etrafında dilimli halka: çift/tek dilimler m1/m2 (çapraz: üst kenar yarım dilim kaydırılmış)."""
    for sira, m in ((0, m1), (1, m2)):
        bm = bmesh.new()
        for k in range(sira, n, 2):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            d = 2 * math.pi * kay / n
            P = lambda a, z, rr: bm.verts.new((rr * math.cos(a), rr * math.sin(a), z))
            va = [P(a0, z0, r), P(a1, z0, r), P(a1 + d, z1, r), P(a0 + d, z1, r)]
            bm.faces.new(va)
            vi = [P(a0, z0, r - 0.4), P(a1, z0, r - 0.4), P(a1 + d, z1, r - 0.4), P(a0 + d, z1, r - 0.4)]
            bm.faces.new(list(reversed(vi)))
            # alt/üst kenar duvarları (ince)
            bm.faces.new([va[1], va[0], vi[0], vi[1]])
            bm.faces.new([va[3], va[2], vi[2], vi[3]])
            bm.faces.new([va[0], va[3], vi[3], vi[0]])
            bm.faces.new([va[2], va[1], vi[1], vi[2]])
        A.duzelt(bm)
        K.ekle(g, m, bm, M(yer))


def panel_izgara(K, g, merkez, a, b, H, per, m1, m2, nu=22, nv=8):
    """Arka yüze (-X) bakan, kenarı gövdeye karışan hafif kubbe panel; diyagonal çizgili (tehlike şeridi). merkez=(x,y,z); u=y, v=z."""
    bms = [bmesh.new(), bmesh.new()]
    cx, cy, cz = merkez
    V = {}
    for i in range(nu + 1):
        for j in range(nv + 1):
            u = -a + 2 * a * i / nu
            v = -b + 2 * b * j / nv
            s = (abs(u) / a) ** 4 + (abs(v) / b) ** 4
            h = H * math.sqrt(max(0.0, 1 - s)) ** 0.8 + 0.05
            V[(i, j)] = (cx - h, cy + u, cz + v)
    for i in range(nu):
        for j in range(nv):
            u = -a + 2 * a * (i + 0.5) / nu
            v = -b + 2 * b * (j + 0.5) / nv
            k = int(math.floor((u + v * 0.0 + v) / per)) & 1
            bm = bms[k]
            vs = [bm.verts.new(V[(i, j)]), bm.verts.new(V[(i + 1, j)]), bm.verts.new(V[(i + 1, j + 1)]), bm.verts.new(V[(i, j + 1)])]
            bm.faces.new(vs)
    for bm, m in zip(bms, (m1, m2)):
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        A.duzelt(bm)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        # arka (-X) yöne baksın
        if bm.faces and sum(f.normal.x for f in bm.faces) > 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        K.ekle(g, m, bm)


def govde(K, mz):
    g = 'govde'
    tur, tur2, sari, siyah = mz['turuncu'], mz['turuncu_acik'], mz['sari'], mz['siyah']
    aski, pano, kgri, gri, toka = mz['askı'], mz['pano'], mz['koyu_gri'], mz['gri'], mz['toka']

    # ---- gövde
    K.ekle(g, tur, GOV.bm(GOV.zler(1), 32), None, 0.55)
    # yan kanatçık kökü (turuncu blok) ve kanatçıklar
    for sy in (1, -1):
        K.kutu(g, (9.0, 4.5, 9.2), (-0.2, sy * 14.6, 22.2), tur, 3.0, seg=4)
        kok_p = [(5.0, sy * 13.5, 17.6), (5.0, sy * 13.5, 26.4), (-6.4, sy * 13.5, 17.6), (-6.4, sy * 13.5, 27.0),
                 (-0.5, sy * 24.8, 18.0), (-0.5, sy * 24.8, 22.2), (-6.9, sy * 24.8, 18.0), (-6.9, sy * 24.8, 21.6)]
        hull_yuzler(K, g, kok_p, tur, sari, [(16.2, 18.8), (20.8, 23.4)], 1.3)
    # ---- arka kapak (gri ızgara) ve tehlike şeritli üst panel
    f, ip = GOV.on_f(0.0, 27.5, -1)
    K.plaka(g, f, ip, 7.8, 7.0, 2.6, 1.0, kgri)
    for dz in (-3.4, 0.0, 3.4):
        p = GOV.on(0.0, 27.5 + dz, -1)
        K.kutu(g, (0.9, 10.0, 1.7), (p.x - 1.0, 0, 27.5 + dz), siyah, 0.5, seg=2)
    for sy in (1, -1):
        for dz in (-5.2, 5.2):
            p = GOV.on(sy * 6.3, 27.5 + dz, -1)
            K.civata(g, (p.x - 1.0, p.y, p.z), (-1, 0, 0), toka, 0.8, 0.6, 6)
    p = GOV.on(0.0, 39.2, -1)
    panel_izgara(K, g, (p.x + 0.35, 0.0, 39.2), 7.6, 2.4, 0.9, 1.9, sari, siyah)

    # ---- üst: gösterge başlığı, kadran, lamba
    K.kutu(g, (3.4, 11.0, 5.0), (4.6, 0, 42.2), tur, 2.0, seg=4)
    K.kutu(g, (1.4, 10.0, 6.6), (6.3, 0, 41.3), kgri, 1.4, seg=3)
    K.kutu(g, (0.8, 8.0, 4.6), (7.0, 0, 41.3), mz['cam'], 0.8, seg=2)
    K.kutu(g, (0.5, 0.7, 3.0), (7.6, 0.8, 41.0), siyah, 0.2, don=(0, 0, 0), seg=1)
    K.kure(g, (7.55, 0.0, 39.9), 0.9, siyah, (0.5, 1.0, 1.0), 8, 6)
    for sy in (1, -1):
        K.civata(g, (7.0, sy * 5.6, 43.6), (1, 0, 0), gri, 0.55, 0.45, 6)
        K.civata(g, (7.0, sy * 5.6, 39.2), (1, 0, 0), gri, 0.55, 0.45, 6)
        # yan perçinler
        for z in (35.4, 32.4):
            K.civata(g, (0.0, sy * (GOV.yan(0.0, z, 1).y + 0.2), z), (0, sy, 0), gri, 0.75, 0.6, 6)
        # arka yanlarda gri kulaklar
        K.kutu(g, (3.4, 3.8, 8.0), (-5.8, sy * 14.4, 37.6), kgri, 1.5, seg=3, kontur=0.35)
    K.donel(g, A.yuv_profil(0, 4.7, 45.1, 46.1, 0.4, 1), kgri, M((0.6, 0, 0)), 22)

    # ---- askılar: yastıklı panel, iki kalın askı (yarım halka), tokalar, bel kemeri
    K.kutu(g, (6.4, 21.6, 24.4), (9.2, 0, 26.6), pano, 2.2, seg=4, kontur=0.4)
    yol_xz = [(6.0, 43.2), (10.5, 42.8), (15.0, 40.0), (18.0, 35.0), (19.2, 29.0), (18.4, 23.0), (16.4, 18.4), (12.4, 15.6), (8.0, 15.0)]
    for sy in (1, -1):
        yol = [Vector((x, sy * 8.6, z)) for x, z in yol_xz]
        prof = A.yuvarlak_dikdortgen(1.7, 3.5, 1.2, 3)
        K.sweep(g, prof, yol, aski, None, Vector((0, 1, 0)), False, 0.4)
        # toka: askının dış yüzünde
        K.kutu(g, (1.2, 6.2, 5.2), (20.4, sy * 8.6, 24.6), toka, 0.5, don=(0, math.radians(-3), 0), seg=2)
        K.kutu(g, (1.4, 4.2, 1.4), (20.6, sy * 8.6, 24.6), pano, 0.3, seg=1)
    K.kutu(g, (3.6, 23.4, 4.0), (8.8, 0, 16.4), aski, 1.5, seg=4, kontur=0.35)
    K.kutu(g, (1.2, 9.2, 7.0), (10.9, 0, 16.2), toka, 0.8, seg=3)
    K.kutu(g, (1.4, 5.4, 3.6), (11.5, 0, 16.2), pano, 0.5, seg=2)

    # ---- tutamaklar (gri halkalı yığın, turuncu topuz) ve borular
    for sy in (1, -1):
        hy = sy * 17.2
        for k in range(5):
            K.donel(g, A.yuv_profil(0, 2.35, -1.2, 1.2, 0.9, 2), kgri, M((20.8, hy, 22.4 + 2.4 * k)), 14)
        K.kure(g, (20.8, hy, 35.0), 2.5, tur2, (1.0, 1.0, 0.85), 14, 8, kontur=0.35)
        K.boru(g, [(20.8, hy, 21.2), (20.8, hy * 0.97, 20.0), (9.5, sy * 15.0, 20.0)], 1.2, gri, 2.0, 8)


def nozullar(K, mz):
    g = 'govde'
    for sy in (1, -1):
        y = sy * NY
        # bilezik (tehlike şeridi)
        serit_halka(K, g, (NX, y, 0), 5.3, 11.4, 15.6, mz['sari'], mz['siyah'], 16, 0.5)
        K.donel(g, A.yuv_profil(0, 4.9, 11.4, 15.8, 0.3, 1), mz['koyu_gri'], M((NX, y, 0)), 20)
        # nozul çanı
        pr = [(0.0, 11.6), (5.0, 11.6), (5.35, 9.0), (5.9, 6.4), (6.35, 5.5), (5.6, 5.4), (4.8, 6.0), (4.4, 8.0), (0.0, 8.2)]
        K.donel(g, pr, mz['gri'], M((NX, y, 0)), 24, False, 0.4)
        K.donel(g, [(0.0, 5.6), (4.7, 5.6), (4.7, 6.6), (0.0, 6.8)], mz['pano'], M((NX, y, 0)), 20)


def alevler(K, mz):
    for g, sy in (('alev_s', 1), ('alev_d', -1)):
        pr = [(0.0, -6.6), (1.2, -5.0), (2.7, -3.0), (3.6, -1.2), (3.7, 0.0), (0.0, 0.2)]
        K.donel(g, pr, mz['alev'], M((NX, sy * NY, 6.2)), 18)


def lamba(K, mz):
    g = 'silah'
    K.kubbe(g, (0.6, 0, 45.8), (0, 0, 0), 3.6, 3.5, mz['cam'], 18, 6, 0.4)


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('jet', (0, 0, 0))
    govde(K, mz)
    nozullar(K, mz)
    alevler(K, mz)
    lamba(K, mz)

    pg, kg = K.nesneler('govde', 'govde_'), K.konturlar('govde', 'kontur_govde')
    pas, pad = K.nesneler('alev_s', 'alev_s_'), K.nesneler('alev_d', 'alev_d_')
    ps = K.nesneler('silah', 'silah_')

    es = bos('alev_s', (NX, NY, 6.2))
    ed = bos('alev_d', (NX, -NY, 6.2))
    si = bos('silah', (0.6, 0, 46.6))
    nu = bos('namlu_ucu', (0.6, 0, 49.6))
    il = bos('isik_lamba', (0.6, 0, 47.5))
    # köken: gövde ortası
    for o in list(bpy.data.objects):
        if o is not kok:
            o.location.z -= ZO
    ebeveyn(pg + kg + [il], kok)
    ebeveyn(pas, es)
    ebeveyn(pad, ed)
    ebeveyn(ps + [nu], si)
    ebeveyn([es, ed, si], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'jet')
