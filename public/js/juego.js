import * as THREE from 'three';
import { elegirFinal, FINALES, limpiar, Fila, filtrarMensaje, nombreSeguro, reglaRegalo, fraseVeredicto, siempreAprueba, siempreApruebaFrase, azar } from './logica.js';
import { crearAuto, crearEtiqueta, crearJefe, crearMuneco, crearAnimal, ANIMALES } from './personajes.js';
import { crearCarcel, crearBanos, crearCepillo, crearGuante, crearMeteorito, crearCrater, crearTrampilla, crearEmoji, crearRetrato } from './escenas.js';
import { crearCiudad } from './ciudad.js';
import { Efectos } from './efectos.js';
import { liberar } from './fusion.js';
import { Audio3 } from './audio.js';

const [config, frases] = await Promise.all(['/config.json', '/frases.json'].map(u => fetch(u).then(r => r.json())));
const $ = s => document.querySelector(s), esperar = ms => new Promise(r => setTimeout(r, ms));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- escena ---------- */
const lienzo = $('#lienzo'), render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
render.shadowMap.enabled = true;
const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(48, 9 / 16, 0.1, 400); camara.setViewOffset(540, 960, 0, -78, 540, 960); // la ficha ocupa arriba: la escena baja
escena.add(new THREE.HemisphereLight('#eaf4ff', '#b9a98c', 1.75));
const sol = new THREE.DirectionalLight('#fff1d6', 2.5); sol.position.set(-16, 30, 24); sol.target.position.set(0, 0, -8); sol.castShadow = true;
Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -30, near: 1, far: 90 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04; escena.add(sol, sol.target);
const ciudad = crearCiudad(escena, config), efectos = new Efectos(escena), audio = new Audio3(config);
const jefe = crearJefe(config.siglas); const PUESTO = V(3.55, 0.34, 3.5); jefe.grupo.position.copy(PUESTO);
const carcel = crearCarcel(escena), banos = crearBanos(escena); jefe.gafas = config.gafasDelJefe ? 'puestas' : 0; escena.add(jefe.grupo);

// calidad: 0 completa, 1 sin nitidez extra, 2 sin sombras. En "auto" baja sola si la PC va lenta
let calidad = config.calidad === 'baja' ? 2 : 0, cuadros = 0, desde = 0;
function medir(ts) {
  if (config.calidad !== 'auto' || calidad > 1) return;
  if (document.hidden || !desde || ts - desde > 8000) { desde = ts; cuadros = 0; return; }
  if (++cuadros && ts - desde > 5000) { if (cuadros / (ts - desde) * 1000 < 32 && ts > 12000) { calidad++; ajustar(); } desde = ts; cuadros = 0; }
}
function ajustar() {
  const e = Math.min(innerWidth / 540, innerHeight / 960);
  $('#escenario').style.transform = `scale(${e}) translate(-50%,-50%)`;
  sol.castShadow = calidad < 2;
  render.setPixelRatio(calidad ? 1 : Math.min(2, Math.max(1, e * devicePixelRatio))); render.setSize(540, 960, false);
}
addEventListener('resize', ajustar); ajustar();

/* ---------- cámaras ---------- */
const PLANOS = {
  principal: [V(0.95, 5.1, 18.2), V(0.85, 3.7, 0)], cercana: [V(0.2, 4.7, 16.8), V(0.3, 3.8, 0)],
  jefe: [V(2.72, 4.4, 10.1), V(3.35, 3.85, 3.5)], jefeBajo: [V(1.8, 2.6, 10.8), V(3.35, 3.5, 3.5)], duo: [V(1.8, 4.3, 12.4), V(2.55, 3.6, 2.6)],
  conductor: [V(-0.15, 3.4, 6.7), V(-1.7, 2.7, -1)], barrera: [V(-5.0, 2.4, 14.5), V(-0.9, 3.6, 0)], altura: [V(-1.5, 16, 17), V(-0.6, 0, -8)], fila: [V(1.3, 5.2, 7.2), V(-1.5, 1.6, -14)],
};
const cam = { pos: PLANOS.principal[0].clone(), ver: PLANOS.principal[1].clone(), aPos: PLANOS.principal[0], aVer: PLANOS.principal[1], vel: 3 };
function plano(p, corte = false, vel = 3) {
  [cam.aPos, cam.aVer] = typeof p === 'string' ? PLANOS[p] : p; cam.vel = vel;
  $('#regalos').classList.toggle('fuera', !['principal', 'cercana', 'altura'].includes(p));
  if (corte) { cam.pos.copy(cam.aPos); cam.ver.copy(cam.aVer); }
}

