"""Hayalet Avcıları TR10: uçan halı (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR10.png'ye göre: neşeli, tombul oyuncak uçan halı.
Dalgalı (ön kalkık, ortada çukur) kalın yastıklı kırmızı kenar, altın sırma şerit (boru), altın dört köşe püskül, önde kıvrık (volütlü) altın lamba ve
camgöbeği alev damlası. Halı yüzeyi KİLİM DESENİ dokusu: paftanın 'ust' görünüşünden KIRPILAN desen (araclar/hali_doku_kes.py; çizim yok, yalnız kırpma)
halı üstüne UV ile 1:1 oturur; yan duvara paftanın 'arka' görünüşündeki baklava bordüründen kırpılan şerit döşenir. Atlas: araclar/blender/veri/hali-doku.jpg
(512x480 JPEG, GLB'ye gömülür). Kaynak betik; çıktı www/model/arac-hali.glb (<= 650 KB, <= 25.000 üçgen).

Çalıştırma (başsız): python3 hayalet-avcilari/araclar/hali_doku_kes.py && blender -b -P hayalet-avcilari/araclar/blender/arac_hali.py
Koordinat (Blender): önü (lamba) +X, sol +Y, yukarı +Z; boy ~63 (lamba ve püskül dahil), en ~43, yükseklik ~32 (alev dahil); köken kutu ortası.
Düğümler:
  hali                kök
    govde_*           kırmızı yastık kenar, altın borular ve püsküller, kilim yan duvarı (govde_hali), alt yüz + kontur_govde
    hali_yuzey        halı üst yüzeyi: 34x24 bölmeli ızgara (dokulu; oyun dalgalandırabilsin diye ayrı düğüm; UV 1:1 desen)
    silah             lamba (altın gövde, volütler, kap) + camgöbeği alev damlası; pivot lamba gövdesi; namlu_ucu = alev ucu
    isik_lamba        boş nesne (alev ışığı)
Doku: tek JPEG atlas (kilim deseni + bordür), tek malzeme 'hali'. Tekerlek yok (uçan araç).
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402
import arac_ortak as A  # noqa: E402
from arac_ortak import Kova, M, Z2X, yon_don, bos, ebeveyn, egri, daire  # noqa: E402

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-hali.glb')
DOKU = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'veri', 'hali-doku.jpg')

X0, X1, YH, RK = -28.4, 29.0, 21.4, 4.5          # dış dikdörtgen (yuvarlak köşeli)
PX0, PX1, PY = -24.6, 21.4, 17.4                  # desen dikdörtgeni
# S dalgası (paftanın yan görünüşü): önü kıvrık kalkık, ortada sığ çukur, arkada hafif tümsek, kuyruk alçak
DALGA = [(-29.0, 1.6), (-24.0, 2.4), (-16.0, 3.4), (-7.0, 1.6), (3.0, 0.0), (12.0, 1.4), (20.0, 4.6), (25.5, 7.6), (29.0, 9.4)]
LX, LY = 31.4, 0.0                                # lamba x, y


def top(x, y):
    return egri(DALGA, max(min(x, 29.0), -29.0)) + 1.6 * (y / YH) ** 2


LZ = top(29.0, 0.0) + 1.4


def malzemeler():
    hali = bpy.data.materials.new('hali')
    hali.use_nodes = True
    nt = hali.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.62
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(DOKU)
    tex.image.colorspace_settings.name = 'sRGB'
    tex.extension = 'REPEAT'
    nt.links.new(tex.outputs['Color'], p.inputs['Base Color'])
    return {
        'hali': hali,
        'kirmizi': O.malzeme('kirmizi', '#c0281c', 0.42),
        'kirmizi_koyu': O.malzeme('kirmizi_koyu', '#7a1810', 0.5),
        'altin': O.malzeme('altin', '#f2a91c', 0.3, 0.45),
        'alev': O.malzeme('alev', '#8aeefc', 0.15, 0.0, isik='#22d3ee', isik_guc=3.0, alfa=0.75),
    }


def cevre(x0, x1, yh, r, n):
    """Yuvarlak köşeli dikdörtgen çevresi (CCW, (x1, 0)'dan başlar), yay uzunluğuna göre eşit aralıklı n nokta."""
    r = max(min(r, yh - 0.1, (x1 - x0) / 2 - 0.1), 0.2)
    dens = []

    def doğru(a, b, k):
        for i in range(k):
            dens.append(a + (b - a) * (i / k))

    def yay(c, a0, a1, k):
        for i in range(k):
            t = math.radians(a0 + (a1 - a0) * i / k)
            dens.append(Vector((c[0] + r * math.cos(t), c[1] + r * math.sin(t))))
    V = lambda x, y: Vector((x, y))
    doğru(V(x1, 0), V(x1, yh - r), 30)
    yay((x1 - r, yh - r), 0, 90, 14)
    doğru(V(x1 - r, yh), V(x0 + r, yh), 60)
    yay((x0 + r, yh - r), 90, 180, 14)
    doğru(V(x0, yh - r), V(x0, -(yh - r)), 40)
    yay((x0 + r, -(yh - r)), 180, 270, 14)
    doğru(V(x0 + r, -yh), V(x1 - r, -yh), 60)
    yay((x1 - r, -(yh - r)), 270, 360, 14)
    doğru(V(x1, -(yh - r)), V(x1, 0), 30)
    dens.append(dens[0])
    L = [0.0]
    for i in range(1, len(dens)):
        L.append(L[-1] + (dens[i] - dens[i - 1]).length)
    toplam = L[-1]
    sonuc, j = [], 0
    for k in range(n):
        h = toplam * k / n
        while L[j + 1] < h:
            j += 1
        f = (h - L[j]) / max(L[j + 1] - L[j], 1e-9)
        sonuc.append(dens[j] + (dens[j + 1] - dens[j]) * f)
    return sonuc, toplam


def yol3(pts, dz, ek=0.0):
    return [Vector((p.x, p.y, top(p.x, p.y) + dz)) for p in pts]


def izgara_bm(f, x0, x1, y0, y1, nx, ny, ic=None, ters=False):
    bm = bmesh.new()
    V = {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            x = x0 + (x1 - x0) * i / nx
            y = y0 + (y1 - y0) * j / ny
            V[(i, j)] = bm.verts.new((x, y, f(x, y)))
    for i in range(nx):
        for j in range(ny):
            if ic is not None:
                cx = x0 + (x1 - x0) * (i + 0.5) / nx
                cy = y0 + (y1 - y0) * (j + 0.5) / ny
                if not ic(cx, cy):
                    continue
            q = [V[(i, j)], V[(i + 1, j)], V[(i + 1, j + 1)], V[(i, j + 1)]]
            bm.faces.new(list(reversed(q)) if ters else q)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    return bm


def ic_yuvarlak(inset):
    x0, x1, yh, r = X0 + inset, X1 - inset, YH - inset, max(RK - inset, 0.5)

    def f(x, y):
        dx = max(abs(x - (x0 + x1) / 2) - ((x1 - x0) / 2 - r), 0)
        dy = max(abs(y) - (yh - r), 0)
        return dx * dx + dy * dy <= r * r
    return f


def mesh_nesne(ad, verts, faces, uvs, m):
    me = bpy.data.meshes.new(ad)
    me.from_pydata(verts, [], faces)
    me.update()
    uvl = me.uv_layers.new(name='UV')
    k = 0
    for fc in faces:
        for _ in fc:
            uvl.data[k].uv = uvs[k]
            k += 1
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(m)
    o = bpy.data.objects.new(ad, me)
    bpy.context.collection.objects.link(o)
    return o


def yuzey_nesne(mz):
    """Desen ızgarası: 34x24 bölme; UV paftadan kırpılan desenle 1:1."""
    nx, ny = 34, 24
    verts, faces, uvs = [], [], []
    for i in range(nx + 1):
        for j in range(ny + 1):
            x = PX0 + (PX1 - PX0) * i / nx
            y = -PY + 2 * PY * j / ny
            verts.append((x, y, top(x, y) + 0.12))
    idx = lambda i, j: i * (ny + 1) + j
    for i in range(nx):
        for j in range(ny):
            q = (idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1))
            faces.append(q)
            for a in q:
                x, y, _ = verts[a]
                u = (PX1 - x) / (PX1 - PX0)                 # sol = ön (+X)
                s = (y + PY) / (2 * PY)                     # 0 = resmin üstü = -Y
                uvs.append((u, 1.0 - 0.7625 * s))
    return mesh_nesne('hali_yuzey', verts, faces, uvs, mz['hali'])


def duvar_nesne(mz):
    """Yan duvar: kilim bordürü (baklavalar) — çevre boyunca, atlasın alt şeridi."""
    n = 150
    pts, L = cevre(X0 + 0.4, X1 - 0.4, YH - 0.4, RK - 0.4, n)
    tekrar = max(round(L / 25.7), 1)
    z_ust, z_alt = -2.9, -9.1   # kalın yastık gövde: bordür bandı paftadaki gibi geniş
    verts, faces, uvs = [], [], []
    for i in range(n):
        p = pts[i]
        verts.append((p.x, p.y, top(p.x, p.y) + z_ust))
    for i in range(n):
        p = pts[i]
        verts.append((p.x, p.y, top(p.x, p.y) + z_alt))
    for i in range(n):
        i2 = (i + 1) % n
        faces.append((i, n + i, n + i2, i2))
        u0, u1 = tekrar * i / n, tekrar * (i + 1) / n
        uvs += [(u0, 0.205), (u0, 0.03), (u1, 0.03), (u1, 0.205)]
    return mesh_nesne('govde_hali', verts, faces, uvs, mz['hali'])


def tuy(K, g, mz, taban, yon, boy=7.4):
    """Altın püskül: topuz + halka + yivli (8 yiv) armut gövde. taban = topuzun merkezi; yon = sarkma yönü."""
    altin = mz['altin']
    q = yon_don(yon)
    K.kure(g, tuple(taban), 1.5, altin, (1, 1, 1), 10, 6, kontur=0.35)
    prof = [(0.0, 0.2), (1.2, 0.5), (2.0, 1.5), (2.8, 2.5), (4.4, 3.1), (6.0, 2.8), (7.4, 1.9), (8.2, 0.0)]
    prof = [(r, h * boy / 8.2) for h, r in prof]
    prof = [(h, r) for h, r in [(p[0], p[1]) for p in prof]]
    bm = bmesh.new()
    K_SEG, rings = 12, []
    for h, r in prof:
        halka = []
        for k in range(K_SEG):
            t = 2 * math.pi * k / K_SEG
            f = 1.0 + 0.11 * math.cos(8 * t) * min(1.0, h / 2.0)
            halka.append(bm.verts.new((r * f * math.cos(t), r * f * math.sin(t), h)))
        rings.append(halka)
    for i in range(len(rings) - 1):
        for k in range(K_SEG):
            k2 = (k + 1) % K_SEG
            bm.faces.new([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]])
    for ucs, ters in ((rings[0], True), (rings[-1], False)):
        bm.faces.new(list(reversed(ucs)) if ters else ucs)
    A.duzelt(bm)
    # eksen: +Z = sarkma yönü
    K.ekle(g, altin, bm, M(taban + Vector(yon).normalized() * 1.2, yon_don(yon)), 0.35)
    K.tor(g, tuple(taban + Vector(yon).normalized() * 1.5), q, 1.6, 0.55, altin, 10, 5)


