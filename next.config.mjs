/** @type {import('next').NextConfig} */

// PREVIEW_EXPORT=1 writes a plain static copy to out/. Vercel does not need it.
const isExport = process.env.PREVIEW_EXPORT === "1";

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
