import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  describeImport,
  formatTailleFichier,
  MESSAGE_RAPPORT_ECHEC,
  MESSAGE_RAPPORT_EXPIRE,
  messageEnvoiInterrompu,
  messageErreurRapport,
  messageFichierTropGros,
  progressionEnPourcent,
  type ImportState,
} from "@/lib/notes-import-state";
import type { CsvPreview, CsvRejectedLine } from "@/lib/notes-csv";

const CODE_FEUILLE = "MAT3011-CC-2026S1";

function etat(partial: Partial<ImportState>): ImportState {
  return {
    phase: "choosing",
    fileName: null,
    fileSize: 0,
    tooLarge: false,
    progress: { loaded: 0, total: 0, percent: 0 },
    preview: null,
    interrupted: null,
    analysisId: null,
    ...partial,
  };
}

function refus(partial: Partial<CsvRejectedLine> & { line: number }): CsvRejectedLine {
  return {
    matricule: "ETU2400099",
    nom: "Diallo",
    prenom: "Aïcha",
    noteLue: "12",
    motif: "Matricule absent de cette feuille",
    reason: "Ce matricule n'est pas dans cette feuille.",
    ...partial,
  };
}

function apercu(partial: Partial<CsvPreview> = {}): CsvPreview {
  const rejected = partial.rejected ?? [];
  return {
    fileName: "MAT3011_Controle-continu.csv",
    totalLines: 7,
    ready: [],
    rejected,
    rejectedCount: partial.rejectedCount ?? rejected.length,
    unchangedCount: 0,
    codeFeuille: CODE_FEUILLE,
    fileError: null,
    ...partial,
  };
}

function etatResultat(preview: Partial<CsvPreview>, extra: Partial<ImportState> = {}): ImportState {
  return etat({
    phase: "result",
    fileName: "MAT3011_Controle-continu.csv",
    fileSize: 160 * 1024,
    preview: apercu({ fileName: "MAT3011_Controle-continu.csv", ...preview }),
    ...extra,
  });
}

const fichier160Ko = { fileName: "MAT3011_Controle-continu.csv", fileSize: 160 * 1024 };

