import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { HttpCentralClient } from "@/features/doctorant/server/central-client";
import { ErreurApi } from "@/features/encadrement/server/http";

type Route = (req: IncomingMessage, body: string, res: ServerResponse) => void;
let routes: Record<string, Route> = {};
let server: ReturnType<typeof createServer>;
let base = "";

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const key = `${req.method} ${req.url?.split("?")[0] ?? ""}`;
      const handler = routes[key];
      if (!handler) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ erreur: { code: "INTROUVABLE", message: "absent" } }));
        return;
      }
      handler(req, body, res);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

describe("HttpCentralClient avec un faux serveur local", () => {
  it("erreur claire si CENTRAL_API_URL est absent", async () => {
    const client = new HttpCentralClient("");
    await expect(client.getAffectations("etu")).rejects.toMatchObject({
      status: 503,
      code: "CENTRAL_INDISPONIBLE",
      message: expect.stringContaining("CENTRAL_API_URL"),
    });
  });

  it("suit le mode http et mappe les 200", async () => {
    routes = {
      "GET /etudiants/e1/affectations": (_req, _b, res) =>
        json(res, 200, [{ id: "a1", ue: "UE1", ueTitre: "T", type: "TP", groupes: ["1"], responsable: { id: "ens", nom: "N" }, du: "2026-09-01", au: "2027-01-30", statut: "active" }]),
      "GET /evaluations/ev1": (_req, _b, res) => json(res, 200, { id: "ev1", statut: "enregistre" }),
      "POST /evaluations/ev1/soumission": (_req, body, res) => json(res, 200, { id: "ev1", statut: "soumis", recu: JSON.parse(body) }),
    };
    const client = new HttpCentralClient(base);
    expect(client.mode).toBe("http");
    const affs = await client.getAffectations("e1");
    expect(affs).toHaveLength(1);
    expect(affs[0].type).toBe("TP");
    const ev = await client.getEvaluation("ev1");
    expect(ev?.statut).toBe("enregistre");
    const soumis = await client.soumettreEvaluation("ev1", { acteurId: "t1", acteurRole: "enseignant" });
    expect(soumis.statut).toBe("soumis");
  });

  it("propage les 4xx (404 -> null pour getEvaluation, 403 conservé)", async () => {
    routes = {
      "POST /evaluations/ev1/soumission": (_req, _b, res) =>
        json(res, 403, { erreur: { code: "ACCES_REFUSE", message: "Interdit" } }),
    };
    const client = new HttpCentralClient(base);
    expect(await client.getEvaluation("inconnue")).toBeNull();
    await expect(client.soumettreEvaluation("ev1", { acteurId: "t2", acteurRole: "enseignant" })).rejects.toMatchObject({
      status: 403,
      code: "ACCES_REFUSE",
    });
  });

  it("transforme un 5xx en ErreurApi claire", async () => {
    routes = {
      "GET /enseignants/e1/surveillances": (_req, _b, res) =>
        json(res, 500, { erreur: { code: "BUG_CENTRAL", message: "Panne centrale" } }),
    };
    const client = new HttpCentralClient(base);
    await expect(client.getSurveillancesEnseignant("e1")).rejects.toMatchObject({
      status: 500,
      code: "BUG_CENTRAL",
    });
  });

  it("purge le délai dépassé (504)", async () => {
    routes = {
      "GET /etudiants/e1/surveillances": (_req, _b, res) => {
        setTimeout(() => json(res, 200, []), 300);
      },
    };
    const client = new HttpCentralClient(base, 50);
    const err = await client.getSurveillances("e1").catch((e) => e);
    expect(err).toBeInstanceOf(ErreurApi);
    expect(err.status).toBe(504);
    expect(err.code).toBe("CENTRAL_DELAI_DEPASSE");
  });
});
