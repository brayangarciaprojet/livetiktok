# Videos de promoción

Se hacen con la misma ciudad y los mismos personajes del juego, movidos cuadro a cuadro por un guion.

- `motor/`: lo que comparten todos (escena, letras 3D, letreros, transiciones, cámara, mezcla de sonido).
- `1/`: «¿Y a ti… te dejaría pasar?». `guion.js` son las tomas; `frases.py` dice dónde está cada frase en las grabaciones.
- `2/`: «La guerra por el puesto #1». Andrés y Lucía se pelean el primer lugar con rosas, cohetes y un meteorito.
- `3/`: «Cinco minutos de poder». Mateo manda un león y es el jefe por cinco minutos… hasta que llega la abuela.
- `4/`: «Las peores excusas para entrar». Cuenta regresiva del 5 al 1 mientras a Don Rigo se le acaba la paciencia.
- `5/`: «Un día en la vida de Pipo». Solo quiere comerse su pan y no lo dejan.
- `6/`: «Si te ríes, pierdes». Todos quieren hacer reír a Don Rigo: una abeja, una señora que se infla y un pollito igualito a él.
- `7/`: «¿Quién se robó el sello?». El detective Pipo persigue a una gallina… y Don Rigo tuvo el sello pegado en la espalda desde el principio.
- `8/`: «¿Pasa o no pasa?». Tres casos y tres segundos para adivinar; el último nadie lo acierta.
- `9/`: «POV: te toca pasar por Migraciones». Todo visto desde tu carro, con un GPS que opina.
- `10/`: «3:00 AM en Migraciones». Don Rigo en pijama y un fantasma con el pasaporte vencido desde 1820.
- `11/`: «¿Por qué Don Rigo siempre está enojado?». Tres teorías falsas y una piedrita que lleva veinte años en su zapato.
- `12/`: «Amor sin visa», frutinovela, capítulo 1. Un plátano, una fresa y un hijo que salió piña.
- `13/`: «Elige una maleta y te digo tu 2027». Cuatro maletas, cuatro destinos con trampa.
- `14/`: «Las cábalas más raras de Año Nuevo». Calzón amarillo, doce uvas, maletas, lentejas y una mesa llena de gente.
- `15/`: «¿Quién es el impostor?». Tres rondas y una pregunta trampa: ¿cuántas gallinas pasaron? (son seis).
- `16/`: «En esta ciudad nadie trabaja». Todos duermen, suena el HUS y trabajan como locos… un minuto.
- `17/`: «Intentó colarse 999 veces… y era gratis». Contado como un videojuego.
- Para grabar uno: `bash videos/motor/todo.sh 1` (agrega `0.6667` para una prueba rápida). Sale en `videos/1/salida/`, que no se sube.

Usan tus audios de `mis-sonidos` (`fondo`, `cambio` y `baile`), que tampoco se suben. La música de fondo es *Monkeys Spinning Monkeys* de Kevin MacLeod (CC BY 4.0): pon el crédito en la descripción de TikTok.

## Lo que sabe hacer el motor

- Cada toma tiene `cam` (cámara), `prep` (qué hay en escena) y `paso` (qué pasa en cada cuadro). Cada una se prepara sola, así que se pueden grabar varias a la vez.
- `cam2` y `parte(s)`: pantalla dividida, con la línea donde quieras. `ritmo(s)`: cámara lenta o rápida.
- Transiciones (`capas.js`): `latigo`, `cuadros` (bandera a cuadros), `tajo` (corte en diagonal) y las demás.
- `piezas.js`: lo que se repite entre videos (colas de autos, avisos de regalo con foto, cohetes, la meta).
- `comun.js`: calle despejada, gente a pie, mensajes del chat, la barra de arriba (`barraDe`) y la coreografía del baile (`baile`).
- `estudio.js` (videos 12 en adelante): tomas contadas en pulsos (`toma`), cuartos de estudio (`cuarto`, `en`), el baile completo en cuatro cortes (`danza`), la cuenta regresiva (`reto`) y la caja de "escribe en el live" (`escribe`).
- `frutas.js`: frutas con cara, brazos y piernas para las frutinovelas (`crearFruta`).
- Sonido (`mezcla.py`): el guion puede bajar la música por ratos con `calla: [[desde, hasta, volumen]]`.
- Si el baile no es el final, el guion da `D1` (se corta la canción) y `D2` (vuelve la música de fondo). Hay sonidos hechos aquí (`hecho` en `mezcla.py`): `tension`, `goteo`, `eructo`, `chillido`, `despertador`, `mugido`, `globo`, `zumbido`, `chicharra`, `cacareo`, `pio`, `crujido`, `noir`…
- En `frases.py`, `ARCHIVO` sirve para sacar dos personajes de una misma grabación.
- `PUERTO=3481 bash videos/motor/todo.sh 2` usa otro puerto si el normal está ocupado.
