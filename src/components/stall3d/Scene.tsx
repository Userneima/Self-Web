"use client";

// Puts the parts together: camera, procedural IBL environment, day/night lights,
// the stall, the Octopus Chef, and its surroundings. The page (Stall3D.tsx)
// owns state and navigation; this file only draws and reports hovers and clicks.

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { camera as C, colors, lanterns, lights, menuBoard, sky, slotPosition } from "./config";
import type { StallView } from "@/components/stall-shared";
import { ContactShadowsLite } from "./ContactShadowsLite";
import { SceneCtx, type SceneInfo } from "./context";
import { onModelsSettled } from "./gltf";
import { ProceduralEnv } from "./ProceduralEnv";
import { getGoldenFactor } from "./timeOfDay";
import Body from "./parts/Body";
import Roof from "./parts/Roof";
import Signboard from "./parts/Signboard";
import Noren from "./parts/Noren";
import Lantern from "./parts/Lantern";
import Griddle, { TAKOYAKI_MODEL_URL, type BallInfo } from "./parts/Griddle";
import OctopusChef, { MODEL_URL } from "./parts/OctopusChef";
import MenuBoard, { type MenuItem } from "./parts/MenuBoard";
import GuestNotebook, { GUEST_NOTEBOOK_MODEL_URL } from "./parts/GuestNotebook";
import { FrontPlate, Stools, Wheel } from "./parts/Props";
import { CelestialBody, DayClouds, Ground, NightEmbers, SkyDome, Stars, Steam } from "./parts/World";

export type SceneProps = {
  info: SceneInfo;
  view: StallView;
  balls: BallInfo[];
  hover: number | null;
  labelRef?: RefObject<HTMLDivElement | null>;
  menu: MenuItem[];
  /** px of page chrome (the footer bar) covering the bottom of the canvas. */
  bottomInset?: number;
  zoomTo: THREE.Vector3Like | null;
  onHover: (i: number | null) => void;
  onBall: (i: number, at: THREE.Vector3) => void;
  onEnterCounter?: () => void;
  onSign: (at: THREE.Vector3) => void;
  onMenu: (href: string, at: THREE.Vector3) => void;
  onGuestbook: () => void;
  /** Easter egg: the noren are an LED screen this visit. */
  eggScreen: boolean;
  onEggScreen: (at: THREE.Vector3) => void;
  onToggleDayNight: () => void;
  onMiss: () => void;
  onReady?: () => void;
};

export default function Scene(p: SceneProps) {
  const { onReady } = p;
  const { isDay, celestialProgress, mode } = p.info;
  const golden = getGoldenFactor(celestialProgress, mode);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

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
        <CameraRig view={p.view} zoomTo={p.zoomTo} still={p.info.reduce} bottomInset={p.bottomInset ?? 0} />

        {/* Local procedural IBL (no external HDR downloads) switching cleanly between night and day. */}
        <ProceduralEnv isDay={isDay} />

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
        {/* Baked once per mode (256px) so soft ground contact shadows cost zero per-frame GPU work. */}
        <ContactShadowsLite
          key={isDay ? "cs-day" : "cs-night"}
          position={[0.35, 0.006, 0.25]}
          scale={9.5}
          blur={2.4}
          opacity={isDay ? 0.42 : 0.62}
          far={3.2}
          resolution={256}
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
        <Noren screen={p.eggScreen} onScreen={p.onEggScreen} rolled={p.view === "counter"} />
        {lanterns.positions.map((pos, i) => (
          <Lantern key={i} position={pos} phase={i * 1.7} />
        ))}
        <Griddle balls={p.balls} view={p.view} hover={p.hover} onHover={p.onHover} onSelect={p.onBall} />
        <OctopusChef view={p.view} hoverPos={hoverPos} />
        <Steam />
        <FrontPlate onClick={p.view === "overview" ? p.onEnterCounter : undefined} />
        <Wheel />
        <Stools />
        <NotebookErrorBoundary>
          <Suspense fallback={null}>
            <GuestNotebook onOpen={p.onGuestbook} />
          </Suspense>
        </NotebookErrorBoundary>
        <NarrowAware>{(narrow) => <MenuBoard narrow={narrow} items={p.menu} onSelect={p.onMenu} />}</NarrowAware>

        <HoverProjector balls={p.balls} hover={p.hover} view={p.view} labelRef={p.labelRef} />
        <ReadyNotifier onReady={onReady} />
      </SceneCtx.Provider>
    </Canvas>
  );
}

class NotebookErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ExposureSync({ exposure }: { exposure: number }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);
  return null;
}

// Keeps the whole stall (or griddle in Counter View) in frame for any screen shape,
// nudges the view with the mouse, and pushes in towards whatever was clicked.
function CameraRig({
  view,
  zoomTo,
  still,
  bottomInset,
}: {
  view: StallView;
  zoomTo: THREE.Vector3Like | null;
  still: boolean;
  bottomInset: number;
}) {
  const { camera, size, pointer, scene } = useThree();
  const target = useRef(new THREE.Vector3(...C.target));
  const zoomStart = useRef<number | null>(null);
  const initialized = useRef(false);
  const scratchLook = useRef(new THREE.Vector3());
  const scratchDir = useRef(new THREE.Vector3());
  const scratchDesired = useRef(new THREE.Vector3());
  const scratchClose = useRef(new THREE.Vector3());
  const scratchDesiredLook = useRef(new THREE.Vector3());
  const scratchFeet = useRef(new THREE.Vector3());
  const scratchUp = useRef(new THREE.Vector3());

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
    let dist = Math.max(baseDist, half / Math.tan(hfov / 2));
    if (narrow && !isCounter) {
      // Back off further if needed so the menu board's feet clear the footer bar:
      // a point's height on screen is a / ((dist - b) * tan(fov/2)) in NDC.
      const tanV = Math.tan(THREE.MathUtils.degToRad(C.fov / 2));
      const feet = scratchFeet.current.set(menuBoard.narrow.x, 0, menuBoard.narrow.z + C.narrowFeetClearance).sub(look);
      const up = scratchUp.current.set(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
      const a = feet.dot(up);
      const b = feet.dot(dir);
      const ndc = -1 + (2 * (bottomInset + C.narrowFooterGapPx)) / size.height;
      if (a < 0 && ndc < 0) dist = Math.max(dist, b + a / (ndc * tanV));
    }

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
      cam.position.copy(desired);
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

function HoverProjector({
  balls,
  hover,
  view,
  labelRef,
}: {
  balls: BallInfo[];
  hover: number | null;
  view: StallView;
  labelRef?: RefObject<HTMLDivElement | null>;
}) {
  const { camera, gl, size } = useThree();
  const narrow = size.width / size.height < C.narrowAspect;
  const vec = useRef(new THREE.Vector3());

  useEffect(() => {
    if (hover === null && labelRef?.current) {
      labelRef.current.style.visibility = "hidden";
    }
  }, [hover, labelRef]);

  useFrame(() => {
    const el = labelRef?.current;
    if (!el) return;
    if (hover === null) {
      if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
      return;
    }
    const slot = balls[hover];
    if (!slot) {
      if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
      return;
    }
    const [bx, by, bz] = slotPosition(slot.row, slot.col);
    vec.current.set(narrow ? 0 : bx, by + (view === "counter" ? 0.36 : 0.42), bz).project(camera);
    if (vec.current.z > 1) {
      if (el.style.visibility !== "hidden") el.style.visibility = "hidden";
      return;
    }
    const rect = gl.domElement.getBoundingClientRect();
    const px = rect.left + (vec.current.x * 0.5 + 0.5) * rect.width;
    const py = rect.top + (-vec.current.y * 0.5 + 0.5) * rect.height;
    el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
    if (el.style.visibility !== "visible") el.style.visibility = "visible";
  });

  return null;
}

function ReadyNotifier({ onReady }: { onReady?: () => void }) {
  const modelsSettled = useRef(false);
  const framesLeft = useRef(2);
  const fired = useRef(false);

  useEffect(() => {
    if (!onReady) return;
    const unsub = onModelsSettled([MODEL_URL, TAKOYAKI_MODEL_URL, GUEST_NOTEBOOK_MODEL_URL], () => {
      modelsSettled.current = true;
    });
    const safety = window.setTimeout(() => {
      if (!fired.current) {
        fired.current = true;
        onReady();
      }
    }, 2500);
    return () => {
      unsub();
      window.clearTimeout(safety);
    };
  }, [onReady]);

  useFrame(() => {
    if (fired.current || !modelsSettled.current) return;
    if (framesLeft.current > 0) {
      framesLeft.current -= 1;
      return;
    }
    fired.current = true;
    onReady?.();
  });

  return null;
}
