import http from 'node:http';
import path from 'node:path';
import { readFileSync, writeFileSync, mkdirSync, createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Sonidos, volumenes } from './sonidos.js';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { ConexionTikTok } from './tiktok.js';
import { Elegidor } from './ia.js';
import { Voces, leerClave, frasesPagadas } from './voz.js';
import { Leyendas } from './leyendas.js';
import { muestras } from './regalos.js';
import { agrandar } from './abrir.js';
import { spawn } from 'node:child_process';
import qrcode from 'qrcode-generator';
import { claveBuena, claveNueva, direccionFuera, direcciones, origenBueno, permiso, navegadorDe } from './celular.js';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const DATOS = path.join(RAIZ, 'datos');
const AJUSTES = path.join(DATOS, 'ajustes.json');
mkdirSync(DATOS, { recursive: true });
const sonidos = new Sonidos(path.join(RAIZ, 'mis-sonidos'));
const leer = n => JSON.parse(readFileSync(path.join(RAIZ, n), 'utf8'));
const config = leer('config.json');
const PUERTO = Number(process.env.PORT || config.puerto), CELULAR = process.env.CELULAR === '1';
let ajustes = {};
try { ajustes = JSON.parse(readFileSync(AJUSTES, 'utf8')); } catch { /* primera vez */ }
// clave del panel en otro celular: se crea una vez en esta PC y viaja solo dentro del código QR
if (CELULAR && !ajustes.clavePanel) { ajustes.clavePanel = claveNueva(); writeFileSync(AJUSTES, JSON.stringify(ajustes)); }
const quien = (req, ruta) => permiso({ ip: req.socket.remoteAddress, metodo: req.method, host: req.headers.host, ruta, cookie: req.headers.cookie }, { puerto: PUERTO, clave: ajustes.clavePanel });

const voces = new Voces(DATOS, config.voces, { clave: leerClave(RAIZ, 'elevenlabs'), grabadas: path.join(RAIZ, 'grabadas'), frases: frasesPagadas(leer('frases.json'), config.frasesElevenLabs) });
const ia = new Elegidor({ clave: leerClave(RAIZ, 'gemini'), modelo: config.modeloIA, frases: leer('frases.json') });
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
// Solo se descargan fotos desde los servidores de imágenes de TikTok
export const HOST_FOTO = /(^|\.)(tiktokcdn(-[a-z]+)?|ttwstatic|ibyteimg|byteimg)\.com$/;

