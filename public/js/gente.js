// La gente de la fila: cada persona sale siempre igual a partir de su id.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { aro, azarSemilla, bloque, bloqueGeo, caja, capsula, cilindro, CROMO, esfera, geo, lienzo, mat, ORO, pieza, tubo } from './formas.js';
import { numeroDe } from './logica.js';

const PIEL = ['#f7d0aa', '#eab588', '#cf935f', '#ad6f43', '#84522f', '#fbe0c8'], SOMBRA_PIEL = { '#f7d0aa': '#eeb48a', '#eab588': '#dc9b6c', '#cf935f': '#b97a48', '#ad6f43': '#935a33', '#84522f': '#6d4124', '#fbe0c8': '#f3c4a6' };
const PELO = ['#1b1614', '#5b3219', '#a24f20', '#e9702f', '#f0cb62', '#ff7fb6', '#3a2a1f', '#7d57d1', '#2f9fc4'];
const ROPA = ['#ffd23f', '#2f9be6', '#343a4a', '#f4f4ee', '#f0564a', '#2fb58c', '#9467e0', '#ff963b', '#ff86b9', '#1f4f9c'];
const OJOS = ['#2f8f4e', '#3a78dd', '#7a4a26', '#2ba3b3'], CEJA = { '#f0cb62': '#a97f28', '#e9702f': '#9c4316', '#a24f20': '#7a3814' };

