import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fusionar } from './fusion.js';

const materiales = new Map();
export function mat(color, extra) {
  const k = color + JSON.stringify(extra || '');
  if (!materiales.has(k)) { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...extra }); m.userData.simple = !extra; materiales.set(k, m); }
  return materiales.get(k);
}
const geos = new Map();
const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
export function pieza(g, material, padre, x = 0, y = 0, z = 0, sombra = true) {
  const m = new THREE.Mesh(g, typeof material === 'object' ? material : mat(material));
  m.position.set(x, y, z);
  m.castShadow = sombra; m.receiveShadow = true;
  padre?.add(m);
  return m;
}
export const caja = (w, h, d, color, padre, x, y, z, r = 0.08) =>
  pieza(geo(`c${w},${h},${d},${r}`, () => r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)), color, padre, x, y, z);
export const cilindro = (r1, r2, h, color, padre, x, y, z, n = 20) => pieza(geo(`l${r1},${r2},${h},${n}`, () => new THREE.CylinderGeometry(r1, r2, h, n)), color, padre, x, y, z);
export const esfera = (r, color, padre, x, y, z) => pieza(geo(`e${r}`, () => new THREE.SphereGeometry(r, 24, 18)), color, padre, x, y, z);

export function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/* ---------- caras dibujadas de los muñecos ---------- */
const caras = new Map();
function cara(expresion, ojos, gafas) {
  const k = expresion + ojos + gafas;
  if (caras.has(k)) return caras.get(k);
  const t = lienzo(256, 256, g => {
    g.lineCap = 'round';
    const linea = (a, ...p) => { g.lineWidth = a; g.beginPath(); g.moveTo(p[0], p[1]); p.length > 4 ? g.quadraticCurveTo(p[2], p[3], p[4], p[5]) : g.lineTo(p[2], p[3]); g.stroke(); };
    for (const x of [80, 176]) {
      const l = x < 128 ? -1 : 1;
      g.strokeStyle = g.fillStyle = '#1b1410';
      if (expresion === 'risa') { linea(8, x - 22, 112, x, 80, x + 22, 112); }
      else {
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 102, 24, 30, 0, 0, 7); g.fill(); g.lineWidth = 4; g.stroke();
        g.fillStyle = ojos; g.beginPath(); g.arc(x, 104, 15, 0, 7); g.fill();
        g.fillStyle = '#111'; g.beginPath(); g.arc(x, 104, 8, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 5, 97, 5, 0, 7); g.fill();
      }
      const alto = { sorpresa: 48, aburrido: 74, triste: 62 }[expresion] || 58;
      const incl = { triste: -10, aburrido: 0 }[expresion] ?? 4;
      linea(9, x - 22, alto + (l < 0 ? -incl : incl) * -1, x + 22, alto + (l < 0 ? incl : -incl) * -1);
      if (gafas) { g.lineWidth = 7; g.beginPath(); g.arc(x, 103, 36, 0, 7); g.stroke(); }
    }
    if (gafas) linea(7, 116, 100, 140, 100);
    if (expresion === 'aburrido') linea(8, 104, 190, 152, 190);
    else if (expresion === 'triste') linea(8, 98, 204, 128, 172, 158, 204);
    else if (expresion === 'feliz') linea(8, 92, 178, 128, 214, 164, 178);
    else {
      g.fillStyle = '#5a1420'; g.beginPath();
      if (expresion === 'sorpresa') g.ellipse(128, 194, 18, 24, 0, 0, 7);
      else { g.moveTo(88, 172); g.quadraticCurveTo(128, 184, 168, 172); g.quadraticCurveTo(162, 226, 128, 226); g.quadraticCurveTo(94, 226, 88, 172); }
      g.fill(); g.lineWidth = 4; g.stroke();
      if (expresion !== 'sorpresa') { g.fillStyle = '#fff'; g.fillRect(100, 178, 56, 10); g.fillStyle = '#e8646e'; g.beginPath(); g.ellipse(128, 214, 20, 9, 0, 0, 7); g.fill(); }
    }
  });
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  caras.set(k, m);
  return m;
}

export function azarSemilla(texto) {
  let s = 2166136261;
  for (const c of String(texto)) s = Math.imul(s ^ c.codePointAt(0), 16777619);
  return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = s ^ (s >>> 13); return (t >>> 0) / 4294967296; };
}
const PIEL = ['#f6cfa6', '#e9b384', '#c98a55', '#a8683c', '#7a4a2a', '#f9dcc0'];
const PELO = ['#161412', '#5a2f16', '#a34a1c', '#f0652a', '#f3cf62', '#ff7fb6', '#3a2a1c', '#8a5bd6'];
const ROPA = ['#f4d944', '#35a7e8', '#2f3440', '#f0f0ea', '#ef5a4c', '#33b98d', '#9a6be0', '#ff9a3c', '#ff8fbc'];
const OJOS = ['#2f8f4e', '#3a6fd8', '#6b4326', '#2b9aa8'];
const TIPOS_PELO = ['corto', 'puntas', 'largo', 'gorro', 'copa', 'mono', 'gorra'];

