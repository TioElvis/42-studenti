import type { Metadata } from "next";

import { Hero } from "@/components/chrome/hero";
import { Feed } from "@/components/bacheca/feed";
import { OG_IMAGES, SITE_URL } from "@/lib/site";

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
  const url = `${SITE_URL}/?post=${id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "it_IT",
      siteName: "42 Studenti",
      title,
      description,
      url,
      images: OG_IMAGES,
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGES[0]!.url] },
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
