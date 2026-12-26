// Voces (mp3 del servidor, con respaldo del navegador), música con batería, tus sonidos, el público y los efectos.
import { bateria, golpes, pulsoFirme, recorte, tempo, volumen } from './ritmo.js';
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
export const MUESTRAS = ['frenazo', 'resorte', 'disco', 'tachan', 'drama', 'trombon', 'corneta', 'caja', 'barrido', 'bum', 'platillo', 'rugido', 'fanfarria'], PUBLICO = ['risa', 'carcajadas', 'ovacion', 'abucheo', 'ternura', 'asombro'];
export class Audio3 {
  // celular: pide el sonido normal de Android y no el «rápido», que puede saltarse el camino por donde TikTok toma el audio
  constructor(config, celular = false) {
    this.config = config; const c = this.ctx = new AudioContext(celular ? { latencyHint: 'playback' } : {}), caja = a => { const g = c.createGain(); g.connect(a); return g; };
    // todo pasa por aquí: junta y aprieta el sonido, para que el live se oiga lleno y parejo sin reventar
    const tope = this.tope = c.createDynamicsCompressor(); for (const [k, v] of Object.entries({ threshold: -15, knee: 10, ratio: 3.5, attack: 0.005, release: 0.16 })) tope[k].value = v; const salida = c.createGain(); salida.gain.value = 0.86; tope.connect(salida); salida.connect(c.destination); // un poco de aire para que los golpes más fuertes no raspen
    this.fx = caja(tope); this.gente = caja(tope); this.huss = caja(tope); this.voz = c.createGain(); this.medidor = c.createAnalyser(); this.medidor.fftSize = 512; this.voz.connect(this.medidor); this.medidor.connect(tope);
    // mientras alguien habla, a la música se le quita justo la zona donde vive la voz: sigue sonando fuerte y se entiende todo
    this.hueco = c.createBiquadFilter(); this.hueco.type = 'peaking'; this.hueco.frequency.value = 1900; this.hueco.Q.value = 0.6; this.hueco.connect(tope); this.fondo = caja(this.hueco); this.salon = caja(tope); // salon: el remix del baile
    this.datos = new Uint8Array(512); this.simulada = false; this.origen = null; this.pistas = new Map(); this.listas = new Map(); this.propios = {}; this.muestras = new Map(); this.sonando = null; this.quiero = ''; this.baja = false; this.volumenes({});
  }
  // volúmenes del panel (0 a 1.5): se pueden mover en pleno live
  volumenes(v) {
    const c = Object.assign(this.config, v), t = this.ctx.currentTime, pon = (g, x) => g.gain.setTargetAtTime(x, t, 0.05);
    pon(this.voz, c.volumenVoz); pon(this.fx, c.volumenEfectos); pon(this.huss, c.volumenHuss); this.bajarMusica(this.baja); if (this.sonando?.gb) pon(this.sonando.gb, c.volumenBateria);
  }
  get activo() { return this.ctx.state === 'running'; }
  activar() { return this.ctx.resume(); }
  // Risas, aplausos y sonidos de comedia (public/efectos)
  muestra(n) { if (!this.muestras.has(n)) this.muestras.set(n, fetch(`/efectos/${n}.mp3`).then(r => { if (!r.ok) throw new Error('sin efecto'); return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => null)); return this.muestras.get(n); }
  async tocar(n, bus, vol = 1, espera = 0) { if (!this.activo) return null; const t = this.ctx.currentTime + espera, b = await this.muestra(n); if (!b) return null; const o = this.ctx.createBufferSource(), g = this.ctx.createGain(); o.buffer = b; g.gain.value = vol; o.connect(g).connect(bus); o.start(Math.max(t, this.ctx.currentTime)); return { o, g }; }
  // el público del estudio: una reacción a la vez
  async publico(n, vol = 1) { const antes = this.sala; this.sala = null; if (antes) { const t = this.ctx.currentTime; antes.g.gain.setTargetAtTime(0, t, 0.08); antes.o.stop(t + 0.5); } this.sala = await this.tocar(n, this.gente, vol); }
  // Música de fondo en bucle: cambia de pista con un fundido y baja sola cuando alguien habla
  pista(n) { if (!this.pistas.has(n)) this.pistas.set(n, fetch(`/musica/${encodeURIComponent(n)}`).then(r => { if (!r.ok) throw new Error('sin música'); return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).then(b => ({ b, k: this.parejo(b) })).catch(() => null)); return this.pistas.get(n); }
  parejo(b) { return Math.min(3.5, Math.max(0.25, 0.2 / (volumen(b.getChannelData(0), b.sampleRate) || 0.2))); } // todas las músicas quedan igual de fuertes
  // Tus sonidos (carpeta mis-sonidos o panel): fondo, cambio y baile. Se recortan, se emparejan de volumen y el fondo se une sin corte
  cargarPropios() { return this.cargando = this.leerPropios(); }
  async leerPropios() {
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
      const d = b.getChannelData(0); nuevos[n] = { b, k: this.parejo(b) * (a.volumen ?? 1), ...(n === 'cambio' ? { golpes: golpes(d, sr) } : n === 'baile' ? { ...tempo(d, sr), golpes: golpes(d, sr, 99) } : {}) };
    } catch (e) { console.warn('No se pudo usar', a.archivo, e.message); }
    // si la canción de fondo lleva un pulso parejo, se le suma una batería que calza con ella y todos se mueven a ese ritmo
    if (nuevos.fondo) { const { b } = nuevos.fondo, ritmo = pulsoFirme(b.getChannelData(0), b.sampleRate); if (ritmo) { nuevos.fondo.ritmo = ritmo; nuevos.fondo.bateria = this.ctx.createBuffer(1, b.length, b.sampleRate); nuevos.fondo.bateria.getChannelData(0).set(bateria(b.duration, b.sampleRate, ritmo).subarray(0, b.length)); } }
    this.propios = nuevos; return nuevos;
  }
  propia(n) { return n === 'principal' ? this.propios.fondo : n === 'fiesta' ? this.propios.fondo : n === 'baile' ? this.propios.baile : null; }
  // cuántos pulsos dura el baile y a qué velocidad va
  get baile() { const p = this.propios.baile; if (!p) return { bpm: BPM, desfase: 0, pulsos: PULSOS }; return { bpm: p.bpm, desfase: p.desfase, pulsos: Math.max(8, Math.floor((p.b.duration - p.desfase) * p.bpm / 60 / 4 + 0.1) * 4), golpes: p.golpes }; }
  async musica(n, corte = false, otra = false) {
    this.quiero = n; await this.cargando; if (!this.activo || this.quiero !== n) return;
    const p = this.propia(n) || await this.pista(`${n}.ogg`), b = p?.b; if (!b || this.quiero !== n || (this.sonando?.n === n && !otra)) return;
    const c = this.ctx, t = c.currentTime, v = this.sonando, vel = n === 'fiesta' && p === this.propios.fondo ? 1.1 : 1; // en la hora feliz la misma canción va más rápido
    if (v?.o.buffer === b) { v.pos = this.posicion(); v.t = t; v.vel = vel; v.n = n; for (const o of [v.o, v.ob]) o?.playbackRate.setValueAtTime(vel, t); return; }
    const nivel = p.k, entra = corte ? 0.02 : 0.7, bus = n === 'baile' ? this.salon : this.fondo, pon = (buf, k) => { const o = c.createBufferSource(), g = c.createGain(); o.buffer = buf; o.loop = true; o.playbackRate.value = vel; o.connect(g).connect(bus); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + entra); o.start(t); return [o, g]; };
    const [o, g] = pon(b, nivel), [ob, gb] = p.bateria ? pon(p.bateria, this.config.volumenBateria) : []; this.sonando = { n, p, o, g, ob, gb, t, pos: 0, vel, nivel };
    if (v) for (const [x, y, k] of [[v.o, v.g, v.nivel], [v.ob, v.gb, this.config.volumenBateria]]) if (x) { y.gain.cancelScheduledValues(t); y.gain.setValueAtTime(k, t); y.gain.linearRampToValueAtTime(0, t + (corte ? 0.1 : 0.7)); x.stop(t + 0.8); }
  }
  posicion() { const s = this.sonando; return s.pos + (this.ctx.currentTime - s.t) * s.vel; }
  // en qué pulso va el baile (null si no está sonando)
  pulso() { const { bpm, desfase } = this.baile; return this.sonando?.n === 'baile' && this.activo ? (this.ctx.currentTime - this.sonando.t - desfase) * bpm / 60 : null; }
  // en qué pulso va la música de fondo: todos se mueven a ese ritmo (null si no lleva un pulso claro)
  get ritmo() { const s = this.sonando, r = s?.p.ritmo; if (!this.activo || !r) return null; return ((this.posicion() % s.o.buffer.duration) - r.desfase) * r.bpm / 60; }
  bajarMusica(si) {
    this.baja = si; const t = this.ctx.currentTime, k = si ? 0.05 : 0.22; this.fondo.gain.setTargetAtTime(this.config.volumenMusica * (si ? this.config.musicaAlHablar : 1), t, k); this.salon.gain.setTargetAtTime(this.config.volumenBaile * (si ? 0.7 : 1), t, k);
    this.hueco.gain.setTargetAtTime(si ? -7 : 0, t, k); this.gente.gain.setTargetAtTime(this.config.volumenPublico * (si ? 0.6 : 1), t, k);
  }
  // El sonido de "cambia el carrito". Devuelve en qué segundos golpea, para que los letreros salten a la vez
  cambio() {
    const p = this.propios.cambio, marcas = p?.golpes.length ? p.golpes : [0, 0.245, 0.44, 0.98, 1.225, 1.42]; if (!this.activo) return marcas;
    Promise.resolve(p || this.pista('pasa.ogg')).then(q => { if (!q) return; const o = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = q.k * 1.4; o.buffer = q.b; o.connect(g).connect(this.huss); o.start(this.ctx.currentTime); }); return marcas;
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
    const listo = propia ? audio : sinSilencios(this.ctx, audio), fuerza = Math.min(3, Math.max(0.5, 0.15 / (volumen(listo.getChannelData(0), listo.sampleRate) || 0.15))); // todas las voces quedan igual de fuertes
    return { audio: listo, fuerza, k: this.perfil(rol)[propia ? 'agudo' : 'deforma'] || 1 };
  }
  // "deforma" (voz gratis) y "agudo" (ElevenLabs) aceleran o frenan la grabación: más de 1 suena a ardilla, menos de 1 a gigante
  perfil(rol) { const v = this.config.voces?.[rol.replace(/\d+$/, '')]; return (Array.isArray(v) ? v[Number(rol.match(/\d+$/) || 0) % v.length] : v) || {}; }
  callar() { try { this.origen?.stop(this.ctx.currentTime); } catch { /* ya terminó */ } globalThis.speechSynthesis?.cancel(); }
  async decir(rol, texto, alEmpezar = () => {}) {
    const minimo = 900 + texto.length * 58;
    if (this.activo) try {
      const { audio, k, fuerza } = await this.cargar(rol, texto), g = this.ctx.createGain(); g.gain.value = fuerza; g.connect(this.voz);
      const o = this.origen = this.ctx.createBufferSource(); o.buffer = audio; o.playbackRate.value = k; o.connect(g); alEmpezar(audio.duration / k);
      o.start(this.ctx.currentTime); await new Promise(r => { o.onended = r; setTimeout(r, audio.duration * 1000 / k + 40); }); return;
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
  efecto(n, vol = 1, espera = 0) {
    if (!this.activo || !n) return; if (MUESTRAS.includes(n)) return void this.tocar(n, this.fx, vol * 1.5, espera);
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
      helice: () => { for (let i = 0; i < 42; i++) { this.ruido(0.075, 620, 0.5, i * 0.082); if (i % 2) this.tono(74, 52, 0.07, 'triangle', 0.16, i * 0.082); } }, // unos 3.4 segundos
      fuegos: () => { this.tono(520, 1900, 0.42, 'sine', 0.07); this.ruido(1.1, 2600, 0.55, 0.42); this.tono(95, 34, 0.6, 'sine', 0.5, 0.42); for (let i = 0; i < 7; i++) this.ruido(0.04, 7000, 0.22, 0.62 + Math.random() * 0.6); },
      llaves: () => { for (let i = 0; i < 6; i++) this.tono(2600 + Math.random() * 1500, 2400, 0.12, 'triangle', 0.1, i * 0.07); },
      claxon: () => { for (const c of [0, 0.2, 0.4, 0.75]) { this.tono(262, 260, c === 0.75 ? 0.5 : 0.15, 'sawtooth', 0.15, c); this.tono(330, 328, c === 0.75 ? 0.5 : 0.15, 'sawtooth', 0.13, c); } },
      oveja: () => { for (let i = 0; i < 7; i++) this.tono(430 - i * 8, 395 - i * 8, 0.1, 'sawtooth', 0.15, i * 0.085); },
      gallina: () => { [0, 0.16, 0.32].forEach(c => this.tono(620, 480, 0.08, 'square', 0.12, c)); this.tono(700, 980, 0.3, 'square', 0.12, 0.5); },
      vaca: () => this.tono(170, 120, 1.1, 'sawtooth', 0.28), cerdo: () => [0, 0.2].forEach(c => this.tono(180, 260, 0.14, 'sawtooth', 0.25, c)),
    })[n]?.();
  }
}
