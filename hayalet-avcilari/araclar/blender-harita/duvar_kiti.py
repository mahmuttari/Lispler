# Modüler duvar kiti: düz/kavis/köşe/uç/direk/kapı/saksılı duvar; ülke süslemesi doku olarak giydirilir.
# blender -b --factory-startup --python duvar_kiti.py -- --cikis <klasör> [--suesleme <png>] [--tas-renk r,g,b] [--onizleme]
#   [--tema AD|hepsi] [--sus 0..1]  (renk temaları + küçük süs ekleri)
# Deterministik: random yok; çeşitlilik crc32 tohumlu LCG ile.
import argparse
import bisect
import json
import math
import os
import sys
import traceback
import zlib

import bmesh
import bpy
from mathutils import Matrix, Vector

# ---------- ölçüler (metre, Z yukarı) ----------
H, T = 0.9, 0.4
KAPAK_K, KAPAK_TASMA, BEVEL = 0.10, 0.04, 0.015
SUP_H, SUP_TASMA = 0.06, 0.03
BANT, BANT_DIS = (0.22, 0.62), 0.01
OLUK_D, OLUK_G, OLUK_ARA = 0.012, 0.02, 0.5
UST_UCGEN = 3000
TEMA_UST_UCGEN = 6000
TAS, SUES, TOPRAK, ZEMIN = 'MAT_Tas', 'MAT_Suesleme', 'MAT_Toprak', 'MAT_Zemin_Gri'
# Tema durumu: kapak/bant malzeme yuvası, kapak pahı, bant var mı (varsayılan = eski davranış)
MI = {'kapak': 0, 'bant': 1}
AYAR = {'bevel': BEVEL, 'bant': True}
# Tema modunda malzeme yuvaları
EKM = {'tas': 0, 'bant': 1, 'toprak': 2, 'kapak': 3, 'a': 4, 'b': 5, 'yosun': 6, 'yaprak': 7, 'saksi': 8,
       'cicek': (9, 10, 11), 'isik': 12, 'catlak': 13, 'cakil': 14, 'saman': 15}
FENER = {'MOD_Pillar': (0.0,), 'MOD_Gate_2m': (-1.3, 1.3)}
ONIZ_SATIR = ('MOD_Wall_Straight_2m', 'MOD_Wall_Corner', 'MOD_Pillar', 'MOD_Gate_2m', 'MOD_Wall_Planter_2m',
              'MOD_Wall_Curve90_r2')
TEMALAR = {
    'kum_cini': {'tas': (0.86, 0.76, 0.58), 'kapak': (0.80, 0.70, 0.52), 'bant': (0.10, 0.28, 0.60),
                 'desen': 'cini', 'a': (0.94, 0.94, 0.91), 'b': (0.28, 0.55, 0.86), 'ekler': {'fener': 1.0}},
    'beyaz_mermer': {'tas': (0.90, 0.89, 0.86), 'kapak': (0.96, 0.95, 0.92), 'bant': (0.72, 0.36, 0.22),
                     'desen': 'serit2', 'a': (0.95, 0.91, 0.82), 'b': (0.95, 0.91, 0.82),
                     'ekler': {'fener': 1.0, 'saksi': 1.0}},
    'gri_granit': {'tas': (0.52, 0.53, 0.55), 'kapak': (0.60, 0.61, 0.62), 'bant': (0.27, 0.28, 0.30),
                   'desen': 'duz', 'ekler': {'yosun': 2.0, 'cakil': 1.0}},
    'kirmizi_tugla': {'tas': (0.60, 0.22, 0.15), 'kapak': (0.72, 0.72, 0.70), 'bant': None,
                      'desen': 'tugla', 'a': (0.80, 0.77, 0.71), 'ekler': {'fener': 1.0, 'catlak': 1.0}},
    'kerpic': {'tas': (0.78, 0.60, 0.33), 'kapak': (0.72, 0.55, 0.31), 'bant': None, 'bevel': 0.04,
               'desen': None, 'ekler': {'saman': 1.0, 'catlak': 1.0}},
    'bazalt': {'tas': (0.15, 0.15, 0.16), 'kapak': (0.21, 0.21, 0.22), 'bant': (0.62, 0.36, 0.18),
               'desen': 'eskenar', 'a': (0.20, 0.62, 0.58), 'b': (0.82, 0.52, 0.30),
               'ekler': {'fener': 1.0, 'cakil': 1.0}},
    'boyali_beyaz': {'tas': (0.94, 0.93, 0.89), 'kapak': (0.88, 0.87, 0.83), 'bant': (0.12, 0.20, 0.52),
                     'desen': 'duz', 'ekler': {'saksi': 1.0, 'fener': 1.0}},
    'orman_tasi': {'tas': (0.45, 0.50, 0.43), 'kapak': (0.51, 0.55, 0.48), 'bant': (0.15, 0.30, 0.13),
                   'desen': 'duz', 'ekler': {'sarmasik': 1.0, 'yosun': 1.0}},
}
# Örnek avlu zinciri: (parça, giriş bağlantısı, çıkış bağlantısı); L biçimli, iki kapılı, kapalı
AVLU = [('MOD_Wall_Straight_4m', 0, 1), ('MOD_Gate_2m', 0, 1), ('MOD_Wall_T', 1, 2),
        ('MOD_Wall_Straight_2m', 0, 1), ('MOD_Wall_Corner', 1, 0), ('MOD_Gate_2m', 0, 1),
        ('MOD_Wall_Corner', 0, 1), ('MOD_Wall_Curve90_r2', 0, 1), ('MOD_Wall_Straight_1m', 0, 1),
        ('MOD_Wall_Corner', 1, 0), ('MOD_Wall_Straight_4m', 0, 1), ('MOD_Wall_Straight_1m', 0, 1),
        ('MOD_Wall_Corner', 1, 0)]


def argumanlar():
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument('--cikis', required=True)
    p.add_argument('--suesleme', default='')
    p.add_argument('--tas-renk', dest='tas_renk', default='0.86,0.76,0.58')
    p.add_argument('--onizleme', action='store_true')
    p.add_argument('--tema', default='')
    p.add_argument('--sus', type=float, default=0.5)
    return p.parse_args(arg)


# ---------- materyal ----------
def malzeme(ad, renk, pur, resim=None):
    m = bpy.data.materials.get(ad) or bpy.data.materials.new(ad)
    try:
        m.use_nodes = True
    except Exception:
        pass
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
        bsdf.inputs['Base Color'].default_value = (renk[0], renk[1], renk[2], 1.0)
        bsdf.inputs['Roughness'].default_value = pur
        bsdf.inputs['Metallic'].default_value = 0.0
        if resim is not None:
            tex = agac.nodes.new('ShaderNodeTexImage')
            tex.image = resim
            tex.extension = 'REPEAT'
            agac.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    return m


def isik_yap(m):
    # Fener camı: sarı ışıma
    if m.node_tree is None:
        return
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None:
        return
    for ad in ('Emission Color', 'Emission'):
        g = b.inputs.get(ad)
        if g is not None:
            g.default_value = (1.0, 0.8, 0.35, 1.0)
            break
    g = b.inputs.get('Emission Strength')
    if g is not None:
        g.default_value = 4.0


