"use client";

// Everything around the stall: stone-paved ground, painted moon, two-tone
// twinkling stars, wispy griddle steam and subtle warm night motes.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, counterTop, griddle, lanterns, sky, steam } from "../config";
import { useScene } from "../context";
import { glowTexture, groundPBR, moonTexture, steamTexture } from "../textures";

export function Ground() {
  const maps = useMemo(() => groundPBR(colors.groundCenter, colors.groundEdge), []);
  return (
    <group>
      {/* Far twilight horizon plane */}
      <mesh position={[0, -0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[46, 48]} />
        <meshStandardMaterial color={colors.groundEdge} roughness={1} />
      </mesh>
      {/* Crisp human-scale stone-paved pad right beneath the stall, smoothly feathered into the horizon */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[7.4, 64]} />
        <meshStandardMaterial
          map={maps.map}
          bumpMap={maps.bumpMap}
          bumpScale={0.014}
          roughnessMap={maps.roughnessMap}
          alphaMap={maps.alphaMap}
          transparent
          depthWrite={false}
          roughness={0.9}
          metalness={0.08}
        />
      </mesh>
    </group>
  );
}

export function Moon({ narrow = false }: { narrow?: boolean }) {
  const surface = useMemo(() => moonTexture(colors.moon), []);
  const innerHalo = useMemo(() => glowTexture("rgba(252,232,175,0.28)", "rgba(255,244,210,0.45)"), []);
  const outerHalo = useMemo(() => glowTexture("rgba(182,204,255,0.12)"), []);
  const pos = narrow ? sky.moon.narrowPosition : sky.moon.position;

  return (
    <group position={pos}>
      <mesh rotation={[0.2, -0.4, 0]}>
        <sphereGeometry args={[sky.moon.radius, 36, 28]} />
        <meshBasicMaterial map={surface} toneMapped={false} />
      </mesh>
      <sprite scale={[sky.moon.radius * 5.2, sky.moon.radius * 5.2, 1]}>
        <spriteMaterial map={innerHalo} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite scale={[sky.moon.radius * 10.5, sky.moon.radius * 10.5, 1]}>
        <spriteMaterial map={outerHalo} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
}

export function Stars() {
  const { reduce } = useScene();
  const matA = useRef<THREE.PointsMaterial>(null);
  const matB = useRef<THREE.PointsMaterial>(null);

  const [geoA, geoB] = useMemo(() => {
    let s = 42;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const half = Math.floor(sky.stars / 2);
    const makeLayer = (count: number) => {
      const pts = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pts[i * 3] = (rand() - 0.5) * 32;
        pts[i * 3 + 1] = 2.6 + rand() * 9.5;
        pts[i * 3 + 2] = -8.5 - rand() * 7;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
      return g;
    };
    return [makeLayer(half), makeLayer(sky.stars - half)];
  }, []);

  useFrame(({ clock }) => {
    if (reduce) return;
    const t = clock.elapsedTime;
    if (matA.current) matA.current.opacity = 0.58 + Math.sin(t * 0.85) * 0.22;
    if (matB.current) matB.current.opacity = 0.52 + Math.sin(t * 1.15 + 2.1) * 0.25;
  });

  return (
    <>
      <points geometry={geoA}>
        <pointsMaterial ref={matA} color="#fff4dc" size={0.055} sizeAttenuation transparent opacity={0.72} />
      </points>
      <points geometry={geoB}>
        <pointsMaterial ref={matB} color="#cbd9ff" size={0.04} sizeAttenuation transparent opacity={0.62} />
      </points>
    </>
  );
}

export function Steam() {
  const { reduce } = useScene();
  const tex = useMemo(() => steamTexture(), []);
  const puffs = useRef<THREE.Sprite[]>([]);
  const seeds = useMemo(
    () =>
      Array.from({ length: steam.puffs }, (_, i) => ({
        x: (i / (steam.puffs - 1) - 0.5) * griddle.width * 0.68,
        z: griddle.z + ((i % 3) - 1) * 0.1,
        offset: (i * 0.31) % 1,
        speed: 0.26 + (i % 3) * 0.04,
      })),
    [],
  );
  const base = counterTop + griddle.height + 0.11;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    seeds.forEach((s, i) => {
      const p = puffs.current[i];
      if (!p) return;
      const life = reduce ? 0.42 : (t * s.speed + s.offset) % 1;
      const driftX = Math.sin(life * 5.2 + i * 1.4) * 0.075 + life * 0.04;
      p.position.set(s.x + driftX, base + life * steam.height, s.z);
      const size = 0.24 + life * 0.56;
      p.scale.set(size, size * 1.12, 1);
      const mat = p.material as THREE.SpriteMaterial;
      mat.opacity = Math.sin(life * Math.PI) * 0.62;
      mat.rotation = (i % 2 ? 1 : -1) * life * 0.45;
    });
  });

  return (
    <>
      {seeds.map((s, i) => (
        <sprite key={i} ref={(el) => void (el && (puffs.current[i] = el))}>
          <spriteMaterial map={tex} transparent depthWrite={false} />
        </sprite>
      ))}
    </>
  );
}

/** Gentle warm night motes drifting around the lanterns and upper stall. */
export function NightEmbers() {
  const { reduce } = useScene();
  const tex = useMemo(() => glowTexture("rgba(255,196,120,0.65)", "rgba(255,238,195,0.95)"), []);
  const refs = useRef<THREE.Sprite[]>([]);
  const seeds = useMemo(() => {
    let s = 311;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: sky.embers }, (_, i) => {
      const anchor = lanterns.positions[i % lanterns.positions.length];
      return {
        ax: anchor[0] + (rand() - 0.5) * 1.4,
        ay: anchor[1] - 0.35 + rand() * 0.9,
        az: anchor[2] + (rand() - 0.5) * 0.8,
        ampX: 0.08 + rand() * 0.14,
        ampY: 0.12 + rand() * 0.2,
        speed: 0.35 + rand() * 0.4,
        phase: rand() * Math.PI * 2,
        size: 0.028 + rand() * 0.025,
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    seeds.forEach((s, i) => {
      const sp = refs.current[i];
      if (!sp) return;
      if (reduce) {
        sp.position.set(s.ax, s.ay, s.az);
        (sp.material as THREE.SpriteMaterial).opacity = 0.35;
        return;
      }
      sp.position.set(
        s.ax + Math.sin(t * s.speed + s.phase) * s.ampX,
        s.ay + Math.cos(t * s.speed * 0.8 + s.phase) * s.ampY,
        s.az + Math.sin(t * s.speed * 0.6 + s.phase * 1.7) * 0.06,
      );
      (sp.material as THREE.SpriteMaterial).opacity = 0.22 + (0.5 + 0.5 * Math.sin(t * 1.4 + s.phase)) * 0.42;
    });
  });

  return (
    <>
      {seeds.map((s, i) => (
        <sprite key={i} ref={(el) => void (el && (refs.current[i] = el))} scale={[s.size, s.size, 1]}>
          <spriteMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ))}
    </>
  );
}
