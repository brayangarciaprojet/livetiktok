// Entiende un audio cualquiera: dónde empieza de verdad, en qué momentos golpea y a qué velocidad va.
const PASO = 0.01; // la energía se mide cada 10 ms
export function energia(d, sr, grave = false) {
  const n = Math.max(1, Math.round(sr * PASO)), e = new Float32Array(Math.floor(d.length / n)), k = 1 - Math.exp(-2 * Math.PI * 160 / sr); let y = 0;
  for (let i = 0; i < e.length; i++) { let s = 0; for (let j = i * n; j < (i + 1) * n; j++) { y += k * (d[j] - y); const v = grave ? y : d[j]; s += v * v; } e[i] = Math.sqrt(s / n); }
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
