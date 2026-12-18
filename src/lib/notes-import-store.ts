import { randomUUID } from "node:crypto";
import type { CsvRejectedLine } from "./notes-csv";

/** Durée de vie d'une analyse servant au rapport d'erreurs. */
export const IMPORT_ANALYSIS_TTL_MS = 30 * 60 * 1000;

function maxStoredAnalyses(): number {
  return 100;
}

export type StoredImportAnalysis = {
  analysisId: string;
  teacherId: string;
  evaluationId: string;
  sheetCode: string;
  fileName: string;
  reportFileName: string;
  createdAt: number;
  expiresAt: number;
  rejected: CsvRejectedLine[];
};

type Entry = StoredImportAnalysis & { expired: boolean; expiredAt: number | null };

export type AnalysisLookup =
  | { status: "ok"; analysis: StoredImportAnalysis }
  | { status: "not-found" }
  | { status: "expired" };

export type SaveAnalysisInput = Omit<
  StoredImportAnalysis,
  "analysisId" | "createdAt" | "expiresAt"
>;

/**
 * Stockage local de test : les données du fichier ne sont gardées qu'en mémoire,
 * pour l'enseignant qui a lancé l'analyse, et effacées à l'expiration.
 * Aucune écriture en base ni dans les journaux.
 */
export class ImportAnalysisStore {
  private entries = new Map<string, Entry>();

  constructor(private readonly ttlMs: number = IMPORT_ANALYSIS_TTL_MS) {}

  save(input: SaveAnalysisInput, now: number = Date.now()): StoredImportAnalysis {
    this.sweep(now);

    // Une seule analyse conservée par enseignant et par feuille : la dernière.
    for (const [id, entry] of this.entries) {
      if (entry.teacherId === input.teacherId && entry.evaluationId === input.evaluationId) {
        this.entries.delete(id);
      }
    }

    const analysisId = randomUUID();
    const entry: Entry = {
      ...input,
      analysisId,
      createdAt: now,
      expiresAt: now + this.ttlMs,
      expired: false,
      expiredAt: null,
    };
    this.entries.set(analysisId, entry);

    while (this.entries.size > maxStoredAnalyses()) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }

    return entry;
  }

  get(
    analysisId: string,
    teacherId: string,
    evaluationId: string,
    now: number = Date.now(),
  ): AnalysisLookup {
    this.sweep(now);
    const entry = this.entries.get(analysisId);
    if (!entry || entry.teacherId !== teacherId || entry.evaluationId !== evaluationId) {
      return { status: "not-found" };
    }
    if (entry.expired) return { status: "expired" };
    if (now >= entry.expiresAt) {
      this.expire(entry);
      return { status: "expired" };
    }
    return { status: "ok", analysis: entry };
  }

  /** Efface immédiatement toutes les analyses (utilisé par les tests). */
  reset(): void {
    this.entries.clear();
  }

  private expire(entry: Entry): void {
    entry.expired = true;
    entry.expiredAt = entry.expiresAt;
    entry.rejected = [];
  }

  private sweep(now: number): void {
    for (const [id, entry] of this.entries) {
      if (!entry.expired && now >= entry.expiresAt) {
        this.expire(entry);
        continue;
      }
      // Le marqueur d'expiration ne contient plus de donnée d'étudiant.
      if (entry.expired && entry.expiredAt !== null && now - entry.expiredAt > this.ttlMs) {
        this.entries.delete(id);
      }
    }
  }
}

type GlobalWithImportStore = typeof globalThis & {
  __uconnectImportAnalysisStore?: ImportAnalysisStore;
};

const globalStore = globalThis as GlobalWithImportStore;

export const importAnalysisStore =
  globalStore.__uconnectImportAnalysisStore ??
  (globalStore.__uconnectImportAnalysisStore = new ImportAnalysisStore());
