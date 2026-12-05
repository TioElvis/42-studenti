import type { Metadata } from "next";

import { MenuView } from "@/components/chrome/menu-view";

export const metadata: Metadata = {
  robots: { index: false },
};

/** Menu — the sections that don't fit on the compact bottom bar. */
export default function MenuPage() {
  return <MenuView />;
}
