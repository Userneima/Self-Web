"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { body, colors, eaveY, ridgeY, roof } from "../config";
import { RoundedBox } from "../RoundedBox";
import { kawaraTileTexture } from "../textures";
import { darkWoodSet, stallWoodSet } from "../woodPalette";

// Sculpted Japanese kawara-tile gable roof: layered horizontal tile courses,
// curved cylindrical rib tiles (marugawara), circular decorative eave end-caps
// (nokimarugawara), heavy ridge beam with end finials, and exposed wooden
// rafter tails (taruki) tucked under the eaves.
export default function Roof() {
  const half = roof.depth / 2;
  const tileTex = useMemo(() => kawaraTileTexture(colors.roofTile), []);
  const trimWood = useMemo(() => darkWoodSet("color", [2, 1]), []);
  const gableWood = useMemo(() => stallWoodSet([1, 1], "color+bump"), []);

  const gable = useMemo(() => {
    const s = new THREE.Shape();
    const run = half * Math.cos(roof.pitch) - 0.1;
    s.moveTo(-run, 0);
    s.lineTo(run, 0);
    s.lineTo(0, ridgeY - eaveY - 0.03);
    s.closePath();
    return s;
  }, [half]);

  const colXs = useMemo(() => {
    const margin = 0.09;
    const span = roof.width - margin * 2;
    return Array.from({ length: roof.tileCols }, (_, i) => -span / 2 + (i / (roof.tileCols - 1)) * span);
  }, []);

  const rafterXs = useMemo(() => {
    const span = roof.width - 0.28;
    return Array.from({ length: roof.rafters }, (_, i) => -span / 2 + (i / (roof.rafters - 1)) * span);
  }, []);

  const rowDepth = (half - 0.04) / roof.tileRows;

  return (
    <group position={[0, 0, roof.ridgeOffsetZ]}>
      {[1, -1].map((side) => (
        <group key={side} position={[0, ridgeY, 0]} rotation={[side * roof.pitch, 0, 0]}>
          {/* Solid structural timber under-deck */}
          <mesh position={[0, -0.015, (side * half) / 2]} castShadow receiveShadow>
            <boxGeometry args={[roof.width - 0.04, roof.thickness * 0.72, half]} />
            <meshStandardMaterial map={trimWood.map} roughness={0.86} />
          </mesh>

          {/* Overlapping horizontal kawara pan-tile courses (stepped profile catches moonlight) */}
          {Array.from({ length: roof.tileRows }, (_, row) => {
            const zCenter = side * (0.04 + (row + 0.5) * rowDepth);
            return (
              <mesh
                key={`row${row}`}
                position={[0, 0.025, zCenter]}
                rotation={[side * -0.055, 0, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[roof.width, 0.026, rowDepth + 0.03]} />
                <meshStandardMaterial
                  map={tileTex}
                  color={row % 2 === 0 ? "#ffffff" : "#eceaf2"}
                  roughness={0.58}
                  metalness={0.18}
                />
              </mesh>
            );
          })}

          {/* Fluted half-round cover tile ribs (marugawara) running from ridge to eave */}
          {colXs.map((x, idx) => (
            <group key={`col${idx}`} position={[x, 0.036, 0]}>
              <mesh position={[0, 0, (side * half) / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.034, 0.034, half + 0.02, 10, 1, false, 0, Math.PI * 2]} />
                <meshStandardMaterial map={tileTex} roughness={0.52} metalness={0.22} />
              </mesh>
              {/* Decorative circular eave end-cap (nokimarugawara) facing out along the eave */}
              <group position={[0, -0.002, side * (half + 0.012)]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.04, 0.04, 0.024, 14]} />
                  <meshStandardMaterial color={colors.roofTileHighlight} roughness={0.5} metalness={0.25} />
                </mesh>
                <mesh position={[0, 0, side * 0.013]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.024, 0.024, 0.006, 12]} />
                  <meshStandardMaterial color={colors.roofRidge} roughness={0.65} metalness={0.15} />
                </mesh>
              </group>
            </group>
          ))}

          {/* Timber bargeboards on left & right gable edges */}
          {[-1, 1].map((sx) => (
            <mesh key={`barge${sx}`} position={[sx * (roof.width / 2 + 0.015), 0.005, (side * half) / 2]} castShadow>
              <boxGeometry args={[0.045, 0.095, half + 0.06]} />
              <meshStandardMaterial map={trimWood.map} roughness={0.78} />
            </mesh>
          ))}

          {/* Wooden fascia trim & exposed rafter tails (taruki) visible under the eave */}
          <RoundedBox args={[roof.width + 0.06, 0.085, 0.048]} radius={0.008} smoothness={2} position={[0, -0.055, side * (half - 0.02)]} castShadow>
            <meshStandardMaterial map={trimWood.map} roughness={0.8} />
          </RoundedBox>
          {rafterXs.map((rx) => (
            <mesh key={`raf${rx}`} position={[rx, -0.058, side * (half * 0.62)]}>
              <boxGeometry args={[0.042, 0.052, half * 0.78]} />
              <meshStandardMaterial color={colors.woodDark} roughness={0.82} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Stepped main ridge beam (mune) with decorative end finials */}
      <group position={[0, ridgeY + 0.065, 0]}>
        <RoundedBox args={[roof.width + 0.08, 0.075, 0.14]} radius={0.015} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial color={colors.roofRidge} roughness={0.48} metalness={0.24} />
        </RoundedBox>
        <mesh position={[0, 0.048, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.052, 0.052, roof.width + 0.14, 14]} />
          <meshStandardMaterial color={colors.roofTileHighlight} roughness={0.46} metalness={0.28} />
        </mesh>
        {/* Ridge end-cap ornaments (subtle onigawara silhouettes) */}
        {[-1, 1].map((sx) => (
          <RoundedBox key={`fin${sx}`} args={[0.055, 0.15, 0.17]} radius={0.014} smoothness={3} position={[sx * (roof.width / 2 + 0.05), 0.035, 0]} castShadow>
            <meshStandardMaterial color={colors.roofRidge} roughness={0.45} metalness={0.26} />
          </RoundedBox>
        ))}
      </group>

      {/* Grained wooden gable end triangles */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (body.width / 2 - 0.02), eaveY, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <shapeGeometry args={[gable]} />
          <meshStandardMaterial map={gableWood.map} bumpMap={gableWood.bumpMap} bumpScale={0.01} side={THREE.DoubleSide} roughness={0.88} />
        </mesh>
      ))}
    </group>
  );
}
