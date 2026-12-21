/**
 * Interface unique vers le système central (affectations, surveillances,
 * évaluations TP, notes, audit). Implémentation par défaut : base locale
 * (Prisma). L'implémentation HTTP est désactivée par défaut ; activer avec
 * CENTRAL_CLIENT=http et CENTRAL_API_URL=https://… .
 */

import { db } from "@/lib/db";
import { ErreurApi } from "@/features/encadrement/server/http";
import type { AffectationView, SurveillanceView } from "../domain/capacites";

export type EvaluationTpView = {
  id: string;
  responsable_id: string;
  ue: string;
  ueTitre: string;
  type: "TP";
  groupe: string;
  intitule: string;
  etudiants: { id: string; matricule: string; nom: string }[];
  notes: Record<string, number | null>;
  statut: "a_saisir" | "enregistre" | "soumis";
  enregistre_le: string | null;
  soumis_le: string | null;
};

export type IncidentView = {
  id: string;
  surveillanceId: string;
  texte: string;
  pieceJointeId: string | null;
  creeLe: string;
};

export type MetaNote = {
  acteurId: string;
  acteurRole: "enseignant" | "etudiant";
  affectationId?: string | null;
};

export type CentralClient = {
  readonly mode: "local" | "http";
  getAffectations(studentId: string, statut?: string | null): Promise<AffectationView[]>;
  getSurveillances(studentId: string, filtres?: { du?: string | null; au?: string | null }): Promise<SurveillanceView[]>;
  getEvaluationsTp(studentId: string, filtres?: { ue?: string; type?: string; groupe?: string }): Promise<EvaluationTpView[]>;
  getEvaluation(id: string): Promise<EvaluationTpView | null>;
  enregistrerNotes(evaluationId: string, notes: Record<string, number | null>, meta: MetaNote): Promise<EvaluationTpView>;
  soumettreEvaluation(evaluationId: string, meta: MetaNote): Promise<EvaluationTpView>;
  getPresences(surveillanceId: string): Promise<Record<string, "PRESENT" | "ABSENT">>;
  enregistrerPresences(
    surveillanceId: string,
    presences: Record<string, "PRESENT" | "ABSENT">,
    acteurId: string,
  ): Promise<Record<string, "PRESENT" | "ABSENT">>;
  getIncidents(surveillanceId: string): Promise<IncidentView[]>;
  signalerIncident(
    surveillanceId: string,
    texte: string,
    pieceJointeId: string | null,
    acteurId: string,
  ): Promise<IncidentView>;
};

function parseJson<T>(raw: string | null | undefined, defaut: T): T {
  if (!raw) return defaut;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return defaut;
  }
}

function affectationView(r: {
  id: string;
  ue: string;
  ueTitre: string;
  type: string;
  groupes: string;
  responsableId: string;
  responsableNom: string;
  du: string;
  au: string;
  statut: string;
}): AffectationView {
  return {
    id: r.id,
    ue: r.ue,
    ueTitre: r.ueTitre,
    type: r.type === "TP" ? "TP" : "TD",
    groupes: parseJson<string[]>(r.groupes, []),
    responsable: { id: r.responsableId, nom: r.responsableNom },
    du: r.du,
    au: r.au,
    statut: r.statut as AffectationView["statut"],
  };
}

function surveillanceView(r: {
  id: string;
  intitule: string;
  ue: string;
  ueTitre: string;
  date: string;
  debut: string;
  fin: string;
  salle: string;
  effectif: number;
  surveillants: string;
  consignes: string;
}): SurveillanceView {
  return {
    id: r.id,
    intitule: r.intitule,
    ue: r.ue,
    ueTitre: r.ueTitre,
    date: r.date,
    debut: r.debut,
    fin: r.fin,
    salle: r.salle,
    effectif: r.effectif,
    surveillants: parseJson<string[]>(r.surveillants, []),
    consignes: r.consignes,
  };
}

async function evaluationView(
  r: {
    id: string;
    responsableId: string;
    ue: string;
    ueTitre: string;
    type: string;
    groupe: string;
    intitule: string;
    etudiants: string;
    statut: string;
    enregistreLe: Date | null;
    soumisLe: Date | null;
  },
): Promise<EvaluationTpView> {
  const etudiants = parseJson<{ id: string; matricule: string; nom: string }[]>(r.etudiants, []);
  const notesRows = await db.noteEvaluation.findMany({ where: { evaluationId: r.id } });
  const notes: Record<string, number | null> = {};
  for (const etu of etudiants) notes[etu.id] = null;
  for (const n of notesRows) notes[n.etudiantId] = n.valeur;
  return {
    id: r.id,
    responsable_id: r.responsableId,
    ue: r.ue,
    ueTitre: r.ueTitre,
    type: "TP",
    groupe: r.groupe,
    intitule: r.intitule,
    etudiants,
    notes,
    statut: r.statut === "soumis" ? "soumis" : r.statut === "enregistre" ? "enregistre" : "a_saisir",
    enregistre_le: r.enregistreLe ? r.enregistreLe.toISOString() : null,
    soumis_le: r.soumisLe ? r.soumisLe.toISOString() : null,
  };
}

