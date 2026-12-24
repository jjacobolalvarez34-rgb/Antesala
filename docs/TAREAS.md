# Tareas

Lista viva. Claude Code marca `[x]` al terminar y agrega las tareas nuevas que aparezcan. El orden dentro de cada bloque es el sugerido.

Leyenda: `[ ]` pendiente · `[x]` hecha · `[~]` en curso · `[-]` descartada (con motivo)

## Sesión de la noche del 2026-12-10: el celular (Jacobo: "la interfaz en celular es nuestro mayor problema")

Revisar cada demo a 390 y 412 px (Samsung A51), con el dedo, y anotar aquí lo que estorbe antes de arreglar:
- [x] Niebla Alta, unidad y espacio (`/h/niebla-alta/unidad/402/bano`): el panel de abajo (espacios, 360°/maqueta, galería y Reservar) tapa casi toda la pantalla y no deja ver el espacio. Que arranque bajito (solo el nombre y las pestañas) y se suba con el dedo; la galería, al subirlo
- [ ] Cénit: revisar si pasa lo mismo (ficha de la unidad en `/p/cenit` y la guiada `/h/cenit/guiada`)
- [ ] Frailejón y Akuare: la misma revisión
- [ ] Gestos que no se adivinan: donde se pueda arrastrar o deslizar, una manito o una pista que se vaya al primer toque (como en el 360° y el mapa de La Pradera)
- [ ] Todo lo tocable de al menos 44 px; nada tapado por la barra de Reservar ni por el indicador de Next
- [x] La Pradera: manito que va y viene en el mapa del celular; la pista sale cuando el mapa entra en pantalla
- [x] La Pradera: "en el mapa" se quedaba corto en el celular (la página cambia de alto mientras sube); ahora mide el destino en cada cuadro

Página de la unidad, Niebla Alta y Frailejón (Jacobo y su hermano, 2026-12-10: "la distribución está terrible"; objetivo: menos toques, menos pestañas, la experiencia completa en el camino más corto):
- [x] (2026-12-10, `UnidadExperiencia`: fotos que pasan solas con "Ver en 360°" en ámbar, 3D o plano al lado, precio y Reservar arriba) Computador, arriba y a primera vista: a la izquierda las fotos en carrusel automático (van pasando solas) con un botón grande "Ver en 360°"; a la derecha la maqueta 3D y/o el plano. Debajo, la información bien ordenada (capacidad, camas, precio, qué incluye), sin tener que bajar demasiado
- [x] (2026-12-10: fotos, dos botones grandes 360° y 3D, el plano quieto; el 3D se abre en su ventana) Celular: otro orden, pensado para el dedo (fotos arriba, botón 360°, la información compacta). La maqueta 3D no se adueña del dedo: se ve quieta y al tocarla se abre en una ventana para moverla; mientras tanto la página baja normal
- [x] (2026-12-10, `Recorrido360`: pantalla completa, puertas "Pasar a" y tira de espacios con foto; los 360° de Blender ya miran hacia donde deben, `panoGiro`, y las puertas salen del punto exacto de la cámara, `eye`) "Ver en 360°" abre el 360° directo, con los botones para ir de espacio en espacio como en el modo libre de Niebla Alta (los que flotan con el nombre de cada espacio)
- [x] (2026-12-10: botón "Pasar a" con círculo ámbar y pastilla oscura, `.puerta-360`, en el 360° de la unidad y en el de la escena, guiado y libre) Esos botones de espacio en espacio en todos los 360°: guiado, libre y el de la unidad. Rediseñarlos para que sean más estéticos y menos genéricos
- [x] (2026-12-10: `Comparador` conectado: se escogen 2 o 3 y quedan lado a lado también en el celular, área en barras, personas, lo que tiene cada una con chulo o raya, fotos que se deslizan) Comparar (`/h/<hotel>/comparar`, pendiente mío desde antes y no lo había anotado): diseño muy básico. Mejorarlo o quitarlo del camino
- [x] (2026-12-10: volver y "Los alojamientos" llevan a la portada del lugar, `#habitaciones`) Navegación: la flecha de volver arriba en Frailejón lleva a `/h/frailejon/lista` ("Los alojamientos"), una página que Jacobo nunca había visto y por la que nunca pasó. Volver debe llevar a donde uno venía (o a la portada del lugar); revisar si la lista hace falta como página aparte o si basta con la sección de la portada
- [ ] Revisar todos los caminos: que cada función se alcance en pocos toques, desde donde uno espera, sin páginas sueltas
- [x] (2026-12-10) Doble toque para entrar a un espacio desde la maqueta 3D (unidad, ficha de Cénit y guiado): el primero lo marca en ámbar con "Toque otra vez para entrar"
- [x] (2026-12-10) Sin cursiva en los títulos y frases de los hoteles (Niebla Alta, Frailejón, Cénit); La Pradera conserva la suya (D-113)
- [x] (2026-12-10) Cénit solo con el guiado (`site.libre: false` en cenit y cenit-hotel)
- [x] (2026-12-10) `/h/<hotel>/lista` se queda: es el modo sin 3D (regla 3) y a donde cae la escena si el equipo no puede. El camino normal ya no lleva ahí: volver de la unidad, del espacio y de Comparar va a la portada (`#habitaciones`); quedan como entradas a propósito el pie de página, "Ver todas" y los pisos
- [ ] Cuando termine Kaggle (`antesala-render-interiores`): fotos y 360° de las 13 unidades a 512 muestras con GPU; importarlas y volver a correr `ojos_360.py` si cambia el punto

La Pradera, lo que falta (Jacobo, 2026-12-10):
- [ ] Ver el lote por dentro: 360° parado en el lote, a la altura de los ojos, con una casa de ejemplo puesta ahí (Blender; los renders en Kaggle), y una toma de lado. Se abre desde la ficha
- [ ] "Desde arriba" se ve de juguete: render más real (pasto, árboles y orillas del lago con assets de Poly Haven) o pasada con IA revisada contra los polígonos
- [x] Panel de la derecha escondible en el computador; ficha en grande con el 360° de su vista ahí mismo
- [x] Animaciones: fundido al cambiar de perspectiva a desde arriba; "en el mapa" sube despacio, acerca y hace brillar el lote con lo demás oscuro
- [x] Mapbox: la zona ya está hecha; solo falta la clave en Vercel (abajo, lo de Jacobo)
- [x] Ficha: ancho a gusto arrastrando el borde, sin scroll de lado, botón 360° en ámbar con anillo que late; lote vendido muestra 3 parecidos disponibles; en el celular los filtros detrás de "Filtrar"
- [x] (2026-12-10: unidad, espacio, guiado, ficha y tarjetas de Cénit) Botón 360° con el mismo estilo (`boton-360`) en todos los 360° del sitio (Niebla Alta, Frailejón, Cénit), no solo en La Pradera
- [x] (2026-12-10: País → Región → Cerca → Los lotes con + y −, nombres de nivel y doble toque; transición de cuadritos blancos) **La zona** (Jacobo, 2026-12-10 4:40 p. m.): Cerca/Región se siente como dos fotos; que sea zoom de verdad, con transición (se aleja, cuadritos blancos que se arman y vuelve la imagen: un "pixelado"/mosaico). Agregar un nivel continental (Colombia, satelital). Y poder acercarse más, hasta ver el lote como en el mapa de arriba (empalmar con la foto aérea del loteo)

Exteriores realistas (Jacobo, 2026-12-10 noche: "la mejora que más quiero… que se vea muchísimo más realista, con iluminación… Niebla Alta y Cénit sobre todo"):
- [ ] Guiado de Niebla Alta y Cénit renderizado en Blender (Kaggle) con las mismas cámaras del guiado: llegada (video), torre por pisos, día y noche; cielo HDRI, sol, reflejos, materiales reales, calle, árboles y vecinos. Los contornos de pisos y unidades no cambian (misma cámara, regla 9)
- [ ] Cénit: que el exterior se parezca a su foto de noche con el parque
- [x] Cénit en el celular (y en ventanas angostas) mostraba la llegada de Blender: ahora la vertical es un recorte del video y la foto de Higgsfield, con los pisos pasados al recorte (2026-12-19)
- ~~Orden en Kaggle: 1) interiores (en cola), 2) exteriores Niebla Alta y Cénit, 3) La Pradera desde arriba REAL, 4) La Pradera lote por dentro, 5) Frailejón por fuera~~ → cambiado (2026-12-11, abajo)
- [x] **Antesala 360° (Jacobo, 2026-12-11, se agrega sin quitar nada)**: producto aparte, más rápido y económico, para locales (restaurantes, cafés, bares, gimnasios, consultorios, spas, salones, tiendas, showrooms). Página `/360` (hero, ejemplo 360° con el visor existente, para quién, cómo funciona en 3 pasos, qué incluye, "Desde $390.000, pago único" en una constante (2026-12-12: $400.000 y hasta 5 espacios), botón a WhatsApp, "¿Necesita más?" → `/#demos`), sección corta en la portada antes de los demos, "360°" en el menú, metadatos e imagen para compartir. Capturas 390×844 y escritorio, visor cargando en celular, desplegar y pasar el enlace
  - [x] Ajustes (Jacobo, 2026-12-11): el visor con Salón de eventos, Jardín, Habitación (Cénit Hotel, porque la recepción de Niebla Alta no tiene 360°) y Domo; el arco del hero con el salón montado; la nota bajo el visor; "Una sola visita. Sin interrumpir su día." bajo el botón; sin animaciones de aparecer (en el celular dejaban bloques vacíos)
  - [x] En el celular el 360° no se adueña del dedo: se ve quieto con "Ampliar el 360°" y se abre a pantalla completa con los espacios y una X para cerrar (como en la unidad, D-117)
  - [ ] 360° de la recepción de Niebla Alta (hoy es solo una foto plana): armar el lobby en Blender y renderizarlo; cuando exista, reemplaza a la Habitación de Cénit Hotel en el visor de `/360`
- [ ] **Una sola petición a Kaggle que haga TODO** (Jacobo, 2026-12-11: "una sola petición que mejore absolutamente todo de cada demo… todo es todo"; cuota de 30 h/semana; una sesión dura máx. 12 h, así que el kernel lleva reloj y prioridades). Contenido:
  - [x] Cancelados los kernels sueltos (interiores y los dos de La Pradera, que seguían ocupando cupo en "cancelando")
  - [ ] Exteriores con el nivel de la imagen de Higgsfield de Cénit (`.tmp/realista/cenit-noche-ia.jpg`) en **todos** los lugares, **de día y de noche**: parque frondoso con senderos y faroles, calle mojada con estelas de carros, vecinos con ventanas encendidas, cerros con neblina y luces de la ciudad (`pipeline/realista/exterior.py`)
  - [ ] Niebla Alta: llegada (video h/v) y vista de los pisos, día y noche
  - [ ] Cénit (y cenit-hotel, que usa las mismas tomas): igual
  - [ ] Frailejón por fuera: la foto aérea del terreno y las fotos que siguen en dibujo (domo de noche, fogata, mirador, restaurante, vista al embalse, jacuzzi, baño del domo, carpa y cabaña por dentro), día y noche
  - [ ] Interiores de las 13 unidades (fotos y 360°), dataset `antesala-interiores` ya subido
  - [ ] La Pradera desde arriba REAL y lote por dentro, dataset `antesala-pradera` ya subido
  - [ ] Akuare NO (Jacobo, 2026-12-11: "ese no")
  - [x] Lanzado (2026-12-11, 09:00): kernel `antesala-todo` con los datasets `antesala-exteriores`, `antesala-interiores` y `antesala-pradera`; dos GPU, fila por prioridad, corte a las 11,2 h. La prueba local del exterior armó la escena completa pero no alcanzó a renderizar (Jacobo pidió lanzar ya)
  - [ ] **Bloqueado (2026-12-11/12): Kaggle no le da máquina a nada de la cuenta.** `antesala-todo` estuvo 12 h en cola; se volvió a subir con la T4 indicada, luego como kernel nuevo (`antesala-render-todo`, misma configuración que la prueba que sí corrió el 2026-12-10) y con un token nuevo; hasta un kernel sin GPU que solo imprime se quedó en cola. Queda `antesala-render-todo` versión 2 en cola. Jacobo revisa en la web: sesiones fantasma en "View Active Events", verificación del teléfono y un notebook a mano
  - [ ] **Plan B en Google Colab (2026-12-12):** `pipeline/realista/render_todo.py` sirve en Kaggle y en Colab (una o dos GPU, salida en Google Drive, retoma lo que falta). `colab_notebook.py` arma `.tmp/trabajo/colab/antesala_render.ipynb` con el runner y `exterior.py` adentro; el token de Kaggle va en los Secretos de Colab. Arreglado en Colab:
    - error 137 (sin RAM: 12 GB contra 30 de Kaggle): el pasto se reparte solo cerca del edificio y en Colab con `PASTO=1.5 RADIO=160`;
    - "Failed to create OptiX denoiser": OpenImageDenoise en la CPU antes de cada render (`seguro.py`, cargado con -P) y, si el limpiador falla, el cuadro sale sin limpiar.

    Falta: que Jacobo vuelva a subir el notebook y lo corra; revisar el primer `f071.jpg` de Niebla Alta de día antes de que siga con el resto
  - [ ] Frailejón por fuera NO entró en esta corrida (no hay escena exportable del terreno todavía): queda para la siguiente
  - [ ] Al terminar: bajar la salida, armar los videos con ffmpeg (24 fps; si faltan cuadros, con los que haya), copiar fotos y 360° a `content/`, revisar con capturas
