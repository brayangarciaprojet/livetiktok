// Pipo, el ayudante de Migraciones: muñeco suave con brazos de goma, resortes en todo el cuerpo y muchas actuaciones.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { aro, bloque, bloqueGeo, caja, capsula, cilindro, CROMO, esfera, geo, lienzo, luz, mat, ORO, pieza, sombraSuelo, superficie, tuboVariable } from './formas.js';
import { crearBoca } from './jefe.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, abs, min, max, PI, floor } = Math, DOS = PI * 2;
const lim = (v, a = 0, b = 1) => min(b, max(a, v)), mezcla = (a, b, k) => a + (b - a) * k, blando = k => { k = lim(k); return k * k * (3 - 2 * k); };

/* ---------- caras ---------- */
// alto/giro: cejas · sup/inf: párpados · tilt: párpado inclinado · son: sonrisa · ojo: tamaño · infla: cachetes · lagrima: chorros
const CERO = { alto: 0.03, giro: -0.16, asim: 0, sup: 0.86, inf: -0.72, tilt: 0, son: 0.7, abre: 0, redondo: 0, dientes: 0, pupila: 1, ojo: 1, infla: 0, rubor: 0.35, lagrima: 0, corazon: 0, estrella: 0 };
const CARAS = {
  normal: {}, feliz: { alto: 0.07, giro: -0.12, inf: -0.45, son: 1, abre: 0.34, rubor: 0.7 }, risa: { alto: 0.15, giro: -0.18, sup: -0.03, inf: 0.06, tilt: -0.12, son: 1, abre: 1, rubor: 1 }, carcajada: { alto: 0.17, giro: -0.24, sup: -0.06, inf: 0.06, tilt: -0.16, son: 1, abre: 1.15, rubor: 1, lagrima: 0.35 },
  susto: { alto: 0.27, giro: -0.2, sup: 1.35, inf: -1.25, son: -0.4, abre: 0.85, redondo: 1, pupila: 0.45, ojo: 1.3, rubor: 0.1 }, triste: { alto: 0.12, giro: -0.52, sup: 0.62, inf: -0.72, tilt: -0.36, son: -1, pupila: 1.24, ojo: 1.08, rubor: 0.5 }, llanto: { alto: 0.12, giro: -0.6, sup: -0.08, inf: 0.1, tilt: -0.35, son: -1, abre: 0.85, rubor: 1, lagrima: 1 },
  picaro: { alto: 0.03, giro: 0.26, asim: 0.2, sup: 0.42, inf: -0.34, tilt: 0.16, son: 1, abre: 0.1 }, enojado: { alto: -0.07, giro: 0.55, sup: 0.42, inf: -0.5, tilt: 0.36, son: -0.9, abre: 0.25, dientes: 1, rubor: 0.9 }, orgulloso: { alto: 0.17, giro: -0.06, sup: 0.08, inf: -0.42, son: 1, rubor: 0.7 },
  amor: { alto: 0.19, giro: -0.2, sup: 1.25, inf: -1.2, son: 1, abre: 0.6, corazon: 1, ojo: 1.12, rubor: 1 }, estrella: { alto: 0.22, giro: -0.16, sup: 1.25, inf: -1.2, son: 1, abre: 0.75, estrella: 1, ojo: 1.14, rubor: 0.8 }, sueno: { alto: 0.05, giro: -0.12, sup: -0.32, inf: -0.4, son: 0.1, abre: 0.16, redondo: 0.7 },
  asco: { alto: 0, giro: 0.32, asim: 0.14, sup: 0.2, inf: -0.18, tilt: 0.14, son: -0.8, abre: 0.3, dientes: 1 }, duda: { alto: 0.08, giro: 0.06, asim: 0.24, sup: 0.62, inf: -0.4, son: -0.2 }, silba: { alto: 0.16, giro: -0.14, son: 0, abre: 0.14, redondo: 1, infla: 1 }, apretado: { alto: -0.02, giro: 0.3, sup: -0.02, inf: 0.0, tilt: 0.2, son: -0.3, abre: 0.5, dientes: 1, rubor: 0.8 },
};

/* ---------- cuerpo: posición de reposo de cada articulación ---------- */
// cuerpo x y z rx ry rz, sq (aplasta) · torso t* · cabeza c* · manos i*/d* (posición, giro r*, c = puño, p = índice) · pies a*/b*
const REPOSO = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sq: 0, tx: 0, ty: 0, tz: 0, cx: 0, cy: 0, cz: 0, ix: -0.86, iy: 0.12, iz: 0.24, irx: 0, iry: 0, irz: 0, ic: 0.25, ip: 0, ia: 0, dx: 0.86, dy: 0.12, dz: 0.24, drx: 0, dry: 0, drz: 0, dc: 0.25, dp: 0, da: 0, ax: -0.27, ay: 0, az: 0.02, arx: 0, ary: -0.2, bx: 0.27, by: 0, bz: 0.02, brx: 0, bry: 0.2 };
// [fuerza, freno] del resorte de cada parte: con poco freno se pasa y rebota
const RESORTE = k => /^[ab]/.test(k) ? [620, 38] : /^[id]/.test(k) ? [430, 27] : k[0] === 'c' ? [230, 17] : k === 'sq' ? [380, 17] : [260, 21];

const arriba = (p, i = 0, d = -i) => { if (i !== null) { p.ia = 1; p.irz = PI + i; } if (d !== null) { p.da = 1; p.drz = PI + d; } }; // palmas al frente, dedos hacia arriba
const manos = (p, i, d) => { if (i) [p.ix, p.iy, p.iz] = i; if (d) [p.dx, p.dy, p.dz] = d; }, puno = (p, i, d = i) => { p.ic = i; p.dc = d; };
const salto = (p, k, alto) => { p.y = alto * 4 * k * (1 - k); }; // k de 0 a 1 en el aire
const corre = (p, t, v = 3.2, paso = 0.5) => { const w = t * v * DOS; p.az = sin(w) * paso; p.ay = max(0, cos(w)) * 0.45; p.arx = -sin(w) * 0.7; p.bz = -sin(w) * paso; p.by = max(0, -cos(w)) * 0.45; p.brx = sin(w) * 0.7; p.y = abs(cos(w)) * 0.12; p.tx = 0.22; p.tz = sin(w) * 0.09; };
// gestos de las manos mientras habla: [izquierda, derecha, puños, índices, ladeo]
const HABLA = [
  [[-0.95, 0.75, 0.5], [0.95, 0.75, 0.5], 0, 0, 0], [[-0.7, 0.35, 0.55], [0.75, 1.5, 0.35], 0.3, 1, -0.1], [[-1.0, 1.25, 0.3], [1.0, 1.25, 0.3], 0, 0, 0.06], [[-0.28, 0.72, 0.78], [0.95, 0.5, 0.6], 0.1, 0, 0.12],
  [[-0.75, 1.5, 0.35], [0.7, 0.35, 0.55], 0.3, 1, 0.1], [[-0.35, 0.62, 0.95], [0.35, 0.62, 0.95], 0, 0, 0], [[-1.15, 0.65, 0.1], [0.4, 0.8, 0.85], 0.2, 0, -0.14], [[-0.55, 0.95, 0.8], [0.55, 0.95, 0.8], 1, 0, 0],
];
const PASOS = [
  (p, b) => { const s = sin(b * PI); manos(p, [-0.98 + s * 0.3, 1.75, 0.2], [0.98 + s * 0.3, 1.75, 0.2]); p.x = s * 0.22; p.tz = -s * 0.2; p.cz = s * 0.22; p.irz = p.drz = s * 0.4; p.ay = max(0, s) * 0.28; p.by = max(0, -s) * 0.28; },
  (p, b) => { const s = sin(b * PI), c = cos(b * PI); manos(p, [-0.35 + s * 0.65, 0.12, 0.35 * c], [0.35 + s * 0.65, 0.12, -0.35 * c]); puno(p, 1); p.x = -s * 0.2; p.tz = s * 0.16; p.cz = -s * 0.2; },
  (p, b) => { const s = floor(b) % 2; manos(p, s ? [-1.0, 1.8, 0.25] : [-0.4, 0.35, 0.6], s ? [0.4, 0.35, 0.6] : [1.0, 1.8, 0.25]); puno(p, 0.9); p.ip = p.dp = 1; p.tz = s ? 0.18 : -0.18; p.ty = s ? 0.4 : -0.4; p.cy = s ? 0.3 : -0.3; p.bz = s ? 0.4 : 0; p.az = s ? 0 : 0.4; },
  (p, b) => { const w = b * PI * 2; manos(p, [-0.4 + sin(w) * 0.16, 0.8 + cos(w) * 0.2, 0.75], [0.4 - sin(w) * 0.16, 0.8 - cos(w) * 0.2, 0.75]); puno(p, 1); p.ry = sin(b * PI / 2) * 0.7; p.ay = max(0, sin(b * PI)) * 0.5; p.az = max(0, sin(b * PI)) * 0.4; p.by = max(0, -sin(b * PI)) * 0.5; p.bz = max(0, -sin(b * PI)) * 0.4; },
  (p, b) => { const k = blando(b % 4 / 3.4), s = abs(sin(b * PI)); manos(p, [-1.1, 1.75, 0.25], [1.1, 1.75, 0.25]); puno(p, 1); p.ry = k * DOS; p.y = s * 0.45; p.ax = -0.3 * s; p.bx = 0.3 * s; }, // vuelta entera a saltos
  (p, b) => { const s = floor(b) % 2 ? 1 : -1, k = b % 1, q = sin(min(1, k * 1.6) * PI); manos(p, [-0.8, 0.9, s > 0 ? -0.2 : 0.7], [0.8, 0.9, s > 0 ? 0.7 : -0.2]); puno(p, 1); p.tx = -0.18 * q; p.y = q * 0.18; if (s > 0) { p.az = 0.95 * q; p.ay = 0.6 * q; p.arx = -0.9 * q; } else { p.bz = 0.95 * q; p.by = 0.6 * q; p.brx = -0.9 * q; } p.cz = s * 0.14; }, // patadas
  (p, b) => { const k = b % 2 / 2; if (k < 0.3) { p.sq = 0.24; manos(p, [-0.7, -0.1, 0.2], [0.7, -0.1, 0.2]); } else { const q = (k - 0.3) / 0.7; salto(p, q, 1.0); p.sq = -0.12; manos(p, [-1.2, 1.7, 0.1], [1.2, 1.7, 0.1]); p.ax = -0.6 * sin(q * PI); p.bx = 0.6 * sin(q * PI); p.ay = p.by = p.y; } puno(p, 0); }, // salto en estrella
];

