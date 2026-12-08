"use client";

import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

type FormerSpec = {
  form: "ring" | "circle" | "rect";
  intensity: number;
  color: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale: [number, number, number];
};

const DAY_FORMERS: FormerSpec[] = [
  { form: "ring", intensity: 1.8, color: "#9ad4ff", position: [0, 8, 0], rotation: [Math.PI / 2, 0, 0], scale: [16, 16, 1] },
  { form: "circle", intensity: 2.4, color: "#fff3d2", position: [4, 6, 4], scale: [5, 5, 1] },
  { form: "rect", intensity: 1.1, color: "#e8f4ff", position: [-6, 4, 3], rotation: [0, Math.PI / 3, 0], scale: [8, 5, 1] },
  { form: "rect", intensity: 0.75, color: "#c8baa0", position: [0, -3, 0], rotation: [-Math.PI / 2, 0, 0], scale: [16, 16, 1] },
];

const NIGHT_FORMERS: FormerSpec[] = [
  { form: "ring", intensity: 0.7, color: "#586ea8", position: [0, 8, -2], rotation: [Math.PI / 2, 0, 0], scale: [14, 14, 1] },
  { form: "rect", intensity: 1.3, color: "#c2d6ff", position: [-6, 5, -3], rotation: [0, Math.PI / 3, 0], scale: [6, 4, 1] },
  { form: "circle", intensity: 2.2, color: "#ffbe73", position: [0, 2.1, 2.5], scale: [3.2, 3.2, 1] },
  { form: "rect", intensity: 0.45, color: "#4d2c36", position: [0, -3, 0], rotation: [-Math.PI / 2, 0, 0], scale: [16, 16, 1] },
];

/** Bakes a local procedural IBL once per day/night mode using PMREMGenerator (zero HDR loader bundle cost). */
export function ProceduralEnv({ isDay }: { isDay: boolean }) {
  const { gl, scene } = useThree();

  useLayoutEffect(() => {
    const envScene = new THREE.Scene();
    const disposables: { dispose: () => void }[] = [];

    for (const spec of isDay ? DAY_FORMERS : NIGHT_FORMERS) {
      const geo =
        spec.form === "ring"
          ? new THREE.RingGeometry(0.25, 0.5, 64)
          : spec.form === "circle"
            ? new THREE.RingGeometry(0, 0.5, 64)
            : new THREE.PlaneGeometry(1, 1);
      const col = new THREE.Color(spec.color).multiplyScalar(spec.intensity);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        toneMapped: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...spec.position);
      mesh.scale.set(...spec.scale);
      if (spec.rotation) {
        mesh.rotation.set(...spec.rotation);
      } else {
        mesh.lookAt(0, 0, 0);
      }
      envScene.add(mesh);
      disposables.push(geo, mat);
    }

    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(envScene, 0);
    for (const d of disposables) d.dispose();
    pmrem.dispose();

    const prevEnv = scene.environment;
    scene.environment = rt.texture;
    return () => {
      scene.environment = prevEnv;
      rt.dispose();
    };
  }, [gl, scene, isDay]);

  return null;
}
