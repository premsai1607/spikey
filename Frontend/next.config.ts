import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

// Razorpay's payment window: its script, its frame, and what they load. Its documentation has no list of exact hosts.
const razorpay = "https://*.razorpay.com";

// Next.js puts small scripts and styles inside the page, so 'unsafe-inline' has to stay. Everything else is limited to this site.
const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${razorpay}`,
  `frame-src ${razorpay}`,
  `connect-src 'self' ${razorpay}${dev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  `form-action 'self' ${razorpay}`,
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://api.razorpay.com\" \"https://checkout.razorpay.com\")" },
  // Browsers ignore this one over plain http.
  ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Hides the round "N" button that Next.js shows in development.
  devIndicators: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  cacheComponents: true,
  partialPrefetching: true,
  // Every app page needs per-user data, so do not warn in development that each one must wait for a fetch.
  experimental: { instantInsights: { validationLevel: "manual-warning" } },
  // The browser calls /api on this site, so the login cookie stays same-origin and no CORS is needed.
  rewrites: async () => [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/:path*` }],
  turbopack: {
    // The folder above has its own package-lock.json, which Next.js would otherwise take for the project root.
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
