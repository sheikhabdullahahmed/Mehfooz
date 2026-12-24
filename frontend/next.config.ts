import type { NextConfig } from "next";

// Backend ka address. VERCEL khud Vercel set karta hai, hamari koi env file nahi.
// Railway ka domain badle to sirf yahan badlein.
const BACKEND_URL = process.env.VERCEL
  ? "https://backend-production-4161c83a.up.railway.app"
  : "http://localhost:4000";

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
