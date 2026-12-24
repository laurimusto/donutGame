import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";

/** Hands pictures to ffmpeg, which turns them into a video. */
export class Reel {
  private readonly ffmpeg: ChildProcess;
  private readonly done: Promise<unknown[]>;

  constructor(file: string, fps: number) {
    this.ffmpeg = spawn(
      "ffmpeg",
      ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-",
        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", file],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    this.done = once(this.ffmpeg, "close");
  }

  async add(picture: Buffer): Promise<void> {
    if (!this.ffmpeg.stdin!.write(picture)) await once(this.ffmpeg.stdin!, "drain");
  }

  async finish(): Promise<void> {
    this.ffmpeg.stdin!.end();
    const [code] = await this.done;
    if (code !== 0) throw new Error("ffmpeg could not write the video. Is it installed?");
  }

  /** Puts sound under a silent video, at the loudness that video sites expect. */
  static async addSound(video: string, sound: string, file: string): Promise<void> {
    const mix = spawn(
      "ffmpeg",
      ["-y", "-loglevel", "error", "-i", video, "-i", sound, "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100",
        "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", file],
      { stdio: ["ignore", "inherit", "inherit"] },
    );
    const [code] = await once(mix, "close");
    if (code !== 0) throw new Error("ffmpeg could not add the sound.");
  }
}
