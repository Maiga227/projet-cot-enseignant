import type { ReactNode } from "react";

/**
 * Icônes du tiroir : grille 24 px, trait 1,8, blanc (currentColor),
 * extrémités arrondies, une seule série cohérente.
 */
type IconeProps = { size?: number };

function Svg({ size = 22, children }: IconeProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

/** Compteur / jauge : demi-cercle et aiguille. */
export function IconeTableauDeBord(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M3.5 17a8.5 8.5 0 0 1 17 0" />
      <path d="M12 17 16.2 12.4" />
      <path d="M3 20h18" />
    </Svg>
  );
}

/** Calendrier avec petite horloge. */
export function IconeEmploiDuTemps(p: IconeProps) {
  return (
    <Svg {...p}>
      <rect x="3" y="4.8" width="12.6" height="13.2" rx="2" />
      <path d="M3 9h12.6M6.8 2.8v3.4M12 2.8v3.4" />
      <circle cx="17.2" cy="16.6" r="4.2" />
      <path d="M17.2 14.8v1.9h1.5" />
    </Svg>
  );
}

/** Toque de diplômé. */
export function IconeNotes(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M2.4 9.1 12 4.9l9.6 4.2-9.6 4.2L2.4 9.1Z" />
      <path d="M6.2 11v4.2c0 1.8 2.6 3.1 5.8 3.1s5.8-1.3 5.8-3.1V11" />
      <path d="M21.6 9.1v4.7" />
    </Svg>
  );
}

/** Cercle avec horloge et triangle d'alerte. */
export function IconeAbsences(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="10.4" cy="10.4" r="7" />
      <path d="M10.4 6.7v3.7l2.5 1.5" />
      <path d="M17.6 14.4 21.4 21h-7.6l3.8-6.6Z" />
      <path d="M17.6 17.3v1.5M17.6 20.2h.01" />
    </Svg>
  );
}

/** Feuille avec coin plié. */
export function IconeDocuments(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M6 3.4h7.6L19 8.8v11.8H6V3.4Z" />
      <path d="M13.4 3.6v5.4H19" />
      <path d="M9 13.2h6M9 16.6h6" />
    </Svg>
  );
}

/** Horloge avec flèche circulaire anti-horaire. */
export function IconeHistorique(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M12 4.2a7.8 7.8 0 1 0 7.2 4.8" />
      <path d="M19.4 3.6v5.2h-5.2" />
      <path d="M12 8.2v3.9l2.7 1.6" />
    </Svg>
  );
}

/** Embranchement : nœuds reliés par une courbe. */
export function IconeChoixFiliere(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="6" cy="5.2" r="2.2" />
      <circle cx="6" cy="18.8" r="2.2" />
      <circle cx="18" cy="12" r="2.2" />
      <path d="M6 7.4v9.2" />
      <path d="M8.2 5.2h3.4a4 4 0 0 1 4 4v.8" />
      <path d="M8.2 18.8h3.4a4 4 0 0 0 4-4v-.8" />
    </Svg>
  );
}

/** Bouclier avec point d'exclamation. */
export function IconeSanctions(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M12 3 5.2 5.5v6c0 4.2 2.9 7.7 6.8 9.2 3.9-1.5 6.8-5 6.8-9.2v-6L12 3Z" />
      <path d="M12 8.6v4.5M12 16.2h.01" />
    </Svg>
  );
}

/** Mégaphone. */
export function IconeAnnonces(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M4 10.1v3.8a1.7 1.7 0 0 0 1.7 1.7h2.2l7.7 3.7V4.7L8 8.4H5.7A1.7 1.7 0 0 0 4 10.1Z" />
      <path d="M18.6 9a4.2 4.2 0 0 1 0 6" />
      <path d="M8 15.6v2.5a1.6 1.6 0 0 0 3.2 0v-1.4" />
    </Svg>
  );
}

/** Silhouette de personne dans un cercle. */
export function IconeProfil(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9.2" />
      <circle cx="12" cy="9.8" r="2.9" />
      <path d="M6.7 19a5.7 5.7 0 0 1 10.6 0" />
    </Svg>
  );
}

/** Flèche sortant d'un cadre. */
export function IconeDeconnexion(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M10 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H10" />
      <path d="M14.8 8.2 18.6 12l-3.8 3.8" />
      <path d="M18.6 12h-8.4" />
    </Svg>
  );
}