/* ---------- actuaciones ---------- */
// cada una escribe la postura (p) y puede cambiar la cara; t = segundos, d = duración, o = { voz, compas, avisar(evento, extra) }
const ACTOS = {
  quieto(p, t) { manos(p, [-0.55, 0.42, 0.62]); p.irx = -0.5; p.ic = 0.7; p.tz = sin(t * 1.3) * 0.035; p.x = sin(t * 0.65) * 0.05; p.cz = sin(t * 0.9) * 0.05; p.dx += sin(t * 1.3) * 0.04; p.dz += sin(t * 1.9) * 0.05; },
  explica(p, t, d, o) { const i = floor(t / 0.62), [a, b, c, q, z] = HABLA[(i * 5 + (o.semilla || 0)) % HABLA.length], s = sin(t * 9) * 0.05; manos(p, [a[0], a[1] + s, a[2]], [b[0], b[1] - s, b[2]]); puno(p, c); p.ip = p.dp = q; p.tz = z; p.cz = -z * 1.4 + sin(t * 7) * 0.05; p.cx = sin(t * 8) * 0.06; p.y = abs(sin(t * 5)) * 0.05; p.rx = 0.05; },
  saluda(p, t) { const s = sin(t * 15); manos(p, null, [1.05 + s * 0.2, 1.5, 0.45]); arriba(p, null, -0.12 - s * 0.45); p.dc = 0; p.tz = -0.14; p.cz = 0.16 + s * 0.03; p.y = abs(sin(t * 7.5)) * 0.14; p.ay = max(0, sin(t * 7.5)) * 0.22; },
  susurra(p, t) { manos(p, [-0.6, 0.35, 0.5], [0.52, 1.42, 0.86]); p.drz = 0.7; p.dc = 0.1; p.rx = 0.22; p.tz = -0.2; p.cz = 0.16; p.cy = sin(t * 2.6) * 0.3; p.ay = 0.1; },
  silbato(p, t, d, o) { const pita = (t * 1.5) % 1 < 0.62; manos(p, [-1.12, 1.05 + sin(t * 9) * 0.1, 0.75], [0.12, 1.3, 1.02]); p.ic = 0; arriba(p, 0.1, null); p.dc = 0.8; p.rx = -0.08; p.sq = pita ? -0.07 : 0.05; p.cx = pita ? -0.12 : 0.04; if (pita && !o.m.pita) o.avisar('silbato'); o.m.pita = pita; o.cara = pita ? 'silba' : 'picaro'; },
  pase(p, t) { const w = t * 8.5; manos(p, [-1.15, 0.95, 0.85], [0.95 + sin(w) * 0.3, 1.0 + cos(w) * 0.5, 0.65]); arriba(p, 0.15, null); p.ic = 0; p.dc = 0; p.rz = sin(w) * 0.05; p.tz = sin(w) * 0.12; p.ty = 0.3; p.cy = -0.35; p.y = abs(sin(w / 2)) * 0.09; p.ay = max(0, sin(w / 2)) * 0.2; p.by = max(0, -sin(w / 2)) * 0.2; },
  festeja(p, t, d, o) {
    const c = 0.95, n = floor(t / c), k = t / c - n; if (k < 0.2) { p.sq = 0.26; manos(p, [-0.8, -0.15, -0.3], [0.8, -0.15, -0.3]); puno(p, 1); return; }
    const q = lim((k - 0.2) / 0.62); if (q < 1) { salto(p, q, 1.15); p.ry = n % 2 ? blando(q) * DOS : 0; p.rz = n % 2 ? 0 : sin(q * PI) * 0.12; p.sq = -0.12; manos(p, [-1.15, 1.75, 0.2], [1.15, 1.75, 0.2]); p.ax = -0.62; p.bx = 0.62; p.ay = p.y + 0.12; p.by = p.y + 0.12; o.m.aire = 1; } else { if (o.m.aire) { o.avisar('caida'); o.m.aire = 0; } p.sq = 0.24; manos(p, [-1.1, 1.5, 0.3], [1.1, 1.5, 0.3]); if (n % 2) p.ry = DOS; }
  },
  carcajada(p, t, d) {
    const r = sin(t * 19); if (t < 1 || t > d - 0.5) { manos(p, [-0.42, 0.42, 0.62], [0.42, 0.42, 0.62]); p.rx = -0.24; p.cx = -0.3; p.y = abs(r) * 0.07; p.sq = r * 0.05; return; }
    p.ry = 0.85; p.cy = -0.45; p.rx = -1.42; p.y = -0.1; p.z = 0.3; p.rz = sin(t * 3) * 0.18; manos(p, [-0.38, 0.42, 0.66], [0.9, 0.7 + r * 0.2, 0.25]); p.cx = 0.24 + r * 0.05; p.ax = -0.32; p.bx = 0.32; p.ay = 0.75 + sin(t * 16) * 0.32; p.by = 0.75 - sin(t * 16) * 0.32; p.az = p.bz = 1.0; p.arx = p.brx = -0.9;
  },
  panza(p, t) { const r = sin(t * 18); manos(p, [-0.4, 0.42, 0.64], [0.95, 0.9 + r * 0.12, 0.55]); p.dp = 1; p.dc = 0.8; p.rx = -0.16; p.cx = -0.2 + r * 0.04; p.y = abs(r) * 0.06; p.sq = r * 0.045; },
  susto(p, t, d, o) { if (!o.m.ya) { o.m.ya = 1; o.gorra(9); } const k = t / 0.55, v = sin(t * 46) * 0.03; if (k < 1) { salto(p, k, 1.0); p.sq = -0.2; manos(p, [-1.2, 1.7, 0.1], [1.2, 1.7, 0.1]); p.ax = -0.5; p.bx = 0.5; p.ay = p.by = p.y + sin(t * 40) * 0.12; } else { manos(p, [-0.72 + v, 1.12, 0.78], [0.72 + v, 1.12, 0.78]); arriba(p, -0.3); p.x = v; p.sq = 0.06; p.rx = -0.12; p.ax = -0.12; p.bx = 0.12; } puno(p, 0); },
  panico(p, t) { corre(p, t, 3.4, 0.55); p.tx = 0; p.ry = sin(t * 3) * 1.1; p.x = sin(t * 3) * 0.75; manos(p, [-0.95 + sin(t * 21) * 0.15, 1.75 + sin(t * 17) * 0.2, 0.1], [0.95 + cos(t * 19) * 0.15, 1.75 + cos(t * 17) * 0.2, 0.1]); puno(p, 0); p.cx = -0.12; },
  llora(p, t) { const r = sin(t * 13) * 0.05; p.y = -0.26; p.az = 0.42; p.bz = 0.42; p.arx = p.brx = -0.5; manos(p, [-0.7 + r, 1.42 + r, 0.8], [0.7 + r, 1.42 - r, 0.8]); puno(p, 1); arriba(p, -0.5); p.cx = -0.2 + r; p.cz = sin(t * 4) * 0.1; p.sq = r; },
  ruega(p, t) { const r = sin(t * 14) * 0.09; p.y = -0.3; p.az = -0.25; p.bz = -0.25; p.arx = p.brx = 0.9; manos(p, [-0.13, 0.74 + r, 0.92], [0.13, 0.74 + r, 0.92]); arriba(p); p.iry = 1.4; p.dry = -1.4; puno(p, 0); p.rx = 0.16; p.cx = -0.2; p.cz = sin(t * 3) * 0.12; },
  uy(p, t) { const s = sin(t * 7) * 0.07; manos(p, [-0.66, 1.08, 0.74], [0.66, 1.08, 0.74]); arriba(p, -0.3); puno(p, 0); p.sq = 0.1; p.cz = s * 2; p.cy = s * 3; p.rx = -0.06; p.ax = -0.12; p.bx = 0.12; },
  burla(p, t) { const r = sin(t * 20); manos(p, [-1.0, 1.62, 0.3], [1.0, 1.62, 0.3]); puno(p, 0); arriba(p, 0.2 + r * 0.35, -0.2 - r * 0.35); p.cz = sin(t * 6) * 0.2; p.rx = 0.18; p.x = sin(t * 6) * 0.14; p.y = abs(sin(t * 6)) * 0.08; p.az = 0.1; },
  imita(p, t) { p.sq = -0.08; p.tx = -0.14; manos(p, [-0.62, 0.32, 0.42], [0.62, 0.32, 0.42]); puno(p, 1); p.cy = sin(t * 2.4) * 0.45; p.cx = -0.08; const w = t * 5; p.ay = max(0, sin(w)) * 0.3; p.by = max(0, -sin(w)) * 0.3; p.tz = sin(w) * 0.1; },
  malabares(p, t, d, o) { const w = t * 7; manos(p, [-0.72 + sin(w) * 0.16, 0.52 + max(0, cos(w)) * 0.2, 0.7], [0.72 + sin(w) * 0.16, 0.52 + max(0, -cos(w)) * 0.2, 0.7]); puno(p, 0); p.irx = p.drx = -0.6; p.iry = p.dry = PI; p.cx = -0.3; p.cy = sin(w) * 0.12; p.x = sin(t * 2) * 0.1; p.y = abs(sin(w)) * 0.04; },
  duerme(p, t, d, o) { const k = lim(t / 0.8), r = sin(t * 2.2); p.cx = 0.42 * k + r * 0.05; p.cz = 0.28 * k; p.tx = 0.14 * k; p.sq = r * 0.035; p.rz = 0.07 * k; manos(p, [-0.7, -0.05, 0.25], [0.7, -0.05, 0.25]); o.moco = k * (0.6 + 0.4 * r); if (d - t < 0.12 && !o.m.ya) { o.m.ya = 1; o.avisar('pop'); } },
  corazon(p, t) { const l = 1 + sin(t * 10) * 0.05; manos(p, [-0.5 * l, 0.42, 0.85], [0.5 * l, 0.42, 0.85]); arriba(p); p.iry = 1.0; p.dry = -1.0; puno(p, 0.25); p.tz = sin(t * 5) * 0.14; p.cz = -sin(t * 5) * 0.16; p.y = abs(sin(t * 5)) * 0.12; },
  beso(p, t, d, o) { const k = (t % 1.3) / 1.3; if (k < 0.45) { manos(p, [-0.6, 0.4, 0.5], [0.12, 1.32, 0.98]); p.rx = -0.06; o.m.b = 0; o.cara = 'silba'; } else { if (!o.m.b) { o.m.b = 1; o.avisar('beso'); } manos(p, [-0.6, 0.4, 0.5], [0.62, 1.4, 1.5]); p.drx = -0.8; p.rx = 0.18; p.tz = -0.1; p.ay = 0.3; p.az = -0.4; } p.dc = 0; },
  tap(p, t) { const s = sin(t * 17); manos(p, [-0.72, 1.05 + s * 0.14, 1.25 + s * 0.2], [0.72, 1.05 - s * 0.14, 1.25 - s * 0.2]); puno(p, 1); p.ip = p.dp = 1; p.irx = p.drx = -0.35; p.rx = 0.14; p.tz = s * 0.07; p.y = abs(sin(t * 8.5)) * 0.08; p.cz = s * 0.05; },
  megafono(p, t, d, o) { const v = o.voz || 0; manos(p, [-0.95, 0.95 + sin(t * 6) * 0.3, 0.6], [0.68, 1.12, 0.92]); p.ic = 1; p.dc = 0.9; p.cy = 0.42; p.da = 1; p.dry = 0.75; p.rx = -0.05 - v * 0.08; p.tz = sin(t * 6) * 0.08; p.x = sin(t * 47) * 0.02 * v; p.az = 0.35; p.bz = -0.25; p.sq = -v * 0.08; },
  viento(p, t, d) { const k = 1 - lim((t - d + 0.4) / 0.4), v = sin(t * 38) * 0.03; p.rx = -0.52 * k; p.z = -0.45 * k; p.az = 0.45; p.bz = 0.2; manos(p, [-0.72, 1.98, 0.42 + v], [1.15, 1.2 + v * 3, -0.55]); puno(p, 0.6, 0); p.cy = 0.3; p.x = v; },
  selfie(p, t, d, o) { manos(p, [-1.05, 1.95, 1.05], [0.92, 1.25, 0.72]); p.ic = 0.8; p.irx = -1.4; p.dc = 1; p.dp = 2; arriba(p, null, -0.25); p.tz = 0.16; p.cz = -0.22; p.cx = -0.1; p.cy = -0.16; p.ay = 0.25; p.az = -0.4; if (t > d * 0.6 && !o.m.ya) { o.m.ya = 1; o.avisar('foto'); } },
  piensa(p, t) { manos(p, [-0.3, 0.55, 0.62], [0.36, 1.12, 0.86]); p.dc = 1; p.dp = 1; p.drz = -0.4; p.cz = 0.2 + sin(t * 2) * 0.05; p.cx = -0.12; p.tz = 0.06; p.ay = max(0, sin(t * 8)) * 0.08; },
  sello(p, t, d, o) { const c = 0.85, k = (t % c) / c; if (k < 0.55) { manos(p, [0.35, 1.45, 0.95], [0.98, 1.85, 0.62]); p.da = 1; p.drz = 0.35; p.ty = -0.25; p.cy = 0.25; p.rx = -0.18; p.sq = -0.1; o.m.g = 0; } else { manos(p, [-0.1, 0.7, 1.15], [0.32, 0.85, 1.12]); p.da = 1; p.rx = 0.3; p.sq = 0.18; if (!o.m.g && k > 0.62) { o.m.g = 1; o.avisar('mazo'); } } puno(p, 1); },
  firme(p, t) { p.sq = -0.06; manos(p, [-0.7, -0.02, 0.05], [0.86, 1.86, 0.5]); p.drz = -0.7; p.dc = 0; p.ax = -0.14; p.bx = 0.14; p.cx = -0.06; },
  // un golpe de "¡huss!": puño al cielo con un salto, a un lado y al otro
  hussA(p, t) { const k = lim(t / 0.32); salto(p, k, 0.55); p.sq = k < 1 ? -0.1 : 0.16; manos(p, [-0.75, 1.95, 0.35], [0.62, 0.45, 0.55]); puno(p, 1); p.tz = 0.2; p.ty = -0.25; p.cz = 0.14; p.ax = -0.3; p.bx = 0.3; p.ay = p.by = p.y * 0.8; },
  hussB(p, t) { const k = lim(t / 0.32); salto(p, k, 0.55); p.sq = k < 1 ? -0.1 : 0.16; manos(p, [-0.62, 0.45, 0.55], [0.75, 1.95, 0.35]); puno(p, 1); p.tz = -0.2; p.ty = 0.25; p.cz = -0.14; p.ax = -0.3; p.bx = 0.3; p.ay = p.by = p.y * 0.8; },
  corre(p, t) { corre(p, t); const w = t * 3.2 * DOS; manos(p, [-0.7, 0.5 + sin(w) * 0.2, 0.1 - sin(w) * 0.65], [0.7, 0.5 - sin(w) * 0.2, 0.1 + sin(w) * 0.65]); puno(p, 1); },
  baila(p, t, d, o) { const b = o.compas ?? t * 2.2, e = abs(sin(b * PI)); PASOS[floor(max(0, b) / 4) % PASOS.length](p, b); p.y = max(p.y, e * 0.2); p.sq = 0.1 - e * 0.2; p.ay = max(p.ay, p.y * 0.6); p.by = max(p.by, p.y * 0.6); },
};
const OBJETOS = { quieto: ['tabla'], susurra: ['tabla'], silbato: ['silbato'], megafono: ['megafono'], selfie: ['celular'], malabares: ['pelotas'], sello: ['sello'], corazon: ['corazon'] };
const CARA_DE = { quieto: 'normal', explica: 'feliz', saluda: 'feliz', susurra: 'picaro', pase: 'feliz', festeja: 'risa', hussA: 'risa', hussB: 'risa', carcajada: 'carcajada', panza: 'risa', susto: 'susto', panico: 'susto', llora: 'llanto', ruega: 'triste', uy: 'asco', burla: 'picaro', imita: 'enojado', malabares: 'estrella', duerme: 'sueno', corazon: 'amor', tap: 'feliz', megafono: 'feliz', viento: 'apretado', selfie: 'feliz', piensa: 'duda', sello: 'orgulloso', firme: 'orgulloso', corre: 'risa', baila: 'risa' };
// lo que hace solo, mientras atienden: [actuación, segundos]
const OCIO = [['saluda', 1.9], ['malabares', 4], ['imita', 2.8], ['burla', 2], ['selfie', 1.9], ['piensa', 2.2], ['beso', 2.6], ['duerme', 4.5], ['corazon', 2], ['firme', 1.6], ['sello', 2.5], ['tap', 1.8]];

