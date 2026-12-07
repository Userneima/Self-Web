"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { colors, counterTop, griddle as G, octopusChef as O, takoyaki as K } from "../config";
import { useScene } from "../context";
import { batterPBR, castIronPBR, sauceCapPBR } from "../textures";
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
  const geo = new THREE.SphereGeometry(radius, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.45);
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

let sharedFlakeGeo: THREE.BufferGeometry | null = null;
/** Organic curved & tapered katsuobushi (bonito) flake ribbon geometry. */
export function getBonitoFlakeGeometry() {
  if (sharedFlakeGeo) return sharedFlakeGeo;
  const segsU = 8;
  const segsV = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const len = 0.048;
  const maxW = 0.024;
  for (let i = 0; i <= segsU; i++) {
    const u = i / segsU;
    const x = (u - 0.5) * len;
    const taper = Math.sin(Math.pow(u, 0.85) * Math.PI) * 0.92 + 0.08;
    const archY = Math.sin(u * Math.PI * 1.15) * 0.011 + Math.pow(u, 2.2) * 0.008;
    for (let j = 0; j <= segsV; j++) {
      const v = j / segsV - 0.5;
      const z = v * maxW * taper;
      const edgeCurl = v * v * 0.018 * (0.4 + u);
      positions.push(x, archY + edgeCurl, z);
      uvs.push(u, j / segsV);
    }
  }
  const stride = segsV + 1;
  for (let i = 0; i < segsU; i++) {
    for (let j = 0; j < segsV; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  sharedFlakeGeo = geo;
  return geo;
}

const BONITO_FLAKES: [number, number, number, number, number][] = [
  [-0.022, 0.0, 0.01, 0.35, 1.0],
  [0.02, 0.004, -0.008, -0.42, 0.92],
  [0.002, 0.008, 0.018, 0.15, 0.88],
  [-0.01, 0.006, -0.018, 1.05, 0.78],
  [0.014, 0.002, 0.014, -1.12, 0.8],
];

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

  const ironBody = useMemo(() => castIronPBR(colors.iron), []);
  const ironDeck = useMemo(() => castIronPBR(colors.ironPlate), []);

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
  const spin = useRef<THREE.Group>(null);
  const flakesRef = useRef<THREE.Group>(null);
  const scaleTarget = useRef(new THREE.Vector3(1, 1, 1));
  const cookedPbr = useMemo(() => batterPBR(colors.batterCooked, true), []);
  const rawPbr = useMemo(() => batterPBR(colors.batter, false), []);
  const saucePbr = useMemo(() => sauceCapPBR(colors.sauce, colors.mayo, colors.aonori), []);
  const sauceGeo = getSauceCapGeometry();
  const flakeGeo = getBonitoFlakeGeometry();
  const r = K.radius;
  const interactive = Boolean(onClick);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (lift.current && spin.current) {
      if (flippedByChef && !reduce) {
        const flipPhase = (t % O.flipCycleSeconds) / O.flipCycleSeconds;
        if (flipPhase > 0.34 && flipPhase <= 0.44) {
          // Anticipation nudge as the skewer tip hooks under the side seam
          const u = (flipPhase - 0.34) / 0.10;
          const nudge = Math.sin(u * Math.PI * 0.5);
          lift.current.position.y = -0.002 * nudge;
          lift.current.scale.set(1 + 0.018 * nudge, 1 - 0.025 * nudge, 1 + 0.018 * nudge);
          spin.current.rotation.set(0, 0, nudge * 0.14);
        } else if (flipPhase > 0.44 && flipPhase <= 0.72) {
          // Brisk parabolic hop + eased 180-degree turnover around ball center synced to wrist flick
          const u = (flipPhase - 0.44) / 0.28;
          const easeFlip = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          const arc = 4 * u * (1 - u);
          lift.current.position.y = arc * 0.062;
          lift.current.scale.set(1 - arc * 0.024, 1 + arc * 0.055, 1 - arc * 0.024);
          spin.current.rotation.set(Math.sin(u * Math.PI) * 0.36, 0, 0.14 * (1 - easeFlip) + easeFlip * Math.PI);
        } else if (flipPhase > 0.72 && flipPhase <= 0.86) {
          // Soft damped squash cushion as the ball lands cleanly back into its iron cup
          const u = (flipPhase - 0.72) / 0.14;
          const squash = Math.sin(u * Math.PI) * (1 - u * 0.4);
          lift.current.position.y = Math.max(0, Math.sin(u * Math.PI * 1.35) * 0.004);
          lift.current.scale.set(1 + squash * 0.032, 1 - squash * 0.060, 1 + squash * 0.032);
          spin.current.rotation.set(0, 0, Math.PI);
        } else {
          lift.current.position.y = 0;
          lift.current.scale.set(1, 1, 1);
          spin.current.rotation.set(0, 0, 0);
        }
      } else {
        const k = Math.min(1, dt * (reduce ? 60 : 9.5));
        const targetY = active ? K.hoverLift : 0;
        const rawPulse = !done && !active && !reduce ? 1 + Math.sin(t * 3.2 + seed * 1.4) * 0.012 : 1;
        const s = active ? K.hoverScale : rawPulse;
        lift.current.position.y += (targetY - lift.current.position.y) * k;
        lift.current.scale.lerp(scaleTarget.current.set(s, s, s), k);
        const targetRotY = active && !reduce ? Math.sin(t * 2.4) * 0.22 : (seed % 3 - 1) * 0.14;
        const targetRotX = active && !reduce ? 0.14 : 0;
        spin.current.rotation.y += (targetRotY - spin.current.rotation.y) * k;
        spin.current.rotation.x += (targetRotX - spin.current.rotation.x) * k;
      }
    }
    // Gentle curling dance of katsuobushi bonito flakes in the heat.
    if (flakesRef.current && !reduce) {
      flakesRef.current.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(t * 3.1 + seed + idx * 1.9) * 0.28;
        child.rotation.x = 0.22 + Math.cos(t * 2.4 + seed + idx * 1.3) * 0.2;
      });
    }
  });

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
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[r, 48, 36]} />
              <meshStandardMaterial
                map={done ? cookedPbr.map : rawPbr.map}
                bumpMap={done ? cookedPbr.bumpMap : rawPbr.bumpMap}
                bumpScale={done ? 0.0055 : 0.0035}
                roughnessMap={done ? cookedPbr.roughnessMap : rawPbr.roughnessMap}
                roughness={done ? 0.72 : 0.68}
                emissive={active ? "#ff9848" : "#000000"}
                emissiveIntensity={active ? 0.24 : 0}
              />
            </mesh>

            {done && (
              <>
                {/* Glossy physical takoyaki sauce cap with clearcoat + raised mayo bump relief */}
                <mesh geometry={sauceGeo} castShadow>
                  <meshPhysicalMaterial
                    map={saucePbr.map}
                    bumpMap={saucePbr.bumpMap}
                    bumpScale={0.0045}
                    roughnessMap={saucePbr.roughnessMap}
                    roughness={0.44}
                    metalness={0.04}
                    clearcoat={0.78}
                    clearcoatRoughness={0.16}
                    emissive={active ? "#ff8b38" : "#000000"}
                    emissiveIntensity={active ? 0.14 : 0}
                  />
                </mesh>

                {/* Translucent organically curled katsuobushi (bonito flakes) dancing on top */}
                <group ref={flakesRef} position={[0, r * 1.04, 0]}>
              {BONITO_FLAKES.map(([fx, fy, fz, ry, sc], idx) => (
                <mesh
                  key={idx}
                  geometry={flakeGeo}
                  position={[fx, fy, fz]}
                  rotation={[0.22, ry, 0]}
                  scale={[sc, sc, sc]}
                >
                  <meshStandardMaterial
                    color={idx % 2 === 1 ? "#e0a372" : colors.bonito}
                    roughness={0.68}
                    transparent
                    opacity={0.92}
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
    </group>
  );
}
