"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, ridgeY, signboard as S } from "../config";
import { useScene } from "../context";
import { textTexture } from "../textures";

// The signboard on the roof ridge. Clicking it opens the resume.
export default function Signboard({ onClick }: { onClick: (at: THREE.Vector3) => void }) {
  const { t, font, lang, reduce } = useScene();
  const [hover, setHover] = useState(false);
  const group = useRef<THREE.Group>(null);
  const y = ridgeY + S.y;

  const face = useMemo(
    () =>
      textTexture({
        aspect: S.width / S.height,
        bg: colors.plate,
        font,
        lines: [
          { text: t(S.title), size: lang === "zh" ? 150 : 120, y: 130, color: colors.plateText, weight: 700, spacing: lang === "zh" ? 18 : 4 },
          { text: t(S.subtitle), size: lang === "zh" ? 44 : 40, y: 262, color: colors.plateText, weight: 500, spacing: 2 },
        ],
      }),
    [t, font, lang],
  );

  useFrame((_, dt) => {
    if (!group.current) return;
    const k = hover && !reduce ? 1.04 : 1;
    group.current.scale.lerp(new THREE.Vector3(k, k, k), Math.min(1, dt * 10));
  });

  return (
    <group position={[0, y, S.z]}>
      {/* Two short legs down to the ridge. */}
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[x, -S.height / 2 - 0.08, -0.03]}>
          <boxGeometry args={[0.07, 0.24, 0.05]} />
          <meshStandardMaterial color={colors.woodDark} />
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
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = "";
        }}
      >
        {/* Frame */}
        <mesh castShadow>
          <boxGeometry args={[S.width + S.frame * 2, S.height + S.frame * 2, 0.07]} />
          <meshStandardMaterial color={colors.woodDark} roughness={0.7} />
        </mesh>
        {/* Face */}
        <mesh position={[0, 0, 0.037]}>
          <planeGeometry args={[S.width, S.height]} />
          <meshStandardMaterial map={face} roughness={0.8} emissive="#ffffff" emissiveMap={face} emissiveIntensity={0.08} />
        </mesh>
      </group>
    </group>
  );
}
