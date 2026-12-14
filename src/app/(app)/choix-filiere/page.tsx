import { requireStudent } from "@/lib/session";
import { etudiantCourant } from "@/features/choix-filiere/server/session";
import { campagneActive, dernierClassement } from "@/features/choix-filiere/server/repository";
import { construireEtat, estConcerne } from "@/features/choix-filiere/domain/rules";
import { FormulaireClassement } from "@/features/choix-filiere/components/FormulaireClassement";
import { NonConcerne } from "@/features/choix-filiere/components/NonConcerne";

export const dynamic = "force-dynamic";

export default async function PageChoixFiliere() {
  await requireStudent();
  const etudiant = await etudiantCourant();
  const campagne = await campagneActive();
  const classement =
    etudiant && campagne && estConcerne(etudiant, campagne)
      ? await dernierClassement(campagne.id, etudiant.id)
      : null;
  const etat = construireEtat(etudiant!, campagne, classement, new Date());
  return (
    <main className="px-4 pt-6 pb-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="mb-1 text-[1.375rem] font-bold text-[#10233f]">Choix de filière</h1>
          {etat.statut !== "non-concerne" && (
            <p className="max-w-[17rem] text-sm leading-snug text-[#4f5d73]">
              Classement des vœux par ordre de préférence
            </p>
          )}
        </div>
        {etat.statut !== "non-concerne" && (
          <span
            className={`rounded-full px-3 py-1.5 text-[0.8125rem] font-medium ${
              etat.statut === "ouvert" ? "bg-[#e5f3e8] text-[#17622f]" : "bg-[#eceef1] text-[#4b5563]"
            }`}
          >
            {etat.statut === "ouvert" ? "Ouvert" : "Inactif"}
          </span>
        )}
      </div>
      {etat.statut === "non-concerne" ? <NonConcerne /> : <FormulaireClassement etat={etat} />}
    </main>
  );
}