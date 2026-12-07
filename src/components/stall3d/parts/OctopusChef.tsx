"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { StallView } from "@/components/stall-shared";
import { colors, octopusChef as O } from "../config";
import { useScene } from "../context";
import { useHoverCursor } from "../cursor";
import { octopusHeadTextures, woodPBR } from "../textures";
import { getBonitoFlakeGeometry } from "./Griddle";

type SuctionCup = { pos: [number, number, number]; r: number };

const SUCKER_COLOR = "#f5e3d6";
const EYE_OPEN_Z = 0.014;

/**
 * Builds a smoothly tapered organic tentacle mesh along a 3D Catmull-Rom curve,
 * capped cleanly at the tip, plus matching inner suction-cup bead positions.
 */
function createTaperedTentacle(
  pts: [number, number, number][],
  baseRadius: number,
  tipRadius: number,
  suckerStops: number[] = [],
  tubularSegments = 28,
  radialSegments = 16,
) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  const radiusAt = (t: number) =>
    t > 0.92
      ? tipRadius * Math.cos(((t - 0.92) / 0.08) * (Math.PI * 0.46))
      : THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, 0.85));

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radiusAt(t);

    for (let j = 0; j <= radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      positions.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
      normals.push(nx, ny, nz);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Compute slightly embedded suction cups facing downward/forward along the curve.
  const pref = new THREE.Vector3(0, -0.58, 0.82).normalize();
  const suckers: SuctionCup[] = suckerStops.map((t) => {
    const p = curve.getPointAt(t);
    const tang = curve.getTangentAt(t);
    const out = pref.clone().addScaledVector(tang, -pref.dot(tang));
    if (out.lengthSq() < 0.001) out.set(0, 0, 1);
    out.normalize();
    const localR = radiusAt(t);
    const pos = p.clone().addScaledVector(out, localR * 0.82);
    return { pos: [pos.x, pos.y, pos.z], r: Math.max(0.007, localR * 0.4) };
  });

  return { geo, suckers };
}

/**
 * Builds the raised creamy-white zigzag mayo ribbon hugging the top-front sauce
 * dome of the octopus head, echoing public/images/logo.png, with rounded end caps.
 */
function createMayoZigzagGeometry() {
  const [sx, sy, sz] = O.headScale;
  const r = O.headRadius * 1.04;
  const stops: [number, number][] = [
    [0.84, -0.58],
    [0.44, -0.36],
    [0.82, -0.14],
    [0.39, 0.08],
    [0.82, 0.27],
    [0.46, 0.48],
    [0.78, 0.64],
  ];
  const pts = stops.map(([theta, phi]) => {
    const sinT = Math.sin(theta);
    return new THREE.Vector3(
      r * sx * sinT * Math.sin(phi),
      r * sy * Math.cos(theta),
      r * sz * sinT * Math.cos(phi),
    );
  });
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.32);
  const tube = new THREE.TubeGeometry(curve, 64, 0.0155, 14, false);
  return { tube, startCap: pts[0]!.toArray() as [number, number, number], endCap: pts[pts.length - 1]!.toArray() as [number, number, number] };
}

function waveAmount(react: number, reduce: boolean, cycles = 4) {
  if (reduce) return 0.12 * Math.sin(react * Math.PI);
  return Math.sin(react * Math.PI * cycles) * 0.34 * (1 - react * 0.4) + 0.18 * Math.sin(react * Math.PI);
}

