"""Pasa a webp las fotos de un lugar que salen de Colab y las deja en public/<lugar>/.

  python pipeline/realista/importar_lugar.py <lugar> <fotos.zip> [--probar <carpeta>]

Entran <zona>-foto.jpg, -foto-v.jpg y -360.jpg; salen <zona>-foto.webp, -foto-800.webp, -foto-v.webp y -360.webp.
Avisa si una zona quedó sin alguna de las tres o si una foto salió casi negra o casi blanca.
"""
import io
import json
import pathlib
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageStat

RAIZ = pathlib.Path(__file__).resolve().parents[2]
lugar, archivo = sys.argv[1:3]
destino = pathlib.Path(sys.argv[4]) if '--probar' in sys.argv else RAIZ / 'public' / lugar
destino.mkdir(parents=True, exist_ok=True)
zonas = [z['id'] for z in json.loads((RAIZ / 'content/espacios' / lugar / 'lugar.json').read_text(encoding='utf-8'))['zonas']]

# tipo -> [(sufijo, ancho, calidad)]
SALIDAS = {
    'foto': [('foto', 1600, 82), ('foto-800', 800, 80)],
    'foto-v': [('foto-v', 1000, 80)],
    '360': [('360', 4096, 80)],
}



def convertir(tarea):
    zona, t, datos = tarea
    im = Image.open(io.BytesIO(datos)).convert('RGB')
    luz = ImageStat.Stat(im.convert('L')).mean[0]
    aviso = None if 40 < luz < 235 else f'{zona}-{t}: luz media {luz:.0f} de 255, mírala'
    hechas = []
    for sufijo, ancho, calidad in SALIDAS[t]:
        w = min(ancho, im.width)
        sal = destino / f'{zona}-{sufijo}.webp'
        (im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)).save(sal, quality=calidad, method=5)
        hechas.append((sal.name, w, sal.stat().st_size))
    return hechas, aviso


avisos, tareas = [], []
with zipfile.ZipFile(archivo) as z:
    # solo el nombre del archivo: nada del zip decide en qué carpeta se escribe
    dentro = {pathlib.PurePosixPath(n).name: n for n in z.namelist() if n.lower().endswith('.jpg')}
    for zona in zonas:
        hay = [t for t in SALIDAS if f'{zona}-{t}.jpg' in dentro]
        if hay and len(hay) < len(SALIDAS):
            avisos.append(f'{zona}: falta {", ".join(t for t in SALIDAS if t not in hay)}')
        tareas += [(zona, t, z.read(dentro[f'{zona}-{t}.jpg'])) for t in hay]

total = 0
with ThreadPoolExecutor(3) as grupo:
    for hechas, aviso in grupo.map(convertir, tareas):
        avisos += [aviso] if aviso else []
        for nombre, w, peso in hechas:
            total += peso
            print(f'{nombre:34} {w:5} px {peso // 1024:5} KB')
print(f'\ntotal {total / 1e6:.1f} MB en {destino}')
print('avisos:', *(avisos or ['ninguno']), sep='\n  ')
