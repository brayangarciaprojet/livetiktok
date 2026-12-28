// El oficial de Migraciones: cara con expresiones (cejas, párpados, boca, bigote) y poses.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { aro, bloque, bloqueGeo, caja, capsula, cilindro, CROMO, esfera, geo, lienzo, luz, mat, ORO, pieza, tubo, tuboVariable } from './formas.js';
import { gorraOficial } from './gente.js';

/* ---------- boca que se deforma ---------- */
export function crearBoca(padre, tono = '#c8604f') {
  const N = 20, L = 7, g = new THREE.Group(); padre.add(g);
  const cinta = color => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); const x = []; for (let i = 0; i < N - 1; i++) x.push(i * 2 + 1, i * 2 + 3, i * 2, i * 2, i * 2 + 3, i * 2 + 2); b.setIndex(x); const m = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.frustumCulled = false; g.add(m); return m; };
  const hueco = cinta('#4a0d15'), lengua = cinta('#e8606c'), dientes = cinta('#fffdf6'), linea = cinta('#8d8578');
  const M = N * 2 - 2, b = new THREE.BufferGeometry(), pos = new Float32Array(M * L * 3), nor = new Float32Array(M * L * 3), x = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < L; j++) { const a = i * L + j, c = i * L + (j + 1) % L, d = ((i + 1) % M) * L + j, e = ((i + 1) % M) * L + (j + 1) % L; x.push(a, c, d, c, e, d); }
  b.setAttribute('position', new THREE.BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); b.setIndex(x); const labio = new THREE.Mesh(b, mat(tono, { roughness: 0.42 })); labio.frustumCulled = false; g.add(labio);
  const sube = [], baja = [];
  const llenar = (m, f, dz) => { const p = m.geometry.attributes.position; for (let i = 0; i < N; i++) { const [px, y1, y2] = f(i); p.setXYZ(i * 2, px, y1, dz - px * px * 0.62); p.setXYZ(i * 2 + 1, px, y2, dz - px * px * 0.62); } p.needsUpdate = true; };
  // abre 0-1 · sonrisa -1 a 1 · redondo 0-1 (boca en O) · apretados 0-1 (enseña los dientes)
  g.poner = (abre, sonrisa, redondo, apretados) => {
    const w = 0.31 * (1 - redondo * 0.42) * (1 + Math.max(0, sonrisa) * 0.2);
    for (let i = 0; i < N; i++) { const u = i / (N - 1) * 2 - 1, q = 1 - u * u, base = sonrisa * 0.13 * (u * u - 0.4); sube[i] = [u * w, base + abre * (0.07 + redondo * 0.06) * q ** 0.7]; baja[i] = [u * w, base - abre * (0.29 - apretados * 0.1) * q ** (0.55 - redondo * 0.1)]; }
    const abierto = abre > 0.05; hueco.visible = abierto; lengua.visible = abierto && apretados < 0.5; dientes.visible = abierto; linea.visible = abierto && apretados > 0.5;
    if (abierto) {
      llenar(hueco, i => [sube[i][0], sube[i][1], baja[i][1]], 0);
      llenar(lengua, i => { const k = 0.72, y = baja[i][1]; return [baja[i][0] * k, Math.min(sube[i][1], y + abre * 0.13 * (1 - (i / (N - 1) * 2 - 1) ** 2)), y]; }, 0.006);
      llenar(dientes, i => [sube[i][0], sube[i][1], Math.max(baja[i][1], sube[i][1] - 0.075 - apretados * 0.4)], 0.01);
      if (linea.visible) llenar(linea, i => { const c = (sube[i][1] + baja[i][1]) / 2; return [sube[i][0], c + 0.007, c - 0.007]; }, 0.014);
    }
    const anillo = [...sube, ...baja.slice(1, -1).reverse()], r = 0.03;
    for (let i = 0; i < M; i++) {
      const [px, py] = anillo[i], a = anillo[(i + M - 1) % M], c = anillo[(i + 1) % M]; let tx = c[0] - a[0], ty = c[1] - a[1]; const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n; const k = r * (i < N ? 0.9 : 1.15), z = 0.012 - px * px * 0.62;
      for (let j = 0; j < L; j++) { const an = j / L * Math.PI * 2, s = Math.cos(an), h = Math.sin(an), o = (i * L + j) * 3; nor[o] = -ty * s; nor[o + 1] = tx * s; nor[o + 2] = h; pos[o] = px - ty * s * k; pos[o + 1] = py + tx * s * k; pos[o + 2] = z + h * k; }
    }
    b.attributes.position.needsUpdate = b.attributes.normal.needsUpdate = true;
  };
  g.poner(0, 0, 0, 0); return g;
}

