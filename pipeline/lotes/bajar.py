"""Baja de Poly Haven (CC0) lo que usa pipeline/lotes/lotes.py a D:/Herramientas/assets-polyhaven."""
import json
import os
import urllib.request

BASE = 'D:/Herramientas/assets-polyhaven'
UA = {'User-Agent': 'antesala-pipeline'}
HDRI = ['kloofendal_misty_morning_puresky']
TEX = ['leafy_grass', 'aerial_grass_rock', 'gravel_road', 'forest_ground_04', 'weathered_planks', 'castle_brick_02_white']
MOD = ['pine_tree_01', 'fir_tree_01', 'island_tree_01', 'island_tree_03', 'tree_small_02', 'jacaranda_tree',
       'shrub_01', 'shrub_02', 'shrub_03', 'shrub_04', 'grass_medium_01', 'grass_medium_02', 'grass_bermuda_01',
       'dandelion_01', 'boulder_01', 'rock_moss_set_01', 'nettle_plant']


def get(u):
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA)))


def bajar(url, dest):
    if os.path.exists(dest):
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(dest, 'wb') as f:
        f.write(r.read())
    print('  ', dest, flush=True)


for k in HDRI:
    bajar(get(f'https://api.polyhaven.com/files/{k}')['hdri']['4k']['hdr']['url'], f'{BASE}/hdri/{k}_4k.hdr')
for k in TEX:
    try:
        f = get(f'https://api.polyhaven.com/files/{k}')
    except Exception as e:  # nombre que no existe: se sigue con lo demás
        print('  sin', k, e)
        continue
    for mapa, nombre in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough'), ('Displacement', 'disp')):
        if mapa in f:
            bajar(f[mapa]['2k']['jpg' if 'jpg' in f[mapa]['2k'] else 'png']['url'], f'{BASE}/tex/{k}/{nombre}.jpg')
for k in MOD:
    try:
        g = get(f'https://api.polyhaven.com/files/{k}')['gltf']['2k']['gltf']
    except Exception as e:
        print('  sin', k, e)
        continue
    bajar(g['url'], f'{BASE}/mod/{k}/{k}.gltf')
    for rel, info in g.get('include', {}).items():
        bajar(info['url'], f'{BASE}/mod/{k}/{rel}')
print('listo')
