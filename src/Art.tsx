import { Resonance } from "./Resonance";
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { line } from "d3-shape";
import { motion, useReducedMotion } from "motion/react";
import {
  arr,
  colors,
  keyPitches,
  keyName,
  names,
  flats,
  pc,
  hz,
  useStore,
  set,
  select,
  toggle,
  rotateShape,
  label,
} from "./model";

const pi = Math.PI,
  tau = pi * 2;
type Pt = [number, number];
const point = (i: number, r = 258): Pt => [
  Math.sin((i * pi) / 6) * r,
  -Math.cos((i * pi) / 6) * r,
];
const path = line<Pt>();
function Field({ palette }: { palette: string[] }) {
  const ref = useRef<HTMLDivElement>(null),
    speed = useReducedMotion();
  useEffect(() => {
    const el = ref.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true });
    } catch {
      return;
    }
    renderer.setSize(560, 560, false);
    el.append(renderer.domElement);
    const scene = new THREE.Scene(),
      cam = new THREE.Camera();
    const material = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        t: { value: 0 },
        col: {
          value: palette.map(
            (c) =>
              new THREE.Vector3(
                ...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255),
              ),
          ),
        },
      },
      vertexShader:
        "varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}",
      fragmentShader: `varying vec2 p; uniform float t; uniform vec3 col[12];
 void main(){
 float a=mod(atan(p.x,p.y)+6.283185,6.283185)*1.90986;
 float r=length(p);int i=int(a);
 vec3 c=mix(col[i],col[(i+1)%12],fract(a));
 float d=r-.557+.023*sin(a*3.14159+t)+.014*cos(a*4.189-t);
 float l=.34*exp(-14.*abs(d))+.1*exp(-6.*abs(d))+.07*exp(-60.*abs(d+.036*sin(50.*r+2.*t+a*2.094)));
 gl_FragColor=vec4(c,l*(1.-smoothstep(.76,1.,r)));}`,
    });
    const geo = new THREE.PlaneGeometry(2, 2);
    scene.add(new THREE.Mesh(geo, material));
    let id = 0,
      last = -100,
      frames = 0;
    function draw(t: number) {
      if (t - last > 48) {
        material.uniforms.t.value = t * 0.00027;
        renderer.render(scene, cam);
        if (++frames === 15 && t - last > 85) renderer.setSize(360, 360, false);
        last = t;
      }
      if (!speed) id = requestAnimationFrame(draw);
    }
    draw(0);
    return () => {
      cancelAnimationFrame(id);
      geo.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [palette.join(), speed]);
  return <div className="field" ref={ref} />;
}
export function Wheel({ star = false }: { star?: boolean }) {
  const { ns, root, oct, layout, rotation, tuning, glow, mode, tonic, scale } =
      useStore(),
    reduce = useReducedMotion();
  const [hover, H] = useState<number | null>(null),
    drag = useRef<{
      i: number;
      start: number;
      x: number;
      y: number;
      rot: number;
    } | null>(null);
  const order = arr(12).map((i) => pc(i * ([1, 7, 5][layout] || 1)));
  const scaleSteps = keyPitches(tonic, scale);
  const ring = (pitch: number) =>
    point(order.indexOf(pc(pitch)) + rotation, 156);
  const palette = order.map(
    (i) =>
      colors[layout === 3 ? pc(root + Math.round(12 * Math.log2(i + 1))) : i],
  );
  const notes = arr(12).map((i) => ns.find((n) => pc(n) === i) ?? oct * 12 + i);
  const base = hz(root, tuning, root);
  const nodes =
    layout === 3
      ? arr(12).map((i) => Math.round(12 * Math.log2(i + 1)) + root)
      : layout === 5
        ? arr(36).map((i) => i + 12 * (oct - 1))
        : notes;
  function pos(i: number): Pt {
    if (layout === 4) {
      const x = i % 4,
        y = Math.floor(i / 4);
      return [(x - 1.5) * 111 + (y - 1) * 50, (y - 1) * 130];
    }
    if (layout === 5) return point(i + rotation, 72 + i * 6.3);
    return point((layout === 3 ? i : order.indexOf(i)) + rotation);
  }
  if (layout === 4)
    for (let i = 0; i < 12; i++)
      nodes[i] = notes[pc((i % 4) * 7 - Math.floor(i / 4) * 4)];
  const ids = arr(nodes.length),
    pts = ids.map(pos),
    selected = ids
      .filter((i) =>
        ns.some((n) =>
          layout >= 3 && layout !== 4 ? n === nodes[i] : pc(n) === pc(nodes[i]),
        ),
      )
      .sort(
        (i, j) =>
          Math.atan2(pts[i][1], pts[i][0]) - Math.atan2(pts[j][1], pts[j][0]),
      );
  function coords(e: React.PointerEvent<SVGSVGElement>) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    );
    return [p.x, p.y];
  }
  const last = useRef({ angle: 0, time: 0, speed: 0, frame: 0 });
  useEffect(() => () => cancelAnimationFrame(last.current.frame), [layout]);
  const spring = reduce
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 105, damping: 21 };
  return (
    <div className="wheel">
      <div
        style={{ opacity: glow, transform: "rotate(" + rotation * 30 + "deg)" }}
        className="art"
      >
        <Field palette={palette} />
        <Resonance palette={palette} order={order} />
      </div>
      <svg
        className="diagram"
        viewBox="-360 -360 720 720"
        aria-label="Interactive pitch geometry"
        onPointerDown={(e) => {
          const [x, y] = coords(e),
            i = Number(
              (e.target as Element)
                .closest("[data-i]")
                ?.getAttribute("data-i") ?? -1,
            );
          cancelAnimationFrame(last.current.frame);
          last.current = {
            angle: rotation,
            speed: 0,
            time: performance.now(),
            frame: 0,
          };
          drag.current = { x, y, start: Math.atan2(y, x), i, rot: rotation };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const [x, y] = coords(e);
          if (d.i < 0 && layout !== 4) {
            const l = last.current,
              now = performance.now(),
              angle = d.rot + ((Math.atan2(y, x) - d.start) * 6) / pi;
            if (useStore.getState().locked && layout < 3) {
              // A sector means a semitone, fifth or fourth on these three maps.
              const sectors = Math.round(pc(angle - l.angle + 6) - 6);
              if (sectors) {
                rotateShape(sectors * [1, 7, 5][layout]);
                l.angle += sectors;
              }
              return;
            }
            const diff = pc(angle - l.angle + 6) - 6;
            l.speed = Math.min(
              0.35,
              Math.max(-0.35, (diff * 16) / Math.max(now - l.time, 8)),
            );
            l.angle += diff;
            l.time = now;
            set({ rotation: l.angle });
          } else
            H(
              ids.find((i) => Math.hypot(x - pts[i][0], y - pts[i][1]) < 40) ??
                null,
            );
        }}
        onPointerCancel={() => (drag.current = null)}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          H(null);
          if (!d) return;
          if (d.i < 0) {
            const l = last.current;
            if (useStore.getState().locked && layout < 3) return;
            if (!reduce && performance.now() - l.time < 85) {
              const coast = () => {
                if (Math.abs(l.speed) < 0.004) return;
                l.angle += l.speed;
                l.speed *= 0.87;
                set({ rotation: l.angle });
                l.frame = requestAnimationFrame(coast);
              };
              coast();
            }
            return;
          }
          const [x, y] = coords(e),
            to = ids.find((i) => Math.hypot(x - pts[i][0], y - pts[i][1]) < 42),
            from = nodes[d.i];
          if (Math.hypot(d.x - x, d.y - y) < 9) toggle(from);
          else if (to !== undefined && useStore.getState().locked)
            rotateShape(nodes[to] - from);
          else if (to !== undefined && ns.includes(from))
            select(
              ns.map((n) => (n === from ? nodes[to] : n)),
              root === from ? nodes[to] : root,
            );
        }}
      >
        <g stroke="white" fill="none">
          {[84, 151, 208, 258, 282, 299].map((r, k) => (
            <circle
              key={r}
              r={r}
              opacity={k === 3 ? 0.4 : 0.16}
              strokeDasharray={k === 1 || k === 2 ? "2 5" : ""}
            />
          ))}
          {arr(240).map((i) => (
            <path
              key={i}
              opacity={i % 5 ? 0.32 : 0.64}
              d={path([
                point(i / 20, 286),
                point(i / 20, i % 5 === 0 ? 296 : 290),
              ])!}
            />
          ))}
          {arr(12).map((i) => (
            <path
              key={i}
              opacity=".15"
              strokeDasharray="2 6"
              d={path([[0, 0], point(i + rotation)])!}
            />
          ))}
          {[-1, 1].flatMap((x) =>
            [-1, 1].map((y) => (
              <path
                key={x + "," + y}
                opacity=".4"
                d="M-6 0H6M0 -6V6"
                transform={`translate(${x * 304},${y * 304})`}
              />
            )),
          )}
        </g>
        {layout < 3 && (
          <g pointerEvents="none">
            {star && (
              <polygon
                points={arr(12)
                  .map((i) =>
                    point(order.indexOf(pc(tonic + 7 * i)) + rotation, 258),
                  )
                  .join(" ")}
                fill="none"
                stroke="#ffebca"
                opacity=".72"
                strokeWidth="1.45"
                className="star-trace"
              />
            )}
            <polygon
              points={scaleSteps.map(ring).join(" ")}
              fill="none"
              stroke="#ffffff48"
              strokeDasharray="3 6"
            />
            {scaleSteps.map((n, i) => {
              const [x, y] = ring(n);
              return (
                <g key={i} transform={"translate(" + x + " " + y + ")"}>
                  <circle
                    r={i === 0 ? 10 : 6.5}
                    fill="#0b0c11"
                    stroke={colors[n]}
                    opacity=".85"
                  />
                  <circle
                    r={ns.some((k) => pc(k) === n) ? 5 : 2}
                    fill={colors[n]}
                  />
                  <text
                    x={x * 0.14}
                    y={y * 0.14}
                    dy=".34em"
                    textAnchor="middle"
                    fontSize="12"
                    fill="#ffffffaa"
                  >
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </g>
        )}
        {layout === 4 &&
          ids.map((i) =>
            ids
              .slice(i + 1)
              .map(
                (j) =>
                  Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) <
                    160 && (
                    <path
                      key={i + "-" + j}
                      d={path([pts[i], pts[j]])!}
                      stroke="#ffffff55"
                    />
                  ),
              ),
          )}
        {layout === 5 && <path d={path(pts)!} stroke="#ffffff77" fill="none" />}
        <defs>
          {selected.map((i, k) => {
            const j = selected[(k + 1) % selected.length];
            return (
              <React.Fragment key={i}>
                <linearGradient
                  id={"edge" + i}
                  gradientUnits="userSpaceOnUse"
                  x1={pts[i][0]}
                  y1={pts[i][1]}
                  x2={pts[j][0]}
                  y2={pts[j][1]}
                >
                  <stop stopColor={colors[pc(nodes[i])]} />
                  <stop offset="1" stopColor={colors[pc(nodes[j])]} />
                </linearGradient>
                <radialGradient
                  id={"area" + i}
                  gradientUnits="userSpaceOnUse"
                  cx={pts[i][0]}
                  cy={pts[i][1]}
                  r="365"
                >
                  <stop stopColor={colors[pc(nodes[i])]} stopOpacity=".46" />
                  <stop
                    offset="1"
                    stopColor={colors[pc(nodes[i])]}
                    stopOpacity="0"
                  />
                </radialGradient>
              </React.Fragment>
            );
          })}
        </defs>
        {selected.length > 1 &&
          selected.map((i, k) => {
            const j = selected[(k + 1) % selected.length],
              p = pts[i],
              q = pts[j];
            return (
              <g key={i}>
                {selected.length > 2 && (
                  <motion.path
                    animate={{ d: path(selected.map((a) => pts[a])) + "Z" }}
                    transition={spring}
                    fill={"url(#area" + i + ")"}
                  />
                )}
                <motion.line
                  initial={{ pathLength: 0 }}
                  animate={{
                    x1: p[0],
                    y1: p[1],
                    x2: q[0],
                    y2: q[1],
                    pathLength: 1,
                  }}
                  transition={spring}
                  stroke={"url(#edge" + i + ")"}
                  strokeWidth="2.4"
                  style={{
                    filter:
                      "drop-shadow(0 0 5px " + colors[pc(nodes[i])] + "90)",
                  }}
                />
              </g>
            );
          })}
        {selected.length > 2 && layout < 3 && (
          <g fill="none" opacity=".18" pointerEvents="none">
            {selected.map((i, k) => {
              const p = pts[i],
                q = pts[selected[(k + 1) % selected.length]],
                r = pts[selected[(k + 2) % selected.length]];
              return (
                <g key={i} stroke={"url(#edge" + i + ")"} strokeWidth=".55">
                  {arr(19).map((a) => {
                    const f = a / 19;
                    return (
                      <path
                        key={a}
                        d={path([
                          [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])],
                          [q[0] + f * (r[0] - q[0]), q[1] + f * (r[1] - q[1])],
                        ])!}
                      />
                    );
                  })}
                </g>
              );
            })}
          </g>
        )}
        <path d="M-7 0H7M0 -7V7" stroke="#ffffff99" />
        {ids.map((i) => {
          const n = nodes[i],
            c = colors[pc(n)],
            on = selected.includes(i),
            [x, y] = pts[i],
            over = hover === i,
            r = (layout === 5 ? 7 : on ? 13 : 9) + (over ? 3 : 0);
          const [tx, ty] =
            layout > 3
              ? [0, layout === 5 ? -18 : -30]
              : point((layout === 3 ? i : order.indexOf(i)) + rotation, 327);
          return (
            <motion.g
              key={i}
              animate={{ x, y }}
              transition={spring}
              data-i={i}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={label(n)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggle(n);
                }
              }}
              onFocus={() => H(i)}
              onBlur={() => H(null)}
              onMouseEnter={() => H(i)}
              onMouseLeave={() => H(null)}
              className="node"
            >
              {layout < 4 && (
                <line
                  x2={tx - x}
                  y2={ty - y}
                  stroke="transparent"
                  strokeWidth="48"
                  strokeLinecap="round"
                />
              )}
              <circle r="26" fill="transparent" />
              {(on || over) && (
                <>
                  <circle r={r + 9} stroke={c} fill="none" strokeWidth="1.4" />
                  <circle r={r + 14} fill="none" stroke={c} opacity=".35" />
                </>
              )}
              <circle
                r={r}
                fill={c}
                stroke={on ? "#ffffffbb" : "#ffffff55"}
                style={{
                  filter:
                    "drop-shadow(0 0 9px " +
                    c +
                    ") drop-shadow(0 0 17px " +
                    c +
                    ")",
                }}
              />
              <text
                x={layout > 3 ? tx : tx - x}
                y={layout > 3 ? ty : ty - y}
                dy=".35em"
                fontSize={layout === 5 ? 13 : 23}
                fontWeight={on ? 600 : 450}
                fill={on || over ? c : "#e1e1e6"}
                textAnchor="middle"
              >
                {layout === 3
                  ? "×" + (i + 1)
                  : layout === 5
                    ? label(n)
                    : keyName(n, tonic, scale)}
              </text>
            </motion.g>
          );
        })}
        {hover !== null && pts[hover] && (
          <g
            className="tip"
            transform={`translate(${Math.max(-222, Math.min(222, pts[hover][0]))},${pts[hover][1] + (pts[hover][1] < -175 ? 58 : -58)})`}
          >
            <rect
              x="-128"
              y="-19"
              width="256"
              height="38"
              rx="8"
              fill="#18191f"
              stroke="#ffffff44"
            />
            <text textAnchor="middle" dy=".32em" fontSize="14" fill="white">
              {label(nodes[hover])}{" "}
              {flats[pc(nodes[hover])] !== "–"
                ? "/ " + flats[pc(nodes[hover])]
                : ""}{" "}
              ·{" "}
              {(layout === 3
                ? base * (hover + 1)
                : hz(nodes[hover], tuning, root)
              ).toFixed(2)}{" "}
              Hz ·{" "}
              {Math.round(
                ((Math.atan2(pts[hover][0], -pts[hover][1]) * 180) / pi + 360) %
                  360,
              )}
              °
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
