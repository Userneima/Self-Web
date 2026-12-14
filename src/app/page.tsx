import NameIntro from "@/components/stall3d/NameIntro";
import { stallModels } from "@/components/stall3d/models";
import Stall3D from "@/components/stall3d/Stall3D";

export default function Home() {
  return (
    <>
      {Object.values(stallModels).map((url) => (
        <link key={url} rel="preload" as="fetch" href={url} crossOrigin="anonymous" />
      ))}
      <NameIntro />
      {/* A tap must work even before React hydrates on a slow connection. */}
      <script dangerouslySetInnerHTML={{ __html: `
        document.querySelector(".stall-intro")?.addEventListener("click", function () {
          document.documentElement.dataset.introSeen = "1";
        }, { once: true });
      ` }} />
      <Stall3D />
    </>
  );
}
