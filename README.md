# La Aduana LIVE

Juego 3D vertical para TikTok LIVE. Cada espectador llega en su auto con su nombre y su foto, escribe un motivo en el chat y el jefe de la aduana lo aprueba o lo rechaza. Los regalos cambian la fila.

## Empezar (Windows)

1. Instala [Node.js LTS](https://nodejs.org/es/download) (versión 22 o superior).
2. Descarga este proyecto y descomprímelo.
3. Doble clic en `iniciar.bat`. La primera vez instala todo y graba las voces.
4. Se abren dos ventanas: el **juego** y el **panel**. Haz un clic en el juego para activar el sonido.
5. En el panel pulsa **Simular un live** para verlo funcionar sin estar en vivo.

En Mac o Linux: `npm install`, `npm run voces` y `npm start`.

## Salir en vivo

1. En TikTok LIVE Studio (u OBS) crea una escena **vertical**.
2. Agrega como fuente la **ventana del navegador** con el juego y recorta los bordes. Activa también el audio de la PC.
3. Inicia el live.
4. En el panel escribe tu `@usuario` y pulsa **Conectar**. No pide contraseña.

Deja la ventana del juego visible: si la minimizas, el navegador lo pausa. Abre el juego en una sola ventana.

## Regalos

| Regalo | Monedas | Efecto |
|---|---|---|
| Rosa | 1 | Avanza 1 puesto por cada una |
| Cualquiera desde | 10 | Pasa primero |
| Cualquiera desde | 50 | Meteorito: destruye toda la cola |
| Cualquiera desde | 200 | Es agente de aduana por 5 minutos |

Cada regalo cuenta por su precio en monedas: usa la fila más alta que alcance. Con `nombres` en `config.json` un regalo concreto puede tener su propio efecto.

## Qué puede pasar

- **Aprobado**: se abre la barrera y entra a la ciudad con confeti.
- **Rechazado**: cárcel, limpiar baños, guante de boxeo, convertirse en cerdo o en otro animal. Algunos motivos tienen su final propio: quien pide ser presidente suele limpiar baños.
- **Me gusta**: cada 1000 cae una lluvia de comida, billetes o rosas (`metaLikes`).
- **Top de la aduana**: podio con los tres que más regalaron.

## Personalizar

- `config.json`: nombre de la ciudad, regalos y precios, probabilidad de aprobar, voces, volumen y palabras bloqueadas.
- `calidad`: `auto` baja sola la calidad si la PC va lenta; también `alta` o `baja`.
- **ElevenLabs (opcional)**: guarda tu clave en `clave-elevenlabs.txt`, junto a este README, y pon el ID de cada voz en `"elevenlabs"` dentro de `jefe` y de `persona` (mujer y hombre) en `config.json`. Solo graba, una vez, los grupos de frases de `frasesElevenLabs`; todo lo demás usa las voces gratis.
- **IA (opcional)**: guarda una clave de Gemini en `clave-gemini.txt`. Mientras la gente espera en la cola, elige cuál de las frases ya grabadas contesta mejor cada mensaje. Los mensajes (sin el nombre) se envían a Google. Sin clave, o si falla, responde el banco por temas.
- `probabilidadToma`: cada cuánto la cámara recorre la cola entre persona y persona (0 a 1).
- Cada voz de `config.json` acepta `actuada` (cambia de tono en cada oración) y `deforma` (1.4 suena a ardilla, 0.75 a gigante).
- Las respuestas van con el mensaje: `porTema` de `frases.json` tiene 78 temas con sus palabras clave y sus frases. Gana el primer tema que se menciona y se toleran errores de escritura.
- `frases.json`: todo lo que dicen el jefe y el ayudante. Al cambiar una frase, su voz se graba sola.

Reinicia el programa después de editar. Si TikTok limita la conexión, crea una clave gratuita en eulerstream.com y ponla en `claveEuler`.

## Qué usa

- **three.js**: gráficos 3D. Toda la ciudad y los personajes se dibujan con código.
- **tiktok-live-connector**: lee el chat y los regalos. No es oficial, puede dejar de funcionar si TikTok cambia algo, y usa la licencia AGPL-3.0.
- **msedge-tts**: voces en español de Microsoft Edge, sin clave. Tampoco es una API oficial. Los textos se envían a Microsoft para convertirlos en voz. Si falla, se usa la voz del navegador.

`npm test` ejecuta las pruebas de las reglas.
