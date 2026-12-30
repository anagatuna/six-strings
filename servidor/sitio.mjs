/* Publica la app en Cloudflare. Sube solo los archivos que la app usa (la lista de sw.js), nunca el resto de la carpeta.
   node sitio.mjs           publica
   node sitio.mjs --prueba  solo prepara .sitio y comprueba */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url)), app = join(aqui, '..'), sitio = join(aqui, '.sitio');
const lista = [...readFileSync(join(app, 'sw.js'), 'utf8').match(/const F = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './').concat('sw.js');
const pide = [...readFileSync(join(app, 'index.html'), 'utf8').matchAll(/(?:src|href)="([\w.-]+\.\w+)"/g)].map(m => m[1]).filter(f => !lista.includes(f));
if (pide.length) throw new Error('index.html usa archivos que no están en sw.js: ' + pide.join(', '));
rmSync(sitio, { recursive: true, force: true }); mkdirSync(sitio);
for (const f of lista) cpSync(join(app, f), join(sitio, f));
console.log(readdirSync(sitio).length + ' archivos: ' + readdirSync(sitio).join(' '));
if (!process.argv.includes('--prueba')) execSync('npx wrangler deploy -c sitio.toml', { cwd: aqui, stdio: 'inherit', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
