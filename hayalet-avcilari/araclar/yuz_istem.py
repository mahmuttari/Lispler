#!/usr/bin/env python3
# Sıradan hayaletlerin yüz ifadesi karelerinin (YUZ1: "göz kırpma" ve "acı") paftalarını (YZ01-YZ13) ve şartnamesini üretir:
#   python3 hayalet-avcilari/araclar/yuz_istem.py
# Çıktı: gorsel/CHATGPT-ISTEMI-YUZ.md, gorsel/YUZ-SARTNAME.md. Ülke sırası ve tablo SEK1 ile aynıdır (araclar/ulkekarakter_istem.py, U listesi;
# o dosya çalıştırılmaz, yalnız tablo ayrıştırılır). Satır = ülke (51) + klasik (52. satır); sütunlar:
# normal-kirp, normal-aci, mini-kirp, mini-aci, atici-kirp, atici-aci (6 sütun × 4 satır, hücre 256 × 256).
import ast, os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
_ag = ast.parse(open(f'{K}/araclar/ulkekarakter_istem.py', encoding='utf-8').read())
U = next(ast.literal_eval(n.value) for n in _ag.body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'U')
assert len(U) == 51
GENEL = ('GENEL', 'Klasik oyun', 'NO accessory at all (the plain ghost)', 'the exact soft lilac-purple of the attached generic ghosts', 'aksesuarsız genel hayalet')
SATIRLAR = list(U) + [GENEL]
PAFTALAR = [(f'YZ{i + 1:02d}', SATIRLAR[i * 4:i * 4 + 4]) for i in range(13)]
assert len(SATIRLAR) == 52 and len(PAFTALAR[-1][1]) == 4

def ek_yolu(kod, tur):
    """Satırın bir hayalet türü için örnek resim: oyunda görünen resim (klasik atıcı kare animasyonunun 1. karesi)."""
    if kod == 'GENEL':
        return {'normal': 'www/gorsel/hayalet-normal.webp', 'mini': 'www/gorsel/hayalet-mini.webp', 'atici': 'www/gorsel/an-atici-saldiri-1.webp'}[tur]
    return f'www/gorsel/hayalet-{tur}-{kod.lower()}.webp'

KIRP = ('EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, '
        'smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, '
        'with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the '
        'attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and '
        'make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.')
ACI = ('EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open '
       'eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear '
       'dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a '
       'wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached '
       'ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must '
       'show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; '
       'no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.')
AYNI = ('PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost '
        'and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. '
        'ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, '
        'shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and '
        'position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. '
        'ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything '
        'else. Do not add or remove any accessory, horn, tooth or arm.')

SART = ['''# Hayalet Avcıları: hayalet yüz ifadeleri (YZ01–YZ13)

Hazırlandı: 2 Aralık 2026 (YUZ1). Kullanıcının isteği: *"Hayaletlerin yüzleri böyle donuk olmasın, daha hareketli olsun hayaletler."*
İki katman: (A) kodla canlılık (yöne dönme, ez-uzat, eğilme, vurulma tepkisi, atıcıda ateş öncesi şişme, sallanma, etek izi: `www/hayalet-yuz.js`);
(B) bu paftalar: şekil 0 (temel) hayaletlerin iki yüz karesi.

## Kapsam

- Her satır (51 ülke + klasik) × {normal, mini, atıcı} × {kırpma, acı} = 52 × 6 = **312 resim**. Anahtarlar: klasikte `hayalet-<tür>-kirp` / `-aci`,
  Dünya Turu'nda `hayalet-<tür>-<kod küçük>-kirp` / `-aci` (ASCII: "kırp" → kirp, "acı" → aci). Şekil 1-2 (s1/s2) hayaletlerde ifade karesi yok.
- **Kırpma:** gözler kapalı (kısa yay çizgisi), ağız ve kaşlar aynı. Oyunda her hayalette 2,5-6 sn'de bir 120 ms (kimlikten tohumlu, belirlenimli).
- **Acı:** gözler kocaman yuvarlak, ağız geniş yuvarlak "O", varsa kaşlar şaşkın yukarı kalkık. Vurulunca 250 ms.
- Gövde, renk, aksesuar, boyut ve konum örnek resimle BİREBİR aynıdır (resim kodla örneğin yerine geçer: ek drawImage yok); yalnız yüz değişir.
  Örnek = oyunda görünen resim (klasik atıcıda kare animasyonunun 1. karesi `an-atici-saldiri-1`).
- Ülke resimleri tembel yüklenir (`gorsel.js _ULKE_TEMBEL`); uzun kenar 160 px.

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, silah, insan yüzü yok; örnekteki aksesuar aynen kalır (yeni öğe eklenmez; gözyaşı, ter, yıldız, kıvılcım yok).
- Pafta 1536 × 1024, saydam; **6 sütun × 4 satır** (hücre 256 × 256). Her satır bir ülke (ya da klasik); sütunlar: normal-kırpma, normal-acı, mini-kırpma, mini-acı,
  atıcı-kırpma, atıcı-acı. 13 pafta × 4 satır = 52 satır = 51 ülke + klasik (YZ13 son satırı klasik). Üç tür aynı yükseklikte çizilir (mini'nin oyundaki küçüklüğü kodla).
- Her resim tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Aksesuar ailesi | Gövde tonu | Pafta |
|---|---|---|---|---|
''']
for p, ls in PAFTALAR:
    for kod, ad, ak, ton, gerek in ls:
        SART.append(f'| {kod} | {ad} | {gerek} | {ton} | {p} |\n')
