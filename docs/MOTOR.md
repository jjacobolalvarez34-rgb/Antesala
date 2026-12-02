# Reservar con el motor del hotel

Por defecto, "Reservar" abre WhatsApp con un mensaje ya escrito: unidad, fechas y huéspedes. Si el hotel tiene motor de reservas (Cloudbeds, SiteMinder, Little Hotelier, el suyo), la ventana de reserva muestra primero **Reservar en línea**. Ese botón abre su motor con la habitación y las fechas en la dirección. WhatsApp queda debajo, como segunda opción.

## Cómo se configura (por hotel, sin código)

En `content/hotels/<slug>/hotel.json`, en `contact.bookingUrl`, va una plantilla:

```json
"contact": {
  "whatsapp": "573001234567",
  "bookingUrl": "https://reservas.mihotel.com/book?room={unidad}&checkin={llegada}&checkout={salida}&adults={huespedes}"
}
```

| Marcador | Se reemplaza por |
|---|---|
| `{unidad}` | id de la unidad (`502`) |
| `{habitacion}` | nombre de la unidad (`Suite 502`) |
| `{llegada}` / `{salida}` | fechas en AAAA-MM-DD |
| `{noches}` | número de noches |
| `{huespedes}` | número de huéspedes |

Cada motor usa sus propios nombres de parámetros (`checkin`, `arrival`, `date_from`…). Se arma la plantilla con los que pide el motor del hotel. Si el motor no recibe la habitación, se deja sin `{unidad}`. También puede ser una ruta del mismo sitio, que empiece por `/`.

Cada clic en "Reservar en línea" queda en la analítica como evento `motor` (docs/ANALITICA.md).

## En la demo

Niebla Alta apunta a `/motor-demo`, una página de ejemplo que muestra lo que recibiría el motor del hotel: habitación, llegada, salida y huéspedes. Para mostrarlo en una llamada: abre Niebla Alta → una habitación → Reservar → elige fechas → **Reservar en línea**.
