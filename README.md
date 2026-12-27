# Migraciones LIVE

Juego 3D vertical para TikTok LIVE. Cada espectador llega en su auto con su nombre y su foto, escribe un motivo en el chat y el oficial de Migraciones lo aprueba o lo rechaza. Los regalos cambian la fila.

## Empezar (Windows)

1. Instala [Node.js LTS](https://nodejs.org/es/download) (versión 22 o superior).
2. Descarga este proyecto y descomprímelo.
3. Doble clic en `iniciar.bat`. La primera vez instala todo y graba las voces.
4. Se abren dos ventanas: el **juego** (en una ventana propia, sin pestañas ni barra, ya con sonido) y el **panel**.
5. En el panel pulsa **Simular un live** para verlo funcionar sin estar en vivo.

En Mac o Linux: `npm install`, `npm run voces` y `npm start`.

## Salir en vivo

1. Abre el juego con `iniciar.bat`.
2. En TikTok LIVE Studio elige la pantalla **vertical** (Ajustes → Video).
3. **Añadir fuente** → **Captura de ventana** → elige la ventana «Migraciones LIVE». Estírala hasta llenar la pantalla.
4. En el **mezclador de audio**, junto a Audio, pulsa **Añadir**, tipo **Aplicación**, y elige el navegador del juego (`chrome.exe` o `msedge.exe`). La barra debe moverse cuando el juego suena.
5. Inicia el live.
6. En el panel escribe tu `@usuario` y pulsa **Conectar**. No pide contraseña.
7. Pulsa **Empezar en 3 min**: sale una cuenta regresiva mientras la gente guarda su puesto, y al llegar a cero abre el show.
8. Para terminar, pulsa **Cerrar en 5 min**: el oficial avisa que son los últimos, al final pasan todos juntos, bailan y se despiden, y queda la pantalla de «Volvemos pronto». Después corta el live.

Puedes poner otras ventanas encima del juego, pero no lo minimices: la imagen se corta. Abre el juego una sola vez.

**Nitidez**: la ventana del juego mide 1080×1920, la medida más alta que acepta el live, y por eso es más alta que tu pantalla. Es a propósito: LIVE Studio la captura completa aunque no veas la parte de abajo. Si se achica, el live sale borroso: el panel lo avisa con 🟠 y un botón que la devuelve a su tamaño; con 🟢 está bien. En una PC lenta pon `anchoVentana` en `720` en `config.json`; con `0` queda del tamaño de la pantalla.

**Los corazones llegan tarde**: el live va unos segundos atrasado, así que cuando acaba la cuenta de un reto el juego espera los que faltan («¡CONTANDO CORAZONES!»). Son `segundosDeRetraso` en `config.json`. Si usas la barra de regalos de LIVE Studio, quita la lista del juego con el botón del panel para no repetirla.

## Salir en vivo desde el celular

Para cuentas que todavía no tienen acceso a TikTok LIVE Studio. El juego corre en la PC y se ve en el celular por el Wi-Fi; TikTok transmite la pantalla del celular.

1. Cierra el juego si está abierto y haz doble clic en `iniciar-celular.bat`. Si Windows pregunta por Node.js, pulsa **Permitir** (redes privadas).
2. En el panel de la PC salen dos códigos QR. Escanea **JUEGO** con el celular que transmite y, si quieres manejar todo desde otro celular, **PANEL** con ese otro. Los dos en el mismo Wi-Fi que la PC.
3. En el celular que transmite activa **No molestar**, sube al máximo el tiempo de apagado de pantalla y conéctalo al cargador. Actualiza **Chrome** en Play Store: hasta la versión 148 no dejaba que TikTok tomara el sonido del juego (el panel avisa si el tuyo es viejo). Si aun así no se oye en el live, pulsa **Recargar el juego del celular** en el panel, o abre la misma dirección en **Firefox**. Con el micrófono de TikTok silenciado no hay eco.
4. En TikTok: **+** → **LIVE** → **Juegos móviles** → pantalla completa. Inicia el live, vuelve al juego y tócalo una vez: ocupa toda la pantalla, sin la barra del navegador.
5. En el panel escribe tu `@usuario` y pulsa **Conectar**.

Cada vez que salgas del juego y regreses puede aparecer **Toca para seguir**: tócalo una vez y se limpia la pantalla.

**Que se vea nítido**: TikTok comprime la imagen según tu internet de **subida**, y baja la calidad solo cuando la señal falla. En el celular el juego ya ayuda: la cámara se queda firme en cada toma y el piso va liso, así la misma imagen pide entre 35 y 50 % menos datos en las pruebas (se apaga con `"camaraFirme": false`). De tu lado:

- Usa el Wi-Fi de **5 GHz**, con el celular cerca del router. Lo más estable es un adaptador de USB-C a cable de red.
- Conecta la PC al router con cable, y que nadie suba archivos ni vea videos mientras transmites.
- Mide la subida en [fast.com](https://fast.com) desde el celular que transmite: apunta a 10 Mbps o más.
- No juzgues la calidad con otro celular en el mismo Wi-Fi: le quita señal al que transmite. Míralo con datos móviles.
- Quita la funda y el ahorro de batería: si el celular se calienta, baja la calidad.

**Fuera de casa**: la PC se queda prendida en tu casa con `iniciar-celular.bat` abierto. Instala [Tailscale](https://tailscale.com/download) en la PC y en los dos celulares y entra con la misma cuenta: es una red privada entre tus aparatos. Al encenderlo, el panel muestra los códigos de **En la calle**; escanéalos antes de salir y guarda cada página. Mientras el juego está abierto así, Windows no se suspende solo, pero una laptop sí se duerme al cerrar la tapa.

**Quién puede qué**: con el código JUEGO solo se mira. El código PANEL lleva una clave que se crea en tu PC y queda en `datos/ajustes.json`; no lo muestres en el live. Para cambiarla, cierra el juego y borra la línea `clavePanel` de ese archivo. Con `iniciar.bat` nada se comparte en la red.

## Regalos

| Regalo | Monedas | Efecto |
|---|---|---|
| Rosa | 1 | Avanza 1 puesto por cada una |
| Cualquiera desde | 10 | Pasa primero |
| Cualquiera desde | 50 | Meteorito: destruye toda la cola |
| Cualquiera desde | 100 | **Pasaporte VIP**: auto de oro, nombre en letras doradas, alfombra roja y nadie lo rechaza en todo el live |
| Cualquiera desde | 200 | Es oficial de Migraciones por 5 minutos |
| Cualquiera desde | 500 | **Helicóptero**: llega volando con lentes, cadenas de oro y su foto, llueven billetes e invita a tres personas a pasar |
| Cualquiera desde | 1.000 | **Caravana**: alfombra roja, barrera arriba y toda la cola pasa gratis, cada quien con su foto y su nombre. Después, **1 minuto de protagonista**: su foto grande queda en pantalla y todos le agradecen por su nombre |
| Cualquiera desde | 2.000 | **Estatua de oro**: cae del cielo una estatua de esa persona, con su foto y su nombre. Se queda todo el live y la cámara vuelve a mostrarla (hasta tres a la vez). «Vaciar fila y contadores», en el panel, las quita. Después, **2 minutos de jefe mayor**: decide quién entra escribiendo SÍ o NO en el chat |
| Cualquiera desde | 5.000 | **Alcalde por 3 minutos**: fuegos artificiales, la llave de la ciudad y el letrero «CIUDAD DE (su nombre)». Además de SÍ y NO, ordena en el chat BAILE, LLUVIA o METEORITO |
| León y cualquiera desde | 10.000 | **León gigante**: todos retroceden, el león ruge, trae a quien lo regaló con corona y capa, le hacen reverencia y bailan juntos. Después, **5 minutos de rey**: se queda montado en el león, mandando sobre el oficial. Ordena todo lo anterior y también PASEN, FIESTA y RUGE |

**La lista de la izquierda**: muestra los regalos en dos páginas que se turnan, con el dibujo y el precio que tienen de verdad en TikTok. Al conectar se ajusta a la bandeja de tu país. En `config.json`, `muestra` son los números de TikTok de los regalos que prefieres enseñar en cada premio; cualquier otro regalo que cueste lo mismo o más también vale. Se quita con `"mostrarPanelRegalos": false`.

El juego reconoce los regalos solo: al pulsar **Conectar**, TikTok le avisa quién lo mandó, qué regalo es, cuántos y cuánto vale. Sale en pantalla con su foto, su nombre y su usuario, y una voz lo **lee en voz alta** (las rachas se leen juntas: «5 rosas»). Se apaga con `"leerRegalos": false`.

Desde 100 monedas, quien regala es VIP: pasa primero y nadie lo rechaza. Si llegan varios regalos grandes a la vez, salen uno tras otro. Si ya manda alguien, el regalo más grande toma el mando y el otro recupera después el tiempo que le quedaba. Los minutos se cambian con `minutos` en cada regalo de `config.json`.

**Muro de leyendas**: quien regala 2.000 o más (`leyendaDesde`) queda con su foto en el cartel grande del fondo, también en los próximos lives. Se guarda en la carpeta `datos`: si descargas una versión nueva del juego, copia esa carpeta a la nueva. Los regalos de prueba del panel no se guardan.

Cada regalo cuenta por su precio en monedas: usa la fila más alta que alcance. Con `nombres` en `config.json` un regalo concreto puede tener su propio efecto.

## Qué puede pasar

- **Cambio de carrito**: cada vez que avanza la siguiente persona suena «¡HUSS! ¡HUSS! ¡HUSS!».
- **Hombre o mujer**: el muñeco y sus voces salen del nombre (Valeria, Diego, «soycamila22»…). Si no se puede saber, se sortea y esa persona queda siempre igual. Los nombres están en `public/js/nombres.js`.
- **Mucha gente en la cola**: con más de 2 esperando, las pausas se acortan y se saltan los adornos, para alcanzar a leer más mensajes.
- **Aprobado**: se abre la barrera y entra a la ciudad con un oficio de broma.
- **Rechazado**: cárcel, limpiar baños, guante de boxeo, convertirse en cerdo o en otro animal. Algunos motivos tienen su final propio: quien pide ser presidente suele limpiar baños.
- **Me gusta (tap tap)**: llenan la barra de arriba. Cada `likesPorPremio` (250) llega un premio, en el orden de `premiosPorLikes`: lluvia, baile, pases gratis, baile, hora feliz, fuegos artificiales con cinco pases, y vuelve a empezar. Antes de cada premio sale un título grande con su barra («250 ME GUSTA»), el nivel, la foto de quien más tocó y lo que se ganaron («¡EMPIEZA EL BAILE!»). Si hay mucha gente tocando, la meta sube sola para que salga más o menos un premio por minuto y dé tiempo de atender la cola. El oficial pide tap tap cada `pedirLikesCada` personas.
- **Nuevo vecino**: cuando alguien sigue la cuenta, sale con su foto, el número de vecino del día y un «gracias por seguirnos» pequeño.
- **Compartir**: quien comparte el live trae un bus lleno de turistas con su foto y su nombre (uno cada `segundosEntreBuses` como máximo; los demás salen con su aviso).
- **¡Sálvalo!**: antes de rechazar a alguien, a veces (`probabilidadSalvar`) decide el público: si llegan suficientes me gusta en `segundosParaSalvar` segundos, pasa. La meta se ajusta sola a cuánta gente esté tocando la pantalla.
- **Humor del oficial**: la barra de la derecha. Los me gusta y los regalos lo alegran; con mejor humor pasan más personas. Llena es **hora feliz** (casi todos pasan) y vacía es **modo furia** (casi nadie), durante `segundosDeModo` segundos. Se apaga con `"humorDelOficial": false`.
- **¡A bailar!**: bailan todos, oficial incluido, como premio de los me gusta, cada `bailarCadaPersonas` personas atendidas (con `0` se apaga) o con el botón del panel.
- **Los más generosos**: podio con los tres que más regalaron.

## Ritmo y ambiente

- Al activar el sonido, el show **abre** con corneta, aplausos y confeti. También con el botón «Abrir el show» del panel.
- El juego detecta el pulso de la música de fondo y le suma una **batería**. Los personajes, los carritos, los parlantes y la cámara se mueven a ese ritmo. Si la canción no tiene un pulso parejo, no pone batería.
- Un **público** ríe, aplaude, abuchea o se asombra según lo que pasa, y salen emojis a los costados.

## Tus sonidos

En el panel, sección **Tus sonidos**, sube tus audios (mp3, m4a, ogg, wav o el video mp4 descargado):

- **Música de fondo**: se repite sola sin que se note el corte. No hace falta alargarla a horas.
- **Cambio de carrito**: 1 a 3 segundos. Los letreros saltan justo cuando golpea el sonido.
- **Baile**: 12 a 20 segundos. El juego calcula la velocidad de la canción y todos bailan a ese ritmo.

Con «Empieza en» y «Dura» eliges qué parte suena. Si un sonido no está, se usa el del juego. Se guardan en `mis-sonidos/`.

La música de fondo que viene puesta es «Monkeys Spinning Monkeys», de Kevin MacLeod ([incompetech.com](https://incompetech.com)), con licencia [Creative Commons Atribución 4.0](http://creativecommons.org/licenses/by/4.0/). Es gratis, pero hay que nombrar al autor. No sale en pantalla: pega este texto en tu perfil de TikTok o en la descripción del live: `Música: Monkeys Spinning Monkeys - Kevin MacLeod (incompetech.com), CC BY 4.0`. Si la cambias, ya no hace falta.

Ojo: la música con derechos de autor puede silenciar el live o limitarlo, sobre todo la de fondo, que suena todo el tiempo. Un efecto corto es menos riesgoso, pero no está garantizado.

## Personalizar

- `config.json`: nombre de la ciudad, regalos y precios, probabilidad de aprobar, voces, volumen y palabras bloqueadas.
- Los volúmenes se mueven con las barras **Volumen** del panel, en pleno live, y quedan guardados. `musicaAlHablar` es cuánto queda de la música mientras alguien habla (0 a 1).
- `oficial`: `sueter` (pelo gris, suéter azul con cierre), `canoso` (uniforme y barba gris) o `bigotes` (uniforme, moreno). `nombreOficial` es el nombre bordado en el suéter y el que sale cuando habla.
- `probabilidadAyudante`: cada cuánto opina el ayudante (0 a 1). Se llama Pipo (`nombreAyudante`) y está en su tarima, delante del jefe: reacciona a lo que dice cada persona, a los regalos, a los sellos y a los gritos del jefe, y cuando no pasa nada hace una de sus gracias (malabares, selfie, se duerme, imita al jefe…). Si alguien compra su puesto con un regalo de 200, le deja el lugar y habla esa persona. Sus frases están en los grupos `ayudante…` de `frases.json`.
- `consejos`: los textos que rotan en la franja de abajo.
- `segundosParaDecidir`: cuánto espera el juego el SÍ o el NO de quien manda. Si no contesta, decide el oficial.
- `calidad`: `auto` baja sola la calidad si la PC va lenta; también `alta` o `baja`.
- **Voces de ElevenLabs**: las 803 frases del jefe, de Pipo y de las personas que pasan (una mujer y un hombre) ya vienen grabadas en `grabadas/`, así que no hace falta clave ni se gastan créditos. `agudo` (en `config.json`) sube el tono de una voz grabada sin volver a grabarla: 1 es la original, 1.12 un poquito más aguda, 1.3 bastante; también habla más rápido. Si cambias o agregas una frase en `frases.json`, esa frase sonará con la voz gratis, salvo que guardes tu clave en `clave-elevenlabs.txt` (junto a este README): entonces se graba sola una vez. `"frasesElevenLabs"` dice qué grupos pueden gastar créditos (`["todas"]` o una lista). Lo que escribe el chat siempre usa las voces gratis.
- **IA (opcional)**: guarda una clave de Gemini en `clave-gemini.txt`. Mientras la gente espera en la cola, elige cuál de las frases ya grabadas contesta mejor cada mensaje. Los mensajes (sin el nombre) se envían a Google. Sin clave, o si falla, responde el banco por temas.
- `probabilidadToma`: cada cuánto la cámara recorre la cola entre persona y persona (0 a 1).
- Cada voz de `config.json` acepta `actuada` (cambia de tono en cada oración) y `deforma` (1.4 suena a ardilla, 0.75 a gigante).
- Las respuestas van con el mensaje: `porTema` de `frases.json` tiene 99 temas con sus palabras clave y sus frases. Gana el primer tema que se menciona y se toleran errores de escritura.
- `frases.json`: todo lo que dicen el oficial y el ayudante, y los oficios de broma (`oficios`). Al cambiar una frase, su voz se graba sola.

Reinicia el programa después de editar. Si TikTok limita la conexión, crea una clave gratuita en eulerstream.com y ponla en `claveEuler`.

## Qué usa

- **Público y sonidos de comedia** (`public/efectos/`): creados con ElevenLabs Sound Effects; las carcajadas llevan además «Group giggling», de AuraVoice (OpenGameArt, CC0).
- **Música y gritos**: son propios, creados con `herramientas/musica.py` (necesita Python con numpy, y ffmpeg). No hace falta ejecutarlo para jugar.
- **Fuentes**: Lilita One y Nunito, con licencia libre OFL (en `public/fuentes/`).
- **three.js**: gráficos 3D. Toda la ciudad y los personajes se dibujan con código.
- **tiktok-live-connector**: lee el chat y los regalos. No es oficial, puede dejar de funcionar si TikTok cambia algo, y usa la licencia AGPL-3.0.
- **msedge-tts**: voces en español de Microsoft Edge, sin clave. Tampoco es una API oficial. Los textos se envían a Microsoft para convertirlos en voz. Si falla, se usa la voz del navegador.

`npm test` ejecuta las pruebas de las reglas.
