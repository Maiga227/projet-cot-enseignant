"use client";

type Props = {
  nom: string;
  premier: boolean;
  dernier: boolean;
  bloque: boolean;
  onDeplacer: (sens: -1 | 1) => void;
};

export function ChevronsOrdre({ nom, premier, dernier, bloque, onDeplacer }: Props) {
  const base =
    "flex h-[30px] w-[48px] items-center justify-center rounded text-[#44546a] disabled:text-[#c3cad4]";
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
        <svg width="16" height="10" viewBox="0 0 16 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 8 L8 2 L14 8" />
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
        <svg width="16" height="10" viewBox="0 0 16 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 2 L8 8 L14 2" />
        </svg>
      </button>
    </div>
  );
}