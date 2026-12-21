/**
 * Espace doctorant — moteur de capacités partagé serveur/client.
 * Règle : on ne teste jamais « si doctorant » dans les composants ;
 * les menus et les actions lisent les capacités effectives.
 */

export type TypeAffectation = "TD" | "TP";
export type StatutAffectation = "active" | "a_venir" | "terminee" | "revoquee";

export type AffectationView = {
  id: string;
  ue: string;
  ueTitre: string;
  type: TypeAffectation;
  groupes: string[];
  responsable: { id: string; nom: string };
  du: string;
  au: string;
  statut: StatutAffectation;
};

export type SeanceAffecteeView = {
  id: string;
  ue: string;
  ueTitre: string;
  role: "charge_td" | "charge_tp" | "surveillant";
  roleLabel: string;
  jour: string;
  debut: string;
  fin: string;
  salle: string;
  groupe: string | null;
  date?: string | null;
};

export type SurveillanceView = {
  id: string;
  intitule: string;
  ue: string;
  ueTitre: string;
  date: string;
  debut: string;
  fin: string;
  salle: string;
  effectif: number;
  surveillants: string[];
  consignes: string;
};

export type CapaciteId =
  | "seances.voir"
  | "appel.faire"
  | "seance.valider_effectuee"
  | "seance.signaler_changement"
  | "supports.deposer"
  | "notes.enregistrer"
  | "notes.soumettre"
  | "examens.surveiller"
  | "ue.voir_liste_etudiants"
  | "encadrement.lire"
  | "encadrement.ecrire"
  | "ma_these.acceder"
  | "messagerie.utiliser";

export type PerimetreCapacite = {
  ue?: string[];
  type?: TypeAffectation;
  groupes?: string[];
};

export type Capacite = {
  id: CapaciteId;
  perimetre: PerimetreCapacite;
};

/** Capacités d'un doctorant, dérivées uniquement de ses affectations et surveillances. */
export function capacitesDoctorant(
  affectations: AffectationView[],
  surveillances: SurveillanceView[],
): Capacite[] {
  const actives = affectations.filter((a) => a.statut === "active" || a.statut === "a_venir");
  const caps: Capacite[] = [{ id: "ma_these.acceder", perimetre: {} }];
  caps.push({ id: "messagerie.utiliser", perimetre: {} });
  if (actives.length > 0) {
    caps.push({
      id: "seances.voir",
      perimetre: { ue: [...new Set(actives.map((a) => a.ue))] },
    });
    caps.push({ id: "appel.faire", perimetre: { ue: [...new Set(actives.map((a) => a.ue))] } });
    caps.push({ id: "seance.valider_effectuee", perimetre: { ue: [...new Set(actives.map((a) => a.ue))] } });
    caps.push({ id: "seance.signaler_changement", perimetre: { ue: [...new Set(actives.map((a) => a.ue))] } });
    caps.push({
      id: "supports.deposer",
      perimetre: { ue: [...new Set(actives.map((a) => a.ue))] },
    });
    caps.push({
      id: "ue.voir_liste_etudiants",
      perimetre: {
        ue: [...new Set(actives.map((a) => a.ue))],
        groupes: [...new Set(actives.flatMap((a) => a.groupes))],
      },
    });
  }
  const tp = actives.filter((a) => a.type === "TP");
  if (tp.length > 0) {
    caps.push({
      id: "notes.enregistrer",
      perimetre: {
        ue: [...new Set(tp.map((a) => a.ue))],
        type: "TP",
        groupes: [...new Set(tp.flatMap((a) => a.groupes))],
      },
    });
  }
  if (surveillances.length > 0) {
    caps.push({ id: "examens.surveiller", perimetre: {} });
  }
  return caps;
}

/** Capacités d'un enseignant titulaire (rappel de la matrice). */
export function capacitesEnseignant(): Capacite[] {
  return [
    { id: "seances.voir", perimetre: {} },
    { id: "appel.faire", perimetre: {} },
    { id: "seance.valider_effectuee", perimetre: {} },
    { id: "seance.signaler_changement", perimetre: {} },
    { id: "supports.deposer", perimetre: {} },
    { id: "notes.enregistrer", perimetre: {} },
    { id: "notes.soumettre", perimetre: {} },
    { id: "ue.voir_liste_etudiants", perimetre: {} },
    { id: "encadrement.lire", perimetre: {} },
    { id: "encadrement.ecrire", perimetre: {} },
    { id: "messagerie.utiliser", perimetre: {} },
  ];
}

export type ContextePeut = { ue?: string | null; type?: string | null; groupe?: string | null };

/** Vrai si la capacité est accordée, et si le périmètre fourni est couvert. */
export function peut(
  capacites: Capacite[],
  id: CapaciteId,
  contexte: ContextePeut = {},
  options: { portee?: "surveillance" } = {},
): boolean {
  if (options.portee === "surveillance") {
    // Un encadré ne surveille que s'il a une surveillance affectée : la
    // capacité `examens.surveiller` ne vient jamais d'un TP/TD.
    return capacites.some((c) => c.id === "examens.surveiller");
  }
  const cap = capacites.find((c) => c.id === id);
  if (!cap) return false;
  const p = cap.perimetre;
  if (p.ue?.length && contexte.ue && !p.ue.includes(contexte.ue)) return false;
  if (p.type && contexte.type && p.type !== contexte.type) return false;
  if (p.groupes?.length && contexte.groupe && !p.groupes.includes(contexte.groupe)) return false;
  return true;
}

export type EntreeMenu = {
  href: string;
  label: string;
  icone:
    | "tableau"
    | "profil"
    | "enseignements"
    | "emploi-du-temps"
    | "notes"
    | "support"
    | "surveillances"
    | "encadres"
    | "messagerie";
  badge?: "messages";
};

/** Menu de l'Espace doctorant, construit uniquement depuis les capacités (§4). */
export function menuDoctorant(capacites: Capacite[]): EntreeMenu[] {
  const menu: EntreeMenu[] = [
    { href: "/doctorant", label: "Tableau de bord", icone: "tableau" },
    { href: "/doctorant/profil", label: "Mon profil", icone: "profil" },
  ];
  const aAffectation = peut(capacites, "seances.voir");
  if (aAffectation) {
    menu.push({ href: "/doctorant/affectations", label: "Mes affectations", icone: "enseignements" });
  }
  menu.push({ href: "/doctorant/emploi-du-temps", label: "Emploi du temps", icone: "emploi-du-temps" });
  if (peut(capacites, "notes.enregistrer", { type: "TP" })) {
    menu.push({ href: "/doctorant/notes", label: "Notes et évaluations", icone: "notes" });
  }
  if (aAffectation) {
    menu.push({ href: "/doctorant/support-de-cours", label: "Support de cours", icone: "support" });
  }
  if (peut(capacites, "examens.surveiller", {}, { portee: "surveillance" })) {
    menu.push({ href: "/doctorant/surveillances", label: "Surveillances", icone: "surveillances" });
  }
  menu.push({ href: "/doctorant/ma-these", label: "Ma thèse", icone: "encadres" });
  menu.push({ href: "/doctorant/messages", label: "Messagerie", icone: "messagerie", badge: "messages" });
  return menu;
}

/** Niveau « Doctorat 2 » → étiquette « Doctorat · D2 ». */
export function niveauTag(niveau: string): string {
  const m = niveau.match(/^doctorat\s*(\d+)/i);
  if (m) return `Doctorat · D${m[1]}`;
  return niveau;
}
