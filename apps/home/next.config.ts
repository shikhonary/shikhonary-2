import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: [
    "@workspace/ui",
    "@workspace/auth",
    "@workspace/api",
    "@workspace/utils",
  ],
};

export default nextConfig;
