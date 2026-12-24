// npm run voces → graba por adelantado todas las frases de frases.json
import { readFileSync } from 'node:fs';
import { Voces, leerClave, frasesFijas, frasesPagadas } from './voz.js';

const raiz = new URL('../', import.meta.url);
const leer = n => JSON.parse(readFileSync(new URL(n, raiz), 'utf8'));
const { fileURLToPath } = await import('node:url');
const lista = frasesFijas(leer('frases.json'));
const voces = new Voces(fileURLToPath(new URL('datos', raiz)), leer('config.json').voces, { clave: leerClave(fileURLToPath(raiz), 'elevenlabs'), grabadas: fileURLToPath(new URL('grabadas', raiz)), frases: frasesPagadas(leer('frases.json'), leer('config.json').frasesElevenLabs) });
let bien = 0;
for (const [rol, texto] of lista) {
  try { await voces.obtener(rol, texto); bien++; process.stdout.write(`\rVoces listas: ${bien}/${lista.length}`); }
  catch (e) { console.error(`\nFalló "${texto}": ${e.message}`); voces.pausaHasta = 0; if (!bien) break; }
}
console.log(bien === lista.length ? '\nTodas las voces están grabadas.' : '\nFaltan voces. Revisa tu internet y vuelve a intentar.');
process.exit(bien === lista.length ? 0 : 1);
