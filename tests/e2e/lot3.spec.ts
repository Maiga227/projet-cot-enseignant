import { expect, test, type Page } from "@playwright/test";

const TEACHER_ID = process.env.E2E_TEACHER_ID ?? "";
const TEACHER_PASSWORD = process.env.E2E_TEACHER_PASSWORD ?? "";
const STUDENT_ID = process.env.E2E_STUDENT_ID ?? "";
const STUDENT_PASSWORD = process.env.E2E_STUDENT_PASSWORD ?? "";

const hasTeacher = Boolean(TEACHER_ID && TEACHER_PASSWORD);
const hasStudent = Boolean(STUDENT_ID && STUDENT_PASSWORD);

test.beforeEach(async ({}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("iphone-"), "Lot 3 : WebKit iPhone 375/430 uniquement");
});

async function login(page: Page, id: string, password: string) {
  await page.goto("/connexion");
  await page.waitForLoadState("networkidle");
  await page.locator("#identifiant").fill(id);
  await page.locator("#motDePasse").fill(password);
  await page.locator('button[type="submit"]').first().click();
}

test.describe("Lot 3 — épuration, écran pilote Feuille de notes", () => {
  test("enseignant : Feuille de notes sans texte technique", async ({ page }) => {
    test.skip(!hasTeacher, "Identifiants E2E enseignant absents");
    await login(page, TEACHER_ID, TEACHER_PASSWORD);
    await expect(page).toHaveURL(/\/enseignant$/);
    await page.goto("/enseignant/notes/demo-eval-01");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { name: "Feuille de notes", exact: true })).toBeVisible();
    await expect(page.getByText("ENS-06.1", { exact: false })).toHaveCount(0);
    await expect(page.getByText("Aperçu fictif", { exact: false })).toHaveCount(0);
    await expect(page.getByText("lecture seule", { exact: false })).toHaveCount(0);
    const largeur = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(largeur.scrollWidth).toBeLessThanOrEqual(largeur.innerWidth);
    await page.screenshot({
      path: `docs/refonte-ui/captures/lot3/${test.info().project.name}-feuille-de-notes.png`,
      fullPage: false,
    });
  });

  test("profils : plus de mention « lecture seule »", async ({ page }) => {
    test.skip(!hasTeacher || !hasStudent, "Identifiants E2E absents");
    await login(page, STUDENT_ID, STUDENT_PASSWORD);
    await expect(page).toHaveURL(/\/tableau-de-bord/);
    await page.goto("/profil");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("lecture seule", { exact: false })).toHaveCount(0);

    await page.context().clearCookies();
    await login(page, TEACHER_ID, TEACHER_PASSWORD);
    await expect(page).toHaveURL(/\/enseignant$/);
    await page.goto("/enseignant/profil");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("lecture seule", { exact: false })).toHaveCount(0);
  });

  test("support de cours étudiant : aide sans mention « Lecture seule »", async ({ page }) => {
    test.skip(!hasStudent, "Identifiants E2E étudiant absents");
    await login(page, STUDENT_ID, STUDENT_PASSWORD);
    await expect(page).toHaveURL(/\/tableau-de-bord/);
    await page.goto("/support-de-cours");
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Lecture seule —", { exact: false })).toHaveCount(0);
  });
});
