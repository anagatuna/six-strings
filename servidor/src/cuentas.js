/* Cuentas con Google y copia de los datos de cada quien. Google firma quién es la persona; aquí se comprueba la firma y se da una sesión propia.
   De la sesión solo se guarda la huella: quien lea la base no puede entrar con ella. */
import { grabacion, LISTA, LIMPIA } from './grabaciones.js';
const DIAS = 180, MAX = 1500000, CANCION = 900000, TOPE = 3000, HOJA = 25, LOTE = 15; // LOTE: el plan gratis deja 50 consultas por petición
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), txt = s => JSON.parse(new TextDecoder().decode(b64(s)));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), huella = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const falla = (m, s) => Object.assign(new Error(m), { http: s });

let llaves = { hasta: 0, l: [] };
async function llave(env, kid) {
  const busca = () => llaves.l.find(k => k.kid === kid);
  if (Date.now() > llaves.hasta || !busca()) { const r = await fetch(env.GOOGLE_CERTS || 'https://www.googleapis.com/oauth2/v3/certs'); if (!r.ok) throw falla('Google didn’t answer', 503); llaves = { hasta: Date.now() + 36e5, l: (await r.json()).keys || [] }; }
  const k = busca(); if (!k) throw falla('Bad sign-in', 401); return crypto.subtle.importKey('jwk', { kty: k.kty, n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
}
export async function deGoogle(env, tok, nonce) {
  if (!env.GOOGLE_ID) throw falla('Accounts are off', 503); let c, p; const q = String(tok || '').split('.'); if (q.length !== 3 || tok.length > 5000 || typeof nonce !== 'string' || nonce.length < 20) throw falla('Bad sign-in', 401);
  try { c = txt(q[0]); p = txt(q[1]); } catch (e) { throw falla('Bad sign-in', 401); }
  if (c.alg !== 'RS256') throw falla('Bad sign-in', 401); const k = await llave(env, c.kid);
  let ok = false; try { ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, b64(q[2]), new TextEncoder().encode(q[0] + '.' + q[1])); } catch (e) { }
  const ya = Date.now() / 1000; if (!ok || !['https://accounts.google.com', 'accounts.google.com'].includes(p.iss) || p.aud !== env.GOOGLE_ID || !(p.exp > ya - 30) || !(p.iat < ya + 300) || p.nonce !== nonce || !p.sub) throw falla('Bad sign-in', 401);
  return { sub: String(p.sub), correo: p.email_verified ? String(p.email || '').slice(0, 200) : '', nombre: String(p.name || p.given_name || '').slice(0, 100) };
}
export async function deSesion(env, req) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || ''); if (!m) return null; const h = await huella(m[1]);
  const u = await env.DB.prepare('SELECT u.id, u.nombre, u.correo, u.rev, u.drev, u.grupo, s.huella, s.vista FROM sesiones s JOIN usuarios u ON u.id = s.usuario WHERE s.huella = ? AND u.activo = 1 AND s.vista > unixepoch() - ?').bind(h, DIAS * 86400).first();
  if (u && u.vista < Date.now() / 1000 - 86400) await env.DB.prepare('UPDATE sesiones SET vista = unixepoch() WHERE huella = ?').bind(h).run();
  return u;
}
async function cuerpo(req) { if (+req.headers.get('Content-Length') > MAX) throw falla('Too big', 413); const x = await req.text(); if (x.length > MAX) throw falla('Too big', 413); let b; try { b = JSON.parse(x); } catch (e) { } if (!b || typeof b !== 'object') throw falla('Bad data', 400); return b; }

