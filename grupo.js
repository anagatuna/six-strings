/* Canciones compartidas. Las leídas del sonido son para todos. Los acordes y rasgueos personalizados, solo para tu grupo de amigos. */
(function () {
  'use strict';
  const { P, $, esc } = App, avisar = window.avisar, K = 'seis-cuerdas-grupo';
  let yo = {}; try { yo = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { } delete yo.codigo; // el código largo de antes ya no se usa
  const guarda = () => { try { localStorage.setItem(K, JSON.stringify(yo)); } catch (e) { } };
  const cab = () => window.Cuenta ? Cuenta.cabeza() : {}, mio = () => window.Cuenta && Cuenta.dentro() && yo.g && yo.g.de === Cuenta.id() && yo.g.codigo ? yo.g : null;
  const pide = async (ruta, op = {}) => { const r = await fetch(G.url + ruta, { ...op, headers: { ...cab(), ...(op.body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { estado: r.status }); return r.json(); };
  const anota = g => { yo.g = { ...g, de: Cuenta.id() }; guarda(); };
  const G = window.Grupo = {
    url: 'https://six-strings-songs.altc3456.workers.dev', // dirección del servidor (servidor/README.md)
    hay: () => !!G.url, dentro: () => !!(G.url && window.Cuenta && Cuenta.dentro()), con: () => !!mio(),
    /* Pregunta en qué grupo está la cuenta: pudo cambiar desde otro aparato. */
    async mira() { if (!G.dentro()) return; try { anota(await pide('/grupo')); } catch (e) { } },
    /* La mejor versión que haya, con la del grupo aparte, o null. Nunca falla: sin internet la app sigue igual. */
    async trae(c) { if (!G.url || !c.t || !c.ar) return null; try { return await pide('/cancion?' + new URLSearchParams({ t: c.t, a: c.ar, dur: c.dur })); } catch (e) { return null; } },
    /* Todas las compartidas, la más nueva primero; null sin internet. */
    async canciones() { if (!G.url) return null; try { return G.canciones.ya = await pide('/canciones'); } catch (e) { return null; } },
    async manda(x) { if (!yo.aparato) { yo.aparato = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); guarda(); } return (await pide('/cancion', { method: 'POST', body: JSON.stringify({ ...x, aparato: yo.aparato }) })).id; }
  };
  const bonito = c => c.slice(0, 3) + ' ' + c.slice(3), copia = async t => { try { await navigator.clipboard.writeText(t); avisar('Code copied.'); } catch (e) { avisar('Your code is ' + t + '.'); } };
  const antes = P.ajustes;
  P.ajustes = function () {
    antes(); if (!G.dentro()) return; const s = document.createElement('section'); s.className = 'migrupo'; $('h1').after(s);
    const pinta = () => {
      const g = mio();
      s.innerHTML = `<h2>Friends group</h2>` + (g ? `<div class="tarjeta"><p class="suave">Your group code</p><p class="codigo">${esc(bonito(g.codigo))}</p><div class="apila"><button class="primario" data-copia-g>Copy code</button>${navigator.share ? '<button data-envia>Send to a friend</button>' : ''}</div></div><ul class="lista"><li><span class="renglon"><strong>In this group</strong><span class="suave gente">${g.gente.map(p => p.yo ? 'You' : esc(p.n || 'Friend')).join(', ')}</span></span></li><li><button class="renglon azul rojo" data-deja>Leave group</button></li></ul>`
        : `<div class="tarjeta"><p>Share your own chords and strumming with your friends.</p><button class="primario" data-crea>Create a group</button><div class="o"><h3>Or join a friend’s group</h3><form class="fila"><input name="g" placeholder="ABC 123" aria-label="Group code" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="12" required><button>Join</button></form></div></div>`) + `<p class="pienota">Only your group sees the chords and strumming you change. Songs read from Spotify are shared with everyone.</p>`;
      const on = (q, f) => { const b = $(q, s); if (b) b.onclick = f; }, va = async (b, m, x) => { b.disabled = true; try { anota(await pide('/grupo', { method: m, ...(x ? { body: JSON.stringify(x) } : {}) })); pinta(); return true; } catch (e) { b.disabled = false; avisar(e.estado === 404 ? 'That code isn’t right.' : e.estado === 429 ? 'Too many tries. Try again tomorrow.' : e.estado === 409 ? 'That group is full.' : 'Couldn’t connect. Try again.'); } };
      on('[data-copia-g]', () => copia(g.codigo)); on('[data-envia]', () => navigator.share({ text: `Join my group on Six Strings. Go to Settings and enter this code: ${g.codigo}\n${location.origin}${location.pathname}` }).catch(() => { }));
      on('[data-crea]', async e => { if (await va(e.currentTarget, 'POST', {})) avisar('Group created. Share the code with your friends.'); });
      on('[data-deja]', async e => { const b = e.currentTarget; if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Leave this group?'; return; } if (await va(b, 'DELETE')) avisar('You left the group.'); });
      const f = $('form', s); if (f) f.onsubmit = async e => { e.preventDefault(); if (await va($('button', f), 'POST', { codigo: f.elements.g.value })) avisar('You’re in the group.'); };
    };
    pinta(); const v = JSON.stringify(yo.g); G.mira().then(() => { if (s.isConnected && JSON.stringify(yo.g) !== v && !s.contains(document.activeElement)) pinta(); });
  };
})();
