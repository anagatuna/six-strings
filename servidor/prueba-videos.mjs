/* node prueba-videos.mjs, con google-falso.mjs y el servidor local con --var YOUTUBE:x --var YOUTUBE_API:http://127.0.0.1:8799/yt */
import assert from 'assert'; import { ordena } from './src/videos.js';
const U = 'http://127.0.0.1:8787', N = 'n'.repeat(30), F = 'http://127.0.0.1:8799', S = 'v' + Date.now(), T = 'Demo ' + '(' + S + ')';
const tok = await (await fetch(`${F}/firma?sub=${S}&nonce=${N}`)).text(), { sesion } = await (await fetch(U + '/entrar', { method: 'POST', headers: { 'X-Grupo': 'prueba-local' }, body: JSON.stringify({ token: tok, nonce: N }) })).json(), H = { Authorization: 'Bearer ' + sesion };
const da = async (dur = 200, h = H, t = 'Demo', a = S + ' Ana') => { const r = await fetch(U + '/video?' + new URLSearchParams({ t, a, dur }), { headers: h }); return [r.status, await r.json()]; }, pon = async b => (await fetch(U + '/video', { method: 'POST', headers: H, body: JSON.stringify(b) })).status;
const v = (id, t, canal, dur) => ({ id, t, canal, dur }), o = l => ordena(l, { t: 'Demo - Remastered 2009', a: 'Ana, Luis', dur: 200 }).map(x => x.id).join('');
assert.equal(o([v('a', 'Ana - Demo (Live)', 'Ana', 200), v('b', 'Ana - Demo (Official Video)', 'Ana', 208), v('c', 'Demo', 'Ana - Topic', 201), v('d', 'Otra', 'Zoe', 200), v('e', 'Demo', 'Ana', 260)]), 'cb'); assert.equal(o([v('a', 'Ana - Demo (Official Audio)', 'Ana', 200), v('b', 'Demo', 'Ana - Topic', 209), v('c', 'Demo (Live)', 'Ana - Topic', 200), v('d', 'Demo', 'Zoe - Topic', 200)]), 'bac', 'Topic del artista primero, salvo en vivo'); assert.equal(o([v('x', 'Demó', 'ANA', 200)]), 'x');
assert.equal((await da(200, {}))[0], 401); assert.equal((await da(0))[0], 400); const n0 = +await (await fetch(F + '/yt/n')).text();
await da(); await da(202); assert.equal(+await (await fetch(F + '/yt/n')).text(), n0 + 1, 'una sola búsqueda');
for (const b of [{}, { t: 'Demo', a: S + ' Ana', dur: 200, id: '<b>' }, { t: 'Demo', a: S + ' Ana', dur: 0, id: 'M7lc1UVf-VE' }]) assert.equal(await pon(b), 400);
assert.equal(await pon({ t: 'Demo', a: S + ' Ana', dur: 200, id: 'zzzzzzzzzzz' }), 201); assert.deepEqual((await da(201))[1].lista, [{ id: 'zzzzzzzzzzz' }], 'manda lo escogido'); assert.equal((await da(240))[1].lista[0]?.id === 'zzzzzzzzzzz', false, 'otra grabación');
{ const r = await (await fetch(U + '/video?' + new URLSearchParams({ t: 'Demo', a: S + ' Ana', dur: 200, mas: 1 }), { headers: H })).json(); assert(r.lista.every(v => v.id !== 'zzzzzzzzzzz'), 'las opciones no son lo escogido'); }
await fetch(U + '/cuenta', { method: 'DELETE', headers: H }); console.log('Videos: todo bien.');