/* Devuelve la respuesta, o undefined si la ruta no es de cuentas. Cualquiera con una cuenta de Google puede entrar. */
export async function cuentas(req, env, u, di) {
  const r = u.pathname, m = req.method;
  if (r === '/entrar' && m === 'POST') {
    const b = await cuerpo(req), g = await deGoogle(env, b.token, b.nonce); let y = await env.DB.prepare('SELECT id, activo FROM usuarios WHERE google = ?').bind(g.sub).first();
    if (y && !y.activo) return di({ error: 'No access' }, 403);
    y = await env.DB.prepare('INSERT INTO usuarios (google, correo, nombre) VALUES (?1, ?2, ?3) ON CONFLICT (google) DO UPDATE SET correo = ?2, nombre = ?3 RETURNING id').bind(g.sub, g.correo, g.nombre).first();
    const s = hex(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.batch([env.DB.prepare('INSERT INTO sesiones (huella, usuario) VALUES (?, ?)').bind(await huella(s), y.id), env.DB.prepare('DELETE FROM sesiones WHERE vista < unixepoch() - ?').bind(DIAS * 86400)]);
    return di({ sesion: s, id: y.id, nombre: g.nombre, correo: g.correo }, 201);
  }
  if (!['/sesion', '/cuenta', '/datos', '/grabacion'].includes(r)) return; const y = await deSesion(env, req); if (!y) return di({ error: 'Sign in again' }, 401); const q = (s, ...x) => env.DB.prepare(s).bind(...x);
  if (r === '/grabacion') return grabacion(req, u, y, q, di);
  if (r === '/sesion' && m === 'DELETE') { await q('DELETE FROM sesiones WHERE huella = ?', y.huella).run(); return di({ ok: true }); }
  /* Se borra todo lo de la persona. Los acordes que compartió se quedan, sin su nombre. */
  if (r === '/cuenta' && m === 'DELETE') { await env.DB.batch([q('DELETE FROM grabaciones WHERE usuario = ?', y.id), q('DELETE FROM guardadas WHERE usuario = ?', y.id), q('DELETE FROM sesiones WHERE usuario = ?', y.id), q('UPDATE versiones SET usuario = NULL WHERE usuario = ?', y.id), q('UPDATE videos SET usuario = NULL WHERE usuario = ?', y.id), q('DELETE FROM usuarios WHERE id = ?', y.id)]); return di({ ok: true }); }
  if (r === '/datos' && m === 'GET') {
    const d = Math.max(0, Math.floor(+u.searchParams.get('desde')) || 0), [a, b, g] = await env.DB.batch([q('SELECT drev, datos FROM usuarios WHERE id = ?', y.id), q('SELECT id, m, j, rev FROM guardadas WHERE usuario = ? AND rev > ? ORDER BY rev LIMIT ?', y.id, d, HOJA + 1), q(LISTA, y.id)]), l = b.results.slice(0, HOJA);
    return di({ drev: a.results[0].drev, datos: a.results[0].datos, canciones: l.map(({ id, m, j }) => ({ id, m, j })), rev: l.length ? l[l.length - 1].rev : d, mas: b.results.length > HOJA, grabaciones: g.results });
  }
  if (r === '/datos' && m === 'PUT') {
    const b = await cuerpo(req), l = b.canciones || [], ya = Date.now(); if (!Array.isArray(l) || l.length > LOTE) return di({ error: 'Bad data' }, 400);
    for (const c of l) if (!c || typeof c.id !== 'string' || !c.id || c.id.length > 60 || !Number.isFinite(c.m) || c.m < 0 || !(c.j === null || typeof c.j === 'string' && c.j[0] === '{' && c.j.length <= CANCION)) return di({ error: 'Bad data' }, 400);
    if (l.length) {
      const n = await q('SELECT COUNT(*) n FROM guardadas WHERE usuario = ?', y.id).first(); if (n.n + l.length > TOPE) return di({ error: 'Too many songs' }, 413);
      /* Gana el cambio más reciente. Un reloj adelantado no puede ganar para siempre. */
      await env.DB.batch(l.flatMap(c => [q('UPDATE usuarios SET rev = rev + 1 WHERE id = ?', y.id), q('INSERT INTO guardadas (usuario, id, m, j, rev) VALUES (?1, ?2, ?3, ?4, (SELECT rev FROM usuarios WHERE id = ?1)) ON CONFLICT (usuario, id) DO UPDATE SET m = excluded.m, j = excluded.j, rev = excluded.rev WHERE excluded.m >= guardadas.m', y.id, c.id, Math.min(Math.floor(c.m), ya), c.j)]));
      if (l.some(c => c.j === null)) await q(LIMPIA, y.id).run();
    }
    /* El progreso se une en el aparato; si otro lo cambió antes, se le pide que lo una de nuevo. */
    if (b.datos != null) { if (typeof b.datos !== 'string' || b.datos[0] !== '{' || b.datos.length > 200000 || !Number.isInteger(b.drev)) return di({ error: 'Bad data' }, 400); const x = await q('UPDATE usuarios SET datos = ?, drev = drev + 1 WHERE id = ? AND drev = ?', b.datos, y.id, b.drev).run(); return di({ ok: true, drev: x.meta.changes ? b.drev + 1 : null }); }
    return di({ ok: true });
  }
  return di({ error: 'Not allowed' }, 405);
}
