# Zavalía 2000 · demo para Núcleo Constructora Boutique

Demo de venta para Núcleo Constructora Boutique (reformas integrales, Buenos Aires): mostrar la idea y cerrar. Poco detalle, sin acabados. Ruta: `/r/zavalia`. Material original: `docs/nucleo-zavalia (2).zip` (plano 960×640 con medidas y fotos reales de 960 px, del antes y del después).

**Regla de oro: no se inventa nada.** Ni nombres, ni historias, ni años, ni precios, ni metros cuadrados que no estén en el plano. Título: "Zavalía 2000" / "Reforma integral · Núcleo Constructora Boutique".

## Estado (2026-12-19, madrugada)

- **Enlace privado:** https://antesala-mauve.vercel.app/r/zavalia-c78caba3 (noindex, sin enlaces ni sitemap). Debug del plano: `/r/zavalia-c78caba3/debug`.
- **Hecho:** pasos 1, 2 y 3 completos. Letra Bodoni Moda (Jacobo). La persona de `comedor-3` va desenfocada. Vista previa al compartir: `og.jpg`, con las mamparas.
- **Cómo se sacó el plano:** scripts en `pipeline/reforma-plano/zavalia/` (ext2–ext4, gen.py; el orden está en su LEEME). Las paredes se separan por gris (< 200), se limpian por tamaño de componente y se ajustan a rectángulos. Escala: 34,06 px/m en x y 32,66 px/m en y (el PNG no está a escala igual en los dos ejes). Para otra reforma, conviene volverlos un pipeline genérico (hoy las exclusiones y los ambientes son de este plano).
- **Abierto:** el número de WhatsApp (hoy el de Antesala) y cuál es el baño de `bano-1`. La nota `porConfirmar` de `bano-1` es interna: no se muestra en la página, para no poner dudas frente a los clientes de Núcleo.
- **Nombres de los ambientes:** son los del plano (o los del LEEME de Núcleo, como "dormitorio de servicio"), sin calificativos deducidos. Por eso hay tres "Dormitorio" y dos "Baño"; las medidas los distinguen.
- **Revisado en producción (19-dic, madrugada):** PC, celular y sin WebGL sin errores; las 17 etiquetas montadas; el vaivén no saca la casa del encuadre; el panel del celular deja ver el ambiente; la pantalla completa se maneja con mouse, teclado y dedo.

## Lo que hay

- **Plano:** 17 ambientes con medidas (aproximadas, según el propio plano) y cotas generales. Escala: ~33 px por metro (9,10 m del living ≈ 300 px), así que la precisión es de unos 3 cm.
- **Fotos del después:** living (2), comedor (4), comedor diario (2), cocina (2), baño (1). `comedor-3` tiene una persona: no se usa.
- **Antes y después:** 6 parejas en `LEEME.md` (primero la del comedor, la pared que se volvió mamparas). `bano-antes-3` y `bano-antes-4` tienen marca de agua de otro aviso: no se usan.
- **Encuadres distintos:** las parejas no se tomaron desde el mismo punto. Unas alinean bien (comedor-mamparas, comedor-ventanal, cocina) y otras poco (living, baño, comedor diario). Cada pareja lleva su recorte a mano, centrado en lo que coincide (ventana, puerta), y se revisa en captura.

## Cómo se arma (regla 1: el contenido va en una carpeta, no en el código)

```
content/reformas/zavalia/
  plano.json      # paredes (rectángulos en cm), ambientes (polígonos + nombre + medidas del plano), huecos, mamparas
  reforma.json    # título, fotos por ambiente, parejas antes/después con su recorte, WhatsApp
public/demo/zavalia/   # fotos en webp (la más grande ~150 KB; livianas, como las demás de public/demo)
app/r/[reforma]/page.tsx          # el visor
app/r/[reforma]/debug/page.tsx    # el JSON dibujado encima de plano.png (noindex)
components/reforma/               # visor genérico de reformas (sirve para la próxima constructora)
```

