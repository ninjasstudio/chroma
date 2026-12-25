import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  LockKeyholeOpen,
  Pause,
  Play,
} from "lucide-react";
import { useStore, set, rotateShape, stop, keyName } from "./model";

// One isolated audition of the selected voicing per key. Allow the existing
// three-second sample player to release between auditions.
export function ShapeControls({ prepare }: { prepare: () => void }) {
  const { locked, ns, root, tonic, scale } = useStore();
  const [step, position] = useState(0);
  const cancel = useRef<() => void>(() => {});
  useEffect(() => () => cancel.current(), []);
  function start() {
    if (step) {
      cancel.current();
      return;
    }
    prepare();
    stop();
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const timer = setInterval(() => {
      rotateShape(7);
      position((n) => (n % 12) + 1);
    }, 3200);
    function finish() {
      clearInterval(timer);
      controller.abort();
      stop();
      position(0);
      cancel.current = () => {};
    }
    cancel.current = finish;
    function interrupt(e: Event) {
      if (
        e.target instanceof Element &&
        e.target.closest(".fifth-play") &&
        (e.type !== "keydown" ||
          ["Enter", " "].includes((e as KeyboardEvent).key))
      )
        return;
      finish();
    }
    for (const event of ["pointerdown", "click", "keydown"])
      document.addEventListener(event, interrupt, options);
    document.addEventListener("visibilitychange", finish, options);
    window.addEventListener("pagehide", finish, options);
    window.addEventListener("chroma-midi", finish, options);
    position(1);
    set({ ns: [...ns] });
  }
  const note = keyName(root, tonic, scale);
  return (
    <div className="shape-tools" role="group" aria-label="Chord movement">
      <button
        disabled={!ns.length}
        aria-pressed={locked}
        title={locked ? "Unlock shape" : "Lock intervals and tap a new root"}
        onClick={() => {
          prepare();
          set({ locked: !locked });
        }}
      >
        {locked ? <LockKeyhole /> : <LockKeyholeOpen />}
        {locked ? "Locked" : "Lock shape"}
      </button>
      {locked && (
        <div className="root-dial">
          <button aria-label="Lower root" onClick={() => rotateShape(-1)}>
            <ChevronLeft />
          </button>
          <span>{note}</span>
          <button aria-label="Raise root" onClick={() => rotateShape(1)}>
            <ChevronRight />
          </button>
        </div>
      )}
      <button
        className="fifth-play"
        disabled={!ns.length}
        aria-label={step ? "Stop fifths" : "Autoplay fifths"}
        title="Cycle this chord through all twelve keys"
        aria-pressed={!!step}
        onClick={start}
      >
        {step ? (
          <>
            <Pause />
            {step} / 12
          </>
        ) : (
          <>
            <Play />
            Fifths
          </>
        )}
      </button>
    </div>
  );
}
