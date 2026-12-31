/* Canciones favoritas, por aprender y aprendidas, y la vista por artista. */
(function () {
  'use strict';
  const { P, Biblio, esc, $, $$, datos, guardar } = App, D = window.Datos, vista = document.getElementById('vista'), avisar = window.avisar;
  const llano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\S)\s*[([].*$/, '$1').replace(/(\S)\s+-\s.*$/, '$1').replace(/&/g, ' and ').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
  /* «A, B» va con A, salvo los nombres que llevan coma. */
  const CON_COMA = /^(tyler, the creator|earth, wind & fire|crosby, stills|blood, sweat|emerson, lake|peter, paul)/i, primero = a => CON_COMA.test(a || '') ? a : String(a || '').split(/,|\sfeat\.?\s|\sft\.?\s/i)[0].trim();
  /* Se apunta por título y artista, no por la copia guardada: vale también para canciones que aún no se han abierto. e: 1 por aprender, 2 aprendida, 0 ninguna. */
  const clave = (t, a) => llano(t) + '|' + llano(primero(a)), DICE = ['', 'Added to To learn.', 'Marked as learned.'], HACE = ['Add to To learn', 'Mark as learned', 'Remove from Learned'];
  const ICO = ['<path d="M7 4h10v16l-5-4-5 4z"/>', '<path d="M7 4h10v16l-5-4-5 4z" fill="currentColor"/>', '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M8 12.500l3 3 5-6" stroke="#fff"/>'].map(p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`);
  const COR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20C5 15 3 12 3 8.700A4.700 4.700 0 0112 7a4.700 4.700 0 019 1.700C21 12 19 15 12 20z"/></svg>', AMA = ['Add to Favorites', 'Remove from Favorites'];
  const L = App.Listas = {
    clave,
    /* Favorita va aparte: una canción puede serlo y estar también en otra lista. */
    ama: (t, a) => (datos.favoritas[clave(t, a)] || {}).e || 0,
    alterna(c) { const k = clave(c.t, c.a), e = L.ama(c.t, c.a) ? 0 : 1; datos.favoritas[k] = { e, m: Date.now(), t: c.t, a: c.a || '', ...(c.dur ? { d: Math.round(c.dur) } : {}) }; guardar(); avisar(e ? 'Added to Favorites.' : 'Removed from Favorites.'); $$('.ama').forEach(b => { if (clave(b.dataset.t, b.dataset.ar) === k) visteA(b); }); document.dispatchEvent(new CustomEvent('listas')); }, estado: (t, a) => (datos.listas[clave(t, a)] || {}).e || 0,
    pon(c, e) { const k = clave(c.t, c.a), antes = L.estado(c.t, c.a); datos.listas[k] = { e, m: Date.now(), t: c.t, a: c.a || '', ...(c.dur ? { d: Math.round(c.dur) } : {}) }; guardar(); avisar(DICE[e] || (antes === 2 ? 'Removed from Learned.' : 'Removed from To learn.')); $$('.apunta').forEach(b => { if (clave(b.dataset.t, b.dataset.ar) === k) viste(b); }); document.dispatchEvent(new CustomEvent('listas')); },
    /* 1 por aprender, 2 aprendidas, 3 favoritas. */
    de: e => Object.entries(e === 3 ? datos.favoritas : datos.listas).filter(([, x]) => x.e === (e === 3 ? 1 : e)).sort((x, y) => y[1].m - x[1].m).map(([k, x]) => ({ k, t: x.t, a: x.a, dur: x.d })),
    boton: (t, a, dur) => { const e = L.estado(t, a), f = L.ama(t, a); return `<button class="ama" data-t="${esc(t)}" data-ar="${esc(a || '')}" data-d="${dur || ''}" aria-pressed="${!!f}" aria-label="${AMA[f]}: ${esc(t)}">${COR}</button><button class="apunta e${e}" data-t="${esc(t)}" data-ar="${esc(a || '')}" data-d="${dur || ''}" aria-label="${HACE[e]}: ${esc(t)}">${ICO[e]}</button>`; },
    /* Fila de una canción que todavía no está en este aparato. */
    fuera: c => { const b = D.CANCIONES.find(x => clave(x.t, x.a) === clave(c.t, c.a)), k = D.conocida(c.t, c.a), x = `<span class="tit"><span><strong>${esc(c.t)}</strong><small>${k && (window.ACORDES || {})[k.t] ? `<span class="nivt">${App.NIV[D.nivel(k).n]} · </span>` : ''}${esc(c.a || '')}</small></span></span>${k && App.NIV && (window.ACORDES || {})[k.t] ? `<span class="niv n${D.nivel(k).n}">${App.NIV[D.nivel(k).n]}</span>` : ''}`; return `<li>${!b && c.dur ? `<button class="renglon" data-abre data-t="${esc(c.t)}" data-ar="${esc(c.a)}" data-d="${c.dur}">${x}</button>` : `<a href="${b ? '#cancion/' + b.id : '#buscar/' + encodeURIComponent(c.t + ' ' + (c.a || ''))}">${x}</a>`}${L.boton(c.t, c.a, c.dur)}</li>`; }
  };
  const viste = b => { const e = L.estado(b.dataset.t, b.dataset.ar); b.className = 'apunta e' + e; b.innerHTML = ICO[e]; b.setAttribute('aria-label', HACE[e] + ': ' + b.dataset.t); };
  const visteA = b => { const f = L.ama(b.dataset.t, b.dataset.ar); b.setAttribute('aria-pressed', !!f); b.setAttribute('aria-label', AMA[f] + ': ' + b.dataset.t); };
  const suya = b => ({ t: b.dataset.t, a: b.dataset.ar, dur: +b.dataset.d || 0 });
  vista.addEventListener('click', e => {
    const m = e.target.closest('.ama'), b = e.target.closest('.apunta'), o = e.target.closest('[data-abre]'); if (m) return L.alterna(suya(m)); if (b) return L.pon(suya(b), (L.estado(b.dataset.t, b.dataset.ar) + 1) % 3);
    if (o) { o.disabled = true; App.abreCompartida(suya(o)).catch(x => { o.disabled = false; avisar(x.message); }); }
  });

  /* En la canción se escoge directo, sin dar vueltas. */
  const cancion = P.cancion;
  P.cancion = async function (id) {
    const h = location.hash, f = await cancion(id); if (location.hash !== h) return f; const c = D.CANCIONES.find(x => x.id === id) || await Biblio.una(id).catch(() => null), h1 = $('h1'); if (!c || !h1 || location.hash !== h) return f;
    const a = c.ar != null ? c.ar : D.CANCIONES.includes(c) ? c.a : '', o = document.createElement('div'); o.className = 'apunte'; o.setAttribute('role', 'group'); o.setAttribute('aria-label', 'My lists'); const s = h1.nextElementSibling; (s && s.tagName === 'P' ? s : h1).after(o);
    const pinta = () => { const e = L.estado(c.t, a); o.innerHTML = `<button class="e3" data-e="3" aria-pressed="${!!L.ama(c.t, a)}">${COR}Favorite</button>` + [[1, 'To learn'], [2, 'Learned']].map(([k, n]) => `<button class="e${k}" data-e="${k}" aria-pressed="${e === k}">${ICO[k === 2 ? 2 : e === 1 ? 1 : 0]}${n}</button>`).join(''); }; pinta();
    o.onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; const k = +b.dataset.e; if (k === 3) L.alterna({ t: c.t, a, dur: c.dur }); else L.pon({ t: c.t, a, dur: c.dur }, L.estado(c.t, a) === k ? 0 : k); pinta(); $(`[data-e="${k}"]`, o).focus({ preventScroll: true }); }; return f;
  };

  /* ---------- Por artista ---------- */
  App.pestaC = k => `<div class="seg" role="group" aria-label="Songs"><a href="#canciones" ${k ? '' : 'aria-current="page"'}>Songs</a><a href="#artistas" ${k ? 'aria-current="page"' : ''}>Artists</a></div>`;
  const SIN = 'Unknown artist';
  /* Todas las canciones una sola vez: gana la tuya, luego la que trae la app, luego la compartida. */
  async function artistas(compartidas) {
    const m = new Map(), van = new Set(), pon = (t, a, x) => { const k = clave(t, a); if (van.has(k)) return; van.add(k); const n = primero(a) || SIN, q = llano(n) || n.toLowerCase(); if (!m.has(q)) m.set(q, { n, l: [] }); m.get(q).l.push({ t, a: a || '', ...x }); };
    (await Biblio.todas().catch(() => [])).sort((x, y) => y.fecha - x.fecha).forEach(c => pon(c.t, c.ar || '', { mia: c })); D.CONOCIDAS.forEach(c => pon(c.t, c.a, {})); (compartidas || []).forEach(c => pon(c.t, c.a, { dur: c.dur }));
    return [...m.values()].sort((x, y) => (x.n === SIN) - (y.n === SIN) || x.n.localeCompare(y.n, 'en', { sensitivity: 'base' }));
  }
  /* Pinta con lo que hay y, si llega algo nuevo de internet, otra vez. */
  async function dosVeces(h, pinta) { const ya = Grupo.canciones.ya; await pinta(ya); const l = await Grupo.canciones(); if (l && location.hash === h && (!ya || JSON.stringify(ya) !== JSON.stringify(l))) await pinta(l); }
  P.artistas = async function () {
    const h = location.hash; Mastil.poner({}); vista.innerHTML = `<h1>Songs</h1>${App.pestaC(1)}<div class="buscador"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/></svg><input type="search" class="filtra" placeholder="Find an artist" aria-label="Find an artist" autocomplete="off"></div><ul class="lista artistas"></ul><p class="pienota nada" hidden>No artist with that name.</p>`; const o = $('.artistas'), q = $('.filtra');
    const filtra = () => { const x = llano(q.value); let n = 0; $$('li', o).forEach(l => { l.hidden = !!x && !l.dataset.n.includes(x); if (!l.hidden) n++; }); $('.nada').hidden = n > 0; }; q.oninput = filtra;
    dosVeces(h, async s => { const l = await artistas(s); if (location.hash !== h || !o.isConnected) return; o.innerHTML = l.map(a => `<li data-n="${esc(llano(a.n))}"><a href="#artista/${encodeURIComponent(a.n)}"><strong>${esc(a.n)}</strong><span class="suave">${a.l.length} ${a.l.length === 1 ? 'song' : 'songs'}</span></a></li>`).join(''); filtra(); });
  };
  P.artista = async function (n) {
    const h = location.hash; Mastil.poner({}); vista.innerHTML = `<h1>${esc(n)}</h1><ul class="lista mias"></ul>`; const o = $('.lista');
    dosVeces(h, async s => { const a = (await artistas(s)).find(x => (llano(x.n) || x.n) === (llano(n) || n)); if (location.hash !== h || !o.isConnected) return; o.innerHTML = a ? a.l.sort((x, y) => x.t.localeCompare(y.t, 'en', { sensitivity: 'base' })).map(c => c.mia ? App.filaMia(c.mia) : L.fuera(c)).join('') : '<li><span class="renglon suave">There are no songs by this artist yet.</span></li>'; });
  };
})();
