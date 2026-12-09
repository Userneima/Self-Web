"use client";

import type { ReactNode } from "react";
import { SoundToggle } from "@/lib/audio";
import { LangToggle } from "@/lib/lang";

/** Shared warm-paper editorial shell for /resume, /story, and /p/[slug]. */
export default function ReadingShell({
  nav,
  actions,
  children,
}: {
  nav: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#faf6ee] text-[#1c1814]">
      <header className="print-hide sticky top-0 z-30 border-b border-[#e4d8c4] bg-[#faf6ee]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[920px] items-center justify-between px-5 sm:px-6 md:px-10">
          {nav}
          <div className="flex items-center gap-3 sm:gap-3.5">
            {actions}
            <SoundToggle variant="light" />
            <LangToggle variant="light" />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
