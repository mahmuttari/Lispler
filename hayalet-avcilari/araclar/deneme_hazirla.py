# Deneme yayını için www kopyası: kodla yüklenen görseller tek pakete, Firebase betikleri çıkarılır (yalnız kopya).
import os, re, shutil, base64, json, sys
import builtins
# Windows'ta (cp1254) metin dosyaları ve konsol UTF-8 değildi: kaynak UTF-8'dir, metin kipinde açılan her dosya UTF-8 okunur/yazılır
_ac = builtins.open
def open(f, mode='r', *a, **k):
    if 'b' not in mode and 'encoding' not in k and not (a and len(a) >= 2): k['encoding'] = 'utf-8'
    return _ac(f, mode, *a, **k)
try: sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')
except Exception: pass
KAYNAK = sys.argv[2] if len(sys.argv) > 2 else '/home/user/Lispler/hayalet-avcilari/www'
HEDEF = sys.argv[1]
shutil.rmtree(HEDEF, ignore_errors=True)
shutil.copytree(KAYNAK, HEDEF)
gd = os.path.join(HEDEF, 'gorsel')
GERCEK = ('esya-', 'ui-', 'kart-', 'guc-', 'gel-')
paket = {}
for f in sorted(os.listdir(gd)):
    if not f.endswith('.webp'): continue
    k = f[:-5]
    if k.startswith(GERCEK) or k in ('menu-arka', 'giris-kahraman'): continue
    with open(os.path.join(gd, f), 'rb') as h:
        paket[k] = 'data:image/webp;base64,' + base64.b64encode(h.read()).decode()
    os.remove(os.path.join(gd, f))
# Artifact tek dosya sınırı 16 MB: paket en çok ~7 MB'lık parçalara bölünür (gorsel-paket.js, gorsel-paket-2.js …)
parcalar, simdiki, boy = [], {}, 0
for k, v in paket.items():
    if boy + len(v) > 7_000_000 and simdiki:
        parcalar.append(simdiki); simdiki, boy = {}, 0
    simdiki[k] = v; boy += len(v) + len(k) + 6
if simdiki: parcalar.append(simdiki)
PAKET_ADLARI = []
def _en_kucuk_paket():
    return min(PAKET_ADLARI, key=lambda ad: os.path.getsize(os.path.join(HEDEF, ad)))
for i, parca in enumerate(parcalar):
    ad = 'gorsel-paket.js' if i == 0 else f'gorsel-paket-{i + 1}.js'
    PAKET_ADLARI.append(ad)
    with open(os.path.join(HEDEF, ad), 'w') as h:
        h.write('window.GORSEL_PAKET=Object.assign(window.GORSEL_PAKET||{},' + json.dumps(parca, separators=(',', ':')) + ');\n')
        h.write('window.__dp=(window.__dp||0)+1;(function(e){if(e)e.textContent=window.__dp+"/"+window.__dpN;})(document.getElementById("deneme-yukle-say"));\n')
g = open(os.path.join(HEDEF, 'gorsel.js')).read()
eski = 'im.src = `gorsel/${k}.webp`;'
assert eski in g
g = g.replace(eski, 'im.src = (window.GORSEL_PAKET && window.GORSEL_PAKET[k]) || `gorsel/${k}.webp`;')
open(os.path.join(HEDEF, 'gorsel.js'), 'w').write(g)
html = open(os.path.join(HEDEF, 'index.html')).read()
html = re.sub(r'<script src="https://www\.gstatic\.com/[^"]+"></script>\n?', '', html)
assert '<script src="gorsel/liste.js"></script>' in html
# Sayfadaki <img src="gorsel/<ad>.webp"> (mağaza simgeleri uiSimgeHTML, hikâye kartları…) dosyası pakete gömülüp silinen
# resmi isterse paketteki data: adresine yönlendirilir; sonradan eklenen etiketler MutationObserver ile yakalanır.
COZUCU = ('<script>(function(){var P=function(s){var m=/(?:^|\\/)gorsel\\/([^\\/?#]+)\\.webp(?:[?#].*)?$/.exec(s||"");'
          'return m&&window.GORSEL_PAKET&&window.GORSEL_PAKET[decodeURIComponent(m[1])];};'
          'var d=function(i){var v=P(i.getAttribute("src"));if(v)i.setAttribute("src",v);};'
          'var t=function(n){if(!n||n.nodeType!==1)return;if(n.tagName==="IMG")d(n);'
          'if(n.querySelectorAll)n.querySelectorAll(\'img[src*="gorsel/"]\').forEach(d);};'
          'new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==="attributes")d(m.target);'
          'else m.addedNodes.forEach(t);});}).observe(document.documentElement,{subtree:true,childList:true,'
          'attributes:true,attributeFilter:["src"]});t(document.documentElement);})();</script>\n')
