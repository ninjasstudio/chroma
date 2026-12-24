import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { arr, pc, useStore, pitchFrequency } from "./model";

const tau = Math.PI * 2;
const steps = 720;
const angles = arr(steps).map((i) => (i * tau) / steps);
const sx = angles.map(Math.sin),
  sy = angles.map((a) => -Math.cos(a));
type Voice = {
  amp: number;
  phase: number;
  hz: number;
  sector: number;
  strike: number;
};

// Each note has an independent, phase-continuous oscillator. Slow the audio
// clock by 1024 for display, preserving pitch ratios and phase interference.
export function Resonance({
  palette,
  order,
}: {
  palette: string[];
  order: number[];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const { ns, root, layout, tuning, waves, particles, oct } = useStore();
  const current = useRef({
    ns,
    root,
    layout,
    tuning,
    waves,
    particles,
    oct,
    order,
  });
  current.current = { ns, root, layout, tuning, waves, particles, oct, order };
  const snapshot = reduce ? JSON.stringify(current.current) : "";
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    const scale = Math.min(
      2,
      Math.max(1, (canvas.clientWidth * devicePixelRatio) / 900),
    );
    canvas.width = canvas.height = Math.round(900 * scale);
    ctx.setTransform(scale, 0, 0, scale, 450 * scale, 450 * scale);
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createConicGradient(-Math.PI / 2, 0, 0);
    [...palette, palette[0]].forEach((color, i) =>
      g.addColorStop(i / 12, color),
    );
    const lights = palette.map((color) => {
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 112);
      light.addColorStop(0, color);
      light.addColorStop(0.29, color + "60");
      light.addColorStop(1, color + "00");
      return light;
    });
    let seed = 9147;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dust = arr(4600).map(() => ({
      angle: random() * tau,
      offset: (random() + random() - 1) * 128,
      drift: random() * 0.046 + 0.008,
      size: 0.4 + random() ** 4 * 1.5,
      seed: random() * tau,
    }));
    const voices = new Map<number, Voice>();
    const base = new Float32Array(steps),
      spread = new Float32Array(steps),
      energy = new Float32Array(steps);
    let prev = 0,
      clock = 0,
      frame = 0,
      slow = 0,
      quality = 1;
    function draw(now: number) {
      const dt = Math.min(0.06, (now - prev) / 1000);
      if (prev && dt > 0.034) slow++;
      else slow = Math.max(0, slow - 1);
      // Give the audio renderer more headroom on devices missing frame deadlines.
      if (slow > 10 && quality === 1) {
        quality = 0.64;
        if (scale > 1) {
          canvas.width = canvas.height = 900;
          ctx.setTransform(1, 0, 0, 1, 450, 450);
          ctx.globalCompositeOperation = "lighter";
        }
      }
      prev = now;
      clock += dt;
      const { ns, root, layout, tuning, waves, particles, oct, order } =
        current.current;
      for (const n of ns) {
        const freq = pitchFrequency(n, root, tuning, layout);
        const sector =
          layout === 3
            ? pc(
                Math.round(freq / pitchFrequency(root, root, tuning, layout)) -
                  1,
              )
            : order.indexOf(pc(n));
        if (!voices.has(n))
          voices.set(n, {
            amp: reduce || !clock ? 1 : 0,
            phase: pc(n) * 0.43,
            hz: freq,
            sector,
            strike: reduce ? 0 : 1,
          });
        const voice = voices.get(n)!;
        voice.hz = freq;
        voice.sector = sector;
      }
      ctx.clearRect(-450, -450, 900, 900);
      energy.fill(0);
      for (let i = 0; i < steps; i++) {
        const a = angles[i];
        base[i] =
          245 +
          9 * Math.sin(6 * a + clock * 0.48) +
          7 * Math.sin(3 * a - clock * 0.35);
        spread[i] = 14 + 6 * Math.cos(5 * a - clock * 0.42);
      }
      for (const [n, v] of voices) {
        v.amp += ((ns.includes(n) ? 1 : 0) - v.amp) * (1 - Math.exp(-dt * 5));
        if (v.amp < 0.001 && !ns.includes(n)) {
          voices.delete(n);
          continue;
        }
        v.phase = (v.phase + (tau * dt * v.hz) / 1024) % tau;
        v.strike *= Math.exp(-dt * 2.4);
        const angle = (v.sector * tau) / 12;
        const density = 7 + 3 * Math.log2(v.hz / 261.63);
        for (let i = 0; i < steps; i++) {
          const a = angles[i] - angle;
          const envelope = v.amp * Math.exp(5 * (Math.cos(a) - 1));
          const wave = Math.sin(density * Math.sin(a) - v.phase);
          base[i] += envelope * (16 * wave + 6 * Math.cos(a * 4 + v.phase));
          spread[i] += envelope * (10 + 6 * wave);
          energy[i] += envelope * (0.72 + 0.28 * wave);
        }
        ctx.save();
        ctx.translate(258 * Math.sin(angle), -258 * Math.cos(angle));
        ctx.globalAlpha = v.amp * (0.42 + 0.14 * Math.cos(v.phase));
        ctx.fillStyle = lights[v.sector];
        ctx.fillRect(-112, -112, 224, 224);
        if (waves && v.strike > 0.015) {
          ctx.strokeStyle = palette[v.sector];
          ctx.globalAlpha = v.strike * 0.8;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, 24 + 85 * (1 - v.strike), 0, tau);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (waves) {
        ctx.strokeStyle = g;
        const count = Math.round(48 * quality);
        const drift = clock * (0.32 + 0.025 * (oct - 4));
        for (let k = 0; k <= count; k++) {
          const f = k / count;
          ctx.beginPath();
          for (let i = 0; i < steps; i++) {
            const a = angles[i];
            const r =
              base[i] +
              spread[i] * Math.sin(6 * a + 4.5 * f - drift) +
              11 * Math.cos(9 * a - 4 * f + drift * 1.6) +
              6 * Math.sin(15 * a + f * 3 + drift) +
              12 * (f - 0.5);
            ctx.lineTo(sx[i] * r, sy[i] * r);
          }
          ctx.closePath();
          ctx.globalAlpha = Math.min(1, (k % 9 === 0 ? 0.86 : 0.25) / quality);
          ctx.lineWidth = k % 9 === 0 ? 1.02 : 0.6;
          ctx.stroke();
          if (k % 12 === 0) {
            ctx.lineWidth = 5;
            ctx.globalAlpha = 0.055;
            ctx.stroke();
          }
        }
      }
      if (particles) {
        ctx.fillStyle = g;
        for (let k = 0; k < dust.length * quality; k++) {
          const d = dust[k];
          const a = (d.angle + clock * d.drift) % tau;
          const i = Math.floor((a * steps) / tau);
          const e = energy[i];
          const shimmer =
            0.5 + 0.5 * Math.sin(clock * (1.1 + d.drift * 24) + d.seed + e * 3);
          const r =
            base[i] +
            d.offset * (0.73 + e * 0.44) +
            Math.sin(d.seed + clock + e * 3) * (6 + e * 18);
          const x = Math.sin(a) * r,
            y = -Math.cos(a) * r,
            size = d.size * (0.88 + e * 0.52);
          ctx.globalAlpha = Math.min(1, (0.12 + shimmer * 0.63) * (0.7 + e));
          ctx.fillRect(x, y, size, size);
          if (size > 1.8) {
            ctx.globalAlpha *= 0.17;
            ctx.fillRect(x - size, y - size, size * 3, size * 3);
          }
        }
      }
      if (!reduce) frame = requestAnimationFrame(draw);
    }
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, [palette.join(), reduce, snapshot]);
  return <canvas ref={ref} className="silk" aria-hidden="true" />;
}
