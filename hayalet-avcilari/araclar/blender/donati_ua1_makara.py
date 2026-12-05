# DON4: UA-1 Çıkrıklı kuyu makarası. Silindir kendi YATAY ekseni (X) etrafında döner; ip sarımları kayar, kol eksen çevresinde daire çizer.
#   blender -b -P araclar/blender/donati_ua1_makara.py -- [kare=10] [cikti=www/gorsel] [onizleme]
# Ölçüler orijinal parça resminden (198x108, 4x'te 792x432; 100 px = 1 birim). Kamera 15 derece yanda: orijinaldeki gibi flanşların yüzü görünür.
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donati_ortak as O

a = O.argumanlar()
N = int(a[0]) if a else 10
CIKTI = a[1] if len(a) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'www', 'gorsel')
ONIZ = len(a) > 2
W, H, PPU = 198, 108, 25.0

sc = O.sifirla()
O.kamera(sc, W, H, PPU, yaw=15, elev=5)
CP = 1.2  # çizgi kalınlığı (px, nihai boy)
ahsap = O.cel('ahsap', O.bant((150, 88, 44), (226, 146, 72), olcek=1.3, bozulma=2.0, yon='Y'))
ahsap2 = O.cel('ahsap2', O.bant((176, 112, 58), (224, 143, 72), olcek=1.8, bozulma=1.5, yon='Z'))
cekirdek = O.cel('cekirdek', O.renk(120, 76, 40))
ip = O.cel('ip', O.seritler([(170, 112, 58), (232, 165, 90), (255, 190, 120), (236, 170, 95)], 14, 1.0, [0, 0.28, 0.5, 0.8]), ao_mesafe=0.5, ao_gucu=0.45)

donen = O.bos(sc, 'donen')
# flanşlar (x: 3B), taban + göbek
O.silindir(sc, 'stub', 0.62, -3.83, 1.04, ahsap2, CP, PPU, donen, seg=32)
O.silindir(sc, 'flansL', 2.1, -2.82, -2.48, ahsap, CP, PPU, donen, seg=56)
O.silindir(sc, 'flansR', 2.1, 0.70, 1.04, ahsap, CP, PPU, donen, seg=56)
O.silindir(sc, 'ic', 1.38, -2.5, 0.72, cekirdek, 0, PPU, donen, seg=40)
for k in range(5):
    O.halka(sc, f'ip{k}', 1.40, 0.32, (-2.16 + 0.63 * k, 0, 0), ip, CP * 0.8, PPU, donen)
# kol: mil, dirsek, kol, kulp. Kol başlangıçta aşağı (-Z) bakar.
R = 0.36
O.silindir(sc, 'mil', R, 1.0, 2.2, ahsap2, CP, PPU, donen, seg=24)
O.kure(sc, 'dirsek1', 0.40, (2.2, 0, 0), ahsap2, CP, PPU, donen)
O.cubuk(sc, 'kol', (2.2, 0, 0), (2.2, 0, -1.25), R, ahsap2, CP, PPU, donen)
O.kure(sc, 'dirsek2', 0.40, (2.2, 0, -1.25), ahsap2, CP, PPU, donen)
O.silindir(sc, 'kulp', 0.40, 2.2, 4.03, ahsap, CP, PPU, donen, konum=(0, 0, -1.25), seg=28)

if os.environ.get('DBG'): exec(open(os.environ['DBG']).read())
if ONIZ:
    sc.render.filepath = os.path.join(CIKTI, '_onizleme.png')
    bpy.ops.render.render(write_still=True)
else:
    O.kareleri_uret(sc, donen, N, lambda i, n: (2 * math.pi * i / n, 0, 0), CIKTI, 'donati-ua-1-parca-k', (W, H))
