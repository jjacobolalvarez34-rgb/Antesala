# Arma el notebook de Google Colab con render_todo.py adentro (2026-12-12: Kaggle dejó la cuenta en cola).
#   python pipeline/realista/colab_notebook.py  →  .tmp/trabajo/colab/antesala_render.ipynb
# El token de Kaggle NO va en el notebook: se pone en los "Secretos" de Colab con el nombre KAGGLE_API_TOKEN.
import json
import os
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parents[2]
script = (RAIZ / 'pipeline/realista/render_todo.py').read_text(encoding='utf-8')
# el exterior.py del repo va adentro: así Colab usa la versión más nueva aunque el dataset de Kaggle sea viejo
exterior = (RAIZ / 'pipeline/realista/exterior.py').read_text(encoding='utf-8')


def md(t):
    return {'cell_type': 'markdown', 'metadata': {}, 'source': t}


def code(t):
    return {'cell_type': 'code', 'metadata': {}, 'execution_count': None, 'outputs': [], 'source': t}


# PASTO y RADIO por variable de entorno: la versión liviana, si Colab se queda sin RAM (error 137)
PASTO = os.environ.get('PASTO', '1.5')
RADIO = os.environ.get('RADIO', '160')
NOMBRE = os.environ.get('NOMBRE', 'antesala_render')
SALTAR = os.environ.get('SALTAR', '')

celdas = [
    md(
        '# Antesala · renders en Colab\n\n'
        'Antes de correr:\n'
        '1. **Entorno de ejecución → Cambiar tipo de entorno de ejecución → GPU T4.**\n'
        '2. **Secretos** (la llave a la izquierda) → agregar `KAGGLE_API_TOKEN` con el token de Kaggle y activar "Acceso al notebook".\n'
        '3. **Entorno de ejecución → Ejecutar todas.** Acepte el permiso de Google Drive.\n\n'
        'Todo se guarda en **Mi unidad / antesala-render**. Si Colab se corta, vuelva a **Ejecutar todas**: sigue donde quedó.\n'
        'Deje la pestaña abierta y el computador sin suspender.'
    ),
    code(
        '# 1 · Google Drive (ahí queda todo lo que se renderiza)\n'
        'from google.colab import drive\n'
        "drive.mount('/content/drive')\n"
        "!mkdir -p /content/drive/MyDrive/antesala-render/out\n"
        '!nvidia-smi --query-gpu=name,memory.total --format=csv'
    ),
    code(
        '# 2 · Los datos, desde los datasets de Kaggle (descargar sí funciona aunque los kernels estén en cola)\n'
        'import os\n'
        'from google.colab import userdata\n'
        "os.environ['KAGGLE_API_TOKEN'] = userdata.get('KAGGLE_API_TOKEN')\n"
        '!pip -q install -U kaggle\n'
        "for d in ('antesala-exteriores', 'antesala-interiores', 'antesala-pradera'):\n"
        "    if not os.path.exists(f'/content/entrada/{d}'):\n"
        "        !kaggle datasets download -d jacobolopez34/{d} -p /content/entrada/{d} --unzip -q\n"
        '!du -sh /content/entrada/*'
    ),
    code('%%writefile /content/render_todo.py\n' + script),
    code('%%writefile /content/exterior.py\n' + exterior),
    code(
        '# 3 · La corrida: una GPU, la salida en Drive. Se puede volver a correr: salta lo que ya está.\n'
        '!ENTRADA=/content/entrada TRABAJO=/content/trabajo SALIDA=/content/drive/MyDrive/antesala-render/out '
        f'SALTAR={SALTAR} GPUS=0 HORAS=12 PASTO={PASTO} RADIO={RADIO} EXTERIOR=/content/exterior.py python -u /content/render_todo.py 2>&1 | tee -a /content/drive/MyDrive/antesala-render/corrida.txt'
    ),
    code(
        '# 4 · Avisar a Claude: sube la salida al dataset privado jacobolopez34/antesala-salida de Kaggle.\n'
        '# Claude lo revisa desde el PC y lo descarga apenas aparece. Se puede volver a correr (crea una versión nueva).\n'
        'import json, os, shutil, subprocess\n'
        'os.makedirs("/content/subir", exist_ok=True)\n'
        'shutil.make_archive("/content/subir/salida", "zip", "/content/drive/MyDrive/antesala-render/out")\n'
        'json.dump({"title": "antesala-salida", "id": "jacobolopez34/antesala-salida", "licenses": [{"name": "other"}]},\n'
        '          open("/content/subir/dataset-metadata.json", "w"))\n'
        'r = subprocess.run("kaggle datasets version -p /content/subir -m listo -q", shell=True)\n'
        'if r.returncode != 0:\n'
        '    subprocess.run("kaggle datasets create -p /content/subir -q", shell=True)\n'
        'print("SUBIDO: avísele a Claude")'
    ),
]

nb = {
    'nbformat': 4,
    'nbformat_minor': 0,
    'metadata': {
        'colab': {'provenance': [], 'gpuType': 'T4', 'name': f'{NOMBRE}.ipynb'},
        'kernelspec': {'name': 'python3', 'display_name': 'Python 3'},
        'accelerator': 'GPU',
    },
    'cells': celdas,
}
sal = RAIZ / f'.tmp/trabajo/colab/{NOMBRE}.ipynb'
sal.parent.mkdir(parents=True, exist_ok=True)
sal.write_text(json.dumps(nb, ensure_ascii=False, indent=1), encoding='utf-8')
print(sal)
