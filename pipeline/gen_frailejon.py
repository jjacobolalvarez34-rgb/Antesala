"""Demo de glamping (D-083, D-101): Frailejón, domos frente al embalse de Tominé (ficticio).

Genera, desde una sola fuente, los planos de las 6 unidades (cm, CONTENIDO.md §4), el mapa del
terreno (plans/terreno.svg), las unidades y sus fotos en hotel.json, y la vista guiada del terreno
(media/guiada/manifest.json: la foto aérea con el contorno de cada unidad). Así el mapa, los pines,
las fichas y el 3D no se pueden contradecir (regla 9).

Los domos tienen planta redonda: se dibujan con sus espacios y sin muros (el plano y el 3D solo
hacen muros rectos); por eso su ficha no ofrece la maqueta 3D.

Fotos: media/fotos/<nombre>.jpg. Mientras no exista una foto se usa un marcador sobrio
(media/fotos/<nombre>.svg, con el nombre de lo que va ahí), nunca el render de juguete.

Uso: python pipeline/gen_frailejon.py content/hotels/frailejon
"""
import json
import math
import os
import sys

ROOT = sys.argv[1]


def area(pts):
    a = 0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        a += x1 * y2 - x2 * y1
    return round(abs(a) / 2 / 10000, 1)


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


class Plan:
    def __init__(self, title, w, h):
        self.title, self.w, self.h = title, w, h
        self.walls, self.spaces, self.openings, self.furniture = [], [], [], []
        self.roof = None

    def wall(self, x0, y0, x1, y1):
        self.walls.append((min(x0, x1), min(y0, y1), abs(x1 - x0), abs(y1 - y0)))

    def perimeter(self, w, d, t=15):
        self.wall(0, 0, w, t)
        self.wall(0, d - t, w, d)
        self.wall(0, 0, t, d)
        self.wall(w - t, 0, w, d)

    def space(self, id, pts, finish='madera'):
        self.spaces.append((id, pts, finish))

    def door(self, x0, y0, x1, y1):
        self.openings.append(('door', min(x0, x1), min(y0, y1), abs(x1 - x0), abs(y1 - y0)))

    def window(self, x0, y0, x1, y1):
        self.openings.append(('window', min(x0, x1), min(y0, y1), abs(x1 - x0), abs(y1 - y0)))

    def item(self, item, x0, y0, x1, y1, back=None):
        self.furniture.append((item, min(x0, x1), min(y0, y1), abs(x1 - x0), abs(y1 - y0), back))

    def svg(self):
        r = round
        roof = f' data-roof="{self.roof}"' if self.roof else ''
        out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}"{roof}>', f'  <title>{self.title}</title>', '  <g id="walls">']
        out += [f'    <rect x="{r(x)}" y="{r(y)}" width="{r(w)}" height="{r(h)}"/>' for x, y, w, h in self.walls]
        out += ['  </g>', '  <g id="spaces">']
        for id, pts, finish in self.spaces:
            p = ' '.join(f'{r(x)},{r(y)}' for x, y in pts)
            out.append(f'    <polygon id="{id}" data-finish="{finish}" points="{p}"/>')
        out += ['  </g>', '  <g id="openings">']
        out += [f'    <rect data-type="{t}" x="{r(x)}" y="{r(y)}" width="{r(w)}" height="{r(h)}"/>' for t, x, y, w, h in self.openings]
        out += ['  </g>', '  <g id="furniture">']
        for item, x, y, w, h, back in self.furniture:
            b = f' data-back="{back}"' if back else ''
            out.append(f'    <rect data-item="{item}"{b} x="{r(x)}" y="{r(y)}" width="{r(w)}" height="{r(h)}"/>')
        out += ['  </g>', '</svg>', '']
        return '\n'.join(out)


# ------------------------------------------------------------------ unidades

def circle(cx, cy, r, n=48):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def clip(poly, x0, y0, x1, y1):
    """polígono ∩ rectángulo (Sutherland–Hodgman)"""
    def cut(pts, inside, inter):
        out = []
        for i in range(len(pts)):
            a, b = pts[i - 1], pts[i]
            if inside(b):
                if not inside(a):
                    out.append(inter(a, b))
                out.append(b)
            elif inside(a):
                out.append(inter(a, b))
        return out

    def ix(x):
        return lambda a, b: (x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))

    def iy(y):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y)

    pts = cut(poly, lambda p: p[0] >= x0, ix(x0))
    pts = cut(pts, lambda p: p[0] <= x1, ix(x1))
    pts = cut(pts, lambda p: p[1] >= y0, iy(y0))
    pts = cut(pts, lambda p: p[1] <= y1, iy(y1))
    out = []
    for x, y in pts:
        q = (round(x), round(y))
        if not out or out[-1] != q:  # sin puntos repetidos: confunden el lugar de la etiqueta
            out.append(q)
    if len(out) > 1 and out[0] == out[-1]:
        out.pop()
    return out


