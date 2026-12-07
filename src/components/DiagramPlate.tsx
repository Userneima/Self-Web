import type { ReactNode } from "react";

/** Shared woodblock-plate container for all editorial diagrams (Scheme A). */
export function WoodblockPlate({
  id,
  title,
  figLabel = "FIG.01",
  className = "mt-6",
  children,
}: {
  id: string;
  title: string;
  figLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure
      aria-labelledby={id}
      className={`relative rounded-[14px] border border-[#dfd0b6] bg-[#f4ebdc] p-4 sm:p-6 ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[5px] rounded-[10px] border border-[#d6c2a0]/45"
      />
      <div className="relative z-10">
        <div className="flex items-baseline justify-between gap-3">
          <figcaption
            id={id}
            className="scroll-mt-20 font-serif-zh text-[19px] font-semibold leading-snug text-[#2b2218] sm:text-[21px]"
          >
            {title}
          </figcaption>
          <span
            aria-hidden
            className="font-mono-ui shrink-0 rounded-[3px] border border-[#c13b2a]/45 px-1.5 py-0.5 text-[10.5px] text-[#c13b2a]"
          >
            {figLabel}
          </span>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </figure>
  );
}

/** Vertical warm-ink connector line with centered label and arrowhead. */
export function DiagramConnector({
  children,
  fillHeight = false,
}: {
  children: ReactNode;
  fillHeight?: boolean;
}) {
  return (
    <div
      className={`relative grid min-h-12 place-content-center px-1 py-2.5 text-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-[#9e784c] ${
        fillHeight ? "h-full" : ""
      }`}
    >
      <span className="relative bg-[#f4ebdc] px-1.5 text-[11px] leading-snug text-[#6d4d2d] sm:px-2 sm:text-[12px]">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute bottom-0 left-1/2 size-[5px] -translate-x-[2px] -translate-y-px rotate-45 border-b border-r border-[#9e784c]"
      />
    </div>
  );
}
