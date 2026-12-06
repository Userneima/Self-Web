"use client";

// Everything around the stall: ground, moon, stars and the steam rising off
// the griddle.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, counterTop, griddle, sky, steam } from "../config";
import { useScene } from "../context";
import { glowTexture, groundTexture } from "../textures";

export function Ground() {
  const tex = useMemo(() => groundTexture("#4a2c3c", colors.sky), []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[40, 64]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
}

export function Moon() {
  const halo = useMemo(() => glowTexture("rgba(246,226,168,0.35)"), []);
  return (
    <group position={sky.moon.position}>
      <mesh>
        <sphereGeometry args={[sky.moon.radius, 32, 24]} />
        <meshBasicMaterial color={colors.moon} toneMapped={false} />
      </mesh>
      <sprite scale={[sky.moon.radius * 7, sky.moon.radius * 7, 1]}>
        <spriteMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

export function Stars() {
  const { reduce } = useScene();
  const mat = useRef<THREE.PointsMaterial>(null);
  const geo = useMemo(() => {
    let s = 42;
    const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const pts = new Float32Array(sky.stars * 3);
    for (let i = 0; i < sky.stars; i++) {
      pts[i * 3] = (rand() - 0.5) * 30;
      pts[i * 3 + 1] = 2.5 + rand() * 9;
      pts[i * 3 + 2] = -8 - rand() * 6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return g;
  }, []);
  useFrame(({ clock }) => {
    if (mat.current && !reduce) mat.current.opacity = 0.6 + Math.sin(clock.elapsedTime * 0.8) * 0.2;
  });
  return (
    <points geometry={geo}>
      <pointsMaterial ref={mat} color="#ffffff" size={0.05} sizeAttenuation transparent opacity={0.7} />
    </points>
  );
}

export function Steam() {
  const { reduce } = useScene();
  const tex = useMemo(() => glowTexture("rgba(255,255,255,0.4)"), []);
  const puffs = useRef<THREE.Sprite[]>([]);
  const seeds = useMemo(
    () => Array.from({ length: steam.puffs }, (_, i) => ({ x: (i / (steam.puffs - 1) - 0.5) * griddle.width * 0.7, offset: i * 0.37 })),
    [],
  );
  const base = counterTop + griddle.height + 0.1;

  useFrame(({ clock }) => {
    seeds.forEach((s, i) => {
      const p = puffs.current[i];
      if (!p) return;
      const life = reduce ? 0.4 : (clock.elapsedTime * 0.35 + s.offset) % 1;
      p.position.set(s.x + Math.sin(life * 6 + i) * 0.06, base + life * steam.height, griddle.z);
      const size = 0.25 + life * 0.5;
      p.scale.set(size, size, 1);
      (p.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.8;
    });
  });

  return (
    <>
      {seeds.map((s, i) => (
        <sprite key={s.x} ref={(el) => void (el && (puffs.current[i] = el))}>
          <spriteMaterial map={tex} transparent depthWrite={false} />
        </sprite>
      ))}
    </>
  );
}
