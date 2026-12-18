# Portada nueva de Antesala: la página es una antesala

> Plan vivo. Decisión: D-122 (2026-12-17). Mientras la nueva no supere a la actual, la actual sigue en `/`;
> la nueva se arma aparte en `/portada-nueva` (sin enlaces, `noindex`).

## Por qué

La portada actual y la propuesta de Jacobo (`docs/Antesala · Nueva página - Página de inicio.html`)
**explican** la visita con capturas y secciones ("Llega · Escoge · Entra", tarjetas, precios). Eso las hace
parecidas a cualquier página de agencia. Antesala vende conocer un lugar sin ir (regla 10): la portada tiene que
**ser** esa visita. Quien entra llega a un lugar, cruza una puerta y escoge; no lee qué hacemos, lo vive.

Idea central: el nombre es literalmente "la antesala" y el logo es una rendija de luz, una puerta entreabierta.
Toda la página se mueve con esa puerta.

## El guion (versión 2, 2026-12-17: el pasillo de puertas)

La primera versión abría con la llegada a Niebla Alta. Jacobo: "si lo hacemos solo del edificio al inicio
estamos incurriendo en el mismo problema, algo muy específico". Se eligió **el pasillo de puertas** (sobre
"una puerta, muchos lugares" y "del mapa al lugar").

| # | Cuadro | Qué pasa | Qué dice |
|---|---|---|---|
| 0 | **La pregunta** (sin tocar) | Negro, la rendija del logo se enciende con "Antesala". Sobre el fondo liso (la puerta cerrada) aparece la pregunta, como el primer cuadro de una película. Botón pequeño "Activar sonido" arriba a la derecha. | "¿Y si sus clientes pudieran entrar antes de llegar?" (la primera, "¿Qué hace que alguien cruce una puerta?", no se entendía) |
| 1 | **La puerta** | La rendija vuelve y las dos hojas se abren sobre un pasillo oscuro (con sonido, si está activo). | "Esta es la antesala." · "Donde sus clientes conocen su lugar antes de ir." |
| 2 | **El pasillo** (scroll) | Se camina por el pasillo; bajo cada puerta cerrada se escapa luz. En cada puerta la cámara gira, la puerta se abre y adentro hay un lugar: glamping, hotel, torre en preventa, salón, lote. | Una frase por puerta y "Entrar a <demo> →". |
| 3 | **El fondo** | Al final, la puerta doble se abre a la luz. | "¿Qué hay detrás de la suya?" |
| 4 | **La página de siempre** | Después del pasillo sigue la página completa (para quién, 360°, demos, precios, Mamut Herd, preguntas, cotizar), sin la calculadora de comisión, que es solo de hoteles. El menú aparece al salir del pasillo. | |

- El pasillo en CSS 3D es la **maqueta**: fija encuadres y tiempos. La escena final se hace en Higgsfield
  (foto real del pasillo + video de la caminata), preguntando antes de gastar.
- El sonido se hace en el navegador (Web Audio, `components/portada/sonido.ts`): acorde grave de fondo, un soplo
  al abrir cada puerta y un crescendo en la puerta del fondo. Sin archivos.
- La página completa vive en `components/producto/Landing.tsx`: `/` la usa con la intro y el edificio 3D, y
  `/portada-nueva` con el pasillo (`pasillo`).

## Reglas para esta página

- **Móvil primero.** En el celular la llegada es vertical (falta el video vertical en Flow, ya en TAREAS) y las
  cuatro puertas van una debajo de otra, o deslizando de lado.
- **Modo ligero** (D-063): la misma historia con fotos quietas y la puerta en CSS, sin video ni 3D.
- **Sin la palabra "inmersiva"** (se tiene que sentir sin decirla). Imagen ilustrativa en todo lo ficticio (regla 7).
- **Animación:** GSAP para la cámara y el scroll, Motion para la interfaz (regla 8).
- **Peso:** el video de llegada se sirve desde R2 y se carga por partes; el primer cuadro aparece antes de 2 s
  en 4G.

## Lo que ya existe y se reusa

- Video de llegada de Niebla Alta hecho en Flow (horizontal) y la foto final (`flow-1.jpg`).
- La puerta y la rendija del landing actual (`.door`, `.doorSlit` en `components/producto/landing.module.css`).
- Las demos: vista guiada (Niebla Alta, Cénit), salón (Casa Almendro), lotes (La Pradera), 360°.
- El encendido de pisos de la vista guiada (`GuidedView`).

## Lo que falta producir

- Video de llegada vertical (celular) y uno que termine **frente a la puerta**, no en la fachada.
- El vestíbulo: una imagen de un lobby oscuro y cálido (Blender + Flow, como el exterior) o puertas dibujadas sobre negro.
- Videos cortos (4-6 s) de cada demo para lo que se ve detrás de cada puerta.

## Orden de trabajo

1. **Guion** (este documento): ajustarlo con Jacobo.
2. **Prototipo de los primeros 10 segundos** en `/portada-nueva`: cuadros 0 a 3 con lo que ya hay. Se mira
   en celular y computador. Si no impresiona, se cambia aquí, que es barato.
3. Cuadros 4 y 5, modo ligero, textos en inglés.
4. Cuando supere a la actual: pasa a `/` y la actual se guarda.
