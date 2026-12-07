"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { colors, ridgeY, signboard as S } from "../config";
import { useScene } from "../context";
import { textTexture, woodPBR } from "../textures";
import { useHoverCursor } from "../cursor";

// The signboard perched above the roof ridge, lit gently at night by a miniature
// hooded brass sign lamp. Clicking it pushes the camera in and opens the resume.
export default function Signboard({ onClick }: { onClick: (at: THREE.Vector3) => void }) {
  const cursor = useHoverCursor();
  const { t, font, signboardFont, lang, reduce, isDay } = useScene();
  const [hover, setHover] = useState(false);
  const group = useRef<THREE.Group>(null);
  const faceMat = useRef<THREE.MeshStandardMaterial>(null);
  const scaleTarget = useRef(new THREE.Vector3(1, 1, 1));
  const y = ridgeY + S.y;
  const aspect = S.width / S.height;
  const canvasH = Math.round(1024 / aspect);
  const displayFont =
    signboardFont === "serif"
      ? font
      : lang === "zh"
        ? '"Ma Shan Zheng", serif'
        : '"Kaushan Script", serif';

  const frameWood = useMemo(() => woodPBR(colors.woodDark, 3, [1.5, 1], 73, true), []);
  const face = useMemo(
    () =>
      textTexture({
        aspect,
        bg: colors.plate,
        style: "plate",
        border: colors.plateBorder,
        font: displayFont,
        seal: lang === "zh" ? { text: "烧", font: displayFont } : undefined,
        lines: [
          {
            text: t(S.title),
            size: lang === "zh" ? 196 : 164,
            y: Math.round(canvasH * 0.52),
            color: colors.plateText,
            weight: 400,
            spacing: lang === "zh" ? 30 : 4,
          },
        ],
      }),
    [aspect, canvasH, t, displayFont, lang],
  );

  useFrame((_, dt) => {
    const step = Math.min(1, dt * 10);
    if (group.current) {
      const k = hover && !reduce ? 1.045 : 1;
      group.current.scale.lerp(scaleTarget.current.set(k, k, k), step);
    }
    if (faceMat.current) {
      const baseEmit = isDay ? 0.02 : 0.18;
      const hoverEmit = isDay ? 0.12 : 0.34;
      const targetEmit = hover ? hoverEmit : baseEmit;
      faceMat.current.emissiveIntensity += (targetEmit - faceMat.current.emissiveIntensity) * step;
    }
  });

  const baseLamp = isDay ? S.dayLampIntensity : S.lampIntensity;

  return (
    <group position={[0, y, S.z]}>
      {/* Two timber mounting posts anchored down onto the ridge */}
      {[-0.48, 0.48].map((x) => (
        <mesh key={x} position={[x, -S.height / 2 - 0.1, -0.025]} castShadow>
          <boxGeometry args={[0.075, 0.28, 0.055]} />
          <meshStandardMaterial map={frameWood.map} roughness={0.78} />
        </mesh>
      ))}

      <group
        ref={group}
        onClick={(e) => {
          e.stopPropagation();
          onClick(new THREE.Vector3(0, y, S.z));
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          cursor.over();
        }}
        onPointerOut={() => {
          setHover(false);
          cursor.out();
        }}
      >
        {/* Chamfered walnut signboard frame */}
        <RoundedBox args={[S.width + S.frame * 2, S.height + S.frame * 2, 0.08]} radius={0.015} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial map={frameWood.map} bumpMap={frameWood.bumpMap} bumpScale={0.008} roughness={0.72} />
        </RoundedBox>

        {/* Corner dark-iron L-plates */}
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sy) => (
            <mesh
              key={`c${sx}${sy}`}
              position={[sx * (S.width / 2 + S.frame * 0.55), sy * (S.height / 2 + S.frame * 0.55), 0.042]}
            >
              <boxGeometry args={[0.06, 0.06, 0.008]} />
              <meshStandardMaterial color={colors.metal} metalness={0.7} roughness={0.38} />
            </mesh>
          )),
        )}

        {/* Warm cream sign face */}
        <mesh position={[0, 0, 0.042]}>
          <planeGeometry args={[S.width, S.height]} />
          <meshStandardMaterial
            ref={faceMat}
            map={face}
            roughness={0.74}
            emissive="#ffe2b0"
            emissiveMap={face}
            emissiveIntensity={isDay ? 0.02 : 0.18}
          />
        </mesh>

        {/* Small hooded gooseneck brass lamp perched above the signboard */}
        <group position={[0, S.height / 2 + S.frame, 0.04]}>
          <mesh position={[0, 0.045, 0.055]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.009, 0.16, 8]} />
            <meshStandardMaterial color={colors.metal} metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.065, 0.14]} rotation={[0.35, 0, 0]}>
            <coneGeometry args={[0.072, 0.045, 18, 1, true]} />
            <meshStandardMaterial color={colors.brass} metalness={0.72} roughness={0.32} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.045, 0.14]}>
            <sphereGeometry args={[0.02, 12, 10]} />
            <meshStandardMaterial
              color="#fff7e2"
              emissive="#ffd180"
              emissiveIntensity={isDay ? 0.12 : 2.0}
            />
          </mesh>
          {baseLamp > 0 && (
            <pointLight
              position={[0, -0.02, 0.2]}
              color="#ffd18c"
              intensity={hover ? baseLamp * 1.45 : baseLamp}
              distance={2.1}
              decay={1.8}
            />
          )}
        </group>
      </group>
    </group>
  );
}
