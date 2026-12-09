import * as THREE from "three";
import {
  ACT_ORIGINS,
  BRIDGES,
  BRIDGE_ACT,
  BRIDGE_SHOTS,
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

function worldCenter(key: BridgeKey): THREE.Vector3 {
  return new THREE.Vector3(...BRIDGES[key].center).add(new THREE.Vector3(...ACT_ORIGINS[BRIDGE_ACT[key]]));
}

function shotOffset(key: BridgeKey): THREE.Vector3 {
  const { dist, tilt } = BRIDGE_SHOTS[key];
  const { pos } = bridgeShot(BRIDGES[key], dist, tilt);
  return new THREE.Vector3(...pos).sub(new THREE.Vector3(...BRIDGES[key].center));
}

/** Rooms are open toward +z: carried objects leave and enter through that side, at this height and depth. */
const DOORWAY_Y = 1.5;
const DOORWAY_Z = 3.4;
const LIFT = 0.25;

type PreparedFlight = {
  curve: THREE.CatmullRomCurve3;
  qa: THREE.Quaternion;
  qb: THREE.Quaternion;
  offA: THREE.Vector3;
  offB: THREE.Vector3;
  scaleA: number;
  scaleB: number;
  wide: THREE.Vector3 | null;
};

const prepared = new Map<StoryFlight, PreparedFlight>();

function prepare(f: StoryFlight): PreparedFlight {
  const hit = prepared.get(f);
  if (hit) return hit;
  const a = worldCenter(f.a);
  const b = worldCenter(f.b);
  const pts = [a];
  if (f.wide) {
    const oa = ACT_ORIGINS[f.fromAct];
    const ob = ACT_ORIGINS[f.toAct];
    pts.push(a.clone().add(new THREE.Vector3(0, LIFT, 0)));
    pts.push(new THREE.Vector3(a.x, oa[1] + DOORWAY_Y, oa[2] + DOORWAY_Z));
    pts.push(new THREE.Vector3(b.x, ob[1] + DOORWAY_Y, ob[2] + DOORWAY_Z));
    pts.push(b.clone().add(new THREE.Vector3(0, LIFT, 0)));
  }
  pts.push(b);
  const made: PreparedFlight = {
    curve: new THREE.CatmullRomCurve3(pts, false, "centripetal"),
    qa: surfaceQuaternion(BRIDGES[f.a]),
    qb: surfaceQuaternion(BRIDGES[f.b]),
    offA: shotOffset(f.a),
    offB: shotOffset(f.b),
    scaleA: BRIDGE_SHOTS[f.a].scale,
    scaleB: BRIDGE_SHOTS[f.b].scale,
    wide: f.wide ? new THREE.Vector3(...f.wide) : null,
  };
  prepared.set(f, made);
  return made;
}

export function smoothstep(t: number) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export type FlightPose = {
  carrierPos: THREE.Vector3;
  carrierQuat: THREE.Quaternion;
  carrierScale: number;
  camPos: THREE.Vector3;
  camLook: THREE.Vector3;
};

export function makeFlightPose(): FlightPose {
  return {
    carrierPos: new THREE.Vector3(),
    carrierQuat: new THREE.Quaternion(),
    carrierScale: 1,
    camPos: new THREE.Vector3(),
    camLook: new THREE.Vector3(),
  };
}

const offTmp = new THREE.Vector3();

/** Where the carried object and the camera riding with it are at flight progress t (0..1). */
export function flightPose(f: StoryFlight, t: number, out: FlightPose): FlightPose {
  const pf = prepare(f);
  const e = smoothstep(t);
  pf.curve.getPointAt(e, out.carrierPos);
  out.carrierQuat.slerpQuaternions(pf.qa, pf.qb, e);
  out.carrierScale = THREE.MathUtils.lerp(pf.scaleA, pf.scaleB, e);
  offTmp.lerpVectors(pf.offA, pf.offB, e);
  if (pf.wide) {
    // Pull back to show the rooms while the object is in the open, then close in again to land.
    const pull = smoothstep(t / 0.3) * smoothstep((1 - t) / 0.3);
    offTmp.lerp(pf.wide, pull);
  }
  out.camPos.copy(out.carrierPos).add(offTmp);
  out.camLook.copy(out.carrierPos);
  return out;
}

