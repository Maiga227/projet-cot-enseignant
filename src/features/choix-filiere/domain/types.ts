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

export type EtatChoix =
  | { statut: "non-concerne" }
  | {
      statut: "ouvert" | "ferme";
      campagneId: string;
      clotureLe: string;
      filieres: Filiere[];
      valideLe: string | null;
      version: number;
    };