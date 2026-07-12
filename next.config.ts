import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Explicitly set Turbopack workspace root to the project directory.
  // Without this, Turbopack mis-infers the root as /app when next/package.json
  // can't be resolved from a subdirectory.
  turbopack: {
    root: process.cwd(),
  },

  // Transpile Three.js ecosystem packages for Next.js compatibility
  transpilePackages: [
    "three",
    "@react-three/fiber",
    "@react-three/drei",
    "@react-three/postprocessing",
  ],

  // Allow image optimisation for Supabase Storage and Unsplash URLs
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ksndpsxfrhmxshdofdkt.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;