html = html.replace('<script src="gorsel/liste.js"></script>', ''.join(f'<script src="{ad}"></script>\n' for ad in PAKET_ADLARI) + COZUCU + '<script src="gorsel/liste.js"></script>')
# Telefonda ~70 MB görsel paketi oyun kodundan önce yüklenir: yükleme bitene dek (DOMContentLoaded) dokunmayı engelleyen
# ilerleme perdesi (yoksa BAŞLA'ya erken basılınca "welcomeContinue is not defined" çıkıyordu; kullanıcı, 2 Aralık 2026 akşamı)
PERDE = ('<div id="deneme-yukle" style="position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;'
         'justify-content:center;gap:12px;background:#140a2c;color:#fff;font:600 18px system-ui,sans-serif">'
         '<div style="font-size:44px">👻</div><div>Deneme yükleniyor…</div>'
         '<div id="deneme-yukle-say" style="font-size:15px;opacity:.75">0/%d</div></div>'
         '<script>window.__dpN=%d;document.addEventListener("DOMContentLoaded",function(){var e=document.getElementById("deneme-yukle");'
         'if(e)e.remove();});</script>\n') % (len(PAKET_ADLARI), len(PAKET_ADLARI))
_m = re.search(r'<body[^>]*>', html)
html = html[:_m.end()] + '\n' + PERDE + html[_m.end():]
open(os.path.join(HEDEF, 'index.html'), 'w').write(html)
for gereksiz in ('service-worker.js',):
    pass
