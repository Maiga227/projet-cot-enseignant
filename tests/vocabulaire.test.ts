import { describe, expect, it } from "vitest";
import { vocabulaire, parseProfil } from "@/lib/vocabulaire";

const ECOLE_ARGS = {
  faculteCode: "FAST",
  niveauLibelle: "Licence 2",
  parcoursCode: "MPI",
  parcoursLibelle: "Licence 2 (MPI)",
  programme: "Génie Mécanique",
  niveau: "Élève Ingénieur",
  annee: "2026/2027",
  semestreNum: "3",
};

describe("profil ECOLE_INGENIEUR (inchangé)", () => {
  const voc = vocabulaire("ECOLE_INGENIEUR");
  it("en-tête de page actuelle", () => {
    expect(voc.entetePage(ECOLE_ARGS)).toBe("Génie Mécanique • 2026/2027 • Semestre 3");
  });
  it("en-tête de menu actuelle", () => {
    expect(voc.enteteMenu(ECOLE_ARGS)).toBe("Génie Mécanique • Semestre S3");
  });
  it("matricule Apogée", () => {
    expect(voc.studentIdLabel).toBe("Matricule (Apogée)");
    expect(voc.identifiantLabel).toBe("Email institutionnel ou Code Apogée");
  });
  it("accueil actuel", () => {
    expect(
      voc.accueilLigne({
        niveau: "Élève Ingénieur",
        niveauLibelle: "Licence 2",
        parcoursLibelle: "Licence 2 (MPI)",
        faculteCode: "FAST",
        programme: "Génie Mécanique",
        semestre: "S3",
        studentNumber: "2201485",
      }),
    ).toBe("Élève Ingénieur • Génie Mécanique (S3) • Apogée 2201485");
  });
  it("profil : ordre actuel", () => {
    const rows = voc.profilLignes({
      nom: "Mansouri",
      prenom: "Ahmed",
      matricule: "2201485",
      courriel: "a@b.fr",
      faculteNom: "UAM",
      niveauLibelle: "Licence 2",
      parcoursLibelle: "Licence 2 (MPI)",
      programme: "Génie Mécanique",
      niveau: "Élève Ingénieur",
      groupe: "Groupe A",
      statutInscription: "Inscrit",
      anneeEntree: "2024",
    });
    expect(rows.map((r) => r.label)).toEqual([
      "Nom",
      "Prénom",
      "Matricule (Apogée)",
      "Courriel",
      "Filière",
      "Niveau",
      "Groupe",
      "Statut d'inscription",
      "Année d'entrée",
    ]);
  });
  it("orientation : choix de filière", () => {
    expect(voc.orientationTitre).toBe("Choix de filière");
    expect(voc.orientationEntree).toBe("Choix de filière");
  });
});

describe("profil UNIVERSITE_LMD", () => {
  const voc = vocabulaire("UNIVERSITE_LMD");
  it("en-tête de page LMD", () => {
    expect(voc.entetePage(ECOLE_ARGS)).toBe("FAST • Licence 2 (MPI) • 2026/2027 • Semestre 3");
  });
  it("en-tête de menu LMD", () => {
    expect(voc.enteteMenu(ECOLE_ARGS)).toBe("FAST • Licence 2 • Semestre S3");
  });
  it("matricule simple", () => {
    expect(voc.studentIdLabel).toBe("Matricule");
    expect(voc.identifiantLabel).toBe("Email institutionnel ou Matricule");
  });
  it("accueil LMD", () => {
    expect(
      voc.accueilLigne({
        niveau: "Élève Ingénieur",
        niveauLibelle: "Licence 2",
        parcoursLibelle: "MPI",
        faculteCode: "FAST",
        programme: "Génie Mécanique",
        semestre: "S3",
        studentNumber: "2201485",
      }),
    ).toBe("Licence 2 (MPI) • FAST • Matricule 2201485");
  });
  it("profil LMD : ordre Nom · Prénom · Matricule · Courriel · Faculté · Niveau · Parcours · Groupe · Statut · Année", () => {
    const rows = voc.profilLignes({
      nom: "Mansouri",
      prenom: "Ahmed",
      matricule: "2201485",
      courriel: "a@b.fr",
      faculteNom: "Faculté des Sciences et Techniques",
      niveauLibelle: "Licence 2",
      parcoursLibelle: "MPI",
      programme: "Génie Mécanique",
      niveau: "Élève Ingénieur",
      groupe: "Groupe A",
      statutInscription: "Inscrit",
      anneeEntree: "2024",
    });
    expect(rows.map((r) => r.label)).toEqual([
      "Nom",
      "Prénom",
      "Matricule",
      "Courriel",
      "Faculté",
      "Niveau",
      "Parcours",
      "Groupe",
      "Statut d'inscription",
      "Année d'entrée",
    ]);
    expect(rows[4].value).toBe("Faculté des Sciences et Techniques");
    expect(rows[5].value).toBe("Licence 2");
    expect(rows[6].value).toBe("MPI");
  });
  it("orientation : choix de parcours", () => {
    expect(voc.orientationTitre).toBe("Choix de parcours");
    expect(voc.orientationEntree).toBe("Choix de parcours");
  });
  it("type de séance Cours -> CM", () => {
    expect(voc.typeSeance("Cours")).toBe("CM");
    expect(voc.typeSeance("TD")).toBe("TD");
    expect(voc.typeSeance("TP")).toBe("TP");
  });
  it("aucune chaîne « Génie / Ingénieur / Apogée / ENSAM » dans les libellés fixes LMD", () => {
    const fixes = [
      voc.studentIdLabel,
      voc.identifiantLabel,
      voc.identifiantAide,
      voc.orientationTitre,
      voc.orientationEntree ?? "",
    ];
    for (const t of fixes) {
      expect(t).not.toMatch(/Génie|Ingénieur|Apogée|ENSAM/i);
    }
    expect(voc.entetePage(ECOLE_ARGS)).not.toMatch(/Génie|Ingénieur|Apogée|ENSAM/i);
  });
});

describe("parseProfil", () => {
  it("défaut ECOLE_INGENIEUR", () => {
    expect(parseProfil(undefined)).toBe("ECOLE_INGENIEUR");
    expect(parseProfil("UNIVERSITE_LMD")).toBe("UNIVERSITE_LMD");
    expect(parseProfil("autre")).toBe("ECOLE_INGENIEUR");
  });
});

describe("surcharges par profil", () => {
  it("une surcharge locale ne change pas les autres libellés", () => {
    const voc = vocabulaire("UNIVERSITE_LMD", { orientationEntree: null });
    expect(voc.orientationEntree).toBeNull();
    expect(voc.orientationTitre).toBe("Choix de parcours");
  });
});
