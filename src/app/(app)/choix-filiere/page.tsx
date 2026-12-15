import { requireStudent } from "@/lib/session";
import { etudiantCourant } from "@/features/choix-filiere/server/session";
import { campagneActive, dernierClassement } from "@/features/choix-filiere/server/repository";
import { construireEtat, estConcerne } from "@/features/choix-filiere/domain/rules";
import { EnTete } from "@/features/choix-filiere/components/EnTete";
import { FormulaireClassement } from "@/features/choix-filiere/components/FormulaireClassement";
import { CampagneClose } from "@/features/choix-filiere/components/CampagneClose";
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
  const maintenant = new Date();
  const etat = construireEtat(etudiant!, campagne, classement, maintenant);

  return (
    <div className="page cf-page bg-white">
      {etat.statut === "non-concerne" ? (
        <NonConcerne />
      ) : (
        <>
          <EnTete
            statut={etat.statut}
            ouvertureLe={etat.ouvertureLe}
            clotureLe={etat.clotureLe}
            maintenant={maintenant}
          />
          {etat.statut === "cloture" ? (
            <CampagneClose
              filieres={etat.filieres}
              valideLe={etat.valideLe}
              clotureLe={etat.clotureLe}
            />
          ) : (
            <FormulaireClassement etat={etat} />
          )}
        </>
      )}
    </div>
  );
}