# ---------- bmesh yardımcıları ----------
class Yapi:
    # bmesh + konuma göre ortak köşe önbelleği + UV katmanı
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.onb = {}
        self.yollar = []

    def nokta(self, p):
        a = (round(p[0], 5), round(p[1], 5), round(p[2], 5))
        v = self.onb.get(a)
        if v is None:
            v = self.bm.verts.new(p)
            self.onb[a] = v
        return v

    def yuz(self, ps, mat=0, uvs=None, yon=None):
        # Çakışan köşeler ayıklanır; sıfır alanlı yüz atlanır; yon verilirse normal ona çevrilir
        vs, us = [], []
        for i, p in enumerate(ps):
            v = self.nokta(p)
            if vs and vs[-1] is v:
                continue
            vs.append(v)
            us.append(uvs[i] if uvs else None)
        while len(vs) > 1 and vs[0] is vs[-1]:
            vs.pop()
            us.pop()
        if len(vs) < 3 or len({id(v) for v in vs}) != len(vs):
            return None
        n = Vector((0.0, 0.0, 0.0))
        for i in range(len(vs)):
            n += vs[i].co.cross(vs[(i + 1) % len(vs)].co)
        if n.length < 1e-9:
            return None
        if yon is not None and n.dot(Vector(yon)) < 0:
            vs.reverse()
            us.reverse()
            n = -n
        try:
            f = self.bm.faces.new(vs)
        except ValueError:
            return None
        f.material_index = mat
        ex = max(range(3), key=lambda i: abs(n[i]))
        for l, u in zip(f.loops, us):
            if u is None:
                c = l.vert.co
                u = (c.x, c.y) if ex == 2 else ((c.y, c.z) if ex == 0 else (c.x, c.z))
            l[self.uv].uv = u
        return f


def mesh_yaz(y, ad, matlar):
    eski = bpy.data.meshes.get(ad)
    if eski is not None:
        bpy.data.meshes.remove(eski, do_unlink=True)
    me = bpy.data.meshes.new(ad)
    y.bm.to_mesh(me)
    y.bm.free()
    for m in matlar:
        me.materials.append(m)
    me.update()
    return me


