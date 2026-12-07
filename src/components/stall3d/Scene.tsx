"use client";

// Puts the parts together: camera, procedural IBL environment, day/night lights,
// the stall, the Octopus Chef, and its surroundings. The page (Stall3D.tsx)
// owns state and navigation; this file only draws and reports hovers and clicks.

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { camera as C, colors, lanterns, lights, sky } from "./config";
import type { StallView } from "@/components/stall-shared";
import { SceneCtx, type SceneInfo } from "./context";
import { getGoldenFactor } from "./timeOfDay";
import Body from "./parts/Body";
import Roof from "./parts/Roof";
import Signboard from "./parts/Signboard";
import Noren from "./parts/Noren";
import Lantern from "./parts/Lantern";
import Griddle, { slotPosition, type BallInfo } from "./parts/Griddle";
import OctopusChef from "./parts/OctopusChef";
import MenuBoard, { type MenuItem } from "./parts/MenuBoard";
import { FrontPlate, Stools, Wheel } from "./parts/Props";
import { CelestialBody, DayClouds, Ground, NightEmbers, SkyDome, Stars, Steam } from "./parts/World";

export type SceneProps = {
  info: SceneInfo;
  view: StallView;
  balls: BallInfo[];
  hover: number | null;
  label: ReactNode; // shown above the hovered ball
  menu: MenuItem[];
  zoomTo: THREE.Vector3 | null;
  onHover: (i: number | null) => void;
  onBall: (i: number, at: THREE.Vector3) => void;
  onEnterCounter?: () => void;
  onSign: (at: THREE.Vector3) => void;
  onMenu: (href: string, at: THREE.Vector3) => void;
  onToggleDayNight: () => void;
  onMiss: () => void;
  onReady?: () => void;
};

