"""Yeşil: iki namlulu balçık tabancası; arkada cam tankta fokurdayan yeşil balçık, namlu uçlarında damlalar."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

AD = 'yesil'


def kur():
    O.sifirla()
    koyuyesil = O.malzeme('koyuyesil', '#166534', 0.4)
    yesil = O.malzeme('yesil', '#16a34a', 0.3)
    acik = O.malzeme('acikyesil', '#4ade80', 0.3)
    siyah = O.malzeme('siyah', '#111827', 0.5)
    bakir = O.malzeme('bakir', '#c2763a', 0.3, 0.9)
    gumus = O.malzeme('gumus', '#cbd5e1', 0.25, 0.9)
    cam = O.malzeme('cam', '#d1fae5', 0.05, 0.0, alfa=0.3)
    balcik = O.malzeme('balcik', '#4ade80', 0.2, 0.0, isik='#22c55e', isik_guc=0.9, alfa=0.85)
    kabarcik = O.malzeme('kabarcik', '#bbf7d0', 0.1, 0.0, isik='#86efac', isik_guc=0.8, alfa=0.9)
    damla = O.malzeme('damla', '#86efac', 0.15, 0.0, isik='#22c55e', isik_guc=0.6)

    ana = [
        O.kutu('govde', (17, 11, 9), (3, 0, 3), koyuyesil, 1.5),
        O.kutu('kabza', (6, 6.2, 12), (-1, 0, -5.5), siyah, 1.2, don=(0, 0.2, 0)),
        O.silindir('namlu1', 2.6, 18, (19, 3.3, 3.4), yesil, 'x', 10),
        O.silindir('namlu2', 2.6, 18, (19, -3.3, 3.4), yesil, 'x', 10),
    ]
    d = [
        O.kutu('korkuluk', (5, 1.5, 4.2), (3, 0, -3.8), siyah, 0.5),
        O.kutu('serit', (10, 11.4, 1.9), (4, 0, 6.2), acik, 0.5),
        O.silindir('ag1', 3.0, 1.2, (28.4, 3.3, 3.4), bakir, 'x', 10),
        O.silindir('ag2', 3.0, 1.2, (28.4, -3.3, 3.4), bakir, 'x', 10),
        O.silindir('kelep1', 3.0, 1.3, (14, 3.3, 3.4), bakir, 'x', 10),
        O.silindir('kelep2', 3.0, 1.3, (14, -3.3, 3.4), bakir, 'x', 10),
        O.silindir('kelep3', 3.0, 1.3, (21, 3.3, 3.4), bakir, 'x', 10),
        O.silindir('kelep4', 3.0, 1.3, (21, -3.3, 3.4), bakir, 'x', 10),
        # tank tabanı ve kapağı
        O.silindir('tabanhalka', 5.4, 1.6, (1.5, 0, 8.4), gumus, 'z', 12),
        O.silindir('kapak', 5.4, 1.6, (1.5, 0, 19.0), bakir, 'z', 12),
        O.silindir('hortum', 1.0, 7, (8.6, 0, 6.6), siyah, 'x', 6),
    ]
    tank = [
        O.silindir('cam', 5.0, 9.4, (1.5, 0, 13.7), cam, 'z', 12),
        O.silindir('balcik', 4.5, 7.6, (1.5, 0, 12.6), balcik, 'z', 10),
    ]
    for i, (x, y, z, r) in enumerate([(0, 0.4, 17.3, 1.6), (3, -1, 16.9, 1.2), (0.2, -2.2, 14.5, 1.0), (2.8, 1.6, 12.2, 0.9)]):
        tank.append(O.kure(f'tkab{i}', r, (x + 1.5, y, z), kabarcik, parca=7, halka=4))
    # namlu uçlarında sarkan balçık damlaları
    dam = [O.kure(f'damla{i}', r, (x, y, z), damla, (1, 1, 1.5), parca=7, halka=4)
           for i, (x, y, z, r) in enumerate([(29.6, 3.3, 0.2, 1.2), (30.2, -3.3, 1.2, 1.4), (27, 3.3, 0.0, 0.9)])]

    O.kontur(ana[:2] + ana[2:], 0.5)
    O.grupla(ana + d + tank + dam)
    # NML1: görünen namlu ağzı (iki namlunun ağız halkalarının ön yüzü (x = 28.4 + 0.6) arasındaki orta nokta; sarkan damlalar süstür)
    O.namlu_ucu((29.05, 0, 3.4))


def main():
    kur()
    bayrak = O.baslat()
    if bayrak['glb']:
        O.disa_aktar(AD)
    if bayrak['render']:
        O.render_ikon(AD, olcek=50, merkez=(13, 0, 8))


main()
