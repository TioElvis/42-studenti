/** Public address of the frontend, used to build absolute SEO URLs. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? "https://www.42studenti.it" : "http://localhost:3000");

/** Link-preview cards (WhatsApp, LinkedIn, X). Wide card first, square second.
 * Next replaces (never merges) `openGraph`/`twitter` per route, so every route
 * that sets them must reuse these. */
export const OG_IMAGES = [
  { url: "/og.jpg", width: 1200, height: 630, alt: "42 Studenti — il portale degli studenti di 42 Roma (non ufficiale)" },
  { url: "/og-square.jpg", width: 800, height: 800, alt: "42 Studenti (non ufficiale)" },
];
