"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { StallView } from "@/components/stall-shared";
import { assetPath } from "@/lib/asset";
import { getChefFlipState, octopusChef as O } from "../config";
import { useScene } from "../context";
import { useHoverCursor } from "../cursor";
import { preloadGLTF, useGLTFModel } from "../gltf";

export const MODEL_URL = assetPath("/models/octopus-chef.glb");

if (typeof window !== "undefined") void preloadGLTF(MODEL_URL);

function waveAmount(react: number, reduce: boolean, cycles = 3) {
  const env = Math.sin(react * Math.PI);
  if (reduce) return 0.1 * env;
  const osc = 0.5 + 0.5 * Math.sin(react * Math.PI * cycles * 2 - Math.PI / 2);
  return env * (0.1 + 0.18 * osc);
}

type RigHandles = {
  body: THREE.Object3D | null;
  head: THREE.Object3D | null;
  fl1: THREE.Object3D | null;
  fl2: THREE.Object3D | null;
  eyePivotL: THREE.Object3D | null;
  eyePivotR: THREE.Object3D | null;
  openEyeL: THREE.Object3D | null;
  openEyeR: THREE.Object3D | null;
  happyEyeL: THREE.Object3D | null;
  happyEyeR: THREE.Object3D | null;
  bonitos: THREE.Object3D[];
};

