import * as THREE from 'three';
import { Fila, filtrarMensaje, nombreSeguro, reglaRegalo, fraseVeredicto, azar } from './logica.js';
import { crearAuto, crearEtiqueta, crearJefe, crearMuneco, crearAnimal, ANIMALES } from './personajes.js';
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
const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(48, 9 / 16, 0.1, 400);
escena.add(new THREE.HemisphereLight('#eaf4ff', '#b9a98c', 1.75));
const sol = new THREE.DirectionalLight('#fff1d6', 2.5); sol.position.set(-16, 30, 24); sol.target.position.set(0, 0, -8); sol.castShadow = true;
Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -30, near: 1, far: 90 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04; escena.add(sol, sol.target);
const ciudad = crearCiudad(escena, config), efectos = new Efectos(escena), audio = new Audio3(config);
const jefe = crearJefe(config.siglas); jefe.grupo.position.set(3.55, 0.34, 3.5); escena.add(jefe.grupo);

function ajustar() {
  const e = Math.min(innerWidth / 540, innerHeight / 960);
  $('#escenario').style.transform = `scale(${e}) translate(-50%,-50%)`;
  render.setPixelRatio(Math.min(2, Math.max(1, e * devicePixelRatio))); render.setSize(540, 960, false);
}
addEventListener('resize', ajustar); ajustar();

/* ---------- cámaras ---------- */
const PLANOS = {
  principal: [V(0.95, 5.1, 18.2), V(0.85, 3.7, 0)], cercana: [V(0.7, 4.6, 16), V(1.05, 3.5, 0)],
  jefe: [V(2.75, 4.3, 9.6), V(3.35, 3.75, 3.5)], jefeBajo: [V(1.9, 2.5, 10.3), V(3.35, 3.4, 3.5)], duo: [V(1.9, 4.0, 11.6), V(2.65, 3.0, 2.6)],
  conductor: [V(-0.2, 3.2, 6.0), V(-1.7, 2.25, -1)], barrera: [V(-5.8, 2.1, 12.5), V(-0.4, 2.3, 0)], altura: [V(-1.5, 16, 17), V(-0.6, 0, -8)], fila: [V(1.3, 5.2, 7.2), V(-1.5, 1.6, -14)],
};
const cam = { pos: PLANOS.principal[0].clone(), ver: PLANOS.principal[1].clone(), aPos: PLANOS.principal[0], aVer: PLANOS.principal[1], vel: 3 };
function plano(p, corte = false, vel = 3) {
  [cam.aPos, cam.aVer] = typeof p === 'string' ? PLANOS[p] : p; cam.vel = vel;
  if (corte) { cam.pos.copy(cam.aPos); cam.ver.copy(cam.aVer); }
}

/* ---------- interfaz ---------- */
const guardado = JSON.parse(localStorage.getItem('aduana') || '{}');
const cuenta = { si: guardado.si || 0, no: guardado.no || 0 };
const fila = new Fila(config.maximoEnFila, guardado.placa);
fila.personas = guardado.fila || [];
const guardar = () => localStorage.setItem('aduana', JSON.stringify({ ...cuenta, placa: fila.placa, fila: fila.personas }));
setInterval(guardar, 5000);
function pintarCuenta() { $('#cuenta .si').textContent = `✔ ${cuenta.si}`; $('#cuenta .no').textContent = `✖ ${cuenta.no}`; $('#cuenta .esp').textContent = `${fila.personas.length} en espera`; }
const ponerFoto = (el, p) => { el.textContent = p.foto ? '' : ([...p.nombre][0] || '?').toUpperCase(); el.style.backgroundImage = p.foto ? `url("${p.foto}")` : ''; };
$('#aviso').textContent = config.avisoSuperior; $('#invita').textContent = config.textoInvitacion;
const filas = new Map();
if (config.mostrarPanelRegalos) for (const r of [...config.regalos].sort((a, b) => a.desdeMonedas - b.desdeMonedas)) {
  const d = document.createElement('div'), i = document.createElement('span'), m = document.createElement('small'), b = document.createElement('b');
  i.textContent = r.icono; m.textContent = `${r.desdeMonedas} 🪙`; b.textContent = r.texto; i.append(m); d.append(i, b); $('#regalos').append(d); filas.set(r.texto, d);
} else $('#regalos').hidden = true;
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('#toasts').append(d); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), 4500); }
function huss() { const h = $('#huss'); h.classList.remove('ver'); void h.offsetWidth; h.classList.add('ver'); }
let hablando = null;
async function decir(rol, texto, sub = rol) {
  const s = $('#subtitulo');
  await audio.decir(rol, texto, () => { hablando = rol; s.className = 'ver ' + sub; s.querySelector('em').textContent = { jefe: 'JEFE', ayudante: 'AYUDANTE' }[sub] || ''; s.querySelector('p').textContent = sub === 'motivo' ? `« ${texto} »` : texto; });
  hablando = null; await esperar(180); s.className = '';
}

