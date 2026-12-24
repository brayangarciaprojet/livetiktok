// Piezas básicas con las que se construye todo: materiales compartidos, cajas, bloques redondeados y dibujos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const materiales = new Map();
export function mat(color, extra) {
  const k = color + JSON.stringify(extra || '');
  if (!materiales.has(k)) { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...extra }); m.userData.simple = !extra; materiales.set(k, m); }
  return materiales.get(k);
}
export const CROMO = mat('#eef2f7', { roughness: 0.16, metalness: 0.92 }), ORO = mat('#f2b632', { roughness: 0.24, metalness: 0.75 });
export const luz = (color, fuerza = 0.8) => mat(color, { emissive: color, emissiveIntensity: fuerza });

const geos = new Map();
export const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
export function pieza(g, material, padre, x = 0, y = 0, z = 0, sombra = true) {
  const m = new THREE.Mesh(g, typeof material === 'object' ? material : mat(material));
  m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; padre?.add(m); return m;
}
export const caja = (w, h, d, color, padre, x, y, z, r = 0.08) =>
  pieza(geo(`c${w},${h},${d},${r}`, () => r > 0.03 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d)), color, padre, x, y, z);
export const cilindro = (r1, r2, h, color, padre, x, y, z, n = 20) => pieza(geo(`l${r1},${r2},${h},${n}`, () => new THREE.CylinderGeometry(r1, r2, h, n)), color, padre, x, y, z);
export const esfera = (r, color, padre, x, y, z) => pieza(geo(`e${r}`, () => r < 0.07 ? new THREE.SphereGeometry(r, 9, 7) : new THREE.SphereGeometry(r, 18, 12)), color, padre, x, y, z);
export const capsula = (r, largo, color, padre, x, y, z) => pieza(geo(`p${r},${largo}`, () => new THREE.CapsuleGeometry(r, largo, r < 0.08 ? 2 : 4, r < 0.08 ? 7 : 12)), color, padre, x, y, z);
export const aro = (r, tubo, color, padre, x, y, z, arco = Math.PI * 2) => pieza(geo(`a${r},${tubo},${arco}`, () => new THREE.TorusGeometry(r, tubo, tubo < 0.05 ? 5 : 8, r < 0.12 ? 12 : 24, arco)), color, padre, x, y, z);
export const tubo = (puntos, r, color, padre, n = 14, lados = 7) => pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))), n, r, lados), color, padre);

// Elipsoide "cuadrado": ex 1 = huevo, 0.5 = casi caja. "deformar" ajusta cada punto antes de alisar
export function bloqueGeo(a, b, c, ex, deformar, n = 22) {
  const g = new THREE.SphereGeometry(1, n, Math.round(n * 0.75)), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** ex, q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { q.set(f(p.getX(i)) * a, f(p.getY(i)) * b, f(p.getZ(i)) * c); deformar?.(q); p.setXYZ(i, q.x, q.y, q.z); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m;
}
export const bloque = (a, b, c, ex, color, padre, x, y, z, n) => pieza(geo(`b${a},${b},${c},${ex},${n}`, () => bloqueGeo(a, b, c, ex, null, n)), color, padre, x, y, z);

// Tela o capa: f(u, v) con u y v de 0 a 1 devuelve el punto; sale una malla lisa
export function superficie(f, nu, nv) {
  const g = new THREE.BufferGeometry(), p = new Float32Array((nu + 1) * (nv + 1) * 3), uv = [], x = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv).toArray(p, (j * (nu + 1) + i) * 3); uv.push(i / nu, 1 - j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; x.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(x); g.computeVertexNormals(); return g;
}

export function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function azarSemilla(texto) {
  let s = 2166136261;
  for (const c of String(texto)) s = Math.imul(s ^ c.codePointAt(0), 16777619);
  return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = s ^ (s >>> 13); return (t >>> 0) / 4294967296; };
}
// Sombra suave pegada al suelo
const mancha = () => geo('mancha', () => new THREE.PlaneGeometry(1, 1)); let matMancha;
export function sombraSuelo(padre, w, d, y = 0.03) {
  matMancha ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, map: lienzo(128, 128, g => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(8,10,26,.62)'); r.addColorStop(0.55, 'rgba(8,10,26,.34)'); r.addColorStop(1, 'rgba(8,10,26,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }) });
  const m = pieza(mancha(), matMancha, padre, 0, y, 0, false); m.receiveShadow = false; m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); return m;
}
// Tubo que cambia de grosor (bigotes, cejas, colas). grosor(k) con k de 0 a 1
export function tuboVariable(puntos, grosor, color, padre, n = 18, lados = 10, aplasta = 1) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))), n, 1, lados), p = g.attributes.position, c = g.parameters.path, q = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); for (let j = 0; j <= lados; j++) { const k = i * (lados + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(Math.max(0.004, grosor(i / n))); q.z *= aplasta; p.setXYZ(k, o.x + q.x, o.y + q.y, o.z + q.z); } }
  g.computeVertexNormals(); return pieza(g, color, padre);
}
