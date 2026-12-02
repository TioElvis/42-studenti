import type { Metadata } from "next";

import { Hero } from "@/components/chrome/hero";
import { Feed } from "@/components/bacheca/feed";

/**
 * A shared post link (/?post=<id>) gets its own preview text. Posts are
 * login-only, so nothing about the post itself is exposed: just a generic card.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ post?: string | string[] }>;
}): Promise<Metadata> {
  const { post } = await searchParams;
  const id = typeof post === "string" && /^\d+$/.test(post) ? post : null;
  if (!id) return { alternates: { canonical: "/" } };

  const title = "Un messaggio su 42 Studenti";
  const description =
    "Qualcuno ha condiviso un messaggio dalla Bacheca de 42 Roma. Accedi co' 42 e dai 'n'occhiata.";
  const url = `/?post=${id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
    twitter: { title, description },
  };
}

/** La Bacheca — the protected student feed (Step 1, core MVP). */
export default function BachecaPage() {
  return (
    <>
      <Hero />
      <Feed />
    </>
  );
}
