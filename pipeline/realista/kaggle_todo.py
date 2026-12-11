# Antesala en Kaggle: UNA sola petición con todo (Jacobo, 2026-12-11: "una sola petición que mejore
# absolutamente todo de cada demo"). Dos T4 sacan trabajos de una misma fila, en orden de prioridad:
#   1. exteriores realistas (exterior.py, D-118) de Niebla Alta y Cénit: la foto final y 1 de cada 4 cuadros
#      del video, de día y de noche, horizontal y vertical
#   2. interiores de las 13 unidades (amoblar.py: fotos y 360°)
#   3. La Pradera: desde arriba (h y v) y el lote por dentro (lotes.py)
#   4. el resto de los cuadros de los videos (1 de cada 2 y después todos)
# Cada trabajo corre en su propio proceso: si uno falla queda en su log y se sigue con el siguiente; nada
# detiene la corrida. Reloj: no se empieza nada después de 10,4 h y se corta a las 11,2 h (la sesión muere
# a las 12 h y ahí se perdería la salida).
import glob, os, queue, shutil, subprocess, tarfile, threading, time, zipfile

T0 = time.time()
NO_EMPEZAR = 10.4 * 3600
LIMITE = 11.2 * 3600
OUT = '/kaggle/working/out'
os.makedirs(f'{OUT}/logs', exist_ok=True)
for d in ('interiores', 'pradera/dentro', 'exterior'):
    os.makedirs(f'{OUT}/{d}', exist_ok=True)


def sh(c):
    print('$', c, flush=True)
    return subprocess.run(c, shell=True).returncode


def hora():
    return f'{(time.time() - T0) / 3600:5.2f} h'


sh('nvidia-smi --query-gpu=name,memory.total --format=csv; nproc; free -g | head -2; df -h /kaggle/working | tail -1')
sh('apt-get -qq update > /dev/null 2>&1; apt-get -qq install -y libxi6 libxkbcommon0 libsm6 libxrender1 libgl1 libxxf86vm1 libxfixes3 libegl1 > /dev/null 2>&1')
os.chdir('/kaggle/working')
sh('wget -q https://download.blender.org/release/Blender5.2/blender-5.2.4-linux-x64.tar.xz && tar xf blender-5.2.4-linux-x64.tar.xz && rm blender-5.2.4-linux-x64.tar.xz')
B = '/kaggle/working/blender-5.2.4-linux-x64/blender'
print('instalación lista', hora(), flush=True)

# si algún dataset llegó como archivo comprimido, se abre aquí
DS = '/kaggle/working/ds'
os.makedirs(DS, exist_ok=True)
for f in glob.glob('/kaggle/input/**/*.zip', recursive=True):
    try:
        zipfile.ZipFile(f).extractall(os.path.join(DS, os.path.basename(os.path.dirname(f)), os.path.basename(f)[:-4]))
    except Exception as e:
        print('zip', f, e)
for f in glob.glob('/kaggle/input/**/*.tar', recursive=True) + glob.glob('/kaggle/input/**/*.tar.gz', recursive=True):
    try:
        tarfile.open(f).extractall(os.path.join(DS, os.path.basename(os.path.dirname(f))))
    except Exception as e:
        print('tar', f, e)


def busca(patron, contiene=''):
    r = sorted(glob.glob(f'/kaggle/input/**/{patron}', recursive=True) + glob.glob(f'{DS}/**/{patron}', recursive=True))
    con = [x for x in r if contiene in x]
    return (con or r or [None])[0]


trabajos = []  # (prioridad, nombre, comando, carpeta)

# ---------------------------------------------------------------- 1 y 4 · exteriores
EXT = busca('exterior.py', 'exterior')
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
                for prio, parte, cuadros in ((1, 'a', '71,0-70:4'), (4, 'b', '2-70:4'), (5, 'c', '1-70:2')):
                    sal = f'{OUT}/exterior/{hotel}/{o}-{m}'
                    cmd = (
                        f'{B} -b -P {EXT} -- --glb {glb} --camaras {cam} --assets {ASSETS} --salida {sal} '
                        f'--orient {o} --momento {m} --cuadros {cuadros} --muestras 160 --pasto 4 --radio 220 '
                        f'--fachada {FACHADA[hotel]}'
                    )
                    # los de día primero, y Niebla Alta antes que Cénit en cada pareja
                    trabajos.append((prio + (0.1 if m == 'noche' else 0) + (0.05 if o == 'v' else 0), f'ext-{hotel}-{o}-{m}-{parte}', cmd, '/kaggle/working'))

