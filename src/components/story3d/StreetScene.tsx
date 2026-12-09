"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { colors as stallColors } from "@/components/stall3d/config";
import Act01Courtyard from "./Act01Courtyard";
import Act02WenzhouRoom from "./Act02WenzhouRoom";
import ActRoom from "./ActRoom";
import { BridgeSheet, OpenNotebook } from "./bridgeProps";
import {
  BRIDGES,
  BRIDGE_SKETCH_SIZE,
  MATCH_CUT_DISSOLVE_MS,
  STORY_ACTS,
  TIMELINE_CAMERA_FRAMES,
  actIndexAt,
  type StoryCameraKeyframe,
} from "./config";
import { ROOM_GRAD, ROOM_HIGHSCHOOL, ROOM_UNDERGRAD, drawSketchTablet } from "./rooms";

/** Act 03's twins: the notebook Act 02 ends on, and the sketch Act 04 opens on (as the easel's drawing). */
function HighschoolBridges() {
  const nb = BRIDGES.notebookHighschool.center;
  return (
    <>
      <group position={[nb[0], 0.764, nb[2]]} rotation={[0, -0.06, 0]}>
        <OpenNotebook />
      </group>
      <BridgeSheet
        surface={BRIDGES.sketchEasel}
        size={[BRIDGE_SKETCH_SIZE[0] * 2, BRIDGE_SKETCH_SIZE[1] * 2]}
        px={SKETCH_PX}
        draw={drawSketchTablet}
      />
    </>
  );
}
const SKETCH_PX: [number, number] = [400, 600];

