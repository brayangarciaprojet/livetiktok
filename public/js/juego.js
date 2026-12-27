import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { elegirFinal, FINALES, leerRegalo, limpiar, Fila, filtrarMensaje, nombreHablado, nombreSeguro, numeroDe, ordenDe, reglaRegalo, fraseVeredicto, siempreAprueba, siempreApruebaFrase, temaDe, probabilidad, azar } from './logica.js';
import { crearAuto, crearEtiqueta } from './autos.js';
import { esMujer, generoDe } from './nombres.js';
import { crearJefe } from './jefe.js';
import { crearMuneco } from './gente.js';
import { crearAnimal, crearPerro, ANIMALES } from './animales.js';
import { crearCarcel, crearBanos, crearCepillo, crearGuante, crearMeteorito, crearCrater, crearTrampilla, crearEmoji, crearRetrato } from './escenas.js';
import { crearCiudad } from './ciudad.js';
import { Efectos } from './efectos.js';
import { liberar } from './fusion.js';
import { crearPipo, crearTarima } from './ayudante.js';
import { bailar, descansar, PATRON } from './baile.js';
import { crearAlfombra, crearCorona, crearEstatua, crearLeon } from './realeza.js';
import { ALTO_TRONO, crearBus, crearHelicoptero, crearLlave, crearMuro, crearRico, crearTrono } from './vehiculos.js';
import { Audio3, MUESTRAS, PUBLICO } from './audio.js';

await Promise.all(['Titular', 'Texto'].map(t => document.fonts.load(`40px "${t}"`).catch(() => {}))); // los letreros 3D se dibujan con estas letras
const [config, frases] = await Promise.all(['/config.json', '/frases.json'].map(u => fetch(u).then(r => r.json())));
const $ = s => document.querySelector(s), esperar = ms => new Promise(r => setTimeout(r, ms));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- escena ---------- */
const lienzo = $('#lienzo'), render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
render.shadowMap.enabled = true; render.toneMapping = THREE.NeutralToneMapping; render.toneMappingExposure = 1.02;
const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(48, 9 / 16, 0.1, 400);
{ const p = new THREE.PMREMGenerator(render); escena.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; escena.environmentIntensity = 0.42; p.dispose(); }
escena.add(new THREE.HemisphereLight('#eaf4ff', '#c9b08c', 1.05));
const sol = new THREE.DirectionalLight('#fff1d6', 2.7); sol.position.set(-16, 30, 24); sol.target.position.set(0, 0, -8); sol.castShadow = true;
Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -30, near: 1, far: 90 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04; sol.shadow.radius = 2.6; escena.add(sol, sol.target);
{ const contra = new THREE.DirectionalLight('#cfe6ff', 1.25); contra.position.set(12, 14, -22); escena.add(contra); } // contraluz: dibuja el borde de los personajes
const CELULAR = !['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('celular'); // abierto desde iniciar-celular.bat (o con ?celular, para probar)
// TikTok comprime mucho la imagen del live, desde el celular y desde la PC: si todo el cuadro se mueve siempre, sale borroso. Ahí las tomas se quedan firmes y se pasa de una a otra con corte,
// y el piso va liso; los vuelos de cámara quedan para el baile, los regalos y las escenas. Se apaga con "camaraFirme": false
const FIRME = { si: config.camaraFirme !== false };
const ciudad = crearCiudad(escena, config, FIRME.si), efectos = new Efectos(escena), audio = new Audio3(config, CELULAR);
const jefe = crearJefe(config.oficial, config.nombreOficial), perro = crearPerro(); perro.position.set(4.78, 1.54, 4.95); perro.rotation.y = -0.3; perro.scale.setScalar(0.74); escena.add(perro); const PUESTO = V(3.4, 0.34, 3.5); jefe.grupo.position.copy(PUESTO);
const pipo = crearPipo(config.nombreAyudante), CASA = V(0.85, 0.34, 4.4); pipo.position.copy(CASA); pipo.scale.setScalar(1.18); const tarima = crearTarima(CASA.y); tarima.position.set(CASA.x, 0, CASA.z); escena.add(pipo, tarima);
// el ayudante y el perro reaccionan juntos a lo que pasa
const equipo = (n, t, seg) => { perro.userData.sentir(n, t, seg); hace(n === 'ladra' ? 'susto' : 'festeja', seg); };
const carcel = crearCarcel(escena), banos = crearBanos(escena); escena.add(jefe.grupo);

// calidad: 0 toda la nitidez, 1 nitidez del live (720p), 2 lo mismo sin sombras, 3 sin nitidez extra. En "auto" baja sola si la PC va lenta un buen rato, y vuelve a subir si se recupera
// En el celular son 30 cuadros por segundo, así que alcanza para empezar nítido; si se traba baja sola y ya no vuelve a probar más de una vez. Las sombras se quitan antes que los 720p: en el live se nota más lo borroso
let calidad = config.calidad === 'baja' ? 3 : 0, cuadros = 0, desde = 0, lentos = 0, buenos = 0, subidas = 0;
const nitidez = () => { const r = Math.max(1, Math.min(innerWidth / 540, innerHeight / 960) * devicePixelRatio); return [Math.min(CELULAR ? 1.75 : 2, r), Math.min(1.34, r), Math.min(1.34, r), 1][calidad]; }, sombras = () => calidad < 2, nivelDe = () => nitidez() + (sombras() ? 9 : 0);
function cambiarCalidad(d) { const era = nivelDe(); do calidad += d; while (calidad > 0 && calidad < 3 && nivelDe() === era); lentos = buenos = 0; ajustar(); }
function medir(ts) {
  if (document.hidden || !desde || ts - desde > 8000) { desde = ts; cuadros = 0; return; }
  if (!++cuadros || ts - desde <= 5000) return; const fps = cuadros / (ts - desde) * 1000; desde = ts; cuadros = 0; if (reloj < 8) return;
  if (conexion?.readyState === 1) conexion.send(JSON.stringify({ tipo: 'imagen', ancho: Math.round(540 * nitidez()), cuadros: Math.round(fps), ventana: Math.round(innerWidth * devicePixelRatio) })); // el panel dice cómo va la imagen
  if (config.calidad !== 'auto') return;
  lentos = fps < (CELULAR ? 24 : 27) ? lentos + 1 : 0; buenos = fps > (CELULAR ? 28 : 45) ? buenos + 1 : 0;
  if (lentos > 1 && calidad < 3) cambiarCalidad(1); else if (buenos > 11 && calidad && subidas < (CELULAR ? 1 : 3)) { subidas++; cambiarCalidad(-1); }
}
// Con la lista de regalos a la izquierda, la escena se corre un poco a la derecha para que no tape las caras. LADO: [cuánto se corre, cuánto abre el lente]
const corre = { a: 0, va: 0, lente: 0, abre: 0 }, LADO = { principal: [70, 10.5], cercana: [70, 10.5], altura: [34, 2], duo: [86, 8], otra: [58, 3.6] };
function ajustar() {
  const e = Math.min(innerWidth / 540, innerHeight / 960);
  $('#escenario').style.transform = `scale(${e}) translate(-50%,-50%)`;
  // Un celular es más alto que el live: la ciudad sigue hacia arriba y hacia abajo hasta llenar la pantalla, y los letreros quedan en su sitio
  const sobra = CELULAR ? Math.min(200, Math.max(0, Math.round((innerHeight / e - 960) / 2))) : 0, alto = 960 + sobra * 2;
  $('#escenario').style.setProperty('--sobra', `${-sobra}px`); $('#lienzo').style.height = `${alto}px`;
  camara.setViewOffset(540, 960, -corre.va, -42 - sobra, 540, alto); // la ficha ocupa arriba: la escena baja
  sol.castShadow = sombras();
  render.setPixelRatio(nitidez()); render.setSize(540, alto, false);
}
addEventListener('resize', ajustar); ajustar();
// En su propia ventana (servidor/abrir.js) toma justo la forma del live, lo más grande que quepa. En Windows la agranda servidor/ventana.ps1 a la medida de "anchoVentana": aquí solo se ajusta si después de un rato no pudo, para no achicársela
if (new URLSearchParams(location.search).has('ventana')) setTimeout(() => {
  if (innerWidth * devicePixelRatio >= (config.anchoVentana || 720) - 4) return;
  const dx = outerWidth - innerWidth, dy = outerHeight - innerHeight, alto = screen.availHeight - dy; resizeTo(Math.round(alto * 9 / 16) + dx, alto + dy); moveTo(screen.availLeft || 0, screen.availTop || 0);
}, config.anchoVentana && /Windows/.test(navigator.userAgent) ? 25000 : 0);

/* ---------- cámaras ---------- */
// Cada plano tiene varios ángulos [cámara, mira, inclinación]: nunca sale dos veces seguidas el mismo
const PLANOS = {
  principal: [[V(1.0, 5.2, 20.3), V(0.9, 3.75, 0)], [V(2.6, 4.5, 19.8), V(0.85, 3.7, 0), 0.02], [V(-1.0, 5.9, 19.9), V(0.95, 3.65, 0), -0.02]],
  cercana: [[V(0.7, 4.8, 18.8), V(0.85, 3.85, 0)], [V(-0.6, 3.9, 18.4), V(0.7, 3.8, 0), 0.025]],
  jefe: [[V(2.75, 4.5, 11.9), V(3.35, 3.78, 3.5)], [V(4.7, 3.9, 11.0), V(3.35, 3.8, 3.5), -0.045], [V(3.2, 5.7, 10.9), V(3.4, 3.75, 3.5), 0.04]],
  jefeBajo: [[V(2.6, 2.7, 12.0), V(3.3, 3.7, 3.5), 0.03], [V(4.3, 2.1, 10.8), V(3.35, 3.85, 3.5), -0.06]], jefeCerca: [[V(3.0, 4.3, 9.7), V(3.4, 4.0, 3.5)], [V(4.4, 3.7, 9.5), V(3.4, 4.05, 3.5), 0.05]],
  duo: [[V(2.0, 4.3, 15.0), V(2.25, 3.45, 4)], [V(-0.4, 3.3, 14.4), V(2.15, 3.45, 4), 0.045], [V(4.9, 3.1, 14.0), V(2.15, 3.4, 4), -0.045]],
  pipo: [[V(0.7, 3.5, 13.4), V(1.0, 2.95, 4.5)], [V(3.2, 2.0, 12.6), V(1.0, 3.0, 4.5), 0.06], [V(-1.6, 4.8, 12.4), V(1.05, 2.9, 4.5), -0.055], [V(1.2, 3.4, 11.8), V(0.98, 3.15, 4.5), 0.02], [V(-0.6, 1.4, 12.8), V(1.0, 3.1, 4.5), -0.04]],
  conductor: [[V(-1.0, 3.4, 6.6), V(-1.72, 2.7, -1)], [V(-3.5, 3.2, 6.5), V(-1.4, 2.7, -0.8), -0.045], [V(-2.5, 2.7, 5.3), V(-1.6, 2.72, -1), 0.03]], barrera: [[V(-5.0, 2.4, 14.5), V(-0.9, 3.6, 0)], [V(-4.0, 1.5, 15.5), V(-0.2, 3.5, 1), 0.05]],
  altura: [[V(0.3, 15.5, 19), V(0.75, 0, -5)]], fila: [[V(-5.0, 6.6, 3.4), V(-0.9, 2.5, -12)], [V(1.7, 7.2, 2.6), V(-1.9, 2.4, -12)]],
};
// movimientos lentos mientras dura la toma: [gira alrededor, se acerca, sube]
const MOVIDAS = [[0, 0.13, 0], [0.17, 0.05, 0], [-0.17, 0.05, 0], [0, -0.1, 0.35], [0.09, 0.08, -0.4], [-0.09, 0.08, 0.5]], DE_CERCA = ['jefe', 'jefeBajo', 'jefeCerca', 'duo', 'pipo'];
const cam = { pos: PLANOS.principal[0][0].clone(), ver: PLANOS.principal[0][1].clone(), aPos: PLANOS.principal[0][0], aVer: PLANOS.principal[0][1], vel: 3, t: 0, nombre: 'principal', giro: 0, aGiro: 0, fov: 48, mueve: MOVIDAS[0], n: 0, oye: false }, ultimas = {};
function plano(p, corte = false, vel = 3) {
  const antes = cam.nombre; if (FIRME.si && compas === null && typeof p === 'string') { if (!corte && antes === p) return; corte = true; } let q = p; if (typeof p === 'string') { const l = PLANOS[p], n = l.length; ultimas[p] = n > 1 ? ((ultimas[p] ?? -1) + 1 + Math.floor(Math.random() * (n - 1))) % n : 0; q = l[ultimas[p]]; }
  [cam.aPos, cam.aVer, cam.aGiro = 0, cam.fov = 48] = q; cam.vel = vel; cam.t = 0; cam.nombre = typeof p === 'string' ? p : ''; cam.oye = false; if (typeof p === 'string') cam.mueve = azar(MOVIDAS);
  { const lejos = ['principal', 'cercana', 'altura'].includes(p); $('#humor').classList.toggle('fuera', !lejos); const lista = lejos || DE_CERCA.includes(p) || p === 'conductor'; $('#regalos').classList.toggle('fuera', !lista); [corre.a, corre.lente] = lista && !$('#regalos').hidden ? LADO[p] || LADO.otra : [0, 0]; if (corte) { corre.va = corre.a; corre.abre = corre.lente; } $('#poder').classList.toggle('chico', !lejos); }
  // entre el jefe y Pipo, a veces la cámara da un latigazo en vez de cortar
  if (corte && antes !== p && DE_CERCA.includes(antes) && DE_CERCA.includes(p) && !FIRME.si && Math.random() < 0.4) { cam.vel = 13; audio.efecto('barrido', 0.35); return; }
  if (corte) { cam.pos.copy(cam.aPos); cam.ver.copy(cam.aVer); cam.giro = cam.aGiro; }
}
// Si alguien habla un buen rato, la cámara cambia sola de ángulo y a veces muestra la cara de Pipo escuchando
const OYENDO = ['imita', 'uy', 'firme', 'piensa'];
function cine() {
  if (compas !== null || pausa) return;
  if (cam.oye && cam.t > 1.3) { cam.oye = false; if (hablando === 'jefe') plano('jefeCerca', true); }
  else if (callaEn - reloj < 1.2) return; // no corta si la frase ya se acaba
  else if (hablando === 'jefe' && cam.t > (FIRME.si ? 3.4 : 2.2) && cam.nombre.startsWith('jefe')) { if (cam.n++ % (FIRME.si ? 4 : 2) === 0 && conPipo()) { plano('pipo', true); cam.oye = true; hace(azar(OYENDO), 1.3); } else plano(azar(['jefe', 'jefeBajo', 'jefeCerca']), true); }
  else if (hablando === 'ayudante' && cam.t > (FIRME.si ? 3.4 : 2.4) && cam.nombre === 'pipo') plano('pipo', true);
}
const punto = V(0, 0, 0), mirar = V(0, 0, 0), zoom = { a: 0, va: 0, lado: 0, gira: 0 };
// la cámara vuela de una toma [cámara, mira, inclinación] a otra
function vuela(de, a, seg) { const p = V(0, 0, 0), v = V(0, 0, 0); return animar(seg, k => { const q = k * k * (3 - 2 * k); p.lerpVectors(de[0], a[0], q); v.lerpVectors(de[1], a[1], q); plano([p.clone(), v.clone(), (de[2] || 0) * (1 - q) + (a[2] || 0) * q], true); }); }
function moverCamara(dt, t) {
  cam.t += dt; cine(); const k = 1 - Math.exp(-dt * cam.vel), q = efectos.temblor, u = FIRME.si ? 0 : 1 - Math.exp(-cam.t * 0.3), [orb, cerca, sube] = cam.mueve, lejos = cam.aPos.distanceTo(cam.aVer), f = cam.nombre ? (lejos > 15 ? 0.45 : 1) : 0, an = orb * u * f, c = Math.cos(an), s = Math.sin(an), z = 1 - cerca * u * f;
  punto.subVectors(cam.aPos, cam.aVer); punto.set((punto.x * c + punto.z * s) * z, punto.y * z + sube * u * f * lejos / 9, (punto.z * c - punto.x * s) * z).add(cam.aVer); cam.pos.lerp(punto, k); cam.ver.lerp(cam.aVer, k); cam.giro += (cam.aGiro - cam.giro) * k;
  // pulso de camarógrafo: la imagen nunca está del todo quieta
  const m = FIRME.si ? 0 : lejos / 14; camara.position.set(cam.pos.x + (Math.sin(t * 0.53) * 0.13 + Math.sin(t * 1.37 + 1) * 0.05) * m + (Math.random() - 0.5) * q, cam.pos.y + (Math.sin(t * 0.71) * 0.09 + Math.sin(t * 1.61) * 0.035) * m + (Math.random() - 0.5) * q, cam.pos.z);
  mirar.copy(cam.ver); mirar.x += Math.sin(t * 0.43 + 2) * 0.07 * m; mirar.y += Math.sin(t * 0.61) * 0.05 * m; camara.lookAt(mirar); camara.rotateZ(cam.giro + (FIRME.si ? 0 : Math.sin(t * 0.37) * 0.007));
  golpe *= Math.exp(-dt * 7); brinco = Math.max(0, brinco - dt * 5); zoom.va += (zoom.a - zoom.va) * (1 - Math.exp(-dt * (zoom.a > zoom.va ? 28 : 5))); zoom.gira += (zoom.lado - zoom.gira) * (1 - Math.exp(-dt * 20)); camara.rotateZ(zoom.gira); const g = cam.fov + corre.abre - golpe * 1.9 - zoom.va * 3.6; corre.abre += (corre.lente - corre.abre) * (1 - Math.exp(-dt * 6)); corre.va += (corre.a - corre.va) * (1 - Math.exp(-dt * 6)); if (Math.abs(corre.a - corre.va) < 0.3) corre.va = corre.a; if (Math.abs(g - camara.fov) > 0.01 || camara.view.offsetX !== -corre.va) { camara.view.offsetX = -corre.va; camara.fov = g; camara.updateProjectionMatrix(); }
}
/* ---------- interfaz ---------- */
const guardado = JSON.parse(localStorage.getItem('migraciones') || '{}');
const cuenta = { si: guardado.si || 0, no: guardado.no || 0 };
const fila = new Fila(config.maximoEnFila, guardado.placa);
fila.personas = guardado.fila || [];
let van = guardado.van || 0, nivel = guardado.nivel || 0, meta = guardado.meta || config.likesPorPremio || 0, tops = guardado.tops || {}, humor = guardado.humor ?? 55;
// lo que dura un live: vecinos nuevos, me gusta y quién es VIP (hasta cuándo)
const HOY = new Date().toDateString(), hoy = guardado.hoy?.dia === HOY ? guardado.hoy : { dia: HOY, vecinos: 0, likes: 0 }, vips = Object.fromEntries(Object.entries(guardado.vips || {}).filter(([, t]) => t > Date.now())), esVip = id => vips[id] > Date.now();
const guardar = () => localStorage.setItem('migraciones', JSON.stringify({ sinLista: guardado.sinLista, ...cuenta, hoy, vips, poder: poder && { u: poder.u, n: poder.n, hasta: poder.hasta }, humor, placa: fila.placa, fila: fila.personas, van, nivel, meta, tops, estatuas: estatuas.map(({ u, i, dia }) => ({ u, i, dia })) }));
setInterval(guardar, 5000);
/* Barra de me gusta: cada "likesPorPremio" llega el siguiente premio de "premiosPorLikes", en orden y dando la vuelta */
const PREMIOS = { baile: { icono: '🕺', texto: '¡TODOS BAILAN!' }, lluvia: { icono: '🍕', texto: '¡LLUVIA SORPRESA!' }, libres: { icono: '🎟️', texto: `¡PASAN ${config.pasesLibres} GRATIS!` }, feliz: { icono: '🥳', texto: '¡HORA FELIZ!' }, fuegos: { icono: '🎆', texto: '¡FUEGOS Y 5 PASES!' } };
const META = config.likesPorPremio || 0, RUTA = (config.premiosPorLikes || []).filter(p => Object.hasOwn(PREMIOS, p)); if (!RUTA.length) RUTA.push('baile');
const premio = () => PREMIOS[RUTA[nivel % RUTA.length]]; if (!META) meta = 0; else if (meta < META || van >= meta) { meta = META; van = 0; } // meta: me gusta que pide este premio
let libres = 0, salvando = null, toques = new Map(), ultimosLikes = [];
function pintarCuenta() { $('#cuenta .esp b').textContent = fila.personas.length; $('#cuenta .si b').textContent = cuenta.si; $('#cuenta .no b').textContent = cuenta.no; const q = $('#cuenta .lik'); q.querySelector('u').textContent = META ? `❤️ NV ${nivel + 1}` : '❤️'; q.querySelector('b').textContent = META ? `${van}/${meta}` : van; q.querySelector('em').textContent = META ? premio().icono : ''; q.style.setProperty('--k', META ? `${van / meta * 100}%` : '0%'); q.classList.toggle('casi', META > 0 && van >= meta * 0.7); }
/* Humor del oficial: los me gusta y los regalos lo suben, los rechazos lo bajan. Cambia la suerte de quien está en la ventanilla.
   Lleno = hora feliz (pasan casi todos). Vacío = modo furia, hasta que los me gusta lo calmen. */
let modo = '', finModo = 0;
function pintarHumor() { const h = $('#humor'), n = modo === 'feliz' ? Math.max(0, (finModo - Date.now()) / config.segundosDeModo / 10) : humor; h.style.setProperty('--k', `${n}%`); h.className = [h.classList.contains('fuera') ? 'fuera' : '', modo].join(' '); h.querySelector('i').textContent = modo === 'feliz' ? '🥳' : n < 15 ? '🤬' : n < 38 ? '😠' : n < 62 ? '😐' : n < 85 ? '🙂' : '😁'; h.querySelector('b').textContent = { feliz: 'HORA FELIZ', furia: '¡CÁLMENLO!' }[modo] || 'HUMOR'; }
function cambiarHumor(n) {
  if (!config.humorDelOficial || modo === 'feliz') return; humor = Math.min(100, Math.max(0, humor + n)); pintarHumor();
  const toca = humor >= 100 ? 'feliz' : humor <= 0 ? 'furia' : ''; if (toca && !modo && !situaciones.some(s => s.tipo === 'modo')) situaciones.push({ tipo: 'modo', cual: toca });
}
$('#humor').hidden = !config.humorDelOficial; setInterval(() => { if (modo) pintarHumor(); }, 500);
const NOCHE = { feliz: ['fiesta', '#ffd3ec', 'fiesta', '¡HORA FELIZ!', '#ff9ae0'], furia: ['rojo', '#ff9a5a', 'tension', 'MODO FURIA', '#ff4a3a'], '': ['', '#fff1d6', 'principal', 'MIGRACIONES', '#ffd23f'] };
// el letrero de siempre; con alcalde o rey, la ciudad lleva su nombre
const letreroBase = () => ciudad.letrero(...(!modo && poder?.n > 1 ? [`CIUDAD DE ${poder.u.nombre.toUpperCase()}`, '#ffd23f'] : NOCHE[modo].slice(3)));
function ambiente() { const [cielo, luz, musica] = NOCHE[modo]; ciudad.cielo(cielo); sol.color.set(luz); audio.musica(musica); letreroBase(); }
async function entrarModo(cual) {
  modo = cual; if (cual === 'furia') humor = Math.min(humor, 10); finModo = Date.now() + config.segundosDeModo * 1000; ambiente(); destello(); plano('jefeBajo', true, 1); jefe.mirar(-0.1); const g = $('#cartel'); g.className = `ver ${cual}`; g.querySelector('b').textContent = cual === 'feliz' ? '¡HORA FELIZ!' : 'MODO FURIA'; g.querySelector('span').textContent = cual === 'feliz' ? 'Casi todos pasan. ¡Escribe ya!' : 'Denle me gusta para calmarlo'; pintarHumor();
  if (cual === 'feliz') { jefe.animo('risa'); jefe.pose('baile'); equipo('feliz', reloj, 6); audio.efecto('corneta'); publico('ovacion', 300); efectos.confeti(PUESTO.clone().add(V(-1, 4, 1))); } else { jefe.animo('furioso'); jefe.pose('puno'); ciudad.alarma(4); audio.efecto('disco'); audio.efecto('drama', 1, 0.5); audio.efecto('alarma', 1); publico('asombro', 900); echarHumo(8); efectos.temblor = 0.6; }
  if (cual === 'furia') { grito(); setTimeout(() => hace('panico', 3), 1700); } await decir('jefe', azar(frases[cual === 'feliz' ? 'horaFeliz' : 'modoFuria'])); await esperar(500); if (cual === 'feliz') { plano('duo', true, 1); await esperar(1400); } g.className = ''; plano('principal', true);
}
async function salirModo() { const era = modo; modo = ''; humor = era === 'feliz' ? 60 : Math.max(45, humor); ambiente(); pintarHumor(); if (era === 'furia') { plano('jefe', true); jefe.animo('orgulloso'); jefe.pose('hablar'); await decir('jefe', azar(frases.furiaPasa)); plano('principal', true); } }
// La inicial queda hasta que la foto carga, y se queda si la foto falla
const ponerFoto = (el, p) => {
  el.textContent = ([...p.nombre][0] || '?').toUpperCase(); el.style.backgroundImage = ''; el.dataset.foto = p.foto; if (!p.foto) return;
  const i = new Image(); i.onload = () => { if (el.dataset.foto === p.foto) { el.textContent = ''; el.style.backgroundImage = `url("${p.foto}")`; } }; i.src = p.foto;
};
const arroba = p => '@' + (p.usuario || p.nombre);
{ const [antes, clave, despues] = config.textoInvitacion.split('*'), b = document.createElement('b'); b.textContent = clave || ''; $('#titulo').append(antes, b, despues || ''); }
function destello() { const d = $('#destello'); d.classList.remove('ver'); void d.offsetWidth; d.classList.add('ver'); }
// El panel de regalos, como la lista de TikTok: dibujo, precio y qué pasa. Va en páginas de cinco, de los más baratos a los más grandes, y se ve también en las tomas de cerca
const filas = new Map(), POR_HOJA = 5, precio = n => n < 10000 ? String(n) : `${Math.floor(n / 1000)} mil`;
if (config.mostrarPanelRegalos) [...config.regalos].sort((a, b) => a.desdeMonedas - b.desdeMonedas).forEach((r, k) => {
  const d = document.createElement('div'), i = document.createElement('span'), m = document.createElement('small'), b = document.createElement('b'), s = document.createElement('s');
  s.textContent = r.icono; m.textContent = precio(r.desdeMonedas); b.textContent = r.texto; i.append(s, m); d.append(i, b); d.dataset.hoja = Math.floor(k / POR_HOJA); d.dataset.desde = r.desdeMonedas; d.className = `h${d.dataset.hoja}`; $('#regalos').append(d); filas.set(r.texto, d);
});
const verLista = () => { $('#regalos').hidden = !config.mostrarPanelRegalos || !!guardado.sinLista; }; verLista(); // desde el panel se quita y se pone, para cuando se use la de TikTok
// los dibujos y precios de verdad llegan de TikTok (servidor/regalos.js); mientras tanto, o si no llegan, se ven los del juego
function catalogo(lista) {
  for (const g of Array.isArray(lista) ? lista : []) {
    const d = [...filas.values()].find(x => +x.dataset.desde === g.desde), i = new Image(); if (!d) continue;
    i.onload = () => { d.querySelector('s').replaceChildren(i); d.querySelector('small').textContent = precio(+g.monedas || g.desde); }; i.src = `/foto?url=${encodeURIComponent(g.imagen)}`;
  }
}
// las páginas del panel se turnan: la de los regalos baratos se queda más rato
const paginas = [...new Set([...filas.values()].map(d => +d.dataset.hoja))]; let pagina = 0; const hojea = h => { pagina = Date.now() + (h ? 7000 : 12000); $('#regalos').dataset.hoja = h; };
if (paginas.length) { hojea(paginas[0]); setInterval(() => { if (Date.now() > pagina) hojea(paginas[(paginas.indexOf(+$('#regalos').dataset.hoja) + 1) % paginas.length]); }, 500); }
function toast(t, u) { const d = document.createElement('div'); d.textContent = t; if (u) { const f = document.createElement('span'); f.className = 'foto'; ponerFoto(f, u); d.prepend(f); d.classList.add('con'); } $('#toasts').append(d); while ($('#toasts').children.length > 2) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), 4500); }
// "¡HUSS! ¡HUSS! ¡HUSS!": un letrero por grito, al mismo ritmo que el sonido (segundos)
const gritos = [...document.querySelectorAll('#huss b')], salta = (b, clase = 'ver') => { b.className = ''; void b.offsetWidth; b.className = clase; };
// suena cuando avanza el siguiente carrito: los letreros, el zoom y los brincos van con cada golpe del sonido
function huss() {
  const g = audio.cambio(); let antes = null; const de = l => /^huss/.test(l || '');
  g.forEach((s, i) => setTimeout(() => {
    const l = i % 2 ? 'B' : 'A'; salta(gritos[i % 3]); golpe = brinco = 1; if (compas !== null) return; zoom.a = 1 + i % 3; zoom.lado = i % 2 ? -0.04 : 0.04;
    antes ??= jefe.postura; if (hablando !== 'jefe') { jefe.pose('disco' + l); jefe.brinco(0.6); } hace('huss' + l, 0.6); perro.userData.sentir('feliz', reloj, 0.8);
    for (const a of autos.values()) { const u = a.g.userData; if (a.libre || (u.gesto && !de(u.gesto))) continue; u.gesto = 'huss' + l; u.conductor.userData.expresion('risa'); }
  }, s * 1000));
  setTimeout(() => { zoom.a = zoom.lado = 0; if (jefe.postura.startsWith('disco') && compas === null) jefe.pose(antes || 'quieto'); if (de(pipo.userData.acto)) hace('pase', 1.2); for (const a of autos.values()) if (de(a.g.userData.gesto)) { a.g.userData.gesto = ''; a.g.userData.conductor.userData.expresion('feliz'); } }, (g.at(-1) || 0) * 1000 + 380);
}
// Franja de abajo: consejos que rotan y avisos cortos
const CONSEJOS = [...config.consejos]; let consejo = 0, avisoHasta = 0;
function franja(texto, clase = '', seg = 4) { const f = $('#franja'); if (!texto || (!clase && Date.now() < avisoHasta)) return; if (clase) avisoHasta = Date.now() + seg * 1000; f.textContent = texto; salta(f, `ver ${clase}`); }
// uno de cada dos avisos dice cuánto falta para el premio; cuando falta poco, se queda pidiendo tap tap
const faltan = () => `👆 ¡TAP TAP! Faltan ${meta - van} ❤️ ${premio().icono} ${premio().texto}`;
setInterval(() => { if (terminado) return; if (META && van >= meta * 0.7) return franja(faltan(), 'tap', 4.6); franja(META && consejo++ % 2 ? faltan() : CONSEJOS[(consejo >> 1) % CONSEJOS.length]); }, 5200);
// El público del estudio: se oye y manda emojis que suben por los costados
const GENTE = { risa: ['😂', '🤣', '😆'], carcajadas: ['🤣', '😂', '💀'], ovacion: ['👏', '🎉', '🔥', '🙌'], abucheo: ['👎', '😡', '🍅'], ternura: ['🥹', '💖', '🥰'], asombro: ['😱', '😮', '👀'] }; let salaHasta = 0;
function publico(n, espera = 0, vol = 1) {
  setTimeout(() => {
    if (Date.now() < salaHasta && !['ovacion', 'carcajadas'].includes(n)) return; salaHasta = Date.now() + 1500; audio.publico(n, vol); const c = $('#reacciones'), l = GENTE[n];
    for (let i = n === 'ovacion' || n === 'carcajadas' ? 12 : 7; i-- && c.children.length < 30;) { const h = document.createElement('i'); h.textContent = azar(l); h.style.cssText = `left:${i % 2 ? Math.random() * 90 : 420 + Math.random() * 80}px;font-size:${32 + Math.random() * 20}px;--x:${(i % 2 ? 1 : -1) * Math.random() * 55}px;--g:${Math.random() * 50 - 25}deg;animation-delay:${i * 70}ms`; h.onanimationend = () => h.remove(); c.append(h); }
  }, espera);
}
let hablando = null, callaEn = 0; // callaEn: segundo del reloj en que termina la frase
// Subtítulos por palabras: salen en grupos cortos, al ritmo de la voz
let letra = 0;
function cantar(el, texto, dura) {
  const yo = ++letra, palabras = texto.split(/\s+/).filter(Boolean), peso = p => p.length + 2 + (/[.,;:!?…]$/.test(p) ? 4 : 0), total = palabras.reduce((n, p) => n + peso(p), 0) || 1, grupos = []; let g = null, t = 0;
  for (const p of palabras) { if (!g || g.n + p.length > 30 || (g.n > 14 && /[.!?…]$/.test(g.p.at(-1)[0]))) grupos.push(g = { n: 0, t, p: [] }); g.p.push([p, t - g.t]); g.n += p.length + 1; t += peso(p) / total * dura; }
  for (const { t: cuando, p } of grupos) setTimeout(() => { if (yo !== letra) return; el.replaceChildren(...p.flatMap(([w, d]) => { const s = document.createElement('span'); s.textContent = w; s.style.animationDelay = `${d.toFixed(2)}s`; return [s, ' ']; })); }, cuando * 1000);
}
const esPersona = rol => /^(espectador|persona)/.test(rol || ''); let turnoVoz = Promise.resolve(); // las voces nunca se pisan: cada una espera a la anterior
async function decir(rol, texto, sub = rol) {
  if (esPersona(rol) && hablando !== 'locutor') audio.callar();
  const antes = turnoVoz; let suelta; turnoVoz = new Promise(r => { suelta = r; }); await antes; try {
  audio.bajarMusica(true); const s = $('#subtitulo');
  await audio.decir(rol, texto, dura => { hablando = rol; callaEn = reloj + dura; if (rol === 'jefe' || rol === 'ayudante') golpe = 0.8; if (rol === 'locutor') return; s.className = 'ver ' + sub; s.querySelector('em').textContent = { jefe: config.nombreOficial || 'OFICIAL', ayudante: ayudante && !ayudante.sale ? 'AYUDANTE' : config.nombreAyudante, persona: actual ? arroba(actual) : '' }[sub] || ''; if (sub === 'motivo') s.querySelector('p').textContent = `« ${texto} »`; else cantar(s.querySelector('p'), texto, dura); });
  hablando = null; letra++; audio.bajarMusica(false); await esperar(rol === 'locutor' ? 60 : 180); s.className = '';
  } finally { suelta(); }
}

