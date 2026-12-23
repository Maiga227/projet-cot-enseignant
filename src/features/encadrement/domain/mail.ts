/**
 * Messagerie « courrier institutionnel » (modèle Gmail) — types, constantes
 * et fonctions pures partagés entre le serveur et le client.
 */

import type { PieceJointeView } from "./types";
import { echapperHtml, htmlVersTexte, sanitizeHtml } from "./sanitize";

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
/** Délai d'annulation d'une suppression de brouillon (restauration). */
export const BROUILLON_RESTAURATION_MS = 10_000;
/** Délai de purge définitive d'un brouillon supprimé logiquement. */
export const BROUILLON_PURGE_MS = 24 * 60 * 60 * 1000;

/**
 * Contenu minimal d'un brouillon, quelle que soit sa provenance : vue client
 * (`a`, `corps_html`, `pieces_jointes`) ou ligne Prisma (`destinataires`,
 * `corpsHtml`, `piecesJointes`).
 */
export type BrouillonVideInput = {
  a?: unknown[] | null;
  cc?: unknown[] | null;
  cci?: unknown[] | null;
  destinataires?: unknown[] | string | null;
  copie?: unknown[] | string | null;
  copieCachee?: unknown[] | string | null;
  objet?: string | null;
  corps_html?: string | null;
  corpsHtml?: string | null;
  corps?: string | null;
  pieces_jointes?: unknown[] | string | null;
  piecesJointes?: unknown[] | string | null;
};

function listeContient(valeur: unknown): boolean {
  if (valeur == null) return false;
  if (Array.isArray(valeur)) return valeur.length > 0;
  if (typeof valeur === "string") {
    const texte = valeur.trim();
    if (!texte) return false;
    try {
      const parsed: unknown = JSON.parse(texte);
      if (Array.isArray(parsed)) return parsed.length > 0;
    } catch {
      // Une chaîne non JSON non vide compte comme contenu.
    }
    return true;
  }
  return true;
}

/**
 * Vrai si le brouillon est vide : aucun destinataire, objet vide, corps vide
 * (HTML et espaces retirés) et aucune pièce jointe. Sert partout : liste,
 * bandeau de nettoyage, suppression groupée et composition.
 */
export function estBrouillonVide(brouillon: BrouillonVideInput): boolean {
  const destinataires = [
    brouillon.a,
    brouillon.cc,
    brouillon.cci,
    brouillon.destinataires,
    brouillon.copie,
    brouillon.copieCachee,
  ];
  if (destinataires.some(listeContient)) return false;
  if (typeof brouillon.objet === "string" && brouillon.objet.trim().length > 0) return false;
  const corps =
    typeof brouillon.corps_html === "string"
      ? brouillon.corps_html
      : typeof brouillon.corpsHtml === "string"
        ? brouillon.corpsHtml
        : typeof brouillon.corps === "string"
          ? brouillon.corps
          : "";
  if (htmlVersTexte(corps).length > 0) return false;
  if (listeContient(brouillon.pieces_jointes) || listeContient(brouillon.piecesJointes)) return false;
  return true;
}

/** Palette de couleurs du texte : une rangée de gris, puis 8 teintes sur 4 niveaux. */
const NIVEAUX_TEXTE = ["Clair", "Moyen", "Foncé", "Très foncé"] as const;
const TEINTES_TEXTE: { id: string; label: string; valeurs: [string, string, string, string] }[] = [
  { id: "rouge", label: "Rouge", valeurs: ["#f87171", "#dc2626", "#b91c1c", "#7f1d1d"] },
  { id: "orange", label: "Orange", valeurs: ["#fdba74", "#ea580c", "#c2410c", "#7c2d12"] },
  { id: "ambre", label: "Ambre", valeurs: ["#fcd34d", "#d97706", "#b45309", "#78350f"] },
  { id: "vert", label: "Vert", valeurs: ["#86efac", "#16a34a", "#15803d", "#14532d"] },
  { id: "turquoise", label: "Turquoise", valeurs: ["#5eead4", "#0d9488", "#0f766e", "#134e4a"] },
  { id: "bleu", label: "Bleu", valeurs: ["#93c5fd", "#2563eb", "#1d4ed8", "#1e3a8a"] },
  { id: "indigo", label: "Indigo", valeurs: ["#a5b4fc", "#4f46e5", "#4338ca", "#312e81"] },
  { id: "violet", label: "Violet", valeurs: ["#d8b4fe", "#9333ea", "#7e22ce", "#581c87"] },
];
const GRIS_TEXTE: { id: string; label: string; valeur: string }[] = [
  { id: "noir", label: "Noir", valeur: "#111827" },
  { id: "gris-fonce", label: "Gris foncé", valeur: "#374151" },
  { id: "gris", label: "Gris", valeur: "#6b7280" },
  { id: "gris-moyen", label: "Gris moyen", valeur: "#9ca3af" },
  { id: "gris-clair", label: "Gris clair", valeur: "#d1d5db" },
  { id: "gris-tres-clair", label: "Gris très clair", valeur: "#e5e7eb" },
  { id: "blanc-casse", label: "Blanc cassé", valeur: "#f9fafb" },
  { id: "blanc", label: "Blanc", valeur: "#ffffff" },
];

