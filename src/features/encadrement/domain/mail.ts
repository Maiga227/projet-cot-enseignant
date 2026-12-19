/**
 * Messagerie « courrier institutionnel » (modèle Gmail) — types, constantes
 * et fonctions pures partagés entre le serveur et le client.
 */

import type { PieceJointeView } from "./types";
import { echapperHtml, sanitizeHtml } from "./sanitize";

export type MailDossierId = "reception" | "suivis" | "envoyes" | "brouillons" | "archives" | "corbeille";
export type MailLibelleId = "encadres" | "administration";
export type MailFiltre = "non_lus";
export type MailMode = "nouveau" | "repondre" | "repondre_a_tous" | "transferer";

export const DOSSIERS_MAIL: { id: MailDossierId; label: string }[] = [
  { id: "reception", label: "Réception" },
  { id: "suivis", label: "Suivis" },
  { id: "envoyes", label: "Envoyés" },
  { id: "brouillons", label: "Brouillons" },
  { id: "archives", label: "Archives" },
  { id: "corbeille", label: "Corbeille" },
];

export const LIBELLES_MAIL: { id: MailLibelleId; label: string }[] = [
  { id: "encadres", label: "Encadrés" },
  { id: "administration", label: "Administration" },
];

export const TITRES_LISTE: Record<MailDossierId | MailLibelleId, string> = {
  reception: "Réception",
  suivis: "Suivis",
  envoyes: "Envoyés",
  brouillons: "Brouillons",
  archives: "Archives",
  corbeille: "Corbeille",
  encadres: "Encadrés",
  administration: "Administration",
};

export const OBJET_MAX = 180;
export const CORPS_TEXTE_MAX = 5000;
export const CORPS_HTML_MAX = 60_000;
export const DESTINATAIRES_MAX = 20;
export const BROUILLON_CORPS_MAX = 60_000;

export const COULEURS_TEXTE: { id: string; label: string; valeur: string }[] = [
  { id: "bleu", label: "Bleu", valeur: "#1b4a8a" },
  { id: "noir", label: "Noir", valeur: "#111827" },
  { id: "rouge", label: "Rouge", valeur: "#b3261e" },
  { id: "vert", label: "Vert", valeur: "#1e6b3a" },
];

export function estDossierMail(v: unknown): v is MailDossierId {
  return typeof v === "string" && DOSSIERS_MAIL.some((d) => d.id === v);
}

export function normaliserDossier(v: string | null | undefined): MailDossierId | null {
  return estDossierMail(v) ? v : null;
}

export function estLibelleMail(v: unknown): v is MailLibelleId {
  return typeof v === "string" && LIBELLES_MAIL.some((l) => l.id === v);
}

export function normaliserLibelle(v: string | null | undefined): MailLibelleId | null {
  return estLibelleMail(v) ? v : null;
}

export function normaliserFiltre(v: string | null | undefined): MailFiltre | null {
  return v === "non_lus" ? "non_lus" : null;
}

export function normaliserMode(v: unknown): MailMode {
  return v === "repondre" || v === "repondre_a_tous" || v === "transferer" ? v : "nouveau";
}

/** « Re : objet » / « Tr : objet » sans doubler le préfixe. */
export function prefixerSujet(objet: string, mode: MailMode): string {
  const o = (objet ?? "").replace(/\s+/g, " ").trim();
  if (mode === "repondre" || mode === "repondre_a_tous") {
    if (!o) return "Re :";
    if (/^(re|ré|rép|réponse)\s*:/i.test(o)) return o;
    return `Re : ${o}`;
  }
  if (mode === "transferer") {
    if (!o) return "Tr :";
    if (/^(tr|trf|fwd|fw)\s*:/i.test(o)) return o;
    return `Tr : ${o}`;
  }
  return o;
}

/** Objet affiché d'un fil (jamais vide). */
export function objetAffichage(objet: string | null | undefined): string {
  const o = (objet ?? "").trim();
  return o || "(Sans objet)";
}

/** Paramètres d'URL conservés entre la liste et un fil. */
export type MailSelection = {
  dossier?: MailDossierId | null;
  libelle?: MailLibelleId | null;
  filtre?: MailFiltre | null;
  q?: string;
  encadrement?: string | null;
};

