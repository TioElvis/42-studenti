import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PostView } from "@/components/bacheca/post-view";
import { OG_IMAGES, SITE_URL } from "@/lib/site";

/** Post ids are UUIDs: anything else is a dead link, no need to ask the API. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A shared post link gets its own preview text. Posts are login-only, so nothing
 * about the post itself is exposed: just a generic card.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!UUID_RE.test(id)) return {};

  const title = "Un messaggio su 42 Studenti (non ufficiale)";
  const description =
    "Qualcuno ha condiviso un messaggio dalla Bacheca de 42 Roma. Accedi co' 42 e dai 'n'occhiata. Web app non ufficiale.";
  const url = `${SITE_URL}/post/${id}`;
  return {
    title,
    description,
    robots: { index: false },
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

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  return <PostView key={id} postId={id} />;
}
