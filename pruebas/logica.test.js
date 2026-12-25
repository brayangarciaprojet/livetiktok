import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elegirFinal, leerRegalo, nombreHablado, ordenDe, probabilidad, FINALES, Fila, filtrarMensaje, nombreSeguro, reglaRegalo, fraseVeredicto, siempreAprueba, temaDe } from '../public/js/logica.js';
import { esMujer, generoDe } from '../public/js/nombres.js';
import { golpes, recorte, tempo } from '../public/js/ritmo.js';
import { ContadorRachas, normalizarUsuario, textoChat, cuantosLikes, datosRegalo } from '../servidor/tiktok.js';
import { frasesFijas } from '../servidor/voz.js';

const leer = n => JSON.parse(readFileSync(new URL('../' + n, import.meta.url)));
const config = leer('config.json'), frases = leer('frases.json');
const u = id => ({ id, nombre: id, foto: '' });

test('la fila respeta el orden y los adelantos', () => {
  const f = new Fila();
  'abcdefgh'.split('').forEach(x => f.entrar(u(x), 'hola'));
  assert.equal(f.adelantar('h', 5), 5);
  assert.equal(f.indice('h'), 2);
  assert.equal(f.adelantar('a', 1), 0);
  f.primero('g');
  assert.equal(f.siguiente().id, 'g');
  assert.equal(f.adelantar('b', 50), 1);
  assert.equal(f.personas.length, 7);
});
test('nadie se repite y un regalo entra aunque la fila esté llena', () => {
  const f = new Fila(2);
  f.entrar(u('a'), 'x1'); f.entrar(u('a'), 'x2'); f.entrar(u('b'), 'y');
  assert.equal(f.personas.length, 2);
  assert.equal(f.personas[0].motivo, 'x1');
  assert.equal(f.entrar(u('c'), 'z'), null);
  assert.ok(f.entrar(u('c')));
  assert.equal(f.vaciar('c').length, 2);
});
test('el filtro bloquea insultos, teléfonos y enlaces', () => {
  for (const m of ['eres una MIERDA', 'WA: +852 5140 1245', 'entra a www.algo.com', 'ganas en algo.xyz', '👍', 'PÚTA'])
    assert.equal(filtrarMensaje(m, config), null, m);
  for (const m of ['Quiero ser 911', 'yo', 'quiero una computadora', 'Soy del año 2010', 'quiero ver a mi mamá'])
    assert.equal(filtrarMensaje(m, config), m);
  assert.equal(nombreSeguro('mierda total', config), 'Espectador');
  assert.equal(nombreSeguro('Jesús Gallegos', config), 'Jesús Gallegos');
});
test('cada regalo cae en su acción', () => {
  const a = m => { const r = reglaRegalo(m, config.regalos); return r.accion + (r.puestos || ''); };
  assert.deepEqual([1, 9, 10, 49, 50, 99, 100, 199, 200, 499, 500, 999, 1000, 1999, 2000, 4999, 5000, 9999, 10000, 29999].map(a),
    ['adelantar1', 'adelantar1', 'primero', 'primero', 'destruir', 'destruir', 'vip', 'vip', 'ayudante', 'ayudante', 'helicoptero', 'helicoptero', 'caravana', 'caravana', 'estatua', 'estatua', 'alcalde', 'alcalde', 'leon', 'leon']);
  assert.equal(reglaRegalo(7, [...config.regalos, { accion: 'especial', desdeMonedas: 99, nombres: ['Llamada de amor', 'Love Call'] }], 'love call').accion, 'especial');
  assert.equal(elegirFinal('quiero ser presidente', frases, 0.1), 'banos');
  for (let r = 0; r < 1; r += 0.01) for (const m of ['hola', 'vengo por mi ex']) assert.ok(FINALES.includes(elegirFinal(m, frases, r)));
});
test('las rachas no se cuentan dos veces', () => {
  const c = new ContadorRachas();
  const g = (n, fin = 0) => ({ user: { userId: '1' }, giftId: 5, groupId: '9', repeatCount: n, repeatEnd: fin, giftDetails: { giftType: 1 } });
  assert.deepEqual([g(1), g(2), g(5), g(5, 1)].map(x => c.nuevos(x)), [1, 1, 3, 0]);
  assert.equal(c.nuevos({ ...g(1), giftDetails: { giftType: 2 } }), 1);
});
test('los datos llegan con los nombres que usa TikTok hoy', () => {
  const user = { id: '7', nickname: 'Ana', displayId: 'ana', avatarThumb: { urlList: ['https://x/a.heic', 'https://x/a.webp'] } };
  assert.deepEqual(normalizarUsuario(user), { id: '7', nombre: 'Ana', usuario: 'ana', foto: 'https://x/a.webp' });
  assert.equal(normalizarUsuario(undefined).nombre, 'Espectador'); assert.equal(normalizarUsuario({ nickname: 'Luis', id: '8' }).foto, '');
  assert.equal(textoChat({ content: 'vengo a bailar' }), 'vengo a bailar'); assert.equal(textoChat({}), ''); assert.equal(cuantosLikes({ count: 12 }), 12);
  assert.deepEqual(datosRegalo({ gift: { name: 'Rose', diamondCount: 1, type: 1 } }), { regalo: 'Rose', monedas: 1, racha: true });
  const c = new ContadorRachas(), g = n => ({ user, giftId: 5, groupId: '9', repeatCount: n, gift: { type: 1 } });
  assert.deepEqual([g(1), g(3)].map(x => c.nuevos(x)), [1, 2]); assert.equal(c.nuevos({ ...g(3), user: { id: '8' } }), 3);
});
test('usuario y frases', () => {
  assert.deepEqual(normalizarUsuario({ userId: '7', nickname: 'Ana', uniqueId: 'ana', profilePicture: { url: ['https://x'] } }),
    { id: '7', nombre: 'Ana', usuario: 'ana', foto: 'https://x' });
  for (let i = 0; i < 50; i++) assert.equal(typeof fraseVeredicto('quiero pizza', i % 2 === 0, frases), 'string');
  const lista = frasesFijas(frases);
  assert.ok(lista.length > 50 && lista.every(([r, t]) => ['jefe', 'ayudante', 'persona0', 'persona1'].includes(r) && t.length <= 240));
});

