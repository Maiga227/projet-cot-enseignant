"use client";

import { useBrand } from "./brand-provider";
import { Emblem } from "./emblem";

/**
 * Logo de la marque : celui fourni par le logiciel de gestion s'il existe,
 * sinon l'emblème de repli. Même usage dans la barre du haut, le tiroir
 * et l'écran de connexion.
 */
export function BrandLogo({ size = 28, className = "" }: { size?: number; className?: string }) {
  const brand = useBrand();
  const logo = brand.logo;

  if (!logo) {
    // Repli : l'emblème reste, mais son texte suit le nom de l'école fourni.
    const label = brand.schoolName.trim().split(/\s+/)[0]?.toUpperCase() || "";
    return <Emblem size={size} label={label} />;
  }

  if (logo.kind === "svg") {
    return (
      <span
        role="img"
        aria-label={logo.alt}
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
        style={{ width: size, height: size }}
        // SVG assaini dans validateBrand (scripts et gestionnaires retirés).
        dangerouslySetInnerHTML={{ __html: logo.svg }}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- logo externe fourni par le logiciel de gestion
    <img
      src={logo.url}
      alt={logo.alt}
      width={size}
      height={size}
      className={`shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
