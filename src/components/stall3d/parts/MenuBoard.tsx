"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { colors, menuBoard as M } from "../config";
import { useScene } from "../context";
import { RoundedBox } from "../RoundedBox";
import { textTexture } from "../textures";
import { darkWoodSet, stallWoodSet } from "../woodPalette";
import type { T } from "@/lib/lang";
import { useHoverCursor } from "../cursor";
import { HoloBall } from "./Easter";

export type MenuItem = { label: T; href: string };

// A wooden A-frame chalkboard beside the stall. The board itself only carries
// the title; every menu entry is its own wooden tag hanging from a brass nail,
// swaying a little so it reads as something you can touch. Pointing at a tag
// shakes it, lifts it off the board and lights its edge.
export default function MenuBoard({
  items,
  onSelect,
  narrow = false,
  onHoloHint,
}: {
  items: MenuItem[];
  onSelect: (href: string, at: THREE.Vector3) => void;
  narrow?: boolean;
  onHoloHint?: (at: THREE.Vector3) => void;
}) {
  const { t, font, lang } = useScene();
  const [hover, setHover] = useState<number | null>(null);
  const B = narrow ? M.narrow : M;
  const aspect = B.width / B.height;
  const canvasH = 1024 / aspect;

  const legWood = useMemo(() => stallWoodSet([1, 1], "color+bump"), []);
  const frameWood = useMemo(() => darkWoodSet("color+bump"), []);

  const face = useMemo(
    () =>
      textTexture({
        aspect,
        bg: colors.chalk,
        style: "chalk",
        font,
        dashedRuleY: canvasH * B.ruleY,
        lines: [
          {
            text: t(M.title),
            size: lang === "zh" ? B.titleSize.zh : B.titleSize.en,
            y: canvasH * B.titleY,
            color: colors.chalkText,
            weight: 400,
            spacing: lang === "zh" ? 16 : 4,
          },
        ],
      }),
    [aspect, canvasH, t, font, lang, B],
  );

  const boardCenterY = B.legHeight - B.height / 2 - 0.14;

  return (
    <group
      position={narrow ? [M.narrow.x, 0, M.narrow.z] : [M.x, 0, M.z]}
      rotation={[0, narrow ? M.narrow.rotationY : M.rotationY, 0]}
    >
      {onHoloHint && <HoloBall narrow={narrow} onHint={onHoloHint} />}

      {/* Front & back wooden A-frame legs */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <RoundedBox
            key={`${sx}${sz}`}
            args={[0.054, B.legHeight, 0.054]}
            radius={0.008}
            smoothness={2}
            position={[sx * (B.width / 2 + 0.036), B.legHeight / 2 - 0.02, sz * 0.175]}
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
          <mesh position={[sx * (B.width / 2 + 0.036), B.legHeight - 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.014, 0.014, 0.07, 10]} />
            <meshStandardMaterial color={colors.brass} metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[sx * (B.width / 2 + 0.036), 0.44, 0]}>
            <boxGeometry args={[0.015, 0.015, 0.42]} />
            <meshStandardMaterial color={colors.metal} metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* Tilted front chalkboard assembly */}
      <group position={[0, boardCenterY, 0.13]} rotation={[-0.17, 0, 0]}>
        <RoundedBox args={[B.width + 0.09, B.height + 0.09, 0.048]} radius={0.01} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial map={frameWood.map} bumpMap={frameWood.bumpMap} bumpScale={0.008} roughness={0.76} />
        </RoundedBox>

        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[B.width, B.height]} />
          <meshStandardMaterial map={face} roughness={0.94} />
        </mesh>

        {/* Bottom wooden chalk tray with two tiny chalk sticks & a felt eraser */}
        <group position={[0, -B.height / 2 - 0.03, 0.045]}>
          <RoundedBox args={[B.width + 0.04, 0.032, 0.065]} radius={0.006} smoothness={2} castShadow>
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

        {items.map((it, i) => (
          <HangingTag
            key={it.href}
            label={t(it.label)}
            tag={narrow ? M.narrow.tag : M.tag}
            nailX={narrow ? (i - (items.length - 1) / 2) * (M.narrow.tag.width + M.narrow.tagGap) : 0}
            nailY={narrow ? M.narrow.tagNailY : M.tag.firstNailY - i * M.tag.spacing}
            phase={i * 1.9}
            active={hover === i}
            onOver={() => setHover(i)}
            onOut={() => setHover((h) => (h === i ? null : h))}
            onClick={(e) => onSelect(it.href, e.point.clone())}
          />
        ))}
      </group>
    </group>
  );
}

