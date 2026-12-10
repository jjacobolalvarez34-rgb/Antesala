"""Dónde está parada la cámara de cada 360° renderizado (`eye`), en hotel.json (2026-12-10).

Con el punto exacto, los botones de espacio en espacio se calculan bien (lib/content.ts,
hotspotsDesdeElPlano): desde el centro del espacio quedaban corridos, porque la cámara se pone en el
punto más despejado, no en el centro. Se borran los hotspots guardados de esos 360° (los de Niebla
Alta venían de pipeline/panos.mjs, calculados para los SVG) para que salgan del punto exacto.

Uso: python pipeline/realista/ojos_360.py <carpeta con fotos-<hotel>-<plano>-fotos.json> [hotel ...]
Los .json los deja amoblar.py (FOTOS=1; con SOLO_OJOS=1 no renderiza nada).
Un hotel que comparte los 360° de otro se pide como destino=origen (cenit-hotel=cenit).
"""
import json
import os
import sys

carpeta = sys.argv[1]
hoteles = sys.argv[2:] or ['niebla-alta', 'cenit', 'frailejon']
for pedido in hoteles:
    slug, _, origen = pedido.partition('=')
    origen = origen or slug
    hp = f'content/hotels/{slug}/hotel.json'
    h = json.load(open(hp, encoding='utf-8'))
    n = 0
    for u in h['units']:
        if 'spaces' not in u or 'plan' not in u:
            continue
        nombre = os.path.basename(u['plan']).replace('.svg', '')
        f = os.path.join(carpeta, f'fotos-{origen}-{nombre}-fotos.json')
        if not os.path.exists(f):
            continue
        info = json.load(open(f, encoding='utf-8'))
        for s in u['spaces']:
            if s['id'] not in info:
                continue
            for m in s['media']:
                if m['kind'] != 'pano360' or m['src'].endswith('.svg'):
                    continue
                m['eye'] = info[s['id']]['eye']
                m.pop('hotspots', None)
                n += 1
    open(hp, 'w', encoding='utf-8', newline='\n').write(json.dumps(h, ensure_ascii=False, indent=2) + '\n')
    print(slug, n, '360° con su punto')
