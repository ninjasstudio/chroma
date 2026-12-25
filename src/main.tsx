import { ShapeControls } from "./ShapeControls";
import { useOpening } from "./Opening";
import {
  ShadeWheel,
  FifthStudy,
  RatioWheel,
  RatioListen,
  PaletteStudy,
  ratioColors,
  ratioIndex,
} from "./ColorStudy";
import { Showcase } from "./Showcase";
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
  shades,
  toggle,
  mixColor,
  pattern,
  identify,
  layouts,
  modes,
  chords,
  keyName,
  fittingRoots,
  chordRoot,
  keyPitches,
  studyChords,
  scales,
  intervals,
  degrees,
  rotateShape,
  initial,
  play,
  stop,
  spelling,
  pitchFrequency,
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
  const { ns, root, tuning, layout, tonic, scale } = useStore.getState();
  const type = identify(ns, root);
  const title = ns.length
    ? type.includes("/") ||
      (!Object.keys(chords).includes(type) &&
        !type.includes("scale") &&
        type.length > 3 &&
        !["Note", "Cluster", "Interval"].includes(type))
      ? type
      : keyName(root, tonic, scale) + " " + type
    : "Select notes";
  return {
    title,
    type,
    freqs: ns.map((n) => pitchFrequency(n, root, tuning, layout)),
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
  const { ns, oct, sustain, tonic, scale } = useStore();
  const whites = arr(22).map(
    (i) => 12 * (oct - 1 + Math.floor(i / 7)) + [0, 2, 4, 5, 7, 9, 11][i % 7],
  );
  function key(n: number, black = false) {
    const on = ns.includes(n);
    const pitch = keyName(n, tonic, scale);
    const pianoLabel =
      pitch +
      (Math.floor(n / 12) +
        (pitch.startsWith("B♯") ? -1 : pitch.startsWith("C♭") ? 1 : 0));
    return (
      <button
        aria-label={"Piano " + pianoLabel}
        aria-pressed={on}
        key={n}
        className={(black ? "black" : "white") + (on ? " selected" : "")}
        style={{ "--color": colors[pc(n)] } as React.CSSProperties}
        onClick={() => toggle(n)}
      >
        {(on || !pc(n)) && <span>{pianoLabel}</span>}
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
      <div
        className={
          "keys" +
          (ns.some((n) => n < oct * 12 - 5) ? " low-bass" : "") +
          (ns.some((n) => n >= oct * 12 + 18) ? " high-treble" : "")
        }
      >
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

const compactQuery = matchMedia("(max-width: 900px), (max-height: 620px)");
function App() {
  const [waveTarget, waveRef] = useState<HTMLDivElement | null>(null);
  const [compact, resize] = useState(compactQuery.matches);
  const [tour, tourChange] = useState(false);
  const opening = useOpening();
  useEffect(() => {
    const update = () => {
      resize(compactQuery.matches);
      show("");
    };
    compactQuery.addEventListener("change", update);
    return () => compactQuery.removeEventListener("change", update);
  }, []);

  const s = useStore(),
    {
      mode,
      ns,
      root,
      oct,
      tuning,
      sound,
      volume,
      mix,
      layout,
      tonic,
      scale,
      fit,
    } = s;
  const { levels, locked } = s;
  const Levels = (levels: number[]) => set({ levels });
  const [masked, Mask] = useState(true);
  const [lens, Lens] = useState(3),
    [ratio, focusRatio] = useState(12);
  const shadeMode = mode === 1 && lens === 3;
  const ratioMode = mode === 1 && lens === 2;
  const { title, type, freqs, cs: noteColors } = musicalData(),
    cs = shadeMode
      ? ns.map((n) => shades[pc(n)][levels[pc(n)]])
      : ratioMode
        ? ns.map((n) => ratioColors[ratioIndex(n, tonic)])
        : noteColors,
    composite = mixColor(cs, mix).toUpperCase();
  const rootName = keyName(root, tonic, scale);
  const spelled = ns.map((n) => spelling(n, root, type, rootName));
  const rootLabel = spelling(root, root, type, rootName).label;
  const [panel, show] = useState(""),
    [full, Full] = useState(false),
    [copied, Copying] = useState(false),
    [midi, Midi] = useState("Connect MIDI"),
    [seq, Seq] = useState<
      {
        ns: number[];
        root: number;
        title: string;
        tonic: number;
        scale: string;
        oct: number;
      }[]
    >([]),
    [running, Run] = useState(false),
    [tab, Tab] = useState(0);
  const input = useRef<MIDIAccess | null>(null);
  const close = () => show("");
  function octave(v: number) {
    const shift = (v - oct) * 12;
    set({ oct: v, ns: ns.map((n) => n + shift), root: root + shift });
  }
  function choose(t: string, explicitPitch?: number) {
    Run(false);
    const isScale = t.endsWith(" scale");
    const pitch =
      explicitPitch ??
      (isScale ? tonic : fit ? chordRoot(t, tonic, scale, root) : pc(root));
    if (pitch === null) return;
    const offsets = pattern(t);
    const r = 12 * oct + pitch - (pitch + Math.max(...offsets) > 24 ? 12 : 0);
    if (isScale) set({ scale: t.slice(0, -6) });
    select(
      offsets.map((i) => r + i),
      r,
    );
    close();
  }
  function changeKey(nextTonic: number, nextScale: string) {
    set({ locked: false });
    Run(false);
    const pitch = chordRoot(
      type,
      nextTonic,
      nextScale,
      root + nextTonic - tonic,
    );
    const next = studyChords(nextTonic, nextScale, oct)[0];
    if (type.endsWith(" scale")) {
      const r = oct * 12 + nextTonic;
      set({
        tonic: nextTonic,
        scale: nextScale,
        root: r,
        ns: pattern(nextScale + " scale").map((i) => r + i),
      });
    } else if (chords[type] && pitch !== null) {
      const offsets = pattern(type);
      const r = 12 * oct + pitch - (pitch + Math.max(...offsets) > 24 ? 12 : 0);
      set({
        tonic: nextTonic,
        scale: nextScale,
        root: r,
        ns: offsets.map((i) => r + i),
      });
    } else
      set({ tonic: nextTonic, scale: nextScale, ns: next.ns, root: next.root });
  }
  function move(v: number) {
    if (locked) return rotateShape(v);
    if (root + v >= 12 && root + v <= 83) {
      select(
        ns.map((n) => n + v),
        root + v,
      );
      set({ oct: Math.floor((root + v) / 12), tonic: pc(tonic + v) });
    }
  }
  function changeMode(i: number) {
    tourChange(false);
    close();
    set({ mode: i, locked: locked && i < 2 });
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
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!sound || opening.active) return;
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
        oct: item.oct,
        tonic: item.tonic,
        scale: item.scale,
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
      if (
        useStore.getState().locked &&
        ["ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        e.preventDefault();
        rotateShape(e.key === "ArrowLeft" ? -1 : 1);
        return;
      }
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
              tourChange(false);
              window.dispatchEvent(new Event("chroma-midi"));
              if (!useStore.getState().locked)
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
              key: keyName(tonic, tonic, scale) + " " + scale,
              mapping: shadeMode
                ? "OKLCH shades"
                : ratioMode
                  ? "16 linear ratios"
                  : "12 pitch classes",
              notes: ns.map((n, i) => ({
                note: spelled[i].label,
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
      <div className="mt-3 text-sm">Harmonics of {rootLabel}</div>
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
  const detailName = [
    "Chord details",
    "Color controls",
    "Wave controls",
    "Atlas library",
  ][mode];
  const expanded = panel === detailName;
  const expand = (
    <button
      className="expand"
      onClick={() => show(detailName)}
      aria-haspopup="dialog"
    >
      {["Details", "Palette", "Controls", "Library"][mode]}
      <ChevronDown />
    </button>
  );
  const keyButton = (
    <button className="key-link" onClick={() => show("Key & mode")}>
      Key · {keyName(tonic, tonic, scale)} {scale}
      <ChevronDown />
    </button>
  );
  const available = (t: string) =>
    !fit || t.endsWith(" scale") || fittingRoots(t, tonic, scale).length > 0;
  const keySettings = (
    <>
      <div className="key-fields">
        <label>
          Tonic
          <select
            aria-label="Key tonic"
            value={tonic}
            onChange={(e) => changeKey(+e.target.value, scale)}
          >
            {names.map((n, i) => (
              <option value={i} key={n}>
                {keyName(i, i, scale)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scale or mode
          <select
            aria-label="Key scale"
            value={scale}
            onChange={(e) => changeKey(tonic, e.target.value)}
          >
            {scales.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="key-strip">
        {keyPitches(tonic, scale).map((n) => (
          <span key={n} style={{ color: colors[n] }}>
            {keyName(n, tonic, scale)}
          </span>
        ))}
      </div>
      <div className="row">
        Keep chords in key
        <Switch
          name="Keep chords in key"
          on={fit}
          change={() => {
            if (
              !fit &&
              !ns.every((n) => keyPitches(tonic, scale).includes(pc(n)))
            )
              changeKey(tonic, scale);
            set({ fit: !fit });
          }}
        />
      </div>
    </>
  );
  const studioList = (
    <div className="choices">
      {(tab ? scales.map((s) => s + " scale") : Object.keys(chords))
        .filter(available)
        .slice(0, mode === 3 && !panel ? 8 : undefined)
        .map((t) => (
          <button
            className={type === t ? "chosen" : ""}
            key={t}
            aria-label={t.replace(" scale", "")}
            onClick={() => choose(t)}
          >
            {t.replace(" scale", "")}
            {!tab && fit && (
              <small
                style={{ color: colors[chordRoot(t, tonic, scale, root)!] }}
              >
                {keyName(chordRoot(t, tonic, scale, root)!, tonic, scale)}
              </small>
            )}
          </button>
        ))}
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
        if (locked) return rotateShape(Number(e.target.value) - root);
        if (fit && chords[type]) {
          choose(type, Number(e.target.value));
          return;
        }
        if (fit && type.endsWith(" scale")) {
          changeKey(+e.target.value, scale);
          return;
        }
        const r = 12 * oct + Number(e.target.value);
        select(ns.length ? ns.map((n) => n + r - root) : [r], r);
      }}
    >
      {names.map((v, i) => (
        <option
          key={v}
          value={i}
          disabled={
            !!(
              !locked &&
              fit &&
              chords[type] &&
              !fittingRoots(type, tonic, scale).includes(i)
            )
          }
        >
          {keyName(i, tonic, scale)}
        </option>
      ))}
    </select>
  );
  const metrics = (
    <dl>
      {[
        ["Root", ns.length ? rootLabel : "—"],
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
  );
  const paletteKeys = (
    <div className="palette-keys" aria-label="Chords by color">
      {studyChords(tonic, scale, oct).map((item) => (
        <button
          key={item.root}
          title={
            locked
              ? "Move root to " + keyName(item.root, tonic, scale)
              : item.title
          }
          aria-label={
            locked
              ? "Rotate root to " + keyName(item.root, tonic, scale)
              : "Select " + item.title
          }
          style={{
            background: ratioMode
              ? ratioColors[ratioIndex(item.root, tonic)]
              : colors[pc(item.root)],
          }}
          onClick={() => {
            Run(false);
            if (locked) rotateShape(item.root - root);
            else select(item.ns, item.root);
            close();
          }}
        >
          {keyName(item.root, tonic, scale)}
        </button>
      ))}
    </div>
  );
  const lenses = (
    <div className="lenses">
      {["12 hues", "Fifths star", "16 ratios", "Shades"].map((name, i) => (
        <button
          key={i}
          aria-pressed={lens === i}
          onClick={() => {
            Lens(i);
            set({ layout: 0, rotation: 0 });
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );
  const source = (
    <button className="source" onClick={() => show("Music & color")}>
      How the wheels work <Info />
    </button>
  );
  const relationships = (
    <>
      {" "}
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
          {lenses}
          {!compact && (
            <p>
              {
                [
                  "The inner mask marks your scale. Each semitone turns the palette by 30°.",
                  "Seven semitones trace a star. Twelve pure fifths overshoot seven octaves by 23.46 cents.",
                  "Select a band to compare its ratio with the nearest piano note. The two dots orbit at that ratio.",
                  "Pick a shade to add a pitch or change its lightness. Mask the chord to isolate its colors.",
                ][lens]
              }
            </p>
          )}
        </>
      ) : (
        <>
          <h2>
            Harmonic <i>atlas.</i>
          </h2>
          {!compact && (
            <>
              {keyButton}
              {rootSelect}
              {tabs}
              {studioList}
              <button className="more" onClick={() => show(detailName)}>
                Browse all {tab ? "scales" : "chords"} <ChevronRight />
              </button>
            </>
          )}
        </>
      )}
      {mode === 0 && (
        <Showcase
          openKey={() => show("Key & mode")}
          playing={tour}
          auto={tourChange}
          stopProgression={() => Run(false)}
        />
      )}
      {(mode !== 3 || compact) && (
        <>
          {mode < 2 && layout !== 3 ? (
            <ShapeControls
              prepare={() => {
                Run(false);
                tourChange(false);
                if (shadeMode) Mask(true);
              }}
            />
          ) : (
            <hr />
          )}
          <div className="chord-line">
            {chordButton}
            {compact && expand}
          </div>
          {(!compact || ns.length <= 6) && chips}
          {mode === 1 && (
            <>
              {shadeMode ? (
                <div className="pedal-line">
                  {keyButton}
                  {opening.button(() => {
                    Run(false);
                    Mask(true);
                    Levels(Array(12).fill(3));
                  })}
                </div>
              ) : (
                keyButton
              )}
              {paletteKeys}
            </>
          )}
          {compact && mode === 3 && (
            <div className="atlas-pick">
              {rootSelect}
              <select
                aria-label="Atlas example"
                value={type}
                onChange={(e) => choose(e.target.value)}
              >
                <option disabled value={type}>
                  Choose a chord or scale
                </option>
                {[...Object.keys(chords), ...scales.map((k) => k + " scale")]
                  .filter(available)
                  .map((k) => (
                    <option key={k}>{k}</option>
                  ))}
              </select>
            </div>
          )}
        </>
      )}
      {mode === 0 && (
        <>
          {!compact && ns.length <= 6 && metrics}
          {!compact && ns.length > 6 && expand}
        </>
      )}
      {mode === 1 && (
        <>
          {!compact && (
            <>
              {lens === 2 ? (
                <div className="choices">
                  {[0, 4, 8, 12].map((i) => (
                    <button
                      key={i}
                      style={{ color: ratioColors[i] }}
                      onClick={() => focusRatio(i)}
                    >
                      {1 + i / 16}×
                    </button>
                  ))}
                </div>
              ) : (
                relationships
              )}
              {source}
            </>
          )}
        </>
      )}
    </aside>
  );
  const noteLimit = mode === 3 ? 4 : 6;
  const right = (expanded = false) => (
    <aside className="right">
      {mode === 3 && !compact && (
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
        {ns.length > noteLimit && !expanded ? (
          <button className="more-notes" onClick={() => show(detailName)}>
            All {ns.length} notes <ChevronDown />
          </button>
        ) : (
          "Selected notes"
        )}
        <button
          className="clear"
          onClick={() => select([])}
          disabled={!ns.length}
        >
          Clear
        </button>
      </div>
      <div className="notes">
        {ns.slice(0, expanded ? undefined : noteLimit).map((n, i) => (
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
          <PaletteStudy palette={cs} />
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
          {(mode !== 3 || expanded) && (
            <>
              <div className="category">Frequency spectrum</div>
              <SpectrumPlot freqs={freqs} />
              <hr />
            </>
          )}
          <div className="category">Tuning system</div>
          {tuningSelect}
        </>
      )}
    </aside>
  );
  return (
    <div className={"app m" + mode + (compact ? " compact" : " desktop")}>
      <div
        className="ambient"
        style={{
          background:
            "radial-gradient(ellipse at 50% 46%," +
            composite +
            "15,transparent 62%)",
        }}
      />
      <audio ref={opening.audio} hidden />
      <header>
        <button
          className="logo"
          onClick={() => {
            set({ ...initial, sound, volume });
            Mask(true);
            Lens(3);
            Levels(Array(12).fill(3));
            tourChange(false);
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
          <Physics compact={compact} expand={expand} target={waveTarget} />
        ) : (
          <>
            {mode !== 4 && left}
            <section className="scene">
              {shadeMode ? (
                <ShadeWheel
                  levels={levels}
                  composite={composite}
                  mask={masked}
                  choose={(i, j) => {
                    if (locked) return rotateShape(i - root);
                    Levels(levels.map((v, k) => (k === i ? j : v)));
                    if (!ns.some((n) => pc(n) === i)) toggle(oct * 12 + i);
                    else if (levels[i] === j)
                      select(
                        ns.filter((n) => pc(n) !== i),
                        pc(root) === i ? undefined : root,
                      );
                  }}
                />
              ) : ratioMode ? (
                <RatioWheel index={ratio} focus={focusRatio} />
              ) : (
                <Wheel star={mode === 1 && lens === 1} />
              )}
              {mode !== 4 && (
                <div className="controls">
                  {shadeMode ? (
                    <>
                      <button
                        className="layout"
                        aria-pressed={masked}
                        onClick={() => Mask(!masked)}
                      >
                        {masked ? "Full wheel" : "Mask chord"}
                      </button>
                      <button
                        className="layout"
                        disabled={!ns.length}
                        title="Move the chord and key by a perfect fifth"
                        onClick={() => {
                          Run(false);
                          rotateShape(7);
                          Mask(true);
                        }}
                      >
                        Next fifth
                      </button>
                      <button
                        aria-label="Isolate fifth"
                        title="Isolate fifth"
                        onClick={() => {
                          Run(false);
                          const r = 12 * oct + pc(root);
                          select([r, r + 7], r);
                          Mask(true);
                        }}
                      >
                        <Orbit />
                      </button>
                      <button
                        aria-label="Reset shades"
                        title="Reset shades"
                        onClick={() => {
                          Levels(Array(12).fill(3));
                          Mask(false);
                        }}
                      >
                        <RotateCcw />
                      </button>
                    </>
                  ) : mode === 1 && lens === 1 ? (
                    <>
                      <button
                        className="layout"
                        onClick={() => show("Stacking fifths")}
                      >
                        <Orbit />
                        Compare fifths
                      </button>
                      {source}
                    </>
                  ) : ratioMode ? (
                    <>
                      <RatioListen index={ratio} />
                      {source}
                    </>
                  ) : (
                    <>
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
                      <button
                        className="layout"
                        onClick={() => show("Geometry")}
                      >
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
                    </>
                  )}
                </div>
              )}
            </section>
            {mode !== 4 && !compact && right()}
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
            {expanded && (
              <div className="expanded">
                {mode === 0 && (
                  <>
                    {chips}
                    {metrics}
                    <hr />
                  </>
                )}
                {mode === 1 && (
                  <>
                    {keyButton}
                    {relationships}
                    {source}
                    <hr />
                  </>
                )}
                {mode === 3 && (
                  <>
                    {keySettings}
                    {rootSelect}
                    {tabs}
                    {studioList}
                    <hr />
                  </>
                )}
                {mode !== 2 && right(true)}
                {mode === 2 && <div ref={waveRef} />}
              </div>
            )}
            {panel === "Stacking fifths" && <FifthStudy />}
            {panel === "Music & color" && (
              <>
                <p>
                  Inspired by Jeremy and Ben Wakelin’s{" "}
                  <a
                    href="https://www.youtube.com/watch?v=MKaPet3T6Ws"
                    target="_blank"
                    rel="noreferrer"
                  >
                    conversation on Lighting Mentor
                  </a>
                  . These wheels are artistic models. They do not equate sound
                  with light or predict how eyes respond.
                </p>
                <h3>Shades and masks</h3>
                <p>
                  Inner rings lighten a pitch toward white. Outer rings darken
                  it toward black. Tap a shade to add or recolor a pitch. Tap a
                  marked shade again to remove the pitch. Next fifth moves the
                  chord and key by seven semitones. Export keeps your chosen
                  colors.
                </p>
                <h3>One octave, two maps</h3>
                <p>
                  The 12-hue map gives each equal-tempered semitone 30°. The
                  inner markers show scale degrees. A fifth jumps seven steps,
                  tracing a star across the twelve pitches. A pure 3:2 fifth is
                  about 1.96 cents wider.
                </p>
                <button
                  className="primary"
                  onClick={() => show("Stacking fifths")}
                >
                  Compare the fifths
                </button>
                <p>
                  Two pure fifths give 2.25×. Folding back one octave gives
                  1.125×, the yellow band.
                </p>
                <p>
                  The second wheel divides the space from 1× to 2× into 16 equal
                  frequency increments. Red anchors the tonic. Green marks 5:4,
                  blue marks 3:2 and pink marks 7:4. The spectrum has no single
                  wavelength for magenta, so it bridges the ends of this
                  palette.
                </p>
                <p>
                  Select 1.75× to see how the harmonic seventh falls 31.17 cents
                  below the equal-tempered minor seventh. The dots show how many
                  turns each pitch makes relative to the other. The polygon
                  snaps your chord to the nearest ratio bands.
                </p>
                <p>
                  Select a color in the key strip to load its diatonic chord.
                  Tap the flower study to trade background and accent roles
                  without changing the chord. Export saves the pitch colors and
                  composite.
                </p>
              </>
            )}
            {panel === "Key & mode" && (
              <>
                {keySettings}
                <p>
                  The inner ring marks this scale. Choosing a chord preserves
                  its root when it fits, or moves to the first matching degree.
                  Turn off the key filter to explore chromatic chords.
                </p>
                <button className="primary" onClick={close}>
                  Done
                </button>
              </>
            )}
            {panel === "Geometry" &&
              layouts.map((l, i) => (
                <button
                  className="row"
                  key={i}
                  onClick={() => {
                    if (mode === 1) Lens(0);
                    set({ layout: i, rotation: 0, locked: locked && i !== 3 });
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
                  <button
                    className="source"
                    onClick={() => show("Music & color")}
                  >
                    Music & color · Lighting Mentor <Info />
                  </button>
                  <br />
                  The opening recording holds C3 under changing chords. Tap the
                  wheel to take over, or use C pedal to replay. Next fifth moves
                  the whole chord and key. In Harmony, the silent chord studies
                  cycle through voicings in the selected key. Select a shape to
                  hold it, or use the play icon beside the shapes to restart the
                  silent tour. Any manual edit stops the tour.
                </p>
                <p>
                  In Harmony or Spectrum, press Fifths to audition the current
                  shape through all twelve keys. Tap anywhere to stop. Lock
                  shape keeps the intervals and inversion fixed. Tap a new root
                  on the wheel or keyboard, or use the arrows to move one
                  semitone. Choosing a new chord unlocks the shape.
                </p>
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
                {keySettings}
                <div className="row">Chord root{rootSelect}</div>
                {!locked && fit && chords[type] && (
                  <div className="tabs flex-wrap">
                    {fittingRoots(type, tonic, scale).map((n) => (
                      <button
                        key={n}
                        className={n === pc(root) ? "active" : ""}
                        onClick={() => choose(type, n)}
                      >
                        {keyName(n, tonic, scale)} {type}
                      </button>
                    ))}
                  </div>
                )}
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
                    onClick={() =>
                      Seq([...seq, { root, ns, title, tonic, scale, oct }])
                    }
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
