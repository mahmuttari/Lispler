# BH1: map_layout.json dosyasından Blender sahnesi kurar (Region_01 = İstanbul).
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
BIZIM_ONEK = ('REF_', 'CAM_', 'SUN_', 'MOD_', 'PROP_', 'LM_', 'ENV_', 'COL_')
ONBELLEK = {}  # mesh adı -> paylaşımlı mesh verisi


def argumanlar():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('--layout', required=True)
    p.add_argument('--meshy', default='')
    p.add_argument('--kutuphane', default='')
    p.add_argument('--cikis', required=True)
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


def kopru_al(boy, en):
    boy, en = round(float(boy), 1), round(float(en), 1)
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


PROP_YAPICI = {'PROP_Bench': (bank, [AHSAP, METAL]), 'PROP_LampPost': (fener, [METAL, CINI]),
               'PROP_Planter': (saksi, [TAS, BITKI]), 'PROP_Rock': (kaya, [TAS]),
               'PROP_Bush': (cali, [BITKI])}


def prop_al(ad, olcek):
    o = max(0.05, round(round(float(olcek) / 0.05) * 0.05, 2))
    kut = KUTUPHANE.get(ad)
    yapici = PROP_YAPICI.get(ad)
    taban = ad if (yapici or kut) else ad + '_YT'
    adi = taban if o == 1.0 else '{}_s{:.2f}'.format(taban, o)
    if adi not in ONBELLEK and kut:
        g = glb_temizle(kut['glb'], adi + '_gec', float(kut['yukseklik_m']) * o, ust=600, hedef_ucgen=550, doku=512,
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


def zemin_z(p, P, G, yatak):
    if not P:
        return 0.0
    d, w = nehir_uzaklik(p, P, G)
    yari = w / 2
    if d < yari:
        return yatak
    if d < yari + 0.6:
        return yatak * (1 - (d - yari) / 0.6)
    return 0.0


def zemin_mesh(z, nehir):
    x0, x1, y0, y1 = float(z['x0']), float(z['x1']), float(z['y0']), float(z['y1'])
    nx = max(1, int(round((x1 - x0) / 0.5)))
    ny = max(1, int(round((y1 - y0) / 0.5)))
    P = [Vector((p[0], p[1])) for p in nehir.get('nokta', [])]
    G = [float(g) for g in nehir.get('genislik_m', [])]
    yatak = float(nehir.get('yatak_z', -0.4))
    bm = bmesh.new()
    sat = []
    for j in range(ny + 1):
        y = y0 + (y1 - y0) * j / ny
        sira = []
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            sira.append(bm.verts.new((x, y, zemin_z(Vector((x, y)), P, G, yatak))))
        sat.append(sira)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((sat[j][i], sat[j][i + 1], sat[j + 1][i + 1], sat[j + 1][i]))
    return mesh_yaz(bm, 'ENV_Ground_R01', [TOPRAK], duz=True)


def nehir_mesh(nehir):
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
    return mesh_yaz(bm, 'ENV_River_01', [SU], duz=True)


# ---------- simgeler (Meshy GLB temizlik hattı) ----------
KUTUPHANE = {}  # ad -> {'glb': yol, 'yukseklik_m': h} (kutuphane.json; Kenney CC0 / depodaki Meshy modelleri)


def glb_temizle(yol, ad, hedef, ust=4000, hedef_ucgen=3500, doku=1024, renk=None):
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
def kutu_collider(ad, sahip, merkez, boyut, kol, kayit):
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
                  'rot_z_derece': round(math.degrees(rz), 3)})


def bbox_collider(tur, sahip, kol, kayit, say):
    vs = [v.co for v in sahip.data.vertices]
    mn = [min(v[i] for v in vs) for i in range(3)]
    mx = [max(v[i] for v in vs) for i in range(3)]
    merkez = [(mn[i] + mx[i]) / 2 for i in range(3)]
    boyut = [mx[i] - mn[i] for i in range(3)]
    kutu_collider('COL_{}_R01_{:02d}'.format(tur, say('COL_' + tur)), sahip, merkez, boyut, kol, kayit)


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
    if ad.startswith(('COL_', 'ENV_')) or '_YT' in ad:
        return None
    if ad.startswith('LM_'):
        return (1500, 4000)
    if ad.startswith('MOD_'):
        return (500, 1500)
    if ad.startswith('PROP_'):
        return (200, 600)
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


