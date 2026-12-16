# Antesala: UNA sola corrida con todos los renders (Jacobo, 2026-12-11: "una sola petición que mejore
# absolutamente todo de cada demo"). Sirve en Kaggle y en Google Colab (2026-12-12: Kaggle dejó a la
# cuenta en cola). Las GPU sacan trabajos de una misma fila, en orden de prioridad:
#   1. exteriores realistas (exterior.py, D-118) de Niebla Alta y Cénit: la foto final y 1 de cada 4 cuadros
#      del video, de día y de noche, horizontal y vertical
#   2. interiores de las 13 unidades (amoblar.py: fotos y 360°)
#   3. La Pradera: desde arriba (h y v) y el lote por dentro (lotes.py)
#   4. el resto de los cuadros de los videos (1 de cada 2 y después todos)
# Cada trabajo corre en su propio proceso: si uno falla queda en su log y se sigue; nada detiene la corrida.
# Se retoma: si la salida ya tiene un cuadro o el trabajo ya terminó, no se repite (en Colab la salida va
# a Google Drive, así que una sesión cortada sigue donde quedó al volver a correr).
#
# Variables (todas opcionales; sin ninguna, se comporta como el kernel de Kaggle):
#   ENTRADA  carpeta con los datasets            (Kaggle: /kaggle/input)
#   TRABAJO  carpeta de trabajo, se borra al final (Kaggle: /kaggle/working)
#   SALIDA   carpeta de salida                   (TRABAJO/out)
#   GPUS     GPU a usar, separadas por coma      (0,1)
#   HORAS    horas de la sesión                  (12: no empieza nada a las HORAS-1,6 y corta a las HORAS-0,8)
#   PASTO    matas de pasto por m²                (4; en Colab 1,5: con 12 GB de RAM, 4 moría con el error 137)
#   RADIO    metros alrededor con pasto y matas   (220; en Colab 160)
#   EXTERIOR exterior.py a usar en vez del del dataset (para correr una versión más nueva)
import glob, json, os, queue, shutil, subprocess, tarfile, threading, time, zipfile

T0 = time.time()
ENTRADA = os.environ.get('ENTRADA', '/kaggle/input')
TRABAJO = os.environ.get('TRABAJO', '/kaggle/working')
OUT = os.environ.get('SALIDA', f'{TRABAJO}/out')
GPUS = [g.strip() for g in os.environ.get('GPUS', '0,1').split(',') if g.strip()]
HORAS = float(os.environ.get('HORAS', '12'))
NO_EMPEZAR = (HORAS - 1.6) * 3600
LIMITE = (HORAS - 0.8) * 3600
PASTO = os.environ.get('PASTO', '4')
RADIO = os.environ.get('RADIO', '220')
for d in ('logs', 'hechos', 'interiores', 'pradera/dentro', 'exterior'):
    os.makedirs(f'{OUT}/{d}', exist_ok=True)
os.makedirs(TRABAJO, exist_ok=True)


def sh(c):
    print('$', c, flush=True)
    return subprocess.run(c, shell=True).returncode


def hora():
    return f'{(time.time() - T0) / 3600:5.2f} h'


sh(f'nvidia-smi --query-gpu=name,memory.total --format=csv; nproc; free -g | head -2; df -h {TRABAJO} | tail -1')
sh('apt-get -qq update > /dev/null 2>&1; apt-get -qq install -y libxi6 libxkbcommon0 libsm6 libxrender1 libgl1 libxxf86vm1 libxfixes3 libegl1 > /dev/null 2>&1')
os.chdir(TRABAJO)
B = f'{TRABAJO}/blender-5.2.4-linux-x64/blender'
if not os.path.exists(B):
    sh('wget -q https://download.blender.org/release/Blender5.2/blender-5.2.4-linux-x64.tar.xz && tar xf blender-5.2.4-linux-x64.tar.xz && rm blender-5.2.4-linux-x64.tar.xz')
print('instalación lista', hora(), flush=True)

# antes de cada render: limpiador de ruido OpenImageDenoise en la CPU, sirva o no el de la GPU (2026-12-12: en
# Colab "Failed to create OptiX denoiser" tumbaba el cuadro). Se carga con -P antes del script de cada trabajo.
SEGURO = f'{TRABAJO}/seguro.py'
with open(SEGURO, 'w') as f:
    f.write(
        'import bpy\n'
        '@bpy.app.handlers.persistent\n'
        'def _seguro(scene, *a):\n'
        '    try:\n'
        "        scene.cycles.denoiser = 'OPENIMAGEDENOISE'\n"
        '        scene.cycles.denoising_use_gpu = False\n'
        '    except Exception as e:\n'
        "        print('seguro:', e)\n"
        'bpy.app.handlers.render_pre.append(_seguro)\n'
    )