async function archivo(res, base, relativa) {
  const ruta = path.join(base, path.normalize('/' + relativa));
  try {
    if (!ruta.startsWith(base) || !(await stat(ruta)).isFile()) throw 0;
    res.writeHead(200, { 'content-type': TIPOS[path.extname(ruta)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    createReadStream(ruta).pipe(res);
  } catch { res.writeHead(404).end('No existe'); }
}

// null si la dirección no es de TikTok; si TikTok no responde bien, lanza un error
async function bajarFoto(direccion) {
  const u = URL.canParse(direccion) ? new URL(direccion) : null;
  if (u?.protocol !== 'https:' || !HOST_FOTO.test(u.hostname)) return null;
  const r = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(8000) }), tipo = r.headers.get('content-type') || '';
  if (!r.ok || !tipo.startsWith('image/') || Number(r.headers.get('content-length')) > 3e6) throw new Error('foto no disponible');
  return { tipo, datos: Buffer.from(await r.arrayBuffer()) };
}
async function foto(res, direccion) {
  try {
    const f = await bajarFoto(direccion); if (!f) return res.writeHead(400).end();
    res.writeHead(200, { 'content-type': f.tipo, 'cache-control': 'max-age=3600' }).end(f.datos);
  } catch { res.writeHead(502).end(); }
}
const leyendas = new Leyendas(DATOS, config.leyendaDesde || 2000, bajarFoto);

async function voz(res, rol, texto) {
  if (!texto || texto.length > 240) return res.writeHead(400).end();
  try { const f = await voces.obtener(rol, texto); if (path.basename(f).startsWith('el-')) res.setHeader('x-voz', 'elevenlabs'); await archivo(res, path.dirname(f), path.basename(f)); }
  catch (e) { console.error('[Voz]', e.message); res.writeHead(503).end(); }
}

const servidor = http.createServer((req, res) => {
  if (!URL.canParse(req.url, 'http://localhost')) return res.writeHead(400).end();
  const u = new URL(req.url, 'http://localhost');
  let p; try { p = decodeURIComponent(u.pathname); } catch { return res.writeHead(400).end(); }
  // el QR del panel trae la clave: se guarda en el celular y se quita de la dirección, para que no se vea en pantalla
  if (p === '/entrar' && CELULAR && quien(req, '/')) {
    if (!claveBuena(u.searchParams.get('clave'), ajustes.clavePanel)) return res.writeHead(403).end();
    return res.writeHead(302, { location: '/panel', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'set-cookie': `panel=${ajustes.clavePanel}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000` }).end();
  }
  const nivel = quien(req, p);
  if (!nivel) return res.writeHead(403, { 'content-type': TIPOS['.html'] }).end('<meta name="viewport" content="width=device-width"><p style="font:20px system-ui;padding:24px">Para abrir el panel, escanea su código QR en el panel de la PC.</p>');
  if (p === '/config.json') {
    const { claveEuler, ...publica } = { ...leer('config.json'), ...volumenes(ajustes.volumenes) }; // lo que se movió en el panel manda sobre config.json
    res.writeHead(200, { 'content-type': TIPOS['.json'], 'cache-control': 'no-store' });
    return res.end(JSON.stringify(publica));
  }
  if (p === '/frases.json') return archivo(res, RAIZ, 'frases.json');
  if (p === '/foto') return foto(res, u.searchParams.get('url') || '');
  if (p === '/voz') return voz(res, u.searchParams.get('rol'), u.searchParams.get('texto'));
  if (p === '/sonidos.json') return res.writeHead(200, { 'content-type': TIPOS['.json'], 'cache-control': 'no-store' }).end(JSON.stringify(sonidos.lista()));
  const suyo = /^\/sonidos\/(fondo|cambio|baile)$/.exec(p);
  if (suyo && ['POST', 'PUT', 'DELETE'].includes(req.method)) {
    if (!origenBueno(nivel, req.headers.origin, req.headers.host)) return res.writeHead(403).end(); // solo el panel
    return sonidos.atender(req, suyo[1], u.searchParams).then(() => { emitir({ tipo: 'sonidos' }); res.writeHead(204).end(); }, e => res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8', connection: 'close' }).end(e.message));
  }
  if (p.startsWith('/sonidos/')) return archivo(res, sonidos.carpeta, p.slice(9));
  if (p.startsWith('/leyendas/')) return archivo(res, leyendas.fotos, p.slice(10));
  if (p.startsWith('/three/')) return archivo(res, path.join(RAIZ, 'node_modules/three/'), p.slice(7));
  archivo(res, path.join(RAIZ, 'public/'), p === '/' ? 'index.html' : p === '/panel' ? 'panel.html' : p);
});

const wss = new WebSocketServer({ server: servidor, path: '/ws', maxPayload: 64 * 1024, verifyClient: ({ origin, req }) => { const n = quien(req, '/ws'); return (n === 'pc' && !origin) || origenBueno(n, origin, req.headers.host); } });
const emitir = m => { const t = JSON.stringify(m); for (const c of wss.clients) if (c.readyState === 1) c.send(t); };
// el panel de la PC muestra qué abrir en cada celular; el panel que ya está en un celular solo ve si el juego sigue abierto
const qr = texto => { const q = qrcode(0, 'M'); q.addData(texto); q.make(); return q.createSvgTag({ cellSize: 4, margin: 12, scalable: true }); };
const enlaces = ip => { if (!ip) return null; const base = `http://${ip}:${PUERTO}`; return { juego: base, qrJuego: qr(base), qrPanel: qr(`${base}/entrar?clave=${ajustes.clavePanel}`) }; };
const avisarCelular = () => {
  if (!CELULAR) return; const abiertos = [...wss.clients].filter(c => c.esJuego && c.readyState === 1), viendo = abiertos.length, navegador = abiertos.at(-1)?.navegador || null, imagen = abiertos.at(-1)?.imagen || null;
  const pc = JSON.stringify({ tipo: 'celular', casa: enlaces(direcciones()[0]), fuera: enlaces(direccionFuera()), viendo, navegador, imagen }), lejos = JSON.stringify({ tipo: 'celular', viendo, navegador, imagen });
  for (const c of wss.clients) if (c.readyState === 1 && c.nivel !== 'juego') c.send(c.nivel === 'pc' ? pc : lejos);
};
if (CELULAR) setInterval(() => { avisarCelular(); emitir({ tipo: 'latido' }); }, 15000); // el latido avisa a los celulares si se cortó la señal
const verLeyendas = () => ({ tipo: 'leyendas', lista: leyendas.lista() });
const anotar = (m, prueba) => leyendas.anotar(m.usuario || {}, (+m.monedas || 0) * Math.max(1, +m.cantidad || 1), prueba).then(cambio => cambio && emitir(verLeyendas()), e => console.error('[Leyendas]', e.message));
const tiktok = new ConexionTikTok(m => { emitir(m); if (m.tipo === 'regalo') anotar(m); }, config.claveEuler, lista => { catalogo = muestras(lista, config.regalos); emitir({ tipo: 'catalogo', lista: catalogo }); });
let catalogo = [];

wss.on('connection', (c, req) => {
  c.nivel = quien(req, '/ws'); c.esJuego = c.nivel !== 'pc' && !/[?&]panel\b/.test(req.url); c.navegador = navegadorDe(req.headers['user-agent']); avisarCelular(); c.on('close', avisarCelular);
  if (c.esJuego) c.nivel = 'juego'; // la pantalla del juego nunca da órdenes, aunque el celular tenga la clave
  c.send(JSON.stringify(tiktok.estado)); c.send(JSON.stringify({ tipo: 'ia', activa: ia.activa })); c.send(JSON.stringify(verLeyendas())); c.send(JSON.stringify({ tipo: 'catalogo', lista: catalogo }));
  c.on('error', () => {});
  c.on('message', datos => {
    let m; try { m = JSON.parse(datos); } catch { return; }
    if (!m || (c.nivel === 'juego' && m.tipo !== 'elegir' && m.tipo !== 'imagen')) return;
    if (m.tipo === 'imagen') { const n = x => Math.min(4000, Math.max(0, Math.round(+x) || 0)); c.imagen = { ancho: n(m.ancho), cuadros: n(m.cuadros) }; if (!CELULAR) emitir({ tipo: 'imagenPC', ...c.imagen, ventana: n(m.ventana), quiere: config.anchoVentana || 0 }); return; }
    if (m.tipo === 'conectar' && typeof m.usuario === 'string') {
      ajustes.usuario = m.usuario.trim().replace(/^@/, '');
      writeFileSync(AJUSTES, JSON.stringify(ajustes));
      tiktok.conectar(ajustes.usuario);
    } else if (m.tipo === 'desconectar') tiktok.desconectar();
    else if (m.tipo === 'agrandar') { if (c.nivel === 'pc' && process.platform === 'win32' && config.anchoVentana) spawn('powershell', agrandar(config.anchoVentana), { stdio: 'ignore', windowsHide: true }).once('error', () => {}); }
    else if (m.tipo === 'volumenes') { const v = volumenes(m.valores); ajustes.volumenes = { ...ajustes.volumenes, ...v }; writeFileSync(AJUSTES, JSON.stringify(ajustes)); emitir({ tipo: 'volumenes', valores: v }); }
    else if (m.tipo === 'elegir' && Array.isArray(m.mensajes)) {
      const mensajes = m.mensajes.slice(0, 15).filter(x => typeof x?.id === 'string' && typeof x.texto === 'string').map(x => ({ id: x.id, texto: x.texto.slice(0, 120) }));
      ia.elegir(mensajes).then(elegidas => c.readyState === 1 && c.send(JSON.stringify({ tipo: 'elegidas', elegidas })));
    }
    else if (m.tipo === 'borrarLeyendas') { leyendas.borrar(); emitir(verLeyendas()); }
    else if (['chat', 'regalo', 'seguidor', 'compartir', 'like', 'orden', 'situacion'].includes(m.tipo)) { // panel de prueba y órdenes
      emitir(m); if (m.tipo === 'regalo') anotar(m, true); if (m.tipo === 'orden' && m.nombre === 'reiniciar') { leyendas.olvidarPruebas(); emitir(verLeyendas()); }
    }
  });
});

servidor.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está en uso: ¿el juego ya está abierto?` : e.message);
  process.exit(1);
});
servidor.listen(PUERTO, CELULAR ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`\n  Juego:  http://localhost:${PUERTO}\n  Panel:  http://localhost:${PUERTO}/panel\n`);
  if (process.platform === 'win32') spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', path.join(RAIZ, 'servidor', 'despierto.ps1'), '-Juego', String(process.pid), '-Pantalla', CELULAR ? '0' : '1'], { stdio: 'ignore', windowsHide: true }).once('error', () => {});
  if (CELULAR) console.log(`  En tu celular, con el mismo Wi-Fi, abre en Chrome:  ${direcciones().map(ip => `http://${ip}:${PUERTO}`).join('  o  ') || '(esta PC no está conectada a una red)'}\n`);
  if (config.mostrarPanelRegalos) tiktok.verRegalos();
  const usuario = config.usuarioTikTok || ajustes.usuario;
  if (usuario && config.conectarAlIniciar) tiktok.conectar(usuario);
  else console.log('Escribe tu usuario de TikTok en el panel para conectar tu live.');
});
