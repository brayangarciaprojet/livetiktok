// Piezas que usan varios videos: cámaras, colores, colas de autos, avisos de regalo y cohetes
import { E, V, X, Z, PASO, auto, escena, M, mez, tramo } from './mundo.js';
import { capa } from './capas.js';
import { THREE } from './mundo.js';
import { caja, CROMO, cilindro, esfera, mat } from '/js/formas.js';
export const COL = { rojo: ['#ff5546', '#cf0a2a'], oro: ['#fff27a', '#ffad00'], verde: ['#a6ff7a', '#12b24a'], azul: ['#9df1ff', '#1b8dff'], rosa: ['#ffc2e6', '#ff2f92'], lila: ['#e3c2ff', '#8b3dff'], naranja: ['#ffd08a', '#ff6a1f'], blanco: ['#ffffff', '#cfe4ff'] };
// cámara que va de una pose a otra: [posición, mira, ladeo, lente]
export const C = (a, z, e = E.suave) => (s, k) => { const q = e(k); return [a[0].clone().lerp(z[0], q), a[1].clone().lerp(z[1], q), mez(a[2] || 0, z[2] || 0, q), mez(a[3] || 48, z[3] || 48, q)]; };
export const orbita = (c, r0, r1, y0, y1, w0, w1, g = 0, f = 48, e = E.suave) => (s, k) => { const q = e(k), w = mez(w0, w1, q), r = mez(r0, r1, q); return [V(c.x + Math.sin(w) * r, mez(y0, y1, q), c.z + Math.cos(w) * r), c, g * (1 - 2 * q), f]; };
export const CARA = V(3.4, 4.05, 3.5), PIPO = V(0.88, 3.2, 4.4); // dónde están las caras del jefe y de Pipo
export const cola = (ns, z = Z, o = {}) => ns.map((n, i) => auto(n, X, z - i * PASO, typeof o === 'function' ? o(i) : o));
export const sombra = z => { M.sol.position.set(-16, 30, z + 32); M.sol.target.position.set(0, 0, z); M.sol.target.updateMatrixWorld(); };
export const noche = (c = '#ff8a4a', k = 1) => { M.sol.color.set(c); M.sol.intensity = 2.7 * k; M.cieloLuz.intensity = 1.05 * k; escena.environmentIntensity = 0.42 * k; };
// aviso de regalo con la foto de quien lo manda, como en el juego
export const mando = (n, nombre, que, e, color, o) => capa({ html: `<i style="background:center/cover url(/promo/av/${n}.png)"></i><div><b>${nombre}</b><small>mandó ${que}</small></div><i style="background:none">${e}</i>`, clase: 'regalo', css: `background:linear-gradient(${color[0]},${color[1]});padding-right:6px`, entra: 'izq', dentro: 0.34, sale: 'vuela', z: 5, x: 270, y: 225, ...o });
export function crearCohete(color = '#e8243c', aro = '#ffd23f') {
  const g = new THREE.Group(), c = cilindro(0.42, 0.46, 2.1, '#f4f6ff', g, 0, 0, 0, 22); c.rotation.x = Math.PI / 2; const n = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 22), mat(color)); n.rotation.x = Math.PI / 2; n.position.z = 1.5; g.add(n); cilindro(0.44, 0.44, 0.22, aro, g, 0, 0, 0.55, 22).rotation.x = Math.PI / 2; cilindro(0.34, 0.5, 0.4, '#3a4066', g, 0, 0, -1.2, 22).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) { const f = caja(0.08, 0.7, 0.8, color, g, Math.sin(i * 2.09) * 0.6, Math.cos(i * 2.09) * 0.6, -0.9, 0.04); f.rotation.z = -i * 2.09; } esfera(0.2, '#46c8ff', g, 0, 0.36, 0.9); return g;
}
// se sale de la cola, pasa por el costado y se mete adelante (como en el juego)
export const pasar = (a, de, hasta, k, dt, L = -1) => { const p = a.g.position, px = p.x, pz = p.z, s = E.suave; p.set(X + L * 3.25 * s(k / 0.26) * (1 - s((k - 0.76) / 0.24)), 0, mez(de, hasta, s((k - 0.04) / 0.92))); a.g.rotation.y += (Math.max(-0.5, Math.min(0.5, Math.atan2(p.x - px, Math.max(0.05, p.z - pz)))) - a.g.rotation.y) * (1 - Math.exp(-12 * dt)); };
// arco a cuadros con el letrero de META y la cinta que hay que romper
export function crearMeta(texto = 'META', yCinta = 5.4) {
  const g = new THREE.Group(), lz = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide }); };
  const cuadros = (x, w, h, l) => { for (let i = 0; i < w / l; i++) for (let j = 0; j < h / l; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#10142e'; x.fillRect(i * l, j * l, l, l); } };
  for (const x of [-7.3, 2.6]) { cilindro(0.22, 0.26, 10.4, '#14204c', g, x, 5.2, 0, 18); esfera(0.42, '#ffd23f', g, x, 10.6, 0); caja(1, 0.5, 1, '#ffd23f', g, x, 0.25, 0, 0.1); }
  const l = new THREE.Mesh(new THREE.BoxGeometry(9.9, 1.9, 0.2), lz(1040, 200, x => { cuadros(x, 1040, 200, 50); x.fillStyle = '#e0123c'; x.beginPath(); x.roundRect(250, 12, 540, 176, 40); x.fill(); x.lineWidth = 10; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = '150px Titular'; x.textAlign = 'center'; x.fillText(texto, 520, 152); })); l.position.set(-2.35, 8.7, 0); l.castShadow = true; g.add(l);
  const cinta = new THREE.Mesh(new THREE.PlaneGeometry(9.9, 0.55, 40, 1), lz(1024, 64, x => cuadros(x, 1024, 64, 32))); cinta.position.set(-2.35, yCinta, 0); g.add(cinta);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.8), lz(960, 180, x => cuadros(x, 960, 180, 60))); piso.rotation.x = -Math.PI / 2; piso.position.set(-2.35, 0.04, 0); piso.receiveShadow = true; g.add(piso); g.userData = { cinta }; return g;
}
export { mat, CROMO, tramo };
// gorro largo que cae a un lado, con borde y borla de lana: de dormir o de Navidad. Va en jefe.cabeza
export function gorroLargo(material) {
  const g = new THREE.Group(), c = new THREE.CatmullRomCurve3([[0, 1.5, -0.05], [0, 2.1, -0.1], [0.3, 2.72, -0.12], [0.95, 2.8, 0], [1.42, 2.25, 0.12], [1.5, 1.7, 0.16]].map(p => V(...p))), t = new THREE.TubeGeometry(c, 40, 1, 30), p = t.attributes.position, q = V(0, 0, 0), o = V(0, 0, 0);
  for (let i = 0; i <= 40; i++) { c.getPointAt(i / 40, o); const r = mez(1.1, 0.13, (i / 40) ** 0.85); for (let j = 0; j <= 30; j++) { const k = i * 31 + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r); p.setXYZ(k, o.x + q.x, o.y + q.y, o.z + q.z); } }
  t.computeVertexNormals(); const m = new THREE.Mesh(t, material), b = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.17, 16, 40), mat('#ffffff', { roughness: 1 })); m.castShadow = true; b.rotation.x = Math.PI / 2; b.position.set(0, 1.5, -0.05); g.add(m, b); esfera(0.26, '#ffffff', g, 1.52, 1.52, 0.17); return g;
}
