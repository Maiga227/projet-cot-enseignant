"use server";

import { refresh } from "next/cache";
import { revalidatePath } from "next/cache";
import { estConcerne, estOuverte, estPermutationValide } from "../domain/rules";
import { campagneActive, enregistrer } from "./repository";
import { etudiantCourant } from "./session";

export type ResultatValidation = { ok: true } | { ok: false; message: string };

const echec = (message: string): ResultatValidation => ({ ok: false, message });

export async function validerClassement(
  filiereIds: unknown,
  versionAttendue: unknown,
): Promise<ResultatValidation> {
  if (
    !Array.isArray(filiereIds) ||
    filiereIds.length > 50 ||
    !filiereIds.every((x) => typeof x === "string") ||
    !Number.isInteger(versionAttendue)
  ) {
    return echec("Données invalides.");
  }
  const etudiant = await etudiantCourant();
  if (!etudiant) return echec("Session expirée. Reconnectez-vous.");
  const campagne = await campagneActive();
  if (!estConcerne(etudiant, campagne)) return echec("Vous n'êtes pas concerné(e).");
  if (!estOuverte(campagne, new Date())) return echec("La période de choix est fermée.");
  if (!estPermutationValide(filiereIds as string[], campagne.filieres)) return echec("Classement incomplet.");
  const enregistre = await enregistrer(campagne.id, etudiant.id, filiereIds as string[], versionAttendue as number);
  if (!enregistre) {
    refresh();
    return echec("Votre classement a été modifié ailleurs. Vérifiez l'ordre affiché.");
  }
  refresh();
  revalidatePath("/choix-filiere");
  return { ok: true };
}