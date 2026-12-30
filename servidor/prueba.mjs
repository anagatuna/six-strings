/* node prueba.mjs — contra el servidor local (npx wrangler dev --port 8787). */
import assert from 'assert'; import { acuerdo, cercanas, clave, valida } from './src/index.js';
const U = 'http://127.0.0.1:8787', O = 'http://127.0.0.1:8766', T = 'Prueba ' + Date.now(), ap = n => String(n).padStart(16, '0');
const S = [[0, 'N'], [2, 'C'], [20, 'G'], [40, 'Am'], [60, 'F'], [80, 'C']], M = [[0, 'D'], [20, 'Em'], [40, 'A'], [60, 'D']];
const pon = async (x, g = 'prueba-local') => { const r = await fetch(U + '/cancion', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Grupo': g, Origin: O }, body: typeof x === 'string' ? x : JSON.stringify({ t: T, a: 'Ana, Luis', dur: 100, tipo: 'directo', segs: S, capo: 0, aparato: ap(1), ...x }) }); return [r.status, await r.json()]; };
const da = async (t = T, a = 'Ana', dur = 101) => { const r = await fetch(U + '/cancion?' + new URLSearchParams({ t, a, dur }), { headers: { Origin: O } }); return [r.status, await r.json(), r.headers.get('access-control-allow-origin')]; };
assert.equal(clave('Song (Live)', 'A, B'), clave('song', 'a')); assert.equal(clave('Blank Space', 'Taylor Swift') === clave('Space', 'Taylor Swift'), false); assert.ok(clave('사랑', '아이유')); assert.equal(clave('!!', 'x'), null);
assert.equal(acuerdo(S, S, 100), 1); assert.ok(acuerdo(S, M, 100) < .1); assert.equal(acuerdo([[0, 'C#7']], [[0, 'C#']], 10), 1);
{ const f = (id, dur, segs = '[]') => ({ id, dur, segs }), v = (l, d) => cercanas(l, d).map(x => x.id).join(); assert.equal(v([f(1, 175)], 169.3), '1'); assert.equal(v([f(1, 175), f(2, 169)], 169.3), '2'); assert.equal(v([f(1, 175), f(2, 163), f(3, 176)], 170), '1,3'); assert.equal(v([f(1, 175), f(4, 169, null)], 169.3), '1,4'); assert.equal(v([], 100), ''); }
assert.deepEqual((await da()).slice(0, 3), [200, null, O]);
assert.equal((await pon({}, 'mala'))[0], 403); assert.equal((await pon({}, ''))[0], 403); assert.equal((await pon('{'))[0], 400); assert.equal((await pon('x'.repeat(70000)))[0], 413);
for (const m of [{ segs: [[0, '<img>'], [1, 'C']] }, { segs: [[5, 'C'], [1, 'G']] }, { segs: null }, { capo: 1.5 }, { capo: -5 }, { patron: 'XX' }, { bpm: 999 }, { aparato: 'a' }, { dur: '100' }, { t: '' }, { tipo: 'oido' }]) assert.equal((await pon(m))[0], 400, JSON.stringify(m));
assert.equal((await pon({}))[0], 201); let r = (await da())[1]; assert.equal(r.estado, 'nueva'); assert.deepEqual(r.segs, S); assert.equal((await da(T, 'Ana', 110))[1], null); assert.deepEqual((await da(T, 'Ana', 94))[1].segs, S, 'otra duración de la misma grabación');
await pon({}); assert.equal((await da())[1].estado, 'nueva', 'el mismo aparato no cuenta dos veces');
await pon({ aparato: ap(2), segs: M }); assert.equal((await da())[1].estado, 'dudosa');
await pon({ aparato: ap(3) }); r = (await da())[1]; assert.equal(r.estado, 'coincide'); assert.equal(r.iguales, 1); assert.deepEqual(r.segs, S, 'gana la mayoría');
await pon({ tipo: 'mano', segs: null, bpm: 120, patron: 'A-AU-UAU' }); r = (await da())[1]; assert.deepEqual(r.ritmo, { bpm: 120, p: 'A-AU-UAU' }); assert.deepEqual(r.segs, S);
await pon({ tipo: 'mano', segs: M, capo: 2 }); r = (await da())[1]; assert.equal(r.tipo, 'mano'); assert.equal(r.capo, 2); assert.equal(r.ritmo.bpm, 120);
await Promise.all(Array.from({ length: 20 }, (_, i) => pon({ aparato: ap(100 + i) }))); assert.equal((await da())[1].tipo, 'mano', 'muchas lecturas no echan la corregida');
assert.equal((await fetch(U + '/cancion?t=a&a=b&dur=60', { headers: { Origin: 'https://otro.example' } })).headers.get('access-control-allow-origin'), null);
assert.equal((await fetch(U + '/cancion', { method: 'DELETE' })).status, 405); assert.ok(valida(null));
const lis = await (await fetch(U + '/canciones')).json(), mia = lis.filter(x => x.t === T); assert.equal(mia.length, 1, 'cada canción sale una vez'); assert.deepEqual(Object.keys(mia[0]).sort(), ['a', 'dur', 'revisada', 't'], 'sin datos del aparato');
console.log('Todo bien. Canción:', T);
