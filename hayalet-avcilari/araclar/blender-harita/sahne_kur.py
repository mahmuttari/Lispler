# BH1/BH2: map_layout.json dosyasından Blender sahnesi kurar (Region_01..07 = bütün Türkiye).
# blender -b --python sahne_kur.py -- --layout map_layout.json --meshy <klasör> --cikis <klasör>
# Deterministik: rastgelelik yok.
import argparse
import json
import math
import os
import sys
import traceback
import zlib

import bmesh
import bpy
from mathutils import Matrix, Vector

TAS, CINI, AHSAP, METAL = 'MAT_Tas_Bej', 'MAT_Cini_Mavi', 'MAT_Ahsap', 'MAT_Metal_Koyu'
BITKI, TOPRAK, SU = 'MAT_Bitki_Yesil', 'MAT_Zemin_Toprak', 'MAT_Su'
MATERYAL = {TAS: ((0.78, 0.70, 0.55), 0.85), CINI: ((0.25, 0.45, 0.60), 0.85),
            AHSAP: ((0.45, 0.30, 0.18), 0.85), METAL: ((0.15, 0.15, 0.17), 0.85),
            BITKI: ((0.25, 0.42, 0.20), 0.85), TOPRAK: ((0.35, 0.30, 0.22), 0.85),
            SU: ((0.15, 0.45, 0.75), 0.3)}
SAMAN = 'MAT_Saman'
LALE_K, LALE_S, LALE_P = 'MAT_Lale_Kirmizi', 'MAT_Lale_Sari', 'MAT_Lale_Pembe'
MATERYAL.update({SAMAN: ((0.78, 0.66, 0.32), 0.85), LALE_K: ((0.75, 0.10, 0.10), 0.85),
                 LALE_S: ((0.90, 0.75, 0.15), 0.85), LALE_P: ((0.90, 0.45, 0.60), 0.85)})
BIZIM_ONEK = ('REF_', 'CAM_', 'SUN_', 'MOD_', 'PROP_', 'LM_', 'ENV_', 'COL_')
ONBELLEK = {}  # mesh adı -> paylaşımlı mesh verisi


def argumanlar():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('--layout', required=True)
    p.add_argument('--meshy', default='')
    p.add_argument('--kutuphane', default='')
    p.add_argument('--cikis', required=True)
    # Duvar kiti: <kit>/<tema>/<ad>.glb (duvar_kiti.py)
    p.add_argument('--kit', default='')
    p.add_argument('--bolge-tema', dest='bolge_tema',
                   default='1:kum_cini,2:beyaz_mermer,3:kerpic,4:gri_granit,5:boyali_beyaz,6:orman_tasi,7:bazalt')
    # Kart görselleri için kök (varsayılan: betiğin iki üst klasörü = hayalet-avcilari/)
    betik = os.path.abspath(globals().get('__file__', os.path.join(os.getcwd(), 'sahne_kur.py')))
    p.add_argument('--kok', default=os.path.normpath(os.path.join(os.path.dirname(betik), '..', '..')))
    return p.parse_args(arg)


# ---------- temizlik / koleksiyon ----------
def obje_sil(o):
    bpy.data.objects.remove(o, do_unlink=True)


def kol_sil(k):
    for c in list(k.children):
        kol_sil(c)
    for o in list(k.objects):
        obje_sil(o)
    bpy.data.collections.remove(k)


def artiklari_temizle():
    for veri in (bpy.data.meshes, bpy.data.materials, bpy.data.images,
                 bpy.data.cameras, bpy.data.lights):
        for d in list(veri):
            if d.users == 0:
                veri.remove(d)


def fabrika_temizle():
    for ad in ('Cube', 'Light', 'Camera'):
        o = bpy.data.objects.get(ad)
        if o is not None:
            obje_sil(o)


def koleksiyon(ad, ust):
    k = bpy.data.collections.get(ad)
    if k is None:
        k = bpy.data.collections.new(ad)
    if ust.children.get(ad) is None:
        ust.children.link(k)
    return k


def katman_bul(lc, ad):
    if lc.collection.name == ad:
        return lc
    for c in lc.children:
        s = katman_bul(c, ad)
        if s is not None:
            return s
    return None


def obje(ad, data, kol):
    eski = bpy.data.objects.get(ad)
    if eski is not None:
        obje_sil(eski)
    o = bpy.data.objects.new(ad, data)
    kol.objects.link(o)
    return o


def yerlestir(o, e):
    o.location = (float(e['X']), float(e['Y']), 0.0)
    o.rotation_euler = (0.0, 0.0, math.radians(float(e.get('rot', 0))))


# ---------- materyal ----------
def principled_ayarla(bsdf, renk=None, purluluk=0.85):
    if renk is not None:
        bsdf.inputs['Base Color'].default_value = (renk[0], renk[1], renk[2], 1.0)
    bsdf.inputs['Roughness'].default_value = purluluk
    bsdf.inputs['Metallic'].default_value = 0.0
    for ad in ('Specular IOR Level', 'Specular'):
        if ad in bsdf.inputs:
            bsdf.inputs[ad].default_value = 0.2
            break


def materyal(ad):
    m = bpy.data.materials.get(ad) or bpy.data.materials.new(ad)
    try:
        m.use_nodes = True
    except Exception:
        pass
    renk, pur = MATERYAL[ad]
    m.diffuse_color = (renk[0], renk[1], renk[2], 1.0)
    if m.node_tree is not None:
        agac = m.node_tree
        bsdf = next((n for n in agac.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf is None:
            bsdf = agac.nodes.new('ShaderNodeBsdfPrincipled')
            cik = next((n for n in agac.nodes if n.type == 'OUTPUT_MATERIAL'), None)
            if cik is None:
                cik = agac.nodes.new('ShaderNodeOutputMaterial')
            agac.links.new(bsdf.outputs['BSDF'], cik.inputs['Surface'])
        principled_ayarla(bsdf, renk, pur)
    return m


# ---------- bmesh yardımcıları ----------
def yeni_mesh(ad):
    eski = bpy.data.meshes.get(ad)
    if eski is not None:
        bpy.data.meshes.remove(eski, do_unlink=True)
    return bpy.data.meshes.new(ad)


def mesh_yaz(bm, ad, matlar, duz=False):
    if duz:
        # Açık yüzey: normaller yukarı
        bm.normal_update()
        for f in bm.faces:
            if f.normal.z < 0:
                f.normal_flip()
    else:
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    me = yeni_mesh(ad)
    bm.to_mesh(me)
    bm.free()
    for m in matlar:
        me.materials.append(materyal(m))
    me.update()
    return me


def alt_merkez(bm, z=True):
    # Origin: bbox alt-merkez
    vs = [v.co for v in bm.verts]
    mn = [min(v[i] for v in vs) for i in range(3)]
    mx = [max(v[i] for v in vs) for i in range(3)]
    t = Vector((-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2] if z else 0.0))
    bmesh.ops.translate(bm, verts=list(bm.verts), vec=t)


def alt_merkez_mesh(me):
    vs = [v.co for v in me.vertices]
    mn = [min(v[i] for v in vs) for i in range(3)]
    mx = [max(v[i] for v in vs) for i in range(3)]
    me.transform(Matrix.Translation(Vector((-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]))))
    me.update()


