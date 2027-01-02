import type { NextConfig } from "next";
import { WEBCONTAINER_COEP } from "./features/webContainers/coep";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Profile pictures. A wildcard here would let anyone use our server to fetch any image.
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  async headers(){
    return [
      {
        // Apply to all routes
        source: '/:path*',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: WEBCONTAINER_COEP,
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ]
      }
    ]
  },
  /* config options here */
  reactCompiler: true,
  experimental: {
    // A save or GitHub import posts the whole file tree, and the 1 MB default
    // rejects larger repos. Vercel caps request bodies at 4.5 MB regardless.
    serverActions: { bodySizeLimit: "4mb" },
  },
  // These routes read their directories with a runtime-built fs path, not a
  // static import, so Vercel's file tracer can't see them and would otherwise
  // ship the functions without the files.
  outputFileTracingIncludes: {
    "/api/template/[id]": ["./Aerocode-starters/**/*"],
    // Server actions run in the function of whatever page they are called from.
    "/*": ["./challenges/**/*", "./practice/**/*"],
  },
};

export default nextConfig;
