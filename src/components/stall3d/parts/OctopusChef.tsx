"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { colors, octopusChef as O } from "../config";
import { useScene } from "../context";
import { octopusHeadTextures } from "../textures";
import { useHoverCursor } from "../cursor";

/**
 * Builds a smoothly tapered organic tentacle mesh along a 3D Catmull-Rom curve,
 * capped neatly at the tip so every curling arm reads like a vinyl figurine.
 */
function createTaperedTentacle(
  pts: [number, number, number][],
  baseRadius: number,
  tipRadius: number,
  tubularSegments = 16,
  radialSegments = 8,
) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Gentle organic taper with a rounded tip finish
    const r =
      t > 0.92
        ? tipRadius * Math.cos(((t - 0.92) / 0.08) * (Math.PI * 0.46))
        : THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, 0.85));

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
  return geo;
}

/**
 * Builds the raised creamy-white zigzag mayo ribbon hugging the top-front sauce
 * dome of the octopus head, echoing public/images/logo.png.
 */
function createMayoZigzagGeometry() {
  const [sx, sy, sz] = O.headScale;
  const r = O.headRadius * 1.04;
  // Spherical angles (theta from north pole, phi around +z front where phi=0 is +z)
  // Draped clearly across the upper-front brown sauce forehead just like logo.png.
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
  return new THREE.TubeGeometry(curve, 36, 0.0155, 7, false);
}

// Procedural cartoon Octopus Chef standing behind the griddle: takoyaki head
// matching public/images/logo.png, creamy curling tentacles, a right working
// tentacle flipping a back-row takoyaki ball with a wooden-handled pick, gentle
// idle breathing/blinking, and a cheerful hop & wave when clicked.
// Click wave of the side tentacles; under reduced motion it is one slow, small lift
// instead of four quick flaps.
function waveAmount(react: number, reduce: boolean) {
  if (reduce) return 0.12 * Math.sin(react * Math.PI);
  return Math.sin(react * Math.PI * 4) * 0.34 * (1 - react * 0.4) + 0.18 * Math.sin(react * Math.PI);
}

