// Conexión al LIVE de TikTok (librería no oficial). Convierte los mensajes de
// TikTok en eventos simples para el juego: chat, regalo, seguidor, like y compartir.
import { TikTokLiveConnection, WebcastEvent, ControlEvent, UserOfflineError, SignConfig } from 'tiktok-live-connector';

// TikTok y la librería cambian los nombres de los campos cada cierto tiempo: se aceptan los de hoy y los anteriores.
export function normalizarUsuario(u) {
  u ||= {};
  const fotos = [u.avatarMedium, u.avatarThumb, u.avatarLarge, u.profilePictureMedium, u.profilePicture, u.profilePictureLarge].flatMap(i => i?.urlList || i?.url || []);
  const foto = fotos.find(f => !/\.hei[cf]/i.test(f)) || '', usuario = u.displayId || u.uniqueId || ''; // el navegador no abre HEIC
  return { id: String(u.id || u.userId || usuario || u.nickname || ''), nombre: u.nickname || usuario || 'Espectador', usuario, foto };
}
export const textoChat = d => d.content || d.comment || '';
export const cuantosLikes = d => d.count || d.likeCount || 1;
export function datosRegalo(d) {
  const g = d.gift || d.giftDetails || {};
  return { regalo: g.name || g.giftName || 'Regalo', monedas: g.diamondCount || 1, racha: (g.type ?? g.giftType) === 1 };
}

// En una racha, TikTok manda el total acumulado (x1, x2, x3...). Aquí se
// calcula solo lo nuevo de cada mensaje para no contar dos veces.
export class ContadorRachas {
  constructor() { this.vistos = new Map(); }
  nuevos(d, ahora = Date.now()) {
    const total = Math.max(1, d.repeatCount || 1);
    if (!datosRegalo(d).racha) return total;
    const clave = `${normalizarUsuario(d.user).id}:${d.giftId}:${d.groupId}`;
    const previo = this.vistos.get(clave)?.total || 0;
    this.vistos.set(clave, { total: Math.max(total, previo), ahora });
    if (this.vistos.size > 500) {
      for (const [k, v] of this.vistos) if (ahora - v.ahora > 600000) this.vistos.delete(k);
    }
    return Math.max(0, total - previo);
  }
}

export class ConexionTikTok {
  constructor(emitir, claveEuler, alVerRegalos) {
    this.emitir = emitir;
    this.alVerRegalos = alVerRegalos;
    this.usuario = '';
    this.estado = { tipo: 'estado', conectado: false, usuario: '', texto: 'Sin conectar' };
    this.mensajes = new Set();
    this.intento = 0;
    this.sesion = 0;
    if (claveEuler) SignConfig.apiKey = claveEuler;
  }

  cambiarEstado(conectado, texto) {
    this.estado = { tipo: 'estado', conectado, usuario: this.usuario, texto };
    console.log(`[TikTok] ${texto}`);
    this.emitir(this.estado);
  }

  repetido(d) {
    const id = d.common?.msgId;
    if (!id || id === '0') return false;
    if (this.mensajes.has(id)) return true;
    this.mensajes.add(id);
    if (this.mensajes.size > 5000) this.mensajes.delete(this.mensajes.values().next().value);
    return false;
  }

  async conectar(usuario) {
    await this.desconectar(true);
    this.usuario = usuario.trim().replace(/^@/, '');
    if (!/^[\w.]{2,30}$/.test(this.usuario)) return this.cambiarEstado(false, 'El usuario de TikTok no es válido');
    this.intento = 0;
    this.abrir(this.sesion);
  }

  async abrir(sesion) {
    this.cambiarEstado(false, `Conectando con @${this.usuario}…`);
    const rachas = new ContadorRachas();
    let c;
    const vigente = () => sesion === this.sesion;
    try {
      c = this.conexion = new TikTokLiveConnection(this.usuario);
      c.on(WebcastEvent.CHAT, d => {
        if (vigente() && !this.repetido(d)) this.emitir({ tipo: 'chat', usuario: normalizarUsuario(d.user), texto: textoChat(d) });
      });
      c.on(WebcastEvent.GIFT, d => {
        if (!vigente() || this.repetido(d)) return;
        const cantidad = rachas.nuevos(d);
        const { regalo, monedas } = datosRegalo(d);
        if (cantidad) this.emitir({ tipo: 'regalo', usuario: normalizarUsuario(d.user), regalo, monedas, cantidad });
      });
      c.on(WebcastEvent.FOLLOW, d => {
        if (vigente() && !this.repetido(d)) this.emitir({ tipo: 'seguidor', usuario: normalizarUsuario(d.user) });
      });
      c.on(WebcastEvent.SHARE, d => {
        if (vigente() && !this.repetido(d)) this.emitir({ tipo: 'compartir', usuario: normalizarUsuario(d.user) });
      });
      c.on(WebcastEvent.LIKE, d => {
        if (vigente() && !this.repetido(d)) this.emitir({ tipo: 'like', usuario: normalizarUsuario(d.user), cantidad: cuantosLikes(d) });
      });
      c.on(WebcastEvent.STREAM_END, () => { if (vigente()) this.reintentar(sesion, 'El live terminó', 60); });
      c.on(ControlEvent.DISCONNECTED, () => { if (vigente()) this.reintentar(sesion, 'Se cortó la conexión'); });
      c.on(ControlEvent.ERROR, e => console.error('[TikTok] error:', e?.info || e?.message || e));
      await c.connect();
      if (!vigente()) return void c.disconnect();
      this.intento = 0;
      this.cambiarEstado(true, `Conectado al live de @${this.usuario}`);
      this.verRegalos(c);
    } catch (e) {
      if (!vigente()) return;
      if (e instanceof UserOfflineError) this.reintentar(sesion, `@${this.usuario} no está en vivo todavía`, 60);
      else this.reintentar(sesion, `No se pudo conectar (${String(e?.message || e).slice(0, 140)})`);
    }
  }

  // La lista de regalos es pública. Sin estar en vivo sirve la general; ya en vivo, la de tu país. Si falla, el juego sigue con sus propios dibujos
  async verRegalos(c = new TikTokLiveConnection('tiktok'), sala = c.roomId || '1') {
    if (!this.alVerRegalos) return;
    try { const lista = await c.fetchAvailableGifts(sala); if (Array.isArray(lista) && lista.length) this.alVerRegalos(lista); }
    catch (e) { console.log('[Regalos] Se usan los dibujos del juego:', String(e?.message || e).slice(0, 100)); }
  }

  reintentar(sesion, motivo, segundos) {
    clearTimeout(this.reloj);
    const espera = segundos || Math.min(120, 10 * 2 ** this.intento++);
    this.cambiarEstado(false, `${motivo}. Reintento en ${espera} s`);
    this.reloj = setTimeout(() => { if (sesion === this.sesion) this.abrir(sesion); }, espera * 1000);
  }

  async desconectar(silencio = false) {
    this.sesion++;
    clearTimeout(this.reloj);
    const c = this.conexion;
    this.conexion = null;
    try { await c?.disconnect(); } catch { /* ya estaba cerrada */ }
    if (!silencio) this.cambiarEstado(false, 'Desconectado');
  }
}
