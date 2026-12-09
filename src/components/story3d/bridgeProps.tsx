"use client";

import { forwardRef, useEffect, useMemo } from "react";
import * as THREE from "three";
import { BRIDGE_MOON_RADIUS, type BridgeSurface } from "./config";

/**
 * Objects that appear on both sides of a chapter seam (see BRIDGES in config.ts). Each one is built once
 * here so the copy in the outgoing room and the copy in the incoming room look exactly alike.
 */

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

/** Soft radial cloudy moonlight halo texture around the moon. */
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

/** Moon disc with its halo, facing +z. `overlay` draws it over everything (the carried copy flies through walls). */
export function BridgeMoon({
  center,
  haloSize,
  overlay = false,
}: {
  center: readonly number[];
  haloSize: number;
  overlay?: boolean;
}) {
  const haloTex = useMemo(() => makeMoonHaloTexture(), []);
  useEffect(() => () => haloTex?.dispose(), [haloTex]);
  return (
    <group position={[center[0], center[1], center[2]]}>
      <mesh position={[0, 0, -0.005]} renderOrder={overlay ? 20 : 0}>
        <planeGeometry args={[haloSize, haloSize]} />
        <meshBasicMaterial
          map={haloTex ?? undefined}
          transparent
          depthWrite={false}
          depthTest={!overlay}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </mesh>
      <mesh renderOrder={overlay ? 21 : 0}>
        <circleGeometry args={[BRIDGE_MOON_RADIUS, 40]} />
        <meshBasicMaterial color="#e8eefa" toneMapped={false} fog={false} depthTest={!overlay} />
      </mesh>
    </group>
  );
}

/** Open ruled notebook with a pencil on it; its origin sits on the desk top. */
export function OpenNotebook() {
  const tex = useMemo(() => makeNotebookTexture(), []);
  useEffect(() => () => tex?.dispose(), [tex]);
  return (
    <>
      <mesh position={[-0.095, 0.004, 0]} rotation={[0, 0, 0.05]} castShadow>
        <boxGeometry args={[0.18, 0.01, 0.24]} />
        <meshStandardMaterial map={tex ?? undefined} color="#ffffff" roughness={0.88} />
      </mesh>
      <mesh position={[0.095, 0.004, 0]} rotation={[0, 0, -0.05]} castShadow>
        <boxGeometry args={[0.18, 0.01, 0.24]} />
        <meshStandardMaterial map={tex ?? undefined} color="#ffffff" roughness={0.88} />
      </mesh>
      {/* Yellow wooden pencil resting on page */}
      <mesh position={[0.05, 0.014, 0.02]} rotation={[Math.PI / 2, 0, 0.45]}>
        <cylinderGeometry args={[0.006, 0.006, 0.16, 8]} />
        <meshStandardMaterial color="#c99542" roughness={0.68} />
      </mesh>
    </>
  );
}

function useSheetTexture(px: [number, number], draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const tex = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = px;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    draw(ctx, px[0], px[1]);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [px, draw]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return tex;
}

/** A flat picture in its own xy plane facing +z (the carried copy, placed by its parent group). */
export function Sheet({
  size,
  px,
  draw,
}: {
  size: [number, number];
  px: [number, number];
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}) {
  const tex = useSheetTexture(px, draw);
  return (
    <mesh>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex ?? undefined} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** A flat picture lying on a bridge surface, drawn once into a canvas texture. */
export const BridgeSheet = forwardRef<THREE.Mesh, {
  surface: BridgeSurface;
  size: [number, number];
  px: [number, number];
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}>(function BridgeSheet({
  surface,
  size,
  px,
  draw,
}, ref) {
  const tex = useSheetTexture(px, draw);

  const quaternion = useMemo(() => {
    const n = new THREE.Vector3(...surface.normal).normalize();
    const up = new THREE.Vector3(...surface.up).normalize();
    const right = new THREE.Vector3().crossVectors(up, n).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n));
  }, [surface]);

  return (
    <mesh ref={ref} position={surface.center} quaternion={quaternion}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex ?? undefined} />
    </mesh>
  );
});
