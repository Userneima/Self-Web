"use client";

import { useMemo, useState } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { colors, menuBoard as M } from "../config";
import { useScene } from "../context";
import { textTexture, woodPBR } from "../textures";
import type { T } from "@/lib/lang";

export type MenuItem = { label: T; href: string };

// A crafted wooden A-frame chalkboard standing beside the stall, complete with
// wood grain frame, brass hinges, chalk ledge with chalk sticks + felt eraser,
// and clear warm-gold hover feedback on each menu line.
export default function MenuBoard({
  items,
  onSelect,
}: {
  items: MenuItem[];
  onSelect: (href: string, at: THREE.Vector3) => void;
}) {
  const { t, font, lang } = useScene();
  const [hover, setHover] = useState<number | null>(null);
  const aspect = M.width / M.height;
  const canvasH = 1024 / aspect;
  const rowY = (i: number) => canvasH * (0.43 + i * 0.17);

  const legWood = useMemo(() => woodPBR(colors.wood, 3, [1, 1], 79), []);
  const frameWood = useMemo(() => woodPBR(colors.woodDark, 3, [1, 1], 83), []);

  const face = useMemo(
    () =>
      textTexture({
        aspect,
        bg: colors.chalk,
        style: "chalk",
        font,
        dashedRuleY: canvasH * 0.265,
        lines: [
          {
            text: t(M.title),
            size: lang === "zh" ? 104 : 92,
            y: canvasH * 0.155,
            color: colors.chalkText,
            weight: 600,
            spacing: lang === "zh" ? 10 : 8,
          },
          ...items.map((it, i) => ({
            text: t(it.label),
            size: lang === "zh" ? 96 : 84,
            y: rowY(i),
            color: hover === i ? colors.chalkHover : colors.chalkText,
            weight: 500,
            spacing: lang === "zh" ? 6 : 1,
            highlight: hover === i,
          })),
        ],
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, font, lang, items, hover],
  );

  const boardCenterY = M.legHeight - M.height / 2 - 0.14;
  const rowLocalY = (i: number) => M.height / 2 - (rowY(i) / canvasH) * M.height;

  return (
    <group position={[M.x, 0, M.z]} rotation={[0, M.rotationY, 0]}>
      {/* Front & back wooden A-frame legs */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <RoundedBox
            key={`${sx}${sz}`}
            args={[0.054, M.legHeight, 0.054]}
            radius={0.008}
            smoothness={2}
            position={[sx * (M.width / 2 + 0.036), M.legHeight / 2 - 0.02, sz * 0.175]}
            rotation={[sz * -0.17, 0, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={legWood.map} bumpMap={legWood.bumpMap} bumpScale={0.008} roughness={0.78} />
          </RoundedBox>
        )),
      )}

      {/* Top brass hinge collars & side fold-limiter bars */}
      {[-1, 1].map((sx) => (
        <group key={`hinge${sx}`}>
          <mesh position={[sx * (M.width / 2 + 0.036), M.legHeight - 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.014, 0.014, 0.07, 10]} />
            <meshStandardMaterial color={colors.brass} metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[sx * (M.width / 2 + 0.036), 0.44, 0]}>
            <boxGeometry args={[0.015, 0.015, 0.42]} />
            <meshStandardMaterial color={colors.metal} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Tilted front chalkboard assembly */}
      <group position={[0, boardCenterY, 0.13]} rotation={[-0.17, 0, 0]}>
        <RoundedBox args={[M.width + 0.09, M.height + 0.09, 0.048]} radius={0.01} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial map={frameWood.map} bumpMap={frameWood.bumpMap} bumpScale={0.008} roughness={0.76} />
        </RoundedBox>

        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[M.width, M.height]} />
          <meshStandardMaterial map={face} roughness={0.94} />
        </mesh>

        {/* Bottom wooden chalk tray with two tiny chalk sticks & a felt eraser */}
        <group position={[0, -M.height / 2 - 0.03, 0.045]}>
          <RoundedBox args={[M.width + 0.04, 0.032, 0.065]} radius={0.006} smoothness={2} castShadow>
            <meshStandardMaterial map={frameWood.map} roughness={0.78} />
          </RoundedBox>
          {/* White chalk */}
          <mesh position={[-0.22, 0.022, 0.008]} rotation={[0, 0.1, Math.PI / 2]}>
            <cylinderGeometry args={[0.008, 0.008, 0.085, 8]} />
            <meshStandardMaterial color="#f5f1e6" roughness={0.95} />
          </mesh>
          {/* Warm ochre chalk */}
          <mesh position={[-0.11, 0.022, 0.012]} rotation={[0, -0.18, Math.PI / 2]}>
            <cylinderGeometry args={[0.0075, 0.0075, 0.065, 8]} />
            <meshStandardMaterial color="#f5cc7d" roughness={0.95} />
          </mesh>
          {/* Wooden chalkboard eraser */}
          <group position={[0.24, 0.028, 0.006]} rotation={[0, -0.06, 0]}>
            <mesh>
              <boxGeometry args={[0.11, 0.028, 0.038]} />
              <meshStandardMaterial color={colors.woodLight} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.016, 0]}>
              <boxGeometry args={[0.112, 0.01, 0.04]} />
              <meshStandardMaterial color="#3c3a39" roughness={0.98} />
            </mesh>
          </group>
        </group>

        {/* Clickable invisible hit rows */}
        {items.map((it, i) => (
          <mesh
            key={it.href}
            position={[0, rowLocalY(i), 0.035]}
            visible={false}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHover(i);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHover(null);
              document.body.style.cursor = "";
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(it.href, e.point.clone());
            }}
          >
            <planeGeometry args={[M.width * 0.84, M.height * 0.155]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
