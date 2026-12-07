"""Baja de Poly Haven (CC0) lo que usa pipeline/salon/salon.py a D:/Herramientas/assets-polyhaven."""
import json
import os
import urllib.request

BASE = 'D:/Herramientas/assets-polyhaven'
UA = {'User-Agent': 'antesala-pipeline'}
HDRI = ['meadow_2']
TEX = ['clay_roof_tiles_02', 'terracotta_floor_tiles', 'painted_plaster_wall', 'monastery_stone_floor', 'wood_planks']
MOD = ['jacaranda_tree', 'island_tree_02', 'tree_small_02', 'shrub_01', 'shrub_02', 'planter_pot_clay',
       'outdoor_table_chair_set_01', 'painted_wooden_bench', 'round_wooden_table_01', 'dining_chair_02']


def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA)))


def bajar(url, dest):
    if os.path.exists(dest):
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(dest, 'wb') as f:
        f.write(r.read())
    print('  ', dest)


for k in HDRI:
    bajar(get(f'https://api.polyhaven.com/files/{k}')['hdri']['4k']['hdr']['url'], f'{BASE}/hdri/{k}_4k.hdr')
for k in TEX:
    f = get(f'https://api.polyhaven.com/files/{k}')
    for mapa, nombre in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')):
        if mapa in f:
            bajar(f[mapa]['2k']['jpg']['url'], f'{BASE}/tex/{k}/{nombre}.jpg')
for k in MOD:
    g = get(f'https://api.polyhaven.com/files/{k}')['gltf']['2k']['gltf']
    bajar(g['url'], f'{BASE}/mod/{k}/{k}.gltf')
    for rel, info in g.get('include', {}).items():
        bajar(info['url'], f'{BASE}/mod/{k}/{rel}')
print('listo')
