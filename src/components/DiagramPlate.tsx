import type { ReactNode } from "react";

/** Shared editorial diagram container with a single hairline border. */
export function WoodblockPlate({
  id,
  title,
  className = "mt-6",
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <figure
      aria-labelledby={id}
      className={`rounded-xl border border-[#e4d8c4] bg-[#f4ebdc] p-4 sm:p-6 ${className}`}
    >
      <figcaption
        id={id}
        className="scroll-mt-20 font-serif-zh text-[19px] font-semibold leading-snug text-[#2b2218] sm:text-[21px]"
      >
        {title}
      </figcaption>
      <div className="mt-5">{children}</div>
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
      <span className="relative bg-[#f4ebdc] px-1.5 text-[12px] leading-snug text-[#6d4d2d] sm:px-2 sm:text-[12px]">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute bottom-0 left-1/2 size-[5px] -translate-x-[2px] -translate-y-px rotate-45 border-b border-r border-[#9e784c]"
      />
    </div>
  );
}
