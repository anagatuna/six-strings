/* Junta el sonido compartido en bloques. Corre aparte de la pantalla: aunque la PC esté ocupada, no se pierde ni un instante. */
registerProcessor('lector', class extends AudioWorkletProcessor {
  constructor(o) { super(); this.n = o.processorOptions.n; this.b = new Float32Array(this.n); this.i = 0; }
  process(e) {
    const d = e[0][0]; if (d) this.b.set(d, this.i); this.i += 128; // sin entrada queda en silencio, pero el tiempo cuenta
    if (this.i >= this.n) { this.port.postMessage({ d: this.b, fin: (currentFrame + 128) / sampleRate }, [this.b.buffer]); this.b = new Float32Array(this.n); this.i = 0; }
    return true;
  }
});
