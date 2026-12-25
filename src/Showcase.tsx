import React, { useMemo, useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { colors, keyName, studyChords, pc, set, useStore } from "./model";

// Independent examples of pitch-class geometry. Never run the demo with audio enabled.
const delay = 6500;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function Showcase({
  playing,
  auto,
  openKey,
  stopProgression,
}: {
  playing: boolean;
  auto: (v: boolean) => void;
  openKey: () => void;
  stopProgression: () => void;
}) {
  const { ns, root, sound, tonic, scale, oct } = useStore();
  const examples = useMemo(
    () => studyChords(tonic, scale, oct),
    [tonic, scale, oct],
  );
  function loadExample(i: number) {
    const { ns, root } = examples[i];
    set({ ns, root, layout: 0, rotation: 0, locked: false });
  }

  const [visible, see] = useState(!document.hidden);
  const index = examples.findIndex(
    (item) => item.root === root && item.ns.join() === ns.join(),
  );
  useEffect(() => {
    function pause(e: Event) {
      if (!(e.target instanceof Element && e.target.closest(".showcase")))
        auto(false);
    }
    function visibility() {
      see(!document.hidden);
    }
    function motion() {
      if (reduced.matches) auto(false);
    }
    const events = ["pointerdown", "keydown", "click", "focusin"];
    events.forEach((k) => document.addEventListener(k, pause, true));
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", motion);
    return () => {
      events.forEach((k) => document.removeEventListener(k, pause, true));
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", motion);
    };
  }, []);
  useEffect(() => {
    if (sound || index < 0) {
      auto(false);
      return;
    }
    if (!playing || !visible) return;
    const id = setTimeout(() => {
      if (!useStore.getState().sound)
        loadExample((index + 1) % examples.length);
    }, delay);
    return () => clearTimeout(id);
  }, [index, playing, visible, sound, examples]);
  return (
    <section className="showcase" aria-label="Chord examples">
      <div className="category">
        <button
          className="key-link"
          onClick={() => {
            auto(false);
            openKey();
          }}
        >
          Key · {keyName(tonic, tonic, scale)} {scale} ⌄
        </button>
        <span>
          {index < 0
            ? "Manual"
            : "Study " +
              String(index + 1).padStart(2, "0") +
              " / " +
              examples.length}
        </span>
      </div>
      <div className="studies">
        {examples.map((item, i) => {
          const pitches = item.ns.map(pc).sort((a, b) => a - b);
          const points = pitches.map((n) => [
            20 + 14 * Math.sin((n * Math.PI) / 6),
            20 - 14 * Math.cos((n * Math.PI) / 6),
          ]);
          return (
            <button
              key={item.title}
              aria-label={"Show " + item.title}
              title={item.title}
              aria-pressed={index === i}
              onClick={() => {
                auto(false);
                stopProgression();
                loadExample(i);
              }}
            >
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <defs>
                  <linearGradient id={"study" + i} x2="1" y2=".8">
                    {pitches.map((n, k) => (
                      <stop
                        key={n}
                        offset={k / (points.length - 1)}
                        stopColor={colors[n]}
                      />
                    ))}
                  </linearGradient>
                </defs>
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  stroke="#ffffff30"
                  fill="none"
                  strokeDasharray="1 3"
                />
                <polygon
                  points={points.join(" ")}
                  stroke={"url(#study" + i + ")"}
                  strokeWidth="1.45"
                  fill={"url(#study" + i + ")"}
                  fillOpacity=".26"
                />
                {points.map(([x, y], k) => (
                  <circle
                    key={k}
                    cx={x}
                    cy={y}
                    r="2.35"
                    fill={colors[pitches[k]]}
                  />
                ))}
              </svg>
              {index === i && (
                <i
                  className={playing && visible ? "advancing" : ""}
                  style={{ animationDuration: delay + "ms" }}
                />
              )}
            </button>
          );
        })}
        <button
          className="cycle"
          title={playing ? "Pause showcase" : "Start silent showcase"}
          aria-label={playing ? "Pause showcase" : "Start silent showcase"}
          onClick={() => {
            if (!playing) {
              stopProgression();
              set({ sound: false });
              if (index < 0) loadExample(0);
            }
            auto(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
      </div>
    </section>
  );
}