/* ---------- autos en la fila ---------- */
const autos = new Map(), VISIBLES = 13, PASO = 5.9, X = -1.9, Z = 0.2;
function crearEn(p, z) {
  const g = crearAuto(p, config.siglas); g.position.set(X, 0, z); escena.add(g);
  const e = crearEtiqueta(p.nombre, '', p.foto); e.position.set(0, 4.35, -0.6); g.add(e);
  const a = { g, etiqueta: e, z, salto: 0, libre: false }; autos.set(p.id, a); return a;
}
function quitar(a) { escena.remove(a.g); liberar(a.g); a.etiqueta.userData.soltar(); a.g.userData.placa.material.map.dispose(); a.g.userData.placa.material.dispose(); }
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
    const u = a.g.userData, p = a.g.position, antes = p.z;
    p.z = Math.abs(a.z - p.z) > 0.01 ? p.z + Math.sign(a.z - p.z) * Math.min(Math.abs(a.z - p.z), dt * Math.min(a.salto ? 30 : 9, 1 + Math.abs(a.z - p.z) * 2.4)) : a.z;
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
  const m = crearMuneco(u.id, { uniforme: true, piernas: true, pelo: 'boina', ropa: '#1d3478', gafas: false }); m.position.set(7.5, 1.26, 1.4); m.scale.setScalar(1.22); escena.add(m);
  const e = crearEtiqueta(u.nombre, 'AYUDANTE', u.foto); e.position.y = 3.0; m.add(e);
  ayudante = { u, m, e, hasta: Date.now() + config.minutosAyudante * 60000, sale: false };
}
function moverAyudante(dt, t) {
  if (!ayudante) return; const { m, e } = ayudante, d = m.userData, meta = ayudante.sale ? 10 : LUGAR.x, dx = meta - m.position.x, anda = Math.abs(dx) > 0.06;
  m.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 4.5); m.position.z = suave(m.position.z, LUGAR.z, 2, dt);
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
const preparar = u => ({ id: String(u?.id || u?.nombre || 'x').slice(0, 64), nombre: nombreSeguro(u?.nombre || '', config), foto: u?.foto ? (u.foto.startsWith('/') ? u.foto : `/foto?url=${encodeURIComponent(u.foto)}`) : '' });
function recibir(m) {
  if (m.tipo === 'chat') { const motivo = filtrarMensaje(m.texto, config), u = preparar(m.usuario); if (motivo && u.id !== actual?.id) { fila.entrar(u, motivo); ordenar(); } }
  else if (m.tipo === 'regalo') regalo(preparar(m.usuario), Math.max(1, Math.floor(+m.monedas) || 1), Math.min(9999, Math.max(1, Math.floor(+m.cantidad) || 1)));
  else if (m.tipo === 'seguidor') { toast(`➕ ${preparar(m.usuario).nombre} te sigue`); agradecer('seguidor'); }
  else if (m.tipo === 'situacion') situaciones.push({ tipo: m.nombre });
  else if (m.tipo === 'orden') {
    if (m.nombre === 'pausa') pausa = !pausa;
    if (m.nombre === 'reiniciar') { cuenta.si = cuenta.no = 0; fila.vaciar(); ordenar(); guardar(); }
  }
}
function agradecer(clave) { if (gracias.length < 2 && !gracias.includes(clave)) gracias.push(clave); }
function regalo(u, monedas, cantidad) {
  const r = reglaRegalo(monedas, config.regalos); if (!r) return;
  audio.efecto('regalo'); const f = filas.get(r.texto); if (f) { f.classList.remove('pulso'); void f.offsetWidth; f.classList.add('pulso'); }
  if (r.accion === 'ayudante') { esperaAyudante.push(u); toast(`${r.icono} ${u.nombre} será el aduanero`); return; }
  if (u.id === actual?.id) return void toast(`${r.icono} ¡Gracias, ${u.nombre}!`);
  fila.entrar(u, '');
  if (r.accion === 'destruir') { situaciones.push({ tipo: 'destruir', u }); toast(`${r.icono} ${u.nombre} destruye la cola`); return; }
  const n = r.accion === 'primero' ? fila.primero(u.id) : fila.adelantar(u.id, r.puestos * cantidad);
  ordenar(); const a = autos.get(u.id); if (a) { a.g.userData.saluda = 3; a.g.userData.conductor.userData.expresion('risa'); efectos.chispas(a.g.position.clone().setY(3), ['#ff5c93', '#ffd23a', '#fff'], 16, 6); }
  toast(`${r.icono} ${u.nombre} ${r.accion === 'primero' ? 'pasa al frente' : n ? `avanza ${n} ${n === 1 ? 'puesto' : 'puestos'}` : 'está primero'}`);
  agradecer(r.accion === 'primero' ? 'graciasPrimero' : r.puestos >= 5 ? 'graciasRosa5' : 'graciasRosa');
}

