"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { assetPath } from "@/lib/asset";
import { BridgeMoon } from "./bridgeProps";
import { BRIDGES, FLOATING_MEMORIES } from "./config";
import { liteGlass } from "./phoneLite";

const COURTYARD_URL = assetPath("/models/story-courtyard-s01.glb");
const ARTIFACTS_URL = assetPath("/models/story-s01-artifacts.glb");
const ARTIFACTS_DELAY_MS = 1500;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t: number) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

/** Dusk sky dome gradient matching dusk sunset -> deep slate zenith without horizon band seams. */
function makeDuskSkyTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const w = 16;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, "#101932");
  grad.addColorStop(0.28, "#292746");
  grad.addColorStop(0.44, "#74444a");
  grad.addColorStop(0.5, "#d87c45");
  grad.addColorStop(0.56, "#2c1d1c");
  grad.addColorStop(1.0, "#120e14");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Act 01: Full-scale Shijiazhuang Industrial Courtyard with fenced scrap mountains
 * and 5 scroll-triggered floating childhood artifacts.
 */
export default function Act01Courtyard({
  progressRef,
  active,
  reduce,
}: {
  progressRef: React.MutableRefObject<number>;
  active: boolean;
  reduce: boolean;
}) {
  const { camera, size } = useThree();
  const { scene: courtyardScene } = useGLTF(COURTYARD_URL);

  const skyTex = useMemo(() => makeDuskSkyTexture(), []);
  useEffect(() => () => skyTex?.dispose(), [skyTex]);

  const courtyardClone = useMemo(() => {
    const src = courtyardScene.getObjectByName("Courtyard_Shijiazhuang") ?? courtyardScene;
    const clone = src.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const isBulb = child.name.includes("LBulb") || child.name.includes("Headlight");
      mesh.castShadow = !isBulb;
      mesh.receiveShadow = !isBulb;
      liteGlass(mesh);
    });
    return clone;
  }, [courtyardScene]);

  // The side-story models only show when a charm card is tapped, so they download after the courtyard
  // is up instead of competing with it for the first paint.
  const [artifactsWanted, setArtifactsWanted] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setArtifactsWanted(true), ARTIFACTS_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  const holderRefs = useRef<(THREE.Group | null)[]>([]);
  const steamGroupRef = useRef<THREE.Group>(null);
  const steamOrbRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const homeIntRef = useRef<THREE.PointLight>(null);
  const homeRearRef = useRef<THREE.PointLight>(null);
  const homeDoorRef = useRef<THREE.PointLight>(null);
  const flood1Ref = useRef<THREE.PointLight>(null);
  const flood2Ref = useRef<THREE.PointLight>(null);
  const gantrySpotRef = useRef<THREE.PointLight>(null);
  const heroKeyRef = useRef<THREE.PointLight>(null);
  const heroRimRef = useRef<THREE.PointLight>(null);

  // Pre-allocated scratch vectors to avoid per-frame allocations inside useFrame
  const vForward = useMemo(() => new THREE.Vector3(), []);
  const vRight = useMemo(() => new THREE.Vector3(), []);
  const vUp = useMemo(() => new THREE.Vector3(), []);
  const vTargetPos = useMemo(() => new THREE.Vector3(), []);
  const vHome = useMemo(() => new THREE.Vector3(), []);
  const qSway = useMemo(() => new THREE.Quaternion(), []);
  const qTarget = useMemo(() => new THREE.Quaternion(), []);
  const qHome = useMemo(() => new THREE.Quaternion(), []);
  const eSway = useMemo(() => new THREE.Euler(), []);

  useFrame(({ clock }) => {
    if (!active) return;

    camera.updateMatrixWorld();
    const p = clamp(progressRef.current, 0, 1);
    const t = clock.elapsedTime;
    const aspect = size.width / Math.max(1, size.height);
    const isMobile = aspect < 0.75;
    const isTablet = aspect >= 0.75 && aspect < 1.25;

    vForward.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    vRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
    vUp.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();

    const dist = isMobile ? 2.45 : isTablet ? 2.25 : 1.92;
    const halfW = dist * Math.tan(THREE.MathUtils.degToRad(17)) * aspect;
    const rightOff = isMobile
      ? 0.0
      : isTablet
        ? Math.min(0.11, halfW * 0.16)
        : Math.min(0.25, halfW * 0.28);
    const upOff = isMobile ? 0.18 : isTablet ? 0.14 : 0.04;
    const viewportScale = isMobile ? 0.82 : isTablet ? 0.86 : 0.94;

    let maxFocus = 0;
    let activeHeroIdx = -1;
    let kindergartenFocus = 0;

    for (let i = 0; i < FLOATING_MEMORIES.length; i++) {
      const mem = FLOATING_MEMORIES[i];
      const grp = holderRefs.current[i];
      if (!grp) continue;

      let focus = 0;
      if (p >= mem.start && p <= mem.end) {
        if (p < mem.dwell[0]) {
          focus = smoothstep((p - mem.start) / Math.max(0.001, mem.dwell[0] - mem.start));
        } else if (p <= mem.dwell[1]) {
          focus = 1;
        } else {
          focus = 1 - smoothstep((p - mem.dwell[1]) / Math.max(0.001, mem.end - mem.dwell[1]));
        }
      }

      if (focus > maxFocus) {
        maxFocus = focus;
        activeHeroIdx = i;
      }
      if (mem.hasSteam) kindergartenFocus = focus;

      vHome.set(mem.homePos[0], mem.homePos[1], mem.homePos[2]);
      vTargetPos
        .copy(camera.position)
        .addScaledVector(vForward, dist)
        .addScaledVector(vRight, rightOff)
        .addScaledVector(vUp, upOff);

      grp.position.lerpVectors(vHome, vTargetPos, focus);
      if (focus > 0.01 && focus < 0.99) {
        grp.position.y += Math.sin(focus * Math.PI) * 0.55;
      }
      if (!reduce && focus > 0.05) {
        grp.position.y += Math.sin(t * 1.45 + i * 1.3) * 0.022 * focus;
      }

      // Blender -Y front maps to glTF +Z; matching camera.quaternion aims +Z back toward viewer
      const swayYaw = reduce ? 0.1 : Math.sin(t * 0.72 + i * 1.1) * 0.24;
      const swayPitch = reduce ? 0.04 : Math.cos(t * 0.55 + i) * 0.05;
      eSway.set(swayPitch * focus, swayYaw * focus, 0);
      qSway.setFromEuler(eSway);
      qTarget.copy(camera.quaternion).multiply(qSway);
      qHome.set(0, 0, 0, 1);
      grp.quaternion.slerpQuaternions(qHome, qTarget, focus);

      const s = THREE.MathUtils.lerp(0.88, mem.heroScale * viewportScale, focus);
      grp.scale.setScalar(s);
    }

    // Dim the sunset courtyard slightly as a childhood object rises into foreground focus
    const dim = 1 - 0.55 * maxFocus;
    if (sunRef.current) sunRef.current.intensity = 2.05 * dim;
    if (homeIntRef.current) homeIntRef.current.intensity = 26.0 * dim;
    if (homeRearRef.current) homeRearRef.current.intensity = 28.0 * dim;
    if (homeDoorRef.current) {
      const flicker = reduce ? 1 : 1 + Math.sin(t * 2.2) * 0.03;
      homeDoorRef.current.intensity = 12.0 * flicker * dim;
    }
    if (flood1Ref.current) flood1Ref.current.intensity = 32.0 * dim;
    if (flood2Ref.current) flood2Ref.current.intensity = 32.0 * dim;
    if (gantrySpotRef.current) gantrySpotRef.current.intensity = 18.0 * dim;

    const activeGrp = activeHeroIdx >= 0 ? holderRefs.current[activeHeroIdx] : null;
    if (heroKeyRef.current && heroRimRef.current) {
      if (activeGrp && maxFocus > 0.02) {
        heroKeyRef.current.position
          .copy(activeGrp.position)
          .addScaledVector(vRight, -0.55)
          .addScaledVector(vUp, 0.55)
          .addScaledVector(vForward, -0.65);
        heroKeyRef.current.intensity = 6.6 * maxFocus;

        heroRimRef.current.position
          .copy(activeGrp.position)
          .addScaledVector(vRight, 0.55)
          .addScaledVector(vUp, 0.25)
          .addScaledVector(vForward, 0.35);
        heroRimRef.current.intensity = 2.8 * maxFocus;
      } else {
        heroKeyRef.current.intensity = 0;
        heroRimRef.current.intensity = 0;
      }
    }

    // Rising winter morning steam puffs above the buddy's knitted beanie on Artifact 05
    if (steamGroupRef.current) {
      steamGroupRef.current.visible = kindergartenFocus > 0.15;
      if (kindergartenFocus > 0.15) {
        for (let si = 0; si < steamOrbRefs.current.length; si++) {
          const orb = steamOrbRefs.current[si];
          if (!orb) continue;
          const phase = ((reduce ? 0.35 : t * 0.48) + si / 6) % 1;
          orb.position.set(
            0.053 + Math.sin(phase * Math.PI * 2 + si) * 0.028,
            0.17 + phase * 0.22,
            0.095 + Math.cos(phase * Math.PI + si) * 0.018,
          );
          const puffScale = (0.55 + Math.sin(phase * Math.PI) * 0.85) * kindergartenFocus;
          orb.scale.setScalar(puffScale);
          const mat = orb.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.sin(phase * Math.PI) * 0.42 * kindergartenFocus;
        }
      }
    }
  });

  return (
    <group visible={active}>
      {/* Horizon-matched sunset twilight sky dome */}
      <mesh renderOrder={-10}>
        <sphereGeometry args={[125, 32, 24]} />
        <meshBasicMaterial
          map={skyTex ?? undefined}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Moon in the workshop window: the camera rides it to the moon outside the Wenzhou window.
          A night-sky panel just inside the left window's glass makes the moon read as outside. */}
      <mesh position={[BRIDGES.moonCourtyard.center[0], 4.3, BRIDGES.moonCourtyard.center[2] - 0.02]}>
        <planeGeometry args={[3.08, 0.94]} />
        <meshBasicMaterial color="#070d18" fog={false} />
      </mesh>
      <BridgeMoon center={BRIDGES.moonCourtyard.center} haloSize={0.94} />

      {/* Courtyard dusk lighting rig (all active-gated so Acts 02/03 stay clean) */}
      <directionalLight
        ref={sunRef}
        position={[-32, 18, -28]}
        color="#ffae68"
        intensity={active ? 2.05 : 0}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
        shadow-camera-near={4}
        shadow-camera-far={95}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
      />
      <pointLight
        ref={homeIntRef}
        position={[-3.6, 4.2, -9.6]}
        color="#ffae56"
        intensity={active ? 26.0 : 0}
        distance={22}
        decay={1.4}
      />
      <pointLight
        ref={homeRearRef}
        position={[-2.4, 4.2, -16.0]}
        color="#ffb868"
        intensity={active ? 28.0 : 0}
        distance={24}
        decay={1.4}
      />
      <pointLight
        ref={homeDoorRef}
        position={[-3.0, 4.4, -4.8]}
        color="#ffbe6c"
        intensity={active ? 12.0 : 0}
        distance={14}
        decay={1.5}
      />
      <pointLight
        ref={flood1Ref}
        position={[-6.0, 7.2, 12.5]}
        color="#ffbe70"
        intensity={active ? 32.0 : 0}
        distance={28}
        decay={1.4}
      />
      <pointLight
        ref={flood2Ref}
        position={[8.0, 7.2, 13.0]}
        color="#ffbe70"
        intensity={active ? 32.0 : 0}
        distance={28}
        decay={1.4}
      />
      <pointLight
        ref={gantrySpotRef}
        position={[16.5, 5.4, 10.5]}
        color="#ffd69c"
        intensity={active ? 18.0 : 0}
        distance={18}
        decay={1.5}
      />

      {/* Dedicated showcase rig illuminating whichever artifact floats up to camera */}
      <pointLight ref={heroKeyRef} color="#fff2df" intensity={0} distance={6} decay={1.6} />
      <pointLight ref={heroRimRef} color="#ffc27c" intensity={0} distance={5} decay={1.6} />

      {/* Main Shijiazhuang Industrial Courtyard + Fenced Scrap Mountains GLB */}
      <primitive object={courtyardClone} />

      {/* 5 Independent Scroll-Levitating Childhood Memory Artifacts */}
      {FLOATING_MEMORIES.map((mem, idx) => (
        <group
          key={mem.id}
          ref={(el) => {
            holderRefs.current[idx] = el;
          }}
          position={mem.homePos}
        >
          {artifactsWanted && (
            <Suspense fallback={null}>
              <ArtifactModel nodeName={mem.nodeName} />
            </Suspense>
          )}
          {mem.hasSteam ? (
            <group ref={steamGroupRef} visible={false}>
              {[0, 1, 2, 3, 4, 5].map((si) => (
                <mesh
                  key={si}
                  ref={(el) => {
                    steamOrbRefs.current[si] = el;
                  }}
                >
                  <sphereGeometry args={[0.032, 10, 10]} />
                  <meshBasicMaterial
                    color="#eef3fa"
                    transparent
                    opacity={0}
                    depthWrite={false}
                  />
                </mesh>
              ))}
            </group>
          ) : null}
        </group>
      ))}
    </group>
  );
}

useGLTF.preload(COURTYARD_URL);

function ArtifactModel({ nodeName }: { nodeName: string }) {
  const { scene } = useGLTF(ARTIFACTS_URL);
  const model = useMemo(() => {
    const src = scene.getObjectByName(nodeName);
    if (!src) return new THREE.Group();
    const clone = src.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      liteGlass(mesh);
    });
    return clone;
  }, [scene, nodeName]);
  return <primitive object={model} />;
}
