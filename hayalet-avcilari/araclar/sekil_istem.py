#!/usr/bin/env python3
# Sıradan hayaletlerin güçlenmiş şekillerinin (SEK1: şekil 1 "sivri", şekil 2 "pençeli") paftalarını (SK01-SK13) ve şartnamesini üretir:
#   python3 hayalet-avcilari/araclar/sekil_istem.py
# Çıktı: gorsel/CHATGPT-ISTEMI-SEKIL.md, gorsel/SEKIL-SARTNAME.md. Ülke tablosu (aksesuar ve gövde tonu) KAR1'in tek kaynağından
# (araclar/ulkekarakter_istem.py, U listesi) okunur; o dosya çalıştırılmaz, yalnız tablo ayrıştırılır.
import ast, os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
_ag = ast.parse(open(f'{K}/araclar/ulkekarakter_istem.py', encoding='utf-8').read())
U = next(ast.literal_eval(n.value) for n in _ag.body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'U')
assert len(U) == 51
# 52. satır: klasik oyunun genel hayaleti (aksesuarsız, mor). Satır = (kod, ad, aksesuar, ton, gerekçe)
GENEL = ('GENEL', 'Klasik oyun', 'NO accessory at all (the plain ghost)', 'the exact soft lilac-purple of the attached generic ghosts', 'aksesuarsız genel hayalet')
SATIRLAR = list(U) + [GENEL]
PAFTALAR = [(f'SK{i + 1:02d}', SATIRLAR[i * 4:i * 4 + 4]) for i in range(13)]
assert len(SATIRLAR) == 52 and len(PAFTALAR[-1][1]) == 4

# Bayrağı çağrıştıran öğeleri ülke başına yasaklar (KAR2'de İtalya, Kanada, ABD'de bu oldu). Boynuzlar düz koni: hilal çağrışımı yok.
YASAK = {
    'TR': 'NO crescent moon and NO star anywhere; the two horns are straight little cones, never curved into a crescent; no red-and-white pairing apart from the tulip itself.',
    'PK': 'NO crescent moon and NO star anywhere; horns are straight little cones.',
    'DZ': 'NO crescent moon and NO star anywhere; horns are straight little cones.',
    'MA': 'NO star (no five-pointed star shape anywhere, also not in the tile trim); horns are straight little cones.',
    'EG': 'NO eagle and no red-white-black stripes; horns are straight little cones.',
    'IT': 'The curly ribbon and every trim are gold and teal ONLY: never red, white and green together anywhere.',
    'CA': 'NO maple leaf and no leaf emblem anywhere; plain checked fabric and fur trim only.',
    'US': 'NO stars anywhere (not on the hat, not on armour spikes); plain brass studs, stitching and a plain buckle only.',
    'JP': 'NO red circle or sun disc anywhere; keep the pink and navy cloth and the blossom only.',
    'KR': 'NO red-and-blue circle swirl and no black bar groups; keep the pastel stripes and ribbons only.',
    'CN': 'NO star anywhere; keep the knot sash and the collar only.',
    'VN': 'NO star anywhere; keep the cone hat and its ribbon only.',
    'IN': 'NO wheel or spoked-circle shape anywhere; no saffron-white-green stripes.',
    'GB': 'NO cross-shaped pattern and no union-jack-like stripes; tartan checks only.',
    'FR': 'NO blue-white-red together anywhere; the beret and lavender stay as in the attached picture.',
    'RU': 'NO blue-white-red together anywhere; keep the gold-and-teal headpiece and blue-and-white painted pattern only.',
    'CO': 'NO yellow-blue-red together anywhere.',
    'MX': 'NO eagle, no green-white-red together anywhere.',
    'BR': 'NO green-yellow-blue circle or banner shape anywhere.',
    'AR': 'NO sky-blue-and-white stripes and no sun face anywhere.',
    'PS': 'NO red-green-black-white together and no scarf over the head.',
    'SA': 'NO text, no sword, no dagger and no green flag-like panel.',
    'YE': 'NO dagger, no knife, no weapon of any kind; no red-white-black stripes.',
    'IR': 'NO green-white-red together anywhere.',
    'CI': 'NO orange-white-green together in stripes anywhere.',
    'UA': 'NO blue-and-yellow pair anywhere.',
    'PL': 'NO red-and-white pair of stripes anywhere.',
    'DE': 'NO black-red-gold stripes anywhere.',
}
SEKIL1 = ('SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed '
          'horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the '
          'top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted '
          'eyebrows (the normal ghost gets eyebrows it did not have; the shooter\'s eyebrows get deeper and sharper); (c) the little mouth '
          'becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag '
          'points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost '
          'columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show '
          'angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). '
          'Eyes glow warm yellow-white in every shape of every column.')
