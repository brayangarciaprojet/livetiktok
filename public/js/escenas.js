// Decorados aparte (cárcel y baños) y objetos especiales: guante, meteorito, trampilla, lluvia.
import * as THREE from 'three';
import { caja, cilindro, esfera, pieza, mat, lienzo } from './formas.js';
import { fusionar } from './fusion.js';

const cuadros = (a, b, n, raya) => { const t = lienzo(512, 512, g => { const s = 512 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); g.strokeStyle = raya; g.lineWidth = 3; g.strokeRect(x * s, y * s, s, s); } }); return t; };
const cartelTexto = (t, w, h, fondo, color) => lienzo(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = fondo; g.fillRect(0, 0, W, H); g.strokeStyle = color; g.lineWidth = 16; g.strokeRect(14, 14, W - 28, H - 28); g.fillStyle = color; g.font = `${H * 0.68}px "Titular", "Arial Black", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H / 2 + H * 0.04, W * 0.9); });
const muro = (w, h, map, padre, x, y, z, ry = 0, rx = 0) => { const m = pieza(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide }), padre, x, y, z, false); m.rotation.set(rx, ry, 0); return m; };

export function crearCarcel(escena) {
  const g = new THREE.Group(); g.position.set(400, 0, 0); escena.add(g);
  const ladrillo = lienzo(512, 512, c => { c.fillStyle = '#6d7280'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 10; y++) for (let x = -1; x < 6; x++) { c.fillStyle = ['#8a90a0', '#7f8595', '#949aab'][(x + y * 2 + 9) % 3]; c.fillRect(x * 100 + (y % 2) * 50 + 3, y * 51.2 + 3, 94, 45); } });
  muro(16, 15, ladrillo, g, 0, 7.5, -5); muro(12, 15, ladrillo, g, -7, 7.5, 0, Math.PI / 2); muro(12, 15, ladrillo, g, 7, 7.5, 0, -Math.PI / 2); muro(16, 26, cuadros('#a7abb5', '#989da8', 12, '#7c818c'), g, 0, 0, 4, 0, -Math.PI / 2);
  caja(3, 2, 0.12, '#10131c', g, -3.4, 7, -4.95, 0); caja(2.7, 1.7, 0.14, mat('#6fb7ff', { emissive: '#3f86d8', emissiveIntensity: 0.6 }), g, -3.4, 7, -4.93, 0); for (let i = 0; i < 5; i++) cilindro(0.06, 0.06, 1.9, '#20242e', g, -4.4 + i * 0.5, 7, -4.8, 8);
  muro(3.7, 1.1, cartelTexto('CÁRCEL', 3.7, 1.1, '#ffd338', '#14204c'), g, 3.45, 8.1, -4.9);
  caja(4.2, 0.3, 1.7, '#8a5430', g, -4.4, 1.2, -3.8, 0.05); caja(4, 0.3, 1.5, '#f3f3ee', g, -4.4, 1.5, -3.8, 0.1); caja(0.9, 0.3, 1.2, '#ffffff', g, -5.8, 1.75, -3.8, 0.12);
  cilindro(0.55, 0.4, 0.9, '#f5f7fa', g, 5.4, 0.45, -3.9); caja(1.1, 1.3, 0.5, '#f5f7fa', g, 5.4, 1.4, -4.5, 0.1);
  const reja = new THREE.Group(); g.add(reja); for (let i = 0; i < 15; i++) cilindro(0.1, 0.1, 8, mat('#3b4252', { roughness: 0.35 }), reja, -6.3 + i * 0.9, 4, 2.6, 10); for (const y of [0.6, 4, 7.6]) caja(13.4, 0.25, 0.25, mat('#3b4252', { roughness: 0.35 }), reja, 0, y, 2.6, 0.03);
  fusionar(reja); fusionar(g, [reja]); reja.position.x = 14;
  return { g, reja };
}
export function crearBanos(escena) {
  const g = new THREE.Group(); g.position.set(-400, 0, 0); escena.add(g);
  const az = cuadros('#5cc3bd', '#4fb3ae', 10, '#d8f4f1');
  muro(16, 15, az, g, 0, 7.5, -5); muro(14, 15, az, g, -7.5, 7.5, 1, Math.PI / 2); muro(14, 15, az, g, 7.5, 7.5, 1, -Math.PI / 2); muro(16, 26, cuadros('#ffffff', '#cdeeee', 12, '#b9dcdc'), g, 0, 0, 4, 0, -Math.PI / 2);
  muro(7.6, 1.5, cartelTexto('LIMPIABAÑOS', 7.6, 1.5, '#ffe06b', '#14204c'), g, -0.9, 7.6, -4.85);
  for (const x of [-4.6, 0, 4.6]) { cilindro(0.75, 0.5, 1.1, '#fbfdff', g, x, 0.55, -3.3); cilindro(0.85, 0.85, 0.18, '#ffb84a', g, x, 1.18, -3.3); caja(1.5, 1.6, 0.6, '#fbfdff', g, x, 1.9, -4.4, 0.14); }
  for (const x of [-2.3, 2.3]) caja(0.2, 5, 3.2, '#ff6f91', g, x, 2.9, -3.5, 0.04);
  cilindro(0.75, 0.55, 1.2, '#ef3b46', g, 3.3, 0.6, 1.2); for (let i = 0; i < 7; i++) esfera(0.32, '#ffffff', g, 3.3 + Math.cos(i) * 0.4, 1.3 + (i % 2) * 0.15, 1.2 + Math.sin(i) * 0.4);
  const ojo = caja(1.2, 2, 0.12, '#ffd338', g, -3.7, 1.0, 1.4, 0.05); ojo.rotation.x = -0.15; const l = muro(1, 0.5, cartelTexto('¡OJO!', 1, 0.5, '#ffd338', '#14204c'), g, -3.7, 1.25, 1.44); l.rotation.x = -0.15;
  fusionar(g); return { g };
}
export function crearCepillo() { const g = new THREE.Group(); cilindro(0.06, 0.06, 1.5, '#17469c', g, 0, 0, 0, 10); cilindro(0.24, 0.2, 0.45, '#ffffff', g, 0, -0.85, 0); return fusionar(g); }
export function crearGuante() {
  const g = new THREE.Group(), rojo = mat('#ea1f2b', { roughness: 0.3 });
  const p = esfera(1.15, rojo, g, 0, 0, 0); p.scale.set(1, 0.95, 1.1); const d = esfera(0.5, rojo, g, 0.85, 0.35, 0.25); d.scale.set(0.8, 0.8, 1.3); cilindro(0.75, 0.85, 0.7, '#ffffff', g, 0, 0, 1.25).rotation.x = Math.PI / 2;
  const pts = []; for (let i = 0; i <= 130; i++) { const a = i * 0.42; pts.push(new THREE.Vector3(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 1.6 + i * 0.045)); }
  pieza(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.08, 6), mat('#c5ccd6', { roughness: 0.25 }), g); return fusionar(g);
}
export function crearMeteorito() {
  const g = new THREE.Group(), geo = new THREE.IcosahedronGeometry(3.3, 3), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.07 * Math.sin(x * 2.1 + y) + 0.07 * Math.cos(z * 2.4 - y * 1.6); p.setXYZ(i, x * k, y * k, z * k); } geo.computeVertexNormals();
  pieza(geo, mat('#6b3423', { flatShading: true }), g); const lava = mat('#ff9d2b', { emissive: '#ff6a00', emissiveIntensity: 1.2 });
  for (let i = 0; i < 14; i++) { const v = new THREE.Vector3().setFromSphericalCoords(3.05, Math.acos(1 - 2 * (i + 0.5) / 14), i * 2.4); esfera(0.55, lava, g, v.x, v.y, v.z).scale.setScalar(0.7 + (i % 3) * 0.3); }
  const halo = pieza(new THREE.SphereGeometry(4.1, 24, 18), new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.25, depthWrite: false }), g, 0, 0, 0, false); halo.receiveShadow = false; return g;
}
export function crearCrater() {
  const t = lienzo(512, 512, g => { const d = g.createRadialGradient(256, 256, 20, 256, 256, 250); d.addColorStop(0, '#120a08'); d.addColorStop(0.65, '#1d1310ee'); d.addColorStop(1, '#1d131000'); g.fillStyle = d; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#ff8a1f'; g.lineCap = 'round'; for (let i = 0; i < 11; i++) { let a = i * 0.571, r = 20; g.lineWidth = 9 - i % 4; g.beginPath(); g.moveTo(256, 256); while (r < 220) { r += 32; a += Math.sin(r * i) * 0.16; g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); } g.stroke(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.rotation.x = -Math.PI / 2; return m;
}
export function crearTrampilla() { const g = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.6), new THREE.MeshBasicMaterial({ color: '#050507' })); f.rotation.x = -Math.PI / 2; g.add(f); for (const [w, d, x, z] of [[3.8, 0.25, 0, 2.85], [3.8, 0.25, 0, -2.85], [0.25, 5.8, 1.8, 0], [0.25, 5.8, -1.8, 0]]) caja(w, 0.08, d, '#f6c52e', g, x, 0.03, z, 0); return g; }
const emojis = new Map();
export function crearEmoji(e, tam = 1) { if (!emojis.has(e)) emojis.set(e, lienzo(128, 128, g => { g.font = '100px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 70); })); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojis.get(e), transparent: true })); s.scale.setScalar(tam); return s; }

// Retrato grande de la persona que está siendo atendida
export function crearRetrato(p, pie = '') {
  const c = document.createElement('canvas'); c.width = 420; c.height = 520; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const pintar = img => {
    const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 484); g.clearRect(0, 0, 420, 520); d.addColorStop(0, '#ffe680'); d.addColorStop(1, '#ffb52e'); g.fillStyle = '#14204c'; g.beginPath(); g.roundRect(2, 2, 416, 486, 44); g.fill(); g.beginPath(); g.moveTo(172, 484); g.lineTo(248, 484); g.lineTo(210, 520); g.fill(); g.fillStyle = d; g.beginPath(); g.roundRect(12, 12, 396, 466, 36); g.fill();
    g.save(); g.beginPath(); g.roundRect(30, 30, 360, 320, 26); g.clip(); const z = g.createLinearGradient(0, 30, 0, 350); z.addColorStop(0, '#6f8cff'); z.addColorStop(1, '#3a4fc4'); g.fillStyle = z; g.fillRect(30, 30, 360, 320);
    if (img) { const e = Math.max(360 / img.width, 320 / img.height), w = img.width * e, h = img.height * e; g.drawImage(img, 210 - w / 2, 190 - h / 2, w, h); } else { g.fillStyle = '#fff'; g.font = '210px "Titular", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText([...p.nombre][0]?.toUpperCase() || '?', 210, 200); }
    g.restore(); g.fillStyle = '#101a3c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '60px "Titular", "Segoe UI", Arial, sans-serif'; g.fillText(p.nombre, 210, pie ? 392 : 414, 372); if (pie) { g.font = '40px "Titular", Arial'; g.fillStyle = '#d3202b'; g.fillText(pie, 210, 446, 372); } t.needsUpdate = true;
  };
  pintar(); if (p.foto) { const i = new Image(); i.onload = () => pintar(i); i.src = p.foto; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.set(2.65, 3.28, 1); s.userData.soltar = () => { t.dispose(); s.material.dispose(); }; return s;
}
