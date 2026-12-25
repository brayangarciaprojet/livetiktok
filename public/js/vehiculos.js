// Lo que llega a la ciudad con los regalos grandes y con quienes comparten: helicóptero, bus de turistas, trono y muro de leyendas.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { aro, bloque, caja, capsula, cilindro, CROMO, esfera, geo, lienzo, luz, mat, ORO, pieza, sombraSuelo, tubo } from './formas.js';
import { crearMuneco } from './gente.js';
import { crearCorona } from './realeza.js';

const LETRA = '"Titular", "Arial Black", Arial';
/* ---------- dibujos con la foto de la persona ---------- */
// Pinta enseguida (con la inicial) y otra vez cuando llega la foto
function cuadro(w, h, personas, pintar) {
  const fotos = new Map(), t = lienzo(w, h, c => pintar(c, fotos)), otra = () => { pintar(t.image.getContext('2d'), fotos); t.needsUpdate = true; };
  for (const p of personas) if (p?.foto) { const i = new Image(); i.onload = () => { fotos.set(p.id, i); otra(); }; i.src = p.foto; }
  return t;
}
function redonda(c, fotos, p, x, y, r, borde = '#ffd23f', grosor = 8) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = '#5570e8'; c.fillRect(x - r, y - r, r * 2, r * 2); const i = fotos.get(p.id);
  if (i) { const e = Math.max(2 * r / i.width, 2 * r / i.height); c.drawImage(i, x - i.width * e / 2, y - i.height * e / 2, i.width * e, i.height * e); }
  else { c.fillStyle = '#fff'; c.font = `${r * 1.25}px ${LETRA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(([...p.nombre][0] || '?').toUpperCase(), x, y + r * 0.08); }
  c.restore(); c.strokeStyle = borde; c.lineWidth = grosor; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
function escribe(c, t, x, y, tam, ancho, color = '#fff', lado = 'center') { c.fillStyle = color; c.font = `${tam}px ${LETRA}`; c.textAlign = lado; c.textBaseline = 'middle'; const m = c.measureText(t).width; if (m > ancho) c.font = `${Math.max(tam * 0.62, tam * ancho / m)}px ${LETRA}`; c.fillText(t, x, y, ancho); }
const tabla = (t, w, h, padre, x, y, z) => { const m = pieza(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), padre, x, y, z, false); m.receiveShadow = false; m.userData.propia = true; return m; };
const tirar = (...ms) => ms.forEach(m => { m.material.map?.dispose(); m.material.dispose(); });

/* ---------- persona con plata: lentes oscuros, cadena y anillos ---------- */
export function crearRico(u, mujer, op = {}) {
  const m = crearMuneco(u.id, { mujer, lentes: true, ...op }), d = m.userData, joyas = new THREE.Group(); d.torso.add(joyas);
  const c = aro(0.31, 0.055, ORO, joyas, 0, 0.86, 0.2); c.rotation.x = -0.35; c.scale.set(1, 1.25, 1); const s = new THREE.Group(); s.position.set(0, 0.42, 0.42); joyas.add(s); cilindro(0.17, 0.17, 0.05, ORO, s, 0, 0, 0, 20).rotation.x = Math.PI / 2;
  for (const y of [0.05, -0.05]) caja(0.13, 0.03, 0.03, '#7a4a00', s, 0, y, 0.035, 0); caja(0.03, 0.22, 0.03, '#7a4a00', s, 0, 0, 0.035, 0); fusionar(joyas);
  d.brazos.forEach((b, i) => { const l = i ? 1 : -1, g = new THREE.Group(); b.add(g); cilindro(0.16, 0.16, 0.09, ORO, g, l * 0.035, -0.62, 0, 16); esfera(0.05, i ? '#ff3b5c' : '#46c8ff', g, l * 0.035, -0.85, 0.13); fusionar(g); }); return m;
}

/* ---------- helicóptero ---------- */
// Mira hacia +z. Los patines tocan el suelo en y = 0; la persona va en una cabina abierta, para que se la vea bien
export function crearHelicoptero(u, mujer) {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); const pintura = mat('#d81f3c', { roughness: 0.18, metalness: 0.15 }), BLANCO = mat('#ffffff', { roughness: 0.25 });
  bloque(1.22, 0.78, 1.75, 0.72, pintura, c, 0, 1.3, 0.1, 30); bloque(1.24, 0.3, 1.6, 0.72, BLANCO, c, 0, 0.92, 0.12, 26); bloque(0.86, 0.5, 0.7, 0.8, ORO, c, 0, 1.12, 1.45, 22); // panza, franja y nariz
  caja(1.7, 0.1, 1.9, '#33241f', c, 0, 1.86, 0.05, 0.03); bloque(0.62, 0.7, 0.16, 0.6, '#fff3dc', c, 0, 2.4, -0.78, 18); for (const l of [-1, 1]) bloque(0.13, 0.2, 0.7, 0.6, '#fff3dc', c, l * 0.76, 2.0, -0.1, 14);
  // cola con su hélice
  const cola = bloque(0.3, 0.32, 1.9, 0.7, pintura, c, 0, 1.75, -2.9, 20); cola.rotation.x = 0.09; caja(0.14, 1.5, 0.8, pintura, c, 0, 2.5, -4.6, 0.06).rotation.x = -0.35; caja(1.5, 0.1, 0.5, ORO, c, 0, 1.95, -4.3, 0.04); const aspa2 = new THREE.Group(); aspa2.position.set(0.22, 2.35, -4.6); g.add(aspa2); for (const r of [0, 1.05, 2.1]) caja(0.05, 1.3, 0.13, '#20222c', aspa2, 0, 0, 0, 0).rotation.x = r; esfera(0.11, ORO, aspa2, 0, 0, 0); fusionar(aspa2);
  // patines
  for (const l of [-1, 1]) { tubo([[l * 1.0, 0.32, 1.75], [l * 1.0, 0.1, 1.45], [l * 1.0, 0.08, 0], [l * 1.0, 0.08, -1.5]], 0.075, ORO, c, 18, 8); for (const z of [0.85, -0.85]) tubo([[l * 0.65, 0.85, z], [l * 0.95, 0.5, z], [l * 1.0, 0.1, z]], 0.055, CROMO, c, 8, 7); }
  // arco que sostiene la hélice grande, por encima de la cabeza
  for (const z of [-0.95, 0.75]) tubo([[-1.08, 1.6, z], [-1.12, 3.2, z * 0.8], [-0.7, 4.35, z * 0.45], [0, 4.62, 0], [0.7, 4.35, z * 0.45], [1.12, 3.2, z * 0.8], [1.08, 1.6, z]], 0.075, z > 0 ? CROMO : pintura, c, 34, 8);
  bloque(0.6, 0.2, 0.6, 0.7, pintura, c, 0, 4.72, 0, 18); cilindro(0.09, 0.12, 0.5, CROMO, c, 0, 5.0, 0, 12); const helice = new THREE.Group(); helice.position.set(0, 5.28, 0); g.add(helice); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.y = i * Math.PI / 2; helice.add(a); caja(0.3, 0.05, 3.3, '#2a2d3c', a, 0, 0, 1.75, 0); caja(0.3, 0.055, 0.35, ORO, a, 0, 0, 3.3, 0); } esfera(0.2, ORO, helice, 0, 0.04, 0); fusionar(helice);
  const disco = pieza(geo('disco', () => new THREE.CircleGeometry(3.45, 40)), mat('#dfe9ff', { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), g, 0, 5.3, 0, false); disco.rotation.x = -Math.PI / 2; disco.receiveShadow = false;
  for (const l of [-1, 1]) { esfera(0.13, luz(l > 0 ? '#5cf08a' : '#ff4a4a', 1.2), c, l * 1.22, 1.35, 0.5); bloque(0.13, 0.1, 0.08, 0.8, luz('#fff6c8', 1), c, l * 0.42, 1.1, 2.12, 12); }
  fusionar(c); sombraSuelo(g, 4.4, 6);
  // cartel con la foto y el nombre, colgado de la nariz
  const t = cuadro(640, 190, [u], (x, f) => { const d = x.createLinearGradient(0, 0, 0, 190); d.addColorStop(0, '#2a3f9c'); d.addColorStop(1, '#101c4a'); x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 640, 190); x.fillStyle = d; x.fillRect(10, 10, 620, 170); redonda(x, f, u, 100, 95, 70); escribe(x, u.nombre, 188, 78, 74, 430, '#fff', 'left'); escribe(x, '★ LLEGA VOLANDO ★', 188, 140, 40, 430, '#ffd23f', 'left'); });
  const cartel = tabla(t, 2.9, 0.86, g, 0, 0.62, 2.2);
  const m = crearRico(u, mujer), d = m.userData; m.position.set(0, 1.78, -0.12); m.scale.setScalar(1.26); g.add(m); d.expresion('risa');
  g.userData = { muneco: m, actualizar(dt, reloj, saluda = 1) {
    helice.rotation.y += dt * 26; aspa2.rotation.x += dt * 30; d.vivir(dt); d.torso.position.y = Math.abs(Math.sin(reloj * 5)) * 0.05; d.cabeza.rotation.set(0, Math.sin(reloj * 1.3) * 0.25, Math.sin(reloj * 4) * 0.08);
    d.brazos[0].rotation.set(-0.85, 0, -0.25); d.brazos[1].rotation.set(-0.25, 0, 2.5 * saluda + Math.sin(reloj * 11) * 0.35 * saluda);
  }, soltar() { tirar(cartel); } };
  return g;
}

/* ---------- bus de turistas ---------- */
// Mira hacia +z y mide unos 8 de largo. Dos pisos; arriba, abierto, van los turistas saludando
export function crearBus(u) {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); const ROJO = mat('#e8342f', { roughness: 0.22, metalness: 0.1 }), VIDRIO = mat('#bfeaff', { roughness: 0.06, metalness: 0.35 });
  caja(2.6, 2.35, 8, ROJO, c, 0, 1.75, 0, 0.32); caja(2.64, 0.16, 8.04, '#fff3dc', c, 0, 1.05, 0, 0.03); caja(2.5, 0.12, 7.9, '#fff3dc', c, 0, 2.96, 0, 0.03);
  for (const l of [-1, 1]) { caja(0.12, 0.75, 7.8, ROJO, c, l * 1.23, 3.3, 0, 0.05); caja(0.16, 0.1, 7.9, ORO, c, l * 1.23, 3.72, 0, 0.03); for (let i = 0; i < 5; i++) caja(0.05, 0.72, 1.2, VIDRIO, c, l * 1.3, 2.3, -2.95 + i * 1.42, 0); } for (const z of [3.9, -3.9]) { caja(2.5, 0.75, 0.12, ROJO, c, 0, 3.3, z, 0.05); caja(2.6, 0.1, 0.16, ORO, c, 0, 3.72, z, 0.03); }
  caja(2.2, 1.0, 0.06, VIDRIO, c, 0, 2.2, 4.0, 0); for (const l of [-1, 1]) bloque(0.2, 0.16, 0.1, 0.8, luz('#fff6c8', 1), c, l * 0.85, 0.98, 4.0, 14); caja(2.3, 0.22, 0.2, CROMO, c, 0, 0.6, 4.02, 0.06);
  for (let i = 0; i < 4; i++) for (const l of [-1, 1]) caja(0.8, 0.7, 0.16, '#2f7de0', c, l * 0.58, 3.35, -2.95 + i * 1.75, 0.05);
  const ruedas = []; for (const l of [-1, 1]) for (const z of [2.45, -2.5]) { const w = new THREE.Group(); w.position.set(l * 1.18, 0.56, z); g.add(w); const r = cilindro(0.56, 0.56, 0.34, '#17181f', w, 0, 0, 0, 24); r.rotation.z = Math.PI / 2; const q = cilindro(0.3, 0.3, 0.36, '#dfe4ec', w, 0, 0, 0, 16); q.rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) caja(0.38, 0.1, 0.46, '#8a90a0', w, 0, 0, 0, 0).rotation.x = i * Math.PI / 4; fusionar(w); ruedas.push(w); }
  fusionar(c); sombraSuelo(g, 4, 9.4);
  const gente = [-2.6, -0.85, 0.9, 2.65].map((z, i) => { const m = crearMuneco(`turista${u.id}${i}`, {}), d = m.userData; m.position.set(i % 2 ? 0.45 : -0.45, 3.05, z); m.scale.setScalar(1.18); m.rotation.y = 1.2 - i * 0.12; d.expresion('risa'); g.add(m); return m; });
  const t = cuadro(1024, 250, [u], (x, f) => { x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 1024, 250); const d = x.createLinearGradient(0, 0, 0, 250); d.addColorStop(0, '#2a3f9c'); d.addColorStop(1, '#101c4a'); x.fillStyle = d; x.fillRect(12, 12, 1000, 226); redonda(x, f, u, 136, 125, 96, '#fff', 10); escribe(x, u.nombre, 256, 88, 104, 730, '#ffd23f', 'left'); escribe(x, 'COMPARTIÓ Y TRAJO TURISTAS', 256, 180, 58, 730, '#fff', 'left'); });
  const lados = [-1, 1].map(l => { const p = tabla(t, 6.4, 1.56, g, l * 1.36, 1.62, 0); p.rotation.y = l * Math.PI / 2; return p; });
  g.userData = { gente, actualizar(dt, reloj, v = 0) { ruedas.forEach(w => { w.rotation.x += v * dt / 0.56; }); c.position.y = Math.sin(reloj * 13) * 0.02; gente.forEach((m, i) => { const d = m.userData, s = Math.sin(reloj * 9 + i * 1.7); d.vivir(dt); m.position.y = 3.05 + Math.abs(s) * 0.14; d.brazos[0].rotation.set(-0.25, 0, i % 2 ? -2.6 - s * 0.35 : -0.4); d.brazos[1].rotation.set(-0.25, 0, i % 2 ? 0.4 : 2.6 + s * 0.35); d.cabeza.rotation.z = s * 0.12; }); },
    soltar() { tirar(lados[0]); lados[1].material.dispose(); } };
  return g;
}

/* ---------- trono ---------- */
// Pedestal alto con sillón de oro: desde ahí manda quien regaló en grande, y se la ve por encima de todos
export const ALTO_TRONO = 2.15;
export function crearTrono() {
  const g = new THREE.Group(), T = '#c3182c', y = ALTO_TRONO; caja(2.0, 0.3, 1.9, '#fff3dc', g, 0, 0.15, 0, 0.05); caja(1.7, y - 0.35, 1.6, '#1d2b66', g, 0, y / 2 + 0.05, 0, 0.1); for (const [w, h] of [[1.9, 0.36], [1.95, y]]) caja(w, 0.16, w * 0.94, ORO, g, 0, h, 0, 0.04);
  bloque(0.26, 0.3, 0.06, 0.95, ORO, g, 0, 1.25, 0.82, 20); crearCorona(g, 0, 1.3, 0.92, 0.2);
  bloque(0.78, 1.25, 0.16, 0.6, ORO, g, 0, y + 1.15, -0.55, 24); bloque(0.6, 1.02, 0.12, 0.6, T, g, 0, y + 1.15, -0.44, 22); for (const l of [-1, 1]) { esfera(0.17, ORO, g, l * 0.62, y + 2.42, -0.55); capsula(0.13, 0.8, ORO, g, l * 0.72, y + 0.55, 0.05).rotation.x = Math.PI / 2; esfera(0.17, ORO, g, l * 0.72, y + 0.55, 0.58); capsula(0.09, 0.4, ORO, g, l * 0.72, y + 0.28, 0.45); }
  crearCorona(g, 0, y + 2.55, -0.55, 0.3); bloque(0.66, 0.16, 0.55, 0.6, T, g, 0, y + 0.18, 0, 20); fusionar(g); sombraSuelo(g, 3.2, 3.2); return g;
}

/* ---------- muro de leyendas ---------- */
// Valla sobre el pórtico, al fondo: los que más regalaron, con foto y corona. "uno": llena el muro con una sola persona
export function crearMuro() {
  const g = new THREE.Group(), marco = new THREE.Group(); g.add(marco); caja(9.7, 4.05, 0.3, ORO, marco, 0, 0, 0, 0.12); caja(9.4, 3.75, 0.34, '#0b1030', marco, 0, 0, 0.01, 0.08); for (const x of [-3.6, 3.6]) caja(0.22, 1.5, 0.22, '#2d3866', marco, x, -2.5, -0.1, 0.03); for (let i = 0; i < 11; i++) for (const y of [2.0, -2.0]) esfera(0.09, luz(i % 2 ? '#fff6c8' : '#ff9d2b', 1.2), marco, -4.6 + i * 0.92, y, 0.18);
  fusionar(marco); let t = null; const placa = tabla(null, 9.2, 3.55, g, 0, 0, 0.2); g.visible = false;
  const corona = (x, cx, cy, s) => { x.fillStyle = '#ffd23f'; x.strokeStyle = '#7a4a00'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - s, cy); x.lineTo(cx - s * 1.15, cy - s * 0.95); x.lineTo(cx - s * 0.5, cy - s * 0.4); x.lineTo(cx, cy - s * 1.2); x.lineTo(cx + s * 0.5, cy - s * 0.4); x.lineTo(cx + s * 1.15, cy - s * 0.95); x.lineTo(cx + s, cy); x.closePath(); x.fill(); x.stroke(); };
  const fondo = (x, a, b) => { const d = x.createLinearGradient(0, 0, 0, 395); d.addColorStop(0, a); d.addColorStop(1, b); x.fillStyle = d; x.fillRect(0, 0, 1024, 395); };
  function poner(personas, pintar) { t?.dispose(); t = cuadro(1024, 395, personas, pintar); placa.material.map = t; placa.material.needsUpdate = true; g.visible = true; }
  g.userData = {
    lista(l) { if (!l.length) { g.visible = false; return; } const tres = l.slice(0, 3); poner(tres, (x, f) => { fondo(x, '#4a1d8c', '#1b0b45'); escribe(x, 'LEYENDAS DE LA CIUDAD', 512, 42, 56, 960, '#ffd23f'); const s = tres.length === 1 ? [[512, 205, 104]] : tres.length === 2 ? [[330, 205, 98], [700, 210, 88]] : [[512, 200, 100], [190, 220, 82], [834, 220, 82]]; tres.forEach((p, i) => { const [cx, cy, r] = s[i]; redonda(x, f, p, cx, cy, r, ['#ffd23f', '#dfe6f2', '#e59a5a'][i], 11); corona(x, cx, cy - r + 6, r * 0.42); escribe(x, p.nombre, cx, 352, 50, 320); }); }); },
    uno(u, titulo) { poner([u], (x, f) => { fondo(x, '#d99a12', '#7a1230'); for (let i = 0; i < 14; i++) { x.fillStyle = '#ffffff14'; x.beginPath(); x.moveTo(200, 200); x.arc(200, 200, 1100, i * 0.449, i * 0.449 + 0.22); x.fill(); } redonda(x, f, u, 200, 210, 150, '#fff', 14); corona(x, 200, 74, 62); escribe(x, titulo, 385, 120, 66, 610, '#ffe14a', 'left'); escribe(x, u.nombre, 385, 235, 118, 610, '#fff', 'left'); }); },
  };
  return g;
}

/* ---------- llave de la ciudad ---------- */
export function crearLlave() {
  const g = new THREE.Group(); aro(0.42, 0.13, ORO, g, 0, 1.15, 0); esfera(0.16, '#ff3b5c', g, 0, 1.15, 0); cilindro(0.1, 0.1, 1.7, ORO, g, 0, 0.02, 0, 14); aro(0.13, 0.05, ORO, g, 0, 0.68, 0).rotation.x = Math.PI / 2; for (const [y, w] of [[-0.72, 0.42], [-0.42, 0.3]]) caja(w, 0.16, 0.12, ORO, g, w / 2, y, 0, 0.03); return fusionar(g);
}
