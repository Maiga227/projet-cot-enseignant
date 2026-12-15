/** Étudiant non concerné : message seul, sans date, sans tableau, sans bouton. */
export function NonConcerne() {
  return (
    <div className="cf-empty flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9.2" />
        <path d="M12 11v5.4M12 7.6h.01" />
      </svg>
      <h1 className="mt-4 text-[22px] font-bold leading-snug text-[#111827]">Procédure non applicable</h1>
      <p className="mt-2 text-[15px] leading-snug text-[#374151]">
        La procédure de choix de filière ne concerne pas votre niveau.
      </p>
      <p className="mt-3 text-[0.8125rem] text-[#5F6B7A]">En cas de doute, contactez la scolarité.</p>
    </div>
  );
}
