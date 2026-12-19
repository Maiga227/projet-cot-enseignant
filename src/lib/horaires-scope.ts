import "server-only";
import { getBrand, SCHOOL_SIGLA } from "@/lib/brand";
import { structureEtudiant } from "@/lib/structure";

export type HoraireScope = {
  etablissement: string | null;
  faculte: string | null;
  departement: string | null;
  periode: string | null;
};

/**
 * Portée horaire de l'étudiant, déduite de son profil (programme, niveau)
 * et de la configuration de l'établissement. Rien n'est envoyé par le client.
 */
export async function studentScope(student: { program: string; level: string }): Promise<HoraireScope> {
  const brand = await getBrand();
  const structure = structureEtudiant(
    { program: student.program, level: student.level },
    brand.profilEtablissement,
    brand.extra?.structure as never,
  );
  return {
    etablissement: SCHOOL_SIGLA,
    faculte: structure.faculte.code || null,
    departement: structure.parcours.code || null,
    periode: null,
  };
}
