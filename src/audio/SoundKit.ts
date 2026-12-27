import type { FortuneKind } from "../level/fortunes";
import type { PowerUpKind } from "../level/PowerUpField";
import { Surface } from "../physics/Surface";

/** How rough each surface sounds: [filter frequency, loudness]. */
const ROLL_SOUND = new Map<Surface, [number, number]>([
  [Surface.Asphalt, [460, 0.6]],
  [Surface.Cobbles, [760, 0.8]],
  [Surface.Pavement, [540, 0.6]],
  [Surface.Icing, [1500, 0.2]],
  [Surface.Waffle, [700, 0.8]],
  [Surface.Snow, [330, 0.7]],
  [Surface.Planks, [560, 0.8]],
  [Surface.Gravel, [860, 0.62]],
  [Surface.Wet, [980, 0.55]],
  [Surface.Chocolate, [620, 0.7]],
  [Surface.Sand, [400, 0.75]],
  [Surface.Basalt, [700, 0.75]],
  [Surface.MoonDust, [240, 0.45]],
  [Surface.Ice, [1250, 0.4]],
  [Surface.Lava, [180, 1]],
  [Surface.Syrup, [210, 0.8]],
]);

/** Each power-up has its own little melody: steps of a scale, and the shape of the tone. */
const MELODIES: Readonly<Record<PowerUpKind, readonly [steps: readonly number[], shape: OscillatorType]>> = {
  espresso: [[0, 7, 12, 19], "sawtooth"],
  magnet: [[0, 4, 9, 4, 9], "sine"],
  shield: [[12, 16, 19, 24], "sine"],
  giant: [[-12, -5, 0, 7], "square"],
  bounce: [[0, 12, 5, 17], "triangle"],
  double: [[7, 11, 14, 19], "triangle"],
};

/** What a lucky door sounds like: up for good luck, down for bad. Steps of a scale. */
const LUCK: Readonly<Record<FortuneKind, readonly number[]>> = {
  jackpot: [0, 4, 7, 12, 16, 19, 24],
  boost: [0, 7, 12, 19],
  gift: [4, 7, 12, 16],
  syrup: [0, -1, -2, -3, -6],
  nothing: [0, -3],
};

/** Where the sound goes: the speaker, or a file for a promo clip. */
export interface SoundOutput {
  open(): BaseAudioContext;
  /** Seconds on the clock of the context. */
  now(context: BaseAudioContext): number;
}

const SPEAKER: SoundOutput = {
  open: () => new AudioContext(),
  now: (context) => context.currentTime,
};

/** All sounds are made from noise and sine waves. There are no sound files. */
export class SoundKit {
  private context: BaseAudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private rollGain!: GainNode;
  private rollFilter!: BiquadFilterNode;
  private fizzGain!: GainNode;
  private icingGain!: GainNode;
  private icingTone!: OscillatorNode;
  private wasOnIcing = false;
  private isMuted: boolean;
  private coinStreak = 0;
  private lastCoin = 0;

  constructor(
    muted: boolean,
    private readonly output: SoundOutput = SPEAKER,
  ) {
    this.isMuted = muted;
  }

  private get now(): number {
    return this.output.now(this.context!);
  }

  get muted(): boolean {
    return this.isMuted;
  }

  set muted(value: boolean) {
    this.isMuted = value;
    if (this.context) this.master.gain.setTargetAtTime(value ? 0 : 0.8, this.now, 0.03);
  }

  /** Browsers and iOS only allow sound after a tap. Call this from one. */
  unlock(): void {
    if (!this.context) this.build();
    this.wake();
  }

  /** Continues after the app was in the background. */
  wake(): void {
    if (this.context instanceof AudioContext && this.context.state !== "running") void this.context.resume();
  }

  pause(): void {
    if (this.context instanceof AudioContext) void this.context.suspend();
  }

