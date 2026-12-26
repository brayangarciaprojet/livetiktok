import test from 'node:test';
import assert from 'node:assert/strict';
import { claveBuena, claveNueva, deAqui, direccionFuera, direcciones, navegadorDe, origenBueno, permiso } from '../servidor/celular.js';

const v4 = (address, internal = false) => ({ family: 'IPv4', address, internal });
const redes = { lo: [v4('127.0.0.1', true)], 'VirtualBox Host-Only Network': [v4('192.168.56.1')], 'vEthernet (WSL)': [v4('172.20.0.1')], Tailscale: [v4('100.101.102.103')], Ethernet: [v4('10.0.0.8')], 'Wi-Fi': [{ family: 'IPv6', address: 'fe80::1', internal: false }, v4('192.168.1.35')], Datos: [v4('181.65.10.2')] };

test('en casa sale la dirección del Wi-Fi y en la calle la de Tailscale', () => {
  assert.deepEqual(direcciones(redes), ['192.168.1.35', '10.0.0.8']); assert.equal(direccionFuera(redes), '100.101.102.103');
  assert.equal(direccionFuera({ 'Wi-Fi': [v4('100.101.102.103')], Tailscale: [v4('169.254.8.8')] }), '');
});

test('desde otro aparato se mira el juego, y el panel solo con la clave', () => {
  assert.ok(deAqui('127.0.0.1') && deAqui('::1') && deAqui('::ffff:127.0.0.1')); assert.ok(!deAqui('192.168.1.40') && !deAqui('::ffff:192.168.1.40') && !deAqui(undefined));
  const clave = claveNueva(), base = { ip: '192.168.1.40', host: '192.168.1.35:3000' }, ver = o => permiso({ ...base, ...o }, { puerto: 3000, clave, propias: ['192.168.1.35', '100.101.102.103'] });
  for (const ruta of ['/', '/js/juego.js', '/voz', '/ws']) assert.equal(ver({ ruta }), 'juego');
  for (const ruta of ['/panel', '/panel.html', '//panel.html', '/PANEL.html', '/x\\..\\panel.html']) { assert.equal(ver({ ruta }), ''); assert.equal(ver({ ruta, cookie: 'panel=otra' }), ''); assert.equal(ver({ ruta, cookie: `a=1; panel=${clave}` }), 'panel'); }
  for (const metodo of ['POST', 'PUT', 'DELETE']) { assert.equal(ver({ metodo }), ''); assert.equal(ver({ metodo, cookie: `panel=${clave}` }), 'panel'); }
  for (const host of ['pagina-mala.com:3000', '192.168.1.35', '', undefined]) assert.equal(permiso({ ip: '192.168.1.40', host, cookie: `panel=${clave}` }, { puerto: 3000, clave, propias: ['192.168.1.35'] }), '');
  assert.equal(ver({ host: '100.101.102.103:3000', ip: '100.90.1.2' }), 'juego'); assert.equal(ver({ ip: '127.0.0.1', host: 'localhost:3000', ruta: '/panel' }), 'pc');
  assert.ok(!claveBuena('', '') && !claveBuena(undefined, undefined) && !claveBuena('x', clave) && claveBuena(clave, clave)); assert.ok(clave.length >= 22 && clave !== claveNueva());
});

test('otra página web no puede dar órdenes', () => {
  assert.ok(origenBueno('pc', 'http://localhost:3000') && origenBueno('panel', 'http://192.168.1.35:3000', '192.168.1.35:3000'));
  for (const [n, o] of [['pc', 'http://mala.com'], ['pc', undefined], ['panel', 'http://mala.com'], ['panel', undefined], ['', 'http://192.168.1.35:3000']]) assert.ok(!origenBueno(n, o, '192.168.1.35:3000'));
});

test('el panel avisa si el navegador del celular no deja salir el sonido al live', () => {
  const chrome = v => `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Mobile Safari/537.36`;
  assert.deepEqual(navegadorDe(chrome(160)), { nombre: 'Chrome', version: 160, sonido: true }); assert.equal(navegadorDe(chrome(149)).sonido, true); assert.equal(navegadorDe(chrome(148)).sonido, false);
  assert.deepEqual(navegadorDe('Mozilla/5.0 (Linux; Android 15; SM-A556B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36'), { nombre: 'Samsung Internet', version: 29, sonido: null });
  assert.equal(navegadorDe(`${chrome(150)} EdgA/150.0.0.0`).nombre, 'Edge'); assert.equal(navegadorDe('Mozilla/5.0 (Android 15; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0').sonido, true);
  assert.equal(navegadorDe(undefined), null); assert.equal(navegadorDe('curl/8'), null);
});
