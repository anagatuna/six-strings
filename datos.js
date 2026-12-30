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
  D.PROGRESIONES = [['Em', 'Am'], ['G', 'D', 'Em', 'C'], ['Am', 'Dm', 'E', 'Am'], ['D', 'A', 'G', 'A'], ['C', 'Am', 'F', 'G'], ['E', 'A', 'B7', 'E']];
  D.ESCALAS = {
    'Minor pentatonic': [0, 3, 5, 7, 10], 'Major pentatonic': [0, 2, 4, 7, 9], 'Blues': [0, 3, 5, 6, 7, 10], 'Major': [0, 2, 4, 5, 7, 9, 11], 'Natural minor': [0, 2, 3, 5, 7, 8, 10]
  };

  const leer = (t, x) => ({ k: 'leer', t, x }), ac = a => ({ k: 'acorde', a }), cam = (a, b) => ({ k: 'cambio', a, b }), ras = (p, bpm, a) => ({ k: 'rasgueo', p, bpm, a }), pro = (a, bpm) => ({ k: 'progresion', a, bpm });
  D.UNIDADES = [
    { t: 'First sounds', l: [
      { id: 'postura', t: 'Posture and tuning', p: [
        leer('Sit comfortably', 'Rest the curve of the guitar on your thigh with the neck tilted slightly up. Keep your shoulders loose. The thumb of your fretting hand sits behind the neck, not over the top.'),
        leer('The six strings', 'Count them from the thinnest. The 1st is the highest and the 6th is the lowest. From low to high they are {E} {A} {D} {G} {B} {E}. You can play them with the mouse on the neck above.'),
        { k: 'afinar' }] },
      { id: 'em', t: 'Your first chord', p: [
        leer('How to read a chord diagram', 'Vertical lines are strings, with the 6th on the left. Horizontal lines are frets. The number tells you which finger to use: 1 index, 2 middle, 3 ring, 4 little. An empty circle is an open string, and × means don’t play it.'),
        leer('Make it ring clean', 'Press with your fingertip, just behind the metal fret. If a string buzzes, move closer to the fret before you press harder.'),
        ac('Em')] },
      { id: 'am', t: 'Second chord and first change', p: [ac('Am'),
        leer('Move your fingers together', 'From {Em} to {Am}, fingers 2 and 3 keep the same shape and move over one string. Lift them together and keep them close to the neck.'), cam('Em', 'Am')] },
      { id: 'pulso', t: 'Keeping time', p: [
        leer('Tap your foot', 'Tap the beat and count 1, 2, 3, 4 out loud. Slow and steady beats fast and jerky.'), ras('negras', 65, 'Em')] }] },
    { t: 'Open chords', l: [
      { id: 'ead', t: 'Three major chords', p: [ac('E'), ac('A'), ac('D'), cam('A', 'D')] },
      { id: 'gc', t: 'The two you’ll use most', p: [ac('G'), ac('C'), leer('The tricky change', 'From {G} to {C} almost every finger travels. Place your ring finger first, since it reaches furthest, and let the others follow.'), cam('G', 'C')] },
      { id: 'fogata', t: 'The campfire strum', p: [leer('Your hand never stops', 'Your arm goes down on every beat and up in between, even when it misses the strings. The gaps in the pattern are moves through the air.'), ras('corcheas', 60, 'G'), ras('popular', 65, 'G')] },
      { id: 'cuatro', t: 'Four chords in a row', p: [cam('G', 'D'), pro(['G', 'D', 'Em', 'C'], 60)] },
      { id: 'cancion1', t: 'Your first song', p: [leer('Two chords are enough', '“La cucaracha” only uses {G} and {D}. Turn on “Wait for me” and the song moves on when you play the right chord.'), { k: 'cancion', id: 'cucaracha' }] }] },
    { t: 'More colors', l: [
      { id: 'menores', t: 'Minor chords', p: [ac('Dm'), pro(['Am', 'Dm', 'E', 'Am'], 60)] },
      { id: 'septimas', t: 'Seventh chords', p: [leer('Tension that wants to resolve', 'A seventh chord sounds unfinished and pushes toward the next one. Try {E7}, then {A}.'), ac('E7'), ac('A7'), ac('D7'), cam('E7', 'A7')] },
      { id: 'cejilla', t: 'Getting to barre chords', p: [leer('Start with the small version', '{Fmaj7} is {F} without the barre, and it works in many songs. Once it rings clean, move on to the full shape.'), ac('Fmaj7'), leer('The full barre', 'Roll your index finger onto its side, right up against the fret. The strength comes from your arm pulling back. It normally takes weeks, so practice in short bursts and stop if your wrist hurts.'), ac('F')] }] },
    { t: 'Playing melodies', l: [
      { id: 'penta', t: 'The pentatonic scale', p: [leer('Five notes', 'Most rock and blues solos start from this scale. Use one finger per fret: index on 5, ring on 7 and little finger on 8.'), { k: 'escala', r: 9, e: 'Minor pentatonic', a: 5, b: 8 }] },
      { id: 'capo', t: 'Using a capo', p: [leer('Change the key, keep the shapes', 'A capo raises every string at once. With a capo on fret 2, the {G} shape sounds like {A}.'), leer('When to use it', 'It lets you play songs full of barre chords with open shapes. When you analyze a song, the app suggests the capo position that gives you the most open chords.')] }] }
  ];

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
  D.CONOCIDAS = [
    { t: "The Last Time", a: "Taylor Swift", bpm: 94, capo: 7, x: 'C D Em G' },
    { t: "People Watching", a: "Conan Gray", bpm: 124, capo: 5, x: 'C Em F Am G Dm' },
    { t: "Mientes", a: "Camila", bpm: 57, capo: 6, x: 'D C G Em' },
    { t: "Treat You Better", a: "Shawn Mendes", bpm: 83, capo: 6, x: 'Em D C G Am' },
    { t: "Stitches", a: "Shawn Mendes", bpm: 75, capo: 6, x: 'Em D G C Am' },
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
    { t: "Creo en Ti", a: "Reik", bpm: 86, capo: 1, x: 'A Em G D Bm E' },
    { t: "Un Año", a: "Sebastian Yatra", bpm: 95, capo: 4, x: 'C Em Am Dm G' },
    { t: "Te Fuiste de Aquí", a: "Reik", bpm: 140, capo: 1, x: 'F C Bb Am Fm Em G Dm' },
    { t: "Qué Vida la Mía", a: "Reik", bpm: 98, capo: 2, x: 'G Em Am D C Bm' },
    { t: "Qué Gano Olvidándote", a: "Reik", bpm: 100, capo: 0, x: 'G D A Bm F#m' },
    { t: "Tu Mirada", a: "Reik", bpm: 127, capo: 4, x: 'G C E D Bm Em' },
    { t: "¡Corre!", a: "Jesse & Joy", bpm: 152, capo: 4, x: 'G D Em C Am Bm' },
    { t: "La De La Mala Suerte", a: "Jesse & Joy", bpm: 140, capo: 4, x: 'A D Bm G Em' },
    { t: "Ecos De Amor", a: "Jesse & Joy", bpm: 100, capo: 0, x: 'Em C G Bm D' },
    { t: "Aléjate de Mí", a: "Camila", bpm: 73, capo: 4, x: 'Am G F Em C Dm' },
    { t: "Love Story", a: "Taylor Swift", bpm: 119, capo: 7, x: 'G D Em C A F#m' },
    { t: "You Belong With Me", a: "Taylor Swift", bpm: 130, capo: 4, x: 'D Am Em G A' },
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
    { t: "good 4 u", a: "Olivia Rodrigo", bpm: 167, capo: 2, x: 'Em D G C Am' },
    { t: "enough for you", a: "Olivia Rodrigo", bpm: 89, capo: 0, x: 'G Em C' },
    { t: "jealousy, jealousy", a: "Olivia Rodrigo", bpm: 164, capo: 1, x: 'Am C G D' },
    { t: "favorite crime", a: "Olivia Rodrigo", bpm: 87, capo: 2, x: 'G Em D C Am' },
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
    { t: "Fearless", a: "Taylor Swift", bpm: 100, capo: 3, x: 'D G A Em' },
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
    { t: "drivers license", a: "Olivia Rodrigo", bpm: 72, capo: 3, x: 'C G Em D Am' },
    { t: "1 step forward, 3 steps back", a: "Olivia Rodrigo", bpm: 86, capo: 0, x: 'D G F#m A' },
    { t: "deja vu", a: "Olivia Rodrigo", bpm: 181, capo: 2, x: 'C G Em Am' },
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
    { t: "Enchanted", a: "Taylor Swift", bpm: 164, capo: 1, x: 'G C Em D' },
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
    { t: "the cure", a: 'Olivia Rodrigo', bpm: 144, ritmo: { p: 'A-A-A-A-', nota: 'Steady downstrokes, one per beat, the whole way through. Each chord lasts two bars, so count to eight.' }, capo: 6, x: 'Em G C Am D' },
    { t: "Coincidence", a: 'Sabrina Carpenter', ug: 'coincidence-chords-5397933', bpm: 158, ritmo: { p: 'AA-AA-AU', nota: 'Two downs, two downs, then down and up. It’s fast: slow it down first, then build up to the song’s speed.' }, capo: 2, x: 'D Em F#m G Am Gm F#7 Bb' },
    { t: "Espresso", a: 'Sabrina Carpenter', bpm: 104, capo: 0, x: 'Dm7 Em7 Am7' },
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
  D.nivel = c => {
    if (NIV[c.t]) return NIV[c.t]; const q = (G.ACORDES || {})[c.t]; if (!q) return null;
    const x = c.x.split(' '), z = q.s.split(' ').map(y => y.split(':')), p = {}; let tot = 0, n = 0;
    for (let i = 0; i < z.length - 1; i++) if (z[i][1] !== '-') { const e = z[i + 1][0] - z[i][0], k = x[+z[i][1]]; p[k] = (p[k] || 0) + e; tot += e; n++; }
    const us = Object.keys(p), dur = us.filter(k => !(k in PESO)), porMin = n / tot * 60;
    const v = .8 * us.reduce((s, k) => s + (k in PESO ? PESO[k] : k === 'F' || k === 'Bm' ? 2.5 : 3) * Math.min(1, p[k] / tot * 5), 0) + porMin / 12 + .3 * Math.max(0, us.length - 3);
    return NIV[c.t] = { v, n: !dur.length && porMin <= 27 ? 0 : dur.length > 1 || v >= 6.2 ? 2 : 1 };
  };
  D.tiempos = (t, a, dur) => { const c = D.conocida(t, a), q = c && (G.ACORDES || {})[c.t]; if (!q || Math.abs(q.dur - dur) > 3) return null; const ns = c.x.split(' ').map(n => G.Motor.transponer(n, c.capo)), p = q.s.split(' ').map(z => { const [i, k] = z.split(':'); return { i: +i, n: k === '-' ? 'N' : ns[+k] }; }); return { v: q.v, x: c.x, capo: c.capo, segs: p.slice(0, -1).map((z, j) => ({ ...z, f: p[j + 1].i })) }; };
  G.Datos = D;
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
