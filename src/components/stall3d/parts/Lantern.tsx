"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, lanterns as L } from "../config";
import { useScene } from "../context";
import { glowTexture } from "../textures";

// A paper lantern: lathe-turned body, dark caps, ribs, its own warm light and
// a soft glow sprite. Sways gently from its hook.
export default function Lantern({ position, phase = 0 }: { position: [number, number, number]; phase?: number }) {
  const { reduce } = useScene();
  const group = useRef<THREE.Group>(null);
  const r = L.radius;
  const h = L.height;

  const profile = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI - Math.PI / 2;
      pts.push(new THREE.Vector2(Math.max(0.06, Math.cos(a) * r), Math.sin(a) * (h / 2)));
    }
    return pts;
  }, [r, h]);
  const glow = useMemo(() => glowTexture("rgba(255,140,70,0.75)"), []);

  useFrame(({ clock }) => {
    if (!group.current || reduce) return;
    group.current.rotation.z = Math.sin(clock.elapsedTime * 1.1 + phase) * THREE.MathUtils.degToRad(L.swayDeg);
  });

  return (
    // The group's origin is the hook, so rotation swings the lantern.
    <group position={[position[0], position[1] + h / 2 + 0.12, position[2]]}>
      <group ref={group}>
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.12, 6]} />
          <meshStandardMaterial color={colors.lanternCap} />
        </mesh>
        <group position={[0, -0.12 - h / 2, 0]}>
          <mesh>
            <latheGeometry args={[profile, 32]} />
            <meshStandardMaterial
              color={colors.lantern}
              emissive={colors.lantern}
              emissiveIntensity={L.glow}
              roughness={0.9}
              transparent
              opacity={0.96}
            />
          </mesh>
          {[-0.3, -0.1, 0.1, 0.3].map((f) => (
            <mesh key={f} position={[0, f * h, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[Math.cos(Math.asin(f * 2)) * r + 0.002, 0.004, 6, 32]} />
              <meshStandardMaterial color="#a8361f" />
            </mesh>
          ))}
          {[1, -1].map((s) => (
            <mesh key={s} position={[0, (s * h) / 2, 0]}>
              <cylinderGeometry args={[0.085, 0.085, 0.05, 20]} />
              <meshStandardMaterial color={colors.lanternCap} roughness={0.6} />
            </mesh>
          ))}
          <pointLight color="#ff9a55" intensity={L.light.intensity} distance={L.light.distance} decay={1.6} />
          <sprite scale={[1.3, 1.3, 1]}>
            <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      </group>
    </group>
  );
}
