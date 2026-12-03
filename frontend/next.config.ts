import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["elysia", "@elysiajs/eden"],
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
