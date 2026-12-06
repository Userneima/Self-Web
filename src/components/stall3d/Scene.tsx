"use client";

// Puts the parts together: camera, lights, the stall and its surroundings.
// The page (Stall3D.tsx) owns state and navigation; this file only draws and
// reports hovers and clicks.

import { useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html } from "@react-three/drei";
import * as THREE from "three";
import { camera as C, colors, lanterns, lights } from "./config";
import { SceneCtx, type SceneInfo } from "./context";
import Body from "./parts/Body";
import Roof from "./parts/Roof";
import Signboard from "./parts/Signboard";
import Noren from "./parts/Noren";
import Lantern from "./parts/Lantern";
import Griddle, { ballPosition, type BallInfo } from "./parts/Griddle";
import MenuBoard, { type MenuItem } from "./parts/MenuBoard";
import { FrontPlate, Stools, Wheel } from "./parts/Props";
import { Ground, Moon, Stars, Steam } from "./parts/World";

export type SceneProps = {
  info: SceneInfo;
  balls: BallInfo[];
  hover: number | null;
  label: ReactNode; // shown above the hovered ball
  menu: MenuItem[];
  zoomTo: THREE.Vector3 | null;
  onHover: (i: number | null) => void;
  onBall: (i: number, at: THREE.Vector3) => void;
  onSign: (at: THREE.Vector3) => void;
  onMenu: (href: string, at: THREE.Vector3) => void;
  onMiss: () => void;
};

export default function Scene(p: SceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: C.fov, position: C.position, near: 0.1, far: 80 }}
      gl={{ antialias: true }}
      onPointerMissed={p.onMiss}
      style={{ touchAction: "manipulation" }}
    >
      <SceneCtx.Provider value={p.info}>
        <color attach="background" args={[colors.sky]} />
        <fog attach="fog" args={[colors.sky, 11, 22]} />
        <CameraRig zoomTo={p.zoomTo} still={p.info.reduce} />

        <ambientLight intensity={lights.ambient} />
        <hemisphereLight args={[lights.hemisphere.sky, lights.hemisphere.ground, lights.hemisphere.intensity]} />
        <directionalLight position={lights.moon.position} color={lights.moon.color} intensity={lights.moon.intensity} />
        <directionalLight
          position={lights.warm.position}
          color={lights.warm.color}
          intensity={lights.warm.intensity}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-2}
          shadow-bias={-0.0005}
        />

        <Ground />
        <ContactShadows position={[0.3, 0.005, 0.2]} scale={9} blur={2.4} opacity={0.6} far={3} />
        <Moon />
        <Stars />

        <Body />
        <Roof />
        <Signboard onClick={p.onSign} />
        <Noren />
        {lanterns.positions.map((pos, i) => (
          <Lantern key={i} position={pos} phase={i * 1.7} />
        ))}
        <Griddle balls={p.balls} hover={p.hover} onHover={p.onHover} onSelect={p.onBall} />
        <Steam />
        <FrontPlate />
        <Wheel />
        <Stools />
        <NarrowAware>{(narrow) => !narrow && <MenuBoard items={p.menu} onSelect={p.onMenu} />}</NarrowAware>

        {p.hover !== null && p.label && (
          <Html
            position={(() => {
              const [x, y, z] = ballPosition(p.hover, p.balls.length);
              return [x, y + 0.36, z] as [number, number, number];
            })()}
            zIndexRange={[30, 0]}
            style={{ pointerEvents: "none" }}
          >
            {/* Anchor the card's bottom centre just above the lifted ball. */}
            <div style={{ transform: "translate(-50%, -100%)" }}>{p.label}</div>
          </Html>
        )}
      </SceneCtx.Provider>
    </Canvas>
  );
}

// Keeps the whole stall in frame for any screen shape, nudges the view with
// the mouse, and pushes in towards whatever was clicked.
function CameraRig({ zoomTo, still }: { zoomTo: THREE.Vector3 | null; still: boolean }) {
  const { camera, size, pointer, scene } = useThree();
  const target = useRef(new THREE.Vector3(...C.target));
  const zoomStart = useRef<number | null>(null);

  useFrame(({ clock }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const narrow = aspect < C.narrowAspect;
    const look = new THREE.Vector3(...C.target);
    const dir = new THREE.Vector3(...C.position).sub(look);
    if (narrow) look.x = C.narrowTargetX;
    const baseDist = dir.length();
    dir.normalize();
    // Distance that fits about 6.4 units of width on screen.
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(C.fov / 2)) * aspect);
    const half = narrow ? C.fitHalfWidthNarrow : C.fitHalfWidth;
    const dist = Math.max(baseDist, half / Math.tan(hfov / 2));
    // Night fog starts just behind the stall whatever the camera distance,
    // so a far-back phone camera doesn't dim the stall itself.
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = dist + 2;
      scene.fog.far = dist + 14;
    }

    let desired = look.clone().add(dir.multiplyScalar(dist));
    let desiredLook = look;

    if (!still) {
      desired.x += pointer.x * C.parallax;
      desired.y += pointer.y * C.parallax * 0.5;
    }

    if (zoomTo) {
      if (zoomStart.current === null) zoomStart.current = clock.elapsedTime;
      const k = Math.min(1, (clock.elapsedTime - zoomStart.current) / C.zoomSeconds);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const close = zoomTo.clone().add(new THREE.Vector3(...C.position).sub(zoomTo).normalize().multiplyScalar(0.7));
      desired = desired.lerp(close, e);
      desiredLook = look.clone().lerp(zoomTo, e);
      cam.position.copy(desired);
      target.current.copy(desiredLook);
    } else {
      zoomStart.current = null;
      const k = still ? 1 : Math.min(1, dt * 3);
      cam.position.lerp(desired, k);
      target.current.lerp(desiredLook, k);
    }
    cam.lookAt(target.current);
  });
  return null;
}

function NarrowAware({ children }: { children: (narrow: boolean) => ReactNode }) {
  const { size } = useThree();
  return <>{children(size.width / size.height < C.narrowAspect)}</>;
}
