/* Graba voces.bin con todo lo que dice la app. Hay que repetirlo si cambia algún texto de voz en datos.js.
   Uso (Windows, con ffmpeg): node herramientas/voces.mjs
   voces.bin: 4 bytes con el largo del índice, el índice JSON { texto: [inicio, largo] } y los MP3 seguidos. */
import { createRequire } from 'module'; import { execFileSync, execFile } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), raiz = path.dirname(aqui), req = createRequire(import.meta.url), M = req(raiz + '/motor.js'), D = req(raiz + '/datos.js');
const TODOS = ['', 'm', '7', 'm7', 'maj7', 'sus2', 'sus4', 'add9', 'dim'].flatMap(t => M.NOM.map((_, r) => M.nombre(r, t)));
const T = new Set(), di = t => [false, true].forEach(l => D.trozos(t, l).forEach(x => T.add(x)));
Object.values(D.FRASES).forEach(di); D.UNIDADES.forEach(u => u.l.forEach(l => l.p.forEach(p => (p.d || []).forEach(d => di(d.v)))));
D.PATRONES.forEach(p => D.cuenta(p.p).forEach(c => di(c.v))); M.NOM.forEach(n => di(`[${n}]`)); for (let i = 0; i <= 80; i++) di(String(i));
D.CANCIONES.forEach(c => [...c.x.matchAll(/\[([^\]:]+)/g)].forEach(m => di(`{${m[1]}}`)));
for (const a of TODOS) { di(`{${a}}`); D.pasos(a).forEach(p => di(p.v)); for (const b of TODOS) D.movimiento(a, b).forEach(p => di(p.v)); }
for (let c = 1; c <= 6; c++) { di(`String ${c}, open.`); for (let f = 1; f <= 13; f++) di(`String ${c}, fret ${f}.`); for (let d = 1; d < 5; d++) for (let f = 1; f <= 13; f++) if (f >= d) di(D.sitio({ d, f, c: [6 - c] })); }
const l = [...T].sort(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voces-'));
const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* La letra de una nota suelta («A») se deletrea, para que no suene como el artículo. */
const ssml = s => `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">${xml(s).replace(/^([A-G])(?=$| (sharp|flat|major|minor|seven|suspended|add|diminished))/, '<say-as interpret-as="characters">$1</say-as>')}</speak>`;
fs.writeFileSync(tmp + '/lista.json', JSON.stringify(l.map(ssml)));
console.log(l.length, 'trozos'); execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', aqui + '/voces.ps1', tmp], { stdio: 'inherit' });
/* Sin silencios en las puntas, volumen parejo y MP3 ligero. */
const filtro = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,acompressor=threshold=-20dB:ratio=3:makeup=6dB,alimiter=limit=0.9,apad=pad_dur=0.03';
let k = 0; const uno = async () => { while (k < l.length) { const i = k++; await new Promise((ok, mal) => execFile('ffmpeg', ['-v', 'error', '-y', '-i', `${tmp}/${i}.wav`, '-af', filtro, '-ac', '1', '-ar', '22050', '-b:a', '24k', '-write_xing', '0', '-map_metadata', '-1', '-id3v2_version', '0', `${tmp}/${i}.mp3`], e => e ? mal(e) : ok())); } };
await Promise.all(Array.from({ length: 6 }, uno));
const ind = {}, partes = []; let o = 0; l.forEach((t, i) => { const b = fs.readFileSync(`${tmp}/${i}.mp3`); if (b.length < 300) throw Error('Vacío: ' + t); ind[t] = [o, b.length]; o += b.length; partes.push(b); });
const cab = Buffer.from(JSON.stringify(ind)), n = Buffer.alloc(4); n.writeUInt32LE(cab.length); fs.writeFileSync(raiz + '/voces.bin', Buffer.concat([n, cab, ...partes])); fs.rmSync(tmp, { recursive: true });
console.log('voces.bin', Math.round((o + cab.length) / 1024), 'KB');
