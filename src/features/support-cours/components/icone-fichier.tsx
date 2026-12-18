import { typeFichier } from "../domain/rules";

/** Icône du type de fichier : contour neutre + étiquette de l'extension. */
export function IconeFichier({ nom, size = 44 }: { nom: string; size?: number }) {
  const type = typeFichier(nom);
  const label = type.label;
  const fontSize = label.length >= 6 ? 6.1 : label.length >= 5 ? 7.2 : label.length >= 4 ? 8.2 : 9.4;
  const largeurPastille = label.length >= 6 ? 30 : label.length >= 5 ? 28 : 26;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label={`Fichier ${label}`}
      className="shrink-0"
    >
      <path
        d="M10 4h19l10 10v27a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z"
        fill="#fff"
        stroke={type.color}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M29 4v8a2 2 0 0 0 2 2h8" fill="none" stroke={type.color} strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="9" y="25" width={largeurPastille} height="13" rx="2.5" fill={type.color} />
      <text
        x="24"
        y="34.3"
        textAnchor="middle"
        fill="#fff"
        fontSize={fontSize}
        fontWeight="700"
        fontFamily="Segoe UI, Arial, sans-serif"
        letterSpacing="0.2"
      >
        {label}
      </text>
    </svg>
  );
}