# Artifact sunucusu .glb uzantısını sunmuyor ve sürüm dosya sayısı sınırlı (en çok 509): denemede bütün GLB'ler tek pakete gömülü glTF
# JSON olur (gorsel-paket.js sonuna window.MODEL_PAKET = {<anahtar>: glTF}); uc-avci.js yüklemeyi paketten parse ile yapar, paket
# yoksa dosyayı ister. 17 GLB (5 temel + 12 karakter imza silahı) tek dosyaya iner. Oyunun kendisi (www/) GLB'yi kullanmaya devam eder.
import struct as _st2, base64 as _b64
_md = os.path.join(HEDEF, 'model')
# AVC1: avcı GLB'leri (avci-<kod>.glb) uc-avci.js'teki AVCI_GLB listesinde adı geçenlerle sınırlı pakete girer (anahtar 'avci-<kod>'; uc-avci.js
# yükleyicisi window.MODEL_PAKET['avci-<kod>']'u kendisi okur, metin değiştirmesi gerekmez). Listede olmayan avcı GLB'leri kopyadan silinir:
# oyun onları açmaz, paket ve dosya sayısı boşuna şişmesin. Yeni model gelince AVCI_GLB'ye ad eklenmesi yeter, bu betik değişmez.
_ujs = open(os.path.join(HEDEF, 'uc-avci.js'), encoding='utf-8').read()
_ml = re.search(r'const AVCI_GLB = \{([^}]*)\};', _ujs)
assert _ml, 'uc-avci.js AVCI_GLB listesi bulunamadı'
assert 'window.MODEL_PAKET[ad]' in _ujs, 'uc-avci.js avcı GLB yükleyicisi paketi okumuyor'
AVCI_LISTE = set(re.findall(r'(\w+)\s*:\s*true', _ml.group(1)))
# Kostüme göre ayrı dosyalar (AVCI_GLB_DOSYA: avci-<kod>-<n>, ör. avci-kinkin-2) de pakete girer
_md2 = re.search(r'const AVCI_GLB_DOSYA = \{(.*?)\};', _ujs, re.S)
AVCI_DOSYA_EK = set(re.findall(r'"(avci-[\w-]+)"', _md2.group(1))) if _md2 else set()
AVCI_PAKETTE = []
if os.path.isdir(_md):
    _mp = {}
    for _f in sorted(os.listdir(_md)):
        if not _f.endswith('.glb'): continue
        if _f.startswith('avci-'):
            if _f[len('avci-'):-4] not in AVCI_LISTE and _f[:-4] not in AVCI_DOSYA_EK:
                os.remove(os.path.join(_md, _f)); continue
            AVCI_PAKETTE.append(_f[:-4])
        _veri = open(os.path.join(_md, _f), 'rb').read()
        _uz = _st2.unpack_from('<I', _veri, 8)[0]; _o = 12; _js = None; _bin = b''
        while _o < _uz:
            _cl, _ct = _st2.unpack_from('<II', _veri, _o); _parca = _veri[_o + 8:_o + 8 + _cl]; _o += 8 + _cl
            if _ct == 0x4E4F534A: _js = json.loads(_parca.decode('utf-8'))
            elif _ct == 0x004E4942: _bin = _parca
        if _js is None: continue
        # CSP1 (4 Aralık 2026): Claude uygulamasının sayfa kuralı (CSP connect-src) fetch ile data:/blob: okumayı yasaklıyor; GLTFLoader
        # tamponu data: adresinden fetch'le, dokuyu blob: adresinden okuyordu: Android'de GLB açılmıyor, avcılar koddan kurulan eski
        # iskelete düşüyordu (kullanıcı: "Karakterler hala eski tip"). Doku resimleri data: adresli <img> ile açılır (img-src paketteki
        # görsellerde zaten çalışıyor); tampon base64 olarak durur, yükleyici onu fetch'siz ikili GLB'ye çevirir (window.modelPaketGlb).
        for _im in _js.get('images', []):
            if 'bufferView' in _im:
                _bv = _js['bufferViews'][_im.pop('bufferView')]
                _ib = _bin[_bv.get('byteOffset', 0):_bv.get('byteOffset', 0) + _bv['byteLength']]
                _im['uri'] = 'data:' + _im.get('mimeType', 'image/png') + ';base64,' + _b64.b64encode(_ib).decode('ascii')
        if _js.get('buffers'):
            _js['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + _b64.b64encode(_bin).decode('ascii')
        _mp[_f[len('silah-'):-4] if _f.startswith('silah-') else _f[:-4]] = _js  # ARC1: silah-<ad> anahtarı <ad>; öteki modeller (arac-tank) dosya adıyla
        os.remove(os.path.join(_md, _f))
    if _mp:
        # modeller (10 araç + avcı + silah GLB'leri) her biri ayrı ayrı, o an EN KÜÇÜK pakete eklenir: ilk paket 7 MB görselle doluydu,
        # hepsi tek pakete yazılınca 16 MB dosya sınırını aşıyordu (ARC6 sonrası 17,4 MB; MSH2'de 13 Meshy avcısıyla 26,5 MB).
        # Ayrı dosya açılmaz (511 dosya sınırı). Büyükten küçüğe dağıtılır; her ek window.MODEL_PAKET'e Object.assign ile birleşir.
        for _k in sorted(_mp, key=lambda k: -len(json.dumps(_mp[k], separators=(',', ':')))):
            with open(os.path.join(HEDEF, _en_kucuk_paket()), 'a') as _h:
                _h.write('window.MODEL_PAKET=Object.assign(window.MODEL_PAKET||{},' + json.dumps({_k: _mp[_k]}, separators=(',', ':')) + ');\n')
        _uj = os.path.join(HEDEF, 'uc-avci.js'); _ut = open(_uj, encoding='utf-8').read()
        _eski = 'return new Promise((coz, red) => _glbYukleyici.load(`./model/silah-${anahtar}.glb`, coz, undefined, red));'
        assert _eski in _ut, 'uc-avci.js GLB yükleme satırı değişmiş'
        _yeni = ('return new Promise((coz, red) => (window.MODEL_PAKET && window.MODEL_PAKET[anahtar]) ? '
                 '_glbYukleyici.parse(JSON.stringify(window.MODEL_PAKET[anahtar]), "", coz, red) : _glbYukleyici.load(`./model/silah-${anahtar}.glb`, coz, undefined, red));')
        open(_uj, 'w', encoding='utf-8').write(_ut.replace(_eski, _yeni))
        # CSP1: paketteki glTF JSON'u fetch'siz ikili GLB'ye çeviren yardımcı (tampon base64'ten atob ile çözülür, BIN öbeği olur;
        # GLTFLoader GLB'de tamponu fetch etmez). Bütün paket yükleyicileri (avcı, silah, araç) JSON.stringify yerine bunu verir.
        _glb_js = ('window.modelPaketGlb=function(a){var m=window.MODEL_PAKET[a],j=Object.assign({},m),b=new Uint8Array(0);'
                   'if(m.buffers&&m.buffers[0]&&m.buffers[0].uri){var r=m.buffers[0].uri,s=atob(r.slice(r.indexOf(",")+1));'
                   'b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);'
                   'j.buffers=m.buffers.map(function(x,q){var y=Object.assign({},x);if(q===0)delete y.uri;return y;});}'
                   'var t=new TextEncoder().encode(JSON.stringify(j)),tl=(t.length+3)&~3,bl=(b.length+3)&~3,n=20+tl+(b.length?8+bl:0),'
                   'o=new ArrayBuffer(n),d=new DataView(o),u=new Uint8Array(o);d.setUint32(0,0x46546C67,true);d.setUint32(4,2,true);'
                   'd.setUint32(8,n,true);d.setUint32(12,tl,true);d.setUint32(16,0x4E4F534A,true);u.set(t,20);'
                   'for(var k=20+t.length;k<20+tl;k++)u[k]=32;if(b.length){var p=20+tl;d.setUint32(p,bl,true);'
                   'd.setUint32(p+4,0x004E4942,true);u.set(b,p+8);}return o;};\n')
        with open(os.path.join(HEDEF, _en_kucuk_paket()), 'a') as _h:
            _h.write(_glb_js)
        _say = 0
        for _jf in os.listdir(HEDEF):
            if not _jf.endswith('.js'): continue
            _jp = os.path.join(HEDEF, _jf); _jt = open(_jp, encoding='utf-8').read()
            _jy, _n = re.subn(r'JSON\.stringify\(window\.MODEL_PAKET\[(\w+)\]\)', r'window.modelPaketGlb(\1)', _jt)
            if _n: open(_jp, 'w', encoding='utf-8').write(_jy); _say += _n
        assert _say >= 3, f'paket yükleyicilerinden yalnız {_say} tanesi fetch\'siz GLB\'ye çevrildi (avcı, silah, araç beklenir)'
        # Dokular: ImageBitmapLoader fetch kullanır (connect-src); TextureLoader <img> kullanır (img-src, data: açık)
        _gl = os.path.join(HEDEF, 'lib', 'GLTFLoader.js'); _gt = open(_gl, encoding='utf-8').read()
        _ge = "if ( typeof createImageBitmap === 'undefined' ||"
        assert _ge in _gt, 'GLTFLoader doku yükleyici seçimi değişmiş'
        open(_gl, 'w', encoding='utf-8').write(_gt.replace(_ge, "if ( true || typeof createImageBitmap === 'undefined' ||", 1))
        print('CSP1: paket yükleyicileri fetch\'siz GLB:', _say, '· GLTFLoader dokuları <img> ile')
dosyalar = [os.path.relpath(os.path.join(r, f), HEDEF) for r, _, fs in os.walk(HEDEF) for f in fs]
dosyalar = [d for d in dosyalar if d != 'index.html']
json.dump({d: d for d in sorted(dosyalar)}, open(os.path.join(os.path.dirname(HEDEF), 'deneme-files.json'), 'w'))
print('avcı GLB pakette:', ', '.join(AVCI_PAKETTE) or '-', '(AVCI_GLB:', ', '.join(sorted(AVCI_LISTE)) + ')')
print(len(paket), 'görsel pakette;', len(dosyalar), 'ek dosya; paket parçaları:', ', '.join(f'{ad} {os.path.getsize(os.path.join(HEDEF, ad)) / 1e6:.1f} MB' for ad in PAKET_ADLARI))
# Artifact m4a sunmaz: sesler mp3'e çevrilir, kodda uzantı değiştirilir (yalnız kopya)
import subprocess
for r, _, fs in os.walk(os.path.join(HEDEF, 'sfx')):
    for f in fs:
        if f.endswith('.m4a'):
            a = os.path.join(r, f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-c:a', 'libmp3lame', '-b:a', '96k', a[:-4] + '.mp3'], check=True); os.remove(a)
for js in os.listdir(HEDEF):
    if js.endswith('.js'):
        p = os.path.join(HEDEF, js); t = open(p).read()
        if '.m4a' in t: open(p, 'w').write(t.replace('.m4a"', '.mp3"')); print('m4a→mp3:', js)
# Takılma kaydedici (yalnız deneme; sayfanın db deposuna yazar, Claude okur; yayında capabilities {db, user} gerekir)
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'takilma-kaydi.js'), os.path.join(HEDEF, 'takilma-kaydi.js'))
_ix = os.path.join(HEDEF, 'index.html'); _t = open(_ix, encoding='utf-8').read()
if 'takilma-kaydi.js' not in _t:
    _t = _t.replace('<script src="game.js"></script>', '<script src="game.js"></script>\n<script src="takilma-kaydi.js"></script>', 1)
    open(_ix, 'w', encoding='utf-8').write(_t)
