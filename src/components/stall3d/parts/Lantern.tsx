"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, lanterns as L } from "../config";
import { useScene } from "../context";
import { glowTexture, lanternPaperTextures } from "../textures";
import { useHoverCursor } from "../cursor";

// Authentic Japanese chochin paper lantern: iron hook bracket, warm glowing
// incandescent core fading to vermilion caps (dimmed/unlit in daytime), fine
// bamboo ribs, brass collars, bottom silk tassel, and interactive click swing + flash.
export default function Lantern({ position, phase = 0 }: { position: [number, number, number]; phase?: number }) {
  const cursor = useHoverCursor();
  const { reduce, isDay } = useScene();
  const [hover, setHover] = useState(false);
  const group = useRef<THREE.Group>(null);
  const paperMat = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const haloMat = useRef<THREE.SpriteMaterial>(null);
  const clickStart = useRef<number | null>(null);
  const clickDir = useRef(1);
  const clockRef = useRef(0);
  const r = L.radius;
  const h = L.height;
  const sideSign = position[0] < 0 ? -1 : 1;

  const profile = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI - Math.PI / 2;
      pts.push(new THREE.Vector2(Math.max(0.068, Math.cos(a) * r), Math.sin(a) * (h / 2)));
    }
    return pts;
  }, [r, h]);

  const paper = useMemo(() => lanternPaperTextures(colors.lantern, colors.lanternCore), []);
  const glow = useMemo(() => glowTexture("rgba(255,148,68,0.52)", "rgba(255,216,138,0.72)"), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    clockRef.current = t;

    let swingKickZ = 0;
    let swingKickX = 0;
    let flash = 0;
    if (clickStart.current !== null) {
      const dtClick = t - clickStart.current;
      if (dtClick > 5.2) {
        clickStart.current = null;
      } else {
        const swingAmp = Math.exp(-dtClick * L.clickDecay);
        const freq = 4.6;
        const deg = reduce ? L.clickSwingDeg * 0.25 : L.clickSwingDeg;
        swingKickZ = clickDir.current * Math.sin(dtClick * freq) * swingAmp * THREE.MathUtils.degToRad(deg);
        swingKickX = Math.cos(dtClick * freq * 0.72) * swingAmp * THREE.MathUtils.degToRad(deg * 0.35);
        flash = Math.exp(-dtClick * L.clickFlashDecay) * L.clickFlash;
      }
    }

    if (group.current) {
      const idleZ = reduce ? 0 : Math.sin(t * 1.05 + phase) * THREE.MathUtils.degToRad(L.swayDeg);
      const idleX = reduce ? 0 : Math.cos(t * 0.78 + phase) * THREE.MathUtils.degToRad(L.swayDeg * 0.4);
      group.current.rotation.z = idleZ + swingKickZ;
      group.current.rotation.x = idleX + swingKickX;
    }

    // Very calm warm incandescent breathing at night; unlit in daytime unless clicked.
    const breath = reduce ? 1 : 1 + Math.sin(t * 1.9 + phase) * 0.045 + Math.sin(t * 3.7 + phase) * 0.02;
    const hoverBoost = hover ? 0.16 : 0;
    const baseGlow = isDay ? L.dayGlow : L.glow;
    const baseLight = isDay ? L.light.dayIntensity : L.light.intensity;

    if (paperMat.current) {
      paperMat.current.emissiveIntensity = baseGlow * breath + hoverBoost + flash * 0.95;
    }
    if (lightRef.current) {
      lightRef.current.intensity = baseLight * breath + (isDay ? flash * 1.8 : flash * 2.6) + hoverBoost * 1.2;
    }
    if (haloRef.current && haloMat.current) {
      const baseOpacity = isDay ? 0 : 1;
      const haloOpacity = Math.min(1, baseOpacity + flash * 0.68 + (isDay ? 0 : hoverBoost * 0.4));
      haloMat.current.opacity = haloOpacity;
      haloRef.current.visible = haloOpacity > 0.01;
      const s = 1.55 * (0.97 + breath * 0.03 + flash * 0.28);
      haloRef.current.scale.set(s, s, 1);
    }
  });

  const hookY = position[1] + h / 2 + 0.13;

  return (
    <group position={[position[0], hookY, position[2]]}>
      {/* Wrought-iron bracket bar tying the lantern back to the corner post */}
      <mesh position={[-sideSign * 0.1, 0.012, -0.04]} rotation={[0, sideSign * 0.25, 0]}>
        <boxGeometry args={[0.24, 0.022, 0.022]} />
        <meshStandardMaterial color={colors.metal} metalness={0.75} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.005, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.018, 0.005, 8, 16]} />
        <meshStandardMaterial color={colors.metal} metalness={0.75} roughness={0.4} />
      </mesh>

      {/* Swinging interactive lantern assembly */}
      <group
        ref={group}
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
          clickDir.current = -clickDir.current;
          clickStart.current = clockRef.current;
        }}
      >
        <mesh position={[0, -0.065, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.13, 8]} />
          <meshStandardMaterial color={colors.lanternCap} roughness={0.6} />
        </mesh>

        <group position={[0, -0.13 - h / 2, 0]}>
          {/* Generous invisible hit cylinder for effortless clicks & mobile taps */}
          <mesh visible={false}>
            <cylinderGeometry args={[r * 1.28, r * 1.28, h * 1.25, 10]} />
          </mesh>

          {/* Washi paper lathe body with glowing golden core */}
          <mesh castShadow>
            <latheGeometry args={[profile, 36]} />
            <meshStandardMaterial
              ref={paperMat}
              map={paper.map}
              color={isDay ? colors.lanternDay : "#ffffff"}
              emissive="#ffffff"
              emissiveMap={paper.emissiveMap}
              emissiveIntensity={isDay ? L.dayGlow : L.glow}
              roughness={0.86}
            />
          </mesh>

          {/* Subtle external bamboo ribs */}
          {[-0.32, -0.16, 0, 0.16, 0.32].map((f) => {
            const ribR = Math.cos(Math.asin(Math.max(-0.98, Math.min(0.98, f * 2)))) * r + 0.0025;
            return (
              <mesh key={f} position={[0, f * h, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[ribR, 0.0038, 6, 32]} />
                <meshStandardMaterial color="#7e2310" roughness={0.8} />
              </mesh>
            );
          })}

          {/* Lacquered black wooden top & bottom caps with thin brass trim rings */}
          {[1, -1].map((s) => (
            <group key={s} position={[0, (s * h) / 2, 0]}>
              <mesh>
                <cylinderGeometry args={[0.09, 0.09, 0.048, 24]} />
                <meshStandardMaterial color={colors.lanternCap} roughness={0.45} metalness={0.15} />
              </mesh>
              <mesh position={[0, -s * 0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.092, 0.005, 8, 24]} />
                <meshStandardMaterial color={colors.brass} metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          ))}

          {/* Hanging silk tassel underneath */}
          <mesh position={[0, -h / 2 - 0.058, 0]}>
            <cylinderGeometry args={[0.008, 0.018, 0.085, 10]} />
            <meshStandardMaterial color="#a82c1a" roughness={0.9} />
          </mesh>
          <mesh position={[0, -h / 2 - 0.022, 0]}>
            <sphereGeometry args={[0.014, 10, 8]} />
            <meshStandardMaterial color={colors.brass} metalness={0.75} roughness={0.35} />
          </mesh>

          {/* Warm incandescent light & soft layered glow sprite */}
          <pointLight
            ref={lightRef}
            color="#ff9f50"
            intensity={isDay ? L.light.dayIntensity : L.light.intensity}
            distance={L.light.distance}
            decay={1.65}
          />
          {/* raycast off: the 1.55m halo reaches over the noren and would steal its clicks. */}
          <sprite ref={haloRef} raycast={() => null} scale={[1.55, 1.55, 1]}>
            <spriteMaterial
              ref={haloMat}
              map={glow}
              transparent
              opacity={isDay ? 0 : 1}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>
      </group>
    </group>
  );
}
