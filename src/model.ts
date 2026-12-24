import { create } from "zustand";
import { Chord, Note, Scale } from "tonal";
import { formatHex, converter } from "culori";
export const names = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
export const flats = "B♯ D♭ – E♭ F♭ E♯ G♭ – A♭ – B♭ C♭".split(" ");
export const colors =
  "ff5754 ff912e ffd03d b4ef41 44ed8b 24e1c2 28c8fc 5287ff 8861ff c050ff f146bf ff4681"
    .split(" ")
    .map((x) => "#" + x);
export const pc = (i: number) => ((i % 12) + 12) % 12;
export const arr = (n: number) => Array.from({ length: n }, (_, i) => i);
export const label = (n: number) => names[pc(n)] + Math.floor(n / 12);
export const ratios = [
  "1:1",
  "16:15",
  "9:8",
  "6:5",
  "5:4",
  "4:3",
  "45:32",
  "3:2",
  "8:5",
  "5:3",
  "9:5",
  "15:8",
  "2:1",
];
export const just = (n: number) => {
  const [a, b] = ratios[pc(n)].split(":").map(Number);
  return (a / b) * 2 ** Math.floor(n / 12);
};
export const hz = (n: number, j = false, r = 48) =>
  440 * 2 ** (((j ? r : n) - 57) / 12) * (j ? just(n - r) : 1);
export const intervals = "P1 m2 M2 m3 M3 P4 TT P5 m6 M6 m7 M7 P8".split(" ");
export const degrees = "1 ♭2 2 ♭3 3 4 ♯4 5 ♭6 6 ♭7 7".split(" ");
export const chords: Record<string, string> = {
  Major: "M",
  Minor: "m",
  Diminished: "dim",
  Augmented: "aug",
  "Suspended 2": "sus2",
  "Suspended 4": "sus4",
  "Major 6": "6",
  "Minor 6": "m6",
  "Major 7": "maj7",
  "Minor 7": "m7",
  "Dominant 7": "7",
  "Diminished 7": "dim7",
  "Half-diminished": "m7b5",
  "Major 9": "maj9",
  "Minor 9": "m9",
  "Dominant 9": "9",
  "Dominant 11": "11",
  "Dominant 13": "13",
};
export const scales = [
  "Major",
  "Minor",
  "Dorian",
  "Phrygian",
  "Lydian",
  "Mixolydian",
  "Locrian",
  "Harmonic minor",
  "Major pentatonic",
  "Minor pentatonic",
  "Whole tone",
  "Chromatic",
];
export function notation(type: string) {
  return type.endsWith(" scale")
    ? Scale.get("C " + type.slice(0, -6).toLowerCase()).intervals
    : Chord.get("C" + chords[type]).intervals;
}
export function pattern(type: string) {
  return notation(type).map((i) => Note.midi(Note.transpose("C4", i))! - 60);
}
export function spelling(n: number, root: number, type: string) {
  const tone = notation(type).find(
    (v) => pc(Note.midi(Note.transpose("C4", v))! - 60) === pc(n - root),
  );
  const name = tone
    ? Note.transpose(names[pc(root)].replace("♯", "#"), tone)
        .replaceAll("#", "♯")
        .replaceAll("b", "♭")
    : names[pc(n)];
  const degree = tone
    ? tone.replace(
        /(\d+)([PMmdA])/,
        (_, d, q) =>
          (q === "m"
            ? "♭"
            : q === "d"
              ? d === "7"
                ? "𝄫"
                : "♭"
              : q === "A"
                ? "♯"
                : "") + d,
      )
    : degrees[pc(n - root)];
  const octave =
    Math.floor(n / 12) +
    (name.startsWith("B♯") ? -1 : name.startsWith("C♭") ? 1 : 0);
  return { name, degree, label: name + octave };
}
export function identify(ns: number[], root: number) {
  const pcs = [...new Set(ns.map((n) => pc(n - root)))].sort((a, b) => a - b);
  const type = [
    ...Object.keys(chords),
    ...scales.map((s) => s + " scale"),
  ].find(
    (t) =>
      pattern(t)
        .map(pc)
        .sort((a, b) => a - b)
        .join() == pcs.join(),
  );
  if (type) return type;
  if (ns.length === 1) return "Note";
  if (ns.length === 2) return intervals[ns[1] - ns[0]] || "Interval";
  return (
    Chord.detect(ns.map((n) => names[pc(n)].replace("♯", "#")))[0]?.replaceAll(
      "#",
      "♯",
    ) || "Cluster"
  );
}
export function harmonicNumber(n: number, root: number) {
  const h = Math.round(2 ** ((n - root) / 12));
  return h > 0 && h <= 12 && Math.round(12 * Math.log2(h)) === n - root ? h : 0;
}
export const layouts = [
  "Chromatic circle",
  "Circle of fifths",
  "Circle of fourths",
  "Harmonic series",
  "Tonnetz",
  "Spiral of octaves",
];
export const modes = ["Harmony", "Spectrum", "Physics", "Atlas", "Ambient"];
export const initial = {
  ns: [48, 52, 55],
  root: 48,
  oct: 4,
  layout: 0,
  rotation: 0,
  mode: 0,
  sound: false,
  volume: 0.5,
  sustain: true,
  tuning: false,
  mix: 0,
  glow: 1,
  waves: true,
  particles: true,
};
export type State = typeof initial;
export const useStore = create<State>(() => initial);
export const set = useStore.setState;
export function select(ns: number[], root = ns[0]) {
  const sorted = [...new Set(ns)].sort((a, b) => a - b);
  if (sorted.length >= 3 && useStore.getState().layout !== 3) {
    const match = identify(sorted, root);
    if (!chords[match] && !match.endsWith(" scale")) {
      const candidate = sorted.find((r) =>
        Object.hasOwn(chords, identify(sorted, r)),
      );
      if (candidate !== undefined) root = candidate;
    }
  }
  set({ ns: sorted, root: root ?? useStore.getState().oct * 12 });
}
export function toggle(n: number) {
  const { ns, root, sustain } = useStore.getState();
  const next = !sustain
    ? [n]
    : ns.includes(n)
      ? ns.filter((k) => k !== n)
      : [...ns, n];
  select(next, next.includes(root) ? root : next[0]);
}
export function mixColor(cs: string[], mode: number) {
  if (!cs.length) return "#000000";
  const rgb = cs.map((c) => converter("lrgb")(c)!);
  const mean = (vs: number[]) => vs.reduce((a, b) => a + b, 0) / vs.length;
  if (mode === 2) {
    const ls = cs.map((c) => converter("oklch")(c)!);
    const x = mean(ls.map((c) => c.c * Math.cos(((c.h || 0) * Math.PI) / 180)));
    const y = mean(ls.map((c) => c.c * Math.sin(((c.h || 0) * Math.PI) / 180)));
    return formatHex({
      mode: "oklch",
      l: mean(ls.map((c) => c.l)),
      c: mean(ls.map((c) => c.c)),
      h: (Math.atan2(y, x) * 180) / Math.PI,
    })!;
  }
  const values = (["r", "g", "b"] as const).map((k) =>
    mode
      ? rgb.reduce((a, c) => a * c[k], 1) ** (1 / cs.length)
      : mean(rgb.map((c) => c[k])),
  );
  return formatHex({ mode: "lrgb", r: values[0], g: values[1], b: values[2] })!;
}
// The edited recording contains 1,046 complete cycles. Use its decoded
// duration so the sampler also stays in tune after device resampling.
export const sampleCycles = 1046;
let ctx: AudioContext,
  buf: Promise<AudioBuffer> | undefined,
  gain: GainNode,
  active: { envelope: GainNode; sources: AudioBufferSourceNode[] } | undefined,
  ticket = 0;

