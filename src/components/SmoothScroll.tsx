"use client";

import { ReactLenis } from "lenis/react";
import { useReducedMotion } from "framer-motion";

// Inertial scrolling, off when the visitor asks for reduced motion.
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <ReactLenis root options={{ lerp: 0.08 }}>
      {children}
    </ReactLenis>
  );
}
