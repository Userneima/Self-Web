"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { body, colors, eaveY, ridgeY, roof } from "../config";
import { shingleTexture } from "../textures";

// A gable roof: two tilted slabs meeting at a ridge along x, with fascia
// boards on the edges and triangular gable ends.
export default function Roof() {
  const half = roof.depth / 2;
  const tex = useMemo(() => shingleTexture(colors.roof, roof.shingleRows), []);
  const gable = useMemo(() => {
    const s = new THREE.Shape();
    const run = half * Math.cos(roof.pitch) - 0.08;
    s.moveTo(-run, 0);
    s.lineTo(run, 0);
    s.lineTo(0, ridgeY - eaveY - 0.04);
    s.closePath();
    return s;
  }, [half]);

  return (
    <group position={[0, 0, roof.ridgeOffsetZ]}>
      {[1, -1].map((side) => (
        <group key={side} position={[0, ridgeY, 0]} rotation={[side * roof.pitch, 0, 0]}>
          {/* Slab runs from the ridge (z=0) out to the eave (z=side*half). */}
          <mesh position={[0, 0, (side * half) / 2]} castShadow receiveShadow>
            <boxGeometry args={[roof.width, roof.thickness, half]} />
            <meshStandardMaterial attach="material-0" color={colors.woodDark} />
            <meshStandardMaterial attach="material-1" color={colors.woodDark} />
            <meshStandardMaterial attach="material-2" map={tex} roughness={0.85} />
            <meshStandardMaterial attach="material-3" color={colors.woodDark} />
            <meshStandardMaterial attach="material-4" color={colors.woodDark} />
            <meshStandardMaterial attach="material-5" color={colors.woodDark} />
          </mesh>
          {/* Fascia board along the eave. */}
          <mesh position={[0, -0.04, side * half]}>
            <boxGeometry args={[roof.width + 0.04, 0.12, 0.05]} />
            <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* Ridge cap. */}
      <mesh position={[0, ridgeY + 0.05, 0]} castShadow>
        <boxGeometry args={[roof.width + 0.06, 0.08, 0.14]} />
        <meshStandardMaterial color={colors.woodDark} roughness={0.8} />
      </mesh>
      {/* Gable ends, set just inside the slab edges. */}
      {[-1, 1].map((sx) => (
        <mesh
          key={sx}
          position={[sx * (body.width / 2 - 0.02), eaveY, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <shapeGeometry args={[gable]} />
          <meshStandardMaterial color={colors.wood} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
