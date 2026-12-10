"""
La Pradera · lotes campestres en Sopó (proyecto ficticio, 2026-12-09): la escena de Blender sale del
mismo content/hotels/pradera/lotes.json que la página, así los lotes del render y los de la página
coinciden exactos (regla 9). Texturas, árboles y cielo CC0 de Poly Haven (pipeline/lotes/bajar.py).

    blender -b -P pipeline/lotes/lotes.py -- aereo <salida.jpg> [muestras] [ancho]

Además de la imagen escribe content/hotels/pradera/aereo.json: dónde cae cada lote en la imagen
(píxeles), para dibujar los polígonos encima sin ajustar a mano.
Plano: metros, x al oriente, y al sur. Blender: X = x - 240, Y = 160 - y (norte = +Y), Z arriba.
"""
import json
import math
import os
import random
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index('--') + 1:]
VISTA = argv[0]
OUT = os.path.abspath(argv[1])
SAMPLES = int(argv[2]) if len(argv) > 2 else 64
ANCHO = int(argv[3]) if len(argv) > 3 else 3000
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = json.load(open(os.path.join(ROOT, 'content/hotels/pradera/lotes.json'), encoding='utf8'))
# PH: carpeta de los assets de Poly Haven (en Kaggle es otra); GPU=1: renderiza con la tarjeta (OptiX o CUDA)
PH = os.environ.get('PH', 'D:/Herramientas/assets-polyhaven')
TEX = f'{PH}/tex'
MOD = f'{PH}/mod'
random.seed(4)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
if os.environ.get('GPU') == '1':
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for tipo in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = tipo
        except TypeError:
            continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == tipo]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == tipo
            sc.cycles.device = 'GPU'
            print(f'GPU: {tipo} · ' + ', '.join(d.name for d in gpus))
            break
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'


def P(x, y, z=0.0):
    return Vector((x - 240.0, 160.0 - y, z))


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ------------------------------------------------------------------ materiales
def _img(nt, carpeta, nombre, color, vec):
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(f'{TEX}/{carpeta}/{nombre}.jpg', check_existing=True)
    if not color:
        t.image.colorspace_settings.name = 'Non-Color'
    nt.links.new(vec, t.inputs['Vector'])
    return t


