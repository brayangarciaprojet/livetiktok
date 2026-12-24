// Pipo, el ayudante de Migraciones: un guardia cuadradito con gorra de hélice que siempre está junto al jefe.
import * as THREE from 'three';
import { fusionar } from './fusion.js';
import { bloque, caja, cilindro, esfera, geo, lienzo, mat, ORO, pieza, sombraSuelo } from './formas.js';

const PIEL = '#ffcf9e', AZUL = '#233a86', AZUL2 = '#182a66', NARANJA = '#ff8a1f', NEGRO = mat('#10121c', { roughness: 0.25 });
// cejas [alto, giro], abre (boca sin hablar), curva (1 sonríe, -1 triste), ojos (alto), pupila
const CARAS = {
  feliz: { alto: 0.05, giro: -0.12, abre: 0.34, curva: 1, ojos: 1, pupila: 1 }, risa: { alto: 0.12, giro: -0.2, abre: 0.95, curva: 1, ojos: 0.16, pupila: 1 }, susto: { alto: 0.2, giro: -0.25, abre: 0.75, curva: -1, ojos: 1.22, pupila: 0.6 },
  triste: { alto: 0.06, giro: -0.5, abre: 0.2, curva: -1, ojos: 0.8, pupila: 1.1 }, picaro: { alto: 0.0, giro: 0.42, abre: 0.42, curva: 1, ojos: 0.72, pupila: 1 },
};

