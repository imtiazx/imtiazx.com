/** @type {import('next').NextConfig} */

// PREVIEW_EXPORT=1 writes a plain static copy to out/. Vercel does not need it.
const isExport = process.env.PREVIEW_EXPORT === "1";

// Where Mizan really lives. MIZAN_ORIGIN is only for trying it out on your own computer.
const mizan = process.env.MIZAN_ORIGIN ?? "https://mizan.imtiazx.com";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true, agentRules: false, experimental: { agentUpgrade: false },
  ...(isExport
    ? { output: "export", trailingSlash: true }
    : {
        // Old v1 addresses, including the ones printed on past resumes.
        async redirects() {
          return [
            { source: "/home", destination: "/", permanent: true },
            { source: "/signal", destination: "/", permanent: false },
            { source: "/stack", destination: "/resume", permanent: true },
            { source: "/about", destination: "/resume", permanent: true },
          ];
        },
        // Mizan is its own project (github.com/imtiazx/mizan), on Cloudflare. Visitors only ever see /lab/mizan.
        async rewrites() {
          return {
            beforeFiles: [
              { source: "/lab/mizan", destination: `${mizan}/lab/mizan/` },
              { source: "/lab/mizan/:path+", destination: `${mizan}/lab/mizan/:path+` },
            ],
          };
        },
        async headers() {
          return [
            { source: "/(.*)", headers: securityHeaders },
            {
              source: "/(fonts|models)/(.*)",
              headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
          ];
        },
      }),
};

export default nextConfig;
