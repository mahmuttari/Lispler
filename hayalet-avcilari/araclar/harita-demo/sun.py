#!/usr/bin/env python3
"""Harita demosu icin yerel sunucu (yalniz 127.0.0.1).

Eslemeler:
  /         -> araclar/harita-demo/
  /lib/     -> www/lib/
  /model/   -> www/model/
  /gorsel/  -> www/gorsel/
  /harita/  -> <hayalet-avcilari>/../../ham-arsiv/blender-harita/cikti-tr/ (--harita ile degisir)
"""
import argparse
import http.server
import os
import urllib.parse

BURASI = os.path.dirname(os.path.abspath(__file__))
KOK = os.path.normpath(os.path.join(BURASI, '..', '..'))
WWW = os.path.join(KOK, 'www')
VARS_HARITA = os.path.normpath(os.path.join(KOK, '..', '..', 'ham-arsiv', 'blender-harita', 'cikti-tr'))


class Isleyici(http.server.SimpleHTTPRequestHandler):
    esleme = []
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map, **{
        '.glb': 'model/gltf-binary',
        '.gltf': 'model/gltf+json',
        '.webp': 'image/webp',
        '.js': 'text/javascript',
        '.mjs': 'text/javascript',
        '.html': 'text/html; charset=utf-8',
    })

    def translate_path(self, path):
        yol = urllib.parse.unquote(urllib.parse.urlsplit(path).path)
        taban, alt = BURASI, yol
        for onek, hedef in self.esleme:
            if yol.startswith(onek):
                taban, alt = hedef, yol[len(onek):]
                break
        sonuc = os.path.normpath(os.path.join(taban, alt.lstrip('/')))
        if sonuc != taban and not sonuc.startswith(taban + os.sep):
            return os.path.join(BURASI, '__yok__')
        return sonuc

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


def main():
    ap = argparse.ArgumentParser(description='Harita demo sunucusu')
    ap.add_argument('--port', type=int, default=8099)
    ap.add_argument('--host', default='127.0.0.1', help='ornek: Tailscale IP (yalniz ozel ag)')
    ap.add_argument('--harita', default=VARS_HARITA, help='region_0N.glb klasoru')
    a = ap.parse_args()
    harita = os.path.abspath(a.harita)
    Isleyici.esleme = [
        ('/lib/', os.path.join(WWW, 'lib')),
        ('/model/', os.path.join(WWW, 'model')),
        ('/gorsel/', os.path.join(WWW, 'gorsel')),
        ('/harita/', harita),
    ]
    if not os.path.isdir(harita):
        print('UYARI: harita klasoru bulunamadi:', harita)
    sunucu = http.server.ThreadingHTTPServer((a.host, a.port), Isleyici)
    print(f'Harita demo: http://{a.host}:{a.port}/  (test: http://127.0.0.1:{a.port}/?test=1)')
    print('Harita klasoru:', harita)
    try:
        sunucu.serve_forever()
    except KeyboardInterrupt:
        print('Kapatildi.')
    finally:
        sunucu.server_close()


if __name__ == '__main__':
    main()
