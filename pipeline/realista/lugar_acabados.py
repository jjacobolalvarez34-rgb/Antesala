"""
Los acabados de un lugar de /e para las fotos (2026-12-22): lo usa lugar_fotos.py. La maqueta del visor es de
colores planos porque se mira desde arriba; a la altura de los ojos se veía vacía. Aquí, sobre EL MISMO modelo
(mismas paredes, ventanas y muebles: regla 9), van materiales con textura, cielo raso con placas y lámparas,
marcos de ventana, libros, cuadernos, morrales, carteleras, plantas y árboles con hojas.

Texturas, cielo y plantas: Poly Haven (CC0). En el PC se leen de D:/Herramientas/assets-polyhaven; donde no
estén (Colab) se bajan de Poly Haven a la carpeta POLYHAVEN. Sin red, quedan los colores lisos.
Nada es al azar entre corridas: la semilla es fija, así una foto y su 360° muestran lo mismo.
"""
import json
import math
import os
import random
import time
import urllib.request

import bmesh
import bpy
from mathutils import Vector

A = os.environ.get('POLYHAVEN', 'D:/Herramientas/assets-polyhaven')
UA = {'User-Agent': 'asset-pipeline/1.0'}
TEXTURAS = ['laminate_floor_02', 'oak_veneer_01', 'leafy_grass']
MODELOS = ['potted_plant_02', 'potted_plant_04']
CIELO = 'meadow_2'
rng = random.Random(7)


# ---------------------------------------------------------------- archivos
def _bajar(url, dest):
    if os.path.exists(dest):
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r, open(dest + '.tmp', 'wb') as f:
        f.write(r.read())
    os.replace(dest + '.tmp', dest)


def _api(nombre):
    with urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{nombre}', headers=UA), timeout=60) as r:
        return json.loads(r.read())


def asegurar():
    """Deja en A lo que haga falta (solo baja lo que no está)."""
    for t in TEXTURAS:
        if any(os.path.exists(f'{A}/tex/{t}/diff{s}.jpg') for s in ('', '_2k')):
            continue
        try:
            f = _api(t)
            for mapa, clave in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')):
                if mapa in f:
                    _bajar(f[mapa]['2k']['jpg']['url'], f'{A}/tex/{t}/{clave}_2k.jpg')
        except Exception as e:
            print('textura', t, e)
    if not os.path.exists(f'{A}/hdri/{CIELO}_4k.hdr'):
        try:
            _bajar(_api(CIELO)['hdri']['4k']['hdr']['url'], f'{A}/hdri/{CIELO}_4k.hdr')
        except Exception as e:
            print('cielo', e)
    for m in MODELOS:
        if os.path.exists(f'{A}/mod/{m}/{m}.gltf'):
            continue
        try:
            g = _api(m)['gltf']['1k']['gltf']
            for rel, inc in g.get('include', {}).items():
                _bajar(inc['url'], f'{A}/mod/{m}/{rel}')
            _bajar(g['url'], f'{A}/mod/{m}/{m}.gltf')
        except Exception as e:
            print('modelo', m, e)