// Habla el ayudante: Pipo o, si alguien compró su puesto con un regalo, esa persona
// lo que actúa Pipo según lo que va a decir: [actuación, segundos]; después sigue hablando con las manos
const ACTUA = { ayudanteLlama: [['megafono', 9], ['silbato', 1.1], ['pase', 9]], ayudanteLikes: [['tap', 9], ['corazon', 1.4]], ayudanteSi: [['festeja', 0.95], ['corazon', 1.3], ['saluda', 1.2]], ayudanteNo: [['llora', 1.3], ['uy', 1.1], ['burla', 1.2], ['panza', 1]], ayudanteSalvar: [['ruega', 9]], ayudanteRelleno: [['saluda', 1.4], ['susurra', 9], ['selfie', 1.7], ['imita', 1.6], ['sello', 1.7], ['malabares', 2]] };
const opinaSola = (grupo, rol = 'jefe') => decir(rol, azar(frases[grupo]));
Object.assign(ACTUA, { pipoVip: [['firme', 2]], pipoJefeMayor: [['panza', 1], ['burla', 1.2]], pipoAlcalde: [['festeja', 1.9]], pipoRey: [['ruega', 3]], pipoVecino: [['saluda', 1.6], ['corazon', 1.4]], pipoBus: [['selfie', 1.7]], pipoInicio: [['silbato', 1.1], ['festeja', 0.95]], pipoFinal: [['llora', 1.4], ['saluda', 1.6]], pipoCompartir: [['megafono', 9]] });
async function opina(grupo) { const solo = conPipo(), [n, seg] = azar(ACTUA[grupo] || [['saluda', 1.4]]); plano(solo ? 'pipo' : 'duo', true); if (solo) pipo.userData.actuar(n, seg); jefe.mirar(-0.8); await decir('ayudante', azar(frases[grupo])); if (solo && pipo.userData.acto === n) pipo.userData.actuar('quieto', 0.1); }

/* ---------- autos en la fila ---------- */
const autos = new Map(), VISIBLES = 13, PASO = 5.9, X = -1.55, Z = 0.2;
function crearEn(p, z) {
  const oro = esVip(p.id), g = crearAuto({ ...p, vip: oro }, config.siglas); g.position.set(X, 0, z); escena.add(g);
  const e = oro ? crearEtiqueta(p.nombre, '', p.foto, '#8a5200', '#ffe14a') : crearEtiqueta(p.nombre, '', p.foto); e.position.set(0, 4.85, -0.3); g.add(e);
  const a = { g, etiqueta: e, z, salto: 0, libre: false, oro }; autos.set(p.id, a); return a;
}
function quitar(a) { a.retrato?.userData.soltar(); escena.remove(a.g); liberar(a.g); a.etiqueta.userData.soltar(); a.g.userData.placa.material.map.dispose(); a.g.userData.placa.material.dispose(); }
let actual = null, etiquetas = true, hueco = 0; // hueco: cuánto retroceden todos para dejar sitio adelante
function ordenar() {
  const lista = actual ? [actual, ...fila.personas] : [null, ...fila.personas], vivos = new Set();
  lista.slice(0, VISIBLES).forEach((p, i) => {
    if (!p) return; vivos.add(p.id);
    const z = Z - i * PASO - hueco, a = autos.get(p.id) || crearEn(p, Math.min(z, Z - (Math.min(lista.length, VISIBLES) - 1) * PASO) - 9);
    if (z - a.z > PASO * 1.5 && !a.nuevo) a.salto = 1; a.z = z; if ((i > 5) !== a.lejos) { a.lejos = i > 5; a.g.traverse(o => { if (o.isMesh) { o.userData.sombra ??= o.castShadow; o.castShadow = o.userData.sombra && !a.lejos; } }); } // los del fondo no dibujan sombra: más liviano
    a.puesto = i;
    if (!a.rebasa && !a.cede) numerar(a); a.etiqueta.visible = etiquetas && i > 0 && i < 6;
  });
  for (const [id, a] of autos) if (!a.libre && !vivos.has(id)) { quitar(a); autos.delete(id); }
  pintarCuenta(); prepararVoces();
}
const numerar = a => a.etiqueta.userData.pintar(a.puesto ? `${a.oro ? '⭐ VIP ' : ''}#${a.puesto}` : '');
const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));
function moverAutos(dt, t) {
  for (const a of autos.values()) {
    if (a.libre) continue;
    if (a.turbo > 0) { a.turbo -= dt; if (a.g.position.z < a.z - 0.5) for (const l of [-0.7, 0.7]) efectos.bocanada(a.g.position.clone().add(V(l, 0.6, -2.5)), { n: 1, radio: 0.55, vida: 0.5, colores: [Math.random() < 0.5 ? '#ff7ad0' : '#ffd0f2'] }); }
    // cuando alguien rebasa (a.rebasa) lo mueve la escena; a quien pasan (a.cede) espera en su sitio, le hace campo cuando lo tiene cerca y cambia de número al quedar atrás
    if (a.cede && a.cede.g.position.z > a.g.position.z - 0.5) { const { pasa } = a.cede; a.cede = null; numerar(a); pasa(a); }
    const u = a.g.userData, p = a.g.position, antes = a.rebasa ? a.antes : p.z; a.antes = p.z;
    if (a.cede && a.cede.g.position.z > p.z - 3.6) a.prisa = t + 1.2; if (!a.rebasa && (!a.cede || a.prisa > t)) p.z = Math.abs(a.z - p.z) > 0.01 ? p.z + Math.sign(a.z - p.z) * Math.min(Math.abs(a.z - p.z), dt * Math.min(a.salto ? 26 : a.prisa > t ? 15 : 9, 1 + Math.abs(a.z - p.z) * 2.4)) : a.z;
    if (a.rebasa) a.salto = 0; else if (a.salto) { const falta = a.z - p.z; p.x = suave(p.x, falta > 3 ? X - 3.4 : X, 7, dt); if (falta < 0.05) a.salto = 0; } else p.x = suave(p.x, compas === null ? X : X + Math.sin(compas * Math.PI / 2 + a.puesto * Math.PI) * 0.42, 6, dt); if (!a.rebasa) a.g.rotation.y = suave(a.g.rotation.y, compas === null ? 0 : Math.sin(compas * Math.PI / 2 + a.puesto * Math.PI) * -0.13, 8, dt);
    const v = p.z - antes; u.ruedas.forEach(r => { r.rotation.x += v / 0.46; });
    u.brinca = Math.max(0, (u.brinca || 0) - dt * 3); u.cuerpo.position.y = compas === null ? Math.sin(t * 14 + u.fase) * 0.008 + bote * 0.07 + Math.sin(Math.max(brinco, u.brinca) * Math.PI) * 0.3 : Math.abs(Math.sin((compas - a.puesto * 0.25) * Math.PI)) * 0.24 + Math.sin(brinco * Math.PI) * 0.3; u.cuerpo.rotation.z = compas === null ? vaiven * 0.018 * (a.puesto % 2 ? -1 : 1) : Math.sin((compas - a.puesto * 0.25) * Math.PI) * 0.1; u.cuerpo.rotation.x = suave(u.cuerpo.rotation.x, -v / Math.max(dt, 0.001) * 0.006, 6, dt);
    animarConductor(u, t, dt);
  }
  const a = actual && autos.get(actual.id); if (a?.libre) animarConductor(a.g.userData, t, dt);
}
// brazos del conductor según lo que está haciendo: [izquierda x, z, derecha x, z]
let brinco = 0; // salto corto de todos los autos
let compas = null; // pulso de la música mientras todos bailan
let bote = 0, vaiven = 0, pulsoN = 0; // la música de fondo también mueve a todos: suben entre pulso y pulso (bote) y se ladean a un lado y al otro (vaiven)
function llevarRitmo(t) {
  const b = audio.ritmo ?? t * 2.4; bote = compas === null ? Math.abs(Math.sin(b * Math.PI)) : 0; vaiven = compas === null ? Math.sin(b * Math.PI) : 0; ciudad.fiesta.ritmo = compas ?? b; jefe.bote = bote; jefe.vaiven = vaiven;
  const n = Math.floor(b / 2); if (n !== pulsoN) { pulsoN = n; if (compas === null && !FIRME.si) golpe = Math.max(golpe, hablando ? 0.1 : 0.24); } // la cámara respira con el bombo
}
const MANOS = { maneja: [-1.15, 0, -1.15, 0], saluda: [-1.15, 0, -0.25, 2.5], pasaporte: [-1.15, 0, -1.85, 0.5], festeja: [-0.3, -2.6, -0.3, 2.6], reclama: [-1.95, -0.3, -1.95, 0.3], llora: [-2.35, 0.32, -2.35, -0.32], ruega: [-1.75, 0.5, -1.75, -0.5], hussA: [-0.25, -2.75, -1.0, -0.3], hussB: [-1.0, 0.3, -0.25, 2.75] };
function animarConductor(u, t, dt) {
  const m = u.conductor.userData, [b1, b2] = m.brazos; if (compas !== null) { m.pasaporte.visible = false; m.expresion('risa'); m.vivir(dt); return bailar(m, compas, dt, 0.42, Math.floor(u.fase * 3) % 2); } descansar(m, dt); u.saluda = Math.max(0, u.saluda - dt); const g = u.gesto || (u.saluda > 0 ? 'saluda' : 'maneja'), d = MANOS[g], v = g === 'festeja' || g === 'saluda' ? Math.sin(t * 13) * 0.4 : 0, w = g === 'reclama' ? Math.sin(t * 9) * 0.35 : 0, y = g === 'ruega' ? Math.sin(t * 12) * 0.16 : 0;
  b1.rotation.x = suave(b1.rotation.x, d[0] + w + y, 9, dt); b1.rotation.z = suave(b1.rotation.z, d[1] - (g === 'festeja' ? v : 0), 9, dt); b2.rotation.x = suave(b2.rotation.x, d[2] - w + y, 9, dt); b2.rotation.z = suave(b2.rotation.z, d[3] + v, 9, dt); m.pasaporte.visible = g === 'pasaporte';
  m.torso.position.y = g === 'festeja' ? Math.abs(Math.sin(t * 9)) * 0.12 : bote * 0.05; m.cabeza.rotation.y = suave(m.cabeza.rotation.y, u.gesto ? 0.45 : Math.sin(t * 0.7 + u.fase) * 0.22, 6, dt); m.cabeza.rotation.z = g === 'saluda' || g === 'festeja' ? Math.sin(t * 6) * 0.1 : vaiven * 0.09; m.cabeza.rotation.x = g === 'llora' ? 0.22 + Math.sin(t * 11) * 0.05 : 0;
  const suya = esPersona(hablando) && actual && autos.get(actual.id)?.g.userData === u; m.vivir(dt, suya ? audio.nivel(t) : null);
}