export const PALETTE_COULEURS_TEXTE: { id: string; label: string; valeur: string }[] = [
  ...GRIS_TEXTE,
  ...TEINTES_TEXTE.flatMap((t) =>
    t.valeurs.map((valeur, i) => ({
      id: `${t.id}-${i + 1}`,
      label: i === 0 ? `${t.label} clair` : i === 1 ? t.label : `${t.label} ${NIVEAUX_TEXTE[i].toLowerCase()}`,
      valeur,
    })),
  ),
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
  correspondant?: string | null;
};

export function construireQsMail(sel: MailSelection, opts: { dossier?: boolean } = {}): string {
  const p = new URLSearchParams();
  if (sel.libelle) {
    p.set("libelle", sel.libelle);
  } else if (opts.dossier && sel.dossier && sel.dossier !== "reception") {
    p.set("dossier", sel.dossier);
  }
  if (sel.filtre) p.set("filtre", sel.filtre);
  if (sel.q && sel.q.trim()) p.set("q", sel.q.trim());
  if (sel.encadrement) p.set("encadrement", sel.encadrement);
  if (sel.correspondant) p.set("correspondant", sel.correspondant);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const MAIL_BASE_ENSEIGNANT = "/enseignant/messages";
export const MAIL_BASE_DOCTORANT = "/doctorant/messages";

/** Libellé d'un libellé de messagerie selon l'espace : l'étudiant voit
 *  « Encadrant » (son directeur), l'enseignant voit « Encadrés ». */
export function libelleMailLabel(id: MailLibelleId, basePath?: string | null): string {
  if (id === "encadres") return basePath === MAIL_BASE_DOCTORANT ? "Encadrant" : "Encadrés";
  return "Administration";
}

export function urlListeMail(sel: MailSelection, hash = "", basePath = MAIL_BASE_ENSEIGNANT): string {
  const dossier = sel.libelle ? "reception" : sel.dossier ?? "reception";
  return `${basePath}/${dossier}${construireQsMail({ ...sel, dossier: null }, { dossier: false })}${hash}`;
}

export function urlCorrespondantMail(
  dossier: MailDossierId,
  correspondantId: string,
  sel: MailSelection = {},
  basePath = MAIL_BASE_ENSEIGNANT,
): string {
  return `${basePath}/${dossier}/${encodeURIComponent(correspondantId)}${construireQsMail({ ...sel, dossier: null }, { dossier: false })}`;
}

export function urlFilMail(filId: string, sel: MailSelection, basePath = MAIL_BASE_ENSEIGNANT): string {
  return `${basePath}/fil/${encodeURIComponent(filId)}${construireQsMail(sel, { dossier: true })}`;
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
  correspondant_id: string;
  correspondant_nom: string;
  correspondant_initiales: string;
  correspondant_type: "encadre" | "administration";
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

export type MailCorrespondantView = {
  id: string;
  nom: string;
  initiales: string;
  type: "encadre" | "administration";
  niveau_label: string | null;
  dernier_objet: string;
  apercu: string;
  date_iso: string;
  date_label: string;
  nombre_conversations: number;
  non_lus: number;
};

export type MailCorrespondantsResponse = {
  donnees: MailCorrespondantView[];
  pagination: { total: number; suivant: string | null };
  dossier: MailDossierId;
  libelle: MailLibelleId | null;
  q: string;
  total_non_lus: number;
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

/** Une ligne de message dans la conversation avec un correspondant (tous les
 * messages reçus et envoyés, du plus récent au plus ancien). */
export type MailMessageLigneView = {
  id: string;
  fil_id: string;
  objet: string;
  expediteur: { nom: string; initiales: string };
  de_moi: boolean;
  apercu: string;
  date_iso: string;
  date_label: string;
  non_lu: boolean;
  suivis: boolean;
  piece_jointe: boolean;
  niveau_label: string | null;
  encadrement_id: string | null;
  correspondant_id: string;
  correspondant_nom: string;
  correspondant_initiales: string;
  correspondant_type: "encadre" | "administration";
  type: "encadre" | "administration";
  libelles: MailLibelleId[];
};

export type MailMessagesResponse = {
  donnees: MailMessageLigneView[];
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

export type MailBrouillonDestinataire = {
  id: string;
  nom: string;
  initiales: string;
};

export type MailBrouillonView = {
  id: string;
  objet: string;
  objet_vide: boolean;
  destinataires: MailBrouillonDestinataire[];
  apercu: string;
  corps_vide: boolean;
  date_iso: string;
  date_label: string;
  piece_jointe: boolean;
  vide: boolean;
};

export type MailBrouillonsResponse = {
  donnees: MailBrouillonView[];
  compteurs: { total: number; vides: number };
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
  correspondant_id: string;
  correspondant_nom: string;
  correspondant_type: "encadre" | "administration";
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
  type: "encadre" | "administration" | "enseignant";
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
  // Répondre / répondre à tous : le corps reste vide (pas de citation).
  return "";
}
