/**
 * Icône de dossier unique du module Support de cours.
 * Utilise le fichier fourni `public/icons/dossier.svg` tel quel, en 68 × 60 px,
 * proportions conservées. Décorative : texte alternatif vide, le nom reste en texte.
 */
export function IconeDossier({ className = "" }: { className?: string }) {
  return (
    <img
      src="/icons/dossier.svg"
      alt=""
      width={68}
      height={60}
      aria-hidden="true"
      draggable={false}
      className={`block h-[60px] w-[68px] shrink-0 object-contain ${className}`}
    />
  );
}