  /** Call every frame while the donut rolls. */
  roll(speed: number, surface: Surface, grounded: boolean): void {
    if (!this.context) return;
    const [frequency, loudness] = ROLL_SOUND.get(surface) ?? [460, 0.6];
    const amount = grounded ? Math.min(1, speed / 24) : 0;
    const { now } = this;
    this.rollGain.gain.setTargetAtTime(amount * loudness * 0.78, now, grounded ? 0.05 : 0.09);
    this.rollFilter.frequency.setTargetAtTime(frequency * (0.6 + amount), now, 0.08);
  }

  fizz(on: boolean): void {
    if (this.context) this.fizzGain.gain.setTargetAtTime(on ? 0.09 : 0, this.now, 0.05);
  }

  /** A tone that climbs for as long as the donut stays on the stripe. */
  icing(on: boolean): void {
    if (!this.context || on === this.wasOnIcing) return;
    this.wasOnIcing = on;
    const { now } = this;
    this.icingGain.gain.setTargetAtTime(on ? 0.075 : 0, now, on ? 0.04 : 0.12);
    if (!on) return;
    this.icingTone.frequency.cancelScheduledValues(now);
    this.icingTone.frequency.setValueAtTime(300, now);
    this.icingTone.frequency.exponentialRampToValueAtTime(980, now + 2.6);
    this.hiss(2600, 0.2, 0.16);
  }

  /** A bubble pops, and its power-up plays its melody. */
  power(kind: PowerUpKind): void {
    const [steps, shape] = MELODIES[kind];
    this.hiss(3000, 0.12, 0.26);
    const loudness = shape === "sine" ? 0.2 : shape === "triangle" ? 0.17 : 0.09;
    steps.forEach((step, i) => this.tone(523 * 2 ** (step / 12), 0.2, loudness, shape, undefined, i * 0.065));
  }

  /** A car under a giant donut. */
  crush(): void {
    this.tone(95, 0.3, 0.5, "square", 38);
    this.hiss(1300, 0.34, 0.5);
    this.hiss(3800, 0.2, 0.2);
  }

  /** The sugar glass breaks. */
  shatter(): void {
    this.hiss(5200, 0.35, 0.4);
    [31, 26, 34, 29].forEach((step, i) => this.tone(330 * 2 ** (step / 12), 0.22, 0.08, "sine", undefined, i * 0.035));
  }

  stretch(pull: number): void {
    this.tone(140 + pull * 240, 0.06, 0.14, "triangle");
  }

  launch(power: number): void {
    this.tone(210 + power * 60, 0.3, 0.32, "triangle", 70);
    this.hiss(900, 0.16, 0.3 * power);
  }

  thud(force: number): void {
    this.tone(120, 0.14, 0.45 * force, "sine", 48);
    this.hiss(420, 0.09, 0.3 * force);
  }

  /** Something huge comes down. */
  boom(): void {
    this.tone(74, 0.55, 0.6, "sine", 26);
    this.hiss(190, 0.5, 0.4);
  }

  smash(): void {
    this.hiss(1800, 0.2, 0.34);
    this.tone(260, 0.12, 0.2, "square", 90);
  }

  /** Coins taken quickly one after another climb a scale. */
  coin(): void {
    if (!this.context) return;
    const { now } = this;
    this.coinStreak = now - this.lastCoin < 0.9 ? Math.min(this.coinStreak + 1, 9) : 0;
    this.lastCoin = now;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const pitch = 660 * 2 ** (scale[this.coinStreak]! / 12);
    this.tone(pitch, 0.16, 0.2, "sine");
    this.tone(pitch * 2, 0.24, 0.09, "sine");
  }

  /** Three warm notes that slide up. */
  boost(): void {
    this.tone(180, 0.42, 0.26, "sawtooth", 520);
    this.tone(360, 0.36, 0.16, "triangle", 900, 0.03);
    this.hiss(2400, 0.32, 0.2);
  }