/* ---------- interfaz ---------- */
const guardado = JSON.parse(localStorage.getItem('aduana') || '{}');
const cuenta = { si: guardado.si || 0, no: guardado.no || 0 };
const fila = new Fila(config.maximoEnFila, guardado.placa);
fila.personas = guardado.fila || [];
let likes = guardado.likes || 0, tops = guardado.tops || {};
const guardar = () => localStorage.setItem('aduana', JSON.stringify({ ...cuenta, placa: fila.placa, fila: fila.personas, likes, tops }));
setInterval(guardar, 5000);
function pintarCuenta() { $('#cuenta .esp').textContent = `En cola: ${fila.personas.length}`; $('#cuenta .si').textContent = `Pasan: ${cuenta.si}`; $('#cuenta .no').textContent = `Fuera: ${cuenta.no}`; $('#cuenta .lik').textContent = config.metaLikes ? `❤️ ${likes % config.metaLikes}/${config.metaLikes}` : `❤️ ${likes}`; }
// La inicial queda hasta que la foto carga, y se queda si la foto falla
const ponerFoto = (el, p) => {
  el.textContent = ([...p.nombre][0] || '?').toUpperCase(); el.style.backgroundImage = ''; el.dataset.foto = p.foto; if (!p.foto) return;
  const i = new Image(); i.onload = () => { if (el.dataset.foto === p.foto) { el.textContent = ''; el.style.backgroundImage = `url("${p.foto}")`; } }; i.src = p.foto;
};
const arroba = p => '@' + (p.usuario || p.nombre);
$('#aviso').textContent = config.avisoSuperior; { const [antes, clave, despues] = config.textoInvitacion.split('*'), b = document.createElement('b'); b.textContent = clave || ''; $('#titulo').append(antes, b, despues || ''); }
function destello() { const d = $('#destello'); d.classList.remove('ver'); void d.offsetWidth; d.classList.add('ver'); }
const filas = new Map();
if (config.mostrarPanelRegalos) for (const r of [...config.regalos].sort((a, b) => a.desdeMonedas - b.desdeMonedas)) {
  const d = document.createElement('div'), i = document.createElement('span'), m = document.createElement('small'), b = document.createElement('b');
  i.textContent = r.icono; m.textContent = `${r.desdeMonedas} 🪙`; b.textContent = r.texto; i.append(m); d.append(i, b); $('#regalos').append(d); filas.set(r.texto, d);
} else $('#regalos').hidden = true;
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('#toasts').append(d); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), 4500); }
function huss() { const h = $('#huss'); h.classList.remove('ver'); void h.offsetWidth; h.classList.add('ver'); }
let hablando = null;
async function decir(rol, texto, sub = rol) {
  if (/^(espectador|persona)/.test(rol)) audio.callar();
  const s = $('#subtitulo');
  await audio.decir(rol, texto, () => { hablando = rol; s.className = 'ver ' + sub; s.querySelector('em').textContent = { jefe: 'JEFE', ayudante: 'AYUDANTE', persona: actual ? arroba(actual) : '' }[sub] || ''; s.querySelector('p').textContent = sub === 'motivo' ? `« ${texto} »` : texto; });
  hablando = null; await esperar(180); s.className = '';
}

/* ---------- autos en la fila ---------- */
const autos = new Map(), VISIBLES = 13, PASO = 5.9, X = -1.9, Z = 0.2;
function crearEn(p, z) {
  const g = crearAuto(p, config.siglas); g.position.set(X, 0, z); escena.add(g);
  const e = crearEtiqueta(p.nombre, '', p.foto); e.position.set(0, 4.35, -0.6); g.add(e);
  const a = { g, etiqueta: e, z, salto: 0, libre: false }; autos.set(p.id, a); return a;
}
function quitar(a) { a.retrato?.userData.soltar(); escena.remove(a.g); liberar(a.g); a.etiqueta.userData.soltar(); a.g.userData.placa.material.map.dispose(); a.g.userData.placa.material.dispose(); }
let actual = null, etiquetas = true;
function ordenar() {
  const lista = actual ? [actual, ...fila.personas] : [null, ...fila.personas], vivos = new Set();
  lista.slice(0, VISIBLES).forEach((p, i) => {
    if (!p) return; vivos.add(p.id);
    const z = Z - i * PASO, a = autos.get(p.id) || crearEn(p, Math.min(z, Z - (Math.min(lista.length, VISIBLES) - 1) * PASO) - 9);
    if (z - a.z > PASO * 1.5 && !a.nuevo) a.salto = 1; a.z = z; a.puesto = i;
    a.etiqueta.userData.pintar(i ? `#${i}` : ''); a.etiqueta.visible = etiquetas && i > 0 && i < 6;
  });
  for (const [id, a] of autos) if (!a.libre && !vivos.has(id)) { quitar(a); autos.delete(id); }
  pintarCuenta();
}
const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));
function moverAutos(dt, t) {
  for (const a of autos.values()) {
    if (a.libre) continue;
    if (a.turbo > 0) { a.turbo -= dt; if (a.g.position.z < a.z - 0.5) for (const l of [-0.7, 0.7]) efectos.bocanada(a.g.position.clone().add(V(l, 0.6, -2.5)), { n: 1, radio: 0.55, vida: 0.5, colores: [Math.random() < 0.5 ? '#ff7ad0' : '#ffd0f2'] }); }
    const u = a.g.userData, p = a.g.position, antes = p.z;
    p.z = Math.abs(a.z - p.z) > 0.01 ? p.z + Math.sign(a.z - p.z) * Math.min(Math.abs(a.z - p.z), dt * Math.min(a.salto ? 26 : 9, 1 + Math.abs(a.z - p.z) * 2.4)) : a.z;
    if (a.salto) { const falta = a.z - p.z; p.x = suave(p.x, falta > 3 ? X - 3.4 : X, 7, dt); if (falta < 0.05) a.salto = 0; } else p.x = suave(p.x, X, 6, dt);
    const v = p.z - antes; u.ruedas.forEach(r => { r.rotation.x += v / 0.46; });
    u.cuerpo.position.y = Math.sin(t * 14 + u.fase) * 0.008; u.cuerpo.rotation.x = suave(u.cuerpo.rotation.x, -v / Math.max(dt, 0.001) * 0.006, 6, dt);
    animarConductor(u, t, dt);
  }
}
function animarConductor(u, t, dt) {
  const [b1, b2] = u.conductor.userData.brazos; u.saluda = Math.max(0, u.saluda - dt);
  const s = u.saluda > 0;
  b2.rotation.x = suave(b2.rotation.x, s ? -0.25 : -1.15, 9, dt); b2.rotation.z = suave(b2.rotation.z, s ? 2.5 + Math.sin(t * 13) * 0.4 : 0, 9, dt);
  b1.rotation.x = -1.15; u.conductor.userData.cabeza.rotation.y = Math.sin(t * 0.7 + u.fase) * 0.22; u.conductor.userData.cabeza.rotation.z = s ? Math.sin(t * 6) * 0.08 : 0;
}