/* ---------- piezas propias ---------- */
// brazo o pierna de goma: un tubo que se dobla solo entre dos puntos
function manguera(r0, r1, material, padre, n = 16, lados = 14) {
  const g = new THREE.BufferGeometry(), N = (n + 1) * lados, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), x = []; for (let i = 0; i < n; i++) for (let j = 0; j < lados; j++) { const a = i * lados + j, b = i * lados + (j + 1) % lados; x.push(a, b, a + lados, b, b + lados, a + lados); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(x); const m = pieza(g, material, padre); m.frustumCulled = false; const c = V(), T = V(), A = V(), B = V(), E = V(), C = V(), fin = V();
  // de S a H con largo L; "codo" es hacia dónde dobla. Devuelve la dirección con la que llega
  m.userData.poner = (S, H, L, codo) => {
    const D = S.distanceTo(H), f = Math.sqrt(max(0, (L * L - D * D) / 4)); E.copy(S).add(H).multiplyScalar(0.5).addScaledVector(codo, f * 0.92); C.copy(E).multiplyScalar(2).addScaledVector(S, -0.5).addScaledVector(H, -0.5);
    for (let i = 0; i <= n; i++) {
      const u = i / n, w = 1 - u; c.set(0, 0, 0).addScaledVector(S, w * w).addScaledVector(C, 2 * u * w).addScaledVector(H, u * u); T.set(0, 0, 0).addScaledVector(S, -2 * w).addScaledVector(C, 2 * (w - u)).addScaledVector(H, 2 * u).normalize(); if (!i) A.set(abs(T.z) > 0.9 ? 1 : 0, 0, abs(T.z) > 0.9 ? 0 : 1); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
      const r = mezcla(r0, r1, u) * (D > L ? 1 / Math.sqrt(D / L) : 1); for (let j = 0; j < lados; j++) { const a = j / lados * DOS, s = cos(a), h = sin(a), o = (i * lados + j) * 3; for (const [e, k] of [['x', 0], ['y', 1], ['z', 2]]) { const v = A[e] * s + B[e] * h; nor[o + k] = v; pos[o + k] = c[e] + v * r; } }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return fin.copy(T);
  };
  return m;
}
const corazonGeo = () => geo('corazonPipo', () => { const q = new THREE.Shape(); q.moveTo(0, -0.24); q.bezierCurveTo(-0.38, 0.02, -0.22, 0.3, 0, 0.12); q.bezierCurveTo(0.22, 0.3, 0.38, 0.02, 0, -0.24); return new THREE.ExtrudeGeometry(q, { depth: 0.05, bevelSize: 0.035, bevelThickness: 0.04, bevelSegments: 4 }); });
const estrellaGeo = () => geo('estrellaPipo', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.12 : 0.25; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 4 }); });

