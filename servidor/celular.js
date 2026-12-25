// Jugar en el celular: solo cuando se abre con iniciar-celular.bat, el juego se puede ver desde otro aparato de la misma red Wi-Fi.
// Ese aparato solo mira: el panel, los sonidos y los ajustes siguen siendo únicamente de esta PC.
import os from 'node:os';

export const deAqui = ip => /^(::ffff:)?127\.|^::1$/.test(ip || '');
const DE_CASA = /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./, FALSAS = /virtual|vmware|vethernet|wsl|docker|hyper-v|vpn|tailscale|zerotier|\btap|\btun/i;
// Direcciones de esta PC en la red de la casa, primero la más probable (las de máquinas virtuales y VPN no sirven)
export function direcciones(redes = os.networkInterfaces()) {
  const puesto = ip => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2;
  return Object.entries(redes).filter(([n]) => !FALSAS.test(n)).flatMap(([, l]) => l || []).filter(d => (d.family === 'IPv4' || d.family === 4) && !d.internal && DE_CASA.test(d.address)).map(d => d.address).sort((a, b) => puesto(a) - puesto(b));
}
// ¿Se deja pasar este pedido que viene de otro aparato? Solo mirar, y solo escribiendo la dirección de esta PC
export function puedeVer({ metodo, host, ruta }, puerto, propias = direcciones()) {
  return ['GET', 'HEAD'].includes(metodo) && propias.some(ip => host === `${ip}:${puerto}`) && !/panel/i.test(ruta);
}
