"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { colors as stallColors } from "@/components/stall3d/config";
import Act01Courtyard from "./Act01Courtyard";
import Act02WenzhouRoom from "./Act02WenzhouRoom";
import ActRoom from "./ActRoom";
import { BridgeMoon, BridgeSheet, OpenNotebook, Sheet } from "./bridgeProps";
import {
  ACT_ORIGINS,
  BRIDGES,
  BRIDGE_APP_SIZE,
  BRIDGE_SKETCH_SIZE,
  FLIGHT_CUT,
  FLOATING_MEMORIES,
  MEMORY_SKIP,
  PORTRAIT_FRAME,
  STORY_ACTS,
  TIMELINE_CAMERA_FRAMES,
  actIndexAt,
  actVisible,
  bridgeTwinVisible,
  flightAt,
  type BridgeKey,
  type StoryCameraKeyframe,
} from "./config";
import { flightPose, makeFlightPose } from "./flights";
import { isPortraitScreen } from "./phoneLite";
import { ROOM_GRAD, ROOM_HIGHSCHOOL, ROOM_UNDERGRAD, drawSketchTablet, drawVocabApp } from "./rooms";

/** Act 03's own copies: the notebook the Act 02 seam cuts to, and the sketch on the easel that cuts to Act 04. */
function HighschoolBridges({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const nb = BRIDGES.notebookHighschool.center;
  const notebookRef = useRef<THREE.Group>(null);
  const sketchRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const p = progressRef.current;
    if (notebookRef.current) notebookRef.current.visible = bridgeTwinVisible("notebookHighschool", p);
    if (sketchRef.current) sketchRef.current.visible = bridgeTwinVisible("sketchEasel", p);
  });
  return (
    <>
      <group ref={notebookRef} position={[nb[0], 0.764, nb[2]]} rotation={[0, -0.06, 0]}>
        <OpenNotebook />
      </group>
      <BridgeSheet
        ref={sketchRef}
        surface={BRIDGES.sketchEasel}
        size={[BRIDGE_SKETCH_SIZE[0] * 2, BRIDGE_SKETCH_SIZE[1] * 2]}
        px={SKETCH_PX}
        draw={drawSketchTablet}
      />
    </>
  );
}
const SKETCH_PX: [number, number] = [400, 600];
const APP_PX: [number, number] = [600, 380];

type CarrierKind = "moon" | "notebook" | "sketch" | "app";
const CARRIER_OF: Record<BridgeKey, CarrierKind> = {
  moonCourtyard: "moon",
  moonWenzhou: "moon",
  notebookWenzhou: "notebook",
  notebookHighschool: "notebook",
  sketchEasel: "sketch",
  sketchTablet: "sketch",
  laptopDorm: "app",
  laptopGrad: "app",
};

/**
 * The shared copies that stand in for both rooms' bridge objects during a seam, so the full-screen frames on
 * either side of the cut are pixel-identical. Each group's frame matches a bridge surface (picture in local xy,
 * facing +z); CinemaWorld places the one on screen every frame and hides the rest.
 */
function Carriers({ refs }: { refs: React.MutableRefObject<Partial<Record<CarrierKind, THREE.Group | null>>> }) {
  const set = (k: CarrierKind) => (el: THREE.Group | null) => {
    refs.current[k] = el;
  };
  return (
    <>
      <group ref={set("moon")} visible={false}>
        <BridgeMoon center={[0, 0, 0]} haloSize={1.0} overlay />
      </group>
      <group ref={set("notebook")} visible={false}>
        {/* OpenNotebook lies in its xz plane with the page top 9 mm above its origin. */}
        <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.009]}>
          <OpenNotebook />
        </group>
      </group>
      <group ref={set("sketch")} visible={false}>
        <Sheet size={BRIDGE_SKETCH_SIZE} px={SKETCH_PX} draw={drawSketchTablet} />
      </group>
      <group ref={set("app")} visible={false}>
        <Sheet size={BRIDGE_APP_SIZE} px={APP_PX} draw={drawVocabApp} />
      </group>
    </>
  );
}

