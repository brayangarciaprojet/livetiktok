// El baile de todos: pasos al compás de musica/baile.ogg (8 compases a 140 pulsos por minuto).
export const BPM = 140, PULSOS = 32;
// en qué corcheas de cada dos compases gritan "¡huss!" (el mismo patrón de herramientas/musica.py)
export const PATRON = new Set([0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14]);
const PI = Math.PI;
// cada paso dura 8 pulsos: [brazo izq x, z, brazo der x, z, giro del torso, ladeo]
const PASOS = [
  b => { const s = Math.sin(b * PI); return [-0.25, -2.55 + s * 0.45, -0.25, 2.55 + s * 0.45, 0, s * 0.2]; },                         // olas con los brazos arriba
  b => { const s = Math.sin(b * PI); return [-1.5 - s * 1.35, -0.15, -1.5 + s * 1.35, 0.15, s * 0.35, 0]; },                          // puños arriba, uno y uno
  b => { const s = Math.sin(b * PI * 2), c = Math.cos(b * PI * 2); return [-1.5 + s * 0.45, 0.35 + c * 0.2, -1.5 - s * 0.45, -0.35 - c * 0.2, Math.sin(b * PI / 2) * 0.55, 0]; }, // rueda de manos
  b => { const c = Math.abs(Math.sin(b * PI)), s = Math.sin(b * PI / 2) >= 0 ? 1 : -1; return [-2.75, 0.1 - c * 0.75, -2.75, -0.1 + c * 0.75, s * 0.3, s * 0.12]; },       // palmas sobre la cabeza
];
const suave = (o, e, v, k) => { o[e] += (v - o[e]) * k; };
// mueve a un muñeco; "sube" es cuánto se para (los conductores se paran en su auto)
export function bailar(m, b, dt, sube = 0, desfase = 0) {
  const p = b + desfase, d = PASOS[Math.floor(Math.max(0, b) / 8) % PASOS.length](p), k = 1 - Math.exp(-dt * 16), rebote = Math.abs(Math.sin(p * PI)), [b1, b2] = m.brazos;
  suave(b1.rotation, 'x', d[0], k); suave(b1.rotation, 'z', d[1], k); suave(b2.rotation, 'x', d[2], k); suave(b2.rotation, 'z', d[3], k);
  suave(m.torso.position, 'y', sube + rebote * 0.17, k); suave(m.torso.rotation, 'y', d[4], k); suave(m.torso.rotation, 'z', d[5], k);
  suave(m.cabeza.rotation, 'z', -Math.sin(p * PI) * 0.16, k); suave(m.cabeza.rotation, 'y', 0, k); suave(m.cabeza.rotation, 'x', -0.08 + rebote * 0.12, k);
  if (m.piernas.length) { suave(m.piernas[0].rotation, 'x', Math.max(0, Math.sin(p * PI)) * -0.7, k); suave(m.piernas[1].rotation, 'x', Math.max(0, -Math.sin(p * PI)) * -0.7, k); }
}
// deja al muñeco derecho cuando termina la música
export function descansar(m, dt) { const k = 1 - Math.exp(-dt * 7); for (const e of ['y', 'z']) suave(m.torso.rotation, e, 0, k); }
