"use client";

import { useState } from "react";
import type { CSSProperties } from "react";

/**
 * Avatar de l'étudiant : photo du dossier d'inscription, sinon initiales.
 * Même composant dans la barre du haut et dans « Mon profil ».
 */
export function Avatar({
  photoUrl,
  initials,
  name,
  size = 36,
  className = "",
  style,
}: {
  photoUrl?: string | null;
  initials: string;
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  const base = "shrink-0 overflow-hidden rounded-full";
  const dimension = { width: size, height: size };

  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        width={size}
        height={size}
        loading="eager"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${base} object-cover ${className}`}
        style={{ ...dimension, objectFit: "cover", ...style }}
      />
    );
  }

  return (
    <span
      className={`${base} flex items-center justify-center font-bold ${className}`}
      style={{ ...dimension, fontSize: Math.max(10, Math.round(size * 0.31)), lineHeight: 1, whiteSpace: "nowrap", ...style }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
