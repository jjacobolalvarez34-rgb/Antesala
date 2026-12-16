"""
Exterior realista (D-118, Jacobo 2026-12-11: "que se vea muchísimo más realista, con iluminación y todo
eso… niebla alta y cenit sobre todo").

Toma la escena del visor tal cual (exportar-exterior.spec.ts: edificio, calles, vecinos, árboles y cerros
en coordenadas del mundo) y la renderiza en Cycles con luz de verdad: cielo HDRI con sol, materiales PBR
(ladrillo, concreto, asfalto, andén, pasto, vidrio que refleja), árboles de verdad en el sitio de los de
esferas, neblina con la distancia y, de noche, el interior encendido, las ventanas de los vecinos (el
mismo mapa del sitio) y los postes. La cámara es la de la vista guiada (las mismas poses, cuadro a
cuadro), así los contornos de los pisos del manifest siguen sirviendo (regla 9).

Los materiales del visor no tienen nombre: se reconocen por su color, que sale de las constantes de
components/scene (Building.tsx, Barrio.tsx, Context.tsx). Lo que no se reconoce queda como viene y se
anota en el log.

Uso (Blender 5.x):
  blender -b -P pipeline/realista/exterior.py -- --glb X-exterior.glb --camaras X-camaras.json \
      --assets .tmp/realista/assets --salida .tmp/realista/render/X --orient h --momento dia \
      --cuadros 71 [--muestras 128] [--escala 100] [--fachada ladrillo]
--cuadros: "71", "0-71" o "0-71:2" (cada 2).
"""

import json
import os
import math
import pathlib
import random
import sys
import time

import bpy
import mathutils

# ---------------------------------------------------------------- argumentos


def arg(nombre, defecto=None):
    a = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
    return a[a.index(nombre) + 1] if nombre in a else defecto


GLB = arg('--glb')
CAMARAS = json.loads(pathlib.Path(arg('--camaras')).read_text(encoding='utf-8'))
ASSETS = pathlib.Path(arg('--assets')).resolve()
SALIDA = pathlib.Path(arg('--salida')).resolve()
ORIENT = arg('--orient', 'h')
MOMENTO = arg('--momento', 'dia')
NOCHE = MOMENTO == 'noche'
# el día es un atardecer dorado (Jacobo, 2026-12-15: "la iluminación que lo hace ver wow", como los
# shaders de Minecraft y la imagen de Cénit): cielo físico con el sol bajo, ventanas encendidas y brillo.
# --cielo hdri vuelve al cielo de foto de mediodía de antes.
TARDE = not NOCHE and arg('--cielo', 'tarde') == 'tarde'
LUCES = NOCHE or TARDE
MUESTRAS = int(arg('--muestras', '128'))
ESCALA = int(arg('--escala', '100'))
FACHADA = arg('--fachada', 'ladrillo')
PASTO = float(arg('--pasto', '6'))
RADIO = float(arg('--radio', '200'))


def cuadros(txt):
    if ',' in txt:  # "71,0-70:4": varias partes
        return [c for parte in txt.split(',') for c in cuadros(parte)]
    paso = 1
    if ':' in txt:
        txt, p = txt.split(':')
        paso = int(p)
    if '-' in txt:
        a, b = txt.split('-')
        return list(range(int(a), int(b) + 1, paso))
    return [int(txt)]


CUADROS = cuadros(arg('--cuadros', '71'))
random.seed(7)
T0 = time.time()


def log(*a):
    print(f'[exterior {time.time() - T0:6.1f}s]', *a, flush=True)


# ---------------------------------------------------------------- escena

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
scene = bpy.context.scene
# el GLB trae dos escenas (la del edificio y la del entorno, que el visor dibuja aparte): todo a una
# (el importador deja la segunda en una colección apagada)
for lc in bpy.context.view_layer.layer_collection.children:
    lc.exclude = False
    lc.hide_viewport = False
    lc.collection.hide_render = False
    lc.collection.hide_viewport = False
log('importado', len(bpy.data.objects), 'objetos', len(scene.objects), 'en la escena')


def lin(hexstr):
    """#rrggbb (sRGB) → color lineal, como lo guarda el GLB"""
    h = hexstr.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out


def color_de(mat):
    if not mat or not mat.node_tree:
        return None
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            return list(n.inputs['Base Color'].default_value)[:3]
    return list(mat.diffuse_color)[:3]


def tiene_imagen(mat):
    return any(n.type == 'TEX_IMAGE' for n in mat.node_tree.nodes) if mat and mat.node_tree else False


def imagen_de(mat):
    for n in mat.node_tree.nodes if mat and mat.node_tree else []:
        if n.type == 'TEX_IMAGE' and n.image:
            return n.image
    return None


def cerca(c, hexstr, tol=0.02):
    return c is not None and all(abs(a - b) < tol for a, b in zip(c, lin(hexstr)))


def caja(o):
    bb = [o.matrix_world @ mathutils.Vector(v) for v in o.bound_box]
    lo = mathutils.Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    hi = mathutils.Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    return lo, hi


# ---------------------------------------------------------------- materiales PBR

_cache = {}


def textura(clave, mapa):
    p = ASSETS / 'texturas' / clave / f'{mapa}.jpg'
    if not p.exists():
        p = p.with_suffix('.png')
    if not p.exists():
        return None
    k = str(p)
    if k not in _cache:
        img = bpy.data.images.load(k, check_existing=True)
        if mapa != 'diff':
            img.colorspace_settings.name = 'Non-Color'
        _cache[k] = img
    return _cache[k]


