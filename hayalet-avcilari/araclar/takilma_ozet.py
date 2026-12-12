#!/usr/bin/env python3
"""Deneme veritabanındaki `takilma` kayıtlarını oturum oturum özetler.

Kullanım: python3 araclar/takilma_ozet.py <dışa_aktarım_klasörü> [--json çıktı.json]
Klasörde ArtifactData `list ... out_dir` ile inmiş <doc_id>.json dosyaları olur.
Her kayıt ~10 sn'lik bir parçadır: ortMs (ortalama kare süresi), a50/a33/a100 (50/33/100 ms'yi aşan kare
sayısı), enUzun (en uzun kare, ms), jsOrt/jsMax (kare başı JS), dagilim10ms (10 ms'lik kova sayıları),
olaylar (takılma anındaki oyun durumu: ekran, cevrimici, mermi, hay, bake, onbellek, loaf...).
"""
import json, glob, os, sys, statistics as st, collections

def yukle(klasor):
    for f in glob.glob(os.path.join(klasor, '**', '*.json'), recursive=True):
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        d = d.get('data', d)
        if isinstance(d, dict) and 'ortMs' in d:
            yield d

def kisa_ua(ua):
    ua = ua or ''
    for k in ('ClaudeAndroid', 'Android', 'iPhone', 'Windows', 'Mac OS', 'Linux'):
        if k in ua:
            i = ua.find(k)
            return ua[i:i + 24].split(')')[0]
    return ua[:24]

def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    oturumlar = collections.defaultdict(list)
    for r in yukle(sys.argv[1]):
        oturumlar[r.get('oturum', '?')].append(r)
    ozet = []
    for o, rs in sorted(oturumlar.items(), key=lambda x: min(r.get('zaman', 0) for r in x[1])):
        ekran = collections.Counter()
        cev = 0
        for r in rs:
            for ol in r.get('olaylar') or []:
                ekran[ol.get('ekran', '?')] += 1
                cev += 1 if ol.get('cevrimici') else 0
        ozet.append({
            'oturum': o, 'parca': len(rs), 'ua': kisa_ua(rs[0].get('ua')), 'dpr': rs[0].get('dpr'),
            'tuval': rs[0].get('tuval'), 'ortMs_medyan': round(st.median(r['ortMs'] for r in rs), 1),
            'a50_top': sum(r.get('a50', 0) for r in rs), 'a100_top': sum(r.get('a100', 0) for r in rs),
            'enUzun_max': max(r.get('enUzun', 0) for r in rs), 'jsMax_max': max(r.get('jsMax', 0) for r in rs),
            'jsOrt_medyan': round(st.median(r.get('jsOrt', 0) for r in rs), 1),
            'olay_ekran': dict(ekran.most_common(5)), 'cevrimici_olay': cev,
            'ilk': min(r.get('zaman', 0) for r in rs), 'son': max(r.get('zaman', 0) for r in rs)})
    for z in ozet:
        print(f"{z['oturum']:<16} {z['parca']:>3} parça  {z['ua']:<24} dpr {z['dpr']}  ort {z['ortMs_medyan']:>6} ms  "
              f">50ms {z['a50_top']:>5}  >100ms {z['a100_top']:>4}  enUzun {z['enUzun_max']:>5}  jsMax {z['jsMax_max']:>5}  "
              f"çevrimiçi {z['cevrimici_olay']}  {z['olay_ekran']}")
    if '--json' in sys.argv:
        yol = sys.argv[sys.argv.index('--json') + 1]
        json.dump(ozet, open(yol, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('yazıldı:', yol)

if __name__ == '__main__':
    main()