El JSON usa el mismo tipo de plano que ya tienen los hoteles (`PlanGeometry` en `lib/types.ts`), así se reutilizan `planToMesh` (paredes de 2,6 m con vanos, un piso por ambiente) y `PlanSvg` (el plano 2D clicable, que es el respaldo sin WebGL).

## Pasos

### Paso 1 · El plano a datos (no se salta)

1. Sacar las paredes de `plano.png` de forma semiautomática: las paredes son gris oscuro, se separan por color y se ajustan a rectángulos rectos. Después, revisión a mano.
2. Pasar de píxeles a centímetros con las cotas (living 9,10, comedor 7,65, laterales 4,10 / 3,50 / 3,45) y comprobar contra el resto de las medidas.
3. Ambientes como polígonos con su nombre y sus medidas tal como están en el plano. Huecos de puertas donde el plano dibuja el arco.
4. Mamparas: el plano muestra una pared con puerta entre el comedor y el comedor diario. Núcleo confirmó que esa pared ahora son mamparas, así que en el JSON va como `mampara` en ese tramo. El largo exacto se estima con las fotos y queda anotado como estimado.
5. `/r/zavalia/debug`: el JSON semitransparente encima de `plano.png`. Se ajusta hasta que coincida y se revisa la captura antes de seguir.

### Paso 2 · El plano que se levanta (react-three-fiber, ya instalado)

- Entrada: el plano en 2D desde arriba, en líneas finas marfil sobre azul noche (#0E1730).
- Unos 3 s, con GSAP (regla 8): las paredes suben a 2,6 m mientras la cámara se inclina a una vista diagonal de maqueta. Es el momento wow y tiene que ser suave.
- Paredes marfil mate (#F1EEE7), piso de un tono cálido, sin techo y sin muebles. Lo único especial son las mamparas: vidrio esmerilado con marco negro en cuadrícula, como en las fotos.
- El nombre de cada ambiente flota encima (Cormorant itálica). Con hover o toque, su piso se enciende en champaña (#D2B88C).
- Ambientes con fotos (living, comedor, comedor diario, cocina, baño suite): la cámara se acerca y se abre el panel. Si el ambiente tiene pareja, va primero el deslizador antes/después y luego las demás fotos. En el celular se desliza; al tocar, pantalla completa. El baño es el de la suite, "por confirmar" en el código.
- Ambientes sin fotos: solo se encienden y muestran el nombre y las medidas. Sin panel vacío.
- Botones "Ver toda la casa" y "Plano / 3D". Si nadie la toca, la maqueta gira despacio.

### Paso 3 · Alrededor, mínimo

- Arriba: "Zavalía 2000" / "Reforma integral · Núcleo Constructora Boutique".
- Sección "Antes y después": las 6 parejas en el orden de `LEEME.md`, empezando por el comedor. Línea vertical que se arrastra; etiquetas "Antes" y "Después" pequeñas, en Jost.
- Abajo: botón de WhatsApp "Quiero reformar mi casa" (el número es una variable en `reforma.json`).
- Colores de Antesala: azul #111B33, marfil #F1EEE7, champaña #D2B88C. Letras: Cormorant itálica, Cinzel y Jost.

### Calidad

- Primero el celular, fluido en gama media: un solo material de paredes, pisos combinados, nombres en HTML posicionado (no 17 textos 3D) y DPR limitado.
- Fotos en webp con carga diferida.
- Sin WebGL: el plano 2D clicable con las mismas fotos y el mismo panel.
- Capturas a 390 y a 1440, corregir lo que se vea mal, y lint, typecheck y build.
- Página con noindex y sin enlace desde la portada: son fotos reales de una casa real.

## Pendiente de Jacobo

- El número de WhatsApp (¿el de Núcleo o el de Antesala?).
- Cormorant: Antesala la había dejado (D-108, titulares en Bodoni Moda), pero el pedido la nombra. Se usa en esta demo.