export function construireQsMail(sel: MailSelection): string {
  const p = new URLSearchParams();
  if (sel.libelle) {
    p.set("libelle", sel.libelle);
  } else if (sel.dossier && sel.dossier !== "reception") {
    p.set("dossier", sel.dossier);
  }
  if (sel.filtre) p.set("filtre", sel.filtre);
  if (sel.q && sel.q.trim()) p.set("q", sel.q.trim());
  if (sel.encadrement) p.set("encadrement", sel.encadrement);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function urlListeMail(sel: MailSelection, hash = ""): string {
  return `/enseignant/messages${construireQsMail(sel)}${hash}`;
}

export function urlFilMail(filId: string, sel: MailSelection): string {
  return `/enseignant/messages/${encodeURIComponent(filId)}${construireQsMail(sel)}`;
}

/** Titre de la liste courante : dossier ou libellé sélectionné. */
export function titreSelection(sel: MailSelection): string {
  if (sel.libelle) return TITRES_LISTE[sel.libelle];
  return TITRES_LISTE[sel.dossier ?? "reception"];
}

// ---------------------------------------------------------------------------
// Vues échangées entre le serveur et le client
// ---------------------------------------------------------------------------

export type MailParticipant = {
  id: string;
  nom: string;
  initiales: string;
  role: "enseignant" | "encadre" | "administration";
};

export type MailRowView = {
  id: string;
  objet: string;
  expediteur: { nom: string; initiales: string };
  apercu: string;
  date_iso: string;
  date_label: string;
  non_lu: boolean;
  non_lus: number;
  suivis: boolean;
  piece_jointe: boolean;
  nombre_messages: number;
  niveau_label: string | null;
  encadrement_id: string | null;
  type: "encadre" | "administration";
  libelles: MailLibelleId[];
  brouillon: boolean;
};

export type MailListResponse = {
  donnees: MailRowView[];
  pagination: { total: number; suivant: string | null };
  dossier: MailDossierId | null;
  libelle: MailLibelleId | null;
  filtre: MailFiltre | null;
  q: string;
  total_non_lus: number;
};

export type MailDossierCompteur = {
  id: MailDossierId;
  label: string;
  total: number;
  non_lus: number;
};

export type MailLibelleCompteur = {
  id: MailLibelleId;
  label: string;
  total: number;
  non_lus: number;
};

export type MailCounters = {
  dossiers: MailDossierCompteur[];
  libelles: MailLibelleCompteur[];
  non_lus: number;
  brouillons: number;
};

export type MailMessageView = {
  id: string;
  fil_id: string;
  objet: string;
  de: MailParticipant & { moi: boolean };
  a: MailParticipant[];
  cc: MailParticipant[];
  cci: MailParticipant[];
  corps_html: string;
  apercu: string;
  pieces_jointes: PieceJointeView[];
  envoye_le: string;
  heure_label: string;
  date_label: string;
  statut: "envoye" | "distribue" | "lu";
};

export type MailThreadView = {
  id: string;
  objet: string;
  messages: MailMessageView[];
  nombre_messages: number;
  suivis: boolean;
  dossier: MailDossierId;
  libelles: MailLibelleId[];
  niveau_label: string | null;
  encadrement_id: string | null;
  encadre_nom: string | null;
  non_lus: number;
  position: { index: number; total: number } | null;
  precedent: string | null;
  suivant: string | null;
};

export type MailComposeDe = {
  nom: string;
  sous_titre: string;
};

export type MailComposeView = {
  id: string | null;
  fil_id: string | null;
  mode: MailMode;
  de: MailComposeDe;
  a: MailParticipant[];
  cc: MailParticipant[];
  cci: MailParticipant[];
  objet: string;
  corps_html: string;
  pieces_jointes: PieceJointeView[];
  enregistre_le: string | null;
};

export type MailDirectoryItem = {
  id: string;
  nom: string;
  initiales: string;
  sous_titre: string;
  type: "encadre" | "administration";
};

export type MailDirectoryResponse = {
  interlocuteurs: MailDirectoryItem[];
  // Compatibilité avec l'ancienne réponse de l'annuaire.
  encadres: {
    id: string;
    nom: string;
    prenom: string;
    matricule: string;
    initiales: string;
    niveau_label: string;
    conversation_id: string | null;
  }[];
  administration: { id: string; nom: string; initiales: string; sous_titre: string }[];
};

// ---------------------------------------------------------------------------
// Citations (réponse / transfert)
// ---------------------------------------------------------------------------

export type CitationSource = {
  objet: string;
  corpsHtml: string;
  expediteurNom: string;
  destinatairesNoms: string[];
  dateLabel: string;
  mode: MailMode;
};

/** Construit le corps prérempli d'une réponse ou d'un transfert. */
export function construireCorpsReponse(src: CitationSource): string {
  const corps = sanitizeHtml(src.corpsHtml);
  if (src.mode === "transferer") {
    const entete = [
      `<p><br></p>`,
      `<p>---------- Message transféré ----------</p>`,
      `<p>De : ${echapperHtml(src.expediteurNom)}<br>`,
      `Date : ${echapperHtml(src.dateLabel)}<br>`,
      `Objet : ${echapperHtml(objetAffichage(src.objet))}<br>`,
      `À : ${echapperHtml(src.destinatairesNoms.join(", ") || "moi")}</p>`,
      `<blockquote>${corps}</blockquote>`,
    ];
    return sanitizeHtml(entete.join(""));
  }
  return sanitizeHtml(
    `<p><br></p><p>Le ${echapperHtml(src.dateLabel)}, ${echapperHtml(src.expediteurNom)} a écrit :</p><blockquote>${corps}</blockquote>`,
  );
}
