// Animales que cruzan la frontera y el perro policía de Migraciones.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { aro, bloque, caja, capsula, cilindro, esfera, mat, ORO, pieza, tuboVariable } from './formas.js';

const NEGRO = '#17181f', brillante = mat('#0c0c12', { roughness: 0.08 });
function ojitos(padre, x, y, z, s) { for (const l of [-1, 1]) { esfera(s * 1.7, mat('#ffffff', { roughness: 0.15 }), padre, l * x, y, z).scale.z = 0.7; esfera(s, brillante, padre, l * x * 0.96, y, z + s * 0.95); esfera(s * 0.32, '#ffffff', padre, l * x * 0.96 + s * 0.35, y + s * 0.4, z + s * 1.75); } }

export const ANIMALES = ['oveja', 'gallina', 'vaca', 'cerdo'];
export function crearAnimal(tipo) {
  const g = new THREE.Group(), patas = [], cuerpo = new THREE.Group(); g.add(cuerpo);
  const pata = (x, z, alto, color, a, casco = NEGRO) => { const p = new THREE.Group(); p.position.set(x, alto, z); g.add(p); capsula(a, alto - a * 1.6, color, p, 0, -alto * 0.45, 0); bloque(a * 1.25, a * 0.7, a * 1.4, 0.7, casco, p, 0, -alto + a * 0.6, a * 0.2, 12); patas.push(fusionar(p)); };
  if (tipo === 'gallina') {
    bloque(0.38, 0.4, 0.5, 0.92, '#ffffff', cuerpo, 0, 0.74, 0); for (let i = 0; i < 5; i++) { const p = bloque(0.06, 0.3, 0.13, 0.9, i % 2 ? '#e6e9f0' : '#ffffff', cuerpo, (i - 2) * 0.09, 1.08, -0.5, 12); p.rotation.set(-0.7, 0, (2 - i) * 0.2); }
    bloque(0.23, 0.3, 0.22, 0.95, '#ffffff', cuerpo, 0, 1.24, 0.34); const pico = pieza(new THREE.ConeGeometry(0.09, 0.24, 10), '#ff9a1a', cuerpo, 0, 1.27, 0.64); pico.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) esfera(0.085, '#ee2a30', cuerpo, 0, 1.56 - i * 0.03, 0.42 - i * 0.12); bloque(0.05, 0.1, 0.05, 0.95, '#ee2a30', cuerpo, 0, 1.1, 0.57, 10); ojitos(cuerpo, 0.13, 1.35, 0.5, 0.04);
    for (const l of [-1, 1]) { const a = bloque(0.08, 0.24, 0.34, 0.95, '#e6e9f0', cuerpo, l * 0.37, 0.8, -0.05, 16); a.rotation.x = 0.3; pata(l * 0.15, 0, 0.36, '#ff9a1a', 0.045, '#ff9a1a'); }
  } else {
    const [piel, hocico, oreja] = { oveja: ['#3a3134', '#4d4246', '#3a3134'], vaca: ['#ffffff', '#f7b7a9', '#ffffff'], cerdo: ['#ffa3ba', '#ff86a3', '#ff8fab'] }[tipo];
    if (tipo === 'oveja') { bloque(0.55, 0.45, 0.8, 0.9, '#f5f1e8', cuerpo, 0, 1.02, 0); for (let i = 0; i < 46; i++) { const y = 1 - (i + 0.5) / 46 * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; esfera(0.2, i % 3 ? '#ffffff' : '#f1ece0', cuerpo, Math.cos(a) * r * 0.5, 1.04 + y * 0.4, Math.sin(a) * r * 0.76); } } else bloque(0.52, 0.46, 0.85, 0.78, piel, cuerpo, 0, 1.0, 0, 30);
    if (tipo === 'vaca') { for (const [x, y, z, s] of [[0.4, 1.12, 0.32, 0.3], [-0.42, 0.98, -0.25, 0.33], [0.42, 0.95, -0.5, 0.22], [0.05, 1.33, -0.1, 0.28]]) bloque(s * (x > 0.3 || x < -0.3 ? 0.5 : 1), s * (y > 1.3 ? 0.5 : 0.85), s, 0.9, '#23242c', cuerpo, x, y, z, 16); bloque(0.2, 0.13, 0.2, 0.95, '#ffb7b7', cuerpo, 0, 0.56, -0.3, 14); aro(0.27, 0.05, '#c3202f', cuerpo, 0, 1.2, 0.78).rotation.x = 0.7; esfera(0.09, ORO, cuerpo, 0, 1.0, 1.02); }
    bloque(0.33, 0.34, 0.32, 0.78, piel, cuerpo, 0, 1.44, 0.95); bloque(tipo === 'oveja' ? 0.2 : 0.25, 0.165, 0.15, 0.75, hocico, cuerpo, 0, 1.3, 1.24, 18); for (const l of [-1, 1]) esfera(0.04, tipo === 'oveja' ? '#1d181a' : '#8f3547', cuerpo, l * 0.085, 1.32, 1.385).scale.z = 0.5; tuboVariable([[-0.1, 1.2, 1.34], [0, 1.17, 1.37], [0.1, 1.2, 1.34]], () => 0.014, NEGRO, cuerpo, 8, 5);
    if (tipo === 'oveja') for (let i = 0; i < 6; i++) esfera(0.16, '#ffffff', cuerpo, -0.2 + (i % 3) * 0.2, 1.78 + (i > 2 ? 0.1 : 0), 0.98 - (i > 2 ? 0.2 : 0)); if (tipo === 'vaca') { for (const l of [-1, 1]) tuboVariable([[l * 0.2, 1.72, 0.92], [l * 0.36, 1.84, 0.92], [l * 0.36, 2.02, 0.96]], k => 0.075 * (1 - k * 0.85), '#f0e2be', cuerpo, 8, 8); bloque(0.16, 0.1, 0.12, 0.9, '#23242c', cuerpo, 0, 1.79, 1.0, 12); }
    for (const l of [-1, 1]) { const o = bloque(0.17, 0.09, 0.06, 0.85, oreja, cuerpo, l * 0.42, 1.6, 0.9, 14); o.rotation.z = l * (tipo === 'cerdo' ? 0.7 : -0.35); } ojitos(cuerpo, 0.15, 1.54, 1.2, 0.06);
    if (tipo === 'cerdo') { const p = []; for (let i = 0; i <= 16; i++) p.push([Math.cos(i * 0.9) * 0.09, 1.15 + Math.sin(i * 0.9) * 0.09, -0.85 - i * 0.02]); tuboVariable(p, () => 0.032, hocico, cuerpo, 40, 6); } else tuboVariable([[0, 1.2, -0.8], [0, 1.1, -1.0], [0.05, 0.75, -1.02]], k => k > 0.8 ? 0.08 : 0.035, tipo === 'vaca' ? '#23242c' : '#ffffff', cuerpo, 10, 7);
    for (const x of [-0.3, 0.3]) for (const z of [-0.5, 0.5]) pata(x, z, 0.62, piel, 0.115, tipo === 'cerdo' ? '#c9506e' : NEGRO);
  }
  fusionar(cuerpo);
  g.userData = { andar(t) { patas.forEach((p, i) => { p.rotation.x = Math.sin(t * 13 + (i % 3 ? Math.PI : 0)) * 0.6; }); cuerpo.position.y = Math.abs(Math.sin(t * 13)) * 0.12; cuerpo.rotation.z = Math.sin(t * 6.5) * 0.05; } };
  return g;
}

