"""
Baja de ambientCG (CC0, gratis) las fachadas de los vecinos y el césped del exterior realista (D-118).
Cada fachada viene en tres versiones de la misma foto: A apagada (día), B con algunas ventanas
encendidas (tarde) y C de noche. Quedan como texturas/<clave>/{diff,nor,rough,emis}.jpg, igual que
las de Poly Haven (assets_polyhaven.py), para que exterior.py las lea con la misma función.

Uso:  python pipeline/realista/assets_ambientcg.py [carpeta de assets]   (por defecto .tmp/realista/assets)
"""
import io
import pathlib
import sys
import urllib.request
import zipfile

RAIZ = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[2] / '.tmp' / 'realista' / 'assets'
UA = {'User-Agent': 'antesala-pipeline'}
# clave → asset (2K JPG)
ASSETS = {
    'fachada_ladrillo_a': 'Facade018A', 'fachada_ladrillo_b': 'Facade018B', 'fachada_ladrillo_c': 'Facade018C',
    'fachada_concreto_a': 'Facade019A', 'fachada_concreto_b': 'Facade019B', 'fachada_concreto_c': 'Facade019C',
    'cesped': 'Grass004',
}
MAPAS = {'Color': 'diff', 'NormalGL': 'nor', 'Roughness': 'rough', 'Emission': 'emis'}

for clave, asset in ASSETS.items():
    dst = RAIZ / 'texturas' / clave
    if (dst / 'diff.jpg').exists():
        continue
    url = f'https://ambientcg.com/get?file={asset}_2K-JPG.zip'
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r:
        z = zipfile.ZipFile(io.BytesIO(r.read()))
    dst.mkdir(parents=True, exist_ok=True)
    for nombre in z.namelist():
        for sufijo, corto in MAPAS.items():
            if nombre.endswith(f'_{sufijo}.jpg'):
                (dst / f'{corto}.jpg').write_bytes(z.read(nombre))
    print('  ', clave, '<-', asset, sorted(p.name for p in dst.iterdir()), flush=True)
print('ambientCG listo', RAIZ)
