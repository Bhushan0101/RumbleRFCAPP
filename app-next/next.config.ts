import type { NextConfig } from "next";

// Security headers applied to every response. Tuned for the current app:
// everything is served from our own origin plus the Render/Cloudflare edge,
// except Google Tag Manager + Analytics, which load only after cookie consent
// (lib/analytics.ts). Any other third party needs its CSP sources added here.
const SECURITY_HEADERS = [
  // Force HTTPS for the next 2 years. Only safe once HTTPS is working; our
  // production domain already enforces it at the Render edge.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Prevent MIME-type sniffing attacks on user uploads.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Cut referer leak when users click external links — send only the origin.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Lock down powerful browser APIs we don't use.
  {
    key: "Permissions-Policy",
    value: [
      "accelerometer=()",
      "camera=()",
      "geolocation=()",
      "gyroscope=()",
      "magnetometer=()",
      "microphone=()",
      "payment=()",
      "usb=()",
    ].join(", "),
  },
  // Combined CSP. frame-ancestors replaces X-Frame-Options (modern browsers).
  // Notes on each source:
  //   script-src — Next.js SSR hydration + Turbopack HMR require inline +
  //     eval during dev; in production React also inlines small boot scripts.
  //   style-src — Tailwind emits a few inline styles and some components
  //     (passport card) set inline style attributes.
  //   img-src — own origin + data: for QR codes + blob: for export previews.
  //   connect-src — server actions + Next data fetches only talk to us.
  //   Google hosts — Google's documented list for Analytics without ads.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data: https://www.googletagmanager.com https://*.google-analytics.com",
      "font-src 'self' data:",
      "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Cache Components (Next 16 experimental) is strict about runtime-only data
  // in prerendered pages. Our app is auth-gated and reads from the DB on
  // every request; opt out for a simpler SSR model that just works.
  cacheComponents: false,
  // Allow phone / LAN testing to use the dev server HMR websocket. Only used
  // in `next dev`; ignored in production builds.
  allowedDevOrigins: ["192.168.0.39"],
  // On Render / Cloudflare / Vercel behind a load balancer, the Origin header
  // of a server-action POST is the public URL but the proxy forwards it with
  // a different Host. Next.js 16 refuses the action unless we tell it the
  // forwarded host is allowed.
  experimental: {
    serverActions: {
      allowedOrigins: [
        "*.onrender.com",
        "*.workers.dev",
        "wucoireland.ie",
        "www.wucoireland.ie",
      ],
      // Uploads advertise a 10 MB max per file. Multipart encoding inflates
      // the wire body by ~33% plus form-field overhead, so the server limit
      // sits comfortably above that. Per-upload action still validates file
      // size and returns a readable error.
      bodySizeLimit: "20mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;
