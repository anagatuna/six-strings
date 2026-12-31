/* Las grabaciones de cada quien, para oírlas en todos sus aparatos. Son privadas: solo las lee y las escribe su dueño.
   Van en trozos porque D1 no admite filas de más de 2 MB, y en texto para que el Worker no gaste tiempo convirtiéndolas. */
const TROZO = 960000, TROZOS = 28, MIAS = 140, TODAS = 380; // unos 20 MB por canción, 100 MB por persona y 365 MB en total (la base gratis admite 500)
export const LISTA = 'SELECT id, MAX(n) n, MAX(b) b, MAX(tipo) tipo FROM grabaciones WHERE usuario = ? GROUP BY id HAVING COUNT(*) = MAX(n)';
/* Lo de canciones ya borradas se va con ellas. */
export const LIMPIA = 'DELETE FROM grabaciones WHERE usuario = ?1 AND id IN (SELECT id FROM guardadas WHERE usuario = ?1 AND j IS NULL)';
export async function grabacion(req, u, y, q, di) {
  const p = u.searchParams, id = p.get('id') || '', k = +p.get('k'); if (!id || id.length > 60 || p.get('k') === null || !Number.isInteger(k) || k < 0 || k >= TROZOS) return di({ error: 'Bad data' }, 400);
  if (req.method === 'GET') { const x = await q('SELECT d FROM grabaciones WHERE usuario = ? AND id = ? AND k = ?', y.id, id, k).first(); return x ? di(x) : di({ error: 'Not found' }, 404); }
  if (req.method !== 'PUT') return di({ error: 'Not allowed' }, 405);
  const n = +p.get('n'), b = +p.get('b'), tipo = p.get('tipo') || ''; if (!Number.isInteger(n) || n <= k || n > TROZOS || !Number.isInteger(b) || b < 1 || b > TROZOS * TROZO * 0.75 || !/^(audio|video)\/[\w.+-]{1,40}$/.test(tipo)) return di({ error: 'Bad data' }, 400);
  if (+req.headers.get('Content-Length') > TROZO) return di({ error: 'Too big' }, 413); const d = await req.text(); if (!d || d.length > TROZO) return di({ error: 'Bad data' }, d ? 413 : 400);
  if (!await q('SELECT 1 FROM guardadas WHERE usuario = ? AND id = ? AND j IS NOT NULL', y.id, id).first()) return di({ error: 'Not found' }, 404);
  const c = await q('SELECT COUNT(*) t, COALESCE(SUM(usuario = ?1), 0) m FROM grabaciones WHERE NOT (usuario = ?1 AND id = ?2)', y.id, id).first(); if (c.m + n > MIAS || c.t + n > TODAS) return di({ error: 'No space' }, 507);
  /* Si antes quedó a medias otro archivo para esta canción, sus trozos no se mezclan con los de este. */
  await q('DELETE FROM grabaciones WHERE usuario = ? AND id = ? AND (n <> ? OR b <> ?)', y.id, id, n, b).run();
  await q('INSERT OR REPLACE INTO grabaciones (usuario, id, k, n, b, tipo, d) VALUES (?, ?, ?, ?, ?, ?, ?)', y.id, id, k, n, b, tipo, d).run(); return di({ ok: true });
}