/* ---------- ayudante ---------- */
let ayudante = null; const esperaAyudante = [];
const LUGAR = V(1.95, 1.26, 1.1);
function ponerAyudante(u) {
  const m = crearMuneco(u.id, { uniforme: true, piernas: true, pelo: 'boina', ropa: '#1d3478', gafas: false, lentes: true }); m.position.copy(LUGAR); m.position.y = 13; m.scale.setScalar(1.22); escena.add(m);
  const e = crearEtiqueta(u.nombre, 'AYUDANTE', u.foto); e.position.y = 3.0; m.add(e);
  ayudante = { u, m, e, hasta: Date.now() + config.minutosAyudante * 60000, sale: false };
}
function moverAyudante(dt, t) {
  if (!ayudante) return; const { m, e } = ayudante, d = m.userData, meta = ayudante.sale ? 10 : LUGAR.x, dx = meta - m.position.x, anda = Math.abs(dx) > 0.06;
  m.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 4.5); m.position.z = suave(m.position.z, LUGAR.z, 2, dt);
  if (m.position.y > LUGAR.y) { ayudante.vy = (ayudante.vy || 0) - 26 * dt; m.position.y = Math.max(LUGAR.y, m.position.y + ayudante.vy * dt); if (m.position.y === LUGAR.y) { audio.efecto('sello'); efectos.temblor = 0.5; efectos.bocanada(V(LUGAR.x, 0.5, LUGAR.z), { n: 10, radio: 1.1, vida: 0.7 }); } }
  m.rotation.y = suave(m.rotation.y, anda ? Math.sign(dx) * 1.4 : hablando === 'jefe' ? 0.55 : -0.15, 6, dt);
  const s = anda ? Math.sin(t * 10) * 0.6 : 0; d.piernas[0].rotation.x = s; d.piernas[1].rotation.x = -s;
  d.brazos[0].rotation.x = anda ? -s : -0.8 + Math.sin(t * 2) * 0.1; d.brazos[1].rotation.x = anda ? s : hablando === 'ayudante' ? -1.5 + Math.sin(t * 9) * 0.3 : -0.5; d.cabeza.rotation.y = Math.sin(t * 0.8) * 0.18;
  const q = Math.max(0, Math.ceil((ayudante.hasta - Date.now()) / 1000)); e.userData.pintar(`AYUDANTE ${String(Math.floor(q / 60)).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`);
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
const situaciones = [], gracias = []; let pausa = false;
const preparar = u => ({ id: String(u?.id || u?.nombre || 'x').slice(0, 64), nombre: nombreSeguro(u?.nombre || '', config), usuario: u?.usuario ? nombreSeguro(u.usuario, config) : '', foto: u?.foto ? (u.foto.startsWith('/') ? u.foto : `/foto?url=${encodeURIComponent(u.foto)}`) : '' });
function recibir(m) {
  if (m.tipo === 'chat') { const motivo = filtrarMensaje(m.texto, config), u = preparar(m.usuario); if (motivo && u.id !== actual?.id) { const nuevo = fila.indice(u.id) < 0; if (fila.entrar(u, motivo) && nuevo && fila.personas.length > 1) toast(`🚗 ${u.nombre} · puesto ${fila.personas.length}`); ordenar(); } }
  else if (m.tipo === 'ia') iaActiva = m.activa;
  else if (m.tipo === 'elegidas') { for (const p of fila.personas) if (Object.hasOwn(m.elegidas, p.id)) p.elegida = m.elegidas[p.id]; }
  else if (m.tipo === 'regalo') regalo(preparar(m.usuario), Math.max(1, Math.floor(+m.monedas) || 1), Math.min(9999, Math.max(1, Math.floor(+m.cantidad) || 1)), String(m.regalo || ''));
  else if (m.tipo === 'like') meGusta(Math.min(500, Math.max(1, Math.floor(+m.cantidad) || 1)));
  else if (m.tipo === 'seguidor') { toast(`➕ ${preparar(m.usuario).nombre} te sigue`); agradecer('seguidor'); }
  else if (m.tipo === 'situacion') { const [n, x] = String(m.nombre).split(':'); if (n === 'final') { if (FINALES.includes(x)) forzados.push(x); } else situaciones.push({ tipo: n }); }
  else if (m.tipo === 'orden') {
    if (m.nombre === 'pausa') pausa = !pausa;
    if (m.nombre === 'reiniciar') { cuenta.si = cuenta.no = likes = 0; tops = {}; fila.vaciar(); ordenar(); guardar(); }
  }
}
function agradecer(clave) { if (gracias.length < 2 && !gracias.includes(clave)) gracias.push(clave); }
const forzados = [];
// La IA prepara las respuestas de quienes esperan; si no llega a tiempo, responde el banco por temas
let iaActiva = false, conexion = null;
setInterval(() => {
  if (!iaActiva || conexion?.readyState !== 1) return; const faltan = fila.personas.slice(0, 60).filter(p => p.motivo && !p.pedida).slice(0, 15); if (!faltan.length) return;
  for (const p of faltan) p.pedida = true; conexion.send(JSON.stringify({ tipo: 'elegir', mensajes: faltan.map(p => ({ id: p.id, texto: p.motivo })) }));
}, 15000);
function meGusta(n) { if (!config.metaLikes) return; const antes = Math.floor(likes / config.metaLikes); likes += n; if (Math.floor(likes / config.metaLikes) > antes && !situaciones.some(s => s.tipo === 'lluvia')) situaciones.push({ tipo: 'lluvia' }); pintarCuenta(); }
const grandes = []; let mostrando = false;
async function anunciar(u, r) {
  grandes.push([u, r]); if (grandes.length > 6) grandes.shift(); if (mostrando) return; mostrando = true;
  while (grandes.length) { const [p, q] = grandes.shift(), g = $('#granRegalo'); ponerFoto(g.querySelector('.foto'), p); g.querySelector('i').textContent = `${q.icono} ${q.titulo}`; g.querySelector('b').textContent = p.nombre; g.querySelector('span').textContent = q.texto; g.classList.add('ver'); await esperar(3200); g.classList.remove('ver'); await esperar(350); }
  mostrando = false;
}
function regalo(u, monedas, cantidad, nombre) {
  const r = reglaRegalo(monedas, config.regalos, nombre); if (!r) return;
  const top = tops[u.id] ||= { nombre: u.nombre, foto: u.foto, monedas: 0 }; top.monedas += monedas * cantidad; if (u.foto) top.foto = u.foto;
  const orden = Object.entries(tops); if (orden.length > 200) tops = Object.fromEntries(orden.sort((a, b) => b[1].monedas - a[1].monedas).slice(0, 100));
  if (r.accion !== 'adelantar' || r.puestos > 1) anunciar(u, r);
  audio.efecto('regalo'); const f = filas.get(r.texto); if (f) { f.classList.remove('pulso'); void f.offsetWidth; f.classList.add('pulso'); }
  if (r.accion === 'ayudante') { for (let i = 0; i < Math.min(cantidad, 6); i++) esperaAyudante.push(u); return; }
  if (u.id === actual?.id) return void toast(`${r.icono} ¡Gracias, ${u.nombre}!`);
  fila.entrar(u, '');
  if (r.accion === 'destruir') { situaciones.unshift({ tipo: 'destruir', u }); return; }
  const n = r.accion === 'primero' ? fila.primero(u.id) : fila.adelantar(u.id, r.puestos * cantidad);
  ordenar(); const a = autos.get(u.id); if (a) { a.g.userData.saluda = 3; if (r.accion === 'primero') { a.turbo = 3; audio.efecto('turbo'); } a.g.userData.conductor.userData.expresion('risa'); efectos.chispas(a.g.position.clone().setY(3), ['#ff5c93', '#ffd23a', '#fff'], 16, 6); }
  toast(`${r.icono} ${u.nombre} ${r.accion === 'primero' ? 'pasa al frente' : n ? `avanza ${n} ${n === 1 ? 'puesto' : 'puestos'}` : 'está primero'}`);
  agradecer(r.accion === 'primero' ? 'graciasPrimero' : r.puestos >= 5 ? 'graciasRosa5' : 'graciasRosa');
}

