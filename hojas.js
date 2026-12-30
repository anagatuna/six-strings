/* Hojas de canción: leer texto pegado, unir acordes con letra sincronizada, simplificar y elegir capo. Sin pantalla. */
(function (G) {
  'use strict';
  const M = G.Motor || require('./motor.js'), D = G.Datos || require('./datos.js'), H = {};

  /* Cualquier cifrado habitual -> uno de los tipos que la app sabe dibujar. */
  H.normal = function (n) {
    const m = /^([A-G])([#b♯♭]?)([^/\s]*)(?:\/[A-G][#b♯♭]?)?$/.exec(String(n).trim()); if (!m) return null;
    const r = m[1] + m[2].replace('♯', '#').replace('♭', 'b'), s = m[3].replace(/[()]/g, '').replace('♭', 'b').replace('♯', '#');
    let t;
    if (s === '' || /^(maj|M|5|6|69|aug|\+)$/.test(s)) t = '';
    else if (/^(maj|M|Δ)(7|9|11|13)?$/.test(s)) t = 'maj7';
    else if (/^(dim|°|o|ø|m7b5|min7b5|dim7|°7|o7)7?$/.test(s)) t = 'dim';
    else if (/^(m|min|-)(6|add9)?$/.test(s)) t = 'm';
    else if (/^(m|min|-)(7|9|11|13)$/.test(s)) t = 'm7';
    else if (/^7?sus2$/.test(s)) t = 'sus2'; else if (/^[79]?sus4?$/.test(s)) t = 'sus4';
    else if (/^(add9|add2|2|add4|add11)$/.test(s)) t = 'add9';
    else if (/^(7|9|11|13)([b#+-]?\d+|aug)*$/.test(s)) t = '7'; else return null;
    const p = M.parse(r + t); return p ? M.nombre(p.r, p.t) : null;
  };

  /* ---------- Letra con tiempos (formato LRC) ---------- */
  H.leerLRC = function (txt) {
    const o = [];
    for (const l of String(txt || '').split(/\r?\n/)) {
      const ts = [...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]; if (!ts.length) continue;
      const x = l.replace(/\[[^\]]*\]/g, '').replace(/<[^>]*>/g, '').trim();
      ts.forEach(t => o.push({ s: +t[1] * 60 + +t[2], x, ac: [] }));
    }
    return o.sort((a, b) => a.s - b.s);
  };
  H.leerPlana = (txt, dur) => H.repartir(String(txt || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(x => ({ s: null, x, ac: [] })), dur);

  /* ---------- Hoja pegada: acordes sobre la letra o entre corchetes ---------- */
  const RUIDO = /^(\||\/|-+|–|x\d+|\d+x|\(x?\d+x?\)|N\.?C\.?|%|:|\.+|,)$/i;
  function lineaAcordes(l) {
    const w = [...l.matchAll(/\S+/g)].filter(m => !RUIDO.test(m[0])); if (!w.length) return null;
    const a = w.map(m => { const z = m[0].replace(/^[|(]+|[|),*]+$/g, ''); return { p: m.index, n: H.normal(z) }; });
    return a.every(q => q.n) ? a : null;
  }
  /* «Tuning: Eb Ab Db Gb Bb Eb», «half step down»… -> cuántos medios tonos bajan todas las cuerdas; null si el renglón no habla de eso. */
  H.afinacion = function (l) {
    if (l.length > 80) return null;
    const k = /\btun(?:ing|ed)\b[^A-G]{0,20}((?:[A-G][#b♯♭]?[\s,\-]*){6})\s*(?:\(.*)?$/i.exec(l);
    if (k) { const n = k[1].match(/[A-G][#b♯♭]?/gi).map(x => M.parse(x[0].toUpperCase() + x.slice(1).replace('♯', '#').replace('♭', 'b'))), d = n.map((p, i) => p ? ((p.r - D.CUERDAS[i]) % 12 + 18) % 12 - 6 : 9); return d.every(x => x === d[0]) && d[0] <= 0 && d[0] >= -4 ? d[0] : 0; }
    if (!/\b(tun(e|ed|ing)|down|lower)\b/i.test(l)) return null;
    if (/\b(half|1\/2|½)[\s-]*(a[\s-]*)?(step|tone)s?\b.*\b(down|lower)\b|\b(down|lower)\b.*\b(half|1\/2)[\s-]*(a[\s-]*)?(step|tone)|½[\s-]*step[\s-]*down/i.test(l)) return -1;
    if (/\b(whole|full|1|one)[\s-]*(step|tone)s?[\s-]*(down|lower)\b|\b(down|lower)\b.*\b(whole|full)[\s-]*(step|tone)/i.test(l)) return -2;
    return /^\s*tuning\s*:/i.test(l) ? 0 : null;
  };
  H.leerHoja = function (txt) {
    const ls = String(txt || '').replace(/\t/g, '    ').split(/\r?\n/), o = []; let capo = 0, baja = 0, pend = null;
    const suelta = () => { if (pend) o.push({ x: '', ac: pend.map(a => ({ n: a.n, p: 0 })) }); pend = null; };
    for (let l of ls) {
      l = l.replace(/\s+$/, ''); const k = /\bcapo\b\D{0,12}(\d{1,2})/i.exec(l);
      if (k && l.length < 60) { capo = Math.min(11, +k[1]); continue; }
      const y = H.afinacion(l); if (y != null) { baja = y; continue; }
      if (/^\s*[A-Ga-g]?[#b]?\s*\|[-\d|hpb/\\~x\s]{6,}/.test(l)) continue; // tablatura
      if (/^\s*\{.*\}\s*$/.test(l)) continue;
      if (!l.trim()) { suelta(); continue; }
      const sec = /^\s*\[([^\]]+)\]\s*$/.exec(l); if (sec && !H.normal(sec[1])) { suelta(); o.push({ sec: sec[1] }); continue; }
      if (/\[[^\]]+\]/.test(l)) {
        const ac = []; let x = '', i = 0;
        for (const m of l.matchAll(/\[([^\]]+)\]/g)) { x += l.slice(i, m.index); i = m.index + m[0].length; const n = H.normal(m[1].split(':')[0]); if (n) ac.push({ n, p: x.length }); }
        x += l.slice(i); suelta(); const q = x.length - x.trimStart().length; o.push({ x: x.trim(), ac: ac.map(a => ({ n: a.n, p: Math.max(0, a.p - q) })) }); continue;
      }
      const a = lineaAcordes(l); if (a) { suelta(); pend = a; continue; }
      const q = l.length - l.trimStart().length, x = l.trim();
      o.push({ x, ac: (pend || []).map(c => ({ n: c.n, p: H.palabra(x, c.p - q) })) }); pend = null;
    }
    suelta();
    capo += baja; if (capo) o.forEach(l => (l.ac || []).forEach(a => a.n = M.transponer(a.n, capo)));
    return { capo, lineas: o, acordes: o.reduce((s, l) => s + (l.ac ? l.ac.length : 0), 0) };
  };
  /* Posición -> inicio de la palabra que cae ahí (o más allá del final). */
  H.palabra = function (x, p) {
    if (p <= 0) return 0; if (p >= x.length) return x.length; let b = 0, d = 1e9;
    for (const m of x.matchAll(/\S+/g)) { if (p >= m.index && p < m.index + m[0].length) return m.index; const e = Math.abs(m.index - p); if (e < d) { d = e; b = m.index; } } return b;
  };

  /* ---------- Unir hoja y letra sincronizada ---------- */
  const palabras = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
  H.parecido = function (a, b) { const A = palabras(a), B = palabras(b); if (!A.length || !B.length) return 0; const c = {}; A.forEach(w => c[w] = (c[w] || 0) + 1); let n = 0; B.forEach(w => { if (c[w] > 0) { c[w]--; n++; } }); return 2 * n / (A.length + B.length); };
  const mover = (ac, de, a) => ac.map(c => ({ n: c.n, p: c.p >= de.length ? a.length : de === a ? c.p : H.palabra(a, c.p / Math.max(1, de.length) * a.length) }));
  H.unir = function (hoja, letra, dur) {
    const S = hoja.filter(l => !l.sec), n = S.length, m = letra.length, tasa = H.tasa(letra);
    if (!m) return H.repartir(S.map(l => ({ s: null, x: l.x, ac: l.ac })), dur);
    const T = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), sim = S.map(a => letra.map(b => a.x && b.x ? H.parecido(a.x, b.x) : 0));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) T[i][j] = Math.max(T[i - 1][j], T[i][j - 1], sim[i - 1][j - 1] > 0.45 ? T[i - 1][j - 1] + sim[i - 1][j - 1] : 0);
    const deS = new Array(n).fill(-1), deL = new Array(m).fill(-1);
    for (let i = n, j = m; i && j;) { if (sim[i - 1][j - 1] > 0.45 && Math.abs(T[i][j] - T[i - 1][j - 1] - sim[i - 1][j - 1]) < 1e-9) { deS[i - 1] = j - 1; deL[j - 1] = i - 1; i--; j--; } else if (T[i - 1][j] >= T[i][j - 1]) i--; else j--; }
    const casadas = deS.filter(j => j >= 0).length, conX = S.filter(l => l.x).length;
    if (conX && casadas < Math.min(2, conX)) { const r = H.repartir(S.map(l => ({ s: null, x: l.x, ac: l.ac })), dur); r.sinCasar = true; return r; }
    const o = letra.map((b, j) => {
      let i = deL[j]; if (i < 0 && b.x) { let best = 0.7; S.forEach((a, k) => { if (sim[k][j] > best) { best = sim[k][j]; i = k; } }); } // estribillos que la hoja no repite
      return { s: b.s, x: b.x, ac: i >= 0 && b.x ? mover(S[i].ac, S[i].x, b.x) : [], j };
    });
    // Líneas de la hoja sin pareja (intros, solos, versos que faltan): entre sus vecinas.
    for (let i = 0; i < n; i++) if (deS[i] < 0 && (S[i].ac.length || S[i].x)) {
      let k = i - 1; while (k >= 0 && deS[k] < 0) k--; let q = i + 1; while (q < n && deS[q] < 0) q++;
      if (S[i].x && S.some((a, z) => z !== i && deS[z] >= 0 && H.parecido(a.x, S[i].x) > 0.9)) continue;
      const a = k >= 0 ? letra[deS[k]].s : 0, b = q < n ? letra[deS[q]].s : dur || a + 20, tot = q - k, pos = i - k, vac = o.find(l => !l.x && !l.ac.length && l.s >= a && l.s < b);
      if (!S[i].x && vac) { vac.ac = S[i].ac; continue; }
      const base = k >= 0 ? Math.min(b, a + H.cantado(letra[deS[k]].x, tasa)) : 0;
      o.push({ s: base + (b - base) * (pos - 1) / Math.max(1, tot - 1), x: S[i].x, ac: S[i].ac });
    }
    return o.sort((a, b) => a.s - b.s).map(({ s, x, ac }) => ({ s, x, ac }));
  };
  H.cantado = (x, tasa) => 0.3 + (tasa || 0.36) * palabras(x).length;
  /* Segundos por palabra de esta canción: mediana entre líneas seguidas. */
  H.tasa = function (ls) { const v = []; for (let i = 0; i + 1 < ls.length; i++) { const n = ls[i].x ? palabras(ls[i].x).length : 0, d = ls[i + 1].s - ls[i].s; if (n > 1 && d > 0.5) v.push(d / n * 0.88); } v.sort((a, b) => a - b); return v.length ? Math.max(0.2, Math.min(1.3, v[v.length >> 1])) : 0.36; };
  /* Sin tiempos: reparto aproximado según lo largo que es cada línea. */
  H.repartir = function (ls, dur) {
    dur = dur || ls.length * 5; const peso = ls.map(l => l.x ? Math.max(12, l.x.length) : 8 + 8 * l.ac.length), tot = peso.reduce((a, b) => a + b, 0) || 1; let t = dur * 0.05;
    ls.forEach((l, i) => { l.s = t; t += dur * 0.92 * peso[i] / tot; }); ls.aprox = true; return ls;
  };

  /* ---------- Acordes oídos -> sobre la letra ---------- */
  H.colocar = function (segs, letra, dur) {
    const o = letra.filter(l => l.x).map(l => ({ s: l.s, x: l.x, ac: [] })), extra = [], tasa = H.tasa(o);
    const pon = (l, s, p) => l.ac.push({ n: s.n, p, s: s.i });
    segs.filter(s => s.n !== 'N').forEach(s => {
      let k = -1; while (k + 1 < o.length && o[k + 1].s <= s.i) k++;
      const sig = o[k + 1]; if (sig && sig.s - s.i < 0.9) return pon(sig, s, 0);
      const l = o[k], fin = l && Math.min(sig ? sig.s : dur, l.s + H.cantado(l.x, tasa) * 1.1);
      if (l && s.i <= fin) return pon(l, s, H.palabra(l.x, (s.i - l.s) / (fin - l.s) * l.x.length));
      const u = extra[extra.length - 1]; if (u && u.k === k && u.ac.length < 6) u.ac.push({ n: s.n, p: 0, s: s.i }); else extra.push({ k, s: s.i, x: '', ac: [{ n: s.n, p: 0, s: s.i }] });
    });
    /* Dos acordes no caben sobre la misma palabra: el de después pasa a la siguiente, y si ya no hay, a un renglón propio. */
    o.forEach((l, k) => { let min = -1; const van = []; l.ac.sort((a, b) => a.s - b.s).forEach(a => { let p = a.p; if (p <= min) { const m = /\s\S/.exec(l.x.slice(min + 1)); p = m ? min + 2 + m.index : -1; } if (p < 0) { const u = extra.find(e => e.de === k); u ? u.ac.push({ n: a.n, p: 0, s: a.s }) : extra.push({ k, de: k, s: a.s, x: '', ac: [{ n: a.n, p: 0, s: a.s }] }); } else { min = p; van.push({ ...a, p }); } }); l.ac = van; });
    return [...o, ...extra.map(({ s, x, ac }) => ({ s, x, ac }))].sort((a, b) => a.s - b.s);
  };

  /* Lo recién oído entre a y b sustituye a lo anterior de ese tramo; el resto se conserva. */
  /* Dónde empieza en la canción lo que se va leyendo. Los bloques llegan seguidos: cada uno da su estimación y manda la del medio.
     Si las últimas se apartan de verdad (se adelantó la canción, se trabó Spotify), dice cuántos bloques pertenecen ya a otro tramo. */
  H.reloj = function (salto) {
    let l = []; const medio = x => [...x].sort((a, b) => a - b)[x.length >> 1];
    return ahora => {
      l.push(ahora - l.length * salto); let ini = medio(l); const corte = Math.abs(medio(l.slice(-9)) - ini) > 1 ? 5 : l.length > 240 && Math.abs(medio(l.slice(-60)) - ini) > 0.25 ? 31 : 0;
      if (corte) { const b = l.length - corte; l = l.slice(-corte).map(v => v + b * salto); ini = medio(l); }
      return { ini, corte };
    };
  };
  H.mezclar = function (viejos, nuevos, a, b) {
    const o = []; (viejos || []).forEach(s => { if (s.i < a) o.push({ ...s, f: Math.min(s.f, a) }); if (s.f > b) o.push({ ...s, i: Math.max(s.i, b) }); });
    return [...o, ...nuevos].filter(s => s.f - s.i > 0.2).sort((x, y) => x.i - y.i);
  };

  /* "D  Em, F#m | G capo 2" -> ['D','Em','F#m','G'] */
  H.lista = function (x) { return [...new Set(String(x || '').replace(/capo\s*:?\s*\d*/gi, ' ').split(/[\s,;|–]+|\s-\s/).map(n => H.normal(n)).filter(n => n && M.parse(n)))]; };

  /* Lista plana de acordes con su segundo de entrada. */
  H.tiempos = function (ls, dur) {
    const o = [], tasa = H.tasa(ls);
    ls.forEach((l, i) => {
      const fin = i + 1 < ls.length ? ls[i + 1].s : dur || l.s + 8, largo = l.x ? Math.min(fin - l.s, H.cantado(l.x, tasa)) : fin - l.s;
      l.ac.forEach((a, j) => { const f = l.x ? Math.min(1, a.p / Math.max(1, l.x.length)) : j / l.ac.length; o.push({ l: i, j, n: a.n, s: a.s != null ? a.s : l.s + f * (l.x && a.p >= l.x.length ? Math.max(largo, (fin - l.s) * 0.75) : largo) }); });
    });
    o.sort((a, b) => a.s - b.s); o.forEach((a, i) => a.f = i + 1 < o.length ? o[i + 1].s : dur || a.s + 4); return o;
  };

  /* ¿Una lectura [[segundo, acorde], ...] que no parece una canción? Un acorde pegado casi media canción, muy pocos cambios o demasiados.
     Ninguna de las 153 medidas del sonido llega a esos límites (33 %, 4 y 45 por minuto). */
  H.sospechosa = function (s, dur) {
    let largo = 0, n = 0; s.forEach(([t, a], i) => { if (a === 'N') return; n++; largo = Math.max(largo, (i + 1 < s.length ? s[i + 1][0] : dur) - t); });
    const m = n / dur * 60; return largo > dur * 0.4 || m < 3 || m > 80;
  };

  /* ---------- Versiones y capo ---------- */
  const COSTE = { Em: 1, E: 1.2, Am: 1.2, A: 1.4, D: 1.4, G: 1.6, C: 1.7, Dm: 1.8, Em7: 1, E7: 1.1, Am7: 1.2, A7: 1.3, D7: 1.6, G7: 1.9, Fmaj7: 2, Cmaj7: 1.4, Cadd9: 1.7, Dsus2: 1.4, Dsus4: 1.6, Asus2: 1.2, Asus4: 1.5, B7: 2.6, C7: 2.4, F: 4.5, Bm: 4.8 };
  H.coste = n => COSTE[n] || (D.facil(n) ? 2.2 : 5.5);
  H.barra = n => { const f = D.forma(n); return !!(f && f.cejilla) || n === 'F' || n === 'Bm'; };
  /* Trabaja sobre la forma que se pisa, ya descontado el capo. */
  H.simple = function (n) {
    const p = M.parse(n); if (!p) return n; const t = { m7: 'm', dim: 'm', maj7: '', sus2: '', sus4: '', add9: '', 7: '' }; const s = M.nombre(p.r, p.t in t ? t[p.t] : p.t);
    return s === 'F' ? 'Fmaj7' : s === 'B' ? 'B7' : s;
  };
  H.forma = (n, ver, capo) => { const f = M.transponer(n, -capo); return ver === 'original' ? f : H.simple(f); };
  H.capo = function (ts, ver) {
    let b = null; const dur = {}; ts.forEach(a => dur[a.n] = (dur[a.n] || 0) + 1);
    for (let c = 0; c <= 7; c++) { let k = 0, t = 0; const fs = new Set(); for (const n in dur) { const f = H.forma(n, ver, c); fs.add(f); k += H.coste(f) * dur[n]; t += dur[n]; } const v = t ? k / t + 0.6 * [...fs].filter(H.barra).length + c * 0.06 + Math.max(0, c - 5) * 0.2 : c; if (!b || v < b.v - 1e-9) b = { capo: c, v, formas: [...fs], barras: [...fs].filter(H.barra) }; }
    return b;
  };
  /* ¿Se toca con todas las cuerdas medio tono abajo? Los acordes solos no bastan para distinguirlo de un capo alto, así que solo se dice
     cuando ahorra al menos dos cejillas frente a cualquier capo hasta el 4. Con las 153 canciones medidas no se equivoca en ninguna. */
  H.pareceBaja = function (ts) {
    const p = {}; let T = 0; ts.forEach(a => { const d = Math.max(0, a.f - a.s); p[a.n] = (p[a.n] || 0) + d; T += d; });
    const k = Object.keys(p).filter(n => p[n] >= T * 0.04), cej = c => k.filter(n => H.barra(H.forma(n, 'original', c))).length;
    return k.length > 1 && cej(-1) + 2 <= Math.min(...[0, 1, 2, 3, 4].map(cej));
  };
  /* Dificultad de una canción guardada, tal como se va a tocar: con su capo y la versión elegida. null si aún no tiene acordes. */
  H.nivel = function (c) {
    const l = c.lineas && c.lineas.some(x => x.ac && x.ac.length) ? H.tiempos(c.lineas, c.dur) : null, ver = c.verElegida ? c.ver : 'original';
    if (!l) return c.segs ? D.nivelDe(c.segs.filter(s => s.n !== 'N').map(s => ({ n: M.transponer(s.n, -(c.capo || 0)), d: s.f - s.i }))) : null;
    const lista = c.trae && !c.tocada && c.capoManual == null && ver === 'original' && D.conocida(c.t, c.ar); if (lista && D.nivel(lista)) return D.nivel(lista);
    const capo = c.capoManual != null ? c.capoManual : ver === 'original' ? c.capoHoja || 0 : H.capo(l, ver).capo;
    return D.nivelDe(H.version(l, ver, capo).map(a => ({ n: a.v, d: a.f - a.s })));
  };
  /* Principiante: quita los cambios rápidos y los repetidos. */
  H.version = function (ts, ver, capo) {
    const o = ts.map(a => ({ ...a, v: H.forma(a.n, ver, capo) })); if (ver !== 'principiante') return o;
    const r = []; o.forEach(a => { const u = r[r.length - 1]; if (u && (u.v === a.v || a.f - a.s < 1.4)) { u.f = a.f; return; } if (u && a.s - u.s < 1.4) return void (u.f = a.f); r.push({ ...a }); }); return r;
  };
  G.Hojas = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