BS = f'{B} -b -P {SEGURO}'  # todos los trabajos: "blender -b -P seguro.py -P script.py"

# si algún dataset llegó como archivo comprimido, se abre aquí
DS = f'{TRABAJO}/ds'
os.makedirs(DS, exist_ok=True)
for f in glob.glob(f'{ENTRADA}/**/*.zip', recursive=True):
    try:
        zipfile.ZipFile(f).extractall(os.path.join(DS, os.path.basename(os.path.dirname(f)), os.path.basename(f)[:-4]))
    except Exception as e:
        print('zip', f, e)
for f in glob.glob(f'{ENTRADA}/**/*.tar', recursive=True) + glob.glob(f'{ENTRADA}/**/*.tar.gz', recursive=True):
    try:
        tarfile.open(f).extractall(os.path.join(DS, os.path.basename(os.path.dirname(f))))
    except Exception as e:
        print('tar', f, e)


def busca(patron, contiene=''):
    r = sorted(glob.glob(f'{ENTRADA}/**/{patron}', recursive=True) + glob.glob(f'{DS}/**/{patron}', recursive=True))
    con = [x for x in r if contiene in x]
    return (con or r or [None])[0]


def lista(txt):
    """'71,0-70:4' → [71, 0, 4, …] (la misma sintaxis de exterior.py --cuadros)"""
    r = []
    for parte in txt.split(','):
        paso = 1
        if ':' in parte:
            parte, p = parte.split(':')
            paso = int(p)
        if '-' in parte:
            a, z = parte.split('-')
            r += list(range(int(a), int(z) + 1, paso))
        else:
            r.append(int(parte))
    return r


trabajos = []  # (prioridad, nombre, comando, carpeta)

# ---------------------------------------------------------------- 1 y 4 · exteriores
EXT = os.environ.get('EXTERIOR') or busca('exterior.py', 'exterior')
ASSETS = os.path.dirname(os.path.dirname(busca('cielos/dia.hdr') or '/x/x/x'))
print('exterior:', EXT, '· assets:', ASSETS, flush=True)
FACHADA = {'niebla-alta': 'ladrillo', 'cenit': 'estuco'}
if EXT:
    for hotel in ('niebla-alta', 'cenit'):
        glb = busca(f'{hotel}-exterior.glb')
        cam = busca(f'{hotel}-camaras.json')
        if not glb or not cam:
            print('falta', hotel, glb, cam, flush=True)
            continue
        for o in ('h', 'v'):
            for m in ('dia', 'noche'):
                sal = f'{OUT}/exterior/{hotel}/{o}-{m}'
                for prio, parte, cuadros in ((1, 'a', '71,0-70:4'), (4, 'b', '2-70:4'), (5, 'c', '1-70:2')):
                    # solo los cuadros que faltan (se retoma una sesión cortada)
                    faltan = [i for i in lista(cuadros) if not os.path.exists(f'{sal}/f{i:03d}.jpg')]
                    if not faltan:
                        continue
                    cmd = (
                        f'{BS} -P {EXT} -- --glb {glb} --camaras {cam} --assets {ASSETS} --salida {sal} '
                        f'--orient {o} --momento {m} --cuadros {",".join(map(str, faltan))} --muestras 160 --pasto {PASTO} --radio {RADIO} '
                        f'--fachada {FACHADA[hotel]}'
                    )
                    # los de día primero, y horizontal antes que vertical
                    trabajos.append((prio + (0.1 if m == 'noche' else 0) + (0.05 if o == 'v' else 0), f'ext-{hotel}-{o}-{m}-{parte}', cmd, TRABAJO))

# ---------------------------------------------------------------- 2 · interiores
am = busca('pipeline/realista/amoblar.py', 'interiores')
glbs = os.path.dirname(busca('glb/pedidos.json') or '/x/x')
ph_int = os.path.dirname(busca('ph/hdri', 'interiores') or '/x/x')
if am and os.path.exists(os.path.join(glbs, 'pedidos.json')):
    raiz = os.path.dirname(os.path.dirname(os.path.dirname(am)))
    shutil.copytree(raiz, f'{TRABAJO}/antesala-int', dirs_exist_ok=True)
    for hotel, unidad, plano in json.load(open(os.path.join(glbs, 'pedidos.json'))):
        nombre = os.path.basename(plano).replace('.svg', '')
        cmd = (
            f'GPU=1 HIPER=1 FOTOS=1 SIN_HORNEAR=1 PANO_RES=4096 PANO_WEB=2048 POLYHAVEN={ph_int} '
            f'{BS} -P pipeline/realista/amoblar.py -- {glbs}/{hotel}-{unidad}.glb content/hotels/{hotel}/{plano} '
            f'{OUT}/interiores/fotos-{hotel}-{nombre} 512 1024'
        )
        trabajos.append((2, f'int-{hotel}-{unidad}', cmd, f'{TRABAJO}/antesala-int'))
