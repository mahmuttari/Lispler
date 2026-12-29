#!/usr/bin/env python3
# Canlı ülke objeleri, yuva fareleri/yarasaları ve çevre (şelale, lav) ses efektleri: ElevenLabs ses üretimi
# (sound-generation), 27 Kasım 2026. Kullanıcı: "hayvanlara, nesnelere ekleyebileceğin her şeye ses efekti ekle".
# Anahtar dosyada yok: bulut ortamında vekil ekler; başka yerde ELEVENLABS_API_KEY ortam değişkeni xi-api-key başlığına konur.
#   python3 araclar/sfx_canli.py [ad ... | hayvan]   → www/sfx/canli/<ad>.m4a (yüksekliği eşitlenmiş, sonu yumuşak, mono AAC 96k)
# ElevenLabs Creator aboneliğinde üretilen sesler ticari kullanıma açıktır. Her üretim kredi harcar.
import json, os, subprocess, sys, tempfile, urllib.request
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'www', 'sfx', 'canli')
ORTAK = ', short clean sound effect for a cute cozy cartoon game, soft and friendly, not scary, no music'
S = {
 # canlı ülke objeleri (anahtar → oyundaki obje): sesi animasyon oynarken çalar
 'panda':       (1.6, 'cute panda munching and crunching a bamboo stalk'),
 'komodo':      (1.2, 'small lizard soft hiss with a quick tongue flick'),
 'ejder-alev':  (1.5, 'small dragon statue breathing a short puff of fire, warm whoosh'),
 'leylek':      (1.6, 'stork flapping its wings a few times and clattering its beak'),
 'fil':         (2.0, 'baby elephant happy trumpet followed by a little water spray splash'),
 'penguen':     (1.2, 'cute penguin squawk and flipper flapping'),
 'lemur':       (1.3, 'playful lemurs chirping and chittering'),
 'zurafa':      (1.6, 'giraffe munching acacia leaves, soft leaf rustle and chewing'),
 'flamingo':    (1.5, 'flamingos dipping heads into shallow water, soft splash and a gentle honk'),
 'gelada':      (1.4, 'monkey soft grunts and chatter while chewing grass'),
 'deve':        (1.6, 'camel low grumble and slow chewing'),
 'tavus':       (1.6, 'peacock tail feathers fanning open with a soft rustle and one short call'),
 'kaplan':      (1.4, 'tiger cub soft playful purr growl'),
 'kunduz':      (1.2, 'beaver slapping its tail on water, splash'),
 'aksolotl':    (1.2, 'tiny bubbles popping underwater, bloop bloop'),
 'lama':        (1.3, 'llama soft hum and a little snort'),
 'papagan':     (1.4, 'macaw parrot squawk and quick wing flutter, tropical'),
 'yavru-ejder': (1.3, 'baby dragon tiny sneeze with a puff of smoke'),
 # yuva canlıları
 'timsah':      (1.5, 'a cartoon crocodile climbing out of a pond: small water splash and a short low playful grumble'),
 'fare-kac':    (1.2, 'several tiny mice squeaking and scurrying away quickly'),
 'yarasa-kac':  (1.5, 'small bats fluttering their wings and flying away with tiny squeaks'),
 'fare-cik':    (0.8, 'one tiny mouse squeak'),
 # fare çeşitleri (www/game.js FARE_VARYANT): 10 cik + 10 kaçış; her çalışta torbadan sıradaki seçilir
 'fare-cik-1':  (0.5, 'one tiny high pitched mouse squeak, very short'),
 'fare-cik-2':  (0.6, 'two quick tiny mouse squeaks, cute chirp chirp'),
 'fare-cik-3':  (0.9, 'three soft little mouse squeaks in a row, curious'),
 'fare-cik-4':  (0.5, 'two tiny staccato mouse squeaks, eek eek, with silence between'),
 'fare-cik-5':  (0.7, 'a tiny mouse trilling chirp, gentle and sweet'),
 'fare-cik-6':  (0.5, 'a very small low-pitched mouse peep'),
 'fare-cik-7':  (0.8, 'a curious baby mouse squeaking two times with a rising tone'),
 'fare-cik-8':  (0.6, 'a quick double mouse squeak, one high one lower'),
 'fare-cik-9':  (0.9, 'a little mouse squeaky chatter, tiny rapid squeaks'),
 'fare-cik-10': (0.5, 'a tiny mouse squeak, short and tiny, like a squeaky toy'),
 'fare-kac-1':  (0.8, 'a mouse scurrying away quickly with fast tiny pattering feet and one squeak'),
 'fare-kac-2':  (1.0, 'two tiny mice running away, quick patter of paws and two squeaks'),
 'fare-kac-3':  (0.6, 'a mouse dashing off, fast short scurry and a startled squeak'),
 'fare-kac-4':  (1.2, 'several mice scampering away on dry leaves with rustling and little squeaks'),
 'fare-kac-5':  (0.9, 'a mouse skittering across a wooden floor, rapid tapping then a squeak'),
 'fare-kac-6':  (0.7, 'a quick scurry of tiny feet followed by a double squeak'),
 'fare-kac-7':  (1.1, 'a small mouse running away in bursts, patter pause patter, squeaking'),
 'fare-kac-8':  (0.5, 'one mouse bolting away, super fast pitter patter and a tiny squeak'),
 'fare-kac-9':  (1.0, 'a mouse scrabbling and scurrying away with a rising squeak'),
 'fare-kac-10': (1.2, 'a family of mice scurrying off, overlapping patter and chirpy squeaks'),
 # MGR5 mağara canlıları (www/magara.js): ezilme, kaçış, cırcır, kurbağa, sümüklü/salyangoz
 'mag-ezil-1':     (0.6, 'a cartoon bug getting squished under a shoe, short wet squish pop, funny not gross'),
 'mag-ezil-2':     (0.6, 'a tiny comic splat, squelchy little squash with a cute squeak'),
 'mag-ezil-3':     (0.6, 'a small crunchy beetle squash, quick crackle and soft splat, cartoon'),
 'mag-bocek-kac-1': (0.8, 'tiny insect legs scurrying fast over stone, quick clicky skitter'),
 'mag-bocek-kac-2': (0.8, 'a little beetle scuttling away on cave rock, rapid tiny tapping'),
 'mag-cirlak':     (1.0, 'a single cave cricket chirping a few times in an echoey cave'),
 'mag-kurbaga-1':  (0.8, 'a little cartoon toad croak, one short ribbit'),
 'mag-kurbaga-2':  (0.8, 'a small toad double croak, cute'),
 'mag-sumuk':      (0.8, 'a slow slimy slug or snail squelch, soft gooey slurp, cute'),
 'mag-yarasa':     (1.0, 'a tiny bat squeaking and fluttering its wings in a cave'),
 # YER1 sarnıç ve yeraltı şehri (www/magara-yapi.js)
 'yer-su-adim-1':  (0.6, 'one soft footstep in shallow water, gentle small splash'),
 'yer-su-adim-2':  (0.6, 'one light wading step in ankle deep water, tiny plop'),
 'yer-damla-1':    (1.2, 'a single water drop falling into a pool inside a big stone cistern, soft echo'),
 'yer-damla-2':    (1.2, 'two water drops falling into still water in an echoing underground hall'),
 'yer-tas-kapi':   (1.3, 'a heavy round millstone door rolling aside on stone floor, low soft rumble'),
 # çevre (yakındayken alçak sesle döngü)
 'selale':      (4.0, 'small waterfall gentle rushing water, seamless loop'),
 'lav':         (3.0, 'lava bubbling softly, thick blub blub pops, seamless loop'),
 # gezen hayvanlar (www/hayvanlar.js, HAYVAN_SES tablosu): ses grubu başına iki sürüm; tek ses ≈ 0,6-1,5 sn
 'hy-meme-1':      (1.2, 'a goat or sheep bleating once, soft and gentle'),
 'hy-meme-2':      (1.0, 'a lamb bleating twice, short and sweet'),
 'hy-inek-1':      (1.5, 'a cow mooing once, low and mellow'),
 'hy-inek-2':      (1.3, 'a water buffalo giving a short low grunt-moo'),
 'hy-at-1':        (1.4, 'a horse whinny, short and friendly'),
 'hy-at-2':        (1.0, 'a horse soft snort and nicker'),
 'hy-esek-1':      (1.5, 'a donkey short hee-haw bray, comical'),
 'hy-esek-2':      (1.2, 'a donkey single hee bray, funny'),
 'hy-fil-1':       (1.5, 'a baby elephant small happy trumpet'),
 'hy-fil-2':       (1.2, 'an elephant soft low rumble and short trumpet'),
 'hy-kedi-1':      (0.9, 'a cute cat meow, one soft meow'),
 'hy-kedi-2':      (0.8, 'a kitten tiny mew'),
 'hy-horoz-1':     (1.4, 'a rooster crowing once, short cock-a-doodle-doo'),
 'hy-horoz-2':     (1.0, 'a rooster short crow and a cluck'),
 'hy-ordek-1':     (0.9, 'a duck quacking twice, cute'),
 'hy-ordek-2':     (0.8, 'a duck single short quack'),
 'hy-kaz-1':       (1.1, 'a goose honking once, short'),
 'hy-kaz-2':       (1.0, 'two geese honking softly'),
 'hy-turna-1':     (1.4, 'a crane bird calling, short trumpeting call'),
 'hy-turna-2':     (1.1, 'a heron or egret short croaky call'),
 'hy-devekusu-1':  (1.3, 'an ostrich deep booming call, short and funny'),
 'hy-devekusu-2':  (1.0, 'an ostrich soft hiss and low boom'),
 'hy-kus-1':       (0.8, 'a partridge or small songbird chirping, a few quick chirps'),
 'hy-kus-2':       (1.0, 'a pheasant and magpie short chatter chirps'),
 'hy-papagan-1':   (1.0, 'a grey parrot whistle and squawk, no words'),
 'hy-papagan-2':   (0.9, 'a parrot happy chirp and whistle, no words'),
 'hy-geyik-1':     (0.8, 'a deer short alarm bark'),
 'hy-geyik-2':     (0.7, 'an antelope soft snort and a tiny whistle'),
 'hy-tilki-1':     (0.8, 'a small fox yip, one tiny bark'),
 'hy-tilki-2':     (0.9, 'a prairie dog chirpy bark, two quick barks'),
 'hy-domuz-1':     (1.0, 'a wild boar or pig short grunt, cute oink'),
 'hy-domuz-2':     (0.9, 'a warthog soft snuffle and grunt'),
 'hy-deve-1':      (1.5, 'a camel low grumble and groan, mellow'),
 'hy-deve-2':      (1.2, 'a camel short bubbling grumble'),
 'hy-kemirgen-1':  (0.6, 'a rabbit or squirrel tiny squeak and soft rustle'),
 'hy-kemirgen-2':  (0.8, 'a hedgehog soft snuffle and tiny squeak, leaves rustle'),
}
os.makedirs(CIKTI, exist_ok=True)
# argümansız: eski canlı sesler; 'hayvan': yalnız gezen hayvan sesleri (hy-*); 'fare': 10+10 fare çeşidi; ad verilirse yalnız o (kredi harcar)
if sys.argv[1:] == ['hayvan']: sec = [k for k in S if k.startswith('hy-')]
elif sys.argv[1:] == ['fare']: sec = [k for k in S if k.startswith(('fare-cik-', 'fare-kac-'))]
else: sec = sys.argv[1:] or [k for k in S if not k.startswith(('hy-', 'fare-cik-', 'fare-kac-'))]
for k in sec:
    d, t = S[k]
    r = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',
        data=json.dumps({'text': t + ORTAK, 'duration_seconds': d, 'prompt_influence': 0.55}).encode(),
        headers={'Content-Type': 'application/json', **({'xi-api-key': os.environ['ELEVENLABS_API_KEY']} if os.environ.get('ELEVENLABS_API_KEY') else {})}, method='POST')
    try:
        b = urllib.request.urlopen(r, timeout=120).read()
    except Exception as e:
        print(k, 'HATA', e, getattr(e, 'read', lambda: b'')()[:300]); continue
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f:
        f.write(b); gecici = f.name
    dongu = k in ('selale', 'lav')
    sonu = '' if dongu else f',afade=t=out:st={max(0.05, d - 0.25)}:d=0.25'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', gecici, '-af', f'loudnorm=I=-18:TP=-1.5:LRA=11{sonu}',
                    '-ac', '1', '-ar', '48000', '-c:a', 'aac', '-b:a', '96k', os.path.join(CIKTI, k + '.m4a')], check=True)
    os.unlink(gecici)
    print(k, len(b), 'bayt mp3 →', k + '.m4a')
