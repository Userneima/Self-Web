import { assetPath } from "@/lib/asset";
import Stall3D from "@/components/stall3d/Stall3D";

export default function Home() {
  return (
    <>
      <link rel="preload" as="fetch" href={assetPath("/models/octopus-chef.glb")} crossOrigin="anonymous" />
      <link rel="preload" as="fetch" href={assetPath("/models/takoyaki-balls.glb")} crossOrigin="anonymous" />
      <Stall3D />
    </>
  );
}
