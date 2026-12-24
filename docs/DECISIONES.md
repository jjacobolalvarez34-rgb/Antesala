# Decisiones

Registro corto de las decisiones que importan, para no volver a discutirlas sin motivo. Para cambiar una se agrega una entrada nueva que la reemplace; la anterior no se borra.

Formato: **D-NNN · fecha · título** — decisión · por qué · alternativas descartadas.

---

**D-001 · 2026-11-04 · La demo no usa captura real**
- Decisión: todo el contenido de la demo sale de código, Blender y renders propios.
- Por qué: no hay equipo y se alquilará con el primer cliente. Validar barato antes de invertir.
- Descartado: fotos de stock de hoteles reales (resta credibilidad y genera problemas de derechos).

**D-002 · 2026-11-04 · Solo la variante urbana en la demo**
- Decisión: la demo es un apartahotel urbano (Niebla Alta). La glamping queda aparcada.
- Por qué: cubre a 2 de los 3 prospectos. El modelo de datos ya soporta terrenos, así que se puede sumar después en 2–3 sesiones.

**D-003 · 2026-11-04 · Visor genérico + contenido por hotel**
- Decisión: un hotel nuevo es una carpeta en `content/`, nunca código nuevo. Los medios son opcionales por espacio.
- Por qué: es la condición para que el negocio escale. El paquete comercial decide qué medios se capturan.

**D-004 · 2026-11-04 · Three.js (R3F) y no Babylon.js**
- Decisión: React Three Fiber + drei.
- Por qué: Spark, el renderizador de splats elegido, funciona sobre three.js. R3F permite construir con componentes.

**D-005 · 2026-11-04 · GSAP + Motion como únicas librerías de animación**
- Decisión: GSAP para cámara y líneas de tiempo, Motion para la UI.
- Por qué: roles separados y sin solapamiento. Unlumen UI y SmoothUI ya dependen de Motion.
- Descartado: anime.js y react-spring (redundantes). Animmaster Lib y The Prompts Factory quedan como referencia de ideas, no como dependencia.

**D-006 · 2026-11-04 · Maqueta generada desde planos SVG**
- Decisión: la vista *dollhouse* se genera extruyendo el plano SVG, sin modelar cada interior a mano.
- Por qué: es liviana, se genera sola por unidad y escala a cualquier hotel.
- Descartado: reconstrucción tipo Matterport (cara y dependiente de captura).

**D-007 · 2026-11-04 · Edificio procedural en la v1**
- Decisión: el edificio se genera por código desde footprint, pisos y altura.
- Por qué: no depende de Blender ni de captura. Se reemplaza por GLB o splat cuando exista.
- Riesgo: puede verse genérico. Se evalúa al cerrar el bloque 2 (alternativa: vista aérea ilustrada).

**D-008 · 2026-11-04 · Splats aparcados**
- Decisión: el visor de splats (Spark) queda preparado, pero sin contenido en la demo.
- Por qué: Marble cuesta ~$35 USD/mes para uso comercial. Apple SHARP es gratis pero la licencia de los pesos no está clara, y desde una sola imagen el efecto es limitado.

**D-009 · 2026-11-04 · JSON local en la demo, Supabase después**
- Decisión: sin base de datos en la Fase 0. El esquema de `lib/types.ts` será el de Supabase.
- Por qué: validar la demo antes de construir el panel.

**D-010 · 2026-11-04 · Assets pesados en R2, app en Vercel**
- Decisión: la app en Vercel y los GLB, panoramas, fotos y splats en Cloudflare R2 + CDN.
- Por qué: en Vercel se cobra el ancho de banda y R2 no cobra la salida.

**D-011 · 2026-11-04 · La marca del servicio es Antesala**
- Decisión: el servicio se llama Antesala ("explora el hotel antes de llegar").
- Por qué: la metáfora se explica sola (la sala antes de entrar), es en español y no apareció ninguna empresa grande con ese nombre en software o turismo.
- Descartados: Postigo, Zaguán, Asomo, Atisbo, Corográfica, Proemio y Dédalo. Se evitaron Piranesi (ya es software de arquitectura), Codazzi (se confunde con el IGAC) y otros nombres muy usados.
- Pendiente: verificar la marca en la SIC, los dominios y el usuario en Instagram antes de invertir en identidad.

**D-012 · 2026-11-04 · Campos opcionales en el modelo para el modo lista**
- Decisión: se suman `Hotel.neighborhood`, `Hotel.intro`, `Unit.view`, `Space.description`, `Poi.levelId` y `Poi.description`, todos opcionales.
- Por qué: el modo lista necesita textos propios del hotel (presentación, qué se ve, descripción del espacio, en qué piso está cada zona común), y la regla 1 prohíbe ponerlos en componentes. Al ser opcionales no rompen el esquema de Supabase.

**D-013 · 2026-11-04 · TypeScript 6.0 y ESLint 9, no las últimas**
- Decisión: TypeScript 6.0.3 y ESLint 9.39.5 (las últimas son TS 7.0.2 y ESLint 10.14).
- Por qué: typescript-eslint 8.72 exige TS < 6.1, y eslint-plugin-react, jsx-a11y e import (dentro de eslint-config-next 16.4.5) solo declaran hasta ESLint 9. Se reevalúa cuando lo soporten.
- También: shadcn 4.23 instala `cn` (paquete oficial de shadcn) en lugar de clsx + tailwind-merge; se quitaron esos dos.

**D-014 · 2026-11-04 · Acento de Niebla Alta: bronce envejecido**
- Decisión: `accent` = `#7D5F3B` (5,2:1 sobre hueso; 5,9:1 con texto blanco encima) y `accentOnDark` = `#B89A6A` (6,5:1 sobre carbón) para la escena 3D.
- Por qué: Jacobo pidió algo más elegante que el verde eucalipto propuesto. El bronce sobre hueso y carbón se lee como hotel boutique clásico y pasa AA.

**D-015 · 2026-11-04 · Medios de la demo servidos desde content/ por una ruta estática**
- Decisión: `app/demo-assets/[hotel]/[...path]` sirve `media/` y `plans/` de cada hotel y se prerenderiza en el build. Con `NEXT_PUBLIC_ASSETS_BASE_URL` (R2) deja de usarse.
- Por qué: `content/` sigue siendo la única fuente de verdad, sin copiar archivos a `public/`.

**D-016 · 2026-11-04 · Motion fuera del JS inicial en el bloque 1**
- Decisión: la UI del bloque 1 (cambio de etiqueta de la barra, galería) usa transiciones CSS (tw-animate-css). Motion entra con `LazyMotion` cuando haya *bottom sheets*, gestos o *layout animations*.
- Por qué: con Motion en el layout el JS inicial era de 193 KB gzip (límite 180). Sin él baja a 152 KB. No es otra librería de animación: son transiciones CSS, apagadas con `prefers-reduced-motion`.

**D-017 · 2026-11-04 · Textos sin artículo delante del nombre de la unidad**
- Decisión: "Reservar esta unidad", "me interesa reservar la unidad Penthouse 601", "Ver Suite 402".
- Por qué: "la Penthouse" o "la Estudio" suenan mal y adivinar el género desde el nombre es frágil. Así el texto sirve para cualquier hotel.

**D-018 · 2026-11-04 · WhatsApp de la demo: el número de Jacobo**
- Decisión: `contact.whatsapp` = `573204871882`.
- Por qué: un número inventado podría ser de una persona real. Los mensajes de prueba de la demo le llegan a Jacobo.
- Actualización 2026-11-30: las demos y la plantilla siguen con este número. La web de Antesala (contacto, Cotizar, pie de página) usa el WhatsApp oficial de Antesala, `573222736749` (+57 322 273 6749), en `lib/antesala.ts`.

**D-019 · 2026-11-04 · Unidades 301 y 502 que reúsan planos y medios**
- Decisión: el Estudio 301 (piso 3) y la Suite 502 (piso 5, con `viewPremiumCOP` de $60.000) reúsan el plano y las imágenes de la 201 y la 402. Solo es JSON.
- Por qué: los pisos 3 y 5 quedaban vacíos y el extra por vista del piso 5 no tenía unidad. En un apartahotel real las unidades apiladas comparten planta. También deja listo el "elige tu unidad exacta" del bloque 6.

**D-020 · 2026-11-04 · La escena se activa por capas con `data-scene`**
- Decisión: `SceneLayer` (en el layout) monta el Canvas la primera vez que una etapa lo necesita y no lo desmonta. Cuando la escena está lista marca `<html data-scene="on">`, y las páginas usan la variante `scene:` de Tailwind para ocultar la lista y mostrar los paneles sobre el 3D.
- Por qué: el HTML del modo lista sigue siendo lo primero que llega (ARQUITECTURA §6). Las mismas rutas sirven para 3D y para lista, sin duplicar páginas.

**D-021 · 2026-11-04 · Hotspots como capa HTML proyectada, no `<Html>` de drei**
- Decisión: las etiquetas de las zonas comunes son botones normales en una capa encima del canvas. `PoiProjector` (dentro del Canvas) proyecta su posición en cada frame y escribe el `transform` directo en el DOM.
- Por qué: con `<Html>` de drei uno de los tres hotspots no llegaba al DOM (cada `<Html>` crea su propia raíz de React). Así quedan en el mismo árbol, son accesibles por teclado y no hay textos dentro del canvas.

**D-022 · 2026-11-04 · Render por software = modo lista; `?calidad=` para forzar**
- Decisión: `lib/capabilities.ts` manda a lista los equipos sin WebGL2, con render por software (SwiftShader, llvmpipe) o con muy poca memoria. Los táctiles arrancan en "medio" y `PerformanceMonitor` sube o baja la calidad. `?calidad=alto|medio|lista` la fuerza y desactiva el ajuste automático.
- Por qué: con render por software el 3D corre a pocos FPS. Forzar la calidad sirve para las capturas y para presentar la demo en un equipo concreto.

**D-023 · 2026-11-04 · Regla `react-hooks/immutability` apagada solo en `components/scene/`**
- Decisión: se desactiva esa regla del React Compiler para los componentes 3D.
- Por qué: en R3F mutar materiales, cámara y controles es la forma recomendada de animar sin re-render. El proyecto no usa el React Compiler. El resto del código conserva la regla.

**D-024 · 2026-11-04 · Capturas 3D en serie y sin animación**
- Decisión: `tests/shots-3d.spec.ts` corre en serie, con `reducedMotion: 'reduce'` y `?calidad=medio`.
- Por qué: headless renderiza WebGL por software. En paralelo satura la CPU, y GSAP frena las animaciones cuando cada frame tarda mucho. Sin animación, la captura muestra la pose final, que es lo que se revisa.

**D-025 · 2026-11-04 · Preguntar antes del 3D; nunca sacar a nadie del 3D** (reemplaza parte de D-022)
- Decisión: si el equipo parece justo (render por software o muy poca memoria), la vista exterior pregunta "¿Quieres ver el edificio en 3D?" con las opciones Ver en 3D y Ver la lista. Si el rendimiento cae durante el recorrido, la calidad baja de alto a medio a bajo, pero nunca a lista. Solo un navegador sin WebGL2 va directo a la lista. Desde la lista hay un botón para volver al 3D.
- Por qué: pedido de Jacobo. En su equipo el monitor de rendimiento lo mandaba a la lista sin preguntar. Aunque no vaya 100 % fluido, la persona debe poder verlo.

**D-026 · 2026-11-04 · Escena de día y fachada realista** (reemplaza "la escena 3D va en oscuro" de DISENO.md y la estética de maqueta blanca)
- Decisión: luz de tarde con sombras, cielo y reflejos. Fachada con revestimiento (`site.building.style.cladding`: ladrillo, estuco o concreto), ventanas con marco de aluminio, vidrio retranqueado e interiores tenues detrás, primer piso vidriado, retranqueo con terraza y pérgola. Entorno con andenes, calles demarcadas, árboles, vecinos con fachadas y cerros. Todo procedural, con texturas generadas en canvas y sin descargas.
- Por qué: Jacobo pidió que la demo demuestre realismo ("que la fachada se vea como se ve en la realidad"). La maqueta blanca sobre fondo oscuro se leía como software de arquitectura.
- Pendiente: es una primera iteración. El siguiente salto de realismo necesita HDRI y texturas PBR (CC0 de Poly Haven) o un modelo de Blender con luz horneada (no hay Blender instalado). Con clientes reales, el realismo total lo da el splat de dron (D-008).

**D-027 · 2026-11-04 · La cámara llega a las fachadas**
- Decisión: la vista exterior abre con un vuelo desde arriba que baja en arco hasta la fachada principal, casi de frente y a altura de calle elevada (perspectiva de foto de arquitectura). Un selector (Fachada principal, Costado derecho, Fachada posterior, Costado izquierdo) lleva la cámara alrededor del edificio hasta cada una. Las fachadas salen de los bordes del `footprint`, así que sirven para cualquier forma.
- Por qué: pedido de Jacobo. La vista aérea en 3/4 no mostraba la fachada como la ve el huésped.

**D-028 · 2026-11-04 · Render en dos capas: fondo congelado y edificio en vivo**
- Decisión: el entorno (calles, vecinos, árboles, cerros, cielo) vive en una escena aparte (`Backdrop`) y no se renderiza cada frame. Mientras la cámara se mueve, o durante el cambio día/noche, se renderiza a 20 % de resolución y se muestra desenfocado. Al detenerse se renderiza una vez en alta y se funde en 0,45 s. Cada frame solo se dibuja ese fondo y el edificio encima. La sombra del edificio cae sobre el fondo con un "shadow catcher". Se quitó el postproceso: el resplandor lo hacen halos aditivos.
- Por qué: propuesta de Jacobo. El edificio es el plano principal y el fondo no tiene por qué costar cada frame. El desenfoque del giro esconde el cambio de perspectiva y da sensación de cámara real.
- Detalle técnico: three no aplica tone mapping al renderizar a textura, así que el fondo aplica el mismo ACES a mano.

**D-029 · 2026-11-04 · Carga escalonada: precarga, carga progresiva y poscarga**
- Decisión: (1) desde cualquier etapa, en tiempo ocioso, se descarga el JS del 3D y se calienta la caché con lo del día (HDRI y texturas), salvo con "ahorro de datos" o si hay que preguntar antes del 3D; (2) la escena arranca con texturas procedurales y cambia a las reales cuando llegan; (3) lo de noche se pide 5 s después de que el día está listo, o al pasar a noche; (4) la vista desde una ventana se renderiza solo cuando se pide.
- Por qué: "optimizado no significa sacrificar calidad", sino que lo pesado no bloquee lo primero que se ve.

**D-030 · 2026-11-04 · Ventanas con cuarto en paralaje y cortinas; luces por unidad**
- Decisión: cada ventana es un quad con "interior mapping" (pared del fondo, laterales, piso de madera y techo con lámpara), con cortinas de lino con pliegues y visillos. Cada unidad ocupa ventanas concretas (`Unit.exterior`); al pasar el mouse (o el foco del teclado por los chips de la fachada) sus luces se encienden y la cortina se ilumina. De noche se encienden cuartos al azar y el lobby queda siempre encendido.
- Por qué: pedido de Jacobo (hover que prende las luces, realismo en cortinas y luz). El paralaje hace que la ventana no se vea como un sticker al mover la cámara.