# ---------------------------------------------------------------- 2 · interiores
am = busca('pipeline/realista/amoblar.py', 'interiores')
glbs = os.path.dirname(busca('glb/pedidos.json') or '/x/x')
ph_int = os.path.dirname(busca('ph/hdri', 'interiores') or '/x/x')
if am and os.path.exists(os.path.join(glbs, 'pedidos.json')):
    import json

    raiz = os.path.dirname(os.path.dirname(os.path.dirname(am)))
    shutil.copytree(raiz, '/kaggle/working/antesala-int')
    for hotel, unidad, plano in json.load(open(os.path.join(glbs, 'pedidos.json'))):
        nombre = os.path.basename(plano).replace('.svg', '')
        cmd = (
            f'GPU=1 HIPER=1 FOTOS=1 SIN_HORNEAR=1 PANO_RES=4096 PANO_WEB=2048 POLYHAVEN={ph_int} '
            f'{B} -b -P pipeline/realista/amoblar.py -- {glbs}/{hotel}-{unidad}.glb content/hotels/{hotel}/{plano} '
            f'{OUT}/interiores/fotos-{hotel}-{nombre} 512 1024'
        )
        trabajos.append((2, f'int-{hotel}-{unidad}', cmd, '/kaggle/working/antesala-int'))
else:
    print('sin interiores:', am, glbs, flush=True)

# ---------------------------------------------------------------- 3 · La Pradera
lotes = busca('pipeline/lotes/lotes.py', 'pradera')
ph_pr = os.path.dirname(busca('hdri', 'pradera') or '/x/x')
if lotes:
    raiz = os.path.dirname(os.path.dirname(os.path.dirname(lotes)))
    for v in ('h', 'v', 'd'):  # una copia por trabajo: cada uno escribe su json en content/
        shutil.copytree(raiz, f'/kaggle/working/antesala-pr-{v}')
    os.makedirs(f'{OUT}/pradera', exist_ok=True)
    for v in ('h', 'v'):
        cmd = (
            f'GPU=1 PH={ph_pr} REAL=1 BRUMA=0 PINOS=22000 {B} -b -P pipeline/lotes/lotes.py -- arriba-{v} '
            f'{OUT}/pradera/arriba-{v}.jpg 512 1800 && cp content/hotels/pradera/arriba-{v}.json {OUT}/pradera/ || true'
        )
        trabajos.append((3, f'pradera-arriba-{v}', cmd, f'/kaggle/working/antesala-pr-{v}'))
    cmd = f'GPU=1 PH={ph_pr} PINOS=22000 PASTO=7000 BRUMA=0.00015 {B} -b -P pipeline/lotes/lotes.py -- dentro {OUT}/pradera/dentro 96 4096'
    trabajos.append((3.5, 'pradera-dentro', cmd, '/kaggle/working/antesala-pr-d'))
else:
    print('sin La Pradera', flush=True)

trabajos.sort(key=lambda t: t[0])
print(len(trabajos), 'trabajos:', [t[1] for t in trabajos], flush=True)

# ---------------------------------------------------------------- la fila, con dos GPU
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
            with open(log, 'w') as f:
                p = subprocess.run(cmd, shell=True, cwd=cwd, stdout=f, stderr=subprocess.STDOUT,
                                   env={**os.environ, 'CUDA_VISIBLE_DEVICES': str(gpu)},
                                   timeout=max(60, LIMITE - (time.time() - T0)))
            estado = 'ok' if p.returncode == 0 else f'error {p.returncode}'
        except subprocess.TimeoutExpired:
            estado = 'cortado por el reloj'
        except Exception as e:  # nada detiene la corrida
            estado = f'falló: {e}'
        hechos.append((nombre, estado, time.time() - t))
        print(f'[{hora()}] GPU{gpu} {nombre}: {estado} en {(time.time() - t) / 60:.1f} min', flush=True)
        if estado != 'ok':
            sh(f'grep -E "Error|Traceback|error" {log} | tail -8')


hilos = [threading.Thread(target=obrero, args=(g,)) for g in (0, 1)]
for h in hilos:
    h.start()
for h in hilos:
    h.join()

print('\n== resumen', hora(), flush=True)
for nombre, estado, s in hechos:
    print(f'{nombre:40} {estado:24} {s / 60:6.1f} min', flush=True)
sh(f'du -sh {OUT}; find {OUT} -name "*.jpg" | wc -l')
for d in ['/kaggle/working/blender-5.2.4-linux-x64', DS] + glob.glob('/kaggle/working/antesala-*'):
    shutil.rmtree(d, ignore_errors=True)
print('total', hora(), flush=True)
