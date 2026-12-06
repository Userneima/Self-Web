"use client";

import { useMemo } from "react";
import { body, colors, counterTop, front, postTop } from "../config";
import { woodTexture } from "../textures";

// The counter box, countertop, four posts, back wall, side panels and the
// shelf with a few bottles on it.
export default function Body() {
  const { width: W, depth: D, lift, height, top, postSize: P } = body;
  const frontWood = useMemo(
    () => woodTexture(colors.wood, 6, [W / (6 * body.plankWidth), 1]),
    [W],
  );
  const sideWood = useMemo(() => woodTexture(colors.wood, 6, [D / (6 * body.plankWidth), 1], 9), [D]);
  const backWood = useMemo(() => woodTexture(colors.wood, 6, [W / (6 * body.plankWidth), 1], 13), [W]);
  const topWood = useMemo(() => woodTexture(colors.woodLight, 8, [1, 1], 17), []);

  const boxY = lift + height / 2;
  const shelfY = counterTop + body.shelf.y;
  const backZ = -D / 2 + 0.04;

  return (
    <group>
      {/* Counter box: front/back/sides get plank textures, top/bottom plain. */}
      <mesh position={[0, boxY, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, height, D]} />
        <meshStandardMaterial attach="material-0" map={sideWood} roughness={0.85} />
        <meshStandardMaterial attach="material-1" map={sideWood} roughness={0.85} />
        <meshStandardMaterial attach="material-2" color={colors.wood} roughness={0.85} />
        <meshStandardMaterial attach="material-3" color={colors.woodDark} roughness={0.85} />
        <meshStandardMaterial attach="material-4" map={frontWood} roughness={0.85} />
        <meshStandardMaterial attach="material-5" map={frontWood} roughness={0.85} />
      </mesh>

      {/* Dark trims on the front: top rail, bottom rail, corner posts. */}
      {[lift + 0.04, lift + height - 0.04].map((y) => (
        <mesh key={y} position={[0, y, front + 0.012]}>
          <boxGeometry args={[W + 0.02, 0.08, 0.03]} />
          <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
        </mesh>
      ))}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (W / 2), boxY, sz * (D / 2)]} castShadow>
            <boxGeometry args={[0.08, height + 0.02, 0.08]} />
            <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
          </mesh>
        )),
      )}

      {/* Feet with metal caps. */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`f${sx}${sz}`} position={[sx * (W / 2 - 0.05), lift / 2, sz * (D / 2 - 0.05)]}>
            <boxGeometry args={[0.1, lift, 0.1]} />
            <meshStandardMaterial color={colors.metal} metalness={0.6} roughness={0.4} />
          </mesh>
        )),
      )}

      {/* Countertop, sticking out at the front and sides. */}
      <mesh
        position={[0, counterTop - top.thickness / 2, top.overhangFront / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[W + top.overhangSide * 2, top.thickness, D + top.overhangFront]} />
        <meshStandardMaterial map={topWood} roughness={0.7} />
      </mesh>

      {/* Posts holding up the roof. */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`p${sx}${sz}`}
            position={[sx * (W / 2 - P / 2), (counterTop + postTop) / 2, sz * (D / 2 - P / 2)]}
            castShadow
          >
            <boxGeometry args={[P, postTop - counterTop, P]} />
            <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
          </mesh>
        )),
      )}
      {/* Front beam the noren hangs from, and a matching one at the back. */}
      {[front - P / 2, -front + P / 2].map((z) => (
        <mesh key={z} position={[0, postTop - 0.05, z]} castShadow>
          <boxGeometry args={[W, 0.1, P]} />
          <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
        </mesh>
      ))}

      {/* Back wall. */}
      <mesh position={[0, counterTop + body.backWallHeight / 2, backZ]} receiveShadow>
        <boxGeometry args={[W - 0.1, body.backWallHeight, 0.04]} />
        <meshStandardMaterial map={backWood} roughness={0.9} />
      </mesh>
      {/* Side panels on the back half, like the slatted sides in the render. */}
      {[-1, 1].map((sx) => (
        <mesh key={`s${sx}`} position={[sx * (W / 2 - 0.03), counterTop + body.backWallHeight / 2, -D / 4]}>
          <boxGeometry args={[0.04, body.backWallHeight, D / 2]} />
          <meshStandardMaterial map={sideWood} roughness={0.9} />
        </mesh>
      ))}

      {/* Shelf and what's on it. */}
      <mesh position={[0, shelfY, backZ + body.shelf.depth / 2]} castShadow receiveShadow>
        <boxGeometry args={[W - 0.2, 0.05, body.shelf.depth]} />
        <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
      </mesh>
      <ShelfItems y={shelfY + 0.025} z={backZ + body.shelf.depth / 2} />
    </group>
  );
}

function ShelfItems({ y, z }: { y: number; z: number }) {
  return (
    <group position={[0, y, z]}>
      {/* Sauce bottle */}
      <mesh position={[-0.95, 0.11, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, 0.22, 16]} />
        <meshStandardMaterial color="#7a1e14" roughness={0.35} />
      </mesh>
      <mesh position={[-0.95, 0.25, 0]}>
        <coneGeometry args={[0.03, 0.07, 12]} />
        <meshStandardMaterial color="#e8e2d6" />
      </mesh>
      {/* Mayo bottle */}
      <mesh position={[-0.8, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.046, 0.2, 16]} />
        <meshStandardMaterial color="#f3e6b0" roughness={0.4} />
      </mesh>
      <mesh position={[-0.8, 0.23, 0]}>
        <coneGeometry args={[0.028, 0.06, 12]} />
        <meshStandardMaterial color="#d33a2c" />
      </mesh>
      {/* Wooden box */}
      <mesh position={[0.62, 0.06, 0]} castShadow>
        <boxGeometry args={[0.26, 0.12, 0.16]} />
        <meshStandardMaterial color={colors.plate} roughness={0.8} />
      </mesh>
      {/* Glazed jar */}
      <mesh position={[0.95, 0.1, 0]} castShadow>
        <sphereGeometry args={[0.1, 20, 16]} />
        <meshStandardMaterial color="#3d6f86" roughness={0.25} metalness={0.1} />
      </mesh>
      <mesh position={[0.95, 0.2, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 0.04, 16]} />
        <meshStandardMaterial color="#2c4f60" />
      </mesh>
    </group>
  );
}
