/* Motor de audio: análisis (acordes, afinación, tempo) y síntesis de guitarra. Sin dependencias. */
(function (G) {
  'use strict';
  const M = {};
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const NOM = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const TIPOS = {
    '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
    sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 2, 4, 7], dim: [0, 3, 6]
  };
  M.NOM = NOM; M.TIPOS = TIPOS;

  M.parse = function (n) {
    const m = /^([A-G])([#b]?)(maj7|m7|sus2|sus4|add9|dim|m|7)?(?:\/[A-G][#b]?)?$/.exec(String(n).trim());
    if (!m) return null;
    return { r: (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, t: m[3] || '' };
  };
  M.nombre = (r, t) => NOM[((r % 12) + 12) % 12] + t;
  M.transponer = function (n, s) { const p = M.parse(n); return p ? M.nombre(p.r + s, p.t) : n; };

  /* ---------- FFT ---------- */
  const tablas = {};
  function tabla(n) {
    if (tablas[n]) return tablas[n];
    const c = new Float64Array(n / 2), s = new Float64Array(n / 2), w = new Float64Array(n), rev = new Uint32Array(n);
    for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(2 * Math.PI * i / n); s[i] = Math.sin(2 * Math.PI * i / n); }
    const b = Math.log2(n);
    for (let i = 0; i < n; i++) {
      w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n);
      let r = 0; for (let j = 0; j < b; j++) if (i & (1 << j)) r |= 1 << (b - 1 - j);
      rev[i] = r;
    }
    return (tablas[n] = { c, s, w, rev });
  }
  M.espectro = function (x, ini, n) {
    const t = tabla(n), re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[t.rev[i]] = (x[ini + i] || 0) * t.w[i];
    for (let len = 2; len <= n; len <<= 1) {
      const h = len >> 1, st = n / len;
      for (let i = 0; i < n; i += len) for (let j = 0; j < h; j++) {
        const c = t.c[j * st], s = -t.s[j * st], a = i + j, b = a + h;
        const xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
    const mag = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) mag[i] = Math.hypot(re[i], im[i]) * 2 / n;
    return mag;
  };

  /* ---------- Picos espectrales y cromagrama ---------- */
  M.picos = function (mag, hz) {
    const a = Math.max(2, Math.floor(75 / hz)), b = Math.min(mag.length - 2, Math.ceil(1500 / hz));
    let max = 0; for (let k = a; k < b; k++) if (mag[k] > max) max = mag[k];
    const out = [];
    if (max < 1e-6) return out;
    for (let k = a; k < b; k++) {
      const m = mag[k];
      if (m > max * 0.02 && m > mag[k - 1] && m >= mag[k + 1]) {
        const l = Math.log(mag[k - 1] + 1e-12), c = Math.log(m + 1e-12), r = Math.log(mag[k + 1] + 1e-12);
        const d = l - 2 * c + r, p = d ? 0.5 * (l - r) / d : 0;
        const f = (k + p) * hz;
        out.push([69 + 12 * Math.log2(f / 440), Math.pow(m, 0.6) / (1 + f / 900)]);
      }
    }
    return out;
  };
  M.croma = function (picos, desv) {
    const c = new Float64Array(12);
    for (const [midi, w] of picos) {
      const x = midi - (desv || 0), n = Math.round(x), d = Math.abs(x - n);
      c[((n % 12) + 12) % 12] += w * Math.max(0, 1 - d * 1.4);
    }
    let s = 0; for (const v of c) s += v * v; s = Math.sqrt(s);
    if (s > 0) for (let i = 0; i < 12; i++) c[i] /= s;
    return c;
  };
  const ARM = [0, 0, 7, 0, 4, 7]; // clase de altura de los armónicos 1..6
  const plantCache = {};
  M.plantilla = function (r, t) {
    const k = r + '|' + t; if (plantCache[k]) return plantCache[k];
    const v = new Float64Array(12);
    for (const i of TIPOS[t]) for (let h = 0; h < 6; h++) v[(r + i + ARM[h]) % 12] += Math.pow(0.55, h);
    let s = 0; for (const q of v) s += q * q; s = Math.sqrt(s);
    for (let i = 0; i < 12; i++) v[i] /= s;
    return (plantCache[k] = v);
  };
  M.punt = function (c, r, t) { const p = M.plantilla(r, t); let s = 0; for (let i = 0; i < 12; i++) s += c[i] * p[i]; return s; };
  const VOC = [];
  for (const t of ['', 'm', '7']) for (let r = 0; r < 12; r++) VOC.push({ r, t, n: NOM[r] + t, pen: t === '7' ? 0.03 : 0 });
  M.mejor = function (c) {
    let b = null, bs = -1;
    for (const v of VOC) { const s = M.punt(c, v.r, v.t) - v.pen; if (s > bs) { bs = s; b = v; } }
    return { n: b.n, s: bs };
  };
  M.coincide = function (c, objetivo) {
    const p = M.parse(objetivo), b = M.mejor(c), s = p ? M.punt(c, p.r, p.t) : 0;
    return { ok: s > 0.74 && s >= b.s - (p.t === '7' ? 0.045 : 0.015), s, oido: b.s > 0.72 ? b.n : null };
  };

  /* ---------- De cuadros a acordes con tiempo ---------- */
  /* 1) notas que se sostienen (la batería y la voz cambian; el acorde se queda)
     2) tonalidad de la canción  3) camino más probable, con cambios al pulso. */
  const GRADOS = [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm']], PRESTADOS = [[4, ''], [2, ''], [10, ''], [5, 'm'], [9, ''], [7, 'm'], [0, 'm']];
  M.AJ = { med: 3, sua: 1, bajo: 0.18, prest: 0.02, fuera: 0.075, cambio: 6, gan: 16, sept: 0.09, pulso: 6, rep: 20, peso: 0.8, ctx: 15, plano: 0.4 };
  const mediana = v => { const a = v.slice().sort((x, y) => x - y); return a[a.length >> 1]; };
  /* solo: acordes que lleva la canción (como suenan). Si se saben, solo se busca cuándo cae cada uno. */
  M.analizar = function (cuadros, energia, salto, solo) {
    const sabe = {}; for (const n of solo || []) { const p = M.parse(n); if (p) { const k = NOM[p.r] + (p.t === '7' ? '7' : p.t === 'm' || p.t === 'm7' || p.t === 'dim' ? 'm' : ''); sabe[k] = sabe[k] || n; } } const fijo = Object.keys(sabe).length > 1;
    const J = M.AJ, N = cuadros.length, LO = 38, HI = 88, A = HI - LO + 1; let sx = 0, sy = 0;
    for (const q of cuadros) for (const [m, w] of q) { sx += w * Math.cos(2 * Math.PI * m); sy += w * Math.sin(2 * Math.PI * m); }
    const desv = Math.atan2(sy, sx) / (2 * Math.PI);
    const orden = Array.from(energia).sort((a, b) => a - b), ref = orden[Math.floor(N * 0.9)] || 0, mudo = Array.from(energia, e => e < Math.max(1e-4, ref * 0.03));
    // Intensidad de cada nota en cada cuadro
    const nota = Array.from({ length: A }, () => new Float32Array(N)), flujo = new Float32Array(N);
    cuadros.forEach((q, i) => { let s = 0; for (const [m, w] of q) { const x = m - desv, n = Math.round(x), d = Math.abs(x - n); if (n >= LO && n <= HI) { const v = w * Math.max(0, 1 - d * 1.5); if (v > nota[n - LO][i]) nota[n - LO][i] = v; } } for (let k = 0; k < A; k++) s += nota[k][i] ** 2; s = Math.sqrt(s) || 1; for (let k = 0; k < A; k++) { nota[k][i] /= s; if (i) flujo[i] += Math.max(0, nota[k][i] - nota[k][i - 1]); } });
    // Mediana en el tiempo
    const agudo = Array.from({ length: N }, () => new Float64Array(12)), grave = Array.from({ length: N }, () => new Float64Array(12)), W = J.med;
    for (let k = 0; k < A; k++) { const f = nota[k]; let hay = false; for (let i = 0; i < N; i++) if (f[i]) { hay = true; break; } if (!hay) continue; const pc = (k + LO) % 12, m = k + LO, pa = m < 48 ? 0.5 : m > 76 ? 0.5 : 1, pb = m <= 52 ? 1 : m <= 57 ? 0.4 : 0;
      for (let i = 0; i < N; i++) { const v = mediana(Array.from(f.subarray(Math.max(0, i - W), i + W + 1))); if (v) { agudo[i][pc] += J.plano ? Math.pow(v, 1 - J.plano) * pa : v * pa; grave[i][pc] += v * pb; } } }
    const norma = v => { let s = 0; for (const q of v) s += q * q; s = Math.sqrt(s); if (s) for (let j = 0; j < 12; j++) v[j] /= s; return v; };
    const suave = (X, r) => { const O = []; const ac = new Float64Array(12); let a = 0, b = -1; for (let i = 0; i < N; i++) { while (b < Math.min(N - 1, i + r)) { b++; for (let j = 0; j < 12; j++) ac[j] += X[b][j]; } while (a < i - r) { for (let j = 0; j < 12; j++) ac[j] -= X[a][j]; a++; } O.push(norma(Float64Array.from(ac, v => Math.max(0, v)))); } return O; };
    const C = suave(agudo, J.sua), B = suave(grave, J.sua);
    const K = VOC.length + 1, em = C.map((c, i) => { const v = new Float64Array(K); VOC.forEach((q, k) => v[k] = M.punt(c, q.r, q.t) + J.bajo * (B[i][q.r] + 0.35 * B[i][(q.r + 7) % 12]) - (q.t === '7' ? J.sept : 0)); v[K - 1] = mudo[i] ? 3 : -1; return v; });
    // Las canciones repiten: cada momento se promedia con los pasajes que más se le parecen
    if (J.rep && N > 120) {
      const ds = [-J.ctx, 0, J.ctx, 2 * J.ctx], D = ds.length * 12, F = new Float32Array(N * D); for (let i = 0; i < N; i++) ds.forEach((d, z) => { const c = C[Math.max(0, Math.min(N - 1, i + d))]; for (let j = 0; j < 12; j++) F[i * D + z * 12 + j] = c[j]; });
      const paso = N > 1400 ? 2 : 1, cop = em.map(v => v.slice());
      for (let i = 0; i < N; i++) { if (mudo[i]) continue; const top = []; for (let q = i % paso; q < N; q += paso) { if (Math.abs(q - i) < 16 || mudo[q]) continue; let v = 0; const a = i * D, b = q * D; for (let j = 0; j < D; j++) v += F[a + j] * F[b + j]; if (top.length < J.rep) { top.push([v, q]); if (top.length === J.rep) top.sort((x, y) => x[0] - y[0]); } else if (v > top[0][0]) { top[0] = [v, q]; let z = 0; while (z + 1 < top.length && top[z][0] > top[z + 1][0]) { const t = top[z]; top[z] = top[z + 1]; top[z + 1] = t; z++; } } }
        let w = 1; const e = em[i]; for (const [v, q] of top) { const p = J.peso * Math.max(0, v / ds.length - 0.75) * 4 / J.rep * 3; w += p; for (let k = 0; k < K - 1; k++) e[k] += p * cop[q][k]; } for (let k = 0; k < K - 1; k++) e[k] /= w; }
    }
    // Tonalidad: la escala cuyos acordes explican mejor toda la canción
    const idx = (r, t) => VOC.findIndex(q => q.r === (r + 12) % 12 && q.t === t); let tono = 0, mejorT = -1e9; const total = new Float64Array(12); C.forEach((c, i) => { if (!mudo[i]) for (let j = 0; j < 12; j++) total[j] += c[j]; });
    for (let r = 0; r < 12; r++) { const ks = GRADOS.map(([g, t]) => idx(r + g, t)); let s = 0; em.forEach((v, i) => { if (mudo[i]) return; let b = -1; ks.forEach(k => b = Math.max(b, v[k])); s += b; }); if (s > mejorT) { mejorT = s; tono = r; } }
    const pena = VOC.map(q => { const g = (q.r - tono + 12) % 12, t = q.t === '7' ? '' : q.t; if (GRADOS.some(x => x[0] === g && x[1] === t)) return q.t === '7' && g !== 7 ? 0.02 : 0; return PRESTADOS.some(x => x[0] === g && x[1] === t) ? J.prest : J.fuera; }).concat(0);
    if (fijo) VOC.forEach((q, k) => pena[k] = sabe[q.n] ? 0 : 1e3);
    // Cambiar cuesta menos donde entran notas nuevas
    const mf = flujo.reduce((a, b) => a + b, 0) / N || 1, coste = Array.from(flujo, (f, i) => J.cambio + J.pulso * (1 - Math.min(2, Math.max(f, flujo[i - 1] || 0, flujo[i + 1] || 0) / mf)));
    const back = []; let prev = new Float64Array(K);
    for (let i = 0; i < N; i++) { let bi = 0; for (let k = 1; k < K; k++) if (prev[k] > prev[bi]) bi = k; const cur = new Float64Array(K), bk = new Int16Array(K), cc = Math.max(1, coste[i]); for (let k = 0; k < K; k++) { const x = i > 0 && prev[bi] - cc > prev[k]; cur[k] = (x ? prev[bi] - cc : prev[k]) + J.gan * salto / 0.093 * (em[i][k] - pena[k]); bk[k] = x ? bi : k; } back.push(bk); prev = cur; }
    let k = 0; for (let j = 1; j < K; j++) if (prev[j] > prev[k]) k = j; const ruta = new Array(N); for (let i = N - 1; i >= 0; i--) { ruta[i] = k; k = back[i][k]; }
    const segs = []; ruta.forEach((q, i) => { const n = q === K - 1 ? 'N' : fijo ? sabe[VOC[q].n] : VOC[q].n, u = segs[segs.length - 1]; if (u && u.n === n) u.f = (i + 1) * salto; else segs.push({ n, i: i * salto, f: (i + 1) * salto }); });
    for (let i = segs.length - 1; i > 0; i--) if (segs[i].f - segs[i].i < 0.45) { segs[i - 1].f = segs[i].f; segs.splice(i, 1); }
    for (let i = segs.length - 1; i > 0; i--) if (segs[i].n === segs[i - 1].n) { segs[i - 1].f = segs[i].f; segs.splice(i, 1); }
    // Mayor o su relativa menor: la que más suena
    const du = {}; segs.forEach(s => du[s.n] = (du[s.n] || 0) + s.f - s.i); const ma = NOM[tono], me = NOM[(tono + 9) % 12] + 'm', pf = segs.filter(s => s.n !== 'N')[0];
    return { segs: fijo ? segs : M.limpiar(segs), tono: (du[me] || 0) + (pf && pf.n === me ? 4 : 0) > (du[ma] || 0) + (pf && pf.n === ma ? 4 : 0) ? me : ma, desv: Math.round(desv * 100) };
  };
  /* Quita la variación que no es de la canción, solo con [{n, i, f}]. Lo de fuera del tono se queda si se repite en el mismo sitio o dura:
     muchas canciones lo usan a propósito. Con las 153 medidas, los acordes que sobran bajan a la mitad y el acierto sube. */
  M.limpiar = function (segs) {
    const fam = n => { const p = M.parse(n); return p.r * 2 + (/^(m|m7|dim)$/.test(p.t) ? 1 : 0); }, une = l => { const o = []; l.forEach(s => { const u = o[o.length - 1]; if (u && u.n === s.n && s.i - u.f < 0.3) u.f = s.f; else o.push({ ...s }); }); return o; };
    // E y E7 son el mismo acorde: queda el nombre que más suena
    const d = {}, nom = {}; segs.forEach(s => { if (s.n !== 'N') d[s.n] = (d[s.n] || 0) + s.f - s.i; }); for (const n in d) { const f = fam(n); if (!nom[f] || d[n] > d[nom[f]]) nom[f] = n; }
    const l = une(segs.map(s => s.n === 'N' ? s : { ...s, n: nom[fam(s.n)] })); if (l.length < 3) return l;
    // Tono de cada parte: la canción puede cambiar de tono, pero no a cada rato
    const G = [0, 5, 9, 10, 14, 19], en = (f, k) => G.includes((f - 2 * k + 24) % 24), atras = [], tono = []; let p = new Array(12).fill(0);
    l.forEach(s => { const b = p.indexOf(Math.max(...p)), f = s.n === 'N' ? -1 : fam(s.n), r = [], m = p[b] - 12; p = p.map((v, k) => { r[k] = m > v ? b : k; return Math.max(v, m) + (f >= 0 && en(f, k) ? s.f - s.i : 0); }); atras.push(r); });
    let k = p.indexOf(Math.max(...p)); for (let i = l.length - 1; i >= 0; i--) { tono[i] = k; k = atras[i][k]; }
    // Un acorde sobra si casi no suena, nunca dura y no se repite junto a los mismos acordes. Entre A y Am queda el principal
    const g = {}, raro = {}; let T = 0; l.forEach((s, i) => { if (s.n === 'N') return; const o = g[s.n] = g[s.n] || { t: 0, max: 0, v: {}, fuera: 0 }, e = s.f - s.i; T += e; o.t += e; o.max = Math.max(o.max, e); if (!en(fam(s.n), tono[i])) o.fuera += e; for (const x of ['<' + (l[i - 1] || s).n, '>' + (l[i + 1] || s).n]) o.v[x] = (o.v[x] || 0) + 1; });
    for (const n in g) { const o = g[n], h = nom[fam(n) ^ 1]; if (Math.max(...Object.values(o.v)) > 2 || o.max > 2.5) continue; if (h && o.t < g[h].t * 0.25 && o.t < T * 0.05) raro[n] = h; else if (o.t < T * (o.fuera > o.t / 2 ? 0.02 : 0.01)) raro[n] = 1; }
    const notas = n => { const f = fam(n), r = f >> 1; return [r, (r + (f & 1 ? 3 : 4)) % 12, (r + 7) % 12]; }, comun = (a, b) => notas(a).filter(x => notas(b).includes(x)).length, o = l.map(s => ({ ...s }));
    l.forEach((s, i) => { const x = s.n !== 'N' && raro[s.n]; if (!x) return; if (x !== 1) { o[i].n = x; return; } const v = [o[i - 1], l[i + 1]].filter(z => z && z.n !== 'N' && !raro[z.n]); if (v.length) o[i].n = v.sort((a, b) => comun(b.n, s.n) - comun(a.n, s.n))[0].n; });
    // A, un instante de otra cosa, y A otra vez: es A todo el rato
    const q = une(o), es = q.filter(s => s.n !== 'N').map(s => s.f - s.i), md = es.length ? mediana(es) : 1;
    for (let i = 1; i + 1 < q.length; i++) { const a = q[i - 1], b = q[i + 1], x = q[i], e = x.f - x.i; if (x.n !== 'N' && a.n === b.n && a.n !== 'N' && e < 0.8 && e < md / 2) { a.f = b.f; q.splice(i, 2); i--; } }
    return q;
  };
  M.tonalidad = function (c) {
    const may = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], men = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
    const corr = (p, r) => {
      let mc = 0, mp = 0; for (let i = 0; i < 12; i++) { mc += c[i] / 12; mp += p[i] / 12; }
      let a = 0, b = 0, d = 0; for (let i = 0; i < 12; i++) { const x = c[(i + r) % 12] - mc, y = p[i] - mp; a += x * y; b += x * x; d += y * y; }
      return a / Math.sqrt(b * d || 1);
    };
    let best = -2, n = 'C';
    for (let r = 0; r < 12; r++) { const a = corr(may, r), b = corr(men, r); if (a > best) { best = a; n = NOM[r]; } if (b > best) { best = b; n = NOM[r] + 'm'; } }
    return n;
  };
  M.tempo = function (x, sr) {
    const h = 128, n = Math.floor(x.length / h), env = new Float64Array(n); let ant = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < h; j++) s += x[i * h + j] ** 2; const l = Math.log(1e-5 + s / h); env[i] = Math.max(0, l - ant); ant = l; }
    let m = 0; for (const v of env) m += v / n; for (let i = 0; i < n; i++) env[i] -= m;
    const fps = sr / h, ac = l => { let s = 0; for (let i = l; i < n; i++) s += env[i] * env[i - l]; return s / (n - l); };
    let b = 0, bl = 0;
    for (let l = Math.floor(fps * 60 / 185); l <= fps * 60 / 55 && l < n / 2; l++) {
      const bpm = 60 * fps / l, v = (ac(l) + 0.5 * ac(2 * l)) * Math.exp(-0.5 * (Math.log2(bpm / 105) / 0.7) ** 2);
      if (v > b) { b = v; bl = l; }
    }
    return bl ? Math.round(60 * fps / bl) : null;
  };
  /* x: mono. Procesa por tandas para no bloquear la pantalla. */
  M.analizarAudio = async function (x, sr, progreso, solo) {
    const n = 4096, h = 1024, cu = [], en = [];
    for (let i = 0, c = 0; i + n <= x.length; i += h, c++) {
      let e = 0; for (let j = 0; j < n; j++) e += x[i + j] ** 2;
      en.push(Math.sqrt(e / n)); cu.push(M.picos(M.espectro(x, i, n), sr / n));
      if (c % 60 === 59) { progreso && progreso(i / x.length); await new Promise(r => setTimeout(r)); }
    }
    if (!cu.length) throw new Error('corto');
    const r = M.analizar(cu, en, h / sr, solo), medio = (n - h) / 2 / sr;
    r.segs.forEach((s, i) => { if (i) s.i += medio; s.f += medio; });
    r.segs[r.segs.length - 1].f = x.length / sr;
    r.bpm = M.tempo(x, sr);
    return r;
  };

  /* ---------- Afinador (método McLeod) ---------- */
  /* Altura de una nota sola. Busca el periodo a baja resolución y lo afina a resolución completa. */
  M.altura = function (x, sr) {
    const L = x.length; let med = 0, e = 0; for (const v of x) med += v / L; for (const v of x) e += (v - med) ** 2; if (Math.sqrt(e / L) < 0.00025) return null;
    const k = Math.max(1, Math.round(sr / 12000)), n = Math.floor(L / k), y = new Float32Array(n), r = sr / k;
    for (let i = 0; i < n; i++) { let a = 0; for (let j = 0; j < k; j++) a += x[i * k + j]; y[i] = a / k - med; }
    const parecido = (z, t, N) => { let a = 0, m = 0; for (let i = 0; i < N; i++) { const p = z[i] - (z === x ? med : 0), q = z[i + t] - (z === x ? med : 0); a += p * q; m += p * p + q * q; } return m ? 2 * a / m : 0; };
    const max = Math.min(n >> 1, Math.ceil(r / 50)), min = Math.max(2, Math.floor(r / 1100)), d = new Float64Array(max + 2); for (let t = 0; t <= max + 1; t++) d[t] = parecido(y, t, n - max - 1);
    let t = 1; while (t < max && d[t] > 0) t++; const ps = []; let top = 0;
    for (t = Math.max(t, min); t <= max; t++) if (d[t] > 0 && d[t] > d[t - 1] && d[t] >= d[t + 1]) { ps.push(t); top = Math.max(top, d[t]); }
    if (top < 0.75) return null; const p0 = ps.find(q => d[q] >= top * 0.9) * k, N = L - Math.ceil(sr / 50) - 2 * k - 2;
    let b = -1, p = p0; const fino = {}; const v = q => fino[q] != null ? fino[q] : fino[q] = parecido(x, q, N); for (let q = Math.max(2, p0 - k - 1); q <= p0 + k + 1; q++) if (v(q) > b) { b = v(q); p = q; }
    const cima = q => { const a = v(q - 1), h = v(q), c = v(q + 1); return q + 0.5 * (a - c) / (a - 2 * h + c || 1); }; let per = cima(p);
    /* Se mide sobre varias vibraciones seguidas: el error se reparte entre todas. */
    for (const K of [2, 4, 8]) { if (K * per > L * 0.4) break; const z = Math.round(K * per), M2 = L - z - 6; let w = -1, q = z; const g = {}, u = t => g[t] != null ? g[t] : g[t] = parecido(x, t, M2); for (let t = z - 3; t <= z + 3; t++) if (u(t) > w) { w = u(t); q = t; } if (w < b * 0.85 || Math.abs(q - z) === 3) break; const a1 = u(q - 1), c1 = u(q + 1); per = (q + 0.5 * (a1 - c1) / (a1 - 2 * w + c1 || 1)) / K; }
    const f = sr / per, exacta = 69 + 12 * Math.log2(f / 440), m = Math.round(exacta);
    return { f, midi: m, cents: Math.round((exacta - m) * 100), exacta, clara: b };
  };

  /* Decide qué cuerda suena y si está afinada. cu: notas de las seis cuerdas. Va aparte de la pantalla para poder probarlo.
     Una cuerda recién pulsada sube un poco y luego se asienta: no se mira el ataque, se usa la mediana del último cuarto de segundo,
     y solo queda lista al juntar 0.8 s dentro de ±3.5 cents, aunque sea en dos pulsadas. Si se queda cerca pero fuera, ese tiempo se va perdiendo. */
  M.afinador = function (cu) {
    const A = { fija: null, obj: null, cents: null, bien: false, parte: 0, listas: new Set() }; let v = [], otra = null, van = 0, salto = 0, visto = 0, mal = 0, suma = 0, ult = 0;
    A.limpia = sigue => { v = []; A.cents = null; A.bien = false; salto = mal = 0; if (!sigue) A.parte = suma = 0; };
    /* h: lo que da M.altura (o null); t: ahora, en ms; ataque: ms desde el último golpe. Devuelve 'nada', 'calla', 'oye' o 'lista' (la primera vez). */
    A.oye = function (h, t, ataque) {
      if (!h || h.clara < 0.9 || ataque < 130) { if (visto && t - visto > 1500) { visto = 0; A.limpia(true); return 'calla'; } return 'nada'; }
      let x = h.exacta; if (A.fija != null) while (x - A.fija > 7) x -= 12;
      const cerca = cu.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a); if (A.fija == null && Math.abs(cerca - x) > 6) return 'nada';
      if (A.fija != null) A.obj = A.fija;
      else if (A.obj == null) { A.limpia(); A.obj = cerca; }
      else if (cerca !== A.obj && Math.abs(A.obj - x) - Math.abs(cerca - x) > 1) { if (otra !== cerca) { otra = cerca; van = 0; } if (++van < 4) return 'nada'; A.limpia(); A.obj = cerca; }
      if (cerca === A.obj) { otra = null; van = 0; }
      /* Un salto suelto es un error de lectura; si dura, la cuerda cambió de verdad. */
      if (v.length && Math.abs(v[v.length - 1].x - x) > 0.4) { if (!salto) salto = t; if (t - salto < 120) return 'nada'; A.limpia(true); }
      salto = 0; visto = t; v.push({ x, t }); while (v[0].t < t - 240) v.shift();
      const o = v.map(q => q.x).sort((a, b) => a - b), med = o[o.length >> 1], c = (med - A.obj) * 100, baile = (o[Math.floor(o.length * 0.85)] - o[Math.floor(o.length * 0.15)]) * 100;
      A.cents = A.cents == null || Math.abs(c - A.cents) > 25 ? c : A.cents + (c - A.cents) * 0.5;
      const a = Math.abs(A.cents), antes = A.bien; A.bien = v.length > 4 && a <= (antes ? 5 : 3) && baile < 9;
      const dt = Math.min(60, t - ult); ult = t; suma = Math.max(0, suma + (A.bien && a <= 3.5 ? dt : ataque < 600 ? 0 : a > 5 ? -3 * dt : -dt)); A.parte = Math.min(1, suma / 800);
      if (A.bien) { mal = 0; if (A.parte === 1 && !A.listas.has(A.obj)) { A.listas.add(A.obj); return 'lista'; } }
      else if (a > 8 && A.listas.has(A.obj)) { if (!mal) mal = t; if (t - mal > 700) { A.listas.delete(A.obj); mal = 0; } } else mal = 0;
      return 'oye';
    };
    return A;
  };

  /* ---------- Cuerda pulsada (Karplus-Strong) ---------- */
  M.cuerda = function (midi, sr, seg) {
    const f = 440 * Math.pow(2, (midi - 69) / 12), b = 0.35, D = sr / f - b, N = Math.floor(D), S = D - N;
    const L = Math.floor(sr * (seg || 2.6)), y = new Float32Array(L), g = Math.pow(0.001, 1 / (f * (midi < 55 ? 4.5 : 3)));
    let sem = midi * 7919 + 1, lp = 0; const ex = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { sem = (sem * 16807) % 2147483647; lp += 0.45 * ((sem / 1073741823.5 - 1) - lp); ex[i] = lp; }
    let med = 0; for (const v of ex) med += v / ex.length;
    const pua = Math.max(1, Math.floor(N * 0.18));
    for (let n = 0; n < L; n++) {
      let v = 0;
      if (n <= N) v = (ex[n] - med) - 0.8 * (n >= pua ? ex[n - pua] - med : 0);
      if (n > N + 2) v += g * ((1 - b) * (1 - S) * y[n - N] + ((1 - b) * S + b * (1 - S)) * y[n - N - 1] + b * S * y[n - N - 2]);
      y[n] = v;
    }
    let p = 0; for (const v of y) p = Math.max(p, Math.abs(v));
    const fin = Math.floor(sr * 0.08);
    for (let n = 0; n < L; n++) y[n] = y[n] / p * Math.min(1, (L - n) / fin);
    return y;
  };
  G.Motor = M;
  if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
