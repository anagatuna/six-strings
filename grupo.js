/* Canciones compartidas: acordes, tiempos, capo y rasgueo. Con url vacía no se ve nada ni se conecta a ningún sitio. */
(function () {
  'use strict';
  const { P, $, esc } = App, avisar = window.avisar, K = 'seis-cuerdas-grupo';
  let yo = {}; try { yo = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { }
  const guarda = () => { try { localStorage.setItem(K, JSON.stringify(yo)); } catch (e) { } };
  const pide = async (ruta, op = {}) => { const r = await fetch(G.url + ruta, { ...op, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { estado: r.status }); return r.json(); };
  const G = window.Grupo = {
    url: 'https://six-strings-songs.altc3456.workers.dev', // dirección del servidor (servidor/README.md)
    hay: () => !!G.url, dentro: () => !!(G.url && (yo.codigo || (window.Cuenta && Cuenta.dentro()))),
    clave: x => { if (x) { yo.codigo = String(x).slice(0, 100); guarda(); } return yo.codigo || ''; },
    /* La mejor versión que haya, o null. Nunca falla: sin internet la app sigue igual. */
    async trae(c) { if (!G.url || !c.t || !c.ar) return null; try { return await pide('/cancion?' + new URLSearchParams({ t: c.t, a: c.ar, dur: c.dur })); } catch (e) { return null; } },
    /* Todas las compartidas, la más nueva primero; null sin internet. */
    async canciones() { if (!G.url) return null; try { return G.canciones.ya = await pide('/canciones'); } catch (e) { return null; } },
    async manda(x) { if (!yo.aparato) { yo.aparato = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); guarda(); } return (await pide('/cancion', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Grupo': yo.codigo || '', ...(window.Cuenta ? Cuenta.cabeza() : {}) }, body: JSON.stringify({ ...x, aparato: yo.aparato }) })).id; }
  };
  const antes = P.ajustes;
  P.ajustes = function () {
    antes(); if (!G.url || (window.Cuenta && Cuenta.dentro())) return; const s = document.createElement('section'), si = G.dentro(); $('h1').after(s);
    s.innerHTML = `<h2>Songs with friends</h2>` + (si ? `<ul class="lista"><li><span class="renglon"><strong>Sharing is on</strong><button class="enlace" data-deja>Turn off</button></span></li></ul><p class="pienota">Songs you read on a computer are shared with your friends and your other devices: chords, timing, capo and strumming. Never lyrics, audio or your progress.</p>` : `<div class="tarjeta"><p>You already get the songs your friends share. To share yours, enter the group code.</p><form class="fila"><input name="g" placeholder="Group code" aria-label="Group code" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="100" required><button class="primario">Start sharing</button></form></div>`);
    const d = $('[data-deja]', s), f = $('form', s); if (d) d.onclick = () => { delete yo.codigo; guarda(); P.ajustes(); };
    if (f) f.onsubmit = async e => { e.preventDefault(); const g = f.elements.g.value.trim(), b = $('button', f); b.disabled = true; try { await pide('/grupo', { headers: { 'X-Grupo': g } }); yo.codigo = g; guarda(); P.ajustes(); avisar('Sharing is on.'); } catch (x) { b.disabled = false; avisar(x.estado === 403 ? 'That code isn’t right.' : 'Couldn’t connect. Try again.'); } };
  };
})();