describe("fenêtre Importer des notes — états", () => {
  it("sans fichier : « Vérifier le fichier » est inactif", () => {
    const d = describeImport(etat({}), CODE_FEUILLE);
    expect(d.card).toBe("none");
    expect(d.showSteps).toBe(true);
    expect(d.primary).toEqual({ label: "Vérifier le fichier", disabled: true, action: "verify" });
    expect(d.secondary).toEqual({ label: "Annuler", action: "close" });
    expect(d.showDownloadReport).toBe(false);
  });

  it("fichier choisi : nom, taille et « Changer », « Vérifier le fichier » actif", () => {
    const d = describeImport(etat({ fileName: fichier160Ko.fileName, fileSize: fichier160Ko.fileSize }), CODE_FEUILLE);
    expect(d.card).toBe("chosen");
    expect(d.fileName).toBe(fichier160Ko.fileName);
    expect(d.fileMeta).toBe("160 Ko");
    expect(d.showChangeInCard).toBe(true);
    expect(d.primary).toEqual({ label: "Vérifier le fichier", disabled: false, action: "verify" });
  });

  it("fichier trop gros : refusé avant l'envoi, avec « Changer » et bouton inactif", () => {
    const taille = Math.round(4.2 * 1024 * 1024);
    const d = describeImport(
      etat({ fileName: "notes_semestre1_complet.csv", fileSize: taille, tooLarge: true }),
      CODE_FEUILLE,
    );
    expect(d.card).toBe("too-large");
    expect(d.redCard).toBe(true);
    expect(d.tooLargeMessage).toBe("Fichier trop gros : 4,2 Mo. Le maximum est 1 Mo.");
    expect(d.showChangeInCard).toBe(true);
    expect(d.primary.disabled).toBe(true);
    expect(d.secondary?.label).toBe("Annuler");
  });

  it("envoi en cours : progression réelle, croix d'annulation et boutons", () => {
    const total = 160 * 1024;
    const loaded = Math.round(0.54 * total);
    const d = describeImport(
      etat({
        phase: "uploading",
        ...fichier160Ko,
        progress: { loaded, total, percent: progressionEnPourcent(loaded, total) },
      }),
      CODE_FEUILLE,
    );
    expect(d.card).toBe("uploading");
    expect(d.showSteps).toBe(true);
    expect(d.fileMeta).toBe("86 Ko sur 160 Ko · 54 %");
    expect(d.progressPercent).toBe(54);
    expect(d.primary).toEqual({ label: "Envoi en cours…", disabled: true, action: "none" });
    expect(d.secondary).toEqual({ label: "Annuler l'envoi", action: "cancel-upload" });
    expect(d.showCancelInCard).toBe(true);
  });

  it("analyse en cours : « Envoi terminé » puis « Analyse du fichier en cours… »", () => {
    const d = describeImport(etat({ phase: "analyzing", ...fichier160Ko }), CODE_FEUILLE);
    expect(d.card).toBe("analyzing");
    expect(d.showSteps).toBe(true);
    expect(d.fileMeta).toBe("160 Ko");
    expect(d.progressPercent).toBe(100);
    expect(d.primary).toEqual({ label: "Analyse en cours…", disabled: true, action: "none" });
    expect(d.secondary).toEqual({ label: "Annuler", action: "close" });
  });

  it("résultat sans problème : étapes masquées, carte et bouton « Remplir la feuille avec les N notes »", () => {
    const d = describeImport(
      etatResultat({
        totalLines: 5,
        ready: [
          { matricule: "ETU2400001", note: "14,5" },
          { matricule: "ETU2400002", note: "09" },
          { matricule: "ETU2400003", note: "16" },
          { matricule: "ETU2400004", note: "12" },
        ],
        unchangedCount: 0,
      }),
      CODE_FEUILLE,
    );
    expect(d.card).toBe("result");
    expect(d.redCard).toBe(false);
    expect(d.showSteps).toBe(false);
    expect(d.statusLine).toBe("Analyse terminée");
    expect(d.fileMeta).toBe("160 Ko");
    expect(d.summary.kind).toBe("ok");
    expect(d.summary.headline).toBe("4 notes prêtes à être importées.");
    expect(d.summary.unchanged).toBeNull();
    expect(d.summary.rejectedPhrase).toBeNull();
    expect(d.summary.rejectedList).toEqual([]);
    expect(d.summary.problemsDisplay).toBe("none");
    expect(d.showDownloadReport).toBe(false);
    expect(d.primary).toEqual({ label: "Remplir la feuille avec les 4 notes", disabled: false, action: "fill" });
    expect(d.secondary).toEqual({ label: "Changer de fichier", action: "change-file" });
  });

  it("résultat avec 2 lignes refusées : compteurs, ligne grise, liste des 2 lignes et phrase", () => {
    const rejected = [
      refus({ line: 5, matricule: "ETU2400099" }),
      refus({
        line: 6,
        matricule: "ETU2400004",
        noteLue: "21",
        motif: "Note hors plage",
        reason: "Note 21 : elle doit être comprise entre 0 et 20.",
      }),
    ];
    const d = describeImport(
      etatResultat({
        totalLines: 7,
        ready: [
          { matricule: "ETU2400001", note: "14,5" },
          { matricule: "ETU2400002", note: "09" },
          { matricule: "ETU2400003", note: "16" },
        ],
        rejected,
        unchangedCount: 1,
      }),
      CODE_FEUILLE,
    );
    expect(d.showSteps).toBe(false);
    expect(d.statusLine).toBe("Analyse terminée");
    expect(d.fileMeta).toBe("160 Ko · 6 lignes lues");
    expect(d.summary.kind).toBe("problems");
    expect(d.summary.headline).toBe("3 notes prêtes · 2 lignes refusées");
    expect(d.summary.unchanged).toBe("1 étudiant sans note : sa case restera vide.");
    expect(d.summary.rejectedPhrase).toBe("Les 2 lignes refusées ne seront pas importées.");
    expect(d.summary.rejectedList).toHaveLength(2);
    expect(d.summary.problemsDisplay).toBe("list");
    expect(d.showDownloadReport).toBe(false);
    expect(d.primary.label).toBe("Remplir la feuille avec les 3 notes");
    expect(d.primary.disabled).toBe(false);
    expect(d.secondary).toEqual({ label: "Changer de fichier", action: "change-file" });
  });

  it("aucune note valide avec 1 refus : bouton « Remplir la feuille » inactif et phrase « Aucune note à importer. »", () => {
    const d = describeImport(
      etatResultat({
        ready: [],
        rejected: [
          refus({
            line: 2,
            matricule: "ETU2400001",
            noteLue: "25",
            motif: "Note hors plage",
            reason: "Note 25 : elle doit être comprise entre 0 et 20.",
          }),
        ],
        unchangedCount: 4,
      }),
      CODE_FEUILLE,
    );
    expect(d.primary).toEqual({ label: "Remplir la feuille", disabled: true, action: "fill" });
    expect(d.summary.kind).toBe("empty");
    expect(d.summary.headline).toBe("0 note prête · 1 ligne refusée");
    expect(d.summary.emptyPhrase).toBe("Aucune note à importer.");
    expect(d.showDownloadReport).toBe(false);
  });

  it("aucune note valide et aucune ligne refusée : bouton inactif et phrase", () => {
    const d = describeImport(
      etatResultat({ totalLines: 5, ready: [], rejected: [], unchangedCount: 4 }),
      CODE_FEUILLE,
    );
    expect(d.primary.label).toBe("Remplir la feuille");
    expect(d.primary.disabled).toBe(true);
    expect(d.summary.kind).toBe("empty");
    expect(d.summary.headline).toBe("0 note prête à être importée.");
    expect(d.summary.emptyPhrase).toBe("Aucune note à importer.");
    expect(d.summary.rejectedList).toEqual([]);
  });

  it("fichier d'une autre feuille : carte rouge pâle avec motif et les deux codes", () => {
    const d = describeImport(
      etat({
        phase: "result",
        fileName: "notes_algebre_S1.csv",
        fileSize: fichier160Ko.fileSize,
        preview: apercu({
          fileName: "notes_algebre_S1.csv",
          codeFeuille: "MAT2051-CC-2026S1",
          fileError:
            "Ce fichier est celui d'une autre feuille. Il porte le code MAT2051-CC-2026S1. Cette feuille est MAT3011-CC-2026S1.",
        }),
      }),
      CODE_FEUILLE,
    );
    expect(d.card).toBe("rejected");
    expect(d.redCard).toBe(true);
    expect(d.showSteps).toBe(false);
    expect(d.summary.kind).toBe("rejected");
    expect(d.summary.reason).toEqual({
      kind: "other-sheet",
      text: "Ce fichier est celui d'une autre feuille. Il porte le code MAT2051-CC-2026S1. Cette feuille est MAT3011-CC-2026S1.",
      fileCode: "MAT2051-CC-2026S1",
      sheetCode: "MAT3011-CC-2026S1",
    });
    expect(d.primary).toEqual({ label: "Télécharger le bon modèle", disabled: false, action: "download-template" });
    expect(d.secondary).toEqual({ label: "Changer de fichier", action: "change-file" });
  });

  it("fichier illisible ou colonne absente : même carte avec le motif", () => {
    const d = describeImport(
      etat({
        phase: "result",
        ...fichier160Ko,
        preview: apercu({ codeFeuille: null, fileError: "Colonne matricule ou note absente." }),
      }),
      CODE_FEUILLE,
    );
    expect(d.card).toBe("rejected");
    expect(d.summary.reason).toEqual({ kind: "text", text: "Colonne matricule ou note absente." });
    expect(d.primary.label).toBe("Télécharger le bon modèle");
  });

  it("envoi interrompu : message exact et bouton « Réessayer l'envoi »", () => {
    const d = describeImport(
      etat({
        phase: "interrupted",
        ...fichier160Ko,
        interrupted: { percent: 54, message: messageEnvoiInterrompu(54) },
      }),
      CODE_FEUILLE,
    );
    expect(d.card).toBe("interrupted");
    expect(d.redCard).toBe(true);
    expect(d.showSteps).toBe(true);
    expect(d.interruptedMessage).toBe(
      "Envoi interrompu à 54 % : la connexion a été perdue. Rien n'a été enregistré.",
    );
    expect(d.primary).toEqual({ label: "Réessayer l'envoi", disabled: false, action: "retry" });
    expect(d.secondary).toEqual({ label: "Annuler", action: "close" });
  });
});