export async function play(
  freqs: number[],
  hold = false,
  phase = 0,
  amplitude = 1,
) {
  if (!freqs.length) return stop();
  const request = ++ticket;
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: "balanced" });
    gain = ctx.createGain();
    gain.gain.value = useStore.getState().volume;
    gain.connect(ctx.destination);
  }
  const ready = ctx.resume();
  buf ??= fetch(import.meta.env.BASE_URL + "tone.wav?v=2")
    .then((r) => {
      if (!r.ok) throw new Error("Sample unavailable");
      return r.arrayBuffer();
    })
    .then((b) => ctx.decodeAudioData(b));
  let sample: AudioBuffer;
  try {
    [sample] = await Promise.all([buf, ready]);
  } catch (error) {
    if (request === ticket) {
      buf = undefined;
      set({ sound: false });
      console.error("Could not start audio", error);
    }
    return;
  }
  if (request !== ticket) return;
  stop();
  const baseHz = sampleCycles / sample.duration;
  const start = ctx.currentTime + 0.012;
  const envelope = ctx.createGain();
  envelope.gain.value = 0;
  envelope.connect(gain);
  // Bound even phase-aligned clusters. The recording peaks below 0.20.
  const level =
    amplitude * Math.min(0.9 / Math.sqrt(freqs.length), 3 / freqs.length);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(level, start + 0.045);
  if (!hold) envelope.gain.setTargetAtTime(0, start + 1.15, 0.21);
  const sources = freqs.map((f, index) => {
    const src = ctx.createBufferSource();
    src.buffer = sample;
    src.playbackRate.value = f / baseHz;
    src.loop = true;
    src.connect(envelope);
    src.start(start, index ? phase / 360 / baseHz : 0);
    if (!hold) src.stop(start + 3);
    return src;
  });
  active = { envelope, sources };
}

export function stop() {
  ticket++;
  if (!active) return;
  const { envelope, sources } = active;
  active = undefined;
  const t = ctx.currentTime;
  const param = envelope.gain;
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
  else {
    const current = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(current, t);
  }
  param.linearRampToValueAtTime(0, t + 0.035);
  for (const source of sources) source.stop(t + 0.04);
}
useStore.subscribe((s, previous) => {
  if (gain && s.volume !== previous.volume)
    gain.gain.setTargetAtTime(s.volume, ctx.currentTime, 0.015);
  if (!s.sound && previous.sound) stop();
});

// Keep the inspector, sampler and animation on the same tuning.
export function pitchFrequency(
  n: number,
  root: number,
  tuning: boolean,
  layout: number,
) {
  return (
    (layout === 3 && harmonicNumber(n, root) * hz(root)) || hz(n, tuning, root)
  );
}
