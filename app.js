/* Pantallas, ejercicios, reproductor y progreso. */
(function () {
  'use strict';
  const M = window.Motor, D = window.Datos, S = window.Sonido, vista = document.getElementById('vista');
  const $ = (s, r) => (r || vista).querySelector(s), $$ = (s, r) => [...(r || vista).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let tAviso; const avisar = window.avisar = t => { const a = document.getElementById('aviso'); a.textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => a.textContent = '', 6000); };

  /* ---------- Datos guardados en este navegador ---------- */
  const inicial = { nivel: null, meta: 10, dias: {}, hechas: {}, latino: false, zurdo: false, cambios: {} };
  let datos; try { datos = Object.assign({}, inicial, JSON.parse(localStorage.getItem('seis-cuerdas') || '{}')); } catch (e) { datos = { ...inicial }; }
  const guardar = () => { try { localStorage.setItem('seis-cuerdas', JSON.stringify(datos)); } catch (e) { avisar('Your progress wasn’t saved: the browser is blocking stored data.'); } };
  const LAT = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
  const nom = n => n === 'N' ? '–' : datos.latino ? String(n).replace(/^[A-G]/, l => LAT[l]).replace('b', '♭').replace('#', '♯') : String(n).replace('b', '♭').replace('#', '♯');
  window.App = { datos, nom };
  const dia = d => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const racha = () => { let n = 0; const d = new Date(); if (!(datos.dias[dia(d)] >= 60)) d.setDate(d.getDate() - 1); while (datos.dias[dia(d)] >= 60) { n++; d.setDate(d.getDate() - 1); } return n; };
  let practicando = () => false;
  setInterval(() => { if (practicando() && !document.hidden) { datos.dias[dia()] = (datos.dias[dia()] || 0) + 5; guardar(); } }, 5000);

  let bd; const abrir = () => bd || (bd = new Promise((ok, mal) => { const r = indexedDB.open('seis-cuerdas', 1); r.onupgradeneeded = () => r.result.createObjectStore('canciones', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }));
  const op = async (modo, f) => { const b = await abrir(); return new Promise((ok, mal) => { const t = b.transaction('canciones', modo), r = f(t.objectStore('canciones')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => mal(t.error); }); };
  const Biblio = { todas: () => op('readonly', s => s.getAll()), una: id => op('readonly', s => s.get(id)), guardar: c => op('readwrite', s => s.put(c)), borrar: id => op('readwrite', s => s.delete(id)) };

  /* ---------- Piezas ---------- */
  function diagrama(n, mini) {
    const f = D.forma(n); if (!f) return '';
    const ps = f.t.filter(q => q > 0), max = Math.max(...ps, 0), ini = max > 4 ? Math.min(...ps) : 1, x = i => 22 + (datos.zurdo ? 5 - i : i) * 19, y = q => 26 + q * 24;
    let s = '';
    for (let i = 0; i < 6; i++) s += `<path d="M${x(i)} 26V122" stroke="#14302f" stroke-width="${2.2 - i * 0.22}"/>`;
    for (let q = 0; q < 5; q++) s += `<path d="M22 ${y(q)}H117" stroke="#14302f" stroke-width="${q === 0 && ini === 1 ? 5 : 1.2}"/>`;
    if (ini > 1) s += `<text x="${datos.zurdo ? 132 : 9}" y="43" font-size="13" text-anchor="middle" fill="#14302f">${ini}</text>`;
    if (f.cejilla) { const c = f.t.map((q, i) => q === f.cejilla && f.d[i] === 1 ? i : -1).filter(i => i >= 0), a = x(Math.min(...c)), b = x(Math.max(...c)); s += `<rect x="${Math.min(a, b) - 8}" y="${y(f.cejilla - ini) + 4}" width="${Math.abs(a - b) + 16}" height="16" rx="8" fill="#14302f"/>`; }
    f.t.forEach((q, i) => {
      if (q < 1) s += `<text x="${x(i)}" y="17" font-size="14" text-anchor="middle" fill="#14302f">${q < 0 ? '×' : '○'}</text>`;
      else s += `<circle cx="${x(i)}" cy="${y(q - ini) + 12}" r="8.4" fill="#14302f"/><text x="${x(i)}" y="${y(q - ini) + 16.5}" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">${f.d[i] || ''}</text>`;
    });
    return `<svg class="diagrama ${mini ? 'mini' : ''}" viewBox="0 0 140 126" role="img" aria-label="Diagram of ${nom(n)}">${s}</svg>`;
  }
  const bMic = () => Mic.activo ? '' : `<p class="suave">With the microphone on, the app listens and corrects you. The sound never leaves this computer. <button data-a="mic">Turn on microphone</button></p>`;
  const opciones = (l, v, f) => l.map(o => `<option value="${esc(o)}" ${String(o) === String(v) ? 'selected' : ''}>${esc(f ? f(o) : o)}</option>`).join('');
  const TODOS = ['', 'm', '7', 'm7', 'maj7', 'sus2', 'sus4', 'add9', 'dim'].flatMap(t => M.NOM.map((_, r) => M.nombre(r, t)));

  /* Cada ejercicio se monta en un nodo y devuelve cómo desmontarlo. */
  const Ej = {
    acorde(n, o, fin) {
      let k = 0, espera = 0, listo = false;
      o.innerHTML = `<div class="ejercicio"><div class="objetivo">${esc(nom(n))}</div>${diagrama(n)}<div><p>Place your fingers and strum three times.</p><div class="golpes"><i></i><i></i><i></i></div><p class="oido" aria-live="polite"></p><div class="fila"><button data-oir>Hear it</button><button data-hecho>Mark as done</button></div></div></div><div class="m">${bMic()}</div>`;
      Mastil.poner({ acorde: n });
      const oido = $('.oido', o), acaba = () => { if (listo) return; listo = true; oido.className = 'oido si'; oido.textContent = 'Great, you’ve got it.'; fin && fin(); };
      let mudoHasta = 0;
      $('[data-oir]', o).onclick = () => { S.rasguear(n); mudoHasta = performance.now() + 2800; }; $('[data-hecho]', o).onclick = acaba;
      return Mic.escuchar(e => {
        if (listo || e.ahora < mudoHasta) return; if (e.golpe) espera = 1;
        if (espera && e.desde > 260 && e.nivel > 0.003) {
          const r = M.coincide(Mic.croma(), n);
          if (r.ok) { espera = 0; $$('.golpes i', o)[k++].className = 'si'; oido.className = 'oido si'; oido.textContent = 'That’s ' + nom(n); if (k === 3) acaba(); }
          else if (e.desde > 600) { espera = 0; oido.className = 'oido no'; oido.textContent = r.oido && r.oido !== n ? `I hear ${nom(r.oido)}. Check your fingers.` : 'That wasn’t clear. Play one string at a time and find the one that buzzes.'; }
        }
      });
    },
    cambio(a, b, o, fin) {
      let id = 0, n = 0, obj = a, t0 = 0, mano; const clave = [a, b].join('-');
      o.innerHTML = `<p>One minute. Switch between the two chords as many times as you can, one strum each.</p><div class="ejercicio"><div class="objetivo">${esc(nom(a))}</div>${diagrama(a)}${diagrama(b)}<div><div class="cifra" data-n>0</div><p>changes <span class="suave" data-r></span></p><p class="oido" data-t></p><div class="fila"><button class="primario" data-ir>Start</button><button data-mano>Count a change</button></div><p class="suave">No microphone? Count with the space bar.</p></div></div>${bMic()}`;
      const rec = () => $('[data-r]', o).textContent = datos.cambios[clave] ? `(your best is ${datos.cambios[clave]})` : ''; rec(); Mastil.poner({ acorde: a });
      const suma = () => { if (!id) return; n++; obj = obj === a ? b : a; $('.objetivo', o).textContent = nom(obj); $('[data-n]', o).textContent = n; Mastil.poner({ acorde: obj }); };
      const parar = () => { clearInterval(id); id = 0; $('[data-ir]', o).textContent = 'Go again'; $('[data-t]', o).textContent = 'Time’s up.'; if (n > (datos.cambios[clave] || 0)) { datos.cambios[clave] = n; guardar(); rec(); } if (n) fin && fin(); };
      $('[data-ir]', o).onclick = () => { clearInterval(id); n = 0; obj = a; $('[data-n]', o).textContent = 0; $('.objetivo', o).textContent = nom(a); t0 = Date.now(); id = setInterval(() => { const q = 60 - Math.floor((Date.now() - t0) / 1000); $('[data-t]', o).textContent = `${Math.max(0, q)} s left`; if (q <= 0) parar(); }, 200); };
      $('[data-mano]', o).onclick = suma;
      addEventListener('keydown', mano = e => { if (e.code === 'Space' && id && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); suma(); } });
      const off = Mic.escuchar(e => { if (id && e.nivel > 0.004 && e.desde > 180 && M.coincide(Mic.croma(), obj).ok) suma(); });
      return () => { clearInterval(id); off(); removeEventListener('keydown', mano); };
    },
    rasgueo(pid, bpm, ac, o, fin) {
      let p = D.PATRONES.find(x => x.id === pid), pulso, vueltas = 0, marcas = [], golpes = [], son = true;
      const fl = (c, i) => c === '-' ? '<svg viewBox="0 0 26 60"><path d="M9 30h8" stroke="#41605c" stroke-width="2"/></svg>' : `<svg viewBox="0 0 26 60" ${c === 'U' ? 'style="transform:rotate(180deg)"' : ''}><path d="M13 3V50M4 40l9 13 9-13" fill="none" stroke="#14302f" stroke-width="${i % 2 ? 2.5 : 4}"/></svg>`;
      const pinta = () => { $('.patron', o).innerHTML = [...p.p].map((c, i) => `<div aria-label="${c === 'A' ? 'down' : c === 'U' ? 'up' : 'don’t play'}">${fl(c, i)}${i % 2 ? '&' : i / 2 + 1}<small></small></div>`).join(''); $('[data-nota]', o).textContent = p.nota; };
      o.innerHTML = `<div class="fila"><label>Pattern <select data-p>${D.PATRONES.map(x => `<option value="${x.id}" ${x.id === pid ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label><label>Chord <select data-ac>${opciones(['Em', 'Am', 'G', 'C', 'D', 'A', 'E'], ac, nom)}</select></label><label>Speed <input type="range" min="40" max="160" value="${bpm}" data-bpm><output>${bpm}</output> bpm</label></div><p data-nota style="margin-top:1rem"></p><div class="patron"></div><p class="oido" aria-live="polite"></p><div class="fila"><button class="primario" data-ir>Start</button><label><input type="checkbox" checked data-son>Play along with me</label></div><p class="suave" style="margin-top:1rem">To check your timing with the microphone, wear headphones. That way the app hears you and not the metronome.</p>${bMic()}`;
      pinta(); Mastil.poner({ acorde: ac });
      const parar = () => { pulso && pulso.parar(); pulso = null; $('[data-ir]', o).textContent = 'Start'; $$('.patron .ya', o).forEach(x => x.className = ''); };
      const evaluar = () => {
        if (!golpes.length || !marcas.length) return; const dif = golpes.map(g => { let b = 1e9; marcas.forEach(m => { if (Math.abs(g - m) < Math.abs(b)) b = g - m; }); return b; }).filter(d => Math.abs(d) < 260);
        if (dif.length < 3) return; const s = [...dif].sort((x, y) => x - y), med = s[s.length >> 1], err = dif.reduce((x, d) => x + Math.abs(d - med), 0) / dif.length;
        const q = $('.oido', o); q.className = 'oido ' + (err < 45 ? 'si' : 'no'); q.textContent = `${golpes.length} of ${marcas.length} strums. ` + (err < 25 ? 'Very steady timing.' : err < 45 ? 'Good timing.' : 'Some strums are early or late. Slow down a little.');
      };
      $('[data-ir]', o).onclick = () => {
        if (pulso) return parar(); $('[data-ir]', o).textContent = 'Stop'; vueltas = 0; marcas = []; golpes = [];
        pulso = S.pulso(bpm, 2, (k, t) => { const i = k % 8, c = p.p[i]; if (i % 2 === 0) S.clic(t, i === 0); if (k >= 8 && son && c !== '-') S.rasguear(ac, t, c === 'U'); }, k => {
          const i = k % 8; if (k === 0) { $('.oido', o).className = 'oido'; $('.oido', o).textContent = 'One bar of count-in, then you’re on.'; } if (k === 8) $('.oido', o).textContent = 'Now.';
          $$('.patron > div', o).forEach((d, j) => d.className = j === i ? 'ya' : '');
          if (k >= 8 && i === 0) { if (k > 8) { vueltas++; evaluar(); marcas = marcas.slice(-1); golpes = []; } if (vueltas === 4) fin && fin(); }
          if (k >= 8 && p.p[i] !== '-') marcas.push(performance.now());
        });
      };
      $('[data-bpm]', o).oninput = e => { bpm = +e.target.value; $('output', o).textContent = bpm; if (pulso) pulso.bpm = bpm; };
      $('[data-p]', o).onchange = e => { parar(); p = D.PATRONES.find(x => x.id === e.target.value); pinta(); };
      $('[data-ac]', o).onchange = e => { ac = e.target.value; Mastil.poner({ acorde: ac }); };
      $('[data-son]', o).onchange = e => son = e.target.checked;
      const off = Mic.escuchar(e => { if (pulso && e.golpe) golpes.push(e.ahora); });
      return () => { parar(); off(); };
    },
    progresion(as, bpm, o, fin) {
      let pulso, idx = -1, bien = {}, oidos = {}; const RONDAS = 3;
      o.innerHTML = `<div class="fila"><label>Speed <input type="range" min="40" max="140" value="${bpm}" data-bpm><output>${bpm}</output> bpm</label><button class="primario" data-ir>Start</button></div><div class="compases">${as.map(a => `<div>${esc(nom(a))}<small></small></div>`).join('')}</div><p class="oido" aria-live="polite">Three rounds, four beats per chord.</p><div class="ejercicio">${[...new Set(as)].map(a => `<div><h3>${esc(nom(a))}</h3>${diagrama(a, 1)}</div>`).join('')}</div>${bMic()}`;
      Mastil.poner({ acorde: as[0] }); const c = $$('.compases div', o), q = $('.oido', o);
      const cerrar = i => { if (i < 0 || !Mic.activo) return; const d = c[i % as.length]; d.className = bien[i] ? 'si' : 'no'; $('small', d).textContent = bien[i] ? 'Good' : oidos[i] ? 'Heard ' + nom(oidos[i]) : 'Not heard'; };
      const parar = () => { pulso && pulso.parar(); pulso = null; idx = -1; c.forEach(d => d.classList.remove('ya')); $('[data-ir]', o).textContent = 'Start'; };
      $('[data-ir]', o).onclick = () => {
        if (pulso) return parar(); bien = {}; oidos = {}; idx = -1; $('[data-ir]', o).textContent = 'Stop'; c.forEach(d => { d.className = ''; $('small', d).textContent = ''; });
        pulso = S.pulso(bpm, 1, (k, t) => S.clic(t, k % 4 === 0), k => {
          if (k < 4) { q.className = 'oido'; q.textContent = 'Starting in ' + (4 - k); return; }
          const n = Math.floor((k - 4) / 4);
          if ((k - 4) % 4 === 0) {
            cerrar(idx); idx = n;
            if (n === as.length * RONDAS) { const b = Object.keys(bien).length, t = as.length * RONDAS; parar(); q.className = 'oido si'; q.textContent = Mic.activo ? `Done: ${b} of ${t} chords on time.` : 'Done.'; fin && fin(); return; }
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
      ns.sort((x, y) => x.m - y.m); const uni = ns.filter((n, i) => !i || ns[i - 1].m !== n.m); let i = 0, veces = 0, listo = false, prueba = [];
      o.innerHTML = `<p>Play the notes from low to high, one at a time. The red ones are the root.</p><div class="ejercicio"><div class="objetivo" style="min-width:4ch"></div><div><p class="oido" aria-live="polite"></p><p data-d></p><div class="fila"><button data-oir>Hear the scale</button><button data-sig>Next note</button></div></div></div>${bMic()}`;
      const ver = () => { const n = uni[i]; $('.objetivo', o).textContent = n.t; $('[data-d]', o).textContent = `String ${6 - n.c}, ${n.f ? 'fret ' + n.f : 'open'}. Note ${i + 1} of ${uni.length}.`; Mastil.poner({ notas: ns.map(x => ({ ...x, t: x === n ? '●' : x.t })) }); };
      const sig = () => { veces = 0; if (++i >= uni.length) { i = 0; if (!listo) { listo = true; fin && fin(); } $('.oido', o).className = 'oido si'; $('.oido', o).textContent = 'Scale complete.'; } ver(); }; ver();
      let mudo = 0; $('[data-sig]', o).onclick = sig;
      $('[data-oir]', o).onclick = () => { const t = S.ctx().currentTime + 0.05; prueba.forEach(clearTimeout); prueba = uni.map((n, k) => { S.nota(n.m, t + k * 0.32, 0.45); return setTimeout(() => Mastil.vibrar(n.c), k * 320); }); mudo = performance.now() + uni.length * 320 + 1500; };
      const off = Mic.escuchar(q => { if (q.ahora < mudo || q.nivel < 0.005) return; const h = Mic.altura(); if (h && h.midi === uni[i].m) { if (++veces > 3) { $('.oido', o).className = 'oido si'; $('.oido', o).textContent = 'Good'; sig(); } } else veces = 0; });
      return () => { off(); prueba.forEach(clearTimeout); };
    },
    afinar(o, fin) {
      let fija = null, hist = [], ok = new Set();
      o.innerHTML = `<svg class="dial" viewBox="0 0 560 250" role="img" aria-label="Tuning meter"><path d="M60 215A250 250 0 0 1 500 215" fill="none" stroke="#14302f" stroke-width="3"/>${[-50, -25, 0, 25, 50].map(c => { const a = c / 50 * 0.95, x = 280 + 250 * Math.sin(a), y = 334 - 250 * Math.cos(a); return `<path d="M${x} ${y}L${280 + 225 * Math.sin(a)} ${334 - 225 * Math.cos(a)}" stroke="#14302f" stroke-width="${c ? 2 : 6}"/>`; }).join('')}<path data-aguja d="M280 334V100" stroke="#b81f2a" stroke-width="5" opacity=".2"/><rect x="190" y="150" width="180" height="100" fill="#b9d8cc"/><text class="nota" x="280" y="222" text-anchor="middle" fill="#14302f">–</text></svg><p class="oido" aria-live="polite">Play a string.</p><div class="fila cuerdas">${D.CUERDAS.map((m, i) => `<button data-c="${m}" aria-label="String ${6 - i}">${6 - i} ${esc(nom(M.NOM[m % 12]))}</button>`).join('')}</div><p class="suave" style="margin-top:1rem">Click a string to hear its note and lock onto it. Click again to go back to automatic detection.</p>${bMic()}${fin ? '<button data-hecho>It’s in tune</button>' : ''}`;
      Mastil.poner({ notas: D.CUERDAS.map((m, c) => ({ c, f: 0, t: nom(M.NOM[m % 12]) })) }); let mudo = 0;
      $$('[data-c]', o).forEach(b => b.onclick = () => { const m = +b.dataset.c; fija = fija === m ? null : m; $$('[data-c]', o).forEach(x => x.setAttribute('aria-pressed', +x.dataset.c === fija)); if (fija) { S.nota(m, 0, 0.6); Mastil.vibrar(D.CUERDAS.indexOf(m)); mudo = performance.now() + 2600; } });
      if (fin) $('[data-hecho]', o).onclick = fin;
      return Mic.escuchar(e => {
        if (e.ahora < mudo || e.nivel < 0.004) return; const h = Mic.altura(); if (!h) return; const v = h.midi + h.cents / 100; hist.push(v); if (hist.length > 7) hist.shift(); const x = [...hist].sort((a, b) => a - b)[hist.length >> 1];
        const obj = fija || D.CUERDAS.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a), c = Math.round((x - obj) * 100), g = Math.max(-55, Math.min(55, c)) / 50 * 0.95 * 57.3;
        const ag = $('[data-aguja]', o); ag.setAttribute('transform', `rotate(${g} 280 334)`); ag.setAttribute('opacity', 1); $('.nota', o).textContent = nom(M.NOM[obj % 12]);
        const q = $('.oido', o), bien = Math.abs(c) <= 5; ag.setAttribute('stroke', bien ? '#14694f' : '#b81f2a'); q.className = 'oido ' + (bien ? 'si' : 'no');
        q.textContent = bien ? 'In tune' : (c < 0 ? 'Too low: tighten' : 'Too high: loosen') + ` string ${6 - D.CUERDAS.indexOf(obj)} (${c > 0 ? '+' : ''}${c} cents)`;
        if (bien && hist.length === 7) { ok.add(obj); $(`[data-c="${obj}"]`, o).style.borderColor = 'var(--bien)'; if (ok.size === 6 && fin) fin(); }
      });
    }
  };

  /* ---------- Pantallas ---------- */
  const lecciones = D.UNIDADES.flatMap(u => u.l), P = {};
  P.hoy = function () {
    const sig = lecciones.find(l => !datos.hechas[l.id]), min = Math.floor((datos.dias[dia()] || 0) / 60), r = racha();
    Mastil.poner({ acorde: 'G' });
    const alta = `<h1>Strum the neck above</h1><p>Drag the mouse across the strings. That’s what ${esc(nom('G'))} sounds like. In a few days you’ll play it on your guitar.</p><h2>Have you played before?</h2><div class="fila"><button data-nivel="0">Never</button><button data-nivel="1">I know a few chords</button><button data-nivel="2">I can play songs</button></div>`;
    vista.innerHTML = `<div class="dos"><div>${datos.nivel == null ? alta : `<h1>${sig ? esc(sig.t) : 'You’ve finished every lesson'}</h1><p>${sig ? (Object.keys(datos.hechas).length ? 'This is your next lesson.' : 'Start here. It takes a few minutes.') : 'Keep going with your songs and raise the speed in Practice.'}</p><div class="fila"><a class="boton primario" href="${sig ? '#leccion/' + sig.id : '#canciones'}">${sig ? 'Open lesson' : 'Go to songs'}</a></div>`}
      <h2>Warm-up</h2><ul class="lista"><li><a href="#afinador"><strong>Tune your guitar</strong><span class="suave">1 min</span></a></li><li><a href="#practica/cambio"><strong>Switch between two chords</strong><span class="suave">1 min</span></a></li><li><a href="#practica/rasgueo"><strong>Strum with a metronome</strong><span class="suave">3 min</span></a></li><li><a href="#canciones"><strong>Get the chords of a song</strong><span class="suave">MP3, WAV, M4A or a tab</span></a></li></ul></div>
      <aside class="golpeador"><h2>Today</h2><div class="cifra">${min} min</div><p>of your ${datos.meta} min goal</p><progress max="${datos.meta}" value="${min}" aria-label="Minutes today"></progress><p style="margin-top:1rem">${r ? `${r}-day practice streak.` : 'Practice for one minute to start a streak.'}</p><p>${Object.keys(datos.hechas).length} of ${lecciones.length} lessons done.</p><label>Daily goal <select data-meta>${opciones([5, 10, 15, 20, 30, 45], datos.meta, m => m + ' min')}</select></label></aside></div>`;
    $$('[data-nivel]').forEach(b => b.onclick = () => { datos.nivel = +b.dataset.nivel; const n = [0, 4, 9][datos.nivel]; lecciones.slice(0, n).forEach(l => datos.hechas[l.id] = datos.hechas[l.id] || 'saltada'); guardar(); P.hoy(); });
    $('[data-meta]').onchange = e => { datos.meta = +e.target.value; guardar(); P.hoy(); };
  };
  P.lecciones = function () {
    Mastil.poner({ acorde: 'Em' });
    vista.innerHTML = `<h1>Lessons</h1><p>They’re in order, but you can open any of them.</p>` + D.UNIDADES.map(u => `<h2>${esc(u.t)}</h2><ul class="lista" style="max-width:760px">${u.l.map(l => `<li class="${datos.hechas[l.id] ? 'hecha' : ''}"><a href="#leccion/${l.id}"><strong>${esc(l.t)}</strong><span class="suave">${l.p.length} steps</span></a></li>`).join('')}</ul>`).join('');
  };
  P.leccion = function (id) {
    const l = lecciones.find(x => x.id === id); if (!l) return location.replace('#lecciones'); let i = 0, off;
    const paso = () => {
      off && off(); off = null; const p = l.p[i], ult = i === l.p.length - 1;
      vista.innerHTML = `<p><a href="#lecciones">Lessons</a></p><h1>${esc(l.t)}</h1><p class="suave">Step ${i + 1} of ${l.p.length}</p><div class="paso"></div><div class="pie">${i ? '<button data-at>Back</button>' : ''}<button data-sg class="${p.k === 'leer' ? 'primario' : ''}">${ult ? 'Finish lesson' : p.k === 'leer' ? 'Next' : 'Skip'}</button></div>`;
      const o = $('.paso'), sg = $('[data-sg]'), fin = () => { sg.className = 'primario'; if (!ult) sg.textContent = 'Next'; };
      if (p.k === 'leer') { const as = [...p.x.matchAll(/\{([^}]+)\}/g)].map(m => m[1]); o.innerHTML = `<h2 style="margin-top:1rem">${esc(p.t)}</h2><p>${esc(p.x).replace(/\{([^}]+)\}/g, (_, a) => nom(a))}</p>`; if (as.length && l.id !== 'postura') { o.innerHTML += `<div class="fila">${[...new Set(as)].map(a => `<div><h3>${esc(nom(a))}</h3>${diagrama(a)}</div>`).join('')}</div>`; Mastil.poner({ acorde: as[0] }); } }
      if (p.k === 'acorde') off = Ej.acorde(p.a, o, fin); if (p.k === 'cambio') off = Ej.cambio(p.a, p.b, o, fin);
      if (p.k === 'rasgueo') off = Ej.rasgueo(p.p, p.bpm, p.a, o, fin); if (p.k === 'progresion') off = Ej.progresion(p.a, p.bpm, o, fin);
      if (p.k === 'escala') off = Ej.escala(p.r, p.e, p.a, p.b, o, fin); if (p.k === 'afinar') off = Ej.afinar(o, fin);
      if (p.k === 'cancion') { off = textoCancion(D.CANCIONES.find(c => c.id === p.id), o, true); sg.className = 'primario'; }
      activo = p.k !== 'leer';
      sg.onclick = () => { if (!ult) { i++; return paso(); } datos.hechas[l.id] = dia(); guardar(); const s = lecciones[lecciones.indexOf(l) + 1]; avisar('Lesson finished: ' + l.t); location.hash = s ? '#hoy' : '#lecciones'; };
      if (i) $('[data-at]').onclick = () => { i--; paso(); };
    };
    paso(); return () => off && off();
  };
  P.practica = function (cual) {
    cual = cual || 'acorde'; const tabs = { acorde: 'One chord', cambio: 'Changes', rasgueo: 'Strumming', progresion: 'Progression', escala: 'Scales' }; let off;
    vista.innerHTML = `<h1>Practice</h1><div class="fila">${Object.entries(tabs).map(([k, t]) => `<a class="boton" href="#practica/${k}" ${k === cual ? 'aria-current="page" style="background:var(--tinta);color:var(--golpeador)"' : ''}>${t}</a>`).join('')}</div><div class="fila ops" style="margin:1.5rem 0"></div><div class="paso"></div>`;
    const o = $('.paso'), ops = $('.ops'), ir = f => { off && off(); off = f(); }; activo = true;
    const sel = (n, t, l, v, f) => `<label>${t} <select name="${n}">${opciones(l, v, f)}</select></label>`, v = n => $(`[name=${n}]`).value, cada = f => { $$('select', ops).forEach(s => s.onchange = f); f(); };
    if (cual === 'acorde') { ops.innerHTML = sel('a', 'Chord', TODOS, 'G', nom); cada(() => ir(() => Ej.acorde(v('a'), o))); }
    if (cual === 'cambio') { ops.innerHTML = sel('a', 'From', TODOS, 'G', nom) + sel('b', 'to', TODOS, 'C', nom); cada(() => ir(() => Ej.cambio(v('a'), v('b'), o))); }
    if (cual === 'rasgueo') ir(() => Ej.rasgueo('popular', 75, 'G', o));
    if (cual === 'progresion') { ops.innerHTML = sel('p', 'Chords', D.PROGRESIONES.map(p => p.join(' ')), 'G D Em C', x => x.split(' ').map(nom).join('  ')); cada(() => ir(() => Ej.progresion(v('p').split(' '), 70, o))); }
    if (cual === 'escala') { ops.innerHTML = sel('r', 'Root', M.NOM, 'A', nom) + sel('e', 'Scale', Object.keys(D.ESCALAS), 'Minor pentatonic') + sel('z', 'From fret', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 5); cada(() => ir(() => Ej.escala(M.NOM.indexOf(v('r')), v('e'), +v('z'), +v('z') + 4, o))); }
    return () => off && off();
  };
  P.acordes = function () {
    let r = 7; const pinta = () => {
      const l = Object.keys(M.TIPOS).map(t => M.nombre(r, t)); const N = { '': 'major', m: 'minor', 7: 'seventh', m7: 'minor seventh', maj7: 'major seventh', sus2: 'suspended second', sus4: 'suspended fourth', add9: 'added ninth', dim: 'diminished' };
      const orden = ['', 'm', '7', 'm7', 'maj7', 'sus2', 'sus4', 'add9', 'dim'];
      vista.innerHTML = `<h1>Chords</h1><p>Click a chord to hear it and see it on the neck.</p><div class="fila">${M.NOM.map((n, i) => `<button data-r="${i}" aria-pressed="${i === r}">${esc(nom(n))}</button>`).join('')}</div><div class="rejilla" style="margin-top:1.6rem;grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">${orden.map(t => { const n = M.nombre(r, t); return `<button data-ac="${n}"><span class="acorde">${esc(nom(n))}</span>${diagrama(n)}<span class="suave">${N[t]}</span></button>`; }).join('')}</div>`;
      Mastil.poner({ acorde: l.includes(M.nombre(r, '')) ? M.nombre(r, '') : l[0] });
      $$('[data-r]').forEach(b => b.onclick = () => { r = +b.dataset.r; pinta(); $(`[data-r="${r}"]`).focus(); }); $$('[data-ac]').forEach(b => b.onclick = () => { Mastil.poner({ acorde: b.dataset.ac }); S.rasguear(b.dataset.ac); });
    }; pinta();
  };
  P.afinador = function () { vista.innerHTML = '<h1>Tuner</h1><div class="z"></div>'; activo = true; return Ej.afinar($('.z')); };
  P.ajustes = function () {
    Mastil.poner({ acorde: 'C' });
    vista.innerHTML = `<h1>Settings</h1><p><label><input type="checkbox" data-k="latino" ${datos.latino ? 'checked' : ''}>Name chords Do, Re, Mi instead of C, D, E</label></p><p><label><input type="checkbox" data-k="zurdo" ${datos.zurdo ? 'checked' : ''}>Left-handed neck and diagrams</label></p><h2>Your data</h2><p>Your progress and songs are stored only in this browser. If you clear its browsing data, they’re gone. A backup includes progress, chords and lyrics, but not audio files.</p><div class="fila"><button data-ex>Save backup</button><button data-im>Restore backup</button><input type="file" accept=".json" hidden></div>`;
    $$('[data-k]').forEach(c => c.onchange = () => { datos[c.dataset.k] = c.checked; guardar(); Mastil.dibujar(); });
    $('[data-ex]').onclick = async () => { const cs = (await Biblio.todas()).map(c => ({ ...c, audio: undefined })); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ datos, canciones: cs })], { type: 'application/json' })); a.download = 'six-strings-backup.json'; a.click(); };
    $('[data-im]').onclick = () => $('input[type=file]').click();
    $('input[type=file]').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j.datos || !Array.isArray(j.canciones)) throw 0; Object.keys(inicial).forEach(k => { if (k in j.datos) datos[k] = j.datos[k]; }); guardar(); for (const c of j.canciones) if (c && c.id && !(await Biblio.una(c.id))) await Biblio.guardar(c); avisar('Backup restored.'); P.ajustes(); } catch (x) { avisar('That file isn’t a Six Strings backup.'); } };
  };

  /* ---------- Canciones ---------- */
  P.canciones = async function () {
    Mastil.poner({ acorde: 'D' }); let mias = []; try { mias = await Biblio.todas(); } catch (e) { avisar('This browser doesn’t allow saving songs.'); }
    if (location.hash.slice(1) !== 'canciones') return;
    mias.sort((a, b) => b.fecha - a.fecha);
    vista.innerHTML = `<h1>Songs</h1><div class="dos"><div class="suelta"><h2 style="margin-top:0">Get the chords of a song</h2><p>Drop an audio file here or choose one. It’s analyzed on this computer.</p><div class="fila"><button class="primario" data-ab>Choose file</button><button data-pest>Listen to a tab</button><button data-esc>Write lyrics and chords</button></div><input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" hidden><div data-prog style="margin-top:1rem" aria-live="polite"></div></div>
      <div><h3>For YouTube videos</h3><p>Open the video in another Chrome or Edge tab. Click “Listen to a tab”, pick it and turn on tab audio sharing. The chords appear as it plays.</p></div></div>
      ${mias.length ? `<h2>Your songs</h2><ul class="lista">${mias.map(c => `<li><a href="#cancion/${esc(c.id)}"><strong>${esc(c.t)}</strong><span class="suave">${c.segs ? esc([...new Set(c.segs.map(s => s.n))].filter(n => n !== 'N').slice(0, 5).map(nom).join('  ')) : 'Lyrics and chords'}</span></a><button data-bo="${esc(c.id)}" aria-label="Delete ${esc(c.t)}">Delete</button></li>`).join('')}</ul>` : ''}
      <h2>Good first songs</h2><p>Traditional songs with simplified chords.</p><ul class="lista">${D.CANCIONES.map(c => `<li><a href="#cancion/${c.id}"><strong>${esc(c.t)}</strong><span class="suave">${[...new Set(tokens(c).filter(t => t.n).map(t => t.n))].map(nom).join('  ')}</span></a></li>`).join('')}</ul>`;
    const f = $('input[type=file]'), z = $('.suelta'); $('[data-ab]').onclick = () => f.click(); f.onchange = () => f.files[0] && analizar(f.files[0]);
    z.ondragover = e => { e.preventDefault(); z.classList.add('encima'); }; z.ondragleave = () => z.classList.remove('encima'); z.ondrop = e => { e.preventDefault(); z.classList.remove('encima'); e.dataTransfer.files[0] && analizar(e.dataTransfer.files[0]); };
    $('[data-pest]').onclick = escucharPestana; $('[data-esc]').onclick = () => location.hash = '#escribir';
    $$('[data-bo]').forEach(b => b.onclick = async () => { if (b.dataset.seguro) { await Biblio.borrar(b.dataset.bo); P.canciones(); } else { b.dataset.seguro = 1; b.textContent = 'Delete for good?'; b.classList.add('primario'); } });
  };
  async function analizar(arch) {
    const p = $('[data-prog]'), aqui = location.hash; p.innerHTML = '<p>Reading the audio…</p>';
    try {
      const b = await S.ctx().decodeAudioData(await arch.arrayBuffer()); if (b.duration > 1200) { p.innerHTML = '<p>This is longer than 20 minutes. Use a shorter file.</p>'; return; }
      const sr = 11025, oc = new OfflineAudioContext(1, Math.ceil(b.duration * sr), sr), s = oc.createBufferSource(); s.buffer = b; s.connect(oc.destination); s.start(); const m = (await oc.startRendering()).getChannelData(0);
      p.innerHTML = '<p>Finding the chords…</p><progress max="1" value="0"></progress>'; const bar = $('progress', p);
      const r = await M.analizarAudio(m, sr, v => bar.value = v);
      const c = { id: 'u' + Date.now(), t: arch.name.replace(/\.[^.]+$/, ''), det: 2, segs: r.segs, tono: r.tono, bpm: r.bpm, dur: b.duration, audio: arch, letra: '', capo: mejorCapo(r.segs), fecha: Date.now() };
      await Biblio.guardar(c); if (location.hash === aqui) location.hash = '#cancion/' + c.id; else avisar('Ready: ' + c.t);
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
    if (t) { vista.innerHTML = `<p><a href="#canciones">Songs</a></p><h1>${esc(t.t)}</h1><p class="suave">${esc(t.a)}</p><div class="z"></div>`; return textoCancion(t, $('.z')); }
    const c = await Biblio.una(id); if (!c) { location.replace('#canciones'); return; }
    if (c.x != null) { vista.innerHTML = `<p><a href="#canciones">Songs</a></p><h1>${esc(c.t)}</h1><p><a href="#escribir/${esc(c.id)}">Edit lyrics and chords</a></p><div class="z"></div>`; return textoCancion(c, $('.z')); }
    if (c.lineas) return App.verHoja(c);
    let url, au; if (c.audio) { url = URL.createObjectURL(c.audio); au = new Audio(url); au.preservesPitch = true; } else au = reloj(c.dur);
    let A = null, B = null, editar = false, sel = -1, act = -2, vivo = true;
    vista.innerHTML = `<p><a href="#canciones">Songs</a></p><h1 contenteditable="plaintext-only" spellcheck="false" aria-label="Title, editable">${esc(c.t)}</h1><p class="suave">Key of ${esc(nom(c.tono))}${c.bpm ? `, about ${c.bpm} bpm` : ''}. The chords are an estimate, so fix any that sound wrong.${c.audio ? '' : ' No audio is saved: press play here and in the video at the same time.'}</p><p><button class="primario" data-letra>Find lyrics and line up the chords</button></p><div class="cancion"><div>
      <div class="controles"><input class="recorrido" type="range" min="0" max="${c.dur}" step="0.05" value="0" aria-label="Position"><div class="fila"><button class="primario" data-pl>Play</button><span data-tm>0:00 / ${mmss(c.dur)}</span><label>Speed <select data-ve>${opciones([0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25], 1, v => Math.round(v * 100) + ' %')}</select></label><label>Capo <select data-ca>${opciones([0, 1, 2, 3, 4, 5, 6, 7], c.capo, v => v == 0 ? 'no capo' : 'fret ' + v)}</select></label></div><div class="fila"><button data-A>Loop from here</button><button data-B>To here</button><button data-X hidden>Clear loop</button><button data-ed aria-pressed="false">Fix chords</button></div></div>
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
    let tono = 0, bpm = c.bpm || 80, pulso, act = 0, off; const tk = tokens(c), ac = tk.map((t, i) => t.n ? i : -1).filter(i => i >= 0); const f = n => M.transponer(n, tono);
    if (!ac.length) { o.innerHTML = '<p>This song has no chords. Write them in square brackets, like [G].</p>'; return () => { }; }
    o.innerHTML = `<div class="controles fila"><button class="primario" data-pl>Play backing</button><label>Speed <input type="range" min="40" max="160" value="${bpm}" data-bpm><output>${bpm}</output> bpm</label><label>Transpose <select>${opciones([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 0, v => v > 0 ? '+' + v : v == 0 ? 'original' : v)}</select></label><label><input type="checkbox" data-es ${espera ? 'checked' : ''}>Wait for me</label></div><p class="oido" aria-live="polite"></p><div class="cancion"><div class="letra"></div><aside class="lateral"><div><div class="ahora"></div><div data-dg></div></div><div><p class="suave" style="margin:1rem 0 .2rem">Next</p><h3 data-sn></h3><div data-sd></div></div></aside></div>${bMic()}`;
    const ver = () => { $$('.ya', o).forEach(x => x.classList.remove('ya')); const e = $(`[data-k="${act}"]`, o); e.classList.add('ya'); if (pulso || espera) e.scrollIntoView({ block: 'nearest' }); const n = f(tk[ac[act]].n), s = tk[ac[(act + 1) % ac.length]]; $('.ahora', o).textContent = nom(n); $('[data-dg]', o).innerHTML = diagrama(n); $('[data-sn]', o).textContent = nom(f(s.n)); $('[data-sd]', o).innerHTML = diagrama(f(s.n), 1); Mastil.poner({ acorde: n }); };
    const pinta = () => { let h = '', v = -1, k = 0; tk.forEach(t => { if (t.v !== v) { h += (v >= 0 ? '</div>' : '') + '<div class="verso">'; v = t.v; } h += t.n ? `<span class="trozo" data-k="${k++}"><b>${esc(nom(f(t.n)))}</b>${esc(t.t) || ' '}</span>` : `<span class="trozo"><b></b>${esc(t.t)}</span>`; }); $('.letra', o).innerHTML = h + '</div>'; ver(); };
    const parar = () => { pulso && pulso.parar(); pulso = null; $('[data-pl]', o).textContent = 'Play backing'; };
    pinta(); let nuevo = 0;
    $('.letra', o).onclick = e => { const b = e.target.closest('[data-k]'); if (b) { parar(); act = +b.dataset.k; ver(); S.rasguear(f(tk[ac[act]].n)); nuevo = performance.now() + 1500; } };
    $('[data-pl]', o).onclick = () => {
      if (pulso) return parar(); espera = false; $('[data-es]', o).checked = false; $('[data-pl]', o).textContent = 'Stop';
      const linea = []; for (let i = act; i < ac.length; i++) for (let b = 0; b < tk[ac[i]].k; b++) linea.push([i, b]);
      pulso = S.pulso(bpm, 1, (k, t) => { const q = linea[k - c.c]; S.clic(t, q ? q[1] === 0 : k === 0); if (q) S.rasguear(f(tk[ac[q[0]]].n), t, false); }, k => { const q = linea[k - c.c]; if (q && q[0] !== act) { act = q[0]; ver(); } if (k >= linea.length + c.c) { parar(); act = 0; ver(); } });
    };
    $('[data-bpm]', o).oninput = e => { bpm = +e.target.value; $('output', o).textContent = bpm; if (pulso) pulso.bpm = bpm; }; $('select', o).onchange = e => { tono = +e.target.value; pinta(); };
    $('[data-es]', o).onchange = e => { espera = e.target.checked; if (espera) { parar(); if (!Mic.activo) Mic.encender(); } };
    off = Mic.escuchar(e => { if (e.golpe) nuevo = Math.min(nuevo, e.ahora); if (!espera || pulso || e.ahora < nuevo || e.nivel < 0.004 || e.desde < 200) return; const n = f(tk[ac[act]].n), r = M.coincide(Mic.croma(), n), q = $('.oido', o); if (r.ok) { q.className = 'oido si'; q.textContent = 'Good: ' + nom(n); nuevo = Infinity; act++; if (act >= ac.length) { act = 0; q.textContent = 'Song complete.'; } ver(); } else if (r.oido) { q.className = 'oido no'; q.textContent = `I hear ${nom(r.oido)}, go for ${nom(n)}`; } });
    practicando = () => !!pulso || (espera && Mic.activo);
    return () => { parar(); off(); };
  }
  P.escribir = async function (id) {
    const c = id ? await Biblio.una(id) : null, d = c || { t: '', x: '', c: 4, bpm: 80 }; Mastil.poner({ acorde: 'G' });
    vista.innerHTML = `<p><a href="#canciones">Songs</a></p><h1>${c ? 'Edit song' : 'Write a song'}</h1><p>Put each chord in square brackets right before the syllable where it changes: <b>A[G]mazing grace</b>. Each chord lasts one bar. For a different length, give the beats, like <b>[G:2]</b>.</p><form style="max-width:760px"><label class="col">Title<input name="t" required value="${esc(d.t)}"></label><label class="col">Lyrics and chords<textarea name="x" required>${esc(d.x)}</textarea></label><div class="fila"><label>Beats per bar <select name="c">${opciones([3, 4, 6], d.c)}</select></label><label>Speed <input name="bpm" type="number" min="40" max="160" value="${d.bpm}"></label></div><div class="pie"><button class="primario">Save song</button></div></form>`;
    $('form').onsubmit = async e => { e.preventDefault(); const q = new FormData(e.target), n = { id: c ? c.id : 'u' + Date.now(), t: q.get('t').trim(), x: q.get('x').replace(/\r/g, ''), c: +q.get('c'), bpm: +q.get('bpm') || 80, fecha: Date.now() }; await Biblio.guardar(n); location.hash = '#cancion/' + n.id; };
  };

  /* ---------- Navegación ---------- */
  let limpiar, activo = false, turno = 0;
  async function ir() {
    const [r, a] = (location.hash.slice(1) || 'hoy').split('/').map(decodeURIComponent), mio = ++turno; limpiar && limpiar(); limpiar = null; cerrarPest && cerrarPest(); activo = false; practicando = () => activo;
    const sec = { leccion: 'lecciones', cancion: 'canciones', escribir: 'canciones', buscar: 'canciones', pista: 'canciones' }[r] || r; document.body.dataset.sec = r; document.querySelectorAll('nav a').forEach(x => x.getAttribute('href') === '#' + sec ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
    const f = await (P[r] || P.hoy)(a); if (mio !== turno) { typeof f === 'function' && f(); return; } limpiar = f; scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { ir(); vista.focus({ preventScroll: true }); });
  document.addEventListener('click', e => { if (e.target.closest('[data-a=mic]')) Mic.activo ? Mic.apagar() : Mic.encender(); });
  document.addEventListener('mic', () => { if (Mic.activo) $$('[data-a=mic]').forEach(b => b.closest('p').remove()); });
  Object.assign(App, { P, Biblio, esc, $, $$, diagrama, opciones, guardar, racha, dia, lecciones, mmss, TODOS, analizar, escucharPestana, reloj, tocando: f => practicando = f, iniciar: () => { Mastil.iniciar(); ir(); } });
})();
