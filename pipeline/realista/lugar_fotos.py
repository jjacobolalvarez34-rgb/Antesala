"""
Una foto y un 360° por zona de un lugar de /e (2026-12-20, docs/COLEGIO.md), en Blender Cycles, desde la
maqueta del visor exportada a GLB (pipeline/realista/exportar-lugar.mjs): las fotos coinciden con la maqueta
(regla 9) porque son el mismo 3D. Agrega lo que la maqueta no tiene por ser vista desde arriba: techos en los
espacios cerrados, una luz de techo en cada uno, cielo con sol y un terreno alrededor.

Uso:  blender -b -P lugar_fotos.py -- <maqueta.glb> <plano.json> <lugar.json> <salida/> [muestras] [ancho 360]
      PRUEBA=1: cuadros chicos y pocas muestras, para revisar cámaras en un computador sin GPU.
      ZONAS=biblioteca,comedor: solo esas.
Sale: <salida>/<zona>-foto.jpg (1600 × 1000), <zona>-360.jpg (ancho × ancho/2) y fotos.json.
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
SOLO = [z for z in os.environ.get('ZONAS', '').split(',') if z]
if PRUEBA:
    MUESTRAS, ANCHO = 8, 1024

plano = json.load(open(PLANO, encoding='utf-8'))
lugar = json.load(open(LUGAR, encoding='utf-8'))
os.makedirs(SALIDA, exist_ok=True)
ALTO = plano.get('alto', 260) / 100

# los espacios al aire libre (o con su propia cubierta en la maqueta) no llevan techo
ABIERTOS = {'huerta', 'patio', 'voleibol', 'microfutbol'}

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


def material(nombre, color, rugosidad=0.9, emision=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rugosidad
    if emision:
        b.inputs['Emission Color'].default_value = (*color, 1)
        b.inputs['Emission Strength'].default_value = emision
    return m


def losa(nombre, pts, z, mat):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([P(x, y, z) for x, y in pts], [], [list(range(len(pts)))])
    ob = bpy.data.objects.new(nombre, me)
    ob.data.materials.append(mat)
    sc.collection.objects.link(ob)
    return ob


# terreno alrededor del lote
techo = material('techo', (0.93, 0.92, 0.89), 0.95)
terreno = material('terreno', (0.30, 0.36, 0.24), 1.0)
m = 20000
losa('terreno', [(X0 - m, Y0 - m), (X1 + m, Y0 - m), (X1 + m, Y1 + m), (X0 - m, Y1 + m)], -0.03, terreno)

# techos y una luz de techo en cada espacio cerrado
for a in plano['ambientes']:
    if a.get('tipo') in ABIERTOS or a.get('cubierta'):
        continue
    losa(f"techo-{a['id']}", a['puntos'], ALTO, techo)
    x0, y0, x1, y1 = caja(a)
    w, h = (x1 - x0) / 100, (y1 - y0) / 100
    d = bpy.data.lights.new(f"luz-{a['id']}", 'AREA')
    d.shape = 'RECTANGLE'
    d.size, d.size_y = w * 0.7, h * 0.7
    d.energy = 5 * w * h
    d.color = (1.0, 0.95, 0.88)
    ob = bpy.data.objects.new(d.name, d)
    ob.location = P((x0 + x1) / 2, (y0 + y1) / 2, ALTO - 0.03)
    sc.collection.objects.link(ob)

# cielo con sol (de mañana, desde el oriente) y un sol nítido para las sombras
mundo = bpy.data.worlds.new('cielo')
sc.world = mundo
mundo.use_nodes = True
nt = mundo.node_tree
cielo = nt.nodes.new('ShaderNodeTexSky')
try:
    cielo.sky_type = 'NISHITA'
    cielo.sun_elevation = math.radians(38)
    cielo.sun_rotation = math.radians(115)
    cielo.sun_intensity = 0.35
except Exception as e:  # otro tipo de cielo en otra versión de Blender
    print('cielo:', e)
nt.links.new(cielo.outputs['Color'], nt.nodes['Background'].inputs['Color'])
nt.nodes['Background'].inputs['Strength'].default_value = 0.6
sol = bpy.data.lights.new('sol', 'SUN')
sol.energy = 3.2
sol.angle = math.radians(1.5)
sol.color = (1.0, 0.96, 0.9)
so = bpy.data.objects.new('sol', sol)
so.rotation_euler = (math.radians(52), 0, math.radians(115))
sc.collection.objects.link(so)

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
    sc.view_settings.exposure = -0.6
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
    alto = 1.6
    f = a.get('frente')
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
    desde, hacia, f = puntos(a)
    x0, y0, x1, y1 = caja(a)

    # la foto: gran angular a la altura de los ojos
    foto = os.path.join(SALIDA, f"{z['id']}-foto.jpg")
    if not os.path.exists(foto):
        cam_d.type = 'PERSP'
        cam_d.lens = 16
        cam_d.sensor_width = 36
        cam_d.clip_start = 0.05
        cam_d.shift_y = 0.04
        mirar(desde, hacia)
        sc.render.resolution_x, sc.render.resolution_y = (640, 400) if PRUEBA else (1600, 1000)
        sc.render.filepath = foto
        bpy.ops.render.render(write_still=True)
        print('foto', z['id'], flush=True)

    # el 360°: a 1,5 m; en un salón, delante de los pupitres
    pano = os.path.join(SALIDA, f"{z['id']}-360.jpg")
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    adelante = {'o': (x0 + 170, my), 'e': (x1 - 170, my), 'n': (mx, y0 + 170), 's': (mx, y1 - 170)}
    centro = P(*adelante.get(f, (mx, my)), 1.5)
    if not os.path.exists(pano):
        cam_d.type = 'PANO'
        cam_d.shift_y = 0
        try:
            cam_d.panorama_type = 'EQUIRECTANGULAR'
        except Exception:
            cam_d.cycles.panorama_type = 'EQUIRECTANGULAR'
        cam.location = centro
        # el centro del 360° mira hacia el salón (de espaldas al tablero, que queda detrás, a la vista al girar)
        cam.rotation_euler = (math.pi / 2, 0, RUMBO[f] + (math.pi if f else 0))
        sc.render.resolution_x, sc.render.resolution_y = ANCHO, ANCHO // 2
        sc.render.filepath = pano
        bpy.ops.render.render(write_still=True)
        print('360', z['id'], flush=True)

    info[z['id']] = {'ambiente': a['id'], 'foto': os.path.basename(foto), 'pano': os.path.basename(pano), 'rumbo': f}
    json.dump(info, open(info_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

print('listo', len(info), 'zonas', flush=True)
