#!/usr/bin/env python3
# Oyundar sitesi görselleri: gorsel/ISTEM.md'deki ### KOD bloklarını Codex CLI'nin görsel aracıyla (kullanıcının ChatGPT hesabı)
# üretir, gorsel/ham/<KOD>.png'ye koyar. Hayalet Avcıları araclar/codex_gorsel.py'nin sadeleştirilmişi.
#   python oyundar/araclar/codex_site_gorsel.py O1 O2 O3
import os, re, subprocess, sys, shutil
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
D = os.environ.get('CODEX_GORSEL_KLASOR', os.path.join(K, '.codex-gorsel')); os.makedirs(D, exist_ok=True)
CIKIS = os.path.join(K, 'gorsel', 'ham'); os.makedirs(CIKIS, exist_ok=True)
t = open(os.path.join(K, 'gorsel', 'ISTEM.md'), encoding='utf-8').read()
for kod in sys.argv[1:]:
    i = t.index(f'### {kod}'); j = t.find('\n### ', i + 5); blok = t[i:j if j > 0 else len(t)]
    boyut = re.search(r'Boyut: (\d+x\d+)', blok).group(1); saydam = 'saydam' in blok.split('\n')[1]
    istem = re.search(r'```\n(.*?)\n```', blok, re.S).group(1)
    on = ("Use your image generation tool to create exactly ONE image from the prompt below. It is 2D illustration art for a "
          f"cute children's game studio website. Output size {boyut}, PNG"
          + (" with a FULLY transparent background (alpha 0 outside the subject: no white, grey or misty backdrop, no glow box)" if saydam else ", fully opaque")
          + f". Save the generated image file as ./{kod}.png in the current directory (copy it from wherever the tool saves it). "
          "Do not write any other files. When done, print the saved path.\n\n")
    p = os.path.join(D, f'istem-{kod}.txt'); open(p, 'w', encoding='utf-8').write(on + istem)
    hedef = os.path.join(D, f'{kod}.png')
    if os.path.exists(hedef): os.remove(hedef)
    with open(p, encoding='utf-8') as fi, open(os.path.join(D, f'codex-{kod}.log'), 'w', encoding='utf-8') as fo:
        subprocess.run([shutil.which('codex') or 'codex', 'exec', '--skip-git-repo-check', '-s', 'workspace-write', '-c', 'approval_policy="never"', '-C', D, '-'], stdin=fi, stdout=fo,
                       stderr=subprocess.STDOUT, timeout=1500)
    if not os.path.exists(hedef):  # kum havuzu kopyalamaya izin vermezse üretilen dosyayı CODEX_HOME/generated_images/<oturum>'dan al
        g = open(os.path.join(D, f'codex-{kod}.log'), encoding='utf-8', errors='replace').read()
        m = re.search(r'session id: ([0-9a-f-]+)', g)
        ev = os.environ.get('CODEX_HOME') or os.path.join(os.path.expanduser('~'), '.codex')
        kl = os.path.join(ev, 'generated_images', m.group(1)) if m else ''
        pngler = sorted((os.path.join(kl, f) for f in os.listdir(kl) if f.endswith('.png')), key=os.path.getmtime) if kl and os.path.isdir(kl) else []
        if pngler: shutil.copy(pngler[-1], hedef)
    if os.path.exists(hedef):
        shutil.copy(hedef, os.path.join(CIKIS, f'{kod}.png')); print(kod, 'TAMAM', flush=True)
    else: print(kod, 'YOK (günlük:', os.path.join(D, f'codex-{kod}.log') + ')', flush=True)
