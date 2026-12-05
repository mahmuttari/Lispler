#!/usr/bin/env python3
# Oyun efektleri (www/ses-sentez.js sentez sesleri) için ElevenLabs ses üretimi (sound-generation), 2 Aralık 2026.
# Kullanıcı: "Bomba ve elektrik efekti, dondurma efekti gibi bütün ElevenLabs'te üretilmemiş efektleri ElevenLabs'te ürettir."
# Anahtar dosyada yok: bulut ortamında vekil ekler; başka yerde ELEVENLABS_API_KEY ortam değişkeni xi-api-key başlığına konur.
#   python3 araclar/sfx_oyun.py [ad ...]        → www/sfx/oyun/<ad>-<n>.m4a (mevcut dosyaya dokunmaz)
#   python3 araclar/sfx_oyun.py --yeniden ad-n  → o dosyayı yeniden üretir (ör. bomba-1)
#   python3 araclar/sfx_oyun.py --duzelt ad-n alt üst sıkıştırma → kredi harcamadan yerel süzgeç + yumuşak sıkıştırma (SFX4)
#   python3 araclar/sfx_oyun.py --olc           → yalnız ölçüm (kredi harcamaz), kaydı günceller
# Her dosya: baştaki sessizlik kırpılır, en fazla KES sn, son 60 ms yumuşar, mono, tepe 0,7'ye normalize (sentez tamponlarıyla
# aynı düzey; karışım SES_HACIM ile yapılır), AAC 64k. Kayıt: araclar/sfx-oyun-kayit.json (istem, sürüm, ölçüm, kredi).
import json, os, subprocess, sys, tempfile, time, urllib.request
import numpy as np
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'www', 'sfx', 'oyun')
KAYIT = os.path.join(KOK, 'araclar', 'sfx-oyun-kayit.json')
SR = 44100
ORTAK = ', short clean game sound effect for a cute cozy cartoon kids game, friendly, not scary, no music, no voice'
# Başka araçla üretilen dosyalar (kullanıcı, 3 Aralık 2026: kaybetme müziği Suno'dan): kayıtları korunur, bu betik onları
# yeniden üretmez ve istemlerini ezmez; --olc yalnız ölçümü günceller.
HARICI = {'lose'}
# ad: (öncelik grubu, [(üretilen_süre, kes_süre, istem), ...]); sürüm sayısı = liste uzunluğu
S = {
 # sık çalanlar: 3 sürüm
 'click': ('a', [
   (0.5, 0.18, 'a tiny soft button tap click, wooden plop'),
   (0.5, 0.18, 'a gentle cute ui tick, small bubble pop click'),
   (0.5, 0.18, 'a quick light finger tap on a toy button')]),
 'fire': ('a', [
   (0.5, 0.30, 'a quick cartoon pew shot from a toy ghost blaster, tiny zap'),
   (0.5, 0.30, 'a light snappy magic zip shot, bright pop and short whoosh'),
   (0.5, 0.30, 'a small bouncy plasma pew, cute short blaster')]),
 'fireBaloncuk': ('a', [
   (0.5, 0.35, 'a bubble gun shot, cute bubbly bloop with a soft pop'),
   (0.5, 0.35, 'a rising soapy bubble blow and pop, playful'),
   (0.5, 0.35, 'a springy bubble burst shot, blup blip')]),
 'fireLazer': ('a', [
   (0.5, 0.35, 'a cartoon laser blaster pew, bright falling zap'),
   (0.5, 0.35, 'a sci-fi toy ray gun zap, quick descending pew'),
   (0.5, 0.35, 'a short zippy laser beam shot, cute space blaster')]),
 'fireYesil': ('a', [
   (0.5, 0.40, 'two quick squishy green slime blaster shots, pew pew'),
   (0.5, 0.40, 'a double wet slime splat shot, quick two part squelch zap'),
   (0.5, 0.40, 'two fast gooey toy blaster pops in a row')]),
 'firePompali': ('a', [
   (0.8, 0.50, 'a cartoon shotgun blast, punchy pump boom with a short rattle, not violent'),
   (0.8, 0.50, 'a deep toy cannon boom and quick pump click, punchy'),
   (0.8, 0.50, 'a chunky cartoon scatter blast, thump with sprinkle of pellets')]),
 'hit': ('a', [
   (0.5, 0.22, 'a soft cartoon bonk thud impact, short'),
   (0.5, 0.22, 'a dull rubbery punch hit, quick thump'),
   (0.5, 0.22, 'a small bouncy smack impact, cute thwack')]),
 'kill': ('a', [
   (0.8, 0.50, 'a cute ghost defeated poof with a rising sparkle chime'),
   (0.8, 0.50, 'a little cartoon pop and twinkly upward swirl, ghost vanishing'),
   (0.8, 0.50, 'a puff of smoke pop followed by tiny sparkle, ghost banished, warm and mid pitched, not shrill')]),
 'pickup': ('a', [
   # SFX3 (3 Aralık 2026): kullanıcı "altın toplama sesi daha belirgin, çın çın olmalı" dedi: iki vuruşlu metalik zil/madeni para (6 sürüm).
   (0.5, 0.38, 'two quick warm metallic bell dings in a row, ching ching, handbell tone, the second one higher, not shrill, mid pitched'),
   (0.5, 0.38, 'a loud bright metallic coin ding ding, clear bell tone, punchy, the second ding higher'),
   (0.5, 0.38, 'two sharp loud metal triangle instrument dings, ting ting, the second one higher, bright and punchy'),
   (0.5, 0.38, 'a retro platformer double coin pickup, two bright blips ba-ding, mid pitched, the second note higher'),
   (0.5, 0.38, 'two loud bright glockenspiel bell notes, ding ding, the second note higher, clear and punchy'),
   (0.5, 0.38, 'two quick xylophone and glockenspiel like bell notes, chin chin, mid register, rising')]),
 # orta sıklıkta: 2 sürüm
 'toast': ('b', [
   (0.5, 0.25, 'a gentle notification bell ding, soft two note chime'),
   (0.5, 0.25, 'a soft friendly pop-up blip, warm little marimba tone')]),
 'damage': ('b', [
   (0.8, 0.55, 'a player takes damage, cartoon ouch bonk with a short descending wobble'),
   (0.8, 0.55, 'a soft hurt thud and a sad downward slide whistle blip')]),
 'gem': ('b', [
   (0.8, 0.60, 'a shiny gem collected, sparkling ascending glass chimes'),
   (0.8, 0.60, 'a crystal jewel pickup, quick glittery bell arpeggio')]),
 'emerald': ('b', [
   (1.0, 0.70, 'a magical emerald collected, rising shimmer with twinkling bells'),
   (1.0, 0.70, 'a precious green gem reward, swelling sparkle and glassy chimes')]),
 'buy': ('b', [
   (0.8, 0.55, 'a shop purchase, cash register ka-ching with a bright bell'),
   (0.8, 0.55, 'a cute coin drop and happy chime, buying an item')]),
 'fireBazuka': ('b', [
   (1.0, 0.65, 'a cartoon bazooka launch, deep thump and rushing whoosh'),
   (1.0, 0.65, 'a toy rocket launcher fwoomp, big soft boom and air blast')]),
 # SFX3 (3 Aralık 2026): bomba patlaması 10 sürüm, kalın gümbürtüden ince patlamaya (oyunda perde de değişir)
 'bomba': ('a', [
   (1.5, 1.1, 'cartoon bomb explosion, punchy boom with debris, short, kid friendly game'),
   (1.5, 1.1, 'a big fluffy cartoon explosion, deep boom and rumbling falling debris'),
   (1.5, 1.1, 'a very deep heavy cartoon boom explosion, low sub bass thud and soft rumble'),
   (0.8, 0.6, 'a small high pitched cartoon pop explosion, bright little bang with a tiny sparkle'),
   (1.2, 0.85, 'a punchy mid pitched boom with a crackle of confetti'),
   (1.2, 0.9, 'a firework burst, bright crackling bang with a shimmering tail'),
   (1.5, 1.1, 'a big bass drum like thump explosion with a soft rumbling tail'),
   (0.6, 0.45, 'a quick sharp cartoon firecracker bang, snappy crack'),
   (1.2, 0.85, 'a bouncy rubbery boing boom, cartoon blast with a springy tail'),
   (1.2, 0.9, 'a whooshing puff explosion, airy boom and a light rain of tiny debris')]),
 # SFX3: düşen bombanın ıslığı (yukarıdan aşağı inen fiyuuu), 10 sürüm
 'bombaDus': ('a', [
   (0.8, 0.7, 'a cartoon falling bomb whistle, high pitch sliding down smoothly, fiuuuu'),
   (0.8, 0.7, 'a long descending slide whistle, cute bomb dropping from the sky'),
   (0.8, 0.7, 'a low pitched deep falling whoosh sliding down, heavy bomb dropping'),
   (0.6, 0.5, 'a quick short high pitched falling zip whistle'),
   (0.8, 0.7, 'an airy wind whistle falling downward, soft whoosh with a pitch drop'),
   (0.8, 0.7, 'a bouncy wobbly cartoon swoop down, vibrato slide whistle'),
   (0.8, 0.65, 'a rocket like whistling scream descending fast'),
   (0.8, 0.7, 'a thick hollow tube whoosh going down, deep fwooom'),
   (0.6, 0.5, 'a tiny cute whistle falling like a falling star'),
   (0.7, 0.6, 'a sharp thin whistling fall with a small tail')]),
 # SFX3: sıradan atıcı hayaletin düz mermi atışı (hAtis) ve boss mermisi (bossAtis), 10'ar sürüm
 'hAtis': ('a', [
   (0.5, 0.35, 'a ghostly airy fuu puff shot, soft cute breath'),
   (0.5, 0.35, 'a gooey slime plop shot, wet bloop'),
   (0.5, 0.35, 'a spirit wail short vwiii, wispy rising and falling'),
   (0.5, 0.35, 'a soft whooshy ectoplasm spit, quick pfft'),
   (0.5, 0.35, 'a tiny bubbly glub shot, watery blub pop'),
   (0.5, 0.35, 'a hollow low hoo breath blast, ghostly'),
   (0.5, 0.35, 'a tiny wobbly theremin pew zap, thin and cute'),
   (0.5, 0.35, 'a fluffy cotton puff launch, soft thump pff'),
   (0.5, 0.35, 'a squishy rubber squeak shot, cartoon squeak pop'),
   (0.5, 0.35, 'an echoey hollow whoop, quick cute ghost whoop')]),
 'bossAtis': ('b', [
   (0.8, 0.5, 'a heavy ghost boss fireball shot, deep thoomp whoosh, powerful'),
   (0.8, 0.5, 'a big dark energy blast launch, bassy whomp'),
   (0.8, 0.5, 'a growling magic cannon boom, chunky and strong'),
   (0.8, 0.5, 'a deep gong like hit and a whoosh blast'),
   (0.8, 0.5, 'a huge bubbling slime cannon blorp, thick and heavy'),
   (0.8, 0.5, 'a thick rumbling energy charge and release, heavy pew'),
   (0.8, 0.5, 'a deep wobbling bass drop shot, bwomp'),
   (0.8, 0.5, 'a big tuba like horn blast with a whoosh'),
   (0.8, 0.5, 'a thunderous toy cannon boom with a little echo'),
   (0.8, 0.5, 'a roaring wind blast with a heavy thud')]),
 'simsek': ('a', [
   (1.2, 0.80, 'electric zap lightning crackle, sharp cartoon thunderbolt strike'),
   (1.2, 0.80, 'a crackling electric lightning bolt zap with a quick buzz and snap')]),
 'buz': ('a', [
   (1.5, 1.00, 'magical ice freeze crystallizing shimmer, glassy cracking and sparkle'),
   (1.5, 1.00, 'a frost spell freezing sound, icy crackle with a cold twinkling chime')]),
 'roket': ('b', [
   (1.5, 1.00, 'a cartoon rocket flying by, whooshing fire trail rising'),
   (1.5, 1.00, 'a small firework style rocket launch, hissing whoosh with a pop')]),
 # ZIR2 (2 Aralık 2026): zırhlı hayalete vuruş (12 sürüm, torba tekrar önler) ve zırh parçası kopup düşerken (3 sürüm)
 'zirh': ('b', [
   (0.5, 0.40, 'a bright little metal bell clink, tiny cartoon ting with a short ring'),
   (0.5, 0.40, 'a knight shield hit, solid mid pitched metal clank with a short ringing tail'),
   (0.5, 0.40, 'small riveted metal plates jingling, quick clinky rattle'),
   (0.5, 0.40, 'a light tap on a metal helmet, clear ringing ping'),
   (0.5, 0.40, 'a toy sword tapping a steel breastplate, loud crisp clang with a clear ring'),
   (0.5, 0.40, 'a tin toy armor hit, springy metallic boing clang'),
   (0.5, 0.40, 'a tiny steel anvil ting, short clean high ring'),
   (0.5, 0.40, 'a heavy iron pot lid bonk, deep dull metal clong'),
   (0.5, 0.40, 'a metal plate clink, quick double ting'),
   (0.5, 0.40, 'a tuning fork like metallic chime hit, pure ring that fades quickly'),
   (0.5, 0.40, 'an iron gate bar tapped, chunky clunk with a shimmer'),
   (0.5, 0.40, 'a small cymbal like metal splash, shimmering short clang')]),
 'zirhDus': ('b', [
   (0.8, 0.50, 'a piece of armor breaking off and clattering on the ground, metallic crash and bounce'),
   (0.8, 0.50, 'a metal plate popping off and spinning on the floor, rattling clang'),
   (0.8, 0.50, 'a cartoon knight armor piece falling, low clunk then clatter and a small ring')]),
 # ATS1 (2 Aralık 2026): hayalet atış şekilleri (hayalet-atis.js): yaydan fırlatma, büyü atışı, yuvarlanan top, dinamit fitili (kısa); patlama mevcut 'bomba'
 'firlat': ('b', [
   (0.6, 0.4, 'a cartoon lob throw, quick springy whoosh upward with a small thwip, playful'),
   (0.6, 0.4, 'a toy catapult fling, rubbery twang and a soft rising whoosh'),
   (0.6, 0.4, 'a rubber band sling snap with a quick whoosh'),
   (0.6, 0.4, 'a quick high pitched wheep lob, tiny rising whistle'),
   (0.6, 0.4, 'a deep thoomp launch of a toy mortar followed by a short whistle'),
   (0.6, 0.4, 'a springy boing launch, bouncy spring release'),
   (0.6, 0.4, 'a cork pop with an airy whoosh, bottle launch'),
   (0.6, 0.4, 'a wooden catapult creak and swoosh'),
   (0.6, 0.4, 'a ball thrown with a whip and flutter whoosh'),
   (0.6, 0.4, 'a long gliding rising swoosh, soft airy toss')]),
 'buyu': ('b', [
   (0.8, 0.55, 'a magic spell cast, warm sparkly whoosh with a soft rising chime, cute wizard zap, mid pitched'),
   (0.8, 0.55, 'a glittery enchanted orb launched, airy swirl and a twinkling zing'),
   (0.8, 0.55, 'a purple magic orb whoomp, deep humming cast'),
   (0.8, 0.55, 'a high tinkling fairy dust zip'),
   (0.8, 0.55, 'a crackling magic bolt, buzzy zap swell'),
   (0.8, 0.55, 'a bubbly potion spell whoosh with a glug'),
   (0.8, 0.55, 'a mystical harp glissando swish'),
   (0.8, 0.55, 'a soft wind chime swirl whoosh, mellow bells'),
   (0.8, 0.55, 'a low mysterious hum swell and pop'),
   (0.8, 0.55, 'a warm fireball cast, whoosh with a gentle crackle')]),
 'yuvarlan': ('b', [
   (0.6, 0.4, 'a heavy stone ball rolling on the ground, short low rumbling rumble with small pebble crackle'),
   (0.6, 0.4, 'a spiked boulder rolling, quick gravelly rolling rumble'),
   (0.6, 0.4, 'a wooden barrel rolling, hollow rumble'),
   (0.6, 0.4, 'a bowling ball rolling, smooth low rumble'),
   (0.6, 0.4, 'a rock tumbling with bumps, thud thud rumble'),
   (0.6, 0.4, 'a metal ball rolling on stone, gritty ring'),
   (0.6, 0.4, 'a rubber ball bouncing and rolling, boing rumble'),
   (0.6, 0.4, 'a heavy cannonball rolling slowly, deep grumble'),
   (0.6, 0.4, 'small pebbles and sand rolling, soft crunchy rustle'),
   (0.6, 0.4, 'a snowball rolling, soft muffled swish rumble')]),
 'fitil': ('b', [
   (0.6, 0.4, 'a short crackling firework fuse burning, warm low crackle and hiss, fire sizzle, not shrill'),
   (0.6, 0.4, 'a loud punchy dynamite fuse burning, crackling campfire pops and a low hiss, warm'),
   (0.6, 0.4, 'a lit fuse sizzling and spitting, loud mid pitched crackle, wood fire pops'),
   (0.6, 0.4, 'a sparkler fizzing with crackling pops, loud, mid pitched, warm'),
   (0.6, 0.4, 'a match flame whoosh and crackle, loud'),
   (0.6, 0.4, 'a crackling candy sparks, pop rocks, loud'),
   (0.6, 0.4, 'a lit fuse with sputtering fsss and little pops, loud'),
   (0.6, 0.4, 'a steam kettle hiss with warm fire crackles, loud, low'),
   (0.6, 0.4, 'a firework wick hiss with fire crackles and tiny pops, warm and loud, mid pitched'),
   (0.6, 0.4, 'a wet fizz and tiny crackles, loud')]),
 # seyrekler: 1 sürüm
 'boss': ('c', [(1.5, 1.20, 'a giant friendly ghost boss appearing, deep spooky rumbling growl, cartoon, not too scary')]),
 'bossDie': ('c', [(2.5, 2.00, 'a big boss ghost defeated, long dramatic cartoon fall-down wail then a triumphant sparkly chime')]),
 'unlock': ('c', [(1.2, 0.95, 'an item unlocked, magical click and bright ascending four note chime')]),
 'heart': ('c', [(1.2, 0.95, 'a heart restored, warm sweet ascending sparkle chime, healing life up')]),
 'levelUp': ('c', [(1.8, 1.40, 'a level up fanfare, cheerful rising little arpeggio with sparkle, game')]),
 'win': ('c', [(2.5, 2.10, 'a victory jingle, cheerful short triumphant fanfare with sparkles, level complete')]),
 'lose': ('c', [(2.5, 1.90, 'a game over sad descending wobbly trombone womp womp, cute and gentle')]),
 # SFX5: 'lose' artık Suno ezgisi (HARICI); bu istem yalnız tarihçe, ElevenLabs'le yeniden üretilmez
 'guc': ('c', [(1.5, 1.20, 'a power up activated, rising energy whoosh with sparkly chimes, magical')]),
 'kasirga': ('c', [(2.5, 2.20, 'a whirling tornado wind swirl, rising and falling gusts, cartoon storm')]),
 'sifa': ('c', [(1.2, 0.95, 'a healing spell, soft glowing twinkles and gentle warm chime, restoring health')]),
 'gorunmez': ('c', [(1.2, 0.95, 'an invisibility spell, airy fading shimmer, magical vanishing whoosh')]),
 'gok': ('c', [(3.0, 2.60, 'a rolling thunder rumble far in the sky with a distant crack, cartoon storm')]),
 'su': ('c', [(0.8, 0.50, 'a quick water splash, small cute watery sploosh')]),
 'kopru': ('c', [(1.0, 0.75, 'a wooden bridge creaking and sliding into place, short creak and thump')]),
 'timsahCik': ('c', [(1.0, 0.75, 'a cartoon crocodile rising out of the water, splash and a low gurgle')]),
 'timsahIsir': ('c', [(0.6, 0.35, 'a cartoon crocodile snapping jaws chomp, quick snap')]),
 'yildiz': ('c', [(0.8, 0.60, 'a magical star collected, bright twinkling sparkle sweep, warm and mid pitched, not shrill')]),
 # SLH3 (3 Aralık 2026): süper atış sesleri, 12 FARKLI efekt (tek sürüm; www/super-atis.js). Kademe 3 sesleri daha güçlü: yanında '...Buyuk' ikizi var.
 'superEnerji': ('c', [(1.0, 0.8, 'a crackling electric energy arc zap, bright chain lightning jump, powerful toy blaster special shot')]),
 'superYildirim': ('c', [(1.4, 1.1, 'a huge thunder crack with a loud electric zap and rolling boom, mighty lightning special attack')]),
 'superYay': ('c', [(1.0, 0.8, 'a bow string twang with a fast whistling arrow whoosh, strong special arrow shot')]),
 'superOk': ('c', [(1.4, 1.1, 'a heavy powerful arrow release, deep twang and a long piercing whistle with an echoing thud')]),
 'superKristal': ('c', [(1.0, 0.8, 'a magical crystal chime burst, glassy sparkling bell shimmer, special wand spell')]),
 'superKristalYagmur': ('c', [(1.4, 1.1, 'a cascade of crystal shards raining down, glassy tinkling bells and a bright magical swell')]),
 'superSekme': ('c', [(0.9, 0.7, 'a metallic ricochet ping bouncing off stone, bright whining boing and a tiny clink')]),
 'superSekmeBuyuk': ('c', [(1.3, 1.0, 'a loud double ricochet, long whining ping bouncing twice with a metallic ring and a whoosh')]),
 'superSok': ('c', [(1.0, 0.8, 'a heavy hammer shockwave thump, deep ground impact with a rippling pressure wave')]),
 'superSokBuyuk': ('c', [(1.5, 1.2, 'a massive earth shaking boom, giant shockwave blast with deep sub bass and rumbling debris')]),
 'superPatla': ('c', [(1.0, 0.8, 'a bright magical burst pop, sparkling little explosion with a bubbly whoosh')]),
 'superPatlaBuyuk': ('c', [(1.5, 1.2, 'a big firework style blast, powerful boom with crackling sparkles and a shimmering tail')]),
}

