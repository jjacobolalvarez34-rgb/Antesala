"""Plano ampliado del Colegio Los Arrayanes (ficticio): el de Jacobo corrido 12 m al sur y, al norte del
patio, un bloque con Comedor, Biblioteca y Laboratorio de ciencias; la cancha de microfútbol pasa a
coliseo cubierto. Sale en el mismo formato (JSON en metros) y un SVG con el estilo del original."""
import json, copy, os
AQUI = os.path.dirname(os.path.abspath(__file__))
src = json.load(open(os.path.join(AQUI, 'plano-original.json'), encoding='utf-8'))
D = 12  # profundidad del bloque nuevo
p = copy.deepcopy(src)
p['tamano_total'] = [60, 40 + D]
for a in p['ambientes']: a['y'] += D
for d in p['puertas']: d['y1'] += D; d['y2'] += D
for d in p['aberturas']: d['y1'] += D; d['y2'] += D
ren = {'sala1': 'Preescolar', 'sala2': 'Primaria · Sala 2', 'sala3': 'Primaria · Sala 3', 'sala4': 'Bachillerato · Sala 4', 'sala5': 'Bachillerato · Sala 5', 'cancha': 'Coliseo cubierto'}
for a in p['ambientes']:
    if a['id'] in ren: a['name'] = ren[a['id']]
    if a['id'] == 'cancha': a['cubierta'] = True
    if a['id'] == 'computo': a['name'] = 'Laboratorio de cómputo'
