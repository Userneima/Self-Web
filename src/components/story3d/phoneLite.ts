import * as THREE from "three";
import { PORTRAIT_FRAME } from "./config";

/** Portrait screen at load time: phones get the lighter rendering paths below. */
export function isPortraitScreen(): boolean {
  return typeof window !== "undefined" && window.innerWidth / window.innerHeight < PORTRAIT_FRAME.maxAspect;
}

/**
 * Phones: swap see-through glass (KHR transmission) for plain transparency. While any transmissive
 * material is on screen, three.js renders the whole scene a second time every frame to refract it.
 */
export function liteGlass(mesh: THREE.Mesh): void {
  if (!isPortraitScreen()) return;
  const swap = (m: THREE.Material) => {
    const phys = m as THREE.MeshPhysicalMaterial;
    if (!phys.isMeshPhysicalMaterial || phys.transmission <= 0) return m;
    const lite = phys.clone();
    lite.transmission = 0;
    lite.transparent = true;
    lite.opacity = 0.55;
    lite.depthWrite = false;
    return lite;
  };
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
}