# SFX4 (3 Aralık 2026): kullanıcı "bütün rastgele olması gereken ses efektlerini aynı şekilde çeşitlendir" dedi: oyun içinde tekrar
# tekrar çalan her efekt en az 10 sürüm (renk/karakter sabit, doku ve perde farklı). Yeni sürümler mevcutların ARKASINA eklenir;
# ad: (üretilen_süre, kes_süre, [istem, ...]).
EK = {
 'fire': (0.5, 0.30, [
   'a tiny rubbery boing zap shot from a toy ghost blaster',
   'a soft whistling puff pew, light airy toy shot',
   'a crisp little plastic click-pew, snappy toy gun, loud and punchy',
   'a cute sparkly zip with a tiny chime tail, magic shot, warm and mid pitched, not shrill',
   'a squishy short pew with a wet pop, playful',
   'a high pitched piccolo like pew blip, bright',
   'a low friendly thwump pew, rounded blaster']),
 'fireBaloncuk': (0.5, 0.35, [
   'a tiny high bubble blip and a soft pop',
   'a low glubby bubble bloop with a wet pop',
   'a squeaky soap bubble blow, quick fweep and pop',
   'a bouncy rubber bubble boing, round and cute',
   'a fizzy champagne bubble burst shot',
   'a watery bloop blup blup shot, three tiny bubbles',
   'a light airy balloon pop with a small whoosh']),
 'fireLazer': (0.5, 0.35, [
   'a thin high pitched laser pew, quick bright zip',
   'a low fat laser zwoom blast, cute and chunky',
   'a rising laser zap, pitch going up, toy ray gun',
   'a twin quick pew pew laser blip',
   'a buzzy retro arcade laser shot, falling blip',
   'a glassy electric laser ping, short bright zing',
   'a wobbly sci-fi toy laser, vibrato zap']),
 'fireYesil': (0.5, 0.40, [
   'two quick wet slime plops, squelch squelch',
   'a thick gooey double splurt shot, low and juicy',
   'a high pitched squishy squeak pop pop',
   'a bubbling green goo spit, blorp blorp',
   'a rubbery double boing slime shot',
   'two sticky splat pops, one high one low',
   'a fast gloopy pew pew, wet and cute']),
 'firePompali': (0.8, 0.50, [
   'a chunky cartoon cannon boom with a cork pop, not violent',
   'a deep thump and a quick shower of tiny pellets, toy blaster',
   'a punchy snappy blast with a short echo, cartoon shotgun',
   'a woody boom and click clack pump, toy shotgun',
   'a puffy confetti cannon pop with a thud',
   'a bass thump and a rattle of beads, cartoon scatter shot',
   'a rubbery boom with a springy tail, chunky toy gun']),
 'fireBazuka': (1.0, 0.65, [
   'a toy bazooka launch, deep fwump and a long whoosh',
   'a cartoon rocket launcher thoomp with a hissing trail',
   'a big cork pop and a rushing air blast, bazooka toy',
   'a bass boom followed by a short rising whistle',
   'a chunky pneumatic launch, pssht and thump',
   'a low rumbling whoomp with a soft crackle',
   'a bouncy rubber cannon fwoomp and swoosh',
   'a deep drum thump and fast whoosh, cartoon launcher']),
 'hit': (0.5, 0.22, [
   'a soft cartoon thwack, rubbery slap',
   'a quick wooden knock bonk, hollow',
   'a plush pillow thump impact, dull and cute',
   'a small cartoon boink hit with a tiny spring',
   'a squishy water balloon smack',
   'a crisp light tap and a tiny pop impact',
   'a deep rounded thud punch, friendly']),
 'kill': (0.8, 0.50, [
   'a cute ghost defeated pop with a falling bell twinkle',
   'a soft balloon deflating poof with a happy chime',
   'a bubbly burst and a sparkly rising glissando, ghost vanishing',
   'a puff and a tiny cheerful xylophone run up',
   'a gentle whoosh poof and glittery sparkle fade, warm and mid pitched, not shrill',
   'a ghost sneeze poof then tiny chimes',
   'a magical pop with fairy dust shimmer, banished']),
 'damage': (0.8, 0.55, [
   'a cartoon ouch boing with a falling wobble',
   'a dull bonk and a sad descending trombone blip',
   'a rubber squeak hit and a small downward slide',
   'a thud and a sad tuba note falling, gentle',
   'a puff of air and a low wobbly womp',
   'a muffled bump and a short descending whistle',
   'a soft crunch thud and a sad pitch drop boop',
   'a funny springy ow doing, descending wobble']),
 'gem': (0.8, 0.60, [
   'a crystal chime arpeggio rising, shiny gem pickup, high',
   'a glassy bell triplet, ting ting ting, sparkly',
   'a harp glissando up with a final glitter, gem collected',
   'a sparkling music box run, quick ascending notes',
   'a bright celesta twinkle phrase, gem reward',
   'a glitter shimmer swoosh and a clear ding',
   'a quick xylophone ascend with sparkle',
   'a magical wind chime flick, bright and short']),
 'emerald': (1.0, 0.70, [
   'a deep green gem reward, warm swelling chime and sparkle',
   'a magical emerald shimmer, harp sweep and soft bells',
   'a mystical glassy singing bowl swell with twinkles',
   'a rich celesta arpeggio with a long shimmering tail',
   'a warm marimba run up and sparkle burst',
   'a bright fairy chime cascade, precious gem reward',
   'a glowing magical swell and bell sparkle, treasure',
   'a soft choir like pad swell with glittering bells']),
 'heart': (1.2, 0.95, [
   'a warm heart restored, soft harp sparkle up, healing',
   'a sweet music box lullaby phrase, life up',
   'a gentle ascending marimba and twinkle, heart gained',
   'a soft bubbly heal bloop and a warm chime',
   'a tender glockenspiel two note rise with shimmer',
   'a cozy warm bell swell with sparkles',
   'a cute heartbeat thump and a rising sparkle',
   'a soft flute like twinkle rise, healing',
   'a happy little pop and sweet chime cascade']),
 'guc': (1.5, 1.20, [
   'a power up charge, rising synth energy whoosh and sparkle',
   'a magical surge, swelling hum and bright chimes up',
   'a retro arcade power up arpeggio, bright and rising',
   'a whooshing energy burst with a glittery pop',
   'a deep rising hum and a sparkly zing, power activated',
   'a cheerful ascending bell run with an air whoosh',
   'a bubbly energy fizz rising with a shiny ding',
   'a warm swelling magic pad and a bright sparkle sweep',
   'a quick electric charge crackle rising to a chime']),
 'buz': (1.5, 1.00, [
   'a deep ice cracking freeze, low glassy crack and cold shimmer',
   'a high tinkling icicles chime freeze spell, warm and mid pitched, not shrill',
   'a whooshing frosty blast with crystal sparkle',
   'a crunchy snow crystallizing sound with a bell ting',
   'a glassy crackle spreading and a chill wind',
   'a frozen breath whoosh and a clink of ice cubes, loud',
   'an icy harp sweep with cold twinkles',
   'a crackling frost with a low hum and tiny chimes']),
 'simsek': (1.2, 0.80, [
   'a deep thunder crack and electric zap, big cartoon lightning',
   'a high pitched electric buzz zap with a snap',
   'a sizzling lightning bolt, long crackle and a boom tail',
   'a quick double electric zap zap crackle',
   'a buzzing tesla coil zap with a pop',
   'a bright sharp thunderclap with a crackling tail',
   'a rising electric charge and a loud zap',
   'a wobbling static zap with a thunder rumble']),
 'kasirga': (2.5, 2.20, [
   'a deep howling tornado wind, low rotating whoosh',
   'a high whistling whirlwind swirl, cartoon',
   'a gusty swirling storm with leaves rustling',
   'a rising and falling wind howl with a faint rumble',
   'a spinning airy vortex whoosh, soft and wide',
   'a fluttering windy swirl with whistling tones',
   'a thick rumbling twister with swirling gusts',
   'a playful whooshing cyclone with a mild whistle',
   'a roaring wind gust sweeping by, cartoon storm']),
 'roket': (1.5, 1.00, [
   'a cartoon rocket zooming by, rising hissing whoosh',
   'a firework rocket whistle rising and a pop',
   'a deep roaring rocket flyby, fiery rumble',
   'a high pitched whistling rocket zip upward',
   'a spluttering sparkly rocket trail with tiny crackles',
   'a toy rocket fizz and a rising whoosh with a pop',
   'a long soft whoosh with a crackling fire tail',
   'a rubber band like rocket zing and a puff']),
 'sifa': (1.2, 0.95, [
   'a healing spell, warm harp twinkle and soft glow',
   'a gentle sparkling shimmer with a calm bell',
   'a soft angelic chime wash, restoring health',
   'a tender music box sparkle rise',
   'a warm glowing hum swell with tiny twinkles',
   'a green leafy magic swish with a soft ding',
   'a bubbly healing fizz and a gentle chime',
   'a calm flute twinkle and warm sparkles, mid pitched, not shrill',
   'a soft sparkling rain of chimes, healing']),
 'gorunmez': (1.2, 0.95, [
   'an invisibility spell, airy fading shimmer, vanishing whoosh',
   'a magical poof with a soft evaporating sparkle',
   'a whispery wind fade out with a high glissando',
   'a glassy shimmer descending and fading',
   'a soft breathy swoosh with a faint tinkle, warm and mid pitched, not shrill',
   'a ghostly airy sigh and twinkling fade',
   'a quick magic wand swish and a vanishing pop',
   'a mysterious low hum fading with sparkles',
   'a bubbly pop and a shimmering fade away']),
 'yildiz': (0.8, 0.60, [
   'a magical star collected, twinkling bell sparkle up',
   'a bright shooting star chime sweep, warm and mid pitched, not shrill',
   'a glittery fairy ding run, star pickup, warm and mid pitched, not shrill',
   'a high celesta twinkle triplet',
   'a shiny sparkling wand ting with a shimmer',
   'a glassy star chime with a soft whoosh',
   'a quick harp flick up with sparkle',
   'a cheerful xylophone ping ping sparkle',
   'a tinkling wind chime sweep, bright star, warm and mid pitched, not shrill']),
 'su': (0.8, 0.50, [
   'a cute small water splash, light sploosh',
   'a deeper bloop plunk into water',
   'a quick droplet splash with a tiny gurgle',
   'a big cartoon splash and fizz',
   'a watery slosh and bubbles',
   'a tiny pebble plop and ripple',
   'a squishy wet splat splash',
   'a bright splashy sploosh with dripping',
   'a bathtub like gentle splash and glug']),
 'kopru': (1.0, 0.75, [
   'a wooden bridge creaking into place, slow creak and soft thump',
   'wooden planks sliding and clunking down, short rattle',
   'a rope bridge stretching with a creak and twang',
   'a heavy wooden thud and a few planks rattling',
   'a squeaky wooden hinge swing and a knock',
   'a hollow wooden drawbridge lowering, creak and thump',
   'a quick plank clatter and a small creak',
   'a bouncy wooden boing and creaking settle',
   'a long wooden slide and a gentle bump']),
 'timsahCik': (1.0, 0.75, [
   'a cartoon crocodile surfacing, water splash and a low gurgle',
   'a big swampy bubbly rise and a deep growl',
   'a slow murky water swirl and a soft croc grunt',
   'a bubbling lurch out of the water with a splash',
   'a heavy wet splash and a funny low hum',
   'a sploshing crocodile emerging, deep burble',
   'a watery whoosh and a comical low rumble',
   'a swamp gloop and a rising splash',
   'a quick surfacing splash with a gurgling bubble']),
 'timsahIsir': (0.6, 0.35, [
   'a cartoon crocodile jaws snapping, loud chomp clack',
   'a wooden clap snap, quick chomp',
   'a double clacking jaw snap, chomp chomp',
   'a deep toothy chomp with a thud',
   'a snappy hollow clack and a tiny growl',
   'a bear trap like springy snap, cartoon',
   'a bouncy rubber chomp with a squeak',
   'a sharp castanet like double clack',
   'a big comical gulp and snap']),
 'zirhDus': (0.8, 0.50, [
   'a metal armor plate dropping and rattling to a stop',
   'a helmet falling off and rolling, clang and ring',
   'a shield piece clattering and spinning down, tinny',
   'armor pieces tumbling with several small clinks',
   'a heavy metal clunk and a bouncing clatter',
   'a tin bucket like clang falling then rattle',
   'a breastplate crash, deep metallic thud and ring, low and dull, not shrill']),
 'pickup': (0.5, 0.38, [
   'two bright metallic bell dings, ting ting, the second higher, shiny coin pickup, mid pitched',
   'a loud brass handbell chin chin, two quick strikes rising, bright, loud and punchy, mid pitched',
   'two crisp small cymbal like metal ting ting, the second higher, punchy, warm and mid pitched, not shrill, loud',
   'two quick bright vibraphone bell notes, ding ding, rising, clear and punchy']),
 'gok': (3.0, 2.60, [
   'a deep long rolling thunder rumble with a far crack, cartoon storm',
   'a sharp close thunder crack and a rolling tail',
   'a soft distant grumbling thunder, low and slow',
   'a big booming thunderclap with echoing rumble',
   'a double thunder rumble, one after another, cartoon',
   'a rumbling thunder with a crackling electric tail',
   'a low drum like thunder roll fading',
   'a bright cracking thunder bolt with a short rumble',
   'a long wide sky rumble with a gentle crack']),
}
for _ad, (_d, _kes, _ist) in EK.items():
    S[_ad][1].extend((_d, _kes, _p) for _p in _ist)