**D-031 · 2026-11-04 · Día y noche reales, por defecto según la hora del dispositivo**
- Decisión: iluminación HDRI CC0 de Poly Haven (`kloofendal_43d_clear_puresky` de día, `moonless_golf` de noche) y texturas CC0 (`red_brick_03`, `rough_linen`) a 512 px en `public/visor/`. De noche hay cielo con estrellas, faroles con charcos de luz, ventanas de vecinos encendidas, letrero y apliques del hotel encendidos y bañadores en la fachada. La escena arranca de noche entre 6 p. m. y 6 a. m. según la hora del dispositivo, y se puede cambiar con el botón sol/luna.
- Licencia: CC0 (dominio público), sin atribución obligatoria.
- Por qué: pedido de Jacobo ("que lea la hora del dispositivo, pero que permita cambiarlo").

**D-032 · 2026-11-04 · Que el edificio se lea como hotel**
- Decisión: marquesina con el nombre del hotel (sale de `tokens.json`), puerta de vidrio, apliques, materas, balcones con matas en las unidades con balcón y lobby siempre iluminado.
- Por qué: Jacobo: "no parece un hotel, parece un edificio X".

**D-033 · 2026-11-04 · Vista desde la ventana**
- Decisión: al elegir una unidad en la fachada, "Ver la vista" renderiza el entorno desde su ventana (a 1,65 m de altura y 0,6 m afuera del vidrio) y lo muestra como imagen ilustrativa.
- Por qué: es el gancho del extra por vista. El penthouse ve por encima de los vecinos y el estudio no.
- Detalle: los vecinos y árboles del corredor de vista de cada fachada viven en una capa (`VIEW_ONLY_LAYER`) que la cámara de la fachada no ve pero la de la ventana sí. Así la fachada se ve limpia y la vista desde adentro no muestra un lote vacío.

**D-034 · 2026-11-04 · La maqueta de la unidad aparece dentro del edificio**
- Decisión: la maqueta (`planToMesh`: paredes de 2,6 m con vanos reales, pisos por espacio, vidrio y muebles) se ubica a escala real sobre la losa de su piso. Al entrar a la unidad la cámara baja hacia ella, el edificio se desvanece (tras el fundido se oculta el grupo entero para que no proyecte sombra) y el fondo pasa a un estudio neutro, donde el entorno deja de renderizarse. Los espacios se tocan en la maqueta o en sus etiquetas. El detalle del espacio acerca la cámara y muestra un panel con la galería.
- Por qué: "piso → unidad → espacio" se lee como un acercamiento continuo y no como un cambio de pantalla. Solo se monta la maqueta de la unidad actual.

**D-035 · 2026-11-04 · `?hora=` para fijar la hora del día**
- Decisión: `?hora=0..23` fuerza la hora de la escena (si no, la del dispositivo). Las capturas usan `?hora=15` y `?hora=21`.
- Por qué: congelar el reloj del navegador en las pruebas deja las animaciones de GSAP a medias (mide el tiempo con `Date.now`). También sirve para mostrar la demo de noche a cualquier hora.

**D-036 · 2026-11-04 · 360° propio en la misma escena, no Photo Sphere Viewer** (reemplaza la fila 360° de ARQUITECTURA §2)
- Decisión: el panorama es una esfera con la imagen equirectangular alrededor del punto de vista del espacio, dentro del mismo Canvas. Al entrar a un espacio la cámara se para a 1,5 m, mira hacia la abertura vidriada más ancha (`Media.yaw`), se abre a 75° de campo y la esfera se funde sobre la maqueta. Los controles pasan a "mirar alrededor" y los hotspots a espacios vecinos son enlaces HTML proyectados. Hay un interruptor 360°/Maqueta.
- Por qué: Photo Sphere Viewer 5.15 exige three `^0.185.1` (solo 0.185.x) y usamos 0.187, lo que significaría dos copias de three o un peer roto. Además, en la misma escena el fundido "maqueta → 360°" de DISENO.md es literal y no hay un segundo contexto WebGL.
- Pendiente: teselas para zoom en 360° de alta resolución cuando haya capturas reales (bloque 5 / Fase 1).

**D-037 · 2026-11-04 · Panoramas placeholder con geometría real**
- Decisión: `pipeline/panos.mjs` genera un equirectangular SVG por espacio a partir de su polígono y de los vanos del plano. Desde el punto de vista, piso, techo, paredes, ventanas, puertas y puertas corredizas vidriadas caen donde caerían en una foto 360°. También genera los hotspots (yaw hacia el centro de cada espacio vecino) y la mirada inicial. Las unidades con el mismo plano comparten panorama.
- Por qué: sin renders de Blender todavía (bloque 5) el visor 360° queda probado con geometría creíble; en el bloque 5 solo se cambian las imágenes.

**D-038 · 2026-11-04 · Interfaz despejada, clic directo en la habitación y animaciones de cajón y diafragma**
- Decisión: sobre la escena solo quedan el nombre del hotel, el selector de pisos (solo números), el selector de fachada compacto con día/noche y Reservar. Se quitaron la tarjeta "Elige un piso" y el listado de unidades: la unidad se elige tocando su ventana, que entra directo a la maqueta con la transición de cámara. Los hotspots son puntos (el nombre aparece al pasar). El piso elegido sale como un cajón (5 m, desaceleración) y vuelve a entrar antes de que salga el siguiente. El giro entre fachadas dura 2,6 s con curva seno. "Ver la vista desde la ventana" está en el panel de la unidad y se abre y cierra con un diafragma de cámara. Con movimiento reducido, los vuelos de cámara se reemplazan por un fundido de 0,5 s en vez de un salto seco.
- Por qué: revisión de Jacobo en la demo publicada ("pantalla excesivamente saturada", "no veo el hotel en su esplendor", "debería poder entrar tocando la habitación").
- También se corrigió: el fondo se quedaba desenfocado porque la amortiguación de los controles movía la cámara fracciones mínimas (ahora se compara con tolerancia), y en un piso elegido tocar una ventana no hacía nada.

**D-039 · 2026-11-04 · Ganchos de venta del bloque 6**
- Decisión: (1) Reservar abre una hoja con llegada, salida y huéspedes; calcula noches × tarifa (marcada como simulada) y arma el WhatsApp con todo. (2) "Elige tu unidad exacta": las unidades de la misma categoría con un alzado esquemático, la diferencia de precio y la vista. (3) `/comparar`: una columna por categoría con plano, datos comparables y la mejor en cada fila destacada. (4) `/panel`: métricas simuladas y deterministas para el gerente, con la comisión de OTA ahorrada como cifra principal; sin barra de reserva.
- Por qué: PRODUCTO.md, el argumento principal es la reserva directa y el ahorro de comisión, y el extra por vista como ingreso.

**D-040 · 2026-11-04 · Renders del bloque 5 aplazados hasta el primer cliente**
- Decisión: no se hacen renders de Blender para la demo. Las fotos siguen como ilustraciones de línea y los 360° como placeholders con geometría real (D-037). Con el primer cliente se capturan fotos y 360° reales (cámara alquilada, CONTENIDO.md §8) y solo se reemplazan los archivos de `media/`; el visor no cambia.
- Por qué: Blender no corre en el equipo de Jacobo. El edificio, la fachada y la maqueta ya muestran el valor; las fotos reales del cliente son las que más convencen.
- Pendiente: el pipeline de compresión (`optimize-images`, `tile-pano`) se hace cuando lleguen las primeras capturas reales.

**D-041 · 2026-11-04 · Planta del piso dentro del cajón**
- Decisión: cada piso tiene su plano SVG (`Level.plan`: pasillo, núcleo, unidades; `data-label` para lo que no es unidad ni zona común). Al elegir el piso, el cajón sale y luego la fachada de ese piso se retira (queda la losa) y aparece la planta en corte (muros de 1,1 m). Las unidades de la demo van en madera, con su nombre y precio, y se pueden tocar para entrar; las demás van en gris. En modo lista, la página del piso muestra la misma planta en 2D. La validación exige que cada unidad del piso tenga su polígono.
- Por qué: pedido de Jacobo ("las paredes de los pasillos... una visión del piso"). Es el "elige tu unidad exacta" sobre el mapa del piso (PRODUCTO.md, paso 7).

**D-042 · 2026-11-04 · Miradores en 360° en vivo (terraza)**
- Decisión: las zonas comunes pueden tener `viewpoints` (posición y mirada inicial). Desde la ficha de la terraza, "Mirar desde aquí (360°)" lleva la cámara al punto, a la altura de los ojos, con gran angular y controles de mirar alrededor. Se ve en vivo, de día o de noche, y los vecinos del corredor de vista aparecen. Las flechas pasan entre los miradores (cerros, ciudad, occidente). Los demás controles se ocultan (variante `viewpoint:`).
- Por qué: pedido de Jacobo ("la terraza con vista 360° desde puntos estratégicos"). No requiere renders: usa la misma escena. Con el cliente real se suman sus 360° capturados.

**D-043 · 2026-11-05 · Entrada de marca solo con CSS, una vez por sesión**
- Decisión: al llegar a la portada del hotel, el nombre sube letra por letra sobre una niebla en movimiento, aparece el lema y la cortina se abre (2,9 s). Solo CSS, sin Rive ni GSAP en el JS inicial. Se ve una vez por sesión (`sessionStorage`); un script en línea la oculta antes de pintar si ya se vio, así que no parpadea. Botón "Saltar" siempre visible y, con movimiento reducido, un fundido corto. Vive en el layout, encima de la barra de reserva y debajo del banner de hotel ficticio, y solo aparece si se entra por la portada.
- Por qué: el JS inicial está en 159 KB de 180 y Rive sumaría su runtime. El efecto es tipográfico y CSS alcanza.

**D-044 · 2026-11-05 · Muebles armados por piezas, acabados de piso y lobby propio**
- Decisión: cada `data-item` del plano se arma con varias piezas low-poly agrupadas por material (`components/plan/furniture.ts`): la cama con base, colchón, cabecero, almohadas y pie de cama; el sofá con espaldar, brazos y cojines; las mesas y sillas con patas; además materas, lámparas, tapetes, escalera y ascensores. `data-back="n|s|e|w"` indica el lado del respaldo; si falta, se deduce de la pared más cercana. Los polígonos de espacios aceptan `data-finish` (madera, piedra, baldosa, alfombra, concreto, deck). El piso 1 deja de repetir la retícula de los pisos tipo: es un lobby abierto con recepción, sala, café con barra, cowork con cabinas, baños y equipaje. Todos los pisos y las tres unidades de la demo quedan amoblados.
- Por qué: pedido de Jacobo ("más diseño y un pequeño amoblado"; "la portería se ve igual a los demás pisos"). Los muebles son contenido (SVG por hotel), no código. Se dibujan en unas 11 llamadas por planta y la planta cerrada no se dibuja.

**D-045 · 2026-11-05 · Inglés aparcado**
- Decisión: no se hace i18n en la Fase 0. La interfaz sigue solo en español.
- Por qué: todos los prospectos son colombianos, y traducir solo la interfaz dejaría el contenido del hotel en español. Se retoma cuando un cliente tenga huéspedes extranjeros y entregue su contenido en inglés.

**D-046 · 2026-11-05 · En la demo, el 360° se recorre por dentro de la maqueta amoblada**
- Decisión: si `hotel.isDemo`, el 360° de cada espacio no muestra la imagen de muestra: la cámara se para a 1,5 m dentro de la maqueta amoblada, con cielo raso (solo visible desde abajo) y la ciudad por las ventanas. Un hotel real muestra sus fotos 360° capturadas.
- Por qué: pedido de Jacobo ("que en el tour 3D también se vea el amueblado, para la demo"). Los 360° de muestra eran planos y no vendían el espacio. Es ilustrativo, como todo el contenido de la demo.

**D-047 · 2026-11-05 · Unidades tipo (`sameAs`) y todas las habitaciones tocables**
- Decisión: una unidad puede declararse `{"sameAs": "201", "id": "202", ...}`. Hereda plano, espacios y fotos, y solo cambia número, piso, ventanas, vista, precio y destacado (`lib/content.ts` la expande y valida). Niebla Alta pasa de 5 a 21 unidades: todas las de la planta se tocan, tienen página, luz en su ventana y precio por piso. "Elige tu unidad exacta" muestra la misma columna del edificio (mismas ventanas en otros pisos) y cuenta aparte las del mismo tipo en otras fachadas.
- Por qué: pedido de Jacobo ("debería tener TODAS LAS HABITACIONES del hotel, y uno debe darle clic"). Un hotel real tiene muchas habitaciones iguales: se describe una y se listan las demás.

**D-048 · 2026-11-05 · Guía del recorrido y menos texto sobre la escena**
- Decisión: la primera vez en el edificio aparece una tarjeta con tres pasos y "Empezar". Después hay una pista corta por pantalla ("Toca una habitación para entrar", "Arrastra para mirar alrededor"), una vez por sesión, que se va al interactuar. Para limpiar la escena: el panel del piso ya no lista unidades (solo el resumen, "5 habitaciones · desde…"); las etiquetas de las habitaciones en la planta aparecen solo bajo el puntero o con el foco del teclado; en móvil, el panel de la unidad empieza recogido (nombre y precio) y se quitaron los botones de espacios que repetían las etiquetas de la maqueta.
- Por qué: retroalimentación de las primeras personas que lo probaron: "la gente no sabe usarlo" y "en celular se ve saturado".

**D-049 · 2026-11-05 · Luz de la planta, maqueta abierta, límites de cámara y fondo oscuro de la unidad**
- Decisión:
  - La planta del piso abierto tiene muros oscuros en corte (como el relleno de un plano) y, de noche, luz interior cálida. Antes dependía del sol y la hora: blanca sobre blanco de día, casi negra de noche.
  - Al ver un espacio en modo maqueta, muros y muebles bajan a 1,15 m. El corte se hace en el GPU y también recorta las sombras. La cámara mira más desde arriba (38°), así que los muros ya no tapan espacios pequeños como la cocina.
  - El acercamiento y la inclinación quedan limitados alrededor del encuadre de cada vista (65 % a 130 % de la distancia).
  - El fondo de estudio de la unidad pasa de hueso a carbón cálido, para que los muros claros se lean.
- Por qué: los primeros usuarios vieron la planta "a veces blanca, a veces negra", la cocina tapada por los muros, un zoom que dejaba ver el vacío del fondo y muros blancos sobre fondo blanco.

**D-050 · 2026-11-05 · Entrar a una habitación, fondo sin negro, crepúsculo y acabados de la unidad**
- Decisión:
  - Al tocar una habitación (ventana o planta), su luz se enciende y se queda 0,75 s con el nombre antes de la transición de cámara. La página se precarga en ese momento y tocar el vacío cancela.
  - El fondo nítido usa MSAA solo si el GPU tiene `EXT_color_buffer_float`, y se vuelve a pintar al cambiar de tamaño. En varios celulares salía negro al quitarse el desenfoque.
  - El HDRI cambia de día a noche a mitad del crepúsculo, con una caída suave de su intensidad (antes saltaba al tocar el botón).
  - Unidad con pañete procedural, zócalo, corte oscuro, piso de tablas (baldosa en baño y cocina) y la puerta de entrada cerrada (por la puerta ya no se ve la calle).
  - En el recorrido por dentro, el cielo raso hace sombra y bajan el relleno y el entorno: la luz entra por las ventanas.
