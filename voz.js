/* Voz: lee en alto lecciones y prácticas con la voz del propio dispositivo.
   Mientras habla, el micrófono no evalúa nada (ver bucle en sonido.js), para que la app no se oiga a sí misma. */
(function () {
  'use strict';
  const sy = window.speechSynthesis, Voz = window.Voz = { hay: !!(sy && window.SpeechSynthesisUtterance) };
  let turno = 0, cola = [], alFin = null, hablando = false, guiando = false, corre = false, ultima = -1e9, guia = null, reloj, dicho; // dicho: sin esta referencia Chrome puede perder el aviso de fin
  const avisa = () => document.dispatchEvent(new Event('voz')), ahora = () => performance.now();
  Voz.si = () => Voz.hay && !!App.datos.voz;
  Voz.guiando = () => guiando;
  Voz.ocupada = () => hablando || ahora() - ultima < 350;
  Voz.desde = t => hablando || ultima >= t;

  /* ---------- De texto escrito a texto que suena bien ---------- */
  const TIPO = { '': 'major', m: 'minor', 7: 'seven', m7: 'minor seven', maj7: 'major seven', sus2: 'suspended two', sus4: 'suspended four', add9: 'add nine', dim: 'diminished' };
  const LAT = { C: 'Doh', D: 'Ray', E: 'Mee', F: 'Fah', G: 'Sole', A: 'Lah', B: 'See' };
  Voz.nota = n => (App.datos.latino ? LAT[n[0]] : n[0]) + (n[1] === '#' ? ' sharp' : n[1] === 'b' ? ' flat' : '');
  Voz.ac = n => { const m = /^([A-G][#b]?)(.*)$/.exec(n); return m ? Voz.nota(m[1]) + ' ' + (TIPO[m[2]] || m[2]) : n; };
  const hablable = t => t.replace(/\{([^}]+)\}/g, (_, a) => Voz.ac(a)).replace(/\[([A-G][#b]?)\]/g, (_, a) => Voz.nota(a)).replace(/ \((\d)\)(?=[.,])/g, ', number $1').replace(/ \((\d)\)/g, ', number $1,').replace('4/4', 'four four time').replace(/[“”]/g, '').replace(/×/g, 'cross').replace(/’/g, "'");

  const elige = () => {
    const v = l => (/^en[-_]US/i.test(l.lang) ? 3 : 0) + (l.localService ? 2 : 0) + (/natural|premium|enhanced|samantha|aria|jenny/i.test(l.name) ? 2 : 0) + (l.default ? 1 : 0);
    return sy.getVoices().filter(l => /^en/i.test(l.lang)).sort((a, b) => v(b) - v(a))[0];
  };
  /* Frase por frase: Chrome corta las locuciones largas. Si el navegador no avisa del final, un reloj sigue adelante. */
  function habla(t, listo) {
    const mio = turno, fr = hablable(t).match(/[^.!?]+[.!?]*/g).map(s => s.trim()).filter(s => /\w/.test(s)), r = +App.datos.vozRit || 0.9; let i = 0;
    const sig = () => {
      if (mio !== turno) return; clearTimeout(reloj); if (i >= fr.length) { hablando = false; ultima = ahora(); return listo(); }
      const u = dicho = new SpeechSynthesisUtterance(fr[i++]), v = elige(); let ya = false; if (v) u.voice = v; u.lang = v ? v.lang : 'en-US'; u.rate = r;
      const pasa = () => { if (!ya) { ya = true; sig(); } };
      u.onend = pasa; u.onerror = e => { if (mio !== turno) return; if (e.error === 'not-allowed') Voz.callar(); else pasa(); };
      reloj = setTimeout(() => { if (mio === turno && !ya) { ya = true; sy.cancel(); sig(); } }, 3000 + u.text.length * 130 / r);
      hablando = true; sy.speak(u);
    }; sig();
  }
  function sigue() {
    const mio = turno, q = cola.shift(); if (!q) { corre = guiando = false; const f = alFin; alFin = null; f && f(); return avisa(); }
    corre = true; q.antes && q.antes(); habla(q.v, () => { q.tras && q.tras(); setTimeout(() => mio === turno && sigue(), q.pausa || 120); });
  }
  Voz.callar = function () { turno++; clearTimeout(reloj); cola = []; if (hablando) ultima = ahora(); corre = hablando = guiando = false; if (Voz.hay) sy.cancel(); const f = alFin; alFin = null; f && f(); avisa(); };
  /* Una explicación por partes: [{ v: texto, antes, tras, pausa }]. Queda guardada para «Listen again», salvo si es suelta. */
  Voz.guion = function (l, fin, suelta) { Voz.callar(); if (!suelta) guia = [l, fin]; if (!Voz.si()) return avisa(); cola = [...l]; alFin = fin || null; guiando = true; sigue(); avisa(); };
  Voz.decir = function (t, tras) { Voz.callar(); if (Voz.si()) { cola = [{ v: t, tras }]; sigue(); } else tras && tras(); };
  Voz.sumar = function (t) { if (!Voz.si()) return; cola.push({ v: t }); if (!corre) sigue(); };
  Voz.olvidar = function () { Voz.callar(); guia = null; };
  Voz.barra = () => Voz.hay ? '<div class="voz"><button data-a="rep">Listen again</button><button data-a="voz" class="enlace"></button></div>' : '';
  const pinta = () => document.querySelectorAll('.voz').forEach(b => {
    const r = b.querySelector('[data-a=rep]'), v = b.querySelector('[data-a=voz]'); r.hidden = !Voz.si() || !guia; r.textContent = guiando ? 'Stop talking' : 'Listen again'; v.textContent = Voz.si() ? 'Turn voice off' : 'Turn voice on';
  });
  document.addEventListener('voz', pinta);
  document.addEventListener('click', e => {
    if (e.target.closest('[data-a=rep]')) guiando ? Voz.callar() : guia && Voz.guion(...guia);
    if (e.target.closest('[data-a=voz]')) { App.datos.voz = !App.datos.voz; App.guardar(); App.datos.voz && guia ? Voz.guion(...guia) : Voz.callar(); }
  });
  /* iPhone y iPad solo dejan hablar o sonar por su cuenta si antes hubo un toque. */
  let abierta = false;
  document.addEventListener('click', e => {
    if (!e.target.closest('a[href^="#leccion/"], a[href^="#practica/"], .paso, .voz')) return;
    if (!abierta && Voz.si() && !hablando) { abierta = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; sy.speak(u); }
    if (Voz.si()) Sonido.desbloquear();
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) Voz.callar(); });
  if (Voz.hay) sy.getVoices();
})();