function OctopusChefModel({
  view = "overview",
  hoverPos = null,
}: {
  view?: StallView;
  hoverPos?: [number, number, number] | null;
}) {
  const cursor = useHoverCursor();
  const { reduce } = useScene();
  const { pointer } = useThree();

  const rootRef = useRef<THREE.Group>(null);
  const flipActionRef = useRef<THREE.AnimationAction | null>(null);

  const clickStart = useRef<number | null>(null);
  const reactionKind = useRef(0);
  const clickCount = useRef(0);
  const greetStart = useRef<number | null>(null);
  const prevView = useRef<StallView>(view);
  const clockRef = useRef(0);
  const gazeYaw = useRef(0.06);
  const gazePitch = useRef(0.05);

  const scratchEuler = useRef(new THREE.Euler(0, 0, 0, "YXZ"));
  const scratchQuat = useRef(new THREE.Quaternion());
  const scratchFl1Quat = useRef(new THREE.Quaternion());
  const scratchFl2Quat = useRef(new THREE.Quaternion());
  const fl1RestLocalAxis = useRef(new THREE.Vector3(0, 0, 1));
  const fl2RestLocalAxis = useRef(new THREE.Vector3(0, 0, 1));
  const headRestQuat = useRef(new THREE.Quaternion());
  const bodyRestQuat = useRef(new THREE.Quaternion());
  const smoothedHeadQuat = useRef(new THREE.Quaternion());
  const smoothedBodyQuat = useRef(new THREE.Quaternion());
  const targetHeadQuat = useRef(new THREE.Quaternion());
  const targetBodyQuat = useRef(new THREE.Quaternion());

  const { scene, animations } = useGLTFModel(MODEL_URL);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const mixer = useMemo(() => new THREE.AnimationMixer(clonedScene), [clonedScene]);

  const handles = useMemo<RigHandles>(() => {
    const happyL = clonedScene.getObjectByName("HappyEye_L") ?? null;
    const happyR = clonedScene.getObjectByName("HappyEye_R") ?? null;
    if (happyL) happyL.visible = false;
    if (happyR) happyR.visible = false;

    const fl1 = clonedScene.getObjectByName("Tentacle_FL_1") ?? null;
    const fl2 = clonedScene.getObjectByName("Tentacle_FL_2") ?? null;
    clonedScene.updateMatrixWorld(true);
    const worldQ = new THREE.Quaternion();
    if (fl1) {
      // Transform world-rig +Z bend axis into Tentacle_FL_1 rest local space once
      fl1.getWorldQuaternion(worldQ);
      fl1RestLocalAxis.current.set(0, 0, 1).applyQuaternion(worldQ.invert()).normalize();
    }
    if (fl2) {
      fl2.getWorldQuaternion(worldQ);
      fl2RestLocalAxis.current.set(0, 0, 1).applyQuaternion(worldQ.invert()).normalize();
    }

    const bonitos: THREE.Object3D[] = [];
    for (let i = 0; i < 3; i += 1) {
      const b = clonedScene.getObjectByName(`Octopus_Bonito_${i}`);
      if (b) bonitos.push(b);
    }

    return {
      body: clonedScene.getObjectByName("Body") ?? null,
      head: clonedScene.getObjectByName("Head") ?? null,
      fl1,
      fl2,
      eyePivotL: clonedScene.getObjectByName("EyePivot_L") ?? null,
      eyePivotR: clonedScene.getObjectByName("EyePivot_R") ?? null,
      openEyeL: clonedScene.getObjectByName("OpenEye_L") ?? null,
      openEyeR: clonedScene.getObjectByName("OpenEye_R") ?? null,
      happyEyeL: happyL,
      happyEyeR: happyR,
      bonitos,
    };
  }, [clonedScene]);

  // Configure cast/receive shadows and balanced PBR environment reflections for both day & night stall light.
  useLayoutEffect(() => {
    const tunedMaterials = new Set<THREE.Material>();
    clonedScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !tunedMaterials.has(m)) {
            tunedMaterials.add(m);
            if (m instanceof THREE.MeshStandardMaterial) {
              m.envMapIntensity = 0.85;
              m.needsUpdate = true;
            }
          }
        }
      }
    });
  }, [clonedScene]);

  // Prepare the Blender FlipCycle action for deterministic phase evaluation every frame (synced to Griddle).
  useEffect(() => {
    const clip = animations.find((a) => a.name === "FlipCycle");
    const flipAction = clip ? mixer.clipAction(clip, clonedScene) : null;
    flipActionRef.current = flipAction;
    if (!flipAction) return;
    flipAction.reset();
    flipAction.setLoop(THREE.LoopRepeat, Infinity);
    flipAction.play();
    flipAction.paused = true;
    flipAction.time = 0;
    mixer.update(0);
    if (handles.head) {
      headRestQuat.current.copy(handles.head.quaternion);
      smoothedHeadQuat.current.copy(handles.head.quaternion);
    }
    if (handles.body) {
      bodyRestQuat.current.copy(handles.body.quaternion);
      smoothedBodyQuat.current.copy(handles.body.quaternion);
    }
    return () => {
      flipAction.stop();
      mixer.stopAllAction();
      flipActionRef.current = null;
    };
  }, [animations, clonedScene, handles, mixer]);

  // Play a warm greeting nod + wave whenever stepping up into Counter View.
  useEffect(() => {
    if (prevView.current !== "counter" && view === "counter") {
      greetStart.current = clockRef.current;
    }
    prevView.current = view;
  }, [view]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const safeDt = Math.min(dt, 0.05);
    clockRef.current = t;

    // 1. Evaluate skeletal FlipCycle clip on the shared calm period (5.5s idle + 2.3s flip) and soften snaps.
    const flipAction = flipActionRef.current;
    const flipState = getChefFlipState(t);
    if (flipAction) {
      const dur = flipAction.getClip().duration || O.flipDuration;
      flipAction.time = reduce || !flipState.active ? 0 : flipState.phase * dur;
      mixer.update(0);
    }

    if (handles.body) {
      targetBodyQuat.current.copy(bodyRestQuat.current).slerp(handles.body.quaternion, 0.55);
      if (reduce) smoothedBodyQuat.current.copy(bodyRestQuat.current);
      else smoothedBodyQuat.current.slerp(targetBodyQuat.current, Math.min(1, safeDt * 6.5));
      handles.body.quaternion.copy(smoothedBodyQuat.current);
    }
    if (handles.head) {
      targetHeadQuat.current.copy(headRestQuat.current).slerp(handles.head.quaternion, 0.42);
      if (reduce) smoothedHeadQuat.current.copy(headRestQuat.current);
      else smoothedHeadQuat.current.slerp(targetHeadQuat.current, Math.min(1, safeDt * 5.2));
      handles.head.quaternion.copy(smoothedHeadQuat.current);
    }

    let react = 0;
    if (clickStart.current !== null) {
      const elapsed = t - clickStart.current;
      const dur = reactionKind.current === 1 ? 1.25 : O.clickDuration;
      if (elapsed >= dur) clickStart.current = null;
      else react = elapsed / dur;
    }

    let greet = 0;
    if (greetStart.current !== null) {
      const elapsed = t - greetStart.current;
      if (elapsed >= 1.45) greetStart.current = null;
      else greet = elapsed / 1.45;
    }

    // 2. Root idle settle + interactive click hops, 360 twirl, double-bounce, and greeting hop.
    if (rootRef.current) {
      const idleBob = reduce ? 0 : Math.sin(t * O.bobSpeed) * O.bobAmp * 0.45;
      let hop = 0;
      let sx = 1;
      let sy = 1;
      let rotY = 0;
      let rotZ = 0;

      if (react > 0) {
        if (reduce) {
          hop = Math.sin(react * Math.PI) * O.clickHopHeight * 0.35;
        } else if (reactionKind.current === 0) {
          hop = Math.sin(react * Math.PI) * O.clickHopHeight;
          const stretch = Math.sin(react * Math.PI * 2) * 0.08 * (1 - react);
          sx = 1 - stretch * 0.55;
          sy = 1 + stretch;
          rotZ = Math.sin(react * Math.PI * 4) * 0.14 * (1 - react);
        } else if (reactionKind.current === 1) {
          hop = Math.sin(react * Math.PI) * O.clickHopHeight * 0.85;
          rotY = Math.sin(react * Math.PI * 3) * 0.2 * (1 - react);
          rotZ = Math.sin(react * Math.PI * 3) * 0.09 * (1 - react);
        } else {
          hop = Math.abs(Math.sin(react * Math.PI * 2)) * O.clickHopHeight * 0.92;
          const stretch = Math.sin(react * Math.PI * 4) * 0.065 * (1 - react);
          sx = 1 - stretch * 0.45;
          sy = 1 + stretch;
          rotZ = Math.sin(react * Math.PI * 6) * 0.16 * (1 - react);
        }
      } else if (greet > 0 && !reduce) {
        hop = Math.sin(greet * Math.PI) * 0.036;
        rotZ = Math.sin(greet * Math.PI * 2) * 0.06 * (1 - greet);
      }

      rootRef.current.position.y = O.position[1] + idleBob + hop;
      rootRef.current.scale.set(O.scale * sx, O.scale * sy, O.scale * sx);
      rootRef.current.rotation.y = rotY;
      rootRef.current.rotation.z = rotZ;
    }

    // 3. Calm autonomous gaze without abrupt idle-end head dips, blended gently on Head.
    const slowPhase = (t % 18) / 18;
    const isWinking = !reduce && react === 0 && greet === 0 && !hoverPos && slowPhase > 0.72 && slowPhase < 0.76;

    let desiredYaw = 0.02;
    let desiredPitch = 0.015;
    if (!reduce) {
      if (hoverPos) {
        const dx = hoverPos[0] - O.position[0];
        const dz = hoverPos[2] - O.position[2];
        desiredYaw = THREE.MathUtils.clamp(Math.atan2(dx, Math.max(0.25, dz)) * 0.56, -0.40, 0.40);
        desiredPitch = 0.14;
      } else if (react > 0) {
        desiredYaw = reactionKind.current === 1 ? 0 : Math.sin(react * Math.PI * 3) * 0.16;
        desiredPitch = -0.05;
      } else if (greet > 0) {
        desiredYaw = Math.sin(greet * Math.PI * 2) * 0.10;
        desiredPitch = -0.04 * Math.sin(greet * Math.PI);
      } else {
        const scanYaw =
          slowPhase > 0.16 && slowPhase < 0.36 && !flipState.active
            ? Math.sin(((slowPhase - 0.16) / 0.2) * Math.PI * 2) * 0.08
            : 0;
        const pointerYaw = view === "counter" ? THREE.MathUtils.clamp(pointer.x * 0.16, -0.16, 0.16) : 0;
        const pointerPitch = view === "counter" ? THREE.MathUtils.clamp(-pointer.y * 0.09, -0.09, 0.09) : 0;
        desiredYaw = 0.02 + Math.sin(t * 0.72) * 0.022 + scanYaw + pointerYaw;
        desiredPitch = 0.015 + pointerPitch;
      }
    } else {
      desiredYaw = 0;
      desiredPitch = 0;
    }

    const gk = reduce ? 1 : Math.min(1, safeDt * 7.5);
    gazeYaw.current += (desiredYaw - gazeYaw.current) * gk;
    gazePitch.current += (desiredPitch - gazePitch.current) * gk;

    if (handles.head) {
      scratchEuler.current.set(gazePitch.current, gazeYaw.current, 0, "YXZ");
      scratchQuat.current.setFromEuler(scratchEuler.current);
      // Pre-multiply additive gaze cleanly in Body/Head space after FlipCycle evaluation.
      handles.head.quaternion.premultiply(scratchQuat.current);
    }

    // 4. Expressive extra wave on front-left curling tentacle for greet, hover & click reactions.
    if ((handles.fl1 || handles.fl2) && !reduce) {
      const flourish = slowPhase > 0.44 && slowPhase < 0.54 ? Math.sin(((slowPhase - 0.44) / 0.1) * Math.PI) * 0.09 : 0;
      const hoverPresent = hoverPos && hoverPos[0] <= 0.15 ? 0.14 : 0;
      const greetEnv = greet > 0 ? Math.sin(greet * Math.PI) : 0;
      const greetWave = greetEnv * (0.1 + 0.16 * (0.5 + 0.5 * Math.sin(greet * Math.PI * 5 - Math.PI / 2)));
      const reactWave = react > 0 ? waveAmount(react, reduce, reactionKind.current === 2 ? 4 : 3) : 0;
      const extraLift = Math.max(0, Math.min(0.32, flourish + hoverPresent + greetWave + reactWave * 0.85));
      if (extraLift > 1e-4) {
        if (handles.fl1) {
          scratchFl1Quat.current.setFromAxisAngle(fl1RestLocalAxis.current, -extraLift * 0.5);
          handles.fl1.quaternion.multiply(scratchFl1Quat.current);
        }
        if (handles.fl2) {
          scratchFl2Quat.current.setFromAxisAngle(fl2RestLocalAxis.current, -extraLift * 0.65);
          handles.fl2.quaternion.multiply(scratchFl2Quat.current);
        }
      }
    }

    // 5. Crown bonito flake gentle heat flutter.
    if (!reduce && handles.bonitos.length > 0) {
      handles.bonitos.forEach((child, idx) => {
        const phase = Math.sin(t * 2.8 + idx * 1.7) * 0.06;
        child.rotation.z = phase;
      });
    }

    // 6. Blinking, winking, and happy ^ ^ squint arcs.
    const bothHappy = !reduce && ((react > 0.05 && react < 0.72) || (greet > 0.12 && greet < 0.68));
    let leftBlink = 1;
    let rightBlink = 1;
    if (!bothHappy && !isWinking && !reduce) {
      const cycle = t % O.blinkPeriod;
      if (cycle < O.blinkDuration) {
        const s = Math.max(0.08, 1 - Math.sin((cycle / O.blinkDuration) * Math.PI) * 0.92);
        leftBlink = s;
        rightBlink = s;
      }
    }
    if (handles.eyePivotL) handles.eyePivotL.scale.y = leftBlink;
    if (handles.eyePivotR) handles.eyePivotR.scale.y = rightBlink;
    if (handles.openEyeL) handles.openEyeL.visible = !bothHappy;
    if (handles.openEyeR) handles.openEyeR.visible = !bothHappy && !isWinking;
    if (handles.happyEyeL) handles.happyEyeL.visible = bothHappy;
    if (handles.happyEyeR) handles.happyEyeR.visible = bothHappy || isWinking;
  });

  const handleClick = () => {
    reactionKind.current = clickCount.current % 3;
    clickCount.current += 1;
    clickStart.current = clockRef.current;
  };

  return (
    <group
      ref={rootRef}
      position={O.position}
      scale={O.scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        cursor.over();
      }}
      onPointerOut={() => {
        cursor.out();
      }}
      onClick={(e) => {
        e.stopPropagation();
        handleClick();
      }}
    >
      {/* Flattened invisible hit sphere strictly behind griddle balls so front-row taps never get stolen. */}
      <mesh position={[0, 0.24, -0.02]} scale={[1.1, 1.0, 0.56]} visible={false}>
        <sphereGeometry args={[O.hitRadius, 10, 8]} />
      </mesh>
      <primitive object={clonedScene} />
    </group>
  );
}

export default function OctopusChef({
  view = "overview",
  hoverPos = null,
}: {
  view?: StallView;
  hoverPos?: [number, number, number] | null;
}) {
  return (
    <Suspense fallback={null}>
      <OctopusChefModel view={view} hoverPos={hoverPos} />
    </Suspense>
  );
}