- Por qué: retroalimentación de Jacobo después de probarlo en el celular.

**D-051 · 2026-11-07 · Estabilidad del 3D en celular y precarga por intención**
- Decisión:
  - Sombras y detalle se deciden una vez al montar la escena. En marcha solo baja la resolución (DPR), nunca vuelve a subir y nunca durante una transición. Antes el monitor de rendimiento prendía y apagaba sombras y resolución en plena animación: tirones, colores dañados y el fondo vaciado (negro).
  - La fachada del piso abierto se oculta del todo cuando termina de retirarse. Las ventanas, con opacidad 0, seguían escribiendo profundidad y tapaban a ratos la planta ("el piso se rompe").
  - Fondo: se comprueba que el GPU pueda dibujar en half float (si no, 8 bits), los píxeles NaN/Inf se limpian antes del desenfoque (salían manchas negras) y el fondo se vuelve a pintar si el contexto WebGL se reinicia.
  - Los shaders de la planta y de la maqueta se compilan con la escena quieta, no en plena animación. Las plantas amobladas se arman en tiempo libre después del arranque.
  - En táctil, el JS del 3D y el HDRI se precargan con el primer toque o desplazamiento, no en tiempo ocioso (evaluar three.js bloqueaba ~1 s el hilo de un celular lento). En escritorio sigue en ocio.
- Por qué: Jacobo vio en su celular el piso trabado, partes de la planta que desaparecían, colores dañados y el desenfoque que se volvía negro.

**D-052 · 2026-11-07 · Telón de carga, cualquier habitación, transiciones sin corte, panel plegable y barandas**
- Decisión:
  - La entrada de marca deja la portada y pasa a ser el telón de carga del 3D (edificio, piso y unidad). El nombre sube sobre la niebla mientras carga y la cortina se abre cuando la escena está lista: ya no se ve la lista de respaldo "a medio cargar". Se anima la primera vez de la sesión; después muestra el nombre quieto. Como máximo dura 20 s. No tapa si no hay 3D o mientras se pregunta si se quiere.
  - Con un piso abierto, solo su planta recibe toques. La fachada oculta y los pisos de encima, casi transparentes, se quedaban con el clic y la habitación no abría. Al tocarla, su piso pulsa con un brillo cálido mientras se sostiene antes de entrar.
  - Transiciones: el fondo de estudio entra al empezar el vuelo, no al final (antes se veía la ciudad pixelada y luego otro fundido). El desenfoque usa más resolución. Con movimiento reducido, el lente y todo lo demás cambian en el negro del fundido, que se sostiene 0,35 s.
  - El panel del espacio se pliega también en escritorio y empieza recogido, como un panel desplegable.
  - Balcones y terrazas de la maqueta llevan baranda (sardinel, vidrio y pasamanos) en los bordes que no dan contra un muro.
- Por qué: retroalimentación de Jacobo probando la demo publicada (incluido un PC con las animaciones del sistema apagadas).

**D-053 · 2026-11-08 · Página de Antesala, sitio completo del hotel y fotos desde la escena 3D**
- Decisión:
  - La raíz (`/`) es la página comercial de Antesala para gerentes: el problema de la comisión, cómo funciona con capturas reales del recorrido en celular, lo que gana el hotel, "¿tu hotel no tiene página?", cómo empezamos el piloto, preguntas y WhatsApp. No publica precios del piloto. Los datos de contacto de Antesala viven en `lib/antesala.ts`.
  - La portada del hotel (`/h/<slug>`) es un sitio web completo para quien no tiene página propia: portada con el edificio, datos clave, invitación al recorrido, habitaciones por categoría (precio desde, área, capacidad), edificio y servicios, ubicación, estadía y políticas, preguntas y cierre de reserva. Todo sale del contenido; el nuevo `hotel.info` (opcional) trae dirección, alrededores, horarios, servicios, políticas y preguntas. Cada sección aparece solo si hay con qué llenarla.
  - Fotos ilustrativas tomadas de la propia escena 3D (`pnpm renders`): fachada de día y de noche, un piso abierto y cada espacio de las unidades completas visto por dentro. Se registran en `hotel.json` como `fidelity: "ilustrativa"` y pasan a ser la primera foto de cada galería. `pnpm producto` saca las capturas del recorrido para la página de Antesala.
- Por qué: pedido de Jacobo ("que se vea profesional, también para los que no tienen página web"). Las galerías con imágenes de muestra eran lo único que seguía pareciendo placeholder (criterio "se ve premium"). Usar la escena evita depender de Blender (D-040) y es honesto: es el mismo hotel ilustrativo.

**D-054 · 2026-11-08 · Habitaciones ocupadas (simulado en la demo)**
- Decisión: una unidad puede marcarse `"occupied": true` en `hotel.json` (también las copias de una unidad tipo). De noche, las ventanas de las habitaciones del hotel están encendidas solo si están ocupadas; las ventanas que no son habitaciones siguen encendidas al azar. Una ocupada se puede recorrer completa, pero:
  - en la planta tiene un color apagado y su etiqueta dice "Ocupada";
  - en el panel y en su página aparece "Ocupada en estas fechas" con la alternativa libre más parecida (mismo tipo, misma columna de ventanas, piso más cercano);
  - la barra cambia "Reservar" por "Ver la … libre".
  "Elige tu unidad exacta" la marca como ocupada. En la demo hay 8 de 21 ocupadas.
- Por qué: pedido de Jacobo ("¿por qué están prendidas algunas? deberían ser las vendidas o alquiladas"). Así la luz de noche dice algo y la demo muestra cómo se maneja la disponibilidad, sin quitarle al huésped la posibilidad de mirar.

**D-055 · 2026-11-08 · Rediseño de la página de Antesala**
- Decisión:
  - Hero oscuro a pantalla completa con el edificio de noche y un celular que pasa solo por los cuatro pasos (CSS; quieto con movimiento reducido). Navegación flotante en cápsula de vidrio, que se lee sobre fondo claro y oscuro.
  - Secciones numeradas (01 a 07) que alternan claro y oscuro: el problema con "hoy en la plataforma / con Antesala", cómo funciona, una galería tipo bento con las fotos del hotel, comparador día/noche, lo que gana el hotel, calculadora de ahorro de comisión, sin página web, cómo empezamos, preguntas y cierre.
  - Aparición suave al hacer scroll con `animation-timeline: view()` (solo CSS; sin efecto donde no se soporta o con movimiento reducido).
  - La calculadora es una estimación con los datos del gerente y se dice así en pantalla.
- Por qué: Jacobo quería que la página se viera mejor en general. Lo que más pesa es mostrar el producto real (fotos y capturas) con más presencia, y el argumento económico (la calculadora).

**D-056 · 2026-11-08 · Edificio real desde el catastro de Bogotá**
- Decisión: `pnpm catastro <slug> --via "CL 158" --placa "93A 37"` encuentra la placa, el lote y la construcción en los servicios REST del catastro (UAECD, datos abiertos) y escribe la huella exacta (en metros, simplificada y ortogonalizada) y el número de pisos en `hotel.json`. Las construcciones vecinas, con sus pisos, y las calles de OpenStreetMap van a `media/context.json`, que la escena pide aparte y usa en lugar de los vecinos inventados.
- Por qué: Google 3D Tiles prohíbe extraer o medir la geometría; el catastro es oficial, exacto, gratis y abierto.

**D-057 · 2026-11-08 · Oferta por hotel: noche, mes o venta**
- Decisión: `hotel.offer` cambia el precio ("/ noche", "/ mes" o nada), el botón ("Reservar" o "Agendar visita" por WhatsApp con la unidad escrita) y cómo se llama una unidad no disponible (ocupada, arrendado, vendido).
- Por qué: el segundo demo (Akuare) es un edificio de apartamentos en venta, y abre el mercado de constructoras.

**D-058 · 2026-11-08 · Demo Akuare y peso de la escena**
- Decisión: segundo demo con el edificio real de la Calle 158 # 93A-37 (Suba Salitre): torre de 35 × 20 m y 5 pisos del catastro, 37 apartamentos ilustrativos (esquineros de 3 alcobas y medianeros de 2) sobre esa huella, modo venta, banner "Demostración no oficial". Para que una página no cargue todos los planos, cada plano de unidad viaja una vez y las plantas de piso se piden aparte desde la escena (página de 359 a 88 KB).
- Por qué: pedido de Jacobo; un edificio que conoce, con datos públicos. Los interiores son inventados porque no hay planos públicos.

**D-059 · 2026-11-08 · Primer piso residencial y cubierta plana**
- Decisión: `style.ground: "residencial"` dibuja hacia la calle garajes con persiana, un local con vitrina y una puerta pequeña con placa, sin marquesina de hotel; la planta del piso 1 de Akuare se alinea con eso (parqueaderos, local, portería; salón social atrás).
- Por qué: la fachada real de Akuare (Street View, mostrada por Jacobo) no tiene lobby de hotel.
- Ampliación (2026-11-12): `style.roof: "plana"` quita la pérgola de madera de la cubierta (por defecto `"terraza"`, con pérgola). Akuare la usa porque el edificio real no tiene pérgola.

**D-060 · 2026-11-10 · Modo renders y mercado de constructoras (propuesta)**
- Decisión propuesta: agregar al visor un modo basado en imágenes (portada con render y puntos, video de transición, planta cenital como imagen con unidades disponibles y vendidas, 360°) que conviva con el 3D en vivo. Ofrecerlo primero a constructoras con proyectos sobre planos, que ya tienen renders.
- Por qué: el referente que vio Jacobo (Urbania, cliente PROACO) se ve fotográfico porque usa renders de estudio, no 3D en tiempo real. El 3D por código no va a alcanzar esa calidad; el contenido sí. Las constructoras ya pagan por ese contenido. Pendiente de que Jacobo lo apruebe.

**D-061 · 2026-11-10 · Página web como servicio y empresa MamutHerd S.A.S.**
- Decisión: además del recorrido, se ofrece hacer la página web a quien no la tiene (tercer mercado). La página de Antesala lo dice como servicio ("Te hacemos tu página web"; se puede empezar solo con la página). Antesala es un producto de MamutHerd S.A.S.: aparece en el pie de la página de Antesala y en la documentación de contratos. En las páginas de los hoteles sigue solo el discreto "con tecnología de Antesala".
- Por qué: pedido de Jacobo. Muchos prospectos venden solo por plataformas; la página es una venta más pequeña y más fácil que abre la puerta al recorrido.

**D-062 · 2026-11-11 · Identidad visual de Antesala**
- Decisión: logo "ranura de luz" (dos pilares y una línea de luz) en `components/brand/AntesalaLogo.tsx` y `public/brand/`; favicon con el símbolo pequeño. Azul noche #111B33 (≈60 %), marfil #F1EEE7 (≈30 %), champán #D2B88C (≈10 %); Cinzel para el logo y los titulares en mayúsculas, Cormorant Garamond itálica para las frases y Jost para el texto; esquinas de 2 px; colores planos. Firma "Un producto de Mamut Herd" (razón social MamutHerd S.A.S.). Solo en las páginas de Antesala; las de los hoteles mantienen la marca de cada hotel. Manual y tokens en `docs/WEB-ANTESALA.md` y `docs/identidad/`.
- Por qué: identidad definida por Jacobo en otra conversación (su D-012).

**D-063 · 2026-11-11 · Web de Antesala desde el boceto, con dos modos**
- Decisión: la raíz porta el boceto (`antesala-preview`): intro de los pilares, recorrido con escenario fijo (edificio, piso, unidad, plano, espacio, reserva) con datos reales de Niebla Alta (Suite 502), "Así se entra" (cuatro clips encadenados de la calle al balcón que avanzan con el scroll), demos (Niebla Alta y Akuare), para su hotel (con "se la hacemos" y la calculadora), cómo trabajamos, precios de referencia, Mamut Herd, preguntas y cotización por WhatsApp o correo (sin backend).
  - **Modo cine:** edificio 3D (three.js cargado aparte) y video. Clips re-codificados con un cuadro clave por cuadro (720 y 1280 px) en `public/demo/video/`.
  - **Modo ligero:** sin three.js ni video. El recorrido es un alzado sobre papel con cotas y trazos que se dibujan en cada paso, y la película pasa con fotos, acercamiento lento y trazos de plano. Se elige solo (ahorro de datos, 2G/3G, poca memoria) y se cambia con el botón del menú.
  - El 3D del modo cine baja el azul: caras veladas, el edificio se lee por sus trazos champán.
- Por qué: pedido de Jacobo; el boceto es la referencia y está sujeto a cambios. Los dos modos dejan que la página funcione con poca conexión.

**D-064 · 2026-11-11 · Sombras congeladas con un piso abierto**
- Decisión: con un piso abierto, el mapa de sombras se calcula una vez cuando termina de salir el cajón y se congela; al volver al edificio se calcula en cada cuadro. Se congela en lugar de apagar la luz para no recompilar materiales en plena transición.
- Por qué: propuesta de Jacobo; las sombras no aportan con el piso abierto y cuestan en celular.

**D-065 · 2026-11-12 · Bloque 9 aprobado: portada con puntos, video de transición y planta con disponibilidad**
- Decisión: Jacobo aprueba D-060. Primera entrega:
  - La portada del hotel puede llevar puntos tocables sobre la foto (`site.cover`). Al tocar uno con video, pasa el clip a pantalla completa y entra al piso o a la unidad. Sin video con movimiento reducido, ahorro de datos o modo ligero.
  - La planta del piso pinta cada unidad según su disponibilidad (verde libre, terracota ocupada o vendida) y muestra la leyenda.
  - ~~En Niebla Alta, las fotos de Higgsfield pasan a ser la portada…~~ Corregido el mismo día: las fotos y los videos de Higgsfield son de la página de Antesala, no de Niebla Alta (Jacobo). Niebla Alta vuelve a sus renders y al ladrillo; sus puntos de portada van sobre su propio render y sin video. La tarjeta de Niebla Alta en la página de Antesala muestra su planta del piso 5 con libres y ocupadas.
  - Quedan pendientes los assets pesados en R2 y la demo de constructora con contenido generado.
- Por qué: la demo mostraba la foto bonita en la página de Antesala pero, al entrar, la captura del 3D. El contenido fotográfico es lo que hace que se vea vendible (D-060).

**D-066 · 2026-11-12 · Espacio enfocado en la maqueta y controles en las esquinas**
- Decisión:
  - Al elegir un espacio en la maqueta, lo que queda fuera de su rectángulo se corta cada vez más bajo hasta hundirse en el piso, y solo queda ese espacio con su etiqueta. La cámara lo encuadra según su tamaño. Se hace en el shader (recorte por posición), porque muros y muebles son mallas unidas.
  - En escritorio, la barra de reserva va en la esquina inferior derecha y el selector de fachada en la izquierda. En celular siguen abajo y centrados. La barra sigue siempre visible.
- Por qué: pedidos de Jacobo. Los demás espacios distraían, y la barra centrada tapaba el edificio y los clics.

