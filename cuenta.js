/* Cuenta con Google y copia de lo de cada quien: sus canciones, su avance y sus ajustes, iguales en todos sus aparatos.
   Todo sigue guardado también aquí, así que la app funciona sin internet y salir no borra nada. Los archivos de audio y la sesión de Spotify no salen del aparato. */
(function () {
  'use strict';
  const { P, $, esc, Biblio, datos } = App, avisar = window.avisar, K = 'seis-cuerdas-cuenta', KD = 'seis-cuerdas-dueno';
  const lee = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, pon = (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch (e) { } };
  const pru = location.hostname === '127.0.0.1' ? lee('seis-cuerdas-prueba') : {}; if (pru.url) Grupo.url = pru.url; // servidor y Google de mentira, solo en esta PC
  const ID = pru.id || '959922898567-rpls0n2rg0tcn200gc0u0tqqditqhpsj.apps.googleusercontent.com'; // Client ID de Google (no es secreto). Vacío: sin cuentas.
  let yo = lee(K), pend = null, fallo = '', ahora = sessionStorage.getItem('seis-cuerdas-luego') === '1';
  const KS = 'seis-cuerdas-sinc' + (yo.caja || ''); let s = { rev: 0, drev: 0, base: null, h: {}, s: {}, ...lee(KS) }; const anota = () => pon(KS, s);
  const pide = async (ruta, op = {}) => { const r = await fetch(Grupo.url + ruta, { ...op, headers: { ...(op.body ? { 'Content-Type': 'application/json' } : {}), ...(yo.token ? { Authorization: 'Bearer ' + yo.token } : {}), ...op.headers }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { estado: r.status }); return r.json(); };
  const C = window.Cuenta = { hay: () => !!(ID && Grupo.url && Spotify.posible() && location.hostname !== 'anagatuna.github.io'), dentro: () => !!yo.token, cabeza: () => yo.token ? { Authorization: 'Bearer ' + yo.token } : {} };
  const tiene = () => datos.nivel != null, luego = () => !yo.id && tiene(); // quien ya usaba la app puede dejarlo para después

  /* ---------- Entrar ---------- */
  const azar = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
  function google() {
    const v = { estado: azar(), nonce: azar(), hash: location.hash, t: Date.now() }; pon('seis-cuerdas-entrada', v);
    location.assign((pru.google || 'https://accounts.google.com/o/oauth2/v2/auth') + '?' + new URLSearchParams({ client_id: ID, response_type: 'id_token', scope: 'openid email profile', redirect_uri: Spotify.vuelta(), state: v.estado, nonce: v.nonce, prompt: 'select_account' }));
  }
  /* Google vuelve con la respuesta detrás de #. Se quita de la dirección enseguida. */
  const q = new URLSearchParams(location.hash.slice(1)), trae = q.has('state') && (q.has('id_token') || q.has('error')), v = trae ? lee('seis-cuerdas-entrada') : null;
  if (trae) { history.replaceState(null, '', location.pathname + (v.hash || '#hoy')); localStorage.removeItem('seis-cuerdas-entrada'); }
  C.recibir = async function () {
    if (!C.hay()) return;
    if (trae) {
      if (!v.estado || q.get('state') !== v.estado) fallo = 'That sign-in didn’t start here. Try again.';
      else if (q.has('error')) fallo = 'You weren’t signed in.';
      else { pend = { token: q.get('id_token'), nonce: v.nonce }; await canjea(); }
    } else if (yo.token) { if (!s.ini) await primera(); else sincroniza(); }
  };
  async function canjea(codigo) {
    let r; try { r = await pide('/entrar', { method: 'POST', body: JSON.stringify(pend), headers: { 'X-Grupo': codigo || Grupo.clave() } }); }
    catch (e) { if (e.estado === 409) { fallo = codigo ? 'That code isn’t right.' : ''; pend.pide = true; return false; } pend = null; fallo = e.estado === 403 ? 'This account doesn’t have access.' : e.estado === 401 ? 'Google’s answer wasn’t accepted. Try again.' : 'Couldn’t connect. Try again.'; return false; }
    if (codigo) Grupo.clave(codigo); pend = null; fallo = '';
    /* Lo que ya había en este aparato es de la primera cuenta que entra. Si entra otra persona, tiene su propio espacio. */
    const d = lee(KD); if (!d.id) pon(KD, { id: r.id }); const caja = !d.id || d.id === r.id ? '' : '-' + r.id, otra = caja !== (yo.caja || '');
    yo = { token: r.sesion, id: r.id, nombre: r.nombre, correo: r.correo, caja }; pon(K, yo);
    if (otra) { location.reload(); await new Promise(() => { }); } await primera(); return true;
  }
  async function primera() { if (s.ini) return sincroniza(); App.vista.innerHTML = '<div class="entrada"><div class="tarjeta"><h1>Getting your songs…</h1><p class="suave">Keep this page open.</p></div></div>'; document.body.classList.add('puerta'); await sincroniza(); document.body.classList.remove('puerta'); }

  const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
  /* La puerta: sin cuenta no se pasa. Devuelve true si se queda en ella. */
  App.puerta = () => {
    const cierra = C.hay() && !yo.token && !(luego() && ahora); document.body.classList.toggle('puerta', cierra); if (!cierra) return false;
    if (pend && pend.pide) {
      App.vista.innerHTML = `<div class="entrada"><div class="tarjeta"><h1>Enter your invite</h1><p>Ask the friend who shared Six Strings for the group code.</p><form><input name="g" placeholder="Group code" aria-label="Group code" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="100" required><button class="primario">Create account</button></form>${fallo ? `<p class="fallo" role="alert">${esc(fallo)}</p>` : ''}</div></div>`;
      $('form').onsubmit = async e => { e.preventDefault(); const b = $('button'); b.disabled = true; await canjea(e.target.elements.g.value.trim()); dispatchEvent(new Event('hashchange')); }; return true;
    }
    App.vista.innerHTML = `<div class="entrada"><div class="tarjeta"><img src="icono-192.png" alt="" width="72" height="72"><h1>${yo.id ? 'Welcome back' : 'Six Strings'}</h1><p>${yo.id ? 'Sign in to keep playing.' : tiene() ? 'Create your account to keep your songs and progress on all your devices. <strong>What’s on this one is kept.</strong>' : 'Learn guitar with the songs you love.'}</p><button class="google" data-google>${G}<span>Continue with Google</span></button>${fallo ? `<p class="fallo" role="alert">${esc(fallo)}</p>` : ''}${luego() ? '<button class="enlace" data-luego>Not now</button>' : ''}<p class="pienota">We save your name, email, songs and progress, only to run your account.</p></div></div>`;
    $('[data-google]').onclick = google; const l = $('[data-luego]'); if (l) l.onclick = () => { ahora = true; sessionStorage.setItem('seis-cuerdas-luego', '1'); dispatchEvent(new Event('hashchange')); }; return true;
  };

  /* ---------- Copia ---------- */
  const texto = c => JSON.stringify({ ...c, audio: undefined }), marca = c => { const x = JSON.stringify({ ...c, audio: undefined, fecha: undefined }); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < x.length; i++) { const k = x.charCodeAt(i); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const crudo = { guardar: Biblio.guardar, borrar: Biblio.borrar }; let reloj = 0, corre = null, otra = false, estado = '', ultima = 0;
  let toca = 0; const programa = ms => { const t = Date.now() + ms; if (!yo.token || (reloj && toca <= t)) return; clearTimeout(reloj); toca = t; reloj = setTimeout(() => { reloj = 0; sincroniza(); }, ms); }, ve = e => { estado = e; const o = document.querySelector('[data-copia]'); if (o) o.textContent = e; };
  /* Abrir una canción solo cambia su fecha: eso no cuenta como cambio. */
  Biblio.guardar = async c => { const r = await crudo.guardar(c); if (yo.token && s.h[c.id] !== marca(c)) { s.s[c.id] = Date.now(); anota(); ve('Saving…'); programa(3000); } return r; };
  Biblio.borrar = async id => { const r = await crudo.borrar(id); if (yo.token) { s.s[id] = Date.now(); delete s.h[id]; anota(); programa(3000); } return r; };
  App.alGuardar = () => programa(30000);

  /* b: lo último que tenían en común; m: lo de aquí; t: lo de la cuenta. */
  C.une = function (b, m, t) {
    if (!t) return { ...m }; const o = { ...m }, claves = (x, y) => new Set([...Object.keys(x || {}), ...Object.keys(y || {})]);
    for (const k of claves(m, t)) if (!['dias', 'hechas', 'cambios'].includes(k)) o[k] = b ? (m[k] !== b[k] ? m[k] : k in t ? t[k] : m[k]) : t.nivel != null && k in t ? t[k] : m[k];
    o.dias = {}; for (const k of claves(m.dias, t.dias)) { const x = (m.dias || {})[k] || 0, y = (t.dias || {})[k] || 0; o.dias[k] = b ? y + Math.max(0, x - ((b.dias || {})[k] || 0)) : Math.max(x, y); }
    o.cambios = {}; for (const k of claves(m.cambios, t.cambios)) o.cambios[k] = Math.max((m.cambios || {})[k] || 0, (t.cambios || {})[k] || 0);
    o.hechas = { ...m.hechas }; for (const k in t.hechas) if (!o.hechas[k] || o.hechas[k] === 'saltada') o.hechas[k] = t.hechas[k]; return o;
  };
  /* Pone aquí una canción de la cuenta, salvo que lo de aquí sea más nuevo. */
  async function aplica(r, ini) {
    const a = await Biblio.una(r.id), lm = s.s[r.id], n = r.j ? JSON.parse(r.j) : null;
    if (n && a && marca(a) === marca(n)) { delete s.s[r.id]; s.h[r.id] = marca(a); return false; }
    if (lm != null) {
      if (ini && a && n && !!a.tocada !== !!n.tocada) { if (a.tocada) { s.s[r.id] = Math.max(lm, r.m + 1); return false; } }
      else if (ini && a && n && a.tocada) { const k = { ...a, id: a.id + 'b', t: a.t + ' (2)' }; await crudo.guardar(k); s.s[k.id] = Date.now(); } // dos correcciones distintas: se quedan las dos
      else if (lm > r.m) return false;
    }
    if (n) { if (a && a.audio) n.audio = a.audio; await crudo.guardar(n); s.h[r.id] = marca(n); } else { if (a) await crudo.borrar(r.id); delete s.h[r.id]; } delete s.s[r.id]; return !!(n || a);
  }
  async function vuelta() {
    const ini = !s.ini; let cambio = false, p; const todas = await Biblio.todas();
    if (ini) todas.forEach(c => { if (s.s[c.id] == null) s.s[c.id] = Math.min(c.fecha || 1, Date.now()); }); else if (!todas.length && s.rev) s.rev = 0; // el navegador borró las canciones: se bajan otra vez
    do { p = await pide('/datos?desde=' + s.rev); for (const r of p.canciones) if (await aplica(r, ini)) cambio = r.id; s.rev = p.rev; anota(); } while (p.mas);
    if (p.drev !== s.drev || ini) { const t = p.datos ? JSON.parse(p.datos) : null, u = C.une(s.base, datos, t); if (JSON.stringify(u) !== JSON.stringify(datos)) { Object.assign(datos, u); App.guardar(true); cambio = cambio || true; } s.base = t; s.drev = p.drev; }
    s.ini = 1; anota();
    for (const l = Object.keys(s.s); l.length;) {
      const van = []; let n = 0; while (l.length && van.length < 15) { const id = l[0], c = await Biblio.una(id), j = c ? texto(c) : null; if (j && j.length > 9e5) { l.shift(); s.grande = 1; continue; } if (van.length && n + (j || '').length > 1e6) break; l.shift(); n += (j || '').length; van.push({ id, m: s.s[id], j, k: c && marca(c) }); }
      if (!van.length) break; await pide('/datos', { method: 'PUT', body: JSON.stringify({ canciones: van.map(({ id, m, j }) => ({ id, m, j })) }) }); for (const x of van) { if (x.k) s.h[x.id] = x.k; if (s.s[x.id] === x.m) delete s.s[x.id]; } anota();
    }
    const d = JSON.stringify(datos); if (d !== JSON.stringify(s.base)) { const r = await pide('/datos', { method: 'PUT', body: JSON.stringify({ datos: d, drev: s.drev }) }); if (r.drev == null) otra = true; else { s.base = JSON.parse(d); s.drev = r.drev; anota(); } }
    return cambio;
  }
  function sincroniza() {
    if (!yo.token) return Promise.resolve(false); if (corre) { otra = true; return corre; } clearTimeout(reloj); reloj = 0; ve('Saving…');
    return corre = (async () => {
      let cambio = false, bien = true; try { let n = 0; do { otra = false; cambio = await vuelta() || cambio; } while (otra && ++n < 4); ultima = Date.now(); ve(Object.keys(s.s).length ? 'Some songs are too big to save' : 'Saved'); }
      catch (e) { bien = false; if (e.estado === 401) { delete yo.token; pon(K, yo); fallo = 'Sign in again to keep saving.'; setTimeout(() => dispatchEvent(new Event('hashchange'))); } else { ve(navigator.onLine ? 'Not saved yet. Trying again soon.' : 'You’re offline. Saving later.'); corre = null; programa(60000); } }
      corre = null; if (cambio) refresca(cambio); return bien;
    })();
  }
  /* Enseña lo que llegó de otro aparato, sin interrumpir a quien está leyendo, tocando o escribiendo. */
  function refresca(id) { const r = location.hash.slice(1) || 'hoy', f = document.activeElement; if (App.oyendo || document.body.classList.contains('puerta') || (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))) return; if (r === 'cancion/' + id || (['hoy', 'canciones', 'lecciones'].includes(r) && scrollY < 80)) dispatchEvent(new Event('hashchange')); }
  document.addEventListener('visibilitychange', () => { if (document.hidden ? reloj : Date.now() - ultima > 10000) sincroniza(); }); addEventListener('online', () => sincroniza());

  /* ---------- Ajustes ---------- */
  const antes = P.ajustes;
  P.ajustes = function () {
    antes(); if (!C.hay()) return; const o = document.createElement('section'); o.className = 'cuenta'; $('h1').after(o);
    if (!yo.token) { o.innerHTML = `<h2>Account</h2><div class="tarjeta"><p>Keep your songs and progress on all your devices.</p><button class="google" data-google>${G}<span>Continue with Google</span></button></div>`; $('[data-google]', o).onclick = google; return; }
    o.innerHTML = `<h2>Account</h2><ul class="lista"><li><span class="renglon"><span class="quien"><strong>${esc(yo.nombre || 'Your account')}</strong><small>${esc(yo.correo)}</small></span><span class="suave" data-copia aria-live="polite">${esc(estado || 'Saved')}</span></span></li><li><button class="renglon azul" data-fuera>Sign out</button></li><li><button class="renglon azul rojo" data-quita>Delete account</button></li></ul><p class="pienota">Your songs and progress are saved to your account. Songs you read on a computer are shared with your friends: only chords, timing and strumming. Audio files stay on this device.</p>`;
    $('[data-fuera]', o).onclick = async e => { const b = e.currentTarget; b.disabled = true; const bien = await sincroniza(); if (!bien) { b.disabled = false; return avisar('Connect to the internet first, so nothing is lost.'); } try { await pide('/sesion', { method: 'DELETE' }); } catch (x) { } delete yo.token; pon(K, yo); fallo = ''; location.hash = '#hoy'; dispatchEvent(new Event('hashchange')); };
    $('[data-quita]', o).onclick = async e => { const b = e.currentTarget; if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Delete your account for good?'; return; } b.disabled = true; try { await pide('/cuenta', { method: 'DELETE' }); } catch (x) { b.disabled = false; return avisar('Couldn’t connect. Try again.'); }
      if (!yo.caja) localStorage.removeItem(KD); localStorage.removeItem(KS); s = { rev: 0, drev: 0, base: null, h: {}, s: {} }; yo = { caja: yo.caja }; pon(K, yo); location.hash = '#hoy'; dispatchEvent(new Event('hashchange')); avisar('Account deleted. This device still has your songs.'); };
  };
})();
