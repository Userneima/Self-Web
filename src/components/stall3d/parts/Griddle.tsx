"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { colors, counterTop, griddle as G, octopusChef as O, takoyaki as K } from "../config";
import { useScene } from "../context";
import { batterTexture, castIronPBR, sauceCapTexture } from "../textures";
import { useHoverCursor } from "../cursor";

import type { StallView } from "@/components/stall-shared";

export type BallInfo = {
  done: boolean;
  label: string;
  row: 0 | 1;
  col: number;
  chefFlip?: boolean;
};

/** World coordinates of well (`row`, `col`) on the griddle deck (`row 0` is front). */
export function slotPosition(row: 0 | 1, col: number, cols = G.cols): [number, number, number] {
  return [(col - (cols - 1) / 2) * K.gap, counterTop + G.height, row === 0 ? G.z + G.depth / 4 : G.z - G.depth / 4];
}

/** Backwards-compatible helper for front-row coordinates. */
export function ballPosition(i: number, n = G.cols): [number, number, number] {
  return slotPosition(0, i, n);
}

// Planar top-down UV-mapped hemispherical sauce cap so diagonal kewpie-mayo
// ribbons drape crisply across the top of each takoyaki ball without polar pinching.
// Every ball wears the same cap, so one geometry is built once and shared (module
// lifetime, like the texture cache) instead of one copy per ball.
let sharedSauceCap: THREE.BufferGeometry | null = null;
function getSauceCapGeometry() {
  if (!sharedSauceCap) sharedSauceCap = createSauceCapGeometry(K.radius * 1.032);
  return sharedSauceCap;
}

