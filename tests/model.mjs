import test from "node:test";
import assert from "node:assert/strict";
import {
  pattern,
  identify,
  hz,
  just,
  spelling,
  chords,
  scales,
  colors,
  mixColor,
  harmonicNumber,
  sampleCycles,
  pitchFrequency,
  fifthStep,
  shades,
} from "../src/model.ts";
test("Tuning and harmonic relationships", () => {
  assert.equal(hz(48).toFixed(2), "261.63");
  assert.equal(hz(57), 440);
  assert.equal(just(7), 1.5);
  assert.equal(just(-12), 0.5);
  assert.equal(harmonicNumber(67, 48), 3);
  assert.equal(hz(52, true, 48), hz(48) * 1.25);
});
test("Shapes, pitch spelling and inversions", () => {
  for (const shape of [
    ...Object.keys(chords),
    ...scales.map((s) => s + " scale"),
  ]) {
    const ns = pattern(shape).map((x) => x + 48);
    assert.equal(identify(ns, 48), shape);
  }
  assert.equal(identify([52, 55, 60], 48), "Major");
  assert.equal(spelling(51, 48, "Minor").label, "E♭4");
  assert.equal(spelling(62, 48, "Major 9").degree, "9");
});
test("Color mixing preserves single colors and does not depend on note order", () => {
  for (let i = 0; i < 3; i++) {
    const cs = colors.slice(0, 4);
    assert.equal(mixColor([cs[0]], i), cs[0]);
    assert.equal(mixColor(cs, i), mixColor(cs.reverse(), i));
  }
});
test("The visual and audible pitch source tracks octave, tuning and harmonics", () => {
  const c = pitchFrequency(48, 48, false, 0);
  assert.equal(pitchFrequency(60, 48, false, 0), 2 * c);
  assert.equal(pitchFrequency(52, 48, true, 1), (5 * c) / 4);
  assert.equal(pitchFrequency(67, 48, false, 3), 3 * c);
  assert.equal(pitchFrequency(52, 48, false, 3), hz(52));
});

test("Sampler has headroom and a continuous loop boundary", async () => {
  const { readFile } = await import("node:fs/promises");
  const wav = await readFile(new URL("../public/tone.wav", import.meta.url));
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  const rate = wav.readUInt32LE(24);
  const pcm = wav.subarray(wav.indexOf("data") + 8);
  let crossings = 0,
    previous = pcm.readInt16LE(pcm.length - 2),
    peak = 0,
    jump = 0;
  for (let i = 0; i < pcm.length; i += 2) {
    const value = pcm.readInt16LE(i);
    if (previous <= 0 && value > 0) crossings++;
    peak = Math.max(peak, Math.abs(value));
    jump = Math.max(jump, Math.abs(value - previous));
    previous = value;
  }
  assert.equal(crossings, sampleCycles);
  assert.ok(Math.abs((crossings * rate) / (pcm.length / 2) - hz(48)) < 0.1);
  assert.ok(peak / 32768 < 0.2);
  assert.ok(jump / 32768 < 0.008);
});

import {
  keyName,
  chordRoot,
  fittingRoots,
  keyPitches,
  pc,
  studyChords,
  initial,
  openingFrames,
  fifthShift,
} from "../src/model.ts";
test("Chord qualities choose roots inside the current key", () => {
  assert.deepEqual(fittingRoots("Minor", 0, "Major"), [2, 4, 9]);
  assert.equal(chordRoot("Minor", 0, "Major", 48), 2);
  assert.equal(chordRoot("Minor", 0, "Major", 52), 4);
  assert.equal(chordRoot("Diminished", 0, "Major", 48), 11);
  assert.equal(chordRoot("Dominant 13", 0, "Major", 48), 7);
  assert.equal(chordRoot("Augmented", 0, "Major", 48), null);
  assert.equal(keyName(3, 0, "Minor"), "E♭");
  assert.equal(keyName(10, 5, "Major"), "B♭");
  assert.equal(keyName(3, 3, "Lydian"), "E♭");
  assert.equal(keyName(5, 3, "Lydian"), "F");
});
test("All visual studies stay within their key and are recognized", () => {
  assert.equal(studyChords(0, "Major", 4)[0].type, "Major 9");
  for (const scale of scales)
    for (let tonic = 0; tonic < 12; tonic++) {
      const allowed = keyPitches(tonic, scale);
      const studies = studyChords(tonic, scale, 4);
      assert.ok(studies.length > 0);
      for (const study of studies) {
        assert.ok(study.ns.every((n) => allowed.includes(pc(n))));
        assert.equal(identify(study.ns, study.root), study.type);
      }
    }
});

test("Fifths fold into the octave and retain the Pythagorean comma", () => {
  assert.equal(fifthStep(2).ratio, 9 / 8);
  assert.equal(fifthStep(12).tempered, 0);
  assert.equal(fifthStep(12).ratio, 531441 / 524288);
  assert.equal(fifthStep(12).cents.toFixed(2), "23.46");
  for (let i = 0; i <= 12; i++)
    assert.ok(Math.abs(2 ** fifthStep(i).pure - fifthStep(i).ratio) < 1e-12);
});

test("Shade masks preserve the center colors and darken outward", () => {
  shades.forEach((row, i) => {
    assert.equal(row[3], colors[i]);
    const lightness = row.map((hex) =>
      [1, 3, 5].reduce((s, k) => s + parseInt(hex.slice(k, k + 2), 16), 0),
    );
    assert.ok(lightness.slice(1).every((v, i) => v < lightness[i]));
  });
});

test("The recording holds C3 and twelve fifths restore every voicing", () => {
  assert.equal(initial.mode, 1);
  assert.equal(initial.sound, true);
  for (const frame of openingFrames) {
    assert.equal(frame.ns[0], 36);
    assert.ok(
      frame.ns.every((n) => keyPitches(0, frame.scale).includes(pc(n))),
    );
    let { ns, root } = frame;
    for (let i = 0; i < 12; i++) {
      const next = fifthShift(ns, root);
      assert.equal(pc(next.root - root), 7);
      assert.deepEqual(
        next.ns.map((n) => n - next.root),
        ns.map((n) => n - root),
      );
      ({ ns, root } = next);
    }
    assert.deepEqual(ns, frame.ns);
  }
});

import { rotateShape, useStore, set, toggle } from "../src/model.ts";
test("Locked rotation preserves bass intervals, custom shades and the key offset", () => {
  const levels = Array.from({ length: 12 }, (_, i) => i % 7);
  const ns = [40, 43, 47, 48];
  set({ ...initial, locked: true, tonic: 5, root: 48, ns, levels });
  try {
    const keys = new Set();
    for (let i = 0; i < 12; i++) {
      const s = useStore.getState();
      keys.add(s.tonic);
      assert.equal(pc(s.tonic - s.root), 5);
      assert.deepEqual(
        s.ns.map((n) => n - s.root),
        [-8, -5, -1, 0],
      );
      assert.deepEqual(
        s.ns.map((n) => s.levels[pc(n)]),
        ns.map((n) => levels[pc(n)]),
      );
      rotateShape(7);
    }
    assert.equal(keys.size, 12);
    assert.deepEqual(useStore.getState().levels, levels);
    assert.deepEqual(useStore.getState().ns, ns);
    toggle(50);
    assert.equal(pc(useStore.getState().root), 2);
    assert.equal(useStore.getState().ns.length, 4);
  } finally {
    set(initial);
  }
});