test('la respuesta corresponde al mensaje', () => {
  const f = JSON.parse(readFileSync(new URL('../frases.json', import.meta.url), 'utf8'));
  const casos = { 'vengo a comer tacos': 'tacos', 'vengo a hacer una boda': 'boda', 'vengo a comprar leche para el hogar': 'leche', 'Vengo a visitar a mi abuelita': 'abuelita', 'vengo a irme': 'irme', 'quiero comer piza': 'pizza', 'vengo a comer tacos con toda mi familia': 'tacos', 'quiero taaaacos': 'tacos', 'vengo por mi ex': 'ex', 'Vengo con un regalo': 'regalo', 'vengo a ver a mi papá': 'papa', 'vengo a comer papas': 'papas', 'quiero ser 911': '911', 'Quiero entrar': 'entrar', 'vengo a visitar a mi perrito muerto': 'muerto' };
  for (const [m, w] of Object.entries(casos)) assert.ok(temaDe(m, f)?.palabras.includes(w), `${m} → ${temaDe(m, f)?.palabras[0]}`);
  assert.equal(temaDe('asdf qwerty', f), null);
  assert.ok(siempreAprueba('vengo a visitar a mi perrito muerto', f)); assert.ok(!siempreAprueba('vengo por pizza', f));
  const a = fraseVeredicto('pizza', true, f); for (let i = 0; i < 5; i++) { const b = fraseVeredicto('pizza', true, f); assert.ok(f.porTema.find(t => t.palabras.includes('pizza')).aprobado.includes(b)); }
  assert.notEqual(fraseVeredicto('pizza', true, f), fraseVeredicto('pizza', true, f)); assert.ok(a);
  for (const t of f.porTema) assert.ok(t.siempreAprueba || t.rechazado.length, t.palabras[0]);
});

