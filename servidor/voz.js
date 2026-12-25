// Voces neuronales en español (Microsoft Edge "Leer en voz alta", gratis y sin clave).
// Cada frase se genera una sola vez y queda guardada como mp3 en datos/voces.
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const escaparXml = t => t.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

const num = t => Number.parseInt(t, 10) || 0, conSigno = (n, u) => `${n < 0 ? '' : '+'}${n}${u}`;
// Voz "actuada": cada oración cambia de tono y ritmo según sea grito, pregunta o comentario seco
export function actuar(v, texto) {
  if (!v.actuada) return [{ texto, rate: v.velocidad, pitch: v.tono }];
  const oraciones = (texto.match(/[^.!?…]+[.!?…]*/g) || [texto]).map(t => t.trim()).filter(t => /[\p{L}\p{N}]/u.test(t));
  return (oraciones.length ? oraciones : [texto]).map(t => {
    const [r, p] = t.endsWith('!') ? [12, 45] : t.endsWith('?') ? [-6, 65] : t.endsWith('…') || t.endsWith('...') ? [-22, -10] : [-4, -12];
    return { texto: t, rate: conSigno(num(v.velocidad) + r, '%'), pitch: conSigno(num(v.tono) + p, 'Hz') };
  });
}

export class Voces {
  // eleven: { clave, frases, grabadas } solo hace falta si una voz usa ElevenLabs
  constructor(carpeta, voces, eleven = {}) {
    this.voces = voces;
    this.eleven = { frases: new Set(), url: 'https://api.elevenlabs.io', ...eleven };
    this.fijas = path.join(carpeta, 'voces');
    this.temporales = path.join(carpeta, 'voces-chat');
    rmSync(this.temporales, { recursive: true, force: true }); // lo dicho por espectadores no se conserva
    mkdirSync(this.fijas, { recursive: true });
    mkdirSync(this.temporales, { recursive: true });
    this.enCurso = new Map();
    this.pausaHasta = 0;
  }

  // "espectador3" usa la voz número 3 de la lista de espectadores
  perfil(rol) {
    const [, base, n] = /^([a-z]+)(\d*)$/.exec(rol || '') || [];
    if (!Object.hasOwn(this.voces, base || '')) return null;
    const v = this.voces[base];
    return Array.isArray(v) ? v[Number(n || 0) % v.length] : v;
  }

  // ElevenLabs cobra por letra: solo graba las frases de this.eleven.frases, una sola vez
  perfilEleven(rol) { const v = this.perfil(rol); return v.elevenlabs ? { elevenlabs: v.elevenlabs, modelo: v.modelo, estilo: v.estilo } : null; }
  puedePagar(texto) { return Boolean(this.eleven.clave) && this.eleven.frases.has(texto) && Date.now() >= (this.elevenHasta || 0); }

  ruta(rol, texto, v = this.perfil(rol)) {
    const nombre = (v.elevenlabs ? 'el-' : '') + createHash('sha1').update(JSON.stringify([v, texto])).digest('hex') + '.mp3';
    return path.join(/^(espectador|locutor)/.test(rol) ? this.temporales : this.fijas, nombre);
  }

  async obtener(rol, texto) {
    if (!this.perfil(rol)) throw new Error('rol desconocido');
    const pagada = this.perfilEleven(rol);
    if (pagada) {
      const propia = this.ruta(rol, texto, pagada), lista = path.join(this.eleven.grabadas || this.fijas, path.basename(propia));
      if (existsSync(lista)) return lista;
      if (existsSync(propia)) return propia;
      if (this.enCurso.has(propia)) return this.enCurso.get(propia);
      if (this.puedePagar(texto)) {
        const tarea = this.generarEleven(pagada, texto, propia).finally(() => this.enCurso.delete(propia));
        this.enCurso.set(propia, tarea);
        try { return await tarea; } catch (e) { this.elevenHasta = Date.now() + 60000; console.error(`ElevenLabs: ${e.message}. Se usa la voz gratis.`); }
      }
    }
    const { elevenlabs, modelo, estilo, ...v } = this.perfil(rol);
    const archivo = this.ruta(rol, texto, v);
    if (existsSync(archivo)) return archivo;
    if (this.enCurso.has(archivo)) return this.enCurso.get(archivo);
    if (Date.now() < this.pausaHasta) throw new Error('servicio de voz en pausa');
    const tarea = this.generar(v, texto, archivo)
      .catch(e => { this.pausaHasta = Date.now() + 15000; throw e; })
      .finally(() => this.enCurso.delete(archivo));
    this.enCurso.set(archivo, tarea);
    return tarea;
  }

