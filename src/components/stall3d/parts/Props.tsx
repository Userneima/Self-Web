"use client";

// Smaller pieces around the stall: the front wooden plaque, the interactive
// wooden cart wheel with iron tire, and the interactive splayed-leg yatai stools.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, front, plate as P, stoolAnim, stools, wheel as Wh, worksPosters as WP } from "../config";
import { useScene } from "../context";
import { RoundedBox } from "../RoundedBox";
import { type WoodMaps } from "../textures";
import { darkWoodSet, lightWoodSet, stallWoodSet } from "../woodPalette";
import { useHoverCursor } from "../cursor";
import { assetPath } from "@/lib/asset";

const posterUrl = (slide: string, lang: string) => assetPath(`/images/works-poster-${slide}-${lang}.webp`);

export function FrontPlate({ onClick }: { onClick?: () => void }) {
  const { lang, reduce } = useScene();
  const cursor = useHoverCursor();
  const frameWood = useMemo(() => darkWoodSet("color+bump"), []);
  // The first poster drives the first render; the rest load after it and take turns.
  const [face, setFace] = useState<THREE.Texture | null>(null);
  const texs = useRef<(THREE.Texture | null)[]>([]);
  const baseMat = useRef<THREE.MeshStandardMaterial>(null);
  const topMat = useRef<THREE.MeshStandardMaterial>(null);
  const cycle = useRef({ cur: 0, t: 0 });
  useEffect(() => {
    let live = true;
    const loaded: THREE.Texture[] = [];
    texs.current = WP.slides.map(() => null);
    cycle.current = { cur: 0, t: 0 };
    const loader = new THREE.TextureLoader();
    const load = (i: number) =>
      loader.load(posterUrl(WP.slides[i], lang), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        if (!live) return tex.dispose();
        loaded.push(tex);
        texs.current[i] = tex;
        if (i === 0) {
          setFace(tex);
          if (!reduce) for (let j = 1; j < WP.slides.length; j++) load(j);
        }
      });
    load(0);
    return () => {
      live = false;
      loaded.forEach((t) => t.dispose());
    };
  }, [lang, reduce]);

  useFrame((_, dt) => {
    const base = baseMat.current;
    const top = topMat.current;
    if (reduce || !face || !base || !top) return;
    const c = cycle.current;
    c.t += Math.min(dt, 0.1);
    if (c.t < WP.holdSec) return;
    const next = (c.cur + 1) % WP.slides.length;
    const tex = texs.current[next];
    if (!tex) {
      c.t = WP.holdSec; // still downloading: keep the current poster up
      return;
    }
    top.map = tex;
    const a = Math.min(1, (c.t - WP.holdSec) / WP.fadeSec);
    top.opacity = a;
    if (a >= 1) {
      base.map = tex;
      top.opacity = 0;
      c.cur = next;
      c.t = 0;
    }
  });

  return (
    <group
      position={[0, P.y, front + 0.028]}
      onPointerOver={
        onClick
          ? (e) => {
              e.stopPropagation();
              cursor.over();
            }
          : undefined
      }
      onPointerOut={onClick ? () => cursor.out() : undefined}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
    >
      <RoundedBox args={[P.width + 0.075, P.height + 0.075, 0.036]} radius={0.01} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial map={frameWood.map} bumpMap={frameWood.bumpMap} bumpScale={0.008} roughness={0.74} />
      </RoundedBox>
      <mesh position={[0, 0, 0.019]}>
        <planeGeometry args={[P.width, P.height]} />
        {/* Keyed so the shader recompiles once the poster texture arrives. */}
        <meshStandardMaterial ref={baseMat} key={face?.uuid ?? "blank"} map={face} color={face ? "#ffffff" : colors.plate} roughness={0.78} />
      </mesh>
      {/* The next poster fades in on top, then becomes the base. */}
      {face && !reduce && (
        <mesh position={[0, 0, 0.0195]}>
          <planeGeometry args={[P.width, P.height]} />
          <meshStandardMaterial ref={topMat} key={face.uuid} map={face} transparent opacity={0} depthWrite={false} roughness={0.78} />
        </mesh>
      )}
      {/* Brushed brass rivets in the four corners */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[sx * (P.width / 2 - 0.055), sy * (P.height / 2 - 0.055), 0.022]}>
            <sphereGeometry args={[0.014, 10, 8]} />
            <meshStandardMaterial color={colors.brass} metalness={0.82} roughness={0.28} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Wheel() {
  const cursor = useHoverCursor();
  const { reduce } = useScene();
  const spinRef = useRef<THREE.Group>(null);
  const angularVel = useRef(0);
  const rimWood = useMemo(() => darkWoodSet("color", [2, 1]), []);
  const spokeWood = useMemo(() => stallWoodSet([1, 1], "color"), []);
  const spokes = Array.from({ length: Wh.spokes }, (_, i) => (i / Wh.spokes) * Math.PI);

  useFrame((_, dt) => {
    if (!spinRef.current) return;
    if (Math.abs(angularVel.current) > 0.02) {
      spinRef.current.rotation.z -= angularVel.current * dt;
      angularVel.current *= Math.exp(-Wh.clickSpinDecay * dt);
    } else {
      angularVel.current = 0;
    }
  });

  return (
    <group
      position={[Wh.x, Wh.radius, Wh.z]}
      rotation={[0, Math.PI / 2 - Wh.turn, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        cursor.over();
      }}
      onPointerOut={() => {
        cursor.out();
      }}
      onClick={(e) => {
        e.stopPropagation();
        angularVel.current = reduce ? Wh.clickSpinSpeed * 0.25 : Wh.clickSpinSpeed;
      }}
    >
      {/* Invisible hit disc so clicking between spokes still spins the wheel */}
      <mesh visible={false}>
        <circleGeometry args={[Wh.radius * 1.12, 16]} />
      </mesh>

      <group ref={spinRef}>
        {/* Wooden felloe rim */}
        <mesh castShadow receiveShadow>
          <torusGeometry args={[Wh.radius - 0.032, 0.042, 14, 42]} />
          <meshStandardMaterial map={rimWood.map} roughness={0.72} />
        </mesh>
        {/* Forged iron outer tire band */}
        <mesh castShadow>
          <torusGeometry args={[Wh.radius + 0.002, 0.018, 10, 42]} />
          <meshStandardMaterial color={colors.metal} metalness={0.72} roughness={0.38} />
        </mesh>
        {/* Spokes */}
        {spokes.map((a) => (
          <mesh key={a} rotation={[0, 0, a]} castShadow>
            <boxGeometry args={[0.028, (Wh.radius - 0.055) * 2, 0.026]} />
            <meshStandardMaterial map={spokeWood.map} roughness={0.78} />
          </mesh>
        ))}
        {/* Cast-iron axle hub & brass end cap */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.064, 0.068, 0.11, 20]} />
          <meshStandardMaterial color={colors.metal} metalness={0.72} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0, 0.058]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.038, 0.02, 16]} />
          <meshStandardMaterial color={colors.brass} metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