# Tam güç kipi (yalnız deneme, kullanıcı 2 Aralık 2026): hasar almaz, 25 kat hasar; 💪 rozetiyle açılıp kapanır
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deneme-guc.js'), os.path.join(HEDEF, 'deneme-guc.js'))
if 'deneme-guc.js' not in _t:
    open(_ix, 'w', encoding='utf-8').write(_t.replace('<script src="takilma-kaydi.js"></script>', '<script src="takilma-kaydi.js"></script>\n<script src="deneme-guc.js"></script>', 1))
# Otomatik oynatıcı (yalnız deneme, OTO1): 🤖 düğmesi; menüden başlar, kendi kendine oynar, sınama kaydını takilma belgesine yazar
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deneme-oto.js'), os.path.join(HEDEF, 'deneme-oto.js'))
_t = open(_ix, encoding='utf-8').read()
if 'deneme-oto.js' not in _t:
    open(_ix, 'w', encoding='utf-8').write(_t.replace('<script src="deneme-guc.js"></script>', '<script src="deneme-guc.js"></script>\n<script src="deneme-oto.js"></script>', 1))
# Her şey açık + her bölümde araç (yalnız deneme; kullanıcı 5 Aralık 2026)
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deneme-hepsi.js'), os.path.join(HEDEF, 'deneme-hepsi.js'))
_t = open(_ix, encoding='utf-8').read()
if 'deneme-hepsi.js' not in _t:
    open(_ix, 'w', encoding='utf-8').write(_t.replace('<script src="deneme-guc.js"></script>', '<script src="deneme-guc.js"></script>\n<script src="deneme-hepsi.js"></script>', 1))