describe("seuil des lignes refusées (MAX_REFUSED_LINES_LISTED = 2)", () => {
  const notesValides = [
    { matricule: "ETU2400001", note: "14,5" },
    { matricule: "ETU2400002", note: "09" },
    { matricule: "ETU2400003", note: "16" },
  ];

  function etatAvecRefus(count: number, extra: Partial<CsvPreview> = {}) {
    return etatResultat({
      totalLines: count + 4,
      ready: notesValides,
      rejectedCount: count,
      rejected: [],
      unchangedCount: 1,
      ...extra,
    }, { analysisId: "analyse-1" });
  }

  it("0 ligne refusée : comportement actuel, aucun message générique ni téléchargement", () => {
    const d = describeImport(etatAvecRefus(0, { rejectedCount: 0 }), CODE_FEUILLE);
    expect(d.summary.problemsDisplay).toBe("none");
    expect(d.summary.rejectedList).toEqual([]);
    expect(d.showDownloadReport).toBe(false);
    expect(d.secondary).toEqual({ label: "Changer de fichier", action: "change-file" });
  });

  it.each([1, 2])("%i ligne(s) refusée(s) : liste affichée, pas de bouton de rapport", (count) => {
    const rejected = Array.from({ length: count }, (_, i) => refus({ line: i + 2 }));
    const d = describeImport(etatAvecRefus(count, { rejected }), CODE_FEUILLE);
    expect(d.summary.problemsDisplay).toBe("list");
    expect(d.summary.rejectedList).toHaveLength(count);
    expect(d.summary.rejectedList.map((r) => r.line)).toEqual(rejected.map((r) => r.line));
    expect(d.showDownloadReport).toBe(false);
    expect(d.primary.label).toBe(`Remplir la feuille avec les ${notesValides.length} notes`);
    expect(d.secondary).toEqual({ label: "Changer de fichier", action: "change-file" });
  });

  it.each([3, 9, 12])("%i lignes refusées : message générique, aucune liste, bouton de rapport", (count) => {
    const d = describeImport(etatAvecRefus(count), CODE_FEUILLE);
    expect(d.summary.problemsDisplay).toBe("generic");
    expect(d.summary.rejectedList).toEqual([]);
    expect(d.summary.rejectedPhrase).toBeNull();
    expect(d.summary.unchanged).toBeNull();
    expect(d.summary.headline).toBe(`${notesValides.length} notes prêtes · ${count} lignes refusées`);
    expect(d.showDownloadReport).toBe(true);
    expect(d.analysisId).toBe("analyse-1");
    expect(d.primary).toEqual({ label: "Changer de fichier", disabled: false, action: "change-file" });
    expect(d.secondary).toEqual({ label: "Remplir avec les notes valides", action: "fill" });
  });

  it("3 lignes refusées et 0 note valide : « Changer de fichier » principal, pas de bouton secondaire ni de note", () => {
    const d = describeImport(
      etatResultat({
        ready: [],
        rejectedCount: 3,
        rejected: [],
        unchangedCount: 4,
      }, { analysisId: "analyse-1" }),
      CODE_FEUILLE,
    );
    expect(d.summary.kind).toBe("empty");
    expect(d.summary.problemsDisplay).toBe("generic");
    expect(d.summary.headline).toBe("0 note prête · 3 lignes refusées");
    expect(d.summary.emptyPhrase).toBe("Aucune note à importer.");
    expect(d.primary).toEqual({ label: "Changer de fichier", disabled: false, action: "change-file" });
    expect(d.secondary).toBeNull();
    expect(d.showDownloadReport).toBe(true);
  });

  it("3 lignes refusées avec N notes valides : bouton secondaire au libellé fixe, même action que le bouton de remplissage", () => {
    const d = describeImport(etatAvecRefus(3), CODE_FEUILLE);
    expect(d.secondary).toEqual({ label: "Remplir avec les notes valides", action: "fill" });
    expect(d.secondary?.label).not.toMatch(/\d/);
    expect(d.primary.action).toBe("change-file");
  });

  it("300 notes valides et 250 lignes refusées : la ligne de compteurs reste lisible et le libellé ne contient aucun nombre", () => {
    const ready = Array.from({ length: 300 }, (_, i) => ({ matricule: `ETU${String(i + 1).padStart(7, "0")}`, note: "12" }));
    const d = describeImport(
      etatResultat({
        totalLines: 552,
        ready,
        rejectedCount: 250,
        rejected: [],
        unchangedCount: 0,
      }, { analysisId: "analyse-1" }),
      CODE_FEUILLE,
    );
    expect(d.summary.headline).toBe("300 notes prêtes · 250 lignes refusées");
    expect(d.primary).toEqual({ label: "Changer de fichier", disabled: false, action: "change-file" });
    expect(d.secondary).toEqual({ label: "Remplir avec les notes valides", action: "fill" });
  });

  it("3 refus sans identifiant d'analyse : pas de bouton de téléchargement", () => {
    const d = describeImport(etatAvecRefus(3), CODE_FEUILLE);
    expect(d.showDownloadReport).toBe(true);
    const sansAnalyse = describeImport(
      etatResultat({ ready: notesValides, rejectedCount: 3, rejected: [] }),
      CODE_FEUILLE,
    );
    expect(sansAnalyse.showDownloadReport).toBe(false);
  });
});

