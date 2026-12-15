import { describe, expect, it } from "vitest";
import {
  ABSENCES_RULES,
  POLITIQUE_ECOLE_INGENIEUR,
  POLITIQUE_UNIVERSITE_LMD,
  absenceLevel,
  echeanceJustification,
  evaluerAbsences,
  politiqueDepuisMarque,
  politiqueParProfil,
  resoudrePolitiqueAbsences,
  tolerancePourEcue,
  type AbsenceRecue,
  type EcueAbsenceInfo,
} from "@/lib/absences-rules";

const t0 = new Date("2026-12-01T08:00:00Z");

function abs(p: Partial<AbsenceRecue> & { ecueCode: string; modalite: AbsenceRecue["modalite"] }): AbsenceRecue {
  return { statut: "NON_JUSTIFIEE", enregistreeLe: t0, ...p };
}

function plusieurs(n: number, p: Partial<AbsenceRecue> & { ecueCode: string; modalite: AbsenceRecue["modalite"] }): AbsenceRecue[] {
  return Array.from({ length: n }, () => abs(p));
}

describe("profil école : comportement actuel inchangé", () => {
  it("seuils globaux et conseil de discipline inchangés", () => {
    expect(ABSENCES_RULES.levels).toEqual({ yellow: 2, orange: 3, red: 5 });
    expect(ABSENCES_RULES.disciplineThreshold).toBe(5);
    expect(absenceLevel(1)).toBe("green");
    expect(absenceLevel(2)).toBe("yellow");
    expect(absenceLevel(3)).toBe("orange");
    expect(absenceLevel(5)).toBe("red");
  });

  it("politique école : comptage global, convocation auto conservée", () => {
    expect(POLITIQUE_ECOLE_INGENIEUR.comptage).toBe("GLOBAL");
    expect(POLITIQUE_ECOLE_INGENIEUR.autoConvocation).toBe(true);
    expect(politiqueParProfil("ECOLE_INGENIEUR")).toBe(POLITIQUE_ECOLE_INGENIEUR);
  });
});

describe("politique LMD par défaut (matrice FAST/UAM, à confirmer)", () => {
  it("comptage par ECUE, pas de convocation automatique", () => {
    expect(POLITIQUE_UNIVERSITE_LMD.comptage).toBe("PAR_ECUE");
    expect(POLITIQUE_UNIVERSITE_LMD.autoConvocation).toBe(false);
    expect(politiqueParProfil("UNIVERSITE_LMD")).toBe(POLITIQUE_UNIVERSITE_LMD);
  });

  it("CM : suivi facultatif, non comptabilisé", () => {
    expect(POLITIQUE_UNIVERSITE_LMD.modalites.CM.suivi).toBe(false);
    expect(POLITIQUE_UNIVERSITE_LMD.modalites.CM.obligatoire).toBe(false);
    expect(POLITIQUE_UNIVERSITE_LMD.modalites.CM.sanction).toBe("AUCUNE");
  });

  it("TD : obligatoire, tolérance dynamique 2 (≤ 20 h) / 3 (> 20 h), exclusion de l’épreuve, délai 72 h", () => {
    const td = POLITIQUE_UNIVERSITE_LMD.modalites.TD;
    expect(td.obligatoire).toBe(true);
    expect(td.regleTolerance).toBe("VOLUME_HORAIRE");
    expect(td.toleranceMin).toBe(2);
    expect(td.toleranceMax).toBe(3);
    expect(td.sanction).toBe("EXCLUSION_EPREUVE");
    expect(td.resultatDefaillant).toBe(true);
    expect(td.delaiJustifH).toBe(72);
  });

  it("TP : tolérance 0, note 0/20 à la séance, délai 72 h", () => {
    const tp = POLITIQUE_UNIVERSITE_LMD.modalites.TP;
    expect(tp.tolerance).toBe(0);
    expect(tp.sanction).toBe("NOTE_ZERO_SEANCE");
    expect(tp.delaiJustifH).toBe(72);
  });

  it("CC : tolérance 0, note 0/20 au devoir, délai 48 h, neutralisable", () => {
    const cc = POLITIQUE_UNIVERSITE_LMD.modalites.CC;
    expect(cc.tolerance).toBe(0);
    expect(cc.sanction).toBe("ZERO_DEVOIR");
    expect(cc.delaiJustifH).toBe(48);
    expect(cc.neutralisable).toBe(true);
  });

  it("EXAMEN : tolérance 0, DEF immédiat, rattrapage obligatoire, justificatif avant délibération", () => {
    const ex = POLITIQUE_UNIVERSITE_LMD.modalites.EXAMEN;
    expect(ex.tolerance).toBe(0);
    expect(ex.sanction).toBe("DEF");
    expect(ex.resultatDefaillant).toBe(true);
    expect(ex.rattrapageObligatoire).toBe(true);
    expect(ex.delaiJustif).toBe("AVANT_DELIBERATION");
    expect(ex.bloqueCompensation).toBe(true);
  });

  it("justificatifs recevables : médical, décès proche, convocation officielle", () => {
    expect(POLITIQUE_UNIVERSITE_LMD.justificatifsRecevables).toEqual([
      "CERTIFICAT_MEDICAL",
      "ACTE_DECES_PARENT_PROCHE",
      "CONVOCATION_OFFICIELLE",
    ]);
    expect(POLITIQUE_UNIVERSITE_LMD.boursierSuspension).toBe(true);
  });
});

