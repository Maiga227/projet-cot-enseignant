import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  describeImport,
  formatTailleFichier,
  messageEnvoiInterrompu,
  messageFichierTropGros,
  progressionEnPourcent,
  type ImportState,
} from "@/lib/notes-import-state";
import type { CsvPreview } from "@/lib/notes-csv";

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
    ...partial,
  };
}

function apercu(partial: Partial<CsvPreview>): CsvPreview {
  return {
    fileName: "MAT3011_Controle-continu.csv",
    totalLines: 7,
    ready: [],
    rejected: [],
    unchangedCount: 0,
    codeFeuille: CODE_FEUILLE,
    fileError: null,
    ...partial,
  };
}

const fichier160Ko = { fileName: "MAT3011_Controle-continu.csv", fileSize: 160 * 1024 };

describe("fenêtre Importer des notes — états", () => {
  it("sans fichier : « Vérifier le fichier » est inactif", () => {
    const d = describeImport(etat({}), CODE_FEUILLE);
    expect(d.card).toBe("none");
    expect(d.showSteps).toBe(true);
    expect(d.primary).toEqual({ label: "Vérifier le fichier", disabled: true, action: "verify" });
    expect(d.secondary).toEqual({ label: "Annuler", action: "close" });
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
    expect(d.secondary.label).toBe("Annuler");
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
      etat({
        phase: "result",
        ...fichier160Ko,
        preview: apercu({
          fileName: fichier160Ko.fileName,
          totalLines: 5,
          ready: [
            { matricule: "ETU2400001", note: "14,5" },
            { matricule: "ETU2400002", note: "09" },
            { matricule: "ETU2400003", note: "16" },
            { matricule: "ETU2400004", note: "12" },
          ],
          unchangedCount: 0,
        }),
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
    expect(d.primary).toEqual({ label: "Remplir la feuille avec les 4 notes", disabled: false, action: "fill" });
    expect(d.secondary).toEqual({ label: "Changer de fichier", action: "change-file" });
  });

  it("résultat avec problèmes : compteurs, ligne grise, liste des lignes refusées et phrase", () => {
    const rejected = [
      { line: 5, matricule: "ETU2400099", reason: "Ce matricule n'est pas dans cette feuille." },
      { line: 6, matricule: "ETU2400004", reason: "Note 21 : elle doit être comprise entre 0 et 20." },
    ];
    const d = describeImport(
      etat({
        phase: "result",
        ...fichier160Ko,
        preview: apercu({
          fileName: fichier160Ko.fileName,
          totalLines: 7,
          ready: [
            { matricule: "ETU2400001", note: "14,5" },
            { matricule: "ETU2400002", note: "09" },
            { matricule: "ETU2400003", note: "16" },
          ],
          rejected,
          unchangedCount: 1,
        }),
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
    expect(d.primary.label).toBe("Remplir la feuille avec les 3 notes");
    expect(d.primary.disabled).toBe(false);
  });

  it("résultat avec 12 lignes refusées : les 12 entrées restent dans la liste", () => {
    const rejected = Array.from({ length: 12 }, (_, i) => ({
      line: i + 2,
      matricule: `ETU24000${String(i + 10)}`,
      reason: "Ce matricule n'est pas dans cette feuille.",
    }));
    const d = describeImport(
      etat({
        phase: "result",
        ...fichier160Ko,
        preview: apercu({ ready: [{ matricule: "ETU2400001", note: "12" }], rejected, unchangedCount: 3 }),
      }),
      CODE_FEUILLE,
    );
    expect(d.summary.headline).toBe("1 note prête · 12 lignes refusées");
    expect(d.summary.rejectedList).toHaveLength(12);
    expect(d.summary.rejectedPhrase).toBe("Les 12 lignes refusées ne seront pas importées.");
    expect(d.primary.label).toBe("Remplir la feuille avec les 1 note");
  });

  it("aucune note valide : bouton « Remplir la feuille » inactif et phrase « Aucune note à importer. »", () => {
    const d = describeImport(
      etat({
        phase: "result",
        ...fichier160Ko,
        preview: apercu({
          ready: [],
          rejected: [{ line: 2, matricule: "ETU2400001", reason: "Note 25 : elle doit être comprise entre 0 et 20." }],
          unchangedCount: 4,
        }),
      }),
      CODE_FEUILLE,
    );
    expect(d.primary).toEqual({ label: "Remplir la feuille", disabled: true, action: "fill" });
    expect(d.summary.kind).toBe("empty");
    expect(d.summary.headline).toBe("0 note prête · 1 ligne refusée");
    expect(d.summary.emptyPhrase).toBe("Aucune note à importer.");
  });

  it("aucune note valide et aucune ligne refusée : bouton inactif et phrase", () => {
    const d = describeImport(
      etat({
        phase: "result",
        ...fichier160Ko,
        preview: apercu({ totalLines: 5, ready: [], rejected: [], unchangedCount: 4 }),
      }),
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

  it("la fenêtre utilise un envoi réel avec progression et les libellés des états", () => {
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
  });
});
