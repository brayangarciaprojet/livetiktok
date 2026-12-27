import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';
import { ConexionTikTok } from '../servidor/tiktok.js';
import { Elegidor } from '../servidor/ia.js';
import { Voces, frasesFijas, frasesPagadas, actuar } from '../servidor/voz.js';
import { Sonidos, volumenes } from '../servidor/sonidos.js';
import { Readable } from 'node:stream';
import { agrandar, navegadores } from '../servidor/abrir.js';
import { Leyendas } from '../servidor/leyendas.js';
import { muestras } from '../servidor/regalos.js';

test('los eventos de TikTok llegan una sola vez y en formato del juego', async t => {
  t.mock.method(TikTokLiveConnection.prototype, 'connect', async () => ({}));
  t.mock.method(TikTokLiveConnection.prototype, 'disconnect', async () => {});
  const salida = [], c = new ConexionTikTok(m => salida.push(m));
  await c.conectar('@mi.usuario');
  await new Promise(r => setTimeout(r, 20));
  assert.equal(c.estado.conectado, true);
  const user = { userId: '7', nickname: 'Ana', uniqueId: 'ana' }, chat = { common: { msgId: '1' }, user, comment: 'hola' };
  const k = c.conexion; salida.length = 0;
  k.emit(WebcastEvent.CHAT, chat); k.emit(WebcastEvent.CHAT, chat);
  k.emit(WebcastEvent.GIFT, { common: { msgId: '2' }, user, giftId: 5655, groupId: '1', repeatCount: 3, giftDetails: { giftType: 1, giftName: 'Rose', diamondCount: 1 } });
  k.emit(WebcastEvent.FOLLOW, { common: { msgId: '3' }, user });
  k.emit(WebcastEvent.LIKE, { common: { msgId: '4' }, user, likeCount: 15 });
  k.emit(WebcastEvent.SHARE, { common: { msgId: '5' }, user });
  assert.deepEqual(salida.map(x => x.tipo), ['chat', 'regalo', 'seguidor', 'like', 'compartir']); assert.equal(salida[4].usuario.nombre, 'Ana');
  assert.deepEqual([salida[3].usuario.nombre, salida[3].cantidad], ['Ana', 15]);
  assert.equal(salida[1].cantidad, 3);
  await c.desconectar(); k.emit(WebcastEvent.CHAT, { ...chat, common: { msgId: '9' } });
  assert.equal(salida.filter(x => x.tipo === 'chat').length, 1);
  await c.conectar('usuario malo!');
  assert.match(c.estado.texto, /no es válido/);
});