def domo_duplex(name):
    D = 760
    R = D / 2
    c = circle(R, R, R)
    p = Plan(f'{name} · plano en centímetros (domo de 7,6 m)', D, D + 300)
    p.space('altillo', clip(c, 250, 0, D, R))
    p.space('bano', clip(c, 0, 0, 250, R), 'baldosa')
    p.space('sala', clip(c, 0, R, D, D))
    p.space('terraza', rect(130, D, 630, D + 300), 'deck')
    # el baño cerrado: tabiques hasta la cúpula y puerta hacia el altillo (no un inodoro junto a la cama)
    p.wall(245, 0, 255, 385)
    p.wall(0, 375, 255, 385)
    p.door(245, 110, 255, 190)
    p.roof = 'domo'
    p.item('bed', 420, 90, 580, 290, 'n')
    p.item('nightstand', 370, 90, 410, 130)
    p.item('nightstand', 590, 90, 630, 130)
    p.item('shower', 80, 120, 170, 210)
    p.item('toilet', 190, 260, 230, 310, 's')
    p.item('sink', 60, 260, 120, 330)
    p.item('stairs', 600, 400, 680, 560)
    p.item('sofa', 160, 470, 250, 650, 'w')
    p.item('coffee', 290, 520, 360, 610)
    p.item('rug', 270, 450, 470, 680)
    p.item('armchair', 480, 600, 560, 680)
    p.item('bathtub', 240, D + 60, 420, D + 220)
    p.item('armchair', 470, D + 90, 550, D + 170)
    spaces = [
        ('altillo', 'Dormitorio en el altillo', 'dormitorio', 'Cama king en el altillo, bajo la cúpula, con cobijas de lana para las noches frías.', ['Cama king', 'Cobijas de lana', 'Lámparas de noche']),
        ('sala', 'Sala con chimenea', 'sala', 'Sofá frente al ventanal y chimenea de leña para las noches frías.', ['Chimenea', 'Sofá', 'Ventanal al embalse']),
        ('bano', 'Baño', 'bano', 'Ducha caliente y lavamanos sobre mueble de madera.', ['Ducha', 'Toallas']),
        ('terraza', 'Terraza con jacuzzi', 'terraza', 'Jacuzzi caliente en la terraza, frente al embalse.', ['Jacuzzi caliente', 'Sillas de exterior']),
    ]
    return p, spaces


def domo_doble(name):
    D = 640
    R = D / 2
    c = circle(R, R, R)
    p = Plan(f'{name} · plano en centímetros (domo de 6,4 m)', D, D + 220)
    # el dormitorio va del lado del deck, frente al ventanal redondo de la cúpula (D-101): el baño y
    # el rincón de estar quedan al fondo. Antes el ventanal daba al baño (2026-12-06)
    p.space('dormitorio', clip(c, 0, 240, D, D))
    p.space('bano', clip(c, 0, 0, R, 240), 'baldosa')
    p.space('estar', clip(c, R, 0, D, 240))
    p.space('terraza', rect(120, D, 520, D + 220), 'deck')
    p.wall(0, 235, 325, 245)
    p.wall(315, 0, 325, 245)
    p.door(200, 235, 280, 245)
    p.roof = 'domo'
    p.item('bed', 240, 270, 400, 470, 'n')
    p.item('nightstand', 190, 270, 230, 310)
    p.item('nightstand', 410, 270, 450, 310)
    p.item('rug', 220, 470, 420, 560)
    p.item('shower', 90, 130, 180, 220)
    p.item('toilet', 220, 60, 260, 110, 'n')
    p.item('sink', 250, 150, 310, 215, 'e')
    p.item('armchair', 380, 120, 460, 200)
    p.item('coffee', 470, 120, 530, 180)
    p.item('armchair', 190, D + 60, 270, D + 140)
    p.item('armchair', 370, D + 60, 450, D + 140)
    spaces = [
        ('dormitorio', 'Dormitorio', 'dormitorio', 'Cama queen frente al ventanal: se amanece mirando el embalse.', ['Cama queen', 'Ventanal al embalse', 'Calefactor']),
        ('estar', 'Rincón de estar', 'sala', 'Dos sillas y una mesa al fondo del domo, para el café.', ['Sillas de lectura', 'Cafetera']),
        ('bano', 'Baño', 'bano', 'Ducha caliente.', ['Ducha', 'Toallas']),
        ('terraza', 'Terraza al embalse', 'terraza', 'Deck de madera con la mejor vista al Tominé.', ['Deck de madera', 'Sillas de exterior']),
    ]
    return p, spaces


