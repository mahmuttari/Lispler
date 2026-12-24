# EFR2: efor sesleri avcının konuşma sesiyle (ElevenLabs eleven_v3). Anahtar yalnız ELEVENLABS_API_KEY ortam değişkeninden okunur.
# Çalışma klasöründen: python ses_uret_efor.py [avci...] ; çıktı efor/mp3/. BAS = başlangıç kredi sayacı, SINIR = en çok harcama.
import os,sys,json,time,requests,pathlib
K=os.environ['ELEVENLABS_API_KEY']; A='https://api.elevenlabs.io'; HD={'xi-api-key':K}
SES=dict(ponko='ZZKjagLEE7NTuPKYAEE3',gul='rud0oU0gjg0mrRksUHXF',kinkin='1wLMQxI1FgJOvzROuFhY',mark='hNg3LGPPuvTxlkHJxV5j',kornet='oFCBIS7RKqaAjInMjGP5',sercin='fZwEwE4klFNnPDi8OfZ3',kent='a7zo0CL9Uh63M25D4Umq',veryi='nIyX5pUtXeswfX9ZLDce',rani='41D2I1voP4JAkd1I1ESB',silsen='aprnB6bW6hmhbs94BaPi')
METIN=dict(kinkin=('Ha!','Haaah!'),veryi=('Huh!','Huuuh!'),kornet=('Hah!','Haaah!'),mark=('Hah!','Haaah!'),kent=('Huh!','Huuuh!'),ponko=('Hah!','Haaah!'),gul=('Hah!','Haaah!'),rani=('Hah!','Haaah!'),beti=('Hey-ya!','Hey-yaaa!'),fanatik=('Hyah!','Hyaaah!'),silsen=('Haa!','Haaaah!'),sercin=('Hah!','Haaah!'))
def kota():
    for d in range(6):
        j=requests.get(A+'/v1/user/subscription',headers=HD,timeout=60).json()
        if 'character_count' in j: return j['character_count']
        time.sleep(3*(d+1))
    raise SystemExit('kota okunamadi: '+str(j)[:200])
BAS=14575; SINIR=1950
def uret(avci,vid,kac=3):
    for b,(et,m) in enumerate(zip(('[grunts] ','[shouting with effort] '),METIN[avci])):
        for i in range(1,kac+1):
            f=pathlib.Path(f"efor/mp3/{avci}-{'buyuk' if b else 'kisa'}-{i}.mp3")
            if f.exists(): continue
            if kota()-BAS>SINIR-30: raise SystemExit('kredi siniri')
            for d in range(5):
                r=requests.post(f'{A}/v1/text-to-speech/{vid}?output_format=mp3_44100_128',headers=HD,json={'text':et+m,'model_id':'eleven_v3','seed':100+i},timeout=180)
                if r.status_code in(409,429,500,502,503): time.sleep(4*(d+1)); continue
                break
            if not r.ok: raise SystemExit(f'{avci} {r.status_code} {r.text[:300]}')
            f.write_bytes(r.content)
    print(avci,'tamam',kota()-BAS,flush=True)
if __name__=='__main__':
    for a in (sys.argv[1:] or SES): uret(a,SES[a])