describe("configuration : rien en dur, surcharges par la marque", () => {
  it("réglage « suivre les CM » possible par configuration", () => {
    const p = resoudrePolitiqueAbsences("UNIVERSITE_LMD", { modalites: { CM: { suivi: true, obligatoire: true } } });
    expect(p.modalites.CM.suivi).toBe(true);
    const r = evaluerAbsences([abs({ ecueCode: "MAT3011", modalite: "CM" })], p);
    expect(r.compteurs).toHaveLength(1);
  });

  it("surcharge TD : tolérance et délai modifiables par faculté", () => {
    const p = politiqueDepuisMarque({
      profilEtablissement: "UNIVERSITE_LMD",
      extra: { politiqueAbsences: { modalites: { TD: { toleranceMin: 3, toleranceMax: 4, delaiJustifH: 48 } } } },
    });
    expect(p.modalites.TD.toleranceMin).toBe(3);
    expect(p.modalites.TD.toleranceMax).toBe(4);
    expect(p.modalites.TD.delaiJustifH).toBe(48);
  });

  it("valeurs illisibles : retour au défaut du profil", () => {
    const p = resoudrePolitiqueAbsences("UNIVERSITE_LMD", {
      modalites: { TD: { toleranceMin: "x", sanction: "INVENTEE", delaiJustifH: -5 } },
    });
    expect(p.modalites.TD.toleranceMin).toBe(2);
    expect(p.modalites.TD.sanction).toBe("EXCLUSION_EPREUVE");
    expect(p.modalites.TD.delaiJustifH).toBe(72);
  });

  it("tolérance propre à une ECUE prioritaire sur la règle", () => {
    const td = POLITIQUE_UNIVERSITE_LMD.modalites.TD;
    expect(tolerancePourEcue(td, { volumeHoraireH: 10 })).toBe(2);
    expect(tolerancePourEcue(td, { volumeHoraireH: 30 })).toBe(3);
    expect(tolerancePourEcue(td, { volumeHoraireH: 30, tolerance: 1 })).toBe(1);
    expect(tolerancePourEcue(td)).toBe(2);
    expect(tolerancePourEcue(POLITIQUE_UNIVERSITE_LMD.modalites.TP)).toBe(0);
  });
});

describe("échéance de justification (calculée par le serveur)", () => {
  it("enregistrement + délai de la modalité", () => {
    expect(echeanceJustification(t0, POLITIQUE_UNIVERSITE_LMD.modalites.TD)?.toISOString()).toBe("2026-12-04T08:00:00.000Z");
    expect(echeanceJustification(t0, POLITIQUE_UNIVERSITE_LMD.modalites.CC)?.toISOString()).toBe("2026-12-03T08:00:00.000Z");
    // EXAMEN : pas d’échéance en heures (avant délibération).
    expect(echeanceJustification(t0, POLITIQUE_UNIVERSITE_LMD.modalites.EXAMEN)).toBeNull();
  });
});

