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
let ctx: AudioContext,
  buf: Promise<AudioBuffer>,
  gain: GainNode,
  voices: { v: GainNode; src: AudioBufferSourceNode }[] = [],
  ticket = 0;
export async function play(
  freqs: number[],
  hold = false,
  phase = 0,
  amplitude = 1,
) {
  const request = ++ticket;
  if (!ctx) {
    ctx = new AudioContext();
    gain = ctx.createGain();
    gain.connect(ctx.destination);
    buf = fetch(import.meta.env.BASE_URL + "tone.wav")
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b));
  }
  ctx.resume();
  const sample = await buf;
  if (request !== ticket) return;
  stop();
  gain.gain.value = useStore.getState().volume;
  freqs.forEach((f, index) => {
    const src = ctx.createBufferSource(),
      v = ctx.createGain(),
      t = ctx.currentTime;
    src.buffer = sample;
    src.playbackRate.value = f / 261.625565;
    src.loop = true;
    src.loopStart = 1;
    src.loopEnd = 1 + 1046 / 261.625565;
    src.connect(v).connect(gain);
    v.gain.value = 0;
    v.gain.linearRampToValueAtTime(
      (0.76 * amplitude) / Math.sqrt(freqs.length),
      t + 0.1,
    );
    src.start(t, 0.9 + (index ? phase / 360 / 261.625565 : 0));
    voices.push({ v, src });
    if (!hold) {
      v.gain.setTargetAtTime(0, t + 1.15, 0.25);
      src.stop(t + 3);
    }
  });
}
export function stop() {
  ticket++;
  voices.forEach(({ v, src }) => {
    if (v.gain.cancelAndHoldAtTime) v.gain.cancelAndHoldAtTime(ctx.currentTime);
    else v.gain.cancelScheduledValues(ctx.currentTime);
    v.gain.setTargetAtTime(0, ctx.currentTime, 0.055);
    try {
      src.stop(ctx.currentTime + 0.32);
    } catch {}
  });
  voices = [];
}
useStore.subscribe((s) => {
  if (gain) gain.gain.value = s.volume;
  if (!s.sound) stop();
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
