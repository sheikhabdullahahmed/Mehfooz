import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Backend ek hi domain par milta hai, is liye login cookie bina CORS ke chalti hai.
  // Production mein reverse proxy (Caddy) /api ko seedha backend par bhejta hai.
  rewrites: async () => [{ source: "/api/:path*", destination: "http://localhost:4000/api/:path*" }],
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
