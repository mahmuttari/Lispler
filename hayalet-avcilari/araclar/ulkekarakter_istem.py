#!/usr/bin/env python3
# Ülkeye özel yardımcı bot ve hayalet paftalarının (UK01-UK17) istem dosyasını ve şartnamesini üretir:
#   python3 hayalet-avcilari/araclar/ulkekarakter_istem.py
# Çıktı: gorsel/CHATGPT-ISTEMI-ULKEKARAKTER.md, gorsel/ULKEKARAKTER-SARTNAME.md. Tek kaynak: aşağıdaki tablo.
import os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# kod, ad (tr), aksesuar (İngilizce istem metni), gövde tonu (İngilizce), kısa gerekçe (Türkçe)
U = [
 ('TR', 'Türkiye', 'one red tulip flower with a green leaf tucked on top of the head and a woven red-and-gold patterned sash; no hat', 'soft turquoise-blue', 'tepede lale ve dokuma kuşak; çini turkuazı'),
 ('UA', 'Ukrayna', 'a little wreath of daisies and poppies with green leaves and a cross-stitch embroidered ribbon in red and black; any hanging wreath ribbons are pink and orange', 'warm cream', 'çiçek tacı ve işlemeli şerit'),
 ('PL', 'Polonya', 'a small cap with a bunch of colourful flowers and green, orange and pink paper ribbons, and a flower-embroidered vest trim', 'sky blue', 'Krakowiak şapkası, çiçekli kurdeleler'),
 ('DE', 'Almanya', 'a small green felt mountain hat with a feather and brown suspender straps', 'light sand beige', 'tüylü dağ şapkası ve askı'),
 ('GB', 'Birleşik Krallık', 'a tartan scarf in green and red and a small woollen bobble beret', 'moss green', 'ekose atkı ve ponponlu bere'),
 ('FR', 'Fransa', 'a soft slouchy beret tilted to one side and a tiny sprig of lavender', 'lavender purple', 'bere ve lavanta'),
 ('IT', 'İtalya', 'a small three-cornered carnival hat with gold trim and a curly ribbon', 'warm teal', 'karnaval şapkası, altın şerit'),
 ('ES', 'İspanya', 'a red carnation hair-comb with a ruffled lace edge', 'coral red', 'karanfil tokası ve fırfır'),
 ('MA', 'Fas', 'a pointed hood with blue-and-orange tile-mosaic trim', 'deep tile blue', 'sivri kapüşon, zellij mozaik süsü'),
 ('DZ', 'Cezayir', 'a small embroidered burgundy velvet cap with gold thread', 'dusty sand', 'işlemeli kadife kep'),
 ('CI', 'Fildişi Sahili', 'a bright orange wax-print head wrap tied in a bow', 'sunny orange', 'baskılı baş bağı'),
 ('GH', 'Gana', 'a woven kente-pattern scarf in gold, black and burgundy', 'golden yellow', 'kente dokuma atkı'),
 ('NG', 'Nijerya', 'a soft folded cap and a bold turquoise-and-white embroidered collar', 'coral and teal', 'katlı şapka, nakışlı yaka'),
 ('CD', 'Kongo DC', 'a cap with geometric cut-pile raffia-cloth patterns in brown and cream', 'earthy brown', 'rafya kumaş geometrik desen'),
 ('AO', 'Angola', 'a red-and-yellow geometric-print head wrap', 'ocean teal', 'geometrik baş bağı'),
 ('ZA', 'Güney Afrika', 'a wide bright beadwork collar made of colourful geometric rectangles', 'bright cobalt blue', 'boncuk işi geometrik yaka'),
 ('MZ', 'Mozambik', 'a capulana-cloth head wrap in turquoise and orange with white dots', 'sea green', 'capulana baş bağı'),
 ('MG', 'Madagaskar', 'a woven straw hat and a small red-earth coloured poncho', 'red-clay terracotta', 'hasır şapka, kızıl toprak'),
 ('TZ', 'Tanzanya', 'a kanga-cloth head wrap in purple and yellow with bold circles', 'violet purple', 'kanga baş bağı'),
 ('UG', 'Uganda', 'a soft pink-and-cream shoulder wrap with a pleated sash', 'rose pink', 'omuz şalı ve pileli kuşak'),
 ('KE', 'Kenya', 'a wide beaded collar and head band in red, blue and yellow beads', 'savanna red', 'boncuk yaka ve alın bandı'),
 ('ET', 'Etiyopya', 'a white woven shawl with a green-and-gold woven border', 'warm coffee brown', 'yeşil-altın bordürlü dokuma şal'),
 ('SD', 'Sudan', 'a light white cotton shoulder cloth and a woven straw medallion', 'pale desert cream', 'pamuk omuz örtüsü'),
 ('EG', 'Mısır', 'a striped blue-and-gold headcloth with a small lotus-flower badge', 'nile turquoise', 'çizgili başlık, lotus rozet'),
 ('YE', 'Yemen', 'a striped hand-woven sash with a plain round brass buckle (no dagger, no knife, no weapon of any kind) and a small round brown wool cap', 'honey brown', 'dokuma kuşak ve yün kep'),
 ('SA', 'Suudi Arabistan', 'a small date-palm-fibre woven hat and a red, black and cream woven belt with a plain round buckle (no dagger, no knife, no weapon of any kind)', 'sandy gold', 'hurma lifi şapka, sadu kuşak'),
 ('PS', 'Filistin', 'a small wreath of olive leaves on the head and a collar with red-and-orange cross-stitch embroidery; NO checkered or patterned headscarf of any kind and no scarf over the head', 'olive green', 'çapraz dikiş işleme, zeytin dalı'),
 ('IQ', 'Irak', 'a woven reed hat and a river-blue woven scarf', 'date-palm gold', 'kamış şapka, dokuma atkı'),
 ('IR', 'İran', 'a small cap in a geometric kilim pattern in turquoise and yellow', 'turquoise', 'kilim desenli kep'),
 ('UZ', 'Özbekistan', 'an ikat-patterned shawl and a small square embroidered cap', 'azure blue', 'ikat şal ve nakışlı kep'),
 ('AF', 'Afganistan', 'a collar with tiny mirror-embroidery and a small mirrored cap in red', 'ruby red', 'aynalı işleme yaka ve kep'),
 ('PK', 'Pakistan', 'a deep-blue and crimson block-print ajrak shawl and a small painted-flower badge', 'marigold yellow', 'ajrak şalı, boyalı çiçek'),
 ('IN', 'Hindistan', 'a gold-bordered pink and orange silk scarf wrapped over the head', 'blossom pink', 'altın kenarlı ipek şal'),
 ('BD', 'Bangladeş', 'a patchwork kantha-stitch scarf in blue and cream and a small water-lily badge', 'river green-blue', 'kantha dikişli atkı, nilüfer'),
 ('MM', 'Myanmar', 'a pleated silk head wrap with a wing-shaped knot in gold and purple', 'orchid purple', 'ipek baş sargısı'),
 ('TH', 'Tayland', 'an orange-and-gold silk sash and a tiny orchid flower in the hair', 'tangerine orange', 'ipek kuşak ve orkide'),
 ('MY', 'Malezya', 'a folded songket headcloth in gold and red thread', 'lagoon teal', 'songket altın dokuma başlık'),
 ('ID', 'Endonezya', 'a small batik-patterned brown-and-cream head cap', 'leaf green', 'batik desenli başlık'),
 ('PH', 'Filipinler', 'a wide cone-shaped woven salakot hat in pale straw colour', 'sky and sand', 'geniş hasır salakot'),
 ('VN', 'Vietnam', 'a cone-shaped woven palm-leaf hat with a ribbon', 'golden yellow', 'koni hasır şapka'),
 ('CN', 'Çin', 'a red-and-gold silk knot sash and a round stand-up collar', 'lacquer red', 'ipek düğüm kuşağı'),
 ('KR', 'Güney Kore', 'a rainbow-striped sleeve-band scarf and two long pastel ribbon tails', 'pastel pink-blue', 'çok renkli şerit atkı ve kurdele'),
 ('JP', 'Japonya', 'a navy-and-pink wrapping-cloth scarf and a cherry-blossom hair clip', 'cherry blossom pink', 'bohça bezi atkı, kiraz çiçeği'),
 ('RU', 'Rusya', 'a small embroidered gold-and-teal half-crown headpiece and a blue-and-white painted-pattern scarf', 'snow blue', 'işlemeli başlık, mavi-beyaz desen'),
 ('CA', 'Kanada', 'a fur-trimmed ear-flap hat and a red-and-black checked scarf', 'cream and red', 'kürklü şapka, kareli atkı'),
 ('US', 'ABD', 'a small wide-brim cowboy hat and a knotted bandana scarf', 'desert orange', 'kovboy şapkası, bandana'),
 ('MX', 'Meksika', 'a small wide-brim embroidered sombrero and a tiny strand of colourful paper-cut bunting', 'magenta pink and teal', 'sombrero, kâğıt süs'),
 ('CO', 'Kolombiya', 'a black-and-white patterned woven straw hat', 'emerald green', 'desenli hasır şapka'),
 ('PE', 'Peru', 'a knitted ear-flap chullo cap in red and yellow geometric patterns', 'terracotta orange', 'kulaklı örgü kep'),
 ('BR', 'Brezilya', 'a tropical flower crown with a few bright feathers and a colourful ribbon', 'rainforest green', 'tropik çiçek tacı'),
 ('AR', 'Arjantin', 'a small flat brown beret and a knotted neckerchief', 'copper gold', 'bere ve boyun bezi'),
]
PAFTALAR = [(f'UK{i + 1:02d}', U[i * 3:i * 3 + 3]) for i in range(17)]
assert len(U) == 51

