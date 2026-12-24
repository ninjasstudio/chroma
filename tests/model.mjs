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
