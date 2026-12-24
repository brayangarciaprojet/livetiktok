// Voces neuronales en español (Microsoft Edge "Leer en voz alta", gratis y sin clave).
// Cada frase se genera una sola vez y queda guardada como mp3 en datos/voces.
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, rmSync } from 'node:fs';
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
  constructor(carpeta, voces) {
    this.voces = voces;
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

  ruta(rol, texto) {
    const v = this.perfil(rol);
    const nombre = createHash('sha1').update(JSON.stringify([v, texto])).digest('hex') + '.mp3';
    return path.join(rol.startsWith('espectador') ? this.temporales : this.fijas, nombre);
  }

  async obtener(rol, texto) {
    if (!this.perfil(rol)) throw new Error('rol desconocido');
    const archivo = this.ruta(rol, texto);
    if (existsSync(archivo)) return archivo;
    if (this.enCurso.has(archivo)) return this.enCurso.get(archivo);
    if (Date.now() < this.pausaHasta) throw new Error('servicio de voz en pausa');
    const tarea = this.generar(this.perfil(rol), texto, archivo)
      .catch(e => { this.pausaHasta = Date.now() + 15000; throw e; })
      .finally(() => this.enCurso.delete(archivo));
    this.enCurso.set(archivo, tarea);
    return tarea;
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

// Todas las frases fijas con el rol que las dice
export function frasesFijas(frases) {
  const lista = [];
  const recorrer = (valor, rol) => {
    if (typeof valor === 'string') lista.push([rol, valor]);
    else if (Array.isArray(valor)) valor.forEach(v => recorrer(v, rol));
    else for (const [k, v] of Object.entries(valor)) if (!['palabras', 'final'].includes(k)) recorrer(v, k === 'ayudanteResponde' ? 'ayudante' : rol);
  };
  recorrer(frases, 'jefe');
  return lista;
}