p['ambientes'] = [
    {'id': 'jardin', 'name': 'Huerta', 'x': 0, 'y': 0, 'w': 22, 'h': D, 'kind': 'verde'},
    {'id': 'comedor', 'name': 'Comedor', 'x': 22, 'y': 0, 'w': 14, 'h': D, 'kind': 'salon'},
    {'id': 'biblioteca', 'name': 'Biblioteca', 'x': 36, 'y': 0, 'w': 12, 'h': D, 'kind': 'salon'},
    {'id': 'labs', 'name': 'Laboratorio de ciencias', 'x': 48, 'y': 0, 'w': 12, 'h': D, 'kind': 'salon'},
] + p['ambientes']
p['puertas'] += [{'x1': 28, 'y1': D, 'x2': 30.5, 'y2': D}, {'x1': 41, 'y1': D, 'x2': 43, 'y2': D}, {'x1': 53, 'y1': D, 'x2': 55, 'y2': D}]
p['zonas'] = [
    {'id': 'entrada', 'name': 'Entrada', 'ambientes': ['entrada', 'hall', 'lockers', 'paso']},
    {'id': 'preescolar', 'name': 'Preescolar', 'ambientes': ['sala1', 'jardin']},
    {'id': 'primaria', 'name': 'Primaria', 'ambientes': ['sala2', 'sala3']},
    {'id': 'bachillerato', 'name': 'Bachillerato', 'ambientes': ['sala4', 'sala5']},
    {'id': 'laboratorios', 'name': 'Laboratorios', 'ambientes': ['labs', 'computo']},
    {'id': 'biblioteca', 'name': 'Biblioteca', 'ambientes': ['biblioteca']},
    {'id': 'coliseo', 'name': 'Coliseo y canchas', 'ambientes': ['cancha', 'patio', 'voley']},
    {'id': 'comedor', 'name': 'Comedor', 'ambientes': ['comedor']},
]
p['dia'] = ['entrada', 'preescolar', 'coliseo', 'comedor', 'entrada']
p['nombre'] = 'Colegio Los Arrayanes (ficticio) · plano ampliado'
p['notas'] = src['notas'] + ' Ampliado 2026-12-20: bloque norte (comedor, biblioteca, laboratorio) abierto al patio; la cancha de microfútbol es el coliseo cubierto.'
json.dump(p, open(os.path.join(AQUI, 'plano-ampliado.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# SVG con el estilo del original (18 px por metro)
S, X0, Y0 = 18, 80, 160
F = {'cancha': '#DCE6D2', 'salon': '#F1EEE7', 'entrada': '#F3E6CC', 'servicio': '#E6E1D6', 'circulacion': '#EAE6DC', 'verde': '#CFE0C3'}
Z = {a: z['name'] for z in p['zonas'] for a in z['ambientes']}
ZC = {'Entrada': '#C9A96E', 'Preescolar': '#E3A77B', 'Primaria': '#8FB3C9', 'Bachillerato': '#5E7FA8', 'Laboratorios': '#9B86B8', 'Biblioteca': '#B98D5A', 'Coliseo y canchas': '#7FA06A', 'Comedor': '#C77E6B'}
W, H = 60 * S + 160, (40 + D) * S + 300
o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Jost, Helvetica, Arial, sans-serif">', f'<rect width="100%" height="100%" fill="#FFFFFF"/>',
     '<text x="80" y="100" font-size="30" font-style="italic" font-family="Georgia, serif" fill="#111B33">Colegio Los Arrayanes</text>',
     '<text x="80" y="128" font-size="13" letter-spacing="3" fill="#8C7550">PLANO AMPLIADO · PROPUESTA · DEMO DE ANTESALA</text>']
orden = sorted(p['ambientes'], key=lambda a: (a['id'] == 'voley'))
for a in orden:
    x, y, w, h = X0 + a['x'] * S, Y0 + a['y'] * S, a['w'] * S, a['h'] * S
    sw = 1.5 if a['kind'] in ('circulacion', 'verde') or a['id'] == 'voley' else 3
    fill = '#E9D9B8' if a['id'] == 'voley' else F[a['kind']]
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="#111B33" stroke-width="{sw}"/>')
    z = Z.get(a['id'])
    if z: o.append(f'<rect x="{x+4}" y="{y+4}" width="{w-8}" height="6" fill="{ZC[z]}"/>')
    if a.get('cubierta'):
        for i in range(1, 6): o.append(f'<line x1="{x}" y1="{y + h*i/6}" x2="{x+w}" y2="{y + h*i/6}" stroke="#111B33" stroke-opacity="0.18" stroke-dasharray="6 6"/>')
    if a['name']:
        o.append(f'<text x="{x+w/2}" y="{y+h/2}" font-size="{15 if w > 6*S else 12}" text-anchor="middle" font-style="italic" font-family="Georgia, serif" fill="#111B33">{a["name"]}</text>')
        o.append(f'<text x="{x+w/2}" y="{y+h/2+18}" font-size="11" text-anchor="middle" fill="#5B5B5B">{a["w"]:g} × {a["h"]:g} m</text>')
for d in p['puertas']:
    o.append(f'<line x1="{X0+d["x1"]*S}" y1="{Y0+d["y1"]*S}" x2="{X0+d["x2"]*S}" y2="{Y0+d["y2"]*S}" stroke="#F3E6CC" stroke-width="5"/>')
for d in p['aberturas']:
    o.append(f'<line x1="{X0+d["x1"]*S}" y1="{Y0+d["y1"]*S}" x2="{X0+d["x2"]*S}" y2="{Y0+d["y2"]*S}" stroke="#F1EEE7" stroke-width="5"/><line x1="{X0+d["x1"]*S}" y1="{Y0+d["y1"]*S}" x2="{X0+d["x2"]*S}" y2="{Y0+d["y2"]*S}" stroke="#111B33" stroke-width="1.5" stroke-dasharray="8 6"/>')
# leyenda de zonas
ly = Y0 + (40 + D) * S + 40
o.append(f'<text x="80" y="{ly}" font-size="12" letter-spacing="2" fill="#8C7550">LAS 8 ZONAS QUE SE TOCAN</text>')
for i, (n, c) in enumerate(ZC.items()):
    cx, cy = 80 + (i % 4) * 270, ly + 24 + (i // 4) * 26
    o.append(f'<rect x="{cx}" y="{cy-10}" width="14" height="10" fill="{c}"/><text x="{cx+22}" y="{cy}" font-size="13" fill="#111B33">{n}</text>')
o.append(f'<text x="80" y="{ly+90}" font-size="12" fill="#5B5B5B">Un día: Entrada → Preescolar (salón) → Coliseo y patio (recreo) → Comedor → Entrada (salida). Medidas de ejemplo; colegio ficticio.</text>')
o.append('</svg>')
open(os.path.join(AQUI, 'plano-ampliado.svg'), 'w', encoding='utf-8').write('\n'.join(o))
print('ok', len(p['ambientes']), 'ambientes')
