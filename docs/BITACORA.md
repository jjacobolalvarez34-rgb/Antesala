# Bitácora

Registro de cada sesión de trabajo, con **la más reciente arriba**. Claude Code agrega una entrada al terminar cada sesión.

## Plantilla

```
## AAAA-MM-DD · Bloque N · título corto

**Hecho**
- …

**Decisiones** (si hubo; detalle en DECISIONES.md)
- …

**Problemas / bloqueos**
- …

**Mediciones** (peso, FPS, tiempos de carga, si aplica)
- …

**Siguiente sesión**
- Empezar por: …
```

---

## 2026-12-24 · Demo de universidad: campus, Psicología por dentro y cuaderno de Colab

**Hecho**
- **Universidad Los Alisos (`/e/universidad-demo`):** campus de cinco edificios en la maqueta. La facultad de Psicología se abre por dentro; los otros cuatro se tocan y cuentan qué hay. En español y en inglés. Detalle en `docs/UNIVERSIDAD.md`.
- **Fotos:** `lugar_fotos.py` y `lugar_acabados.py` ya hacen ladrillo, caminos, agua, pasto en hojas, árboles con ramas y el espejo de la cámara de Gesell. El cuaderno queda en `.tmp/trabajo/colab/universidad-demo_fotos.ipynb`.
- **Los textos del tipo de lugar** salieron de los componentes y viven en `textos` de `lugar.json`.
- **Maqueta:** en un equipo lento la cámara podía quedarse sin llegar a la zona; ahora siempre llega. Una zona de varios ambientes se ve sola, sin salones vecinos (colegio: Entrada y Coliseo).
- **Sin 3D, en computador:** el plano cabe entero (antes se cortaba por abajo).
- **Supabase:** se corrió el SQL pendiente (inventario y panel por horas).
- **Fila de zonas:** el botón de la zona abierta siempre queda a la vista (antes podía quedar cortado).
- **`importar_lugar.py`:** pasa a webp el zip de Colab de cualquier lugar y avisa si falta una foto o salió muy oscura.
- **Rediseño de la página de un lugar (D-135):** Jacobo la vio genérica. Ahora se abre como una puerta, tiene un solo margen y dos partes, noche y luz. Aplica a la universidad y al colegio. 
- **Universidad con sus fotos definitivas y enlazada:** nueve espacios con foto, vertical y 360°. Es la sexta puerta del pasillo, tiene tarjeta en «Demos» e imagen para compartir. El alto del pasillo y su velocidad ahora salen del número de puertas.
- **«Volver a las puertas»:** quien entraba por `/#demos` subía, pero la luz blanca se quedaba encima. El final ahora se calcula según el avance, como los textos de las puertas.
- **Colegio con sus fotos definitivas:** ocho espacios con foto, vertical para el celular y 360°, del segundo Colab.
- **Revisado en producción con 3D:** universidad, colegio y Zavalía, sin errores.

**Decisiones**
- D-134: en una universidad, el campus va en la maqueta y se fotografía un programa a la vez.

**Problemas / bloqueos**
- `next dev` no sirve en este computador (tarda minutos o se cae). La maqueta se prueba con un banco propio (`cap-banco-tmp.mjs`) y la página, en producción.

**Siguiente sesión**
- Empezar por: el panel de ejemplo de la universidad (`PanelLugar` todavía habla de colegio).

---

## 2026-12-23 · Casa Almendro, Cénit y La Pradera: lo que se ve primero

**Hecho**
- **Casa Almendro:** la terraza y el jardín se muestran con fotos (antes, un esquema con cuadros verdes) y su 360° se abre ahí mismo, mirando hacia lo mismo que la foto. El 360° de la boda abre hacia las mesas y no hacia la tarima vacía. El botón fijo del celular se esconde en la portada y en el calendario.
- **Cénit:** la Habitación Superior se presenta con su cama y los baños con el lavamanos. En el celular, la planta del piso se lee (número, área y precio), los tres botones de cada tipo caben en una fila y los filtros en dos.
- **La Pradera:** la lista empieza por lo que está en venta; los vendidos se abren con un botón. En computador, el panel del mapa ya trae los lotes disponibles.
- **Inglés:** los nombres y las fotos de afuera de Casa Almendro salían en español (`translateDeep` se saltaba todo lo que se llamara `plan`; ahora solo cuando es una ruta), y en los hoteles faltaban varios textos («por vista», «con tecnología de», «Comparar las categorías», «Ver unidad»).
- **Páginas de habitación:** la pista «Arrastra para mirar» ya no tapa «Ampliar» en el celular, «Otros espacios» no repite el que se está viendo y en Frailejón se habla de alojamientos, sin el esquema de pisos.
- **Niebla Alta en inglés** salía con fondo claro, sin su diseño de noche: la traducción cambiaba el nombre interno del tema (`noche` → `night`). `theme` ya no se traduce.
- **Comparador:** decía que el Estudio tenía «Dormitorio aparte». Los espacios sin muro llevan `abierto: true` en `hotel.json` (Estudio y domos) y no cuentan; la Suite ya muestra el dormitorio aparte como lo que se gana.
- Herramienta nueva: `pipeline/foto_de_360.mjs` saca una foto normal de un 360° que ya existe, sin renderizar.

**Siguiente sesión**
- Empezar por: el .zip v2 de Colab → webp → `public/colegio-demo/`.

---

## 2026-12-22 · Colegio en el pasillo, logo, acabados de las fotos y revisión de las demos

**Hecho**
- **Colegio:** sexta puerta en el pasillo de la portada, logo propio y, en el celular, aviso en una línea con la foto en los dos tercios de arriba.
- **Acabados para las fotos** (`lugar_acabados.py`, D-132): texturas, cielo raso con luces, libros, carteleras, recepción con el nombre, matas, árboles, pasto y sol. Probadas las 8 zonas en pequeño y una vertical.
- **Panel del rector** (`/e/colegio-demo/panel`, D-133) y medición en la página del colegio, con la misma tabla de los hoteles.
- **Frailejón:** 22 fotos y 360° que estaban muy oscuras (terrazas y baños), aclaradas; fuera dos fotos que solo mostraban un rincón de pared.
- **Cuaderno v2 de Colab** en `.tmp/trabajo/colab/colegio-demo_fotos_v2.ipynb`: guarda en `colegio-demo-v2` para no saltarse las fotos nuevas.
- **Demás demos en el celular:** aviso de Cénit y Casa Almendro en su línea, el nombre del lugar legible sobre la foto en los hoteles y el botón fijo de `/360` escondido mientras se ve el de la portada.
- Revisado en producción a 390 y en computador, sin errores de JavaScript: colegio (portada, primeros pasos del día y biblioteca con 360°), Cénit, Almendro, Niebla Alta y `/360`.

**Problemas / bloqueos**
- La página del colegio sigue con las fotos del 2026-12-21 hasta que Jacobo corra el cuaderno v2.
- Cénit: la tabla `inventario` no existe en Supabase (404); la página usa los datos del contenido.
- Sin revisar: rendimiento en un celular real (aquí no hay GPU).

**Siguiente sesión**
- Empezar por: el .zip v2 de Colab → webp → `public/colegio-demo/`.

---

## 2026-12-21 · Colegio: las fotos y los 360° de Colab

**Hecho**
- Colab terminó (cuaderno sin la maqueta pegada): 8 fotos de 1600 × 1000 y 8 360° de 4096 × 2048, uno por zona.
- En la página: el panel de cada zona abre con su 360° («Mirar alrededor») y la foto a un toque; cada paso de «Un día en el colegio» lleva la foto de su zona (arriba en el celular, al lado en el computador).
- `lib/espacios.ts` detecta las imágenes en `public/<slug>/` (`medios` por zona); una zona sin imágenes queda como antes (regla 2).
- Biblioteca y comedor salían muy naranjas: se bajó la saturación al convertirlas.

**Problemas / bloqueos**
- La entrada quedó pobre (paredes vacías y un mostrador) y el 360° del coliseo tiene una columna pegada a la cámara: anotados para repetir.

**Mediciones**
- Las 24 imágenes pesan 0,7 MB en total; cada 360° entre 35 y 74 KB en webp.

**Siguiente sesión**
- Empezar por: «que se sienta la experiencia» (la página empieza adentro, en la entrada, con el día en primera persona).

---

## 2026-12-21 · Colegio en «Demos» e inglés; la portada del pasillo pasa a ser la principal

**Hecho**
- **Portada (D-131):** la del pasillo de puertas ya es `/`. La anterior queda en `/portada-anterior` y `/portada-nueva` lleva a `/`. Además:
  - el dormitorio en foto y en 360° junto a «Lo que una galería no alcanza a explicar», con sus etiquetas debajo;
  - las tres razones con su dibujo (la comisión, estudio y suite, la ventana exacta);
  - la página web en su propia sección, «un servicio de Mamut Herd»;
  - «Qué necesitamos»: los planos no son obligatorios, y con modelos 3D o renders se construye la experiencia;
  - «Volver a las puertas» al final del pasillo;
  - el sonido de fondo se apaga al abrirse la puerta del fondo y con la luz suena un «wooo» que crece y se apaga.
- **Colegio y Zavalía:** Literata en vez de la Bodoni itálica (D-130).
- **«Mover con el teléfono» rehecho y prendido en los 360°** (`lib/giroscopio.ts`). Jacobo: «en el mío funcionó terrible». Lo viejo usaba dos ángulos sueltos y saltaba con el celular de frente. Ahora:
  - orientación completa (cuaterniones), pantalla acostada, arranque sin salto y suavizado;
  - validación del celular antes de mostrar el botón: giroscopio real, datos suficientes y sin ruido;
  - en iPhone se valida después del permiso y se avisa si no sirve.
- La tarjeta del colegio en «Demos» de la portada (maqueta y, al pasar, la planta) y su vista previa al compartir (`public/og/colegio-demo.jpg`). Como las demás demos, no entra a los buscadores.
- El colegio en inglés en `/en/e/colegio-demo`:
  - el contenido se traduce al cargarlo con `content/espacios/colegio-demo/i18n/en.json` (los ids quedan iguales);
  - los textos de la página van por el diccionario (`lib/i18n-en.ts`);
  - fechas, franja y mensaje de WhatsApp en inglés;
  - selector ES · EN en el aviso de arriba.
- La página vive en `app/_demo/lugar-e.tsx` y la usan `/e` y `/en/e`.
- En inglés, «Primary» y «Sports grounds» para que quepan en la planta.

- **Antesala 360° (`/360`) rediseñada** (Jacobo: «se ve un poco pobre»):
  - la portada es el 360° del salón girando despacio detrás del titular (CSS, sin WebGL);
  - nueva sección «Dónde lo ven sus clientes», con la bio de Instagram, un chat de WhatsApp y la ficha del mapa de un café de ejemplo;
  - «Para quién» sin cajas;
  - el arco de «¿Necesita más?» con una imagen que carga.
- **Cuaderno de Colab del colegio rehecho:** se colgaba en la celda 3 porque llevaba la maqueta pegada (una línea de 3 millones de letras). Ahora baja todo del repositorio con `wget` y pesa 3 KB. La maqueta queda en `pipeline/realista/modelos/`.