/* ---------- finales para los rechazados ---------- */
const COMIDAS = { papa: '🍟', pizza: '🍕', dinero: '💵', plata: '💵', flor: '🌹', dona: '🍩', taco: '🌮', pollo: '🍗', helado: '🍦', gato: '🐱' };
const LAR = [V(1.1, 5.4, 13.4), V(0, 3.4, -1)];
function enDecorado(d, [pos, ver], corte = true) { plano([pos.clone().add(d.g.position), ver.clone().add(d.g.position)], corte, 1.4); }
const presos = [];
const RECHAZOS = {
  async animal(p, a, c) {
    c.expresion('triste'); await esperar(500); a.libre = true; audio.efecto('magia'); efectos.magia(V(X, 1.6, Z + 0.4)); await esperar(170); quitar(a); autos.delete(p.id);
    const tipo = azar(ANIMALES); soltarAnimal(tipo, X, Z + 1.6, -13); await esperar(900); huss(); jefe.animo('feliz'); jefe.pose('cruzado');
    await decir('jefe', azar(Math.random() < 0.65 ? frases.animal[tipo] : frases.animal.general));
  },
  async guante(p, a, c) {
    c.expresion('sorpresa'); jefe.pose('hablar'); jefe.animo('feliz'); const g = crearGuante(); g.position.set(X, 1.9, 13); g.scale.setScalar(1.25); escena.add(g); plano('principal', false);
    await animar(0.7, k => { g.position.z = 15 - k * 1.5; }); await animar(0.2, k => { g.position.z = 13.5 - k * 10.6; });
    audio.efecto('golpe'); efectos.temblor = 0.9; efectos.chispas(V(X, 2, 2.6), ['#ffffff', '#ffe94a', '#ff5a5a'], 40, 13); huss(); a.libre = true; a.retrato.visible = false;
    animar(0.9, k => { g.position.z = 2.9 + k * 14; }).then(() => { escena.remove(g); liberar(g); });
    let vy = 17; const vuelo = animar(2.5, (k, dt) => { vy -= 8 * dt; a.g.position.y += vy * dt; a.g.position.z -= dt * 34; a.g.position.x += dt * 1.2; a.g.rotation.x -= dt * 7; a.g.rotation.z += dt * 3; });
    await decir('jefe', azar(frases.guante)); await vuelo; efectos.bocanada(a.g.position, { n: 5, radio: 2.5, vida: 0.7, colores: ['#ffffff', '#ffe94a'] });
  },
  async cerdo(p, a, c) {
    c.expresion('triste'); plano('conductor', true, 1); await esperar(500); audio.efecto('magia'); efectos.magia(a.g.position.clone().add(V(0, 3, 0.2))); await esperar(180);
    a.g.userData.conductor.visible = false; const cerdo = crearAnimal('cerdo'); cerdo.position.set(0, 1.0, -0.9); cerdo.scale.setScalar(1.15); a.g.userData.cuerpo.add(cerdo); a.retrato.visible = false; await esperar(500); audio.efecto('cerdo'); huss(); jefe.animo('feliz');
    await decir('jefe', azar(frases.cerdo)); plano('principal', true); a.retrato.visible = true; audio.efecto('motor'); a.libre = true; let v = 1;
    await animar(1.9, (k, dt) => { v += dt * 9; a.g.rotation.y = -Math.min(1, k * 2) * 1.35; a.g.position.x -= Math.sin(-a.g.rotation.y) * v * dt; a.g.position.z += Math.cos(a.g.rotation.y) * v * dt * 0.35; cerdo.rotation.z = Math.sin(reloj * 14) * 0.1; });
  },
  async carcel(p, a, c) {
    const e = $('#escaner'); $('#ficha').classList.remove('ver'); a.retrato.visible = false; plano([V(X, 3.5, 6.2), V(X + 0.05, 3.15, -0.6)], true, 1); e.className = 'ver'; e.querySelector('em').textContent = 'ESCANEANDO…'; audio.efecto('escaner'); await esperar(1500);
    e.className = 'ver mal'; e.querySelector('em').textContent = 'CARA NO VÁLIDA'; audio.efecto('error'); c.expresion('sorpresa'); await decir('jefe', azar(frases.carcel)); e.className = '';
    const t = crearTrampilla(); t.position.set(X, 0.03, Z); escena.add(t); plano('altura', true, 1); plano([V(1.5, 9, 10.5), V(X, 0.5, 0)], true, 1); a.libre = true; await esperar(350); audio.efecto('caida'); await animar(0.9, k => { a.g.position.y = -k * k * 8; a.g.rotation.x = k * 0.5; a.g.scale.setScalar(1 - k * 0.45); }); a.g.visible = false; escena.remove(t); liberar(t);
    const m = crearMuneco(p.id, { piernas: true, ropa: '#ff7a1a', preso: true }), r = crearRetrato(p, `PRESO ${p.placa}`), n = presos.length; carcel.g.add(m); m.scale.setScalar(1.35); r.position.set(0, 3.75, 0); r.scale.multiplyScalar(0.66); m.add(r);
    presos.forEach((q, i) => { q.m.position.set([-4.7, 4.7, -2.6][i % 3], 1.32, -2.7 - (i > 1 ? 0.6 : 0)); q.r.scale.set(1.5, 1.86, 1); q.r.position.y = 3.2; }); presos.push({ m, r }); if (presos.length > 3) { const v = presos.shift(); carcel.g.remove(v.m); v.r.userData.soltar(); liberar(v.m); }
    m.position.set(0, 12, 0); m.userData.expresion('sorpresa'); carcel.reja.position.x = 14; jefe.grupo.position.copy(carcel.g.position).add(V(2.75, 0.1, 0.6)); jefe.mirar(-0.7); jefe.pose('cruzado'); enDecorado(carcel, [V(0.9, 5.2, 16), V(0.25, 3.5, -1)]);
    await animar(0.55, k => { m.position.y = 12 - k * k * 10.68; }); audio.efecto('sello'); efectos.temblor = 0.6; efectos.bocanada(carcel.g.position.clone().add(V(0, 0.4, 0.3)), { n: 12, radio: 1.3, vida: 0.8, colores: ['#d5d8df'] });
    await animar(0.5, k => { carcel.reja.position.x = 14 * (1 - k * k); }); audio.efecto('reja'); efectos.temblor = 0.5; m.userData.expresion('triste'); const llora = animar(4, () => { const b = m.userData.brazos; b[0].rotation.x = b[1].rotation.x = -1.7 + Math.sin(reloj * 9) * 0.35; });
    await decir('jefe', azar(frases.carcelDentro)); await llora; jefe.grupo.position.copy(PUESTO); plano('principal', true);
  },
  async banos(p, a, c) {
    c.expresion('sorpresa'); plano('duo', true); jefe.pose('hablar'); jefe.animo('feliz'); await decir('jefe', azar(frases.banos)); a.retrato.visible = false; destello(); a.libre = true; a.g.visible = false;
    const m = crearMuneco(p.id, { piernas: true }), r = crearRetrato(p, 'LIMPIABAÑOS'), z = crearCepillo(); banos.g.add(m); m.scale.setScalar(1.4); m.position.set(1.15, 1.36, 0.6); r.position.set(-1.75, 2.3, 0.2); r.scale.multiplyScalar(0.78); m.add(r); z.position.set(0, -1.0, 0.25); z.rotation.x = 0.5; m.userData.brazos[1].add(z);
    m.userData.expresion('triste'); enDecorado(banos, LAR); audio.efecto('burbujas'); $('#ficha').classList.remove('ver'); let resto = 0;
    const frota = animar(5.2, (k, dt) => { m.userData.brazos[1].rotation.x = -1.1 + Math.sin(reloj * 13) * 0.45; m.userData.brazos[1].rotation.z = Math.sin(reloj * 7) * 0.3; m.rotation.y = Math.sin(reloj * 1.6) * 0.35; resto += dt; if (resto > 0.13) { resto = 0; burbuja(banos.g.position.clone().add(V((Math.random() - 0.5) * 9, 0.3, 1 + Math.random() * 3))); } });
    await decir('jefe', azar(frases.banosDentro)); m.userData.expresion('aburrido'); audio.efecto('burbujas'); await frota; banos.g.remove(m); r.userData.soltar(); liberar(m); plano('principal', true);
  },
};
const esferaB = new THREE.SphereGeometry(1, 18, 14);
function burbuja(pos) { const m = new THREE.Mesh(esferaB, new THREE.MeshStandardMaterial({ color: '#d9fbff', transparent: true, opacity: 0.5, roughness: 0.05, emissive: '#7fdcf0', emissiveIntensity: 0.25 })), s = 0.15 + Math.random() * 0.4, v = 1.5 + Math.random() * 1.6; m.position.copy(pos); efectos.agregar(m, 2.6, (k, dt) => { m.position.y += v * dt; m.position.x += Math.sin(reloj * 3 + s * 20) * dt * 0.5; m.scale.setScalar(k > 0.95 ? s * 1.4 : s); }); }

