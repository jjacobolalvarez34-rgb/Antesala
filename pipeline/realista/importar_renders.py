"""
Mete en la página lo que sale de la corrida grande (render_todo.py, en Colab o Kaggle).

Uso:  python pipeline/realista/importar_renders.py <carpeta out bajada de Drive> [--solo exterior,interiores,pradera] [--prueba]

- exterior/<hotel>/<o>-<m>/fNNN.jpg  →  public/demo/guiada/<hotel>/llegada-<o>[-noche].mp4 (24 fps)
                                        content/hotels/<hotel>/media/guiada/pisos-<o>[-noche].jpg (el cuadro 71)
  Si faltan cuadros (la corrida va por partes: a = cada 4, b = completa cada 2, c = todos), el video se arma
  con los que haya y ffmpeg interpola el movimiento entre ellos, para que la llegada se vea fluida igual.
- interiores/fotos-<hotel>-<plano>-<espacio>-{amplia,detalle,360}.jpg  →  content/hotels/<hotel>/media/fotos/<plano>/
  (Cénit va a cenit y a cenit-hotel, que comparten habitaciones)
- pradera/arriba-{h,v}.jpg y .json, pradera/dentro/lote-*-{360,lado}.jpg  →  content/hotels/pradera/

Con --prueba solo dice qué haría. Pesos: fotos a 1600 px, 360° a 2048 (los del lote a 3072), JPEG 84.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = os.path.join(RAIZ, 'content', 'hotels')
PUB = os.path.join(RAIZ, 'public', 'demo', 'guiada')
CUADROS = 72  # f000 … f071, como las cámaras del guiado

args = [a for a in sys.argv[1:] if not a.startswith('--')]
if not args:
    sys.exit(__doc__)
OUT = os.path.abspath(args[0])
PRUEBA = '--prueba' in sys.argv
SOLO = sys.argv[sys.argv.index('--solo') + 1].split(',') if '--solo' in sys.argv else ['exterior', 'interiores', 'pradera']
hecho = []


def guardar(src, dst, ancho):
    """Copia achicando a `ancho` (si es más grande) y en JPEG 84."""
    hecho.append(os.path.relpath(dst, RAIZ))
    if PRUEBA:
        return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im = Image.open(src).convert('RGB')
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(dst, 'JPEG', quality=84, optimize=True, progressive=True)


# ------------------------------------------------------------------ exteriores
def video(carpeta, dst):
    hay = sorted(int(f[1:4]) for f in os.listdir(carpeta) if f.startswith('f') and f.endswith('.jpg'))
    if not hay:
        return
    # el paso más fino que esté completo: 1 (todos), 2 o 4
    paso = next((p for p in (1, 2, 4) if all(i in hay for i in range(0, CUADROS - 1, p))), None)
    if paso is None:
        print('  incompleto, no hay video todavía:', carpeta, f'({len(hay)} cuadros)')
        return
    usa = list(range(0, CUADROS - 1, paso)) + [CUADROS - 1] if CUADROS - 1 in hay else list(range(0, CUADROS - 1, paso))
    hecho.append(f'{os.path.relpath(dst, RAIZ)}  ({len(usa)} cuadros, paso {paso})')
    if PRUEBA:
        return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with tempfile.TemporaryDirectory(dir=os.path.join(RAIZ, '.tmp')) as tmp:
        for n, i in enumerate(usa):
            shutil.copy(os.path.join(carpeta, f'f{i:03d}.jpg'), os.path.join(tmp, f'g{n:03d}.jpg'))
        filtro = [] if paso == 1 else ['-vf', 'minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1']
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(24 // paso), '-i', os.path.join(tmp, 'g%03d.jpg'), *filtro,
             '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst],
            check=True,
        )


if 'exterior' in SOLO and os.path.isdir(os.path.join(OUT, 'exterior')):
    for hotel in sorted(os.listdir(os.path.join(OUT, 'exterior'))):
        for om in sorted(os.listdir(os.path.join(OUT, 'exterior', hotel))):
            o, m = om.split('-')
            suf = '-noche' if m == 'noche' else ''
            car = os.path.join(OUT, 'exterior', hotel, om)
            final = os.path.join(car, f'f{CUADROS - 1:03d}.jpg')
            if os.path.exists(final):
                # la vista de los pisos: el mismo tamaño de siempre, sin achicar (los contornos van en proporciones)
                guardar(final, os.path.join(C, hotel, 'media', 'guiada', f'pisos-{o}{suf}.jpg'), 99999)
            video(car, os.path.join(PUB, hotel, f'llegada-{o}{suf}.mp4'))

# ------------------------------------------------------------------ interiores
PEDIDOS = [
    ('niebla-alta', 'estudio-201'), ('niebla-alta', 'suite-402'), ('niebla-alta', 'penthouse-601'),
    ('cenit', 'deluxe-izq'), ('cenit', 'deluxe-der'), ('cenit', 'superior-der'), ('cenit', 'superior-izq'),
    ('frailejon', 'sietecueros'), ('frailejon', 'encenillo'), ('frailejon', 'aliso'),
    ('frailejon', 'romero'), ('frailejon', 'mortino'), ('frailejon', 'arrayan'),
]
DESTINOS = {'cenit': ['cenit', 'cenit-hotel']}
car = os.path.join(OUT, 'interiores')
if 'interiores' in SOLO and os.path.isdir(car):
    for f in sorted(os.listdir(car)):
        for hotel, plano in PEDIDOS:
            pre = f'fotos-{hotel}-{plano}-'
            if not f.startswith(pre) or not f.endswith('.jpg'):
                continue
            resto = f[len(pre):-4]  # <espacio>-amplia | -detalle | -360
            esp, _, tipo = resto.rpartition('-')
            if tipo not in ('amplia', 'detalle', '360') or not esp:
                continue
            for h in DESTINOS.get(hotel, [hotel]):
                if os.path.isdir(os.path.join(C, h)):
                    guardar(os.path.join(car, f), os.path.join(C, h, 'media', 'fotos', plano, f'{esp}-{tipo}.jpg'), 2048 if tipo == '360' else 1600)

# ------------------------------------------------------------------ La Pradera
car = os.path.join(OUT, 'pradera')
if 'pradera' in SOLO and os.path.isdir(car):
    for v in ('h', 'v'):
        jpg = os.path.join(car, f'arriba-{v}.jpg')
        js = os.path.join(car, f'arriba-{v}.json')
        # la imagen y sus contornos van juntos: sin el json, los lotes no caerían encima
        if os.path.exists(jpg) and os.path.exists(js):
            guardar(jpg, os.path.join(C, 'pradera', 'media', f'arriba-{v}.jpg'), 1800)
            hecho.append(f'content/hotels/pradera/arriba-{v}.json')
            if not PRUEBA:
                json.load(open(js, encoding='utf-8'))
                shutil.copy(js, os.path.join(C, 'pradera', f'arriba-{v}.json'))
    den = os.path.join(car, 'dentro')
    if os.path.isdir(den):
        for f in sorted(os.listdir(den)):
            if f.startswith('lote-') and (f.endswith('-360.jpg') or f.endswith('-lado.jpg')):
                guardar(os.path.join(den, f), os.path.join(C, 'pradera', 'media', f), 3072 if f.endswith('-360.jpg') else 1600)

print(('Haría' if PRUEBA else 'Listo') + f': {len(hecho)} archivos')
for h in hecho:
    print('  ', h)
