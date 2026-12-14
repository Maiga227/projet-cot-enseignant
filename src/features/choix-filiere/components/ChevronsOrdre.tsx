"use client";

type Props = {
  nom: string;
  premier: boolean;
  dernier: boolean;
  bloque: boolean;
  onDeplacer: (sens: -1 | 1) => void;
};

/** Deux chevrons superposés : ni bouton visible, ni cadre, ni fond. */
export function ChevronsOrdre({ nom, premier, dernier, bloque, onDeplacer }: Props) {
  const base =
    "flex h-[30px] w-[48px] cursor-pointer items-center justify-center text-[#374151] disabled:cursor-default disabled:text-[#C9D1DB] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1B4F8F]";
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        className={base}
        data-sens={-1}
        disabled={bloque || premier}
        aria-label={`Monter ${nom}`}
        onClick={() => onDeplacer(-1)}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5 L10 7.5 L15 12.5" />
        </svg>
      </button>
      <button
        type="button"
        className={base}
        data-sens={1}
        disabled={bloque || dernier}
        aria-label={`Descendre ${nom}`}
        onClick={() => onDeplacer(1)}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 7.5 L10 12.5 L15 7.5" />
        </svg>
      </button>
    </div>
  );
}
