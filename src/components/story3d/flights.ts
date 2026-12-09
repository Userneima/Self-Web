import * as THREE from "three";
import {
  ACT_ORIGINS,
  BRIDGES,
  BRIDGE_ACT,
  BRIDGE_APP_SIZE,
  BRIDGE_MOON_RADIUS,
  BRIDGE_SHOTS,
  BRIDGE_SKETCH_SIZE,
  FLIGHT_CUT,
  bridgeShot,
  type BridgeKey,
  type BridgeSurface,
  type StoryFlight,
} from "./config";

/** Rotation taking a carried object's frame (picture in local xy, facing +z) onto a bridge surface. */
export function surfaceQuaternion(s: BridgeSurface): THREE.Quaternion {
  const n = new THREE.Vector3(...s.normal).normalize();
  const up = new THREE.Vector3(...s.up).normalize();
  const right = new THREE.Vector3().crossVectors(up, n).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n));
}

const surfaces = new Map<BridgeKey, { s: BridgeSurface; q: THREE.Quaternion }>();
/** Bridge surface in world coordinates (its act's origin added), with its picture rotation. */
function worldSurface(key: BridgeKey): { s: BridgeSurface; q: THREE.Quaternion } {
  const hit = surfaces.get(key);
  if (hit) return hit;
  const c = BRIDGES[key].center;
  const o = ACT_ORIGINS[BRIDGE_ACT[key]];
  const s: BridgeSurface = { ...BRIDGES[key], center: [c[0] + o[0], c[1] + o[1], c[2] + o[2]] };
  const made = { s, q: surfaceQuaternion(s) };
  surfaces.set(key, made);
  return made;
}

/** What has to cover the whole screen at the cut, at scale 1: a disc radius, or a picture's width and height. */
const FILL_SIZE: Record<BridgeKey, number | [number, number]> = {
  moonCourtyard: BRIDGE_MOON_RADIUS,
  moonWenzhou: BRIDGE_MOON_RADIUS,
  // Two open pages side by side, a little inside their outer edges.
  notebookWenzhou: [0.34, 0.22],
  notebookHighschool: [0.34, 0.22],
  sketchEasel: BRIDGE_SKETCH_SIZE,
  sketchTablet: BRIDGE_SKETCH_SIZE,
  laptopDorm: BRIDGE_APP_SIZE,
  laptopGrad: BRIDGE_APP_SIZE,
};
/** Fraction of the exact covering distance, so the edges stay off screen even with the slight tilt. */
const OVERFILL = 0.8;
/** Tilt of the full-screen shot: square-on, but not exactly straight down (lookAt needs a horizontal hint). */
const FILL_TILT = 0.08;
/** Seam progress spent closing in (from the start) and pulling back (to the end); the rest holds full screen. */
const MOVE = 0.4;

export function smoothstep(t: number) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/** Camera distance (at scale 1) where the bridge object covers the screen; never farther than most of its shot. */
function fillDistance(f: StoryFlight, aspect: number, tanHalfV: number): number {
  const size = FILL_SIZE[f.a];
  const cover =
    typeof size === "number"
      ? size / (tanHalfV * Math.hypot(1, aspect))
      : Math.min(size[1] / 2 / tanHalfV, size[0] / 2 / (tanHalfV * aspect));
  const shotA = BRIDGE_SHOTS[f.a].dist / BRIDGE_SHOTS[f.a].scale;
  const shotB = BRIDGE_SHOTS[f.b].dist / BRIDGE_SHOTS[f.b].scale;
  return Math.min(cover * OVERFILL, shotA * 0.7, shotB * 0.7);
}

export type FlightPose = {
  /** Which end of the seam is on screen: the outgoing bridge before the cut, the incoming one after. */
  key: BridgeKey;
  carrierPos: THREE.Vector3;
  carrierQuat: THREE.Quaternion;
  carrierScale: number;
  camPos: THREE.Vector3;
  camLook: THREE.Vector3;
  camUp: THREE.Vector3;
  /** 0 at the room shot, 1 when the bridge object fills the screen. */
  near: number;
};

export function makeFlightPose(): FlightPose {
  return {
    key: "moonCourtyard",
    carrierPos: new THREE.Vector3(),
    carrierQuat: new THREE.Quaternion(),
    carrierScale: 1,
    camPos: new THREE.Vector3(),
    camLook: new THREE.Vector3(),
    camUp: new THREE.Vector3(0, 1, 0),
    near: 0,
  };
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const upTmp = new THREE.Vector3();

/**
 * Camera and bridge object at seam progress t (0..1). Before FLIGHT_CUT the camera closes in on the outgoing
 * object until it fills the screen; after, it starts from the same full-screen framing on the incoming twin
 * and pulls back to that bridge's own shot. Camera "up" turns toward the picture's up as it closes in, so both
 * sides of the cut are framed identically.
 */
export function flightPose(f: StoryFlight, t: number, aspect: number, tanHalfV: number, out: FlightPose): FlightPose {
  const before = t < FLIGHT_CUT;
  const key = before ? f.a : f.b;
  const near = before ? smoothstep(t / MOVE) : smoothstep((1 - t) / MOVE);
  const shot = BRIDGE_SHOTS[key];
  const fill = fillDistance(f, aspect, tanHalfV) * shot.scale;
  // Geometric blend: the push-in keeps a steady feel from far to close.
  const dist = shot.dist * Math.pow(fill / shot.dist, near);
  const tilt = THREE.MathUtils.lerp(shot.tilt, FILL_TILT, near);
  const { s, q } = worldSurface(key);
  const { pos, look } = bridgeShot(s, dist, tilt);

  out.key = key;
  out.near = near;
  out.carrierPos.set(...s.center);
  out.carrierQuat.copy(q);
  out.carrierScale = shot.scale;
  out.camPos.set(...pos);
  out.camLook.set(...look);
  upTmp.set(...s.up).normalize();
  out.camUp.copy(WORLD_UP).lerp(upTmp, near).normalize();
  return out;
}
