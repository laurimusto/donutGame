import type { SoundOutput } from "../../../src/audio/SoundKit";
import type { StudioClock } from "./StudioClock";

const RATE = 44100;

/** Records the sounds of the game to a WAV file, in film time. */
export class Tape implements SoundOutput {
  private readonly context: OfflineAudioContext;

  constructor(
    private readonly clock: StudioClock,
    seconds: number,
  ) {
    this.context = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
  }

  open(): BaseAudioContext {
    return this.context;
  }

  now(): number {
    return this.clock.now;
  }

  /** The recording as base64. */
  async develop(): Promise<string> {
    const samples = (await this.context.startRendering()).getChannelData(0);
    const file = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const text = (at: number, word: string) => [...word].forEach((letter, i) => file.setUint8(at + i, letter.charCodeAt(0)));
    text(0, "RIFF");
    file.setUint32(4, 36 + samples.length * 2, true);
    text(8, "WAVEfmt ");
    file.setUint32(16, 16, true);
    file.setUint16(20, 1, true); // PCM
    file.setUint16(22, 1, true); // one channel
    file.setUint32(24, RATE, true);
    file.setUint32(28, RATE * 2, true);
    file.setUint16(32, 2, true);
    file.setUint16(34, 16, true);
    text(36, "data");
    file.setUint32(40, samples.length * 2, true);
    samples.forEach((sample, i) => file.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true));
    const address = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(new Blob([file]));
    });
    return address.slice(address.indexOf(",") + 1);
  }
}
