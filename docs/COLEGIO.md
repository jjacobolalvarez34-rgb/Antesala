# Colegio Los Arrayanes · demo para colegios (en construcción desde el 2026-12-20)

Demo de Antesala para mostrarles la idea a colegios reales. El colegio es **ficticio** y la página lo dice siempre: "Demo de Antesala · colegio de ejemplo" (regla 7). Ruta: `/e/colegio-demo`. Pedido de Jacobo del 2026-12-19, 21:40: "vas a intentar los mejores acabados posibles". El plan está escrito; se empieza cuando Jacobo dé la orden.

**Material:** `plano-colegio.svg` y `plano-colegio.json` (de Descargas, copiados a `.tmp/trabajo/colegio/`). Es una planta de 60 × 40 m en metros, con 14 espacios, 9 puertas y 2 tramos abiertos. Muros de 0,2 m y salones de 3 m de alto.

**Reglas del pedido**
- Nada que parezca un dato real: ni pensiones, ni número de estudiantes, ni resultados de exámenes.
- Paleta: azul #111B33, marfil #F1EEE7, champaña #D2B88C y un verde suave para las zonas verdes. Más cálida que Zavalía, porque es para familias.
- Primero el celular. Se revisa con capturas a 390×844 y en escritorio.

## Es una demo completa, no un boceto (Jacobo, 2026-12-19)

"Esto es un demo completo… la idea es ofrecer como producto completo y por ende el demo debe ser cercano a lo que vamos a entregar, por eso no puede ser tan sencillo como el de Zavalía." Zavalía se armó en poco tiempo para cerrar con una constructora. El colegio es la **vitrina del producto para colegios**: todo lo que muestre debe ser algo que se le entregaría a un colegio real, y nada más. Al mismo nivel que Niebla Alta en hoteles:

| Lo que se entrega a un colegio | En la demo |
|---|---|
| Página propia del colegio, que hace de sitio de admisiones | Portada, presentación, zonas, "Un día en el colegio", preguntas de las familias, ubicación y contacto |
| El campus en 3D que se levanta y se recorre | Maqueta con exteriores (pasto, canchas, árboles, cubiertas) y salones amoblados |
| Cada espacio por dentro | Fotos, 360° conectados entre espacios (como la terraza de Niebla) y qué pasa ahí, por nivel |
| Recorrido guiado | "Un día en el colegio", paso a paso, con cámara, texto y foto; también se reproduce solo |
| Agendar la visita | Escoger día y franja y confirmar por WhatsApp con el mensaje armado (como "Reservar" en los hoteles); «Iniciar admisión» |
| Enlaces para compartir | Cada zona y cada paso del recorrido con su dirección (`?zona=biblioteca`), con vista previa al compartir |
| Funciona en cualquier celular | Modo lista y plano 2D sin WebGL (regla 3), modo ligero |
| Bilingüe | Español e inglés (muchos colegios son bilingües); ya está la base de i18n |
| Lo que ve el rector | Panel de métricas **simuladas**, con "datos de ejemplo" visible: visitas, zonas más vistas, clics en agendar (como `/h/<hotel>/panel`) |

Lo que **no** se pone, porque parecerían datos reales: pensiones, número de estudiantes, resultados, acreditaciones, nombres de directivos y testimonios. Las preguntas de las familias se responden con el proceso ("Cómo es la visita", "Qué llevar"), no con cifras.

## Lo que decidió Jacobo (2026-12-20, D-128)

- **Plano ampliado** (opción a). Jacobo lo aprobó el 2026-12-20 («dale apruved»): el plano original corrido 12 m y, al norte del patio, una franja con Huerta, Comedor, Biblioteca y Laboratorio de ciencias. La cancha de microfútbol pasa a ser el Coliseo cubierto. Fuente: `pipeline/reforma-plano/colegio/plano-ampliado.{json,svg}` (sale de `ampliar.py`); imagen en `public/colegio-demo/plano.png`.
- **Zonas:** Entrada (entrada, hall, lockers y paso), Preescolar (Sala 1 y la huerta), Primaria (Salas 2 y 3), Bachillerato (Salas 4 y 5), Laboratorios (ciencias y cómputo), Biblioteca, Coliseo y canchas (coliseo, patio y voleibol) y Comedor. Viven en `content/espacios/colegio-demo/lugar.json`.
- **Letra:** Bodoni Moda, como Zavalía (con Cinzel para la marca y Jost para el texto).
- **Pública** en "Demos" de la página de Antesala.
- **Fotos sacadas del 3D** en Blender (CPU, de noche).
- **WhatsApp:** el de Antesala mientras no haya otro.

