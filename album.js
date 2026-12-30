/* Lee un álbum o una playlist entera: suena en Spotify, canción por canción, y cada una se guarda al terminar.
   Una canción que no llega al final no se guarda: se vuelve a leer desde el principio. */
(function () {
  'use strict';
  const { P, Biblio, esc, $, $$, mmss } = App, H = Hojas, M = Motor, vista = document.getElementById('vista'), avisar = window.avisar;
  let que = null, albumes = null, busca = ''; // lo elegido sigue aquí aunque se salga de la pantalla
  const cl = (t, a) => (t + '|' + String(a || '').split(/,|&/)[0]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const cuanto = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };
  const YA = { lista: 'Ready to play', grupo: 'Already shared', mia: 'You have it' }, FIN = { subida: 'Shared', guardada: 'Saved', rara: 'Check it', corta: 'Not finished' };
  const canciones = n => n + (n === 1 ? ' song' : ' songs');

  P.album = async function () {
    const h = location.hash; let vivo = true, lee = null, equipos = null, malEq = '', compu = 0, cola = Promise.resolve();
    const aqui = () => vivo && location.hash === h;
    const elegidas = () => que.pistas.filter(p => p.si && !p.ya && (!p.fin || p.fin === 'corta'));

    /* ---------- Elegir ---------- */
    function elige() {
      const no = !App.oidoPC.puede() ? `<div class="tarjeta"><h2>Use a computer for this</h2><p>The computer hears each song directly from Spotify. On your computer, open this address in Chrome or Edge, then go to Songs and tap “Read an album or playlist”.</p><p><strong>${esc((location.origin + location.pathname).replace(/^https?:\/\//, ''))}</strong></p><button class="primario" data-copia>Copy the address</button></div>`
        : !Spotify.conectado() ? '<div class="tarjeta"><h2>Connect Spotify first</h2><p>The app plays the songs one after another and reads each one.</p><a class="boton primario" href="#ajustes">Connect Spotify</a></div>' : '';
      vista.innerHTML = `<div class="album"><h1>Read an album or playlist</h1>${no || `<p class="suave">Leave it playing. Each song’s chords are saved when it ends.</p>
        <form class="buscador" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg><input type="search" name="q" value="${esc(busca)}" placeholder="Album, or a Spotify link" aria-label="Album name or Spotify link" autocomplete="off" enterkeyhint="search"><button class="primario">Search</button></form>
        <div class="res" aria-live="polite"></div><div class="mislistas"></div>`}</div>`;
      const cp = $('[data-copia]'); if (cp) cp.onclick = () => navigator.clipboard.writeText(location.origin + location.pathname).then(() => avisar('Address copied.'), () => avisar('Couldn’t copy it.'));
      if (no) return; const o = $('.res'); if (albumes) filas(o, albumes);
      $('.buscador').onsubmit = async e => {
        e.preventDefault(); const q = busca = e.target.q.value.trim(); if (!q) return; const l = Spotify.enlace(q); if (l) return abre(l);
        if (/spotify\.(com|link)/i.test(q)) return avisar('Paste the link of an album or a playlist.');
        o.innerHTML = '<p>Searching…</p>'; try { albumes = await Spotify.albumes(q); if (o.isConnected) filas(o, albumes); } catch (x) { if (o.isConnected) o.innerHTML = `<p class="oido no">${esc(x.message)}</p>`; }
      };
      misListas();
    }
    function filas(o, l) {
      o.innerHTML = l.length ? `<ul class="lista">${l.map((a, i) => `<li><button class="pista" data-al="${i}">${a.img ? `<img src="${esc(a.img)}" alt="" width="52" height="52">` : '<span class="sinimg" aria-hidden="true"></span>'}<span><strong>${esc(a.t)}</strong><small>${esc(a.de)}</small></span><span class="suave">${a.n != null ? canciones(a.n) : ''}</span></button></li>`).join('')}</ul>` : '<p>Nothing found. Check the spelling, or paste the Spotify link.</p>';
      $$('[data-al]', o).forEach(b => b.onclick = () => abre(l[+b.dataset.al], b));
    }
    async function misListas() {
      const o = $('.mislistas'); if (!Spotify.veListas()) { o.innerHTML = '<h2>Your playlists</h2><div class="tarjeta"><p>To see them here, let the app read your playlists.</p><button data-per>Allow in Spotify</button></div>'; $('[data-per]', o).onclick = () => Spotify.entrar(Spotify.id()).catch(e => avisar(e.message)); return; }
      try { const l = await Spotify.listas(); if (!o.isConnected || !l.length) return; o.innerHTML = '<h2>Your playlists</h2><div></div>'; filas(o.lastElementChild, l); } catch (e) { if (o.isConnected) o.innerHTML = `<h2>Your playlists</h2><p class="oido no">${esc(e.message)}</p>`; }
    }
    async function abre(x, b) {
      if (b) b.disabled = true; avisar('Getting the songs…');
      try {
        const [q, g, mias] = await Promise.all([Spotify.lista(x), Grupo.canciones(), Biblio.todas().catch(() => [])]); if (!aqui()) return; avisar('');
        const cerca = (l, p) => l.find(c => cl(c.t, c.a || c.ar) === cl(p.t, p.ar) && Math.abs(c.dur - p.dur) <= 3);
        q.pistas.forEach(p => { const m = cerca(mias, p); p.ya = Datos.tiempos(p.t, p.ar, p.dur) ? 'lista' : cerca(g || [], p) ? 'grupo' : m && ['directo', 'editada', 'pegada'].includes(m.fuente) ? 'mia' : ''; p.si = !p.ya; });
        que = q; lista();
      } catch (e) { if (b) b.disabled = false; if (aqui()) avisar(e.message); }
    }

    /* ---------- La lista ---------- */
    function lista() {
      vista.innerHTML = `<div class="album"><div class="cab">${que.img ? `<img src="${esc(que.img)}" alt="" width="84" height="84">` : ''}<div><h1>${esc(que.t)}</h1><p class="suave">${esc(que.de)}</p></div></div><div class="mando"></div>
        <div class="tith"><h2>${canciones(que.pistas.length)}</h2><button class="enlace" data-todo></button></div><ul class="lista pistas">${que.pistas.map((p, i) => `<li data-p="${i}"></li>`).join('')}</ul></div>`;
      $('[data-todo]').onclick = () => { const l = que.pistas.filter(p => !p.ya && !p.fin), v = !l.every(p => p.si); l.forEach(p => p.si = v); que.pistas.forEach(fila); mando(); };
      que.pistas.forEach(fila); mando(); miraEquipos();
    }
    function fila(p, i) {
      const o = $(`[data-p="${i}"]`); if (!o) return; const txt = `<span class="tit"><span><strong>${esc(p.t)}</strong><small>${esc(p.ar)}</small></span></span>`, est = p === (lee && lee.p) ? '<span class="niv leyendo">Reading</span>' : p.fin ? `<span class="niv f-${p.fin}">${FIN[p.fin]}</span>` : p.ya ? `<span class="suave">${YA[p.ya]}</span>` : '';
      o.innerHTML = p.idc ? `<a href="#cancion/${esc(p.idc)}">${txt}${est}</a>` : est || lee ? `<div class="renglon">${txt}${est || `<span class="suave">${p.si ? mmss(p.dur) : 'Skipped'}</span>`}</div>` : `<label class="sw">${txt}<input type="checkbox" role="switch" ${p.si ? 'checked' : ''}></label>`;
      const c = $('input', o); if (c) c.onchange = () => { p.si = c.checked; mando(); }; const a = $('a', o); if (a) a.onclick = e => { if (lee) { e.preventDefault(); avisar('Wait until it finishes, or tap Stop first.'); } };
    }
    async function miraEquipos() { equipos = null; malEq = ''; mando(); try { equipos = (await Spotify.equipos()).filter(d => /computer/i.test(d.type)); } catch (e) { malEq = e.message; equipos = []; } if (aqui() && !lee) mando(); }
    function mando() {
      const o = $('.mando'); if (!o || lee) return; const l = elegidas(), hechas = que.pistas.filter(p => ['subida', 'guardada', 'rara'].includes(p.fin)).length, faltan = que.pistas.filter(p => p.fin === 'corta').length, t = $('[data-todo]'), libres = que.pistas.filter(p => !p.ya && !p.fin);
      t.hidden = !libres.length; t.textContent = libres.every(p => p.si) ? 'Select none' : 'Select all';
      const pc = !equipos ? 'Looking for Spotify on this computer…' : equipos.length > 1 ? `Spotify is open on several computers. Choose this one: <select data-cual aria-label="This computer">${equipos.map((d, i) => `<option value="${i}" ${i === compu ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select>` : equipos.length ? `Spotify is open on <strong>${esc(equipos[0].name)}</strong>.` : `${esc(malEq || 'Open Spotify on this computer and play anything for a second.')} <button class="enlace" data-mira>Look again</button>`;
      o.innerHTML = `<div class="tarjeta">${hechas || faltan ? `<h2>${hechas ? canciones(hechas) + ' read' : 'No songs read yet'}</h2>${faltan ? `<p>${canciones(faltan)} didn’t finish, so nothing was saved from ${faltan === 1 ? 'it. Start reads it' : 'them. Start reads them'} again from the beginning.</p>` : ''}` : ''}
        ${l.length ? `<ol><li>${pc}</li><li>Tap Start, choose the <strong>Spotify window</strong> and turn on <strong>its audio</strong>.</li><li>Leave this page open and don’t play anything else.</li></ol><button class="primario" data-ya ${equipos && equipos.length ? '' : 'disabled'}>Start: ${canciones(l.length)}, about ${cuanto(l.reduce((a, p) => a + p.dur + 2, 0))}</button><p class="suave">Only the sound is read. Nothing is recorded, and the picture isn’t used.</p>${Grupo.dentro() ? '' : '<p class="suave">They’ll be saved only on this computer. To share them, <a href="#ajustes">enter your group code</a> first.</p>'}` : libres.length ? '<p>Choose the songs you want to read.</p>' : `<p>${hechas ? 'Tap a song to play it.' : 'All these songs already have chords.'}</p>`}
        <div class="fila"><button data-cambia>Choose another</button></div></div>`;
      const b = (s, f) => { const x = $(s, o); if (x) x.onclick = f; }; b('[data-mira]', miraEquipos); b('[data-cambia]', () => { que = null; elige(); scrollTo(0, 0); }); b('[data-ya]', empieza);
      const s = $('[data-cual]', o); if (s) s.onchange = () => compu = +s.value;
    }

    /* ---------- Leer ---------- */
    async function empieza() {
      if (lee) return; const eq = equipos[compu] || equipos[0], l = elegidas(), y = lee = { p: null, para: null }; $('[data-ya]').disabled = true;
      const f = await App.oidoPC.pide(); if (f && vivo) l.forEach(p => p.fin = ''); if (!f || !vivo) { if (f) f.getTracks().forEach(t => t.stop()); lee = null; if (vivo) mando(); return; }
      let act = null, luz = null, latido = performance.now(); const pideLuz = () => { if (!document.hidden && navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { if (lee === y) luz = w; else w.release(); }, () => { }); };
      const sale = e => { e.preventDefault(); e.returnValue = ''; };
      y.para = m => { if (y.fin) return; y.fin = m || 'Stopped.'; if (act) act.acaba(''); };
      const oido = App.oidoPC.escucha(f, e => { latido = performance.now(); if (act) act.bloque(e); });
      f.getTracks().forEach(t => t.onended = () => y.para('The sound is no longer being shared.'));
      const vigia = setInterval(() => { if (oido.x.state !== 'running') oido.x.resume().catch(() => { }); if (performance.now() - latido > 15000 && f.getAudioTracks()[0].readyState !== 'live') y.para('The sound is no longer being shared.'); if (act) act.pinta(); }, 1000);
      document.addEventListener('visibilitychange', pideLuz); pideLuz(); addEventListener('beforeunload', sale);
      $('.mando').innerHTML = `<div class="tarjeta marcha"><p class="suave" data-van></p><h2 data-tit></h2><progress max="1" value="0" aria-hidden="true"></progress><p class="nota" data-dice aria-live="polite"></p><button data-fin>Stop</button></div>`; $('[data-fin]').onclick = () => y.para('Stopped.'); $('[data-todo]').hidden = true; scrollTo(0, 0);
      for (let i = 0; i < l.length && !y.fin; i++) {
        const p = l[i]; y.p = p; que.pistas.forEach(fila); let r = '';
        const resta = l.slice(i + 1).reduce((a, q) => a + q.dur + 2, 0);
        for (let v = 0; v < 2 && !y.fin && r !== 'bien'; v++) r = await una(p, `Song ${i + 1} of ${l.length}`, resta); // si algo la cortó, una segunda vuelta
        if (r === 'bien') { const d = p.datos; delete p.datos; cola = cola.then(() => guarda(p, d)).catch(e => { console.error(e); p.fin = 'corta'; }).then(() => vivo && fila(p, que.pistas.indexOf(p))); } else p.fin = 'corta';
      }
      const queda = l.filter(p => !p.fin && p !== y.p).length; clearInterval(vigia); oido.cierra(); removeEventListener('beforeunload', sale); document.removeEventListener('visibilitychange', pideLuz); if (luz) luz.release().catch(() => { });
      const salio = !vivo; if (!salio) $('[data-dice]').textContent = 'Saving the last song…'; await cola; lee = null; if (salio) return avisar(y.p && y.p.fin === 'corta' ? `“${y.p.t}” didn’t finish, so it wasn’t saved.` : 'Reading stopped.'); que.pistas.forEach(fila); mando(); miraEquipos(); avisar(y.fin ? y.fin + (queda ? ' Tap Start to go on with the rest.' : '') : l.some(p => p.fin === 'corta') ? 'Finished, but some songs weren’t complete.' : 'Finished. All the songs were read.');

      /* Una canción: junta el sonido de principio a fin y dice si quedó completa. */
      function una(p, cual, resta) {
        return new Promise(ok => {
          const t0 = performance.now(), cu = [], en = [], est = []; let ini = 0, mudo = 0, fuera = 0, ult = 0, malas = 0, hecho = false, dicho = ''; const med = l => [...l].sort((a, b) => a - b)[l.length >> 1];
          const au = Spotify.reloj(p.uri, p.dur, () => { }, () => { }, { t: p.t, ar: p.ar }), dice = t => { const o = vivo && $('[data-dice]'); if (o && dicho !== t) o.textContent = dicho = t; };
          const pos = () => est.length ? ini + cu.length * oido.salto : 0;
          const acaba = r => { if (hecho) return; hecho = true; act = null; if (r !== 'bien' || y.fin || p === l[l.length - 1]) au.pause(); au.cerrar(); ok(r); };
          act = { acaba, pinta() { if (!vivo) return; $('[data-van]').textContent = `${cual}, about ${cuanto(resta + p.dur - pos())} left`; $('[data-tit]').textContent = p.t; $('.marcha progress').value = Math.min(1, pos() / p.dur); },
            bloque({ tarde }) {
              if (!suena) return; const ahora = performance.now(), n = cu.length, q = oido.fuerza(); cu.push(oido.picos()); en.push(q);
              if (ahora - ult > (au.mia ? 3000 : 900) && (document.hidden || !au.mia)) { ult = ahora; au.mira(); } // con la pestaña detrás de otra, el reloj no mira solo
              if (au.mia && !au.paused) { fuera = 0; est.push(au.currentTime - tarde - 2048 / oido.sr - n * oido.salto); ini = med(est.length > 400 ? est.slice(-400) : est); malas = est.length > 20 && Math.abs(med(est.slice(-9)) - ini) > 1 ? malas + 1 : 0; if (malas > 8) { if (n * oido.salto > 12) return acaba('salto'); est.splice(0, est.length - 9); malas = 0; } dice('Don’t play anything else.'); }
              else if (!fuera) fuera = ahora;
              if (est.length && pos() > p.dur - 0.4) return fin();
              if (fuera && ahora - fuera > (est.length ? 5000 : 12000)) { if (est.length && pos() > p.dur - 8) return fin(); return y.para(est.length ? 'Spotify was paused or changed songs.' : 'Spotify didn’t start the song.'); }
              if (q < 2e-5) { if (++mudo > 200) return y.para('No sound is arriving. Check that Spotify is playing on this computer and that you shared its window with audio.'); if (mudo > 60) dice('No sound yet…'); } else mudo = 0;
            } };
          let suena = false; const fin = () => { const oye = new Set(); cu.forEach((c, k) => { const s = Math.floor(ini + k * oido.salto); if (c.length && s >= 0 && s < p.dur) oye.add(s); }); if (oye.size < p.dur * 0.8 || ini > 4) return acaba('falta'); p.datos = { cu, en, ini, salto: oido.salto }; acaba('bien'); };
          act.pinta(); dice('Starting the song…');
          au.play(eq).then(() => { suena = true; }, () => new Promise(r => setTimeout(r, 3000)).then(() => hecho ? 0 : au.play(eq).then(() => { suena = true; }))).catch(e => y.para(e.message));
        });
      }
    }
    /* Acordes, letra, copia en este aparato y envío al grupo. */
    async function guarda(p, { cu, en, ini, salto }) {
      const s = Datos.conocida(p.t, p.ar), solo = s ? { x: s.x, capo: s.capo } : null, sue = solo ? H.lista(solo.x).map(n => M.transponer(n, solo.capo)) : null;
      const segs = H.mezclar(null, M.analizar(cu, en, salto, sue).segs.map(z => ({ n: z.n, i: Math.max(0, z.i + ini), f: Math.min(p.dur, z.f + ini) })), 0, p.dur), pares = App.pares(segs, p.dur, 0);
      if (!pares || !segs.some(z => z.n !== 'N')) { p.fin = 'corta'; return; }
      const mala = H.sospechosa(pares, p.dur), capo = solo ? solo.capo : 0, todas = await Biblio.todas(); let c = todas.find(x => x.uri === p.uri) || todas.find(x => x.lineas && cl(x.t, x.ar) === cl(p.t, p.ar) && Math.abs(x.dur - p.dur) <= 3);
      const suya = c && (c.tocada || ['editada', 'pegada'].includes(c.fuente)); // lo corregido a mano no se pisa
      if (!c) { c = { id: 'u' + Date.now(), t: p.t, ar: p.ar, uri: p.uri, web: p.web, img: p.img, dur: p.dur, ver: 'original' }; let l = null; try { l = await Letras.de(p); } catch (e) { await new Promise(r => setTimeout(r, 12000)); l = await Letras.de(p).catch(() => null); } App.ponLetra(c, l); }
      if (!suya) Object.assign(c, { fecha: Date.now(), solo, oidos: segs, lineas: H.colocar(segs, c.lineas || [], p.dur), det: 2, desfase: 0, oidoCon: solo ? solo.x + '/' + solo.capo : '', capoManual: null, capoHoja: capo, fuente: 'directo', tocada: false, limpia: 1, ver: 'original' });
      p.fin = mala ? 'rara' : 'guardada'; p.idc = c.id;
      if (!suya) await Biblio.guardar(c);
      if (mala || !Grupo.dentro()) return;
      for (let v = 0; v < 2; v++) try { const id = await Grupo.manda({ t: p.t, a: p.ar, dur: p.dur, tipo: 'directo', segs: pares, capo }); if (!suya) { c.dadoS = JSON.stringify(pares); c.grupoV = id; await Biblio.guardar(c); } p.fin = 'subida'; return; } catch (e) { if (e.estado) return; await new Promise(r => setTimeout(r, 5000)); }
    }

    if (que) lista(); else elige();
    return () => { vivo = false; if (lee && lee.para) lee.para('Stopped.'); };
  };
})();