const LATER_ROOMS = [ROOM_HIGHSCHOOL, ROOM_UNDERGRAD, ROOM_GRAD];
const FIRST_ROOM_ACT = 2;
const CARDS_ACT = STORY_ACTS.length - 1;
/** Later rooms start downloading this long after the first act is up, not when the visitor nears them. */
const ROOM_PRELOAD_DELAY_MS = 1500;
const PHONE_SHADOW_EVERY = 3;

/**
 * Compiles every shader the film will need before it is needed. Each act hides its group (lights
 * included) when off screen, so every act switch changes the scene's light count, and three.js then
 * builds new shader programs for every material on that frame: the hitch at each scene change.
 * This walks each combination of visible acts the timeline can show, compiles it once, and uploads
 * all textures, so a switch at scroll time only reuses cached programs.
 */
async function warmUpActs(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, cancelled: () => boolean) {
  const acts = STORY_ACTS.map((_, i) => scene.getObjectByName(`story-act-${i}`) ?? null);
  const combos = new Map<string, boolean[]>();
  for (let k = 0; k <= 2000; k++) {
    const v = STORY_ACTS.map((_, i) => actVisible(i, k / 2000));
    combos.set(v.join(), v);
  }
  for (const v of combos.values()) {
    if (cancelled()) return;
    const restore: [THREE.Object3D, boolean][] = [];
    acts.forEach((g, i) => {
      if (!g) return;
      if (v[i]) {
        g.traverse((o) => {
          if (!o.visible) {
            restore.push([o, false]);
            o.visible = true;
          }
        });
      } else if (g.visible) {
        restore.push([g, true]);
        g.visible = false;
      }
    });
    const done = gl.compileAsync(scene, camera);
    for (const [o, vis] of restore) o.visible = vis;
    await done;
    await new Promise((r) => requestAnimationFrame(r));
  }
  if (cancelled()) return;
  const seen = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const mat = (o as THREE.Mesh).material;
    if (!mat) return;
    for (const m of Array.isArray(mat) ? mat : [mat]) {
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture && !seen.has(value)) {
          seen.add(value);
          gl.initTexture(value);
        }
      }
    }
  });
}

const ALLEY_SHOPFRONTS: {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY: number;
  winY: number;
}[] = [
  { x: -5.0, z: -1.5, w: 1.9, h: 4.4, d: 3.4, rotY: 0.08, winY: 1.65 },
  { x: 5.0, z: -1.5, w: 1.9, h: 4.6, d: 3.4, rotY: -0.08, winY: 1.75 },
  { x: -5.2, z: -5.5, w: 2.1, h: 4.8, d: 3.4, rotY: 0.06, winY: 2.15 },
  { x: 5.2, z: -5.5, w: 2.1, h: 4.5, d: 3.4, rotY: -0.06, winY: 1.85 },
  { x: -6.8, z: -9.5, w: 2.6, h: 5.2, d: 3.6, rotY: 0.12, winY: 2.4 },
  { x: 6.8, z: -9.5, w: 2.6, h: 5.0, d: 3.6, rotY: -0.12, winY: 2.2 },
];

