import { db } from "@/lib/db";
import type { Campagne, Classement, Filiere } from "../domain/types";

export async function campagneActive(): Promise<Campagne | null> {
  const c = await db.campagne.findFirst({
    include: { filieres: { orderBy: { position: "asc" } } },
  });
  if (!c) return null;
  return {
    id: c.id,
    ouvertureLe: c.ouvertureLe.toISOString(),
    clotureLe: c.clotureLe.toISOString(),
    niveauxConcernes: c.niveauxConcernes,
    filieres: c.filieres.map((f) => ({ id: f.id, nom: f.nom, position: f.position })),
  };
}

export async function dernierClassement(campagneId: string, etudiantId: string): Promise<Classement | null> {
  const l = await db.classementValide.findFirst({
    where: { campagneId, etudiantId },
    orderBy: { version: "desc" },
  });
  if (!l) return null;
  return { filiereIds: JSON.parse(l.ordre), valideLe: l.valideLe.toISOString(), version: l.version };
}

export async function enregistrer(
  campagneId: string,
  etudiantId: string,
  filiereIds: string[],
  versionAttendue: number,
): Promise<boolean> {
  const actuelle = (await dernierClassement(campagneId, etudiantId))?.version ?? 0;
  if (actuelle !== versionAttendue) return false;
  try {
    await db.classementValide.create({
      data: { campagneId, etudiantId, version: versionAttendue + 1, ordre: JSON.stringify(filiereIds) },
    });
    return true;
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2002") return false;
    throw e;
  }
}