export function Stools() {
  const seatWood = useMemo(() => lightWoodSet([1, 1], "all"), []);
  const legWood = useMemo(() => lightWoodSet([1, 1], "color"), []);
  const rungWood = useMemo(() => darkWoodSet("color"), []);

  return (
    <>
      {stools.map((s) => (
        <StoolItem key={s.x} s={s} seatWood={seatWood} legWood={legWood} rungWood={rungWood} />
      ))}
    </>
  );
}

function StoolItem({
  s,
  seatWood,
  legWood,
  rungWood,
}: {
  s: (typeof stools)[number];
  seatWood: WoodMaps;
  legWood: WoodMaps;
  rungWood: WoodMaps;
}) {
  const cursor = useHoverCursor();
  const { reduce } = useScene();
  const animRef = useRef<THREE.Group>(null);
  const clickStart = useRef<number | null>(null);
  const spinDir = useRef(1);
  const clockRef = useRef(0);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    clockRef.current = t;
    if (!animRef.current) return;

    if (clickStart.current === null) {
      animRef.current.position.y = 0;
      animRef.current.rotation.set(0, s.yaw, 0);
      animRef.current.scale.set(1, 1, 1);
      return;
    }

    const elapsed = t - clickStart.current;
    const dur = stoolAnim.duration;
    if (elapsed >= dur) {
      clickStart.current = null;
      animRef.current.position.y = 0;
      animRef.current.rotation.set(0, s.yaw, 0);
      animRef.current.scale.set(1, 1, 1);
      return;
    }

    const u = elapsed / dur;
    // Playful parabolic hop + full 360° spin + damped landing wobble
    const hopScale = reduce ? 0.3 : 1;
    const hop = Math.sin(u * Math.PI) * stoolAnim.hopHeight * hopScale;
    const spinEase = 1 - Math.pow(1 - u, 3);
    const spin = reduce ? 0 : spinDir.current * spinEase * Math.PI * 2;
    const wobble =
      u > 0.65 && !reduce
        ? Math.sin(((u - 0.65) / 0.35) * Math.PI * 2.5) *
          (1 - (u - 0.65) / 0.35) *
          THREE.MathUtils.degToRad(stoolAnim.wobbleDeg)
        : 0;
    const squash = !reduce && u > 0.72 ? Math.sin(((u - 0.72) / 0.28) * Math.PI) * 0.06 : 0;

    animRef.current.position.y = hop;
    animRef.current.rotation.set(wobble * 0.5, s.yaw + spin, wobble);
    animRef.current.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
  });

  return (
    <group position={[s.x, 0, s.z]}>
      <group
        ref={animRef}
        rotation={[0, s.yaw, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          cursor.over();
        }}
        onPointerOut={() => {
          cursor.out();
        }}
        onClick={(e) => {
          e.stopPropagation();
          spinDir.current = -spinDir.current;
          clickStart.current = clockRef.current;
        }}
      >
        {/* Invisible hit cylinder covering seat and legs for easy clicking/tapping */}
        <mesh position={[0, s.height * 0.54, 0]} visible={false}>
          <cylinderGeometry args={[s.radius * 1.15, s.radius * 1.1, s.height * 1.12, 10]} />
        </mesh>

        {/* Rounded chamfered wooden stool seat (layered bevel cylinder) */}
        <mesh position={[0, s.height, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[s.radius, s.radius * 0.96, 0.064, 32]} />
          <meshStandardMaterial
            map={seatWood.map}
            bumpMap={seatWood.bumpMap}
            bumpScale={0.008}
            roughnessMap={seatWood.roughnessMap}
            roughness={0.62}
          />
        </mesh>
        <mesh position={[0, s.height + 0.032, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[s.radius - 0.008, 0.01, 8, 32]} />
          <meshStandardMaterial map={seatWood.map} roughness={0.6} />
        </mesh>

        {/* Four subtly splayed tapered yatai wooden legs */}
        {[0, 1, 2, 3].map((k) => {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          const dTop = s.radius * 0.56;
          const dMid = s.radius * 0.67;
          const splay = 0.095;
          return (
            <mesh
              key={k}
              position={[Math.cos(a) * dMid, s.height / 2 - 0.01, Math.sin(a) * dMid]}
              rotation={[Math.sin(a) * splay, 0, -Math.cos(a) * splay]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.022, 0.028, s.height - 0.01, 10]} />
              <meshStandardMaterial map={legWood.map} roughness={0.74} />
              {/* Darkened foot ferrule */}
              <mesh position={[0, -(s.height - 0.01) / 2 + 0.025, 0]}>
                <cylinderGeometry args={[0.027, 0.029, 0.045, 10]} />
                <meshStandardMaterial color={colors.woodDark} roughness={0.82} />
              </mesh>
              {/* Keep top anchor clean */}
              <group position={[0, dTop * 0, 0]} />
            </mesh>
          );
        })}

        {/* Cross-ring footrest */}
        <mesh position={[0, s.height * 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[s.radius * 0.71, 0.013, 8, 28]} />
          <meshStandardMaterial map={rungWood.map} roughness={0.76} />
        </mesh>
      </group>
    </group>
  );
}