export default function OctopusChef() {
  const cursor = useHoverCursor();
  const { reduce } = useScene();
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const leftWaveRef = useRef<THREE.Group>(null);
  const rightWaveRef = useRef<THREE.Group>(null);
  const workArmRef = useRef<THREE.Group>(null);
  const pickRef = useRef<THREE.Group>(null);
  const clickStart = useRef<number | null>(null);
  const clockRef = useRef(0);

  const headTex = useMemo(
    () => octopusHeadTextures(colors.octopusHead, colors.octopusSauce, colors.octopusOutline),
    [],
  );
  const mayoGeo = useMemo(() => createMayoZigzagGeometry(), []);

  const tentacles = useMemo(() => {
    return {
      // Signature logo-style outward curling left tentacle
      outerLeft: createTaperedTentacle(
        [
          [-0.08, -0.12, 0.01],
          [-0.19, -0.18, 0.03],
          [-0.27, -0.15, 0.05],
          [-0.26, -0.07, 0.06],
        ],
        0.044,
        0.016,
      ),
      // Front-left curling tentacle resting near the griddle rim
      innerLeft: createTaperedTentacle(
        [
          [-0.05, -0.14, 0.04],
          [-0.12, -0.22, 0.07],
          [-0.17, -0.21, 0.09],
          [-0.15, -0.16, 0.1],
        ],
        0.038,
        0.015,
      ),
      // Signature logo-style outward curling right tentacle
      outerRight: createTaperedTentacle(
        [
          [0.09, -0.12, 0.0],
          [0.2, -0.17, 0.01],
          [0.28, -0.13, 0.02],
          [0.27, -0.06, 0.03],
        ],
        0.042,
        0.016,
      ),
      // Working front-right tentacle reaching out-right to hold the takoyaki pick clearly above ball #3
      workArm: createTaperedTentacle(
        [
          [0.0, 0.0, 0.0],
          [0.08, -0.025, 0.03],
          [0.16, -0.045, 0.04],
          [0.215, -0.025, 0.035],
        ],
        0.04,
        0.019,
      ),
      // Back stabilizing tentacles anchoring the chef behind the griddle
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
  // Hand-built geometries aren't freed by R3F on unmount; release them ourselves.
  useEffect(
    () => () => {
      mayoGeo.dispose();
      Object.values(tentacles).forEach((g) => g.dispose());
    },
    [mayoGeo, tentacles],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    clockRef.current = t;

    // Click reaction progress in [0, 1]
    let react = 0;
    if (clickStart.current !== null) {
      const elapsed = t - clickStart.current;
      if (elapsed >= O.clickDuration) {
        clickStart.current = null;
      } else {
        react = elapsed / O.clickDuration;
      }
    }

    // Idle gentle bobbing & click hop + squash-and-stretch
    if (rootRef.current) {
      const idleBob = reduce ? 0 : Math.sin(t * O.bobSpeed) * O.bobAmp;
      const hop = react > 0 ? Math.sin(react * Math.PI) * O.clickHopHeight * (reduce ? 0.35 : 1) : 0;
      rootRef.current.position.y = O.position[1] + idleBob + hop;

      if (react > 0 && !reduce) {
        // Elastic squash-and-stretch + joyful side wiggle
        const stretch = Math.sin(react * Math.PI * 2) * 0.075 * (1 - react);
        rootRef.current.scale.set(O.scale * (1 - stretch * 0.55), O.scale * (1 + stretch), O.scale * (1 - stretch * 0.55));
        rootRef.current.rotation.z = Math.sin(react * Math.PI * 4) * 0.14 * (1 - react);
      } else {
        rootRef.current.scale.setScalar(O.scale);
        rootRef.current.rotation.z = reduce ? 0 : Math.sin(t * 1.15) * 0.032;
      }
    }

    // Subtle attentive head nod watching the takoyaki flip
    const flipPhase = (t % O.flipCycleSeconds) / O.flipCycleSeconds;
    const flick =
      !reduce && flipPhase > 0.45 && flipPhase < 0.82
        ? Math.sin(((flipPhase - 0.45) / 0.37) * Math.PI)
        : 0;

    if (headRef.current) {
      const idleTilt = reduce ? 0 : Math.sin(t * 1.05) * 0.04;
      const lookAtBall = reduce ? 0.04 : 0.05 + flick * 0.05;
      headRef.current.rotation.y = idleTilt + (react > 0 && !reduce ? Math.sin(react * Math.PI * 3) * 0.18 : 0.06);
      headRef.current.rotation.x = lookAtBall;
    }

    // Periodic natural blink (and cheerful eye squint during click hop)
    let blinkScale = 1;
    if (react > 0.08 && react < 0.62) {
      blinkScale = 0.24;
    } else if (!reduce) {
      const cycle = t % O.blinkPeriod;
      if (cycle < O.blinkDuration) {
        blinkScale = Math.max(0.08, 1 - Math.sin((cycle / O.blinkDuration) * Math.PI) * 0.92);
      }
    }
    if (leftEyeRef.current) leftEyeRef.current.scale.y = blinkScale;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = blinkScale;

    // Curling side tentacles: calm sway idle, enthusiastic upward wave on click
    if (leftWaveRef.current) {
      const idle = reduce ? 0 : Math.sin(t * 2.2) * 0.07;
      const wave = react > 0 ? waveAmount(react, reduce) : 0;
      leftWaveRef.current.rotation.z = idle - wave;
    }
    if (rightWaveRef.current) {
      const idle = reduce ? 0 : Math.cos(t * 2.0 + 0.8) * 0.06;
      const wave = react > 0 ? waveAmount(react, reduce) : 0;
      rightWaveRef.current.rotation.z = idle + wave;
    }

    // Working tentacle + takoyaki pick flipping motion synced to Griddle's back-row ball
    if (workArmRef.current && pickRef.current) {
      if (reduce) {
        workArmRef.current.rotation.set(0, 0, 0);
        pickRef.current.rotation.set(0.15, 0, -0.58);
      } else {
        // Approach -> dip poke -> crisp upward flip -> settle
        let dip = 0;
        let lift = 0;
        if (flipPhase > 0.28 && flipPhase <= 0.5) {
          dip = Math.sin(((flipPhase - 0.28) / 0.22) * Math.PI);
        } else if (flipPhase > 0.5 && flipPhase <= 0.84) {
          lift = Math.sin(((flipPhase - 0.5) / 0.34) * Math.PI);
        }
        const happyRaise = react > 0 ? Math.sin(react * Math.PI) * 0.42 : 0;
        workArmRef.current.rotation.z = -dip * 0.18 + lift * 0.36 + happyRaise;
        workArmRef.current.rotation.x = dip * 0.14 - lift * 0.16;
        pickRef.current.rotation.z = -0.58 - dip * 0.22 + lift * 0.46;
        pickRef.current.rotation.x = 0.16 + dip * 0.18 - lift * 0.24;
      }
    }
  });

  const handleClick = () => {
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
      {/* Flattened invisible hit volume kept strictly behind the front-row clickable balls */}
      <mesh position={[0, -0.02, -0.02]} scale={[1.15, 1.05, 0.58]} visible={false}>
        <sphereGeometry args={[O.hitRadius, 10, 8]} />
      </mesh>

      {/* Head assembly */}
      <group ref={headRef}>
        {/* Round takoyaki-batter head with glossy scalloped sauce cap */}
        <mesh scale={O.headScale} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow>
          <sphereGeometry args={[O.headRadius, 24, 18]} />
          <meshStandardMaterial
            map={headTex.map}
            roughnessMap={headTex.roughnessMap}
            roughness={0.85}
            metalness={0.04}
          />
        </mesh>

        {/* Plump 3D creamy-white mayo zigzag ribbon across the sauce crown */}
        <mesh geometry={mayoGeo} castShadow>
          <meshStandardMaterial color={colors.octopusMayo} roughness={0.34} metalness={0.02} />
        </mesh>

        {/* Left & right dark cocoa eyes with crisp tiny catchlights */}
        {[-1, 1].map((sx) => (
          <group
            key={`eye${sx}`}
            ref={sx < 0 ? leftEyeRef : rightEyeRef}
            position={[sx * O.eyeOffset[0], O.eyeOffset[1], O.eyeOffset[2]]}
          >
            <mesh scale={[1, 1, 0.65]}>
              <sphereGeometry args={[O.eyeRadius, 16, 12]} />
              <meshStandardMaterial color={colors.octopusOutline} roughness={0.22} metalness={0.05} />
            </mesh>
            <mesh position={[0.006, 0.007, 0.014]}>
              <sphereGeometry args={[0.0065, 10, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}

        {/* Rosy warm blush ovals */}
        {[-1, 1].map((sx) => (
          <mesh
            key={`cheek${sx}`}
            position={[sx * O.cheekOffset[0], O.cheekOffset[1], O.cheekOffset[2]]}
            rotation={[0, sx * 0.42, 0]}
            scale={[1.25, 0.78, 0.35]}
          >
            <sphereGeometry args={[O.cheekRadius, 14, 10]} />
            <meshStandardMaterial color={colors.octopusCheek} roughness={0.85} transparent opacity={0.72} />
          </mesh>
        ))}

        {/* Cute dark-cocoa U-shaped smile */}
        <mesh position={O.smileOffset} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[O.smileRadius, O.smileTube, 10, 20, Math.PI]} />
          <meshStandardMaterial color={colors.octopusOutline} roughness={0.35} />
        </mesh>
      </group>

      {/* Soft cream lower collar connecting head and tentacles */}
      <mesh position={[0, -0.145, -0.015]} scale={[1.15, 0.65, 0.92]}>
        <sphereGeometry args={[0.105, 18, 14]} />
        <meshStandardMaterial color={colors.octopusTentacle} roughness={0.62} />
      </mesh>

      {/* Curling left tentacles */}
      <group ref={leftWaveRef}>
        <mesh geometry={tentacles.outerLeft} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.58} />
        </mesh>
        <mesh geometry={tentacles.innerLeft} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.58} />
        </mesh>
      </group>

      {/* Curling outer right tentacle */}
      <group ref={rightWaveRef}>
        <mesh geometry={tentacles.outerRight} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.58} />
        </mesh>
      </group>

      {/* Back stabilizing tentacles */}
      <mesh geometry={tentacles.backLeft} castShadow>
        <meshStandardMaterial color={colors.octopusSucker} roughness={0.65} />
      </mesh>
      <mesh geometry={tentacles.backRight} castShadow>
        <meshStandardMaterial color={colors.octopusSucker} roughness={0.65} />
      </mesh>

      {/* Right-front working tentacle gripping the takoyaki pick to flip back-row ball #3 */}
      <group ref={workArmRef} position={[0.085, -0.11, 0.028]}>
        <mesh geometry={tentacles.workArm} castShadow>
          <meshStandardMaterial color={colors.octopusTentacle} roughness={0.58} />
        </mesh>
        {/* Takoyaki pick (warm wooden handle + brass collar + gleaming steel skewer) */}
        <group ref={pickRef} position={[0.215, -0.025, 0.035]} rotation={[0.14, 0, -0.46]}>
          {/* Wooden handle */}
          <mesh position={[0, 0.046, 0]} castShadow>
            <cylinderGeometry args={[0.017, 0.012, 0.115, 12]} />
            <meshStandardMaterial color={colors.pickHandle} roughness={0.58} />
          </mesh>
          {/* Brass ferrule */}
          <mesh position={[0, -0.015, 0]}>
            <cylinderGeometry args={[0.0125, 0.011, 0.016, 12]} />
            <meshStandardMaterial color={colors.brass} metalness={0.82} roughness={0.26} />
          </mesh>
          {/* Tapered polished steel needle pointing into the takoyaki ball */}
          <mesh position={[0, -0.095, 0]} castShadow>
            <cylinderGeometry args={[0.0055, 0.0018, 0.15, 8]} />
            <meshStandardMaterial color={colors.pickNeedle} metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
