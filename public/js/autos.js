// Autos descapotables de la fila, con equipaje de viaje. Todos dejan ver bien a quien maneja.
import { esMujer } from './nombres.js';
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { fusionar } from './fusion.js';
import { ORO, aro, azarSemilla, bloque, caja, capsula, cilindro, CROMO, esfera, geo, lienzo, luz, mat, pieza, sombraSuelo, tubo } from './formas.js';
import { crearMuneco } from './gente.js';

const COLORES = ['#6d63ea', '#1fc4ab', '#f23c33', '#a045dd', '#ffc71f', '#2796f0', '#ff7a2b', '#7c9a3a', '#ff66a6', '#4bc35c', '#f3f1ea', '#23326b'];
const RUEDAS = [[-1.3, 0.46], [1.32, 0.46]], NEGRO = '#17181f';
// Perfil lateral con los huecos de las ruedas. alto(z) da la línea de arriba
function perfil(z0, z1, puntos, base = 0.36, r = 0.62) {
  const s = new THREE.Shape(); s.moveTo(z0, base + 0.1);
  for (const [z, y] of RUEDAS) { const a = Math.asin((base - y) / r); s.lineTo(z - Math.cos(a) * r, base); s.absarc(z, y, r, Math.PI - a, a, true); }
  s.lineTo(z1, base); puntos.forEach(p => p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p)); s.closePath(); return s;
}
const extruir = (k, forma, ancho, b) => geo(k, () => { const g = new THREE.ExtrudeGeometry(forma(), { depth: ancho - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -(ancho - b * 2) / 2); g.rotateY(-Math.PI / 2); return toCreasedNormals(g, 0.75); }); // bordes redondos y sin facetas
const MODELOS = {
  // techo del capó, línea de puertas y cola: [z, y] o curva [cz, cy, z, y]
  clasico: { fondo: [[2.0, 0.62], [2.08, 1.02, 1.72, 1.16], [1.2, 1.3, 0.52, 1.3], [0.5, 1.0], [-1.5, 1.0], [-1.52, 1.27], [-1.85, 1.27, -2.0, 0.95]], lado: [[2.0, 0.62], [2.06, 1.0, 1.75, 1.1], [1.2, 1.24, 0.52, 1.27], [-0.4, 1.36, -1.3, 1.34], [-1.9, 1.3, -2.02, 0.95]] },
  todoterreno: { fondo: [[2.02, 0.7], [2.03, 1.2], [1.96, 1.32], [0.52, 1.36], [0.5, 1.0], [-1.7, 1.0], [-1.72, 1.36], [-2.02, 1.32]], lado: [[2.0, 0.7], [2.0, 1.24], [0.52, 1.3], [0.2, 1.2], [-1.0, 1.2], [-1.25, 1.38], [-2.02, 1.38]] },
  deportivo: { fondo: [[2.1, 0.55], [2.12, 0.82, 1.8, 0.95], [1.1, 1.2, 0.52, 1.27], [0.5, 1.0], [-1.45, 1.0], [-1.5, 1.3], [-1.95, 1.36, -2.04, 1.1]], lado: [[2.08, 0.55], [2.08, 0.8, 1.85, 0.92], [1.6, 1.06, 1.3, 1.1], [0.9, 1.1, 0.4, 1.22], [-0.6, 1.24, -1.0, 1.34], [-1.6, 1.44, -2.04, 1.3]] },
};

export function crearAuto(persona, siglas) {
  const r = azarSemilla(persona.id + 'auto'), g = new THREE.Group(), de = l => l[Math.floor(r() * l.length)];
  const color = de(COLORES), modelo = de(['clasico', 'clasico', 'todoterreno', 'deportivo']), taxi = color === '#ffc71f' && modelo === 'clasico', M = MODELOS[modelo], jeep = modelo === 'todoterreno', veloz = modelo === 'deportivo';
  const c = new THREE.Group(); g.add(c); const pintura = persona.vip ? ORO : mat(color, { roughness: 0.2, metalness: 0.12 }), detalle = persona.vip ? '#c3182c' : color === '#f3f1ea' ? '#d8322f' : '#fdfdf8';
  pieza(extruir('fondo' + modelo, () => perfil(-2.02, 1.98, M.fondo), 1.98, 0.13), pintura, c);
  const lado = extruir('lado' + modelo, () => perfil(-2.02, 1.98, M.lado), 0.27, 0.12); for (const l of [-1, 1]) pieza(lado, pintura, c, l * 1.03);
  caja(1.7, 0.06, 1.95, '#33241f', c, 0, 1.1, -0.5, 0.02); caja(1.75, 0.34, 0.3, '#2a2c38', c, 0, 1.28, 0.42, 0.1); caja(0.5, 0.14, 0.05, luz('#7fe3ff', 0.7), c, 0.05, 1.38, 0.26, 0.02);
  // guardabarros, puertas y molduras
  for (const l of [-1, 1]) {
    for (const [z, y] of RUEDAS) { const a = aro(0.62, 0.075, jeep ? NEGRO : pintura, c, l * 1.12, y, z, Math.PI); a.rotation.y = Math.PI / 2; a.scale.z = 1.5; }
    caja(0.03, 0.055, 2.05, jeep ? NEGRO : CROMO, c, l * 1.178, jeep ? 0.66 : 0.82, 0.0, 0.01); caja(0.022, 0.62, 0.03, '#23242c', c, l * 1.166, 1.0, 0.36, 0); caja(0.022, 0.62, 0.03, '#23242c', c, l * 1.166, 1.0, -0.78, 0); caja(0.05, 0.05, 0.24, CROMO, c, l * 1.185, 1.12, -0.6, 0.02);
    const e = new THREE.Group(); e.position.set(l * 1.2, 1.5, 0.52); c.add(e); capsula(0.03, 0.12, NEGRO, e, -l * 0.05, -0.08, 0); bloque(0.15, 0.11, 0.07, 0.7, pintura, e, l * 0.07, 0.03, 0, 14); bloque(0.12, 0.085, 0.02, 0.7, mat('#cfe9fb', { roughness: 0.03, metalness: 0.9 }), e, l * 0.07, 0.03, -0.065, 14);
    // asientos
    bloque(0.4, 0.42, 0.14, 0.6, '#8d3a28', c, l * 0.47, 1.52, -1.27, 18); for (let i = -1; i < 2; i++) capsula(0.03, 0.42, '#a74a35', c, l * 0.47 + i * 0.18, 1.52, -1.14); bloque(0.2, 0.13, 0.1, 0.6, '#a74a35', c, l * 0.47, 2.0, -1.3, 14); bloque(0.42, 0.12, 0.4, 0.6, '#8d3a28', c, l * 0.47, 1.14, -0.85, 18);
    // faros y luces
    const z = veloz ? 1.9 : jeep ? 2.1 : 2.0, y = veloz ? 0.86 : jeep ? 1.06 : 0.96, f = new THREE.Group(); f.position.set(l * (jeep ? 0.7 : 0.78), y, z); c.add(f); if (veloz) f.rotation.x = -0.5;
    cilindro(0.24, 0.27, 0.16, CROMO, f, 0, 0, 0, 22).rotation.x = Math.PI / 2; const cr = esfera(0.2, mat('#fffbe6', { emissive: '#fff1b0', emissiveIntensity: 0.75, roughness: 0.1 }), f, 0, 0, 0.07); cr.scale.z = 0.4; if (veloz) f.scale.set(1.15, 0.7, 1);
    bloque(0.13, 0.055, 0.05, 0.7, luz('#ff9a1f', 0.45), c, l * 0.84, 0.66, 2.02, 12); bloque(0.17, 0.1, 0.05, 0.7, luz('#ff2a2a', 0.5), c, l * 0.82, 0.95, -2.06, 12); capsula(0.07, 0.16, CROMO, c, l * 0.55, 0.4, -2.14).rotation.x = Math.PI / 2;
  }
  // parrilla, parachoques y capó
  if (jeep) { for (let i = 0; i < 7; i++) capsula(0.045, 0.34, '#101117', c, -0.42 + i * 0.14, 1.02, 2.12); caja(2.3, 0.24, 0.26, '#23252e', c, 0, 0.56, 2.14, 0.08); caja(2.2, 0.22, 0.22, '#23252e', c, 0, 0.56, -2.12, 0.08); for (const l of [-1, 1]) aro(0.09, 0.035, '#f23c33', c, l * 0.7, 0.56, 2.3); }
  else { bloque(0.46, veloz ? 0.1 : 0.17, 0.06, 0.6, CROMO, c, 0, veloz ? 0.72 : 0.9, 2.1, 20); for (let i = 0; i < (veloz ? 2 : 4); i++) caja(0.8, 0.028, 0.04, '#12131a', c, 0, (veloz ? 0.69 : 0.8) + i * 0.065, 2.155, 0.01); for (const z of [2.1, -2.1]) { const p = capsula(0.115, 1.95, veloz ? pintura : CROMO, c, 0, 0.53, z); p.rotation.z = Math.PI / 2; } if (!veloz) for (const l of [-1, 1]) capsula(0.07, 0.2, CROMO, c, l * 0.52, 0.6, 2.19); }
  const cap = bloque(0.62, 0.09, 0.62, 0.7, pintura, c, 0, veloz ? 1.13 : jeep ? 1.34 : 1.24, 1.12, 20); cap.rotation.x = veloz ? 0.22 : jeep ? 0.03 : 0.12;
  if (r() < 0.55 && !taxi) for (const l of [-1, 1]) { const t = caja(0.17, 0.03, 1.12, detalle, c, l * 0.2, veloz ? 1.2 : jeep ? 1.42 : 1.315, 1.12, 0.01); t.rotation.x = cap.rotation.x; } else esfera(0.07, CROMO, c, 0, veloz ? 1.1 : jeep ? 1.42 : 1.3, 1.62);
  if (veloz) { for (const l of [-1, 1]) caja(0.08, 0.34, 0.2, NEGRO, c, l * 0.72, 1.5, -1.85, 0.02); const a = bloque(1.12, 0.05, 0.24, 0.6, pintura, c, 0, 1.7, -1.88, 20); a.rotation.x = 0.12; }
  if (jeep) { tubo([[-0.95, 1.2, -1.42], [-0.93, 2.45, -1.45], [-0.7, 2.62, -1.45], [0.7, 2.62, -1.45], [0.93, 2.45, -1.45], [0.95, 1.2, -1.42]], 0.07, NEGRO, c, 30); for (let i = 0; i < 4; i++) { const f = cilindro(0.13, 0.13, 0.12, NEGRO, c, -0.48 + i * 0.32, 2.72, -1.4, 14); f.rotation.x = Math.PI / 2; cilindro(0.1, 0.1, 0.13, luz('#fff3b8', 0.7), c, -0.48 + i * 0.32, 2.72, -1.39, 14).rotation.x = Math.PI / 2; } const re = cilindro(0.5, 0.5, 0.3, NEGRO, c, 0, 1.15, -2.24, 22); re.rotation.x = Math.PI / 2; }
  // parabrisas
  const pb = new THREE.Group(); pb.position.set(0, 1.3, 0.55); pb.rotation.x = veloz ? -0.42 : -0.2; c.add(pb);
  tubo([[-0.98, 0, 0], [-0.95, 0.62, 0], [-0.82, 0.76, 0], [0.82, 0.76, 0], [0.95, 0.62, 0], [0.98, 0, 0]], 0.045, jeep ? NEGRO : CROMO, pb, 26);
  const vidrio = pieza(geo('vidrio', () => new THREE.PlaneGeometry(1.86, 0.72)), mat('#d5f1ff', { transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0.2, depthWrite: false }), pb, 0, 0.38, 0, false); vidrio.receiveShadow = false; const br = pieza(geo('brillo', () => { const s = new THREE.Shape(); s.moveTo(-0.8, 0.02); s.lineTo(-0.55, 0.02); s.lineTo(-0.2, 0.7); s.lineTo(-0.45, 0.7); return new THREE.ShapeGeometry(s); }), mat('#ffffff', { transparent: true, opacity: 0.2, depthWrite: false }), pb, 0, 0.02, 0.012, false); br.receiveShadow = false;
  const vo = aro(0.26, 0.04, '#15161c', c, 0.05, 1.6, 0.1); vo.rotation.x = -0.5; const vc = cilindro(0.05, 0.05, 0.26, '#2a2c36', c, 0.05, 1.53, 0.22, 10); vc.rotation.x = 1.07; bloque(0.09, 0.07, 0.04, 0.8, CROMO, c, 0.05, 1.6, 0.11, 12);
  tubo([[0.98, 1.3, -1.6], [1.0, 1.9, -1.72], [1.02, 2.7, -1.95]], 0.012, NEGRO, c, 6, 5); esfera(0.05, '#f23c33', c, 1.02, 2.72, -1.95);
  const placa = pieza(geo('placa', () => new THREE.PlaneGeometry(0.82, 0.25)), new THREE.MeshStandardMaterial({ roughness: 0.5, map: lienzo(256, 78, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d2f6e'; x.fillRect(0, 0, 34, h); x.strokeStyle = '#1d2f6e'; x.lineWidth = 7; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#ffd34d'; x.font = '900 26px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', 17, h / 2);
    x.fillStyle = '#1d2f6e'; x.font = '900 43px "Arial Black",Arial'; x.fillText(`${siglas} ${persona.placa}`, w / 2 + 14, h / 2 + 3, 200);
  }) }), c, 0, 0.52, jeep ? 2.285 : 2.235, false);
  if (taxi) { bloque(0.46, 0.17, 0.15, 0.6, luz('#fff0a0', 0.5), c, 0, 2.2, 0.42, 18); pieza(geo('taxi', () => new THREE.PlaneGeometry(0.78, 0.22)), textoTaxi(), c, 0, 2.2, 0.58, false).receiveShadow = false; for (const l of [-1, 1]) for (let i = 0; i < 14; i++) caja(0.02, 0.09, 0.13, i % 2 ? '#111' : '#fff', c, l * 1.165, 0.98, 0.85 - i * 0.135, 0); }
  equipaje(c, r, jeep, veloz);

  const ruedas = [], franja = r() < 0.4;
  for (const x of [-1.03, 1.03]) for (const [z, y] of RUEDAS) {
    const w = new THREE.Group(), l = Math.sign(x); w.position.set(x, y, z); g.add(w);
    pieza(geo('llanta', () => { const p = [[0.26, -0.15], [0.42, -0.16], [0.46, -0.11], [0.47, 0], [0.46, 0.11], [0.42, 0.16], [0.26, 0.15]].map(q => new THREE.Vector2(...q)); const q = new THREE.LatheGeometry(p, 24); q.rotateZ(Math.PI / 2); return q; }), NEGRO, w);
    const a = aro(franja ? 0.35 : 0.27, franja ? 0.028 : 0.02, franja ? '#ffffff' : '#c9d0da', w, l * 0.155, 0, 0); a.rotation.y = Math.PI / 2; const d = cilindro(0.27, 0.27, 0.2, jeep ? '#3a3d49' : '#c5ccd7', w, 0, 0, 0, 20); d.rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const q = caja(0.05, 0.2, 0.075, jeep ? '#8a90a0' : '#f2f5fa', w, l * 0.105, Math.cos(i * 1.257) * 0.14, Math.sin(i * 1.257) * 0.14, 0.02); q.rotation.x = i * 1.257; } const t = cilindro(0.075, 0.075, 0.06, veloz ? color : '#f2f5fa', w, l * 0.13, 0, 0, 14); t.rotation.z = Math.PI / 2; ruedas.push(w);
  }
  ruedas.forEach(w => fusionar(w)); fusionar(c, [placa]); sombraSuelo(g, 3.5, 5.6);
  const conductor = crearMuneco(persona.id, { mujer: esMujer(persona) }); conductor.position.set(0.05, 1.1, -0.66); conductor.scale.setScalar(1.24); c.add(conductor);
  conductor.userData.brazos[0].rotation.x = conductor.userData.brazos[1].rotation.x = -1.15;
  g.userData = { cuerpo: c, ruedas, conductor, placa, saluda: 0, fase: r() * 9, voz: null };
  return g;
}
let _taxi; const textoTaxi = () => _taxi ||= new THREE.MeshBasicMaterial({ transparent: true, map: lienzo(256, 72, (x, w, h) => { x.fillStyle = '#1a1a1a'; x.font = '900 60px "Arial Black",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', w / 2, h / 2 + 4); }) });