def rapor_yaz(kollar, cikis):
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
            muaf = o.name.startswith(('ENV_', 'COL_', 'MOD_Bridge_Main'))
            satirlar.append({
                'ad': o.name, 'collection': k.name, 'ucgen': n,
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

    # İdempotent: Region_01 tamamen, diğerlerinde yalnız bizim adlar silinir
    eski = bpy.data.collections.get('Region_01')
    if eski is not None:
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
    reg = koleksiyon('Region_01', kok)
    ter = koleksiyon('Region_01_Terrain', reg)
    yap = koleksiyon('Region_01_Structures', reg)
    prp = koleksiyon('Region_01_Props', reg)
    col = koleksiyon('Region_01_Colliders', reg)
    kut.hide_render = True
    kut.hide_viewport = True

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

    # Arazi
    z = L['zemin']
    nehir = L.get('nehir', {})
    obje('ENV_Ground_R01', zemin_mesh(z, nehir), ter)
    if len(nehir.get('nokta', [])) >= 2:
        obje('ENV_River_01', nehir_mesh(nehir), ter)

    kayit = []
    # Köprüler
    for k in L.get('kopruler', []):
        o = obje('MOD_Bridge_Main_R01_{:02d}'.format(say('MOD_Bridge_Main')),
                 kopru_al(k['boy_m'], k['en_m']), yap)
        yerlestir(o, k)
        boy, en = round(float(k['boy_m']), 1), round(float(k['en_m']), 1)
        for s in (-1, 1):
            kutu_collider('COL_Bridge_R01_{:02d}'.format(say('COL_Bridge')), o,
                          [0.0, s * (en / 2 - 0.075), 0.3], [boy, 0.15, 0.6], col, kayit)
    # Duvarlar
    for d in L.get('duvarlar', []):
        ad = d['ad']
        me = duvar_al(ad, d.get('boy_m', 1.0), float(d.get('yukseklik_m', 1.4)))
        o = obje('{}_R01_{:02d}'.format(ad, say(ad)), me, yap)
        yerlestir(o, d)
        bbox_collider('Gate' if ad == 'MOD_Gate_Post' else 'Wall', o, col, kayit, say)
    # Simgeler: GLB içe aktarımı Structures içine düşsün
    vl = bpy.context.view_layer
    lc = katman_bul(vl.layer_collection, 'Region_01_Structures')
    if lc is not None:
        vl.active_layer_collection = lc
    for s in L.get('simgeler', []):
        o = simge_kur(s, a.meshy, yap, say)
        yerlestir(o, s)
        bbox_collider('LM', o, col, kayit, say)
    # Proplar
    for p in L.get('proplar', []):
        taban, me = prop_al(p['ad'], p.get('olcek', 1.0))
        o = obje('{}_R01_{:02d}'.format(taban, say(taban)), me, prp)
        yerlestir(o, p)

    # Kamera, ışık, dünya
    x0, x1, y0, y1 = float(z['x0']), float(z['x1']), float(z['y0']), float(z['y1'])
    merkez = ((x0 + x1) / 2, (y0 + y1) / 2, 0.0)
    cam = kamera_kur('CAM_Game', kam, merkez, x1 - x0, y1 - y0, 1600 / 470)
    gunes_kur(kam, merkez)
    dunya_kur(sahne)
    sahne.camera = cam
    vl.update()

    rapor_yaz([ter, yap, prp, col, kut], cikis)

    with open(os.path.join(cikis, 'colliders_01.json'), 'w', encoding='utf-8') as f:
        json.dump({'bolge': 'Region_01', 'colliders': kayit}, f, ensure_ascii=False, indent=1)

    # GLB: yalnız Terrain/Structures/Props
    for o in vl.objects:
        try:
            o.select_set(False)
        except Exception:
            pass
    for k in (ter, yap, prp):
        for o in k.objects:
            o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(cikis, 'region_01.glb'), export_format='GLB',
                              use_selection=True, export_yup=True, export_apply=True)

    blend = os.path.join(cikis, 'sahne.blend')
    bpy.ops.wm.save_as_mainfile(filepath=blend)

    # Önizlemeler
    try:
        sahne.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sahne.render.engine = 'BLENDER_EEVEE_NEXT'
    ciz(sahne, cam, os.path.join(cikis, 'onizleme.png'), 1600, 470)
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
