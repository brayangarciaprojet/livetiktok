// Lo que traen los regalos más grandes: el león, la corona y la estatua de oro.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { aro, bloque, caja, capsula, cilindro, esfera, lienzo, mat, ORO, pieza, sombraSuelo, tuboVariable } from './formas.js';
import { crearMuneco } from './gente.js';

const brillante = mat('#0c0c12', { roughness: 0.08 }), AMBAR = mat('#ffb52e', { roughness: 0.25 }), BLANCO = mat('#ffffff', { roughness: 0.15 });

export function crearCorona(padre, x, y, z, r = 0.5) {
  const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); cilindro(r, r * 0.94, r * 0.42, ORO, g, 0, 0, 0, 24); aro(r * 0.97, r * 0.09, ORO, g, 0, -r * 0.2, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = Math.cos(a) * r * 0.93, s = Math.sin(a) * r * 0.93, p = pieza(new THREE.ConeGeometry(r * 0.24, r * 0.72, 8), ORO, g, c, r * 0.5, s); p.rotation.set(s * 0.25, 0, -c * 0.25); esfera(0.09 * r / 0.5, i % 2 ? '#ff3b5c' : '#46c8ff', g, c * 1.13, r * 0.9, s * 1.13); esfera(0.06 * r / 0.5, i % 2 ? '#46c8ff' : '#ff3b5c', g, c * 1.06, 0, s * 1.06); }
  esfera(r * 0.62, '#b3202f', g, 0, r * 0.12, 0).scale.y = 0.55; return g;
}