def carpa(name):
    W, Dp = 520, 700
    p = Plan(f'{name} · plano en centímetros', W, Dp + 200)
    p.perimeter(W, Dp)
    p.wall(15, 470, 240, 480)
    p.wall(230, 480, 240, 685)
    p.space('dormitorio', [(15, 15), (505, 15), (505, 685), (240, 685), (240, 470), (15, 470)])
    p.space('bano', rect(15, 480, 230, 685), 'baldosa')
    p.space('terraza', rect(80, Dp, 440, Dp + 200), 'deck')
    p.window(60, 0, 460, 15)
    p.window(505, 120, 520, 400)
    p.window(0, 120, 15, 400)
    p.door(230, 520, 240, 600)
    p.door(330, 685, 430, 700)
    p.item('bed', 180, 60, 340, 260, 'n')
    p.item('nightstand', 130, 60, 170, 100)
    p.item('nightstand', 350, 60, 390, 100)
    p.item('rug', 160, 260, 360, 360)
    p.item('armchair', 380, 500, 460, 580)
    p.item('shower', 15, 590, 110, 685)
    p.item('toilet', 150, 630, 190, 685, 's')
    p.item('sink', 15, 490, 70, 570, 'w')
    p.item('armchair', 150, Dp + 50, 230, Dp + 130)
    p.item('armchair', 290, Dp + 50, 370, Dp + 130)
    spaces = [
        ('dormitorio', 'Dormitorio panorámico', 'dormitorio', 'Lona con ventanales a tres lados: el páramo y el embalse alrededor de la cama.', ['Cama queen', 'Ventanales a tres lados', 'Calefactor']),
        ('bano', 'Baño', 'bano', 'Ducha caliente.', ['Ducha', 'Toallas']),
        ('terraza', 'Deck', 'terraza', 'Deck de madera frente al embalse.', ['Deck de madera', 'Sillas de exterior']),
    ]
    return p, spaces


def cabana(name):
    W, D = 920, 800
    p = Plan(f'{name} · plano en centímetros', W, D + 200)
    p.perimeter(W, D)
    p.wall(380, 15, 390, 370)          # alcoba principal | baño
    p.wall(600, 15, 610, 370)          # baño | alcoba 2
    p.wall(15, 360, 390, 370)
    p.wall(600, 360, 905, 370)
    p.wall(390, 260, 600, 270)         # baño
    p.wall(610, 370, 620, 600)         # cocina, abierta abajo
    p.space('alcoba', rect(15, 15, 380, 360))
    p.space('bano', rect(390, 15, 600, 260), 'baldosa')
    p.space('alcoba-2', rect(610, 15, 905, 360))
    p.space('sala', [(390, 270), (600, 270), (600, 370), (610, 370), (610, 785), (15, 785), (15, 370), (390, 370)])
    p.space('cocina', rect(620, 370, 905, 785), 'piedra')
    p.space('porche', rect(200, D, 720, D + 200), 'deck')
    p.door(290, 360, 370, 370)
    p.door(620, 360, 700, 370)
    p.door(450, 260, 530, 270)
    p.door(420, 785, 510, 800)         # entrada, desde el porche
    p.window(80, 0, 300, 15)
    p.window(700, 0, 860, 15)
    p.window(905, 100, 920, 300)
    p.window(440, 0, 560, 15)
    p.window(60, 785, 380, 800)
    p.window(0, 450, 15, 700)
    p.window(905, 450, 920, 650)
    p.window(680, 785, 860, 800)
    p.item('bed', 15, 100, 215, 280, 'w')
    p.item('nightstand', 15, 50, 60, 95)
    p.item('nightstand', 15, 285, 60, 330)
    p.item('wardrobe', 320, 30, 380, 250, 'e')
    p.item('bed', 610, 40, 800, 130, 'w')
    p.item('bed', 610, 170, 800, 260, 'w')
    p.item('nightstand', 610, 135, 655, 165)
    p.item('shower', 390, 15, 490, 115)
    p.item('sink', 520, 20, 600, 110, 'e')
    p.item('toilet', 400, 200, 440, 255, 's')
    p.item('sofa', 60, 420, 300, 505, 'n')
    p.item('coffee', 130, 560, 250, 640)
    p.item('armchair', 330, 560, 410, 640)
    p.item('rug', 90, 530, 300, 680)
    p.item('table', 400, 600, 560, 690)
    p.item('chair', 410, 560, 450, 600, 's')
    p.item('chair', 510, 560, 550, 600, 's')
    p.item('chair', 410, 690, 450, 730, 'n')
    p.item('chair', 510, 690, 550, 730, 'n')
    p.item('kitchen', 845, 400, 905, 780, 'e')
    p.item('island', 700, 500, 780, 700)
    p.item('bench', 230, 930, 430, 985, 's')
    p.item('chair', 500, 900, 560, 960, 's')
    p.item('chair', 590, 900, 650, 960, 's')
    p.item('plant', 210, 820, 260, 870)
    spaces = [
        ('alcoba', 'Alcoba principal', 'dormitorio', 'Cama king y ventana al bosque.', ['Cama king', 'Clóset', 'Cobijas de lana']),
        ('alcoba-2', 'Alcoba de los niños', 'dormitorio', 'Dos camas sencillas.', ['Dos camas sencillas', 'Mesa de noche']),
        ('sala', 'Sala y comedor', 'sala', 'Sala con chimenea de leña y comedor para seis.', ['Chimenea', 'Sofá', 'Comedor para seis']),
        ('cocina', 'Cocina', 'cocina', 'Cocina completa con isla, abierta a la sala.', ['Cocina completa', 'Isla', 'Nevera']),
        ('bano', 'Baño', 'bano', 'Baño entre las dos alcobas.', ['Ducha', 'Toallas']),
        ('porche', 'Porche', 'terraza', 'Porche de madera hacia la fogata.', ['Banca', 'Dos sillas']),
    ]
    return p, spaces