def kutu(y, x0, x1, y0, y1, z0, z1, mat=0, alt=False):
    yuzler = [([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1)),
              ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)),
              ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0)),
              ([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0)),
              ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0))]
    if alt:
        yuzler.append(([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (0, 0, -1)))
    for ps, yon in yuzler:
        y.yuz(ps, mat, None, yon)


# ---------- kesit profili ----------
def nk(d, z, o=0, sup=1, tur='tas'):
    # Profil noktası: (yanal, z, oluk etkisi, buradan başlayan kenar süpürülür mü, kenar türü)
    return (d, z, o, sup, tur)


def profil(yuk, b0, b1, kapak=True):
    # Saat yönünde (d sağ, z yukarı) kapalı bileşenler: süpürgelik, kapak, gövde+bant
    y = T / 2
    ust = yuk - KAPAK_K if kapak else yuk
    s = y + SUP_TASMA
    bil = [{'p': [nk(-s, SUP_H), nk(s, SUP_H), nk(s, 0.0, 0, 0), nk(-s, 0.0)]}]
    if kapak:
        k, bv = y + KAPAK_TASMA, AYAR['bevel']
        bil.append({'mat': MI['kapak'], 'kapak': True, 'p': [
            nk(-k + bv, yuk), nk(k - bv, yuk), nk(k, yuk - bv), nk(k, ust), nk(-k, ust), nk(-k, yuk - bv)]})
    # Bantsız temada bant gövdeyle aynı düzlemde ve oluklu (dejenere kenarlar atlanır)
    e, ob = (y + BANT_DIS, 0) if AYAR['bant'] else (y, 1)
    # Gövdenin üst/altı süpürülmez (kapak ve süpürgelik örter); bant arkasında gövde yüzü yok
    bil.append({'b0': b0, 'b1': b1, 'bmat': MI['bant'], 'p': [
        nk(-y, ust, 1, 0), nk(y, ust, 1), nk(y, b1, 1, 1, 'bant'), nk(e, b1, ob, 1, 'bant'),
        nk(e, b0, ob, 1, 'bant'), nk(y, b0, 1), nk(y, SUP_H, 1, 0), nk(-y, SUP_H, 1),
        nk(-y, b0, 1, 1, 'bant'), nk(-e, b0, ob, 1, 'bant'), nk(-e, b1, ob, 1, 'bant'), nk(-y, b1, 1)]})
    return bil


def yarim(bil):
    # Profilin d>=0 yarısı (yarım daire uç için döndürülür)
    cik = []
    for c in bil:
        p, q = c['p'], []
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            if a[0] >= -1e-9:
                q.append(a)
            if (a[0] < -1e-9) != (b[0] < -1e-9):
                t = a[0] / (a[0] - b[0])
                q.append((0.0, a[1] + (b[1] - a[1]) * t, 0, a[3], a[4]))
        cik.append(dict(c, p=q))
    return cik


# ---------- yol / istasyon ----------
def cizgi_yol(nkl):
    # Kırık çizgi yol: konum(s) -> (cx, cy, mx, my); köşede gönye vektörü
    seg, s0 = [], 0.0
    for a, b in zip(nkl, nkl[1:]):
        l = math.hypot(b[0] - a[0], b[1] - a[1])
        seg.append((s0, l, a, ((b[0] - a[0]) / l, (b[1] - a[1]) / l)))
        s0 += l
    kose = [seg[i][0] for i in range(1, len(seg))]

    def konum(s):
        for i, (sb, l, a, t) in enumerate(seg):
            if s <= sb + l + 1e-9 or i == len(seg) - 1:
                u = s - sb
                n = (-t[1], t[0])
                if i + 1 < len(seg) and abs(s - (sb + l)) < 1e-9:
                    t2 = seg[i + 1][3]
                    n2 = (-t2[1], t2[0])
                    k = 1.0 + n[0] * n2[0] + n[1] * n2[1]
                    n = ((n[0] + n2[0]) / k, (n[1] + n2[1]) / k)
                return (a[0] + t[0] * u, a[1] + t[1] * u, n[0], n[1])
    return konum, s0, kose


def istasyonlar(uz, kon, ek=(), kose=()):
    # Her 0.5 m'de derz oluğu: (normal, oluk, oluk, normal) dört istasyon
    oluk, k = [], 1
    while k * OLUK_ARA < uz - 0.06:
        g = k * OLUK_ARA
        if g > 0.06 and all(abs(g - c) > 0.06 for c in kose):
            oluk.append(g)
        k += 1
    liste = [(s, 0, False) for s in sorted(set([0.0, uz] + list(ek) + list(kose)))
             if all(abs(s - g) > OLUK_G / 2 + 1e-3 for g in oluk)]
    for g in oluk:
        a, b = g - OLUK_G / 2, g + OLUK_G / 2
        liste += [(a, 0, False), (a, 1, True), (b, 0, True), (b, 1, False)]
    liste.sort(key=lambda e: (e[0], e[1]))
    return [(s,) + tuple(kon(s)) + (o,) for s, _, o in liste]


def supur(y, ist, bil, bas=True, son=True, yol=None):
    # Profil istasyonlar boyunca süpürülür; (yol, sol, yukarı) sağ elli -> dış normaller
    for c in bil:
        p = c['p']

        def kon(I, q):
            d = q[0]
            if I[5] and q[2]:
                d -= math.copysign(OLUK_D, d)
            return (I[1] + I[3] * d, I[2] + I[4] * d, q[1])

        def uv(I, q, tur):
            if tur == 'bant':
                v = (q[1] - c['b0']) / (c['b1'] - c['b0'])
                return (I[0] if q[0] < 0 else -I[0], max(0.0, min(1.0, v)))
            return (I[0], q[1])
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            if not a[3]:
                continue
            mat = c.get('bmat', 1) if a[4] == 'bant' else c.get('mat', 0)
            for I1, I2 in zip(ist, ist[1:]):
                y.yuz([kon(I1, a), kon(I2, a), kon(I2, b), kon(I1, b)], mat,
                      [uv(I1, a, a[4]), uv(I2, a, a[4]), uv(I2, b, a[4]), uv(I1, b, a[4])])
        if bas:
            y.yuz([kon(ist[0], q) for q in p], c.get('mat', 0), [(q[0], q[1]) for q in p])
        if son:
            y.yuz([kon(ist[-1], q) for q in p[::-1]], c.get('mat', 0), [(q[0], q[1]) for q in p[::-1]])
    if yol is not None:
        yol_kaydet(y, ist, bil, yol)


def yol_kaydet(y, ist, bil, yol):
    # Desen/ek yerleşimi için yol istasyonları (s yolun başından) ve kesit bilgisi
    st, sl = [], []
    for I in ist:
        s = I[0] - ist[0][0]
        if sl and s - sl[-1] < 1e-9:
            continue
        st.append((s, I[1], I[2], I[3], I[4]))
        sl.append(s)
    g = next(c for c in bil if 'b0' in c)
    yol.update(st=st, sl=sl, uz=sl[-1], b0=g['b0'], b1=g['b1'], ust=max(q[1] for q in g['p']),
               yuk=max(q[1] for c in bil for q in c['p']), kapak=any(c.get('kapak') for c in bil))
    for k, v in (('kesim', sl), ('kose', []), ('taraflar', (-1, 1)), ('ek', True), ('w0', 0.0), ('sgn', 1)):
        yol.setdefault(k, v)
    y.yollar.append(yol)


def kol(y, nkl, bil, bas=True, son=True, kose_ek=()):
    kon, uz, kose = cizgi_yol(nkl)
    dx, dy = nkl[1][0] - nkl[0][0], nkl[1][1] - nkl[0][1]
    ex = 0 if abs(dx) >= abs(dy) else 1
    yol = {'kesim': sorted(set([0.0, uz] + list(kose))), 'kose': list(kose) + list(kose_ek),
           'w0': nkl[0][ex], 'sgn': 1 if (dx, dy)[ex] > 0 else -1}
    supur(y, istasyonlar(uz, kon, kose=kose), bil, bas, son, yol)


# ---------- parçalar ----------
def duz_parca(L, yuk=H, bant=BANT, kapak=True):
    y = Yapi()
    kol(y, [(-L / 2, 0.0), (L / 2, 0.0)], profil(yuk, bant[0], bant[1], kapak))
    return y


def kose_parca():
    # Gönye köşe: kapak ve bant köşede kesintisiz
    y = Yapi()
    kol(y, [(1.0, 0.0), (0.0, 0.0), (0.0, 1.0)], profil(H, *BANT))
    return y


def t_parca(dort=False):
    y = Yapi()
    bil = profil(H, *BANT)
    kol(y, [(-1.0, 0.0), (1.0, 0.0)], bil, kose_ek=[1.0])
    kol(y, [(0.0, T / 2), (0.0, 1.0)], bil, bas=False)
    if dort:
        kol(y, [(0.0, -1.0), (0.0, -T / 2)], bil, son=False)
    return y


def kavis_parca():
    # Eksen yarıçapı 2, merkez (-1, 1); uçlar (-1,-1) +X yönünde ve (1,1) +Y yönünde
    y = Yapi()
    uz = math.pi

    def kon(s):
        f = -math.pi / 2 + s / 2.0
        return (-1.0 + 2.0 * math.cos(f), 1.0 + 2.0 * math.sin(f), -math.cos(f), -math.sin(f))
    supur(y, istasyonlar(uz, kon, ek=[uz * k / 12 for k in range(13)]), profil(H, *BANT),
          yol={'w0': -1.0, 'sgn': 1})
    return y


def uc_parca():
    # 0.5 m düz (-X ucu bağlanır) + x=0 merkezli yarım daire kapanış
    y = Yapi()
    bil = profil(H, *BANT)
    kol(y, [(-0.5, 0.0), (0.0, 0.0)], bil, son=False)
    ist = []
    for k in range(13):
        a = math.radians(90.0 - 180.0 * k / 12)
        ist.append((0.5 + (T / 2) * (math.pi / 2 - a), 0.0, 0.0, math.cos(a), math.sin(a), False))
    supur(y, ist, yarim(bil), False, False, {'w0': 0.0, 'taraflar': (1,), 'ek': False})
    return y


def panel(y, cx, nx, ny, a, u=0.2, z0=0.35, z1=0.85):
    # Direk yüzünde 0.01 dışarıda süsleme paneli, UV 0..1
    rx, ry = -ny, nx

    def p(uu, z, k):
        return (cx + nx * k + rx * uu, ny * k + ry * uu, z)
    o = a + BANT_DIS
    y.yuz([p(-u, z0, o), p(u, z0, o), p(u, z1, o), p(-u, z1, o)], 1,
          [(0, 0), (1, 0), (1, 1), (0, 1)], (nx, ny, 0))
    y.yuz([p(-u, z1, a), p(u, z1, a), p(u, z1, o), p(-u, z1, o)], 1,
          [(0, 1), (1, 1), (1, 1), (0, 1)], (0, 0, 1))
    y.yuz([p(-u, z0, a), p(u, z0, a), p(u, z0, o), p(-u, z0, o)], 1,
          [(0, 0), (1, 0), (1, 0), (0, 0)], (0, 0, -1))
    y.yuz([p(-u, z0, a), p(-u, z1, a), p(-u, z1, o), p(-u, z0, o)], 1,
          [(0, 0), (0, 1), (0, 1), (0, 0)], (-rx, -ry, 0))
    y.yuz([p(u, z0, a), p(u, z1, a), p(u, z1, o), p(u, z0, o)], 1,
          [(1, 0), (1, 1), (1, 1), (1, 0)], (rx, ry, 0))


def direk(y, cx=0.0):
    # 0.6x0.6, yükseklik 1.25: süpürgelik, gövde, kapak, basık piramit, küçük top
    a = 0.3
    s = a + SUP_TASMA
    kutu(y, cx - s, cx + s, -s, s, 0.0, SUP_H)
    kutu(y, cx - a, cx + a, -a, a, SUP_H, 1.0)
    k = a + KAPAK_TASMA
    kutu(y, cx - k, cx + k, -k, k, 1.0, 1.08, MI['kapak'], alt=True)
    z1, z2, b = 1.08, 1.17, 0.08
    for nx, ny in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        rx, ry = -ny, nx
        y.yuz([(cx + nx * a - rx * a, ny * a - ry * a, z1), (cx + nx * a + rx * a, ny * a + ry * a, z1),
               (cx + nx * b + rx * b, ny * b + ry * b, z2), (cx + nx * b - rx * b, ny * b - ry * b, z2)],
              MI['kapak'], None, (nx, ny, 0.5))
        panel(y, cx, nx, ny, a)
    y.yuz([(cx - b, -b, z2), (cx + b, -b, z2), (cx + b, b, z2), (cx - b, b, z2)], MI['kapak'], None, (0, 0, 1))
    s = bmesh.ops.create_icosphere(y.bm, subdivisions=1, radius=0.04,
                                   matrix=Matrix.Translation((cx, 0.0, 1.21)))
    for f in {f for v in s['verts'] for f in v.link_faces}:
        f.material_index = MI['kapak']
    if MI['bant'] != 1:
        for f in y.bm.faces:
            if f.material_index == 1:
                f.material_index = MI['bant']


def direk_parca():
    y = Yapi()
    direk(y)
    return y


def kapi_parca():
    # Direk merkezleri x=±1.3, 2 m açıklık, üstü boş
    y = Yapi()
    direk(y, -1.3)
    direk(y, 1.3)
    return y


def saksi_parca():
    # Yükseklik 0.6; üstte kenar çerçevesi, 0.3 derinde toprak yüzeyi
    y = duz_parca(2.0, 0.5, (0.18, 0.42), kapak=False)
    ic, zk, ust, top = 0.12, 0.5, 0.6, 0.3
    k = T / 2 + KAPAK_TASMA
    for s in (-1, 1):
        kutu(y, -1.0, 1.0, min(s * ic, s * k), max(s * ic, s * k), zk, ust, MI['kapak'], alt=True)
        kutu(y, min(s * (1 - ic), s * 1.0), max(s * (1 - ic), s * 1.0), -ic, ic, zk, ust, MI['kapak'])
        y.yuz([(-1 + ic, s * ic, top), (1 - ic, s * ic, top), (1 - ic, s * ic, zk), (-1 + ic, s * ic, zk)],
              0, None, (0, -s, 0))
        y.yuz([(s * (1 - ic), -ic, top), (s * (1 - ic), ic, top), (s * (1 - ic), ic, zk), (s * (1 - ic), -ic, zk)],
              0, None, (-s, 0, 0))
    y.yuz([(-1 + ic, -ic, top), (1 - ic, -ic, top), (1 - ic, ic, top), (-1 + ic, ic, top)], 2, None, (0, 0, 1))
    return y


def parca_listesi():
    # (ad, yapıcı, bağlantı noktaları [(x, y, yön_derece)])
    return [
        ('MOD_Wall_Straight_1m', lambda: duz_parca(1.0), [(-0.5, 0, 180), (0.5, 0, 0)]),
        ('MOD_Wall_Straight_2m', lambda: duz_parca(2.0), [(-1, 0, 180), (1, 0, 0)]),
        ('MOD_Wall_Straight_4m', lambda: duz_parca(4.0), [(-2, 0, 180), (2, 0, 0)]),
        ('MOD_Wall_Corner', kose_parca, [(1, 0, 0), (0, 1, 90)]),
        ('MOD_Wall_T', lambda: t_parca(False), [(1, 0, 0), (-1, 0, 180), (0, 1, 90)]),
        ('MOD_Wall_Cross', lambda: t_parca(True), [(1, 0, 0), (-1, 0, 180), (0, 1, 90), (0, -1, 270)]),
        ('MOD_Wall_Curve90_r2', kavis_parca, [(-1, -1, 180), (1, 1, 90)]),
        ('MOD_Wall_End', uc_parca, [(-0.5, 0, 180)]),
        ('MOD_Pillar', direk_parca, [(0, 0, 0), (0, 0, 90), (0, 0, 180), (0, 0, 270)]),
        ('MOD_Gate_2m', kapi_parca, [(-1.6, 0, 180), (1.6, 0, 0)]),
        ('MOD_Wall_Planter_2m', saksi_parca, [(-1, 0, 180), (1, 0, 0)]),
        ('MOD_Wall_Low_2m', lambda: duz_parca(2.0, 0.45, (0.12, 0.33)), [(-1, 0, 180), (1, 0, 0)]),
    ]


# ---------- temalar: belirlenimci LCG, desen plakaları, küçük ekler ----------
class Lcg:
    def __init__(self, metin):
        self.d = (zlib.crc32(metin.encode('utf-8')) & 0x7fffffff) or 1

    def sayi(self):
        self.d = (self.d * 1103515245 + 12345) & 0x7fffffff
        return self.d / 2147483648.0

    def ara(self, a, b):
        return a + (b - a) * self.sayi()

    def tam(self, a, b):
        return min(b, a + int(self.sayi() * (b - a + 1)))


def ayarla(tm):
    bant = tm is None or bool(tm['bant'])
    MI['kapak'] = 0 if tm is None else EKM['kapak']
    MI['bant'] = 1 if bant else 0
    AYAR['bant'] = bant
    AYAR['bevel'] = BEVEL if tm is None else tm.get('bevel', BEVEL)


def tema_malzemeleri(tm, resim):
    gri = (0.5, 0.5, 0.5)
    liste = [(TAS, tm['tas'], 0.8), (SUES, tm['bant'] or tm['tas'], 0.6), (TOPRAK, (0.18, 0.11, 0.06), 0.95),
             ('MAT_Kapak', tm['kapak'], 0.75), ('MAT_Desen_A', tm.get('a', gri), 0.5),
             ('MAT_Desen_B', tm.get('b', gri), 0.5), ('MAT_Yosun', (0.24, 0.42, 0.12), 0.95),
             ('MAT_Yaprak', (0.08, 0.26, 0.07), 0.8), ('MAT_Saksi', (0.66, 0.30, 0.16), 0.85),
             ('MAT_Cicek_1', (0.90, 0.15, 0.20), 0.6), ('MAT_Cicek_2', (0.98, 0.80, 0.15), 0.6),
             ('MAT_Cicek_3', (0.75, 0.35, 0.85), 0.6), ('MAT_Isik', (1.0, 0.82, 0.35), 0.4),
             ('MAT_Catlak', (0.12, 0.10, 0.09), 0.9), ('MAT_Cakil', (0.45, 0.43, 0.40), 0.9),
             ('MAT_Saman', (0.86, 0.74, 0.40), 0.9)]
    matlar = [malzeme(ad, r, p, resim if ad == SUES and tm['bant'] else None) for ad, r, p in liste]
    isik_yap(matlar[EKM['isik']])
    return matlar


def yer(yol, s, d, z=0.0):
    # Yol üzerinde s, yanal d noktası; istasyonlar arası doğrusal (kirişler yüzeylerle paralel kalır)
    sl, st = yol['sl'], yol['st']
    i = min(max(bisect.bisect_right(sl, s) - 1, 0), len(sl) - 2)
    a, b = st[i], st[i + 1]
    t = 0.0 if b[0] - a[0] < 1e-12 else (s - a[0]) / (b[0] - a[0])
    ax, ay = a[1] + a[3] * d, a[2] + a[4] * d
    bx, by = b[1] + b[3] * d, b[2] + b[4] * d
    return (ax + (bx - ax) * t, ay + (by - ay) * t, z)


def kirp(poly, a, b):
    # (s, z) dışbükey çokgeni a <= s <= b aralığına kırp
    def yari(pl, f):
        out = []
        for i in range(len(pl)):
            p, q = pl[i], pl[(i + 1) % len(pl)]
            fp, fq = f(p), f(q)
            if fp >= 0:
                out.append(p)
            if (fp < 0) != (fq < 0):
                t = fp / (fp - fq)
                out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        return out
    poly = yari(poly, lambda p: p[0] - a)
    return yari(poly, lambda p: b - p[0]) if poly else poly


def yuzey(y, yol, sz, d, mat):
    # Yan yüze paralel, yanal d'de dikey yüz; (s, z) noktaları
    m = sum(p[0] for p in sz) / len(sz)
    c0, c1 = yer(yol, m, 0.0), yer(yol, m, d)
    return y.yuz([yer(yol, s, d, z) for s, z in sz], mat, None, (c1[0] - c0[0], c1[1] - c0[1], 0.0))


def yatay(y, yol, sd, z, mat):
    return y.yuz([yer(yol, s, d, z) for s, d in sd], mat, None, (0, 0, 1))


def plaka(y, yol, poly, d, mat):
    # İnce desen plakası: kesim noktalarında bölünür, uçlardan 0.002 içeride kırpılır
    smin, smax = min(p[0] for p in poly), max(p[0] for p in poly)
    lo, hi = 0.002, yol['uz'] - 0.002
    kes = yol['kesim']
    for a, b in zip(kes, kes[1:]):
        a2, b2 = max(a, lo, smin), min(b, hi, smax)
        if b2 - a2 < 1e-4:
            continue
        q = kirp(poly, a2, b2)
        if len(q) >= 3:
            yuzey(y, yol, q, d, mat)


def desen_ekle(y, tm, bant_desen=True):
    # Bant (ya da tuğla gövde) yüzünün 0.005 önüne plakalar; desen birimi dünya metresine hizalı
    ds = tm.get('desen')
    if not ds or ds == 'duz' or (ds != 'tugla' and not bant_desen):
        return
    A, B = EKM['a'], EKM['b']
    for yol in y.yollar:
        w0, sg = yol['w0'], yol['sgn']
        wa, wb = sorted((w0, w0 + sg * yol['uz']))
        b0, b1 = yol['b0'], yol['b1']
        zm = (b0 + b1) / 2
        el = []

        def adimlar(br):
            return range(int(math.floor(wa / br)) - 1, int(math.ceil(wb / br)) + 1)
        if ds == 'cini':
            h = min(0.22, b1 - b0 - 0.04)
            for k in adimlar(0.25):
                w1, w2 = 0.25 * k + 0.015, 0.25 * k + 0.235
                el.append(([(w1, zm - h / 2), (w2, zm - h / 2), (w2, zm + h / 2), (w1, zm + h / 2)],
                           A if k % 2 == 0 else B))
        elif ds == 'serit2':
            for z in (b0 + 0.05, b1 - 0.075):
                el.append(([(wa, z), (wb, z), (wb, z + 0.025), (wa, z + 0.025)], A))
        elif ds == 'eskenar':
            hh, hw = min(0.15, (b1 - b0) / 2 - 0.03), 0.2
            for k in adimlar(0.5):
                wc = 0.5 * k + 0.25
                el.append(([(wc - hw, zm), (wc, zm - hh), (wc + hw, zm), (wc, zm + hh)], A if k % 2 == 0 else B))
        elif ds == 'tugla':
            zs, z = [], SUP_H
            while z < yol['ust'] - 0.03:
                zs.append(z)
                z += 0.075
            zs.append(yol['ust'])
            for i in range(len(zs) - 1):
                z0, z1 = zs[i], zs[i + 1]
                if i > 0:
                    el.append(([(wa, z0 - 0.006), (wb, z0 - 0.006), (wb, z0 + 0.006), (wa, z0 + 0.006)], A))
                off = 0.125 if i % 2 else 0.0
                for k in adimlar(0.25):
                    w = 0.25 * k + off
                    el.append(([(w - 0.006, z0), (w + 0.006, z0), (w + 0.006, z1), (w - 0.006, z1)], A))
        d = T / 2 + (0.005 if ds == 'tugla' else BANT_DIS + 0.005)
        for t in yol['taraflar']:
            for poly, mat in el:
                plaka(y, yol, [((w - w0) * sg, z) for w, z in poly], t * d, mat)


def yol_sec(yollar, rng):
    r = rng.sayi() * sum(yl['uz'] for yl in yollar)
    for yl in yollar:
        r -= yl['uz']
        if r <= 0:
            return yl
    return yollar[-1]


def konum_sec(yl, rng, r):
    # Birleşim uçlarından en az 0.2 m, köşe/kavşaktan uzak bir s
    lo, hi = 0.2 + r, yl['uz'] - 0.2 - r
    if hi < lo:
        return None
    for _ in range(8):
        s = rng.ara(lo, hi)
        if all(abs(s - kk) > 0.3 + r for kk in yl['kose']):
            return s
    return None


def top_ekle(y, p, r, mat, olcek=(1.0, 1.0, 1.0), aci=0.0):
    m = Matrix.Translation(p) @ Matrix.Rotation(aci, 4, 'Z') @ Matrix.Diagonal((olcek[0], olcek[1], olcek[2], 1.0))
    s = bmesh.ops.create_icosphere(y.bm, subdivisions=1, radius=r, matrix=m)
    for f in {f for v in s['verts'] for f in v.link_faces}:
        f.material_index = mat


def fener(y, cx):
    m = EKM['catlak']
    kutu(y, cx - 0.025, cx + 0.025, -0.025, 0.025, 1.17, 1.30, EKM['kapak'])
    kutu(y, cx - 0.075, cx + 0.075, -0.075, 0.075, 1.30, 1.32, m, alt=True)
    kutu(y, cx - 0.055, cx + 0.055, -0.055, 0.055, 1.32, 1.44, EKM['isik'])
    kutu(y, cx - 0.085, cx + 0.085, -0.085, 0.085, 1.44, 1.46, m, alt=True)
    b = 0.085
    for nx, ny in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        rx, ry = -ny, nx
        y.yuz([(cx + nx * b - rx * b, ny * b - ry * b, 1.46), (cx + nx * b + rx * b, ny * b + ry * b, 1.46),
               (cx, 0.0, 1.53)], m, None, (nx, ny, 0.5))


def saksi_koy(y, yl, s, rng):
    z0, z1 = yl['yuk'], yl['yuk'] + 0.18
    kd = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    alt = [yer(yl, s + a * 0.06, b * 0.06, z0) for a, b in kd]
    ust = [yer(yl, s + a * 0.09, b * 0.09, z1) for a, b in kd]
    c = yer(yl, s, 0.0)
    for j in range(4):
        q = [alt[j], alt[(j + 1) % 4], ust[(j + 1) % 4], ust[j]]
        y.yuz(q, EKM['saksi'], None, (sum(p[0] for p in q) / 4 - c[0], sum(p[1] for p in q) / 4 - c[1], 0.0))
    y.yuz(ust, EKM['toprak'], None, (0, 0, 1))
    top_ekle(y, yer(yl, s, 0.0, z1 + 0.02), 0.065, EKM['yaprak'], (1.0, 1.0, 0.6))
    for _ in range(rng.tam(3, 5)):
        a, rr = rng.ara(0.0, 2 * math.pi), rng.ara(0.02, 0.05)
        p = yer(yl, s + math.cos(a) * rr, math.sin(a) * rr, z1 + rng.ara(0.05, 0.09))
        top_ekle(y, p, rng.ara(0.03, 0.042), EKM['cicek'][rng.tam(0, 2)])


def kirik(y, yl, s, sg):
    # Kapak taşının üst kenarında küçük koyu kırık pahı
    k, bv, z, e, m = T / 2 + KAPAK_TASMA, AYAR['bevel'], yl['yuk'], 0.002, EKM['catlak']
    c0, c1 = yer(yl, s, 0.0), yer(yl, s, sg)
    y.yuz([yer(yl, s - 0.04, sg * (k - bv + e), z + e), yer(yl, s + 0.05, sg * (k - bv + e), z + e),
           yer(yl, s + 0.03, sg * (k + e), z - bv + e), yer(yl, s - 0.03, sg * (k + e), z - bv + e)],
          m, None, (c1[0] - c0[0], c1[1] - c0[1], 1.0))
    yatay(y, yl, [(s - 0.04, sg * (k - bv)), (s + 0.05, sg * (k - bv)), (s + 0.01, sg * (k - bv - 0.035))], z + e, m)
    yuzey(y, yl, [(s - 0.03, z - bv), (s + 0.03, z - bv), (s, z - bv - 0.03)], sg * (k + e), m)


def ek_yosun(y, yollar, rng, sus, k):
    tot = sum(yl['uz'] for yl in yollar)
    for _ in range(max(1, min(12, int(tot * sus * k * 0.75 + 0.5)))):
        yl = yol_sec(yollar, rng)
        r = rng.ara(0.075, 0.175)
        s = konum_sec(yl, rng, r)
        if s is None:
            continue
        f = [rng.ara(0.7, 1.0) for _ in range(7)]
        if yl['kapak'] and rng.sayi() < 0.5:
            rl = min(r, T / 2 + KAPAK_TASMA - AYAR['bevel'] - 0.01)
            yatay(y, yl, [(s + math.cos(2 * math.pi * j / 7) * r * f[j], math.sin(2 * math.pi * j / 7) * rl * f[j])
                          for j in range(7)], yl['yuk'] + 0.003, EKM['yosun'])
        else:
            sg = -1 if rng.sayi() < 0.5 else 1
            dc, rl = sg * (T / 2 + SUP_TASMA - 0.01), r * 0.6
            yatay(y, yl, [(s + math.cos(math.pi * j / 6) * r * f[j], dc + sg * math.sin(math.pi * j / 6) * rl * f[j])
                          for j in range(7)], 0.003, EKM['yosun'])


def ek_sarmasik(y, yollar, rng, sus):
    for _ in range(min(4, 2 + int(rng.sayi() * (1 + 2 * sus)))):
        yl = yol_sec(yollar, rng)
        s = konum_sec(yl, rng, 0.06)
        if s is None:
            continue
        z = yl['ust'] - 0.01
        L = min(rng.ara(0.25, 0.55), yl['ust'] - SUP_H - 0.08)
        ph, j = rng.ara(0.0, 6.28), 0
        while j * 0.045 <= L:
            sc, zc = s + 0.02 * math.sin(ph + 1.7 * j), z - j * 0.045
            e = 0.024 + 0.006 * math.sin(ph * 2 + j)
            yuzey(y, yl, [(sc - e, zc), (sc, zc - 0.035), (sc + e, zc), (sc, zc + 0.03)],
                  -(T / 2 + 0.022 + 0.002 * (j % 2)), EKM['yaprak'])
            j += 1


def ek_saksi(y, yollar, rng, sus):
    for yl in yollar:
        if not yl['kapak']:
            continue
        m = min(int(yl['uz'] + 1e-6), int(yl['uz'] * sus + 0.5))
        lo, hi = 0.29, yl['uz'] - 0.29
        if m <= 0 or hi <= lo:
            continue
        for i in range(m):
            a, b = lo + (hi - lo) * i / m, lo + (hi - lo) * (i + 1) / m
            s = rng.ara(a + 0.09, b - 0.09) if b - a > 0.18 else (a + b) / 2
            if all(abs(s - kk) > 0.39 for kk in yl['kose']):
                saksi_koy(y, yl, s, rng)


def ek_catlak(y, yollar, rng, sus):
    for i in range(1 + (1 if rng.sayi() < sus else 0)):
        yl = yol_sec(yollar, rng)
        s = konum_sec(yl, rng, 0.08)
        if s is None:
            continue
        sg = -1 if rng.sayi() < 0.5 else 1
        if AYAR['bant']:
            bolge = max([(SUP_H + 0.02, yl['b0'] - 0.02), (yl['b1'] + 0.02, yl['ust'] - 0.02)],
                        key=lambda q: q[1] - q[0])
        else:
            bolge = (SUP_H + 0.05, yl['ust'] - 0.05)
        h = bolge[1] - bolge[0]
        if h >= 0.08:
            L = min(rng.ara(0.12, 0.3), h - 0.02)
            zt = bolge[1] - rng.ara(0.0, h - L)
            pts = [(s + rng.ara(-0.025, 0.025), zt - L * j / 4) for j in range(5)]
            for (s1, z1), (s2, z2) in zip(pts, pts[1:]):
                yuzey(y, yl, [(s1 - 0.004, z1), (s1 + 0.004, z1), (s2 + 0.004, z2), (s2 - 0.004, z2)],
                      sg * (T / 2 + 0.007), EKM['catlak'])
        if i == 0 and yl['kapak']:
            kirik(y, yl, s, sg)


def ek_cakil(y, yollar, rng, sus):
    for _ in range(min(6, 3 + int(rng.sayi() * (1 + 3 * sus)))):
        yl = yol_sec(yollar, rng)
        r = rng.ara(0.025, 0.06)
        s = konum_sec(yl, rng, r)
        if s is None:
            continue
        sg = -1 if rng.sayi() < 0.5 else 1
        d = sg * (T / 2 + SUP_TASMA + r + rng.ara(0.0, 0.06))
        sz = rng.ara(0.5, 0.75)
        top_ekle(y, yer(yl, s, d, r * sz * 0.7), r, EKM['cakil'], (1.0, rng.ara(0.7, 1.0), sz), rng.ara(0.0, math.pi))


def ek_saman(y, yollar, rng, sus):
    for yl in yollar:
        if not yl['kapak']:
            continue
        for _ in range(min(3, max(1, int(yl['uz'] * sus * 0.75 + 0.5)))):
            s = konum_sec(yl, rng, 0.22)
            if s is None:
                continue
            for j in range(rng.tam(6, 9)):
                cs, cd = s + rng.ara(-0.04, 0.04), rng.ara(-0.06, 0.06)
                a, L, w = rng.ara(-0.35, 0.35), rng.ara(0.22, 0.34), 0.012
                ux, uy = math.cos(a), math.sin(a)
                pts = [(cs + sx * ux * L / 2 - sy * uy * w / 2, cd + sx * uy * L / 2 + sy * ux * w / 2)
                       for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                yatay(y, yl, pts, yl['yuk'] + 0.003 + 0.0015 * j, EKM['saman'])


def ekler_ekle(y, ad, tm, rng, sus):
    if sus <= 0:
        return
    yollar = [yl for yl in y.yollar if yl['ek']]
    for ek, k in tm['ekler'].items():
        if ek == 'fener':
            for cx in FENER.get(ad, ()):
                fener(y, cx)
        elif yollar:
            if ek == 'yosun':
                ek_yosun(y, yollar, rng, sus, k)
            else:
                {'sarmasik': ek_sarmasik, 'saksi': ek_saksi, 'catlak': ek_catlak, 'cakil': ek_cakil,
                 'saman': ek_saman}[ek](y, yollar, rng, sus)


# ---------- dışa aktarım / denetim ----------
def disa_aktar(o, yol):
    vl = bpy.context.view_layer
    for x in list(vl.objects):
        if x is not None:
            x.select_set(False)
    o.select_set(True)
    vl.objects.active = o
    bpy.ops.export_scene.gltf(filepath=yol, export_format='GLB', use_selection=True,
                              export_apply=True, export_yup=True)


def uc_kume(me, x):
    return {(round(v.co.y, 4), round(v.co.z, 4)) for v in me.vertices if abs(v.co.x - x) < 1e-4}


# ---------- önizleme ----------
def dunya_kur(sahne):
    w = sahne.world or bpy.data.worlds.new('World')
    sahne.world = w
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
        bg.inputs['Color'].default_value = (0.62, 0.68, 0.78, 1.0)
        bg.inputs['Strength'].default_value = 0.7


def don(x, y, r):
    c, s = round(math.cos(math.radians(r)), 12), round(math.sin(math.radians(r)), 12)
    return (c * x - s * y, s * x + c * y)


def onizleme(kayit, meshler, cikis, hatalar):
    sahne = bpy.context.scene
    kol_s = sahne.collection
    gos = []

    def koy(ad, x, y, r=0.0):
        o = bpy.data.objects.new('ONZ_{}_{:02d}'.format(ad, len(gos) + 1), meshler[ad])
        kol_s.objects.link(o)
        o.location = (x, y, 0.0)
        o.rotation_euler = (0.0, 0.0, math.radians(r))
        gos.append(o)

    # Üst: bütün parçalar iki satırda aralıklı
    bb = {k['ad']: k['bbox'] for k in kayit}
    adlar = [k['ad'] for k in kayit]
    for bas, ys in ((0, 11.5), (6, 15.0)):
        x = -1.0
        for ad in adlar[bas:bas + 6]:
            mn, mx = bb[ad]['min'], bb[ad]['max']
            koy(ad, x - mn[0], ys - (mn[1] + mx[1]) / 2)
            x += mx[0] - mn[0] + 1.0
    # Alt: bağlantı noktalarıyla zincirlenen kapalı avlu
    bag = {k['ad']: k['baglanti'] for k in kayit}

    def tak(ad, p, h, gi):
        e = bag[ad][gi]
        r = (h + 180 - e['yon_derece']) % 360
        ex, ey = don(e['x'], e['y'], r)
        o = (p[0] - ex, p[1] - ey)
        koy(ad, o[0], o[1], r)
        return o, r

    def nokta(ad, o, r, i):
        c = bag[ad][i]
        cx, cy = don(c['x'], c['y'], r)
        return (o[0] + cx, o[1] + cy), (r + c['yon_derece']) % 360
    p, h, uc = (0.0, 0.0), 0.0, None
    for ad, gi, ci in AVLU:
        o, r = tak(ad, p, h, gi)
        p, h = nokta(ad, o, r, ci)
        if ad == 'MOD_Wall_T':
            uc = nokta(ad, o, r, 0)
    if uc is not None:
        tak('MOD_Wall_End', uc[0], uc[1], 0)
    if math.hypot(p[0], p[1]) > 1e-4 or abs(((h + 180) % 360) - 180) > 1e-6:
        hatalar.append('avlu kapanmadı: {} {}'.format(p, h))

    cek(gos, os.path.join(cikis, 'kit-onizleme.png'), 1600, 900)


def cek(gos, yol, gen, yuk):
    # Gri zemin + ortografik 3/4 kamera + güneş; gos nesnelerini kapsayan render
    sahne = bpy.context.scene
    kol_s = sahne.collection
    vl = bpy.context.view_layer
    vl.update()
    pts = [o.matrix_world @ Vector(c) for o in gos for c in o.bound_box]
    mn = Vector([min(q[i] for q in pts) for i in range(3)])
    mx = Vector([max(q[i] for q in pts) for i in range(3)])
    mer = (mn + mx) / 2
    # Gri zemin
    g = Yapi()
    g.yuz([(mer.x - 80, mer.y - 80, -0.002), (mer.x + 80, mer.y - 80, -0.002),
           (mer.x + 80, mer.y + 80, -0.002), (mer.x - 80, mer.y + 80, -0.002)], 0, None, (0, 0, 1))
    zo = bpy.data.objects.new('ENV_Zemin', mesh_yaz(g, 'ENV_Zemin', [malzeme(ZEMIN, (0.5, 0.5, 0.5), 0.9)]))
    kol_s.objects.link(zo)
    # Ortografik 3/4 kamera: bütün parçaları kapsar
    el, az = math.radians(38.0), math.radians(-35.0)
    v = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    rot = (-v).to_track_quat('-Z', 'Y')
    sag, ust = rot @ Vector((1.0, 0.0, 0.0)), rot @ Vector((0.0, 1.0, 0.0))
    ps = [(q - mer).dot(sag) for q in pts]
    pu = [(q - mer).dot(ust) for q in pts]
    cd = bpy.data.cameras.new('CAM_Kit')
    cd.type = 'ORTHO'
    cd.ortho_scale = max(max(ps) - min(ps), (max(pu) - min(pu)) * gen / yuk) * 1.08
    cd.clip_start = 0.1
    cd.clip_end = 500.0
    cam = bpy.data.objects.new('CAM_Kit', cd)
    kol_s.objects.link(cam)
    cam.location = mer + sag * ((max(ps) + min(ps)) / 2) + ust * ((max(pu) + min(pu)) / 2) + v * 100.0
    cam.rotation_euler = rot.to_euler()
    ld = bpy.data.lights.new('SUN_Kit', 'SUN')
    ld.energy = 3.5
    ld.color = (1.0, 0.93, 0.82)
    gu = bpy.data.objects.new('SUN_Kit', ld)
    kol_s.objects.link(gu)
    gu.rotation_euler = Vector((0.5, -0.7, -1.2)).normalized().to_track_quat('-Z', 'Y').to_euler()
    dunya_kur(sahne)
    try:
        sahne.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        sahne.render.engine = 'BLENDER_EEVEE_NEXT'
    sahne.camera = cam
    r = sahne.render
    r.resolution_x = gen
    r.resolution_y = yuk
    r.resolution_percentage = 100
    r.image_settings.file_format = 'PNG'
    r.filepath = yol
    bpy.ops.render.render(write_still=True)


def kamera_yonu():
    el, az = math.radians(38.0), math.radians(-35.0)
    v = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    return v, (-v).to_track_quat('-Z', 'Y')


def tema_onizleme(satirlar, cikis):
    # Her tema bir satır: 6 parça yan yana, satır başında koyu tema adı
    kol_s = bpy.context.scene.collection
    rot = kamera_yonu()[1].to_euler()
    yazi_m = malzeme('MAT_Yazi', (0.03, 0.03, 0.04), 0.9)
    gos = []
    for i, (t, kayit, meshler, _h) in enumerate(satirlar):
        yr = (len(satirlar) - 1 - i) * 3.0
        bb = {k['ad']: k['bbox'] for k in kayit}
        x = 0.0
        for ad in ONIZ_SATIR:
            mn, mx = bb[ad]['min'], bb[ad]['max']
            o = bpy.data.objects.new('ONZ_{}_{}'.format(t, ad), meshler[ad])
            kol_s.objects.link(o)
            o.location = (x - mn[0], yr - (mn[1] + mx[1]) / 2, 0.0)
            gos.append(o)
            x += mx[0] - mn[0] + 0.8
        cu = bpy.data.curves.new('TXT_' + t, 'FONT')
        cu.body = t
        cu.size = 0.5
        cu.align_x = 'RIGHT'
        cu.align_y = 'CENTER'
        cu.materials.append(yazi_m)
        to = bpy.data.objects.new('TXT_' + t, cu)
        kol_s.objects.link(to)
        to.location = (-0.6, yr, 0.45)
        to.rotation_euler = rot
        gos.append(to)
    cek(gos, os.path.join(cikis, 'temalar-onizleme.png'), 1800, 1200)


# ---------- ana akış ----------
def main():
    a = argumanlar()
    cikis = os.path.abspath(a.cikis)
    os.makedirs(cikis, exist_ok=True)
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    renk = [float(v) for v in a.tas_renk.split(',')]
    if len(renk) != 3:
        raise ValueError('--tas-renk r,g,b olmalı')
    resim = None
    if a.suesleme:
        resim = bpy.data.images.load(os.path.abspath(a.suesleme), check_existing=True)
        try:
            resim.pack()
        except Exception:
            pass
    if a.tema:
        tema_modu(a, cikis, resim)
        return
    matlar = [malzeme(TAS, renk, 0.8), malzeme(SUES, (0.20, 0.45, 0.70), 0.6, resim),
              malzeme(TOPRAK, (0.18, 0.11, 0.06), 0.95)]
    hatalar, kayit, meshler = kit_uret(cikis, matlar)
    if a.onizleme:
        try:
            onizleme(kayit, meshler, cikis, hatalar)
        except Exception as e:
            hatalar.append('önizleme: {}'.format(e))
    print('KIT: ' + json.dumps({'parca': len(kayit), 'toplam_ucgen': sum(k['ucgen'] for k in kayit),
                                'hatalar': hatalar}, ensure_ascii=False))


def kit_uret(cikis, matlar, tema='', tm=None, sus=0.5, bant_desen=True):
    # 12 parça: GLB + kit.json; tema verilirse desen plakaları ve ekler parçaya katılır
    sinir = UST_UCGEN if tm is None else TEMA_UST_UCGEN
    hatalar, kayit, meshler = [], [], {}
    for ad, yapici, bag in parca_listesi():
        y = yapici()
        ekn = []
        if tm is not None:
            desen_ekle(y, tm, bant_desen)
            n0 = len(y.bm.verts)
            ekler_ekle(y, ad, tm, Lcg(ad + '|' + tema), sus)
            ekn = [tuple(v.co) for v in list(y.bm.verts)[n0:]]
        me = mesh_yaz(y, ad, matlar)
        meshler[ad] = me
        o = bpy.data.objects.new(ad, me)
        bpy.context.scene.collection.objects.link(o)
        disa_aktar(o, os.path.join(cikis, ad + '.glb'))
        bpy.data.objects.remove(o, do_unlink=True)
        me.calc_loop_triangles()
        n = len(me.loop_triangles)
        if n > sinir:
            hatalar.append('{}: {} üçgen > {}'.format(ad, n, sinir))
        # Ekler birleşim uçlarına 0.15 m'den yaklaşmamalı (direkte bağlantı merkezde, ek tepede)
        if ekn and ad != 'MOD_Pillar':
            for bx, by, bd in bag:
                dx, dy = math.cos(math.radians(bd)), math.sin(math.radians(bd))
                if any((p[0] - bx) * dx + (p[1] - by) * dy > -0.15 for p in ekn):
                    hatalar.append('{}: ek birleşim ucuna 0.15 m içinde ({}, {})'.format(ad, bx, by))
        vs = [v.co for v in me.vertices]
        kayit.append({'ad': ad, 'ucgen': n,
                      'bbox': {'min': [round(min(v[i] for v in vs), 4) for i in range(3)],
                               'max': [round(max(v[i] for v in vs), 4) for i in range(3)]},
                      'baglanti': [{'x': x, 'y': y, 'yon_derece': d} for x, y, d in bag]})
    # Uç kesit denetimi: düz parçaların x=±L/2 uç kesitleri birebir aynı olmalı
    ref = None
    for ad, L in (('MOD_Wall_Straight_1m', 1.0), ('MOD_Wall_Straight_2m', 2.0), ('MOD_Wall_Straight_4m', 4.0)):
        for x in (-L / 2, L / 2):
            k = uc_kume(meshler[ad], x)
            if ref is None:
                ref = k
            if not k or k != ref:
                hatalar.append('uç kesit farklı: {} x={}'.format(ad, x))
    with open(os.path.join(cikis, 'kit.json'), 'w', encoding='utf-8') as f:
        json.dump({'parcalar': kayit}, f, ensure_ascii=False, indent=1)
    return hatalar, kayit, meshler


def tema_modu(a, cikis, resim):
    # --tema AD|hepsi: her tema <cikis>/<tema>/ altına 12 GLB + kit.json
    adlar = list(TEMALAR) if a.tema == 'hepsi' else [a.tema]
    for t in adlar:
        if t not in TEMALAR:
            raise ValueError('bilinmeyen tema: {} (seçenekler: {}, hepsi)'.format(t, ', '.join(TEMALAR)))
    sus = max(0.0, min(1.0, a.sus))
    satirlar, ortak = [], []
    for t in adlar:
        tm = TEMALAR[t]
        ayarla(tm)
        hedef = os.path.join(cikis, t)
        os.makedirs(hedef, exist_ok=True)
        matlar = tema_malzemeleri(tm, resim)
        hatalar, kayit, meshler = kit_uret(hedef, matlar, t, tm, sus, resim is None)
        # Sonraki tema aynı adları kullanabilsin; önizleme için meshler/malzemeler tema ekiyle saklanır
        for ad, me in meshler.items():
            me.name = ad + '.' + t
        for m in matlar:
            m.name = m.name + '.' + t
        satirlar.append((t, kayit, meshler, hatalar))
    ayarla(None)
    if a.onizleme:
        try:
            tema_onizleme(satirlar, cikis)
        except Exception as e:
            ortak.append('önizleme: {}'.format(e))
    for t, kayit, _m, hatalar in satirlar:
        print('KIT: ' + json.dumps({'tema': t, 'parca': len(kayit), 'toplam_ucgen': sum(k['ucgen'] for k in kayit),
                                    'hatalar': hatalar + ortak}, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except Exception:
        traceback.print_exc()
        sys.exit(1)