/* ---------- león ---------- */
// Mide unos 2.3 de alto y mira hacia +z. userData: ruge(seg), y actualizar(dt, t, { compas, aire })
export function crearLeon() {
  const P = '#f0a53a', CLARO = '#ffe0a3', M1 = '#8f3a14', M2 = '#c9551a', M3 = '#e8792a', g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo); sombraSuelo(g, 2.6, 3.2);
  bloque(0.56, 0.5, 0.92, 0.82, P, cuerpo, 0, 1.12, -0.1, 30); bloque(0.42, 0.44, 0.4, 0.9, CLARO, cuerpo, 0, 1.0, 0.52, 20); bloque(0.55, 0.52, 0.42, 0.9, P, cuerpo, 0, 1.1, -0.62, 22);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; bloque(0.2, 0.26, 0.15, 0.95, i % 2 ? M1 : M2, cuerpo, Math.cos(a) * 0.34, 1.28 + Math.sin(a) * 0.3, 0.62, 12); }
  const patas = []; for (const z of [0.52, -0.62]) for (const l of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(l * 0.42, 0.92, z); g.add(p); capsula(0.19, 0.5, P, p, 0, -0.32, 0); bloque(0.24, 0.15, 0.3, 0.8, P, p, 0, -0.78, 0.08, 16); for (let i = -1; i < 2; i++) { bloque(0.085, 0.1, 0.1, 0.9, CLARO, p, i * 0.13, -0.8, 0.32, 10); esfera(0.03, '#3a2a22', p, i * 0.13, -0.8, 0.42); } patas.push(fusionar(p) || p);
  }
  const cola = new THREE.Group(); cola.position.set(0, 1.3, -1.0); g.add(cola); tuboVariable([[0, 0, 0], [0, 0.1, -0.35], [0, 0.55, -0.6], [0, 0.95, -0.45]], k => 0.085 - k * 0.03, P, cola, 16, 9); bloque(0.17, 0.24, 0.17, 0.95, M1, cola, 0, 1.08, -0.42, 14); fusionar(cola);

  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.72, 0.72); g.add(cabeza); const craneo = new THREE.Group(); cabeza.add(craneo);
  // melena en tres vueltas de mechones, de la más oscura (atrás) a la más clara (adelante)
  for (const [n, r, z, a, b, c] of [[15, 0.72, -0.26, 0.24, 0.34, M1], [14, 0.6, -0.08, 0.2, 0.28, M2], [13, 0.47, 0.1, 0.16, 0.22, M3]]) for (let i = 0; i < n; i++) { const q = (i + (z * 7 % 1) * 0.5) / n * Math.PI * 2, m = bloque(a, b, 0.16, 0.95, c, craneo, Math.sin(q) * r, Math.cos(q) * r * 0.96, z, 12); m.rotation.z = -q; }
  bloque(0.72, 0.7, 0.4, 0.95, M1, craneo, 0, 0, -0.34, 20); bloque(0.47, 0.43, 0.4, 0.82, P, craneo, 0, 0, 0.12, 26); bloque(0.13, 0.3, 0.1, 0.9, CLARO, craneo, 0, 0.18, 0.46, 12).scale.z = 0.5;
  for (const l of [-1, 1]) {
    bloque(0.2, 0.15, 0.17, 0.9, CLARO, craneo, l * 0.13, -0.14, 0.52, 16); const o = bloque(0.16, 0.16, 0.07, 0.9, P, craneo, l * 0.4, 0.46, 0.08, 14); o.rotation.z = -l * 0.5; const d = bloque(0.09, 0.09, 0.05, 0.9, '#ff9f8f', craneo, l * 0.4, 0.45, 0.14, 10); d.rotation.z = -l * 0.5;
    const ojo = esfera(0.135, BLANCO, craneo, l * 0.2, 0.11, 0.45); ojo.scale.z = 0.6; esfera(0.085, AMBAR, craneo, l * 0.19, 0.105, 0.505).scale.z = 0.6; esfera(0.048, brillante, craneo, l * 0.185, 0.105, 0.55); esfera(0.022, BLANCO, craneo, l * 0.185 + 0.03, 0.135, 0.585); const c = bloque(0.15, 0.045, 0.06, 0.9, M1, craneo, l * 0.21, 0.27, 0.5, 10); c.rotation.z = l * 0.32;
    for (let i = 0; i < 3; i++) esfera(0.014, M1, craneo, l * (0.12 + i * 0.05), -0.13 - (i % 2) * 0.05, 0.69);
  }
  bloque(0.1, 0.07, 0.07, 0.8, mat('#5a2320', { roughness: 0.3 }), craneo, 0, -0.03, 0.67, 14);
  const colmillos = new THREE.Group(); craneo.add(colmillos); for (const l of [-1, 1]) { const c = pieza(new THREE.ConeGeometry(0.04, 0.16, 8), BLANCO, colmillos, l * 0.13, -0.3, 0.55); c.rotation.x = Math.PI; }
  const quijada = new THREE.Group(); quijada.position.set(0, -0.2, 0.2); cabeza.add(quijada); bloque(0.22, 0.09, 0.24, 0.85, CLARO, quijada, 0, -0.1, 0.24, 18); bloque(0.19, 0.05, 0.21, 0.85, '#7c1220', quijada, 0, -0.03, 0.23, 14); bloque(0.11, 0.03, 0.17, 0.9, '#ff6f86', quijada, 0, 0.01, 0.25, 12); bloque(0.13, 0.13, 0.1, 0.9, M2, quijada, 0, -0.22, 0.28, 12); for (const l of [-1, 1]) pieza(new THREE.ConeGeometry(0.032, 0.11, 8), BLANCO, quijada, l * 0.12, 0.04, 0.4);
  const garganta = bloque(0.2, 0.2, 0.05, 0.85, '#4c0f18', cabeza, 0, -0.26, 0.34, 14); fusionar(cuerpo); fusionar(craneo); fusionar(quijada);

  let ruge = 0, dura = 1, abre = 0;
  g.userData = { cabeza, ruge(seg) { ruge = dura = seg; }, actualizar(dt, t, { compas = null, aire = false } = {}) {
    ruge = Math.max(0, ruge - dt); const f = ruge > 0 ? Math.min(1, (dura - ruge) * 5, ruge * 4) : 0, b = compas === null ? null : compas * Math.PI, s = b === null ? 0 : Math.sin(b), rebote = b === null ? Math.sin(t * 2.2) * 0.015 : Math.abs(s) * 0.16; abre += (f - abre) * (1 - Math.exp(-dt * 18));
    cuerpo.position.y = rebote; cabeza.position.set(s * 0.1, 1.72 + rebote * 1.25 + abre * 0.06, 0.72 + abre * 0.12); quijada.rotation.x = 0.06 + abre * 0.75 + (b === null ? (Math.sin(t * 5) + 1) * 0.02 : Math.max(0, s) * 0.22); garganta.scale.y = 0.4 + abre * 0.9;
    cabeza.rotation.set(-abre * 0.3 + (ruge ? Math.sin(t * 45) * 0.025 * abre : 0), b === null ? Math.sin(t * 0.8) * 0.2 * (1 - abre) : Math.sin(b / 2) * 0.28, b === null ? Math.sin(t * 38) * 0.05 * abre : s * 0.2); craneo.scale.setScalar(1 + abre * 0.05);
    cola.rotation.set(aire ? -0.7 : 0, 0, Math.sin(t * (b === null ? 3 : 9)) * 0.45); cola.position.y = 1.3 + rebote;
    patas.forEach((p, i) => { p.rotation.x = aire ? (i < 2 ? -1.15 : 1.05) : b === null ? 0 : Math.max(0, i % 2 ? s : -s) * -0.55; p.position.y = 0.92 + (b === null || aire ? 0 : Math.max(0, i % 2 ? s : -s) * 0.14); });
  } };
  return g;
}

