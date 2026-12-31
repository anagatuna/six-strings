/* Buscador, hoja con letra y acordes sincronizados, versiones, capo y conexión con Spotify. */
(function () {
  'use strict';
  const { P, Biblio, esc, $, $$, diagrama, opciones, guardar, nom, datos, mmss, TODOS } = App, H = Hojas, M = Motor, S = Sonido, vista = document.getElementById('vista');
  const avisar = window.avisar, VER = { original: 'Original', facil: 'Simplify: easy', principiante: 'Simplify: beginner' }, POR = { original: 'Every chord as written.', facil: 'Simpler shapes, same changes.', principiante: 'Simpler shapes and fewer changes.' };
  const errorEn = (o, e) => { console.error(e); o.innerHTML = `<p class="oido no">${esc(e.message || 'Something went wrong. Try again.')}</p>`; };
  const aqui = h => location.hash === h;

  /* ---------- Buscar ---------- */
  const caja = q => `<form class="buscador" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg><input type="search" name="q" value="${esc(q || '')}" placeholder="Song or artist" aria-label="Search a song" autocomplete="off" enterkeyhint="search"><button class="primario">Search</button></form>`;
  const ponCaja = () => $('.buscador').onsubmit = e => { e.preventDefault(); const q = e.target.q.value.trim(); if (q) location.hash = '#buscar/' + encodeURIComponent(q); };
  let hallados = [];
  const fila = (r, i) => `<li><button class="pista" data-r="${i}">${r.img ? `<img src="${esc(r.img)}" alt="" width="52" height="52">` : '<span class="sinimg" aria-hidden="true"></span>'}<span><strong>${esc(r.t)}</strong><small>${esc(r.ar)}</small></span><span class="suave ${Datos.conocida(r.t, r.ar) ? 'lista-ya' : ''}">${Datos.conocida(r.t, r.ar) ? 'Chords ready' : r.dur ? mmss(r.dur) : ''}</span></button></li>`;
  P.buscar = async function (q) {
    q = q || ''; const h = location.hash; Mastil.poner({}); vista.innerHTML = `<h1>Songs</h1>${caja(q)}<div class="res" aria-live="polite"><p>Searching…</p></div>`; ponCaja(); const o = $('.res');
    try {
      hallados = Spotify.conectado() ? await Spotify.buscar(q).catch(e => { avisar(e.message); return Letras.buscar(q); }) : await Letras.buscar(q); if (!aqui(h)) return;
      o.innerHTML = hallados.length ? `<ul class="lista">${hallados.map(fila).join('')}</ul>` : '<p>No songs found. Check the spelling, or write the song yourself from Songs.</p>'; engancha(o);
    } catch (e) { if (aqui(h)) errorEn(o, e); }
  };
  const engancha = o => $$('[data-r]', o).forEach(b => b.onclick = () => { b.disabled = true; abrirPista(hallados[+b.dataset.r]).catch(e => { b.disabled = false; avisar(e.message); }); });
  /* Abre la canción guardada o la crea con su letra. */
  async function abrirPista(p) {
    const cl = x => (x || '').toLowerCase().trim(), ya = (await Biblio.todas()).find(c => (p.uri && c.uri === p.uri) || (c.lineas && cl(c.t) === cl(p.t) && cl(c.ar) === cl(p.ar)));
    if (ya) { if (p.uri && !ya.uri) { Object.assign(ya, { uri: p.uri, web: p.web, img: p.img, dur: p.dur }); await Biblio.guardar(ya); } location.hash = '#cancion/' + ya.id; return; }
    let l = p.lrc || p.plana ? p : null; if (!l) { avisar('Getting the lyrics…'); l = await Letras.de(p); }
    const c = { id: 'u' + Date.now(), t: p.t, ar: p.ar, uri: p.uri, web: p.web, img: p.img, dur: p.dur || (l && l.dur) || 200, ver: 'original', fecha: Date.now() }; ponLetra(c, l);
    await Biblio.guardar(c); if (!l) avisar('No lyrics found for this song. You can still add chords.'); else avisar(''); location.hash = '#cancion/' + c.id;
  }
  function ponLetra(c, l) { c.lineas = []; c.aprox = false; if (!l) return; const s = H.leerLRC(l.lrc); if (s.length) c.lineas = s; else { c.lineas = H.leerPlana(l.plana, c.dur); c.aprox = true; } c.lineas = [...c.lineas]; }
  App.buscarLetra = async function (c) {
    const m = /^(.*?)\s+-\s+(.*)$/.exec(c.t); const p = m ? { ar: m[1], t: m[2], dur: c.dur } : { t: c.t, ar: c.ar || '', dur: c.dur };
    try { const l = await Letras.de(p); if (!l) return avisar('No lyrics found. Rename the song as “Artist - Title” and try again.'); ponLetra(c, l); c.t = l.t; c.ar = l.ar; c.ver = 'original'; c.lineas = H.colocar(c.segs, c.lineas, c.dur); await Biblio.guardar(c); dispatchEvent(new Event('hashchange')); } catch (e) { avisar(e.message); }
  };

  /* ---------- Inicio y lista ---------- */
  const tarjeta = `<div class="sonando" aria-live="polite" hidden></div>`;
  function vigilar() {
    const o = $('.sonando'); if (!o || !Spotify.conectado()) return () => { }; let ult = null, vivo = true, id = 0;
    const v = async () => { if (!o.isConnected) return clearInterval(id); if (document.hidden) return; try { const q = await Spotify.ahora(); if (!vivo || !o.isConnected) return; const p = q && q.pista; if (!p) { o.hidden = true; ult = null; return; } if (ult === p.uri) return; ult = p.uri; o.hidden = false; o.innerHTML = `${p.img ? `<img src="${esc(p.img)}" alt="" width="64" height="64">` : ''}<div><small>Playing on Spotify</small><strong>${esc(p.t)}</strong><small>${esc(p.ar)}</small></div><button class="primario">Play along</button>`; $('button', o).onclick = e => { e.target.disabled = true; abrirPista(p).catch(x => { e.target.disabled = false; avisar(x.message); }); }; } catch (e) { if (vivo && ult !== 'x') { ult = 'x'; o.hidden = false; o.innerHTML = `<div>${esc(e.message)}</div>`; } } };
    id = setInterval(v, 5000); v(); return () => { vivo = false; clearInterval(id); };
  }
  const filaCancion = c => `<li><a href="#cancion/${esc(c.id)}"><span class="tit">${c.img ? `<img src="${esc(c.img)}" alt="" width="48" height="48">` : ''}<span><strong>${esc(c.t)}</strong><small>${esc(c.ar || '')}</small></span></span></a>`;
  const hoyAntes = P.hoy;
  P.hoy = function () {
    hoyAntes(); const o = $('.portada'); if (!o) return; const h = location.hash;
    o.innerHTML = `${caja()}${tarjeta}${Spotify.conectado() ? '' : '<p class="pienota"><a href="#ajustes">Connect Spotify</a> to follow whatever you’re listening to.</p>'}<div class="recientes"></div>`; ponCaja();
    Biblio.todas().then(l => { if (!aqui(h) || !$('.recientes')) return; l = l.sort((a, b) => b.fecha - a.fecha).slice(0, 3); if (l.length) $('.recientes').innerHTML = `<h2>Keep playing</h2><ul class="lista">${l.map(c => filaCancion(c) + '</li>').join('')}</ul>`; }).catch(() => { });
    return vigilar();
  };
  const cancionesAntes = P.canciones;
  P.canciones = async function () { await cancionesAntes(); const o = $('.portada'); if (!o || !aqui('#canciones')) return; o.innerHTML = caja() + tarjeta; ponCaja(); amigos(); return vigilar(); };
  /* Abre una canción compartida: con Spotify, la grabación que más se parece en duración. */
  App.abreCompartida = async c => {
    avisar('Opening the song…'); const cl = x => (x || '').toLowerCase(); let p = { t: c.t, ar: c.a, dur: c.dur };
    if (Spotify.conectado()) { const r = (await Spotify.buscar(c.t + ' ' + c.a).catch(() => [])).filter(x => cl(x.t) === cl(c.t) && Math.abs(x.dur - c.dur) <= 8).sort((x, y) => Math.abs(x.dur - c.dur) - Math.abs(y.dur - c.dur))[0]; if (r) p = r; } await abrirPista(p);
  };
  /* Lo que han leído los demás y aún no está en este aparato. */
  async function amigos() {
    const o = $('.amigos'), cl = App.Listas.clave; if (!o) return;
    const pinta = async l => {
      const mias = new Set((await Biblio.todas().catch(() => [])).map(c => cl(c.t, c.ar || ''))); if (!o.isConnected) return; l = l.filter(c => !mias.has(cl(c.t, c.a))); const mas = l.length > 5;
      o.innerHTML = l.length ? `<div class="tith"><h2>Shared songs</h2>${mas ? `<button class="enlace" aria-expanded="false">Show all ${l.length}</button>` : ''}</div><ul class="lista${mas ? ' corta' : ''}">${l.map(c => `<li><button class="pista" data-abre data-t="${esc(c.t)}" data-ar="${esc(c.a)}" data-d="${c.dur}"><span><strong>${esc(c.t)}</strong><small>${esc(c.a)}</small></span><span class="suave${c.revisada ? ' lista-ya' : ''}">${c.revisada ? 'Checked' : c.grupo ? 'Your group' : mmss(c.dur)}</span></button>${App.Listas.boton(c.t, c.a, c.dur)}</li>`).join('')}</ul>` : '';
      const b = $('.enlace', o); if (b) b.onclick = () => { const v = $('.lista', o).classList.toggle('corta'); b.textContent = v ? `Show all ${l.length}` : 'Show less'; b.setAttribute('aria-expanded', !v); };
    };
    if (Grupo.canciones.ya) pinta(Grupo.canciones.ya); const l = await Grupo.canciones(); if (l && o.isConnected) pinta(l);
  }

  /* ---------- El sonido de la computadora ---------- */
  App.ponLetra = ponLetra;
  App.oidoPC = {
    puede: () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !S.soloUno() && !/Android|Mobile/.test(navigator.userAgent),
    /* Pide compartir el sonido. Devuelve el flujo, o null después de avisar. */
    async pide() {
      let f; S.ctx();
      try { f = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'window', frameRate: 1 }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false }, windowAudio: 'window', systemAudio: 'include', monitorTypeSurfaces: 'include' }); /* windowAudio: solo el sonido de esa ventana; donde no existe, el navegador ofrece el de todo el sistema */ } catch (e) { avisar(e.name === 'NotAllowedError' ? 'Nothing was shared, so nothing was read.' : 'This browser can’t share the computer’s sound. Use Chrome or Edge.'); return null; }
      const cerrar = () => f.getTracks().forEach(x => x.stop()); if (!f.getAudioTracks().length) { cerrar(); avisar('It was shared without sound. Try again and turn on the audio switch.'); return null; }
      try { if (!S.ctx().lector) { await S.ctx().audioWorklet.addModule('lector.js'); S.ctx().lector = true; } } catch (e) { cerrar(); avisar('The reader couldn’t start. Reload the page and try again.'); return null; }
      return f;
    },
    /* Llama a cada({ d, buf, tarde }) con cada bloque; buf son las últimas 4096 muestras y tarde, cuánto hace que sonó. */
    escucha(f, cada) {
      App.oyendo = (App.oyendo || 0) + 1; let abierto = true;
      const x = S.ctx(), src = x.createMediaStreamSource(f), lp = x.createBiquadFilter(), k = Math.max(1, Math.min(16, 2 ** Math.round(Math.log2(x.sampleRate / 11025)))) /* potencia de 2: a 96 o 192 kHz también salen 1024 muestras justas */, sp = new AudioWorkletNode(x, 'lector', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit', processorOptions: { n: 1024 * k } }), g = x.createGain(); lp.frequency.value = 3500; g.gain.value = 0; src.connect(lp); lp.connect(sp); sp.connect(g); g.connect(x.destination);
      const paso = 1024, sr = x.sampleRate / k, buf = new Float32Array(4096);
      sp.port.onmessage = ({ data: e }) => { const tarde = Math.max(0, x.currentTime - e.fin), d = e.d; buf.copyWithin(0, paso); for (let i = 0; i < paso; i++) { let s = 0; for (let j = 0; j < k; j++) s += d[i * k + j]; buf[4096 - paso + i] = s / k; } cada({ buf, tarde }); };
      return { x, sr, paso, salto: paso / sr, fuerza: () => { let q = 0; for (const v of buf) q += v * v; return Math.sqrt(q / 4096); }, picos: () => M.picos(M.espectro(buf, 0, 4096), sr / 4096), cierra() { if (abierto) { abierto = false; App.oyendo--; } sp.port.onmessage = null; src.disconnect(); lp.disconnect(); sp.disconnect(); f.getTracks().forEach(t => t.stop()); } };
    }
  };
  /* Acordes [{n, i, f}] como se comparten: [[segundo, acorde], ...]. */
  App.pares = (q, dur, desfase) => {
    const o = [], pon = (s, n) => { s = Math.round(Math.max(0, Math.min(dur, s - desfase)) * 10) / 10; while (o.length && o[o.length - 1][0] === s) o.pop(); if (!o.length || o[o.length - 1][1] !== n) o.push([s, n]); };
    q.forEach((z, k) => { if (k ? z.i - q[k - 1].f > 0.3 : z.i > 0.3) pon(k ? q[k - 1].f : 0, 'N'); pon(z.i, z.n); }); return o.length > 1 ? o : null;
  };

  /* ---------- La hoja ---------- */
  App.verHoja = function (c) {
    const conYT = !c.audio && !!YT_.usa(); let au, url, ver = c.verElegida ? c.ver : 'original', editar = false, sel = null, act = -1, linAct = -1, bucle = null, vivo = true, ts = [], vs = [], marcando = -1, pantalla = null, capta = null;
    const salvar = () => capta ? Promise.resolve() : Biblio.guardar(c).catch(() => avisar('The change wasn’t saved.'));
    c.fecha = Date.now(); salvar(); c.lineas.forEach(l => l.ac = l.ac || []); c.desfase = c.desfase || 0;
    if (!c.solo) { const s = Datos.conocida(c.t, c.ar); if (s) c.solo = { x: s.x, capo: s.capo }; }
    /* Acordes que ya trae la app, con su momento. No tocan una hoja pegada ni lo corregido a mano. */
    const lista = Datos.tiempos && Datos.tiempos(c.t, c.ar, c.dur), escrita = !c.oidos && c.lineas.some(l => l.ac.length);
    if (lista && !c.tocada && !escrita && c.trae !== lista.v) { c.oidos = lista.segs.map(q => ({ ...q })); c.lineas = H.colocar(c.oidos, c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x })), c.dur); c.det = 2; c.trae = lista.v; c.solo = { x: lista.x, capo: lista.capo }; c.oidoCon = lista.x + '/' + lista.capo; c.capoManual = null; c.capoHoja = lista.capo; salvar(); }
    /* Lo leído antes de que la app limpiara los acordes se limpia una vez. */
    if (c.fuente === 'directo' && c.oidos && !c.tocada && !c.solo && !c.limpia) { c.oidos = M.limpiar(c.oidos); c.lineas = H.colocar(c.oidos, c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x })), c.dur); c.limpia = 1; salvar(); }
    /* Restos de lecturas a medias de versiones anteriores: se quitan para poder leer la canción de nuevo. */
    if (c.fuente === 'trozo' || c.fuente === 'parcial') { c.oidos = null; c.lineas = c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x, ac: [] })); c.capoManual = null; delete c.fuente; salvar(); }
    let esp = null, sinCapo = false; /* esp: modo «Wait for me», sin Spotify; la canción avanza con lo que oye el micrófono */
    let sigue = null, deAhora = null, formas = [], pulsoR = null, tramos = []; const suenan = () => c.solo ? H.lista(c.solo.x).map(n => M.transponer(n, c.solo.capo)) : null, marca = () => c.solo ? c.solo.x + '/' + c.solo.capo : '', capoBase = () => c.solo ? c.solo.capo : 0;
    if (c.audio) { url = URL.createObjectURL(c.audio); au = new Audio(url); au.preservesPitch = true; }
    else if (conYT) au = App.reloj(c.dur); // el video se pone al final, cuando la hoja ya existe
    else if (c.uri && Spotify.conectado()) au = Spotify.reloj(c.uri, c.dur, avisar, p => { const o = $('.otra'); if (o && !p) { o.textContent = ''; delete o.dataset.u; } else if (o && o.dataset.u !== p.uri) { o.dataset.u = p.uri; o.innerHTML = `Spotify is playing ${esc(p.t)}. <button>Open it</button>`; $('button', o).onclick = () => abrirPista(p).catch(x => avisar(x.message)); } }, c);
    else au = App.reloj(c.dur);
    /* Un capo negativo es la guitarra afinada más abajo: -1 es medio tono (E♭). tono(k) es cómo suena la sexta cuerda al aire. */
    const tono = k => nom(M.NOM[(k + 52) % 12]), BAJA = ['', 'half a step', 'a whole step', 'a step and a half', 'two whole steps'];
    const ponCapo = k => { c.capoManual = k; salvar(); pintar(); };
    const capoRec = () => ts.length ? H.capo(ts, ver) : { capo: 0, formas: [], barras: [] };
    const capo = () => c.capoManual != null ? c.capoManual : !ts.length ? capoBase() : ver === 'original' ? c.capoHoja || 0 : capoRec().capo;
    let pide = null; // acorde recién tocado: se marca él aunque el salto caiga un pelo antes
    const t = () => esp ? esp.s : au.currentTime + c.desfase, ir = s => { pide = null; au.currentTime = Math.max(0, Math.min(c.dur - 0.1, s - c.desfase)); };
    vista.innerHTML = `<div class="hoja">${conYT ? '<div class="video" hidden></div>' : ''}<div class="cab">${c.img ? `<img src="${esc(c.img)}" alt="" width="84" height="84">` : ''}<div><h1>${esc(c.t)}</h1><p class="suave">${esc(c.ar || '')}${c.web ? ` <a href="${esc(c.web)}" target="_blank" rel="noopener">Open in Spotify</a>` : ''}</p></div></div>
      ${conYT ? '<div class="pone" aria-live="polite"></div>' : ''}${!c.audio && YT_.hay() && Spotify.conectado() ? `<button class="enlace cambia" data-musica>${conYT ? 'Play with Spotify' : 'Play with YouTube'}</button>` : ''}<p class="otra"></p><div class="seg modo" role="group" aria-label="How to play"><button data-modo="" aria-pressed="true">Play along</button><button data-modo="1" aria-pressed="false">Wait for me</button></div><div class="modo-n" hidden></div><div class="escucha" hidden aria-live="polite"></div>
      <div class="fila acc"><label><span class="oculto">Capo or tuning</span><select data-capo>${opciones([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0, v => v == 0 ? 'No capo' : 'Capo ' + v)}<optgroup label="Strings tuned lower">${opciones([-1, -2, -3, -4], 0, v => tono(v) + ' tuning')}</optgroup></select></label><label><span class="oculto">Difficulty</span><select data-ver>${Object.entries(VER).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><button data-ed aria-pressed="false">Edit chords</button><button data-mas>Replace chords</button><button data-bu aria-pressed="false">Loop line</button>${au.remoto ? '' : `<label><span class="oculto">Speed</span><select data-ve>${opciones(conYT ? [0.5, 0.75, 1] : [0.5, 0.6, 0.7, 0.8, 0.9, 1], 1, v => (v == 1 ? 'Speed ' : '') + Math.round(v * 100) + '%')}</select></label>`}</div>
      <div class="capo"></div><div class="grupo" aria-live="polite"></div><div class="lengs" role="tablist"><button role="tab" data-leng="formas" aria-selected="true">Chords</button><button role="tab" data-leng="ritmo" aria-selected="false">Strumming</button></div><div class="formas" role="tabpanel"></div><div class="ritmo" role="tabpanel" hidden></div><div class="saca"></div>
      <dialog class="panel" aria-label="Add chords"></dialog><div class="texto"></div>
      <details class="tiempo"><summary>Fix the timing</summary><p class="suave">If the words arrive too soon or too late, move them.</p><div class="fila"><button data-df="0.25">Earlier</button><output></output><button data-df="-0.25">Later</button><button data-marcar>Tap each line in time</button></div></details></div>
      <div class="atril"><div class="edita" hidden></div><div class="golpes-b"></div><div class="espera" hidden><p class="oido" aria-live="polite"></p><button data-micw>Turn on microphone</button></div><div class="dos-ac"><div class="estado" aria-live="polite"></div><div class="ya-ac" role="button" tabindex="0"><div class="dg"></div><b></b></div><div class="sig-ac" role="button" tabindex="0"><div class="dg2"></div><div><small>Next</small><b></b><progress max="1" value="0" aria-hidden="true"></progress><small class="luego"></small></div></div><button class="primario play" aria-label="Play"></button></div><div class="tl"><span></span><input type="range" min="0" max="${c.dur}" step="0.1" value="0" aria-label="Position"><span>${mmss(c.dur)}</span></div></div>`;
    const atril = $('.atril'), texto = $('.texto');

    const sabida = Datos.conocida(c.t, c.ar) || {}, UG = () => sabida.ug ? 'https://tabs.ultimate-guitar.com/tab/sabrina-carpenter/' + sabida.ug : 'https://www.ultimate-guitar.com/search.php?search_type=title&value=' + encodeURIComponent(`${c.t} ${c.ar || ''}`.trim()); let abriendo = false, nivel = 0, oye = true, puesto = '';
    /* Abajo siempre se ve si la app está escuchando o qué falta para que lo haga. */
    function pintaEstado() {
      const o = $('.estado'), k = ts.length ? '' : capta ? (oye ? 'oye' : 'nada') : abriendo ? 'abre' : 'falta'; if (!o) return;
      if (capta) o.style.setProperty('--n', Math.min(1, Math.sqrt(nivel) * 3).toFixed(2)); if (k === puesto) return; puesto = k;
      o.innerHTML = { '': '', abre: '<strong>Choose what to share…</strong>', oye: '<strong>Reading the song</strong><small>The first chords take a few seconds</small><i></i>', nada: '<strong>No sound yet</strong><small>Check the shared sound</small><i></i>', falta: '<strong>No chords yet</strong><button data-saca>Get the chords</button>' }[k];
      const b = $('[data-saca]', o); if (b) b.onclick = leer;
    }
    /* Qué acordes lleva la canción: con eso la app solo tiene que encontrar cuándo cae cada uno. */
    const cuales = () => `<form class="cuales"><label>Chords in this song <input name="x" value="${esc(c.solo ? c.solo.x : '')}" placeholder="D Em G A" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false"></label><label>Capo <select name="k">${opciones([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], capoBase(), v => v == 0 ? 'none' : 'fret ' + v)}</select></label><button>Use these</button><div class="mini">${c.solo ? H.lista(c.solo.x).map(n => `<span><b>${esc(nom(n))}</b>${diagrama(n, 1)}</span>`).join('') : ''}</div></form>`;
    function ligaCuales() { $$('.cuales').forEach(f => f.onsubmit = e => { e.preventDefault(); const x = H.lista(f.x.value); if (f.x.value.trim() && x.length < 2) return avisar('Write at least two chords, like: D Em G A'); c.solo = x.length ? { x: x.join(' '), capo: +f.k.value } : null; let hecho = false; if (tramos.length) { c.oidos = null; hecho = releer(); } salvar(); panel.hidden = true; pintar(); avisar(hecho ? 'Done. The song now uses only those chords.' : x.length ? 'Saved. Now read the song so the app can place them.' : 'Cleared. The app will work out the chords by itself.'); }); }
    function releer() { const letra = c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x })); for (const q of tramos) { const r = M.analizar(q.cu, q.en, q.salto, suenan()).segs.map(s => ({ n: s.n, i: Math.max(0, s.i + q.ini), f: s.f + q.ini })); if (r.some(s => s.n !== 'N')) c.oidos = H.mezclar(c.oidos, r, q.ini, q.ini + q.cu.length * q.salto); } if (!c.oidos) return false; c.oidoCon = marca(); c.lineas = H.colocar(c.oidos, letra, c.dur); c.capoManual = null; c.capoHoja = capoBase(); ver = c.ver = 'original'; return true; }
    function calcular() { ts = H.tiempos(c.lineas, c.dur); vs = H.version(ts, editar ? 'original' : ver, capo()); act = linAct = -2; if (esp) { if (!vs.length) return modo(false); const k = vs.findIndex(a => a.s >= esp.s - 0.01); esp.ep = k < 0 ? vs.length - 1 : k; esp.s = vs[esp.ep].s; } }
    function pintar() {
      calcular(); { const d = au.yt ? -c.yt.d : c.desfase; $('.tiempo output').textContent = (d > 0 ? '+' : '') + d.toFixed(2) + ' s'; }
      const k = capo(), r = capoRec(), usa = ts.length ? [...new Set(vs.map(a => a.v))] : !c.solo ? [] : k === c.solo.capo ? H.lista(c.solo.x) : suenan().map(n => M.transponer(n, -k)), suele = k >= 0 && c.capoManual == null && !capta && (Datos.conocida(c.t, c.ar) || {}).af, pareceB = k === 0 && ver === 'original' && c.capoManual == null && !c.solo && !capta && ts.length > 0 && H.pareceBaja(ts); formas = usa;
      $('[data-capo]').value = k; $('[data-ver]').value = ver; $('[data-ver]').parentNode.hidden = $('[data-mas]').hidden = $('[data-bu]').hidden = !ts.length;
      $('.capo').innerHTML = usa.length ? `${k < 0 ? `<div class="tarjeta baja"><h3>${tono(k)} tuning</h3><p class="nota">Loosen all six strings ${BAJA[-k]}, then play these shapes.</p><div class="seisc" role="img" aria-label="Strings 6 to 1: ${Datos.CUERDAS.map(m => esc(nom(M.NOM[(m + k) % 12]))).join(', ')}">${Datos.CUERDAS.map((m, i) => `<span><small>${6 - i}</small>${esc(nom(M.NOM[(m + k) % 12]))}</span>`).join('')}</div><div class="apila"><a class="boton primario" href="#afinador/${k}">Tune my guitar</a><button data-est>Keep standard tuning</button></div></div>` : suele || pareceB ? `<p class="fila nota"><span>${suele ? 'Often played in' : 'This sounds like a guitar in'} <strong>${tono(suele || -1)} tuning</strong>, ${BAJA[-suele || 1]} lower.</span><button data-baja="${suele || -1}">Use it</button></p>` : ''}<p class="nota">${k < 0 ? '' : k ? `Standard tuning, capo on fret ${k} (same as ${tono(k)} tuning). Play these shapes.` : `Standard tuning (${tono(0)}), no capo.`} ${ts.length && ver !== 'original' ? POR[ver] : ''} ${ts.length && k >= 0 && r.capo !== k ? `<button class="enlace" data-rec>Easier with ${r.capo ? 'capo ' + r.capo : 'no capo'}</button>` : ''}</p>${c.oidos && !capta && (c.det !== 2 || (c.oidoCon || '') !== marca()) ? `<p class="fila nota"><span>${c.solo ? 'The app now knows which chords this song uses. Read it again to place them right.' : 'These chords were read by an older, less accurate version.'}</span><button data-otra>Read again</button></p>` : ''}` : '';
      $('.saca').innerHTML = ts.length || capta ? '' : `<div class="tarjeta empieza"><h2>Get the chords</h2><p class="suave">${c.audio ? 'The app reads them from your audio file.' : enPC() ? 'Play the song on this computer and the app reads its sound. No microphone.' : 'Your computer reads the song and the chords appear here.'}</p><button class="primario" data-toma>${c.audio ? 'Read the audio' : enPC() ? 'Read the song' : 'Read it on your computer'}</button><div class="o"><h3>Or paste a chord sheet</h3><ol><li>Open version 1 and copy the chords with the lyrics.${sabida.ug ? '' : ' In the list, pick the one without “ver 2” or “ver 3”.'}</li><li>Come back here and tap Paste chords.</li></ol><div class="apila"><a class="boton" target="_blank" rel="noopener" href="${UG()}">${sabida.ug ? 'Open version 1' : 'Find version 1'}</a><button data-porta>Paste chords</button></div></div>${c.audio || enPC() ? `<details><summary>Change which chords it uses</summary>${cuales()}</details>` : ''}</div>`;
      const tm = $('[data-toma]'); if (tm) tm.onclick = leer; const po = $('[data-porta]'); if (po) po.onclick = async () => { let x = ''; try { x = await navigator.clipboard.readText(); } catch (e) { } if (H.leerHoja(x).acordes) return pegar(x); abrirPanel(true); $('textarea', panel).focus(); avisar('Paste the chord sheet in the box.'); };
      ligaCuales(); const ot = $('[data-otra]'); if (ot) ot.onclick = leer; const q = $('[data-rec]'); if (q) q.onclick = () => ponCapo(r.capo); const es = $('[data-est]'); if (es) es.onclick = () => ponCapo(c.solo ? null : r.capo); const ba = $('[data-baja]'); if (ba) ba.onclick = () => ponCapo(+ba.dataset.baja);
      $('.formas').innerHTML = usa.length ? usa.map(n => `<button data-oir="${esc(n)}"><b>${esc(nom(n))}</b>${diagrama(n, 1)}${H.barra(n) ? '<small>Barre</small>' : ''}</button>`).join('') : '<p class="nota suave">The chord shapes will appear here.</p>'; $$('[data-oir]').forEach(b => b.onclick = () => suena(b.dataset.oir));
      const por = {}; vs.forEach((a, i) => (por[a.l] = por[a.l] || []).push({ ...a, i }));
      texto.innerHTML = c.lineas.map((l, i) => {
        const as = por[i] || [], et = a => `<b data-a="${a.i}" ${editar ? `data-j="${a.j}"` : ''}>${esc(nom(a.v))}</b>`; if (!l.x && !as.length) return '';
        if (!l.x) return `<div class="lin inst" data-l="${i}">${as.map(a => `<span class="pal">${et(a)}</span>`).join('')}</div>`;
        const ws = [...l.x.matchAll(/\S+\s*/g)]; let h = '', u = [...as].sort((a, b) => c.lineas[i].ac[a.j].p - c.lineas[i].ac[b.j].p);
        ws.forEach((w, n) => { const fin = n + 1 < ws.length ? ws[n + 1].index : l.x.length, mios = u.filter(a => { const p = l.ac[a.j].p; return p >= (n ? w.index : -1) && p < fin; }); h += `<span class="pal" ${editar ? `data-p="${w.index}" role="button" tabindex="0"` : ''}>${mios.map(et).join('')}${mios.length ? '' : '<b></b>'}<i>${esc(w[0])}</i></span>`; });
        const cola = u.filter(a => l.ac[a.j].p >= l.x.length); if (cola.length) h += `<span class="pal cola">${cola.map(et).join('')}<i> </i></span>`; return `<div class="lin" data-l="${i}">${h}</div>`;
      }).join('') || '<p>There are no lyrics for this song.</p>';
      texto.classList.toggle('editando', editar); sueltas(); $('.hoja').classList.toggle('sin', !ts.length); pintaEstado(); pintaGrupo(); if (esp) pintaModo();
    }
    function marcar() {
      const q = t(); let i = -1; while (i + 1 < vs.length && vs[i + 1].s <= q) i++; let l = -1; while (l + 1 < c.lineas.length && c.lineas[l + 1].s <= q + 0.05) l++; if (esp) { i = esp.ep; l = vs[i].l; } else if (pide != null) { if (i >= pide || !vs[pide]) pide = null; else { i = pide; l = Math.max(l, vs[i].l); } }
      if (i !== act) { act = i; $$('.ya', texto).forEach(b => b.classList.remove('ya')); const b = $(`[data-a="${i}"]`, texto); b && b.classList.add('ya'); const a = vs[i], cola = vs.slice(i + 1).filter((q, n, l) => q.v !== (n ? l[n - 1].v : a && a.v)), s = cola[0], m = a || s; sigue = s; deAhora = m; [['.ya-ac', m], ['.sig-ac', s]].forEach(([q, x]) => x ? $(q).setAttribute('aria-label', (q === '.ya-ac' ? 'Hear ' : 'Next. Hear ') + nom(x.v)) : $(q).removeAttribute('aria-label')); $('.ya-ac b').textContent = a ? nom(a.v) : '–'; $('.dg').innerHTML = m ? diagrama(m.v, 1) : ''; $('.ya-ac').classList.toggle('pronto', !a); $('.sig-ac b').textContent = s ? nom(s.v) : capta ? '…' : '–'; $('.dg2').innerHTML = s ? diagrama(s.v, 1) : ''; const lu = cola.slice(1, 4).map(q => nom(q.v)); $('.luego').textContent = lu.length ? 'then ' + lu.join('  ') : !s && capta ? 'Learning the song. Next time you’ll see what’s coming.' : ''; Mastil.poner(m ? { acorde: m.v } : {}); }
      const s = sigue; let d = i; while (d > 0 && vs[d - 1].v === vs[i].v) d--; const ini = vs[d] ? vs[d].s : 0; $('.sig-ac progress').value = s ? Math.max(0, Math.min(1, (q - ini) / Math.max(0.1, s.s - ini))) : 0;
      if (!ts.length) pintaEstado();
      if (l !== linAct) { linAct = l; $$('.lin.va', texto).forEach(x => x.classList.remove('va')); const e = $(`[data-l="${l}"]`, texto); if (e) { e.classList.add('va'); if ((!au.paused || esp) && !editar) { const r = e.getBoundingClientRect(); const v = $('.video:not([hidden])'); scrollBy({ top: r.top - innerHeight * (v && getComputedStyle(v).position === 'fixed' ? 0.2 : 0.33), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } } }
    }
    const barra = $('.tl input'), play = $('.play'); let moviendo = false;
    const tic = () => {
      if (!vivo) return; const q = au.currentTime; if (bucle && !au.paused && (q + c.desfase >= bucle[1] || q + c.desfase < bucle[0] - 2) && !(bucle.salto > performance.now())) { bucle.salto = performance.now() + 1500; ir(bucle[0] - 0.4); }
      if (!au.remoto && q >= c.dur && !au.paused) au.pause(); if (au.yt && !au.paused && (panel.open || esp)) au.pause(); marcar(); const qv = esp ? esp.s : q, est = esp ? 'e' : String(au.paused); if (esp) vigilaMic(); if (!moviendo) barra.value = qv; $('.tl span').textContent = mmss(qv); if (play.dataset.p !== est) { play.dataset.p = est; play.setAttribute('aria-label', esp ? 'Skip this chord' : au.paused ? 'Play' : 'Pause'); play.innerHTML = `<svg viewBox="0 0 24 24"><path d="${esp ? 'M5 4l11 8-11 8zM17 4h3v16h-3z' : au.paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'}"/></svg>`; bloquea(!!esp || !au.paused); $('.hoja').classList.toggle('suena', !!esp || !au.paused); if (!au.paused) { callaR(); } } setTimeout(tic, 60);
    };
    const bloquea = async si => { try { if (si && navigator.wakeLock && !pantalla) { pantalla = 1; pantalla = await navigator.wakeLock.request('screen'); pantalla.onrelease = () => pantalla = null; } else if (!si && pantalla && pantalla.release) { pantalla.release(); pantalla = null; } } catch (e) { pantalla = null; } };
    /* Un acorde solo: la canción se pausa para que se oiga limpio. */
    const suena = n => { if (!n || capta || abriendo) return; callaR(); if (!au.paused) au.pause(); if (esp) { esp.mudo = performance.now() + 2800; esp.g = 0; } S.rasguear(n, 0, false, capoT()); };
    [['.ya-ac', () => deAhora], ['.sig-ac', () => sigue]].forEach(([q, x]) => { const b = $(q); b.onclick = () => x() && suena(x().v); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } }; });
    play.onclick = () => { if (esp) return avanza(false); if (au.paused) { callaR(); if ((au.remoto || au.yt) && !capta && !abriendo) S.soltar(); if (au.currentTime >= c.dur - 0.5) au.currentTime = 0; Promise.resolve(au.play()).catch(() => au.remoto || avisar('The browser couldn’t play this audio.')); } else au.pause(); };
    barra.oninput = () => { moviendo = true; pide = null; if (!esp && !au.remoto && !au.yt) au.currentTime = +barra.value; }; barra.onchange = () => { moviendo = false; if (esp) { const k = vs.findIndex(a => a.s >= +barra.value - 0.5); return irA(k < 0 ? vs.length - 1 : k); } au.currentTime = +barra.value; };
    $('[data-capo]').onchange = e => ponCapo(+e.target.value);
    $('[data-ver]').onchange = e => { ver = c.ver = e.target.value; c.verElegida = true; c.capoManual = null; if (editar) alternar(); salvar(); pintar(); };
    /* Wait for me: cada acorde espera a que se toque. No usa Spotify, así que el capo es opcional. */
    const capoT = () => esp && sinCapo ? 0 : capo(), aviE = $('.espera .oido'), bMicW = $('[data-micw]');
    const diceE = (x, k) => { const cl = 'oido' + (k ? ' ' + k : ''); if (aviE.textContent !== x) aviE.textContent = x; if (aviE.className !== cl) aviE.className = cl; };
    const irA = k => { esp.ep = k; esp.s = vs[k].s; esp.ant = null; esp.g = 0; esp.desde = performance.now(); diceE(Mic.activo ? 'Play ' + nom(vs[k].v) : 'Turn on the microphone so the app can hear you.'); marcar(); };
    function modo(si) {
      if (!!esp === si) return; if (si && (!vs.length || capta || abriendo)) return; if (bucle) $('[data-bu]').click(); if (si && editar) alternar();
      if (si) { callaR(); const q = t(); let k = vs.findIndex(a => a.f > q); if (!au.paused) au.pause(); esp = { cambios: {}, mudo: 0, corte: 0 }; irA(k < 0 ? 0 : k); if (!Mic.activo) Mic.encender().then(() => esp && miraMic()); }
      else { const s = esp.s; esp = null; if (Mic.activo) Mic.apagar(); S.soltar(); if (vs.length) ir(s); }
      $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', !!b.dataset.modo === si)); $('.hoja').classList.toggle('esperando', si); if (au.yt) $('.video').hidden = si; /* aquí se escucha la guitarra: el video no hace falta */ $('.espera').hidden = !si; pintaModo(); miraMic(); act = linAct = -2;
    }
    function pintaModo() {
      const o = $('.modo-n'); o.hidden = !esp; if (!esp) return;
      o.innerHTML = `<p class="nota">Strum the blue chord. The song moves on when it hears you, so take your time. No music needed.</p>${capo() ? `<label><input type="checkbox" role="switch" data-sinc ${sinCapo ? 'checked' : ''}>${capo() < 0 ? 'My guitar is in standard tuning' : 'I’m playing without a capo'}</label>` : ''}`;
      const k = $('[data-sinc]', o); if (k) k.onchange = () => { sinCapo = k.checked; esp.g = 0; };
    }
    function miraMic() { if (!esp) return; const bien = Mic.activo && !esp.roto; bMicW.hidden = bien; if (!bien) diceE(esp.roto ? 'The microphone was cut off.' : 'Turn on the microphone so the app can hear you.'); else if (/icrophone/.test(aviE.textContent)) diceE('Play ' + nom(vs[esp.ep].v)); }
    /* Si otra app o una llamada corta el micrófono, se dice en vez de quedarse esperando. */
    function vigilaMic() { const a = performance.now(), mal = Mic.activo && Mic.cortado(); if (!mal) { esp.corte = 0; if (esp.roto) { esp.roto = false; miraMic(); } } else if (!esp.corte) esp.corte = a; else if (a - esp.corte > 2500 && !esp.roto) { esp.roto = true; miraMic(); } }
    bMicW.onclick = async () => { if (Mic.activo) Mic.apagar(); await Mic.encender(); if (esp) { esp.corte = 0; esp.roto = false; miraMic(); } };
    function avanza(bien) {
      const v = vs[esp.ep].v, a = performance.now(); if (bien && esp.ant && esp.ant !== v) { const k = esp.ant + '>' + v, d = Math.min(20, (a - esp.desde) / 1000); (esp.cambios[k] = esp.cambios[k] || []).push(d); }
      let k = esp.ep + 1; if (bucle) { if (k >= vs.length || vs[k].l !== bucle.l) k = vs.findIndex(x => x.l === bucle.l); } else while (k < vs.length && vs[k].v === v) k++;
      if (k >= vs.length) return finE(); irA(k); esp.ant = bien ? v : null; if (bien) diceE('Good. Now ' + nom(vs[k].v), 'si');
    }
    function finE() {
      const l = Object.entries(esp.cambios).map(([k, d]) => [k.split('>'), d.reduce((a, b) => a + b, 0) / d.length]).sort((a, b) => b[1] - a[1]).slice(0, 3); esp.g = 0;
      panel.innerHTML = `<div class="cabp"><h2>Song complete</h2><button class="enlace" data-cierra>Done</button></div><section>${l.length ? `<h3>Your slowest changes</h3><ul class="lista">${l.map(([[a, b], d]) => `<li><a href="#practica/cambio" data-par="${esc(a)} ${esc(b)}"><strong>${esc(nom(a))} to ${esc(nom(b))}</strong><span class="suave">${d.toFixed(1)} s</span></a></li>`).join('')}</ul><p class="suave">Tap one to practice it for a minute.</p>` : '<p>You reached the end.</p>'}<button class="primario" data-rep>Play it again</button></section>`;
      $('[data-cierra]', panel).onclick = () => panel.close(); $$('[data-par]', panel).forEach(x => x.onclick = () => { App.par = x.dataset.par.split(' '); panel.close(); }); $('[data-rep]', panel).onclick = () => { panel.close(); if (esp) { esp.cambios = {}; irA(0); } }; panel.hidden = false;
    }
    /* Al principio exige que sea claramente ese acorde; si se deja sonar, perdona una cuerda apagada o la séptima. */
    const suenaBien = (cr, n, largo) => { if (M.coincide(cr, n).ok) return true; if (!largo) return false; const p = M.parse(n), b = M.mejor(cr).s; return [p.t, /^(m|m7|dim)$/.test(p.t) ? 'm' : ''].some(x => { const s = M.punt(cr, p.r, x); return s > 0.74 && s >= b - 0.03; }); };
    /* El último acorde, si cae solo al renglón de abajo, no necesita el hueco de una palabra. */
    function sueltas() { const l = $$('.cola', texto); l.forEach(x => x.classList.remove('sola')); l.map(x => x.previousElementSibling && x.getBoundingClientRect().bottom > x.previousElementSibling.getBoundingClientRect().bottom + 2).forEach((s, i) => l[i].classList.toggle('sola', !!s)); }
    let anchoT = 0; const mideT = new ResizeObserver(() => { if (texto.clientWidth !== anchoT) { anchoT = texto.clientWidth; sueltas(); } }); mideT.observe(texto);
    const offE = Mic.escuchar(e => {
      if (!esp || !panel.hidden || e.ahora < esp.mudo) return; if (e.golpe && !esp.g) { esp.g = e.ahora; esp.si = 0; }
      /* Si el acorde anterior sigue sonando, el golpe nuevo casi no se nota: ahí basta con que ya suene el que toca. */
      const v = vs[esp.ep].v, liga = !esp.g && esp.ant && esp.ant !== v; if (!esp.g && !liga) return;
      const d = e.ahora - (esp.g || esp.desde); if (d < 200) return; if (e.nivel < 0.003) { esp.g = esp.si = 0; return; }
      const cr = Mic.croma(); if (suenaBien(cr, M.transponer(v, capoT()), !liga && d > 900)) { if (++esp.si >= (liga ? 6 : 3)) avanza(true); return; } esp.si = 0;
      if (!liga && d > 700) { const b = M.mejor(cr); diceE(b.s > 0.72 ? `I hear ${nom(M.transponer(b.n, -capoT()))}. Go for ${nom(v)}` : `Not clear yet. Go for ${nom(v)}`, 'no'); }
    });
    $$('[data-modo]').forEach(b => b.onclick = () => modo(!!b.dataset.modo)); document.addEventListener('mic', miraMic);

    /* Ritmo: el patrón se ve, se oye y se cambia de velocidad sin salir de la canción. */
    const ritmo = $('.ritmo'), bpm = () => c.bpm || (c.ritmoG && c.ritmoG.bpm) || (sabida.ritmo && sabida.ritmo.bpm) || sabida.bpm || 90; let toques = [];
    const callaR = () => { if (!pulsoR) return; pulsoR.parar(); pulsoR = null; $$('.golpe8 .ya').forEach(x => x.classList.remove('ya')); botonR(false); };
    const botonR = si => $$('[data-sr]').forEach(b => { b.innerHTML = ICO[+si]; b.setAttribute('aria-label', si ? 'Stop the strumming' : 'Hear the strumming'); });
    const flechas = p => `<div class="golpe8">${[...p.p].map((q, i) => `<div class="${q === '-' ? 'no' : ''}" aria-label="${q === 'A' ? 'down' : q === 'U' ? 'up' : 'don’t play'}"><svg viewBox="0 0 24 24">${q === '-' ? '' : `<path d="${q === 'A' ? 'M12 4v16M6 14l6 6 6-6' : 'M12 20V4M6 10l6-6 6 6'}"/>`}</svg><span>${i % 2 ? '&' : i / 2 + 1}</span></div>`).join('')}</div>`;
    const delG = () => { const p = c.ritmoG && c.ritmoG.p, q = Datos.PATRONES.find(x => x.p === p); return p ? [{ id: 'grupo', n: c.ritmoG.todos ? 'Suggested' : c.ritmoG.de ? c.ritmoG.de + '’s pattern' : 'From your group', p, nota: q ? q.nota : c.ritmoG.todos ? 'An easy way to strum along.' : 'Shared with your group.' }] : []; }, patrones = () => [...delG(), ...(sabida.ritmo ? [{ id: 'cancion', n: sabida.ritmo.sug ? 'Suggested' : c.t, ...sabida.ritmo }] : []), ...Datos.PATRONES], patron = () => { const l = patrones(); return l.find(x => x.id === c.patron) || l[0]; };
    function tocaR() {
      if (pulsoR) return callaR(); if (capta || abriendo) return; if (!au.paused) au.pause(); const p = patron(); botonR(true);
      pulsoR = S.pulso(bpm(), 2, (k, t) => { const i = k % 8, q = p.p[i], n = deAhora ? deAhora.v : formas[0] || 'Em'; if (i % 2 === 0) S.clic(t, i === 0); if (q !== '-') S.rasguear(n, t, q === 'U', capo()); }, k => $$('.golpe8').forEach(g => [...g.children].forEach((d, i) => d.classList.toggle('ya', i === k % 8))));
    }
    function pintaGolpes() { const o = $('.golpes-b'); o.innerHTML = flechas(patron()) + `<button class="redondo" data-sr aria-label="Hear the strumming">${ICO[0]}</button>`; $('[data-sr]', o).onclick = tocaR; }
    const ICO = ['M7 4l13 8-13 8z', 'M6 6h12v12H6z'].map(d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`);
    function pintaRitmo() {
      callaR(); const p = patron(); pintaGolpes();
      ritmo.innerHTML = `<div class="cabr"><label><span class="oculto">Pattern</span><select data-pat>${patrones().map(x => `<option value="${x.id}" ${x === p ? 'selected' : ''}>${esc(x.n)}${x.id === 'negras' ? ' (start here)' : ''}</option>`).join('')}</select></label><button class="primario redondo" data-sr aria-label="Play the pattern">${ICO[0]}</button></div>
        ${flechas(p)}
        <p class="nota suave">${p.nota} Down arrow: strum toward the floor. Up arrow: strum back.</p><div class="vel"><button data-mb="-5" aria-label="Slower">−</button><output>${bpm()} bpm</output><button data-mb="5" aria-label="Faster">+</button><button data-toca>Tap the beat</button></div>`;
      const pon = v => { c.bpm = Math.max(40, Math.min(200, Math.round(v))); $('output', ritmo).textContent = c.bpm + ' bpm'; if (pulsoR) pulsoR.bpm = c.bpm; salvar(); pintaGrupo(); };
      $('[data-pat]', ritmo).onchange = e => { c.patron = e.target.value; salvar(); pintaRitmo(); pintaGrupo(); }; $$('[data-mb]', ritmo).forEach(b => b.onclick = () => pon(bpm() + +b.dataset.mb));
      $('[data-toca]', ritmo).onclick = () => { const a = performance.now(); if (toques.length && a - toques[toques.length - 1] > 2000) toques = []; toques.push(a); if (toques.length > 6) toques.shift(); if (toques.length > 2) pon(60000 * (toques.length - 1) / (a - toques[0])); };
      $('[data-sr]', ritmo).onclick = tocaR;
    }
    $$('[data-leng]').forEach(b => b.onclick = () => { $$('[data-leng]').forEach(x => x.setAttribute('aria-selected', x === b)); $('.formas').hidden = b.dataset.leng !== 'formas'; ritmo.hidden = b.dataset.leng !== 'ritmo'; if (ritmo.hidden) callaR(); else pintaRitmo(); });
    const ve = $('[data-ve]'); if (ve) ve.onchange = () => au.playbackRate = +ve.value;
    $$('[data-df]').forEach(b => b.onclick = () => { if (au.yt) { c.yt.d = Math.round((c.yt.d - +b.dataset.df) * 100) / 100; salvar(); return pintar(); } c.desfase = Math.round((c.desfase + +b.dataset.df) * 100) / 100; salvar(); pintar(); });
    $('[data-bu]').onclick = e => { if (bucle) bucle = null; else { marcar(); const l = Math.max(0, linAct); if (!c.lineas[l]) return; bucle = [c.lineas[l].s, c.lineas[l + 1] ? c.lineas[l + 1].s : c.dur]; if (bucle[1] - bucle[0] < 1) bucle[1] = bucle[0] + 1; if (esp) { bucle.l = l; irA(vs.findIndex(x => x.l === l)); } else ir(bucle[0] - 0.4); } e.currentTarget.setAttribute('aria-pressed', !!bucle); e.currentTarget.textContent = bucle ? 'Stop loop' : 'Loop line'; };

    /* Marcar líneas al ritmo de la canción */
    const bm = $('[data-marcar]'); bm.onclick = () => { if (marcando < 0) { marcando = 0; while (marcando < c.lineas.length && !c.lineas[marcando].x) marcando++; if (au.paused) play.click(); bm.textContent = 'Tap when this line starts: ' + (c.lineas[marcando] || {}).x; bm.className = 'primario'; return; }
      const l = c.lineas[marcando]; if (l) { l.s = au.currentTime; l.ac.forEach(a => delete a.s); } do marcando++; while (marcando < c.lineas.length && !c.lineas[marcando].x);
      if (marcando >= c.lineas.length) { marcando = -1; c.desfase = 0; c.aprox = false; for (let i = 1; i < c.lineas.length; i++) if (c.lineas[i].s < c.lineas[i - 1].s) c.lineas[i].s = c.lineas[i - 1].s + 0.1; bm.textContent = 'Tap each line in time'; bm.className = ''; salvar(); pintar(); avisar('Timing saved.'); } else bm.textContent = 'Tap when this line starts: ' + c.lineas[marcando].x; };

    /* Editar: se toca una palabra y se elige el acorde */
    const edita = $('.edita'); function alternar() { if (!editar && esp) modo(false); editar = !editar; sel = null; edita.hidden = !editar; $('[data-ed]').setAttribute('aria-pressed', editar); if (editar) edita.innerHTML = 'Tap a word to put a chord on it.'; pintar(); }
    $('[data-ed]').onclick = alternar;
    const elegir = (l, p, j) => { sel = { l, p, j }; const usa = [...new Set(vs.map(a => a.v))].slice(0, 7), x = j != null ? M.transponer(c.lineas[l].ac[j].n, -capo()) : ''; edita.innerHTML = `<div class="fila">${usa.map(n => `<button data-n="${esc(n)}" aria-pressed="${n === x}">${esc(nom(n))}</button>`).join('')}<select aria-label="Other chord"><option value="">Other…</option>${opciones(TODOS, '', nom)}</select>${j != null ? '<button data-q>Remove</button>' : ''}</div>`; const pon = n => { const s = M.transponer(n, capo()), L = c.lineas[l]; if (j != null) L.ac[j].n = s; else { L.ac.push({ n: s, p }); L.ac.sort((a, b) => a.p - b.p); } listo(); }, listo = () => { c.tocada = true; c.fuente = 'editada'; if (c.capoManual == null) c.capoManual = capo(); salvar(); edita.innerHTML = 'Tap a word to put a chord on it.'; pintar(); };
      $$('[data-n]', edita).forEach(b => b.onclick = () => pon(b.dataset.n)); $('select', edita).onchange = e => e.target.value && pon(e.target.value); const q = $('[data-q]', edita); if (q) q.onclick = () => { c.lineas[l].ac.splice(j, 1); listo(); }; };
    texto.onclick = e => { const l = e.target.closest('.lin'); if (!l) return; const i = +l.dataset.l, a = e.target.closest('[data-j]'), p = e.target.closest('[data-p]'); if (editar) { const j = a ? +a.dataset.j : p ? c.lineas[i].ac.findIndex(x => x.p === +p.dataset.p) : -1; if (a || p) elegir(i, p ? +p.dataset.p : 0, j >= 0 ? j : null); return; } const b = e.target.closest('[data-a]'); if (esp) { let k = b && b.dataset.a ? +b.dataset.a : vs.findIndex(x => x.l === i); if (k < 0) k = vs.findIndex(x => x.s >= c.lineas[i].s); if (bucle && vs[Math.max(0, k)].l !== bucle.l) $('[data-bu]').click(); irA(k < 0 ? vs.length - 1 : k); if (b && b.dataset.a) suena(vs[esp.ep].v); return; } const k = b && b.dataset.a ? +b.dataset.a : -1, quieta = au.paused; ir((k >= 0 ? vs[k].s : c.lineas[i].s) - 0.05); if (k < 0) return; pide = k; marcar(); if (quieta) suena(vs[k].v); };
    texto.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.p) e.target.click(); };

    /* Añadir acordes */
    const panel = $('dialog.panel'); Object.defineProperty(panel, 'hidden', { get: () => !panel.open, set: v => { if (v) { if (panel.open) panel.close(); } else if (!panel.open) panel.showModal(); } }); panel.onclick = e => { if (e.target === panel) panel.close(); };
    const abrirPanel = v => { if (capta) return; panel.hidden = !v; if (panel.hidden) return; const q = encodeURIComponent(`${c.t} ${c.ar || ''}`.trim()), lee = c.audio || enPC();
      panel.innerHTML = `<div class="cabp"><h2>Add chords</h2><button class="enlace" data-cierra>Done</button></div>
        <section><h3>Paste a chord sheet</h3><p class="suave">The most accurate way. Copy version 1 with its lyrics and paste it here.</p><div class="fila"><a class="boton" target="_blank" rel="noopener" href="${UG()}">Ultimate Guitar</a><a class="boton" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q}%20acordes">More sites</a></div><textarea aria-label="Chord sheet" placeholder="G            C&#10;Words of the song"></textarea><button class="primario" data-pega>Add these chords</button></section>
        ${lee ? `<section><h3>Say which chords it uses</h3><p class="suave">The app will only use those and find where each one goes.</p>${cuales()}</section>` : ''}
        <section><h3>${lee ? 'Read the song again' : 'Read it on your computer'}</h3><p class="suave">${c.audio ? 'The app reads the saved audio directly.' : lee ? 'From this computer’s sound, without the microphone.' : 'The chords will appear here.'}</p><button data-oye>${c.audio ? 'Read the audio' : lee ? 'Read the song' : 'Show me how'}</button></section>`; $('[data-cierra]').onclick = () => panel.close();
      ligaCuales(); $('[data-pega]').onclick = () => pegar($('textarea', panel).value);
      $('[data-oye]').onclick = () => { panel.hidden = true; leer(); }; };
    $('[data-mas]').onclick = () => abrirPanel(panel.hidden);
    function pegar(txt) { const h = H.leerHoja(txt); if (!h.acordes) return avisar('No chords found in that text. Copy the part with the chords above the words.'); const letra = c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x })), r = H.unir(h.lineas, c.aprox ? [] : letra, c.dur); c.aprox = !!r.aprox; c.lineas = [...r]; c.capoHoja = h.capo; c.capoManual = null; c.oidos = null; c.fuente = 'pegada'; salvar(); panel.hidden = true; pintar(); avisar(r.sinCasar ? 'Those words don’t match this song’s lyrics, so the timing is approximate.' : r.aprox ? 'Chords added. The timing is approximate: fix it at the bottom of the page.' : 'Chords added and lined up with the lyrics.'); }
    const oidos = segs => { if (!segs.some(s => s.n !== 'N')) return avisar('No clear chords were heard. Turn the volume up and try again.'); c.lineas = H.colocar(segs, c.lineas, c.dur); c.capoManual = null; c.capoHoja = capoBase(); c.oidoCon = marca(); c.oidos = null; c.fuente = 'directo'; salvar(); panel.hidden = true; pintar(); comparteSola(); avisar('Chords added. They’re an estimate: tap Edit to fix any.'); };
    async function leerAudio() { try { let sg = c.det === 2 && !c.solo && !c.oidoCon ? c.segs : null; if (!sg) { avisar('Reading the audio…'); const b = await S.ctx().decodeAudioData(await c.audio.arrayBuffer()), oc = new OfflineAudioContext(1, Math.ceil(b.duration * 11025), 11025), s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start(); sg = (await M.analizarAudio((await oc.startRendering()).getChannelData(0), 11025, null, suenan())).segs; c.segs = sg; c.det = 2; } oidos(sg); } catch (x) { console.error(x); avisar('That audio couldn’t be read.'); } }
    /* Los acordes se leen en una computadora, del sonido directo. Con el micrófono salían mal, así que el teléfono solo los recibe. */
    const enPC = App.oidoPC.puede;
    const leer = () => { if (capta || abriendo) return; if (c.audio) return leerAudio(); enPC() ? guiaPC() : guiaTel(); };
    const cabeza = t => `<div class="cabp"><h2>${t}</h2><button class="enlace" data-cierra>Done</button></div>`, hojaP = '<section><h3>Or paste a chord sheet</h3><button data-hojap>Paste a chord sheet</button></section>';
    const ligaGuia = () => { $('[data-cierra]', panel).onclick = () => panel.close(); $('[data-hojap]', panel).onclick = () => abrirPanel(true); };
    function guiaTel() {
      const u = location.origin + location.pathname, suena = au.remoto && au.fuera && !au.paused;
      panel.innerHTML = `${cabeza('Read it on your computer')}<section><p>${suena ? 'Your song is playing on another device. ' : ''}The computer hears the song directly, so the chords come out right.</p><ol><li>On your computer, open <strong>${esc(u.replace(/^https?:\/\//, ''))}</strong> in Chrome or Edge.</li><li>Open this same song and tap “Read the song”.</li><li>Keep this page open. The chords will appear here.</li></ol><button data-copia>Copy the address</button><p class="suave">Sign in on the computer with this same account.</p></section>${hojaP}`;
      ligaGuia(); $('[data-copia]', panel).onclick = () => navigator.clipboard.writeText(u).then(() => avisar('Address copied.'), () => avisar('Couldn’t copy it.')); panel.hidden = false;
    }
    async function guiaPC() {
      const pon = (h, listo) => { panel.innerHTML = `${cabeza('Read the song')}<section><ol><li>${h}</li><li>Tap Start, ${au.remoto ? 'choose the <strong>Spotify window</strong> and turn on <strong>its audio</strong>.' : 'choose the <strong>window that plays the song</strong> and turn on <strong>its audio</strong>.'}</li><li>${au.remoto ? 'Don’t play anything else or leave this page until the song ends.' : 'Then play the song from the beginning, and nothing else.'}</li></ol><button class="primario" data-ya ${listo ? '' : 'disabled'}>Start</button><p class="suave">Only the sound is read. Nothing is recorded, and the picture isn’t used.</p></section>${hojaP}`; ligaGuia(); };
      if (!au.remoto) { pon('Get the song ready on this computer, paused at the beginning.', true); $('[data-ya]', panel).onclick = () => oir(); panel.hidden = false; return; }
      pon('Looking for Spotify on this computer…'); panel.hidden = false; let l = [], mal = '';
      try { l = (await Spotify.equipos()).filter(d => /computer/i.test(d.type)); } catch (x) { mal = x.message; }
      if (!vivo || panel.hidden || !$('[data-ya]', panel)) return;
      pon(l.length > 1 ? `Spotify is open on several computers. Choose this one: <select data-cual aria-label="This computer">${l.map((d, i) => `<option value="${i}">${esc(d.name)}</option>`).join('')}</select>` : l.length ? `Spotify is open on <strong>${esc(l[0].name)}</strong>.` : `${mal ? esc(mal) : 'Open Spotify on this computer and play anything for a second.'} <button class="enlace" data-mira>Look again</button>`, l.length);
      const m = $('[data-mira]', panel); if (m) m.onclick = guiaPC; $('[data-ya]', panel).onclick = () => oir(l[+($('[data-cual]', panel) || {}).value || 0]);
    }
    async function oir(eq) {
      if (capta || abriendo) return; if (esp) modo(false); abriendo = true; pintaEstado(); try { await abre(eq); } finally { abriendo = false; if (vivo) pintaEstado(); }
    }
    async function abre(eq) {
      if (au.yt) { au.cerrar(); au = App.reloj(c.dur); $('.video').hidden = true; }
      const est = $('.escucha'), f = await App.oidoPC.pide(); if (!f) return; if (!vivo) return f.getTracks().forEach(x => x.stop());
      /* Solo se guarda la canción entera. Si no se termina, vuelve lo que había; si no había nada, queda lista para leerla otra vez. */
      const habia = ts.length > 0, antes = JSON.stringify(habia ? { oidos: c.oidos, lineas: c.lineas, det: c.det, oidoCon: c.oidoCon, capoManual: c.capoManual, capoHoja: c.capoHoja, fuente: c.fuente } : { oidos: null, lineas: c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x, ac: [] })), det: 2, oidoCon: marca(), capoManual: null, capoHoja: capoBase() });
      let oido; const letra = c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x })); if (c.det !== 2) { c.oidos = null; c.det = 2; c.capoManual = null; c.capoHoja = capoBase(); } if ((c.oidoCon || '') !== marca()) { c.oidos = null; c.capoManual = null; c.capoHoja = capoBase(); if (c.solo) ver = c.ver = 'original'; } c.oidoCon = marca(); tramos = [];
      let vino = performance.now(), cu = [], en = [], ini = null, reloj = null, salto = 0, ult = 0, callado = 0, calla = 0, quieto = 0, hay = habia, oyo = false;
      const LEE = 'Reading the song. Don’t play anything else until it ends.'; est.hidden = false; est.innerHTML = `<span>${au.remoto ? LEE : 'Ready. Play the song from the beginning.'}</span><button data-fin>Stop</button>`; const dice = q => $('span', est).textContent = q;
      /* Coloca lo oído hasta ahora; la canción se puede ir siguiendo mientras tanto. */
      const poner = () => { if (cu.length < 30) return false; const r = M.analizar(cu, en, salto, suenan()).segs.map(s => ({ n: s.n, i: Math.max(0, s.i + ini), f: s.f + ini })); if (!r.some(s => s.n !== 'N')) return false; c.oidos = H.mezclar(oyo ? c.oidos : null, r, ini, ini + cu.length * salto); oyo = true; c.lineas = H.colocar(c.oidos, letra, c.dur); if (!hay) { c.capoManual = null; c.capoHoja = capoBase(); hay = true; } if (vivo) pintar(); return true; };
      /* Si se deja de compartir el sonido hay que decirlo, no seguir en «Reading». */
      const vigia = setInterval(() => { const pi = f.getAudioTracks()[0]; if (pi && pi.readyState === 'live' && (document.hidden || au.paused)) { vino = performance.now(); return; } if (performance.now() - vino < 2500) { if (oido.x.state !== 'running') S.ctx(); return; } capta(true); }, 1000);
      oido = App.oidoPC.escucha(f, ({ buf, tarde }) => { if (!capta) return; const paso = oido.paso, sr = oido.sr;
        const pi = f.getAudioTracks()[0]; if (!pi || pi.readyState === 'live') vino = performance.now();
        /* Sin Spotify conectado, el reloj arranca solo con el primer sonido después de un silencio. */
        if (!au.remoto && au.paused && !cu.length) { let v = 0; for (let i = 4096 - paso; i < 4096; i++) v += buf[i] * buf[i]; v = Math.sqrt(v / paso); if (v < 5e-5) { if (calla < 4) { calla++; dice('Ready. Play the song from the beginning.'); } } else if (calla >= 4) { au.currentTime = paso / sr + tarde; au.play(); dice(LEE); } else dice('Something is playing. Pause it, then play the song from the beginning.'); }
        if (au.paused) { if (cu.length && !quieto) quieto = performance.now(); if (quieto && performance.now() - quieto > 4000) setTimeout(() => capta && capta(true)); return; } quieto = 0;
        const q = oido.fuerza(); cu.push(oido.picos()); en.push(q);
        const r = reloj(t() - tarde - 2048 / sr); if (r.corte) { const a = cu.splice(-r.corte), b = en.splice(-r.corte); poner(); if (cu.length >= 30) tramos.push({ cu, en, ini, salto }); cu = a; en = b; } ini = r.ini; // saltó a otro punto: empieza un tramo nuevo
        nivel = nivel * 0.6 + q * 0.4;
        if (q < 2e-5) { if (++callado === 60) oye = false, dice('No sound is arriving. Check that Spotify is playing on this computer and that you shared its window with audio.'); } else { if (callado >= 60) oye = true, dice(LEE); callado = 0; }
        if (performance.now() - ult > 5000 && !editar) { ult = performance.now(); setTimeout(() => capta && poner()); }
        if (au.currentTime > c.dur - 0.6) setTimeout(() => capta && capta(true));
      }); salto = oido.salto; reloj = H.reloj(salto);
      capta = avisa => {
        clearInterval(vigia); oido.cierra(); est.hidden = true; poner(); capta = null; if (cu.length >= 30) tramos.push({ cu, en, ini, salto });
        const sg = new Set(); let fin = 0; tramos.forEach(q => { fin = Math.max(fin, q.ini + q.cu.length * q.salto); for (let k = 0; k < q.cu.length; k++) if (q.cu[k].length) sg.add(Math.floor(q.ini + k * q.salto)); });
        const entera = oyo && sg.size >= c.dur * 0.8 && fin > c.dur - 8; if (entera) c.fuente = 'directo'; else { const v = JSON.parse(antes); for (const k of ['oidos', 'lineas', 'det', 'oidoCon', 'capoManual', 'capoHoja', 'fuente']) c[k] = v[k]; }
        salvar(); if (entera) comparteSola(); if (vivo) pintar(); if (!avisa && vivo) return;
        avisar(entera ? 'Chords saved. Tap Edit chords to fix any.' : !oyo ? 'No chords were read. Check the sound and try again.' : habia ? 'The song didn’t finish, so your chords stay as they were.' : 'The song didn’t finish, so nothing was saved. Read it again from the beginning.');
      };
      oye = true; $('[data-fin]').onclick = () => { capta && capta(true); }; panel.hidden = true; pintar(); ult = performance.now(); scrollTo({ top: 0 });
      if (eq) au.play(eq).catch(() => capta && capta(false));
    }
    /* Lo compartido: llega la mejor versión de todos y, aparte, la de tu grupo; sale la propia. Lo corregido a mano aquí nunca se pisa sin pedirlo. */
    let delGrupo = null, mandando = false; const aMano = () => c.fuente ? c.fuente === 'editada' || c.fuente === 'pegada' : ts.length > 0 && (!!c.tocada || (!c.oidos && !c.audio));
    const cubre = () => c.fuente === 'directo'; // lo oído con el micrófono en versiones anteriores ya no se comparte
    function misSegs() {
      if (!ts.length) return null; const mano = aMano(); if (mano ? c.aprox : lista || !cubre()) return null;
      return App.pares(!mano && c.oidos ? c.oidos : ts.map(a => ({ n: a.n, i: a.s, f: a.f })), c.dur, c.desfase);
    }
    const miRitmo = () => { const p = Datos.PATRONES.find(x => x.id === c.patron); return p || c.bpm ? { bpm: c.bpm ? Math.round(c.bpm) : null, patron: p ? p.p : null } : null; };
    const pendiente = () => { const s = misSegs(), r = miRitmo(), a = s && JSON.stringify(s) !== c.dadoS, b = r && JSON.stringify(r) !== c.dadoR; return a || b ? { segs: a ? s : null, ritmo: b ? r : null, mano: aMano() || !a, mala: !!a && !aMano() && H.sospechosa(s, c.dur) } : null; };
    async function comparte() {
      const p = pendiente(); if (!p || mandando || !(p.mano ? Grupo.con() : Grupo.dentro()) || !c.ar) return; mandando = true;
      try { const z = p.segs && !p.mano && !c.uri && p.segs[p.segs.length - 1], dur = z && z[1] === 'N' && z[0] > c.dur * 0.8 ? z[0] + 1 : c.dur; // sin Spotify la duración viene de la letra: vale más dónde acabó el sonido
        const id = await Grupo.manda({ t: c.t, a: c.ar, dur, tipo: p.mano ? 'mano' : 'directo', segs: p.segs, capo: p.mano && c.capoManual != null ? c.capoManual : c.capoHoja || 0, ...(p.mano && p.ritmo || {}) }); if (p.segs) { c.dadoS = JSON.stringify(p.segs); if (p.mano) c.miaG = id; else c.grupoV = id; } if (p.mano && p.ritmo) c.dadoR = JSON.stringify(p.ritmo); salvar(); return true; }
      catch (e) { return false; } finally { mandando = false; if (vivo) pintaGrupo(); }
    }
    /* Las lecturas completas y con sentido salen solas; lo cambiado a mano espera al botón. */
    const comparteSola = () => { const p = pendiente(); if (p && p.segs && !p.mano && !p.mala) comparte(); };
    function ponGrupo(propia) {
      const g = propia ? delGrupo.grupo : delGrupo, lim = g.tipo === 'directo' && g.estado !== 'revisada' ? M.limpiar : x => x; c.oidos = lim(g.segs.map(([s, n], k) => ({ n, i: s + c.desfase, f: (k + 1 < g.segs.length ? g.segs[k + 1][0] : c.dur) + c.desfase }))); c.lineas = H.colocar(c.oidos, c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x })), c.dur);
      c.det = 2; c.oidoCon = marca(); c.capoManual = null; c.capoHoja = g.capo; c.fuente = 'grupo'; c.tocada = false; c.grupoV = g.id; c.deGrupo = propia ? g.de || 'Your group' : null; ver = c.ver = 'original'; salvar(); pintar();
    }
    /* La versión de alguien del grupo se ofrece; no se pone sola encima de la de todos. */
    const suya = () => { const g = delGrupo && delGrupo.grupo; return g && g.segs ? g : null; }, conSuya = () => c.fuente === 'grupo' && !!c.deGrupo;
    function alOriginal() { c.deGrupo = null; c.tocada = false; if (lista) { c.trae = null; c.oidos = null; delete c.fuente; c.lineas = c.lineas.filter(l => l.x).map(l => ({ s: l.s, x: l.x, ac: [] })); Biblio.guardar(c).then(() => dispatchEvent(new Event('hashchange'))); } else ponGrupo(); }
    const mejora = () => !!(delGrupo && delGrupo.segs && !conSuya() && delGrupo.id !== c.grupoV && (delGrupo.estado === 'revisada' || (delGrupo.tipo === 'directo' && c.fuente !== 'directo' && !lista && !aMano())));
    function pintaGrupo() {
      const o = $('.grupo'); if (!o) return; const g = delGrupo, p = Grupo.dentro() && c.ar && !capta && pendiente(), s0 = suya();
      const de = conSuya() ? (c.deGrupo === 'Your group' ? 'Your group’s version.' : esc(c.deGrupo) + '’s version, from your group.') : c.fuente === 'grupo' && g && g.id === c.grupoV ? 'Shared song. ' + (g.estado === 'revisada' ? 'Checked.' : g.tipo === 'mano' ? 'Corrected by hand.' : g.estado === 'coincide' ? (g.iguales > 1 ? g.iguales + ' other listens agree.' : 'Another listen agrees.') : g.estado === 'dudosa' ? 'Other listens differ, so some chords may be wrong.' : g.tipo === 'directo' ? 'Read straight from the sound.' : 'Not checked yet.') : c.dadoS && !p && c.fuente !== 'grupo' ? (aMano() ? 'Shared with your group.' : 'Shared with everyone.') : '';
      o.innerHTML = `${de ? `<p class="nota suave">${de}</p>` : Grupo.hay() && !Grupo.dentro() && c.fuente === 'directo' && !capta ? '<p class="nota suave">Saved only on this device.</p>' : ''}${conSuya() && (g && g.segs || lista) ? '<p class="fila nota"><button data-go>Back to the original</button></p>' : ''}${s0 && !conSuya() && s0.id !== c.miaG ? `<p class="fila nota"><span>${s0.de ? esc(s0.de) + ' has' : 'Your group has'} another version of these chords.</span><button data-gs>Use it</button></p>` : ''}${mejora() && aMano() ? '<p class="fila nota"><span>There’s a checked version of this song.</span><button data-gu>Use it</button></p>' : ''}${p && p.mala ? '<p class="nota">This reading doesn’t look right, so it wasn’t shared. Check that nothing else was playing and read it again.</p><p class="fila nota"><button data-gl>Read again</button><button class="enlace" data-gc>Share anyway</button></p>' : p && p.mano ? `<p class="fila nota"><span>${p.segs ? 'You changed the chords.' : 'You changed the strumming.'}</span>${Grupo.con() ? '<button data-gc>Share with your group</button>' : '<a href="#ajustes">Join a group to share it</a>'}</p>` : ''}`;
      const u = $('[data-gu]', o), s = $('[data-gc]', o); const l = $('[data-gl]', o); if (l) l.onclick = leer; const z = $('[data-gs]', o), y = $('[data-go]', o); if (z) z.onclick = () => ponGrupo(true); if (y) y.onclick = alOriginal; if (u) u.onclick = () => ponGrupo(); if (s) s.onclick = async () => { s.disabled = true; const m = p.mano; avisar(await comparte() ? m ? 'Shared with your group.' : 'Shared with everyone.' : 'Couldn’t share it. Try again.'); };
    }
    async function miraGrupo() {
      if (!Grupo.hay()) return; const g = await Grupo.trae(c); if (!vivo) return; delGrupo = g; const rg = g && (g.grupo && g.grupo.ritmo || g.ritmo && { ...g.ritmo, todos: 1 }) || null; if (g && JSON.stringify(rg) !== JSON.stringify(c.ritmoG || null)) { c.ritmoG = rg; salvar(); if (!pulsoR) ritmo.hidden ? pintaGolpes() : pintaRitmo(); }
      if (g && g.segs && !editar && !capta && !abriendo && !aMano() && (!ts.length || mejora() || (c.fuente === 'grupo' && !conSuya() && c.grupoV !== g.id))) { ponGrupo(); if ($('[data-copia]', panel) && !panel.hidden) { panel.close(); avisar('The chords are here.'); } } else if (suya() && !editar && !capta && !abriendo && (conSuya() ? suya().id !== c.grupoV : !ts.length && !aMano())) ponGrupo(true); else pintaGrupo();
      comparteSola();
    }
    pintaGolpes(); pintar(); tic(); miraGrupo();
    /* Mientras falten los acordes, se mira si ya llegaron de la computadora. */
    /* ---------- Tocar con YouTube ---------- */
    const mus = $('[data-musica]'); if (mus) mus.onclick = () => { YT_.elige(!conYT); dispatchEvent(new Event('hashchange')); };
    let otros = null; const pone = $('.pone');
    function ponVideo(nuevo) { const o = $('.video'); if (au.cerrar) au.cerrar(); else au.pause(); o.hidden = !!esp; au = YT_.reloj(o, c.yt, c.dur, m => { avisar(m); pideVideo(); }, nuevo && (() => YT_.comparte(c, c.yt.id))); au.alTocar = () => { callaR(); if (!capta && !abriendo && !esp) S.soltar(); }; /* play desde el propio video */ const ve = $('[data-ve]'); if (ve) ve.value = 1; pone.innerHTML = '<button class="enlace" data-otro>Wrong video?</button>'; $('[data-otro]').onclick = () => pideVideo(); pintar(); }
    async function pideVideo() {
      const q = encodeURIComponent(((c.ar || '').split(',')[0] + ' ' + c.t).trim()); if (c.yt && !(otros || []).some(v => v.t)) otros = await YT_.busca(c, true).catch(() => []); if (!vivo) return; const l = (otros || []).filter(v => v.t && !(c.yt && v.id === c.yt.id));
      pone.innerHTML = `<div class="tarjeta"><h3>Choose the video</h3>${l.length ? `<ul class="lista">${l.map((v, i) => `<li><button class="pista" data-v="${i}"><span><strong>${esc(v.t)}</strong><small>${esc(v.canal)}</small></span><span class="suave">${mmss(v.dur)}</span></button></li>`).join('')}</ul>` : ''}<p>Find the song on <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">YouTube</a> and paste its link. The audio version fits best.</p><form class="fila"><input name="v" placeholder="YouTube link" aria-label="YouTube link" autocomplete="off" autocapitalize="off" spellcheck="false" required><button class="primario">Use it</button></form></div>`;
      const usa = id => { c.yt = { id, d: 0 }; salvar(); ponVideo(true); }; $$('[data-v]', pone).forEach(b => b.onclick = () => usa(l[+b.dataset.v].id)); $('form', pone).onsubmit = e => { e.preventDefault(); const id = YT_.id(e.target.elements.v.value); if (id) usa(id); else avisar('That isn’t a YouTube video link.'); };
    }
    if (conYT) (async () => { if (c.yt) return ponVideo(); pone.innerHTML = '<p class="suave">Finding the video…</p>'; otros = await YT_.busca(c).catch(() => []); if (!vivo || capta) return; if (otros.length) { c.yt = { id: otros[0].id, d: 0 }; salvar(); ponVideo(); } else pideVideo(); })();
    const espera = setInterval(() => { if (!document.hidden && !capta && (!ts.length || c.fuente === 'oido') && !editar) miraGrupo(); }, 12000); App.tocando(() => !au.paused || (!!esp && Mic.activo));
    return () => { vivo = false; clearInterval(espera); mideT.disconnect(); offE(); document.removeEventListener('mic', miraMic); if (esp) { esp = null; if (Mic.activo) Mic.apagar(); } callaR(); capta && capta(false); bloquea(false); if (au.cerrar) au.cerrar(); else au.pause(); url && URL.revokeObjectURL(url); };
  };

  /* ---------- Ajustes: Spotify ---------- */
  const ajAntes = P.ajustes;
  P.ajustes = function () {
    ajAntes(); const h = document.createElement('section'); ($('.migrupo') || $('.cuenta') || $('h1')).after(h); const si = Spotify.conectado(), local = location.hostname === 'localhost';
    h.innerHTML = `<h2>Spotify</h2>` + (si ? `<ul class="lista"><li><span class="renglon"><strong>Connected</strong><button class="enlace" data-sal>Disconnect</button></span></li></ul><p class="pienota">The app sees what’s playing and can play, pause and seek.</p>` : !Spotify.posible() ? `<div class="tarjeta"><p>${local ? `Spotify doesn’t accept “localhost”. <a href="${esc(location.href.replace('localhost', '127.0.0.1'))}">Open the app at 127.0.0.1</a>.` : 'Spotify can’t connect to a page opened as a file. On this PC, open “Start on this PC”. On your phone, use the app’s https address.'}</p></div>` : `<div class="tarjeta">${Spotify.DE ? '<p>Follow and control what you play. You need Spotify Premium, and the person who shared this app has to add your Spotify email first.</p><button class="primario" data-entra>Connect Spotify</button><details><summary>Use your own Spotify app</summary>' : ''}<ol><li>Open <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener">Spotify’s developer page</a> with your Premium account and create an app. Choose “Web API”.</li><li>As Redirect URI, enter exactly:<br><code>${esc(Spotify.vuelta())}</code> <button data-cop>Copy</button></li><li>Copy the app’s Client ID and paste it here. Never paste the Client Secret; it isn’t needed.</li></ol><form class="fila"><input name="id" value="${esc(Spotify.id() === Spotify.DE ? '' : Spotify.id())}" placeholder="Client ID" aria-label="Spotify Client ID" autocomplete="off" required pattern="\\s*[0-9a-fA-F]{32}\\s*" title="32 letters and numbers"><button ${Spotify.DE ? '' : 'class="primario"'}>Connect${Spotify.DE ? '' : ' Spotify'}</button></form>${Spotify.DE ? '</details>' : ''}</div>`);
    const en = $('[data-entra]', h); if (en) en.onclick = () => Spotify.entrar(Spotify.DE); const s = $('[data-sal]'), cp = $('[data-cop]'), f = $('form', h); if (s) s.onclick = () => { Spotify.salir(); P.ajustes(); }; if (cp) cp.onclick = () => navigator.clipboard.writeText(Spotify.vuelta()).then(() => avisar('Address copied.'), () => avisar('Select the address and copy it by hand.')); if (f) f.onsubmit = e => { e.preventDefault(); Spotify.entrar(f.elements.id.value); };
  };

  (async () => { await Cuenta.recibir(); const m = await Spotify.recibir(); App.iniciar(); if (m) avisar(m); if ('serviceWorker' in navigator && Spotify.posible()) navigator.serviceWorker.register('sw.js').catch(() => { }); })();
})();