/* ---------- ayudante ---------- */
let ayudante = null; const esperaAyudante = [];
const LUGAR = V(CASA.x, CASA.y + 1.2, CASA.z);
function ponerAyudante(u) {
  const m = crearMuneco(u.id, { mujer: esMujer(u), uniforme: true, piernas: true, ropa: '#2b4a9e', gafas: false, lentes: true }); m.position.copy(LUGAR); m.position.y = 13; m.scale.setScalar(1.22); escena.add(m);
  const e = crearEtiqueta(u.nombre, '⏱️ 05:00', u.foto); e.position.y = 3.0; m.add(e);
  ayudante = { u, m, e, hasta: Date.now() + config.minutosAyudante * 60000, sale: false };
}
// Pipo: tiene su sitio delante del oficial, corre a donde haga falta y sale disparado si alguien compra su puesto
let vuelo = 0, meta2 = null; const destino = CASA.clone(), conPipo = () => !(ayudante && !ayudante.sale), hace = (n, seg, cara) => { if (conPipo() && hablando !== 'ayudante' && compas === null) pipo.userData.actuar(n, Math.min(seg, DURA[n] || 9), cara); };
// una reacción es un golpe corto: lo más que dura cada una, en segundos (festeja: un salto cada 0.95)
const DURA = { festeja: 1.9, carcajada: 1.5, panza: 1, llora: 1.4, uy: 1.1, burla: 1.2, imita: 1.6, corazon: 1.4, piensa: 1.4, susto: 1.3, beso: 1.9, panico: 2.4 };
const cabezaPipo = (y = 4.6) => pipo.position.clone().add(V(0, y, 0.4));
pipo.userData.avisar = n => {
  if (n === 'silbato') { audio.efecto('silbato'); golpe = 0.5; } else if (n === 'mazo') { audio.efecto('mazo'); efectos.temblor = 0.18; } else if (n === 'beso') { audio.efecto('beso'); efectos.emote(cabezaPipo(3).add(V(0.7, 0, 1)), '😘', 1.2); } else if (n === 'foto') { audio.efecto('foto'); if (cam.nombre === 'pipo') destello(); efectos.chispas(cabezaPipo(5).add(V(-1.2, 0, 1)), ['#ffffff', '#ffe94a'], 10, 4); }
  else if (n === 'pop') { audio.efecto('pop'); setTimeout(() => hace('susto', 1.3), 60); } else if (n === 'caida' && pipo.position.y < 1) efectos.bocanada(pipo.position.clone().add(V(0, 0.15, 0.2)), { n: 5, radio: 0.6, vida: 0.45 });
};
// el grito del jefe despeina a Pipo
function grito() { efectos.temblor = Math.max(efectos.temblor, 0.25); hace('viento', 1.6); }
// va corriendo a un punto, actúa ahí y regresa
async function correPipo(x, z, n, seg) { if (!conPipo() || meta2) return; meta2 = 1; destino.set(x, 0.02, z); await esperar(80); for (let i = 0; i < 30 && pipo.position.distanceTo(destino) > 0.2; i++) await esperar(80); hace(n, seg); await esperar(seg * 1000); destino.copy(CASA); meta2 = null; }
function moverPipo(dt, t) {
  const lejos = !conPipo(), antes = vuelo; if (lejos && !vuelo) { audio.efecto('caida'); pipo.userData.actuar('panico', 9); }
  vuelo = lejos ? Math.min(14, vuelo + dt * (3 + vuelo * 3)) : Math.max(0, vuelo - dt * (2 + vuelo * 2.4)); pipo.visible = vuelo < 13.9; if (!pipo.visible) return;
  if (antes > 0 && !vuelo) { pipo.userData.actuar([['susto', 0.7], ['saluda', 1.6]]); pipo.userData.brinco(); audio.efecto('sello'); efectos.temblor = 0.3; efectos.bocanada(CASA.clone().add(V(0, 0.2, 0)), { n: 8, radio: 0.9, vida: 0.6 }); }
  const p = pipo.position, dx = destino.x - p.x, dz = destino.z - p.z, d = Math.hypot(dx, dz), anda = d > 0.06, paso = Math.min(d, dt * Math.min(6.5, 1.5 + d * 5)); if (anda) { p.x += dx / d * paso; p.z += dz / d * paso; if (d > 0.5 && pipo.userData.acto !== 'corre' && compas === null) pipo.userData.actuar('corre', 0.5); }
  p.y = suave(p.y - antes, destino.y, 9, dt) + vuelo; const habla = hablando === 'ayudante' && !lejos, haciaCamara = Math.atan2(camara.position.x - p.x, camara.position.z - p.z);
  pipo.rotation.y = suave(pipo.rotation.y, anda && d > 0.5 ? Math.atan2(dx, dz) : (habla || cam.nombre === 'pipo' ? haciaCamara * 0.85 : cam.nombre === 'principal' ? haciaCamara * 0.6 : 0), 8, dt);
  pipo.userData.actualizar(dt, t, { voz: habla ? audio.nivel(t) : null, compas, mira: habla ? 0 : hablando === 'jefe' ? 0.7 : actual ? -0.55 : 0, ocupado: Boolean(meta2 || hablando || actual), bote, vaiven });
}
function moverAyudante(dt, t) {
  if (!ayudante) return; const { m, e } = ayudante, d = m.userData, meta = ayudante.sale ? 10 : LUGAR.x, dx = meta - m.position.x, anda = Math.abs(dx) > 0.06;
  m.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 4.5); m.position.z = suave(m.position.z, LUGAR.z, 2, dt);
  if (m.position.y > LUGAR.y) { ayudante.vy = (ayudante.vy || 0) - 26 * dt; m.position.y = Math.max(LUGAR.y, m.position.y + ayudante.vy * dt); if (m.position.y === LUGAR.y) { audio.efecto('sello'); efectos.temblor = 0.5; efectos.bocanada(V(LUGAR.x, 0.5, LUGAR.z), { n: 10, radio: 1.1, vida: 0.7 }); } }
  m.rotation.y = suave(m.rotation.y, anda ? Math.sign(dx) * 1.4 : hablando === 'jefe' ? 0.55 : -0.15, 6, dt);
  if (compas !== null) { d.expresion('risa'); d.vivir(dt); return bailar(d, compas, dt); } descansar(d, dt); d.torso.position.y = suave(d.torso.position.y, 0, 7, dt);
  const s = anda ? Math.sin(t * 10) * 0.6 : 0; d.piernas[0].rotation.x = s; d.piernas[1].rotation.x = -s;
  d.brazos[0].rotation.x = anda ? -s : -0.8 + Math.sin(t * 2) * 0.1; d.brazos[1].rotation.x = anda ? s : hablando === 'ayudante' ? -1.5 + Math.sin(t * 9) * 0.3 : -0.5; d.cabeza.rotation.y = Math.sin(t * 0.8) * 0.18; d.vivir(dt, hablando === 'ayudante' ? audio.nivel(t) : null);
  const q = Math.max(0, Math.ceil((ayudante.hasta - Date.now()) / 1000)); e.userData.pintar(`⏱️ ${String(Math.floor(q / 60)).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`);
}

/* ---------- animales ---------- */
const animales = [];
function soltarAnimal(tipo, x, z, haciaX, espera = 1.3) { const m = crearAnimal(tipo); m.position.set(x, 0, z); m.scale.setScalar(tipo === 'gallina' ? 1.35 : 1.2); escena.add(m); animales.push({ m, dir: Math.sign(haciaX - x) || -1, haciaX, espera }); audio.efecto(tipo); }
function moverAnimales(dt, t) {
  for (let i = animales.length; i--;) { const a = animales[i]; a.espera -= dt; if (a.espera > 0) { a.m.rotation.y = Math.sin(t * 4) * 0.3; continue; }
    a.m.position.x += a.dir * dt * 2.5; a.m.position.z -= dt * 0.7; a.m.rotation.y = suave(a.m.rotation.y, a.dir * 1.85, 6, dt); a.m.userData.andar(t);
    if ((a.haciaX - a.m.position.x) * a.dir < 0) { escena.remove(a.m); animales.splice(i, 1); } }
}

/* ---------- lo que llega del live ---------- */
const situaciones = [], gracias = []; let pausa = false, pausada = 0;
const preparar = u => ({ id: String(u?.id || u?.nombre || 'x').slice(0, 64), nombre: nombreSeguro(u?.nombre || '', config), usuario: u?.usuario ? nombreSeguro(u.usuario, config) : '', foto: u?.foto ? (u.foto.startsWith('/') ? u.foto : `/foto?url=${encodeURIComponent(u.foto)}`) : '' });
let enVivo = false, enVivoDesde = 0;
function recibir(m) {
  if (m.tipo === 'chat') { const motivo = filtrarMensaje(m.texto, config), u = preparar(m.usuario); if (poder?.u.id === u.id) { poder.u = { ...poder.u, foto: u.foto || poder.u.foto }; if (mandar(ordenDe(m.texto))) return; } if (motivo && u.id !== actual?.id) { const nuevo = fila.indice(u.id) < 0; if (fila.entrar(u, motivo) && nuevo && fila.personas.length > 1) toast(`${u.nombre} · puesto ${fila.personas.length} 🚗`, u); ordenar(); if (nuevo) sobresalto(motivo); } }
  else if (m.tipo === 'ia') iaActiva = m.activa;
  else if (m.tipo === 'elegidas') { for (const p of fila.personas) if (Object.hasOwn(m.elegidas, p.id)) p.elegida = m.elegidas[p.id]; }
  else if (m.tipo === 'regalo') regalo(preparar(m.usuario), Math.max(1, Math.floor(+m.monedas) || 1), Math.min(9999, Math.max(1, Math.floor(+m.cantidad) || 1)), String(m.regalo || ''));
  else if (m.tipo === 'like') meGusta(Math.min(500, Math.max(1, Math.floor(+m.cantidad) || 1)), m.usuario ? preparar(m.usuario) : null);
  else if (m.tipo === 'sonidos') ponerSonidos();
  else if (m.tipo === 'catalogo') catalogo(m.lista);
  else if (m.tipo === 'volumenes') audio.volumenes(m.valores);
  else if (m.tipo === 'seguidor') vecino(preparar(m.usuario));
  else if (m.tipo === 'compartir') compartio(preparar(m.usuario));
  else if (m.tipo === 'leyendas') { leyendas = (m.lista || []).map(p => ({ ...preparar(p), monedas: p.monedas })); pintarMuro(); }
  else if (m.tipo === 'situacion') { const [n, x] = String(m.nombre).split(':'); if (n === 'final') { if (FINALES.includes(x)) forzados.push(x); } else if (n === 'salvar') pedirSalvar = true; else if (n === 'cambio') huss(); else if (n === 'premio') { if (Object.hasOwn(PREMIOS, x)) situaciones.push({ tipo: 'premio', cual: x, gracias: [] }); } else if (n === 'bus') situaciones.push({ tipo: 'bus', u: { id: 'prueba', nombre: x || 'Ana', usuario: '', foto: '' } }); else if (n !== 'modo' || ['feliz', 'furia'].includes(x)) situaciones.push({ tipo: n, cual: x }); }
  else if (m.tipo === 'estado') { if (m.conectado !== enVivo) enVivoDesde = Date.now(); enVivo = m.conectado; }
  else if (m.tipo === 'orden' && m.nombre === 'recargar') { if (CELULAR) { [...rebases].forEach(sinEscena); guardar(); location.reload(); } }
  else if (m.tipo === 'orden') {
    const [orden, dato] = String(m.nombre).split(':'), min = Math.min(60, Math.max(0, +dato || 0));
    if (orden === 'lista') { guardado.sinLista = !guardado.sinLista; guardar(); verLista(); }
    if (orden === 'pausa') { pausa = !pausa; if (!pausa && poder) poder.hasta += Date.now() - pausada; pausada = Date.now(); }
    if (orden === 'inicio') { previa = min ? Date.now() + min * 60000 : 0; if (!min) situaciones.unshift({ tipo: 'abrir' }); cierre = 0; terminado = false; $('#fin').className = ''; ponerTitulo(); }
    if (orden === 'final') { cierre = min ? Date.now() + min * 60000 : Date.now(); avisos = min > 1 ? 0 : 1; previa = 0; terminado = false; ponerTitulo(); }
    if (orden === 'seguir') { cierre = previa = 0; terminado = false; $('#fin').className = ''; ponerTitulo(); }
    if (orden === 'reiniciar') { cuenta.si = cuenta.no = van = nivel = libres = 0; hoy.vecinos = hoy.likes = 0; nuevos.clear(); for (const id in vips) delete vips[id]; esperaPoder.length = rebases.length = 0; if (poder) poder.hasta = 0; meta = META; toques.clear(); tops = {}; fila.vaciar(); while (estatuas.length) quitarEstatua(); ordenar(); guardar(); }
  }
}
// Cada mensaje nuevo saca al oficial de su rutina: se asusta, se enoja, se ríe o duda (con pausa para no marear)
let quieto = 0; const SUSTOS = [['sorpresa', '😱'], ['sorpresa', '❗'], ['enojado', '💢'], ['risa', '😂'], ['duda', '🤨'], ['asco', '🙄']];
function emote(e, tam = 1.15) { efectos.emote(jefe.sobre(3.0).add(V(-0.75, 0, 0.3)), e, tam); }
function sobresalto(motivo) {
  if (Date.now() < quieto || hablando === 'jefe') return; quieto = Date.now() + 3800; const propia = temaDe(motivo, frases)?.reaccion?.split(' '), [cara, e] = propia && Math.random() < 0.5 ? propia : azar(SUSTOS);
  jefe.gesto(cara, 1.5); emote(e); audio.efecto('pop'); if (cara === 'sorpresa') { jefe.brinco(); equipo('ladra', reloj, 0.9); audio.efecto('ladrido'); }
}
function echarHumo(n = 5) { for (let i = 0; i < n; i++) setTimeout(() => { for (const l of [-1, 1]) efectos.vapor(jefe.oreja(l), l); }, i * 130); }
// Con mucha gente esperando, las pausas se acortan y se saltan los adornos: así alcanza para leer a más personas
const prisa = () => situaciones.some(s => s.regalo || s.tipo === 'orden') ? 1.3 : Math.min(1, Math.max(0, (fila.personas.length - 2) / 8)), // con un regalo grande en espera, todo se apura
  respiro = ms => esperar(ms * (1 - prisa() * 0.5)), adorno = p => Math.random() < p * (1 - prisa() * 0.75);
