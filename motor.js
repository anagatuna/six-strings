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
  M.analizar = function (cuadros, energia, salto) {
    let sx = 0, sy = 0;
    for (const q of cuadros) for (const [m, w] of q) { sx += w * Math.cos(2 * Math.PI * m); sy += w * Math.sin(2 * Math.PI * m); }
    const desv = Math.atan2(sy, sx) / (2 * Math.PI);
    const N = cuadros.length, K = VOC.length + 1;
    const orden = Array.from(energia).sort((a, b) => a - b), ref = orden[Math.floor(N * 0.9)] || 0;
    const total = new Float64Array(12), back = [], CAMBIO = 5, GAN = 14;
    let prev = new Float64Array(K);
    for (let i = 0; i < N; i++) {
      const c = M.croma(cuadros[i], desv), mudo = energia[i] < Math.max(1e-4, ref * 0.03);
      if (!mudo) for (let j = 0; j < 12; j++) total[j] += c[j];
      let bi = 0; for (let k = 1; k < K; k++) if (prev[k] > prev[bi]) bi = k;
      const cur = new Float64Array(K), bk = new Int16Array(K);
      for (let k = 0; k < K; k++) {
        const e = k === K - 1 ? (mudo ? 1 : 0.55) : (mudo ? 0.3 : M.punt(c, VOC[k].r, VOC[k].t) - VOC[k].pen);
        const cambia = i > 0 && prev[bi] - CAMBIO > prev[k];
        cur[k] = (cambia ? prev[bi] - CAMBIO : prev[k]) + GAN * e;
        bk[k] = cambia ? bi : k;
      }
      back.push(bk); prev = cur;
    }
    let k = 0; for (let j = 1; j < K; j++) if (prev[j] > prev[k]) k = j;
    const ruta = new Array(N);
    for (let i = N - 1; i >= 0; i--) { ruta[i] = k; k = back[i][k]; }
    const segs = [];
    ruta.forEach((q, i) => {
      const n = q === K - 1 ? 'N' : VOC[q].n, u = segs[segs.length - 1];
      if (u && u.n === n) u.f = (i + 1) * salto; else segs.push({ n, i: i * salto, f: (i + 1) * salto });
    });
    for (let i = segs.length - 1; i > 0; i--) if (segs[i].f - segs[i].i < 0.35) { segs[i - 1].f = segs[i].f; segs.splice(i, 1); }
    for (let i = segs.length - 1; i > 0; i--) if (segs[i].n === segs[i - 1].n) { segs[i - 1].f = segs[i].f; segs.splice(i, 1); }
    return { segs, tono: M.tonalidad(total), desv: Math.round(desv * 100) };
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
  M.analizarAudio = async function (x, sr, progreso) {
    const n = 4096, h = 1024, cu = [], en = [];
    for (let i = 0, c = 0; i + n <= x.length; i += h, c++) {
      let e = 0; for (let j = 0; j < n; j++) e += x[i + j] ** 2;
      en.push(Math.sqrt(e / n)); cu.push(M.picos(M.espectro(x, i, n), sr / n));
      if (c % 60 === 59) { progreso && progreso(i / x.length); await new Promise(r => setTimeout(r)); }
    }
    if (!cu.length) throw new Error('corto');
    const r = M.analizar(cu, en, h / sr), medio = (n - h) / 2 / sr;
    r.segs.forEach((s, i) => { if (i) s.i += medio; s.f += medio; });
    r.segs[r.segs.length - 1].f = x.length / sr;
    r.bpm = M.tempo(x, sr);
    return r;
  };

  /* ---------- Afinador (método McLeod) ---------- */
  M.altura = function (x, sr) {
    const W = x.length, max = Math.min(W >> 1, Math.floor(sr / 60)), min = Math.floor(sr / 1100);
    let e = 0; for (const v of x) e += v * v;
    if (Math.sqrt(e / W) < 0.004) return null;
    const d = new Float64Array(max + 1);
    for (let t = 0; t <= max; t++) {
      let a = 0, m = 0; for (let i = 0; i < W - max; i++) { a += x[i] * x[i + t]; m += x[i] * x[i] + x[i + t] * x[i + t]; }
      d[t] = m ? 2 * a / m : 0;
    }
    let t = 1; while (t < max && d[t] > 0) t++;
    const ps = []; let top = 0;
    for (t = Math.max(t, min); t < max; t++) if (d[t] > 0 && d[t] > d[t - 1] && d[t] >= d[t + 1]) { ps.push(t); top = Math.max(top, d[t]); }
    if (top < 0.8) return null;
    const p = ps.find(q => d[q] >= top * 0.92);
    const a = d[p - 1], b = d[p], c = d[p + 1], f = sr / (p + 0.5 * (a - c) / (a - 2 * b + c || 1));
    const midi = 69 + 12 * Math.log2(f / 440), n = Math.round(midi);
    return { f, midi: n, cents: Math.round((midi - n) * 100) };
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
