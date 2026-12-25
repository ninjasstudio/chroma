import { SamplePlayer } from "./player.ts";
export { sampleCycles } from "./recording.ts";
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
const patterns = new Map<string, number[]>();
export function pattern(type: string) {
  let offsets = patterns.get(type);
  if (!offsets) {
    offsets = notation(type).map(
      (i) => Note.midi(Note.transpose("C4", i))! - 60,
    );
    patterns.set(type, offsets);
  }
  return offsets;
}
// Pick the enharmonic tonic with the fewest accidentals across this scale.
// For example, E-flat Lydian avoids the double sharps in D-sharp Lydian.
const keySpellings = new Map<string, string[]>();
export function keyName(n: number, tonic: number, scale: string) {
  if (scale === "Chromatic") return names[pc(n)];
  const key = pc(tonic) + " " + scale;
  let labels = keySpellings.get(key);
  if (!labels) {
    const sharp = names[pc(tonic)];
    const spell = (base: string) =>
      notation(scale + " scale").map((interval) =>
        Note.transpose(base.replace("♯", "#").replace("♭", "b"), interval)
          .replaceAll("#", "♯")
          .replaceAll("b", "♭"),
      );
    let chosen = spell(sharp);
    if (sharp.includes("♯")) {
      const alt = spell(flats[pc(tonic)]);
      const cost = (list: string[]) =>
        list.reduce((sum, name) => sum + name.length - 1, 0);
      if (cost(alt) < cost(chosen)) chosen = alt;
    }
    labels = [...names];
    pattern(scale + " scale").forEach(
      (offset, i) => (labels![pc(tonic + offset)] = chosen[i]),
    );
    keySpellings.set(key, labels);
  }
  return labels[pc(n)];
}
export function spelling(
  n: number,
  root: number,
  type: string,
  rootName = names[pc(root)],
) {
  const tone = notation(type).find(
    (v) => pc(Note.midi(Note.transpose("C4", v))! - 60) === pc(n - root),
  );
  const name = tone
    ? Note.transpose(rootName.replaceAll("♯", "#").replaceAll("♭", "b"), tone)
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
// The key remains independent of the active chord root. Test every chord
// tone, including compound intervals, against the selected scale.
export function keyPitches(tonic: number, scale: string) {
  return pattern(scale + " scale").map((i) => pc(tonic + i));
}

export function fittingRoots(type: string, tonic: number, scale: string) {
  const pitches = keyPitches(tonic, scale);
  const offsets = pattern(type);
  return pitches.filter(
    (r) => offsets.length && offsets.every((i) => pitches.includes(pc(r + i))),
  );
}

export function chordRoot(
  type: string,
  tonic: number,
  scale: string,
  current: number,
) {
  const choices = fittingRoots(type, tonic, scale);
  return choices.includes(pc(current)) ? pc(current) : (choices[0] ?? null);
}

export function studyChords(tonic: number, scale: string, oct: number) {
  const preference = [
    "Dominant 13",
    "Major 9",
    "Minor 9",
    "Half-diminished",
    "Major 7",
    "Minor 7",
    "Dominant 7",
    "Diminished 7",
    "Major 6",
    "Minor 6",
    "Major",
    "Minor",
    "Diminished",
    "Augmented",
    "Suspended 2",
    "Suspended 4",
  ];
  const options = preference.map((type) => ({
    type,
    roots: fittingRoots(type, tonic, scale),
  }));
  return keyPitches(tonic, scale)
    .slice(0, 7)
    .flatMap((pitch, i) => {
      const valid = options.filter((o) => o.roots.includes(pitch));
      if (!valid.length) return [];
      const type = valid[0].type;
      const offsets = pattern(type);
      const root =
        oct * 12 + pitch - (pitch + Math.max(...offsets) > 24 ? 12 : 0);
      return [
        {
          root,
          type,
          title: keyName(pitch, tonic, scale) + " " + type,
          ns: offsets.map((n) => n + root),
          degree: i + 1,
        },
      ];
    });
}

// Visual transcription of public/pedal.mp3, one frame per recorded change.
// Each frame includes the recorded C3 pedal and its actual octave doublings.
export const openingFrames = [
  { root: 36, scale: "Minor", ns: [36, 51, 55, 60] },
  { root: 50, scale: "Lydian", ns: [36, 50, 54, 57] },
  { root: 53, scale: "Dorian", ns: [36, 48, 53, 57] },
  { root: 36, scale: "Major", ns: [36, 48, 52, 55] },
];
export function fifthShift(notes: number[], root: number, steps = 7) {
  const bass = notes[0] ?? root;
  const delta = pc(bass + steps) - pc(bass);
  return { ns: notes.map((n) => n + delta), root: root + delta };
}
export const initial = {
  locked: false,
  levels: Array<number>(12).fill(3),
  tonic: 0,
  fit: true,
  ...openingFrames[0],
  oct: 4,
  layout: 0,
  rotation: 0,
  mode: 1,
  sound: true,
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
// Fold the bass into its original octave as a unit with every other voice.
// Keeping the same delta for all voices preserves inversions and doublings.
export function rotateShape(steps: number) {
  const { ns, root, tonic, levels } = useStore.getState();
  if (!ns.length) return;
  set({
    ...fifthShift(ns, root, steps),
    tonic: pc(tonic + steps),
    levels: levels.map((_, i) => levels[pc(i - steps)]),
  });
}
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
  set({
    locked: false,
    ns: sorted,
    root: root ?? useStore.getState().oct * 12,
  });
}
export function toggle(n: number) {
  const { ns, root, sustain, locked } = useStore.getState();
  if (locked) return rotateShape(n - root);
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
const player = new SamplePlayer((error) => {
  set({ sound: false });
  console.error("Could not start audio", error);
});
export function play(freqs: number[], hold = false, phase = 0, amplitude = 1) {
  const { sound, volume } = useStore.getState();
  if (!sound) return;
  player.setVolume(volume);
  player.play({ freqs, hold, phase, amplitude });
}
export function stop() {
  player.stop();
}
useStore.subscribe((s, previous) => {
  if (!s.sound && previous.sound) player.dispose();
  if (s.volume !== previous.volume) player.setVolume(s.volume);
});
if (typeof window !== "undefined")
  window.addEventListener("pagehide", () => set({ sound: false }));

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

// Fold each fifth into one octave, retaining the pure tuning's accumulated error.
export function fifthStep(step: number) {
  const tempered = ((7 * step) % 12) / 12;
  const drift = step * (Math.log2(1.5) - 7 / 12);
  const pure = (tempered + drift) % 1;
  return {
    tempered,
    pure,
    ratio: 1.5 ** step / 2 ** Math.floor(step * Math.log2(1.5)),
    cents: 1200 * drift,
  };
}

// Preserve the original pitch swatch at the middle ring. Taper chroma
// toward white and black to keep the lighter and darker bands in gamut.
export const shades = colors.map((color) => {
  const { l, c, h } = converter("oklch")(color)!;
  return [0.74, 0.5, 0.25, 0, -0.22, -0.43, -0.64].map((t) =>
    formatHex({
      mode: "oklch",
      h,
      c: c * (1 - Math.abs(t)),
      l: t > 0 ? l + (1 - l) * t : l * (1 + t),
    })!,
  );
});
