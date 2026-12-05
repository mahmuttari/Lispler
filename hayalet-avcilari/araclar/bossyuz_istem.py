#!/usr/bin/env python3
# Boss yüz ifadesi karelerinin (BYZ1: kovalama, bekleme, kırpma/kıkırdama, acı, öfke) paftalarını (BY01-BY13) ve şartnamesini üretir:
#   python3 hayalet-avcilari/araclar/bossyuz_istem.py
# Çıktı: gorsel/CHATGPT-ISTEMI-BOSSYUZ.md, gorsel/BOSSYUZ-SARTNAME.md. Satır = ülke bossu (51, sıra yuz_istem.py ile aynı) + klasik boss (52. satır).
# Sütunlar: kovala, bekle, kirp, aci, ofke (5 sütun × 4 satır, hücre 307 × 256).
import ast, os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
_ag = ast.parse(open(f'{K}/araclar/ulkekarakter_istem.py', encoding='utf-8').read())
U = next(ast.literal_eval(n.value) for n in _ag.body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'U')
assert len(U) == 51
GENEL = ('GENEL', 'Klasik oyun', 'the golden crown with a red jewel (the classic boss)', 'the exact red of the attached classic boss', 'taçlı klasik boss')
SATIRLAR = list(U) + [GENEL]
PAFTALAR = [(f'BY{i + 1:02d}', SATIRLAR[i * 4:i * 4 + 4]) for i in range(13)]
assert len(SATIRLAR) == 52

def ek_yolu(kod):
    return 'www/gorsel/hayalet-boss.webp' if kod == 'GENEL' else f'www/gorsel/boss-{kod}.webp'

SUTUNLAR = [('kovala', 'CHASE'), ('bekle', 'WAIT'), ('kirp', 'BLINK'), ('aci', 'HURT'), ('ofke', 'RAGE')]

IFADE = '''THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.'''

SART = ['''# Hayalet Avcıları: boss yüz ifadeleri (BY01–BY13)

Hazırlandı: 5 Aralık 2026 (BYZ1). Kullanıcının isteği: *"Bölüm sonu boss yüz ifadesi daha sempatik ve hareketli olsun; kovalarken sempatik bir kızgınlık,
dururken farklı gibi, daha hareketli bir yapısı olsun."* İki katman: (A) kodla canlılık: `www/boss-yuz.js` (durum makinesi, yumuşak geçiş, ez-uzat, öne eğilme, nefes,
bakınma, şişme, titreme); (B) bu paftalar: boss resminin beş ifade karesi.

## Kapsam

- Her satır (51 ülke bossu + klasik boss) × 5 ifade = 52 × 5 = **260 resim**. Anahtarlar: Dünya Turu'nda `boss-<KOD>-kovala|bekle|kirp|aci|ofke`, klasikte
  `hayalet-boss-kovala|bekle|kirp|aci|ofke` (ASCII: "kırp" → kirp, "acı" → aci, "öfke" → ofke).
- **Kovalama:** sempatik kızgınlık (çatık ama sevimli kaş, kabarık yanak, somurtma; diş yok). Oyuncuya doğru hızlı giderken.
- **Bekleme:** meraklı ve haylaz (bir göz kırpık, tek kaş havada, çarpık gülümseme). Dururken ya da yavaşken.
- **Kırpma:** bekleme yüzü, iki göz mutlu kemer gibi kapalı. Hem göz kırpma hem kıkırdama sallantısı için (kovalarken boss kırpmaz: bakışı kilitli).
- **Acı:** gözler ">" "<", ağız geniş "vaay"; vurulunca 0,3 sn.
- **Öfke:** kovalamanın çok kızgın hâli (öfke evresi: can %25'in altı); yine sevimli.
- Gövde, renk, kostüm, boyut ve konum örnek resimle BİREBİR aynıdır (resim kodla örneğin yerine geçer); yalnız yüz değişir. Örnek = oyunda görünen boss resmi.
- Ülke resimleri tembel yüklenir (`gorsel.js _ULKE_TEMBEL`); uzun kenar 256 px.

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, silah, insan yüzü yok; örnekteki kostüm aynen kalır (yeni öğe eklenmez; gözyaşı, ter, yıldız, kıvılcım yok).
- Pafta 1536 × 1024, saydam; **5 sütun × 4 satır** (hücre 307 × 256). Her satır bir boss; sütunlar: kovala, bekle, kirp, aci, ofke. 13 pafta × 4 satır = 52 satır
  = 51 ülke + klasik (BY13 son satırı klasik).
- Her resim tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Pafta |
|---|---|---|
''']
for p, ls in PAFTALAR:
    for kod, ad, ak, ton, gerek in ls:
        SART.append(f'| {kod} | {ad} | {p} |\n')
open(f'{K}/gorsel/BOSSYUZ-SARTNAME.md', 'w', encoding='utf-8').write(''.join(SART))

I = ['''# Hayalet Avcıları: boss yüz ifadeleri için ChatGPT istem paketi (BY01–BY13)

Hazırlandı: 5 Aralık 2026 (BYZ1). Tasarım: `gorsel/BOSSYUZ-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/bossyuz_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **5 sütun × 4 satır** (hücre 307 × 256). Her satır bir boss; sütunlar soldan sağa: kovala, bekle, kirp, aci, ofke.
- Mevcut boss resmi paftaya ek verilir (oranı korunur): gövde, renk, kostüm ve kadraj aynı kalır, yalnız yüz değişir.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_EK_ORAN=1 CODEX_EK_SINIR=5 CODEX_ISTEM=CHATGPT-ISTEMI-BOSSYUZ.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hambossyuz \\
  python3 araclar/codex_gorsel.py BY01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek BY01` (tablo: `BOSSYUZ_PAFTALAR`). Çıktı: `boss-<KOD>-<ifade>.webp`; klasik satır `hayalet-boss-<ifade>.webp`.

## Paftalar
''']
for p, ls in PAFTALAR:
    sira = '; '.join(f'picture {n}: the boss of ROW {n} ({u[1]})' for n, u in enumerate(ls, 1))
    ozet = '\n'.join(f'Satır {n}, {u[1]} ({u[0]}): {u[4]}.' for n, u in enumerate(ls, 1))
    ekl = ', '.join('`' + ek_yolu(u[0]) + '`' for u in ls)
    baslik = ', '.join(u[1] for u in ls)
    kodlar = ', '.join(u[0] for u in ls)
    I.append(f'''
### {p}: {baslik} (saydam, 4 satır × 5 ifade)

{ozet}

Ekler: {ekl}.
Kesim: satırlar sırasıyla {kodlar}; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): {sira}.
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet {p}: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

{IFADE}
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```
''')
open(f'{K}/gorsel/CHATGPT-ISTEMI-BOSSYUZ.md', 'w', encoding='utf-8').write(''.join(I))
print('yazıldı', len(I) - 1, 'pafta')