const ALLEY_LANTERNS: [number, number, number][] = [
  [-3.8, 3.25, -3.2],
  [3.8, 3.25, -3.2],
  [-3.8, 3.25, -6.4],
  [3.8, 3.25, -6.4],
  [-3.8, 3.25, -9.6],
  [3.8, 3.25, -9.6],
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function sampleKeyframes(
  frames: StoryCameraKeyframe[],
  p: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
  origin: readonly number[] = [0, 0, 0],
) {
  sampleLocalKeyframes(frames, p, outPos, outLook);
  outPos.x += origin[0];
  outPos.y += origin[1];
  outPos.z += origin[2];
  outLook.x += origin[0];
  outLook.y += origin[1];
  outLook.z += origin[2];
}

type CameraRun = { from: number; to: number; frames: StoryCameraKeyframe[]; pos: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3 };

function samePose(a: StoryCameraKeyframe, b: StoryCameraKeyframe) {
  return a.pos.every((v, i) => Math.abs(v - b.pos[i]) < 1e-6) && a.look.every((v, i) => Math.abs(v - b.look[i]) < 1e-6);
}

const runCache = new WeakMap<StoryCameraKeyframe[], CameraRun[]>();
/**
 * Splits keyframes into continuous moves. The camera comes to rest only where a pose is held (two equal frames)
 * and at the ends; in between it glides through every keyframe on one Catmull-Rom curve instead of easing to a
 * stop at each ("World pauses between sections" is the classic scroll-world flaw).
 */
/** A side story's camera rests exactly on its hold, so each one is its own glide. */
const MEMORY_HOLDS = FLOATING_MEMORIES.map((m) => m.jumpP);

function cameraRuns(frames: StoryCameraKeyframe[]): CameraRun[] {
  const hit = runCache.get(frames);
  if (hit) return hit;
  const stops = frames.map(
    (f, i) =>
      i === 0 ||
      i === frames.length - 1 ||
      samePose(f, frames[i - 1]) ||
      samePose(f, frames[i + 1]) ||
      MEMORY_HOLDS.some((p) => Math.abs(p - f.p) < 1e-6),
  );
  const runs: CameraRun[] = [];
  let k0 = 0;
  for (let i = 1; i < frames.length; i++) {
    if (!stops[i]) continue;
    const seg = frames.slice(k0, i + 1);
    const curve = (key: "pos" | "look") =>
      new THREE.CatmullRomCurve3(seg.map((f) => new THREE.Vector3(...f[key])), false, "centripetal", 0.5);
    runs.push({ from: frames[k0].p, to: frames[i].p, frames: seg, pos: curve("pos"), look: curve("look") });
    k0 = i;
  }
  runCache.set(frames, runs);
  return runs;
}

function sampleLocalKeyframes(
  frames: StoryCameraKeyframe[],
  p: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
) {
  if (p <= frames[0].p) {
    outPos.set(...frames[0].pos);
    outLook.set(...frames[0].look);
    return;
  }
  const last = frames[frames.length - 1];
  if (p >= last.p) {
    outPos.set(...last.pos);
    outLook.set(...last.look);
    return;
  }
  for (const run of cameraRuns(frames)) {
    if (p < run.from || p > run.to) continue;
    // Ease in and out once over the whole move, then find where that falls among its keyframes. Side stories
    // are played by a card's own eased tween (useSceneFocus), so they run straight through without a second ease.
    const span = Math.max(0.0001, run.to - run.from);
    const sideStory = run.from >= MEMORY_SKIP.from;
    const q = sideStory ? p : run.from + smoothstep((p - run.from) / span) * span;
    const f = run.frames;
    let i = 0;
    while (i < f.length - 2 && q > f[i + 1].p) i++;
    const local = clamp((q - f[i].p) / Math.max(0.0001, f[i + 1].p - f[i].p), 0, 1);
    const u = (i + local) / (f.length - 1);
    run.pos.getPoint(u, outPos);
    run.look.getPoint(u, outLook);
    return;
  }
}

/** Radial warm-lit flagstone ground fading cleanly into the night backdrop behind the story cards. */
function makeFinaleGroundTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 24, half, half, half);
  grad.addColorStop(0, stallColors.groundCenter);
  grad.addColorStop(0.55, "#231928");
  grad.addColorStop(1, stallColors.groundEdge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle flagstone seams near the stall
  ctx.strokeStyle = "rgba(10, 6, 14, 0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const y = (i / 10) * size;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Midnight twilight gradient sky dome for the floating story-card backdrop. */
function makeNightAlleySkyTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const w = 16;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#0c1026");
  grad.addColorStop(0.35, "#1d1834");
  grad.addColorStop(0.5, "#32213d");
  grad.addColorStop(0.62, "#161124");
  grad.addColorStop(1.0, "#0e0a18");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Warm midnight alley backing the floating story cards. */
function CardsAlley({ active, reduce }: { active: boolean; reduce: boolean }) {
  const groundTex = useMemo(() => makeFinaleGroundTexture(), []);
  const skyTex = useMemo(() => makeNightAlleySkyTexture(), []);
  useEffect(() => {
    return () => {
      groundTex?.dispose();
      skyTex?.dispose();
    };
  }, [groundTex, skyTex]);

  const starGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = 90;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (((i * 197 + 41) % 1000) / 1000 - 0.5) * 32;
      pos[i * 3 + 1] = 3.2 + (((i * 313 + 71) % 1000) / 1000) * 8.5;
      pos[i * 3 + 2] = -9 - (((i * 137 + 19) % 1000) / 1000) * 10;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  const emberSeed = useMemo(() => {
    const count = 60;
    const base = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      base[i * 3 + 0] = (((i * 173 + 29) % 1000) / 1000 - 0.5) * 14;
      base[i * 3 + 1] = 0.6 + (((i * 257 + 61) % 1000) / 1000) * 4.6;
      base[i * 3 + 2] = -8 + (((i * 193 + 11) % 1000) / 1000) * 13;
    }
    return base;
  }, []);

  const emberGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(emberSeed), 3));
    return geo;
  }, [emberSeed]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      emberGeo.dispose();
    };
  }, [starGeo, emberGeo]);

  useFrame(({ clock }) => {
    if (!active || reduce) return;
    const posAttr = emberGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const elapsed = clock.elapsedTime;
    const count = arr.length / 3;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const baseY = emberSeed[ix + 1];
      const phase = (elapsed * 0.22 + i * 0.13) % 4.6;
      arr[ix + 0] = emberSeed[ix + 0] + Math.sin(elapsed * 0.45 + i * 0.7) * 0.22;
      arr[ix + 1] = 0.6 + ((baseY - 0.6 + phase) % 4.6);
      arr[ix + 2] = emberSeed[ix + 2] + Math.cos(elapsed * 0.35 + i * 0.5) * 0.16;
    }
    posAttr.needsUpdate = true;
  });

  return (
    <group visible={active}>
      {/* Soft twilight gradient sky dome replacing flat black behind night alley */}
      <mesh renderOrder={-10}>
        <sphereGeometry args={[52, 28, 20]} />
        <meshBasicMaterial
          map={skyTex ?? undefined}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Alley warm lights, only while the card backdrop is showing */}
      <pointLight
        position={[1.4, 3.8, 4.0]}
        color="#ffcb8e"
        intensity={active ? 1.4 : 0}
        distance={14}
        decay={1.4}
      />
      <pointLight
        position={[-2.2, 2.2, 4.2]}
        color="#ffd8a8"
        intensity={active ? 0.65 : 0}
        distance={12}
        decay={1.5}
      />
      <pointLight
        position={[-4.2, 3.2, -5.5]}
        color="#ffaf66"
        intensity={active ? 1.8 : 0}
        distance={13}
        decay={1.6}
      />
      <pointLight
        position={[4.2, 3.2, -5.5]}
        color="#ffaf66"
        intensity={active ? 1.8 : 0}
        distance={13}
        decay={1.6}
      />

      {/* Wide midnight alley stone pavement */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[44, 44]} />
        <meshStandardMaterial
          map={groundTex ?? undefined}
          color="#ffffff"
          roughness={0.92}
        />
      </mesh>

      {/* Layered wooden-eave alley shopfronts with warm cedar shoji-mullion windows */}
      {ALLEY_SHOPFRONTS.map((sf, i) => {
        const isLeft = sf.x < 0;
        const winX = isLeft ? sf.w * 0.5 + 0.025 : -sf.w * 0.5 - 0.025;
        const xOff = isLeft ? winX + 0.025 : winX - 0.025;
        return (
          <group key={`sf-${i}`} position={[sf.x, 0, sf.z]} rotation={[0, sf.rotY, 0]}>
            <mesh position={[0, sf.h * 0.5, 0]} receiveShadow>
              <boxGeometry args={[sf.w, sf.h, sf.d]} />
              <meshStandardMaterial color="#1a1226" roughness={0.92} />
            </mesh>
            <mesh
              position={[isLeft ? 0.16 : -0.16, sf.h + 0.08, 0]}
              rotation={[0, 0, isLeft ? -0.18 : 0.18]}
            >
              <boxGeometry args={[sf.w + 0.58, 0.16, sf.d + 0.45]} />
              <meshStandardMaterial color="#130d1d" roughness={0.94} />
            </mesh>
            <mesh position={[winX, sf.winY, 0]}>
              <boxGeometry args={[0.04, 0.96, 1.48]} />
              <meshStandardMaterial
                color="#33201b"
                emissive="#e09042"
                emissiveIntensity={0.44}
                roughness={0.55}
              />
            </mesh>
            <group position={[xOff, sf.winY, 0]}>
              <mesh position={[0, 0.5, 0]}>
                <boxGeometry args={[0.08, 0.08, 1.62]} />
                <meshStandardMaterial color="#1b111a" roughness={0.9} />
              </mesh>
              <mesh position={[0, -0.5, 0]}>
                <boxGeometry args={[0.1, 0.07, 1.66]} />
                <meshStandardMaterial color="#1b111a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0, -0.74]}>
                <boxGeometry args={[0.06, 1.0, 0.06]} />
                <meshStandardMaterial color="#1b111a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0, 0.74]}>
                <boxGeometry args={[0.06, 1.0, 0.06]} />
                <meshStandardMaterial color="#1b111a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.04, 0.035, 1.48]} />
                <meshStandardMaterial color="#1b111a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0, -0.26]}>
                <boxGeometry args={[0.04, 0.96, 0.035]} />
                <meshStandardMaterial color="#1b111a" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0, 0.26]}>
                <boxGeometry args={[0.04, 0.96, 0.035]} />
                <meshStandardMaterial color="#1b111a" roughness={0.9} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* Ribbed warm paper lanterns hanging along both sides of the alley */}
      {ALLEY_LANTERNS.map(([lx, ly, lz], i) => (
        <group key={`al-${i}`} position={[lx, ly, lz]}>
          <mesh position={[lx < 0 ? -0.15 : 0.15, 0.25, 0]}>
            <boxGeometry args={[0.38, 0.03, 0.03]} />
            <meshStandardMaterial color="#251822" roughness={0.9} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.14, 0.14, 0.34, 12]} />
            <meshStandardMaterial
              color="#ffd2a0"
              emissive="#e88a3e"
              emissiveIntensity={0.62}
              roughness={0.55}
            />
          </mesh>
          {[-0.08, 0, 0.08].map((ry) => (
            <mesh key={ry} position={[0, ry, 0]}>
              <cylinderGeometry args={[0.145, 0.145, 0.014, 12]} />
              <meshStandardMaterial color="#241418" roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.03, 12]} />
            <meshStandardMaterial color="#1d1218" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.03, 12]} />
            <meshStandardMaterial color="#1d1218" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Night moon, stars & drifting warm embers */}
      <mesh position={[-3.3, 4.4, -8.5]}>
        <sphereGeometry args={[0.38, 20, 16]} />
        <meshBasicMaterial color={stallColors.moon} fog={false} />
      </mesh>
      <points geometry={starGeo}>
        <pointsMaterial size={0.075} color="#fff5de" transparent opacity={0.74} sizeAttenuation />
      </points>
      <points geometry={emberGeo}>
        <pointsMaterial
          size={0.055}
          color="#ffcf86"
          transparent
          opacity={0.72}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

    </group>
  );
}