# Tam işlev sınaması (yalnız deneme): sol üstte 🧪 Sına düğmesi; oyunun bütün işlevlerini sırayla dener, rapor paneli gösterir
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'deneme-sinama.js'), os.path.join(HEDEF, 'deneme-sinama.js'))
_t = open(_ix, encoding='utf-8').read()
if 'deneme-sinama.js' not in _t:
    open(_ix, 'w', encoding='utf-8').write(_t.replace('<script src="deneme-oto.js"></script>', '<script src="deneme-oto.js"></script>\n<script src="deneme-sinama.js"></script>', 1))
# SES6 (5 Aralık 2026): denemede de BÜTÜN ses sürümleri çalar (kullanıcı "atışlarda her zaman çeşitli ses efektleri olsun");
# eskiden dosya sınırı yüzünden yalnız 1. sürüm kalıyordu. Sesler aşağıda JS paketlerine gömülür, dosya sayısı artmaz.
import re as _re
_so = os.path.join(HEDEF, 'sfx', 'oyun')
# ARC1: tank sesleri (8 dosya) dosya sınırına sığmaz: tek bir JS paketine gömülür (window.SES_PAKET, görsel paketinin sonunda); ses-sentez.js
# dosyaYukle() önce pakete bakar (data: adresi fetch ile okunur). Dosyalar silinir, ek dosya sayısı artmaz.
# DNM 3.28.2 (5 Aralık 2026): SLS1 silah sesleri + KLK2 kalkan sesleriyle paket 537 dosyaya çıktı (sınır 511): artık sfx/oyun'daki BÜTÜN
# 1. sürümler pakete girer (~1 MB), sfx/oyun klasörü denemede boşalır.
if os.path.isdir(_so):
    _sp = {}
    for _f in sorted(os.listdir(_so)):
        _m = _re.match(r'(.+-\d+)\.(mp3|m4a)$', _f)
        if not _m: continue
        _sp[_m.group(1)] = 'data:audio/' + ('mpeg' if _m.group(2) == 'mp3' else 'mp4') + ';base64,' + base64.b64encode(open(os.path.join(_so, _f), 'rb').read()).decode()
        os.remove(os.path.join(_so, _f))
    if _sp:
        # SES6: bütün sürümler (~10 MB) tek pakete sığmaz (artifact dosyası ≤ 16 MB): ~1,5 MB'lık parçalar en küçük pakete eklenir
        _parca, _boy = {}, 0
        def _yaz(_d):
            with open(os.path.join(HEDEF, _en_kucuk_paket()), 'a') as _h:
                _h.write('window.SES_PAKET=Object.assign(window.SES_PAKET||{},' + json.dumps(_d, separators=(',', ':')) + ');\n')
        for _k, _v in _sp.items():
            _parca[_k] = _v; _boy += len(_v)
            if _boy > 1_500_000: _yaz(_parca); _parca, _boy = {}, 0
        if _parca: _yaz(_parca)
        _ss = os.path.join(HEDEF, 'ses-sentez.js'); _st = open(_ss, encoding='utf-8').read()
        _m = _re.search(r'await fetch\((\"sfx/oyun/\" \+ ad \+ \"-\" \+ n \+ \"\.(?:mp3|m4a)\")\)', _st)
        assert _m, 'ses-sentez.js dosyaYukle fetch satırı değişmiş'
        # VSE1 (6 Aralık 2026, oynanış videosu): Claude uygulamasının CSP connect-src kuralı fetch(data:) okumayı yasaklıyor (CSP1);
        # paketteki sesler bu yüzden HİÇ yüklenmiyor, oyun yalnız sentez/eski bip yedeğiyle çalıyordu. Artık data: adresi atob ile
        # çözülüp ağsız bir Response'a sarılır (fetch yok); paket dışındaki dosyalar eskisi gibi fetch ile gelir.
        _st = _st.replace(_m.group(0), 'await ((window.SES_PAKET && window.SES_PAKET[ad + "-" + n]) ? Promise.resolve(new Response(Uint8Array.from(atob(window.SES_PAKET[ad + "-" + n].slice(window.SES_PAKET[ad + "-" + n].indexOf(",") + 1)), (c) => c.charCodeAt(0)))) : fetch(' + _m.group(1) + '))')
        assert 'fetch((window.SES_PAKET' not in _st
        open(_ss, 'w', encoding='utf-8').write(_st)