test('el humor del oficial cambia la suerte, sin pasarse', () => {
  assert.equal(probabilidad(0.5), 0.5);
  assert.ok(probabilidad(0.5, 90) > 0.5 && probabilidad(0.5, 10) < 0.5);
  assert.ok(probabilidad(1, 100) < 1 && probabilidad(0, 0) > 0);
  assert.ok(probabilidad(0.5, 0, 'feliz') > 0.9 && probabilidad(0.5, 100, 'furia') < 0.2);
});

test('cada tema tiene su reacción y hay frases para cada momento', () => {
  const animos = readFileSync(new URL('../public/js/jefe.js', import.meta.url), 'utf8');
  for (const t of frases.porTema) { const [animo, emoji] = t.reaccion.split(' '); assert.ok(emoji && new RegExp(`\\b${animo}: `).test(animos), t.reaccion); }
  for (const g of ['risa', 'horaFeliz', 'modoFuria', 'furiaPasa', 'baile', 'oficios', 'pideLikes', 'salvar', 'salvado', 'noSalvado', 'barreraLibre', 'ayudanteSi', 'ayudanteNo', 'ayudanteLikes', 'ayudanteRelleno', 'ayudanteLlama', 'ayudanteSalvar']) assert.ok(frases[g].length, g);
  assert.ok(config.premiosPorLikes.every(p => ['baile', 'lluvia', 'libres', 'feliz', 'fuegos'].includes(p)));
  assert.ok(config.likesPorPremio === 250 && config.premiosPorLikes[1] === 'baile'); // el primer baile, a los 500
});

test('entiende las órdenes de quien manda, aunque las escriba a su manera', () => {
  const casos = { 'LLUVIA': 'lluvia', 'síiii': 'si', 'nooo': 'no', 'que bailen todos': 'baile', 'Meteorito ya': 'meteorito', 'pasen': 'pasen', 'ruge': 'ruge' };
  for (const [t, o] of Object.entries(casos)) assert.equal(ordenDe(t), o, t);
  for (const t of ['vengo a comer una hamburguesa con todos', 'hola', 'quiero ver a mi abuelita']) assert.equal(ordenDe(t), '', t); // esto es un motivo, no una orden
});
test('los regalos se leen con nombres que se pueden pronunciar', () => {
  assert.equal(nombreHablado('user8372738'), ''); assert.equal(nombreHablado('MateoGamer_07'), 'Mateo Gamer');
  for (const [n, r, c] of [['Ana', 'Rose', 5], ['Luis', 'Lion', 1], ['💀', 'Rose', 1]]) { const t = leerRegalo(n, r, c); assert.ok(t.length > 8 && t.length < 240 && !/undefined|null/.test(t), t); }
  assert.match(leerRegalo('Ana', 'Rose', 5), /Ana.*5 rosas/); assert.match(leerRegalo('Luis', 'Helicopter', 1), /helicóptero/);
});
test('hay voces para cada privilegio, el inicio y el final', () => {
  for (const g of ['vip', 'helicoptero', 'protagonista', 'jefeMayor', 'jefeMayorPregunta', 'jefeMayorSi', 'jefeMayorNo', 'jefeMayorPiensa', 'alcalde', 'ordenAlcalde', 'rey', 'ordenRey', 'poderFin', 'leyenda', 'metaBaile', 'metaPremio', 'vecino', 'bus', 'inicioEspera', 'inicio', 'finalAviso', 'finalUltimo', 'finalAdios', 'pipoVip', 'pipoHelicoptero', 'pipoJefeMayor', 'pipoAlcalde', 'pipoRey', 'pipoVecino', 'pipoBus', 'pipoInicio', 'pipoFinal', 'pipoCompartir']) assert.ok(frases[g]?.length, g);
  for (const a of ['caravana', 'estatua', 'alcalde', 'leon']) assert.ok(config.regalos.find(r => r.accion === a).minutos > 0, a);
});

test('solo se graba lo que alguien dice', () => {
  const dichas = frasesFijas(frases).map(f => f[1]);
  assert.ok(!dichas.includes(frases.oficios[0]) && !dichas.includes(frases.porTema[0].reaccion) && dichas.includes(frases.baile[0]));
});

