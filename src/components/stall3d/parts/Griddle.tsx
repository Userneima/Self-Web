"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { assetPath } from "@/lib/asset";
import { colors, counterTop, egg, flavorBySlug, getChefFlipState, griddle as G, slotPosition, takoyaki as K } from "../config";
import { holoMaterialFor, useHoloClock } from "./Easter";
import { useScene } from "../context";
import { preloadGLTF, useGLTFModel } from "../gltf";
import { RoundedBox } from "../RoundedBox";
import { castIronPBR } from "../textures";
import { useHoverCursor } from "../cursor";

import type { StallView } from "@/components/stall-shared";

export const TAKOYAKI_MODEL_URL = assetPath("/models/takoyaki-balls.glb");

const DONE_VARIANTS = Object.values(flavorBySlug).map((f) => f.model);
const tunedSharedMaterials = new WeakSet<THREE.Material>();

if (typeof window !== "undefined") void preloadGLTF(TAKOYAKI_MODEL_URL);

export type BallInfo = {
  slug?: string;
  done: boolean;
  label: string;
  row: 0 | 1;
  col: number;
  chefFlip?: boolean;
  holo?: boolean;
};

/** World coordinates of well (`row`, `col`) on the griddle deck (`row 0` is front). */

function pickVariantName(slug: string | undefined, done: boolean, chefFlip: boolean, seed: number, holo: boolean): string {
  if (holo) return egg.holo.model;
  if (chefFlip) return "Ball_Cooking_A";
  if (!done) return seed % 2 === 0 ? "Ball_Cooking_A" : "Ball_Cooking_B";
  if (slug && flavorBySlug[slug]) return flavorBySlug[slug].model;
  return DONE_VARIANTS[Math.abs(seed) % DONE_VARIANTS.length];
}

