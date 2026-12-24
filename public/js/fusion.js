// Une muchas piezas fijas en pocas mallas: el dibujo es igual y la PC trabaja mucho menos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const liso = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
export function fusionar(raiz, fuera = []) {
  const saltar = new Set(fuera), lotes = new Map(), viejas = [];
  raiz.updateMatrixWorld(true);
  const inversa = raiz.matrixWorld.clone().invert(), c = new THREE.Color();
  (function ver(o) {
    if (saltar.has(o)) return;
    if (o.isMesh && !Array.isArray(o.material)) {
      const simple = o.material.userData.simple, k = `${simple ? 'liso' : o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
      g.morphAttributes = {}; g.applyMatrix4(inversa.clone().multiply(o.matrixWorld));
      if (simple) {
        const n = g.attributes.position.count, v = new Float32Array(n * 3); c.copy(o.material.color);
        for (let i = 0; i < n; i++) c.toArray(v, i * 3);
        g.setAttribute('color', new THREE.BufferAttribute(v, 3));
      }
      if (!lotes.has(k)) lotes.set(k, { m: simple ? liso : o.material, s: o.castShadow, r: o.receiveShadow, gs: [] });
      lotes.get(k).gs.push(g); viejas.push(o);
    }
    o.children.forEach(ver);
  })(raiz);
  for (const o of viejas) if (!o.children.length) o.removeFromParent(); 
  for (const { m, s, r, gs } of lotes.values()) {
    const g = mergeGeometries(gs); gs.forEach(x => x.dispose());
    const malla = new THREE.Mesh(g, m); malla.castShadow = s; malla.receiveShadow = r; malla.userData.propia = true; raiz.add(malla);
  }
  return raiz;
}
export const liberar = g => g.traverse(o => { if (o.userData.propia) o.geometry.dispose(); });
