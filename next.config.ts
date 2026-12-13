import type { NextConfig } from "next";

// Every page is per-user and reads the database, so pages render on request
// (Cache Components and partial prefetching are left off).
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