// [reacciones, mensaje]: las dos voces de cada persona son de hombre o de mujer, igual que su muñeco
function vocesDe(p) { const { persona, espectador } = config.voces, i = Math.max(0, persona.findIndex(v => v.genero === (esMujer(p) ? 'mujer' : 'hombre'))), n = numeroDe(p.id), suyas = espectador.flatMap((v, j) => v.genero === persona[i].genero ? [j] : []); return ['persona' + i, 'espectador' + (suyas.length ? suyas[Math.floor(n / 2) % suyas.length] : n)]; }
const prepararVoces = () => { if (config.leerMotivoEnVoz) for (const p of fila.personas.slice(0, 2)) if (p.motivo) audio.preparar(vocesDe(p)[1], p.motivo); };
function agradecer(clave) { if (gracias.length < 2 && !gracias.includes(clave)) gracias.push(clave); }
const forzados = [];
// La IA prepara las respuestas de quienes esperan; si no llega a tiempo, responde el banco por temas
let iaActiva = false, conexion = null;
setInterval(() => {
  if (!iaActiva || conexion?.readyState !== 1) return; const faltan = fila.personas.slice(0, 60).filter(p => p.motivo && !p.pedida).slice(0, 15); if (!faltan.length) return;
  for (const p of faltan) p.pedida = true; conexion.send(JSON.stringify({ tipo: 'elegir', mensajes: faltan.map(p => ({ id: p.id, texto: p.motivo })) }));
}, 15000);
const pedirBaile = n => { if (!situaciones.some(s => s.tipo === 'baile' || s.cual === 'baile')) situaciones.push({ tipo: 'baile', n }); };
/* Me gusta: suben la barra, suenan, vuelan corazones y brinca el auto de quien los da */
function meGusta(n, u) {
  van += n; hoy.likes += n; cambiarHumor(n * 0.018); ultimosLikes.push([Date.now(), n]); if (ultimosLikes.length > 400) ultimosLikes.splice(0, 200); if (salvando) salvando.van += n; corazones(n, u);
  if (u) { const q = toques.get(u.id) || { ...u, n: 0 }; q.n += n; toques.set(u.id, q); const a = autos.get(u.id); if (a) { a.g.userData.saluda = 1.4; a.g.userData.brinca = 1; if (a.g.position.z > -28) efectos.emote(a.g.position.clone().add(V(0.7, 4.6, 0.5)), '❤️', 0.9); } }
  if (META && van >= meta) {
    if (situaciones.filter(s => s.tipo === 'premio').length < 2) situaciones.push({ tipo: 'premio', cual: RUTA[nivel % RUTA.length], meta, nivel: nivel + 1, gracias: [...toques.values()].sort((a, b) => b.n - a.n).slice(0, 3) });
    // con mucha gente la meta sube sola, para que haya un premio por minuto y también tiempo de atender la cola
    nivel++; van = Math.min(van - meta, Math.round(META * 0.3)); meta = Math.max(META, Math.ceil(likesPorSegundo() * 70 / 50) * 50); toques.clear(); salta($('#cuenta .lik'), 'lik llena');
  }
  pintarCuenta();
}
const likesPorSegundo = () => { const h = Date.now() - 60000; ultimosLikes = ultimosLikes.filter(([t]) => t > h); return ultimosLikes.reduce((s, [, n]) => s + n, 0) / 60; };
let chip = 0;
function corazones(n, u) {
  const c = $('#corazones'); for (let i = Math.min(5, Math.ceil(n / 4)); i-- && c.children.length < 26;) { const h = document.createElement('i'); h.textContent = ['❤️', '💖', '💗', '🧡'][i % 4]; h.style.cssText = `left:${330 + Math.random() * 175}px;font-size:${24 + Math.random() * 22}px;--x:${Math.random() * 90 - 60}px;animation-delay:${i * 90}ms`; h.onanimationend = () => h.remove(); c.append(h); }
  if (u && Date.now() > chip) { chip = Date.now() + 650; const d = document.createElement('div'), f = document.createElement('span'), b = document.createElement('b'); f.className = 'foto'; ponerFoto(f, u); b.textContent = `+${n} ❤️`; d.append(f, b); d.style.left = `${350 + Math.random() * 60}px`; d.onanimationend = e => { if (e.target === d) d.remove(); }; c.append(d); }
}
// Título grande con su barra antes de cada premio: "¡250 ME GUSTA!" y después "¡EMPIEZA EL BAILE!". quien: { p, texto } sale con su foto
async function logro({ arriba = '¡META CUMPLIDA!', icono = '❤️', n, unidad, sigue, quien, voz = 'metaPremio' }) {
  const c = $('#logro'), q = x => c.querySelector(x); $('#ficha').classList.remove('ver'); plano('principal', true); q('i').textContent = arriba; q('em').textContent = icono; q('small').textContent = unidad; q('b').textContent = 0; q('p').textContent = sigue; c.style.setProperty('--k', '0%');
  q('.quien').hidden = !quien; if (quien) { ponerFoto(q('.foto'), quien.p); q('.quien span').textContent = quien.texto; q('.quien strong').textContent = quien.p.nombre; }
  c.className = 'ver'; audio.efecto('redoble'); jefe.animo('sorpresa'); jefe.brinco(); jefe.pose('celebrar'); equipo('feliz', reloj, 2); const dice = decir('jefe', azar(frases[voz]));
  await animar(1.2, k => { const e = 1 - (1 - k) ** 2; c.style.setProperty('--k', `${e * 100}%`); q('b').textContent = Math.round(n * e); });
  c.className = 'ver llena'; audio.efecto('corneta'); publico('ovacion', 200); destello(); golpe = 1.5; for (const x of [-4, 0, 4]) efectos.confeti(V(x, 5, 4)); for (const a of autos.values()) { a.g.userData.saluda = 2.4; a.g.userData.brinca = 1; } await esperar(1250);
  c.className = 'ver sigue'; audio.efecto('bum'); audio.efecto('tachan', 0.9, 0.1); golpe = 1.9; brinco = 1; await Promise.all([dice, esperar(1500)]); c.className = '';
}
async function premiar(s) {
  const p = PREMIOS[s.cual], [top] = s.gracias;
  await logro({ arriba: s.nivel ? `¡NIVEL ${s.nivel} CUMPLIDO!` : '¡META CUMPLIDA!', n: s.meta || META || 1, unidad: 'ME GUSTA', sigue: s.cual === 'baile' ? '🕺 ¡EMPIEZA EL BAILE!' : `${p.icono} ${p.texto}`, quien: top && { p: top, texto: `👆 El que más tocó · ${top.n} ❤️` }, voz: s.cual === 'baile' ? 'metaBaile' : 'metaPremio' });
  if (s.cual === 'baile') return bailen(null); if (s.cual === 'feliz' && !modo && config.humorDelOficial) return entrarModo('feliz'); if (s.cual !== 'libres' && s.cual !== 'fuegos') return lluvia();
  if (s.cual === 'fuegos') { ciudad.cielo('fiesta'); plano('altura', true, 1); plano([V(0.4, 4.4, 21.5), V(0.4, 7.4, -6)], false, 1.2); hace('festeja', 1.9); await fuegos(5); ambiente(); }
  libres += s.cual === 'fuegos' ? 5 : config.pasesLibres; plano('duo', true); jefe.animo('feliz'); jefe.pose('senalar'); ciudad.letrero('¡PASE LIBRE!', '#5cf08a'); await decir('jefe', azar(frases.barreraLibre)); letreroBase(); plano('principal', true);
}
// fuegos artificiales sobre la ciudad
const LUCES = [['#ff5c93', '#ffd0e2'], ['#ffd23a', '#fff6b0'], ['#46b4ff', '#c9ecff'], ['#5cf08a', '#e0ffe8'], ['#c17bff', '#f0dcff']];
function fuegos(seg) { let resto = 0; return animar(seg, (k, dt) => { resto -= dt; if (resto > 0 || k > 0.94) return; resto = 0.24 + Math.random() * 0.3; const p = V(-9 + Math.random() * 19, 10 + Math.random() * 7, -18 + Math.random() * 10), c = azar(LUCES); audio.efecto('fuegos', 1); setTimeout(() => { efectos.chispas(p, c, 46, 13, 0.34); golpe = Math.max(golpe, 0.5); }, 420); }); }
async function pedirLikes() {
  const m = $('#mano'); $('#ficha').classList.remove('ver'); if (Math.random() < config.probabilidadAyudante) { m.className = 'ver'; await opina('ayudanteLikes'); } plano('jefeBajo', true, 1); jefe.mirar(0); jefe.animo(azar(['feliz', 'orgulloso', 'enojado'])); jefe.pose('tap'); hace('tap', 6); m.className = 'ver'; const voz = decir('jefe', azar(frases.pideLikes)); await voz; await esperar(400); m.className = ''; plano('principal', true);
}
// Antes de rechazar, a veces decide el público: si llegan los me gusta a tiempo, la persona pasa
let pedirSalvar = false;
async function votar(p, u, c) {
  const s = $('#salvar'), t = config.segundosParaSalvar || 14, tarda = config.segundosDeRetraso ?? 8, piden = Math.round(Math.min(300, Math.max(15, likesPorSegundo() * t * 1.4)) / 5) * 5; plano('duo', true); jefe.mirar(-0.2); jefe.animo('orgulloso'); jefe.pose('dedo'); u.gesto = 'ruega'; c.expresion('triste');
  s.querySelector('b').textContent = `¡SALVA A ${p.nombre.toUpperCase()}!`; const pinta = k => { s.style.setProperty('--k', `${Math.min(100, salvando.van / piden * 100)}%`); s.querySelector('u').textContent = `${Math.min(piden, salvando.van)}/${piden} ❤️`; s.querySelector('i').textContent = Math.ceil(t * (1 - k)); };
  salvando = { van: 0 }; pinta(0); s.className = 'ver'; $('#mano').className = 'ver chica'; audio.efecto('drama', 0.8); let voz = decir('jefe', azar(frases.salvar)), seg = -1, toma = 0, pidio = false;
  await animar(t, k => { pinta(k); const q = Math.floor(k * t); if (q !== seg) { seg = q; audio.efecto('tic'); if (q === 3 || q === t - 2) plano(toma++ ? 'duo' : 'conductor', true); if (q >= t - 3) jefe.pose('reloj'); } if (!pidio && k * t > 4.5 && k * t < t - 3 && !hablando) { pidio = true; voz = opina('ayudanteSalvar'); } return salvando.van >= piden; });
  // lo que se ve en TikTok va unos segundos atrasado, y los corazones también tardan en volver: antes de decidir se espera a los que ya venían en camino
  if (salvando.van < piden && tarda > 0) {
    s.className = 'ver cuenta'; $('#mano').className = ''; s.querySelector('b').textContent = '¡CONTANDO CORAZONES!'; s.querySelector('i').textContent = '⏳'; plano('duo', true); jefe.pose('hablar'); jefe.mirar(-0.15, 0.1); let s0 = -1, antes = salvando.van, quietos = 0;
    await animar(tarda, k => { s.style.setProperty('--k', `${Math.min(100, salvando.van / piden * 100)}%`); s.querySelector('u').textContent = `${Math.min(piden, salvando.van)}/${piden} ❤️`; const q = Math.floor(k * tarda * 2); if (q !== s0) { s0 = q; audio.efecto('tic', 0.7); quietos = salvando.van === antes ? quietos + 1 : 0; antes = salvando.van; } return salvando.van >= piden || quietos >= 8; }); // si ya no llega ninguno, no se hace esperar a nadie
  }
  const bien = salvando.van >= piden; salvando = null; await voz; s.className = bien ? 'ver bien' : 'ver mal'; audio.efecto(bien ? 'tachan' : 'trombon'); publico(bien ? 'ovacion' : 'abucheo', 250); if (bien) { efectos.confeti(V(0, 5, 3)); c.expresion('risa'); u.gesto = 'festeja'; } $('#mano').className = ''; await esperar(700); s.className = ''; return bien;
}
const grandes = []; let mostrando = false;
async function anunciar(u, r, que) {
  grandes.push([u, r, que]); if (grandes.length > 6) grandes.shift(); if (mostrando) return; mostrando = true;
  while (grandes.length) { const [p, q, que] = grandes.shift(), g = $('#granRegalo'); ponerFoto(g.querySelector('.foto'), p); g.querySelector('i').textContent = que; g.querySelector('b').textContent = p.nombre; g.querySelector('span').textContent = `${p.usuario ? `@${p.usuario} · ` : ''}${q.icono} ${q.titulo}`; g.classList.add('ver'); await esperar(3200); g.classList.remove('ver'); await esperar(350); }
  mostrando = false;
}
/* Lectura de regalos: una voz clara los lee apenas nadie está hablando. Las rachas se suman ("5 rosas") */
const lecturas = [], VIP_DESDE = config.regalos.find(r => r.accion === 'vip')?.desdeMonedas ?? 100;
function leer(u, regalo, cantidad, monedas) {
  if (!config.leerRegalos) return null; const l = lecturas.find(x => x.id === u.id && x.regalo === regalo);
  if (l) { l.n += cantidad; l.listo = Date.now() + 900; l.pedida = false; return l; }
  const x = { id: u.id, nombre: u.nombre, regalo, n: cantidad, monedas, listo: Date.now() + (monedas < 50 ? 900 : 0) }; lecturas.push(x);
  if (lecturas.length > 4) { lecturas.splice(lecturas.indexOf([...lecturas].sort((a, b) => a.monedas * a.n - b.monedas * b.n)[0]), 1); } return x;
}
const textoRegalo = l => leerRegalo(l.nombre, l.regalo, l.n);
async function leeYa(l) { const i = lecturas.indexOf(l); if (i < 0) return; lecturas.splice(i, 1); await decir('locutor', textoRegalo(l)); }
setInterval(() => {
  const l = lecturas[0]; if (!l || Date.now() < l.listo) return;
  if (!l.pedida) { l.pedida = true; l.listo = Math.max(l.listo, Date.now() + 1100); audio.preparar('locutor', textoRegalo(l)); return; } // la voz se pide antes, para que no haya silencio
  if (!hablando && compas === null && !pausa && !salvando) leeYa(l);
}, 200);
function regalo(u, monedas, cantidad, nombre) {
  const r = reglaRegalo(monedas, config.regalos, nombre); if (!r) return;
  const top = tops[u.id] ||= { nombre: u.nombre, foto: u.foto, monedas: 0 }; top.monedas += monedas * cantidad; if (u.foto) top.foto = u.foto;
  const orden = Object.entries(tops); if (orden.length > 200) tops = Object.fromEntries(orden.sort((a, b) => b[1].monedas - a[1].monedas).slice(0, 100));
  // el regalo se muestra tal como lo llama TikTok y se lee en voz alta
  const nombreR = nombre && nombre !== r.texto ? nombreSeguro(nombre, config) : r.titulo, lee = leer(u, nombreR, cantidad, monedas); if (!['adelantar', 'primero'].includes(r.accion)) anunciar(u, r, `🎁 ${nombreR}${cantidad > 1 ? ` x${cantidad}` : ''}`);
  if (monedas >= VIP_DESDE) vips[u.id] = Date.now() + 12 * 3600e3;
  audio.efecto('caja'); if (monedas >= 50) { audio.efecto('corneta', 0.8, 0.35); publico('ovacion', 500); } else if (r.accion === 'primero') publico('asombro', 350); cambiarHumor(Math.min(35, 2 + monedas * cantidad * 0.6)); if (hablando !== 'jefe') { jefe.gesto(monedas >= 50 ? 'amor' : 'feliz', 2); emote(monedas >= 50 ? '😍' : r.icono); } perro.userData.sentir('feliz', reloj, 2.5); hace(...azar(monedas >= 50 ? [['corazon', 2.6], ['festeja', 2.8]] : [['beso', 2.6], ['corazon', 2], ['saluda', 1.6]])); const f = filas.get(r.texto); if (f) { hojea(f.dataset.hoja); f.classList.remove('pulso'); void f.offsetWidth; f.classList.add('pulso'); }
  if (r.accion === 'ayudante') { dorar(u.id); for (let i = 0; i < Math.min(cantidad, 6); i++) esperaAyudante.push(u); return; }
  if (ESCENAS[r.accion]) { // los regalos con escena propia salen en el orden en que llegaron, antes que todo lo demás
    if (u.id !== actual?.id && fila.indice(u.id) < 0) fila.entrar(u, ''); ordenar(); const i = situaciones.findIndex(s => !s.regalo); situaciones.splice(i < 0 ? situaciones.length : i, 0, { tipo: r.accion, u, regalo: true, lee }); return;
  }
  if (u.id === actual?.id) return void toast(`¡Gracias, ${u.nombre}! ${r.icono}`, u);
  fila.entrar(u, ''); ordenar(); agradecer(r.accion === 'primero' ? 'graciasPrimero' : r.puestos >= 5 ? 'graciasRosa5' : 'graciasRosa');
  const x = rebases.find(x => x.u.id === u.id) || { u, puestos: 0 }; if (!rebases.includes(x)) rebases.push(x); x.puestos += r.accion === 'primero' ? 1e4 : r.puestos * cantidad; Object.assign(x, { icono: r.icono, regalo: nombreR, lee, turbo: x.turbo || r.accion === 'primero' });
  if (fila.indice(u.id)) toast(`${u.nombre} ${x.turbo ? 'va al frente' : 'va a adelantar'} ${r.icono}`, u); else sinEscena(x);
}
/* Rebases: con una rosa, su carro sale a un lado, pasa al de adelante y se mete en su sitio, con los dos nombres en pantalla */
const rebases = [];
// con mucha cola o si no hay a quién pasar: avanza igual, solo con un aviso
function sinEscena(x) {
  const i = rebases.indexOf(x); if (i >= 0) rebases.splice(i, 1); const { u } = x, puesto = fila.indice(u.id); if (puesto < 0) return void toast(`¡Gracias, ${u.nombre}! ${x.icono}`, u);
  const n = fila.adelantar(u.id, x.puestos);
  ordenar(); const a = autos.get(u.id); if (a) { a.g.userData.saluda = 3; if (x.turbo && n) { a.turbo = 3; audio.efecto('turbo'); } a.g.userData.conductor.userData.expresion('risa'); efectos.chispas(a.g.position.clone().setY(3), ['#ff5c93', '#ffd23a', '#fff'], 16, 6); }
  toast(`${u.nombre} ${!n ? 'es el siguiente' : n === puesto ? 'pasa al frente' : `avanza ${n} ${n === 1 ? 'puesto' : 'puestos'}`} ${x.icono}`, u);
}
// los que esperan su rebase: se ven los más grandes, uno o dos según cuánta gente haya, y los demás avanzan sin escena
const hayRebase = () => rebases.length > 0 && !situaciones.some(s => s.regalo);
async function rebasar() {
  const ver = new Set([...rebases].sort((a, b) => b.puestos - a.puestos).slice(0, prisa() > 0.7 ? 1 : 2));
  for (const x of [...rebases]) if (!ver.has(x)) sinEscena(x); for (const x of ver) await rebase(x);
}
async function rebase(x) {
  const { u } = x, i = fila.indice(u.id), j = Math.max(0, i - x.puestos), n = i - j; if (i < 0 || !n || j + 1 >= VISIBLES) return sinEscena(x);
  rebases.splice(rebases.indexOf(x), 1); const otros = fila.personas.slice(j, i), yo = autos.get(u.id); if (yo) yo.g.position.set(X, 0, yo.z); // si recién llegaba, ya está en su sitio
  const c = $('#rebase'), [filaYo, filaOtro] = c.querySelectorAll('div.uno'), pinta = (d, p, puesto) => { ponerFoto(d.querySelector('.foto'), p); d.querySelector('em').textContent = `#${puesto}`; d.querySelector('b').textContent = p.nombre; };
  pinta(filaYo, u, i + 1); pinta(filaOtro, otros[0], j + 1); filaYo.querySelector('i').textContent = x.icono; filaOtro.querySelector('i').textContent = n > 1 ? `y ${n - 1} más` : ''; c.querySelector('header').textContent = x.turbo ? `${x.icono} ¡AL FRENTE!` : `${x.icono} ¡ADELANTA${n > 1 ? ` ${n} PUESTOS` : ''}!`;
  $('#ficha').classList.remove('ver'); c.className = 'ver'; if (x.lee) leeYa(x.lee); let pasados = 0;
  const pasa = a => { // justo cuando lo tiene al costado
    const q = a.g.userData; q.gesto = 'reclama'; q.brinca = 1; q.conductor.userData.expresion(azar(['sorpresa', 'enojado'])); setTimeout(() => { if (q.gesto === 'reclama') q.gesto = ''; q.conductor.userData.expresion('feliz'); }, 1500);
    if (pasados++ < 4) { efectos.emote(a.g.position.clone().add(V(0.6, 4.4, 0.5)), azar(['😱', '😤', '😲', '🤬']), 1.3); audio.efecto('bocina'); } if (a === autos.get(otros[0].id)) { c.className = 'ver ya'; filaYo.querySelector('em').textContent = `#${j + 1}`; filaOtro.querySelector('em').textContent = `#${j + 2}`; audio.efecto('pop'); }
  };
  const R = { g: yo?.g, pasa }, cambia = f => { for (const p of otros) { const o = autos.get(p.id); if (o) f(o); } }; if (yo) yo.rebasa = R; cambia(o => { o.cede = R; }); fila.adelantar(u.id, x.puestos); ordenar();
  const a = autos.get(u.id), g = R.g = a.g, q = g.userData, m = q.conductor.userData; a.rebasa = R; a.antes = g.position.z; a.salto = 0; a.etiqueta.visible = true; cambia(o => { o.etiqueta.visible = true; });
  try {
    // 1) toca la bocina y calienta motores
    const de = g.position.z, L = -1; plano([V(X + L * 2.7, 3.9, de + 5.9), V(X - 0.1, 3.3, de), -0.05], true); audio.efecto('bocina'); audio.efecto('motor', 0.9, 0.12); m.expresion('risa'); q.gesto = 'festeja'; q.brinca = 1;
    for (let k = 0; k < 3; k++) { for (const l of [-0.7, 0.7]) efectos.bocanada(g.position.clone().add(V(l, 0.45, -2.4)), { n: 2, radio: 0.7, vida: 0.5, colores: x.turbo ? ['#ffb52e', '#ff6a1f'] : ['#ff7ad0', '#ffd0f2'] }); await esperar(200); }
    // 2) sale a un lado, pasa y se mete
    q.gesto = ''; audio.efecto(x.turbo ? 'turbo' : 'barrido'); if (x.turbo) audio.efecto('barrido', 0.6); const s = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }; let polvo = 0;
    await animar(Math.min(2.5, 1.35 + n * 0.16), (k, dt) => {
      const px = g.position.x, pz = g.position.z; g.position.set(X + L * 3.25 * s(k / 0.26) * (1 - s((k - 0.76) / 0.24)), 0, de + (a.z - de) * s((k - 0.04) / 0.92)); g.rotation.y = suave(g.rotation.y, Math.max(-0.5, Math.min(0.5, Math.atan2(g.position.x - px, Math.max(0.05, g.position.z - pz)))), 12, dt);
      if ((polvo -= dt) < 0 && k < 0.85) { polvo = 0.05; for (const l of [-0.7, 0.7]) efectos.bocanada(g.position.clone().add(V(l, 0.5, -2.5)), { n: 1, radio: 0.6, vida: 0.5, colores: [x.turbo ? '#ff9a3a' : '#ff7ad0'] }); if (!x.turbo) efectos.chispas(g.position.clone().add(V(0, 1.6, -2)), ['#ff3d6e', '#ff8fb0', '#e0246a'], 1, 3, 0.26); }
      const z = de + (a.z - de) * s(k), w = s(k / 0.3); plano([V(X + L * 1.75, 6.9 + w * 0.5, z + 10.2), V(X + L * 1.1, 2.15, z - 0.6), -0.04 + k * 0.07, 54], true);
    });
    // 3) ya está adelante
    a.rebasa = null; g.position.set(X, 0, a.z); numerar(a); q.gesto = 'festeja'; q.brinca = 1; audio.efecto('frenazo', 0.5); audio.efecto('tachan', 0.8, 0.1); publico(n > 2 || x.turbo ? 'ovacion' : 'risa', 100); efectos.chispas(g.position.clone().setY(3.4), ['#ff5c93', '#ffd23a', '#fff'], 26, 7); golpe = 1.2;
    plano([V(X + L * 2.5, 4.0, a.z + 6.2), V(X - 0.1, 3.3, a.z), 0.04], false, 9); await esperar(950);
  } finally { a.rebasa = null; cambia(o => { if (o.cede) { o.cede = null; numerar(o); } }); q.gesto = ''; m.expresion('feliz'); c.className = ''; ordenar(); guardar(); plano('principal', true); }
}

/* ---------- finales para los rechazados ---------- */
const COMIDAS = { papa: '🍟', pizza: '🍕', dinero: '💵', plata: '💵', flor: '🌹', dona: '🍩', taco: '🌮', pollo: '🍗', helado: '🍦', gato: '🐱' };
const LAR = [V(1.1, 5.4, 13.4), V(0, 3.4, -1)];
function enDecorado(d, [pos, ver], corte = true) { plano([pos.clone().add(d.g.position), ver.clone().add(d.g.position)], corte, 1.4); }
const presos = [];
const RECHAZOS = {
  async animal(p, a, c) {
    plano('barrera', true); c.expresion('triste'); await esperar(250); a.libre = true; audio.efecto('magia'); efectos.magia(V(X, 1.6, Z + 0.4)); await esperar(170); quitar(a); autos.delete(p.id);
    const tipo = azar(ANIMALES); soltarAnimal(tipo, X, Z + 1.6, -13); publico('carcajadas', 450); await esperar(600); jefe.animo('risa'); jefe.pose('panza');
    await decir('jefe', azar(Math.random() < 0.65 ? frases.animal[tipo] : frases.animal.general)); hace('carcajada', 1.5);
  },
  async guante(p, a, c) {
    c.expresion('sorpresa'); a.g.userData.gesto = 'reclama'; jefe.pose('senalar'); jefe.animo('orgulloso'); const g = crearGuante(); g.position.set(X, 1.9, 13); g.scale.setScalar(1.25); escena.add(g); plano(PLANOS.principal[2], true); publico('asombro'); audio.efecto('resorte', 1, 0.7);
    await animar(0.7, k => { g.position.z = 15 - k * 1.5; }); await animar(0.2, k => { g.position.z = 13.5 - k * 10.6; });
    audio.efecto('golpe'); audio.efecto('bum'); publico('carcajadas', 500); efectos.temblor = 0.9; efectos.chispas(V(X, 2, 2.6), ['#ffffff', '#ffe94a', '#ff5a5a'], 40, 13); a.libre = true; a.retrato.visible = false;
    animar(0.9, k => { g.position.z = 2.9 + k * 14; }).then(() => { escena.remove(g); liberar(g); });
    let vy = 17; const vuelo = animar(2.2, (k, dt) => { vy -= 8 * dt; a.g.position.y += vy * dt; a.g.position.z -= dt * 34; a.g.position.x += dt * 1.2; a.g.rotation.x -= dt * 7; a.g.rotation.z += dt * 3; });
    jefe.animo('risa'); jefe.pose('panza'); hace('panza', 1); await decir('jefe', azar(frases.guante)); await vuelo; efectos.bocanada(a.g.position, { n: 5, radio: 2.5, vida: 0.7, colores: ['#ffffff', '#ffe94a'] });
  },
  async cerdo(p, a, c) {
    c.expresion('triste'); plano('conductor', true, 1); await esperar(500); audio.efecto('magia'); efectos.magia(a.g.position.clone().add(V(0, 3, 0.2))); await esperar(160);
    a.g.userData.conductor.visible = false; const cerdo = crearAnimal('cerdo'); cerdo.position.set(0, 1.0, -0.9); cerdo.scale.setScalar(1.15); a.g.userData.cuerpo.add(cerdo); a.retrato.visible = false; publico('carcajadas', 500); await esperar(500); audio.efecto('cerdo'); jefe.animo('risa'); jefe.pose('panza');
    await decir('jefe', azar(frases.cerdo)); plano('barrera', true); a.retrato.visible = true; audio.efecto('motor'); a.libre = true; let v = 2;
    await animar(1.4, (k, dt) => { v += dt * 14; a.g.rotation.y = -Math.min(1, k * 2) * 1.35; a.g.position.x -= Math.sin(-a.g.rotation.y) * v * dt; a.g.position.z += Math.cos(a.g.rotation.y) * v * dt * 0.35; cerdo.rotation.z = Math.sin(reloj * 14) * 0.1; });
  },
  async carcel(p, a, c) {
    const e = $('#escaner'); $('#ficha').classList.remove('ver'); a.retrato.visible = false; plano([V(X, 3.5, 6.2), V(X + 0.05, 3.15, -0.6)], true, 1); e.className = 'ver'; e.querySelector('em').textContent = 'ESCANEANDO…'; audio.efecto('escaner'); await esperar(1000);
    e.className = 'ver mal'; e.querySelector('em').textContent = 'CARA NO VÁLIDA'; audio.efecto('error'); audio.efecto('drama', 0.9, 0.15); publico('asombro', 200); c.expresion('sorpresa'); await decir('jefe', azar(frases.carcel)); e.className = '';
    const t = crearTrampilla(); t.position.set(X, 0.03, Z); escena.add(t); plano('altura', true, 1); plano([V(-1.2, 9, 10.5), V(X, 0.5, 0)], true, 1); a.libre = true; await esperar(350); audio.efecto('caida'); await animar(0.9, k => { a.g.position.y = -k * k * 8; a.g.rotation.x = k * 0.5; a.g.scale.setScalar(1 - k * 0.45); }); a.g.visible = false; escena.remove(t); liberar(t);
    const m = crearMuneco(p.id, { mujer: esMujer(p), piernas: true, ropa: '#ff7a1a', preso: true }), r = crearRetrato(p, `PRESO ${p.placa}`), n = presos.length; carcel.g.add(m); m.scale.setScalar(1.35); r.position.set(0, 3.75, 0); r.scale.multiplyScalar(0.66); m.add(r);
    presos.forEach((q, i) => { q.m.position.set([-4.7, 4.7, -2.6][i % 3], 1.32, -2.7 - (i > 1 ? 0.6 : 0)); q.r.scale.set(1.5, 1.86, 1); q.r.position.y = 3.2; }); presos.push({ m, r }); if (presos.length > 3) { const v = presos.shift(); carcel.g.remove(v.m); v.r.userData.soltar(); liberar(v.m); }
    m.position.set(0, 12, 0); m.userData.expresion('sorpresa'); carcel.reja.position.x = 14; jefe.grupo.position.copy(carcel.g.position).add(V(2.75, 0.1, 0.6)); jefe.mirar(-0.7); jefe.pose('cruzado'); enDecorado(carcel, [V(0.9, 5.2, 16), V(0.25, 3.5, -1)]);
    jefe.animo('orgulloso'); await animar(0.55, k => { m.position.y = 12 - k * k * 10.68; }); audio.efecto('sello'); efectos.temblor = 0.6; efectos.bocanada(carcel.g.position.clone().add(V(0, 0.4, 0.3)), { n: 12, radio: 1.3, vida: 0.8, colores: ['#d5d8df'] });
    await animar(0.5, k => { carcel.reja.position.x = 14 * (1 - k * k); }); audio.efecto('reja'); publico('risa', 500); efectos.temblor = 0.5; jefe.animo('risa'); m.userData.expresion('triste'); const llora = animar(2.6, () => { const b = m.userData.brazos; b[0].rotation.x = b[1].rotation.x = -1.7 + Math.sin(reloj * 9) * 0.35; m.userData.cabeza.rotation.z = Math.sin(reloj * 5) * 0.08; });
    await decir('jefe', azar(frases.carcelDentro)); await llora; jefe.grupo.position.copy(PUESTO); plano('principal', true);
  },
  async banos(p, a, c) {
    c.expresion('sorpresa'); plano('duo', true); jefe.pose('hablar'); jefe.animo('orgulloso'); await decir('jefe', azar(frases.banos)); a.retrato.visible = false; destello(); a.libre = true; a.g.visible = false;
    const m = crearMuneco(p.id, { mujer: esMujer(p), piernas: true }), r = crearRetrato(p, 'LIMPIABAÑOS'), z = crearCepillo(); banos.g.add(m); m.scale.setScalar(1.4); m.position.set(1.15, 1.36, 0.6); r.position.set(-1.75, 2.3, 0.2); r.scale.multiplyScalar(0.78); m.add(r); z.position.set(0, -1.0, 0.25); z.rotation.x = 0.5; m.userData.brazos[1].add(z);
    m.userData.expresion('triste'); enDecorado(banos, LAR); audio.efecto('disco'); audio.efecto('burbujas'); publico('carcajadas', 400); $('#ficha').classList.remove('ver'); let resto = 0;
    const frota = animar(3.6, (k, dt) => { m.userData.brazos[1].rotation.x = -1.1 + Math.sin(reloj * 13) * 0.45; m.userData.brazos[1].rotation.z = Math.sin(reloj * 7) * 0.3; m.rotation.y = Math.sin(reloj * 1.6) * 0.35; resto += dt; if (resto > 0.13) { resto = 0; burbuja(banos.g.position.clone().add(V((Math.random() - 0.5) * 9, 0.3, 1 + Math.random() * 3))); } });
    await decir('jefe', azar(frases.banosDentro)); m.userData.expresion('aburrido'); audio.efecto('burbujas'); await frota; banos.g.remove(m); r.userData.soltar(); liberar(m); plano('principal', true);
  },
};
const esferaB = new THREE.SphereGeometry(1, 18, 14);
function burbuja(pos) { const m = new THREE.Mesh(esferaB, new THREE.MeshStandardMaterial({ color: '#d9fbff', transparent: true, opacity: 0.5, roughness: 0.05, emissive: '#7fdcf0', emissiveIntensity: 0.25 })), s = 0.15 + Math.random() * 0.4, v = 1.5 + Math.random() * 1.6; m.position.copy(pos); efectos.agregar(m, 2.6, (k, dt) => { m.position.y += v * dt; m.position.x += Math.sin(reloj * 3 + s * 20) * dt * 0.5; m.scale.setScalar(k > 0.95 ? s * 1.4 : s); }); }