// Perro policía sentado junto al oficial: mueve la cola, ladea la cabeza y ladra
export function crearPerro() {
  const P = '#d98d45', B = '#fff3df', O = '#8a5226', g = new THREE.Group(), fijo = new THREE.Group(); g.add(fijo);
  const pecho = bloque(0.34, 0.46, 0.34, 0.85, P, fijo, 0, 0.66, -0.02); pecho.rotation.x = -0.28; bloque(0.38, 0.32, 0.42, 0.88, P, fijo, 0, 0.34, -0.26); bloque(0.2, 0.32, 0.1, 0.9, B, fijo, 0, 0.72, 0.28, 16);
  for (const l of [-1, 1]) { capsula(0.095, 0.5, P, fijo, l * 0.19, 0.36, 0.26); bloque(0.12, 0.08, 0.17, 0.8, B, fijo, l * 0.19, 0.07, 0.34, 14); bloque(0.13, 0.26, 0.28, 0.9, P, fijo, l * 0.34, 0.28, -0.15, 16); bloque(0.12, 0.08, 0.22, 0.8, B, fijo, l * 0.34, 0.07, 0.08, 14); }
  const ch = bloque(0.39, 0.27, 0.37, 0.75, '#1b2b66', fijo, 0, 0.82, -0.04); ch.rotation.x = -0.28; const f = bloque(0.4, 0.045, 0.38, 0.75, '#ffd23f', fijo, 0, 0.7, -0.01); f.rotation.x = -0.28; esfera(0.07, ORO, fijo, 0, 0.92, 0.34).scale.z = 0.4;
  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.16, 0.1); g.add(cabeza); const craneo = new THREE.Group(); cabeza.add(craneo);
  bloque(0.35, 0.32, 0.31, 0.82, P, craneo, 0, 0.26, 0); bloque(0.09, 0.2, 0.05, 0.9, B, craneo, 0, 0.4, 0.28, 12); bloque(0.19, 0.14, 0.2, 0.8, B, craneo, 0, 0.17, 0.33, 16); bloque(0.085, 0.06, 0.06, 0.85, brillante, craneo, 0, 0.26, 0.52, 12); ojitos(craneo, 0.15, 0.35, 0.27, 0.052); for (const l of [-1, 1]) { const c = bloque(0.07, 0.025, 0.03, 0.9, O, craneo, l * 0.15, 0.5, 0.29, 8); c.rotation.z = l * 0.25; }
  const orejas = [-1, 1].map(l => { const o = new THREE.Group(); o.position.set(l * 0.27, 0.48, 0); cabeza.add(o); const m = bloque(0.13, 0.24, 0.06, 0.9, O, o, l * 0.06, -0.12, 0, 14); m.rotation.z = l * 0.4; return o; });
  const gorra = new THREE.Group(); gorra.position.set(0, 0.56, -0.02); cabeza.add(gorra); cilindro(0.23, 0.23, 0.08, '#c3202f', gorra, 0, 0, 0, 20); bloque(0.31, 0.08, 0.3, 0.75, '#1b2b66', gorra, 0, 0.1, 0.01, 18); bloque(0.2, 0.02, 0.12, 0.8, brillante, gorra, 0, -0.02, 0.25, 14); esfera(0.05, ORO, gorra, 0, 0.09, 0.3).scale.z = 0.4; fusionar(gorra);
  const quijada = new THREE.Group(); quijada.position.set(0, 0.1, 0.2); cabeza.add(quijada); bloque(0.14, 0.05, 0.16, 0.8, B, quijada, 0, -0.03, 0.12, 12); const len = bloque(0.08, 0.02, 0.14, 0.85, '#ff6f86', quijada, 0, 0.015, 0.17, 12); len.castShadow = false; fusionar(quijada);
  const cola = new THREE.Group(); cola.position.set(0, 0.3, -0.62); g.add(cola); tuboVariable([[0, 0, 0], [0, 0.16, -0.14], [0, 0.42, -0.12], [0, 0.56, 0.02]], k => 0.085 * (1 - k * 0.55), P, cola, 14, 9); fusionar(cola); fusionar(craneo); fusionar(fijo);
  let animo = 'tranquilo', hasta = 0;
  g.userData = { sentir(n, t, seg = 2.2) { animo = n; hasta = t + seg; }, actualizar(t, voz = null) { // voz: volumen de lo que está diciendo
    if (t > hasta) animo = 'tranquilo'; const f = animo === 'feliz', b = animo === 'ladra', a = b ? Math.max(0, Math.sin(t * 15)) : 0;
    cola.rotation.z = Math.sin(t * (f ? 20 : 5)) * (f ? 0.75 : 0.3); fijo.position.y = f ? Math.abs(Math.sin(t * 9)) * 0.12 : 0; cabeza.position.y = 1.16 + fijo.position.y + a * 0.05; cabeza.rotation.set(-a * 0.35, Math.sin(t * 0.55) * 0.35 - 0.25, f ? Math.sin(t * 7) * 0.18 : Math.sin(t * 0.4) * 0.12); if (voz !== null) { cabeza.rotation.x = -0.08 + Math.sin(t * 8) * 0.09; cabeza.rotation.y = -0.3 + Math.sin(t * 2.3) * 0.16; cabeza.position.y += voz * 0.06; } quijada.rotation.x = voz !== null ? 0.1 + Math.min(1, voz * 1.3) * 0.75 : b ? 0.15 + a * 0.6 : 0.16 + (Math.sin(t * 9) + 1) * 0.07; orejas.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * (a * 0.7 + (f ? Math.abs(Math.sin(t * 9)) * 0.5 : 0)); });
  } };
  return g;
}
