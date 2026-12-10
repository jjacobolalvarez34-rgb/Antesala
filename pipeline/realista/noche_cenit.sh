#!/usr/bin/env bash
# Cénit: vuelve a hornear las plantas de los pisos con el sol alto (2026-12-09, "la sombra de los de atrás").
# Exporta del visor, así que necesita el build hecho y el servidor corriendo (pnpm build && pnpm start).
# Prioridad alta: corre de noche, cuando nadie usa el PC. Uso (en Git Bash, desde la raíz): bash pipeline/realista/noche_cenit.sh
set -u
( while sleep 20; do wmic process where "name='blender.exe'" CALL setpriority 128 > /dev/null 2>&1; done ) &
SUBE=$!
python pipeline/realista/lote_plantas.py cenit:3 cenit:1 cenit:2
kill $SUBE
# el mismo piso para la versión hotel (cenit-hotel) y la preventa
cp content/hotels/cenit/media/realista/planta-*.glb content/hotels/cenit-hotel/media/realista/
node pipeline/gen_cenit_inversion.mjs
echo "listo: revisar /h/cenit/piso/3 y subir"
