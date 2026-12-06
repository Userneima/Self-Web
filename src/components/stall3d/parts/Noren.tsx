"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { body, colors, front, noren as N, postTop } from "../config";
import { useScene } from "../context";

// Three cloth panels hanging under the front beam. The bottom edge sways.
export default function Noren() {
  const { reduce } = useScene();
  const total = N.count * N.panelWidth + (N.count - 1) * N.gap;
  const xs = Array.from({ length: N.count }, (_, i) => -total / 2 + N.panelWidth / 2 + i * (N.panelWidth + N.gap));
  const top = postTop - 0.1 - N.y;

  return (
    <group position={[0, top - N.panelHeight / 2, front - body.postSize / 2 + 0.07]}>
      {xs.map((x, i) => (
        <Panel key={x} x={x} phase={i * 1.3} still={reduce} />
      ))}
    </group>
  );
}

function Panel({ x, phase, still }: { x: number; phase: number; still: boolean }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(N.panelWidth, N.panelHeight, 12, 8), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const mesh = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (still) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const time = clock.elapsedTime;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      // 0 at the top edge, 1 at the bottom: only the lower cloth moves.
      const free = (N.panelHeight / 2 - by) / N.panelHeight;
      pos.setZ(i, Math.sin(time * 1.6 + phase + bx * 4) * N.sway * free * free);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <mesh ref={mesh} geometry={geo} position={[x, 0, 0]} castShadow>
      <meshStandardMaterial color={colors.noren} roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
  );
}
