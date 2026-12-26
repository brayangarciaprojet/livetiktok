// Todo lo que va encima del 3D: letreros, palabras, burbujas, rayas de velocidad y transiciones
import { E, lim, mez, tramo } from './mundo.js';
const caja = document.querySelector('#capas'), F = document.querySelector('#fx'), T = document.querySelector('#tr'), f = F.getContext('2d'), tr = T.getContext('2d'), capas = [];
for (const c of [F, T]) { c.width = 540 * devicePixelRatio; c.height = 960 * devicePixelRatio; }
const az = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // azar fijo: el mismo número da siempre lo mismo
// capa({ de, a, html, clase, x, y, giro, tam, entra, sale, mueve }) — de/a en segundos del video
export function capa(o) { const d = document.createElement('div'); d.className = 'st ' + (o.clase || ''); d.innerHTML = o.html || ''; if (o.css) d.style.cssText = o.css; caja.append(d); capas.push({ x: 270, y: 200, giro: 0, tam: 1, entra: 'golpe', sale: 'encoge', ...o, d }); return d; }
export const titulo = (t, o) => { const c = t => `<div class="cap3" style="--g:${o.borde || 13}px;font-size:${o.letra || 80}px;--c0:${o.color?.[0] || '#fff27a'};--c1:${o.color?.[1] || '#ffb300'};${o.c2 ? `--c2:${o.c2};` : ''}${o.c3 ? `--c3:${o.c3};` : ''}"><span class="a">${t}</span><span class="b">${t}</span><span class="c">${t}</span></div>`; return capa({ ...o, html: t.split('\n').map(c).join('') }); };
const ENTRA = { // k 0..1 en los primeros "dentro" segundos → [escala x, escala y, giro extra, dx, dy, opacidad]
  golpe: k => { const s = k < 0.45 ? mez(3.1, 0.86, E.entra2(k / 0.45)) : 1 + Math.sin((k - 0.45) / 0.55 * Math.PI * 2) * 0.09 * (1 - k) - (1 - E.sale((k - 0.45) / 0.55)) * 0.14; return [s, s, (1 - k) * -9 * (k < 0.45 ? 1 : 0.3), 0, 0, lim(k * 7)]; },
  salta: k => { const s = E.resorte(k); return [Math.max(0.01, s * (1 + (1 - k) * 0.25 * Math.sin(k * 16))), Math.max(0.01, s), (1 - s) * -24, 0, 0, 1]; },
  cae: k => { const y = k < 0.5 ? -560 * (1 - E.entra2(k * 2)) : -Math.abs(Math.sin((k - 0.5) * Math.PI * 4)) * 34 * (1 - k); const q = k > 0.5 && k < 0.66 ? 1 - Math.sin((k - 0.5) / 0.16 * Math.PI) * 0.2 : 1; return [2 - q, q, (1 - k) * 8, 0, y, 1]; },
  izq: k => { const e = E.rebota(k); return [1 + (1 - k) * 0.25, 1, (1 - e) * -7, (1 - e) * -620, 0, 1]; }, der: k => { const e = E.rebota(k); return [1 + (1 - k) * 0.25, 1, (1 - e) * 7, (1 - e) * 620, 0, 1]; },
  sube: k => { const e = E.rebota(k); return [1, 1 + (1 - k) * 0.2, 0, 0, (1 - e) * 420, 1]; },
};
const SALE = { encoge: k => [1 - E.entra(k), 1 - E.entra(k), k * 14, 0, 0, 1], vuela: k => [1 + k * 0.2, 1, k * -10, 0, -720 * E.entra2(k), 1], explota: k => [1 + k * 1.3, 1 + k * 1.3, 0, 0, 0, 1 - k], izq: k => [1, 1, 0, -650 * E.entra2(k), 0, 1], der: k => [1, 1, 0, 650 * E.entra2(k), 0, 1], nada: () => [1, 1, 0, 0, 0, 1] };
export function pintarCapas(t) {
  for (const c of capas) {
    const ve = t >= c.de && t < c.a; c.d.style.display = ve ? '' : 'none'; if (!ve) continue; const s = t - c.de, q = c.a - t, dentro = c.dentro || 0.36, fuera = c.fuera || 0.16; let [sx, sy, g, x, y, o] = ENTRA[c.entra](lim((s + 1 / 30) / dentro));
    if (q < fuera && c.sale !== 'nada') { const [a, b, h, i, j, l] = SALE[c.sale](1 - q / fuera); sx *= a; sy *= b; g += h; x += i; y += j; o *= l; }
    const m = c.mueve?.(s, t, c) || {}, vivo = c.quieto ? 0 : 1, px = c.x + x + (m.x || 0), py = c.y + y + (m.y || 0) + Math.sin(s * 5) * 3 * vivo, e = c.tam * (m.tam || 1) * (1 + Math.sin(s * 7.5) * 0.012 * vivo); c.d.style.opacity = o * (m.o ?? 1); c.d.style.zIndex = c.z || 1;
    c.d.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%) rotate(${c.giro + g + (m.giro || 0) + Math.sin(s * 4.2) * 0.9 * vivo}deg) scale(${sx * e},${sy * e})`; if (m.html !== undefined && m.html !== c.ultimo) c.d.innerHTML = c.ultimo = m.html;
  }
}
// palabras del que habla, una por una
const FUERTE = /[A-ZÁÉÍÓÚÑ]{3}|!|cola|rosa|cohete|le[oó]n|meteorito|chat|jefe|gratis|live|vienes|coraz|robar|banco|famosa|amor|Para[ií]so|ti\?|pasar|entrar|todos|manda|Famosa/;
export function palabras(voces) {
  for (const v of voces) v.pal.forEach(([w, s], i) => { const sigue = Math.min(...voces.filter(o => o.t > v.t).map(o => o.t + (o.muda ? 0 : o.pal[0][1]))), de = v.t + s, a = Math.min(sigue, i + 1 < v.pal.length ? v.t + v.pal[i + 1][1] : v.t + v.dur + 0.1); if (v.muda || a <= de) return; capa({ de, a, html: w.toUpperCase(), clase: 'palabra' + (FUERTE.test(w) ? ' am' : ''), x: 270, y: v.y || 735, giro: 0, entra: 'salta', dentro: 0.2, sale: 'nada', z: 8, quieto: true, tam: Math.min(1, 9.4 / Math.max(9.4, w.length)) * (FUERTE.test(w) ? 1.12 : 1), mueve: s => ({ y: -6 * Math.exp(-s * 14) }) }); });
}
export const emoji = (e, o) => capa({ html: e, clase: 'emo', css: `font-size:${o.letra || 70}px`, z: 3, entra: 'salta', ...o });
// lluvia o chorro de emojis: salen de un punto y caen
export function chorro({ de, dura = 1.4, e, n = 14, x = 270, y = 480, fuerza = 620, abre = 1, tam = 52, cada = 0.02, semilla = 1, cae = 1500 }) { for (let i = 0; i < n; i++) { const r = j => az(semilla * 97 + i * 13 + j), an = -Math.PI / 2 + (r(1) - 0.5) * Math.PI * abre, v = fuerza * (0.6 + r(2) * 0.7), t0 = de + i * cada; emoji(e[i % e.length], { de: t0, a: t0 + dura, x, y, letra: tam * (0.7 + r(3) * 0.7), quieto: true, dentro: 0.18, sale: 'encoge', z: 2, mueve: s => ({ x: Math.cos(an) * v * s, y: Math.sin(an) * v * s + cae * s * s / 2, giro: (r(4) - 0.5) * 700 * s }) }); } }

/* ---------- rayas de velocidad y rayos de fondo ---------- */
const rayas = []; export const veloz = o => rayas.push({ x: 270, y: 440, color: '#ffffff', n: 70, hueco: 230, fuerza: 1, ...o });
export function pintarRayas(t, cuadro) {
  const d = devicePixelRatio; f.setTransform(d, 0, 0, d, 0, 0); f.clearRect(0, 0, 540, 960);
  for (const r of rayas) { if (t < r.de || t >= r.a) continue; const q = Math.min(1, (t - r.de) / 0.08, (r.a - t) / 0.12) * r.fuerza; f.fillStyle = r.color; f.globalAlpha = 0.72 * q; for (let i = 0; i < r.n; i++) { const an = (i + az(i + Math.floor(cuadro / 2) * 71)) / r.n * Math.PI * 2, l = r.hueco * (0.85 + az(i * 3 + Math.floor(cuadro / 2) * 17) * 0.9), g = 0.006 + az(i * 7 + cuadro) * 0.019, c = Math.cos(an), s = Math.sin(an), R = 1150; f.beginPath(); f.moveTo(r.x + c * l, r.y + s * l * 1.35); f.lineTo(r.x + Math.cos(an - g) * R, r.y + Math.sin(an - g) * R); f.lineTo(r.x + Math.cos(an + g) * R, r.y + Math.sin(an + g) * R); f.fill(); } f.globalAlpha = 1; }
}

/* ---------- transiciones ---------- */
// cada una recibe p de -1 a 1: en 0 está el corte y tapa todo
const TR = {
  flash: (p, o) => { tr.fillStyle = `rgba(255,255,255,${(1 - Math.abs(p) ** 0.7) * (o.fuerza || 1)})`; tr.fillRect(0, 0, 540, 960); },
  // la barrera a rayas barre la pantalla
  barrera: p => { tr.save(); tr.translate(270, 480); tr.rotate(-0.32); const x = -p * 1500, w = 1500; tr.beginPath(); tr.rect(x - w / 2, -900, w, 1800); tr.clip(); for (let i = -9; i < 10; i++) { tr.fillStyle = i % 2 ? '#fff' : '#ef2f3c'; tr.beginPath(); const a = x + i * 105; tr.moveTo(a - 170, -900); tr.lineTo(a - 65, -900); tr.lineTo(a + 170, 900); tr.lineTo(a + 65, 900); tr.fill(); } tr.fillStyle = '#ffd23f'; tr.fillRect(x - w / 2, -900, 26, 1800); tr.fillRect(x + w / 2 - 26, -900, 26, 1800); tr.restore(); },
  iris: (p, o) => { const r = Math.abs(p) ** 1.5 * 1150, x = p < 0 ? o.x : o.x2 ?? o.x, y = p < 0 ? o.y : o.y2 ?? o.y; tr.fillStyle = o.color || '#0b1440'; tr.beginPath(); tr.rect(0, 0, 540, 960); tr.moveTo(x + r, y); tr.arc(x, y, r, 0, Math.PI * 2, true); tr.fill('evenodd'); tr.strokeStyle = o.borde || '#ffd23f'; tr.lineWidth = 16; if (r > 1) { tr.beginPath(); tr.arc(x, y, r + 6, 0, 7); tr.stroke(); } },
  burbujas: p => { for (let i = 0; i < 95; i++) { const a = az(i), y = 1250 - (p + 1) * 1290 * (0.62 + az(i + 40) * 0.5) + az(i + 9) * 260 - (p > 0 ? p * 700 : 0), R = 60 + az(i + 77) * 95, x = a * 620 - 40 + Math.sin(p * 5 + i) * 18; tr.fillStyle = i % 3 ? '#e2fbff' : '#a9ecfa'; tr.beginPath(); tr.arc(x, y, R, 0, 7); tr.fill(); tr.lineWidth = 4; tr.strokeStyle = '#6fd2ee'; tr.stroke(); tr.fillStyle = '#fff'; tr.beginPath(); tr.arc(x - R * 0.35, y - R * 0.38, R * 0.2, 0, 7); tr.fill(); } if (Math.abs(p) < 0.16) { tr.fillStyle = '#c9f5ff'; tr.globalAlpha = 1 - Math.abs(p) / 0.16; tr.fillRect(0, 0, 540, 960); tr.globalAlpha = 1; } },
  corazones: p => { const cor = (x, y, s, c) => { tr.save(); tr.translate(x, y); tr.scale(s, s); tr.fillStyle = c; tr.beginPath(); tr.moveTo(0, 30); tr.bezierCurveTo(-60, -8, -34, -52, 0, -22); tr.bezierCurveTo(34, -52, 60, -8, 0, 30); tr.fill(); tr.restore(); }; const s = (1 - Math.abs(p)) ** 1.6 * 34; if (p < 0) cor(270, 480, s, '#ff3f7f'); else { tr.save(); tr.beginPath(); tr.rect(0, 0, 540, 960); const k = p ** 1.6 * 36; tr.translate(270, 480); tr.scale(k, k); tr.moveTo(0, 30); tr.bezierCurveTo(60, -8, 34, -52, 0, -22); tr.bezierCurveTo(-34, -52, -60, -8, 0, 30); tr.restore(); tr.fillStyle = '#ff3f7f'; tr.fill('evenodd'); } },
  // rayas de colores que cruzan como persianas
  franjas: (p, o) => { const C = o.colores || ['#ffd23f', '#ff4d8d', '#28c7fa', '#7b4dff', '#14204c']; const n = C.length; for (let i = 0; i < n; i++) { const d = i * 0.11, k = p < 0 ? E.sale(lim((p + 1 - d) / (1 - (n - 1) * 0.11))) : 1, q = p > 0 ? E.entra2(lim((p - (n - 1 - i) * 0.09) / (1 - (n - 1) * 0.09))) : 0; tr.save(); tr.translate(270, 480); tr.rotate(o.giro ?? 0.35); tr.fillStyle = C[i]; const L = 1500; tr.fillRect(-L / 2 + q * L * 1.05, -760, L * k * (1 - 0), 1520); tr.restore(); } },
  // bandera de carreras: los cuadros crecen desde una esquina hasta tapar todo y luego se van
  cuadros: p => { const L = 90; for (let i = -1; i < 7; i++) for (let j = -1; j < 12; j++) { const d = (i + j) / 17 * 0.62, k = p < 0 ? E.sale(lim((p + 1 - d) / 0.38)) : 1 - E.entra2(lim((p - d) / 0.38)); if (k <= 0) continue; const w = L * k + (k > 0.99 ? 1 : 0), x = i * L + L / 2, y = j * L + L / 2; tr.save(); tr.translate(x, y); tr.rotate((1 - k) * 0.9); tr.fillStyle = (i + j) % 2 ? '#ffffff' : '#10142e'; tr.fillRect(-w / 2, -w / 2, w, w); tr.restore(); } },
  // tajo: un corte en diagonal que se abre
  tajo: (p, o) => { const C = o.colores || ['#ffffff', '#ff2f55', '#ffd23f']; tr.save(); tr.translate(270, 480); tr.rotate(o.giro ?? -0.9); C.forEach((c, i) => { const h = 1500 * (1 - Math.abs(p)) ** (1.5 + i * 0.75), x = p < 0 ? -1200 : -1200 + 2400 * p * 0.2; tr.fillStyle = c; tr.fillRect(x, -h / 2, 2400, h); }); tr.restore(); },
  negro: p => { tr.fillStyle = `rgba(4,5,18,${1 - Math.abs(p)})`; tr.fillRect(0, 0, 540, 960); },
};
const cortes = []; export const transicion = (tipo, t, antes = 0.2, despues = 0.24, o = {}) => cortes.push({ tipo, t, antes, despues, o });
// latigazo de cámara: la imagen corre y se barre
const latigos = []; export const latigo = (t, dx = 1, dy = 0, antes = 0.1, despues = 0.14) => latigos.push({ t, dx, dy, antes, despues });
const gl = document.querySelector('#gl'), bd = document.querySelector('#bd');
export function pintarCortes(t) {
  const d = devicePixelRatio; tr.setTransform(d, 0, 0, d, 0, 0); tr.clearRect(0, 0, 540, 960); for (const c of cortes) { const p = t < c.t ? (t - c.t) / c.antes : (t - c.t) / c.despues; if (p > -1 && p < 1) TR[c.tipo](p, c.o); }
  let x = 0, y = 0, b = 0; for (const l of latigos) { const p = t < l.t ? (t - l.t) / l.antes : (t - l.t) / l.despues; if (p <= -1 || p >= 1) continue; const q = p < 0 ? -((1 + p) ** 2) : (1 - p) ** 2.4; x += l.dx * q * 300; y += l.dy * q * 420; b = Math.max(b, Math.abs(q) * 44); if (l.dy) bd.setAttribute('stdDeviation', `1 ${b}`); else bd.setAttribute('stdDeviation', `${b} 1`); }
  const e = b ? 1 + (Math.abs(x) / 270 + Math.abs(y) / 480) + 0.05 : 1; gl.style.transform = b ? `translate(${x}px,${y}px) scale(${e})` : ''; gl.style.filter = b > 0.4 ? 'saturate(1.12) contrast(1.05) url(#barre)' : '';
}
export { az };
