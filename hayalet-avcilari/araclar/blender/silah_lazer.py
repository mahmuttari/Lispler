"""Lazer: kırmızı ışın tabancası; ışıklı bobin halkaları, ucunda parlayan kristal yayıcı, bakır yüzgeçler."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

AD = 'lazer'


def kur():
    O.sifirla()
    kirmizi = O.malzeme('kirmizi', '#dc2626', 0.35)
    koyu = O.malzeme('koyukirmizi', '#7f1d1d', 0.5)
    pembe = O.malzeme('pembe', '#fecaca', 0.3)
    gumus = O.malzeme('gumus', '#cbd5e1', 0.25, 0.9)
    bakir = O.malzeme('bakir', '#c2763a', 0.3, 0.9)
    parlak = O.malzeme('parlak', '#fda4af', 0.1, 0.0, isik='#ff5a7a', isik_guc=3.0)
    kristal = O.malzeme('kristal', '#ffb3c1', 0.05, 0.0, isik='#ff2d55', isik_guc=2.2, alfa=0.92)
    bobin = O.malzeme('bobin', '#ff9aa8', 0.2, 0.0, isik='#ff4d6d', isik_guc=2.2)

    ana = [
        O.kutu('govde', (22, 6.4, 7.6), (6, 0, 3.6), kirmizi, 1.4),
        O.kutu('kabza', (5.6, 5.4, 12), (-2.4, 0, -5), koyu, 1.2, don=(0, 0.2, 0)),
        O.silindir('namlu', 2.6, 12, (21, 0, 4), kirmizi, 'x', 10, 2.2),
    ]
    d = [
        O.kutu('korkuluk', (5.4, 1.5, 4.4), (2.4, 0, -3.8), koyu, 0.5),
        O.kutu('tetik', (1.3, 1.3, 3.4), (3, 0, -2.8), pembe, 0.4, don=(0, 0.35, 0)),
        O.kutu('serit', (13, 6.7, 1.4), (5, 0, 5.6), pembe, 0.5),
        O.silindir('kafa', 3.0, 1.6, (-6.2, 0, 3.6), gumus, 'x', 10),
        O.silindir('uc', 3.1, 1.4, (26.8, 0, 4), gumus, 'x', 10),
    ]
    # bobin halkaları: namlu çevresinde parlayan 3 halka, aralarında gümüş ayırıcı
    bobinler = [O.halka(f'bobin{i}', 3.0, 0.8, (13 + i * 3.3, 0, 4), bobin, 'x', 10, 5) for i in range(4)]
    ayiricilar = [O.silindir(f'ayirici{i}', 2.5, 1.2, (14.65 + i * 3.3, 0, 4), gumus, 'x', 8) for i in range(3)]
    # ışık damarları: gövde üstünde iki parlayan çizgi
    damar = [O.kutu('damar1', (9, 0.9, 0.7), (4, 1.5, 7.5), parlak, 0.2), O.kutu('damar2', (9, 0.9, 0.7), (4, -1.5, 7.5), parlak, 0.2)]
    # bakır yüzgeçler (arka üstte)
    yuz = [O.kutu(f'yuzgec{i}', (1.0, 0.8, 4.2 - i * 0.6), (-3.2 + i * 2.4, 0, 9.6 - i * 0.2), bakir, 0.25) for i in range(3)]
    # kristal yayıcı: bakır pençeler + altıgen prizma + iki uç konisi
    kris = [
        O.silindir('k_govde', 2.6, 4.4, (29.4, 0, 4), kristal, 'x', 6),
        O.silindir('k_on', 2.6, 3.4, (32.3, 0, 4), kristal, 'x', 6, 0.1),
        O.silindir('k_arka', 0.1, 2.4, (26.5, 0, 4), kristal, 'x', 6, 2.6),
    ]
    pence = [O.kutu(f'pence{i}', (4.2, 0.7, 0.7), (28.8, 2.6 * c, 4 + 2.6 * s), bakir, 0.2)
             for i, (c, s) in enumerate([(1, 0), (-1, 0), (0, 1), (0, -1)])]

    O.kontur(ana[:2], 0.5)
    O.grupla(ana + d + bobinler + ayiricilar + damar + yuz + kris + pence)
    # NML1: görünen namlu ağzı (kristal yayıcının sivri ucu: x = 32.3 + 3.4 / 2)
    O.namlu_ucu((34.0, 0, 4))


def main():
    kur()
    bayrak = O.baslat()
    if bayrak['glb']:
        O.disa_aktar(AD)
    if bayrak['render']:
        O.render_ikon(AD, olcek=50, merkez=(14, 0, 4))


main()
