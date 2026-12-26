import { THREE, V, E, lim, mez, tramo, M, U, X, Z, PASO, auto, poner, limpiar, vivir, letras3D, render, escena, camara, crearMuneco, bailar, esMujer, crearEtiqueta } from './mundo.js';
import { capa, titulo, emoji, chorro, veloz, transicion, latigo, palabras, pintarCapas, pintarCortes, pintarRayas, az } from './capas.js';
import { crearGuante, crearMeteorito, crearCrater, crearTrampilla, crearEmoji, crearRetrato, crearCepillo } from '/js/escenas.js';
import { crearLeon, crearCorona } from '/js/realeza.js';
import { crearAnimal } from '/js/animales.js';
import { bloque, caja, capsula, cilindro, CROMO, esfera, luz, mat, ORO, pieza } from '/js/formas.js';
import guion from '/promo/guion.js';

const FPS = 30, voces = await fetch('/promo/voz/voces.json').then(r => r.json()), linea = [], golpes = [], tomas = [], sonidos = [];
let semilla = 1; Math.random = () => { semilla = (semilla * 1664525 + 1013904223) >>> 0; return semilla / 4294967296; };
let s = 0, antes = 0; const al = (x, f) => { if (antes < x && s >= x) f(); }; // una sola vez, cuando la toma llega a ese segundo
const K = { habla: (n, t, o = {}) => { linea.push({ n, t, ...voces[n], ...o }); return t + voces[n].dur; }, golpe: (t, f = 1) => golpes.push([t, f]), suena: (n, t, v = 1, o = {}) => sonidos.push({ n, t, v, ...o }), toma: (de, a, o) => tomas.push({ de, a, ...o }), al, nivel: rol => { const v = linea.findLast(v => v.rol === rol && T >= v.t && T < v.t + v.dur); return v ? v.env[Math.floor((T - v.t) * 30)] ?? 0 : null; }, dur: n => voces[n].dur };
let T = 0; Object.assign(K, { V, E, lim, mez, tramo, M, U, X, Z, PASO, auto, poner, letras3D, escena, camara, THREE, crearMuneco, bailar, esMujer, crearEtiqueta, capa, titulo, emoji, chorro, veloz, transicion, latigo, az, crearGuante, crearMeteorito, crearCrater, crearTrampilla, crearEmoji, crearRetrato, crearCepillo, crearLeon, crearCorona, crearAnimal, bloque, caja, capsula, cilindro, CROMO, esfera, luz, mat, ORO, pieza, get t() { return T; } });
const { pulso, dura, ...mas } = guion(K); palabras(linea);
await Promise.all(['Valeria', 'Diego', 'Bruno', 'Kiara', 'Lucia', 'Andres', 'Pedro', 'Camila', 'Nico', 'Ana', 'Rosa', 'Mateo', 'Luis', 'Sofia'].map(n => { const i = new Image(); (window.__f ||= []).push(i); i.src = `/promo/av/${n}.png`; return i.decode(); }));

render.setPixelRatio(devicePixelRatio); render.setSize(540, 960, false); const dt = 1 / FPS, mira = V(0, 0, 0); let toma = null;
function encuadra(k) {
  const [p, v, g = 0, fov = 48] = toma.cam(s, k), q = M.efectos.temblor, n = p.distanceTo(v) / 14; let z = 0, gg = 0; for (const [t, f] of golpes) if (T >= t && T < t + 0.6) { const e = Math.exp(-(T - t) * 9) * f; z += e * 2.6; gg += e * 0.012 * (Math.round(t * 10) % 2 ? 1 : -1); }
  camara.position.set(p.x + Math.sin(T * 1.7) * 0.05 * n + (Math.random() - 0.5) * q, p.y + Math.sin(T * 2.1 + 1) * 0.04 * n + (Math.random() - 0.5) * q, p.z); camara.lookAt(mira.copy(v)); camara.rotateZ(g + gg + Math.sin(T * 1.3) * 0.004); camara.fov = fov - z; camara.updateProjectionMatrix();
}
function empieza(i) {
  toma = tomas[i]; semilla = 7919 * (i + 3); limpiar(); s = 0; antes = -dt; toma.prep?.(); const t0 = toma.de - 0.9;
  for (let j = 0; j < 27; j++) { T = toma.de; encuadra(0); vivir(dt, t0 + j * dt, { pulso: 0, nivel: () => null }); }
}
function avanza() { const k = s / (toma.a - toma.de); toma.paso?.(s, k, dt); encuadra(k); vivir(dt, T, { pulso: pulso(T), nivel: K.nivel }); }
// deja listo el cuadro n (los que faltan desde el corte anterior se simulan sin dibujar)
let ultimo = -9;
window.cuadro = async (n, pinta = true) => {
  T = n / FPS + 1e-4; const i = tomas.findIndex(x => T >= x.de && T < x.a); if (i < 0) throw new Error('sin toma en ' + T);
  const nueva = n !== ultimo + 1 || toma !== tomas[i]; if (nueva) { empieza(i); const n0 = Math.ceil(toma.de * FPS - 1e-3); for (let j = n0; j < n; j++) { T = j / FPS + 1e-4; antes = s; s = T - toma.de; if (j === n0) antes = -dt; avanza(); } T = n / FPS + 1e-4; antes = n === n0 ? -dt : s; }
  else antes = s;
  s = T - toma.de; avanza(); ultimo = n; if (!pinta) return; if (nueva) await new Promise(r => setTimeout(r, 90)); render.render(escena, camara); pintarRayas(T, n); pintarCapas(T); pintarCortes(T);
};
window.info = { ...mas, dura, tomas: tomas.map(t => [t.de, t.a]), linea: linea.map(({ env, ...v }) => v), sonidos, fps: FPS }; window.listo = true;
