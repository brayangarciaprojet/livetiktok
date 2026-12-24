// Reglas del juego, sin gráficos (se prueban con "npm test").
export const limpiar = t => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const palabras = t => ` ${limpiar(t).replace(/[^a-z0-9ñ]+/g, ' ').trim()} `;

export function filtrarMensaje(texto, config) {
  const t = String(texto).replace(/[\p{C}«»]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (t.replace(/[^\p{L}\p{N}]/gu, '').length < config.minimoLetrasMotivo) return null;
  if (/(\d[\s().+-]*){7,}/.test(t)) return null;                              // teléfonos
  if (/https?:|www\.|\b[\w-]+\.(com|net|org|pe|mx|xyz|link|me|ly|gg)\b/i.test(t)) return null; // enlaces
  const p = palabras(t);
  if (config.palabrasBloqueadas.some(b => p.includes(palabras(b)))) return null;
  return t.length > 90 ? t.slice(0, 88).trimEnd() + '…' : t;
}

export function nombreSeguro(nombre, config) {
  const n = String(nombre).replace(/\p{C}/gu, '').trim().slice(0, 24);
  const p = palabras(n);
  return !n || config.palabrasBloqueadas.some(b => p.includes(palabras(b))) || /(\d[\s().+-]*){7,}/.test(n) ? 'Espectador' : n;
}

// Regla de un regalo: primero por nombre; si no, la más alta que alcance su precio
export function reglaRegalo(monedas, reglas, nombre = '') {
  const n = limpiar(nombre).trim();
  const exacta = n && reglas.find(r => r.nombres?.some(x => limpiar(x) === n));
  if (exacta) return exacta;
  return reglas.filter(r => monedas >= r.desdeMonedas).sort((a, b) => b.desdeMonedas - a.desdeMonedas)[0] || null;
}

export class Fila {
  constructor(maximo = 400, placa = 1348) { this.personas = []; this.maximo = maximo; this.placa = placa; }
  indice(id) { return this.personas.findIndex(p => p.id === id); }

  entrar(usuario, motivo) {
    const i = this.indice(usuario.id);
    if (i >= 0) {
      const p = this.personas[i];
      if (motivo && !p.motivo) p.motivo = motivo;
      return p;
    }
    // Con la fila llena se ignoran chats, pero nunca a quien envió un regalo
    if (motivo && this.personas.length >= this.maximo) return null;
    const p = { ...usuario, motivo: motivo || '', placa: this.placa++ };
    this.personas.push(p);
    return p;
  }

  mover(id, destino) {
    const i = this.indice(id);
    if (i < 0) return 0;
    const d = Math.max(0, destino);
    if (d >= i) return 0;
    this.personas.splice(d, 0, this.personas.splice(i, 1)[0]);
    return i - d;
  }
  adelantar(id, puestos) { return this.mover(id, this.indice(id) - puestos); }
  primero(id) { return this.mover(id, 0); }
  siguiente() { return this.personas.shift() || null; }
  vaciar(excepto) {
    const fuera = this.personas.filter(p => p.id !== excepto);
    this.personas = this.personas.filter(p => p.id === excepto);
    return fuera;
  }
}

export const azar = lista => lista[Math.floor(Math.random() * lista.length)];

const temaDe = (motivo, frases) => { const p = palabras(motivo); return frases.porTema.find(t => t.palabras.some(w => p.includes(palabras(w)))); };

export const FINALES = ['animal', 'carcel', 'guante', 'cerdo', 'banos'];
// Qué le pasa a un rechazado: lo propio de su tema o uno al azar
export function elegirFinal(motivo, frases, r = Math.random()) {
  const f = temaDe(motivo, frases)?.final;
  if (f && r < 0.6) return f;
  const k = f ? (r - 0.6) / 0.4 : r;
  return k < 0.3 ? 'animal' : k < 0.62 ? 'carcel' : k < 0.84 ? 'guante' : k < 0.92 ? 'cerdo' : 'banos';
}

export function fraseVeredicto(motivo, aprobado, frases) {
  const clave = aprobado ? 'aprobado' : 'rechazado';
  const tema = temaDe(motivo, frases);
  return azar(tema && Math.random() < 0.7 ? tema[clave] : frases[clave]);
}