def volut(K, g, m, merkez, sy, r0=3.4, tur=1.55, r1=0.7, n=34):
    """YZ düzleminde sarmal (volüt): altın boru."""
    pts = []
    for i in range(n + 1):
        t = i / n
        a = math.radians(230) + sy * 2 * math.pi * tur * t * -1
        r = r0 + (r1 - r0) * t
        pts.append(Vector((merkez[0], merkez[1] + r * math.cos(a) * 1.0 + sy * 0, merkez[2] + r * math.sin(a))))
    K.boru(g, pts, 0.68, m, 0, 8, ara=1)


def govde(K, mz):
    g = 'govde'
    kir, kirk, altin = mz['kirmizi'], mz['kirmizi_koyu'], mz['altin']
    # ---- üst: kırmızı dolgu (desenin altında, yuvarlatılmış kenara kadar), alt yüz
    K.ekle(g, kir, izgara_bm(lambda x, y: top(x, y) - 0.1, X0, X1, -YH, YH, 28, 20, ic_yuvarlak(1.5)))
    K.ekle(g, kirk, izgara_bm(lambda x, y: top(x, y) - 10.4, X0, X1, -YH, YH, 16, 12, ic_yuvarlak(1.5), ters=True))
    # ---- kırmızı yastık kenar (ön yüzde daha kalın) + altın borular
    n = 64
    pts, _ = cevre(X0 + 2.0, X1 - 2.0, YH - 2.0, RK - 2.0, n)
    olc = []
    for p in pts:
        f = min(max((p.x - 6.0) / 18.0, 0.0), 1.0)
        f = f * f * (3 - 2 * f)
        olc.append(1.0 + 0.5 * f)
    K.sweep(g, daire(2.0, 8), yol3(pts, -0.9), kir, olc, Vector((0, 0, 1)), True, 0.4)
    pts, _ = cevre(X0 + 1.1, X1 - 1.1, YH - 1.1, RK - 1.1, n)
    K.sweep(g, daire(1.1, 8), yol3(pts, -2.6), altin, None, Vector((0, 0, 1)), True, 0.3)
    pts, _ = cevre(X0 + 0.8, X1 - 0.8, YH - 0.8, RK - 0.8, n)
    K.sweep(g, daire(0.8, 6), yol3(pts, -9.3), altin, None, Vector((0, 0, 1)), True)
    pts, _ = cevre(X0 + 0.9, X1 - 0.9, YH - 0.9, RK - 0.9, n)
    K.sweep(g, daire(1.25, 6), yol3(pts, -10.4), kirk, None, Vector((0, 0, 1)), True, 0.35)
    # desen çerçevesi (altın sırma şerit)
    pts, _ = cevre(PX0 - 0.5, PX1 + 0.5, PY + 0.5, 2.0, 56)
    K.sweep(g, daire(0.7, 6), yol3(pts, 0.25), altin, None, Vector((0, 0, 1)), True)
    # ---- dört köşe püskül (aşağı ve dışa sarkar)
    for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        cx = (X1 - RK) if sx > 0 else (X0 + RK)
        cy = sy * (YH - RK)
        px, py = cx + sx * RK * 0.72, cy + sy * RK * 0.72
        taban = Vector((px, py, top(px, py) - 1.6))
        tuy(K, g, mz, taban, Vector((sx * 0.22, sy * 0.22, -0.97)))


