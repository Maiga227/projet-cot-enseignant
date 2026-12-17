import type { CsvPreview } from "./notes-csv";

export type ImportPhase = "choosing" | "uploading" | "analyzing" | "interrupted" | "result";

export type ImportState = {
  phase: ImportPhase;
  fileName: string | null;
  fileSize: number;
  tooLarge: boolean;
  progress: { loaded: number; total: number; percent: number };
  preview: CsvPreview | null;
  interrupted: { percent: number; message: string } | null;
};

export type ImportCardVariant =
  | "none"
  | "chosen"
  | "too-large"
  | "uploading"
  | "analyzing"
  | "result"
  | "rejected"
  | "interrupted";

export type ImportAction =
  | "none"
  | "verify"
  | "cancel-upload"
  | "close"
  | "retry"
  | "fill"
  | "download-template"
  | "change-file";

export type ImportSummaryKind = "none" | "ok" | "problems" | "empty" | "rejected";

export type ImportReason =
  | { kind: "other-sheet"; text: string; fileCode: string; sheetCode: string }
  | { kind: "text"; text: string }
  | null;

export type ImportSummary = {
  kind: ImportSummaryKind;
  headline: string | null;
  unchanged: string | null;
  emptyPhrase: string | null;
  rejectedPhrase: string | null;
  rejectedList: CsvPreview["rejected"];
  showLinesRead: boolean;
  linesRead: number;
  reason: ImportReason;
};

export type ImportDescription = {
  card: ImportCardVariant;
  showSteps: boolean;
  redCard: boolean;
  fileName: string | null;
  fileMeta: string | null;
  progressPercent: number | null;
  statusLine: string | null;
  tooLargeMessage: string | null;
  interruptedMessage: string | null;
  showChangeInCard: boolean;
  showCancelInCard: boolean;
  primary: { label: string; disabled: boolean; action: ImportAction };
  secondary: { label: string; action: ImportAction };
  summary: ImportSummary;
};

export const TAILLE_MAX_CSV = 1 * 1024 * 1024;

