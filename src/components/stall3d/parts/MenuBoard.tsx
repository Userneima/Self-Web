"use client";

import { useMemo, useState } from "react";
import * as THREE from "three";
import { colors, menuBoard as M } from "../config";
import { useScene } from "../context";
import { textTexture } from "../textures";
import type { T } from "@/lib/lang";

export type MenuItem = { label: T; href: string };

// An A-frame chalkboard standing to the right of the stall. Each line on it
// is clickable.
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
  // Canvas is 1024 wide; rows are spaced evenly below the title.
  const canvasH = 1024 / aspect;
  const rowY = (i: number) => canvasH * (0.42 + i * 0.17);

  const face = useMemo(
    () =>
      textTexture({
        aspect,
        bg: colors.chalk,
        font,
        dashedRuleY: canvasH * 0.26,
        lines: [
          { text: t(M.title), size: lang === "zh" ? 104 : 96, y: canvasH * 0.15, color: colors.chalkText, weight: 600, spacing: 6 },
          ...items.map((it, i) => ({
            text: t(it.label),
            size: lang === "zh" ? 100 : 90,
            y: rowY(i),
            color: hover === i ? "#f5c26b" : colors.chalkText,
            weight: 500,
            spacing: 4,
          })),
        ],
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, font, lang, items, hover],
  );

  const boardCenterY = M.legHeight - M.height / 2 - 0.12;
  // Row centre in board-local units (board centre = 0).
  const rowLocalY = (i: number) => M.height / 2 - (rowY(i) / canvasH) * M.height;

  return (
    <group position={[M.x, 0, M.z]} rotation={[0, M.rotationY, 0]}>
      {/* Legs: front pair leans forward, back pair leans back. */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * (M.width / 2 + 0.03), M.legHeight / 2, sz * 0.18]}
            rotation={[sz * -0.17, 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.05, M.legHeight, 0.05]} />
            <meshStandardMaterial color={colors.wood} roughness={0.8} />
          </mesh>
        )),
      )}
      <group position={[0, boardCenterY, 0.13]} rotation={[-0.17, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[M.width + 0.08, M.height + 0.08, 0.04]} />
          <meshStandardMaterial color={colors.woodDark} />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <planeGeometry args={[M.width, M.height]} />
          <meshStandardMaterial map={face} roughness={0.95} />
        </mesh>
        {items.map((it, i) => (
          <mesh
            key={it.href}
            position={[0, rowLocalY(i), 0.03]}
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
            <planeGeometry args={[M.width * 0.8, M.height * 0.15]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
