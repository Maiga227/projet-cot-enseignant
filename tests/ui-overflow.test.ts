// Filet de sécurité visuel (Phase 2).
//
// Vérifie, pour chaque écran des espaces étudiant et enseignant, à 375 et
// 430 px : pas de débordement horizontal (scrollWidth <= innerWidth), pas
// d'erreur console, actions principales présentes.
//
// Exécution automatique non disponible dans ce projet (pas de Playwright ni
// de Puppeteer installés). Ces tests sont donc déclarés en `it.todo` et
// servent de checklist traçable. Proposition : installer Playwright en
// dépendance de développement (avec accord) pour les activer.

import { describe, it } from "vitest";

const ECRANS_ETUDIANT = [
  "/tableau-de-bord",
  "/notes",
  "/absences",
  "/annonces",
  "/cours",
  "/documents",
  "/emploi-du-temps",
  "/historique",
  "/choix-filiere",
  "/notifications",
  "/profil",
  "/sanctions",
  "/support-de-cours",
  "/support-de-cours/[courseId]",
];

const ECRANS_ENSEIGNANT = [
  "/enseignant",
  "/enseignant/emploi-du-temps",
  "/enseignant/emploi-du-temps/[slotId]",
  "/enseignant/emploi-du-temps/[slotId]/appel",
  "/enseignant/emploi-du-temps/[slotId]/signalement",
  "/enseignant/enseignements",
  "/enseignant/enseignements/[assignmentId]",
  "/enseignant/notes",
  "/enseignant/notes/[evaluationId]",
  "/enseignant/support-de-cours",
  "/enseignant/support-de-cours/[courseId]",
  "/enseignant/encadres",
  "/enseignant/encadres/[id]",
  "/enseignant/encadres/[id]/documents",
  "/enseignant/encadres/[id]/reunions/nouvelle",
  "/enseignant/notifications",
  "/enseignant/profil",
  "/enseignant/messages",
  "/enseignant/messages/[dossier]",
  "/enseignant/messages/[dossier]/[correspondantId]",
  "/enseignant/messages/fil/[filId]",
  "/enseignant/messages/fil/[filId]/repondre",
  "/enseignant/messages/nouveau",
];

function ecrans(nom: string, liste: string[]) {
  describe(nom, () => {
    for (const route of liste) {
      it.todo(`${route} — pas de débordement horizontal à 375 px`);
      it.todo(`${route} — pas de débordement horizontal à 430 px`);
      it.todo(`${route} — pas d'erreur console à 375 px`);
      it.todo(`${route} — pas d'erreur console à 430 px`);
      it.todo(`${route} — actions principales présentes à 375 et 430 px`);
    }
  });
}

ecrans("Espace étudiant", ECRANS_ETUDIANT);
ecrans("Espace enseignant", ECRANS_ENSEIGNANT);
ecrans("Authentification", ["/connexion", "/enseignant/connexion", "/inscription"]);
