# "Escoja su habitación": después de reservar

Diseño y plan corto. **Todavía no hay código.** Bloque C de la revisión antes de vender (2026-11-30).

## La idea

El huésped ya reservó por Booking, Airbnb, Expedia o directo, y le asignaron una **categoría**: "Suite con balcón", por ejemplo. Antes de llegar, el hotel le manda un enlace por WhatsApp o por correo. Ahí el huésped:

1. ve el edificio o el terreno y **las unidades libres de su categoría** en sus fechas;
2. las compara: piso, vista, cercanía al ascensor o a la fogata;
3. elige **la suya**, con el extra si lo tiene (por ejemplo, +$60.000 por la vista);
4. lo confirma por WhatsApp al hotel, con un mensaje ya escrito: código de reserva, unidad elegida y extra.

Ventajas para el hotel:
- **Vende un extra** (vista, piso alto o esquina) que hoy no cobra.
- **El huésped llega contento**, porque escogió.
- **Antesala se usa también con las reservas que entran por OTA**, no solo con las directas. Es un argumento fuerte con hoteles que reciben la mayoría de sus reservas por Booking.

## El enlace

```
https://<dominio>/h/<hotel>/escoger?c=<categoría>&d=<llegada>&n=<noches>&r=<código del hotel>
```

- `c`: id de la categoría, la que vendió la OTA.
- `d`: fecha de llegada (AAAA-MM-DD). `n`: número de noches.
- `r`: el código con el que el hotel reconoce la reserva. No es un dato personal: es su número interno. **No se ponen nombres, correos ni teléfonos en el enlace.**
- El hotel lo arma con un pequeño formulario en su panel (fase 1) o, mientras tanto, a mano o con una plantilla de WhatsApp.

## Pantallas (móvil primero, 390 px)

1. **Entrada.** Arriba: "Hola, escoja su habitación". Debajo: la categoría y las fechas ("Suite con balcón · 12 al 15 de diciembre") y una línea que explica el extra ("Algunas tienen mejor vista: se paga la diferencia al llegar"). Botón: **Ver las disponibles**.
2. **Elegir.** La vista guiada de siempre, pero:
   - solo se encienden las unidades **de esa categoría y libres en esas fechas**; las demás quedan apagadas y no se pueden tocar;
   - cada pin dice la unidad y el extra ("502 · +$60.000"), o "sin costo";
   - en el celular, la tira de abajo lista solo esas unidades.
3. **Ficha.** La misma ficha de la unidad (plano, fotos, 360°, vista desde la ventana), con el extra a la vista y el botón **Elegir esta**.
4. **Confirmar.** Un resumen: unidad, fechas, extra y total del extra. El botón **Confirmar por WhatsApp** abre el mensaje listo:
   > Hola, tengo la reserva R-12345 (Suite con balcón, 12 al 15 de diciembre). Escogí la Suite 502, con vista a los cerros (+$60.000 por noche). ¿Me la confirman?

   El hotel confirma a mano. Así no hace falta conectarse a su sistema.

## Qué ya existe y qué falta

Ya existe:
- la vista guiada;
- la ficha;
- el extra por unidad (`viewPremiumCOP` en `hotel.json`);
- el mensaje de WhatsApp (`lib/whatsapp.ts`);
- los colores de libre y ocupada;
- la "unidad exacta" (`ExactUnitPicker`).

Falta:
1. **La disponibilidad por fechas.** Hoy cada unidad tiene un solo `occupied` para toda la demo. Para esto hace falta saber qué unidades están libres en esas fechas. Opciones, de menos a más trabajo:
   - **a)** El hotel marca a mano, en su panel, las unidades libres de la semana.
   - **b)** El enlace trae la lista de unidades permitidas (`&u=501,502,503`), y el hotel decide al mandarlo.
   - **c)** Conexión con su motor o su channel manager.

   **Recomendado para empezar: b)**. No necesita nada nuevo del lado del hotel.
2. **La ruta `/h/<hotel>/escoger`:** reutiliza `GuidedView` con un filtro de unidades y la etiqueta del extra en los pines. Calculo 1 o 2 sesiones.
3. **El mensaje de confirmación** en `lib/whatsapp.ts`, con código, unidad y extra. Media sesión.
4. **Analítica:** dos eventos nuevos, `escoger` (abrió el enlace) y `escogio` (confirmó), para contarle al hotel cuántos extras vendió. Ya cabe en `docs/ANALITICA.md`.

## Para decidir (Jacobo)

- ¿El extra se cobra por noche o una sola vez?
- ¿El hotel paga algo adicional por esta función, o va incluida en Inmersivo?
- ¿Empezamos con b), la lista de unidades en el enlace?
