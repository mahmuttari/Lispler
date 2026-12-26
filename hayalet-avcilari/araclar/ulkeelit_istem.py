#!/usr/bin/env python3
# Ülkeye özel elit hayalet (küçük boss) paftalarının (EL01-EL26) istem dosyasını ve şartnamesini üretir (KAR2):
#   python3 hayalet-avcilari/araclar/ulkeelit_istem.py
# Çıktı: gorsel/CHATGPT-ISTEMI-ULKEELIT.md, gorsel/ULKEELIT-SARTNAME.md. Ülke tablosu (aksesuar ve gövde tonu) KAR1'in tek kaynağından
# (araclar/ulkekarakter_istem.py, U listesi) okunur; o dosya çalıştırılmaz, yalnız tablo ayrıştırılır.
import ast, os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
_ag = ast.parse(open(f'{K}/araclar/ulkekarakter_istem.py', encoding='utf-8').read())
U = next(ast.literal_eval(n.value) for n in _ag.body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'U')
assert len(U) == 51
# ELIT_TUR sırası (www/elit-hayalet.js): satır 1 = ilk dört, satır 2 = son dört
TUR = ['kalkanli', 'isinlanan', 'bolunen', 'cagiran', 'atilgan', 'ayna', 'golge', 'sifaci']
TUR_AD = {'kalkanli': 'Kalkanlı', 'isinlanan': 'Işınlanan', 'bolunen': 'Bölünen', 'cagiran': 'Çağıran', 'atilgan': 'Atılgan',
          'ayna': 'Aynalı', 'golge': 'Gölge', 'sifaci': 'Şifacı'}
# Yetenek tarifi (İngilizce istem metni; "It reads" öncesi şartnameye de girer)
TARIF = {
 'kalkanli': 'a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate '
             'crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the '
             'same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".',
 'isinlanan': 'a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its '
              'hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".',
 'bolunen': 'a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about '
            'to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".',
 'cagiran': 'a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the '
            'accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning '
            'light around the staff. It reads as "calls helpers".',
 'atilgan': 'a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, '
            'bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".',
 'ayna': 'a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, '
         'bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".',
 'golge': 'a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling '
          'dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".',
 'sifaci': 'a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a '
           'green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".',
}
# İlk üretimde bayrağı andıran öğe çıkan ülkeler için ek yasaklar (İtalya: kırmızı-beyaz-yeşil kurdele; Kanada: akçaağaç yaprağı; ABD: yıldız)
EKSTRA = {
    'IT': ' The curly ribbon and the trim are gold and teal ONLY: never red, white and green together anywhere.',
    'CA': ' NO maple leaf and no leaf emblem anywhere (not on the shield either); use plain checked fabric and fur trim only.',
    'US': ' NO stars anywhere (not on the hat, not on the shield); use plain brass studs, stitching and a plain buckle instead.',
}
PAFTALAR = [(f'EL{i + 1:02d}', U[i * 2:i * 2 + 2]) for i in range(26)]
assert len(PAFTALAR) == 26 and len(PAFTALAR[-1][1]) == 1  # 51 ülke: son pafta tek ülke (üst iki satır)

SART = ['''# Hayalet Avcıları: ülkeye özel elit hayaletler (küçük boss'lar; EL01–EL26)

Hazırlandı: 2 Aralık 2026 (KAR2). Kullanıcının isteği: Dünya Turu'ndaki her ülkenin küçük boss'ları (elit hayaletler) o ülkeye has olsun.

## Kapsam

- Sekiz elit tür (`www/elit-hayalet.js`, `ELIT_TUR`): kalkanlı, ışınlanan, bölünen, çağıran, atılgan, aynalı, gölge, şifacı.
  Her ülke için sekiz resim: `elit-<tür>-<kod küçük>.webp` (51 ülke × 8 = 408 resim, uzun kenar 192 px).
- Dünya Turu'nda o ülkenin resmi listede varsa o seçilir, yoksa genel `elit-<tür>`; klasik oyun değişmez. Totem (`elit-totem`),
  bölünenin küçüğü (`elit-bolunen-mini`), kalkan ve işaret bindirmeleri (`elit-kalkan`, `elit-isaret`) genel kalır.
- Her elit, o ülkenin KAR1 hayaletinin gövde tonunu ve aksesuar ailesini taşır (`gorsel/ULKEKARAKTER-SARTNAME.md`), ama sıradan hayaletten
  belirgin biçimde iri, tehditkâr ve farklıdır; yeteneği bakınca anlaşılır; altın defne halesi (mevcut elitlerdeki gibi) her elitte vardır.

## Yetenek görünümleri

''']
for t in TUR:
    SART.append(f'- **{TUR_AD[t]}** (`{t}`): {TARIF[t].rsplit(" It reads", 1)[0]}.\n')
