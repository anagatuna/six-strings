/* Contenido: digitaciones, patrones, lecciones y canciones tradicionales. */
(function (G) {
  'use strict';
  const M = G.Motor || require('./motor.js');
  const D = {};
  D.CUERDAS = [40, 45, 50, 55, 59, 64]; // de la 6.ª (grave) a la 1.ª (aguda)
  const ab = (t, d) => ({ t: [...t].map(c => c === 'x' ? -1 : +c), d: [...d].map(Number) });
  const ABIERTOS = {
    C: ab('x32010', '032010'), A: ab('x02220', '001230'), G: ab('320003', '210003'), E: ab('022100', '023100'), D: ab('xx0232', '000132'),
    Am: ab('x02210', '002310'), Em: ab('022000', '023000'), Dm: ab('xx0231', '000231'),
    E7: ab('020100', '020100'), A7: ab('x02020', '002030'), D7: ab('xx0212', '000213'), G7: ab('320001', '320001'), C7: ab('x32310', '032410'), B7: ab('x21202', '021304'),
    Am7: ab('x02010', '002010'), Em7: ab('020000', '020000'), Dm7: ab('xx0211', '000211'),
    Cmaj7: ab('x32000', '032000'), Fmaj7: ab('xx3210', '003210'), Amaj7: ab('x02120', '002130'), Dmaj7: ab('xx0222', '000111'), Gmaj7: ab('320002', '320001'),
    Dsus4: ab('xx0233', '000134'), Dsus2: ab('xx0230', '000130'), Asus4: ab('x02230', '001240'), Asus2: ab('x02200', '001200'), Esus4: ab('022200', '023400'),
    Cadd9: ab('x32030', '021030'), Gadd9: ab('320203', '210304')
  };
  const FE = { '': ['022100', '134211'], m: ['022000', '134111'], 7: ['020100', '131211'], m7: ['020000', '131111'], maj7: ['021100', '142311'], sus4: ['022200', '123411'] };
  const FA = { '': ['x02220', '012341'], m: ['x02210', '013421'], 7: ['x02020', '013141'], m7: ['x02010', '013121'], maj7: ['x02120', '013241'], sus2: ['x02200', '013411'], sus4: ['x02230', '012341'] };
  D.forma = function (n) {
    const p = M.parse(n); if (!p) return null;
    const k = M.nombre(p.r, p.t);
    if (ABIERTOS[k]) return ABIERTOS[k];
    const t = p.t;
    if (t === 'add9') { let r = (p.r + 3) % 12; if (r < 3) r += 12; return { t: [-1, r, r - 1, r - 3, r, -1], d: [0, 3, 2, 1, 4, 0] }; }
    if (t === 'dim') return { t: [-1, p.r === 9 ? 12 : (p.r + 3) % 12, 0, 0, 0, -1].map((v, i, a) => i > 1 && i < 5 ? a[1] + [1, 2, 1][i - 2] : v), d: [0, 1, 2, 4, 3, 0] };
    const fe = (p.r - 4 + 12) % 12 || 12, fa = (p.r - 9 + 12) % 12 || 12;
    const usaE = FE[t] && (!FA[t] || fe <= fa), [f, d] = usaE ? FE[t] : FA[t], b = usaE ? fe : fa;
    return { t: [...f].map(c => c === 'x' ? -1 : +c + b), d: [...d].map(Number), cejilla: b };
  };
  D.facil = n => { const p = M.parse(n); return !!p && !!ABIERTOS[M.nombre(p.r, p.t)]; };
  D.midis = function (n) { const f = D.forma(n); return f ? f.t.map((q, i) => q < 0 ? null : D.CUERDAS[i] + q) : []; };

  /* 8 corcheas. A = abajo, U = arriba, - = pasa sin tocar */
  D.PATRONES = [
    { id: 'negras', n: 'Four downs', p: 'A-A-A-A-', nota: 'One per beat. Everything else builds on this.' },
    { id: 'corcheas', n: 'Down and up', p: 'AUAUAUAU', nota: 'Your hand swings down and up like a pendulum.' },
    { id: 'popular', n: 'Campfire', p: 'A-AU-UAU', nota: 'Works for hundreds of songs in 4/4.' },
    { id: 'balada', n: 'Ballad', p: 'A---A-AU', nota: 'Let the first strum ring.' },
    { id: 'pop', n: 'Light pop', p: 'A-AUA-AU', nota: 'Steady and easy to sing over.' }
  ];
  /* Afinaciones, de la cuerda 6 a la 1. baja: medios tonos por debajo de la normal, para las canciones que la piden. */
  const af = (id, t, n, baja) => ({ id, t, n, ...(baja ? { baja } : {}) }), mas = k => D.CUERDAS.map(m => m + k);
  D.AFINACIONES = [
    ['Common', [af('estandar', 'Standard', D.CUERDAS), af('drop-d', 'Drop D', [38, 45, 50, 55, 59, 64]), af('medio', 'Half step down', mas(-1), -1), af('entero', 'Full step down', mas(-2), -2)]],
    ['Lower', [af('tres', '1½ steps down', mas(-3), -3), af('cuatro', '2 steps down', mas(-4), -4), af('drop-cs', 'Drop C♯', [37, 44, 49, 54, 58, 63]), af('drop-c', 'Drop C', [36, 43, 48, 53, 57, 62]), af('doble-d', 'Double drop D', [38, 45, 50, 55, 59, 62])]],
    ['Open', [af('open-g', 'Open G', [38, 43, 50, 55, 59, 62]), af('open-d', 'Open D', [38, 45, 50, 54, 57, 62]), af('open-e', 'Open E', [40, 47, 52, 56, 59, 64]), af('open-a', 'Open A', [40, 45, 52, 57, 61, 64]), af('open-c', 'Open C', [36, 43, 48, 55, 60, 64]), af('dadgad', 'DADGAD', [38, 45, 50, 55, 57, 62])]]
  ];
  D.PROGRESIONES = [['Em', 'Am'], ['G', 'D', 'Em', 'C'], ['Am', 'Dm', 'E', 'Am'], ['D', 'A', 'G', 'A'], ['C', 'Am', 'F', 'G'], ['E', 'A', 'B7', 'E']];
  D.ESCALAS = {
    'Minor pentatonic': [0, 3, 5, 7, 10], 'Major pentatonic': [0, 2, 4, 7, 9], 'Blues': [0, 3, 5, 6, 7, 10], 'Major': [0, 2, 4, 5, 7, 9, 11], 'Natural minor': [0, 2, 3, 5, 7, 8, 10]
  };

  /* ---------- Explicaciones ----------
     En pantalla va un dibujo y muy pocas palabras (t); el detalle lo cuenta la voz (v).
     En ambos, {Em} es un acorde y [E] una nota. En v, | separa trozos que se graban aparte (ver herramientas/voces.mjs). */
  const DEDO = ['', 'Index finger', 'Middle finger', 'Ring finger', 'Little finger'];
  const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], cds = c => `string${c.length > 1 ? 's' : ''} ${lista(c.map(i => 6 - i))}`;
  D.DEDO = DEDO;
  /* Dedos de un acorde: { d: dedo, f: traste, c: cuerdas que pisa }, la cejilla primero y luego de grave a aguda. */
  D.dedos = n => { const f = D.forma(n), g = {}; f.t.forEach((q, i) => { if (q > 0) (g[f.d[i]] = g[f.d[i]] || { d: f.d[i], f: q, c: [] }).c.push(i); }); return Object.values(g).sort((a, b) => (b.c.length > 1) - (a.c.length > 1) || a.c[0] - b.c[0]); };
  D.sitio = g => g.c.length > 1 ? `${DEDO[g.d]} flat across strings ${6 - g.c[0]} to ${6 - g.c[g.c.length - 1]}, fret ${g.f}.` : `${DEDO[g.d]}, string ${6 - g.c[0]}, fret ${g.f}.`;
  D.pasos = function (n) {
    const f = D.forma(n); if (!f) return []; const o = D.dedos(n).map(g => ({ ...g, v: D.sitio(g) })), de = q => f.t.map((v, i) => q(v) ? i : -1).filter(i => i >= 0), son = de(v => v >= 0), aire = de(v => v === 0), no = de(v => v < 0);
    if (aire.length) o.push({ c: aire, t: `Open: ${cds(aire)}`, v: `Leave ${cds(aire)} open.` });
    if (no.length) o.push({ c: no, no: true, t: `Don’t play ${cds(no)}`, v: `Don’t play ${cds(no)}.` });
    o.push({ c: son, fin: true, t: `Strum from string ${6 - son[0]}`, v: `Strum down from string ${6 - son[0]}.` }); return o;
  };
  /* Qué hace cada dedo para ir de un acorde a otro. */
  D.movimiento = function (a, b) {
    const A = {}, quedan = [], van = [], fuera = []; D.dedos(a).forEach(g => A[g.d] = g);
    D.dedos(b).forEach(y => { const x = A[y.d]; delete A[y.d]; if (x && x.f === y.f && String(x.c) === String(y.c)) quedan.push({ ...y, t: `${DEDO[y.d]} stays`, v: `${DEDO[y.d]} stays where it is.` }); else van.push({ ...y, de: x, v: D.sitio(y) }); });
    Object.values(A).forEach(x => fuera.push({ c: [], alza: x.d, t: `Lift finger ${x.d}`, v: `Lift your ${DEDO[x.d].toLowerCase()}.` }));
    return [...quedan, ...fuera, ...van, D.pasos(b).pop()];
  };
  /* Cada tiempo del patrón, para decirlo mientras se ilumina. */
  D.cuenta = p => [0, 2, 4, 6].map(i => ({ i, v: `Beat ${i / 2 + 1}. ` + { 'A-': 'Down.', AU: 'Down, up.', '-U': 'Miss, up.', '--': 'Let it ring.' }[p.substr(i, 2)] }));

  /* Texto de la voz en trozos grabados. lat: notas como Do, Re, Mi. */
  const TIPO = { '': 'major', m: 'minor', 7: 'seven', m7: 'minor seven', maj7: 'major seven', sus2: 'suspended two', sus4: 'suspended four', add9: 'add nine', dim: 'diminished' }, LAT = { C: 'Doh', D: 'Ray', E: 'Mee', F: 'Fah', G: 'Sole', A: 'Lah', B: 'See' };
  const nota = (n, lat) => (lat ? LAT[n[0]] : n[0]) + (n[1] === '#' ? ' sharp' : n[1] === 'b' ? ' flat' : '');
  D.trozos = (t, lat) => t.split(/(\{[^}]+\}|\[[^\]]+\]|\|)/).map(s => {
    if (s[0] === '[') return nota(s.slice(1), lat);
    if (s[0] === '{') { const m = /^([A-G][#b]?)(.*)$/.exec(s.slice(1, -1)); return m ? nota(m[1], lat) + ' ' + (TIPO[m[2]] || m[2]) : ''; }
    return s.replace(/’/g, "'").trim();
  }).filter(s => /\w/.test(s));
  /* Frases sueltas de los ejercicios. */
  D.FRASES = {
    acorde: 'Let’s build |', ahora: 'Now strum it three times.', bien: 'Good. Two more.', otra: 'One more.', logrado: 'Great, you’ve got it!', oigo: 'That sounded like |', revisa: '| Check your fingers.', zumba: 'That wasn’t clear. Play one string at a time, and find the one that buzzes.',
    cambio: 'From |', a: '| to |', cuando: 'When you’re ready, press Start. You have one minute.', lista: 'Start with |', ya: '| Go!', mitad: 'Halfway.', diez: 'Ten seconds.', tiempo: 'Time’s up. Changes: |', mejor: '| That’s your best so far!',
    patron: 'Watch the pattern.', entra: 'Press Start. You’ll hear four clicks, and then you come in.', cuatro: 'That’s four bars. Keep going, or press Stop.', firme: 'Very steady timing.', buen: 'Good timing.', despacio: 'Some strums are early or late. Slow down a little.',
    progresion: 'Four beats on each chord.', aviso: 'I’ll say each chord a little before you change. Press Start.', hecho: 'Done. Chords on time: |', fin: 'Done!',
    escala: 'One note at a time. Start here.', completa: 'Scale complete. Well done!', aire: 'open.',
    afinar: 'Let’s tune your guitar. Pluck string 6, the thickest, and let it ring.', clavija: 'I’ll tell you which way to turn its peg.', bajo: 'Too low. Tighten it.', alto: 'Too high. Loosen it.', afinada: 'In tune! |', sigue: '| Now string |', seis: 'All six are ready.',
    cancion: 'I’ll wait at each chord until I hear it. Start with |', otravez: '| again.', toca: 'Now |', final: 'Song complete. Well done!',
    oye: 'Listen first.', solo: 'Press Start. Two rounds with me, and two on your own.', bis: 'Done! Go again a little faster, or move on.', oido: 'Listen, and tap the chord you hear.', eso: 'Yes, that’s it.', era: 'Not that one. It was |', oidos: 'Good ears!',
    next: 'Tap Next when you’re ready.', acaba: 'That’s the end of the lesson. Tap Finish lesson.', mic: 'Turn on the microphone, so I can hear you.', prueba: 'This is how I’ll talk.'
  };

  /* leer(título, viñetas). Viñeta: [texto corto, voz, dibujo], con el dibujo de dibujos.js; ac o nota además suenan. */
  const leer = (t, d) => ({ k: 'leer', t, d: d.map(([t, v, dib]) => ({ t, v, ...dib })) }), ac = a => ({ k: 'acorde', a }), cam = (a, b) => ({ k: 'cambio', a, b }), ras = (p, bpm, a) => ({ k: 'rasgueo', p, bpm, a }), pro = (a, bpm) => ({ k: 'progresion', a, bpm });
  /* Frase en tablatura: «cuerda.traste» y cómo suena: p con palm mute, x apagada, h martillo, q tirón, s deslizada, b estirada. «+» junta notas y «-» es silencio. */
  D.frase = t => t.split(' ').map(z => z === '-' ? null : z.split('+').map(q => { const m = /^([1-6])\.(\d+)([pxhqsb]?)$/.exec(q); return { c: 6 - m[1], f: +m[2], m: m[3] }; }));
  /* o: { pie: 'pua' flechas o letras de los dedos, ac: acorde que se deja puesto } */
  const fra = (t, bpm, o) => ({ k: 'frase', n: t, bpm, ...o });
  D.UNIDADES = [
    { t: 'First sounds', l: [
      { id: 'postura', t: 'Posture and tuning', p: [
        leer('Get comfortable', [
          ['Curve on your thigh', 'Rest the curve of the guitar on your thigh, with its back against your chest.', { cuerpo: 'muslo' }],
          ['Neck slightly up', 'Keep the neck tilted slightly up.', { cuerpo: 'cuello' }],
          ['Arm over the top', 'Rest your strumming arm on top of the body, so your hand falls over the hole.', { cuerpo: 'brazo' }],
          ['Thumb behind the neck', 'Put your other thumb behind the neck, curve your fingers over the strings, and drop your shoulders.', { mano: 0 }]]),
        leer('The six strings', [
          ['String 6: [E]', 'String 6 is the thickest, and the closest to your face. |[E]', { cuerda: 0, nota: 0 }], ['String 5: [A]', 'String 5. |[A]', { cuerda: 1, nota: 1 }], ['String 4: [D]', 'String 4. |[D]', { cuerda: 2, nota: 2 }], ['String 3: [G]', 'String 3. |[G]', { cuerda: 3, nota: 3 }], ['String 2: [B]', 'String 2. |[B]', { cuerda: 4, nota: 4 }], ['String 1: high [E]', 'String 1 is the thinnest. It’s also |[E]|, but much higher.', { cuerda: 5, nota: 5 }]]),
        { k: 'afinar' }] },
      { id: 'em', t: 'Your first chord', p: [
        leer('Fingers and frets', [
          ['1 is your index', 'Your fingers have numbers. One is your index.', { mano: 1 }], ['2 is your middle', 'Two is your middle finger.', { mano: 2 }], ['3 is your ring finger', 'Three is your ring finger.', { mano: 3 }], ['4 is your little finger', 'And four is your little finger.', { mano: 4 }],
          ['Fret 1', 'Frets are the spaces between the metal bars. This is fret one, next to the tuning pegs.', { traste: 1 }], ['Fret 2', 'This is fret two, and so on toward the body.', { traste: 2 }]]),
        leer('Read the drawing', [
          ['Lines down: strings', 'In the drawing, the lines going down are the strings. The thickest one is string 6.', { ac: 'Em', parte: 'cuerdas', mudo: 1 }],
          ['Spaces: frets', 'The spaces between the lines across are the frets.', { ac: 'Em', parte: 'trastes', mudo: 1 }],
          ['Dot: finger and place', 'Each dot shows where to press, and which finger to use.', { ac: 'Em', parte: 'puntos', mudo: 1 }],
          ['○ open   × don’t play', 'A circle means play that string open. A cross means don’t play it.', { ac: 'Am', parte: 'arriba', mudo: 1 }],
          ['Tab: string and fret', 'The tab says the same with numbers. Each line is a string, and the number is the fret. Zero means open.', { ac: 'Em', parte: 'tab', mudo: 1 }]]),
        leer('A clean sound', [
          ['Close to the metal bar', 'Press right next to the metal bar, but not on top of it. Far from the bar, the string buzzes.', { yema: 'cerca' }],
          ['With your fingertip', 'Press with the very tip of your finger. If it lies flat, it mutes the string next to it.', { yema: 'punta' }]]),
        ac('Em')] },
      { id: 'am', t: 'Second chord and first change', p: [ac('Am'), cam('Em', 'Am')] },
      { id: 'pulso', t: 'Keeping time', p: [
        leer('Feel the beat', [
          ['Tap your foot: 1 2 3 4', 'Tap your foot and count: one, two, three, four. Slow and even.', { ritmo: 'A-A-A-A-' }],
          ['Strum down on each one', 'Strum down each time your foot lands. If you make a mistake, don’t stop. Come back in on one.', { ritmo: 'A-A-A-A-', en: [0, 2, 4, 6] }]]), ras('negras', 65, 'Em')] }] },
    { t: 'Open chords', l: [
      { id: 'ead', t: 'Three major chords', p: [leer('Dark and bright', [['{Em}: dark', 'Minor chords sound darker. This is |{Em}', { ac: 'Em' }], ['{E}: bright', 'Major chords sound brighter. Add one finger, and you get |{E}', { ac: 'E' }]]), ac('E'), ac('A'), ac('D'), cam('A', 'D')] },
      { id: 'gc', t: 'The two you’ll use most', p: [ac('G'), ac('C'), cam('G', 'C')] },
      { id: 'fogata', t: 'The campfire strum', p: [leer('Your hand never stops', [
        ['Down on 1 2 3 4', 'Your hand goes down on every number.', { ritmo: 'AUAUAUAU', en: [0, 2, 4, 6] }], ['Up on each “&”', 'And it goes up in between. On the way up, brush only the thinnest strings.', { ritmo: 'AUAUAUAU', en: [1, 3, 5, 7] }],
        ['Gap: move, don’t touch', 'When there’s a gap, your hand still moves, but it doesn’t touch the strings.', { ritmo: 'A-AU-UAU', en: [1, 4] }]]), ras('corcheas', 60, 'G'), ras('popular', 65, 'G')] },
      { id: 'cuatro', t: 'Four chords in a row', p: [cam('G', 'D'), pro(['G', 'D', 'Em', 'C'], 60)] },
      { id: 'cancion1', t: 'Your first song', p: [leer('Two chords are enough', [['{G}', 'This song only has two chords. The first one is |{G}', { ac: 'G' }], ['{D}', 'And the other one is |{D}', { ac: 'D' }]]), { k: 'cancion', id: 'cucaracha' }] }] },
    { t: 'Essential techniques', l: [
      { id: 'pua', t: 'Holding the pick', p: [leer('A loose grip', [
        ['Thumb over index', 'Hold the pick between your thumb and the side of your index finger.', { pua: 'mano' }],
        ['Only the tip shows', 'Let only a small tip stick out. Too much, and it gets stuck in the strings.', { pua: 'punta' }],
        ['Down, then up', 'Go down on the number, and up on the and. Small moves, from your wrist.', { frase: '3.0 3.0 3.0 3.0 3.0 3.0 3.0 3.0', pie: 'pua' }]]),
        fra('3.0 3.0 3.0 3.0 2.0 2.0 2.0 2.0', 60, { pie: 'pua' })] },
      { id: 'palm', t: 'Palm mute', p: [leer('Short and punchy', [
        ['Side of your hand on the bridge', 'Rest the side of your picking hand on the strings, right where they meet the bridge.', { puente: 'bien' }],
        ['Too far in: no note', 'If your hand is too far in, you only hear a click. Slide it back toward the bridge.', { puente: 'lejos' }],
        ['Open', 'This is an open string.', { frase: '6.0 - 6.0 - 6.0 - 6.0 -' }],
        ['Palm muted', 'And this is the same string with palm mute. Short, but you still hear the note.', { frase: '6.0p - 6.0p - 6.0p - 6.0p -' }]]),
        fra('6.0p 6.0p 6.0p 6.0p 6.0p 6.0p 6.0p 6.0p', 70, { t: 'Even and quiet' }), fra('6.0p 6.0p 6.3 6.0p 6.0p 6.5 6.0p 6.3', 65, { t: 'Mute, then let it ring' })] },
      { id: 'apagar', t: 'Muted strums', p: [leer('Turn the strings into a drum', [
        ['Touch, don’t press', 'Lay your fingers across the strings without pressing them down.', { yema: 'roza' }],
        ['You hear a “chk”', 'Now strum. You should hear a dry click, with no notes.', { ritmo: 'A-A-A-A-', chk: 1 }]]), { ...ras('corcheas', 70, 'Em'), m: 'x' }, ras('popular', 65, 'Em')] },
      { id: 'quinta', t: 'Power chords', p: [leer('Two notes, big sound', [
        ['Index: string 6, fret 3', 'Put your index finger on string 6, fret 3.', { dedos: [[1, 3, 0]] }],
        ['Ring: string 5, fret 5', 'And your ring finger on string 5, fret 5. Play only those two strings.', { dedos: [[1, 3, 0], [3, 5, 1]] }],
        ['Same shape, new chord', 'Slide the whole shape along the neck, and every fret is a new power chord.', { desde: 3, dedos: [[1, 5, 0], [3, 7, 1]] }]]),
        fra('6.3+5.5 - 6.3+5.5 - 6.5+5.7 - 6.5+5.7 -', 70, { t: 'Move the shape' }), fra('6.3+5.5p 6.3+5.5p 6.3+5.5 - 6.5+5.7p 6.5+5.7p 6.5+5.7 -', 65, { t: 'Add palm mute' })] },
      { id: 'dedos', t: 'Fingerpicking', p: [leer('One finger per string', [
        ['Thumb: strings 6, 5, 4', 'Your thumb plays the three thick strings.', { frase: '6.0 - 5.0 - 4.0 - 5.0 -', pie: 'T - T - T - T -' }],
        ['Index, middle, ring: 3, 2, 1', 'Your index finger plays string 3, your middle finger string 2, and your ring finger string 1.', { frase: '3.0 - 2.0 - 1.0 - 2.0 -', pie: 'I - M - R - M -' }],
        ['Hold {C}', 'Now hold this chord, and don’t lift your fingers. |{C}', { ac: 'C' }]]),
        fra('5.3 3.0 2.1 3.0 1.0 3.0 2.1 3.0', 60, { pie: 'T I M I R I M I', ac: 'C' })] },
      { id: 'ligados', t: 'Hammer-ons and pull-offs', p: [leer('Two notes, one pick', [
        ['H: hammer on', 'Pick the open string, then drop your finger on fret 2, hard and fast. It sounds without picking again.', { frase: '3.0 3.2h - - 3.0 3.2h - -' }],
        ['P: pull off', 'Now the other way. Pick fret 2, and pull your finger down and off, so the open string sounds.', { frase: '3.2 3.0q - - 3.2 3.0q - -' }]]),
        fra('3.0 3.2h 3.0 3.2h 4.0 4.2h 4.0 4.2h', 55, { t: 'Hammer-ons' }), fra('3.2 3.0q 3.2 3.0q 2.3 2.0q 2.3 2.0q', 55, { t: 'Pull-offs' })] }] },
    { t: 'Learn faster', l: [
      { id: 'practicar', t: 'How to practice', p: [leer('Small and slow wins', [
        ['Slow enough to be perfect', 'Play as slowly as you need to make no mistakes. Speed comes by itself.', { idea: 'lento' }],
        ['Repeat only the hard part', 'Don’t start the song over. Take the two chords that stop you, and repeat them for one minute.', { idea: 'vuelta' }],
        ['A little every day', 'Ten minutes every day beat two hours on Sunday.', { idea: 'dias' }]]), cam('G', 'D')] },
      { id: 'rapidos', t: 'Faster chord changes', p: [leer('Move less', [
        ['Find the fingers that stay', 'From |{C}| to |{Am}| only one finger moves. Keep the others down.', { ac: 'C' }],
        ['All fingers land together', 'Lift your fingers just a little, make the new shape in the air, and land with all of them at once.', { ac: 'G' }],
        ['Never miss beat one', 'If you’re late, strum anyway on one. Keeping time matters more than a perfect chord.', { ritmo: 'A-A-A-A-', en: [0] }]]), cam('C', 'Am'), cam('G', 'C')] },
      { id: 'zumba', t: 'Why does it buzz?', p: [leer('Three quick checks', [
        ['Closer to the metal bar', 'First, move your finger closer to the metal bar.', { yema: 'cerca' }],
        ['Stand on your fingertip', 'Second, curve your finger, so it doesn’t touch the next string.', { yema: 'punta' }],
        ['Thumb behind the neck', 'Third, lower your thumb behind the neck. It gives you strength and room.', { mano: 0 }]]), ac('C')] },
      { id: 'cuatropasos', t: 'Learn any song in 4 steps', p: [leer('One thing at a time', [
        ['1. Tap along', 'One. Listen to the song and tap your foot, without the guitar.', { ritmo: 'A-A-A-A-' }],
        ['2. One strum per chord', 'Two. Play each chord once, right when it changes.', { ritmo: 'A-------', en: [0] }],
        ['3. Loop the hardest change', 'Three. Find the change that slows you down, and practice only that one.', { idea: 'vuelta' }],
        ['4. Add the strumming', 'Four. Add the strumming slowly, and then play with the song.', { ritmo: 'A-AU-UAU' }]]), pro(['G', 'D', 'Em', 'C'], 60)] }] },
    { t: 'More colors', l: [
      { id: 'menores', t: 'Minor chords', p: [ac('Dm'), pro(['Am', 'Dm', 'E', 'Am'], 60)] },
      { id: 'septimas', t: 'Seventh chords', p: [leer('Question and answer', [['{E7}: a question', 'A seventh chord sounds unfinished, like a question. |{E7}', { ac: 'E7' }], ['{A}: the answer', 'And this one answers it. |{A}', { ac: 'A' }]]), ac('E7'), ac('A7'), ac('D7'), cam('E7', 'A7')] },
      { id: 'cejilla', t: 'Getting to barre chords', p: [ac('Fmaj7'), leer('The full barre', [
        ['One finger, all strings', 'In a barre chord, your index finger presses all the strings at once. Lay it straight, right next to the metal bar.', { ac: 'F', parte: 'cejilla', mudo: 1 }],
        ['Pull with your arm', 'Keep your thumb behind the neck, and pull back gently with your arm. It takes weeks, so practice a little each day, and stop if your wrist hurts.', { mano: 0 }]]), ac('F')] }] },
    { t: 'Playing melodies', l: [
      { id: 'penta', t: 'The pentatonic scale', p: [leer('One finger per fret', [['Index on fret 5', 'Move your hand up the neck, with your index finger over fret 5.', { desde: 4, dedos: [[1, 5]] }], ['One finger per fret', 'Use one finger for each fret. Your little finger reaches fret 8.', { desde: 4, dedos: [[1, 5], [2, 6], [3, 7], [4, 8]] }]]), { k: 'escala', r: 9, e: 'Minor pentatonic', a: 5, b: 8 }] },
      { id: 'desliza', t: 'Slides and bends', p: [leer('Make one note become another', [
        ['Slide: keep pressing', 'Pick fret 5, and slide up to fret 7 without letting go.', { frase: '3.5 3.7s - - 3.5 3.7s - -' }],
        ['Bend: push the string', 'Press fret 7 with your ring finger, help with the other two behind it, and push the string up until it sounds higher.', { frase: '3.7 - 3.7b - 3.7 - 3.7b -' }]]),
        fra('3.5 3.7s 3.5 3.7s 2.5 2.8s 2.5 2.8s', 55, { t: 'Slides' }), fra('3.7 - 3.7b - 2.8 - 2.8b -', 55, { t: 'Bends' })] },
      { id: 'capo', t: 'Using a capo', p: [leer('Same shapes, higher sound', [
        ['Right behind the bar', 'A capo presses all the strings at once, so everything sounds higher. Put it right behind the metal bar.', { capo: 2 }],
        ['The capo is your new start', 'From there, count the frets as if the neck started at the capo.', { capo: 2, dedos: [[1, 3], [2, 4]] }],
        ['{G} shape, sounds like {A}', 'With the capo on fret 2, the shape of |{G}| sounds like |{A}', { ac: 'G' }]])] }] }
  ];

  /* De aquí salen las lecciones de cada día (ver diarias.js). n: nivel desde el que toca. v: lo que dice la voz. */
  const di = (t, s, bpm, v, o) => ({ t, v, p: { ...fra(s, bpm, o), n: s }, n: (o || {}).n || 0 });
  D.DIARIO = {
    calienta: [
      di('Finger ladder', '6.1 6.2 6.3 6.4 5.1 5.2 5.3 5.4', 60, 'One finger per fret: one, two, three, four. Keep each finger down until the next one lands.'),
      di('Ladder going down', '1.4 1.3 1.2 1.1 2.4 2.3 2.2 2.1', 60, 'Start with your little finger, and come back down to the first fret.'),
      di('Skip a finger', '4.1 4.3 4.2 4.4 3.1 3.3 3.2 3.4', 55, 'Fingers one, three, two, four. This makes each finger move by itself.'),
      di('Weak fingers', '3.3 3.4 3.3 3.4 2.3 2.4 2.3 2.4', 55, 'Only your ring and little fingers. They’re the weakest ones, so go slowly.'),
      di('String hopping', '6.0 5.0 4.0 3.0 2.0 1.0 2.0 3.0', 70, 'One string at a time, without looking at your picking hand.', { pie: 'pua' }),
      di('Two strings apart', '6.1 4.1 6.2 4.2 5.3 3.3 5.4 3.4', 50, 'Skip a string each time. Aim before you pick.', { n: 1 })],
    tecnica: [
      di('Palm mute groove', '6.0p 6.0p 6.0 6.0p 6.0p 6.0 6.0p 6.0', 70, 'Rest the side of your hand on the bridge, and lift it only on the ringing notes.'),
      di('Bass and strings', '6.3 3.0 2.0 1.3 4.0 3.0 2.0 1.3', 60, 'Hold the chord, and pick it one string at a time. Your thumb takes the thick strings.', { pie: 'T I M R T I M R', ac: 'G' }),
      di('Down and up picking', '2.0 2.1 2.3 2.1 2.0 2.1 2.3 2.1', 65, 'Down, up, down, up. Every note the same volume.', { pie: 'pua' }),
      di('Hammer-ons', '4.0 4.2h 3.0 3.2h 4.0 4.2h 3.0 3.2h', 55, 'Pick only the open string. Your finger makes the second note.'),
      di('Fingerpicked {Am}', '5.0 3.2 2.1 3.2 1.0 3.2 2.1 3.2', 60, 'Hold the chord the whole time, and let the notes ring together.', { pie: 'T I M I R I M I', ac: 'Am' }),
      di('Power chord punches', '6.3+5.5p 6.3+5.5p 6.3+5.5 - 6.1+5.3p 6.1+5.3p 6.1+5.3 -', 65, 'Mute the short ones with your palm, and let the last one ring.', { n: 1 }),
      di('Pull-offs', '2.3 2.0q 1.3 1.0q 2.3 2.0q 1.3 1.0q', 55, 'Pull your finger down and off the string, so the open note sounds by itself.'),
      di('Bass walk', '6.3 - 6.2 - 6.0 - 5.3 -', 70, 'These bass notes connect chords in many songs. One note per beat.'),
      di('Slides', '3.2 3.4s 3.2 3.4s 4.2 4.4s 4.2 4.4s', 55, 'Keep pressing while you slide, or the note dies on the way.', { n: 1 }),
      di('First blues riff', '5.0+4.2 5.0+4.2 5.0+4.4 5.0+4.4 5.0+4.2 5.0+4.2 5.0+4.4 5.0+4.4', 70, 'Keep your index finger on fret 2, and reach fret 4 with your ring finger.'),
      di('Bends', '3.7 - 3.7b - 3.7 - 3.7b -', 55, 'Push the string with three fingers together, until it sounds a little higher.', { n: 2 })],
    escala: [{ t: 'Easy scale on open strings', r: 4, e: 'Minor pentatonic', a: 0, b: 3 }, { t: 'Solo scale', r: 9, e: 'Minor pentatonic', a: 5, b: 8 }, { t: 'Major scale', r: 7, e: 'Major', a: 2, b: 5 }, { t: 'Blues scale', r: 9, e: 'Blues', a: 5, b: 8 }],
    vueltas: [['Em', 'Am'], ['G', 'D', 'Em', 'C'], ['Am', 'C', 'G', 'D'], ['D', 'A', 'G', 'A'], ['C', 'Am', 'F', 'G'], ['Em', 'C', 'G', 'D'], ['E', 'A', 'B7', 'E']]
  };

  /* [Acorde] = un compás; [Acorde:n] = n tiempos. Armonías simplificadas. */
  D.CANCIONES = [
    { id: 'cucaracha', t: 'La cucaracha', a: 'Traditional', c: 4, bpm: 100, x: 'La cuca[G]racha, la cuca[G]racha,\nya no [G]puede cami[D]nar,\nporque no [D]tiene, porque le [D]faltan\nlas dos pa[D]titas de a[G]trás.' },
    { id: 'cumple', t: 'Cumpleaños feliz', a: 'Traditional', c: 3, bpm: 90, x: 'Cumple[G]años fe[D]liz,\ncumple[D]años fe[G]liz,\nte de[G]seamos [C]todos\ncumple[G:2]años fe[D:1]\u2011[G]liz.' },
    { id: 'estrellita', t: 'Estrellita, ¿dónde estás?', a: 'Traditional', c: 4, bpm: 85, x: '[G]Estrellita, [C:2]¿dónde es[G:2]tás?\n[C:2]Me pre[G:2]gunto [D:2]qué se[G:2]rás.\n[G:2]En el [C:2]cielo [G:2]y en el [D:2]mar,\n[G:2]un dia[C:2]mante [G:2]de ver[D:2]dad.\n[G]Estrellita, [C:2]¿dónde es[G:2]tás?\n[C:2]Me pre[G:2]gunto [D:2]qué se[G:2]rás.' },
    { id: 'noche', t: 'Noche de paz', a: 'F. X. Gruber', c: 3, bpm: 85, x: '[G]Noche de [G]paz, [G]noche de a[G]mor,\n[D]todo [D]duerme en [G]derre[G]dor.\n[C]Entre los [C]astros que es[G]parcen su [G]luz\n[C]bella anun[C]ciando al ni[G]ñito Je[G]sús,\n[D]brilla la es[D]trella de [G]paz, [G]\n[G]brilla la es[D]trella de [G]paz. [G]' },
    { id: 'grace', t: 'Amazing Grace', a: 'Traditional', c: 3, bpm: 80, x: 'A[G]mazing [G]grace, how [C]sweet the [G]sound\nthat [G]saved a [G]wretch like [D]me. [D]\nI [G]once was [G]lost, but [C]now am [G]found,\nwas [G]blind, but [D]now I [G]see. [G]' },
    { id: 'rising', t: 'House of the Rising Sun', a: 'Traditional', c: 3, bpm: 110, x: 'There [Am]is a [C]house in [D]New Or[F]leans\nthey [Am]call the [C]Rising [E]Sun, [E]\nand it\u2019s [Am]been the [C]ruin of [D]many a poor [F]boy,\nand [Am]God, I [E]know I\u2019m [Am]one. [E]' }
  ];
  /* Acordes que lleva cada canción (formas, con su capo). Solo cuáles son: cuándo caen lo oye la app. */
  /* af: también se suele tocar con las cuerdas más flojas (-1 = medio tono abajo). La hoja lo ofrece; el capo sigue siendo el de afinación normal. */
  D.CONOCIDAS = [
    { t: "The Last Time", a: "Taylor Swift", bpm: 94, capo: 7, x: 'C D Em G' },
    { t: "People Watching", a: "Conan Gray", bpm: 124, capo: 5, x: 'C Em F Am G Dm' },
    { t: "Mientes", a: "Camila", bpm: 57, capo: 6, x: 'D C G Em' },
    { t: "Treat You Better", a: "Shawn Mendes", bpm: 83, ritmo: { p: 'A-AU-UAU', sug: 1, nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving.' }, capo: 6, x: 'Em D C G Am' },
    { t: "Stitches", a: "Shawn Mendes", bpm: 75, ritmo: { p: 'A-AU-UAU', bpm: 150, nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving. It’s fast: slow it down first.' }, capo: 6, x: 'Em D G C Am' },
    { t: "There's Nothing Holdin' Me Back", a: "Shawn Mendes", bpm: 122, capo: 2, x: 'Dm Am G C F' },
    { t: "Heather", a: "Conan Gray", bpm: 92, capo: 5, x: 'Em G C Am F Fm' },
    { t: "Vodka Cranberry", a: "Conan Gray", bpm: 93, capo: 3, x: 'D Bm G A F#m Em' },
    { t: "Memories", a: "Conan Gray", bpm: 110, capo: 4, x: 'G Bm Em C Am D Cm' },
    { t: "Maniac", a: "Conan Gray", bpm: 108, capo: 1, x: 'G D Bm Em A' },
    { t: "Quédate", a: "Elenco de Soy Luna", bpm: 154, capo: 0, x: 'D Bm G A C F# Em F' },
    { t: "Hoy se Encuentran a las Tres", a: "Santi Saez", bpm: 90, capo: 4, x: 'Am C Em F G' },
    { t: "Ya No Más", a: "Pilar Pascual", bpm: 82, capo: 4, x: 'Bm G D A Em' },
    { t: "Ven Junto A Mí", a: "Pilar Pascual", bpm: 124, capo: 5, x: 'G Em C D' },
    { t: "NO ME OLVIDÉ", a: "MAX", bpm: 90, capo: 4, x: 'F C Am Dm G Em E' },
    { t: "Yo Quisiera", a: "Reik", bpm: 78, capo: 2, x: 'G C Am D Bm' },
    { t: "Ya Me Enteré", a: "Reik", bpm: 66, capo: 5, x: 'C#m B E A Dm C F Bb Gm' },
    { t: "Creo en Ti", a: "Reik", bpm: 86, capo: 1, af: -1, x: 'A Em G D Bm E' },
    { t: "Un Año", a: "Sebastian Yatra", bpm: 95, capo: 4, x: 'C Em Am Dm G' },
    { t: "Te Fuiste de Aquí", a: "Reik", bpm: 140, capo: 1, x: 'F C Bb Am Fm Em G Dm' },
    { t: "Qué Vida la Mía", a: "Reik", bpm: 98, capo: 2, x: 'G Em Am D C Bm' },
    { t: "Qué Gano Olvidándote", a: "Reik", bpm: 100, capo: 0, x: 'G D A Bm F#m' },
    { t: "Tu Mirada", a: "Reik", bpm: 127, capo: 4, x: 'G C E D Bm Em' },
    { t: "¡Corre!", a: "Jesse & Joy", bpm: 152, capo: 4, x: 'G D Em C Am Bm' },
    { t: "La De La Mala Suerte", a: "Jesse & Joy", bpm: 140, capo: 4, x: 'A D Bm G Em' },
    { t: "Ecos De Amor", a: "Jesse & Joy", bpm: 100, capo: 0, x: 'Em C G Bm D' },
    { t: "Aléjate de Mí", a: "Camila", bpm: 73, capo: 4, x: 'Am G F Em C Dm' },
    { t: "Love Story", a: "Taylor Swift", bpm: 119, ritmo: { p: 'A-AU-UAU', nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving. For the intro, play only downs.' }, capo: 7, x: 'G D Em C A F#m' },
    { t: "You Belong With Me", a: "Taylor Swift", bpm: 130, ritmo: { p: 'A-AU-UAU', nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving. Make the first strum a little stronger.' }, capo: 4, af: -1, x: 'D Am Em G A' },
    { t: "The Way I Loved You", a: "Taylor Swift", bpm: 80, capo: 3, x: 'D A Em G' },
    { t: "Mr. Perfectly Fine", a: "Taylor Swift", bpm: 136, capo: 2, x: 'C G Am F D' },
    { t: "Entre Tu y Yo", a: "Pablo Espinosa", bpm: 107, capo: 0, x: 'A E D Dm' },
    { t: "Te Esperare", a: "Jorge Blanco", bpm: 140, capo: 3, x: 'G C D Em Am B7' },
    { t: "Amor en el Aire", a: "Jorge Blanco", bpm: 120, capo: 2, x: 'G A Am D C Bm Em' },
    { t: "Valiente", a: "Elenco de Soy Luna", bpm: 83, capo: 0, x: 'G Em C D Am' },
    { t: "Eres", a: "Elenco de Soy Luna", bpm: 126, capo: 0, x: 'G D C Am Em Bm' },
    { t: "Siento", a: "Elenco de Soy Luna", bpm: 145, capo: 0, x: 'G Em Bm C D Am B7' },
    { t: "Tengo un corazón", a: "Elenco de Soy Luna", bpm: 82, capo: 0, x: 'D Em G E7 Bm A Am Gm F#m' },
    { t: "Qué más da", a: "Elenco de Soy Luna", bpm: 80, capo: 3, x: 'A D Em G Bm' },
    { t: "La Vida es un Sueño", a: "Elenco de Soy Luna", bpm: 79, capo: 1, x: 'Bm D Em G A F#' },
    { t: "Vives en Mí", a: "Elenco de Soy Luna", bpm: 91, capo: 0, x: 'G Am C D Em Cm' },
    { t: "Princesa", a: "Elenco de Soy Luna", bpm: 150, capo: 3, x: 'C G Am F Em Dm' },
    { t: "Allá Voy", a: "Elenco de Soy Luna", bpm: 96, capo: 2, x: 'G Em C D' },
    { t: "Yes, I Do", a: "Elenco de Soy Luna", bpm: 109, capo: 3, x: 'C Em Am G F Dm D' },
    { t: "Quiero verte sonreir", a: "Elenco de Soy Luna", bpm: 82, capo: 3, x: 'Em C G D Dm Am Bm A E' },
    { t: "good 4 u", a: "Olivia Rodrigo", bpm: 167, ritmo: { p: 'A-AU-UAU', nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving. It’s fast: slow it down first.' }, capo: 2, x: 'Em D G C Am' },
    { t: "enough for you", a: "Olivia Rodrigo", bpm: 89, capo: 0, x: 'G Em C' },
    { t: "jealousy, jealousy", a: "Olivia Rodrigo", bpm: 164, capo: 1, x: 'Am C G D' },
    { t: "favorite crime", a: "Olivia Rodrigo", bpm: 87, ritmo: { p: 'A-AU-UAU', nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving. The recording is fingerpicked: this is the version for strumming along.' }, capo: 2, x: 'G Em D C Am' },
    { t: "I Think He Knows", a: "Taylor Swift", bpm: 100, capo: 3, x: 'G Em C D Bm' },
    { t: "Cornelia Street", a: "Taylor Swift", bpm: 102, capo: 5, x: 'G D Em C' },
    { t: "Death By A Thousand Cuts", a: "Taylor Swift", bpm: 94, capo: 2, x: 'A D Em Bm G F#m' },
    { t: "False God", a: "Taylor Swift", bpm: 80, capo: 7, x: 'G C Em D' },
    { t: "Daylight", a: "Taylor Swift", bpm: 75, capo: 5, x: 'G Am C D' },
    { t: "My Boy Only Breaks His Favorite Toys", a: "Taylor Swift", bpm: 97, capo: 5, x: 'G C Em Bm D' },
    { t: "Down Bad", a: "Taylor Swift", bpm: 80, capo: 4, x: 'G D Em C' },
    { t: "Fresh Out The Slammer", a: "Taylor Swift", bpm: 88, capo: 2, x: 'G Em C' },
    { t: "Guilty as Sin?", a: "Taylor Swift", bpm: 95, capo: 0, x: 'D Bm G A F#m' },
    { t: "I Can Do It With a Broken Heart", a: "Taylor Swift", bpm: 130, capo: 5, x: 'G C Em D' },
    { t: "The Bolter", a: "Taylor Swift", bpm: 92, capo: 5, x: 'C G D Em' },
    { t: "Fearless", a: "Taylor Swift", bpm: 100, ritmo: { p: 'A-AU-UAU', nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving.' }, capo: 3, x: 'D G A Em' },
    { t: "Blowing Smoke", a: "Gracie Abrams", bpm: 140, capo: 4, x: 'Em G C D' },
    { t: "I Love You, I'm Sorry", a: "Gracie Abrams", bpm: 116, capo: 3, x: 'G D Am C' },
    { t: "us.", a: "Gracie Abrams", bpm: 102, capo: 0, x: 'Em G Bm D C' },
    { t: "Let It Happen", a: "Gracie Abrams", bpm: 92, capo: 0, x: 'G C Em D' },
    { t: "Tough Love", a: "Gracie Abrams", bpm: 90, capo: 5, x: 'Em G C Am' },
    { t: "I Knew It, I Know You", a: "Gracie Abrams", bpm: 80, capo: 3, x: 'Dm C Am G F' },
    { t: "Close To You", a: "Gracie Abrams", bpm: 122, capo: 6, x: 'C Am G F' },
    { t: "That's So True", a: "Gracie Abrams", bpm: 108, capo: 6, x: 'C Em D G' },
    { t: "logical", a: "Olivia Rodrigo", bpm: 82, capo: 0, x: 'G Em C' },
    { t: "love is embarrassing", a: "Olivia Rodrigo", bpm: 160, capo: 2, x: 'G D C Bm' },
    { t: "pretty isn't pretty", a: "Olivia Rodrigo", bpm: 124, capo: 0, x: 'D G Bm A' },
    { t: "girl i've always been", a: "Olivia Rodrigo", bpm: 95, capo: 0, x: 'D G' },
    { t: "scared of my guitar", a: "Olivia Rodrigo", bpm: 155, capo: 0, x: 'D G Bm A' },
    { t: "stranger", a: "Olivia Rodrigo", bpm: 93, capo: 5, x: 'G Em C D' },
    { t: "so american", a: "Olivia Rodrigo", bpm: 94, capo: 1, x: 'A G D Bm' },
    { t: "drivers license", a: "Olivia Rodrigo", bpm: 72, ritmo: { p: 'A-AU-UAU', sug: 1, nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving. Play it softly: the recording is mostly piano.' }, capo: 3, x: 'C G Em D Am' },
    { t: "1 step forward, 3 steps back", a: "Olivia Rodrigo", bpm: 86, capo: 0, x: 'D G F#m A' },
    { t: "deja vu", a: "Olivia Rodrigo", bpm: 181, ritmo: { p: 'A-A-A-A-', nota: 'Steady downstrokes, one per beat. It’s fast: slow it down first.' }, capo: 2, x: 'C G Em Am' },
    { t: "Holy Ground", a: "Taylor Swift", bpm: 157, capo: 2, x: 'D G Bm A' },
    { t: "Sad Beautiful Tragic", a: "Taylor Swift", bpm: 87, capo: 0, x: 'G D Am C' },
    { t: "The Lucky One", a: "Taylor Swift", bpm: 118, capo: 2, x: 'G D Bm A' },
    { t: "Begin Again", a: "Taylor Swift", bpm: 79, capo: 0, x: 'G C D Em' },
    { t: "Come Back...Be Here", a: "Taylor Swift", bpm: 80, capo: 2, x: 'D A Bm G F#m' },
    { t: "Message In A Bottle", a: "Taylor Swift", bpm: 116, capo: 0, x: 'G C Em D' },
    { t: "The Very First Night", a: "Taylor Swift", bpm: 121, capo: 0, x: 'C G Em D Am' },
    { t: "All Too Well", a: "Taylor Swift", bpm: 93, capo: 5, x: 'G D Em C' },
    { t: "Felt Good About You", a: "Gracie Abrams", bpm: 96, capo: 5, x: 'Bm C G D Em' },
    { t: "Risk", a: "Gracie Abrams", bpm: 113, capo: 6, x: 'C Am G F Dm' },
    { t: "Don't Worry I'll Make You Worry", a: "Sabrina Carpenter", bpm: 90, capo: 6, x: 'G C Am Em D' },
    { t: "Go Go Juice", a: "Sabrina Carpenter", bpm: 132, capo: 3, x: 'Em C Bm Am G D' },
    { t: "Goodbye", a: "Sabrina Carpenter", bpm: 120, capo: 2, x: 'Em G D Am C Bm' },
    { t: "I Almost Do", a: "Taylor Swift", bpm: 146, capo: 2, x: 'G D A Bm' },
    { t: "I Knew You Were Trouble.", a: "Taylor Swift", bpm: 77, capo: 4, x: 'D A G Bm' },
    { t: "Never Getting Laid", a: "Sabrina Carpenter", bpm: 92, capo: 0, x: 'D F C E Am F#m A Bm' },
    { t: "Nobody's Son", a: "Sabrina Carpenter", bpm: 87, capo: 0, x: 'D Bm G A' },
    { t: "Red", a: "Taylor Swift", bpm: 125, capo: 2, x: 'G Bm A D' },
    { t: "State Of Grace", a: "Taylor Swift", bpm: 130, capo: 0, x: 'E A F#m' },
    { t: "Stay Stay Stay", a: "Taylor Swift", bpm: 100, capo: 5, x: 'G C Em D' },
    { t: "Such A Funny Way", a: "Sabrina Carpenter", bpm: 116, capo: 0, x: 'D G A Bm F#m Em' },
    { t: "We Are Never Ever Getting Back Together", a: "Taylor Swift", bpm: 86, capo: 0, x: 'C G D Em Am' },
    { t: "When Did You Get Hot?", a: "Sabrina Carpenter", bpm: 89, capo: 3, x: 'Em A Bm G Am' },
    { t: "Is It Over Now?", a: "Taylor Swift", bpm: 100, capo: 5, x: 'G C Em' },
    { t: "Mine", a: "Taylor Swift", bpm: 121, capo: 0, x: 'C Am G D Em' },
    { t: "Mean", a: "Taylor Swift", bpm: 164, capo: 2, x: 'D A G Bm' },
    { t: "The Story Of Us", a: "Taylor Swift", bpm: 140, capo: 2, x: 'G A Bm D' },
    { t: "Enchanted", a: "Taylor Swift", bpm: 164, ritmo: { p: 'A-A-A-A-', sug: 1, nota: 'Steady downstrokes, one per beat. It’s fast: slow it down first.' }, capo: 1, x: 'G C Em D' },
    { t: "Better Than Revenge", a: "Taylor Swift", bpm: 146, capo: 2, x: 'Am Dm F C G' },
    { t: "Haunted", a: "Taylor Swift", bpm: 162, capo: 5, x: 'C Am F G Em' },
    { t: "Long Live", a: "Taylor Swift", bpm: 102, capo: 0, x: 'G C Em D Am' },
    { t: "Electric Touch", a: "Taylor Swift", bpm: 131, capo: 0, x: 'G Am Em C Bm D' },
    { t: "I Can See You", a: "Taylor Swift", bpm: 123, capo: 6, x: 'Am F G C D Dm' },
    { t: "Foolish One", a: "Taylor Swift", bpm: 121, capo: 0, x: 'G C Am D Em' },
    { t: "Tears", a: "Sabrina Carpenter", bpm: 113, capo: 5, x: 'Em Am Dm C' },
    { t: "My Man on Willpower", a: "Sabrina Carpenter", bpm: 120, capo: 0, x: 'D Dm F Am Bb Bbm Eb C' },
    { t: "Sugar Talking", a: "Sabrina Carpenter", bpm: 76, capo: 5, x: 'F Em Am C Dm G' },
    { t: "maggots for brains", a: "Olivia Rodrigo", bpm: 164, capo: 2, x: 'G Em C' },
    { t: "my way", a: "Olivia Rodrigo", bpm: 144, capo: 5, x: 'E G Am Em C' },
    { t: "begged", a: "Olivia Rodrigo", bpm: 93, capo: 1, x: 'G D C Cm' },
    { t: "what's wrong with me", a: "Olivia Rodrigo", bpm: 126, capo: 4, x: 'D Bm Em A G F#m' },
    { t: "Lavender Haze", a: "Taylor Swift", bpm: 97, capo: 3, x: 'C D Am' },
    { t: "You're On Your Own, Kid", a: "Taylor Swift", bpm: 120, capo: 0, x: 'D F#m G Bm A' },
    { t: "Glitch", a: "Taylor Swift", bpm: 141, capo: 2, x: 'G Em C D' },
    { t: "Would've, Could've, Should've", a: "Taylor Swift", bpm: 79, capo: 0, x: 'Em G D C' },
    { t: "Blank Space", a: "Taylor Swift", bpm: 96, capo: 5, x: 'Am G C Dm F' },
    { t: "Style", a: "Taylor Swift", bpm: 95, capo: 0, x: 'Bm G Em F#m D' },
    { t: "All You Had To Do Was Stay", a: "Taylor Swift", bpm: 97, capo: 3, x: 'G D F#m A Bm' },
    { t: "I Wish You Would", a: "Taylor Swift", bpm: 118, capo: 5, x: 'Em G C D' },
    { t: "How You Get The Girl", a: "Taylor Swift", bpm: 120, capo: 3, x: 'D A G' },
    { t: "I Know Places", a: "Taylor Swift", bpm: 160, capo: 5, x: 'Em Am C G D' },
    { t: "New Romantics", a: "Taylor Swift", bpm: 122, capo: 3, x: 'G Bm A Em D' },
    { t: "Say Don't Go", a: "Taylor Swift", bpm: 110, capo: 2, x: 'D Bm G A' },
    { t: "Don't Smile", a: "Sabrina Carpenter", bpm: 90, capo: 1, x: 'G C Em Am Bm' },
    { t: "Couldn't Make It Any Harder", a: "Sabrina Carpenter", bpm: 130, capo: 1, x: 'G Bm Em C E7 Am D Fm Bb Eb Ab Abm' },
    { t: "Read your Mind", a: "Sabrina Carpenter", bpm: 120, capo: 1, x: 'Dm7 Cmaj7' },
    { t: "Already Over", a: "Sabrina Carpenter", bpm: 114, capo: 2, x: 'Gmaj7 Dmaj7 Bm' },
    { t: "how many things", a: "Sabrina Carpenter", bpm: 164, capo: 4, x: 'C G Em A7 Am D7' },
    { t: "bet u wanna", a: "Sabrina Carpenter", bpm: 102, capo: 2, x: 'Am Dm C E F' },
    { t: "drop dead", a: "Olivia Rodrigo", bpm: 130, capo: 1, x: 'G D C' },
    { t: "stupid song", a: "Olivia Rodrigo", bpm: 128, capo: 4, x: 'G C D Em Am' },
    { t: "Vicious", a: 'Sabrina Carpenter', ug: 'vicious-chords-4252996', bpm: 130, capo: 0, x: 'G F C Em D' },
    { t: "the cure", a: 'Olivia Rodrigo', bpm: 144, ritmo: { p: 'A-A-A-A-', nota: 'Steady downstrokes, one per beat, the whole way through. Each chord lasts two bars, so count to eight.' }, capo: 6, af: -1, x: 'Em G C Am D' },
    { t: "Coincidence", a: 'Sabrina Carpenter', ug: 'coincidence-chords-5397933', bpm: 158, ritmo: { p: 'AA-AA-AU', nota: 'Two downs, two downs, then down and up. It’s fast: slow it down first, then build up to the song’s speed.' }, capo: 2, x: 'D Em F#m G Am Gm F#7 Bb' },
    { t: "Espresso", a: 'Sabrina Carpenter', bpm: 104, ritmo: { p: 'A-AU-UAU', sug: 1, nota: 'Down, down up, up down up. Skip beat 3 but keep your hand moving.' }, capo: 0, x: 'Dm7 Em7 Am7' },
    { t: "Please Please Please", a: 'Sabrina Carpenter', bpm: 107, capo: 2, x: 'G Bm Em C Am D Cm Eb Gm' },
    { t: "Taste", a: 'Sabrina Carpenter', bpm: 113, capo: 3, x: 'G Am F C Em' },
    { t: "Manchild", a: 'Sabrina Carpenter', bpm: 123, capo: 0, x: 'Am7 G C' },
    { t: "Nonsense", a: 'Sabrina Carpenter', bpm: 139, capo: 1, x: 'Cmaj7 B7 Em G' },
    { t: "Feather", a: 'Sabrina Carpenter', bpm: 122, capo: 0, x: 'Bm7 Amaj7 F#7' },
    { t: "Bed Chem", a: 'Sabrina Carpenter', bpm: 95, capo: 2, x: 'Am Em F G' },
    { t: "Good Graces", a: 'Sabrina Carpenter', bpm: 126, capo: 3, x: 'G F#m Bm Em A' },
    { t: "Juno", a: 'Sabrina Carpenter', bpm: 130, capo: 3, x: 'D Bm G A F#m C' },
    { t: "Slim Pickins", a: 'Sabrina Carpenter', bpm: 100, capo: 2, x: 'G Em C D Am Bm B7 Cm' },
    { t: "Sharpest Tool", a: 'Sabrina Carpenter', bpm: 91, capo: 2, x: 'G D Em Gm' },
    { t: "Dumb & Poetic", a: 'Sabrina Carpenter', bpm: 78, capo: 0, x: 'C F G Am' },
    { t: "Lie to Girls", a: 'Sabrina Carpenter', bpm: 121, capo: 3, x: 'A Em D Dm Bm F#m E' },
    { t: "Busy Woman", a: 'Sabrina Carpenter', bpm: 117, capo: 0, x: 'Em Am D G' },
    { t: "House Tour", a: 'Sabrina Carpenter', bpm: 118, capo: 4, x: 'Bm A Em D G' },
    { t: "We Almost Broke Up Again Last Night", a: 'Sabrina Carpenter', bpm: 88, capo: 2, x: 'G C Cm D Em A F#m' },
    { t: "because i liked a boy", a: 'Sabrina Carpenter', capo: 4, x: 'G F# C D D7 Em F Cm' },
    { t: "emails i can't send", a: 'Sabrina Carpenter', ug: 'emails-i-cant-send-chords-4271605', bpm: 132, capo: 2, x: 'G C E7 Am F D7 Fm' }
  ];
  const llano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s*[([].*$|\s+-\s.*$/, '').replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  D.conocida = (t, a) => /sped up|slowed/i.test(t) ? undefined : D.CONOCIDAS.find(c => llano(c.t) === llano(t) && llano(a).includes(llano(c.a)));
  /* Momento de cada acorde, sacado del sonido (acordes.js). Solo sirve para la misma grabación: por eso mira la duración. */
  /* Qué tan difícil es tocarla: 0 fácil (acordes abiertos y cambios con calma), 1 media, 2 difícil (varias cejillas o muchos cambios). */
  const PESO = { Em: 0, Em7: .2, Am: .3, E: .3, Am7: .3, Cmaj7: .4, A: .5, D: .5, A7: .5, E7: .5, G: .6, C: .6, D7: .7, Gmaj7: .8, Dm: 1, Dmaj7: 1, Dm7: 1.2, B7: 1.5 }, NIV = {};
  const mide = (p, tot, n) => {
    const us = Object.keys(p), abre = k => D.facil(k) && k !== 'F' && k !== 'Bm', dur = us.filter(k => !(k in PESO) && !abre(k)), porMin = n / tot * 60;
    const v = .8 * us.reduce((s, k) => s + (k in PESO ? PESO[k] : k === 'F' || k === 'Bm' ? 2.5 : abre(k) ? 1.2 : 3) * Math.min(1, p[k] / tot * 5), 0) + porMin / 12 + .3 * Math.max(0, us.length - 3);
    return { v, n: !dur.length && porMin <= 27 ? 0 : dur.length > 1 || v >= 6.2 ? 2 : 1 };
  };
  /* Lo mismo para una canción agregada, con los acordes como se tocan: [{ n, d }]. Lo que apenas suena no cuenta: suele ser ruido de la lectura. */
  D.nivelDe = l => {
    const p = {}; let tot = 0, n = 0, u = null; for (const { n: k, d } of l) if (d > 0) { p[k] = (p[k] || 0) + d; tot += d; }
    for (const k in p) if (p[k] < tot * .02) { tot -= p[k]; delete p[k]; }
    for (const { n: k, d } of l) if (d > 0 && k in p && k !== u) { n++; u = k; }
    return tot ? mide(p, tot, n) : null;
  };
  D.nivel = c => {
    if (NIV[c.t]) return NIV[c.t]; const q = (G.ACORDES || {})[c.t]; if (!q) return null;
    const x = c.x.split(' '), z = q.s.split(' ').map(y => y.split(':')), p = {}; let tot = 0, n = 0;
    for (let i = 0; i < z.length - 1; i++) if (z[i][1] !== '-') { const e = z[i + 1][0] - z[i][0], k = x[+z[i][1]]; p[k] = (p[k] || 0) + e; tot += e; n++; }
    return NIV[c.t] = mide(p, tot, n);
  };
  D.tiempos = (t, a, dur) => { const c = D.conocida(t, a), q = c && (G.ACORDES || {})[c.t]; if (!q || Math.abs(q.dur - dur) > 3) return null; const ns = c.x.split(' ').map(n => G.Motor.transponer(n, c.capo)), p = q.s.split(' ').map(z => { const [i, k] = z.split(':'); return { i: +i, n: k === '-' ? 'N' : ns[+k] }; }); return { v: q.v, x: c.x, capo: c.capo, segs: p.slice(0, -1).map((z, j) => ({ ...z, f: p[j + 1].i })) }; };
  G.Datos = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