function equipaje(c, r, jeep, veloz) {
  if (veloz) return; const y = jeep ? 1.36 : 1.3, k = r(), g = new THREE.Group(); g.position.set(0, y, -1.72); c.add(g);
  const maleta = (w, h, d, color, x, yy, giro = 0) => { const m = new THREE.Group(); m.position.set(x, yy, 0); m.rotation.y = giro; g.add(m); bloque(w / 2, h / 2, d / 2, 0.45, color, m, 0, h / 2, 0, 20); for (const l of [-1, 1]) caja(0.07, h * 1.02, d * 1.03, '#5b3a22', m, l * w * 0.28, h / 2, 0, 0.02); aro(0.1, 0.025, '#2a2c36', m, 0, h, 0, Math.PI); for (const [a, b, q] of [['#ffd23f', 0.05, 0.6], ['#2f9be6', -0.06, 0.35]]) bloque(0.07, 0.07, 0.012, 0.9, a, m, b * w * 2, h * q, d / 2 + 0.005, 10); };
  const colores = ['#c2452d', '#2f7f8a', '#e0a02a', '#6a4aa8', '#d8557f', '#3f7d3f'], de = () => colores[Math.floor(r() * colores.length)];
  if (k < 0.5) { maleta(1.15, 0.5, 0.46, de(), 0, 0); maleta(0.85, 0.42, 0.42, de(), -0.1, 0.5, 0.12); if (k < 0.25) maleta(0.5, 0.3, 0.36, de(), 0.05, 0.92, -0.2); }
  else if (k < 0.64) { maleta(0.95, 0.44, 0.42, de(), -0.2, 0); const t = bloque(0.3, 1.25, 0.07, 0.95, '#ffd23f', g, 0.62, 0.95, 0.05, 22); t.rotation.z = -0.16; const f = bloque(0.07, 1.22, 0.075, 0.95, '#f0564a', g, 0.62, 0.95, 0.055, 16); f.rotation.z = -0.16; } // tabla de surf
  else if (k < 0.78) { maleta(0.8, 0.42, 0.42, de(), -0.4, 0); const m = new THREE.Group(); m.position.set(0.5, 0, 0); m.rotation.z = -0.18; g.add(m); bloque(0.36, 0.34, 0.13, 0.95, '#b8692b', m, 0, 0.34, 0, 20); bloque(0.27, 0.24, 0.13, 0.95, '#b8692b', m, 0, 0.78, 0, 20); cilindro(0.11, 0.11, 0.02, '#2a1a10', m, 0, 0.6, 0.13, 16).rotation.x = Math.PI / 2; caja(0.1, 0.85, 0.07, '#5b3219', m, 0, 1.35, 0.02, 0.02); caja(0.17, 0.24, 0.07, '#2a1a10', m, 0, 1.85, 0.0, 0.03); } // guitarra
  else if (k < 0.9) { maleta(1.0, 0.44, 0.44, de(), 0, 0); const o = new THREE.Group(); o.position.set(0.1, 0.44, 0); g.add(o); const p = '#b97a45'; bloque(0.26, 0.28, 0.22, 0.9, p, o, 0, 0.26, 0, 18); bloque(0.24, 0.22, 0.2, 0.92, p, o, 0, 0.66, 0, 18); for (const l of [-1, 1]) { esfera(0.09, p, o, l * 0.18, 0.85, 0); esfera(0.1, p, o, l * 0.26, 0.3, 0.1); esfera(0.12, p, o, l * 0.18, 0.08, 0.15); esfera(0.028, '#17181f', o, l * 0.08, 0.7, 0.19); } bloque(0.1, 0.08, 0.06, 0.95, '#ecc99a', o, 0, 0.6, 0.18, 12); esfera(0.03, '#17181f', o, 0, 0.63, 0.24); } // osito
  else { aro(0.42, 0.17, '#ff5a7d', g, 0, 0.55, 0); for (let i = 0; i < 4; i++) { const b = aro(0.175, 0.03, '#ffffff', g, Math.cos(i * 1.571 + 0.78) * 0.42, 0.55 + Math.sin(i * 1.571 + 0.78) * 0.42, 0); b.rotation.set(Math.PI / 2, 0, i * 1.571 + 0.78, 'ZXY'); } maleta(0.7, 0.34, 0.4, de(), 0, -0.02); } // flotador
}

