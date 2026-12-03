
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    devIndicators: false,

  serverExternalPackages: [
    "@prisma/orm-mongo",
    "mongodb-connection-string-url",
  ],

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
