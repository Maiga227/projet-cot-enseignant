import { ErreurApi, json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { enregistrerNotesTp } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** Enregistrer les notes TP : transmet immédiatement au système central (mock). */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const student = await doctorantConnecteApi();
    const { id } = await params;
    const body = await lireCorps(request);
    const brut = body.notes;
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) {
      throw new ErreurApi(422, "VALIDATION", "Notes manquantes.");
    }
    const notes: Record<string, number | null> = {};
    for (const [k, v] of Object.entries(brut as Record<string, unknown>)) {
      if (v === null || v === "") notes[k] = null;
      else if (typeof v === "number") notes[k] = v;
      else if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v.replace(",", ".")))) {
        notes[k] = Number(v.replace(",", "."));
      } else notes[k] = null;
    }
    const ev = await enregistrerNotesTp(student, id, notes);
    return json({
      id: ev.id,
      statut: ev.statut,
      enregistre_le: ev.enregistre_le,
      notes: ev.notes,
    });
  } catch (error) {
    return reponseErreur(error);
  }
}