/* ---------- eventos del público ---------- */
async function lluvia(que) {
  const e = que || azar(['🍟', '🍕', '🍩', '💵', '🌹']); plano('principal', true); jefe.animo('sorpresa'); jefe.brinco(); jefe.pose('celebrar'); jefe.mirar(-0.2, -0.2); equipo('feliz', reloj, 7); setTimeout(() => jefe.animo('risa'), 1300); audio.efecto('tachan'); publico('ovacion', 300);
  for (const a of autos.values()) { a.g.userData.saluda = 6; a.g.userData.conductor.userData.expresion('risa'); }
  const cae = caen(e, 4.6); await decir('jefe', azar(frases.lluvia)); plano('altura', false, 1); await cae;
}
function caen(e, seg) {
  let resto = 0; return animar(seg, (k, dt) => { resto += dt; while (resto > 0.045 && k < 0.8) { resto -= 0.045; const s = crearEmoji(e, 0.9 + Math.random() * 0.7); s.position.set(-9 + Math.random() * 16, 13, -14 + Math.random() * 24); let vy = -4; efectos.agregar(s, 2.6, (q, d) => { vy -= 12 * d; s.position.y += vy * d; if (s.position.y < 0.5) { s.position.y = 0.5; vy *= -0.45; } s.material.rotation += d * 2; s.material.opacity = q > 0.8 ? (1 - q) * 5 : 1; }); } });
}
async function podio() {
  const t = Object.values(tops).sort((a, b) => b.monedas - a.monedas).slice(0, 3); if (!t.length) return; const d = $('#podio > div'); d.replaceChildren(...t.map((x, i) => { const s = document.createElement('section'), f = document.createElement('div'), b = document.createElement('b'), m = document.createElement('small'); f.className = 'foto'; ponerFoto(f, x); b.textContent = `${['🥇', '🥈', '🥉'][i]} ${x.nombre}`; m.textContent = `${x.monedas} 🪙`; s.append(f, b, m); return s; }));
  plano('principal'); jefe.pose('celebrar'); jefe.animo('amor'); $('#podio h2').textContent = '👑 LOS MÁS GENEROSOS'; $('#podio').classList.add('ver'); audio.efecto('tachan'); publico('ovacion', 250); efectos.confeti(V(0, 5, 3)); await decir('jefe', azar(frases.podio)); await esperar(1600); $('#podio').classList.remove('ver');
}

/* ---------- todos a bailar ---------- */
const COLORES = ['#ff9ad8', '#9ad0ff', '#ffe58a', '#b6ffb0', '#d3b0ff'];
// lo que baila el jefe en cada bloque de 4 pulsos (c = pulso)
const COREO = [() => 'baile', c => c % 2 ? 'discoB' : 'discoA', () => 'celebrar', c => c % 2 ? 'ladoB' : 'ladoA', () => 'puno', c => c % 4 < 2 ? 'discoA' : 'discoB', c => c % 2 ? 'ladoA' : 'ladoB', () => 'celebrar'];
// cada 4 pulsos cambia la cámara, y dentro de cada toma se mueve: gira, sube, se acerca o recorre la cola. "estrella": punto que también se enfoca (el león)
function tomasBaile(n, estrella) {
  const pareja = V(2.15, 3.5, 4), cola = Math.min(n, 5), cara = k => { const j = Math.min(1, Math.floor(k * 2)), i = 1 + (j + Math.floor(compas / 4)) % Math.max(1, cola), z = Z - i * PASO - hueco, l = j ? -1 : 1; return [V(X + l * 2.2, 3.5, z + 5.6 - (k * 2 % 1) * 0.8), V(X, 3.2, z), l * 0.05]; };
  const lista = [
    k => [V(0.4, 11.5 - 6.6 * k, 24.5 - 4.6 * k), V(0.8, 2.2 + k * 1.4, 0)],
    orbita(pareja, 10.4, 3.2, -0.55, 0.42),
    n > 1 ? k => [V(X - 3.1, 4.5, Z - hueco - cola * PASO + 7 + k * (cola - 0.4) * PASO), V(X + 0.2, 3.5, Z - hueco - cola * PASO - 3 + k * (cola - 0.4) * PASO), 0.04] : orbita(V(0.9, 2.9, 4.4), 7.4, 2.4, -0.6, 0.5),
    k => [V(2.6 + k * 1.4, 2.2, 12.9 - 2.4 * k), V(3.35, 3.8, 3.5), 0.07 - k * 0.14],
    n ? cara : orbita(pareja, 9.8, 4.6, 0.5, -0.45),
    orbita(V(0.9, 2.95, 4.4), 7.2, 2.3, 0.6, -0.55),
    k => [V(-4.6 + k * 1.2, 7.6 - k * 1.2, 5.6), V(-0.4, 2.6, -9), -0.05],
    k => [V(0.9, 4.9, 22 - 3.2 * k), V(0.85, 3.7, 0)],
  ];
  if (estrella) { lista[2] = orbita(estrella, 14, 3.2, -0.8, -0.15); lista[4] = k => [V(X + 1.8 - k * 2.4, 8.8, 9.2 - k * 1.6), V(X, 8.2, -2.4), 0.05]; lista[6] = orbita(estrella, 16, 8.5, -0.9, 0); }
  return lista;
}
async function bailen(anuncio = frases.baile, estrella = null) {
  $('#ficha').classList.remove('ver'); ciudad.cielo('fiesta'); ciudad.letrero('¡A BAILAR!', '#ff9ae0'); await audio.musica('baile', true); const { bpm, pulsos, golpes, desfase } = audio.baile; let golpeN = 0, corchea = -1, toma = -1; destello(); cartel('baile', '¡A BAILAR!', '¡Todos de pie!');
  const inicio = reloj; etiquetas = true; ordenar(); jefe.animo('risa'); jefe.mirar(0); perro.userData.sentir('feliz', reloj, 16); const n = Math.min(VISIBLES, fila.personas.length), dir = anuncio && decir('jefe', azar(anuncio)), tomas = tomasBaile(n, estrella), cuerpo = jefe.grupo, ultimo = Math.floor(pulsos / 4) - 1;
  await animar(pulsos * 60 / bpm + 3, () => {
    compas = Math.max(0, audio.pulso() ?? (reloj - inicio) * bpm / 60); if (compas >= pulsos) return true; jefe.compas = ciudad.fiesta.pulso = compas;
    const c = Math.floor(compas * 2), p = c >> 1, q = p >> 2, b = q >= ultimo ? 7 : q % 7, k = (compas - q * 4) / 4; jefe.pose(COREO[b](p));
    // el jefe se pasea y, a mitad del baile y al final, da una vuelta entera
    const giro = b === 3 || b === 7 ? Math.min(1, Math.max(0, (k - 0.5) * 2.4)) : 0; cuerpo.position.x = PUESTO.x + Math.sin(compas * Math.PI / 2) * 0.3; cuerpo.rotation.y = giro * giro * (3 - 2 * giro) * Math.PI * 2;
    if (c !== corchea) { corchea = c; if (!golpes && PATRON.has(c % 16)) { salta(gritos[c % 3]); brinco = 1; } if (c % 2 === 0) { sol.color.set(COLORES[p % COLORES.length]); golpe = 1; zoom.lado = p % 2 ? -0.028 : 0.028; } }
    if (golpes) { const s = compas * 60 / bpm + desfase; let hay = false; while (golpeN < golpes.length && golpes[golpeN] <= s) { golpeN++; hay = true; } if (hay) { salta(gritos[golpeN % 3]); golpe = 1.9; brinco = 1; } }
    const [pos, ver, ladeo] = tomas[b](k); plano([pos, ver, ladeo], true);
    if (q !== toma) { toma = q; if (q === 1) $('#cartel').className = ''; efectos.confeti(pos.clone().lerp(ver, 0.62).setY(ver.y + 1.8)); }
  }).finally(() => { compas = null; jefe.compas = ciudad.fiesta.pulso = null; zoom.lado = 0; cuerpo.position.copy(PUESTO); cuerpo.rotation.y = 0; });
  $('#cartel').className = ''; for (const a of autos.values()) a.g.userData.conductor.userData.expresion('feliz'); ambiente(); ordenar(); plano('principal', true); publico('ovacion'); jefe.animo('feliz'); jefe.pose('panza'); await dir;
}
let golpe = 0; // zoom corto con cada pulso

/* ---------- director: decide qué escena toca ---------- */
async function atender(p) {
  actual = p; dicho = null; ordenar(); huss(); const a = autos.get(p.id), motivo = p.motivo || 'Vengo con un regalo', oro = esVip(p.id), gracias1 = poder && poder.u.id !== p.id && Math.random() < 0.7 ? `¡Gracias, ${nombreHablado(poder.u.nombre) || 'jefe'}!` : ''; a.etiqueta.visible = false; const retrato = crearRetrato(p); retrato.position.set(0, 6.1, -0.7); retrato.visible = false; a.g.add(retrato); a.retrato = retrato; const [vozP, vozU] = vocesDe(p), tema = temaDe(motivo, frases), [cara, dibujo] = tema?.reaccion?.split(' ') || ['duda', '🤔'], triste = cara === 'triste';
  plano(azar(['principal', 'cercana', 'barrera']), Math.random() < 0.35); jefe.mirar(-0.55, 0.05); jefe.pose(azar(['taza', 'reloj', 'cruzado', 'quieto'])); jefe.animo(azar(['serio', 'aburrido', 'duda'])); ciudad.letrero(oro ? '★ PASA UN VIP ★' : 'SIGUIENTE', oro ? '#ffd23f' : '#5fe9ff'); if (gracias1) audio.preparar(vozU, gracias1);
  const f = $('#ficha'), s = $('#sello'); s.className = ''; f.classList.remove('libre'); f.classList.toggle('vip', oro); f.querySelector('header span').textContent = oro ? '⭐ PASAPORTE VIP' : 'PASAPORTE'; ponerFoto(f.querySelector('.foto'), p); f.querySelector('header em').textContent = `N.º ${p.placa}`; f.querySelector('.datos b').textContent = arroba(p); const dm = f.querySelector('.datos span'); dm.textContent = `« ${motivo} »`; dm.className = motivo.length > 55 ? 'largo' : '';
  // suena el HUS y el carrito avanza; mientras llega, Pipo lo llama o le hace señas
  // un VIP entra por la alfombra roja
  if (oro) { const roja = crearAlfombra(3.1, 17); roja.position.set(X, 0, 13); roja.scale.z = 0.01; ponerTemporal(roja, () => roja.userData.soltar()); a.alfombra = roja; animar(0.8, k => { roja.scale.z = Math.max(0.01, k * k * (3 - 2 * k)); }); audio.efecto('fanfarria', 0.8, 0.5); publico('ovacion', 700); hace('firme', 2); efectos.confeti(V(X + 2.4, 5, 2)); }
  if (!oro && adorno(config.probabilidadAyudante)) { await esperar(700); await opina('ayudanteLlama'); plano('principal', true); } else if (adorno(0.4)) correPipo(0.2, 2.9, azar(['saluda', 'pase']), 0.8); else hace(...azar([['silbato', 1.1], ['pase', 1.3], ['saluda', 1.1]]));
  for (let i = 0; i < 60 && a.g.position.z < Z - 0.5; i++) await esperar(60);
  audio.efecto('frenazo', 0.55); a.g.userData.brinca = 1; for (const l of [-0.75, 0.75]) efectos.bocanada(a.g.position.clone().add(V(l, 0.25, 1.6)), { n: 3, radio: 0.5, vida: 0.5 }); // frena en la raya
  f.classList.add('ver'); const u = a.g.userData, c = u.conductor.userData; u.gesto = 'pasaporte'; c.expresion('habla'); audio.efecto('papel');
  await respiro(480); u.gesto = ''; u.saluda = 1.2; jefe.pose('leer'); jefe.animo('serio'); plano('conductor', true); cam.vel = 1; retrato.visible = false; // la cámara va siempre con quien habla
  // todos escuchan a quien habla; si se alarga, la cámara muestra al oficial oyendo
  if (motivo.length > 45) setTimeout(() => { if (actual === p && hablando?.startsWith('espectador')) plano('duo', true); }, 2200);
  if (config.leerMotivoEnVoz) await decir(vozU, motivo, 'motivo'); else { const q = $('#subtitulo'); q.className = 'ver motivo'; q.querySelector('em').textContent = ''; q.querySelector('p').textContent = `« ${motivo} »`; await esperar(2200); q.className = ''; }
  // cuando termina, reaccionan los dos a la vez: se asustan, se enamoran, se les cae la baba...
  plano('duo', true); jefe.gesto(cara, 1.5); hace(...({ sorpresa: ['susto', 1], risa: ['panza', 1], amor: ['corazon', 1.1], triste: ['llora', 1.2], enojado: ['uy', 1], asco: ['uy', 1], feliz: ['festeja', 0.95] }[cara] || ['piensa', 1])); if (cara === 'sorpresa') jefe.brinco(0.8); emote(dibujo, 1.3); audio.efecto(cara === 'duda' ? 'resorte' : 'pop', 0.7); publico({ sorpresa: 'asombro', enojado: 'asombro', amor: 'ternura', triste: 'ternura' }[cara] || 'risa', 120); await esperar(750);
  if (hayRebase()) { await rebasar(); f.classList.add('ver'); plano('duo', true); await esperar(250); } // antes del veredicto, se ve quién acaba de adelantar
  const forzado = forzados.shift(), manda = !forzado && !oro && !(libres > 0) && poder?.n > 0 && poder.u.id !== p.id ? await decidir(p, u, c) : undefined, ordena = typeof manda === 'boolean'; let si = ordena ? manda : !forzado && (oro || libres > 0 || siempreAprueba(motivo, frases) || siempreApruebaFrase(p.elegida?.si, frases) || Math.random() < probabilidad(config.probabilidadAprobar, humor, modo)); c.expresion('sorpresa'); let votada = false; if (libres > 0 && !forzado && !oro) libres--; if (!ordena && (pedirSalvar || (!si && !forzado && META && adorno(config.probabilidadSalvar)))) { pedirSalvar = false; votada = true; f.classList.remove('ver'); si = await votar(p, u, c); f.classList.add('ver'); u.gesto = ''; }
  if (manda === null) { plano('jefeCerca', true); jefe.animo('aburrido'); jefe.pose('reloj'); await decir('jefe', azar(frases.jefeMayorPiensa)); }
  if (!votada && manda === undefined && !oro && adorno(0.25)) { plano('jefe', true); jefe.animo('duda'); jefe.pose('lupa'); jefe.mirar(-0.25, 0.12); audio.efecto('redoble'); await esperar(900); } // suspenso
  const listo = !si && config.gafasDelJefe && Math.random() < 0.3;
  plano(azar(['jefe', 'jefe', 'jefeBajo']), true); jefe.pose(si ? 'hablar' : 'dedo'); jefe.mirar(-0.15); jefe.gesto('', 0); jefe.animo(triste ? 'triste' : si ? azar(['feliz', 'orgulloso', ['amor', 'risa'].includes(cara) ? cara : 'feliz']) : listo ? 'orgulloso' : 'enojado'); retrato.visible = false; await esperar(120);
  let final = si ? 'pasa' : forzado || elegirFinal(motivo, frases); if (!si && !forzado && ['carcel', 'banos'].includes(final) && Math.random() < prisa() * 0.6) final = azar(['guante', 'animal']); // con mucha cola, un final corto
  await decir('jefe', ordena ? azar(si ? frases.jefeMayorSi : frases.jefeMayorNo) : votada ? azar(si ? frases.salvado : frases.noSalvado) : si && oro && !(a.g.userData.visto = visto.has(p.id)) ? azar(frases.vip) : p.elegida?.[si ? 'si' : 'no'] || fraseVeredicto(motivo, si, frases)); if (listo) { jefe.gafas = true; jefe.pose('cruzado'); audio.efecto('corneta', 0.7); await esperar(600); } else if (!votada) audio.efecto('platillo', 0.8);
  jefe.pose('selloArriba'); if (!si && !listo) { jefe.animo('furioso'); echarHumo(); perro.userData.sentir('ladra', reloj, 1); grito(); } await esperar(340); jefe.pose('selloAbajo'); audio.efecto('mazo'); await esperar(110);
  s.textContent = si ? 'APROBADO' : 'RECHAZADO'; s.className = `ver ${si ? 'si' : 'no'}`; audio.efecto('sello'); audio.efecto('bum', 0.8); efectos.temblor = si ? 0.2 : 0.4; audio.efecto(si ? 'tachan' : 'trombon', 0.8, 0.15); publico(si ? 'ovacion' : Math.random() < 0.6 ? 'risa' : 'abucheo', 300); cuenta[si ? 'si' : 'no']++; hace(...(si ? ['festeja', 0.95] : azar([['uy', 1], ['llora', 1.1], ['panza', 1], ['burla', 1]]))); cambiarHumor(si ? -1 : -7); pintarCuenta(); ciudad.letrero(si ? '¡BIENVENIDO!' : 'RECHAZADO', si ? '#5cf08a' : '#ff4a3a'); if (!si) ciudad.alarma(2.5); if (!si && !listo && Math.random() < 0.5) { await esperar(200); plano('duo', true); } await respiro(800); jefe.gafas = false;
  plano('conductor', true); // ahora habla la persona: se le ve la cara y los demás escuchan
  jefe.mirar(-0.6); jefe.pose(si ? (triste ? 'hablar' : azar(['senalar', 'celebrar'])) : 'cruzado'); jefe.animo(triste ? 'triste' : si ? 'feliz' : 'risa'); c.expresion(si ? 'habla' : azar(['triste', 'enojado', 'sorpresa'])); u.gesto = si ? (triste ? '' : 'festeja') : azar(['reclama', 'llora']); if (oro) visto.add(p.id); const reaccion = si && gracias1 ? decir(vozU, gracias1, 'persona') : decir(vozP, azar(si ? frases.personaSi : frases.personaNo), 'persona'); if (!si) await reaccion;
  if (si) {
    c.expresion(triste ? 'feliz' : 'risa'); ciudad.barrera.abierta = 1; audio.efecto('aprobado'); if (!triste) { jefe.pose('baile'); { const [dib, ...of] = azar(frases.oficios).split(' '); franja(`${dib} ${p.nombre} entró a trabajar de ${of.join(' ').toLowerCase()}`, 'vecino', 5); } efectos.confeti(V(X, 3, 3)); perro.userData.sentir('feliz', reloj, 2); } await esperar(850); plano('principal', true); hace('pase', 1.5); audio.efecto('motor'); a.libre = true; retrato.visible = true;
    let v = 2; await animar(1.7, (k, dt) => { v += dt * 14; a.g.position.z += v * dt; a.g.position.x -= dt * k * 3.4; a.g.rotation.y = -k * 0.22; u.ruedas.forEach(r => { r.rotation.x += v * dt * 2; }); });
    ciudad.barrera.abierta = 0; await reaccion;
    const llueve = Object.entries(COMIDAS).find(([k]) => limpiar(motivo).includes(k)); if (/lluev|lluvia/.test(limpiar(motivo))) situaciones.push({ tipo: 'lluvia', que: llueve?.[1] });
  } else { plano('principal', true); await RECHAZOS[final](p, a, c); if (adorno(0.25)) { plano(azar(['jefe', 'jefeBajo']), true); jefe.mirar(-0.1); jefe.animo('risa'); jefe.pose('panza'); emote('😂', 1.3); await decir('jefe', azar(frases.risa)); plano('principal', true); } }
  if (a.g.parent) quitar(a); if (autos.get(p.id) === a) autos.delete(p.id); if (a.alfombra) quitarTemporal(a.alfombra);
  if (adorno(config.probabilidadAyudante * 0.7)) { jefe.pose('cruzado'); jefe.animo(si ? 'orgulloso' : 'duda'); await opina(si ? 'ayudanteSi' : 'ayudanteNo'); plano('principal', true); }
  actual = null; f.classList.remove('ver'); letreroBase(); ordenar(); guardar();
}
async function destruir(u) {
  ciudad.cielo('rojo'); sol.color.set('#ff8a4a'); audio.musica('tension'); ciudad.letrero('¡PELIGRO!', '#ff4a3a'); ciudad.alarma(8); audio.efecto('alarma'); jefe.pose('cachetes'); jefe.animo('sorpresa'); jefe.brinco(); perro.userData.sentir('ladra', reloj, 5); hace('panico', 5); jefe.mirar(-0.5, -0.35); for (const a of autos.values()) a.g.userData.conductor.userData.expresion('sorpresa');
  const met = crearMeteorito(), desde = V(-9, 46, -70), hasta = V(X, 1.5, -10); met.position.copy(desde); escena.add(met); plano([V(-1.6, 3.4, 13.2), V(-0.9, 7.0, -14), 0.05], true, 1); const cae = animar(3, (k, dt) => { const q = k * k; met.position.lerpVectors(desde, hasta, q); met.rotation.x += dt * 3; met.rotation.y += dt * 2; efectos.temblor = Math.max(efectos.temblor, k * 0.25); if (Math.random() < 0.7) efectos.bocanada(met.position.clone().add(V(0, 2, -1)), { n: 1, radio: 2.4, vida: 0.7, colores: [Math.random() < 0.5 ? '#ff8a1f' : '#ffd23a'] }); });
  audio.efecto('drama'); publico('asombro', 600); await decir('jefe', azar(frases.meteoritoLlega)); await cae; escena.remove(met); destello(); audio.efecto('explosion'); audio.efecto('bum'); publico('carcajadas', 1500); efectos.fuego(hasta); efectos.temblor = 1.6; hace('viento', 1.6); setTimeout(() => hace('llora', 2.6), 1650); const crater = crearCrater(); crater.position.set(X, 0.05, -9); escena.add(crater);
  const fuera = [...autos.entries()].filter(([id]) => id !== u?.id && id !== actual?.id).sort((a, b) => b[1].z - a[1].z);
  fila.vaciar(u?.id); fuera.forEach(([, a]) => { a.libre = true; });
  for (const [id, a] of fuera) {
    autos.delete(id); efectos.fuego(a.g.position.clone().setY(1.3)); audio.efecto('explosion'); a.etiqueta.visible = false; const vx = (Math.random() - 0.5) * 10; let vy = 11 + Math.random() * 6; const g = a.g; g.userData.conductor.userData.expresion('sorpresa');
    animar(2.4, (k, dt) => { vy -= 15 * dt; g.position.y = Math.max(0, g.position.y + vy * dt); g.position.x += vx * dt; g.rotation.x += dt * 4; g.rotation.z += vx * dt * 0.3; }).then(() => { efectos.bocanada(g.position, { n: 5, radio: 0.9, vida: 0.6 }); quitar(a); });
    await esperar(110);
  }
  await esperar(1700); ambiente(); jefe.mirar(-0.4); jefe.pose(azar(['encoger', 'panza'])); jefe.animo('risa'); plano('principal', true); await decir('jefe', azar(frases.destruir)); escena.remove(crater); crater.material.map.dispose(); crater.material.dispose(); ordenar(); guardar(); plano('principal');
}
/* ---------- regalos gigantes ---------- */
function cartel(clase, titulo, texto) { const c = $('#cartel'); c.className = `ver ${clase}`; c.querySelector('b').textContent = titulo; c.querySelector('span').textContent = texto; }
// tarjeta de arriba con la foto, el puesto, el nombre y a qué viene
function tarjeta(p, puesto, texto) { const t = $('#turno'); ponerFoto(t.querySelector('.foto'), p); t.querySelector('i').textContent = puesto; t.querySelector('b').textContent = p.nombre; t.querySelector('span').textContent = texto; salta(t, 'ver'); }
// quien regaló queda primero (y es VIP: nunca lo rechazan)
function honores(u) { fila.entrar(u, ''); fila.primero(u.id); ordenar(); dorar(u.id); }
// objetos que solo viven durante una escena: si algo falla a la mitad, igual se quitan
const temporales = new Map();
function ponerTemporal(g, soltar = () => {}) { escena.add(g); temporales.set(g, soltar); return g; }
function quitarTemporal(g) { if (!temporales.has(g)) return; temporales.get(g)(); temporales.delete(g); escena.remove(g); liberar(g); }
const orbita = (c, radio, alto, de, a, giro = 0) => k => { const w = de + (a - de) * k; return [V(c.x + Math.sin(w) * radio, alto, c.z + Math.cos(w) * radio), c, giro]; };