SART.append('''
## Kurallar

- Bayrak, yazı, dinî simge ve yapı, gerçek silah, insan yüzü, klişe ya da küçümseyen öğe yok. Aksesuarlar yalnız giyim, dokuma, bitki ve
  zanaat öğeleridir; kalkan yalnız desenli bir zırh levhasıdır (amblem, yazı ya da bayrak yok); asa ve totem yalnız dokuma, boncuk ve bitki motifidir.
- Renkler bayrak düzeninden değil doğadan ve zanaattan gelir (KAR1 ile aynı gövde tonu).
- Pafta 1536 × 1024, saydam arka plan; 4 sütun × 4 satır (hücre 384 × 256). Her ülke 2 satır × 4 sütun, sıra `ELIT_TUR` sırası:
  üst satır kalkanlı, ışınlanan, bölünen, çağıran; alt satır atılgan, aynalı, gölge, şifacı. Bir pafta 2 ülke; 51 ülke 26 paftadır,
  EL26 tek ülkelidir (yalnız üst iki satır).
- Her elit tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk; öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Aksesuar ailesi | Gövde tonu | Pafta |
|---|---|---|---|---|
''')
for p, ls in PAFTALAR:
    for kod, ad, ak, ton, gerek in ls:
        SART.append(f'| {kod} | {ad} | {gerek} | {ton} | {p} |\n')
open(f'{K}/gorsel/ULKEELIT-SARTNAME.md', 'w', encoding='utf-8').write(''.join(SART))

I = ['''# Hayalet Avcıları: Dünya Turu ülke elit hayaletleri için ChatGPT istem paketi (EL01–EL26)

Hazırlandı: 2 Aralık 2026 (KAR2). Tasarım ve ülke tablosu: `gorsel/ULKEELIT-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/ulkeelit_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **4 sütun × 4 satır** (hücre 384 × 256). Her ülke 2 satır × 4 sütun; soldan sağa, yukarıdan aşağıya:
  kalkanlı, ışınlanan, bölünen, çağıran / atılgan, aynalı, gölge, şifacı. 26 pafta, 51 ülke × 8 = 408 resim; EL26 tek ülkelidir (üst iki satır).
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.
- İçerik kuralı: bayrak, yazı, dinî simge ya da yapı, gerçek silah, insan yüzü, klişe yok.
- Codex bazı sözcükleri işlev tarifi sanıp reddedebilir; istemlerde yalnız "2D illustrated sprite art for a cute children's video
  game" dili kullanılır.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_ISTEM=CHATGPT-ISTEMI-ULKEELIT.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamelit \\
  python3 araclar/codex_gorsel.py EL01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek EL01` (tablo: `ELIT_PAFTALAR`). Çıktı: `elit-<tür>-<kod küçük>.webp` (uzun kenar 192).

## Paftalar
''']
for p, ls in PAFTALAR:
    ekler = [f'www/gorsel/elit-{t}.webp' for t in TUR] + [f'www/gorsel/hayalet-normal-{u[0].lower()}.webp' for u in ls]
    baslik = ', '.join(u[1] for u in ls)
    ozet = '\n'.join(f'Satır {2 * n + 1}-{2 * n + 2}, {u[1]} ({u[0]}): {u[4]}; gövde tonu {u[3]}.' for n, u in enumerate(ls))
    ekl = ', '.join('`' + e + '`' for e in ekler)
    kodlar = ', '.join(u[0] for u in ls)
    tek = len(ls) == 1
    blok = []
    for n, u in enumerate(ls):
        blok.append(f'COUNTRY {n + 1} = ROWS {2 * n + 1} and {2 * n + 2} ({u[1]}): accessory family: {u[2]}.{EKSTRA.get(u[0], "")} Body tone of this country\'s ghosts: {u[3]}.')
        for j in range(2):
            satir = TUR[j * 4:j * 4 + 4]
            blok.append(f'ROW {2 * n + 1 + j}: ' + ' | '.join(f'column {c + 1} {t.upper()}' for c, t in enumerate(satir)) + '.')
    if tek:
        blok.append('ROWS 3 and 4: leave COMPLETELY EMPTY and transparent (this sheet has only one country).')
    tarif = '\n'.join(f'   {t.upper()}: {TARIF[t]}' for t in TUR)
    nl = '\n'
    adet = 8 if tek else 16
    ulke_cumle = ('Rows 1-2 are the country of this sheet and rows 3-4 stay empty.' if tek
                  else 'Rows 1-2 are the first country and rows 3-4 the second country.')
    sondaki = 'The last attached picture is the ordinary ghost' if tek else 'The last two attached pictures are the ordinary ghosts'
    ulkeler_c = 'the country' if tek else 'the two countries'
    I.append(f'''
### {p}: {baslik} (saydam, {len(ls)} ülke × 8 elit)

{ozet}

Ekler: {ekl}.
Kesim: ülkeler {kodlar} (üst iki satır birinci{'' if tek else ', alt iki satır ikinci'} ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. {sondaki} of {ulkeler_c} of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet {p}: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). {ulke_cumle} Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, {adet} in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
{tarif}

{nl.join(blok)}
```
''')
open(f'{K}/gorsel/CHATGPT-ISTEMI-ULKEELIT.md', 'w', encoding='utf-8').write(''.join(I))
print('yazıldı', len(I) - 1, 'pafta')
