import type { NextConfig } from "next";

const previewHost = process.env.PREVIEW_HOSTNAME ? [process.env.PREVIEW_HOSTNAME] : [];

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ["*.freebuff.site", "*.agent37.app", ...previewHost],
  experimental: {
    authInterrupts: true,
    serverActions: {
      allowedOrigins: [
        "*.freebuff.site",
        "*.agent37.app",
        "localhost:3000",
        "127.0.0.1:3000",
        ...previewHost,
      ],
    },
  },
};

export default nextConfig;
