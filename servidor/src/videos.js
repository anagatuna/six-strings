/* Qué video de YouTube va con cada canción. Se busca una vez y sirve para todos: Google solo deja 100 búsquedas al día. */
import { deSesion } from './cuentas.js';
const DIA = 86400, TOPE = 30, NO = /\b(live|en vivo|cover|karaoke|remix|sped|slowed|reverb|nightcore|8d|instrumental|reaction|tutorial|lesson|how to play|loop|1 hour)\b/i;
const seg = s => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const sinRef = s => String(s || '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').slice(0, 120);
const esTopic = (v, a) => plano(v.canal) === plano(a.split(',')[0]) + ' topic';
/* Primero el canal «Artista - Topic»: es el audio original que sube la disquera. Luego, el de duración más parecida. */
export function ordena(l, { t, a, dur }) {
  const ti = plano(t.replace(/\s*[([].*$/, '').replace(/\s+-\s.*$/, '')), ar = plano(a.split(',')[0]);
  return l.filter(v => v.dur && plano(v.t).includes(ti) && plano(v.t + ' ' + v.canal).includes(ar) && Math.abs(v.dur - dur) <= 12)
    .map(v => ({ v, p: Math.abs(v.dur - dur) - (esTopic(v, a) ? 20 : 0) - (/official audio|\baudio\b/i.test(v.t) ? 3 : 0) + (NO.test(v.t) && !NO.test(t) ? 25 : 0) })).sort((x, y) => x.p - y.p).filter(x => x.p < 15).map(x => x.v);
}
export async function busca(env, c) {
  const b = env.YOUTUBE_API || 'https://www.googleapis.com/youtube/v3', pide = async (r, q) => { const x = await fetch(b + r + '?' + new URLSearchParams({ ...q, key: env.YOUTUBE })); if (!x.ok) { console.error('YouTube', x.status); return null; } return x.json(); };
  /* Los videos Topic llevan esta frase en su descripción; sin ella la búsqueda de Google no los devuelve. */
  const quien = `${c.a.split(',')[0]} ${c.t.replace(/\s+-\s.*$/, '')}`, l = await una(`"Provided to YouTube by" ${quien}`); if (!l || l.some(v => esTopic(v, c.a))) return l && l.slice(0, 5);
  const m = await una(`${c.a.split(',')[0]} ${c.t}`) || [], v = new Set(); return ordena([...l, ...m].filter(x => !v.has(x.id) && v.add(x.id)), c).slice(0, 5);
  async function una(q) {
    const s = await pide('/search', { part: 'snippet', q, type: 'video', videoEmbeddable: 'true', maxResults: '50' }); if (!s) return null; const ids = (s.items || []).map(i => i.id && i.id.videoId).filter(Boolean); if (!ids.length) return [];
    const d = await pide('/videos', { part: 'snippet,contentDetails,status', id: ids.join() }); if (!d) return null;
    return ordena((d.items || []).filter(i => i.status && i.status.embeddable).map(i => ({ id: i.id, t: sinRef(i.snippet.title), canal: sinRef(i.snippet.channelTitle), dur: seg(i.contentDetails.duration) })), c);
  }
}
export async function videos(req, env, u, di, clave) {
  if (u.pathname !== '/video') return; const y = await deSesion(env, req); if (!y) return di({ error: 'Sign in again' }, 401); const q = (s, ...x) => env.DB.prepare(s).bind(...x);
  if (req.method === 'GET') {
    const t = u.searchParams.get('t') || '', a = u.searchParams.get('a') || '', dur = +u.searchParams.get('dur'), k = clave(t, a); if (!k || !(dur > 0) || t.length > 200 || a.length > 200) return di({ error: 'Bad song' }, 400);
    const ya = await q('SELECT lista FROM videos WHERE clave = ? AND dur BETWEEN ? AND ? AND ((elegido = 1 AND ? = 0) OR (elegido = 0 AND fecha > unixepoch() - ?)) ORDER BY elegido DESC, fecha DESC LIMIT 1', k, dur - 4, dur + 4, u.searchParams.get('mas') ? 1 : 0, 30 * DIA).first(); if (ya) return di({ lista: JSON.parse(ya.lista) });
    if (!env.YOUTUBE) return di({ lista: [], sin: true }); const n = await q('SELECT COUNT(*) n FROM videos WHERE usuario = ? AND elegido = 0 AND fecha > unixepoch() - ?', y.id, DIA).first(); if (n.n >= TOPE) return di({ lista: [], sin: true });
    const l = await busca(env, { t, a, dur }); if (!l) return di({ lista: [], sin: true });
    await env.DB.batch([q('DELETE FROM videos WHERE elegido = 0 AND fecha < unixepoch() - ?', 30 * DIA), q('INSERT INTO videos (clave, dur, lista, elegido, usuario) VALUES (?, ?, ?, 0, ?)', k, dur, JSON.stringify(l), y.id)]); return di({ lista: l });
  }
  if (req.method === 'POST') {
    const x = await req.text(); let b; try { b = x.length < 2000 && JSON.parse(x); } catch (e) { } const k = b && typeof b.t === 'string' && typeof b.a === 'string' && b.t.length <= 200 && b.a.length <= 200 && clave(b.t, b.a); if (!k || !(b.dur > 0 && b.dur < 2000) || !/^[\w-]{11}$/.test(b.id)) return di({ error: 'Bad data' }, 400);
    await env.DB.batch([q('DELETE FROM videos WHERE clave = ? AND elegido = 1 AND dur BETWEEN ? AND ?', k, b.dur - 4, b.dur + 4), q('INSERT INTO videos (clave, dur, lista, elegido, usuario) VALUES (?, ?, ?, 1, ?)', k, b.dur, JSON.stringify([{ id: b.id }]), y.id)]); return di({ ok: true }, 201);
  }
  return di({ error: 'Not allowed' }, 405);
}
