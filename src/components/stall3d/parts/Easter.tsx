"use client";

// The stall's easter egg: an LED screen that replaces the noren on some visits
// and leads into the gacha game, and a hologram takoyaki that hints at it.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { egg } from "../config";
import { useScene } from "../context";
import { useHoverCursor } from "../cursor";
import { assetPath } from "@/lib/asset";

const MACHINE_URL = assetPath("/images/gacha-screen-machine.png");
const CAPSULE_COLORS = ["#ff5a5f", "#ffc93c", "#3ed6c5", "#a07bff", "#ff9a3c", "#5ab0ff"];

// Draws one LED frame: the machine in the middle, capsules rolling in from both sides.
function drawLed(g: CanvasRenderingContext2D, machine: HTMLImageElement | null, t: number) {
  const { w, h } = egg.led;
  g.fillStyle = "#0a0716";
  g.fillRect(0, 0, w, h);
  // Neon halo behind the machine so it reads at a glance.
  const halo = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, h * 1.1);
  halo.addColorStop(0, "rgba(255,90,160,0.55)");
  halo.addColorStop(0.5, "rgba(90,120,255,0.22)");
  halo.addColorStop(1, "rgba(10,7,22,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);
  const mh = h - 2;
  const mw = machine ? (machine.naturalWidth / machine.naturalHeight) * mh : mh * 0.8;
  const mx = (w - mw) / 2;
  if (machine) g.drawImage(machine, mx, 1, mw, mh);
  const lane = (w - mw) / 2 - 12;
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.16 + i / 4) % 1;
      const d = 6 + k * lane;
      const x = side === 0 ? d : w - d;
      const r = 9;
      const y = h - r - 3 - Math.abs(Math.sin(k * Math.PI * 3)) * 22;
      const c = CAPSULE_COLORS[(i + side * 3) % CAPSULE_COLORS.length];
      const fade = Math.min(1, k * 6, (1 - k) * 6);
      g.globalAlpha = fade;
      g.fillStyle = "#f4f1ea";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, Math.PI, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
  }
  // A few twinkling pixels.
  for (let i = 0; i < 10; i++) {
    const s = Math.sin(i * 91.7 + Math.floor(t * 3) * 13.1) * 43758.5;
    const f = s - Math.floor(s);
    if (f < 0.55) continue;
    g.fillStyle = f > 0.8 ? "#fff3b0" : "#7ff6ff";
    g.fillRect(Math.floor(((i * 47.3) % 1) * w + i * 41) % w, Math.floor(f * 997) % h, 1, 1);
  }
}

const ledVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const ledFrag = /* glsl */ `
uniform sampler2D map;
uniform vec2 res;
uniform float time;
uniform float glow;
varying vec2 vUv;
void main() {
  vec2 cell = fract(vUv * res);
  float dotMask = smoothstep(0.62, 0.34, length(cell - 0.5));
  vec3 c = texture2D(map, (floor(vUv * res) + 0.5) / res).rgb;
  float roll = 0.9 + 0.1 * sin((vUv.y - time * 0.35) * 18.0);
  vec3 lit = c * (0.25 + 0.75 * dotMask) * roll * glow;
  gl_FragColor = vec4(lit + vec3(0.012, 0.01, 0.02), 1.0);
}
`;

export function GachaScreen({
  width,
  height,
  onOpen,
}: {
  width: number;
  height: number;
  onOpen: (at: THREE.Vector3) => void;
}) {
  const { reduce, isDay } = useScene();
  const cursor = useHoverCursor();
  const { canvas, tex } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = egg.led.w;
    canvas.height = egg.led.h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return { canvas, tex };
  }, []);
  const machine = useRef<HTMLImageElement | null>(null);
  const last = useRef(-1);
  const uniforms = useMemo(
    () => ({
      map: { value: tex },
      res: { value: new THREE.Vector2(egg.led.w, egg.led.h) },
      time: { value: 0 },
      glow: { value: 1 },
    }),
    [tex],
  );

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      machine.current = img;
      last.current = -1;
    };
    img.src = MACHINE_URL;
    return () => tex.dispose();
  }, [tex]);

  useFrame(({ clock }) => {
    const t = reduce ? 0 : clock.elapsedTime;
    uniforms.time.value = t;
    uniforms.glow.value = isDay ? egg.screenGlow.day : egg.screenGlow.night;
    const frame = Math.floor(t * egg.led.fps);
    if (frame === last.current) return;
    last.current = frame;
    const g = canvas.getContext("2d");
    if (!g) return;
    drawLed(g, machine.current, t);
    tex.needsUpdate = true;
  });

  return (
    <group>
      {/* Dark bezel the LEDs sit in */}
      <mesh position={[0, 0, -0.012]}>
        <boxGeometry args={[width + 0.05, height + 0.05, 0.02]} />
        <meshStandardMaterial color="#141218" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          cursor.over();
        }}
        onPointerOut={() => cursor.out()}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onOpen(e.point.clone());
        }}
      >
        <planeGeometry args={[width, height]} />
        <shaderMaterial vertexShader={ledVert} fragmentShader={ledFrag} uniforms={uniforms} toneMapped={false} />
      </mesh>
    </group>
  );
}

const holoVert = /* glsl */ `
varying vec3 vN;
varying vec3 vView;
varying vec3 vWorld;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const holoFrag = /* glsl */ `
uniform vec3 base;
uniform float fill;
uniform float time;
uniform float flicker;
varying vec3 vN;
varying vec3 vView;
varying vec3 vWorld;
void main() {
  float fres = pow(1.0 - abs(dot(normalize(vN), vView)), 2.2);
  float scan = 0.55 + 0.45 * sin(vWorld.y * 260.0 - time * 7.0);
  vec3 col = mix(base, vec3(1.0), fres * 0.35);
  float a = (fill + (1.0 - fill) * fres) * (0.6 + 0.4 * scan) * flicker;
  gl_FragColor = vec4(col * 1.25, clamp(a, 0.0, 0.95));
}
`;

/** Shared clock for every part of the hologram ball, so they scan and glitch together. */
export function useHoloClock() {
  const { reduce } = useScene();
  const clock = useMemo(() => ({ time: { value: 0 }, flicker: { value: 1 } }), []);
  useFrame(({ clock: c }) => {
    const t = c.elapsedTime;
    clock.time.value = reduce ? 0 : t;
    // Steady glow with a short glitch every few seconds.
    clock.flicker.value = !reduce && t % 4.3 > 4.05 ? 0.35 + 0.4 * Math.abs(Math.sin(t * 90)) : 1;
  });
  return clock;
}

/**
 * Hologram material for one part of a takoyaki model: the batter and sauce glow in
 * two cyans, the mayo white and the small garnish pink, so it still reads as a takoyaki.
 */
export function holoMaterialFor(partName: string, clock: ReturnType<typeof useHoloClock>) {
  const [color, fill] = /Batter/.test(partName)
    ? [egg.holo.color, 0.34]
    : /Sauce|Glaze/.test(partName)
      ? [egg.holo.sauce, 0.62]
      : /Mayo|Cream/.test(partName)
        ? ["#ffffff", 0.8]
        : [egg.holo.edge, 0.75];
  return new THREE.ShaderMaterial({
    vertexShader: holoVert,
    fragmentShader: holoFrag,
    uniforms: {
      base: { value: new THREE.Color(color) },
      fill: { value: fill },
      time: clock.time,
      flicker: clock.flicker,
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}
