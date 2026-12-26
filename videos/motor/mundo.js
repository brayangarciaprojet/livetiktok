// Mundo del video: la ciudad, los personajes y los autos del juego, movidos cuadro a cuadro por un guion
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { crearAuto, crearEtiqueta } from '/js/autos.js';
import { esMujer } from '/js/nombres.js';
import { crearJefe } from '/js/jefe.js';
import { crearMuneco } from '/js/gente.js';
import { crearPerro } from '/js/animales.js';
import { crearCarcel, crearBanos } from '/js/escenas.js';
import { crearCiudad } from '/js/ciudad.js';
import { Efectos } from '/js/efectos.js';
import { crearPipo, crearTarima } from '/js/ayudante.js';
import { bailar, descansar } from '/js/baile.js';
export { THREE, crearMuneco, bailar, descansar, esMujer, crearEtiqueta };
export const V = (x, y, z) => new THREE.Vector3(x, y, z), lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mez = (a, b, k) => a + (b - a) * k;
export const E = { // curvas de movimiento
  suave: k => { k = lim(k); return k * k * (3 - 2 * k); }, sale: k => 1 - (1 - lim(k)) ** 3, sale5: k => 1 - (1 - lim(k)) ** 5, entra: k => lim(k) ** 3, entra2: k => lim(k) ** 2,
  rebota: k => { k = lim(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, resorte: k => { k = lim(k); return k === 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 13); },
};
export const tramo = (s, a, b) => lim((s - a) / (b - a));
const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));

await Promise.all(['Titular', 'Texto'].map(t => document.fonts.load(`40px "${t}"`)));
const config = await fetch('/config.json').then(r => r.json());
export const render = new THREE.WebGLRenderer({ canvas: document.querySelector('#gl'), antialias: true });
render.shadowMap.enabled = true; render.toneMapping = THREE.NeutralToneMapping; render.toneMappingExposure = 1.04;
export const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(48, 9 / 16, 0.08, 400);
{ const p = new THREE.PMREMGenerator(render); escena.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; escena.environmentIntensity = 0.42; }
const cieloLuz = new THREE.HemisphereLight('#eaf4ff', '#c9b08c', 1.05); escena.add(cieloLuz);
const sol = new THREE.DirectionalLight('#fff1d6', 2.7); sol.position.set(-16, 30, 24); sol.target.position.set(0, 0, -8); sol.castShadow = true;
Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -30, near: 1, far: 90 }); sol.shadow.mapSize.set(3072, 3072); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04; sol.shadow.radius = 2.6; escena.add(sol, sol.target);
const contra = new THREE.DirectionalLight('#cfe6ff', 1.4); contra.position.set(12, 14, -22); escena.add(contra);
const foco = new THREE.PointLight('#ffffff', 0, 30, 1.4); escena.add(foco); // luz de color que sigue a una escena
const ciudad = crearCiudad(escena, config), efectos = new Efectos(escena), jefe = crearJefe(config.oficial, config.nombreOficial), perro = crearPerro();
perro.position.set(4.78, 1.54, 4.95); perro.rotation.y = -0.3; perro.scale.setScalar(0.74); const PUESTO = V(3.4, 0.34, 3.5), CASA = V(0.85, 0.34, 4.4);
const pipo = crearPipo(config.nombreAyudante); pipo.scale.setScalar(1.18); const tarima = crearTarima(CASA.y); tarima.position.set(CASA.x, 0, CASA.z);
const carcel = crearCarcel(escena), banos = crearBanos(escena); escena.add(perro, jefe.grupo, pipo, tarima);
export const X = -1.55, Z = 0.2, PASO = 5.9;

/* ---------- letras 3D ---------- */
const fuente = new FontLoader().parse(await fetch('/promo/titular.json').then(r => r.json()));
// cada letra es una pieza suelta, así puede caer, girar o rebotar por su cuenta
export function letras3D(texto, { alto = 2, color = '#ffd23f', lado = '#e0218a', fondo = 0.5, brillo = 0.25, junta = 0.05 } = {}) {
  const g = new THREE.Group(), cara = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.05, emissive: color, emissiveIntensity: brillo }), canto = new THREE.MeshStandardMaterial({ color: lado, roughness: 0.4 }); let x = 0; const piezas = [];
  for (const c of texto) {
    const an = fuente.data.glyphs[c].ha / fuente.data.resolution * alto; if (c === ' ') { x += an; continue; }
    const geo = new TextGeometry(c, { font: fuente, size: alto, depth: fondo, curveSegments: 5, bevelEnabled: true, bevelThickness: alto * 0.045, bevelSize: alto * 0.035, bevelSegments: 3 }); geo.translate(-an / 2, 0, -fondo / 2);
    const m = new THREE.Mesh(geo, [cara, canto]); m.castShadow = true; const p = new THREE.Group(); p.position.x = x + an / 2; p.add(m); g.add(p); piezas.push(m); x += an + junta * alto;
  }
  for (const p of g.children) p.position.x -= (x - junta * alto) / 2; g.userData = { piezas, cara, canto, ancho: x }; return g;
}