/* ---------- caras: dos calcomanías curvas (ojos y boca) ---------- */
const A = 0.61, B = 0.56, C = 0.53, EX = 0.84; // medidas de la cabeza
const frente = (x, y) => C * Math.max(0, 1 - Math.abs(x / A) ** (2 / EX) - Math.abs(y / B) ** (2 / EX)) ** (EX / 2);
const calco = (clave, w, h, y0) => geo(clave, () => { const g = new THREE.PlaneGeometry(w, h, 14, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, frente(p.getX(i), p.getY(i) + y0) + 0.008); g.computeVertexNormals(); return g; });
const caras = new Map();
function material(clave, w, h, dibujar) {
  if (!caras.has(clave)) caras.set(clave, new THREE.MeshStandardMaterial({ map: lienzo(w, h, dibujar), transparent: true, roughness: 0.32, polygonOffset: true, polygonOffsetFactor: -2 }));
  return caras.get(clave);
}
// párpado: cuánto tapa · giro: inclina párpado y ceja (+ = enojado) · alto: sube la ceja
const GESTOS = {
  feliz: { parpado: 0.04, giro: -4, alto: 0 }, habla: { parpado: 0.04, giro: -3, alto: 5 }, risa: { arco: 1, giro: -8, alto: 9 }, sorpresa: { parpado: 0, giro: -6, alto: 18, grande: 1.16, iris: 0.72 },
  triste: { parpado: 0.24, giro: -16, alto: 4, lagrima: 1 }, aburrido: { parpado: 0.5, giro: 0, alto: -4 }, enojado: { parpado: 0.26, giro: 16, alto: -9 }, amor: { parpado: 0, giro: -5, alto: 9, corazon: 1 }, cerrado: { cerrado: 1, giro: -3, alto: 0 },
};
function ojos(gesto, color, mujer, ceja) {
  return material(`o${gesto}${color}${mujer}${ceja}`, 512, 272, g => {
    const e = GESTOS[gesto]; g.lineCap = g.lineJoin = 'round';
    for (const l of [-1, 1]) {
      g.save(); g.translate(256 + l * 118, 160); g.scale(l, 1); // hacia fuera siempre es +x
      const k = e.grande || 1, rx = 62 * k, ry = 74 * k, giro = -e.giro * Math.PI / 180;
      if (e.arco || e.cerrado) {
        g.strokeStyle = '#20130f'; g.lineWidth = 17; g.beginPath(); if (e.arco) { g.moveTo(-54, 24); g.quadraticCurveTo(0, -62, 54, 24); } else { g.moveTo(-54, 6); g.quadraticCurveTo(0, 44, 54, 6); } g.stroke();
        if (mujer) { g.lineWidth = 9; for (const [x, y, a, b] of [[50, 12, 74, -4], [40, 4, 62, -18]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); } }
      } else {
        g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.clip();
        const sombra = g.createLinearGradient(0, -ry, 0, ry * 0.4); sombra.addColorStop(0, '#9fb0cf'); sombra.addColorStop(1, '#ffffff00'); g.fillStyle = sombra; g.fillRect(-rx, -ry, rx * 2, ry * 2);
        const r = 43 * (e.iris || 1), x = -7, y = 5;
        if (e.corazon) { g.fillStyle = '#ff2f6d'; g.beginPath(); g.moveTo(x, y + 44); g.bezierCurveTo(x - 72, y - 6, x - 36, y - 62, x, y - 22); g.bezierCurveTo(x + 36, y - 62, x + 72, y - 6, x, y + 44); g.fill(); }
        else {
          const i = g.createRadialGradient(x, y + 12, 4, x, y, r); i.addColorStop(0, '#ffffff'); i.addColorStop(0.32, color); i.addColorStop(0.82, color); i.addColorStop(1, '#141018');
          g.fillStyle = i; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#0c0a10'; g.beginPath(); g.arc(x, y, r * 0.52, 0, 7); g.fill();
        }
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x + l * 14, y - 17, 13, 0, 7); g.fill(); g.beginPath(); g.arc(x - l * 13, y + 17, 6, 0, 7); g.fill();
        g.rotate(giro); g.fillStyle = '#00000030'; g.fillRect(-100, -ry - 60, 200, 72 + e.parpado * ry * 2); g.rotate(-giro); g.restore();
        // párpado superior y pestañas
        g.save(); g.beginPath(); g.rect(-110, -140, 220, 280); g.rotate(giro); g.restore();
        const corte = -ry + e.parpado * ry * 2; g.strokeStyle = '#20130f'; g.lineWidth = 13;
        if (e.parpado < 0.12) { g.beginPath(); g.ellipse(0, 0, rx, ry, 0, Math.PI * 1.06, Math.PI * 1.96); g.stroke(); }
        else { const an = rx * Math.sqrt(Math.max(0.1, 1 - (corte / ry) ** 2)); g.save(); g.globalCompositeOperation = 'destination-out'; g.rotate(giro); g.fillRect(-120, -160, 240, 160 + corte); g.restore(); g.save(); g.rotate(giro); g.beginPath(); g.moveTo(-an - 3, corte); g.lineTo(an + 5, corte); g.stroke(); g.restore(); }
        g.lineWidth = 4; g.strokeStyle = '#20130f88'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0.25, Math.PI - 0.25); g.stroke();
        if (mujer) { g.strokeStyle = '#20130f'; g.lineWidth = 9; for (const [x, y, a, b] of [[rx * 0.86, -ry * 0.5, rx * 1.28, -ry * 0.78], [rx * 0.62, -ry * 0.8, rx * 0.95, -ry * 1.14]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); } }
        if (e.lagrima) { g.fillStyle = '#59c4ff'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 52); g.quadraticCurveTo(66, 92, 42, 100); g.quadraticCurveTo(16, 94, 40, 52); g.fill(); g.stroke(); }
      }
      g.save(); g.translate(2, -98 * (e.grande ? 1.02 : 1) - e.alto + (e.parpado || 0) * 26); g.rotate(giro * 1.25); g.strokeStyle = ceja; g.lineWidth = mujer ? 13 : 22; g.beginPath(); g.moveTo(-50, 8); g.quadraticCurveTo(4, -16, 54, 6); g.stroke(); g.restore();
      g.restore();
    }
  });
}
const BOCAS = { feliz: 'sonrisa', habla: 'media', risa: 'grande', sorpresa: 'o', triste: 'puchero', aburrido: 'plana', enojado: 'dientes', amor: 'grande', cerrado: 'sonrisa' };
const boca = tipo => material('b' + tipo, 320, 200, g => {
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3a1512'; g.lineWidth = 11;
  const abierta = (w, h, arriba) => { g.beginPath(); g.moveTo(160 - w, 70); g.quadraticCurveTo(160, 70 + arriba, 160 + w, 70); g.bezierCurveTo(160 + w * 0.94, 70 + h * 1.24, 160 - w * 0.94, 70 + h * 1.24, 160 - w, 70); };
  if (tipo === 'sonrisa') { g.beginPath(); g.moveTo(84, 74); g.quadraticCurveTo(160, 150, 236, 74); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(74, 82); g.lineTo(94, 66); g.moveTo(246, 82); g.lineTo(226, 66); g.stroke(); }
  else if (tipo === 'puchero') { g.beginPath(); g.moveTo(96, 134); g.quadraticCurveTo(160, 52, 224, 134); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(136, 152); g.quadraticCurveTo(160, 142, 184, 152); g.stroke(); }
  else if (tipo === 'plana') { g.beginPath(); g.moveTo(98, 106); g.lineTo(222, 100); g.stroke(); }
  else if (tipo === 'o') { g.fillStyle = '#4c0f18'; g.beginPath(); g.ellipse(160, 108, 38, 54, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f0717c'; g.beginPath(); g.ellipse(160, 142, 23, 15, 0, 0, 7); g.fill(); }
  else if (tipo === 'dientes') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(76, 126); g.quadraticCurveTo(160, 30, 244, 126); g.quadraticCurveTo(160, 160, 76, 126); g.fill(); g.lineWidth = 5; g.save(); g.clip(); for (let x = 96; x < 240; x += 26) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, 160); g.stroke(); } g.beginPath(); g.moveTo(70, 112); g.lineTo(250, 112); g.stroke(); g.restore(); g.lineWidth = 11; g.beginPath(); g.moveTo(76, 126); g.quadraticCurveTo(160, 30, 244, 126); g.quadraticCurveTo(160, 160, 76, 126); g.stroke(); }
  else {
    const [w, h, a] = { grande: [92, 100, 16], media: [58, 62, 8], chica: [42, 30, 5] }[tipo]; abierta(w, h, a); g.fillStyle = '#4c0f18'; g.fill(); g.save(); g.clip(); g.fillStyle = '#f0717c'; g.beginPath(); g.ellipse(160, 70 + h * 1.0, w * 0.62, h * 0.36, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(0, 50, 320, 20 + h * 0.27); g.restore(); abierta(w, h, a); g.stroke();
  }
});