**Problemas / bloqueos**
- En PC sin WebGL, `/360` no cargaba (el visor 360° tumbaba la página). Ahora el visor muestra el centro de la imagen, quieto.
- El visor 360° nuevo de la portada tumbaba toda la página en equipos sin WebGL. Ahora solo se monta si hay WebGL y debajo queda la imagen.
- El selector de idioma (un div) quedó dentro del párrafo del aviso y daba error de hidratación (#418). El aviso pasó a ser div, y en producción ya no hay errores.
- Por un nombre repetido se pisó un momento `app/_demo/espacio.tsx` (la página de un espacio del hotel). Se restauró desde git antes de subir nada.

**Siguiente sesión**
- Empezar por: Jacobo corre el cuaderno de Colab (`.tmp/trabajo/colab/colegio-demo_fotos.ipynb`). Después, las fotos y los 360° entran a los paneles del colegio y a «Un día en el colegio».

**Mediciones**
- Giroscopio, 12 pruebas de las cuentas en Node, todas bien. Con el celular de frente, la vista se mueve 4° en vez de saltar.
- Celular simulado en producción (`/360`), 7 escenarios:
  - **Con giroscopio:** el botón aparece y al prender no salta. Girar 90° a la izquierda da −90°, inclinar 45° arriba da 44° y la pantalla acostada deja el horizonte derecho. El dedo corre la vista y al apagar no salta.
  - **Sin giroscopio, con ruido o sin sensor:** sin botón.
  - **iPhone sin datos:** avisa y quita el botón.


---

## 2026-12-20 (noche) · Orden de Jacobo: portada, colegio completo, casa mejorada y fotos del colegio

**Hecho**
- Portada nueva (`/portada-nueva`): después del pasillo, la luz se vuelve una bienvenida (marca Antesala, qué es, «Ver las demos» y «Cotizar mi lugar», los tres pasos del cliente). Debajo va la landing en orden de historia. El menú aparece con la luz final. El pasillo tiene un tope de velocidad (cada puerta se ve ~2 s aunque se baje de golpe), que solo actúa dentro del pasillo, y baja la calidad si el equipo no da.
- Colegio (`/e/colegio-demo`), ya como página completa según `docs/INVESTIGACION-COLEGIOS.md`:
  - aviso de demo y barra fija con «Ver el recorrido» y «Agendar visita»;
  - portada con la planta dibujada del mismo `plano.json` (tocar un nombre lleva a esa zona en 3D);
  - «Escoja la etapa de su hijo», con sus espacios y «Ver su salón en 3D»;
  - recorrido 3D que se monta al acercarse y se levanta al verse, con una fila de zonas abajo y un panel por zona (qué se hace ahí, cómo cuidan a los niños, agendar, anterior/siguiente);
  - «Un día en el colegio» con línea de tiempo;
  - voces marcadas como ejemplo, admisión en tres pasos y agendar (etapa, día hábil sin festivos de fin de año, franja y nombre → mensaje de WhatsApp armado);
  - preguntas, pie y barra fija en el celular;
  - textos en `lugar.json` (esquema ampliado en `lib/espacios.ts`) y `?zona=` para enlazar una zona.
- Zavalía (`/r/zavalia-c78caba3`), también como página completa:
  - portada con la foto del después a todo lo ancho, empresa y obra;
  - «La casa por dentro», que se levanta al llegar (se quitó la intro sobre la maqueta);
  - antes y después;
  - «Ambiente por ambiente», con fotos y la medida del plano, y «Verlo en la casa», que abre el ambiente en 3D;
  - «¿Quiere reformar su casa?» con el mensaje armado y barra fija.
  - No se inventó nada: los datos salen del plano y de las fotos.
- Fotos del colegio desde el mismo 3D:
  - con `?export=1`, la maqueta se exporta a GLB (`ExportarMaqueta.tsx` y `pipeline/realista/exportar-lugar.mjs`, contra producción);
  - `pipeline/realista/lugar_fotos.py` saca en Blender una foto y un 360° por zona, con techos, luz de techo, cielo con sol y terreno;
  - `lugar_notebook.py` arma un cuaderno de Colab que lleva todo adentro (no necesita Kaggle ni clave) y deja las fotos y un .zip en Drive.
- Orientación de los muebles del colegio verificada en los renders de prueba: los pupitres miran al tablero.

**Decisiones**
- D-129: la página del colegio y la de la casa comparten la estructura de página (`components/espacio/espacio.module.css`); las fotos de los lugares de /e salen del mismo 3D en Blender (Colab).

**Problemas / bloqueos**
- En Blender, una ruta de salida relativa se guarda desde la raíz del disco (`C:\.tmp\...`): ahora se usa la ruta absoluta. Quedó una carpeta vacía `C:\.tmp\realista\colegio-prueba`, que Jacobo puede borrar a mano.
- **Error mío:** un `git add docs/` subió al repo público `docs/nucleo-zavalia (2).zip` (fotos originales de Núcleo, incluida comedor-3 sin desenfocar) y el HTML de la página de inicio (commit 6cfbb4f). Se sacaron en el commit siguiente y `docs/*.zip` y `docs/*.html` quedaron en .gitignore, pero siguen en el historial. Jacobo (2026-12-21): no importa, esas fotos ya están publicadas en el Instagram de Núcleo; no se toca el historial.
- Playwright con swiftshader se pone lento con la maqueta montada en 1440 (algunos clics de las capturas se pasan del tiempo); no es un error de la página.

**Siguiente sesión**
- Empezar por: correr el cuaderno de Colab del colegio (Jacobo), bajar el .zip y poner las fotos y los 360° en los paneles de cada zona y en «Un día en el colegio». Después: inglés, vista previa al compartir, tarjeta en «Demos» e indexar el colegio. Probar la portada y el colegio en un celular real.

---

## 2026-12-20 · Demo para colegios: Colegio Los Arrayanes (pasos 1 a 3)

**Hecho**
- Plano ampliado del colegio (franja norte con Huerta, Comedor, Biblioteca y Laboratorio de ciencias; la cancha de microfútbol pasa a Coliseo cubierto). Jacobo lo aprobó («dale apruved»). Fuente en `pipeline/reforma-plano/colegio/` (`ampliar.py`, `plano-ampliado.{json,svg}`).
- Paso 2: `gen.mjs` saca `content/espacios/colegio-demo/plano.json` (muros de 20 cm con huecos de puerta, aberturas sin muro, reja baja del lote, columnas del coliseo y del pasillo, 22 ventanas, `tipo` por ambiente). Loader `lib/espacios.ts` (zod) y `/e/colegio-demo/debug`. Revisado en producción: coincide con el plano.
- Paso 3: `Maqueta3D` acepta `zonas` (varios ambientes se tocan, se encienden y se aíslan como uno; el nombre va sobre el primero). Sin zonas, igual que antes. La sombra y el tope de distancia de la cámara crecen con el lugar. Primera versión de `/e/colegio-demo` (sin indexar ni enlaces): maqueta con las 8 zonas y panel con el color y el nombre.
- Zavalía comparada antes y después (`cap-tmp.mjs`): igual; las únicas diferencias son el ángulo del vaivén de la cámara.

**Decisiones**
- D-128: el colegio en `/e` con el plano ampliado; contenido en `content/espacios/<slug>/`.

**Problemas / bloqueos**
- El nombre «Biblioteca» se esconde en el computador porque choca con Comedor y Laboratorios (paso 5: etiquetas). Las zonas Entrada y Coliseo se aíslan con la caja de todos sus ambientes, que también encierra salones vecinos.
- Todo el piso es del mismo tono (pasto, canchas y salones): es el paso 4. Las etiquetas llevan el ícono de cámara aunque todavía no hay fotos.

**Siguiente sesión**
- Empezar por: paso 4 (pasto, canchas, árboles, cubiertas y muebles; muros de 3 m).

---

## 2026-12-19 · Demo Zavalía 2000 para Núcleo (reforma desde un plano)

**Hecho**
- (tarde, con Jacobo despierto) Pedidos sueltos:
  - Cénit: sin la calculadora «¿Cuánto pagaría al mes?» en la ficha de la unidad.
  - Niebla Alta: sin modo libre (solo el guiado).
  - Vista guiada: el «3D» del piso se veía doble y transparente al arrastrar.
    - Primero se arregló la ronda de fotos para que salte al ángulo más cercano.
    - Luego se cambió por el modelo real del modo libre (D-127): sólido, se gira y se tocan las habitaciones.
    - La cámara encuadra la planta entera en PC y celular.
    - Sobre el fondo oscuro de Niebla en el celular, el botón «2D» activo lleva un aro claro, porque no se veía.
    - Probado en producción: Cénit piso 13 y Niebla Alta piso 4, PC y celular, sin errores.
    - Cada habitación lleva su número con el punto verde o terracota, como en el modo libre, y al tocarlo se abre su ficha. Faltaba siempre el primer letrero porque drei no encontraba a tiempo dónde ponerlo; ahora van en una capa propia (`portal`).
    - En pantallas bajas (1366×590), la lista de habitaciones del piso se desvanece abajo para que se note que sigue, y la última se ve completa al bajar.
- (noche) Revisión de Zavalía en producción, PC y celular: sin errores.
- (noche) Plan de la demo para colegios en `docs/COLEGIO.md`, con los planos que Jacobo dejó en Descargas. No se empieza hasta que Jacobo decida lo de la sección «Antes de empezar»: el plano no trae Comedor, Biblioteca, Laboratorios ni Coliseo, y faltan la letra, si va pública o privada, y las fotos.
- (noche) Cénit en inglés: `/en/p/<slug>`.
  - Los textos de la página, la ficha y el mensaje de WhatsApp pasan por el diccionario.
  - El contenido se traduce con la tabla del lugar (`getProyecto(slug, lang)`); las vistas y los estados se traducen al mostrarlos.
  - «Baños» pasa a «Bathrooms» (era «Restrooms», que no sirve para un apartamento).
  - El recinto sin nombre del plano ya no muestra «0 m²».
- (noche) Revisión del sitio en el celular (TAREAS: «Revisar todo el sitio en el celular»).
  - Ocho páginas a 390 px: ninguna se sale de lado ni da errores. Las capturas de página completa salen vacías porque la portada aparece al bajar; ahora se revisa pantalla por pantalla (`.tmp/trabajo/movil/scroll.mjs`).
  - Portada: en «Cada espacio», el botón «Mover con el teléfono» se montaba sobre el nombre del espacio en la tarjeta 360°. Ahora el visor tiene una opción `compacto`.
  - Después, Jacobo pidió **apagar «Mover con el teléfono»** hasta calibrarlo y probarlo: no lo pidió y no está calibrado. Queda `GIROSCOPIO = false` en `lib/motion.ts`, para el botón del visor 360° y la inclinación de las fotos. Anotado en TAREAS. En producción, 0 botones del giroscopio.
  - Falta seguir con las demos (Niebla Alta, Frailejón, Cénit, La Pradera) pantalla por pantalla.
  - Zavalía: recortes de las parejas de cocina y baño (con `recorteDespues`), revisión a 390×844 y más contraste (sección sobre papel).
- (09:00–10:30, con Jacobo despierto)
  - Cénit en el celular mostraba la llegada de Blender: la vertical es ahora un recorte del video y la foto de Higgsfield, con los pisos pasados al recorte (sin la noche de Blender).
  - Introducción corta de Zavalía (escogida por Jacobo entre tres): el nombre sobre azul y, al irse, la misma maqueta traza su plano de izquierda a derecha con un plano de corte y, sin pausa, se levanta. La primera versión dibujaba un plano SVG aparte y Jacobo vio el corte («no empata»); por eso el trazo va en el 3D. La intro espera a que la maqueta dibuje.
  - Al escoger un ambiente, lo demás desaparece y queda solo ese en 3D (cuatro planos de corte que se cierran sobre él), como la unidad sola en los hoteles.
  - Menos azul (Jacobo: «hay mucho azul»): el azul queda en el escenario, con luz detrás de la casa y cuadrícula de plano; «Antes y después» va sobre papel marfil con parejas numeradas y raya bronce; el pie, azul.
- (08:40, pedido de Jacobo al ver la demo) Señal de que los ambientes se tocan: los nombres con fotos son una píldora con filete champán que late hasta el primer toque (en 2D, el piso se enciende); la ayuda pasa a una píldora con ícono de clic o de dedo, bajo el título (arriba al centro chocaba con «Balcón» y se perdía).
- Portada nueva en pausa; se dio prioridad a la demo de Núcleo Constructora Boutique (docs/ZAVALIA.md).
- Paso 1: `plano.png` → `content/reformas/zavalia/plano.json` (179 paredes, 13 ventanas, mamparas y 18 ambientes en cm, con nombres y medidas del plano). Se revisó en `/r/<clave>/debug`, encima del original.
- Paso 2: `/r/zavalia-c78caba3`, visor genérico en `components/reforma/`.
  - Arranca en 2D (líneas marfil sobre azul noche) y en ~3 s las paredes suben mientras la cámara se inclina (GSAP).
  - Mamparas negras con vidrio esmerilado; sombras del sol (solo se recalculan al subir o bajar las paredes) y sombra al pie de las paredes.
  - Nombres en Bodoni que no se pisan; piso champaña al pasar; panel con antes/después primero, las demás fotos y pantalla completa. Los ambientes sin fotos muestran nombre y medidas.
  - "Ver toda la casa", "Plano / 3D" y giro lento. La cámara encuadra la casa o el ambiente proyectando sus esquinas, en el espacio que dejan título, botones y panel.
  - Sin WebGL, el plano 2D clicable (a lo alto en el celular).
- Paso 3: sección "Antes y después" (6 parejas alineadas a mano con `pipeline/reforma.mjs`; la línea se mueve sola la primera vez) y botón fijo de WhatsApp.
- En el celular, la maqueta no atrapa el dedo: arriba/abajo mueve la página, a los lados gira.
- Ronda de autocrítica (madrugada):
  - Faltaban nombres en la maqueta (Balcón y Living en el celular): drei los mudaba de contenedor al conectar los eventos. Ahora tienen destino fijo y los ambientes chicos quedan montados y ocultos.
  - El giro automático sacaba la casa del encuadre: ahora es un vaivén lento. Más aire arriba (bajo la ayuda) y a los lados.
  - En el celular, al abrir un ambiente casi no se veía la maqueta: el panel baja a 48svh y la cámara encuadra con la misma medida. El nombre encendido lleva fondo para leer las medidas sobre la pared.
  - Plano 2D del celular (sin WebGL) legible: nombres más grandes, sin encimarse, y el comedor diario a lo largo de su franja.
  - Sombras PCF con radio: three 0.187 quitó las "soft".
  - Pantalla completa con flechas (con mouse), contador "2 / 4" y foco en Cerrar.
  - "Antesala" del pie enlaza a la página de inicio.
  - Render más luminoso: las paredes en sombra pasan de gris (168) a marfil (184); las del sol, 232.
  - Tablet (820 y 1024): la ayuda dice "Toque" si la pantalla es táctil; con el panel abierto, los botones se corren al espacio libre; el degradado del título se sostiene sobre las paredes.
  - Celular acostado (844×390): la escena cabe en la pantalla y se ven los botones.
  - Entrada: los nombres nacen ocultos y aparecen ya ordenados (antes se pisaban un instante sobre el plano). Los ocultos no reciben el foco del teclado.
  - Nombres con un halo noche más amplio: se despegan de las paredes marfil. Scripts del plano guardados en `pipeline/reforma-plano/zavalia/` (antes solo en `.tmp`). `pnpm lint` y `pnpm typecheck` del proyecto completo, limpios. Deslizador probado con arrastre y teclado en producción.
  - "Levantando el plano…" llega desde el servidor: la escena ya no queda vacía mientras baja el JavaScript. Fuentes por ruta evaluadas y aplazadas (ver TAREAS).
  - Fluidez en celulares medianos: `PerformanceMonitor` de drei. Si caen los cuadros por segundo, el lienzo baja de densidad 1,75 a 1. Probado en producción con pantalla 2×: en SwiftShader baja a 1 sin errores y la escena queda igual.
  - La línea del antes y después se mueve sola una sola vez por visita, con la primera pareja que se vea. Antes lo hacían las seis al bajar, y se sentía como un truco.
  - Tocar dos ambientes seguidos (menos de 1,4 s) frenaba la cámara a medio camino y luego saltaba: el final del movimiento viejo devolvía el control antes de tiempo. Ahora cada movimiento lleva su número. Los botones tampoco se pueden tocar durante la entrada. Probado en producción: Comedor y, medio segundo después, Cocina termina bien encuadrada y sin saltos.
  - Plano 2D en PC (sin WebGL), que no se había probado: ahora queda debajo de la ayuda y se corre al abrir el panel, así el ambiente elegido no queda tapado. Cada nombre se achica para caber en su ambiente, hasta el 70 % del tamaño (85 % en el celular, para que se siga leyendo).
  - Teclado: Tab recorre los nombres, Enter abre el ambiente y Escape lo cierra (probado en producción). El foco ahora se ve: un anillo champaña en vez del azul del navegador, que no se distinguía sobre el azul noche.
  - Celulares bajos (360×640): escena de 92svh. Al abrir un ambiente se ve la casa encima del panel, y los botones y el WhatsApp no se pisan.
  - Prueba de resistencia en producción: 20 ciclos de abrir y cerrar ambientes alternando Plano y 3D. La memoria JS pasa de 12 a 14 MB, sin errores, y termina en la casa entera. Safari: el CSS servido ya trae `-webkit-backdrop-filter`; `svh` funciona desde iOS 15.4. También bien en 360×800 y 412×915.
  - En el celular, el panel de un ambiente se cierra deslizándolo hacia abajo desde su encabezado; una barrita lo sugiere. Probado en producción: con 40 px vuelve a su lugar, con 160 px se cierra.
  - El arrastre del panel queda solo en el celular: en el computador el panel no es una hoja y arrastrarlo con el mouse lo cerraba sin querer. Verificado en producción con 160 px: el de PC sigue abierto y el del celular se cierra. `docs/PRODUCCION.md` §7b: paso a paso para armar otra reforma.
  - Auditoría de accesibilidad con axe-core (WCAG 2 A/AA y buenas prácticas) en producción, en PC y celular: vista inicial, panel abierto y pantalla completa. Encontró un solo problema, la fila de fotos de la pantalla completa, que no se alcanzaba con el teclado; ya está corregido y quedan 0 problemas.
  - Coherencia con el plano (regla 9): la superposición en `/debug` coincide. Pero dos nombres tenían un calificativo que no está ni en el plano ni en el LEEME: "Dormitorio principal" y "Baño de servicio". Volvieron a "Dormitorio" y "Baño", como dice el plano. "Dormitorio de servicio" sí viene del LEEME de Núcleo.
  - Las fotos con marca de agua no están en el repo. **El repo de GitHub es público**: la clave del enlace se ve en `reforma.json` y la foto original de `comedor-3` con la persona quedó en el historial. La copia actual ya va desenfocada en la fuente; lo demás lo decide Jacobo (está en TAREAS como urgente).
  - Regresión en producción a las 02:30: PC, celular, sin WebGL, tablets (820, 1024) y acostado, sin errores; WhatsApp, título, noindex y vista previa bien.
  - Peso de la primera carga en el celular: ~1,2 MB (JS 525 KB, imágenes 498 KB, fuentes 155 KB).

**Decisiones** (detalle en DECISIONES.md)
- D-126: demo de reforma desde un plano, con enlace privado.

**Problemas / bloqueos**
- El PNG del plano no está a la misma escala en x y en y (~4 %): se usan dos escalas sacadas de las cotas.
- Las parejas del living, el baño y el comedor diario se tomaron desde ángulos muy distintos: alinean solo en lo grueso.
- La fluidez no se puede medir aquí (SwiftShader): falta un celular real.
- Vercel activó su "Security Checkpoint" (403) contra esta red tras muchas consultas seguidas con curl. Se levantó solo en unos minutos; para esperar despliegues, consultar como mucho cada 45 s.

**Siguiente sesión**
- Empezar por (en orden): 1) **pasar el repo de GitHub a privado** antes de mandar el enlace (la clave y la foto original con la persona se ven desde ahí); 2) lo que diga Jacobo al verla en su celular; 3) el número de WhatsApp de Núcleo; 4) cuál es el baño de `bano-1`. Después, seguir la portada nueva (etapa 3).

## 2026-12-18 · Portada nueva: etapa 2, cielo y entrada con sonido

**Hecho**
- Etapa 2 del pasillo: los paneles tienen cuerpo (cubitos con cara de foto, canto de luz y vidrio atrás), se arman en oleada por columnas, destellan y suenan al encajar (`sonido.panel()`); la red de líneas lleva pulsos de datos. La cámara respira un poco aunque no se mueva el scroll.
- Fondo (Jacobo: "se ve vacío", "un muro al final", "tipo Oblivion"): sin bóveda ni muro; cielo con horizonte de luz cálida, bruma y estrellas; piso infinito con la cuadrícula entera y una onda de escaneo que avanza.
- Cada recuerdo se arma más despacio y con más scroll (la escena pasó a 2100svh). Se probó bajar el brillo y se devolvió (a Jacobo le gusta); luego un ajuste fino: bloom 0,8 (0,62 en celular), el destello ya no es una mancha blanca y cada foto se baja según qué tan clara es (el glamping, la más clara, baja más).
- Entrada antes de empezar: logo, "Esta visita tiene sonido", "Entrar con sonido" / "Entrar sin sonido". Mientras tanto carga el 3D detrás; bajar con el scroll también entra (sin sonido).
- La intro ya no se traba al salir el texto: la pregunta anima solo opacidad y escala (sin desenfoque ni espaciado animado), el 3D no dibuja mientras la pantalla está en negro, los textos van en su propia capa y se quitaron los `backdrop-filter`.
- Indicación de scroll explícita: "Baje con el mouse para recorrer el pasillo" (PC) y "Deslice el dedo hacia arriba" (celular), en una píldora que late. El lema tiene una sombra abajo y se lee. Botón de sonido solo ícono en el celular. Sin "Puerta 1, Puerta 2".
- Al compartir `/` y `/portada-nueva` sale el logo (`public/og/antesala-logo.jpg`, 1200×630, azul de la marca).

**Decisiones** (detalle en DECISIONES.md)
- D-125: la visita arranca con una entrada de sonido (con / sin) antes de la pregunta.

**Problemas / bloqueos**
- En las capturas (SwiftShader) la intro corre lenta en PC; la fluidez real la revisa Jacobo en su navegador y en el celular.

**Siguiente sesión**
- Empezar por: lo que diga Jacobo de la entrada, la intro y el brillo; luego la etapa 3 (luz), etapa 4 (ritmo de cámara) y la red de líneas del celular.

## 2026-12-18 · Portada nueva: pasillo de recuerdos en código

**Hecho**
- Pasillo de recuerdos en three.js (`components/portada/recuerdos3d.ts`): rieles de luz, línea en el techo, piso que refleja, polvo, bloom; en cada puerta la cámara gira y el recuerdo se arma despacio en paneles cuadrados con borde dorado y una red de líneas (tipo Animus) desde fuera del pasillo; al volver se desarma. Sin WebGL o en modo ligero queda la maqueta CSS.
- Memoria de fondo: ~280 paneles (120 en celular) con pedazos de las cinco fotos, a distintas profundidades, unidos por una red tenue. Estructura del fondo: bóveda de paneles con celdas doradas que respiran, piso de paneles afuera del pasillo y una capa de vidrios oscuros.
- Intro: la pregunta primero, sola sobre negro, en Cinzel espaciado (letra de tráiler); luego ANTESALA, la rendija y la puerta.
- Textos de cada puerta más grandes y con contraste; "Entrar a …" como botón. La visibilidad de los textos se calcula del scroll (antes quedaba "Un glamping…" encima de "Esta es la antesala").
- Higgsfield (8,68 créditos, quedan 1,32): foto del pasillo de hotel boutique (Nano Banana 2), video Hailuo 6 s y 1080p. Se probó como base que se rompe en paneles; descartado por Jacobo (no se siente que se camina). Archivos en `.tmp/trabajo/portada/hf-pasillo*`.

**Decisiones** (detalle en DECISIONES.md)
- D-124: el pasillo es de recuerdos y se hace en código, sin video; se mejora por etapas.

**Problemas / bloqueos**
- Fotos quemadas al acercarse: era el polvo aditivo detrás de las paredes (se veía a través de la foto). Arreglado.
- Video en negro: three.js reservaba la textura con `video.width` (0). Arreglado antes de descartar el video.
- No se puede medir la fluidez aquí (el T440p no tiene GPU; las capturas usan SwiftShader). Jacobo lo revisa en su navegador.

**Siguiente sesión**
- Empezar por: lo que diga Jacobo de la memoria de fondo y la bóveda; luego la etapa 2 (paneles con cuerpo: cubitos, oleada, destello y sonido al encajar), luz y ritmo de cámara. Revisar fluidez en un celular real.

## 2026-12-17 · Portada nueva (pasillo de puertas), Cénit y vueltas a Antesala

**Hecho**
- Cénit: el letrero de la foto 4K dice CÉNIT (antes "CANY").
- Vista guiada: botón "← Inicio" arriba a la izquierda en todas (Cénit vuelve a `/p/cenit`, los hoteles a su entrada; la X también).
- Preventa, salón y lotes: "← ANTESALA" en la franja de arriba, como ya tenían los hoteles (`components/brand/VolverAntesala.tsx`).
- Portada nueva (`/portada-nueva`, noindex, sin enlaces): primero un prototipo con la llegada a Niebla Alta (descartado por Jacobo: "muy específico, el mismo problema"); luego **el pasillo de puertas** en CSS 3D (maqueta): pregunta sobre fondo liso ("¿Y si sus clientes pudieran entrar antes de llegar?"), la puerta se abre ("Esta es la antesala."), caminata por el pasillo, en cada puerta la cámara gira y se abre a un lugar (glamping, hotel, preventa, salón, lote) con su frase y su demo; al fondo la puerta doble con luz. Botón "Activar sonido" (Web Audio, sin archivos). Después del pasillo sigue la página de siempre, sin el edificio 3D, sin la calculadora de comisión y sin cine/ligero en el menú.
- La portada pasó a un componente compartido (`components/producto/Landing.tsx`): `/` igual que antes, `/portada-nueva` con `pasillo`.
- "Cómo trabajamos" (en las dos portadas): un verbo por paso, textos cortos y una línea de luz que enciende cada paso (`Flujo.tsx`); "Qué necesitamos" más corto.

**Decisiones** (detalle en DECISIONES.md)
- D-123: la portada nueva es un pasillo de puertas; la versión CSS es la maqueta y la escena final va por Higgsfield.

**Problemas / bloqueos**
- El servidor de desarrollo tarda más de 10 min en compilar en el T440p: se verificó en producción con Playwright (rutas sin enlaces).
- Los giros de cámara del pasillo no salen en un solo video de IA; un video por puerta costaría unos 30 créditos.

**Siguiente sesión**
- Empezar por: redefinir con Jacobo el final del pasillo (cómo se hace en Higgsfield: video de la caminata + foto de cada puerta de frente, o puertas que se abren de lado sin girar). Hay 10 créditos; la primera pieza sería la foto real del pasillo (1,5) con `.tmp/trabajo/portada/maqueta/` como guía.

## 2026-12-16 (noche) · Panel de la unidad y pisos de Niebla Alta

**Hecho**
- Panel de la unidad en la vista guiada rehecho (`components/hotel/UnidadVistas.tsx`, reemplaza a `PlanOr3d` + la sección por espacio): una sola fila Plano · 3D | Fotos · 360° con la pastilla deslizándose; la vista nueva se abre del centro a los lados con una rendija de luz (la puerta del landing); abajo, "Siguiente" lleva a la próxima vista. Las fotos de todos los espacios van seguidas con el nombre y un botón 360° por espacio; la pestaña 360° muestra los espacios en tarjetas y abre `Recorrido360` (como en el libre). Tocar un espacio en el plano lleva a sus fotos; doble toque en la maqueta abre su 360°. Se filtran las capturas viejas (`renders/`) si hay fotos buenas. Los 360° de la guiada ahora traen sus puntos de paso (`hotspots`).
- Pisos de la vista guiada horizontal: sin luces de ventanas; el piso entero se ilumina con el borde por las franjas blancas del concreto.
- Revisado con Chrome a 1366 y 390.

**Problemas / bloqueos**
- Colab: 201 en 73 min y 402 en 86 min; la sesión gratis avisó que podía durar 40 min más. Jacobo detiene la celda 3 y corre la 4 para subir lo hecho; el cuaderno retoma sin repetir.

**Siguiente sesión**
- Empezar por: bajar de Kaggle `antesala-salida`, importar 201 y 402 y revisar por qué el render tarda tanto (posible CPU en vez de GPU).

