"use client";

// Smaller pieces around the stall: the front plate, the cart wheel and the
// stools. Each reads its own block in config.ts.

import { useMemo } from "react";
import { colors, front, plate as P, stools, wheel as Wh } from "../config";
import { useScene } from "../context";
import { textTexture, woodTexture } from "../textures";

export function FrontPlate() {
  const { t, font, lang } = useScene();
  const face = useMemo(
    () =>
      textTexture({
        aspect: P.width / P.height,
        bg: colors.plate,
        font,
        lines: [
          { text: t(P.title), size: lang === "zh" ? 130 : 100, y: 175, color: colors.plateText, weight: 700, spacing: lang === "zh" ? 10 : 2 },
          { text: t(P.subtitle), size: 52, y: 330, color: colors.plateText, weight: 500, spacing: 4 },
        ],
      }),
    [t, font, lang],
  );
  return (
    <group position={[0, P.y, front + 0.03]}>
      <mesh castShadow>
        <boxGeometry args={[P.width + 0.06, P.height + 0.06, 0.03]} />
        <meshStandardMaterial color={colors.woodDark} />
      </mesh>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[P.width, P.height]} />
        <meshStandardMaterial map={face} roughness={0.8} />
      </mesh>
      {/* Nails in the corners */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[sx * (P.width / 2 - 0.05), sy * (P.height / 2 - 0.05), 0.02]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#6b6b70" metalness={0.8} roughness={0.3} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Wheel() {
  const spokes = Array.from({ length: Wh.spokes }, (_, i) => (i / Wh.spokes) * Math.PI);
  return (
    <group position={[Wh.x, Wh.radius, Wh.z]} rotation={[0, Math.PI / 2 - Wh.turn, 0]}>
      <mesh castShadow>
        <torusGeometry args={[Wh.radius - 0.03, 0.04, 12, 40]} />
        <meshStandardMaterial color={colors.woodDark} roughness={0.7} />
      </mesh>
      <mesh>
        <torusGeometry args={[Wh.radius, 0.018, 8, 40]} />
        <meshStandardMaterial color={colors.metal} metalness={0.7} roughness={0.4} />
      </mesh>
      {spokes.map((a) => (
        <mesh key={a} rotation={[0, 0, a]}>
          <boxGeometry args={[0.03, (Wh.radius - 0.05) * 2, 0.025]} />
          <meshStandardMaterial color={colors.wood} roughness={0.8} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.1, 16]} />
        <meshStandardMaterial color={colors.metal} metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function Stools() {
  const top = useMemo(() => woodTexture(colors.woodLight, 5, [1, 1], 23), []);
  return (
    <>
      {stools.map((s) => (
        <group key={s.x} position={[s.x, 0, s.z]}>
          <mesh position={[0, s.height, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[s.radius, s.radius, 0.07, 28]} />
            <meshStandardMaterial map={top} roughness={0.7} />
          </mesh>
          {[0, 1, 2, 3].map((k) => {
            const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
            const d = s.radius * 0.62;
            return (
              <mesh key={k} position={[Math.cos(a) * d, s.height / 2, Math.sin(a) * d]} castShadow>
                <cylinderGeometry args={[0.025, 0.03, s.height, 8]} />
                <meshStandardMaterial color={colors.woodLight} roughness={0.75} />
              </mesh>
            );
          })}
          <mesh position={[0, s.height * 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[s.radius * 0.62, 0.012, 6, 24]} />
            <meshStandardMaterial color={colors.woodDark} />
          </mesh>
        </group>
      ))}
    </>
  );
}
