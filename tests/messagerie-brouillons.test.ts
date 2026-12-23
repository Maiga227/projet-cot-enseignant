import { beforeEach, describe, expect, it, vi } from "vitest";
import { estBrouillonVide } from "@/features/encadrement/domain/mail";

type DraftRow = {
  id: string;
  teacherId: string;
  filId: string | null;
  mode: string;
  objet: string;
  destinataires: string;
  copie: string;
  copieCachee: string;
  corpsHtml: string;
  piecesJointes: string;
  supprimeLe: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

const mock = vi.hoisted(() => {
  const drafts = new Map<string, DraftRow>();

  function match(row: DraftRow, where: Record<string, unknown> = {}): boolean {
    if (where.teacherId !== undefined && row.teacherId !== where.teacherId) return false;
    if ("supprimeLe" in where) {
      const cond = where.supprimeLe;
      if (cond === null) {
        if (row.supprimeLe !== null) return false;
      } else if (cond && typeof cond === "object" && "lt" in cond) {
        const lt = (cond as { lt: Date }).lt;
        if (!row.supprimeLe || !(row.supprimeLe.getTime() < lt.getTime())) return false;
      }
    }
    if (where.id !== undefined) {
      const cond = where.id;
      if (typeof cond === "string") {
        if (row.id !== cond) return false;
      } else if (cond && typeof cond === "object" && "in" in cond) {
        const ids = (cond as { in: string[] }).in;
        if (!ids.includes(row.id)) return false;
      }
    }
    return true;
  }

  const db = {
    brouillonMessage: {
      findUnique: async ({ where }: { where: { id: string } }) => drafts.get(where.id) ?? null,
      findMany: async ({ where }: { where?: Record<string, unknown> } = {}) =>
        Array.from(drafts.values())
          .filter((row) => match(row, where))
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .map((row) => ({ ...row })),
      create: async ({ data }: { data: Partial<DraftRow> & { id: string } }) => {
        const now = new Date();
        const row: DraftRow = {
          id: data.id,
          teacherId: data.teacherId ?? "",
          filId: data.filId ?? null,
          mode: data.mode ?? "nouveau",
          objet: data.objet ?? "",
          destinataires: data.destinataires ?? "[]",
          copie: data.copie ?? "[]",
          copieCachee: data.copieCachee ?? "[]",
          corpsHtml: data.corpsHtml ?? "",
          piecesJointes: data.piecesJointes ?? "[]",
          supprimeLe: data.supprimeLe ?? null,
          createdAt: now,
          updatedAt: now,
        };
        drafts.set(row.id, row);
        return { ...row };
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<DraftRow> }) => {
        const row = drafts.get(where.id);
        if (!row) throw new Error("introuvable");
        const next = { ...row, ...data, updatedAt: new Date() };
        drafts.set(where.id, next);
        return { ...next };
      },
      updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Partial<DraftRow> }) => {
        let count = 0;
        for (const [id, row] of drafts) {
          if (!match(row, where)) continue;
          drafts.set(id, { ...row, ...data, updatedAt: new Date() });
          count += 1;
        }
        return { count };
      },
      deleteMany: async ({ where }: { where: Record<string, unknown> }) => {
        let count = 0;
        for (const [id, row] of Array.from(drafts)) {
          if (!match(row, where)) continue;
          drafts.delete(id);
          count += 1;
        }
        return { count };
      },
      count: async ({ where }: { where?: Record<string, unknown> } = {}) =>
        Array.from(drafts.values()).filter((row) => match(row, where)).length,
    },
    fichierMessage: { findMany: async () => [] },
    envoiProgramme: { findMany: async () => [] },
    teacher: { findUnique: async () => null },
    conversation: { findMany: async () => [] },
    teacherSession: { findUnique: async () => null },
    student: { findUnique: async () => null },
  };

  const auth = {
    teacherId: "teacher_a" as string | null,
    studentId: null as string | null,
  };

  return { drafts, db, auth };
});

vi.mock("@/lib/db", () => ({ db: mock.db }));
vi.mock("@/lib/teacher-session", () => ({
  getCurrentTeacher: async () =>
    mock.auth.teacherId
      ? { id: mock.auth.teacherId, firstName: "Awa", lastName: "Test" }
      : null,
}));
vi.mock("@/lib/session", () => ({
  getCurrentStudent: async () =>
    mock.auth.studentId
      ? { id: mock.auth.studentId, firstName: "Étudiant", lastName: "Test" }
      : null,
}));
vi.mock("@/features/encadrement/server/messaging-service", () => ({
  getUnreadCounter: async () => 0,
}));
vi.mock("@/features/encadrement/server/notifications", () => ({
  getTeacherUnreadCount: async () => 0,
  createTeacherNotification: async () => {},
}));
vi.mock("@/features/encadrement/server/events", () => ({
  publish: () => {},
}));