  async generarEleven(v, texto, archivo) {
    const r = await fetch(`${this.eleven.url}/v1/text-to-speech/${encodeURIComponent(v.elevenlabs)}?output_format=mp3_44100_128`, {
      method: 'POST', signal: AbortSignal.timeout(40000), headers: { 'xi-api-key': this.eleven.clave, 'content-type': 'application/json' },
      body: JSON.stringify({ text: v.estilo ? `${v.estilo} ${texto}` : texto, model_id: v.modelo || 'eleven_v3' }),
    });
    if (!r.ok) throw new Error(`respondió ${r.status}`);
    const audio = Buffer.from(await r.arrayBuffer());
    if (audio.length < 500) throw new Error('la voz llegó vacía');
    await writeFile(archivo + '.tmp', audio); await rename(archivo + '.tmp', archivo);
    return archivo;
  }

  async generar(v, texto, archivo) {
    const tts = new MsEdgeTTS({ connectionTimeoutMs: 6000, synthesisTimeoutMs: 12000 });
    try {
      await tts.setMetadata(v.voz, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      let partes = [];
      const leer = async ({ texto: t, rate, pitch }) => {
        const { audioStream } = tts.toStream(escaparXml(t), { rate, pitch });
        for await (const p of audioStream) partes.push(p);
      };
      try { for (const trozo of actuar(v, texto)) await leer(trozo); } catch (e) {
        if (!v.actuada) throw e;
        partes = []; // si falla una oración suelta, se graba la frase entera sin actuar
        await tts.setMetadata(v.voz, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
        await leer({ texto, rate: v.velocidad, pitch: v.tono });
      }
      const audio = Buffer.concat(partes);
      if (audio.length < 500) throw new Error('la voz llegó vacía');
      await writeFile(archivo + '.tmp', audio);
      await rename(archivo + '.tmp', archivo);
      return archivo;
    } finally { tts.close(); }
  }
}

// Las claves viven en clave-elevenlabs.txt y clave-gemini.txt, que git ignora
export function leerClave(raiz, nombre) {
  try { return readFileSync(path.join(raiz, `clave-${nombre}.txt`), 'utf8').trim(); } catch { return ''; }
}

// "frasesElevenLabs": ["todas"], o solo algunos grupos de frases.json. Lo que escribe el chat nunca gasta créditos
export const frasesPagadas = (frases, grupos = []) => new Set(frasesFijas(Object.fromEntries((grupos.includes('todas') ? Object.keys(frases) : grupos).filter(g => Object.hasOwn(frases, g)).map(g => [g, frases[g]]))).map(f => f[1]));

// Todas las frases fijas con el rol que las dice
export function frasesFijas(frases) {
  const lista = [];
  const recorrer = (valor, rol) => {
    if (typeof valor === 'string') lista.push([rol, valor]);
    else if (Array.isArray(valor)) valor.forEach(v => recorrer(v, rol));
    else for (const [k, v] of Object.entries(valor)) if (!['palabras', 'final', 'prioridad', 'siempreAprueba', 'reaccion', 'corto', 'pregunta', 'oficios'].includes(k)) recorrer(v, /^(pipo[A-Z]|ayudante(Responde|Si|No|Likes|Relleno|Llama|Salvar)$)/.test(k) ? 'ayudante' : rol);
  };
  const { personaSi = [], personaNo = [], ...resto } = frases;
  recorrer(resto, 'jefe');
  for (const rol of ['persona0', 'persona1']) recorrer([...personaSi, ...personaNo], rol);
  return lista;
}
