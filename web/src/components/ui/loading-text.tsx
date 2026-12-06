import * as React from "react";

/** In-progress text that ends in a blinking terminal cursor (`_`).
 * The cursor is a CSS pseudo-element (not part of the text) and stops blinking
 * when the user prefers reduced motion (see `.blink-cursor` in globals.css). */
export function LoadingText({ children }: { children: React.ReactNode }) {
  return <span className="blink-cursor">{children}</span>;
}
