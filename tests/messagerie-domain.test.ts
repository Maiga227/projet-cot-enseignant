import { describe, expect, it } from "vitest";
import {
  MAIL_BASE_DOCTORANT,
  MAIL_BASE_ENSEIGNANT,
  construireQsMail,
  normaliserDossier,
  normaliserFiltre,
  normaliserLibelle,
  normaliserMode,
  objetAffichage,
  prefixerSujet,
  titreSelection,
  urlCorrespondantMail,
  urlFilMail,
  urlListeMail,
} from "@/features/encadrement/domain/mail";

describe("messagerie — dossiers, filtres et mode", () => {
  it("normalise les dossiers et libellés, refuse l'inconnu", () => {
    expect(normaliserDossier("reception")).toBe("reception");
    expect(normaliserDossier("brouillons")).toBe("brouillons");
    expect(normaliserDossier("inconnu")).toBeNull();
    expect(normaliserDossier(null)).toBeNull();
    expect(normaliserLibelle("encadres")).toBe("encadres");
    expect(normaliserLibelle("administration")).toBe("administration");
    expect(normaliserLibelle("autre")).toBeNull();
    expect(normaliserFiltre("non_lus")).toBe("non_lus");
    expect(normaliserFiltre("tous")).toBeNull();
  });

  it("normalise le mode de composition", () => {
    expect(normaliserMode("nouveau")).toBe("nouveau");
    expect(normaliserMode("repondre")).toBe("repondre");
    expect(normaliserMode("repondre_a_tous")).toBe("repondre_a_tous");
    expect(normaliserMode("transferer")).toBe("transferer");
    expect(normaliserMode("autre")).toBe("nouveau");
  });
});

describe("messagerie — objet", () => {
  it("préfixe sans doubler pour répondre, répondre à tous et transférer", () => {
    expect(prefixerSujet("Dépôt du chapitre 2", "nouveau")).toBe("Dépôt du chapitre 2");
    expect(prefixerSujet("Dépôt du chapitre 2", "repondre")).toBe("Re : Dépôt du chapitre 2");
    expect(prefixerSujet("Re : Dépôt du chapitre 2", "repondre_a_tous")).toBe("Re : Dépôt du chapitre 2");
    expect(prefixerSujet("Dépôt du chapitre 2", "transferer")).toBe("Tr : Dépôt du chapitre 2");
    expect(prefixerSujet("Tr : Dépôt du chapitre 2", "transferer")).toBe("Tr : Dépôt du chapitre 2");
    expect(prefixerSujet("", "repondre")).toBe("Re :");
    expect(prefixerSujet("", "transferer")).toBe("Tr :");
  });

  it("objet affiché jamais vide", () => {
    expect(objetAffichage("  ")).toBe("(Sans objet)");
    expect(objetAffichage(null)).toBe("(Sans objet)");
    expect(objetAffichage(" Thèse ")).toBe("Thèse");
  });
});

describe("messagerie — liens enseignant et doctorant (basePath)", () => {
  it("construit la requête de sélection", () => {
    expect(construireQsMail({})).toBe("");
    expect(construireQsMail({ libelle: "encadres" })).toBe("?libelle=encadres");
    expect(construireQsMail({ filtre: "non_lus", q: "  thèse  " })).toBe("?filtre=non_lus&q=th%C3%A8se");
    expect(construireQsMail({ dossier: "envoyes", libelle: "administration" })).toBe("?libelle=administration");
    expect(construireQsMail({ dossier: "envoyes" }, { dossier: true })).toBe("?dossier=envoyes");
    expect(construireQsMail({ dossier: "reception" }, { dossier: true })).toBe("");
  });

  it("urlListeMail respecte le basePath et le dossier", () => {
    expect(urlListeMail({ dossier: "reception" })).toBe(`${MAIL_BASE_ENSEIGNANT}/reception`);
    expect(urlListeMail({ dossier: "brouillons" })).toBe(`${MAIL_BASE_ENSEIGNANT}/brouillons`);
    expect(urlListeMail({ libelle: "encadres" })).toBe(`${MAIL_BASE_ENSEIGNANT}/reception?libelle=encadres`);
    expect(urlListeMail({ dossier: "suivis" }, "", MAIL_BASE_DOCTORANT)).toBe(`${MAIL_BASE_DOCTORANT}/suivis`);
  });

  it("urlCorrespondantMail et urlFilMail changent de base côté doctorant", () => {
    expect(urlCorrespondantMail("reception", "ens_17")).toBe(`${MAIL_BASE_ENSEIGNANT}/reception/ens_17`);
    expect(urlCorrespondantMail("reception", "ens 17", { q: "thèse" }, MAIL_BASE_DOCTORANT)).toBe(
      `${MAIL_BASE_DOCTORANT}/reception/ens%2017?q=th%C3%A8se`,
    );
    expect(urlFilMail("fil_1", { dossier: "envoyes" })).toBe(`${MAIL_BASE_ENSEIGNANT}/fil/fil_1?dossier=envoyes`);
    expect(urlFilMail("fil_1", { dossier: "reception" }, MAIL_BASE_DOCTORANT)).toBe(
      `${MAIL_BASE_DOCTORANT}/fil/fil_1`,
    );
    expect(urlFilMail("fil_1", { libelle: "encadres", q: "x" }, MAIL_BASE_DOCTORANT)).toBe(
      `${MAIL_BASE_DOCTORANT}/fil/fil_1?libelle=encadres&q=x`,
    );
  });

  it("titre de la liste courante", () => {
    expect(titreSelection({})).toBe(titreSelection({ dossier: "reception" }));
    expect(titreSelection({ dossier: "brouillons" })).toBe(titreSelection({ dossier: "brouillons" }));
    expect(titreSelection({ libelle: "encadres" })).not.toBe(titreSelection({ dossier: "reception" }));
  });
});
