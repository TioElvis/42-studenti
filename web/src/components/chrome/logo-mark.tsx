import { cn } from "@/lib/utils";

// 16x16 pixel grid: the Colosseum in a terminal window.
const PATH =
  "M0 0h16v1h-16zM0 1h1v1h-1zM2 1h1v1h-1zM4 1h1v1h-1zM6 1h10v1h-10zM0 2h16v1h-16zM0 3h1v1h-1zM15 3h1v1h-1zM0 4h1v1h-1zM3 4h6v1h-6zM15 4h1v1h-1zM0 5h1v1h-1zM3 5h1v1h-1zM5 5h2v1h-2zM8 5h2v1h-2zM15 5h1v1h-1zM0 6h1v1h-1zM3 6h1v1h-1zM5 6h2v1h-2zM8 6h3v1h-3zM15 6h1v1h-1zM0 7h1v1h-1zM3 7h10v1h-10zM15 7h1v1h-1zM0 8h1v1h-1zM3 8h1v1h-1zM6 8h2v1h-2zM10 8h3v1h-3zM15 8h1v1h-1zM0 9h1v1h-1zM3 9h1v1h-1zM6 9h2v1h-2zM10 9h3v1h-3zM15 9h1v1h-1zM0 10h1v1h-1zM3 10h10v1h-10zM15 10h1v1h-1zM0 11h1v1h-1zM3 11h1v1h-1zM6 11h2v1h-2zM10 11h3v1h-3zM15 11h1v1h-1zM0 12h1v1h-1zM3 12h1v1h-1zM6 12h2v1h-2zM10 12h3v1h-3zM15 12h1v1h-1zM0 13h1v1h-1zM3 13h1v1h-1zM6 13h2v1h-2zM10 13h3v1h-3zM15 13h1v1h-1zM0 14h1v1h-1zM15 14h1v1h-1zM0 15h16v1h-16z";

/** The portal's mark, in the current text colour. Sizes that are multiples of 16
 * keep the pixels sharp. Decorative: the name is always written next to it or
 * said by the surrounding link. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="currentColor"
      shapeRendering="crispEdges"
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <path d={PATH} />
    </svg>
  );
}
