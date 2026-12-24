import { prepareClip } from "./recording.ts";

type ClipRequest = {
  freqs: number[];
  hold: boolean;
  phase: number;
  amplitude: number;
};

// The currently rendering clip and a single replaceable request are the
// entire queue. OfflineAudioContext cannot abort a render once started.
export class SamplePlayer {
  private pending?: ClipRequest;
  private latest?: ClipRequest;
  private rendering = false;
  private media?: HTMLAudioElement;
  private url?: string;
  private cached?: { key: string; file: Blob };
  private volume = 0.5;
  private onError: (e: unknown) => void;

  constructor(onError: (e: unknown) => void) {
    this.onError = onError;
  }

  setVolume(value: number) {
    this.volume = value;
    if (this.media) this.media.volume = value;
  }

  private unload() {
    if (!this.media || !this.url) return;
    const player = this.media;
    player.onended = null;
    player.onerror = null;
    player.muted = true;
    player.pause();
    player.removeAttribute("src");
    // Reset the native decoder, including its queued audio.
    player.load();
    URL.revokeObjectURL(this.url);
    this.url = undefined;
  }

  stop() {
    this.latest = undefined;
    this.pending = undefined;
    this.unload();
  }

  dispose() {
    this.stop();
    this.media = undefined;
    this.cached = undefined;
  }

  play(request: ClipRequest) {
    if (!request.freqs.length || request.amplitude <= 0) {
      this.stop();
      return;
    }
    this.latest = request;
    this.pending = request;
    if (!this.rendering) void this.drain();
  }

  private async drain() {
    this.rendering = true;
    try {
      while (this.pending) {
        const request = this.pending;
        this.pending = undefined;
        const current = () => this.latest === request;
        const { freqs, hold, phase, amplitude } = request;
        try {
          const key = JSON.stringify([freqs, hold, phase, amplitude]);
          const file =
            this.cached?.key === key
              ? this.cached.file
              : await prepareClip(freqs, hold, phase, amplitude, current);
          if (!current() || !file) continue;
          this.cached = { key, file };
          this.start(file, request);
        } catch (error) {
          if (current()) this.fail(error);
        }
      }
    } finally {
      this.rendering = false;
    }
  }

  private fail(error: unknown) {
    this.dispose();
    this.onError(error);
  }

  private start(file: Blob, request: ClipRequest) {
    this.unload();
    const player = (this.media ??= new Audio());
    this.url = URL.createObjectURL(file);
    player.loop = request.hold;
    player.volume = this.volume;
    player.muted = false;
    player.onended = () => {
      if (player.ended && this.media === player) this.unload();
    };
    const failed = (error: unknown) => {
      if (this.latest === request) this.fail(error);
    };
    player.onerror = () => failed(player.error);
    player.src = this.url;
    // A rejected promise from an interrupted play must never cancel a newer one.
    void player.play().catch(failed);
  }
}