/* ---------- eventos del público ---------- */
async function lluvia(que) {
  const e = que || azar(['🍟', '🍕', '🍩', '💵', '🌹']); plano('principal', true); jefe.animo('feliz'); jefe.pose('hablar'); jefe.mirar(-0.2, -0.2); audio.efecto('aprobado');
  for (const a of autos.values()) { a.g.userData.saluda = 6; a.g.userData.conductor.userData.expresion('risa'); } let resto = 0;
  const cae = animar(6, (k, dt) => { resto += dt; while (resto > 0.045 && k < 0.8) { resto -= 0.045; const s = crearEmoji(e, 0.9 + Math.random() * 0.7); s.position.set(-9 + Math.random() * 16, 13, -14 + Math.random() * 24); let vy = -4; efectos.agregar(s, 2.6, (q, d) => { vy -= 12 * d; s.position.y += vy * d; if (s.position.y < 0.5) { s.position.y = 0.5; vy *= -0.45; } s.material.rotation += d * 2; s.material.opacity = q > 0.8 ? (1 - q) * 5 : 1; }); } });
  await decir('jefe', azar(frases.lluvia)); plano('altura', false, 1); await cae;
}
async function podio() {
  const t = Object.values(tops).sort((a, b) => b.monedas - a.monedas).slice(0, 3); if (!t.length) return; const d = $('#podio > div'); d.replaceChildren(...t.map((x, i) => { const s = document.createElement('section'), f = document.createElement('div'), b = document.createElement('b'), m = document.createElement('small'); f.className = 'foto'; ponerFoto(f, x); b.textContent = `${['🥇', '🥈', '🥉'][i]} ${x.nombre}`; m.textContent = `${x.monedas} 🪙`; s.append(f, b, m); return s; }));
  plano('principal'); jefe.pose('hablar'); jefe.animo('feliz'); $('#podio').classList.add('ver'); audio.efecto('aprobado'); efectos.confeti(V(0, 5, 3)); await decir('jefe', azar(frases.podio)); await esperar(1600); $('#podio').classList.remove('ver');
}