- [x] **Portada: "Lo que hacemos" en vez de precios** (Jacobo, 2026-12-15: "coloca cada cosa que hacemos, desde 360 hasta el edificio completo en 3D… no coloques precios, coloca que se cotiza"): siete servicios con su ejemplo y "Se cotiza", el piloto fundador y "Pedir mi cotización". Sin precios en la portada (también salieron del 360° y de las preguntas); `/360` conserva su precio
- [ ] **Exterior al nivel de la foto de Cénit de Higgsfield** (Jacobo, 2026-12-15: "esa es la calidad que quiero"). Blender da la base (edificio, pisos y cámara exactos); la IA la vuelve foto con parques, luces y gente. Probar Google Flow gratis con `.tmp/trabajo/flow/`; video de llegada con Kling primer/último cuadro (6,25 créditos) o Blender
  - [x] Exterior de tarde rehecho en Blender (cielo con nubes, fachadas de foto, parque, árboles frondosos, cerros en neblina)
  - [ ] Parque diseñado en Blender (caminos curvos, setos, fuente, bolardos), si la IA no alcanza
  - [x] Niebla Alta, vista guiada horizontal de día: foto de Google Flow sobre el render (gratis) y video de llegada hecho en Flow al revés (el dron se aleja de la foto buena y se invierte con ffmpeg); pisos 1 a 6 vueltos a marcar sobre la foto (2026-12-16)
  - [ ] Niebla Alta de noche en Flow (misma foto de noche con el interior encendido + video al revés); mientras, la horizontal no tiene botón de noche
  - [ ] Niebla Alta vertical (celular) en Flow con el mismo truco; hoy el celular sigue con el render de Blender
  - [x] ~~Ventanas encendidas~~ (Jacobo: "quita las luces de las ventanas"): al señalar un piso se ilumina el piso entero, con el borde por las franjas blancas de concreto y en perspectiva; carga del piso en una pastilla pequeña (2026-12-16)
  - [x] Foto en más resolución (hecho con Higgsfield a 4K, 2026-12-17): Jacobo sube la calidad de `flow-1.jpg` y la pasa (se cambia `pisos-h.jpg` y `w`/`h` del manifiesto)
  - [x] ~~Descargar de Flow la foto en 2K~~ (se subió a 4K en Higgsfield, 2026-12-17) (hoy 1344×756, se ve algo suave en pantalla grande)
  - [x] Niebla Alta horizontal: foto 4K (Higgsfield, 2 créditos), video de llegada en 1080p (0,8) y piso 1 medido de nuevo sobre la 4K (2026-12-17)
  - [x] Cénit horizontal: llegada de noche desde la foto de Higgsfield (video de Hailuo al revés, 6 créditos + 1080p), foto 4K y los 15 pisos marcados de nuevo; sin botón de noche en la horizontal (2026-12-17)
  - [x] Cénit: el letrero de la foto decía "CANY"; ya dice CÉNIT en la foto 4K (el video de llegada aún lo muestra pequeño al final)
  - [ ] Cénit vertical (celular) con el mismo método
  - [ ] **Terraza de Niebla Alta: solo 360°, sin plano** (Jacobo, 2026-12-17: "falta un botón para la terraza… serían 4 imágenes 360 conectadas"). Botón "Terraza" encima del 6 con su franja sobre la cubierta; al tocarlo abre directo el recorrido 360° (`Recorrido360`) con 4 puntos conectados: llegada del ascensor · pérgola · bar · baranda con vista a los cerros. Los 360° en Blender (una sola escena, igual a la foto 4K: pérgola de madera, baranda de vidrio, materas, bar, atardecer) renderizados en Colab, 0 créditos; con IA no coinciden entre puntos (regla 9). Código: que un nivel sin plano abra el 360 directo
- [x] **Panel de la unidad en la guiada en una sola fila** (Jacobo, 2026-12-16): Plano · 3D | Fotos · 360°, con pastilla que se desliza y la vista nueva abriéndose desde el centro (la puerta del landing); "Siguiente" lleva de una a otra; fotos de todos los espacios seguidas (sin botones por espacio); 360° como en el libre: se toca un espacio y adentro se pasa de uno a otro (`components/hotel/UnidadVistas.tsx`)
- [x] Colab: interiores 201, 402 y casi 601 bajados de Drive (2026-12-16). **No se importan:** salen iguales a los de hoy y algo peores (cielo sin nubes, cojines como cajas); 73-86 min cada uno para nada. Interiores mejores: probar Flow sobre los renders de hoy, como con el exterior
- [ ] Colab: interiores y La Pradera corriendo (2026-12-15); al final suben a Kaggle `antesala-salida`; bajar e importar con `importar_renders.py`
- [ ] Ejemplo del edificio completo en 3D en "Lo que hacemos" (hoy dice "Ejemplo muy pronto"): cuando estén los renders realistas de los exteriores
- [-] (2026-12-10, Jacobo: "no me gusta… no la apruebo") Rediseño guardado de la portada por tipo de lugar (`PorLugar`, `TextoVivo`): descartado
- [x] **"Ver dónde queda" más visible en todas las demos** (Jacobo, 2026-12-12: "que se note más… que se entienda que es algo especial", sin competir con "Elige tu habitación"): pastilla de vidrio con una luz que recorre el borde, el ícono 3D en un círculo que late y "El edificio en 3D" o "El terreno en 3D" debajo (`.boton-recorrido` en `globals.css`), en la portada, la barra de arriba, junto al texto del hotel y encima de las habitaciones
- [ ] **Portada nueva: la página es una antesala** (Jacobo, 2026-12-17, D-122; guion en `docs/PORTADA-NUEVA.md`)
  - [x] Guion cuadro por cuadro (fusión de recorrido y "escoja su puerta")
  - [ ] Ajustar el guion con Jacobo
  - [x] Vista guiada: botón "← Inicio" arriba a la izquierda en todas (Cénit vuelve a /p/cenit; los hoteles a su entrada). Pedido de Jacobo 2026-12-17
  - [x] Prototipo de los primeros 10 segundos en `/portada-nueva` (rendija, llegada, puerta, vestíbulo, recepción en borrador). La llegada se reproduce sola (4 s); el scroll mueve pisos, acercamiento y puerta
  - [x] Portada nueva como pasillo de puertas (Jacobo eligió "pasillo" sobre "una puerta, muchos lugares" y "del mapa al lugar"). La versión en CSS 3D es la maqueta: fija encuadres y tiempos
  - [x] Portada nueva: final del pasillo redefinido (2026-12-18, D-124): pasillo de recuerdos en three.js con giros; el recuerdo se arma en paneles
  - [x] ~~Pasar el pasillo por Higgsfield~~: se hizo (foto + video, 8,68 créditos) y se descartó; queda en código (D-124)
  - [x] Pregunta sola sobre negro con letra de tráiler, luego ANTESALA y la puerta (2026-12-18)
  - [x] Memoria de fondo (paneles con pedazos de las fotos) y estructura tenue del fondo (bóveda, piso, vidrios) (2026-12-18)
  - [x] Textos de las puertas más grandes y con contraste; ya no quedan encimados (2026-12-18)
  - [x] Pasillo, etapa 2: paneles con cuerpo (cubitos con grosor), armado en oleada, destello y sonido al encajar (2026-12-18)
  - [x] Fondo: cielo con horizonte de luz, piso infinito con escaneo, pulsos en las redes, cámara que respira; sin bóveda ni muro (2026-12-18)
  - [x] Armado más lento (más scroll); brillo de vuelta y ajuste fino (destello suave, fotos claras como el glamping bajan solas) (2026-12-18)
  - [x] Entrada con / sin sonido antes de la pregunta; intro sin trabas; indicación de scroll en PC y celular; sin "Puerta N"; lema legible (2026-12-18, D-125)
  - [x] Imagen al compartir `/` y `/portada-nueva`: el logo (2026-12-18)
  - [ ] Pasillo, etapa 3: luz (haces en la niebla, el recuerdo ilumina piso y paredes, la rendija del fondo como fuente)
  - [ ] Pasillo, etapa 4: ritmo de cámara (paso, giro, pausa frente al recuerdo, balanceo leve)
  - [ ] Pasillo, etapa 5: pulido (grano, color, viñeta) y rendimiento en celular real
  - [ ] Revisar en un celular real que la intro y la entrada no se traben (aquí solo hay SwiftShader)
  - ⏸ Portada nueva EN PAUSA desde 2026-12-18 (va primero la demo de Zavalía para Núcleo)

## Demo Zavalía 2000 · Núcleo Constructora Boutique (docs/ZAVALIA.md)

- [x] Plan escrito (2026-12-18)
- [x] Paso 1: plano a JSON (paredes, ventanas, mamparas, ambientes) en content/reformas/zavalia/ (2026-12-19)
- [x] Paso 1: /r/<clave>/debug con el JSON encima de plano.png, revisado en captura (2026-12-19)
- [x] Enlace privado: /r/zavalia-c78caba3 (noindex, sin enlaces ni sitemap) (2026-12-19)
- [x] Paso 2: plano que se levanta (2D → maqueta en ~3 s), nombres, hover champaña, mamparas (2026-12-19)
- [x] Paso 2: panel de fotos por ambiente (con antes/después primero), ambientes sin fotos solo con nombre y medidas (2026-12-19)
- [x] Paso 2: "Ver toda la casa", "Plano / 3D", giro lento sin interacción, respaldo 2D sin WebGL (2026-12-19)
- [x] Paso 3: encabezado, sección "Antes y después" (6 parejas recortadas a mano), WhatsApp "Quiero reformar mi casa" (2026-12-19)
- [x] Capturas 390/1440 en producción (8 rondas), lint y typecheck; el build lo hace Vercel (2026-12-19)
- [ ] **URGENTE, antes de mandar el enlace (Jacobo): el repo de GitHub es público** (la API responde 200 sin autenticar). Por eso:
  - la clave del enlace privado (`zavalia-c78caba3`) está en `content/reformas/zavalia/reforma.json`, y cualquiera que mire el repo llega a la página;
  - la foto original de `comedor-3` con la persona sin desenfocar quedó en el historial de git. Desde el 2026-12-19 la copia actual ya va desenfocada.
  - Recomendado: pasar el repo a privado (Settings → General → Danger Zone → Change visibility). Vercel sigue desplegando desde un repo privado. Si no, reescribir el historial para sacar esa foto y cambiar la clave; las dos cosas son irreversibles, decidirlo Jacobo.
- [ ] Jacobo: número de WhatsApp (por ahora el de Antesala, en reforma.json)
- [x] Render de la maqueta: sombras del sol (estáticas) y sombra suave al pie de las paredes (2026-12-19)
- [ ] Jacobo: probar en su celular real (fluidez del levantado y del giro) y mandar el enlace
- [ ] Si Núcleo confirma cuál es el baño de bano-1, moverlo en reforma.json (hoy: baño suite)
- [ ] Fuentes por ruta (evaluado 2026-12-19, 03:00): el layout raíz precarga Inter, Cinzel y Bodoni para todo el sitio. En la página de reforma sobran Inter y Cinzel (~70 KB de ~1,2 MB). `next/font` precarga por fuente, no por página: arreglarlo es mover las fuentes a layouts por sección (portada, hoteles, `/l`, `/r`). Hacerlo con calma, no de noche.
- [x] Señal de que los ambientes se tocan: píldora con filete y latido hasta el primer toque; ayuda con ícono bajo el título (Jacobo, 2026-12-19 08:40)
- [x] Introducción corta (Jacobo, 2026-12-19, escogida entre tres): el nombre y, detrás, la misma maqueta traza su plano y se levanta sin pausa; se salta con un toque o Escape
- [x] Al escoger un ambiente, queda solo ese en 3D (Jacobo, 2026-12-19)
- [x] Menos azul, más contraste: escenario con luz y cuadrícula; antes y después en papel marfil con parejas numeradas; pie azul (Jacobo, 2026-12-19)
- Ajustes sugeridos por el otro Claude (Jacobo los pasó el 2026-12-19; saltar lo ya hecho):
  - [x] Al acercar la cámara a un ambiente, no queda debajo del título ni de los botones: ya lo hacía `encuadre()`; además el ambiente queda solo y, en el celular, los botones se esconden con la hoja abierta (2026-12-19)
  - [x] Antes y después de la cocina: campana y horno en el mismo lugar en las dos (antes a escala 1,6; 2026-12-19)
  - [x] Antes y después del baño: el lavamanos hexagonal en el mismo lugar en las dos (el después también se recorta: `recorteDespues`; 2026-12-19)
  - [ ] Portada corta arriba: comedor-2.png a lo ancho con el título encima; al bajar, el plano que se levanta; en el celular el plano sigue visible en la primera pantalla (choca con la introducción escogida: decidir con Jacobo si va una, otra o las dos)
  - [x] Revisado a 390×844 (panel, deslizador, botones, pantalla completa): se quitaron los números sueltos de la hoja y los botones que se asomaban (2026-12-19)
- [x] Rondas de autocrítica toda la noche: errores, pruebas de usuario en celular y PC, estándar de Antesala (Jacobo, 2026-12-19; hechas 00:30–05:30, detalle en la bitácora)
  - [ ] Pasillo en celular: la red de líneas se ve como rayones largos (pocos paneles); revisar
  - [ ] Portada nueva: cuadro 4 (detrás de cada puerta, la demo en vivo) y la recepción completa
  - [ ] Portada nueva: llegada vertical para celular y que termine frente a la puerta (Higgsfield, preguntar antes de gastar)
  - [x] ~~El video de la portada va a R2~~: ya no hay video en la portada (D-124)
  - [ ] Producir: video de llegada vertical y que termine frente a la puerta; el vestíbulo; videos cortos de cada demo
  - [ ] Detrás de cada puerta (demo en vivo por sector) y la recepción; modo ligero; inglés
- [ ] **Portada de Antesala: introducción animada, relativamente cinematográfica, que presente el producto en general** (Jacobo, 2026-12-10: "algo animado así relativamente cinematográfico, pero que dé una introducción más acorde a la generalidad del producto"). Proponer con capturas antes de subir

Cénit:
- [x] La foto realista de noche (con el parque) como foto principal debajo de la portada (`proyecto.json` → `cover`)
- [ ] Edificios más fieles a esa foto (fachada, entorno, interiores) con renders en Kaggle

## Envío a 111 personas (2026-12-10)

Lo de Claude (noche del 09 al 10; detalle en la bitácora):
- [x] Precios por nicho: salón desde $1.000.000 con 3 montajes, inmobiliarias y agentes desde $250.000, 360° en sitio a $150.000 (D-112)
- [x] Vista previa al compartir (Open Graph) en la portada y las demos (`pipeline/og.mjs`, `lib/og.ts`)
- [x] Contar visitas con Vercel Web Analytics (script en el layout raíz)
- [x] Revisión a 390 px de la portada y las demos en vivo (2026-12-10: solo Frailejón tenía recuadros de "imagen en preparación"; arreglado)
- [x] La Pradera: página `/l/pradera` con identidad propia (D-113)
- [x] La Pradera: foto aérea en Blender (render final 1800×1200, retoque y recortes en `pipeline/lotes/recortes.mjs`)
- [x] La Pradera rehecha con las 7 reglas del orquestador (D-114): entrada aérea que se acerca, mapa a pantalla completa con pellizco y arrastre, ficha con foto de la vista y WhatsApp, filtros que apagan los demás lotes, lista detrás de "Ver lista", amenidades con foto
- [x] La Pradera: fotos de las 4 vistas a la altura de los ojos (`lotes.py -- vistas` y `pipeline/lotes/vistas.mjs`)
- [x] La Pradera en inglés: `/en/l/pradera`, con selector ES · EN (tabla en `content/hotels/pradera/i18n/en.json`)
- [x] La Pradera: letra y ficha propias (Fraunces, Hanken Grotesk, DM Mono; plano del lote con medidas y vía; botones rectangulares)
- [x] La Pradera en el celular: el mapa cubre la pantalla, arrastrar vertical baja la página, al escoger un lote el mapa se acerca y la ficha ocupa ~60 %
- [x] La Pradera sin mapa: todos los lotes en tarjetas y las vistas en grande (o en 360° si existen, `views[].pano`)
- [x] La Pradera "desde arriba": renders cenitales `lotes.py -- arriba-v` y `arriba-h` (~20 min y ~12 min)
- [x] La Pradera: 360° de cada vista (`PANO=1 lotes.py -- vistas`, 2048×1024, ~25 min las 4)
- [x] La Pradera: "la zona" con la imagen satelital de Mapbox (estática, cerca/región, lugares con minutos en carro; D-115)
- [x] La Pradera: aéreo fotorrealista con IA (Nano Banana Pro, 2 créditos), revisado contra los lotes
- [x] (revisado el 2026-12-10 en la noche: la página publicada ya carga la imagen de Mapbox; falta solo restringir el token por URL) Jacobo: poner `NEXT_PUBLIC_MAPBOX_TOKEN` en Vercel (Settings → Environment Variables) y volver a desplegar; restringir el token por URL en Mapbox
- [x] Probar Kaggle (GPU T4 gratis, ~30 h/semana): token en ~/.kaggle/access_token, dataset privado jacobolopez34/antesala-pradera y kernel antesala-render-prueba. Funcionó: aéreo 1800 px en ~10 min y 360° 4096 px en ~2 min (salida en `.tmp/trabajo/kaggle/salida/`). Más real necesita mejores assets en la escena, no más GPU
- [ ] Kaggle en serio: una sola corrida grande con todo (la sesión no se alarga; cada envío vuelve a la cola)
- [x] Portada: el 360° y una foto lado a lado; el que tiene el mouse encima se abre (antes eran el 360° y cuatro fotos)
- [x] Cénit: rehornear las plantas con el sol alto (`pipeline/realista/noche_cenit.sh`), después de La Pradera
- [x] Frailejón con diseño propio: tema "atardecer" (D-113)

