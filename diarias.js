/* Lecciones de hoy: cinco ejercicios cortos que cambian cada día y salen de una canción de «To learn». */
(function () {
  'use strict';
  const { P, Biblio, esc, $, datos, guardar, nom } = App, D = window.Datos, M = window.Motor, H = window.Hojas, avisar = window.avisar;
  const L = App.Listas, FORMA = 1; // subir FORMA rehace la lista de hoy si cambia lo que se guarda
  /* Días de calendario seguidos: así cada ejercicio da la vuelta entera antes de repetirse. */
  const numero = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const de = (l, n) => l[((n % l.length) + l.length) % l.length];
  const nivel = () => Math.min(2, (datos.nivel || 0) + (Object.values(datos.hechas).filter(x => x !== 'saltada').length >= 12 ? 1 : 0));
  const facil = n => D.facil(n) && !H.barra(n);

  /* Acordes de una canción en orden y sin repetir seguidos, con la forma que se pisa. */
  function acordes(c, suya) {
    let l = null; const k = D.conocida(c.t, c.a), q = k && (window.ACORDES || {})[k.t], b = D.CANCIONES.find(x => L.clave(x.t, x.a) === L.clave(c.t, c.a));
    if (suya) {
      const ver = suya.verElegida ? suya.ver : 'original', con = suya.lineas && suya.lineas.some(x => x.ac && x.ac.length) ? H.tiempos(suya.lineas, suya.dur) : null;
      if (con) { const capo = suya.capoManual != null ? suya.capoManual : ver === 'original' ? suya.capoHoja || 0 : H.capo(con, ver).capo; l = H.version(con, ver, capo).map(a => a.v); }
      else if (suya.segs) l = suya.segs.filter(s => s.n !== 'N').map(s => M.transponer(s.n, -(suya.capo || 0)));
    }
    if (!l && q) { const ns = k.x.split(' '); l = q.s.split(' ').map(z => ns[+z.split(':')[1]]).filter(Boolean); }
    if (!l && b) l = [...b.x.matchAll(/\[([^\]:]+)/g)].map(m => m[1].trim());
    l = (l || []).filter(n => D.forma(n)); return l.filter((n, i) => !i || l[i - 1] !== n);
  }
  /* La canción de hoy: una por día de «To learn»; si no hay, favoritas y luego las últimas que se abrieron. */
  async function cancion(n) {
    const bib = await Biblio.todas().catch(() => []), mia = c => bib.find(x => L.clave(x.t, x.ar) === L.clave(c.t, c.a));
    const recientes = [...bib].sort((a, b) => b.fecha - a.fecha).slice(0, 8).map(x => ({ t: x.t, a: x.ar })).filter(c => L.estado(c.t, c.a) !== 2);
    for (const grupo of [L.de(1), L.de(3).filter(c => L.estado(c.t, c.a) !== 2), recientes]) for (let i = 0; i < grupo.length; i++) {
      const c = de(grupo, n + i), vuelta = Math.floor(n / grupo.length), s = mia(c), l = acordes(c, s); if (new Set(l).size < 2) continue;
      const base = D.CANCIONES.find(x => L.clave(x.t, x.a) === L.clave(c.t, c.a)); return { t: c.t, l, vuelta, ir: s ? '#cancion/' + s.id : base ? '#cancion/' + base.id : '#buscar/' + encodeURIComponent(c.t + ' ' + (c.a || '')) };
    }
    return null;
  }
  const cuenta = l => { const o = new Map(); l.forEach(x => { const k = x.join(' '); o.set(k, (o.get(k) || 0) + 1); }); return [...o].sort((a, b) => b[1] - a[1]).map(([k, v]) => [k.split(' '), v]); };
  /* El cambio que más sale y peor va: cuentan las veces que aparece y la mejor marca en un minuto. */
  function cambioDe(l, n, nv) {
    const marca = (a, b) => Math.max(datos.cambios[a + '-' + b] || 0, datos.cambios[b + '-' + a] || 0);
    let p = cuenta(l.slice(1).map((b, i) => [l[i], b])); if (!nv) p = p.filter(([x]) => x.every(facil));
    p = p.map(([x, v]) => [x, v * (1 + Math.max(0, 30 - marca(...x)) / 15)]).sort((a, b) => b[1] - a[1]); return p.length ? de(p.slice(0, 3), n)[0] : null;
  }
  /* Los acordes que más se repiten seguidos: cuatro, o dos si solo van y vienen. */
  function vueltaDe(l, nv) {
    for (const k of [4, 3, 2]) { let v = cuenta(l.slice(0, Math.max(0, l.length - k + 1)).map((_, i) => l.slice(i, i + k))); if (!nv) v = v.filter(([x]) => x.every(facil)); if (v.length) { const x = v[0][0]; return k === 4 && x[0] === x[2] && x[1] === x[3] ? x.slice(0, 2) : x; } }
    return null;
  }
  async function hacer() {
    const n = numero(), nv = nivel(), D0 = D.DIARIO, c = await cancion(n), vueltas = D0.vueltas.filter(v => nv || v.every(facil)), suelta = de(vueltas, n), par = c && cambioDe(c.l, c.vuelta, nv) || suelta.slice(0, 2), v = c && vueltaDe(c.l, nv), l = [];
    const frase = (x, s) => ({ t: x.t, s, p: [{ ...x.p, v: x.v }] }), sirve = x => x.filter(y => y.n <= nv), nombre = c ? c.t : '';
    l.push(frase(de(sirve(D0.calienta), n), 'Warm-up'));
    l.push({ t: `{${par[0]}} to {${par[1]}}`, s: c && cambioDe(c.l, c.vuelta, nv) ? 'Chord change in ' + nombre : 'Chord change', p: [...(nv ? [] : [{ k: 'acorde', a: par[1] }]), { k: 'cambio', a: par[0], b: par[1] }] });
    const pat = D.PATRONES.find(x => x.id === de(nv ? ['popular', 'corcheas', 'pop', 'balada'] : ['negras', 'corcheas', 'popular'], n)), ac = (v || suelta).find(x => ['Em', 'Am', 'G', 'C', 'D', 'A', 'E'].includes(x)) || 'G', bpm = 60 + 5 * (n % 4) + nv * 5;
    l.push({ t: pat.n, s: 'Strumming', p: [...(n % 3 ? [] : [{ k: 'rasgueo', p: pat.id, bpm, a: ac, m: 'x' }]), { k: 'rasgueo', p: pat.id, bpm, a: ac }] });
    const e = de(D0.escala, n >> 2), oidos = [...new Set(c ? c.l : [])].filter(x => nv || facil(x)).slice(0, 5);
    l.push(n % 4 === 1 ? { t: e.t, s: 'Scale', p: [{ k: 'escala', r: e.r, e: e.e, a: e.a, b: e.b }] } : n % 4 === 3 ? { t: 'Name that chord', s: oidos.length > 2 ? 'Ear training with ' + nombre : 'Ear training', p: [{ k: 'oido', a: oidos.length > 2 ? oidos : ['G', 'C', 'D', 'Em', 'Am'] }] } : frase(de(sirve(D0.tecnica), (n >> 2) * 2 + (n % 4 >> 1)), 'Technique'));
    l.push(v ? { t: nombre, s: v.map(x => `{${x}}`).join('  '), ir: c.ir, p: [{ k: 'progresion', a: v, bpm: 55 + nv * 10 }] } : { t: 'Play it in time', s: suelta.map(x => `{${x}}`).join('  '), p: [{ k: 'progresion', a: suelta, bpm: 55 + nv * 10 }] });
    return l;
  }
  const pide = () => L.de(1).map(c => c.k).sort().join('\n'), vale = d => d && d.f === FORMA && d.n === numero() && (d.p === pide() || Object.keys(d.h).length);
  let en = null;
  /* Lo de hoy no cambia durante el día, salvo que aún no se haya empezado y cambie «To learn». */
  const hoy = () => vale(datos.diario) ? Promise.resolve(datos.diario) : en = en || hacer().then(l => { datos.diario = { f: FORMA, n: numero(), p: pide(), l, h: {} }; guardar(true); return datos.diario; }).finally(() => en = null);

  const rico = t => esc(t).replace(/\{([^}]+)\}/g, (_, a) => esc(nom(a)));
  function pinta(o, afinar) {
    const pon = d => {
      const h = Object.keys(d.h).length, t = d.l.length, sig = d.l.findIndex((_, i) => !d.h[i]);
      o.innerHTML = `<div class="hoy-tit"><h2>Today’s lessons</h2><span class="suave">${h === t ? 'All done' : `${h} of ${t}`}</span></div><ul class="lista">${afinar ? '<li><a href="#afinador"><strong>Tune your guitar</strong><span class="suave">1 min</span></a></li>' : ''}${d.l.map((x, i) => `<li class="${d.h[i] ? 'hecha' : i === sig ? 'toca' : ''}"><a href="#diaria/${i}"><i class="marca-ok" aria-hidden="true"></i><span class="tit"><span><strong>${rico(x.t)}</strong><small>${rico(x.s)}</small></span></span><span class="suave">${d.h[i] ? 'Done' : i === sig ? 'Next' : ''}</span></a></li>`).join('')}</ul>${h === t ? '<p class="pienota">New ones tomorrow.</p>' : L.de(1).length ? '' : '<p class="pienota">Add songs to To learn, and these lessons will use their chords.</p>'}`;
    };
    if (vale(datos.diario)) return pon(datos.diario); hoy().then(d => o.isConnected && pon(d)).catch(e => console.warn(e));
  }
  P.diaria = async function (a) {
    const h = location.hash, d = await hoy(), i = +a, x = d.l[i]; if (location.hash !== h) return; if (!x) return void location.replace('#lecciones');
    const limpio = t => t.replace(/\{([^}]+)\}/g, (_, q) => nom(q));
    return App.correr({ ...x, t: limpio(x.t) }, { fin: 'Finish', ir: x.ir, listo: () => {
      d.h[i] = 1; datos.diario = d; guardar(); const s = [...d.l.keys()].map(k => (i + 1 + k) % d.l.length).find(k => !d.h[k]);
      if (s == null) avisar('That’s today’s practice. Well done!'); location.hash = s == null ? '#lecciones' : '#diaria/' + s;
    } });
  };
  App.Diarias = { pinta, hoy, hacer };
})();