/* ---------- telas con dibujo ---------- */
const telas = new Map();
function tela(tipo, c1, c2) {
  const k = tipo + c1 + c2; if (telas.has(k)) return telas.get(k);
  const t = lienzo(256, 256, g => {
    g.fillStyle = c1; g.fillRect(0, 0, 256, 256); g.fillStyle = c2;
    if (tipo === 'rayas') for (let y = 0; y < 256; y += 42) g.fillRect(0, y, 256, 20);
    else if (tipo === 'cuadros') { g.globalAlpha = 0.5; for (let i = 0; i < 256; i += 42) { g.fillRect(0, i, 256, 20); g.fillRect(i, 0, 20, 256); } }
    else for (let i = 0; i < 13; i++) { const x = (i * 83) % 256, y = (i * 137) % 256; g.fillStyle = i % 3 ? c2 : '#fffdf0'; for (const [dx, dy] of [[0, 0], [256, 0], [0, 256], [-256, 0], [0, -256]]) for (let j = 0; j < 5; j++) { const a = j * 1.257 + i; g.beginPath(); g.ellipse(x + dx + Math.cos(a) * 13, y + dy + Math.sin(a) * 13, 12, 7, a, 0, 7); g.fill(); } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }); telas.set(k, m); return m;
}
const torsoGeo = uv => geo('torso' + uv, () => {
  const forma = q => { const k = 1 - Math.max(0, q.y) * 0.26 + Math.max(0, -q.y) * 0.06; q.x *= k; q.z *= k; };
  if (!uv) return bloqueGeo(0.56, 0.57, 0.37, 0.74, forma, 26);
  const g = new THREE.SphereGeometry(1, 26, 20), p = g.attributes.position, t = g.attributes.uv, f = v => Math.sign(v) * Math.abs(v) ** 0.74, q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { q.set(f(p.getX(i)) * 0.56, f(p.getY(i)) * 0.57, f(p.getZ(i)) * 0.37); forma(q); p.setXYZ(i, q.x, q.y, q.z); t.setXY(i, q.x * 1.15 * (q.z < 0 ? -1 : 1), q.y * 1.15); }
  g.computeVertexNormals(); return g;
});

/* ---------- peinados y sombreros ---------- */
const casquete = (alto, nuca, k = 1.09) => geo(`casco${alto},${nuca},${k}`, () => bloqueGeo(A * k, B * k, C * (k + 0.02), 0.86, q => { const s = Math.min(1, Math.max(0, (q.z + 0.12) / 0.3)); q.y = Math.max(q.y, nuca + (alto - nuca) * s); }, 32));
const mechon = (a, b, c, color, p, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = bloque(a, b, c, 0.85, color, p, x, y, z, 12); m.rotation.set(rx, ry, rz); return m; };
const PEINADOS = {
  corto(c, p) { pieza(casquete(0.27, -0.16), p, c, 0, 0.55, -0.02); for (let i = 0; i < 6; i++) mechon(0.13, 0.12, 0.09, p, c, -0.42 + i * 0.168, 0.9 + (i % 2) * 0.03, 0.42, 0.4, 0, 0.35); },
  puntas(c, p) { pieza(casquete(0.27, -0.16), p, c, 0, 0.55, -0.02); for (let f = 0; f < 3; f++) for (let i = 0; i < 6; i++) { const m = pieza(geo('punta', () => new THREE.ConeGeometry(0.13, 0.42, 7)), p, c, -0.42 + i * 0.168, 1.13 - Math.abs(i - 2.5) * 0.045, 0.34 - f * 0.34); m.rotation.set(0.55 - f * 0.55, 0, (2.5 - i) * 0.2); } },
  tupe(c, p) { pieza(casquete(0.27, -0.12, 1.06), p, c, 0, 0.55, -0.02); for (let i = 0; i < 5; i++) mechon(0.15, 0.22, 0.3, p, c, -0.34 + i * 0.17, 1.16 + i * 0.022, 0.26, -0.5, 0, -0.2); },
  rizado(c, p) { pieza(casquete(0.26, -0.2), p, c, 0, 0.55, -0.02); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 26 * 1.15, r = Math.sqrt(1 - Math.min(1, y * y)); const z = Math.sin(a) * r; if (z > 0.55 && y < 0.55) continue; esfera(0.16, p, c, Math.cos(a) * r * 0.55, 0.62 + y * 0.52, z * 0.5 - 0.02); } },
  afro(c, p) { const m = bloque(0.86, 0.72, 0.62, 0.95, p, c, 0, 0.86, -0.22); m.castShadow = true; for (let i = 0; i < 9; i++) esfera(0.17, p, c, -0.48 + i * 0.12, 1.0 + Math.sin(i / 8 * Math.PI) * 0.13, 0.33); },
  cresta(c, p) { pieza(casquete(0.33, -0.05, 1.03), '#2a2320', c, 0, 0.55, -0.02); for (let i = 0; i < 7; i++) mechon(0.09, 0.3 - Math.abs(i - 2) * 0.02, 0.14, p, c, 0, 1.2 - Math.max(0, i - 3) * 0.13, 0.36 - i * 0.16, 0.2 - i * 0.24); },
  calvo(c, p) { pieza(geo('calva', () => bloqueGeo(A * 1.06, B * 1.06, C * 1.07, 0.85, q => { const s = Math.min(1, Math.max(0, (q.z + 0.02) / 0.16)); q.y = Math.max(-0.28 + s * 0.4, Math.min(0.14, q.y)); if (s > 0.6) q.multiplyScalar(0.9); }, 32)), p, c, 0, 0.55, 0); },
  largo(c, p) { pieza(casquete(0.24, -0.3), p, c, 0, 0.55, -0.02); for (const l of [-1, 1]) mechon(0.26, 0.14, 0.1, p, c, l * 0.26, 0.93, 0.43, 0.3, 0, l * -0.42); PEINADOS.melena(c, p); },
  melena(c, p) { for (const l of [-1, 1]) mechon(0.13, 0.56, 0.26, p, c, l * 0.56, 0.36, -0.06, 0, 0, l * 0.06); mechon(0.54, 0.62, 0.17, p, c, 0, 0.26, -0.46); }, // también sale por debajo de la gorra
  coleta(c, p, k) { pieza(casquete(0.25, -0.14), p, c, 0, 0.55, -0.02); for (let i = 0; i < 4; i++) mechon(0.17, 0.12, 0.09, p, c, -0.36 + i * 0.22, 0.91, 0.43, 0.35, 0, -0.45); esfera(0.15, k, c, 0.1, 1.17, -0.36); for (let i = 0; i < 4; i++) mechon(0.19 - i * 0.03, 0.2, 0.19 - i * 0.03, p, c, 0.2 + i * 0.14, 1.27 - i * i * 0.07, -0.52, 0, 0, -0.7); },
  monos(c, p, k) { pieza(casquete(0.25, -0.16), p, c, 0, 0.55, -0.02); for (const l of [-1, 1]) { esfera(0.27, p, c, l * 0.42, 1.17, -0.06); aro(0.16, 0.045, k, c, l * 0.37, 1.02, -0.06).rotation.set(Math.PI / 2, l * 0.5, 0); mechon(0.26, 0.12, 0.09, p, c, l * 0.24, 0.92, 0.43, 0.3, 0, l * -0.35); } },
  trenzas(c, p, k) { pieza(casquete(0.24, -0.16), p, c, 0, 0.55, -0.02); for (let i = 0; i < 6; i++) mechon(0.13, 0.13, 0.09, p, c, -0.42 + i * 0.168, 0.9, 0.42, 0.35); for (const l of [-1, 1]) { for (let i = 0; i < 4; i++) esfera(0.14 - i * 0.012, p, c, l * (0.6 + i * 0.03), 0.3 - i * 0.19, 0.04 + i * 0.03); esfera(0.08, k, c, l * 0.72, -0.44, 0.14); } },
  gorra(c, p, k) { PEINADOS.base(c, p); pieza(casquete(0.26, 0.12, 1.13), k, c, 0, 0.57, -0.02); const v = bloque(0.44, 0.045, 0.32, 0.8, k, c, 0, 0.87, 0.68); v.rotation.x = 0.12; esfera(0.055, '#fff', c, 0, 1.19, 0); bloque(0.17, 0.13, 0.04, 0.6, '#fff', c, 0, 1.02, 0.545).rotation.x = -0.35; },
  lana(c, p, k, k2) { PEINADOS.base(c, p); pieza(casquete(0.24, 0.05, 1.15), k, c, 0, 0.57, -0.02); for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2; const m = capsula(0.075, 0.13, i % 2 ? k : k2, c, Math.sin(a) * 0.64, 0.86, Math.cos(a) * 0.56 - 0.02); m.rotation.y = a; } esfera(0.2, '#fff', c, 0, 1.3, 0); },
  paja(c, p, k) { PEINADOS.base(c, p); cilindro(0.98, 1.0, 0.055, '#ecc871', c, 0, 0.92, -0.02, 28); bloque(0.6, 0.36, 0.56, 0.75, '#f3d88b', c, 0, 1.08, -0.02); cilindro(0.625, 0.635, 0.13, k, c, 0, 0.99, -0.02, 28); },
  copa(c, p, k) { PEINADOS.base(c, p); cilindro(0.82, 0.82, 0.06, '#1a1b24', c, 0, 0.94, -0.02, 28); cilindro(0.56, 0.5, 0.72, '#1a1b24', c, 0, 1.28, -0.02, 28); cilindro(0.525, 0.525, 0.15, k, c, 0, 1.03, -0.02, 28); },
  base(c, p) { pieza(casquete(0.36, -0.16, 1.05), p, c, 0, 0.55, -0.02); },
};
const DE_MUJER = ['largo', 'coleta', 'monos', 'trenzas', 'rizado', 'gorra', 'paja'], DE_HOMBRE = ['corto', 'puntas', 'tupe', 'afro', 'cresta', 'calvo', 'gorra', 'lana', 'copa'];
const PRENDAS = ['polo', 'capucha', 'camisa', 'casaca', 'terno', 'futbol', 'rayas', 'cuadros'];

