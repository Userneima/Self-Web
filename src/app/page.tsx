import { stallModels } from "@/components/stall3d/models";
import Stall3D from "@/components/stall3d/Stall3D";

export default function Home() {
  return (
    <>
      {Object.values(stallModels).map((url) => (
        <link key={url} rel="preload" as="fetch" href={url} crossOrigin="anonymous" />
      ))}
      <Stall3D />
    </>
  );
}
