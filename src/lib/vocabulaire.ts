/**
 * Vocabulaire d'établissement : tous les libellés changent selon le profil.
 * ECOLE_INGENIEUR = libellés actuels, inchangés.
 * UNIVERSITE_LMD = libellés LMD (module = UE, matière = ECUE…).
 * Aucun libellé « Génie », « Ingénieur », « Apogée » ou « ENSAM » en dur :
 * les noms propres viennent des données ou de la marque.
 */

export type ProfilEtablissement = "ECOLE_INGENIEUR" | "UNIVERSITE_LMD";

export type Vocabulaire = {
  /** Libellé du champ matricule. */
  studentIdLabel: string;
  /** Libellé « Email institutionnel ou … » pour la connexion. */
  identifiantLabel: string;
  /** Texte d'aide quand l'identifiant manque. */
  identifiantAide: string;
  /** En-tête de page : faculté/code, formation, parcours, année, semestre. */
  entetePage: (a: EnteteArgs) => string;
  /** Barre du menu latéral / du tiroir. */
  enteteMenu: (a: EnteteArgs) => string;
  /** Ligne sous le nom sur l'accueil. */
  accueilLigne: (a: AccueilArgs) => string;
  /** Lignes du profil, dans l'ordre d'affichage. */
  profilLignes: (p: ProfilArgs) => { label: string; value: string; highlight?: boolean }[];
  /** Titre de la procédure de classement des vœux. */
  orientationTitre: string;
  /** Entrée de menu de la procédure ; null = entrée retirée du menu. */
  orientationEntree: string | null;
  /** En-tête de la colonne « formation » dans Historique. */
  historiqueColonneFormation: string;
  /** Texte de fin d'écran des annonces. */
  annoncesNote: string;
  /** Type de séance « Cours » ou « CM / TD / TP ». */
  typeSeance: (kind: string) => string;
  /** Libellés « CM », « TD », « TP » pour les types de séance connus. */
  typesSeance: Record<string, string>;
};

/* Arguments construits depuis les données de l'étudiant et de la marque. */
export type EnteteArgs = {
  faculteCode: string;
  niveauLibelle: string;
  parcoursCode: string;
  parcoursLibelle: string;
  programme: string;
  niveau: string;
  annee: string;
  semestreNum: string;
};

export type AccueilArgs = {
  niveau: string;
  niveauLibelle: string;
  parcoursLibelle: string;
  faculteCode: string;
  programme: string;
  semestre: string;
  studentNumber: string;
};

export type ProfilArgs = {
  nom: string;
  prenom: string;
  matricule: string;
  courriel: string;
  faculteNom: string;
  niveauLibelle: string;
  parcoursLibelle: string;
  programme: string;
  niveau: string;
  groupe: string;
  statutInscription: string;
  anneeEntree: string;
};

const ECOLE: Vocabulaire = {
  studentIdLabel: "Matricule (Apogée)",
  identifiantLabel: "Email institutionnel ou Code Apogée",
  identifiantAide: "Saisissez votre email institutionnel ou votre code Apogée.",
  entetePage: ({ programme, annee, semestreNum }) => `${programme} • ${annee} • Semestre ${semestreNum}`,
  enteteMenu: ({ programme, semestreNum }) => `${programme} • Semestre S${semestreNum}`,
  accueilLigne: ({ niveau, programme, semestre, studentNumber }) =>
    `${niveau} • ${programme} (${semestre}) • Apogée ${studentNumber}`,
  profilLignes: (p) => [
    { label: "Nom", value: p.nom },
    { label: "Prénom", value: p.prenom },
    { label: "Matricule (Apogée)", value: p.matricule },
    { label: "Courriel", value: p.courriel },
    { label: "Filière", value: p.programme },
    { label: "Niveau", value: p.niveau },
    { label: "Groupe", value: p.groupe },
    { label: "Statut d'inscription", value: p.statutInscription, highlight: p.statutInscription === "Inscrit" },
    { label: "Année d'entrée", value: p.anneeEntree },
  ],
  orientationTitre: "Choix de filière",
  orientationEntree: "Choix de filière",
  historiqueColonneFormation: "Filière",
  annoncesNote: "filière et votre niveau.",
  typeSeance: (kind) => kind,
  typesSeance: { Cours: "Cours" },
};

export function parseProfil(value: unknown): ProfilEtablissement {
  return value === "UNIVERSITE_LMD" ? "UNIVERSITE_LMD" : "ECOLE_INGENIEUR";
}

export function vocabulaire(
  profil: ProfilEtablissement,
  surcharges?: Partial<Vocabulaire>,
): Vocabulaire {
  if (!surcharges) {
    if (profil === "UNIVERSITE_LMD") return UNIVERSITE_LMD_VOCAB;
    return ECOLE;
  }
  const base = profil === "UNIVERSITE_LMD" ? UNIVERSITE_LMD_VOCAB : ECOLE;
  return { ...base, ...surcharges };
}

const UNIVERSITE_LMD_VOCAB: Vocabulaire = {
  studentIdLabel: "Matricule",
  identifiantLabel: "Email institutionnel ou Matricule",
  identifiantAide: "Saisissez votre email institutionnel ou votre matricule.",
  entetePage: ({ faculteCode, niveauLibelle, parcoursCode, annee, semestreNum }) =>
    `${faculteCode} • ${niveauLibelle} (${parcoursCode}) • ${annee} • Semestre ${semestreNum}`,
  enteteMenu: ({ faculteCode, niveauLibelle, semestreNum }) =>
    `${faculteCode} • ${niveauLibelle} • Semestre S${semestreNum}`,
  accueilLigne: ({ niveauLibelle: _n, parcoursLibelle, faculteCode, studentNumber }) =>
    `${_n} (${parcoursLibelle}) • ${faculteCode} • Matricule ${studentNumber}`,
  profilLignes: (p) => [
    { label: "Nom", value: p.nom },
    { label: "Prénom", value: p.prenom },
    { label: "Matricule", value: p.matricule },
    { label: "Courriel", value: p.courriel },
    { label: "Faculté", value: p.faculteNom },
    { label: "Niveau", value: p.niveauLibelle },
    { label: "Parcours", value: p.parcoursLibelle },
    { label: "Groupe", value: p.groupe },
    { label: "Statut d'inscription", value: p.statutInscription, highlight: p.statutInscription === "Inscrit" },
    { label: "Année d'entrée", value: p.anneeEntree },
  ],
  orientationTitre: "Choix de parcours",
  orientationEntree: "Choix de parcours",
  historiqueColonneFormation: "Filière",
  annoncesNote: "parcours et votre niveau.",
  typeSeance: (kind) => (kind === "Cours" ? "CM" : kind),
  typesSeance: { Cours: "CM", TD: "TD", TP: "TP", CM: "CM" },
};

/** Arguments d'entete construits depuis l'etudiant et la structure. */
export function enteteArgs(
  student: { program: string; level: string },
  structure: { faculte: { code: string; nom: string }; niveau: { code: string; libelle: string }; parcours: { code: string; libelle: string } },
  annee: string,
  semestre: string,
): EnteteArgs {
  return {
    faculteCode: structure.faculte.code,
    niveauLibelle: structure.niveau.libelle,
    parcoursCode: structure.parcours.code,
    parcoursLibelle: structure.parcours.libelle,
    programme: student.program,
    niveau: student.level,
    annee,
    semestreNum: semestre.replace(/^S/, ""),
  };
}
