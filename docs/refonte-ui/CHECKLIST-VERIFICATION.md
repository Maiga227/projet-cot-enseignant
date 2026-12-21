# Checklist de vérification par écran

Dernière mise à jour : 2026-12-21

## Points communs à chaque écran (375 et 430 px, Playwright WebKit iPhone)

- [ ] Aucun débordement horizontal (`scrollWidth <= innerWidth`).
- [ ] Aucun zoom involontaire (`visualViewport.scale` constant) ni décalage au focus.
- [ ] Aucune erreur console.
- [ ] En-tête fixe cohérent.
- [ ] Recherche à icône cohérente (quand l'écran en a une).
- [ ] États vide / chargement / erreur présents.
- [ ] Boutons désactivés expliqués.
- [ ] Aucun texte technique ou générique visible.
- [ ] Aucun mot coupé.
- [ ] Alignements et espacements cohérents.
- [ ] Zones tactiles ≥ 44 px.
- [ ] Contraste lisible.
- [ ] Champs ≥ 16 px.
- [ ] Couleurs institutionnelles inchangées (comparaison avec les captures « avant »).
- [ ] Tableaux : pleine largeur conservée, pas de cartes, colonnes et disposition inchangées.

## Écrans étudiante et enseignant

### Communs / connexion
- [ ] `/connexion`
- [ ] `/enseignant/connexion`

### Espace étudiant
- [ ] `/tableau-de-bord`
- [ ] `/emploi-du-temps`
- [ ] `/emploi-du-temps/[slotId]`
- [ ] `/notes`
- [ ] `/absences`
- [ ] `/documents`
- [ ] `/historique`
- [ ] `/sanctions`
- [ ] `/annonces`
- [ ] `/notifications`
- [ ] `/profil`
- [ ] `/cours`
- [ ] `/choix-filiere`
- [ ] `/support-de-cours`
- [ ] `/support-de-cours/[courseId]`

### Espace enseignant
- [ ] `/enseignant`
- [ ] `/enseignant/emploi-du-temps`
- [ ] `/enseignant/emploi-du-temps/[slotId]`
- [ ] `/enseignant/emploi-du-temps/[slotId]/appel`
- [ ] `/enseignant/emploi-du-temps/[slotId]/signalement`
- [ ] `/enseignant/enseignements`
- [ ] `/enseignant/enseignements/[assignmentId]`
- [ ] `/enseignant/notes`
- [ ] `/enseignant/notes/[evaluationId]`
- [ ] `/enseignant/profil`
- [ ] `/enseignant/notifications`
- [ ] `/enseignant/support-de-cours`
- [ ] `/enseignant/support-de-cours/[courseId]`
- [ ] `/enseignant/messages` (propriété de l'agent doctorants, vérification visuelle seulement)
- [ ] `/enseignant/encadres/*` (propriété de l'agent doctorants, vérification visuelle seulement)

## Vérifications spécifiques au lot 1

- [ ] Connexion enseignant : succès, identifiants incorrects, trop de tentatives, erreur serveur simulée, problème réseau.
- [ ] Connexion étudiante : succès, identifiants incorrects, erreur serveur simulée.
- [ ] Emploi du temps enseignant et étudiant : hors connexion, session expirée (401 → connexion), aucune grille (404), erreur serveur (5xx), réponse invalide.
- [ ] `/choix-filiere` : erreur de page et erreur d'envoi.
- [ ] Support de cours : erreur d'envoi de fichier (réseau / serveur).