/* ---------- estados de ánimo ---------- */
// ceja: alto y giro (+ = ceño fruncido) · sup/inf: altura del borde de cada párpado · tilt: párpado inclinado
const CERO = { alto: 0, giro: 0.1, asim: 0, sup: 0.42, inf: -0.62, tilt: 0.04, son: 0, abre: 0, redondo: 0, dientes: 0, pupila: 1, furia: 0, bigote: 0, bote: 0, tiembla: 0, corazon: 0 };
const ANIMOS = {
  serio: { son: -0.3 }, feliz: { alto: 0.07, giro: -0.12, sup: 0.6, inf: -0.32, tilt: -0.05, son: 1, abre: 0.16, bigote: 0.2 }, risa: { alto: 0.11, giro: -0.12, sup: 0.0, inf: -0.05, tilt: -0.12, son: 1, abre: 0.92, bigote: 0.32, bote: 1 },
  enojado: { alto: -0.06, giro: 0.44, sup: 0.34, inf: -0.42, tilt: 0.3, son: -0.95, furia: 0.3, bigote: -0.24 }, furioso: { alto: -0.08, giro: 0.62, sup: 0.55, inf: -0.5, tilt: 0.36, son: -0.55, abre: 0.62, dientes: 1, furia: 1, pupila: 0.62, bigote: 0.05, tiembla: 1 },
  sorpresa: { alto: 0.17, giro: -0.12, sup: 1.15, inf: -1.0, tilt: 0, abre: 0.62, redondo: 1, pupila: 0.6, bigote: 0.16 }, duda: { alto: 0.02, giro: 0.14, asim: 0.17, sup: 0.2, inf: -0.26, son: -0.35 }, aburrido: { alto: -0.02, giro: -0.02, sup: 0.02, inf: -0.62, tilt: -0.08, son: -0.6 },
  triste: { alto: 0.07, giro: -0.42, sup: 0.34, inf: -0.5, tilt: -0.3, son: -1, bigote: -0.3 }, asco: { alto: -0.02, giro: 0.3, asim: 0.1, sup: 0.16, inf: -0.2, tilt: 0.12, son: -0.8, abre: 0.22, dientes: 1, bigote: -0.1 }, amor: { alto: 0.13, giro: -0.2, sup: 1, inf: -1, son: 1, abre: 0.45, corazon: 1, bigote: 0.32 }, orgulloso: { alto: 0.13, giro: -0.08, sup: 0.08, inf: -0.45, son: 0.85, bigote: 0.4 }, dormido: { alto: 0.03, giro: -0.14, sup: -0.12, inf: -0.18, son: -0.2, abre: 0.24, redondo: 1 },
};
// [hombro.x, hombro.z, codo.x, codo.z] de cada brazo (0 = izquierda en pantalla)
const POSES = {
  quieto: [[-0.35, -0.12, -1.05, 0.35], [-0.35, 0.12, -1.05, -0.35]], cruzado: [[-0.62, 0.12, -1.35, 0.95], [-0.62, -0.12, -1.5, -0.95]], leer: [[-0.72, -0.05, -1.35, 0.4], [-0.55, 0.0, -1.35, -0.5]],
  hablar: [[-0.6, -0.35, -1.3, -0.3], [-0.45, 0.35, -1.2, 0.3]], senalar: [[-1.25, -0.45, -0.5, -0.1], [-0.35, 0.12, -1.05, -0.35]], dedo: [[-0.85, -0.35, -1.9, 0], [-0.35, 0.3, -1.3, -0.9]],
  selloArriba: [[-2.5, -0.3, -0.7, 0], [-0.4, 0.1, -1.1, -0.3]], selloAbajo: [[-0.8, 0.06, -0.08, 0.05], [-0.4, 0.1, -1.1, -0.3]], celebrar: [[-0.3, -2.6, -0.2, 0], [-0.3, 2.6, -0.2, 0]], panza: [[-0.4, -0.3, -1.5, 0.85], [-0.4, 0.3, -1.5, -0.85]],
  palma: [[-1.45, 0.15, -2.05, 0.35], [-0.35, 0.12, -1.05, -0.35]], cachetes: [[-1.3, -0.25, -2.0, 0.1], [-1.3, 0.25, -2.0, -0.1]], encoger: [[-0.5, -0.6, -1.5, -0.7], [-0.5, 0.6, -1.5, 0.7]], puno: [[-1.0, -0.3, -1.7, 0], [-1.0, 0.3, -1.7, 0]],
  tap: [[-1.3, -0.12, -0.55, 0.1], [-0.35, 0.3, -1.3, -0.9]], taza: [[-1.05, 0.0, -1.55, 0.35], [-0.35, 0.12, -1.05, -0.35]], lupa: [[-1.25, -0.1, -1.55, 0.28], [-0.35, 0.12, -1.05, -0.35]], reloj: [[-0.35, -0.12, -1.0, 0.35], [-0.95, 0.05, -1.65, -0.75]], baile: [[-0.9, -0.4, -1.6, 0], [-0.9, 0.4, -1.6, 0]],
  // pasos: un brazo al cielo y el otro en la cintura; los dos brazos a un lado
  discoA: [[-0.35, -2.55, -0.15, 0], [-0.45, 0.75, -1.35, -1.1]], discoB: [[-0.45, -0.75, -1.35, 1.1], [-0.35, 2.55, -0.15, 0]], ladoA: [[-0.35, -1.05, -0.3, 0], [-1.15, -0.55, -0.5, 0]], ladoB: [[-1.15, 0.55, -0.5, 0], [-0.35, 1.05, -0.3, 0]],
};
const PUNOS = { dedo: 'I', tap: 'I', senalar: 'I', selloArriba: 'A', selloAbajo: 'A', puno: 'B', baile: 'B', discoA: 'I', ladoA: 'B', ladoB: 'B', cruzado: '', taza: 'A', lupa: 'A' };

