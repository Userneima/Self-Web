"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { assetPath } from "@/lib/asset";
import { bridgeTwinVisible, type BridgeKey } from "./config";
import { liteGlass } from "./phoneLite";

type ScreenAxis = "x" | "-x" | "y" | "-y" | "z" | "-z";

export type RoomScreen = {
  /** Mesh name exported from Blender (`Screen_*`). */
  mesh: string;
  /** Which world axes map to the texture's u (left→right) and v (bottom→top) as the viewer sees it. */
  u: ScreenAxis;
  v: ScreenAxis;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  px: [number, number];
  /** This screen shows a bridge object: hidden during its seam, while the shared copy stands in (see bridgeTwinVisible). */
  bridge?: BridgeKey;
};

export type RoomLight = {
  pos: [number, number, number];
  color: string;
  intensity: number;
  distance: number;
  /** Gentle breathing for screen / lamp glows. */
  flicker?: number;
};

export type RoomSpec = {
  url: string;
  root: string;
  lights: RoomLight[];
  screens: RoomScreen[];
};

function axisValue(p: THREE.Vector3, axis: ScreenAxis): number {
  const sign = axis.startsWith("-") ? -1 : 1;
  const key = axis.replace("-", "") as "x" | "y" | "z";
  return p[key] * sign;
}

/** Blender's box UVs only cover a crop of the texture; re-project screen UVs to fill 0..1 as seen by the viewer. */
function fitScreenUVs(geometry: THREE.BufferGeometry, u: ScreenAxis, v: ScreenAxis): void {
  const pos = geometry.getAttribute("position");
  const tmp = new THREE.Vector3();
  let uMin = Infinity;
  let uMax = -Infinity;
  let vMin = Infinity;
  let vMax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const a = axisValue(tmp, u);
    const b = axisValue(tmp, v);
    uMin = Math.min(uMin, a);
    uMax = Math.max(uMax, a);
    vMin = Math.min(vMin, b);
    vMax = Math.max(vMax, b);
  }
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    uv[i * 2] = (axisValue(tmp, u) - uMin) / Math.max(1e-6, uMax - uMin);
    uv[i * 2 + 1] = (axisValue(tmp, v) - vMin) / Math.max(1e-6, vMax - vMin);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function makeCanvasTexture(screen: RoomScreen): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = screen.px[0];
  canvas.height = screen.px[1];
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  screen.draw(ctx, canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function ActRoom({
  spec,
  active,
  origin,
  progressRef,
  reduce,
  onLoaded,
  children,
}: {
  spec: RoomSpec;
  /** Drawn this frame: its own act, or the side of a seam cut it is on. */
  active: boolean;
  /** Where the room sits in the shared world. */
  origin: [number, number, number];
  progressRef: React.MutableRefObject<number>;
  reduce: boolean;
  /** Called once the room's model has loaded and it is in the scene. */
  onLoaded?: () => void;
  /** Extra objects placed in the room, e.g. match-cut twins of the previous act's objects. */
  children?: React.ReactNode;
}) {
  const { scene } = useGLTF(assetPath(spec.url));

  const { room, textures, bridgeMeshes } = useMemo(() => {
    const src = scene.getObjectByName(spec.root) ?? scene;
    const clone = src.clone(true);
    const made: THREE.Texture[] = [];
    const bridged: { mesh: THREE.Object3D; key: BridgeKey }[] = [];
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = !child.name.startsWith("Glow_");
      mesh.receiveShadow = true;
      liteGlass(mesh);
      const screen = spec.screens.find((s) => child.name.startsWith(s.mesh));
      if (!screen) return;
      const tex = makeCanvasTexture(screen);
      if (!tex) return;
      mesh.geometry = mesh.geometry.clone();
      fitScreenUVs(mesh.geometry, screen.u, screen.v);
      mesh.material = new THREE.MeshBasicMaterial({ map: tex });
      mesh.castShadow = false;
      made.push(tex);
      if (screen.bridge) bridged.push({ mesh, key: screen.bridge });
    });
    return { room: clone, textures: made, bridgeMeshes: bridged };
  }, [scene, spec]);

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  useEffect(() => {
    onLoaded?.();
  }, [onLoaded]);

  const lightRefs = useRef<(THREE.PointLight | null)[]>([]);
  useFrame(({ clock }) => {
    if (!active) return;
    for (const b of bridgeMeshes) b.mesh.visible = bridgeTwinVisible(b.key, progressRef.current);
    if (reduce) return;
    const t = clock.elapsedTime;
    spec.lights.forEach((l, i) => {
      const ref = lightRefs.current[i];
      if (!ref || !l.flicker) return;
      ref.intensity = l.intensity * (1 + Math.sin(t * 1.7 + i * 2.1) * l.flicker);
    });
  });

  return (
    <group visible={active} position={origin}>
      <primitive object={room} />
      {children}
      {spec.lights.map((l, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            lightRefs.current[i] = el;
          }}
          position={l.pos}
          color={l.color}
          intensity={active ? l.intensity : 0}
          distance={l.distance}
          decay={1.6}
        />
      ))}
    </group>
  );
}