Lo de Jacobo:
- [x] Activar Analytics en Vercel (2026-12-10)
- [ ] Pasar Vercel de Hobby a Pro cuando haya pagos (Jacobo, 2026-12-10: por ahora no hay cobros en la página)
- [ ] Confirmar los precios de D-112 (y si el inmueble suelto va sin mensualidad)
- [ ] Probar la portada y las demos en su celular antes de mandar el enlace
- [ ] (Opcional) un enlace con `?de=<nombre>` por persona, para ver en Analytics quién entró

## Bloque 0 — Preparación (Jacobo)

- [x] Crear el repo en GitHub (privado) y subir `CLAUDE.md`, `docs/` y `prompts/`
- [ ] Conectar el MCP de 21st.dev en Claude Code (para traer Unlumen UI y SmoothUI)
- [x] Elegir el nombre del servicio: **Antesala**
- [ ] Verificar Antesala en la SIC (clases 42 y 35), los dominios (.co / .com) y el usuario en Instagram
- [ ] Confirmar el nombre y la marca del hotel ficticio (provisional: Niebla Alta)
- [x] Elegir el acento de color de la demo: bronce `#7D5F3B` (D-014)

## Bloque 1 — Base

- [x] Crear el proyecto Next.js + TypeScript estricto + Tailwind v4 + shadcn/ui (pnpm)
- [x] Configurar ESLint, los scripts (`dev`, `build`, `lint`, `typecheck`, `shots`) y Playwright
- [x] `lib/types.ts` con el modelo de `ARQUITECTURA.md` §4
- [x] `lib/content.ts`: loader por slug + validación zod + chequeo de que los ids coincidan con los SVG
- [x] `content/hotels/niebla-alta/hotel.json` completo (6 pisos, 3 categorías, 3 unidades, 3–5 espacios cada una)
- [x] `tokens.json` y su paso a variables CSS
- [x] 3 planos SVG con la convención de `CONTENIDO.md` §4 y medidas realistas
- [x] Layout `h/[hotel]` con DemoBanner, BookingBar y el pie "con tecnología de Antesala"
- [x] Modo lista: entrada → pisos → unidad → espacio
- [x] `PlanSvg`: plano 2D con hover y clic por espacio
- [x] Galería con placeholders y FidelityBadge
- [x] `lib/whatsapp.ts` + botón con mensaje prellenado
- [x] Capturas a 390 y 1440 px de todas las rutas; revisarlas
- [x] Recalibrar el estimado del plan en la bitácora
- [x] `pnpm budget` (JS inicial vs. presupuesto) y chequeo de imágenes rotas en `pnpm shots`
- [x] Generador de placeholders `pipeline/placeholders.mjs`
- [ ] Probar el recorrido en un celular real (iPhone y Android) — pendiente de Jacobo
- [x] ~~Revisar con Jacobo si se suman unidades en los pisos 3 y 5~~ resuelto: las 21 habitaciones son unidades (D-047)

## Bloque 2 — Escena exterior

- [x] Canvas persistente en el layout, con carga diferida y `lib/capabilities.ts`
- [x] Edificio procedural desde `site.building`, con un grupo por piso
- [x] Material de maqueta, luz, cielo y oclusión ambiental (N8AO y sombras solo en calidad alta)
- [x] `CameraRig` con GSAP, sincronizado con la ruta
- [x] Selector de piso: resaltado, separación del piso y panel de unidades
- [x] Hotspots de zonas comunes (lobby, cowork, terraza)
- [x] `PerformanceMonitor` y niveles de calidad
- [x] Unidades 301 y 502 para que cada piso tenga contenido (D-019)
- [x] Capturas 3D en `tests/shots-3d.spec.ts` (D-024)
- [ ] Prueba en un celular real; anotar los FPS en la bitácora — pendiente de Jacobo (probar también `?calidad=alto`)
- [ ] **Decisión:** ¿el edificio se ve premium? Registrarlo en `DECISIONES.md` — pendiente de Jacobo tras verlo en el celular (mi evaluación está en la bitácora)
- [x] Preguntar antes del 3D en equipos justos; la calidad nunca baja a lista sola (D-025)
- [x] Cámara a las fachadas: vuelo de entrada y selector de fachada (D-027)
- [x] Realismo v1: escena de día, fachada de ladrillo con ventanas reales, calles, árboles, vecinos y cerros (D-026)
- [x] Prefetch del chunk 3D desde la entrada (precarga en ocio, D-029)
- [x] Realismo v2: HDRI y texturas PBR CC0 (Poly Haven), balcones en las suites, faroles, entrada de hotel con letrero (D-031, D-032)
- [x] Render en dos capas: fondo congelado con desenfoque en movimiento y edificio en vivo (D-028)
- [x] Carga escalonada: precarga en tiempo ocioso, texturas reales progresivas y noche en poscarga (D-029)
- [x] Ventanas con cuarto en paralaje y cortinas; luces por unidad con hover y chips de fachada (D-030)
- [x] Día y noche, por defecto según la hora del dispositivo (D-031)
- [x] Vista desde la ventana de cada unidad (D-033)
- [x] `netlify.toml` para desplegar la demo en Netlify
- [ ] Árboles con follaje más natural (copas con textura de hojas) y algún carro quieto en la calle
- [x] Vista desde la ventana en el panel de la unidad
- [x] Planta del piso dentro del cajón (D-041) y en 2D en modo lista
- [x] Miradores 360° en vivo en la terraza (D-042)
- [x] Mostrar las unidades sobre la planta del piso seleccionado (D-041, D-047)

## Bloque 3 — Maqueta de unidad

- [x] `planToMesh`: paredes extruidas con huecos de puertas y ventanas
- [x] Pisos por espacio con resaltado al hacer hover o clic
- [x] Muebles low-poly desde `<g id="furniture">`
- [x] Transición de cámara piso → unidad → espacio (la maqueta aparece dentro del edificio, D-034)
- [x] Probar con las 3 unidades (capturas 3D de las 5 unidades y de un espacio)
- [x] Muebles con algo más de forma (D-044)
- [ ] Prueba en celular real de la maqueta

## Bloque 4 — Detalle de espacio

- [x] Visor 360° (propio, en la misma escena; D-036) con hotspots y navegación entre espacios
- [x] Galería con zoom progresivo (doble toque, rueda, arrastre y botones +/−)
- [x] Ficha del espacio y SpaceChips (panel sobre la escena; plegable en móvil)
- [x] Fundido entre la maqueta y el 360° (la cámara entra al espacio y se abre a 75°)
- [x] Panoramas placeholder con geometría real (`pipeline/panos.mjs`, D-037)
- [x] Recorrido completo; capturas
- [ ] Prueba con 2–3 personas ajenas al proyecto (punto de decisión del bloque 4) — pendiente de Jacobo
- [ ] Giroscopio del celular para mirar alrededor en 360°

## Bloque 5 — Contenido (aplazado hasta el primer cliente, D-040)

- [ ] Escena de Blender con los interiores de las 3 unidades
- [ ] Renders 360° por espacio
- [ ] 3–5 fotos por espacio
- [ ] Scripts `optimize-images`, `tile-pano` y `optimize-glb`
- [ ] Reemplazar los placeholders; verificar los presupuestos de peso

## Bloque 6 — Ganchos de venta

- [x] Comparador de categorías (`/comparar`)
- [x] "Elige tu unidad exacta" con alzado, diferencia de precio y vista (ficha y panel de la unidad)
- [x] WhatsApp prellenado con la unidad, las fechas, noches y huéspedes (hoja de reserva)
- [x] Panel de métricas simuladas (`/panel`), incluida la comisión de OTA ahorrada

## Bloque 7 — Pulido y despliegue

- [x] Entrada de marca (solo CSS, D-043)
- [x] `prefers-reduced-motion` y botón Saltar
- [x] ~~i18n con ES y EN básico~~ aparcado (D-045)
- [x] Muebles por piezas, acabados de piso y lobby propio en el piso 1 (D-044)
- [x] Tarjeta de zona común que se abre hacia abajo si el punto está arriba (terraza)
- [x] Lighthouse contra Netlify (accesibilidad 100, buenas prácticas 100; rendimiento 56-73)
- [ ] Pruebas en un Android de gama media y un iPhone
- [x] Retroalimentación de las primeras personas: luz de la planta, maqueta abierta, zoom, fondo de la unidad, guía, todas las habitaciones, recorrido amoblado (D-046 a D-049)
- [x] Rendimiento móvil: precarga por intención en táctil y plantas en tiempo libre (D-051)
- [x] Estabilidad del 3D en celular: piso que se rompe, fondo negro, colores, trabas (D-051)
- [ ] Volver a medir Lighthouse con la precarga por intención
- [x] Fotos de galería generadas desde la escena 3D: primera foto de cada espacio, fachada y piso (D-053)
- [x] Página de Antesala y portada del hotel como sitio web completo (D-053)
- [ ] Más ángulos por espacio con `pnpm renders` para reemplazar las fotos 2 a 4 de muestra
- [ ] Despliegue en Vercel; assets en R2 si hace falta
- [x] Revisar todos los criterios de `PRODUCTO.md` (bitácora 2026-11-07)

## Bloque 8 — Salida a vender

- [x] Guion de demo de 3 minutos (`docs/VENTA.md`)
- [x] Verificar en la web que los prospectos no tengan ya un tour 360° (confirmar en persona)
- [x] Mensajes de primer contacto para Monir y Nico (KingDome aparcado)
- [x] Sección de dominios, hosting y transferencia (`docs/ENTREGA.md`)
- [ ] Copiar `docs/ENTREGA.md` al documento maestro (artifact del plan)
- [x] Guion, gancho y mensaje para constructoras (`docs/VENTA.md`, D-060)
- [ ] Confirmar por teléfono a Monir y Nico (siguen operando igual, sin tour 360°)
- [ ] Lista de 5 constructoras con proyectos sobre planos en Bogotá y primer mensaje
- [ ] Pasar Vercel a Pro antes de la primera factura (Hobby no permite uso comercial)
- [ ] Definir precio de la mensualidad y tope de transferencia; revisión legal del contrato
- [x] Página web como servicio para quien no la tiene; MamutHerd S.A.S. en la página de Antesala y en los docs (D-061)
- [ ] Precio de la página web sola (por debajo del piloto con 3D)

## Bloque 9 — Modo renders (D-060, aprobado 2026-11-12, D-065)

- [x] Portada con imagen (render o foto) y puntos tocables (torres, zonas): `site.cover`; Niebla Alta con terraza, suites y lobby
- [x] Video de transición al tocar un punto (con alternativa sin video y respetando movimiento reducido)
- [x] Planta del piso con las unidades en verde o terracota según disponibilidad, con leyenda (sobre el plano vectorial; una imagen de render puede ir debajo después)
- [x] Unir con lo que existe: los puntos llevan al piso y a la unidad; la planta usa el mismo plano y la oferta (noche, mes o venta)
- [ ] Contenido fotográfico propio para Niebla Alta (las fotos de Higgsfield actuales son de la página de Antesala) y para Akuare (solo interiores ilustrativos, nunca la fachada real); requiere conectar Higgsfield
- [x] Plan del modo Premium: `docs/PLAN-PREMIUM.md` (inventario, prompts, dónde queda cada archivo, orden)
- [x] Higgsfield conectado (cuenta Prodigia, Ultra). Prueba `402-sala` hecha y guardada en `media/premium/` (el MCP cobra créditos; el lote va por la web)
- [x] Kit para la web de Higgsfield: 29 referencias y prompts en `.tmp/kit-premium/` (lista en `docs/identidad/premium-kit.json`)
- [x] Jacobo generó el kit (29 imágenes, tabla en `docs/identidad/premium-finales.md`)
- [x] Fotos traídas, pasadas a WebP y registradas como primera foto de cada espacio (D-071)
- [x] Fotos que se pueden mirar (arrastrar o inclinar el celular), sin ser 360°
- [x] Medios marcados por nivel (`tier: "premium"`, D-072)
- [x] Piso abierto: las habitaciones reciben clics otra vez; luz cálida solo sobre la habitación bajo el mouse; enlace a Antesala sobre la escena
- [x] Fuera "Así se entra" de la página de Antesala (D-073)
- [ ] **3D realista con luz horneada en Blender (D-074, `docs/PLAN-REALISTA.md`)**: instalar Blender en D: y el MCP `/use-blender`; prueba con la Suite 402 y un 360° fotográfico
- [x] Blender 5.2.4 en D:; texturas y modelos CC0 de Poly Haven; `amoblar.py` (muebles modernos, cortinas, cuadros, sin caras coplanares); horneado y GLB con Draco
- [x] Maqueta realista en el visor (`Unit.realista`), con los pisos para el mouse y el velo cálido
- [x] Lote de las unidades tipo de Niebla Alta (402, 201 y 601) con `pipeline/realista/lote.py`
- [x] Selector "Ver como: Esencial · Inmersivo · Premium" (D-075) y "Ver ejemplo" por nivel en los precios
- [x] Fachada realista de Niebla Alta horneada por piso (ventanas encendidas y pisos que se abren intactos)
- [ ] Akuare: unidades y fachada realistas (cancelado esta noche a pedido de Jacobo)
- [ ] Horneado nocturno propio de la fachada (hoy, el de día oscurecido)
- [x] Esquinas negras de los muros en la maqueta realista
- [x] Zonas más oscuras que en el render (curva de tono del visor sobre lo horneado)
- [x] 360° en vivo: la cámara en el punto más despejado del cuarto (el dormitorio en L del 601 la dejaba entre muros)
- [x] Planta del piso abierto horneada en Premium (`Level.realista`, `lote_plantas.py`): piso 1, tipo 2–5 y piso 6
- [x] Del piso a la habitación sin cortes: la planta se desvanece al ritmo del edificio y la horneada entra directo (precargada)
- [ ] Akuare: plantas de piso horneadas (cuando se retome Akuare)
- [x] Coherencia fachada ↔ plano (D-077): 402, penthouse, estudio de esquina y planta tipo corregidos y horneados otra vez; validación en el build
- [ ] Akuare: alcobas 2 y 3 del apartamento de tres alcobas sin ventana
- [x] Sin bordes negros al abrir un piso, color libre/ocupada al pasar el mouse y dos toques en celular
- [x] Portada del hotel como web de hotel real (D-078) y botón de reservar sobrio
- [x] Página de Antesala: tema oscuro, maqueta en el paso 3, calculadora simple, Premium "hiperrealista" (D-079)
- [x] Intro del hotel y suelo de la calle (D-080)
- [x] Entorno apagado en Premium (vecinos sin color para que mande el edificio)
- [ ] Más decoración en la maqueta realista (cojines, objetos, cocina y baño más detallados)
- [ ] Videos de entrada (desde las fotos aprobadas), en la web de Higgsfield
- [ ] Modo Premium con Higgsfield (cuenta Prodigia, MCP en `.mcp.json`): Niebla Alta en los tres niveles con selector "Ver como: Esencial · Inmersivo · Premium"; renders del propio 3D pasados por Higgsfield y videos de entrada desde esas imágenes
- [ ] Modo Premium para Akuare: fachada desde el render del 3D (catastro) con fotos propias de Jacobo desde la calle como referencia (no Google Maps ni Street View: sus términos lo prohíben); interiores ilustrativos
- [ ] Jacobo: tomar fotos de la fachada de Akuare desde la calle (de día, de frente y en diagonal) para usarlas de referencia
- [ ] Assets pesados en R2 (videos y 360° en alta)
- [ ] Demo de constructora con contenido ilustrativo: render propio pasado por IA para acabado fotográfico y video de vuelo generado desde una imagen (etiqueta "ilustrativa"; revisar la licencia comercial de la herramienta)

