import type { NextConfig } from "next";
import { networkInterfaces, type NetworkInterfaceInfo } from "node:os";

const previewHost = process.env.PREVIEW_HOSTNAME ? [process.env.PREVIEW_HOSTNAME] : [];
const devPort = process.env.PORT ?? "3000";
const lanHosts = Object.values(networkInterfaces())
  .flat()
  .filter((info): info is NetworkInterfaceInfo => Boolean(info && info.family === "IPv4" && !info.internal))
  .map((info) => info.address);

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ["*.freebuff.site", "*.agent37.app", ...previewHost, ...lanHosts],
  experimental: {
    authInterrupts: true,
    serverActions: {
      allowedOrigins: [
        "*.freebuff.site",
        "*.agent37.app",
        "localhost:3000",
        "127.0.0.1:3000",
        ...previewHost,
        ...lanHosts.map((host) => `${host}:${devPort}`),
      ],
    },
  },
};

export default nextConfig;