test('cada voz se genera una sola vez', async () => {
  const v = new Voces(mkdtempSync(path.join(os.tmpdir(), 'voz-')), { jefe: { voz: 'x' }, espectador: [{ voz: 'a' }, { voz: 'b' }] });
  let veces = 0; v.generar = async (_, __, f) => { veces++; writeFileSync(f, 'mp3'); return f; };
  await Promise.all([v.obtener('jefe', 'hola'), v.obtener('jefe', 'hola')]); await v.obtener('jefe', 'hola');
  assert.equal(veces, 1);
  assert.equal(v.perfil('espectador3').voz, 'b');
  await assert.rejects(v.obtener('constructor', 'hola'));
  assert.equal(typeof MsEdgeTTS.prototype.toStream, 'function');
  assert.equal(typeof MsEdgeTTS.prototype.close, 'function');
  assert.ok(OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
});

test('la voz actuada cambia de tono en cada oración', () => {
  const v = { velocidad: '+10%', tono: '-18Hz', actuada: true };
  assert.deepEqual(actuar(v, '¿Tú? ¡Jajaja! No.'), [
    { texto: '¿Tú?', rate: '+4%', pitch: '+47Hz' }, { texto: '¡Jajaja!', rate: '+22%', pitch: '+27Hz' }, { texto: 'No.', rate: '+6%', pitch: '-30Hz' }]);
  assert.equal(actuar(v, '...').length, 1);
  assert.deepEqual(actuar({ velocidad: '+1%', tono: '+2Hz' }, 'A. B.'), [{ texto: 'A. B.', rate: '+1%', pitch: '+2Hz' }]);
});

test('ElevenLabs solo graba frases fijas, una vez, y no se lo pide al chat', async () => {
  const pedidos = [];
  const s = (await import('node:http')).createServer((q, r) => { let c = ''; q.on('data', d => { c += d; }).on('end', () => { pedidos.push([q.url, q.headers['xi-api-key'], JSON.parse(c)]); r.end(Buffer.alloc(900, 1)); }); });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  const v = new Voces(mkdtempSync(path.join(os.tmpdir(), 'voz-')), { jefe: { voz: 'x', elevenlabs: 'abc', estilo: '[laughs]' } }, { clave: 'k', url: `http://127.0.0.1:${s.address().port}`, frases: new Set(['Hola']) });
  v.generar = async (perfil, texto, archivo) => { assert.equal(perfil.elevenlabs, undefined); return 'gratis:' + texto; };
  const uno = await v.obtener('jefe', 'Hola');
  assert.equal(await v.obtener('jefe', 'Hola'), uno);
  assert.equal(await v.obtener('jefe', 'Texto del chat'), 'gratis:Texto del chat');
  assert.deepEqual(pedidos, [['/v1/text-to-speech/abc?output_format=mp3_44100_128', 'k', { text: '[laughs] Hola', model_id: 'eleven_v3' }]]);
  s.closeAllConnections(); s.close();
});

test('la IA solo elige frases ya grabadas y, si falla, no molesta', async () => {
  const frases = JSON.parse(readFileSync(new URL('../frases.json', import.meta.url), 'utf8')); let responde, pedido;
  const s = (await import('node:http')).createServer((q, r) => { let c = ''; q.on('data', d => { c += d; }).on('end', () => { pedido = { url: q.url, clave: q.headers['x-goog-api-key'], c: JSON.parse(c) }; if (!responde) return r.writeHead(429).end(); r.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: responde }] } }] })); }); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${s.address().port}`;
  const ia = new Elegidor({ clave: 'g', url, frases });
  responde = '```json\n[{"m":0,"si":3,"no":4},{"m":1,"si":99999,"no":0},{"m":9,"si":0,"no":0}]\n```';
  assert.deepEqual(await ia.elegir([{ id: 'a', texto: 'tacos' }, { id: 'b', texto: 'x' }]), { a: { si: ia.si[3], no: ia.no[4] } });
  assert.equal(pedido.clave, 'g'); assert.match(pedido.url, /:generateContent$/); assert.match(pedido.c.contents[0].parts[0].text, /"tacos"/);
  responde = ''; assert.deepEqual(await ia.elegir([{ id: 'a', texto: 'tacos' }]), {}); assert.ok(ia.libreDesde > Date.now());
  assert.deepEqual(await new Elegidor({ frases }).elegir([{ id: 'a', texto: 'x' }]), {});
  s.closeAllConnections(); s.close();
});

test('ElevenLabs graba todo lo del oficial, sin pasar de los créditos previstos', () => {
  const leer = n => JSON.parse(readFileSync(new URL('../' + n, import.meta.url), 'utf8')), frases = leer('frases.json'), pagadas = frasesPagadas(frases, leer('config.json').frasesElevenLabs);
  const suyas = frasesFijas(frases); assert.ok(suyas.some(([rol, f]) => rol === 'ayudante' && f === frases.ayudanteNo[0])); assert.ok(suyas.every(([, f]) => pagadas.has(f)));
  assert.ok(suyas.reduce((n, [, f]) => n + f.length, 0) < 32000);
  assert.deepEqual([...frasesPagadas({ risa: ['ja'], baile: ['a'] }, ['risa'])], ['ja']);
});

test('los volúmenes del panel no se salen de 0 a 1.5', () => {
  assert.deepEqual(volumenes({ volumenMusica: 0.6, volumenVoz: 9, volumenHuss: -1, volumenBaile: 'x', claveEuler: 1 }), { volumenMusica: 0.6, volumenVoz: 1.5, volumenHuss: 0 }); assert.deepEqual(volumenes(null), {});
});

test('tus sonidos: se guardan, se reemplazan y se rechaza lo que no es audio', async () => {
  const s = new Sonidos(mkdtempSync(path.join(os.tmpdir(), 'son-'))), pide = (method, q, datos) => s.atender(Object.assign(Readable.from(datos ? [datos] : []), { method }), 'cambio', new URLSearchParams(q));
  assert.deepEqual(s.lista(), {});
  await pide('POST', 'ext=mp3', Buffer.alloc(900)); await pide('POST', 'ext=MP4', Buffer.alloc(900));
  assert.equal(s.lista().cambio.archivo, 'cambio.mp4'); assert.equal(s.archivos('cambio').length, 1);
  await pide('PUT', 'inicio=2.5&dura=x&volumen=9'); assert.deepEqual([s.lista().cambio.inicio, s.lista().cambio.dura, s.lista().cambio.volumen], [2.5, 0, 2]);
  await assert.rejects(pide('POST', 'ext=../../x', Buffer.alloc(900)), /tipo de archivo/); await assert.rejects(pide('POST', 'ext=mp3', Buffer.alloc(3)), /vacío/);
  assert.equal(s.lista().cambio.archivo, 'cambio.mp4'); await pide('DELETE', ''); assert.deepEqual(s.lista(), {});
});

test('la ventana del juego busca Chrome y después Edge', () => {
  const lista = navegadores({ ProgramFiles: 'C:\\Program Files', 'ProgramFiles(x86)': 'C:\\Program Files (x86)' });
  assert.equal(lista[0], 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
  assert.ok(lista.includes('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'));
  assert.ok(lista.findIndex(p => p.includes('Edge')) > lista.findLastIndex(p => p.includes('Chrome')));
});

test('el muro de leyendas recuerda a quien regaló en grande, pero no las pruebas del panel', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'muro-')), bajar = async () => ({ tipo: 'image/png', datos: Buffer.from('foto') }), l = new Leyendas(dir, 2000, bajar), ana = { id: '7', nombre: 'Ana', usuario: 'ana', foto: 'https://p16.tiktokcdn.com/a.png' };
  assert.equal(await l.anotar(ana, 1999), false); assert.equal(await l.anotar(ana, 5000), true); assert.equal(await l.anotar(ana, 10), true);
  await l.anotar({ id: 'prueba-Luis', nombre: 'Luis', foto: '' }, 30000, true); assert.deepEqual(l.lista().map(p => [p.nombre, p.monedas]), [['Luis', 30000], ['Ana', 5010]]);
  const otra = new Leyendas(dir, 2000, bajar); assert.deepEqual(otra.lista().map(p => p.nombre), ['Ana']); // al volver a abrir el juego
  assert.match(otra.lista()[0].foto, /^\/leyendas\/[a-f0-9]{20}\.png$/); assert.equal(readFileSync(path.join(dir, otra.lista()[0].foto.replace('/leyendas/', 'leyendas/')), 'utf8'), 'foto');
  otra.borrar(); assert.equal(new Leyendas(dir, 2000, bajar).lista().length, 0);
});
test('la ventana se agranda a la medida del live con el archivo que viene en el juego', () => {
  const a = agrandar(720), f = a[a.indexOf('-File') + 1]; assert.ok(readFileSync(f, 'utf8').includes('Migraciones LIVE')); assert.deepEqual(a.slice(-2), ['-Ancho', '720']);
  const ancho = x => agrandar(x).at(-1); assert.equal(ancho(1080), '1080'); assert.equal(ancho(undefined), '720'); assert.equal(ancho(4000), '1080'); assert.equal(ancho(100), '540');
});

test('el panel muestra regalos de verdad: el conocido si está en la bandeja, y si no, uno parecido', async () => {
  const g = (id, m, bandeja, url = `https://p16-webcast.tiktokcdn.com/${id}.png`) => ({ id, diamond_count: m, is_displayed_on_panel: bandeja, image: { url_list: [url] } });
  const regalos = [{ desdeMonedas: 50, muestra: [6104] }, { desdeMonedas: 1, muestra: [5655] }, { desdeMonedas: 1000, muestra: [11046] }];
  const general = muestras([g(5655, 1, false), g(6104, 99, false), g(11046, 1000, false), g(9, 60, false)], regalos);
  assert.deepEqual(general.map(x => [x.desde, x.monedas]), [[1, 1], [50, 99], [1000, 1000]]);
  const pais = muestras([g(5655, 1, true), g(6104, 99, false), g(9, 60, true), g(8, 55, true), g(7, 5000, true)], regalos);
  assert.deepEqual(pais.map(x => [x.desde, x.monedas]), [[1, 1], [50, 55], [1000, 5000]]);
  assert.deepEqual(muestras([g(5655, 1, true, 'http://otro.com/a.png'), { id: 1 }, g(6104, 0, true)], regalos), []);
  assert.deepEqual(muestras(null, regalos), []);
});

test('si TikTok no da la lista de regalos, el live sigue conectado', async t => {
  t.mock.method(TikTokLiveConnection.prototype, 'connect', async () => ({})); t.mock.method(TikTokLiveConnection.prototype, 'disconnect', async () => {});
  t.mock.method(console, 'log', () => {}); const m = t.mock.method(TikTokLiveConnection.prototype, 'fetchAvailableGifts', async () => { throw new Error('no'); });
  const vistos = [], c = new ConexionTikTok(() => {}, '', l => vistos.push(l)); await c.conectar('ana'); await new Promise(r => setTimeout(r, 20));
  assert.equal(c.estado.conectado, true); assert.equal(vistos.length, 0);
  m.mock.mockImplementation(async () => [{ id: 1 }]); await c.verRegalos(); assert.equal(vistos.length, 1); await c.desconectar(true);
});
