"use client";

import { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import { body, colors, counterTop, front, postTop } from "../config";
import { useScene } from "../context";
import { glowTexture, woodPBR } from "../textures";

// The wooden stall structure: planked counter box, beveled hinoki countertop,
// dark cedar posts & beams, slatted sides, back shelf with stall props, and a
// warm overhead interior bulb illuminating the griddle from under the roof.
export default function Body() {
  const { isDay } = useScene();
  const { width: W, depth: D, lift, height, top, postSize: P } = body;

  const frontWood = useMemo(() => woodPBR(colors.wood, 7, [W / (7 * body.plankWidth), 1], 7), [W]);
  const sideWood = useMemo(() => woodPBR(colors.wood, 5, [D / (5 * body.plankWidth), 1], 13), [D]);
  const backWood = useMemo(() => woodPBR(colors.wood, 7, [W / (7 * body.plankWidth), 1], 19), [W]);
  const topWood = useMemo(() => woodPBR(colors.woodLight, 5, [1.2, 1], 29, true), []);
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

      {/* Back shelf with wooden corbel brackets. */}
      <RoundedBox args={[W - 0.22, 0.052, body.shelf.depth]} radius={0.008} smoothness={2} position={[0, shelfY, backZ + body.shelf.depth / 2]} castShadow receiveShadow>
        <meshStandardMaterial map={darkWood.map} roughness={0.76} />
      </RoundedBox>
      {[-0.95, 0, 0.95].map((bx) => (
        <mesh key={bx} position={[bx, shelfY - 0.06, backZ + body.shelf.depth * 0.35]}>
          <boxGeometry args={[0.04, 0.09, body.shelf.depth * 0.65]} />
          <meshStandardMaterial color={colors.woodDark} roughness={0.82} />
        </mesh>
      ))}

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
  return (
    <group position={[0, y, z]}>
      {/* Dark takoyaki sauce squeeze bottle with wrap label & tapered spout */}
      <group position={[-1.02, 0, 0.01]}>
        <mesh position={[0, 0.095, 0]} castShadow>
          <cylinderGeometry args={[0.044, 0.048, 0.19, 18]} />
          <meshStandardMaterial color="#6e1e12" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.095, 0]}>
          <cylinderGeometry args={[0.0465, 0.0475, 0.07, 18]} />
          <meshStandardMaterial color="#efe3c9" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.205, 0]}>
          <cylinderGeometry args={[0.034, 0.044, 0.03, 16]} />
          <meshStandardMaterial color="#d8d0c0" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.245, 0]}>
          <coneGeometry args={[0.024, 0.06, 14]} />
          <meshStandardMaterial color="#ebe4d6" roughness={0.4} />
        </mesh>
      </group>

      {/* Kewpie-style mayo bottle with red cap */}
      <group position={[-0.86, 0, -0.01]}>
        <mesh position={[0, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.044, 0.18, 18]} />
          <meshStandardMaterial color="#f5e6b2" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.042, 0.043, 0.055, 18]} />
          <meshStandardMaterial color="#c93628" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.21, 0]}>
          <coneGeometry args={[0.024, 0.065, 14]} />
          <meshStandardMaterial color="#cf3628" roughness={0.35} />
        </mesh>
      </group>

      {/* Small green aonori shaker tin */}
      <group position={[-0.69, 0, 0.02]}>
        <mesh position={[0, 0.055, 0]} castShadow>
          <cylinderGeometry args={[0.034, 0.034, 0.11, 16]} />
          <meshStandardMaterial color="#3c6632" roughness={0.45} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.115, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.018, 16]} />
          <meshStandardMaterial color="#c8c4bc" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* Stack of curved wooden takoyaki serving boats (fune) */}
      <group position={[0.58, 0, 0.01]} rotation={[0, -0.15, 0]}>
        {[0, 0.022, 0.044, 0.066].map((dy, i) => (
          <mesh key={i} position={[0, 0.018 + dy, 0]} castShadow>
            <cylinderGeometry args={[0.125, 0.095, 0.024, 16]} />
            <meshStandardMaterial color={i % 2 ? "#e8d2a6" : "#dec492"} roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* Glazed indigo-teal ceramic tea/stock jar with cork lid */}
      <group position={[0.96, 0, 0]}>
        <mesh position={[0, 0.095, 0]} castShadow>
          <sphereGeometry args={[0.098, 24, 18]} />
          <meshStandardMaterial color="#2f667c" roughness={0.18} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.185, 0]}>
          <cylinderGeometry args={[0.046, 0.055, 0.038, 18]} />
          <meshStandardMaterial color="#234c5d" roughness={0.22} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[0.042, 0.038, 0.026, 16]} />
          <meshStandardMaterial color="#b38252" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

/** Small tactile items sitting neatly beside the griddle on the hinoki countertop. */
function CounterProps({ y }: { y: number }) {
  return (
    <group position={[0, y, 0]}>
      {/* Small dark ceramic cup with bamboo takoyaki picks on the right of the griddle */}
      <group position={[1.14, 0, 0.18]}>
        <mesh position={[0, 0.055, 0]} castShadow>
          <cylinderGeometry args={[0.044, 0.038, 0.11, 18]} />
          <meshStandardMaterial color="#2e2928" roughness={0.35} metalness={0.1} />
        </mesh>
        {[
          [-0.012, 0.12, 0.01, 0.12, -0.08],
          [0.012, 0.125, -0.008, -0.1, 0.11],
          [0, 0.13, 0.005, 0.04, 0.06],
        ].map(([px, py, pz, rx, rz], i) => (
          <mesh key={i} position={[px, py, pz]} rotation={[rx, 0, rz]}>
            <cylinderGeometry args={[0.004, 0.004, 0.14, 6]} />
            <meshStandardMaterial color="#dfc28a" roughness={0.75} />
          </mesh>
        ))}
      </group>

      {/* Neatly folded indigo counter cloth on the left of the griddle */}
      <RoundedBox args={[0.24, 0.026, 0.3]} radius={0.01} smoothness={3} position={[-1.16, 0.013, 0.14]} rotation={[0, 0.12, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={colors.norenPattern} roughness={0.95} />
      </RoundedBox>
    </group>
  );
}
