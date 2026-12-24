"""
Una foto y un 360° por zona de un lugar de /e (2026-12-20, docs/COLEGIO.md), en Blender Cycles, desde la
maqueta del visor exportada a GLB (pipeline/realista/exportar-lugar.mjs): las fotos coinciden con la maqueta
(regla 9) porque son el mismo 3D. Lo que la maqueta no tiene por ser vista desde arriba (cielo raso, texturas,
libros, carteleras, matas, árboles con hojas, cielo real) lo pone lugar_acabados.py.

Uso:  blender -b -P lugar_fotos.py -- <maqueta.glb> <plano.json> <lugar.json> <salida/> [muestras] [ancho 360]
      PRUEBA=1: cuadros chicos y pocas muestras, para revisar cámaras en un computador sin GPU.
      MUESTRAS=24 con PRUEBA=1: menos grano (así salió la imagen de la puerta de la portada).
      ZONAS=biblioteca,comedor: solo esas.
Sale: <salida>/<zona>-foto.jpg (1600 × 1000), <zona>-foto-v.jpg (1000 × 1500, para el celular),
<zona>-360.jpg (ancho × ancho/2) y fotos.json. SOLO=foto, foto-v o 360 saca solo esas.
Se puede volver a correr: salta lo que ya está.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
GLB, PLANO, LUGAR, SALIDA = argv[:4]
SALIDA = os.path.abspath(SALIDA)  # Blender guarda las rutas relativas desde la raíz del disco
MUESTRAS = int(argv[4]) if len(argv) > 4 else 96
ANCHO = int(argv[5]) if len(argv) > 5 else 4096
PRUEBA = os.environ.get('PRUEBA') == '1'
TIPOS = [t for t in os.environ.get('SOLO', 'foto,foto-v,360').split(',') if t]
SOLO = [z for z in os.environ.get('ZONAS', '').split(',') if z]
if PRUEBA:
    MUESTRAS, ANCHO = int(os.environ.get('MUESTRAS', 8)), 1024

plano = json.load(open(PLANO, encoding='utf-8'))
lugar = json.load(open(LUGAR, encoding='utf-8'))
os.makedirs(SALIDA, exist_ok=True)
ALTO = plano.get('alto', 260) / 100

# los espacios al aire libre (o con su propia cubierta en la maqueta) no llevan techo
ABIERTOS = {'huerta', 'patio', 'voleibol', 'microfutbol', 'campus', 'prado', 'edificio'}

# ---------- coordenadas: las mismas del visor (Maqueta3D: x = (x_cm − cx)/100, z = (y_cm − cy)/100) ----------
X0 = min(w['x'] for w in plano['paredes'])
X1 = max(w['x'] + w['w'] for w in plano['paredes'])
Y0 = min(w['y'] for w in plano['paredes'])
Y1 = max(w['y'] + w['h'] for w in plano['paredes'])
CX, CY = (X0 + X1) / 2, (Y0 + Y1) / 2


def P(x, y, z=0.0):
    """Un punto del plano (cm) en Blender: el GLB (Y arriba) entra con -Z de three como +Y."""
    return Vector(((x - CX) / 100, -(y - CY) / 100, z))


def caja(a):
    xs = [q[0] for q in a['puntos']]
    ys = [q[1] for q in a['puntos']]
    return min(xs), min(ys), max(xs), max(ys)


# ---------- la escena ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
for o in list(bpy.data.objects):
    if o.type in ('LIGHT', 'CAMERA'):
        bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene


# materiales, cielo raso, muebles con detalle, matas, árboles, terreno, cielo y sol (lugar_acabados.py)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lugar_acabados  # noqa: E402

lugar_acabados.aplicar(plano, lugar, P, caja, ALTO, ABIERTOS)

# ---------- render ----------
sc.render.engine = 'CYCLES'
cy = sc.cycles
cy.samples = MUESTRAS
cy.use_denoising = True
# el limpiador de ruido en la CPU: en Colab el de OptiX falla a veces y tumba el cuadro (render_todo.py)
try:
    cy.denoiser = 'OPENIMAGEDENOISE'
    cy.denoising_use_gpu = False
except Exception as e:
    print('denoiser:', e)
cy.max_bounces = 6
cy.transparent_max_bounces = 12
try:
    pref = bpy.context.preferences.addons['cycles'].preferences
    for tipo in ('OPTIX', 'CUDA'):
        try:
            pref.compute_device_type = tipo
            pref.get_devices()
            if any(d.type == tipo for d in pref.devices):
                for d in pref.devices:
                    d.use = d.type == tipo
                cy.device = 'GPU'
                print('GPU:', tipo, flush=True)
                break
        except Exception:
            continue
except Exception as e:
    print('sin GPU:', e)
try:
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = 0.2
except Exception as e:
    print('color:', e)
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 88

cam_d = bpy.data.cameras.new('cam')
cam = bpy.data.objects.new('cam', cam_d)
sc.collection.objects.link(cam)
sc.camera = cam


def mirar(desde, hacia):
    cam.location = desde
    cam.rotation_euler = (hacia - desde).to_track_quat('-Z', 'Y').to_euler()


def puntos(a):
    """Dónde va la cámara de la foto y hacia dónde mira, y el rumbo del 360°.
    Con tablero (frente), desde el fondo hacia el tablero; si no, desde una esquina hacia el centro."""
    x0, y0, x1, y1 = caja(a)
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    abierto = a.get('tipo') in ABIERTOS
    dentro = 160 if abierto else 70
    alto = 1.5
    f = a.get('frente')
    # la cámara escrita en el plano manda (metros del plano y de alto)
    c = a.get('camara')
    if c:
        d, h = c['desde'], c['hacia']
        return P(d[0] * 100, d[1] * 100, d[2]), P(h[0] * 100, h[1] * 100, h[2]), c.get('rumbo')
    # desde la esquina del fondo, del lado contrario al tablero, mirando al centro del tablero: se ve el
    # salón con profundidad, el tablero y las ventanas de un lado
    if f == 'o':
        return P(x1 - dentro, y1 - dentro, alto), P(x0, my - (y1 - y0) * 0.15, 1.2), 'o'
    if f == 'e':
        return P(x0 + dentro, y0 + dentro, alto), P(x1, my + (y1 - y0) * 0.15, 1.2), 'e'
    if f == 'n':
        return P(x0 + dentro, y1 - dentro, alto), P(mx + (x1 - x0) * 0.15, y0, 1.2), 'n'
    if f == 's':
        return P(x1 - dentro, y0 + dentro, alto), P(mx - (x1 - x0) * 0.15, y1, 1.2), 's'
    return P(x1 - dentro, y1 - dentro, alto), P(mx, my, 1.0), None


RUMBO = {'o': math.pi / 2, 'e': -math.pi / 2, 'n': 0.0, 's': math.pi, None: 0.0}
porId = {a['id']: a for a in plano['ambientes']}
info_p = os.path.join(SALIDA, 'fotos.json')
info = json.load(open(info_p, encoding='utf-8')) if os.path.exists(info_p) else {}

for z in lugar['zonas']:
    if SOLO and z['id'] not in SOLO:
        continue
    a = porId[z['ambientes'][0]]
    if a.get('tipo') == 'edificio':
        continue  # un edificio cerrado solo se ve en la maqueta
    desde, hacia, f = puntos(a)
    x0, y0, x1, y1 = caja(a)

    # la foto a la altura de los ojos: apaisada y, para el celular, vertical. Miran un poco hacia abajo, a los
    # muebles: antes media foto era techo
    foto = os.path.join(SALIDA, f"{z['id']}-foto.jpg")
    for clave, archivo, tam, lente in (
        ('foto', foto, (960, 600) if PRUEBA and MUESTRAS > 8 else (640, 400) if PRUEBA else (1600, 1000), 18),
        ('foto-v', os.path.join(SALIDA, f"{z['id']}-foto-v.jpg"), (600, 900) if PRUEBA and MUESTRAS > 8 else (320, 480) if PRUEBA else (1000, 1500), 20),
    ):
        if clave not in TIPOS or os.path.exists(archivo):
            continue
        cam_d.type = 'PERSP'
        cam_d.lens = lente
        cam_d.sensor_width = 36
        cam_d.clip_start = 0.05
        cam_d.shift_y = -0.05
        mirar(desde, hacia)
        sc.render.resolution_x, sc.render.resolution_y = tam
        sc.render.filepath = archivo
        bpy.ops.render.render(write_still=True)
        print(clave, z['id'], flush=True)

    # el 360°: a 1,5 m; en un salón, delante de los pupitres
    pano = os.path.join(SALIDA, f"{z['id']}-360.jpg")
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    adelante = {'o': (x0 + 170, my), 'e': (x1 - 170, my), 'n': (mx, y0 + 170), 's': (mx, y1 - 170)}
    # en una cancha, a un lado del centro: en la mitad, una columna quedaba pegada a la cámara
    medio = (mx - (x1 - x0) * 0.17, my + (y1 - y0) * 0.12) if a.get('tipo') in ABIERTOS else (mx, my)
    centro = P(*adelante.get(f, medio), 1.5)
    if a.get('camara'):
        centro = P(a['camara']['pano'][0] * 100, a['camara']['pano'][1] * 100, 1.55)
    if '360' in TIPOS and not os.path.exists(pano):
        cam_d.type = 'PANO'
        cam_d.shift_y = 0
        try:
            cam_d.panorama_type = 'EQUIRECTANGULAR'
        except Exception:
            cam_d.cycles.panorama_type = 'EQUIRECTANGULAR'
        cam.location = centro
        # el centro del 360° mira hacia el salón (de espaldas al tablero, que queda detrás, a la vista al girar)
        # con la cámara escrita en el plano, el centro mira hacia su rumbo
        cam.rotation_euler = (math.pi / 2, 0, RUMBO[f] + (math.pi if f and not a.get('camara') else 0))
        sc.render.resolution_x, sc.render.resolution_y = ANCHO, ANCHO // 2
        sc.render.filepath = pano
        bpy.ops.render.render(write_still=True)
        print('360', z['id'], flush=True)

    info[z['id']] = {'ambiente': a['id'], 'foto': os.path.basename(foto), 'pano': os.path.basename(pano), 'rumbo': f}
    json.dump(info, open(info_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

print('listo', len(info), 'zonas', flush=True)
