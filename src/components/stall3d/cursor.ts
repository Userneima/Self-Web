"use client";

import { useEffect, useMemo, useRef } from "react";

// One shared pointer cursor for every clickable 3D part. Each part counts its own
// hovers; the cursor is a hand while any count is above zero. Counting (rather than
// each part writing document.body.style.cursor) stops neighbours overwriting each
// other, and the unmount/blur resets stop a hand cursor sticking after a part
// disappears mid-hover (e.g. the menu board on resize) or the window loses focus.
const counts = new Map<symbol, number>();

function apply() {
  let any = false;
  counts.forEach((n) => {
    if (n > 0) any = true;
  });
  document.body.style.cursor = any ? "pointer" : "";
}

/** Clear all hover counts (e.g., when opening a modal over the 3D stage). */
export function resetHoverCursor() {
  counts.clear();
  apply();
}

export function useHoverCursor() {
  const id = useRef<symbol>(Symbol("hover"));
  useEffect(() => {
    const key = id.current;
    const onBlur = () => {
      counts.clear();
      apply();
    };
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("blur", onBlur);
      counts.delete(key);
      apply();
    };
  }, []);
  return useMemo(
    () => ({
      over() {
        counts.set(id.current, (counts.get(id.current) ?? 0) + 1);
        apply();
      },
      out() {
        counts.set(id.current, Math.max(0, (counts.get(id.current) ?? 0) - 1));
        apply();
      },
    }),
    [],
  );
}