# SFX4: damage ve gem sık çalar: yükleme sırasında 'a' grubuna alınır
for _ad in ('damage', 'gem'):
    S[_ad] = ('a', S[_ad][1])

# ARC1 (3 Aralık 2026): tank (araç) sesleri. Döngü sesleri (aracRolanti, aracYuru) uç uca eklenir: son 0,15 sn baştaki 0,15 sn ile çapraz
# harmanlanır (isle(dongu=True)); oyun bunları ses-sentez.js'in audio.dosyaTamponAl'ı ile alıp kendi döngü kaynağında çalar (arac.js).
S.update({
 'aracRolanti': ('c', [(3.0, 2.4, 'a low steady toy tank engine idling, soft rumbling chug chug, seamless loop, no gear changes')]),
 'aracYuru': ('c', [(3.0, 2.4, 'a chunky toy tank engine driving along, deeper rumbling motor with soft clanking tracks, steady seamless loop')]),
 'aracAtis': ('b', [
   (0.9, 0.70, 'a big cartoon tank cannon boom, deep thump and a short rolling echo, punchy, not violent'),
   (0.9, 0.70, 'a heavy toy cannon blast, bass thoomp with a metallic ring and a small shell whistle tail'),
   (0.9, 0.70, 'a deep chunky cartoon artillery boom with a springy echo')]),
 'aracVurus': ('b', [
   (0.6, 0.40, 'a metal clang on a tank armor plate, short ringing bonk'),
   (0.6, 0.40, 'a heavy tin can clank impact, dull metallic hit with a small ring')]),
 'aracAlarm': ('c', [(1.5, 1.20, 'a repeating electronic warning alarm, beep beep beep, urgent but cute, mid pitched, not shrill')]),
 'aracBin': ('c', [(0.8, 0.60, 'a metal hatch clunk and a toy tank engine starting up with a short rev')]),
 'aracIn': ('c', [(0.8, 0.60, 'a toy tank engine winding down and a metal hatch clank')]),
 'aracInfilak': ('c', [
   (3.5, 3.00, 'a huge cartoon vehicle explosion, giant boom, rumbling fireball, then metal debris clattering down and a long fading tail, layered'),
   (3.5, 3.00, 'a massive toy tank blowing up, deep bass blast, crackling fire roar, heavy metal pieces falling, long echoing tail')]),
})
# ARC3 (3 Aralık 2026, kullanıcı: "Tank yürürken vıcık vıcık vıcık vıcık palet sesi çıksın. Palet sesi epey karışık olsun."):
# iki ayrı palet döngüsü (motordan bağımsız katman). arac.js ikisini farklı hızlarda üst üste çalar; döngü boyları farklı (2,4 / 1,9 sn)
# olduğundan birleşim kısa sürede kendini tekrar etmez. Denemede -2.. sürümleri silindiği için ikinci katman ayrı ad (aracPaletB).
S.update({
 'aracPalet': ('c', [(3.0, 2.4, 'toy tank tracks rolling: continuous squishy wet rubbery squelching, vicik vicik vicik vicik rhythm, '
                     'mixed with clattering metal track links, creaking sprocket wheels and small pebbles crunching, busy layered texture, steady seamless loop, no engine')]),
 'aracPaletB': ('c', [(3.0, 1.9, 'muddy caterpillar treads churning: rapid squelchy gooey mud squish squish squish, rattling chain links, '
                      'squeaky road wheels and grinding gravel, dense complex layered texture, steady seamless loop, no engine')]),
})
# KLK2 (5 Aralık 2026, kullanıcı: "Kalkanlı hayaletin kalkanı vuruldukça çatlasın ... Her vuruluşuna 3'er ses efekti üret."):
# kalkanın 4 engelleme kademesi (her biri 3 sürüm, kademe arttıkça çatlama artar) + kırılma (3 sürüm). www/elit-hayalet.js kademeye göre çalar.
S.update({
 'kalkanVurus1': ('b', [
   (0.8, 0.45, 'a small magic bolt hitting a wooden shield with a steel rim: a clear mid pitched metallic ting with one tiny hairline crack snap, tonal, not hissy'),
   (0.8, 0.45, 'a light crystal like chime tap on a metal shield rim and a faint wood crackle'),
   (0.8, 0.45, 'a clear steel clink on a buckler with a very small dry wooden crack, light and short, tonal, no hiss, no white noise')]),
 'kalkanVurus2': ('b', [
   (0.8, 0.50, 'a metal shield hit with a ringing tink and two quick crackling snaps of wood splitting'),
   (0.8, 0.50, 'a mid pitched glassy chime and a dry woody crackle spreading across a cracked wooden shield, warm, not shrill, no hiss'),
   (0.8, 0.50, 'a steel clang on a shield followed by a thin crackling split, a little splinter tick')]),
 'kalkanVurus3': ('b', [
   (0.9, 0.55, 'a heavy hit on a badly cracked wooden shield: dull metal clank with a loud crunchy splintering wood crack'),
   (0.9, 0.55, 'a deep woody thud on a damaged shield, a long cracking wooden crunch and a rattle of loose splinters, low and warm, not hissy'),
   (0.9, 0.55, 'a steel rim dented with a clank and a big crackling split of planks, low and crunchy')]),
 'kalkanVurus4': ('b', [
   (1.0, 0.65, 'a shield about to fall apart hit once more: heavy crunch, several cracks, a creaking groan and loose pieces rattling'),
   (1.0, 0.65, 'a last hit on a nearly broken shield, loud crumbling crack, metal rim bending and a nervous rattle of pieces'),
   (1.0, 0.65, 'a deep splintering crunch with creaking wood, a weak dull clank and small pieces clattering, almost breaking')]),
 'kalkanKirilma': ('b', [
   (1.6, 1.15, 'a big wooden shield with a steel rim shattering into pieces: sharp crack, crashing splinters and metal bits scattering and bouncing on the floor'),
   (1.6, 1.15, 'a round shield bursting apart, loud wood smash, a low metal clang and many wooden fragments clattering down, warm and low, no hiss, no white noise'),
   (1.6, 1.15, 'a cartoon shield breaking into many pieces, big crunchy crash, shiny metal ring and a scatter of small clatters')]),
})
DONGU = {'aracRolanti', 'aracYuru', 'aracPalet', 'aracPaletB'}


