#!/usr/bin/env python3
# SES5: www/sfx/oyun/<ad>-<n>.m4a sürümlerinin tını ölçümü (kredisiz): spektral merkez, baskın frekans, düzlük (gürültü/cızırtı), rms.
# Tutarlı (tonal, orta perdeli, birbirine yakın) sürümleri seçmek için: python3 araclar/ses_secim.py pickup hit kill
import glob, os, subprocess, sys
import numpy as np

def oku(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','22050','-'],capture_output=True).stdout
    return np.frombuffer(b,np.float32)
for ad in sys.argv[1:]:
    print('==',ad)
    for f in sorted(glob.glob(f'www/sfx/oyun/{ad}-*.m4a'),key=lambda x:int(x.rsplit('-',1)[1][:-4])):
        x=oku(f); sr=22050
        X=np.abs(np.fft.rfft(x*np.hanning(len(x))))+1e-9; fr=np.fft.rfftfreq(len(x),1/sr)
        cen=(X*fr).sum()/X.sum(); flat=np.exp(np.log(X).mean())/X.mean()
        pk=fr[np.argmax(X)]
        # zarf: ilk 2 tepe zamanı
        w=256; e=np.array([np.sqrt((x[i:i+w]**2).mean()) for i in range(0,len(x)-w,w)])
        print(f'{os.path.basename(f):16s} sure={len(x)/sr:.2f} merkez={cen:6.0f}Hz tepe={pk:6.0f}Hz duzluk={flat:.3f} rms={np.sqrt((x**2).mean()):.3f}')