## Aparcado (no construir sin que Jacobo lo pida)

- [x] **Variante glamping** (D-083): demo *Frailejón*, 4 refugios en el páramo de Guasca, con escena propia (bajada desde el cielo, letreros delgados, valle y vista aérea, día y noche, entrada al refugio)
- [x] Fotos del glamping desde la escena (`pnpm renders -g frailejon`) y tarjeta en la página de Antesala con el mapa real
- [x] Glamping: 3D realista horneado de los 4 refugios (lote.py)
- [x] **Hotel Cénit** (D-085): torre de lujo de 15 pisos y 52 habitaciones, fachada de muro cortina, generada con `gen_cenit.py`
- [ ] Cénit: fotos de la escena, fotos y 360° de Blender, 3D realista de las 4 habitaciones tipo, plantas y fachada (tanda de la noche del 2026-11-15)
- [x] Pisos pegados al costado del edificio (FloorTags), en vez de tocar el piso o de la columna
- [x] Identidad de la web de cada hotel (D-086) y franja de reserva directa
- [x] Demos y Ver ejemplo en otra pestaña
- [x] Fotos y 360° por espacio en Blender (D-084), visor "Mirar en 360°" y más decoración en las maquetas
- [x] Revisar la tanda de la noche: renders de la escena, 3D realista de habitaciones, plantas y fachada de Cénit; fotos y 360° de Niebla 402 y 201 y de Cénit 301 y 302
- [ ] Fotos y 360° que faltan (se cortaron el 2026-11-16 porque Jacobo necesitaba el PC): Cénit 303 y 304, Penthouse 601, los 4 refugios de Frailejón. Comando: `MUESTRAS=32 python pipeline/realista/lote_fotos.py cenit:303 cenit:304 niebla-alta:601 frailejon:encenillo frailejon:laguna frailejon:piedra frailejon:casa`

### Rendimiento y carga (pedido de Jacobo, 2026-11-16: "en el celular va muy lento")

Medido en celular simulado (CPU 4× más lenta, 4G): Cénit Premium tarda 11 s en mostrar la escena, baja 7,3 MB y corre a **2 fps**; Inmersivo, 10 s, 3,8 MB y 51 fps. La causa principal: la fachada realista tiene una textura de luz por piso (15 de 2048 px + 15 de 1024 px ≈ 420 MB de memoria de video).

- [x] Fachada realista en un solo atlas compartido por todos los pisos (`hornear_edificio.py`) y rehornear Cénit y Niebla Alta
- [ ] Texturas comprimidas para la GPU (KTX2/Basis) en vez de WebP: ocupan 4 a 6 veces menos memoria de video
- [x] Cargas por tandas: el cielo de noche solo al pedirlo, cielo de 512 px en celular, las plantas realistas solo al abrir el piso (D-087)
- [x] La calidad no baja durante la carga y se recupera; piso de resolución 1,25 en celular ("se ve pixelado")
- [ ] Medir con `pnpm perf` Cénit y Niebla Premium con las fachadas en atlas y anotarlo en `docs/CARGA.md` §1
- [ ] Pedir permiso a Jacobo para instalar KTX-Software (`toktx`) y pasar las texturas a KTX2
- [ ] Cambiar entre Inmersivo y Premium sin trabarse: precargar lo de Premium en segundo plano y cambiar cuando ya esté listo
- [x] Quitar el botón "Entrar" del telón de carga (dejaba ver la escena a medio cargar)
- [x] Subir la sensibilidad al girar (maqueta y 360°)
- [x] Dos puntos de 360° en los espacios largos (la habitación de Cénit incluye el pasillo: el 360° de hoy muestra la puerta y no la cama)
- [x] Investigar cómo cargan D5 Render, Matterport y otros visores profesionales, y escribir `docs/CARGA.md` (qué se carga y cuándo, presupuestos por nivel y por dispositivo)
- [x] Escribir `docs/RENDER.md`: plan paso a paso para el render hiperrealista en el PC prestado (qué, en qué orden, con qué ajustes y cuánto tarda), sin depender de esta conversación

### Primera vista y entorno (pedido de Jacobo, 2026-11-16)

- [x] **La primera vista es una panorámica del edificio** (hecho el 2026-11-16; revisar en el celular de Jacobo): al llegar, la cámara queda en un ángulo en 3/4 (dos fachadas a la vista, un poco desde arriba), donde el edificio se aprecia completo. Hoy arranca de frente, y en Cénit muy de frente y muy bajo. Revisarlo en los cuatro hoteles y a 390 px
- [ ] **El fondo no parece un lugar real:** hoy se ve como un decorado genérico pegado atrás (bloques iguales, montaña plana). Hay que hacer que el barrio se sienta como un sitio:
  - variedad de alturas, colores y retiros en los vecinos;
  - calles con andenes, cruces y árboles que sigan la trama;
  - cerros orientales con relieve y bruma por distancia;
  - un cielo que case con la hora;
  - transición suave del barrio al horizonte, sin un borde visible.

  Sin Google Maps ni fotos reales. Cuidar el presupuesto de rendimiento de arriba: el fondo debe ser barato (instanciado, sin sombras de los lejanos)

### Notas del papá de Jacobo (2026-11-16): sencillo, intuitivo y que jamás se trabe

- [ ] Volver junto a "Reservar" (no respondía: faltaba `pointer-events-auto`), también en celular. Arreglado en el código, sin subir
- [ ] Números de piso dentro de la pantalla en celular. Arreglado en el código, sin subir
- [ ] **Que jamás se trabe el paso de piso a apartamento** (D-089: compilar los shaders antes del vuelo). Medir con `pnpm transicion`; aplicar lo mismo a abrir un piso y a entrar a un espacio
- [ ] Letreros por apartamento con dos toques (`UnitTags.tsx`). Hecho, falta verlo en el celular
- [ ] Panel del espacio más simple (fila de espacios arriba; "Fotos y detalles"). Hecho, falta verlo en el celular
- [ ] **Rediseño de la página de Antesala:** estética propia (bordes, botones, fuentes), que no se vea genérica ni hecha con IA
- [ ] Menos botones en general: revisar cada pantalla de la demo y quitar lo que no hace falta
- [ ] La sombra de la sala a veces falla (preguntar a Jacobo en qué modo y desde dónde)
### Notas de Jacobo recorriendo Niebla Alta (2026-11-24), en orden: primero el edificio, la página del hotel al final

- [x] **La guía "Así se recorre el hotel" es gigante** — hecho el 2026-11-25: ahora es la misma píldora pequeña de las otras ayudas ("Toca el número de un piso para abrirlo"). Antes: tapaba la escena al entrar
- [ ] **Quitar el aviso "Hotel ficticio" de la franja de arriba dentro del 3D:** ya se sabe que es una demo; sobra
- [ ] **Puntos naranja de las zonas comunes sobre el edificio** (terraza, lobby…) molestan a la vista. Mejor: que esa información aparezca al abrir el piso donde está (el lobby en el piso 1) y que **la terraza sea el último piso** en la lista de pisos
- [x] **Abrir un piso: dejar en pantalla solo ese piso** — hecho el 2026-11-26 en el modo libre: el piso sobre el fondo de estudio (sin ciudad, sin los demás pisos ni la cubierta), con "Cambiar de piso" en su panel (lista de pisos) además de las flechas. Antes: abrir un piso cargaba lento y el fondo se veía desagradable
- [ ] **En el piso 1, los letreros de Lobby y Cowork con esos colores se ven feos.** Rediseñar el estilo de los letreros de lugares comunes
- [ ] Esencial / Inmersivo / Premium: las fotos y los 360° todavía no tienen el tiempo de trabajo que merecen (revisar con calma)
- [ ] **La página de Niebla Alta (portada del hotel) se ve muy mal: rediseñarla.** Va al final, después de lo del edificio

- [x] **Traducción (ES / EN y más)** — hecho el 2026-11-25 en inglés (D-094); otros idiomas cuando haga falta. Antes: (Jacobo, 2026-11-24: un amigo de Nueva Zelanda quiere mostrarlo a amigos de otros idiomas). Hoy ya sirve el traductor del navegador (casi todo es texto HTML). Bien hecho:
  - diccionario por idioma para la interfaz (unos 60 componentes);
  - textos de cada hotel por idioma dentro de su carpeta (regla 1);
  - selector de idioma y rutas `/en/...`, con el del navegador por defecto.

  Empezar por inglés; preguntar qué otros idiomas. Anotado, sin hacer
- [x] **El botón del recorrido 3D está muy escondido** — hecho: botón grande en la portada del hotel y píldora en el menú. Antes:: es la función estrella y debe verse de primeras (Jacobo, 2026-11-24). Confirmar con Jacobo si es el de la portada del hotel o el de la página de Antesala. Anotado, sin hacer
- [x] **La vista por la ventana** — resuelto el 2026-11-26 (Jacobo): en la demo se ven nubes y ciudad, y basta; con un cliente real, ahí va su 360° fotográfico, que muestra lo que de verdad se ve. Lo de antes: **La vista por la ventana no es real** (Jacobo, 2026-11-23, con captura de la cocina de la Suite 402 en Premium): afuera se ve el barrio del 3D (cajas con ventanas pintadas) y, de cerca, la maqueta horneada se ve borrosa. Propuesta:
  1. en Premium, el 360° muestra la **foto 360° renderizada** (ya existe, hiperrealista) en vez de la maqueta en vivo; la maqueta en vivo queda para Inmersivo;
  2. volver a renderizar los 360° y las fotos con una **ciudad creíble por la ventana**: cielo y ciudad lejana fotográficos de Poly Haven (CC0, desenfocados) y, cerca, el barrio del 3D con más detalle, para que cuadre con lo de afuera (regla 9).

  Son horas de render: una noche aquí o el PC del amigo. Anotado, sin hacer
- [x] **Números de piso al costado del edificio (FloorTags)** — hecho el 2026-11-27: una sola columna alineada; ya se escondían al girar. Antes: no se mueven parejo. Cada piso busca por su cuenta la esquina más a la derecha, así que con perspectiva quedan corridos unos de otros y las líneas finas se ven sueltas. Deberían ir en una sola columna alineada. Además, **mientras la persona gira la cámara deberían desvanecerse y volver al detenerse**, como los letreros de las unidades (Jacobo, 2026-11-23, con captura de Niebla Alta de noche). Anotado, sin hacer
- [x] **Giro entre fachadas más rápido** (Jacobo, 2026-11-25: "fluido pero rápido") — hecho: de 2,6 s fijos a 1,2 s por cuarto de vuelta (1,6 s media vuelta), curva `power2.inOut`
- [x] **Encabezado del hotel oscuro** (Jacobo, 2026-11-25: "se vería mejor oscuro en vez de ese blanco") — hecho: el encabezado sólido de la página del hotel, la lista y la vista guiada va en tinta con textos claros; sobre la foto de la portada sigue transparente
- [x] **Noche en Premium** — hecho el 2026-11-27: la fachada y la cubierta horneadas traen el sol de día pintado; de noche se dibujan las de código (sin sol) y de día vuelven las horneadas. Falta recapturar las tomas de noche de la vista guiada (se tomaron con la horneada). Antes: cuando la demo carga de noche (la hora se toma sola), las sombras de las ventanas se ven mal. Revisar las sombras y la luz de las ventanas con la fachada horneada de noche (Jacobo, 2026-11-16)

### Vista guiada (D-095, pedido de Jacobo, 2026-11-25: "con lo que tengamos… cuida las perspectivas")

