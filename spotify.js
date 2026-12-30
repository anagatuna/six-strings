/* Conexión con Spotify (PKCE, sin secreto) y con LRCLIB para las letras. */
(function () {
  'use strict';
  const K = 'seis-cuerdas-spotify', Sp = window.Spotify = {}, ls = localStorage; let est = {}; try { est = JSON.parse(ls.getItem(K) || '{}'); } catch (e) { }
  const guarda = () => ls.setItem(K, JSON.stringify(est));
  const ALC = 'user-read-playback-state user-read-currently-playing user-modify-playback-state';
  Sp.DE = '92a403e59cc0429da1f6a3c7bd67f19c'; // Client ID de la app de Spotify que comparten los amigos (no es secreto). Vacío: cada quien pone el suyo.
  Sp.id = () => est.id || Sp.DE; Sp.conectado = () => !!est.refresh;
  Sp.posible = () => location.protocol === 'https:' || location.hostname === '127.0.0.1';
  Sp.vuelta = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const azar = () => b64(crypto.getRandomValues(new Uint8Array(48)));
  Sp.entrar = async function (id) {
    est = { id: (id || Sp.id()).trim(), ver: azar(), estado: azar(), hash: location.hash }; guarda();
    const ch = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(est.ver)));
    location.assign('https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: est.id, response_type: 'code', redirect_uri: Sp.vuelta(), code_challenge_method: 'S256', code_challenge: ch, state: est.estado, scope: ALC }));
  };
  Sp.salir = () => { est = { id: est.id }; guarda(); };
  async function pedir(d) {
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: est.id, ...d }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { if (j.error === 'invalid_grant') Sp.salir(); throw new Error(j.error === 'invalid_grant' ? 'Your Spotify session expired. Connect again in Settings.' : 'Spotify didn’t accept the connection. Check the Client ID and redirect address.'); }
    est.token = j.access_token; est.vence = Date.now() + (j.expires_in - 60) * 1000; if (j.refresh_token) est.refresh = j.refresh_token; delete est.ver; delete est.estado; guarda();
  }
  /* Al volver de Spotify la dirección trae ?code=. */
  Sp.recibir = async function () {
    const q = new URLSearchParams(location.search); if (!q.has('state')) return null; const h = est.hash || '#ajustes'; history.replaceState(null, '', location.pathname + h);
    if (q.get('state') !== est.estado) return 'That Spotify sign-in didn’t start here. Try connecting again.';
    if (q.get('error')) return 'Spotify wasn’t connected.';
    try { await pedir({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: Sp.vuelta(), code_verifier: est.ver }); return 'Spotify connected.'; } catch (e) { return e.message; }
  };
  let renueva, pausaHasta = 0;
  async function api(met, ruta, cuerpo) {
    if (!est.refresh) throw new Error('Connect Spotify in Settings first.');
    if (Date.now() < pausaHasta) throw new Error('Spotify asked for a short break. Try again in a moment.');
    if (Date.now() > est.vence) await (renueva = renueva || pedir({ grant_type: 'refresh_token', refresh_token: est.refresh }).finally(() => renueva = null));
    const r = await fetch('https://api.spotify.com/v1' + ruta, { method: met, headers: { Authorization: 'Bearer ' + est.token, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    if (r.status === 429) { pausaHasta = Date.now() + (+r.headers.get('Retry-After') || 5) * 1000; throw new Error('Spotify asked for a short break. Try again in a moment.'); }
    if (r.status === 401) { est.vence = 0; throw new Error('Spotify signed you out. Try again.'); }
    if (r.status === 404 && met !== 'GET') throw new Error('Open Spotify on any device and play something for a second, then try again.');
    if (r.status === 403) throw new Error('Spotify refused. Controlling playback needs Premium, and your account must be added to your Spotify app.');
    if (!r.ok) throw new Error('Spotify didn’t respond properly. Try again.');
    if (r.status === 204) return null; const t = await r.text(); try { return JSON.parse(t); } catch (e) { return null; }
  }
  const pista = t => t && t.type !== 'episode' ? { uri: t.uri, orig: (t.linked_from || {}).uri, id: t.id, t: t.name, ar: (t.artists || []).map(a => a.name).join(', '), ar1: (t.artists || [{}])[0].name, al: (t.album || {}).name, img: ((t.album || {}).images || []).slice(-2)[0]?.url, dur: t.duration_ms / 1000, web: (t.external_urls || {}).spotify } : null;
  Sp.ahora = async () => { const a = performance.now(), j = await api('GET', '/me/player'); if (!j || !j.item) return null; return { pista: pista(j.item), pos: j.progress_ms / 1000, suena: j.is_playing, en: (a + performance.now()) / 2, equipo: j.device && j.device.name, tipo: j.device && j.device.type }; };
  /* Otros aparatos con Spotify abierto donde puede sonar la canción. */
  Sp.equipos = async () => { const j = await api('GET', '/me/player/devices'); return ((j && j.devices) || []).filter(d => d.id && !d.is_restricted && !/smartphone|tablet/i.test(d.type));  };
  Sp.buscar = async q => ((await api('GET', '/search?' + new URLSearchParams({ q, type: 'track', limit: 10 }))).tracks.items || []).map(pista).filter(Boolean);
  /* Reloj con la interfaz de <audio>, movido por lo que suena en Spotify. */
  Sp.misma = (p, uri, c) => { // el sencillo y el álbum llevan códigos distintos aunque la grabación sea la misma
    if (p.uri === uri || p.orig === uri) return true; const l = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s*[([](feat|ft|with)\b.*$/, '').replace(/[^\p{L}\p{N}]+/gu, ''), a = l((p.ar1 || p.ar || '').split(',')[0]);
    return !!c && !!l(c.t) && l(p.t) === l(c.t) && !!a && l(c.ar).startsWith(a) && Math.abs(p.dur - c.dur) < 4;
  };
  Sp.reloj = function (uri, dur, aviso, cambio, cancion) {
    let e = { pos: 0, en: performance.now(), suena: false, mia: false }, vivo = true, orden = 0;
    const o = { remoto: true, duration: dur, playbackRate: 1, get paused() { return !e.suena; }, get fuera() { return !!e.tipo && !/smartphone|tablet/i.test(e.tipo); }, get currentTime() { return Math.min(dur, e.pos + (e.suena ? (performance.now() - e.en) / 1000 : 0)); }, set currentTime(v) { e.pos = v; e.en = performance.now(); if (e.mia) manda('/me/player/seek?position_ms=' + Math.round(v * 1000)); } };
    const mirar = async () => { const n = orden; try { const q = await Sp.ahora(); if (!vivo || n !== orden) return; const mia = !!q && !!q.pista && Sp.misma(q.pista, uri, cancion); if (mia) { e = { ...q, mia }; cambio(null); } else { e.mia = false; e.tipo = q && q.tipo; if (e.suena) { e.pos = o.currentTime; e.suena = false; } if (q && q.pista && q.suena) cambio(q.pista); } } catch (x) { if (vivo && !o.fallo) { o.fallo = 1; aviso(x.message); } } };
    const manda = async (r, b) => { orden++; try { await api('PUT', r, b); } catch (x) { aviso(x.message); throw x; } finally { orden++; setTimeout(mirar, 700); } };
    o.play = async eq => { const p = eq ? 0 : o.currentTime; if (eq) await manda('/me/player/play?device_id=' + encodeURIComponent(eq.id), { uris: [uri], position_ms: 0 }); else if (e.mia) await manda('/me/player/play'); else await manda('/me/player/play', { uris: [uri], position_ms: Math.round(p * 1000) }); e = { ...e, mia: true, suena: true, pos: p, en: performance.now(), ...(eq ? { tipo: eq.type } : {}) }; };
    o.pause = () => { e.pos = o.currentTime; e.suena = false; if (e.mia) manda('/me/player/pause').catch(() => { }); };
    o.cerrar = () => { vivo = false; clearInterval(id); }; const id = setInterval(() => document.hidden || mirar(), 3000); o.listo = mirar(); return o;
  };

  /* ---------- Letras: LRCLIB ---------- */
  const L = window.Letras = {}; let espera = 0;
  async function lrc(ruta, q) {
    if (Date.now() < espera) throw new Error('The lyrics service is busy. Try again in a moment.');
    let r; try { r = await fetch('https://lrclib.net/api/' + ruta + '?' + new URLSearchParams(q), { headers: { 'Lrclib-Client': 'SixStrings/1.0' } }); } catch (e) { throw new Error('No connection to the lyrics service. Check your internet.'); }
    if (r.status === 429) { espera = Date.now() + (+r.headers.get('Retry-After') || 10) * 1000; throw new Error('The lyrics service is busy. Try again in a moment.'); }
    if (r.status === 404) return null; if (!r.ok) throw new Error('The lyrics service didn’t respond. Try again.'); return r.json();
  }
  const res = j => ({ t: j.trackName, ar: j.artistName, al: j.albumName, dur: j.duration, lrc: j.syncedLyrics, plana: j.plainLyrics });
  L.buscar = async q => { const v = new Set(); return (await lrc('search', { q }) || []).map(res).filter(r => r.lrc || r.plana).sort((a, b) => !!b.lrc - !!a.lrc).filter(r => { const k = (r.t + '|' + r.ar).toLowerCase(); return !v.has(k) && v.add(k); }).slice(0, 15); };
  L.de = async function (p) {
    const lim = s => String(s || '').replace(/\s*[([](?:feat|ft|with|remaster|live|official|audio|video)[^)\]]*[)\]]/ig, '').replace(/\s+-\s+.*(remaster|version|edit|mix|live).*$/i, '').trim();
    if (p.ar && p.al && p.dur) { const j = await lrc('get', { track_name: p.t, artist_name: p.ar1 || p.ar, album_name: p.al, duration: Math.round(p.dur) }); if (j && j.syncedLyrics) return res(j); }
    const l = (await lrc('search', p.ar ? { track_name: lim(p.t), artist_name: lim(p.ar1 || p.ar) } : { q: lim(p.t) }) || []).map(res).filter(r => r.lrc || r.plana);
    const pt = r => (r.lrc ? 0 : 20) + (p.dur ? Math.abs(r.dur - p.dur) : 0); return l.sort((a, b) => pt(a) - pt(b))[0] || null;
  };
})();
