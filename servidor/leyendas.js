// Muro de leyendas: quien manda un regalo muy grande queda en la ciudad también en los próximos lives.
// Se guarda solo en esta PC (datos/leyendas.json), con una copia de la foto, porque los enlaces de TikTok vencen.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
export class Leyendas {
  // bajar(direccion) devuelve { tipo, datos } o null
  constructor(carpeta, minimo, bajar) {
    Object.assign(this, { minimo, bajar, archivo: path.join(carpeta, 'leyendas.json'), fotos: path.join(carpeta, 'leyendas'), personas: [] });
    try { this.personas = JSON.parse(readFileSync(this.archivo, 'utf8')).filter(p => p?.id && p.nombre); } catch { /* todavía nadie */ }
  }
  guardar() { writeFileSync(this.archivo, JSON.stringify(this.personas.filter(p => !p.prueba))); }
  lista() { return [...this.personas].sort((a, b) => b.monedas - a.monedas).slice(0, 12).map(({ id, nombre, usuario, foto, monedas }) => ({ id, nombre, usuario, foto, monedas })); }
  // devuelve true si el muro cambió. "prueba": vino del panel, así que no se guarda
  async anotar(u, monedas, prueba = false) {
    let p = this.personas.find(x => x.id === u.id); if (!u.id || (!p && monedas < this.minimo)) return false;
    if (!p) this.personas.push(p = { id: u.id, monedas: 0, foto: '', dia: new Date().toISOString().slice(0, 10), ...(prueba ? { prueba } : {}) });
    p.nombre = u.nombre; p.usuario = u.usuario || ''; p.monedas += monedas;
    if (u.foto?.startsWith('/')) p.foto = u.foto;
    else if (u.foto) { const f = await this.bajar(u.foto).catch(() => null), ext = EXT[f?.tipo]; if (ext) { mkdirSync(this.fotos, { recursive: true }); const n = createHash('sha1').update(p.id).digest('hex').slice(0, 20) + ext; writeFileSync(path.join(this.fotos, n), f.datos); p.foto = `/leyendas/${n}`; } }
    if (!prueba) this.guardar(); return true;
  }
  olvidarPruebas() { this.personas = this.personas.filter(p => !p.prueba); }
  borrar() { this.personas = []; this.guardar(); rmSync(this.fotos, { recursive: true, force: true }); }
}
