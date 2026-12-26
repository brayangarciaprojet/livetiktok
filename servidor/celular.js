// Jugar con los celulares: solo cuando se abre con iniciar-celular.bat, el juego se puede ver desde otro aparato de la misma red Wi-Fi
// o, fuera de casa, desde los aparatos de tu propia red de Tailscale. Quien no trae la clave solo mira; el panel se abre en otro celular con la clave.
import os from 'node:os';
import { randomBytes, timingSafeEqual } from 'node:crypto';

export const deAqui = ip => /^(::ffff:)?127\.|^::1$/.test(ip || '');
const DE_CASA = /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./, FALSAS = /virtual|vmware|vethernet|wsl|docker|hyper-v|vpn|tailscale|zerotier|\btap|\btun/i;
const DE_TAILSCALE = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./;
const v4 = lista => (lista || []).filter(d => (d.family === 'IPv4' || d.family === 4) && !d.internal).map(d => d.address);
// Direcciones de esta PC en la red de la casa, primero la más probable (las de máquinas virtuales y VPN no sirven)
export function direcciones(redes = os.networkInterfaces()) {
  const puesto = ip => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2;
  return Object.entries(redes).filter(([n]) => !FALSAS.test(n)).flatMap(([, l]) => v4(l)).filter(ip => DE_CASA.test(ip)).sort((a, b) => puesto(a) - puesto(b));
}
// La dirección que sirve en la calle: la de Tailscale, si está instalado y encendido
export const direccionFuera = (redes = os.networkInterfaces()) => Object.entries(redes).filter(([n]) => /tailscale/i.test(n)).flatMap(([, l]) => v4(l)).find(ip => DE_TAILSCALE.test(ip)) || '';
const mias = () => [...direcciones(), direccionFuera()].filter(Boolean);

export const claveNueva = () => randomBytes(16).toString('base64url');
export const claveBuena = (dada, clave) => typeof dada === 'string' && !!clave && Buffer.byteLength(dada) === Buffer.byteLength(clave) && timingSafeEqual(Buffer.from(dada), Buffer.from(clave));
export const claveDe = (cookie = '') => /(?:^|;\s*)panel=([\w-]+)/.exec(cookie)?.[1];

// Qué puede hacer quien pide: 'pc' y 'panel' todo, 'juego' solo mirar, '' nada
export function permiso({ ip, metodo = 'GET', host, ruta = '/', cookie }, { puerto, clave, propias = mias() }) {
  if (deAqui(ip)) return 'pc';
  if (!propias.some(x => host === `${x}:${puerto}`)) return ''; // solo escribiendo la dirección de esta PC
  if (claveBuena(claveDe(cookie), clave)) return 'panel';
  return ['GET', 'HEAD'].includes(metodo) && !/panel/i.test(ruta) ? 'juego' : '';
}
// La página que manda debe ser la misma que abrió esta PC: otra web no puede dar órdenes
export const origenBueno = (nivel, origen, host) => nivel === 'pc' ? /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origen || '') : !!nivel && origen === `http://${host}`;

// ¿El navegador del celular deja que TikTok tome el sonido del juego? Chrome lo prohibía hasta la versión 148; Firefox no lo prohíbe; de los demás no se sabe (null).
export function navegadorDe(ua = '') {
  for (const [marca, nombre] of [['SamsungBrowser', 'Samsung Internet'], ['EdgA', 'Edge'], ['OPR', 'Opera'], ['Firefox', 'Firefox'], ['Chrome', 'Chrome']]) {
    const m = new RegExp(`${marca}/(\\d+)`).exec(ua); if (!m) continue;
    return { nombre, version: +m[1], sonido: nombre === 'Firefox' ? true : nombre === 'Chrome' ? +m[1] >= 149 : null };
  }
  return null;
}
