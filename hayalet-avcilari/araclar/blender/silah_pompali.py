"""Pompalı: açık mavi iri gövde, turuncu geniş ağızlı namlu, pompa kolu (kayar tutamak), gümüş bantlar ve perçinler."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

AD = 'pompali'


def kur():
    O.sifirla()
    mavi = O.malzeme('acikmavi', '#7dd3fc', 0.35)
    koyu = O.malzeme('koyumavi', '#0c4a6e', 0.5)
    turuncu = O.malzeme('turuncu', '#ea580c', 0.35)
    aciktur = O.malzeme('acikturuncu', '#fb923c', 0.35)
    ic = O.malzeme('ic', '#431407', 0.8)
    gumus = O.malzeme('gumus', '#cbd5e1', 0.25, 0.9)
    bakir = O.malzeme('bakir', '#c2763a', 0.3, 0.9)
    parla = O.malzeme('parla', '#e0f2fe', 0.3)

    ana = [
        O.kutu('govde', (18, 10.6, 11), (3, 0, 3.2), mavi, 1.8),
        O.kutu('kabza', (6.6, 6.6, 12), (-2.6, 0, -5.4), koyu, 1.3, don=(0, 0.22, 0)),
        O.silindir('namlu', 3.2, 13, (18.2, 0, 4.2), turuncu, 'x', 12, 3.4),
        O.silindir('agiz', 3.4, 4.6, (26.6, 0, 4.2), turuncu, 'x', 12, 6.2),   # geniş, çıkıntılı ağız
        O.silindir('pompa', 3.1, 9, (16, 0, -1.4), aciktur, 'x', 10),
    ]
    d = [
        O.kutu('korkuluk', (5.4, 1.6, 4.4), (3.4, 0, -4.2), koyu, 0.5),
        O.kutu('serit', (11, 11, 2.4), (4.5, 0, 6.8), parla, 0.6),
        O.silindir('ic', 5.2, 0.4, (28.9, 0, 4.2), ic, 'x', 12),
        O.silindir('bant1', 3.7, 1.1, (14.4, 0, 4.2), gumus, 'x', 12),
        O.silindir('bant2', 3.7, 1.1, (22.0, 0, 4.2), gumus, 'x', 12),
        O.silindir('bant3', 6.4, 0.9, (28.6, 0, 4.2), gumus, 'x', 12),
        O.silindir('pompauc1', 3.5, 1.0, (11.8, 0, -1.4), bakir, 'x', 10),
        O.silindir('pompauc2', 3.5, 1.0, (20.2, 0, -1.4), bakir, 'x', 10),
        O.silindir('kol', 0.9, 6, (16, 0, 1.6), bakir, 'z', 6),
    ]
    for i in range(3):
        d.append(O.halka(f'tirtik{i}', 3.2, 0.45, (13.6 + i * 2.6, 0, -1.4), aciktur if False else turuncu, 'x', 10, 4))
    perc = [O.kure(f'perc{i}', 0.8, (x, -5.3, z), gumus, parca=6, halka=4) for i, (x, z) in enumerate([(-3, 6.8), (9, 6.8), (9, -0.2), (-3, -0.2)])]

    O.kontur(ana[:2] + ana[2:4], 0.5)
    O.grupla(ana + d + perc)
    # NML1: görünen namlu ağzı (geniş ağzın dış bandının ön yüzü: x = 28.6 + 0.45)
    O.namlu_ucu((29.05, 0, 4.2))


def main():
    kur()
    bayrak = O.baslat()
    if bayrak['glb']:
        O.disa_aktar(AD)
    if bayrak['render']:
        O.render_ikon(AD, olcek=50, merkez=(14, 0, 3))


main()
