# Arma el cuaderno de Google Colab para las fotos y los 360° de un lugar de /e (2026-12-20, docs/COLEGIO.md).
# Lleva todo adentro (la maqueta GLB, el plano, los textos y lugar_fotos.py): no hace falta Kaggle ni subir nada.
#   node pipeline/realista/exportar-lugar.mjs colegio-demo      (la maqueta, desde producción)
#   python pipeline/realista/lugar_notebook.py colegio-demo     →  .tmp/trabajo/colab/<lugar>_fotos.ipynb
# La salida queda en Google Drive: Mi unidad / antesala-render / <lugar>, y un .zip para bajarla.
import base64
import json
import pathlib
import sys

RAIZ = pathlib.Path(__file__).resolve().parents[2]
LUGAR = sys.argv[1] if len(sys.argv) > 1 else 'colegio-demo'
MUESTRAS = 128
ANCHO = 4096

glb = base64.b64encode((RAIZ / f'.tmp/realista/{LUGAR}.glb').read_bytes()).decode()
plano = (RAIZ / f'content/espacios/{LUGAR}/plano.json').read_text(encoding='utf-8')
lugar = (RAIZ / f'content/espacios/{LUGAR}/lugar.json').read_text(encoding='utf-8')
script = (RAIZ / 'pipeline/realista/lugar_fotos.py').read_text(encoding='utf-8')
zonas = [z['nombre'] for z in json.loads(lugar)['zonas']]


def md(t):
    return {'cell_type': 'markdown', 'metadata': {}, 'source': t}


def code(t):
    return {'cell_type': 'code', 'metadata': {}, 'execution_count': None, 'outputs': [], 'source': t}


DRIVE = f'/content/drive/MyDrive/antesala-render/{LUGAR}'
celdas = [
    md(
        f'# Antesala · fotos y 360° de {LUGAR}\n\n'
        f'Una foto y un 360° por zona ({len(zonas)}: {", ".join(zonas)}), sacadas en Blender de la misma maqueta de la página.\n\n'
        'Antes de correr:\n'
        '1. **Entorno de ejecución → Cambiar tipo de entorno de ejecución → GPU T4.**\n'
        '2. **Entorno de ejecución → Ejecutar todas.** Acepte el permiso de Google Drive.\n\n'
        f'Todo queda en **Mi unidad / antesala-render / {LUGAR}** y al final en un `.zip` en la misma carpeta.\n'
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
        '# 3 · La maqueta, el plano y los textos (van dentro de este cuaderno)\n'
        'import base64, pathlib\n'
        "d = pathlib.Path('/content/lugar'); d.mkdir(exist_ok=True)\n"
        f"(d / 'maqueta.glb').write_bytes(base64.b64decode('{glb}'))\n"
        f"(d / 'plano.json').write_text({plano!r}, encoding='utf-8')\n"
        f"(d / 'lugar.json').write_text({lugar!r}, encoding='utf-8')\n"
        "print('maqueta:', (d / 'maqueta.glb').stat().st_size // 1024, 'KB')"
    ),
    code('%%writefile /content/lugar/lugar_fotos.py\n' + script),
    code(
        f'# 4 · Las fotos y los 360° ({MUESTRAS} muestras, 360° de {ANCHO} px). Se puede volver a correr: salta lo que ya está.\n'
        f'!/content/blender-5.2.4-linux-x64/blender -b -P /content/lugar/lugar_fotos.py -- /content/lugar/maqueta.glb /content/lugar/plano.json /content/lugar/lugar.json {DRIVE} {MUESTRAS} {ANCHO} 2>&1 | grep -E "GPU|foto |360 |listo|Error|error" \n'
        f'!ls -la {DRIVE}'
    ),
    code(
        '# 5 · Un vistazo y el .zip para bajar todo de una vez\n'
        'from IPython.display import Image, display\n'
        'import glob\n'
        f"for f in sorted(glob.glob('{DRIVE}/*-foto.jpg'))[:8]:\n"
        '    print(f); display(Image(f, width=640))\n'
        f'!cd {DRIVE} && zip -q -r ../{LUGAR}-fotos.zip . && ls -la ../{LUGAR}-fotos.zip'
    ),
]

nb = {
    'cells': celdas,
    'metadata': {'accelerator': 'GPU', 'colab': {'gpuType': 'T4', 'provenance': []}, 'kernelspec': {'display_name': 'Python 3', 'name': 'python3'}},
    'nbformat': 4,
    'nbformat_minor': 0,
}
out = RAIZ / f'.tmp/trabajo/colab/{LUGAR}_fotos.ipynb'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(nb, ensure_ascii=False), encoding='utf-8')
print(out, out.stat().st_size // 1024, 'KB')
