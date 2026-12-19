"""Baloncuk tabancası: mavi gövde, cam hazne (köpüklü sabun suyu + kabarcıklar), namluda kabarcık halkası."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

AD = 'baloncuk'


def kur():
    O.sifirla()
    mavi = O.malzeme('mavi', '#2563eb', 0.35)
    koyu = O.malzeme('koyumavi', '#1e3a8a', 0.5)
    acik = O.malzeme('acikmavi', '#93c5fd', 0.3)
    gumus = O.malzeme('gumus', '#cbd5e1', 0.25, 0.9)
    cam = O.malzeme('cam', '#bfe6ff', 0.05, 0.0, alfa=0.32)
    su = O.malzeme('sabunsu', '#dbeafe', 0.15, 0.0, isik='#93c5fd', isik_guc=0.35, alfa=0.78)
    kopuk = O.malzeme('kopuk', '#ffffff', 0.2, 0.0, isik='#e0f2fe', isik_guc=0.5, alfa=0.9)
    kabarcik = O.malzeme('kabarcik', '#e0f2fe', 0.02, 0.0, isik='#bae6fd', isik_guc=0.4, alfa=0.45)

    ana = []   # kontur alacak büyük parçalar
    # gövde: yuvarlak oyuncak
    ana.append(O.kutu('govde', (22, 8.6, 10), (4.5, 0, 3), mavi, 1.6))
    ana.append(O.kutu('kabza', (6.4, 6.6, 12), (-2.2, 0, -5), koyu, 1.3, don=(0, 0.22, 0)))
    ana.append(O.silindir('agiz', 2.7, 5.5, (16.2, 0, 3), mavi, 'x', 10, 2.2, 0.0))
    d = [
        O.kutu('serit', (13, 9, 2.6), (6, 0, 4.2), acik, 0.8),
        O.kutu('korkuluk', (5.2, 1.6, 4.5), (2.6, 0, -4.2), koyu, 0.5),
        O.kutu('tetik', (1.4, 1.4, 3.6), (3.2, 0, -3.0), acik, 0.4, don=(0, 0.35, 0)),
        O.silindir('bilezik1', 5.0, 1.0, (13.3, 0, 3), gumus, 'x', 10, 5.0),
        O.silindir('bilezik2', 3.4, 1.0, (19.2, 0, 3), gumus, 'x', 10, 3.4),
        O.halka('halka', 4.6, 0.85, (21.8, 0, 3), gumus, 'x', 12, 6),
        O.silindir('tankayak1', 3.0, 2.2, (0.5, 0, 8.6), gumus, 'x', 10),
        O.silindir('tankayak2', 3.0, 2.2, (10.5, 0, 8.6), gumus, 'x', 10),
        # cam hazne üstte: iki gümüş kapak, cam, içinde sabun suyu + köpük + kabarcık
        O.silindir('kapak1', 5.0, 1.4, (-1.2, 0, 12.6), gumus, 'x', 14),
        O.silindir('kapak2', 5.0, 1.4, (12.4, 0, 12.6), gumus, 'x', 14),
    ]
    # bilezik/tank ayağı gümüşü grupla
    hazne = [
        O.silindir('cam', 4.6, 12.6, (5.6, 0, 12.6), cam, 'x', 14),
        O.silindir('su', 4.1, 11.0, (5.6, 0, 11.7), su, 'x', 12),
    ]
    for i, (x, z, r) in enumerate([(1.5, 14.6, 1.5), (4.6, 15.4, 1.9), (8.2, 14.8, 1.6), (10.3, 15.1, 1.2)]):
        hazne.append(O.kure(f'kopuk{i}', r, (x, 0, z), kopuk, parca=6, halka=4))
    for i, (x, y, z, r) in enumerate([(3.2, 1.2, 12.5, 1.1), (7.4, -1.4, 13.2, 0.9), (5.6, 0.6, 10.2, 0.8)]):
        hazne.append(O.kure(f'ickabarcik{i}', r, (x, y, z), kabarcik, parca=7, halka=4))
    # namlu önünde uçuşan sabun kabarcıkları
    ucan = []
    for i, (x, y, z, r) in enumerate([(25.5, 0.8, 4.2, 2.4), (28.6, -1.2, 1.8, 1.7), (30.6, 1.4, 4.8, 1.2), (24.2, -2.4, 0.4, 1.0)]):
        ucan.append(O.kure(f'ucan{i}', r, (x, y, z), kabarcik, parca=7, halka=4))

    kon = O.kontur(ana[:2], 0.5)
    tum = ana + d + hazne + ucan
    O.grupla(tum)
    # NML1: görünen namlu ağzı (kabarcık halkasının ön yüzü: x = 21.8 + 0.85 (halka kesiti); öndeki uçuşan kabarcıklar süstür)
    O.namlu_ucu((22.7, 0, 3))
    return kon


def main():
    kur()
    bayrak = O.baslat()
    if bayrak['glb']:
        O.disa_aktar(AD)
    if bayrak['render']:
        O.render_ikon(AD, olcek=50, merkez=(13, 0, 5))


main()
