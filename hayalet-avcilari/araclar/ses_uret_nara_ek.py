import os,sys,json,time,requests,pathlib
D=pathlib.Path(sys.argv[1]);A='https://api.elevenlabs.io';H={'xi-api-key':os.environ['ELEVENLABS_API_KEY']};BAS=int(os.environ["BAS"]);SINIR=int(os.environ["SINIR"]) # başlangıç sayacı, en çok harcama
SES=dict(kinkin='1wLMQxI1FgJOvzROuFhY',veryi='nIyX5pUtXeswfX9ZLDce',kornet='oFCBIS7RKqaAjInMjGP5',mark='hNg3LGPPuvTxlkHJxV5j',kent='a7zo0CL9Uh63M25D4Umq',ponko='ZZKjagLEE7NTuPKYAEE3',gul='rud0oU0gjg0mrRksUHXF',rani='41D2I1voP4JAkd1I1ESB',silsen='aprnB6bW6hmhbs94BaPi',sercin='fZwEwE4klFNnPDi8OfZ3')
def kota(): return requests.get(A+'/v1/user/subscription',headers=H,timeout=60).json()['character_count']
N=json.load(open(D/'ek-son.json',encoding='utf8'));sec=sys.argv[2:]
for a,v in SES.items():
    for i,x in enumerate(N[a],1):
        f=D/'ses'/f'{a}-{20+i}.mp3'
        if sec and f'{a}-{20+i}' not in sec: continue
        if f.exists() and not sec: continue
        for d in range(5):
            r=requests.post(f'{A}/v1/text-to-speech/{v}?output_format=mp3_44100_128',headers=H,json={'text':'[excited] '+x['yazi'],'model_id':'eleven_v3','seed':(300 if sec else 200)+i},timeout=120)
            if r.status_code in(409,429,500,502,503): time.sleep(3*(d+1)); continue
            break
        if not r.ok: raise SystemExit(f'{a} {i} {r.status_code} {r.text[:200]}')
        f.write_bytes(r.content)
    k=kota()-BAS;print(a,k,flush=True)
    if k>SINIR-150: raise SystemExit('sınır')
