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

## El guion (fusión A + B)

| # | Cuadro | Qué pasa | Qué dice |
|---|---|---|---|
| 0 | **Se enciende la rendija** (0-2 s, sin tocar) | Negro. La rendija del logo se prende en el centro y se abre hacia los lados: aparece el edificio de noche, con el dron acercándose (video de llegada). | "Antesala" y, al abrir, "Su lugar, antes de llegar." |
| 1 | **La llegada** (scroll) | El scroll mueve el video: el dron baja hacia la entrada. Al pasar, los pisos se encienden uno por uno, como en la vista guiada. | Una frase por tramo, corta: "Sus clientes lo conocen antes de ir." · "Piso por piso." · "Hasta la puerta." |
| 2 | **La puerta** | El video termina frente a la entrada. Al seguir bajando, las dos hojas se abren con la luz (la puerta del landing actual, ahora como paso del recorrido, no como transición). | Nada: solo la luz. |
| 3 | **El vestíbulo** (B) | Adentro, cuatro puertas altas en fila, cada una con la rendija encendida. Al pasar el cursor o el dedo, la puerta se entreabre y deja ver lo que hay detrás (un video corto de la demo). | "¿Qué lugar tiene?" · Hotel o glamping · Proyecto en preventa · Salón de eventos · Local o lote |
| 4 | **Detrás de su puerta** | Se cruza la puerta (acercamiento + rendija) y la página se arma para ese lugar: la demo en vivo dentro de la página para tocarla (un piso, una habitación, su 360°) y, al lado, lo que gana ese negocio. | Por sector: reservas directas sin comisión / la sala de ventas en el celular del comprador / el montaje y la fecha libre / el lugar en 360°. |
| 5 | **La recepción** | Al fondo, un mostrador: qué incluye, "se cotiza", WhatsApp, quién está detrás (Jacobo y Mamut Herd). Siempre a mano "Otra puerta" para volver al vestíbulo. | "¿Cómo se vería el suyo?" |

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
