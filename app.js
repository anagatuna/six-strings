/* Pantallas, ejercicios, reproductor y progreso. */
(function () {
  'use strict';
  const M = window.Motor, D = window.Datos, S = window.Sonido, vista = document.getElementById('vista');
  const $ = (s, r) => (r || vista).querySelector(s), $$ = (s, r) => [...(r || vista).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let tAviso; const avisar = window.avisar = t => { const a = document.getElementById('aviso'); const ver = v => { if (a.showPopover) { if (a.matches(':popover-open')) a.hidePopover(); if (v) a.showPopover(); } }; a.textContent = t; ver(t); clearTimeout(tAviso); tAviso = setTimeout(() => { a.textContent = ''; ver(false); }, 5000); };

  /* ---------- Datos guardados en este navegador ---------- */
  /* Cada cuenta que entra en este aparato tiene su espacio; el primero no lleva apellido. */
  const CAJA = 'seis-cuerdas' + (() => { try { return JSON.parse(localStorage.getItem('seis-cuerdas-cuenta')).caja || ''; } catch (e) { return ''; } })();
  const inicial = { nivel: null, meta: 10, dias: {}, hechas: {}, latino: false, zurdo: false, cambios: {}, listas: {}, favoritas: {}, filtro: '', voz: true, vozRit: 0.9, musica: '' };
  let datos; try { datos = Object.assign({}, inicial, JSON.parse(localStorage.getItem(CAJA) || '{}')); } catch (e) { datos = { ...inicial }; }
  const guardar = callado => { try { localStorage.setItem(CAJA, JSON.stringify(datos)); if (callado !== true && App.alGuardar) App.alGuardar(); } catch (e) { avisar('Your progress wasn’t saved: the browser is blocking stored data.'); } };
  const LAT = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
  const nom = n => n === 'N' ? '–' : datos.latino ? String(n).replace(/^[A-G]/, l => LAT[l]).replace('b', '♭').replace('#', '♯') : String(n).replace('b', '♭').replace('#', '♯');
  window.App = { datos, nom };
  const dia = d => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const racha = () => { let n = 0; const d = new Date(); if (!(datos.dias[dia(d)] >= 60)) d.setDate(d.getDate() - 1); while (datos.dias[dia(d)] >= 60) { n++; d.setDate(d.getDate() - 1); } return n; };
  let practicando = () => false;
  setInterval(() => { if (practicando() && !document.hidden) { datos.dias[dia()] = (datos.dias[dia()] || 0) + 5; guardar(); } }, 5000);

  let bd; const abrir = () => bd || (bd = new Promise((ok, mal) => { const r = indexedDB.open(CAJA, 1); r.onupgradeneeded = () => r.result.createObjectStore('canciones', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }));
  const op = async (modo, f) => { const b = await abrir(); return new Promise((ok, mal) => { const t = b.transaction('canciones', modo), r = f(t.objectStore('canciones')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => mal(t.error); }); };
  const Biblio = { todas: () => op('readonly', s => s.getAll()), una: id => op('readonly', s => s.get(id)), guardar: c => op('readwrite', s => s.put(c)), borrar: id => op('readwrite', s => s.delete(id)) };

  const NUEVA = 'https://six-strings.altc3456.workers.dev/', mudado = () => location.hostname === 'anagatuna.github.io'; // la dirección de antes solo manda a la nueva

  /* ---------- Piezas ---------- */
  function diagrama(n, mini) {
    const f = D.forma(n); if (!f) return '';
    const ps = f.t.filter(q => q > 0), max = Math.max(...ps, 0), ini = max > 4 ? Math.min(...ps) : 1, x = i => 22 + (datos.zurdo ? 5 - i : i) * 19, y = q => 26 + q * 24;
    let s = '';
    for (let i = 0; i < 6; i++) s += `<path d="M${x(i)} 26V122" stroke="#1d1d1f" stroke-width="${2.2 - i * 0.22}"/>`;
    for (let q = 0; q < 5; q++) s += `<path d="M22 ${y(q)}H117" stroke="#1d1d1f" stroke-width="${q === 0 && ini === 1 ? 5 : 1.2}"/>`;
    if (ini > 1) s += `<text x="${datos.zurdo ? 132 : 9}" y="43" font-size="13" text-anchor="middle" fill="#1d1d1f">${ini}</text>`;
    if (f.cejilla) { const c = f.t.map((q, i) => q === f.cejilla && f.d[i] === 1 ? i : -1).filter(i => i >= 0), a = x(Math.min(...c)), b = x(Math.max(...c)); s += `<rect x="${Math.min(a, b) - 8}" y="${y(f.cejilla - ini) + 4}" width="${Math.abs(a - b) + 16}" height="16" rx="8" fill="#1d1d1f"/>`; }
    f.t.forEach((q, i) => {
      if (q < 1) s += `<text x="${x(i)}" y="17" font-size="14" text-anchor="middle" fill="#1d1d1f">${q < 0 ? '×' : '○'}</text>`;
      else s += `<circle cx="${x(i)}" cy="${y(q - ini) + 12}" r="8.4" fill="#1d1d1f"/><text x="${x(i)}" y="${y(q - ini) + 16.5}" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">${f.d[i] || ''}</text>`;
    });
    return `<svg class="diagrama ${mini ? 'mini' : ''}" viewBox="0 0 140 126" role="img" aria-label="Diagram of ${nom(n)}">${s}</svg>`;
  }
  /* Textos de datos.js: {Em} es un acorde y [E] una nota. */
  const rico = t => esc(t).replace(/\{([^}]+)\}/g, (_, a) => nom(a)).replace(/\[([A-G][#b]?)\]/g, (_, a) => nom(a));
  /* Un dibujo por paso, con flechas para ir a mano. c: { n, ant } si es un acorde. suena(p): ejemplo de ese paso. */
  function escena(o, ps, c, suena) {
    let k = -1; const caja = document.createElement('div'); caja.className = 'escena'; o.append(caja);
    const ver = i => {
      k = i; const p = ps[i]; caja.innerHTML = `<div class="lam">${Dibujo.paso(p || {}, i, ps, c)}</div><div class="pide">${p && p.d ? Dibujo.fichas(p) : `<p>${p ? rico(p.t) : ''}</p>`}</div><div class="mandos"><button data-ps="-1" aria-label="Previous" ${i > 0 ? '' : 'disabled'}>‹</button><span>${ps.map((_, j) => `<i class="${j === i ? 'ya' : ''}"></i>`).join('')}</span><button data-ps="1" aria-label="Next" ${i < ps.length - 1 ? '' : 'disabled'}>›</button></div>`;
    };
    const parte = (p, i) => ({ v: p.v, antes: () => ver(i), tras: () => suena && suena(p), pausa: p.frase ? 3100 : p.d ? 1900 : p.fin || p.ac && !p.mudo || p.nota != null ? 2300 : 700 });
    caja.onclick = e => { const b = e.target.closest('[data-ps]'); if (!b) return; const i = k + +b.dataset.ps; if (!ps[i]) return; if (Voz.si()) Voz.guion(ps.slice(i, i + 1).map(p => parte(p, i)), null, true); else { ver(i); suena && suena(ps[i]); } };
    ver(c ? (Voz.si() ? -1 : 0) : 0); return { ver, partes: ps.map(parte), caja };
  }
  /* Toca una frase una vez y va encendiendo cada nota. pinta(k) la redibuja; con -1, apagada. Devuelve cómo parar los avisos. */
  function tocaFrase(t, bpm, pinta) {
    const l = D.frase(t), dt = 30 / bpm, h = l.map((_, i) => setTimeout(() => pinta(i), 60 + i * dt * 1000)); h.push(setTimeout(() => pinta(-1), 60 + l.length * dt * 1000));
    S.serie(t0 => l.forEach((_, i) => S.paso(l, i, t0 + i * dt, dt)), l.length * dt); return () => h.forEach(clearTimeout);
  }
  const F = D.FRASES, ac = n => `{${n}}`, pideMic = () => Mic.pronto(true) ? [] : [{ v: F.mic }];
  /* tq: el micrófono se abrirá al tocar Start */
  const bMic = tq => `<p class="pidemic" ${tq ? 'data-tq' : ''} ${Mic.pronto(tq) ? 'hidden' : ''}><span>Let me hear you. The sound stays on this device.</span><button data-a="mic">Turn on microphone</button></p>`;
  const opciones = (l, v, f) => l.map(o => `<option value="${esc(o)}" ${String(o) === String(v) ? 'selected' : ''}>${esc(f ? f(o) : o)}</option>`).join('');
  const TODOS = ['', 'm', '7', 'm7', 'maj7', 'sus2', 'sus4', 'add9', 'dim'].flatMap(t => M.NOM.map((_, r) => M.nombre(r, t)));

  /* Cada ejercicio se monta en un nodo y devuelve cómo desmontarlo. */
  const Ej = {
    acorde(n, o, fin) {
      let k = 0, espera = 0, listo = false, mudoHasta = 0; Mastil.poner({ acorde: n });
      const calla = () => mudoHasta = performance.now() + 2800, suena = p => { if (p.no) return; calla(); if (p.fin) return S.rasguear(n); const m = D.midis(n); S.serie(t => p.c.forEach((c, i) => S.nota(m[c], t + i * 0.3, 0.45)), p.c.length * 0.3); };
      const E = escena(o, D.pasos(n), { n }, suena);
      o.insertAdjacentHTML('beforeend', `<div class="golpes"><i></i><i></i><i></i></div><p class="oido" aria-live="polite"></p><div class="fila"><button data-oir>Hear it</button><button data-hecho>Mark as done</button></div>${bMic()}`);
      const oido = $('.oido', o), acaba = () => { if (listo) return; listo = true; oido.className = 'oido si'; oido.textContent = 'Great, you’ve got it!'; Mic.pausar(); Voz.decir(F.logrado); fin && fin(); };
      $('[data-oir]', o).onclick = () => { Voz.callar(); S.rasguear(n); calla(); }; $('[data-hecho]', o).onclick = acaba;
      Voz.guion([{ v: F.acorde + ac(n) }, ...E.partes, { v: F.ahora }, ...pideMic()]); Mic.usar();
      return Mic.escuchar(e => {
        if (listo || Voz.guiando() || e.ahora < mudoHasta) return; if (e.golpe) espera = 1;
        if (espera && e.desde > 260 && e.nivel > 0.003) {
          const r = M.coincide(Mic.croma(), n);
          if (r.ok) { espera = 0; $$('.golpes i', o)[k++].className = 'si'; oido.className = 'oido si'; oido.textContent = 'That’s ' + nom(n); if (k === 3) acaba(); else Voz.decir(k === 1 ? F.bien : F.otra); }
          else if (e.desde > 600) { espera = 0; oido.className = 'oido no'; const otro = r.oido && r.oido !== n; oido.textContent = otro ? `I hear ${nom(r.oido)}` : 'Not clear. Try string by string.'; Voz.decir(otro ? F.oigo + ac(r.oido) + F.revisa : F.zumba); }
        }
      });
    },
    cambio(a, b, o, fin) {
      let dichos = {}, id = 0, n = 0, obj = a, t0 = 0, mano; const clave = [a, b].join('-');
      const E = escena(o, D.movimiento(a, b), { n: b, ant: a }, p => p.fin && S.rasguear(b)), grande = x => { E.caja.innerHTML = `<div class="lam">${Dibujo.paso({}, null, D.pasos(x), { n: x })}</div>`; };
      o.insertAdjacentHTML('beforeend', `<div class="marcador"><p class="oido" data-t></p><div><div class="cifra" data-n>0</div><p>changes <span class="suave" data-r></span></p></div></div><div class="fila"><button class="primario" data-ir>Start</button><button data-mano>Count a change</button></div>${bMic(1)}`);
      const rec = () => $('[data-r]', o).textContent = datos.cambios[clave] ? `(best ${datos.cambios[clave]})` : ''; rec(); Mastil.poner({ acorde: a });
      Voz.guion([{ v: F.cambio + ac(a) + F.a + ac(b), tras: () => S.rasguear(a), pausa: 2000 }, ...E.partes, { v: F.cuando }, ...pideMic()]);
      const suma = () => { if (!id) return; n++; obj = obj === a ? b : a; grande(obj); $('[data-n]', o).textContent = n; Mastil.poner({ acorde: obj }); };
      const parar = () => { clearInterval(id); id = 0; Mic.pausar(); $('[data-ir]', o).textContent = 'Go again'; $('[data-t]', o).textContent = 'Time’s up.'; Voz.decir(F.tiempo + Math.min(n, 80) + (n > (datos.cambios[clave] || 0) ? F.mejor : '')); if (n > (datos.cambios[clave] || 0)) { datos.cambios[clave] = n; guardar(); rec(); } if (n) fin && fin(); };
      $('[data-ir]', o).onclick = () => { Mic.usar(true); clearInterval(id); id = 0; n = 0; dichos = {}; Mastil.poner({ acorde: a }); $('[data-t]', o).textContent = 'Get ready.'; Voz.decir(F.lista + ac(a) + F.ya, empieza); obj = a; $('[data-n]', o).textContent = 0; grande(a); };
      const empieza = () => { n = 0; obj = a; $('[data-n]', o).textContent = 0; t0 = Date.now(); id = setInterval(() => { const q = 60 - Math.floor((Date.now() - t0) / 1000); $('[data-t]', o).textContent = `${Math.max(0, q)} s left`; if ((q === 30 || q === 10) && !dichos[q]) { dichos[q] = 1; Voz.decir(q === 30 ? F.mitad : F.diez); } if (q <= 0) parar(); }, 200); };
      $('[data-mano]', o).onclick = suma;
      addEventListener('keydown', mano = e => { if (e.code === 'Space' && id && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); suma(); } });
      const off = Mic.escuchar(e => { if (id && e.nivel > 0.004 && e.desde > 180 && M.coincide(Mic.croma(), obj).ok) suma(); });
      return () => { clearInterval(id); off(); Mic.pausar(); removeEventListener('keydown', mano); };
    },
    rasgueo(pid, bpm, ac, o, fin, modo) {
      let p = D.PATRONES.find(x => x.id === pid), pulso, vueltas = 0, marcas = [], golpes = [], son = true, desde = 0, va = 0;
      const fl = (c, i) => c === '-' ? '<svg viewBox="0 0 26 60"><path d="M9 30h8" stroke="#707070" stroke-width="2"/></svg>' : `<svg viewBox="0 0 26 60" ${c === 'U' ? 'style="transform:rotate(180deg)"' : ''}><path d="M13 3V50M4 40l9 13 9-13" fill="none" stroke="#1d1d1f" stroke-width="${i % 2 ? 2.5 : 4}"/></svg>`;
      const pinta = () => { $('.patron', o).innerHTML = [...p.p].map((c, i) => `<div aria-label="${c === 'A' ? 'down' : c === 'U' ? 'up' : 'don’t play'}">${fl(c, i)}${i % 2 ? '&' : i / 2 + 1}<small></small></div>`).join(''); };
      const luz = i => $$('.patron > div', o).forEach((d, j) => d.className = i != null && (j === i || j === i + 1) ? 'ya' : '');
      const explica = () => Voz.guion([{ v: F.patron }, ...D.cuenta(p.p).map(c => ({ v: c.v, antes: () => luz(c.i), pausa: 250 })), { v: F.entra, antes: () => luz() }, ...pideMic()], () => pulso || luz());
      o.innerHTML = `${modo ? '<h2>Muted strums</h2><p class="suave">Rest your fingers on the strings. Don’t press.</p>' : ''}<div class="fila"><label>Pattern <select data-p>${D.PATRONES.map(x => `<option value="${x.id}" ${x.id === pid ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label><label>Chord <select data-ac>${opciones(['Em', 'Am', 'G', 'C', 'D', 'A', 'E'], ac, nom)}</select></label><label>Speed <input type="range" min="40" max="160" value="${bpm}" data-bpm><output>${bpm}</output> bpm</label></div><div class="patron"></div><p class="oido" aria-live="polite"></p><div class="fila"><button class="primario" data-ir>Start</button><label><input type="checkbox" checked data-son>Play along with me</label></div><p class="suave" style="margin-top:1rem">Wear headphones, so I hear you and not the metronome.</p>${bMic(1)}`;
      pinta(); Mastil.poner({ acorde: ac }); explica();
      const parar = () => { va = 0; Mic.pausar(); pulso && pulso.parar(); pulso = null; $('[data-ir]', o).textContent = 'Start'; $$('.patron .ya', o).forEach(x => x.className = ''); };
      const evaluar = () => {
        if (!golpes.length || !marcas.length || Voz.desde(desde)) return; const dif = golpes.map(g => { let b = 1e9; marcas.forEach(m => { if (Math.abs(g - m) < Math.abs(b)) b = g - m; }); return b; }).filter(d => Math.abs(d) < 260);
        if (dif.length < 3) return; const s = [...dif].sort((x, y) => x - y), med = s[s.length >> 1], err = dif.reduce((x, d) => x + Math.abs(d - med), 0) / dif.length;
        const q = $('.oido', o); q.className = 'oido ' + (err < 45 ? 'si' : 'no'); q.textContent = `${golpes.length} of ${marcas.length} strums. ` + (err < 25 ? 'Very steady timing.' : err < 45 ? 'Good timing.' : 'Some strums are early or late. Slow down a little.');
        return err < 25 ? F.firme : err < 45 ? F.buen : F.despacio;
      };
      $('[data-ir]', o).onclick = async () => {
        if (pulso || va) return parar(); Voz.callar(); $('[data-ir]', o).textContent = 'Stop'; const yo = va = {}; await Mic.usar(true); if (va !== yo) return; vueltas = 0; marcas = []; golpes = [];
        pulso = S.pulso(bpm, 2, (k, t) => { const i = k % 8, c = p.p[i]; if (i % 2 === 0) S.clic(t, i === 0); if (k >= 8 && son && c !== '-') S.rasguear(ac, t, c === 'U', 0, modo); }, k => {
          const i = k % 8; if (k === 0) { $('.oido', o).className = 'oido'; $('.oido', o).textContent = 'One bar of count-in, then you’re on.'; } if (k === 8) $('.oido', o).textContent = 'Now.';
          $$('.patron > div', o).forEach((d, j) => d.className = j === i ? 'ya' : '');
          if (k >= 8 && i === 0) { if (k > 8) { vueltas++; const r = evaluar(); marcas = marcas.slice(-1); golpes = []; if (vueltas % 4 === 0 && (r || vueltas === 4)) Voz.decir(r || F.cuatro); } desde = performance.now(); if (vueltas === 4) fin && fin(); }
          if (k >= 8 && p.p[i] !== '-') marcas.push(performance.now());
        });
      };
      $('[data-bpm]', o).oninput = e => { bpm = +e.target.value; $('output', o).textContent = bpm; if (pulso) pulso.bpm = bpm; };
      $('[data-p]', o).onchange = e => { parar(); p = D.PATRONES.find(x => x.id === e.target.value); pinta(); explica(); };
      $('[data-ac]', o).onchange = e => { ac = e.target.value; Mastil.poner({ acorde: ac }); };
      $('[data-son]', o).onchange = e => { son = e.target.checked; if (pulso) pulso.rehacer(); };
      const off = Mic.escuchar(e => { if (pulso && e.golpe) golpes.push(e.ahora); });
      return () => { parar(); off(); };
    },
    progresion(as, bpm, o, fin) {
      let pulso, idx = -1, bien = {}, oidos = {}, va = 0; const RONDAS = 3;
      o.innerHTML = `<div class="fila"><label>Speed <input type="range" min="40" max="140" value="${bpm}" data-bpm><output>${bpm}</output> bpm</label><button class="primario" data-ir>Start</button></div><div class="compases">${as.map(a => `<div>${esc(nom(a))}<small></small></div>`).join('')}</div><p class="oido" aria-live="polite">Three rounds, four beats per chord.</p><div class="ejercicio">${[...new Set(as)].map(a => `<div><h3>${esc(nom(a))}</h3>${diagrama(a, 1)}</div>`).join('')}</div>${bMic(1)}`;
      Mastil.poner({ acorde: as[0] }); const c = $$('.compases div', o), q = $('.oido', o);
      Voz.guion([{ v: F.progresion }, ...as.map((a, i) => ({ v: ac(a), antes: () => c.forEach((d, j) => d.classList.toggle('ya', i === j)), tras: () => S.rasguear(a), pausa: 1700 })), { v: F.aviso, antes: () => c.forEach(d => d.classList.remove('ya')) }, ...pideMic()], () => pulso || c.forEach(d => d.classList.remove('ya')));
      const cerrar = i => { if (i < 0 || !Mic.activo) return; const d = c[i % as.length]; d.className = bien[i] ? 'si' : 'no'; $('small', d).textContent = bien[i] ? 'Good' : oidos[i] ? 'Heard ' + nom(oidos[i]) : 'Not heard'; };
      const parar = () => { va = 0; Mic.pausar(); pulso && pulso.parar(); pulso = null; idx = -1; c.forEach(d => d.classList.remove('ya')); $('[data-ir]', o).textContent = 'Start'; };
      $('[data-ir]', o).onclick = async () => {
        if (pulso || va) { Voz.callar(); return parar(); } Voz.callar(); bien = {}; oidos = {}; idx = -1; $('[data-ir]', o).textContent = 'Stop'; c.forEach(d => { d.className = ''; $('small', d).textContent = ''; }); const yo = va = {}; await Mic.usar(true); if (va !== yo) return;
        pulso = S.pulso(bpm, 1, (k, t) => S.clic(t, k % 4 === 0), k => {
          if (k === 1) Voz.decir(ac(as[0])); if (k < 4) { q.className = 'oido'; q.textContent = 'Starting in ' + (4 - k); return; }
          const n = Math.floor((k - 4) / 4);
          if ((k - 4) % 4 === 2 && n + 1 < as.length * RONDAS) Voz.decir(ac(as[(n + 1) % as.length]));
          if ((k - 4) % 4 === 0) {
            cerrar(idx); idx = n;
            if (n === as.length * RONDAS) { const b = Object.keys(bien).length, t = as.length * RONDAS, oia = Mic.activo; parar(); q.className = 'oido si'; q.textContent = oia ? `Done: ${b} of ${t} chords on time.` : 'Done.'; Voz.decir(oia ? F.hecho + b : F.fin); fin && fin(); return; }
            c.forEach((d, i) => d.classList.toggle('ya', i === n % as.length)); q.textContent = `Round ${Math.floor(n / as.length) + 1} of ${RONDAS}`; Mastil.poner({ acorde: as[n % as.length] });
          }
        });
      };
      $('[data-bpm]', o).oninput = e => { bpm = +e.target.value; $('output', o).textContent = bpm; if (pulso) pulso.bpm = bpm; };
      const off = Mic.escuchar(e => { if (idx < 0 || bien[idx] || e.nivel < 0.004 || e.desde < 200) return; const r = M.coincide(Mic.croma(), as[idx % as.length]); if (r.ok) { bien[idx] = 1; $('small', c[idx % as.length]).textContent = 'Good'; } else if (r.oido) oidos[idx] = r.oido; });
      return () => { parar(); off(); };
    },
    escala(r, e, a, b, o, fin) {
      const ns = []; D.CUERDAS.forEach((m, c) => { for (let f = a; f <= b; f++) { const g = ((m + f - r) % 12 + 12) % 12; if (D.ESCALAS[e].includes(g)) ns.push({ c, f, m: m + f, r: g === 0, t: nom(M.NOM[(m + f) % 12]) }); } });
      ns.sort((x, y) => x.m - y.m); const uni = ns.filter((n, i) => !i || ns[i - 1].m !== n.m); let i = 0, veces = 0, prueba = [];
      o.innerHTML = `<div class="ejercicio"><div class="objetivo"></div><div class="donde"></div></div><p class="suave" data-d></p><p class="oido" aria-live="polite"></p><div><div><div class="fila"><button data-oir>Hear the scale</button><button data-sig>Next note</button></div></div></div>${bMic()}`;
      const dedo = n => n.f && a && b - a < 4 ? n.f - a + 1 : 0, donde = n => dedo(n) ? D.sitio({ d: dedo(n), f: n.f, c: [n.c] }) : `String ${6 - n.c}, ${n.f ? 'fret ' + n.f : 'open'}.`, son = n => `[${M.NOM[n.m % 12]}]|` + donde(n);
      const ver = () => { const n = uni[i]; $('.objetivo', o).textContent = n.t; $('.donde', o).innerHTML = Dibujo.fichas({ d: dedo(n) || '–', f: n.f, c: [n.c] }); $('[data-d]', o).textContent = `Note ${i + 1} of ${uni.length}`; Mastil.poner({ notas: ns.map(x => ({ ...x, t: x === n ? '●' : x.t })) }); };
      const sig = () => { veces = 0; if (++i >= uni.length) { i = 0; $('.oido', o).className = 'oido si'; $('.oido', o).textContent = 'Scale complete.'; ver(); Voz.decir(F.completa); return fin && fin(); } ver(); Voz.decir(son(uni[i])); }; ver();
      Voz.guion([{ v: F.escala }, { v: son(uni[0]), tras: () => S.nota(uni[0].m, 0, 0.5), pausa: 1500 }, ...pideMic()]); Mic.usar();
      let mudo = 0; $('[data-sig]', o).onclick = sig;
      $('[data-oir]', o).onclick = () => { Voz.callar(); prueba.forEach(clearTimeout); S.serie(t => uni.forEach((n, k) => S.nota(n.m, t + k * 0.32, 0.45)), uni.length * 0.32); prueba = uni.map((n, k) => setTimeout(() => Mastil.vibrar(n.c), k * 320)); mudo = performance.now() + uni.length * 320 + 1500; };
      const off = Mic.escuchar(q => { if (Voz.guiando() || q.ahora < mudo || q.nivel < 0.005) return; const h = Mic.altura(); if (h && h.midi === uni[i].m) { if (++veces > 3) { $('.oido', o).className = 'oido si'; $('.oido', o).textContent = 'Good'; sig(); } } else veces = 0; });
      return () => { off(); prueba.forEach(clearTimeout); };
    },
    /* Frase en tablatura con metrónomo: dos vueltas con la app y dos a solas, donde cuenta las notas que oye. */
    frase(p, o, fin) {
      const l = D.frase(p.n), una = l.map(q => q && q.length === 1 && q[0].m !== 'x' ? D.CUERDAS[q[0].c] + q[0].f + (q[0].m === 'b' ? 2 : 0) : null), total = una.filter(x => x != null).length * 2; let bpm = p.bpm, pulso, va = 0, k0 = -1, oidas = new Set(), para = () => { };
      const ver = k => { const c = $('.lam', o); if (c) c.innerHTML = Dibujo.frase(p.n, k, p.pie); };
      o.innerHTML = `${p.t ? `<h2>${esc(p.t)}</h2>` : ''}${p.v && !Voz.si() ? `<p class="suave">${rico(p.v)}</p>` : ''}<div class="lam baja-f">${Dibujo.frase(p.n, null, p.pie)}</div>${p.ac ? `<div class="puesto"><span>Hold <strong>${esc(nom(p.ac))}</strong></span>${diagrama(p.ac, 1)}</div>` : ''}<p class="oido" aria-live="polite"></p><div class="fila"><button class="primario" data-ir>Start</button><button data-oir>Hear it</button><label>Speed <input type="range" min="35" max="140" value="${bpm}" data-bpm><output>${bpm}</output> bpm</label></div>${bMic(1)}`;
      const q = $('.oido', o), di = (x, k) => { q.className = 'oido ' + (k || ''); q.textContent = x; };
      const oir = () => { para(); para = tocaFrase(p.n, bpm, ver); };
      const parar = () => { va = 0; k0 = -1; Mic.pausar(); pulso && pulso.parar(); pulso = null; $('[data-ir]', o).textContent = 'Start'; ver(-1); };
      Voz.guion([...(p.v ? [{ v: p.v }] : []), { v: F.oye, tras: oir, pausa: l.length * 30000 / bpm + 700 }, { v: F.solo }, ...pideMic()]);
      $('[data-oir]', o).onclick = () => { Voz.callar(); if (pulso || va) parar(); oir(); };
      $('[data-ir]', o).onclick = async () => {
        if (pulso || va) return parar(); Voz.callar(); para(); $('[data-ir]', o).textContent = 'Stop'; const yo = va = {}; await Mic.usar(true); if (va !== yo) return; oidas = new Set(); const N = l.length;
        pulso = S.pulso(bpm, 2, (k, t) => { if (k % 2 === 0) S.clic(t, k % 8 === 0); if (k >= 8 && k < 8 + N * 2) S.paso(l, (k - 8) % N, t, 30 / bpm); }, k => {
          if (k < 8) { if (k % 2 === 0) di('Starting in ' + (4 - k / 2)); return; } const n = k - 8, r = Math.floor(n / N); k0 = n;
          if (n === N * 4) { const mic = Mic.activo && total; parar(); di(mic ? `Done. I heard ${oidas.size} of ${total} notes.` : 'Done.', 'si'); Voz.decir(F.bis); fin && fin(); return; }
          ver(n % N); if (n % N === 0) di(r < 2 ? `Round ${r + 1} of 4, with me` : `Round ${r + 1} of 4, on your own`);
        });
      };
      $('[data-bpm]', o).oninput = e => { bpm = +e.target.value; $('output', o).textContent = bpm; if (pulso) pulso.bpm = bpm; };
      /* El micrófono llega algo tarde: también vale la nota del paso anterior. */
      const off = Mic.escuchar(e => { if (k0 < l.length * 2 || e.nivel < 0.004) return; const h = Mic.altura(); if (!h) return; for (const k of [k0, k0 - 1]) if (k >= l.length * 2 && !oidas.has(k) && una[k % l.length] === h.midi) { oidas.add(k); break; } });
      return () => { para(); parar(); off(); };
    },
    /* Suena un acorde y hay que decir cuál es. */
    oido(as, o, fin) {
      const RONDAS = 6; let n = 0, bien = 0, cual = '', ultimo = '', libre = false, t = 0;
      o.innerHTML = `<div class="avance"><span class="suave" data-n></span></div><div class="fila"><button class="primario" data-oir>Hear it again</button></div><div class="oidos">${as.map(a => `<button data-e="${esc(a)}">${esc(nom(a))}${diagrama(a, 1)}</button>`).join('')}</div><p class="oido" aria-live="polite"></p>`;
      const q = $('.oido', o), bs = $$('[data-e]', o), suena = () => S.rasguear(cual);
      const otra = () => { const l = as.filter(a => a !== ultimo); ultimo = cual = l[Math.random() * l.length | 0]; libre = true; bs.forEach(b => b.className = ''); q.className = 'oido'; q.textContent = 'Which one is it?'; $('[data-n]', o).textContent = `Chord ${n + 1} of ${RONDAS}`; suena(); };
      const empieza = () => { if (!o.isConnected || cual) return; otra(); };
      $('[data-oir]', o).onclick = () => { if (!cual) { Voz.callar(); empieza(); } else if (libre || n >= RONDAS) suena(); };
      bs.forEach(b => b.onclick = () => {
        if (n >= RONDAS) return S.rasguear(b.dataset.e); if (!libre) return; libre = false; const si = b.dataset.e === cual; if (si) bien++; b.className = si ? 'si' : 'no'; bs.find(x => x.dataset.e === cual).classList.add('si'); q.className = 'oido ' + (si ? 'si' : 'no'); q.textContent = si ? 'Yes, that’s it.' : 'It was ' + nom(cual) + '.'; n++;
        const sigue = () => { clearTimeout(t); t = setTimeout(() => { if (!o.isConnected) return; if (n < RONDAS) return otra(); q.className = 'oido si'; q.textContent = `${bien} of ${RONDAS} right.`; if (bien > 3) Voz.decir(F.oidos); fin && fin(); }, 500); };
        Voz.decir(si ? F.eso : F.era + ac(cual), sigue);
      });
      $('[data-n]', o).textContent = `Chord 1 of ${RONDAS}`; Voz.guion([{ v: F.oido }], () => setTimeout(empieza, 250)); if (!Voz.si()) setTimeout(empieza, 400); return () => { clearTimeout(t); n = RONDAS; cual = 'x'; };
    },
    afinar(o, fin, notas) {
      const CU = notas || D.CUERDAS, A = M.afinador(CU), quieto = 'Play one string.';
      /* La aguja nunca se queda pegada: hasta 50 cents es proporcional y más allá se comprime. */
      const giro = c => { const a = Math.abs(c); return Math.sign(c) * (a <= 50 ? a * 0.74 : 37 + 16 * (1 - Math.exp((50 - a) / 180))); };
      let meta = null, pos = 0, mudo = 0, vivo = true, corte = false, visto0 = '', t0 = 0, dicho = '', tDicho = 0, frase = '', tFrase = 0;
      /* En una lección dice en alto lo mismo que se ve, cuando lleva un momento igual. */
      const cuenta = (x, t) => { if (!fin) return; if (x !== visto0) { visto0 = x; t0 = t; } if (t - t0 > 600 && (x !== dicho || t - tDicho > 5000)) { dicho = x; tDicho = t; Voz.decir(/low/.test(x) ? F.bajo : F.alto); } };
      const punta = (g, r) => { const a = g / 57.3; return `${(280 + r * Math.sin(a)).toFixed(1)} ${(334 - r * Math.cos(a)).toFixed(1)}`; };
      const clavija = i => `<button data-c="${i}" aria-label="String ${6 - i}, ${esc(nom(M.NOM[CU[i] % 12]))}" aria-pressed="false"><b>${esc(nom(M.NOM[CU[i] % 12]))}</b><small>${6 - i}</small></button>`;
      const lados = datos.zurdo ? [[3, 4, 5], [2, 1, 0]] : [[2, 1, 0], [3, 4, 5]];
      o.innerHTML = `<svg class="dial" viewBox="0 0 560 262" role="img" aria-label="Tuning meter"><path d="M${punta(-53, 250)}A250 250 0 0 1 ${punta(53, 250)}" fill="none" stroke="#d6d6d6" stroke-width="14" stroke-linecap="round"/><path d="M${punta(giro(-5), 250)}A250 250 0 0 1 ${punta(giro(5), 250)}" fill="none" stroke="#1f7a37" stroke-width="14"/>${[-50, -40, -30, -20, -10, 10, 20, 30, 40, 50].map(c => `<path d="M${punta(giro(c), 232)}L${punta(giro(c), c % 50 ? 222 : 212)}" stroke="#86868b" stroke-width="2"/>`).join('')}<text x="62" y="222" text-anchor="middle" font-size="30" fill="#6a6a6e">♭</text><text x="498" y="222" text-anchor="middle" font-size="30" fill="#6a6a6e">♯</text><path data-aguja d="M280 206V78" stroke="#0071e3" stroke-width="7" stroke-linecap="round" opacity=".2"/><text class="nota" x="280" y="256" text-anchor="middle" fill="#1d1d1f">–</text></svg><div class="llena" aria-hidden="true"><i></i></div><p class="cts" aria-hidden="true"></p><p class="oido" aria-live="polite">${quieto}</p>
        <div class="pala"><div>${lados[0].map(clavija).join('')}</div><svg viewBox="0 0 120 190" aria-hidden="true"><path d="M14 14Q60 -4 106 14L100 150L88 188H32L20 150Z" fill="#5b3a2c"/><rect x="30" y="178" width="60" height="10" rx="2" fill="#ece7d5"/>${[0, 1, 2, 3, 4, 5].map(i => { const iz = i < 3, y = 32 + (iz ? 2 - i : i - 3) * 62 * 0.86, x = iz ? 34 : 86, z = 37 + i * 9.2; const X = v => datos.zurdo ? 120 - v : v; return `<path data-s="${i}" d="M${X(z)} 178L${X(x)} ${y}" stroke="${i < 3 ? '#d8b679' : '#e3e7e6'}" stroke-width="${(3.4 - i * 0.4).toFixed(1)}"/><circle cx="${X(x)}" cy="${y}" r="6.500" fill="#c9ccc5" stroke="#1d1d1f" stroke-width="1.500"/>`; }).join('')}</svg><div>${lados[1].map(clavija).join('')}</div></div>
        <label class="sw auto"><span>Find the string by itself</span><input type="checkbox" role="switch" data-auto checked></label><p class="suave">Tap a string to hear its note.</p>${bMic()}${fin ? '<div class="apila"><button data-hecho>It’s in tune</button></div>' : ''}`;
      Mastil.poner({ notas: CU.map((m, c) => ({ c, f: 0, t: nom(M.NOM[m % 12]) })) });
      const ag = $('[data-aguja]', o), q = $('.oido', o), cts = $('.cts', o), barra = $('.llena i', o), au = $('[data-auto]', o), di = (x, k) => { if (q.textContent !== x) q.textContent = x; q.className = 'oido ' + (k || ''); };
      const marca = () => { const i = A.obj == null ? -1 : CU.indexOf(A.obj); $$('[data-c]', o).forEach(b => { const m = CU[+b.dataset.c]; b.classList.toggle('lista-c', A.listas.has(m)); b.classList.toggle('suena', +b.dataset.c === i); b.setAttribute('aria-pressed', A.fija === m); }); $$('[data-s]', o).forEach(p => p.classList.toggle('suena', +p.dataset.s === i)); };
      const limpia = x => { A.limpia(); meta = null; barra.style.width = 0; cts.textContent = ''; ag.setAttribute('opacity', .2); di(x || quieto); };
      /* Tocar una clavija la hace sonar y se queda con ella; tocarla otra vez, o el interruptor, vuelve a buscar sola. */
      const fijar = i => { A.fija = i == null ? null : CU[i]; A.obj = A.fija; au.checked = i == null; limpia(i == null ? quieto : 'Listen, then play your string.'); $('.nota', o).textContent = i == null ? '–' : nom(M.NOM[CU[i] % 12]); marca(); };
      $$('[data-c]', o).forEach(b => b.onclick = () => { const i = +b.dataset.c; if (A.fija === CU[i]) return fijar(null); fijar(i); S.nota(CU[i], 0, 0.6); Mastil.vibrar(i); mudo = performance.now() + 1800; });
      au.onchange = () => { if (au.checked) fijar(null); else { const i = A.obj == null ? 0 : CU.indexOf(A.obj); fijar(i); di('Now only string ' + (6 - i) + '.'); } };
      if (fin) { $('[data-hecho]', o).onclick = fin; Voz.guion([{ v: F.afinar }, { v: F.clavija }, ...pideMic()]); }
      const mueve = () => { if (!vivo) return; if (meta != null) { pos += (giro(meta) - pos) * 0.16; ag.setAttribute('transform', `rotate(${pos.toFixed(2)} 280 334)`); } requestAnimationFrame(mueve); }; mueve(); Mic.usar();
      const off = Mic.escuchar(e => {
        if (Mic.cortado()) { S.ctx(); if (!corte) { corte = e.ahora; } else if (e.ahora - corte > 1500 && !$('[data-rein]', o)) { di('The microphone is cut off. Pause Spotify or any other sound, then restart it.', 'no'); q.insertAdjacentHTML('afterend', '<button data-rein>Restart microphone</button>'); $('[data-rein]', o).onclick = async x => { x.currentTarget.remove(); corte = false; Mic.pausar(); await new Promise(r => setTimeout(r, 60)); if (await Mic.usar(true, true)) di(quieto); }; } return; }
        if (corte) { corte = false; const b = $('[data-rein]', o); if (b) { b.remove(); di(quieto); } }
        if (Voz.guiando() || e.ahora < mudo) return; const antes = A.obj, r = A.oye(e.desde > 70 ? Mic.altura() : null, e.ahora, e.desde);
        if (r === 'nada') return; if (r === 'calla') { ag.setAttribute('opacity', .25); frase = ''; di(A.obj != null && A.listas.has(A.obj) ? 'Now play the next string.' : 'Play the string again.'); return; }
        const c = A.cents, cr = Math.round(c), a = Math.abs(c), i = CU.indexOf(A.obj), s = 6 - i, ya = A.listas.has(A.obj); if (meta == null || antes !== A.obj) pos = giro(c); meta = c;
        ag.setAttribute('opacity', 1); ag.setAttribute('stroke', A.bien ? '#1f7a37' : '#0071e3'); $('.nota', o).textContent = nom(M.NOM[A.obj % 12]); cts.textContent = (cr > 0 ? '+' : '') + cr + ' cents'; barra.style.width = (ya ? 100 : A.parte * 100) + '%'; marca();
        const x = A.bien ? (ya ? `String ${s} is in tune` : 'Good. Keep it ringing') : `${c < 0 ? 'Too low. Tighten' : 'Too high. Loosen'} string ${s} ${a > 60 ? 'a lot' : a > 15 ? 'a bit' : 'very slightly'}`;
        /* El consejo no parpadea: cambia si lleva un momento siendo otro. */
        if (x !== frase) { frase = x; tFrase = e.ahora; } if (e.ahora - tFrase > 180 || r === 'lista') { di(x, A.bien ? 'si' : 'no'); if (!A.bien) cuenta(x, e.ahora); }
        if (r === 'lista') { if (fin) { visto0 = dicho = ''; const f = [0, 1, 2, 3, 4, 5].find(j => !A.listas.has(CU[j])); Voz.decir(F.afinada + (f == null ? F.seis : F.sigue + (6 - f))); } if (A.listas.size === new Set(CU).size) { if (fin) fin(); else di('All six strings are in tune.', 'si'); } }
      });
      return () => { vivo = false; off(); };
    }
  };

  /* ---------- Pantallas ---------- */
  const lecciones = D.UNIDADES.flatMap(u => u.l), P = {};
  const EJER = { acorde: ['One chord', 'Hold a chord and check it sounds clean'], cambio: ['Chord changes', 'How many can you do in a minute?'], rasgueo: ['Strumming', 'Patterns with a metronome'], progresion: ['Progressions', 'Four chords in time'], escala: ['Scales', 'Play notes one by one'] };
  const pesta = k => `<div class="seg" role="group" aria-label="Learn"><a href="#lecciones" ${k ? '' : 'aria-current="page"'}>Lessons</a><a href="#practica" ${k ? 'aria-current="page"' : ''}>Practice</a></div>`;
  P.hoy = function () {
    const sig = lecciones.find(l => !datos.hechas[l.id]), min = Math.floor((datos.dias[dia()] || 0) / 60), r = racha(), n = Object.keys(datos.hechas).length;
    if (datos.nivel == null) {
      Mastil.poner({ acorde: 'G' });
      vista.innerHTML = `<h1 class="grande">Slide your finger across the strings</h1><p>That’s ${esc(nom('G'))}. In a few days you’ll play it on your own guitar.</p><h2>Have you played before?</h2><ul class="lista"><li><button class="renglon" data-nivel="0"><strong>Never</strong></button></li><li><button class="renglon" data-nivel="1"><strong>I know a few chords</strong></button></li><li><button class="renglon" data-nivel="2"><strong>I can play songs</strong></button></li></ul>`;
      $$('[data-nivel]').forEach(b => b.onclick = () => { datos.nivel = +b.dataset.nivel; lecciones.slice(0, [0, 4, 9][datos.nivel]).forEach(l => datos.hechas[l.id] = datos.hechas[l.id] || 'saltada'); guardar(); dispatchEvent(new Event('hashchange')); }); return;
    }
    vista.innerHTML = `<h1>What do you want to play?</h1>${mudado() ? `<div class="tarjeta"><h3>Six Strings has a new address</h3><p>Open it, add it to your Home Screen and sign in with Google.</p><a class="boton primario" href="${NUEVA}">Open new address</a></div>` : ''}<div class="portada"></div><div class="diarias"></div>
      <div class="dos"><section><h2>${n ? 'Your next lesson' : 'Start here'}</h2><div class="tarjeta"><h3>${sig ? esc(sig.t) : 'You’ve finished every lesson'}</h3><p class="suave">${sig ? `${sig.p.length} short steps` : 'Keep going with your songs.'}</p><progress max="${lecciones.length}" value="${n}" aria-label="Lessons done"></progress><p class="nota suave">${n} of ${lecciones.length} lessons done</p><a class="boton primario" href="${sig ? '#leccion/' + sig.id : '#canciones'}">${sig ? 'Open lesson' : 'Go to songs'}</a></div></section>
      <section><h2>Today</h2><div class="tarjeta"><div class="cifra">${min}<small> of ${datos.meta} min</small></div><progress max="${datos.meta}" value="${min}" aria-label="Minutes today"></progress><p class="nota suave">${r ? `${r}-day practice streak` : 'Practice one minute to start a streak'}</p></div></section></div>`;
    App.Diarias.pinta($('.diarias'), true);
  };
  P.lecciones = function () {
    const sig = lecciones.find(l => !datos.hechas[l.id]);
    vista.innerHTML = `<h1>Learn</h1>${pesta(0)}<div class="diarias"></div>` + D.UNIDADES.map(u => `<h2>${esc(u.t)}</h2><ul class="lista">${u.l.map(l => `<li class="${datos.hechas[l.id] ? 'hecha' : l === sig ? 'toca' : ''}"><a href="#leccion/${l.id}"><i class="marca-ok" aria-hidden="true"></i><strong>${esc(l.t)}</strong><span class="suave">${datos.hechas[l.id] ? 'Done' : l === sig ? 'Next' : l.p.length + ' steps'}</span></a></li>`).join('')}</ul>`).join(''); if (datos.nivel != null) App.Diarias.pinta($('.diarias'));
  };
  P.leccion = function (id) {
    const l = lecciones.find(x => x.id === id); if (!l) return location.replace('#lecciones');
    return correr(l, { fin: 'Finish lesson', listo: () => { datos.hechas[l.id] = dia(); guardar(); const s = lecciones[lecciones.indexOf(l) + 1]; avisar('Lesson finished: ' + l.t); location.hash = s ? '#hoy' : '#lecciones'; } });
  };
  /* Recorre los pasos de una lección. z: { fin: botón final, listo: al terminar, ir: enlace a su canción }. */
  function correr(l, z) {
    let i = 0, off, para = () => { };
    const paso = () => {
      off && off(); off = null; para(); Voz.olvidar(); Mic.pausar(); let hecho = false; scrollTo(0, 0); const p = l.p[i]; document.body.classList.toggle('con-mastil', p.k === 'escala'); const ult = i === l.p.length - 1;
      vista.innerHTML = `<h1>${esc(l.t)}</h1>${l.p.length > 1 ? `<div class="avance"><progress max="${l.p.length}" value="${i + 1}" aria-hidden="true"></progress><span class="suave">Step ${i + 1} of ${l.p.length}</span></div>` : l.s ? `<p class="suave">${rico(l.s)}</p>` : ''}${Voz.barra()}<div class="paso"></div>${z.ir && ult ? `<p class="pienota"><a href="${esc(z.ir)}">Open the song</a> and play it from start to finish.</p>` : ''}<div class="pie">${i ? '<button data-at>Back</button>' : ''}<button data-sg class="${p.k === 'leer' ? 'primario' : ''}">${ult ? z.fin : p.k === 'leer' ? 'Next' : 'Skip'}</button></div>`;
      const o = $('.paso'), sg = $('[data-sg]'), fin = () => { sg.className = 'primario'; if (!ult) sg.textContent = 'Next'; if (!hecho) { hecho = true; Voz.sumar(toca); } }, toca = ult ? (z.fin === 'Finish' ? F.fin : F.acaba) : F.next;
      if (p.k === 'leer') {
        o.innerHTML = `<h2>${esc(p.t)}</h2>`;
        const E = escena(o, p.d, null, d => {
          para(); if (d.frase) { const c = $('.lam', E.caja), g = c && c.firstElementChild; para = tocaFrase(d.frase, 85, k => { if (c.firstElementChild && (c.dataset.f === d.frase || c.firstElementChild === g)) { c.dataset.f = d.frase; c.innerHTML = Dibujo.frase(d.frase, k, d.pie); } }); }
          if (d.chk) S.serie(t => [0, 1, 2, 3].forEach(k => S.rasguear('Em', t + k * 0.4, false, 0, 'x')), 1.6);
          if (d.ac && !d.mudo) S.rasguear(d.ac); if (d.nota != null) S.nota(D.CUERDAS[d.nota], 0, 0.6); }); Voz.guion([...E.partes, { v: toca }]);
      }
      if (p.k === 'acorde') off = Ej.acorde(p.a, o, fin); if (p.k === 'cambio') off = Ej.cambio(p.a, p.b, o, fin);
      if (p.k === 'rasgueo') off = Ej.rasgueo(p.p, p.bpm, p.a, o, fin, p.m); if (p.k === 'frase') off = Ej.frase(p, o, fin); if (p.k === 'oido') off = Ej.oido(p.a, o, fin); if (p.k === 'progresion') off = Ej.progresion(p.a, p.bpm, o, fin);
      if (p.k === 'escala') off = Ej.escala(p.r, p.e, p.a, p.b, o, fin); if (p.k === 'afinar') off = Ej.afinar(o, fin);
      if (p.k === 'cancion') { off = textoCancion(D.CANCIONES.find(c => c.id === p.id), o, true); sg.className = 'primario'; }
      activo = p.k !== 'leer';
      sg.onclick = () => { if (!ult) { i++; return paso(); } z.listo(); };
      if (i) $('[data-at]').onclick = () => { i--; paso(); };
    };
    paso(); return () => { para(); off && off(); };
  };
  P.practica = function (cual) {
    if (!EJER[cual]) { vista.innerHTML = `<h1>Learn</h1>${pesta(1)}<ul class="lista">${Object.entries(EJER).map(([k, [t, d]]) => `<li><a href="#practica/${k}"><span class="tit"><span><strong>${t}</strong><small>${d}</small></span></span></a></li>`).join('')}</ul>`; return; }
    let off; vista.innerHTML = `<h1>${EJER[cual][0]}</h1>${Voz.barra()}<div class="fila ops"></div><div class="paso"></div>`;
    const o = $('.paso'), ops = $('.ops'), ir = f => { off && off(); off = null; Voz.olvidar(); o.innerHTML = ''; off = f(); }; activo = true;
    const sel = (n, t, l, v, f) => `<label>${t} <select name="${n}">${opciones(l, v, f)}</select></label>`, v = n => $(`[name=${n}]`).value, cada = f => { $$('select', ops).forEach(s => s.onchange = f); f(); };
    if (cual === 'acorde') { ops.innerHTML = sel('a', 'Chord', TODOS, 'G', nom); cada(() => ir(() => Ej.acorde(v('a'), o))); }
    if (cual === 'cambio') { const [pa, pb] = App.par || ['G', 'C']; App.par = null; ops.innerHTML = sel('a', 'From', TODOS, pa, nom) + sel('b', 'to', TODOS, pb, nom); cada(() => ir(() => Ej.cambio(v('a'), v('b'), o))); }
    if (cual === 'rasgueo') ir(() => Ej.rasgueo('popular', 75, 'G', o));
    if (cual === 'progresion') { ops.innerHTML = sel('p', 'Chords', D.PROGRESIONES.map(p => p.join(' ')), 'G D Em C', x => x.split(' ').map(nom).join('  ')); cada(() => ir(() => Ej.progresion(v('p').split(' '), 70, o))); }
    if (cual === 'escala') { ops.innerHTML = sel('r', 'Root', M.NOM, 'A', nom) + sel('e', 'Scale', Object.keys(D.ESCALAS), 'Minor pentatonic') + sel('z', 'From fret', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5); cada(() => ir(() => Ej.escala(M.NOM.indexOf(v('r')), v('e'), +v('z'), +v('z') + 4, o))); }
    return () => off && off();
  };
  P.acordes = function () {
    let r = 7; const pinta = () => {
      const l = Object.keys(M.TIPOS).map(t => M.nombre(r, t)); const N = { '': 'major', m: 'minor', 7: 'seventh', m7: 'minor seventh', maj7: 'major seventh', sus2: 'suspended second', sus4: 'suspended fourth', add9: 'added ninth', dim: 'diminished' };
      const orden = ['', 'm', '7', 'm7', 'maj7', 'sus2', 'sus4', 'add9', 'dim'];
      vista.innerHTML = `<h1>Chords</h1><p class="suave">Tap a chord to hear it and see it on the neck.</p><div class="raices">${M.NOM.map((n, i) => `<button data-r="${i}" aria-pressed="${i === r}">${esc(nom(n))}</button>`).join('')}</div><div class="rejilla">${orden.map(t => { const n = M.nombre(r, t); return `<button data-ac="${n}"><span class="acorde">${esc(nom(n))}</span>${diagrama(n)}<span class="suave">${N[t]}</span></button>`; }).join('')}</div>`;
      Mastil.poner({ acorde: l.includes(M.nombre(r, '')) ? M.nombre(r, '') : l[0] });
      $$('[data-r]').forEach(b => b.onclick = () => { r = +b.dataset.r; pinta(); const q = $(`[data-r="${r}"]`); q.focus({ preventScroll: true }); }); $$('[data-ac]').forEach(b => b.onclick = () => { $$('.elegido').forEach(x => x.classList.remove('elegido')); b.classList.add('elegido'); Mastil.poner({ acorde: b.dataset.ac }); S.rasguear(b.dataset.ac); });
    const q = $(`[data-r="${r}"]`), z = q.parentElement; z.scrollLeft = q.offsetLeft - z.offsetLeft - z.clientWidth / 2 + 24;
    }; pinta();
  };
  P.afinador = function (a) {
    /* Las canciones mandan aquí con un número: cuántos medios tonos más abajo. */
    const l = D.AFINACIONES, todas = l.flatMap(g => g[1]), b = todas.find(x => x.id === a) || todas.find(x => x.baja && String(x.baja) === a) || todas[0], notas = x => x.n.map(m => nom(M.NOM[m % 12])).join(' ');
    vista.innerHTML = `<h1>Tuner</h1><label class="tarjeta cual-af"><span><strong>${esc(b.t)}</strong><small>${esc(notas(b))}</small></span><span class="azul">Change</span><select aria-label="Tuning">${l.map(([g, xs]) => `<optgroup label="${g}">${xs.map(x => `<option value="${x.id}"${x === b ? ' selected' : ''}>${esc(x.t)}  (${esc(notas(x))})</option>`).join('')}</optgroup>`).join('')}</select></label><div class="z tarjeta afina"></div>`;
    $('.cual-af select').onchange = e => location.hash = '#afinador' + (e.target.value === 'estandar' ? '' : '/' + e.target.value); activo = true; return Ej.afinar($('.z'), null, b.n);
  };
  P.ajustes = function () {
    Mastil.poner({ acorde: 'C' });
    vista.innerHTML = `<h1>Settings</h1><h2>Playing</h2><ul class="lista"><li><label class="sw"><span>Name chords Do, Re, Mi</span><input type="checkbox" role="switch" data-k="latino" ${datos.latino ? 'checked' : ''}></label></li><li><label class="sw"><span>Left-handed neck and diagrams</span><input type="checkbox" role="switch" data-k="zurdo" ${datos.zurdo ? 'checked' : ''}></label></li><li><label class="sw"><span>Daily goal</span><select data-meta>${opciones([5, 10, 15, 20, 30, 45], datos.meta, m => m + ' min')}</select></label></li></ul><h2>Voice</h2><ul class="lista"><li><label class="sw"><span>Read lessons and practice aloud</span><input type="checkbox" role="switch" data-k="voz" ${datos.voz ? 'checked' : ''}></label></li><li><label class="sw"><span>Voice speed</span><select data-vr>${opciones([0.75, 0.9, 1.1], datos.vozRit, v => ({ 0.75: 'Slow', 0.9: 'Normal', 1.1: 'Fast' })[v])}</select></label></li><li><button class="renglon azul" data-pv>Test the voice</button></li></ul><h2>Sound</h2><ul class="lista"><li><button class="renglon azul" data-prueba>Test the sound</button></li></ul><p class="pienota">You should hear a G chord. Version 54.</p>`; $('[data-prueba]').onclick = () => S.rasguear('G');
    $('[data-vr]').onchange = e => { datos.vozRit = +e.target.value; guardar(); Voz.decir(F.prueba); }; $('[data-pv]').onclick = () => { if (Voz.si()) Voz.decir(F.prueba); else avisar('Turn on “Read lessons and practice aloud” first.'); };
    $('[data-meta]').onchange = e => { datos.meta = +e.target.value; guardar(); };
    $$('[data-k]').forEach(c => c.onchange = () => { datos[c.dataset.k] = c.checked; guardar(); Mastil.dibujar(); });
  };

  /* ---------- Canciones ---------- */
  const NIV = ['Easy', 'Medium', 'Harder'];
  /* Cada canción agregada recibe su nivel sola; las que aún no tienen acordes se quedan sin él. */
  const nivMia = c => { try { if (c.x == null) return window.Hojas.nivel(c); const l = tokens(c).filter(t => t.n).map(t => ({ n: t.n, d: t.k * 60 / (c.bpm || 80) })); return D.nivelDe(l); } catch (e) { return null; } };
  const acs = l => esc([...new Set(l)].filter(n => n !== 'N').slice(0, 5).map(nom).join('  '));
  const filaMia = c => { if (c.niv === undefined) { const n = nivMia(c); c.niv = n ? n.n : null; } return `<li><a href="#cancion/${esc(c.id)}"><span class="tit">${c.img ? `<img src="${esc(c.img)}" alt="" width="48" height="48">` : ''}<span><strong>${esc(c.t)}</strong><small>${c.niv != null ? `<span class="nivt">${NIV[c.niv]} · </span>` : ''}${c.ar ? esc(c.ar) : c.segs ? acs(c.segs.map(s => s.n)) : 'Lyrics and chords'}</small></span></span>${c.niv != null ? `<span class="niv n${c.niv}">${NIV[c.niv]}</span>` : ''}</a>${App.Listas.boton(c.t, c.ar || '', c.dur)}<button class="borra" data-bo="${esc(c.id)}" aria-label="Delete ${esc(c.t)}">Delete</button></li>`; };
  let cualLista = 0; // 0 todas, 1 por aprender, 2 aprendidas, 3 favoritas
  P.canciones = async function () {
    Mastil.poner({ acorde: 'D' }); let mias = []; try { mias = await Biblio.todas(); } catch (e) { avisar('This browser doesn’t allow saving songs.'); }
    if (location.hash.slice(1) !== 'canciones') return;
    mias.sort((a, b) => b.fecha - a.fecha);
    const pest = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
    const hechas = window.ACORDES || {};
    vista.innerHTML = `<h1>Songs</h1>${App.pestaC(0)}<div class="portada"></div><section class="propias"></section>
      <div class="amigos"></div>
      <h2>Good first songs</h2><ul class="lista">${D.CANCIONES.map(c => `<li><a href="#cancion/${c.id}"><span class="tit"><span><strong>${esc(c.t)}</strong><small>${acs(tokens(c).filter(t => t.n).map(t => t.n))}</small></span></span></a>${App.Listas.boton(c.t, c.a)}</li>`).join('')}</ul>
      <h2>Add your own</h2><div class="suelta"><ul class="lista"><li><a class="azul" href="#album">Read an album or playlist</a></li><li><button class="renglon azul" data-ab>Choose an audio file</button></li>${pest ? '<li><button class="renglon azul" data-pest>Listen to a browser tab</button></li>' : ''}<li><button class="renglon azul" data-esc>Write lyrics and chords</button></li></ul><input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" hidden><div data-prog aria-live="polite"></div></div><p class="pienota">The app finds the chords of an audio file on this device.${pest ? ' For a YouTube video, listen to its tab and turn on tab audio sharing.' : ''}</p>`;
    /* Tus canciones y tus dos listas. En las listas también salen las que apuntaste sin haberlas abierto. */
    const propias = $('.propias'); let edita = false;
    const pintaMias = () => {
      const L = App.Listas, n = [mias.length, L.de(1).length, L.de(2).length, L.de(3).length]; if (!n.some(x => x)) { propias.innerHTML = ''; return; }
      const por = new Map(mias.map(c => [L.clave(c.t, c.ar || ''), c]).reverse()), todas = cualLista ? L.de(cualLista).map(x => por.get(x.k) || x) : mias, nivel = c => { if (!c.id) { const k = D.conocida(c.t, c.a); return k && hechas[k.t] ? D.nivel(k).n : null; } if (c.niv === undefined) { const x = nivMia(c); c.niv = x ? x.n : null; } return c.niv; };
      const l = todas.filter(c => datos.filtro === '' || String(nivel(c)) === datos.filtro);
      propias.innerHTML = `<div class="tith"><h2>Your songs</h2><span class="herr"><select data-fil aria-label="Difficulty">${['', '0', '1', '2'].map(v => `<option value="${v}"${v === datos.filtro ? ' selected' : ''}>${v ? NIV[v] : 'All levels'}</option>`).join('')}</select>${cualLista ? '' : `<button class="enlace" data-edl aria-pressed="${edita}">${edita ? 'Done' : 'Edit'}</button>`}</span></div><div class="seg" role="group" aria-label="Which songs">${[[0, 'All'], [3, 'Favorites'], [1, 'To learn'], [2, 'Learned']].map(([i, t]) => `<button data-cual="${i}" aria-pressed="${i === cualLista}">${t}${n[i] ? ` <small>${n[i]}</small>` : ''}</button>`).join('')}</div>`
        + (l.length ? `<ul class="lista mias${edita && !cualLista ? ' editando-l' : ''}">${l.map(c => c.id ? filaMia(c) : L.fuera(c)).join('')}</ul>` : `<p class="pienota vacia">${todas.length ? 'No songs at this level here.' : ['Songs you open are saved here.', 'Tap the bookmark on any song to keep it here.', 'Tap a filled bookmark when you can play the song, and it moves here.', 'Tap the heart on any song to keep it here.'][cualLista]}</p>`);
      $('[data-fil]').onchange = e => { datos.filtro = e.target.value; guardar(); pintaMias(); $('[data-fil]').focus({ preventScroll: true }); };
      $$('[data-cual]').forEach(b => b.onclick = () => { cualLista = +b.dataset.cual; edita = false; pintaMias(); $(`[data-cual="${cualLista}"]`).focus({ preventScroll: true }); });
      const el = $('[data-edl]'); if (el) el.onclick = () => { edita = !edita; pintaMias(); $('[data-edl]').focus({ preventScroll: true }); };
      $$('[data-bo]', propias).forEach(b => b.onclick = async () => { if (b.dataset.seguro) { await Biblio.borrar(b.dataset.bo); mias = mias.filter(c => c.id !== b.dataset.bo); pintaMias(); } else { b.dataset.seguro = 1; b.textContent = 'Delete for good?'; } });
    };
    pintaMias(); const alCambiar = () => propias.isConnected ? pintaMias() : document.removeEventListener('listas', alCambiar); document.addEventListener('listas', alCambiar);
    const f = $('input[type=file]'), z = $('.suelta'); $('[data-ab]').onclick = () => f.click(); f.onchange = () => f.files[0] && analizar(f.files[0]);
    z.ondragover = e => { e.preventDefault(); z.classList.add('encima'); }; z.ondragleave = () => z.classList.remove('encima'); z.ondrop = e => { e.preventDefault(); z.classList.remove('encima'); e.dataTransfer.files[0] && analizar(e.dataTransfer.files[0]); };
    const pe = $('[data-pest]'); if (pe) pe.onclick = escucharPestana; $('[data-esc]').onclick = () => location.hash = '#escribir';
  };
  async function analizar(arch) {
    const p = $('[data-prog]'), aqui = location.hash; p.innerHTML = '<p>Reading the audio…</p>';
    try {
      const b = await S.ctx().decodeAudioData(await arch.arrayBuffer()); if (b.duration > 1200) { p.innerHTML = '<p>This is longer than 20 minutes. Use a shorter file.</p>'; return; }
      const sr = 11025, oc = new OfflineAudioContext(1, Math.ceil(b.duration * sr), sr), s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start(); const m = (await oc.startRendering()).getChannelData(0);
      p.innerHTML = '<p>Finding the chords…</p><progress max="1" value="0"></progress>'; const bar = $('progress', p);
      const r = await M.analizarAudio(m, sr, v => bar.value = v);
      const c = { id: 'u' + Date.now(), t: arch.name.replace(/\.[^.]+$/, ''), det: 2, segs: r.segs, tono: r.tono, bpm: r.bpm, dur: b.duration, audio: arch, letra: '', capo: mejorCapo(r.segs), fecha: Date.now() };
      await Biblio.guardar(c); if (window.Cuenta && Cuenta.pesada(c)) avisar('This file is over 20 MB, so it only plays on this device. Use an MP3 to hear it on all of them.'); if (location.hash === aqui) location.hash = '#cancion/' + c.id; else avisar('Ready: ' + c.t);
    } catch (e) { console.error(e); p.innerHTML = e.name === 'QuotaExceededError' ? '<p>The browser is out of space. Delete a song and try again.</p>' : '<p>That file couldn’t be read. Try an unprotected MP3, WAV or M4A longer than one second.</p>'; }
  }
  function mejorCapo(segs) { let b = 0, bp = -1; for (let c = 0; c <= 7; c++) { let p = 0, t = 0; segs.forEach(s => { if (s.n === 'N') return; const d = s.f - s.i; t += d; if (D.facil(M.transponer(s.n, -c))) p += d; }); p = t ? p / t - c * 0.02 : 0; if (p > bp) { bp = p; b = c; } } return b; }
  let cerrarPest;
  async function escucharPestana() {
    const p = $('[data-prog]'); let f;
    try { f = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { p.textContent = 'No tab was shared.'; return; }
    if (!f.getAudioTracks().length) { f.getTracks().forEach(t => t.stop()); p.textContent = 'The tab was shared without sound. Try again and turn on tab audio sharing.'; return; }
    const c = S.ctx(), src = c.createMediaStreamSource(f), lp = c.createBiquadFilter(), sp = c.createScriptProcessor(4096, 1, 1), cero = c.createGain(); lp.frequency.value = 3500; cero.gain.value = 0; src.connect(lp); lp.connect(sp); sp.connect(cero); cero.connect(c.destination);
    const k = Math.round(c.sampleRate / 11025), sr = c.sampleRate / k, paso = 4096 / k, buf = new Float32Array(4096), cu = [], en = []; let hist = [], empezo = false, cola = null;
    p.innerHTML = '<p>Listening. Press play in the other tab.</p><div class="ejercicio"><div class="objetivo">–</div><p data-h></p></div><button class="primario" data-fin>Finish and save</button>';
    sp.onaudioprocess = e => {
      const x = e.inputBuffer.getChannelData(0); buf.copyWithin(0, paso); for (let i = 0; i < paso; i++) { let s = 0; for (let j = 0; j < k; j++) s += x[i * k + j]; buf[4096 - paso + i] = s / k; }
      let q = 0; for (const v of buf) q += v * v; q = Math.sqrt(q / 4096); if (!empezo && q < 1e-3) return; empezo = true;
      const pi = M.picos(M.espectro(buf, 0, 4096), sr / 4096); cu.push(pi); en.push(q);
      const m = M.mejor(M.croma(pi, 0)).n; if (cola && cola.n === m) cola.k++; else cola = { n: m, k: 1 };
      if (cola.k === 5 && hist[hist.length - 1] !== m && p.isConnected) { hist.push(m); $('.objetivo', p).textContent = nom(m); $('[data-h]', p).textContent = hist.slice(-12).map(nom).join('  '); Mastil.poner({ acorde: m }); }
    };
    const soltar = () => { sp.onaudioprocess = null; src.disconnect(); lp.disconnect(); sp.disconnect(); f.getTracks().forEach(t => t.stop()); cerrarPest = null; };
    const fin = async () => {
      if (!cerrarPest) return; soltar(); if (cu.length < 30) { p.textContent = 'There wasn’t enough sound to find chords.'; return; }
      const r = M.analizar(cu, en, paso / sr), t = { id: 'u' + Date.now(), t: 'Song heard on ' + new Date().toLocaleDateString('en'), det: 2, segs: r.segs, tono: r.tono, bpm: null, dur: cu.length * paso / sr, letra: '', capo: mejorCapo(r.segs), fecha: Date.now() };
      await Biblio.guardar(t); location.hash = '#cancion/' + t.id;
    };
    cerrarPest = soltar; $('[data-fin]', p).onclick = fin; f.getTracks().forEach(t => t.onended = fin);
  }
  /* Reloj con la misma interfaz que <audio>, para canciones sin archivo. */
  function reloj(dur) { let t = 0, a = 0, r = 1; const o = { paused: true, duration: dur, play() { a = performance.now(); o.paused = false; return Promise.resolve(); }, pause() { t = o.currentTime; o.paused = true; }, get currentTime() { return o.paused ? t : Math.min(dur, t + (performance.now() - a) / 1000 * r); }, set currentTime(v) { t = v; a = performance.now(); }, get playbackRate() { return r; }, set playbackRate(v) { t = o.currentTime; a = performance.now(); r = v; } }; return o; }
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  P.cancion = async function (id) {
    const t = D.CANCIONES.find(c => c.id === id);
    if (t) { vista.innerHTML = `<h1>${esc(t.t)}</h1><p class="suave">${esc(t.a)}</p><div class="z"></div>`; return textoCancion(t, $('.z')); }
    const c = await Biblio.una(id); if (!c) { location.replace('#canciones'); return; }
    if (c.x != null) { vista.innerHTML = `<h1>${esc(c.t)}</h1><p><a href="#escribir/${esc(c.id)}">Edit lyrics and chords</a></p><div class="z"></div>`; return textoCancion(c, $('.z')); }
    if (window.Cuenta && Cuenta.falta(c)) {
      const h = location.hash; vista.innerHTML = `<h1>${esc(c.t)}</h1><p class="suave">${esc(c.ar || '')}</p><p aria-live="polite">Getting your recording…</p><progress class="trae" max="1" value="0"></progress>`; const b = $('.trae');
      try { await Cuenta.baja(c, v => b.value = v); } catch (e) { if (location.hash === h) avisar('The recording couldn’t be downloaded. Open the song again to retry.'); } if (location.hash !== h || !b.isConnected) return;
    }
    if (c.lineas) return App.verHoja(c);
    let url, au; if (c.audio) { url = URL.createObjectURL(c.audio); au = new Audio(url); au.preservesPitch = true; } else au = reloj(c.dur);
    let A = null, B = null, editar = false, sel = -1, act = -2, vivo = true;
    vista.innerHTML = `<h1 contenteditable="plaintext-only" spellcheck="false" aria-label="Title, editable">${esc(c.t)}</h1><p class="suave">Key of ${esc(nom(c.tono))}${c.bpm ? `, about ${c.bpm} bpm` : ''}. The chords are an estimate, so fix any that sound wrong.${c.audio ? '' : ' No audio is saved: press play here and in the video at the same time.'}</p><p><button class="primario" data-letra>Find lyrics and line up the chords</button></p><div class="cancion"><div>
      <div class="controles"><input class="recorrido" type="range" min="0" max="${c.dur}" step="0.05" value="0" aria-label="Position"><div class="fila"><button class="primario" data-pl>Play</button><span data-tm>0:00 / ${mmss(c.dur)}</span><label>Speed <select data-ve>${opciones([0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25], 1, v => Math.round(v * 100) + ' %')}</select></label><label>Capo <select data-ca>${opciones([0, 1, 2, 3, 4, 5, 6, 7, -1, -2], c.capo, v => v == 0 ? 'no capo' : v < 0 ? nom(v == -1 ? 'Eb' : 'D') + ' tuning' : 'fret ' + v)}</select></label></div><div class="fila"><button data-A>Loop from here</button><button data-B>To here</button><button data-X hidden>Clear loop</button><button data-ed aria-pressed="false">Fix chords</button></div></div>
      <div data-edi hidden class="fila" style="margin-bottom:1rem"></div><div class="tira"></div><h2>Lyrics</h2><textarea placeholder="Paste the lyrics here to keep them handy." aria-label="Lyrics">${esc(c.letra)}</textarea></div>
      <aside class="lateral"><div><div class="ahora">–</div><div data-dg></div></div><div><p class="suave" style="margin:1rem 0 .2rem">Next</p><h3 data-sn>–</h3><div data-sd></div></div></aside></div>`;
    const tira = $('.tira'), forma = n => n === 'N' ? 'N' : M.transponer(n, -c.capo), salvar = () => Biblio.guardar(c).catch(() => avisar('The change wasn’t saved.'));
    const pinta = () => { tira.innerHTML = c.segs.map((s, i) => `<button data-i="${i}" style="min-width:${Math.max(50, Math.min(230, (s.f - s.i) * 34))}px" class="${i === sel ? 'sel' : ''} ${A != null && (s.f <= A || (B != null && s.i >= B)) ? 'fuera' : ''}">${esc(nom(forma(s.n)))}<small>${mmss(s.i)}</small></button>`).join(''); act = -2; };
    const mostrar = i => {
      act = i; $$('.ya', tira).forEach(b => b.classList.remove('ya')); const b = tira.children[i]; if (b) { b.classList.add('ya'); if (!au.paused) tira.scrollTop = b.offsetTop - tira.clientHeight / 3; }
      const n = c.segs[i] ? forma(c.segs[i].n) : 'N', s = c.segs.slice(i + 1).find(q => q.n !== 'N'); $('.ahora').textContent = nom(n); $('[data-dg]').innerHTML = n === 'N' ? '' : diagrama(n); $('[data-sn]').textContent = s ? nom(forma(s.n)) : 'End'; $('[data-sd]').innerHTML = s ? diagrama(forma(s.n), 1) : ''; Mastil.poner(n === 'N' ? {} : { acorde: n });
    };
    const edi = () => {
      const e = $('[data-edi]'); e.hidden = !editar; if (!editar) return; if (sel < 0) { e.innerHTML = '<span>Pick the chord you want to fix from the list.</span>'; return; }
      e.innerHTML = `<label>Chord <select data-n>${opciones(['N', ...TODOS], forma(c.segs[sel].n), n => n === 'N' ? 'No chord' : nom(n))}</select></label><button data-pa>Split in two</button><button data-un ${sel ? '' : 'disabled'}>Merge with previous</button>`;
      const listo = () => { salvar(); pinta(); edi(); }; $('[data-n]').onchange = q => { c.segs[sel].n = q.target.value === 'N' ? 'N' : M.transponer(q.target.value, +c.capo); listo(); };
      $('[data-pa]').onclick = () => { const s = c.segs[sel], m = (s.i + s.f) / 2; c.segs.splice(sel + 1, 0, { n: s.n, i: m, f: s.f }); s.f = m; listo(); }; $('[data-un]').onclick = () => { c.segs[sel - 1].f = c.segs[sel].f; c.segs.splice(sel--, 1); listo(); };
    };
    pinta();
    tira.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i; au.currentTime = c.segs[i].i + 0.01; if (editar) { sel = i; pinta(); edi(); } };
    $('[data-pl]').onclick = () => { if (au.paused) { if (au.currentTime >= c.dur - 0.1) au.currentTime = A || 0; au.play().catch(() => avisar('The browser couldn’t play this audio.')); } else au.pause(); };
    $('.recorrido').oninput = e => au.currentTime = +e.target.value; $('[data-ve]').onchange = e => au.playbackRate = +e.target.value; $('[data-ca]').onchange = e => { c.capo = +e.target.value; salvar(); pinta(); edi(); };
    const bucle = () => { $('[data-X]').hidden = A == null; pinta(); };
    $('[data-A]').onclick = () => { A = au.currentTime; if (B != null && B <= A + 0.5) B = null; bucle(); avisar('Looping from ' + mmss(A) + '. Set the end with “To here”.'); };
    $('[data-B]').onclick = () => { if (au.currentTime < (A || 0) + 0.5) return avisar('The end has to come after the start.'); if (A == null) A = 0; B = au.currentTime; au.currentTime = A; bucle(); };
    $('[data-X]').onclick = () => { A = B = null; bucle(); }; $('[data-ed]').onclick = e => { editar = !editar; if (!editar) sel = -1; e.target.setAttribute('aria-pressed', editar); pinta(); edi(); };
    $('[data-letra]').onclick = () => App.buscarLetra(c); $('textarea').onchange = e => { c.letra = e.target.value; salvar(); }; $('h1').onblur = e => { c.t = e.target.textContent.trim() || c.t; e.target.textContent = c.t; salvar(); }; $('h1').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
    const tic = () => {
      if (!vivo) return; let q = au.currentTime; if (B != null && q >= B) au.currentTime = q = A; if (q >= c.dur && !au.paused) au.pause();
      const i = c.segs.findIndex(s => q < s.f); if (i !== act) mostrar(i); if (document.activeElement !== $('.recorrido') || !au.paused) $('.recorrido').value = q; $('[data-tm]').textContent = mmss(q) + ' / ' + mmss(c.dur); $('[data-pl]').textContent = au.paused ? 'Play' : 'Pause'; setTimeout(tic, 40);
    }; tic(); practicando = () => !au.paused;
    return () => { vivo = false; au.pause(); url && URL.revokeObjectURL(url); };
  };
  function tokens(c) { const o = []; c.x.split('\n').forEach((l, v) => { const re = /\[([^\]:]+)(?::(\d+))?\]([^\[]*)|([^\[]+)|\[/g; let m; while ((m = re.exec(l))) { if (m[1] && M.parse(m[1])) o.push({ n: m[1].trim(), k: +(m[2] || c.c), t: m[3], v }); else o.push({ t: m[0], v }); } }); return o; }
  function textoCancion(c, o, espera) {
    const conVoz = !!espera; let tono = 0, bpm = c.bpm || 80, pulso, act = 0, off; const tk = tokens(c), ac = tk.map((t, i) => t.n ? i : -1).filter(i => i >= 0); const f = n => M.transponer(n, tono);
    if (!ac.length) { o.innerHTML = '<p>This song has no chords. Write them in square brackets, like [G].</p>'; return () => { }; }
    o.innerHTML = `<div class="controles fila"><button class="primario" data-pl>Play backing</button><label>Speed <input type="range" min="40" max="160" value="${bpm}" data-bpm><output>${bpm}</output> bpm</label><label>Transpose <select>${opciones([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 0, v => v > 0 ? '+' + v : v == 0 ? 'original' : v)}</select></label><label><input type="checkbox" data-es ${espera ? 'checked' : ''}>Wait for me</label></div><p class="oido" aria-live="polite"></p><div class="cancion"><div class="letra"></div><aside class="lateral"><div><div class="ahora"></div><div data-dg></div></div><div><p class="suave" style="margin:1rem 0 .2rem">Next</p><h3 data-sn></h3><div data-sd></div></div></aside></div>${bMic()}`;
    const ver = () => { $$('.ya', o).forEach(x => x.classList.remove('ya')); const e = $(`[data-k="${act}"]`, o); e.classList.add('ya'); if (pulso || espera) e.scrollIntoView({ block: 'nearest' }); const n = f(tk[ac[act]].n), s = tk[ac[(act + 1) % ac.length]]; $('.ahora', o).textContent = nom(n); $('[data-dg]', o).innerHTML = diagrama(n); $('[data-sn]', o).textContent = nom(f(s.n)); $('[data-sd]', o).innerHTML = diagrama(f(s.n), 1); Mastil.poner({ acorde: n }); };
    const pinta = () => { let h = '', v = -1, k = 0; tk.forEach(t => { if (t.v !== v) { h += (v >= 0 ? '</div>' : '') + '<div class="verso">'; v = t.v; } h += t.n ? `<span class="trozo" data-k="${k++}"><b>${esc(nom(f(t.n)))}</b>${esc(t.t) || ' '}</span>` : `<span class="trozo"><b></b>${esc(t.t)}</span>`; }); $('.letra', o).innerHTML = h + '</div>'; ver(); };
    const parar = () => { pulso && pulso.parar(); pulso = null; $('[data-pl]', o).textContent = 'Play backing'; };
    pinta(); let nuevo = 0;
    if (conVoz) Voz.guion([...pideMic(), { v: F.cancion + `{${f(tk[ac[act]].n)}}` }]);
    $('.letra', o).onclick = e => { const b = e.target.closest('[data-k]'); if (b) { parar(); act = +b.dataset.k; ver(); S.rasguear(f(tk[ac[act]].n)); nuevo = performance.now() + 1500; } };
    $('[data-pl]', o).onclick = () => {
      Voz.callar(); if (pulso) return parar(); espera = false; Mic.pausar(); $('[data-es]', o).checked = false; $('[data-pl]', o).textContent = 'Stop';
      const linea = []; for (let i = act; i < ac.length; i++) for (let b = 0; b < tk[ac[i]].k; b++) linea.push([i, b]);
      pulso = S.pulso(bpm, 1, (k, t) => { const q = linea[k - c.c]; S.clic(t, q ? q[1] === 0 : k === 0); if (q) S.rasguear(f(tk[ac[q[0]]].n), t, false); }, k => { const q = linea[k - c.c]; if (q && q[0] !== act) { act = q[0]; ver(); } if (k >= linea.length + c.c) { parar(); act = 0; ver(); } });
    };
    $('[data-bpm]', o).oninput = e => { bpm = +e.target.value; $('output', o).textContent = bpm; if (pulso) pulso.bpm = bpm; }; $('select', o).onchange = e => { tono = +e.target.value; pinta(); if (pulso) pulso.rehacer(); };
    $('[data-es]', o).onchange = e => { espera = e.target.checked; if (espera) { parar(); Mic.usar(true, true); } else Mic.pausar(); }; if (espera) Mic.usar();
    off = Mic.escuchar(e => { if (e.golpe) nuevo = Math.min(nuevo, e.ahora); if (!espera || pulso || Voz.guiando() || e.ahora < nuevo || e.nivel < 0.004 || e.desde < 200) return; const n = f(tk[ac[act]].n), r = M.coincide(Mic.croma(), n), q = $('.oido', o); if (r.ok) { q.className = 'oido si'; q.textContent = 'Good: ' + nom(n); nuevo = Infinity; act++; if (act >= ac.length) { act = 0; q.textContent = 'Song complete.'; } ver(); if (conVoz) { const s = f(tk[ac[act]].n); Voz.decir(act ? (s === n ? `{${s}}` + F.otravez : F.toca + `{${s}}`) : F.final); } } else if (r.oido) { q.className = 'oido no'; q.textContent = `I hear ${nom(r.oido)}, go for ${nom(n)}`; } });
    practicando = () => !!pulso || (espera && Mic.activo);
    return () => { parar(); off(); };
  }
  P.escribir = async function (id) {
    const c = id ? await Biblio.una(id) : null, d = c || { t: '', x: '', c: 4, bpm: 80 }; Mastil.poner({ acorde: 'G' });
    vista.innerHTML = `<h1>${c ? 'Edit song' : 'Write a song'}</h1><p class="suave">Put each chord in square brackets right before the syllable where it changes: <b>A[G]mazing grace</b>. Each chord lasts one bar. For a different length, give the beats, like <b>[G:2]</b>.</p><form class="tarjeta"><label class="col">Title<input name="t" required value="${esc(d.t)}"></label><label class="col">Lyrics and chords<textarea name="x" required>${esc(d.x)}</textarea></label><div class="fila"><label>Beats per bar <select name="c">${opciones([3, 4, 6], d.c)}</select></label><label>Speed <input name="bpm" type="number" min="40" max="160" value="${d.bpm}"></label></div><div class="pie"><button class="primario">Save song</button></div></form>`;
    $('form').onsubmit = async e => { e.preventDefault(); const q = new FormData(e.target), n = { id: c ? c.id : 'u' + Date.now(), t: q.get('t').trim(), x: q.get('x').replace(/\r/g, ''), c: +q.get('c'), bpm: +q.get('bpm') || 80, fecha: Date.now() }; await Biblio.guardar(n); location.hash = '#cancion/' + n.id; };
  };

  /* ---------- Navegación ---------- */
  let limpiar, activo = false, turno = 0, antes = '', deCancion = '', deArtista = '';
  async function ir() {
    const [r, a] = (location.hash.slice(1) || 'hoy').split('/').map(decodeURIComponent), mio = ++turno; if (r !== 'afinador') deCancion = ''; else if (a && /^cancion\//.test(antes)) deCancion = antes; if (r === 'cancion' || r === 'buscar') { if (/^artista\//.test(antes)) deArtista = antes; else if (!/^(cancion|buscar|afinador)/.test(antes)) deArtista = ''; } antes = location.hash.slice(1); Voz.olvidar(); limpiar && limpiar(); limpiar = null; if (S.soloUno()) S.soltar(); Mic.pausar();
    cerrarPest && cerrarPest(); activo = false; practicando = () => activo; if (App.puerta && App.puerta()) { document.body.classList.remove('con-mastil', 'dentro'); document.querySelector('.atras').hidden = true; return; }
    const sec = { diaria: 'lecciones', leccion: 'lecciones', cancion: 'canciones', escribir: 'canciones', buscar: 'canciones', pista: 'canciones', album: 'canciones', artistas: 'canciones', artista: 'canciones', practica: 'lecciones' }[r] || r; document.body.dataset.sec = r; document.body.classList.toggle('con-mastil', r === 'acordes' || (r === 'practica' && a === 'escala') || (datos.nivel == null && !P[r]) || (r === 'hoy' && datos.nivel == null)); const pa = { cancion: deArtista || 'canciones', album: 'canciones', escribir: 'canciones', buscar: deArtista || 'canciones', artista: 'artistas', leccion: 'lecciones', diaria: 'lecciones', ajustes: 'hoy', practica: a ? 'practica' : '', afinador: deCancion }[r], at = document.querySelector('.atras'); at.hidden = !pa; if (pa) { at.href = '#' + pa; at.lastElementChild.textContent = { canciones: 'Songs', artistas: 'Artists', lecciones: 'Learn', practica: 'Practice', hoy: 'Home' }[pa] || (/^artista/.test(pa) ? 'Artist' : 'Song'); } document.body.classList.toggle('dentro', !!pa); document.querySelectorAll('nav a').forEach(x => x.getAttribute('href') === '#' + sec ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
    const f = await (P[r] || P.hoy)(a); if (mio !== turno) { typeof f === 'function' && f(); return; } limpiar = f; scrollTo(0, 0);
  }
  /* El título grande pasa a la barra al bajar, como en iOS. */
  const barraT = document.querySelector('.titulo'), titular = () => { const h = vista.querySelector('h1'), tapa = !!h && (document.body.classList.contains('con-mastil') && !h.classList.contains('grande') || h.getBoundingClientRect().bottom < 60); barraT.textContent = h ? h.textContent : ''; barraT.classList.toggle('va', tapa); document.body.classList.toggle('bajo', scrollY > 6); };
  addEventListener('scroll', titular, { passive: true }); new MutationObserver(titular).observe(vista, { childList: true });
  addEventListener('hashchange', () => { ir(); vista.focus({ preventScroll: true }); });
  document.addEventListener('click', e => { if (e.target.closest('[data-a=mic]')) { if (Mic.activo) Mic.quitar(); else Mic.usar(true, true); } else if (e.target.closest('a[href^="#afinador"], a[href="#practica/acorde"], a[href="#practica/escala"]')) Mic.adelantar(); });
  document.addEventListener('mic', () => $$('.pidemic').forEach(p => p.hidden = Mic.pronto('tq' in p.dataset)));
  Object.assign(App, { P, NIV, filaMia, vista, Biblio, esc, $, $$, diagrama, opciones, guardar, racha, dia, lecciones, mmss, TODOS, analizar, escucharPestana, correr, reloj, tocando: f => practicando = f, iniciar: () => { Mastil.iniciar(); Mic.preparar(); ir(); if (datos.voz) Voz.preparar(); } });
})();