describe("messages du rapport d'erreurs", () => {
  it("analyse expirée ou introuvable : message exact", () => {
    expect(MESSAGE_RAPPORT_EXPIRE).toBe("Le rapport n'est plus disponible. Importez à nouveau le fichier.");
    expect(messageErreurRapport(410)).toBe(MESSAGE_RAPPORT_EXPIRE);
    expect(messageErreurRapport(404)).toBe(MESSAGE_RAPPORT_EXPIRE);
  });

  it("autre erreur : message générique", () => {
    expect(messageErreurRapport(500)).toBe(MESSAGE_RAPPORT_ECHEC);
    expect(messageErreurRapport(null)).toBe(MESSAGE_RAPPORT_ECHEC);
  });
});

describe("formatage import", () => {
  it("tailles en Ko et Mo à la française", () => {
    expect(formatTailleFichier(86 * 1024)).toBe("86 Ko");
    expect(formatTailleFichier(160 * 1024)).toBe("160 Ko");
    expect(formatTailleFichier(Math.round(4.2 * 1024 * 1024))).toBe("4,2 Mo");
    expect(messageFichierTropGros(Math.round(4.2 * 1024 * 1024))).toBe(
      "Fichier trop gros : 4,2 Mo. Le maximum est 1 Mo.",
    );
  });

  it("pourcentage borné entre 0 et 100", () => {
    expect(progressionEnPourcent(0, 100)).toBe(0);
    expect(progressionEnPourcent(54, 100)).toBe(54);
    expect(progressionEnPourcent(120, 100)).toBe(100);
    expect(progressionEnPourcent(0, 0)).toBe(0);
  });
});