const LATER_ROOMS = [ROOM_HIGHSCHOOL, ROOM_UNDERGRAD, ROOM_GRAD];
const FIRST_ROOM_ACT = 2;
const CARDS_ACT = STORY_ACTS.length - 1;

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
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (p >= a.p && p <= b.p) {
      const span = Math.max(0.0001, b.p - a.p);
      const t = smoothstep((p - a.p) / span);
      outPos.set(
        THREE.MathUtils.lerp(a.pos[0], b.pos[0], t),
        THREE.MathUtils.lerp(a.pos[1], b.pos[1], t),
        THREE.MathUtils.lerp(a.pos[2], b.pos[2], t),
      );
      outLook.set(
        THREE.MathUtils.lerp(a.look[0], b.look[0], t),
        THREE.MathUtils.lerp(a.look[1], b.look[1], t),
        THREE.MathUtils.lerp(a.look[2], b.look[2], t),
      );
      return;
    }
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
  const { camera, scene, gl } = useThree();
  const [activeAct, setActiveAct] = useState(0);
  // Furthest act reached so far: later rooms download only once the visitor scrolls near them.
  const [reachedAct, setReachedAct] = useState(0);
  const prevActRef = useRef(0);

  const pointerRef = useRef({ x: 0, y: 0 });
  const targetPos = useRef(new THREE.Vector3(...STORY_ACTS[0].cameraFrames[0].pos));
  const targetLook = useRef(new THREE.Vector3(...STORY_ACTS[0].cameraFrames[0].look));
  const currentLook = useRef(new THREE.Vector3(...STORY_ACTS[0].cameraFrames[0].look));

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  // Match-cut dissolve: a 2D canvas laid over the WebGL one holds the last frame of the outgoing act
  // and fades out over the first frames of the incoming one.
  const dissolveRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const parent = gl.domElement.parentElement;
    if (!parent) return;
    const overlay = document.createElement("canvas");
    overlay.setAttribute("aria-hidden", "true");
    Object.assign(overlay.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      opacity: "0",
    });
    parent.appendChild(overlay);
    dissolveRef.current = overlay;
    return () => {
      overlay.remove();
      dissolveRef.current = null;
    };
  }, [gl]);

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
    const p = clamp(progressRef.current, 0, 1);
    const tlP = clamp(timelineProgressRef.current, 0, 1);
    const nextAct = actIndexAt(p);
    const actCfg = STORY_ACTS[nextAct];

    if (nextAct !== prevActRef.current) {
      // The story cards keep their dark cut (STORY_CUTS); every chapter seam dissolves instead.
      const overlay = dissolveRef.current;
      if (overlay && nextAct !== CARDS_ACT && prevActRef.current !== CARDS_ACT) {
        // Render the outgoing act once more and copy it before the drawing buffer is cleared.
        gl.render(scene, camera);
        const src = gl.domElement;
        overlay.width = src.width;
        overlay.height = src.height;
        overlay.getContext("2d")?.drawImage(src, 0, 0);
        overlay.style.transition = "none";
        overlay.style.opacity = "1";
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            overlay.style.transition = `opacity ${MATCH_CUT_DISSOLVE_MS}ms ease-out`;
            overlay.style.opacity = "0";
          }),
        );
      }
      prevActRef.current = nextAct;
      setActiveAct(nextAct);
      setReachedAct((r) => Math.max(r, nextAct));

      // Snap the camera at the seam so it never flies across empty space
      if (nextAct === CARDS_ACT && tlP > 0.001) {
        sampleKeyframes(TIMELINE_CAMERA_FRAMES, tlP, targetPos.current, targetLook.current);
      } else {
        sampleKeyframes(actCfg.cameraFrames, p, targetPos.current, targetLook.current);
      }
      camera.position.copy(targetPos.current);
      currentLook.current.copy(targetLook.current);
      camera.lookAt(currentLook.current);
    }

    if (scene.background instanceof THREE.Color) {
      scene.background.set(actCfg.mood.bg);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(actCfg.mood.fogColor);
      scene.fog.near = actCfg.mood.fogNear;
      scene.fog.far = actCfg.mood.fogFar;
    }

    if (nextAct === CARDS_ACT && tlP > 0.001) {
      sampleKeyframes(TIMELINE_CAMERA_FRAMES, tlP, targetPos.current, targetLook.current);
    } else {
      sampleKeyframes(actCfg.cameraFrames, p, targetPos.current, targetLook.current);
    }

    if (!reduce) {
      const elapsed = clock.elapsedTime;
      // Sway less the closer the camera is to what it looks at, so match-cut close-ups stay still.
      const sway = clamp(targetPos.current.distanceTo(targetLook.current) / 2.5, 0.08, 1);
      const driftX = Math.sin(elapsed * 0.42) * 0.015;
      const driftY = Math.cos(elapsed * 0.34) * 0.012;
      const parX = pointerRef.current.x * 0.05;
      const parY = -pointerRef.current.y * 0.025;
      targetPos.current.x += (driftX + parX) * sway;
      targetPos.current.y += (driftY + parY) * sway;
    }

    const dt = Math.min(0.05, delta);
    const damp = reduce ? 1 : 1 - Math.exp(-7.5 * dt);
    camera.position.lerp(targetPos.current, damp);
    currentLook.current.lerp(targetLook.current, damp);
    camera.lookAt(currentLook.current);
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
        position={[-6, 12, 4]}
        intensity={0.75}
        color="#bfd2ff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <Act01Courtyard progressRef={progressRef} active={activeAct === 0} reduce={reduce} />
      <Act02WenzhouRoom active={activeAct === 1} reduce={reduce} />
      {LATER_ROOMS.map((spec, i) => {
        const actIdx = FIRST_ROOM_ACT + i;
        if (reachedAct < actIdx - 1) return null;
        return (
          <Suspense key={spec.url} fallback={null}>
            <ActRoom spec={spec} active={activeAct === actIdx} reduce={reduce}>
              {spec === ROOM_HIGHSCHOOL && <HighschoolBridges />}
            </ActRoom>
          </Suspense>
        );
      })}
      <CardsAlley active={activeAct === CARDS_ACT} reduce={reduce} />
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
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 2]}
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
