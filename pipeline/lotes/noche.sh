#!/usr/bin/env bash
# La Pradera: tanda de la noche. Prueba en baja (para revisar la luz) y después el aéreo final,
# que también escribe content/hotels/pradera/aereo.json. Prioridad alta: corre de noche, cuando nadie usa el PC.
# Uso (desde la raíz del repo, en Git Bash): bash pipeline/lotes/noche.sh
set -u
BLENDER="D:/Herramientas/blender-5.2.4-windows-x64/blender.exe"
OUT="D:/Repositorios/Antesala/.tmp/trabajo"
mkdir -p "$OUT"

correr() { # nombre muestras ancho
  echo "$(date +%H:%M) empieza $1"
  "$BLENDER" -b -P pipeline/lotes/lotes.py -- aereo "$OUT/$1.jpg" "$2" "$3" > "$OUT/$1.log" 2>&1 &
  local pid=$!
  sleep 5
  wmic process where "name='blender.exe'" CALL setpriority 128 > /dev/null 2>&1 # 128 = alta: de noche nadie usa el PC
  wait $pid
  echo "$(date +%H:%M) termina $1"
}

PINOS=9000 correr pradera-prueba4 16 900
correr pradera-aereo 64 2400