// Seasoned cast-iron takoyaki griddle with oiled hemispherical well rims,
// front brass trim, gas control knobs, faint burner ember vents, and two rows
// of golden-brown takoyaki balls (front row interactive with dancing bonito flakes).
export default function Griddle({
  balls,
  view,
  hover,
  onHover,
  onSelect,
}: {
  balls: BallInfo[];
  view: StallView;
  hover: number | null;
  onHover: (i: number | null) => void;
  onSelect: (i: number, at: THREE.Vector3) => void;
}) {
  const surface = counterTop + G.height;
  const { reduce } = useScene();
  const emberMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const ironDeck = useMemo(() => castIronPBR(colors.ironPlate), []);
  const ironBody = ironDeck;

  useFrame(({ clock }) => {
    if (reduce) return;
    const pulse = 1.2 + Math.sin(clock.elapsedTime * 2.6) * 0.22;
    emberMats.current.forEach((m) => {
      if (m) m.emissiveIntensity = pulse;
    });
  });

  return (
    <group>
      {/* Seasoned cast-iron housing with soft beveled edges */}
      <RoundedBox
        args={[G.width, G.height, G.depth]}
        radius={0.016}
        smoothness={3}
        position={[0, counterTop + G.height / 2, G.z]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#c8ccd6"
          map={ironBody.map}
          bumpMap={ironBody.bumpMap}
          bumpScale={0.008}
          roughnessMap={ironBody.roughnessMap}
          metalness={0.62}
          roughness={0.44}
        />
      </RoundedBox>

      {/* Recessed oiled cast-iron cooking deck */}
      <mesh position={[0, surface + 0.002, G.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[G.width - 0.1, G.depth - 0.1]} />
        <meshStandardMaterial
          map={ironDeck.map}
          bumpMap={ironDeck.bumpMap}
          bumpScale={0.009}
          roughnessMap={ironDeck.roughnessMap}
          metalness={0.58}
          roughness={0.36}
        />
      </mesh>

      {/* Raised brushed-iron lip around the cooking plate */}
      {[
        [0, surface + 0.008, G.z + G.depth / 2 - 0.032, G.width - 0.04, 0.016, 0.036],
        [0, surface + 0.008, G.z - G.depth / 2 + 0.032, G.width - 0.04, 0.016, 0.036],
        [-(G.width / 2 - 0.032), surface + 0.008, G.z, 0.036, 0.016, G.depth - 0.04],
        [G.width / 2 - 0.032, surface + 0.008, G.z, 0.036, 0.016, G.depth - 0.04],
      ].map(([x, y, z, w, h, d], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={colors.ironRim} metalness={0.72} roughness={0.34} />
        </mesh>
      ))}

      {/* Subtle brass front trim, side wrought-iron handles, knurled gas knobs & louvered burner ember vents */}
      <mesh position={[0, counterTop + G.height * 0.74, G.z + G.depth / 2 + 0.004]}>
        <boxGeometry args={[G.width - 0.14, 0.012, 0.006]} />
        <meshStandardMaterial color={colors.brass} metalness={0.82} roughness={0.28} />
      </mesh>
      {[-1, 1].map((sx) => (
        <group key={`handle-${sx}`} position={[sx * (G.width / 2 + 0.018), counterTop + G.height * 0.55, G.z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.24, 12]} />
            <meshStandardMaterial color={colors.metal} metalness={0.75} roughness={0.34} />
          </mesh>
          {[-0.1, 0.1].map((hz) => (
            <group key={hz} position={[0, 0, hz]}>
              <mesh position={[-sx * 0.011, 0, 0]}>
                <boxGeometry args={[0.026, 0.018, 0.018]} />
                <meshStandardMaterial color={colors.metal} metalness={0.74} roughness={0.36} />
              </mesh>
              <mesh position={[-sx * 0.018, 0.011, 0]}>
                <sphereGeometry args={[0.006, 8, 8]} />
                <meshStandardMaterial color={colors.brass} metalness={0.85} roughness={0.26} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {[-0.58, 0.58].map((kx) => (
        <group key={kx} position={[kx, counterTop + G.height * 0.42, G.z + G.depth / 2 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.029, 0.031, 0.008, 24]} />
            <meshStandardMaterial color={colors.ironRim} metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.011, 0]}>
            <cylinderGeometry args={[0.021, 0.024, 0.018, 18]} />
            <meshStandardMaterial color="#1a1a1f" roughness={0.38} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.021, 0]}>
            <cylinderGeometry args={[0.013, 0.013, 0.005, 16]} />
            <meshStandardMaterial color={colors.brass} metalness={0.84} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.023, -0.008]}>
            <boxGeometry args={[0.004, 0.004, 0.008]} />
            <meshStandardMaterial color={colors.ember} emissive={colors.ember} emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}
      {[-0.2, 0, 0.2].map((vx, idx) => (
        <group key={vx} position={[vx, counterTop + G.height * 0.36, G.z + G.depth / 2 + 0.002]}>
          <mesh position={[0, 0, -0.001]}>
            <boxGeometry args={[0.108, 0.024, 0.006]} />
            <meshStandardMaterial color="#1a1b1f" metalness={0.65} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0, 0.0015]}>
            <boxGeometry args={[0.092, 0.014, 0.004]} />
            <meshStandardMaterial
              ref={(el) => {
                emberMats.current[idx] = el;
              }}
              color={colors.ember}
              emissive={colors.ember}
              emissiveIntensity={1.25}
              roughness={0.5}
            />
          </mesh>
          {[-0.028, 0, 0.028].map((lx) => (
            <mesh key={lx} position={[lx, 0, 0.004]}>
              <boxGeometry args={[0.006, 0.018, 0.003]} />
              <meshStandardMaterial color={colors.iron} metalness={0.72} roughness={0.36} />
            </mesh>
          ))}
        </group>
      ))}

      {balls.map((b, i) => {
        const at = slotPosition(b.row, b.col);
        if (b.chefFlip) {
          return (
            <Ball
              key={`slot-${b.row}-${b.col}`}
              position={at}
              done={false}
              seed={b.col + 1}
              flippedByChef
            />
          );
        }
        const interactive = view === "counter" || b.row === 0 || b.done;
        return (
          <Ball
            key={`slot-${b.row}-${b.col}`}
            position={at}
            slug={b.slug}
            done={b.done}
            holo={b.holo}
            seed={i + 10}
            active={hover === i}
            onOver={interactive ? () => onHover(i) : undefined}
            onOut={interactive ? () => onHover(null) : undefined}
            onClick={interactive ? () => onSelect(i, new THREE.Vector3(...at)) : undefined}
          />
        );
      })}
    </group>
  );
}

/** Clones one flavor/cooking variant from takoyaki-balls.glb and animates its top garnish. */
function TakoyakiBallModel({
  slug,
  done,
  chefFlip,
  seed,
  active,
  reduce,
  holo = false,
}: {
  slug?: string;
  done: boolean;
  holo?: boolean;
  chefFlip: boolean;
  seed: number;
  active: boolean;
  reduce: boolean;
}) {
  const { scene } = useGLTFModel(TAKOYAKI_MODEL_URL);
  const variantName = pickVariantName(slug, done, chefFlip, seed, holo);
  const needsOwnMaterial = done && Boolean(slug);
  const holoClock = useHoloClock();

  const cloned = useMemo(() => {
    const srcRoot = scene.getObjectByName(variantName) ?? scene.children[0];
    if (!srcRoot) return null;
    const root = srcRoot.clone(true);
    root.position.set(0, 0, 0);

    const mats: THREE.Material[] = [];
    const matMap = new Map<THREE.Material, THREE.Material>();
    const crowns: { obj: THREE.Object3D; baseRot: [number, number, number] }[] = [];

    root.traverse((obj) => {
      if (obj !== root && obj.name.startsWith("Crown_Garnish_")) {
        crowns.push({
          obj,
          baseRot: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
        });
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = !holo;
        obj.receiveShadow = !holo;
        if (holo) {
          // Hologram: each part gets its own glowing material, named after the part.
          const holoMat = holoMaterialFor(obj.name, holoClock);
          mats.push(holoMat);
          obj.material = holoMat;
        } else if (needsOwnMaterial) {
          const cloneMat = (m: THREE.Material) => {
            let next = matMap.get(m);
            if (!next) {
              next = m.clone();
              if (next instanceof THREE.MeshStandardMaterial) {
                next.envMapIntensity = 0.82;
                next.needsUpdate = true;
                mats.push(next);
              }
              matMap.set(m, next);
            }
            return next;
          };
          obj.material = Array.isArray(obj.material) ? obj.material.map(cloneMat) : cloneMat(obj.material);
        } else {
          const tuneShared = (m: THREE.Material) => {
            if (!tunedSharedMaterials.has(m)) {
              tunedSharedMaterials.add(m);
              if (m instanceof THREE.MeshStandardMaterial) {
                m.envMapIntensity = 0.82;
                m.needsUpdate = true;
              }
            }
          };
          if (Array.isArray(obj.material)) obj.material.forEach(tuneShared);
          else if (obj.material) tuneShared(obj.material);
        }
      }
    });

    return { root, mats, crowns };
  }, [scene, variantName, needsOwnMaterial, holo, holoClock]);

  useEffect(() => {
    return () => {
      if (cloned) {
        for (const m of cloned.mats) m.dispose();
      }
    };
  }, [cloned]);

  const hoverWarm = useMemo(() => new THREE.Color("#ff8f3a"), []);
  const blackCol = useMemo(() => new THREE.Color("#000000"), []);

  useEffect(() => {
    if (!cloned) return;
    for (const m of cloned.mats) {
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      m.emissive.copy(active ? hoverWarm : blackCol);
      m.emissiveIntensity = active ? 0.16 : 0;
    }
  }, [cloned, active, hoverWarm, blackCol]);

  useFrame(({ clock }) => {
    if (!cloned || reduce || cloned.crowns.length === 0) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < cloned.crowns.length; i += 1) {
      const { obj, baseRot } = cloned.crowns[i];
      obj.rotation.z = baseRot[2] + Math.sin(t * 3.1 + seed + i * 1.9) * 0.14;
      obj.rotation.x = baseRot[0] + Math.cos(t * 2.4 + seed + i * 1.3) * 0.10;
    }
  });

  // Subtle varied resting pose per well while keeping finished front designs oriented toward the viewer.
  const restRotation = useMemo<[number, number, number]>(() => {
    if (chefFlip) return [0, 0.3, 0];
    if (!done) {
      return [((seed % 3) - 1) * 0.24, seed * 0.85, ((seed % 2) - 0.5) * 0.22];
    }
    return [0, ((seed % 5) - 2) * 0.12, 0];
  }, [done, chefFlip, seed]);

  if (!cloned) return null;
  return <primitive object={cloned.root} rotation={restRotation} />;
}

function Ball({
  position,
  slug,
  done,
  holo = false,
  seed,
  active = false,
  flippedByChef = false,
  onOver,
  onOut,
  onClick,
}: {
  position: [number, number, number];
  slug?: string;
  done: boolean;
  holo?: boolean;
  seed: number;
  active?: boolean;
  flippedByChef?: boolean;
  onOver?: () => void;
  onOut?: () => void;
  onClick?: () => void;
}) {
  const cursor = useHoverCursor();
  const { reduce } = useScene();
  const lift = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const scaleTarget = useRef(new THREE.Vector3(1, 1, 1));
  const r = K.radius;
  const interactive = Boolean(onClick);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (lift.current && spin.current) {
      if (flippedByChef && !reduce) {
        const { active: flipActive, phase: flipPhase, flipCount } = getChefFlipState(t);
        const baseAngle = (flipCount % 2) * Math.PI;
        if (!flipActive || flipPhase <= 0.34) {
          lift.current.position.y = 0;
          lift.current.scale.set(1, 1, 1);
          spin.current.rotation.set(0, 0, baseAngle);
        } else if (flipPhase <= 0.44) {
          // Anticipation nudge as the skewer tip hooks under the side seam
          const u = (flipPhase - 0.34) / 0.10;
          const nudge = Math.sin(u * Math.PI * 0.5);
          lift.current.position.y = -0.002 * nudge;
          lift.current.scale.set(1 + 0.018 * nudge, 1 - 0.025 * nudge, 1 + 0.018 * nudge);
          spin.current.rotation.set(0, 0, baseAngle + nudge * 0.14);
        } else if (flipPhase <= 0.72) {
          // Brisk parabolic hop + eased 180-degree turnover around ball center synced to wrist flick
          const u = (flipPhase - 0.44) / 0.28;
          const easeFlip = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const arc = 4 * u * (1 - u);
          lift.current.position.y = arc * 0.062;
          lift.current.scale.set(1 - arc * 0.024, 1 + arc * 0.055, 1 - arc * 0.024);
          spin.current.rotation.set(Math.sin(u * Math.PI) * 0.36, 0, baseAngle + 0.14 * (1 - easeFlip) + easeFlip * Math.PI);
        } else if (flipPhase <= 0.86) {
          // Soft damped squash cushion as the ball lands cleanly back into its iron cup
          const u = (flipPhase - 0.72) / 0.14;
          const squash = Math.sin(u * Math.PI) * (1 - u * 0.4);
          lift.current.position.y = Math.max(0, Math.sin(u * Math.PI * 1.35) * 0.004);
          lift.current.scale.set(1 + squash * 0.032, 1 - squash * 0.060, 1 + squash * 0.032);
          spin.current.rotation.set(0, 0, baseAngle + Math.PI);
        } else {
          // Hold rotated orientation seamlessly until the next flip cycle begins
          lift.current.position.y = 0;
          lift.current.scale.set(1, 1, 1);
          spin.current.rotation.set(0, 0, baseAngle + Math.PI);
        }
      } else {
        const k = Math.min(1, dt * (reduce ? 60 : 9.5));
        const targetY = active ? K.hoverLift : 0;
        const rawPulse = !done && !active && !reduce ? 1 + Math.sin(t * 3.2 + seed * 1.4) * 0.012 : 1;
        const s = active ? K.hoverScale : rawPulse;
        lift.current.position.y += (targetY - lift.current.position.y) * k;
        lift.current.scale.lerp(scaleTarget.current.set(s, s, s), k);
        const targetRotY = active && !reduce ? Math.sin(t * 2.4) * 0.22 : (seed % 3 - 1) * 0.08;
        const targetRotX = active && !reduce ? 0.14 : 0;
        spin.current.rotation.y += (targetRotY - spin.current.rotation.y) * k;
        spin.current.rotation.x += (targetRotX - spin.current.rotation.x) * k;
      }
    }
  });

  const fallbackSphere = (
    <mesh castShadow receiveShadow>
      <sphereGeometry args={[r, 24, 18]} />
      <meshStandardMaterial color={done ? colors.batterCooked : colors.batter} roughness={0.68} />
    </mesh>
  );

  return (
    <group position={position}>
      {/* Oiled raised metallic cast-iron cup rim + shadowed interior well */}
      <mesh position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[r * 1.04, 0.011, 14, 36]} />
        <meshStandardMaterial color={colors.ironRim} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.0035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 1.02, 28]} />
        <meshStandardMaterial color="#141518" roughness={0.75} metalness={0.3} />
      </mesh>
      {!done && (
        <mesh position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r * 0.94, 0.009, 10, 28]} />
          <meshStandardMaterial color="#f5dfad" roughness={0.55} />
        </mesh>
      )}

      {/* Pointer handlers sit on a group that stays put; only the ball inside
          lifts, so a second tap at the same spot (touch: first tap shows the
          card, second opens it) still lands after the ball rises. */}
      <group
        onPointerOver={
          interactive
            ? (e) => {
                e.stopPropagation();
                onOver?.();
                cursor.over();
              }
            : undefined
        }
        onPointerOut={
          interactive
            ? () => {
                onOut?.();
                cursor.out();
              }
            : undefined
        }
        onClick={
          interactive
            ? (e) => {
                e.stopPropagation();
                onClick?.();
              }
            : undefined
        }
      >
        {/* Generous invisible hit sphere, outside the lifting group so it never moves */}
        {interactive && (
          <mesh position={[0, r * 0.56, 0]} visible={false}>
            <sphereGeometry args={[r * 1.3, 8, 8]} />
          </mesh>
        )}
        <group ref={lift}>
          <group ref={spin} position={[0, r * 0.5, 0]}>
            <Suspense fallback={fallbackSphere}>
              <TakoyakiBallModel
                slug={slug}
                done={done}
                holo={holo}
                chefFlip={flippedByChef}
                seed={seed}
                active={active}
                reduce={reduce}
              />
            </Suspense>
          </group>
        </group>
      </group>
    </group>
  );
}
