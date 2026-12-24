// Voces (mp3 del servidor, con respaldo del navegador), música, tus sonidos y efectos sintetizados.
import { golpes, recorte, tempo, volumen } from './ritmo.js';
import { BPM, PULSOS } from './baile.js';
const esperar = ms => new Promise(r => setTimeout(r, ms));
// Quita los silencios largos que deja el servicio entre oraciones
export function sinSilencios(ctx, audio) {
  const d = audio.getChannelData(0), sr = audio.sampleRate, n = Math.round(sr * 0.01), tope = 14, tramos = []; let quietos = tope, total = 0;
  for (let i = 0; i < d.length; i += n) {
    const fin = Math.min(d.length, i + n); let m = 0; for (let j = i; j < fin; j++) m = Math.max(m, Math.abs(d[j]));
    quietos = m < 0.012 ? quietos + 1 : 0; if (quietos <= tope) { tramos.push([i, fin]); total += fin - i; }
  }
  if (!total) return audio;
  const b = ctx.createBuffer(1, total, sr), s = b.getChannelData(0); let k = 0;
  for (const [a, z] of tramos) { s.set(d.subarray(a, z), k); k += z - a; }
  return b;
}
export class Audio3 {
  constructor(config) { this.config = config; this.ctx = new AudioContext(); this.fx = this.ctx.createGain(); this.fx.gain.value = config.volumenEfectos; this.fx.connect(this.ctx.destination); this.medidor = this.ctx.createAnalyser(); this.medidor.fftSize = 512; this.voz = this.ctx.createGain(); this.voz.gain.value = config.volumenVoz; this.voz.connect(this.medidor); this.medidor.connect(this.ctx.destination); this.datos = new Uint8Array(512); this.simulada = false; this.origen = null; this.fondo = this.ctx.createGain(); this.fondo.gain.value = config.volumenMusica ?? 0; this.fondo.connect(this.ctx.destination); this.pistas = new Map(); this.listas = new Map(); this.propios = {}; this.sonando = null; this.quiero = ''; }
  get activo() { return this.ctx.state === 'running'; }
  activar() { return this.ctx.resume(); }
  // Música de fondo en bucle: cambia de pista con un fundido y baja sola cuando alguien habla
  pista(n) { if (!this.pistas.has(n)) this.pistas.set(n, fetch(`/musica/${encodeURIComponent(n)}`).then(r => { if (!r.ok) throw new Error('sin música'); return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => null)); return this.pistas.get(n); }
  // Tus sonidos (carpeta mis-sonidos o panel): fondo, cambio y baile. Se recortan, se emparejan de volumen y el fondo se une sin corte
  async cargarPropios() {
    const lista = await fetch('/sonidos.json', { cache: 'no-store' }).then(r => r.json()).catch(() => ({})), nuevos = {};
    for (const [n, a] of Object.entries(lista)) try {
      const todo = await this.ctx.decodeAudioData(await fetch(`/sonidos/${encodeURIComponent(a.archivo)}?v=${a.version}`).then(r => r.arrayBuffer())), sr = todo.sampleRate, [i0, f0] = recorte(todo.getChannelData(0), sr);
      const ini = a.inicio > 0 ? Math.min(a.inicio, todo.duration - 0.2) : i0, largo = { cambio: 3.5, baile: 20 }[n] || 600, fin = Math.min(a.dura > 0 ? ini + a.dura : Math.min(f0, ini + largo), todo.duration);
      const x0 = Math.round(ini * sr), x1 = Math.round(fin * sr), une = n === 'fondo' ? Math.min(sr, Math.floor((x1 - x0) * 0.08)) : 0, b = this.ctx.createBuffer(todo.numberOfChannels, x1 - x0 - une, sr);
      for (let c = 0; c < b.numberOfChannels; c++) {
        const de = todo.getChannelData(c), a2 = b.getChannelData(c); a2.set(de.subarray(x0, x1 - une));
        for (let k = 0; k < une; k++) { const q = k / une * Math.PI / 2; a2[k] = de[x0 + k] * Math.sin(q) + de[x1 - une + k] * Math.cos(q); } // el final se funde con el comienzo
        if (!une) for (let k = 0, m = Math.min(a2.length, Math.round(sr * 0.06)); k < m; k++) a2[a2.length - 1 - k] *= k / m;
      }
      const d = b.getChannelData(0); nuevos[n] = { b, k: Math.min(3.5, Math.max(0.25, 0.2 / (volumen(d, sr) || 0.2))) * (a.volumen ?? 1), ...(n === 'cambio' ? { golpes: golpes(d, sr) } : n === 'baile' ? { ...tempo(d, sr), golpes: golpes(d, sr, 99) } : {}) };
    } catch (e) { console.warn('No se pudo usar', a.archivo, e.message); }
    this.propios = nuevos; return nuevos;
  }
  propia(n) { return n === 'principal' ? this.propios.fondo : n === 'fiesta' ? this.propios.fondo : n === 'baile' ? this.propios.baile : null; }
  // cuántos pulsos dura el baile y a qué velocidad va
  get baile() { const p = this.propios.baile; if (!p) return { bpm: BPM, desfase: 0, pulsos: PULSOS }; return { bpm: p.bpm, desfase: p.desfase, pulsos: Math.max(8, Math.floor((p.b.duration - p.desfase) * p.bpm / 60 / 4 + 0.1) * 4), golpes: p.golpes }; }
  async musica(n, corte = false, otra = false) {
    this.quiero = n; if (!this.activo || !this.config.volumenMusica) return;
    const p = this.propia(n), b = p?.b || await this.pista(`${n}.ogg`); if (!b || this.quiero !== n || (this.sonando?.n === n && !otra)) return; if (this.sonando?.o.buffer === b) { this.sonando.n = n; return; }
    const t = this.ctx.currentTime, g = this.ctx.createGain(), o = this.ctx.createBufferSource(), v = this.sonando, nivel = (p?.k ?? 1) * (n === 'baile' ? (this.config.volumenBaile ?? 0.5) / this.config.volumenMusica : 1); o.buffer = b; o.loop = true; o.connect(g).connect(this.fondo); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(nivel, t + (corte ? 0.02 : 0.7)); o.start(); this.sonando = { n, o, g, t };
    if (v) { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + (corte ? 0.1 : 0.7)); v.o.stop(t + 0.8); }
  }
  // en qué pulso va el baile (null si no está sonando)
  pulso() { const { bpm, desfase } = this.baile; return this.sonando?.n === 'baile' && this.activo ? (this.ctx.currentTime - this.sonando.t - desfase) * bpm / 60 : null; }
  bajarMusica(si) { this.fondo.gain.setTargetAtTime((this.config.volumenMusica || 0) * (si ? 0.38 : 1), this.ctx.currentTime, si ? 0.08 : 0.35); }
  // El sonido de "cambia el carrito". Devuelve en qué segundos golpea, para que los letreros salten a la vez
  cambio() {
    const p = this.propios.cambio, marcas = p?.golpes.length ? p.golpes : [0, 0.245, 0.44, 0.98, 1.225, 1.42]; if (!this.activo) return marcas;
    Promise.resolve(p ? p.b : this.pista('pasa.ogg')).then(b => { if (!b) return; const o = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = (this.config.volumenHuss ?? 0.8) * (p ? p.k * 1.4 : 1); o.buffer = b; o.connect(g).connect(this.ctx.destination); this.bajarMusica(true); o.onended = () => this.bajarMusica(false); o.start(); }); return marcas;
  }
  nivel(t) {
    if (this.simulada) return 0.25 + 0.35 * Math.abs(Math.sin(t * 11)) * (0.5 + 0.5 * Math.sin(t * 4.3));
    this.medidor.getByteTimeDomainData(this.datos); let s = 0; for (const v of this.datos) s += (v - 128) ** 2;
    return Math.min(1, Math.sqrt(s / this.datos.length) / 26);
  }
  // pide una voz por adelantado, para que no haya silencio cuando le toque hablar
  preparar(rol, texto) { const c = rol + texto; if (!this.activo || this.listas.has(c)) return; const q = this.traer(rol, texto); q.catch(() => this.listas.delete(c)); this.listas.set(c, q); if (this.listas.size > 8) this.listas.delete(this.listas.keys().next().value); }
  cargar(rol, texto) { const c = rol + texto, q = this.listas.get(c); this.listas.delete(c); return q || this.traer(rol, texto); }
  async traer(rol, texto) {
    const r = await fetch(`/voz?rol=${rol}&texto=${encodeURIComponent(texto)}`, { signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error('sin voz');
    const propia = r.headers.get('x-voz') === 'elevenlabs', audio = await this.ctx.decodeAudioData(await r.arrayBuffer());
    return propia ? { audio, k: this.perfil(rol).agudo || 1 } : { audio: sinSilencios(this.ctx, audio), k: this.perfil(rol).deforma || 1 };
  }
  // "deforma" (voz gratis) y "agudo" (ElevenLabs) aceleran o frenan la grabación: más de 1 suena a ardilla, menos de 1 a gigante
  perfil(rol) { const v = this.config.voces?.[rol.replace(/\d+$/, '')]; return (Array.isArray(v) ? v[Number(rol.match(/\d+$/) || 0) % v.length] : v) || {}; }
  callar() { try { this.origen?.stop(); } catch { /* ya terminó */ } globalThis.speechSynthesis?.cancel(); }
  async decir(rol, texto, alEmpezar = () => {}) {
    const minimo = 900 + texto.length * 58;
    if (this.activo) try {
      const { audio, k } = await this.cargar(rol, texto);
      const o = this.origen = this.ctx.createBufferSource(); o.buffer = audio; o.playbackRate.value = k; o.connect(this.voz); alEmpezar(audio.duration / k);
      const fin = new Promise(r => { o.onended = r; }); o.start();
      await Promise.race([fin, esperar(audio.duration * 1000 / k + 800)]); return;
    } catch { /* se usa el respaldo */ }
    alEmpezar(minimo / 1000); this.simulada = true;
    try {
      const voces = this.activo ? (globalThis.speechSynthesis?.getVoices() || []).filter(v => v.lang.startsWith('es')) : [];
      if (!voces.length) return void await esperar(minimo);
      const u = new SpeechSynthesisUtterance(texto); const n = Number(rol.match(/\d+$/) || 0); u.voice = voces[({ jefe: 0, ayudante: 1 }[rol] ?? 2 + n) % voces.length]; u.lang = u.voice.lang; u.pitch = { jefe: 0.65, ayudante: 1.4 }[rol] ?? 0.6 + (n * 7 % 10) * 0.13; u.rate = 1.1; u.volume = this.config.volumenVoz;
      await Promise.race([new Promise(r => { u.onend = u.onerror = r; speechSynthesis.speak(u); }), esperar(minimo * 2.2)]);
    } finally { this.simulada = false; }
  }
  tono(f0, f1, dur, tipo = 'sine', vol = 0.4, cuando = 0) { const t = this.ctx.currentTime + cuando, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(this.fx); o.start(t); o.stop(t + dur + 0.05); }
  ruido(dur, frec, vol = 0.6, cuando = 0) { const t = this.ctx.currentTime + cuando, n = Math.ceil(this.ctx.sampleRate * dur), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(frec, t); f.frequency.exponentialRampToValueAtTime(90, t + dur); g.gain.value = vol; s.connect(f).connect(g).connect(this.fx); s.start(t); }
  efecto(n) {
    if (!this.activo) return;
    ({
      sello: () => { this.ruido(0.18, 900, 1); this.tono(150, 50, 0.2, 'triangle', 0.8); },
      mazo: () => { this.tono(420, 160, 0.1, 'square', 0.25); this.ruido(0.1, 2500, 0.6); },
      magia: () => { this.ruido(0.8, 3500, 0.8); [880, 1174, 1568, 2093].forEach((f, i) => this.tono(f, f * 1.05, 0.35, 'sine', 0.18, i * 0.07)); },
      explosion: () => { this.ruido(1.5, 1600, 1.3); this.tono(110, 28, 1.1, 'sine', 1); },
      bocina: () => { for (const c of [0, 0.24]) { this.tono(392, 388, 0.17, 'sawtooth', 0.16, c); this.tono(494, 490, 0.17, 'sawtooth', 0.14, c); } },
      aprobado: () => [523, 659, 784, 1047].forEach((f, i) => this.tono(f, f, 0.28, 'triangle', 0.35, i * 0.09)),
      reja: () => { this.ruido(0.35, 5000, 0.9); this.tono(240, 90, 0.5, 'square', 0.3); this.tono(620, 500, 0.6, 'triangle', 0.25); },
      caida: () => this.tono(1100, 140, 0.9, 'sine', 0.35),
      golpe: () => { this.ruido(0.22, 1800, 1.2); this.tono(190, 45, 0.3, 'square', 0.6); this.tono(300, 1500, 0.7, 'sine', 0.25, 0.1); },
      escaner: () => [0, 0.25, 0.5, 0.75].forEach(c => this.tono(1500, 1500, 0.07, 'sine', 0.2, c)),
      fallo: () => [[311, 294], [294, 277], [277, 262], [262, 175]].forEach(([a, b], i) => { this.tono(a, b, i === 3 ? 0.85 : 0.24, 'sawtooth', 0.17, i * 0.27); this.tono(a * 1.005, b, i === 3 ? 0.85 : 0.24, 'square', 0.06, i * 0.27); }),
      silbato: () => { for (let i = 0; i < 9; i++) this.tono(i % 2 ? 2350 : 2620, i % 2 ? 2620 : 2350, 0.045, 'triangle', 0.16, i * 0.042); },
      beso: () => { this.tono(700, 2100, 0.13, 'sine', 0.22); this.ruido(0.05, 5000, 0.2, 0.1); },
      foto: () => { this.ruido(0.05, 7000, 0.7); this.ruido(0.07, 5000, 0.5, 0.09); },
      tic: () => this.tono(1250, 1100, 0.05, 'square', 0.12),
      error: () => [0, 0.22].forEach(c => this.tono(160, 150, 0.18, 'sawtooth', 0.4, c)),
      burbujas: () => { for (let i = 0; i < 9; i++) this.tono(400 + Math.random() * 500, 1100 + Math.random() * 500, 0.09, 'sine', 0.16, i * 0.13); },
      alarma: () => { for (let i = 0; i < 4; i++) this.tono(500, 950, 0.45, 'sawtooth', 0.14, i * 0.5); },
      galaxia: () => { for (let i = 0; i < 12; i++) this.tono(300 * 1.13 ** i, 330 * 1.13 ** i, 0.4, 'sine', 0.13, i * 0.11); },
      turbo: () => { this.ruido(0.9, 4200, 0.5); this.tono(120, 620, 0.9, 'sawtooth', 0.13); },
      pop: () => { this.tono(340, 980, 0.09, 'sine', 0.35); this.tono(900, 1500, 0.07, 'sine', 0.14, 0.05); },
      papel: () => { this.ruido(0.12, 6000, 0.4); this.ruido(0.1, 5000, 0.35, 0.12); },
      ladrido: () => [0, 0.19].forEach(c => { this.tono(520, 210, 0.11, 'sawtooth', 0.2, c); this.ruido(0.07, 1800, 0.3, c); }),
      redoble: () => { for (let i = 0; i < 20; i++) this.ruido(0.05, 1500, 0.12 + i * 0.012, i * 0.05); },
      regalo: () => [988, 1319].forEach((f, i) => this.tono(f, f, 0.25, 'sine', 0.3, i * 0.08)),
      motor: () => this.tono(60, 150, 1.3, 'sawtooth', 0.14),
      oveja: () => { for (let i = 0; i < 7; i++) this.tono(430 - i * 8, 395 - i * 8, 0.1, 'sawtooth', 0.15, i * 0.085); },
      gallina: () => { [0, 0.16, 0.32].forEach(c => this.tono(620, 480, 0.08, 'square', 0.12, c)); this.tono(700, 980, 0.3, 'square', 0.12, 0.5); },
      vaca: () => this.tono(170, 120, 1.1, 'sawtooth', 0.28), cerdo: () => [0, 0.2].forEach(c => this.tono(180, 260, 0.14, 'sawtooth', 0.25, c)),
    })[n]?.();
  }
}
