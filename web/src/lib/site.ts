/** Public address of the frontend, used to build absolute SEO URLs. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? "https://42studenti.it" : "http://localhost:3000");
