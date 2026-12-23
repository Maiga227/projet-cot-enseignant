import { test, expect } from "@playwright/test";

const STUDENT_ID = process.env.E2E_STUDENT_ID || "";
const STUDENT_PASSWORD = process.env.E2E_STUDENT_PASSWORD || "";
const TEACHER_ID = process.env.E2E_TEACHER_ID || "";
const TEACHER_PASSWORD = process.env.E2E_TEACHER_PASSWORD || "";

type Screen = { route: string; as: "student" | "teacher" };

const STUDENT_SCREENS: Screen[] = [
  { route: "/tableau-de-bord", as: "student" },
  { route: "/notes", as: "student" },
  { route: "/absences", as: "student" },
  { route: "/annonces", as: "student" },
  { route: "/cours", as: "student" },
  { route: "/documents", as: "student" },
  { route: "/emploi-du-temps", as: "student" },
  { route: "/historique", as: "student" },
  { route: "/choix-filiere", as: "student" },
  { route: "/notifications", as: "student" },
  { route: "/profil", as: "student" },
  { route: "/sanctions", as: "student" },
  { route: "/support-de-cours", as: "student" },
];

const TEACHER_SCREENS: Screen[] = [
  { route: "/enseignant", as: "teacher" },
  { route: "/enseignant/emploi-du-temps", as: "teacher" },
  { route: "/enseignant/enseignements", as: "teacher" },
  { route: "/enseignant/notes", as: "teacher" },
  { route: "/enseignant/notes/demo-eval-01", as: "teacher" },
  { route: "/enseignant/support-de-cours", as: "teacher" },
  { route: "/enseignant/encadres", as: "teacher" },
  { route: "/enseignant/notifications", as: "teacher" },
  { route: "/enseignant/profil", as: "teacher" },
  { route: "/enseignant/messages", as: "teacher" },
  { route: "/enseignant/messages/nouveau", as: "teacher" },
];

// Routes dynamiques sans identifiant connu dans cette base : test ignoré avec explication.
const SKIPPED_SCREENS: { route: string; reason: string }[] = [
  { route: "/enseignant/emploi-du-temps/[slotId]", reason: "Identifiant de créneau inconnu pour cette base." },
  { route: "/enseignant/emploi-du-temps/[slotId]/appel", reason: "Identifiant de créneau inconnu." },
  { route: "/enseignant/emploi-du-temps/[slotId]/signalement", reason: "Identifiant de créneau inconnu." },
  { route: "/enseignant/enseignements/[assignmentId]", reason: "Identifiant d'affectation inconnu." },
  { route: "/enseignant/support-de-cours/[courseId]", reason: "Identifiant de cours inconnu." },
  { route: "/enseignant/encadres/[id]", reason: "Identifiant d'encadré inconnu." },
  { route: "/enseignant/encadres/[id]/documents", reason: "Identifiant d'encadré inconnu." },
  { route: "/enseignant/encadres/[id]/reunions/nouvelle", reason: "Identifiant d'encadré inconnu." },
  { route: "/enseignant/messages/[dossier]", reason: "Identifiant de dossier dépendant des données." },
  { route: "/enseignant/messages/[dossier]/[correspondantId]", reason: "Identifiants dépendants des données." },
  { route: "/enseignant/messages/fil/[filId]", reason: "Identifiant de fil dépendant des données." },
  { route: "/enseignant/messages/fil/[filId]/repondre", reason: "Identifiant de fil dépendant des données." },
  { route: "/support-de-cours/[courseId]", reason: "Identifiant de cours inconnu côté étudiant." },
];

async function login(page: any, as: "student" | "teacher") {
  const id = as === "student" ? STUDENT_ID : TEACHER_ID;
  const pwd = as === "student" ? STUDENT_PASSWORD : TEACHER_PASSWORD;
  if (!id || !pwd) throw new Error(`Identifiants manquants pour ${as}`);
  await page.goto("/connexion");
  await page.waitForSelector('input[name="identifiant"]', { state: 'attached', timeout: 30_000 });
  await page.fill('input[name="identifiant"]', id);
  await page.fill('input[name="motDePasse"]', pwd);
  await page.click('button[type="submit"]');
  await page.waitForURL(as === "teacher" ? /\/enseignant/ : /\/tableau-de-bord|\/accueil/, { timeout: 15_000 });
}

for (const screen of [...STUDENT_SCREENS, ...TEACHER_SCREENS]) {
  test(`${screen.route} — pas de débordement horizontal`, async ({ page }) => {
    const errors: string[] = [];
    // 404 métier attendu : aucune grille horaire définie pour la semaine.
    let grilleSansDonnees = false;
    page.on("response", (r) => {
      if (r.status() === 404 && r.url().includes("/api/v1/horaires/grille")) grilleSansDonnees = true;
    });
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const texte = m.text();
      if (grilleSansDonnees && /status of 404/.test(texte)) return;
      errors.push(texte);
    });
    page.on("pageerror", (e) => errors.push(e.message));

    await login(page, screen.as);
    await page.goto(screen.route);
    await page.waitForLoadState("networkidle");

    const overflow = await page.evaluate(() => {
      const se = document.scrollingElement || document.documentElement;
      return { scrollWidth: se.scrollWidth, innerWidth: window.innerWidth };
    });
    expect(overflow.scrollWidth, `scrollWidth ${overflow.scrollWidth} > innerWidth ${overflow.innerWidth}`).toBeLessThanOrEqual(overflow.innerWidth + 1);

    // Actions principales : la page s'est rendue sans erreur fatale.
    await expect(page.locator("main, [role='main'], body").first()).toBeVisible();

    // Erreurs console : échec si présentes (défaut connu documenté sinon).
    expect(errors, `Erreurs console sur ${screen.route}`).toEqual([]);
  });
}

for (const s of SKIPPED_SCREENS) {
  test.skip(`${s.route} — pas de débordement horizontal (${s.reason})`, async () => {});
}