export function crearPipo(nombre = 'PIPO') {
  const PIEL = mat('#ffc596'), OREJA = mat('#f59a72'), AZUL = mat('#2b4aa6'), AZUL2 = mat('#1c2f74'), NARANJA = mat('#ff7f1c'), LIMA = mat('#f0ff6a', { roughness: 0.3, emissive: '#cfe62e', emissiveIntensity: 0.35 }), ROJO = mat('#e8323f'), GUANTE = mat('#ffffff'), NEGRO = mat('#12141f', { roughness: 0.14 }), PELO = mat('#d8622a'), PELO2 = mat('#f08a3c'), CEJA = mat('#8f3412');
  const g = new THREE.Group(), sombra = sombraSuelo(g, 2.3, 1.9), cuerpo = new THREE.Group(), torso = new THREE.Group(); cuerpo.rotation.order = 'YXZ'; g.add(cuerpo); const CADERA = 0.6; cuerpo.add(torso);

  /* torso en forma de pera, chaleco acolchado con bandas que brillan */
  const potencia = (v, e = 0.84) => Math.sign(v) * abs(v) ** e, pera = q => { const k = (q.y + 0.62) / 1.24, f = 1.14 - 0.4 * k * k; q.x *= f; q.z *= f; if (q.z > 0) q.z += 0.08 * Math.exp(-(((q.y + 0.18) / 0.36) ** 2)) * max(0, 1 - (q.x / 0.6) ** 2); };
  const enTorso = (th, ph) => { const q = V(potencia(sin(ph) * sin(th)) * 0.54, potencia(cos(ph)) * 0.62, potencia(sin(ph) * cos(th)) * 0.45); pera(q); return q; }, normalT = q => V(q.x / 0.29, q.y * 0.9, q.z / 0.2).normalize();
  const ropa = new THREE.Group(); torso.add(ropa); pieza(bloqueGeo(0.54, 0.62, 0.45, 0.84, pera, 36), AZUL, ropa, 0, 0.54, 0); bloque(0.55, 0.2, 0.46, 0.84, AZUL2, ropa, 0, 0.1, 0, 28);
  const chaleco = extra => (u, v) => { const ab = 0.34 + v * 0.1, th = ab + (DOS - 2 * ab) * u, ph = 0.6 + 1.62 * v, q = enTorso(th, ph), b = lim(min(min(u, 1 - u) * 15, min(v, 1 - v) * 8)); return q.addScaledVector(normalT(q), -0.03 + extra + 0.135 * Math.sqrt(b) * (0.7 + 0.3 * abs(sin(v * PI * 3.5)) ** 0.7)); };
  pieza(superficie(chaleco(0), 70, 44), NARANJA, ropa, 0, 0.54, 0); for (const v0 of [0.36, 0.7]) { const f = chaleco(0.014); pieza(superficie((u, v) => f(0.012 + u * 0.976, v0 + v * 0.085), 70, 5), LIMA, ropa, 0, 0.54, 0).castShadow = false; }
  aro(0.27, 0.1, AZUL2, ropa, 0, 1.13, 0).rotation.x = PI / 2; const cinto = aro(0.55, 0.055, NEGRO, ropa, 0, 0.22, 0.0); cinto.rotation.x = PI / 2; cinto.scale.set(1.04, 0.92, 1.4); bloque(0.13, 0.1, 0.05, 0.6, ORO, ropa, 0, 0.22, 0.56, 16); cilindro(0.2, 0.24, 0.2, PIEL, ropa, 0, 1.2, 0, 18); fusionar(ropa);
  // pañuelo rojo al cuello, con puntas que se mueven, y gafete
  const panuelo = new THREE.Group(); panuelo.position.set(0, 1.1, 0.02); torso.add(panuelo); const an = aro(0.31, 0.085, ROJO, panuelo, 0, 0, 0); an.rotation.x = PI / 2 + 0.16; const puntas = new THREE.Group(); puntas.position.set(0, -0.05, 0.34); panuelo.add(puntas); bloque(0.1, 0.09, 0.08, 0.9, ROJO, puntas, 0, 0, 0, 14); for (const l of [-1, 1]) { const m = tuboVariable([[0, 0, 0], [l * 0.09, -0.12, 0.05], [l * 0.17, -0.3, 0.05]], k => 0.03 + 0.085 * sin(min(1, k * 1.1) * PI * 0.62), ROJO, puntas, 10, 10, 0.45); m.castShadow = false; } fusionar(puntas);
  const gafete = new THREE.Group(); gafete.position.set(-0.37, 0.9, 0.475); gafete.rotation.set(-0.12, -0.52, 0.04); torso.add(gafete); caja(0.36, 0.27, 0.04, '#ffffff', gafete, 0, -0.12, 0, 0.05); caja(0.1, 0.07, 0.06, CROMO, gafete, 0, 0.03, 0.01, 0.02); fusionar(gafete);
  pieza(new THREE.PlaneGeometry(0.33, 0.24), new THREE.MeshStandardMaterial({ roughness: 0.4, transparent: true, map: lienzo(330, 240, x => { x.beginPath(); x.roundRect(0, 0, 330, 240, 34); x.clip(); x.fillStyle = '#fff'; x.fillRect(0, 0, 330, 240); x.fillStyle = '#e8323f'; x.fillRect(0, 0, 330, 78); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '900 40px Titular,"Arial Black",Arial'; x.fillText('MIGRACIONES', 165, 42, 300); x.fillStyle = '#1c2f74'; x.font = '900 104px Titular,"Arial Black",Arial'; x.fillText(nombre, 165, 160, 300); }) }), gafete, 0, -0.12, 0.024, false);

  /* cabeza */
  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.14, 0); torso.add(cabeza); const fijo = new THREE.Group(); cabeza.add(fijo); const CY = 0.68, [HA, HB, HC] = [0.79, 0.7, 0.7];
  const cachetes = q => { const m = Math.exp(-(((q.y + 0.26) / 0.3) ** 2)); q.x *= 1 + m * 0.1; q.z *= 1 + m * 0.05; }, enCabeza = (th, ph) => { const q = V(potencia(sin(ph) * sin(th), 0.88) * HA, potencia(cos(ph), 0.88) * HB, potencia(sin(ph) * cos(th), 0.88) * HC); cachetes(q); return q; };
  pieza(bloqueGeo(HA, HB, HC, 0.88, cachetes, 48), PIEL, fijo, 0, CY, 0); for (const l of [-1, 1]) { const o = esfera(0.19, PIEL, fijo, l * 0.84, 0.56, -0.02); o.scale.set(0.6, 1.1, 0.9); o.rotation.z = l * -0.2; esfera(0.11, OREJA, fijo, l * 0.89, 0.56, 0.05).scale.set(0.5, 1.1, 0.8); }
  const nariz = bloque(0.115, 0.095, 0.1, 0.96, OREJA, fijo, 0, 0.5, 0.765, 16); nariz.castShadow = false; for (const l of [-1, 1]) for (const [x, y] of [[0.4, 0.5], [0.49, 0.46], [0.42, 0.42]]) { const f = esfera(0.022, '#e58a57', fijo, l * x, y, 0.705 - (x - 0.36) * 0.75); f.scale.z = 0.4; f.castShadow = false; }
  // pelo colorado: una capa suave a los lados y atrás, mechones y flequillo
  pieza(superficie((u, v) => { const th = 1.12 + (DOS - 2.24) * u, ph = 0.5 + 1.42 * v, q = enCabeza(th, ph), b = lim(min(min(u, 1 - u) * 9, min(v * 9, (1 - v) * 6))); return q.multiplyScalar(0.97 + 0.15 * Math.sqrt(b) * (0.86 + 0.14 * sin(u * 34 + v * 3))); }, 80, 24), PELO, fijo, 0, CY, 0);
  const punta = (r, e = 2.2) => k => r * min(1, k * 4 + 0.45) * (1 - k ** e * 0.94); for (const l of [-1, 1]) { tuboVariable([[l * 0.7, 1.05, 0.28], [l * 0.86, 0.9, 0.34], [l * 0.93, 0.72, 0.3], [l * 1.04, 0.62, 0.24]], punta(0.12), PELO2, fijo, 16, 12); tuboVariable([[l * 0.74, 0.86, 0.04], [l * 0.94, 0.74, 0.0], [l * 1.1, 0.72, -0.1]], punta(0.14), PELO, fijo, 14, 12); tuboVariable([[l * 0.66, 0.62, -0.34], [l * 0.86, 0.46, -0.42], [l * 1.0, 0.46, -0.52]], punta(0.15), PELO, fijo, 14, 12); }
  for (const [x, h, r, c] of [[-0.5, 0.98, 0.115, PELO], [-0.3, 0.94, 0.12, PELO2], [0.42, 1.0, 0.11, PELO]]) tuboVariable([[x + 0.05, 1.24, 0.46], [x - 0.02, 1.14, 0.64], [x - 0.12, h, 0.66], [x - 0.22, h - 0.04, 0.6]], punta(r), c, fijo, 16, 12);
  fusionar(fijo); const mechon = new THREE.Group(); mechon.position.set(0.08, 1.2, 0.56); cabeza.add(mechon); tuboVariable([[0, -0.05, -0.05], [0.04, 0.0, 0.14], [0.16, -0.12, 0.24], [0.32, -0.16, 0.2], [0.42, -0.06, 0.16]], punta(0.135), PELO2, mechon, 22, 14); fusionar(mechon);
  const RUBOR = new THREE.MeshStandardMaterial({ color: '#ff4a48', transparent: true, opacity: 0.4, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: lienzo(64, 64, x => { const r = x.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }) });
  for (const l of [-1, 1]) pieza(superficie((u, v) => enCabeza(l * 0.83 + (u - 0.5) * 0.66, 1.7 + v * 0.56).multiplyScalar(1.006), 16, 14), RUBOR, cabeza, 0, CY, 0, false); const infladas = [-1, 1].map(l => { const m = esfera(0.24, PIEL, cabeza, l * 0.46, 0.36, 0.5); m.castShadow = false; return m; });

  // ojos grandes con párpados
  const ojos = [-1, 1].map(l => {
    const o = new THREE.Group(); o.position.set(l * 0.285, 0.78, 0.5); cabeza.add(o); const R = 0.262, glob = new THREE.Group(); o.add(glob); pieza(geo('globoP', () => new THREE.SphereGeometry(R, 32, 22)), mat('#ffffff', { roughness: 0.08 }), glob).castShadow = false;
    const mira = new THREE.Group(), iris = new THREE.Group(); glob.add(mira); mira.add(iris); const tapa = (r, a, m) => { const c = pieza(geo(`tapaP${r},${a}`, () => { const q = new THREE.SphereGeometry(r, 30, 10, 0, DOS, 0, a); q.rotateX(PI / 2); return q; }), m, iris, 0, 0, 0, false); c.receiveShadow = false; return c; };
    tapa(R * 1.01, 0.68, mat('#0d5a45', { roughness: 0.08 })); tapa(R * 1.018, 0.6, mat('#27b67c', { roughness: 0.06, emissive: '#0f7a50', emissiveIntensity: 0.35 })); tapa(R * 1.03, 0.39, mat('#07090e', { roughness: 0.04 })); const LUZ = new THREE.MeshBasicMaterial({ color: '#fff' }), b = esfera(0.047, LUZ, mira, 0.075, 0.105, R * 0.9), b2 = esfera(0.022, LUZ, mira, -0.075, -0.075, R * 0.96); b.castShadow = b2.castShadow = false; b.scale.z = b2.scale.z = 0.5;
    const med = (k, a, b) => geo(k, () => new THREE.SphereGeometry(R * 1.075, 30, 14, 0, DOS, a, b)), sup = pieza(med('parS', 0, PI / 2), PIEL, glob), inf = pieza(med('parI', PI / 2, PI / 2), PIEL, glob); sup.rotation.order = inf.rotation.order = 'ZXY'; sup.castShadow = inf.castShadow = false; const borde = aro(R * 1.075, 0.016, '#a5502a', sup, 0, 0, 0); borde.rotation.x = PI / 2; borde.castShadow = false;
    const ceja = new THREE.Group(); ceja.position.set(l * 0.3, 1.14, 0.8); cabeza.add(ceja); tuboVariable([[-l * 0.2, -0.02, 0.05], [-l * 0.05, 0.045, 0.05], [l * 0.12, 0.03, 0.0], [l * 0.24, -0.06, -0.09]], k => 0.1 * min(1, (1 - k) * 5 + 0.2) * min(1, k * 6 + 0.5), CEJA, ceja, 18, 12); fusionar(ceja);
    const corazon = pieza(corazonGeo(), mat('#ff2f5e', { roughness: 0.12, emissive: '#ff2f5e', emissiveIntensity: 0.3 }), o, 0, 0, 0.24, false), estrella = pieza(estrellaGeo(), mat('#ffd21f', { roughness: 0.15, emissive: '#ffb400', emissiveIntensity: 0.45 }), o, 0, 0, 0.24, false); return { l, o, glob, mira, iris, sup, inf, ceja, corazon, estrella, b, b2 };
  });
  const boca = crearBoca(cabeza, '#d8573f'); boca.position.set(0, 0.29, 0.752); boca.rotation.x = 0.16; boca.scale.set(1.22, 1.12, 1);
  // chorros de lágrimas y globito de sueño
  const AGUA = mat('#7fd4ff', { roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#3aa8ee', emissiveIntensity: 0.25 }), gotas = Array.from({ length: 14 }, (_, i) => { const m = esfera(0.066, AGUA, cabeza, 0, 0, 0); m.castShadow = false; m.visible = false; return m; }), moco = esfera(0.2, mat('#c9f2ff', { roughness: 0.02, transparent: true, opacity: 0.55, emissive: '#7fd4ff', emissiveIntensity: 0.2 }), cabeza, 0.14, 0.5, 0.95); moco.castShadow = false;

  /* gorra con sirena */
  const gorra = new THREE.Group(); gorra.position.set(0, 1.2, -0.05); cabeza.add(gorra); const tela = new THREE.Group(); gorra.add(tela); bloque(0.76, 0.17, 0.72, 0.86, ROJO, tela, 0, 0.05, 0, 36); pieza(bloqueGeo(1.0, 0.27, 0.96, 0.92, q => { if (q.y < 0) { const k = 1 + q.y * 0.7; q.x *= k; q.z *= k; } q.y += q.z * 0.07; }, 44), AZUL2, tela, 0, 0.33, 0); const vivo = aro(0.79, 0.028, ORO, tela, 0, 0.17, 0.0); vivo.rotation.x = PI / 2 - 0.05; vivo.scale.y = 0.95;
  pieza(bloqueGeo(0.66, 0.05, 0.4, 0.86, q => { q.y -= q.x * q.x * 0.42 + max(0, q.z) * 0.22; }, 32), NEGRO, tela, 0, 0.02, 0.66); bloque(0.15, 0.17, 0.05, 0.75, ORO, tela, 0, 0.32, 0.93, 18); esfera(0.075, ROJO, tela, 0, 0.33, 0.97); for (const l of [-1, 1]) for (let i = 0; i < 3; i++) { const a = bloque(0.13 - i * 0.025, 0.032, 0.03, 0.9, ORO, tela, l * (0.24 + i * 0.01), 0.39 - i * 0.065, 0.92 - 0.02 * i, 12); a.rotation.set(0, l * 0.25, l * 0.25); } cilindro(0.2, 0.24, 0.1, CROMO, tela, 0, 0.62, 0, 22); fusionar(tela);
  const SIRENA = new THREE.MeshStandardMaterial({ color: '#ff3b4a', roughness: 0.12, emissive: '#ff1f30', emissiveIntensity: 0.4 }), foco = pieza(new THREE.SphereGeometry(0.17, 24, 14, 0, DOS, 0, PI / 2), SIRENA, gorra, 0, 0.66, 0); foco.scale.y = 1.35;
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ff5a5a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: lienzo(64, 64, x => { const r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }) })); brillo.position.set(0, 0.78, 0); brillo.scale.setScalar(1.5); gorra.add(brillo);

  /* brazos de goma con guantes, piernas y botas */
  const brazos = [-1, 1].map(l => {
    const tubo = manguera(0.165, 0.12, AZUL, torso), hombro = V(l * 0.44, 0.88, 0), mano = new THREE.Group(); torso.add(mano); bloque(0.2, 0.2, 0.2, 0.96, AZUL, torso, hombro.x, hombro.y, 0, 16); const palma = new THREE.Group(); mano.add(palma);
    const an = aro(0.115, 0.05, LIMA, palma, 0, 0.1, 0); an.rotation.x = PI / 2; const an2 = aro(0.12, 0.062, GUANTE, palma, 0, 0.0, 0); an2.rotation.x = PI / 2; bloque(0.185, 0.175, 0.125, 0.88, GUANTE, palma, 0, -0.17, 0, 20); fusionar(palma);
    const dedos = [-1, 0, 1].map(i => { const d = new THREE.Group(); d.position.set(i * 0.115, -0.29, 0); d.rotation.z = i * 0.16; mano.add(d); capsula(0.068, 0.12, GUANTE, d, 0, -0.08, 0); return d; }), pulgar = new THREE.Group(); pulgar.position.set(l * 0.16, -0.12, 0.03); pulgar.rotation.z = l * 0.85; mano.add(pulgar); capsula(0.064, 0.1, GUANTE, pulgar, 0, -0.07, 0); return { l, tubo, hombro, mano, dedos, pulgar };
  });
  const piernas = [-1, 1].map(l => { const tubo = manguera(0.215, 0.165, AZUL2, g), pie = new THREE.Group(); pie.rotation.order = 'YXZ'; g.add(pie); const an = aro(0.165, 0.055, ROJO, pie, 0, 0.27, 0); an.rotation.x = PI / 2; bloque(0.19, 0.17, 0.2, 0.85, ROJO, pie, 0, 0.19, 0.0, 20); bloque(0.23, 0.155, 0.33, 0.86, ROJO, pie, 0, 0.15, 0.13, 24); bloque(0.245, 0.05, 0.35, 0.7, GUANTE, pie, 0, 0.045, 0.13, 24); fusionar(pie); return { l, tubo, pie, cadera: V(l * 0.24, 0.1, 0) }; });

  /* objetos que saca */
  const objeto = (padre, f) => { const o = new THREE.Group(); padre.add(o); f(o); fusionar(o); o.visible = false; return o; }, mI = brazos[0].mano, mD = brazos[1].mano;
  const cosas = {
    tabla: objeto(mI, o => { o.position.set(0.02, -0.34, 0.14); o.rotation.set(2.1, 0.1, 0.1); caja(0.62, 0.82, 0.06, '#b56a30', o, 0, 0.12, 0, 0.09); caja(0.52, 0.66, 0.03, '#fffdf4', o, 0, 0.09, 0.035, 0.05); bloque(0.13, 0.06, 0.05, 0.7, ORO, o, 0, 0.5, 0.04, 14); for (let i = 0; i < 4; i++) { capsula(0.02, 0.24, '#9aa3bd', o, 0.07, 0.28 - i * 0.13, 0.055).rotation.z = PI / 2; esfera(0.035, i % 3 ? '#2fb867' : '#e8323f', o, -0.17, 0.28 - i * 0.13, 0.055).scale.z = 0.4; } }),
    silbato: objeto(mD, o => { o.position.set(-0.05, -0.36, 0.08); esfera(0.1, ORO, o, 0, 0, 0); caja(0.09, 0.08, 0.2, ORO, o, 0, 0.05, -0.1, 0.03); }),
    megafono: objeto(mD, o => { o.position.set(-0.12, -0.2, 0.1); o.rotation.set(1.05, 0, 0); cilindro(0.08, 0.1, 0.26, '#ffffff', o, 0, 0.12, 0.02, 20).rotation.x = PI / 2; const c = cilindro(0.42, 0.12, 0.72, ROJO, o, 0, 0.12, 0.48, 30); c.rotation.x = PI / 2; aro(0.42, 0.05, '#ffffff', o, 0, 0.12, 0.84); const n = cilindro(0.38, 0.38, 0.02, '#7a1420', o, 0, 0.12, 0.8, 26); n.rotation.x = PI / 2; }),
    celular: objeto(mI, o => { o.position.set(0, -0.42, 0.04); caja(0.5, 0.3, 0.05, NEGRO, o, 0, 0, 0, 0.05); caja(0.44, 0.24, 0.02, mat('#7fd4ff', { emissive: '#4ab8ff', emissiveIntensity: 0.8 }), o, 0, 0, -0.03, 0.03); esfera(0.03, CROMO, o, 0.17, 0.08, 0.03); }),
    corazon: objeto(torso, o => { o.position.set(0, 0.78, 1.08); const m = pieza(corazonGeo(), mat('#ff2f5e', { roughness: 0.12, emissive: '#ff2f5e', emissiveIntensity: 0.35 }), o); m.scale.setScalar(1.75); }),
    sello: objeto(mD, o => { o.position.set(-0.2, -0.3, 0.05); esfera(0.17, '#8a4a24', o, 0, 0.18, 0); cilindro(0.08, 0.13, 0.5, '#a65a2c', o, 0, -0.1, 0); bloque(0.36, 0.13, 0.28, 0.6, ROJO, o, 0, -0.42, 0, 22); caja(0.7, 0.07, 0.54, '#1c1e27', o, 0, -0.56, 0, 0.03); }),
  };
  const PELOTAS = ['#e8323f', '#ffd21f', '#35c3f0'], bolas = PELOTAS.map(c => { const b = new THREE.Group(); torso.add(b); caja(0.3, 0.4, 0.07, c, b, 0, 0, 0, 0.05); aro(0.075, 0.018, ORO, b, 0, 0.03, 0.04); fusionar(b); b.visible = false; return b; });

  /* ---------- movimiento ---------- */
  const s = {}; for (const k in REPOSO) s[k] = { v: REPOSO[k], w: 0, r: RESORTE(k) };
  const a = { ...CERO }, p = {}, manosPos = [V(), V()], codo = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler(), ABAJO = V(0, -1, 0), piePos = V(), cad = V(); let acto = 'quieto', desde = 0, dura = 1e9, memoria = {}, cara = null, caraHasta = 0, parpadeo = 2, reloj = 0, proximo = 4, voz = 0, sirena = 0, empujeG = 0, altoG = 0, velMecha = 0, mecha = 0, velPunta = 0, puntaA = 0, cola = [];
  const empezar = (n, seg, c) => { acto = ACTOS[n] ? n : 'quieto'; desde = reloj; dura = seg; memoria = {}; if (c) { cara = c; caraHasta = reloj + seg; } };
  const u = g.userData = {
    cabeza, torso, nombre, avisar: () => {}, get acto() { return acto; }, siguienteOcio(seg) { proximo = max(proximo, reloj + seg); },
    // hace una actuación y vuelve a su rutina; varias seguidas: [['susto', 1], ['panico', 3]]
    actuar(n, seg = 2, c = null) { if (Array.isArray(n)) { cola = n.slice(1); return u.actuarUna(...n[0]); } cola = []; u.actuarUna(n, seg, c); }, actuarUna(n, seg = 2, c = null) { cara = null; empezar(n, seg, c); proximo = reloj + seg + 3 + Math.random() * 3; },
    sentir(n, seg = 2) { cara = CARAS[n] ? n : null; caraHasta = reloj + seg; }, brinco() { s.sq.w -= 5; s.y.w += 4; empujeG += 4; },
    // voz: volumen de lo que dice (null si calla) · mira: hacia dónde gira la cabeza · compas: pulso de la música
    actualizar(dt, t, { voz: v = null, mira = 0, compas = null, ocupado = false, bote = 0, vaiven = 0 } = {}) {
      reloj = t; const habla = v !== null; voz += ((habla ? min(1, v * 1.25) : 0) - voz) * min(1, dt * 26); let e = t - desde;
      if (compas !== null) { if (acto !== 'baila') empezar('baila', 1e9); } else if (acto === 'baila' && dura > 1e8) empezar('quieto', 1e9);
      if (e >= dura) { if (cola.length) { const x = cola.shift(); empezar(x[0], x[1], x[2]); } else empezar(habla ? 'explica' : 'quieto', 1e9); e = 0; } if (acto === 'quieto' && habla) { empezar('explica', 1e9); e = 0; } if (acto === 'explica' && !habla && dura > 1e8 && e > 0.3) { empezar('quieto', 1e9); e = 0; proximo = t + 2; }
      if (acto === 'quieto' && !ocupado && t > proximo) { const [n, d] = OCIO[floor(Math.random() * OCIO.length)]; u.actuarUna(n, d); e = 0; }
      Object.assign(p, REPOSO); const o = { voz, compas, semilla: floor(desde * 7) % 8, m: memoria, cara: null, moco: 0, avisar: (n, x) => u.avisar(n, x), gorra: f => { empujeG += f; } }; ACTOS[acto](p, e, dura, o);
      if (acto === 'quieto' || acto === 'explica' || acto === 'susurra') { p.cy += mira; p.ty += mira * 0.35; } if (acto === 'quieto' || acto === 'explica') { p.y += bote * 0.11; p.sq += 0.05 - bote * 0.1; p.tz += vaiven * 0.07; p.cz -= vaiven * 0.1; } p.sq += sin(t * 2.6) * 0.018 - voz * 0.05; p.cx -= voz * 0.05;
      // resortes: cada parte persigue su lugar y rebota un poquito
      const n = max(1, Math.ceil(dt * 110)), h = dt / n; for (const k in s) { const c = s[k], [f, r] = c.r; if (k === 'ry' && abs(p.ry - c.v) > 5) c.v += Math.sign(p.ry - c.v) * DOS; for (let i = 0; i < n; i++) { c.w += ((p[k] - c.v) * f - c.w * r) * h; c.v += c.w * h; } }
      cuerpo.position.set(s.x.v, max(-0.4, s.y.v) + CADERA, s.z.v); cuerpo.rotation.set(s.rx.v, s.ry.v, s.rz.v); const sq = lim(s.sq.v, -0.32, 0.4); cuerpo.scale.set(1 + sq * 0.55, 1 - sq, 1 + sq * 0.55); torso.rotation.set(s.tx.v, s.ty.v, s.tz.v); cabeza.rotation.set(s.cx.v, s.cy.v, s.cz.v); cabeza.scale.set(1 + sq * 0.2, 1 - sq * 0.3, 1 + sq * 0.2);
      brazos.forEach((b, i) => { const k = i ? 'd' : 'i', H = manosPos[i].set(s[k + 'x'].v, s[k + 'y'].v, s[k + 'z'].v); codo.set(b.l * 0.8, H.y > 1.2 ? 0.1 : -0.55, -0.35).normalize(); const d = b.tubo.userData.poner(b.hombro, H, 1.18, codo); b.mano.position.copy(H); q1.setFromUnitVectors(ABAJO, d); q2.setFromEuler(eu.set(s[k + 'rx'].v, s[k + 'ry'].v, s[k + 'rz'].v)); b.mano.quaternion.copy(q1).multiply(q2).slerp(q2, lim(s[k + 'a'].v)); b.dedos.forEach((f, j) => { const q = s[k + 'p'].v, c = max(0, s[k + 'c'].v - (q > 1.4 ? j !== 1 : j === 1) * min(1, q) * 1.1); f.rotation.x = -c * 1.9; }); b.pulgar.rotation.x = -s[k + 'c'].v * 0.7; });
      cuerpo.updateMatrix(); piernas.forEach((b, i) => { const k = i ? 'b' : 'a'; piePos.set(s[k + 'x'].v + s.x.v * 0.4, max(0, s[k + 'y'].v), s[k + 'z'].v + s.z.v * 0.6); if (abs(s.ry.v) > 0.05) { const c = cos(s.ry.v), z = sin(s.ry.v), x = piePos.x; piePos.x = x * c + piePos.z * z; piePos.z = piePos.z * c - x * z; } b.pie.position.copy(piePos); b.pie.rotation.set(s[k + 'rx'].v, s[k + 'ry'].v + s.ry.v, 0); cad.copy(b.cadera).applyMatrix4(cuerpo.matrix); piePos.y += 0.24; codo.set(b.l * 0.25, 0.1, 1).normalize(); b.tubo.userData.poner(cad, piePos, 0.6, codo); });
      sombra.scale.set(2.3 * (1 - min(0.5, max(0, s.y.v) * 0.3)), 1.9 * (1 - min(0.5, max(0, s.y.v) * 0.3)), 1); sombra.position.x = s.x.v; sombra.position.z = s.z.v;
      // cosas sueltas: gorra, mechón y pañuelo siguen al cuerpo con retraso
      empujeG += (-altoG * 150 - empujeG * 9) * dt - s.y.w * dt * 3; altoG = lim(altoG + empujeG * dt, -0.02, 1.4); if (altoG <= -0.02 && empujeG < 0) empujeG *= -0.35; gorra.position.y = 1.24 + altoG + voz * 0.03 + max(0, a.alto - 0.03) * 0.95; gorra.rotation.set(-0.1 - altoG * 0.3, altoG * 1.4, sin(t * 1.4) * 0.02 - s.cz.w * 0.018 + altoG * 0.25);
      velMecha += ((-s.cz.w * 0.12 - s.y.w * 0.12 - mecha) * 190 - velMecha * 9) * dt; mecha = lim(mecha + velMecha * dt, -0.9, 0.9); mechon.rotation.z = mecha; mechon.rotation.x = -mecha * 0.4; velPunta += ((s.y.w * 0.22 + s.tz.w * 0.2 - puntaA) * 130 - velPunta * 8) * dt; puntaA = lim(puntaA + velPunta * dt, -1.2, 1.2); puntas.rotation.set(-abs(puntaA) * 0.7, 0, puntaA); gafete.rotation.z = 0.06 + puntaA * 0.4;
      for (const k in cosas) cosas[k].visible = Boolean(OBJETOS[acto]?.includes(k)); cosas.corazon.scale.setScalar(1 + sin(t * 10) * 0.12); bolas.forEach((b, i) => { b.visible = acto === 'malabares'; if (!b.visible) return; const f = (e * 0.95 + i / 3) % 1, l = floor(e * 0.95 + i / 3) % 2 ? 1 : -1; b.position.set(l * mezcla(-0.72, 0.72, f), 0.72 + 4 * f * (1 - f) * 2.05, 0.82); b.rotation.set(e * 5 + i, e * 3, e * 4); });
      // sirena: gira cuando hay emoción
      const loco = ['festeja', 'panico', 'baila', 'megafono', 'silbato', 'susto'].includes(acto) ? 1 : 0; sirena += (loco - sirena) * min(1, dt * 7); const guino = 0.5 + 0.5 * sin(compas !== null ? compas * DOS : t * 17); SIRENA.emissiveIntensity = 0.35 + sirena * guino * 2.6; brillo.material.opacity = sirena * guino * 0.85; brillo.scale.setScalar(1.3 + guino * 0.9);
      /* cara */
      if (cara && t > caraHasta) cara = null; const nc = o.cara || cara || CARA_DE[acto] || 'normal', m = { ...CERO, ...CARAS[nc] }, kc = 1 - Math.exp(-dt * 15); for (const k in m) a[k] += (m[k] - a[k]) * kc;
      parpadeo -= dt; if (parpadeo < -0.12) parpadeo = 1 + Math.random() * 2.8; const cierra = parpadeo < 0 && a.corazon < 0.5 && a.estrella < 0.5, mx = lim(sin(t * 0.8) * 0.1 + sin(t * 2.1) * 0.05 + mira * 0.35 - s.cy.v * 0.25, -0.5, 0.5), my = sin(t * 0.6) * 0.06 + (acto === 'malabares' ? -0.45 : 0);
      for (const o of ojos) {
        const cx = a.corazon > 0.5, es = a.estrella > 0.5, sube = cierra ? -0.16 : a.sup + (o.l < 0 ? a.asim * 1.4 : -a.asim * 0.7), baja = cierra ? -0.18 : a.inf; o.glob.scale.set(a.ojo * 0.98, a.ojo * 1.16, 0.92 + (a.ojo - 1) * 0.6); o.sup.rotation.x = -max(sube, baja + 0.02); o.inf.rotation.x = -baja; o.sup.rotation.z = o.l * a.tilt; o.inf.rotation.z = -o.l * max(0, a.son) * 0.14; o.mira.rotation.y += (mx - o.mira.rotation.y) * kc; o.mira.rotation.x += (my - o.mira.rotation.x) * kc; o.iris.scale.set(a.pupila, a.pupila, 1); o.mira.visible = !cx && !es; o.b.visible = sube > 0.62; o.b2.visible = baja < -0.36 && sube > 0;
        o.corazon.visible = cx; o.estrella.visible = es; o.corazon.scale.setScalar(1.02 + sin(t * 10) * 0.13); o.estrella.scale.setScalar(0.98 + sin(t * 9) * 0.1); o.estrella.rotation.z = sin(t * 4) * 0.25; o.ceja.rotation.z = o.l * (a.giro - (o.l < 0 ? a.asim * 1.2 : 0)); o.ceja.position.y = 1.085 + a.alto * 0.75 + (o.l < 0 ? a.asim * 0.6 : -a.asim * 0.3) + voz * 0.05 + (a.ojo - 1) * 0.2;
      }
      boca.poner(min(1.15, max(a.abre * (habla ? 0.35 : 1), voz * 1.15)), a.son * (1 - voz * 0.2), min(1, a.redondo * (habla ? 0.5 : 1) + voz * 0.12), voz > 0.3 ? a.dientes * 0.3 : a.dientes); RUBOR.opacity = 0.14 + a.rubor * 0.42; infladas.forEach((m, i) => { m.visible = a.infla > 0.05; m.scale.setScalar(max(0.01, a.infla * (1 + sin(t * 30) * 0.05))); });
      gotas.forEach((m, i) => { const f = (t * 1.5 + i / 7) % 1, l = i % 2 ? 1 : -1; m.visible = a.lagrima > 0.25; if (!m.visible) return; m.position.set(l * (0.42 + f * 0.75), 0.72 + sin(f * PI) * 0.34 * a.lagrima - f * f * 0.9, 0.66 - f * 0.1); m.scale.setScalar((1.25 - f * 0.55) * (0.5 + a.lagrima * 0.5)); }); moco.visible = o.moco > 0.05; if (moco.visible) moco.scale.setScalar(o.moco * 1.3);
    },
  };
  return g;
}

// Tarima redonda donde se para Pipo (o quien compre su puesto)
export function crearTarima(alto) {
  const g = new THREE.Group(); bloque(1.12, alto / 2, 1.02, 0.45, '#24408f', g, 0, alto / 2, 0, 40); const a = aro(1.08, 0.06, ORO, g, 0, alto * 0.86, 0); a.rotation.x = PI / 2; a.scale.y = 0.91; const b = aro(1.13, 0.035, luz('#5fe9ff', 1.3), g, 0, alto * 0.4, 0); b.rotation.x = PI / 2; b.scale.y = 0.91; cilindro(0.86, 0.86, 0.03, '#ff5a5f', g, 0, alto + 0.005, 0, 40).scale.z = 0.91; return fusionar(g);
}