## Antes de empezar: lo que había que decidir (ya resuelto arriba)

1. **El plano no trae las zonas del pedido.** El pedido pide 8 zonas tocables: Preescolar, Primaria, Bachillerato, Laboratorios, Biblioteca, Coliseo y canchas, Comedor y Entrada.
   - Lo que trae el plano: Entrada y recepción, Hall, Lockers, Salas 1 a 5, Sala de cómputo, Pasillo cubierto, Patio verde, Cancha de microfútbol y Cancha de voleibol.
   - Faltan Comedor, Biblioteca, Laboratorios y Coliseo. Sin comedor, "Un día en el colegio" (entrada → salón → recreo → comedor → salida) no se puede hacer.
   - La regla 9 exige que lo que dice la página esté en el plano. Opciones:
     - **a) (recomendada)** Ampliar el plano, que también es ficticio. Un segundo bloque al sur o al oriente con Comedor, Biblioteca y Laboratorios, y el Coliseo cubierto junto a las canchas. Las Salas 1 a 5 se reparten en Preescolar (Sala 1, junto a la entrada), Primaria (Salas 2 y 3) y Bachillerato (Salas 4 y 5). Se le muestra a Jacobo el plano nuevo antes de levantarlo.
     - b) Usar el plano tal cual, cambiando las zonas por las que existen: Salas, Cómputo, Canchas, Patio, Hall y Entrada. El día en el colegio se haría sin comedor.
2. **Letra:** el pedido dice Cormorant itálica, Cinzel y Jost. Pero D-108 sacó Cormorant y en Zavalía Jacobo escogió Bodoni. ¿Cormorant, como dice el pedido, o Bodoni, para que se parezca a Zavalía?
3. **Número de WhatsApp:** va como variable en el contenido. Mientras no haya otro, el de Antesala.
4. **¿Pública o privada?** ¿Va en "Demos" de la página de Antesala, como Niebla y Frailejón, o con enlace privado, como Zavalía? Siendo la vitrina para colegios, lo natural es pública.
5. **Fotos:** las pone Jacobo en `public/colegio-demo/<zona>.jpg`. Para que la demo se vea completa desde el primer día, la alternativa es sacarlas del propio 3D en Blender: interiores con Cycles en la CPU, de noche, una por zona (D-064, sin gastar créditos). Así coinciden con la maqueta (regla 9).

## Cómo se arma (regla 1: un visor genérico y el contenido en una carpeta)

El visor de Zavalía (`components/reforma/`) ya hace casi todo:
- la maqueta que se levanta;
- los planos de corte que dejan solo el ambiente escogido;
- el panel de cada ambiente;
- el plano 2D sin WebGL;
- la intro.

En vez de copiarlo, se generaliza en un **visor de lugares** que sirva para `/r` (reformas) y para `/e` (espacios: colegios, clubes, coworkings):

```
content/espacios/colegio-demo/
  plano.json     # el plano del colegio pasado al formato de Zavalía (paredes en cm, ambientes, huecos)
  lugar.json     # título, textos de cada zona, recorrido "Un día en el colegio", WhatsApp, colores
public/colegio-demo/<zona>.jpg       # las fotos que pone Jacobo (y <zona>-360.jpg si hay 360)
app/e/[lugar]/page.tsx               # la página
components/reforma/ → visor común    # Maqueta3D aprende exteriores: pasto, canchas, árboles, cubiertas
```

- El `plano.json` sale de un script a partir del JSON de Jacobo: son rectángulos en metros, así que no hay que sacar nada del dibujo. Se revisa encima del SVG en `/e/colegio-demo/debug`, como en Zavalía.
- Los ambientes llevan un `kind` (`salon`, `cancha`, `verde`, `circulacion`, `entrada`, `servicio`), y cada tipo se dibuja distinto.

