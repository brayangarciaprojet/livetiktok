#!/bin/bash
# motor/todo.sh <número de video> [escala: 2 = 1080×1920, 0.6667 = prueba rápida]
# Corta las voces, graba en 4 partes a la vez (cada corte cae en un cambio de toma), las junta y pone el sonido.
# Necesita: ffmpeg, python3 con numpy y scipy, playwright, y tus audios en mis-sonidos (fondo, cambio y baile)
set -e; M=$(cd "$(dirname "$0")" && pwd); export VIDEO=$(cd "$M/../$1" && pwd); E=${2:-2}; O=$VIDEO/salida; P=${PUERTO:-3470}; mkdir -p "$O"; cd "$M"
(cd ../.. && PORT=$P exec node servidor/index.js > /dev/null 2>&1) & S=$!; trap 'kill $S 2>/dev/null' EXIT; sleep 2
python3 corta.py "$VIDEO" > /dev/null; node sonidos.cjs $P "$O/fx"; node graba.cjs $P "$O/v" 1 fotos:0 > /dev/null
C=($(python3 -c "
import json;d=json.load(open('$O/v.json'));T=[a for a,b in d['tomas']];D=d['dura'];print(*[repr(round(x,5)) for x in [0,*[min(T,key=lambda x:abs(x-D*i/4)) for i in (1,2,3)],D]])"))
H=(); for i in 0 1 2 3; do node graba.cjs $P "$O/v-$i" $E ${C[$i]} ${C[$((i+1))]} & H+=($!); done; for h in "${H[@]}"; do wait $h; done
for i in 0 1 2 3; do echo "file '$O/v-$i.mp4'"; done > "$O/v.txt"; python3 mezcla.py "$VIDEO" "$O/v.json" "$O/v.wav"
ffmpeg -v error -y -f concat -safe 0 -i "$O/v.txt" -i "$O/v.wav" -c:v libx264 -preset fast -crf 20 -maxrate 12M -bufsize 24M -pix_fmt yuv420p -af "loudnorm=I=-13:TP=-2:LRA=9,aresample=48000,alimiter=limit=0.75:level=disabled:attack=2:release=60" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart "$O/video-$1.mp4"; echo "Listo: $O/video-$1.mp4"