/* ---------- autos ---------- */
export const U = n => ({ id: 'u-' + n, nombre: n, usuario: n.toLowerCase(), foto: `/promo/av/${n}.png`, placa: 1000 + [...n].reduce((s, c) => s + c.charCodeAt(0), 0) });
const ACENTO = { Andres: 'Andrés', Lucia: 'Lucía', Sofia: 'Sofía' };
const autos = new Map(), activos = new Set(), extras = new Set();
// el auto de esa persona (se arma una sola vez), puesto en su sitio y con la cara y el gesto que toque
export function auto(n, x = X, z = Z, { cara = 'feliz', gesto = 'maneja', etiqueta = false, oro = false, tam = 1 } = {}) {
  const k = n + (oro ? '*' : ''); let a = autos.get(k);
  if (!a) { const u = U(n), g = crearAuto({ ...u, vip: oro }, config.siglas), e = crearEtiqueta(ACENTO[n] || n, '', u.foto); e.position.set(0, 4.85, -0.3); g.add(e); autos.set(k, a = { n, u, g, e, d: g.userData, c: g.userData.conductor.userData, base: g.userData.conductor.position.clone() }); }
  a.g.position.set(x, 0, z); a.g.rotation.set(0, 0, 0); a.g.scale.setScalar(tam); a.g.visible = true; a.d.conductor.visible = true; a.d.conductor.position.copy(a.base); a.d.conductor.rotation.set(0, 0, 0); a.d.cuerpo.position.set(0, 0, 0); a.d.cuerpo.rotation.set(0, 0, 0); a.e.visible = etiqueta; a.gesto = gesto; a.cara = cara; a.antes = z; a.vivo = true; a.mira = null; a.nivel = null; a.fase = a.d.fase; a.libre = false; a.brinca = 0; a.pose = null;
  if (!activos.has(a)) { activos.add(a); escena.add(a.g); } return a;
}
const MANOS = { maneja: [-1.15, 0, -1.15, 0], saluda: [-1.15, 0, -0.25, 2.5], pasaporte: [-1.15, 0, -1.85, 0.5], festeja: [-0.3, -2.6, -0.3, 2.6], reclama: [-1.95, -0.3, -1.95, 0.3], llora: [-2.35, 0.32, -2.35, -0.32], ruega: [-1.75, 0.5, -1.75, -0.5], hussA: [-0.25, -2.75, -1.0, -0.3], hussB: [-1.0, 0.3, -0.25, 2.75], senala: [-1.15, 0, -1.7, 0.1], corazon: [-1.9, 0.62, -1.9, -0.62], susto: [-2.5, -0.35, -2.5, 0.35], habla: [-1.15, 0, -1.3, 0.9], duerme: [-0.75, 0.12, -0.75, -0.12], arriba: [-2.75, -0.25, -2.75, 0.25] };
function moverAuto(a, dt, t, r) {
  const { g, d, c } = a, p = g.position, v = p.z - a.antes; a.antes = p.z; if (!a.libre) d.ruedas.forEach(w => { w.rotation.x += v / 0.46; });
  const baila = r.compas !== null && !a.quieto; a.brinca = Math.max(0, a.brinca - dt * 3);
  if (!a.libre) { d.cuerpo.position.y = baila ? Math.abs(Math.sin((r.compas + a.fase) * Math.PI)) * 0.26 : Math.sin(t * 14 + a.fase) * 0.008 + r.bote * 0.08 + Math.sin(a.brinca * Math.PI) * 0.4; d.cuerpo.rotation.z = baila ? Math.sin((r.compas + a.fase) * Math.PI) * 0.1 : r.vaiven * 0.02; d.cuerpo.rotation.x = suave(d.cuerpo.rotation.x, lim(-v / dt * 0.006, -0.12, 0.12), 8, dt); }
  c.expresion(a.cara); c.vivir(dt, a.nivel); const [b1, b2] = c.brazos; if (baila) { c.pasaporte.visible = false; return bailar(c, r.compas, dt, 0.42, Math.floor(a.fase * 3) % 2); }
  descansar(c, dt); const q = MANOS[a.gesto], s = ['festeja', 'saluda'].includes(a.gesto) ? Math.sin(t * 14) * 0.4 : 0, w = a.gesto === 'reclama' ? Math.sin(t * 11) * 0.35 : a.gesto === 'habla' ? Math.sin(t * 8) * 0.3 : a.gesto === 'susto' ? Math.sin(t * 34) * 0.1 : 0, y = a.gesto === 'ruega' ? Math.sin(t * 12) * 0.16 : 0;
  b1.rotation.x = suave(b1.rotation.x, q[0] + (a.gesto === 'habla' ? 0 : w) + y, 13, dt); b1.rotation.z = suave(b1.rotation.z, q[1] - (a.gesto === 'festeja' ? s : 0), 13, dt); b2.rotation.x = suave(b2.rotation.x, q[2] - w + y, 13, dt); b2.rotation.z = suave(b2.rotation.z, q[3] + s, 13, dt); c.pasaporte.visible = a.gesto === 'pasaporte';
  c.torso.position.y = a.gesto === 'festeja' ? Math.abs(Math.sin(t * 9)) * 0.16 : r.bote * 0.05; c.torso.rotation.x = a.pose?.x || 0; c.cabeza.rotation.y = suave(c.cabeza.rotation.y, a.mira ?? Math.sin(t * 0.9 + a.fase) * 0.22, 9, dt); c.cabeza.rotation.z = a.gesto === 'duerme' ? 0.3 + Math.sin(t * 1.9 + 0.6) * 0.05 : a.gesto === 'maneja' ? r.vaiven * 0.08 : Math.sin(t * 6) * 0.1; c.cabeza.rotation.x = a.gesto === 'duerme' ? 0.3 + Math.sin(t * 1.9) * 0.07 : a.gesto === 'llora' ? 0.22 + Math.sin(t * 11) * 0.05 : a.nivel ? -a.nivel * 0.12 : 0;
}

