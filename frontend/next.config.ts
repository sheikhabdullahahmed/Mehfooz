import type { NextConfig } from "next";

// Backend ka address: local aur online dono mein Railway wala (deployed) backend.
// Railway ka domain badle to sirf yahan badlein.
const BACKEND_URL = "https://backend-production-4161c83a.up.railway.app";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Backend ek hi domain par milta hai, is liye login cookie bina CORS ke chalti hai.
  rewrites: async () => [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }],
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