open(f'{K}/gorsel/YUZ-SARTNAME.md', 'w', encoding='utf-8').write(''.join(SART))

I = ['''# Hayalet Avcıları: hayalet yüz ifadeleri için ChatGPT istem paketi (YZ01–YZ13)

Hazırlandı: 2 Aralık 2026 (YUZ1). Tasarım ve ülke tablosu: `gorsel/YUZ-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/yuz_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **6 sütun × 4 satır** (hücre 256 × 256). Her satır bir ülke; sütunlar soldan sağa: normal-kırpma, normal-acı, mini-kırpma, mini-acı,
  atıcı-kırpma, atıcı-acı. 13 pafta × 4 satır = 51 ülke + klasik (YZ13'ün son satırı); toplam 312 resim.
- Mevcut resim paftaya ek verilir (oranı korunur): gövde, renk, aksesuar ve kadraj aynı kalır, yalnız yüz değişir.
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_EK_ORAN=1 CODEX_EK_SINIR=12 CODEX_ISTEM=CHATGPT-ISTEMI-YUZ.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamyuz \\
  python3 araclar/codex_gorsel.py YZ01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek YZ01` (tablo: `YUZ_PAFTALAR`). Çıktı: `hayalet-<normal|mini|atici>-<kod küçük>-kirp|aci.webp`; klasik satır
`hayalet-<tür>-kirp|aci.webp` (uzun kenar 160).

## Paftalar
''']
TURLER = ['normal', 'mini', 'atici']
for p, ls in PAFTALAR:
    ekler, sira, sat = [], [], []
    for n, (kod, ad, ak, ton, gerek) in enumerate(ls, 1):
        for t in TURLER:
            ekler.append(ek_yolu(kod, t))
        sira.append(f'pictures {3 * n - 2}-{3 * n}: the normal ghost, the mini ghost and the shooter ghost of ROW {n} ({ad})')
        sat.append(f'ROW {n} ({ad}): accessory family (it stays exactly as in the attached pictures): {ak}. Body tone: {ton}.')
    ekl = ', '.join('`' + e + '`' for e in ekler)
    baslik = ', '.join(u[1] for u in ls)
    ozet = '\n'.join(f'Satır {n}, {u[1]} ({u[0]}): {u[4]}; gövde tonu {u[3]}.' for n, u in enumerate(ls, 1))
    kodlar = ', '.join(u[0] for u in ls)
    nl = '\n'
    I.append(f'''
### {p}: {baslik} (saydam, 4 satır × 6 ifade)

{ozet}

Ekler: {ekl}.
Kesim: satırlar sırasıyla {kodlar}; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): {'; '.join(sira)}.
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet {p}: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
{KIRP}
{ACI}
{AYNI}
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

{nl.join(sat)}
```
''')
open(f'{K}/gorsel/CHATGPT-ISTEMI-YUZ.md', 'w', encoding='utf-8').write(''.join(I))
print('yazıldı', len(I) - 1, 'pafta')