class LocalCentralClient implements CentralClient {
  readonly mode = "local" as const;

  async getAffectations(studentId: string, statut?: string | null): Promise<AffectationView[]> {
    const rows = await db.affectationCentrale.findMany({
      where: { studentId, ...(statut ? { statut } : {}) },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    return rows.map(affectationView);
  }

  async getSurveillances(
    studentId: string,
    filtres: { du?: string | null; au?: string | null } = {},
  ): Promise<SurveillanceView[]> {
    const rows = await db.surveillanceCentrale.findMany({
      where: {
        studentId,
        ...(filtres.du || filtres.au
          ? { date: { ...(filtres.du ? { gte: filtres.du } : {}), ...(filtres.au ? { lte: filtres.au } : {}) } }
          : {}),
      },
      orderBy: [{ date: "asc" }, { debut: "asc" }],
    });
    return rows.map(surveillanceView);
  }

  async getEvaluationsTp(
    studentId: string,
    filtres: { ue?: string; type?: string; groupe?: string } = {},
  ): Promise<EvaluationTpView[]> {
    if (filtres.type && filtres.type !== "TP") return [];
    const affs = (await this.getAffectations(studentId)).filter(
      (a) => a.type === "TP" && (a.statut === "active" || a.statut === "a_venir"),
    );
    if (affs.length === 0) return [];
    const rows = await db.evaluationCentrale.findMany({
      where: { type: "TP" },
      orderBy: { id: "asc" },
    });
    const autorisees = rows.filter((r) =>
      affs.some(
        (a) =>
          a.ue === r.ue &&
          a.groupes.includes(r.groupe) &&
          (!filtres.ue || a.ue === filtres.ue) &&
          (!filtres.groupe || r.groupe === filtres.groupe),
      ),
    );
    return Promise.all(autorisees.map(evaluationView));
  }

  async getEvaluation(id: string): Promise<EvaluationTpView | null> {
    const r = await db.evaluationCentrale.findUnique({ where: { id } });
    return r ? evaluationView(r) : null;
  }

  async enregistrerNotes(
    evaluationId: string,
    notes: Record<string, number | null>,
    meta: MetaNote,
  ): Promise<EvaluationTpView> {
    const r = await db.evaluationCentrale.findUnique({ where: { id: evaluationId } });
    if (!r) throw new ErreurApi(404, "EVALUATION_INTROUVABLE", "Cette évaluation n'existe pas.");
    if (r.type !== "TP") throw new ErreurApi(403, "ACCES_REFUSE", "Seules les évaluations de TP ont des notes.");
    if (r.statut === "soumis") {
      throw new ErreurApi(409, "EVALUATION_SOUMISE", "Cette évaluation a été soumise par l'enseignant.");
    }
    const etudiants = parseJson<{ id: string }[]>(r.etudiants, []);
    const maintenant = new Date();
    await db.$transaction(async (tx) => {
      for (const etu of etudiants) {
        const v = notes[etu.id];
        if (v !== undefined && v !== null) {
          if (typeof v !== "number" || Number.isNaN(v) || v < 0 || v > 20) {
            throw new ErreurApi(422, "VALIDATION", "Les notes sont comprises entre 0 et 20.");
          }
        }
        const valeur = v === undefined || v === null ? null : Math.round(v * 100) / 100;
        await tx.noteEvaluation.upsert({
          where: { evaluationId_etudiantId: { evaluationId, etudiantId: etu.id } },
          create: { evaluationId, etudiantId: etu.id, valeur, updatedBy: meta.acteurId },
          update: { valeur, updatedBy: meta.acteurId },
        });
      }
      await tx.evaluationCentrale.update({
        where: { id: evaluationId },
        data: { statut: "enregistre", enregistreLe: maintenant, enregistrePar: meta.acteurId },
      });
      await tx.auditNote.create({
        data: {
          evaluationId,
          action: "enregistrer",
          acteurId: meta.acteurId,
          acteurRole: meta.acteurRole,
          affectationId: meta.affectationId ?? null,
          details: JSON.stringify(notes).slice(0, 2000),
        },
      });
    });
    return (await this.getEvaluation(evaluationId))!;
  }

  async soumettreEvaluation(evaluationId: string, meta: MetaNote): Promise<EvaluationTpView> {
    const r = await db.evaluationCentrale.findUnique({ where: { id: evaluationId } });
    if (!r) throw new ErreurApi(404, "EVALUATION_INTROUVABLE", "Cette évaluation n'existe pas.");
    const maintenant = new Date();
    await db.$transaction([
      db.evaluationCentrale.update({
        where: { id: evaluationId },
        data: { statut: "soumis", soumisLe: maintenant, soumisPar: meta.acteurId },
      }),
      db.auditNote.create({
        data: {
          evaluationId,
          action: "soumettre",
          acteurId: meta.acteurId,
          acteurRole: meta.acteurRole,
          details: "",
        },
      }),
    ]);
    return (await this.getEvaluation(evaluationId))!;
  }

  async getPresences(surveillanceId: string) {
    const rows = await db.presenceSurveillance.findMany({ where: { surveillanceId } });
    const res: Record<string, "PRESENT" | "ABSENT"> = {};
    for (const r of rows) res[r.etudiantId] = r.statut === "ABSENT" ? "ABSENT" : "PRESENT";
    return res;
  }

  async enregistrerPresences(
    surveillanceId: string,
    presences: Record<string, "PRESENT" | "ABSENT">,
    acteurId: string,
  ) {
    await db.$transaction(
      Object.entries(presences).map(([etudiantId, statut]) =>
        db.presenceSurveillance.upsert({
          where: { surveillanceId_etudiantId: { surveillanceId, etudiantId } },
          create: { surveillanceId, etudiantId, statut, enregistrePar: acteurId },
          update: { statut, enregistrePar: acteurId, enregistreLe: new Date() },
        }),
      ),
    );
    return this.getPresences(surveillanceId);
  }

  async getIncidents(surveillanceId: string): Promise<IncidentView[]> {
    const rows = await db.incidentSurveillance.findMany({
      where: { surveillanceId },
      orderBy: { creeLe: "desc" },
    });
    return rows.map((r) => ({
      id: r.id,
      surveillanceId: r.surveillanceId,
      texte: r.texte,
      pieceJointeId: r.pieceJointeId,
      creeLe: r.creeLe.toISOString(),
    }));
  }

  async signalerIncident(
    surveillanceId: string,
    texte: string,
    pieceJointeId: string | null,
    acteurId: string,
  ): Promise<IncidentView> {
    const t = texte.trim();
    if (!t) throw new ErreurApi(422, "VALIDATION", "Décrivez l'incident.");
    const r = await db.incidentSurveillance.create({
      data: { surveillanceId, texte: t.slice(0, 1000), pieceJointeId, creePar: acteurId },
    });
    return {
      id: r.id,
      surveillanceId: r.surveillanceId,
      texte: r.texte,
      pieceJointeId: r.pieceJointeId,
      creeLe: r.creeLe.toISOString(),
    };
  }
}

/** Client HTTP central — désactivé par défaut, sans configuration réseau dans ce dépôt. */
class HttpCentralClient implements CentralClient {
  readonly mode = "http" as const;
  private base = process.env.CENTRAL_API_URL?.replace(/\/$/, "") ?? "";
  private async appel(): Promise<never> {
    if (!this.base) {
      throw new ErreurApi(503, "CENTRAL_INDISPONIBLE", "Le système central n'est pas configuré.");
    }
    throw new ErreurApi(503, "CENTRAL_INDISPONIBLE", "Le connecteur HTTP central n'est pas disponible dans cet environnement.");
  }
  getAffectations = async () => this.appel();
  getSurveillances = async () => this.appel();
  getEvaluationsTp = async () => this.appel();
  getEvaluation = async () => this.appel();
  enregistrerNotes = async () => this.appel();
  soumettreEvaluation = async () => this.appel();
  getPresences = async () => this.appel();
  enregistrerPresences = async () => this.appel();
  getIncidents = async () => this.appel();
  signalerIncident = async () => this.appel();
}

const g = globalThis as unknown as { __uconnectCentralClient?: CentralClient };

export function getCentralClient(): CentralClient {
  if (!g.__uconnectCentralClient) {
    g.__uconnectCentralClient = process.env.CENTRAL_CLIENT === "http" ? new HttpCentralClient() : new LocalCentralClient();
  }
  return g.__uconnectCentralClient;
}