// Estas personas entran juntas a la ciudad: cada una recibe su sello al pasar por la ventanilla. Quienes llamen a esto ya las sacaron de la fila
async function desfilar(todos, TOMAS, primero = '#1') {
  const van = todos.map(p => ({ p, a: autos.get(p.id) })).filter(x => x.a); for (const { p, a } of van) { a.libre = true; autos.delete(p.id); a.etiqueta.visible = true; a.g.userData.gesto = 'festeja'; a.g.userData.conductor.userData.expresion('risa'); }
  let v = 0, sellados = 0, toma = -1; ciudad.barrera.abierta = 1; audio.efecto('motor');
  await animar(20, (k, dt) => {
    v = Math.min(8.6, v + dt * 9); // a este paso se alcanza a leer el nombre de cada uno
    let quedan = 0;
    van.forEach((x, i) => {
      if (x.fin) return; quedan++; const g = x.a.g, w = g.userData, z = g.position.z += v * dt; g.position.x = suave(g.position.x, z > 5 ? X - 1.5 : X, 2.5, dt); w.ruedas.forEach(r => { r.rotation.x += v * dt * 2; }); w.cuerpo.position.y = Math.abs(Math.sin(reloj * 9 + i)) * 0.17; w.cuerpo.rotation.z = Math.sin(reloj * 9 + i) * 0.06; animarConductor(w, reloj, dt);
      if (!x.paso && z > 0) { x.paso = true; sellados++; cuenta.si++; pintarCuenta(); tarjeta(x.p, i ? `#${i + 1}` : primero, '✅ ¡PASA GRATIS!'); audio.efecto('sello'); jefe.pose(sellados % 2 ? 'selloAbajo' : 'selloArriba'); golpe = 0.8; if (sellados % 3 === 1) efectos.confeti(V(X + 2, 5, 1)); else efectos.chispas(V(X, 3.6, 1), ['#5cf08a', '#ffd23a', '#fff'], 10, 6); const q = i === van.length - 1 ? 0 : Math.floor((sellados - 1) / 3) % TOMAS.length; if (q !== toma) { toma = q; plano(TOMAS[q], true, 1); } }
      if (z > (i === van.length - 1 ? 12 : 24)) { x.fin = true; quitar(x.a); }
    });
    return van.at(-1)?.fin || !quedan;
  });
  for (const x of van) if (!x.fin) quitar(x.a);
  $('#turno').className = ''; cuenta.si += todos.length - van.length; pintarCuenta(); ciudad.barrera.abierta = 0;
}
const TOMAS_DESFILE = [[V(-5.2, 3.4, 13), V(-0.9, 2.7, -2)], [V(-4.7, 4.2, 5.6), V(-1.2, 2.9, -5)], [V(2.2, 7.4, 15.5), V(-0.8, 2.4, -3)], [V(-1.0, 2.0, 16.5), V(-0.6, 3.2, 0)]];
function extenderAlfombra() { const roja = crearAlfombra(3.1, 46); roja.position.set(X, 0, 13); roja.scale.z = 0.01; ponerTemporal(roja, () => roja.userData.soltar()); animar(1.3, k => { roja.scale.z = Math.max(0.01, k * k * (3 - 2 * k)); }); return roja; }

// CARAVANA: alfombra roja, barrera arriba y toda la cola entra a la ciudad de una sola vez. Con "orden" la pidió el rey: no reparte poder
async function caravana(u, orden) {
  $('#ficha').classList.remove('ver'); if (!orden) { fila.entrar(u, ''); fila.primero(u.id); } ordenar(); const todos = [...fila.personas], n = todos.length;
  ciudad.cielo('fiesta'); sol.color.set('#ffe9b0'); audio.musica('fiesta'); ciudad.letrero('¡PASAN TODOS!', '#5cf08a'); destello(); audio.efecto('fanfarria'); publico('ovacion', 250); cartel('premio', '🎊 ¡PASAN TODOS!', `Invita ${u.nombre}`);
  jefe.animo('sorpresa'); jefe.brinco(); jefe.pose('celebrar'); equipo('feliz', reloj, 9); for (const x of [-4.5, 0, 4.5]) efectos.confeti(V(x, 5, 3));
  const roja = extenderAlfombra(); vuela([V(-4.9, 9.5, 17), V(-0.6, 0.5, 2)], [V(-5.2, 3.4, 13), V(-0.9, 2.7, -2)], 2.3);
  const voz = decir('jefe', azar(frases.caravana)); await esperar(2300); $('#cartel').className = ''; jefe.animo('risa');
  fila.vaciar(); const sale = desfilar(todos, TOMAS_DESFILE, orden ? '#1' : '👑 INVITA'); hueco = 40; await sale; // los que lleguen mientras tanto esperan lejos
  if (n < 5) { libres += 5; toast('🎊 ¡Los próximos 5 también pasan gratis!'); } await voz;
  plano('duo', true); jefe.mirar(-0.3); jefe.animo('orgulloso'); jefe.pose('encoger'); publico('ovacion', 200); await decir('jefe', azar(frases.caravanaFin)); quitarTemporal(roja); hueco = 0; ambiente(); ordenar(); guardar(); plano('principal', true);
  if (!orden) await darPoder(u, 0);
}

// PASAPORTE VIP: su auto se vuelve de oro, pasa primero y no lo rechazan en todo el live
const visto = new Set(); // VIP que ya pasaron una vez: la frase especial es solo para la primera
function dorar(id) {
  const a = autos.get(id); if (!a || a.oro || a.libre || actual?.id === id) return; const { x, z } = a.g.position; quitar(a); autos.delete(id); ordenar(); const b = autos.get(id); if (b) { b.g.position.set(x, 0, z); b.salto = a.salto; efectos.magia(b.g.position.clone().setY(2)); }
}
async function vip(u) {
  $('#ficha').classList.remove('ver'); honores(u); ordenar(); let a = autos.get(u.id); ciudad.letrero('★ VIP ★', '#ffd23f'); jefe.mirar(-0.6); jefe.animo('sorpresa'); jefe.pose('cachetes'); hace('firme', 4); const donde = () => V(X, 3.1, (autos.get(u.id)?.g.position.z ?? -5.7) + 0.4);
  plano([V(X - 3.3, 4.6, 0.6), V(X, 3, -7)], true, 1.4); audio.efecto('galaxia'); for (let i = 0; i < 30 && a && Math.abs(a.g.position.z - a.z) > 0.6; i++) await esperar(60);
  destello(); audio.efecto('magia'); audio.efecto('fanfarria', 1, 0.1); if (a && !a.oro) dorar(u.id); a = autos.get(u.id); cartel('oro', `⭐ ${u.nombre}`, 'Auto de oro · Nadie lo rechaza hoy'); publico('ovacion', 200); if (a) { a.g.userData.gesto = 'festeja'; a.g.userData.conductor.userData.expresion('risa'); }
  const brilla = setInterval(() => efectos.chispas(donde().add(V(Math.random() * 3 - 1.5, Math.random(), 1)), ['#ffd23a', '#fff6b0', '#fff'], 7, 4, 0.13), 170), gira = animar(3.4, k => { plano(orbita(donde(), 6.6, 4.5, -0.85, 0.5, 0.03)(k * k * (3 - 2 * k)), true); });
  const voz = decir('ayudante', azar(frases.pipoVip)); await gira; await voz; clearInterval(brilla); $('#cartel').className = ''; if (a) a.g.userData.gesto = ''; letreroBase(); plano('principal', true);
}

// HELICÓPTERO: llega volando entre billetes, aterriza en la ventanilla e invita a tres personas
async function helicoptero(u) {
  const g = crearHelicoptero(u, esMujer(u)), d = g.userData, techo = V(X + 0.2, 11, -2), suelo = V(X, 0.05, -0.1); g.scale.setScalar(1.22); g.position.set(-20, 30, -64); ponerTemporal(g, d.soltar); const vive = animar(60, (k, dt) => { d.actualizar(dt, reloj); return !temporales.has(g); });
  $('#ficha').classList.remove('ver'); esconderPoder(true); hueco = 11; ordenar(); ciudad.cielo('fiesta'); sol.color.set('#ffe9b0'); audio.musica('fiesta'); ciudad.letrero('¡MIREN ARRIBA!', '#ffd23f'); audio.efecto('helice', 0.7); jefe.mirar(-0.5, -0.4); jefe.animo('sorpresa'); jefe.pose('cachetes'); hace('susto', 1.3); perro.userData.sentir('ladra', reloj, 4);
  plano([V(-2.2, 2.4, 13.4), V(-0.9, 10.4, -10), 0.04], true, 1); const p = g.position, voz = decir('jefe', frases.helicoptero[0]);
  await animar(2.7, k => { const e = 1 - (1 - k) ** 2; p.set(-20 + (techo.x + 20) * e, 30 + (techo.y - 30) * e, -64 + (techo.z + 64) * e); g.rotation.set(0.22 * (1 - e), (1 - e) * -0.35, (1 - e) * 0.3); }); await voz;
  // baja levantando polvo y billetes
  audio.efecto('helice'); caen('💵', 6.5); hace('viento', 1.6); const dice = opinaSola('pipoHelicoptero', 'ayudante'); plano([V(-5.0, 4.4, 12.6), V(X + 0.2, 4.4, -0.4), -0.04], true, 1.2); let polvo = 0;
  await animar(2.3, (k, dt) => { const e = k * k * (3 - 2 * k); p.lerpVectors(techo, suelo, e); g.rotation.z = Math.sin(reloj * 3) * 0.03 * (1 - k); efectos.temblor = Math.max(efectos.temblor, k * 0.12); polvo += dt; if (k > 0.35 && polvo > 0.09) { polvo = 0; const w = Math.random() * 6.3; efectos.bocanada(V(X + Math.cos(w) * 2.6, 0.3, Math.sin(w) * 2.6), { n: 2, radio: 0.9, vida: 0.6, colores: ['#efe3cf'] }); } });
  audio.efecto('bum', 0.7); efectos.temblor = 0.5; destello(); audio.efecto('fanfarria'); publico('ovacion', 200); cartel('oro', `🚁 ${u.nombre}`, 'Llegó con billetes para todos'); for (const x of [-4.5, 3]) efectos.confeti(V(x, 6, 3)); jefe.animo('amor'); jefe.pose('celebrar');
  const vuelta = animar(4.6, k => { if (k > 0.45) $('#cartel').className = ''; plano(orbita(V(X, 3.7, 0.2), 13.2 - k * 2.6, 5.6 - k * 1.0, -0.62, 0.3, 0.02)(k * k * (3 - 2 * k)), true); }); audio.efecto('helice', 0.5); await dice; const invita = decir('jefe', frases.helicoptero.at(-1)); caen('💵', 4); await vuelta; await invita;
  // despega y, por debajo, pasan los tres primeros
  audio.efecto('helice'); plano([V(-5.2, 3.6, 13), V(-0.7, 5.2, -2)], true, 1.2); const arriba = V(X + 2.4, 10.4, -5); animar(1.7, k => { p.lerpVectors(suelo, arriba, k * k * (3 - 2 * k)); }); await esperar(700); hueco = 0; ordenar(); ciudad.letrero('¡PASAN TRES!', '#5cf08a');
  const tres = fila.personas.filter(q => q.id !== u.id).slice(0, 3), resto = fila.personas.filter(q => !tres.includes(q)); if (tres.length) { fila.personas = tres; ordenar(); await esperar(600); fila.personas = resto; const sale = desfilar(tres, [TOMAS_DESFILE[0], TOMAS_DESFILE[2]]); hueco = 24; await sale; }
  if (tres.length < 3) { libres += 3 - tres.length; toast(`${3 - tres.length === 1 ? '¡El próximo pasa' : `¡Los próximos ${3 - tres.length} pasan`} gratis!`, u); }
  hueco = 0; honores(u); ordenar(); plano([V(0.2, 3.2, 14), V(0.4, 8.4, -4), 0.03], true, 1); audio.efecto('helice', 0.6); await animar(1.8, k => { const e = k * k; p.set(arriba.x + 16 * e, arriba.y + 14 * e, arriba.z - 30 * e); g.rotation.z = -0.3 * k; });
  quitarTemporal(g); esconderPoder(false); ambiente(); guardar(); plano('principal', true); await vive;
}

// BUS: quien comparte el live trae turistas
async function bus(u) {
  const g = crearBus(u), d = g.userData, fin = V(-19, 0, 8.7); g.position.set(17, 0, 8.7); g.rotation.y = -Math.PI / 2; ponerTemporal(g, d.soltar); $('#ficha').classList.remove('ver'); audio.efecto('claxon', 0.9); audio.efecto('motor'); plano([V(-1.5, 4.0, 24.5), V(-0.5, 1.7, 7), 0.02], true, 1); jefe.animo('sorpresa'); jefe.pose('celebrar'); jefe.mirar(0); hace('saluda', 1.6); publico('ovacion', 500);
  const voz = Math.random() < 0.5 && conPipo() ? decir('ayudante', azar(frases.pipoBus)) : decir('jefe', azar(frases.bus)); let v = 17;
  await animar(9, (k, dt) => { const x = g.position.x; v = suave(v, x > 5 ? 15 : x > -5 ? 3.4 : 19, 3.2, dt); g.position.x -= v * dt; d.actualizar(dt, reloj, v); if (Math.random() < 0.05) efectos.confeti(V(x, 6.5, 9)); return g.position.x < fin.x; }); quitarTemporal(g); await voz; ambiente(); plano('principal', true);
}

// ESTATUA: cae del cielo y se queda en la vereda con la foto y el nombre de quien la regaló
// [x, z, hacia dónde mira, y desde dónde se la ve sin postes por delante]
const SITIOS = [[3.9, -8.6, -0.4, 0.4, -2.5], [-7.6, -5.6, 0.5, -3.3, -0.7], [-7.6, -20, 0.5, -3.3, -15.1]], estatuas = [];
const mirarEstatua = (i, k) => { const [x, z,, cx, cz] = SITIOS[i]; return [V(cx, 0.8 + k * 4.6, cz + k * 0.7), V(x, 4.9 + k * 0.1, z), (0.5 - k) * 0.09, 72]; };
function quitarEstatua() { const { g, i } = estatuas.shift(); escena.remove(g); liberar(g); g.userData.soltar(); return i; } // la más antigua
function ponerEstatua(u, i = SITIOS.findIndex((_, n) => !estatuas.some(e => e.i === n)), dia = Date.now()) {
  if (i < 0) i = quitarEstatua();
  const g = crearEstatua(u, esMujer(u)), [x, z, giro] = SITIOS[i]; g.position.set(x, 0.1, z); g.rotation.y = giro; escena.add(g); estatuas.push({ u: { id: u.id, nombre: u.nombre, foto: u.foto }, i, dia, g }); return g;
}
async function estatua(u) {
  $('#ficha').classList.remove('ver'); esconderPoder(true); ciudad.cielo('fiesta'); sol.color.set('#ffe2a0'); ciudad.letrero(`★ ${u.nombre} ★`, '#ffd23f'); const g = ponerEstatua(u), p = g.position, i = estatuas.at(-1).i, [, , , cx, cz] = SITIOS[i];
  jefe.animo('sorpresa'); jefe.pose('cachetes'); jefe.mirar(-0.5, -0.4); hace('susto', 1.3); p.y = 34; plano([V(cx, 1, cz), V(p.x, 6.6, p.z), 0.08, 72], true, 1); audio.efecto('redoble'); audio.efecto('caida', 1, 0.4); await esperar(650);
  await animar(0.62, k => { p.y = 0.1 + 34 * (1 - k * k); }); p.y = 0.1; destello(); audio.efecto('bum'); audio.efecto('platillo', 0.8); efectos.temblor = 1.1; brinco = 1; efectos.bocanada(V(p.x, 0.4, p.z), { n: 16, radio: 2.4, vida: 0.9 }); efectos.chispas(V(p.x, 6, p.z), ['#ffd23a', '#fff6b0', '#ffb52e'], 60, 11, 0.2); audio.efecto('fanfarria', 1, 0.15); publico('ovacion', 350);
  cartel('oro', `🏆 ${u.nombre}`, 'Ya tiene su estatua de oro'); setTimeout(() => { $('#cartel').className = ''; }, 1900); const brilla = setInterval(() => efectos.chispas(V(p.x + Math.random() * 3 - 1.5, 5 + Math.random() * 3, p.z + 1), ['#ffd23a', '#fff'], 5, 3, 0.12), 260), vuelta = animar(5.4, k => { plano(mirarEstatua(i, k * k * (3 - 2 * k)), true); });
  await esperar(400); await decir('jefe', azar(frases.estatua)); await vuelta; clearInterval(brilla); $('#cartel').className = '';
  plano('jefeCerca', true); jefe.mirar(0); jefe.animo('amor'); jefe.pose('celebrar'); hace('firme', 2); await decir('jefe', azar(frases.graciasGigante)); esconderPoder(false); await verMuro(); honores(u); ambiente(); ordenar(); guardar(); await darPoder(u, 1);
}
// el muro de leyendas, de cerca
async function verMuro() { if (!muro.visible) return; audio.efecto('galaxia', 0.7); const voz = decir('jefe', azar(frases.leyenda)); await animar(3, k => { const e = k * k * (3 - 2 * k); plano([V(-3.4 + e * 3.4, 9.5 + e * 2.6, -0.5 - e * 3.2), V(-0.9, 12.6, -15), 0.05 - e * 0.06], true); }); await voz; }

// LEÓN: todos retroceden, cae frente a la ventanilla, ruge, le hacen reverencia a quien lo regaló y bailan juntos
let leon = null;
function crearRey(u) {
  const m = crearMuneco(u.id, { mujer: esMujer(u), piernas: true, gafas: false }), d = m.userData; crearCorona(d.cabeza, 0, 1.24, -0.04, 0.46); const capa = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.95, 1.55, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76), new THREE.MeshStandardMaterial({ color: '#b3202f', side: THREE.DoubleSide, roughness: 0.7 })); capa.position.set(0, 0.2, 0); capa.userData.propia = true; capa.castShadow = true; d.torso.add(capa); d.capa = capa; return m;
}
function soltarLeon() { if (!leon) return; escena.remove(leon.g); liberar(leon.g); leon.rey.userData.capa.material.dispose(); leon.letrero.userData.soltar(); leon = null; }
function moverLeon(dt, t) { if (!leon) return; leon.g.userData.actualizar(dt, t, { compas, aire: leon.aire }); const d = leon.rey.userData; bailar(d, compas ?? 32 + (audio.ritmo ?? t * 2) % 4, dt); d.expresion('risa'); d.vivir(dt); }
async function llegaLeon(u) {
  esconderPoder(true); const g = crearLeon(), rey = crearRey(u), letrero = crearEtiqueta(u.nombre, '👑 ¡MANDA AQUÍ!', u.foto, '#7a1230'), en = V(X - 0.1, 0.05, -3.4), cabeza = V(X, 6.2, -1.6);
  $('#ficha').classList.remove('ver'); ciudad.letrero('¿¿QUÉ FUE ESO??', '#ff4a3a'); ciudad.cielo('rojo'); sol.color.set('#ffb070'); audio.musica('tension'); plano('duo', true, 1); jefe.mirar(-0.5, -0.2); jefe.animo('sorpresa'); jefe.pose('cachetes'); perro.userData.sentir('ladra', reloj, 6);
  // pasos que hacen temblar la calle
  const pasos = [0, 650, 1300, 1850, 2300].map((ms, i) => setTimeout(() => { audio.efecto('bum', 0.55 + i * 0.12); efectos.temblor = 0.22 + i * 0.09; brinco = 1; hace('susto', 0.6); for (const a of autos.values()) a.g.userData.conductor.userData.expresion('sorpresa'); }, ms)); await decir('jefe', azar(frases.leonRuido));
  hueco = 9.5; ordenar(); audio.efecto('bocina'); hace('panico', 3); plano([V(-4.7, 3.4, 9.2), V(X + 0.3, 3.6, -8), 0.05], true, 1); await esperar(1250); pasos.forEach(clearTimeout);
  // salta por encima de los letreros y cae en la raya
  g.scale.setScalar(2.7); rey.scale.setScalar(0.42); rey.position.set(0, 1.1, -0.12); g.userData.cabeza.add(rey); letrero.position.set(0, 4.62, 0.3); rey.visible = false; letrero.scale.multiplyScalar(0.62); g.add(letrero); letrero.visible = false; g.position.set(X, 0, -62); escena.add(g); leon = { g, rey, letrero, aire: true };
  audio.efecto('drama', 0.9); await animar(1.35, k => { g.position.set(X, 0.05 + 74 * k * (1 - k) + (1 - k) * 0, -62 + (en.z + 62) * k); }); leon.aire = false; g.position.copy(en); destello(); audio.efecto('explosion'); audio.efecto('bum'); efectos.temblor = 1.5; brinco = 1; efectos.bocanada(en.clone().setY(0.4), { n: 18, radio: 2.6, vida: 0.9 }); efectos.chispas(V(X, 3, 0), ['#ffb52e', '#ffd23a', '#ff6a1f'], 50, 12, 0.22);
  plano([V(-4.2, 2.7, 7.6), V(X + 0.1, 4.7, -3), -0.06], true, 0.8); await esperar(420);
  // el rugido despeina a todos
  g.userData.ruge(1.9); audio.efecto('rugido'); cartel('furia', '🦁 ¡¡RUAAAR!!', ''); efectos.temblor = 1.1; const sopla = setInterval(() => { efectos.temblor = Math.max(efectos.temblor, 0.5); brinco = 1; }, 90); hace('viento', 1.6); await esperar(950); plano([V(3.0, 3.6, 13.6), V(2.6, 3.5, 4), -0.05], true, 1); hace('viento', 1.6); jefe.brinco(); await esperar(950); clearInterval(sopla); $('#cartel').className = '';
  plano('duo', true); jefe.pose('senalar'); hace('ruega', 3); await decir('jefe', azar(frases.leonLlega));
  // reverencia: se descubre quién vino montado
  rey.visible = true; ciudad.cielo('fiesta'); sol.color.set('#ffe2a0'); audio.musica('fiesta'); ciudad.letrero(`👑 ${u.nombre}`, '#ffd23f'); audio.efecto('fanfarria'); publico('ovacion', 250); cartel('oro', `👑 ${u.nombre}`, '¡Manda en toda la ciudad!'); destello(); for (const x of [-4.5, 0, 4.5]) efectos.confeti(V(x, 7, 3)); for (const a of autos.values()) { a.g.userData.gesto = 'ruega'; a.g.userData.conductor.userData.expresion('amor'); }
  // primero el león entero; después, de cerca, quien lo trajo con su foto y su nombre
  const lejos = orbita(V(X, 6.9, -2.6), 18.5, 5, -0.55, -0.2), cerca = orbita(V(X, 9.05, -2.4), 12.8, 9.2, -0.45, 0.3), vuelta = animar(5.6, k => { const de = k > 0.36; if (de && !letrero.visible) { letrero.visible = true; $('#cartel').className = ''; } plano(de ? cerca((k - 0.36) / 0.64) : lejos(k / 0.36), true); }); hace('ruega', 5); jefe.animo('amor'); jefe.pose('celebrar'); await decir('jefe', azar(frases.leonReverencia)); await vuelta; $('#cartel').className = '';
  plano('jefeBajo', true); jefe.animo('duda'); jefe.pose('selloArriba'); setTimeout(() => { jefe.pose('selloAbajo'); audio.efecto('sello'); }, 500); await decir('jefe', azar(frases.leonAprobado)); for (const a of autos.values()) a.g.userData.gesto = '';
  await bailen(frases.leonBaile, cabeza);
  // de un salto se va a su sitio de honor: desde ahí manda mientras dure su tiempo
  plano([V(-4.6, 3.4, 13.5), V(0.2, 6.0, -4), -0.03], true, 1); g.userData.ruge(0.9); audio.efecto('rugido', 0.8); await esperar(900); leon.aire = true; audio.efecto('barrido'); await animar(0.9, k => { g.position.set(en.x + (SITIO_PODER.x - en.x) * k, 0.05 + 22 * k * (1 - k), en.z + (SITIO_PODER.z - en.z) * k); g.scale.setScalar(2.7 + (LEON_PODER - 2.7) * k); });
  soltarLeon(); audio.efecto('bum'); efectos.temblor = 0.8; efectos.bocanada(SITIO_PODER.clone().setY(0.4), { n: 12, radio: 1.8, vida: 0.7 }); hueco = 0; honores(u); esconderPoder(false); ordenar(); guardar(); await darPoder(u, 3);
}