def anahtar_baslik():
    k = os.environ.get('ELEVENLABS_API_KEY')
    return {'xi-api-key': k} if k else {}


def kredi():
    r = urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription', headers=anahtar_baslik())
    d = json.load(urllib.request.urlopen(r, timeout=60))
    return d['character_count'], d['character_limit']


def uret(sure, istem):
    r = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',
        data=json.dumps({'text': istem + ORTAK, 'duration_seconds': sure, 'prompt_influence': 0.55}).encode(),
        headers={'Content-Type': 'application/json', **anahtar_baslik()}, method='POST')
    return urllib.request.urlopen(r, timeout=120).read()


def coz(yol):
    ham = subprocess.run(['ffmpeg', '-v', 'error', '-i', yol, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(ham, dtype=np.float32).copy()


def isle(x, kes, dongu=False):
    """Baştaki sessizliği kırp, kes sn'ye sınırla, sonu yumuşat, tepeyi 0,7'ye getir."""
    tepe0 = float(np.max(np.abs(x))) if len(x) else 0.0
    if tepe0 < 1e-4:
        return None
    esik = tepe0 * 0.03  # ≈ -30 dB
    ilk = int(np.argmax(np.abs(x) > esik))
    ilk = max(0, ilk - int(SR * 0.004))
    x = x[ilk:]
    x = x[:int(SR * kes)]
    if dongu and len(x) > int(SR * 0.6):
        c = int(SR * 0.15)  # son c örnek baştaki c örnekle çapraz harmanlanır: uç uca eklenince dikiş duyulmaz
        y = x[:len(x) - c].copy()
        y[:c] = y[:c] * np.linspace(0, 1, c, dtype=np.float32) + x[len(x) - c:] * np.linspace(1, 0, c, dtype=np.float32)
        x = y
    else:
        n = int(SR * 0.06)
        if len(x) > n:
            x[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
        a = int(SR * 0.002)
        x[:a] *= np.linspace(0, 1, a, dtype=np.float32)
    x = x - float(np.mean(x))
    x = x * (0.7 / float(np.max(np.abs(x))))
    return x


def yaz_m4a(x, yol):
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f:
        f.write(x.astype(np.float32).tobytes()); gecici = f.name
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', gecici,
                    '-c:a', 'aac', '-b:a', '64k', yol], check=True)
    os.unlink(gecici)
    # AAC kodlaması tepeyi şişirebilir: kodla-çöz sonrası tepe 0,75'i aşarsa kazancı düşürüp yeniden kodla
    for _ in range(3):
        t = float(np.max(np.abs(coz(yol))))
        if 0.62 <= t <= 0.78:
            break
        x = x * (0.7 / t)
        yaz_m4a_ham(x, yol)


def yaz_m4a_ham(x, yol):
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as f:
        f.write(x.astype(np.float32).tobytes()); gecici = f.name
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', gecici,
                    '-c:a', 'aac', '-b:a', '64k', yol], check=True)
    os.unlink(gecici)