/* ---------- muñeco de bloques ---------- */
export function crearMuneco(semilla, op = {}) {
  const r = azarSemilla(semilla), de = l => l[Math.floor(r() * l.length)];
  // Se sortea todo siempre en el mismo orden: así la persona es la misma con cualquier uniforme
  const s = { piel: de(PIEL), pelo: de(PELO), ropa: de(ROPA), n2: r(), ojos: de(OJOS), gafas: r() < 0.28, tipo: de(TIPOS_PELO) };
  const piel = op.piel || s.piel, pelo = op.colorPelo || s.pelo, ropa = op.ropa || s.ropa, otras = ROPA.filter(c => c !== ropa), ropa2 = otras[Math.floor(s.n2 * otras.length)];
  const ojos = s.ojos, gafas = op.gafas ?? s.gafas, tipo = op.pelo || s.tipo;
  const g = new THREE.Group();
  const torso = new THREE.Group(); g.add(torso);
  caja(1.05, 1.05, 0.62, ropa, torso, 0, 0.53, 0, 0.12);
  if (op.uniforme) {
    caja(0.13, 1.0, 0.05, '#f0c23a', torso, 0, 0.53, 0.31, 0.02);
    caja(1.08, 0.14, 0.66, '#f0c23a', torso, 0, 0.12, 0, 0.03);
    caja(0.26, 0.2, 0.05, '#fff', torso, 0.3, 0.74, 0.31, 0.02);
  } else if (r() < 0.6) {
    caja(0.36, 0.95, 0.05, '#fffdf5', torso, 0, 0.55, 0.3, 0.02);
    for (const l of [-1, 1]) caja(0.12, 0.98, 0.05, ropa2, torso, l * 0.24, 0.55, 0.32, 0.02);
  } else caja(0.7, 0.5, 0.06, ropa2, torso, 0, 0.35, 0.3, 0.04);

  if (op.preso) for (let i = 0; i < 3; i++) caja(1.09, 0.13, 0.67, '#17171c', torso, 0, 0.2 + i * 0.32, 0, 0.03);
  const cabeza = new THREE.Group(); cabeza.position.y = 1.08; torso.add(cabeza);
  caja(0.98, 0.94, 0.86, piel, cabeza, 0, 0.5, 0, 0.17);
  const rostro = pieza(geo('cara', () => new THREE.PlaneGeometry(0.86, 0.86)), cara('feliz', ojos, gafas), cabeza, 0, 0.47, 0.437, false);
  if (tipo === 'gorro') {
    const c2 = de(['#ffffff', '#ffd84a', '#ff5a5a']);
    [0, 1, 2, 3].forEach(i => caja(1.06 - i * 0.16, 0.18, 0.96 - i * 0.14, i % 2 ? c2 : ropa, cabeza, 0, 0.92 + i * 0.16, 0, 0.08));
    esfera(0.17, '#fff', cabeza, 0, 1.6, 0);
  } else if (tipo === 'copa') {
    cilindro(0.72, 0.72, 0.07, '#16161c', cabeza, 0, 0.98, 0); cilindro(0.46, 0.44, 0.62, '#16161c', cabeza, 0, 1.28, 0); cilindro(0.47, 0.47, 0.12, ropa2, cabeza, 0, 1.06, 0);
  } else if (tipo === 'gorra' || tipo === 'boina') {
    const c = op.uniforme ? '#14161f' : ropa;
    caja(1.06, 0.3, 0.96, c, cabeza, 0, 0.98, 0, 0.13); caja(0.8, 0.07, 0.4, c, cabeza, 0, 0.88, 0.6, 0.03);
  } else {
    caja(1.08, 0.28, 0.98, pelo, cabeza, 0, 0.98, -0.02, 0.12);
    caja(1.08, 0.72, 0.3, pelo, cabeza, 0, 0.66, -0.36, 0.1);
    for (const l of [-1, 1]) caja(0.14, tipo === 'largo' ? 0.95 : 0.38, 0.5, pelo, cabeza, l * 0.5, tipo === 'largo' ? 0.45 : 0.78, -0.12, 0.06);
    if (tipo === 'puntas') for (let i = 0; i < 5; i++) { const p = caja(0.2, 0.34, 0.7, pelo, cabeza, -0.4 + i * 0.2, 1.17, 0, 0.07); p.rotation.z = (2 - i) * 0.12; }
    else for (let i = 0; i < 4; i++) caja(0.25, 0.2 + (i % 2) * 0.08, 0.12, pelo, cabeza, -0.38 + i * 0.253, 0.86, 0.45, 0.05);
    if (tipo === 'mono') esfera(0.27, pelo, cabeza, 0, 1.25, -0.05);
  }
  if (op.uniforme) { // auriculares con micrófono
    for (const l of [-1, 1]) caja(0.14, 0.34, 0.34, '#111', cabeza, l * 0.54, 0.5, 0, 0.06);
    const b = cilindro(0.025, 0.025, 0.5, '#111', cabeza, -0.46, 0.27, 0.3, 8); b.rotation.x = 1.1;
    esfera(0.055, '#f0c23a', cabeza, -0.4, 0.17, 0.52);
  }
  if (op.lentes) { for (const l of [-1, 1]) { caja(0.42, 0.34, 0.06, '#e9b63c', cabeza, l * 0.23, 0.56, 0.45, 0.1); caja(0.35, 0.27, 0.08, mat('#0d1326', { roughness: 0.12 }), cabeza, l * 0.23, 0.56, 0.455, 0.09); } caja(0.14, 0.05, 0.06, '#e9b63c', cabeza, 0, 0.62, 0.46, 0.02); caja(0.3, 0.26, 0.06, '#f0c23a', cabeza, 0, 1.06, 0.48, 0.05); }
  const brazos = [-1, 1].map(l => {
    const b = new THREE.Group(); b.position.set(l * 0.68, 0.94, 0); torso.add(b);
    caja(0.36, 0.72, 0.4, ropa, b, 0, -0.26, 0, 0.12); caja(0.33, 0.3, 0.36, op.uniforme ? '#f4f4f4' : piel, b, 0, -0.72, 0, 0.11);
    return b;
  });
  const piernas = op.piernas ? [-1, 1].map(l => {
    const p = new THREE.Group(); p.position.set(l * 0.27, 0, 0); g.add(p);
    caja(0.46, 0.8, 0.5, op.uniforme ? '#16264f' : ropa2, p, 0, -0.38, 0, 0.08); caja(0.48, 0.22, 0.62, '#17171c', p, 0, -0.86, 0.05, 0.08);
    return p;
  }) : [];
  fusionar(cabeza, [rostro]); brazos.forEach(b => fusionar(b)); piernas.forEach(p => fusionar(p)); fusionar(torso, [cabeza, ...brazos]);
  g.userData = { torso, cabeza, brazos, piernas, expresion(e) { rostro.material = cara(e, ojos, gafas); } };
  return g;
}