else:
    print('sin interiores:', am, glbs, flush=True)

# ---------------------------------------------------------------- 3 · La Pradera
lotes = busca('pipeline/lotes/lotes.py', 'pradera')
ph_pr = os.path.dirname(busca('hdri', 'pradera') or '/x/x')
if lotes:
    raiz = os.path.dirname(os.path.dirname(os.path.dirname(lotes)))
    for v in ('h', 'v', 'd'):  # una copia por trabajo: cada uno escribe su json en content/
        shutil.copytree(raiz, f'{TRABAJO}/antesala-pr-{v}', dirs_exist_ok=True)
    for v in ('h', 'v'):
        cmd = (
            f'GPU=1 PH={ph_pr} REAL=1 BRUMA=0 PINOS=22000 {BS} -P pipeline/lotes/lotes.py -- arriba-{v} '
            f'{OUT}/pradera/arriba-{v}.jpg 512 1800 && cp content/hotels/pradera/arriba-{v}.json {OUT}/pradera/ || true'
        )
        trabajos.append((3, f'pradera-arriba-{v}', cmd, f'{TRABAJO}/antesala-pr-{v}'))
    cmd = f'GPU=1 PH={ph_pr} PINOS=22000 PASTO=7000 BRUMA=0.00015 {BS} -P pipeline/lotes/lotes.py -- dentro {OUT}/pradera/dentro 96 4096'
    trabajos.append((3.5, 'pradera-dentro', cmd, f'{TRABAJO}/antesala-pr-d'))
else:
    print('sin La Pradera', flush=True)

# lo que ya terminó en una sesión anterior no se repite (los exteriores ya se filtraron por cuadro)
trabajos = [t for t in trabajos if t[1].startswith('ext-') or not os.path.exists(f'{OUT}/hechos/{t[1]}')]
# SALTAR=ext (o ext,pradera…): deja por fuera los trabajos que empiezan así (2026-12-15: el exterior se rehace)
SALTAR = [s for s in os.environ.get('SALTAR', '').split(',') if s]
trabajos = [t for t in trabajos if not any(t[1].startswith(s) for s in SALTAR)]
trabajos.sort(key=lambda t: t[0])
print(len(trabajos), 'trabajos:', [t[1] for t in trabajos], flush=True)

# ---------------------------------------------------------------- la fila
fila = queue.Queue()
for t in trabajos:
    fila.put(t)
hechos = []


def obrero(gpu):
    while True:
        try:
            prio, nombre, cmd, cwd = fila.get_nowait()
        except queue.Empty:
            return
        if time.time() - T0 > NO_EMPEZAR:
            hechos.append((nombre, 'sin tiempo', 0))
            continue
        t = time.time()
        log = f'{OUT}/logs/{nombre}.txt'
        print(f'[{hora()}] GPU{gpu} empieza {nombre}', flush=True)
        try:
            with open(log, 'a') as f:
                p = subprocess.run(cmd, shell=True, cwd=cwd, stdout=f, stderr=subprocess.STDOUT,
                                   env={**os.environ, 'CUDA_VISIBLE_DEVICES': str(gpu)},
                                   timeout=max(60, LIMITE - (time.time() - T0)))
            estado = 'ok' if p.returncode == 0 else f'error {p.returncode}'
        except subprocess.TimeoutExpired:
            estado = 'cortado por el reloj'
        except Exception as e:  # nada detiene la corrida
            estado = f'falló: {e}'
        if estado == 'ok':
            open(f'{OUT}/hechos/{nombre}', 'w').close()
        hechos.append((nombre, estado, time.time() - t))
        print(f'[{hora()}] GPU{gpu} {nombre}: {estado} en {(time.time() - t) / 60:.1f} min', flush=True)
        if estado != 'ok':
            sh(f'grep -E "Error|Traceback|error" {log} | tail -8')


hilos = [threading.Thread(target=obrero, args=(g,)) for g in GPUS]
for h in hilos:
    h.start()
for h in hilos:
    h.join()

print('\n== resumen', hora(), flush=True)
for nombre, estado, s in hechos:
    print(f'{nombre:40} {estado:24} {s / 60:6.1f} min', flush=True)
sh(f'du -sh {OUT}; find {OUT} -name "*.jpg" | wc -l')
# en Kaggle todo lo de la carpeta de trabajo se vuelve salida: Blender sale también; en Colab se queda para retomar
for d in [DS] + glob.glob(f'{TRABAJO}/antesala-*') + ([os.path.dirname(B)] if TRABAJO == '/kaggle/working' else []):
    shutil.rmtree(d, ignore_errors=True)
print('total', hora(), flush=True)
