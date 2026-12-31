/* Grupos de amigos. El código es corto para poder dictarlo: 6 letras y números que no se confunden entre sí. Se está en un grupo a la vez. */
import { deSesion } from './cuentas.js';
const LETRAS = 'ACDEFGHJKMNPQRTUVWXY3479', LARGO = 6, GENTE = 50, FALLOS = 10; // FALLOS: códigos malos por persona al día, para que no se adivinen
export const limpio = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const nuevo = () => { let s = ''; while (s.length < LARGO) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 240 && s.length < LARGO) s += LETRAS[b % LETRAS.length]; return s; };

export async function grupos(req, env, u, di) {
  if (u.pathname !== '/grupo') return; const m = req.method, y = await deSesion(env, req); if (!y) return di({ error: 'Sign in again' }, 401); const q = (s, ...x) => env.DB.prepare(s).bind(...x);
  const ve = async id => { if (!id) return di({ codigo: null, gente: [] }); const g = await q('SELECT codigo FROM grupos WHERE id = ?', id).first(), { results } = await q('SELECT id, nombre FROM usuarios WHERE grupo = ? AND activo = 1 ORDER BY id LIMIT ?', id, GENTE).all(); return di({ codigo: g.codigo, gente: results.map(p => ({ n: p.nombre.split(' ')[0], yo: p.id === y.id })) }); };
  if (m === 'GET') return ve(y.grupo);
  if (m === 'DELETE') { await q('UPDATE usuarios SET grupo = NULL WHERE id = ?', y.id).run(); return ve(null); }
  if (m !== 'POST') return di({ error: 'Not allowed' }, 405);
  const x = await req.text(); if (x.length > 1000) return di({ error: 'Too big' }, 413); let b; try { b = JSON.parse(x); } catch (e) { } if (!b || typeof b !== 'object') return di({ error: 'Bad data' }, 400);
  if (b.codigo == null) {
    if (y.grupo) return ve(y.grupo); let g;
    for (let i = 0; i < 5 && !g; i++) g = await q('INSERT INTO grupos (codigo) VALUES (?) ON CONFLICT (codigo) DO NOTHING RETURNING id', nuevo()).first(); if (!g) return di({ error: 'Try again' }, 503);
    await q('UPDATE usuarios SET grupo = ? WHERE id = ?', g.id, y.id).run(); return ve(g.id);
  }
  const hoy = Math.floor(Date.now() / 864e5), f = await q('SELECT fallos, fallos_dia FROM usuarios WHERE id = ?', y.id).first(), van = f.fallos_dia === hoy ? f.fallos : 0; if (van >= FALLOS) return di({ error: 'Too many tries' }, 429);
  const g = await q('SELECT id, (SELECT COUNT(*) FROM usuarios WHERE grupo = grupos.id) n FROM grupos WHERE codigo = ?', limpio(b.codigo).slice(0, 20)).first();
  if (!g) { await q('UPDATE usuarios SET fallos = ?, fallos_dia = ? WHERE id = ?', van + 1, hoy, y.id).run(); return di({ error: 'Wrong group code' }, 404); }
  if (g.id !== y.grupo && g.n >= GENTE) return di({ error: 'Group is full' }, 409);
  await q('UPDATE usuarios SET grupo = ? WHERE id = ?', g.id, y.id).run(); return ve(g.id);
}