/* ---------- director: decide qué escena toca ---------- */
async function atender(p) {
  actual = p; ordenar(); const a = autos.get(p.id), motivo = p.motivo || 'Vengo con un regalo'; a.etiqueta.visible = false;
  plano(azar(['principal', 'cercana', 'barrera']), Math.random() < 0.35); jefe.mirar(-0.55, 0.1); jefe.pose('leer'); jefe.animo('serio');
  const f = $('#ficha'), s = $('#sello'); s.className = ''; ponerFoto(f.querySelector('.foto'), p); f.querySelector('b').textContent = '@' + p.nombre; f.querySelector('span').textContent = `« ${motivo} »`;
  for (let i = 0; i < 40 && a.g.position.z < Z - 0.5; i++) await esperar(100);
  f.classList.add('ver'); a.g.userData.saluda = 2.5; const c = a.g.userData.conductor.userData; c.expresion('habla');
  await esperar(350); if (Math.random() < 0.5) { plano('conductor', true); cam.vel = 1; }
  if (config.leerMotivoEnVoz) await decir('espectador', motivo, 'motivo'); else { const q = $('#subtitulo'); q.className = 'ver motivo'; q.querySelector('em').textContent = ''; q.querySelector('p').textContent = `« ${motivo} »`; await esperar(2200); q.className = ''; }
  const si = Math.random() < config.probabilidadAprobar; c.expresion('sorpresa');
  plano(azar(['jefe', 'jefe', 'jefeBajo']), true); jefe.pose(si ? 'hablar' : 'dedo'); jefe.mirar(-0.15); jefe.animo(si ? 'feliz' : 'enojado'); await esperar(300);
  await decir('jefe', fraseVeredicto(motivo, si, frases));
  jefe.pose('mazoArriba'); await esperar(420); jefe.pose('mazoAbajo'); audio.efecto('mazo'); await esperar(110);
  s.textContent = si ? 'APROBADO' : 'RECHAZADO'; s.className = `ver ${si ? 'si' : 'no'}`; audio.efecto('sello'); efectos.temblor = 0.3; cuenta[si ? 'si' : 'no']++; pintarCuenta(); await esperar(750);
  plano('principal', true); jefe.mirar(-0.6); jefe.pose(si ? 'senalar' : 'cruzado');
  if (si) {
    c.expresion('risa'); a.g.userData.saluda = 4; ciudad.barrera.abierta = 1; audio.efecto('aprobado'); efectos.confeti(V(X, 3, 3)); await esperar(700); audio.efecto('motor'); a.libre = true;
    let v = 2; await animar(2.1, (k, dt) => { v += dt * 9; a.g.position.z += v * dt; a.g.position.x -= dt * k * 3.4; a.g.rotation.y = -k * 0.22; a.g.userData.ruedas.forEach(r => { r.rotation.x += v * dt * 2; }); animarConductor(a.g.userData, reloj, dt); });
    quitar(a); autos.delete(p.id); ciudad.barrera.abierta = 0;
  } else {
    c.expresion('triste'); await esperar(500); a.libre = true; audio.efecto('magia'); efectos.magia(V(X, 1.6, Z + 0.4)); await esperar(170); quitar(a); autos.delete(p.id);
    const tipo = azar(ANIMALES); soltarAnimal(tipo, X, Z + 1.6, -13); await esperar(900); huss(); jefe.animo('feliz'); jefe.pose('cruzado');
    await decir('jefe', azar(Math.random() < 0.65 ? frases.animal[tipo] : frases.animal.general));
  }
  actual = null; f.classList.remove('ver'); ordenar(); guardar();
}
async function destruir(u) {
  plano('fila', true, 1.2); jefe.pose('mazoArriba'); jefe.animo('enojado'); await decir('jefe', azar(frases.destruir)); jefe.pose('mazoAbajo');
  const fuera = [...autos.entries()].filter(([id]) => id !== u?.id && id !== actual?.id).sort((a, b) => b[1].z - a[1].z);
  fila.vaciar(u?.id); fuera.forEach(([, a]) => { a.libre = true; });
  for (const [id, a] of fuera) {
    autos.delete(id); efectos.fuego(a.g.position.clone().setY(1.3)); audio.efecto('explosion'); a.etiqueta.visible = false; const vx = (Math.random() - 0.5) * 10; let vy = 11 + Math.random() * 6; const g = a.g; g.userData.conductor.userData.expresion('sorpresa');
    animar(2.4, (k, dt) => { vy -= 15 * dt; g.position.y = Math.max(0, g.position.y + vy * dt); g.position.x += vx * dt; g.rotation.x += dt * 4; g.rotation.z += vx * dt * 0.3; }).then(() => { efectos.bocanada(g.position, { n: 5, radio: 0.9, vida: 0.6 }); quitar(a); });
    await esperar(190);
  }
  await esperar(2300); ordenar(); guardar(); plano('principal');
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
async function animalCruza() { const t = azar(ANIMALES); soltarAnimal(t, 1.6, 7.3, -13, 0.5); plano('barrera', true, 1.5); await esperar(700); huss(); jefe.mirar(-0.4); await decir('jefe', azar([...frases.animal[t], ...frases.animal.general])); await esperar(900); plano('principal'); }
async function cambioAyudante() {
  if (ayudante && (Date.now() >= ayudante.hasta)) { plano('duo', true, 2); jefe.mirar(-0.9); jefe.pose('senalar'); ayudante.m.userData.expresion('triste'); await decir('jefe', azar(frases.ayudanteSeVa)); ayudante.m.userData.expresion('habla'); await decir('ayudante', azar(frases.ayudanteResponde)); ayudante.sale = true; await esperar(2700); escena.remove(ayudante.m); liberar(ayudante.m); ayudante.e.userData.soltar(); ayudante = null; plano('principal'); }
  if (ayudante && esperaAyudante[0]?.id === ayudante.u.id) { esperaAyudante.shift(); ayudante.hasta += config.minutosAyudante * 60000; }
  if (!ayudante && esperaAyudante.length) { ponerAyudante(esperaAyudante.shift()); plano('duo', true, 2); jefe.mirar(-0.3); jefe.pose('hablar'); jefe.animo('feliz'); efectos.confeti(V(2.5, 4, 2)); audio.efecto('aprobado'); await decir('jefe', azar(frases.ayudanteLlega)); await esperar(600); ayudante.m.userData.expresion('habla'); await decir('ayudante', azar(frases.ayudanteResponde)); ayudante.m.userData.expresion('feliz'); plano('principal'); }
}
async function dirigir() {
  let casos = 0, ocio = 0; ordenar();
  for (;;) try {
    if (pausa) { await esperar(300); continue; }
    await cambioAyudante();
    const s = situaciones.shift();
    if (s?.tipo === 'destruir') { await destruir(s.u); continue; }
    if (s?.tipo === 'animal') { await animalCruza(); continue; }
    if (s?.tipo === 'recorrido' && fila.personas.length) { await recorrido(); continue; }
    if (gracias.length) { jefe.pose('hablar'); jefe.animo('feliz'); jefe.mirar(-0.1); plano(azar(['principal', 'cercana', 'duo'])); await decir('jefe', azar(frases[gracias.shift()])); }
    if (casos >= config.casosEntreRecorridos) { casos = 0; if (fila.personas.length >= 2) { await recorrido(); continue; } }
    const p = fila.siguiente();
    if (p) { casos++; ocio = 0; await atender(p); if (Math.random() < 0.12) await animalCruza(); }
    else { jefe.pose(azar(['quieto', 'cruzado'])); jefe.animo('aburrido'); jefe.mirar(Math.random() - 0.6); if (ocio++ % 6 === 0) { plano(azar(['principal', 'cercana', 'jefeBajo', 'altura'])); jefe.pose('hablar'); await decir('jefe', azar(frases.relleno)); } await esperar(1500); }
  } catch (e) { console.error(e); if (actual) { const a = autos.get(actual.id); if (a) { quitar(a); autos.delete(actual.id); } actual = null; } $('#ficha').classList.remove('ver'); await esperar(500); }
}

/* ---------- bucle ---------- */
const animaciones = new Set(); let reloj = 0;
function animar(seg, paso) { return new Promise(fin => animaciones.add({ e: 0, seg, paso, fin })); }
const cronometro = new THREE.Timer(); cronometro.connect(document);
render.setAnimationLoop(ts => {
  cronometro.update(ts); const dt = Math.min(0.1, cronometro.getDelta()); reloj += dt; const t = reloj;
  for (const a of animaciones) { a.e += dt; a.paso(Math.min(1, a.e / a.seg), dt); if (a.e >= a.seg) { animaciones.delete(a); a.fin(); } }
  ciudad.actualizar(dt, t); moverAutos(dt, t); moverAyudante(dt, t); moverAnimales(dt, t); efectos.actualizar(dt);
  jefe.boca = hablando === 'jefe' ? audio.nivel(t) : suave(jefe.boca, 0, 14, dt); jefe.actualizar(dt, t);
  const k = 1 - Math.exp(-dt * cam.vel); cam.pos.lerp(cam.aPos, k); cam.ver.lerp(cam.aVer, k); const q = efectos.temblor;
  camara.position.set(cam.pos.x + Math.sin(t * 0.5) * 0.1 + (Math.random() - 0.5) * q, cam.pos.y + Math.sin(t * 0.7) * 0.06 + (Math.random() - 0.5) * q, cam.pos.z); camara.lookAt(cam.ver);
  render.render(escena, camara);
});

const boton = $('#activar'), revisar = () => { boton.hidden = audio.activo; };
addEventListener('pointerdown', () => audio.activar().then(revisar)); audio.ctx.onstatechange = revisar; revisar();
(function conectar() { const w = new WebSocket(`ws://${location.host}/ws`); w.onmessage = e => { try { recibir(JSON.parse(e.data)); } catch (x) { console.error(x); } }; w.onclose = () => setTimeout(conectar, 1500); })();
if (new URLSearchParams(location.search).has('pruebas')) window.juego = { plano, fila, autos, jefe, cam, cuenta, render, ver: () => ({ actual: actual?.nombre, ayudante: ayudante?.u.nombre }) };
dirigir();