# ------------------------------------------------------------------ fotos
# Una foto por cosa; las unidades del mismo tipo comparten fotos (el mismo diseño).
PHOTO_ALT = {
    'aereo-terreno': 'El terreno de Frailejón visto desde arriba, a la hora dorada',
    'domo-exterior-dia': 'Un domo de Frailejón por fuera, de día',
    'domo-exterior-noche': 'Un domo de Frailejón encendido, de noche',
    'domo-interior': 'Interior de un domo',
    'domo-bano': 'Baño de un domo',
    'domo-jacuzzi-terraza': 'Terraza con jacuzzi frente al embalse',
    'vista-embalse': 'La vista al embalse de Tominé desde un domo',
    'carpa-interior': 'Interior de la carpa panorámica',
    'cabana-interior': 'Interior de la cabaña familiar',
    'fogata': 'La fogata de la noche',
    'restaurante': 'El restaurante',
    'mirador': 'El mirador sobre el embalse',
}
LABEL = {
    'aereo-terreno': 'El terreno', 'domo-exterior-dia': 'Domo de día', 'domo-exterior-noche': 'Domo de noche',
    'domo-interior': 'Interior del domo', 'domo-bano': 'Baño del domo', 'domo-jacuzzi-terraza': 'Terraza con jacuzzi',
    'vista-embalse': 'Vista al embalse', 'carpa-interior': 'La carpa', 'cabana-interior': 'La cabaña',
    'fogata': 'Fogata', 'restaurante': 'Restaurante', 'mirador': 'Mirador',
}


def placeholder(name, w=1600, h=1000):
    """marcador sobrio con los colores de Frailejón (tinta y acento), sin brillos ni degradados"""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">\n'
        f'  <rect width="{w}" height="{h}" fill="#1B1D1A"/>\n'
        f'  <rect x="40" y="40" width="{w - 80}" height="{h - 80}" fill="none" stroke="#B8BC92" stroke-opacity=".35"/>\n'
        f'  <line x1="{w / 2 - 60}" y1="{h / 2 + 46}" x2="{w / 2 + 60}" y2="{h / 2 + 46}" stroke="#B8BC92" stroke-opacity=".7"/>\n'
        f'  <text x="{w / 2}" y="{h / 2}" text-anchor="middle" font-family="Instrument Serif, Georgia, serif" font-size="72" letter-spacing="4" fill="#F1EFE8">{LABEL[name]}</text>\n'
        f'  <text x="{w / 2}" y="{h / 2 + 100}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" letter-spacing="8" fill="#B8BC92">FRAILEJÓN · IMAGEN EN PREPARACIÓN</text>\n'
        '</svg>\n'
    )


