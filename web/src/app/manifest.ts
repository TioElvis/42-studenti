import type { MetadataRoute } from "next";

/** Web app manifest: lets students install the portal on their device. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "42 Studenti",
    short_name: "42 Studenti",
    description:
      "Il portale degli studenti di 42 Roma. Questa non è la web app ufficiale della rete 42: è solo una web app per la community di 42 Roma.",
    lang: "it",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f2e9",
    theme_color: "#0b0d0e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