SART = ['''# Hayalet Avcıları: ülkeye özel yardımcı bot ve hayaletler (UK01–UK17)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Her ülkenin küçük botlarını da o ülkeye has yapalım çeşitlensin, hayaletleri de
aynı şekilde farklılaştıralım, yakaladığında hepsi aynı renk oluyor onu da çeşitlendirelim."*

## Kapsam

- **Yardımcı Bot** (`bot.webp`): Dünya Turu'nda her ülkede o ülkenin sürümü `bot-<kod küçük>.webp`. Aynı küçük robot gövdesi (gri
  metal, uzun siyah saç, dişli ekran yüz, mavi ışıklar, küçük blaster); ülkeye özgü tek bir aksesuar ve renk vurgusu eklenir.
  Not: bot varsayılan olarak `uc-avci.js` içinde kodla kurulan 3D modelle çizilir; ülke resmi 3D kapalıyken (Ayarlar, kare süresi
  korumasıyla kapanma, WebGL yok) kullanılan resim yoludur.
- **Hayaletler**: normal (`hayalet-normal-<kod>`), mini (`hayalet-mini-<kod>`) ve atıcı (`hayalet-atici-<kod>`). Aynı sevimli
  hayalet; gövde tonu ülkeye göre değişir, tek bir küçük aksesuar eklenir. Elit hayaletler ve `boss-<KOD>` zaten ülkeye özgüdür,
  değişmez. Animasyon: ülke sürümü tek resimdir; süzülme, nefes ve vurulma parlaması kodla (`hayaletAnim`) sürer, kare dizisi yoktur.
- **Ölüm rengi**: yalnız kod. Her hayalet kimliğinden tohumlu bir ton (8 tonluk palet; Dünya Turu'nda ülkeye göre döner) alır;
  puf kareleri, duman, parçacıklar ve ölüm pop'u o tonla boyanır (`olumTonu`, `anim.js`).

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, insan yüzü, klişe ya da küçümseyen öğe yok. Aksesuarlar yalnız giyim, dokuma, bitki ve zanaat
  öğeleridir. Renkler bayrak düzeninden değil doğadan ve zanaattan gelir.
- Hayalet gövdesi şeklini korur (kubbe baş, dalgalı etek, iki nokta göz, oval ağız); atıcı, kaşlı ve öfkeli yüzle ayırt edilir; mini,
  yuvarlak ve bebek oranlı. Aksesuar küçük kalır (hayaletin %30'unu geçmez); hayalet okunaklı kalmalıdır.
- Bir ülkenin dört resmi (bot, normal, mini, atıcı) aynı aksesuar ailesini ve tonu paylaşır.

## Ülke tablosu

| Kod | Ülke | Aksesuar (bot ve hayalet) | Gövde tonu | Pafta |
|---|---|---|---|---|
''']
for p, ls in PAFTALAR:
    for kod, ad, ak, ton, gerek in ls:
        SART.append(f'| {kod} | {ad} | {gerek} | {ton} | {p} |\n')