def olc(yol):
    x = coz(yol)
    tepe = float(np.max(np.abs(x)))
    rms = float(np.sqrt(np.mean(x ** 2)))
    ilk = int(np.argmax(np.abs(x) > tepe * 0.03))
    sp = np.abs(np.fft.rfft(x * np.hanning(len(x))))
    baskin = float(np.fft.rfftfreq(len(x), 1 / SR)[int(np.argmax(sp[1:])) + 1])
    return {'sure': round(len(x) / SR, 3), 'tepe': round(tepe, 3), 'rms_db': round(float(20 * np.log10(max(rms, 1e-9))), 1),
            'bas_sessizlik_ms': round(ilk / SR * 1000, 1), 'baskin_hz': round(baskin), 'bayt': os.path.getsize(yol)}


def kayit_oku():
    try:
        return json.load(open(KAYIT, encoding='utf-8'))
    except Exception:
        return {'sesler': {}, 'kredi': {'baslangic': None, 'son': None, 'harcanan': 0, 'limit': None}}


def kayit_yaz(k):
    # sürüm sayıları ve gruplar tarifler tablosundan (S) yenilenir
    for ad, (grup, surumler) in S.items():
        if ad in HARICI and ad in k['sesler']:
            continue
        e = k['sesler'].setdefault(ad, {})
        e['grup'] = grup
        e['surum_sayisi'] = len(surumler)
        e['surumler'] = e.get('surumler') or [{} for _ in surumler]
        while len(e['surumler']) < len(surumler):
            e['surumler'].append({})
        for i, (d, kes, ist) in enumerate(surumler):
            e['surumler'][i].update({'dosya': f'sfx/oyun/{ad}-{i + 1}.m4a', 'istem': ist, 'uretilen_sure': d, 'en_cok_sure': kes})
    json.dump(k, open(KAYIT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(KAYIT, 'a').write('\n')


def duzelt(dosya, alt, ust, sk):
    """SFX4: kötü ölçümlü dosyayı kredi harcamadan düzeltir: FFT bant süzgeci (alt/ust Hz, yumuşak kenar) + yumuşak sıkıştırma (tanh, sk)."""
    yol = os.path.join(CIKTI, dosya + '.m4a')
    x = coz(yol)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if ust:
        m *= np.clip((ust * 1.25 - f) / (ust * 0.25), 0, 1)
    if alt:
        m *= np.clip((f - alt * 0.75) / (alt * 0.25), 0, 1)
    x = np.fft.irfft(X * m, len(x)).astype(np.float32)
    x = x / float(np.max(np.abs(x)))
    x = np.tanh(sk * x) / np.tanh(sk)
    x = x - float(np.mean(x))
    x = x * (0.7 / float(np.max(np.abs(x))))
    yaz_m4a(x.astype(np.float32), yol)
    return f'FFT süzgeci alt={alt} üst={ust}, yumuşak sıkıştırma {sk}'


def main():
    arg = sys.argv[1:]
    yeniden = set()
    yalniz_olc = False
    if arg and arg[0] == '--yeniden':
        yeniden = set(arg[1:]); arg = []
    elif arg and arg[0] == '--olc':
        yalniz_olc = True; arg = []
    elif arg and arg[0] == '--duzelt':
        dosya, alt, ust, sk = arg[1], float(arg[2]), float(arg[3]), float(arg[4])
        ad, n = dosya.rsplit('-', 1)
        k = kayit_oku(); kayit_yaz(k)
        not_ = duzelt(dosya, int(alt), int(ust), sk)
        k['sesler'][ad]['surumler'][int(n) - 1]['olcum'] = olc(os.path.join(CIKTI, dosya + '.m4a'))
        k['sesler'][ad]['surumler'][int(n) - 1]['yerel_duzeltme'] = not_
        json.dump(k, open(KAYIT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        open(KAYIT, 'a').write('\n')
        print(dosya, not_, k['sesler'][ad]['surumler'][int(n) - 1]['olcum']); return
    adlar = arg or list(S)
    os.makedirs(CIKTI, exist_ok=True)
    k = kayit_oku()
    kayit_yaz(k)
    if not yalniz_olc:
        bas, lim = kredi()
        if k['kredi']['baslangic'] is None:
            k['kredi']['baslangic'] = bas
        k['kredi']['limit'] = lim
        print('kredi sayacı', bas, '/', lim)
    for ad in (list(S) if yeniden else adlar):
        for i, (d, kes, ist) in enumerate(S[ad][1]):
            dosya = f'{ad}-{i + 1}'
            yol = os.path.join(CIKTI, dosya + '.m4a')
            if yeniden and dosya not in yeniden:
                continue
            if ad in HARICI and not yalniz_olc:
                print(dosya, 'başka araçla üretildi (HARICI), atlandı'); continue
            if not yalniz_olc and (dosya in yeniden or not os.path.exists(yol)):
                try:
                    mp3 = uret(d, ist)
                except Exception as e:
                    print(dosya, 'HATA', e, getattr(e, 'read', lambda: b'')()[:300]); continue
                with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f:
                    f.write(mp3); gecici = f.name
                x = isle(coz(gecici), kes, ad in DONGU)
                os.unlink(gecici)
                if x is None:
                    print(dosya, 'BOŞ ses, atlandı'); continue
                yaz_m4a(x, yol)
            if os.path.exists(yol):
                k['sesler'][ad]['surumler'][i]['olcum'] = olc(yol)
                print(dosya, k['sesler'][ad]['surumler'][i]['olcum'])
    if not yalniz_olc:
        son, _ = kredi()
        k['kredi']['son'] = son
        k['kredi']['harcanan'] = son - k['kredi']['baslangic']
        print('kredi sayacı', son, 'harcanan', k['kredi']['harcanan'])
    json.dump(k, open(KAYIT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(KAYIT, 'a').write('\n')


main()
