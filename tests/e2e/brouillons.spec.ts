import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";

process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";
const prisma = new PrismaClient();
const PREFIX = "e2e_brouillon_";
const teachers: string[] = [];
const students: string[] = [];
const baseURL = process.env.BASE_URL || "http://localhost:3000";

function suffix(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function creerEnseignant(): Promise<{ id: string; token: string }> {
  const s = suffix();
  const teacher = await prisma.teacher.create({
    data: {
      teacherNumber: `E2E_BR_${s}`,
      firstName: "Test",
      lastName: "Brouillons",
      email: `e2e_brouillons_${s}@example.test`,
      passwordHash: "x",
    },
  });
  const token = randomBytes(24).toString("base64url");
  await prisma.teacherSession.create({
    data: {
      teacherId: teacher.id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 3600_000),
    },
  });
  teachers.push(teacher.id);
  return { id: teacher.id, token };
}

async function creerEtudiant(): Promise<string> {
  const s = suffix();
  const student = await prisma.student.create({
    data: {
      studentNumber: `E2E_ETU_${s}`,
      firstName: "Test",
      lastName: "Brouillons",
      email: `e2e_etu_${s}@example.test`,
      passwordHash: "x",
      program: "Doctorat",
      level: "Doctorat",
      group: "G1",
      enrollmentStatus: "INSCRIT",
      startYear: "2024",
    },
  });
  students.push(student.id);
  return student.id;
}