describe("suppression de l'aperçu avant import", () => {
  const racine = path.resolve(__dirname, "..");
  const src = path.join(racine, "src");

  function fichiers(dir: string): string[] {
    return readdirSync(dir).flatMap((entree) => {
      const complet = path.join(dir, entree);
      return statSync(complet).isDirectory() ? fichiers(complet) : [complet];
    });
  }

  it("aucune route ni composant d'aperçu ou de prévisualisation", () => {
    const appDir = path.join(src, "app");
    const chemins = readdirSync(appDir, { recursive: true } as { recursive: true })
      .map(String)
      .filter((p) => /apercu|aperçu|preview/i.test(p));
    expect(chemins).toEqual([]);
  });

  it("plus de textes « Aperçu avant import », « Retour à la feuille » ni « Choisir un autre fichier »", () => {
    const sources = fichiers(src).filter((f) => /\.(ts|tsx|css)$/.test(f));
    const interdits = ["Aperçu avant import", "Retour à la feuille", "Choisir un autre fichier"];
    for (const fichier of sources) {
      const contenu = readFileSync(fichier, "utf8");
      for (const texte of interdits) {
        expect(contenu, `${texte} trouvé dans ${fichier}`).not.toContain(texte);
      }
    }
  });

  it("la fenêtre utilise un envoi réel avec progression, les libellés et le rapport d'erreurs", () => {
    const source =
      readFileSync(path.join(src, "app", "enseignant", "notes", "teacher-note-sheet.tsx"), "utf8") +
      readFileSync(path.join(src, "lib", "notes-import-state.ts"), "utf8");
    expect(source).toContain("XMLHttpRequest");
    expect(source).toContain("xhr.upload.onprogress");
    expect(source).toContain("/api/enseignant/notes/import-analysis");
    expect(source).toContain("Envoi terminé");
    expect(source).toContain("Analyse du fichier en cours…");
    expect(source).toContain("Envoi en cours…");
    expect(source).toContain("Annuler l'envoi");
    expect(source).toContain("Analyse terminée");
    expect(source).toContain("Remplir la feuille avec les");
    expect(source).toContain("Aucune note à importer.");
    expect(source).toContain("Fichier non accepté");
    expect(source).toContain("Réessayer l'envoi");
    expect(source).toContain("Changer de fichier");
    expect(source).toContain("Votre fichier comporte plusieurs problèmes.");
    expect(source).toContain("Trop de lignes sont refusées pour les afficher toutes. Corrigez le fichier, puis importez-le à nouveau.");
    expect(source).toContain("Remplir avec les notes valides");
    expect(source).toContain("Télécharger le rapport des erreurs (.csv)");
    expect(source).toContain("/errors.csv");
    expect(source).toContain("MAX_REFUSED_LINES_LISTED");
  });
});