# Fare sesleri (FSE1) 10'ar sürüm: denemede 3'er sürüm kalır (dosya sınırı; 2 Aralık 2026, ATS1/SLH1/YUZ1 sonrası 515 dosya)
_sc = os.path.join(HEDEF, 'sfx', 'canli')
if os.path.isdir(_sc):
    for _f in os.listdir(_sc):
        _m = _re.match(r'fare-(cik|kac)-(\d+)\.(mp3|m4a)$', _f)
        if _m and int(_m.group(2)) > 3: os.remove(os.path.join(_sc, _f))
    _gj = os.path.join(HEDEF, 'game.js'); _gt = open(_gj, encoding='utf-8').read()
    if 'const FARE_SURUM = 10;' in _gt:
        open(_gj, 'w', encoding='utf-8').write(_gt.replace('const FARE_SURUM = 10;', 'const FARE_SURUM = 3;', 1))
# Hayvan sesleri (hy-<grup>-1|2) 2'şer sürüm: denemede 1 sürüm kalır (dosya sınırı; 3 Aralık 2026, MEN8 ui simgeleri sonrası 515 dosya)
if os.path.isdir(_sc):
    for _f in os.listdir(_sc):
        _m = _re.match(r'hy-[a-z]+-(\d+)\.(mp3|m4a)$', _f)
        if _m and int(_m.group(1)) > 1: os.remove(os.path.join(_sc, _f))
    _hj = os.path.join(HEDEF, 'hayvanlar.js')
    if os.path.exists(_hj):
        _ht = open(_hj, encoding='utf-8').read()
        _ht2 = _re.sub(r'const HAYVAN_SES_SURUM = \d+;', 'const HAYVAN_SES_SURUM = 1;', _ht, count=1)
        if _ht2 != _ht: open(_hj, 'w', encoding='utf-8').write(_ht2)
dosyalar =[os.path.relpath(os.path.join(r, f), HEDEF) for r, _, fs in os.walk(HEDEF) for f in fs if f != 'index.html' or r != HEDEF]
json.dump({d: d for d in sorted(dosyalar)}, open(os.path.join(os.path.dirname(HEDEF), 'deneme-files.json'), 'w'))
