import { createPortal } from "react-dom";
import React, { useState } from "react";
import { line } from "d3-shape";
import { arr, intervals, just, ratios, hz, useStore, set, play } from "./model";
import { Play } from "lucide-react";
export function Slider({
  name,
  v,
  min,
  max,
  step = 1,
  change,
  unit = "",
}: {
  name: string;
  v: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  change: (v: number) => void;
}) {
  return (
    <label className="slider">
      {name}
      <span>
        {v}
        {unit}
      </span>
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  );
}
export function Physics({
  compact,
  expand,
  target,
}: {
  compact: boolean;
  expand: React.ReactNode;
  target: HTMLElement | null;
}) {
  const { root, tuning, ns, sound } = useStore();
  const [freq, F] = useState(+hz(root).toFixed(2)),
    [a, A] = useState(80),
    [phase, P] = useState(0),
    [interval, I] = useState(
      Math.min(12, (ns[1] ?? root + 7) - root) < 0
        ? 7
        : Math.min(12, (ns[1] ?? root + 7) - root),
    ),
    [view, V] = useState(0),
    [delta, D] = useState(0),
    [h, H] = useState(3);
  const ratio = tuning ? just(interval) : 2 ** (interval / 12),
    b = freq * ratio + delta,
    p = (phase * Math.PI) / 180;
  const views = [
    "Interference",
    "Lissajous",
    "Standing wave",
    "Overtones",
    "Resonance",
  ];
  const data = arr(1201).map((i) => i / 1200);
  const response = (x: number) => 0.08 / Math.hypot(1 - x * x, 0.08 * x);
  function curve(k: number, t = 0) {
    return line<number>()
      .x((x) =>
        view === 1
          ? ((260 * a) / 100) * Math.sin(x * 24 * Math.PI + p + t)
          : x * 560 - 280,
      )
      .y((x) => {
        const u = x * freq * Math.PI * 0.032 + t,
          v = x * b * Math.PI * 0.032 + p + t;
        return (
          -a *
          (view === 1
            ? 2.6 * Math.sin((x * 24 * Math.PI * b) / freq)
            : view === 2
              ? 2.4 * Math.sin(x * h * Math.PI) * Math.cos(t + p)
              : view === 3
                ? (Math.sin(u * (k + 1) + p) * 2) / (k + 1)
                : view === 4
                  ? 3 * response(x * 2) - 1
                  : k === 0
                    ? Math.sin(u) + Math.sin(v)
                    : k === 1
                      ? Math.sin(u)
                      : Math.sin(v))
        );
      })(data)!;
  }
  const sliders = (
    <>
      {" "}
      <Slider
        name="Frequency"
        v={freq}
        min={40}
        max={Math.max(1000, freq)}
        step={0.01}
        change={F}
        unit=" Hz"
      />
      <Slider name="Amplitude" v={a} min={0} max={100} change={A} unit="%" />
      {view !== 4 && (
        <Slider name="Phase" v={phase} min={0} max={360} change={P} unit="°" />
      )}
      {view === 2 || view === 3 ? (
        <Slider name="Harmonic" v={h} min={1} max={10} change={H} />
      ) : (
        <Slider
          name="Detune B"
          v={delta}
          min={-15}
          max={15}
          step={0.1}
          change={D}
          unit=" Hz"
        />
      )}
    </>
  );
  const stats = (
    <>
      {" "}
      <select
        aria-label="Tuning"
        value={+tuning}
        onChange={(e) => set({ tuning: !!+e.target.value })}
      >
        <option value="0">Equal temperament</option>
        <option value="1">Just intonation</option>
      </select>
      <h2>
        {tuning ? ratios[interval] : "2"}
        {!tuning && <sup>{interval}/12</sup>}
      </h2>
      <dl>
        {[
          ["A", freq + " Hz"],
          ["B", b.toFixed(2) + " Hz"],
          ["B / A", (b / freq).toFixed(5)],
          ["Beat |B − A|", Math.abs(b - freq).toFixed(2) + " Hz"],
          ["λ at 343 m/s", (343 / freq).toFixed(3) + " m"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
  return (
    <>
      <aside>
        <div className="eyebrow">03 / Acoustic laboratory</div>
        <h2>
          Wave <i>forms.</i>
        </h2>
        <select
          aria-label="Wave model"
          value={view}
          onChange={(e) => V(+e.target.value)}
        >
          {views.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        {compact ? expand : sliders}
      </aside>
      <section className="physics">
        <svg viewBox="-310 -290 620 580" className="w-full">
          <defs>
            <pattern
              id="grid"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path d="M28 0H0V28" fill="none" stroke="#ffffff35" />
            </pattern>
            <linearGradient id="rain">
              <stop stopColor="#6c84ff" />
              <stop offset=".5" stopColor="#ee62ff" />
              <stop offset="1" stopColor="#ff9760" />
            </linearGradient>
          </defs>
          <rect x="-280" y="-252" width="560" height="504" fill="url(#grid)" />
          <path d="M-280 0H280 M0 -252V252" stroke="#ffffff55" />
          {arr([3, 1, 1, h, 1][view])
            .reverse()
            .map((k) => (
              <path
                key={k}
                d={curve(k)}
                fill="none"
                stroke={k ? (k % 2 ? "#56dfff" : "#ff784f") : "url(#rain)"}
                opacity={k ? 0.53 : 1}
                strokeWidth={k ? 1.3 : 2.2}
                style={{ filter: "drop-shadow(0 0 6px #c067ff70)" }}
              >
                {(view === 2 || view === 0 || view === 1) &&
                  !matchMedia("(prefers-reduced-motion: reduce)").matches && (
                    <animate
                      attributeName="d"
                      dur={view === 2 ? "3s" : "12s"}
                      repeatCount="indefinite"
                      values={arr(25)
                        .map((i) => curve(k, (i * Math.PI) / 12))
                        .join(";")}
                    />
                  )}
              </path>
            ))}
          {view === 4 && b <= 2 * freq && (
            <circle
              cx={280 * (b / freq - 1)}
              cy={-a * (3 * response(b / freq) - 1)}
              r="6"
              fill="#fff"
            />
          )}
        </svg>
        <p>
          {
            [
              "The two waves add point by point. Set unison and shift phase by 180° to see cancellation.",
              "A drives the horizontal axis, B the vertical. Simple ratios close the curve.",
              "Fixed ends form nodes. Each harmonic adds one loop, shown in slow motion.",
              "Harmonics are whole multiples of the fundamental. Amplitude here falls as 1/n.",
              "Response peaks near the natural frequency A. The dot marks the drive frequency B on a 0–2× axis.",
            ][view]
          }
        </p>
      </section>
      <aside>
        <div className="category">Frequency ratio</div>
        <select
          aria-label="Interval"
          value={interval}
          onChange={(e) => I(+e.target.value)}
        >
          {[
            "Unison",
            "Minor second",
            "Major second",
            "Minor third",
            "Major third",
            "Perfect fourth",
            "Tritone",
            "Perfect fifth",
            "Minor sixth",
            "Major sixth",
            "Minor seventh",
            "Major seventh",
            "Octave",
          ].map((k, i) => (
            <option key={i} value={i}>
              {k}
            </option>
          ))}
        </select>
        {compact ? null : stats}
        {target &&
          createPortal(
            <>
              {sliders}
              {stats}
            </>,
            target,
          )}
        <button
          className="primary"
          onClick={() => {
            set({ sound: true });
            play([freq, b], false, phase, a / 100);
          }}
        >
          <Play size={14} />
          Play pair
        </button>
      </aside>
    </>
  );
}
