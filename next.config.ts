import type { NextConfig } from "next";
import { WEBCONTAINER_COEP } from "./features/webContainers/coep";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*',
        port: '',
        pathname: '/**',
      },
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
          }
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
    "/challenges": ["./challenges/**/*"],
    "/challenges/[slug]": ["./challenges/**/*"],
  },
};

export default nextConfig;