/* ---------- auto descapotable ---------- */
const AUTOS = ['#7f78e6', '#2fc3ac', '#f4493c', '#a64fd8', '#f5c61c', '#3aa0ee', '#ff8b3a', '#b0a04a', '#ff77ad', '#5cc75a'];
export function crearAuto(persona, siglas) {
  const r = azarSemilla(persona.id + 'auto'), g = new THREE.Group();
  const color = AUTOS[Math.floor(r() * AUTOS.length)], taxi = color === '#f5c61c' && r() < 0.7;
  const c = new THREE.Group(); g.add(c);
  const brillo = mat(color, { roughness: 0.38 });
  caja(2.3, 0.62, 4.1, brillo, c, 0, 0.78, 0, 0.14);
  caja(2.2, 0.34, 1.5, brillo, c, 0, 1.18, 1.24, 0.12);
  for (const l of [-1, 1]) caja(0.16, 0.42, 2.4, brillo, c, l * 1.07, 1.2, -0.7, 0.06);
  caja(2.2, 0.5, 0.2, brillo, c, 0, 1.22, -1.92, 0.07);
  caja(1.94, 0.1, 2.2, '#3a2a26', c, 0, 1.11, -0.75, 0.02);
  const franja = r() < 0.6 ? ['#111218', '#ffffff', '#5cc4ff'][Math.floor(r() * 3)] : null;
  if (franja && !taxi) for (const l of [-1, 1]) caja(0.24, 0.03, 1.36, franja, c, l * 0.27, 1.355, 1.24, 0.01);
  for (const l of [-1, 1]) {
    caja(0.72, 0.62, 0.22, '#7c3b2a', c, l * 0.5, 1.46, -1.28, 0.09);
    caja(0.07, 0.78, 0.07, '#1b1c22', c, l * 1.0, 1.7, 0.5, 0.02).rotation.x = -0.14;
    caja(0.42, 0.26, 0.09, mat('#fffbe2', { emissive: '#fff3b0', emissiveIntensity: 0.55 }), c, l * 0.8, 0.95, 2.04, 0.05);
    caja(0.24, 0.1, 0.07, '#ff9d2e', c, l * 0.82, 0.72, 2.05, 0.02);
    caja(0.16, 0.2, 0.12, brillo, c, l * 1.24, 1.5, 0.58, 0.04);
  }
  caja(2.08, 0.08, 0.08, '#1b1c22', c, 0, 2.08, 0.445, 0.02);
  pieza(geo('vidrio', () => new THREE.PlaneGeometry(1.95, 0.72)), mat('#bfeaff', { transparent: true, opacity: 0.22, depthWrite: false }), c, 0, 1.7, 0.5, false).rotation.x = -0.14;
  for (let i = 0; i < 3; i++) caja(1.0, 0.045, 0.05, '#14151a', c, 0, 0.88 + i * 0.09, 2.05, 0.01);
  caja(2.36, 0.2, 0.2, '#a9afb8', c, 0, 0.5, 2.1, 0.08); caja(2.36, 0.2, 0.2, '#a9afb8', c, 0, 0.5, -2.08, 0.08);
  const placa = pieza(geo('placa', () => new THREE.PlaneGeometry(0.82, 0.25)), new THREE.MeshStandardMaterial({ map: lienzo(256, 78, (x, w, h) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1d2f6e'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
    x.fillStyle = '#1d2f6e'; x.font = '900 46px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${siglas} ${persona.placa}`, w / 2, h / 2 + 3);
  }) }), c, 0, 0.52, 2.215, false);
  if (taxi) {
    caja(0.95, 0.3, 0.26, '#fff3a8', c, 0, 2.28, 0.44, 0.05);
    const rotulo = pieza(geo('taxi', () => new THREE.PlaneGeometry(0.85, 0.24)), new THREE.MeshBasicMaterial({ transparent: true, map: textoTaxi() }), c, 0, 2.28, 0.575, false); rotulo.castShadow = false;
  }
  const volante = pieza(geo('volante', () => new THREE.TorusGeometry(0.25, 0.045, 8, 22)), '#15151a', c, 0.05, 1.62, 0.12); volante.rotation.x = -0.45;
  const ruedas = [];
  for (const x of [-1.1, 1.1]) for (const z of [-1.3, 1.32]) {
    const w = new THREE.Group(); w.position.set(x, 0.45, z); g.add(w);
    cilindro(0.46, 0.46, 0.32, '#17181c', w).rotation.z = Math.PI / 2; cilindro(0.25, 0.25, 0.34, '#c9ced6', w, 0, 0, 0, 10).rotation.z = Math.PI / 2;
    ruedas.push(w);
  }
  ruedas.forEach(w => fusionar(w)); fusionar(c, [placa]);
  const conductor = crearMuneco(persona.id); conductor.position.set(0.05, 1.1, -0.66); conductor.scale.setScalar(1.24); c.add(conductor);
  conductor.userData.brazos[0].rotation.x = conductor.userData.brazos[1].rotation.x = -1.15;
  g.userData = { cuerpo: c, ruedas, conductor, placa, saluda: 0, fase: r() * 9 };
  return g;
}
let _taxi; const textoTaxi = () => _taxi ||= lienzo(256, 72, (x, w, h) => { x.fillStyle = '#1a1a1a'; x.font = '900 60px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', w / 2, h / 2 + 4); });

