import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// The API (REST, WebSocket, embedded PDFs/images) is the only third party the
// app talks to; its origin comes from the same variable the client code uses.
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:9000").replace(/\/$/, "");
const API_WS_ORIGIN = API_ORIGIN.replace(/^http/, "ws");

const csp = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts; dev also needs eval for HMR.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob: ${API_ORIGIN} https://cdn.intra.42.fr https://*.cloudfront.net https://api.dicebear.com`,
  `connect-src 'self' ${API_ORIGIN} ${API_WS_ORIGIN}`,
  `frame-src ${API_ORIGIN}`, // inline PDFs from the content endpoint
  "worker-src 'self'", // push-notification service worker
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // 42 avatars are served from the Intra CDN.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.intra.42.fr" },
      { protocol: "https", hostname: "**.cloudfront.net" },
    ],
  },
  // Links shared before posts had their own page: /?post=<id>.
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "query", key: "post", value: "(?<id>\\d+)" }],
        destination: "/post/:id",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
