"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { assetPath } from "@/lib/asset";
import { counterTop, guestNotebook as N } from "../config";
import { useScene } from "../context";
import { useHoverCursor } from "../cursor";
import { preloadGLTF, useGLTFModel } from "../gltf";

export const GUEST_NOTEBOOK_MODEL_URL = assetPath("/models/guest-notebook.glb");

if (typeof window !== "undefined") void preloadGLTF(GUEST_NOTEBOOK_MODEL_URL);

function createCoverLabelTexture(title: string, lang: "zh" | "en"): THREE.CanvasTexture {
  const w = 512;
  const h = 388;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;

  // Warm Japanese washi label paper
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#faf1dc");
  grad.addColorStop(0.7, "#f5e7c8");
  grad.addColorStop(1, "#ead7b0");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Delicate double-line stationery border
  g.strokeStyle = "rgba(72, 44, 24, 0.42)";
  g.lineWidth = 4;
  g.strokeRect(18, 18, w - 36, h - 36);
  g.strokeStyle = "rgba(72, 44, 24, 0.18)";
  g.lineWidth = 2;
  g.strokeRect(28, 28, w - 56, h - 56);

  const zhFont = '"Kaiti SC", "STKaiti", "KaiTi", "BiauKai", "Noto Serif SC", serif';
  const enFont = '"Kaushan Script", "Literata Variable", Georgia, serif';

  g.fillStyle = "#24140a";
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (lang === "zh") {
    g.font = `700 108px ${zhFont}`;
    g.fillText(title, w * 0.45, h * 0.46);
  } else {
    g.font = `400 84px ${enFont}`;
    g.fillText(title, w * 0.48, h * 0.46);
  }

  // Subtle brush underline & tiny vermilion hanko stamp
  g.strokeStyle = "rgba(44, 24, 12, 0.65)";
  g.lineWidth = 5;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(w * 0.2, h * 0.72);
  g.quadraticCurveTo(w * 0.46, h * 0.68, w * 0.72, h * 0.72);
  g.stroke();

  g.save();
  g.translate(w * 0.82, h * 0.44);
  g.rotate(-0.14);
  g.strokeStyle = "rgba(184, 50, 32, 0.88)";
  g.lineWidth = 4.5;
  g.beginPath();
  g.arc(0, 0, 26, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "rgba(184, 50, 32, 0.88)";
  g.font = `700 26px ${zhFont}`;
  g.fillText("言", 0, 1);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function GuestNotebookModel({ onOpen }: { onOpen: () => void }) {
  const { lang, t, font, reduce, isDay } = useScene();
  const cursor = useHoverCursor();
  const { scene } = useGLTFModel(GUEST_NOTEBOOK_MODEL_URL);

  const [hovered, setHovered] = useState(false);
  const hoverRef = useRef(false);
  hoverRef.current = hovered;
  const hoverBlend = useRef(0);

  const cloned = useMemo(() => {
    const src = scene.getObjectByName("GuestNotebook_Root") ?? scene.children[0];
    if (!src) return null;
    const root = src.clone(true);
    const ownedMats: THREE.Material[] = [];
    let labelMat: THREE.MeshStandardMaterial | null = null;

    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const nextMats = mats.map((m) => {
        if (!(m instanceof THREE.MeshStandardMaterial)) return m;
        const copy = m.clone();
        copy.envMapIntensity = 0.84;
        copy.needsUpdate = true;
        ownedMats.push(copy);
        if (obj.name === "Book_CoverLabel" || m.name === "Mat_BookCoverLabel") {
          labelMat = copy;
        }
        return copy;
      });
      obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
    });

    const bookBody = root.getObjectByName("Book_Body") ?? null;
    return { root, bookBody, labelMat: labelMat as THREE.MeshStandardMaterial | null, ownedMats };
  }, [scene]);

  useEffect(() => {
    return () => {
      if (cloned) {
        for (const m of cloned.ownedMats) m.dispose();
      }
    };
  }, [cloned]);

  const title = t(N.title);
  useLayoutEffect(() => {
    if (!cloned?.labelMat) return;
    const tex = createCoverLabelTexture(title, lang);
    const mat = cloned.labelMat;
    mat.color.set("#ffffff");
    mat.map = tex;
    mat.emissive.set("#ffe2b5");
    mat.emissiveMap = tex;
    mat.emissiveIntensity = isDay ? N.emissiveDay : N.emissiveNight;
    mat.roughness = 0.86;
    mat.metalness = 0;
    mat.needsUpdate = true;
    return () => tex.dispose();
  }, [cloned, title, lang, font, isDay]);

  useEffect(() => () => cursor.out(), [cursor]);

  useFrame((_, dt) => {
    if (!cloned) return;
    const k = Math.min(1, dt * (reduce ? 60 : 10));
    hoverBlend.current += ((hoverRef.current ? 1 : 0) - hoverBlend.current) * k;
    const hb = hoverBlend.current;

    if (cloned.bookBody) {
      cloned.bookBody.position.y = hb * N.hoverLift;
      cloned.bookBody.rotation.x = THREE.MathUtils.degToRad(hb * N.hoverTiltDeg);
    }
    if (cloned.labelMat) {
      cloned.labelMat.emissiveIntensity = (isDay ? N.emissiveDay : N.emissiveNight) + hb * N.hoverEmissiveBoost;
    }
  });

  if (!cloned) return null;

  return (
    <group position={[N.x, counterTop, N.z]} rotation={[0, N.rotationY, 0]}>
      <primitive object={cloned.root} />
      {/* Generous invisible hit box over the notebook + pencil for crisp hover and phone taps */}
      <mesh
        position={[0.02, 0.028, 0]}
        visible={false}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          cursor.over();
        }}
        onPointerOut={() => {
          setHovered(false);
          cursor.out();
        }}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        <boxGeometry args={[0.36, 0.08, 0.27]} />
      </mesh>
    </group>
  );
}

export default function GuestNotebook({ onOpen }: { onOpen: () => void }) {
  return (
    <Suspense fallback={null}>
      <GuestNotebookModel onOpen={onOpen} />
    </Suspense>
  );
}