- [x] Captura desde nuestro 3D (`pipeline/guiada.spec.ts`): video de llegada, torre con contornos de pisos, una planta por piso, en horizontal y vertical
- [x] Página `/h/<slug>/guiada` (y `/en`): llegada → pisos → solo el piso (entra girando) → unidad (plano, fotos, 360°), con el estado en la URL y la barra de reserva siguiendo lo que se ve
- [x] Botón "Vista guiada" en la portada del hotel (solo si hay manifest)
- [ ] Jacobo la prueba en su celular y dice qué ajustar (tiempos, giro de la planta, tamaño de las etiquetas)
- [x] Llevarla a Niebla Alta (2026-11-26)
- [x] Un solo botón "Recorrido 3D" que pregunta guiado o libre, y selector entre modos en el mismo lugar (D-097)
- [x] Idioma al instante en los recorridos (D-098)
- [x] Ciudad más real y en segundo plano; vecino sobre la base de Cénit
- [x] Números de piso que se esconden al girar
- [x] Documento del agente productor (`docs/PRODUCCION.md`, `.claude/agents/productor.md`)
- [x] **Al cargar la vista guiada, primero aparece desde una perspectiva y después salta a la normal** — hecho el 2026-11-27: la torre quieta no se ve hasta que el video arranca, y todo entra con un fundido. (Jacobo, 2026-11-26). Revisar el primer cuadro: si es la torre quieta antes de que arranque el video (cuyo primer cuadro es desde la calle), o un encuadre calculado antes de medir la pantalla. Debería arrancar directo con el video (o con un fundido desde el fondo). Anotado, sin hacer
- [x] **Planta en 3D opcional en la vista guiada** — hecho el 2026-11-27: botón "3D" en el piso; 16 ángulos por planta (pipeline `GIRO=1 … -g giro`), se gira al arrastrar; por defecto la 2D. Antes: la planta del piso en la vista guiada es una imagen (2D): al arrastrarla se inclina como una tarjeta, no gira como un objeto 3D (Jacobo, 2026-11-26). Propuesta: capturar cada planta desde ~24 ángulos alrededor y cambiar la foto al arrastrar (giro de producto, sigue liviano y sin 3D en vivo); los contornos se proyectan por ángulo. Alternativa más pesada: cargar el 3D real solo de ese piso. Anotado, sin hacer
- [x] **Niebla Alta de noche se ve muy oscura** (hecho el 2026-11-26: resplandor tenue en las libres, bañadores más altos, fachada horneada menos oscura; falta recapturar la vista guiada de noche): el edificio casi no se ve** (Jacobo, 2026-11-26). Iluminación arquitectónica que un hotel real sí tiene: bañadores de luz cálida en la fachada (de abajo hacia arriba, como los de Cénit), la marquesina y el letrero encendidos, faroles en el andén, más ventanas encendidas y la terraza con luces colgantes. Que se vea nocturno pero elegante, y que sea aplicable a un hotel real (rodada en `site.building.style`, no por hotel en el código). Afecta al 3D y a la vista guiada de noche (recapturar). Anotado, sin hacer
- [ ] **Mano que enseña el gesto, en los dos modos** (Jacobo, 2026-11-26: "que salga un dedito que diga toca aquí o mueve, porque quien lo usa por primera vez no entiende"). Una vez por visita, se va al primer toque o a los pocos segundos:
  - modo libre: en el edificio, una mano que arrastra ("Arrastra para girar"); en el piso y la unidad, una que toca; en el espacio, una que arrastra (va con las píldoras de `TourGuide`);
  - modo guiado: en la torre, una mano que toca un piso; en la planta, una que arrastra y toca una habitación.
  
  El componente ya está escrito (`components/motion/GestureHint.tsx`, con `claimGesture` para una vez por sesión); falta montarlo. Anotado, sin hacer
- [x] **En el celular, avisar que hay más abajo** — hecho el 2026-11-27 (`ScrollHint` en la ficha de la unidad del libre y del guiado). (Jacobo, 2026-11-26): al abrir una habitación, la ficha (información, plano, fotos, 360°) sigue hacia abajo y nada lo indica. A la derecha, una flechita que sube y baja con "Desliza", que se va al empezar a bajar o si no hay más. En la ficha del modo guiado y en las del modo libre. Anotado, sin hacer
- [x] **Cambiar de espacio dentro del 360° del modo guiado** — hecho el 2026-11-27: botones abajo en el visor 360°. (Jacobo, 2026-11-26): con el 360° abierto, botones para pasar a los otros espacios de la habitación (habitación, baño, vestier…) sin cerrarlo. Anotado, sin hacer
- [x] **Entrar y salir del 360° es un corte seco** — hecho el 2026-11-27: fundido con acercamiento al entrar y al revés al salir. (Jacobo, 2026-11-26): hacerlo fluido, por ejemplo con un fundido y un acercamiento desde la foto o el botón hacia el panorama, y al salir, al revés. En los dos modos (`PanoButton` / `PanoViewer`). Anotado, sin hacer
- [x] **Darle lógica al entorno del hotel** (hecho el 2026-11-26: plazoleta y jardines de retiro en la manzana del hotel, patios verdes; falta recapturar las vistas guiadas): por qué tiene cuatro fachadas** (Jacobo, 2026-11-26: "no tiene edificios cerca, podríamos agregar un parque o algo a los lados que le dé más sentido"). Una torre con ventanas por los cuatro lados es un edificio **aislado**, como exige la norma de Bogotá para torres (retiros). Hoy, al despejar la manzana, quedó tierra pelada. Propuesta, genérica en `Barrio.tsx` (sirve para cualquier hotel):
  - al frente, una plazoleta de acceso (adoquín, materas, árboles grandes, bancas) y una bahía para dejar pasajeros frente a la marquesina;
  - a los lados, jardines de retiro con césped, árboles y senderos;
  - atrás, la entrada al parqueadero y los vecinos más bajos en la otra mitad de la manzana.
  
  Después, recapturar las vistas guiadas. Anotado, sin hacer
- [ ] **Que entrar al 3D sea un "wow" con solo ver el edificio** (Jacobo, 2026-11-26: "tal vez sea innecesario el fondo así; lo que busco es que apenas entres, solo ver el edificio ya sea WOW"). Pensar un fondo que no compita: el edificio como pieza de exhibición (su manzana con plazoleta y jardines, y la ciudad apenas sugerida en la bruma o en volúmenes claros sin ventanas), con mejor luz de llegada. Va junto con el entorno con lógica y Niebla Alta de noche. Anotado, sin hacer
- [x] **Reservar en el modo libre solo con una habitación abierta** — hecho el 2026-11-27 (D-096 ampliada: la barra se queda con la flecha de volver; solo se va el botón)., como en el guiado (D-096). Jacobo (2026-11-26): "el botón de reservar sigue allí". Es otra excepción a la regla 4: confirmar con Jacobo si aplica a todo el modo libre (edificio y piso) y registrarla en DECISIONES. Anotado, sin hacer
- [x] **Al pasar el mouse o tocar un piso, que se enciendan sus ventanas** — hecho el 2026-11-27 (las ventanas de las unidades del piso). (Jacobo, 2026-11-26): en vez de (o además de) la franja de color, las ventanas de ese piso se prenden con luz cálida, de día y de noche, como un edificio real. Anotado, sin hacer
- [x] **Mano que enseña el gesto, en los dos modos** — hecho el 2026-11-26 (`GestureHint` en `TourGuide` y en la vista guiada)
- [x] **Franja de Antesala y "Esencial · Inmersivo · Premium" plegable** — hecho el 2026-11-26: plegada por defecto en una tira de 24 px ("Demo · hotel ficticio ▾" + idioma). (Jacobo, 2026-11-26): oculta arriba, con una cintica para bajarla; también en la página del hotel. El selector de idioma no depende de esa franja (va aparte). Ojo con la regla 7: el aviso de hotel ficticio tiene que seguir visible (en la cinta plegada o en el pie). Anotado, sin hacer
- [x] **Portada Noche de Niebla Alta, ajustes** — hecho el 2026-11-26: botón oscuro con borde dorado, sin "Imagen ilustrativa", encabezado en la consulta, párrafo en letra de texto y grises más claros. Queda pendiente recortar texto. (Jacobo, 2026-11-26):
  - el botón dorado "Recorrer el edificio en 3D" compite con las luces del edificio: buscar un botón que no pelee con la foto;
  - quitar "Imagen ilustrativa" de la portada (el aviso ya está en la franja y en el pie);
  - la consulta de disponibilidad no tiene encabezado y no se entiende: ponerle uno;
  - mucho texto: recortar (hecho el 2026-11-27: en el tema noche, sin la lista de detalles por tipo, 3 lugares cercanos y sin la lista de políticas);
  - el párrafo bajo "Chapinero Alto" (letra de títulos, muy fina) no se lee sobre el negro; en general, la letra es un poco fina para un fondo tan oscuro: más peso o más contraste.

  Anotado, sin hacer
- [x] **Luz y sombras al pasar del guiado al libre** — hecho el 2026-11-26: los dos modos comparten el día/noche (estado del recorrido). En la prueba, la sombra de los pisos 4 y 5 salió bien; si vuelve a fallar, anotar cómo se llegó. (Jacobo, 2026-11-26): si en el guiado se cambia a día y luego se entra al modo libre, el libre vuelve a la hora real (no respeta el día/noche elegido) y la sombra del edificio sale mal, sobre todo en los pisos 4 y 5. Llevar el día/noche elegido de un modo al otro y revisar la sombra. Anotado, sin hacer
- [x] **Estilo de la web de Cénit** — hecho el 2026-11-27, para aprobar: tema "bruma" (la foto se funde en bruma clara, nombre en tinta, botón oscuro, colores grafito y champaña) y la torre en alzado con las 52 habitaciones tocables (`ElevationPicker`). Antes: (Jacobo, 2026-11-27): revisar más adelante. Su idea: mezclar A Niebla con C Plano, con colores y aire de lujo, elegante y premium. D Postal, E Vitrina y F Diario no van con un hotel como Cénit (quedan en el catálogo para otros tipos de lugar). Anotado, sin hacer
- [x] **La noche de la vista guiada se ve mal** — hecho el 2026-11-27: recapturada con la fachada sin sol y las ventanas hasta el último piso. (Jacobo, 2026-11-27, Niebla y Cénit): esas tomas se capturaron antes del arreglo de la noche en Premium (fachada y cubierta con el sol de día pintado: rayas diagonales en el ladrillo, cubierta blanca). Recapturar solo la noche: `MOMENTO=noche HOTEL=<slug> … guiada.spec` (después de `pnpm build`). Anotado, sin hacer
- [x] **Cénit en el libre: del piso 9 para arriba las ventanas no se encienden** — hecho el 2026-11-27: límite de 64 unidades, empaquetado de a 4 por vec4. (Jacobo, 2026-11-27). Causa encontrada: `MAX_UNITS = 24` en `components/scene/windows.ts`; Cénit tiene 52 unidades y las que pasan del puesto 24 no reciben luz (ni de ocupada ni al pasar el mouse). Subir el límite (p. ej. 64; son uniformes del sombreador) o pasar la luz por unidad a una textura de datos. Anotado, sin hacer
- [x] **Todas las ventanas muestran el mismo interior** — hecho el 2026-11-27: tono de luz por ventana (y algún televisor), interior volteado en la mitad, lámpara en otro lugar, cortinas más o menos cerradas. (Jacobo, 2026-11-27): el interior que se ve por la ventana sale de un atlas de solo 4 dibujos, y de noche con la luz cálida se ven iguales. Más variedad: más celdas en el atlas, tono y brillo distintos por ventana, cortinas más o menos cerradas, alguna lámpara. Anotado, sin hacer
- [ ] **Paquete "solo habitaciones en 3D"** (idea de Jacobo, 2026-11-29): para el hotel que no quiere el edificio en 3D, solo la maqueta de cada habitación, que se gira y se recorre. Ya existe (`UnitModel`, maqueta de la unidad): falta una entrada propia sin el edificio (p. ej. en la ficha de la habitación, "Ver en 3D" abre solo esa maqueta) y ponerlo como paquete entre Esencial e Inmersivo. Anotado, sin hacer
- [ ] **Alguien no pudo tocar el 3D de la página de Antesala** (Jacobo, 2026-11-29): falta saber en qué equipo y qué intentó tocar (el edificio de "Recorrido", que se mueve con el scroll y no se toca, o el botón para entrar a la demo). Anotado, por revisar
- [ ] Gimnasio u otro tipo de espacio: pasado a ESTADO como decisión abierta 17 para la conversación de estrategia (Jacobo, 2026-11-26: "que sea solo texto"). decidir con Jacobo la oferta (membresía, clase de prueba) y los muebles nuevos antes de producirlo (`docs/PRODUCCION.md` §0.1)
- [ ] Con renders de Cycles (decisión abierta 16): cambiar las imágenes por las fotorrealistas, el visor queda igual
- [x] Botón también dentro del 3D para pasar de uno a otro — hecho: selector Guiado | Libre en los dos modos (D-097)
- [x] Pantalla completa (sin franja ni encabezado), marca abajo a la izquierda, controles arriba (idioma, día/noche, cerrar), torre ancha (2800 px), brillo por estado en vez de recuadro, planta arrastrable que vuelve sola, reserva solo con habitación abierta (D-096)
- [x] Día y noche: torre y plantas de noche capturadas (2026-11-25)
- [x] **Plantas de la vista guiada con la planta horneada (Premium)** — hecho el 2026-11-26. Había dos fallas: (1) la planta del piso abierto no se volvía a pedir si su carga se reiniciaba (`useLevelPlans`); (2) el GLB se pedía antes de que la escena registrara su renderer y, sin KTX2, no se leía (`gltf.ts`). Las dos afectaban también a los visitantes: a veces veían la planta de código en Premium
- [x] **Tarjeta de Frailejón en la página de Antesala** — descartada la foto con Higgsfield (Jacobo, 2026-11-27); sigue con su mapa. Antes: sigue con el mapa. Hacerle una foto del valle y un refugio con Higgsfield desde su propio 3D (como Niebla Alta, D-070), para que dé ganas de entrar. Pedir el visto bueno de Jacobo antes de generar

### Cénit en el 3D (Jacobo, 2026-11-25, en Vercel)

- [x] **En el modo libre no dejaba tocar el piso 15 de Cénit** — hecho el 2026-11-26. Desde arriba, lo que más se ve del último piso es su cubierta (terraza, pérgola, antepecho), y la cubierta no hacía nada al tocarla. Ahora tocarla (o pasar el mouse) abre y resalta el último piso. La fachada y el número del piso ya funcionaban

- [x] **Paredes de la habitación de Cénit en la maqueta** — hecho el 2026-11-26: no se quitaban las de fachada, todo se cortaba a 1,15 m y la fachada de vidrio parecía desaparecer. Ahora es una casa de muñecas: se quitan los muros del lado de la cámara y los demás quedan completos

### Celular (pedido de Jacobo, 2026-11-16)

- [ ] **Revisar todo el sitio en el celular:** la página se ve cortada y mal diseñada en varios puntos. Recorrer la página de Antesala y las demos a 390 px (y en el celular real de Jacobo), anotar cada problema con captura y arreglarlos uno por uno
- [ ] Glamping: revisar en el celular real de Jacobo (fluidez del valle con la vegetación instanciada)
- [ ] Glamping: domos (techo curvo) cuando haga falta para KingDome; hoy los planos solo admiten muros rectos
- [ ] **Splat "wow" del Penthouse.** Opciones: Marble Pro (~$35 USD/mes, con uso comercial) o Apple SHARP (gratis; la licencia de los pesos no está clara). Desde una sola imagen, el splat solo aguanta movimientos cortos de cámara.
- [ ] Supabase, panel administrativo y dominios por hotel (Fase 1)
- [ ] Analytics reales
- [ ] Paredes con `<path>` en `lib/plan.ts` (hoy solo `<rect>`); hace falta para plantas no ortogonales

## Segundo demo — Edificio Akuare (Suba)

