# Replicar la tecnología de Antesala en otro tipo de espacio

Guía para llevar lo que hace Antesala con hoteles a otro negocio: un gimnasio, un coworking, un edificio en venta o un club. Está pensada para un **proyecto aparte**, con su propia marca y su propia web, que reutiliza el visor de Antesala.

Escrita el 2026-11-28 desde el repo de Antesala (`D:\Repositorios\Antesala`). Para el detalle de producción de un lugar, ver también `docs/PRODUCCION.md` y el agente `.claude/agents/productor.md`.

---

## 1. Qué se reutiliza tal cual

| Pieza | Dónde está en Antesala | Qué hace |
|---|---|---|
| Visor 3D (modo libre) | `components/scene/` | Edificio con su barrio, pisos que se abren, plantas amobladas, maqueta de cada unidad, 360°, día y noche |
| Vista guiada | `components/guided/`, `pipeline/guiada.spec.ts` | Recorrido "como un video", prerenderizado desde el 3D: llegada, torre con pisos, planta (2D o 3D giratoria), unidad |
| Elegir el modo | `components/hotel/TourChooser.tsx` | "Recorrido 3D" pregunta guiado o libre; selector entre los dos en el mismo lugar |
| Planos | `lib/plan.ts`, `components/plan/` | Planos SVG en centímetros → planta 2D interactiva y 3D |
| Contenido validado | `lib/content.ts`, `lib/types.ts` | Un lugar = una carpeta (`hotel.json`, `tokens.json`, `plans/`, `media/`); el build valida la coherencia |
| Producción 3D realista | `pipeline/realista/` | Blender: amueblar, hornear luz, fotos y 360° (`lote*.py`), optimizar GLB para celular |
| Temas de la página | `app/_demo/entrada.tsx`, `tokens.json` → `look.theme` | Claro, "noche", "bruma"; colores, fuentes y esquinas por lugar |
| Catálogo de diseños | `docs/disenos/` + `pipeline/catalogo_web.py` | Seis diseños de página para elegir el estilo con el cliente |
| Idiomas | `lib/i18n.ts`, `lib/i18n-en.ts`, `content/<lugar>/i18n/en.json` | Español e inglés sin recargar el 3D |

## 2. Qué cambia para un gimnasio

El modelo de datos es **niveles → unidades → espacios** y un gimnasio cabe sin forzarlo:

| Hotel | Gimnasio |
|---|---|
| Piso | Piso o sede |
| Habitación o apartamento | Sala: pesas, cardio, clases, piscina, funcional |
| Espacio de la habitación (baño, balcón) | Zona de la sala: máquinas, área libre, vestier |
| Lugar común (lobby, terraza) | Recepción, vestieres, cafetería, parqueadero |
| Precio por noche | Plan o membresía |
| Libre / ocupada | Aforo u horario de la sala |
| "Reservar" | "Agendar clase de prueba" o "Inscribirme" |

Lo que hay que **construir** (no existe todavía):

1. **Una oferta nueva.** Hoy existen `noche`, `mes` y `venta` (`lib/types.ts` → `Offer`, `lib/hotel.ts` → `OFFER`). Hay que agregar una, p. ej. `membresia`, con su sufijo ("/ mes"), la etiqueta del precio, el botón y los textos de disponible y lleno.
2. **Disponibilidad por horario y aforo.** El modelo actual es libre u ocupada. Para un gimnasio: cupos por franja horaria (aforo de la sala, clases con horario). Lo mínimo para una demo: un texto de horario por sala y `occupied` como "lleno ahora".
3. **Muebles de gimnasio** para la planta y la maqueta: caminadora, bicicleta, elíptica, rack, banco, mancuernas, colchoneta, espejo, casilleros. Se agregan:
   - en el armador de muebles low-poly del visor (`components/plan/furniture*`, `data-item` en los SVG; ver `docs/CONTENIDO.md` §4);
   - en `pipeline/realista/amoblar.py` para el horneado realista.
4. **Vocabulario.** Hoy dice "habitación", "piso", "huésped". En la otra web se cambia en el diccionario de la interfaz y en `OFFER`, nunca dentro de los componentes.

## 3. Dos caminos para el negocio nuevo

**A. Repo aparte (recomendado).** Copiar el visor a un proyecto nuevo con su marca, su web y sus demos de gimnasio. Cada negocio queda limpio y con su propio mensaje de venta. El costo: los arreglos del visor hay que llevarlos a los dos repos.

**B. Un solo producto con "nicho" configurable.** Un ajuste por instalación (`nicho: hotel | gimnasio | ...`) que cambia el vocabulario, la oferta y la página de venta. Mantiene un solo código, pero mezcla dos negocios en una web. Tiene sentido solo si se vende como plataforma ("su espacio en 3D") y no como "para hoteles".

Decisión abierta 17 en `docs/ESTADO.md` (Antesala).

## 4. Cómo producir la primera demo de gimnasio

1. Leer `docs/PRODUCCION.md` §0 y elegir camino (sin información, con planos o con fotos).
2. Construir lo del §2 de esta guía (oferta, muebles, vocabulario) y validar con un caso pequeño.
3. Copiar la plantilla `replicar/plantilla/` a `content/hotels/<gimnasio>/` y llenarla: un edificio de 2 o 3 pisos, 4 a 6 salas, recepción y vestieres.
4. Planos SVG de cada sala con sus `data-item` de gimnasio (ver `docs/CONTENIDO.md` §4).
5. `pnpm build` → recorrido libre listo.
6. 3D realista: `python pipeline/realista/lote.py <slug>:<sala> …` y `lote_plantas.py` (mejor en un PC con tarjeta de video).
7. Vista guiada: `HOTEL=<slug> CUADROS=84 npx playwright test -c pipeline/renders.config.ts guiada.spec` y, si se quiere la planta en 3D, `GIRO=1 … -g giro`.
8. Revisar con capturas a 390 y 1440 px. La lista de coherencia está en `docs/CONTENIDO.md` §9.

## 5. Plantilla

`replicar/plantilla/` tiene el esqueleto mínimo de un lugar (`hotel.json`, `tokens.json` y un plano de ejemplo) con los campos que pide el validador. Reemplazar los textos entre `<…>`.
