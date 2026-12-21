import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  reunionFindUnique: vi.fn(),
  reunionUpdate: vi.fn(),
  publish: vi.fn(),
  notifTeacher: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    reunionEncadrement: {
      findUnique: m.reunionFindUnique,
      update: m.reunionUpdate,
    },
  },
}));
vi.mock("@/features/encadrement/server/events", () => ({ publish: m.publish }));
vi.mock("@/features/encadrement/server/notifications", () => ({
  createTeacherNotification: m.notifTeacher,
}));
vi.mock("@/lib/notifications", () => ({ createNotification: vi.fn() }));
vi.mock("@/lib/teacher-schedule", () => ({ dateOfSlot: vi.fn() }));
vi.mock("@/lib/horaires-grid", () => ({ toIsoDate: vi.fn() }));

import { ErreurApi } from "@/features/encadrement/server/http";
import {
  repondreInvitationEnseignant,
  reunionConfirmeePourEnseignant,
} from "@/features/encadrement/server/encadrement-service";

const reunion = {
  id: "r1",
  encadrementId: "enc1",
  teacherId: "dir",
  date: "2027-01-10",
  debut: "10:00",
  fin: "11:00",
  lieuType: "salle",
  lieuLibelle: "B203",
  ordreDuJour: "Point d'avancement",
  statut: "confirmee",
  motifAnnulation: null,
  participants: JSON.stringify(["co1", "co2"]),
  reponses: JSON.stringify({}),
  createdAt: new Date("2026-12-20T09:00:00Z"),
};

async function erreurDe(promesse: Promise<unknown>): Promise<ErreurApi> {
  try {
    await promesse;
  } catch (error) {
    expect(error).toBeInstanceOf(ErreurApi);
    return error as ErreurApi;
  }
  throw new Error("ErreurApi attendue");
}

describe("réponse d'un co-encadrant invité à une réunion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.reunionFindUnique.mockResolvedValue(reunion);
  });

  it("réponse hors « confirmee » / « refusee » → 422", async () => {
    const err = await erreurDe(repondreInvitationEnseignant("co1", "r1", "ok"));
    expect(err.status).toBe(422);
    expect(m.reunionUpdate).not.toHaveBeenCalled();
  });

  it("réunion introuvable → 404", async () => {
    m.reunionFindUnique.mockResolvedValueOnce(null);
    const err = await erreurDe(repondreInvitationEnseignant("co1", "absente", "confirmee"));
    expect(err.status).toBe(404);
  });

  it("enseignant non invité → 403", async () => {
    const err = await erreurDe(repondreInvitationEnseignant("autre", "r1", "confirmee"));
    expect(err.status).toBe(403);
    expect(err.message).toContain("invité");
    expect(m.reunionUpdate).not.toHaveBeenCalled();
  });

  it("réunion annulée → 409", async () => {
    m.reunionFindUnique.mockResolvedValueOnce({ ...reunion, statut: "annulee" });
    const err = await erreurDe(repondreInvitationEnseignant("co1", "r1", "confirmee"));
    expect(err.status).toBe(409);
  });

  it("le co-encadrant qui accepte est enregistré dans reponses", async () => {
    const misAJour = { ...reunion, reponses: JSON.stringify({ co1: "confirmee" }) };
    m.reunionUpdate.mockResolvedValueOnce(misAJour);
    const view = await repondreInvitationEnseignant("co1", "r1", "confirmee");
    expect(m.reunionUpdate).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { reponses: JSON.stringify({ co1: "confirmee" }) },
    });
    expect(view.participants).toEqual(["co1", "co2"]);
    expect(reunionConfirmeePourEnseignant(misAJour, "co1")).toBe(true);
    expect(reunionConfirmeePourEnseignant(misAJour, "co2")).toBe(false);
    expect(reunionConfirmeePourEnseignant(misAJour, "dir")).toBe(true);
    expect(reunionConfirmeePourEnseignant(misAJour, "autre")).toBe(false);
  });

  it("le co-encadrant qui refuse n'est pas inscrit dans l'emploi du temps", async () => {
    const misAJour = { ...reunion, reponses: JSON.stringify({ co1: "refusee" }) };
    m.reunionUpdate.mockResolvedValueOnce(misAJour);
    await repondreInvitationEnseignant("co1", "r1", "refusee");
    expect(m.reunionUpdate).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { reponses: JSON.stringify({ co1: "refusee" }) },
    });
    expect(reunionConfirmeePourEnseignant(misAJour, "co1")).toBe(false);
  });

  it("une deuxième réponse conserve les réponses des autres participants", async () => {
    m.reunionFindUnique.mockResolvedValueOnce({
      ...reunion,
      reponses: JSON.stringify({ co1: "confirmee" }),
    });
    m.reunionUpdate.mockResolvedValueOnce({
      ...reunion,
      reponses: JSON.stringify({ co1: "confirmee", co2: "refusee" }),
    });
    await repondreInvitationEnseignant("co2", "r1", "refusee");
    expect(m.reunionUpdate).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: { reponses: JSON.stringify({ co1: "confirmee", co2: "refusee" }) },
    });
  });

  it("une réunion non confirmée n'entre pas dans l'emploi du temps", () => {
    const proposee = { ...reunion, statut: "proposee", reponses: JSON.stringify({ co1: "confirmee" }) };
    expect(reunionConfirmeePourEnseignant(proposee, "dir")).toBe(false);
    expect(reunionConfirmeePourEnseignant(proposee, "co1")).toBe(false);
  });
});