---

## 2026-12-16 · Llegada de Niebla Alta con Google Flow

**Hecho**
- Jacobo pasó el render de Blender (f071) por Google Flow: la foto quedó al nivel de la de Cénit (luz de atardecer, cerros, vecinos de ladrillo, parque con gente) y conserva el edificio: primer piso, 4 de ladrillo, penthouse, pérgola y letrero.
- Video de llegada: con inicio y fin distintos Flow fundía dos ángulos (edificio fantasma). Funcionó pedir solo el inicio (la foto buena) con el dron alejándose y la escena quieta, e invertirlo con ffmpeg: termina exacto en la foto (diferencia media 7/255, sin corrimiento).
- Vista guiada horizontal de Niebla Alta: video y foto nuevos, 1344×756, pisos 1 a 6 marcados de nuevo; se quitó la noche horizontal (era de otra cámara). Revisado a 1440 con Chrome: el piso 3 cae sobre la tercera franja de ladrillo.
- Cuaderno de Colab con la celda 4 que sube la salida a Kaggle `antesala-salida`; Colab corriendo interiores desde las 17:40.

**Siguiente**
- Noche y vertical en Flow; foto en 2K; Cénit con el mismo método; bajar e importar lo de Colab.

**Nota**
- El navegador de pruebas (chrome-headless-shell) no reproduce H.264: para la vista guiada hay que capturar con `channel: 'chrome'`.

## 2026-12-15 · Portada sin precios: "Lo que hacemos" · Colab corriendo

**Hecho**
- La sección de precios de la portada es ahora "Lo que hacemos": siete servicios, del 360° al edificio completo en 3D, cada uno con su ejemplo y "Se cotiza", más el piloto fundador (D-120). Revisada con capturas a 390 y 1440.
- Colab: Jacobo subió el notebook nuevo en la cuenta de siempre (perfil "I") y bajó los tres paquetes de Kaggle; arranca la corrida.

- Primer exterior de Colab (Niebla Alta de día, 35 min por 19 cuadros): Jacobo, "genuinamente está feo". Cerros de juguete, neblina verde, vecinos con ventanas de puntitos, pasto seco y luz plana. Se paró la corrida de exteriores; Colab sigue solo con interiores y La Pradera (`SALTAR=ext`, notebook `antesala_render_interiores.ipynb`) y al final sube la salida a Kaggle (`antesala-salida`, privado) para bajarla desde aquí.
- Exterior rehecho, probado en el PC con cuadros pequeños (`.tmp/trabajo/tarde/`): toma de tarde con cielo de foto con nubes doradas (evening_road_01), sol a 24° cálido y de frente, fachadas de foto de ambientCG en los vecinos (A día, B tarde, C noche), césped, parque con matas, flores, bancas y árboles, árboles frondosos (tree_small_02), cerros como silueta sin sombra, AgX Punchy, ladrillo con más relieve y vidrio que refleja. Se encontraron: el cielo físico de Blender 5.2 se llama MULTIPLE_SCATTERING, los cerros tapaban el sol y el bloom (Glare) de 5.2 dejaba la imagen en negro (apagado).
- Importador de la corrida (`importar_renders.py`): video de llegada interpolado con ffmpeg si solo hay uno de cada cuatro cuadros (probado, sin fantasmas).
- Higgsfield: 2 créditos. Imagen 2, video Kling con primer y último cuadro 6,25. Se va a probar Google Flow (Nano Banana gratis) con la base de Blender: `.tmp/trabajo/flow/`.

**Siguiente**
- Jacobo prueba Flow con `flow/niebla-alta-h/f071.jpg` y `flow/instrucciones.txt`. Si el resultado sirve, las imágenes clave salen con IA sobre la base de Blender (cuidando que los pisos queden en su sitio, regla 9) y el video de llegada con Kling (créditos) o Blender.
- Bajar `antesala-salida` de Kaggle cuando Colab termine e importarla.

---

## 2026-12-11/12 · Antesala 360°, exterior realista y la corrida grande de Kaggle

**Hecho**
- Antesala 360° (D-119): página `/360` para restaurantes, cafés, bares, gimnasios, consultorios, spas, tiendas y showrooms, con hero, ejemplo 360°, para quién, 3 pasos, qué incluye, "Desde $390.000, pago único" (`lib/antesala360.ts`) y WhatsApp. Además, sección en la portada antes de las demos, "360°" en el menú y el pie, y vista previa para compartir (`public/og/antesala-360.jpg`)
- Ajustes de Jacobo a `/360`:
  - visor con Salón de eventos, Jardín, Habitación (Cénit Hotel) y Domo;
  - arco del hero con el salón montado (`public/demo/casa-almendro-salon-arco.webp`, recorte en perspectiva del 360°);
  - nota bajo el visor y "Una sola visita. Sin interrumpir su día." bajo el botón;
  - sin animaciones de aparecer;
  - en el celular el 360° se ve quieto y se abre con "Ampliar el 360°" (`Ejemplo360`)
- Exterior realista (D-118): `exportar-exterior.spec.ts` exporta la escena entera (también el entorno de `Backdrop`) y las cámaras del guiado; `exterior.py` la renderiza en Cycles con cielo HDRI, sol, materiales PBR, árboles y matas de Poly Haven, neblina y, de noche, interiores encendidos, calle mojada y estelas de carros. Un solo kernel (`kaggle_todo.py`) con exteriores, interiores y La Pradera por prioridad, cada trabajo en su proceso y corte antes de las 12 h

**Decisiones** (detalle en DECISIONES.md)
- D-118: exterior realista con las mismas cámaras del guiado; una sola corrida en Kaggle
- D-119: Antesala 360° como producto aparte, con sus ajustes

**Problemas / bloqueos**
- Kaggle no corre nada de la cuenta. `antesala-todo` estuvo 12 h en cola; lo que se probó:
  - otra vez con `machine_shape: NvidiaTeslaT4`;
  - kernel nuevo `antesala-render-todo` igual a la prueba que sí corrió;
  - token nuevo;
  - un kernel sin GPU que solo imprime: también quedó en cola.

  Queda `antesala-render-todo` v2 en cola. Jacobo lo revisa en la web (sesiones fantasma, verificación del teléfono, notebook a mano)
- La recepción de Niebla Alta no tiene 360°: en `/360` va la Habitación de Cénit Hotel hasta que exista
- La prueba local del exterior armó la escena completa, pero en CPU no alcanzó a renderizar; Jacobo pidió no esperarla

**Siguiente sesión**
- Empezar por: ver si Kaggle ya corre. Si sí, bajar la salida, armar los videos de llegada (24 fps) y las fotos de pisos, copiar interiores y La Pradera a `content/` y revisar con capturas. Si no, revisar con Jacobo lo que encontró en la web. Después, la revisión del celular de Cénit y Frailejón, y la propuesta de la portada animada

---

## 2026-12-10 · Noche · Página de la unidad nueva, 360° exactos, Comparar, doble toque y La zona con acercamiento

**Hecho**
- Página de la unidad (Niebla Alta, Frailejón; Jacobo y su hermano): fotos que pasan solas con "Ver en 360°" en ámbar, 3D o plano al lado, precio y Reservar arriba; en el celular dos botones grandes (360° y 3D) y el 3D en su propia ventana. Las capturas viejas del visor (`renders/`) ya no entran al carrusel y el orden "una por espacio" se calcula después de filtrar por nivel (`UnidadExperiencia`, `FotosCarrusel`)
- 360° a pantalla completa (`Recorrido360`): puertas "Pasar a" (pastilla oscura con círculo ámbar, `.puerta-360`, también en el 360° de la escena), tira de espacios con foto. Los 360° de Blender ahora miran hacia donde deben (`lib/pano.ts`, `panoGiro`) y las puertas salen del punto exacto de la cámara (`eye`, calculado con `SOLO_OJOS=1` en `amoblar.py` e importado con `ojos_360.py`; 56 vistas en Niebla Alta, Cénit, Cénit Hotel y Frailejón)
- Comparar: `Comparador` conectado (2 o 3 lado a lado también en el celular, área en barras, personas, qué tiene cada una)
- Doble toque para entrar a un espacio desde la maqueta 3D (`RoomViewer`): el primero lo marca en ámbar con "Toque otra vez para entrar"
- Sin cursiva en los títulos y frases de los hoteles; Cénit solo con el guiado (`site.libre: false`)
- Botón 360° ámbar (`boton-360`) en el espacio, el guiado y la ficha y tarjetas de Cénit
- Navegación: volver de la unidad, del espacio y de Comparar lleva a la portada (`#habitaciones`); `/lista` se queda como modo sin 3D
- La Pradera, La zona: escalera País → Región → Cerca → Los lotes (la foto desde arriba), con + y −, nombres de nivel y doble toque; al cambiar, la imagen se acerca o aleja tapada por cuadritos blancos que se van al cargar la siguiente
- Kaggle: `lotes.py` con modo REAL (pasto, árboles, orillas, cercas vivas); dataset `antesala-interiores` (13 unidades) y kernel `antesala-render-interiores` listo

**Decisiones** (detalle en DECISIONES.md)
- D-117: 360° orientados y con puertas desde el punto de la cámara; doble toque en la maqueta; la unidad abre con fotos + 3D

**Problemas / bloqueos**
- Kaggle: `antesala-lotes-dentro` y `antesala-lotes-arriba` llevan horas en cola (fila de las T4 gratis; la P100 ya no se ofrece). Con 2 en cola no deja lanzar el de interiores: un intento automático cada 5 min
- `UnidadVisor`, `PorLugar` y `TextoVivo` siguen sin usar y sin subir (de otra sesión)

**Siguiente sesión**
- Empezar por: bajar lo de Kaggle cuando termine (lote por dentro → `media/lote-<código>-360/lado.jpg`; desde arriba → `arriba-h/v`; interiores → fotos y 360° de las 13 unidades) y revisar contra los planos. Después, la revisión del celular de Cénit, Frailejón y Akuare (TAREAS)

---

## 2026-12-10 · Tarde · Mapa de La Pradera con animaciones y Cénit con su foto principal

**Hecho**
- Mapa de lotes (computador): el panel de la derecha se esconde y vuelve con una pestaña; la ficha se amplía con el 360° de la vista del lote ahí mismo; los controles del mapa se corren con el ancho del panel (`--panel`/`--hoja`)
- Animaciones (se ven con movimiento reducido, D-067): fundido con acercamiento al cambiar perspectiva ↔ desde arriba; "en el mapa" sube despacio (no el salto del navegador), acerca la cámara al lote y lo hace brillar con lo demás oscuro ~3,6 s
- Celular: manito que va y viene en el mapa; la pista sale cuando el mapa entra en pantalla
- Cénit: la foto realista de noche con el parque reemplaza `fachada-noche.jpg` (mismo encuadre, 14 pisos + lobby) y queda como foto principal debajo de la portada (`cover` opcional en `proyecto.json`)

**Problemas / bloqueos**
- La Pradera "desde arriba" se ve de juguete; Mapbox sigue sin clave en Vercel (Jacobo); Higgsfield: 2 créditos sin gastar

**Siguiente sesión**
- Empezar por: la revisión del celular (TAREAS, "Sesión de la noche del 2026-12-10"), Niebla Alta primero: el panel del espacio tapa la pantalla
- Después: el lote por dentro (360° con casa de ejemplo, Blender + Kaggle) y "desde arriba" más real

---

## 2026-12-10 · Mediodía · La Pradera lista: aéreo fotográfico, la zona, desde arriba y 360°

**Hecho**
- `/l/pradera` con "La zona": imagen satelital de Mapbox con el círculo de la zona aproximada (al occidente de Sopó, en la sabana) y 8 lugares numerados con minutos en carro; botones Cerca y Región, y al tocar un lugar se encuadran la zona y ese lugar. Sin token, la lista sola.
- Aéreo fotorrealista: el render de Blender pasado por Nano Banana Pro (Higgsfield, 2 créditos). Los lotes siguen cayendo encima; la casita que inventó la IA se tapó con césped. Recortes de amenidades, tarjeta de la portada y vista previa al compartir, rehechos (`RETOQUE=0 node pipeline/lotes/recortes.mjs`).
- Blender: "desde arriba" vertical y horizontal y los 360° de las 4 vistas (una cadena, 11:36 a 12:37). El botón Perspectiva · Desde arriba ya aparece.
- Higgsfield por el CLI (`higgsfield`), cuenta gratis: quedan 6 créditos. Kaggle revisado: T4 ×2 gratis, ~30 h/semana, sesiones de 12 h, pide verificar el celular.
- Capturas a 390×844 y 1440×900 (entrada, desde arriba, vistas 360°, la zona cerca y región), revisadas. Lint, typecheck y build sin errores.

- Cénit: la foto de noche de la portada pasada por IA (Nano Banana Pro, 4 créditos con el parque que pidió Jacobo); la torre sigue igual piso por piso y el letrero "CÉNIT" se repintó a mano. También es la vista previa al compartir (`pipeline/og.mjs`). Quedan 2 créditos.
- Kaggle conectado (usuario jacobolopez34): `lotes.py` acepta `PH` (carpeta de assets) y `GPU=1` (OptiX o CUDA); dataset privado con lo que usa La Pradera (183 MB) y un kernel de prueba: aéreo a 128 muestras con 22.000 árboles y un 360° de 4096 px.

**Decisiones**
- D-115: la zona con la imagen estática de Mapbox; el aéreo con IA, revisado contra los lotes.

**Problemas / bloqueos**
- Mapbox GL JS: las teselas satelitales responden 429 con la cuenta sin tarjeta; se cambió a la imagen estática y se quitó `mapbox-gl`.
- GPT Image 2.6 no está en el plan gratis de Higgsfield. El segundo intento con Nano Banana para quitar la casita no la quitó (2 créditos perdidos); se tapó a mano.
- En Vercel falta `NEXT_PUBLIC_MAPBOX_TOKEN`: hasta que Jacobo lo ponga, la página publicada muestra la lista de lugares sin la imagen.

**Siguiente sesión**
- Empezar por: confirmar que Jacobo puso el token en Vercel y ver "La zona" en el sitio en vivo; si verificó Kaggle, armar el notebook con Blender y la escena realista de La Pradera.

## 2026-12-10 · Mañana · La Pradera se recorre desde el aire

**Hecho**
- Render final del aéreo de La Pradera (1800×1200, 32 muestras, `BRUMA=0.00015`, árboles livianos): 32 min, 9 GB de memoria (antes, con los pinos de Poly Haven, 17-30 GB y se trababa). El crudo queda en `.tmp/realista/pradera-aereo-crudo.jpg`.
- `pipeline/lotes/recortes.mjs`: retoque del aéreo (contraste y viñeta, sin amarillear el pasto), fotos de las 4 amenidades recortadas del mismo aéreo, foto de cada vista si falta, el aéreo con los lotes pintados para la tarjeta de la portada y la imagen al compartir.
- `/l/pradera` rehecha con las 7 reglas del orquestador (D-114): entrada aérea a pantalla completa que se acerca, mapa a 100svh con pellizco, arrastre y botones (+, −, ver todo), toque al lote que contiene el punto o al más cercano, ficha con la foto de la vista y "Separar por WhatsApp", filtros que oscurecen la foto y encienden solo los lotes que pasan (y encuadran el mapa en ellos), lista detrás de "Ver lista", amenidades como tarjetas con foto. `lotes.json` suma `views` y `text` en las amenidades (desde `pipeline/gen_pradera.mjs`; los 24 lotes no cambiaron).
- `lotes.py -- vistas`: la misma escena con la cámara a la altura de los ojos desde un lote; las 4 vistas salen en una sola pasada (la escena se arma una vez). La del lago quedó creíble: cerca blanca, el lago con reflejos y el bosque detrás.
- Portada: en el paso 5 del recorrido, el 360° y una foto de la sala lado a lado; el que tiene el mouse encima se abre (Jacobo: "|_|_| sin el mouse, |_____|_| con el mouse en el 360"). Antes eran el 360° y cuatro fotos.
- Capturas a 390×844 (entrada, mapa, ficha abierta, filtro activo, lista, amenidades) y a 1440×900, revisadas. Gestos probados en el sitio en vivo con toques reales (CDP): arrastre, pellizco y alejar hasta el límite.
- Las 4 vistas a la altura de los ojos en Blender (960×640, 16 muestras, ~12 min cada una con la escena armada una vez), instaladas con `pipeline/lotes/vistas.mjs`.
- La Pradera en inglés: `/en/l/pradera` con selector ES · EN; la parcelación se traduce al cargarla (solo textos; códigos y estados no) y la interfaz con `t()`.

- Después de verla en su celular (Jacobo): letra nueva (Fraunces, Hanken Grotesk y DM Mono, en el tema de `lib/lotes-tema.ts`) y ficha propia (foto de la vista a todo el ancho con sello de estado, plano del lote con medidas y vía, libro de medidas, botones rectangulares); el mapa del celular cubre la pantalla sin franjas, arrastrar en vertical baja la página y al escoger un lote el mapa se acerca; sección sin mapa (todos los lotes en tarjetas y las vistas en grande); modo "desde arriba" y 360° listos en código y en `lotes.py`, sin renderizar (Jacobo pidió pausar Blender).
- Mapa satelital revisado: Esri y MapTiler gratis no permiten uso comercial; EOX Sentinel-2 2016 sí (CC BY 4.0) pero a 10 m por píxel; Mapbox da 50.000 cargas al mes gratis y permite uso comercial con atribución. Propuesta: Mapbox para "la zona", con alejamiento limitado.

**Decisiones**
- D-114: la página de una parcelación se recorre desde el aire.

**Problemas / bloqueos**
- En desarrollo React corre los efectos dos veces al montar y el encuadre del filtro se disparaba al cargar (el mapa arrancaba lejísimos en el celular); ahora compara con el filtro anterior.
- El servidor de desarrollo se quedó con el esquema viejo de `lib/lotes.ts` (`p.views is not iterable`); se reinició.
- El aéreo se ve como maqueta 3D, no como foto de dron (la referencia que mandó Jacobo casi seguro es IA). Opción: pasarlo por IA conservando las posiciones, como el de Frailejón; Higgsfield pide volver a iniciar sesión.

**Siguiente sesión**
- Empezar por: revisar en el celular de Jacobo `/l/pradera` (que el pellizco y el toque se sientan bien en un teléfono real); después, el mapa satelital de "la zona" (licencia) y el inglés de la preventa de Cénit (`/p/cenit`, unas 1.100 líneas de interfaz).

## 2026-12-10 · Noche antes del envío a 111 personas

**Hecho**
- Precios por nicho (D-112, por confirmar con Jacobo): salón desde $1.000.000 con 3 montajes en 360°; pestaña nueva "Inmobiliarias y agentes", desde $250.000 por inmueble y sin mensualidad; el 360° en sitio sube de $100.000 a $150.000. Las cuatro pestañas van en el HTML aunque no se toquen (la revisión de la otra conversación no veía los precios de salones y preventa).
- Vista previa al compartir (Open Graph): imagen de 1200×630 por página con foto, nombre y aviso de demo (`pipeline/og.mjs` → `public/og/`), conectada con `lib/og.ts` en la portada, el hotel, el proyecto y el salón. Las fachadas de Niebla y Cénit se veían de juego: van interiores de Blender (sala del penthouse 601, habitación superior de Cénit) y la portada es un collage (domo, sala, Casa Almendro).
- Conteo de visitas: script oficial de Vercel Web Analytics en el layout raíz (solo en Vercel). Falta que Jacobo lo active en Vercel → Analytics → Enable.
- TAREAS: bloque "Envío a 111 personas" con lo de Claude y lo de Jacobo; dos tareas viejas marcadas (Frailejón "El terreno" y los textos del recorrido ya estaban).