- [x] Edificio y barrio reales desde el catastro y OpenStreetMap (`pnpm catastro`, D-056)
- [x] Oferta por hotel: noche, mes o venta (D-057)
- [x] 37 apartamentos sobre la huella real, modo venta (D-058)
- [x] Primer piso real de Akuare (D-081): sin apartamentos (entrada angosta, local, salón comunal, pasillo y parqueaderos); unidades tipo 201 y 202, 32 apartamentos
- [x] Akuare: 3D realista de las unidades 201 y 202, las plantas del piso 1 y del tipo, y la fachada
- [x] Cambio de nivel de noche (Inmersivo → Premium): el fondo se vuelve a dibujar
- [x] Fachada con primer piso residencial y planta del piso 1 alineada
- [x] Sección "Elige una demo" en la página de Antesala (sección Demos)
- [x] `pnpm renders -g akuare`: 16 fotos ilustrativas (fachada de día y de noche, piso 5, espacios de los tipos 101 y 102), revisadas
- [x] Cubierta plana en Akuare (`style.roof: "plana"`): el edificio real no tiene pérgola
- [x] Registrar D-056 a D-059 en DECISIONES.md
- [x] Llevar el generador de planos de Akuare al repo (`pipeline/gen_akuare.py`)
- [ ] **Prueba de captura real en un apartamento de Akuare** (`docs/PRUEBA-CAPTURA-AKUARE.md`): Jacobo graba fotos, 360° y video para Gaussian Splatting; primero el permiso del dueño o la constructora
- [ ] Procesar el splat de la prueba (Postshot o KIRI → SuperSplat → SOG/SPZ) y medir peso y FPS en el celular
- [ ] **Ultra realista (`docs/RECURSOS-REALISTA.md`):** splat sintético desde Blender (necesita GPU: PC nuevo o alquilada)
- [ ] Script de Blender para el splat sintético (cámaras + exportación COLMAP), probado en baja calidad en el PC actual
- [ ] Megascans (gratis en Fab desde 2026-11-05) en las maquetas: Jacobo crea cuenta de Epic y los agrega a su biblioteca
- [ ] Jacobo: decidir la compra (mejora del T440p, 200 a 300 mil, o ahorrar para un PC con NVIDIA)
- [x] Visor de splat por espacio (Spark, D-082); probado con un splat sintético de prueba
- [ ] Visor de splat: probar con un splat real (la captura de Akuare) en el celular de Jacobo; medir peso y FPS
- [ ] Fotos y 360° reales de la prueba en Akuare con `fidelity: "exacta"`, revisados contra el plano (regla 9)
- [ ] **El piso abierto sigue fallando (reporte de Jacobo, 2026-11-08, en Vercel).** Reproducir en su equipo antes de tocar código. Revisar: profundidad de las fachadas retiradas, pisos atenuados encima de la planta y orden de dibujo de la planta frente a los vidrios.
- [x] Sombras congeladas mientras un piso está abierto (D-064). ~~Propuesta de Jacobo: sin sombras mientras un piso está abierto (no aportan y cuestan). Opción: apagar el mapa de sombras del sol en la etapa de piso, o congelarlo, y volver a encenderlo en la vista del edificio.~~

## Web de Antesala (D-062, D-063)

- [x] Identidad aplicada: logo, colores, tipografías, favicon
- [x] Web desde el boceto: intro, recorrido, así se entra (video), demos, precios, Mamut Herd, preguntas, cotización
- [x] Revisión de Jacobo (2026-11-12): scroll fluido (sin vidrio esmerilado sobre el 3D, el 3D dibuja solo cuando se mueve, el video avanza sin pasar por React); el modelo ya no se reinicia al final del recorrido; barra sólida al bajar; entrada que explica la sección de video; tarjetas de Akuare (alzado con vendidos) y glamping (mapa de terreno)
- [x] Telón de carga del 3D fluido (sin filtros de desenfoque animados) y con la foto de portada detrás
- [x] Maqueta: al elegir un espacio, los demás se hunden y desaparecen (D-066)
- [x] Barra de reserva en la esquina derecha en escritorio; selector de fachada en la izquierda (D-066)
- [x] Animaciones visibles con movimiento reducido del sistema (D-067); video con inercia, mosaico de espacios, plano que cabe, bloom al desplazarse rápido (D-068)
- [x] Demos con el símbolo de Antesala y "volver" en la banda superior; Niebla Alta sin las fotos de Higgsfield (son de la página de Antesala)
- [x] Precios: "Recomendado para empezar" en vez de "Más elegido" (nadie ha comprado todavía)
- [x] Paquetes definidos con Jacobo (D-069): Esencial, Inmersivo y Premium con "Ver ejemplo"; varias sedes a la medida
- [ ] Medir en el celular de Jacobo el scroll de la web y la carga del 3D después de estos cambios
- [x] **Carga lenta en el gimnasio (la planta del piso en la guiada)** — hecho el 2026-11-29: plantas precargadas también en el celular, cristal mientras llegan (2D y 3D), intro más liviana, menos fuentes; `pnpm carga` para medir (ver `docs/CARGA.md`)
- [x] **Habitaciones sin 3D desde la portada** — hecho el 2026-11-30 (D-100): modo ficha y botón "Ver en 3D"
- [x] **Flecha de volver arriba** — hecho el 2026-11-30 (D-100): en el encabezado, junto al nombre; la barra de abajo queda para reservar
- [ ] **La portada de Antesala se ve "corrida" en el navegador de Instagram** (Jacobo, 2026-11-30): no se reproduce simulando Instagram en iPhone ni en Android. Falta un pantallazo y el modelo del celular. Sospecha: letra grande del sistema en Android
- [ ] **"Ver en 3D" desde la ficha**: revisar en un celular real el encuadre de llegada a la habitación (en la captura sin GPU quedó lejos, con los nombres montados)
- [ ] Bajar el tiempo de ejecución del JS en celulares lentos (~4 s con CPU 4×): revisar qué componentes del cliente pueden ser de servidor

### En curso: maqueta de la habitación sola (2026-11-30, sin subir)
- [x] **"Ver en 3D" con solo la habitación** — hecho el 2026-11-30: `RoomViewer` (lienzo propio con solo `UnitModel`, en Premium la horneada) y `PlanOr3d` en la ficha; en el modo ficha suma "Ver en el edificio"
- [ ] **Higgsfield sigue en la cuenta gratis** (5,25 créditos, revisado el 2026-11-30). Jacobo: en VS Code, `/mcp` → higgsfield → cerrar sesión y entrar con la cuenta de Prodigia. Sin eso no se generan la portada de Cénit ni las fotos de abajo

### Revisión antes de vender (2026-11-30, mandada por la conversación de estrategia)
Bloque A, lo que se ve en una reunión:
- [ ] **Calidad pareja entre demos:** Cénit (ciudad de bloques blancos; la habitación de $980.000 es una silla con una matera) y Frailejón (cabañas y árboles de videojuego) se ven de juguete al lado de Niebla Alta. Fotos con Higgsfield (bloqueado por la cuenta, ver arriba): Cénit (portada de la torre en bruma, una por categoría, spa y terraza); Frailejón (valle con los refugios, interior de cada refugio, fogata). Mismo estilo que Niebla, `fidelity: "ilustrativa"`, y **cada foto revisada contra el plano y el 3D** (regla 9: una foto que no cuadra con el plano resta más de lo que suma)
- [x] (2026-11-30) **Página principal:** Niebla Alta como demo principal (tarjeta grande o primera y destacada); Cénit y Frailejón como "Más ejemplos". Se puede hacer ya, sin Higgsfield
- [ ] **La vista guiada se congela:** en `/h/niebla-alta/guiada?piso=5&u=502`, al tocar un espacio en el plano, la página se bloqueó ~25 s y después el navegador dejó de responder. Revisar qué carga (fotos, 360°, modelos); cargar solo lo del espacio abierto, con imágenes del tamaño justo, y el 360° solo al tocar "Mirar en 360°". Medir con CPU 4× y 4G a 390 px: ninguna acción debe bloquear más de 1 s. Lo mismo en Cénit y Frailejón
- [x] **Frailejón:** en el menú, "El edificio" → "El terreno" (revisado el 2026-12-10: el menú y la portada del glamping ya dicen "El terreno"). Revisar que ningún texto de glamping diga edificio, piso o torre
- [x] (2026-11-30: la tarjeta entra con su contenido, sin pausa) **Principal, paso 6 (La reserva):** al llegar se ve un instante un rectángulo gris vacío antes de la tarjeta de la Suite 502
- [x] (2026-11-30: Niebla y Frailejón principales; Cénit con "Su hotel aquí" en una fila) **Principal, Demos:** la tarjeta "Su hotel aquí" queda sola en una fila con dos tercios vacíos (ya se había arreglado una vez: revisar si volvió con el cambio de Akuare oculto). Franja a todo el ancho o la misma cuadrícula sin huecos
- [x] (2026-11-30) **Guiada de Niebla Alta:** el título "NIEBLA ALTA" se monta sobre el edificio (moverlo o achicarlo); "Ver la llegada otra vez" tapa la entrada del edificio (llevarlo a una esquina)
- [x] (2026-12-19: ya se desplazaba; ahora se desvanece abajo para que se note que sigue, y con margen al final la última se ve completa; probado a 1366×590) **Guiada, lista de habitaciones del piso:** en pantallas bajas (1366×590 útiles) se corta y la última no se ve. Scroll propio visible o más compacta
- [x] (2026-11-30, revisión automática a 360 y 390: solo /comparar se salía de lado, arreglado) **Celular:** la principal y las tres demos (guiada, libre y lista) a 390×844 y 360×780: nada se sale, botones tocables, nada se congela

- [ ] **Día del guiado con cielo azul y suelo de color** (Jacobo, 2026-11-30: "se ve muy blanco"): re-renderizar las tomas de día (pipeline/guiada.spec.ts). Mientras, Niebla arranca de noche
- [x] **Frailejón premium (glamping de domos, mapa del terreno)** — hecho el 2026-11-30 (D-101), en la rama `frailejon-glamping`: falta que Jacobo vea las capturas para pasarlo a main
- [ ] **Fotos de Frailejón:** aérea (toma cenital nueva del terreno con las 6 unidades → Higgsfield, conservando posiciones), domo por fuera de día y de noche, interior, baño, jacuzzi, vista al embalse, carpa, cabaña, fogata, restaurante, mirador. Van en `content/hotels/frailejon/media/fotos/<nombre>.jpg` y se corre `python pipeline/gen_frailejon.py content/hotels/frailejon`
- [ ] **Congelamiento del guiado (Niebla 502):** no se reproduce en el emulador (CPU 4×, 4G). Probar en el celular donde pasó; si se repite, revisar la galería (fotos de 1.600 px en una ficha de 350 px) y el movimiento con el giroscopio de `LookImage`

- [x] (2026-12-01, la maqueta) **Maqueta 3D del domo**: cúpula geodésica facetada que se abre del lado de la cámara, ventanal redondo, adentro amoblado y el deck; sale con "Ver en 3D" en la ficha de los domos. Hecho también el 2026-12-01: el domo en el terreno 3D (techo `domo` en las cabañas), su maqueta al abrirlo en el modo libre y "Ver en 3D" en la ficha del guiado; el modo libre de Frailejón volvió (el guiado sigue de principal). Pendiente menor: el aro del ventanal de la maqueta a veces se ve suelto según el ángulo
- [ ] **3D de los domos de Frailejón** (Jacobo, 2026-11-30: "es importante mostrar que también se puede"): domo geodésico con paredes curvas (lona y paneles triangulares), ventanal redondo, deck, jacuzzi y muebles por dentro; también la carpa y la cabaña. Lo más realista posible en el PC actual (sin GPU: materiales y luz horneada con Cycles en CPU, de noche). Con eso se vuelve a abrir el modo libre de Frailejón (`site.libre`) y el "Ver en 3D" de la ficha del domo. Hoy el 3D solo hace muros rectos: hay que agregar el domo a `components/scene/terrain/Cabin.tsx` y a la maqueta (`UnitModel`)

- [x] (2026-12-01: con el celular girado el guiado usa el diseño ancho compacto, botón de pantalla completa donde se puede —Android—, y en pantallas de menos de 430 px de alto la columna no lleva la lista) **Frailejón en el celular girado, dentro del navegador (sin pantalla completa)** (Jacobo, 2026-11-30): queda muy poco alto y el mapa se ve chiquito y recortado. Ideas: al girar, pedir pantalla completa (Android lo permite; iPhone no), y en pantallas de menos de ~430 px de alto esconder la columna y dejar solo el mapa con la tira abajo
- [x] (2026-12-01: la etiqueta va encima de cada domo) **Pines del mapa de Frailejón tapan los domos** (Jacobo, 2026-11-30: los recuadros blancos de "Domo Sietecueros", "Domo Encenillo" dañan la perspectiva de la foto): poner la etiqueta corrida (arriba o al lado del domo, con una línea fina) o solo un punto que muestre el nombre al pasar o al tocar

- [x] (2026-12-01: área de toque invisible más grande en la franja de la demo, ES/EN, los números de piso y los pines) **Botones pequeños en el celular** (revisión del 2026-11-30): la franja "Demo · hotel ficticio" (24 px de alto), ES/EN (28×20), los números de piso del guiado (28 px), los pines de Frailejón (24 px) y "Ver todas" en la ficha. Pasan el mínimo de 24 px pero no los 44 px recomendados: agrandar el área de toque sin cambiar cómo se ven

### Revisión de Jacobo del 2026-12-02 (Niebla Alta; hay un cliente nuevo pidiendo demo: verificar todo otra vez)
- [x] (2026-12-02) **Modo libre, del piso a la habitación (fotos 1 a 3):** entre el piso abierto y la maqueta de la habitación hay un cuadro intermedio (todo el piso en casa de muñecas, con huecos) y después un salto brusco a la maqueta. Que el paso sea continuo: el piso se desvanece mientras la cámara entra y la maqueta aparece encima, sin el cuadro intermedio
- [x] (2026-12-02) **Portada del hotel, tipos de habitación (foto 4):** nada dice que la foto se puede tocar. Poner una señal (el dedito o un "Ver por dentro" sobre la foto al pasar el mouse, y en el celular visible)
- [x] (2026-12-02) **De la portada a la ficha (fotos 4 a 5):** el cambio es brusco porque la portada es oscura (tema noche) y la ficha es clara. Que la ficha siga el tema del hotel (oscura en Niebla) o que el paso tenga una transición
- [x] (2026-12-02) **"Ver en 3D" en la ficha (foto 6):** se trabó, mostró la maqueta sin terminar de cargar (la de código antes que la horneada) y tardó. Mostrar el cristal de carga hasta que la maqueta esté completa (en Premium, la horneada), y revisar por qué se traba
- [x] (2026-12-02) **"Ver en 3D" y "Ver en el edificio" (foto 5):** el 3D va con el plano, no al lado del edificio. Un solo interruptor de modo "Plano · 3D" que alterna, y "Ver en el edificio" aparte, más discreto
- [x] (2026-12-02) **La maqueta 3D de la ficha (foto 7):** no se sabe a qué espacio lleva cada clic. Al pasar el mouse, encender el espacio y mostrar su nombre (como en el modo libre); en el celular, los nombres visibles
- [x] (2026-12-02) **"Elige tu unidad exacta" (foto 8):** mal ubicado respecto a "Espacios", y a la derecha sobra espacio. Llevarlo a la columna de la derecha (bajo el precio) y resumirlo: una fila corta por unidad (nombre, piso, precio) y el detalle al tocarla
- [x] (2026-12-02) **El cliente nuevo:** The Click Clack Hotel Bogotá (mercadeo): rendimiento de la ficha (3D y 360°), ventana del 360° de la 502, panel con datos de ejemplo, marca por hotel y Reservar con el motor del hotel (docs/MOTOR.md)

