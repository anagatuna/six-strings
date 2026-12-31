/* Tocar con YouTube, para quien no tiene Spotify. El video se ve siempre mientras suena, sin nada encima y sin sonar en segundo plano: son sus reglas. */
(function () {
  'use strict';
  const { datos, guardar } = App, Y = window.YT_ = {}; let carga;
  Y.hay = () => !!window.Cuenta && Cuenta.dentro();
  Y.usa = () => Y.hay() && (datos.musica === 'youtube' || !Spotify.conectado());
  Y.elige = si => { datos.musica = si ? 'youtube' : ''; guardar(); };
  Y.id = s => { s = String(s || '').trim(); const m = /(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})(?![\w-])/.exec(s) || /^([\w-]{11})$/.exec(s); return m ? m[1] : null; };
  const pide = async (r, op = {}) => { const x = await fetch(Grupo.url + r, { ...op, headers: { ...Cuenta.cabeza(), ...(op.body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout(12000) }); if (!x.ok) throw new Error('HTTP ' + x.status); return x.json(); };
  Y.busca = async (c, mas) => (await pide('/video?' + new URLSearchParams({ t: c.t, a: c.ar || '', dur: c.dur, ...(mas ? { mas: 1 } : {}) }))).lista; // mas: las opciones, aunque alguien ya haya elegido una
  Y.comparte = (c, id) => c.ar ? pide('/video', { method: 'POST', body: JSON.stringify({ t: c.t, a: c.ar, dur: c.dur, id }) }).catch(() => { }) : null;
  const api = () => carga || (carga = new Promise((ok, mal) => { const antes = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { antes && antes(); ok(window.YT); }; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { carga = null; s.remove(); mal(new Error('YouTube couldn’t load. Check your internet.')); }; document.head.append(s); }));
  /* Reloj con la interfaz de <audio>, movido por el video. v: { id, d }; d son los segundos que el video va por detrás de la canción. */
  Y.reloj = function (caja, v, dur, falla, sono) {
    let j = null, listo = false, vivo = true, st = -1, ult = 0, en = performance.now(), rit = 1, quiere = false, busca = null, tope = 0, pend = false;
    const salta = () => { pend = false; tope = performance.now() + 4000; j.seekTo(busca, true); }; // antes del primer play, YouTube arranca solo al saltar: el salto espera
    const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${v.id}?` + new URLSearchParams({ enablejsapi: 1, playsinline: 1, rel: 0, origin: location.origin }); f.title = 'YouTube video'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allowFullscreen = true; caja.replaceChildren(f);
    const lee = () => { if (!listo || pend) return busca != null ? busca : 0; if (busca != null) { const p = j.getCurrentTime() || 0; if (Math.abs(p - busca) < 1.5 || performance.now() > tope) { busca = null; ult = p; en = performance.now(); } else return busca; } const p = j.getCurrentTime() || 0; if (p !== ult) { ult = p; en = performance.now(); } return ult + (st === 1 ? Math.min(1, (performance.now() - en) / 1000 * rit) : 0); };
    const o = {
      yt: true, duration: dur, get paused() { return st !== 1 && !(st === 3 && quiere); }, get currentTime() { return Math.max(0, Math.min(dur, lee() - v.d)); }, set currentTime(s) { busca = Math.max(0, s + v.d); if (!listo || ((st === -1 || st === 5) && !quiere)) pend = true; else salta(); },
      get playbackRate() { return rit; }, set playbackRate(r) { rit = r; if (listo) j.setPlaybackRate(r); },
      play() { quiere = true; if (!listo) return Promise.resolve(); if (busca == null && v.d > 0 && lee() < v.d) o.currentTime = 0; if (pend) salta(); j.playVideo(); setTimeout(() => { if (vivo && quiere && st !== 1 && st !== 3) { quiere = false; window.avisar('Tap play on the video to start it.'); } }, 2500); return Promise.resolve(); },
      pause() { quiere = false; if (listo) j.pauseVideo(); if (st === 3) st = 2; }, cerrar() { vivo = false; document.removeEventListener('visibilitychange', oculta); if (j && j.destroy) try { j.destroy(); } catch (e) { } caja.replaceChildren(); }
    };
    const oculta = () => { if (document.hidden && !o.paused) o.pause(); }; document.addEventListener('visibilitychange', oculta);
    api().then(YT => { if (!vivo) return; j = new YT.Player(f, { events: {
      onReady() { if (!vivo) return; listo = true; if (rit !== 1) j.setPlaybackRate(rit); if (quiere) o.play(); },
      onStateChange(e) { st = e.data; en = performance.now(); if (st === 1) { if (!quiere && o.alTocar) o.alTocar(); quiere = true; if (pend) salta(); if (sono) sono(); sono = null; } else if (st !== 3) quiere = false; }, onPlaybackRateChange(e) { rit = e.data; }, onError(e) { if (vivo) falla(e.data === 100 || e.data === 2 ? 'That video isn’t available.' : 'That video can’t play here.'); }
    } }); }).catch(e => vivo && falla(e.message)); return o;
  };
})();