import { GET as getBrouillons } from "@/app/api/v1/messages/brouillons/route";
import {
  DELETE as deleteBrouillon,
  GET as getBrouillon,
  PUT as putBrouillon,
} from "@/app/api/v1/messages/brouillons/[id]/route";
import { POST as restaurer } from "@/app/api/v1/messages/brouillons/[id]/restaurer/route";
import { POST as suppression } from "@/app/api/v1/messages/brouillons/suppression/route";
import { GET as getDossiers } from "@/app/api/v1/messages/dossiers/route";

function seed(partial: Partial<DraftRow> & { id: string }): DraftRow {
  const now = new Date();
  const row: DraftRow = {
    teacherId: "teacher_a",
    filId: null,
    mode: "nouveau",
    objet: "",
    destinataires: "[]",
    copie: "[]",
    copieCachee: "[]",
    corpsHtml: "",
    piecesJointes: "[]",
    supprimeLe: null,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
  mock.drafts.set(row.id, row);
  return row;
}

function req(url: string, init?: RequestInit): Request {
  return new Request(`http://localhost${url}`, init);
}

function ctx(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  mock.drafts.clear();
  mock.auth.teacherId = "teacher_a";
  mock.auth.studentId = null;
});

describe("estBrouillonVide", () => {
  it("reconnaît un brouillon vide, y compris avec des espaces ou un HTML vide", () => {
    expect(estBrouillonVide({})).toBe(true);
    expect(estBrouillonVide({ objet: "   ", corps_html: "  " })).toBe(true);
    expect(estBrouillonVide({ corps_html: "<p><br></p>" })).toBe(true);
    expect(estBrouillonVide({ corps_html: "<p>&nbsp;</p>" })).toBe(true);
    expect(estBrouillonVide({ a: [], cc: [], cci: [], pieces_jointes: [] })).toBe(true);
    expect(estBrouillonVide({ destinataires: "[]", piecesJointes: "[]" })).toBe(true);
  });

  it("n'est pas vide dès qu'il contient un destinataire, un objet, du texte ou une pièce jointe", () => {
    expect(estBrouillonVide({ a: [{ id: "p1", nom: "Awa" }] })).toBe(false);
    expect(estBrouillonVide({ destinataires: '[{"id":"p1","nom":"Awa"}]' })).toBe(false);
    expect(estBrouillonVide({ objet: "Point d'avancement" })).toBe(false);
    expect(estBrouillonVide({ corps_html: "<p>Bonjour</p>" })).toBe(false);
    expect(estBrouillonVide({ pieces_jointes: ["f1"] })).toBe(false);
    expect(estBrouillonVide({ piecesJointes: '[{"id":"f1","nom":"these.pdf"}]' })).toBe(false);
  });
});