def textura(name, carpeta, metros, tinte=None, mezcla=0.0, variacion=0.0, rough=None):
    """Textura CC0 proyectada desde arriba en metros del mundo. `variacion` mancha el color a gran
    escala (pasto más seco o más verde) para que no se note la repetición desde el aire."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / metros,) * 3
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    # dos escalas mezcladas con ruido: rompe la repetición
    mp2 = nt.nodes.new('ShaderNodeMapping')
    mp2.inputs['Scale'].default_value = (1 / (metros * 2.7),) * 3
    mp2.inputs['Rotation'].default_value[2] = 0.7
    nt.links.new(geo.outputs['Position'], mp2.inputs['Vector'])
    d1 = _img(nt, carpeta, 'diff', True, mp.outputs['Vector'])
    d2 = _img(nt, carpeta, 'diff', True, mp2.outputs['Vector'])
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 0.02
    nt.links.new(geo.outputs['Position'], nz.inputs['Vector'])
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    nt.links.new(nz.outputs['Fac'], mx.inputs['Factor'])
    nt.links.new(d1.outputs['Color'], mx.inputs['A'])
    nt.links.new(d2.outputs['Color'], mx.inputs['B'])
    col = mx.outputs['Result']
    if tinte:
        t = nt.nodes.new('ShaderNodeMix')
        t.data_type = 'RGBA'
        t.blend_type = 'MULTIPLY' if mezcla < 0 else 'MIX'
        t.inputs['Factor'].default_value = abs(mezcla)
        nt.links.new(col, t.inputs['A'])
        t.inputs['B'].default_value = (*srgb(tinte), 1)
        col = t.outputs['Result']
    if variacion:
        n2 = nt.nodes.new('ShaderNodeTexNoise')
        n2.inputs['Scale'].default_value = 0.006
        n2.inputs['Detail'].default_value = 4
        nt.links.new(geo.outputs['Position'], n2.inputs['Vector'])
        hs = nt.nodes.new('ShaderNodeHueSaturation')
        mr = nt.nodes.new('ShaderNodeMapRange')
        mr.inputs['To Min'].default_value = 1 - variacion
        mr.inputs['To Max'].default_value = 1 + variacion
        nt.links.new(n2.outputs['Fac'], mr.inputs['Value'])
        nt.links.new(mr.outputs['Result'], hs.inputs['Value'])
        nt.links.new(mr.outputs['Result'], hs.inputs['Saturation'])
        nt.links.new(col, hs.inputs['Color'])
        col = hs.outputs['Color']
    nt.links.new(col, b.inputs['Base Color'])
    if os.path.exists(f'{TEX}/{carpeta}/rough.jpg') and rough is None:
        nt.links.new(_img(nt, carpeta, 'rough', False, mp.outputs['Vector']).outputs['Color'], b.inputs['Roughness'])
    else:
        b.inputs['Roughness'].default_value = rough or 0.9
    if os.path.exists(f'{TEX}/{carpeta}/nor.jpg'):
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(_img(nt, carpeta, 'nor', False, mp.outputs['Vector']).outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m


def mat(name, hexc, rough=0.6, metal=0.0, transm=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(hexc), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = transm
    b.inputs['IOR'].default_value = ior
    return m


# REAL=1 (Jacobo, 2026-12-10: "desde arriba se ve de juguete"): menos tinte plano y más manchas de color en
# el pasto, cercas vivas al fondo de los lotes, más árboles en la zona verde y orilla del lago con matas.
REAL = os.environ.get('REAL') == '1'
M = {
    'potrero': textura('potrero', 'aerial_grass_rock', 9.0, '#55802e', 0.32, 0.38) if REAL else textura('potrero', 'aerial_grass_rock', 9.0, '#6f9440', 0.45, 0.3),
    'monte': textura('monte', 'aerial_grass_rock', 12.0, '#5c7f36', 0.5, 0.3),
    'lote': textura('lote', 'aerial_grass_rock', 6.0, '#5f8c34', 0.34, 0.25) if REAL else textura('lote', 'leafy_grass', 3.2, '#5f9a2e', 0.5, 0.1),
    'comun': textura('comun', 'aerial_grass_rock', 8.0, '#527f2c', 0.34, 0.32) if REAL else textura('comun', 'leafy_grass', 3.2, '#4f8a2a', 0.45, 0.12),
    'bosque': textura('bosque', 'forest_ground_04', 5.0, '#2f4226', 0.55, 0.15),
    'grava': textura('grava', 'gravel_road', 4.0, '#a7a395', 0.45),
    'tierra': textura('tierra', 'forest_ground_04', 2.0, '#8a6a48', 0.3),
    'madera': textura('madera', 'weathered_planks', 3.0, '#7a5a3e', 0.35),
    'muro': textura('muro', 'castle_brick_02_white', 3.0, '#efe9df', 0.4),
    'cerca': mat('cerca', '#f1eee6', 0.7),
    'techo': mat('techo', '#3c3f40', 0.55),
    'agua': mat('agua', '#22393a', 0.03, transm=0.0),
    'piscina': mat('piscina', '#3aa7c4', 0.05),
    'vidrio': mat('vidrio', '#9fb4bb', 0.05, metal=0.6),
    # la casa de ejemplo de cada lote (modo dentro)
    'concreto': mat('concreto', '#b7b2a8', 0.8),
    'vidrio_casa': mat('vidrio_casa', '#26302f', 0.04, metal=0.35),
    'perfil': mat('perfil', '#1c1d1e', 0.5, metal=0.5),
    'madera_oscura': mat('madera_oscura', '#4a3527', 0.5),
}


# ------------------------------------------------------------------ geometría
def malla(nombre, verts, caras, m):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(verts, [], caras)
    me.update()
    o = bpy.data.objects.new(nombre, me)
    o.data.materials.append(m)
    sc.collection.objects.link(o)
    return o


def poligono(nombre, pts, z, m):
    return malla(nombre, [P(x, y, z) for x, y in pts], [list(range(len(pts)))], m)


def franja(nombre, pts, ancho, z, m):
    """Una vía o un sendero: franja de `ancho` metros a lo largo de la polilínea."""
    verts, caras = [], []
    for i, (x, y) in enumerate(pts):
        a = Vector(pts[max(i - 1, 0)])
        b = Vector(pts[min(i + 1, len(pts) - 1)])
        d = (b - a).normalized()
        n = Vector((-d.y, d.x)) * ancho / 2
        verts += [P(x + n.x, y + n.y, z), P(x - n.x, y - n.y, z)]
        if i:
            k = 2 * i
            caras.append([k - 2, k - 1, k + 1, k])
    return malla(nombre, verts, caras, m)


def disco(nombre, cx, cy, r, z, m):
    pts = [(cx + r * math.cos(a / 24 * math.tau), cy + r * math.sin(a / 24 * math.tau)) for a in range(24)]
    return poligono(nombre, pts, z, m)


_cubo = None


def caja(m, x0, y0, z0, x1, y1, z1, rz=0.0):
    """Caja en coordenadas de Blender."""
    global _cubo
    if _cubo is None:
        bpy.ops.mesh.primitive_cube_add(size=1)
        o = bpy.context.active_object
        _cubo = o.data
        _cubo.materials.append(None)
        bpy.data.objects.remove(o, do_unlink=True)
    o = bpy.data.objects.new('caja', _cubo)
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    o.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    o.rotation_euler = (0, 0, rz)
    sc.collection.objects.link(o)
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = m
    return o


_modelos = {}


def modelo(nombre, loc, rz=0.0, s=1.0):
    if not os.path.exists(f'{MOD}/{nombre}/{nombre}.gltf'):
        return None
    if nombre not in _modelos:
        antes = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=f'{MOD}/{nombre}/{nombre}.gltf')
        col = bpy.data.collections.new(f'mod-{nombre}')
        for o in set(bpy.data.objects) - antes:
            for c in list(o.users_collection):
                c.objects.unlink(o)
            col.objects.link(o)
        _modelos[nombre] = col
        zs = [(o.matrix_world @ Vector(c)).z for o in col.objects if o.type == 'MESH' for c in o.bound_box]
        print(f'modelo {nombre}: alto {max(zs) - min(zs):.1f} m' if zs else f'modelo {nombre}: sin malla')
    e = bpy.data.objects.new(nombre, None)
    e.instance_type = 'COLLECTION'
    e.instance_collection = _modelos[nombre]
    e.location = loc
    e.rotation_euler = (0, 0, rz)
    e.scale = (s, s, s)
    sc.collection.objects.link(e)
    return e


# ------------------------------------------------------------------ cielo de la mañana con neblina
w = bpy.data.worlds.new('cielo')
sc.world = w
w.use_nodes = True
nt = w.node_tree
env = nt.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(f'{PH}/hdri/kloofendal_misty_morning_puresky_4k.hdr')
mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Rotation'].default_value[2] = math.radians(float(os.environ.get('SOL', '200')))
tc = nt.nodes.new('ShaderNodeTexCoord')
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
nt.links.new(mp.outputs['Vector'], env.inputs['Vector'])
nt.links.new(env.outputs['Color'], nt.nodes['Background'].inputs['Color'])
nt.nodes['Background'].inputs['Strength'].default_value = float(os.environ.get('CIELO', '0.7'))
# sol de media mañana desde el oriente: sombras largas hacia el noroccidente, dan relieve
sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
sol.data.energy = float(os.environ.get('LUZ', '3.2'))
sol.data.angle = math.radians(1.2)
sol.data.color = (1.0, 0.94, 0.84)
sol.rotation_euler = (math.radians(90 - float(os.environ.get('ALTURA_SOL', '34'))), 0, math.radians(float(os.environ.get('AZIMUT', '72'))))
sc.collection.objects.link(sol)

# bruma de la sabana: una caja de volumen grande; lo lejano se aclara y se azula (perspectiva aérea)
niebla = float(os.environ.get('NIEBLA', '0'))
if niebla > 0:
    bpy.ops.mesh.primitive_cube_add(size=1)
    caja_v = bpy.context.active_object
    caja_v.name = 'bruma'
    caja_v.scale = (5000, 5000, 1400)
    caja_v.location = (0, -300, 690)
    mv = bpy.data.materials.new('bruma')
    mv.use_nodes = True
    vn = mv.node_tree
    vn.nodes.remove(vn.nodes['Principled BSDF'])
    vs = vn.nodes.new('ShaderNodeVolumeScatter')
    vs.inputs['Color'].default_value = (0.82, 0.88, 0.95, 1)
    vs.inputs['Density'].default_value = niebla
    vs.inputs['Anisotropy'].default_value = 0.35
    vn.links.new(vs.outputs['Volume'], vn.nodes['Material Output'].inputs['Volume'])
    caja_v.data.materials.append(mv)

# ------------------------------------------------------------------ terreno: sabana y montaña al norte
B = DATA['site']['boundary']


def norte(x):
    for (x1, y1), (x2, y2) in zip(B[:4], B[1:5]):
        if x1 <= x <= x2:
            return y1 + (y2 - y1) * (x - x1) / (x2 - x1)
    return B[0][1] if x < 0 else B[4][1]


def altura(x, y):
    """La montaña sube al norte del lindero; afuera del proyecto, la sabana ondula un poco."""
    d = norte(x) - y
    n = noise.noise(Vector((x / 180, y / 180, 0.3)))
    if d > 0:
        # sube rápido al pie y se aplana en una cuchilla de ~250 m, con lomos y cañadas
        cresta = 250 + 70 * noise.noise(Vector((x / 420, 2.1, 0.5)))
        return cresta * (1 - math.exp(-d / 420)) * (1 + 0.18 * n) + 22 * noise.noise(Vector((x / 90, y / 90, 1.7))) * min(1, d / 60)
    fuera = x < -4 or x > 484 or y > 324
    return (2.5 * n + 1.2 * noise.noise(Vector((x / 40, y / 40, 4.0)))) if fuera else 0.0


def es_bosque(x, y):
    """Manchas de bosque en la montaña (más arriba, más bosque); entre ellas, potreros."""
    d = norte(x) - y
    return d > 10 and noise.noise(Vector((x / 170, y / 170, 9.1))) + d / 900 > 0.02


PASO = 6
XS = range(-760, 1240, PASO)
YS = range(-1500, 760, PASO)
verts = [P(x, y, altura(x, y)) for y in YS for x in XS]
nx = len(XS)
caras = [[j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i] for j in range(len(YS) - 1) for i in range(nx - 1)]
suelo = malla('terreno', verts, caras, M['potrero'])
suelo.data.materials.append(M['bosque'])
suelo.data.materials.append(M['monte'])
for f in suelo.data.polygons:
    f.use_smooth = True
    x, y = f.center.x + 240, 160 - f.center.y
    if norte(x) - y > 4:  # bajo los pinos también monte: con otro color se notan los escalones de la malla
        f.material_index = 2

# ------------------------------------------------------------------ el proyecto
Z = 0.03
inner = [(100, 64), (380, 64), (380, 196), (100, 196)]
poligono('zona-verde', inner, 0.01, M['comun'])
for l in DATA['lots']:
    poligono(l['code'], l['polygon'], Z, M['lote'])
# cada vía a su altura: si dos caras coinciden, Cycles las sombrea en negro donde se cruzan
for i, r in enumerate(DATA['roads']):
    franja(f"via-{r['id']}", r['points'], DATA['site']['roadWidth'], Z + 0.02 + 0.006 * i, M['grava'])
for x, y in DATA['turnarounds']:
    disco('retorno', x, y, 10, Z + 0.012, M['grava'])
franja('sendero', DATA['trail'], 2.2, 0.0, M['tierra']).location.z = 0.2
# el lago va encima de la zona verde (si queda debajo, la zona verde lo tapa), con una orilla de tierra
lx, ly = 240, 132
poligono('orilla', [(lx + (x - lx) * 1.07, ly + (y - ly) * 1.1) for x, y in DATA['lake']], 0.02, M['tierra'])
lago = poligono('lago', DATA['lake'], 0.035, M['agua'])
borde = [(x, y) for x, y in DATA['lake']]
for i, (x, y) in enumerate(borde):  # juncos y arbustos en la orilla
    if i % 2 == 0:
        modelo('grass_medium_01' if i % 4 else 'shrub_03', P(x, y, 0), random.random() * 6, 1.6)

# casa club con piscina y deck
cx0, cy0, cw, ch = DATA['club']['house']
a, b = P(cx0, cy0 + ch), P(cx0 + cw, cy0)
caja(M['muro'], a.x, a.y, 0, b.x, b.y, 3.6)
caja(M['vidrio'], a.x + 1, a.y - 0.05, 0.4, b.x - 6, a.y + 0.05, 3.0)
caja(M['techo'], a.x - 1.2, a.y - 1.2, 3.6, b.x + 1.2, b.y + 1.2, 3.95)
caja(M['madera'], b.x - 5.5, a.y - 0.1, 0, b.x, b.y, 3.62)  # volumen de madera
px0, py0, pw, phh = DATA['club']['pool']
pa, pb = P(px0, py0 + phh), P(px0 + pw, py0)
caja(M['madera'], pa.x - 3, pa.y - 3, 0, pb.x + 3, pb.y + 3, 0.12)
caja(M['piscina'], pa.x, pa.y, 0, pb.x, pb.y, 0.14)
# portería con talanquera
gx, gy, gw, gh = DATA['gate']
ga, gb = P(gx, gy + gh), P(gx + gw, gy)
caja(M['muro'], ga.x, ga.y, 0, gb.x, gb.y, 2.8)
caja(M['techo'], ga.x - 0.8, ga.y - 0.8, 2.8, gb.x + 0.8, gb.y + 0.8, 3.05)
e = P(240, 302)
caja(M['cerca'], e.x - 4, e.y - 0.08, 1.0, e.x + 3, e.y + 0.08, 1.12)

# cercas blancas de madera en los linderos de los lotes (sin repetir los bordes compartidos)
vistos = set()
postes = []
for l in DATA['lots']:
    pts = l['polygon']
    for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
        k = tuple(sorted([(round(x1), round(y1)), (round(x2), round(y2))]))
        if k in vistos:
            continue
        vistos.add(k)
        a, b = P(x1, y1), P(x2, y2)
        largo = (b - a).length
        ang = math.atan2(b.y - a.y, b.x - a.x)
        mid = (a + b) / 2
        for zr in (0.55, 1.05):  # dos travesaños
            o = caja(M['cerca'], -largo / 2, -0.03, zr - 0.04, largo / 2, 0.03, zr + 0.04, ang)
            o.location = (mid.x, mid.y, zr)
        n = max(1, int(largo / 3.2))
        for i in range(n + 1):
            p = a.lerp(b, i / n)
            postes.append(caja(M['cerca'], p.x - 0.06, p.y - 0.06, 0, p.x + 0.06, p.y + 0.06, 1.2))

# árboles jóvenes a lado y lado de la U, y el árbol nativo de cada lote que lo tiene
for r in DATA['roads'][1:]:
    (x1, y1), (x2, y2) = r['points']
    largo = math.hypot(x2 - x1, y2 - y1)
    for i in range(int(largo / 16)):
        t = (i + 0.5) * 16 / largo
        x, y = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t
        dx, dy = (y2 - y1) / largo * 6.5, -(x2 - x1) / largo * 6.5
        for s in (1, -1):
            modelo('tree_small_02', P(x + s * dx, y + s * dy), random.random() * 6, 0.9 + random.random() * 0.2)
for l in DATA['lots']:
    if l.get('nativeTree'):
        nativo = random.choice(['island_tree_01', 'island_tree_03', 'island_tree_01'])
        modelo(nativo, P(*l['nativeTree']), random.random() * 6, 3.9 if nativo == 'island_tree_01' else 1.1)

# bosque de pinos en las manchas de la montaña y cercas vivas de árboles en la sabana
# Los pinos de Poly Haven pesan casi 1 GB (pine_tree_01, 937 MB) y no caben en la RAM de este PC (2026-12-10:
# 17 a 30 GB reservados y el render trabado). Desde el dron no se distinguen: el bosque va con island_tree_01
# (77 MB, 5 m) escalado a la altura de un pino (~20 m). Con más memoria: PINOS_MODELOS=pine_tree_01,fir_tree_01.
pinos = os.environ.get('PINOS_MODELOS', 'island_tree_01').split(',')
ESCALA_PINO = float(os.environ.get('ESCALA_PINO', '3.6' if pinos == ['island_tree_01'] else '1'))
for _ in range(int(os.environ.get('PINOS', '22000'))):
    x = random.uniform(-700, 1180)
    y = random.uniform(-1400, 40)
    if not es_bosque(x, y):
        continue
    modelo(random.choice(pinos), P(x, y, altura(x, y) - 0.3), random.random() * 6, (1.1 + random.random() * 0.6) * ESCALA_PINO)
for fila_y in (330, 420, 520):  # cercas vivas al sur
    for x in range(-600, 1100, 7):
        if random.random() < 0.8:
            xx = x + random.uniform(-2, 2)
            modelo(random.choice(['island_tree_01', 'island_tree_03', 'island_tree_01']), P(xx, fila_y + random.uniform(-2, 2), altura(xx, fila_y)), random.random() * 6, 1.4 + random.random() * 0.6)
for fila_x in (-30, -140, 520, 640):  # y a los lados
    for y in range(40, 700, 8):
        if random.random() < 0.75:
            modelo(random.choice(['island_tree_01', 'island_tree_03', 'island_tree_01']), P(fila_x + random.uniform(-2, 2), y, altura(fila_x, y)), random.random() * 6, 1.4 + random.random() * 0.6)
for _ in range(160):  # arbustos y rocas sueltas en la zona verde y la sabana
    x, y = random.uniform(-200, 680), random.uniform(260, 600)
    modelo(random.choice(['shrub_01', 'shrub_02', 'shrub_04', 'boulder_01']), P(x, y, altura(x, y)), random.random() * 6, 1.0)
for _ in range(40):
    x, y = random.uniform(104, 376), random.uniform(68, 192)
    if math.hypot((x - 240) / 64, (y - 132) / 38) > 1.1:
        modelo(random.choice(['shrub_01', 'shrub_02', 'island_tree_01']), P(x, y), random.random() * 6, 0.9)

if REAL:
    # zona verde: árboles en grupos (no regados uno por uno), como crecen en un potrero
    for _ in range(14):
        gx, gy = random.uniform(112, 368), random.uniform(72, 188)
        if math.hypot((gx - 240) / 70, (gy - 132) / 44) < 1.15:
            continue
        for _ in range(random.randint(3, 7)):
            x, y = gx + random.gauss(0, 5), gy + random.gauss(0, 5)
            modelo(random.choice(['island_tree_01', 'island_tree_03', 'shrub_02']), P(x, y), random.random() * 6, random.choice([3.2, 1.0, 1.4]))
    # orilla del lago: matas, juncos y piedras en cada punto, en dos anillos
    for k, (x, y) in enumerate(DATA['lake']):
        for f_ in (1.02, 1.08):
            xx, yy = lx + (x - lx) * f_, ly + (y - ly) * f_
            modelo(random.choice(['grass_medium_01', 'grass_medium_02', 'shrub_03', 'shrub_01']), P(xx, yy, 0), random.random() * 6, 2.2)
        if k % 5 == 0:
            modelo('boulder_01', P(x, y, 0), random.random() * 6, 0.8)
    # cerca viva al fondo de cada lote (el lado más lejos de la vía): arbustos y algún árbol
    segs_v = [(Vector(a), Vector(b)) for r in DATA['roads'] for a, b in zip(r['points'], r['points'][1:])]

    def a_via(p):
        return min((a + (b - a) * max(0.0, min(1.0, (p - a).dot(b - a) / (b - a).length_squared)) - p).length for a, b in segs_v)

    for l in DATA['lots']:
        pts = [Vector(p) for p in l['polygon']]
        lados = list(zip(pts, pts[1:] + pts[:1]))
        a, b = max(lados, key=lambda s_: a_via((s_[0] + s_[1]) / 2))
        n = max(2, int((b - a).length / 2.6))
        for i in range(n + 1):
            q = a.lerp(b, i / n)
            if random.random() < 0.12:
                modelo('island_tree_01', P(q.x, q.y), random.random() * 6, 2.6 + random.random())
            else:  # desde 900 m un arbusto de medio metro no se ve: matas de 2,5 a 3 m
                modelo(random.choice(['island_tree_03', 'shrub_02']), P(q.x, q.y), random.random() * 6, 1.0 + random.random() * 0.3)

# ------------------------------------------------------------------ perspectiva aérea
# Lo lejano se aclara y se azula. En el sombreado de cada material (también el de los árboles), según la
# distancia a la cámara: igual que una caja de volumen, pero sin multiplicar el tiempo de render.
BRUMA = float(os.environ.get('BRUMA', '0.00055'))
BRUMA_COLOR = srgb('#c9d3da')
BRUMA_LUZ = float(os.environ.get('BRUMA_LUZ', '1.5'))


def brumar(m):
    if not m.node_tree:
        return
    nt = m.node_tree
    outs = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL']
    if not outs or not outs[0].inputs['Surface'].links:
        return
    out = outs[0]
    src = out.inputs['Surface'].links[0].from_socket
    cd = nt.nodes.new('ShaderNodeCameraData')
    k = nt.nodes.new('ShaderNodeMath')
    k.operation = 'MULTIPLY'
    k.inputs[1].default_value = -BRUMA
    nt.links.new(cd.outputs['View Distance'], k.inputs[0])
    ex = nt.nodes.new('ShaderNodeMath')
    ex.operation = 'EXPONENT'
    nt.links.new(k.outputs[0], ex.inputs[0])
    inv = nt.nodes.new('ShaderNodeMath')
    inv.operation = 'SUBTRACT'
    inv.inputs[0].default_value = 1.0
    nt.links.new(ex.outputs[0], inv.inputs[1])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*BRUMA_COLOR, 1)
    em.inputs['Strength'].default_value = BRUMA_LUZ
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(inv.outputs[0], mx.inputs['Fac'])
    nt.links.new(src, mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs['Surface'])


if BRUMA > 0:
    for m_ in list(bpy.data.materials):
        if m_.name != 'bruma':
            brumar(m_)

# ------------------------------------------------------------------ cámara de dron
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.lens = float(os.environ.get('LENTE', '26'))
cam.data.clip_end = 6000
# dron bajo desde el sur: el loteo completo adelante, la montaña y el cielo al fondo
# con CAM_X/MIRA_X/MIRA_Z la misma escena sirve para la foto de cada vista (a la altura de los ojos)
cam.location = P(float(os.environ.get('CAM_X', '240')), float(os.environ.get('CAM_Y', '560')), float(os.environ.get('CAM_Z', '210')))
mira = P(float(os.environ.get('MIRA_X', '240')), float(os.environ.get('MIRA_Y', '95')), float(os.environ.get('MIRA_Z', '20')))
cam.rotation_euler = (mira - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.resolution_x, sc.render.resolution_y = ANCHO, ANCHO * 2 // 3

# desde arriba (2026-12-10, Jacobo: "un modo en perspectiva y otro desde arriba"): cámara ortográfica
# cenital sobre el loteo. arriba-h (computador, norte arriba) y arriba-v (celular, girada 90°: la
# manzana 1 arriba y la montaña a la derecha, para que el loteo llene la pantalla vertical).
if VISTA in ('arriba-h', 'arriba-v'):
    vertical = VISTA == 'arriba-v'
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 540
    cam.data.clip_end = 3000
    cam.location = P(240, 160, 900)
    cam.rotation_euler = (0.0, 0.0, math.pi / 2 if vertical else 0.0)
    if vertical:
        sc.render.resolution_x, sc.render.resolution_y = ANCHO * 2 // 3, ANCHO

# dónde cae cada lote en la imagen (píxeles): la página dibuja ahí los polígonos
W_, H_ = sc.render.resolution_x, sc.render.resolution_y
bpy.context.view_layer.update()


def px(x, y, z=Z):
    v = world_to_camera_view(sc, cam, P(x, y, z))
    return [round(v.x * W_, 1), round((1 - v.y) * H_, 1)]


aereo = {
    'image': 'media/aereo.jpg',
    'width': W_,
    'height': H_,
    'lots': {l['code']: [px(x, y) for x, y in l['polygon']] for l in DATA['lots']},
    'amenities': {a['id']: px(*a['at']) for a in DATA['amenities']},
}
if VISTA == 'aereo':
    with open(os.path.join(ROOT, 'content/hotels/pradera/aereo.json'), 'w', encoding='utf8') as f:
        json.dump(aereo, f, ensure_ascii=False, indent=1)
if VISTA in ('arriba-h', 'arriba-v'):
    aereo['image'] = f'media/{VISTA}.jpg'
    with open(os.path.join(ROOT, f'content/hotels/pradera/{VISTA}.json'), 'w', encoding='utf8') as f:
        json.dump(aereo, f, ensure_ascii=False, indent=1)

sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 90

def frente(l):
    """El lado del lote que da a una vía (el frente) y los ejes del lote: u a lo largo del frente, v hacia adentro."""
    pts = [Vector(p) for p in l['polygon']]
    segs = [(Vector(a), Vector(b)) for r in DATA['roads'] for a, b in zip(r['points'], r['points'][1:])]

    def dist(p, a, b):
        ab = b - a
        k = max(0.0, min(1.0, (p - a).dot(ab) / (ab.length_squared or 1)))
        return (a + ab * k - p).length

    lados = list(zip(pts, pts[1:] + pts[:1]))
    a, b = min(lados, key=lambda s: min(dist((s[0] + s[1]) / 2, *g) for g in segs))
    u = (b - a).normalized()
    centro = sum(pts, Vector((0, 0))) / len(pts)
    m = (a + b) / 2
    v = Vector((-u.y, u.x))
    if (centro - m).dot(v) < 0:
        v = -v
    fondo = max((p - m).dot(v) for p in pts)
    return m, u, v, (b - a).length, fondo


def casa_ejemplo(m, u, v, ancho):
    """Casa de campo de ejemplo (un piso, cubiertas planas, un volumen de madera, vidrio al jardín y deck),
    a 10 m del frente y centrada. Devuelve el centro de la casa (plano) para apuntar las cámaras."""
    ang = math.atan2(-u.y, u.x)  # en Blender el eje y del plano va al revés
    retiro, prof = 10.0, 8.0
    largo = min(16.0, ancho - 6.0)

    def bloque(mat_, u0, u1, v0, v1, z0, z1):
        c = m + u * ((u0 + u1) / 2) + v * ((v0 + v1) / 2)
        o = caja(mat_, -(u1 - u0) / 2, -(v1 - v0) / 2, z0, (u1 - u0) / 2, (v1 - v0) / 2, z1, ang)
        p = P(c.x, c.y)
        o.location.x, o.location.y = p.x, p.y
        return o

    u0, u1 = -largo / 2, largo / 2
    v0, v1 = retiro, retiro + prof
    um = u1 - 5.5  # donde empieza el volumen de madera
    bloque(M['concreto'], u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, 0, 0.3)  # placa
    bloque(M['muro'], u0, um, v0, v1, 0.3, 3.3)
    bloque(M['madera'], um, u1, v0 - 0.4, v1 + 0.4, 0.3, 3.8)
    bloque(M['techo'], u0 - 0.9, um + 0.2, v0 - 0.9, v1 + 0.9, 3.3, 3.55)
    bloque(M['techo'], um - 0.1, u1 + 0.6, v0 - 1.0, v1 + 1.0, 3.8, 4.05)
    # vidrio: banda grande hacia el jardín de atrás, ventanas al frente y la puerta
    bloque(M['vidrio_casa'], u0 + 0.8, um - 0.8, v1 - 0.02, v1 + 0.06, 0.45, 2.95)
    for k in range(int((um - u0 - 1.6) / 2.4)):
        x = u0 + 0.8 + k * 2.4
        bloque(M['perfil'], x - 0.04, x + 0.04, v1 + 0.04, v1 + 0.1, 0.45, 2.95)
    bloque(M['vidrio_casa'], u0 + 1.2, u0 + 3.6, v0 - 0.06, v0 + 0.02, 1.1, 2.5)
    bloque(M['vidrio_casa'], um + 1.0, u1 - 1.0, v0 - 0.46, v0 - 0.38, 0.6, 3.0)
    bloque(M['madera_oscura'], um - 2.4, um - 1.2, v0 - 0.06, v0 + 0.02, 0.3, 2.6)  # puerta
    bloque(M['madera'], u0, um, v1 + 0.3, v1 + 4.3, 0.0, 0.32)  # deck
    bloque(M['grava'], um - 2.6, um - 1.0, 0.0, v0 - 0.3, 0.0, 0.06)  # caminito a la puerta
    centro = m + v * ((v0 + v1) / 2)
    # el comedor afuera, matas en materas y unos arbustos contra la casa
    d = m + u * ((u0 + um) / 2) + v * (v1 + 2.3)
    modelo('outdoor_table_chair_set_01', P(d.x, d.y, 0.32), ang)
    for k, (du, dv) in enumerate(((um - 3.0, v0 - 1.0), (u0 + 0.6, v0 - 1.2), (u1 + 0.8, v1 + 1.2))):
        p = m + u * du + v * dv
        modelo('planter_pot_clay' if k < 2 else 'shrub_02', P(p.x, p.y, 0), random.random() * 6, 1.0)
    return centro, (u0, u1, v0 - 1.2, v1 + 4.4)


def pasto(cx, cy, radio, n, evitar):
    """Matas de pasto 3D alrededor de la cámara: a la altura de los ojos el suelo liso se ve falso."""
    segs = [(Vector(a), Vector(b)) for r in DATA['roads'] for a, b in zip(r['points'], r['points'][1:])]
    for _ in range(n):
        r = radio * math.sqrt(random.random())
        t = random.random() * math.tau
        q = Vector((cx + r * math.cos(t), cy + r * math.sin(t)))
        if evitar(q):
            continue
        if any((a + (b - a) * max(0.0, min(1.0, (q - a).dot(b - a) / (b - a).length_squared)) - q).length < DATA['site']['roadWidth'] / 2 + 0.6 for a, b in segs):
            continue
        nombre = random.choices(['grass_medium_01', 'grass_medium_02', 'grass_bermuda_01', 'dandelion_01'], [5, 4, 4, 1])[0]
        modelo(nombre, P(q.x, q.y, 0), random.random() * 6, 0.8 + random.random() * 0.6)


if VISTA == 'dentro':
    # el lote por dentro (Jacobo, 2026-12-10): para cada lote, una casa de ejemplo puesta en él, el 360°
    # parado en el jardín a la altura de los ojos y una toma desde la vía, de lado. OUT es una carpeta.
    pedidos = os.environ.get('SOLO', '').split(',') if os.environ.get('SOLO') else [l['code'] for l in DATA['lots']]
    PASTO = int(os.environ.get('PASTO', '2500'))
    for code in pedidos:
        l = next(x for x in DATA['lots'] if x['code'] == code)
        antes = set(bpy.data.objects)
        m, u, v, ancho, fondo = frente(l)
        centro, (hu0, hu1, hv0, hv1) = casa_ejemplo(m, u, v, ancho)

        def en_casa(q, m=m, u=u, v=v, hu0=hu0, hu1=hu1, hv0=hv0, hv1=hv1):
            d = q - m
            return hu0 - 0.5 < d.dot(u) < hu1 + 0.5 and hv0 - 0.5 < d.dot(v) < hv1 + 0.5

        ojo = m + v * min(hv1 + 9.0, fondo - 6.0)  # a ~9 m del deck: la casa se ve de cerca
        pasto(ojo.x, ojo.y, 24, PASTO, en_casa)
        base = f'lote-{code.lower()}'
        # 360°: mirando hacia la casa (el centro del panorama)
        cam.data.type = 'PANO'
        try:
            cam.data.panorama_type = 'EQUIRECTANGULAR'
        except AttributeError:
            cam.data.cycles.panorama_type = 'EQUIRECTANGULAR'
        sc.render.resolution_x, sc.render.resolution_y = ANCHO, ANCHO // 2
        cam.location = P(ojo.x, ojo.y, 1.7)
        cam.rotation_euler = (P(centro.x, centro.y, 1.7) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(OUT, base + '-360.jpg')
        bpy.ops.render.render(write_still=True)
        print('listo', sc.render.filepath, flush=True)
        # de lado: desde la vía, un poco alto, la casa y el lote con su fondo
        if os.environ.get('LADO', '1') == '1':
            cam.data.type = 'PERSP'
            cam.data.lens = 24
            lado = m + u * (ancho / 2 + 12) - v * 7
            cam.location = P(lado.x, lado.y, 5.5)
            mira = m + v * (fondo * 0.45)
            cam.rotation_euler = (P(mira.x, mira.y, 1.5) - cam.location).to_track_quat('-Z', 'Y').to_euler()
            sc.render.resolution_x, sc.render.resolution_y = ANCHO * 2 // 5, ANCHO // 4
            sc.render.filepath = os.path.join(OUT, base + '-lado.jpg')
            bpy.ops.render.render(write_still=True)
            print('listo', sc.render.filepath, flush=True)
        # solo lo puesto en la escena (las cajas y las instancias); los modelos importados se reutilizan
        for o in [o for o in sc.collection.objects if o not in antes]:
            bpy.data.objects.remove(o, do_unlink=True)
elif VISTA == 'vistas':
    # la foto de cada vista, a la altura de los ojos desde un lote, con la escena armada una sola vez.
    # OUT es una carpeta; las cámaras van en coordenadas del plano: x, y, z, mira x, mira y, mira z, lente
    CAMS = {
        'vista-lago': (252, 240, 5.0, 244, 132, -1, 28),
        'vista-montana': (430, 76, 1.7, 430, -200, 70, 28),
        'vista-valle': (72, 140, 1.7, -300, 150, 4, 30),
        'vista-interior': (336, 236, 1.7, 318, 150, 1, 26),
    }
    pedidas = os.environ.get('SOLO', '').split(',') if os.environ.get('SOLO') else list(CAMS)
    # PANO=1: el 360° de cada vista (equirectangular 2:1, para el visor de la página), mirando al horizonte
    pano = os.environ.get('PANO') == '1'
    if pano:
        cam.data.type = 'PANO'
        try:
            cam.data.panorama_type = 'EQUIRECTANGULAR'
        except AttributeError:
            cam.data.cycles.panorama_type = 'EQUIRECTANGULAR'
        sc.render.resolution_x, sc.render.resolution_y = ANCHO, ANCHO // 2
    for nombre in pedidas:
        cx, cy, cz, mx, my, mz, lente = CAMS[nombre]
        cam.data.lens = lente
        cam.location = P(cx, cy, 1.7 if pano else cz)
        mira_z = 1.7 if pano else mz
        cam.rotation_euler = (P(mx, my, mira_z) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(OUT, nombre + ('-360' if pano else '') + '.jpg')
        bpy.ops.render.render(write_still=True)
        print('listo', sc.render.filepath, flush=True)
else:
    sc.render.filepath = OUT
    bpy.ops.render.render(write_still=True)
    print('listo', OUT)