async function creerBrouillon(
  teacherId: string,
  data: { objet?: string; corpsHtml?: string; destinataires?: unknown[] } = {},
): Promise<string> {
  const id = `${PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  await prisma.brouillonMessage.create({
    data: {
      id,
      teacherId,
      mode: "nouveau",
      objet: data.objet ?? "",
      destinataires: JSON.stringify(data.destinataires ?? []),
      copie: "[]",
      copieCachee: "[]",
      corpsHtml: data.corpsHtml ?? "",
      piecesJointes: "[]",
    },
  });
  return id;
}

async function seConnecter(page: import("@playwright/test").Page, token: string) {
  await page.context().addCookies([
    { name: "uconnect_teacher_session", value: token, url: baseURL },
  ]);
}

async function aller(page: import("@playwright/test").Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

test.afterEach(async () => {
  for (const id of teachers.splice(0)) {
    await prisma.brouillonMessage.deleteMany({ where: { teacherId: id } });
    await prisma.teacherSession.deleteMany({ where: { teacherId: id } });
    await prisma.teacher.deleteMany({ where: { id } });
  }
  for (const id of students.splice(0)) {
    await prisma.brouillonMessage.deleteMany({ where: { teacherId: `etudiant:${id}` } });
    await prisma.student.deleteMany({ where: { id } });
  }
});

test.afterAll(async () => {
  await prisma.$disconnect();
});

test("menu ⋯ : clavier, suppression, annulation et ouverture du brouillon", async ({ page }) => {
  const { id: teacherId, token } = await creerEnseignant();
  const brouillonId = await creerBrouillon(teacherId, {
    objet: "Brouillon à supprimer",
    corpsHtml: "<p>Bonjour</p>",
    destinataires: [{ id: "p_awa", nom: "Aïcha Saley", initiales: "AS", role: "encadre" }],
  });
  await seConnecter(page, token);
  await aller(page, "/enseignant/messages/brouillons");
  await expect(page.getByRole("heading", { name: "Brouillons" })).toBeVisible();
  const row = page.locator(".mailDraftRow");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("À : Aïcha Saley");
  await expect(row).toContainText("Brouillon à supprimer");

  const trigger = page.getByRole("button", { name: "Actions du brouillon à Aïcha Saley" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "Actions du brouillon à Aïcha Saley" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Ouvrir le brouillon" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem", { name: "Supprimer" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await menu.getByRole("menuitem", { name: "Supprimer" }).click();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "Brouillon supprimé" })).toBeVisible();
  const annuler = page.getByRole("button", { name: "Annuler" });
  await expect(annuler).toBeVisible();
  const listeApresSuppression = await (await page.request.get("/api/v1/messages/brouillons")).json();
  expect(listeApresSuppression.compteurs).toEqual({ total: 0, vides: 0 });

  await annuler.click();
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Brouillon à supprimer");

  await row.locator(".mailDraftLink").click();
  await page.waitForURL(new RegExp(`/enseignant/messages/nouveau\\?brouillon=${brouillonId}`));
  await expect(page.locator(".mailObjetInput")).toHaveValue("Brouillon à supprimer");
  await expect(page.locator(".mailEditor")).toContainText("Bonjour");
});

test("bandeau des vides, confirmation et nettoyage", async ({ page }) => {
  const { id: teacherId, token } = await creerEnseignant();
  await creerBrouillon(teacherId, { objet: "   ", corpsHtml: "<p><br></p>" });
  await creerBrouillon(teacherId, { corpsHtml: "   " });
  await creerBrouillon(teacherId, {
    objet: "Brouillon conservé",
    corpsHtml: "<p>Texte</p>",
    destinataires: [{ id: "p_awa", nom: "Aïcha Saley", initiales: "AS", role: "encadre" }],
  });
  await seConnecter(page, token);
  await aller(page, "/enseignant/messages/brouillons");

  await expect(page.locator(".mailSubtitle")).toHaveText("3 brouillons · 2 vides");
  const bandeau = page.locator(".mailDraftCleanup");
  await expect(bandeau).toContainText("2 brouillons vides");
  await page.getByRole("button", { name: "Les supprimer" }).click();
  const dialog = page.getByRole("dialog", { name: "Supprimer 2 brouillons vides ?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Cette action est définitive.");
  await expect(dialog.getByRole("button", { name: "Annuler" })).toBeFocused();

  await dialog.getByRole("button", { name: "Supprimer" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "2 brouillons supprimés" })).toBeVisible();
  await expect(page.locator(".mailDraftCleanup")).toHaveCount(0);
  await expect(page.locator(".mailSubtitle")).toHaveText("1 brouillon");
  await expect(page.locator(".mailDraftRow")).toHaveCount(1);
  await expect(page.locator(".mailDraftRow")).toContainText("Brouillon conservé");
});

test("dernier brouillon supprimé affiche l'état vide", async ({ page }) => {
  const { id: teacherId, token } = await creerEnseignant();
  await creerBrouillon(teacherId, {
    objet: "Dernier brouillon",
    corpsHtml: "<p>À supprimer</p>",
    destinataires: [{ id: "p_awa", nom: "Aïcha Saley", initiales: "AS", role: "encadre" }],
  });
  await seConnecter(page, token);
  await aller(page, "/enseignant/messages/brouillons");
  await page.getByRole("button", { name: "Actions du brouillon à Aïcha Saley" }).click();
  await page.getByRole("menuitem", { name: "Supprimer" }).click();
  await expect(page.locator(".mailDraftRow")).toHaveCount(0);
  await expect(page.locator(".mailEmpty")).toContainText("Aucun brouillon");
});

test("aucun débordement horizontal à 390, 1008 et 1456 px", async ({ page }) => {
  const { id: teacherId, token } = await creerEnseignant();
  await creerBrouillon(teacherId, { corpsHtml: "   " });
  await creerBrouillon(teacherId, {
    objet: "Re : Rapport d'avancement — exemple de message long (démo)",
    corpsHtml: "<p>Bonjour, voici mes remarques sur la section.</p>",
    destinataires: [{ id: "p_fatou", nom: "Fatouma Boubacar", initiales: "FB", role: "encadre" }],
  });
  await creerBrouillon(teacherId, {
    objet: "Re : Chapitre 2 — version 3 à relire",
    corpsHtml: "<p>Je vous renvoie mes commentaires en pièce.</p>",
    destinataires: [
      { id: "p_fatou", nom: "Fatouma Boubacar", initiales: "FB", role: "encadre" },
      { id: "p_awa", nom: "Aïcha Saley", initiales: "AS", role: "encadre" },
    ],
  });
  await seConnecter(page, token);
  for (const width of [390, 1008, 1456]) {
    await page.setViewportSize({ width, height: 900 });
    await aller(page, "/enseignant/messages/brouillons");
    await expect(page.locator(".mailDraftRow")).toHaveCount(3);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.scrollingElement?.scrollWidth ?? 0,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
    await page.screenshot({ path: `captures/brouillons-${width}.png`, fullPage: false });
  }
});

test("espace doctorant : la liste des brouillons fonctionne aussi", async ({ page }) => {
  const studentId = await creerEtudiant();
  await creerBrouillon(`etudiant:${studentId}`, {
    objet: "Brouillon doctorant",
    corpsHtml: "<p>Contenu doctorant</p>",
    destinataires: [{ id: "p_ens", nom: "Moussa Garba", initiales: "MG", role: "enseignant" }],
  });
  await page.context().addCookies([
    { name: "schoolapp_student", value: studentId, url: baseURL },
  ]);
  await aller(page, "/doctorant/messages/brouillons");
  await expect(page.getByRole("heading", { name: "Brouillons" })).toBeVisible();
  await expect(page.locator(".mailDraftRow")).toContainText("Brouillon doctorant");
});

test("composition : rien saisi ne crée pas de brouillon, tout effacer le supprime", async ({ page }) => {
  const { id: teacherId, token } = await creerEnseignant();
  await seConnecter(page, token);
  await page.setViewportSize({ width: 390, height: 844 });

  await aller(page, "/enseignant/messages/nouveau");
  await page.locator(".mailBarBtn").click();
  await page.waitForURL(/\/enseignant\/messages\/reception/);
  let liste = await (await page.request.get("/api/v1/messages/brouillons")).json();
  expect(liste.compteurs.total).toBe(0);

  await aller(page, "/enseignant/messages/nouveau");
  await page.locator(".mailEditor").click();
  await page.keyboard.type("Bonjour test brouillon");
  await page.locator(".mailBarBtn").click();
  await page.waitForURL(/\/enseignant\/messages\/reception/);
  liste = await (await page.request.get("/api/v1/messages/brouillons")).json();
  expect(liste.compteurs.total).toBe(1);
  const brouillonId = liste.donnees[0].id as string;

  await aller(page, `/enseignant/messages/nouveau?brouillon=${brouillonId}`);
  await expect(page.locator(".mailEditor")).toContainText("Bonjour test brouillon");
  await page.locator(".mailEditor").click();
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await page.locator(".mailBarBtn").click();
  await page.waitForURL(/\/enseignant\/messages\/reception/);
  liste = await (await page.request.get("/api/v1/messages/brouillons")).json();
  expect(liste.compteurs.total).toBe(0);

  // Un brouillon vide déjà présent n'est pas supprimé si on l'ouvre puis le ferme sans modification.
  const videId = await creerBrouillon(teacherId, {});
  await aller(page, `/enseignant/messages/nouveau?brouillon=${videId}`);
  await page.locator(".mailBarBtn").click();
  await page.waitForURL(/\/enseignant\/messages\/reception/);
  liste = await (await page.request.get("/api/v1/messages/brouillons")).json();
  expect(liste.donnees.some((b: { id: string }) => b.id === videId)).toBe(true);
});

test("hors connexion et échec serveur : suppression désactivée, ligne restaurée avec Réessayer", async ({ page }) => {
  const { id: teacherId, token } = await creerEnseignant();
  await creerBrouillon(teacherId, {
    objet: "Brouillon réseau",
    corpsHtml: "<p>Test</p>",
    destinataires: [{ id: "p_awa", nom: "Aïcha Saley", initiales: "AS", role: "encadre" }],
  });
  await seConnecter(page, token);
  await aller(page, "/enseignant/messages/brouillons");

  await page.context().setOffline(true);
  await page.getByRole("button", { name: "Actions du brouillon à Aïcha Saley" }).click();
  await expect(page.getByRole("menuitem", { name: "Supprimer" })).toBeDisabled();
  await expect(page.getByText("Connexion requise pour supprimer")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.context().setOffline(false);

  let echecs = 0;
  await page.route("**/api/v1/messages/brouillons/*", async (route) => {
    if (route.request().method() === "DELETE" && echecs === 0) {
      echecs += 1;
      await route.abort("failed");
      return;
    }
    await route.continue();
  });
  await page.getByRole("button", { name: "Actions du brouillon à Aïcha Saley" }).click();
  await page.getByRole("menuitem", { name: "Supprimer" }).click();
  await expect(page.locator(".mailDraftRow")).toHaveCount(1);
  await expect(page.getByRole("status").filter({ hasText: "Suppression impossible" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Réessayer" })).toBeVisible();
});
