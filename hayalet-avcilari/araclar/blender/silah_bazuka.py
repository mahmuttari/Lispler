"""Bazuka: siyah-beyaz çizgili oyuncak roketatar; üstte dürbün, önde çizgi film roket başı, bakır süsler.
Koordinat: boru x = -6 .. +26 (arkadan öne), tutamak x ≈ 1; roket 24..36 (oyunda omuza yaslanır)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

AD = 'bazuka'


def kur():
    O.sifirla()
    siyah = O.malzeme('siyah', '#111827', 0.4)
    beyaz = O.malzeme('beyaz', '#fafafa', 0.35)
    gri = O.malzeme('gri', '#334155', 0.5)
    gumus = O.malzeme('gumus', '#cbd5e1', 0.25, 0.9)
    bakir = O.malzeme('bakir', '#c2763a', 0.3, 0.9)
    kirmizi = O.malzeme('kirmizi', '#ef4444', 0.35)
    mercek = O.malzeme('mercek', '#67e8f9', 0.05, 0.0, isik='#22d3ee', isik_guc=2.0)
    alev = O.malzeme('alev', '#fde047', 0.2, 0.0, isik='#fb923c', isik_guc=2.5)

    ana = [
        O.silindir('boru', 6.8, 32, (10, 0, 0), siyah, 'x', 14, 8.0),
        O.kutu('omuz', (6.4, 8, 11), (-8, 0, -4), gri, 1.3),
    ]
    d = [
        O.kutu('tutamak', (4.4, 4.6, 9), (1.5, 0, -9.6), gri, 1.0, don=(0, 0.12, 0)),
        O.kutu('on_tutamak', (4.2, 4.0, 6), (14, 0, -9.2), gri, 0.9),
        O.silindir('arka_halka', 8.0, 1.4, (-6.8, 0, 0), bakir, 'x', 14, 8.0),
        O.silindir('on_halka', 8.4, 1.5, (25.4, 0, 0), bakir, 'x', 14, 8.4),
    ]
    seritler = [O.silindir(f'serit{i}', 7.2 + i * 0.25, 2.8, (-1.2 + i * 6.4, 0, 0), beyaz, 'x', 14, 7.45 + i * 0.25) for i in range(4)]
    # dürbün: üstte gümüş boru, iki ayak, ön merceği cam gibi parlar
    durbun = [
        O.silindir('durbun', 1.7, 11, (8, 0, 10.2), gumus, 'x', 10),
        O.silindir('durbun_on', 2.3, 2.4, (14.5, 0, 10.2), gumus, 'x', 10, 2.7),
        O.silindir('durbun_arka', 2.0, 1.8, (2.2, 0, 10.2), gumus, 'x', 10, 1.5),
        O.kutu('ayak1', (1.4, 1.4, 3.4), (5, 0, 7.5), gri, 0.3),
        O.kutu('ayak2', (1.4, 1.4, 3.4), (11, 0, 7.5), gri, 0.3),
    ]
    mer = [O.silindir('mercek', 2.0, 0.5, (15.9, 0, 10.2), mercek, 'x', 10)]
    # roket başı: beyaz gövde, kırmızı burun, üç yüzgeç, minik alev parıltısı
    roket = [
        O.silindir('r_govde', 4.6, 8, (28, 0, 0), beyaz, 'x', 12),
        O.silindir('r_burun', 4.6, 7.5, (35.7, 0, 0), kirmizi, 'x', 12, 0.4),
        O.silindir('r_band', 4.75, 1.4, (31.8, 0, 0), kirmizi, 'x', 12),
    ]
    for i, (y, z, bo) in enumerate([(5.4, 0, (3.6, 3.4, 0.7)), (-5.4, 0, (3.6, 3.4, 0.7)), (0, 5.4, (3.6, 0.7, 3.4)), (0, -5.4, (3.6, 0.7, 3.4))]):
        roket.append(O.kutu(f'yuzgec{i}', bo, (27.2, y, z), kirmizi, 0.2))
    roket.append(O.kure('parilti', 2.2, (24.6, 0, 0), alev, (1.4, 1, 1), parca=7, halka=4))

    O.kontur(ana + [d[0]], 0.5)
    O.grupla(ana + d + seritler + durbun + mer + roket)
    # NML1: görünen namlu ağzı (roket başının burun ucu: x = 35.7 + 7.5 / 2)
    O.namlu_ucu((39.45, 0, 0))


def main():
    kur()
    bayrak = O.baslat()
    if bayrak['glb']:
        O.disa_aktar(AD)
    if bayrak['render']:
        O.render_ikon(AD, olcek=56, merkez=(14, 0, 1))


main()