// ALCALDE: fuegos artificiales, la llave gigante baja del cielo y la ciudad lleva su nombre
async function alcalde(u) {
  $('#ficha').classList.remove('ver'); esconderPoder(true); ciudad.cielo('fiesta'); sol.color.set('#ffd9a0'); audio.musica('fiesta'); destello(); audio.efecto('fanfarria'); publico('ovacion', 250); cartel('oro', `👑 ${u.nombre}`, `¡${rango(u, 2)} DE LA CIUDAD!`); jefe.animo('sorpresa'); jefe.brinco(); jefe.pose('celebrar'); equipo('feliz', reloj, 6); for (const a of autos.values()) { a.g.userData.saluda = 7; a.g.userData.brinca = 1; }
  plano([V(0.4, 3.9, 21.5), V(0.3, 5.4, -6)], true, 1); const luces = fuegos(7); await decir('jefe', azar(frases.alcalde));
  const llave = ponerTemporal(crearLlave()); llave.scale.setScalar(3.1); llave.position.set(X, 26, 0.4); const en = V(X, 5, 0.4); audio.efecto('caida'); audio.efecto('galaxia', 0.8, 0.5); $('#cartel').className = ''; ciudad.letrero(`CIUDAD DE ${u.nombre.toUpperCase()}`, '#ffd23f');
  const baja = animar(3.8, k => { const e = Math.min(1, k * 2.2); llave.position.y = 26 + (en.y - 26) * (1 - (1 - e) ** 3) + Math.sin(reloj * 3) * 0.12; llave.rotation.y = k * 9; if (Math.random() < 0.3) efectos.chispas(llave.position.clone().add(V(Math.random() * 3 - 1.5, Math.random() * 3 - 1, 1)), ['#ffd23a', '#fff'], 4, 3, 0.13); plano([V(-4.4 + k * 2.2, 3.4 + k * 1.2, 13.4 - k * 1.6), V(X + 0.9 * k, 5.6 + k * 0.9, -2), 0.05 - k * 0.07], true); }); setTimeout(() => audio.efecto('llaves'), 1500); await baja; audio.efecto('bum', 0.6); destello(); quitarTemporal(llave); await luces;
  esconderPoder(false); honores(u); ambiente(); ordenar(); guardar(); await darPoder(u, 2);
}

/* ---------- el poder: quien regala en grande manda en el live por un rato ---------- */
// 0 protagonista (todos le agradecen) · 1 jefe mayor (decide con SÍ o NO) · 2 alcalde (además da órdenes) · 3 rey (ordena de todo)
const RANGOS = [['PROTAGONISTA', 'PROTAGONISTA'], ['JEFE MAYOR', 'JEFA MAYOR'], ['ALCALDE', 'ALCALDESA'], ['REY', 'REINA']], rango = (u, n) => RANGOS[n][generoDe(u.nombre, u.usuario) === 'mujer' ? 1 : 0], ESCENA_DE = ['caravana', 'estatua', 'alcalde', 'leon'];
const PUEDE = [[], ['si', 'no'], ['si', 'no', 'baile', 'lluvia', 'meteorito'], ['si', 'no', 'baile', 'lluvia', 'meteorito', 'pasen', 'fiesta', 'ruge']], ORDEN = { si: '✅ SÍ', no: '❌ NO', baile: '🕺 BAILE', lluvia: '🍕 LLUVIA', meteorito: '☄️ METEORITO', pasen: '🎊 PASEN', fiesta: '🥳 FIESTA', ruge: '🦁 RUGE' };
const SITIO_PODER = V(1.6, 0, -6.4), LEON_PODER = 1.55, minutosDe = n => config.regalos.find(r => r.accion === ESCENA_DE[n])?.minutos || [1, 2, 3, 5][n];
let poder = null, dicho = null, escondido = false; const esperaPoder = []; // dicho: el SÍ o el NO de quien manda para la persona de la ventanilla
const verPoder = (k = 0) => orbita(V(SITIO_PODER.x, 5.4, SITIO_PODER.z), 12.6 - k * 1.8, 6.6 - k * 0.5, -0.8, -0.34)(k);
function esconderPoder(si) { escondido = si; if (poder) poder.g.visible = !si; }
// lo sienta en su trono (o en su león), pone su tarjeta y su foto en el muro
function sentar(e) {
  const { u, n } = e, g = new THREE.Group(); g.position.copy(SITIO_PODER); const etiqueta = crearEtiqueta(u.nombre, `👑 ${rango(u, n)}`, u.foto, '#7a1230', '#ffe14a'); let m, fiera = null;
  if (n === 3) { fiera = crearLeon(); fiera.scale.setScalar(LEON_PODER); g.add(fiera); m = crearRey(u); m.scale.setScalar(0.66); m.position.set(0, 1.28, -0.1); fiera.userData.cabeza.add(m); etiqueta.position.set(0, 8.1, 0.3); }
  else { const trono = crearTrono(); trono.scale.setScalar(1.4); g.add(trono); m = n ? crearRey(u) : crearRico(u, esMujer(u), { piernas: true }); m.scale.setScalar(1.55); m.position.set(0, ALTO_TRONO * 1.4 + 0.55, 0.1); g.add(m); etiqueta.position.set(0, 8.3, 0.4); }
  etiqueta.scale.multiplyScalar(1.15); g.add(etiqueta); g.visible = !escondido; escena.add(g); poder = Object.assign(e, { g, m, fiera, etiqueta, libre: 0, meteoritos: n === 3 ? 2 : 1, calla: 0 }); poder.hasta ||= Date.now() + e.ms;
  const c = $('#poder'), q = x => c.querySelector(x); ponerFoto(q('.foto'), u); q('b').textContent = u.nombre; q('b').style.fontSize = `${Math.max(13, Math.min(23, 190 / u.nombre.length))}px`; q('em').textContent = rango(u, n); q('p').textContent = n ? PUEDE[n].map(o => ORDEN[o].split(' ')[1]).join(' · ') : '¡Denle las gracias!'; q('small').hidden = !n; c.className = `ver n${n}${c.classList.contains('chico') ? ' chico' : ''}`; $('#escenario').classList.add('manda'); pintarPoder(); pintarMuro();
}
function pintarPoder() { if (!poder) return; const q = Math.max(0, Math.ceil((poder.hasta - (pausa ? pausada : Date.now())) / 1000)), c = $('#poder'); c.querySelector('u').textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; c.style.setProperty('--k', `${Math.min(100, q * 1e5 / poder.ms)}%`); }
setInterval(pintarPoder, 400);
function quitarPoder() { if (!poder) return; const { g, m, etiqueta } = poder; m.userData.capa?.material.dispose(); etiqueta.userData.soltar(); escena.remove(g); liberar(g); poder = null; $('#poder').classList.remove('ver'); $('#escenario').classList.remove('manda'); pintarMuro(); }
function moverPoder(dt, t) {
  if (!poder) return; const { m, fiera, n } = poder, d = m.userData; d.expresion('risa'); d.vivir(dt);
  if (fiera) { fiera.userData.actualizar(dt, t, { compas }); bailar(d, compas ?? 32 + (audio.ritmo ?? t * 2) % 4, dt); return; }
  const para = compas === null ? 0 : 1; m.position.y = suave(m.position.y, ALTO_TRONO * 1.4 + (para ? 1.75 : 0.55), 9, dt); m.position.z = suave(m.position.z, para ? 0.35 : 0.1, 9, dt); if (para) return bailar(d, compas, dt);
  // sentado: saluda como la realeza y marca el ritmo con la cabeza
  descansar(d, dt); d.torso.position.y = suave(d.torso.position.y, bote * 0.05, 9, dt); d.piernas.forEach((p, i) => { p.rotation.x = suave(p.rotation.x, -1.42 + Math.sin(t * 3 + i * 2) * 0.1, 9, dt); }); const [a, b] = d.brazos; a.rotation.x = suave(a.rotation.x, -0.95, 7, dt); a.rotation.z = suave(a.rotation.z, -0.25, 7, dt); b.rotation.x = suave(b.rotation.x, -0.25, 7, dt); b.rotation.z = suave(b.rotation.z, 2.45 + Math.sin(t * 5) * 0.28, 9, dt); d.cabeza.rotation.y = Math.sin(t * 0.9) * 0.22; d.cabeza.rotation.z = vaiven * 0.09;
}
async function darPoder(u, n) {
  const ms = minutosDe(n) * 60000, e = { u, n, ms };
  if (poder?.u.id === u.id) { const queda = Math.max(0, poder.hasta - Date.now()); if (n > poder.n) { quitarPoder(); return coronar({ ...e, ms: ms + queda }); } poder.ms = queda + ms; poder.hasta = Date.now() + poder.ms; plano(verPoder(), true, 1.5); audio.efecto('fanfarria'); cartel('oro', `👑 +${minutosDe(n)} MIN`, `${u.nombre} sigue mandando`); await esperar(1900); $('#cartel').className = ''; return void plano('principal', true); }
  if (!poder) return coronar(e);
  if (n > poder.n) { const { u: v, n: k, hasta } = poder, queda = hasta - Date.now(); quitarPoder(); if (queda > 15000) esperaPoder.push({ u: v, n: k, ms: queda }); return coronar(e); }
  esperaPoder.push(e); esperaPoder.sort((a, b) => b.n - a.n); toast(`${u.nombre} manda después de ${poder.u.nombre} 👑`, u); plano('principal', true);
}
async function coronar(e) {
  const { u, n } = e; $('#ficha').classList.remove('ver'); const gente = [1, 2, 3].map(i => ['espectador' + (numeroDe(u.id) + i), `¡Gracias, ${nombreHablado(u.nombre) || 'jefe'}!`]); for (const [r, t] of gente.slice(0, n ? 1 : 3)) audio.preparar(r, t);
  sentar(e); const g = poder.g, sube = animar(1.1, k => { if (!e.fiera) g.position.y = -9 * (1 - k) ** 3; }); plano(verPoder(), true, 1); destello(); audio.efecto('fanfarria'); audio.efecto('redoble'); publico('ovacion', 350); cartel('oro', `👑 ${u.nombre}`, `${rango(u, n)} · ${Math.round(e.ms / 60000) || 1} MIN`); efectos.temblor = 0.4; letreroBase(); for (const x of [-2, 4]) efectos.confeti(V(x, 7, -3)); for (const a of autos.values()) { a.g.userData.saluda = 5; a.g.userData.brinca = 1; }
  const gira = animar(3.8, k => { plano(verPoder(k * k * (3 - 2 * k)), true); }); await sube; await decir('jefe', azar(frases[['protagonista', 'jefeMayor', 'alcaldeListo', 'rey'][n]] || frases.ordenAlcalde)); await gira; $('#cartel').className = ''; poder.hasta = Date.now() + e.ms;
  if (n) { plano('duo', true); jefe.animo(['', 'sorpresa', 'orgulloso', 'triste'][n]); jefe.pose(n > 1 ? 'celebrar' : 'encoger'); jefe.mirar(-0.6); await opina(['', 'pipoJefeMayor', 'pipoAlcalde', 'pipoRey'][n]); }
  plano('altura', true, 1); for (const a of autos.values()) a.g.userData.gesto = 'festeja'; for (const [r, t] of gente.slice(0, n ? 1 : 3)) { corazones(12); await decir(r, t, 'persona'); } for (const a of autos.values()) a.g.userData.gesto = ''; guardar(); poder && (poder.hasta = Date.now() + e.ms); plano('principal', true);
}
async function terminarPoder() {
  const { g, u } = poder; $('#ficha').classList.remove('ver'); plano(verPoder(0.5), true, 1); audio.efecto('trombon', 0.7); cartel('premio', '⏰ ¡SE ACABÓ!', `¡Gracias, ${u.nombre}!`); const baja = animar(1.6, k => { if (k > 0.35) g.position.y = -11 * ((k - 0.35) / 0.65) ** 2; }); await baja; quitarPoder(); plano('jefe', true); jefe.animo('orgulloso'); jefe.pose('puno'); $('#cartel').className = ''; ambiente(); await decir('jefe', azar(frases.poderFin)); guardar(); const sigue = esperaPoder.shift(); if (sigue) await coronar(sigue); else plano('principal', true);
}
// lo que escribe quien manda. Devuelve true si era una orden (y entonces no entra a la cola)
function mandar(orden) {
  if (!orden || !poder || !PUEDE[poder.n].includes(orden)) return false; const { u, n } = poder;
  if (orden === 'si' || orden === 'no') { if (actual) dicho = orden === 'si'; return true; }
  if (Date.now() < poder.libre || situaciones.some(s => s.tipo === 'orden')) { toast(`Una orden a la vez, ${rango(u, n).toLowerCase()} ⏳`, u); return true; }
  if (orden === 'meteorito' && poder.meteoritos-- <= 0) { toast('Ya no quedan meteoritos ☄️', u); return true; }
  poder.libre = Date.now() + 12000; audio.efecto('corneta', 0.8); franja(`👑 ${u.nombre} ordena: ${ORDEN[orden]}`, 'orden', 4); if (hablando !== 'jefe') { jefe.gesto('sorpresa', 1.5); emote('📣', 1.3); }
  const i = situaciones.findIndex(s => !s.regalo); situaciones.splice(i < 0 ? situaciones.length : i, 0, { tipo: 'orden', cual: orden, u, n }); return true;
}
async function cumplir({ cual, u, n }) {
  $('#ficha').classList.remove('ver'); if (poder) plano(verPoder(0.3), true, 1); audio.efecto('fanfarria'); cartel('oro', ORDEN[cual], `Lo ordena ${u.nombre}`); if (poder?.fiera) poder.fiera.userData.ruge(0.8); jefe.pose('celebrar'); hace('firme', 2); await decir('jefe', azar(n === 3 ? frases.ordenRey : frases.ordenAlcalde)); $('#cartel').className = '';
  if (cual === 'baile') return bailen(null); if (cual === 'meteorito') return destruir(u); if (cual === 'pasen') return caravana(u, true); if (cual === 'fiesta' && !modo && config.humorDelOficial) return entrarModo('feliz');
  if (cual === 'ruge' && poder?.fiera) { poder.fiera.userData.ruge(1.9); audio.efecto('rugido'); cartel('furia', '🦁 ¡¡RUAAAR!!', ''); plano(verPoder(0.9), true, 1); const sopla = setInterval(() => { efectos.temblor = Math.max(efectos.temblor, 0.5); brinco = 1; }, 90); hace('viento', 1.6); await esperar(950); plano([V(3.0, 3.6, 13.6), V(2.6, 3.5, 4), -0.05], true, 1); jefe.animo('sorpresa'); jefe.brinco(); await esperar(950); clearInterval(sopla); $('#cartel').className = ''; plano('principal', true); return; }
  return lluvia();
}
// La persona está en la ventanilla y quien manda contesta SÍ o NO. Devuelve null si no contestó a tiempo
async function decidir(p, u, c) {
  const e = poder, q = $('#decide'), f = $('#ficha'), t = e.calla > 1 ? 5 : config.segundosParaDecidir || 10; ponerFoto(q.querySelector('.foto'), e.u); q.querySelector('b').textContent = `${e.u.nombre}, ¿PASA O NO PASA?`; q.querySelector('span').textContent = `${arroba(p)}: « ${p.motivo || 'Vengo con un regalo'} »`; q.style.setProperty('--k', '100%');
  f.classList.remove('ver'); q.className = 'ver'; plano('duo', true); jefe.mirar(-0.5, -0.2); jefe.animo('duda'); jefe.pose('encoger'); u.gesto = 'ruega'; c.expresion('triste'); audio.efecto('drama', 0.8); const voz = decir('jefe', azar(frases.jefeMayorPregunta)); let seg = -1, toma = 0;
  if (dicho === null) await animar(t, k => { q.style.setProperty('--k', `${100 - k * 100}%`); const s = Math.floor(k * t); if (s !== seg) { seg = s; audio.efecto('tic'); if (s && s % 3 === 0) plano([verPoder(0.4), 'conductor', 'duo'][toma++ % 3], true, 1); } return dicho !== null || poder !== e || situaciones.some(s => s.tipo === 'orden'); }); // si en vez de contestar da una orden, no se espera más
  await voz; const r = dicho ?? (situaciones.some(s => s.tipo === 'orden') ? undefined : null); e.calla = r === null ? e.calla + 1 : 0; if (r != null) { q.className = `ver ${r ? 'si' : 'no'}`; audio.efecto(r ? 'tachan' : 'trombon'); publico(r ? 'ovacion' : 'asombro', 100); golpe = 1.4; if (r) { u.gesto = 'festeja'; c.expresion('risa'); } await esperar(850); } q.className = ''; f.classList.add('ver'); u.gesto = ''; return r;
}

/* ---------- muro de leyendas ---------- */
let leyendas = []; const muro = crearMuro(); muro.position.set(-0.9, 13.5, -15); muro.scale.setScalar(0.92); escena.add(muro);
function pintarMuro() { if (poder) muro.userData.uno(poder.u, rango(poder.u, poder.n)); else muro.userData.lista(leyendas); }

/* ---------- vecinos nuevos y quienes comparten ---------- */
const nuevos = new Set(), visitas = []; let saliendo = false, ultimoBus = 0;
// aviso con foto que tapa un momento la invitación de arriba: nunca tapa las caras
async function visita(...v) {
  visitas.push(v); if (visitas.length > 8) visitas.shift(); if (saliendo) return; saliendo = true; const c = $('#vecino'), q = x => c.querySelector(x);
  while (visitas.length) { const [u, clase, titulo, pie] = visitas.shift(); ponerFoto(q('.foto'), u); q('i').textContent = titulo; q('b').textContent = u.nombre; q('span').textContent = pie; c.className = `ver ${clase}`; audio.efecto(clase === 'bus' ? 'pop' : 'aprobado', 0.6); await esperar(visitas.length > 2 ? 1900 : 4200); c.className = clase; await esperar(260); }
  saliendo = false;
}
function vecino(u) {
  if (nuevos.has(u.id)) return; nuevos.add(u.id); hoy.vecinos++; visita(u, 'casa', `🏡 NUEVO VECINO #${hoy.vecinos}`, '¡Gracias por seguirnos!'); agradecer(azar(['seguidor', 'vecino', 'pipoVecino'])); const a = autos.get(u.id); if (a) { a.g.userData.brinca = 1; a.g.userData.saluda = 3; }
  if (hablando !== 'jefe') { jefe.gesto('feliz', 1.5); emote('🏡', 1.3); }
}
function compartio(u) {
  if (Date.now() - ultimoBus > (config.segundosEntreBuses ?? 60) * 1000 && !situaciones.some(s => s.tipo === 'bus')) { ultimoBus = Date.now(); situaciones.push({ tipo: 'bus', u }); }
  visita(u, 'bus', '🚌 COMPARTIÓ EL LIVE', '¡Gracias por traer gente!');
}