  /** 0 = near miss, 1 = big jump. */
  stunt(size: number): void {
    this.hiss(1500 + size * 900, 0.22, 0.22);
    [0, 7].forEach((step, i) => this.tone((620 + size * 160) * 2 ** (step / 12), 0.14, 0.12, "sine", undefined, i * 0.06));
  }

  /** The crust bounces over a car. */
  boing(): void {
    this.tone(130, 0.5, 0.4, "triangle", 460);
    this.tone(95, 0.18, 0.4, "sine", 60);
  }

  fanfare(): void {
    [0, 4, 7, 12, 16].forEach((step, i) => {
      this.tone(523 * 2 ** (step / 12), 0.34, 0.15, "triangle", undefined, i * 0.09);
      this.tone(1046 * 2 ** (step / 12), 0.26, 0.05, "sine", undefined, i * 0.09);
    });
  }

  luck(kind: FortuneKind): void {
    const isGood = LUCK[kind][1]! > 0;
    LUCK[kind].forEach((step, i) => {
      const pitch = (isGood ? 587 : 247) * 2 ** (step / 12);
      this.tone(pitch, isGood ? 0.26 : 0.3, isGood ? 0.15 : 0.2, isGood ? "triangle" : "sawtooth", isGood ? undefined : pitch * 0.94, i * (isGood ? 0.065 : 0.15));
    });
  }

  tick(): void {
    this.tone(720, 0.05, 0.1, "sine");
  }

  hop(): void {
    this.tone(170, 0.2, 0.28, "sine", 420);
  }

  buy(): void {
    [0, 4, 7].forEach((step, i) => this.tone(520 * 2 ** (step / 12), 0.18, 0.13, "sine", undefined, i * 0.07));
  }

  splash(): void {
    this.hiss(700, 0.8, 0.55);
    this.tone(160, 0.45, 0.4, "sine", 60);
    // What flew up comes down again: plop, plop, plop.
    for (const [i, pitch] of [420, 560, 380, 640, 500].entries()) this.tone(pitch, 0.13, 0.22, "sine", pitch * 2.1, 0.75 + i * 0.17);
    this.buy();
  }

  private build(): void {
    const context = this.output.open();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = this.isMuted ? 0 : 0.8;
    // Many sounds at once must not crackle.
    const limiter = new DynamicsCompressorNode(context, { threshold: -9, knee: 6, ratio: 10, attack: 0.002, release: 0.14 });
    this.master.connect(limiter).connect(context.destination);

    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.rollFilter = context.createBiquadFilter();
    this.rollFilter.type = "lowpass";
    this.rollGain = this.loop(this.rollFilter);
    const spray = context.createBiquadFilter();
    spray.type = "highpass";
    spray.frequency.value = 3200;
    this.fizzGain = this.loop(spray);

    this.icingGain = context.createGain();
    this.icingGain.gain.value = 0;
    this.icingTone = context.createOscillator();
    this.icingTone.type = "triangle";
    this.icingTone.connect(this.icingGain).connect(this.master);
    this.icingTone.start();
  }

  private loop(filter: BiquadFilterNode): GainNode {
    const source = this.context!.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const gain = this.context!.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    return gain;
  }

  private tone(pitch: number, length: number, loudness: number, shape: OscillatorType, slideTo?: number, delay = 0): void {
    if (!this.context || this.isMuted) return;
    const start = this.now + delay;
    const wave = this.context.createOscillator();
    const gain = this.context.createGain();
    wave.type = shape;
    wave.frequency.setValueAtTime(pitch, start);
    if (slideTo) wave.frequency.exponentialRampToValueAtTime(slideTo, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, loudness), start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    wave.connect(gain).connect(this.master);
    wave.start(start);
    wave.stop(start + length + 0.02);
  }

  private hiss(pitch: number, length: number, loudness: number): void {
    if (!this.context || this.isMuted || loudness <= 0) return;
    const start = this.now;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    filter.Q.value = 0.8;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(loudness, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(start, Math.random());
    source.stop(start + length);
  }
}
