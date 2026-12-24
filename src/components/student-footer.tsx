/**
 * Pied de page conventionnel de l'espace étudiant, comme l'emploi du temps
 * et le détail d'un support de cours : bande grise pleine largeur, texte
 * centré « U-Connect · Espace étudiant ».
 */
export function StudentFooter({ text }: { text: string }) {
  return (
    <footer className="page-foot mt-auto border-t border-[#d6dde6] bg-[#eef2f7] px-4 py-2 text-center text-[12px] leading-normal text-[#64748b]">
      <p>{text}</p>
    </footer>
  );
}