/* ---------- director: decide qué escena toca ---------- */
async function atender(p) {
  actual = p; ordenar(); const a = autos.get(p.id), motivo = p.motivo || 'Vengo con un regalo'; a.etiqueta.visible = false; const retrato = crearRetrato(p); retrato.position.set(0, 6.1, -0.7); retrato.visible = false; a.g.add(retrato); a.retrato = retrato; const azarU = [...p.id].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 997, 7), generos = config.voces.persona, vozP = azarU % generos.length;
  const suyas = config.voces.espectador.flatMap((v, i) => v.genero === generos[vozP].genero ? [i] : []), vozU = 'espectador' + (suyas.length ? suyas[Math.floor(azarU / 2) % suyas.length] : azarU);
  plano(azar(['principal', 'cercana', 'barrera']), Math.random() < 0.35); jefe.mirar(-0.55, 0.1); jefe.pose('leer'); jefe.animo('serio');
  const f = $('#ficha'), s = $('#sello'); s.className = ''; f.classList.remove('libre'); ponerFoto(f.querySelector('.foto'), p); f.querySelector('header em').textContent = `N.º ${p.placa}`; f.querySelector('.datos b').textContent = arroba(p); const dm = f.querySelector('.datos span'); dm.textContent = `« ${motivo} »`; dm.className = motivo.length > 55 ? 'largo' : '';
  for (let i = 0; i < 40 && a.g.position.z < Z - 0.5; i++) await esperar(100);
  f.classList.add('ver'); a.g.userData.saluda = 2.5; const c = a.g.userData.conductor.userData; c.expresion('habla');
  await esperar(350); if (Math.random() < 0.5) { plano('conductor', true); cam.vel = 1; retrato.visible = false; }
  if (config.leerMotivoEnVoz) await decir(vozU, motivo, 'motivo'); else { const q = $('#subtitulo'); q.className = 'ver motivo'; q.querySelector('em').textContent = ''; q.querySelector('p').textContent = `« ${motivo} »`; await esperar(2200); q.className = ''; }
  const forzado = forzados.shift(), si = !forzado && (siempreAprueba(motivo, frases) || siempreApruebaFrase(p.elegida?.si, frases) || Math.random() < config.probabilidadAprobar); c.expresion('sorpresa');
  plano(azar(['jefe', 'jefe', 'jefeBajo']), true); jefe.pose(si ? 'hablar' : 'dedo'); jefe.mirar(-0.15); jefe.animo(si ? 'feliz' : 'enojado'); if (jefe.gafas) jefe.gafas = 'bajas'; retrato.visible = false; await esperar(300);
  const final = si ? 'pasa' : forzado || elegirFinal(motivo, frases);
  await decir('jefe', p.elegida?.[si ? 'si' : 'no'] || fraseVeredicto(motivo, si, frases)); if (jefe.gafas) jefe.gafas = 'puestas';
  jefe.pose('mazoArriba'); await esperar(420); jefe.pose('mazoAbajo'); audio.efecto('mazo'); await esperar(110);
  s.textContent = si ? 'APROBADO' : 'RECHAZADO'; s.className = `ver ${si ? 'si' : 'no'}`; audio.efecto('sello'); efectos.temblor = 0.3; cuenta[si ? 'si' : 'no']++; pintarCuenta(); await esperar(750);
  plano('principal', true); jefe.mirar(-0.6); jefe.pose(si ? 'senalar' : 'cruzado'); c.expresion('habla'); a.g.userData.saluda = 1.5; const reaccion = decir('persona' + vozP, azar(si ? frases.personaSi : frases.personaNo), 'persona'); if (!si) await reaccion;
  if (si) {
    c.expresion('risa'); a.g.userData.saluda = 4; ciudad.barrera.abierta = 1; audio.efecto('aprobado'); efectos.confeti(V(X, 3, 3)); await esperar(700); audio.efecto('motor'); a.libre = true; retrato.visible = true;
    let v = 2; await animar(2.1, (k, dt) => { v += dt * 9; a.g.position.z += v * dt; a.g.position.x -= dt * k * 3.4; a.g.rotation.y = -k * 0.22; a.g.userData.ruedas.forEach(r => { r.rotation.x += v * dt * 2; }); animarConductor(a.g.userData, reloj, dt); });
    ciudad.barrera.abierta = 0; await reaccion;
    const llueve = Object.entries(COMIDAS).find(([k]) => limpiar(motivo).includes(k)); if (/lluev|lluvia/.test(limpiar(motivo))) situaciones.push({ tipo: 'lluvia', que: llueve?.[1] });
  } else await RECHAZOS[final](p, a, c);
  if (a.g.parent) quitar(a); if (autos.get(p.id) === a) autos.delete(p.id);
  actual = null; f.classList.remove('ver'); ordenar(); guardar();
}
async function destruir(u) {
  ciudad.cielo(true); sol.color.set('#ff8a4a'); audio.efecto('alarma'); jefe.pose('senalar'); jefe.animo('enojado'); jefe.mirar(-0.5, -0.35); for (const a of autos.values()) a.g.userData.conductor.userData.expresion('sorpresa');
  const met = crearMeteorito(), desde = V(-9, 46, -70), hasta = V(X, 1.5, -10); met.position.copy(desde); escena.add(met); plano([V(2.4, 4.4, 12.5), V(-1.6, 7.2, -14)], true, 1); const cae = animar(3, (k, dt) => { const q = k * k; met.position.lerpVectors(desde, hasta, q); met.rotation.x += dt * 3; met.rotation.y += dt * 2; efectos.temblor = Math.max(efectos.temblor, k * 0.25); if (Math.random() < 0.7) efectos.bocanada(met.position.clone().add(V(0, 2, -1)), { n: 1, radio: 2.4, vida: 0.7, colores: [Math.random() < 0.5 ? '#ff8a1f' : '#ffd23a'] }); });
  await decir('jefe', azar(frases.meteoritoLlega)); await cae; escena.remove(met); destello(); audio.efecto('explosion'); efectos.fuego(hasta); efectos.temblor = 1.6; const crater = crearCrater(); crater.position.set(X, 0.05, -9); escena.add(crater);
  const fuera = [...autos.entries()].filter(([id]) => id !== u?.id && id !== actual?.id).sort((a, b) => b[1].z - a[1].z);
  fila.vaciar(u?.id); fuera.forEach(([, a]) => { a.libre = true; });
  for (const [id, a] of fuera) {
    autos.delete(id); efectos.fuego(a.g.position.clone().setY(1.3)); audio.efecto('explosion'); a.etiqueta.visible = false; const vx = (Math.random() - 0.5) * 10; let vy = 11 + Math.random() * 6; const g = a.g; g.userData.conductor.userData.expresion('sorpresa');
    animar(2.4, (k, dt) => { vy -= 15 * dt; g.position.y = Math.max(0, g.position.y + vy * dt); g.position.x += vx * dt; g.rotation.x += dt * 4; g.rotation.z += vx * dt * 0.3; }).then(() => { efectos.bocanada(g.position, { n: 5, radio: 0.9, vida: 0.6 }); quitar(a); });
    await esperar(110);
  }
  await esperar(1700); ciudad.cielo(false); sol.color.set('#fff1d6'); jefe.mirar(-0.4); jefe.pose('cruzado'); jefe.animo('feliz'); plano('principal', true); await decir('jefe', azar(frases.destruir)); escena.remove(crater); crater.material.map.dispose(); crater.material.dispose(); ordenar(); guardar(); plano('principal');
}
async function recorrido() {
  jefe.pose('hablar'); plano('fila', true, 1.5); const voz = decir('jefe', azar(frases.recorridoInicio)); await esperar(1100); $('#proximos').classList.add('ver');
  const n = Math.min(5, fila.personas.length), t = $('#turno'); etiquetas = false; ordenar();
  for (let i = 0; i < n; i++) {
    const p = fila.personas[i], a = p && autos.get(p.id); if (!a) continue; const z = a.z;
    plano([V(X + 3.0, 3.3, z + 4.7), V(X + 0.15, 2.5, z - 0.6)], i === 0, 5); audio.efecto(i % 2 ? 'bocina' : ''); if (i % 2) huss();
    const c = a.g.userData.conductor.userData; c.expresion('sorpresa'); ponerFoto(t.querySelector('.foto'), p); t.querySelector('i').textContent = `#${i + 1}`; t.querySelector('b').textContent = p.nombre; await esperar(420); t.classList.add('ver'); c.expresion('risa'); a.g.userData.saluda = 1.6; await esperar(1500); t.classList.remove('ver'); c.expresion('feliz');
  }
  $('#proximos').classList.remove('ver'); etiquetas = true; ordenar(); await voz; plano('fila', false, 3); await decir('jefe', azar(frases.recorridoFin)); plano('principal', false, 2.4);
}
// Tomas cortas entre persona y persona: recorren la cola desde distintos ángulos
async function toma() {
  const n = Math.min(VISIBLES, fila.personas.length), fin = Z - n * PASO, medio = (Z + fin) / 2; if (n < 3) return;
  const [de, a, seg] = azar([
    [[V(X + 3.4, 2.6, Z + 5), V(X, 2.2, Z - 4)], [V(X + 3.4, 2.6, fin + 7), V(X, 2.2, fin - 2)], 4.2],
    [[V(X - 3.4, 2.5, fin + 7), V(X, 2.2, fin - 2)], [V(X - 3.4, 2.9, Z + 5), V(X, 2.3, Z - 4)], 4.2],
    [[V(X, 20, medio + 7), V(X, 0, medio)], [V(X + 5, 12, Z + 9), V(X, 1, Z - 8)], 3.8],
    [[V(X + 0.2, 1.1, Z + 9), V(X, 2.4, Z)], [V(X + 0.2, 7.5, Z + 8), V(X, 1.2, medio)], 3.6],
    [[V(X + 9, 7, fin), V(X, 1.5, medio)], [V(X + 4, 5, Z + 11), V(X, 2, Z - 6)], 4],
  ]);
  $('#ficha').classList.remove('ver'); for (const x of autos.values()) x.g.userData.saluda = seg; if (Math.random() < 0.5) { huss(); audio.efecto('bocina'); }
  const p = V(0, 0, 0), v = V(0, 0, 0); await animar(seg, k => { const q = k * k * (3 - 2 * k); p.lerpVectors(de[0], a[0], q); v.lerpVectors(de[1], a[1], q); plano([p.clone(), v.clone()], true); }); plano('principal', true);
}
async function animalCruza() { const t = azar(ANIMALES); soltarAnimal(t, 1.6, 7.3, -13, 0.5); plano('barrera', true, 1.5); await esperar(700); huss(); jefe.mirar(-0.4); await decir('jefe', azar([...frases.animal[t], ...frases.animal.general])); await esperar(900); plano('principal'); }
async function cambioAyudante() {
  if (ayudante && (Date.now() >= ayudante.hasta)) { plano('duo', true, 2); jefe.mirar(-0.9); jefe.pose('senalar'); ayudante.m.userData.expresion('triste'); await decir('jefe', azar(frases.ayudanteSeVa)); ayudante.m.userData.expresion('habla'); await decir('ayudante', azar(frases.ayudanteResponde)); ayudante.sale = true; await esperar(2700); escena.remove(ayudante.m); liberar(ayudante.m); ayudante.e.userData.soltar(); ayudante = null; plano('principal'); }
  if (ayudante && esperaAyudante[0]?.id === ayudante.u.id) { esperaAyudante.shift(); ayudante.hasta += config.minutosAyudante * 60000; }
  if (!ayudante && esperaAyudante.length) { const u = esperaAyudante.shift(), g = $('#galaxia'); ponerFoto(g.querySelector('.foto'), u); g.querySelector('b').textContent = `${u.nombre} ES EL AGENTE`; g.classList.add('ver'); audio.efecto('galaxia'); await esperar(2700); plano('duo', true, 2); g.classList.remove('ver'); ponerAyudante(u); await esperar(1100); jefe.mirar(-0.3); jefe.pose('hablar'); jefe.animo('feliz'); efectos.confeti(V(2.5, 4, 2)); audio.efecto('aprobado'); await decir('jefe', azar(frases.ayudanteLlega)); await esperar(600); ayudante.m.userData.expresion('habla'); await decir('ayudante', azar(frases.ayudanteResponde)); ayudante.m.userData.expresion('feliz'); plano('principal'); }
}
async function dirigir() {
  let casos = 0, ocio = 0, vueltas = 0; ordenar();
  for (;;) try {
    if (pausa) { await esperar(300); continue; }
    await cambioAyudante();
    const s = situaciones.shift();
    if (s?.tipo === 'destruir') { await destruir(s.u); continue; }
    if (s?.tipo === 'lluvia') { await lluvia(s.que); continue; }
    if (s?.tipo === 'podio') { await podio(); continue; }
    if (s?.tipo === 'animal') { await animalCruza(); continue; }
    if (s?.tipo === 'toma') { await toma(); continue; }
    if (s?.tipo === 'recorrido' && fila.personas.length) { await recorrido(); continue; }
    if (gracias.length) { jefe.pose('hablar'); jefe.animo('feliz'); jefe.mirar(-0.1); const g = gracias.shift(); plano(azar(g.startsWith('graciasRosa') && fila.personas.length > 2 ? ['altura', 'principal'] : ['principal', 'cercana', 'duo'])); await decir('jefe', azar(frases[g])); }
    if (casos >= config.casosEntreRecorridos) { casos = 0; if (fila.personas.length >= 2) { await recorrido(); if (++vueltas % 2 === 0) await podio(); continue; } }
    const p = fila.siguiente();
    if (p) { casos++; ocio = 0; await atender(p); if (Math.random() < 0.12) await animalCruza(); else if (casos < config.casosEntreRecorridos && Math.random() < config.probabilidadToma) await toma(); }
    else { $('#ficha').classList.add('libre', 'ver'); $('#sello').className = ''; jefe.pose(azar(['quieto', 'cruzado'])); jefe.animo('aburrido'); jefe.mirar(Math.random() - 0.6); if (ocio++ % 6 === 0) { plano(azar(['principal', 'cercana', 'jefeBajo', 'altura'])); jefe.pose('hablar'); await decir('jefe', azar(frases.relleno)); } await esperar(1500); }
  } catch (e) { console.error(e); if (actual) { const a = autos.get(actual.id); if (a) { quitar(a); autos.delete(actual.id); } actual = null; } for (const q of ['#ficha', '#escaner', '#galaxia', '#podio', '#proximos', '#turno']) $(q).classList.remove('ver'); jefe.grupo.position.copy(PUESTO); ciudad.cielo(false); sol.color.set('#fff1d6'); plano('principal', true); await esperar(500); }
}