SEKIL2 = ('SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: '
          '(a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small '
          'pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes '
          'flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING '
          'eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 '
          'but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.')
BODY = ('PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome '
        'head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same '
        'column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most '
        '12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is '
        'IDENTICAL to the attached picture (same shape, colours and place).')

SART = ['''# Hayalet Avcıları: sıradan hayaletlerin şekil kademeleri (SK01–SK13)

Hazırlandı: 2 Aralık 2026 (SEK1). Kullanıcının isteği: *"Hayaletler şeklen de değişebilir."* Yorum: sıradan hayaletler (normal ve atıcı)
güçlendikçe zırhın yanında silüetleri de değişir; boyları sabit kalır (size 40).

## Kapsam

- **Şekil 0** = mevcut resim (zırh kademesi 0-1). **Şekil 1 "sivri"** (zırh 2-3): iki küçük koni boynuz (başın üst sol ve üst sağ köşesinde;
  tepe ortası ülke aksesuarı ve zırh alını için boş), daha keskin kaşlar, küçük sivri dişli sırıtış, dişli (zikzak) etek. **Şekil 2 "pençeli"**
  (zırh 4): şekil 1 + gövdeye yapışık iki kısa pençeli kol, alev dilli etek uçları, parlayan gözler.
- Gövde tonu ve ülke aksesuarı aynı kalır (aynı hayaletin güçlenmiş hâli). Gövde (kubbe baş, göz-ağız yeri, göğüs) mevcut resimle aynı
  boyut ve konumda kalır: zırh parçaları kodla aynı göreli yerlere oturur. Boynuz yüksekliğe en çok %12 ekler; kollar gövde dışına en çok %8 taşar.
- Resimler: Dünya Turu'nda `hayalet-<normal|atici>-<kod>-s1` / `-s2` (51 ülke × 2 tür × 2 şekil = 204), klasikte `hayalet-normal-s1`, `-s2`,
  `hayalet-atici-s1`, `-s2` (4). Toplam 208 resim, uzun kenar 160 px. Mini, elit, boss ve totem değişmez.
- Ülke resimleri tembel yüklenir (`gorsel.js _ULKE_TEMBEL`). Seçim `hayaletResmiAnahtari`'nda zırh kademesinden: 0-1 → şekil 0, 2-3 → s1, 4 → s2;
  resim yoksa ya da yüklenmediyse bir alt şekle, sonra mevcut resme düşer. Ağ paketine alan girmez (istemci maxHp'den türetir).

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, silah yok; bayrak çağrıştıran motif yok (hilal, yıldız, akçaağaç, üç renkli kurdele, daire…). Boynuzlar düz koni:
  hilal çağrışımı vermez. Ülke başına ayrıca yasak cümlesi istemde yazılıdır.
- Pafta 1536 × 1024, saydam; 4 sütun × 4 satır (hücre 384 × 256). Her satır bir ülke (ya da klasik); sütunlar: normal-s1, normal-s2, atıcı-s1, atıcı-s2.
  13 pafta × 4 satır = 52 satır = 51 ülke + klasik (SK13 son satırı klasik).
- Her resim tek parça, hücresinin ortasında, her kenarda en az 25 px boşluk, öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Aksesuar ailesi | Gövde tonu | Pafta |
|---|---|---|---|---|
''']
for p, ls in PAFTALAR:
    for kod, ad, ak, ton, gerek in ls:
        SART.append(f'| {kod} | {ad} | {gerek} | {ton} | {p} |\n')