**D-067 · 2026-11-12 · Las animaciones no se apagan con el movimiento reducido del sistema**
- Decisión: el sitio deja de seguir `prefers-reduced-motion`.
  - Se quitó la regla global que llevaba todas las animaciones y transiciones a 0 ms.
  - `useReducedMotion` devuelve siempre falso, y la intro, el recorrido y la cámara 3D usan su movimiento normal.
  - Quien quiera menos movimiento tiene el modo ligero (sin 3D ni video; `lessMotion()` en `lib/motion.ts`).
  - Reemplaza la última frase de la regla 8 de CLAUDE.md.
- Por qué: el equipo de Jacobo tiene apagados los "efectos de animación" de Windows, algo muy común, y veía todo a saltos: cortes sin fundido y cámara sin transición. Sus clientes probablemente también. Riesgo aceptado: quien activa esa opción por mareo ve movimiento; por eso se mantienen los movimientos suaves y está el modo ligero.

**D-068 · 2026-11-12 · Video con inercia, mosaico de espacios y bloom al desplazarse rápido**
- Decisión:
  - En "Así se entra", el scroll da la meta y el video la persigue con inercia (~0,35 s), con un cuadro a la vez; la sección pasa a 620svh.
  - El paso 5 del recorrido muestra un mosaico con todos los espacios, que entran uno tras otro.
  - ~~Al desplazarse rápido se abre una ranura de luz cálida (bloom).~~ Quitado el mismo día: a Jacobo no le gustó.
  - El plano del paso 4 se dimensiona por el alto disponible.
- Por qué: con la rueda del mouse el scroll avanza a saltos de ~100 px y el video saltaba de la calle al lobby en un cuadro. Una sola foto no explicaba "cada espacio". Lo demás, pedidos de Jacobo.

**D-069 · 2026-11-12 · Tres paquetes con ejemplo y "a la medida"**
- Decisión (Jacobo eligió la propuesta):
  - **Esencial:** fotos y 360° por espacio con botón de reserva, sin 3D.
  - **Inmersivo:** lo de Niebla Alta (edificio 3D, pisos, planos, maqueta amoblada).
  - **Premium:** Inmersivo más producción visual (fotos profesionales, video de entrada, portada con puntos).
  - Cada uno con "Ver ejemplo".
  - Corporativo sale de la grilla y queda "¿Varias sedes o una cadena? Hablemos", sin precio.
  - "Más elegido para empezar" pasa a "Recomendado para empezar": todavía no hay clientes.
- Por qué: Premium ("3D avanzado") y Corporativo no correspondían a nada construido ni planeado; cada paquete tiene que poder mostrarse.

**D-070 · 2026-11-12 · Higgsfield: el lote se genera en la web; el MCP para probar y traer resultados**
- Decisión:
  - Las imágenes y los videos del modo Premium se generan en la web de Higgsfield con el kit (referencias numeradas y prompts).
  - El MCP se usa para la prueba de calibración y para traer los resultados al repo; leer generaciones no gasta créditos.
  - Todo lo aprobado se guarda en el repo (WebP en `media/premium/`) con su registro, para no depender de Higgsfield.
- Por qué: por el MCP cada imagen cuesta unos 2 créditos y cada video unos 12,5; el ilimitado del plan Ultra no aplica por ahí. El plan completo serían unos 150 créditos.

**D-071 · 2026-11-12 · Fotos Premium en las demos y fotos que se pueden mirar**
- Decisión:
  - Las 30 fotos generadas con Higgsfield (desde los renders del propio 3D) quedan como **primera foto** de cada espacio, de las zonas comunes y, en Niebla Alta, de la portada. Los puntos de la portada se recalibraron sobre la foto nueva.
  - La foto de cada espacio se puede **mirar**: es un poco más grande que el marco y se mueve arrastrando o inclinando el celular, con perspectiva e inercia. Al abrir se mueve sola un momento. No es un 360° (`components/gallery/LookImage.tsx`).
  - Akuare: solo interiores. La fachada espera las fotos de Jacobo. Su balcón del 102 usa la sala vista desde el balcón.
  - El selector "Ver como: Esencial · Inmersivo · Premium" queda pendiente: por ahora las fotos premium se ven en todos los niveles.
- Por qué: pedido de Jacobo. Las fotos coinciden con la maqueta y cambian por completo cómo se ve la demo; "mover la cámara" sin dar la vuelta completa basta para la sensación de estar ahí.

**D-072 · 2026-11-12 · Medios por nivel (`tier: "premium"`)**
- Decisión: `Media.tier?: "premium"` marca los medios que solo se ven en el nivel Premium. Las fotos de Higgsfield ya están marcadas. El selector de nivel queda para cuando exista el 3D realista (D-074); mientras tanto las fotos se ven en todos los niveles.
- Por qué: un selector con dos niveles casi iguales no explica la diferencia de precio.

**D-073 · 2026-11-12 · Fuera "Así se entra" de la página de Antesala**
- Decisión: se quita la sección de video con scroll. El componente queda en el repo (`components/producto/Pelicula.tsx`) por si se reutiliza. "Ver ejemplo" de Premium apunta a la portada de Niebla Alta.
- Por qué: Jacobo no le vio razón de ser; era la sección más pesada y la que más fallaba.

**D-074 · 2026-11-12 · El nivel Premium es un 3D realista con luz horneada en Blender**
- Decisión: el realismo se logra en el mismo 3D interactivo, sin cambiar entre 3D y foto: materiales reales y luz de Cycles horneada en texturas (GLB), con Blender local manejado por el MCP `/use-blender` de Higgsfield. También da los 360° fotográficos. Plan: `docs/PLAN-REALISTA.md`.
- Por qué: Jacobo: "si el realista no sirve, no hay producto: no podemos vender un plan que no existe". Las fotos encima del 3D se descartaron porque el cambio entre uno y otro se ve feo. Los splats y el 3D desde una imagen no dejan abrir pisos.

**D-075 · 2026-11-12 · Selector de nivel y 3D realista por unidad**
- Decisión:
  - Las demos con contenido Premium muestran en la banda superior **"Ver como: Esencial · Inmersivo · Premium"** (`components/hotel/Nivel.tsx`). El nivel se guarda en la sesión y `?nivel=` lo fija desde un enlace; por defecto, Premium.
  - **Esencial:** sin 3D (lista con fotos y 360°) y sin medios premium.
  - **Inmersivo:** el 3D por código y los renders, sin medios premium.
  - **Premium:** la maqueta horneada en Blender (`Unit.realista`), las fotos profesionales y la portada con puntos.
  - Los "Ver ejemplo" de los precios abren cada nivel.
  - Las unidades tipo se hornean en lote (`pipeline/realista/lote.py`): exportar, amoblar y hornear, optimizar y registrar.
  - La fachada realista del edificio queda para otra sesión: sus ventanas encendidas y sus pisos que se abren están hechos por código y hay que rehacerlos con cuidado.
- Por qué: Jacobo va a vender a hoteles de todas las gamas y necesita los tres niveles visibles y distintos, con Premium que se vea premium.


**D-076 · 2026-11-13 · Premium completo: planta del piso horneada, entorno apagado y 360° en el punto despejado**
- Decisión:
  - **Planta del piso abierto:** en Premium también se hornea (`Level.realista`, `pipeline/realista/lote_plantas.py` con `PLANTA=1`). Corte a 1,1 m: sin cortinas ni cuadros, y los muebles y vidrios altos se recortan a esa altura. Los pisos con la misma planta (salvo los números) comparten el GLB: en Niebla Alta, piso 1, tipo 2–5 y piso 6. La disponibilidad sigue en el visor: las ocupadas llevan un velo gris y el brillo al pasar el mouse no cambia.
  - **Entorno:** en Premium los vecinos pierden el color (`NEIGHBOR_MUTE`) para que mande el edificio horneado.
  - **360° en vivo:** la cámara se ubica en el punto del cuarto más despejado de los muros (grilla dentro del polígono) y, entre esos, el más lejos de la ventana. Antes salía de la caja del espacio y en cuartos en L quedaba entre muros.
- Por qué: en la revisión de Premium, el piso abierto era el paso más usado y el único que no se veía realista. El 360° del dormitorio del Penthouse se rompía (Jacobo, 2026-11-13).

**D-077 · 2026-11-13 · Coherencia fachada ↔ plano como regla y como validación**
- Decisión:
  - Regla 9 de `CLAUDE.md` y lista de revisión en `docs/CONTENIDO.md` §9.
  - El build falla si las ventanas que la fachada le marca a una unidad no son las aberturas del plano hacia afuera.
  - Las copias de una unidad tipo pueden usar una variante del plano (`plan` y `realista`), p. ej. el estudio entre medianeras.
  - Niebla Alta corregida:
    - Suite 402: 3 aberturas al frente con el balcón en el medio, y 2 al costado.
    - Penthouse: 5 al frente.
    - Estudio de esquina: 2 al costado.
    - Planta tipo: una ventana por módulo.
  - Akuare (tres alcobas): de 4 a 6 aberturas.
- Por qué: Jacobo vio que la 402 tenía 3 ventanas afuera y 2 en el plano. Con clientes, una diferencia así pone en duda todo lo demás.

**D-078 · 2026-11-13 · La portada del hotel como la web de un hotel real**
- Decisión:
  - Encabezado fijo con secciones, "Recorrido 3D" y "Reservar".
  - Portada a pantalla completa con una franja "Llegada · Salida · Huéspedes · Consultar disponibilidad" que termina en WhatsApp.
  - Habitaciones en filas editoriales, zonas comunes con foto, servicios con íconos por palabra clave, ubicación, preguntas, cierre de reserva directa y pie con contacto. Todo sale de `hotel.json`.
  - El botón de reservar es un rectángulo oscuro en mayúsculas espaciadas, sin globo de chat ni vidrio.
  - La barra de reserva va sólida de borde a borde en celular. En escritorio va en una esquina sobre el 3D, y en las demás páginas la reemplaza el encabezado.
- Por qué: Jacobo: "que aparezca un hotel de verdad profesional, diseñada para vender"; el botón anterior "se veía muy IA".

**D-079 · 2026-11-13 · Página de Antesala: tema oscuro, maqueta en el paso 3 y calculadora simple**
- Decisión:
  - **Tema oscuro:** botón Claro/Oscuro junto a Cine/Ligero. Sin elección guardada sigue al sistema; se aplica antes de pintar.
  - **Paso 3 del recorrido:** una maqueta sencilla del piso, con la unidad resaltada.
  - **Paso 4:** el plano abre la demo en otra pestaña.
  - **Calculadora:** tres datos (habitaciones, tarifa, ocupación baja/media/alta) y los dos supuestos en una frase con "Ajustar".
  - **Premium:** "producción hiperrealista", y "3D hiperrealista" en lugar del video de entrada que no existe.
- Por qué: pedidos de Jacobo. El paso 3 "no se entendía" y la calculadora tenía "muchos filtros".

**D-080 · 2026-11-13 · Intro del hotel y suelo de la calle**
- Decisión:
  - **Telón de entrada:** marco fino, lugar en mayúsculas, nombre que sube desde una ranura, filete bronce y lema. Al salir, el telón se levanta; el botón es "Entrar".
  - **Suelo de la calle:** andenes de concreto gris en baldosas y suelo de fondo gris tierra, hechos en el shader (`paved`, sin texturas). Antes era un color plano casi blanco.
- Por qué: Jacobo: la intro "también vende"; "el piso en la vida real no es blanco".

**D-081 · 2026-11-14 · Akuare: el primer piso real y la fachada del primer piso desde hotel.json**
- Decisión:
  - **Piso 1 de Akuare sin apartamentos**, según lo que conoce Jacobo del edificio:
    - una sola entrada peatonal, angosta, con portería;
    - un local a la izquierda y el salón comunal a la derecha;
    - un pasillo largo hasta la escalera y los ascensores, con una puerta a cada lado hacia los parqueaderos;
    - garajes en los costados de la fachada.
  - Las unidades tipo pasan a ser la 201 (tres alcobas) y la 202 (dos alcobas). Quedan 32 apartamentos.
  - `style.groundBays` describe el primer piso residencial módulo por módulo (garaje, local o puerta) en `hotel.json`, sin código por hotel.
- Por qué: el modelo tenía tres apartamentos en el primer piso que no existen. Con un edificio real, eso es justo el tipo de diferencia que resta credibilidad (regla 9).
- La fachada y el plano se hicieron con la descripción de Jacobo, no con imágenes de Google Maps ni Street View (sus términos lo prohíben).

**D-082 · 2026-11-15 · Visor de Gaussian Splatting por espacio (Spark)**
- Decisión:
  - Si un espacio tiene un medio `kind: "splat"` (PLY, SPZ o SOG), su ficha muestra "Recorrer en 3D" ("Recorrer en 3D real" si es `fidelity: "exacta"`). El botón abre el splat a pantalla completa con Spark 2.4 (`@sparkjsdev/spark`, de World Labs, sobre three.js), en su propio lienzo.
  - Spark y el archivo se bajan solo al tocar el botón, así que no pesan en el resto del recorrido.
  - El archivo se gira 180° en X: la salida de los entrenadores viene con Y hacia abajo (COLMAP).
- Por qué: hace falta para la prueba de captura real en Akuare y, más adelante, para el splat sintético del ultra realista (`docs/RECURSOS-REALISTA.md`). Va aparte del visor del edificio para no tocar lo que ya funciona.

**D-083 · 2026-11-15 · Tercer demo: glamping en el páramo (Frailejón)**
- Decisión:
  - **Contenido:** *Frailejón*, glamping ficticio en el páramo de Guasca con cuatro refugios sueltos: Cabaña Encenillo (madera), Refugio Laguna (vidrio, tina en el deck), Refugio de Piedra y Casa Frailejón (familiar, con porche).
  - Todo sale de `pipeline/gen_frailejon.py`: los planos, el mapa del terreno (`plans/terreno.svg`, que es el "piso" de tipo `zona`) y las unidades.
  - **Coherencia (regla 9):** el exterior de cada refugio se levanta desde su plano (`Unit.cabin`: acabado y techo), con los mismos muros, ventanas y puertas que la maqueta de adentro. El build valida que el rectángulo del mapa mida lo mismo que el plano.
  - **Escena propia** (`components/scene/terrain/`), sin tocar la del edificio:
    - valle de páramo calculado (relieve, laguna, senderos, frailejones, pajonal, rocas, bosque de encenillos, cerros, niebla, cielo con estrellas);
    - la recepción y la fogata.
  - **La experiencia:**
    - la cámara baja desde el cielo a través de la niebla cuando se levanta el telón;
    - el valle con letreros delgados colgados de una línea fina (bajo el puntero se abren con precio y capacidad; en el celular, un toque los abre y el segundo entra);
    - panel con los refugios sincronizado con el 3D;
    - "El valle" y "Vista aérea";
    - día y noche (ventanas encendidas y fogata que titila);
    - al entrar a un refugio, la cámara vuela, el techo sube y se desvanece, los muros se van y queda la maqueta con sus espacios.
  - **Reutiliza** la cámara (`CameraRig`, con entrada propia `introFrom`), la maqueta de unidad, el 3D realista, la reserva y el nivel.
  - **Fotos:** salen de la misma escena (`pnpm renders -g frailejon`): el valle de día y de noche, la vista aérea, cada refugio por fuera (`?enfocar=`) y cada espacio.
