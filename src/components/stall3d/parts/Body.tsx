"use client";

import { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { body, colors, counterTop, front, postTop } from "../config";
import { useScene } from "../context";
import {
  bottleLabelTexture,
  ceramicGlazeTexture,
  glowTexture,
  linenClothTexture,
  woodPBR,
} from "../textures";

/** Smooth curved Japanese kyogi pine takoyaki serving boat (fune). */
function createTakoyakiBoatGeometry() {
  const segsU = 18;
  const profiles = [
    [-1.0, 0.028],
    [-0.52, 0.0],
    [0.0, 0.0],
    [0.52, 0.0],
    [1.0, 0.028],
  ] as const;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segsU; i++) {
    const uNorm = (i / segsU) * 2 - 1; // -1..1 lengthwise
    const x = uNorm * 0.098;
    const pinch = 1 - 0.56 * uNorm * uNorm;
    const bowLift = 0.011 * uNorm * uNorm;
    for (let j = 0; j < profiles.length; j++) {
      const [vNorm, edgeH] = profiles[j];
      const halfW = (j === 0 || j === 4 ? 0.054 : 0.036) * pinch;
      const z = vNorm * halfW;
      const y = edgeH + bowLift + 0.002;
      positions.push(x, y, z);
      uvs.push(i / segsU, j / (profiles.length - 1));
    }
  }
  const stride = profiles.length;
  for (let i = 0; i < segsU; i++) {
    for (let j = 0; j < stride - 1; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeLathe(pts: [number, number][], segs = 28) {
  return new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    segs,
  );
}

// The wooden stall structure: planked counter box, beveled hinoki countertop,
// dark cedar posts & beams, slatted sides, back shelf with stall props, and a
// warm overhead interior bulb illuminating the griddle from under the roof.
export default function Body() {
  const { isDay } = useScene();
  const { width: W, depth: D, lift, height, top, postSize: P } = body;

  const frontWood = useMemo(() => woodPBR(colors.wood, 7, [W / (7 * body.plankWidth), 1], 7), [W]);
  const sideWood = useMemo(() => woodPBR(colors.wood, 5, [D / (5 * body.plankWidth), 1], 13), [D]);
  const backWood = useMemo(() => woodPBR(colors.wood, 7, [W / (7 * body.plankWidth), 1], 19, false, 1024), [W]);
  const topWood = useMemo(() => woodPBR(colors.woodLight, 5, [1.2, 1], 29, true, 1024), []);
  const darkWood = useMemo(() => woodPBR(colors.woodDark, 3, [1, 1], 37), []);
  const bulbHalo = useMemo(() => glowTexture("rgba(255,190,110,0.45)", "rgba(255,235,190,0.85)"), []);

  const boxY = lift + height / 2;
  const shelfY = counterTop + body.shelf.y;
  const backZ = -D / 2 + 0.045;
  const bulbY = postTop + body.interiorBulb.yOffset;

  return (
    <group>
      {/* Counter box: front/back/sides get plank PBR textures with subtle bump & roughness. */}
      <mesh position={[0, boxY, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, height, D]} />
        <meshStandardMaterial attach="material-0" map={sideWood.map} bumpMap={sideWood.bumpMap} bumpScale={0.012} roughnessMap={sideWood.roughnessMap} roughness={0.88} />
        <meshStandardMaterial attach="material-1" map={sideWood.map} bumpMap={sideWood.bumpMap} bumpScale={0.012} roughnessMap={sideWood.roughnessMap} roughness={0.88} />
        <meshStandardMaterial attach="material-2" color={colors.wood} roughness={0.85} />
        <meshStandardMaterial attach="material-3" color={colors.woodDark} roughness={0.9} />
        <meshStandardMaterial attach="material-4" map={frontWood.map} bumpMap={frontWood.bumpMap} bumpScale={0.014} roughnessMap={frontWood.roughnessMap} roughness={0.88} />
        <meshStandardMaterial attach="material-5" map={frontWood.map} bumpMap={frontWood.bumpMap} bumpScale={0.012} roughnessMap={frontWood.roughnessMap} roughness={0.88} />
      </mesh>

      {/* Dark grained timber rails & corner trim posts around the counter box. */}
      {[lift + 0.045, lift + height - 0.045].map((y) => (
        <RoundedBox key={y} args={[W + 0.05, 0.08, 0.04]} radius={0.01} smoothness={3} position={[0, y, front + 0.014]} castShadow receiveShadow>
          <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.008} roughness={0.78} />
        </RoundedBox>
      ))}
      {/* Subtle brass corner brackets on the front rails. */}
      {[-1, 1].flatMap((sx) =>
        [lift + 0.045, lift + height - 0.045].map((y) => (
          <mesh key={`br${sx}${y}`} position={[sx * (W / 2 - 0.01), y, front + 0.036]}>
            <boxGeometry args={[0.075, 0.05, 0.008]} />
            <meshStandardMaterial color={colors.brass} metalness={0.75} roughness={0.32} />
          </mesh>
        )),
      )}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <RoundedBox key={`${sx}${sz}`} args={[0.09, height + 0.02, 0.09]} radius={0.01} smoothness={3} position={[sx * (W / 2), boxY, sz * (D / 2)]} castShadow receiveShadow>
            <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.008} roughness={0.78} />
          </RoundedBox>
        )),
      )}

      {/* Iron-shod wooden feet lifting the cart box slightly off the stones. */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`f${sx}${sz}`} position={[sx * (W / 2 - 0.06), lift / 2, sz * (D / 2 - 0.06)]}>
            <mesh castShadow>
              <boxGeometry args={[0.1, lift, 0.1]} />
              <meshStandardMaterial color={colors.metal} metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0, -lift / 2 + 0.015, 0]}>
              <boxGeometry args={[0.115, 0.03, 0.115]} />
              <meshStandardMaterial color={colors.iron} metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        )),
      )}

      {/* Beveled hinoki countertop overhanging the front and sides. */}
      <RoundedBox
        args={[W + top.overhangSide * 2, top.thickness, D + top.overhangFront]}
        radius={top.bevel}
        smoothness={4}
        position={[0, counterTop - top.thickness / 2, top.overhangFront / 2]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={topWood.map}
          bumpMap={topWood.bumpMap}
          bumpScale={0.008}
          roughnessMap={topWood.roughnessMap}
          roughness={0.62}
        />
      </RoundedBox>

      {/* Four main roof posts with textured cedar & diagonal upper knee braces. */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <RoundedBox
            key={`p${sx}${sz}`}
            args={[P, postTop - counterTop, P]}
            radius={0.01}
            smoothness={3}
            position={[sx * (W / 2 - P / 2), (counterTop + postTop) / 2, sz * (D / 2 - P / 2)]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.008} roughness={0.78} />
          </RoundedBox>
        )),
      )}
      {/* Diagonal front corner knee braces for authentic yatai joinery. */}
      {[-1, 1].map((sx) => (
        <mesh
          key={`brace${sx}`}
          position={[sx * (W / 2 - P - 0.09), postTop - 0.21, front - P / 2]}
          rotation={[0, 0, sx * 0.78]}
          castShadow
        >
          <boxGeometry args={[0.055, 0.28, 0.065]} />
          <meshStandardMaterial map={darkWood.map} roughness={0.8} />
        </mesh>
      ))}

      {/* Front & back lintel beams + side tie beams. */}
      {[front - P / 2, -front + P / 2].map((z) => (
        <RoundedBox key={z} args={[W + 0.06, 0.11, P + 0.01]} radius={0.01} smoothness={3} position={[0, postTop - 0.055, z]} castShadow receiveShadow>
          <meshStandardMaterial map={darkWood.map} bumpMap={darkWood.bumpMap} bumpScale={0.008} roughness={0.78} />
        </RoundedBox>
      ))}
      {[-1, 1].map((sx) => (
        <mesh key={`tie${sx}`} position={[sx * (W / 2 - P / 2), postTop - 0.055, 0]} castShadow>
          <boxGeometry args={[P, 0.095, D - P]} />
          <meshStandardMaterial map={darkWood.map} roughness={0.8} />
        </mesh>
      ))}

      {/* Back wall with warm plank grain catching the interior bulb light. */}
      <mesh position={[0, counterTop + body.backWallHeight / 2, backZ]} receiveShadow>
        <boxGeometry args={[W - 0.1, body.backWallHeight, 0.045]} />
        <meshStandardMaterial
          map={backWood.map}
          bumpMap={backWood.bumpMap}
          bumpScale={0.012}
          roughnessMap={backWood.roughnessMap}
          roughness={0.88}
        />
      </mesh>

      {/* Slatted side windbreak panels on the back half of each side. */}
      {[-1, 1].map((sx) => (
        <mesh key={`s${sx}`} position={[sx * (W / 2 - 0.03), counterTop + body.backWallHeight / 2, -D / 4]} castShadow receiveShadow>
          <boxGeometry args={[0.045, body.backWallHeight, D / 2]} />
          <meshStandardMaterial
            map={sideWood.map}
            bumpMap={sideWood.bumpMap}
            bumpScale={0.01}
            roughnessMap={sideWood.roughnessMap}
            roughness={0.88}
          />
        </mesh>
      ))}

      {/* Split left/right back shelves leaving a clean [-0.44, 0.44] cooking alcove for the chef. */}
      {[-0.925, 0.925].map((sx) => (
        <RoundedBox
          key={`shelf-${sx}`}
          args={[0.97, 0.052, body.shelf.depth]}
          radius={0.008}
          smoothness={2}
          position={[sx, shelfY, backZ + body.shelf.depth / 2]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial map={darkWood.map} roughness={0.76} />
        </RoundedBox>
      ))}
      {[-1.24, -0.60, 0.60, 1.24].map((bx) => (
        <group key={bx}>
          <mesh position={[bx, shelfY - 0.06, backZ + body.shelf.depth * 0.35]}>
            <boxGeometry args={[0.04, 0.09, body.shelf.depth * 0.65]} />
            <meshStandardMaterial color={colors.woodDark} roughness={0.82} />
          </mesh>
          <mesh position={[bx, shelfY, backZ + body.shelf.depth + 0.002]}>
            <sphereGeometry args={[0.0075, 8, 8]} />
            <meshStandardMaterial color={colors.brass} metalness={0.84} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Raised cedar prep pedestal behind the griddle so the Octopus Chef rests flush at y = 1.26. */}
      <RoundedBox
        args={[0.90, 0.105, 0.252]}
        radius={0.008}
        smoothness={3}
        position={[0, counterTop + 0.0525, -0.386]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial map={topWood.map} bumpMap={topWood.bumpMap} bumpScale={0.006} roughness={0.78} />
      </RoundedBox>

      <ShelfItems y={shelfY + 0.026} z={backZ + body.shelf.depth / 2} />
      <CounterProps y={counterTop} />

      {/* Warm enamel-shaded interior tungsten bulb hanging under the roof above the griddle. */}
      <group position={[0, bulbY, body.interiorBulb.z]}>
        {/* Hanging cord */}
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.24, 8]} />
          <meshStandardMaterial color="#1d1815" roughness={0.8} />
        </mesh>
        {/* Classic Japanese green-black enamel lampshade */}
        <mesh position={[0, 0.03, 0]}>
          <coneGeometry args={[0.16, 0.075, 24, 1, true]} />
          <meshStandardMaterial color="#24302c" roughness={0.35} metalness={0.45} side={2} />
        </mesh>
        {/* Glowing filament bulb (dimmed naturally in daytime) */}
        <mesh position={[0, -0.015, 0]}>
          <sphereGeometry args={[0.042, 16, 12]} />
          <meshStandardMaterial
            color="#fff6e0"
            emissive={colors.bulbGlow}
            emissiveIntensity={isDay ? 0.18 : 2.2}
            roughness={0.2}
          />
        </mesh>
        {!isDay && (
          <sprite raycast={() => null} position={[0, -0.02, 0]} scale={[0.55, 0.55, 1]}>
            <spriteMaterial map={bulbHalo} transparent depthWrite={false} blending={2} />
          </sprite>
        )}
        <pointLight
          color={colors.bulbGlow}
          intensity={isDay ? body.interiorBulb.dayIntensity : body.interiorBulb.intensity}
          distance={body.interiorBulb.distance}
          decay={1.7}
        />
      </group>
    </group>
  );
}

