/**
 * Structure académique d'un étudiant, dérivée des champs existants
 * (program, level) selon le profil. Aucune colonne nouvelle : la base
 * reste inchangée. Une vraie migration viendra avec l'étape 2.
 */

import type { ProfilEtablissement } from "./vocabulaire";

export type Faculte = { code: string; nom: string };
export type Niveau = { code: string; libelle: string };
export type Parcours = { code: string; libelle: string };

export type StructureEtudiant = {
  faculte: Faculte;
  niveau: Niveau;
  parcours: Parcours;
};

type StudentLike = { program: string; level: string };

export function structureEtudiant(
  student: StudentLike,
  profil: ProfilEtablissement,
  brandLike?: { faculteCode?: string; faculteNom?: string; parcoursCode?: string; parcoursLibelle?: string; niveauCode?: string; niveauLibelle?: string },
): StructureEtudiant {
  void profil;
  const cfg = brandLike ?? {};
  const program = student.program ?? "";
  const level = student.level ?? "";
  const faculteCode = cfg.faculteCode ?? "";
  const faculteNom = cfg.faculteNom ?? faculteCode;
  const parcoursCode = cfg.parcoursCode ?? firstWord(program);
  const parcoursLibelle = cfg.parcoursLibelle ?? program;
  const niveauLibelle = cfg.niveauLibelle ?? level;
  const niveauCode = cfg.niveauCode ?? "";
  return {
    faculte: { code: faculteCode, nom: faculteNom },
    niveau: { code: niveauCode, libelle: niveauLibelle },
    parcours: { code: parcoursCode, libelle: parcoursLibelle },
  };
}

function firstWord(s: string): string {
  const w = s.trim().split(/\s+/)[0] ?? "";
  return w.toUpperCase();
}
