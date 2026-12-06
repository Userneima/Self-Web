"use client";

// Puts the parts together: camera, procedural IBL environment, lights, the
// stall and its surroundings. The page (Stall3D.tsx) owns state and navigation;
// this file only draws and reports hovers and clicks.

import { useEffect, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer } from "@react-three/drei";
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
import { Ground, Moon, NightEmbers, Stars, Steam } from "./parts/World";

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
  onReady?: () => void;
};

export default function Scene(p: SceneProps) {
  useEffect(() => {
    p.onReady?.();
    return () => {
      document.body.style.cursor = "";
    };
  }, [p.onReady]);

  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 2]}
      camera={{ fov: C.fov, position: C.position, near: 0.1, far: 80 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: lights.exposure,
      }}
      onPointerMissed={p.onMiss}
      style={{ touchAction: "manipulation" }}
    >
      <SceneCtx.Provider value={p.info}>
        <color attach="background" args={[colors.sky]} />
        <fog attach="fog" args={[colors.sky, 11, 24]} />
        <CameraRig zoomTo={p.zoomTo} still={p.info.reduce} />

        {/* Local procedural IBL (no external HDR downloads) for realistic wood, iron & glaze reflections. */}
        <Environment resolution={256} frames={1}>
          <Lightformer form="ring" intensity={0.7} color="#586ea8" position={[0, 8, -2]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} />
          <Lightformer form="rect" intensity={1.3} color="#c2d6ff" position={[-6, 5, -3]} rotation={[0, Math.PI / 3, 0]} scale={[6, 4, 1]} />
          <Lightformer form="circle" intensity={2.2} color="#ffbe73" position={[0, 2.1, 2.5]} scale={[3.2, 3.2, 1]} />
          <Lightformer form="rect" intensity={0.45} color="#4d2c36" position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
        </Environment>

        <ambientLight intensity={lights.ambient} />
        <hemisphereLight args={[lights.hemisphere.sky, lights.hemisphere.ground, lights.hemisphere.intensity]} />
        {/* Cool moonlight rim separating roof tiles and stall silhouette from the night sky. */}
        <directionalLight position={lights.moon.position} color={lights.moon.color} intensity={lights.moon.intensity} />
        {/* Soft warm key casting gentle shadows across the wood and flagstones. */}
        <directionalLight
          position={lights.warm.position}
          color={lights.warm.color}
          intensity={lights.warm.intensity}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-radius={3.5}
          shadow-camera-left={-4.5}
          shadow-camera-right={4.5}
          shadow-camera-top={4.5}
          shadow-camera-bottom={-1.5}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        {/* Subtle warm bounce on the wheel & left side of the stall. */}
        <directionalLight position={lights.fillFront.position} color={lights.fillFront.color} intensity={lights.fillFront.intensity} />

        <Ground />
        {/* Baked once on mount (frames=1) so soft ground contact shadows cost zero per-frame GPU work. */}
        <ContactShadows frames={1} position={[0.35, 0.006, 0.25]} scale={9.5} blur={2.4} opacity={0.62} far={3.2} color="#09050e" />
        <NarrowAware>{(narrow) => <Moon narrow={narrow} />}</NarrowAware>
        <Stars />
        <NightEmbers />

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
          <NarrowAware>
            {(narrow) => {
              const [bx, by, bz] = ballPosition(p.hover!, p.balls.length);
              // On narrow portrait screens, centre the card over the griddle so side balls never clip.
              const x = narrow ? 0 : bx;
              return (
                <Html
                  position={[x, by + 0.42, bz]}
                  zIndexRange={[30, 0]}
                  style={{ pointerEvents: "none" }}
                >
                  <div style={{ transform: "translate(-50%, -100%)" }}>{p.label}</div>
                </Html>
              );
            }}
          </NarrowAware>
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
  const initialized = useRef(false);
  const scratchLook = useRef(new THREE.Vector3());
  const scratchDir = useRef(new THREE.Vector3());
  const scratchDesired = useRef(new THREE.Vector3());
  const scratchClose = useRef(new THREE.Vector3());
  const scratchDesiredLook = useRef(new THREE.Vector3());

  useFrame(({ clock }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const narrow = aspect < C.narrowAspect;
    const look = scratchLook.current.set(...C.target);
    const dir = scratchDir.current.set(...C.position).sub(look);
    if (narrow) {
      look.x = C.narrowTargetX;
      look.y = C.narrowTargetY;
    }
    const baseDist = dir.length();
    dir.normalize();
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(C.fov / 2)) * aspect);
    const half = narrow ? C.fitHalfWidthNarrow : C.fitHalfWidth;
    const dist = Math.max(baseDist, half / Math.tan(hfov / 2));

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = dist + 2.5;
      scene.fog.far = dist + 16;
    }

    const desired = scratchDesired.current.copy(look).addScaledVector(dir, dist);
    const desiredLook = scratchDesiredLook.current.copy(look);

    if (!still) {
      desired.x += pointer.x * C.parallax;
      desired.y += pointer.y * C.parallax * 0.45;
    }

    if (!initialized.current) {
      initialized.current = true;
      cam.position.copy(desired).addScaledVector(dir, still ? 0 : 0.45);
      target.current.copy(desiredLook);
      cam.lookAt(target.current);
      return;
    }

    if (zoomTo) {
      if (zoomStart.current === null) zoomStart.current = clock.elapsedTime;
      const k = Math.min(1, (clock.elapsedTime - zoomStart.current) / C.zoomSeconds);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const close = scratchClose.current
        .set(...C.position)
        .sub(zoomTo)
        .normalize()
        .multiplyScalar(0.72)
        .add(zoomTo);
      desired.lerp(close, e);
      desiredLook.lerp(zoomTo, e);
      cam.position.copy(desired);
      target.current.copy(desiredLook);
    } else {
      zoomStart.current = null;
      const k = still ? 1 : Math.min(1, dt * 3.2);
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