function ShelfItems({ y, z }: { y: number; z: number }) {
  const sauceLabel = useMemo(() => bottleLabelTexture("sauce"), []);
  const mayoLabel = useMemo(() => bottleLabelTexture("mayo"), []);
  const aonoriLabel = useMemo(() => bottleLabelTexture("aonori"), []);
  const teaGlaze = useMemo(() => ceramicGlazeTexture("#2b6178", "#b99a78"), []);
  const boatWood = useMemo(() => woodPBR("#e8d0a2", 3, [1, 1], 131), []);

  const geos = useMemo(() => {
    const squeezeBody = makeLathe([
      [0.0, 0.0],
      [0.039, 0.0],
      [0.043, 0.012],
      [0.041, 0.135],
      [0.034, 0.165],
      [0.017, 0.184],
      [0.019, 0.19],
      [0.0, 0.19],
    ]);
    const squeezeNozzle = makeLathe([
      [0.0, 0.188],
      [0.022, 0.188],
      [0.023, 0.205],
      [0.017, 0.212],
      [0.0055, 0.252],
      [0.0, 0.254],
    ]);
    const teaJar = makeLathe(
      [
        [0.0, 0.0],
        [0.048, 0.0],
        [0.052, 0.018],
        [0.088, 0.055],
        [0.098, 0.102],
        [0.086, 0.148],
        [0.05, 0.178],
        [0.056, 0.198],
        [0.048, 0.205],
        [0.0, 0.205],
      ],
      32,
    );
    const boat = createTakoyakiBoatGeometry();
    return { squeezeBody, squeezeNozzle, teaJar, boat };
  }, []);

  useEffect(
    () => () => {
      Object.values(geos).forEach((g) => g.dispose());
    },
    [geos],
  );

  return (
    <group position={[0, y, z]}>
      {/* Dark takoyaki sauce squeeze bottle with curved shoulder & graphic label */}
      <group position={[-1.02, 0, 0.01]}>
        <mesh geometry={geos.squeezeBody} castShadow>
          <meshPhysicalMaterial color="#6a1d11" roughness={0.32} clearcoat={0.45} clearcoatRoughness={0.28} />
        </mesh>
        <mesh position={[0, 0.082, 0]}>
          <cylinderGeometry args={[0.0424, 0.0426, 0.074, 28, 1, true]} />
          <meshStandardMaterial map={sauceLabel} roughness={0.72} />
        </mesh>
        <mesh geometry={geos.squeezeNozzle}>
          <meshStandardMaterial color="#e6dfd2" roughness={0.42} />
        </mesh>
      </group>

      {/* Kewpie-style mayo bottle with red squeeze tip */}
      <group position={[-0.86, 0, -0.01]} scale={[0.93, 0.95, 0.93]}>
        <mesh geometry={geos.squeezeBody} castShadow>
          <meshPhysicalMaterial color="#f5e7b6" roughness={0.34} clearcoat={0.45} clearcoatRoughness={0.28} />
        </mesh>
        <mesh position={[0, 0.082, 0]}>
          <cylinderGeometry args={[0.0424, 0.0426, 0.074, 28, 1, true]} />
          <meshStandardMaterial map={mayoLabel} roughness={0.68} />
        </mesh>
        <mesh geometry={geos.squeezeNozzle}>
          <meshStandardMaterial color="#cf3628" roughness={0.36} />
        </mesh>
      </group>

      {/* Brushed green aonori shaker tin with label, crimped rim & perforated lid */}
      <group position={[-0.69, 0, 0.02]}>
        <mesh position={[0, 0.053, 0]} castShadow>
          <cylinderGeometry args={[0.033, 0.033, 0.106, 22]} />
          <meshStandardMaterial color="#365c2d" roughness={0.42} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.053, 0]}>
          <cylinderGeometry args={[0.0336, 0.0336, 0.068, 22, 1, true]} />
          <meshStandardMaterial map={aonoriLabel} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.108, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.033, 0.004, 8, 22]} />
          <meshStandardMaterial color="#c9c6be" metalness={0.78} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.116, 0]}>
          <cylinderGeometry args={[0.0335, 0.0335, 0.014, 22]} />
          <meshStandardMaterial color="#cbcac4" metalness={0.76} roughness={0.28} />
        </mesh>
        {[
          [0, 0],
          [0.013, 0],
          [-0.013, 0],
          [0, 0.013],
          [0, -0.013],
        ].map(([hx, hz], idx) => (
          <mesh key={idx} position={[hx, 0.1235, hz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.0024, 8]} />
            <meshBasicMaterial color="#1f291c" />
          </mesh>
        ))}
      </group>

      {/* Stack of 4 curved Japanese pine serving boats (fune) */}
      <group position={[0.58, 0, 0.01]} rotation={[0, -0.15, 0]}>
        {[0, 0.013, 0.026, 0.039].map((dy, i) => (
          <mesh
            key={i}
            geometry={geos.boat}
            position={[0, dy, 0]}
            rotation={[0, (i % 2 ? 1 : -1) * 0.04, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial map={boatWood.map} roughness={0.78} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      {/* Hand-thrown stoneware tea/dashi jar with natural cork & hemp cord tie */}
      <group position={[0.96, 0, 0]}>
        <mesh geometry={geos.teaJar} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={teaGlaze.map}
            roughnessMap={teaGlaze.roughnessMap}
            roughness={0.4}
            clearcoat={0.56}
            clearcoatRoughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0.178, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.053, 0.0045, 8, 24]} />
          <meshStandardMaterial color="#bfa070" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.214, 0]}>
          <cylinderGeometry args={[0.042, 0.036, 0.026, 20]} />
          <meshStandardMaterial color="#b38252" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

/** Tactile close-up items resting neatly beside the griddle on the hinoki countertop. */
function CounterProps({ y }: { y: number }) {
  const cloth = useMemo(() => linenClothTexture(colors.norenPattern), []);
  const cupGlaze = useMemo(() => ceramicGlazeTexture("#2b2626", "#9a7d60"), []);
  const boatWood = useMemo(() => woodPBR("#e8d0a2", 3, [1, 1], 131), []);

  const geos = useMemo(() => {
    const pickCup = makeLathe(
      [
        [0.0, 0.0],
        [0.034, 0.0],
        [0.037, 0.015],
        [0.043, 0.085],
        [0.047, 0.106],
        [0.043, 0.112],
        [0.036, 0.106],
        [0.031, 0.018],
        [0.0, 0.018],
      ],
      24,
    );
    const oilPot = makeLathe(
      [
        [0.0, 0.0],
        [0.044, 0.0],
        [0.056, 0.016],
        [0.058, 0.046],
        [0.052, 0.05],
        [0.048, 0.016],
        [0.0, 0.016],
      ],
      24,
    );
    const boat = createTakoyakiBoatGeometry();
    return { pickCup, oilPot, boat };
  }, []);

  useEffect(
    () => () => {
      Object.values(geos).forEach((g) => g.dispose());
    },
    [geos],
  );

  return (
    <group position={[0, y, 0]}>
      {/* Hand-thrown stoneware cup holding 5 carved bamboo takoyaki picks on the right */}
      <group position={[1.14, 0, 0.17]}>
        <mesh geometry={geos.pickCup} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={cupGlaze.map}
            roughnessMap={cupGlaze.roughnessMap}
            roughness={0.46}
            clearcoat={0.45}
            clearcoatRoughness={0.28}
          />
        </mesh>
        {[
          [-0.014, 0.095, 0.01, 0.14, -0.09],
          [0.014, 0.1, -0.008, -0.11, 0.12],
          [0.0, 0.105, 0.006, 0.05, 0.06],
          [-0.007, 0.098, -0.012, -0.15, -0.06],
          [0.01, 0.096, 0.012, 0.12, 0.04],
        ].map(([px, py, pz, rx, rz], i) => (
          <group key={i} position={[px, py, pz]} rotation={[rx, 0, rz]}>
            <mesh>
              <cylinderGeometry args={[0.0038, 0.0022, 0.135, 8]} />
              <meshStandardMaterial color="#e0c38b" roughness={0.72} />
            </mesh>
            <mesh position={[0, 0.061, 0]}>
              <cylinderGeometry args={[0.0042, 0.0042, 0.007, 8]} />
              <meshStandardMaterial color="#6e4422" roughness={0.68} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Fresh wooden takoyaki serving boat ready beside the griddle */}
      <mesh
        geometry={geos.boat}
        position={[1.12, 0, -0.14]}
        rotation={[0, -0.34, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial map={boatWood.map} roughness={0.78} side={THREE.DoubleSide} />
      </mesh>

      {/* Two-layer folded indigo counter cloth with cream sashiko stitching on the left */}
      <group position={[-1.16, 0, 0.15]} rotation={[0, 0.12, 0]}>
        <RoundedBox args={[0.24, 0.015, 0.3]} radius={0.007} smoothness={3} position={[0, 0.0075, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={cloth.map} bumpMap={cloth.bumpMap} bumpScale={0.004} roughness={0.94} />
        </RoundedBox>
        <RoundedBox args={[0.225, 0.014, 0.282]} radius={0.006} smoothness={3} position={[0.003, 0.021, -0.004]} rotation={[0, 0.03, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={cloth.map} bumpMap={cloth.bumpMap} bumpScale={0.004} roughness={0.94} />
        </RoundedBox>
      </group>

      {/* Classic brushed-steel/copper oil pot (aburabiki) with cotton oil brush on left-rear */}
      <group position={[-1.08, 0, -0.18]}>
        <mesh geometry={geos.oilPot} castShadow receiveShadow>
          <meshStandardMaterial color="#a69f96" metalness={0.78} roughness={0.3} />
        </mesh>
        {/* Amber cooking oil glistening inside the well */}
        <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.048, 20]} />
          <meshPhysicalMaterial color="#c48a28" roughness={0.14} clearcoat={0.9} />
        </mesh>
        {/* Cotton-tuft oil brush resting angled inside the pot */}
        <group position={[0.008, 0.035, 0]} rotation={[0.18, 0.2, -0.32]}>
          <mesh position={[0, -0.008, 0]}>
            <cylinderGeometry args={[0.016, 0.018, 0.036, 12]} />
            <meshStandardMaterial color="#f2ead8" roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.014, 0]}>
            <cylinderGeometry args={[0.017, 0.017, 0.01, 12]} />
            <meshStandardMaterial color={colors.ironRim} metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.056, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.078, 12]} />
            <meshStandardMaterial color={colors.pickHandle} roughness={0.62} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
