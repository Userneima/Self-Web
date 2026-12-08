"use client";

import { useMemo, type ReactNode } from "react";
import type { ThreeElements } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const geoCache = new Map<string, RoundedBoxGeometry>();

function getRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  smoothness: number,
  radius: number,
) {
  const key = `${width}:${height}:${depth}:${smoothness}:${radius}`;
  let geo = geoCache.get(key);
  if (!geo) {
    geo = new RoundedBoxGeometry(width, height, depth, smoothness, radius);
    geoCache.set(key, geo);
  }
  return geo;
}

export type RoundedBoxProps = Omit<ThreeElements["mesh"], "args"> & {
  args?: [number, number, number];
  radius?: number;
  smoothness?: number;
  children?: ReactNode;
};

export function RoundedBox({
  args: [width, height, depth] = [1, 1, 1],
  radius = 0.05,
  smoothness = 4,
  children,
  ...rest
}: RoundedBoxProps) {
  const geometry = useMemo(
    () => getRoundedBoxGeometry(width, height, depth, smoothness, radius),
    [width, height, depth, smoothness, radius],
  );
  return (
    <mesh geometry={geometry} {...rest}>
      {children}
    </mesh>
  );
}