def lamba(K, mz):
    g = 'silah'
    altin = mz['altin']
    lx, ly, lz = LX, LY, LZ
    K.kure(g, (lx, ly, lz), 1.0, altin, (4.6, 5.3, 4.0), 20, 12, kontur=0.4)
    K.tor(g, (lx, ly, lz - 2.6), (0, 0, 0), 3.7, 0.9, altin, 20, 6)
    K.donel(g, [(0.0, lz + 2.8), (2.0, lz + 2.9), (2.1, lz + 4.4), (3.0, lz + 4.8), (3.3, lz + 6.2), (2.6, lz + 6.5), (0.0, lz + 6.4)], altin, M((lx, ly, 0)), 18, False, 0.3)
    # emzik (öne ve yukarı)
    K.donel(g, [(0.0, 5.6), (1.0, 3.6), (1.7, 1.8), (2.2, 0.0), (0.0, -0.6)], altin, M((lx + 3.6, ly, lz + 1.0), Euler((0, math.radians(62), 0), 'XYZ').to_quaternion()), 12)
    # volütler (iki yan)
    volut(K, g, altin, (lx - 1.0, ly + 8.2, lz - 0.6), 1)
    volut(K, g, altin, (lx - 1.0, ly - 8.2, lz - 0.6), -1)
    for sy in (1, -1):
        K.boru(g, [(lx - 1.0, sy * 5.0, lz - 0.2), (lx - 1.0, sy * 7.4, lz - 0.6)], 0.7, altin, 0, 8, uc='duz')
    # alev damlası
    pr = [(0.0, 0.0), (1.3, 0.4), (2.0, 1.8), (1.7, 3.3), (0.9, 4.6), (0.0, 6.2)]
    K.donel(g, pr, mz['alev'], M((lx, ly, lz + 6.4)), 16)


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('hali', (0, 0, 0))
    govde(K, mz)
    lamba(K, mz)
    pg, kg = K.nesneler('govde', 'govde_'), K.konturlar('govde', 'kontur_govde')
    ps = K.nesneler('silah', 'silah_')
    yuz = yuzey_nesne(mz)
    duvar = duvar_nesne(mz)
    si = bos('silah', (LX, LY, LZ))
    nu = bos('namlu_ucu', (LX, LY, LZ + 6.4 + 6.2))
    il = bos('isik_lamba', (LX, LY, LZ + 6.4 + 3.5))
    # köken: kutu ortası (yüksekte)
    bpy.context.view_layer.update()
    zs = []
    for o in bpy.data.objects:
        if o.type == 'MESH':
            for v in o.data.vertices:
                zs.append((o.matrix_world @ v.co).z)
    zo = (min(zs) + max(zs)) / 2
    for o in list(bpy.data.objects):
        if o is not kok:
            o.location.z -= zo
    ebeveyn(pg + kg + [duvar, yuz, il], kok)
    ebeveyn(ps + [nu], si)
    ebeveyn([si], kok)
    print(f'z aralığı {min(zs) - zo:.1f} .. {max(zs) - zo:.1f}')
    return kok


kur()
A.disa_aktar_doku(CIKTI, 'hali')
