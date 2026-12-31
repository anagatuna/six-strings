/* Salida de audio, metrónomo, micrófono y mástil. */
(function () {
  'use strict';
  const M = window.Motor, D = window.Datos;
  let ctx, salida; const cache = {};
  const S = window.Sonido = {};
  S.ctx = function () {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      salida = ctx.createGain(); salida.gain.value = 0.55;
      const c = ctx.createDynamicsCompressor(); salida.connect(c); c.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => { }); // en iPhone también puede estar 'interrupted'
    return ctx;
  };
  /* ---------- iPhone y iPad: los acordes suenan como un audio normal ----------
     Ahí AudioContext calla con el interruptor de silencio y, al volver de otra app, puede decir «running» con el reloj parado y sin sonido.
     Por eso cada acorde o patrón se mezcla en un WAV y lo toca un <audio>. */
  const FR = 32000, ondas = {}; let graba = null, rep = null, dueno = null, turnoNota = 0; const varios = [];
  /* modo: p palm mute, x apagada, h y q ligadas (sin púa), s llega deslizándose desde dos trastes, b se estira un tono. */
  function hecha(m, sr, modo) {
    const y = M.cuerda(m, sr, 2.6); if (!modo) return y; const x = new Float32Array(y.length);
    if (modo === 'p' || modo === 'x') { const cae = modo === 'p' ? 0.11 : 0.016, k = modo === 'p' ? 0.22 : 0.6; let a = 0; for (let i = 0; i < x.length; i++) { a += k * (y[i] - a); x[i] = a * Math.exp(-i / sr / cae) * (modo === 'p' ? 1.7 : 1.1); } return x; }
    if (modo === 's' || modo === 'b') { let p = 0; for (let i = 0; i < x.length; i++) { const t = i / sr, u = Math.max(0, Math.min(1, modo === 's' ? t / 0.13 : (t - 0.1) / 0.25)), q = p | 0; if (q + 1 >= y.length) break; x[i] = y[q] + (y[q + 1] - y[q]) * (p - q); p += 2 ** ((modo === 's' ? -2 * (1 - u) : 2 * u) / 12); } return x; }
    const de = Math.round(sr * 0.05); for (let i = 0; i + de < y.length; i++) x[i] = y[i + de] * Math.min(1, i / (sr * 0.004)); return x;
  }
  const onda = (m, modo) => ondas[m + (modo || '')] = ondas[m + (modo || '')] || hecha(m, FR, modo);
  function lote(fn) { graba = []; sonando = []; try { fn(); return graba; } finally { graba = null; sonando = []; } }
  function mezcla(ev, dur) {
    const x = new Float32Array(Math.ceil(dur * FR)), cola = 0.012 * FR; let p = 0;
    for (const e of ev) { const a = Math.round(e.i * FR), n = Math.min(e.y.length, x.length - a, Math.round((e.fin - e.i) * FR)); for (let k = 0; k < n; k++) x[a + k] += e.y[k] * e.v * Math.min(1, (n - k) / cola); }
    for (const v of x) p = Math.max(p, Math.abs(v)); return S.wav(x, FR, p ? 0.85 / p : 0);
  }
  S.wav = function (x, FR, g) {
    g = g == null ? 1 : g;
    const b = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (o, q) => [...q].forEach((c, k) => b.setUint8(o + k, c.charCodeAt(0)));
    t(0, 'RIFF'); b.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, FR, true); b.setUint32(28, FR * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, x.length * 2, true);
    for (let k = 0; k < x.length; k++) b.setInt16(44 + k * 2, x[k] * g * 32767, true); return new Blob([b.buffer], { type: 'audio/wav' });
  };
  function toca(a, blob, callado) {
    const v = a.dataset.u; a.src = a.dataset.u = URL.createObjectURL(blob); if (v) URL.revokeObjectURL(v);
    a.play().catch(e => { if (e.name !== 'AbortError' && !callado) window.avisar('The iPhone didn’t play the sound (' + e.name + '). Tap again.'); });
  }
  const uno = (ev, dur, de) => { rep = S.el = rep || new Audio(); dueno = de || null; toca(rep, mezcla(ev, dur)); };
  function pulsoWav(bpm, div, prog, ver) {
    const INI = 0.06, o = {}; let vivo = true, k0 = 0, N = 0, dt = 1, visto = -1, re;
    const lanza = k => { k0 = k; visto = k - 1; dt = 60 / bpm / div; N = Math.max(8, Math.ceil(60 / dt / 8) * 8); uno(lote(() => { for (let i = 0; i < N; i++) prog(k + i, INI + i * dt); }), INI + N * dt, o); };
    lanza(0);
    const id = setInterval(() => { if (!vivo || dueno !== o) return; const k = rep.ended ? k0 + N - 1 : Math.min(k0 + N - 1, k0 + Math.floor((rep.currentTime - INI) / dt)); while (vivo && visto < k) ver(++visto, 0); if (vivo && rep.ended) lanza(k0 + N); }, 25);
    o.rehacer = () => { clearTimeout(re); re = setTimeout(() => vivo && dueno === o && lanza(visto + 1), 200); };
    Object.defineProperty(o, 'bpm', { get: () => bpm, set: v => { bpm = v; o.rehacer(); } });
    o.parar = () => { vivo = false; clearInterval(id); clearTimeout(re); if (dueno === o) rep.pause(); }; return o;
  }
  /* Notas seguidas: fn recibe el instante de la primera. */
  S.serie = function (fn, dur) { if (S.soloUno()) uno(lote(() => fn(0.05)), dur + 2.6); else fn(S.ctx().currentTime + 0.05); };
  /* Deja libre el sonido del iPhone para que vuelva a sonar Spotify. */
  S.soltar = function () { dueno = null; [rep, ...varios].forEach(a => { if (a && a.dataset.u) { a.pause(); a.removeAttribute('src'); a.load(); URL.revokeObjectURL(a.dataset.u); delete a.dataset.u; } }); };
  /* En iPhone, un <audio> solo suena sin toque si ya sonó una vez con uno. Se llama dentro de un toque. */
  let libre = false;
  S.desbloquear = function () { if (libre || !S.soloUno()) return; libre = true; for (let i = 0; i < 6; i++) { varios[i] = varios[i] || new Audio(); toca(varios[i], mezcla([], 0.05), true); } rep = S.el = rep || new Audio(); if (!rep.dataset.u) toca(rep, mezcla([], 0.05), true); };
  /* Antes de escuchar: un motor nuevo, por si el anterior se quedó parado al salir de la app. */
  S.grabar = function () { if (S.soloUno() && !Mic.activo && ctx) { ctx.close().catch(() => { }); ctx = null; for (const k in cache) delete cache[k]; } };
  S.nota = function (midi, cuando, vol, modo) {
    if (graba) { const e = { y: onda(midi, modo), i: cuando, v: vol || 0.5, fin: Infinity, stop: t => e.fin = t }; graba.push(e); return e; }
    if (S.soloUno()) { const a = varios[turnoNota % 6] = varios[turnoNota % 6] || new Audio(); turnoNota++; toca(a, mezcla(lote(() => S.nota(midi, 0.005, vol, modo)), 2.6), true); return a; }
    const c = S.ctx();
    const k = midi + (modo || ''); if (!cache[k]) { const y = hecha(midi, c.sampleRate, modo); const b = c.createBuffer(1, y.length, c.sampleRate); b.copyToChannel(y, 0); cache[k] = b; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = cache[k]; g.gain.value = vol || 0.5; s.connect(g); g.connect(salida); s.start(cuando || 0); return s;
  };
  let sonando = [];
  S.rasguear = function (acorde, cuando, arriba, tono, modo) {
    if (!graba && S.soloUno()) { uno(lote(() => S.rasguear(acorde, 0.01, arriba, tono, modo)), 2.7); D.midis(acorde).forEach((v, i) => v != null && setTimeout(() => Mastil.vibrar(i), i * 14)); return; }
    const c = graba ? null : S.ctx(), t = cuando || c.currentTime + 0.01;
    sonando.forEach(s => { try { s.stop(t + 0.03); } catch (e) { } }); sonando = [];
    let m = D.midis(acorde).map((v, i) => [v, i]).filter(q => q[0] != null);
    if (arriba) m = m.reverse().slice(0, 4);
    m.forEach(([v], i) => sonando.push(S.nota(v + (tono || 0), t + i * 0.014, arriba ? 0.26 : 0.36, modo)));
    if (!graba) setTimeout(() => m.forEach(([, i], k) => setTimeout(() => Mastil.vibrar(i), k * 14)), Math.max(0, (t - c.currentTime) * 1000));
  };
  /* Una frase de datos.js: suena la nota i de l en el instante t. dur: lo que dura cada paso; la nota calla al llegar la siguiente en su cuerda. */
  S.paso = function (l, i, t, dur) { (l[i] || []).forEach((n, j) => { let k = 1; while (k < 6 && !(l[(i + k) % l.length] || []).some(q => q.c === n.c)) k++; const m = D.CUERDAS[n.c] + n.f, s = S.nota(m, t + j * 0.012, n.m === 'h' || n.m === 'q' ? 0.42 : 0.5, n.m); s.stop(t + k * dur + 0.02); }); };
  S.clic = function (cuando, fuerte) {
    if (graba) { const n = Math.round(FR * 0.045), f = fuerte ? 1900 : 1300, y = new Float32Array(n); for (let k = 0; k < n; k++) y[k] = Math.sin(2 * Math.PI * f * k / FR) * Math.exp(-k / FR * 140); graba.push({ y, i: cuando, v: fuerte ? 0.5 : 0.3, fin: Infinity }); return; }
    const c = S.ctx(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = fuerte ? 1900 : 1300;
    g.gain.setValueAtTime(fuerte ? 0.35 : 0.2, cuando); g.gain.exponentialRampToValueAtTime(0.001, cuando + 0.04);
    o.connect(g); g.connect(c.destination); o.start(cuando); o.stop(cuando + 0.05);
  };
  /* Pulso con anticipación: prog(paso, tiempoAudio) programa sonido; ver(paso) actualiza la pantalla. */
  S.pulso = function (bpm, div, prog, ver) {
    if (S.soloUno()) return pulsoWav(bpm, div, prog, ver);
    const c = S.ctx(); let n = 0, t = c.currentTime + 0.15, vivo = true; const o = { bpm };
    const id = setInterval(() => {
      while (vivo && t < c.currentTime + 0.12) {
        const k = n++, tt = t; prog(k, tt); setTimeout(() => vivo && ver(k, tt), Math.max(0, (tt - c.currentTime) * 1000));
        t += 60 / o.bpm / div;
      }
    }, 25);
    o.rehacer = () => { }; o.parar = () => { vivo = false; clearInterval(id); }; return o;
  };

  /* ---------- Micrófono ---------- */
  /* Safari en iPhone y iPad no mezcla el micrófono con el sonido de otra app: si suena Spotify ahí mismo, el micrófono se corta. */
  S.soloUno = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const Mic = window.Mic = { activo: false }; let an, flujo, marco, tiempo, corto; const subs = new Set();
  let base = 0, ultimo = 0;
  /* El micrófono solo está abierto mientras un ejercicio escucha, y se cierra del todo en cuanto termina.
     La app nunca pide permiso por su cuenta: si abrirlo haría salir la pregunta, queda el botón «Turn on microphone».
     Safari olvida el permiso a los 10 min de cerrar el micrófono (1 min si no hay un toque), salvo que el sitio esté en «Permitir». */
  const pide = () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, voiceIsolation: false } });
  const vale = () => { const p = flujo && flujo.getAudioTracks()[0]; return !!p && p.readyState === 'live' && !p.muted; };
  const para = f => f.getTracks().forEach(t => t.stop()), cierra = () => { if (flujo) { para(flujo); cerrado = performance.now(); } flujo = null; };
  const apple = /Apple/.test(navigator.vendor), permiso = async () => { try { return (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) { return ''; } };
  let falta = false, desea = false, no = false, siempre = false, dado = false, cerrado = 0, encendiendo = null, adelanto = null;
  /* ¿Se puede abrir sin que salga la pregunta? toque: se abre dentro de un toque. */
  Mic.puede = toque => !no && (siempre || (dado && (!!flujo || performance.now() - cerrado < (apple && S.soloUno() && !toque ? 45e3 : 57e4))));
  Mic.pronto = toque => Mic.activo || !!encendiendo || Mic.puede(toque);
  Mic.preparar = async () => { siempre = await permiso() === 'granted'; pintar(); };
  Mic.encender = function () { desea = true; no = false; return encendiendo = encendiendo || enciende().finally(() => { encendiendo = null; pintar(); }); };
  async function enciende() {
    if (Mic.activo) return true; S.grabar(); S.ctx();
    try {
      if (!vale()) { cierra(); const p = adelanto || pide(); adelanto = null; flujo = await p; }
    } catch (e) {
      siempre = dado = false; if (desea) window.avisar(e.name === 'NotFoundError' ? 'No microphone is connected. Plug one in or use the manual buttons.' : 'The browser blocked the microphone. Allow it from the icon next to the address, then try again.');
      return false;
    }
    dado = true; if (!apple && !siempre) permiso().then(e => siempre = siempre || e === 'granted');
    if (!desea) { cierra(); return false; } // ya no hacía falta cuando llegó
    Mic.conectar(flujo); return true;
  }
  /* Lo llama el ejercicio cuando empieza a escuchar. pedir: la persona tocó el botón y acepta la pregunta. */
  Mic.usar = async function (toque, pedir) { falta = true; if (Mic.activo) return true; if (pedir || Mic.puede(toque || !!adelanto)) return Mic.encender(); pintar(); return false; };
  Mic.pausar = Mic.apagar = function () { falta = desea = false; cierra(); if (Mic.activo) { Mic.activo = false; pintar(); } };
  Mic.quitar = function () { no = true; Mic.pausar(); pintar(); };
  /* En iPhone el permiso se conserva mejor si el micrófono se abre dentro del toque que lleva al ejercicio. */
  Mic.adelantar = function () { if (!S.soloUno() || Mic.activo || flujo || adelanto || !Mic.puede(true)) return; const p = adelanto = pide(); p.catch(() => { }); setTimeout(() => { if (adelanto === p) { adelanto = null; p.then(para, () => { }); } }, 1500); };
  /* Fuera de la app no se escucha. */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (falta && (Mic.activo || encendiendo)) { Mic.pausar(); falta = true; } } else if (falta && !Mic.activo) Mic.usar(); });
  /* Un motor de audio creado sin un toque puede quedar parado: el siguiente toque lo despierta. */
  document.addEventListener('click', () => { if (Mic.activo && ctx && ctx.state !== 'running') S.ctx(); }, true);
  Mic.conectar = function (f) {
    const c = S.ctx(); an = c.createAnalyser(); an.fftSize = 16384; an.smoothingTimeConstant = 0; c.createMediaStreamSource(f).connect(an);
    marco = new Float32Array(an.frequencyBinCount); tiempo = new Float32Array(16384); corto = new Float32Array(8192);
    Mic.activo = true; Mic.fuente = f; pintar(); setTimeout(bucle, 25);
  };
  function pintar() { const b = document.getElementById('mic'); b.setAttribute('aria-pressed', Mic.activo); b.textContent = Mic.activo ? 'Microphone on' : 'Microphone off'; document.dispatchEvent(new Event('mic')); }
  Mic.croma = function () {
    an.getFloatFrequencyData(marco); const mag = new Float64Array(marco.length);
    for (let i = 0; i < mag.length; i++) mag[i] = Math.pow(10, marco[i] / 20);
    return M.croma(M.picos(mag, ctx.sampleRate / an.fftSize), 0);
  };
  Mic.altura = function () { an.getFloatTimeDomainData(tiempo); corto.set(tiempo.subarray(tiempo.length - 8192)); return M.altura(corto, ctx.sampleRate); };
  /* El sistema puede cortar el micrófono (otra app con sonido, una llamada) sin apagarlo. */
  Mic.cortado = () => { const p = flujo && flujo.getAudioTracks()[0]; return Mic.activo && (ctx.state !== 'running' || (!!p && (p.muted || p.readyState !== 'live'))); };
  Mic.escuchar = function (fn) { subs.add(fn); return () => subs.delete(fn); };
  function bucle() {
    if (!Mic.activo) return;
    if (subs.size && !Voz.ocupada()) { // la app no debe oír su propia voz
      an.getFloatTimeDomainData(tiempo); let e = 0; const n = 1024; for (let i = tiempo.length - n; i < tiempo.length; i++) e += tiempo[i] ** 2;
      const nivel = Math.sqrt(e / n), ahora = performance.now();
      const golpe = nivel > 0.008 && nivel > base * 1.7 && ahora - ultimo > 110; if (golpe) ultimo = ahora;
      base = base * 0.86 + nivel * 0.14;
      subs.forEach(f => f({ nivel, golpe, ahora, desde: ahora - ultimo }));
    }
    setTimeout(bucle, 25);
  }

  /* ---------- Mástil ---------- */
  const Mastil = window.Mastil = {}; const NS = 'http://www.w3.org/2000/svg';
  let svg, W, H, X, trastes, cuerdas = [], amp = [0, 0, 0, 0, 0, 0], anim = 0, estado = {}, cuerpo;
  const Y = i => H - 24 - i * (H - 48) / 5; // cuerda grave abajo, como en una tablatura
  const el = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; svg.append(e); return e; };
  Mastil.poner = function (e) { estado = e || {}; if (svg) Mastil.dibujar(); };
  Mastil.dibujar = function () {
    svg = document.getElementById('mastil'); W = svg.clientWidth || 1200; H = svg.clientHeight || 196; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.textContent = '';
    const zurdo = window.App && App.datos.zurdo; trastes = W < 700 ? 7 : 14;
    cuerpo = W * (W < 700 ? 0.7 : 0.79); const x0 = 46, k = (cuerpo - x0) / (1 - 2 ** (-trastes / 12)), xf = n => x0 + k * (1 - 2 ** (-n / 12)); X = x => zurdo ? W - x : x; Mastil.xf = xf;
    const rect = (a, b, y, h, f) => el('rect', { x: Math.min(X(a), X(b)), y, width: Math.abs(b - a), height: h, fill: f });
    rect(cuerpo, W, 0, H, '#d8b27c'); // cuerpo surf green
    el('circle', { cx: X(cuerpo + (W - cuerpo) * 0.5), cy: H / 2, r: H * 0.36, fill: '#1d1d1f' }); el('circle', { cx: X(cuerpo + (W - cuerpo) * 0.5), cy: H / 2, r: H * 0.41, fill: 'none', stroke: '#fff', 'stroke-width': 3 });
    [3, 5, 7, 9, 12].filter(n => n <= trastes).forEach(n => { const cx = X((xf(n - 1) + xf(n)) / 2); (n === 12 ? [0.3, 0.7] : [0.5]).forEach(y => el('circle', { cx, cy: H * y, r: 6, fill: '#cfd9d0', opacity: 0.55 })); });
    for (let n = 1; n <= trastes; n++) el('line', { x1: X(xf(n)), x2: X(xf(n)), y1: 0, y2: H, stroke: '#a9aca5', 'stroke-width': 2.5 });
    rect(x0 - 7, x0, 0, H, '#ece7d5');
    cuerdas = D.CUERDAS.map((m, i) => el('path', { d: `M0 ${Y(i)}H${W}`, stroke: i < 3 ? '#d8b679' : '#e3e7e6', 'stroke-width': 3.6 - i * 0.45, fill: 'none' }));
    const punto = (c, f, txt, rojo) => {
      if (f > trastes) return; const x = f === 0 ? 21 : (xf(f - 1) + xf(f)) / 2;
      el('circle', { cx: X(x), cy: Y(c), r: 12.5, fill: rojo ? '#0071e3' : '#fff', stroke: '#1d1d1f', 'stroke-width': 1.5, 'pointer-events': 'none' });
      el('text', { x: X(x), y: Y(c) + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: rojo ? '#fff' : '#1d1d1f', 'pointer-events': 'none' }, txt);
    };
    if (estado.acorde) {
      const f = D.forma(estado.acorde);
      if (f) f.t.forEach((q, i) => q < 0 ? el('text', { x: X(21), y: Y(i) + 6, 'text-anchor': 'middle', 'font-size': 18, fill: '#fff' }, '×') : punto(i, q, q ? f.d[i] || '' : '○'));
    }
    (estado.notas || []).forEach(n => punto(n.c, n.f, n.t, n.r));
    el('text', { x: X(cuerpo + (W - cuerpo) / 2), y: H / 2 + 6, 'text-anchor': 'middle', 'font-size': W < 700 ? 15 : 19, 'font-weight': 700, fill: '#fff', stroke: '#1d1d1f', 'stroke-width': 5, 'paint-order': 'stroke', 'pointer-events': 'none' }, estado.acorde ? 'Strum ' + App.nom(estado.acorde) : 'Strum here');
  };
  Mastil.vibrar = function (i) { amp[i] = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1.5 : 6; if (!anim) anim = requestAnimationFrame(mover); };
  function mover(t) {
    let vivo = false;
    amp.forEach((a, i) => { if (!cuerdas[i]) return; const y = Y(i); if (a > 0.2) { vivo = true; const d = a * Math.sin(t / (9 + (5 - i) * 2)); cuerdas[i].setAttribute('d', `M0 ${y}Q${W / 2} ${y + d * 2} ${W} ${y}`); amp[i] *= 0.95; } else if (a) { amp[i] = 0; cuerdas[i].setAttribute('d', `M0 ${y}H${W}`); } });
    anim = vivo ? requestAnimationFrame(mover) : 0;
  }
  Mastil.iniciar = function () {
    Mastil.dibujar(); let ant = null;
    const pos = e => { const r = svg.getBoundingClientRect(); let x = e.clientX - r.left; if (App.datos.zurdo) x = W - x; return { x, y: e.clientY - r.top }; };
    const cercana = y => Math.max(0, Math.min(5, Math.round((H - 24 - y) / ((H - 48) / 5))));
    const tocar = (i, x) => {
      let f = 0; if (x < cuerpo) { while (f < trastes && x > Mastil.xf(f)) f++; if (x < 46) f = 0; } else if (estado.acorde) f = D.forma(estado.acorde).t[i];
      if (f < 0) return; S.nota(D.CUERDAS[i] + f, 0, 0.45); Mastil.vibrar(i);
    };
    svg.addEventListener('pointerdown', e => { const p = pos(e); ant = p; svg.setPointerCapture(e.pointerId); tocar(cercana(p.y), p.x); });
    svg.addEventListener('pointermove', e => { if (!ant) return; const p = pos(e), a = cercana(ant.y), b = cercana(p.y); if (a !== b) { const s = Math.sign(b - a); for (let i = a + s; i !== b + s; i += s) tocar(i, p.x); ant = p; } });
    ['pointerup', 'pointercancel'].forEach(n => svg.addEventListener(n, () => ant = null));
    addEventListener('resize', () => Mastil.dibujar());
  };
})();
