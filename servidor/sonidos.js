// Los audios que pone el dueño del live: mis-sonidos/fondo, cambio y baile (mp3, m4a, ogg, wav o el video mp4).
import path from 'node:path';
import { createWriteStream, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';

const NOMBRE = /^(fondo|cambio|baile)\.(mp3|m4a|aac|ogg|wav|mp4|webm)$/i, TOPE = 60 * 1024 * 1024;
// Volúmenes que se mueven desde el panel, de 0 (apagado) a 1.5
export const volumenes = v => Object.fromEntries(['Musica', 'Bateria', 'Voz', 'Publico', 'Efectos', 'Huss', 'Baile'].flatMap(n => { const x = v?.['volumen' + n]; return Number.isFinite(x) ? [['volumen' + n, Math.min(1.5, Math.max(0, x))]] : []; }));
export class Sonidos {
  constructor(carpeta) { this.carpeta = path.join(carpeta, '/'); this.datos = path.join(carpeta, 'ajustes.json'); mkdirSync(carpeta, { recursive: true }); }
  ajustes() { try { return JSON.parse(readFileSync(this.datos, 'utf8')); } catch { return {}; } }
  archivos(cual) { return readdirSync(this.carpeta).filter(f => NOMBRE.exec(f)?.[1].toLowerCase() === cual); }
  // { fondo: { archivo, version, inicio, dura, volumen }, ... } solo de los que existen
  lista() {
    const a = this.ajustes();
    return Object.fromEntries(['fondo', 'cambio', 'baile'].flatMap(n => { const f = this.archivos(n)[0]; return f ? [[n, { archivo: f, version: Math.round(statSync(path.join(this.carpeta, f)).mtimeMs), inicio: 0, dura: 0, volumen: 1, ...a[n] }]] : []; }));
  }
  guardar(cual, valores) { const a = this.ajustes(); if (valores) a[cual] = valores; else delete a[cual]; writeFileSync(this.datos, JSON.stringify(a, null, 2)); }
  async atender(req, cual, q) {
    if (req.method === 'DELETE') { for (const f of this.archivos(cual)) rmSync(path.join(this.carpeta, f)); return this.guardar(cual, null); }
    if (req.method === 'PUT') { const n = (k, max, d) => { const v = Number.parseFloat(q.get(k)); return Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : d; }; return this.guardar(cual, { inicio: n('inicio', 3600, 0), dura: n('dura', 600, 0), volumen: n('volumen', 2, 1) }); }
    const nombre = `${cual}.${String(q.get('ext')).toLowerCase()}`; if (!NOMBRE.test(nombre)) throw new Error('Ese tipo de archivo no sirve. Usa mp3, m4a, ogg, wav o mp4.');
    const temporal = path.join(this.carpeta, `subiendo-${cual}.tmp`); let van = 0;
    try { await pipeline(req, async function* (partes) { for await (const p of partes) { van += p.length; if (van > TOPE) throw new Error('El archivo pesa demasiado (máximo 60 MB).'); yield p; } }, createWriteStream(temporal)); if (van < 500) throw new Error('El archivo está vacío.'); } catch (e) { rmSync(temporal, { force: true }); throw e; }
    for (const f of this.archivos(cual)) rmSync(path.join(this.carpeta, f));
    renameSync(temporal, path.join(this.carpeta, nombre)); this.guardar(cual, null);
  }
}