describe("évaluation : matrice (comptage par ECUE, jamais global)", () => {
  const p = POLITIQUE_UNIVERSITE_LMD;

  it("CM non suivi : masqué, aucun compteur, aucune sanction", () => {
    const r = evaluerAbsences(plusieurs(5, { ecueCode: "MAT3011", modalite: "CM" }), p);
    expect(r.compteurs).toHaveLength(0);
    expect(r.aDefaillant).toBe(false);
  });

  it("TD tolérance 2 (≤ 20 h) : 2 absences = dernière tolérée (ORANGE), 3 = exclusion + DEF + module bloqué", () => {
    const infos: Record<string, EcueAbsenceInfo> = { MAT3011: { volumeHoraireH: 18 } };
    const r2 = evaluerAbsences(plusieurs(2, { ecueCode: "MAT3011", modalite: "TD" }), p, infos, t0);
    expect(r2.compteurs[0].tolerance).toBe(2);
    expect(r2.compteurs[0].comptees).toBe(2);
    expect(r2.compteurs[0].consequence).toBeNull();
    expect(r2.compteurs[0].niveau).toBe("ORANGE");
    expect(r2.aDefaillant).toBe(false);

    const r3 = evaluerAbsences(plusieurs(3, { ecueCode: "MAT3011", modalite: "TD" }), p, infos, t0);
    expect(r3.compteurs[0].consequence).toBe("EXCLUSION_EPREUVE");
    expect(r3.compteurs[0].defaillant).toBe(true);
    expect(r3.compteurs[0].niveau).toBe("ROUGE");
    expect(r3.modulesBloques).toEqual(["MAT301"]);
    expect(r3.ecuesDefaillantes).toEqual(["MAT3011"]);
    expect(r3.aDefaillant).toBe(true);
  });

  it("TD tolérance 3 (> 20 h) : 3 absences tolérées, 4 = exclusion", () => {
    const infos: Record<string, EcueAbsenceInfo> = { MAT3011: { volumeHoraireH: 36 } };
    const r3 = evaluerAbsences(plusieurs(3, { ecueCode: "MAT3011", modalite: "TD" }), p, infos, t0);
    expect(r3.compteurs[0].tolerance).toBe(3);
    expect(r3.compteurs[0].consequence).toBeNull();
    expect(r3.compteurs[0].niveau).toBe("ORANGE");
    const r4 = evaluerAbsences(plusieurs(4, { ecueCode: "MAT3011", modalite: "TD" }), p, infos, t0);
    expect(r4.compteurs[0].consequence).toBe("EXCLUSION_EPREUVE");
    expect(r4.modulesBloques).toEqual(["MAT301"]);
  });

  it("TD jaune : 1 absence < tolérance", () => {
    const r = evaluerAbsences(plusieurs(1, { ecueCode: "MAT3011", modalite: "TD" }), p, { MAT3011: { volumeHoraireH: 36 } }, t0);
    expect(r.compteurs[0].niveau).toBe("JAUNE");
  });

  it("comptage par matière : le total du semestre ne crée aucune DEF", () => {
    // 2 absences TD dans 3 ECUE différentes : jamais de seuil dépassé.
    const r = evaluerAbsences(
      [
        ...plusieurs(2, { ecueCode: "MAT3011", modalite: "TD" }),
        ...plusieurs(2, { ecueCode: "PHY3011", modalite: "TD" }),
        ...plusieurs(2, { ecueCode: "CHM3011", modalite: "TD" }),
      ],
      p,
      {},
      t0,
    );
    expect(r.compteurs).toHaveLength(3);
    expect(r.aDefaillant).toBe(false);
    expect(r.modulesBloques).toHaveLength(0);
  });

  it("une DEF dans UNE matière bloque le module parent, pas les autres modules", () => {
    const r = evaluerAbsences(
      [
        ...plusieurs(4, { ecueCode: "MAT3011", modalite: "TD" }),
        ...plusieurs(1, { ecueCode: "PHY3011", modalite: "TD" }),
      ],
      p,
      { MAT3011: { volumeHoraireH: 36 }, PHY3011: { volumeHoraireH: 36 } },
      t0,
    );
    expect(r.modulesBloques).toEqual(["MAT301"]);
    expect(r.compteurs.find((c) => c.ecueCode === "PHY3011")?.bloqueModule).toBe(false);
  });

  it("TP : 1 absence = note 0/20 à la séance (ROUGE), pas de DEF", () => {
    const r = evaluerAbsences(plusieurs(1, { ecueCode: "MAT3011", modalite: "TP" }), p, {}, t0);
    expect(r.compteurs[0].consequence).toBe("NOTE_ZERO_SEANCE");
    expect(r.compteurs[0].niveau).toBe("ROUGE");
    expect(r.compteurs[0].defaillant).toBe(false);
    expect(r.aDefaillant).toBe(false);
  });

  it("TP éliminatoire : l’absence bloque la validation de la matière (sans DEF de module)", () => {
    const r = evaluerAbsences(
      plusieurs(1, { ecueCode: "MAT3011", modalite: "TP" }),
      p,
      { MAT3011: { tpEliminatoire: true } },
      t0,
    );
    expect(r.compteurs[0].bloqueValidationMatiere).toBe(true);
    expect(r.compteurs[0].bloqueModule).toBe(false);
    expect(r.modulesBloques).toHaveLength(0);
  });

  it("CC : 1 absence = note 0/20 au devoir, sans DEF", () => {
    const r = evaluerAbsences(plusieurs(1, { ecueCode: "MAT3011", modalite: "CC" }), p, {}, t0);
    expect(r.compteurs[0].consequence).toBe("ZERO_DEVOIR");
    expect(r.compteurs[0].niveau).toBe("ROUGE");
    expect(r.compteurs[0].defaillant).toBe(false);
    expect(r.compteurs[0].echeanceJustif?.toISOString()).toBe("2026-12-03T08:00:00.000Z");
  });

  it("EXAMEN : 1 absence = DEF immédiat, module bloqué, compensation bloquée", () => {
    const r = evaluerAbsences(plusieurs(1, { ecueCode: "MAT3011", modalite: "EXAMEN" }), p, {}, t0);
    expect(r.compteurs[0].consequence).toBe("DEF");
    expect(r.compteurs[0].defaillant).toBe(true);
    expect(r.compteurs[0].bloqueModule).toBe(true);
    expect(r.compteurs[0].bloqueCompensation).toBe(true);
    expect(r.modulesBloques).toEqual(["MAT301"]);
    expect(r.bloqueCompensationSemestre).toBe(true);
  });

  it("statuts : EN_ATTENTE ne compte pas, REFUSEE compte, JUSTIFIEE ne compte plus", () => {
    const r = evaluerAbsences(
      [
        abs({ ecueCode: "MAT3011", modalite: "TD", statut: "EN_ATTENTE" }),
        abs({ ecueCode: "MAT3011", modalite: "TD", statut: "REFUSEE" }),
        abs({ ecueCode: "MAT3011", modalite: "TD", statut: "JUSTIFIEE" }),
        abs({ ecueCode: "MAT3011", modalite: "TD", statut: "NON_JUSTIFIEE" }),
      ],
      p,
      { MAT3011: { volumeHoraireH: 36 } },
      t0,
    );
    const c = r.compteurs[0];
    expect(c.nonJustifiees).toBe(1);
    expect(c.refusees).toBe(1);
    expect(c.enAttente).toBe(1);
    expect(c.justifiees).toBe(1);
    expect(c.comptees).toBe(2);
    // 2 comptées <= tolérance 3 : pas de sanction.
    expect(c.consequence).toBeNull();
  });

  it("justificatif accepté après exclusion : sanction et DEF levées (recalcul)", () => {
    const liste = plusieurs(4, { ecueCode: "MAT3011", modalite: "TD" });
    const infos = { MAT3011: { volumeHoraireH: 36 } };
    const avant = evaluerAbsences(liste, p, infos, t0);
    expect(avant.modulesBloques).toEqual(["MAT301"]);
    const apresListe = liste.map((a, i) => i === 0 ? { ...a, statut: "JUSTIFIEE" as const } : a);
    const apres = evaluerAbsences(apresListe, p, infos, t0);
    expect(apres.compteurs[0].comptees).toBe(3);
    expect(apres.compteurs[0].consequence).toBeNull();
    expect(apres.aDefaillant).toBe(false);
    expect(apres.modulesBloques).toHaveLength(0);
  });

  it("délai dépassé : échéance passée détectée par le serveur", () => {
    const r = evaluerAbsences(
      plusieurs(1, { ecueCode: "MAT3011", modalite: "TD" }),
      p,
      {},
      new Date("2026-12-10T08:00:00Z"),
    );
    expect(r.compteurs[0].delaiDepasse).toBe(true);
    expect(r.compteurs[0].echeanceJustif?.toISOString()).toBe("2026-12-04T08:00:00.000Z");
  });
});