export function crearPipo(nombre = 'PIPO') {
  const g = new THREE.Group(), cuerpo = new THREE.Group(), torso = new THREE.Group(); g.add(cuerpo); cuerpo.add(torso); sombraSuelo(g, 1.9, 1.5);
  const piernas = [-1, 1].map(l => { const p = new THREE.Group(); p.position.set(l * 0.25, 0.82, 0); cuerpo.add(p); caja(0.44, 0.78, 0.48, AZUL2, p, 0, -0.32, 0, 0.09); caja(0.47, 0.2, 0.62, NEGRO, p, 0, -0.72, 0.06, 0.08); return fusionar(p); });
  // uniforme, chaleco reflectante, cinturón y gafete
  const ropa = new THREE.Group(); torso.add(ropa); caja(1.04, 1.02, 0.6, AZUL, ropa, 0, 1.28, 0, 0.13); const PLATA = mat('#f3ff9a', { roughness: 0.3, emissive: '#c9e02a', emissiveIntensity: 0.25 });
  for (const l of [-1, 1]) { caja(0.33, 0.8, 0.68, NARANJA, ropa, l * 0.38, 1.36, 0, 0.09); caja(0.09, 0.8, 0.7, PLATA, ropa, l * 0.38, 1.36, 0, 0.02); caja(0.27, 0.12, 0.12, '#ffffff', ropa, l * 0.13, 1.74, 0.28, 0.04).rotation.z = l * 0.5; }
  caja(1.1, 0.1, 0.7, PLATA, ropa, 0, 1.12, 0, 0.02); caja(1.08, 0.14, 0.64, NEGRO, ropa, 0, 0.84, 0, 0.03); caja(0.24, 0.18, 0.08, ORO, ropa, 0, 0.84, 0.32, 0.03); caja(0.13, 0.34, 0.06, '#d8263a', ropa, 0, 1.52, 0.31, 0.03); cilindro(0.3, 0.32, 0.2, PIEL, ropa, 0, 1.82, 0, 16); fusionar(ropa);
  const gafete = pieza(geo('gafetePipo', () => new THREE.PlaneGeometry(0.34, 0.24)), new THREE.MeshStandardMaterial({ roughness: 0.4, map: lienzo(272, 192, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 272, 192); x.fillStyle = '#d8263a'; x.fillRect(0, 0, 272, 62); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '900 34px "Arial Black",Arial'; x.fillText('MIGRACIONES', 136, 33, 250); x.fillStyle = '#14204f'; x.font = '900 78px "Arial Black",Arial'; x.fillText(nombre, 136, 128, 250); }) }), torso, -0.38, 1.38, 0.357, false);

  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.86, 0); torso.add(cabeza); const cara = new THREE.Group(); cabeza.add(cara);
  caja(1.2, 1.12, 1.0, PIEL, cara, 0, 0.56, 0, 0.24); for (const l of [-1, 1]) { caja(0.14, 0.28, 0.26, PIEL, cara, l * 0.63, 0.5, 0, 0.06); caja(0.05, 0.42, 0.62, '#6b3f22', cara, l * 0.6, 0.82, -0.12, 0.02); } caja(1.1, 0.5, 0.2, '#6b3f22', cara, 0, 0.76, -0.45, 0.08); caja(0.17, 0.13, 0.14, '#f5b27c', cara, 0, 0.39, 0.52, 0.05); for (const l of [-1, 1]) { const c = bloque(0.11, 0.07, 0.03, 0.8, '#ff9a86', cara, l * 0.42, 0.32, 0.5, 12); c.castShadow = false; } fusionar(cara);
  const ojos = [-1, 1].map(l => { const o = new THREE.Group(); o.position.set(l * 0.27, 0.56, 0.5); cabeza.add(o); const b = bloque(0.175, 0.21, 0.07, 0.72, mat('#ffffff', { roughness: 0.15 }), o, 0, 0, 0, 18), p = new THREE.Group(); b.castShadow = false; o.add(p); bloque(0.092, 0.12, 0.04, 0.72, NEGRO, p, 0, 0, 0.055, 14).castShadow = false; const h = esfera(0.032, new THREE.MeshBasicMaterial({ color: '#fff' }), p, 0.035, 0.05, 0.09); h.castShadow = false; const ceja = caja(0.34, 0.09, 0.09, '#54301a', cabeza, l * 0.27, 0.82, 0.52, 0.03); return { l, o, p, ceja }; });
  // boca: media luna que crece con la voz; al revés cuando está triste o asustado
  const boca = new THREE.Group(); boca.position.set(0, 0.22, 0.5); cabeza.add(boca); const luna = (r, d) => { const s = new THREE.Shape(); s.moveTo(-r, 0.02); s.quadraticCurveTo(-r, -r, 0, -r); s.quadraticCurveTo(r, -r, r, 0.02); s.quadraticCurveTo(0, -0.05, -r, 0.02); return new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 0.015, bevelThickness: 0.01, bevelSegments: 2 }); };
  pieza(geo('bocaPipo', () => luna(0.27, 0.02)), mat('#6d1020', { roughness: 0.5 }), boca).castShadow = false; const dientes = caja(0.4, 0.085, 0.03, '#ffffff', boca, 0, -0.045, 0.035, 0.02), lengua = bloque(0.13, 0.07, 0.02, 0.95, '#ff6f86', boca, 0, -0.19, 0.03, 12); dientes.castShadow = lengua.castShadow = false;
  // gorra con visera y hélice
  const gorra = new THREE.Group(); gorra.position.set(0, 1.15, 0); cabeza.add(gorra); const tela = new THREE.Group(); gorra.add(tela); caja(1.24, 0.2, 1.06, '#d8263a', tela, 0, 0, 0, 0.09); caja(1.3, 0.3, 1.12, AZUL2, tela, 0, 0.2, 0, 0.14); caja(1.02, 0.07, 0.42, NEGRO, tela, 0, -0.06, 0.62, 0.03).rotation.x = 0.16; bloque(0.13, 0.15, 0.04, 0.7, ORO, tela, 0, 0.17, 0.57, 14); esfera(0.055, '#d8263a', tela, 0, 0.17, 0.6); cilindro(0.035, 0.035, 0.2, ORO, tela, 0, 0.42, 0, 10); fusionar(tela);
  const helice = new THREE.Group(); helice.position.y = 0.53; gorra.add(helice); for (const l of [-1, 1]) { const a = bloque(0.27, 0.025, 0.09, 0.9, l < 0 ? '#ffd23f' : '#35c3f0', helice, l * 0.27, 0, 0, 14); a.rotation.x = l * 0.4; } esfera(0.065, ORO, helice, 0, 0.01, 0); fusionar(helice);

  const brazos = [-1, 1].map(l => { const b = new THREE.Group(); b.position.set(l * 0.7, 1.7, 0); torso.add(b); caja(0.33, 0.82, 0.4, AZUL, b, 0, -0.32, 0, 0.1); caja(0.35, 0.09, 0.42, PLATA, b, 0, -0.52, 0, 0.02); caja(0.29, 0.25, 0.36, PIEL, b, 0, -0.82, 0, 0.08); return b; });
  // tabla con la lista de pasaportes
  const tabla = new THREE.Group(); tabla.position.set(-0.05, -0.92, 0.2); tabla.rotation.set(1.95, 0.0, 0.12); brazos[1].add(tabla); caja(0.62, 0.8, 0.05, '#a8652f', tabla, 0, 0.2, 0, 0.03); caja(0.52, 0.66, 0.03, '#fffdf4', tabla, 0, 0.17, 0.03, 0.01); caja(0.24, 0.1, 0.07, ORO, tabla, 0, 0.56, 0.04, 0.03); for (let i = 0; i < 4; i++) { caja(0.3, 0.03, 0.012, '#8d95ad', tabla, 0.06, 0.36 - i * 0.13, 0.05, 0); caja(0.06, 0.06, 0.012, i % 3 ? '#2fa85c' : '#d8263a', tabla, -0.18, 0.36 - i * 0.13, 0.05, 0); }
  for (const b of brazos) fusionar(b);

  let animo = 'feliz', hasta = 0, parpadeo = 2, salto = 0; const a = { ...CARAS.feliz, voz: 0 };
  g.userData = {
    cabeza, torso, brazos, piernas, nombre,
    sentir(n, t, seg = 2.4) { animo = CARAS[n] ? n : 'feliz'; hasta = t + seg; if (n === 'risa' || n === 'susto') salto = 1; }, brinco() { salto = 1; },
    // voz: volumen de lo que dice (null si calla); mira: hacia dónde gira la cabeza; bailando: ya lo mueve el baile
    actualizar(dt, t, { voz = null, mira = 0, bailando = false } = {}) {
      if (t > hasta) animo = 'feliz'; const m = CARAS[bailando ? 'risa' : animo], k = 1 - Math.exp(-dt * 13), habla = voz !== null; for (const c in m) a[c] += (m[c] - a[c]) * k; a.voz += ((habla ? Math.min(1, voz * 1.3) : 0) - a.voz) * Math.min(1, dt * 24);
      helice.rotation.y += dt * (habla ? 26 : animo === 'risa' || bailando ? 34 : 3.5); salto = Math.max(0, salto - dt * 2.2); const alza = Math.sin(salto * Math.PI) * 0.4; gorra.position.y = 1.15 + alza * 0.5 + a.voz * 0.05; gorra.rotation.z = Math.sin(t * 1.3) * 0.03 + alza * 0.2;
      parpadeo -= dt; if (parpadeo < -0.12) parpadeo = 1.2 + Math.random() * 2.6;
      for (const o of ojos) { o.o.scale.y = parpadeo < 0 ? 0.1 : a.ojos; o.p.scale.setScalar(a.pupila); o.p.position.x = Math.max(-0.06, Math.min(0.06, mira * 0.08 + Math.sin(t * 0.7) * 0.025)); o.p.position.y = Math.sin(t * 0.5) * 0.015; o.ceja.position.y = 0.815 + a.alto + a.voz * 0.05; o.ceja.rotation.z = o.l * a.giro; }
      const abre = habla ? 0.16 + a.voz * 0.95 : a.abre, alReves = a.curva < 0 && !habla; boca.scale.set(1 - a.voz * 0.12, abre, 1); boca.rotation.z = alReves ? Math.PI : 0; boca.position.y = alReves ? 0.22 - abre * 0.27 : 0.23; dientes.visible = !alReves; dientes.scale.y = Math.min(1.8, 0.45 / Math.max(0.2, abre)); lengua.visible = abre > 0.4;
      cuerpo.position.y = alza; if (bailando) return;
      const s = Math.sin(t * 8), e = (o, eje, v, f = k) => { o.rotation[eje] += (v - o.rotation[eje]) * f; };
      cuerpo.position.y = alza + Math.abs(Math.sin(t * 2.2)) * 0.035 + (animo === 'risa' ? Math.abs(Math.sin(t * 10)) * 0.09 : 0); torso.position.y += (0 - torso.position.y) * k; e(torso, 'y', mira * 0.25); e(torso, 'z', Math.sin(t * 1.4) * 0.02); e(torso, 'x', animo === 'risa' ? -0.12 : 0);
      e(cabeza, 'y', mira + Math.sin(t * 0.8) * 0.08); e(cabeza, 'z', habla ? Math.sin(t * 5) * 0.09 : animo === 'triste' ? 0.16 : Math.sin(t * 1.1) * 0.05); e(cabeza, 'x', habla ? Math.sin(t * 8) * 0.06 : animo === 'triste' ? 0.22 : 0);
      const arriba = animo === 'risa' || animo === 'susto'; e(brazos[0], 'x', arriba ? -2.7 + s * 0.25 : habla ? -1.5 + s * 0.45 : -0.1 + Math.sin(t * 2.2) * 0.06); e(brazos[0], 'z', arriba ? -0.35 : habla ? -0.35 + Math.sin(t * 5) * 0.2 : -0.08); e(brazos[1], 'x', arriba ? -1.7 + s * 0.2 : -0.95 + Math.sin(t * 2) * 0.04); e(brazos[1], 'z', -0.12); for (const p of piernas) e(p, 'x', 0);
    },
  };
  return g;
}

// Es bajito: atiende subido a un cajón de equipaje
export function crearBanquito(x, y, z, alto) {
  const g = new THREE.Group(); g.position.set(x, y, z); caja(1.5, alto, 1.15, '#b9793f', g, 0, alto / 2, 0, 0.05); for (const l of [-1, 1]) caja(0.12, alto + 0.02, 1.18, '#7a4a24', g, l * 0.55, alto / 2, 0, 0.02);
  const e = pieza(new THREE.PlaneGeometry(0.86, alto * 0.62), new THREE.MeshStandardMaterial({ roughness: 0.6, map: lienzo(344, 100, c => { c.fillStyle = '#fff6df'; c.fillRect(0, 0, 344, 100); c.fillStyle = '#d8263a'; c.font = '900 52px "Arial Black",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EQUIPAJE', 172, 54, 320); }) }), g, 0, alto / 2, 0.6, false); fusionar(g, [e]); return g;
}
