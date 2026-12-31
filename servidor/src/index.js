/* Canciones compartidas entre amigos. Leer es libre; guardar pide el código del grupo (secreto GRUPO). */
import { cuentas, deSesion } from './cuentas.js';
import { videos } from './videos.js';
const MAX = 65536, GUARDA = 12;
export const llano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\S)\s*[([].*$/, '$1').replace(/(\S)\s+-\s.*$/, '$1').replace(/&/g, ' and ').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
export const clave = (t, a) => { const x = llano(t), y = llano(String(a || '').split(/,|&|\sfeat\.?\s|\sft\.?\s/i)[0]); return x && y ? x + '|' + y : null; };

const RE = /^([A-G])([#b]?)(maj7|m7|sus2|sus4|add9|dim|m|7)?$/, NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const familia = n => { const m = RE.exec(n); return m ? (NOTA[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12 * 2 + (/^(m|m7|dim)$/.test(m[3] || '') ? 1 : 0) : -1; };
/* Qué parte del tiempo dos lecturas tienen el mismo acorde (sin contar séptimas ni silencios compartidos). */
export function acuerdo(a, b, dur) {
  let i = -1, j = -1, s = 0, si = 0, tot = 0;
  while (s < dur) { while (i + 1 < a.length && a[i + 1][0] <= s) i++; while (j + 1 < b.length && b[j + 1][0] <= s) j++; const f = Math.min(dur, i + 1 < a.length ? a[i + 1][0] : dur, j + 1 < b.length ? b[j + 1][0] : dur), x = i < 0 ? -1 : familia(a[i][1]), y = j < 0 ? -1 : familia(b[j][1]); if (x >= 0 || y >= 0) { tot += f - s; if (x === y) si += f - s; } s = f; }
  return tot ? si / tot : 0;
}
/* Manda lo revisado; si no, lo último corregido a mano; si no, la lectura directa que más coincide con las demás; las viejas de micrófono, al final. */
/* La duración depende de dónde salga (Spotify, la letra, el álbum o el sencillo). Sirven hasta 8 s de diferencia, pero gana la grabación más parecida. */
export function cercanas(filas, dur) {
  const con = filas.filter(f => f.segs), base = con.length ? con : filas; if (!base.length) return [];
  const d = base.reduce((m, f) => Math.abs(f.dur - dur) < Math.abs(m - dur) ? f.dur : m, base[0].dur), centro = Math.abs(d - dur) <= 3 ? dur : d;
  return filas.filter(f => Math.abs(f.dur - centro) <= 3 || !f.segs);
}
export function elegir(filas) {
  const fs = filas.map(f => ({ ...f, segs: f.segs ? JSON.parse(f.segs) : null })).sort((x, y) => y.id - x.id), con = fs.filter(f => f.segs), rit = fs.filter(f => f.patron || f.bpm);
  const cual = con.some(f => f.tipo === 'directo') ? 'directo' : 'oido', vistos = new Set(), oidas = con.filter(f => f.tipo === cual && !vistos.has(f.aparato) && vistos.add(f.aparato));
  let v = con.find(f => f.revisada) || con.find(f => f.tipo === 'mano');
  const parecidas = f => oidas.filter(o => o.id !== f.id && o.aparato !== f.aparato).map(o => acuerdo(f.segs, o.segs, Math.min(f.dur, o.dur)));
  if (!v && oidas.length) v = oidas.map(f => { const p = parecidas(f); return { f, m: p.reduce((a, b) => a + b, 0) / (p.length || 1) }; }).sort((x, y) => y.m - x.m || y.f.id - x.f.id)[0].f;
  const r = rit.find(f => f.revisada) || rit[0], ps = v ? parecidas(v) : [], iguales = ps.filter(p => p >= 0.8).length;
  if (!v && !r) return null;
  return { id: v ? v.id : null, tipo: v ? v.tipo : null, segs: v ? v.segs : null, capo: v ? v.capo : 0, estado: v && v.revisada ? 'revisada' : iguales && iguales >= ps.length / 2 ? 'coincide' : ps.length ? 'dudosa' : 'nueva', iguales, ritmo: r ? { bpm: r.bpm, p: r.patron } : null };
}
const num = (x, a, b) => typeof x === 'number' && x >= a && x <= b;
export function valida(b) {
  if (!b || typeof b !== 'object') return 'Bad data'; const { t, a, dur, tipo, segs, capo, bpm, patron, aparato } = b;
  if (typeof t !== 'string' || typeof a !== 'string' || t.length > 200 || a.length > 200 || !clave(t, a)) return 'Bad title or artist';
  if (!num(dur, 20, 1800)) return 'Bad length'; if (tipo !== 'directo' && tipo !== 'mano') return 'Bad type'; // 'oido' (micrófono) ya no se acepta
  if (!Number.isInteger(capo) || !num(capo, -4, 11)) return 'Bad capo'; // negativo: la guitarra afinada más abajo
  if (bpm != null && (!Number.isInteger(bpm) || !num(bpm, 40, 200))) return 'Bad tempo'; if (patron != null && (typeof patron !== 'string' || !/^[AU-]{8}$/.test(patron) || !/[AU]/.test(patron))) return 'Bad pattern';
  if (typeof aparato !== 'string' || !/^[0-9a-f]{16}$/.test(aparato)) return 'Bad device';
  if (segs == null) return patron || bpm ? null : 'Nothing to save';
  if (!Array.isArray(segs) || segs.length < 2 || segs.length > 1500) return 'Bad chords'; let u = -1;
  for (const s of segs) { if (!Array.isArray(s) || s.length !== 2 || !num(s[0], 0, dur + 5) || s[0] < u || !(s[1] === 'N' || typeof s[1] === 'string' && RE.test(s[1]))) return 'Bad chords'; u = s[0]; }
  return new Set(segs.map(s => s[1]).filter(n => n !== 'N')).size ? null : 'Bad chords';
}
async function mismo(a, b) { const h = x => crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)), [p, q] = (await Promise.all([h(a), h(b)])).map(x => new Uint8Array(x)); let d = 0; for (let i = 0; i < 32; i++) d |= p[i] ^ q[i]; return !d; }

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', vale = String(env.ORIGENES || '').split(',').includes(o), u = new URL(req.url);
    const cab = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...(vale ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Content-Type, X-Grupo, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE', 'Access-Control-Max-Age': '86400' } : {}) };
    const di = (x, s = 200) => new Response(s === 204 ? null : JSON.stringify(x), { status: s, headers: cab });
    try {
      if (req.method === 'OPTIONS') return di(null, 204);
      const dentro = async () => { const g = req.headers.get('X-Grupo') || ''; return !!env.GRUPO && g.length <= 100 && await mismo(g, env.GRUPO); };
      if (u.pathname === '/grupo' && req.method === 'GET') return await dentro() ? di({ ok: true }) : di({ error: 'Wrong group code' }, 403);
      const cu = await cuentas(req, env, u, di, dentro); if (cu) return cu; const vi = await videos(req, env, u, di, clave); if (vi) return vi;
      if (u.pathname === '/canciones' && req.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT MAX(id) id, t, a, dur, SUM(revisada) > 0 revisada FROM versiones WHERE oculta = 0 AND segs IS NOT NULL GROUP BY clave ORDER BY 1 DESC LIMIT 200').all();
        return di(results.map(({ t, a, dur, revisada }) => ({ t, a, dur, revisada: !!revisada })));
      }
      if (u.pathname !== '/cancion') return di({ error: 'Not found' }, 404);
      if (req.method === 'GET') {
        const k = clave(u.searchParams.get('t'), u.searchParams.get('a')), dur = +u.searchParams.get('dur'); if (!k || !(dur > 0)) return di({ error: 'Bad song' }, 400);
        const { results } = await env.DB.prepare('SELECT id, dur, tipo, segs, capo, bpm, patron, aparato, revisada FROM versiones WHERE clave = ? AND oculta = 0 AND dur BETWEEN ? AND ? ORDER BY revisada DESC, id DESC LIMIT 30').bind(k, dur - 8, dur + 8).all();
        return di(elegir(cercanas(results, dur)));
      }
      if (req.method === 'POST') {
        const yo = await deSesion(env, req); if (!yo && !await dentro()) return di({ error: 'Wrong group code' }, 403);
        if (+req.headers.get('Content-Length') > MAX) return di({ error: 'Too big' }, 413); const x = await req.text(); if (x.length > MAX) return di({ error: 'Too big' }, 413);
        let b; try { b = JSON.parse(x); } catch (e) { return di({ error: 'Bad data' }, 400); } const mal = valida(b); if (mal) return di({ error: mal }, 400);
        const k = clave(b.t, b.a);
        const [r] = await env.DB.batch([
          env.DB.prepare('INSERT INTO versiones (clave, t, a, dur, tipo, segs, capo, bpm, patron, aparato, usuario) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(k, b.t, b.a, b.dur, b.tipo, b.segs ? JSON.stringify(b.segs) : null, b.capo, b.bpm ?? null, b.patron ?? null, b.aparato, yo ? yo.id : null),
          /* Quedan las últimas de cada tipo; las revisadas no se borran nunca. */
          env.DB.prepare('DELETE FROM versiones WHERE clave = ?1 AND tipo = ?2 AND revisada = 0 AND id NOT IN (SELECT id FROM versiones WHERE clave = ?1 AND tipo = ?2 ORDER BY id DESC LIMIT ?3)').bind(k, b.tipo, GUARDA)
        ]);
        return di({ id: r.meta.last_row_id }, 201);
      }
      return di({ error: 'Not allowed' }, 405);
    } catch (e) { if (e.http) return di({ error: e.message }, e.http); console.error(e); return di({ error: 'Server error' }, 500); }
  }
};
