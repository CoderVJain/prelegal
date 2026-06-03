import type { NextConfig } from "next";

/**
 * Static export so FastAPI can serve the built site from frontend/out on a
 * single port. Trailing slashes keep static routing predictable under a plain
 * file server.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
