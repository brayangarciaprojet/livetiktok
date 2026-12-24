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
