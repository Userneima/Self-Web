"use client";

// Smaller pieces around the stall: the front wooden plaque, the wooden cart
// wheel with iron tire, and the handmade splayed-leg yatai stools.

import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import { colors, front, plate as P, stools, wheel as Wh } from "../config";
import { useScene } from "../context";
import { textTexture, woodPBR } from "../textures";

export function FrontPlate() {
  const { t, font, lang } = useScene();
  const frameWood = useMemo(() => woodPBR(colors.woodDark, 3, [1, 1], 89, true), []);
  const face = useMemo(
    () =>
      textTexture({
        aspect: P.width / P.height,
        bg: colors.plate,
        style: "plate",
        border: colors.plateBorder,
        font,
        lines: [
          {
            text: t(P.title),
            size: lang === "zh" ? 124 : 96,
            y: 172,
            color: colors.plateText,
            weight: 600,
            spacing: lang === "zh" ? 12 : 1,
          },
          {
            text: t(P.subtitle),
            size: lang === "zh" ? 48 : 46,
            y: 320,
            color: colors.plateSubText,
            weight: 500,
            spacing: lang === "zh" ? 3 : 0.5,
          },
        ],
      }),
    [t, font, lang],
  );

  return (
    <group position={[0, P.y, front + 0.028]}>
      <RoundedBox args={[P.width + 0.075, P.height + 0.075, 0.036]} radius={0.01} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial map={frameWood.map} bumpMap={frameWood.bumpMap} bumpScale={0.008} roughness={0.74} />
      </RoundedBox>
      <mesh position={[0, 0, 0.019]}>
        <planeGeometry args={[P.width, P.height]} />
        <meshStandardMaterial map={face} roughness={0.78} />
      </mesh>
      {/* Brushed brass rivets in the four corners */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[sx * (P.width / 2 - 0.055), sy * (P.height / 2 - 0.055), 0.022]}>
            <sphereGeometry args={[0.014, 10, 8]} />
            <meshStandardMaterial color={colors.brass} metalness={0.82} roughness={0.28} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Wheel() {
  const rimWood = useMemo(() => woodPBR(colors.woodDark, 4, [2, 1], 93), []);
  const spokeWood = useMemo(() => woodPBR(colors.wood, 2, [1, 1], 95), []);
  const spokes = Array.from({ length: Wh.spokes }, (_, i) => (i / Wh.spokes) * Math.PI);

  return (
    <group position={[Wh.x, Wh.radius, Wh.z]} rotation={[0, Math.PI / 2 - Wh.turn, 0]}>
      {/* Wooden felloe rim */}
      <mesh castShadow receiveShadow>
        <torusGeometry args={[Wh.radius - 0.032, 0.042, 14, 42]} />
        <meshStandardMaterial map={rimWood.map} roughness={0.72} />
      </mesh>
      {/* Forged iron outer tire band */}
      <mesh castShadow>
        <torusGeometry args={[Wh.radius + 0.002, 0.018, 10, 42]} />
        <meshStandardMaterial color={colors.metal} metalness={0.72} roughness={0.38} />
      </mesh>
      {/* Spokes */}
      {spokes.map((a) => (
        <mesh key={a} rotation={[0, 0, a]} castShadow>
          <boxGeometry args={[0.028, (Wh.radius - 0.055) * 2, 0.026]} />
          <meshStandardMaterial map={spokeWood.map} roughness={0.78} />
        </mesh>
      ))}
      {/* Cast-iron axle hub & brass end cap */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.064, 0.068, 0.11, 20]} />
        <meshStandardMaterial color={colors.metal} metalness={0.72} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0, 0.058]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.038, 0.02, 16]} />
        <meshStandardMaterial color={colors.brass} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function Stools() {
  const seatWood = useMemo(() => woodPBR(colors.woodLight, 5, [1, 1], 101, true), []);
  const legWood = useMemo(() => woodPBR(colors.woodLight, 3, [1, 1], 103), []);
  const rungWood = useMemo(() => woodPBR(colors.woodDark, 2, [1, 1], 107), []);

  return (
    <>
      {stools.map((s) => (
        <group key={s.x} position={[s.x, 0, s.z]} rotation={[0, s.yaw, 0]}>
          {/* Rounded chamfered wooden stool seat (layered bevel cylinder) */}
          <mesh position={[0, s.height, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[s.radius, s.radius * 0.96, 0.064, 32]} />
            <meshStandardMaterial
              map={seatWood.map}
              bumpMap={seatWood.bumpMap}
              bumpScale={0.008}
              roughnessMap={seatWood.roughnessMap}
              roughness={0.62}
            />
          </mesh>
          <mesh position={[0, s.height + 0.032, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[s.radius - 0.008, 0.01, 8, 32]} />
            <meshStandardMaterial map={seatWood.map} roughness={0.6} />
          </mesh>

          {/* Four subtly splayed tapered yatai wooden legs */}
          {[0, 1, 2, 3].map((k) => {
            const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
            const dTop = s.radius * 0.56;
            const dMid = s.radius * 0.67;
            const splay = 0.095;
            return (
              <mesh
                key={k}
                position={[Math.cos(a) * dMid, s.height / 2 - 0.01, Math.sin(a) * dMid]}
                rotation={[Math.sin(a) * splay, 0, -Math.cos(a) * splay]}
                castShadow
                receiveShadow
              >
                <cylinderGeometry args={[0.022, 0.028, s.height - 0.01, 10]} />
                <meshStandardMaterial map={legWood.map} roughness={0.74} />
                {/* Darkened foot ferrule */}
                <mesh position={[0, -(s.height - 0.01) / 2 + 0.025, 0]}>
                  <cylinderGeometry args={[0.027, 0.029, 0.045, 10]} />
                  <meshStandardMaterial color={colors.woodDark} roughness={0.82} />
                </mesh>
                {/* Keep top anchor clean */}
                <group position={[0, dTop * 0, 0]} />
              </mesh>
            );
          })}

          {/* Cross-ring footrest */}
          <mesh position={[0, s.height * 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[s.radius * 0.71, 0.013, 8, 28]} />
            <meshStandardMaterial map={rungWood.map} roughness={0.76} />
          </mesh>
        </group>
      ))}
    </>
  );
}
