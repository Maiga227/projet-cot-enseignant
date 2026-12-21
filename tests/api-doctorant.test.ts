import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  listEncadrements: vi.fn(),
  repondreReunion: vi.fn(),
  enseignantConnecte: vi.fn(),
  acteurConnecte: vi.fn(),
  doctorantConnecteApi: vi.fn(),
  repondreReunionDoctorant: vi.fn(),
  signalerIncident: vi.fn(),
}));

vi.mock("@/features/encadrement/server/encadrement-service", () => ({
  listEncadrements: m.listEncadrements,
  repondreReunion: m.repondreReunion,
}));
vi.mock("@/features/encadrement/server/auth-route", () => ({
  acteurConnecte: m.acteurConnecte,
  enseignantConnecte: m.enseignantConnecte,
}));
vi.mock("@/features/doctorant/server/auth-route", () => ({
  doctorantConnecteApi: m.doctorantConnecteApi,
}));
vi.mock("@/features/doctorant/server/moi", () => ({
  repondreReunion: m.repondreReunionDoctorant,
  signalerIncident: m.signalerIncident,
}));

import { ErreurApi } from "@/features/encadrement/server/http";
import { GET as getEncadrements } from "@/app/api/v1/enseignant/encadrements/route";
import { POST as postReponse } from "@/app/api/v1/reunions/[reunionId]/reponse/route";
import { POST as postIncident } from "@/app/api/v1/surveillances/[id]/incident/route";

const reunionParams = (id = "reunion-1") => ({ params: Promise.resolve({ reunionId: id }) });

function requete(method: string, url: string, body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("API encadrements — 401 et filtre de rôle", () => {
  beforeEach(() => vi.clearAllMocks());

  it("401 sans session enseignant", async () => {
    m.enseignantConnecte.mockRejectedValueOnce(
      new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous."),
    );
    const res = await getEncadrements(requete("GET", "http://localhost/api/v1/enseignant/encadrements"));
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.erreur.code).toBe("NON_AUTHENTIFIE");
    expect(m.listEncadrements).not.toHaveBeenCalled();
  });

  it("403 si l'enseignant n'a pas le rôle demandé (service refuse)", async () => {
    m.enseignantConnecte.mockResolvedValueOnce({ id: "t1" });
    m.listEncadrements.mockRejectedValueOnce(new ErreurApi(403, "ACCES_REFUSE", "Vous n'avez pas accès à cette page."));
    const res = await getEncadrements(
      requete("GET", "http://localhost/api/v1/enseignant/encadrements?role=directeur"),
    );
    expect(res.status).toBe(403);
    expect(m.listEncadrements).toHaveBeenCalledWith("t1", expect.objectContaining({ role: "directeur" }));
  });

  it("transmet ?role=co_encadrant au service et renvoie les données", async () => {
    m.enseignantConnecte.mockResolvedValueOnce({ id: "t2" });
    m.listEncadrements.mockResolvedValueOnce({ donnees: [], page: 1, taille: 20, total: 0 });
    const res = await getEncadrements(
      requete("GET", "http://localhost/api/v1/enseignant/encadrements?role=co_encadrant&page=2&taille=10"),
    );
    expect(res.status).toBe(200);
    expect(m.listEncadrements).toHaveBeenCalledWith(
      "t2",
      expect.objectContaining({ role: "co_encadrant", page: 2, taille: 10 }),
    );
    expect(await res.json()).toEqual({ donnees: [], page: 1, taille: 20, total: 0 });
  });
});