// aspecto: "sueter" (pelo gris peinado, sin gorra, suéter azul con cierre), "canoso" (uniforme, barba gris) o "bigotes" (uniforme, moreno)
export function crearJefe(aspecto = 'sueter', nombre = '') {
  const canas = aspecto !== 'bigotes', civil = canas && aspecto !== 'canoso', TELA = mat('#24304f', { roughness: 0.95 }), TELA2 = mat('#1b2540', { roughness: 0.95 });
  const colorPiel = new THREE.Color('#eba983'), colorFuria = new THREE.Color('#e8432f'), PIEL = new THREE.MeshStandardMaterial({ color: colorPiel, roughness: 0.5 }), NARIZ = new THREE.MeshStandardMaterial({ color: '#e08e6c', roughness: 0.45 });
  const CAMISA = civil ? TELA : '#d9e6f6', AZUL = civil ? mat('#4d74a8', { roughness: 0.9 }) : '#1b2b66', PELO = canas ? '#a9b0ba' : '#3a241a', PELO2 = canas ? '#dfe4ea' : '#4f3223', CEJA = civil ? '#54433a' : canas ? '#4b3b34' : PELO, CEJA2 = canas ? '#6a564c' : PELO2, g = new THREE.Group();
  for (const l of [-1, 1]) { bloque(0.36, 0.62, 0.38, 0.8, AZUL, g, l * 0.37, 0.75, 0); if (!civil) caja(0.05, 1.0, 0.1, '#d8a72c', g, l * 0.715, 0.75, 0, 0.02); bloque(0.32, 0.2, 0.5, 0.75, civil ? mat('#6b4129', { roughness: 0.35 }) : mat('#0c0d14', { roughness: 0.12 }), g, l * 0.38, 0.17, 0.14); }
  const torso = new THREE.Group(); torso.position.y = 1.25; g.add(torso);
  const cuerpo = new THREE.Group(); torso.add(cuerpo);
  const panza = q => { const k = 1 - Math.max(0, q.y) * 0.24; q.x *= k; q.z *= k; if (q.z > 0) q.z += 0.17 * Math.exp(-(((q.y + 0.22) / 0.42) ** 2)) * (1 - (q.x / 1.05) ** 2); };
  pieza(bloqueGeo(1.0, 0.92, 0.66, 0.64, panza, 40), CAMISA, cuerpo, 0, 0.8, 0);
  const zc = (x, y) => { const q = new THREE.Vector3(x, y - 0.8, 0.66 * Math.max(0, 1 - Math.abs(x / 1.0) ** 3.1 - Math.abs((y - 0.8) / 0.92) ** 3.1) ** 0.32); const k = 1 - Math.max(0, q.y) * 0.24; q.z *= k; q.z += 0.17 * Math.exp(-(((q.y + 0.22) / 0.42) ** 2)) * (1 - (x / 1.05) ** 2); return q.z; };
  const sobre = (m, x, y, dz = 0.02) => { m.position.set(x, y, zc(x, y) + dz); m.rotation.set(-Math.atan2(zc(x, y - 0.06) - zc(x, y + 0.06), 0.12) * 0.95, Math.atan2(zc(x - 0.06, y) - zc(x + 0.06, y), 0.12) * 0.9, 0); return m; };
  if (!civil) {
  // corbata, botones, bolsillos, insignia y gafete
  tuboVariable([[0, 1.52, zc(0, 1.52) + 0.04], [0, 1.25, zc(0, 1.25) + 0.05], [0, 0.95, zc(0, 0.95) + 0.05], [0, 0.6, zc(0, 0.6) + 0.045], [0, 0.42, zc(0, 0.42) + 0.04]], k => k > 0.93 ? 0.17 * (1 - k) / 0.07 : 0.075 + k * 0.1, '#c3202f', cuerpo, 26, 12, 0.32); sobre(bloque(0.12, 0.1, 0.07, 0.7, '#a51826', cuerpo, 0, 0, 0, 14), 0, 1.53, 0.05); sobre(caja(0.36, 0.045, 0.05, ORO, cuerpo, 0, 0, 0, 0.01), 0, 0.98, 0.11);
  for (const l of [-1, 1]) {
    const c = bloque(0.2, 0.075, 0.05, 0.6, '#ffffff', cuerpo, l * 0.19, 1.62, zc(0.2, 1.55) + 0.05, 14); c.rotation.set(-0.5, l * 0.2, l * 0.42);
    sobre(caja(0.36, 0.34, 0.03, '#dbe6f4', cuerpo, 0, 0, 0, 0.03), l * 0.5, 1.02); sobre(caja(0.38, 0.11, 0.04, '#cddbee', cuerpo, 0, 0, 0, 0.03), l * 0.5, 1.18); sobre(esfera(0.025, ORO, cuerpo, 0, 0, 0), l * 0.5, 1.15, 0.05);
    const h = new THREE.Group(); h.position.set(l * 0.74, 1.56, 0); h.rotation.z = l * -0.42; cuerpo.add(h); bloque(0.29, 0.05, 0.21, 0.5, AZUL, h, 0, 0, 0, 18); for (let i = 0; i < 3; i++) caja(0.04, 0.03, 0.36, ORO, h, l * (0.16 - i * 0.08), 0.045, 0, 0.01); esfera(0.045, ORO, h, l * -0.17, 0.05, 0);
  }
  for (let i = 0; i < 2; i++) sobre(esfera(0.035, '#b9c6d8', cuerpo, 0, 0, 0), 0.0, 0.33 - i * 0.14, 0.01);
  } else {
    // suéter: cuello alto abierto, cierre de metal y puño inferior tejido
    const BRONCE = mat('#a98545', { roughness: 0.35, metalness: 0.6 }), alza = (x, y, d) => [x, y, zc(x, Math.min(1.5, y)) + d];
    tuboVariable([[0, 1.92, 0.1], [0, 1.68, 0.4], alza(0, 1.5, -0.01), alza(0, 1.36, -0.02), alza(0, 1.2, -0.03)], k => 0.27 * (1 - k ** 1.5 * 0.88), PIEL, cuerpo, 22, 16, 0.5);
    for (const l of [-1, 1]) {
      tuboVariable([[0, 1.84, -0.5], [l * 0.36, 1.83, -0.36], [l * 0.53, 1.79, 0.0], [l * 0.47, 1.72, 0.36], [l * 0.31, 1.58, 0.6], alza(l * 0.14, 1.36, 0.03), alza(l * 0.03, 1.17, 0.01)], k => 0.135 * (1 - Math.max(0, k - 0.45) * 1.15), TELA, cuerpo, 34, 12);
      const v = [[l * 0.34, 1.7, 0.6], [l * 0.21, 1.52, 0.73], alza(l * 0.085, 1.34, 0.095), alza(0, 1.13, 0.07)]; tuboVariable(v, () => 0.02, BRONCE, cuerpo, 26, 6);
      const c = new THREE.CatmullRomCurve3(v.map(p => new THREE.Vector3(...p))); for (let i = 0; i < 17; i++) { const p = c.getPointAt(i / 17), d = caja(0.05, 0.016, 0.03, '#d3b06c', cuerpo, p.x - l * 0.012, p.y, p.z + 0.012, 0.005); d.castShadow = false; }
    }
    if (nombre) sobre(pieza(new THREE.PlaneGeometry(0.52, 0.17), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, map: lienzo(320, 104, x => { x.font = 'italic 900 62px "Arial Black",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#8f1220'; x.strokeText(nombre, 160, 54, 300); x.fillStyle = '#ff4a55'; x.fillText(nombre, 160, 54, 300); }) }), cuerpo, 0, 0, 0, false), -0.5, 1.32, 0.03);
    sobre(caja(0.075, 0.09, 0.05, BRONCE, cuerpo, 0, 0, 0, 0.02), 0, 1.11, 0.07); const t = sobre(aro(0.045, 0.014, BRONCE, cuerpo, 0, 0, 0), 0, 1.02, 0.075); t.scale.y = 1.5;
    pieza(bloqueGeo(0.965, 0.17, 0.68, 0.64, q => { const f = 1 + Math.sin(Math.atan2(q.x, q.z) * 44) * 0.008; q.x *= f; q.z *= f; }, 120), TELA2, cuerpo, 0, 0.06, 0.04);
  }
  const estrella = geo('estrella', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.1 : 0.2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }); });
  sobre(pieza(estrella, ORO, cuerpo), 0.5, 1.4, 0.03); sobre(esfera(0.07, AZUL, cuerpo, 0, 0, 0), 0.5, 1.4, 0.05);
  if (!civil) sobre(pieza(new THREE.PlaneGeometry(0.46, 0.13), new THREE.MeshStandardMaterial({ roughness: 0.4, map: lienzo(256, 72, x => { x.fillStyle = '#1b2b66'; x.fillRect(0, 0, 256, 72); x.strokeStyle = '#f2b632'; x.lineWidth = 6; x.strokeRect(4, 4, 248, 64); x.fillStyle = '#fff'; x.font = '900 34px "Arial Black",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MIGRACIONES', 128, 38, 226); }) }), cuerpo, 0, 0, 0, false), -0.5, 1.36, 0.035);
  // cinturón y radio
  if (!civil) { bloque(0.93, 0.1, 0.66, 0.62, mat('#15161d', { roughness: 0.3 }), cuerpo, 0, 0.08, 0.03, 34); const hb = bloque(0.17, 0.12, 0.05, 0.5, ORO, cuerpo, 0, 0.08, 0.7, 16); hb.castShadow = false; caja(0.22, 0.34, 0.16, '#1c1e27', cuerpo, 0.8, 0.22, 0.42, 0.05); capsula(0.022, 0.3, '#1c1e27', cuerpo, 0.87, 0.52, 0.42); caja(0.12, 0.08, 0.02, luz('#5cf08a', 0.7), cuerpo, 0.8, 0.28, 0.51, 0.01); }
  cilindro(0.36, 0.42, civil ? 0.42 : 0.26, PIEL, torso, 0, civil ? 1.76 : 1.7, 0.0, 24);

  /* cabeza */
  const cabeza = new THREE.Group(); cabeza.position.set(0, civil ? 1.92 : 1.76, 0.02); torso.add(cabeza); const fijo = new THREE.Group(); cabeza.add(fijo);
  pieza(bloqueGeo(civil ? 0.74 : 0.76, 0.94, 0.77, 0.76, q => { const p = Math.exp(-(((q.y + 0.46) / 0.36) ** 2)), baja = civil ? Math.min(1, Math.max(0, -q.y - 0.42) / 0.5) : 0; q.x *= 1 + p * (civil ? 0.09 : 0.22) - baja * 0.13; q.z *= 1 + p * 0.1; if (q.z > 0) for (const l of [-1, 1]) q.z -= 0.09 * Math.exp(-(((q.x - l * 0.3) / 0.2) ** 2) - ((q.y - 0.1) / 0.16) ** 2); }, 56), PIEL, fijo, 0, 0.92, 0);
  for (const l of [-1, 1]) { const e = civil ? 0.05 : 0, o = esfera(0.21 + e * 0.6, PIEL, fijo, l * (0.79 - e), 0.9, -0.05); o.scale.set(0.45, 1.15, 0.8); esfera(0.12, NARIZ, fijo, l * (0.85 - e * 0.5), 0.89, 0.0).scale.set(0.35, 1.1, 0.8); }
  const nariz = bloque(0.17, 0.145, 0.16, 0.95, NARIZ, fijo, 0, 0.77, 0.86); nariz.rotation.x = 0.1; for (const l of [-1, 1]) esfera(0.085, NARIZ, fijo, l * 0.13, 0.73, 0.82); const puente = bloque(0.09, 0.2, 0.1, 0.95, PIEL, fijo, 0, 0.94, 0.74); puente.rotation.x = -0.2;
  const cachete = new THREE.MeshStandardMaterial({ color: '#f0604c', transparent: true, opacity: 0.3, roughness: 0.6, depthWrite: false }); for (const l of [-1, 1]) { const m = esfera(civil ? 0.17 : 0.2, cachete, cabeza, l * (civil ? 0.49 : 0.54), 0.6, civil ? 0.66 : 0.68); m.scale.set(0.9, 0.75, 0.4); m.castShadow = false; }
  const pelo = bloqueGeo(0.8, 0.9, 0.8, 0.76, q => { const s = Math.min(1, Math.max(0, (q.z + 0.1) / 0.35)); q.y = Math.max(q.y, -0.36 + (civil ? 1.08 : 0.95) * s); }, 36); pieza(pelo, PELO, fijo, 0, 0.95, -0.03);
  if (!civil) for (const l of [-1, 1]) for (let i = 0; i < 4; i++) { const m = bloque(0.055, 0.19 - i * 0.012, 0.09, 0.85, i % 2 ? PELO2 : PELO, fijo, l * 0.79, 1.13 - i * 0.02, 0.2 - i * 0.14, 12); m.rotation.x = 0.12; }
  const gorra = civil ? new THREE.Group() : gorraOficial(cabeza, 1.3); if (!civil) { gorra.position.set(0, 1.74, 0.0); gorra.rotation.x = 0.03; fusionar(gorra); }
  else {
    // pelo peinado hacia atrás y a un lado, mechón por mechón
    const TONOS = ['#8b9099', '#979da6', '#a5abb4', '#7f858e'].map(c => mat(c, { roughness: 0.55 })), punta = g => k => g * Math.min(1, k * 5 + 0.3) * (1 - k ** 2.4 * 0.92), pelos = (p, g, i) => tuboVariable(p, punta(g), TONOS[i % 4], fijo, 30, 10);
    // raya a un lado: nace bajo en la frente, sube y barre hacia la derecha y atrás
    for (let i = 0; i < 17; i++) { const u = i / 16 * 2 - 1, x = u * 0.62, z = 0.66 - Math.abs(u) ** 2.8 * 0.2, alto = 0.06 * Math.sin(i * 2.1); pelos([[x, 1.6 - u * u * 0.09, z], [x + 0.06, 1.8 - u * u * 0.09 + alto * 0.4, z + 0.06], [x * 1.04 + 0.2 * (1 - u * u * 0.7), 2.0 - u * u * 0.13 + alto, 0.32], [x * 1.04 + 0.24 * (1 - u * u), 2.0 - u * u * 0.17, -0.2], [x * 0.95, 1.7, -0.78]], 0.105, i * 3); }
    for (let i = 0; i < 5; i++) { const x = -0.42 + i * 0.2; pelos([[x - 0.14, 1.93, 0.42], [x + 0.02, 1.85, 0.72], [x + 0.22, 1.7, 0.79], [x + 0.36, 1.55 + (i % 2) * 0.05, 0.71 - Math.max(0, x) * 0.12]], 0.082, i * 3 + 1); }
    for (const l of [-1, 1]) for (let i = 0; i < 9; i++) { const y = 1.66 - i * 0.075, a = i > 5 ? 0.24 - (i - 5) * 0.1 : 0.52 - i * 0.045; pelos([[l * (0.62 + Math.min(i, 4) * 0.02), y + 0.05, a], [l * 0.78, y + 0.03, a - 0.22], [l * 0.82, y - 0.07, -0.22], [l * 0.7, y - 0.24, -0.72]], 0.082, i * 3 + (l > 0 ? 2 : 0)); }
  }

  // ojos: globo que gira hacia donde mira, y párpados de media esfera
  const ojos = [-1, 1].map(l => {
    const o = new THREE.Group(); o.position.set(l * 0.3, 0.98, 0.63); cabeza.add(o); const R = 0.215;
    pieza(geo('globo', () => new THREE.SphereGeometry(R, 28, 20)), mat('#ffffff', { roughness: 0.1 }), o).castShadow = false;
    const mira = new THREE.Group(), iris = new THREE.Group(); o.add(mira); mira.add(iris); const tapa = (r, a, m) => { const c = pieza(geo(`tapa${r},${a}`, () => { const q = new THREE.SphereGeometry(r, 26, 8, 0, Math.PI * 2, 0, a); q.rotateX(Math.PI / 2); return q; }), m, iris, 0, 0, 0, false); c.receiveShadow = false; return c; };
    tapa(R * 1.012, 0.56, mat('#1d3b63', { roughness: 0.1 })); tapa(R * 1.022, 0.48, mat('#3f8fd6', { roughness: 0.08 })); tapa(R * 1.034, 0.27, mat('#07070c', { roughness: 0.05 })); const b = esfera(0.026, new THREE.MeshBasicMaterial({ color: '#fff' }), mira, 0.055, 0.075, R * 0.88); b.castShadow = false; const b2 = esfera(0.014, b.material, mira, -0.05, -0.05, R * 0.97); b2.castShadow = false;
    const sup = pieza(geo('parpado', () => new THREE.SphereGeometry(R * 1.09, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2)), PIEL, o), inf = pieza(geo('parpadoI', () => new THREE.SphereGeometry(R * 1.075, 26, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), PIEL, o); sup.rotation.order = inf.rotation.order = 'ZXY'; sup.castShadow = inf.castShadow = false;
    const borde = aro(R * 1.09, 0.016, '#6d3a28', sup, 0, 0, 0); borde.rotation.x = Math.PI / 2; borde.castShadow = false;
    const ceja = new THREE.Group(); ceja.position.set(l * 0.31, 1.3, 0.79); cabeza.add(ceja); tuboVariable([[-l * 0.23, -0.02, 0.05], [-l * 0.08, 0.035, 0.04], [l * 0.1, 0.04, -0.02], [l * 0.27, -0.045, -0.13]], k => 0.085 * (1 - k * 0.55) * Math.min(1, (1 - k) * 6 + 0.12) * Math.min(1, k * 9 + 0.35), CEJA, ceja, 18, 10); for (let i = 0; i < 4; i++) { const m = bloque(0.03, 0.075, 0.03, 0.9, CEJA2, ceja, l * (-0.16 + i * 0.09), 0.055, 0.04 - i * 0.025, 8); m.rotation.z = l * -0.5; } fusionar(ceja);
    const s = geo('corazon', () => { const q = new THREE.Shape(); q.moveTo(0, -0.2); q.bezierCurveTo(-0.32, 0.02, -0.18, 0.26, 0, 0.1); q.bezierCurveTo(0.18, 0.26, 0.32, 0.02, 0, -0.2); return new THREE.ExtrudeGeometry(q, { depth: 0.05, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3 }); }), corazon = pieza(s, mat('#ff2f5e', { roughness: 0.15, emissive: '#ff2f5e', emissiveIntensity: 0.25 }), o, 0, 0, 0.24); corazon.visible = false;
    return { l, o, mira, iris, sup, inf, ceja, corazon };
  });
  // bigote: cada lado se mueve con el ánimo
  const bigotes = (civil ? [] : [-1, 1]).map(l => { const b = new THREE.Group(); b.position.set(l * 0.03, 0.62, 0.83); cabeza.add(b); tuboVariable([[0, 0.015, 0.02], [l * 0.17, 0.02, 0.0], [l * 0.34, -0.06, -0.09], [l * 0.47, -0.04, -0.2], [l * 0.55, 0.08, -0.26]], k => 0.118 * Math.min(1, k * 5 + 0.55) * (1 - k ** 1.6 * 0.88), PELO, b, 26, 12); for (let i = 0; i < 3; i++) tuboVariable([[l * 0.02, 0.05 - i * 0.04, 0.09], [l * 0.18, 0.05 - i * 0.045, 0.085], [l * 0.36, -0.03 - i * 0.03, 0.0]], k => 0.02 * Math.sin(Math.PI * Math.min(0.96, k + 0.04)), PELO2, b, 12, 6); return fusionar(b); });
  const boca = crearBoca(cabeza); boca.position.set(0, 0.36, 0.835); boca.rotation.x = 0.1; const menton = civil ? bloque(0.33, 0.19, 0.16, 0.9, PIEL, cabeza, 0, 0.1, 0.62) : bloque(0.26, 0.13, 0.12, 0.95, PIEL, cabeza, 0, 0.1, 0.7); menton.castShadow = false;
  // arrugas de la risa y de los ojos
  const ARRUGA = mat(civil ? '#dc9672' : '#c98360', { roughness: 0.6 }), surco = (p, g) => { const m = tuboVariable(p, k => g * Math.sin(Math.PI * Math.min(0.97, k + 0.03)), ARRUGA, fijo, 14, 6); m.castShadow = false; };
  for (const l of [-1, 1]) { if (civil) surco([[l * 0.21, 0.76, 0.81], [l * 0.35, 0.64, 0.79], [l * 0.42, 0.5, 0.765], [l * 0.4, 0.36, 0.73]], 0.024); else if (canas) surco([[l * 0.24, 0.8, 0.76], [l * 0.42, 0.66, 0.74], [l * 0.52, 0.46, 0.69]], 0.014); for (let i = 0; i < (canas ? 3 : 2); i++) surco([[l * 0.57, 1.04 - i * 0.07, 0.61], [l * 0.66, 1.07 - i * 0.1, 0.5]], 0.01); }
  if (civil) for (const [y, w] of [[1.44, 0.34], [1.53, 0.27]]) surco([[-w, y - 0.03, 0.72], [-w * 0.4, y + 0.012, 0.762], [w * 0.4, y - 0.005, 0.762], [w, y - 0.03, 0.72]], 0.018);
  // barba: copia de la mandíbula, más gruesa, con surcos de peine; arriba del borde se esconde dentro de la cara
  const barba = new THREE.Group(); cabeza.add(barba);
  if (canas && !civil) {
    const paso = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    const forma = q => {
      const p = Math.exp(-(((q.y + 0.46) / 0.36) ** 2)), y = q.y; q.x *= 1 + p * 0.22; q.z *= 1 + p * 0.1; const an = Math.atan2(q.x, q.z), l = Math.abs(an), frente = Math.max(0, Math.cos(an));
      const borde = -0.79 + paso(0.32, 0.72, l) * 0.42 + paso(0.75, 1.5, l) * 0.5, cubre = paso(0, 0.13, borde - y) * (1 - paso(1.75, 2.1, l)); if (cubre <= 0) { q.multiplyScalar(0.93); return; }
      const r = Math.hypot(q.x, q.z) || 1, peine = Math.sin(an * 21 + Math.sign(an) * y * 5) * 0.5 + 0.5, baja = paso(-0.5, -0.94, y), f = 1 + (cubre * (0.1 + peine * 0.045)) / Math.max(0.3, r);
      q.x *= f * (1 - baja * 0.12); q.z *= f; q.y -= baja * (0.1 + frente * 0.3) * (0.86 + peine * 0.2); q.z += baja * frente * 0.1;
    };
    const m = pieza(bloqueGeo(0.76, 0.94, 0.77, 0.76, forma, 110), mat('#a4acb8', { roughness: 0.8 }), barba, 0, 0.92, 0); m.castShadow = false;
    tuboVariable([[0, 0.1, 0.77], [0, 0.02, 0.87], [0, -0.1, 0.9]], k => 0.085 * Math.min(1, k * 4 + 0.4), mat('#bcc3cd', { roughness: 0.8 }), barba, 12, 10);
  }
  // gafas de aviador: caen del cielo cuando se siente muy listo
  const lentes = new THREE.Group(); cabeza.add(lentes); for (const l of [-1, 1]) { const f = bloque(0.285, 0.225, 0.05, 0.75, ORO, lentes, l * 0.32, 0, 0.0, 26); f.rotation.y = l * 0.18; const v = bloque(0.255, 0.195, 0.055, 0.75, mat('#0d1428', { roughness: 0.04, metalness: 0.5 }), lentes, l * 0.32, 0, 0.02, 26); v.rotation.y = l * 0.18; caja(0.04, 0.045, 0.85, ORO, lentes, l * 0.71, 0.07, -0.42, 0.01).rotation.y = l * -0.12; } caja(0.16, 0.05, 0.05, ORO, lentes, 0, 0.07, 0.04, 0.02); fusionar(lentes); lentes.visible = false; let caida = 0;

  /* brazos y objetos */
  const brazos = [-1, 1].map(l => {
    const h = new THREE.Group(); h.position.set(l * 0.86, 1.3, 0); torso.add(h); const alto = new THREE.Group(); h.add(alto);
    bloque(0.31, 0.33, 0.31, 0.88, CAMISA, alto, 0, -0.06, 0); capsula(0.265, 0.2, CAMISA, alto, 0, -0.3, 0); if (!civil) aro(0.255, 0.035, '#cddbee', alto, 0, -0.5, 0).rotation.x = Math.PI / 2; capsula(civil ? 0.245 : 0.2, 0.12, civil ? TELA : PIEL, alto, 0, -0.52, 0);
    if (!civil) { const pe = bloque(0.03, 0.14, 0.12, 0.8, AZUL, alto, l * 0.275, -0.24, 0, 14); pe.castShadow = false; esfera(0.05, ORO, alto, l * 0.29, -0.23, 0).scale.x = 0.6; } fusionar(alto);
    const codo = new THREE.Group(); codo.position.y = -0.62; h.add(codo); const ante = new THREE.Group(); codo.add(ante); tuboVariable([[0, 0.04, 0], [0, -0.2, 0.01], [0, -0.42, 0], [0, -0.58, 0]], k => (civil ? 0.245 : 0.205) + Math.sin(k * 3) * 0.02 - k * 0.055, civil ? TELA : PIEL, ante, 12, 14); if (civil) { const p = pieza(bloqueGeo(0.205, 0.1, 0.205, 0.7, q => { const f = 1 + Math.sin(Math.atan2(q.x, q.z) * 16) * 0.02; q.x *= f; q.z *= f; }, 60), TELA2, ante, 0, -0.52, 0); p.castShadow = false; }
    if (l > 0 && !civil) { aro(0.175, 0.035, ORO, ante, 0, -0.5, 0).rotation.x = Math.PI / 2; const e = cilindro(0.1, 0.1, 0.05, ORO, ante, 0, -0.5, 0.18, 20); e.rotation.x = Math.PI / 2; const d = cilindro(0.08, 0.08, 0.055, '#ffffff', ante, 0, -0.5, 0.182, 20); d.rotation.x = Math.PI / 2; } fusionar(ante);
    const mano = new THREE.Group(); mano.position.y = -0.7; codo.add(mano); bloque(0.185, 0.18, 0.12, 0.82, PIEL, mano, 0, 0, 0, 18);
    const dedos = []; for (let i = 0; i < 4; i++) { const d = new THREE.Group(); d.position.set(-0.127 + i * 0.085, -0.14, 0.01); mano.add(d); capsula(0.053, [0.13, 0.17, 0.16, 0.11][l > 0 ? 3 - i : i], PIEL, d, 0, -0.09, 0); dedos.push(d); }
    const pulgar = capsula(0.06, 0.12, PIEL, mano, -l * -0.0 + (l < 0 ? 1 : -1) * 0.2, -0.05, 0.05); pulgar.rotation.z = (l < 0 ? 1 : -1) * 0.75; return { h, codo, mano, dedos };
  });
  const objeto = (i, f) => { const o = new THREE.Group(); brazos[i].mano.add(o); f(o); fusionar(o); o.visible = false; return o; };
  const pasaporte = objeto(0, o => { o.position.set(0.12, -0.2, 0.14); o.rotation.set(1.95, 0, 0.1); for (const l of [-1, 1]) { const h = new THREE.Group(); h.rotation.y = l * -0.28; o.add(h); caja(0.42, 0.62, 0.035, '#8c1d2f', h, l * 0.21, 0, 0, 0.02); caja(0.39, 0.58, 0.035, '#fdf6e0', h, l * 0.2, 0, 0.012, 0.01); if (l < 0) { caja(0.17, 0.2, 0.012, '#7aa7e8', h, l * 0.2, 0.12, 0.034, 0); for (let i = 0; i < 3; i++) caja(0.28, 0.025, 0.012, '#9a917c', h, l * 0.2, -0.06 - i * 0.07, 0.034, 0); } else { aro(0.09, 0.012, '#2f9a5b', h, l * 0.2, 0.1, 0.034); aro(0.08, 0.012, '#c3202f', h, l * 0.23, -0.12, 0.034); } } });
  const sello = objeto(0, o => { o.position.set(0, -0.12, 0.08); esfera(0.12, '#7a3f1d', o, 0, 0.1, 0); cilindro(0.05, 0.085, 0.34, '#8a4a24', o, 0, -0.1, 0); bloque(0.3, 0.11, 0.22, 0.5, '#c3202f', o, 0, -0.34, 0, 18); caja(0.58, 0.05, 0.42, '#1c1e27', o, 0, -0.45, 0, 0.02); caja(0.6, 0.03, 0.44, ORO, o, 0, -0.3, 0, 0.01); });
  const taza = objeto(0, o => { o.position.set(0.02, -0.16, 0.14); o.rotation.x = 1.5; cilindro(0.17, 0.14, 0.32, '#ffffff', o, 0, 0.06, 0, 22); cilindro(0.15, 0.15, 0.02, '#4a2a18', o, 0, 0.215, 0, 22); aro(0.09, 0.03, '#ffffff', o, 0.19, 0.06, 0); cilindro(0.172, 0.16, 0.09, '#c3202f', o, 0, 0.06, 0, 22); });
  const lupa = objeto(0, o => { o.position.set(0.0, -0.14, 0.1); o.rotation.x = 2.2; cilindro(0.05, 0.06, 0.5, '#7a3f1d', o, 0, 0.2, 0); aro(0.27, 0.04, ORO, o, 0, 0.72, 0); cilindro(0.25, 0.25, 0.02, mat('#cfefff', { transparent: true, opacity: 0.35, roughness: 0.02, depthWrite: false }), o, 0, 0.72, 0, 26).rotation.x = Math.PI / 2; });
  fusionar(cuerpo); fusionar(fijo); fusionar(g, [torso]);

  let pose = 'quieto', animo = 'serio', giro = 0, inclina = 0, parpadeo = 2, breve = null, hastaBreve = 0, salto = 0, reloj = 0; const a = { ...CERO }, v3 = new THREE.Vector3();
  return { grupo: g, cabeza, boca: 0, gafas: false, compas: null, bote: 0, vaiven: 0, // bote y vaiven: se mece con la música de fondo; compas: pulso de la música mientras todos bailan
   
    mirar(y, x = 0) { giro = y; inclina = x; }, pose(n) { pose = POSES[n] ? n : 'quieto'; }, animo(n) { animo = ANIMOS[n] ? n : 'serio'; },
    // cara pasajera que se impone unos segundos; "brinco" además lo hace saltar del susto
    gesto(n, seg = 1.4) { breve = n; hastaBreve = reloj + seg; }, brinco(k = 1) { salto = k; }, get postura() { return pose; }, get animoVisible() { return breve || animo; },
    oreja(l) { return cabeza.localToWorld(v3.set(l * 0.95, 0.95, 0)).clone(); }, sobre(alto = 2.75) { return cabeza.localToWorld(v3.set(0, alto, 0)).clone(); },
    actualizar(dt, t) {
      reloj = t; if (breve && t > hastaBreve) breve = null; const meta = { ...CERO, ...ANIMOS[breve || animo] }, k = 1 - Math.exp(-dt * 11), kp = 1 - Math.exp(-dt * (pose.startsWith('sello') ? 20 : 8)); for (const c in a) a[c] += (meta[c] - a[c]) * k;
      const habla = this.boca, rie = a.bote * Math.abs(Math.sin(t * 10.5)), baila = pose === 'baile' || this.compas !== null ? 1 : 0, w = this.compas === null ? t * 4.2 : this.compas * Math.PI, destino = POSES[pose];
      brazos.forEach((b, i) => {
        const d = destino[i], l = i ? 1 : -1; let hx = d[0], hz = d[1], cx = d[2], cz = d[3];
        if (pose === 'hablar') { const v = Math.sin(t * 3.2 + i * 1.7) * 0.24; hx += v * 0.5; cx += v; } if (pose === 'puno') { const v = Math.sin(t * 17 + i * 3) * 0.3; hx += v; } if (pose === 'celebrar') hz += l * Math.sin(t * 9) * 0.2; if (pose === 'dedo' && !i) cz += Math.sin(t * 8) * 0.28; if (pose === 'tap' && !i) cx += Math.sin(t * 15) * 0.42; if (pose === 'encoger') hz += l * Math.sin(t * 2) * 0.05; if (baila) { const f = pose === 'baile' || pose === 'puno' ? 0.45 : 0.12; hx += Math.sin(w * 2 + i * Math.PI) * f; cx += Math.cos(w * 2 + i * Math.PI) * f * 0.66; if (pose === 'celebrar') hz += Math.sin(w) * 0.4; } if (pose === 'taza') { const s = Math.max(0, Math.sin(t * 1.1)); hx -= s * 0.42; cx -= s * 0.35; } if (pose === 'lupa') hx += Math.sin(t * 2) * 0.07;
        b.h.rotation.x += (hx - b.h.rotation.x) * kp; b.h.rotation.z += (hz - b.h.rotation.z) * kp; b.codo.rotation.x += (cx - b.codo.rotation.x) * kp; b.codo.rotation.z += (cz - b.codo.rotation.z) * kp;
        const p = PUNOS[pose]; b.dedos.forEach((e, j) => { const cerrado = p === 'B' || (p === 'A' && !i) || (p === 'I' && !i && j !== 2); e.rotation.x += ((cerrado ? -1.75 : -0.28) - e.rotation.x) * kp; });
      });
      pasaporte.visible = pose === 'leer'; sello.visible = pose.startsWith('sello'); taza.visible = pose === 'taza'; lupa.visible = pose === 'lupa';
      salto = Math.max(0, salto - dt * 2.6); const alza = Math.sin(Math.min(1, salto) * Math.PI) * 0.32, tiembla = a.tiembla * 0.028;
      torso.position.set((Math.random() - 0.5) * tiembla + baila * Math.sin(w) * 0.14, 1.25 + rie * 0.09 + alza + baila * Math.abs(Math.sin(w)) * 0.13 + (1 - baila) * this.bote * 0.06, 0); torso.scale.y = 1 + Math.sin(t * 2.1) * 0.009 + alza * 0.12 - rie * 0.03; torso.rotation.set(-a.bote * 0.1 - alza * 0.2, cabeza.rotation.y * 0.24 + baila * Math.sin(w / 2) * 0.22, baila * Math.sin(w) * 0.12 + (1 - baila) * this.vaiven * 0.022);
      cabeza.rotation.y += (giro - cabeza.rotation.y) * kp * 0.75; const px = inclina - a.bote * 0.16 + a.furia * 0.07 + (habla > 0.05 ? Math.sin(t * 7) * 0.045 : 0) + (pose === 'leer' ? 0.12 : 0) - (pose === 'taza' ? Math.max(0, Math.sin(t * 1.1)) * 0.2 : 0); cabeza.rotation.x += (px - cabeza.rotation.x) * k; cabeza.rotation.z += (Math.sin(t * 0.9) * 0.028 + a.asim * 0.9 + baila * Math.sin(w + 1) * 0.13 - (1 - baila) * this.vaiven * 0.06 - cabeza.rotation.z) * k; gorra.position.y = 1.74 + alza * 0.55 + rie * 0.03;
      parpadeo -= dt; if (parpadeo < -0.13) parpadeo = 1.4 + Math.random() * 3; const cierra = parpadeo < 0 && !a.corazon;
      for (const e of ojos) {
        const s = cierra ? -0.18 : a.sup + (e.l < 0 ? a.asim * 1.6 : -a.asim * 0.6), i = cierra ? -0.2 : a.inf; e.sup.rotation.x = -Math.max(s, i + 0.02); e.inf.rotation.x = -i; e.sup.rotation.z += (e.l * a.tilt - e.sup.rotation.z) * k; e.inf.rotation.z = -e.l * Math.max(0, a.son) * 0.12;
        const vx = Math.sin(t * 0.61) * 0.12 + Math.sin(t * 1.7) * 0.05 + giro * 0.42, vy = Math.sin(t * 0.43 + 1) * 0.05 + inclina * 0.6 + (pose === 'leer' ? 0.3 : 0); e.mira.rotation.y += (Math.max(-0.5, Math.min(0.5, vx)) - e.mira.rotation.y) * k; e.mira.rotation.x += (vy - e.mira.rotation.x) * k; e.iris.scale.setScalar(1); e.iris.scale.x = e.iris.scale.y = a.pupila;
        e.ceja.rotation.z += (e.l * (a.giro - (e.l < 0 ? a.asim * 1.4 : 0)) - e.ceja.rotation.z) * k; e.ceja.position.y = 1.29 + a.alto + (e.l < 0 ? a.asim * 0.75 : -a.asim * 0.3) + habla * 0.03; e.corazon.visible = a.corazon > 0.5; e.corazon.scale.setScalar(1.05 + Math.sin(t * 9) * 0.12); e.mira.visible = !e.corazon.visible;
      }
      bigotes.forEach((b, i) => { const l = i ? 1 : -1; b.rotation.z = l * (a.bigote * 0.8 + habla * 0.16 + rie * 0.12 + a.tiembla * Math.sin(t * 40) * 0.05); b.position.y = 0.62 + habla * 0.02 + a.redondo * 0.04; });
      boca.poner(Math.min(1, Math.max(a.abre * (1 - a.bote * 0.3 * rie), habla * 1.05)), a.son * (1 - habla * 0.25), Math.min(1, a.redondo + habla * 0.12), habla > 0.3 ? a.dientes * 0.3 : a.dientes);
      { const m = Math.max(a.abre * (1 - a.bote * 0.3 * rie), habla) * (0.4 + Math.max(0, a.son) * 0.6 + a.redondo * 0.5); menton.position.y = 0.1 - m * 0.13; menton.position.z = (civil ? 0.64 : 0.7) - m * 0.05; barba.position.y = -m * 0.11; barba.rotation.x = m * 0.05; }
      PIEL.color.lerpColors(colorPiel, colorFuria, a.furia * (0.62 + Math.sin(t * 9) * 0.06 * a.furia)); NARIZ.color.copy(PIEL.color).multiplyScalar(0.9); NARIZ.color.r = Math.min(1, NARIZ.color.r * 1.12); cachete.opacity = 0.26 + a.bote * 0.25 + a.corazon * 0.3;
      caida += ((this.gafas ? 1 : 0) - caida) * (1 - Math.exp(-dt * (this.gafas ? 5 : 9))); lentes.visible = caida > 0.02; lentes.position.set(0, 1.02 + (1 - caida) * 3.2, 0.93); lentes.rotation.z = (1 - caida) * 1.5;
    } };
}
