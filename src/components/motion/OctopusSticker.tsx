"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import StickerPeel from "./StickerPeel";

/**
 * Circular seal medallion holding the octopus mark on /resume.
 * Uses StickerPeel (WebGL2 matte peelable sticker) when WebGL2 and motion
 * are allowed, and always falls back to a crisp static image for SSR, print,
 * reduced-motion, or software-only environments.
 */
export default function OctopusSticker({ alt = "" }: { alt?: string }) {
  const reduce = Boolean(useReducedMotion());
  const [webglOk, setWebglOk] = useState(false);
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const logoSrc = `${basePath}/images/logo.png`;

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
      setWebglOk(Boolean(gl));
    } catch {
      setWebglOk(false);
    }
  }, []);

  const showInteractive = webglOk && !reduce;

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-visible rounded-full border border-[#dfcca9] bg-[#fffaf1] shadow-[inset_0_1px_3px_rgba(90,60,20,0.1)]">
      {showInteractive && (
        <StickerPeel
          imageSrc={logoSrc}
          width={50}
          finish="matte"
          backColor="#f4ebdc"
          rotate={-4}
          peelDirection={-35}
          peelBackHoverPct={34}
          peelBackActivePct={55}
          curlRadius={7}
          lightingIntensity={0.08}
          shadowIntensity={0.32}
          draggable={false}
          intro={false}
          initialPosition="center"
          className="print-hide"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoSrc}
        alt={alt}
        width={46}
        height={46}
        className={
          showInteractive
            ? "hidden h-[46px] w-[46px] object-contain print:block"
            : "h-[46px] w-[46px] object-contain"
        }
      />
    </div>
  );
}