# ---------------------------------------------------------------- materiales
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def liso(nombre, color, rug=0.6, metal=0.0, emision=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    if emision:
        b.inputs['Emission Color'].default_value = (*srgb(color), 1)
        b.inputs['Emission Strength'].default_value = emision
    return m


def pbr(nombre, carpeta, tam, tinte=None, sat=1.0, normal=0.6, rug=None, respaldo='#b9a88c', brillo=1.0):
    """Textura de Poly Haven en metros del mundo (proyección de caja, no necesita UV)."""
    ruta = lambda c: next((p for p in (f'{A}/tex/{carpeta}/{c}_2k.jpg', f'{A}/tex/{carpeta}/{c}.jpg') if os.path.exists(p)), None)
    if not ruta('diff'):
        return liso(nombre, tinte or respaldo, rug or 0.7)
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    pos = n.new('ShaderNodeNewGeometry')
    mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / tam,) * 3
    l.new(pos.outputs['Position'], mp.inputs['Vector'])

    def img(clave, color):
        p = ruta(clave)
        if not p:
            return None
        t = n.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(p, check_existing=True)
        t.image.colorspace_settings.name = 'sRGB' if color else 'Non-Color'
        t.projection, t.projection_blend = 'BOX', 0.2
        l.new(mp.outputs['Vector'], t.inputs['Vector'])
        return t

    hs = n.new('ShaderNodeHueSaturation')
    hs.inputs['Saturation'].default_value = sat
    hs.inputs['Value'].default_value = brillo
    l.new(img('diff', True).outputs['Color'], hs.inputs['Color'])
    salida = hs.outputs['Color']
    if tinte:
        mx = n.new('ShaderNodeMix')
        mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
        mx.inputs['Factor'].default_value = 1
        l.new(salida, mx.inputs['A'])
        mx.inputs['B'].default_value = (*srgb(tinte), 1)
        salida = mx.outputs['Result']
    l.new(salida, b.inputs['Base Color'])
    if rug is None and ruta('rough'):
        l.new(img('rough', False).outputs['Color'], b.inputs['Roughness'])
    else:
        b.inputs['Roughness'].default_value = rug or 0.6
    if ruta('nor') and normal:
        # la normal con proyección de caja se aproxima con relieve desde la imagen (sin tangentes)
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = normal * 0.35
        bp.inputs['Distance'].default_value = 0.004
        bw = n.new('ShaderNodeRGBToBW')
        l.new(img('diff', True).outputs['Color'], bw.inputs['Color'])
        l.new(bw.outputs['Val'], bp.inputs['Height'])
        l.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def tablero_mat():
    """Tablero verde con restos de tiza."""
    m = liso('tablero', '#24453a', 0.75)
    n, l = m.node_tree.nodes, m.node_tree.links
    r = n.new('ShaderNodeTexNoise')
    r.inputs['Scale'].default_value = 1.6
    r.inputs['Detail'].default_value = 9
    pos = n.new('ShaderNodeNewGeometry')
    l.new(pos.outputs['Position'], r.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.42, 0.72
    ramp.color_ramp.elements[0].color = (*srgb('#1f3d33'), 1)
    ramp.color_ramp.elements[1].color = (*srgb('#4d6b60'), 1)
    l.new(r.outputs['Fac'], ramp.inputs['Fac'])
    l.new(ramp.outputs['Color'], n['Principled BSDF'].inputs['Base Color'])
    return m


def vidrio_mat():
    """Vidrio que deja ver afuera limpio y refleja poco."""
    m = bpy.data.materials.new('vidrio-ventana')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out, mix = n.new('ShaderNodeOutputMaterial'), n.new('ShaderNodeMixShader')
    tr, gl = n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeBsdfGlossy')
    tr.inputs['Color'].default_value = (0.95, 0.98, 0.97, 1)
    gl.inputs['Roughness'].default_value = 0.02
    mix.inputs['Fac'].default_value = 0.05  # con Fresnel, la cara de atrás del vidrio reflejaba todo y la ventana salía negra
    l.new(tr.outputs['BSDF'], mix.inputs[1])
    l.new(gl.outputs['BSDF'], mix.inputs[2])
    l.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m


def placas_mat():
    """Cielo raso de placas de 60 × 60 con su perfil."""
    m = liso('cielo-raso', '#f1efe9', 0.95)
    n, l = m.node_tree.nodes, m.node_tree.links
    pos, br = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeTexBrick')
    br.offset = 0
    br.inputs['Scale'].default_value = 1
    br.inputs['Brick Width'].default_value = 0.6
    br.inputs['Row Height'].default_value = 0.6
    br.inputs['Mortar Size'].default_value = 0.011
    br.inputs['Color1'].default_value = (*srgb('#efede7'), 1)
    br.inputs['Color2'].default_value = (*srgb('#e9e6df'), 1)
    br.inputs['Mortar'].default_value = (*srgb('#bdb8ae'), 1)
    l.new(pos.outputs['Position'], br.inputs['Vector'])
    l.new(br.outputs['Color'], n['Principled BSDF'].inputs['Base Color'])
    return m


def terrazo_mat():
    """Piso de terrazo claro en baldosas de 60 cm, como el de tantos colegios de Bogotá."""
    m = liso('terrazo', '#ddd8cd', 0.32)
    n, l = m.node_tree.nodes, m.node_tree.links
    pos = n.new('ShaderNodeNewGeometry')
    granos = n.new('ShaderNodeTexVoronoi')
    granos.inputs['Scale'].default_value = 55
    l.new(pos.outputs['Position'], granos.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, (*srgb('#ddd8cd'), 1)
    e[1].position, e[1].color = 0.62, (*srgb('#c9c1b2'), 1)
    for p, c in ((0.8, '#efebe2'), (0.9, '#a89c8a'), (0.96, '#8b8f92')):
        e.new(p).color = (*srgb(c), 1)
    sep = n.new('ShaderNodeSeparateColor')
    l.new(granos.outputs['Color'], sep.inputs['Color'])
    l.new(sep.outputs['Red'], ramp.inputs['Fac'])
    br = n.new('ShaderNodeTexBrick')
    br.offset = 0
    for k, v in (('Scale', 1), ('Brick Width', 0.6), ('Row Height', 0.6), ('Mortar Size', 0.0025)):
        br.inputs[k].default_value = v
    br.inputs['Mortar'].default_value = (*srgb('#a9a294'), 1)
    l.new(pos.outputs['Position'], br.inputs['Vector'])
    l.new(ramp.outputs['Color'], br.inputs['Color1'])
    l.new(ramp.outputs['Color'], br.inputs['Color2'])
    l.new(br.outputs['Color'], n['Principled BSDF'].inputs['Base Color'])
    return m


def color_por_vertice(nombre, rug=0.7, translucido=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    at = n.new('ShaderNodeVertexColor')
    at.layer_name = 'Color'
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rug
    l.new(at.outputs['Color'], b.inputs['Base Color'])
    if translucido:
        t, mx = n.new('ShaderNodeBsdfTranslucent'), n.new('ShaderNodeMixShader')
        mx.inputs['Fac'].default_value = translucido
        l.new(at.outputs['Color'], t.inputs['Color'])
        l.new(b.outputs['BSDF'], mx.inputs[1])
        l.new(t.outputs['BSDF'], mx.inputs[2])
        l.new(mx.outputs['Shader'], n['Material Output'].inputs['Surface'])
    return m


def ladrillo_mat(nombre, tonos, junta='#9a8b7c'):
    """Ladrillo a la vista de 24 × 6,5 cm, en metros del mundo: en cada cara, las hiladas van horizontales."""
    m = liso(nombre, tonos[0], 0.85)
    n, l = m.node_tree.nodes, m.node_tree.links
    geo, sp, sn = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeSeparateXYZ')
    l.new(geo.outputs['Position'], sp.inputs['Vector'])
    l.new(geo.outputs['True Normal'], sn.inputs['Vector'])
    ab, mayor = n.new('ShaderNodeMath'), n.new('ShaderNodeMath')
    ab.operation, mayor.operation = 'ABSOLUTE', 'GREATER_THAN'
    l.new(sn.outputs['X'], ab.inputs[0])
    l.new(ab.outputs[0], mayor.inputs[0])
    mayor.inputs[1].default_value = 0.7
    mx = n.new('ShaderNodeMix')
    l.new(mayor.outputs[0], mx.inputs['Factor'])
    l.new(sp.outputs['X'], mx.inputs['A'])
    l.new(sp.outputs['Y'], mx.inputs['B'])
    cb = n.new('ShaderNodeCombineXYZ')
    l.new(mx.outputs['Result'], cb.inputs['X'])
    l.new(sp.outputs['Z'], cb.inputs['Y'])
    br = n.new('ShaderNodeTexBrick')
    for k, v in (('Scale', 1), ('Brick Width', 0.25), ('Row Height', 0.075), ('Mortar Size', 0.005), ('Mortar Smooth', 0.2), ('Bias', 0.0)):
        br.inputs[k].default_value = v
    br.inputs['Color1'].default_value = (*srgb(tonos[1]), 1)
    br.inputs['Color2'].default_value = (*srgb(tonos[2]), 1)
    br.inputs['Mortar'].default_value = (*srgb(junta), 1)
    l.new(cb.outputs['Vector'], br.inputs['Vector'])
    # manchas grandes y suaves, para que un muro largo no se vea estampado
    r, hs = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeHueSaturation')
    r.inputs['Scale'].default_value = 0.7
    l.new(geo.outputs['Position'], r.inputs['Vector'])
    rg = n.new('ShaderNodeMapRange')
    rg.inputs['To Min'].default_value, rg.inputs['To Max'].default_value = 0.8, 1.2
    l.new(r.outputs['Fac'], rg.inputs['Value'])
    l.new(rg.outputs['Result'], hs.inputs['Value'])
    l.new(br.outputs['Color'], hs.inputs['Color'])
    l.new(hs.outputs['Color'], n['Principled BSDF'].inputs['Base Color'])
    bp = n.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value, bp.invert = 0.5, 0.004, True
    l.new(br.outputs['Fac'], bp.inputs['Height'])
    l.new(bp.outputs['Normal'], n['Principled BSDF'].inputs['Normal'])
    return m


def ruido_mat(nombre, a, b, escala, rug=0.85, relieve=0.0, metal=0.0):
    """Un color que varía suave entre dos tonos (concreto, tela, agua)."""
    m = liso(nombre, a, rug, metal)
    n, l = m.node_tree.nodes, m.node_tree.links
    pos, r, ramp = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB')
    r.inputs['Scale'].default_value, r.inputs['Detail'].default_value = escala, 8
    l.new(pos.outputs['Position'], r.inputs['Vector'])
    e = ramp.color_ramp.elements
    e[0].position, e[1].position = 0.35, 0.68
    e[0].color, e[1].color = (*srgb(a), 1), (*srgb(b), 1)
    l.new(r.outputs['Fac'], ramp.inputs['Fac'])
    l.new(ramp.outputs['Color'], n['Principled BSDF'].inputs['Base Color'])
    if relieve:
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = relieve, 0.01
        l.new(r.outputs['Fac'], bp.inputs['Height'])
        l.new(bp.outputs['Normal'], n['Principled BSDF'].inputs['Normal'])
    return m


def adoquin_mat(nombre, tonos, junta, ancho, alto):
    """Piso de adoquín visto desde arriba."""
    m = liso(nombre, tonos[0], 0.9)
    n, l = m.node_tree.nodes, m.node_tree.links
    pos, br = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeTexBrick')
    for k, v in (('Scale', 1), ('Brick Width', ancho), ('Row Height', alto), ('Mortar Size', 0.006), ('Mortar Smooth', 0.3)):
        br.inputs[k].default_value = v
    br.inputs['Color1'].default_value, br.inputs['Color2'].default_value = (*srgb(tonos[0]), 1), (*srgb(tonos[1]), 1)
    br.inputs['Mortar'].default_value = (*srgb(junta), 1)
    l.new(pos.outputs['Position'], br.inputs['Vector'])
    l.new(br.outputs['Color'], n['Principled BSDF'].inputs['Base Color'])
    bp = n.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value, bp.invert = 0.4, 0.004, True
    l.new(br.outputs['Fac'], bp.inputs['Height'])
    l.new(bp.outputs['Normal'], n['Principled BSDF'].inputs['Normal'])
    return m


def espejo_mat():
    """El vidrio de la cámara de Gesell: desde la sala con luz es un espejo; desde la sala a oscuras se ve al otro lado."""
    m = vidrio_mat()
    m.name = 'espejo-gesell'
    for x in m.node_tree.nodes:
        if x.type == 'MIX_SHADER':
            x.inputs['Fac'].default_value = 0.62
        if x.type == 'BSDF_TRANSPARENT':
            x.inputs['Color'].default_value = (0.62, 0.66, 0.66, 1)
    return m


# ---------------------------------------------------------------- cajas (una malla por material o por color)
class Cajas:
    """Junta muchas cajas en una sola malla, con color por vértice."""

    CARAS = ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))

    def __init__(self):
        self.v, self.f, self.c = [], [], []

    def caja(self, x0, y0, z0, x1, y1, z1, color='#ffffff'):
        x0, x1, y0, y1 = min(x0, x1), max(x0, x1), min(y0, y1), max(y0, y1)
        k = len(self.v)
        self.v += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        self.f += [tuple(k + i for i in cara) for cara in self.CARAS]
        self.c += [(*srgb(color), 1)] * 8

    def objeto(self, nombre, mat, bisel=0.0):
        if not self.v:
            return None
        me = bpy.data.meshes.new(nombre)
        me.from_pydata(self.v, [], self.f)
        at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        at.data.foreach_set('color', [x for c in self.c for x in c])
        ob = bpy.data.objects.new(nombre, me)
        ob.data.materials.append(mat)
        bpy.context.scene.collection.objects.link(ob)
        if bisel:
            bi = ob.modifiers.new('bisel', 'BEVEL')
            bi.width, bi.segments, bi.limit_method = bisel, 2, 'ANGLE'
        return ob


def islas(ob):
    """Las piezas sueltas de una malla: [(caja del mundo (min, max), índices de vértices)]."""
    me, mw = ob.data, ob.matrix_world
    # las cajas de three traen los vértices repetidos por cara: se unen por posición
    clave, padre = {}, list(range(len(me.vertices)))

    def raiz(i):
        while padre[i] != i:
            padre[i] = padre[padre[i]]
            i = padre[i]
        return i

    for i, v in enumerate(me.vertices):
        k = tuple(round(c, 4) for c in v.co)
        if k in clave:
            padre[raiz(i)] = raiz(clave[k])
        else:
            clave[k] = i
    for e in me.edges:
        padre[raiz(e.vertices[0])] = raiz(e.vertices[1])
    grupos = {}
    for i in range(len(me.vertices)):
        grupos.setdefault(raiz(i), []).append(i)
    out = []
    for g in grupos.values():
        p = [mw @ me.vertices[i].co for i in g]
        out.append((Vector([min(q[k] for q in p) for k in range(3)]), Vector([max(q[k] for q in p) for k in range(3)]), g))
    return out


def quitar(ob, indices):
    if not indices:
        return
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in indices], context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()


