import React, { useState } from "react";
import { shades, keyName } from "./model";
import { arr, pc, names, fifthStep, hz, play, set, useStore } from "./model";
import { RotateCw, Volume2 } from "lucide-react";
export const ratioColors =
  "ff5353 ff7c38 ffcf35 d7e943 49ee88 35efb8 1edbda 2bb9fa 4e80ff 765aff 9d52fb bb50f5 f048cd ff4599 ff4b79 ff555e"
    .split(" ")
    .map((c) => "#" + c);
export function ratioIndex(n: number, tonic: number) {
  return Math.round(16 * (2 ** (pc(n - tonic) / 12) - 1));
}
const point = (n: number, r: number) => [
  r * Math.sin((n * Math.PI) / 8),
  -r * Math.cos((n * Math.PI) / 8),
];
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
export function RatioWheel({
  index,
  focus,
}: {
  index: number;
  focus: (n: number) => void;
}) {
  const { ns, tonic } = useStore();
  const mask = [...new Set(ns.map((n) => ratioIndex(n, tonic)))].sort(
    (a, b) => a - b,
  );
  const f = 1 + index / 16,
    div = gcd(index + 16, 16),
    pitch = 12 * Math.log2(f),
    nearest = Math.round(pitch),
    cents = 100 * (pitch - nearest);
  const c = ratioColors[index];
  const [px, py] = point(index, 210);
  return (
    <div className="wheel ratio-wheel">
      <svg viewBox="-360 -360 720 720" className="diagram">
        <defs>
          {ratioColors.map((color, i) => (
            <radialGradient key={i} id={"glow" + i}>
              <stop stopColor={color} stopOpacity=".6" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </radialGradient>
          ))}
          <linearGradient id="mask-gradient">
            {ratioColors.map((col, i) => (
              <stop key={i} offset={i / 15} stopColor={col} />
            ))}
          </linearGradient>
        </defs>
        {[169, 210, 254, 291].map((r) => (
          <circle
            key={r}
            r={r}
            fill="none"
            stroke="#ffffff38"
            strokeDasharray={r === 169 ? "2 5" : "none"}
          />
        ))}
        {arr(160).map((i) => (
          <polyline
            key={i}
            points={[
              point(i / 10, 294),
              point(i / 10, i % 10 ? 299 : 307),
            ].join(" ")}
            stroke="#ffffff55"
          />
        ))}
        {mask.length > 1 && (
          <polygon
            points={mask.map((i) => point(i, 210)).join(" ")}
            fill="url(#mask-gradient)"
            fillOpacity=".10"
            stroke="url(#mask-gradient)"
            strokeWidth="2"
          />
        )}
        {ratioColors.map((col, i) => {
          const active = mask.includes(i);
          const [x, y] = point(i, 254),
            [tx, ty] = point(i, 326);
          return (
            <g
              key={i}
              role="button"
              aria-label={"Inspect " + (1 + i / 16) + "×"}
              tabIndex={0}
              aria-pressed={index === i}
              className="node"
              onClick={() => focus(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  focus(i);
                }
              }}
            >
              <circle
                cx={x}
                cy={y}
                r="110"
                fill={"url(#glow" + i + ")"}
                opacity={active || index === i ? 0.9 : 0.4}
                pointerEvents="none"
              />
              <path
                d={
                  "M" +
                  point(i - 0.42, 254) +
                  " A254 254 0 0 1 " +
                  point(i + 0.42, 254)
                }
                stroke={col}
                fill="none"
                opacity={active || index === i ? 1 : 0.5}
                strokeWidth={index === i ? 50 : active ? 34 : 19}
              />
              <circle cx={x} cy={y} r="39" fill="transparent" />
              <circle
                cx={point(i, 210)[0]}
                cy={point(i, 210)[1]}
                r={active ? 8 : 3}
                fill={col}
              />
              <text
                x={tx}
                y={ty}
                fill={i === index ? col : "#eee"}
                fontSize="16"
                textAnchor="middle"
                dy=".35em"
              >
                {i % 4 === 0 ? 1 + i / 16 + "×" : i + 16 + "/16"}
              </text>
            </g>
          );
        })}
        <circle cx={px} cy={py} r="14" stroke={c} fill="none" />
        <circle r="152" fill="#0c0d14" stroke="#ffffff25" />
        {[1, f].map((rate, i) => (
          <g
            key={i}
            className="orbit-marker"
            style={{ animationDuration: 6 / rate + "s" }}
          >
            <circle cy={-152 + i * 12} r="5" fill={i ? c : "#fff"} />
          </g>
        ))}
        <g textAnchor="middle" fill="white">
          <text y="-80" fontSize="14" letterSpacing="2">
            FREQUENCY RATIO
          </text>
          <text y="0" fill={c} fontFamily="Instrument Serif" fontSize="83">
            {(16 + index) / div}:{16 / div}
          </text>
          <text y="40" fontSize="22">
            {f}× · {names[pc(tonic + nearest)]}
          </text>
          <text y="79" fontSize="16">
            {cents > 0 ? "+" : ""}
            {cents.toFixed(2)} cents vs 12-TET
          </text>
        </g>
      </svg>
    </div>
  );
}
export function RatioListen({ index }: { index: number }) {
  const { tonic, oct } = useStore();
  const base = hz(12 * oct + tonic);
  return (
    <button
      className="layout"
      onClick={() => {
        set({ sound: true });
        play([base, base * (1 + index / 16)]);
      }}
    >
      <Volume2 />
      Hear ratio
    </button>
  );
}
export function PaletteStudy({ palette }: { palette: string[] }) {
  const [start, cycle] = useState(0);
  const color = (i: number) =>
    palette[(i + start) % palette.length] || "#454553";
  return (
    <button
      className="painting"
      title="Rotate background and accent colors"
      aria-label="Rotate palette roles"
      disabled={palette.length < 2}
      onClick={() => cycle(start + 1)}
    >
      <svg
        viewBox="0 0 300 106"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <rect width="300" height="106" fill={color(0)} />
        <path d="M0 0H300V106H0Z" fill="#090918" opacity=".42" />
        <circle cx="52" cy="1" r="89" fill={color(2)} opacity=".43" />
        <path
          d="M-20 96 Q105 14 335 95V110H-20Z"
          fill={color(1)}
          opacity=".6"
        />
        <path d="M0 64 Q130 147 300 50V110H0Z" fill={color(0)} />
        {[
          [56, 79, 24],
          [124, 51, 44],
          [214, 69, 32],
          [258, 12, 18],
        ].map(([x, y, r], i) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${x})`}>
            {arr(10).map((j) => (
              <ellipse
                key={j}
                ry={r * 0.55}
                rx={r * 0.18}
                cy={-r * 0.48}
                transform={"rotate(" + 36 * j + ")"}
                fill={color(1 + i + (j % 2))}
                opacity=".93"
              />
            ))}
            <circle r={r * 0.26} fill={color(i + 3)} />
            <circle r={r * 0.11} fill="#10101a" />
          </g>
        ))}
      </svg>
      <RotateCw />
    </button>
  );
}

export function FifthStudy() {
  const [step, go] = useState(2);
  const { ratio, cents } = fifthStep(step);
  const trail = arr(step + 1).map(fifthStep);
  return (
    <div className="fifths">
      <svg
        viewBox="-160 -160 320 320"
        role="img"
        aria-label="Equal-tempered fifths in white, pure fifths in gold"
      >
        {ratioColors.map((color, i) => {
          // Center each swatch on its ratio, wrapping the last boundary into red.
          const a = 16 * Math.log2(i ? 1 + (i - 0.5) / 16 : 31.5 / 32),
            b = 16 * Math.log2(1 + (i + 0.5) / 16);
          return (
            <path
              key={i}
              stroke={color}
              strokeWidth="13"
              fill="none"
              d={
                "M" +
                point(a + 0.022, 144) +
                " A144 144 0 0 1 " +
                point(b - 0.022, 144)
              }
            />
          );
        })}
        {(["tempered", "pure"] as const).map((key, i) => {
          const stroke = i ? "#ffcd66" : "#fff";
          const points = trail.map((t) => point(16 * t[key], i ? 113 : 129));
          const [cx, cy] = points[step];
          return (
            <g key={key} stroke={stroke} fill="none">
              <circle r={i ? 113 : 129} opacity=".25" />
              <polyline
                points={points.join(" ")}
                strokeWidth="1.2"
                opacity=".85"
              />
              <circle cx={cx} cy={cy} r="4" fill={stroke} />
            </g>
          );
        })}
        <circle r="23" fill="#101119" />
        <text textAnchor="middle" fill="white" fontSize="22" y="7">
          {step}
        </text>
      </svg>
      <label>
        Fifths · {step} / 12{" "}
        <input
          type="range"
          aria-label="Number of fifths"
          min="0"
          max="12"
          step="1"
          value={step}
          onChange={(e) => go(+e.target.value)}
        />
      </label>
      <div>
        Equal temperament · {(2 ** fifthStep(step).tempered).toFixed(5)}×
      </div>
      <div style={{ color: "#ffcd66" }}>
        Pure · {ratio.toFixed(5)}× · +{cents.toFixed(2)} cents
      </div>
      <p>
        {step === 12
          ? "The white star closes after seven octaves. Gold overshoots by the Pythagorean comma, a ratio of 531441 to 524288."
          : step === 2
            ? "From red, a pure fifth reaches blue. Multiply by 1.5 again and fold down one octave. The result is 2.25 ÷ 2 = 1.125×, in yellow."
            : "Drag to 12 to see the gap accumulate. Each white fifth is 700 cents. Each gold fifth is about 701.955 cents."}
      </p>
      <p>
        On this logarithmic wheel equal angles multiply frequency by equal
        factors. The color bands keep their frequency ratios, so their widths
        vary. The two paths use separate rings for clarity.
      </p>
    </div>
  );
}

export function ShadeWheel({
  levels,
  choose,
  mask,
  composite,
}: {
  levels: number[];
  choose: (i: number, j: number) => void;
  mask: boolean;
  composite: string;
}) {
  const { ns, tonic, scale } = useStore();
  const active = ns.map(pc);
  const pos = (n: number, r: number) => point((n * 4) / 3, r);
  return (
    <div className="wheel shade-wheel">
      <svg
        viewBox="-360 -360 720 720"
        className="diagram"
        aria-label="Pitch and lightness"
      >
        <defs>
          <radialGradient id="wash">
            <stop stopColor={composite} stopOpacity=".38" />
            <stop offset="1" stopColor={composite} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle r="355" fill="url(#wash)" />
        <circle
          r="298"
          stroke="#ffffff45"
          fill="none"
          strokeDasharray="1 6.8"
        />
        {shades.map((row, i) => {
          const on = active.includes(i);
          const [x, y] = pos(i, 323);
          const name = keyName(i, tonic, scale);
          return (
            <g key={i}>
              {row.map((color, j) => {
                const radius = 101 + j * 29;
                const picked = on && levels[i] === j;
                const a = pos(i - 0.486, radius),
                  b = pos(i + 0.486, radius);
                const [cx, cy] = pos(i, radius);
                return (
                  <g
                    key={j}
                    role="button"
                    tabIndex={0}
                    aria-pressed={picked}
                    aria-label={name + " shade " + (j + 1)}
                    className="swatch"
                    onClick={() => choose(i, j)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        choose(i, j);
                      }
                    }}
                  >
                    <title>
                      {name} · {color}
                    </title>
                    <path
                      className="band"
                      d={"M" + a + " A" + radius + " " + radius + " 0 0 1 " + b}
                      stroke={color}
                      strokeWidth="28"
                      fill="none"
                      opacity={on ? 1 : mask ? 0.065 : 0.82}
                      style={{ animationDelay: (6 - j) * 85 + i * 37 + "ms" }}
                    />
                    {picked && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="8"
                        fill="#10101a"
                        stroke="#fff"
                        strokeWidth="3"
                        pointerEvents="none"
                      />
                    )}
                  </g>
                );
              })}
              <text
                x={x}
                y={y}
                textAnchor="middle"
                dy=".35em"
                fill={on ? row[2] : "#aaaab6"}
                fontSize="22"
              >
                {name}
              </text>
            </g>
          );
        })}
        <circle r="78" stroke={composite} fill="#0d0e15" />
        <circle cy="-18" r="21" fill={composite} />
        <text textAnchor="middle" fill="white" y="31" fontSize="17">
          {composite}
        </text>
      </svg>
    </div>
  );
}
