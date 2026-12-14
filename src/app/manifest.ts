import type { MetadataRoute } from "next";
import { getBrand } from "@/lib/brand";

// Couleur fixe de SchoolApp : jamais remplacée par la configuration externe.
const SCHOOLAPP_THEME_COLOR = "#1b4b82";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const brand = await getBrand();
  return {
    name: `${brand.appName} — ${brand.schoolName}`,
    short_name: brand.appName,
    start_url: "/tableau-de-bord",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: SCHOOLAPP_THEME_COLOR,
    icons: [],
  };
}