/* ---------- estado de cada toma ---------- */
export const M = { ciudad, efectos, jefe, perro, pipo, tarima, carcel, banos, sol, foco, contra, cieloLuz, autos: activos, PUESTO, CASA, temblor: 0 };
export const poner = o => { escena.add(o); extras.add(o); return o; }; // algo que solo vive en esta toma
export function limpiar() {
  for (const a of activos) escena.remove(a.g); activos.clear(); for (const o of extras) escena.remove(o); extras.clear(); for (const e of efectos.vivos) escena.remove(e.malla); efectos.vivos = []; efectos.temblor = 0;
  jefe.grupo.visible = pipo.visible = tarima.visible = perro.visible = true; jefe.grupo.position.copy(PUESTO); jefe.grupo.rotation.set(0, 0, 0); jefe.grupo.scale.setScalar(1); jefe.gafas = false; jefe.compas = null; jefe.boca = 0; jefe.mirar(0, 0); jefe.pose('quieto'); jefe.animo('serio'); pipo.position.copy(CASA); pipo.rotation.set(0, 0, 0); pipo.scale.setScalar(1.18); pipo.userData.actuar('quieto', 0.01); pipo.userData.sentir('', 0);
  ciudad.cielo(''); ciudad.letrero(); ciudad.alarma(0); ciudad.barrera.abierta = 0; ciudad.fiesta.pulso = null; sol.color.set('#fff1d6'); sol.intensity = 2.7; cieloLuz.intensity = 1.05; contra.intensity = 1.4; foco.intensity = 0; escena.environmentIntensity = 0.42; carcel.reja.position.x = 14; M.compas = null; M.pipoMira = 0; M.pipoGira = null;
}
// avanza todo un cuadro. nivel(rol) = qué tan fuerte habla en este momento (null si calla)
export function vivir(dt, t, { pulso, nivel }) {
  const compas = M.compas, r = { compas, bote: compas === null ? Math.abs(Math.sin(pulso * Math.PI)) : 0, vaiven: compas === null ? Math.sin(pulso * Math.PI) : 0 };
  ciudad.fiesta.ritmo = compas ?? pulso; ciudad.fiesta.pulso = compas; jefe.compas = compas; jefe.bote = r.bote; jefe.vaiven = r.vaiven; jefe.boca = nivel('rigo') ?? 0; ciudad.actualizar(dt, t); jefe.actualizar(dt, t); perro.userData.actualizar(t);
  const vp = nivel('pipo'); pipo.rotation.y = M.pipoGira ?? Math.atan2(camara.position.x - pipo.position.x, camara.position.z - pipo.position.z) * 0.85; pipo.userData.actualizar(dt, t, { voz: M.pipoCalla ? null : vp, compas, mira: M.pipoMira, ocupado: true, bote: r.bote, vaiven: r.vaiven });
  for (const a of activos) moverAuto(a, dt, t, r); efectos.actualizar(dt);
}