/* ---------- etiqueta flotante con foto y nombre ---------- */
export function crearEtiqueta(titulo, sub, foto, color = '#0e1b44') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 132;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true }));
  s.scale.set(2.75, 0.71, 1);
  let img = null, ultimo;
  const pintar = subtitulo => {
    if (subtitulo === ultimo) return; ultimo = subtitulo;
    const g = c.getContext('2d'); g.clearRect(0, 0, 512, 132);
    g.fillStyle = color; g.globalAlpha = 0.93; g.beginPath(); g.roundRect(4, 4, 504, 124, 26); g.fill(); g.globalAlpha = 1;
    const x0 = foto !== undefined ? 128 : 24;
    if (foto !== undefined) {
      g.save(); g.beginPath(); g.roundRect(14, 14, 104, 104, 20); g.clip(); g.fillStyle = '#5570c8'; g.fillRect(14, 14, 104, 104);
      if (img) g.drawImage(img, 14, 14, 104, 104);
      else { g.fillStyle = '#fff'; g.font = '900 64px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText([...titulo][0]?.toUpperCase() || '?', 66, 70); }
      g.restore();
    }
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '800 44px "Segoe UI", Arial, sans-serif';
    let n = titulo; while (g.measureText(n).width > 490 - x0 && n.length > 2) n = [...n].slice(0, -2).join('') + '…';
    g.fillText(n, x0, subtitulo ? 44 : 68);
    if (subtitulo) { g.fillStyle = '#ffd83a'; g.font = '900 38px "Segoe UI", Arial, sans-serif'; g.fillText(subtitulo, x0, 94); }
    t.needsUpdate = true;
  };
  pintar(sub);
  if (foto) { const i = new Image(); i.onload = () => { img = i; const u = ultimo; ultimo = null; pintar(u); }; i.src = foto; }
  s.userData = { pintar, soltar() { t.dispose(); s.material.dispose(); } };
  return s;
}

