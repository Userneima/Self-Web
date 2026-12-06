"use client";

// Everything around the stall: atmospheric sky dome, day/night stone paving,
// clickable Moon/Sun moving along a time-based arc, daytime clouds, twinkling
// night stars, wispy griddle steam, and gentle night motes.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { colors, counterTop, griddle, lanterns, sky, steam } from "../config";
import { useScene } from "../context";
import {
  glowTexture,
  groundPBR,
  moonTexture,
  skyDomeTexture,
  steamTexture,
  sunTexture,
} from "../textures";
import { getGoldenFactor } from "../timeOfDay";
import { useHoverCursor } from "../cursor";

// Glow sprites are far larger than the body they surround; letting them catch
// raycasts made clicks on the roof or empty sky toggle day/night.
const noRaycast = () => null;

/** Compute the 3D position of the Sun or Moon along the time-of-day arc. */
export function celestialPosition(progress: number, narrow: boolean): [number, number, number] {
  const arc = narrow ? sky.celestial.narrow : sky.celestial.wide;
  const p = Math.max(0, Math.min(1, progress));
  const x = arc.minX + (arc.maxX - arc.minX) * p;
  const arch = Math.pow(Math.max(0, Math.sin(p * Math.PI)), arc.arcPower);
  const y = arc.baseY + arc.arcHeight * arch;
  return [x, y, sky.celestial.z];
}

export function SkyDome() {
  const { isDay, celestialProgress, mode } = useScene();
  // Rounded to 0.05 steps: the golden factor changes every minute around dawn and
  // dusk, and each distinct value would otherwise bake and cache a new canvas texture.
  const golden = Math.round(getGoldenFactor(celestialProgress, mode) * 20) / 20;

  const tex = useMemo(() => {
    if (!isDay) {
      return skyDomeTexture(colors.skyZenithNight, colors.sky, colors.skyHorizonNight);
    }
    const horizon = new THREE.Color(colors.skyHorizonDay)
      .lerp(new THREE.Color(colors.skyGoldenHorizon), golden * sky.goldenHorizonMix)
      .getStyle();
    const mid = new THREE.Color(colors.skyMidDay)
      .lerp(new THREE.Color(colors.skyGoldenHorizon), golden * 0.25)
      .getStyle();
    return skyDomeTexture(colors.skyZenithDay, mid, horizon);
  }, [isDay, golden]);

  return (
    <mesh position={[0, 1.5, 0]} renderOrder={-10}>
      <sphereGeometry args={[36, 16, 10]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} fog={false} toneMapped={false} />
    </mesh>
  );
}

