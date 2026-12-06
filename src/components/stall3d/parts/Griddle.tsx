"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, counterTop, griddle as G, takoyaki as K } from "../config";
import { useScene } from "../context";
import { sauceTexture } from "../textures";

export type BallInfo = { done: boolean; label: string };

/** Where front-row ball `i` of `n` sits (bottom of the ball, on the iron). */
export function ballPosition(i: number, n: number): [number, number, number] {
  return [(i - (n - 1) / 2) * K.gap, counterTop + G.height, G.z + G.depth / 4];
}

// The iron griddle with two rows of takoyaki. The back row is decoration; the
// front row is one ball per entry in `balls` (projects plus raw ones at the
// ends), and those react to hover and click.
export default function Griddle({
  balls,
  hover,
  onHover,
  onSelect,
}: {
  balls: BallInfo[];
  hover: number | null;
  onHover: (i: number | null) => void;
  onSelect: (i: number, at: THREE.Vector3) => void;
}) {
  const surface = counterTop + G.height;
  const backZ = G.z - G.depth / 4;
  const xsBack = Array.from({ length: G.backRow }, (_, i) => (i - (G.backRow - 1) / 2) * K.gap);

  return (
    <group>
      {/* Iron body and a thin raised rim. */}
      <mesh position={[0, counterTop + G.height / 2, G.z]} castShadow receiveShadow>
        <boxGeometry args={[G.width, G.height, G.depth]} />
        <meshStandardMaterial color={colors.iron} metalness={0.7} roughness={0.45} />
      </mesh>
      <mesh position={[0, surface + 0.002, G.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[G.width - 0.08, G.depth - 0.08]} />
        <meshStandardMaterial color="#232327" metalness={0.5} roughness={0.55} />
      </mesh>

      {xsBack.map((x) => (
        <Ball key={`b${x}`} position={[x, surface, backZ]} done={false} />
      ))}
      {balls.map((b, i) => {
        const at = ballPosition(i, balls.length);
        return (
        <Ball
          key={`f${i}`}
          position={at}
          done={b.done}
          active={hover === i}
          onOver={() => onHover(i)}
          onOut={() => onHover(null)}
          onClick={() => onSelect(i, new THREE.Vector3(...at))}
        />
        );
      })}
    </group>
  );
}

function Ball({
  position,
  done,
  active = false,
  onOver,
  onOut,
  onClick,
}: {
  position: [number, number, number];
  done: boolean;
  active?: boolean;
  onOver?: () => void;
  onOut?: () => void;
  onClick?: () => void;
}) {
  const { reduce } = useScene();
  const lift = useRef<THREE.Group>(null);
  const sauce = useMemo(() => sauceTexture(colors.sauce, colors.mayo, colors.aonori), []);
  const r = K.radius;
  const interactive = Boolean(onClick);

  useFrame((_, dt) => {
    if (!lift.current) return;
    const k = Math.min(1, dt * (reduce ? 60 : 9));
    const targetY = active ? K.hoverLift : 0;
    const s = active ? K.hoverScale : 1;
    lift.current.position.y += (targetY - lift.current.position.y) * k;
    lift.current.scale.lerp(new THREE.Vector3(s, s, s), k);
  });

  return (
    <group position={position}>
      {/* The cup in the iron the ball sits in. */}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 1.12, 24]} />
        <meshStandardMaterial color="#09090a" roughness={0.9} />
      </mesh>
      <group
        ref={lift}
        onPointerOver={
          interactive
            ? (e) => {
                e.stopPropagation();
                onOver?.();
                document.body.style.cursor = "pointer";
              }
            : undefined
        }
        onPointerOut={
          interactive
            ? () => {
                onOut?.();
                document.body.style.cursor = "";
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
        <mesh position={[0, r * 0.45, 0]} castShadow>
          <sphereGeometry args={[r, 32, 24]} />
          <meshStandardMaterial
            color={done ? colors.batterDark : colors.batter}
            roughness={0.75}
            emissive={active ? "#ff9a4a" : "#000000"}
            emissiveIntensity={active ? 0.25 : 0}
          />
        </mesh>
        {done && (
          // Sauce cap: the top part of a slightly larger sphere.
          <mesh position={[0, r * 0.45, 0]}>
            <sphereGeometry args={[r * 1.03, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
            <meshStandardMaterial map={sauce} roughness={0.35} />
          </mesh>
        )}
        {/* Bigger invisible target so small balls are easy to hit. */}
        {interactive && (
          <mesh position={[0, r * 0.6, 0]} visible={false}>
            <sphereGeometry args={[r * 1.5, 8, 8]} />
          </mesh>
        )}
      </group>
    </group>
  );
}
