// Entiende un audio cualquiera: dónde empieza de verdad, en qué momentos golpea y a qué velocidad va.
const PASO = 0.01; // la energía se mide cada 10 ms
export function energia(d, sr, grave = false) {
  const n = sr * PASO, e = new Float32Array(Math.floor(d.length / n)), k = 1 - Math.exp(-2 * Math.PI * 160 / sr); let y = 0; // n puede no ser entero: se redondea en cada tramo para no correrse
  for (let i = 0, j = 0; i < e.length; i++) { const a = j, z = Math.round((i + 1) * n); let s = 0; for (; j < z; j++) { y += k * (d[j] - y); const v = grave ? y : d[j]; s += v * v; } e[i] = Math.sqrt(s / Math.max(1, z - a)); }
  return e;
}
// [inicio, fin] en segundos, sin el silencio de los extremos
export function recorte(d, sr) {
  const e = energia(d, sr); let max = 0; for (const v of e) max = Math.max(max, v); if (!max) return [0, d.length / sr];
  let a = 0, b = e.length - 1; while (a < b && e[a] < max * 0.04) a++; while (b > a && e[b] < max * 0.02) b--;
  return [Math.max(0, a - 1) * PASO, Math.min(d.length / sr, (b + 2) * PASO)];
}
// volumen medio de lo que suena (para que todos los audios queden parejos)
export function volumen(d, sr) { const e = [...energia(d, sr)].filter(v => v > 0.005); return e.length ? Math.sqrt(e.reduce((s, v) => s + v * v, 0) / e.length) : 0; }
const subidas = e => { const f = new Float32Array(e.length); for (let i = 2; i < e.length; i++) f[i] = Math.max(0, Math.log(e[i] + 1e-3) - Math.log(e[i - 2] + 1e-3)); return f; };
// segundos en que suena cada golpe (o cada grito)
export function golpes(d, sr, tope = 9) {
  const e = energia(d, sr), f = subidas(e); let max = 0; for (const v of e) max = Math.max(max, v); const lista = Math.max(...e.slice(0, 5)) > max * 0.35 ? [0] : []; // puede empezar ya golpeando
  for (let i = 0; i < f.length; i++) {
    if (f[i] < 0.45) continue; let fuerte = false; for (let j = i; j < Math.min(e.length, i + 8); j++) if (e[j] > max * 0.35) fuerte = true;
    if (fuerte && (!lista.length || i * PASO - lista.at(-1) > 0.13)) lista.push(i * PASO);
  }
  return lista.slice(0, tope);
}
// Si la canción lleva el mismo pulso de principio a fin, dice cuál es (y qué pulsos son los fuertes); si duda, null
export function pulsoFirme(d, sr) {
  const seg = d.length / sr, tramo = Math.min(25, seg / 3); if (tramo < 8) return null;
  const inicio = tempo(d.subarray(0, Math.round(tramo * sr)), sr), puntos = [[0, inicio.desfase]]; let T = 60 / inicio.bpm, fase = inicio.desfase; // puntos: [número de pulso, segundo en que cae]
  for (const ini of [0.33, 0.66, 0.97].map(k => (seg - tramo) * k)) {
    const q = tempo(d.subarray(Math.round(ini * sr), Math.round((ini + tramo) * sr)), sr); if (Math.abs(q.bpm - inicio.bpm) > 0.35) return null;
    const t = ini + q.desfase, n = Math.round((t - fase) / T), libre = puntos.length > 1 ? 0.045 : Math.min(T * 0.3, 0.045 + ini * 0.0005); if (Math.abs(t - fase - n * T) > libre) return null;
    puntos.push([n, t]); const m = i => puntos.reduce((a, x) => a + x[i], 0) / puntos.length, mn = m(0), mt = m(1); // la recta que mejor pasa por todos: así no se separa ni al final de una canción larga
    T = puntos.reduce((a, [x, y]) => a + (x - mn) * (y - mt), 0) / puntos.reduce((a, [x]) => a + (x - mn) ** 2, 0); fase = mt - mn * T;
  }
  const g = energia(d, sr, true), fuerza = [0, 0];
  for (let i = 0; (fase + i * T) / PASO < g.length - 6; i++) for (let j = 0; j < 6; j++) fuerza[i % 2] += g[Math.max(0, Math.round((fase + i * T) / PASO) + j)];
  return { bpm: Math.round(6000 / T) / 100, desfase: fase + (fuerza[1] > fuerza[0] ? T : 0) };
}
// Batería que acompaña a esa canción: bombo en los pulsos fuertes, palmas en los otros y platillo entre medio
export function bateria(largo, sr, { bpm, desfase }) {
  const s = new Float32Array(Math.round(largo * sr)), T = 60 / bpm, golpe = (seg, dura, f) => { const a = Math.round(seg * sr), n = Math.round(dura * sr); for (let i = 0; i < n; i++) if (a + i >= 0 && a + i < s.length) s[a + i] += f(i / sr); };
  let y = 0, semilla = 7; const ruido = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 1073741823.5 - 1; }, agudo = () => { const r = ruido(), v = r - y; y = r; return v; };
  for (let i = -2; desfase + i * T < largo; i++) {
    const t = desfase + i * T;
    if (i % 2 === 0) golpe(t, 0.24, x => Math.sin(2 * Math.PI * (48 * x + 4.2 * (1 - Math.exp(-x * 30)))) * Math.exp(-x * 15) * 0.95);
    else golpe(t, 0.16, x => (agudo() * 0.3 * Math.exp(-x * 30) + Math.sin(2 * Math.PI * 190 * x) * 0.26 * Math.exp(-x * 34)));
    golpe(t + T / 2, 0.05, x => agudo() * 0.15 * Math.exp(-x * 90));
  }
  return s;
}
// pulsos por minuto (85 a 175) y segundo en que cae el primero
export function tempo(d, sr) {
  const f = subidas(energia(d, sr)), g = subidas(energia(d, sr, true)), s = f.map((v, i) => Math.min(2, v) + Math.min(2, g[i] || 0)), en = x => s[Math.round(x)] || 0; let mejor = { nota: -1, bpm: 120, desfase: 0 };
  const probar = (bpm, saltoFase) => {
    const T = 60 / bpm / PASO; const n = Math.floor(s.length / T); if (n < 4) return;
    for (let q = 0; q < T; q += saltoFase) { let v = 0; for (let i = 0; i < n; i++) { const x = q + i * T; v += Math.max(en(x), en(x - 1) * 0.8, en(x + 1) * 0.8); } v = v / n * (1 - Math.abs(Math.log2(bpm / 128)) * 0.18); if (v > mejor.nota) mejor = { nota: v, bpm, desfase: q * PASO }; }
  };
  for (let b = 85; b <= 175; b += 0.5) probar(b, 2); const c = mejor.bpm; for (let b = c - 0.6; b <= c + 0.6; b += 0.1) probar(b, 1);
  return { bpm: Math.round(mejor.bpm * 10) / 10, desfase: mejor.desfase };
}