/* ---------- el jefe de la aduana ---------- */
function superforma(g, ex) { // esfera → bloque redondeado
  const p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** ex;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)), f(p.getY(i)), f(p.getZ(i)));
  return p;
}
export function crearJefe(siglas) {
  const PIELJ = mat('#f0b184', { roughness: 0.6 }), RUBIO = mat('#f0d07a', { roughness: 0.55 }), RUBIO2 = mat('#e2b95a', { roughness: 0.55 });
  const TRAJE = '#1b2c63', g = new THREE.Group();
  for (const l of [-1, 1]) { caja(0.62, 1.15, 0.7, '#172552', g, l * 0.36, 0.78, 0, 0.18); const z = esfera(0.36, mat('#0b0b0f', { roughness: 0.25 }), g, l * 0.38, 0.2, 0.16); z.scale.set(1, 0.6, 1.5); }
  const torso = new THREE.Group(); torso.position.y = 1.25; g.add(torso);
  const cuerpo = new THREE.SphereGeometry(1, 40, 30); const pc = superforma(cuerpo, 0.62);
  for (let i = 0; i < pc.count; i++) { const y = pc.getY(i); const k = 1 - Math.max(0, y) * 0.22; pc.setXYZ(i, pc.getX(i) * 1.0 * k, y * 0.92, pc.getZ(i) * 0.66 * k); }
  cuerpo.computeVertexNormals(); pieza(cuerpo, TRAJE, torso, 0, 0.8, 0);
  const frente = (w, h, c, x, y, z, rz = 0, rx = 0) => { const m = caja(w, h, 0.08, c, torso, x, y, z, 0.03); m.rotation.set(rx, 0, rz); return m; };
  frente(0.62, 0.85, '#ffffff', 0, 1.18, 0.57, 0, -0.14);
  for (const l of [-1, 1]) { frente(0.3, 0.95, '#22367a', l * 0.34, 1.12, 0.62, l * -0.28, -0.12); frente(0.3, 0.16, '#fff', l * 0.17, 1.6, 0.56, l * 0.5, -0.2); }
  frente(0.22, 0.2, '#d8121f', 0, 1.5, 0.66, 0.0, -0.12); frente(0.29, 1.12, '#e61524', 0, 0.86, 0.7, 0, 0.02); 
  const punta = frente(0.2, 0.2, '#e61524', 0, 0.3, 0.7, Math.PI / 4); punta.position.z = 0.69;
  esfera(0.05, '#e0b64a', torso, 0.16, 0.35, 0.68);
  const insignia = pieza(new THREE.PlaneGeometry(0.36, 0.42), new THREE.MeshStandardMaterial({ transparent: true, map: lienzo(180, 210, x => {
    x.fillStyle = '#f0bd35'; x.beginPath(); x.moveTo(90, 4); x.lineTo(174, 34); x.quadraticCurveTo(178, 150, 90, 206); x.quadraticCurveTo(2, 150, 6, 34); x.fill();
    x.fillStyle = '#16264f'; x.beginPath(); x.moveTo(90, 24); x.lineTo(156, 48); x.quadraticCurveTo(156, 140, 90, 184); x.quadraticCurveTo(24, 140, 24, 48); x.fill();
    x.fillStyle = '#ffd95a'; x.textAlign = 'center'; x.font = '900 58px Arial'; x.fillText(siglas.slice(0, 3), 90, 104); x.font = '900 24px Arial'; x.fillText('ADUANA', 90, 138);
  }) }), torso, 0.6, 1.12, 0.66, false); insignia.rotation.set(-0.1, 0.32, 0);

  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.72, 0.02); torso.add(cabeza);
  const cr = new THREE.SphereGeometry(1, 72, 54), p = superforma(cr, 0.74);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const papada = Math.exp(-(((y + 0.52) / 0.38) ** 2)); x *= 0.9 + papada * 0.17; z *= 0.86 + papada * 0.07;
    if (z > 0) for (const l of [-1, 1]) z -= 0.07 * Math.exp(-(((x - l * 0.36) / 0.22) ** 2) - ((y - 0.17) / 0.15) ** 2); // cuencas
    p.setXYZ(i, x * 0.86, y * 0.96, z * 0.9);
  }
  cr.computeVertexNormals(); pieza(cr, PIELJ, cabeza, 0, 0.92, 0);
  for (const l of [-1, 1]) { const o = esfera(0.2, PIELJ, cabeza, l * 0.86, 0.95, -0.05); o.scale.set(0.45, 1.15, 0.8); const m = esfera(0.2, mat('#f59a78', { transparent: true, opacity: 0.16 }), cabeza, l * 0.5, 0.64, 0.62); m.scale.set(1, 0.75, 0.25); m.castShadow = false; }
  const nariz = esfera(0.135, mat('#eda27a', { roughness: 0.6 }), cabeza, 0, 0.8, 0.84); nariz.scale.set(0.95, 0.85, 1);
  const puente = esfera(0.12, PIELJ, cabeza, 0, 0.98, 0.76); puente.scale.set(0.72, 1.6, 0.7);
  const ojos = [], parpados = [], cejas = [];
  for (const l of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(l * 0.31, 1.08, 0.7); cabeza.add(o);
    const b = esfera(0.17, mat('#ffffff', { roughness: 0.25 }), o, 0, 0, 0); b.scale.set(1.12, 0.78, 0.55);
    const iris = new THREE.Group(); o.add(iris);
    esfera(0.072, mat('#4f86c6', { roughness: 0.3 }), iris, 0, 0, 0.075).scale.z = 0.4; esfera(0.038, '#0c0c10', iris, 0, 0, 0.1).scale.z = 0.4; esfera(0.015, mat('#fff', { emissive: '#fff' }), iris, 0.022, 0.024, 0.118);
    const s = esfera(0.185, mat('#e8a478'), o, 0, 0.085, 0.004); s.scale.set(1.14, 0.55, 0.62);
    const inf = esfera(0.18, mat('#e8a478'), o, 0, -0.13, -0.01); inf.scale.set(1.12, 0.38, 0.58);
    const c = caja(0.42, 0.105, 0.14, RUBIO2, cabeza, l * 0.32, 1.32, 0.76, 0.05); c.rotation.z = l * 0.16; 
    ojos.push(iris); parpados.push(s); cejas.push(c);
  }
  const boca = new THREE.Group(); boca.position.set(0, 0.45, 0.79); cabeza.add(boca);
  const hueco = esfera(0.2, mat('#5b1218'), boca, 0, 0, 0.0); const dientes = caja(0.26, 0.06, 0.05, '#fff', boca, 0, 0.05, 0.075, 0.02);
  const labioS = pieza(new THREE.TorusGeometry(0.23, 0.036, 10, 24, Math.PI), '#d07c62', boca, 0, 0, 0.055), labioI = pieza(new THREE.TorusGeometry(0.23, 0.04, 10, 24, Math.PI), '#d07c62', boca, 0, 0, 0.055);
  labioI.rotation.z = Math.PI;
  // gafas doradas de aviador
  const lentes = new THREE.Group(); cabeza.add(lentes); const ORO = mat('#e9b63c', { roughness: 0.3 }), OSCURO = mat('#0d1428', { roughness: 0.08 });
  for (const l of [-1, 1]) { const f = (k, m, z) => { const q = new THREE.SphereGeometry(1, 28, 20); superforma(q, 0.75); const o = pieza(q, m, lentes, l * 0.36, 0, z); o.scale.set(0.32 * k, 0.235 * k, 0.07); o.rotation.y = l * 0.2; o.castShadow = false; }; f(1.12, ORO, 0); f(1, OSCURO, 0.025); const b = caja(0.09, 0.025, 0.02, mat('#ffffff', { transparent: true, opacity: 0.7 }), lentes, l * 0.36 - 0.12, 0.08, 0.098, 0.005); b.rotation.z = 0.9; const p = caja(0.05, 0.05, 0.95, ORO, lentes, l * 0.8, 0.07, -0.42, 0.01); p.rotation.y = l * -0.1; }
  caja(0.2, 0.055, 0.06, ORO, lentes, 0, 0.08, 0.03, 0.02); let bajadas = 1;
  // peinado: casquete + mechones barridos hacia un lado
  const cq = new THREE.SphereGeometry(1, 48, 30, 0, Math.PI * 2, 0, Math.PI * 0.56), pq = superforma(cq, 0.74);
  for (let i = 0; i < pq.count; i++) { const y = pq.getY(i), z = pq.getZ(i); pq.setXYZ(i, pq.getX(i) * 0.86, Math.max(y, z > 0.3 ? 0.55 : -0.25) * 1.0, z * 0.86 - 0.05); }
  cq.computeVertexNormals(); pieza(cq, RUBIO, cabeza, 0, 1.0, 0);
  const nuca = caja(1.42, 0.9, 0.5, RUBIO2, cabeza, 0, 0.98, -0.6, 0.22); nuca.castShadow = false;
  for (let i = 0; i < 15; i++) {
    const k = i / 14, z0 = 0.74 - k * 1.3, alto = 1.72 + Math.sin(Math.min(1, k * 2) * Math.PI / 2) * 0.32 - Math.max(0, k - 0.7) * 0.5;
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.8, 1.44 - k * 0.12, z0 - 0.2), new THREE.Vector3(-0.6, alto - 0.14, z0 + 0.04), new THREE.Vector3(0.02, alto + 0.05, z0 + 0.14 * (1 - k)),
      new THREE.Vector3(0.62, alto - 0.2, z0), new THREE.Vector3(0.9, 1.42 - k * 0.2, z0 - 0.35)]);
    const m = pieza(new THREE.TubeGeometry(curva, 22, 0.125, 8), i % 3 === 1 ? RUBIO2 : RUBIO, cabeza); m.castShadow = i % 3 === 0;
  }
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) { const m = caja(0.14, 0.62 - i * 0.05, 0.3, i % 2 ? RUBIO2 : RUBIO, cabeza, l * 0.83, 1.28, -0.0 - i * 0.24, 0.06); m.rotation.x = 0.35; }

  const brazos = [-1, 1].map(l => {
    const h = new THREE.Group(); h.position.set(l * 0.86, 1.32, 0); torso.add(h);
    const sup = pieza(new THREE.CapsuleGeometry(0.27, 0.42, 6, 16), TRAJE, h, 0, -0.3, 0);
    const codo = new THREE.Group(); codo.position.y = -0.62; h.add(codo);
    pieza(new THREE.CapsuleGeometry(0.235, 0.34, 6, 16), TRAJE, codo, 0, -0.24, 0); cilindro(0.215, 0.215, 0.12, '#fff', codo, 0, -0.52, 0);
    const mano = new THREE.Group(); mano.position.y = -0.7; codo.add(mano);
    esfera(0.19, PIELJ, mano, 0, 0, 0).scale.set(1, 1.05, 0.75);
    const dedos = []; for (let i = 0; i < 4; i++) { const d = pieza(new THREE.CapsuleGeometry(0.052, 0.14, 4, 8), PIELJ, mano, -0.12 + i * 0.08, -0.22, 0.02); dedos.push(d); }
    const pulgar = pieza(new THREE.CapsuleGeometry(0.055, 0.11, 4, 8), PIELJ, mano, -l * 0.19, -0.06, 0.07); pulgar.rotation.z = -l * 0.7;
    return { h, codo, mano, dedos, sup };
  });
  const tablilla = new THREE.Group(); brazos[0].mano.add(tablilla); tablilla.position.set(0.1, -0.1, 0.16); tablilla.rotation.set(1.9, 0, 0);
  caja(0.72, 0.95, 0.05, '#9a5a2c', tablilla, 0, 0, 0, 0.03); caja(0.6, 0.8, 0.03, '#fdfdf6', tablilla, 0, -0.03, 0.035, 0.01); caja(0.26, 0.1, 0.08, '#b8bec8', tablilla, 0, 0.44, 0.04, 0.02);
  const mazo = new THREE.Group(); brazos[0].mano.add(mazo); mazo.position.set(0, -0.12, 0.1);
  const mango = cilindro(0.055, 0.055, 0.9, '#7a3f1d', mazo, 0, 0, 0.3); mango.rotation.x = Math.PI / 2; const cz = cilindro(0.21, 0.21, 0.56, '#c62828', mazo, 0, 0, 0.78); 
  cilindro(0.225, 0.225, 0.08, '#f0bd35', mazo, 0, 0.18, 0.78); cilindro(0.225, 0.225, 0.08, '#f0bd35', mazo, 0, -0.18, 0.78); cz.castShadow = true;

  // [hombro.x, hombro.z, codo.x, codo.z] de cada brazo (0 = izquierda en pantalla)
  const POSES = {
    quieto: [[0.05, -0.16, -0.25, 0], [0.05, 0.16, -0.25, 0]],
    cruzado: [[-0.55, 0.12, -1.35, 0.95], [-0.55, -0.12, -1.5, -0.95]],
    leer: [[-0.5, -0.05, -1.35, 0.35], [-0.6, 0.0, -1.5, -0.6]],
    hablar: [[-0.6, -0.35, -1.3, -0.3], [-0.45, 0.35, -1.2, 0.3]],
    senalar: [[-1.25, -0.45, -0.5, -0.1], [0.05, 0.2, -0.4, 0]],
    dedo: [[-0.75, -0.35, -2.0, 0], [0.05, 0.2, -0.4, 0]],
    mazoArriba: [[-2.2, -0.35, -0.9, 0], [0.05, 0.2, -0.4, 0]],
    mazoAbajo: [[-0.95, -0.15, -0.35, 0], [0.05, 0.2, -0.4, 0]],
  };
  let pose = 'quieto', animo = 'serio', giro = 0, inclina = 0, parpadeo = 2, sonrisa = 0;
  const jefe = { grupo: g, gafas: 0, cabeza, boca: 0, mirar(y, x = 0) { giro = y; inclina = x; }, pose(n) { pose = n; }, animo(n) { animo = n; },
    actualizar(dt, t) {
      const k = 1 - Math.exp(-dt * (pose.startsWith('mazo') ? 18 : 7));
      const destino = POSES[pose];
      brazos.forEach((b, i) => {
        const d = destino[i], v = pose === 'hablar' ? Math.sin(t * 3.2 + i * 1.7) * 0.22 : 0;
        b.h.rotation.x += (d[0] + v * 0.5 - b.h.rotation.x) * k; b.h.rotation.z += (d[1] - b.h.rotation.z) * k;
        b.codo.rotation.x += (d[2] + v - b.codo.rotation.x) * k; b.codo.rotation.z += (d[3] - b.codo.rotation.z) * k;
        b.dedos.forEach((e, j) => { const cerrado = (pose === 'dedo' || pose === 'senalar') && i === 0 ? j !== 1 : pose.startsWith('mazo') && i === 0; e.rotation.x += ((cerrado ? -1.7 : -0.25) - e.rotation.x) * k; });
      });
      bajadas += ((this.gafas === 'bajas' ? 1 : 0) - bajadas) * k; lentes.visible = !!this.gafas; lentes.position.set(0, 1.08 - bajadas * 0.4, 0.92 + bajadas * 0.12); lentes.rotation.x = bajadas * 0.22;
      tablilla.visible = pose === 'leer'; mazo.visible = pose.startsWith('mazo');
      cabeza.rotation.y += (giro - cabeza.rotation.y) * k * 0.7;
      cabeza.rotation.x += (inclina + (this.boca > 0.05 ? Math.sin(t * 7) * 0.035 : 0) - cabeza.rotation.x) * k;
      cabeza.rotation.z = Math.sin(t * 0.9) * 0.025;
      torso.scale.y = 1 + Math.sin(t * 2.1) * 0.008; torso.rotation.y = cabeza.rotation.y * 0.22;
      parpadeo -= dt; if (parpadeo < -0.13) parpadeo = 1.6 + Math.random() * 3;
      const cierra = parpadeo < 0 ? 1 : { enojado: 0.42, feliz: 0.3, aburrido: 0.62 }[animo] ?? 0.34;
      parpados.forEach(s => { s.scale.y = 0.5 + cierra * 0.42; s.position.y = 0.115 - cierra * 0.115; });
      ojos.forEach(o => { o.position.x = Math.max(-0.07, Math.min(0.07, Math.sin(t * 0.6) * 0.04 + giro * 0.05)); });
      cejas.forEach((c, i) => { const l = i ? 1 : -1; const r = { enojado: 0.34, feliz: -0.14, aburrido: 0.02 }[animo] ?? 0.14; c.rotation.z += (l * r - c.rotation.z) * k; c.position.y += ((animo === 'feliz' ? 1.37 : 1.31) - c.position.y) * k; });
      const a = this.boca;
      sonrisa += (({ feliz: 1, enojado: -1 }[animo] ?? -0.4) - sonrisa) * k;
      hueco.visible = dientes.visible = a > 0.06; hueco.scale.set(1.05 - a * 0.2, 0.16 + a * 0.75, 0.36); dientes.position.y = 0.035 + a * 0.07;
      labioS.scale.set(1, Math.max(0.05, a * 0.72 + Math.max(0, -sonrisa) * 0.34), 1); labioI.scale.set(1, Math.max(0.05, a * 0.78 + Math.max(0, sonrisa) * 0.42), 1);
      labioI.position.y = a < 0.06 && sonrisa < 0 ? 0.0 : 0; labioI.visible = a > 0.06 || sonrisa > 0; labioS.visible = a > 0.06 || sonrisa <= 0;
    } };
  return jefe;
}

