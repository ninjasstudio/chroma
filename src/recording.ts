// Only offline editing of the recorded instrument happens here. The browser
// plays a single, complete media file. No live Web Audio output is opened.
export const sampleCycles = 1046;
const sampleRate = 48000;
let recording: Promise<AudioBuffer> | undefined;

function loadRecording(context: OfflineAudioContext) {
  recording ??= fetch(import.meta.env.BASE_URL + "tone.wav?v=2")
    .then((response) => {
      if (!response.ok) throw new Error("Sample unavailable");
      return response.arrayBuffer();
    })
    .then((bytes) => context.decodeAudioData(bytes))
    .catch((error) => {
      recording = undefined;
      throw error;
    });
  return recording;
}

// PCM16, one channel. Export the edited recording without a streaming encoder.
export function wavFile(samples: Float32Array) {
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  function text(at: number, value: string) {
    for (let i = 0; i < value.length; i++)
      view.setUint8(at + i, value.charCodeAt(i));
  }
  text(0, "RIFF");
  view.setUint32(4, bytes.byteLength - 8, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.round(value * 32767), true);
  }
  return new Blob([bytes], { type: "audio/wav" });
}

export async function prepareClip(
  freqs: number[],
  hold: boolean,
  phase: number,
  amplitude: number,
  current: () => boolean,
) {
  const duration = hold ? 16 : 3;
  const context = new OfflineAudioContext(1, duration * sampleRate, sampleRate);
  const sample = await loadRecording(context);
  if (!current()) return;
  const baseHz = sampleCycles / sample.duration;
  const envelope = context.createGain();
  envelope.connect(context.destination);
  const level =
    amplitude * Math.min(0.9 / Math.sqrt(freqs.length), 3 / freqs.length);
  envelope.gain.setValueAtTime(0, 0);
  envelope.gain.linearRampToValueAtTime(level, hold ? 0.18 : 0.04);
  if (!hold) {
    envelope.gain.setValueAtTime(level, 1.35);
    envelope.gain.exponentialRampToValueAtTime(
      Math.max(0.000001, level * 0.001),
      2.85,
    );
  }
  envelope.gain.setValueAtTime(
    hold ? level : level * 0.001,
    duration - (hold ? 0.18 : 0.1),
  );
  envelope.gain.linearRampToValueAtTime(0, duration - 1 / sampleRate);
  for (const [index, freq] of freqs.entries()) {
    const src = context.createBufferSource();
    src.buffer = sample;
    src.playbackRate.value = freq / baseHz;
    src.loop = true;
    src.connect(envelope);
    src.start(0, index ? phase / 360 / baseHz : 0);
  }
  const clip = await context.startRendering();
  if (current()) return wavFile(clip.getChannelData(0));
}
