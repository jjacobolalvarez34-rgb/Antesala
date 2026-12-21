/**
 * El sonido del pasillo (portada nueva), hecho en el navegador con Web Audio: no hay archivos que
 * descargar. Solo suena cuando la persona lo activa (los navegadores no dejan sonar sin un toque).
 * - fondo: un acorde grave y aire filtrado, que respira despacio.
 * - puerta: un soplo de aire y un golpe sordo cuando una puerta se abre.
 * - final: el acorde sube y se abre cuando la puerta del fondo se abre, y el fondo se apaga.
 * - luz: un «wooo» que crece con la luz blanca y se apaga; Antesala aparece en silencio (Jacobo, 2026-12-21).
 */
export class Sonido {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private filtro: BiquadFilterNode | null = null;
  private ruido: AudioBuffer | null = null;
  /** el fondo del pasillo (acorde y aire): se apaga al abrirse la puerta del fondo */
  private ambiente: GainNode | null = null;
  on = false;

  private crear() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const ambiente = ctx.createGain();
    ambiente.gain.value = 1;
    ambiente.connect(master);

    // ruido para el aire y las puertas
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) {
      b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); // ruido "café": más grave y suave
      d[i] = b * 3;
    }

    // el acorde de fondo (La grave con quinta y novena), por un filtro que respira
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 320;
    filtro.Q.value = 0.7;
    const fondo = ctx.createGain();
    fondo.gain.value = 0.5;
    filtro.connect(fondo).connect(ambiente);
    for (const [f, det, g] of [
      [55, -4, 0.32],
      [55, 5, 0.32],
      [82.41, 0, 0.2],
      [123.47, 3, 0.08],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og).connect(filtro);
      o.start();
    }
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 120;
    lfo.connect(lfoG).connect(filtro.frequency);
    lfo.start();

    // aire del pasillo
    const aire = ctx.createBufferSource();
    aire.buffer = buf;
    aire.loop = true;
    const aireF = ctx.createBiquadFilter();
    aireF.type = 'bandpass';
    aireF.frequency.value = 500;
    aireF.Q.value = 0.6;
    const aireG = ctx.createGain();
    aireG.gain.value = 0.05;
    aire.connect(aireF).connect(aireG).connect(ambiente);
    aire.start();

    this.ctx = ctx;
    this.master = master;
    this.filtro = filtro;
    this.ruido = buf;
    this.ambiente = ambiente;
  }

  activar() {
    if (!this.ctx) this.crear();
    const ctx = this.ctx!;
    void ctx.resume();
    const g = this.master!.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(0.55, ctx.currentTime + 2.5);
    this.on = true;
  }

  silenciar() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const g = this.master.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    this.on = false;
  }

  /** una puerta se abre: soplo de aire que barre hacia arriba y un golpe sordo */
  puerta() {
    if (!this.on || !this.ctx || !this.master || !this.ruido) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.ruido;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(220, t);
    f.frequency.exponentialRampToValueAtTime(1600, t + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 2);

    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.5);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.35, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    o.connect(og).connect(this.master);
    o.start(t);
    o.stop(t + 0.8);
  }

  /** un panel encaja en su lugar: un clic de cristal, corto y agudo */
  panel() {
    if (!this.on || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(1500 + Math.random() * 1100, t);
    o.frequency.exponentialRampToValueAtTime(820, t + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.25);
  }

  /** la puerta del fondo: el acorde se abre hacia la luz */
  final() {
    if (!this.on || !this.ctx || !this.master || !this.filtro) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this.filtro.frequency.cancelScheduledValues(t);
    this.filtro.frequency.setValueAtTime(this.filtro.frequency.value, t);
    this.filtro.frequency.linearRampToValueAtTime(2400, t + 5);
    this.filtro.frequency.linearRampToValueAtTime(320, t + 12);
    for (const f of [220, 277.18, 329.63, 440]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.06, t + 3.5);
      g.gain.linearRampToValueAtTime(0, t + 10);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 10.5);
    }
    // el pasillo se queda atrás: el fondo se apaga mientras la puerta se abre
    if (this.ambiente) {
      const a = this.ambiente.gain;
      a.cancelScheduledValues(t);
      a.setValueAtTime(a.value, t);
      a.linearRampToValueAtTime(0, t + 6);
    }
  }

  /** la luz blanca: un «wooo» de aire que sube y un acorde claro que crece y se apaga */
  luz() {
    if (!this.on || !this.ctx || !this.master || !this.ruido) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const sopla = ctx.createBufferSource();
    sopla.buffer = this.ruido;
    sopla.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(260, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + 3.2);
    bp.frequency.exponentialRampToValueAtTime(1800, t + 7);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0, t);
    sg.gain.linearRampToValueAtTime(0.22, t + 2.8);
    sg.gain.linearRampToValueAtTime(0, t + 7);
    sopla.connect(bp).connect(sg).connect(this.master);
    sopla.start(t);
    sopla.stop(t + 7.2);
    for (const [f, g] of [
      [440, 0.05],
      [554.37, 0.04],
      [659.25, 0.04],
      [880, 0.025],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      // sube apenas mientras crece, como la luz que se abre
      o.frequency.setValueAtTime(f * 0.985, t);
      o.frequency.linearRampToValueAtTime(f, t + 3);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0, t);
      og.gain.linearRampToValueAtTime(g, t + 3);
      og.gain.linearRampToValueAtTime(0, t + 7);
      o.connect(og).connect(this.master);
      o.start(t);
      o.stop(t + 7.2);
    }
  }

  /** de vuelta en el pasillo («Volver a las puertas» o subiendo): el fondo regresa */
  volver() {
    if (!this.ctx || !this.ambiente) return;
    const t = this.ctx.currentTime;
    const a = this.ambiente.gain;
    a.cancelScheduledValues(t);
    a.setValueAtTime(a.value, t);
    a.linearRampToValueAtTime(1, t + 2);
  }

  cerrar() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
