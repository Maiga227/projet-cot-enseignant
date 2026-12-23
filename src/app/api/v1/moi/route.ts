import { json, reponseErreur } from "@/features/encadrement/server/http";
import { capacitesEnseignant } from "@/features/doctorant/domain/capacites";
import { acteurConnecteApi } from "@/features/doctorant/server/auth-route";
import { estDoctorant, getMoi } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** [CENTRAL] Identité et espace : etudiant (licence/master), doctorant ou enseignant. */
export async function GET() {
  try {
    const acteur = await acteurConnecteApi();
    if (acteur.type === "enseignant") {
      const t = acteur.teacher;
      return json({
        type: "enseignant",
        niveau: null,
        espace: "enseignant",
        id: t.id,
        nom: t.lastName,
        prenom: t.firstName,
        matricule: t.teacherNumber,
        capacites: capacitesEnseignant(),
      });
    }
    const s = acteur.student;
    if (estDoctorant(s)) {
      const moi = await getMoi(s);
      return json({
        type: moi.type,
        niveau: moi.niveau,
        espace: moi.espace,
        id: moi.id,
        nom: moi.nom,
        prenom: moi.prenom,
        matricule: moi.matricule,
        niveau_label: moi.niveau_label,
        capacites: moi.capacites,
        affectations: moi.affectations,
      });
    }
    const niveau = /^licence/i.test(s.level) ? "licence" : /^master/i.test(s.level) ? "master" : "autre";
    return json({
      type: "etudiant",
      niveau,
      espace: "etudiant",
      id: s.id,
      nom: s.lastName,
      prenom: s.firstName,
      matricule: s.studentNumber,
      capacites: [],
    });
  } catch (error) {
    return reponseErreur(error);
  }
}
