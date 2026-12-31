# DON4: GB-2 Rüzgâr ölçer (kepçeli anemometre). Kepçeler DÜŞEY eksen (Z) etrafında döner; ekran düzleminde döndürmek tabanı da savuruyordu.
#   blender -b -P araclar/blender/donati_gb2_ruzgar_olcer.py -- [kare=8] [cikti=www/gorsel] [onizleme]
# Üç kepçe 120 derece arayla özdeş: kare dizisi dönüşün 1/3'ünü kaplar (donati_veri.EKS: [kare, simetri=3]).
# Ölçüler orijinal parça resminden (155x124; 4x'te 620x496; 100 px = 1 birim); kamera 35 derece yukarıdan bakar.
import bpy, math, os, sys, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donati_ortak as O

a = O.argumanlar()
N = int(a[0]) if a else 8
CIKTI = a[1] if len(a) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www', 'gorsel')
ONIZ = len(a) > 2
W, H, PPU = 155, 124, 25.0
SIM = 3

sc = O.sifirla()
O.kamera(sc, W, H, PPU, yaw=0, elev=35)
bpy.data.objects['hedef'].location = (0, 0, -0.26 / math.cos(math.radians(35)))
metal = O.cel('metal', O.renk(214, 204, 190), ao_mesafe=0.6)
metal2 = O.cel('metal2', O.renk(172, 160, 146), ao_mesafe=0.6)
ic = O.cel('kepce_ic', O.renk(150, 138, 126), ao_mesafe=0.5, ao_gucu=0.5)
civi = O.cel('civi', O.renk(120, 112, 104))

# sabit: taban, boyun, gövde (dönmez)


def dikey(ad, r, z0, z1, mat, ebeveyn=None, seg=36):
    return O.cubuk(sc, ad, (0, 0, z0), (0, 0, z1), r, mat, 0, PPU, ebeveyn, seg=seg)


dikey('taban', 0.78, -2.65, -1.85, metal, seg=40)
dikey('halka', 0.84, -2.40, -2.22, metal2, seg=40)
dikey('boyun', 0.52, -1.85, -1.45, metal2)
dikey('govde', 0.27, -1.45, -0.1, metal)
for k in range(3):
    ac = math.radians(70 + 110 * k)
    O.kure(sc, f'civi{k}', 0.06, (0.72 * math.cos(ac), -0.72 * math.sin(ac) - 0.1, -2.5), civi, 0, PPU)

donen = O.bos(sc, 'donen')
O.kure(sc, 'merkez', 0.58, (0, 0, 0), metal, 0, PPU, donen)
O.cubuk(sc, 'mil', (0, 0, 0.3), (0, 0, 0.62), 0.16, metal2, 0, PPU, donen)


def kepce(ad, aci):
    """Yarım küre kabuk; ağzı dönüş yönüne (ccw teğet) bakar. aci: Z çevresinde konum açısı (rad)."""
    kol_r, r = 2.2, 0.8
    cx, cy = kol_r * math.cos(aci), kol_r * math.sin(aci)
    O.cubuk(sc, ad + '_kol', (0.45 * math.cos(aci), 0.45 * math.sin(aci), 0), ((kol_r - r + 0.06) * math.cos(aci), (kol_r - r + 0.06) * math.sin(aci), 0), 0.14, metal2, 0, PPU, donen, seg=20)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r)
    o = bpy.context.active_object
    o.name = ad
    me = o.data
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x > 0.001], context='VERTS')  # +X yarısı atılır: ağız +X'te
    bm.to_mesh(me)
    bm.free()
    o.data.materials.append(metal)
    o.data.materials.append(ic)
    s = o.modifiers.new('kabuk', 'SOLIDIFY')
    s.thickness = 0.09
    s.offset = -1.0
    s.material_offset = 1
    s.material_offset_rim = 0
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='kabuk')
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.use_auto_smooth = True
    o.data.auto_smooth_angle = math.radians(40)
    # ağız +X (yerel); teğet yönüne (ccw) çevir: konum açısı + 90 derece
    o.rotation_euler = (0, 0, aci + math.radians(90))
    o.location = (cx, cy, 0)
    o.parent = donen
    return o


BAS = [90, 210, 330]
for k, ac in enumerate(BAS):
    kepce(f'kepce{k}', math.radians(ac))

if ONIZ:
    sc.render.filepath = os.path.join(CIKTI, '_onizleme_gb2.png')
    bpy.ops.render.render(write_still=True)
else:
    O.kareleri_uret(sc, donen, N, lambda i, n: (0, 0, 2 * math.pi / SIM * i / n), CIKTI, 'donati-gb-2-parca-k', (W, H))
