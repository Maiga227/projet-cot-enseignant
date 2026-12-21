import { describe, expect, it } from "vitest";
import { EDT_ERROR_MESSAGES, classifyEdtStatus } from "@/lib/emploi-du-temps-errors";

describe("classifyEdtStatus", () => {
  it("401 → session expirée", () => {
    expect(classifyEdtStatus(401)).toBe("session");
  });
  it("404 → aucune grille définie", () => {
    expect(classifyEdtStatus(404)).toBe("no-grid");
  });
  it("5xx → erreur serveur", () => {
    expect(classifyEdtStatus(500)).toBe("server");
    expect(classifyEdtStatus(503)).toBe("server");
  });
  it("200 → réponse exploitable", () => {
    expect(classifyEdtStatus(200)).toBe("ok");
  });
  it("304 → non modifié", () => {
    expect(classifyEdtStatus(304)).toBe("not-modified");
  });
  it("autre statut → réponse invalide", () => {
    expect(classifyEdtStatus(400)).toBe("invalid");
    expect(classifyEdtStatus(418)).toBe("invalid");
  });
});

describe("messages d'erreur de l'emploi du temps", () => {
  it("chaque cas a un message non vide et distinct", () => {
    const kinds = ["network", "session", "no-grid", "server", "invalid"] as const;
    const messages = kinds.map((k) => EDT_ERROR_MESSAGES[k]);
    for (const message of messages) expect(message.length).toBeGreaterThan(10);
    expect(new Set(messages).size).toBe(kinds.length);
  });
  it("le message 404 ne parle pas de connexion", () => {
    expect(EDT_ERROR_MESSAGES["no-grid"].toLowerCase()).not.toContain("connexion");
  });
  it("le message réseau parle de réseau", () => {
    expect(EDT_ERROR_MESSAGES.network.toLowerCase()).toContain("réseau");
  });
});
