# UNIVERSIDAD.md: la demo para universidades

Página: `/e/universidad-demo`. **Universidad Los Alisos** es ficticia y la página lo dice siempre. Se empezó el 2026-12-24 con el mismo visor del colegio (`docs/COLEGIO.md`): lo nuevo es contenido y unos tipos de espacio más, no otra página.

## La idea

Un aspirante no escoge un campus: escoge una carrera. Por eso el campus se ve completo por fuera y **un programa se recorre por dentro** (aquí, Psicología).

- **El campus entero va solo en la maqueta del navegador.** No se renderiza ningún edificio por dentro, así que un campus de siete edificios pesa casi lo mismo que uno de dos.
- **Las fotos y los 360° son de un solo programa**, unos ocho espacios, más el prado.
- **Se cobra por programa, no por edificio.** Una universidad de uno o dos edificios empieza con la maqueta y un programa. Una grande empieza igual, y cada facultad se suma después con su propio presupuesto.
- **En una universidad de verdad las fotos y los 360° se toman allá.** En la demo se hacen en Blender porque el lugar no existe.

Lo que una universidad no arma fácil por su cuenta es el conjunto: el recorrido contado por carrera, la maqueta que se toca, la visita que se agenda desde ahí y el panel con lo que miran los aspirantes.

## El lugar

Campus de 132 × 96 m, en `pipeline/reforma-plano/universidad/gen.mjs`, que escribe `content/espacios/universidad-demo/plano.json`.

| Edificio | Cómo se ve |
|---|---|
| Facultad de Psicología | Abierta por dentro: un claustro de 48 × 35 m alrededor de un patio |
| Ingeniería, Biblioteca central, Ciencias de la salud, Bienestar | Cerrados: se tocan y cuentan qué hay en cada uno |

Los espacios de Psicología: entrada, salones (y sala de cómputo), neurociencias, cámara de Gesell (entrevista y observación, con el espejo entre las dos), consultorios (tres, con sala de espera y sala de grupos), sala de lectura, cafetería y patio.

## Lo que se agregó al visor

- **Dos niveles de zonas:** una zona puede tener `padre`. En el campus se ven los edificios; al entrar a la facultad, sus espacios. Los botones de abajo y la planta chica siguen el mismo orden (`components/espacio/niveles.ts`).
- **`textos` en `lugar.json`:** lo que la página dice de cada tipo de lugar («Un día en el colegio», «La inscripción, en tres pasos»). Ya no hay textos de colegio en los componentes.
- **Etapas con `zona` propia:** «Primeros semestres» abre los salones.
- **Tipos de espacio:** `campus`, `prado`, `edificio`, `neuro`, `entrevista`, `observacion`, `espera`, `consultorio`, `grupo`.
- **Edificios cerrados** por volúmenes y pisos, con fachada de ladrillo o de concreto (`components/reforma/campus.ts`).

## Las fotos

`python pipeline/realista/lugar_notebook.py universidad-demo` arma el cuaderno de Colab. Usa los mismos programas del colegio; lo propio de un campus (ladrillo, caminos, agua, pasto, el espejo de Gesell) solo entra si el plano tiene un ambiente `campus`. La cámara de cada foto se puede escribir en el plano (`camara`).

Los edificios cerrados no llevan foto: ahí la página muestra la maqueta.

Desde el 2026-12-24 están las definitivas: nueve espacios con foto, vertical para el celular y 360°, y la página está enlazada en el pasillo de la portada y en «Demos». Si se repiten, al volver de Colab `python pipeline/realista/importar_lugar.py universidad-demo <zip>` convierte las fotos a webp en `public/universidad-demo/` (`<zona>-foto.webp`, `-foto-800.webp`, `-foto-v.webp` y `-360.webp`).

## Reglas del contenido

Nada de cifras que parezcan reales: ni matrícula, ni número de estudiantes, ni acreditaciones, ni convenios. Tampoco testimonios inventados.
