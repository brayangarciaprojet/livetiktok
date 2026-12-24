import * as THREE from 'three';
import { crearEmoji } from './escenas.js';

const bola = new THREE.SphereGeometry(1, 16, 12), cubo = new THREE.BoxGeometry(1, 1, 1);
export class Efectos {
  constructor(escena) { this.escena = escena; this.vivos = []; this.temblor = 0; }
  agregar(malla, vida, paso) { this.escena.add(malla); this.vivos.push({ malla, vida, edad: 0, paso }); }
  bocanada(pos, { colores = ['#ffffff'], n = 16, radio = 1.7, vida = 1.1, brillo = true } = {}) {
    for (let i = 0; i < n; i++) {
      const M = brillo ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
      const m = new THREE.Mesh(bola, new M({ color: colores[i % colores.length], transparent: true }));
      const d = new THREE.Vector3().randomDirection(); d.y = Math.abs(d.y) * 0.9;
      m.position.copy(pos); const max = radio * (0.6 + Math.random() * 0.7), v = 0.7 + Math.random() * 0.6;
      this.agregar(m, vida * v, k => { const e = 1 - (1 - k) ** 4; m.position.copy(pos).addScaledVector(d, e * radio * 1.25); m.scale.setScalar(Math.max(0.01, max * e * (1 - k * k * 0.6))); m.material.opacity = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55; });
    }
  }
  chispas(pos, colores = ['#fff6b0', '#ffd23a', '#ffffff'], n = 40, fuerza = 9, tam = 0.16) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(cubo, new THREE.MeshBasicMaterial({ color: colores[i % colores.length] }));
      const v = new THREE.Vector3().randomDirection().multiplyScalar(fuerza * (0.4 + Math.random() * 0.7)); v.y = Math.abs(v.y) + 2;
      m.position.copy(pos); const s = tam * (0.6 + Math.random());
      this.agregar(m, 1.2 + Math.random() * 0.7, (k, dt) => { v.y -= 16 * dt; m.position.addScaledVector(v, dt); if (m.position.y < 0.1) { m.position.y = 0.1; v.y *= -0.4; v.x *= 0.7; v.z *= 0.7; } m.rotation.x += dt * 9; m.rotation.y += dt * 7; m.scale.setScalar(s * (1 - k * k)); });
    }
  }
  // emoji que salta encima de la cabeza
  emote(pos, emoji, tam = 1.2) { const s = crearEmoji(emoji), y = pos.y; s.position.copy(pos); s.renderOrder = 5; this.agregar(s, 1.7, k => { const e = k < 0.14 ? k / 0.14 * 1.3 : k < 0.24 ? 1.3 - (k - 0.14) * 3 : 1; s.scale.setScalar(Math.max(0.01, tam * e)); s.position.y = y + k * 0.75; s.material.rotation = Math.sin(k * 22) * 0.16 * (1 - k); s.material.opacity = k > 0.78 ? (1 - k) / 0.22 : 1; }); }
  // vapor que sale por las orejas
  vapor(pos, lado) { for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(bola, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })), v = 2.6 + Math.random() * 1.6, sube = Math.random() * 1.1; m.position.copy(pos); this.agregar(m, 0.6, (k, dt) => { m.position.x += lado * v * dt * (1 - k); m.position.y += sube * dt; m.scale.setScalar(0.07 + k * 0.27); m.material.opacity = 0.9 * (1 - k * k); }); } }
  magia(pos) { this.bocanada(pos, { n: 20, radio: 2.1 }); this.chispas(pos); this.temblor = Math.max(this.temblor, 0.35); }
  fuego(pos) { this.bocanada(pos, { colores: ['#fff2a8', '#ffb52e', '#ff6a1f', '#e8361c'], n: 14, radio: 2.2, vida: 0.9 }); this.bocanada(pos, { colores: ['#50505a', '#7a7a84'], n: 6, radio: 1.9, vida: 1.9, brillo: false }); this.chispas(pos, ['#ffb52e', '#ff6a1f', '#2a2a30'], 22, 12, 0.24); this.temblor = 0.9; }
  confeti(pos) { this.chispas(pos, ['#ff4d6d', '#ffd23a', '#3ddc84', '#46b4ff', '#c17bff'], 70, 11, 0.19); }
  actualizar(dt) {
    this.temblor *= Math.exp(-dt * 3.5);
    this.vivos = this.vivos.filter(e => {
      e.edad += dt; const k = e.edad / e.vida;
      if (k >= 1) { this.escena.remove(e.malla); e.malla.material.dispose(); return false; }
      e.paso(k, dt); return true;
    });
  }
}