### Revisión de Frailejón (2026-12-02, mandada por la otra conversación)
- [x] (2026-12-02) **Pestaña 3D del alojamiento** (lo más importante: el 3D de cada alojamiento es lo que se vende): la maqueta se ve pequeña y las etiquetas se tapan ("Baño" sobre "Dormitorio en el altillo"). Encuadre inicial cercano que llene el recuadro, etiquetas que nunca se tapen, indicador mientras carga
- [x] (2026-12-02) **Celular vertical, guiado:** en vez de "Gira el celular", la foto aérea llena la altura (recortada y centrada en los alojamientos) con arrastre horizontal
- [x] (2026-12-02) **Modal "¿Cómo quieres recorrerlo?" en glamping:** "llegas al terreno y eliges tu alojamiento" y "El terreno en 3D"; revisar que no quede "edificio" ni "piso" en ninguna pantalla de Frailejón
- [x] (2026-12-02) **Zoom de la foto aérea al abrir un alojamiento se pixela:** versión de más resolución o acercar menos
- [x] (2026-12-02) **Lista de alojamientos (computador):** el tipo se corta ("Domo dúpl…"); segunda línea o lista más ancha
- [x] (2026-12-02) **WhatsApp de reserva de las demos** → 573222736749 (antes 573204871882)

### Página de Antesala: textos para cualquier lugar (Jacobo, 2026-12-05, anotado sin hacer)
- [x] (revisado el 2026-12-10: los pasos ya hablan de "todo el lugar", sin edificio ni pisos) Los textos que van saliendo al bajar por el recorrido de la portada (`components/producto/Recorrido.tsx`) todavía hablan de "su edificio", "su unidad", pisos: aunque la maqueta sea un edificio, el texto tiene que dejar entender que sirve para cualquier tipo de lugar (hotel, glamping, salón, proyecto en venta). Ya se cambió el título a "Su lugar, antes de llegar"; falta lo demás del recorrido

### Plan de demos nuevas (Jacobo, 2026-12-06; detalle en "Antesala · Plan de demos nuevas (preventa, lotes, salones).md", en Descargas)
Orden de Jacobo, porque los tokens no alcanzan para todo:
1. [x] (2026-12-07) **Terminar Frailejón** (la sección de abajo):
   - relanzar `pnpm start` y `.tmp/trabajo/fotos-domos.sh` (Aliso completo con el plano nuevo, luego fotos de Sietecueros);
   - arreglar la carpa Mortiño negra por fuera y repetir su terraza;
   - revisar el Aliso (la cama mira al ventanal) y devolver las fotos de los baños si sirven;
   - registrar, build, capturas y subir;
   - textos de la portada de Antesala (`Recorrido.tsx`) para cualquier lugar.
2. [x] (2026-12-07: `/s/casa-almendro`, renders en Blender; detalle en la bitácora; falta revisarlo en un celular real) **Salón Casa Almendro** (instrucción 3; lo más importante para el siguiente nicho). Proyecto ficticio en Chía, ruta corta `/s/casa-almendro`, carpeta en `content/hotels/` con tipo "salón":
   - portada: etiqueta "Proyecto ficticio · imágenes ilustrativas · precios de ejemplo", capacidad, área, parqueadero, "Ver el salón montado" y "Consultar mi fecha";
   - visor 360° con 4 montajes (vacío, boda, corporativo, fiesta) que no pierde el ángulo al cambiar; capacidad, qué incluye y precio "desde" por montaje;
   - terraza y jardín en 360° con plano SVG;
   - calendario de 6 meses (ocupado, con opción, libre) y "Consultar mi fecha" por WhatsApp (+57 322 273 6749), sin guardar nada;
   - imágenes que falten: recuadro gris con el nombre; celular primero (390 px).
   Propuesta: los 360° del salón en Blender (gratis y el mismo salón exacto en los 4 montajes); Skybox AI pide plan pago para uso comercial.
3. [ ] Después, en este orden:
   - [x] (2026-12-09, D-109) preventa sobre Cénit en `/p/cenit`: torre por pisos con estados, filtros, planta, ficha con plano, calculadora de cuota inicial, "Separar" por WhatsApp y comparar hasta 3; botón en "Proyectos en preventa" de la portada
     - [x] imágenes de Cénit: ya no faltan (desde D-110 las unidades son las habitaciones del hotel, con sus fotos); revisado el 2026-12-10
     - [x] una fachada realista de la torre para la portada: el render de noche pasado por IA (misma torre piso por piso) con un parque alrededor (2026-12-10) (la tarjeta en "Pruébelo usted" ya está desde el 2026-12-09, con la foto de noche)
     - [x] (2026-12-09, D-110) Cénit para inversión en `/h/cenit` y `/p/cenit` con los mismos datos; hotel en `/h/cenit-hotel`
     - [x] (2026-12-09) 360° de Casa Almendro con pantalla completa y manito de arrastrar
     - [x] volver a hornear las plantas 3D de Cénit con el sol alto (2026-12-10): `bash pipeline/realista/noche_cenit.sh` (de noche, con build y servidor corriendo)
     - [x] **Panel de inventario** (código, 2026-12-10: `/p/<slug>/panel?k=…`, `lib/inventario.ts`, docs/INVENTARIO.md). Falta que Jacobo corra el SQL de docs/INVENTARIO.md en Supabase y cree el enlace de cénit. Antes: (Jacobo, 2026-12-09: "¿ellos dónde modificarían cuáles están y cuáles no?"): página privada por enlace, como el panel de analítica (`/p/<slug>/panel?k=…`), donde la sala de ventas marca cada unidad disponible, separada o vendida y cambia precios; se guarda en Supabase y la página pública lo lee al cargar. Hoy se cambia en proyecto.json
     - [ ] sacar y revisar el stash "demos y portada (sin revisar)" (rediseño de la portada, Frailejón, comparador, carrusel, planos con medidas)
     - [ ] Frailejón: rehacer en Blender los interiores de la Carpa Mortiño y la Cabaña Arrayán (hoy parecen habitaciones de hotel)
     - [x] (2026-12-19) Cénit en inglés: la preventa en `/en/p/cenit`, con selector ES/EN; textos de la página, la ficha y el WhatsApp, y el contenido con la tabla de Cénit. Probado en PC y celular: sin textos en español y sin errores
     - [ ] **Recorrer el apartamento** (Jacobo, 2026-12-09: "¿aún está el guiado y el libre?"; se quitaron con D-105): botón en la ficha de cada apartamento con guiado y libre. Va después de La Pradera y necesita primero los interiores de las 3 tipologías en Blender
   - [ ] lotes **La Pradera · Lotes campestres en Sopó** (`content/hotels/pradera/`; plan en la bitácora del 2026-12-09)
     - [x] (2026-12-09) loteo: 24 lotes, `lotes.json` y plano (`pipeline/gen_pradera.mjs`); assets CC0 de Poly Haven (`pipeline/lotes/bajar.py`)
     - [x] escena de Blender del aéreo (`pipeline/lotes/lotes.py`): render final 1800×1200 (2026-12-10; 3000 no cabe en la memoria de este PC), escribe `aereo.json`
     - [x] fotos a la altura de los ojos de las 4 vistas (`lotes.py -- vistas`, 2026-12-10); amenidades recortadas del aéreo (`pipeline/lotes/recortes.mjs`)
     - [x] inglés: `/en/l/pradera` (2026-12-10)
     - [ ] "Imagine su casa" (una casa de ejemplo sobre el lote escogido)
     - [x] página rehecha con las 7 reglas del orquestador (2026-12-10, D-114)
     - [x] fase B: página `/l/pradera` (2026-12-10, D-113; falta la foto aérea, "Imagine su casa" e inglés) (mapa con polígonos, ficha, puntos de vista, WhatsApp); después "Imagine su casa" e inglés
   - mejoras para todas (instrucción 4: entrada satelital, La zona, puntos de vista, chat), primero en Frailejón;
   - lista de revisión final del plan.
   - [x] (2026-12-09) Casa Almendro en inglés: `/en/s/casa-almendro`, con selector ES · EN
   - [ ] Casa Almendro: revisarla en un celular real y, si gusta, más montajes (quince años, grado)
   - [x] (2026-12-09, D-108) Precios por nicho en pestañas (hoteles y glampings, preventa, salones), con un ejemplo cada una; titulares y frases en Bodoni Moda
   - [ ] Que Jacobo confirme los ejemplos de precios por nicho (sobre todo el salón: fotorrealista + $100.000 por montaje en 360°)
   - [x] (2026-12-09) Casa Almendro en la página principal: tercera demo en "Pruébelo usted" (fachada; al pasar, el salón montado para boda) y botón en "Salones y eventos"
   Adaptaciones a las reglas: cada proyecto es una carpeta de contenido (regla 1), los assets pesados van a R2 (regla 6), y las animaciones siguen D-067.

### Frailejón incompleto (Jacobo, 2026-12-05, urgente)
- [x] Quitar "Ver en modo libre" de la hoja de la vista guiada (sobraba)
- [x] La maqueta 3D en la página de cada espacio, abierta de entrada y con ese espacio encendido (antes solo había plano)
- [x] El botón de la alternativa ocupada decía "Ver la Domo Sietecueros": ahora "Ver Domo Sietecueros, libre" y en celular "Ver otra opción"
- [x] ~~Fotos de Canva~~: el Canva conectado a Claude es otra cuenta y no deja exportar; se descarta (no hay plata para créditos: todo en Blender)
- [x] (2026-12-07: los 7 alojamientos con 360° y fotos; 23 360° en total) **Fotos y 360° de todos los espacios de Frailejón en Blender** (Jacobo: "con la mejor calidad posible", sin GPU): `amoblar.py` ya arma la cúpula geodésica (lona translúcida, estructura de madera, ventanal redondo al deck, las medidas del visor) y el paisaje real alrededor (HDRI CC0 `qwantani_mid_morning` de Poly Haven, montaña y represa, con el suelo como atrapa-sombras). Render de noche en CPU; a la web van el 360° de 2048 × 1024 y fotos de 1600 (optimizado para celular); el maestro se guarda aparte
- [x] Después de Blender, `gen_frailejon.py` ya conserva los renders (no los borra)
- [x] Prueba del 2026-12-05: el 360° del altillo del Domo Sietecueros salió bien a 8 muestras (cúpula, luz cálida, paisaje por el ventanal). Las fotos de 1600 px tardan más de 10 min cada una en el T440p
- [x] (hecho el 2026-12-05: tabiques recortados por la cúpula en el visor y en Blender) **El baño de los domos está abierto** (ducha e inodoro junto a la cama, en el visor y en Blender): ponerle tabiques con puerta, recortados por la cúpula, en los dos (el plano no tiene muros; si se agregan al SVG, el visor los sube a 2,6 m y atraviesan la cúpula)
- [x] (se corre con `pnpm start` aparte) La exportación del visor (`exportar.spec.ts`) se queda esperando con el servidor que levanta en el puerto 3100: correr con `pnpm start` aparte y `SHOTS_PORT=3000`
- [x] (lanzado el 2026-12-05 a las 23:43 con `.tmp/trabajo/noche-frailejon.sh`, 64 muestras y 360° de 2048: unos 90 min por unidad) Render de noche, con el build hecho y `pnpm start` corriendo (calidad alta, CPU; una unidad por tipo y las copias heredan): `SHOTS_PORT=3000 PAISAJE=1 CIELO=D:/Herramientas/assets-polyhaven/hdri/qwantani_mid_morning_8k.hdr MUESTRAS=96 PANO_RES=4096 python pipeline/realista/lote_fotos.py frailejon:sietecueros frailejon:aliso frailejon:mortino frailejon:arrayan`, luego copiar `media/fotos/sietecueros` a `encenillo` y `aliso` a `romero`, y correr `python pipeline/gen_frailejon.py content/hotels/frailejon`. Calculado: unas 10 a 12 horas (17 espacios × 360° y 2 fotos)
- [x] (2026-12-07: repetidas; las que igual salen contra la pared quedan en `SIN_FOTOS`) **Fotos de los domos contra la lona** (visto el 2026-12-06): el plano de cada espacio es un rectángulo y la cúpula es redonda, así que la cámara de las fotos quedaba a veces por fuera de la lona y solo se veían paredes (baños de Sietecueros y Aliso, la amplia del estar de Aliso). Arreglado en `amoblar.py` (las fotos de un domo solo se toman bajo la cúpula) y en cola `.tmp/trabajo/fotos-domos.sh` (`SOLO_FOTOS=1`, sin repetir los 360°). Mientras tanto los baños de los domos muestran solo su 360° (`SIN_FOTOS` en `gen_frailejon.py`): al mirar las fotos nuevas, si sirven, quitar esas dos entradas
- [x] (2026-12-06, Jacobo: "que ya no diga eso": fuera "Cúpula transparente" y "el cielo desde la almohada"; el baño del dúplex ya no dice "ventana al bosque") **Decidir (regla 9): ¿la cúpula es transparente o de lona?** El altillo dice "Cúpula transparente" y "se ve el cielo desde la almohada", pero en el visor y en Blender la lona es opaca (crema, con el ventanal redondo). O se cambia el texto, o se hace transparente la parte de arriba sobre la cama en los dos
- [x] (2026-12-06: el dormitorio pasó al lado del deck, frente al ventanal, y el baño (con lavamanos) y el estar al fondo; render nuevo de Aliso en cola en `.tmp/trabajo/fotos-domos.sh`; mientras tanto Aliso y Romero no muestran renders) En el Domo Aliso (domo doble), el ventanal redondo queda en el baño porque el baño está del lado del deck. Coherente entre el visor y Blender, pero el ventanal debería dar al dormitorio o al estar: mover el baño o el ventanal en los dos y repetir los renders de Aliso
- [x] (2026-12-07: relleno suave desde la cámara en los exteriores, en `amoblar.py`) **Mortiño: la carpa sale negra por fuera en los renders de la terraza** (360° y fotos). No es la malla de sombra del visor (amoblar la quita). Por revisar: luz o normales de los muros por fuera. Mientras tanto la terraza de Mortiño y la foto amplia de su baño están en `SIN_FOTOS`. A la cabaña Arrayán no le pasa: desde su porche se ve iluminada, así que lo de la carpa es probablemente la luz, que le llega desde atrás

