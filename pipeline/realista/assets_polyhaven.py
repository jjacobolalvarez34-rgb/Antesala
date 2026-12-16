"""
Baja de Poly Haven (CC0, gratis) lo que usa el exterior realista (exterior.py, D-118): cielos,
texturas PBR y árboles. Queda en .tmp/realista/assets/ (no se sube al repo: pesa).

Uso: python pipeline/realista/assets_polyhaven.py [--res 2k]
"""

import json
import os
import pathlib
import sys
import urllib.request

RAIZ = pathlib.Path(os.environ['ASSETS']) if os.environ.get('ASSETS') else pathlib.Path(__file__).resolve().parents[2] / '.tmp' / 'realista' / 'assets'
UA = {'User-Agent': 'antesala-pipeline'}

CIELOS = {
    'dia': 'kloofendal_48d_partly_cloudy_puresky',
    'noche': 'kloppenheim_02_puresky',
    'tarde': 'qwantani_dusk_2_puresky',
    # la tarde dorada con nubes (2026-12-15): el cielo que se ve en la toma de tarde
    'atardecer': 'evening_road_01_puresky',
}
TEXTURAS = {
    'ladrillo': 'red_brick_03',
    'estuco': 'white_plaster_02',
    'concreto': 'concrete_wall_008',
    'asfalto': 'asphalt_02',
    'anden': 'concrete_pavement',
    'pasto': 'leafy_grass',
    'vecino_ladrillo': 'red_bricks_04',
    'vecino_estuco': 'plastered_wall_02',
}
# frondosos (2026-12-15, Jacobo: "los árboles se ven secos"): fuera searsia_lucida e island_tree_02
ARBOLES = ['tree_small_02', 'island_tree_01', 'jacaranda_tree']
# lo que llena los prados y los parques (exterior.py los riega con nodos de geometría)
MATAS = ['grass_bermuda_01', 'shrub_01', 'shrub_02', 'shrub_03', 'shrub_04', 'periwinkle_plant', 'flower_gazania', 'painted_wooden_bench']
# los mapas que usa exterior.py
MAPAS = {'Diffuse': 'diff', 'nor_gl': 'nor', 'Rough': 'rough'}


def bajar(url: str, destino: pathlib.Path):
    if destino.exists() and destino.stat().st_size > 0:
        return
    destino.parent.mkdir(parents=True, exist_ok=True)
    print('  ', destino.relative_to(RAIZ))
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r:
        destino.write_bytes(r.read())


def archivos(asset: str) -> dict:
    with urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{asset}', headers=UA)) as r:
        return json.load(r)


def main():
    res = sys.argv[sys.argv.index('--res') + 1] if '--res' in sys.argv else '2k'
    res_cielo = '4k'
    for clave, asset in CIELOS.items():
        f = archivos(asset)['hdri'][res_cielo]['hdr']
        bajar(f['url'], RAIZ / 'cielos' / f'{clave}.hdr')
    for clave, asset in TEXTURAS.items():
        f = archivos(asset)
        for mapa, corto in MAPAS.items():
            if mapa not in f:
                continue
            fmt = 'jpg' if 'jpg' in f[mapa][res] else 'png'
            bajar(f[mapa][res][fmt]['url'], RAIZ / 'texturas' / clave / f'{corto}.{fmt}')
    for asset in ARBOLES + MATAS:
        g = archivos(asset)['gltf']['1k']['gltf']
        bajar(g['url'], RAIZ / 'arboles' / asset / f'{asset}.gltf')
        for rel, info in g.get('include', {}).items():
            bajar(info['url'], RAIZ / 'arboles' / asset / rel)
    print('listo', RAIZ)


if __name__ == '__main__':
    main()
