import { expect, test, type Page } from "@playwright/test";

const TEACHER_ID = process.env.E2E_TEACHER_ID ?? "";
const TEACHER_PASSWORD = process.env.E2E_TEACHER_PASSWORD ?? "";
const STUDENT_ID = process.env.E2E_STUDENT_ID ?? "";
const STUDENT_PASSWORD = process.env.E2E_STUDENT_PASSWORD ?? "";

const hasTeacher = Boolean(TEACHER_ID && TEACHER_PASSWORD);
const hasStudent = Boolean(STUDENT_ID && STUDENT_PASSWORD);

test.beforeEach(async ({}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("iphone-"), "Lot 2 : WebKit iPhone 375/430 uniquement");
});

async function login(page: Page, id: string, password: string) {
  await page.goto("/connexion");
  await page.waitForLoadState("networkidle");
  await page.locator("#identifiant").fill(id);
  await page.locator("#motDePasse").fill(password);
  await page.locator('button[type="submit"]').first().click();
}

async function champsTropPetits(page: Page) {
  return page.evaluate(() => {
    const champ = document.querySelectorAll<HTMLElement>(
      'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="file"]), select, textarea',
    );
    const trop: { size: string; tag: string }[] = [];
    for (const el of champ) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 16) trop.push({ size: `${size}px`, tag: el.outerHTML.slice(0, 120) });
    }
    return trop;
  });
}

async function verifierEcran(page: Page, route: string) {
  await page.goto(route);
  await page.waitForLoadState("networkidle");
  const trop = await champsTropPetits(page);
  expect(trop, `Champs < 16 px sur ${route}`).toEqual([]);
  const largeur = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(largeur.scrollWidth, `Débordement horizontal sur ${route}`).toBeLessThanOrEqual(largeur.innerWidth);
}

test.describe("Lot 2 — champs à 16 px sur iPhone", () => {
  test("viewport : zoom manuel désactivé sur le portail de connexion", async ({ page }) => {
    await page.goto("/connexion");
    const meta = await page.locator('meta[name="viewport"]').getAttribute("content");
    expect(meta).toContain("width=device-width");
    expect(meta).toContain("maximum-scale=1");
    expect(meta).toContain("user-scalable=no");
    expect(meta).toContain("viewport-fit=cover");
  });

  test("étudiant : champs de 16 px sur les écrans principaux", async ({ page }) => {
    test.skip(!hasStudent, "Identifiants E2E étudiant absents");
    await login(page, STUDENT_ID, STUDENT_PASSWORD);
    await expect(page).toHaveURL(/\/tableau-de-bord/);
    for (const route of ["/emploi-du-temps", "/absences", "/profil", "/choix-filiere", "/documents"]) {
      await verifierEcran(page, route);
    }
  });

  test("enseignant : champs de 16 px sur les écrans principaux", async ({ page }) => {
    test.skip(!hasTeacher, "Identifiants E2E enseignant absents");
    await login(page, TEACHER_ID, TEACHER_PASSWORD);
    await expect(page).toHaveURL(/\/enseignant$/);
    for (const route of [
      "/enseignant/emploi-du-temps",
      "/enseignant/messages/nouveau",
      "/enseignant/profil",
    ]) {
      await verifierEcran(page, route);
    }
  });

  test("connexion : champs de 16 px", async ({ page }) => {
    await page.goto("/connexion");
    await page.waitForLoadState("networkidle");
    const trop = await champsTropPetits(page);
    expect(trop).toEqual([]);
  });
});