def mat_pbr(nombre, clave, metros=1.0, tinte=None, rugosidad=None, normal=1.0, emision=None):
    """material con textura PBR proyectada en caja sobre la posición del mundo (escala real en metros:
    no depende de las UV del visor)"""
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    esc = nt.nodes.new('ShaderNodeVectorMath')
    esc.operation = 'SCALE'
    esc.inputs['Scale'].default_value = 1.0 / metros
    nt.links.new(geo.outputs['Position'], esc.inputs[0])

    def tex(mapa):
        img = textura(clave, mapa)
        if not img:
            return None
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = img
        t.projection = 'BOX'
        t.projection_blend = 0.25
        nt.links.new(esc.outputs[0], t.inputs['Vector'])
        return t

    d = tex('diff')
    if d:
        if tinte:
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            nt.links.new(d.outputs['Color'], mix.inputs['A'])
            if isinstance(tinte, bpy.types.NodeSocket):
                nt.links.new(tinte, mix.inputs['B'])
            else:
                mix.inputs['B'].default_value = (*tinte, 1)
            nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
        else:
            nt.links.new(d.outputs['Color'], bsdf.inputs['Base Color'])
    r = tex('rough')
    if r and rugosidad is None:
        nt.links.new(r.outputs['Color'], bsdf.inputs['Roughness'])
    elif rugosidad is not None:
        bsdf.inputs['Roughness'].default_value = rugosidad
    n = tex('nor')
    if n:
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = normal
        nt.links.new(n.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if emision:
        bsdf.inputs['Emission Color'].default_value = (*emision[0], 1)
        bsdf.inputs['Emission Strength'].default_value = emision[1]
    return m


def mat_liso(nombre, color, rugosidad=0.6, metal=0.0, emision=None, transmision=0.0, ior=1.45, coat=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rugosidad
    b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = transmision
    b.inputs['IOR'].default_value = ior
    b.inputs['Coat Weight'].default_value = coat
    if emision:
        b.inputs['Emission Color'].default_value = (*emision[0], 1)
        b.inputs['Emission Strength'].default_value = emision[1]
    return m


CALIDO = (1.0, 0.72, 0.42)

M = {
    'fachada': {
        'ladrillo': lambda: mat_pbr('fachada-ladrillo', 'ladrillo', metros=1.6, normal=2.0 if TARDE else 1.2),
        'concreto': lambda: mat_pbr('fachada-concreto', 'concreto', metros=2.5, tinte=(0.92, 0.9, 0.86)),
        'estuco': lambda: mat_pbr('fachada-estuco', 'estuco', metros=2.0, tinte=lin('#d6c8b0')),
    }[FACHADA](),
    'remate': mat_pbr('remate-concreto', 'estuco', metros=2.0, tinte=(0.95, 0.94, 0.92)),
    'losa': mat_pbr('losa', 'concreto', metros=2.5, tinte=lin('#d4cfc6')),
    'zocalo': mat_pbr('zocalo', 'concreto', metros=2.0, tinte=lin('#9a948a')),
    'cubierta': mat_pbr('cubierta', 'concreto', metros=3.0, tinte=lin('#b9b3aa')),
    'marco': mat_liso('marco', lin('#2a2d30'), rugosidad=0.35, metal=0.8),
    # vidrio de verdad: refleja el cielo y deja ver el interior (de noche, encendido)
    # en la tarde refleja más el cielo (en las fotos de arquitectura el vidrio casi nunca es transparente)
    'vidrio': mat_liso('vidrio', (0.2, 0.24, 0.27) if TARDE else (0.82, 0.88, 0.9), rugosidad=0.03 if TARDE else 0.02, transmision=0.55 if TARDE else 1.0, ior=1.5),
    'baranda': mat_liso('baranda', (0.85, 0.92, 0.92), rugosidad=0.03, transmision=1.0, ior=1.5),
    'mata': mat_liso('mata', lin('#3f5a30'), rugosidad=0.9),
    'madera': mat_pbr('madera', 'concreto', metros=1.0, tinte=lin('#7b5a3e'), rugosidad=0.7),
    'marquesina': mat_liso('marquesina', lin('#2d261f'), rugosidad=0.4, metal=0.6),
    'puerta': mat_liso('puerta', lin('#1f2224'), rugosidad=0.3, metal=0.7),
    'materas': mat_pbr('materas', 'concreto', metros=1.0, tinte=lin('#4a4744')),
    'aplique': mat_liso('aplique', lin('#f3e3c8'), emision=(CALIDO, 12.0 if NOCHE else 6.0 if TARDE else 0.0)),
    # el piso
    'asfalto': mat_pbr('asfalto', 'asfalto', metros=4.0, tinte=(0.75, 0.75, 0.75) if not NOCHE else (0.45, 0.45, 0.47), rugosidad=0.12 if NOCHE else None),
    'suelo': mat_pbr('suelo', 'asfalto', metros=5.0, tinte=(0.6, 0.6, 0.6), rugosidad=0.2 if NOCHE else None),
    'anden': mat_pbr('anden', 'anden', metros=2.5),
    'pasto': mat_pbr('pasto', 'cesped' if (ASSETS / 'texturas' / 'cesped').exists() else 'pasto', metros=2.0, tinte=(0.9, 1.0, 0.85)),
    'parque': mat_pbr('parque', 'cesped' if (ASSETS / 'texturas' / 'cesped').exists() else 'pasto', metros=2.5, tinte=(0.85, 0.97, 0.8)),
    'raya': mat_liso('raya', (0.8, 0.8, 0.78), rugosidad=0.55),
    'techo-vecino': mat_pbr('techo-vecino', 'concreto', metros=4.0, tinte=lin('#8b867e')),
    'poste': mat_liso('poste', lin('#2c2e30'), rugosidad=0.45, metal=0.7),
    'farol': mat_liso('farol', lin('#d9d4c8'), rugosidad=0.3, emision=((1.0, 0.78, 0.5), 25.0 if NOCHE else 10.0 if TARDE else 0.0)),
}


def mat_vecino_foto(clave):
    """fachada de un vecino con foto de ambientCG (2026-12-15, Jacobo: "las ventanas de los edificios se
    ven mal"): ventanas, marcos y balcones de verdad. La versión cambia con la hora: A apagada (día),
    B con algunas encendidas (tarde), C de noche; las encendidas brillan con su mapa de emisión."""
    tipo = 'ladrillo' if clave == 'vecino_ladrillo' else 'concreto'
    vers = 'c' if NOCHE else 'b' if TARDE else 'a'
    k = f'fachada_{tipo}_{vers}'
    if not (ASSETS / 'texturas' / k / 'diff.jpg').exists():
        return None
    m = mat_pbr(f'vecino-{k}', k, metros=13.0, normal=1.0)
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    emis = textura(k, 'emis')
    if emis and vers != 'a':
        d = next(n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image == textura(k, 'diff'))
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = emis
        t.projection = 'BOX'
        t.projection_blend = 0.25
        nt.links.new(d.inputs['Vector'].links[0].from_socket, t.inputs['Vector'])
        nt.links.new(t.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 6.0 if NOCHE else 0.7
    return m


def mat_vecino(mat_viejo, clave):
    """fachada de un vecino: ladrillo o estuco PBR con el tinte de cada edificio (color de vértice del
    visor), ventanas de vidrio en la misma cuadrícula de su textura y, de noche, las encendidas del sitio
    (el mismo mapa emisivo: lo que se ve en la web es lo que se ve aquí)"""
    emis = imagen_de(mat_viejo)
    m = mat_pbr(f'vecino-{clave}', clave, metros=1.6 if clave == 'vecino_ladrillo' else 2.5)
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    # el tinte de cada edificio
    attr = nt.nodes.new('ShaderNodeVertexColor')
    mix = next((n for n in nt.nodes if n.type == 'MIX'), None)
    if mix is None:
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        src = bsdf.inputs['Base Color'].links[0].from_socket
        nt.links.new(src, mix.inputs['A'])
        nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
    nt.links.new(attr.outputs['Color'], mix.inputs['B'])
    # la cuadrícula de ventanas: por cada bloque de 1/4 de la textura en u, dos ventanas; 4 filas en v
    uv = nt.nodes.new('ShaderNodeUVMap')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sep.inputs[0])

    def rango(entrada, mult, a, b):
        fr = nt.nodes.new('ShaderNodeMath')
        fr.operation = 'MULTIPLY'
        fr.inputs[1].default_value = mult
        nt.links.new(entrada, fr.inputs[0])
        f2 = nt.nodes.new('ShaderNodeMath')
        f2.operation = 'FRACT'
        nt.links.new(fr.outputs[0], f2.inputs[0])
        g1 = nt.nodes.new('ShaderNodeMath')
        g1.operation = 'GREATER_THAN'
        g1.inputs[1].default_value = a
        nt.links.new(f2.outputs[0], g1.inputs[0])
        g2 = nt.nodes.new('ShaderNodeMath')
        g2.operation = 'LESS_THAN'
        g2.inputs[1].default_value = b
        nt.links.new(f2.outputs[0], g2.inputs[0])
        y = nt.nodes.new('ShaderNodeMath')
        y.operation = 'MULTIPLY'
        nt.links.new(g1.outputs[0], y.inputs[0])
        nt.links.new(g2.outputs[0], y.inputs[1])
        return y.outputs[0]

    def suma(a, b):
        s = nt.nodes.new('ShaderNodeMath')
        s.operation = 'MAXIMUM'
        nt.links.new(a, s.inputs[0])
        nt.links.new(b, s.inputs[1])
        return s.outputs[0]

    def por(a, b):
        s = nt.nodes.new('ShaderNodeMath')
        s.operation = 'MULTIPLY'
        nt.links.new(a, s.inputs[0])
        nt.links.new(b, s.inputs[1])
        return s.outputs[0]

    col_u = suma(rango(sep.outputs['X'], 4, 30 / 256, 108 / 256), rango(sep.outputs['X'], 4, 148 / 256, 226 / 256))
    fila_v = rango(sep.outputs['Y'], 4, 36 / 128, 95 / 128)
    ventana = por(col_u, fila_v)
    # la ventana: vidrio oscuro que refleja (mezcla de BSDF)
    vid = nt.nodes.new('ShaderNodeBsdfPrincipled')
    vid.inputs['Base Color'].default_value = (0.03, 0.035, 0.04, 1)
    vid.inputs['Roughness'].default_value = 0.06
    vid.inputs['Metallic'].default_value = 0.0
    vid.inputs['Coat Weight'].default_value = 0.0
    if LUCES and emis:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = emis
        nt.links.new(uv.outputs['UV'], t.inputs['Vector'])
        nt.links.new(t.outputs['Color'], vid.inputs['Emission Color'])
        vid.inputs['Emission Strength'].default_value = 9.0 if NOCHE else 1.2
    mx = nt.nodes.new('ShaderNodeMixShader')
    out = nt.nodes['Material Output']
    nt.links.new(ventana, mx.inputs['Fac'])
    nt.links.new(bsdf.outputs['BSDF'], mx.inputs[1])
    nt.links.new(vid.outputs['BSDF'], mx.inputs[2])
    nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
    return m


# ---------------------------------------------------------------- clasificar y reemplazar

borrar = []
troncos = []
cerros = []
sin_reconocer = {}
vecino_mats = {}
pisos_z = []
huella = None

for o in list(bpy.data.objects):
    if o.type != 'MESH':
        continue
    mat = o.material_slots[0].material if o.material_slots else None
    lo, hi = caja(o)
    tam = hi - lo
    # sin material: volúmenes para tocar, el cielo del visor, las manchas de luz de los postes
    if mat is None:
        borrar.append(o)
        continue
    nombre = mat.name
    if nombre.startswith(('mueble-', 'piso-', 'muros')):
        continue  # el interior: se ve por las ventanas tal cual
    c = color_de(mat)
    nuevo = None
    if c is not None and max(c) < 0.005 and tam.z < 0.05 and tam.x > 50:
        borrar.append(o)  # el piso de sombras del visor
        continue
    if o.name.startswith('h-fachada') and tiene_imagen(mat):
        img = imagen_de(mat)
        # la del revestimiento (ladrillo/estuco/concreto) o la de los remates (concreto claro)
        px = img.pixels[:4000] if img else []
        brillo = sum(px[i] for i in range(0, len(px), 4)) / max(1, len(px) // 4)
        nuevo = M['remate'] if brillo > 0.5 else M['fachada']
    elif o.name.startswith('h-cubierta') and tiene_imagen(mat):
        nuevo = M['remate']
    elif o.name.startswith('h-losa') or cerca(c, '#d4cfc6'):
        nuevo = M['losa']
        if o.name.startswith('h-losa'):
            pisos_z.append(hi.z)
            huella = (lo.copy(), hi.copy()) if huella is None else (
                mathutils.Vector((min(huella[0].x, lo.x), min(huella[0].y, lo.y), 0)),
                mathutils.Vector((max(huella[1].x, hi.x), max(huella[1].y, hi.y), 0)),
            )
    elif cerca(c, '#2a2d30'):
        nuevo = M['marco']
    elif cerca(c, '#a9bcc4'):
        nuevo = M['vidrio']
    elif cerca(c, '#c9dad8'):
        nuevo = M['baranda']
    elif cerca(c, '#4f6b3c') or cerca(c, '#3f5a30'):
        nuevo = M['mata']
    elif cerca(c, '#9a948a'):
        nuevo = M['zocalo']
    elif cerca(c, '#b9b3aa'):
        nuevo = M['cubierta']
    elif cerca(c, '#7b5a3e'):
        nuevo = M['madera']
    elif cerca(c, '#2d261f') and not tiene_imagen(mat):
        nuevo = M['marquesina']
    elif cerca(c, '#1f2224'):
        nuevo = M['puerta']
    elif cerca(c, '#4a4744'):
        nuevo = M['materas']
    elif cerca(c, '#f3e3c8') or cerca(c, '#e5c494', 0.06):
        nuevo = M['aplique']
    elif cerca(c, '#46474a'):
        nuevo = M['asfalto']
    elif cerca(c, '#4d4a44'):
        nuevo = M['suelo']
    elif cerca(c, '#8a8479'):
        nuevo = M['anden']
    elif cerca(c, '#6f7a5c'):
        nuevo = M['pasto']
    elif cerca(c, '#5d6b44'):
        nuevo = M['parque']
    elif cerca(c, '#e9e6df'):
        nuevo = M['raya']
    elif cerca(c, '#8b867e'):
        nuevo = M['techo-vecino']
    elif cerca(c, '#2c2e30'):
        nuevo = M['poste']
    elif cerca(c, '#d9d4c8'):
        nuevo = M['farol']
    elif cerca(c, '#5c4a3a'):
        troncos.append((lo, hi))
        borrar.append(o)
        continue
    elif c is not None and min(c) > 0.98 and len(o.data.polygons) <= 400 and tam.z < 10:
        borrar.append(o)  # copa de esferas: la reemplaza el árbol de verdad
        continue
    elif tiene_imagen(mat) and len(o.data.color_attributes) and tam.x > 100:
        # fachadas de los vecinos (dos materiales: el de ladrillo y el de estuco)
        if mat.name not in vecino_mats:
            clave = 'vecino_ladrillo' if len(vecino_mats) == 0 else 'vecino_estuco'
            vecino_mats[mat.name] = mat_vecino_foto(clave) or mat_vecino(mat, clave)
        nuevo = vecino_mats[mat.name]
    elif len(o.data.color_attributes) and tam.x > 500:
        # los cerros: color de vértice, mate. No dan sombra: con el sol bajo de la tarde tapaban la luz de
        # toda la escena (son decorado del horizonte)
        cerros.append(o)
        o.visible_shadow = False
        for n in mat.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                n.inputs['Roughness'].default_value = 1.0
                if TARDE:
                    # silueta lejana azulada (Jacobo: "parecen de juguete"): sin el verde plano del visor;
                    # la neblina de la distancia hace el resto
                    for l in list(n.inputs['Base Color'].links):
                        mat.node_tree.links.remove(l)
                    n.inputs['Base Color'].default_value = (0.16, 0.2, 0.2, 1)
        continue
    else:
        sin_reconocer[nombre] = (o.name, [round(x, 3) for x in c] if c else None, tiene_imagen(mat))
        continue
    for s in o.material_slots:
        s.material = nuevo

# el letrero: la imagen del nombre brilla de noche (como en el sitio)
for m in list(bpy.data.materials):
    if m.users and tiene_imagen(m) and m.node_tree:
        img = imagen_de(m)
        if img and tuple(img.size) == (1024, 160):
            b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            t = next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE')
            m.node_tree.links.new(t.outputs['Color'], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 4.0 if NOCHE else 2.0 if TARDE else 0.0

for o in borrar:
    bpy.data.objects.remove(o, do_unlink=True)
log('borrados', len(borrar), '· troncos', len(troncos), '· vecinos', list(vecino_mats))
if sin_reconocer:
    log('sin reconocer (quedan como vienen):', sin_reconocer)

# ---------------------------------------------------------------- árboles de verdad


def coleccion_arbol(nombre):
    carpeta = ASSETS / 'arboles' / nombre
    gltf = carpeta / f'{nombre}.gltf'
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(gltf))
    nuevos = [o for o in bpy.data.objects if o not in antes]
    col = bpy.data.collections.new(f'arbol-{nombre}')
    scene.collection.children.link(col)
    for o in nuevos:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        col.objects.link(o)
    # el alto y la base del modelo
    zs = [caja(o) for o in nuevos if o.type == 'MESH']
    alto = max(h.z for _, h in zs) - min(l.z for l, _ in zs)
    base = min(l.z for l, _ in zs)
    for o in nuevos:
        if o.parent is None:
            o.location.z -= base
    vl = bpy.context.view_layer.layer_collection.children[col.name]
    vl.exclude = True
    return col, alto


arboles = []
# frondosos primero (Jacobo: "los árboles se ven secos"); si no están, los de antes
for nombre in ('tree_small_02', 'island_tree_01', 'jacaranda_tree') if (ASSETS / 'arboles' / 'tree_small_02').exists() else ('jacaranda_tree', 'island_tree_02', 'island_tree_01', 'searsia_lucida'):
    try:
        arboles.append(coleccion_arbol(nombre))
    except Exception as e:  # sin el árbol, se sigue sin él (regla 2)
        log('árbol', nombre, 'falló:', e)
CENTRO = mathutils.Vector(((huella[0].x + huella[1].x) / 2, (huella[0].y + huella[1].y) / 2, 0)) if huella else mathutils.Vector()
if arboles:
    pesos = ([0.45, 0.3, 0.25] if len(arboles) == 3 else [0.4, 0.25, 0.2, 0.15])[: len(arboles)]
    for k, (lo, hi) in enumerate(troncos):
        col, alto = random.choices(arboles, weights=pesos)[0]
        # el alto del árbol del visor: el tronco es como 40 % del árbol
        objetivo = (hi.z - lo.z) / 0.4 * random.uniform(0.85, 1.2)
        e = bpy.data.objects.new(f'arbol-{k}', None)
        e.instance_type = 'COLLECTION'
        e.instance_collection = col
        e.location = ((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)
        e.rotation_euler.z = random.uniform(0, math.tau)
        sc = objetivo / alto
        e.scale = (sc, sc, sc)
        scene.collection.objects.link(e)
    log('árboles', len(troncos))

# ---------------------------------------------------------------- prados y parques llenos (nodos de geometría)


def grupo_de(nombres, clave):
    """una colección con una subcolección por asset (cada mata entera es una instancia)"""
    padre = bpy.data.collections.new(f'grupo-{clave}')
    scene.collection.children.link(padre)
    for n in nombres:
        try:
            col, _ = coleccion_arbol(n)
            padre.children.link(col)
        except Exception as e:
            log('mata', n, 'falló:', e)
    bpy.context.view_layer.layer_collection.children[padre.name].exclude = True
    return padre


def toma(sockets, nombre, tipo):
    """el socket por nombre y tipo (el nodo de valor aleatorio repite nombres: Min/Max de cada tipo)"""
    return next(x for x in sockets if x.name == nombre and x.type == tipo)


def regar(objetos, coleccion, densidad, escala=(0.8, 1.25), radio=220.0, semilla=0, nombre='riego'):
    """reparte la colección sobre las caras de los objetos (solo cerca del edificio: lo lejano lo tapa la
    neblina y no gasta memoria)"""
    if not objetos or coleccion is None or not coleccion.children:
        return
    ng = bpy.data.node_groups.new(nombre, 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = ng.nodes, ng.links
    gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput')
    dist = N.new('GeometryNodeDistributePointsOnFaces')
    dist.inputs['Density'].default_value = densidad
    dist.inputs['Seed'].default_value = int(semilla)
    L.new(gi.outputs[0], dist.inputs['Mesh'])
    # solo se reparte en las caras cerca del edificio (2026-12-12: repartir en todo el terreno y borrar
    # después pedía más de 12 GB de RAM en Colab y el proceso moría con el error 137)
    pos_c = N.new('GeometryNodeInputPosition')
    d_c = N.new('ShaderNodeVectorMath')
    d_c.operation = 'DISTANCE'
    d_c.inputs[1].default_value = CENTRO
    L.new(pos_c.outputs[0], d_c.inputs[0])
    cerca = N.new('FunctionNodeCompare')
    cerca.data_type = 'FLOAT'
    cerca.operation = 'LESS_EQUAL'
    cerca.inputs['B'].default_value = radio + 40
    L.new(d_c.outputs['Value'], cerca.inputs['A'])
    L.new(cerca.outputs['Result'], dist.inputs['Selection'])
    pos = N.new('GeometryNodeInputPosition')
    d = N.new('ShaderNodeVectorMath')
    d.operation = 'DISTANCE'
    d.inputs[1].default_value = CENTRO
    L.new(pos.outputs[0], d.inputs[0])
    cmp_ = N.new('FunctionNodeCompare')
    cmp_.data_type = 'FLOAT'
    cmp_.operation = 'GREATER_THAN'
    cmp_.inputs['B'].default_value = radio
    L.new(d.outputs['Value'], cmp_.inputs['A'])
    dele = N.new('GeometryNodeDeleteGeometry')
    dele.domain = 'POINT'
    L.new(dist.outputs['Points'], dele.inputs['Geometry'])
    L.new(cmp_.outputs['Result'], dele.inputs['Selection'])
    ci = N.new('GeometryNodeCollectionInfo')
    ci.inputs['Collection'].default_value = coleccion
    ci.inputs['Separate Children'].default_value = True
    ci.inputs['Reset Children'].default_value = True
    iop = N.new('GeometryNodeInstanceOnPoints')
    iop.inputs['Pick Instance'].default_value = True
    L.new(dele.outputs['Geometry'], iop.inputs['Points'])
    L.new(ci.outputs[0], iop.inputs['Instance'])
    rr = N.new('FunctionNodeRandomValue')
    rr.data_type = 'FLOAT_VECTOR'
    toma(rr.inputs, 'Max', 'VECTOR').default_value = (0, 0, math.tau)
    rr.inputs['Seed'].default_value = semilla + 1
    L.new(toma(rr.outputs, 'Value', 'VECTOR'), iop.inputs['Rotation'])
    re = N.new('FunctionNodeRandomValue')
    re.data_type = 'FLOAT'
    toma(re.inputs, 'Min', 'VALUE').default_value = escala[0]
    toma(re.inputs, 'Max', 'VALUE').default_value = escala[1]
    re.inputs['Seed'].default_value = semilla + 2
    L.new(toma(re.outputs, 'Value', 'VALUE'), iop.inputs['Scale'])
    ri = N.new('FunctionNodeRandomValue')
    ri.data_type = 'INT'
    toma(ri.inputs, 'Min', 'INT').default_value = 0
    toma(ri.inputs, 'Max', 'INT').default_value = len(coleccion.children) - 1
    ri.inputs['Seed'].default_value = semilla + 3
    L.new(toma(ri.outputs, 'Value', 'INT'), iop.inputs['Instance Index'])
    j = N.new('GeometryNodeJoinGeometry')
    L.new(gi.outputs[0], j.inputs[0])
    L.new(iop.outputs['Instances'], j.inputs[0])
    L.new(j.outputs[0], go.inputs[0])
    for o in objetos:
        mod = o.modifiers.new(nombre, 'NODES')
        mod.node_group = ng


def con_material(*mats):
    return [o for o in scene.objects if o.type == 'MESH' and o.material_slots and o.material_slots[0].material in mats]


try:
    prados = con_material(M['pasto'], M['parque'])
    pasto = grupo_de(['grass_bermuda_01'], 'pasto')
    matas = grupo_de(['shrub_01', 'shrub_02', 'shrub_03', 'shrub_04'], 'matas')
    flores = grupo_de(['periwinkle_plant', 'flower_gazania'], 'flores')
    regar(prados, pasto, PASTO, escala=(0.7, 1.3), radio=RADIO, semilla=11, nombre='pasto')
    # un parque cuidado, no un lote (Jacobo: "en vez de pasto seco, un parque… que se vea premium")
    regar(prados, matas, 0.14, escala=(0.7, 1.5), radio=RADIO, semilla=21, nombre='matas')
    regar(prados, flores, 0.35, escala=(0.9, 1.7), radio=RADIO * 0.7, semilla=31, nombre='flores')
    try:
        # árboles de parque en los prados (zonas verdes vivas, no lotes)
        if (ASSETS / 'arboles' / 'tree_small_02').exists():
            arbolitos = grupo_de(['tree_small_02', 'island_tree_01'], 'arbolitos')
            regar(prados, arbolitos, 0.0016, escala=(0.45, 0.75), radio=RADIO, semilla=61, nombre='arbolitos')
    except Exception as e:
        log('sin arbolitos:', e)
    try:
        bancas = grupo_de(['painted_wooden_bench'], 'bancas')
        regar(prados, bancas, 0.004, escala=(1.0, 1.0), radio=RADIO * 0.6, semilla=51, nombre='bancas')
    except Exception as e:
        log('sin bancas:', e)
    log('prados regados:', len(prados), 'objetos')
except Exception as e:
    log('sin riego:', e)


# ---------------------------------------------------------------- la noche: estelas, ciudad, faroles bajos


def malla(nombre, cajas, mat):
    """un objeto con muchas cajas: [(centro, eje_largo, largo, ancho, alto)]"""
    vs, fs = [], []
    for c, eje, largo, ancho, alto in cajas:
        lado = mathutils.Vector((-eje.y, eje.x, 0)).normalized()
        arriba = mathutils.Vector((0, 0, 1))
        b0 = len(vs)
        for sx in (-0.5, 0.5):
            for sy in (-0.5, 0.5):
                for sz in (-0.5, 0.5):
                    vs.append(c + eje * (sx * largo) + lado * (sy * ancho) + arriba * (sz * alto))
        for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            fs.append(tuple(b0 + i for i in q))
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new(nombre, me)
    o.data.materials.append(mat)
    scene.collection.objects.link(o)
    return o


if NOCHE:
    try:
        # estelas de los carros (foto de exposición larga): sobre las rayas del centro de cada vía
        roja = mat_liso('estela-roja', (1, 0.05, 0.02), emision=((1.0, 0.06, 0.02), 22.0))
        blanca = mat_liso('estela-blanca', (1, 0.9, 0.75), emision=((1.0, 0.88, 0.7), 16.0))
        rojas, blancas = [], []
        for o in con_material(M['raya']):
            me, mw = o.data, o.matrix_world
            for poly in me.polygons:
                if len(poly.vertices) != 4:
                    continue
                v = [mw @ me.vertices[i].co for i in poly.vertices]
                e1, e2 = v[1] - v[0], v[2] - v[1]
                largo, ancho = (e1, e2) if e1.length > e2.length else (e2, e1)
                # solo las rayas discontinuas del centro (las de la cebra son anchas)
                if largo.length < 1.2 or ancho.length > 0.3 or largo.length / max(ancho.length, 1e-3) < 5:
                    continue
                c = sum(v, mathutils.Vector()) / 4
                if (c - CENTRO).length > RADIO * 1.4 or random.random() > 0.7:
                    continue
                eje = largo.normalized()
                lado = mathutils.Vector((-eje.y, eje.x, 0))
                for off, z, lista in ((1.75, 0.72, rojas), (-1.75, 0.58, blancas)):
                    if random.random() < 0.35:
                        continue
                    lista.append((c + lado * off + mathutils.Vector((0, 0, z)), eje, largo.length * random.uniform(2.2, 3.2), 0.07, 0.05))
                    if random.random() < 0.5:  # el otro farol del carro
                        lista.append((c + lado * (off + 0.9) + mathutils.Vector((0, 0, z)), eje, largo.length * random.uniform(2.0, 3.0), 0.06, 0.04))
        malla('estelas-rojas', rojas, roja)
        malla('estelas-blancas', blancas, blanca)
        log('estelas', len(rojas), len(blancas))
    except Exception as e:
        log('sin estelas:', e)
    try:
        # las luces de la ciudad en los cerros
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.1)
        foco = bpy.context.object
        foco.name = 'luz-ciudad'
        foco.data.materials.append(mat_liso('luz-ciudad', (1, 0.8, 0.5), emision=((1.0, 0.7, 0.4), 40.0)))
        luces = bpy.data.collections.new('grupo-ciudad')
        scene.collection.children.link(luces)
        sub = bpy.data.collections.new('luz-ciudad')
        luces.children.link(sub)
        for c in list(foco.users_collection):
            c.objects.unlink(foco)
        sub.objects.link(foco)
        bpy.context.view_layer.layer_collection.children[luces.name].exclude = True
        regar(cerros, luces, 0.004, escala=(0.6, 1.4), radio=5000, semilla=41, nombre='ciudad')
    except Exception as e:
        log('sin luces de ciudad:', e)

try:
    # faroles bajos en los parques (de día se ven como postes oscuros)
    bol = malla('bolardo', [(mathutils.Vector((0, 0, 0.45)), mathutils.Vector((1, 0, 0)), 0.14, 0.14, 0.9)], M['poste'])
    tapa = malla('bolardo-luz', [(mathutils.Vector((0, 0, 0.96)), mathutils.Vector((1, 0, 0)), 0.18, 0.18, 0.12)],
                 mat_liso('bolardo-luz', (0.95, 0.9, 0.8), emision=((1.0, 0.75, 0.45), 30.0 if NOCHE else 12.0 if TARDE else 0.0)))
    tapa.parent = bol
    grupo = bpy.data.collections.new('grupo-bolardos')
    scene.collection.children.link(grupo)
    sub = bpy.data.collections.new('bolardo')
    grupo.children.link(sub)
    for o in (bol, tapa):
        for c in list(o.users_collection):
            c.objects.unlink(o)
        sub.objects.link(o)
    bpy.context.view_layer.layer_collection.children[grupo.name].exclude = True
    regar(con_material(M['parque']), grupo, 0.004, escala=(1.0, 1.0), radio=RADIO, semilla=51, nombre='bolardos')
except Exception as e:
    log('sin bolardos:', e)

# ---------------------------------------------------------------- luces

mundo = bpy.data.worlds.new('cielo')
scene.world = mundo
mundo.use_nodes = True
wn = mundo.node_tree
fondo = wn.nodes['Background']
env = wn.nodes.new('ShaderNodeTexEnvironment')
# la tarde: cielo de foto con nubes doradas (evening_road_01, Poly Haven) si está; si no, el cielo físico
ATARDECER = TARDE and (ASSETS / 'cielos' / 'atardecer.hdr').exists()
env.image = bpy.data.images.load(str(ASSETS / 'cielos' / f'{"noche" if NOCHE else "atardecer" if ATARDECER else "dia"}.hdr'))
mapeo = wn.nodes.new('ShaderNodeMapping')
coord = wn.nodes.new('ShaderNodeTexCoord')
wn.links.new(coord.outputs['Generated'], mapeo.inputs['Vector'])
wn.links.new(mapeo.outputs['Vector'], env.inputs['Vector'])
wn.links.new(env.outputs['Color'], fondo.inputs['Color'])
fondo.inputs['Strength'].default_value = 0.5 if NOCHE else float(arg('--fuerza-cielo', '0.7')) if ATARDECER else 0.75

# el sol del HDRI, de lado sobre la fachada principal (3/4, para que se lea el volumen): se busca el
# píxel más brillante y se gira el cielo
facade = CAMARAS['facade']  # azimut de la fachada en three.js (desde +z hacia +x)
if not NOCHE and (not TARDE or ATARDECER):
    import numpy as np

    img = env.image
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    lum = px.reshape(h, w, 4)[..., :3].sum(-1)
    y, x = np.unravel_index(int(lum.argmax()), lum.shape)
    # en Blender, u=0.5 mira hacia -y; el azimut del sol en el HDRI (desde +x, antihorario)
    sol_hdri = (x / w - 0.5) * math.tau + math.pi
    # dirección de la fachada en Blender: three (sin az, cos az) en xz → Blender (x, -z)
    fx, fy = math.sin(facade), -math.cos(facade)
    fach = math.atan2(fy, fx)
    deseado = fach + math.radians(-float(arg('--giro-sol', '30')) if TARDE else -55)
    mapeo.inputs['Rotation'].default_value[2] = sol_hdri - deseado
    # y un sol de verdad en la misma dirección (sombras nítidas y luz cálida en la fachada)
    alt = math.radians(float(arg('--sol', '24')) if TARDE else max(25.0, (y / h - 0.5) * 180))
    hacia = mathutils.Vector((math.cos(alt) * math.cos(deseado), math.cos(alt) * math.sin(deseado), math.sin(alt)))
    sol = bpy.data.lights.new('sol', 'SUN')
    sol.energy = float(arg('--fuerza-sol', '6.0')) if TARDE else 3.2
    sol.angle = math.radians(0.8)
    sol.color = (1.0, 0.68, 0.42) if TARDE else (1.0, 0.94, 0.86)
    so = bpy.data.objects.new('sol', sol)
    so.rotation_euler = (-hacia).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(so)
    log('sol del HDRI a', round(math.degrees(sol_hdri)), '° · altura', round((y / h - 0.5) * 180), '°')

if TARDE and not ATARDECER:
    # cielo físico (Nishita): el sol a ~9° sobre el horizonte, de lado sobre la fachada; la atmósfera
    # pone el dorado. Un sol de verdad en la misma dirección da las sombras largas y nítidas.
    fx, fy = math.sin(facade), -math.cos(facade)
    deseado = math.atan2(fy, fx) + math.radians(-float(arg('--giro-sol', '30')))
    alt = math.radians(float(arg('--sol', '24')))  # la prueba que le gustó a Jacobo (2026-12-15)
    cielo = wn.nodes.new('ShaderNodeTexSky')
    # Blender 5: MULTIPLE_SCATTERING (antes NISHITA)
    tipos = [i.identifier for i in cielo.bl_rna.properties['sky_type'].enum_items]
    cielo.sky_type = next(x for x in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if x in tipos)
    for k, v in (('sun_disc', False), ('sun_elevation', alt), ('sun_rotation', deseado + math.pi / 2),
                 ('altitude', 2600.0), ('air_density', 1.0), ('aerosol_density', 2.5), ('dust_density', 2.5), ('ozone_density', 1.0)):
        try:
            setattr(cielo, k, v)
        except Exception as e:
            log('cielo', k, e)
    wn.links.new(cielo.outputs['Color'], fondo.inputs['Color'])
    fondo.inputs['Strength'].default_value = float(arg('--fuerza-cielo', '0.1'))
    hacia = mathutils.Vector((math.cos(alt) * math.cos(deseado), math.cos(alt) * math.sin(deseado), math.sin(alt)))
    sol = bpy.data.lights.new('sol', 'SUN')
    sol.energy = float(arg('--fuerza-sol', '6.0'))
    sol.angle = math.radians(0.6)
    sol.color = (1.0, 0.6, 0.34)
    so = bpy.data.objects.new('sol', sol)
    so.rotation_euler = (-hacia).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(so)
    log('atardecer: sol a', round(math.degrees(alt)), '°')

if LUCES and huella:
    # el interior encendido: una luz de área cálida bajo cada losa
    zs = sorted(set(round(z, 2) for z in pisos_z))
    tope = zs[-1] + 3.1
    lo, hi = huella
    for i, z in enumerate(zs):
        techo = (zs[i + 1] if i + 1 < len(zs) else tope) - 0.35
        luz = bpy.data.lights.new(f'piso-{i}', 'AREA')
        luz.shape = 'RECTANGLE'
        luz.size = (hi.x - lo.x) * 0.92
        luz.size_y = (hi.y - lo.y) * 0.92
        luz.energy = 2200 if NOCHE else 700
        luz.color = (1.0, 0.8, 0.6)
        o = bpy.data.objects.new(f'piso-{i}', luz)
        o.location = ((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, techo)
        scene.collection.objects.link(o)
    # los postes: una luz bajo cada farol
    for o in [o for o in scene.objects if o.type == 'MESH' and o.material_slots and o.material_slots[0].material == M['farol']]:
        lo2, hi2 = caja(o)
        luz = bpy.data.lights.new('farol', 'SPOT')
        luz.energy = 900
        luz.spot_size = math.radians(120)
        luz.spot_blend = 0.6
        luz.color = (1.0, 0.75, 0.48)
        luz.shadow_soft_size = 0.2
        p = bpy.data.objects.new('farol', luz)
        p.location = ((lo2.x + hi2.x) / 2, (lo2.y + hi2.y) / 2, lo2.z - 0.15)
        scene.collection.objects.link(p)

# ---------------------------------------------------------------- render

scene.render.engine = 'CYCLES'
cy = scene.cycles
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for tipo in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = tipo
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == tipo]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == tipo
                cy.device = 'GPU'
                log('GPU', tipo, [d.name for d in gpus])
                break
        except Exception:
            continue
except Exception as e:
    log('sin GPU:', e)
cy.samples = MUESTRAS
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.02
cy.use_denoising = True
# OpenImageDenoise en la CPU sirve en cualquier máquina (2026-12-12: en Colab el de OptiX falla con
# "Failed to create OptiX denoiser" y el cuadro no sale)
try:
    cy.denoiser = 'OPENIMAGEDENOISE'
    cy.denoising_use_gpu = False
except Exception:
    pass
cy.max_bounces = 6
cy.glossy_bounces = 3
cy.transmission_bounces = 6
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.blur_glossy = 1.0
cy.sample_clamp_indirect = 8.0
scene.render.use_persistent_data = True
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy' if TARDE else 'AgX - Medium High Contrast'
except Exception as e:
    log('look:', e)
scene.view_settings.exposure = float(arg('--exposicion', '0.6' if NOCHE else '0.45' if TARDE else '0.25'))

orient = CAMARAS['orients'][ORIENT]
scene.render.resolution_x = orient['w']
scene.render.resolution_y = orient['h']
scene.render.resolution_percentage = ESCALA
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 92

# la neblina (Niebla Alta: la sabana a 2.600 m), con la distancia
mundo.mist_settings.start = 160 if TARDE else 110
mundo.mist_settings.depth = 750
mundo.mist_settings.falloff = 'QUADRATIC'
neblina = (0.025, 0.03, 0.045) if NOCHE else (0.72, 0.78, 0.88) if TARDE else (0.70, 0.74, 0.78)
try:
    bpy.context.view_layer.use_pass_mist = True
    arbol_c = bpy.data.node_groups.new('neblina', 'CompositorNodeTree')
    scene.compositing_node_group = arbol_c
    rl = arbol_c.nodes.new('CompositorNodeRLayers')
    mix = arbol_c.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    fuerza = arbol_c.nodes.new('ShaderNodeMath')
    fuerza.operation = 'MULTIPLY'
    fuerza.inputs[1].default_value = 0.4 if NOCHE else 0.3 if TARDE else 0.5
    arbol_c.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    salida_n = arbol_c.nodes.new('NodeGroupOutput')
    arbol_c.links.new(rl.outputs['Mist'], fuerza.inputs[0])
    arbol_c.links.new(fuerza.outputs[0], mix.inputs['Factor'])
    arbol_c.links.new(rl.outputs['Image'], mix.inputs['A'])
    mix.inputs['B'].default_value = (*neblina, 1)
    final = mix.outputs['Result']
    # el brillo alrededor de las luces y del cielo (bloom), como los shaders de los juegos
    # el bloom de Blender 5.2 dejaba la imagen en negro: solo con --bloom 1
    if LUCES and arg('--bloom', '0') == '1':
        try:
            gl = arbol_c.nodes.new('CompositorNodeGlare')
            # Blender 5: el tipo y la calidad son entradas (menús); antes, propiedades del nodo
            for k, v in (('Type', 'Bloom'), ('Quality', 'High')):
                try:
                    if k in gl.inputs:
                        gl.inputs[k].default_value = v
                    else:
                        setattr(gl, {'Type': 'glare_type', 'Quality': 'quality'}[k], v.upper())
                except Exception as e:
                    log('glare', k, e)
            for k, v in (('Threshold', 1.0), ('Strength', 0.6 if TARDE else 0.8), ('Size', 0.6)):
                if k in gl.inputs:
                    gl.inputs[k].default_value = v
            arbol_c.links.new(final, gl.inputs['Image'])
            # Blender 5: la salida Image del nodo dejaba solo los brillos (todo lo demás negro); se suma
            # el brillo (salida Glare) a la imagen
            if 'Glare' in gl.outputs:
                suma = arbol_c.nodes.new('ShaderNodeMix')
                suma.data_type = 'RGBA'
                suma.blend_type = 'ADD'
                suma.inputs['Factor'].default_value = 1.0
                arbol_c.links.new(final, suma.inputs['A'])
                arbol_c.links.new(gl.outputs['Glare'], suma.inputs['B'])
                final = suma.outputs['Result']
            else:
                final = gl.outputs['Image']
            log('bloom listo')
        except Exception as e:
            log('sin bloom:', e)
    arbol_c.links.new(final, salida_n.inputs[0])
    log('neblina lista')
except Exception as e:
    log('sin neblina:', e)

cam_data = bpy.data.cameras.new('guiada')
cam_data.sensor_fit = 'VERTICAL'
cam_data.clip_start = 0.1
cam_data.clip_end = 3000
cam = bpy.data.objects.new('guiada', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam


def b(v):
    """three.js (y arriba) → Blender (z arriba)"""
    return mathutils.Vector((v[0], -v[2], v[1]))


if os.environ.get('BLEND'):
    # la escena armada, para probar la luz sin volver a armarla (pruebas en el PC)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.environ['BLEND']))
    log('guardada', os.environ['BLEND'])
    sys.exit(0)

if os.environ.get('DIAG'):
    # ¿qué tapa el sol? rayos desde el suelo cerca del edificio hacia el sol
    dg = bpy.context.evaluated_depsgraph_get()
    s = next((o for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'SUN'), None)
    if s:
        hacia_sol = s.rotation_euler.to_matrix() @ mathutils.Vector((0, 0, 1))
        log('sol hacia', [round(x, 2) for x in hacia_sol])
        for dx in (-20, 0, 20):
            for dy in (-20, 0, 20):
                o0 = CENTRO + mathutils.Vector((dx, dy, 1.0))
                hit, loc, nor, idx, ob, _ = scene.ray_cast(dg, o0, hacia_sol)
                log('rayo', dx, dy, '→', ob.name if hit else 'cielo', ob.material_slots[0].material.name if hit and ob.material_slots else '', [round(x) for x in loc] if hit else '')
    big = sorted([o for o in scene.objects if o.type == 'MESH'], key=lambda o: -max(o.dimensions))[:8]
    for o in big:
        log('grande', o.name, [round(x) for x in o.dimensions], o.material_slots[0].material.name if o.material_slots else None, o.visible_shadow)
    sys.exit(0)

SALIDA.mkdir(parents=True, exist_ok=True)
for i in CUADROS:
    f = orient['frames'][i]
    pos, tgt = b(f['position']), b(f['target'])
    cam.location = pos
    cam.rotation_euler = (tgt - pos).to_track_quat('-Z', 'Y').to_euler()
    cam_data.angle_y = math.radians(f['fov'])
    scene.render.filepath = str(SALIDA / f'f{i:03d}.jpg')
    t = time.time()
    try:
        bpy.ops.render.render(write_still=True)
    except RuntimeError as e:
        # si el limpiador de ruido falla, el cuadro sale igual sin limpiar (más muestras para compensar)
        if 'denois' not in str(e).lower() or not cy.use_denoising:
            raise
        log('sin limpiador de ruido:', e)
        cy.use_denoising = False
        cy.samples = MUESTRAS * 2
        bpy.ops.render.render(write_still=True)
    log(f'cuadro {i} en {time.time() - t:.1f}s →', scene.render.filepath)
log('listo')