const SUN_OFFSET = new THREE.Vector3(-6, 12, 4);
/** Smoothing of the scroll progress the scene follows (world-bible camera damping range 4.5–7.0; Kage uses 5.2). */
const PROGRESS_DAMPING = 5.2;
/** A progress change this big in one frame is a jump, not a scroll: land on it at once. */
const PROGRESS_JUMP = 0.05;

function CinemaWorld({
  progressRef,
  timelineProgressRef,
  reduce,
  onReady,
}: {
  progressRef: React.MutableRefObject<number>;
  timelineProgressRef: React.MutableRefObject<number>;
  reduce: boolean;
  onReady?: () => void;
}) {
  const { camera, scene, size, gl } = useThree();
  // Which acts' sets are drawn: the current act; during a seam, the room on screen at that side of the cut.
  const [shown, setShown] = useState<boolean[]>(() => STORY_ACTS.map((_, i) => i === 0));
  // Furthest act reached so far: later rooms download only once the visitor scrolls near them.
  const [reachedAct, setReachedAct] = useState(0);
  const prevActRef = useRef(0);
  const shownKeyRef = useRef("");

  const pointerRef = useRef({ x: 0, y: 0 });
  const shadowFrameRef = useRef(0);
  const targetPos = useRef(new THREE.Vector3(...STORY_ACTS[0].cameraFrames[0].pos));
  const targetLook = useRef(new THREE.Vector3(...STORY_ACTS[0].cameraFrames[0].look));
  // Smoothed scroll progress (see PROGRESS_DAMPING); the rooms read it too, so their bridge twins swap in step.
  const visualProgressRef = useRef(clamp(progressRef.current, 0, 1));
  const pose = useMemo(() => makeFlightPose(), []);
  const swayRef = useRef(new THREE.Vector3());
  const swayTarget = useMemo(() => new THREE.Vector3(), []);
  const carrierRefs = useRef<Partial<Record<CarrierKind, THREE.Group | null>>>({});
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const colorA = useMemo(() => new THREE.Color(), []);
  const colorB = useMemo(() => new THREE.Color(), []);
  const sunAt = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  const [roomsWanted, setRoomsWanted] = useState(false);
  const [roomsLoaded, setRoomsLoaded] = useState(0);
  const onRoomLoaded = useCallback(() => setRoomsLoaded((n) => n + 1), []);
  useEffect(() => {
    const id = window.setTimeout(() => setRoomsWanted(true), ROOM_PRELOAD_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);
  // Re-run as rooms arrive; programs already built are cache hits, so later runs are cheap.
  useEffect(() => {
    let stop = false;
    void warmUpActs(gl, scene, camera, () => stop);
    return () => {
      stop = true;
    };
  }, [gl, scene, camera, roomsLoaded]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (reduce) return;
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerRef.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [reduce]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(1 / 30, delta);
    // Everything drawn follows a smoothed copy of the scroll progress, so the camera keeps to its authored path
    // (smoothing the camera position instead cuts corners between keyframes). Captions stay on the exact value.
    // A jump (nav dot, charm card, the skipped childhood span) lands at once rather than sweeping every room.
    const raw = clamp(progressRef.current, 0, 1);
    const prev = visualProgressRef.current;
    const p =
      reduce || Math.abs(raw - prev) > PROGRESS_JUMP ? raw : prev + (raw - prev) * (1 - Math.exp(-PROGRESS_DAMPING * dt));
    visualProgressRef.current = p;
    const tlP = clamp(timelineProgressRef.current, 0, 1);
    const nextAct = actIndexAt(p);
    const actCfg = STORY_ACTS[nextAct];
    const hit = flightAt(p);

    const nowShown = STORY_ACTS.map((_, i) => actVisible(i, p));
    const shownKey = nowShown.join();
    if (shownKey !== shownKeyRef.current) {
      shownKeyRef.current = shownKey;
      setShown(nowShown);
    }

    // Camera target: closing in on / pulling back from the bridge object during a seam, else the act's keyframes.
    for (const k of Object.keys(carrierRefs.current) as CarrierKind[]) {
      const g = carrierRefs.current[k];
      if (g) g.visible = false;
    }
    if (hit) {
      const cam = camera as THREE.PerspectiveCamera;
      flightPose(hit.flight, hit.t, cam.aspect, Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), pose);
      targetPos.current.copy(pose.camPos);
      targetLook.current.copy(pose.camLook);
      camera.up.copy(pose.camUp);
      const g = carrierRefs.current[CARRIER_OF[pose.key]];
      if (g) {
        g.visible = true;
        g.position.copy(pose.carrierPos);
        g.quaternion.copy(pose.carrierQuat);
        g.scale.setScalar(pose.carrierScale);
      }
    } else if (nextAct === CARDS_ACT && tlP > 0.001) {
      camera.up.set(0, 1, 0);
      sampleKeyframes(TIMELINE_CAMERA_FRAMES, tlP, targetPos.current, targetLook.current);
    } else {
      camera.up.set(0, 1, 0);
      sampleKeyframes(actCfg.cameraFrames, p, targetPos.current, targetLook.current, ACT_ORIGINS[nextAct]);
    }

    const actChanged = nextAct !== prevActRef.current;
    if (actChanged) {
      prevActRef.current = nextAct;
      setReachedAct((r) => Math.max(r, nextAct, hit ? hit.flight.toAct : 0));
    }

    // Sky, fog and the shared sun: the outgoing act's until the seam cut, the incoming act's after it.
    if (hit) {
      const before = hit.t < FLIGHT_CUT;
      const mood = STORY_ACTS[before ? hit.flight.fromAct : hit.flight.toAct].mood;
      const bg = before && hit.flight.bgFrom ? hit.flight.bgFrom : null;
      if (scene.background instanceof THREE.Color) scene.background.set(bg ?? mood.bg);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.set(bg ?? mood.fogColor);
        scene.fog.near = mood.fogNear;
        scene.fog.far = mood.fogFar;
      }
      sunAt.set(...ACT_ORIGINS[before ? hit.flight.fromAct : hit.flight.toAct]);
    } else {
      if (scene.background instanceof THREE.Color) scene.background.set(actCfg.mood.bg);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.set(actCfg.mood.fogColor);
        scene.fog.near = actCfg.mood.fogNear;
        scene.fog.far = actCfg.mood.fogFar;
      }
      sunAt.set(...ACT_ORIGINS[nextAct]);
    }
    const sun = sunRef.current;
    if (sun) {
      // Each room was lit with this light over it at the origin; keep it over whichever room is in view.
      sun.position.copy(sunAt).add(SUN_OFFSET);
      sun.target.position.copy(sunAt);
      sun.target.updateMatrixWorld();
    }

    // Idle drift and pointer parallax on top of the path, faded out during a seam so both full-screen frames
    // of the cut match. The offset itself is eased so pointer moves never jerk the shot.
    swayTarget.set(0, 0, 0);
    if (!reduce && !hit) {
      const elapsed = clock.elapsedTime;
      // Sway less the closer the camera is to what it looks at, so close-ups on bridge objects stay still.
      const sway = clamp(targetPos.current.distanceTo(targetLook.current) / 2.5, 0.08, 1);
      swayTarget.set(
        (Math.sin(elapsed * 0.42) * 0.015 + pointerRef.current.x * 0.05) * sway,
        (Math.cos(elapsed * 0.34) * 0.012 - pointerRef.current.y * 0.025) * sway,
        0,
      );
    }
    swayRef.current.lerp(swayTarget, reduce ? 1 : 1 - Math.exp(-4 * dt));
    camera.position.copy(targetPos.current).add(swayRef.current);
    camera.lookAt(targetLook.current);

    // Phones: crop the landscape shot around its subject (see PORTRAIT_FRAME).
    const cam = camera as THREE.PerspectiveCamera;
    const { width: w, height: h } = size;
    const portrait = w / h < PORTRAIT_FRAME.maxAspect;
    // Phones redraw the shadow maps every PHONE_SHADOW_EVERY frames instead of every frame: the rooms
    // are still, so only slow drifting props lag a little. Act changes and seams redraw at once.
    gl.shadowMap.autoUpdate = !portrait;
    if (portrait) {
      shadowFrameRef.current += 1;
      if (hit || actChanged || shadowFrameRef.current % PHONE_SHADOW_EVERY === 0) gl.shadowMap.needsUpdate = true;
    }
    if (portrait) {
      const crop = hit ? 1 - pose.near : 1;
      const fullH = h * THREE.MathUtils.lerp(1, PORTRAIT_FRAME.zoom, crop);
      const fullW = fullH * PORTRAIT_FRAME.designAspect;
      const x = fullW * (0.5 + (PORTRAIT_FRAME.centerX - 0.5) * crop) - w / 2;
      const y = fullH / 2 - h * (0.5 + (PORTRAIT_FRAME.subjectY - 0.5) * crop);
      const v = cam.view;
      if (!v || v.fullWidth !== fullW || v.fullHeight !== fullH || v.offsetX !== x || v.offsetY !== y || v.width !== w || v.height !== h) {
        cam.setViewOffset(fullW, fullH, x, y, w, h);
      }
    } else if (cam.view) {
      cam.clearViewOffset();
    }
  });

  return (
    <>
      <color attach="background" args={[STORY_ACTS[0].mood.bg]} />
      <fog
        attach="fog"
        args={[
          STORY_ACTS[0].mood.fogColor,
          STORY_ACTS[0].mood.fogNear,
          STORY_ACTS[0].mood.fogFar,
        ]}
      />

      {/* Local procedural IBL matching the stall atmosphere */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="ring"
          intensity={0.75}
          color="#586ea8"
          position={[0, 8, -2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[16, 16, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#c2d6ff"
          position={[-6, 5, -3]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[6, 4, 1]}
        />
        <Lightformer
          form="circle"
          intensity={2.0}
          color="#ffbe73"
          position={[0, 2.5, 2.5]}
          scale={[3.8, 3.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.4}
          color="#4d2c36"
          position={[0, -3, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[16, 16, 1]}
        />
      </Environment>

      <ambientLight intensity={0.28} color="#8490ba" />
      <hemisphereLight args={["#586ba4", "#22171e", 0.6]} />
      <directionalLight
        ref={sunRef}
        position={[-6, 12, 4]}
        intensity={0.75}
        color="#bfd2ff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <group name="story-act-0">
        <Act01Courtyard progressRef={visualProgressRef} active={shown[0]} reduce={reduce} />
      </group>
      <group name="story-act-1">
        <Act02WenzhouRoom active={shown[1]} progressRef={visualProgressRef} reduce={reduce} />
      </group>
      {LATER_ROOMS.map((spec, i) => {
        const actIdx = FIRST_ROOM_ACT + i;
        if (!roomsWanted && reachedAct < actIdx - 1) return null;
        return (
          <group key={spec.url} name={`story-act-${actIdx}`}>
            <Suspense fallback={null}>
              <ActRoom
                spec={spec}
                active={shown[actIdx]}
                origin={ACT_ORIGINS[actIdx]}
                progressRef={visualProgressRef}
                reduce={reduce}
                onLoaded={onRoomLoaded}
              >
                {spec === ROOM_HIGHSCHOOL && <HighschoolBridges progressRef={visualProgressRef} />}
              </ActRoom>
            </Suspense>
          </group>
        );
      })}
      <Carriers refs={carrierRefs} />
      <group name={`story-act-${CARDS_ACT}`}>
        <CardsAlley active={shown[CARDS_ACT]} reduce={reduce} />
      </group>
    </>
  );
}

export default function StreetScene({
  progressRef,
  timelineProgressRef,
  reduce,
  onReady,
}: {
  progressRef: React.MutableRefObject<number>;
  timelineProgressRef: React.MutableRefObject<number>;
  reduce: boolean;
  onReady?: () => void;
}) {
  // Phones render at up to 1.5x pixels instead of 2x (or 3x): less than half the fill work, hard to tell
  // apart. If frames still run slow, the monitor steps the pixel ratio down towards 1.
  const [portrait] = useState(isPortraitScreen);
  const [phoneDpr, setPhoneDpr] = useState(() =>
    typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
  );
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={portrait ? phoneDpr : [1, 2]}
      camera={{
        fov: 34,
        position: STORY_ACTS[0].cameraFrames[0].pos,
        near: 0.08,
        far: 180,
      }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      {portrait && (
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setPhoneDpr((d) => Math.max(1, d - 0.25))}
          onFallback={() => setPhoneDpr(1)}
        />
      )}
      <Suspense fallback={null}>
        <CinemaWorld
          progressRef={progressRef}
          timelineProgressRef={timelineProgressRef}
          reduce={reduce}
          onReady={onReady}
        />
      </Suspense>
    </Canvas>
  );
}