export function formatTailleFichier(octets: number): string {
  if (octets >= 1024 * 1024) {
    return `${(octets / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
  }
  return `${Math.max(1, Math.round(octets / 1024))} Ko`;
}

export function progressionEnPourcent(charge: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((charge / total) * 100)));
}

export function messageEnvoiInterrompu(percent: number): string {
  return `Envoi interrompu à ${percent} % : la connexion a été perdue. Rien n'a été enregistré.`;
}

export function messageFichierTropGros(taille: number): string {
  return `Fichier trop gros : ${formatTailleFichier(taille)}. Le maximum est 1 Mo.`;
}

const EMPTY_SUMMARY: ImportSummary = {
  kind: "none",
  headline: null,
  unchanged: null,
  emptyPhrase: null,
  rejectedPhrase: null,
  rejectedList: [],
  showLinesRead: false,
  linesRead: 0,
  reason: null,
};

function pluriel(n: number, singulier: string, plurielMot: string): string {
  return n > 1 ? plurielMot : singulier;
}

/**
 * Décrit la fenêtre « Importer des notes » pour l'état courant.
 * Fonction pure : les tests couvrent chaque état sans navigateur.
 */
export function describeImport(state: ImportState, codeFeuille: string): ImportDescription {
  const { phase, fileName, fileSize, progress, preview, interrupted } = state;
  const fileMeta = fileName ? formatTailleFichier(fileSize) : null;

  if (phase === "result" && preview) {
    if (preview.fileError) {
      const otherSheet = preview.codeFeuille !== null && preview.codeFeuille !== codeFeuille;
      return {
        card: "rejected",
        showSteps: false,
        redCard: true,
        fileName,
        fileMeta,
        progressPercent: null,
        statusLine: null,
        tooLargeMessage: null,
        interruptedMessage: null,
        showChangeInCard: false,
        showCancelInCard: false,
        primary: { label: "Télécharger le bon modèle", disabled: false, action: "download-template" },
        secondary: { label: "Changer de fichier", action: "change-file" },
        summary: {
          ...EMPTY_SUMMARY,
          kind: "rejected",
          reason: otherSheet
            ? {
                kind: "other-sheet",
                text: preview.fileError,
                fileCode: preview.codeFeuille as string,
                sheetCode: codeFeuille,
              }
            : { kind: "text", text: preview.fileError },
        },
      };
    }

    const ready = preview.ready.length;
    const rejected = preview.rejected;
    const notesLabel = `${ready} note${pluriel(ready, "", "s")} prête${pluriel(ready, "", "s")}`;
    const lignesLabel = `${rejected.length} ligne${pluriel(rejected.length, "", "s")} refusée${pluriel(rejected.length, "", "s")}`;
    const linesRead = Math.max(0, preview.totalLines - 1);

    let headline: string;
    let unchanged: string | null = null;
    let rejectedPhrase: string | null = null;
    let emptyPhrase: string | null = null;
    if (rejected.length > 0) {
      headline = `${notesLabel} · ${lignesLabel}`;
      if (preview.unchangedCount > 0) {
        unchanged =
          preview.unchangedCount === 1
            ? "1 étudiant sans note : sa case restera vide."
            : `${preview.unchangedCount} étudiants sans note : leur case restera vide.`;
      }
      rejectedPhrase =
        rejected.length === 1
          ? "La ligne refusée ne sera pas importée."
          : `Les ${rejected.length} lignes refusées ne seront pas importées.`;
    } else {
      headline = `${notesLabel} à être importée${pluriel(ready, "", "s")}.`;
    }
    if (ready === 0) emptyPhrase = "Aucune note à importer.";

    return {
      card: "result",
      showSteps: false,
      redCard: false,
      fileName,
      fileMeta:
        rejected.length > 0 && fileMeta
          ? `${fileMeta} · ${linesRead} ligne${pluriel(linesRead, "", "s")} lue${pluriel(linesRead, "", "s")}`
          : fileMeta,
      progressPercent: null,
      statusLine: "Analyse terminée",
      tooLargeMessage: null,
      interruptedMessage: null,
      showChangeInCard: false,
      showCancelInCard: false,
      primary: {
        label:
          ready > 0
            ? `Remplir la feuille avec les ${ready} note${pluriel(ready, "", "s")}`
            : "Remplir la feuille",
        disabled: ready === 0,
        action: "fill",
      },
      secondary: { label: "Changer de fichier", action: "change-file" },
      summary: {
        kind: ready === 0 ? "empty" : rejected.length > 0 ? "problems" : "ok",
        headline,
        unchanged,
        emptyPhrase,
        rejectedPhrase,
        rejectedList: rejected,
        showLinesRead: rejected.length > 0,
        linesRead,
        reason: null,
      },
    };
  }

  if (phase === "uploading") {
    return {
      card: "uploading",
      showSteps: true,
      redCard: false,
      fileName,
      fileMeta: fileName
        ? `${formatTailleFichier(progress.loaded)} sur ${formatTailleFichier(progress.total)} · ${progress.percent} %`
        : null,
      progressPercent: progress.percent,
      statusLine: null,
      tooLargeMessage: null,
      interruptedMessage: null,
      showChangeInCard: false,
      showCancelInCard: true,
      primary: { label: "Envoi en cours…", disabled: true, action: "none" },
      secondary: { label: "Annuler l'envoi", action: "cancel-upload" },
      summary: EMPTY_SUMMARY,
    };
  }

  if (phase === "analyzing") {
    return {
      card: "analyzing",
      showSteps: true,
      redCard: false,
      fileName,
      fileMeta,
      progressPercent: 100,
      statusLine: null,
      tooLargeMessage: null,
      interruptedMessage: null,
      showChangeInCard: false,
      showCancelInCard: false,
      primary: { label: "Analyse en cours…", disabled: true, action: "none" },
      secondary: { label: "Annuler", action: "close" },
      summary: EMPTY_SUMMARY,
    };
  }

  if (phase === "interrupted") {
    return {
      card: "interrupted",
      showSteps: true,
      redCard: true,
      fileName,
      fileMeta,
      progressPercent: null,
      statusLine: null,
      tooLargeMessage: null,
      interruptedMessage: interrupted?.message ?? messageEnvoiInterrompu(interrupted?.percent ?? 0),
      showChangeInCard: false,
      showCancelInCard: false,
      primary: { label: "Réessayer l'envoi", disabled: false, action: "retry" },
      secondary: { label: "Annuler", action: "close" },
      summary: EMPTY_SUMMARY,
    };
  }

  // phase « choosing »
  if (!fileName) {
    return {
      card: "none",
      showSteps: true,
      redCard: false,
      fileName: null,
      fileMeta: null,
      progressPercent: null,
      statusLine: null,
      tooLargeMessage: null,
      interruptedMessage: null,
      showChangeInCard: false,
      showCancelInCard: false,
      primary: { label: "Vérifier le fichier", disabled: true, action: "verify" },
      secondary: { label: "Annuler", action: "close" },
      summary: EMPTY_SUMMARY,
    };
  }

  if (state.tooLarge) {
    return {
      card: "too-large",
      showSteps: true,
      redCard: true,
      fileName,
      fileMeta,
      progressPercent: null,
      statusLine: null,
      tooLargeMessage: messageFichierTropGros(fileSize),
      interruptedMessage: null,
      showChangeInCard: true,
      showCancelInCard: false,
      primary: { label: "Vérifier le fichier", disabled: true, action: "verify" },
      secondary: { label: "Annuler", action: "close" },
      summary: EMPTY_SUMMARY,
    };
  }

  return {
    card: "chosen",
    showSteps: true,
    redCard: false,
    fileName,
    fileMeta,
    progressPercent: null,
    statusLine: null,
    tooLargeMessage: null,
    interruptedMessage: null,
    showChangeInCard: true,
    showCancelInCard: false,
    primary: { label: "Vérifier le fichier", disabled: false, action: "verify" },
    secondary: { label: "Annuler", action: "close" },
    summary: EMPTY_SUMMARY,
  };
}