/* ---------- bucle ---------- */
const animaciones = new Set(); let reloj = 0;
function animar(seg, paso) { return new Promise(fin => animaciones.add({ e: 0, seg, paso, fin })); }
const cronometro = new THREE.Timer(); cronometro.connect(document);
render.setAnimationLoop(ts => {
  medir(ts); cronometro.update(ts); const dt = Math.min(0.1, cronometro.getDelta()); reloj += dt; const t = reloj;
  for (const a of animaciones) { a.e += dt; a.paso(Math.min(1, a.e / a.seg), dt); if (a.e >= a.seg) { animaciones.delete(a); a.fin(); } }
  ciudad.actualizar(dt, t); moverAutos(dt, t); moverAyudante(dt, t); moverAnimales(dt, t); efectos.actualizar(dt);
  jefe.boca = hablando === 'jefe' ? audio.nivel(t) : suave(jefe.boca, 0, 14, dt); jefe.actualizar(dt, t);
  const k = 1 - Math.exp(-dt * cam.vel); cam.pos.lerp(cam.aPos, k); cam.ver.lerp(cam.aVer, k); const q = efectos.temblor;
  camara.position.set(cam.pos.x + Math.sin(t * 0.5) * 0.1 + (Math.random() - 0.5) * q, cam.pos.y + Math.sin(t * 0.7) * 0.06 + (Math.random() - 0.5) * q, cam.pos.z); camara.lookAt(cam.ver);
  render.render(escena, camara);
});

const boton = $('#activar'), revisar = () => { boton.hidden = audio.activo; };
addEventListener('pointerdown', () => audio.activar().then(revisar)); audio.ctx.onstatechange = revisar; revisar();
(function conectar() { const w = conexion = new WebSocket(`ws://${location.host}/ws`); w.onmessage = e => { try { recibir(JSON.parse(e.data)); } catch (x) { console.error(x); } }; w.onclose = () => setTimeout(conectar, 1500); })();
if (new URLSearchParams(location.search).has('pruebas')) window.juego = { plano, fila, autos, jefe, cam, cuenta, render, ver: () => ({ calidad, sombras: sol.castShadow, actual: actual?.nombre, ayudante: ayudante?.u.nombre }) };
dirigir();
