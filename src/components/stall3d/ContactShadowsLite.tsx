"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HorizontalBlurShader } from "three/examples/jsm/shaders/HorizontalBlurShader.js";
import { VerticalBlurShader } from "three/examples/jsm/shaders/VerticalBlurShader.js";

/** Lightweight single-frame ground contact shadow rendered at 256x256 (zero drei dependency). */
export function ContactShadowsLite({
  position = [0, 0, 0],
  scale = 10,
  blur = 1,
  opacity = 1,
  far = 10,
  near = 0,
  resolution = 256,
  color = "#000000",
}: {
  position?: [number, number, number];
  scale?: number;
  blur?: number;
  opacity?: number;
  far?: number;
  near?: number;
  resolution?: number;
  color?: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const shadowCameraRef = useRef<THREE.OrthographicCamera>(null);
  const bakedRef = useRef(false);
  const { scene, gl } = useThree();

  const width = scale;
  const height = scale;

  const {
    renderTarget,
    renderTargetBlur,
    planeGeometry,
    depthMaterial,
    blurPlane,
    horizontalBlurMaterial,
    verticalBlurMaterial,
  } = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(resolution, resolution);
    const rtBlur = new THREE.WebGLRenderTarget(resolution, resolution);
    rt.texture.generateMipmaps = false;
    rtBlur.texture.generateMipmaps = false;

    const geo = new THREE.PlaneGeometry(width, height).rotateX(Math.PI / 2);
    const blurMesh = new THREE.Mesh(geo);

    const depthMat = new THREE.MeshDepthMaterial();
    depthMat.depthTest = false;
    depthMat.depthWrite = false;
    depthMat.onBeforeCompile = (shader) => {
      shader.uniforms = {
        ...shader.uniforms,
        ucolor: { value: new THREE.Color(color) },
      };
      shader.fragmentShader = shader.fragmentShader.replace(
        "void main() {",
        "uniform vec3 ucolor;\nvoid main() {",
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "vec4( vec3( 1.0 - fragCoordZ ), opacity );",
        "vec4( ucolor * fragCoordZ * 2.0, ( 1.0 - fragCoordZ ) * 1.0 );",
      );
    };

    const hMat = new THREE.ShaderMaterial({
      ...HorizontalBlurShader,
      uniforms: THREE.UniformsUtils.clone(HorizontalBlurShader.uniforms),
    });
    const vMat = new THREE.ShaderMaterial({
      ...VerticalBlurShader,
      uniforms: THREE.UniformsUtils.clone(VerticalBlurShader.uniforms),
    });
    hMat.depthTest = false;
    vMat.depthTest = false;

    return {
      renderTarget: rt,
      renderTargetBlur: rtBlur,
      planeGeometry: geo,
      depthMaterial: depthMat,
      blurPlane: blurMesh,
      horizontalBlurMaterial: hMat,
      verticalBlurMaterial: vMat,
    };
  }, [resolution, width, height, color]);

  useEffect(() => {
    bakedRef.current = false;
    return () => {
      renderTarget.dispose();
      renderTargetBlur.dispose();
      planeGeometry.dispose();
      depthMaterial.dispose();
      horizontalBlurMaterial.dispose();
      verticalBlurMaterial.dispose();
    };
  }, [renderTarget, renderTargetBlur, planeGeometry, depthMaterial, horizontalBlurMaterial, verticalBlurMaterial]);

  useFrame(() => {
    if (bakedRef.current || !shadowCameraRef.current || !groupRef.current) return;
    bakedRef.current = true;

    const initialBackground = scene.background;
    const initialOverrideMaterial = scene.overrideMaterial;
    groupRef.current.visible = false;
    scene.background = null;
    scene.overrideMaterial = depthMaterial;

    gl.setRenderTarget(renderTarget);
    gl.render(scene, shadowCameraRef.current);

    const blurPass = (amount: number) => {
      blurPlane.visible = true;
      blurPlane.material = horizontalBlurMaterial;
      horizontalBlurMaterial.uniforms.tDiffuse.value = renderTarget.texture;
      horizontalBlurMaterial.uniforms.h.value = amount / 256;
      gl.setRenderTarget(renderTargetBlur);
      gl.render(blurPlane, shadowCameraRef.current!);

      blurPlane.material = verticalBlurMaterial;
      verticalBlurMaterial.uniforms.tDiffuse.value = renderTargetBlur.texture;
      verticalBlurMaterial.uniforms.v.value = amount / 256;
      gl.setRenderTarget(renderTarget);
      gl.render(blurPlane, shadowCameraRef.current!);
      blurPlane.visible = false;
    };

    blurPass(blur);
    blurPass(blur * 0.4);

    gl.setRenderTarget(null);
    groupRef.current.visible = true;
    scene.overrideMaterial = initialOverrideMaterial;
    scene.background = initialBackground;
  });

  return (
    <group ref={groupRef} position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={planeGeometry} scale={[1, -1, 1]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshBasicMaterial transparent map={renderTarget.texture} opacity={opacity} depthWrite={false} />
      </mesh>
      <orthographicCamera
        ref={shadowCameraRef}
        args={[-width / 2, width / 2, height / 2, -height / 2, near, far]}
      />
    </group>
  );
}
