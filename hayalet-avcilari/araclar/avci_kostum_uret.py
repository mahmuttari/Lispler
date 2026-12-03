#!/usr/bin/env python3
"""AVC1: avcı kostüm renk tablolarını Blender betiklerinden oyuna aktarır.

Her `araclar/blender/avci_<kod>.py` içindeki `KOSTUM = {1: {...}, 2: {...}, 3: {...}}` sözlüğü (malzeme adı -> renk) okunur
(betik çalıştırılmaz, Blender gerekmez: ast ile) ve `www/uc-avci.js` içindeki işaretli bloğa yazılır:
  // ==== AVCI-KOSTUM-BASLA ... ====  const AVCI_KOSTUM = { kod: { "1": {...}, ... } };  // ==== AVCI-KOSTUM-BITIS ====
Oyun, GLB avcıda kostüm N için malzemeleri bu tabloyla boyar (kostüm 1 GLB'nin kendi renkleri). Yeni avcı betiği gelince bu betiği
yeniden çalıştır; elle düzenleme yok. Çalıştırma:
  python3 araclar/avci_kostum_uret.py            blok güncel değilse yazar
  python3 araclar/avci_kostum_uret.py --kontrol  yazmaz; blok güncel değilse çıkış kodu 1
"""
import ast
import glob
import json
import os
import re
import sys

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
BLENDER = os.path.join(KOK, 'araclar', 'blender')
HEDEF = os.path.join(KOK, 'www', 'uc-avci.js')
BAS = '// ==== AVCI-KOSTUM-BASLA (üretilen: araclar/avci_kostum_uret.py; elle düzenleme) ===='
SON = '// ==== AVCI-KOSTUM-BITIS ===='
HEX = re.compile(r'^#[0-9a-fA-F]{6}$')


class _Degil(Exception):
    pass


def _deger(d, env):
    """Güvenli küçük değerlendirici: sabit, sözlük, ad (önceki atamalar), dict(...) çağrısı. Başka her şey _Degil."""
    if isinstance(d, ast.Constant):
        return d.value
    if isinstance(d, ast.Dict):
        if any(k is None for k in d.keys):
            raise _Degil()
        return {_deger(k, env): _deger(v, env) for k, v in zip(d.keys, d.values)}
    if isinstance(d, ast.Name) and d.id in env:
        return env[d.id]
    if isinstance(d, ast.Call) and isinstance(d.func, ast.Name) and d.func.id == 'dict':
        o = {}
        for a in d.args:
            v = _deger(a, env)
            if not isinstance(v, dict):
                raise _Degil()
            o.update(v)
        for k in d.keywords:
            if k.arg is None:
                raise _Degil()
            o[k.arg] = _deger(k.value, env)
        return o
    raise _Degil()


def tablo_oku(yol):
    """Betikteki üst düzey KOSTUM atamasını (sözlük, dict(_T, ust='#..') türevleri dahil) döndürür; yoksa None. Betik çalıştırılmaz."""
    try:
        agac = ast.parse(open(yol, encoding='utf-8').read(), yol)
    except SyntaxError as e:
        print(f'uyarı: {os.path.basename(yol)} ayrıştırılamadı: {e}', file=sys.stderr)
        return None
    env = {}
    for d in agac.body:
        if isinstance(d, ast.Assign) and len(d.targets) == 1 and isinstance(d.targets[0], ast.Name):
            try:
                env[d.targets[0].id] = _deger(d.value, env)
            except _Degil:
                env.pop(d.targets[0].id, None)
    t = env.get('KOSTUM')
    if t is None:
        return None
    ok = isinstance(t, dict) and all(isinstance(k, int) and isinstance(v, dict) and
                                     all(isinstance(a, str) and isinstance(r, str) and HEX.match(r) for a, r in v.items())
                                     for k, v in t.items())
    if not ok:
        print(f'uyarı: {os.path.basename(yol)} KOSTUM biçimi geçersiz (int -> {{ad: #rrggbb}}), atlandı', file=sys.stderr)
        return None
    return {str(k): {a: r.lower() for a, r in v.items()} for k, v in sorted(t.items())}


def uret():
    tum = {}
    for yol in sorted(glob.glob(os.path.join(BLENDER, 'avci_*.py'))):
        kod = os.path.basename(yol)[len('avci_'):-3]
        if kod == 'ortak' or kod.endswith('yardim') or not re.match(r'^[a-z][a-z0-9]*$', kod):
            continue
        t = tablo_oku(yol)
        if t:
            tum[kod] = t
    return tum


def blok(tum):
    satirlar = ['const AVCI_KOSTUM = {']
    for kod, t in tum.items():
        satirlar.append(f'  {kod}: {json.dumps(t, ensure_ascii=False, separators=(",", ":"))},')
    satirlar.append('};')
    return BAS + '\n' + '\n'.join(satirlar) + '\n' + SON


def main():
    kontrol = '--kontrol' in sys.argv
    kaynak = open(HEDEF, encoding='utf-8').read()
    i, j = kaynak.find(BAS), kaynak.find(SON)
    if i < 0 or j < i:
        print('uc-avci.js içinde AVCI-KOSTUM işaretleri yok', file=sys.stderr)
        return 2
    yeni = kaynak[:i] + blok(uret()) + kaynak[j + len(SON):]
    if yeni == kaynak:
        print('AVCI_KOSTUM güncel:', ', '.join(uret()))
        return 0
    if kontrol:
        print('AVCI_KOSTUM güncel değil: python3 araclar/avci_kostum_uret.py', file=sys.stderr)
        return 1
    open(HEDEF, 'w', encoding='utf-8').write(yeni)
    print('AVCI_KOSTUM yazıldı:', ', '.join(uret()))
    return 0


if __name__ == '__main__':
    sys.exit(main())
