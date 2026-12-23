"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireTeacher } from "@/lib/teacher-session";
import { ErreurApi } from "@/features/encadrement/server/http";
import { enregistrerPresencesEnseignant, signalerIncidentEnseignant } from "@/features/surveillances/server/surveillances";

function messageErreur(e: unknown, defaut: string): string {
  return e instanceof ErreurApi ? e.message : defaut;
}

export async function enregistrerPresenceEnseignantAction(surveillanceId: string, formData: FormData) {
  const teacher = await requireTeacher();
  const presences: Record<string, "PRESENT" | "ABSENT"> = {};
  for (const [k, v] of formData.entries()) {
    if (!k.startsWith("presence_")) continue;
    presences[k.slice(9)] = String(v) === "ABSENT" ? "ABSENT" : "PRESENT";
  }
  let erreur = "";
  try {
    await enregistrerPresencesEnseignant(teacher.id, surveillanceId, presences);
  } catch (e) {
    erreur = messageErreur(e, "Enregistrement impossible.");
  }
  revalidatePath(`/enseignant/surveillances/${surveillanceId}`);
  redirect(
    `/enseignant/surveillances/${encodeURIComponent(surveillanceId)}/appel${erreur ? `?erreur=${encodeURIComponent(erreur)}` : "?ok=1"}`,
  );
}

export async function signalerIncidentEnseignantAction(surveillanceId: string, formData: FormData) {
  const teacher = await requireTeacher();
  const texte = String(formData.get("texte") ?? "");
  const piece = formData.get("piece");
  const pieceJointeId = String(formData.get("piece_jointe_id") ?? "").trim() || null;
  let erreur = "";
  try {
    await signalerIncidentEnseignant(
      teacher.id,
      surveillanceId,
      texte,
      piece instanceof File ? piece : null,
      pieceJointeId,
    );
  } catch (e) {
    erreur = messageErreur(e, "Signalement impossible.");
  }
  revalidatePath(`/enseignant/surveillances/${surveillanceId}`);
  redirect(
    `/enseignant/surveillances/${encodeURIComponent(surveillanceId)}/incident${erreur ? `?erreur=${encodeURIComponent(erreur)}` : "?incident=1"}`,
  );
}