def aerial_map(units, pois):
    """Mientras no llega la foto aérea: un plano ilustrado del terreno con la misma proyección que
    la foto (los pines caen igual). Colores planos de Frailejón, sin texto: los nombres van en los pines."""
    W, H = AER_W, AER_H
    ink, line, ground, water = '#1B1D1A', '#B8BC92', '#22261F', '#26302E'
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
           f'  <rect width="{W}" height="{H}" fill="{ground}"/>']
    # curvas de nivel: el terreno sube hacia el occidente
    for i, (cx, cy, rx, ry) in enumerate([(300, 520, 620, 420), (320, 520, 500, 330), (340, 515, 380, 250),
                                         (360, 510, 270, 175), (380, 505, 170, 110), (1150, 760, 520, 260), (1160, 770, 360, 170)]):
        out.append(f'  <ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="none" stroke="{line}" stroke-opacity="{0.07 + 0.015 * (i % 5):.3f}" stroke-width="1.5"/>')
    # el embalse de Tominé, al norte (de ahí la vista de los domos)
    out.append(f'  <path d="M0 0 H{W} V70 C{W - 260} 110 {W - 520} 60 {W - 820} 92 C{W - 1100} 120 {W - 1350} 72 0 104 Z" fill="{water}"/>')
    out.append(f'  <path d="M0 104 C250 72 500 120 780 92 C1080 60 1340 110 {W} 70" fill="none" stroke="{line}" stroke-opacity=".35"/>')
    # la laguna y el bosque de encenillos (donde están en el 3D)
    out.append(f'  <ellipse cx="1385" cy="237" rx="105" ry="64" fill="{water}" stroke="{line}" stroke-opacity=".3"/>')
    import random
    rnd = random.Random(7)
    for _ in range(140):
        x, y = rnd.gauss(360, 95), rnd.gauss(570, 105)
        out.append(f'  <circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(5, 11):.1f}" fill="#2C3327" stroke="{line}" stroke-opacity=".12"/>')
    # senderos: de la entrada (sur) al restaurante, la fogata y cada alojamiento
    def c(pts):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        return to_img((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
    hub = c([p for pid, _, pts, _, _ in pois if pid == 'fogata' for p in pts])
    rest = c([p for pid, _, pts, _, _ in pois if pid == 'restaurante' for p in pts])
    trails = [((rest[0], H), rest), (rest, hub)] + [(hub, c(pts)) for _, pts in units] + [(hub, c([p for pid, _, pts, _, _ in pois if pid == 'mirador' for p in pts]))]
    for (x0, y0), (x1, y1) in trails:
        mx, my = (x0 + x1) / 2 + (y1 - y0) * 0.12, (y0 + y1) / 2 - (x1 - x0) * 0.12
        out.append(f'  <path d="M{x0:.0f} {y0:.0f} Q{mx:.0f} {my:.0f} {x1:.0f} {y1:.0f}" fill="none" stroke="{line}" stroke-opacity=".28" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>')
    # cada alojamiento: los domos redondos, la carpa y la cabaña rectangulares, con su deck
    for uid, pts in units:
        (x0, y0), (x1, y1) = to_img(*pts[0]), to_img(*pts[2])
        kind = next(u for u in UNITS if u[0] == uid)
        gen = kind[4]
        if gen in (domo_duplex, domo_doble):
            d = (760 if gen is domo_duplex else 640) * 0.0858
            cx = (x0 + x1) / 2
            out.append(f'  <rect x="{cx - d * 0.33:.0f}" y="{y0 + d * 0.98:.0f}" width="{d * 0.66:.0f}" height="{(y1 - y0) - d:.0f}" fill="#3A3528" stroke="{line}" stroke-opacity=".35"/>')
            out.append(f'  <circle cx="{cx:.0f}" cy="{y0 + d / 2:.0f}" r="{d / 2:.0f}" fill="#E9E4D6" stroke="{line}" stroke-width="2"/>')
            out.append(f'  <circle cx="{cx:.0f}" cy="{y0 + d / 2:.0f}" r="{d / 4:.0f}" fill="none" stroke="#5C6A4A" stroke-opacity=".5"/>')
        else:
            out.append(f'  <rect x="{x0:.0f}" y="{y0:.0f}" width="{x1 - x0:.0f}" height="{(y1 - y0) * 0.78:.0f}" fill="#E9E4D6" stroke="{line}" stroke-width="2"/>')
            out.append(f'  <rect x="{x0 + (x1 - x0) * 0.2:.0f}" y="{y0 + (y1 - y0) * 0.78:.0f}" width="{(x1 - x0) * 0.6:.0f}" height="{(y1 - y0) * 0.22:.0f}" fill="#3A3528" stroke="{line}" stroke-opacity=".35"/>')
    for pid, _, pts, _, _ in pois:
        x, y = c(pts)
        if pid == 'fogata':
            out.append(f'  <circle cx="{x:.0f}" cy="{y:.0f}" r="14" fill="none" stroke="#D9A35B" stroke-width="2"/><circle cx="{x:.0f}" cy="{y:.0f}" r="5" fill="#D9A35B"/>')
        elif pid == 'restaurante':
            (a0, b0), (a1, b1) = to_img(*pts[0]), to_img(*pts[2])
            out.append(f'  <rect x="{a0:.0f}" y="{b0:.0f}" width="{a1 - a0:.0f}" height="{b1 - b0:.0f}" fill="#E9E4D6" stroke="{line}" stroke-width="2"/>')
        else:
            out.append(f'  <circle cx="{x:.0f}" cy="{y:.0f}" r="9" fill="{ink}" stroke="{line}" stroke-width="2"/>')
    out.append('</svg>\n')
    return '\n'.join(out)


# Fotos de Blender que se miraron y no sirven (2026-12-07): en los espacios chicos de los domos la
# cámara queda contra los tabiques o la lona y solo se ven paredes; el espacio se muestra con lo demás.
# Clave 'unidad:espacio' (todas sus fotos) o 'unidad:espacio:tipo' (360, amplia o detalle).
# Mortiño: desde la terraza la carpa sale negra por fuera (por revisar en amoblar.py).
SIN_FOTOS = {'sietecueros:bano:amplia', 'aliso:bano:amplia', 'aliso:bano:360', 'aliso:estar:amplia',
             'mortino:bano:amplia'}


def con_renders(rend, fotos):
    """Si el espacio ya tiene renders, los marcadores grises (SVG) sobran; las fotos reales se quedan."""
    if rend:
        fotos = [f for f in fotos if not f['src'].endswith('.svg')]
    return rend + fotos


def renders(uid, sid, sname):
    """lo que dejó Blender para el espacio (pipeline/realista/lote_fotos.py): el 360° y las dos fotos
    salen de la misma maqueta, así que van primero; volver a correr este generador no los borra"""
    d = f'media/fotos/{uid}'
    out = []
    pano = f'{d}/{sid}-360.jpg'
    base = COPIAS.get(uid, uid)
    if os.path.exists(f'{ROOT}/{pano}') and not ({f'{base}:{sid}', f'{base}:{sid}:360'} & SIN_FOTOS):
        # las copias (mismo plano) usan el rumbo del 360° de la unidad que se renderizó
        yaw = YAWS.get(f'{uid}:{sid}', YAWS.get(f"{COPIAS.get(uid, '')}:{sid}", 0))
        out.append({'id': f'pano-{uid}-{sid}', 'kind': 'pano360', 'src': pano, 'alt': f'{sname} en 360° (imagen ilustrativa)',
                    'fidelity': 'ilustrativa', 'width': 2048, 'height': 1024, 'yaw': yaw})
    for k, label in (('amplia', 'vista general'), ('detalle', 'detalle')):
        src = f'{d}/{sid}-{k}.jpg'
        if os.path.exists(f'{ROOT}/{src}') and not ({f'{base}:{sid}', f'{base}:{sid}:{k}'} & SIN_FOTOS):
            out.append({'id': f'foto-{uid}-{sid}-{k}', 'kind': 'photo', 'src': src, 'alt': f'{sname}: {label} (imagen ilustrativa)',
                        'fidelity': 'ilustrativa', 'width': 1600, 'height': 1000})
    return out


def solo_fotos(media):
    """Solo las fotos que ya existen: en la página, un recuadro de 'imagen en preparación' se ve sin terminar
    (2026-12-10, antes del envío a 111 personas). Lo que no tiene foto se muestra con su texto (regla 2)."""
    return [m for m in media if not m['src'].endswith('.svg')]


def photo(name):
    os.makedirs(f'{ROOT}/media/fotos', exist_ok=True)
    jpg = f'media/fotos/{name}.jpg'
    if os.path.exists(f'{ROOT}/{jpg}'):
        src = jpg
    elif name == 'aereo-terreno':
        src = f'media/fotos/{name}.svg'  # el plano ilustrado lo escribe main()
    else:
        src = f'media/fotos/{name}.svg'
        open(f'{ROOT}/{src}', 'w', encoding='utf-8', newline='\n').write(placeholder(name))
    w, h = img_size(src) if src.endswith('.jpg') else (1600, 1000)
    return {'id': f'foto-{name}', 'kind': 'photo', 'src': src, 'alt': f'{PHOTO_ALT[name]} (imagen ilustrativa)',
            'fidelity': 'ilustrativa', 'width': w, 'height': h}


# ------------------------------------------------------------------ terreno
# Mapa de 160 × 120 m (cm en el SVG). El centro del mapa es el origen de la escena 3D.
MAP_W, MAP_H = 16000, 12000
UNITS = [
    # id, nombre, palabra, categoría, generador, centro en el mapa (cm), estilo, techo, capacidad, camas, precio, vista, ocupada
    ('sietecueros', 'Domo Sietecueros', 'domo', 'domo-duplex', domo_duplex, (5200, 3800), 'clara', 'domo', 2, '1 cama king', 480000,
     'En lo alto del terreno: el embalse entero desde el jacuzzi.', False),
    ('encenillo', 'Domo Encenillo', 'domo', 'domo-duplex', domo_duplex, (8000, 3000), 'clara', 'domo', 2, '1 cama king', 480000,
     'Junto al bosque de encenillos, con el embalse al frente.', True),
    ('aliso', 'Domo Aliso', 'domo', 'domo-doble', domo_doble, (10800, 3400), 'clara', 'domo', 2, '1 cama queen', 380000,
     'Al borde de la ladera, frente al embalse.', False),
    ('romero', 'Domo Romero', 'domo', 'domo-doble', domo_doble, (12800, 4800), 'clara', 'domo', 2, '1 cama queen', 360000,
     'El más apartado, entre romeros y frailejones.', False),
    ('mortino', 'Carpa Mortiño', 'carpa', 'carpa', carpa, (4200, 6900), 'clara', 'dos-aguas', 2, '1 cama queen', 300000,
     'Abierta al páramo por tres lados, cerca del mirador.', False),
    ('arrayan', 'Cabaña Arrayán', 'cabaña', 'cabana', cabana, (10400, 8200), 'madera', 'dos-aguas', 5, '1 cama king + 2 sencillas', 420000,
     'Cerca del restaurante y de la fogata, para ir en familia.', False),
]
CATEGORIES = [
    {'id': 'domo-duplex', 'feeling': 'Para una escapada en pareja, con jacuzzi bajo las estrellas.', 'idealFor': 'Parejas, aniversarios y escapadas especiales.', 'name': 'Domo dúplex con jacuzzi', 'tagline': 'Dos niveles, chimenea y jacuzzi frente al embalse.', 'highlights': ['Jacuzzi caliente', 'Altillo bajo la cúpula', 'Chimenea']},
    {'id': 'domo-doble', 'feeling': 'Para despertar frente al embalse.', 'idealFor': 'Parejas que buscan una escapada tranquila.', 'name': 'Domo doble', 'tagline': 'Un domo para dos, con la vista al Tominé desde la cama.', 'highlights': ['Vista al embalse', 'Deck de madera', 'Calefactor']},
    {'id': 'carpa', 'feeling': 'Para dormir con el páramo alrededor.', 'idealFor': 'Quienes quieren estar cerca de la naturaleza.', 'name': 'Carpa panorámica', 'tagline': 'Lona y ventanales: el páramo alrededor de la cama.', 'highlights': ['Ventanales a tres lados', 'Deck', 'Calefactor']},
    {'id': 'cabana', 'feeling': 'Para la chimenea y la familia junta.', 'idealFor': 'Familias y grupos de hasta cinco personas.', 'name': 'Cabaña familiar', 'tagline': 'Dos alcobas, cocina y chimenea, para ir en familia.', 'highlights': ['Dos alcobas', 'Cocina completa', 'Chimenea']},
]
# fotos de cada espacio, por categoría (las mismas para las unidades del mismo tipo)
SPACE_PHOTOS = {
    'domo-duplex': {'altillo': ['domo-interior'], 'sala': ['domo-interior'], 'bano': ['domo-bano'], 'terraza': ['domo-jacuzzi-terraza']},
    'domo-doble': {'dormitorio': ['domo-interior'], 'estar': ['domo-interior'], 'bano': ['domo-bano'], 'terraza': ['vista-embalse']},
    'carpa': {'dormitorio': ['carpa-interior']},
    'cabana': {'sala': ['cabana-interior']},
}
POIS = [
    # id, nombre, polígono en el mapa (cm), descripción, foto
    ('restaurante', 'Restaurante', rect(7300, 9900, 8700, 10700), 'Desayuno de campo incluido y cocina de la región en la noche.', 'restaurante'),
    ('fogata', 'Fogata', rect(8300, 6700, 8900, 7300), 'Fogata cada noche, con cobijas y chocolate caliente.', 'fogata'),
    ('mirador', 'Mirador', rect(2200, 1600, 3000, 2400), 'Mirador sobre el embalse, al final del sendero alto.', 'mirador'),
]

# La foto aérea es la toma cenital del terreno (pipeline/renders.spec.ts, 1600 × 1000): de cm del
# mapa a píxeles de esa toma, ajustado con las cabañas y la fogata del render.
AER_W, AER_H = 1600, 1000


def to_img(x, y):
    # toma del 2026-11-30 (6 unidades): el mismo tamaño que la anterior, corrida 33 px a la izquierda y 47 abajo
    return (0.0858 * x + 225, 0.0803 * y + 80)


def img_size(src):
    """tamaño real de una foto (la aérea de Higgsfield salió 16:9: la misma toma, comprimida a lo alto;
    los contornos van normalizados, así que siguen cayendo encima)"""
    if src.endswith('.jpg'):
        from PIL import Image
        return Image.open(f'{ROOT}/{src}').size
    return (AER_W, AER_H)


YAWS = {}
COPIAS = {'encenillo': 'sietecueros', 'romero': 'aliso'}


def main():
    hp = f'{ROOT}/hotel.json'
    if os.path.exists(hp):
        for u in json.load(open(hp, encoding='utf-8')).get('units', []):
            for sp in u.get('spaces', []):
                for m in sp.get('media', []):
                    if m.get('kind') == 'pano360' and 'yaw' in m:
                        YAWS[f"{u['id']}:{sp['id']}"] = m['yaw']
    os.makedirs(f'{ROOT}/plans', exist_ok=True)
    units = []
    terreno_spaces = []
    for uid, name, noun, cat, gen, (cx, cy), style, roof, cap, beds, price, view, occupied in UNITS:
        plan, spaces = gen(name)
        open(f'{ROOT}/plans/{uid}.svg', 'w', encoding='utf-8', newline='\n').write(plan.svg())
        terreno_spaces.append((uid, rect(cx - plan.w / 2, cy - plan.h / 2, cx + plan.w / 2, cy + plan.h / 2)))
        poly = {sid: pts for sid, pts, _ in plan.spaces}
        total = round(sum(area(poly[s[0]]) for s in spaces if s[2] != 'terraza'))
        photos = SPACE_PHOTOS.get(cat, {})
        u = {
            'id': uid,
            'name': name,
            'noun': noun,
            'categoryId': cat,
            'levelId': 'terreno',
            'capacity': cap,
            'beds': beds,
            'areaM2': total,
            'basePriceCOP': price,
            'view': view,
            'plan': f'plans/{uid}.svg',
            'cabin': {'style': style, 'roof': roof},
            'featured': uid == 'sietecueros',
            'spaces': [
                {'id': sid, 'name': sname, 'type': stype, 'areaM2': area(poly[sid]), 'description': desc, 'features': feats,
                 'media': con_renders(renders(uid, sid, sname), [photo(n) for n in photos.get(sid, [])])}
                for sid, sname, stype, desc, feats in spaces
            ],
        }
        if occupied:
            u['occupied'] = True
        units.append(u)

    # mapa del terreno
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {MAP_W} {MAP_H}">',
           '  <title>Frailejón · mapa del terreno (160 × 120 m)</title>', '  <g id="walls">', '  </g>', '  <g id="spaces">']
    for uid, pts in terreno_spaces:
        out.append(f'    <polygon id="{uid}" data-finish="madera" points="{" ".join(f"{round(x)},{round(y)}" for x, y in pts)}"/>')
    for pid, pname, pts, _, _ in POIS:
        finish = 'deck' if pid in ('restaurante', 'fogata') else 'piedra'
        out.append(f'    <polygon id="{pid}" data-label="{pname}" data-finish="{finish}" points="{" ".join(f"{round(x)},{round(y)}" for x, y in pts)}"/>')
    out += ['  </g>', '  <g id="openings">', '  </g>', '  <g id="furniture">', '  </g>', '</svg>', '']
    open(f'{ROOT}/plans/terreno.svg', 'w', encoding='utf-8', newline='\n').write('\n'.join(out))

    def center(pts):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        return ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)

    pois = []
    for pid, pname, pts, desc, foto in POIS:
        cx, cy = center(pts)
        pois.append({'id': pid, 'name': pname, 'levelId': 'terreno', 'description': desc,
                     'position': [round((cx - MAP_W / 2) / 100, 1), 2.0, round((cy - MAP_H / 2) / 100, 1)], 'media': solo_fotos([photo(foto)])})

    # vista guiada del terreno: la foto aérea es el "piso" único; cada unidad, su contorno en la foto
    aereo = photo('aereo-terreno')['src']
    if aereo.endswith('.svg'):
        open(f'{ROOT}/{aereo}', 'w', encoding='utf-8', newline='\n').write(aerial_map(terreno_spaces, POIS))

    def norm(pts, ox, w):
        return [[round((to_img(x, y)[0] - ox) / w, 4), round(to_img(x, y)[1] / AER_H, 4)] for x, y in pts]

    def spaces_in(ox, w):
        sp = [{'id': uid, 'kind': 'unit', 'poly': norm(pts, ox, w)} for uid, pts in terreno_spaces]
        sp += [{'id': pid, 'kind': 'poi', 'poly': norm(pts, ox, w)} for pid, _, pts, _, _ in POIS]
        return sp

    whole = [[0, 0], [1, 0], [1, 1], [0, 1]]
    manifest = {
        'version': 1,
        # el color del suelo del mapa: si la foto no llena el alto (celular), no se nota el borde
        'background': '#22261F',
        'sky': '#22261F',
        'orients': {
            'h': {'w': img_size(aereo)[0], 'h': img_size(aereo)[1], 'pisos': aereo, 'floors': {'terreno': whole},
                  'levels': {'terreno': {'img': aereo, 'spaces': spaces_in(0, AER_W)}}},
        },
    }
    os.makedirs(f'{ROOT}/media/guiada', exist_ok=True)
    open(f'{ROOT}/media/guiada/manifest.json', 'w', encoding='utf-8', newline='\n').write(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')

    hotel_path = f'{ROOT}/hotel.json'
    base = json.load(open(hotel_path, encoding='utf-8')) if os.path.exists(hotel_path) else {}
    base.update({
        'units': units,
        'categories': CATEGORIES,
        'levels': [{'id': 'terreno', 'name': 'El terreno', 'kind': 'zona', 'order': 1, 'plan': 'plans/terreno.svg'}],
    })
    site = base.setdefault('site', {})
    site['pois'] = pois
    site['exterior'] = [photo('aereo-terreno')] + solo_fotos([photo(n) for n in ('domo-exterior-dia', 'domo-exterior-noche', 'vista-embalse')])
    # con los domos en 3D (cúpula geodésica), el modo libre vuelve; el guiado sigue siendo el principal
    site.pop('libre', None)
    open(hotel_path, 'w', encoding='utf-8', newline='\n').write(json.dumps(base, ensure_ascii=False, indent=2) + '\n')
    for u in units:
        print(u['id'], u['areaM2'], 'm²', [(s['id'], s['areaM2']) for s in u['spaces']])


main()
