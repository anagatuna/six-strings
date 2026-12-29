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
  /* En iPhone el sonido de una web calla con el interruptor de silencio, salvo que se declare como reproducción. Eso para la música de otras apps,
     así que se declara solo al tocar un acorde y se suelta al terminar. Llamar desde un toque de la persona. */
  let descanso = 0; const sesion = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) { } };
  S.abrir = function () {
    if (S.soloUno() && !Mic.activo) {
      if (ctx && ctx.state === 'interrupted') { ctx.close().catch(() => { }); ctx = null; } // tras una interrupción no siempre vuelve
      sesion('playback'); reposa(0);
    }
    return S.ctx();
  };
  S.soltar = function () { clearTimeout(descanso); if (!S.soloUno() || Mic.activo) return; if (ctx && ctx.state === 'running') ctx.suspend().catch(() => { }); sesion('auto'); };
  S.grabar = function () { clearTimeout(descanso); if (S.soloUno()) sesion('auto'); }; // con «playback» el micrófono no entra
  function reposa(t) { if (!S.soloUno() || Mic.activo || !navigator.audioSession || navigator.audioSession.type !== 'playback') return; clearTimeout(descanso); descanso = setTimeout(S.soltar, 3500 + Math.max(0, t && ctx ? t - ctx.currentTime : 0) * 1000); }
  S.nota = function (midi, cuando, vol) {
    const c = cuando ? S.ctx() : S.abrir(); reposa(cuando);
    if (!cache[midi]) { const y = M.cuerda(midi, c.sampleRate, 2.6); const b = c.createBuffer(1, y.length, c.sampleRate); b.copyToChannel(y, 0); cache[midi] = b; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = cache[midi]; g.gain.value = vol || 0.5; s.connect(g); g.connect(salida); s.start(cuando || 0); return s;
  };
  let sonando = [];
  S.rasguear = function (acorde, cuando, arriba, tono) {
    const c = cuando ? S.ctx() : S.abrir(), t = cuando || c.currentTime + 0.01;
    sonando.forEach(s => { try { s.stop(t + 0.03); } catch (e) { } }); sonando = [];
    let m = D.midis(acorde).map((v, i) => [v, i]).filter(q => q[0] != null);
    if (arriba) m = m.reverse().slice(0, 4);
    m.forEach(([v], i) => sonando.push(S.nota(v + (tono || 0), t + i * 0.014, arriba ? 0.26 : 0.36)));
    setTimeout(() => m.forEach(([, i], k) => setTimeout(() => Mastil.vibrar(i), k * 14)), Math.max(0, (t - c.currentTime) * 1000));
  };
  S.clic = function (cuando, fuerte) {
    const c = S.ctx(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = fuerte ? 1900 : 1300;
    g.gain.setValueAtTime(fuerte ? 0.35 : 0.2, cuando); g.gain.exponentialRampToValueAtTime(0.001, cuando + 0.04);
    o.connect(g); g.connect(c.destination); o.start(cuando); o.stop(cuando + 0.05);
  };
  /* Pulso con anticipación: prog(paso, tiempoAudio) programa sonido; ver(paso) actualiza la pantalla. */
  S.pulso = function (bpm, div, prog, ver) {
    const c = S.abrir(); let n = 0, t = c.currentTime + 0.15, vivo = true; const o = { bpm };
    const id = setInterval(() => {
      while (vivo && t < c.currentTime + 0.12) {
        const k = n++, tt = t; prog(k, tt); setTimeout(() => vivo && ver(k, tt), Math.max(0, (tt - c.currentTime) * 1000));
        t += 60 / o.bpm / div;
      }
    }, 25);
    o.parar = () => { vivo = false; clearInterval(id); }; return o;
  };

  /* ---------- Micrófono ---------- */
  /* Safari en iPhone y iPad no mezcla el micrófono con el sonido de otra app: si suena Spotify ahí mismo, el micrófono se corta. */
  S.soloUno = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const Mic = window.Mic = { activo: false }; let an, flujo, marco, tiempo, corto; const subs = new Set();
  let base = 0, ultimo = 0;
  Mic.encender = async function () {
    if (Mic.activo) return true; S.grabar();
    try {
      flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, voiceIsolation: false } });
    } catch (e) {
      window.avisar(e.name === 'NotFoundError' ? 'No microphone is connected. Plug one in or use the manual buttons.' : 'The browser blocked the microphone. Allow it from the icon next to the address, then try again.');
      return false;
    }
    Mic.conectar(flujo); return true;
  };
  Mic.conectar = function (f) {
    const c = S.ctx(); an = c.createAnalyser(); an.fftSize = 16384; an.smoothingTimeConstant = 0; c.createMediaStreamSource(f).connect(an);
    marco = new Float32Array(an.frequencyBinCount); tiempo = new Float32Array(16384); corto = new Float32Array(8192);
    Mic.activo = true; Mic.fuente = f; pintar(); setTimeout(bucle, 25);
  };
  Mic.apagar = function () { if (flujo) flujo.getTracks().forEach(t => t.stop()); Mic.activo = false; pintar(); };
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
    if (subs.size) {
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
