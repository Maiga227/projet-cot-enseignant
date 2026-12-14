import type { MetadataRoute } from "next";
import { getBrand } from "@/lib/brand";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const brand = await getBrand();
  return {
    name: `${brand.appName} — ${brand.schoolName}`,
    short_name: brand.appName,
    start_url: "/tableau-de-bord",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1b4b82",
    icons: [],
  };
}