export default function Scene(p: SceneProps) {
  const { isDay, celestialProgress, mode } = p.info;
  const golden = getGoldenFactor(celestialProgress, mode);

  useEffect(() => {
    p.onReady?.();
    return () => {
      document.body.style.cursor = "";
    };
  }, [p.onReady]);

  const palette = isDay ? lights.day : lights.night;
  const hoverPos = useMemo<[number, number, number] | null>(() => {
    if (p.hover === null) return null;
    const slot = p.balls[p.hover];
    return slot ? slotPosition(slot.row, slot.col) : null;
  }, [p.hover, p.balls]);

  // Horizon fog colour blends subtly warmer near dawn/dusk in daytime.
  const fogColor = useMemo(() => {
    if (!isDay) return colors.sky;
    return new THREE.Color(colors.groundEdgeDay)
      .lerp(new THREE.Color(colors.skyGoldenHorizon), golden * sky.goldenHorizonMix)
      .getStyle();
  }, [isDay, golden]);

  // Celestial directional light tracks the arc horizontally so shadows feel alive.
  const sunLightColor = useMemo(() => {
    if (!isDay) return lights.night.celestial.color;
    return new THREE.Color(lights.day.celestial.color)
      .lerp(new THREE.Color(lights.day.celestial.goldenColor), golden * 0.65)
      .getStyle();
  }, [isDay, golden]);

  const arcX = -4.8 + celestialProgress * 9.6;
  const arcY = 4.6 + Math.sin(celestialProgress * Math.PI) * 3.4;
  const celestialLightPos: [number, number, number] = isDay
    ? [arcX * 0.85, arcY, 5.2]
    : [arcX, arcY, -2.5];

  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 2]}
      camera={{ fov: C.fov, position: C.position, near: 0.1, far: 80 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: palette.exposure,
      }}
      onPointerMissed={p.onMiss}
      style={{ touchAction: "manipulation" }}
    >
      <SceneCtx.Provider value={p.info}>
        <ExposureSync exposure={palette.exposure} />
        <color attach="background" args={[isDay ? colors.skyDay : colors.sky]} />
        <fog attach="fog" args={[fogColor, 11, 24]} />
        <CameraRig view={p.view} zoomTo={p.zoomTo} still={p.info.reduce} />

        {/* Local procedural IBL (no external HDR downloads) switching cleanly between night and day. */}
        <Environment key={isDay ? "env-day" : "env-night"} resolution={256} frames={1}>
          {isDay ? (
            <>
              <Lightformer form="ring" intensity={1.8} color="#9ad4ff" position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
              <Lightformer form="circle" intensity={2.4} color="#fff3d2" position={[4, 6, 4]} scale={[5, 5, 1]} />
              <Lightformer form="rect" intensity={1.1} color="#e8f4ff" position={[-6, 4, 3]} rotation={[0, Math.PI / 3, 0]} scale={[8, 5, 1]} />
              <Lightformer form="rect" intensity={0.75} color="#c8baa0" position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
            </>
          ) : (
            <>
              <Lightformer form="ring" intensity={0.7} color="#586ea8" position={[0, 8, -2]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} />
              <Lightformer form="rect" intensity={1.3} color="#c2d6ff" position={[-6, 5, -3]} rotation={[0, Math.PI / 3, 0]} scale={[6, 4, 1]} />
              <Lightformer form="circle" intensity={2.2} color="#ffbe73" position={[0, 2.1, 2.5]} scale={[3.2, 3.2, 1]} />
              <Lightformer form="rect" intensity={0.45} color="#4d2c36" position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
            </>
          )}
        </Environment>

        <ambientLight intensity={palette.ambient} />
        <hemisphereLight args={[palette.hemisphere.sky, palette.hemisphere.ground, palette.hemisphere.intensity]} />

        {/* Single shadow-casting key light: warm sunlight in day, cozy stall key at night */}
        <directionalLight
          position={isDay ? celestialLightPos : palette.warm.position}
          color={isDay ? sunLightColor : palette.warm.color}
          intensity={isDay ? palette.celestial.intensity : palette.warm.intensity}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-radius={3.5}
          shadow-camera-left={-4.8}
          shadow-camera-right={4.8}
          shadow-camera-top={4.8}
          shadow-camera-bottom={-1.5}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />

        {/* Secondary directional light: cool moonlight rim at night, gentle warm bounce in day */}
        <directionalLight
          position={isDay ? palette.warm.position : celestialLightPos}
          color={isDay ? palette.warm.color : sunLightColor}
          intensity={isDay ? palette.warm.intensity : palette.celestial.intensity}
        />

        {/* Soft front-left fill separating the cart wheel and wood grain */}
        <directionalLight position={palette.fillFront.position} color={palette.fillFront.color} intensity={palette.fillFront.intensity} />

        <SkyDome />
        <Ground />
        {/* Baked once per mode (frames=1) so soft ground contact shadows cost zero per-frame GPU work. */}
        <ContactShadows
          key={isDay ? "cs-day" : "cs-night"}
          frames={1}
          position={[0.35, 0.006, 0.25]}
          scale={9.5}
          blur={2.4}
          opacity={isDay ? 0.42 : 0.62}
          far={3.2}
          color={isDay ? colors.contactShadowDay : colors.contactShadowNight}
        />
        <NarrowAware>
          {(narrow) => <CelestialBody narrow={narrow} onToggle={p.onToggleDayNight} />}
        </NarrowAware>
        <DayClouds />
        <Stars />
        <NightEmbers />

        <Body />
        <Roof />
        <Signboard onClick={p.onSign} />
        <Noren />
        {lanterns.positions.map((pos, i) => (
          <Lantern key={i} position={pos} phase={i * 1.7} />
        ))}
        <Griddle balls={p.balls} view={p.view} hover={p.hover} onHover={p.onHover} onSelect={p.onBall} />
        <OctopusChef view={p.view} hoverPos={hoverPos} />
        <Steam />
        <FrontPlate onClick={p.view === "overview" ? p.onEnterCounter : undefined} />
        <Wheel />
        <Stools />
        <NarrowAware>{(narrow) => !narrow && <MenuBoard items={p.menu} onSelect={p.onMenu} />}</NarrowAware>

        {p.view === "counter" && !p.zoomTo && (
          <CounterNameplates balls={p.balls} hover={p.hover} onHover={p.onHover} onSelect={p.onBall} />
        )}

        {p.hover !== null && p.label && (
          <NarrowAware>
            {(narrow) => {
              const slot = p.balls[p.hover!];
              if (!slot) return null;
              const [bx, by, bz] = slotPosition(slot.row, slot.col);
              // On narrow portrait screens, centre the card over the griddle so side balls never clip.
              const x = narrow ? 0 : bx;
              return (
                <Html
                  position={[x, by + (p.view === "counter" ? 0.36 : 0.42), bz]}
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

function ExposureSync({ exposure }: { exposure: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);
  return null;
}

function CounterNameplates({
  balls,
  hover,
  onHover,
  onSelect,
}: {
  balls: BallInfo[];
  hover: number | null;
  onHover: (i: number | null) => void;
  onSelect: (i: number, at: THREE.Vector3) => void;
}) {
  const { size } = useThree();
  // Only show floating labels in Counter View when balls are spread wide enough
  // on desktop/tablet; narrow viewports use a clean HTML tray above the footer.
  if (size.width < 820) return null;

  return (
    <>
      {balls.map((b, i) => {
        if (!b.done || b.chefFlip) return null;
        const isHovered = hover === i;
        const [bx, by, bz] = slotPosition(b.row, b.col);
        const yOffset = b.row === 0 ? 0.012 : 0.2;
        const zOffset = b.row === 0 ? 0.165 : -0.02;
        return (
          <Html
            key={`plate-${b.row}-${b.col}`}
            position={[bx, by + yOffset, bz + zOffset]}
            zIndexRange={[20, 0]}
          >
            <button
              type="button"
              onMouseEnter={() => onHover(i)}
              onMouseLeave={() => onHover(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(i, new THREE.Vector3(bx, by, bz));
              }}
              style={{ transform: "translate(-50%, -100%)" }}
              className={
                "whitespace-nowrap rounded-full border border-[#dfc9a4] bg-[#fdfbf6]/[0.94] px-2.5 py-0.5 text-[11.5px] font-medium text-[#211a14] shadow-[0_6px_16px_-6px_rgba(12,6,18,0.55)] backdrop-blur-sm transition-all duration-150 hover:scale-105 hover:border-[#b87f3b] hover:bg-[#fff9ec]" +
                (isHovered ? " opacity-0" : "")
              }
            >
              {b.label}
            </button>
          </Html>
        );
      })}
    </>
  );
}

// Keeps the whole stall (or griddle in Counter View) in frame for any screen shape,
// nudges the view with the mouse, and pushes in towards whatever was clicked.
function CameraRig({ view, zoomTo, still }: { view: StallView; zoomTo: THREE.Vector3 | null; still: boolean }) {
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
    const isCounter = view === "counter";
    const baseTarget = isCounter ? C.counterTarget : C.target;
    const basePos = isCounter ? (narrow ? C.counterPositionNarrow : C.counterPosition) : C.position;
    const look = scratchLook.current.set(...baseTarget);
    const dir = scratchDir.current.set(...basePos).sub(look);
    if (narrow) {
      if (isCounter) {
        look.y = C.counterNarrowTargetY;
      } else {
        look.x = C.narrowTargetX;
        look.y = C.narrowTargetY;
      }
    }
    const baseDist = dir.length();
    dir.normalize();
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(C.fov / 2)) * aspect);
    const half = narrow
      ? isCounter
        ? C.counterFitHalfWidthNarrow
        : C.fitHalfWidthNarrow
      : isCounter
        ? C.counterFitHalfWidth
        : C.fitHalfWidth;
    const dist = Math.max(baseDist, half / Math.tan(hfov / 2));

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = dist + 2.5;
      scene.fog.far = dist + 16;
    }

    const desired = scratchDesired.current.copy(look).addScaledVector(dir, dist);
    const desiredLook = scratchDesiredLook.current.copy(look);
    const parallax = isCounter ? C.counterParallax : C.parallax;

    if (!still) {
      desired.x += pointer.x * parallax;
      desired.y += pointer.y * parallax * 0.45;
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
        .copy(desired)
        .sub(zoomTo)
        .normalize()
        .multiplyScalar(isCounter ? 0.55 : 0.72)
        .add(zoomTo);
      desired.lerp(close, e);
      desiredLook.lerp(zoomTo, e);
      cam.position.copy(desired);
      target.current.copy(desiredLook);
    } else {
      zoomStart.current = null;
      const k = still ? 1 : Math.min(1, dt * (isCounter ? 4.4 : 3.2));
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