# ---------------------------------------------------------------- lo de afuera de un campus
def campus(plano, P, caja, alto, cerrados, concreto):
    """Caminos y plazas como piso de verdad, el remate del edificio abierto y pasto en hojas cerca de donde va la cámara.
    Los colores son los de components/reforma/campus.ts (SUELO)."""
    sc = bpy.context.scene
    camino = adoquin_mat('camino', ('#d3c6ac', '#c9bb9f'), '#a99a7e', 0.4, 0.2)
    borde = ruido_mat('borde', '#b9ab90', '#c4b79d', 3)
    plaza_m = adoquin_mat('plaza', ('#c08663', '#b27852'), '#94664a', 0.21, 0.105)

    def malla(nombre, polis, z, mat):
        v, f = [], []
        for p in polis:
            k = len(v)
            v += [P(x, y, z) for x, y in p]
            f.append(tuple(range(k, k + len(p))))
        me = bpy.data.meshes.new(nombre)
        me.from_pydata(v, [], f)
        me.materials.append(mat)
        sc.collection.objects.link(bpy.data.objects.new(nombre, me))

    def disco(x, y, r, n=48):
        return [(x + r * math.cos(2 * math.pi * k / n), y + r * math.sin(2 * math.pi * k / n)) for k in range(n)]

    def cinta(s, ancho):
        out = []
        for (ax, ay), (bx, by) in zip(s['puntos'], s['puntos'][1:]):
            d = math.hypot(bx - ax, by - ay) or 1
            nx, ny = -(by - ay) / d * ancho / 2, (bx - ax) / d * ancho / 2
            out.append([(ax + nx, ay + ny), (bx + nx, by + ny), (bx - nx, by - ny), (ax - nx, ay - ny)])
        return out + [disco(x, y, ancho / 2, 24) for x, y in s['puntos']]

    # cada camino un pelo más arriba que el anterior: así no se pelean donde se cruzan
    for i, s in enumerate(plano.get('senderos', [])):
        for k, c in enumerate(cinta(s, s['ancho'] + 40)):
            malla('borde', [c], 0.0300 + i * 0.0001 + k * 0.00001, borde)
        for k, c in enumerate(cinta(s, s['ancho'])):
            malla('camino', [c], 0.0330 + i * 0.0001 + k * 0.00001, camino)
    for i, q in enumerate(plano.get('plazas', [])):
        if 'r' in q:
            malla('borde', [disco(q['x'], q['y'], q['r'] + 20)], 0.0385, borde)
            malla('plaza', [disco(q['x'], q['y'], q['r'])], 0.0395, plaza_m)
            for j, g in enumerate((0.72, 0.38)):
                malla('anillo', [disco(q['x'], q['y'], q['r'] * g + 11)], 0.0405 + j * 0.002, camino)
                malla('plaza', [disco(q['x'], q['y'], q['r'] * g - 11)], 0.0415 + j * 0.002, plaza_m)
        else:
            x, y, w, h = q['x'], q['y'], q['w'], q['h']
            malla('borde', [[(x - 20, y - 20), (x + w + 20, y - 20), (x + w + 20, y + h + 20), (x - 20, y + h + 20)]], 0.0382 + i * 0.0001, borde)
            malla('plaza', [[(x, y), (x + w, y), (x + w, y + h), (x, y + h)]], 0.0392 + i * 0.0001, plaza_m)

    # el remate de concreto: la placa que cubre los cuartos y el claustro, con alero (el patio queda abierto)
    techo = Cajas()
    for i, a in enumerate(cerrados):
        x0, y0, x1, y1 = caja(a)
        p, q = P(x0 - 35, y0 - 35), P(x1 + 35, y1 + 35)
        techo.caja(p.x, p.y, alto + 0.01, q.x, q.y, alto + 0.3 + i * 0.0005)
    techo.objeto('remate', concreto)

    # el pasto: matas de hojas alrededor de las cámaras de afuera, menos en caminos, plazas, agua y edificios
    duros = [(q['x'] - 25, q['y'] - 25, q['x'] + q['w'] + 25, q['y'] + q['h'] + 25) for q in plano.get('plazas', []) + plano.get('agua', []) if 'w' in q]
    duros = [d if i < sum('w' in q for q in plano.get('plazas', [])) else (d[0] - 25, d[1] - 25, d[2] + 25, d[3] + 25) for i, d in enumerate(duros)]
    duros += [caja(a) for a in plano['ambientes'] if a.get('tipo') not in ('campus', 'prado', 'patio')]
    redondas = [(q['x'], q['y'], q['r'] + 25) for q in plano.get('plazas', []) if 'r' in q]
    tramos = [(p, q, s['ancho'] / 2 + 24) for s in plano.get('senderos', []) for p, q in zip(s['puntos'], s['puntos'][1:])]

    def libre(x, y):
        if any(a <= x <= c and b <= y <= d for a, b, c, d in duros) or any(math.hypot(x - a, y - b) < r for a, b, r in redondas):
            return False
        for (ax, ay), (bx, by), r in tramos:
            dx, dy = bx - ax, by - ay
            t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy or 1)))
            if math.hypot(x - ax - t * dx, y - ay - t * dy) < r:
                return False
        return True

    r = random.Random(11)
    v, f, c = [], [], []
    for _ in range(46):
        a, d, h = r.uniform(0, 6.283), abs(r.gauss(0, 0.055)), r.uniform(0.035, 0.085)
        x, y, g, w = d * math.cos(a), d * math.sin(a), r.uniform(0, 6.283), r.uniform(0.0016, 0.003)
        ix, iy = r.uniform(-0.03, 0.03), r.uniform(-0.03, 0.03)
        k = len(v)
        v += [(x - w * math.cos(g), y - w * math.sin(g), 0), (x + w * math.cos(g), y + w * math.sin(g), 0), (x + ix, y + iy, h)]
        f.append((k, k + 1, k + 2))
        col = srgb(r.choice(['#6f9448', '#7fa353', '#5c813c', '#8fae62', '#a3a863']))
        c += [(*(q * 0.55 for q in col), 1)] * 2 + [(*col, 1)]
    me = bpy.data.meshes.new('mata-pasto')
    me.from_pydata(v, [], f)
    at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', [x for q in c for x in q])
    me.materials.append(color_por_vertice('hoja-pasto', 0.6, 0.3))
    v, f = [], []
    for a in plano['ambientes']:
        if a.get('tipo') not in ('prado', 'patio') or not a.get('camara'):
            continue
        x0, y0, x1, y1 = caja(a)
        puntos = [(a['camara'][k][0] * 100, a['camara'][k][1] * 100) for k in ('desde', 'pano')]
        # más junto cerca de la cámara; más lejos basta la textura del piso
        for px, py in puntos:
            for radio, dens in ((600, 210), (1400, 70)):
                for _ in range(int(math.pi * (radio / 100) ** 2 * dens)):
                    ang, d = r.uniform(0, 6.283), radio * math.sqrt(r.random())
                    x, y = px + d * math.cos(ang), py + d * math.sin(ang)
                    # el pasto del prado sigue un poco más allá de sus caminos
                    m = 900 if a['tipo'] == 'prado' else -16
                    if not (x0 - m <= x <= x1 + m and y0 - m <= y <= y1 + m) or not libre(x, y):
                        continue
                    p, g, e = P(x, y, 0.024), r.uniform(0, 6.283), r.uniform(0.7, 1.35) * 0.5
                    k = len(v)
                    v += [(p.x + e * math.cos(g + t * math.pi / 2), p.y + e * math.sin(g + t * math.pi / 2), p.z) for t in range(4)]
                    f.append((k, k + 1, k + 2, k + 3))
    base = bpy.data.meshes.new('pasto-puntos')
    base.from_pydata(v, [], f)
    padre = bpy.data.objects.new('pasto-puntos', base)
    padre.instance_type, padre.use_instance_faces_scale = 'FACES', True
    padre.show_instancer_for_render = False
    sc.collection.objects.link(padre)
    hijo = bpy.data.objects.new('mata-pasto', me)
    hijo.parent = padre
    sc.collection.objects.link(hijo)
    print('campus:', len(f), 'matas de pasto', flush=True)