/* ---------- estatua ---------- */
// La persona en oro, con corona y su nombre y foto en el pedestal
export function crearEstatua(u, mujer) {
  const g = new THREE.Group(), base = new THREE.Group(); g.add(base);
  caja(3.1, 0.3, 3.1, '#e9edf6', base, 0, 0.15, 0, 0.06); caja(2.7, 0.22, 2.7, ORO, base, 0, 0.4, 0, 0.05); caja(2.4, 1.9, 2.4, '#1d2b66', base, 0, 1.45, 0, 0.1); caja(2.75, 0.24, 2.75, ORO, base, 0, 2.5, 0, 0.05);
  const m = crearMuneco(u.id, { mujer, piernas: true, gafas: false }), d = m.userData; m.position.y = 2.6 + 1.13 * 1.5; m.scale.setScalar(1.5); g.add(m); crearCorona(d.cabeza, 0, 1.22, -0.04, 0.42);
  d.brazos[0].rotation.set(-0.3, 0, -0.55); d.brazos[1].rotation.set(-0.25, 0, 2.55); d.torso.rotation.z = -0.05;
  // todo de oro y en una sola pieza; se quitan las calcomanías sin dibujo y lo que está escondido (los ojos y la boca se quedan)
  const sobra = [], previas = [], cara = new Set(); d.cabeza.traverse(o => cara.add(o)); m.traverse(o => { if (!o.visible || (o.isMesh && o.material.transparent && !(o.material.map && cara.has(o)))) sobra.push(o); else if (o.isMesh && !o.material.transparent) o.material = ORO; if (o.userData.propia) previas.push(o.geometry); });
  sobra.forEach(o => o.removeFromParent()); fusionar(g); previas.forEach(x => x.dispose()); sombraSuelo(g, 4.4, 4.4);
  const tela = lienzo(512, 400, c => { pintar(c, null); }), placa = pieza(new THREE.PlaneGeometry(2.24, 1.75), new THREE.MeshBasicMaterial({ map: tela, toneMapped: false }), g, 0, 1.45, 1.215, false); placa.receiveShadow = false;
  function pintar(c, img) {
    const f = c.createLinearGradient(0, 0, 0, 400); f.addColorStop(0, '#2a3f9c'); f.addColorStop(1, '#101c4a'); c.fillStyle = f; c.fillRect(0, 0, 512, 400); c.strokeStyle = '#ffd23f'; c.lineWidth = 16; c.strokeRect(12, 12, 488, 376);
    c.save(); c.beginPath(); c.arc(256, 148, 104, 0, 7); c.clip(); c.fillStyle = '#5570e8'; c.fillRect(140, 30, 240, 240); if (img) c.drawImage(img, 152, 44, 208, 208); else { c.fillStyle = '#fff'; c.font = '130px "Titular", "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(([...u.nombre][0] || '?').toUpperCase(), 256, 156); } c.restore(); c.lineWidth = 12; c.beginPath(); c.arc(256, 148, 104, 0, 7); c.stroke();
    c.fillStyle = '#ffd23f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '74px "Titular", "Arial Black", Arial'; c.fillText(u.nombre, 256, 322, 440);
  }
  if (u.foto) { const i = new Image(); i.onload = () => { pintar(tela.image.getContext('2d'), i); tela.needsUpdate = true; }; i.src = u.foto; }
  g.userData = { soltar() { tela.dispose(); placa.material.dispose(); } }; return g;
}

/* ---------- alfombra roja ---------- */
export function crearAlfombra(ancho, largo) {
  const t = lienzo(256, 256, c => { c.fillStyle = '#c3182c'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#a81024' : '#d8293d'; c.fillRect((i * 67) % 256, (i * 131) % 256, 5, 5); } c.fillStyle = '#f2b632'; c.fillRect(8, 0, 16, 256); c.fillRect(232, 0, 16, 256); }); t.wrapT = THREE.RepeatWrapping; t.repeat.y = largo / ancho;
  const g = new THREE.Group(), m = pieza(new THREE.PlaneGeometry(ancho, largo), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }), g, 0, 0.05, -largo / 2, false); m.rotation.x = -Math.PI / 2; g.userData = { soltar() { t.dispose(); m.material.dispose(); m.geometry.dispose(); } }; return g;
}
