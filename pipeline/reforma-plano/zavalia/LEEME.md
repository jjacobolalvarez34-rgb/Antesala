# Plano de Zavalía 2000: de plano.png a plano.json

Scripts tal como se usaron la noche del 2026-12-18 para sacar `content/reformas/zavalia/plano.json` del plano del cliente. Se guardan para poder regenerarlo o corregirlo. **Todavía no son un pipeline genérico:** las cajas de exclusión, los polígonos de los ambientes y la escala son de este plano.

Se corren desde una carpeta de trabajo (`.tmp/trabajo/zavalia/`) que tenga el plano en `zip/nucleo-zavalia/plano.png` (viene en el zip del cliente). Requieren Python con Pillow y numpy.

| Orden | Script | Qué hace | Deja |
|---|---|---|---|
| 1 | `ext2.py` | Separa el gris de las paredes (< 200) y etiqueta componentes conectados | `lab.npy`, `comps.json` |
| 2 | `ext3.py` | Se queda con los componentes de pared (área ≥ 400, más la isla de la cocina) | `walls.npy`, `walls2.png` |
| 3 | `ext4.py` | Quita muebles y textos (cajas de exclusión), arma rectángulos y busca ventanas por el borde exterior | `geo_px.json`, `walls3.png` |
| 4 | `gen.py` | Pasa de píxeles a centímetros (escala distinta en x y en y, sacada de las cotas), agrega mamparas, baranda del balcón y ambientes | `content/reformas/zavalia/plano.json` |
| — | `ver.py` | Dibuja el JSON sobre el plano para revisarlo (también está `/r/<clave>/debug`) | imagen de control |

Escala: `X0=49.1, SX=34.06 px/m, Y0=139.0, SY=32.66 px/m`. El PNG no está a la misma escala en los dos ejes (~4 %).
