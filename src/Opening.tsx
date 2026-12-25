import { useEffect, useState, useRef } from "react";
import { Pause, Play } from "lucide-react";
import { set, useStore, initial, stop, openingFrames } from "./model";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
// A single native recording drives the display. The sampler never plays the cues.
export function useOpening() {
  const [active, activate] = useState(!reduced.matches);
  const [restart, replay] = useState(0);
  const [blocked, block] = useState(false);
  const { sound, volume } = useStore();
  const audio = useRef<HTMLAudioElement>(null);
  const enabled = useRef(active);
  function end() {
    enabled.current = false;
    audio.current?.pause();
    activate(false);
    block(false);
  }
  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);
  useEffect(() => {
    if (!active) return;
    if (!sound) {
      end();
      return;
    }
    const media = audio.current!;
    let alive = true,
      frame = 0,
      time = 0,
      last = performance.now(),
      silent = false;
    enabled.current = true;
    function allowed() {
      return (
        alive &&
        enabled.current &&
        !document.hidden &&
        useStore.getState().sound
      );
    }
    function start() {
      last = performance.now();
      if (!allowed() || silent) return;
      void media.play().catch((error) => {
        if (!allowed() || error.name === "AbortError") return;
        silent = true;
        block(true);
        last = performance.now();
      });
    }
    function tick() {
      if (!allowed()) return;
      const now = performance.now();
      time = silent ? (time + (now - last) / 1000) % 16 : media.currentTime;
      last = now;
      const next = Math.floor(time / 4) % openingFrames.length;
      if (next !== frame) {
        frame = next;
        set(openingFrames[frame]);
      }
    }
    function visibility() {
      if (document.hidden) media.pause();
      else start();
    }
    function interrupt(e: Event) {
      if (
        e.target instanceof Element &&
        e.target.closest(".pedal-toggle") &&
        (e.type !== "keydown" ||
          ["Enter", " "].includes((e as KeyboardEvent).key))
      )
        return;
      end();
    }
    const events = ["pointerdown", "click", "keydown"];
    for (const name of events) document.addEventListener(name, interrupt, true);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", end);
    media.src = import.meta.env.BASE_URL + "pedal.mp3";
    media.loop = true;
    start();
    const timer = setInterval(tick, 75);
    return () => {
      alive = false;
      clearInterval(timer);
      media.pause();
      media.removeAttribute("src");
      media.load();
      for (const name of events)
        document.removeEventListener(name, interrupt, true);
      reduced.removeEventListener("change", end);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, sound, restart]);
  return {
    active,
    audio,
    button: (reset: () => void) => (
      <button
        className="pedal-toggle"
        onClick={() => {
          if (active && !blocked) {
            end();
            return;
          }
          stop();
          reset();
          set({ ...initial, volume });
          block(false);
          replay((n) => n + 1);
          activate(true);
        }}
      >
        {active && !blocked ? (
          <>
            <Pause />C pedal
          </>
        ) : (
          <>
            <Play />
            {blocked ? "Hear loop" : "C pedal"}
          </>
        )}
      </button>
    ),
  };
}