/* ---------- animales ---------- */
export const ANIMALES = ['oveja', 'gallina', 'vaca', 'cerdo'];
export function crearAnimal(tipo) {
  const g = new THREE.Group(), patas = [];
  const pata = (x, z, alto, color, a = 0.16) => { const p = new THREE.Group(); p.position.set(x, alto, z); g.add(p); caja(a, alto, a, color, p, 0, -alto / 2, 0, 0.04); patas.push(p); };
  const ojitos = (x, y, z, s = 0.06) => { for (const l of [-1, 1]) { esfera(s * 1.6, '#fff', g, l * x, y, z); esfera(s, '#111', g, l * x, y, z + s * 1.1); } };
  if (tipo === 'gallina') {
    const c = esfera(0.42, '#ffffff', g, 0, 0.72, 0); c.scale.set(0.85, 0.9, 1.15);
    caja(0.12, 0.5, 0.3, '#f1f1f1', g, 0, 1.0, -0.5, 0.05).rotation.x = -0.5;
    esfera(0.24, '#ffffff', g, 0, 1.28, 0.32); const pico = pieza(new THREE.ConeGeometry(0.08, 0.2, 8), '#ff9f1c', g, 0, 1.25, 0.6); pico.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) esfera(0.075, '#e4262c', g, 0, 1.52 - i * 0.03, 0.4 - i * 0.1); esfera(0.07, '#e4262c', g, 0, 1.08, 0.52);
    ojitos(0.13, 1.34, 0.49, 0.035); for (const l of [-1, 1]) { esfera(0.26, '#ececec', g, l * 0.34, 0.76, -0.05).scale.set(0.35, 0.8, 1.2); pata(l * 0.15, 0, 0.36, '#ff9f1c', 0.07); }
  } else {
    const c = { oveja: ['#ffffff', '#26262b'], vaca: ['#ffffff', '#f0b9a8'], cerdo: ['#ffa9bd', '#ff8ea8'] }[tipo];
    if (tipo === 'oveja') for (let i = 0; i < 16; i++) { const a = i * 2.4; esfera(0.36, c[0], g, Math.cos(a) * 0.36, 1.02 + Math.sin(a * 1.7) * 0.26, (i / 15 - 0.5) * 1.15); }
    else caja(0.95, 0.85, 1.6, c[0], g, 0, 1.0, 0, 0.28);
    if (tipo === 'vaca') { for (const [x, y, z] of [[0.45, 1.15, 0.3], [-0.45, 0.95, -0.3], [0.45, 0.9, -0.5], [0, 1.38, -0.1]]) esfera(0.26, '#1d1d22', g, x, y, z).scale.set(x ? 0.25 : 1, x ? 1 : 0.25, 1); }
    const cab = { oveja: '#26262b', vaca: '#ffffff', cerdo: '#ffa9bd' }[tipo];
    caja(0.56, 0.6, 0.55, cab, g, 0, 1.42, 0.95, 0.16);
    if (tipo === 'oveja') { esfera(0.3, '#fff', g, 0, 1.76, 0.86); } else { caja(0.42, 0.28, 0.2, c[1], g, 0, 1.28, 1.26, 0.09); for (const l of [-1, 1]) esfera(0.04, '#6b2a35', g, l * 0.09, 1.29, 1.36); }
    if (tipo === 'vaca') for (const l of [-1, 1]) pieza(new THREE.ConeGeometry(0.07, 0.24, 8), '#eadcb8', g, l * 0.2, 1.82, 0.92);
    for (const l of [-1, 1]) caja(0.26, 0.14, 0.1, cab, g, l * 0.4, 1.56, 0.86, 0.04).rotation.z = l * -0.4;
    ojitos(0.15, 1.52, 1.2);
    for (const x of [-0.3, 0.3]) for (const z of [-0.5, 0.5]) pata(x, z, 0.62, tipo === 'cerdo' ? '#ff8ea8' : '#26262b', 0.2);
  }
  g.userData = { andar(t) { patas.forEach((p, i) => { p.rotation.x = Math.sin(t * 13 + (i % 3 ? Math.PI : 0)) * 0.6; }); g.position.y = Math.abs(Math.sin(t * 13)) * 0.12; } };
  return g;
}