**Problemas / bloqueos**
- Jacobo se quedó sin internet a las 23:50; se paró todo menos los renders y se retomó a las 00:20.
- **La Pradera no renderiza en este PC con el bosque de pinos:** la prueba 4 (9.000 pinos) estuvo 5 h trabada y la 5 (4.000) igual: Blender llega a 5-6 GB en RAM y 30 GB reservados, el PC se queda sin memoria (11 GB) y casi no usa CPU. La prueba 3 (sin el bosque de la montaña) sí salió en ~35 min. Se prueba sin pinos (`PINOS=0`); si sale, el bosque va con menos detalle (pinos de pocas caras o tarjetas) o en un PC con más memoria.
- `pnpm add @vercel/analytics` se trabó (CPU ocupada por Blender) y al cortarlo dejó `node_modules` incompleto (sin `.bin`, `es-abstract` a medias). Se arregló con `pnpm install --offline --frozen-lockfile --force` (sin descargar). Por eso Analytics va con el script y no con el paquete.

**Hecho en la mañana (06:00 a 09:00)**
- La Pradera en `/l/pradera` (D-113): plano dibujado con el estado de cada lote, filtros, ficha, lista, amenidades, barra de abajo con WhatsApp; tarjeta en la portada y vista previa.
- Revisión a 390 px de la portada y las 4 demos en vivo: solo Frailejón tenía recuadros de "imagen en preparación" (restaurante, fogata, mirador); ahora van con su texto.
- Cénit: plantas de los pisos 1, 2 y 3 rehorneadas con el sol alto (16 min por piso); las unidades de atrás ya no quedan en sombra.
- Frailejón con diseño propio: tema "atardecer" (D-113).
- La causa de la memoria de La Pradera: los pinos de Poly Haven (pine_tree_01 pesa 937 MB) llevaban la escena a 25,7 millones de vértices. Con árboles livianos la prueba salió en 13 min; la primera quedó con demasiada bruma.

**Siguiente sesión**
- Empezar por: ver la última prueba de La Pradera (`.tmp/trabajo/pradera-prueba8.jpg`); si se ve bien, el aéreo final (`PINOS=9000 BRUMA=… blender -b -P pipeline/lotes/lotes.py -- aereo <ruta>/media/aereo.jpg 64 2400`) y la página la toma sola. El plan de la noche quedó en `.tmp/trabajo/plan-noche-2026-12-09.md`.

---

## 2026-12-09 (6) · Ajustes de Cénit y de la portada

**Hecho**
- Preventa: la etiqueta del piso aparece junto al piso señalado (entra como humo); "Mire cada piso" al pie de la portada baja deslizando a los pisos; la portada ocupa la pantalla sin cortar la torre y las secciones entran suaves; las pestañas de la ficha ya no muestran la barra con flechas (era la barra de desplazamiento de Windows, no algo de accesibilidad).
- Visor del hotel en venta: "4 unidades" y "Todas las unidades" en vez de habitaciones.
- Portada de Antesala: en "Cada espacio" el dormitorio va en 360° (el mismo de la demo, arrastrable y con pantalla completa) al lado de las fotos; "La reserva" alterna hotel, preventa y salón con los datos de cada demo; "Calcular el mío" pasó a "Pedir mi precio" y lleva a la cotización (Jacobo prefiere dar él el precio).
- Sombra en las plantas 3D de Cénit (unidades de atrás oscuras): venía del sol a 42° del horneado. `amoblar.py` ahora usa sol casi vertical y más cielo en las plantas. Falta volver a hornear: `bash pipeline/realista/noche_cenit.sh` de noche (necesita `pnpm build` y `pnpm start` corriendo).

**Siguiente sesión**
- Empezar por: revisar las plantas rehorneadas de Cénit; sacar el stash del rediseño de la portada (va a chocar con `app/page.tsx`, `Recorrido.tsx` y `landing.module.css`).
- Pendiente de decidir: el panel para que el cliente marque vendidas y disponibles (ver TAREAS).

---

## 2026-12-09 (5) · Cénit en una sola página, noche de vidrio, 3D y 360°

**Hecho**
- D-111: `/h/cenit` redirige a `/p/cenit` (campo `home`). La preventa se rehízo oscura: torre de vidrio en volumen (cada ventana es una unidad, se encienden al entrar y un reflejo cruza el vidrio; tocar un piso lo abre), "Así es cada unidad" con 3D, 360° y plano por tipo, y la ficha con pestañas Plano, 3D, Por dentro (fotos y 360° de cada espacio) y La vista.
- Revisado con capturas a 390 y 1440 en local: portada, tarjetas, la maqueta 3D, el 360° y la planta.

**Siguiente sesión**
- Empezar por: sacar el stash del rediseño de la portada. Cénit: inglés; la torre de la portada a 390 queda bajo el pliegue (evaluar ponerla más arriba o más chica).

---

## 2026-12-09 (4) · Cénit para inversión, demos de la portada y 360° del salón

**Hecho**
- Cénit (D-110): habitaciones de hotel para invertir en `/h/cenit` y `/p/cenit` con los mismos datos (52 unidades, 24 vendidas, desde $345.000.000); el hotel quedó en `/h/cenit-hotel`. Recorrido guiado en `/h/cenit/guiada`.
- Portada: Cénit volvió a "Pruébelo usted" (Entrar y Escoger unidad); las demos alternan la foto por posición. "Para quién": dos botones del mismo ancho por tarjeta, alineados abajo.
- Casa Almendro: el 360° de los montajes tiene pantalla completa (la del navegador o, en iPhone, la caja a toda la ventana) y una manito que va y viene con "Arrastre para mirar alrededor" hasta el primer toque.
- Visor en venta o arriendo: sin consulta de fechas, "Unidades" en el menú, "Elige tu unidad" y "Demo · proyecto ficticio".

**Problemas / bloqueos**
- Un deploy falló: los componentes de cliente de la preventa importaban `unitNoun` de `lib/proyecto.ts`, que usa `node:fs`. Se movió a `lib/unit-noun.ts`. Nada de cliente puede importar de `lib/proyecto.ts` salvo tipos.
- Sigue guardado sin revisar el stash "demos y portada (sin revisar)" (rediseño de la portada, Frailejón, comparador, carrusel, planos con medidas); `app/page.tsx` va a chocar con lo de hoy.

**Siguiente sesión**
- Empezar por: sacar el stash, resolver `app/page.tsx`, compilar y revisar con capturas a 390 y 1440. Después Cénit en inglés y La Pradera (renders de la noche).

---

## 2026-12-09 (3) · La Pradera: loteo y primeras pruebas del aéreo en Blender

**Hecho**
- Nombre del proyecto de lotes: **La Pradera · Lotes campestres en Sopó** (Jacobo: "Guayacán suena raro, algo más sencillo"). Ficticio.
- Loteo: `pipeline/gen_pradera.mjs` → `content/hotels/pradera/lotes.json` y el plano (`media/plano-loteo.svg/.png`): 24 lotes de 1.334 a 2.088 m², una U de vías con portería, un lago, casa club con piscina y un sendero al pie de la montaña. 12 vendidos, 3 separados y 9 disponibles.
- Escena de Blender del aéreo (`pipeline/lotes/lotes.py`) con assets CC0 de Poly Haven (`pipeline/lotes/bajar.py`). Se renderiza con la misma geometría de `lotes.json`, así que los polígonos de la página caen exactos sobre la imagen (`aereo.json`).
- Tres pruebas en baja (900 px, 16 muestras) y sus arreglos:
  - el lago quedaba tapado por la zona verde;
  - las vías a la misma altura salían con sombras negras en los cruces;
  - la montaña subía sin límite: ahora es una cuchilla de unos 250 m con manchas de pino y potreros;
  - se agregó un sol de media mañana, el pasto quedó más verde y se bajó el dron.
- La bruma con caja de volumen se veía bien, pero tardó 27 min en la prueba: se cambió por bruma en los materiales (según la distancia a la cámara). Falta verla.
- Cénit: Jacobo preguntó por el guiado y el libre. Se quitaron con D-105, y el botón "Recorrer el apartamento" quedó en TAREAS para después de La Pradera.

**Problemas / bloqueos**
- El render usa los 4 núcleos y 2 GB, y trabó el PC de Jacobo. Los renders van **de noche** y con prioridad alta (Jacobo duerme): `bash pipeline/lotes/noche.sh` (prueba 4 y aéreo final de 2400 px, 64 muestras).
- La prueba 3 todavía se ve de juego: no hay cielo (la montaña llena la parte de arriba) y el pasto es muy parejo. Ya están ajustados en el script (mirada más arriba, manchas de saturación), sin probar.

**Siguiente sesión**
- Empezar por: mirar `.tmp/trabajo/pradera-prueba4.jpg` y `pradera-aereo.jpg` de la noche. Si se ven bien, seguir con las fotos a la altura de los ojos y la página `/l/pradera` (fase B).

---

## 2026-12-09 (2) · Casa Almendro en inglés y la preventa de Cénit

**Hecho**
- Casa Almendro en inglés: `/en/s/casa-almendro`. `getSalon(slug, lang)` traduce con `content/hotels/casa-almendro/i18n/en.json` y la interfaz con `t()` (`lib/i18n-en.ts`). Tiene un selector ES · EN en la franja de arriba. La página vive en `app/_demo/salon.tsx` y la comparten las dos rutas.
- Preventa de Cénit (D-109): `/p/cenit`. Datos de `pipeline/gen_cenit_preventa.mjs` → `content/hotels/cenit/proyecto.json`: 48 apartamentos (apartaestudio, 2 alcobas, 2 alcobas + vestier, penthouse en los pisos 14 y 15), +0,8 % por piso, 22 vendidos, 7 separados y 19 disponibles (los pisos bajos se vendieron primero). Torre por pisos, filtros, planta, ficha con plano esquemático por recintos, calculadora (cuota inicial 10–50 %, 6–36 meses), "Separar" por WhatsApp con el mensaje armado y comparar hasta 3.
- Botón "Cénit" en la tarjeta "Proyectos en preventa" de la portada (`routes.proyecto`).
- En el plano, el borde de foco del navegador salía gigante dentro del SVG (lo escala el viewBox): se cambió por un realce propio. Lo mismo en el plano del salón.

**Problemas / bloqueos**
- El render viejo de la fachada de Cénit se ve de juguete: no se usa. La portada es la torre dibujada como plano. Faltan las imágenes de interiores y vistas (se ven como recuadro con su nombre).

**Plan de lotes (instrucción 2), para empezar la próxima sesión**
- Nombre: falta decidirlo ("Arrayán" ya es la cabaña de Frailejón; propuesta "Guayacán"). Sopó, proyecto ficticio.
- Cambio frente al plan original: las imágenes salen de Blender, no de IA (no hay plata para créditos). Como el render aéreo sale de la misma geometría que el plano, los polígonos calzan exactos y **no hace falta la página `/editar`** para ajustar vértices.
- Sesión 1, fase A: `pipeline/gen_lotes.mjs` → `lotes.json` (24 lotes en 3 manzanas, vía de entrada con portería, vía en U, casa club con piscina, sendero contra la montaña, lago con zona verde; 1.000–2.200 m², frente 22–40 m; $190.000/m² interior y $230.000/m² con vista; 50 % vendido, 12 % separado, 38 % disponible; nombre corto por vista) y `plano-loteo.svg` con id por lote. Escena de Blender con el terreno, cercas, vías, lago, casa club, árboles y HDRI de Poly Haven; el aéreo se renderiza de noche.
- Sesión 2, fase B: `/l/<slug>` con el aéreo y los polígonos encima por estado, zoom por manzana, ficha (nombre, código, estado, precio, área, frente, fondo, vista, etiquetas, chips de la manzana), "El lote" con 2 o 3 puntos que abren la foto desde ahí (renders de Blender: montaña, lago, interior) y un minimapa, y "Preguntar por este lote" por WhatsApp.
- Sesión 3: "Imagine su casa" primero en planta 2D (arrastrar, estilo, 1 o 2 plantas, frente y fondo, piscina, girar, % de ocupación y aviso de retiro de 5 m); el 3D después si el tiempo da. Amenidades con foto (portería, casa club, sendero, lago) e inglés.

**Siguiente sesión**
- Empezar por: el nombre del proyecto de lotes y la fase A. Antes, mirar `/p/cenit` en un celular real.

---

## 2026-12-09 · Casa Almendro en la página principal, precios por nicho y fuente nueva

**Hecho**
- Tercera demo en "Pruébelo usted" (`app/page.tsx`): la fachada y, al pasar el mouse, el salón montado para boda. Esa foto se sacó del propio 360° con una proyección plana (`.tmp/trabajo/rectilinea.cjs`, FOV 100°), así que es el mismo salón que se ve adentro (regla 9). Las fotos van en `public/demo/casa-almendro-*-960.webp`.
- La tarjeta "Salones y eventos" de "Para quién" ahora tiene el botón "Casa Almendro" además de "Escríbanos".
- `routes.salon(slug)` en `lib/routes.ts` (las rutas tipadas no aceptan un texto suelto).
- Textos: "Entre a los lugares de ejemplo como lo haría su cliente." y la nota de ficticios incluye a Casa Almendro.
- Lint, typecheck, build y capturas a 390 y 1440: bien.

- Precios por nicho (D-108): una pestaña por nicho con un ejemplo (total, mensualidad, cómo se suma, qué incluye y "si quiere más"). Fuera los tres pasos. En el celular, las tres pestañas van en tres columnas.
- Fuente (D-108): titulares y frases en Bodoni Moda (antes Cinzel y Cormorant); Cinzel solo en el logo. Se quitó Cormorant de `lib/fonts.ts`.

**Siguiente sesión**
- Empezar por: lo que queda de Casa Almendro (inglés, celular real) o la preventa sobre Cénit (TAREAS, "Plan de demos nuevas"). Mirar si los ejemplos de precios por nicho convencen a Jacobo.

---

## 2026-12-07 · Frailejón completo y el salón Casa Almendro

**Hecho**
- Frailejón completo. Los 7 alojamientos tienen 360° y fotos de Blender, 23 360° en total.
  - Aliso y Romero se renderizaron con el plano nuevo: la cama mira al ventanal.
  - Sietecueros tiene fotos nuevas con la cámara bajo la cúpula.
  - La terraza de la carpa Mortiño ya no sale negra: `amoblar.py` pone un relleno suave desde la cámara en los exteriores.
  - Las imágenes que igual salen contra la pared quedan en `SIN_FOTOS`.
- Portada de Antesala: el recorrido habla de lugar, zona y "su espacio exacto (habitación, domo, apartamento o salón)", no de edificio ni de unidad.
- Salón Casa Almendro (D-107) en `/s/casa-almendro`:
  - portada con la etiqueta de proyecto ficticio y datos rápidos;
  - 360° por montaje que no pierde el ángulo, con giroscopio en el celular;
  - terraza y jardín desde un plano;
  - calendario de 6 meses y "Consultar mi fecha" por WhatsApp.
- Imágenes del salón en Blender (`pipeline/salon/salon.py`). La primera versión, con árboles de esferas y muros lisos, se veía de juguete (Jacobo). Se rehízo como casa de hacienda: corredor de columnas, teja de barro, alero con canes y zócalo, con texturas, jacarandás, arbustos, muebles y cielo CC0 de Poly Haven (`pipeline/salon/bajar.py`).

**Problemas / bloqueos**
- En los espacios chicos de los domos algunas tomas siguen saliendo contra la pared o la lona. Se ocultan, no se fuerzan.
- Casa Almendro está solo en español.

**Siguiente sesión**
- Empezar por: abrir `/s/casa-almendro` y Frailejón en un celular real. Después, lo que sigue del plan de demos (preventa sobre Cénit, lotes y mejoras para todas).

---

## 2026-12-06 · Frailejón: el render de noche de los domos

**Hecho**
- Render de noche en Blender (CPU, 64 muestras, 360° de 2048 × 1024, paisaje real de Poly Haven). Sietecueros (23:43 → 02:00) y Aliso (02:00 → 03:31) terminaron, con 4 espacios cada uno. Encenillo y Romero heredan esos renders. La carpa Mortiño empezó a las 03:32 y después sigue la cabaña Arrayán.
- Registrados 16 360° en `hotel.json`. Pasan lint, typecheck y build, y las páginas de espacio se revisaron en capturas (390 y 1440).
- Fotos revisadas en una hoja de contacto. Dormitorios, salas y terrazas se ven bien. Las fotos de los baños de los domos solo mostraban paredes: la cámara quedaba por fuera de la lona, porque el plano es rectangular y la cúpula es redonda. Esas fotos se quitaron (`SIN_FOTOS`) y el baño queda con su 360°.
- `amoblar.py`: en un domo, las fotos solo se toman bajo la cúpula. Con `SOLO_FOTOS=1` repite las fotos sin el 360°. En cola: `.tmp/trabajo/fotos-domos.sh`, que espera a que termine el render de noche.

**Problemas / bloqueos**
- Al parar `pnpm start` con TaskStop, el proceso de Next siguió vivo en el puerto 3000 con el build viejo. Hubo que cerrarlo por PID antes de relanzar.
- Regla 9, a decidir: el altillo dice "cúpula transparente", pero el render muestra lona opaca. En el Aliso, el ventanal redondo da al baño.

**Mediciones**
- Unos 90 minutos por domo (4 espacios: 360° y 2 fotos cada uno) en el T440p.

**Después de la alarma (Jacobo decidió el 1 y me dejó el 2)**
- Coherencia: fuera "cúpula transparente" y "el cielo desde la almohada", porque la lona es opaca. El dúplex ahora dice "jacuzzi bajo las estrellas". En inglés también.
- Domo Aliso y Romero: el dormitorio pasó al lado del deck, frente al ventanal redondo (lo que ya prometía su texto), y el baño (con lavamanos) y el estar quedaron al fondo. Se quitaron sus renders viejos. El render completo de Aliso quedó en cola en `.tmp/trabajo/fotos-domos.sh`, detrás del render de noche, y luego vienen las fotos de Sietecueros.
- Mortiño terminó a las 05:13. El dormitorio y el baño salieron bien. Desde la terraza, la carpa se ve negra por fuera, así que queda oculta (`SIN_FOTOS`) hasta revisar `amoblar.py`.

**Mañana (09:00)**
- El render de noche terminó a las 08:58. La cabaña Arrayán salió completa, con 6 espacios (alcobas, baño, cocina, sala y porche), y se ve bien. Su exterior desde el porche sale iluminado, no como la carpa.
- Ya van 16 360° registrados. Se arregló un error: `SIN_FOTOS` estaba ocultando el 360° de los baños de los domos, y ahora solo oculta sus fotos. Los marcadores grises se quitan donde el espacio ya tiene renders (`con_renders`).
- A las 08:59 arrancó la cola `.tmp/trabajo/fotos-domos.sh`: primero el Aliso completo con el plano nuevo y después las fotos del Sietecueros.

**Siguiente sesión**
- Empezar por: `.tmp/trabajo/noche.log` y `.tmp/trabajo/fotos-domos.log`. Mirar las fotos de Mortiño, Arrayán y las nuevas de los domos. Si las fotos de los baños sirven, quitar `SIN_FOTOS`. Después `gen_frailejon`, build, capturas, commit y push.

---

## 2026-12-05 · Frailejón: la maqueta en cada espacio y los domos en Blender

**Qué se hizo:** fuera "Ver en modo libre" de la hoja del guiado; la página de cada espacio abre con la maqueta 3D (ese espacio encendido; el plano queda en el interruptor); el botón de la alternativa ocupada ya no dice "Ver la Domo…". Se generaron en Canva 4 fotos (baño del domo, domo de noche, jacuzzi en la terraza, vista al embalse).
**No hecho:** las demás fotos y los 360°: Canva gratis se agotó en 4 imágenes, Higgsfield tiene 0,25 créditos y el MCP pide volver a iniciar sesión. Canva tampoco deja exportar desde aquí: las 4 fotos hay que bajarlas a mano.
**Después:** las fotos de Canva no se pueden recuperar (el Canva conectado a Claude es otra cuenta) y no hay plata para créditos: todo en Blender. `amoblar.py` arma ahora la cúpula geodésica con las medidas del visor y el paisaje real (HDRI CC0 de montaña y represa, `qwantani_mid_morning` en 8K, en `D:/Herramientas/assets-polyhaven/hdri`). La prueba del 360° del altillo salió bien. `gen_frailejon.py` conserva los renders. Se agregó el pendiente de los textos del recorrido de la portada (que sirvan para cualquier lugar). Jacobo pidió pausa.
**Siguiente:** tabiques del baño de los domos y el render de noche (comando en TAREAS, "Frailejón incompleto").

