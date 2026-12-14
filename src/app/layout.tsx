import type { Metadata, Viewport } from "next";
import { getBrand } from "@/lib/brand";
import "./globals.css";

// Couleur fixe de SchoolApp : jamais remplacée par la configuration externe.
// La marque consommée couvre seulement les noms, le logo et les textes.
const SCHOOLAPP_THEME_COLOR = "#1b4b82";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrand();
  return {
    title: `${brand.appName} — ${brand.schoolName}`,
    description: `Portail académique de ${brand.schoolName} : notes, cours, emploi du temps et documents.`,
    manifest: "/manifest.webmanifest",
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: SCHOOLAPP_THEME_COLOR,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
