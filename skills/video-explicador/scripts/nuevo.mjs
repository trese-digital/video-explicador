// Crea un proyecto de video a partir de una plantilla de estilo.
// Uso: node nuevo.mjs <estilo> <carpeta-destino>
// La primera vez descarga de npm las librerías y fuentes (GSAP, Three.js, Fontsource) a ~/.cache/video-explicador.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url'; import { execSync } from 'node:child_process';

const LIBS = {
  gsap: '3.15.0', three: '0.187.0',
  '@fontsource/archivo': '5', '@fontsource/barlow-condensed': '5', '@fontsource/bricolage-grotesque': '5',
  '@fontsource/fraunces': '5', '@fontsource/gochi-hand': '5', '@fontsource/sora': '5',
};

const plantillas = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'plantillas');
const [estilo, destino] = process.argv.slice(2);
const estilos = fs.readdirSync(plantillas);
const [may, men] = process.versions.node.split('.').map(Number);
if (may < 22 || (may === 22 && men < 19)) { console.error(`Hyperframes necesita Node 22.19 o superior y tienes ${process.versions.node}.`); process.exit(1); }
if (!estilos.includes(estilo) || !destino) { console.error(`${estilo && !estilos.includes(estilo) ? `El estilo "${estilo}" no existe.\n` : ''}Uso: node nuevo.mjs <estilo> <carpeta>\nEstilos: ${estilos.join(', ')}`); process.exit(1); }
const out = path.resolve(destino);
if (fs.existsSync(out) && fs.readdirSync(out).length) { console.error('Esa carpeta ya tiene archivos; elige una nueva o vacía.'); process.exit(1); }

const src = path.join(plantillas, estilo);
const archivos = fs.readdirSync(src);
const codigo = archivos.map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');

// qué archivo de qué paquete necesita esta plantilla: [paquete, ruta en el paquete, ruta en assets/]
const usa = [['gsap', 'dist/gsap.min.js', 'gsap.min.js']];
for (const [, archivo, familia] of codigo.matchAll(/assets\/fonts\/(([a-z-]+)-latin-\d+-normal\.woff2)/g)) usa.push([`@fontsource/${familia}`, `files/${archivo}`, `fonts/${archivo}`]);
if (codigo.includes('three.module.js')) for (const f of ['three.module.js', 'three.core.js']) usa.push(['three', `build/${f}`, f]);
if (codigo.includes('RoundedBoxGeometry.js')) usa.push(['three', 'examples/jsm/geometries/RoundedBoxGeometry.js', 'RoundedBoxGeometry.js']);

const cache = path.join(os.homedir(), '.cache', 'video-explicador');
const ruta = (paquete, archivo) => path.join(cache, 'node_modules', paquete, archivo);
const faltan = [...new Set(usa.filter(([p, a]) => !fs.existsSync(ruta(p, a))).map(([p]) => p))];
if (faltan.length) {
  console.log(`Descargando de npm (solo la primera vez): ${faltan.join(', ')}`);
  fs.mkdirSync(cache, { recursive: true });
  if (!fs.existsSync(path.join(cache, 'package.json'))) fs.writeFileSync(path.join(cache, 'package.json'), '{"name":"video-explicador-cache","private":true}');
  try { execSync(`npm install --ignore-scripts --no-audit --no-fund ${faltan.map(p => `${p}@${LIBS[p]}`).join(' ')}`, { cwd: cache, stdio: 'inherit' }); }
  catch { console.error('No se pudieron descargar las librerías. Revisa tu conexión y que npm funcione, y repite el comando.'); process.exit(1); }
}

fs.mkdirSync(out, { recursive: true });
for (const f of archivos) fs.copyFileSync(path.join(src, f), path.join(out, f));
for (const [paquete, archivo, a] of usa) {
  const final = path.join(out, 'assets', a);
  fs.mkdirSync(path.dirname(final), { recursive: true });
  fs.copyFileSync(ruta(paquete, archivo), final);
}

const nombre = path.basename(out).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify({ name: nombre, private: true, version: '1.0.0' }, null, 2));
console.log(`Listo: ${out}\nEstilo: ${estilo}\nSiguiente: cd a la carpeta y "npx hyperframes@0.10 lint"`);