export function Ground() {
  const { isDay } = useScene();
  const nightMaps = useMemo(() => groundPBR(colors.groundCenter, colors.groundEdge, false), []);
  const dayMaps = useMemo(() => groundPBR(colors.groundCenterDay, colors.groundEdgeDay, true), []);
  const maps = isDay ? dayMaps : nightMaps;
  const farColor = isDay ? colors.groundEdgeDay : colors.groundEdge;

  return (
    <group>
      {/* Far horizon ground plane */}
      <mesh position={[0, -0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[46, 48]} />
        <meshStandardMaterial color={farColor} roughness={1} />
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
          roughness={isDay ? 0.94 : 0.9}
          metalness={isDay ? 0.02 : 0.08}
        />
      </mesh>
    </group>
  );
}

export function CelestialBody({
  narrow = false,
  onToggle,
}: {
  narrow?: boolean;
  onToggle: () => void;
}) {
  const cursor = useHoverCursor();
  const { isDay, celestialProgress, reduce } = useScene();
  const [hover, setHover] = useState(false);
  const orbRef = useRef<THREE.Group>(null);
  const raysRef = useRef<THREE.Group>(null);
  const scaleTarget = useRef(new THREE.Vector3(1, 1, 1));

  const moonSurface = useMemo(() => moonTexture(colors.moon), []);
  const sunSurface = useMemo(() => sunTexture(colors.sunCore, colors.sun, colors.sunRim), []);
  const moonInnerHalo = useMemo(() => glowTexture("rgba(252,232,175,0.28)", "rgba(255,244,210,0.45)"), []);
  const moonOuterHalo = useMemo(() => glowTexture("rgba(182,204,255,0.12)"), []);
  const sunInnerHalo = useMemo(
    () => glowTexture("rgba(255,214,102,0.52)", "rgba(255,248,200,0.78)", "rgba(255,220,115,0)"),
    [],
  );
  const sunOuterHalo = useMemo(
    () => glowTexture("rgba(255,210,108,0.24)", "rgba(255,228,145,0.34)", "rgba(255,216,120,0)"),
    [],
  );

  const pos = celestialPosition(celestialProgress, narrow);
  const radius = narrow ? sky.celestial.radiusNarrow : sky.celestial.radius;

  // The arcs are tuned for a desktop and a phone; on in-between shapes (a portrait
  // iPad is ~0.75) the camera shows less sky above the stall and the peak left the
  // screen. Each frame, pull the body down just enough that its top edge stays
  // a margin below the viewport top.
  const { camera, size } = useThree();
  const placeRef = useRef<THREE.Group>(null);
  const probe = useRef(new THREE.Vector3());

  useFrame(({ clock }, dt) => {
    if (placeRef.current) {
      const marginNdc = (2 * sky.celestial.topMarginPx) / size.height;
      const top = radius * 1.25;
      let y = pos[1];
      for (let i = 0; i < 24; i++) {
        probe.current.set(pos[0], y + top, pos[2]).project(camera);
        if (probe.current.y <= 1 - marginNdc) break;
        y -= 0.05;
      }
      // Compare against the live position: a re-render resets it to the unclamped pos.
      const p = placeRef.current.position;
      if (p.y !== y || p.x !== pos[0]) p.set(pos[0], y, pos[2]);
    }
    const step = Math.min(1, dt * 10);
    if (orbRef.current) {
      const k = hover ? 1.12 : 1;
      orbRef.current.scale.lerp(scaleTarget.current.set(k, k, k), step);
    }
    if (raysRef.current && !reduce && isDay) {
      raysRef.current.rotation.z = clock.elapsedTime * 0.18;
    }
  });

  return (
    <group ref={placeRef} position={pos}>
      <group
        ref={orbRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          cursor.over();
        }}
        onPointerOut={() => {
          setHover(false);
          cursor.out();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
      >
        {/* Generous invisible hit sphere so tapping the Moon/Sun on mobile or desktop always lands */}
        <mesh visible={false}>
          <sphereGeometry args={[radius * sky.celestial.hitScale, 12, 10]} />
        </mesh>

        {/* Moon (night) or Sun (day) sphere */}
        <mesh rotation={[0.2, -0.4, 0]}>
          <sphereGeometry args={[radius, 36, 28]} />
          <meshBasicMaterial map={isDay ? sunSurface : moonSurface} toneMapped={false} fog={false} />
        </mesh>

        {/* Subtle geometric sunbeams around the daytime Sun */}
        {isDay && (
          <group ref={raysRef} position={[0, 0, -0.02]}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              const len = i % 2 === 0 ? radius * 0.45 : radius * 0.3;
              const dist = radius * 1.2 + len * 0.5;
              return (
                <mesh key={i} position={[Math.cos(a) * dist, Math.sin(a) * dist, 0]} rotation={[0, 0, a - Math.PI / 2]}>
                  <planeGeometry args={[radius * 0.14, len]} />
                  <meshBasicMaterial
                    color={colors.sun}
                    transparent
                    opacity={hover ? 0.92 : 0.72}
                    depthWrite={false}
                    toneMapped={false}
                    fog={false}
                  />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Inner & outer soft atmospheric halos */}
        <sprite raycast={noRaycast} scale={[radius * (isDay ? 3.8 : 5.2), radius * (isDay ? 3.8 : 5.2), 1]}>
          <spriteMaterial
            map={isDay ? sunInnerHalo : moonInnerHalo}
            transparent
            opacity={hover ? 1 : 0.88}
            depthWrite={false}
            fog={false}
            blending={isDay ? THREE.NormalBlending : THREE.AdditiveBlending}
          />
        </sprite>
        <sprite raycast={noRaycast} scale={[radius * (isDay ? 6.6 : 10.5), radius * (isDay ? 6.6 : 10.5), 1]}>
          <spriteMaterial
            map={isDay ? sunOuterHalo : moonOuterHalo}
            transparent
            opacity={hover ? 0.92 : 0.76}
            depthWrite={false}
            fog={false}
            blending={isDay ? THREE.NormalBlending : THREE.AdditiveBlending}
          />
        </sprite>
      </group>
    </group>
  );
}

/** Soft stylized puffy clouds floating high behind the stall during daytime. */
export function DayClouds() {
  const { isDay, reduce } = useScene();
  const refs = useRef<THREE.Group[]>([]);

  useFrame(({ clock }) => {
    if (!isDay || reduce) return;
    const t = clock.elapsedTime;
    sky.clouds.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      g.position.x = c.x + Math.sin(t * c.speed + i * 2.1) * 0.65;
    });
  });

  if (!isDay) return null;

  return (
    <group>
      {sky.clouds.map((c, i) => (
        <group
          key={i}
          ref={(el) => void (el && (refs.current[i] = el))}
          position={[c.x, c.y, c.z]}
          scale={c.scale}
        >
          {[
            [-0.48, -0.04, 0, 0.38],
            [-0.12, 0.1, 0.04, 0.48],
            [0.34, 0.04, 0, 0.42],
            [0.64, -0.06, -0.02, 0.3],
          ].map(([px, py, pz, r], j) => (
            <mesh key={j} position={[px, py, pz]} scale={[1.25, 0.72, 0.65]}>
              <sphereGeometry args={[r, 16, 12]} />
              <meshBasicMaterial color={colors.cloudDay} transparent opacity={0.78} depthWrite={false} fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function Stars() {
  const { reduce, isDay } = useScene();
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
  useEffect(
    () => () => {
      geoA.dispose();
      geoB.dispose();
    },
    [geoA, geoB],
  );

  useFrame(({ clock }) => {
    if (reduce || isDay) return;
    const t = clock.elapsedTime;
    if (matA.current) matA.current.opacity = 0.58 + Math.sin(t * 0.85) * 0.22;
    if (matB.current) matB.current.opacity = 0.52 + Math.sin(t * 1.15 + 2.1) * 0.25;
  });

  if (isDay) return null;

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
  const { reduce, isDay } = useScene();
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
    const opacityScale = isDay ? 0.48 : 0.62;
    seeds.forEach((s, i) => {
      const p = puffs.current[i];
      if (!p) return;
      const life = reduce ? 0.42 : (t * s.speed + s.offset) % 1;
      const driftX = Math.sin(life * 5.2 + i * 1.4) * 0.075 + life * 0.04;
      p.position.set(s.x + driftX, base + life * steam.height, s.z);
      const size = 0.24 + life * 0.56;
      p.scale.set(size, size * 1.12, 1);
      const mat = p.material as THREE.SpriteMaterial;
      mat.opacity = Math.sin(life * Math.PI) * opacityScale;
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
  const { reduce, isDay } = useScene();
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
    if (isDay) return;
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

  if (isDay) return null;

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