---

## 2026-12-05 · Primero la experiencia (después de la reunión con un hotel grande)

**Qué se hizo:** (D-104) portada con "Elige tu habitación" de entrada y "Ver dónde queda" como opción; tarjetas con la frase de cómo se siente, precio por noche, "Ver por dentro" y "Comparar". Ficha en orden de huésped (fotos y 360°, qué incluye e ideal para, 3D, plano plegado). Comparador con fotos y "Por $X más". Lenguaje de hotel (18 textos). Las frases están en las tres demos, en español e inglés.
**No hecho:** el prototipo de llegada cinematográfica (Jacobo: con las fotos de Higgsfield quedaría como el video que ya se descartó); el piloto fundador sigue sin cifra ni meses sin mensualidad (decisión de Jacobo).
**Verificado:** lint, typecheck, build, budget (178,9 KB); capturas a 390 y 1366.

## 2026-12-02 (tarde) · Precios por piezas

**Qué se hizo:** (D-103) la sección de precios pasa a tres pasos (base, tipos de habitación estándar o hiperrealista, extras), con calculadora (precargada en 6 hiperrealistas: $8.200.000 + $150.000/mes), dos ejemplos fijos, piloto fundador destacado con botón a WhatsApp y condiciones. "Cotizar" (menú, demos y pie) lleva a la calculadora. El formulario de cotización pregunta por las habitaciones en vez del paquete. Fuera Esencial, Inmersivo, Premium, "$100 mil por espacio", "desde $6,5 M", "a la medida" y el "Próximamente".
**Verificado:** lint, typecheck, build; capturas a 390 y 1366; ninguna mención de los paquetes viejos en la página.

## 2026-12-02 · Revisión de Jacobo, cliente The Click Clack y pulido de Frailejón

**Qué se hizo:** transición piso→habitación sin salto; señal "Ver por dentro" en las fotos de la portada; tema noche en todas las páginas del hotel (plano siempre claro); ficha con interruptor Plano · 3D, carga completa con cristal, precarga y fila de espacios; "Elige tu unidad exacta" compacta junto al precio. Para The Click Clack: 3D sin bloqueos de más de 1 s (máximo 0,65 s con CPU 4×), 360° con imagen al instante (0,4 s) y precarga, ventana del dormitorio de la Suite 502 con vista a los cerros, `/panel/<hotel>` y celular/computador en el panel, Reservar con el motor del hotel (docs/MOTOR.md), piloto fundador con súper descuento sin cifra. Frailejón: maqueta más cerca y etiquetas que no se tapan, modal con terreno y alojamiento, mapa que llena el celular vertical sin pedir girarlo, foto aérea de 2400 px, tipo en segunda línea, WhatsApp de las demos a 573222736749. Plantas del guiado de Niebla recapturadas al doble de resolución (3200 × 2000; `ESCALA=2`).
**Verificado:** lint, typecheck, build, budget (178,6 KB); capturas a 390 y 1366; medición con CPU 4×.
**Pendiente:** logo en imagen por hotel (hoy el nombre en la tipografía del hotel); un destello claro breve al entrar a la habitación en el modo libre; rama dia-cielo-azul sin revisar.

## 2026-12-01 (madrugada) · Analítica, domos en 3D, celular girado y día con cielo azul (rama)

**Qué se hizo (en main):**
- Analítica por hotel con Supabase (D-102, `docs/ANALITICA.md`): eventos sin datos personales y panel real en `/h/<hotel>/panel?k=<enlace>`. Probada contra un Supabase de prueba local; falta que Jacobo cree el proyecto y ponga las dos llaves.
- Maqueta 3D del domo: cúpula geodésica que se abre hacia la cámara, con ventanal redondo, en "Ver en 3D" de la ficha.
- Mapa de Frailejón: las etiquetas van encima de cada domo.
- Guiado con el celular girado: diseño ancho compacto y botón de pantalla completa (Android).
- Áreas de toque más grandes en el celular.
- Diseño y plan de "Escoja su habitación" en `docs/ESCOJA-SU-HABITACION.md`.

**En la rama `dia-cielo-azul` (sin pasar a main):** día con cielo azul (HDR de Poly Haven, CC0) y bruma azulada; plantas del guiado sobre fondo piedra; tomas de día de Niebla recapturadas. Link: antesala-git-dia-cielo-azul-antesala.vercel.app/h/niebla-alta/guiada (botón del sol para ver el día).
**Verificado:** lint, typecheck, build, budget (177,5 KB); capturas a 390, 760×340 (girado) y 1366.
**Pendiente:** Jacobo revisa la rama del cielo azul; Supabase; el domo en el terreno 3D (modo libre); más fotos de Frailejón (sin créditos); para Niebla con calidad máxima, renders de Blender o Higgsfield con créditos.

## 2026-11-30 (noche, 3) · Página de Antesala lista para vender

**Qué se hizo:** Niebla Alta y Frailejón como demos principales (tarjetas grandes), Cénit en "Más ejemplos" con "Su hotel aquí" a su lado, sin huecos; Frailejón con su foto aérea. Akuare fuera del sitio (a `archivo/hoteles/akuare`). Precios: "paquete mixto, sujeto a determinar el valor de cada cosa" y el piloto fundador sin los meses sin mensualidad. Paso 6 del recorrido sin el rectángulo vacío. Revisión automática del sitio a 360 y 390 px: solo `/comparar` se salía de lado (un texto para lectores de pantalla fuera de su tarjeta); arreglado.
**Verificado:** lint, typecheck, build, budget (176,7 KB); capturas de la sección de demos.
**Pendiente:** rama dia-cielo-azul (renders largos), panel de analítica con Supabase, botones pequeños en el celular, pines y celular girado en Frailejón, 3D de los domos.

## 2026-11-30 (noche) · Niebla Alta lista para la semana de venta

**Qué se hizo:** portada de Niebla sin los puntos sobre la foto y con el botón "Recorrer el edificio en 3D" sólido champán. Los hoteles con tema noche arrancan el recorrido de noche (el fondo de día del guiado se veía muy blanco). Guiado: el piso se resalta como un foco (el resto se oscurece) en vez de la caja blanca, sin el barrido de brillo; "Ver la llegada otra vez" pequeño en la esquina; título más chico en escritorio y, en el celular, debajo de los controles. 360°: en el celular abre con más campo de visión y la fila de espacios ya no corta el primero.
**Verificado:** lint, typecheck, build; capturas a 390 y 1366.
**Pendiente:** re-renderizar el día del guiado con cielo azul y suelo de color. Frailejón (domos, mapa del terreno) sigue en la rama `frailejon-glamping`, con la toma cenital lista para Higgsfield (sin gastar créditos aún).
## 2026-11-30 (noche) · Frailejón: glamping de domos con mapa del terreno; maqueta sola; WhatsApp de Antesala

**Qué se hizo:**
- (D-101) Frailejón rehecho como glamping de domos frente al Tominé: 6 unidades, restaurante, fogata y mirador, plano redondo de los domos, mapa del terreno en el guiado (pines con nombre, estado y precio), sin modo libre, textos sin "edificio" ni "piso", inglés completo. Fotos con marcador sobrio y plano ilustrado mientras llegan las reales. Se quitaron los renders de juguete y las maquetas de los refugios viejos.
- Ficha: "Ver en 3D" abre la maqueta de la habitación sola (`RoomViewer`), sin el edificio.
- WhatsApp oficial de Antesala (+57 322 273 6749) en la web de Antesala; las demos siguen con el de Jacobo.
- Etiquetas de planos curvos: el punto más lejos de los bordes (`lib/plan.ts`); las plantas rectas no cambian.
**Verificado:** lint, typecheck, build, budget (176,6 KB). Capturas a 390×844 y 1366×768: portada, mapa, ficha del Domo Aliso y reserva; ninguna pantalla de Frailejón dice edificio, piso ni torre; la ficha abre en 0,2 a 0,8 s.
**Congelamiento del guiado de Niebla (502):** no se reproduce como celular lento (CPU 4×, 4G): tocar cada espacio bloquea como mucho 0,07 s. En Cénit, "Ver en modo libre" sí tarda (abre el 3D completo). Falta probarlo en un celular real.
**Pendiente:** fotos reales de Frailejón (Higgsfield en la cuenta gratis: 5,25 créditos ≈ 3 imágenes; la aérea debe salir de una toma cenital nueva del terreno con las 6 unidades, para que los pines cuadren). Frailejón queda en la rama `frailejon-glamping` hasta que Jacobo vea las capturas.

## 2026-11-30 · Habitaciones sin 3D desde la portada, volver arriba, revisión en Instagram

**Qué se hizo:** (D-100) los tipos de habitación de la portada abren la ficha sin el 3D del edificio: plano, fotos y 360°, sin telón. Un botón "Ver en 3D" en la ficha lo enciende. La flecha de volver pasó de la barra de abajo al encabezado, junto al nombre. Revisé la portada de Antesala simulando el navegador de Instagram (iPhone con WebKit, Android a 412 y 360 px): no hay desborde lateral y las capturas se ven bien. No pude reproducir el "todo corrido".
**Verificado:** lint, typecheck, build, budget (175,9 KB). Capturas a 390 y 1440 del flujo portada → ficha → Ver en 3D, y de la lista.
**Pendiente:** pantallazo y modelo del celular para el problema de Instagram. En la captura (sin GPU), "Ver en 3D" mostraba la habitación desde lejos con los nombres montados: es el mismo camino de siempre al entrar directo a una habitación, revisar en un celular real. Falta la maqueta de la habitación sola, sin cargar el edificio (paquete "solo habitaciones").

## 2026-11-29 · Revisión de la carga (lo del gimnasio)

**Qué se hizo:** Jacobo mostró Antesala en un gimnasio y tardó mucho en cargar, sobre todo la planta del piso en la vista guiada. Medí como un celular de gama media con 4G (`pnpm carga`, nuevo). La página principal pasó de FCP 3,3 s / LCP 6,1 s a 2,2 s / 4,4 s: la intro muestra el nombre desde el primer cuadro, va corta si la carga fue lenta y no sale con conexión lenta, y se precargan menos fuentes. En la vista guiada, las plantas ahora se precargan también en el celular (antes solo en computador: por eso en el gimnasio cada piso se pedía al tocarlo); con red lenta la planta aparece en ~1,9 s. Mientras no llega, en la 2D y en la 3D se ve un cristal esmerilado con brillo ("Cargando el piso…").
**Verificado:** lint, typecheck, build, budget (175,5 KB). Medición antes/después en `docs/CARGA.md`.
**Pendiente:** el JS tarda ~4 s en ejecutarse en un celular lento; bajarlo es un trabajo aparte. Probarlo en el celular de Jacobo con datos.

## 2026-11-26 · Dos modos de recorrido, ciudad en segundo plano, idioma al instante y el agente productor

**Hecho**
- **Recorrido 3D con dos modos (D-097):** el botón pregunta guiado o libre, y dentro de cada uno el selector lleva al mismo piso o habitación en el otro.
- **Vista guiada de Niebla Alta** (día y noche, horizontal y vertical) y **Cénit recapturado** con el barrio nuevo.
- **Barrio más real y en segundo plano:** alturas parejas por manzana, torres sobre una avenida, árboles en los andenes, ventanas suaves y bruma. El frente de la manzana del hotel queda despejado: en Cénit había un vecino sobre la base de la torre.
- **Idioma al instante (D-098):** el 3D vive en el layout raíz y no se recarga al cambiar ES ⇄ EN. Probado: el lienzo es el mismo antes y después.
- **Números de piso:** se desvanecen mientras la cámara gira (incluida la inercia) y vuelven al detenerse.
- **Página de Antesala:** los pasos en "Su hotel aquí", la misma nota de demos ficticias bajo las demos y en el pie, y los puntos de la portada ya no quedan sobre el menú.
- **Vista guiada:**
  - la cubierta entra en la toma (en Niebla Alta quedaba cortada);
  - en el celular la torre se agranda si ocupa poco y deja sitio a los números;
  - el contenedor ya no se puede desplazar (`overflow: clip`).
- **Planta horneada siempre:** había dos fallas que hacían que a veces se viera la planta de código en Premium, también para los visitantes:
  - el lector KTX2 se creaba antes de que la escena registrara su renderer;
  - la planta del piso abierto no se volvía a pedir si su carga se reiniciaba.
  
  Probado en producción: 12 de 12 pisos (antes, 1 de 8). Las vistas guiadas se recapturaron con la horneada.
- **Maqueta del espacio como casa de muñecas:** se quitan los muros del lado de la cámara y los demás quedan completos (antes todo a 1,15 m, y en Cénit parecía que se quitaba la fachada).
- **Vista guiada de noche:** sin la franja clara arriba.
- **Tarde del 26:**
  - portada Noche de Niebla Alta (D-099), con animaciones y ajustes de legibilidad;
  - franja de la demo plegada en una tira de 24 px;
  - dedito que enseña el gesto en los dos modos;
  - Niebla de noche más luminosa;
  - plazoleta y jardines de retiro en la manzana del hotel, y patios verdes;
  - guiado y libre comparten el día/noche;
  - catálogo de seis diseños de web en `docs/disenos/` (`python pipeline/catalogo_web.py`).

  Falta: compilación completa y recapturar las vistas guiadas (cambiaron la ciudad y la noche).
- **27 de noviembre:**
  - vistas guiadas recapturadas con la ciudad nueva y la noche iluminada;
  - planta en 3D opcional en el guiado (16 ángulos por piso; el primer ángulo salía corrido por la inercia de la cámara: ahora hay un calentamiento);
  - Reservar solo con habitación abierta también en el libre;
  - aviso de "hay más abajo" en el celular;
  - 360° con fundido y cambio de espacio sin cerrar;
  - números de piso alineados;
  - ventanas del piso encendidas al pasar;
  - menos texto en la portada Noche;
  - gimnasios como decisión abierta 17.
- **Noche del 28:**
  - precios nuevos publicados (Esencial $1 M + $100 mil por espacio, Inmersivo desde $6,5 M, Premium a la medida, piloto fundador) y pago 50/50;
  - "Mamut Herd" sin S.A.S.;
  - Akuare oculto de la página principal;
  - análisis estadístico "próximamente";
  - fotos primero al entrar a un espacio;
  - "Las suites" fuera del título;
  - revelado sin huecos;
  - paso de la reserva sin el rectángulo gris;
  - sin puntos de lugares comunes sobre el edificio y letreros más sobrios;
  - JS inicial otra vez bajo el presupuesto (175 KB; había subido a 236 por Motion);
  - fps en celular simulado: 39–40 en Niebla y Cénit Premium;
  - sin desbordes a 390 y 360 px;
  - `replicar/` con la guía para gimnasios.

  **Problema:** el paso de subir la foto a Higgsfield quedó esperando (permiso o URL vencida) y frenó la noche; la portada de Cénit con IA no se hizo.
- **Agente productor:** `docs/PRODUCCION.md` y `.claude/agents/productor.md`, el proceso para producir un lugar nuevo (hotel, gimnasio, coworking…) con o sin información.

**Decisiones**
- D-097 (dos modos) y D-098 (3D en el layout raíz).

**Problemas / bloqueos**
- En el selector, "Libre" salía "Available" en inglés: el diccionario ya lo tenía como disponibilidad. El modo usa su propio texto ("Free").

**Siguiente sesión**
- Empezar por: lo que diga Jacobo al probar los dos modos y Niebla Alta guiada en su celular. Pendientes en TAREAS: plantas horneadas en la vista guiada, paredes de la habitación de Cénit, foto para la tarjeta de Frailejón.

---

## 2026-11-25 (noche) · Vista guiada de Cénit, giro más rápido y encabezado oscuro

**Hecho**
- **Vista guiada (D-095)**, en `/h/cenit/guiada` y `/en/h/cenit/guiada`, con un botón en la portada:
  1. la llegada en video: la cámara sube desde la calle hasta la torre;
  2. la torre con los pisos, que se iluminan de arriba hacia abajo, con su número y cuántas unidades quedan libres;
  3. al tocar un piso, el edificio se acerca a ese piso y se desvanece, y la planta sola entra girando sobre fondo liso, con las unidades en verde o terracota y una lista;
  4. al tocar una unidad, la planta se acerca y se abre su ficha: plano, fotos, 360° y "Ver en 3D".
  
  Atrás devuelve todo al revés. El piso y la unidad van en la URL, y la barra de reserva sigue lo que se ve.
- **Captura** (`pipeline/guiada.spec.ts` + `components/scene/CaptureHook.tsx`): sale de nuestra escena Premium de día, en horizontal y vertical. Los contornos son los polígonos del 3D proyectados con la misma cámara.
- **Vista guiada, segunda ronda con Jacobo:**
  - a pantalla completa, sin franja ni encabezado: la marca del hotel abajo a la izquierda (arriba en el celular) con el aviso de hotel ficticio, y los controles arriba (idioma, día/noche, cerrar);
  - **día y noche**, con la misma cámara y fundido entre las dos;
  - torre en horizontal más ancha (2800 px) para que cubra ventanas anchas y bajas;
  - en el piso, un **brillo** verde o terracota sobre la habitación (como la luz del 3D) en vez del recuadro, que se ve solo al pasar o al tocar;
  - la planta se arrastra, se inclina y vuelve sola;
  - Reservar aparece solo con una habitación abierta (D-096);
  - imágenes con versión en la URL: al recapturar, el navegador mostraba la vieja de su caché (salía estirada).
- **Tarjetas de las demos en la página de Antesala:** Niebla Alta con su fachada de ladrillo y, al pasar, la sala de la suite 402 (fotos de Niebla Alta, no las de la página, que son de otro edificio); Cénit con la torre de noche de la vista guiada y, al pasar, una habitación. Frailejón sigue con su mapa.
- **Giro entre fachadas** más rápido (1,2 s por cuarto de vuelta, antes 2,6 s fijos).
- **Encabezado del hotel** sólido oscuro (tinta) en vez de hueso.
- **Guía del 3D:** la tarjeta grande "Así se recorre" pasó a la píldora pequeña.

**Decisiones**
- D-095: vista guiada prerenderizada desde nuestro 3D. Es el primer paso de la decisión abierta 16.

**Problemas / bloqueos**
- **Las plantas salían corridas y cortadas:** el visor desplaza la cámara para el panel lateral en cada cuadro (`CameraRig`). Con `?captura`, `CaptureHook` lo anula.
- **La recaptura se colgó:** había un `next start` viejo en el puerto 3100 (las capturas lo reutilizan) sirviendo una compilación borrada. Antes de capturar, revisar que no quede ninguno.
- **Plantas realistas a medias:** la planta horneada a veces tardaba más que la espera y la toma salía con la de código; quedaban pisos distintos entre sí (regla 9). Ni con reintento llegaba siempre, así que todas las plantas (día y noche) se capturan con la de código, la de Inmersivo: iguales entre sí. La horneada queda pendiente en TAREAS con lo que se vio.
- **Videos en `public/demo/guiada/`** y no en `content/`: Safari en iPhone pide el video por rangos, y la ruta de medios de la demo no los sirve.

**Mediciones**
- Llegada: 1,2 MB por orientación (84 cuadros, H.264 crf 26). Torre: unos 200 KB. Cada planta: de 40 a 70 KB.
- La vista guiada no carga three.js.

**Siguiente sesión**
- Empezar por: lo que diga Jacobo al probar la vista guiada en su celular (Vercel). Pendientes nuevos en TAREAS: plantas con la horneada, paredes de la habitación de Cénit en el 3D, foto para la tarjeta de Frailejón. Después, las notas de Niebla Alta en TAREAS (aviso "Hotel ficticio" en el 3D, puntos naranja, letreros del lobby).

