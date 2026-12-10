"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { body, colors, front, noren as N, postTop } from "../config";
import { useScene } from "../context";
import { norenFabricTexture } from "../textures";
import { stallWoodSet } from "../woodPalette";
import { useHoverCursor } from "../cursor";
import { GachaScreen } from "./Easter";

// Three bright warm-linen noren panels with traditional Japanese seigaiha waves
// and geometric crests (zero text), softly uplit at night so they read crisply,
// rippling gently in the breeze and fluttering briskly when tapped. On easter-egg
// visits the same space holds an LED screen instead (see Easter.tsx).
export default function Noren({
  screen = false,
  onScreen,
  rolled = false,
}: {
  screen?: boolean;
  onScreen?: (at: THREE.Vector3) => void;
  /** Counter view: the curtains roll up to the rod so they don't cover the chef. */
  rolled?: boolean;
}) {
  const { reduce, isDay } = useScene();
  const roll = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = roll.current;
    if (!g) return;
    const target = rolled ? N.rolledScale : 1;
    g.scale.y += (target - g.scale.y) * Math.min(1, dt * (reduce ? 60 : 5));
    g.visible = g.scale.y > N.rolledScale + 0.02;
  });
  const fabrics = useMemo(() => {
    const side = norenFabricTexture(
      colors.noren,
      colors.norenPattern,
      colors.norenAccent,
      colors.norenGold,
      colors.norenHem,
      0,
    );
    const center = norenFabricTexture(
      colors.noren,
      colors.norenPattern,
      colors.norenAccent,
      colors.norenGold,
      colors.norenHem,
      1,
    );
    return [side, center, side];
  }, []);
  const rodWood = useMemo(() => stallWoodSet([2, 1], "color"), []);

  const total = N.count * N.panelWidth + (N.count - 1) * N.gap;
  const xs = Array.from({ length: N.count }, (_, i) => -total / 2 + N.panelWidth / 2 + i * (N.panelWidth + N.gap));
  const rodY = postTop - 0.115 - N.y;
  const z = front - body.postSize / 2 + 0.075;

  return (
    <group position={[0, rodY, z]}>
      {/* Wooden hanging rod & end brackets */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, total + 0.16, 12]} />
        <meshStandardMaterial map={rodWood.map} roughness={0.72} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (total / 2 + 0.05), 0.015, -0.03]}>
          <boxGeometry args={[0.032, 0.045, 0.07]} />
          <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
        </mesh>
      ))}

      {/* Panels suspended below the rod; the outer group rolls them up from the rod */}
      <group ref={roll}>
      <group position={[0, -N.panelHeight / 2 - 0.02, 0]}>
        {/* Rolled up it is hidden but still hit-testable, so it ignores clicks then. */}
        {screen && onScreen && <GachaScreen width={total} height={N.panelHeight} onOpen={(at) => !rolled && onScreen(at)} />}
        {!screen && xs.map((x, i) => (
          <Panel
            key={x}
            x={x}
            phase={i * 1.35}
            still={reduce}
            isDay={isDay}
            fabric={fabrics[i]}
          />
        ))}
      </group>
      </group>
    </group>
  );
}

function Panel({
  x,
  phase,
  still,
  isDay,
  fabric,
}: {
  x: number;
  phase: number;
  still: boolean;
  isDay: boolean;
  fabric: THREE.Texture;
}) {
  const cursor = useHoverCursor();
  const geo = useMemo(() => new THREE.PlaneGeometry(N.panelWidth, N.panelHeight, 10, 6), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mesh = useRef<THREE.Mesh>(null);
  const clickStart = useRef<number | null>(null);
  const clockRef = useRef(0);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    clockRef.current = time;

    let kick = 0;
    if (clickStart.current !== null) {
      const dt = time - clickStart.current;
      if (dt > 2.2) {
        clickStart.current = null;
      } else {
        kick = Math.exp(-dt * N.clickDecay) * Math.sin(dt * 11) * (still ? N.clickKick * 0.35 : N.clickKick);
      }
    }

    if (still && kick === 0) return;

    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      // 0 at the top edge, 1 at the bottom: only the lower cloth sways.
      const free = (N.panelHeight / 2 - by) / N.panelHeight;
      const idleWave = still
        ? 0
        : Math.sin(time * 1.45 + phase + bx * 3.8) * N.sway +
          Math.sin(time * 2.3 + phase * 1.4 - bx * 2.1) * (N.sway * 0.25);
      const tapWave = kick * Math.cos(bx * 2.4);
      pos.setZ(i, (idleWave + tapWave) * free * free);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  // Three small pale cotton loops (chichi) wrapping the rod at the top of each panel.
  const loopXs = [-N.panelWidth * 0.34, 0, N.panelWidth * 0.34];

  return (
    <group position={[x, 0, 0]}>
      {loopXs.map((lx) => (
        <mesh key={lx} position={[lx, N.panelHeight / 2 + 0.018, 0]}>
          <boxGeometry args={[0.032, 0.042, 0.038]} />
          <meshStandardMaterial color={colors.norenLoop} roughness={0.92} />
        </mesh>
      ))}
      <mesh
        ref={mesh}
        geometry={geo}
        receiveShadow
        onPointerOver={(e) => {
          e.stopPropagation();
          cursor.over();
        }}
        onPointerOut={() => {
          cursor.out();
        }}
        onClick={(e) => {
          e.stopPropagation();
          clickStart.current = clockRef.current;
        }}
      >
        <meshStandardMaterial
          map={fabric}
          emissive={colors.norenGlowNight}
          emissiveMap={fabric}
          emissiveIntensity={isDay ? N.emissiveDay : N.emissiveNight}
          roughness={0.88}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