## Acabados (todo en el navegador, sin render de Colab)

La maqueta es three.js en vivo, como Zavalía. El pasto, las canchas y los árboles se dibujan en el celular: **no hace falta Colab para esta demo.** Lo "mejor posible" dentro del presupuesto de peso y FPS (regla 5):

- **Pasto:** un sombreado con ruido en dos escalas (manchas de color y grano fino), un borde más oscuro contra los muros y luz del sol. Si el celular aguanta, briznas instanciadas solo en los bordes del patio, que bajan con `PerformanceMonitor`.
- **Canchas:**
  - microfútbol: piso de concreto pintado, líneas blancas, círculo central y arcos con red;
  - voleibol: arena champaña, postes y malla.
  - Las líneas salen de las medidas del plano.
- **Árboles (arrayanes):** copas bajas facetadas, instanciadas y con sombra, en el borde del patio. Se ubican a mano en el contenido, para que no caigan sobre una cancha.
- **Salones sin techo, amoblados como un colegio:**
  - pupitres en filas (instanciados), tablero y escritorio del profesor;
  - cómputo con mesas y pantallas;
  - lockers como un bloque de casilleros;
  - el hall con bancas.
- **Pasillo cubierto:** cubierta liviana sobre columnas, semitransparente para que se vea el piso.
- **Luz:** el sol de Zavalía, con sombras que se calculan una sola vez, y la paleta cálida. Muros marfil, pisos claros, verde suave.
- **Entrada:** la recepción en champaña (como en el plano) y una flecha de llegada.

## La página

1. **Portada:** "Conozca el colegio antes de la visita." / "Recorra cada espacio desde su celular y agende su visita." y la banda "Demo de Antesala · colegio de ejemplo".
2. **Maqueta:** la vista de arriba se levanta al entrar, con la intro corta de Zavalía. Las zonas son tocables, con la señal de que se pueden tocar.
3. **Al tocar una zona:** la cámara se acerca, quedan solo esa zona y su panel. El panel trae:
   - la foto o el 360 (`<zona>-360.jpg`, con el visor 360 que ya existe);
   - una línea corta de qué es el espacio.

   Sin foto, el panel muestra un fondo de color con el nombre de la zona (regla 2).
4. **"Un día en el colegio":** un recorrido zona por zona (entrada → salón → recreo → comedor → salida) con «Siguiente» y «Anterior». La cámara va con GSAP y cada paso trae su línea de texto.
5. **Cierre:** «Agendar visita» e «Iniciar admisión», con el WhatsApp del contenido.

Sin WebGL: el plano 2D tocable y el recorrido como lista con fotos (regla 3).

## Pasos

Cada paso deja algo funcionando en main, con su revisión en capturas.

1. ✔ Decisiones con Jacobo y plano ampliado aprobado (2026-12-20).
2. ✔ Script del plano a `plano.json` (`pipeline/reforma-plano/colegio/gen.mjs`), loader `lib/espacios.ts` y página de depuración `/e/colegio-demo/debug` (2026-12-20).
3. Generalizar el visor (`/r` sigue igual: Zavalía se prueba antes y después).
4. Exteriores en la maqueta: pasto, canchas, árboles y cubierta del pasillo. Muebles de los salones. Medir peso y FPS en el celular (regla 5).
5. Página `/e/colegio-demo`: portada, maqueta, paneles con espacio para fotos (y el color con el nombre mientras no haya), enlaces por zona.
6. "Un día en el colegio": pasos, cámara, «Siguiente» y «Anterior», reproducción automática.
7. Agendar visita (día, franja y WhatsApp) e «Iniciar admisión»; preguntas de las familias; ubicación.
8. 360° conectados entre zonas, si hay imágenes; modo lista y plano 2D sin WebGL; inglés.
9. Panel del rector con datos de ejemplo.
10. Capturas a 390×844 y 1440×900, ronda de autocrítica y axe (accesibilidad). Lint, typecheck y build. Se sube a main y se actualizan BITACORA, DECISIONES y ESTADO.
