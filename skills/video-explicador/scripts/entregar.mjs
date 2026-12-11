// Render, compresión y tira de revisión en un paso.
// Uso (desde la carpeta del proyecto): node entregar.mjs [salida.mp4] [fps=30]
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';

const [salida = 'video.mp4', fps = '30'] = process.argv.slice(2);
if (!fs.existsSync('index.html')) { console.error('Corre esto dentro de la carpeta del proyecto (falta index.html).'); process.exit(1); }
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });

try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); execFileSync('ffprobe', ['-version'], { stdio: 'ignore' }); }
catch { console.error('Faltan ffmpeg y ffprobe en el PATH. Instálalos y repite.'); process.exit(1); }

execFileSync(`npx --yes hyperframes@0.10 render --fps ${Number(fps)} --output render.mp4`, { stdio: 'inherit', shell: true });
ff('-i', 'render.mp4', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '14M', '-bufsize', '28M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', salida);
const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', salida]).toString());
ff('-i', salida, '-vf', `fps=${(24 / dur).toFixed(4)},scale=270:-2,tile=8x3`, '-frames:v', '1', 'tira.jpg');
console.log(`${salida}: ${dur.toFixed(1)} s, ${(fs.statSync(salida).size / 1e6).toFixed(1)} MB. Abre tira.jpg y revísala antes de entregar. render.mp4 es el original sin comprimir: ya no hace falta.`);