open(f'{K}/gorsel/SEKIL-SARTNAME.md', 'w', encoding='utf-8').write(''.join(SART))

I = ['''# Hayalet Avcıları: hayaletlerin şekil kademeleri için ChatGPT istem paketi (SK01–SK13)

Hazırlandı: 2 Aralık 2026 (SEK1). Tasarım ve ülke tablosu: `gorsel/SEKIL-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/sekil_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **4 sütun × 4 satır** (hücre 384 × 256). Her satır bir ülke; sütunlar soldan sağa: normal-s1, normal-s2,
  atıcı-s1, atıcı-s2. 13 pafta × 4 satır = 51 ülke + klasik (SK13'ün son satırı); toplam 208 resim.
- SK01 onaylandıktan sonra öbür paftalara biçim örneği olarak eklenir (`gorsel/hamsekil/SK01.png`): şekillerin dili aynı kalsın.
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 25 px boşluk, öğeler birbirine değmez.
- İçerik kuralı: bayrak, yazı, dinî simge ya da yapı, silah, insan yüzü yok; bayrak çağrıştıran motif yok.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_ISTEM=CHATGPT-ISTEMI-SEKIL.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamsekil \\
  python3 araclar/codex_gorsel.py SK01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek SK01` (tablo: `SEKIL_PAFTALAR`). Çıktı: `hayalet-<normal|atici>-<kod küçük>-s1|s2.webp`; klasik satır
`hayalet-<normal|atici>-s1|s2.webp` (uzun kenar 160).

## Paftalar
''']
for p, ls in PAFTALAR:
    ekler = []
    for kod, ad, ak, ton, gerek in ls:
        if kod == 'GENEL':
            ekler += ['www/gorsel/hayalet-normal.webp', 'www/gorsel/hayalet-atici.webp']
        else:
            ekler += [f'www/gorsel/hayalet-normal-{kod.lower()}.webp', f'www/gorsel/hayalet-atici-{kod.lower()}.webp']
    if p != 'SK01':
        ekler.append('gorsel/hamsekil/SK01.png')
    ekl = ', '.join('`' + e + '`' for e in ekler)
    baslik = ', '.join(u[1] for u in ls)
    ozet = '\n'.join(f'Satır {n}, {u[1]} ({u[0]}): {u[4]}; gövde tonu {u[3]}.' for n, u in enumerate(ls, 1))
    kodlar = ', '.join(u[0] for u in ls)
    sat, sira = [], []
    for n, (kod, ad, ak, ton, gerek) in enumerate(ls, 1):
        sira.append(f'pictures {2 * n - 1}-{2 * n}: the normal ghost and the shooter ghost of ROW {n} ({ad})')
        sat.append(f'ROW {n} ({ad}): accessory family (copy it from the attached pictures): {ak}. Body tone: {ton}. {YASAK.get(kod, "")}'.rstrip())
    son = (' The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of '
           'how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.' if p != 'SK01' else '')
    nl = '\n'
    I.append(f'''
### {p}: {baslik} (saydam, 4 satır × 4 şekil)

{ozet}

Ekler: {ekl}.
Kesim: satırlar sırasıyla {kodlar}; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: {'; '.join(sira)}.{son}
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet {p}: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
{SEKIL1}
{SEKIL2}
{BODY}
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

{nl.join(sat)}
```
''')
open(f'{K}/gorsel/CHATGPT-ISTEMI-SEKIL.md', 'w', encoding='utf-8').write(''.join(I))
print('yazıldı', len(I) - 1, 'pafta')
