export type Filiere = { id: string; nom: string; position: number };

export type Campagne = {
  id: string;
  ouvertureLe: string;
  clotureLe: string;
  niveauxConcernes: string;
  filieres: Filiere[];
};

export type Classement = {
  filiereIds: string[];
  valideLe: string | null;
  version: number;
};

export type Etudiant = {
  id: string;
  niveau: string;
  initiales: string;
};

export type EtatCampagne = {
  statut: "ouvert" | "valide" | "cloture";
  campagneId: string;
  ouvertureLe: string;
  clotureLe: string;
  filieres: Filiere[];
  valideLe: string | null;
  version: number;
};

/** NON_CONCERNÉ, OUVERT, VALIDÉ, CLÔTURÉ : calculés côté serveur. */
export type EtatChoix = { statut: "non-concerne" } | EtatCampagne;