describe("API réponse de réunion — 401, 403, 404, 422", () => {
  beforeEach(() => vi.clearAllMocks());

  it("401 sans session", async () => {
    m.acteurConnecte.mockRejectedValueOnce(new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée."));
    const res = await postReponse(requete("POST", "http://localhost/x", { reponse: "confirmee" }), reunionParams());
    expect(res.status).toBe(401);
  });

  it("étudiant : décision confirmer transmise au service doctorant", async () => {
    m.acteurConnecte.mockResolvedValueOnce({ role: "etudiant", id: "s1" });
    m.repondreReunionDoctorant.mockResolvedValueOnce({ id: "r1", statut: "confirmee", statut_label: "Confirmée" });
    const res = await postReponse(
      requete("POST", "http://localhost/x", { decision: "confirmer", motif: "ok" }),
      reunionParams("r1"),
    );
    expect(res.status).toBe(200);
    expect(m.repondreReunionDoctorant).toHaveBeenCalledWith(
      { id: "s1", level: "Doctorat" },
      "r1",
      "confirmer",
      "ok",
    );
    expect(await res.json()).toEqual({ id: "r1", reponse: "confirmee", statut_label: "Confirmée" });
  });

  it("enseignant : décision réservée à l'encadré → 403", async () => {
    m.acteurConnecte.mockResolvedValueOnce({ role: "enseignant", id: "t1" });
    const res = await postReponse(
      requete("POST", "http://localhost/x", { decision: "refuser" }),
      reunionParams("r1"),
    );
    expect(res.status).toBe(403);
    expect((await res.json()).erreur.code).toBe("ACCES_REFUSE");
    expect(m.repondreReunionDoctorant).not.toHaveBeenCalled();
  });

  it("réponse invalide → 422", async () => {
    m.acteurConnecte.mockResolvedValueOnce({ role: "etudiant", id: "s1" });
    m.repondreReunion.mockRejectedValueOnce(
      new ErreurApi(422, "VALIDATION", "La réponse doit être « confirmee » ou « refusee »."),
    );
    const res = await postReponse(requete("POST", "http://localhost/x", { reponse: "peut-etre" }), reunionParams());
    expect(res.status).toBe(422);
    expect(m.repondreReunion).toHaveBeenCalledWith("s1", "reunion-1", "peut-etre");
  });

  it("réunion introuvable → 404", async () => {
    m.acteurConnecte.mockResolvedValueOnce({ role: "etudiant", id: "s1" });
    m.repondreReunion.mockRejectedValueOnce(new ErreurApi(404, "REUNION_INTROUVABLE", "Cette réunion n'existe plus."));
    const res = await postReponse(requete("POST", "http://localhost/x", { reponse: "confirmee" }), reunionParams("absente"));
    expect(res.status).toBe(404);
    expect((await res.json()).erreur.code).toBe("REUNION_INTROUVABLE");
  });
});

describe("API incident de surveillance — 401, 403, 422, 201", () => {
  beforeEach(() => vi.clearAllMocks());

  const params = (id = "surv_31") => ({ params: Promise.resolve({ id }) });

  it("401 sans session", async () => {
    m.doctorantConnecteApi.mockRejectedValueOnce(new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée."));
    const res = await postIncident(requete("POST", "http://localhost/x", { texte: "retard" }), params());
    expect(res.status).toBe(401);
  });

  it("403 pour un compte non doctorant", async () => {
    m.doctorantConnecteApi.mockRejectedValueOnce(new ErreurApi(403, "ACCES_REFUSE", "Vous n'avez pas accès."));
    const res = await postIncident(requete("POST", "http://localhost/x", { texte: "retard" }), params());
    expect(res.status).toBe(403);
    expect((await res.json()).erreur.code).toBe("ACCES_REFUSE");
  });

  it("422 pour une pièce jointe refusée", async () => {
    m.doctorantConnecteApi.mockResolvedValueOnce({ id: "s1" });
    m.signalerIncident.mockRejectedValueOnce(
      new ErreurApi(422, "VALIDATION", "Format de pièce jointe non autorisé (PDF ou image)."),
    );
    const res = await postIncident(
      requete("POST", "http://localhost/x", { texte: "incident", piece_jointe_id: " f1 " }),
      params(),
    );
    expect(res.status).toBe(422);
    expect(m.signalerIncident).toHaveBeenCalledWith({ id: "s1" }, "surv_31", "incident", "f1");
  });

  it("201 : incident créé", async () => {
    m.doctorantConnecteApi.mockResolvedValueOnce({ id: "s1" });
    m.signalerIncident.mockResolvedValueOnce({ id: "inc_1", texte: "retard", statut: "ouvert" });
    const res = await postIncident(requete("POST", "http://localhost/x", { texte: "retard" }), params());
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ id: "inc_1", texte: "retard", statut: "ouvert" });
  });
});
