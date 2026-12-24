import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { motion, MotionConfig } from "motion/react";
import {
  AudioLines,
  Info,
  Maximize,
  Minimize,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Copy,
  Check,
  RotateCcw,
  SlidersHorizontal,
  Orbit,
  X,
  Plus,
  Minus,
  Download,
  Pause,
  Volume2,
} from "lucide-react";
import { Wheel } from "./Art";
import { Physics, Slider } from "./Physics";
import {
  arr,
  names,
  colors,
  pc,
  hz,
  label,
  useStore,
  set,
  select,
  toggle,
  mixColor,
  pattern,
  identify,
  layouts,
  modes,
  chords,
  scales,
  intervals,
  degrees,
  initial,
  play,
  stop,
  spelling,
  harmonicNumber,
} from "./model";
import "@fontsource-variable/geist";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";

function Logo() {
  return (
    <svg
      width="37"
      height="37"
      viewBox="-20 -20 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
    >
      {arr(32).map((i) => (
        <path key={i} d="M0 -7L3 -19" transform={"rotate(" + i * 11.25 + ")"} />
      ))}
    </svg>
  );
}
function Switch({
  on,
  change,
  name,
}: {
  on: boolean;
  change: () => void;
  name: string;
}) {
  return (
    <button
      role="switch"
      aria-label={name}
      aria-checked={on}
      onClick={change}
      className={"switch " + (on ? "on" : "")}
    >
      <span />
    </button>
  );
}
function Step({
  v,
  change,
  name,
  min = -Infinity,
  max = Infinity,
}: {
  v: number;
  change: (v: number) => void;
  name: string;
  min?: number;
  max?: number;
}) {
  return (
    <div className="step">
      <button
        aria-label={"Decrease " + name}
        disabled={v <= min}
        onClick={() => change(v - 1)}
      >
        <Minus />
      </button>
      {v}
      <button
        disabled={v >= max}
        aria-label={"Increase " + name}
        onClick={() => change(v + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
function musicalData() {
  const { ns, root, tuning, layout } = useStore.getState();
  const type = identify(ns, root);
  const title = ns.length
    ? type.includes("/") ||
      (!Object.keys(chords).includes(type) &&
        !type.includes("scale") &&
        type.length > 3 &&
        !["Note", "Cluster", "Interval"].includes(type))
      ? type
      : names[pc(root)] + " " + type
    : "Select notes";
  return {
    title,
    type,
    freqs: ns.map(
      (n) =>
        (layout === 3 && harmonicNumber(n, root) * hz(root)) ||
        hz(n, tuning, root),
    ),
    cs: ns.map((n) => colors[pc(n)]),
  };
}
function SpectrumPlot({ freqs }: { freqs: number[] }) {
  return (
    <svg
      viewBox="0 0 220 68"
      className="plot w-full"
      aria-label="Spectrum of selected fundamentals"
    >
      <defs>
        <linearGradient id="spectrum">
          {colors.map((c, i) => (
            <stop offset={i / 11} key={c} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      {arr(77).map((i) => {
        let f = (Math.min(...freqs) || 1) * 2 ** ((i - 19) / 56);
        const h = Math.max(
          0,
          ...freqs.map(
            (v, j) =>
              Math.exp(-(Math.log2(v / f) ** 2) * 500) *
              Math.max(22, 51 - j * 4),
          ),
        );
        return (
          <rect
            key={i}
            x={i * 2.88}
            y={59 - h - 2 - Math.sin(i * 14) ** 2 * 4}
            width="1.85"
            height={h + 2 + Math.sin(i * 14) ** 2 * 4}
            rx=".8"
            fill={colors[Math.floor((i / 77) * 12)]}
            opacity={0.58 + h / 130}
          />
        );
      })}
      <path d="M0 64H220" stroke="#ffffff33" />
    </svg>
  );
}
function Keyboard({ octave }: { octave: (v: number) => void }) {
  const { ns, oct, sustain } = useStore();
  const whites = arr(22).map(
    (i) => 12 * (oct - 1 + Math.floor(i / 7)) + [0, 2, 4, 5, 7, 9, 11][i % 7],
  );
  function key(n: number, black = false) {
    const on = ns.includes(n);
    return (
      <button
        aria-label={"Piano " + label(n)}
        aria-pressed={on}
        key={n}
        className={(black ? "black" : "white") + (on ? " selected" : "")}
        style={{ "--color": colors[pc(n)] } as React.CSSProperties}
        onClick={() => toggle(n)}
      >
        {(on || !pc(n)) && <span>{label(n)}</span>}
        {on && <b />}
      </button>
    );
  }
  return (
    <footer>
      <div className="oct">
        <div className="category">Octave</div>
        <Step name="octave" v={oct} min={2} max={6} change={octave} />
      </div>
      <div className="keys">
        {whites.map((n, i) => (
          <div className="key" key={n}>
            {key(n)}
            {whites[i + 1] === n + 2 && key(n + 1, true)}
          </div>
        ))}
      </div>
      <div className="playback">
        <button
          className="primary"
          disabled={!ns.length}
          onClick={() => {
            set({ sound: true });
            play(musicalData().freqs);
          }}
        >
          <Play size={14} fill="currentColor" />
          Play chord
        </button>
        <div className="flex items-center justify-between">
          <span>Sustain</span>
          <Switch
            name="Sustain"
            on={sustain}
            change={() => set({ sustain: !sustain })}
          />
        </div>
      </div>
    </footer>
  );
}

function App() {
  const s = useStore(),
    { mode, ns, root, oct, tuning, sound, volume, mix, layout } = s;
  const { title, type, freqs, cs } = musicalData(),
    composite = mixColor(cs, mix).toUpperCase();
  const spelled = ns.map((n) => spelling(n, root, type));
  const [panel, show] = useState(""),
    [full, Full] = useState(false),
    [copied, Copying] = useState(false),
    [midi, Midi] = useState("Connect MIDI"),
    [seq, Seq] = useState<{ ns: number[]; root: number; title: string }[]>([]),
    [running, Run] = useState(false),
    [tab, Tab] = useState(0);
  const input = useRef<MIDIAccess | null>(null);
  const close = () => show("");
  function octave(v: number) {
    const shift = (v - oct) * 12;
    set({ oct: v, ns: ns.map((n) => n + shift), root: root + shift });
  }
  function choose(t: string, r = root) {
    select(
      pattern(t).map((i) => i + r),
      r,
    );
    close();
  }
  function move(v: number) {
    if (root + v >= 12 && root + v <= 83) {
      select(
        ns.map((n) => n + v),
        root + v,
      );
      set({ oct: Math.floor((root + v) / 12) });
    }
  }
  function changeMode(i: number) {
    close();
    set({ mode: i });
    Run(false);
  }
  function toggleSound() {
    if (sound) {
      Run(false);
      set({ sound: false });
    } else {
      set({ sound: true });
      play(freqs, mode === 4);
    }
  }
  useEffect(() => {
    if (!sound) return;
    play(freqs, mode === 4);
    return () => stop();
  }, [ns, tuning, mode === 4, layout === 3]);
  useEffect(() => {
    if (!running || !seq.length) return;
    let i = 0;
    function step() {
      const item = seq[i++ % seq.length];
      set({
        ns: [...item.ns],
        root: item.root,
        oct: Math.floor(item.root / 12),
      });
    }
    step();
    const id = setInterval(step, 1800);
    return () => clearInterval(id);
  }, [running, seq]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (panel && e.key === "Tab") {
        const items = Array.from(
          document.querySelectorAll<HTMLElement>(
            ".modal button:not(:disabled),.modal select,.modal input",
          ),
        );
        const out = e.shiftKey ? items[0] : items.at(-1);
        if (document.activeElement === out) {
          e.preventDefault();
          (e.shiftKey ? items.at(-1) : items[0])?.focus();
        }
        return;
      }
      if (e.key === "Escape") {
        if (panel) close();
        else if (mode === 4) changeMode(0);
        return;
      }
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        panel ||
        ["SELECT", "INPUT"].includes((e.target as HTMLElement).tagName)
      )
        return;
      const i = "awsedftgyhujk".indexOf(e.key.toLowerCase());
      if (i >= 0) toggle(oct * 12 + i);
    };
    const screen = () => Full(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", screen);
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
      document.removeEventListener("fullscreenchange", screen);
    };
  }, [panel, oct, mode]);
  async function connect() {
    try {
      if (input.current) {
        input.current.inputs.forEach((i) => (i.onmidimessage = null));
        input.current = null;
        Midi("Connect MIDI");
        return;
      }
      const access = await navigator.requestMIDIAccess();
      if (!access.inputs.size) {
        Midi("No inputs · Retry");
        return;
      }
      input.current = access;
      access.inputs.forEach(
        (i) =>
          (i.onmidimessage = (e) => {
            const [a, n, v] = e.data!;
            if ((a & 240) === 144 && v && n >= 12) {
              set({ oct: Math.floor(n / 12) - 1 });
              toggle(n - 12);
            }
          }),
      );
      Midi("Disconnect MIDI");
    } catch {
      Midi("MIDI unavailable · Retry");
    }
  }
  function exportPalette() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              title,
              notes: ns.map((n, i) => ({
                note: label(n),
                color: cs[i],
                hz: freqs[i],
              })),
              composite,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "CHROMA-palette.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const tuningSelect =
    layout === 3 ? (
      <div className="mt-3 text-sm">Harmonics of {label(root)}</div>
    ) : (
      <select
        aria-label="Tuning system"
        value={+tuning}
        onChange={(e) => set({ tuning: !!+e.target.value })}
      >
        <option value={0}>Equal temperament</option>
        <option value={1}>Just intonation</option>
      </select>
    );
  const chordButton = (
    <button
      className="chord"
      aria-label="Edit chord"
      onClick={() => show("Chord studio")}
    >
      {title}
      <ChevronDown size={19} />
    </button>
  );
  const chips = (
    <div className="chips">
      {ns.map((n, i) => (
        <button
          key={n}
          title={"Remove " + label(n)}
          style={{ color: cs[i] }}
          onClick={() => toggle(n)}
        >
          {spelled[i].name}
        </button>
      ))}
    </div>
  );
  const blend = (
    <>
      <div className="category flex items-center justify-between">
        Composite color
        <button
          aria-label="Copy composite color"
          onClick={async () => {
            await navigator.clipboard.writeText(composite);
            Copying(true);
            setTimeout(() => Copying(false), 1500);
          }}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </button>
      </div>
      <div className="blend">
        <div style={{ background: composite }} />
        {composite}
      </div>
    </>
  );
  const studioList = (
    <div className="choices">
      {(tab ? scales.map((s) => s + " scale") : Object.keys(chords)).map(
        (t) => (
          <button
            className={type === t ? "chosen" : ""}
            key={t}
            onClick={() => choose(t)}
          >
            {t.replace(" scale", "")}
          </button>
        ),
      )}
    </div>
  );
  const tabs = (
    <div className="tabs">
      {["Chords", "Scales"].map((v, i) => (
        <button
          key={v}
          className={tab === i ? "active" : ""}
          onClick={() => Tab(i)}
        >
          {v}
        </button>
      ))}
    </div>
  );
  const rootSelect = (
    <select
      aria-label="Select root"
      value={pc(root)}
      onChange={(e) => {
        const r = 12 * oct + Number(e.target.value);
        select(ns.length ? ns.map((n) => n + r - root) : [r], r);
      }}
    >
      {names.map((v, i) => (
        <option key={v} value={i}>
          {v}
        </option>
      ))}
    </select>
  );
  const left = (
    <aside className="left">
      <div className="eyebrow">
        {
          [
            "01 / Harmonic explorer",
            "02 / Color laboratory",
            "",
            "04 / Harmonic atlas",
          ][mode]
        }
      </div>
      {mode === 0 ? (
        <>
          <h1>
            The color <br />
            of <i>sound.</i>
          </h1>
          <p>
            Explore the invisible relationships
            <br className="wide" /> between frequency, color and form.
          </p>
        </>
      ) : mode === 1 ? (
        <>
          <h2>
            Color <i>study.</i>
          </h2>
          <p>Each semitone moves one step around a twelve-color palette.</p>
        </>
      ) : (
        <>
          <h2>
            Harmonic <i>atlas.</i>
          </h2>
          {rootSelect}
          {tabs}
          {studioList}
        </>
      )}
      {mode !== 3 && (
        <>
          <hr />
          {chordButton}
          {chips}
        </>
      )}
      {mode === 0 && (
        <>
          <dl>
            {[
              ["Root", ns.length ? label(root) : "—"],
              ["Frequency", ns.length ? hz(root).toFixed(2) + " Hz" : "—"],
              ["Structure", spelled.map((v) => v.degree).join(" · ") || "—"],
              [
                "Intervals",
                ns
                  .slice(1)
                  .map((n, i) => intervals[n - ns[i]] || n - ns[i] + " st")
                  .join(" + ") || "—",
              ],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {mode === 1 && (
        <>
          <div className="category">Color relationships</div>
          <div className="choices">
            {Object.entries({
              Complement: [0, 6],
              Analogous: [0, 1, 2],
              Triadic: [0, 4, 8],
              Tetradic: [0, 3, 6, 9],
            }).map(([k, v]) => (
              <button key={k} onClick={() => select(v.map((n) => n + root))}>
                {k}
              </button>
            ))}
          </div>
        </>
      )}
    </aside>
  );
  const right = (
    <aside className="right">
      {mode === 3 && (
        <>
          {chordButton}
          {chips}
          <p>
            {ns.length} tones · {spelled.map((v) => v.degree).join(" · ")}
          </p>
          <hr />
        </>
      )}
      <div className="category flex items-center justify-between">
        Selected notes
        <button
          className="clear"
          onClick={() => select([])}
          disabled={!ns.length}
        >
          Clear
        </button>
      </div>
      <div className="notes">
        {ns.map((n, i) => (
          <button
            key={n}
            title={"Remove " + label(n)}
            onClick={() => toggle(n)}
          >
            <b style={{ background: cs[i], color: cs[i] }} />
            {spelled[i].label}
            <span>
              {mode === 1 ? cs[i].toUpperCase() : freqs[i].toFixed(2) + " Hz"}
            </span>
          </button>
        ))}
        {!ns.length && <p>Choose a note on the wheel.</p>}
      </div>
      <hr />
      {mode === 1 && (
        <select
          aria-label="Mixing method"
          value={mix}
          onChange={(e) => set({ mix: +e.target.value })}
        >
          <option value="0">Additive RGB</option>
          <option value="1">Pigment mix</option>
          <option value="2">Perceptual OKLCH</option>
        </select>
      )}
      {blend}
      {mode === 1 ? (
        <>
          <div
            className="gradient"
            style={{
              background:
                cs.length > 1
                  ? "linear-gradient(90deg in oklch," + cs.join(",") + ")"
                  : cs[0],
            }}
          />
          <p>
            Contrast on black ·{" "}
            {(
              1 +
              20 *
                [1, 3, 5].reduce(
                  (a, k, i) =>
                    a +
                    [0.2126, 0.7152, 0.0722][i] *
                      ((parseInt(composite.slice(k, k + 2), 16) / 255 + 0.055) /
                        1.055) **
                        2.4,
                  0,
                )
            ).toFixed(2)}{" "}
            : 1
          </p>
          <button className="primary" onClick={exportPalette}>
            <Download size={16} />
            Export palette
          </button>
        </>
      ) : (
        <>
          <hr />
          <div className="category">Frequency spectrum</div>
          <SpectrumPlot freqs={freqs} />
          <hr />
          <div className="category">Tuning system</div>
          {tuningSelect}
        </>
      )}
    </aside>
  );
  return (
    <div className={"app m" + mode}>
      <div
        className="ambient"
        style={{
          background:
            "radial-gradient(ellipse at 50% 46%," +
            composite +
            "15,transparent 62%)",
        }}
      />
      <header>
        <button
          className="logo"
          onClick={() => {
            set(initial);
            Run(false);
          }}
        >
          <Logo />
          CHROMA<sup>®</sup>
        </button>
        <nav>
          {modes.map((m, i) => (
            <button
              key={m}
              aria-current={mode === i}
              onClick={() => changeMode(i)}
            >
              {m}
            </button>
          ))}
        </nav>
        <div className="tools">
          {running && (
            <button
              className="sequence-stop"
              onClick={() => {
                Run(false);
                stop();
              }}
            >
              <Pause />
              Stop
            </button>
          )}
          <button
            aria-label="Audio settings"
            title="Audio settings"
            onClick={() => show("Audio settings")}
          >
            <AudioLines size={18} />
            <span>Sound</span>
          </button>
          <Switch on={sound} name="Sound" change={toggleSound} />
          <i />
          <button
            title="Info"
            aria-label="Info"
            onClick={() => show("About CHROMA")}
          >
            <Info />
          </button>
          <button
            title="Fullscreen"
            aria-label="Fullscreen"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement
                    .requestFullscreen()
                    .catch(() => changeMode(4))
            }
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </header>
      <motion.main
        key={mode}
        initial={{ opacity: 0.3 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.42 }}
      >
        {mode === 2 ? (
          <Physics />
        ) : (
          <>
            {mode !== 4 && left}
            <section className="scene">
              <Wheel />
              {mode !== 4 && (
                <div className="controls">
                  <button
                    aria-label="Reset view"
                    title="Reset view"
                    onClick={() =>
                      set({
                        rotation: 0,
                        layout: 0,
                        glow: 1,
                        particles: true,
                        waves: true,
                      })
                    }
                  >
                    <RotateCcw />
                  </button>
                  <button className="layout" onClick={() => show("Geometry")}>
                    <Orbit />
                    {layouts[layout]}
                    <ChevronDown size={15} />
                  </button>
                  <button
                    aria-label="Visualization settings"
                    title="Visualization settings"
                    onClick={() => show("Visualization")}
                  >
                    <SlidersHorizontal />
                  </button>
                </div>
              )}
            </section>
            {mode !== 4 && right}
          </>
        )}
      </motion.main>
      {mode !== 4 ? (
        <Keyboard octave={octave} />
      ) : (
        <div className="exit">
          <button onClick={toggleSound}>
            <Volume2 />
            {sound ? "Mute" : "Sound"}
          </button>
          <button onClick={() => changeMode(0)}>
            <X />
            Exit ambient
          </button>
        </div>
      )}
      {panel && (
        <div className="overlay" onClick={close}>
          <motion.div
            role="dialog"
            aria-label={panel}
            aria-modal="true"
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3>{panel}</h3>
              <button autoFocus aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {panel === "Geometry" &&
              layouts.map((l, i) => (
                <button
                  className="row"
                  key={i}
                  onClick={() => {
                    set({ layout: i, rotation: 0 });
                    close();
                  }}
                >
                  {l}
                  {layout === i && <Check />}
                </button>
              ))}
            {panel === "Visualization" && (
              <>
                <Slider
                  name="Illumination"
                  v={Math.round(s.glow * 100)}
                  min={0}
                  max={100}
                  change={(v) => set({ glow: v / 100 })}
                  unit="%"
                />
                {(["waves", "particles"] as const).map((k) => (
                  <div className="row capitalize" key={k}>
                    {k}
                    <Switch
                      name={k}
                      on={s[k]}
                      change={() => set({ [k]: !s[k] })}
                    />
                  </div>
                ))}
                <button className="row" onClick={() => show("Chord studio")}>
                  Chord studio & progression
                  <ChevronRight />
                </button>
              </>
            )}
            {panel === "Audio settings" && (
              <>
                <div className="row">
                  Sound
                  <Switch name="Enable audio" on={sound} change={toggleSound} />
                </div>
                <Slider
                  name="Volume"
                  v={Math.round(volume * 100)}
                  min={0}
                  max={100}
                  change={(v) => set({ volume: v / 100 })}
                  unit="%"
                />
                {tuningSelect}
                <button className="row" onClick={connect}>
                  {midi}
                  <AudioLines />
                </button>
              </>
            )}
            {panel === "About CHROMA" && (
              <>
                <h2>
                  The geometry <i>of sound.</i>
                </h2>
                <p>
                  Select notes with the wheel, piano or A W S E D F T G Y H U J
                  K. Sustain keeps your selections. Drag a node onto another
                  pitch to replace it, or drag empty space to rotate.
                </p>
                <p>
                  Open the chord name to explore inversions, extensions and
                  progressions. Select Sound for volume and MIDI. Ambient
                  sustains the selected frequencies when sound is on.
                </p>
                <p>
                  Pitch colors are a creative convention. Starting at coral C,
                  each semitone advances 30° through a curated spectrum. Octaves
                  share a hue. RGB uses an equal-power average of linear light.
                  Pigment mode uses geometric mean reflectance. OKLCH blends
                  lightness and chroma with a circular hue mean. The spectrum
                  uses a logarithmic frequency axis and illustrative peak
                  heights.
                </p>
                <p>
                  Equal temperament uses A4 = 440 Hz. Just tuning uses simple
                  ratios relative to the root.
                </p>
                <p>
                  The harmonic series marks multiples of the root, with exact
                  integer frequencies shown on the nearest piano keys. Tonnetz
                  rows move by fifths, with major thirds rising diagonally.
                </p>
              </>
            )}
            {panel === "Chord studio" && (
              <>
                <div className="row">Root{rootSelect}</div>
                {tabs}
                {studioList}
                <div className="row">
                  Transpose
                  <Step name="transposition" v={0} change={move} />
                </div>
                <div className="row">
                  Inversion
                  <button
                    aria-label="Previous inversion"
                    disabled={ns.length < 2 || ns[0] < 24}
                    onClick={() =>
                      select(
                        [
                          ns.at(-1)! -
                            12 * Math.ceil((ns.at(-1)! - ns[0] + 1) / 12),
                          ...ns.slice(0, -1),
                        ],
                        root,
                      )
                    }
                  >
                    <ChevronLeft />
                  </button>
                  {ns.length ? label(ns[0]) + " bass" : "—"}
                  <button
                    aria-label="Next inversion"
                    disabled={ns.length < 2 || ns.at(-1)! >= 94}
                    onClick={() =>
                      select(
                        [
                          ...ns.slice(1),
                          ns[0] + 12 * Math.ceil((ns.at(-1)! - ns[0] + 1) / 12),
                        ],
                        root,
                      )
                    }
                  >
                    <ChevronRight />
                  </button>
                </div>
                <div className="row">
                  Progression
                  <button
                    disabled={!ns.length}
                    onClick={() => Seq([...seq, { root, ns, title }])}
                  >
                    <Plus />
                    Add {title}
                  </button>
                </div>
                {seq.length > 0 && (
                  <>
                    <div className="tabs flex-wrap">
                      {seq.map((item, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            Run(false);
                            Seq(seq.filter((_, j) => i !== j));
                          }}
                        >
                          {item.title} ×
                        </button>
                      ))}
                    </div>
                    <button
                      className="primary"
                      onClick={() => {
                        if (running) stop();
                        set({ sound: true });
                        Run(!running);
                      }}
                    >
                      {running ? <Pause /> : <Play />}
                      {running ? "Pause" : "Play progression"}
                    </button>
                  </>
                )}
              </>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