/* ---------- inicio y final del live ---------- */
let previa = 0, cierre = 0, terminado = false, avisos = 0; const mmss = ms => { const q = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; };
const TITULO = [...$('#titulo').childNodes]; function ponerTitulo() { const t = $('#titulo'); t.classList.toggle('cierra', cierre > 0); if (cierre) t.textContent = `⏳ Cerramos en ${mmss(cierre - Date.now())} · ¡Últimos puestos!`; else if (terminado) t.textContent = '🌙 ¡Nos vemos en el próximo live!'; else if (t.firstChild !== TITULO[0]) t.replaceChildren(...TITULO); }
setInterval(() => { if (cierre) ponerTitulo(); }, 500);
// Antes de abrir: cuenta regresiva mientras la gente ya va guardando su puesto
async function antesDeAbrir() {
  const c = $('#previa'), q = x => c.querySelector(x); $('#ficha').classList.remove('ver'); c.className = 'ver'; ciudad.letrero('MUY PRONTO', '#5fe9ff'); let toca = reloj + 4, n = 0, tic = 0; plano('principal', true);
  while (previa && Date.now() < previa && !situaciones.length) {
    if (pausa) { previa += 250; await esperar(250); continue; } const falta = previa - Date.now(), s = Math.ceil(falta / 1000); q('b').textContent = mmss(falta); q('span').textContent = fila.personas.length ? `${fila.personas.length} ${fila.personas.length === 1 ? 'persona guarda' : 'personas guardan'} su puesto` : 'Escribe a qué vienes y guarda tu puesto'; if (s < 6 && s !== tic) { tic = s; audio.efecto('tic'); golpe = 1; brinco = 1; }
    if (reloj > toca && s > 9) { const k = n++ % 5; if (k === 0) { plano('jefe', true); jefe.pose('reloj'); jefe.animo('feliz'); jefe.mirar(0); await decir('jefe', azar(frases.inicioEspera)); } else if (k === 1) await opina('pipoInicio'); else if (k === 3) await opina('pipoCompartir'); else await toma(); plano('principal', true); jefe.pose(azar(['taza', 'baile', 'cruzado'])); toca = reloj + 9; }
    await esperar(120);
  }
  c.className = ''; if (!previa || situaciones.length) return; previa = 0; situaciones.unshift({ tipo: 'abrir' });
}
async function avisarCierre(ultimo) {
  $('#ficha').classList.remove('ver'); plano('jefeBajo', true, 1); jefe.mirar(0); jefe.animo(ultimo ? 'sorpresa' : 'serio'); jefe.pose(ultimo ? 'cachetes' : 'reloj'); audio.efecto('silbato'); audio.efecto('drama', 0.8, 0.3); cartel('premio', ultimo ? '⏰ ¡ÚLTIMO MINUTO!' : '⏳ ¡YA CERRAMOS!', ultimo ? '¡Escribe ahora o quedas afuera!' : `Cerramos en ${mmss(cierre - Date.now())} · Son los últimos`); ciudad.letrero(ultimo ? '¡ÚLTIMO MINUTO!' : 'YA CERRAMOS', '#ff9d2b'); hace('silbato', 1.1);
  await decir('jefe', azar(ultimo ? frases.finalUltimo : frases.finalAviso)); await esperar(700); $('#cartel').className = ''; letreroBase(); plano('principal', true);
}
// Cierre: los que quedan pasan todos juntos, bailan, se despiden y queda la pantalla de "volvemos pronto"
async function despedida() {
  cierre = 0; terminado = true; ponerTitulo(); esperaPoder.length = 0; if (poder) quitarPoder(); const todos = [...fila.personas]; $('#ficha').classList.remove('ver'); ciudad.cielo('fiesta'); audio.musica('fiesta'); destello(); audio.efecto('fanfarria');
  if (todos.length) { cartel('premio', '🎊 ¡PASAN TODOS!', 'Los últimos del live'); ciudad.letrero('¡PASAN TODOS!', '#5cf08a'); const roja = extenderAlfombra(); plano(TOMAS_DESFILE[2], true, 1); await esperar(1500); $('#cartel').className = ''; fila.vaciar(); const sale = desfilar(todos, TOMAS_DESFILE); hueco = 40; await sale; quitarTemporal(roja); hueco = 0; ordenar(); }
  plano('jefeCerca', true, 1); jefe.mirar(0); jefe.animo('amor'); jefe.pose('celebrar'); await decir('jefe', azar(frases.finalAdios)); await opina('pipoFinal'); await bailen(null); if (Object.keys(tops).length) await podio();
  const c = $('#fin'); c.querySelector('div').replaceChildren(...[['✅', cuenta.si, 'pasaron'], ['⛔', cuenta.no, 'afuera'], ['❤️', hoy.likes, 'me gusta'], ['🏡', hoy.vecinos, 'vecinos nuevos']].map(([i, n, t]) => { const s = document.createElement('section'), a = document.createElement('i'), b = document.createElement('b'), z = document.createElement('small'); a.textContent = i; b.textContent = n; z.textContent = t; s.append(a, b, z); return s; }));
  ciudad.letrero('¡VOLVEMOS PRONTO!', '#ffd23f'); ciudad.cielo('fiesta'); plano('principal', true); c.className = 'ver'; publico('ovacion'); await fuegos(6); guardar();
}
async function quedarse() { jefe.pose(azar(['celebrar', 'baile', 'hablar'])); jefe.animo('feliz'); jefe.mirar(0); hace('saluda', 1.6); for (let i = 0; i < 20 && terminado && !situaciones.length; i++) { if (i === 6) fuegos(3); await esperar(400); } }
const ESCENAS = { destruir, vip, helicoptero, caravana, estatua, alcalde, leon: llegaLeon, bus };

/* ---------- la cola, persona por persona ---------- */
async function recorrido() {
  const n = Math.min(5, fila.personas.length), cerca = (i, k = 0) => { const l = i % 2 ? -1 : 1, z = Z - (i + 1) * PASO; return [V(X + l * (2.9 - k * 0.45), 3.7 - k * 0.2, z + 5.3 - k * 0.7), V(X - l * 0.1, 3.4, z), l * (0.05 - k * 0.03)]; };
  $('#ficha').classList.remove('ver'); jefe.animo('orgulloso'); jefe.pose('lupa'); $('#proximos').classList.add('ver'); audio.efecto('barrido', 0.6); const voz = decir('jefe', azar(frases.recorridoInicio)); for (const a of autos.values()) a.g.userData.saluda = 9;
  await vuela([V(-5.0, 5.2, 6.4), V(-1.0, 3.6, -8), 0.03], [V(-5.2, 7.4, 1.6), V(-0.9, 2.6, -13), 0], 2.1); $('#proximos').classList.remove('ver'); etiquetas = false; ordenar();
  for (let i = 0; i < n; i++) {
    const p = fila.personas[i], a = p && autos.get(p.id); if (!a) continue;
    audio.efecto('barrido', 0.5); plano(cerca(i), true); const c = a.g.userData.conductor.userData; c.expresion('sorpresa'); await esperar(120);
    tarjeta(p, `#${i + 1} EN LA FILA`, p.motivo ? `« ${p.motivo} »` : '🎁 Llegó con un regalo'); audio.efecto('pop', 0.7); if (i % 2) audio.efecto('bocina'); a.g.userData.brinca = 1; a.g.userData.gesto = ['', 'festeja', 'hussB'][i % 3]; a.g.userData.saluda = 2; c.expresion('risa'); plano(cerca(i, 1), false, 1.6); await esperar(1350); a.g.userData.gesto = ''; c.expresion('feliz'); $('#turno').className = '';
  }
  etiquetas = true; ordenar(); await voz; plano('duo', true); jefe.mirar(-0.2); jefe.pose('hablar'); await decir('jefe', azar(frases.recorridoFin)); plano('principal', true);
}
// Tomas cortas entre persona y persona: recorren la cola desde distintos ángulos, con los nombres a la vista
async function toma() {
  const n = Math.min(6, fila.personas.length), fin = Z - n * PASO, medio = (Z + fin) / 2;
  if (estatuas.length && Math.random() < (n < 3 ? 1 : 0.35)) { const { u, i } = azar(estatuas); $('#ficha').classList.remove('ver'); tarjeta(u, '🏆 ESTATUA DE ORO', '¡Gracias por el regalo!'); audio.efecto('barrido', 0.6); await animar(2.8, k => { plano(mirarEstatua(i, k), true); }); $('#turno').className = ''; plano('principal', true); return; }
  if (n < 3) return;
  const [de, a, seg] = azar([
    [[V(X - 3.1, 4.3, Z + 4.5), V(X + 0.2, 3.5, Z - 6)], [V(X - 3.1, 4.6, fin + 8), V(X + 0.2, 3.5, fin - 2)], 4.2],
    [[V(X + 3.0, 4.6, fin + 8), V(X - 0.2, 3.6, fin - 2)], [V(X + 3.1, 4.3, Z - 1.5), V(X - 0.2, 3.5, Z - 11)], 4.2],
    [[V(X - 1.2, 15, medio + 13), V(X, 1.5, medio)], [V(X - 3.4, 6.4, Z + 5), V(X + 0.3, 3, Z - 9)], 3.8],
    [[V(X - 4.2, 2.6, Z + 3.4), V(X, 3.4, Z - 6), 0.05], [V(X - 3.6, 8.2, Z + 3.4), V(X, 2.6, medio)], 3.6],
    [[V(X - 4.4, 6.4, fin + 7), V(X, 3, fin - 3)], [V(X - 3.9, 6.8, Z + 3.5), V(X + 0.4, 2.8, Z - 11)], 4],
  ]);
  $('#ficha').classList.remove('ver'); for (const x of autos.values()) { x.g.userData.saluda = seg; x.g.userData.brinca = 1; } if (Math.random() < 0.5) audio.efecto('bocina');
  audio.efecto('barrido', 0.6); await vuela(de, a, seg); plano('principal', true);
}
async function animalCruza() { const t = azar(ANIMALES); soltarAnimal(t, 1.6, 7.3, -13, 0.5); plano('barrera', true, 1.5); await esperar(700); jefe.mirar(-0.4); jefe.animo('sorpresa'); jefe.brinco(); jefe.pose('cachetes'); perro.userData.sentir('ladra', reloj, 3); hace(...azar([['panico', 1.8], ['susto', 1.2]])); audio.efecto('ladrido'); publico('risa', 500); await decir('jefe', azar([...frases.animal[t], ...frases.animal.general])); hace('carcajada', 1.5); await esperar(700); plano('principal'); }
async function cambioAyudante() {
  if (ayudante && (Date.now() >= ayudante.hasta)) { plano('duo', true, 2); jefe.mirar(-0.9); jefe.pose('senalar'); jefe.animo('triste'); ayudante.m.userData.expresion('triste'); await decir('jefe', azar(frases.ayudanteSeVa)); ayudante.m.userData.expresion('habla'); await decir('ayudante', azar(frases.ayudanteResponde)); ayudante.sale = true; await esperar(2700); escena.remove(ayudante.m); liberar(ayudante.m); ayudante.e.userData.soltar(); ayudante = null; plano('principal'); }
  if (ayudante && esperaAyudante[0]?.id === ayudante.u.id) { esperaAyudante.shift(); ayudante.hasta += config.minutosAyudante * 60000; }
  if (!ayudante && esperaAyudante.length) { const u = esperaAyudante.shift(), g = $('#galaxia'); ponerFoto(g.querySelector('.foto'), u); g.querySelector('b').textContent = `${u.nombre} ES EL AGENTE`; g.classList.add('ver'); audio.efecto('galaxia'); await esperar(2700); plano('duo', true, 2); g.classList.remove('ver'); ponerAyudante(u); await esperar(1100); jefe.mirar(-0.3); jefe.pose('celebrar'); jefe.animo('amor'); efectos.confeti(V(2.5, 4, 2)); audio.efecto('aprobado'); await decir('jefe', azar(frases.ayudanteLlega)); await esperar(600); ayudante.m.userData.expresion('habla'); await decir('ayudante', azar(frases.ayudanteResponde)); ayudante.m.userData.expresion('feliz'); plano('principal'); }
}
// Así arranca el show: corneta, aplausos y todos saludan. Suena al activar el sonido y con el botón "Abrir el show"
async function abrir() {
  terminado = false; $('#fin').className = ''; ponerTitulo();
  const c = $('#cartel'); $('#ficha').classList.remove('ver'); plano('altura', true, 0.9); plano('principal', false, 1.5); destello(); c.className = 'ver premio'; c.querySelector('b').textContent = '🎬 ¡ABRIMOS!'; c.querySelector('span').textContent = 'Escribe a qué vienes y te atendemos'; ciudad.letrero('¡EMPEZAMOS!', '#5fe9ff');
  audio.efecto('corneta'); publico('ovacion', 250); jefe.animo('risa'); jefe.pose('celebrar'); jefe.brinco(); perro.userData.sentir('feliz', reloj, 4); hace('festeja', 1.9); for (const x of [-4.5, 0, 4.5]) efectos.confeti(V(x, 5, 3)); for (const a of autos.values()) { a.g.userData.saluda = 3; a.g.userData.brinca = 1; }
  await esperar(700); await decir('jefe', azar(frases.inicio)); efectos.confeti(V(-2, 6, 2)); c.className = ''; plano('pipo', true); if (conPipo()) pipo.userData.actuar([['saluda', 1.7, 'risa'], ['susurra', 9]]); await decir('ayudante', frases.ayudanteRelleno.find(f => f.startsWith('¡Pasen')) || azar(frases.ayudanteLlama)); if (conPipo()) pipo.userData.actuar('quieto', 0.1); ambiente(); plano('principal', true);
}
async function dirigir() {
  let casos = 0, ocio = 0, vueltas = 0, desdeBaile = 0, sinPedir = 0; ordenar();
  for (;;) try {
    if (pausa) { await esperar(300); continue; }
    if (poder && Date.now() > poder.hasta) { await terminarPoder(); continue; }
    await cambioAyudante();
    const s = situaciones.shift();
    if (modo && (Date.now() > finModo || (modo === 'furia' && humor >= 40))) { if (s) situaciones.unshift(s); await salirModo(); continue; }
    if (s?.tipo === 'modo') { if (!modo) await entrarModo(s.cual); continue; }
    // primero se lee el regalo; mientras dura la escena de otra persona, a quien manda no se le descuenta tiempo
    if (ESCENAS[s?.tipo] && (s.u || s.tipo === 'destruir')) { if (s.lee) await leeYa(s.lee); const era = poder, t = Date.now(); await ESCENAS[s.tipo](s.u); if (era && poder === era) poder.hasta += Date.now() - t; continue; }
    if (s?.tipo === 'orden') { await cumplir(s); continue; }
    if (s?.tipo === 'premio') { if (s.cual === 'baile') desdeBaile = 0; await premiar(s); continue; }
    if (s?.tipo === 'likes') { await pedirLikes(); continue; }
    if (s?.tipo === 'abrir') { await abrir(); continue; }
    if (s?.tipo === 'lluvia') { await lluvia(s.que); continue; }
    if (s?.tipo === 'baile') { desdeBaile = 0; const n = s.n || hoy.likes; if (n) await logro({ arriba: s.n ? undefined : '¡YA LLEGAMOS!', icono: s.n ? '🛂' : '❤️', n, unidad: s.n ? 'PERSONAS ATENDIDAS' : 'ME GUSTA', sigue: '🕺 ¡EMPIEZA EL BAILE!', voz: 'metaBaile' }); await bailen(n ? null : undefined); continue; }
    if (s?.tipo === 'podio') { await podio(); continue; }
    if (s?.tipo === 'animal') { await animalCruza(); continue; }
    if (s?.tipo === 'toma') { await toma(); continue; }
    if (s?.tipo === 'recorrido' && fila.personas.length) { await recorrido(); continue; }
    if (s) continue;
    if (hayRebase()) { await rebasar(); continue; }
    if (terminado) { await quedarse(); continue; }
    if (previa) { await antesDeAbrir(); continue; }
    if (cierre) { const q = cierre - Date.now(); if (q <= 0) { await despedida(); continue; } if (!avisos) { avisos = 1; await avisarCierre(false); continue; } if (avisos === 1 && q < 65000) { avisos = 2; await avisarCierre(true); continue; } }
    if (gracias.length) { jefe.pose(azar(['hablar', 'celebrar'])); jefe.animo(azar(['amor', 'feliz', 'sorpresa'])); jefe.mirar(-0.1); const g = gracias.shift(); plano(azar(g.startsWith('graciasRosa') && fila.personas.length > 2 ? ['altura', 'principal'] : ['principal', 'cercana', 'duo'])); if (g.startsWith('pipo')) { await opina(g); plano('principal', true); } else await decir('jefe', azar(frases[g])); }
    if (casos >= config.casosEntreRecorridos + Math.round(prisa() * 3)) { casos = 0; if (fila.personas.length >= 2) { await recorrido(); if (++vueltas % 2 === 0) await podio(); continue; } }
    const p = fila.siguiente();
    if (p) { casos++; ocio = 0; await atender(p); if (META && config.pedirLikesCada && ++sinPedir >= config.pedirLikesCada && !situaciones.some(s => s.tipo === 'premio')) { sinPedir = 0; await pedirLikes(); } if (config.bailarCadaPersonas && ++desdeBaile >= config.bailarCadaPersonas) pedirBaile(desdeBaile); if (adorno(0.12)) await animalCruza(); else if (casos < config.casosEntreRecorridos && adorno(config.probabilidadToma)) await toma(); }
    else { $('#ficha').classList.add('libre', 'ver'); $('#sello').className = ''; { const [q, n] = azar([['taza', 'feliz'], ['reloj', 'aburrido'], ['cruzado', 'aburrido'], ['baile', 'feliz'], ['lupa', 'duda'], ['encoger', 'duda']]); jefe.pose(q); jefe.animo(n); } jefe.mirar(Math.random() - 0.6); if (ocio++ % 6 === 0) { if (ocio % 12 > 6) { await opina('ayudanteRelleno'); plano('cercana', true); } else { plano(azar(['principal', 'cercana', 'jefeBajo', 'jefe', 'duo'])); jefe.pose('hablar'); await decir('jefe', azar(frases.relleno)); } } await esperar(2300); }
  } catch (e) { console.error(e); if (actual) { const a = autos.get(actual.id); if (a) { quitar(a); autos.delete(actual.id); } actual = null; } for (const q of ['#ficha', '#escaner', '#galaxia', '#podio', '#proximos', '#turno', '#salvar', '#mano', '#decide', '#logro', '#previa', '#rebase']) $(q).classList.remove('ver'); for (const g of [...temporales.keys()]) quitarTemporal(g); esconderPoder(false); jefe.grupo.position.copy(PUESTO); jefe.grupo.rotation.y = 0; jefe.gafas = false; zoom.a = zoom.lado = hueco = 0; soltarLeon(); ciudad.barrera.abierta = 0; compas = null; salvando = null; jefe.compas = ciudad.fiesta.pulso = null; etiquetas = true; $('#cartel').className = ''; ambiente(); plano('principal', true); await esperar(500); }
}

/* ---------- preparar todo antes de empezar ---------- */
// Dibuja una vez, tapado por la pantalla de carga, todo lo que puede salir después: así no hay tirones en pleno live.
// Las muestras no se liberan: mientras existan, la tarjeta de video no tiene que preparar otra vez esos dibujos.
const muestras = new THREE.Group();
async function calentar() {
  const u = { id: 'muestra', nombre: 'Ana' }, auto = crearAuto(u, config.siglas), cubo = new THREE.BoxGeometry(1, 1, 1);
  auto.add(crearEtiqueta('Ana', '#1')); muestras.add(auto, crearMuneco('muestra', { mujer: true, uniforme: true, piernas: true, ropa: '#2b4a9e', gafas: false, lentes: true }), crearRetrato(u), crearEmoji('🎉'));
  muestras.add(crearMeteorito(), crearCrater(), crearGuante(), crearTrampilla(), crearCepillo(), ...ANIMALES.map(crearAnimal), crearLeon(), crearEstatua(u, true), crearAlfombra(3, 10), crearHelicoptero(u), crearBus(u), crearTrono(), crearRico(u, true), crearLlave(), crearRey(u));
  for (const m of [new THREE.MeshBasicMaterial({ transparent: true }), new THREE.MeshStandardMaterial({ transparent: true }), new THREE.MeshBasicMaterial()]) muestras.add(new THREE.Mesh(cubo, m)); // humo, chispas y confeti
  escena.add(muestras); const antes = []; escena.traverse(o => { antes.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  try { await render.compileAsync(escena, camara); render.render(escena, camara); }
  finally { for (const [o, v, f] of antes) { o.visible = v; o.frustumCulled = f; } escena.remove(muestras); }
}

/* ---------- bucle ---------- */
const animaciones = new Set(); let reloj = 0, listo = false;
function animar(seg, paso) { return new Promise(fin => animaciones.add({ e: 0, seg, paso, fin })); }
async function ponerSonidos() { await audio.cargarPropios(); if (audio.quiero) audio.musica(audio.quiero, false, true); }
const boton = $('#activar'), completa = () => !CELULAR || sinCompleta || !!document.fullscreenElement, revisar = () => { boton.hidden = audio.activo && completa(); };
let sinCompleta = !document.documentElement.requestFullscreen;
let abierto = false; const arrancar = () => { if (abierto || !listo || !audio.activo) return; abierto = true; audio.musica(NOCHE[modo][2]); situaciones.unshift({ tipo: 'abrir' }); };
addEventListener('pointerdown', () => audio.activar().then(revisar).then(arrancar)); audio.ctx.onstatechange = revisar; revisar();
if (CELULAR) {
  document.body.classList.add('celular'); boton.textContent = '▶️ Toca para empezar';
  // al tocar: pantalla completa, y un video mudo de fondo para que el teléfono no apague la pantalla (sin https no hay otra forma)
  const despierto = Object.assign(document.createElement('video'), { src: 'despierto.webm', loop: true, playsInline: true }); document.body.prepend(despierto);
  const seguir = () => { if (!document.hidden && audio.activo) despierto.play().catch(() => {}); };
  // al volver de TikTok, Chrome puede mostrar otra vez su barra: el botón sale hasta que se toca y todo queda limpio
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) boton.textContent = '👆 Toca para seguir'; revisar(); });
  addEventListener('click', () => { if (!completa()) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { sinCompleta = true; revisar(); }); despierto.play().catch(() => {}); audio.activar().then(revisar).then(arrancar).catch(() => {}); }); // con el dedo, el permiso del sonido llega al soltar
  // por si TikTok no engancha un sonido que ya venía sonando: al volver de prender el live, el juego se abre de nuevo (la cola y los contadores se conservan)
  let salio = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { salio = Date.now(); [...rebases].forEach(sinEscena); guardar(); return; }
    if (abierto && Date.now() - salio > 2500 && (!enVivo || Date.now() - enVivoDesde < 120000)) location.reload();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { audio.activar().catch(() => {}).then(revisar); seguir(); } });
}
// música, efectos y dibujos quedan listos antes del primer cuadro (si algo tarda demasiado, se empieza igual)
await Promise.race([Promise.allSettled([calentar(), ponerSonidos(), ...[...MUESTRAS, ...PUBLICO].map(n => audio.muestra(n))]), esperar(20000)]);
listo = true; $('#carga').classList.add('fuera'); setTimeout(() => $('#carga').remove(), 700);
const cronometro = new THREE.Timer(); cronometro.connect(document);
let anterior = 0;
render.setAnimationLoop(ts => {
  if (ts - anterior < (CELULAR ? 29 : 12.5)) return; anterior = ts; // el live sale a 30 cuadros: dibujar más solo calienta el celular y le quita fuerza a TikTok. En la PC, hasta 60 (hay pantallas de 144)
  medir(ts); cronometro.update(ts); const dt = Math.min(0.1, cronometro.getDelta()); reloj += dt; const t = reloj;
  for (const a of animaciones) { a.e += dt; if (a.paso(Math.min(1, a.e / a.seg), dt) === true || a.e >= a.seg) { animaciones.delete(a); a.fin(); } }
  llevarRitmo(t); ciudad.actualizar(dt, t); moverAutos(dt, t); moverAyudante(dt, t); moverAnimales(dt, t); moverLeon(dt, t); moverPoder(dt, t); efectos.actualizar(dt); perro.userData.actualizar(t); moverPipo(dt, t);
  jefe.boca = hablando === 'jefe' ? audio.nivel(t) : suave(jefe.boca, 0, 14, dt); jefe.actualizar(dt, t);
  moverCamara(dt, t);
  render.render(escena, camara);
});
(function conectar() {
  const w = conexion = new WebSocket(`ws://${location.host}/ws`); let visto = Date.now(), viva = true;
  const otra = () => { if (!viva) return; viva = false; clearInterval(pulso); w.onmessage = null; w.close(); setTimeout(conectar, 1500); };
  const pulso = CELULAR ? setInterval(() => { if (Date.now() - visto > 40000) otra(); }, 4000) : 0; // en la calle la señal se corta sin avisar
  w.onmessage = e => { visto = Date.now(); try { recibir(JSON.parse(e.data)); } catch (x) { console.error(x); } }; w.onclose = otra;
})();
if (new URLSearchParams(location.search).has('pruebas')) window.juego = { FIRME, ponerEstatua, estatuas, guardar, toma, hace, correPipo, opina, decir, audio, plano, PLANOS, perro, pipo, humor: cambiarHumor, escena, camara, fila, autos, jefe, cam, cuenta, render, situaciones, desfilar, darPoder, vecino, muro, logro, bailen, ver: () => ({ poder: poder && [poder.u.nombre, poder.n, Math.round((poder.hasta - Date.now()) / 1000)], libres, vecinos: hoy.vecinos, terminado, cierre, previa, calidad, sombras: sol.castShadow, actual: actual?.nombre, ayudante: ayudante?.u.nombre, humor, modo }) };
for (const e of guardado.estatuas || []) if (Date.now() - e.dia < 12 * 3600e3) ponerEstatua(e.u, e.i, e.dia); // las del live de hoy siguen ahí si se recarga la página
if (guardado.poder?.hasta > Date.now() + 5000) sentar({ ...guardado.poder, ms: guardado.poder.hasta - Date.now() });
pintarHumor(); ambiente(); arrancar(); dirigir();
