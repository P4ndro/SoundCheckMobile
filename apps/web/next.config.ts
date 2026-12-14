import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The shared package ships TypeScript source.
  transpilePackages: ['@soundcheck/shared'],
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
