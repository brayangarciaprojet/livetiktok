// Ciudad Paraíso: el puesto de Migraciones, la avenida, los edificios y el paisaje del fondo.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { aro, azarSemilla, bloque, caja, capsula, cilindro, CROMO, esfera, geo, lienzo, luz, mat, ORO, pieza, sombraSuelo, tubo, tuboVariable } from './formas.js';
import { crearMuneco } from './gente.js';
import { bailar, descansar } from './baile.js';

const FUENTE = '"Titular", "Arial Black", Arial, sans-serif', AZUL = '#1b2b66', ROJO = '#d5283a';
const texto = (t, w, h, fondo, color, tam, borde) => lienzo(w, h, g => {
  if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, w, h); } if (borde) { g.strokeStyle = borde; g.lineWidth = h * 0.07; g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${tam}px ${FUENTE}`; g.fillText(t, w / 2, h / 2 + tam * 0.05, w * 0.9);
});
const plano = (w, h, map, padre, x, y, z, extra = {}) => pieza(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.7, ...extra }), padre, x, y, z, false);
const brilla = (map, fuerza = 0.9) => ({ emissive: '#ffffff', emissiveMap: map, emissiveIntensity: fuerza });
const repetir = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const degradado = (paradas, w = 8, h = 512) => lienzo(w, h, g => { const d = g.createLinearGradient(0, 0, 0, h); paradas.forEach(([k, c]) => d.addColorStop(k, c)); g.fillStyle = d; g.fillRect(0, 0, w, h); });

function fachada(color, marco, pisos, columnas, semilla) {
  const A = 96, H = 120;
  return lienzo(A * columnas, H * pisos, (g, w, h) => {
    const r = azarSemilla(semilla); g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = '#00000012'; for (let y = 0; y < h; y += 15) g.fillRect(0, y, w, 1.5);
    for (let y = 0; y < pisos; y++) {
      for (let x = 0; x < columnas; x++) {
        const a = x * A + 19, b = y * H + 20, luzOn = r() < 0.22;
        g.fillStyle = '#00000026'; g.fillRect(a - 4, b - 2, 70, 92); g.fillStyle = marco; g.fillRect(a - 7, b - 7, 72, 88); g.fillRect(a - 12, b + 77, 82, 10); g.fillStyle = '#00000022'; g.fillRect(a - 12, b + 87, 82, 5);
        const v = g.createLinearGradient(0, b, 0, b + 72); v.addColorStop(0, luzOn ? '#ffdf8f' : '#3f7ea8'); v.addColorStop(1, luzOn ? '#ffc75e' : '#a9dcf2'); g.fillStyle = v; g.fillRect(a, b, 58, 74);
        if (r() < 0.55) { g.fillStyle = ['#fff6e4', '#ffd6c9', '#d8ecff'][Math.floor(r() * 3)]; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 21, b); g.quadraticCurveTo(a + 15, b + 45, a, b + 66); g.moveTo(a + 58, b); g.lineTo(a + 37, b); g.quadraticCurveTo(a + 43, b + 45, a + 58, b + 66); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(a, b + 46); g.lineTo(a + 38, b); g.lineTo(a + 54, b); g.lineTo(a, b + 66); g.fill(); g.fillStyle = marco; g.fillRect(a + 26, b, 6, 74); g.fillRect(a, b + 32, 58, 5);
        if (r() < 0.4) for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#3aa14b' : ['#ff5d7a', '#ffd23f', '#ff8a3c'][x % 3]; g.beginPath(); g.arc(a - 4 + i * 8, b + 72 + (i % 3) * 3, 6, 0, 7); g.fill(); }
      }
      g.fillStyle = marco; g.fillRect(0, y * H + H - 7, w, 7); g.fillStyle = '#00000020'; g.fillRect(0, y * H, w, 5);
    }
    const s = g.createLinearGradient(0, h * 0.7, 0, h); s.addColorStop(0, '#00000000'); s.addColorStop(1, '#0b102d38'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  });
}
const HOJA = () => geo('palma', () => { const n = 9, p = [], x = []; for (let i = 0; i <= n; i++) { const k = i / n, w = 0.42 * Math.sin(Math.PI * Math.min(1, k * 0.94 + 0.08)) * (1 - k * 0.35), z = k * 2.5, y = 0.75 * Math.sin(k * 2.0) - k * k * 1.75; for (const [a, b] of [[-w, -w * 0.55], [0, 0], [w, -w * 0.55]]) p.push(a, y + b, z + (a ? 0.16 : 0)); if (i < n) for (const q of [0, 1]) x.push(i * 3 + q, i * 3 + q + 1, i * 3 + q + 3, i * 3 + q + 1, i * 3 + q + 4, i * 3 + q + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(x); g.computeVertexNormals(); return g; });
function palmera(padre, x, z, alto, giro) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = giro; padre.add(g);
  tuboVariable([[0, 0, 0], [0.12, alto * 0.35, 0], [0.4, alto * 0.7, 0], [0.85, alto, 0]], k => 0.27 - k * 0.13 + (Math.round(k * 24) % 2) * 0.022, '#a87848', g, 24, 8);
  for (let i = 0; i < 9; i++) { const h = pieza(HOJA(), mat(i % 2 ? '#2fa84a' : '#43c05a', { side: THREE.DoubleSide, roughness: 0.55 }), g, 0.85, alto, 0); h.rotation.set(0, i * 0.7, 0); h.rotateX(i % 3 * 0.16 - 0.12); } for (let i = 0; i < 3; i++) esfera(0.17, '#7a4a26', g, 0.85 + Math.cos(i * 2.1) * 0.2, alto - 0.16, Math.sin(i * 2.1) * 0.2);
}

export function crearCiudad(escena, config) {
  const fiestaV = { pulso: null }, animados = [], moviles = [], C = new THREE.Group(); escena.add(C);
  const cielo = escena.background = lienzo(512, 1024, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); [[0, '#1f74e0'], [0.3, '#55b2fb'], [0.5, '#b9e6ff'], [0.56, '#fff0cf'], [1, '#e8f5ff']].forEach(p => d.addColorStop(...p)); g.fillStyle = d; g.fillRect(0, 0, w, h);
    const s = g.createRadialGradient(150, 400, 10, 150, 400, 330); s.addColorStop(0, '#fffbe0ee'); s.addColorStop(0.2, '#fff2b888'); s.addColorStop(1, '#fff2b800'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  });
  escena.fog = new THREE.Fog('#d9ecf7', 55, 230);
  const suelo = (w, d, color, x, y, z) => pieza(new THREE.BoxGeometry(w, 0.3, d), color, C, x, y - 0.15, z, false);
  suelo(300, 170, '#d8d2c2', 0, -0.06, -45);

  // avenida y veredas
  const asfalto = repetir(lienzo(256, 256, g => { g.fillStyle = '#41444e'; g.fillRect(0, 0, 256, 256); const r = azarSemilla('via'); for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? '#ffffff0c' : '#0000001a'; g.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5); } g.fillStyle = '#00000012'; g.fillRect(58, 0, 34, 256); g.fillRect(166, 0, 34, 256); }), 1, 25);
  const via = plano(10.4, 260, asfalto, C, -3.2, 0.0, -90, { roughness: 0.85 }); via.rotation.x = -Math.PI / 2;
  const loseta = repetir(lienzo(256, 256, g => { g.fillStyle = '#eadfca'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { g.fillStyle = ['#efe5d2', '#e6d9c1', '#f3ebdb', '#e2d3b8'][(x * 3 + y * 5 + 8) % 4]; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 64 + 2, 60, 60); } }), 4, 104);
  for (const x of [7, -13.4]) { const v = plano(10, 260, loseta, C, x, 0.16, -90, { roughness: 0.8 }); v.rotation.x = -Math.PI / 2; for (let i = 0; i < 26; i++) caja(0.38, 0.4, 9.9, i % 2 || i > 7 ? '#d9d2c2' : '#ffd23f', C, x > 0 ? 2.0 : -8.4, 0, 20 - i * 10, 0); }
  for (let z = -8; z > -170; z -= 5) suelo(0.18, 2.4, '#fbfbf5', -4.6, 0.015, z); for (let z = 4; z < 20; z += 1.6) suelo(0.22, 0.95, '#ffc928', 1.45, 0.02, z); suelo(0.16, 180, '#fbfbf5', 1.1, 0.012, -80); suelo(0.16, 180, '#fbfbf5', -7.9, 0.012, -80); suelo(6, 0.3, '#fbfbf5', -1.6, 0.017, 3.0); for (let i = 0; i < 9; i++) suelo(0.72, 4.2, '#fbfbf5', -7.2 + i * 1.12, 0.017, 9.6);
  const pare = plano(3.6, 1.25, texto('ALTO', 512, 190, null, '#fbfbf5', 170), C, -1.9, 0.03, 4.1, { transparent: true }); pare.rotation.x = -Math.PI / 2;
  // luces de pista a los lados del carril
  for (let z = -3; z > -60; z -= 3) for (const x of [0.75, -4.2]) { const f = bloque(0.09, 0.05, 0.16, 0.8, luz('#ffe27a', 0.9), C, x, 0.03, z, 10); f.castShadow = false; }

  // edificios con vitrinas, toldos y letreros
  const R = azarSemilla('ciudad'), colores = ['#ef8a68', '#e86f74', '#ffd59b', '#5cc4b0', '#b9a2ea', '#ffa9b4', '#7cc3e6', '#fff0cf', '#f2a24f'], tiendas = ['DUTY FREE', 'HOTEL', 'CAFÉ', 'SOUVENIRS', 'CAMBIO', 'VIAJES', 'TACOS', 'HELADOS'];
  const txt = colores.map((c, i) => [3, 4, 5].map(p => fachada(c, ['#fffaf0', '#fff4e0', '#31406b'][i % 3], p, 4, c + p))), telaT = [['#f0483e', '#fff'], ['#16a58c', '#fff'], ['#2b83e6', '#fff'], ['#ffb02b', '#fff']].map(([a, b]) => lienzo(256, 32, g => { for (let j = 0; j < 12; j++) { g.fillStyle = j % 2 ? a : b; g.fillRect(j * 21.4, 0, 22, 32); } }));
  const muros = txt.map(f => f.map(map => new THREE.MeshStandardMaterial({ map, roughness: 0.8 }))), gris = mat('#a59b8d');
  for (const lado of [-1, 1]) for (let i = 0, z = lado > 0 ? -7 : 6; z > -112; i++) {
    const w = 8 + R() * 2, n = Math.floor(R() * 3), h = 8 + n * 3.2, k = Math.floor(R() * colores.length), x = lado > 0 ? 15.5 : -22, cx = z - w / 2, fx = x - lado * 4, M = muros[k][n];
    const e = new THREE.Mesh(new THREE.BoxGeometry(8, h, w - 0.15), [M, M, gris, gris, M, M]); e.position.set(x, h / 2 + 2.6, cx); e.receiveShadow = true; C.add(e); moviles.push(e);
    caja(8.7, 0.35, w + 0.15, '#fff6e2', C, x, h + 2.62, cx, 0.05); caja(8.4, 0.5, w, colores[(k + 3) % 9], C, x, h + 2.98, cx, 0.05); for (let j = 0; j < 5; j++) caja(0.3, 0.35, 0.5, '#fff6e2', C, fx - lado * 0.1, h + 2.35, z - 1 - j * (w - 2) / 4, 0.03);
    if (i % 3 === 0) { cilindro(1, 1, 1.7, '#c98a5a', C, x + 1, h + 4.3, cx, 14); pieza(new THREE.ConeGeometry(1.15, 0.8, 14), '#8f5a36', C, x + 1, h + 5.5, cx); } else if (i % 3 === 1) { for (let j = 0; j < 2; j++) { bloque(0.7, 0.5, 0.6, 0.5, '#dfe4ec', C, x - lado * 1.5, h + 3.7, cx - 1.5 + j * 2.2, 14); } } else esfera(1.1, '#46c25e', C, x - lado * 2, h + 3.7, cx);
    caja(8, 2.7, w - 0.15, ['#1f7f78', '#a3364d', '#2f4b9c', '#a8622c'][i % 4], C, x, 1.35, cx, 0); caja(0.1, 1.75, w - 1.6, mat('#bfeaff', { roughness: 0.06, metalness: 0.35 }), C, fx - lado * 0.02, 1.35, cx, 0); for (let j = 0; j < 4; j++) caja(0.16, 1.8, 0.12, '#fff6e2', C, fx - lado * 0.04, 1.35, z - 0.85 - j * (w - 1.7) / 3, 0);
    for (let j = 0; j < 3; j++) bloque(0.2, 0.3 + (j % 2) * 0.12, 0.25, 0.8, ['#ffd23f', '#ff6f91', '#5cc4ff'][j], C, fx + lado * 0.15, 0.9, cx - 1.4 + j * 1.4, 10);
    const toldo = plano(w - 0.8, 1.9, telaT[i % 4], C, fx - lado * 0.8, 2.75, cx, { side: THREE.DoubleSide }); toldo.rotation.order = 'YXZ'; toldo.rotation.set(-1.05, -lado * Math.PI / 2, 0); toldo.castShadow = true;
    if (lado > 0 || i % 2) { const m = texto(tiendas[i % tiendas.length], 384, 96, ['#15204f', '#a3172f', '#0e6b5e'][i % 3], '#ffe9a0', 58, '#ffd23f'), s = plano(3.7, 0.92, m, C, fx - lado * 0.14, 3.8, cx, brilla(m, 0.45)); s.rotation.y = -lado * Math.PI / 2; caja(0.12, 1.05, 3.85, '#0d1433', C, fx - lado * 0.06, 3.8, cx, 0); }
    if (R() < 0.75) for (let f = 0; f < 2; f++) { caja(1, 0.12, 3, '#fff6e2', C, fx - lado * 0.5, 6 + f * 3.2, cx, 0); for (let b = 0; b < 7; b++) caja(0.05, 0.75, 0.05, '#2b3152', C, fx - lado * 0.98, 6.4 + f * 3.2, cx - 1.4 + b * 0.46, 0); caja(0.08, 0.08, 3, '#2b3152', C, fx - lado * 0.98, 6.8 + f * 3.2, cx, 0); for (let b = 0; b < 5; b++) esfera(0.24, ['#ff5d7a', '#3fb556', '#ffd23f'][b % 3], C, fx - lado * 0.8, 6.3 + f * 3.2, cx - 1.1 + b * 0.55); }
    z -= w;
  }
  // rascacielos de vidrio
  const vidrioT = lienzo(256, 512, g => { const d = g.createLinearGradient(0, 0, 256, 512); d.addColorStop(0, '#8fd0f5'); d.addColorStop(0.5, '#4f8fcf'); d.addColorStop(1, '#bfe7ff'); g.fillStyle = d; g.fillRect(0, 0, 256, 512); g.fillStyle = '#ffffff55'; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 4, 512); for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 256, 5); const r = azarSemilla('t'); for (let i = 0; i < 30; i++) { g.fillStyle = r() < 0.5 ? '#ffe9a066' : '#ffffff44'; g.fillRect(Math.floor(r() * 8) * 32 + 4, Math.floor(r() * 16) * 32 + 5, 28, 27); } });
  const torre = (x, z, w, h, tono) => { const M = new THREE.MeshStandardMaterial({ map: vidrioT, color: tono, roughness: 0.18, metalness: 0.25, fog: false }); for (const [a, b, y] of [[1, 1, 0], [0.76, 0.28, 1], [0.45, 0.16, 1.28]]) { pieza(new THREE.BoxGeometry(w * a, h * b, w * a), M, C, x, h * y + h * b / 2, z, false).receiveShadow = false; caja(w * a + 0.6, 0.7, w * a + 0.6, '#fff3d0', C, x, h * (y + b), z, 0).castShadow = false; } cilindro(0.12, 0.25, h * 0.2, '#ffffff', C, x, h * 1.54, z, 6); };
  torre(-34, -82, 15, 40, '#ffffff'); torre(-25, -118, 12, 44, '#ffd9c2'); torre(22, -118, 13, 42, '#d5f5ea'); torre(34, -92, 14, 40, '#ffffff'); torre(-52, -72, 14, 32, '#ffe6b8'); torre(-62, -104, 15, 44, '#dcd6ff');

  // al fondo: arco de la ciudad, bahía y montañas
  const mar = plano(500, 60, lienzo(8, 128, g => { const d = g.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, '#6fd6ee'); d.addColorStop(1, '#19a6cf'); g.fillStyle = d; g.fillRect(0, 0, 8, 128); }), C, 0, 0.1, -160, { fog: false, roughness: 0.25 }); mar.rotation.x = -Math.PI / 2;
  const cono = new THREE.ConeGeometry(1, 1, 7, 3); { const p = cono.attributes.position, r = azarSemilla('monte'); for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 0.45) { const k = 0.85 + ((p.getX(i) * 7.3 + p.getZ(i) * 3.1 + p.getY(i) * 5) % 1) * 0.25; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } r(); cono.computeVertexNormals(); }
  for (const [x, z, a, h, c] of [[-70, -205, 46, 44, '#8fb6d9'], [-22, -210, 44, 34, '#9cc2e0'], [26, -212, 50, 46, '#8bb3d8'], [80, -205, 50, 38, '#9cc2e0'], [-46, -188, 30, 15, '#6fae9a'], [6, -190, 34, 10, '#79b893'], [52, -188, 32, 16, '#6aa98f']]) { const m = pieza(cono, new THREE.MeshStandardMaterial({ color: c, flatShading: true, fog: false, roughness: 0.95 }), C, x, h / 2 - 1, z, false); m.scale.set(a, h, a * 0.6); m.rotation.y = x; m.receiveShadow = false; if (h > 40) { const n = pieza(cono, mat('#ffffff', { flatShading: true, fog: false }), C, x, h - 1 - h * 0.115, z, false); n.scale.set(a * 0.24, h * 0.24, a * 0.6 * 0.24); n.rotation.y = x; n.receiveShadow = false; } }
  const T = new THREE.Group(); T.position.set(-3.2, 0, -108); T.scale.setScalar(0.72); C.add(T); for (const l of [-1, 1]) { caja(4.6, 17, 5, '#fff3dc', T, l * 9.4, 8.5, 0, 0.3); caja(5.6, 1, 6, '#ffcf6a', T, l * 9.4, 0.5, 0, 0.1); caja(5.4, 0.9, 5.8, '#ffcf6a', T, l * 9.4, 13.4, 0, 0.1); for (const a of [-1.4, 1.4]) cilindro(0.45, 0.5, 12, '#ffffff', T, l * 9.4 + a, 7, 2.9, 12); }
  caja(25, 5.6, 5.4, '#fff3dc', T, 0, 17.6, 0, 0.3); caja(26.4, 0.9, 6.4, '#ffcf6a', T, 0, 20.7, 0, 0.1); const nomT = texto(config.ciudad, 1024, 170, AZUL, '#ffe07a', 132); plano(22, 3.7, nomT, T, 0, 17.6, 2.8, { fog: false, ...brilla(nomT, 0.5) }); esfera(2.2, mat('#ffc02e', { roughness: 0.2, metalness: 0.5 }), T, 0, 23, 0);
  for (let i = 0; i < 9; i++) { const a = Math.PI * i / 8, r = pieza(new THREE.ConeGeometry(0.4, 2.2, 6), ORO, T, Math.cos(a) * 3.4, 23 + Math.sin(a) * 3.4, 0, false); r.rotation.z = a - Math.PI / 2; }

  // palmeras, árboles, faroles, banderolas y flores
  const banderola = lienzo(128, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#ffd34d'; g.fillRect(0, 20, 128, 10); g.fillRect(0, 226, 128, 10); g.translate(64, 128); g.rotate(-0.5); g.fillStyle = '#10204f'; g.beginPath(); g.ellipse(0, 0, 9, 46, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-50, 16); g.lineTo(0, -16); g.lineTo(50, 16); g.lineTo(0, 4); g.fill(); g.beginPath(); g.moveTo(-20, 46); g.lineTo(0, 30); g.lineTo(20, 46); g.fill(); }), colB = ['#2f7de0', '#ff5a5a', '#1fb598', '#ffb02b'];
  const copas = ['#35b24c', '#4cc65e', '#2a9d44'];
  for (const lado of [-1, 1]) for (let i = 0, z = lado > 0 ? -5 : 2; z > -100; i++, z -= 9) {
    const x = lado > 0 ? 3.6 : -10; tubo([[x, 0, z], [x, 5.4, z], [x, 6.9, z], [x - lado * 0.5, 7.5, z], [x - lado * 1.4, 7.4, z]], 0.085, '#232a4d', C, 16, 7); cilindro(0.2, 0.28, 0.6, '#232a4d', C, x, 0.4, z, 10); bloque(0.32, 0.17, 0.3, 0.8, '#232a4d', C, x - lado * 1.5, 7.25, z, 12); const b2 = esfera(0.22, luz('#fff2c0', 0.9), C, x - lado * 1.5, 7.08, z); b2.castShadow = false;
    const b = plano(1.05, 2.1, banderola, C, x + lado * 0.68, 5.3, z + 0.03, { color: colB[i % 4], side: THREE.DoubleSide }); if (i < 6) { moviles.push(b); animados.push((dt, t) => { b.rotation.y = Math.sin(t * 1.3 + i) * 0.16; }); }
    const az = z - 4.5, ax = x + lado * 1.5; if (i % 2 === 0) palmera(C, ax, az, 5.6 + (i % 3) * 0.6, i * 1.3 + lado); else { cilindro(0.18, 0.28, 2.6, '#8a5530', C, ax, 1.3, az, 9); for (let j = 0; j < 6; j++) esfera(j ? 1.05 : 1.35, copas[j % 3], C, ax + [0, 0.9, -0.85, 0.2, -0.3, 0.4][j], 3.7 + [0.9, 0, 0.15, 0.2, 1.4, 1.5][j], az + [0, 0.45, -0.2, -0.95, 0.5, -0.3][j]); }
    bloque(0.62, 0.34, 0.62, 0.5, i % 2 ? '#ffffff' : '#ff8d5c', C, x + lado * 0.25, 0.45, z + 2.2, 16); bloque(0.5, 0.2, 0.5, 0.9, '#3aa84c', C, x + lado * 0.25, 0.85, z + 2.2, 12); for (let j = 0; j < 6; j++) esfera(0.13, ['#ffd23f', '#ff5d8f', '#ffffff'][j % 3], C, x + lado * 0.25 + Math.cos(j * 1.05) * 0.34, 1.02, z + 2.2 + Math.sin(j * 1.05) * 0.34);
  }
  // guirnaldas de banderines que cruzan la avenida
  const tri = geo('banderin', () => { const s = new THREE.Shape(); s.moveTo(-0.34, 0); s.lineTo(0.34, 0); s.lineTo(0, -0.8); return new THREE.ShapeGeometry(s); });
  for (const z of [-22, -34, -46]) { const y = 8.6; tubo([[-14, y, z], [-3, y - 1.5, z], [8, y, z]], 0.035, '#ffffff', C, 20, 4).castShadow = false; for (let i = 1; i < 20; i++) { const u = i / 20 * 2 - 1, p = pieza(tri, mat(['#ff5a5a', '#ffd23f', '#2fb58c', '#2f9be6', '#ff86b9'][i % 5], { side: THREE.DoubleSide }), C, -3 + u * 11, y - 1.5 * (1 - u * u), z, false); p.rotation.z = u * 0.26; } }

  /* ---------- puesto de Migraciones ---------- */
  const K = new THREE.Group(); K.position.set(8.1, 0.16, -1.8); C.add(K); caja(7.2, 0.35, 7.8, '#fff3dc', K, 0, 0.12, 0, 0.05);
  for (const [x, z] of [[-3.1, 3.3], [3.1, 3.3], [-3.1, -3.3]]) { cilindro(0.3, 0.34, 6.4, '#ffffff', K, x, 3.4, z, 18); cilindro(0.35, 0.35, 0.9, AZUL, K, x, 1.0, z, 18); cilindro(0.36, 0.36, 0.1, ORO, K, x, 1.5, z, 18); caja(0.95, 0.3, 0.95, '#ffcf6a', K, x, 6.5, z, 0.05); }
  caja(0.3, 6.2, 6.4, '#ffe9c4', K, 3.1, 3.3, 0, 0); caja(6.2, 6.2, 0.3, '#fff0d2', K, 0.2, 3.3, -3.1, 0);
  // lado que da a la pista: ventanilla con vidrio, toldo y relojes del mundo
  caja(0.22, 1.5, 6.2, '#2d438f', K, -3.1, 1.0, 0, 0.04); caja(0.4, 0.12, 6.3, '#ffcf6a', K, -3.15, 1.8, 0, 0.03); for (const z of [-1.1, 1.1]) caja(0.12, 2.7, 0.12, '#ffffff', K, -3.1, 3.2, z, 0.02); const vd = plano(6.2, 2.7, null, K, -3.1, 3.2, 0, { color: '#cdeeff', transparent: true, opacity: 0.2, roughness: 0.03, depthWrite: false }); vd.rotation.y = -Math.PI / 2;
  const tl = plano(6.6, 1.5, telaT[0], K, -3.75, 5.05, 0, { side: THREE.DoubleSide }); tl.rotation.order = 'YXZ'; tl.rotation.set(-0.95, -Math.PI / 2, 0); tl.castShadow = true;
  const mapaM = lienzo(512, 256, g => { g.fillStyle = '#2e9fd6'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#6fd07a'; const r = azarSemilla('mundo'); for (const [x, y, a, b] of [[110, 80, 62, 42], [150, 175, 34, 56], [270, 78, 40, 30], [285, 150, 40, 52], [380, 80, 74, 44], [430, 185, 32, 22]]) for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * a, y + (r() - 0.5) * b, a * 0.42, b * 0.42, r() * 3, 0, 7); g.fill(); } g.strokeStyle = '#ffffff44'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); } g.setLineDash([9, 8]); g.strokeStyle = '#ff4d4d'; g.lineWidth = 5; g.beginPath(); g.moveTo(140, 170); g.quadraticCurveTo(250, 20, 390, 90); g.stroke(); });
  caja(4.4, 2.3, 0.12, '#8a5530', K, 0.4, 3.9, -2.9, 0.04); plano(4.2, 2.1, mapaM, K, 0.4, 3.9, -2.83); caja(4.6, 1.2, 0.9, '#2d438f', K, 0.4, 0.9, -2.3, 0.05); for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - (i % 2); j++) caja(0.5, 0.07, 0.36, ['#8c1d2f', AZUL, '#1f7f5a'][(i + j) % 3], K, -1.2 + i * 0.95, 1.55 + j * 0.075, -2.3, 0);
  // techo con el letrero
  caja(8.0, 1.9, 8.5, AZUL, K, 0, 7.55, 0, 0.22); caja(8.3, 0.24, 8.8, ORO, K, 0, 8.6, 0, 0.06); caja(8.12, 0.16, 8.62, luz('#5fe9ff', 1.1), K, 0, 6.62, 0, 0.03);
  const nM = texto('MIGRACIONES', 1024, 210, null, '#ffffff', 168), relieve = { transparent: true, ...brilla(nM, 0.55) }; plano(7.3, 1.5, nM, K, 0, 7.6, 4.27, relieve); const lat = plano(7.8, 1.6, nM, K, -4.02, 7.6, 0, relieve); lat.rotation.y = -Math.PI / 2;
  const globoT = new THREE.Group(); globoT.position.set(-2.4, 9.9, 2.4); K.add(globoT); moviles.push(globoT); cilindro(0.3, 0.45, 0.5, ORO, K, -2.4, 8.85, 2.4, 16); const mundo = pieza(new THREE.SphereGeometry(0.95, 26, 18), new THREE.MeshStandardMaterial({ map: mapaM, roughness: 0.3 }), globoT); aro(1.15, 0.05, ORO, globoT, 0, 0, 0).rotation.y = 0.5; animados.push(dt => { mundo.rotation.y += dt * 0.5; });
  const sirenas = [[-3.3, 3.7], [3.3, 3.7]].map(([x, z], i) => { const s = esfera(0.34, new THREE.MeshStandardMaterial({ color: i ? '#3a7bff' : '#ff4a4a', emissive: i ? '#2a66ff' : '#ff2222', emissiveIntensity: 0.4, roughness: 0.15 }), K, x, 8.95, z); moviles.push(s); return s; }); let alarma = 0; animados.push((dt, t) => { alarma = Math.max(0, alarma - dt); sirenas.forEach((s, i) => { s.material.emissiveIntensity = alarma > 0 ? (Math.sin(t * 16 + i * Math.PI) > 0 ? 2.4 : 0.1) : 0.45 + Math.sin(t * 4 + i * 3) * 0.3; }); });

  // tarima, alfombra y mostrador del oficial
  caja(4.4, 0.3, 4.0, '#fff3dc', C, 4.5, 0.12, 3.7, 0.04); caja(4.1, 0.08, 3.6, ROJO, C, 4.5, 0.28, 3.6, 0.02); suelo(7, 16, ROJO, 8.6, 0.2, 13.6); suelo(0.16, 16, '#ffcf6a', 5.3, 0.21, 13.6);
  const D = new THREE.Group(); D.position.set(3.65, 0.32, 5.0); C.add(D); caja(3.1, 1.12, 0.7, AZUL, D, 0, 0.56, 0, 0.12); caja(3.3, 0.13, 0.95, '#8a4f2a', D, 0, 1.16, 0, 0.05); caja(3.34, 0.05, 0.98, ORO, D, 0, 1.08, 0, 0); caja(3.15, 0.1, 0.74, ORO, D, 0, 0.06, 0, 0.02);
  const nD = texto('MIGRACIONES', 768, 150, '#10194a', '#ffe07a', 112, '#ffcf6a'); plano(2.5, 0.5, nD, D, -0.22, 0.62, 0.36, brilla(nD, 0.6)); for (const l of [-1, 1]) caja(0.05, 0.9, 0.05, luz('#5fe9ff', 1), D, l * 1.48, 0.56, 0.35, 0.01);
  // cosas encima: computadora, sello, pasaportes, campanita, taza y globo terráqueo
  const M = new THREE.Group(); M.position.set(1.2, 1.5, -1.95); M.rotation.y = -0.3; K.add(M); caja(0.72, 0.5, 0.06, '#23283d', M, 0, 0.42, 0, 0.04); caja(0.08, 0.2, 0.06, '#c7cedb', M, 0, 0.1, 0, 0.01); caja(0.34, 0.03, 0.22, '#c7cedb', M, 0, 0.01, 0, 0.01); caja(0.2, 0.13, 0.02, luz('#5fe9ff', 0.5), M, 0, 0.44, 0.035, 0);
  for (let i = 0; i < 5; i++) { const p = caja(0.36, 0.05, 0.48, ['#8c1d2f', '#1f7f5a', '#2f5fc0'][i % 3], D, 0.42, 1.25 + i * 0.05, 0.05, 0.02); p.rotation.y = (i % 2 ? 0.2 : -0.12) + i * 0.05; } const cp = pieza(new THREE.SphereGeometry(0.12, 16, 8, 0, 7, 0, Math.PI / 2), ORO, D, -1.3, 1.24, 0.2); cp.castShadow = false; esfera(0.03, ORO, D, -1.3, 1.37, 0.2); caja(0.6, 0.03, 0.42, '#1c1e27', D, -0.62, 1.24, 0.1, 0.01); caja(0.52, 0.035, 0.34, '#d5283a', D, -0.62, 1.245, 0.1, 0);
  for (let i = 0; i < 4; i++) { const x = 5.6, z = 7.0 + i * 2.0; cilindro(0.08, 0.08, 1.3, ORO, C, x, 0.85, z, 14); cilindro(0.3, 0.34, 0.12, ORO, C, x, 0.24, z, 18); esfera(0.14, ORO, C, x, 1.56, z); if (i < 3) tubo([[x, 1.34, z], [x, 0.8, z + 1], [x, 1.34, z + 2]], 0.07, '#8c1226', C, 14, 7); }
  // sello de la ciudad en el suelo
  const med = lienzo(512, 512, g => { const aroD = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill(); }; aroD(254, '#ffcf6a'); aroD(244, AZUL); aroD(178, '#ffcf6a'); aroD(170, '#fffaf0'); g.save(); g.translate(256, 256); g.rotate(0.7); g.fillStyle = '#d5283a'; g.beginPath(); g.ellipse(0, 0, 20, 118, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-132, 42); g.lineTo(0, -48); g.lineTo(132, 42); g.lineTo(0, 12); g.fill(); g.beginPath(); g.moveTo(-50, 122); g.lineTo(0, 78); g.lineTo(50, 122); g.fill(); g.restore(); g.fillStyle = '#ffe07a'; g.font = `42px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = `MIGRACIONES · ${config.ciudad} · `.toUpperCase(), s = t.repeat(Math.max(1, Math.round(32 / t.length))); [...s].forEach((c, i) => { g.save(); g.translate(256, 256); g.rotate(i / s.length * Math.PI * 2); g.fillText(c, 0, -211); g.restore(); }); });
  const suelo2 = plano(6.4, 6.4, med, C, -2.6, 0.035, 15.2, { transparent: true }); suelo2.rotation.x = -Math.PI / 2;

  // pórtico con letrero LED que cambia según lo que pasa
  const G = new THREE.Group(); G.position.set(0, 0, -15); C.add(G); for (const x of [-8.7, 3.0]) { caja(0.45, 11.4, 0.45, '#2d3866', G, x, 5.7, 0, 0.05); caja(0.8, 0.6, 0.8, '#ffcf6a', G, x, 0.3, 0, 0.05); } for (const y of [10.9, 9.2]) caja(11.8, 0.2, 0.2, '#2d3866', G, -3.05, y, -0.12, 0.02); for (let i = 0; i < 12; i++) { const b = caja(0.1, 1.9, 0.1, '#2d3866', G, -8.3 + i * 0.96, 10.05, -0.12, 0); b.rotation.z = i % 2 ? 0.5 : -0.5; }
  caja(7.3, 2.3, 0.35, '#0b1030', G, -0.75, 9.0, 0.25, 0.1); for (const x of [-3.6, 2.1]) caja(0.12, 1.2, 0.12, '#ffcf6a', G, x, 10.6, 0.1, 0); const ct = document.createElement('canvas'); ct.width = 768; ct.height = 208; const tL = new THREE.CanvasTexture(ct); tL.colorSpace = THREE.SRGBColorSpace; const led = pieza(new THREE.PlaneGeometry(6.95, 1.95), new THREE.MeshBasicMaterial({ map: tL, toneMapped: false, fog: false }), G, -0.75, 9.0, 0.44, false); led.receiveShadow = false; moviles.push(led);
  function letrero(frase = 'MIGRACIONES', color = '#ffd23f') { const g = ct.getContext('2d'); g.fillStyle = '#080c22'; g.fillRect(0, 0, 768, 208); g.fillStyle = color; g.font = `128px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color; g.shadowBlur = 26; g.fillText(frase, 384, 110, 720); g.shadowBlur = 0; g.fillStyle = '#080c2266'; for (let i = 0; i < 768; i += 8) g.fillRect(i, 0, 2, 208); for (let i = 0; i < 208; i += 8) g.fillRect(0, i, 768, 2); tL.needsUpdate = true; }
  // semáforo junto a la barrera
  const Sm = new THREE.Group(); Sm.position.set(2.32, 0.16, -3.4); Sm.scale.setScalar(1.25); C.add(Sm); cilindro(0.07, 0.09, 3.4, '#232a4d', Sm, 0, 1.7, 0, 12); caja(0.5, 1.12, 0.36, '#15193a', Sm, 0, 3.8, 0.05, 0.1); const focos = [['#ff3b3b', 4.05], ['#3dff7d', 3.55]].map(([c, y]) => { const f = pieza(geo('foco', () => new THREE.SphereGeometry(0.18, 18, 12)), new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.16), emissive: c, emissiveIntensity: 0.1, roughness: 0.3 }), Sm, 0, y, 0.2, false); f.scale.z = 0.5; moviles.push(f); const v = aro(0.2, 0.03, '#15193a', Sm, 0, y, 0.25, Math.PI); v.scale.z = 3; return f; });
  // barrera
  const B = new THREE.Group(); B.position.set(1.75, 1.35, 5.5); C.add(B); bloque(0.32, 0.85, 0.3, 0.5, AZUL, C, 1.75, 0.8, 5.5, 18); bloque(0.36, 0.14, 0.34, 0.6, ORO, C, 1.75, 1.7, 5.5, 18); cilindro(0.2, 0.2, 0.3, CROMO, C, 1.75, 1.35, 5.72, 18).rotation.x = Math.PI / 2;
  const brazo = new THREE.Group(); B.add(brazo); for (let i = 0; i < 9; i++) { const c = capsula(0.17, 0.53, i % 2 ? '#ffffff' : '#ef2f3c', brazo, -0.5 - i * 0.85, 0, 0.32); c.rotation.z = Math.PI / 2; } for (let i = 0; i < 8; i++) cilindro(0.178, 0.178, 0.12, i % 2 ? '#ef2f3c' : '#ffffff', brazo, -0.92 - i * 0.85, 0, 0.32, 12).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) esfera(0.11, luz('#ff5a3a', 1.1), brazo, -1 - i * 2, 0.22, 0.32); bloque(0.42, 0.42, 0.05, 0.95, '#ef2f3c', brazo, -3.6, 0, 0.5, 24); bloque(0.3, 0.075, 0.06, 0.5, '#ffffff', brazo, -3.6, 0, 0.52, 12);
  moviles.push(B); const barrera = { abierta: 0, mover: 0 }; animados.push(dt => { barrera.mover += (barrera.abierta - barrera.mover) * (1 - Math.exp(-dt * 6)); brazo.rotation.z = -barrera.mover * 1.62; focos[0].material.emissiveIntensity = barrera.mover > 0.3 ? 0.06 : 1.5; focos[1].material.emissiveIntensity = barrera.mover > 0.3 ? 1.6 : 0.06; });
  const hid = new THREE.Group(); hid.position.set(2.9, 0.16, -11); C.add(hid); cilindro(0.2, 0.24, 0.9, '#ff4a3d', hid, 0, 0.45, 0); esfera(0.22, '#ff4a3d', hid, 0, 0.95, 0); caja(0.7, 0.18, 0.18, '#ffd23f', hid, 0, 0.62, 0);

  /* ---------- cosas que se mueven ---------- */
  const nube = mat('#ffffff', { fog: false, emissive: '#cfe6ff', emissiveIntensity: 0.35, roughness: 1 });
  for (let i = 0; i < 7; i++) { const n = new THREE.Group(); n.position.set(-80 + i * 25, 34 + (i * 13) % 30, -150); C.add(n); moviles.push(n); for (let j = 0; j < 7; j++) { const s = pieza(geo('nube', () => new THREE.SphereGeometry(1, 12, 9)), nube, n, j * 2.9 - 8.6, Math.sin(j / 6 * Math.PI) * 2.6, (j % 2) * 1.5, false), q = 2.6 + Math.sin(j / 6 * Math.PI) * 2.6; s.scale.set(q * 1.15, q * 0.78, q); s.receiveShadow = false; } fusionar(n); animados.push(dt => { n.position.x += dt * 1.1; if (n.position.x > 95) n.position.x = -95; }); }
  const avion = new THREE.Group(); C.add(avion); moviles.push(avion); { const f = capsula(0.85, 7, '#ffffff', avion, 0, 0, 0); f.rotation.z = Math.PI / 2; bloque(3.6, 0.1, 0.86, 0.9, '#ff5a5a', avion, 0, -0.22, 0, 18); for (let i = 0; i < 9; i++) esfera(0.12, '#2b4a8f', avion, -2.6 + i * 0.6, 0.24, 0.8); caja(0.5, 0.35, 1.2, '#2b4a8f', avion, 3.75, 0.35, 0, 0.1); const al = geo('ala', () => { const s = new THREE.Shape(); s.moveTo(1.1, 0); s.lineTo(-0.6, 0); s.lineTo(-2.2, 5.2); s.lineTo(-1.4, 5.2); return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); }); for (const l of [-1, 1]) { const a = pieza(al, '#dfe8f5', avion, 0.2, -0.25, 0, false); a.rotation.x = l * Math.PI / 2; const c = pieza(al, '#ff5a5a', avion, -3.4, 0.2, 0, false); c.rotation.x = l * Math.PI / 2; c.scale.set(0.5, 0.36, 1); const m = capsula(0.36, 0.7, '#ff5a5a', avion, 0.1, -0.75, l * 1.9); m.rotation.z = Math.PI / 2; } const t = pieza(al, '#ff5a5a', avion, -3.3, 0.5, 0, false); t.scale.set(0.75, 0.42, 1); fusionar(avion); }
  animados.push((dt, t) => { const k = (t % 26) / 13; avion.visible = k < 1; avion.position.set(-52 + k * 104, 13 + k * k * 15, -62); avion.rotation.set(0.12, 0.12, 0.08 + k * 0.16); });
  const globo = new THREE.Group(); C.add(globo); moviles.push(globo); const gajos = ['#ff4b4b', '#ffb02b', '#ffe14d', '#3ecf6b', '#3a9bff', '#a45cf0']; for (let i = 0; i < 12; i++) pieza(geo('gajo' + i, () => new THREE.SphereGeometry(3, 5, 18, i * Math.PI / 6, Math.PI / 6)), gajos[i % 6], globo, 0, 0, 0, false).scale.y = 1.15; bloque(0.6, 0.42, 0.6, 0.5, '#a2662f', globo, 0, -4.9, 0, 14); for (const x of [-0.45, 0.45]) caja(0.05, 1.6, 0.05, '#5a3a20', globo, x, -3.9, 0, 0); fusionar(globo); animados.push((dt, t) => { globo.position.set(-22 + ((t * 0.55) % 60), 27 + Math.sin(t * 0.4) * 2, -62); globo.rotation.y = t * 0.15; });
  // turistas que pasean con su maleta de ruedas
  for (let i = 0; i < 7; i++) {
    const p = crearMuneco('peaton' + i, { piernas: true }), lado = i % 3 ? 1 : -1, x = lado > 0 ? 6.6 + (i % 3) * 0.9 : -12, dir = i % 2 ? 1 : -1, v = 1.2 + (i % 4) * 0.25; if (i % 2) { const m = new THREE.Group(); m.position.set(0.95, -0.55, -0.5); p.add(m); bloque(0.24, 0.42, 0.17, 0.5, ['#ff5a5a', '#2f9be6', '#2fb58c'][i % 3], m, 0, 0, 0, 14); aro(0.13, 0.025, '#2b3152', m, 0, 0.62, 0); fusionar(m); }
    p.position.set(x, 1.13, -12 - i * 8); p.rotation.y = dir > 0 ? 0 : Math.PI; C.add(p); moviles.push(p); sombraSuelo(p, 1.7, 1.4, -0.95); p.traverse(o => { o.castShadow = false; });
    animados.push((dt, t) => { if (fiestaV.pulso !== null) { p.rotation.y += (0.1 - p.rotation.y) * Math.min(1, dt * 5); p.userData.expresion('risa'); return bailar(p.userData, fiestaV.pulso, dt, 0, i % 2); } p.userData.expresion('feliz'); descansar(p.userData, dt); p.rotation.y = dir > 0 ? 0 : Math.PI; p.position.z += dir * v * dt; if (p.position.z > -9) p.position.z = -78; if (p.position.z < -78) p.position.z = -9; const s = Math.sin(t * 6 + i) * 0.55, u = p.userData; u.piernas[0].rotation.x = u.brazos[1].rotation.x = s; u.piernas[1].rotation.x = u.brazos[0].rotation.x = -s; u.torso.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.05; });
  }
  fusionar(brazo); fusionar(C, moviles); letrero();
  const infierno = degradado([[0, '#2a0606'], [0.4, '#8c1d0e'], [0.55, '#ff7a2a'], [1, '#ffc27a']]), fiesta = degradado([[0, '#3a1d9c'], [0.3, '#b53ad1'], [0.52, '#ff8fb0'], [1, '#ffe3a8']]);
  return { barrera, letrero, fiesta: fiestaV, alarma(s) { alarma = s; }, cielo(tipo) { escena.background = { rojo: infierno, fiesta }[tipo] || cielo; escena.fog.color.set({ rojo: '#e06a30', fiesta: '#ffb0c8' }[tipo] || '#d9ecf7'); }, actualizar: (dt, t) => animados.forEach(f => f(dt, t)) };
}