- Por qué: pedido de Jacobo. Cubre el tercer mercado (glampings, como KingDome) con el mismo producto, y la experiencia del terreno es distinta de la del edificio.

**D-084 · 2026-11-15 · Fotos y 360° de cada espacio renderizados en Blender**
- Decisión:
  - `amoblar.py` con `FOTOS=1` (y `SIN_HORNEAR=1`), por cada espacio:
    - un 360° equirectangular (2048 × 1024) desde el punto más despejado;
    - una foto amplia y una de detalle, con techo y luz interior.
  - `pipeline/realista/lote_fotos.py` las registra en `hotel.json`: el 360° reemplaza el marcador SVG, con el rumbo hacia la ventana, y las fotos reemplazan los marcadores grises.
  - En el modo sin 3D, el botón "Mirar en 360°" abre un visor a pantalla completa (`components/pano/PanoViewer.tsx`): se gira libre y se acerca con la rueda o con dos dedos.
  - Más decoración en las maquetas: objetos en el mesón, toallas, florero y cojines.
  - Con un hotel real, ese 360° lo da una cámara 360 en trípode (`docs/PRUEBA-CAPTURA-AKUARE.md`).
- Por qué: Jacobo: el espacio del Penthouse "no deja girar", "que sea 360 desde posiciones específicas"; "agrégale todas las fotos porque está incompleto".

**D-085 · 2026-11-15 · Cuarto demo: Hotel Cénit, torre de lujo de 15 pisos**
- Decisión:
  - *Cénit*, hotel ficticio de lujo junto al Parque de la 93: torre angosta de 16,2 × 13,5 m y 15 pisos, con 52 habitaciones (Deluxe King adelante y Superior atrás, todas en esquina), lobby, restaurante y bar en el piso 1, y spa y gimnasio en el 2.
  - Todo sale de `pipeline/gen_cenit.py`, con las ventanas de cada plano en el centro de un módulo de fachada (regla 9).
  - Fachada nueva en el visor: `style.windows: "muro-cortina"` (vidrio de piso a techo entre columnas delgadas y el canto de la losa). La vista inicial de una torre va más baja, para sentir la altura.
  - Identidad casi negra con bronce.
- Por qué: Jacobo quiere otro ejemplo además de Niebla Alta, más alto y de lujo, para mostrar cómo se ve un hotel grande. Es ficticio porque no hay permiso para usar un edificio real (Akuare queda solo como prueba interna).

**D-086 · 2026-11-15 · Identidad de la web de cada hotel y reserva directa**
- Decisión:
  - Además del color, cada hotel define en `tokens.json` su `look`:
    - las esquinas de botones y tarjetas (`rectas`, `suaves` o `redondas`, como variables `--hotel-r-btn` y `--hotel-r-card`);
    - el texto de la portada (abajo o centrado, con un filete);
    - el nombre normal o en mayúsculas espaciadas (también en el encabezado).
  - Bajo la consulta de fechas va una franja con los beneficios de reservar directo (`info.direct`, máximo 4), como en las webs de hotel que convierten.
  - Asignado:
    - Niebla Alta: suaves y abajo;
    - Akuare: rectas;
    - Frailejón: redondas y centrado;
    - Cénit: rectas, centrado y en mayúsculas.