def kutu(bm, x0, x1, y0, y1, z0, z1, mat=0):
    v = [bm.verts.new((x, y, z)) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
        bm.faces.new([v[i] for i in f]).material_index = mat


def tup(bm, cx, cy, z0, z1, r1, r2, n, katman, mat=0):
    # n kenarlı, katmanlı silindir/koni
    hal = []
    for k in range(katman + 1):
        t = k / katman
        r = r1 + (r2 - r1) * t
        z = z0 + (z1 - z0) * t
        hal.append([bm.verts.new((cx + r * math.cos(2 * math.pi * i / n),
                                  cy + r * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    for a, b in zip(hal, hal[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i])).material_index = mat
    bm.faces.new(hal[0][::-1]).material_index = mat
    bm.faces.new(hal[-1]).material_index = mat


def kubbe(bm, cx, cy, z0, r, h, n=8, halka=4, mat=0):
    # 8 kenarlı yarım küre başlık
    hal = []
    for k in range(halka):
        fi = (math.pi / 2) * k / halka
        rr = r * math.cos(fi)
        z = z0 + h * math.sin(fi)
        hal.append([bm.verts.new((cx + rr * math.cos(2 * math.pi * i / n),
                                  cy + rr * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    tepe = bm.verts.new((cx, cy, z0 + h))
    for a, b in zip(hal, hal[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i])).material_index = mat
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((hal[-1][i], hal[-1][j], tepe)).material_index = mat
    bm.faces.new(hal[0][::-1]).material_index = mat


def ikosfer(bm, merkez, r, bol, mat=0):
    s = bmesh.ops.create_icosphere(bm, subdivisions=bol, radius=r,
                                   matrix=Matrix.Translation(Vector(merkez)))
    vs = s['verts']
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat
    return vs


def dikdortgen_profil(w, z0, z1, nw, nz):
    p = []
    for i in range(nw):
        p.append((-w / 2 + w * i / nw, z0))
    for i in range(nz):
        p.append((w / 2, z0 + (z1 - z0) * i / nz))
    for i in range(nw):
        p.append((w / 2 - w * i / nw, z1))
    for i in range(nz):
        p.append((-w / 2, z1 - (z1 - z0) * i / nz))
    return p


def supur(bm, yol, profil, mat=0):
    # Profil (s, z) yol boyunca süpürülür; uçlar kapalı
    hal = []
    for k, (m, sag) in enumerate(yol):
        pr = profil(k) if callable(profil) else profil
        hal.append([bm.verts.new((m[0] + sag[0] * s, m[1] + sag[1] * s, z)) for s, z in pr])
    n = len(hal[0])
    for a, b in zip(hal, hal[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i])).material_index = mat
    bm.faces.new(hal[0]).material_index = mat
    bm.faces.new(hal[-1][::-1]).material_index = mat


def duz_yol(boy, n):
    return [((-boy / 2 + boy * k / n, 0.0), (0.0, 1.0)) for k in range(n + 1)]


def yay_yol(boy, n=8):
    # 30 derecelik yay, yay uzunluğu = boy
    R = boy / math.radians(30)
    yol = []
    for k in range(n + 1):
        a = math.radians(-15 + 30 * k / n)
        yol.append(((R * math.sin(a), R * math.cos(a) - R), (math.sin(a), math.cos(a))))
    return yol


# ---------- şablonlar ----------
def duvar_al(ad, boy, yuk):
    boy = max(0.2, round(float(boy), 1))
    adi = ad if ad == 'MOD_Gate_Post' else '{}_L{:.1f}'.format(ad, boy)
    if adi in ONBELLEK:
        return ONBELLEK[adi]
    bm = bmesh.new()
    if ad == 'MOD_Gate_Post':
        supur(bm, duz_yol(0.6, 8), dikdortgen_profil(0.6, 0.0, yuk - 0.4, 3, 12), 0)
        kubbe(bm, 0, 0, yuk - 0.4, 0.3, 0.4, mat=1)
    elif ad == 'MOD_Wall_End':
        supur(bm, duz_yol(boy, 12), dikdortgen_profil(0.35, 0.0, yuk - 0.2, 2, 8), 0)
        kubbe(bm, 0, 0, yuk - 0.2, 0.2, 0.2, mat=1)
    else:
        if ad == 'MOD_Wall_Curve':
            yol = yay_yol(boy, 8)
        else:
            yol = duz_yol(boy, max(8, min(22, int(round(boy / 0.2)))))
        supur(bm, yol, dikdortgen_profil(0.35, 0.0, yuk - 0.12, 2, 8), 0)
        supur(bm, yol, dikdortgen_profil(0.45, yuk - 0.12, yuk, 4, 2), 1)
    alt_merkez(bm)
    me = mesh_yaz(bm, adi, [TAS, CINI])
    ONBELLEK[adi] = me
    return me


def tema_ayristir(metin):
    # "1:kum_cini,2:beyaz_mermer" -> {1: 'kum_cini', 2: 'beyaz_mermer'}
    tema = {}
    for parca in (metin or '').split(','):
        if ':' in parca:
            k, v = parca.split(':', 1)
            tema[int(k.strip())] = v.strip()
    return tema


def kit_mesh(kit, tema, parca):
    # Kit GLB'si bir kez yüklenir; mesh önbellekte, malzemeler GLB'den
    anahtar = 'KIT_{}_{}'.format(tema, parca)
    if anahtar in ONBELLEK:
        return ONBELLEK[anahtar]
    yol = os.path.join(kit, tema, parca + '.glb')
    if not os.path.isfile(yol):
        raise RuntimeError('kit parçası yok: ' + yol)
    once = set(o.name for o in bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=yol)
    yeni = [o for o in bpy.data.objects if o.name not in once]
    vl = bpy.context.view_layer
    vl.update()
    meshler = [o for o in yeni if o.type == 'MESH']
    if not meshler:
        raise RuntimeError(yol + ': mesh yok')
    for o in meshler:
        if o.parent is not None:
            mw = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = mw
    for o in yeni:
        if o.type != 'MESH':
            obje_sil(o)
    for o in vl.objects:
        try:
            o.select_set(False)
        except Exception:
            pass
    for o in meshler:
        if o.data.users > 1:
            o.data = o.data.copy()
        o.select_set(True)
    vl.objects.active = meshler[0]
    if len(meshler) > 1:
        bpy.ops.object.join()
    obj = vl.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = obj.data
    # Orijin alt orta korunur; yalnız taban Z=0'a oturtulur
    zmin = min(v.co.z for v in me.vertices)
    if abs(zmin) > 1e-6:
        me.transform(Matrix.Translation(Vector((0.0, 0.0, -zmin))))
    me.update()
    obje_sil(obj)
    me.name = '{}_{}'.format(parca, tema)
    ONBELLEK[anahtar] = me
    return me


def kit_olcekli(kit, tema, parca, sx, sy, sz):
    # Ölçek mesh verisine işlenir (obje ölçeği 1); türev de önbellekte
    sx, sy, sz = round(sx, 2), round(sy, 2), round(sz, 2)
    ham = kit_mesh(kit, tema, parca)
    if abs(sx - 1.0) < 1e-6 and abs(sy - 1.0) < 1e-6 and abs(sz - 1.0) < 1e-6:
        return ham
    anahtar = 'KIT_{}_{}_{:.2f}x{:.2f}x{:.2f}'.format(tema, parca, sx, sy, sz)
    if anahtar in ONBELLEK:
        return ONBELLEK[anahtar]
    me = ham.copy()
    me.transform(Matrix.Diagonal(Vector((sx, sy, sz, 1.0))))
    me.update()
    me.name = '{}_{}_{:.2f}x{:.2f}x{:.2f}'.format(parca, tema, sx, sy, sz)
    ONBELLEK[anahtar] = me
    return me


def kit_duvar(kit, tema, ad, d):
    # [(parça adı, mesh, öğe X ekseni boyunca öteleme)]; tanınmayan öğe için None
    boy = max(0.2, round(float(d.get('boy_m', 1.0)), 1))
    if ad == 'MOD_Wall_Straight':
        parcalar, kalan = [], boy
        for p in (4, 2, 1):
            while kalan >= p - 1e-6:
                parcalar.append([p, 1.0])
                kalan -= p
        if not parcalar:
            parcalar = [[1, min(1.5, max(0.5, boy))]]
        elif kalan > 1e-3:
            son = parcalar[-1]
            son[1] = min(1.5, (son[0] + kalan) / son[0])
        toplam = sum(p * s for p, s in parcalar)
        x, sonuc = -toplam / 2, []
        for p, s in parcalar:
            parca = 'MOD_Wall_Straight_{}m'.format(p)
            w = p * s
            sonuc.append((parca, kit_olcekli(kit, tema, parca, s, 1.0, 1.0), x + w / 2))
            x += w
        return sonuc
    if ad == 'MOD_Wall_Short':
        return [('MOD_Wall_Straight_1m', kit_olcekli(kit, tema, 'MOD_Wall_Straight_1m', boy, 1.0, 1.0), 0.0)]
    if ad == 'MOD_Wall_Curve':
        parca = 'MOD_Wall_Curve90_r2'
        ham = kit_mesh(kit, tema, parca)
        xs = [v.co.x for v in ham.vertices]
        ys = [v.co.y for v in ham.vertices]
        olcu = max(max(xs) - min(xs), max(ys) - min(ys))
        k = round(round((boy / olcu if olcu > 1e-6 else 1.0) / 0.05) * 0.05, 2)
        k = max(0.05, k)
        return [(parca, kit_olcekli(kit, tema, parca, k, k, k), 0.0)]
    if ad == 'MOD_Wall_End':
        return [('MOD_Wall_End', kit_mesh(kit, tema, 'MOD_Wall_End'), 0.0)]
    if ad == 'MOD_Gate_Post':
        return [('MOD_Pillar', kit_mesh(kit, tema, 'MOD_Pillar'), 0.0)]
    return None


def kenney_kopru(boy, en):
    # Kütüphane köprüsü (Meshy ahşap köprü; oyundaki köprü çiziminden): uzun ekseni X'e çevrilir,
    # boy x en'e gerilir, yükseklik en ile orantılı; X boyunca yürünür
    adi = 'MOD_Bridge_Main_K{:.1f}x{:.1f}'.format(boy, en)
    if adi in ONBELLEK:
        return ONBELLEK[adi]
    k = 'MOD_Bridge_Full'
    if k + '_ham' not in ONBELLEK:
        g = glb_temizle(KUTUPHANE[k]['glb'], k + '_gec', float(KUTUPHANE[k]['yukseklik_m']),
                        ust=KOPRU_UST, hedef_ucgen=KOPRU_HEDEF, doku=KOPRU_DOKU, renk=KUTUPHANE[k].get('renk'))
        me = g.data
        obje_sil(g)
        me.name = k + '_ham'
        ONBELLEK[k + '_ham'] = me
    ham = ONBELLEK[k + '_ham']
    bm = bmesh.new()
    bm.from_mesh(ham)
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    gx, gy, gz = max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)
    if gy > gx:
        bmesh.ops.rotate(bm, verts=list(bm.verts), cent=(0, 0, 0),
                         matrix=Matrix.Rotation(math.pi / 2, 3, 'Z'))
        gx, gy = gy, gx
    sy = en / gy
    bmesh.ops.scale(bm, vec=(boy / gx, sy, sy), verts=list(bm.verts))
    me = bpy.data.meshes.new(adi)
    bm.to_mesh(me)
    bm.free()
    for m in ham.materials:
        me.materials.append(m)
    alt_merkez_mesh(me)
    ONBELLEK[adi] = me
    return me


def kopru_al(boy, en):
    boy, en = round(float(boy), 1), round(float(en), 1)
    if 'MOD_Bridge_Full' in KUTUPHANE:
        return kenney_kopru(boy, en)
    adi = 'MOD_Bridge_Main_{:.1f}x{:.1f}'.format(boy, en)
    if adi in ONBELLEK:
        return ONBELLEK[adi]
    bm = bmesh.new()
    n = 12
    yol = duz_yol(boy, n)  # boy X boyunca, en Y boyunca
    supur(bm, yol, dikdortgen_profil(en, -0.3, 0.0, 4, 1), 0)  # tabliye, üst Z=0
    for s in (-1, 1):
        yr = s * (en / 2 - 0.075)
        supur(bm, [((m[0], yr), sag) for m, sag in yol],
              dikdortgen_profil(0.15, 0.0, 0.6, 1, 2), 0)  # korkuluk

    def kemer(k):
        # Uçlarda Z=-0.6, ortada basık
        return dikdortgen_profil(en * 0.9, -0.6 + 0.25 * math.sin(math.pi * k / n), -0.3, 4, 1)
    supur(bm, yol, kemer, 0)
    alt_merkez(bm, z=False)
    me = mesh_yaz(bm, adi, [TAS])
    ONBELLEK[adi] = me
    return me


def bank(bm):
    for i in range(6):
        y = -0.2 + i * 0.07
        kutu(bm, -0.8, 0.8, y, y + 0.06, 0.42, 0.46, 0)
    for i in range(4):
        kutu(bm, -0.8, 0.8, 0.2, 0.23, 0.55 + i * 0.1, 0.62 + i * 0.1, 0)
    for x in (-0.7, 0.7):
        for y in (-0.18, 0.18):
            kutu(bm, x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0.0, 0.42, 1)
    for x in (-0.84, 0.8):
        kutu(bm, x, x + 0.04, -0.2, 0.2, 0.62, 0.66, 1)
    for x in (-0.7, 0.7):
        kutu(bm, x - 0.03, x + 0.03, 0.23, 0.27, 0.42, 0.95, 1)


def fener(bm):
    tup(bm, 0, 0, 0.0, 0.2, 0.12, 0.1, 6, 1, 0)
    tup(bm, 0, 0, 0.0, 2.6, 0.06, 0.05, 6, 16, 0)
    kutu(bm, -0.12, 0.12, -0.12, 0.12, 2.6, 2.9, 1)
    tup(bm, 0, 0, 2.9, 3.05, 0.2, 0.02, 4, 1, 0)


def saksi(bm):
    tup(bm, 0, 0, 0.0, 0.5, 0.35, 0.4, 8, 4, 0)
    ikosfer(bm, (0, 0, 0.7), 0.35, 3, 1)


def kaya(bm):
    vs = ikosfer(bm, (0, 0, 0), 0.4, 3, 0)
    for i, v in enumerate(vs):
        # crc32 tabanlı deterministik öteleme
        h = zlib.crc32(('PROP_Rock:' + str(i)).encode('utf-8'))
        k = 0.85 + (h % 1000) / 1000 * 0.3
        v.co = Vector((v.co.x * k, v.co.y * k, v.co.z * k * 0.6))


def cali(bm):
    ikosfer(bm, (0, 0, 0.4), 0.45, 3, 0)
    ikosfer(bm, (0.3, 0.1, 0.3), 0.3, 2, 0)


def doner(bm, cx, cy, zr, n, mat=0):
    # (z, r) listesiyle döner yüzey, uçlar kapalı
    hal = [[bm.verts.new((cx + r * math.cos(2 * math.pi * i / n),
                          cy + r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] for z, r in zr]
    for a, b in zip(hal, hal[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i])).material_index = mat
    bm.faces.new(hal[0][::-1]).material_index = mat
    bm.faces.new(hal[-1]).material_index = mat


def sandik(bm):
    kutu(bm, -0.28, 0.28, -0.28, 0.28, 0.0, 0.58, 0)
    for x in (-0.3, 0.26):
        for y in (-0.3, 0.26):
            kutu(bm, x, x + 0.04, y, y + 0.04, 0.0, 0.6, 0)
    # Kenar çıtaları
    for z in (0.0, 0.28, 0.56):
        kutu(bm, -0.3, 0.3, -0.3, -0.26, z, z + 0.04, 0)
        kutu(bm, -0.3, 0.3, 0.26, 0.3, z, z + 0.04, 0)
        kutu(bm, -0.3, -0.26, -0.26, 0.26, z, z + 0.04, 0)
        kutu(bm, 0.26, 0.3, -0.26, 0.26, z, z + 0.04, 0)


def fici(bm):
    # Ortası şişkin gövde + 2 metal çember
    doner(bm, 0, 0, [(0.8 * k / 8, 0.26 + 0.05 * math.sin(math.pi * k / 8)) for k in range(9)], 12, 0)
    for zc in (0.16, 0.64):
        r = 0.26 + 0.05 * math.sin(math.pi * zc / 0.8) + 0.012
        tup(bm, 0, 0, zc - 0.03, zc + 0.03, r, r, 12, 1, 1)


def saman(bm):
    supur(bm, duz_yol(0.9, 8), dikdortgen_profil(0.6, 0.0, 0.5, 4, 4), 0)


def lale_yatagi(bm):
    # Alçak taş halka: 10 küçük kutu
    for i in range(10):
        bas = len(bm.verts)
        kutu(bm, 0.74, 0.94, -0.2, 0.2, 0.0, 0.15, 0)
        bm.verts.ensure_lookup_table()
        vs = [bm.verts[j] for j in range(bas, len(bm.verts))]
        bmesh.ops.rotate(bm, verts=vs, cent=(0.0, 0.0, 0.0),
                         matrix=Matrix.Rotation(2 * math.pi * i / 10, 3, 'Z'))
    tup(bm, 0, 0, 0.0, 0.1, 0.74, 0.74, 12, 1, 1)
    # 12 lale: sap + renkli çiçek (kırmızı/sarı/pembe sırayla)
    for i in range(12):
        if i < 4:
            r, a = 0.3, math.radians(45 + 90 * i)
        else:
            r, a = 0.58, math.radians(45 * (i - 4))
        x, y = r * math.cos(a), r * math.sin(a)
        tup(bm, x, y, 0.1, 0.42, 0.015, 0.015, 4, 1, 2)
        ikosfer(bm, (x, y, 0.46), 0.06, 1, 3 + i % 3)


def korkuluk(bm):
    for x in (-0.96, 0.0, 0.96):
        kutu(bm, x - 0.04, x + 0.04, -0.04, 0.04, 0.0, 0.9, 0)
    for z in (0.42, 0.82):
        supur(bm, duz_yol(2.0, 8), dikdortgen_profil(0.06, z, z + 0.08, 2, 2), 0)


PROP_YAPICI = {'PROP_Bench': (bank, [AHSAP, METAL]), 'PROP_LampPost': (fener, [METAL, CINI]),
               'PROP_Planter': (saksi, [TAS, BITKI]), 'PROP_Rock': (kaya, [TAS]),
               'PROP_Bush': (cali, [BITKI]), 'PROP_Crate': (sandik, [AHSAP]),
               'PROP_Barrel': (fici, [AHSAP, METAL]), 'PROP_HayBale': (saman, [SAMAN]),
               'PROP_TulipBed': (lale_yatagi, [TAS, TOPRAK, BITKI, LALE_K, LALE_S, LALE_P]),
               'PROP_Railing': (korkuluk, [AHSAP])}


def prop_al(ad, olcek):
    o = max(0.05, round(round(float(olcek) / 0.05) * 0.05, 2))
    kut = KUTUPHANE.get(ad)
    yapici = PROP_YAPICI.get(ad)
    taban = ad if (yapici or kut) else ad + '_YT'
    adi = taban if o == 1.0 else '{}_s{:.2f}'.format(taban, o)
    if adi not in ONBELLEK and kut:
        g = glb_temizle(kut['glb'], adi + '_gec', float(kut['yukseklik_m']) * o, ust=PROP_UST, hedef_ucgen=PROP_HEDEF, doku=PROP_DOKU,
                        renk=kut.get('renk'))
        me = g.data
        obje_sil(g)
        me.name = adi
        ONBELLEK[adi] = me
    if adi not in ONBELLEK:
        bm = bmesh.new()
        if yapici:
            yapici[0](bm)
            matlar = yapici[1]
        else:
            kutu(bm, -0.3, 0.3, -0.3, 0.3, 0.0, 0.6, 0)
            matlar = [TAS]
        if o != 1.0:
            # Ölçek mesh verisine işlenir, obje ölçeği (1,1,1)
            bmesh.ops.scale(bm, vec=(o, o, o), verts=list(bm.verts))
        alt_merkez(bm)
        ONBELLEK[adi] = mesh_yaz(bm, adi, matlar)
    return taban, ONBELLEK[adi]


# ---------- arazi ----------
def nehir_uzaklik(p, P, G):
    if len(P) == 1:
        return (p - P[0]).length, G[0]
    en_d, en_w = float('inf'), 0.0
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]
        ab = b - a
        l2 = ab.length_squared
        t = 0.0 if l2 == 0 else max(0.0, min(1.0, (p - a).dot(ab) / l2))
        d = (p - (a + ab * t)).length
        if d < en_d:
            en_d, en_w = d, G[i] + (G[i + 1] - G[i]) * t
    return en_d, en_w


def dere_hazirla(nehirler):
    # Her dere: nokta, genişlik, yatak ve hızlı eleme kutusu
    D = []
    for n in nehirler:
        P = [Vector((p[0], p[1])) for p in n.get('nokta', [])]
        G = [float(g) for g in n.get('genislik_m', [])]
        if not P or len(G) != len(P):
            continue
        pay = max(G) / 2 + 0.6
        D.append((P, G, float(n.get('yatak_z', -0.4)),
                  min(q.x for q in P) - pay, max(q.x for q in P) + pay,
                  min(q.y for q in P) - pay, max(q.y for q in P) + pay))
    return D


def zemin_z(p, dereler, goller=()):
    # Bütün dereler ve göller; en derin z kazanır
    z = 0.0
    for P, G, yatak, kx0, kx1, ky0, ky1 in dereler:
        if not (kx0 <= p.x <= kx1 and ky0 <= p.y <= ky1):
            continue
        d, w = nehir_uzaklik(p, P, G)
        yari = w / 2
        if d < yari:
            z = min(z, yatak)
        elif d < yari + 0.6:
            z = min(z, yatak * (1 - (d - yari) / 0.6))
    for g in goller:
        ax = max(0.05, float(g.get('en_m', 0)) / 2)
        ay = max(0.05, float(g.get('boy_m', 0)) / 2)
        q = math.hypot((p.x - float(g['X'])) / ax, (p.y - float(g['Y'])) / ay)
        if q < 1.0:
            z = min(z, -0.35)
        elif q < 1.25:
            z = min(z, -0.35 * (1 - (q - 1.0) / 0.25))
    return z


def zemin_mesh(z, dereler, goller=(), ad='ENV_Ground_R01'):
    x0, x1, y0, y1 = float(z['x0']), float(z['x1']), float(z['y0']), float(z['y1'])
    nx = max(1, int(round((x1 - x0) / 0.5)))
    ny = max(1, int(round((y1 - y0) / 0.5)))
    bm = bmesh.new()
    sat = []
    for j in range(ny + 1):
        # Uç köşeler tam sınırda: komşu dilimle dikiş olmaz
        y = y0 + (y1 - y0) * j / ny if j < ny else y1
        sira = []
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx if i < nx else x1
            sira.append(bm.verts.new((x, y, zemin_z(Vector((x, y)), dereler, goller))))
        sat.append(sira)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((sat[j][i], sat[j][i + 1], sat[j + 1][i + 1], sat[j + 1][i]))
    return mesh_yaz(bm, ad, [TOPRAK], duz=True)


def gol_mesh(g, ad):
    # Elips su yüzeyi, 24 kenar
    ax = float(g.get('en_m', 0)) / 2 + 0.15
    ay = float(g.get('boy_m', 0)) / 2 + 0.15
    cx, cy = float(g['X']), float(g['Y'])
    bm = bmesh.new()
    vs = [bm.verts.new((cx + ax * math.cos(2 * math.pi * i / 24),
                        cy + ay * math.sin(2 * math.pi * i / 24), -0.12)) for i in range(24)]
    bm.faces.new(vs)
    return mesh_yaz(bm, ad, [SU], duz=True)


def halka(bm, r_ic, r_dis, z0, z1, n, mat=0):
    # İçi boş halka duvar
    v = [[bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z))
          for i in range(n)] for r, z in ((r_dis, z0), (r_dis, z1), (r_ic, z1), (r_ic, z0))]
    for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((v[a][i], v[a][j], v[b][j], v[b][i])).material_index = mat


def arena_al(cap):
    cap = max(1.0, round(float(cap), 1))
    adi = 'ENV_Arena_{:.1f}'.format(cap)
    if adi in ONBELLEK:
        return ONBELLEK[adi]
    bm = bmesh.new()
    tup(bm, 0, 0, 0.0, 0.08, cap / 2, cap / 2, 32, 1, 0)
    halka(bm, max(0.1, cap / 2 - 0.4), cap / 2, 0.0, 0.4, 32, 0)
    alt_merkez(bm)
    me = mesh_yaz(bm, adi, [TAS])
    ONBELLEK[adi] = me
    return me


def tak_al(en, yuk):
    en, yuk = round(float(en), 1), round(float(yuk), 1)
    adi = 'MOD_Arch_{:.1f}x{:.1f}'.format(en, yuk)
    if adi in ONBELLEK:
        return ONBELLEK[adi]
    bm = bmesh.new()
    for s in (-1, 1):
        kutu(bm, s * en / 2 - 0.3, s * en / 2 + 0.3, -0.3, 0.3, 0.0, yuk, 0)
    kutu(bm, -(en + 0.6) / 2, (en + 0.6) / 2, -0.3, 0.3, yuk, yuk + 0.6, 0)
    alt_merkez(bm)
    me = mesh_yaz(bm, adi, [TAS])
    ONBELLEK[adi] = me
    return me


def kart_materyal(ad, img):
    m = bpy.data.materials.get(ad) or bpy.data.materials.new(ad)
    try:
        m.use_nodes = True
    except Exception:
        pass
    if m.node_tree is not None:
        agac = m.node_tree
        bsdf = next((n for n in agac.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf is None:
            bsdf = agac.nodes.new('ShaderNodeBsdfPrincipled')
            cik = next((n for n in agac.nodes if n.type == 'OUTPUT_MATERIAL'), None)
            if cik is None:
                cik = agac.nodes.new('ShaderNodeOutputMaterial')
            agac.links.new(bsdf.outputs['BSDF'], cik.inputs['Surface'])
        tex = next((n for n in agac.nodes if n.type == 'TEX_IMAGE'), None)
        if tex is None:
            tex = agac.nodes.new('ShaderNodeTexImage')
        tex.image = img
        agac.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        agac.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
        principled_ayarla(bsdf, None, 0.85)
    # Alfa kırpma: sürüme göre olmayan ayar sessizce atlanır
    for ozellik, deger in (('blend_method', 'CLIP'), ('surface_render_method', 'DITHERED')):
        try:
            setattr(m, ozellik, deger)
        except Exception:
            pass
    return m


def kart_al(p, kok):
    # Görselli kart prop; görsel yoksa None (çağıran _YT kutuya düşer)
    yol = os.path.normpath(os.path.join(kok, p['kart']))
    if not os.path.isfile(yol):
        return None
    boy = max(0.1, round(float(p.get('kart_boy_m', 1.0)), 2))
    yatay = bool(p.get('yatay'))
    taban = p['ad'] + '_Card'
    adi = '{}_{:.2f}{}'.format(taban, boy, '_Yatay' if yatay else '')
    if adi in ONBELLEK:
        return taban, ONBELLEK[adi]
    try:
        img = bpy.data.images.load(yol, check_existing=True)
    except Exception:
        return None
    w, h = img.size
    if w <= 0 or h <= 0:
        w, h = 1, 1
    gw, gh = (boy, boy * h / w) if w >= h else (boy * w / h, boy)
    bm = bmesh.new()
    if yatay:
        ks = [(-gw / 2, -gh / 2, 0.02), (gw / 2, -gh / 2, 0.02), (gw / 2, gh / 2, 0.02), (-gw / 2, gh / 2, 0.02)]
    else:
        # İnce taş kaide; kart XZ düzleminde, normal -Y (kameraya)
        kutu(bm, -gw / 2, gw / 2, -0.06, 0.06, 0.0, 0.15, 0)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        ks = [(-gw / 2, 0.0, 0.05), (gw / 2, 0.0, 0.05), (gw / 2, 0.0, 0.05 + gh), (-gw / 2, 0.0, 0.05 + gh)]
    f = bm.faces.new([bm.verts.new(k) for k in ks])
    f.material_index = 1
    uv = bm.loops.layers.uv.verify()
    for l, t in zip(f.loops, ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0))):
        l[uv].uv = t
    me = yeni_mesh(adi)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(materyal(TAS))
    me.materials.append(kart_materyal('MAT_Kart_' + os.path.splitext(os.path.basename(yol))[0], img))
    me.update()
    ONBELLEK[adi] = me
    return taban, me


def nehir_mesh(nehir, ad='ENV_River_01'):
    P = [Vector((p[0], p[1])) for p in nehir['nokta']]
    G = [float(g) for g in nehir['genislik_m']]
    su_z = float(nehir.get('su_z', -0.15))
    bm = bmesh.new()
    sol, sag = [], []
    for i in range(len(P)):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
        nrm = Vector((-t.y, t.x))
        nrm = nrm.normalized() if nrm.length > 1e-9 else Vector((1.0, 0.0))
        w = G[i] / 2 + 0.3
        a, b = P[i] + nrm * w, P[i] - nrm * w
        sol.append(bm.verts.new((a.x, a.y, su_z)))
        sag.append(bm.verts.new((b.x, b.y, su_z)))
    for i in range(len(P) - 1):
        bm.faces.new((sol[i], sag[i], sag[i + 1], sol[i + 1]))
    return mesh_yaz(bm, ad, [SU], duz=True)


# ---------- simgeler (Meshy GLB temizlik hattı) ----------
KUTUPHANE = {}  # ad -> {'glb': yol, 'yukseklik_m': h} (kutuphane.json; Kenney CC0 / depodaki Meshy modelleri)


# Kalite sınırları (kullanıcı 13 Ara: sıkı sınırlar modelleri bozdu; Meshy ayrıntısı korunur)
LM_UST, LM_HEDEF, LM_DOKU = 30000, 25000, 2048
KOPRU_UST, KOPRU_HEDEF, KOPRU_DOKU = 12000, 10000, 2048
PROP_UST, PROP_HEDEF, PROP_DOKU = 5000, 4000, 1024


def glb_temizle(yol, ad, hedef, ust=LM_UST, hedef_ucgen=LM_HEDEF, doku=LM_DOKU, renk=None):
    once = set(o.name for o in bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=yol)
    yeni = [o for o in bpy.data.objects if o.name not in once]
    vl = bpy.context.view_layer
    vl.update()
    meshler = [o for o in yeni if o.type == 'MESH']
    if not meshler:
        raise RuntimeError(yol + ': mesh yok')
    for o in meshler:
        if o.parent is not None:
            mw = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = mw
    for o in yeni:
        if o.type != 'MESH':
            obje_sil(o)
    for o in vl.objects:
        try:
            o.select_set(False)
        except Exception:
            pass
    for o in meshler:
        if o.data.users > 1:
            o.data = o.data.copy()
        o.select_set(True)
    vl.objects.active = meshler[0]
    if len(meshler) > 1:
        bpy.ops.object.join()
    obj = vl.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    zs = [v.co.z for v in obj.data.vertices]
    yuk = max(zs) - min(zs)
    k = hedef / yuk if yuk > 1e-6 else 1.0
    obj.scale = (k, k, k)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    alt_merkez_mesh(obj.data)
    obj.data.calc_loop_triangles()
    n = len(obj.data.loop_triangles)
    if n >= ust:
        mod = obj.modifiers.new('Decimate', 'DECIMATE')
        mod.decimate_type = 'COLLAPSE'
        mod.ratio = hedef_ucgen / n
        bpy.ops.object.modifier_apply(modifier=mod.name)
    # Görünmeyen alt yüzleri sil
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.normal_update()
    alt = [f for f in bm.faces if f.normal.z < -0.7 and all(v.co.z < 0.05 for v in f.verts)]
    if alt:
        bmesh.ops.delete(bm, geom=alt, context='FACES')
    bm.to_mesh(obj.data)
    bm.free()
    alt_merkez_mesh(obj.data)
    for m in obj.data.materials:
        if m is None or m.node_tree is None:
            continue
        for nd in m.node_tree.nodes:
            if nd.type == 'TEX_IMAGE' and nd.image is not None:
                w, h = nd.image.size
                if max(w, h) > doku:
                    o = doku / max(w, h)
                    nd.image.scale(max(1, int(w * o)), max(1, int(h * o)))
                    try:
                        nd.image.pack()
                    except Exception:
                        pass
            elif nd.type == 'BSDF_PRINCIPLED':
                principled_ayarla(nd, renk)
    obj.name = ad
    obj.data.name = ad
    return obj


def simge_kur(s, meshy, kol, say):
    ad = s['ad']
    yol = os.path.join(meshy, ad + '.glb') if meshy else ''
    if ad in KUTUPHANE and not os.path.isfile(yol):
        yol = KUTUPHANE[ad]['glb']
    glb = bool(yol) and os.path.isfile(yol)
    taban = ad if glb else ad + '_YT'
    n = say(taban)
    oad = taban if n == 1 else '{}_{:02d}'.format(taban, n)
    if taban in ONBELLEK:
        return obje(oad, ONBELLEK[taban], kol)
    if glb:
        o = glb_temizle(yol, taban, float(s.get('hedef_yukseklik_m', 6.0)))
    else:
        w, d = s.get('taban_m', [1.0, 1.0])
        bm = bmesh.new()
        kutu(bm, -w / 2, w / 2, -d / 2, d / 2, 0.0, float(s.get('hedef_yukseklik_m', 6.0)), 0)
        o = obje(oad, mesh_yaz(bm, taban, [TAS]), kol)
    ONBELLEK[taban] = o.data
    return o


# ---------- collider ----------
def kutu_collider(ad, sahip, merkez, boyut, kol, kayit, bolge=1):
    sx, sy, sz = boyut
    bm = bmesh.new()
    kutu(bm, -sx / 2, sx / 2, -sy / 2, sy / 2, -sz / 2, sz / 2)
    o = obje(ad, mesh_yaz(bm, ad, []), kol)
    rz = sahip.rotation_euler.z
    c, s = math.cos(rz), math.sin(rz)
    o.location = (sahip.location.x + c * merkez[0] - s * merkez[1],
                  sahip.location.y + s * merkez[0] + c * merkez[1],
                  sahip.location.z + merkez[2])
    o.rotation_euler = (0.0, 0.0, rz)
    o.display_type = 'WIRE'
    o.hide_render = True
    kayit.append({'ad': ad, 'merkez': [round(v, 3) for v in o.location],
                  'boyut': [round(v, 3) for v in boyut],
                  'rot_z_derece': round(math.degrees(rz), 3), 'bolge': bolge})


def bbox_collider(tur, sahip, kol, kayit, say, bolge=1):
    vs = [v.co for v in sahip.data.vertices]
    mn = [min(v[i] for v in vs) for i in range(3)]
    mx = [max(v[i] for v in vs) for i in range(3)]
    merkez = [(mn[i] + mx[i]) / 2 for i in range(3)]
    boyut = [mx[i] - mn[i] for i in range(3)]
    kutu_collider('COL_{}_R{:02d}_{:02d}'.format(tur, bolge, say('COL_' + tur)), sahip, merkez, boyut,
                  kol, kayit, bolge)


# ---------- kamera / ışık / dünya ----------
def kamera_kur(ad, kol, merkez, gen, yuk, en_boy):
    cd = bpy.data.cameras.get(ad) or bpy.data.cameras.new(ad)
    cd.type = 'ORTHO'
    egim = math.radians(50.0)  # dikeyden 50 derece (istem: 45-55), kamera -Y tarafında
    # dikey görüntü: zemin derinliği * cos + en uzun yapı (~7 m) * sin
    cd.ortho_scale = max(gen, (yuk * math.cos(egim) + 7.0 * math.sin(egim)) * en_boy) * 1.05
    cd.clip_start = 0.1
    cd.clip_end = 1000.0
    o = obje(ad, cd, kol)
    d = 100.0
    o.location = (merkez[0], merkez[1] - d * math.sin(egim), merkez[2] + 3.0 + d * math.cos(egim))
    o.rotation_euler = (egim, 0.0, 0.0)
    return o


def gunes_kur(kol, merkez):
    ld = bpy.data.lights.get('SUN_Key') or bpy.data.lights.new('SUN_Key', 'SUN')
    ld.energy = 4.0
    ld.color = (1.0, 0.85, 0.7)
    o = obje('SUN_Key', ld, kol)
    yon = Vector((0.6, -0.8, -2.0)).normalized()  # sol üstten (-X,+Y) gelir
    o.rotation_euler = yon.to_track_quat('-Z', 'Y').to_euler()
    o.location = (merkez[0], merkez[1], 20.0)
    return o


def dunya_kur(sahne):
    w = sahne.world or bpy.data.worlds.new('World')
    sahne.world = w
    w.color = (0.03, 0.04, 0.08)
    try:
        w.use_nodes = True
    except Exception:
        pass
    if w.node_tree is not None:
        agac = w.node_tree
        bg = next((n for n in agac.nodes if n.type == 'BACKGROUND'), None)
        if bg is None:
            bg = agac.nodes.new('ShaderNodeBackground')
            cik = next((n for n in agac.nodes if n.type == 'OUTPUT_WORLD'), None)
            if cik is None:
                cik = agac.nodes.new('ShaderNodeOutputWorld')
            agac.links.new(bg.outputs['Background'], cik.inputs['Surface'])
        bg.inputs['Color'].default_value = (0.25, 0.28, 0.40, 1.0)
        bg.inputs['Strength'].default_value = 1.0


# ---------- rapor ----------
def butce(ad):
    if ad.startswith(('COL_', 'ENV_', 'MOD_Bridge_Main', 'MOD_Arch')) or '_YT' in ad or '_Card' in ad:
        return None
    if ad.startswith('LM_'):
        return (1500, LM_UST)
    if ad.startswith('MOD_'):
        return (500, KOPRU_UST)
    if ad.startswith('PROP_'):
        return (100, PROP_UST)
    return None


def ucgen_say(o, dg):
    try:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        n = len(me.loop_triangles)
        ev.to_mesh_clear()
        return n
    except Exception:
        o.data.calc_loop_triangles()
        return len(o.data.loop_triangles)


def rapor_yaz(kollar, cikis, kol_bolge=None):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    satirlar = []
    for k in kollar:
        for o in k.objects:
            if o.type != 'MESH':
                continue
            n = ucgen_say(o, dg)
            b = butce(o.name)
            zmin = min((o.matrix_world @ Vector(c)).z for c in o.bound_box)
            # Köprü tabliyesi kasıtlı olarak Z=0 üstte
            muaf = o.name.startswith(('ENV_', 'COL_', 'MOD_Bridge_Main')) or '_Card' in o.name
            satirlar.append({
                'ad': o.name, 'collection': k.name, 'bolge': (kol_bolge or {}).get(k.name), 'ucgen': n,
                'sinif': o.name.split('_')[0] if b else '-',
                'butce': list(b) if b else None,
                'butce_ici': None if b is None else (b[0] <= n <= b[1]),
                'bbox_m': [round(v, 3) for v in o.dimensions],
                'z_min': round(zmin, 4),
                'z_min_ok': None if muaf else abs(zmin) <= 0.01,
                'olcek_ok': all(abs(s - 1.0) < 1e-6 for s in o.scale)})
    bicim = '{:<36} {:<22} {:>6} {:<5} {:<6} {:>7} {:>7} {:>7} {:>8} {:<5} {:<5}'
    print(bicim.format('ad', 'collection', 'ucgen', 'sinif', 'butce', 'X', 'Y', 'Z', 'Z_min', 'zok', 'olcek'))
    for r in satirlar:
        print(bicim.format(r['ad'][:36], r['collection'][:22], r['ucgen'], r['sinif'],
                           '-' if r['butce_ici'] is None else str(r['butce_ici']),
                           r['bbox_m'][0], r['bbox_m'][1], r['bbox_m'][2], r['z_min'],
                           '-' if r['z_min_ok'] is None else str(r['z_min_ok']),
                           str(r['olcek_ok'])))
    ozet = {'obje': len(satirlar),
            'butce_disi': sum(1 for r in satirlar if r['butce_ici'] is False),
            'z_min_hatasi': sum(1 for r in satirlar if r['z_min_ok'] is False),
            'olcek_hatasi': sum(1 for r in satirlar if not r['olcek_ok'])}
    # Bölge başına nesne sayısı
    bolge_say = {}
    for r in satirlar:
        if r['bolge'] is not None:
            anahtar = 'Region_{:02d}'.format(r['bolge'])
            bolge_say[anahtar] = bolge_say.get(anahtar, 0) + 1
    ozet['bolge_obje'] = bolge_say
    print('ÖZET:', ozet)
    with open(os.path.join(cikis, 'rapor.json'), 'w', encoding='utf-8') as f:
        json.dump({'objeler': satirlar, 'ozet': ozet}, f, ensure_ascii=False, indent=1)


def ciz(sahne, kamera, yol, w, h):
    sahne.camera = kamera
    r = sahne.render
    r.resolution_x = w
    r.resolution_y = h
    r.resolution_percentage = 100
    r.image_settings.file_format = 'PNG'
    r.filepath = yol
    bpy.ops.render.render(write_still=True)


# ---------- ana akış ----------
def main():
    a = argumanlar()
    with open(a.layout, encoding='utf-8') as f:
        L = json.load(f)
    cikis = os.path.abspath(a.cikis)
    if a.kutuphane:
        kd = os.path.dirname(os.path.abspath(a.kutuphane))
        with open(a.kutuphane, encoding='utf-8') as f:
            for k, v in json.load(f)['modeller'].items():
                yol = v['glb'] if os.path.isabs(v['glb']) else os.path.normpath(os.path.join(kd, v['glb']))
                if os.path.isfile(yol):
                    KUTUPHANE[k] = {'glb': yol, 'yukseklik_m': v['yukseklik_m'], 'renk': v.get('renk')}
                else:
                    print('UYARI: kütüphane modeli yok:', k, yol)
    os.makedirs(cikis, exist_ok=True)
    sahne = bpy.context.scene
    fabrika_temizle()
    sahne.unit_settings.system = 'METRIC'
    sahne.unit_settings.scale_length = 1.0

    # İdempotent: Region_ ile başlayan bütün koleksiyonlar tamamen, diğerlerinde yalnız bizim adlar silinir
    while True:
        eski = next((c for c in bpy.data.collections if c.name.startswith('Region_')), None)
        if eski is None:
            break
        kol_sil(eski)
    for ad in ('00_Reference', '01_Camera_Lighting', '02_Modular_Library'):
        k = bpy.data.collections.get(ad)
        if k is not None:
            for o in list(k.objects):
                if o.name.startswith(BIZIM_ONEK):
                    obje_sil(o)
    artiklari_temizle()

    kok = sahne.collection
    ref = koleksiyon('00_Reference', kok)
    kam = koleksiyon('01_Camera_Lighting', kok)
    kut = koleksiyon('02_Modular_Library', kok)
    kut.hide_render = True
    kut.hide_viewport = True

    # Bölge koleksiyonları (bolgeler yoksa tek bölge)
    z = L['zemin']
    bolgeler = sorted(L.get('bolgeler') or [{'no': 1, 'x0_m': z['x0'], 'x1_m': z['x1']}],
                      key=lambda b: int(b['no']))
    R = {}
    for b in bolgeler:
        n = int(b['no'])
        rad = 'Region_{:02d}'.format(n)
        reg = koleksiyon(rad, kok)
        R[n] = {'b': b, 'ad': rad, 'ter': koleksiyon(rad + '_Terrain', reg),
                'yap': koleksiyon(rad + '_Structures', reg), 'prp': koleksiyon(rad + '_Props', reg),
                'col': koleksiyon(rad + '_Colliders', reg)}
    ilk = int(bolgeler[0]['no'])

    def bn(e):
        # Öğenin bölgesi (yoksa ilk bölge)
        n = e.get('bolge')
        return int(n) if n is not None and int(n) in R else ilk

    def bolge_x(X):
        for b in bolgeler:
            if float(b['x0_m']) <= X < float(b['x1_m']):
                return int(b['no'])
        return int(bolgeler[-1]['no']) if X >= float(bolgeler[-1]['x1_m']) else ilk

    sayac = {}

    def say(anahtar):
        sayac[anahtar] = sayac.get(anahtar, 0) + 1
        return sayac[anahtar]

    # Referans karakter
    dx, dy = L.get('dogus', [0.0, 0.0])
    bm = bmesh.new()
    tup(bm, 0, 0, 0.0, 1.8, 0.4, 0.4, 16, 1, 0)
    o = obje('REF_Character', mesh_yaz(bm, 'REF_Character', [TAS]), ref)
    o.location = (float(dx), float(dy), 0.0)
    o.hide_render = True

    # Modüler kütüphane (orijinde şablonlar)
    for ad, boy in (('MOD_Wall_Straight', 2.0), ('MOD_Wall_Short', 1.0), ('MOD_Wall_Curve', 2.0),
                    ('MOD_Wall_End', 0.6), ('MOD_Gate_Post', 0.6)):
        obje(ad, duvar_al(ad, boy, 2.2 if ad == 'MOD_Gate_Post' else 1.4), kut)
    obje('MOD_Bridge_Main', kopru_al(10.0, 3.0), kut)
    for ad in PROP_YAPICI:
        obje(ad, prop_al(ad, 1.0)[1], kut)

    # Arazi: bölge başına zemin dilimi, bütün dereler ve göller
    nehirler = L.get('nehirler')
    if nehirler is None:
        nehirler = [L['nehir']] if L.get('nehir', {}).get('nokta') else []
    goller = L.get('goller', [])
    dereler = dere_hazirla(nehirler)
    for n, r in sorted(R.items()):
        zb = dict(z, x0=r['b']['x0_m'], x1=r['b']['x1_m'])
        ad = 'ENV_Ground_R{:02d}'.format(n)
        obje(ad, zemin_mesh(zb, dereler, goller, ad), r['ter'])
    for i, nh in enumerate(nehirler, 1):
        P = nh.get('nokta', [])
        if len(P) < 2:
            continue
        ad = 'ENV_River_{:02d}'.format(int(nh.get('no', i)))
        obje(ad, nehir_mesh(nh, ad), R[bolge_x(float(P[len(P) // 2][0]))]['ter'])
    for i, g in enumerate(goller, 1):
        ad = 'ENV_Pond_{:02d}'.format(i)
        obje(ad, gol_mesh(g, ad), R[bn(g)]['ter'])

    kayit = []
    # Köprüler
    for k in L.get('kopruler', []):
        n = bn(k)
        r = R[n]
        o = obje('MOD_Bridge_Main_R{:02d}_{:02d}'.format(n, say('MOD_Bridge_Main')),
                 kopru_al(k['boy_m'], k['en_m']), r['yap'])
        yerlestir(o, k)
        boy, en = round(float(k['boy_m']), 1), round(float(k['en_m']), 1)
        for s in (-1, 1):
            kutu_collider('COL_Bridge_R{:02d}_{:02d}'.format(n, say('COL_Bridge')), o,
                          [0.0, s * (en / 2 - 0.075), 0.3], [boy, 0.15, 0.6], r['col'], kayit, n)
    # Duvarlar (--kit verildiyse bölge temasındaki kit parçalarıyla)
    kit = os.path.abspath(a.kit) if a.kit else ''
    temalar = tema_ayristir(a.bolge_tema)
    for d in L.get('duvarlar', []):
        n = bn(d)
        r = R[n]
        ad = d['ad']
        parcalar = None
        if kit:
            tema = temalar.get(n) or (temalar[min(temalar)] if temalar else 'kum_cini')
            parcalar = kit_duvar(kit, tema, ad, d)
        if parcalar is not None:
            for parca, pme, ox in parcalar:
                o = obje('{}_R{:02d}_{:02d}'.format(parca, n, say(parca)), pme, r['yap'])
                yerlestir(o, d)
                rz = o.rotation_euler.z
                o.location = (o.location.x + math.cos(rz) * ox, o.location.y + math.sin(rz) * ox, 0.0)
                bbox_collider('Gate' if ad == 'MOD_Gate_Post' else 'Wall', o, r['col'], kayit, say, n)
            continue
        me = duvar_al(ad, d.get('boy_m', 1.0), float(d.get('yukseklik_m', 1.4)))
        o = obje('{}_R{:02d}_{:02d}'.format(ad, n, say(ad)), me, r['yap'])
        yerlestir(o, d)
        bbox_collider('Gate' if ad == 'MOD_Gate_Post' else 'Wall', o, r['col'], kayit, say, n)
    # Özel: arena (zemin) ve tak (yapı)
    for e in L.get('ozel', []):
        n = bn(e)
        r = R[n]
        if e.get('tur') == 'arena':
            o = obje('ENV_Arena_R{:02d}_{:02d}'.format(n, say('ENV_Arena')),
                     arena_al(e.get('cap_m', 6.0)), r['ter'])
            yerlestir(o, e)
        elif e.get('tur') == 'tak':
            en, yuk = round(float(e.get('en_m', 3.0)), 1), round(float(e.get('yukseklik_m', 3.2)), 1)
            o = obje('MOD_Arch_R{:02d}_{:02d}'.format(n, say('MOD_Arch')), tak_al(en, yuk), r['yap'])
            yerlestir(o, e)
            # Ayaklar için iki ayrı kutu collider
            for s in (-1, 1):
                kutu_collider('COL_Arch_R{:02d}_{:02d}'.format(n, say('COL_Arch')), o,
                              [s * en / 2, 0.0, yuk / 2], [0.6, 0.6, yuk], r['col'], kayit, n)
    # Simgeler: GLB içe aktarımı öğenin bölgesindeki Structures içine düşsün
    vl = bpy.context.view_layer
    for s in L.get('simgeler', []):
        n = bn(s)
        r = R[n]
        lc = katman_bul(vl.layer_collection, r['ad'] + '_Structures')
        if lc is not None:
            vl.active_layer_collection = lc
        o = simge_kur(s, a.meshy, r['yap'], say)
        yerlestir(o, s)
        bbox_collider('LM', o, r['col'], kayit, say, n)
    # Proplar (kart alanlı olanlar görselli kart; görsel yoksa _YT kutu)
    for p in L.get('proplar', []):
        n = bn(p)
        sonuc = kart_al(p, a.kok) if p.get('kart') else None
        taban, me = sonuc if sonuc else prop_al(p['ad'], p.get('olcek', 1.0))
        o = obje('{}_R{:02d}_{:02d}'.format(taban, n, say(taban)), me, R[n]['prp'])
        yerlestir(o, p)
    # Kenar ağaçları
    for t in L.get('agaclar', []):
        n = bn(t)
        taban, me = prop_al(t['ad'], t.get('olcek', 1.0))
        o = obje('{}_R{:02d}_{:02d}'.format(taban, n, say(taban)), me, R[n]['prp'])
        yerlestir(o, t)

    # Kamera, ışık, dünya
    x0, x1, y0, y1 = float(z['x0']), float(z['x1']), float(z['y0']), float(z['y1'])
    merkez = ((x0 + x1) / 2, (y0 + y1) / 2, 0.0)
    cam = kamera_kur('CAM_Game', kam, merkez, x1 - x0, y1 - y0, 3200 / 520)
    bolge_kam = []
    for n, r in sorted(R.items()):
        bx0, bx1 = float(r['b']['x0_m']) - 1.0, float(r['b']['x1_m']) + 1.0
        bolge_kam.append((n, kamera_kur('CAM_Region_{:02d}'.format(n), kam,
                                        ((bx0 + bx1) / 2, (y0 + y1) / 2, 0.0), bx1 - bx0, y1 - y0, 1600 / 900)))
    gunes_kur(kam, merkez)
    dunya_kur(sahne)
    sahne.camera = cam
    vl.update()

    kollar, kol_bolge = [], {}
    for n, r in sorted(R.items()):
        for anahtar in ('ter', 'yap', 'prp', 'col'):
            kollar.append(r[anahtar])
            kol_bolge[r[anahtar].name] = n
    kollar.append(kut)
    rapor_yaz(kollar, cikis, kol_bolge)

    with open(os.path.join(cikis, 'colliders_tr.json'), 'w', encoding='utf-8') as f:
        json.dump({'ulke': L.get('ulke', 'TR'), 'bolgeler': [r['ad'] for n, r in sorted(R.items())],
                   'colliders': kayit}, f, ensure_ascii=False, indent=1)

    # GLB: bölge başına yalnız Terrain/Structures/Props
    for n, r in sorted(R.items()):
        for o in vl.objects:
            try:
                o.select_set(False)
            except Exception:
                pass
        secili = 0
        for k in (r['ter'], r['yap'], r['prp']):
            for o in k.objects:
                o.select_set(True)
                secili += 1
        if secili:
            bpy.ops.export_scene.gltf(filepath=os.path.join(cikis, 'region_{:02d}.glb'.format(n)),
                                      export_format='GLB', use_selection=True, export_yup=True,
                                      export_apply=True)

    blend = os.path.join(cikis, 'sahne.blend')
    bpy.ops.wm.save_as_mainfile(filepath=blend)

    # Önizlemeler
    try:
        sahne.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sahne.render.engine = 'BLENDER_EEVEE_NEXT'
    ciz(sahne, cam, os.path.join(cikis, 'onizleme.png'), 3200, 520)
    for n, bk in bolge_kam:
        ciz(sahne, bk, os.path.join(cikis, 'bolge-{:02d}.png'.format(n)), 1600, 900)
    hedef = bpy.data.objects.get('LM_GalataTower') or bpy.data.objects.get('LM_GalataTower_YT')
    if hedef is not None:
        m = (hedef.location.x, hedef.location.y, hedef.dimensions.z / 2)
        olcu = max(6.0, max(hedef.dimensions) * 2.0)
    else:
        m, olcu = merkez, 10.0
    yakin = kamera_kur('CAM_Closeup', kam, m, olcu, olcu, 1.5)
    ciz(sahne, yakin, os.path.join(cikis, 'onizleme-yakin.png'), 900, 600)
    sahne.camera = cam
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    print('Tamam:', cikis)


if __name__ == '__main__':
    try:
        main()
    except Exception:
        traceback.print_exc()
        sys.exit(1)
