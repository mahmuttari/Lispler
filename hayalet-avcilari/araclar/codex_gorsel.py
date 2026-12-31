#!/usr/bin/env python3
# Codex CLI'nin görsel üretme aracıyla (kullanıcının ChatGPT hesabı; OpenAI API kredisi gerekmez) gorsel/CHATGPT-ISTEMI-UYUM.md
# paftalarını üretir ve gorsel/hamzemin/<KOD>.png'ye koyar. Kullanıcı (28 Kasım 2026): "Codex ile GPT'ye doğrudan bağlan".
#   python3 hayalet-avcilari/araclar/codex_gorsel.py Z24 Z26 ...
# Çalışma klasörü: CODEX_GORSEL_KLASOR (varsayılan /tmp/codex-gorsel). Codex "tuzak" gibi sözcükleri işlevsel tasarım sanıp
# reddedebilir; istemin çocuk oyunu için 2B sprite çizimi olduğu baştaki yönergede açıkça yazılı.
import re, subprocess, sys, os, shutil, time, glob
from PIL import Image
# MRK2 (7 Aralık 2026, Windows): Codex'in Windows korumalı alanı kabuk komutlarını reddediyor. CODEX_HOME verilince (ChatGPT girişli
# ayrı ayar klasörü, ör. ~/.codex-chatgpt) Codex yalnız görseli üretir (-s read-only, kabuk yok); dosya CODEX_HOME/generated_images'tan
# alınır ve istenen boyuta (CODEX_BOYUT, varsayılan 1536x1024) ölçeklenir.
KAYIT = os.environ.get('CODEX_HOME', '')
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))  # hayalet-avcilari/ (kapsayıcıya göre değişir)
G = f'{K}/gorsel'; W = f'{K}/www/gorsel'
D = os.environ.get('CODEX_GORSEL_KLASOR', '/tmp/codex-gorsel'); os.makedirs(D, exist_ok=True)
# İzometrik pilot (30 Kasım 2026): istem dosyası ve çıktı klasörü değiştirilebilir; verilmezse bugünkü gibi
ISTEM = os.environ.get('CODEX_ISTEM', 'CHATGPT-ISTEMI-UYUM.md')
CIKIS = os.environ.get('CODEX_CIKIS', f'{G}/hamzemin'); os.makedirs(CIKIS, exist_ok=True)
t = open(f'{G}/{ISTEM}', encoding='utf-8').read()
for kod in sys.argv[1:]:
    i = t.index(f'### {kod}')
    blok = t[i:t.index('\n### ', i + 5)] if '\n### ' in t[i + 5:] else t[i:]
    ekler = re.search(r'Ekler:(.*?)\n\n', blok, re.S); refs = []
    for ad in re.findall(r'`([^`]+)`', ekler.group(1) if ekler else ''):
        if ad.endswith('U06.png'): refs.append(f'{G}/hamui/U06.png')
        elif ad.endswith('D01.png'): refs.append(f'{G}/ham3d/D01.png')
        elif ad.startswith('gorsel/ham') and os.path.exists(f'{K}/' + ad): refs.append(f'{K}/' + ad)
        elif ad.startswith('www/gorsel/') and '…' not in ad:
            src = f'{K}/{ad}'
            if os.path.exists(src):
                p = f'{D}/ref-{os.path.basename(ad)}.png'
                if os.environ.get('CODEX_EK_ORAN'):  # YUZ1: oranı koru (384 × 384 açık gri tuvale sığdır): yüz ifadesi paftalarında hayalet sıkışmasın
                    im0 = Image.open(src).convert('RGBA'); im0.thumbnail((384, 384)); fon = Image.new('RGBA', (384, 384), (226, 226, 226, 255))
                    fon.alpha_composite(im0, ((384 - im0.width) // 2, (384 - im0.height) // 2)); fon.convert('RGB').save(p)
                else: Image.open(src).convert('RGB').resize((384, 384)).save(p)
                refs.append(p)
    # "tema1-zemin.webp … tema6-zemin.webp" ve "aile-X-zemin" kalıpları
    for m in re.findall(r'(tema\d-zemin|aile-[A-Z]+-zemin|tema\d-su|dere-su|doku-[a-z]+)', ekler.group(1) if ekler else ''):
        src = f'{W}/{m}.webp'
        if os.path.exists(src):
            p = f'{D}/ref-{m}.png'
            if not os.path.exists(p): Image.open(src).convert('RGB').resize((384, 384)).save(p)
            if p not in refs: refs.append(p)
    if '…' in (ekler.group(1) if ekler else '') and 'tema1-zemin' in ekler.group(1):
        for n in range(1, 7):
            p = f'{D}/tema{n}-zemin.png'
            if not os.path.exists(p): Image.open(f'{W}/tema{n}-zemin.webp').convert('RGB').resize((384, 384)).save(p)
            if p not in refs: refs.append(p)
    istem = re.search(r'```\n(.*?)\n```', blok, re.S).group(1)
    saydam = 'TRANSPARENT' in istem.upper() and 'OPAQUE' not in istem.upper()[:400]
    on = ("Use your image generation tool to create exactly ONE image from the prompt below. This is 2D illustrated sprite art for a "
          "cute children's video game. "
          # DH2 (15 Aralık 2026): CODEX_EK_KOPYA=1 iken ek resim yeniden çizilecek içeriğin kendisidir (harita paftasını yüksek çözünürlükte çizdirme)
          + ("The attached image is the exact content to redraw at higher resolution: keep its layout, shapes and colours. "
             if os.environ.get('CODEX_EK_KOPYA') else "Attached images are style and ground references only (do not copy them). ")
          + 
          f"Output size {os.environ.get('CODEX_BOYUT', '1536x1024 (landscape)')}, PNG{' with a transparent background' if saydam else ', fully opaque'}. "
          + ("The background must be FULLY transparent (alpha 0) everywhere outside the objects: no white, grey or misty backdrop, "
             "no haze, no glow box, no vignette. " if saydam else "")
          + (f"Save the generated image file as ./{kod}.png "
             "in the current directory (copy it from wherever the tool saves it). Do not write any other files. When done, print the saved path.\n\n"
             if not KAYIT else "Do NOT run any shell commands and do not write any files yourself: just generate the image once and then say done.\n\n"))
    open(f'{D}/istem-{kod}.txt', 'w', encoding='utf-8').write(on + istem)
    args = [shutil.which('codex') or 'codex', 'exec', '-c', 'model_reasoning_effort="high"',  # kullanıcı 20 Ara 2026: ChatGPT'de düşünme eforu yüksek  # MRK2: Windows'ta npm kısayolu codex.cmd (which ile bulunur)
            '--skip-git-repo-check', '-s', 'read-only' if KAYIT else 'workspace-write', '-C', D]
    for r in refs[:int(os.environ.get('CODEX_EK_SINIR', '10'))]: args += ['--image', r]
    args.append('-')
    if os.path.exists(f'{D}/{kod}.png'): os.remove(f'{D}/{kod}.png')  # MRK2: eski dosya "TAMAM" diye yanlış rapor edilmesin
    bas_zaman = time.time()
    with open(f'{D}/istem-{kod}.txt', encoding='utf-8') as fi, open(f'{D}/codex-{kod}.log', 'w', encoding='utf-8') as fo:
        subprocess.run(args, stdin=fi, stdout=fo, stderr=subprocess.STDOUT, timeout=1200)
    if KAYIT:  # MRK2: üretilen resim CODEX_HOME/generated_images'tan alınır, istenen boyuta getirilir
        # BRL2: yalnız bu çağrının oturum klasörü; aynı anda çalışan başka işin resmi alınmasın
        ot = re.search(r'session id: ([0-9a-f-]+)', open(f'{D}/codex-{kod}.log', encoding='utf-8', errors='replace').read()); oturum = ot.group(1) if ot else 'yok'
        yeni = [f for f in glob.glob(os.path.join(KAYIT, 'generated_images', oturum, '*.png')) if os.path.getmtime(f) >= bas_zaman - 1]
        if yeni:
            im = Image.open(max(yeni, key=os.path.getmtime)).convert('RGBA')
            bw, bh = (int(v) for v in re.findall(r'\d+', os.environ.get('CODEX_BOYUT', '1536x1024'))[:2])
            if im.size != (bw, bh): im = im.resize((bw, bh), Image.LANCZOS)
            im.save(f'{D}/{kod}.png')
    ok = os.path.exists(f'{D}/{kod}.png')
    print(kod, 'TAMAM' if ok else 'YOK', len(refs), 'ek', 'saydam' if saydam else 'opak', flush=True)
    if ok: shutil.copy(f'{D}/{kod}.png', f'{CIKIS}/{kod}.png')