---

## 2026-11-16 (noche) · Cénit Premium de 2 a 34 fps

**Hecho**
- **Fachada de Cénit en atlas:**
  - salió a las 7:47 p. m. (4 h 26 min, con el PC compartido);
  - de 30 texturas a 2: un atlas de 4096 px para fachadas y cubierta, y uno de 2048 px para losas;
  - de 2,1 a 1,2 MB, y de ~420 a ~14 MB de memoria de video.
- **Todo lo horneado en KTX2** (Niebla Alta, Cénit, Frailejón) con la receta corregida de `optimizar.py`:
  - la decoración de Poly Haven pasa a 256 px;
  - al final va `optimize` con Draco, porque sin instancias ni simplificación las plantas decorativas duplicaban el peso.
  
  Casi todo pesa menos que en WebP.
- Se subieron:
  - volver junto a Reservar;
  - números de piso dentro de la pantalla;
  - letreros por apartamento con dos toques;
  - el panel del espacio nuevo;
  - la transición que prepara la habitación escondida (D-089);
  - la vista inicial un poco más lejos.

**Mediciones** (celular simulado, con el PC ocupado)
- Cénit Premium: 2 → **34 fps**; 7,3 → **3,1 MB**; escena visible en 9,9 s.

**Siguiente**
- Que Jacobo pruebe en su celular la transición de piso a habitación (primer toque, leer, segundo toque).
- Sombras de las ventanas en Premium de noche.
- Rediseño de la página de Antesala.

---

## 2026-11-16 (tarde) · Notas del papá de Jacobo: sencillo, intuitivo y que jamás se trabe

**Contexto**
El papá de Jacobo probó las demos. Su crítica: tiene que ser muy sencillo e intuitivo. Sus notas:

1. La flecha de volver junto a "Reservar" no funciona.
2. Hay muchos botones. No se entiende que se toca el piso y luego el apartamento. En Niebla Alta los números de piso están corridos. El paso de piso a apartamento se traba: **que jamás se trabe**, sobre todo al presentar y en el hiperrealista.
3. La página de Antesala tiene que mejorar: estética propia (bordes, botones, fuentes), que no se vea genérica ni "hecha con IA".
4. Al abrir un piso, una rayita por apartamento como la de los pisos: primer toque muestra si está libre u ocupado; segundo toque entra.
5. En celular no hay cómo devolverse.
6. El panel del espacio (360°, maqueta, fotos, otros espacios) se ve saturado y no se entiende que se puede bajar.

**Hecho y subido**
- **KTX2:** instalado KTX-Software 4.4.2 en `D:\Herramientas\KTX-Software` (con permiso de Jacobo). El visor lee KTX2 (`components/scene/gltf.ts`); el pipeline lo usa con `optimizar.py`; `reoptimizar.py` pasa lo ya horneado sin volver a hornear.
- **Fachada de Niebla Alta en atlas:** de 7 texturas a 2; 328 KB.
- **El horneado de Cénit no se había hecho:** el módulo `gpu.py` chocaba con uno interno de Blender. Se renombró a `render_gpu.py` y los lotes borran la salida vieja antes de llamar a Blender.
- **Celular, página de Antesala:**
  - el menú cabe (tema y modo solo con ícono);
  - en el recorrido, la tarjeta del paso activo va fija abajo y cambia con un fundido (ya no tapa el plano ni las fotos, ni se desfasa);
  - el edificio 3D ya no sale cortado.
- **Aviso de unidad ocupada en una línea** sobre el 3D (tapaba media pantalla en el 501).

**Hecho en el código, sin subir todavía (falta verificarlo)**
- **1 y 5, volver:** la barra de reserva no tenía `pointer-events-auto`, así que con la escena activa el toque se iba al canvas. Verificado con Playwright: ya lleva al edificio.
- **2, números de piso:** nunca se salen de la pantalla (en celular quedaban medio cortados).
- **2, fluidez piso → apartamento (D-089):**
  - la habitación compila sus shaders en segundo plano (`compileAsync`) y la cámara espera en el piso hasta que está lista (máximo 5 s);
  - en producción se apaga `checkShaderErrors`, que obligaba a esperar la compilación.
  - Medido antes: Premium tenía una congelada de 3 s; Inmersivo, tirones de 167 ms. Con la primera parte, Inmersivo quedó en 41 fps (peor tirón 133 ms); Premium sigue congelándose. Falta medir con lo de `checkShaderErrors`.
- **4, letreros por apartamento** (`components/scene/UnitTags.tsx`): número con punto verde o terracota y línea fina. Primer toque: nombre, precio u "Ocupada" y "Toca otra vez para entrar". Segundo toque: entra. Con mouse se abre al pasar.
- **6, panel del espacio:** arriba, los espacios del apartamento en una fila; debajo, 360° / Maqueta y el botón "Fotos y detalles", que despliega fotos, descripción y dotación.
- **`pnpm transicion`:** mide la fluidez de una transición cuadro por cuadro en celular simulado.

**En curso**
- Horneado de la fachada de Cénit en atlas (desde las 3:21 p. m.; lento porque el PC está ocupado). Después, `reoptimizar.py` pasa todo a KTX2.
- Compilación del sitio para medir la fluidez con `checkShaderErrors` apagado.

**Mediciones** (celular simulado, CPU 4×)
- Piso 5 → Suite 502:
  - Premium antes: 11 fps, congelada de 3 s;
  - Inmersivo antes: 36 fps, tirón de 167 ms;
  - Inmersivo con la compilación previa: 41 fps, tirón de 133 ms.
- Ojo: el celular simulado compila los shaders por software, mucho más lento que la GPU de un celular real. Sirve para encontrar los tirones; los números reales serán mejores.

**Siguiente**
1. Medir la fluidez con `checkShaderErrors` apagado; si sigue el tirón, precompilar al abrir el piso.
2. Capturas en celular de los letreros de apartamento, el panel nuevo, volver y los números de piso. Luego subir.
3. KTX2 de todo, comparación de cerca y medición de Cénit Premium contra los 2 fps de la mañana.
4. **Rediseño de la página de Antesala (nota 3)** con estética propia.
5. Pendientes: revisar en el celular las páginas de los hoteles; el entorno más creíble; las fotos que faltan; la sombra de la sala que a veces falla (preguntar a Jacobo en qué modo y desde dónde).

---

## 2026-11-16 · Rendimiento en celular, arreglos de Cénit y plan de render

**Hecho**
- **Tanda de la noche revisada:**
  - Cénit: fotos de la escena, sus 4 habitaciones realistas, plantas 1–3 y fachada;
  - fotos y 360° de Niebla 402 y 201 y de Cénit 301 y 302.
  
  El resto de las fotos se cortó porque Jacobo necesitaba el PC; está en TAREAS con su comando.
- **Mañana (pedidos de Jacobo desde el celular):**
  - Cénit en la página de Antesala (alzado de torre).
  - Zonas comunes cercanas en un solo punto con la lista.
  - Sombra de torres altas sin cortarse.
  - Vestier sin la franja negra (margen del espacio enfocado).
  - El panel del espacio se abre tocando toda la franja.
  - Esquinas negras de la fachada de Niebla Alta: eran caras pegadas; se hunden 3 mm antes de hornear.
  - El plano de la página de Antesala pregunta antes de llevar a las demos.
  - La puerta anima aunque la sección esté al lado.
  - Al llegar desde la lista, la cámara entra volando.
- **Rendimiento (D-087, `docs/CARGA.md`):**
  - fachada horneada en un atlas compartido;
  - cada planta realista se carga al abrir su piso;
  - cielo de 512 px en celular y noche solo al pedirla;
  - la calidad no se mide durante la carga y se recupera (el "se ve pixelado");
  - piso de resolución 1,25;
  - sin botón "Entrar" en el telón;
  - más sensibilidad al girar;
  - primera vista panorámica en 3/4;
  - dos puntos de 360° en espacios largos (botón "Punto 1/2");
  - `pnpm perf` para medir.
- **Plan de render (D-088, `docs/RENDER.md`):**
  - GPU y modo hiperrealista en los scripts de Blender;
  - rutas por variable de entorno;
  - la sesión en el PC prestado, paso a paso;
  - qué falta para "hiperrealista".

**Decisiones**
- D-087 (carga por tandas y memoria de video) y D-088 (render con GPU en el PC prestado).

**Problemas / bloqueos**
- KTX2/Basis (texturas comprimidas en la GPU) necesita instalar KTX-Software: **pide permiso**.
- Las fotos con Blender en CPU tardan 45–100 min por unidad: el render de calidad va al PC prestado.

**Mediciones** (celular simulado: Pixel 7, CPU 4×, 4G)
- Antes: Cénit Premium 11,1 s, 7,3 MB, **2 fps**; Cénit Inmersivo 9,8 s, 3,8 MB, 51 fps; Niebla Inmersivo 9,3 s, 4,0 MB, 56 fps.
- Después: ver la tabla de `docs/CARGA.md` §1, cuando terminen de hornearse las fachadas en atlas.

**Siguiente sesión**
- Empezar por: medir con `pnpm perf` Cénit y Niebla Premium con las fachadas en atlas y anotar el resultado; luego:
  1. revisión completa del sitio en el celular (TAREAS);
  2. el entorno más creíble;
  3. las fotos pendientes.

---

## 2026-11-15 (tarde y noche) · Glamping Frailejón, Hotel Cénit, identidad por hotel y 360° renderizados

**Hecho**
- **Glamping Frailejón (D-083):**
  - 4 refugios en el páramo;
  - escena propia: bajada desde el cielo, letreros delgados, el valle y la vista aérea, día y noche, entrada al refugio;
  - fotos desde la escena;
  - los 4 refugios horneados para Premium.
- **Hotel Cénit (D-085):** torre de lujo de 15 pisos y 52 habitaciones, fachada nueva de muro cortina, vista inicial más baja en torres.
- **Pisos pegados al edificio (FloorTags):** cada número al costado de su piso, con una línea fina. Reemplaza tocar el piso en el 3D y la columna aparte (pedido de Jacobo).
- **Identidad de la web de cada hotel (D-086)** y franja de reserva directa. Demos y Ver ejemplo en otra pestaña.
- **Telón de marca:** sin capturas del 3D de fondo (se veían como una maqueta mal hecha); solo fotos profesionales.
- **Fotos y 360° de cada espacio desde Blender (D-084)**, con el visor "Mirar en 360°". Más decoración en las maquetas.
- **Idea de finca raíz** anotada en ESTADO (decisión abierta 13).

**Problemas / bloqueos**
- Las fotos de los refugios por dentro salían con la apertura a medias en el Chromium de Playwright: ahora se capturan con Chrome.
- Los lotes del 3D realista corrían todas las pruebas de exportación (el filtro `exportar` coincidía con las tres): ahora apuntan al archivo exacto.

**Siguiente sesión**
- Empezar por: revisar lo que dejó la tanda de la noche (`.tmp/noche.sh` y `.tmp/realista/lote.log`): fotos de Cénit, fotos y 360° de Niebla Alta, Frailejón y Cénit, y el realista de Cénit (habitaciones, plantas y fachada). Registrar en `hotel.json` lo que haya quedado, compilar, revisar en capturas y subir.

## 2026-11-14/15 (noche y madrugada) · Akuare realista, su primer piso real y el visor de splats

**Hecho**
- **Primer piso de Akuare según Jacobo (D-081):**
  - sin apartamentos;
  - entrada angosta, local a la izquierda y salón comunal a la derecha;
  - pasillo hasta la escalera y los ascensores, con puertas a los parqueaderos;
  - garajes en los costados.
  - Unidades tipo 201 y 202 (32 apartamentos). `style.groundBays` en `hotel.json`.
- **Akuare en Premium:** las unidades 201 y 202, las plantas del piso 1 y del tipo, y la fachada horneadas (unos 75 min en total). Nuevo `pipeline/realista/lote_fachada.py`. Los lotes ya no se caen al escribir tildes en la consola de Windows.
- **Cambio de nivel de noche:** el fondo (barrio y cielo) se vuelve a dibujar al cambiar de nivel. No se pudo reproducir en la prueba automática (la cámara seguía moviéndose y el fondo se redibujaba solo); Jacobo debe confirmarlo en su pantalla.
- **Suelo de fondo** con manchas suaves (se veía como un tablero).
- **Visor de splats (D-082):** Spark 2.4, botón "Recorrer en 3D" en la ficha del espacio, a pantalla completa y cargado solo al tocar. Probado con un splat sintético temporal (no quedó en el contenido). JS inicial: 165 KB de 180.

**Problemas / bloqueos**
- La primera corrida del lote de Akuare se cayó en la 202 por una tilde en la consola; se arregló y se reanudó.

**Siguiente sesión**
- Empezar por: que Jacobo confirme el arreglo de la noche y revise Akuare en Premium. Pendientes: la distribución real del apartamento de tres alcobas (dos alcobas sin ventana), la prueba de captura y Megascans.

## 2026-11-14 · Investigación del ultra realista y del PC

**Hecho**
- Investigación completa en `docs/RECURSOS-REALISTA.md`:
  - por qué hoy no se ve ultra realista;
  - el camino recomendado (splat sintético desde Blender);
  - tabla de recursos: Megascans gratis, Twinmotion, D5, Lumion, ComfyUI/Flux, Marble, Higgsfield; OpenHiggsfield no sirve; Unreal con Pixel Streaming no cuadra.
- Prueba de captura real en Akuare: `docs/PRUEBA-CAPTURA-AKUARE.md`.
- Revisión del PC: ThinkPad T440p sin tarjeta gráfica, que no se puede agregar. Procesador cambiable (i7-4710MQ/4800MQ) y RAM hasta 16 GB.

**Decisiones**
- No se alquila GPU por ahora. Jacobo ahorra para un PC con NVIDIA; mientras tanto se sigue con el PC actual (§4 del documento de recursos).

**Siguiente sesión**
- Empezar por: el visor de splats (Spark), que sirve para la prueba de Akuare y para el splat sintético después, o el script de cámaras del splat sintético.

## 2026-11-13 (mediodía) · Ventanas coherentes, web de hotel real, intro y tema oscuro

**Hecho**
- **Coherencia fachada ↔ plano (D-077):** la 402 tenía 3 ventanas afuera y 2 en el plano. Se corrigieron la 402 (balcón en el módulo del medio), el penthouse, el estudio de esquina (variante `estudio-medio` para los del medio) y la planta tipo, y se hornearon otra vez. Akuare (tres alcobas) también. Regla 9 en `CLAUDE.md`, lista en `CONTENIDO.md` §9 y validación en el build.
- **Visor:**
  - sin bordes negros al abrir un piso (caras de adentro de la fachada horneada fuera);
  - verde/terracota al pasar el mouse;
  - dos toques en celular;
  - sin piezas flotando al elegir un espacio.
- **Portada del hotel como web real (D-078)** y botón de reservar sobrio.
- **Página de Antesala (D-079):**
  - tema oscuro;
  - maqueta en el paso 3;
  - el plano abre la demo en otra pestaña;
  - calculadora de 3 datos;
  - Premium "hiperrealista".
- **Intro del hotel y suelo gris en baldosas (D-080).**
- Verificado en capturas (escritorio y celular), sin errores.

**Siguiente sesión**
- Empezar por: que Jacobo revise la portada nueva en el celular real. Pendientes: Akuare (alcobas sin ventana, horneado), horneado nocturno.

## 2026-11-13 (mañana) · Revisión de Premium: pisos abiertos horneados, 360° y transición sin cortes

**Hecho**
- **Revisión de Premium** completa (portada, edificio de día y de noche, piso abierto, unidad, 360° y celular), sin errores. Lo que no se veía Premium: el piso abierto (planta por código), el 360° del dormitorio del 601 y el entorno de colores.
- **360° en vivo:** la cámara iba al rincón de afuera del dormitorio en L del penthouse, entre muros. Ahora `panoEye` busca en una grilla dentro del polígono el punto más despejado de los muros y, entre esos, el más lejos de la ventana. El cielo raso junto a lo horneado queda claro y cálido.
- **Plantas de piso horneadas:**
  - `exportar-planta.spec.ts` y `lote_plantas.py`; `amoblar.py` con `PLANTA=1`: corte a 1,1 m, sin cortinas ni cuadros, muebles y vidrios recortados.
  - Los pisos 2–5 son la misma planta, así que comparten un solo GLB. Piso 1, tipo y piso 6, unos 15 min cada uno, ~1 MB.
  - En el visor, las ocupadas llevan velo gris y el brillo al pasar el mouse sigue.
- **Entorno apagado en Premium** (`NEIGHBOR_MUTE`).
- **Del piso a la habitación** (lo reportó Jacobo):
  - La planta se iba de golpe en 0,25 s. Ahora se desvanece al ritmo del edificio y el cajón no vuelve a meterse.
  - Al llegar, la maqueta gris aparecía y luego saltaba a la horneada, con cuadros vacíos de por medio. Ahora la horneada entra directo: las del piso abierto se precargan y decodifican por adelantado (`bakedCache.ts`) y el retardo de entrada cuenta desde que se pidió la unidad.
  - Verificado cuadro por cuadro.
- ESTADO y el PDF al día, con 2 capturas nuevas.

**Decisiones**
- D-076: Premium completo (plantas horneadas, entorno apagado, punto de vista del 360°).

**Problemas / bloqueos**
- La primera prueba de la planta no se veía: solo se animaba la opacidad del primer material del GLB (un vidrio). Corregido.

**Mediciones**
- Planta horneada: ~1,0–1,2 MB (Draco + WebP, 2048 px). Unos 15 min de Blender por planta (40 muestras).

**Siguiente sesión**
- Empezar por: que Jacobo vea Premium en el celular real. Pendientes: Akuare (unidades, plantas y fachada), horneado nocturno propio y más decoración.

## 2026-11-13 (madrugada) · Despertador de las 3:30: la luz horneada sin la curva del visor

**Hecho**
- La fachada ya estaba integrada y las esquinas negras resueltas (entrada anterior).
- **Zonas oscuras:** el visor aplicaba su curva de tono (ACES) encima de la luz ya horneada, que oscurecía y ensuciaba los tonos. Los materiales horneados (unidades y fachada) pasan a `toneMapped: false`. La maqueta queda más cerca del render de Blender: muros claros y madera cálida. Verificado en el estudio 201 y en la fachada de noche, sin errores.

**Siguiente sesión**
- Empezar por: que Jacobo revise Premium en Niebla Alta. Pendientes: Akuare, horneado nocturno propio y más decoración.

## 2026-11-12 (7, noche) · 3D realista en Premium: unidades y fachada de Niebla Alta, selector de nivel

**Hecho**
- Blender 5.2.4 portable en `D:/Herramientas`, con modelos y texturas CC0 de Poly Haven.
- **Unidades horneadas** (estudio 201, suite 402, penthouse 601) con muebles modernos, cortinas, cuadros y luz de cielo y sol. Cubren las unidades 201, 301, 402, 502 y 601. Se ven en Premium.
- **Fachada horneada** por piso, con la cubierta. Las ventanas siguen por código y los pisos se abren igual; de noche se oscurece.
- **Selector "Ver como: Esencial · Inmersivo · Premium"** en la banda de demo (D-075). Los "Ver ejemplo" de los precios abren cada nivel.
- Web de Antesala:
  - Puerta al saltar entre secciones.
  - Edificio del inicio sin el rectángulo raro: era una caja invisible que escribía profundidad.
  - Intro sin "Saltar", más lenta y sin destello; botones del paso 6 a las demos.
  - Calculadora que cabe en celular; "El huésped observa".
- Piso abierto: las habitaciones vuelven a recibir clics y se ilumina con luz cálida la habitación bajo el mouse.

- Esquinas negras de los muros resueltas: los segmentos del plano se superponían. En `amoblar.py` se unen los muros (remesh y simplificación de caras planas) y se volvieron a hornear las tres unidades (sin cambio de peso).