### Hecho el 2026-12-05: Antesala, "la visita antes de llegar" (D-106)
Cambio de posicionamiento: deja de ser solo para hoteles. Es cambio de textos y de una sección, no de diseño.
- [x] **Documentos:** en CLAUDE.md, README.md y docs/, "Plataforma de experiencias hoteleras inmersivas" → "Antesala: la visita antes de llegar". Descripción: "Una página donde los clientes de un lugar lo conocen por dentro, escogen su espacio y reservan o separan directo. Primer sector: hoteles y glampings."
- [x] **Fuera "inmersiva/inmersivo/inmersión"** de toda la página, textos y metadatos (se asocia con gafas de realidad virtual). En su lugar: "visita", "conocer por dentro", "recorrer". Al final, listar los archivos donde se quitó
- [x] **Portada de Antesala:** titular "Su lugar, antes de llegar."; subtítulo "Sus clientes lo conocen por dentro, escogen su espacio y reservan directo con usted." En las secciones generales, "su hotel" → "su lugar" y "huésped" → "sus clientes" ("Su hotel aquí", "Qué necesitamos de su hotel", "Pague solo lo que su hotel necesita.", "¿Cómo se vería su hotel?"). "Buscamos los primeros 3 hoteles." queda igual
- [x] **Sección nueva "Para quién"** (después del recorrido de la portada), tres tarjetas: "Hoteles y glampings" (con botones a Niebla Alta y Frailejón); "Proyectos en preventa" (botón "Escríbanos" a WhatsApp 573222736749: "Hola, me interesa Antesala para un proyecto inmobiliario."); "Salones y eventos" (botón "Escríbanos": "Hola, me interesa Antesala para un salón de eventos."). Sin demos nuevas
- [x] **Precios:** "tipo de habitación" → "tipo de espacio", con la nota "habitación, domo, apartamento o salón". Los valores no cambian
- [x] **No cambiar:** las demos siguen hablando como hotel o glamping (huésped, habitación, domo); el piloto fundador tampoco
- [x] Al terminar: capturas de la portada y de "Para quién" a 390×844 y 1366×768

Bloque B, medir:
- [x] (2026-12-01, conectada a Supabase: tablas, función y enlaces de Niebla, Frailejón y Cénit creados; probada con datos reales desde la página. **Falta: las dos variables en Vercel**) **Analítica por hotel**: eventos sin datos personales, panel real en `/h/<hotel>/panel?k=<enlace>` (7 y 30 días), SQL y pasos en `docs/ANALITICA.md`. Probada contra un Supabase de prueba local. **Falta (Jacobo):** crear el proyecto en Supabase con antesala.mamut@gmail.com, correr el SQL y poner `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en Vercel y en `.env.local`. Con datos reales, quitar el "Próximamente" de precios

Bloque C, después del martes (no empezar antes de A y B):
- [x] (2026-12-01: diseño y plan en `docs/ESCOJA-SU-HABITACION.md`; falta decidir y programar) **"Escoja su habitación" después de reservar:** enlace que el hotel le manda a quien reservó por Booking u otra plataforma; abre el piso, escoge su habitación exacta (con su extra, p. ej. +$60.000 por la vista) y lo confirma por WhatsApp. Primero diseño y plan corto en `docs/`

Nota de esa revisión: no cambiar precios, textos de venta ni identidad visual (aprobados).
- [x] Modo cine (3D y video) y modo ligero (plano y fotos), con botón para cambiar
- [ ] Revisar la web en celular real (sobre todo el video con el scroll en iPhone)
- [ ] Videos en R2 cuando haya cliente (hoy en `public/`, unos 15 MB en total)
- [ ] Ajustes del boceto que Jacobo vaya mandando (precios, textos, ejemplos)
- [x] Rutas `/demo` y `/cotizar` (redirigen a sus secciones)

Vista guiada, 3D del piso (2026-12-19, D-127):
- [x] El «3D» del piso en la guiada es el modelo del modo libre (antes, ronda de fotos que se veía doble)
- [x] Niebla Alta sin modo libre; Cénit sin la calculadora de cuotas
- [x] (2026-12-19) Números de las habitaciones sobre el 3D del piso de la guiada, con su punto libre/ocupada; al pasar dicen el nombre y al tocarlos abren la ficha (probado en Cénit 13 y Niebla 4)
- [ ] Probar el 3D del piso de la guiada en el celular de Jacobo (giro con el dedo, toque a una habitación)
- [ ] Decidir (Jacobo) si además de la introducción corta, Zavalía lleva la portada con la foto `comedor-2` (sugerencia del otro Claude)

**Orden de Jacobo (2026-12-20, noche): primero esto, en este orden**
1. [x] (2026-12-20: bienvenida con la marca, qué es y los tres pasos, después la landing en orden; tope de velocidad en el pasillo; falta probarlo en un celular real) **Portada de Antesala después de la intro animada:** al bajar y aparecer el último texto sobre blanco, de ahí en adelante entran la marca «Antesala», el encabezado y una landing bien organizada que se entienda (hoy no se entiende). La intro no se rediseña ahora, pero sí se arregla que en algunos equipos el scroll de las puertas se traba o pasa tan rápido que no se ven.
2. [x] (2026-12-20: `/e/colegio-demo` completa: portada con la planta dibujada, etapas, recorrido 3D con fila de zonas y panel por zona, un día, voces de ejemplo, admisión, agendar por WhatsApp, preguntas y barra fija; revisada en 390 y 1440) **El colegio como página completa de colegio**, no solo la maqueta (Jacobo: «esta haciendo una base toda fea para los demos… nosotros estábamos haciendo páginas enteras»). Guía: `docs/INVESTIGACION-COLEGIOS.md` (portada para la familia nueva con «Ver el recorrido» y «Agendar visita», escoger la etapa, maqueta, un día en el colegio, voces de ejemplo, admisión en tres pasos, WhatsApp fijo).
3. [x] (2026-12-20: portada con la foto del después, la casa por dentro, antes y después, ambiente por ambiente con medidas del plano, «¿Quiere reformar su casa?» con mensaje armado y barra fija; revisada en 390 y 1440) **Mejorar la página de la casa (Zavalía, `/r/…`)**: Jacobo: «bajamos el nivel mucho», que se vea como las páginas enteras de los demos.
4. [ ] (2026-12-20: muebles verificados en renders de prueba; cuaderno listo en `.tmp/trabajo/colab/colegio-demo_fotos.ipynb`, se rehace con `python pipeline/realista/lugar_notebook.py colegio-demo`; **falta que Jacobo lo corra en Colab**) **Terminar el modelo del colegio** y, si las fotos salen de Colab, pasarle a Jacobo el cuaderno listo para subir.

Demo para colegios: Colegio Los Arrayanes, `/e/colegio-demo` (plan en `docs/COLEGIO.md`, 2026-12-19; Jacobo aprobó el plano ampliado el 2026-12-20 y se empezó):
- [x] Plan escrito con los planos de Descargas (`plano-colegio.svg` y `.json`, copiados a `.tmp/trabajo/colegio/`)
- [x] Jacobo decide: plano ampliado, Bodoni, pública y fotos sacadas del 3D (D-128); plano ampliado aprobado el 2026-12-20
- [x] Paso 2: `plano.json` con `gen.mjs`, `lib/espacios.ts` (lugares de /e) y `/e/colegio-demo/debug`
- [x] Paso 3: `Maqueta3D` con zonas y `/e/colegio-demo` (primera versión, sin indexar); Zavalía igual antes y después
- [x] Etiquetas del colegio: sin ícono de cámara mientras no haya fotos; todas las zonas se alcanzan desde la fila de abajo aunque «Biblioteca» se esconda en la vista general del computador
- [x] (2026-12-21) Colegio: con el .zip de Colab, poner la foto y el 360° de cada zona en su panel y en «Un día en el colegio» (`fotos.json` dice cuál es cuál). Las 8 zonas en `public/colegio-demo/<zona>-foto(-800)/-360.webp`; el loader las detecta solas
- [x] (2026-12-24) Colegio: correr en Colab `.tmp/trabajo/colab/colegio-demo_fotos_v2.ipynb` (GPU T4): fotos nuevas con acabados, verticales para el celular y 360°. Reemplaza las tareas de repetir la entrada y el coliseo
- [x] (2026-12-23) Casa Almendro: fotos de la terraza y el jardín con su 360° en el mismo sitio, y mirada inicial por lugar (`pano.giro`)
- [x] (2026-12-23) Cénit: la Superior con su cama, planta legible y botones en una fila en el celular
- [x] (2026-12-23) La Pradera: primero los lotes en venta, vendidos aparte y disponibles en el panel del mapa
- [x] (2026-12-23) Inglés: revisado el HTML de 15 páginas en `/en` y traducidos los textos que seguían en español. Lo que se dibuja en el navegador (piso, guiada, explorar) falta mirarlo en pantalla
- [x] (2026-12-23) Niebla Alta en inglés de noche, comparador sin «Dormitorio aparte» en estudios y domos, y los hoteles tutean en todas las pistas
- [x] (2026-12-24) **Demo de universidad** (Jacobo, 2026-12-24: "es un trabajo grande pero que vale la pena, porque allí se demostraría más la experiencia"; le preocupa dónde renderizar un campus con muchos edificios). Aprobada el 24 («dale tú, yo confío en ti»); detalle en `docs/UNIVERSIDAD.md`. El campus entero solo como maqueta en el navegador (sin render) y realista solo un programa por dentro, unos 8 espacios de un edificio en Colab como el colegio; ver `docs/INVESTIGACION-COLEGIOS.md`. Hecho: plano, maqueta y página (`/e/universidad-demo`). También: inglés en pantalla y revisión con 3D en producción (universidad, colegio y Zavalía, sin errores). Fotos definitivas, verticales y 360° del Colab publicadas; enlazada en el pasillo de la portada y en «Demos»
- [x] (Jacobo, 2026-12-24) Portada: «Volver a las puertas» no hacía nada al entrar por `/#demos` (la luz blanca se quedaba encima)
- [ ] Universidad: panel de ejemplo para quien la dirige (`PanelLugar` todavía habla de colegio)
- [ ] Cénit: repetir las fotos del vestier y de los baños de la Superior (casi solo muestran pared); hace falta renderizar
- [x] (2026-12-22) Frailejón: aclarar 22 imágenes oscuras y quitar dos rincones vacíos. Si se vuelven a renderizar, subir la exposición de terrazas y baños en Blender
- [x] (2026-12-22) Colegio: panel del rector en `/e/colegio-demo/panel` (D-133), y la página del colegio ya mide visitas, zonas y mensajes
- [x] (2026-12-24, corrido por Claude con el CLI de Supabase) Panel del colegio con datos reales: correr en Supabase el SQL del paso 1b de `docs/ANALITICA.md` (horas y visitas pedidas)
- [x] (2026-12-24) Colegio: con el .zip v2, pasar a webp (foto, foto-800, foto-v, 360) **sin** bajar la saturación y reemplazar en `public/colegio-demo/`; revisar 390 y 1440
- [x] (2026-12-22) Colegio: logo propio (árbol con tronco de lápiz sobre un libro abierto), en la portada, el encabezado y el pie
- [x] (2026-12-22) Colegio: sexta puerta en el pasillo de la portada
- [x] (2026-12-24, corrido y probado: guarda solo con el enlace secreto) Cénit: la tabla `inventario` no existe en Supabase (404 en cada visita; la página usa los datos del contenido). Correr el SQL de `docs/INVENTARIO.md`
- [ ] Colegio: si se vuelve a exportar la maqueta a GLB, quitar de `lugar_acabados.py` las sillas de la biblioteca (ya están en `acabados.ts` y saldrían dobles)
- [-] (reemplazada por el cuaderno v2) Colegio: repetir en Colab **la entrada** (paredes vacías y un mostrador; es la primera foto de «Un día») con más cosas: lockers, banca, cartelera, plantas; y **el 360° del coliseo** con la cámara lejos de la columna
- [x] (2026-12-21: mesones de madera con poceta, bancos, microscopios, frascos, mesón del profesor y tabla periódica; GLB y cuaderno rehechos) Colegio: el laboratorio se ve vacío en las fotos (solo mesones): agregar bancos, estantes y lavamanos en `acabados.ts` y volver a exportar
- [x] (2026-12-21) Colegio: tarjeta en «Demos» de la portada (maqueta y, al pasar, la planta) y vista previa al compartir; como las demás demos, sin índice en buscadores
- [x] (Jacobo, 2026-12-21) Colegio: **la letra**. Literata en vez de la Bodoni itálica, también en Zavalía (D-130)
- [x] (Jacobo, 2026-12-21) Portada: foto y 360° junto a «Lo que una galería…», razones con dibujo, página web aparte (Mamut Herd), «Qué necesitamos» (planos opcionales, modelos 3D), «Volver a las puertas», sonido del final (fondo se apaga, «wooo» con la luz)
- [x] (Jacobo, 2026-12-21) La portada del pasillo es la principal (`/`); la anterior en `/portada-anterior` (D-131)
- [ ] Probar la portada nueva y su sonido en un celular real
- [x] (2026-12-22, revisado en 390 y 1440) **Revisar en producción (subido sin probar: el PC iba lento y Jacobo lo reinició)** la portada adentro del colegio y el escenario del recorrido: capturas 390 y 1440 con `node cap-inm-tmp.mjs movil 6` (BASE=https://antesala-mauve.vercel.app), con y sin WebGL (GL=1), y `Q=?zona=biblioteca` en PC
- [x] (2026-12-21, falta revisarlo) (Jacobo, 2026-12-21) Colegio: **que se sienta la experiencia, no la presentación** — hecho: `DiaInmersivo` (portada a pantalla completa sobre la foto del coliseo, los 5 momentos con su foto, «Mirar alrededor» abre el 360°, la etapa se escoge en «En su salón», al final agendar); la maqueta pasa a «Ubíquese en el colegio» y en el computador la zona abierta pone su 360° en el escenario con la planta chica (regla 10). Con las fotos y los 360°, la página empieza adentro: llegar por la entrada y recorrer el día del hijo en primera persona, a pantalla completa. La maqueta queda para ubicarse
- [x] (2026-12-21) Colegio en inglés (`/en/e/colegio-demo`): contenido en `content/espacios/colegio-demo/i18n/en.json`, textos de la página por el diccionario, fechas y mensaje de WhatsApp en inglés, selector ES · EN en el aviso
- [x] Aislar Entrada y Coliseo solo con sus ambientes (24-dic; antes la caja de corte también encierra salones vecinos)
- [x] Paso 4 (casi): pasto, canchas con líneas, arcos y malla, arrayanes, cubiertas sobre vigas, muebles por uso, muros de 3 m, tablero en el muro sin puerta ni ventana (2026-12-20)
- [ ] **Al retomar (pausa pedida por Jacobo, 2026-12-20):** capturar `/e/colegio-demo` (Bachillerato, Laboratorios, Preescolar) para revisar que los muebles miren al tablero (commit 9fee231, ya en producción, sin revisar); medir peso y FPS en el celular
- [ ] Pasos 5 a 10 de `docs/COLEGIO.md`

Mover con el teléfono (giroscopio), 2026-12-19:
- [x] (2026-12-21) **«Mover con el teléfono» rehecho en los 360°** (`lib/giroscopio.ts`, `MontajeViewer`). Jacobo: en su celular funcionaba «terrible». Ahora:
  - orientación completa con cuaterniones (no salta con el celular de frente y respeta la pantalla acostada);
  - arranca desde donde se miraba y tiene suavizado;
  - antes de mostrar el botón prueba el sensor: giroscopio real, ≥15 lecturas por segundo y sin saltos de ruido;
  - en iPhone se prueba después del permiso y se avisa si no sirve.

  Probado con las cuentas en Node y con un celular simulado en producción (`/360`). `GIROSCOPIO_360 = true`; las fotos que se inclinan (`LookImage`) siguen apagadas.
- [ ] Jacobo prueba «Mover con el teléfono» en su celular (`/360` → ampliar → botón del teléfono) y en un iPhone. Si su celular no tiene giroscopio, el botón ya no aparece