export default function OctopusChef({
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
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const leftOpenRef = useRef<THREE.Group>(null);
  const rightOpenRef = useRef<THREE.Group>(null);
  const leftHappyRef = useRef<THREE.Mesh>(null);
  const rightHappyRef = useRef<THREE.Mesh>(null);
  const leftCheekRef = useRef<THREE.Mesh>(null);
  const rightCheekRef = useRef<THREE.Mesh>(null);
  const smileRef = useRef<THREE.Mesh>(null);
  const crownFlakesRef = useRef<THREE.Group>(null);
  const leftWaveRef = useRef<THREE.Group>(null);
  const rightWaveRef = useRef<THREE.Group>(null);
  const workArmRef = useRef<THREE.Group>(null);
  const pickRef = useRef<THREE.Group>(null);

  const clickStart = useRef<number | null>(null);
  const reactionKind = useRef(0);
  const clickCount = useRef(0);
  const greetStart = useRef<number | null>(null);
  const prevView = useRef<StallView>(view);
  const clockRef = useRef(0);
  const gazeYaw = useRef(0.06);
  const gazePitch = useRef(0.05);

  const headTex = useMemo(
    () => octopusHeadTextures(colors.octopusHead, colors.octopusSauce, colors.octopusOutline),
    [],
  );
  const handleWood = useMemo(() => woodPBR(colors.pickHandle, 2, [1, 1], 143), []);
  const mayo = useMemo(() => createMayoZigzagGeometry(), []);
  const flakeGeo = getBonitoFlakeGeometry();

  const pickHandleGeo = useMemo(
    () =>
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, -0.012),
          new THREE.Vector2(0.0115, -0.012),
          new THREE.Vector2(0.0135, 0.01),
          new THREE.Vector2(0.0125, 0.045),
          new THREE.Vector2(0.0165, 0.088),
          new THREE.Vector2(0.012, 0.105),
          new THREE.Vector2(0.0, 0.107),
        ],
        18,
      ),
    [],
  );

  const tentacles = useMemo(() => {
    return {
      outerLeft: createTaperedTentacle(
        [
          [-0.08, -0.12, 0.01],
          [-0.19, -0.18, 0.03],
          [-0.27, -0.15, 0.05],
          [-0.26, -0.07, 0.06],
        ],
        0.044,
        0.016,
        [0.24, 0.44, 0.64, 0.82],
      ),
      innerLeft: createTaperedTentacle(
        [
          [-0.05, -0.14, 0.04],
          [-0.12, -0.22, 0.07],
          [-0.17, -0.21, 0.09],
          [-0.15, -0.16, 0.1],
        ],
        0.038,
        0.015,
        [0.28, 0.54, 0.78],
      ),
      outerRight: createTaperedTentacle(
        [
          [0.09, -0.12, 0.0],
          [0.2, -0.17, 0.01],
          [0.28, -0.13, 0.02],
          [0.27, -0.06, 0.03],
        ],
        0.042,
        0.016,
        [0.24, 0.45, 0.65, 0.82],
      ),
      workArm: createTaperedTentacle(
        [
          [0.0, 0.0, 0.0],
          [0.08, -0.025, 0.03],
          [0.16, -0.045, 0.04],
          [0.215, -0.025, 0.035],
        ],
        0.04,
        0.019,
        [0.3, 0.55, 0.78],
      ),
      backLeft: createTaperedTentacle(
        [
          [-0.07, -0.13, -0.04],
          [-0.13, -0.25, -0.1],
          [-0.17, -0.35, -0.13],
        ],
        0.042,
        0.02,
      ),
      backRight: createTaperedTentacle(
        [
          [0.07, -0.13, -0.04],
          [0.13, -0.25, -0.1],
          [0.17, -0.35, -0.13],
        ],
        0.042,
        0.02,
      ),
    };
  }, []);

  // Play a warm greeting nod + wave whenever stepping up into Counter View.
  useEffect(() => {
    if (prevView.current !== "counter" && view === "counter") {
      greetStart.current = clockRef.current;
    }
    prevView.current = view;
  }, [view]);

  useEffect(
    () => () => {
      mayo.tube.dispose();
      pickHandleGeo.dispose();
      Object.values(tentacles).forEach((t) => t.geo.dispose());
    },
    [mayo.tube, pickHandleGeo, tentacles],
  );

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    clockRef.current = t;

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

    // Body bob, click hop, 360 twirl, or excited double-bounce
    if (rootRef.current) {
      const idleBob = reduce ? 0 : Math.sin(t * O.bobSpeed) * O.bobAmp;
      let hop = 0;
      let sx = 1;
      let sy = 1;
      let rotY = 0;
      let rotZ = reduce ? 0 : Math.sin(t * 1.15) * 0.032;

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
          hop = Math.sin(react * Math.PI) * O.clickHopHeight * 0.75;
          const spinEase = 1 - Math.pow(1 - react, 3);
          rotY = spinEase * Math.PI * 2;
          rotZ = Math.sin(react * Math.PI * 2) * 0.07;
        } else {
          // Excited rapid double bounce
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

    // Takoyaki flip cycle synced to Griddle back-row ball #3
    const flipPhase = (t % O.flipCycleSeconds) / O.flipCycleSeconds;
    const flick = !reduce && flipPhase > 0.45 && flipPhase < 0.82 ? Math.sin(((flipPhase - 0.45) / 0.37) * Math.PI) : 0;

    // Slow autonomous chef routine (~11s loop): inspect griddle -> tentacle flourish -> cute customer glance + wink
    const slowPhase = (t % 11) / 11;
    const isWinking = !reduce && react === 0 && greet === 0 && !hoverPos && slowPhase > 0.78 && slowPhase < 0.84;

    // Compute smooth head target yaw & pitch
    let desiredYaw = 0.06;
    let desiredPitch = 0.05 + flick * 0.05;
    if (!reduce) {
      if (hoverPos) {
        const dx = hoverPos[0] - O.position[0];
        const dz = hoverPos[2] - O.position[2];
        desiredYaw = THREE.MathUtils.clamp(Math.atan2(dx, Math.max(0.25, dz)) * 0.58, -0.42, 0.42);
        desiredPitch = 0.14;
      } else if (react > 0) {
        desiredYaw = reactionKind.current === 1 ? 0 : Math.sin(react * Math.PI * 3) * 0.18;
        desiredPitch = -0.04;
      } else if (greet > 0) {
        desiredYaw = Math.sin(greet * Math.PI * 2) * 0.12;
        desiredPitch = -0.08 * Math.sin(greet * Math.PI);
      } else {
        const scanYaw = slowPhase > 0.14 && slowPhase < 0.42 ? Math.sin(((slowPhase - 0.14) / 0.28) * Math.PI * 2) * 0.16 : 0;
        const glanceUp = slowPhase > 0.76 && slowPhase < 0.9 ? -0.1 * Math.sin(((slowPhase - 0.76) / 0.14) * Math.PI) : 0;
        const pointerYaw = view === "counter" ? THREE.MathUtils.clamp(pointer.x * 0.16, -0.16, 0.16) : 0;
        const pointerPitch = view === "counter" ? THREE.MathUtils.clamp(-pointer.y * 0.09, -0.09, 0.09) : 0;
        desiredYaw = 0.04 + Math.sin(t * 1.05) * 0.04 + scanYaw + pointerYaw;
        desiredPitch = 0.05 + flick * 0.05 + glanceUp + pointerPitch;
      }
    }

    const gk = reduce ? 1 : Math.min(1, dt * 7.5);
    gazeYaw.current += (desiredYaw - gazeYaw.current) * gk;
    gazePitch.current += (desiredPitch - gazePitch.current) * gk;
    if (headRef.current) {
      headRef.current.rotation.y = gazeYaw.current;
      headRef.current.rotation.x = gazePitch.current;
    }

    // Dance crown bonito flakes slightly on top of chef's head
    if (crownFlakesRef.current && !reduce) {
      crownFlakesRef.current.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(t * 2.8 + idx * 1.7) * 0.22;
        child.rotation.x = 0.15 + Math.cos(t * 2.1 + idx) * 0.14;
      });
    }

    // Eye blinking, happy squint (^ ^), and one-eyed wink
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
    if (leftEyeRef.current) leftEyeRef.current.scale.y = leftBlink;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = rightBlink;
    if (leftOpenRef.current) leftOpenRef.current.visible = !bothHappy;
    if (rightOpenRef.current) rightOpenRef.current.visible = !bothHappy && !isWinking;
    if (leftHappyRef.current) leftHappyRef.current.visible = bothHappy;
    if (rightHappyRef.current) rightHappyRef.current.visible = bothHappy || isWinking;

    const cheerScale = bothHappy || isWinking ? 1.15 : 1;
    if (leftCheekRef.current) leftCheekRef.current.scale.set(1.25 * cheerScale, 0.78 * cheerScale, 0.35);
    if (rightCheekRef.current) rightCheekRef.current.scale.set(1.25 * cheerScale, 0.78 * cheerScale, 0.35);
    if (smileRef.current) {
      const sySmile = bothHappy ? 1.24 : 1;
      smileRef.current.scale.set(bothHappy ? 1.1 : 1, sySmile, 1);
    }

    // Side tentacles: calm idle sway, periodic flourish, presenting lift on hover, greet & click waves
    const flourish = !reduce && slowPhase > 0.54 && slowPhase < 0.7 ? Math.sin(((slowPhase - 0.54) / 0.16) * Math.PI) * 0.22 : 0;
    const hoverPresent = !reduce && hoverPos && hoverPos[0] <= 0.15 ? 0.18 : 0;
    const greetWave = !reduce && greet > 0 ? Math.sin(greet * Math.PI * 3) * 0.28 * (1 - greet * 0.35) + 0.14 * Math.sin(greet * Math.PI) : 0;

    if (leftWaveRef.current) {
      const idle = reduce ? 0 : Math.sin(t * 2.2) * 0.07;
      const wave = react > 0 ? waveAmount(react, reduce, reactionKind.current === 2 ? 6 : 4) : 0;
      leftWaveRef.current.rotation.z = idle - wave - flourish - hoverPresent - greetWave;
    }
    if (rightWaveRef.current) {
      const idle = reduce ? 0 : Math.cos(t * 2.0 + 0.8) * 0.06;
      const wave = react > 0 ? waveAmount(react, reduce, reactionKind.current === 2 ? 6 : 4) : 0;
      const rightPresent = !reduce && hoverPos && hoverPos[0] > 0.15 ? 0.16 : 0;
      rightWaveRef.current.rotation.z = idle + wave + rightPresent;
    }

    // Working tentacle + takoyaki pick flipping motion synced to Griddle's back-row ball
    if (workArmRef.current && pickRef.current) {
      if (reduce) {
        workArmRef.current.rotation.set(0, 0, 0);
        pickRef.current.rotation.set(0.15, 0, -0.58);
      } else {
        let dip = 0;
        let lift = 0;
        if (flipPhase > 0.28 && flipPhase <= 0.5) {
          dip = Math.sin(((flipPhase - 0.28) / 0.22) * Math.PI);
        } else if (flipPhase > 0.5 && flipPhase <= 0.84) {
          lift = Math.sin(((flipPhase - 0.5) / 0.34) * Math.PI);
        }
        const happyRaise =
          react > 0
            ? Math.sin(react * Math.PI) * (reactionKind.current === 1 ? 0.56 : 0.42)
            : greet > 0
              ? Math.sin(greet * Math.PI) * 0.2
              : 0;
        workArmRef.current.rotation.z = -dip * 0.18 + lift * 0.36 + happyRaise;
        workArmRef.current.rotation.x = dip * 0.14 - lift * 0.16;
        pickRef.current.rotation.z = -0.58 - dip * 0.22 + lift * 0.46;
        pickRef.current.rotation.x = 0.16 + dip * 0.18 - lift * 0.24;
      }
    }
  });

  const handleClick = () => {
    reactionKind.current = clickCount.current % 3;
    clickCount.current += 1;
    clickStart.current = clockRef.current;
  };

  const renderSuctionCups = (suckers: SuctionCup[], prefix: string) =>
    suckers.map((s, idx) => (
      <mesh key={`${prefix}-${idx}`} position={s.pos}>
        <sphereGeometry args={[s.r, 10, 8]} />
        <meshStandardMaterial color={SUCKER_COLOR} roughness={0.5} />
      </mesh>
    ));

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
      {/* Flattened invisible hit volume kept strictly behind the front-row clickable balls */}
      <mesh position={[0, -0.02, -0.02]} scale={[1.15, 1.05, 0.58]} visible={false}>
        <sphereGeometry args={[O.hitRadius, 10, 8]} />
      </mesh>

      {/* Head assembly */}
      <group ref={headRef}>
        {/* Smooth high-res takoyaki-batter head with glossy scalloped sauce cap */}
        <mesh scale={O.headScale} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow>
          <sphereGeometry args={[O.headRadius, 48, 36]} />
          <meshPhysicalMaterial
            map={headTex.map}
            bumpMap={headTex.bumpMap}
            bumpScale={0.004}
            roughnessMap={headTex.roughnessMap}
            roughness={0.82}
            metalness={0.03}
            clearcoat={0.34}
            clearcoatRoughness={0.32}
          />
        </mesh>

        {/* Plump smooth 3D creamy-white mayo ribbon with rounded end caps */}
        <mesh geometry={mayo.tube} castShadow>
          <meshStandardMaterial color={colors.octopusMayo} roughness={0.34} metalness={0.02} />
        </mesh>
        <mesh position={mayo.startCap}>
          <sphereGeometry args={[0.0155, 12, 10]} />
          <meshStandardMaterial color={colors.octopusMayo} roughness={0.34} />
        </mesh>
        <mesh position={mayo.endCap}>
          <sphereGeometry args={[0.0155, 12, 10]} />
          <meshStandardMaterial color={colors.octopusMayo} roughness={0.34} />
        </mesh>

        {/* Miniature curled bonito flakes garnished atop the sauce crown */}
        <group ref={crownFlakesRef}>
          <mesh geometry={flakeGeo} position={[-0.022, O.headRadius * 0.94, 0.025]} rotation={[0.16, 0.45, 0]} scale={[0.78, 0.78, 0.78]}>
            <meshStandardMaterial color={colors.bonito} roughness={0.68} transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={flakeGeo} position={[0.022, O.headRadius * 0.93, 0.01]} rotation={[0.12, -0.55, 0]} scale={[0.72, 0.72, 0.72]}>
            <meshStandardMaterial color="#e0a372" roughness={0.68} transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
        </group>

        {/* Left & right eyes: open double-catchlight eyes + happy-squint arcs (^ ^) for winks/greetings/hops */}
        {[-1, 1].map((sx) => (
          <group
            key={`eye${sx}`}
            ref={sx < 0 ? leftEyeRef : rightEyeRef}
            position={[sx * O.eyeOffset[0], O.eyeOffset[1], O.eyeOffset[2]]}
          >
            <group ref={sx < 0 ? leftOpenRef : rightOpenRef}>
              <mesh scale={[1, 1, 0.65]}>
                <sphereGeometry args={[O.eyeRadius, 24, 18]} />
                <meshPhysicalMaterial color={colors.octopusOutline} roughness={0.18} metalness={0.05} clearcoat={0.65} />
              </mesh>
              <mesh position={[0.006, 0.007, EYE_OPEN_Z]}>
                <sphereGeometry args={[0.0065, 12, 10]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh position={[-0.0055, -0.005, EYE_OPEN_Z]}>
                <sphereGeometry args={[0.003, 10, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
            <mesh ref={sx < 0 ? leftHappyRef : rightHappyRef} visible={false} position={[0, -0.004, 0.005]}>
              <torusGeometry args={[0.021, 0.0058, 10, 18, Math.PI]} />
              <meshStandardMaterial color={colors.octopusOutline} roughness={0.32} />
            </mesh>
          </group>
        ))}

        {/* Rosy warm blush ovals */}
        {[-1, 1].map((sx) => (
          <mesh
            key={`cheek${sx}`}
            ref={sx < 0 ? leftCheekRef : rightCheekRef}
            position={[sx * O.cheekOffset[0], O.cheekOffset[1], O.cheekOffset[2]]}
            rotation={[0, sx * 0.42, 0]}
            scale={[1.25, 0.78, 0.35]}
          >
            <sphereGeometry args={[O.cheekRadius, 18, 12]} />
            <meshStandardMaterial color={colors.octopusCheek} roughness={0.85} transparent opacity={0.74} />
          </mesh>
        ))}

        {/* Cute dark-cocoa U-shaped smile */}
        <mesh ref={smileRef} position={O.smileOffset} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[O.smileRadius, O.smileTube, 12, 24, Math.PI]} />
          <meshStandardMaterial color={colors.octopusOutline} roughness={0.32} />
        </mesh>
      </group>

      {/* Soft cream lower collar connecting head and tentacles */}
      <mesh position={[0, -0.145, -0.015]} scale={[1.15, 0.65, 0.92]}>
        <sphereGeometry args={[0.105, 24, 18]} />
        <meshStandardMaterial color={colors.octopusTentacle} roughness={0.62} />
      </mesh>

      {/* Curling left tentacles + suction cups */}
      <group ref={leftWaveRef}>
        <mesh geometry={tentacles.outerLeft.geo} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.56} />
        </mesh>
        {renderSuctionCups(tentacles.outerLeft.suckers, "ol")}
        <mesh geometry={tentacles.innerLeft.geo} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.56} />
        </mesh>
        {renderSuctionCups(tentacles.innerLeft.suckers, "il")}
      </group>

      {/* Curling outer right tentacle + suction cups */}
      <group ref={rightWaveRef}>
        <mesh geometry={tentacles.outerRight.geo} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.56} />
        </mesh>
        {renderSuctionCups(tentacles.outerRight.suckers, "or")}
      </group>

      {/* Back stabilizing tentacles */}
      <mesh geometry={tentacles.backLeft.geo} castShadow>
        <meshStandardMaterial color={colors.octopusSucker} roughness={0.65} />
      </mesh>
      <mesh geometry={tentacles.backRight.geo} castShadow>
        <meshStandardMaterial color={colors.octopusSucker} roughness={0.65} />
      </mesh>

      {/* Right-front working tentacle + suction cups gripping the turned wooden takoyaki pick */}
      <group ref={workArmRef} position={[0.085, -0.11, 0.028]}>
        <mesh geometry={tentacles.workArm.geo} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.56} />
        </mesh>
        {renderSuctionCups(tentacles.workArm.suckers, "wa")}
        <group ref={pickRef} position={[0.215, -0.025, 0.035]} rotation={[0.14, 0, -0.46]}>
          <mesh geometry={pickHandleGeo} castShadow>
            <meshStandardMaterial map={handleWood.map} roughness={0.54} />
          </mesh>
          <mesh position={[0, -0.015, 0]}>
            <cylinderGeometry args={[0.0128, 0.0112, 0.016, 16]} />
            <meshStandardMaterial color={colors.brass} metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh position={[0, -0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.0132, 0.0018, 8, 18]} />
            <meshStandardMaterial color={colors.brass} metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.095, 0]} castShadow>
            <cylinderGeometry args={[0.0055, 0.0018, 0.15, 16]} />
            <meshStandardMaterial color={colors.pickNeedle} metalness={0.92} roughness={0.16} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