describe("API brouillons", () => {
  it("GET /brouillons renvoie les brouillons actifs avec vide et les compteurs", async () => {
    seed({ id: "b_vide", teacherId: "teacher_a" });
    seed({ id: "b_texte", teacherId: "teacher_a", objet: "Compte rendu", corpsHtml: "<p>Bonjour</p>" });
    seed({ id: "b_supprime", teacherId: "teacher_a", supprimeLe: new Date() });

    const res = await getBrouillons();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      donnees: { id: string; vide: boolean }[];
      compteurs: { total: number; vides: number };
    };
    expect(body.compteurs).toEqual({ total: 2, vides: 1 });
    expect(body.donnees.map((b) => [b.id, b.vide])).toEqual(
      expect.arrayContaining([
        ["b_vide", true],
        ["b_texte", false],
      ]),
    );
    expect(body.donnees.some((b) => b.id === "b_supprime")).toBe(false);
  });

  it("DELETE supprime logiquement, répond 204 et retire des listes et compteurs", async () => {
    seed({ id: "b1", teacherId: "teacher_a", objet: "À garder", corpsHtml: "<p>ok</p>" });
    seed({ id: "b2", teacherId: "teacher_a", objet: "À supprimer", corpsHtml: "<p>ok</p>" });

    const res = await deleteBrouillon(req("/api/v1/messages/brouillons/b2", { method: "DELETE" }), ctx("b2"));
    expect(res.status).toBe(204);

    const liste = (await (await getBrouillons()).json()) as {
      donnees: { id: string }[];
      compteurs: { total: number; vides: number };
    };
    expect(liste.donnees.map((b) => b.id)).toEqual(["b1"]);
    expect(liste.compteurs.total).toBe(1);

    const dossiers = (await (await getDossiers()).json()) as {
      brouillons: number;
      dossiers: { id: string; total: number }[];
    };
    expect(dossiers.brouillons).toBe(1);
    expect(dossiers.dossiers.find((d) => d.id === "brouillons")?.total).toBe(1);
  });

  it("DELETE est idempotent (204 aussi pour un brouillon déjà supprimé)", async () => {
    seed({ id: "b1", teacherId: "teacher_a", supprimeLe: new Date() });
    const res = await deleteBrouillon(req("/api/v1/messages/brouillons/b1", { method: "DELETE" }), ctx("b1"));
    expect(res.status).toBe(204);
  });

  it("restaure dans les 10 s puis répond 410 après le délai", async () => {
    seed({ id: "b1", teacherId: "teacher_a", objet: "Récupérable", corpsHtml: "<p>ok</p>" });
    expect(
      (await deleteBrouillon(req("/api/v1/messages/brouillons/b1", { method: "DELETE" }), ctx("b1"))).status,
    ).toBe(204);

    const restaure = await restaurer(req("/api/v1/messages/brouillons/b1/restaurer", { method: "POST" }), ctx("b1"));
    expect(restaure.status).toBe(204);
    const liste = (await (await getBrouillons()).json()) as { donnees: { id: string }[] };
    expect(liste.donnees.map((b) => b.id)).toContain("b1");

    seed({ id: "b2", teacherId: "teacher_a", supprimeLe: new Date(Date.now() - 11_000) });
    const tropTard = await restaurer(req("/api/v1/messages/brouillons/b2/restaurer", { method: "POST" }), ctx("b2"));
    expect(tropTard.status).toBe(410);
  });

  it("suppression groupée : vides puis ids", async () => {
    seed({ id: "v1", teacherId: "teacher_a" });
    seed({ id: "v2", teacherId: "teacher_a", objet: "   ", corpsHtml: "<p><br></p>" });
    seed({ id: "plein", teacherId: "teacher_a", objet: "Conservé", corpsHtml: "<p>texte</p>" });

    const resVides = await suppression(
      req("/api/v1/messages/brouillons/suppression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vides: true }),
      }),
    );
    expect(resVides.status).toBe(200);
    expect(await resVides.json()).toEqual({ supprimes: 2 });
    expect(Array.from(mock.drafts.values()).filter((d) => d.supprimeLe === null).map((d) => d.id)).toEqual([
      "plein",
    ]);

    seed({ id: "cible", teacherId: "teacher_a", objet: "Cible", corpsHtml: "<p>ok</p>" });
    const resIds = await suppression(
      req("/api/v1/messages/brouillons/suppression", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: ["plein", "cible", "inconnu"] }),
      }),
    );
    expect(await resIds.json()).toEqual({ supprimes: 2 });
  });

  it("le brouillon d'un autre utilisateur répond 404", async () => {
    seed({ id: "autre", teacherId: "teacher_b", objet: "Privé", corpsHtml: "<p>secret</p>" });
    expect((await getBrouillon(req("/api/v1/messages/brouillons/autre"), ctx("autre"))).status).toBe(404);
    expect(
      (await deleteBrouillon(req("/api/v1/messages/brouillons/autre", { method: "DELETE" }), ctx("autre"))).status,
    ).toBe(404);
    expect(
      (await restaurer(req("/api/v1/messages/brouillons/autre/restaurer", { method: "POST" }), ctx("autre"))).status,
    ).toBe(404);
    expect(mock.drafts.get("autre")?.supprimeLe).toBeNull();
  });

  it("non connecté répond 401", async () => {
    mock.auth.teacherId = null;
    mock.auth.studentId = null;
    expect((await getBrouillons()).status).toBe(401);
    expect(
      (await deleteBrouillon(req("/api/v1/messages/brouillons/b1", { method: "DELETE" }), ctx("b1"))).status,
    ).toBe(401);
  });

  it("un PUT vide ne crée aucun brouillon", async () => {
    const res = await putBrouillon(
      req("/api/v1/messages/brouillons/b_vide", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ objet: "   ", corps_html: "<p><br></p>", a: [], pieces_jointes: [] }),
      }),
      ctx("b_vide"),
    );
    expect(res.status).toBe(422);
    expect(mock.drafts.has("b_vide")).toBe(false);
  });
});
