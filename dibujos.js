/* Dibujos de lecciones y ejercicios: acorde con su tab, manos, mástil, ritmo y guitarra. */
(function () {
  'use strict';
  const D = window.Datos, T = '#1d1d1f', A = '#0071e3', G = '#c7c7cc', S = '#6a6a6e', Dib = window.Dibujo = {};
  const zur = () => App.datos.zurdo, svg = (w, h, s, c, l) => `<svg class="${c}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${App.esc(l || '')}">${s}</svg>`;
  const tx = (x, y, t, o) => { o = o || {}; return `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 14}" font-weight="${o.w || 600}" fill="${o.f || T}">${App.esc(t)}</text>`; };
  const bola = (x, y, r, t, f, c) => `<g class="${c || ''}"><circle cx="${x}" cy="${y}" r="${r}" fill="${f || T}"/>${t === '' ? '' : tx(x, y + r * 0.36, t, { s: r * 1.05, w: 700, f: '#fff' })}</g>`;
  const flecha = (x1, y1, x2, y2) => { const d = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / d, uy = (y2 - y1) / d, a = x1 + ux * 13, b = y1 + uy * 13, c = x2 - ux * 21, e = y2 - uy * 21; if (d < 38) return ''; return `<path d="M${a} ${b}L${c} ${e}M${c - ux * 8 - uy * 6} ${e - uy * 8 + ux * 6}L${c} ${e}L${c - ux * 8 + uy * 6} ${e - uy * 8 - ux * 6}" fill="none" stroke="${A}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; };

  /* Acorde n. ps: sus pasos; k: el de ahora (los de antes ya puestos, los de después en gris; sin k, entero).
     ant: acorde del que se viene. parte: qué señalar. */
  Dib.acorde = function (n, ps, k, ant, parte) {
    const f = D.forma(n), todo = k == null || k < 0 || ps[k].fin, p = todo ? null : ps[k], ap = ant && !todo ? D.dedos(ant) : [];
    const fr = [...f.t, ...ap.map(g => g.f)].filter(q => q > 0), max = Math.max(...fr, 0), lejos = max > 4 && max - Math.min(...fr) > 5, vis = lejos ? f.t.filter(q => q > 0) : fr, ini = Math.max(...vis, 0) > 4 ? Math.min(...vis) : 1, filas = Math.max(4, Math.max(...vis, 0) - ini + 1), al = 184 / filas;
    const x = i => 44 + (zur() ? 5 - i : i) * 31, y = q => 38 + (q - ini + 0.5) * al, r = Math.min(14.5, al * 0.42), pt = z => parte === z;
    let s = pt('trastes') ? [0, 2].map(q => `<rect x="44" y="${38 + q * al}" width="155" height="${al}" fill="#d9e9fb"/>`).join('') : '';
    for (let q = 0; q <= filas; q++) s += `<path d="M44 ${38 + q * al}H199" stroke="${T}" stroke-width="${!q && ini === 1 ? 6 : 1.4}"/>`;
    for (let i = 0; i < 6; i++) { const v = pt('cuerdas') || (p && p.c.includes(i)); s += `<path d="M${x(i)} 38V222" stroke="${v ? A : T}" stroke-width="${3.4 - i * 0.4 + (v ? 1 : 0)}"/>` + tx(x(i), 242, 6 - i, { s: 15, f: v ? A : S, w: v ? 700 : 500 }); }
    for (let q = 0; q < filas; q++) { const v = pt('trastes') || (p && p.f === ini + q); s += tx(zur() ? 226 : 18, 38 + (q + 0.5) * al + 5, ini + q, { s: 15, f: v ? A : S, w: v ? 700 : 500 }); }
    f.t.forEach((q, i) => { if (q > 0) return; const v = pt('arriba') || (p && p.c.includes(i)); s += q < 0 ? tx(x(i), 25, '×', { s: 22, f: v ? A : T }) : `<circle cx="${x(i)}" cy="18" r="6.500" fill="none" stroke="${v ? A : T}" stroke-width="${v ? 3 : 1.8}"/>`; });
    const pon = (g, c, cl) => (g.c.length > 1 ? `<rect class="${cl || ''}" x="${Math.min(x(g.c[0]), x(g.c[g.c.length - 1])) - r}" y="${y(g.f) - r}" width="${Math.abs(x(g.c[0]) - x(g.c[g.c.length - 1])) + 2 * r}" height="${2 * r}" rx="${r}" fill="${c}"/>` + tx((x(g.c[0]) + x(g.c[g.c.length - 1])) / 2, y(g.f) + r * 0.36, g.d, { s: r * 1.1, w: 700, f: '#fff' }) : bola(x(g.c[0]), y(g.f), r, g.d, c, cl));
    /* De un cambio: donde siguen los dedos que aún no se han movido. */
    const hechos = new Set(todo ? [1, 2, 3, 4] : ps.slice(0, k + 1).map(q => q.d || q.alza)); if (!lejos) ap.forEach(g => { if (!hechos.has(g.d)) s += pon(g, '#a1a1a6'); });
    ps.forEach((g, i) => { if (!g.d || i === k && !todo) return; if (todo || i < k) s += pon(g, pt('puntos') || (pt('cejilla') && g.c.length > 1) ? A : T); else if (!ant) s += pon(g, '#dcdce0'); });
    if (p && p.d) { if (p.de && !lejos && p.de.c.length < 2 && p.c.length < 2) s += `<circle cx="${x(p.de.c[0])}" cy="${y(p.de.f)}" r="${r}" fill="none" stroke="#a1a1a6" stroke-width="2" stroke-dasharray="4 4"/>` + flecha(x(p.de.c[0]), y(p.de.f), x(p.c[0]), y(p.f)); s += pon(p, A, 'late'); }
    if (ps[k] && ps[k].fin) { const c = ps[k].c, a = x(c[0]), b = x(c[c.length - 1]), w = Math.sign(b - a); s += `<path d="M${a} 258H${b}M${b - w * 9} 251L${b} 258L${b - w * 9} 265" fill="none" stroke="${A}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`; }
    return svg(244, 270, s, 'dib-ac', 'Diagram of ' + App.nom(n));
  };
  /* El mismo acorde en tablatura: la cuerda 1 arriba. */
  Dib.tab = function (n, ps, k, parte) {
    const f = D.forma(n), todo = k == null || k < 0 || ps[k].fin, vistas = new Set(todo ? [0, 1, 2, 3, 4, 5] : ps.slice(0, k + 1).flatMap(p => p.c)); let s = '';
    for (let i = 0; i < 6; i++) {
      const y = 14 + (5 - i) * 17, v = parte === 'tab' || (!todo && ps[k].c.includes(i)), q = f.t[i], t = q < 0 ? '×' : q;
      s += tx(9, y + 5, App.nom('EADGBE'[i]), { s: App.datos.latino ? 11 : 13, f: v ? A : S }) + `<path d="M24 ${y}H118" stroke="${v ? A : G}" stroke-width="1.600"/>`;
      if (todo || vistas.has(i) || !ps.some(p => p.de || p.alza)) s += `<rect x="58" y="${y - 9}" width="26" height="18" rx="6" fill="${v ? A : '#fff'}"/>` + tx(71, y + 5.5, t, { s: 16, w: 700, f: v ? '#fff' : todo || vistas.has(i) ? T : '#b9b9be' });
    }
    return svg(124, 114, s, 'dib-tab', 'Tab: ' + f.t.map(q => q < 0 ? 'x' : q).join(' '));
  };
  /* Mano del mástil vista por la palma, con el dedo que toca. 0 señala el pulgar. */
  Dib.mano = function (d, gr) {
    const L = [[36, 34, 62], [57, 20, 76], [78, 26, 70], [99, 46, 52]], c = v => v ? A : '#e3e3e8', b = 'stroke="#fff" stroke-width="3"';
    let s = `<rect x="-9" y="0" width="19" height="58" rx="9.500" transform="translate(30 104) rotate(-42) translate(0 -46)" fill="${c(d === 0)}" ${b}/><rect x="25" y="82" width="86" height="58" rx="24" fill="#e3e3e8"/>`;
    L.forEach(([x, y, h], i) => { const v = d === i + 1; s += `<rect x="${x - 9.5}" y="${y}" width="19" height="${h + 14}" rx="9.500" fill="${c(v)}" ${b}/>`; });
    s = `<g ${zur() ? 'transform="matrix(-1 0 0 1 130 0)"' : ''}>${s}</g>`; L.forEach(([x, y], i) => s += tx(zur() ? 130 - x : x, y + 16, i + 1, { s: 13, w: 700, f: d === i + 1 ? '#fff' : S }));
    return svg(130, 142, s, 'dib-mano' + (gr ? ' gr' : ''), d ? D.DEDO[d] : 'Thumb');
  };
  /* Mástil acostado, como se ve al tocar: la cuerda 6 abajo. */
  Dib.mastil = function (o) {
    const des = o.desde || 1, X = i => 34 + i * 58, W = 330, fx = v => zur() ? W - v : v; let s = `<rect x="0" y="24" width="${W}" height="132" rx="10" fill="#2b1b17"/>`;
    const re = (a, w, f, m) => `<rect x="${fx(a) - (zur() ? w : 0)}" y="24" width="${w}" height="132" fill="${f}" ${m || ''}/>`;
    if (o.traste) s += re(X(o.traste - des), 58, A, 'opacity=".75"');
    for (let i = 0; i < 5; i++) s += re(X(i) - 2, des === 1 && !i ? 7 : 4, des === 1 && !i ? '#ece7d5' : '#a9aca5') + (i < 5 ? tx(fx(X(i) + 31), 175, des + i, { s: 15, f: o.traste === des + i || (o.dedos || []).some(d => d[1] === des + i) ? A : S }) : '');
    for (let i = 0; i < 6; i++) { const y = 145 - i * 22, v = o.cuerda === i; s += `<path d="M0 ${y}H${W}" stroke="${v ? '#4aa3ff' : i < 3 ? '#d8b679' : '#e3e7e6'}" stroke-width="${(v ? 5.5 : 3.6) - i * 0.45}" class="${v ? 'late' : ''}"/>`; if (v) s += bola(fx(16), y, 11, 6 - i, A); }
    if (o.capo) s += `<rect x="${fx(X(o.capo - des) + 42) - 8}" y="14" width="16" height="152" rx="8" fill="${A}"/>`;
    (o.dedos || []).forEach(([d, f, c]) => s += bola(fx(X(f - des) + 33), 145 - (c != null ? 22 * c : o.capo ? 22 * d : 0), 14, d, A));
    return svg(W, 182, s, 'dib-ancho', 'Guitar neck');
  };
  /* Dedo sobre la cuerda, de lado: mal a la izquierda, bien a la derecha. */
  Dib.yema = function (q) {
    const u = (x, dx, giro, ok) => `<g transform="translate(${x} 0)"><rect x="6" y="112" width="144" height="26" rx="6" fill="#7a4b35"/><rect x="24" y="100" width="7" height="14" rx="3" fill="#8e9189"/><rect x="124" y="100" width="7" height="14" rx="3" fill="#8e9189"/><path d="M6 98H${dx}L${dx} 104L127 98H150" fill="none" stroke="${T}" stroke-width="2.500"/><g transform="translate(${dx} 103) rotate(${giro})"><rect x="-13" y="-82" width="26" height="82" rx="13" fill="${ok ? A : '#c9a48c'}"/></g>${bola(78, 160, 14, ok ? '✓' : '×', ok ? '#1f7a37' : '#c4001a')}</g>`;
    /* Apoyado sin apretar: la cuerda sigue recta. */
    if (q === 'roza') { const r = (x, y, ok) => `<g transform="translate(${x} 0)"><rect x="6" y="112" width="144" height="26" rx="6" fill="#7a4b35"/><rect x="24" y="100" width="7" height="14" rx="3" fill="#8e9189"/><rect x="124" y="100" width="7" height="14" rx="3" fill="#8e9189"/><path d="M6 98H${ok ? 150 : 78}${ok ? '' : 'L78 106L127 98H150'}" fill="none" stroke="${T}" stroke-width="2.500"/><rect x="65" y="${y - 82}" width="26" height="82" rx="13" fill="${ok ? A : '#c9a48c'}"/>${bola(78, 160, 14, ok ? '✓' : '×', ok ? '#1f7a37' : '#c4001a')}</g>`; return svg(330, 178, r(4, 105, 0) + r(170, 97, 1), 'dib-ancho', 'Finger resting on the string'); }
    return svg(330, 178, q === 'cerca' ? u(4, 48, 0) + u(170, 110, 0, 1) : u(4, 100, -68) + u(170, 108, 0, 1), 'dib-ancho', 'Finger on the string');
  };
  Dib.ritmo = function (p, en) {
    let s = ''; [...p].forEach((c, i) => { const x = 21 + i * 41, v = !en || en.includes(i), col = v ? A : G; if (en && v) s += `<rect x="${x - 19}" y="8" width="38" height="128" rx="14" fill="#e8f1fb"/>`;
      s += c === '-' ? (en && v ? `<path d="M${x} 28V82M${x - 9} 72L${x} 84L${x + 9} 72" fill="none" stroke="${A}" stroke-width="3" stroke-dasharray="3 6" ${i % 2 ? `transform="rotate(180 ${x} 56)"` : ''}/>` : `<circle cx="${x}" cy="56" r="3" fill="${G}"/>`) : `<path d="M${x} 24V84M${x - 11} 72L${x} 86L${x + 11} 72" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" ${c === 'U' ? `transform="rotate(180 ${x} 55)"` : ''}/>`; s += tx(x, 122, i % 2 ? '&' : i / 2 + 1, { s: 19, f: v ? A : S }); });
    return svg(330, 142, s, 'dib-ancho', 'Strumming pattern');
  };
  /* Frase en tablatura, con la nota de ahora encendida. pie: 'pua' (flechas) o letras separadas por espacios. */
  Dib.frase = function (t, k, pie) {
    const l = D.frase(t), alza = /[hq]( |$)/.test(t) ? 14 : 0, abajo = (pie || /p( |$|\+)/.test(t) ? 182 : 162) + alza, X = i => 50 + i * 36, Y = c => 26 + alza + (5 - c) * 21, le = pie && pie !== 'pua' ? pie.split(' ') : null; let s = k != null && k >= 0 ? `<rect x="${X(k) - 17}" y="10" width="34" height="${abajo - 18}" rx="12" fill="#e8f1fb"/>` : '';
    for (let c = 0; c < 6; c++) s += `<path d="M24 ${Y(c)}H326" stroke="${G}" stroke-width="${(2.6 - c * 0.28).toFixed(1)}"/>` + tx(11, Y(c) + 5, App.nom('EADGBE'[c]), { s: App.datos.latino ? 11 : 13, f: S });
    l.forEach((q, i) => {
      const v = i === k; (q || []).forEach(n => { const y = Y(n.c), tt = n.m === 'x' ? '×' : String(n.f);
        if (/[hqs]/.test(n.m) && i) { const a = X(i - 1), h = X(i); s += n.m === 's' ? `<path d="M${a + 12} ${y + 5}L${h - 12} ${y - 5}" stroke="${A}" stroke-width="2.500" stroke-linecap="round"/>` : `<path d="M${a + 4} ${y - 12}Q${(a + h) / 2} ${y - 26} ${h - 4} ${y - 12}" fill="none" stroke="${A}" stroke-width="2.200"/>` + tx((a + h) / 2, y - 23, n.m === 'h' ? 'H' : 'P', { s: 12, w: 700, f: A }); }
        s += `<rect x="${X(i) - 11}" y="${y - 10}" width="22" height="20" rx="7" fill="${v ? A : '#fff'}"/>` + tx(X(i), y + 6, tt, { s: 17, w: 700, f: v ? '#fff' : T });
        if (n.m === 'b') s += `<path d="M${X(i) + 11} ${y - 2}Q${X(i) + 24} ${y - 4} ${X(i) + 24} ${y - 20}M${X(i) + 19} ${y - 15}L${X(i) + 24} ${y - 21}L${X(i) + 29} ${y - 15}" fill="none" stroke="${A}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`; });
      if ((q || []).some(n => n.m === 'p')) s += tx(X(i), 154 + alza, 'PM', { s: 12, w: 700, f: v ? A : S });
      if (q && pie === 'pua') s += `<path d="M${X(i)} 144V160M${X(i) - 5} 154L${X(i)} 161L${X(i) + 5} 154" fill="none" stroke="${v ? A : S}" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" ${i % 2 ? `transform="rotate(180 ${X(i)} 152.500)"` : ''}/>`;
      if (le && le[i] !== '-') s += tx(X(i), 157 + alza, le[i], { s: 14, w: 700, f: v ? A : S });
      s += tx(X(i), abajo, i % 2 ? '&' : i / 2 + 1, { s: 15, f: v ? A : S });
    });
    return svg(334, abajo + 8, s, 'dib-ancho dib-frase', 'Tab');
  };
  /* Palm mute: la mano sobre el puente, vista de frente. */
  Dib.puente = function (q) {
    const ok = q === 'bien', x = ok ? 74 : 150; let s = `<rect x="4" y="16" width="322" height="150" rx="22" fill="#d8b27c"/><circle cx="252" cy="91" r="44" fill="${T}"/><rect x="40" y="38" width="30" height="106" rx="6" fill="#5b3a2c"/><rect x="60" y="44" width="5" height="94" rx="2" fill="#ece7d5"/>`;
    for (let i = 0; i < 6; i++) s += `<path d="M62 ${58 + i * 13}H326" stroke="${i < 3 ? '#7d6331' : '#8d9190'}" stroke-width="${3.2 - i * 0.35}"/>`;
    s += `<g transform="translate(${x} 0)"><rect x="-15" y="42" width="32" height="104" rx="16" fill="${ok ? A : '#c9a48c'}" opacity=".9"/><path d="M4 56Q46 40 88 74" fill="none" stroke="${ok ? A : '#c9a48c'}" stroke-width="20" stroke-linecap="round" opacity=".9"/><path d="M84 66L104 72L90 90Z" fill="#fff" stroke="${T}" stroke-width="2"/></g>` + bola(300, 146, 14, ok ? '✓' : '×', ok ? '#1f7a37' : '#c4001a') + tx(55, 158, 'Bridge', { s: 13, f: '#5b3a2c' });
    return svg(330, 178, s, 'dib-ancho', 'Hand on the bridge');
  };
  /* La púa entre el pulgar y el índice; a la derecha, cuánto asoma. */
  Dib.pua = function (q) {
    const pu = (x, y, k) => `<path d="M${x - 26 * k} ${y - 26 * k}Q${x} ${y - 40 * k} ${x + 26 * k} ${y - 26 * k}Q${x + 24 * k} ${y + 8 * k} ${x} ${y + 34 * k}Q${x - 24 * k} ${y + 8 * k} ${x - 26 * k} ${y - 26 * k}Z" fill="${A}"/>`;
    const mano = (x, y, k) => `<path d="M${x - 96 * k} ${y - 34 * k}Q${x - 30 * k} ${y - 52 * k} ${x + 22 * k} ${y - 12 * k}" fill="none" stroke="#e8c4a6" stroke-width="${34 * k}" stroke-linecap="round"/>` + pu(x, y + 14 * k, k) + `<path d="M${x - 100 * k} ${y + 10 * k}Q${x - 50 * k} ${y + 6 * k} ${x + 4 * k} ${y - 8 * k}" fill="none" stroke="#c9a48c" stroke-width="${32 * k}" stroke-linecap="round"/>`;
    if (q === 'mano') return svg(330, 178, mano(190, 88, 1.35), 'dib-ancho', 'Pick between thumb and index');
    const u = (x, y, ok) => `<g transform="translate(${x} 0)">${pu(80, y, 0.95)}<rect x="28" y="34" width="104" height="42" rx="21" fill="#c9a48c"/><path d="M8 122H152" stroke="${T}" stroke-width="3"/>${bola(80, 158, 14, ok ? '✓' : '×', ok ? '#1f7a37' : '#c4001a')}</g>`;
    return svg(330, 178, u(2, 88, 0) + u(168, 58, 1), 'dib-ancho', 'How much pick to show');
  };
  /* Consejos para practicar. */
  Dib.idea = function (q) {
    if (q === 'dias') return svg(330, 150, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => tx(33 + i * 44, 44, x, { s: 16, f: S }) + bola(33 + i * 44, 78, 17, '✓', i < 6 ? '#1f7a37' : A)).join('') + tx(165, 132, '10 min', { s: 22, w: 700 }), 'dib-ancho', 'A little every day');
    if (q === 'vuelta') return svg(330, 170, `<rect x="30" y="52" width="92" height="70" rx="20" fill="#e8f1fb"/><rect x="208" y="52" width="92" height="70" rx="20" fill="#e8f1fb"/>${tx(76, 98, App.nom('G'), { s: 34, w: 700, f: A })}${tx(254, 98, App.nom('D'), { s: 34, w: 700, f: A })}<path d="M100 40Q165 4 230 40M219 28L232 41L215 46M230 134Q165 170 100 134M111 146L98 133L115 128" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`, 'dib-ancho', 'Repeat two chords');
    const p = (g, r) => { const a = g / 57.3; return `${(165 + r * Math.sin(a)).toFixed(1)} ${(146 - r * Math.cos(a)).toFixed(1)}`; }, arco = (a, z, c) => `<path d="M${p(a, 108)}A108 108 0 0 1 ${p(z, 108)}" fill="none" stroke="${c}" stroke-width="20"/>`;
    return svg(330, 176, arco(-80, -28, '#1f7a37') + arco(-24, 24, G) + arco(28, 80, G) + `<path d="M165 146L${p(-54, 84)}" stroke="${T}" stroke-width="7" stroke-linecap="round"/><circle cx="165" cy="146" r="11" fill="${T}"/>` + tx(58, 172, 'Slow', { s: 16, f: '#1f7a37', w: 700 }) + tx(272, 172, 'Fast', { s: 16, f: S }), 'dib-ancho', 'Slow speed');
  };
  /* Guitarra sobre la pierna, con lo importante marcado. */
  Dib.cuerpo = function (q) {
    const m = { muslo: [120, 162], cuello: [262, 44], brazo: [72, 62] }[q];
    const s = `<g ${zur() ? 'transform="matrix(-1 0 0 1 330 0)"' : ''}><rect x="10" y="164" width="250" height="34" rx="17" fill="#dcdce0"/><g transform="rotate(-20 120 110)"><rect x="150" y="98" width="150" height="20" fill="#5b3a2c"/><rect x="296" y="93" width="32" height="30" rx="5" fill="#3b261d"/><path d="M34 108C34 62 78 52 106 72C122 62 164 66 164 108C164 150 122 154 106 144C78 164 34 154 34 108Z" fill="#d8b27c"/><circle cx="126" cy="108" r="19" fill="${T}"/><rect x="62" y="96" width="8" height="24" rx="2" fill="#5b3a2c"/><path d="M66 104H300M66 108H300M66 112H300" stroke="#f3ead8" stroke-width="1"/></g>${q === 'brazo' ? `<path d="M8 26Q46 30 78 66T128 108" fill="none" stroke="${A}" stroke-width="20" stroke-linecap="round" opacity=".85"/>` : `<g class="late"><circle cx="${m[0]}" cy="${m[1]}" r="21" fill="none" stroke="${A}" stroke-width="6"/></g>`}${q === 'cuello' ? `<path d="M300 78V26M290 38L300 24L310 38" fill="none" stroke="${A}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</g>`;
    return svg(330, 204, s, 'dib-ancho', 'Guitar on your lap');
  };

  /* Un paso cualquiera. */
  Dib.paso = function (p, k, ps, c) {
    const ac = (n, l, i, ant, parte) => { const q = l[i]; return `<div class="dib-dos">${Dib.acorde(n, l, i, ant, parte)}<div><b class="${(ant || '').length + n.length > (ant ? 5 : 4) ? 'largo' : ''}">${ant ? App.nom(ant) + '<i>→</i>' : ''}${App.nom(n)}</b>${Dib.mano(q && (q.d || q.alza))}${Dib.tab(n, l, i, parte)}</div></div>`; };
    if (c && c.n) return ac(c.n, ps, k, c.ant);
    if (p.ac) return ac(p.ac, D.pasos(p.ac), null, null, p.parte);
    if (p.frase) return Dib.frase(p.frase, null, p.pie); if (p.puente) return Dib.puente(p.puente); if (p.pua) return Dib.pua(p.pua); if (p.idea) return Dib.idea(p.idea); if (p.mano != null) return Dib.mano(p.mano, 1); if (p.yema) return Dib.yema(p.yema); if (p.ritmo) return Dib.ritmo(p.ritmo, p.en); if (p.cuerpo) return Dib.cuerpo(p.cuerpo); return Dib.mastil(p);
  };
  Dib.fichas = g => `<div class="fichas">${[['Finger', g.d], [g.c.length > 1 ? 'Strings' : 'String', g.c.length > 1 ? `${6 - g.c[0]}–${6 - g.c[g.c.length - 1]}` : 6 - g.c[0]], ['Fret', g.f]].map(([a, b]) => `<div>${a}<strong>${b}</strong></div>`).join('')}</div>`;
})();
