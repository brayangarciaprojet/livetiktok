// Abre el juego en su propia ventana, sin pestañas ni barra, lista para capturarla en el live; el panel va aparte.
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
// Chrome y, si no está, Edge (viene con Windows)
export function navegadores(e) {
  const bases = [e.ProgramFiles, e['ProgramFiles(x86)'], e.LOCALAPPDATA].filter(Boolean);
  return ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe'].flatMap(n => bases.map(b => path.win32.join(b, n)));
}
// El perfil propio hace que estas opciones valgan aunque el navegador ya esté abierto: suena sin hacer clic y no se pausa si otra ventana lo tapa
export const opciones = (url, perfil) => [`--app=${url}`, `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--disable-features=CalculateNativeWinOcclusion,Translate', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--window-size=560,1000', '--window-position=0,0'];

const suelto = (programa, args) => new Promise(r => { const p = spawn(programa, args, { detached: true, stdio: 'ignore' }); p.once('error', () => r(false)); p.once('spawn', () => { p.unref(); r(true); }); });
const normal = url => suelto('cmd', ['/c', 'start', '', url]); // con el navegador de siempre

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = `http://localhost:${process.env.PORT || JSON.parse(readFileSync(path.join(RAIZ, 'config.json'), 'utf8')).puerto}`;
  for (let i = 0; i < 60; i++) { if (await fetch(base).then(r => r.ok, () => false)) break; await new Promise(r => setTimeout(r, 500)); }
  await normal(`${base}/panel`);
  const programa = process.env.NAVEGADOR || navegadores(process.env).find(p => existsSync(p));
  if (!programa || !await suelto(programa, opciones(`${base}/?ventana`, path.join(RAIZ, 'datos', 'ventana')))) await normal(base);
}
