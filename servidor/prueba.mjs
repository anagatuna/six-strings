/* node prueba.mjs, con google-falso.mjs y el servidor local en marcha (README). */
import assert from 'assert'; import { randomBytes } from 'node:crypto'; import { acuerdo, cercanas, clave, valida } from './src/index.js';
const U = 'http://127.0.0.1:8787', O = 'http://127.0.0.1:8766', T = 'Prueba ' + Date.now(), ap = n => String(n).padStart(16, '0');
const S = [[0, 'N'], [2, 'C'], [20, 'G'], [40, 'Am'], [60, 'F'], [80, 'C']], M = [[0, 'D'], [20, 'Em'], [40, 'A'], [60, 'D']];
const entra = async (sub, name) => { const nonce = randomBytes(20).toString('hex'), token = await (await fetch('http://127.0.0.1:8799/firma?' + new URLSearchParams({ nonce, sub, name }))).text(); return (await (await fetch(U + '/entrar', { method: 'POST', body: JSON.stringify({ token, nonce }) })).json()).sesion; };
const [ana, luis, eva, zoe] = await Promise.all(['Ana Uno', 'Luis Dos', 'Eva Tres', 'Zoe Cuatro'].map((n, i) => entra(T + i, n)));
const grupo = async (s, m, b) => { const r = await fetch(U + '/grupo', { method: m, headers: s ? { Authorization: 'Bearer ' + s } : {}, body: b && JSON.stringify(b) }); return [r.status, await r.json()]; };
const pon = async (x, g = ana) => { const r = await fetch(U + '/cancion', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(g ? { Authorization: 'Bearer ' + g } : {}), Origin: O }, body: typeof x === 'string' ? x : JSON.stringify({ t: T, a: 'Ana, Luis', dur: 100, tipo: 'directo', segs: S, capo: 0, aparato: ap(1), ...x }) }); return [r.status, await r.json()]; };
const da = async (t = T, a = 'Ana', dur = 101, s) => { const r = await fetch(U + '/cancion?' + new URLSearchParams({ t, a, dur }), { headers: { Origin: O, ...(s ? { Authorization: 'Bearer ' + s } : {}) } }); return [r.status, await r.json(), r.headers.get('access-control-allow-origin')]; };
assert.equal(clave('Song (Live)', 'A, B'), clave('song', 'a')); assert.equal(clave('Blank Space', 'Taylor Swift') === clave('Space', 'Taylor Swift'), false); assert.ok(clave('사랑', '아이유')); assert.equal(clave('!!', 'x'), null);
assert.equal(acuerdo(S, S, 100), 1); assert.ok(acuerdo(S, M, 100) < .1); assert.equal(acuerdo([[0, 'C#7']], [[0, 'C#']], 10), 1);
{ const f = (id, dur, segs = '[]') => ({ id, dur, segs }), v = (l, d) => cercanas(l, d).map(x => x.id).join(); assert.equal(v([f(1, 175)], 169.3), '1'); assert.equal(v([f(1, 175), f(2, 169)], 169.3), '2'); assert.equal(v([f(1, 175), f(2, 163), f(3, 176)], 170), '1,3'); assert.equal(v([f(1, 175), f(4, 169, null)], 169.3), '1,4'); assert.equal(v([], 100), ''); }
assert.deepEqual((await da()).slice(0, 3), [200, null, O]);
assert.equal((await pon({}, 'f'.repeat(64)))[0], 401); assert.equal((await pon({}, ''))[0], 401); assert.equal((await pon('{'))[0], 400); assert.equal((await pon('x'.repeat(70000)))[0], 413);
for (const m of [{ segs: [[0, '<img>'], [1, 'C']] }, { segs: [[5, 'C'], [1, 'G']] }, { segs: null }, { capo: 1.5 }, { capo: -5 }, { patron: 'XX' }, { bpm: 999 }, { aparato: 'a' }, { dur: '100' }, { t: '' }, { tipo: 'oido' }]) assert.equal((await pon(m))[0], 400, JSON.stringify(m));
assert.equal((await pon({}))[0], 201); let r = (await da())[1]; assert.equal(r.estado, 'nueva'); assert.deepEqual(r.segs, S); assert.equal((await da(T, 'Ana', 110))[1], null); assert.deepEqual((await da(T, 'Ana', 94))[1].segs, S, 'otra duración de la misma grabación');
await pon({}); assert.equal((await da())[1].estado, 'nueva', 'la misma persona no cuenta dos veces'); await pon({ aparato: ap(9) }); assert.equal((await da())[1].estado, 'nueva', 'ni con otro aparato');
await pon({ segs: M }, luis); assert.equal((await da())[1].estado, 'dudosa');
await pon({}, eva); r = (await da())[1]; assert.equal(r.estado, 'coincide'); assert.equal(r.iguales, 1); assert.deepEqual(r.segs, S, 'gana la mayoría');
/* Grupos: lo personalizado solo lo ve el grupo. */
assert.equal((await pon({ tipo: 'mano', segs: M }))[0], 409, 'sin grupo no hay con quién'); assert.equal((await grupo(null, 'GET'))[0], 401); assert.deepEqual((await grupo(ana, 'GET'))[1], { codigo: null, gente: [] });
let [e, g] = await grupo(ana, 'POST', {}); assert.equal(e, 200); assert.match(g.codigo, /^[ACDEFGHJKMNPQRTUVWXY3479]{6}$/); assert.deepEqual(g.gente, [{ n: 'Ana', yo: true }]); assert.equal((await grupo(ana, 'POST', {}))[1].codigo, g.codigo, 'no crea dos');
assert.equal((await grupo(luis, 'POST', { codigo: 'ZZZ' }))[0], 404); [e, r] = await grupo(luis, 'POST', { codigo: ' ' + g.codigo.slice(0, 3).toLowerCase() + '-' + g.codigo.slice(3) }); assert.equal(e, 200, 'minúsculas y guion valen'); assert.deepEqual(r.gente, [{ n: 'Ana', yo: false }, { n: 'Luis', yo: true }]);
await pon({ tipo: 'mano', segs: null, bpm: 120, patron: 'A-AU-UAU' }); r = (await da(T, 'Ana', 101, luis))[1]; assert.deepEqual(r.grupo.ritmo, { bpm: 120, p: 'A-AU-UAU', de: 'Ana' }); assert.equal(r.grupo.segs, null); assert.deepEqual(r.segs, S); assert.equal(r.ritmo, null);
await pon({ tipo: 'mano', segs: M, capo: 2 }); r = (await da(T, 'Ana', 101, luis))[1]; assert.deepEqual([r.tipo, r.segs, r.grupo.segs, r.grupo.capo, r.grupo.de, r.grupo.ritmo.bpm], ['directo', S, M, 2, 'Ana', 120]);
for (const s of [undefined, eva]) { r = (await da(T, 'Ana', 101, s))[1]; assert.equal(r.grupo, null, 'fuera del grupo no se ve'); assert.deepEqual(r.segs, S); }
await grupo(eva, 'POST', {}); assert.equal((await da(T, 'Ana', 101, eva))[1].grupo, null, 'otro grupo tampoco');
await pon({ bpm: 99, patron: 'A-AU-UAU' }); assert.equal((await da())[1].ritmo, null, 'el rasgueo no se cuela en lo de todos'); assert.equal((await pon({ segs: null, bpm: 99 }))[0], 400);
await Promise.all(Array.from({ length: 20 }, () => pon({}))); assert.deepEqual((await da(T, 'Ana', 101, luis))[1].grupo.segs, M, 'muchas lecturas no echan lo del grupo');
await pon({ t: T + ' sola', tipo: 'mano', segs: M }); const nom = async s => (await (await fetch(U + '/canciones', { headers: s ? { Authorization: 'Bearer ' + s } : {} })).json()).filter(x => x.t === T + ' sola').length; assert.deepEqual([await nom(luis), await nom(eva), await nom()], [1, 0, 0]); assert.equal((await da(T + ' sola'))[1], null); r = (await da(T + ' sola', 'Ana', 100, luis))[1]; assert.equal(r.segs, null); assert.deepEqual(r.grupo.segs, M);
assert.deepEqual((await grupo(luis, 'DELETE'))[1], { codigo: null, gente: [] }); assert.equal((await da(T, 'Ana', 101, luis))[1].grupo, null, 'al salir deja de verlo');
for (let i = 0; i < 10; i++) assert.equal((await grupo(zoe, 'POST', { codigo: 'MALO' + i }))[0], 404); assert.equal((await grupo(zoe, 'POST', { codigo: g.codigo }))[0], 429, 'no se adivina a la fuerza');
assert.equal((await fetch(U + '/cancion?t=a&a=b&dur=60', { headers: { Origin: 'https://otro.example' } })).headers.get('access-control-allow-origin'), null);
assert.equal((await fetch(U + '/cancion', { method: 'DELETE' })).status, 405); assert.ok(valida(null));
const lis = await (await fetch(U + '/canciones')).json(), mia = lis.filter(x => x.t === T); assert.equal(mia.length, 1, 'cada canción sale una vez'); assert.deepEqual(Object.keys(mia[0]).sort(), ['a', 'dur', 'grupo', 'revisada', 't'], 'sin datos del aparato');
console.log('Todo bien. Canción:', T);
