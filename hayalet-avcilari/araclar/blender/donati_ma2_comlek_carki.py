# DON4: MA-2 Çömlekçi çarkı. Çark düşey eksen (Z) etrafında döner; yukarıdan bakılan elips ekran düzleminde döndürülünce çömlek takla atıyordu.
#   blender -b -P araclar/blender/donati_ma2_comlek_carki.py -- [kare=12] [cikti=www/gorsel] [onizleme]
# Dönüşün görünmesi için: çark yüzünde ışınsal oluklar, çömlekte sarmal parmak izi şeridi. Ölçüler orijinal parça resminden (157x107; 4x'te 628x428).
import bpy, math, os, sys, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donati_ortak as O

a = O.argumanlar()
N = int(a[0]) if a else 12
CIKTI = a[1] if len(a) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www', 'gorsel')
ONIZ = len(a) > 2
W, H, PPU = 157, 107, 25.0

sc = O.sifirla()
O.kamera(sc, W, H, PPU, yaw=0, elev=27)
bpy.data.objects['hedef'].location = (0, 0, 0.7)


def polar(nt, yap):
    """Nesne koordinatından (açı 0..1, yarıçap) -> renk."""
    return yap


def halka_ve_oluk(nt):
    tc = None
    return None


def tahta(nt):
    """Çark: açıya göre 3 olukla (pottaki 3 şeritle aynı dönüş periyodu) bölünmüş açık ahşap; yarıçapa göre 3 ince halka."""
    tc = O._dugum(nt, 'ShaderNodeTexCoord')
    ay = O._dugum(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], ay.inputs['Vector'])
    ang = O._dugum(nt, 'ShaderNodeMath', operation='ARCTAN2')
    nt.links.new(ay.outputs['Y'], ang.inputs[0])
    nt.links.new(ay.outputs['X'], ang.inputs[1])
    f1 = O._dugum(nt, 'ShaderNodeMath', operation='MULTIPLY')
    f1.inputs[1].default_value = 3 / (2 * math.pi)
    nt.links.new(ang.outputs['Value'], f1.inputs[0])
    fr = O._dugum(nt, 'ShaderNodeMath', operation='FRACT')
    nt.links.new(f1.outputs['Value'], fr.inputs[0])
    uz = O._dugum(nt, 'ShaderNodeVectorMath', operation='LENGTH')
    nt.links.new(tc.outputs['Object'], uz.inputs[0])  # z de katılır; üst yüz z=0 civarı, yan yüzde değer büyür: yalnız üstte oluk istenir
    r2 = O._dugum(nt, 'ShaderNodeMath', operation='MULTIPLY')
    r2.inputs[1].default_value = 1.15
    nt.links.new(uz.outputs['Value'], r2.inputs[0])
    fr2 = O._dugum(nt, 'ShaderNodeMath', operation='FRACT')
    nt.links.new(r2.outputs['Value'], fr2.inputs[0])
    # renk: temel açık ahşap; açı bandı < 0.07 koyu; yarıçap bandı < 0.1 koyu
    k1 = O._dugum(nt, 'ShaderNodeValToRGB')
    k1.color_ramp.interpolation = 'CONSTANT'
    k1.color_ramp.elements[0].color = O.srgb(168, 124, 92)
    k1.color_ramp.elements[1].position = 0.09
    k1.color_ramp.elements[1].color = O.srgb(214, 168, 128)
    nt.links.new(fr.outputs['Value'], k1.inputs['Fac'])
    k2 = O._dugum(nt, 'ShaderNodeValToRGB')
    k2.color_ramp.interpolation = 'CONSTANT'
    k2.color_ramp.elements[0].color = O.srgb(184, 140, 104)
    k2.color_ramp.elements[1].position = 0.12
    k2.color_ramp.elements[1].color = (1, 1, 1, 1)
    nt.links.new(fr2.outputs['Value'], k2.inputs['Fac'])
    m = O._dugum(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    m.inputs[0].default_value = 1.0
    nt.links.new(k1.outputs['Color'], m.inputs[6])
    nt.links.new(k2.outputs['Color'], m.inputs[7])
    return m.outputs[2]


cark = O.cel('cark', tahta, ao_mesafe=0.8)
yan = O.cel('cark_yan', O.bant((178, 130, 100), (214, 160, 128), olcek=3.0, bozulma=1.5, yon='Z'))
kil = O.cel('kil', O.seritler([(205, 118, 52), (230, 140, 66), (214, 124, 56), (238, 152, 76)], 3.0, 0.0, [0, 0.12, 0.5, 0.62]), ao_mesafe=0.8)
kil_ic = O.cel('kil_ic', O.renk(160, 84, 36))

donen = O.bos(sc, 'donen')
# çark: z -0.9..0 (üst yüz z=0)
O.cubuk(sc, 'cark', (0, 0, -0.9), (0, 0, 0), 3.0, cark, 0, PPU, donen, seg=64)
# yan yüz için ayrı malzeme: yan poligonlar (normali yatay) yan'a
ob = bpy.data.objects['cark']
ob.data.materials.append(yan)
for p in ob.data.polygons:
    if abs(p.normal.z) < 0.5:
        p.material_index = 1


def comlek():
    prof = [(0.0, 0.0), (0.95, 0.0), (1.2, 0.12), (1.42, 0.55), (1.5, 1.05), (1.42, 1.55), (1.15, 1.95), (1.08, 2.1),
            (1.22, 2.2), (1.26, 2.32), (1.12, 2.4), (0.98, 2.3), (0.94, 2.0), (0.9, 1.75), (0.0, 1.75)]
    seg = 40
    me = bpy.data.meshes.new('comlek')
    vs, fs, uv = [], [], []
    for pi, (r, z) in enumerate(prof):
        for s in range(seg):
            t = 2 * math.pi * s / seg
            vs.append((r * math.cos(t), r * math.sin(t), z))
    for pi in range(len(prof) - 1):
        for s in range(seg):
            a_, b_ = pi * seg + s, pi * seg + (s + 1) % seg
            fs.append((a_, b_, b_ + seg, a_ + seg))
    me.from_pydata(vs, [], fs)
    me.update()
    # UV: u = açı, v = profil sırası
    uvl = me.uv_layers.new(name='UV')
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            s = vi % seg
            u = s / seg
            if poly.loop_indices[0] != li and s == 0:
                u = 1.0
            uvl.data[li].uv = (u, (vi // seg) / (len(prof) - 1))
    o = bpy.data.objects.new('comlek', me)
    sc.collection.objects.link(o)
    me.materials.append(kil)
    o.parent = donen
    for p in me.polygons:
        p.use_smooth = True
    me.use_auto_smooth = True
    me.auto_smooth_angle = math.radians(50)
    # dış yüzey normalleri dışa bakacak şekilde: gerekirse çevir
    bpy.context.view_layer.update()
    return o


c = comlek()
import bmesh
bm = bmesh.new()
bm.from_mesh(c.data)
bm.normal_update()
# normaller dışa mı? (yan orta halkada yüzey normali yarıçap yönünde olmalı)
f = max(bm.faces, key=lambda q: q.calc_center_median().length)
if f.normal.dot(mathutils.Vector((f.calc_center_median().x, f.calc_center_median().y, 0))) < 0:
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
bm.to_mesh(c.data)
bm.free()

if ONIZ:
    sc.render.filepath = os.path.join(CIKTI, '_onizleme_ma2.png')
    bpy.ops.render.render(write_still=True)
else:
    O.kareleri_uret(sc, donen, N, lambda i, n: (0, 0, 2 * math.pi * i / n), CIKTI, 'donati-ma-2-parca-k', (W, H))
