import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';
import { ConexionTikTok } from '../servidor/tiktok.js';
import { Voces, actuar } from '../servidor/voz.js';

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
  assert.deepEqual(salida.map(x => x.tipo), ['chat', 'regalo', 'seguidor']);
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
  // público: hombre y mujer con tope de letras; al llegar al tope sigue la voz gratis
  const carpeta = mkdtempSync(path.join(os.tmpdir(), 'voz-')), op = { clave: 'k', url: `http://127.0.0.1:${s.address().port}`, limite: { porLive: 10, porMes: 15 } };
  const voces = { espectador: [{ voz: 'g' }], persona: [{ elevenlabs: 'm', modelo: 'f' }, { elevenlabs: 'h', modelo: 'f' }] };
  const nuevo = () => { const x = new Voces(carpeta, voces, op); x.generar = async (_, texto) => 'gratis:' + texto; return x; };
  pedidos.length = 0; const p = nuevo();
  assert.match(await p.obtener('espectador0', 'mama1'), /el-/); assert.match(await p.obtener('espectador1', 'hola2'), /el-/);
  assert.equal(await p.obtener('espectador0', 'otra3'), 'gratis:otra3');
  assert.deepEqual(pedidos.map(x => x[0].split('?')[0].split('/').pop()), ['m', 'h']);
  const q = nuevo(); assert.match(await q.obtener('espectador0', 'cinco'), /el-/); assert.equal(await q.obtener('espectador0', 'seis!'), 'gratis:seis!');
  s.closeAllConnections(); s.close();
});