/* ---------- etiqueta flotante con foto y nombre ---------- */
export function crearEtiqueta(titulo, sub, foto, color = '#101c4a', letra = '#ffffff') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 132;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true, toneMapped: false }));
  s.scale.set(2.75, 0.71, 1);
  let img = null, ultimo;
  const pintar = subtitulo => {
    if (subtitulo === ultimo) return; ultimo = subtitulo;
    const g = c.getContext('2d'); g.clearRect(0, 0, 512, 132); const x0 = foto !== undefined ? 132 : 26;
    g.font = '40px "Titular", "Arial Black", Arial'; let n = titulo; while (g.measureText(n).width > 480 - x0 && n.length > 2) n = [...n].slice(0, -2).join('') + '…';
    const largoN = g.measureText(n).width; g.font = '34px "Titular", "Arial Black", Arial'; const ancho = Math.min(504, x0 + Math.max(largoN, subtitulo ? g.measureText(subtitulo).width : 0) + 28), x = (512 - ancho) / 2;
    const d = g.createLinearGradient(0, 0, 0, 132); d.addColorStop(0, '#24378c'); d.addColorStop(1, color); g.fillStyle = d; g.beginPath(); g.roundRect(x + 4, 4, ancho - 8, 124, 34); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke();
    if (foto !== undefined) {
      g.save(); g.beginPath(); g.arc(x + 70, 66, 49, 0, 7); g.clip(); g.fillStyle = '#5570e8'; g.fillRect(x + 14, 14, 112, 104);
      if (img) g.drawImage(img, x + 20, 16, 100, 100);
      else { g.fillStyle = '#fff'; g.font = '60px "Titular", "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText([...titulo][0]?.toUpperCase() || '?', x + 70, 70); }
      g.restore(); g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.beginPath(); g.arc(x + 70, 66, 49, 0, 7); g.stroke();
    }
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = letra; g.font = '40px "Titular", "Arial Black", Arial'; g.fillText(n, x + x0, subtitulo ? 46 : 68);
    if (subtitulo) { g.fillStyle = '#ffd83a'; g.font = '34px "Titular", "Arial Black", Arial'; g.fillText(subtitulo, x + x0, 94); }
    t.needsUpdate = true;
  };
  pintar(sub);
  if (foto) { const i = new Image(); i.onload = () => { img = i; const u = ultimo; ultimo = null; pintar(u); }; i.src = foto; }
  s.userData = { pintar, soltar() { t.dispose(); s.material.dispose(); } };
  return s;
}