test('el baile dura justo lo que su música', async () => {
  const { BPM, PULSOS, PATRON } = await import('../public/js/baile.js');
  const py = readFileSync(new URL('../herramientas/musica.py', import.meta.url), 'utf8');
  assert.match(py, new RegExp(`Pista\\(${BPM}, ${PULSOS / 4}\\)`));
  assert.ok(py.includes(`PATRON = (${[...PATRON].join(', ')})`));
});

test('encuentra la velocidad y los golpes de un audio cualquiera', () => {
  const sr = 22050, pista = (seg, en, quieto = 0) => { const d = new Float32Array(sr * seg); for (const t of en) for (let i = 0; i < sr * 0.09; i++) { const k = Math.round(t * sr) + i; if (k < d.length) d[k] += Math.sin(i * 0.05) * Math.exp(-i / sr * 40) * 0.8; } for (let i = Math.round(quieto * sr); i < d.length; i++) d[i] += Math.sin(i * 0.31) * 0.01; return d; };
  for (const bpm of [100, 128, 150]) { const t = tempo(pista(14, Array.from({ length: 40 }, (_, i) => 0.3 + i * 60 / bpm)), sr); assert.ok(Math.abs(t.bpm - bpm) < 0.5, `${bpm}: ${t.bpm}`); assert.ok(Math.abs(t.desfase - 0.3) < 0.04, `${bpm}: ${t.desfase}`); }
  const g = golpes(pista(2, [0, 0.25, 0.5, 1]), sr); assert.equal(g.length, 4); assert.ok(Math.abs(g[3] - 1) < 0.03);
  const [a] = recorte(pista(3, [1.2, 2], 9), sr); assert.ok(Math.abs(a - 1.2) < 0.05);
});

test('la batería solo acompaña a canciones con pulso parejo', async () => {
  const { bateria, pulsoFirme } = await import('../public/js/ritmo.js'), sr = 22050;
  const p = pulsoFirme(bateria(60, sr, { bpm: 144, desfase: 0.12 }), sr), T = 60 / 144, x = (p.desfase - 0.12) / T; assert.ok(Math.abs(p.bpm - 144) < 0.05, String(p.bpm)); assert.ok(Math.abs(x - Math.round(x)) * T < 0.02); assert.equal(Math.round(x) % 2, 0);
  const a = bateria(30, sr, { bpm: 100, desfase: 0 }), b = bateria(30, sr, { bpm: 137, desfase: 0 }), mezcla = new Float32Array(sr * 60); mezcla.set(a); mezcla.set(b, a.length); assert.equal(pulsoFirme(mezcla, sr), null); assert.equal(pulsoFirme(new Float32Array(sr * 60), sr), null);
});

test('hay un archivo para cada sonido del público y de comedia', async () => {
  const js = readFileSync(new URL('../public/js/audio.js', import.meta.url), 'utf8'), lista = n => js.match(new RegExp(`${n} = \\[([^\\]]+)\\]`))[1].match(/\w+/g);
  for (const n of [...lista('MUESTRAS'), ...lista('PUBLICO')]) assert.ok(readFileSync(new URL(`../public/efectos/${n}.mp3`, import.meta.url)).length > 2000, n);
});

test('adivina hombre o mujer por el nombre', () => {
  for (const [g, lista] of [['mujer', ['Valeria', 'valeriaaaa 💕', '𝓥𝓪𝓵𝓮𝓻𝓲𝓪', 'ᴋɪᴀʀᴀ', 'María José', 'LuzMaria', 'La Chola', 'camilavirus']], ['hombre', ['José María', 'Diego Luna', 'jhon_perú', 'ElTigre', 'Marcoslive', 'papi rico']], ['', ['Pizza lover', 'user7283718', '💀', 'Alex', '']]])
    for (const n of lista) assert.equal(generoDe(n), g, n);
  assert.equal(generoDe('💀', 'soycamila22'), 'mujer');
  assert.equal(esMujer({ id: '1', nombre: 'Valeria' }), true);
  assert.equal(typeof esMujer({ id: '1', nombre: '💀' }), 'boolean'); // si no se sabe, siempre sale lo mismo para esa persona
  assert.equal(esMujer({ id: '77', nombre: '💀' }), esMujer({ id: '77', nombre: 'x' }));
});