**Problemas / bloqueos**
- La tarjeta gráfica del PC de Jacobo no soporta el motor rápido de Blender 5.2 (Workbench o EEVEE): todo se calcula con Cycles en el procesador. Una unidad tarda unos 20 min y la fachada 1 h.
- Akuare cancelado a pedido de Jacobo.

**Siguiente sesión**
- Empezar por: que Jacobo revise Premium en Niebla Alta (portada, edificio de noche y de día, un piso, una unidad). Después: Akuare, el horneado nocturno, pulir las zonas oscuras y actualizar el PDF de estado (`pnpm estado`).

## 2026-11-12 (6) · Clics en el piso abierto, luz al pasar el mouse, rumbo del 3D realista y documento con capturas

**Hecho**
- **Clics en las habitaciones del piso abierto:** el raycast de la planta pasaba de `() => null` a `undefined` y no volvía al predeterminado; ahora se pone explícito. Verificado: pasar el mouse muestra "Estudio 203" y el clic entra a la unidad 203.
- Se borra la etiqueta vieja de la fachada al cambiar de etapa (salía "Suite 404" sobre el piso 2).
- Luz cálida solo sobre la habitación bajo el mouse (malla con la forma exacta de su piso, con fundido).
- El enlace "Antesala" de la banda de demo funciona sobre la escena 3D.
- Medios marcados por nivel (`tier: "premium"`, D-072).
- Fuera "Así se entra" (D-073); "Ver ejemplo" de Premium lleva a la portada de Niebla Alta.
- Rumbo del 3D realista (D-074): luz horneada en Blender, manejado con el MCP `/use-blender` de Higgsfield (local y gratis). Plan en `docs/PLAN-REALISTA.md`.
- `docs/ESTADO.md` al día y en PDF con 15 capturas: `docs/estado/Antesala-estado.pdf` (`pnpm estado`). Las capturas se rehacen con `.tmp/check/capturas.spec.ts`; pasarlo a `pipeline/` si se usa seguido.

**Siguiente sesión**
- Empezar por: lo que Jacobo decida con la conversación de estrategia. Si sigue el 3D realista: instalar Blender en D: y el MCP `/use-blender`, y hacer la prueba con la Suite 402.

## 2026-11-12 (5) · Fotos Premium en las demos y fotos que se pueden mirar

**Hecho**
- 30 fotos de Higgsfield en WebP (18 de Niebla Alta y 12 de Akuare), registradas como primera foto de cada espacio, de las zonas comunes y de la portada de Niebla Alta. Puntos de la portada recalibrados.
- Galería: la foto de cada espacio se mira arrastrando o inclinando el celular (`LookImage`), con un paneo de presentación al abrir (D-071).

**Siguiente sesión**
- Empezar por: el selector de nivel; los videos de entrada desde las fotos; la fachada de Akuare con las fotos de Jacobo.

## 2026-11-12 (4) · Caída en "Así se entra", sin bloom y animación de la reserva

**Hecho**
- **Caída de la página** ("This page couldn't load") al llegar al video: la inercia recibía un tiempo negativo entre cuadros, se pasaba del inicio y pedía el capítulo -1. Ahora los valores están acotados, solo hay dos videos montados (el actual y el siguiente), se usa 720 salvo en pantallas grandes con memoria y las búsquedas se limitan a unas 25 por segundo. Se reprodujo y verificó con el Chrome instalado (con H.264), subiendo y bajando con la rueda: sin errores, 2 videos.
- Bloom quitado (a Jacobo no le gustó).
- Paso 5 → 6: el mosaico sale recogiéndose en orden inverso; la tarjeta de reserva sube, la recorre una línea de luz, los renglones entran en orden, el total se enciende y el botón brilla una vez.

**Mediciones**
- Prueba de estrés de la película (`.tmp/check/check9.spec.ts`, canal chrome): 0 errores; heap de unos 8 MB.

**Siguiente sesión**
- Empezar por: traer lo que Jacobo genere con el kit de Higgsfield.

## 2026-11-12 (3) · Modo Premium: plan, prueba con Higgsfield y kit

**Hecho**
- `docs/ESTADO.md` (resumen vivo para la conversación de estrategia) y `docs/PLAN-PREMIUM.md` (inventario, prompts y orden).
- Higgsfield conectado por MCP (`.mcp.json`; cuenta Prodigia, plan Ultra).
- Prueba de calibración: la sala de la Suite 402 desde su render, con Nano Banana Pro. Conserva la distribución y queda en `content/hotels/niebla-alta/media/premium/402-sala.webp`; registro en `docs/identidad/premium-higgsfield.json`.
- Kit para la web de Higgsfield: 29 referencias numeradas y sus prompts en `.tmp/kit-premium/`.

**Decisiones**
- D-070: por el MCP todo cuesta créditos (el ilimitado del Ultra no aplica). El lote se genera en la web y el MCP solo prueba y trae resultados.

**Problemas / bloqueos**
- Algunas referencias son flojas (dormitorio del penthouse en blanco, baños vacíos). Para esas el kit usa otra referencia o solo el prompt.
- La fachada de Akuare espera las fotos de Jacobo desde la calle (no se usa Google Maps).

**Siguiente sesión**
- Empezar por: traer por el MCP lo que Jacobo genere con el kit, pasarlo a WebP, registrarlo y armar el selector de nivel (Esencial, Inmersivo, Premium).

## 2026-11-12 (2) · Revisión de Jacobo: movimiento, video, mosaico, demos y precios

**Hecho**
- Causa de "todo se ve a saltos": su Windows tiene apagados los efectos de animación y el sitio cortaba todas las animaciones (D-067). Ahora se ven siempre; el modo ligero queda para quien quiera menos movimiento.
- "Así se entra": el video persigue el scroll con inercia; antes un paso de rueda saltaba de la calle al lobby (D-068).
- Recorrido: el plano del paso 4 cabe entero; el paso 5 es un mosaico con todos los espacios; el 3D de fondo más tenue en los pasos 4 a 6.
- Bloom: ranura de luz cálida al desplazarse rápido o al saltar desde el menú (los enlaces del menú ahora se deslizan).
- Demos: banda superior con el símbolo de Antesala y "volver". Niebla Alta vuelve a sus renders y al ladrillo (las fotos de Higgsfield son de la página de Antesala); sus puntos de portada van sobre su render. Su tarjeta muestra la planta del piso 5.
- Precios: "Recomendado para empezar".

**Problemas / bloqueos**
- Los paquetes (sobre todo Premium y Corporativo) no están definidos: se le propone a Jacobo una definición atada a lo que existe.
- Sin acceso a Higgsfield desde Claude Code: las fotos propias de Niebla Alta y Akuare esperan a que se conecte.

**Siguiente sesión**
- Empezar por: la definición de paquetes que elija Jacobo y su prueba del scroll y del video en su laptop.

## 2026-11-12 · Bloque 9 (aprobado) y revisión de Jacobo de la web y el 3D

**Hecho**
- Página de Antesala:
  - Scroll fluido. Se quitó el vidrio esmerilado (backdrop-filter) de las tarjetas y la barra sobre el 3D. El 3D de la portada dibuja solo cuando algo se mueve (DPR máx. 1,5). "Así se entra" mueve fotos, barra y video directo en el DOM, sin re-render de React por cuadro, y no pide un cuadro de video que ya está.
  - El edificio ya no se reinicia al final del recorrido (en los huecos entre pasos y en el espacio final el paso volvía a 0).
  - Barra superior sólida al bajar: los textos ya no se montan sobre el logo.
  - Entrada "De la calle a su suite" antes del video, para que la foto no aparezca sin contexto.
  - Tarjetas de demos: Akuare con su alzado dibujado (unidades por piso, vendidas rayadas, datos reales) y glamping con mapa de terreno y domos.
- Bloque 9 (D-065):
  - Portada del hotel con puntos tocables (`site.cover`) y video de transición; sin video con movimiento reducido, ahorro de datos o modo ligero.
  - Planta del piso con disponibilidad (verde y terracota) y leyenda.
  - Niebla Alta: las fotos de Higgsfield son la portada, el lobby, la terraza y los espacios de la Suite 402; fachada 3D en estuco color arena (renders de fachada y piso 6 regenerados).
- 3D (D-066):
  - Al elegir un espacio en la maqueta, los demás se hunden en el piso y solo queda ese, encuadrado a su tamaño.
  - Barra de reserva a la derecha y selector de fachada a la izquierda en escritorio.
  - Telón de carga sin filtros animados (fluido aunque el 3D se esté armando) y con la foto de portada detrás.

**Problemas / bloqueos**
- La carga del 3D en sí no se midió en un equipo real (aquí el WebGL es por software). Lo que se arregló es el telón trabado; si sigue lenta, medir en el equipo de Jacobo.
- La vista 360° en vivo de la Suite 402 se ve tosca en WebGL por software; revisar en un equipo real.

**Mediciones**
- `pnpm typecheck`, `pnpm lint` y `pnpm build` (562 páginas) sin errores. 24 capturas de rutas tocadas en verde; revisadas a 1366×640 y 390×844.

**Siguiente sesión**
- Empezar por: que Jacobo pruebe en su laptop y su celular el scroll, la carga del 3D, los puntos de la portada y la maqueta enfocada. Después, más fotos de Higgsfield para estudio y penthouse.

## 2026-11-12 · Akuare · fotos desde la escena 3D y cubierta plana

**Hecho**
- `pnpm renders -g akuare`: 16 fotos ilustrativas en `content/hotels/akuare/media/renders/` (fachada de día y de noche, piso 5 y los espacios de las plantillas 101 y 102), registradas en `hotel.json` con `fidelity: "ilustrativa"`.
- Cubierta plana: nuevo `building.style.roof` (`"terraza"` con pérgola por defecto, `"plana"` solo antepecho y baranda). Akuare usa `"plana"`, como el edificio real. Fachadas regeneradas y revisadas.
- TAREAS al día con lo de Akuare que ya estaba hecho (fachada residencial, sección de demos, D-056 a D-059, generador en `pipeline/`).

**Mediciones**
- `pnpm typecheck`, `pnpm lint` y `pnpm build` sin errores; pruebas de Akuare (entrada, unidad 101, sala) en verde.

**Siguiente sesión**
- Empezar por: la revisión de Jacobo de la web en su celular (video con scroll en iPhone) y los cambios del boceto que mande.

## 2026-11-11 · Identidad visual y web de Antesala con dos modos

**Hecho**
- Identidad (D-062): logo ranura de luz, paleta noche/marfil/champán, Cinzel/Cormorant/Jost, favicon, firma Mamut Herd.
- Web desde el boceto (D-063) con los datos reales de Niebla Alta y las dos demos; fotos de Higgsfield en `public/demo/` (WebP) y cuatro clips re-codificados para el scroll en `public/demo/video/`.
- Modo cine y modo ligero (plano sobre papel, menos azul, trazos que se dibujan).
- Todo lo de trabajo pasa a D: (`.tmp/` en el proyecto). Playwright usa el Chromium de `D:\Repositorios\Prodigia\compilacion\ms-playwright` (se borró la copia en C:).
- Generador de planos de Akuare llevado al repo (`pipeline/gen_akuare.py`); fachada residencial de Akuare (D-059) incluida.

- Sombras congeladas con un piso abierto (D-064). Revisado el piso abierto en el tiempo: a los 5 s (WebGL por software) se ve la transición a medias; a los 25 s el cajón está afuera, los pisos de arriba velados y la planta completa. No se reprodujo un estado final dañado: si Jacobo lo sigue viendo, pedir video o captura en su equipo.
- Rutas `/demo` y `/cotizar` (redirigen a sus secciones).
- Lighthouse en Vercel (móvil): página de Niebla Alta 78, Akuare 70, explorar 60 (accesibilidad 100 en las tres). Web de Antesala: 35. Arreglos: la luz de la intro anima solo transform (CLS de 0,157 a 0,002), los videos se piden al acercarse a la sección, three.js espera a que la página cargue y el equipo esté libre, los botones champán llevan texto azul noche (contraste) y el botón de modo anuncia lo que muestra. Medido en local: 46. Lo que queda es la intro de 3 s (diseño) y armar el 3D.

**Siguiente sesión**
- Empezar por: la revisión de Jacobo de la web en su celular y los cambios del boceto que mande.

## 2026-11-10 · Bloque 8 · Entrega, constructoras y todo lo pendiente

**Hecho**
- `docs/ENTREGA.md`: dónde vive cada cosa, hosting (Vercel Pro para clientes; Hobby no permite uso comercial), dominio del cliente por CNAME sin pedir contraseñas, qué se entrega si el cliente se va y qué cubre la mensualidad.
- `docs/VENTA.md`: segundo mercado, constructoras sobre planos (gancho, guion, qué pedir, cómo encontrar prospectos y mensaje).
- DECISIONES D-056 a D-060. D-060 (modo renders y constructoras) queda como propuesta.
- Análisis del referente que mostró Jacobo (Urbania): sus imágenes son renders y video pre-renderizados con botones encima, no 3D en tiempo real. La brecha visual es de contenido, no de código.

**Problemas / bloqueos**
- Se alcanzó el límite semanal durante la sesión; no se pudo abrir la página del referente.

**Pendiente (todo en TAREAS)**
- Sin subir en el árbol de trabajo: fachada residencial y piso 1 de Akuare (D-059); correr `pnpm build` y revisar antes de subir.
- El piso abierto sigue fallando (reproducir primero) y quitar sombras con un piso abierto.
- "Elige una demo" en la página de Antesala; `pnpm renders akuare`.
- Bloque 9 (modo renders), si Jacobo lo aprueba.
- Copiar ENTREGA al documento maestro; Vercel Pro; precio de la mensualidad; prospectos.

**Siguiente sesión**
- Empezar por: decidir si se aprueba el bloque 9. Si sí, empezar por la portada con imagen y puntos y la planta cenital con disponibilidad; si no, cerrar Akuare (build, fachada, piso abierto).

## 2026-11-08 · Segundo demo: Edificio Akuare (en curso)

**Siguiente sesión**
- Empezar por: `pnpm build` y revisar la fachada nueva de Akuare; si está bien, subir. Luego la sección "Elige una demo" en la página de Antesala.