function createSauceCapGeometry(radius: number) {
  const geo = new THREE.SphereGeometry(radius, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const maxR = Math.sin(Math.PI * 0.45) * radius;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv.setXY(i, x / (2 * maxR) + 0.5, z / (2 * maxR) + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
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

  const ironBody = useMemo(() => castIronPBR(colors.iron), []);
  const ironDeck = useMemo(() => castIronPBR(colors.ironPlate), []);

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

      {/* Subtle brass front trim, two gas burner control knobs & warm ember heat vents */}
      <mesh position={[0, counterTop + G.height * 0.72, G.z + G.depth / 2 + 0.004]}>
        <boxGeometry args={[G.width - 0.14, 0.012, 0.006]} />
        <meshStandardMaterial color={colors.brass} metalness={0.78} roughness={0.32} />
      </mesh>
      {[-0.58, 0.58].map((kx) => (
        <group key={kx} position={[kx, counterTop + G.height * 0.42, G.z + G.depth / 2 + 0.012]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.022, 0.025, 0.022, 16]} />
            <meshStandardMaterial color="#1f1e22" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.006, 12]} />
            <meshStandardMaterial color={colors.brass} metalness={0.8} roughness={0.28} />
          </mesh>
        </group>
      ))}
      {[-0.2, 0, 0.2].map((vx) => (
        <mesh key={vx} position={[vx, counterTop + G.height * 0.36, G.z + G.depth / 2 + 0.003]}>
          <boxGeometry args={[0.095, 0.016, 0.006]} />
          <meshStandardMaterial color={colors.ember} emissive={colors.ember} emissiveIntensity={1.25} roughness={0.5} />
        </mesh>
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
            done={b.done}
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

function Ball({
  position,
  done,
  seed,
  active = false,
  flippedByChef = false,
  onOver,
  onOut,
  onClick,
}: {
  position: [number, number, number];
  done: boolean;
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
  const flakesRef = useRef<THREE.Group>(null);
  const scaleTarget = useRef(new THREE.Vector3(1, 1, 1));
  const cookedMap = useMemo(() => batterTexture(colors.batterCooked, true), []);
  const rawMap = useMemo(() => batterTexture(colors.batter, false), []);
  const sauceMap = useMemo(() => sauceCapTexture(colors.sauce, colors.mayo, colors.aonori), []);
  const sauceGeo = getSauceCapGeometry();
  const r = K.radius;
  const interactive = Boolean(onClick);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (lift.current) {
      if (flippedByChef && !reduce) {
        const flipPhase = (t % O.flipCycleSeconds) / O.flipCycleSeconds;
        if (flipPhase > 0.5 && flipPhase < 0.86) {
          const u = (flipPhase - 0.5) / 0.36;
          lift.current.position.y = Math.sin(u * Math.PI) * 0.042;
          lift.current.rotation.z = u * Math.PI;
          lift.current.rotation.x = Math.sin(u * Math.PI) * 0.45;
        } else {
          lift.current.position.y = 0;
          lift.current.rotation.z = 0;
          lift.current.rotation.x = 0;
        }
      } else {
        const k = Math.min(1, dt * (reduce ? 60 : 9.5));
        const targetY = active ? K.hoverLift : 0;
        const s = active ? K.hoverScale : 1;
        lift.current.position.y += (targetY - lift.current.position.y) * k;
        lift.current.scale.lerp(scaleTarget.current.set(s, s, s), k);
        const targetRotY = active && !reduce ? Math.sin(t * 2.4) * 0.22 : (seed % 3 - 1) * 0.14;
        const targetRotX = active && !reduce ? 0.14 : 0;
        lift.current.rotation.y += (targetRotY - lift.current.rotation.y) * k;
        lift.current.rotation.x += (targetRotX - lift.current.rotation.x) * k;
      }
    }
    // Gentle curling dance of katsuobushi bonito flakes in the heat.
    if (flakesRef.current && !reduce) {
      flakesRef.current.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(t * 3.1 + seed + idx * 1.9) * 0.26;
        child.rotation.x = 0.25 + Math.cos(t * 2.4 + seed + idx * 1.3) * 0.18;
      });
    }
  });

  return (
    <group position={position}>
      {/* Oiled raised metallic cast-iron cup rim + shadowed interior well */}
      <mesh position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[r * 1.04, 0.011, 10, 28]} />
        <meshStandardMaterial color={colors.ironRim} metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.0035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 1.02, 24]} />
        <meshStandardMaterial color="#141518" roughness={0.75} metalness={0.3} />
      </mesh>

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
        <mesh position={[0, r * 0.5, 0]} castShadow receiveShadow>
          <sphereGeometry args={[r, 32, 24]} />
          <meshStandardMaterial
            map={done ? cookedMap : rawMap}
            roughness={done ? 0.62 : 0.72}
            emissive={active ? "#ff9848" : "#000000"}
            emissiveIntensity={active ? 0.24 : 0}
          />
        </mesh>

        {done && (
          <>
            {/* Glossy brown takoyaki sauce cap with planar-mapped mayo zigzag & aonori */}
            <mesh position={[0, r * 0.5, 0]} geometry={sauceGeo} castShadow>
              <meshStandardMaterial
                map={sauceMap}
                roughness={0.24}
                metalness={0.05}
                emissive={active ? "#ff8b38" : "#000000"}
                emissiveIntensity={active ? 0.14 : 0}
              />
            </mesh>

            {/* Translucent curling katsuobushi (bonito flakes) dancing on top */}
            <group ref={flakesRef} position={[0, r * 1.54, 0]}>
              {[
                [-0.022, 0, 0.01, 0.35],
                [0.02, 0.004, -0.008, -0.42],
                [0.002, 0.008, 0.018, 0.15],
              ].map(([fx, fy, fz, ry], idx) => (
                <mesh key={idx} position={[fx, fy, fz]} rotation={[0.25, ry, 0]}>
                  <planeGeometry args={[0.046, 0.024]} />
                  <meshStandardMaterial
                    color={idx === 1 ? "#e0a372" : colors.bonito}
                    roughness={0.7}
                    transparent
                    opacity={0.9}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              ))}
            </group>
          </>
        )}

        </group>
      </group>
    </group>
  );
}