// One menu entry: a brass nail on the board, two strings, and a wooden tag
// that swings from the nail. The pointer target stays still while the tag
// moves, so the hover doesn't flicker as it swings.
function HangingTag({
  label,
  tag: G,
  nailX,
  nailY,
  phase,
  active,
  onOver,
  onOut,
  onClick,
}: {
  label: string;
  tag: typeof M.tag | typeof M.narrow.tag;
  nailX: number;
  nailY: number;
  phase: number;
  active: boolean;
  onOver: () => void;
  onOut: () => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const cursor = useHoverCursor();
  const { font, lang, reduce } = useScene();
  const swing = useRef<THREE.Group>(null);
  const lift = useRef<THREE.Group>(null);
  const edge = useRef<THREE.MeshStandardMaterial>(null);
  const wiggleStart = useRef<number | null>(null);
  const wasActive = useRef(false);

  const face = useMemo(() => {
    const aspect = G.width / G.height;
    const canvasH = 1024 / aspect;
    return textTexture({
      aspect,
      bg: colors.plate,
      style: "plate",
      font,
      border: "rgba(90,55,25,0.55)",
      lines: [
        {
          text: G.arrow ? `${label}  →` : label,
          size: lang === "zh" ? G.textZh : G.textEn,
          y: canvasH * 0.52,
          color: colors.plateText,
          weight: 400,
          spacing: lang === "zh" ? 12 : 2,
        },
      ],
    });
  }, [G, font, label, lang]);

  // Strings run from the nail to two points on the tag's top edge.
  const strings = useMemo(() => {
    return [-1, 1].map((sx) => {
      const from = new THREE.Vector3(0, 0, 0);
      const to = new THREE.Vector3(sx * G.width * 0.32, -G.drop, 0);
      const mid = from.clone().add(to).multiplyScalar(0.5);
      const len = from.distanceTo(to);
      const angle = Math.atan2(to.x - from.x, -(to.y - from.y));
      return { mid, len, angle };
    });
  }, [G.width, G.drop]);

  useFrame(({ clock }, dt) => {
    const now = clock.elapsedTime;
    if (active && !wasActive.current) wiggleStart.current = now;
    wasActive.current = active;

    if (swing.current) {
      let a = reduce ? 0 : Math.sin(now * 1.3 + phase) * THREE.MathUtils.degToRad(G.swayDeg);
      if (!reduce && wiggleStart.current !== null) {
        const t = now - wiggleStart.current;
        a += Math.exp(-t * 4) * Math.sin(t * 16) * THREE.MathUtils.degToRad(G.wiggleDeg);
        if (t > 1.5) wiggleStart.current = null;
      }
      swing.current.rotation.z = a;
    }
    if (lift.current) {
      const k = Math.min(1, dt * (reduce ? 60 : 10));
      lift.current.position.z += ((active ? G.hoverLift : 0) - lift.current.position.z) * k;
      const s = active ? 1.06 : 1;
      lift.current.scale.x += (s - lift.current.scale.x) * k;
      lift.current.scale.y += (s - lift.current.scale.y) * k;
    }
    if (edge.current) {
      const k = Math.min(1, dt * 8);
      edge.current.emissiveIntensity += ((active ? 0.9 : 0) - edge.current.emissiveIntensity) * k;
    }
  });

  const tagY = -G.drop - G.height / 2;

  return (
    <group position={[nailX, nailY, 0.03]}>
      {/* Brass nail */}
      <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.026, 12]} />
        <meshStandardMaterial color={colors.brass} metalness={0.85} roughness={0.28} />
      </mesh>

      {/* Still pointer target covering the tag and its swing */}
      <mesh
        position={[0, tagY, 0.04]}
        visible={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          onOver();
          cursor.over();
        }}
        onPointerOut={() => {
          onOut();
          cursor.out();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick(e);
        }}
      >
        <planeGeometry args={[G.width * 1.1, G.height + G.drop]} />
      </mesh>

      <group ref={swing}>
        <group ref={lift}>
          {strings.map((st, i) => (
            <mesh key={i} position={[st.mid.x, st.mid.y, 0.016]} rotation={[0, 0, st.angle]}>
              <cylinderGeometry args={[0.0035, 0.0035, st.len, 6]} />
              <meshStandardMaterial color="#d9c7a3" roughness={0.9} />
            </mesh>
          ))}
          <group position={[0, tagY, 0.02]}>
            {/* Dark wood edge that glows warm when pointed at */}
            <RoundedBox args={[G.width + 0.03, G.height + 0.03, 0.03]} radius={0.008} smoothness={2} castShadow>
              <meshStandardMaterial ref={edge} color={colors.woodDark} roughness={0.7} emissive="#ffb35c" emissiveIntensity={0} />
            </RoundedBox>
            <mesh position={[0, 0, 0.016]}>
              <planeGeometry args={[G.width, G.height]} />
              <meshStandardMaterial map={face} roughness={0.82} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