# ---------------------------------------------------------------- todo junto
def aplicar(plano, lugar, P, caja, alto, abiertos):
    """Pone los acabados en la escena ya importada. P(x_cm, y_cm, z_m) y caja(ambiente) son de lugar_fotos.py."""
    t0 = time.time()
    paso = lambda que: print(f'  acabados · {que}: {time.time() - t0:.0f} s', flush=True)
    asegurar()
    paso('archivos')
    sc = bpy.context.scene
    amb = plano['ambientes']
    cerrados = [a for a in amb if a.get('tipo') not in abiertos and not a.get('cubierta')]
    # un campus (docs/UNIVERSIDAD.md): ladrillo, caminos, agua y pasto de verdad; los colegios no pasan por aquí
    uni = any(a.get('tipo') == 'campus' for a in amb)

    roble = pbr('roble', 'oak_veneer_01', 1.2, tinte='#e8d3b2', sat=0.8, rug=0.45, respaldo='#b48a5a')
    claro = pbr('roble-claro', 'oak_veneer_01', 1.2, tinte='#fff0d8', sat=0.55, rug=0.45, brillo=1.35, respaldo='#d8c19a')
    oscuro = pbr('nogal', 'oak_veneer_01', 1.2, tinte='#8f6a4c', sat=0.8, rug=0.45, respaldo='#5a4030')
    muro = liso('muro', '#efeae0', 0.88)  # el estuco con textura se veía como cemento sucio
    listones = pbr('piso-listones', 'laminate_floor_02', 1.8, sat=0.7, normal=0.4, respaldo='#b99c78', brillo=1.1)
    baldosa = terrazo_mat()
    pasto = pbr('pasto', 'leafy_grass', 2.2, tinte='#a3c97c', sat=1.0, rug=0.95, normal=1.0, respaldo='#5d7a45', brillo=1.5)
    metal = liso('metal', '#2b3038', 0.42, 0.6)
    blanco = liso('blanco', '#f3f1ec', 0.45)
    pantalla = liso('pantalla', '#15181d', 0.18)
    tablero, vidrio = tablero_mat(), vidrio_mat()
    plastico = {k: liso('plastico-' + k, c, 0.38) for k, c in {'azul': '#3f6f9f', 'terracota': '#b8573f', 'verde': '#7f9d54'}.items()}

    # --- los materiales de la maqueta (vienen sin nombre): se reconocen por su color
    TABLA = [
        ((0.88, 0.85, 0.80), muro), ((0.49, 0.27, 0.10), roble), ((0.64, 0.48, 0.26), claro),
        ((0.15, 0.08, 0.04), oscuro), ((0.19, 0.10, 0.04), oscuro), ((0.16, 0.08, 0.03), oscuro),
        ((0.04, 0.05, 0.08), metal), ((0.01, 0.02, 0.03), pantalla), ((0.03, 0.07, 0.04), tablero),
        ((0.85, 0.83, 0.78), blanco), ((0.81, 0.79, 0.74), blanco),
        ((0.11, 0.21, 0.39), plastico['azul']), ((0.48, 0.17, 0.11), plastico['terracota']), ((0.21, 0.33, 0.11), plastico['verde']),
    ]
    TELAS = set()
    if uni:
        concreto = ruido_mat('concreto', '#c9c2b4', '#dcd6ca', 1.3, 0.85, 0.15)
        tapete = ruido_mat('tapete', '#cdbfa7', '#ddd0ba', 90, 1.0, 0.5)
        salvia, mostaza = ruido_mat('salvia', '#6d7f73', '#839488', 140, 0.95, 0.4), ruido_mat('mostaza', '#a98a50', '#bd9f66', 140, 0.95, 0.4)
        TELAS = {'salvia', 'mostaza'}
        TABLA += [
            (srgb('#AD5F40'), ladrillo_mat('ladrillo', ('#9c6350', '#a26a56', '#86503f'))), (srgb('#7F432E'), ladrillo_mat('ladrillo-oscuro', ('#74473a', '#7a4c3e', '#633a2f'))),
            (srgb('#D3CCBE'), concreto), (srgb('#2E4258'), liso('ventana-lejos', '#1c2936', 0.06)),
            (srgb('#6FA0AE'), ruido_mat('agua', '#3d5f63', '#456a6c', 2.5, 0.03, 0.06)),
            (srgb('#C99B45'), mostaza), (srgb('#74897A'), salvia), (srgb('#D9CBB4'), tapete),
        ]
    HOJAS = [(0.09, 0.18, 0.07), (0.16, 0.27, 0.09)]
    MADERAS, COLORES = {'roble', 'roble-claro', 'nogal'}, {'plastico-azul', 'plastico-terracota', 'plastico-verde', 'roble-claro', 'nogal'}

    def base(m):
        b = m.node_tree.nodes.get('Principled BSDF') if m and m.use_nodes else None
        if not b or b.inputs['Base Color'].is_linked:
            return None, 1
        return tuple(b.inputs['Base Color'].default_value)[:3], b.inputs['Alpha'].default_value

    cerca = lambda a, b: all(abs(x - y) < 0.012 for x, y in zip(a, b))
    lim = {a['id']: (P(*caja(a)[:2]), P(*caja(a)[2:])) for a in amb}

    def dentro(a, p, m=0.0):
        p0, p1 = lim[a['id']]
        return p0.x - m <= p.x <= p1.x + m and p1.y - m <= p.y <= p0.y + m

    muebles, copas, vidrios, espejos = [], [], [], {}
    for ob in [o for o in bpy.data.objects if o.type == 'MESH']:
        bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
        mn = Vector([min(q[k] for q in bb) for k in range(3)])
        mx = Vector([max(q[k] for q in bb) for k in range(3)])
        # el piso de un ambiente: una lámina de su mismo tamaño
        if mx.z - mn.z < 0.06 and mx.z < 0.3:
            for a in amb:
                p0, p1 = lim[a['id']]
                if abs(mn.x - p0.x) < 0.3 and abs(mx.x - p1.x) < 0.3 and abs(mn.y - p1.y) < 0.3 and abs(mx.y - p0.y) < 0.3:
                    t = a.get('tipo')
                    mat = pasto if t in ('patio', 'huerta', 'campus', 'prado') else listones if t in ('biblioteca', 'preescolar', 'aula', 'consultorio', 'entrevista', 'espera', 'grupo') else baldosa if t not in abiertos else None
                    if mat:
                        ob.data.materials.clear()
                        ob.data.materials.append(mat)
                    break
            if uni and cerca(base(ob.data.materials[0] if ob.data.materials else None)[0] or (9, 9, 9), srgb('#D9CBB4')):
                ob.data.materials[0] = tapete
            continue
        m = ob.data.materials[0] if ob.data.materials else None
        col, alfa = base(m)
        if col is None:
            continue
        if 0.25 < alfa < 0.4 and cerca(col, (0.40, 0.53, 0.64)):
            ob.data.materials[0] = vidrio
            vidrios.append(ob)
            gesell = [x for x in amb if x.get('tipo') == 'observacion']
            if gesell:
                # el vidrio entre las dos salas (el único que no da afuera)
                espejo = len(ob.data.materials)
                ob.data.materials.append(espejo_mat())
                eje = lim[gesell[0]['id']][1].x
                espejos[ob.name] = eje
                p0, p1 = lim[gesell[0]['id']]
                for q in ob.data.polygons:
                    w = ob.matrix_world @ q.center
                    if abs(w.x - eje) < 0.1 and p1.y + 0.1 < w.y < p0.y - 0.1:
                        q.material_index = espejo
            continue
        if any(cerca(col, h) for h in HOJAS):
            copas.append(ob)
            continue
        if alfa < 0.9:
            continue
        for c, nuevo in TABLA:
            if cerca(col, c):
                ob.data.materials[0] = nuevo
                if nuevo is not muro:
                    muebles.append(ob)
                break

    paso('materiales')
    corcho, papel = liso('corcho', '#b98f5f', 0.95), color_por_vertice('papel', 0.85)
    maderas, pintados, marcos = Cajas(), Cajas(), Cajas()

    # --- las bases macizas (en la maqueta son bloques) pasan a ser patas: misma mesa y misma silla por encima
    patas, patas_m = Cajas(), Cajas()
    for ob in muebles:
        nom, fuera = ob.data.materials[0].name, []
        if nom not in ('metal', 'nogal'):
            continue
        for mn, mx, g in islas(ob):
            d = mx - mn
            a = next((x for x in cerrados if dentro(x, (mn + mx) / 2)), None)
            if not a or mn.z > 0.02 or not 0.35 < d.z < 0.78 or min(d.x, d.y) > 0.75:
                continue
            t, lx = a.get('tipo'), d.x > d.y
            if t in ('recepcion', 'neuro', 'entrevista', 'observacion', 'espera', 'consultorio', 'grupo') and not (0.3 < d.x < 0.38 and 0.3 < d.y < 0.38 and d.z < 0.5):
                continue  # ahí las mesas ya traen patas: solo las sillas son bloques
            if nom == 'nogal' and t != 'biblioteca':
                continue  # el escritorio del profesor sí es un mueble cerrado
            if t in ('computo', 'laboratorio') and max(d.x, d.y) > 0.6:
                continue
            fuera += g
            silla = d.z < 0.5
            cj, e = (patas_m, 0.03) if nom == 'nogal' else (patas, 0.014)
            # la base del pupitre es una lámina delgada: las patas van en las esquinas de la tabla
            hx, hy = d.x / 2, d.y / 2
            if t == 'comedor' or (nom == 'metal' and not silla):
                hx, hy = max(hx, 0.17), max(hy, 0.17)
            c = (mn + mx) / 2
            if t != 'comedor' and not silla and nom == 'metal':
                # la lámina va corrida hacia el tablero; la tabla está centrada 10 cm más atrás
                f = {'n': (0, -0.1), 's': (0, 0.1), 'o': (0.1, 0), 'e': (-0.1, 0)}.get(a.get('frente'), (0, 0))
                c = c + Vector((f[0], f[1], 0))
            for sx in (-1, 1):
                for sy in (-1, 1):
                    x, y = c.x + sx * (hx - 0.03), c.y + sy * (hy - 0.03)
                    cj.caja(x - e, y - e, 0, x + e, y + e, mx.z)
            # travesaños arriba, por debajo de la tabla
            for s in (-1, 1):
                y, x = c.y + s * (hy - 0.03), c.x + s * (hx - 0.03)
                cj.caja(c.x - hx + 0.03, y - e * 0.7, mx.z - 0.05, c.x + hx - 0.03, y + e * 0.7, mx.z - 0.015)
                cj.caja(x - e * 0.7, c.y - hy + 0.03, mx.z - 0.05, x + e * 0.7, c.y + hy - 0.03, mx.z - 0.015)
        quitar(ob, fuera)
    # las bancas del comedor, que en la maqueta flotan
    for ob in [o for o in muebles if o.data.materials[0].name == 'roble']:
        for mn, mx, _ in islas(ob):
            d, c = mx - mn, (mn + mx) / 2
            if d.z < 0.06 and 0.4 < mx.z < 0.5 and max(d.x, d.y) > 2 and any(x.get('tipo') == 'comedor' and dentro(x, c) for x in cerrados):
                for sx in (-1, 1):
                    for sy in (-1, 1):
                        x, y = c.x + sx * (d.x / 2 - (0.2 if d.x > d.y else 0.05)), c.y + sy * (d.y / 2 - (0.05 if d.x > d.y else 0.2))
                        patas.caja(x - 0.014, y - 0.014, 0, x + 0.014, y + 0.014, mn.z)
    # las sillas de las mesas de lectura (las mismas de acabados.ts, función biblioteca)
    asientos = Cajas()
    azules = [(mn + mx) / 2 for ob in muebles if ob.data.materials[0].name == 'plastico-azul' for mn, mx, _ in islas(ob)]
    for a in [x for x in cerrados if x.get('tipo') == 'biblioteca']:
        if sum(dentro(a, q, -0.9) for q in azules) > 8:
            continue  # la maqueta ya las trae: dos sillas en el mismo sitio salían negras
        x0, y0, x1, y1 = caja(a)
        for dx in (-1, 1):
            for y in ((y0 + y1) / 2 + 80, (y0 + y1) / 2 + 300):
                for sx in (-1, 1):
                    for sy in (-1, 1):
                        cx_, cy_ = (x0 + x1) / 2 + dx * ((x1 - x0) / 4 - 30) + sx * 50, y + sy * 62
                        p, q = P(cx_ - 20, cy_ - 19), P(cx_ + 20, cy_ + 19)
                        asientos.caja(p.x, p.y, 0.42, q.x, q.y, 0.455)
                        p, q = P(cx_ - 20, cy_ + sy * 17), P(cx_ + 20, cy_ + sy * 20)
                        asientos.caja(p.x, p.y, 0.455, q.x, q.y, 0.82)
                        for ex in (-17, 17):
                            for ey in (-16, 16):
                                p = P(cx_ + ex, cy_ + ey)
                                patas.caja(p.x - 0.013, p.y - 0.013, 0, p.x + 0.013, p.y + 0.013, 0.42)
    asientos.objeto('sillas-lectura', plastico['azul'], 0.006)
    patas.objeto('patas', metal, 0.003)
    patas_m.objeto('patas-madera', oscuro, 0.004)

    # --- la biblioteca: los bloques de color pasan a ser estantes con libros
    LOMOS = ['#7a2f2a', '#25415f', '#c8a45c', '#3f5d46', '#e6dcc6', '#5b3a29', '#8aa0ad', '#a8603c', '#2c2f38', '#d9c7a0', '#6d7f52', '#8c4a55']
    for a in [x for x in amb if x.get('tipo') == 'biblioteca']:
        estantes = []
        for ob in muebles:
            nom, fuera = ob.data.materials[0].name, []
            for mn, mx, g in islas(ob):
                if not dentro(a, (mn + mx) / 2):
                    continue
                d = mx - mn
                if nom == 'roble' and mn.z < 0.05 and d.z > 1.0 and max(d.x, d.y) > 2:
                    estantes.append((mn, mx))
                    fuera += g
                elif nom in COLORES and mn.z > 0.1 and d.z < 0.4 and 0.3 < min(d.x, d.y) < 0.5 and max(d.x, d.y) > 0.8:
                    fuera += g
            quitar(ob, fuera)
        for mn, mx in estantes:
            largo_x = (mx.x - mn.x) > (mx.y - mn.y)
            L0, L1 = (mn.x, mx.x) if largo_x else (mn.y, mx.y)
            F0, F1 = (mn.y, mx.y) if largo_x else (mn.x, mx.x)

            def pon(cj, l0, l1, f0, f1, z0, z1, color='#ffffff'):
                cj.caja(*((l0, f0, z0, l1, f1, z1) if largo_x else (f0, l0, z0, f1, l1, z1)), color)

            medio, top = (F0 + F1) / 2, mx.z
            pon(maderas, L0, L1, medio - 0.012, medio + 0.012, 0, top)  # espaldar
            niveles = max(2, round((top - 0.08) / 0.4))
            alza = (top - 0.08) / niveles
            for k in range(niveles + 1):
                z = 0.08 + k * alza
                pon(maderas, L0, L1, F0, F1, z - 0.025, z)
            n = max(2, round((L1 - L0) / 1.0))
            for k in range(n + 1):
                p = L0 + (L1 - L0) * k / n
                pon(maderas, p - 0.014, p + 0.014, F0, F1, 0, top)
            for k in range(niveles):
                for f0, f1 in ((F0 + 0.02, medio - 0.015), (medio + 0.015, F1 - 0.02)):
                    for c in range(n):
                        x, fin = L0 + (L1 - L0) * c / n + 0.02, L0 + (L1 - L0) * (c + 1) / n - 0.02
                        fin -= rng.choice((0, 0, 0.1, 0.3))
                        while x < fin - 0.05:
                            g = rng.uniform(0.016, 0.048)
                            h = min(alza - 0.05, rng.uniform(0.19, 0.31))
                            z = 0.08 + k * alza
                            pon(pintados, x, x + g, f0 + rng.uniform(0, 0.02), f1 - rng.uniform(0, 0.02), z, z + h, rng.choice(LOMOS))
                            x += g + 0.002

    # --- los muebles: cantos redondeados para que la luz los dibuje, y cosas encima
    CUADERNOS = ['#c9553d', '#2f5d8a', '#e0b04a', '#4c7a56', '#f2efe6', '#7b5aa0']
    for ob in muebles:
        nom = ob.data.materials[0].name
        for mn, mx, _ in islas(ob):
            d, c = mx - mn, (mn + mx) / 2
            a = next((x for x in cerrados if dentro(x, c)), None)
            if not a:
                continue
            t = a.get('tipo')
            # la superficie de un pupitre
            if nom == 'roble' and d.z < 0.06 and 0.68 < mx.z < 0.78 and max(d.x, d.y) < 0.75:
                if rng.random() < 0.72:
                    w, h = (0.21, 0.29) if d.y > d.x else (0.29, 0.21)
                    x, y = c.x + rng.uniform(-0.05, 0.05), c.y + rng.uniform(-0.05, 0.05)
                    pintados.caja(x - w / 2, y - h / 2, mx.z, x + w / 2, y + h / 2, mx.z + 0.014, rng.choice(CUADERNOS))
                    if rng.random() < 0.5:
                        pintados.caja(x - 0.09, y - 0.004, mx.z + 0.014, x + 0.08, y + 0.004, mx.z + 0.022, '#d9a13a')
            # la mesa del comedor: bandejas
            if t == 'comedor' and nom == 'roble' and d.z < 0.06 and 0.68 < mx.z < 0.78 and max(d.x, d.y) > 2:
                lx = d.x > d.y
                for k in range(4):
                    for lado in (-1, 1):
                        if rng.random() < 0.35:
                            continue
                        s, f = (k - 1.5) * 0.6, lado * 0.2
                        x, y = (c.x + s, c.y + f) if lx else (c.x + f, c.y + s)
                        w, h = (0.4, 0.29) if lx else (0.29, 0.4)
                        pintados.caja(x - w / 2, y - h / 2, mx.z, x + w / 2, y + h / 2, mx.z + 0.018, rng.choice(['#c9553d', '#e6dcc6', '#4c7a56']))
                        pintados.caja(x - 0.09, y - 0.09, mx.z + 0.018, x + 0.09, y + 0.09, mx.z + 0.03, '#fbfaf6')
                        pintados.caja(x - 0.05, y - 0.05, mx.z + 0.03, x + 0.05, y + 0.05, mx.z + 0.055, rng.choice(['#d98a3d', '#8aa050', '#b8573f']))
            # la mesa de lectura: un par de libros
            if t == 'biblioteca' and nom == 'nogal' and d.z < 0.06 and max(d.x, d.y) > 1.5:
                for k in range(3):
                    x, y = c.x + rng.uniform(-0.6, 0.6), c.y + rng.uniform(-0.2, 0.2)
                    for j in range(rng.randint(1, 3)):
                        pintados.caja(x - 0.12, y - 0.09, mx.z + j * 0.03, x + 0.12, y + 0.09, mx.z + j * 0.03 + 0.028, rng.choice(LOMOS))
            # el espaldar de una silla: a veces, un morral en el piso
            if t == 'aula' and nom == 'plastico-azul' and mn.z > 0.44 and d.z > 0.3 and rng.random() < 0.3:
                x, y = c.x + (0.34 if d.x > d.y else 0), c.y + (0 if d.x > d.y else 0.34)
                col = rng.choice(['#b8573f', '#24364f', '#4c7a56', '#c99a3a', '#6f4a78'])
                pintados.caja(x - 0.15, y - 0.1, 0.01, x + 0.15, y + 0.1, 0.42, col)
                pintados.caja(x - 0.11, y - 0.14, 0.04, x + 0.11, y + 0.14, 0.24, col)
        for tipo, opt in (('WELD', {'merge_threshold': 0.0004}), ('BEVEL', {'width': 0.045 if nom in TELAS else 0.006, 'segments': 5 if nom in TELAS else 2, 'limit_method': 'ANGLE'})):
            mo = ob.modifiers.new(tipo.lower(), tipo)
            for k, v in opt.items():
                setattr(mo, k, v)

    paso('muebles')
    # --- marcos y parteluces en cada ventana
    for ob in vidrios:
        for mn, mx, _ in islas(ob):
            lx = (mx.x - mn.x) > (mx.y - mn.y)
            l0, l1 = (mn.x, mx.x) if lx else (mn.y, mx.y)
            c = (mn.y + mx.y) / 2 if lx else (mn.x + mx.x) / 2
            if l1 - l0 < 0.3:
                continue

            def barra(u0, u1, z0, z1, g=0.035):
                marcos.caja(*((u0, c - g, z0, u1, c + g, z1) if lx else (c - g, u0, z0, c + g, u1, z1)), '#f3f1ec')

            barra(l0, l1, mn.z, mn.z + 0.05)
            barra(l0, l1, mx.z - 0.05, mx.z)
            n = max(1, round((l1 - l0) / 1.2))
            if ob.name in espejos and abs(c - espejos[ob.name]) < 0.1 and not lx:
                n = 1  # el espejo de Gesell es una sola pieza
            for k in range(n + 1):
                u = l0 + (l1 - l0) * k / n
                barra(max(l0, u - 0.022), min(l1, u + 0.022), mn.z, mx.z)

    # --- cielo raso con placas y lámparas embutidas
    placas, led = placas_mat(), liso('led', '#fff6e6', 0.5, 0, 5.0)
    lamparas = Cajas()
    for a in cerrados:
        me = bpy.data.meshes.new('cielo-raso')
        me.from_pydata([P(x, y, alto) for x, y in a['puntos']], [], [list(range(len(a['puntos'])))])
        ob = bpy.data.objects.new('cielo-raso-' + a['id'], me)
        me.materials.append(placas)
        sc.collection.objects.link(ob)
        p0, p1 = lim[a['id']]
        nx, ny = max(1, round((p1.x - p0.x) / 2.7)), max(1, round((p0.y - p1.y) / 2.7))
        for i in range(0 if a.get('tipo') == 'observacion' else nx):  # la sala de observación va a oscuras
            for j in range(ny):
                # en el módulo de las placas, para que la lámpara reemplace dos
                x = math.floor((p0.x + (p1.x - p0.x) * (i + 0.5) / nx) / 0.6) * 0.6
                y = math.floor((p1.y + (p0.y - p1.y) * (j + 0.5) / ny) / 0.6) * 0.6
                lamparas.caja(x + 0.02, y + 0.02, alto - 0.012, x + 0.58, y + 1.18, alto - 0.004)
        d = bpy.data.lights.new('luz-' + a['id'], 'AREA')
        d.shape, d.size, d.size_y = 'RECTANGLE', (p1.x - p0.x) * 0.8, (p0.y - p1.y) * 0.8
        d.energy, d.color = (0.25 if a.get('tipo') == 'observacion' else 2.6) * (p1.x - p0.x) * (p0.y - p1.y), (1.0, 0.96, 0.9)
        lo = bpy.data.objects.new(d.name, d)
        lo.location = ((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, alto - 0.05)
        lo.visible_camera = False
        sc.collection.objects.link(lo)
    lamparas.objeto('lamparas', led)

    # --- las paredes libres: carteleras, dibujos y zócalo
    def tramos(a, lado):
        """Los pedazos de muro completo de un lado del ambiente, sin puertas ni ventanas, en cm."""
        x0, y0, x1, y1 = caja(a)
        horiz = lado in 'ns'
        eje, ini, fin = {'n': (y0, x0, x1), 's': (y1, x0, x1), 'o': (x0, y0, y1), 'e': (x1, y0, y1)}[lado]
        lleno = []
        for w in plano['paredes']:
            if w.get('alto', 999) < 250:
                continue
            a0, a1, b0, b1 = (w['x'], w['x'] + w['w'], w['y'], w['y'] + w['h']) if horiz else (w['y'], w['y'] + w['h'], w['x'], w['x'] + w['w'])
            if b0 - 15 <= eje <= b1 + 15 and a1 - a0 > 40:
                lleno.append((max(ini + 12, a0), min(fin - 12, a1)))
        huecos = []
        for v in plano['ventanas']:
            p, q = (v['a'][0], v['b'][0]) if horiz else (v['a'][1], v['b'][1])
            e = v['a'][1] if horiz else v['a'][0]
            if abs(e - eje) < 20:
                huecos.append((min(p, q) - 10, max(p, q) + 10))
        out = []
        for s in sorted(t for t in lleno if t[1] - t[0] > 40):
            partes = [s]
            for h in huecos:
                partes = [r for p in partes for r in ((p[0], min(p[1], h[0])), (max(p[0], h[1]), p[1])) if r[1] - r[0] > 40]
            out += partes
        return out

    def en_muro(cj, a, lado, u0, u1, z0, z1, prof0, prof1, color):
        """Una caja pegada al muro: u a lo largo (cm), prof hacia adentro del salón (cm)."""
        x0, y0, x1, y1 = caja(a)
        if lado == 'n':
            p, q = P(u0, y0 + 10 + prof0), P(u1, y0 + 10 + prof1)
        elif lado == 's':
            p, q = P(u0, y1 - 10 - prof0), P(u1, y1 - 10 - prof1)
        elif lado == 'o':
            p, q = P(x0 + 10 + prof0, u0), P(x0 + 10 + prof1, u1)
        else:
            p, q = P(x1 - 10 - prof0, u0), P(x1 - 10 - prof1, u1)
        cj.caja(p.x, p.y, z0, q.x, q.y, z1, color)

    HOJAS_P = ['#fbf8f0', '#f3d9a4', '#cfe0ea', '#e9c4b8', '#d5e2c4', '#fffdf7']
    zocalo, tableros = Cajas(), Cajas()
    for a in cerrados:
        for lado in 'nsoe':
            for u0, u1 in tramos(a, lado):
                en_muro(zocalo, a, lado, u0, u1, 0.0, 0.13 if uni else 0.09, 0, 1.4, '#d8d1c4')
                t = a.get('tipo')
                if uni and u1 - u0 > 110 and t in ('aula', 'computo', 'recepcion', 'circulacion', 'cafeteria') and lado != a.get('frente'):
                    # afiches enmarcados: una franja de color, un título y unas líneas de texto
                    n = max(1, min(3, int((u1 - u0) / 260)))
                    for k in range(n):
                        c = u0 + (u1 - u0) * (k + 0.5) / n
                        fondo, tono = rng.choice(['#f6f2e8', '#e9dfca', '#dfe6e2', '#f4ede0']), rng.choice(['#b8573f', '#24364f', '#c99b45', '#74897a'])
                        en_muro(marcos, a, lado, c - 33, c + 33, 1.12, 2.02, 0, 2.2, '#2b3038')
                        en_muro(pintados, a, lado, c - 30.5, c + 30.5, 1.145, 1.995, 2.2, 2.4, fondo)
                        en_muro(pintados, a, lado, c - 30.5, c + 30.5, 1.6, 1.995, 2.4, 2.5, tono)
                        en_muro(pintados, a, lado, c - 14, c + rng.uniform(4, 20), 1.7, 1.9, 2.5, 2.6, fondo)
                        en_muro(pintados, a, lado, c - 24, c + rng.uniform(2, 18), 1.5, 1.54, 2.4, 2.5, '#2b3038')
                        for j in range(4):
                            en_muro(pintados, a, lado, c - 24, c + rng.uniform(6, 24), 1.42 - j * 0.055, 1.435 - j * 0.055, 2.4, 2.5, '#8b8a84')
                    continue
                if uni and u1 - u0 > 140 and t in ('entrevista', 'espera', 'consultorio', 'grupo', 'biblioteca', 'comedor') and (t, lado) != ('consultorio', 'o'):  # ahí la maqueta ya trae el suyo
                    # dos cuadros de formas simples, a la altura de los ojos
                    n = 2 if u1 - u0 > 260 else 1
                    for k in range(n):
                        c = (u0 + u1) / 2 + (k - (n - 1) / 2) * 92
                        en_muro(maderas, a, lado, c - 36, c + 36, 1.15, 2.05, 0, 3, '#ffffff')
                        en_muro(pintados, a, lado, c - 33.5, c + 33.5, 1.175, 2.025, 3, 3.2, '#f4efe4')
                        cs = rng.sample(['#a9614c', '#33475f', '#c2a468', '#7d8f83', '#d8c7a8'], 3)
                        z = rng.uniform(1.5, 1.7)
                        en_muro(pintados, a, lado, c - 24, c + 24, 1.27, z - 0.12, 3.2, 3.3, cs[0])
                        en_muro(pintados, a, lado, c - 24, c + rng.uniform(-6, 10), z - 0.1, z + 0.1, 3.2, 3.3, cs[1])
                        en_muro(pintados, a, lado, c + rng.uniform(-4, 8), c + 24, z + 0.02, 1.93, 3.2, 3.35, cs[2])
                    continue
                if uni or t not in ('aula', 'preescolar', 'recepcion', 'circulacion') or u1 - u0 < 110:
                    continue
                frente = lado == a.get('frente')
                # en el muro del tablero, solo a los lados: el tablero ocupa el centro
                x0, y0, x1, y1 = caja(a)
                m = (x0 + x1) / 2 if lado in 'ns' else (y0 + y1) / 2
                U = (x1 - x0) if lado in 'ns' else (y1 - y0)
                medio_t = min(U * 0.5, 420) / 2 + 25
                libres = [(u0, min(u1, m - medio_t)), (max(u0, m + medio_t), u1)] if frente else [(u0, u1)]
                for p0, p1 in libres:
                    if p1 - p0 < 90:
                        continue
                    ancho = min(p1 - p0 - 30, 240)
                    c = (p0 + p1) / 2
                    en_muro(tableros, a, lado, c - ancho / 2, c + ancho / 2, 0.98, 1.92, 0, 1.6, '#ffffff')
                    for z0, z1 in ((0.95, 0.99), (1.91, 1.95)):
                        en_muro(maderas, a, lado, c - ancho / 2 - 3, c + ancho / 2 + 3, z0, z1, 0, 3, '#ffffff')
                    u = c - ancho / 2 + 8
                    while u < c + ancho / 2 - 24:
                        for z in (1.04, 1.48):
                            if rng.random() < 0.9:
                                w, h, dz = rng.uniform(19, 24), rng.uniform(0.27, 0.33), rng.uniform(0, 0.05)
                                col = rng.choice(HOJAS_P)
                                en_muro(pintados, a, lado, u, u + w, z + dz, z + dz + h, 1.6, 1.9, col)
                                # el dibujo: dos o tres manchas de color sobre la hoja
                                for _ in range(rng.randint(2, 4)):
                                    du, dh = rng.uniform(2, w - 9), rng.uniform(0.03, h - 0.1)
                                    en_muro(pintados, a, lado, u + du, u + du + rng.uniform(4, 8), z + dz + dh, z + dz + dh + rng.uniform(0.03, 0.09), 1.9, 2.1, rng.choice(CUADERNOS))
                        u += 27
    zocalo.objeto('zocalo', blanco)
    tableros.objeto('carteleras', corcho)

    # --- la recepción: el nombre en el mostrador, una banca y un tapete
    for a in [x for x in amb if x.get('tipo') == 'recepcion']:
        x0, y0, x1, y1 = caja(a)
        cx = (x0 + x1) / 2 + 80
        fuente = bpy.data.curves.new('letrero', 'FONT')
        fuente.body, fuente.size, fuente.extrude, fuente.align_x = lugar['nombre'], 0.2, 0.01, 'CENTER'
        ob = bpy.data.objects.new('letrero', fuente)
        ob.data.materials.append(liso('letras', '#fbf6ea', 0.5))
        ob.location = P(cx, y0 + 121.5, 0.62)
        ob.rotation_euler = (math.pi / 2, 0, 0)  # mira al sur, a quien entra
        if a.get('frente') == 'e':
            # el mostrador contra el muro oriental: mira al occidente
            ob.location, ob.rotation_euler = P(x1 - 121.5, (y0 + y1) / 2 + 80, 0.62), (math.pi / 2, 0, -math.pi / 2)
            fuente.size = 0.17
        sc.collection.objects.link(ob)
        if a.get('frente') != 'e':
            p, q = P(cx - 150, y0 + 170), P(cx + 150, y0 + 330)
            pintados.caja(p.x, p.y, 0.012, q.x, q.y, 0.022, '#2b3a55')
            p, q = P(cx - 140, y0 + 180), P(cx + 140, y0 + 320)
            pintados.caja(p.x, p.y, 0.02, q.x, q.y, 0.025, '#33466a')
        # la banca, contra el muro libre más largo que no sea el del mostrador
        ops = sorted(((u1 - u0, l, u0, u1) for l in ('so' if a.get('frente') == 'e' else 'soe') for u0, u1 in tramos(a, l)), reverse=True)
        if ops and ops[0][0] > 150 and a.get('frente') != 'e':  # con frente, la maqueta ya trae su sala de espera
            _, l, u0, u1 = ops[0]
            c, w = (u0 + u1) / 2, min(ops[0][0] - 40, 200) / 2
            en_muro(maderas, a, l, c - w, c + w, 0.42, 0.47, 8, 48, '#ffffff')
            for s in (-1, 1):
                for f0 in (12, 40):
                    en_muro(marcos, a, l, c + s * (w - 16) - 1.5, c + s * (w - 16) + 1.5, 0, 0.42, f0, f0 + 3, '#2b3038')
        # sobre el mostrador: una pantalla y una pila de carpetas
        if a.get('frente') == 'e':
            p = P(x1 - 85, (y0 + y1) / 2 + 30)
            pintados.caja(p.x - 0.02, p.y - 0.25, 1.2, p.x + 0.01, p.y + 0.25, 1.52, '#1a1d23')
            pintados.caja(p.x - 0.03, p.y - 0.03, 1.1, p.x + 0.02, p.y + 0.03, 1.22, '#1a1d23')
            continue
        p = P(cx + 70, y0 + 85)
        pintados.caja(p.x - 0.25, p.y - 0.02, 1.2, p.x + 0.25, p.y + 0.01, 1.52, '#1a1d23')
        pintados.caja(p.x - 0.03, p.y - 0.03, 1.1, p.x + 0.03, p.y + 0.02, 1.22, '#1a1d23')
        p = P(cx - 80, y0 + 95)
        for k, col in enumerate(('#c9553d', '#e6dcc6', '#2f5d8a')):
            pintados.caja(p.x - 0.15, p.y - 0.11, 1.1 + k * 0.03, p.x + 0.15, p.y + 0.11, 1.128 + k * 0.03, col)

    maderas.objeto('maderas', roble, 0.004)
    pintados.objeto('cosas', papel)
    marcos.objeto('marcos', color_por_vertice('aluminio', 0.4), 0.004)

    paso('paredes')
    # --- matas en las esquinas
    plantas = []
    for m in MODELOS:
        f = f'{A}/mod/{m}/{m}.gltf'
        if not os.path.exists(f):
            continue
        antes = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=f)
        nuevos = [o for o in bpy.data.objects if o not in antes]
        mallas = [o for o in nuevos if o.type == 'MESH']
        if not mallas:
            continue
        pts = [o.matrix_world @ Vector(c) for o in mallas for c in o.bound_box]
        z0, h = min(p.z for p in pts), max(p.z for p in pts) - min(p.z for p in pts)
        cx, cy = (min(p.x for p in pts) + max(p.x for p in pts)) / 2, (min(p.y for p in pts) + max(p.y for p in pts)) / 2
        plantas.append(([(o.data, o.matrix_world.copy()) for o in mallas], z0, h, cx, cy))
        for o in nuevos:
            bpy.data.objects.remove(o, do_unlink=True)

    def mata(x_cm, y_cm, alto_m, k):
        if not plantas:
            return
        from mathutils import Matrix

        piezas, z0, h, cx, cy = plantas[k % len(plantas)]
        e, p = alto_m / h, P(x_cm, y_cm, 0)
        for me, mw in piezas:
            o = bpy.data.objects.new('mata', me)
            o.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(k * 1.7, 4, 'Z') @ Matrix.Scale(e, 4) @ Matrix.Translation((-cx, -cy, -z0)) @ mw
            sc.collection.objects.link(o)

    k = 0
    for a in cerrados:
        x0, y0, x1, y1 = caja(a)
        t = a.get('tipo')
        # lejos de la cámara (que va en una esquina del fondo) y de las puertas: junto a muro lleno
        ESQ = {'recepcion': [(x0 + 60, y0 + 60), (x1 - 60, y0 + 60), (x0 + 60, y1 - 70)], 'biblioteca': [(x0 + 90, y1 - 60), (x1 - 420, y0 + 60)],
               'comedor': [(x0 + 60, y0 + 70), (x1 - 60, y0 + 70)], 'aula': [], 'entrevista': [(x0 + 60, y0 + 70)], 'consultorio': [(x0 + 50, y1 - 60)], 'espera': [(x0 + 60, y1 - 60)], 'grupo': [(x1 - 70, y1 - 70)], 'preescolar': [(x1 - 60, y0 + 60)]}
        for x, y in ESQ.get(t, []):
            k += 1
            mata(x, y, 1.35 if t == 'recepcion' else 1.05, k)

    paso('matas')
    # --- árboles con hojas en lugar de las copas facetadas, y una franja de árboles alrededor del lote
    VERDES = ['#4f6f35', '#5f8040', '#6d8f47', '#456230', '#7a994f']

    # en un campus los árboles son más grandes: más hojas y más chicas, para que no se vean de cartón
    hoja_k = 0.6 if uni else 1

    def follaje(nombre, n, semilla):
        r = random.Random(semilla)
        v, f, c = [], [], []
        racimos = []
        for _ in range(34 if uni else 16):
            d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 0.8))).normalized() * (r.uniform(0.2, 0.72) if uni else r.uniform(0.45, 0.78))
            racimos.append((d, r.uniform(0.24, 0.4)))
        for i in range(n):
            o, rad = racimos[r.randrange(len(racimos))]
            d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized()
            p = o + d * rad * r.uniform(0.75, 1.0)
            t = d.cross(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)))).normalized()
            u = (d + t.cross(d) * r.uniform(-1, 1)).normalized()
            L, W = r.uniform(0.045, 0.075) * hoja_k, r.uniform(0.02, 0.032) * hoja_k
            k0 = len(v)
            v += [p - t * L, p + u * W, p + t * L, p - u * W]
            f.append((k0, k0 + 1, k0 + 2, k0 + 3))
            col = srgb(r.choice(VERDES))
            s = 0.75 + 0.35 * (p.z + 0.8)
            c += [(col[0] * s, col[1] * s, col[2] * s, 1)] * 4
        me = bpy.data.meshes.new(nombre)
        me.from_pydata(v, [], f)
        at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        at.data.foreach_set('color', [x for q in c for x in q])
        me.materials.append(hoja)
        return me

    hoja = color_por_vertice('hoja', 0.55, 0.35)
    corteza = liso('corteza', '#5b4a3a', 0.95)
    formas = [follaje(f'follaje-{i}', 26000 if uni else 9000, i) for i in range(3)]

    def arbol(p, r, zc, i, tronco):
        o = bpy.data.objects.new('arbol', formas[i % 3])
        o.location, o.scale, o.rotation_euler = (p[0], p[1], zc), (r, r, r * 0.86), (0, 0, i * 1.3)
        sc.collection.objects.link(o)
        if tronco:
            bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.05 * r + 0.06, radius2=0.03 * r + 0.03, depth=zc, location=(p[0], p[1], zc / 2))
            bpy.context.object.data.materials.append(corteza)

    # los troncos de la maqueta son postes: en un campus se ven de cerca, así que llevan ramas hasta la copa
    if uni:
        for ob in [o for o in muebles if o.data.materials[0].name == 'nogal']:
            quitar(ob, [v for mn, mx, g in islas(ob) if mn.z < 0.05 and mx.z > 1.0 and max(mx.x - mn.x, mx.y - mn.y) < 0.7
                        and not any(dentro(x, (mn + mx) / 2) for x in cerrados) for v in g])
    ramas = []
    for s in range(3 if uni else 0):
        r, v, f = random.Random(s + 40), [], []

        def vara(p, q, r0, r1, n=7):
            d = (q - p).normalized()
            a = d.cross(Vector((0.3, 1, 0.1))).normalized()
            b, k = d.cross(a), len(v)
            for c, g in ((p, r0), (q, r1)):
                v.extend(c + (a * math.cos(6.2832 * j / n) + b * math.sin(6.2832 * j / n)) * g for j in range(n))
            f.extend((k + j, k + (j + 1) % n, k + n + (j + 1) % n, k + n + j) for j in range(n))

        # de alto 1: el centro de la copa
        a, b = Vector((0, 0, 0)), Vector((r.uniform(-0.02, 0.02), r.uniform(-0.02, 0.02), 0.34))
        c = Vector((r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), 0.62))
        vara(a, b, 0.05, 0.036)
        vara(b, c, 0.036, 0.027)
        vara(c, Vector((c.x * 1.5, c.y * 1.5, 1.1)), 0.027, 0.01)
        for j in range(5):
            g, z = j * 1.257 + r.uniform(-0.4, 0.4), r.uniform(0.5, 0.66)
            p = b.lerp(c, min(1, (z - 0.34) / 0.28))
            q = Vector((math.cos(g) * r.uniform(0.2, 0.34), math.sin(g) * r.uniform(0.2, 0.34), z + r.uniform(0.2, 0.4)))
            vara(p, q, 0.017, 0.006, 5)
        me = bpy.data.meshes.new('ramas')
        me.from_pydata(v, [], f)
        me.polygons.foreach_set('use_smooth', [True] * len(f))
        me.materials.append(corteza)
        ramas.append(me)

    i = 0
    for ob in copas:
        todas = islas(ob)
        for mn, mx, _ in todas:
            i += 1
            c = (mn + mx) / 2
            if mx.z < 1.5:
                # la siembra de la huerta: matas bajas en lugar de los cubos
                lx = (mx.x - mn.x) > (mx.y - mn.y)
                largo, r = max(mx.x - mn.x, mx.y - mn.y), min(mx.x - mn.x, mx.y - mn.y) * 0.62
                for k in range(max(2, round(largo / (r * 1.3)))):
                    u = (k + 0.5) / max(2, round(largo / (r * 1.3))) * largo - largo / 2
                    o = bpy.data.objects.new('siembra', formas[(i + k) % 3])
                    o.location = (c.x + (u if lx else 0), c.y + (0 if lx else u), mn.z + r * 0.45)
                    o.scale, o.rotation_euler = (r, r, r * 0.8), (0, 0, k * 2.1 + i)
                    sc.collection.objects.link(o)
                continue
            if ramas:
                o = bpy.data.objects.new('ramas', ramas[i % 3])
                o.location, o.scale, o.rotation_euler = (c.x, c.y, 0), (c.z, c.z, c.z), (0, 0, i * 2.1)
                sc.collection.objects.link(o)
            arbol((c.x, c.y), (mx.x - mn.x) / 2 * 1.12, c.z, i, False)
        quitar(ob, [v for _, _, g in todas for v in g])
    xs = [q[0] for a in amb for q in a['puntos']]
    ys = [q[1] for a in amb for q in a['puntos']]
    L, H = max(xs) - min(xs), max(ys) - min(ys)
    for lado in range(4):
        n = int((L if lado < 2 else H) / 420)
        for j in range(n):
            u = (j + rng.uniform(0.1, 0.9)) / n
            sep = rng.uniform(900, 2600)
            x, y = {0: (min(xs) + L * u, min(ys) - sep), 1: (min(xs) + L * u, max(ys) + sep), 2: (min(xs) - sep, min(ys) + H * u), 3: (max(xs) + sep, min(ys) + H * u)}[lado]
            p, r = P(x, y), rng.uniform(1.7, 2.9) * (1.5 if uni else 1)
            i += 1
            arbol((p.x, p.y), r, r * 1.25 + rng.uniform(0.6, 1.4), i, True)

    if uni:
        campus(plano, P, caja, alto, cerrados, concreto)
    paso('árboles')
    # --- el terreno y el cielo real (el sol lo pone la lámpara)
    me = bpy.data.meshes.new('terreno')
    m = 6000
    me.from_pydata([P(min(xs) - m, min(ys) - m, -0.04), P(max(xs) + m, min(ys) - m, -0.04), P(max(xs) + m, max(ys) + m, -0.04), P(min(xs) - m, max(ys) + m, -0.04)], [], [(0, 1, 2, 3)])
    me.materials.append(pasto)
    sc.collection.objects.link(bpy.data.objects.new('terreno', me))
    f = f'{A}/hdri/{CIELO}_4k.hdr'
    mundo = bpy.data.worlds.new('cielo')
    sc.world = mundo
    mundo.use_nodes = True
    n, l = mundo.node_tree.nodes, mundo.node_tree.links
    bg = n.get('Background') or n.new('ShaderNodeBackground')
    if os.path.exists(f):
        env = n.new('ShaderNodeTexEnvironment')
        env.image = bpy.data.images.load(f)
        tope = n.new('ShaderNodeMix')
        tope.data_type, tope.blend_type = 'RGBA', 'DARKEN'
        tope.inputs['Factor'].default_value = 1
        tope.inputs['B'].default_value = (6, 6, 6, 1)
        l.new(env.outputs['Color'], tope.inputs['A'])
        l.new(tope.outputs['Result'], bg.inputs['Color'])
    else:
        bg.inputs['Color'].default_value = (0.45, 0.62, 0.85, 1)
    bg.inputs['Strength'].default_value = 1.5
    sol = bpy.data.lights.new('sol', 'SUN')
    sol.energy, sol.angle, sol.color = 6.0, math.radians(0.8), (1.0, 0.94, 0.85)
    so = bpy.data.objects.new('sol', sol)
    so.rotation_euler = (math.radians(54), 0, math.radians(-28))  # desde el sur: entra por las ventanas de los salones
    sc.collection.objects.link(so)
    print('acabados:', len(muebles), 'muebles,', len(vidrios), 'ventanas,', i, 'árboles', flush=True)