function vestir(torso, prenda, c1, c2, numero) {
  const cuerpo = m => pieza(torsoGeo(!!m.map), m, torso, 0, 0.5, 0), z = 0.335, tira = (w, h, c, x, y, zz = z, rz = 0) => { const m = caja(w, h, 0.05, c, torso, x, y, zz, 0.02); m.rotation.z = rz; m.rotation.x = -0.05; return m; };
  if (prenda === 'camisa' || prenda === 'rayas' || prenda === 'cuadros') {
    cuerpo(tela(prenda === 'camisa' ? 'flores' : prenda, c1, c2));
    if (prenda !== 'rayas') { tira(0.05, 0.9, '#ffffff', 0, 0.48); for (let i = 0; i < 4; i++) esfera(0.026, '#3a3f4e', torso, 0, 0.2 + i * 0.2, z + 0.035); for (const l of [-1, 1]) tira(0.26, 0.11, '#fffdf4', l * 0.13, 0.97, 0.26, l * -0.6); }
  } else if (prenda === 'terno') {
    cuerpo(mat('#2c3142')); tira(0.3, 0.72, '#ffffff', 0, 0.68, 0.315); tira(0.1, 0.62, c1 === '#f4f4ee' ? '#f0564a' : c1, 0, 0.66, 0.335); caja(0.13, 0.1, 0.07, c1 === '#f4f4ee' ? '#f0564a' : c1, torso, 0, 0.94, 0.315, 0.03);
    for (const l of [-1, 1]) tira(0.17, 0.74, '#3b4258', l * 0.17, 0.7, 0.335, l * -0.18); caja(0.13, 0.06, 0.03, '#fff', torso, 0.32, 0.72, 0.325, 0.01); esfera(0.03, ORO, torso, 0, 0.24, 0.345);
  } else if (prenda === 'casaca') {
    cuerpo(mat(c1)); tira(0.34, 0.92, '#fbfbf6', 0, 0.52, 0.315); for (const l of [-1, 1]) { tira(0.1, 0.96, c2, l * 0.21, 0.5, 0.332); caja(0.24, 0.05, 0.03, c2, torso, l * 0.36, 0.3, 0.325, 0.01); tira(0.24, 0.13, c1, l * 0.17, 0.98, 0.26, l * -0.5); } tira(0.13, 0.13, c2, 0, 0.62, 0.34, 0.785);
  } else if (prenda === 'capucha') {
    cuerpo(mat(c1)); const h = aro(0.34, 0.12, c1, torso, 0, 1.02, -0.03); h.rotation.x = Math.PI / 2 - 0.25; h.scale.set(1.15, 0.95, 1); bloque(0.32, 0.17, 0.06, 0.5, c2, torso, 0, 0.27, 0.32); for (const l of [-1, 1]) { capsula(0.02, 0.26, '#ffffff', torso, l * 0.11, 0.78, 0.35); esfera(0.03, '#ffffff', torso, l * 0.11, 0.62, 0.36); }
  } else if (prenda === 'futbol') {
    cuerpo(mat(c1)); for (const l of [-1, 1]) tira(0.1, 0.94, c2, l * 0.4, 0.48, 0.27, l * 0.05); const n = pieza(geo('num', () => new THREE.PlaneGeometry(0.44, 0.44)), numeros(numero), torso, 0, 0.55, 0.362, false); n.rotation.x = -0.06; aro(0.17, 0.04, c2, torso, 0, 1.0, 0.06).rotation.x = Math.PI / 2 - 0.2;
  } else {
    cuerpo(mat(c1)); aro(0.18, 0.035, c2, torso, 0, 1.0, 0.05).rotation.x = Math.PI / 2 - 0.25; bloque(0.2, 0.2, 0.03, 0.9, c2, torso, 0, 0.6, 0.342); esfera(0.045, '#fff', torso, -0.07, 0.65, 0.36); esfera(0.045, '#fff', torso, 0.07, 0.65, 0.36); tira(0.17, 0.035, '#fff', 0, 0.53, 0.368);
  }
}
const nums = new Map();
function numeros(n) { if (!nums.has(n)) nums.set(n, new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.7, map: lienzo(128, 128, g => { g.fillStyle = '#fff'; g.strokeStyle = '#1a2140'; g.lineWidth = 12; g.font = '900 104px "Arial Black",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(n, 64, 70); g.fillText(n, 64, 70); }) })); return nums.get(n); }

/* ---------- persona ---------- */
export function crearMuneco(id, op = {}) {
  const r = azarSemilla(id), de = l => l[Math.floor(r() * l.length)], mujer = op.mujer ?? numeroDe(id) % 2 === 0;
  // Se sortea todo siempre en el mismo orden: así la persona es la misma con cualquier uniforme
  const s = { piel: de(PIEL), pelo: de(PELO), ropa: de(ROPA), n2: r(), ojos: de(OJOS), gafas: r(), tipo: de(mujer ? DE_MUJER : DE_HOMBRE), prenda: de(PRENDAS), barba: r(), extra: r(), numero: 1 + Math.floor(r() * 11) };
  const { piel, pelo, tipo } = s, ropa = op.ropa || s.ropa, otras = ROPA.filter(c => c !== ropa), ropa2 = otras[Math.floor(s.n2 * otras.length)], ceja = CEJA[pelo] || (pelo === '#1b1614' ? '#1b1614' : '#4a2c1a'), oscura = SOMBRA_PIEL[piel];
  const g = new THREE.Group(), torso = new THREE.Group(); g.add(torso);
  if (op.preso) { pieza(torsoGeo(true), tela('rayas', ropa, '#26262e'), torso, 0, 0.5, 0); caja(0.44, 0.17, 0.04, '#fff', torso, 0, 0.68, 0.345, 0.02); }
  else if (op.uniforme) {
    pieza(torsoGeo(false), ropa, torso, 0, 0.5, 0); for (let i = 0; i < 4; i++) esfera(0.032, ORO, torso, 0, 0.26 + i * 0.18, 0.355); caja(1.05, 0.13, 0.72, '#1a1c26', torso, 0, 0.12, 0, 0.05); caja(0.2, 0.15, 0.06, ORO, torso, 0, 0.12, 0.36, 0.03);
    bloque(0.1, 0.12, 0.03, 0.8, ORO, torso, 0.27, 0.72, 0.335); caja(0.26, 0.08, 0.03, '#fff', torso, -0.26, 0.72, 0.33, 0.01); for (const l of [-1, 1]) { const h = caja(0.3, 0.06, 0.34, '#1a1c26', torso, l * 0.45, 1.0, 0, 0.03); h.rotation.z = l * -0.25; caja(0.05, 0.075, 0.35, ORO, torso, l * 0.5, 0.99, 0, 0.02).rotation.z = l * -0.25; }
  } else vestir(torso, s.prenda, ropa, ropa2, s.numero);
  cilindro(0.17, 0.2, 0.2, oscura, torso, 0, 1.05, 0, 14);

  const cabeza = new THREE.Group(); cabeza.position.y = 1.08; torso.add(cabeza);
  bloque(A, B, C, EX, piel, cabeza, 0, 0.55, 0, 32);
  for (const l of [-1, 1]) { const o = esfera(0.13, piel, cabeza, l * 0.575, 0.52, -0.02); o.scale.set(0.5, 1.05, 0.8); esfera(0.07, oscura, cabeza, l * 0.615, 0.52, 0.03).scale.set(0.4, 1, 0.8); }
  bloque(0.092, 0.075, 0.085, 0.95, oscura, cabeza, 0, 0.45, 0.535, 14);
  const cachete = mat('#ff6f6f', { transparent: true, opacity: 0.24, depthWrite: false }); for (const l of [-1, 1]) { const m = esfera(0.12, cachete, cabeza, l * 0.36, 0.34, 0.41); m.scale.set(1.1, 0.8, 0.3); m.rotation.y = l * 0.6; m.castShadow = false; }
  const mOjos = pieza(calco('ojos', 0.94, 0.5, 0.08), ojos('feliz', s.ojos, mujer, ceja), cabeza, 0, 0.63, 0, false), mBoca = pieza(calco('boca', 0.5, 0.3125, -0.27), boca('sonrisa'), cabeza, 0, 0.28, 0, false);
  mOjos.receiveShadow = mBoca.receiveShadow = false;
  if (op.uniforme) { PEINADOS.base(cabeza, pelo); gorraOficial(cabeza, 1); } else PEINADOS[tipo](cabeza, tipo === 'calvo' ? '#3a2a1f' : pelo, tipo === 'gorra' || tipo === 'lana' ? ropa : ropa2, tipo === 'lana' ? '#ffffff' : ropa);
  if (mujer && (op.uniforme || tipo === 'gorra' || tipo === 'paja')) PEINADOS.melena(cabeza, pelo);
  if (!mujer && s.barba < 0.42 && !op.uniforme) {
    if (s.barba < 0.16) { for (const l of [-1, 1]) mechon(0.15, 0.055, 0.06, pelo, cabeza, l * 0.12, 0.375, 0.5, 0, 0, l * -0.25); }
    else { for (const l of [-1, 1]) mechon(0.08, 0.27, 0.2, pelo, cabeza, l * 0.545, 0.27, 0.1); mechon(0.47, 0.12, 0.17, pelo, cabeza, 0, 0.03, 0.31); for (const l of [-1, 1]) mechon(0.14, 0.05, 0.05, pelo, cabeza, l * 0.12, 0.385, 0.5, 0, 0, l * -0.2); }
  }
  if (op.lentes || (op.gafas ?? s.gafas < 0.26)) {
    const sol = op.lentes || s.gafas < 0.1, marco = sol ? mat('#15161d', { roughness: 0.2 }) : mat(['#1b1c24', '#d2333c', '#2f6fd0'][Math.floor(s.n2 * 3)]);
    for (const l of [-1, 1]) { aro(0.17, 0.028, marco, cabeza, l * 0.217, 0.6, 0.535); const v = pieza(geo('lente', () => new THREE.CircleGeometry(0.165, 22)), sol ? mat('#141a2c', { roughness: 0.05, metalness: 0.4 }) : mat('#dff3ff', { transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false }), cabeza, l * 0.217, 0.6, 0.54, false); v.receiveShadow = false; caja(0.03, 0.04, 0.55, marco, cabeza, l * 0.56, 0.63, 0.28, 0.01); }
    caja(0.12, 0.035, 0.04, marco, cabeza, 0, 0.62, 0.55, 0.01);
  }
  if (!op.uniforme && !op.preso) {
    if (s.extra < 0.16) { aro(0.62, 0.05, '#20222c', cabeza, 0, 0.6, -0.02, Math.PI); for (const l of [-1, 1]) { const a = cilindro(0.2, 0.2, 0.15, ropa2, cabeza, l * 0.65, 0.52, -0.02, 18); a.rotation.z = Math.PI / 2; } } // audífonos
    else if (s.extra < 0.32) { for (const l of [-1, 1]) capsula(0.05, 0.7, '#8a5a34', torso, l * 0.33, 0.58, 0.3); bloque(0.44, 0.5, 0.2, 0.6, ropa2, torso, 0, 0.55, -0.44); } // mochila
    else if (s.extra < 0.44) { caja(0.34, 0.24, 0.16, '#22242e', torso, 0, 0.32, 0.42, 0.04); cilindro(0.09, 0.09, 0.12, CROMO, torso, 0, 0.32, 0.53, 16).rotation.x = Math.PI / 2; for (const l of [-1, 1]) { const c = capsula(0.018, 0.6, '#22242e', torso, l * 0.17, 0.7, 0.34); c.rotation.z = l * -0.12; } } // cámara
    else if (s.extra < 0.54) { const c = aro(0.33, 0.13, ropa2, torso, 0, 1.03, 0, Math.PI * 1.6); c.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 + 0.63); } // almohada de viaje
    if (mujer && s.extra > 0.5) for (const l of [-1, 1]) esfera(0.05, ORO, cabeza, l * 0.62, 0.36, 0.02);
  }
  const manga = op.preso ? ropa : op.uniforme ? ropa : s.prenda === 'terno' ? '#2c3142' : ropa, corta = !op.uniforme && ['polo', 'camisa', 'futbol'].includes(s.prenda);
  const pasaporte = new THREE.Group();
  const brazos = [-1, 1].map(l => {
    const b = new THREE.Group(); b.position.set(l * 0.62, 0.9, 0); torso.add(b);
    const h = bloque(0.175, 0.2, 0.19, 0.9, manga, b, -l * 0.02, -0.05, 0, 14); h.rotation.z = l * 0.25;
    const m = capsula(corta ? 0.175 : 0.165, corta ? 0.12 : 0.42, manga, b, l * 0.03, corta ? -0.18 : -0.3, 0); m.rotation.z = l * 0.05; if (corta) capsula(0.125, 0.34, piel, b, l * 0.03, -0.42, 0);
    cilindro(corta ? 0.13 : 0.18, corta ? 0.13 : 0.18, 0.08, op.uniforme ? ORO : corta ? piel : ropa2, b, l * 0.035, -0.6, 0, 14);
    const mano = op.uniforme ? '#ffffff' : piel; bloque(0.15, 0.15, 0.12, 0.85, mano, b, l * 0.035, -0.75, 0, 14); for (let i = 0; i < 4; i++) capsula(0.043, 0.08, mano, b, l * 0.035 - 0.1 + i * 0.068, -0.9, 0.01); const d = capsula(0.048, 0.07, mano, b, l * 0.035 - l * 0.15, -0.76, 0.05); d.rotation.z = l * -0.7;
    return b;
  });
  brazos[1].add(pasaporte); pasaporte.position.set(0.03, -1.08, 0.08); pasaporte.visible = false; caja(0.36, 0.46, 0.05, '#8c1d2f', pasaporte, 0, 0, 0, 0.02); caja(0.33, 0.43, 0.052, '#fdf8e8', pasaporte, 0.012, 0, -0.012, 0.01); esfera(0.08, ORO, pasaporte, 0, 0.05, 0.03).scale.z = 0.15; caja(0.2, 0.03, 0.06, ORO, pasaporte, 0, -0.12, 0, 0.005);
  const jean = ['#2f4f86', '#3a3f4d', '#8a6a44'][Math.floor(s.n2 * 3)];
  const piernas = op.piernas ? [-1, 1].map(l => {
    const p = new THREE.Group(); p.position.set(l * 0.25, 0, 0); g.add(p); const c = op.preso ? ropa : op.uniforme ? '#1a2140' : jean;
    capsula(0.205, 0.46, c, p, 0, -0.33, 0); cilindro(0.215, 0.215, 0.09, op.uniforme || op.preso ? c : '#dfe6f2', p, 0, -0.66, 0, 14); const z = bloque(0.2, 0.14, 0.32, 0.75, op.uniforme ? '#101118' : ropa2, p, 0, -0.84, 0.08, 16); z.castShadow = true; bloque(0.21, 0.045, 0.33, 0.7, '#ffffff', p, 0, -0.94, 0.08, 16); return p;
  }) : [];
  fusionar(pasaporte); fusionar(cabeza, [mOjos, mBoca]); brazos.forEach(b => fusionar(b, [pasaporte])); piernas.forEach(p => fusionar(p)); fusionar(torso, [cabeza, ...brazos]);
  let gesto = 'feliz', parpadeo = 1 + r() * 4, visto = '', dicho = '';
  const poner = (o, b) => { if (o !== visto) mOjos.material = ojos(visto = o, s.ojos, mujer, ceja); if (b !== dicho) mBoca.material = boca(dicho = b); };
  g.userData = { torso, cabeza, brazos, piernas, pasaporte,
    expresion(e) { gesto = GESTOS[e] ? e : 'feliz'; poner(gesto, BOCAS[gesto]); },
    // parpadea solo y mueve la boca con el volumen de la voz (nivel 0 a 1; null = callado)
    vivir(dt, nivel = null) { parpadeo -= dt; if (parpadeo < -0.12) parpadeo = 1.5 + Math.random() * 3.5; poner(parpadeo < 0 && !GESTOS[gesto].arco ? 'cerrado' : gesto, nivel === null ? BOCAS[gesto] : nivel > 0.42 ? 'grande' : nivel > 0.2 ? 'media' : nivel > 0.07 ? 'chica' : gesto === 'habla' ? 'sonrisa' : BOCAS[gesto]); } };
  return g;
}

// Gorra de plato de Migraciones: la usan el oficial y su ayudante
export function gorraOficial(cabeza, k) {
  const g = new THREE.Group(); g.position.set(0, 0.92 * k, -0.02 * k); g.scale.setScalar(k); cabeza.add(g);
  cilindro(0.6, 0.6, 0.2, '#c3202f', g, 0, 0, 0, 30); cilindro(0.612, 0.612, 0.045, ORO, g, 0, 0.1, 0, 30); cilindro(0.612, 0.612, 0.035, ORO, g, 0, -0.09, 0, 30);
  const p = bloque(0.86, 0.2, 0.78, 0.72, '#17265a', g, 0, 0.27, 0.02); p.rotation.x = -0.13; const c = bloque(0.7, 0.05, 0.62, 0.8, '#20347a', g, 0, 0.45, 0.0); c.rotation.x = -0.13;
  const v = pieza(geo('visera', () => { const s = new THREE.CylinderGeometry(0.6, 0.86, 0.07, 26, 1, false, -1.2, 2.4); return s; }), mat('#0c0d14', { roughness: 0.12 }), g, 0, -0.09, 0.03); v.rotation.x = 0.1; v.scale.set(1, 1, 1.06);
  const e = pieza(geo('escudo', () => { const s = new THREE.Shape(); s.moveTo(0, 0.2); s.lineTo(0.17, 0.13); s.quadraticCurveTo(0.17, -0.1, 0, -0.2); s.quadraticCurveTo(-0.17, -0.1, -0.17, 0.13); s.lineTo(0, 0.2); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); }), ORO, g, 0, 0.2, 0.7); e.rotation.x = -0.12; esfera(0.075, '#17265a', g, 0, 0.21, 0.775).scale.z = 0.4;
  for (const l of [-1, 1]) { const a = bloque(0.17, 0.05, 0.03, 0.9, ORO, g, l * 0.27, 0.18, 0.66, 12); a.rotation.set(0, l * 0.3, l * 0.45); }
  return g;
}
