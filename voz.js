/* Voz: cuenta en alto lecciones y prácticas. Son grabaciones (voces.bin) que suenan por un <audio>, igual que los acordes:
   la voz del sistema se queda muda en el iPhone con el interruptor de silencio o el micrófono abierto.
   Mientras habla, el micrófono no evalúa nada (ver bucle en sonido.js), para que la app no se oiga a sí misma. */
(function () {
  'use strict';
  const FR = 22050, Voz = window.Voz = {}, el = Voz.el = new Audio(), hechos = {};
  let turno = 0, cola = [], alFin = null, hablando = false, guiando = false, corre = false, ultima = -1e9, guia = null, seguro, paquete, libre = false, espera = false;
  const avisa = () => document.dispatchEvent(new Event('voz')), ahora = () => performance.now();
  Voz.si = () => !!App.datos.voz;
  Voz.guiando = () => guiando;
  Voz.ocupada = () => hablando || ahora() - ultima < 350;
  Voz.desde = t => hablando || ultima >= t;

  const trae = () => paquete = paquete || fetch('voces.bin').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true); return { b, ini: 4 + n, ind: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) }; }).catch(e => { paquete = null; throw e; });
  const trozo = t => hechos[t] = hechos[t] || trae().then(async p => {
    const q = p.ind[t]; if (!q) { console.warn('Sin voz: ' + t); return new Float32Array(0); }
    const o = new OfflineAudioContext(1, 1, FR), b = p.b.slice(p.ini + q[0], p.ini + q[0] + q[1]); return (await new Promise((ok, mal) => { const r = o.decodeAudioData(b, ok, mal); r && r.catch && r.catch(mal); })).getChannelData(0);
  }).catch(e => { delete hechos[t]; throw e; });
  async function frase(t) {
    const l = await Promise.all(Datos.trozos(t, App.datos.latino).map(trozo)), hueco = 0.07 * FR | 0, x = new Float32Array(l.reduce((s, y) => s + y.length + hueco, 0.1 * FR | 0)); let o = 0.1 * FR | 0;
    l.forEach(y => { x.set(y, o); o += y.length + hueco; }); return x;
  }
  const pon = x => { const v = el.dataset.u; el.src = el.dataset.u = URL.createObjectURL(Sonido.wav(x, FR)); if (v) URL.revokeObjectURL(v); };
  async function habla(t, listo) {
    const mio = turno; hablando = true; let x; try { x = await frase(t); } catch (e) { x = null; } if (mio !== turno) return;
    if (!x) { Voz.callar(); if (!Voz.roto) { Voz.roto = true; avisar('The voice couldn’t load. Check your connection.'); } return; } Voz.roto = false;
    const r = (+App.datos.vozRit || 0.9) / 0.9, fin = () => { if (mio !== turno) return; clearTimeout(seguro); el.onended = null; hablando = false; ultima = ahora(); listo(); };
    pon(x); el.playbackRate = r; el.onended = fin; seguro = setTimeout(fin, x.length / FR / r * 1000 + 2500);
    el.play().catch(e => { if (mio === turno && e.name === 'NotAllowedError') { Voz.callar(); espera = !!guia; } });
  }
  function sigue() {
    const mio = turno, q = cola.shift(); if (!q) { corre = guiando = false; const f = alFin; alFin = null; f && f(); return avisa(); }
    corre = true; q.antes && q.antes(); if (cola[0]) frase(cola[0].v).catch(() => { });
    habla(q.v, () => { q.tras && q.tras(); setTimeout(() => mio === turno && sigue(), q.pausa || 120); });
  }
  Voz.callar = function () { turno++; clearTimeout(seguro); cola = []; espera = false; if (hablando) { ultima = ahora(); el.pause(); } corre = hablando = guiando = false; const f = alFin; alFin = null; f && f(); avisa(); };
  /* Una explicación por partes: [{ v: texto, antes, tras, pausa }]. Queda guardada para «Listen again», salvo si es suelta. */
  Voz.guion = function (l, fin, suelta) { Voz.callar(); if (!suelta) guia = [l, fin]; if (!Voz.si()) return avisa(); cola = [...l]; alFin = fin || null; guiando = true; sigue(); avisa(); };
  Voz.decir = function (t, tras) { Voz.callar(); if (Voz.si()) { cola = [{ v: t, tras }]; sigue(); } else tras && tras(); };
  Voz.sumar = function (t) { if (!Voz.si()) return; cola.push({ v: t }); if (!corre) sigue(); };
  Voz.olvidar = function () { Voz.callar(); guia = null; };
  Voz.barra = () => '<div class="voz"><button data-a="rep">Listen again</button><button data-a="voz" class="enlace"></button></div>';
  document.addEventListener('voz', () => document.querySelectorAll('.voz').forEach(b => {
    const r = b.querySelector('[data-a=rep]'), v = b.querySelector('[data-a=voz]'); r.hidden = !Voz.si() || !guia; r.textContent = guiando ? 'Stop talking' : 'Listen again'; v.textContent = Voz.si() ? 'Voice off' : 'Voice on';
  }));
  /* El iPhone solo deja sonar por su cuenta a un <audio> que ya sonó con un toque. */
  document.addEventListener('click', e => {
    if (libre || !Voz.si() || !e.target.closest('a[href^="#leccion/"], a[href^="#diaria/"], a[href^="#practica/"], .paso, .pie, .voz, [data-vr], [data-pv]')) return;
    libre = true; if (!hablando) { pon(new Float32Array(FR * 0.05 | 0)); el.play().catch(() => { }); } Sonido.desbloquear();
  }, true);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-a=rep]')) return guiando ? Voz.callar() : guia && Voz.guion(...guia);
    if (e.target.closest('[data-a=voz]')) { App.datos.voz = !App.datos.voz; App.guardar(); return App.datos.voz && guia ? Voz.guion(...guia) : Voz.callar(); }
    if (espera && guia && !e.target.closest('a, button, select, input')) Voz.guion(...guia); // el navegador no dejó empezar sin un toque
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) Voz.callar(); });
  Voz.preparar = () => trae().catch(() => { });
})();
