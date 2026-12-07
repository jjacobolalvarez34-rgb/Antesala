"""
Salón de eventos ficticio (Casa Almendro, demo de salón, 2026-12-06): el mismo salón en Blender
con cada montaje, para que el 360° cambie de montaje sin cambiar de lugar ni de punto de vista.

    blender -b -P pipeline/salon/salon.py -- <montaje> <salida.jpg> [muestras] [ancho]

montaje: vacio | boda | corporativo | fiesta (360° desde el centro del salón),
         terraza | jardin (360° afuera), fachada (foto 16:10).
Arquitectura propia (casa de hacienda encalada, teja de barro y corredor de madera), con texturas,
árboles, muebles y cielo CC0 de Poly Haven (pipeline/salon/bajar.py). Ningún lugar real.
Medidas: salón de 20 × 16 m (320 m²), 6 m de alto; x hacia la tarima (oriente), y hacia el norte.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
MONTAJE = argv[0]
OUT = os.path.abspath(argv[1])
SAMPLES = int(argv[2]) if len(argv) > 2 else 64
ANCHO = int(argv[3]) if len(argv) > 3 else 2048
CIELO = os.environ.get('CIELO', 'D:/Herramientas/assets-polyhaven/hdri/meadow_2_4k.hdr')
TEX = 'D:/Herramientas/assets-polyhaven/tex'
MOD = 'D:/Herramientas/assets-polyhaven/mod'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, hexc, rough=0.6, metal=0.0, emit=None, fuerza=0.0, bump=0.0, escala=40.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(hexc), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit), 1)
        b.inputs['Emission Strength'].default_value = fuerza
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = escala
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def baldosa(name, c1, c2, junta, escala, ancho_junta=0.02):
    """Piso de baldosa (terracota o piedra) con el nodo de ladrillo, en coordenadas del objeto."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.7
    tc = nt.nodes.new('ShaderNodeNewGeometry')  # posición en metros, no relativa al objeto
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.offset = 0.5
    br.inputs['Color1'].default_value = (*srgb(c1), 1)
    br.inputs['Color2'].default_value = (*srgb(c2), 1)
    br.inputs['Mortar'].default_value = (*srgb(junta), 1)
    br.inputs['Scale'].default_value = escala
    br.inputs['Mortar Size'].default_value = ancho_junta
    br.inputs['Brick Width'].default_value = 0.5
    br.inputs['Row Height'].default_value = 0.5
    nt.links.new(tc.outputs['Position'], br.inputs['Vector'])
    nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.25
    nt.links.new(br.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def textura(name, carpeta, metros, tinte=None, mezcla=0.0, rugosidad=None):
    """Textura CC0 con proyección de caja en coordenadas del mundo: `metros` es lo que cubre una
    repetición, sin depender de las UV de las cajas escaladas."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / metros,) * 3
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])

    def img(nombre, color):
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(f'{TEX}/{carpeta}/{nombre}.jpg')
        if not color:
            t.image.colorspace_settings.name = 'Non-Color'
        t.projection = 'BOX'
        t.projection_blend = 0.25
        nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
        return t
    d = img('diff', True)
    if tinte:
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.blend_type = 'MULTIPLY' if mezcla < 0 else 'MIX'
        mx.inputs['Factor'].default_value = abs(mezcla)
        nt.links.new(d.outputs['Color'], mx.inputs['A'])
        mx.inputs['B'].default_value = (*srgb(tinte), 1)
        nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    else:
        nt.links.new(d.outputs['Color'], b.inputs['Base Color'])
    if os.path.exists(f'{TEX}/{carpeta}/rough.jpg') and rugosidad is None:
        nt.links.new(img('rough', False).outputs['Color'], b.inputs['Roughness'])
    else:
        b.inputs['Roughness'].default_value = rugosidad or 0.8
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(img('nor', False).outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m


M = {
    'cal': textura('cal', 'painted_plaster_wall', 2.5, '#f4efe6', 0.55, 0.9),
    'zocalo': textura('zocalo', 'painted_plaster_wall', 2.5, '#7a3b26', 0.7, 0.85),
    'tablas': textura('tablas', 'wood_planks', 2.0, '#5a3a24', -0.6),
    'viga': mat('viga', '#3b2618', 0.6, bump=0.15, escala=8),
    'madera': mat('madera', '#6b4429', 0.5, bump=0.08, escala=12),
    'terracota': textura('terracota', 'terracotta_floor_tiles', 1.6, '#c98a62', 0.3),
    'piedra': textura('piedra', 'monastery_stone_floor', 2.5),
    'teja': textura('teja', 'clay_roof_tiles_02', 2.0),
    'pasto': mat('pasto', '#5d7a37', 0.95, bump=0.4, escala=300),
    'mantel': mat('mantel', '#f7f4ee', 0.9),
    'dorado': mat('dorado', '#c9a25a', 0.35, metal=1.0),
    'flor': mat('flor', '#f3d7d9', 0.8, bump=0.6, escala=30),
    'hoja': mat('hoja', '#4f6b34', 0.8, bump=0.5, escala=20),
    'vela': mat('vela', '#fff4dc', 0.5, emit='#ffcf8a', fuerza=6),
    'foco': mat('foco', '#fff1d6', 0.4, emit='#ffd9a0', fuerza=25),
    'negro': mat('negro', '#1d1d1f', 0.5),
    'tela': mat('tela', '#3e4a52', 0.9),
    'sofa': mat('sofa', '#e9e1d4', 0.85),
    'pantalla': mat('pantalla', '#203040', 0.3, emit='#cfe0f2', fuerza=2.5),
    'almendro': mat('almendro', '#f4dfe3', 0.8, bump=0.6, escala=25),
    'tronco': mat('tronco', '#4a3a2c', 0.9, bump=0.4, escala=10),
}

_mallas = {}


def _malla(tipo):
    if tipo not in _mallas:
        if tipo == 'cubo':
            bpy.ops.mesh.primitive_cube_add(size=1)
        elif tipo == 'cil':
            bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.5, depth=1)
        else:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.5)
        o = bpy.context.active_object
        _mallas[tipo] = o.data
        o.data.materials.append(None)  # una casilla; el material va en cada objeto
        if tipo != 'cubo':
            for f in o.data.polygons:
                f.use_smooth = True
        bpy.data.objects.remove(o, do_unlink=True)
    return _mallas[tipo]


def pieza(tipo, m, cx, cy, cz, sx, sy, sz, rz=0.0):
    """Caja, cilindro o esfera de tamaño sx × sy × sz centrada en (cx, cy, cz)."""
    o = bpy.data.objects.new(tipo, _malla(tipo))
    o.scale = (sx, sy, sz)
    o.location = (cx, cy, cz)
    o.rotation_euler = (0, 0, rz)
    sc.collection.objects.link(o)
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = m
    return o


def caja(m, x0, y0, z0, x1, y1, z1):
    return pieza('cubo', m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))


def luz(tipo, loc, energia, color='#ffe3bf', tam=0.3, rot=None, cono=None):
    ld = bpy.data.lights.new('luz', tipo)
    ld.energy = energia
    ld.color = srgb(color)
    if tipo in ('POINT', 'SPOT'):
        ld.shadow_soft_size = tam
    if tipo == 'AREA':
        ld.size = tam
    if cono:
        ld.spot_size = cono
        ld.spot_blend = 0.6
    o = bpy.data.objects.new('luz', ld)
    o.location = loc
    if rot:
        o.rotation_euler = rot
    sc.collection.objects.link(o)
    return o


# ------------------------------------------------------------------ cielo
w = bpy.data.worlds.new('cielo')
sc.world = w
w.use_nodes = True
nt = w.node_tree
bg = nt.nodes['Background']
env = nt.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(CIELO)
mp = nt.nodes.new('ShaderNodeMapping')
mp.inputs['Rotation'].default_value[2] = math.radians(140)  # el agua del HDRI queda detrás, montañas al frente
tc = nt.nodes.new('ShaderNodeTexCoord')
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
nt.links.new(mp.outputs['Vector'], env.inputs['Vector'])
nt.links.new(env.outputs['Color'], bg.inputs['Color'])
NOCHE = MONTAJE == 'fiesta'
bg.inputs['Strength'].default_value = 0.012 if NOCHE else 1.0

# ------------------------------------------------------------------ el salón (siempre)
X, Y, H, T = 10.0, 8.0, 6.0, 0.4
caja(M['terracota'], -X, -Y, -0.05, X, Y, 0.0)
caja(M['cal'], -X - T, -Y - T, H, X + T, Y + T, H + 0.2)  # cielo raso
for i in range(11):  # vigas de madera a la vista, de lado a lado
    x = -X + 1 + i * 1.8
    caja(M['viga'], x - 0.14, -Y, H - 0.42, x + 0.14, Y, H)
caja(M['viga'], -X, -0.2, H - 0.62, X, 0.2, H - 0.42)  # viga madre
VENT = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]
VA, VB, VW = 0.6, 4.2, 1.7
for s in (-1, 1):  # muros largos con ventanales de madera
    y0, y1 = (s * Y, s * (Y + T))
    ya, yb = min(y0, y1), max(y0, y1)
    caja(M['cal'], -X - T, ya, 0, X + T, yb, VA)
    caja(M['cal'], -X - T, ya, VB, X + T, yb, H)
    bordes = [-X - T] + sum([[v - VW / 2, v + VW / 2] for v in VENT], []) + [X + T]
    for a, b in zip(bordes[::2], bordes[1::2]):
        caja(M['cal'], a, ya, VA, b, yb, VB)
    for v in VENT:
        yc = s * (Y + T / 2)
        for dx in (-VW / 2, VW / 2):
            caja(M['madera'], v + dx - 0.06, yc - 0.08, VA, v + dx + 0.06, yc + 0.08, VB)
        caja(M['madera'], v - VW / 2, yc - 0.08, VA - 0.06, v + VW / 2, yc + 0.08, VA + 0.06)
        caja(M['madera'], v - VW / 2, yc - 0.08, VB - 0.06, v + VW / 2, yc + 0.08, VB + 0.06)
        caja(M['madera'], v - 0.03, yc - 0.05, VA, v + 0.03, yc + 0.05, VB)
        caja(M['madera'], v - VW / 2, yc - 0.05, 2.9, v + VW / 2, yc + 0.05, 2.96)
for s in (-1, 1):  # muros de los extremos
    caja(M['cal'], s * X, -Y - T, 0, s * (X + T), Y + T, H)
caja(M['madera'], -X + 0.02, -1.4, 0, -X + 0.12, 1.4, 3.6)  # portón de entrada
caja(M['madera'], X - 3.2, -4, 0, X, 4, 0.6)  # tarima
caja(M['madera'], X - 3.25, -4.05, 0.58, X, 4.05, 0.62)
# lámparas colgantes: seis faroles de hierro sobre el eje del salón
FAROLES = [(x, y) for x in (-6, 0, 6) for y in (-3.5, 3.5)]
for fx, fy in FAROLES:
    caja(M['negro'], fx - 0.01, fy - 0.01, 4.3, fx + 0.01, fy + 0.01, H - 0.42)
    pieza('cil', M['negro'], fx, fy, 4.15, 0.9, 0.9, 0.06)
    for k in range(6):
        a = k * math.pi / 3
        pieza('esfera', M['foco'], fx + 0.4 * math.cos(a), fy + 0.4 * math.sin(a), 4.28, 0.09, 0.09, 0.12)
    luz('POINT', (fx, fy, 4.0), 0 if NOCHE else 300, tam=0.5)
if not NOCHE:  # relleno suave del cielo raso blanco (el rebote que la luz de las ventanas no alcanza)
    luz('AREA', (0, 0, H - 0.6), 700, '#fff0dc', 14.0)
# afuera: el suelo es el del cielo (pasto real del HDRI) y recibe las sombras
suelo = caja(M['pasto'], -150, -150, -0.07, 150, 150, -0.06)
suelo.is_shadow_catcher = True

# ------------------------------------------------------------------ muebles
_silla = []


def silla(x, y, rz):
    """Silla tiffany dorada (asiento, cuatro patas y espaldar de barrotes)."""
    o = []
    c, s = math.cos(rz), math.sin(rz)

    def p(dx, dy):
        return x + dx * c - dy * s, y + dx * s + dy * c
    o.append(pieza('cubo', M['mantel'], *p(0, 0), 0.46, 0.42, 0.42, 0.06, rz))
    for dx in (-0.18, 0.18):
        for dy in (-0.18, 0.18):
            o.append(pieza('cil', M['dorado'], *p(dx, dy), 0.22, 0.03, 0.03, 0.44))
    for dy in (-0.18, -0.06, 0.06, 0.18):
        o.append(pieza('cil', M['dorado'], *p(-0.19, dy), 0.7, 0.025, 0.025, 0.5))
    o.append(pieza('cubo', M['dorado'], *p(-0.19, 0), 0.95, 0.03, 0.42, 0.03, rz))
    return o


def mesa_redonda(x, y):
    pieza('cil', M['mantel'], x, y, 0.38, 1.9, 1.9, 0.76)
    pieza('cil', M['dorado'], x, y, 0.82, 0.1, 0.1, 0.12)
    pieza('esfera', M['flor'], x, y, 0.98, 0.42, 0.42, 0.3)
    pieza('esfera', M['hoja'], x, y, 0.9, 0.5, 0.5, 0.14)
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.4
        pieza('cil', M['vela'], x + 0.38 * math.cos(a), y + 0.38 * math.sin(a), 0.82, 0.05, 0.05, 0.12)
    for k in range(8):
        a = k * math.pi / 4
        silla(x + 1.25 * math.cos(a), y + 1.25 * math.sin(a), a)
    luz('POINT', (x, y, 1.0), 6, '#ffc98a', 0.2)


_modelos = {}


def modelo(nombre, x, y, rz=0.0):
    """Un modelo CC0 de Poly Haven (D:/Herramientas/assets-polyhaven/mod), como instancia."""
    if nombre not in _modelos:
        antes = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=f'{MOD}/{nombre}/{nombre}.gltf')
        col = bpy.data.collections.new(f'mod-{nombre}')
        for o in set(bpy.data.objects) - antes:
            for c in list(o.users_collection):
                c.objects.unlink(o)
            col.objects.link(o)
        _modelos[nombre] = col
    e = bpy.data.objects.new(nombre, None)
    e.instance_type = 'COLLECTION'
    e.instance_collection = _modelos[nombre]
    e.location = (x, y, 0)
    e.rotation_euler = (0, 0, rz)
    sc.collection.objects.link(e)
    return e


def sala(x, y, z0=0.0):
    """Mesa de centro redonda con cuatro sillones mirándola."""
    modelo('coffee_table_round_01', x, y).location.z = z0
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        modelo('modern_arm_chair_01', x + 1.15 * math.cos(a), y + 1.15 * math.sin(a), a + math.pi / 2).location.z = z0


if MONTAJE == 'boda':
    caja(M['madera'], 2.8, -3.2, 0.0, 6.8, 3.2, 0.02)  # pista de baile
    for x in (-8, -5, -2, 1):
        for y in (-6, -3, 3, 6):
            mesa_redonda(x, y)
    for x in (4.5, 7.5):
        for y in (-6, 6):
            mesa_redonda(x, y)
    caja(M['mantel'], X - 3.0, -2, 0.62, X - 2.2, 2, 1.38)  # mesa de los novios
    pieza('esfera', M['flor'], X - 2.6, 0, 1.5, 1.6, 0.5, 0.35)
    bg.inputs['Strength'].default_value = 0.8  # luz de tarde: manda la luz cálida de los faroles
elif MONTAJE == 'corporativo':
    for i in range(11):
        x = -8.5 + i * 1.0
        for j in range(11):
            for s in (-1, 1):
                silla(x, s * (1.0 + j * 0.62), math.pi)
    caja(M['pantalla'], X - 0.12, -3.6, 1.4, X - 0.05, 3.6, 5.0)  # pantalla
    caja(M['negro'], X - 0.15, -3.75, 1.3, X - 0.1, 3.75, 5.1)
    caja(M['madera'], X - 2.4, 2.4, 0.6, X - 1.9, 2.9, 1.75)  # atril
    for k in range(4):  # parlantes
        caja(M['negro'], X - 0.6, (-1) ** k * 4.6 - 0.2, 0.6 + (k // 2) * 2.8, X - 0.2, (-1) ** k * 4.6 + 0.2, 1.4 + (k // 2) * 2.8)
    for fx in (-6, 0, 6):
        luz('AREA', (fx, 0, H - 0.5), 500, '#eef3ff', 4.0)
elif MONTAJE == 'fiesta':
    colores = ['#ff2d7a', '#2dd4ff', '#ffb02d', '#8a5cff']
    for i in range(6):
        for j in range(8):
            c = colores[(i + j) % 4]
            caja(mat(f'pista-{i}-{j}', '#111111', 0.2, emit=c, fuerza=1.2), 1 + i, -4 + j, 0, 2 - 0.03 + i, -3 - 0.03 + j, 0.02)
    for k, (sx, sy) in enumerate([(-6, -4), (-6, 4), (0, -4), (0, 4), (6, -4), (6, 4)]):
        tgt = Vector((4, 0, 0)) - Vector((sx, sy, H - 0.6))
        luz('SPOT', (sx, sy, H - 0.6), 2600, colores[k % 4], 0.1, tgt.to_track_quat('-Z', 'Y').to_euler(), math.radians(34))
    for x in (-6.5, -2.5):
        for s in (-1, 1):
            sala(x, s * 5.8)
    caja(M['madera'], -9.6, -4, 0, -8.8, 4, 1.1)  # barra
    caja(M['piedra'], -9.7, -4.1, 1.1, -8.7, 4.1, 1.15)
    caja(mat('repisa', '#2a1a10', 0.4, emit='#ffb36b', fuerza=3), -9.98, -3.5, 1.4, -9.85, 3.5, 2.6)
    luz('AREA', (-9.2, 0, 2.8), 120, '#ffb36b', 3.0)
    caja(M['negro'], X - 1.6, -1.2, 0.6, X - 0.8, 1.2, 1.5)  # cabina del DJ
    luz('POINT', (0, 0, 5), 40, '#7a6cff', 2.0)
elif MONTAJE == 'vacio':
    pass

# ------------------------------------------------------------------ afuera: casa de hacienda
AFUERA = MONTAJE in ('terraza', 'jardin', 'fachada')
if AFUERA:
    ALERO, RZ = 1.1, H + 3.0
    for s in (-1, 1):  # techo de teja de barro a dos aguas, con alero
        ancho = math.hypot(Y + T + ALERO, RZ - H)
        o = pieza('cubo', M['teja'], 0, s * (Y + T + ALERO) / 2, (H + RZ) / 2 + 0.1, 2 * (X + T + ALERO), ancho, 0.14)
        o.rotation_euler = (s * -math.atan2(RZ - H, Y + T + ALERO), 0, 0)
        for k in range(int(2 * (X + T + ALERO) / 0.6)):  # canes de madera bajo el alero
            x = -X - T - ALERO + 0.3 + k * 0.6
            caja(M['viga'], x - 0.06, s * (Y - 0.2), H - 0.22, x + 0.06, s * (Y + T + ALERO - 0.05), H - 0.02)
    caja(M['viga'], -X - T - ALERO, -0.15, RZ - 0.05, X + T + ALERO, 0.15, RZ + 0.25)  # cumbrera
    for s in (-1, 1):  # culatas (los triángulos de los extremos), en pañete
        for k in range(40):
            z0 = H + k * (RZ - H) / 40
            yy = (Y + T) * (1 - (k + 0.5) / 40)
            caja(M['cal'], s * X, -yy, z0, s * (X + T), yy, z0 + (RZ - H) / 40)
    # zócalo encalado en terracota oscura, al pie de los muros
    for s in (-1, 1):
        caja(M['zocalo'], -X - T - 0.03, s * (Y + T) - 0.03 * s, 0, X + T + 0.03, s * (Y + T) + 0.03 * s, 0.7)
        caja(M['zocalo'], s * (X + T) - 0.03 * s, -Y - T, 0, s * (X + T) + 0.03 * s, Y + T, 0.7)
    # corredor al sur: piso de terracota, columnas de madera sobre basas de piedra y techo de teja
    YC = -Y - T - 3.2
    caja(M['piedra'], -X - T - 0.3, YC - 0.3, -0.05, X + T + 0.3, -Y - T, 0.32)
    caja(M['terracota'], -X - T - 0.2, YC - 0.2, 0.32, X + T + 0.2, -Y - T, 0.34)
    for k in range(9):
        x = -X + k * 2.5
        caja(M['piedra'], x - 0.22, YC - 0.22, 0.34, x + 0.22, YC + 0.22, 0.7)
        pieza('cil', M['madera'], x, YC, 0.7 + 1.45, 0.24, 0.24, 2.9)
        caja(M['viga'], x - 0.3, YC - 0.12, 3.6, x + 0.3, YC + 0.12, 3.72)
    caja(M['viga'], -X - T - 0.4, YC - 0.14, 3.72, X + T + 0.4, YC + 0.14, 4.0)
    o = pieza('cubo', M['teja'], 0, (YC - 0.6 + (-Y - T)) / 2, 5.05, 2 * (X + T + 0.6), math.hypot(YC - 0.6 + Y + T, H - 4.0), 0.12)
    o.rotation_euler = (math.atan2(H - 4.0, abs(YC + Y + T)), 0, 0)
    caja(M['tablas'], -X - T, YC, 3.98, X + T, -Y - T, 4.0)  # cielo del corredor en tablas
    for k in range(4):  # faroles del corredor
        x = -7.5 + k * 5
        pieza('esfera', M['foco'], x, YC + 1.4, 3.55, 0.22, 0.22, 0.3)
        luz('POINT', (x, YC + 1.4, 3.4), 60, '#ffcf91', 0.2)
    for x in (-6.25, -1.25, 3.75, 8.75):  # materas de barro con arbustos entre columnas
        modelo('planter_pot_clay', x, YC + 0.3).location.z = 0.34
    # terraza de piedra al frente del corredor, con mesas de exterior y cadenetas de luz
    YT = YC - 7.0
    caja(M['piedra'], -X - 1, YT, -0.05, X + 1, YC - 0.3, 0.04)
    for lx, ly in [(-6.5, YC - 3.5), (0.5, YC - 4.2), (6.5, YC - 3.3)]:
        e = modelo('outdoor_table_chair_set_01', lx, ly, 0.4 * lx)
        e.location.z = 0.04
    postes = [(x, YT + 0.3) for x in (-9, -3, 3, 9)]
    for px, py in postes:
        caja(M['madera'], px - 0.07, py - 0.07, 0.12, px + 0.07, py + 0.07, 3.6)
        a_ = Vector((px * 0.85, YC, 3.7))
        b_ = Vector((px, py, 3.5))
        for k in range(1, 16):
            t = k / 16
            pnt = a_.lerp(b_, t)
            pnt.z -= math.sin(t * math.pi) * 0.45
            pieza('esfera', M['foco'], pnt.x, pnt.y, pnt.z, 0.07, 0.07, 0.09)
        luz('POINT', tuple(a_.lerp(b_, 0.5) - Vector((0, 0, 0.45))), 20, '#ffd29a', 0.6)
    # jardín: jacarandás y árboles reales, arbustos al pie del corredor, sendero y pérgola
    for ax, ay, nombre, rz in [(-27, -12, 'jacaranda_tree', 0.3), (24, -22, 'jacaranda_tree', 2.1),
                               (-24, 6, 'island_tree_02', 1.0), (22, 4, 'island_tree_02', 4.0),
                               (-12, -38, 'tree_small_02', 0.5), (13, -36, 'tree_small_02', 2.5),
                               (-6, 22, 'jacaranda_tree', 4.4), (10, 24, 'island_tree_02', 5.0)]:
        modelo(nombre, ax, ay, rz)
    for x in (-X - 2.5, X + 2.5):  # arbustos a lado y lado de la terraza
        for k in range(3):
            modelo('shrub_01' if k % 2 else 'shrub_02', x, YC - 1 - k * 2.2, k)
    caja(M['piedra'], -1.1, -40, -0.05, 1.1, YT, 0.05)
    for px in (6, 9.5):
        for py in (-33, -29.5):
            caja(M['madera'], px - 0.1, py - 0.1, 0, px + 0.1, py + 0.1, 2.8)
    for k in range(7):
        caja(M['madera'], 5.6, -33.4 + k * 0.65, 2.8, 9.9, -33.2 + k * 0.65, 2.95)
    modelo('painted_wooden_bench', 7.75, -31.2, 0)

# ------------------------------------------------------------------ cámara
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
sc.camera = cam
if MONTAJE == 'fachada':
    cam.location = (-17, -34, 1.7)
    d = Vector((0.5, -9, 3.6)) - cam.location
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 26
    sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
else:
    cam.data.type = 'PANO'
    try:
        cam.data.panorama_type = 'EQUIRECTANGULAR'
    except AttributeError:
        cam.data.cycles.panorama_type = 'EQUIRECTANGULAR'
    pos = {'terraza': (-1.5, -Y - 7.5, 1.6), 'jardin': (-3.0, -27, 1.6)}.get(MONTAJE, (-0.5, 0, 1.6))
    cam.location = pos
    # el centro de la imagen mira a la tarima (oriente); afuera, al salón (norte)
    cam.rotation_euler = (math.radians(90), 0, 0 if MONTAJE in ('terraza', 'jardin') else math.radians(-90))
    sc.render.resolution_x, sc.render.resolution_y = ANCHO, ANCHO // 2
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 88
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('listo', MONTAJE, OUT)
