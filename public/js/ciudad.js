import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { caja, cilindro, esfera, pieza, mat, lienzo, crearMuneco, azarSemilla } from './personajes.js';

const texto = (t, w, h, fondo, color, tam) => lienzo(w, h, g => {
  if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, w, h); }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${tam}px "Arial Black", Arial, sans-serif`;
  g.fillText(t, w / 2, h / 2 + tam * 0.05, w * 0.94);
});
const plano = (w, h, map, padre, x, y, z, extra = {}) => pieza(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...extra }), padre, x, y, z, false);

function fachada(color, marco, pisos, columnas, semilla) {
  return lienzo(64 * columnas, 80 * pisos, (g, w, h) => {
    const r = azarSemilla(semilla);
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    for (let y = 0; y < pisos; y++) for (let x = 0; x < columnas; x++) {
      const a = x * 64 + 13, b = y * 80 + 14;
      g.fillStyle = marco; g.fillRect(a - 5, b - 5, 48, 60); g.fillRect(a - 8, b + 53, 54, 7);
      g.fillStyle = ['#8fc3dc', '#a9d7ea', '#6fa9c6', '#ffe7a0'][Math.floor(r() * 3.3)]; g.fillRect(a, b, 38, 50);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(a, b + 30); g.lineTo(a + 26, b); g.lineTo(a + 38, b); g.lineTo(a, b + 44); g.fill();
      g.fillStyle = marco; g.fillRect(a + 17, b, 4, 50); g.fillRect(a, b + 23, 38, 4);
    }
  });
}
const rayas = lienzo(256, 256, g => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { g.fillStyle = '#4b86a8'; g.fillRect(i * 32 + 7, 0, 17, 256); } });
rayas.wrapS = rayas.wrapT = THREE.RepeatWrapping;

export function crearCiudad(escena, config) {
  const animados = [], moviles = [], C = new THREE.Group(); escena.add(C);
  const cielo = escena.background = lienzo(8, 512, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#1668dd'); d.addColorStop(0.45, '#4aa3f5'); d.addColorStop(0.62, '#bfe5ff'); d.addColorStop(1, '#e6f5ff'); g.fillStyle = d; g.fillRect(0, 0, w, h); });
  escena.fog = new THREE.Fog('#cfe9fb', 70, 210);

  const suelo = (w, d, color, x, y, z) => { const m = pieza(new THREE.BoxGeometry(w, 0.3, d), color, C, x, y - 0.15, z, false); return m; };
  suelo(300, 300, '#d9d4c6', 0, -0.06, -80);
  suelo(10.4, 260, '#3b3d45', -3.2, 0.0, -90);
  // veredas con losetas
  const loseta = lienzo(128, 128, g => { g.fillStyle = '#e6e1d4'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#cbc5b6'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 128); g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); });
  loseta.wrapS = loseta.wrapT = THREE.RepeatWrapping; loseta.repeat.set(5, 130);
  for (const x of [7, -13.4]) { const v = pieza(new THREE.PlaneGeometry(10, 260), new THREE.MeshStandardMaterial({ map: loseta, roughness: 0.9 }), C, x, 0.16, -90, false); v.rotation.x = -Math.PI / 2; caja(0.35, 0.36, 260, '#bdb8ab', C, x > 0 ? 2.0 : -8.4, 0.0, -90, 0); }
  // líneas de la pista
  for (let z = -8; z > -170; z -= 5) suelo(0.18, 2.4, '#f4f4f0', -4.6, 0.015, z);
  for (let z = 4; z < 20; z += 1.6) suelo(0.22, 0.95, '#f6c52e', 1.45, 0.02, z);
  suelo(0.16, 180, '#f4f4f0', 1.1, 0.012, -80); suelo(0.16, 180, '#f4f4f0', -7.9, 0.012, -80);
  suelo(6, 0.3, '#f4f4f0', -1.6, 0.017, 3.0);
  for (let i = 0; i < 9; i++) suelo(0.72, 4.2, '#f7f7f2', -7.2 + i * 1.12, 0.017, 9.6);
  const alto = plano(3.3, 1.25, texto('STOP', 512, 190, null, '#f7f7f2', 170), C, -1.9, 0.03, 4.1, { transparent: true }); alto.rotation.x = -Math.PI / 2;

  // edificios
  const R = azarSemilla('ciudad'), colores = ['#d96f4f', '#a9543f', '#e9c39b', '#4fa892', '#b69ad0', '#dfa0a6', '#7fb6c9', '#efe0bd', '#c65b45'];
  const tiendas = ['PIZZA', 'JUGUETES', 'CAFÉ', 'HELADOS', 'LIBROS', 'FLORES', 'PAN', 'MODA'];
  const txt = colores.map((c, i) => [3, 4, 5].map(p => fachada(c, ['#fff6e2', '#efe9dc', '#27303f'][i % 3], p, 4, c + p)));
  for (const lado of [-1, 1]) for (let i = 0, z = lado > 0 ? -7 : 6; z > -120; i++) {
    const w = 8 + R() * 2, n = Math.floor(R() * 3), h = 8 + n * 3.2, k = Math.floor(R() * colores.length), x = lado > 0 ? 15.5 : -22;
    const e = new THREE.Mesh(new THREE.BoxGeometry(8, h, w - 0.15), [0, 1, 2, 3, 4, 5].map(f => f === 2 || f === 3 ? mat('#8d857a') : new THREE.MeshStandardMaterial({ map: txt[k][n], roughness: 0.85 })));
    e.position.set(x, h / 2 + 2.6, z - w / 2); e.receiveShadow = true; C.add(e);
    caja(8.5, 0.5, w + 0.1, '#f1e6cc', C, x, h + 2.7, z - w / 2, 0.05);
    // planta baja: vitrina y toldo
    const fx = x - lado * 4, cx = z - w / 2;
    caja(8, 2.7, w - 0.15, ['#2d6d68', '#7a2f3c', '#2a3d6e', '#8a5a2c'][i % 4], C, x, 1.35, cx, 0);
    caja(0.1, 1.7, w - 1.6, mat('#9fdcf2', { roughness: 0.15 }), C, fx - lado * 0.02, 1.35, cx, 0);
    const [c1, c2] = [['#e8433c', '#fff'], ['#2f8f7a', '#fff'], ['#2f7fd0', '#fff'], ['#f2a62b', '#fff']][i % 4], t = lienzo(256, 32, g => { for (let j = 0; j < 12; j++) { g.fillStyle = j % 2 ? c1 : c2; g.fillRect(j * 21.4, 0, 22, 32); } });
    const toldo = plano(w - 0.8, 1.9, t, C, fx - lado * 0.8, 2.75, cx, { side: THREE.DoubleSide }); toldo.rotation.order = 'YXZ'; toldo.rotation.set(-1.05, -lado * Math.PI / 2, 0); toldo.castShadow = true;
    if (lado > 0 || i % 2) { const s = plano(3, 0.75, texto(tiendas[i % tiendas.length], 256, 64, '#1e2a3c', '#fff6d8', 40), C, fx - lado * 0.12, 3.75, cx); s.rotation.y = -lado * Math.PI / 2; }
    if (R() < 0.7) for (let f = 0; f < 2; f++) { caja(1, 0.08, 3, '#23262e', C, fx - lado * 0.5, 6 + f * 3.2, cx, 0); for (let b = 0; b < 7; b++) caja(0.05, 0.8, 0.05, '#23262e', C, fx - lado * 0.98, 6.4 + f * 3.2, cx - 1.4 + b * 0.46, 0); caja(0.06, 0.06, 3, '#23262e', C, fx - lado * 0.98, 6.8 + f * 3.2, cx, 0); }
    z -= w;
  }
  // rascacielos
  const torre = (x, z, w, h, celeste) => {
    const m = rayas.clone(); m.repeat.set(w / 9, 1); m.needsUpdate = true;
    const cel = celeste && fachada('#bcdcec', '#dcf0f8', 9, 4, 'cel' + x);
    const M = new THREE.MeshStandardMaterial({ map: cel || m, roughness: 0.7, fog: false });
    const b = pieza(new THREE.BoxGeometry(w, h, w), M, C, x, h / 2, z, false); b.receiveShadow = false;
    if (!celeste) { caja(w + 1, 1, w + 1, '#d8b45c', C, x, h, z, 0); const s = pieza(new THREE.BoxGeometry(w * 0.72, h * 0.32, w * 0.72), M, C, x, h * 1.16, z, false); s.receiveShadow = false; caja(w * 0.78, 1, w * 0.78, '#d8b45c', C, x, h * 1.32, z, 0); }
  };
  torre(-34, -82, 17, 46); torre(-24, -112, 13, 52); torre(20, -112, 15, 50); torre(-50, -70, 14, 34, true); torre(9, -135, 10, 36, true); torre(34, -96, 15, 44, true); torre(-12, -150, 10, 30, true); torre(-62, -100, 16, 50);
  // torre del reloj al fondo
  const T = new THREE.Group(); T.position.set(-6, 0, -124); C.add(T);
  caja(26, 15, 8, '#fbf3df', T, 0, 7.5, 0, 0); caja(27, 0.8, 9, '#e2bf62', T, 0, 15.2, 0, 0); caja(8.4, 17, 7, '#fff8e6', T, 0, 23, 0, 0); caja(9.4, 0.8, 8, '#e2bf62', T, 0, 31.6, 0, 0);
  for (let i = 0; i < 9; i++) cilindro(0.55, 0.6, 12, '#fffdf4', T, -11 + i * 2.75, 6, 4.4, 10);
  const cup = pieza(new THREE.SphereGeometry(3.7, 26, 14, 0, 7, 0, Math.PI / 2), mat('#e9b63c', { roughness: 0.35 }), T, 0, 32, 0); cup.castShadow = false; cilindro(0.1, 0.16, 6, '#e9b63c', T, 0, 38, 0, 8);
  const reloj = lienzo(256, 256, g => { g.fillStyle = '#caa24a'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#fffdf5'; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); g.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); g.stroke(); } g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(166, 104); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 46); g.stroke(); });
  plano(6, 6, reloj, T, 0, 26, 3.6, { transparent: true, fog: false });

  // árboles, faroles y banderines
  const estampa = lienzo(128, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#ffd34d'; g.fillRect(0, 26, 128, 12); g.fillRect(0, 214, 128, 12); g.beginPath(); });
  const colB = ['#1c2f68', '#d8252c', '#1f9c84'];
  const hoja = new THREE.IcosahedronGeometry(1.5, 1), verdes = ['#2fae45', '#46c04f', '#279a3d'];
  for (const lado of [-1, 1]) for (let i = 0, z = lado > 0 ? -5 : 2; z > -115; i++, z -= 9) {
    const x = lado > 0 ? 3.6 : -10;
    cilindro(0.11, 0.15, 7.4, '#14161d', C, x, 3.7, z, 10); caja(1.7, 0.16, 0.22, '#14161d', C, x - lado * 0.7, 7.3, z, 0.03); caja(0.9, 0.16, 0.4, '#23262f', C, x - lado * 1.4, 7.18, z, 0.04);
    const b = plano(1.05, 2.2, estampa, C, x + lado * 0.75, 5.4, z + 0.03, { color: colB[i % 3], side: THREE.DoubleSide }); b.castShadow = true;
    const cc = pieza(new THREE.CircleGeometry(0.33, 22), '#fff', C, x + lado * 0.75, 5.4, z + 0.05, false); cc.receiveShadow = false;
    moviles.push(b, cc); animados.push((dt, t) => { b.rotation.y = cc.rotation.y = Math.sin(t * 1.3 + i) * 0.12; });
    const az = z - 4.5, ax = x + lado * 1.5;
    cilindro(0.2, 0.28, 2.6, '#7b4a28', C, ax, 1.3, az, 9);
    for (let j = 0; j < 4; j++) { const h = pieza(hoja, mat(verdes[j % 3], { flatShading: true }), C, ax + [0, 0.85, -0.8, 0.1][j], 3.7 + [1.0, 0, 0.15, 0.1][j], az + [0, 0.4, -0.2, -0.9][j]); h.scale.setScalar(j ? 0.88 : 1); h.rotation.set(i, j, 0); }
    caja(1.1, 0.6, 1.1, '#6a6f75', C, x + lado * 0.2, 0.45, z + 2.2, 0.08); ['#f6d02f', '#ff86ad', '#5cc75a'].forEach((c, j) => esfera(0.27, c, C, x + lado * 0.2 - 0.25 + j * 0.25, 0.88, z + 2.2 + (j % 2) * 0.25));
  }
  const hid = new THREE.Group(); hid.position.set(2.9, 0.16, -11); C.add(hid); cilindro(0.2, 0.24, 0.9, '#e2262c', hid, 0, 0.45, 0); esfera(0.22, '#e2262c', hid, 0, 0.95, 0); caja(0.7, 0.18, 0.18, '#e2262c', hid, 0, 0.62, 0);

  // caseta de la aduana
  const K = new THREE.Group(); K.position.set(8.1, 0.16, -1.8); C.add(K);
  caja(7, 0.35, 7.6, '#e9e2d0', K, 0, 0.12, 0, 0.05);
  for (const [x, z] of [[-3, 3.2], [3, 3.2], [-3, -3.2]]) { cilindro(0.42, 0.46, 6.4, '#fffaf0', K, x, 3.4, z); for (let i = 0; i < 8; i++) cilindro(0.06, 0.06, 6.1, '#e6dcc4', K, x + Math.cos(i * 0.785) * 0.42, 3.4, z + Math.sin(i * 0.785) * 0.42, 6); caja(1.15, 0.35, 1.15, '#e2bf62', K, x, 6.5, z, 0.05); caja(1.15, 0.3, 1.15, '#fffaf0', K, x, 0.4, z, 0.05); }
  caja(0.3, 6.2, 6.2, '#f3e3bf', K, 3.1, 3.3, 0, 0); caja(6, 6.2, 0.3, '#f7ebce', K, 0.2, 3.3, -3.1, 0);
  for (let f = 0; f < 4; f++) { caja(4.6, 0.12, 0.8, '#a8713d', K, 0.5, 1.6 + f * 1.05, -2.6, 0.02); for (let i = 0; i < 13; i++) { const h = 0.55 + R() * 0.28; caja(0.24, h, 0.55, ['#d43c3c', '#2d5fb0', '#2f9c86', '#efe6cf', '#e8b93c', '#6e4aa3'][Math.floor(R() * 6)], K, -1.5 + i * 0.33, 1.68 + f * 1.05 + h / 2, -2.55, 0.02); } }
  caja(7.6, 1.75, 8.2, '#17265a', K, 0, 7.5, 0, 0.08); caja(7.9, 0.22, 8.5, '#e2bf62', K, 0, 8.45, 0, 0.05); caja(7.75, 0.14, 8.35, mat('#7ff0ff', { emissive: '#49dfff', emissiveIntensity: 0.8 }), K, 0, 6.6, 0, 0.03);
  const nombre = texto(config.ciudad, 1024, 190, null, '#ffffff', 142), relieve = { transparent: true };
  plano(6.9, 1.28, nombre, K, 0, 7.5, 4.12, relieve); const lat = plano(7.2, 1.3, nombre, K, -3.83, 7.5, 0, relieve); lat.rotation.y = -Math.PI / 2;
  const estrella = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.2 : 0.46; estrella[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const ge = new THREE.ExtrudeGeometry(estrella, { depth: 0.14, bevelEnabled: false }); for (let i = 0; i < 3; i++) pieza(ge, mat('#f1bd34', { roughness: 0.35 }), K, -2.2 + i * 2.2, 9.05, 3.6);
  const sirena = esfera(0.42, mat('#ff4a4a', { emissive: '#ff2222', emissiveIntensity: 0.4 }).clone(), K, -3.3, 8.75, 3.7);
  moviles.push(sirena); animados.push((dt, t) => { sirena.material.emissiveIntensity = 0.45 + Math.sin(t * 5) * 0.35; });
  const abanico = lienzo(512, 256, g => { for (const [r, c] of [[256, '#16285f'], [196, '#fff'], [134, '#d9202a'], [74, '#fff'], [48, '#16285f']]) { g.fillStyle = c; g.beginPath(); g.arc(256, 0, r, 0, Math.PI); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 4; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(256, 0); g.lineTo(256 + Math.cos(i * Math.PI / 12) * 256, Math.sin(i * Math.PI / 12) * 256); g.stroke(); } });
  for (let i = 0; i < 3; i++) { plano(2.55, 1.28, abanico, K, -2.5 + i * 2.5, 5.95, 4.15, { transparent: true, side: THREE.DoubleSide }); const m = plano(2.65, 1.32, abanico, K, -3.86, 5.95, -2.6 + i * 2.6, { transparent: true, side: THREE.DoubleSide }); m.rotation.y = -Math.PI / 2; }
  // tarima del jefe, alfombra y cordones
  caja(3.9, 0.3, 3.6, '#e9e2d0', C, 4.2, 0.12, 3.6, 0.04); caja(3.1, 0.08, 2.7, '#24252b', C, 3.7, 0.3, 3.5, 0.02);
  for (let i = 0; i < 9; i++) { const s = caja(0.24, 0.03, 0.2, i % 2 ? '#24252b' : '#f6c52e', C, 2.32 + i * 0.345, 0.35, 4.75, 0); s.castShadow = false; }
  suelo(7, 16, '#e01522', 7.2, 0.2, 13.4);
  const postes = []; for (let i = 0; i < 4; i++) { const x = 3.2 + i * 0.08, z = 6.2 + i * 2.0; cilindro(0.09, 0.09, 1.35, '#d7a22b', C, x, 0.85, z); cilindro(0.32, 0.36, 0.12, '#d7a22b', C, x, 0.22, z); esfera(0.15, '#f0bd35', C, x, 1.6, z); postes.push(new THREE.Vector3(x, 1.36, z)); }
  for (let i = 0; i < 3; i++) { const m = postes[i].clone().lerp(postes[i + 1], 0.5); m.y -= 0.65; pieza(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(postes[i], m, postes[i + 1]), 18, 0.075, 8), '#c3141f', C); }
  // medallón de la aduana en el suelo
  const med = lienzo(512, 512, g => { const aro = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill(); }; aro(254, '#e2bf62'); aro(244, '#17265a'); aro(178, '#e2bf62'); aro(170, '#fffaf0'); aro(150, '#d8252c'); aro(143, '#fffaf0'); g.fillStyle = '#17265a'; for (let i = 0; i < 8; i++) { g.save(); g.translate(256, 256); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, i % 2 ? -96 : -138); g.lineTo(26, -24); g.lineTo(-26, -24); g.fill(); g.restore(); } aro(46, '#e2bf62'); aro(36, '#17265a'); g.fillStyle = '#ffd95a'; g.font = '900 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = `ADUANA · ${config.ciudad} · `.toUpperCase(), n = Math.max(1, Math.round(30 / t.length)), s = t.repeat(n); [...s].forEach((c, i) => { g.save(); g.translate(256, 256); g.rotate(i / s.length * Math.PI * 2); g.fillText(c, 0, -211); g.restore(); }); });
  const suelo2 = plano(6.4, 6.4, med, C, -2.6, 0.035, 15.2, { transparent: true }); suelo2.rotation.x = -Math.PI / 2;
  // lector de tarjetas
  caja(0.34, 1.5, 0.34, '#14161d', C, 1.75, 0.8, 2.2, 0.04); caja(0.62, 0.8, 0.5, '#1c3570', C, 1.75, 1.85, 2.2, 0.08); caja(0.05, 0.45, 0.32, mat('#53e0ff', { emissive: '#2cc8f0', emissiveIntensity: 0.7 }), C, 1.43, 1.88, 2.2, 0.02);

  // barrera
  const B = new THREE.Group(); B.position.set(1.75, 1.35, 5.5); C.add(B);
  caja(0.42, 1.7, 0.42, '#14161d', C, 1.75, 0.8, 5.5, 0.05); caja(0.56, 0.3, 0.56, '#f0bd35', C, 1.75, 1.72, 5.5, 0.05);
  const brazo = new THREE.Group(); B.add(brazo);
  for (let i = 0; i < 9; i++) caja(0.86, 0.36, 0.26, i % 2 ? '#fff' : '#e3202b', brazo, -0.5 - i * 0.85, 0, 0.32, 0.03);
  for (let i = 0; i < 4; i++) esfera(0.13, mat('#ff5a4a', { emissive: '#ff2a1a', emissiveIntensity: 0.5 }), brazo, -1 - i * 2, 0.24, 0.32);
  moviles.push(B); const barrera = { abierta: 0, mover: 0 };
  animados.push(dt => { barrera.mover += (barrera.abierta - barrera.mover) * (1 - Math.exp(-dt * 5)); brazo.rotation.z = -barrera.mover * 1.35; });

  // nubes, pájaros, globo y peatones
  const blanco = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  for (let i = 0; i < 8; i++) {
    const n = new THREE.Group(); n.position.set(-70 + i * 20, 46 + (i * 13) % 24, -150); C.add(n); moviles.push(n);
    for (let j = 0; j < 6; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(2.6 + (j % 3), 14, 10), blanco); s.position.set(j * 3.1 - 8, (j % 2) * 1.4, 0); s.scale.y = 0.72; n.add(s); }
    animados.push(dt => { n.position.x += dt * 1.1; if (n.position.x > 90) n.position.x = -90; });
  }
  const negro = new THREE.MeshBasicMaterial({ color: '#1b1f2a', side: THREE.DoubleSide, fog: false }), ala = new THREE.BufferGeometry(); ala.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, 1.1, 0.1, -0.2], 3));
  for (let i = 0; i < 9; i++) { const p = new THREE.Group(), a = new THREE.Mesh(ala, negro), b = a.clone(); b.scale.x = -1; p.add(a, b); C.add(p); moviles.push(p); animados.push((dt, t) => { const q = t * 0.16 + i * 0.5; p.position.set(Math.cos(q) * (15 + i * 2) - 8, 21 + (i % 4) * 2.4 + Math.sin(t + i), -42 + Math.sin(q) * 15); p.rotation.y = -q; a.rotation.z = Math.sin(t * 9 + i) * 0.6; b.rotation.z = -a.rotation.z; }); }
  const globo = new THREE.Group(); C.add(globo); moviles.push(globo); const gajos = ['#e8332f', '#f6b51f', '#f5e13a', '#3cb54a', '#2f7fe0', '#8a45c9'];
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(3, 6, 18, i * Math.PI / 6, Math.PI / 6), new THREE.MeshStandardMaterial({ color: gajos[i % 6], fog: false })); s.scale.y = 1.15; globo.add(s); }
  caja(1.1, 0.8, 1.1, '#8a5528', globo, 0, -4.9, 0, 0.1); for (const x of [-0.45, 0.45]) caja(0.05, 1.6, 0.05, '#5a3a20', globo, x, -3.9, 0, 0);
  animados.push((dt, t) => globo.position.set(-22 + ((t * 0.55) % 60), 29 + Math.sin(t * 0.4) * 2, -62));
  for (let i = 0; i < 9; i++) {
    const p = crearMuneco('peaton' + i, { piernas: true }), lado = i % 3 ? 1 : -1, x = lado > 0 ? 7.2 + (i % 3) * 0.9 : -12, dir = i % 2 ? 1 : -1, v = 1.2 + (i % 4) * 0.25;
    p.position.set(x, 1.13, -12 - i * 7); p.rotation.y = dir > 0 ? 0 : Math.PI; C.add(p); moviles.push(p);
    animados.push((dt, t) => { p.position.z += dir * v * dt; if (p.position.z > -9) p.position.z = -78; if (p.position.z < -78) p.position.z = -9; const s = Math.sin(t * 6 + i) * 0.55, u = p.userData; u.piernas[0].rotation.x = u.brazos[1].rotation.x = s; u.piernas[1].rotation.x = u.brazos[0].rotation.x = -s; });
  }
  fusionar(brazo); fusionar(C, moviles);
  const infierno = lienzo(8, 512, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#2a0606'); d.addColorStop(0.4, '#8c1d0e'); d.addColorStop(0.65, '#ff7a2a'); d.addColorStop(1, '#ffc27a'); g.fillStyle = d; g.fillRect(0, 0, w, h); });
  return { barrera, cielo(rojo) { escena.background = rojo ? infierno : cielo; escena.fog.color.set(rojo ? '#e06a30' : '#cfe9fb'); }, actualizar: (dt, t) => animados.forEach(f => f(dt, t)) };
}
