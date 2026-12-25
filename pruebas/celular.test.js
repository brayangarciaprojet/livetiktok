import test from 'node:test';
import assert from 'node:assert/strict';
import { deAqui, direcciones, puedeVer } from '../servidor/celular.js';

test('la dirección para el celular es la del Wi-Fi de la casa', () => {
  const v4 = (address, internal = false) => ({ family: 'IPv4', address, internal });
  assert.deepEqual(direcciones({ lo: [v4('127.0.0.1', true)], 'VirtualBox Host-Only Network': [v4('192.168.56.1')], 'vEthernet (WSL)': [v4('172.20.0.1')], Ethernet: [v4('10.0.0.8')], 'Wi-Fi': [{ family: 'IPv6', address: 'fe80::1', internal: false }, v4('192.168.1.35')], Datos: [v4('181.65.10.2')] }), ['192.168.1.35', '10.0.0.8']);
});

test('desde otro aparato solo se puede mirar el juego', () => {
  assert.ok(deAqui('127.0.0.1') && deAqui('::1') && deAqui('::ffff:127.0.0.1')); assert.ok(!deAqui('192.168.1.40') && !deAqui('::ffff:192.168.1.40') && !deAqui(undefined));
  const ver = (ruta, metodo = 'GET', host = '192.168.1.35:3000') => puedeVer({ metodo, host, ruta }, 3000, ['192.168.1.35']);
  assert.ok(ver('/') && ver('/js/juego.js') && ver('/voz'));
  assert.ok(!ver('/panel') && !ver('/panel.html') && !ver('//panel.html') && !ver('/PANEL.html') && !ver('/x\\..\\panel.html'));
  assert.ok(!ver('/sonidos/fondo', 'POST') && !ver('/sonidos/fondo', 'DELETE'));
  assert.ok(!ver('/', 'GET', 'pagina-mala.com:3000') && !ver('/', 'GET', '') && !puedeVer({ metodo: 'GET', ruta: '/' }, 3000, ['192.168.1.35']));
});
