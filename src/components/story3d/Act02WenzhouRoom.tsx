"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type RainDrop = {
  x: number;
  y: number;
  z: number;
  len: number;
  speed: number;
};

/** Generate damp slate-blue plaster texture for the rainy Wenzhou room walls. */
function makeDampPlasterTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#192232";
  ctx.fillRect(0, 0, size, size);

  // Subtle damp mottling near bottom and corners
  for (let i = 0; i < 65; i++) {
    const x = ((i * 193 + 37) % size);
    const y = ((i * 271 + 83) % size);
    const r = 34 + (i % 52);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const dark = i % 2 === 0;
    g.addColorStop(0, dark ? "rgba(12, 18, 28, 0.24)" : "rgba(42, 58, 82, 0.12)");
    g.addColorStop(1, "rgba(25, 34, 50, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Faint lower wall dampness gradient
  const dampGrad = ctx.createLinearGradient(0, size * 0.65, 0, size);
  dampGrad.addColorStop(0, "rgba(10, 14, 22, 0)");
  dampGrad.addColorStop(1, "rgba(8, 12, 19, 0.45)");
  ctx.fillStyle = dampGrad;
  ctx.fillRect(0, size * 0.65, size, size * 0.35);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Generate worn dark timber floorboard texture. */
function makeFloorboardTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#1d181c";
  ctx.fillRect(0, 0, size, size);

  const plankW = size / 8;
  for (let i = 0; i < 8; i++) {
    const shade = ((i * 37 + 13) % 7) - 3;
    ctx.fillStyle = `rgb(${29 + shade}, ${24 + shade}, ${28 + shade})`;
    ctx.fillRect(i * plankW + 1, 0, plankW - 2, size);

    // Subtle grain lines
    ctx.strokeStyle = "rgba(12, 10, 14, 0.35)";
    ctx.lineWidth = 1;
    for (let g = 0; g < 3; g++) {
      const gx = i * plankW + 10 + g * 16;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx + ((i + g) % 2 ? 4 : -4), size);
      ctx.stroke();
    }
  }

  // Plank cross-seams
  ctx.fillStyle = "rgba(10, 8, 12, 0.72)";
  for (let r = 0; r < 4; r++) {
    for (let i = 0; i < 8; i++) {
      const y = ((r * 134 + (i % 2) * 68) % size);
      ctx.fillRect(i * plankW, y, plankW, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Generate soft ruled notebook page texture. */
function makeNotebookTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#ebe3d2";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(74, 114, 162, 0.36)";
  ctx.lineWidth = 1.5;
  for (let y = 24; y < size - 16; y += 16) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(size - 16, y);
    ctx.stroke();
  }

  // Vertical red margin line
  ctx.strokeStyle = "rgba(182, 74, 62, 0.38)";
  ctx.beginPath();
  ctx.moveTo(36, 12);
  ctx.lineTo(36, size - 12);
  ctx.stroke();

  // Faint unfinished pencil scribble lines
  ctx.strokeStyle = "rgba(56, 62, 74, 0.42)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    const y = 38 + i * 16;
    ctx.beginPath();
    ctx.moveTo(44, y);
    ctx.lineTo(138 + ((i * 29) % 72), y - 1);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Generate rain-streaked glass & soft volumetric gradient alpha texture. */
function makeRainGlassTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "rgba(128, 168, 224, 0.08)";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const x = (i * 59 + 19) % size;
    const y = (i * 97 + 11) % size;
    const h = 18 + (i % 44);
    const g = ctx.createLinearGradient(x, y, x - 4, y + h);
    g.addColorStop(0, "rgba(185, 215, 255, 0)");
    g.addColorStop(0.5, "rgba(185, 215, 255, 0.24)");
    g.addColorStop(1, "rgba(185, 215, 255, 0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft four-sided feathered alpha map for volumetric moonlight shafts & door sliver. */
function makeShaftFadeTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const w = 128;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(255, 255, 255, 0)");
  g.addColorStop(0.16, "rgba(255, 255, 255, 0.85)");
  g.addColorStop(0.6, "rgba(255, 255, 255, 0.32)");
  g.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0, "rgba(0,0,0,1)");
  sideGrad.addColorStop(0.32, "rgba(0,0,0,0)");
  sideGrad.addColorStop(0.68, "rgba(0,0,0,0)");
  sideGrad.addColorStop(1, "rgba(0,0,0,1)");
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial cloudy moonlight halo texture for outside the rainy window. */
function makeMoonHaloTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 4, half, half, half);
  g.addColorStop(0, "rgba(92, 138, 198, 0.42)");
  g.addColorStop(0.45, "rgba(44, 78, 128, 0.22)");
  g.addColorStop(1, "rgba(10, 18, 32, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Act 02: Enclosed dark rainy Wenzhou room (2009–2018).
 * Features cool blue rain-streaked window, moonlit school desk, small vintage suitcase,
 * and a warm golden sliver spilling from a half-open hallway door.
 */
export default function Act02WenzhouRoom({
  active,
  reduce,
}: {
  active: boolean;
  reduce: boolean;
}) {
  const rainGeoRef = useRef<THREE.BufferGeometry>(null);
  const dustRef = useRef<THREE.Points>(null);

  const wallTex = useMemo(() => makeDampPlasterTexture(), []);
  const floorTex = useMemo(() => makeFloorboardTexture(), []);
  const notebookTex = useMemo(() => makeNotebookTexture(), []);
  const rainGlassTex = useMemo(() => makeRainGlassTexture(), []);
  const shaftAlphaTex = useMemo(() => makeShaftFadeTexture(), []);
  const moonHaloTex = useMemo(() => makeMoonHaloTexture(), []);

  useEffect(() => {
    return () => {
      wallTex?.dispose();
      floorTex?.dispose();
      notebookTex?.dispose();
      rainGlassTex?.dispose();
      shaftAlphaTex?.dispose();
      moonHaloTex?.dispose();
    };
  }, [wallTex, floorTex, notebookTex, rainGlassTex, shaftAlphaTex, moonHaloTex]);

  const { rainDrops, rainPositions, dustGeo } = useMemo(() => {
    const count = 120;
    const drops: RainDrop[] = [];
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const rx = -1.74 + (((i * 97 + 23) % 1000) / 1000) * 1.66;
      const ry = 0.65 + (((i * 211 + 59) % 1000) / 1000) * 1.95;
      const rz = -3.15 + (((i * 151 + 41) % 1000) / 1000) * 0.78;
      const len = 0.14 + (i % 5) * 0.025;
      const speed = 2.6 + (i % 7) * 0.25;
      drops.push({ x: rx, y: ry, z: rz, len, speed });
      pos[i * 6 + 0] = rx;
      pos[i * 6 + 1] = ry;
      pos[i * 6 + 2] = rz;
      pos[i * 6 + 3] = rx - 0.028;
      pos[i * 6 + 4] = ry + len;
      pos[i * 6 + 5] = rz;
    }

    const dGeo = new THREE.BufferGeometry();
    const dCount = 34;
    const dPos = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3 + 0] = -1.45 + (((i * 173 + 31) % 1000) / 1000) * 2.2;
      dPos[i * 3 + 1] = 0.35 + (((i * 257 + 47) % 1000) / 1000) * 1.8;
      dPos[i * 3 + 2] = -2.0 + (((i * 199 + 19) % 1000) / 1000) * 1.8;
    }
    dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));

    return { rainDrops: drops, rainPositions: pos, dustGeo: dGeo };
  }, []);

  useEffect(() => {
    return () => {
      dustGeo.dispose();
    };
  }, [dustGeo]);

  useFrame((state, delta) => {
    if (!active || reduce) return;
    const dt = Math.min(0.05, delta);

    if (rainGeoRef.current) {
      const attr = rainGeoRef.current.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        d.y -= d.speed * dt;
        d.x += 0.16 * dt;
        if (d.y < 0.65) {
          d.y = 2.6;
          d.x = -1.74 + (((i * 97 + 23) % 1000) / 1000) * 1.66;
        }
        arr[i * 6 + 0] = d.x;
        arr[i * 6 + 1] = d.y;
        arr[i * 6 + 2] = d.z;
        arr[i * 6 + 3] = d.x - 0.028;
        arr[i * 6 + 4] = d.y + d.len;
        arr[i * 6 + 5] = d.z;
      }
      attr.needsUpdate = true;
    }

    if (dustRef.current) {
      dustRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.55) * 0.045;
      dustRef.current.position.x = Math.cos(state.clock.elapsedTime * 0.35) * 0.03;
    }
  });

  return (
    <group visible={active}>
      {/* Lighting strictly gated by `active` so zero bleed occurs in other acts */}
      <pointLight
        position={[-0.95, 1.85, -2.55]}
        color="#7cb2ff"
        intensity={active ? 4.4 : 0}
        distance={7.5}
        decay={1.7}
      />
      <pointLight
        position={[1.12, 1.25, -2.25]}
        color="#ff9b48"
        intensity={active ? 4.8 : 0}
        distance={6.8}
        decay={1.7}
      />
      <pointLight
        position={[0.15, 2.25, 0.85]}
        color="#5572a6"
        intensity={active ? 1.15 : 0}
        distance={6.8}
        decay={1.5}
      />

      {/* Enclosed room shell: floor, ceiling, left, right, front */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.3]} receiveShadow>
        <planeGeometry args={[4.8, 5.0]} />
        <meshStandardMaterial
          map={floorTex ?? undefined}
          color="#b8bcc8"
          roughness={0.78}
          metalness={0.08}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.2, 0.3]}>
        <planeGeometry args={[4.8, 5.0]} />
        <meshStandardMaterial color="#121722" roughness={0.95} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-2.4, 1.6, 0.3]} receiveShadow>
        <planeGeometry args={[5.0, 3.2]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[2.4, 1.6, 0.3]} receiveShadow>
        <planeGeometry args={[5.0, 3.2]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      <mesh rotation={[0, Math.PI, 0]} position={[0, 1.6, 2.8]}>
        <planeGeometry args={[4.8, 3.2]} />
        <meshStandardMaterial color="#101520" roughness={0.95} />
      </mesh>

      {/* Back wall cleanly framed around Window (x [-1.68..-0.18], y [0.92..2.24]) & Door (x [0.66..1.56], y [0..2.18]) */}
      <mesh position={[-0.87, 0.46, -2.2]} receiveShadow>
        <boxGeometry args={[3.06, 0.92, 0.14]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      <mesh position={[0, 2.72, -2.2]} receiveShadow>
        <boxGeometry args={[4.8, 0.96, 0.14]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      <mesh position={[-2.04, 1.58, -2.2]} receiveShadow>
        <boxGeometry args={[0.72, 1.32, 0.14]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      <mesh position={[0.24, 1.58, -2.2]} receiveShadow>
        <boxGeometry args={[0.84, 1.32, 0.14]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      <mesh position={[1.11, 2.21, -2.2]} receiveShadow>
        <boxGeometry args={[0.9, 0.06, 0.14]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      <mesh position={[1.98, 1.12, -2.2]} receiveShadow>
        <boxGeometry args={[0.84, 2.24, 0.14]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>

      {/* Timber baseboards & wall moulding */}
      <mesh position={[-0.87, 0.06, -2.12]}>
        <boxGeometry args={[3.06, 0.12, 0.04]} />
        <meshStandardMaterial color="#271c19" roughness={0.85} />
      </mesh>
      <mesh position={[1.98, 0.06, -2.12]}>
        <boxGeometry args={[0.84, 0.12, 0.04]} />
        <meshStandardMaterial color="#271c19" roughness={0.85} />
      </mesh>
      <mesh position={[-2.38, 0.06, 0.3]}>
        <boxGeometry args={[0.04, 0.12, 5.0]} />
        <meshStandardMaterial color="#271c19" roughness={0.85} />
      </mesh>
      <mesh position={[2.38, 0.06, 0.3]}>
        <boxGeometry args={[0.04, 0.12, 5.0]} />
        <meshStandardMaterial color="#271c19" roughness={0.85} />
      </mesh>

      {/* Left Window Frame, Wooden Mullions, Sill & Rain-Streaked Glass */}
      <group position={[-0.93, 1.58, -2.2]}>
        {/* Outer frame */}
        <mesh position={[0, 0.64, 0]}>
          <boxGeometry args={[1.54, 0.06, 0.18]} />
          <meshStandardMaterial color="#2c221d" roughness={0.78} />
        </mesh>
        <mesh position={[0, -0.66, 0.04]}>
          <boxGeometry args={[1.62, 0.06, 0.24]} />
          <meshStandardMaterial color="#342822" roughness={0.74} />
        </mesh>
        <mesh position={[-0.74, 0, 0]}>
          <boxGeometry args={[0.06, 1.32, 0.18]} />
          <meshStandardMaterial color="#2c221d" roughness={0.78} />
        </mesh>
        <mesh position={[0.74, 0, 0]}>
          <boxGeometry args={[0.06, 1.32, 0.18]} />
          <meshStandardMaterial color="#2c221d" roughness={0.78} />
        </mesh>
        {/* Cross mullions (3x2 traditional panes) */}
        <mesh position={[-0.24, 0, 0]}>
          <boxGeometry args={[0.032, 1.24, 0.05]} />
          <meshStandardMaterial color="#2c221d" roughness={0.78} />
        </mesh>
        <mesh position={[0.24, 0, 0]}>
          <boxGeometry args={[0.032, 1.24, 0.05]} />
          <meshStandardMaterial color="#2c221d" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[1.44, 0.032, 0.05]} />
          <meshStandardMaterial color="#2c221d" roughness={0.78} />
        </mesh>
        {/* Wet glass pane */}
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[1.44, 1.24]} />
          <meshStandardMaterial
            map={rainGlassTex ?? undefined}
            color="#96beee"
            transparent
            opacity={0.28}
            roughness={0.22}
            metalness={0.1}
          />
        </mesh>
      </group>

      {/* Exterior Rainy Night Skybox behind Window + Village Eave Silhouette + Falling Rain */}
      <group>
        <mesh position={[-0.95, 1.6, -4.4]}>
          <planeGeometry args={[4.4, 3.2]} />
          <meshBasicMaterial color="#070d18" />
        </mesh>
        {/* Soft diffused cloudy moonlight halo behind rain */}
        <mesh position={[-0.95, 2.05, -4.35]}>
          <planeGeometry args={[2.2, 2.2]} />
          <meshBasicMaterial
            map={moonHaloTex ?? undefined}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* Moon disc the act opens on, matching the moon in the Act 01 workshop window */}
        <mesh position={[-0.95, 2.05, -4.34]}>
          <circleGeometry args={[0.14, 32]} />
          <meshBasicMaterial color="#e8eefa" toneMapped={false} />
        </mesh>
        {/* Neighboring dark tiled eave silhouette */}
        <mesh position={[-0.9, 1.16, -3.55]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[2.8, 0.08, 0.9]} />
          <meshStandardMaterial color="#111723" roughness={0.92} />
        </mesh>
        {/* Faint distant warm window dot */}
        <mesh position={[-1.32, 1.28, -4.1]}>
          <planeGeometry args={[0.09, 0.12]} />
          <meshBasicMaterial color="#df9246" />
        </mesh>
        {/* Falling diagonal rain streaks */}
        <lineSegments>
          <bufferGeometry ref={rainGeoRef}>
            <bufferAttribute
              attach="attributes-position"
              args={[rainPositions, 3]}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#9fc2ef" transparent opacity={0.42} />
        </lineSegments>
      </group>

      {/* Subtle Moonlight Shaft & Floor Windowpane Projection */}
      <mesh
        position={[-0.92, 0.95, -1.62]}
        rotation={[-0.46, 0, 0]}
      >
        <planeGeometry args={[1.38, 1.9]} />
        <meshBasicMaterial
          color="#7cb2f2"
          alphaMap={shaftAlphaTex ?? undefined}
          transparent
          opacity={0.075}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.92, 0.008, -1.08]}>
        <planeGeometry args={[1.36, 1.38]} />
        <meshBasicMaterial
          color="#6fa6eb"
          alphaMap={shaftAlphaTex ?? undefined}
          transparent
          opacity={0.1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Dust motes floating inside moonlit air */}
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial size={0.018} color="#c8def8" transparent opacity={0.48} sizeAttenuation />
      </points>

      {/* Right Half-Open Doorway + Warm Glowing Hallway Recess */}
      <group>
        {/* Timber door jambs */}
        <mesh position={[0.66, 1.09, -2.18]}>
          <boxGeometry args={[0.06, 2.18, 0.18]} />
          <meshStandardMaterial color="#3b261b" roughness={0.75} />
        </mesh>
        <mesh position={[1.56, 1.09, -2.18]}>
          <boxGeometry args={[0.06, 2.18, 0.18]} />
          <meshStandardMaterial color="#3b261b" roughness={0.75} />
        </mesh>
        <mesh position={[1.11, 2.17, -2.18]}>
          <boxGeometry args={[0.96, 0.06, 0.18]} />
          <meshStandardMaterial color="#3b261b" roughness={0.75} />
        </mesh>

        {/* Warm hallway box behind door opening */}
        <mesh position={[1.15, 1.1, -2.86]}>
          <planeGeometry args={[1.4, 2.4]} />
          <meshStandardMaterial
            color="#df8638"
            emissive="#ff9f48"
            emissiveIntensity={0.95}
            roughness={0.85}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.12, 0.004, -2.55]}>
          <planeGeometry args={[1.2, 0.7]} />
          <meshStandardMaterial color="#583721" roughness={0.8} />
        </mesh>

        {/* Half-open walnut panel door pivoted inward from right jamb (x = 1.53, z = -2.14) */}
        <group position={[1.53, 0, -2.14]} rotation={[0, 0.36, 0]}>
          <mesh position={[-0.42, 1.07, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.84, 2.12, 0.048]} />
            <meshStandardMaterial color="#462b1d" roughness={0.72} />
          </mesh>
          {/* Subtle recessed door trim rails & brass doorknob */}
          <mesh position={[-0.42, 1.48, 0.028]}>
            <boxGeometry args={[0.62, 0.68, 0.015]} />
            <meshStandardMaterial color="#3b2317" roughness={0.75} />
          </mesh>
          <mesh position={[-0.42, 0.58, 0.028]}>
            <boxGeometry args={[0.62, 0.66, 0.015]} />
            <meshStandardMaterial color="#3b2317" roughness={0.75} />
          </mesh>
          <mesh position={[-0.74, 1.0, 0.045]}>
            <sphereGeometry args={[0.024, 12, 10]} />
            <meshStandardMaterial color="#c89650" metalness={0.8} roughness={0.32} />
          </mesh>
        </group>

        {/* Warm amber light sliver spilling onto cold dark floor */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0.24]}
          position={[0.78, 0.01, -1.25]}
        >
          <planeGeometry args={[0.38, 1.85]} />
          <meshBasicMaterial
            color="#ff9f46"
            alphaMap={shaftAlphaTex ?? undefined}
            transparent
            opacity={0.16}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* School Desk, Open Notebook, Textbook Stack & Wooden Chair under the Rain Window */}
      <group position={[-0.92, 0, -1.52]} rotation={[0, 0.08, 0]}>
        {/* Desktop */}
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.06, 0.036, 0.58]} />
          <meshStandardMaterial color="#4d3728" roughness={0.76} />
        </mesh>
        {/* Under-desk cubby shelf */}
        <mesh position={[0, 0.61, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.14, 0.44]} />
          <meshStandardMaterial color="#3b291d" roughness={0.82} />
        </mesh>
        {/* 4 desk legs */}
        {[
          [-0.47, -0.23],
          [0.47, -0.23],
          [-0.47, 0.23],
          [0.47, 0.23],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.36, lz]} castShadow>
            <boxGeometry args={[0.045, 0.72, 0.045]} />
            <meshStandardMaterial color="#332319" roughness={0.82} />
          </mesh>
        ))}

        {/* Open ruled notebook */}
        <group position={[-0.08, 0.764, 0.06]} rotation={[0, -0.14, 0]}>
          <mesh position={[-0.095, 0.004, 0]} rotation={[0, 0, 0.05]} castShadow>
            <boxGeometry args={[0.18, 0.01, 0.24]} />
            <meshStandardMaterial map={notebookTex ?? undefined} color="#ffffff" roughness={0.88} />
          </mesh>
          <mesh position={[0.095, 0.004, 0]} rotation={[0, 0, -0.05]} castShadow>
            <boxGeometry args={[0.18, 0.01, 0.24]} />
            <meshStandardMaterial map={notebookTex ?? undefined} color="#ffffff" roughness={0.88} />
          </mesh>
          {/* Yellow wooden pencil resting on page */}
          <mesh position={[0.05, 0.014, 0.02]} rotation={[Math.PI / 2, 0, 0.45]}>
            <cylinderGeometry args={[0.006, 0.006, 0.16, 8]} />
            <meshStandardMaterial color="#c99542" roughness={0.68} />
          </mesh>
        </group>

        {/* Small stack of 3 weathered textbooks on desk corner */}
        {[
          { y: 0.773, rot: 0.04, col: "#2b3b4d" },
          { y: 0.798, rot: -0.06, col: "#423437" },
          { y: 0.823, rot: 0.09, col: "#32443b" },
        ].map((b, i) => (
          <mesh key={i} position={[0.31, b.y, -0.08]} rotation={[0, b.rot, 0]} castShadow>
            <boxGeometry args={[0.21, 0.024, 0.27]} />
            <meshStandardMaterial color={b.col} roughness={0.82} />
          </mesh>
        ))}

        {/* Small glass cup */}
        <mesh position={[-0.36, 0.805, -0.11]} castShadow>
          <cylinderGeometry args={[0.032, 0.028, 0.09, 14]} />
          <meshStandardMaterial color="#8faec9" transparent opacity={0.45} roughness={0.2} />
        </mesh>

        {/* Wooden chair tucked slightly askew */}
        <group position={[-0.02, 0, 0.36]} rotation={[0, -0.2, 0]}>
          <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.03, 0.36]} />
            <meshStandardMaterial color="#493324" roughness={0.78} />
          </mesh>
          {[
            [-0.16, -0.15],
            [0.16, -0.15],
            [-0.16, 0.15],
            [0.16, 0.15],
          ].map(([cx, cz], idx) => (
            <mesh key={idx} position={[cx, 0.215, cz]} castShadow>
              <boxGeometry args={[0.034, 0.43, 0.034]} />
              <meshStandardMaterial color="#362419" roughness={0.82} />
            </mesh>
          ))}
          <mesh position={[-0.16, 0.65, 0.15]} castShadow>
            <boxGeometry args={[0.034, 0.42, 0.034]} />
            <meshStandardMaterial color="#362419" roughness={0.82} />
          </mesh>
          <mesh position={[0.16, 0.65, 0.15]} castShadow>
            <boxGeometry args={[0.034, 0.42, 0.034]} />
            <meshStandardMaterial color="#362419" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.78, 0.15]} castShadow>
            <boxGeometry args={[0.36, 0.11, 0.028]} />
            <meshStandardMaterial color="#493324" roughness={0.78} />
          </mesh>
        </group>
      </group>

      {/* Small Vintage Blue-Grey Suitcase resting beside the half-open doorway */}
      <group position={[0.42, 0, -1.78]} rotation={[0, -0.26, 0]}>
        {/* Main trunk body */}
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.3, 0.17]} />
          <meshStandardMaterial color="#43576d" roughness={0.74} />
        </mesh>
        {/* Leather straps */}
        {[-0.13, 0.13].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0.16, 0]}>
            <boxGeometry args={[0.03, 0.308, 0.178]} />
            <meshStandardMaterial color="#4a3123" roughness={0.68} />
          </mesh>
        ))}
        {/* Corner leather patches */}
        {[
          [-0.2, 0.03],
          [0.2, 0.03],
          [-0.2, 0.29],
          [0.2, 0.29],
        ].map(([px, py], idx) => (
          <mesh key={idx} position={[px, py, 0]}>
            <boxGeometry args={[0.048, 0.048, 0.176]} />
            <meshStandardMaterial color="#3c271b" roughness={0.72} />
          </mesh>
        ))}
        {/* Top handle & brass clasps */}
        <mesh position={[0, 0.33, 0]}>
          <boxGeometry args={[0.14, 0.022, 0.032]} />
          <meshStandardMaterial color="#3b2519" roughness={0.7} />
        </mesh>
        <mesh position={[-0.08, 0.26, 0.092]}>
          <boxGeometry args={[0.028, 0.036, 0.012]} />
          <meshStandardMaterial color="#c89650" metalness={0.82} roughness={0.32} />
        </mesh>
        <mesh position={[0.08, 0.26, 0.092]}>
          <boxGeometry args={[0.028, 0.036, 0.012]} />
          <meshStandardMaterial color="#c89650" metalness={0.82} roughness={0.32} />
        </mesh>
        {/* Tilted cream paper luggage tag */}
        <mesh position={[0.1, 0.28, 0.096]} rotation={[0, 0, -0.32]}>
          <boxGeometry args={[0.036, 0.064, 0.005]} />
          <meshStandardMaterial color="#e8dec8" roughness={0.86} />
        </mesh>
      </group>

      {/* Unlit Ceiling Bare Bulb Hanging Quietly */}
      <group position={[0.05, 2.7, -0.65]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.5, 8]} />
          <meshStandardMaterial color="#1b1c22" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <sphereGeometry args={[0.042, 14, 10]} />
          <meshStandardMaterial color="#8d9ab0" transparent opacity={0.5} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}
