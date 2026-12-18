type Ton = "jaune" | "vert";

const TONS: Record<Ton, { fond: string; texte: string }> = {
  jaune: { fond: "#FEF6DC", texte: "#7A4A00" },
  vert: { fond: "#E8F5EC", texte: "#14532D" },
};

/** Bande pleine largeur, sans arrondi : icône + texte, jamais la couleur seule. */
export function BandeEtat({ ton, children }: { ton: Ton; children: React.ReactNode }) {
  const c = TONS[ton];
  return (
    <div
      role="status"
      className="cf-bande flex items-start justify-center gap-2 px-4 py-2 text-center text-[0.8125rem] leading-snug"
      style={{ backgroundColor: c.fond, color: c.texte }}
    >
      {ton === "jaune" ? (
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="mt-px shrink-0">
          <path d="M10 2.8 18 16.5H2z" strokeLinejoin="round" />
          <path d="M10 8v3.4M10 14.2h.01" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px shrink-0">
          <path d="M4 10.5 L8 14.5 L16 5.5" />
        </svg>
      )}
      <p>{children}</p>
    </div>
  );
}
