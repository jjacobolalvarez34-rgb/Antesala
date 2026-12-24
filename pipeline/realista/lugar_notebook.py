# Arma el cuaderno de Google Colab para las fotos y los 360° de un lugar de /e (2026-12-20, docs/COLEGIO.md).
# El cuaderno es liviano: baja la maqueta, el plano, los textos y lugar_fotos.py del repositorio (público) con wget.
# Antes los llevaba pegados adentro y la maqueta era una línea de 3 millones de letras: el editor de Colab se colgaba
# en la celda 3 (Jacobo, 2026-12-21). No hace falta Kaggle, claves ni subir nada.
#   node pipeline/realista/exportar-lugar.mjs colegio-demo      (la maqueta, desde producción)
#   cp .tmp/realista/<lugar>.glb pipeline/realista/modelos/      y subirla a main (git add del archivo)
#   python pipeline/realista/lugar_notebook.py colegio-demo     →  .tmp/trabajo/colab/<lugar>_fotos.ipynb
# La salida queda en Google Drive: Mi unidad / antesala-render / <lugar>, y un .zip para bajarla.
import json
import pathlib
import sys

RAIZ = pathlib.Path(__file__).resolve().parents[2]
LUGAR = sys.argv[1] if len(sys.argv) > 1 else 'colegio-demo'
MUESTRAS = 128
ANCHO = 4096

if not (RAIZ / f'pipeline/realista/modelos/{LUGAR}.glb').exists():
    sys.exit(f'Falta pipeline/realista/modelos/{LUGAR}.glb (cópiela de .tmp/realista y súbala a main)')
lugar = (RAIZ / f'content/espacios/{LUGAR}/lugar.json').read_text(encoding='utf-8')
# los edificios cerrados de un campus no llevan foto (lugar_fotos.py)
plano = json.loads((RAIZ / f'content/espacios/{LUGAR}/plano.json').read_text(encoding='utf-8'))
cerrados = {a['id'] for a in plano['ambientes'] if a.get('tipo') == 'edificio'}
zonas = [z['nombre'] for z in json.loads(lugar)['zonas'] if z['ambientes'][0] not in cerrados]
RAW = 'https://raw.githubusercontent.com/jjacobolalvarez34-rgb/Antesala/main'


def md(t):
    return {'cell_type': 'markdown', 'metadata': {}, 'source': t}


def code(t):
    return {'cell_type': 'code', 'metadata': {}, 'execution_count': None, 'outputs': [], 'source': t}


# v2 (2026-12-22): acabados nuevos; en otra carpeta, porque lo que ya está hecho se salta
V = '-v2' if LUGAR == 'colegio-demo' else ''
DRIVE = f'/content/drive/MyDrive/antesala-render/{LUGAR}{V}'
celdas = [
    md(
        f'# Antesala · fotos y 360° de {LUGAR}\n\n'
        f'Una foto apaisada, una vertical (para el celular) y un 360° por zona ({len(zonas)}: {", ".join(zonas)}), sacadas en Blender de la misma maqueta de la página.\n\n'
        'Antes de correr:\n'
        '1. **Entorno de ejecución → Cambiar tipo de entorno de ejecución → GPU T4.**\n'
        '2. **Entorno de ejecución → Ejecutar todas.** Acepte el permiso de Google Drive.\n\n'
        f'Todo queda en **Mi unidad / antesala-render / {LUGAR}{V}** y al final en un `.zip` en la misma carpeta.\n'
        'Si Colab se corta, vuelva a **Ejecutar todas**: sigue donde quedó. No necesita ninguna clave.'
    ),
    code(
        '# 1 · Google Drive (ahí queda todo)\n'
        'from google.colab import drive\n'
        "drive.mount('/content/drive')\n"
        f'!mkdir -p {DRIVE}\n'
        '!nvidia-smi --query-gpu=name,memory.total --format=csv'
    ),
    code(
        '# 2 · Blender 5.2 (de blender.org) y lo que necesita para correr sin pantalla\n'
        'import os\n'
        '!apt-get -qq update > /dev/null 2>&1; apt-get -qq install -y libxi6 libxkbcommon0 libsm6 libxrender1 libgl1 libxxf86vm1 libxfixes3 libegl1 > /dev/null 2>&1\n'
        "if not os.path.exists('/content/blender-5.2.4-linux-x64/blender'):\n"
        '    !cd /content && wget -q https://download.blender.org/release/Blender5.2/blender-5.2.4-linux-x64.tar.xz && tar xf blender-5.2.4-linux-x64.tar.xz && rm blender-5.2.4-linux-x64.tar.xz\n'
        '!/content/blender-5.2.4-linux-x64/blender --version | head -1'
    ),
    code(
        '# 3 · La maqueta, el plano, los textos y el programa de Blender (se bajan del repositorio de Antesala)\n'
        '!mkdir -p /content/lugar\n'
        f'!wget -q -O /content/lugar/maqueta.glb {RAW}/pipeline/realista/modelos/{LUGAR}.glb\n'
        f'!wget -q -O /content/lugar/plano.json {RAW}/content/espacios/{LUGAR}/plano.json\n'
        f'!wget -q -O /content/lugar/lugar.json {RAW}/content/espacios/{LUGAR}/lugar.json\n'
        f'!wget -q -O /content/lugar/lugar_fotos.py {RAW}/pipeline/realista/lugar_fotos.py\n'
        f'!wget -q -O /content/lugar/lugar_acabados.py {RAW}/pipeline/realista/lugar_acabados.py\n'
        '!ls -la /content/lugar'
    ),
    code(
        f'# 4 · Las fotos y los 360° ({MUESTRAS} muestras, 360° de {ANCHO} px). Se puede volver a correr: salta lo que ya está.\n'
        f'!POLYHAVEN=/content/polyhaven /content/blender-5.2.4-linux-x64/blender -b -P /content/lugar/lugar_fotos.py -- /content/lugar/maqueta.glb /content/lugar/plano.json /content/lugar/lugar.json {DRIVE} {MUESTRAS} {ANCHO} 2>&1 | grep --line-buffered -E "GPU|acabados|foto |foto-v |360 |listo|Error|error|line " \n'
        f'!ls -la {DRIVE}'
    ),
    code(
        '# 5 · Un vistazo y el .zip para bajar todo de una vez\n'
        'from IPython.display import Image, display\n'
        'import glob\n'
        f"for f in sorted(glob.glob('{DRIVE}/*-foto.jpg'))[:8]:\n"
        '    print(f); display(Image(f, width=640))\n'
        f'!cd {DRIVE} && zip -q -r ../{LUGAR}-fotos{V}.zip . && ls -la ../{LUGAR}-fotos{V}.zip'
    ),
]

nb = {
    'cells': celdas,
    'metadata': {'accelerator': 'GPU', 'colab': {'gpuType': 'T4', 'provenance': []}, 'kernelspec': {'display_name': 'Python 3', 'name': 'python3'}},
    'nbformat': 4,
    'nbformat_minor': 0,
}
out = RAIZ / f".tmp/trabajo/colab/{LUGAR}_fotos{V.replace('-', '_')}.ipynb"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(nb, ensure_ascii=False), encoding='utf-8')
print(out, out.stat().st_size // 1024, 'KB')