open(f'{K}/gorsel/ULKEKARAKTER-SARTNAME.md', 'w', encoding='utf-8').write(''.join(SART))

I = ['''# Hayalet Avcıları: Dünya Turu ülke karakterleri için ChatGPT istem paketi (UK01–UK17)

Hazırlandı: 2 Aralık 2026. Tasarım ve ülke tablosu: `gorsel/ULKEKARAKTER-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/ulkekarakter_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **4 sütun × 3 satır** (hücre 384 × 341 px). Her satır bir ülke; sütunlar soldan sağa: 1 yardımcı bot,
  2 normal hayalet, 3 mini hayalet, 4 atıcı hayalet (17 pafta × 3 ülke × 4 = 204 resim).
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.
- İçerik kuralı: bayrak, yazı, dinî simge ya da yapı, insan yüzü, klişe yok.
- Codex bazı sözcükleri işlev tarifi sanıp reddedebilir; istemlerde yalnız "2D illustrated sprite art for a cute children's video
  game" dili kullanılır.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-ULKEKARAKTER.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamkarakter \\
  python3 araclar/codex_gorsel.py UK01 UK02
```

## Kesim

`python3 araclar/gorsel_kes.py --ek UK01` (tablo: `KARAKTER_PAFTALAR`). Çıktı: `bot-<kod küçük>.webp`,
`hayalet-normal-<kod>.webp`, `hayalet-mini-<kod>.webp`, `hayalet-atici-<kod>.webp` (uzun kenar 160; mevcut genel resimlerle aynı).

## Paftalar
''']
for p, ls in PAFTALAR:
    ekler = ['www/gorsel/bot.webp', 'www/gorsel/hayalet-normal.webp', 'www/gorsel/hayalet-mini.webp', 'www/gorsel/hayalet-atici.webp'] + [f'www/gorsel/boss-{u[0]}.webp' for u in ls]
    satirlar = [f'ROW {n} ({u[1]}): accessory: {u[2]}. Body tone of the ghosts: {u[3]}.' for n, u in enumerate(ls, 1)]
    baslik = ', '.join(u[1] for u in ls)
    ozet = '\n'.join(f'Satır {n}, {u[1]} ({u[0]}): {u[4]}; gövde tonu {u[3]}.' for n, u in enumerate(ls, 1))
    ekl = ', '.join('`' + e + '`' for e in ekler)
    kodlar = ', '.join(u[0] for u in ls)
    nl = '\n'
    I.append(f'''
### {p}: {baslik} (saydam, 3 satır × 4 karakter)

{ozet}

Ekler: {ekl}.
Kesim: satırlar ülke sırasıyla {kodlar}; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet {p}: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

{nl.join(satirlar)}
```
''')
open(f'{K}/gorsel/CHATGPT-ISTEMI-ULKEKARAKTER.md', 'w', encoding='utf-8').write(''.join(I))
print('yazıldı', len(I))