**Hecho (sin pruebas completas todavía)**
- `pnpm catastro` (D-056): de la dirección a la placa, al lote y a la torre del catastro de Bogotá (huella y pisos reales); vecinos con sus pisos y calles de OpenStreetMap en `media/context.json`. La escena dibuja ese contexto real en vez del inventado.
- Oferta por hotel (D-057): noche, mes o venta (precio, "Agendar visita" por WhatsApp, "Vendido" o "Arrendado").
- Akuare (Calle 158 # 93A-37, Suba Salitre): torre de 35 × 20 m y 5 pisos, 37 apartamentos (esquineros de 3 alcobas y medianeros de 2), planos de piso generados sobre la huella, 13 vendidos simulados, precios de referencia de avisos públicos. El banner dice "Demostración no oficial".

- Despliegue: Netlify se quedó sin créditos (deploys pausados). El sitio se pasó a Vercel: https://antesala-mauve.vercel.app (rama de producción `main`; cada push a main publica).
- Peso de las páginas: cada plano de unidad viaja una vez y las plantas de piso se piden aparte desde la escena (página de Akuare de 359 a 88 KB; build de Akuare de 357 a 98 MB).
- Pisos: se puede tocar otro piso con uno abierto (el toque sobre la planta abierta va a la habitación) y los pisos atenuados ya no proyectan sombra sobre la planta.

**Sin subir (en el árbol de trabajo, falta `pnpm build` y revisar)**
- Fachada real de Akuare según Street View (Jacobo): primer piso "residencial" (`style.ground`, D-059) con garajes de persiana, un local con vitrina y una puerta pequeña con placa con el nombre; sin marquesina. Archivos: `components/scene/Building.tsx`, `lib/types.ts`, `lib/content.ts`.
- Planta del piso 1 de Akuare alineada con esa fachada: parqueaderos, local y portería al frente; salón social atrás a la derecha (piso 1 queda con 101 a 103). Ya regenerados `hotel.json`, `plans/piso-1.svg`, placeholders y panoramas. El generador está en el scratchpad de la sesión (`gen_akuare.py`), no en el repo.

**Pendiente**
- El piso abierto sigue fallando según Jacobo (en Vercel, después del arreglo de sombras y clics). Reproducirlo primero. Además, Jacobo propone no calcular sombras al abrir piso por piso: no se notan y cuestan rendimiento.
- Página de Antesala: sección "Elige una demo" con Niebla Alta y Akuare (hoy solo enlaza a Niebla Alta).
- `pnpm renders akuare` (fotos de fachada e interiores) para la portada de Akuare y la tarjeta de la demo.
- Lint y capturas 2D y 3D de Akuare, mirar las capturas; `pnpm renders akuare`; registrar D-056 a D-058 en DECISIONES.

## 2026-11-08 · Bloque 8 · Página de Antesala y sitio completo del hotel

**Hecho**
- Página de Antesala en `/` (D-053): problema de la comisión, cómo funciona con capturas reales del recorrido, lo que gana el hotel, la sección para hoteles sin página web, cómo empezamos el piloto, preguntas y WhatsApp.
- Portada del hotel como sitio web completo (D-053): portada con el edificio, datos clave, invitación al recorrido, habitaciones por categoría, edificio y servicios, ubicación, estadía y políticas, preguntas y reserva directa. Nuevo `hotel.info` opcional.
- `pnpm renders`: 26 fotos ilustrativas tomadas de la escena 3D (fachada de día y de noche, piso abierto y cada espacio por dentro), 1,9 MB en total. Son la portada, las tarjetas y la primera foto de cada galería.
- `pnpm producto`: capturas del recorrido en celular y del sitio del hotel para la página de Antesala (224 KB en WebP). `sharp` pasa a ser dependencia de desarrollo.
- La galería del espacio se salía de la pantalla en móvil (faltaba `min-w-0` en la grilla).

- Habitaciones ocupadas simuladas (D-054): de noche solo se encienden las ventanas de las ocupadas; se recorren, pero proponen la alternativa libre más parecida. 8 de 21 ocupadas.
- Revisé la sala de la Suite 202 por dentro, de noche, desde cuatro ángulos: muros, balcón y puertas completos. No pude reproducir la vista "sin muro" de la captura de Jacobo; hay que preguntarle cómo llegó.

- Rediseño de la página de Antesala (D-055): hero cinematográfico de noche, secciones numeradas, galería bento, comparador día/noche y calculadora de ahorro. La foto de la fachada de noche se regeneró con las luces de las ocupadas.

**Mediciones**
- JS inicial máximo: 160 KB gzip. 112 capturas de lista en verde; las dos páginas revisadas completas en 390 px y 1440 px.

**Siguiente sesión**
- Empezar por: la revisión de Jacobo de las dos páginas en Netlify. Pendiente: las fotos 2 a 4 de cada galería siguen siendo de muestra (se pueden sacar más ángulos con `pnpm renders`) y volver a medir Lighthouse.

## 2026-11-07 · Bloque 7 y 8 · Estabilidad en celular, precarga por intención, criterios y venta

**Hecho**
- Estabilidad del 3D en celular (D-051). Causas encontradas de lo que vio Jacobo:
  - **Piso que "se rompe":** las ventanas de la fachada retirada seguían escribiendo profundidad con opacidad 0 y tapaban a ratos la planta. Ahora la fachada se oculta del todo al retirarse.
  - **Tirones, colores dañados y fondo negro:** el monitor de rendimiento prendía y apagaba sombras y resolución en plena animación. Ahora sombras y detalle se deciden al montar y en marcha solo baja la resolución, con la cámara quieta.
  - **Desenfoque negro:** píxeles NaN/Inf se regaban con el blur. Ahora se limpian, se comprueba que el GPU dibuje en half float (si no, 8 bits) y el fondo se repinta si se reinicia el contexto.
  - **Trabas al abrir piso o unidad:** los shaders se compilaban en plena animación. Ahora se compilan con la escena quieta.
- Velocidad en celular (D-051): en táctil, three.js y el HDRI se precargan con el primer toque o desplazamiento, no en ocio. Las 6 plantas amobladas se arman en tiempo libre, no en la carga.
- Bloque 8: `docs/VENTA.md` con el guion de 3 minutos, las preguntas típicas, la verificación web de Monir y Nico (ninguno tiene tour 360°; Monir no tiene sitio propio; Nico usa el motor Mirai) y los mensajes de primer contacto.

- Ronda con la demo publicada (D-052): la presentación es ahora el telón de carga del 3D (ya no se ve la lista a medio cargar); cualquier habitación de la planta abre su unidad (antes los pisos de encima se quedaban con el clic) y brilla al tocarla; el fondo de estudio entra al empezar el vuelo y el fundido de movimiento reducido se sostiene en negro; el panel del espacio se pliega en escritorio y empieza recogido; barandas en balcones y terrazas. Pruebas nuevas: telón, entrar a la 301 y a la 303 (copia) y terraza.

**Revisión de los criterios de éxito (`PRODUCTO.md`)**
- Recorrido completo sin errores en iPhone y Android de gama media: **pendiente** de la prueba de Jacobo. En las pruebas automáticas (escritorio y 390 px) el recorrido pasa sin errores de consola.
- Contenido útil en < 2,5 s con 4G: **casi**. Lighthouse móvil (antes de la precarga por intención): primer contenido en 1,2-1,3 s en todas las páginas y LCP de 1,2 a 2,8 s (la entrada en 2,5 s y el piso 1 en 2,8 s se pasan). Hay que volver a medir con lo de hoy.
- Un tercero entiende el producto sin explicación: **en curso**. Varias personas lo vieron y les gustó, pero la mamá de Jacobo no supo usarlo: se agregó la guía (D-048). Falta repetir la prueba con 2-3 personas.
- Se ve premium, sin pantallas que parezcan placeholder: **no del todo**. Las galerías de fotos de cada espacio siguen con imágenes de muestra (el bloque 5 está aplazado, D-040). Propuesta: generar esas fotos desde la maqueta amoblada en vivo (como la vista desde la ventana), hasta que haya renders o fotos reales.

**Problemas / bloqueos**
- El equipo estaba compartiendo CPU con un build de Android de otro proyecto (calibra-proyecto): las pruebas 3D tardaron el doble y alguna se cayó por tiempo.

**Siguiente sesión**
- Empezar por: la prueba de Jacobo en el celular (piso, fondo negro, colores). Luego la propuesta de fotos de galería desde la maqueta y volver a medir Lighthouse.

## 2026-11-05 · Bloque 7 · Retroalimentación de las primeras personas: luz, cámara, guía y todas las habitaciones

**Hecho**
- Luz de la planta (D-049): por qué era blanca o negra. Dependía del sol y la hora; ahora tiene muros oscuros en corte y luz interior cálida de noche.
- Espacios en modo maqueta (D-049): muros y muebles bajan a 1,15 m (corte en el GPU, con sombras) y la cámara mira más desde arriba. La cocina ya no queda tapada.
- Límites de zoom e inclinación alrededor del encuadre de cada vista.
- Fondo de la unidad en carbón cálido (los muros blancos se leen).
- Recorrido 360° amoblado en la demo (D-046): por dentro de la maqueta, con cielo raso y la ciudad por la ventana. La cámara arranca contra el muro opuesto y un poco inclinada.
- Unidades tipo `sameAs` (D-047): 21 habitaciones, todas tocables en la planta, con luz en su ventana, precio por piso y página propia. "Elige tu unidad exacta" muestra la misma columna del edificio.
- Guía (D-048): tarjeta de tres pasos la primera vez y una pista por pantalla. Va en un portal al body, encima de todo.
- Menos saturación (D-048): el panel del piso es un resumen sin lista; las etiquetas de las habitaciones salen solo con el puntero o el foco; en móvil, el panel de la unidad y el del espacio empiezan recogidos y la maqueta queda centrada.
- Lighthouse móvil contra Netlify (antes de estos cambios): accesibilidad 100, buenas prácticas 100, SEO 60-63 (solo falla "indexable": la demo es `noindex` a propósito), rendimiento 56-73.

- Segunda ronda (D-050): luz encendida un momento antes de entrar a la habitación (también en celular); fondo que se quedaba negro al quitarse el desenfoque (MSAA sin soporte en el GPU y copia vacía al cambiar de tamaño); HDRI que cambia a mitad del crepúsculo; pañete, zócalo, piso de tablas y baldosa en la unidad; puerta de entrada cerrada en el recorrido por dentro; luz interior con sombra del cielo raso.

**Problemas / bloqueos**
- El fondo negro no se pudo reproducir en el navegador de pruebas (tiene `EXT_color_buffer_float`): hay que confirmarlo en el celular de Jacobo.
- Rendimiento (Lighthouse, CPU ×4): el TBT es alto. En la entrada (1,8 s) es por la precarga en ocio, que evalúa three.js (851 ms) y baja el HDRI de 619 KB incluso en móvil. En explorar (14 s) es por construir la escena con el CPU lento. Propuesta para la próxima sesión: en táctil, precargar por intención (al tocar "Explorar") y no en ocio; medir dónde se va el armado de la escena en un teléfono real.
- En el WebGL por software de las pruebas, GSAP avanza ~33 ms por cuadro lento: algunas transiciones tardan 40-60 s. Se ampliaron las esperas de esas pruebas; en un equipo con GPU no pasa.
- El giro de fachada se volvió algo más lento en esas pruebas (balcones de las suites nuevas). Hay que medirlo en un teléfono real.

**Mediciones**
- JS inicial máximo: 159,6 KB gzip. Capturas de lista (114) en verde; 3D revisadas en escritorio y móvil.

**Siguiente sesión**
- Empezar por: que Jacobo y su mamá prueben de nuevo en el celular. Luego, rendimiento en móvil (precarga por intención, armado de la escena) y bloque 8.

## 2026-11-05 · Bloque 7 · Entrada de marca, amoblado y lobby

**Hecho**
- Entrada de marca (D-043): el nombre letra por letra sobre niebla, una vez por sesión, con "Saltar", sin parpadeo al volver. Solo CSS.
- Amoblado (D-044): muebles armados por piezas y agrupados por material, con `data-back` y `data-finish` en la convención de planos. Están amoblados todos los pisos (unidades tipo con baño, cocineta, cama, sala y mesa; pasillo con alfombra; escalera y ascensores), el penthouse con su terraza y las maquetas de las unidades 201, 402 y 601.
- El piso 1 ya no repite la retícula: es un lobby con entrada y vitrinas, recepción, sala, café con barra, cowork con cabinas, baños y equipaje.
- La planta 2D dibuja tapetes punteados, escaleras con huellas y piezas redondas.
- La tarjeta de la terraza se abre hacia abajo cuando el punto está en la mitad superior (antes se cortaba).
- Inglés aparcado (D-045).

**Problemas / bloqueos**
- `PLAYWRIGHT_BROWSERS_PATH` del equipo apunta a `D:\Repositorios\Prodigia\compilacion\ms-playwright`, que no tiene el Chromium 1248. Se instaló en la ruta por defecto (`%LOCALAPPDATA%\ms-playwright`) y las pruebas se corren con esa variable apuntando allí.

**Mediciones**
- JS inicial máximo: 159,7 KB gzip. Capturas de lista (82) en verde; 3D de los pisos 1, 2 y 6 y de las unidades 201, 402 y 601 revisadas.

**Siguiente sesión**
- Empezar por: Lighthouse contra Netlify y prueba en un Android de gama media y un iPhone. Luego revisar los criterios de `PRODUCTO.md` y pasar al bloque 8.

## 2026-11-04 · Planta del piso y miradores de la terraza

**Hecho**
- Planta de cada piso (D-041): 6 planos SVG (pasillo, núcleo, unidades; el piso 1 con lobby, cowork y local; el 6 con el penthouse y su terraza). Al sacar el cajón, la fachada del piso se retira y aparece la planta en corte; las unidades de la demo se tocan y muestran su precio. En modo lista, la planta 2D en la página del piso.
- Miradores de la terraza (D-042): tres puntos (cerros, ciudad, occidente) con 360° en vivo.
- Bloque 5 aplazado hasta el primer cliente (D-040).

**Mediciones**
- JS inicial máximo: 159 KB gzip. Capturas 3D del piso 4 y del mirador en verde.

**Siguiente sesión**
- Empezar por: revisión de Jacobo en Netlify. Luego bloque 7 (entrada de marca, inglés, Lighthouse) y bloque 8 (guion y mensajes).

---

## 2026-11-04 · Bloques 4 y 6 · 360°, ganchos de venta y revisión en Netlify

**Hecho**
- Bloque 4: 360° dentro de la misma escena (D-036), panoramas placeholder con geometría real (D-037), zoom progresivo en la galería e interruptor 360°/maqueta.
- Demo publicada en Netlify (https://nieblaalta.netlify.app o https://sunny-smakager-11bfe7.netlify.app). Hubo que declarar `@netlify/plugin-nextjs`: sin él, Netlify subía `.next` tal cual y todo daba 404.
- Revisión de Jacobo en la demo publicada (D-038): interfaz despejada, clic en la habitación entra a la unidad, cajón al elegir piso, giro de fachada de 2,6 s, vista con diafragma, fundido con movimiento reducido, señales de hover más visibles. Se corrigió el desenfoque que no se iba y el clic en ventanas desde un piso.
- Bloque 6 (D-039): reservar con fechas, "elige tu unidad exacta", `/comparar` y `/panel`.

**Mediciones**
- JS inicial máximo: 159 KB gzip (límite 180). Capturas de lista: 80/80.

**Siguiente sesión**
- Empezar por: que Jacobo revise la demo en Netlify (celular y escritorio) y la pruebe con 2–3 personas. Pendientes: bloque 5 (renders de Blender), bloque 7 (entrada de marca, i18n, Lighthouse) y bloque 8 (guion y mensajes).
- La rama de producción en Netlify es `bloque-2-exterior`; cada cambio se sube a `main` y a esa rama. Conviene cambiarla a `main` en Netlify.

---

## 2026-11-04 · Bloques 2 (v2) y 3 · Realismo, día/noche y maqueta de unidad

**Hecho**
- Nueva estrategia de Jacobo: el edificio es el protagonista. Se renderiza en dos capas: el fondo queda congelado y se desenfoca en el giro, y el edificio va en vivo (D-028).
- Realismo: HDRI reales de día y de noche y ladrillo PBR (CC0, Poly Haven), ventanas con cuarto en paralaje y cortinas de lino, balcones con matas, entrada de hotel con letrero, faroles y bañadores (D-030 a D-032).
- Día y noche: por defecto según la hora del dispositivo, con botón sol/luna para cambiarlo y `?hora=` para forzarlo (D-031, D-035).
- Habitaciones en la fachada: cada unidad ocupa ventanas concretas (`Unit.exterior`). El hover o los chips prenden sus luces y la tarjeta trae "Ver la vista" (renderizada desde la ventana) y "Ver unidad" (D-030, D-033).
- Carga escalonada: precarga en tiempo ocioso, texturas reales progresivas y la noche en poscarga (D-029).
- Bloque 3: `planToMesh` y la maqueta dentro del edificio, con fondo de estudio, espacios tocables, etiquetas y panel de espacio con galería (D-034).
- `netlify.toml` para desplegar en Netlify.

**Problemas / bloqueos**
- `SceneLayer` importaba un módulo con three.js y el JS inicial subió a 257 KB. Se separó `prefetch.ts` (sin three) y volvió a 156 KB.
- Los chips y la tarjeta quedaban bajo un `aria-hidden` (bug de accesibilidad). Ahora el `aria-hidden` va solo en el canvas.
- Las cortinas hacían moiré a distancia. Los pliegues se atenúan con `fwidth`.
- Congelar el reloj en las pruebas dejaba las animaciones de GSAP a medias. Se cambió por `?hora=`.

**Mediciones**
- JS inicial máximo: 156 KB gzip (límite 180).
- Assets del visor: unos 3 MB (HDRI de día 1,2 MB, de noche 1,6 MB solo al pedirla, texturas 231 KB).

**Siguiente sesión**
- Empezar por: que Jacobo pruebe en el celular el día/noche, el hover de habitaciones, la vista desde la ventana y la maqueta; después el bloque 4 (360° y fundido desde la maqueta).

---

## 2026-11-04 · Bloque 2 · Escena exterior (en curso)

**Hecho**
- Canvas persistente en el layout (`SceneLayer`), cargado de forma diferida. El JS inicial sigue en 155,5 KB, porque three.js solo se descarga al abrir `/explorar`. Modo escena por capas con `data-scene` y la variante `scene:` (D-020).
- Edificio procedural con fachada realista: ladrillo (o estuco o concreto, según `site.building.style`), ventanas con marco, vidrio retranqueado e interiores, primer piso vidriado, retranqueo con terraza y pérgola (D-026).
- Escena de día: sol de tarde con sombras, reflejos, calles demarcadas, andenes, árboles, vecinos con fachadas y cerros verdes.
- Cámara: vuelo de entrada que baja hasta la fachada principal y selector de fachada (principal, costados y posterior) que viaja alrededor del edificio (D-027). Piso elegido: se separa hacia la fachada y los demás quedan en rayos X. Panel de unidades como *bottom sheet* en móvil y lateral en escritorio.
- Selector de pisos sincronizado con el 3D y hotspots de lobby, cowork y terraza como HTML proyectado (D-021).
- Calidad alto, medio o bajo. En equipos justos se pregunta "¿Quieres ver el edificio en 3D?". Nunca se saca a nadie del 3D por rendimiento (D-025).
- Unidades 301 y 502 para que cada piso tenga contenido (D-019).
- `tests/shots-3d.spec.ts`: explorar, los 6 pisos y el cambio de fachada, en móvil y escritorio (16 capturas, D-024).

**Decisiones**
- D-019 a D-027. Las más importantes las pidió Jacobo: preguntar antes del 3D (D-025), realismo (D-026) y cámara a las fachadas (D-027).

**Problemas / bloqueos**
- En el equipo de Jacobo el monitor de rendimiento lo mandaba a la lista sin preguntar. Corregido con D-025.
- Un hotspot de `<Html>` de drei no llegaba al DOM. Se reemplazó por una capa HTML proyectada.
- Headless renderiza por software: las capturas 3D tardan alrededor de 1 minuto cada una y corren en serie.
- Las comillas invertidas dentro de comandos del shell se ejecutaron dos veces como comandos. A partir de ahí el código se edita solo con Edit y Write.
- No hay Blender instalado, así que el realismo es procedural.

**Mediciones**
- JS inicial máximo: 155,5 KB gzip (límite 180). El 3D se carga de forma diferida.
- Capturas: 76 de lista y 16 de 3D en verde.
- FPS en celular real: pendiente.

**Evaluación del edificio (punto de decisión del bloque 2)**
- Mi lectura: con la fachada de ladrillo ya se ve como un edificio bogotano creíble, no como una maqueta. Todavía se nota que es tiempo real (árboles simples, calles vacías por los corredores de vista, interiores planos). Para vender alcanza como "ilustrativo de alta calidad"; para fotorrealismo hace falta el realismo v2 o, con clientes reales, el splat de dron.
- La decisión final es de Jacobo después de verlo en el celular.

**Siguiente sesión**
- Empezar por: que Jacobo pruebe `/h/niebla-alta/explorar` en su celular (y con `?calidad=alto`), anote los FPS y decida si el edificio convence. Después, el realismo v2 o el bloque 3 (maqueta de unidad).

---

## 2026-11-04 · Bloque 1 · Base

**Hecho**
- Proyecto Next.js 16.4 + React 19.3 + TS 6.0 estricto + Tailwind 4.3 + shadcn 4.23, con pnpm. ESLint 9, Playwright 1.64.
- `lib/types.ts` (§4 + campos opcionales, D-012), `lib/plan.ts` (parser de planos y áreas) y `lib/content.ts` (zod + integridad: niveles, categorías, ids ↔ polígonos, áreas ±15 %, archivos de medios). Se probó rompiendo un id a propósito y el build falla con un mensaje claro.
- Niebla Alta: `hotel.json` (6 pisos, 3 categorías, Estudio 201 de 32 m², Suite 402 de 54 m² con balcón y Penthouse 601 de 95 m² con terraza, 14 espacios y 3 zonas comunes), `tokens.json` y 3 planos SVG en cm con muebles.
- 46 placeholders SVG generados por `pipeline/placeholders.mjs` (genérico, lee el `hotel.json`).
- Layout `h/[hotel]` con DemoBanner, encabezado, BookingBar fija (etapa, atrás y Reservar por WhatsApp según la ruta) y PoweredBy.
- Modo lista completo: entrada, pisos y unidades, piso, unidad (plano interactivo, ficha, precio con extra por vista) y espacio (galería con lightbox, dotación, ubicación en el plano, chips y anterior/siguiente). Son 77 páginas estáticas.
- `pnpm shots` recorre todas las rutas a 390 y 1440 px. Verifica HTTP 200, Reservar visible, banner, cero errores de consola y cero imágenes rotas. Además saca una captura de la primera pantalla (`*.pantalla.png`).
- `pnpm budget` mide el JS inicial de cada página.

**Decisiones**
- D-012 a D-018: campos opcionales, TS 6/ESLint 9, acento bronce, ruta de medios de demo, Motion fuera del JS inicial, textos sin artículo y WhatsApp de Jacobo.

**Problemas / bloqueos**
- La red estaba lenta: la instalación inicial de dependencias tardó unos 13 minutos.
- Las capturas encontraron placeholders con XML inválido (atributo duplicado) que se veían rotos. Se corrigió el generador y ahora `pnpm shots` falla si hay imágenes rotas.
- Con Motion en el layout, el JS inicial era de 193 KB (límite 180). Se pasó a CSS (D-016).
- `generateStaticParams` de `[espacio]` no recibe `unidad` porque `[unidad]` no tiene layout. Lo resolví generando ambos segmentos ahí.
- Falta probar en un celular real.

**Mediciones**
- JS inicial máximo: 152,3 KB gzip (límite 180).
- Placeholders: unos 1,5 KB cada uno, 46 en total.
- Build: 77 páginas estáticas. `pnpm shots`: 52/52 en verde.

**Recalibración del plan**
- El bloque 1 cupo en 1 sesión (estimado: 2). Los bloques con más riesgo siguen siendo el 2 (edificio premium), el 3 (extrusión) y el 5 (Blender), así que el total pasa a 13–17 sesiones en vez de 14–18.

**Propuestas antes del bloque 2**
- Los pisos 3 y 5 quedan vacíos, y el extra por vista del piso 5 no tiene unidad donde aplicarse. Propuesta: sumar el Estudio 301 y la Suite 502, que reúsan los planos y medios de 201 y 402 (solo JSON, con `viewPremiumCOP` en la 502). Eso además deja listo el "elige tu unidad exacta" del bloque 6, que necesita varias unidades de la misma categoría.
- Las etiquetas del plano mini (página de espacio) pueden salirse un poco del borde en espacios junto al muro. Es un detalle a pulir en el bloque 4.

**Siguiente sesión**
- Empezar por: revisar las capturas y las propuestas con Jacobo, probar en un celular real y luego `prompts/bloque-2.md` (Canvas persistente + edificio procedural).

---

## 2026-11-04 · Bloque 0 · Planeación

**Hecho**
- Leímos el documento maestro y el traspaso de contexto.
- Definimos el alcance de la demo: un apartahotel urbano ficticio con contenido sin captura.
- Elegimos el stack y evaluamos la lista de librerías de Jacobo.
- Escribimos el plan maestro (doc vivo) y este set de documentos del repo.

**Decisiones**
- D-001 a D-011 (ver `DECISIONES.md`). El servicio se llama **Antesala**.

**Problemas / bloqueos**
- No hay equipo de captura; se alquila con el primer cliente. Por eso la demo usa contenido hecho por código y renders.

**Siguiente sesión**
- Empezar por: Bloque 0 (crear el repo) y después `prompts/bloque-1.md`.