- Por qué: Jacobo: la web de los hoteles "está muy genérica"; cada una necesita su identidad. Investigado: las webs de hotel de 2026 ponen la reserva directa y sus beneficios arriba, con la historia del lugar antes que el motor de reserva ([MediaBoom](https://mediaboom.com/news/luxury-hotel-website-design/), [Storebox](https://www.storebox.ai/blogs/hotel-website-design-direct-bookings-seo-guide), [Colorlib](https://colorlib.com/wp/hotel-websites/)). No se inventan reseñas: serían falsas.

**D-087 · 2026-11-16 · Carga por tandas y presupuesto de memoria de video**
- Decisión:
  - El orden de carga de las demos y el tamaño de todo lo que sale del pipeline se rigen por `docs/CARGA.md`. Tiene cinco tandas (T0–T4) y presupuestos por dispositivo, con **≤ 150 MB de memoria de video en celular**.
  - Cambios hechos:
    - la fachada horneada va en un atlas compartido;
    - cada planta realista se carga al abrir su piso;
    - el cielo es de 512 px en celular y el de noche solo se baja al pedirlo;
    - la calidad no se mide durante la carga y se recupera;
    - el piso de resolución en celular es 1,25;
    - el telón ya no tiene botón "Entrar";
    - la primera vista es una panorámica en 3/4;
    - los espacios largos tienen dos puntos de 360°;
    - se mide con `pnpm perf`.
- Por qué: en el celular de Jacobo, Cénit Premium "va muy lento" (2 fps medidos). La fachada tenía una textura por piso (~420 MB de video) y las 13 plantas iguales se decodificaban al llegar (~290 MB). Investigado cómo lo hacen D5 Render (texturas solo en cámara, LOD) y Matterport (360° por teselas): fuentes en `docs/CARGA.md` §2.

**D-088 · 2026-11-16 · Render en el PC prestado con GPU y modo hiperrealista**
- Decisión:
  - Los scripts de Blender aceptan `GPU=1` (`pipeline/realista/render_gpu.py`: OptiX, CUDA, HIP, oneAPI o Metal) y `HIPER=1` (más rebotes, menos ruido, 360° maestro de 8K con copia web de 4K, fotos de 3200 px).
  - Las rutas de este PC (Blender, Playwright, Poly Haven) son variables de entorno.
  - El plan de la sesión está en `docs/RENDER.md`: en el T440p se prepara y se prueba en baja, y en el PC prestado solo se corren los lotes finales.
- Por qué: un amigo le presta a Jacobo su PC un día para los renders, y Jacobo quiere hiperrealista. Sin el historial de esta conversación, todo tiene que estar escrito. Sigue sin alquilar GPU (presupuesto).

**D-089 · 2026-11-16 · Que jamás se trabe: preparar antes de mostrar**
- Decisión:
  - Las transiciones no compilan nada en el momento.
  - La habitación se carga y compila sus shaders escondida (`compileAsync`, que recorre todo aunque no se vea) desde el primer toque de su letrero (o al pasar el mouse). La cámara espera en el piso hasta que está lista (máximo 5 s) y solo entonces vuela.
  - En producción se apaga `checkShaderErrors`.
  - Los letreros aparecen cuando la cámara se detiene, nunca durante el vuelo.
  - Se mide con `pnpm transicion`.
- Por qué: el papá de Jacobo vio el paso de piso a apartamento trabado, y Jacobo pidió "que JAMÁS se trabe", sobre todo al presentar y con el hiperrealista. Perfilado en celular simulado: la congelada de 3 s era la compilación de shaders en el primer cuadro de la habitación.

**D-090 · 2026-11-16 · Lo que hay dentro del hotel, en su lugar**
- Decisión:
  - En los pisos comunes, cada lugar del plano (bar, restaurante, café, spa, gimnasio) lleva un letrero en su sitio, con un punto bronce. Al tocarlo muestra su descripción.
  - Sale de los espacios del plano que coinciden con las zonas comunes (`site.pois`): un hotel nuevo solo nombra el espacio en su SVG.
  - En las demos los nombres son genéricos o ficticios. Con un hotel real puede ir la marca del local que arrienda (un café, una tienda), con su permiso.
- Por qué: idea de Jacobo, "que aparezca qué cosas hay adentro, un café o un bar, con su posición". Sirve al hotel para vender sus servicios y a los locales que tiene adentro.

**D-091 · 2026-11-16 · Un barrio que parezca un lugar**
- Decisión: alrededor de los hoteles sin contexto real (Niebla Alta, Cénit), el entorno inventado (`components/scene/Barrio.tsx`) tiene:
  - una cuadrícula de calles con andenes;
  - manzanas con edificios pegados a lo largo del borde, con alturas y colores variados (ladrillos y estucos en varios tonos) y torres sueltas lejos del hotel;
  - dos parques con árboles;
  - cerros orientales en tres capas, más claras y azuladas hacia el fondo.

  Todo va en pocas mallas; solo lo cercano hace sombra. Akuare sigue con su contexto real (catastro y OpenStreetMap).
- Por qué: Jacobo: "el fondo no parece un lugar real, se ve como un decorado". Antes había dos calles y edificios sueltos sobre tierra.

**D-092 · 2026-11-21 · Render hiperrealista: luz, materiales, muebles, objetos, cámara y retoque**
- Decisión: las seis mejoras de `docs/RENDER.md` §4 quedan en `pipeline/realista/amoblar.py`. Cada una tiene su commit en la rama `render-hiper`.
  - **Luz de arquitecto:**
    - cielo HDRI real visible por las ventanas;
    - sol de borde nítido por la ventana principal;
    - lámparas cálidas encendidas;
    - un vidrio de render que deja pasar el sol.
  - **Materiales:** Poly Haven completos a 2K, con relieve e imperfección.
  - **Muebles:** modelos CC0 por tipo donde los hay modernos, y tapicería acolchada donde no.
  - **Objetos:** densidad moderada.
  - **Cámara:** de arquitecto (24–28 mm a 1,4 m, verticales rectas, foco en el detalle).
  - **Retoque:** glare y curva de color por hotel. El estilo de cada hotel vive en `pipeline/realista/looks.json`, no en el código (regla 1).
- Por qué: con muestras altas el ruido desaparece, pero las cajas y la luz plana siguen ahí. Lo que más pesaba era un error: el vidrio de las ventanas no dejaba pasar el sol.
  - La fachada se probó con el mismo cielo y no mejoró, así que quedó como estaba.
  - Las fotos de antes y después de la Suite 402 están en la bitácora.

**D-093 · 2026-11-21 · Tamaños web fijos aunque el render sea hiperrealista**
- Decisión:
  - **360° para la web:** 2048 × 1024 también con `HIPER=1`. El maestro (4K en esta sesión, 8K si la tarjeta da) se queda en `.tmp/realista/`.
  - **Fachada:** se sirve en un atlas de 2048 px. Se hornea a 4096 y se reduce, así sale más limpia.
  - **Calidad de los lotes:** en el PC del amigo de Jacobo (RTX 3050 de portátil) se usó la ajustada:

    | Lote | Muestras |
    |---|---|
    | Fachadas | 64 |
    | Habitaciones | 512 |
    | Plantas | 256 |
    | Fotos | 256 |

    Con la de `docs/RENDER.md` §3 habría tardado más de un día.
- Por qué: el visor carga una sola imagen de 360° para todos los equipos, y `docs/CARGA.md` §4 pone el tope en 2048 en el celular. La fachada estaba en 4096, contra el mismo presupuesto. El realismo tiene que venir de la luz horneada, no de más píxeles. La calidad ajustada la eligió el amigo de Jacobo al ver los tiempos.

**D-094 · 2026-11-25 · Las demos en inglés**
- Decisión:
  - Las demos se sirven en español en `/h/...` y en inglés en `/en/h/...`, con un selector **ES / EN** en la franja de arriba.
  - Las páginas son las mismas: viven en `app/_demo/` y reciben el idioma.
  - Los textos de la interfaz se escriben en español dentro de `t(lang, '...')` / `useT()`. El diccionario está en `lib/i18n-en.ts` (`python pipeline/i18n_claves.py` muestra lo que falta).
  - El contenido de cada hotel se traduce al cargarlo con su tabla `content/hotels/<slug>/i18n/en.json`, más reglas comunes ("Piso 5" → "Floor 5") y patrones de texto armado ("Baño de Suite 402, vista desde adentro (imagen ilustrativa)"). `python pipeline/i18n_contenido.py <hotel>` muestra lo que falta.
  - Lo que no tiene traducción queda en español: nunca rompe la página.
  - Los nombres propios no se traducen. El mensaje de WhatsApp al hotel sigue en español.
- Por qué: un amigo de Jacobo en Nueva Zelanda quería mostrar las demos a amigos de otros idiomas. Con inglés alcanza por ahora, y es un argumento de venta: los huéspedes extranjeros son buena parte de los hoteles boutique de Bogotá.

**D-095 · 2026-11-25 · Vista guiada: el recorrido "como un video", prerenderizado desde nuestro 3D**
- Decisión:
  - Cada hotel puede tener una **vista guiada** en `/h/<slug>/guiada` (y `/en/...`), sin 3D en vivo. Por ahora solo Cénit.
  - **Recorrido:**
    1. la llegada en video: la cámara sube desde la calle hasta ver la torre entera;
    2. la torre quieta, con lente largo para que los pisos se vean rectos, y el contorno de cada piso. Los pisos se iluminan de arriba hacia abajo;
    3. al elegir un piso, el edificio se acerca a ese piso y se desvanece. La planta sola, sobre fondo liso, entra girando y se asienta, y se dibujan los contornos de las unidades;
    4. al elegir una unidad, la planta se acerca a ella y se abre su ficha: plano, fotos, 360° y "Ver en 3D".
    
    Volver hace todo al revés.
  - **Cómo se produce:** todo sale de nuestra propia escena Premium de día, con `pipeline/guiada.spec.ts`:
    - la cámara se controla desde `components/scene/CaptureHook.tsx`, que solo existe con `?captura`;
    - los contornos son los polígonos del mundo proyectados con la misma cámara, así que no se desalinean;
    - hay dos tomas, horizontal (1600 × 1000) y vertical (900 × 1600), y el visor elige según la pantalla.
  - **Dónde queda:**
    - las imágenes y el manifest, en `content/hotels/<slug>/media/guiada/`;
    - los videos, en `public/demo/guiada/<slug>/`, porque Safari en iPhone pide el video por rangos.
    - Sin manifest, el hotel no muestra el botón.
  - **Estado en la URL** (`?piso=8&u=801`): el atrás del celular y la flecha de la barra de reserva funcionan solos. La barra sigue a lo que se ve.
  - **Movimiento:** solo transformaciones CSS (Motion). La planta siguiente se baja y se decodifica antes de la transición, y en escritorio se precargan todas en tiempo ocioso. La vista guiada no precarga el 3D.
- Por qué:
  - Jacobo lo propuso al ver productos de inmobiliarias: se recorre como un video y no se traba en ningún celular, porque son imágenes.
  - Sirve de puente al modo fotorrealista Premium (decisión abierta 16 en ESTADO). Cuando haya renders de Cycles, se cambian las imágenes y el visor queda igual.

**D-096 · 2026-11-25 · En la vista guiada, Reservar aparece con la habitación abierta**
- Decisión: en `/h/<slug>/guiada` la barra de reserva no se muestra en el edificio ni en el piso. Entra, con un fundido, al abrir una habitación, y se va al cerrarla. En el resto de la demo sigue siempre visible (regla 4).
- Por qué: Jacobo (2026-11-25): "el botón aparece cuando veo una habitación, no antes, porque ensucia la experiencia". La vista guiada es un recorrido a pantalla completa, como un video, y ahí la reserva tiene sentido cuando ya hay algo concreto que reservar. Es una excepción a la regla 4 pedida por el dueño, solo para esta vista.
- Ampliación (2026-11-27): en el recorrido libre, el edificio y el piso tampoco muestran el botón Reservar (la barra sí, con su flecha de volver); aparece con una unidad abierta. Las páginas sin 3D (lista, portada) siguen con la reserva siempre visible.

**D-097 · 2026-11-26 · Recorrido 3D con dos modos: guiado y libre**
- Decisión:
  - Un solo botón, "Recorrido 3D" (en la portada y en el menú), pregunta cómo recorrer: **modo guiado** (D-095, como un video, más liviano) o **modo libre** (el 3D en vivo). Si el lugar no tiene vista guiada, entra directo al libre.
  - Dentro de cada modo, un selector **Guiado | Libre** lleva al **mismo lugar** en el otro: el edificio, el mismo piso o la misma habitación (`?piso=` o `?u=` en la vista guiada; `/piso/<n>` o `/unidad/<id>` en el 3D).
  - En la ficha de la habitación del modo guiado, el enlace dice "Ver en modo libre".
- Por qué: Jacobo (2026-11-26): "toca hacer recorrido 3D y que te diga si quieres el modo guiado o el libre". Antes eran dos botones sueltos, y "Ver en 3D" sacaba del guiado al libre sin avisar.

**D-098 · 2026-11-26 · El 3D vive en el layout raíz**
- Decisión: el lienzo 3D se monta en `app/layout.tsx` (`components/scene/SceneHost.tsx`). El layout del hotel solo registra sus datos (`SceneRegister`).
  - Al cambiar de idioma (`/h/...` ⇄ `/en/h/...`), el anfitrión recibe los mismos datos traducidos y conserva los objetos que no cambiaron. El lienzo sigue vivo, en la misma posición.
  - Al salir del hotel, el 3D se quita 1,5 s después: no antes, porque al cambiar de idioma el layout viejo se desmonta y el nuevo se registra en el mismo paso.
- Por qué: los dos idiomas son ramas de rutas distintas. Antes, cambiar ES ⇄ EN desmontaba el 3D, que volvía a arrancar desde cero (WebGL, sombreadores, texturas y el vuelo de entrada). Jacobo: "el traductor no está al instante en los recorridos".


**D-099 · 2026-11-26 · Tema "noche" para la web del hotel**
- Decisión: `tokens.json` → `look.theme: "noche"`. Con eso, la portada del hotel cambia:
  - la página va oscura, con colores que salen de la tinta y el acento del hotel;
  - la portada usa la foto de noche, y los puntos usan su posición en esa foto (`cover[].night`);
  - el botón principal va en el acento claro.

  Se suman las fuentes Italiana y Manrope, sin precarga, y animaciones propias:
  - la fachada se enciende;
  - el nombre entra letra por letra;
  - la línea dorada crece y las luces de la ciudad titilan;
  - el botón respira, las secciones aparecen al bajar y las fotos se iluminan al pasar.

  Niebla Alta lo usa. Los otros hoteles quedan con el tema claro, igual que antes.
- Por qué: de las tres propuestas de diseño, Jacobo eligió "Noche" para Niebla Alta (2026-11-26). Es un tema y no código del hotel (regla 1): cualquier hotel con foto de noche lo puede elegir. Las otras dos propuestas quedan en el catálogo.


**D-100 · 2026-11-30 · Habitaciones sin 3D desde la portada, y volver arriba**
- Decisión:
  - Los tipos de habitación de la portada abren la ficha en "modo ficha" (`?ficha=1`, estado `ficha` en `lib/store.ts`, guardado en la sesión): plano, fotos y 360°, sin el 3D del edificio ni su telón. En la ficha, "Ver en 3D" lo enciende. Entrar a `/explorar` o a un piso sale del modo ficha. Desde la ficha, volver lleva a `#habitaciones`.
  - La flecha de volver pasa de la barra de reserva al encabezado, a la izquierda del nombre (`BackLink`, misma lógica de etapas). La barra de abajo queda para reservar. La vista guiada no cambia (tiene sus propios controles arriba).
- Por qué: quien mira los tipos de habitación quiere ver la habitación, no cargar el edificio (Jacobo, 2026-11-30). La flecha arriba a la izquierda es donde la buscan en el celular (comentario que le hicieron a Jacobo).


**D-101 · 2026-11-30 · Glamping: el terreno en una foto desde arriba, sin modo libre**
- Decisión: Frailejón pasa a ser un glamping de domos frente al embalse de Tominé (6 unidades: 2 domos dúplex con jacuzzi, 2 domos dobles, una carpa y una cabaña). Su recorrido es la vista guiada: la foto aérea del terreno es el único "piso", con un pin por unidad (nombre, estado y precio); tocar un pin abre la ficha de siempre (plano, fotos, 360°, Reservar). `site.libre: false` quita el modo libre (no se monta el 3D; `/explorar` y `/piso` mandan al guiado). `unit.noun` guarda la palabra de cada unidad (domo, carpa, cabaña); en los textos generales se dice "alojamiento".
- Los domos tienen planta redonda: se dibujan con sus espacios y sin muros, y su ficha no ofrece la maqueta 3D (el 3D solo hace muros rectos).
- Mientras no llega la foto aérea, un plano ilustrado del terreno con la misma proyección (los pines caen igual); las demás fotos tienen un marcador sobrio. Todo sale de `pipeline/gen_frailejon.py` (mapa, planos, fichas, pines), así no se contradicen (regla 9).
- Por qué: el 3D low-poly se veía de juguete al lado de Niebla Alta, y los glampings de gama alta venden la vista y la experiencia; lo que Antesala suma es elegir el domo exacto en el mapa (Jacobo, 2026-11-30).

**D-102 · 2026-11-30 · Analítica por hotel con Supabase, solo con la llave pública**
- Decisión: los eventos (visita, recorrido, piso, unidad, espacio, 360°, Reservar, WhatsApp) van de la página directo a la tabla `eventos` de Supabase con la llave pública, que solo puede insertar. El panel real del hotel (`/h/<hotel>/panel?k=<enlace secreto>`) pide un resumen a la función `panel_resumen`, que solo responde si el enlace coincide con el de la tabla `paneles`. No se usa la llave `service_role`. Sin datos personales (ni IP, nombre o contacto): una sesión al azar para contar visitas sin repetir.
- Por qué: la mensualidad promete analítica básica y el piloto pide números; con una sola tabla, una función y dos variables públicas es lo más simple de mantener, y un enlace filtrado se revoca borrando una fila (docs/ANALITICA.md).
- Actualización de D-101 (2026-12-01): con los domos ya en 3D (cúpula geodésica: `cabin.roof: "domo"` en el terreno y `dome` en la maqueta, `components/scene/dome.ts`), Frailejón vuelve a tener modo libre. El guiado sigue siendo el recorrido principal.

**D-103 · 2026-12-02 · Precios por piezas en vez de paquetes**
- Decisión: la página de Antesala cobra una base ($1.000.000 + $150.000/mes) y cada tipo de habitación al nivel que se elija: estándar $300.000 o hiperrealista $1.200.000 por tipo; extras aparte (edificio o terreno en 3D desde $2.000.000, 360° $100.000 por espacio, imagen fotorrealista $250.000). Desaparecen Esencial, Inmersivo y Premium. Los valores viven en `lib/pricing.ts` (la sección y la calculadora leen de ahí). El piloto fundador dice solo "súper descuento de fundador en lo que elija", sin cifra ni meses sin mensualidad (Jacobo, 2026-12-02: como se había acordado).
- Por qué: los hoteles con muchas habitaciones iguales pagaban de más por espacio; por tipo, el precio sigue lo que de verdad cuesta producir (una maqueta por tipo).

**D-104 · 2026-12-05 · Primero la experiencia: se entra eligiendo la habitación, no el edificio**
- Decisión: en la portada del hotel el botón principal es "Elige tu habitación" ("Elige dónde dormir" en un glamping) y el edificio o el mapa queda como "Ver dónde queda". Cada categoría lleva una frase de cómo se siente (`category.feeling`) y para quién es (`category.idealFor`). La ficha va en orden de huésped: fotos y 360° arriba, qué incluye e ideal para, el 3D, y el plano con los metros al final, plegado; los m² como dato pequeño. El comparador muestra fotos y "Por $X más que…: lo que ganas". Fuera "unidad", "planta" y "Pisos y unidades" en lo que ve el huésped.
- Por qué: en la primera reunión con un hotel grande (2026-12-04) dijeron que "se ve como para inmobiliarias": edificio → piso → plano con metros es como se vende un apartamento; un huésped decide por cómo se va a sentir, la vista y el precio.

**D-105 · 2026-12-05 · Cénit sale de las demos**
- Decisión: las demos públicas son Niebla Alta y Frailejón. El contenido de Cénit pasa a `archivo/hoteles/cenit` (como Akuare): `/h/cenit` da 404 y se puede volver a poner moviéndolo a `content/hotels/`. Sus videos del guiado siguen en `public/demo/guiada/cenit/`.
- Por qué: Jacobo, 2026-12-05.

**D-106 · 2026-12-05 · Antesala, la visita antes de llegar (no solo hoteles)**
- Decisión: Antesala deja de presentarse como "solo para hoteles": es la visita antes de llegar para cualquier lugar que se vende o se reserva (primer sector, hoteles y glampings; también proyectos en preventa y salones). La portada dice "Su lugar, antes de llegar." y tiene la sección "Para quién"; los textos generales hablan de "su lugar", "sus clientes" y "tipo de espacio". Fuera la palabra "inmersiva" (se asocia con gafas de realidad virtual): "visita", "conocer por dentro", "recorrer". Las demos siguen hablando como hotel o glamping.
- Por qué: Jacobo, 2026-12-05, después de la reunión con un hotel grande; ver también la regla 10 (se vende la experiencia).

**D-107 · 2026-12-07 · Los salones son un tipo de lugar con su propio contenido (salon.json)**
Un salón de eventos no se vende por habitaciones sino montado para cada evento. Un salón nuevo es una carpeta en `content/hotels/<slug>/` con `salon.json` (esquema en `lib/salon.ts`) en vez de `hotel.json`, y se ve en `/s/<slug>`. El centro es un 360° por montaje desde el mismo punto (boda, corporativo, fiesta, vacío): al cambiar, la imagen se funde sin mover la mirada (`components/salon/MontajeViewer.tsx`). Las imágenes salen de Blender (`pipeline/salon/salon.py`) con texturas, árboles y cielo CC0 de Poly Haven: gratis, y el mismo salón exacto en todos los montajes (Skybox AI pedía plan pago para uso comercial). `listHotelSlugs` solo cuenta carpetas con `hotel.json`; `listPlaceSlugs` las cuenta todas (medios).


**D-108 · 2026-12-09 · Precios por nicho y Bodoni Moda en la página de Antesala**
- Decisión: la sección de precios deja los tres pasos (base, tipos, extras) y muestra una pestaña por nicho (hoteles y glampings, proyectos en preventa, salones y eventos), cada una con un ejemplo: total grande, la mensualidad, cómo se suma y qué incluye (`components/producto/PreciosPorNicho.tsx`). Los valores son los mismos de D-103 (`lib/pricing.ts`); los ejemplos solo los agrupan: hotel con 4 tipos estándar ($2.200.000), proyecto con edificio 3D y 3 apartamentos fotorrealistas (desde $6.600.000) y salón fotorrealista con 4 montajes en 360° ($2.600.000). La calculadora y el piloto fundador siguen debajo. Los titulares y las frases pasan de Cinzel y Cormorant a Bodoni Moda (fina, de alto contraste, con itálica); Jost sigue en el texto y Cinzel solo en el logo.
- Por qué: Jacobo, 2026-12-09: los precios eran mucho texto y no se entendían de una, y no se veía qué le toca a cada nicho; Cinzel y Cormorant se ven en demasiados productos y dan cara de "hecho con IA".

**D-109 · 2026-12-09 · Proyectos sobre planos (preventa) como tipo de lugar propio: proyecto.json en /p/<slug>**
- Decisión: la preventa no usa el motor del hotel (D-104 lo orientó al huésped). Un proyecto es una carpeta en `content/hotels/<slug>/` con `proyecto.json` (esquema en `lib/proyecto.ts`) y se ve en `/p/<slug>` (`components/proyecto/`): portada con contadores calculados, la torre por pisos con cada apartamento del color de su estado (disponible, separado, vendido; siempre con texto), filtros (tipología, precio, solo disponibles), la planta del piso, la ficha (panel a la derecha en computador, hoja desde abajo en celular) con plano esquemático, "Por dentro", "La vista", calculadora de cuota inicial y "Separar" por WhatsApp, y comparar hasta 3. Cénit vuelve como "Apartamentos sobre planos": 48 apartamentos generados con `pipeline/gen_cenit_preventa.mjs` (misma huella de 16,2 × 13,5 m y 15 pisos; 2 últimos con penthouse). La portada es la torre dibujada como plano, no el render viejo de Cénit (se veía de juguete). Las imágenes de interiores y vistas se muestran como recuadro con su nombre hasta que existan.
- Por qué: Instrucción 1 del plan de demos nuevas (Jacobo, 2026-12-06), con el mismo criterio de D-107: cada nicho se vende distinto y no se rompe Niebla ni Frailejón.

**D-110 · 2026-12-09 · Cénit vuelve como habitaciones de hotel para invertir; el hotel queda en /h/cenit-hotel**
- Decisión: `/h/cenit` (visor, guiado, fotos, 360°) y `/p/cenit` (torre por pisos, ficha, calculadora) muestran las mismas 52 unidades a la venta, con el mismo precio y estado, generadas por `pipeline/gen_cenit_inversion.mjs` desde los planos del hotel. El Cénit hotel (por noches) queda en `content/hotels/cenit-hotel` (`/h/cenit-hotel`). El sustantivo de la unidad va en el contenido: `unit` en proyecto.json y `unitNoun` en hotel.json ("unidad"). En venta o arriendo el visor dice "Elige tu unidad", "Demo · proyecto ficticio", "Unidades" en el menú y no muestra la consulta de fechas. Revierte la parte de D-105 que sacaba a Cénit de las demos.
- Por qué: Jacobo, 2026-12-09 (opción A). El link `/h/cenit` ya se mandó a inmobiliarias y tenía que ser el de inversión; dos Cénit con datos distintos rompían la regla 9.

**D-111 · 2026-12-09 · Un solo Cénit en /p/cenit, con la dirección "noche de vidrio"**
- Decisión: Cénit tiene una sola portada, la de la preventa (`/p/cenit`). `/h/cenit` redirige allá por el campo `home` de hotel.json (genérico: cualquier lugar puede vivir en otra ruta); el recorrido guiado sigue en `/h/cenit/guiada`. La página de proyectos usa la dirección "noche de vidrio": fondo azul tinta, vidrio ahumado con borde fino, la torre en blanco y un acento azul hielo. Los colores van en `lib/proyecto-tema.ts` y cada proyecto los cambia en `theme` (regla 1). La torre de la portada es un dibujo en volumen donde cada ventana es una unidad, encendida si está disponible. Cada unidad trae su maqueta 3D y los 360° de sus espacios (`variants` en proyecto.json, del mismo contenido del hotel). Hay una sección "Así es cada unidad" con 3D, 360° y plano por tipo.
- Por qué: Jacobo, 2026-12-09: "son dos diferentes, se ven diferentes… me perdí porque hay dos"; le gusta la plantilla de la preventa pero "le falta vida"; pidió colores más oscuros, torre blanca con azul, tonos de vidrio, "sin que se vea IA". Referencias: sitios de torres premiados en Awwwards (oscuros, sobrios, con WebGL).

**D-112 · 2026-12-09 · Precios: salón desde $1.000.000, inmueble suelto desde $250.000 y 360° en sitio a $150.000 (por confirmar)**
- **Contexto:** la revisión de precios de la otra conversación encontró que salones y preventa, justo los nichos a los que se escribe el 10 de diciembre, no mostraban precio a quien lee la página sin tocar las pestañas; que no había nada para inmobiliarias y agentes; y que $100.000 por un 360° en sitio no cubre alquilar la cámara y desplazarse.
- **Decisión:** salón "desde $1.000.000 + $150.000/mes, con 3 montajes" (`PRICING.salon`); pestaña nueva "Inmobiliarias y agentes", recorrido por inmueble desde $250.000, sin mensualidad (`PRICING.property`); `PRICING.pano` de $100.000 a $150.000. La preventa sigue desde $6.600.000. Los cuatro paneles se renderizan siempre (los no escogidos con `hidden`), para que los precios estén en el HTML.
- **Pendiente:** Jacobo confirma los valores y si el inmueble suelto de verdad va sin mensualidad (cuánto tiempo queda publicado).

**D-113 · 2026-12-10 · Parcelaciones en /l/<slug> y tema "atardecer" para la web del hotel**
- **Contexto:** Jacobo pidió La Pradera "full" antes del envío a 111 personas, con una página única, y Frailejón "algo más wow", distinto de las demás.
- **Decisión:** las parcelaciones son un tipo de lugar propio: `content/hotels/<slug>/lotes.json` → `/l/<slug>` (`lib/lotes.ts`, `components/lotes/LotesView.tsx`). El plano del loteo se dibuja con los datos (estado de cada lote, vías, lago, casa club, sendero); la foto aérea se suma cuando exista con su `aereo.json` (regla 2). Identidad propia por defecto (`lib/lotes-tema.ts`, "sabana al mediodía": salvia, verde bosque y terracota; Italiana con Manrope), que cada proyecto cambia en `theme`. Para la web del hotel, un tema nuevo y genérico, `look.theme = "atardecer"`: la página en la penumbra de la tinta del hotel, la luz baja del atardecer y bruma que corre sobre la portada; Frailejón lo usa con ciruelo de páramo y ocre.
- **También:** el aéreo de La Pradera no usa los pinos de Poly Haven (casi 1 GB cada uno); van árboles livianos escalados.

**D-114 · 2026-12-10 · La página de una parcelación se recorre desde el aire (las 7 reglas del orquestador)**
- **Contexto:** la primera versión de `/l/pradera` (D-113) era una página de datos con un plano plano y pequeño en el celular. Jacobo y el Claude que orquesta pidieron entrar por el aire, como en las salas de ventas digitales de desarrollos campestres (sin copiar marca ni textos), con el mapa como protagonista.
- **Decisión:** la página tiene tres partes. (1) **Entrada:** la foto aérea a pantalla completa, que se acerca despacio (CSS, 2,8 s), con el nombre y "Ver los lotes"; sin foto, un degradado oscuro, nunca el plano. (2) **Mapa a 100svh:** la foto con los lotes encima (relleno por estado al 40-50 %, borde blanco fino), pellizco y arrastre con límites (se puede alejar hasta ver toda la foto, no más), Ctrl+rueda en el computador; el toque escoge el lote que contiene el punto o el más cercano (los lotes de perspectiva son delgados). Los filtros por vista oscurecen la foto y encienden solo los lotes que pasan, y el mapa se encuadra en ellos. (3) **Amenidades** como tarjetas con foto. La ficha es una hoja de abajo (panel a la derecha en el computador) con la foto de la vista del lote, los datos y "Separar por WhatsApp"; la lista de los 24 lotes va detrás de "Ver lista".
- **Coherencia (regla 9):** las fotos de las amenidades y la tarjeta de la portada salen del mismo render aéreo (`pipeline/lotes/recortes.mjs`); las fotos de cada vista, de la misma escena de Blender a la altura de los ojos (`lotes.py -- vistas`). `lotes.json` suma `views` y `text` en las amenidades; sin foto de una vista, la ficha va sin foto (regla 2).
- **Pendiente:** un mapa satelital de "la zona" con alejamiento limitado (revisar la licencia de las imágenes antes de usarlo en algo comercial) y, si se quiere más realismo, pasar el aéreo por IA conservando las posiciones.

**D-115 · 2026-12-10 · "La zona" con la imagen estática de Mapbox; el aéreo fotorrealista con IA, revisado contra los lotes**
- **Contexto:** Jacobo creó la cuenta de Mapbox (plan gratis, sin tarjeta) y pidió dejar La Pradera lista; Higgsfield quedó en una cuenta gratis con 10 créditos (el Ultra se acabó).
- **Decisión (la zona):** se usa Mapbox Static Images y no el mapa interactivo GL JS. Con la cuenta sin tarjeta, las teselas satelitales de GL JS responden 429 (límite -1), y la imagen estática sí funciona, pesa mucho menos que la librería (~280 KB gzip) y ya trae el logo y la atribución. Dos encuadres (cerca y región) y, al tocar un lugar de la lista, la zona y ese lugar. El círculo marca una zona aproximada (el proyecto es ficticio) y el satélite nunca se acerca tanto como para contradecir el loteo (regla 9). Datos en `lotes.json` → `zone` (centro, radio, zoom, lugares con minutos en carro; coordenadas verificadas con el geocodificador de Mapbox); URL en `lib/mapa-zona.ts`. El token va en `NEXT_PUBLIC_MAPBOX_TOKEN` (`.env.local` y Vercel), nunca en el repo; sin token queda la lista sola (regla 2).
- **Decisión (aéreo):** el render de Blender se pasó por Nano Banana Pro (2 créditos) pidiendo conservar todo; los polígonos de `aereo.json` siguen cayendo encima casi al píxel (revisado superponiéndolos). La IA agregó una casita junto a la casa club: se tapó con el césped de al lado, porque en el plano y en "desde arriba" no existe. GPT Image 2.6 no está disponible en el plan gratis. Quedan 6 créditos.
- **Pendiente:** el aéreo es fotográfico y las vistas, el "desde arriba" y los 360° siguen siendo Blender; para igualarlos, renders más realistas (pasto en 3D, varias especies de árbol, cielo HDRI) en una GPU (Kaggle, por probar).

**D-116 · 2026-12-10 · Inventario en vivo: la sala de ventas cambia estados y precios desde un panel privado**
- **Contexto:** Jacobo (2026-12-09): "¿ellos dónde modificarían cuáles están y cuáles no?". Hasta hoy se cambiaba en proyecto.json.
- **Decisión:** tabla `inventario` en Supabase (lectura pública) y funciones `inventario_valida` e `inventario_guardar`, que solo escriben con el enlace secreto del lugar (el mismo de `paneles`, D del panel de analítica). Panel en `/p/<slug>/panel?k=…`: cada unidad con Disponible, Separada o Vendida y su precio; cada cambio se guarda al tocarlo. La página pública sigue saliendo de proyecto.json (estática, rápida) y al cargar aplica lo guardado; sin tabla o sin llaves queda proyecto.json (regla 2). SQL en docs/INVENTARIO.md.

**D-124 · 2026-12-18 · Portada nueva: el pasillo es de recuerdos y se hace en código (three.js), sin video**
- **Contexto:** Jacobo pidió un "pasillo de recuerdos tipo Assassin's Creed", deslumbrante, con colores de hotel boutique y giros sin lag. Se hicieron las dos versiones: en código (three.js) y en Higgsfield (foto del pasillo + video Hailuo de 6 s + 1080p, 8,68 créditos). El video se probó como base (avanza con el scroll y en cada puerta se rompe en paneles), pero Jacobo: "no se mueve lo suficiente… no se siente que camines". Decidió: "toca sin video, vamos a mejorar la versión de código".
- **Decisión:** el pasillo es una escena de three.js (`components/portada/recuerdos3d.ts`, carga aparte y solo con WebGL fuera del modo ligero; sin WebGL queda la maqueta CSS). Pasillo de luz (rieles champán, línea en el techo, piso que refleja, polvo); en cada puerta la cámara gira y el recuerdo (la foto de la demo) se arma despacio en paneles cuadrados que llegan desde fuera del pasillo, unidos por una red de líneas (como el Animus); al volver se desarma. Alrededor, una memoria de fondo (cientos de paneles con pedazos de las fotos, flotando a distintas profundidades) y una estructura tenue de paneles (bóveda, piso de afuera, vidrios) que da profundidad. La pregunta abre sola sobre negro con letra de tráiler (Cinzel) y después se abre la puerta de Antesala.
- **Por etapas, como en cine:** espacio y profundidad (hecha en buena parte) → paneles con cuerpo (cubitos, oleada, destello, sonido) → luz → ritmo de cámara → pulido. El video de Higgsfield queda en `.tmp/trabajo/portada/` por si sirve para redes.

**D-123 · 2026-12-17 · Portada nueva: un pasillo de puertas y, debajo, la página de siempre**
- **Contexto:** el primer prototipo de D-122 abría con la llegada a Niebla Alta. Jacobo: "si lo hacemos solo del edificio al inicio estamos incurriendo en el mismo problema, algo muy específico". Entre "una puerta, muchos lugares", "un pasillo de puertas" y "del mapa al lugar", eligió el pasillo.
- **Decisión:** la portada abre con una pregunta sobre fondo liso ("¿Y si sus clientes pudieran entrar antes de llegar?"; la primera, "¿Qué hace que alguien cruce una puerta?", no se entendía), la puerta se abre ("Esta es la antesala.") y el scroll camina por un pasillo con cinco puertas, una por tipo de lugar, cada una con su demo. Después sigue la página de siempre (Jacobo: "si no, queda sencilla"), sin el edificio 3D ni la calculadora de comisión (solo de hoteles). Sonido opcional hecho con Web Audio. La versión en CSS 3D es la maqueta: la escena final se hace en Higgsfield, preguntando antes de gastar. `/` no cambia hasta que la nueva la supere.
- **Técnico:** la portada es un componente (`components/producto/Landing.tsx`) con `pasillo` opcional; el menú (`Nav aparecerDespues`) se esconde mientras dura el pasillo.

**D-122 · 2026-12-17 · Portada nueva: la página es una antesala (recorrido + escoja su puerta)**
- **Contexto:** Jacobo hizo una propuesta de portada (`docs/Antesala · Nueva página - Página de inicio.html`) y no le gustó por sencilla; la actual le gusta pero "no transmite lo que es Antesala". Quiere algo original, que la web misma se sienta como la visita.
- **Decisión:** fusión de dos caminos. (A) la portada es un recorrido: la rendija del logo se abre, se llega al edificio en video con el scroll, se abre la puerta y se entra. (B) en el vestíbulo, cuatro puertas (hotel o glamping, preventa, salón, local o lote): al cruzar una, la página se arma para ese lugar con la demo en vivo. Al fondo, la recepción con contacto. Plan y guion en `docs/PORTADA-NUEVA.md`; se prototipa aparte (`/portada-nueva`) y solo reemplaza a la actual cuando la supere.
- **Descartado por ahora:** (C) "el huésped que duda" (fotos planas en un celular que se rompen hacia el 3D): queda como idea para una película corta de redes.

**D-121 · 2026-12-15 · Exterior realista: Blender da la base exacta y la IA la vuelve foto**
- **Contexto:** el primer exterior de Colab se veía de juguete; Jacobo quiere la calidad de la imagen de Cénit hecha con Higgsfield ("99 % igual") y la llegada en video con la misma calidad.
- **Decisión:** Blender sigue siendo la base (edificio, pisos, cámaras del guiado: los contornos del manifest dependen de eso, regla 9) y se mejoró a una toma de tarde (cielo con nubes, sol cálido, fachadas de foto CC0 de ambientCG, parque, árboles frondosos). Para llegar al nivel de foto, las imágenes clave pasan por IA conservando el edificio (como el aéreo de La Pradera, D-115): primero se prueba Google Flow (gratis); el video de llegada, con un modelo de primer y último cuadro (Kling 3.0 Omni Frames, 6,25 créditos en Higgsfield) o queda en Blender. Sin gastar créditos sin que Jacobo lo apruebe.
- **Técnico:** en Blender 5.2 el cielo físico es `MULTIPLE_SCATTERING`, el nodo Glare deja la imagen en negro (bloom apagado), y los cerros del visor no dan sombra.

**D-120 · 2026-12-15 · La portada no muestra precios: "Lo que hacemos", cada servicio con su ejemplo y "se cotiza"**
- **Contexto:** Jacobo: listar cada cosa que hacemos, del 360° al edificio completo en 3D, con ejemplos y sin precios.
- **Decisión:** la sección `#precios` de la portada pasa a "Lo que hacemos": siete servicios (recorrido 360°, página web, espacios para escoger y reservar, salón con montajes en 360°, espacios en 3D fotorrealista, terreno o loteo en 3D, edificio completo en 3D), cada uno con "Se cotiza" y su demo; el edificio dice "Ejemplo muy pronto" hasta que estén los renders realistas. Salen de la portada `PreciosPorNicho` y `PriceCalculator` (siguen en el repo), el "Desde $400.000" del bloque 360° y los valores de las preguntas. Los precios siguen en `lib/pricing.ts` y `lib/antesala360.ts` para las propuestas; `/360` conserva el suyo.

**D-119 · 2026-12-11 · Antesala 360°: producto aparte, con su página /360**
- **Contexto:** Jacobo: una oferta más rápida y económica para restaurantes, cafés, bares, gimnasios, consultorios, spas, tiendas y showrooms, que se vende junto a Antesala completa sin reemplazarla.
- **Decisión:** página propia en `/360` (hero, ejemplo 360° con el visor de los salones `MontajeViewer` y espacios ficticios de las demos, para quién, tres pasos, qué incluye, precio, "¿Necesita más?" → `/#demos`), una sección corta en la portada antes de las demos y "360°" en el menú y el pie. Precio en una sola constante (`lib/antesala360.ts`, `PRECIO_360`), que usan la página y la portada. Botón a WhatsApp con el texto fijo. Vista previa propia (`public/og/antesala-360.jpg`, `pipeline/og.mjs`) con el arco tipo puerta.
- **Tipografía:** el pedido decía Cormorant; la marca actual usa Bodoni Moda en titulares (D-108), así que se usan los estilos de la portada (`landing.module.css`) y la cursiva solo en la frase clave ("visto por dentro").
- **Arco:** marco de las fotos (hero, cierre y la sección de la portada); el visor 360° va en marco recto porque sus botones van en las esquinas de arriba.
- **Precio (Jacobo, 2026-12-12):** $400.000, pago único, hasta 5 espacios (`PRECIO_360`, `ESPACIOS_360`). Más espacios o varias sedes se cotizan aparte. No cambia el extra de 360° por espacio de Antesala completa (`PRICING.pano`, D-112).
- **Ajustes (2026-12-11/12):** el ejemplo usa solo espacios que tienen 360° de verdad (Salón de eventos y Jardín de Casa Almendro, Habitación de Cénit Hotel, Domo de Frailejón); la recepción de Niebla Alta queda por fuera hasta que tenga su 360°. En el celular el visor no va dentro de la página (se adueña del dedo y traba el scroll, como en la unidad, D-117): se muestra quieto con "Ampliar el 360°" y se abre a pantalla completa. La página no usa las animaciones de aparecer al bajar, porque en el celular dejaban bloques vacíos.

**D-118 · 2026-12-11 · Exterior realista: la escena del visor renderizada en Blender con las cámaras del guiado; una sola petición a Kaggle**
- **Contexto:** Jacobo: "la mejora que más quiero… que se vea muchísimo más realista, con iluminación", en todos los lugares, de día y de noche, al nivel de la imagen de Higgsfield de Cénit; y "una sola petición que haga TODO" (cuota de 30 h/semana).
- **Decisión:** `exportar-exterior.spec.ts` exporta la escena del visor entera (también la del entorno, que `Backdrop` dibuja aparte) en coordenadas del mundo y las poses de cámara del guiado (`guiada.spec.ts`); `exterior.py` la renderiza en Cycles: cielo HDRI con sol girado a 3/4 de la fachada, materiales PBR reconocidos por el color de las constantes del código, árboles de Poly Haven en el sitio de los de esferas, prados con pasto, arbustos y flores (nodos de geometría), neblina por distancia y, de noche, interiores encendidos, ventanas de los vecinos con el mismo mapa del sitio, calle mojada, estelas de carros y luces de la ciudad en los cerros. Como la cámara es la misma, los contornos de los pisos del manifest siguen sirviendo (regla 9). Los assets salen de Poly Haven (CC0) con `assets_polyhaven.py`.
- **Kaggle:** un solo kernel con todo (interiores, La Pradera, exteriores), cada trabajo en su propio proceso: si uno falla se anota y se sigue; corte por reloj antes de las 12 h para no perder la salida. Con `"machine_shape": "NvidiaTeslaT4"` en `kernel-metadata.json`, como la prueba que sí corrió (sin ese dato, el kernel se queda en cola). Desde el 2026-12-11 todo kernel de la cuenta se queda en cola, incluso uno sin GPU: está por revisar en la web de Kaggle.

**D-117 · 2026-12-10 · La unidad abre con fotos y 3D; 360° orientados con puertas desde la cámara; doble toque en la maqueta**
- **Contexto:** Jacobo y su hermano: "la distribución está terrible"; el 360° de Blender abría mirando 90° corrido y los botones de espacio en espacio caían en la pared; tocar la maqueta sin querer metía al visitante a un espacio.
- **Decisión:** (1) la página de la unidad empieza con las fotos pasando solas y "Ver en 360°", y al lado el 3D o el plano; en el celular el 3D se abre aparte para no adueñarse del dedo. (2) Los 360° de Blender giran −90° al pintarse (`panoGiro`; los SVG de `panos.mjs` no) y sus puertas se calculan en `lib/content.ts` desde `eye`, el punto donde Blender puso la cámara (el más despejado del espacio, no el centro); un 360° con `hotspots` guardados los conserva. (3) En la maqueta, el primer toque marca el espacio y el segundo entra. (4) Los títulos de los hoteles van sin cursiva (la de Italiana era inclinada por el navegador); La Pradera conserva la suya (D-113). (5) Cénit, solo guiado. (6) La zona de las parcelaciones es una escalera de acercamientos que termina en la foto de los lotes, con transición de cuadritos (D-115 sigue: imagen estática, no GL JS).

## D-125 · La visita arranca con una entrada de sonido (2026-12-18)

**Contexto.** La pregunta del inicio se veía trabada (en PC y en celular) y el botón "Activar sonido" quedaba muy grande en el celular. Jacobo propuso preguntar antes de empezar.

**Decisión.** `/portada-nueva` abre con una pantalla negra: logo, "Esta visita tiene sonido", "Entrar con sonido" y "Entrar sin sonido". La intro (pregunta → ANTESALA → puerta) arranca al escoger; mientras tanto el 3D carga detrás y no dibuja hasta que el negro se va. Bajar con el scroll también entra, sin sonido. Después, el botón de sonido queda pequeño (solo ícono en el celular).

**Por qué.** La experiencia es con sonido y el navegador solo deja sonar después de un toque: el toque de entrada lo resuelve sin botones encima de la escena. Además la carga pesada (shaders, texturas) pasa antes de la pregunta, que era lo que la trababa.

## D-126 · Demo de reforma desde un plano: Zavalía 2000 para Núcleo (2026-12-19)

**Contexto.** Núcleo Constructora Boutique (reformas integrales, Buenos Aires) mandó un plano con medidas y fotos reales del antes y del después. Es la primera vez que una demo se arma desde el plano de un cliente.

**Decisión.** Un visor genérico de reformas (`/r/<clave>`, contenido en `content/reformas/<slug>/`). El plano se pasa a datos de forma semiautomática: las paredes se separan por color del PNG, se ajustan a rectángulos y se pasan a cm con las cotas. Las ventanas son los huecos del contorno y las mamparas el tramo que Núcleo confirmó; todo se revisa en `/r/<clave>/debug`. La maqueta es three.js: el plano entra en 2D y en ~3 s las paredes suben a 2,6 m. Paredes marfil, piso cálido, sin techo ni muebles; lo único especial son las mamparas. Cada ambiente con fotos abre su panel, con el antes y después primero.

**Por qué.** Es la experiencia de conocer la obra sin ir (regla 10), sin inventar nada: los nombres y medidas salen del plano y las fotos son de Núcleo. El enlace privado permite mandarlo sin que aparezca en Antesala. Letra Bodoni (Jacobo; Cormorant quedó fuera desde D-108). La persona de `comedor-3` va desenfocada; las fotos con marca de agua no se usan.

## D-127 · En la vista guiada, el 3D de un piso es el modelo del modo libre (2026-12-19)

**Contexto.** El botón «3D» de la vista guiada mostraba la planta como una ronda de fotos que giraba (`SpinPlan`). Al arrastrar mezclaba dos ángulos y se veía doble y transparente. Jacobo: «no se ve el 3D que teníamos en el modo libre». Además pidió quitar el modo libre de Niebla Alta y la calculadora de cuotas de Cénit.

**Decisión.** El «3D» de un piso en la guiada es el mismo modelo WebGL del modo libre (`FloorPlanModel`, en `components/guided/Piso3D.tsx`), cargado solo al tocar el botón. Es sólido, se gira con el dedo o el mouse, sin desplazamiento, y al tocar una habitación se abre su ficha. La cámara se aleja según el campo de visión, así la planta cabe entera al girarla. La ronda de fotos queda solo de respaldo para los hoteles sin plano por piso. Niebla Alta pierde el modo libre (`site.libre: false`), igual que Cénit, y la ficha de Cénit pierde la calculadora.

**Por qué.** Lo que se ve tiene que sentirse como un lugar (regla 10), y una imagen doble resta credibilidad (regla 9). El modelo ya existía y era el que Jacobo recordaba. Por ser un módulo dinámico no pesa en la primera carga.

## D-128 · Demo para colegios: Colegio Los Arrayanes en /e, con el plano ampliado (2026-12-20)

**Contexto.** Jacobo pidió una demo completa para venderles Antesala a colegios (`/e/colegio-demo`), con 8 zonas tocables y "Un día en el colegio" (entrada → salón → recreo → comedor → salida). El plano que trajo no tenía comedor, biblioteca, laboratorios ni coliseo.

**Decisión.** Se amplió el plano, que también es ficticio: una franja al norte del patio con Huerta, Comedor, Biblioteca y Laboratorio de ciencias, y la cancha de microfútbol como Coliseo cubierto. Jacobo vio el plano y lo aprobó antes de levantarlo. Los lugares de este tipo viven en `content/espacios/<slug>/` (`plano.json` con el formato de las reformas más un `tipo` por ambiente, y `lugar.json` con textos y zonas), se cargan con `lib/espacios.ts` y se sirven en `/e/<slug>`, reutilizando el visor de `components/reforma/`. Letra Bodoni como Zavalía, pública en "Demos" y fotos sacadas del mismo 3D en Blender.

**Por qué.** Sin esos espacios el recorrido del día no se podía contar, y la regla 9 pide que lo que dice la página esté en el plano. El `tipo` por ambiente permite dibujar pasto, canchas y muebles sin código por colegio (regla 1).

## D-129 · Colegio y reforma como páginas completas; fotos de /e desde el mismo 3D (2026-12-20)

**Contexto.** Jacobo vio el colegio (solo la maqueta) y la casa de Zavalía y pidió páginas enteras como las demás demos: «bajamos el nivel mucho».

**Decisión.**
- **Colegio:** sigue el orden de `docs/INVESTIGACION-COLEGIOS.md`: portada, etapa, recorrido, un día, voces de ejemplo, admisión, agendar y preguntas.
- **Casa:** portada con foto, la casa en 3D, antes y después, ambiente por ambiente y cierre con WhatsApp.
- **Lo que comparten:** la estructura de página (barra, botones, títulos, cierre, pie y barra fija en el celular) vive en `components/espacio/espacio.module.css`. La maqueta se monta al acercarse y se levanta al verse, así que ya no hay intro sobre ella.
- **Fotos y 360° de /e:** salen de la maqueta exportada a GLB y renderizada en Blender (`lugar_fotos.py`), con un cuaderno de Colab que lleva todo adentro.

**Por qué.** Lo que se vende es la experiencia completa del lugar (regla 10). Si las fotos salen del mismo 3D, coinciden con lo que se ve en la maqueta (regla 9), y el cuaderno autocontenido evita depender de Kaggle.

## D-130 · Literata en vez de la Bodoni itálica en colegio y reforma (2026-12-21)

**Contexto.** Jacobo, con el colegio: «esa letra enserio que confunde la vista». La Bodoni Moda itálica tiene trazos muy finos y en párrafos cansa.

**Decisión.** Las páginas de `/e` y `/r` (comparten `espacio.module.css`) usan Literata derecha en títulos y frases, sin itálicas. Cinzel queda para el nombre y Jost para el texto. Jacobo escogió entre Literata y Fraunces suave en una hoja de comparación.

**Por qué.** Literata es una serif de libro, tranquila y legible, que le va bien a un colegio. Fraunces ya es la letra de las parcelaciones. La Bodoni sigue siendo la letra de Antesala (D-108) en su propia página.

## D-131 · La portada del pasillo de puertas es la principal (2026-12-21)

**Decisión.** `/` abre con el pasillo de puertas, la bienvenida y la página en orden de historia. La portada anterior (el recorrido del apartamento) queda en `/portada-anterior`, fuera de los buscadores, y `/portada-nueva` lleva a `/`.

**Cambios de ese mismo día, pedidos por Jacobo:**
- Junto a «Lo que una galería no alcanza a explicar», el mismo dormitorio en foto y en 360°.
- Las tres razones van con su dibujo.
- La página web tiene su propia sección, hecha por Mamut Herd.
- «Qué necesitamos» dice que los planos no son obligatorios y que con modelos 3D o renders construimos la experiencia.
- Al final del pasillo hay un botón «Volver a las puertas».
- **Sonido:** el fondo se apaga al abrirse la puerta del fondo. Con la luz suena un «wooo» y Antesala aparece en silencio.

## D-132 · Las fotos de /e llevan acabados propios, foto vertical y el logo del lugar (2026-12-22)

**Contexto.** Las primeras fotos del colegio salían de la maqueta tal cual: paredes vacías, muebles macizos, ventanas negras. En la maqueta, vista desde arriba, eso no se nota; parado adentro, sí. Jacobo: «presenta, no se siente la experiencia».

**Decisión.**
- `pipeline/realista/lugar_acabados.py` viste el mismo GLB antes de renderizar: texturas, cielo raso con luces, vidrios limpios, libros, carteleras, matas, árboles, pasto y sol. No mueve muros, ventanas ni muebles.
- Lo que cambie lo que hay en un espacio (como las sillas de la biblioteca) va también en `components/reforma/acabados.ts`, para que la maqueta y la foto coincidan (regla 9).
- Cada zona puede tener `<zona>-foto-v.webp`, vertical, para el celular. Sin ella se usa la apaisada (regla 2).
- El logo del lugar es `public/<slug>/logo.svg`, a una tinta; `Simbolo.tsx` lo pinta del color del texto. Sin logo queda solo el nombre.

**Por qué.** Se vende conocer el lugar (regla 10): la foto en primera persona es lo que más se mira, y sale de la misma maqueta sin gastar créditos.

## D-133 · El panel del rector: la planta pintada con lo que más miran (2026-12-22)

**Contexto.** El panel de los hoteles vende el ahorro en comisiones. Un colegio no paga comisiones: le interesa qué familias vienen, qué les llama la atención y cuándo.

**Decisión.** `/e/<slug>/panel`, con cuatro bloques: visitas por confirmar (día, franja y etapa), la planta del colegio pintada según lo que más se abre, a qué horas entran (y cuántas con el colegio cerrado) y visitas por día.
- Sin `?k=` muestra datos de ejemplo, solo en lugares con `panelEjemplo: true` en `lugar.json`. Con el enlace secreto trae los datos reales.
- La página del colegio mide con la misma tabla `eventos` de los hoteles: visita, empezar el día, zona abierta y mensaje por WhatsApp con etapa, día y franja. El nombre de la familia no se guarda.

**Por qué.** Lo que se muestra en la demo es lo que se entrega (regla 7), y la planta es algo que el rector reconoce de una.

## D-134 · Universidades: el campus en la maqueta, un programa por dentro (2026-12-24)

- **Decisión:** el campus completo se muestra solo en la maqueta del navegador. Las fotos y los 360° se hacen de un programa a la vez (en la demo, Psicología), y se cobra por programa, no por edificio.
- **Por qué:** el aspirante escoge una carrera, no un campus. Además, así un campus de siete edificios cuesta casi lo mismo de producir que uno de dos, y se puede empezar con una sola facultad.
- **Descartado:** renderizar todos los edificios (no cabe en Colab gratis ni en este computador, y nadie los recorrería completos).
- **También:** lo que la página dice según el tipo de lugar vive en `textos` de `lugar.json`, no en los componentes (regla 1).

## D-135 · Las páginas de un lugar se abren como una puerta (2026-12-24)

**Contexto.** Jacobo vio la demo de la universidad «sencilla, desordenada, genérica y sin el efecto de Antesala». Tenía márgenes distintos en cada bloque, franjas crema y azul alternadas, tarjetas, citas de ejemplo y ninguna puerta.

**Decisión.** Un solo gesto en toda la página: la puerta.
- **Al cargar:** dos hojas con el símbolo del lugar se abren y dejan ver la portada.
- **En el recorrido:** el espacio que sigue se abre en medio del anterior; al devolverse, la puerta se cierra.
- **En las etapas:** cada espacio se ve por un vano. Siempre hay uno abierto.
- **Dos partes:** de noche se recorre y al final se sale a la luz (agendar y preguntas). Todo sobre un mismo margen.

**Consecuencias.** Vale para todos los lugares de `/e` (universidad y colegio): está en el visor, no en el contenido. La universidad ya no lleva voces de ejemplo. El primer paso del día no debe usar la misma zona que la portada, o la puerta no se nota.
