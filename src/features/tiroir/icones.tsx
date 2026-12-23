import type { ReactNode } from "react";

/**
 * Icônes du tiroir : collection unique, grille 24 px, trait 1,8,
 * stroke="currentColor", fill="none", extrémités arrondies, 22 px.
 * Tracés repris mot pour mot de la maquette du tiroir corrigé.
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

export function IconeTableauDeBord(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12l4-4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <path d="M12 5.5v1M5.5 12h1M17.5 12h1" />
    </Svg>
  );
}

export function IconeEmploiDuTemps(p: IconeProps) {
  return (
    <Svg {...p}>
      <rect x="3" y="5" width="15" height="14" rx="2" />
      <path d="M3 10h15M8 3v4M13 3v4" />
      <circle cx="17.5" cy="17.5" r="4.5" fill="var(--brand)" />
      <path d="M17.5 15.2v2.4l1.4 1" />
    </Svg>
  );
}

export function IconeNotes(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M2 9l10-5 10 5-10 5z" />
      <path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5" />
      <path d="M22 9v5" />
    </Svg>
  );
}

export function IconeAbsences(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="10.5" cy="10.5" r="7.5" />
      <path d="M10.5 6.5v4l2.5 1.5" />
      <path d="M18 12.8l4.6 8h-9.2z" fill="var(--brand)" />
      <path d="M18 15.8v2.4M18 19.8v.01" />
    </Svg>
  );
}

export function IconeDocuments(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M6 3h8l5 5v13H6z" />
      <path d="M14 3v5h5" />
    </Svg>
  );
}

export function IconeHistorique(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3.5 4.5v4h4" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  );
}

export function IconeChoixFiliere(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="6" cy="5" r="2" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="7" r="2" />
      <path d="M6 7v10" />
      <path d="M18 9c0 5-11 3-11.6 8.2" />
    </Svg>
  );
}

export function IconeSanctions(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <path d="M12 8v5M12 16v.01" />
    </Svg>
  );
}

export function IconeAnnonces(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M4 10v4h3l9 4.5V5.5L7 10z" />
      <path d="M19 9.5a4 4 0 0 1 0 5" />
      <path d="M8 14.5l1 4.5h2.5l-1-4" />
    </Svg>
  );
}

export function IconeSupportDeCours(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M3 9h18" />
    </Svg>
  );
}

export function IconeProfil(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="10" r="3" />
      <path d="M6.2 18.5c1.2-2.2 3.2-3.2 5.8-3.2s4.6 1 5.8 3.2" />
    </Svg>
  );
}

export function IconeEnseignements(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M12 6.5C10.5 5.2 8.4 4.5 4 4.5v13c4.4 0 6.5.7 8 2 1.5-1.3 3.6-2 8-2v-13c-4.4 0-6.5.7-8 2z" />
      <path d="M12 6.5v13" />
    </Svg>
  );
}

export function IconeEncadres(p: IconeProps) {
  return (
    <Svg {...p}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M2.8 19c.7-3.1 3-4.8 6.2-4.8s5.5 1.7 6.2 4.8" />
      <path d="M15.2 5.2a3 3 0 0 1 0 5.8M17.6 14.6c1.9.5 3.2 1.9 3.7 4.4" />
    </Svg>
  );
}

export function IconeMessagerie(p: IconeProps) {
  return (
    <Svg {...p}>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3.5 7l8.5 6 8.5-6" />
    </Svg>
  );
}

export function IconeSurveillance(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M12 3.5l7 2.8v5.2c0 4.3-2.9 7.4-7 8.9-4.1-1.5-7-4.6-7-8.9V6.3z" />
      <path d="M8.8 12l2.2 2.2 4.2-4.4" />
    </Svg>
  );
}

export function IconeDeconnexion(p: IconeProps) {
  return (
    <Svg {...p}>
      <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" />
      <path d="M15 8l4 4-4 4M19 12H9" />
    </Svg>
  );
}
