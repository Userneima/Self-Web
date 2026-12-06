"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { body, colors, front, noren as N, postTop } from "../config";
import { useScene } from "../context";
import { norenFabricTexture, woodPBR } from "../textures";

// Three indigo aizome linen panels hanging from a wooden rod via cloth loops
// (chichi). Zero characters on the fabric; the lower hem ripples in the breeze.
export default function Noren() {
  const { reduce } = useScene();
  const fabric = useMemo(() => norenFabricTexture(colors.noren, colors.norenHem), []);
  const rodWood = useMemo(() => woodPBR(colors.wood, 2, [2, 1], 67, true), []);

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

      {/* Panels suspended below the rod */}
      <group position={[0, -N.panelHeight / 2 - 0.02, 0]}>
        {xs.map((x, i) => (
          <Panel key={x} x={x} phase={i * 1.35} still={reduce} fabric={fabric} />
        ))}
      </group>
    </group>
  );
}

function Panel({
  x,
  phase,
  still,
  fabric,
}: {
  x: number;
  phase: number;
  still: boolean;
  fabric: THREE.Texture;
}) {
  const geo = useMemo(() => new THREE.PlaneGeometry(N.panelWidth, N.panelHeight, 14, 10), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const mesh = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (still) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const time = clock.elapsedTime;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      // 0 at the top edge, 1 at the bottom: only the lower cloth sways.
      const free = (N.panelHeight / 2 - by) / N.panelHeight;
      const wave =
        Math.sin(time * 1.45 + phase + bx * 3.8) * N.sway +
        Math.sin(time * 2.3 + phase * 1.4 - bx * 2.1) * (N.sway * 0.25);
      pos.setZ(i, wave * free * free);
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
      <mesh ref={mesh} geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={fabric} roughness={0.94} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
