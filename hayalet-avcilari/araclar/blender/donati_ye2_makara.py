# DON4: YE-2 Taraça makarası (kuyu makarası). Orijinal resimde ip bandı göbeği kesiyor, tekerlek mi silindir mi belli değildi;
# ekran düzleminde döndürülünce ip bandı pervane gibi savruluyordu. Burada makara YATAY ekseni (X) etrafında döner: iki flanş, aradaki
# oluğa sarılı ip, +X yüzünde delikli göbek. Flanşlardaki yuvarlak boşluklar ve ip bükümü dönüşü gösterir.
#   blender -b -P araclar/blender/donati_ye2_makara.py -- [kare=12] [cikti=www/gorsel] [onizleme]
# Orijinal parça 150x174 (4x'te 600x696; 100 px = 1 birim). Kamera 38 derece yanda.
import bpy, math, os, sys, mathutils
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donati_ortak as O

a = O.argumanlar()
N = int(a[0]) if a else 12
CIKTI = a[1] if len(a) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www', 'gorsel')
ONIZ = len(a) > 2
W, H, PPU = 150, 174, 25.0

sc = O.sifirla()
O.kamera(sc, W, H, PPU, yaw=38, elev=4)
CP = 0
ahsap = O.cel('ahsap', O.bant((148, 88, 44), (224, 144, 72), olcek=0.35, bozulma=0.6, yon='Y'))
ahsap2 = O.cel('ahsap2', O.bant((120, 74, 38), (190, 118, 60), olcek=0.5, bozulma=0.6, yon='Z'))
ip = O.cel('ip', O.seritler([(170, 112, 58), (232, 165, 90), (255, 190, 120), (236, 170, 95)], 16, 1.0, [0, 0.28, 0.5, 0.8]), ao_mesafe=0.5, ao_gucu=0.45)

donen = O.bos(sc, 'donen')
R, CORE, T, GAP = 3.15, 2.5, 0.38, 0.55  # flanş yarıçapı, oluk tabanı, flanş kalınlığı, flanşın merkez ekseni uzaklığı
fl = []
for ad, x in (('flansA', -GAP), ('flansB', GAP)):
    fl.append(O.silindir(sc, ad, R, x - T / 2, x + T / 2, ahsap, CP, PPU, donen, seg=64))
O.silindir(sc, 'oluk', CORE, -GAP, GAP, ahsap2, CP, PPU, donen, seg=64)
O.halka(sc, 'ip', 2.95, 0.5, (0, 0, 0), ip, CP, PPU, donen, mseg=64, nseg=20)
# göbek halkası (+X yüzünde)
hub = O.silindir(sc, 'gobek', 0.98, GAP + T / 2 - 0.02, GAP + T / 2 + 0.34, ahsap2, CP, PPU, donen, seg=40)
fl.append(hub)


def delik(o, yaricap, y, z, x0=-2.0, x1=2.0):
    c = O.silindir(sc, 'kesici', yaricap, x0, x1, ahsap, 0, PPU, None, konum=(0, y, z), seg=24)
    m = o.modifiers.new('b', 'BOOLEAN')
    m.operation = 'DIFFERENCE'
    m.object = c
    m.solver = 'FAST'
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='b')
    bpy.data.objects.remove(c)


for o in fl[:2]:
    for k in range(4):
        t = 2 * math.pi * k / 4
        delik(o, 0.72, 1.85 * math.cos(t), 1.85 * math.sin(t))
delik(fl[0], 0.45, 0, 0)
delik(fl[1], 0.45, 0, 0)
delik(hub, 0.45, 0, 0)
oluk = bpy.data.objects['oluk']
delik(oluk, 0.45, 0, 0)

if ONIZ:
    sc.render.filepath = os.path.join(CIKTI, '_onizleme_ye2.png')
    bpy.ops.render.render(write_still=True)
else:
    O.kareleri_uret(sc, donen, N, lambda i, n: (2 * math.pi * i / n, 0, 0), CIKTI, 'donati-ye-2-parca-k', (W, H))
