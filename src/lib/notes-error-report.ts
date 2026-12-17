import { neutralizeFormula, type CsvRejectedLine } from "./notes-csv";

export const ERROR_REPORT_HEADER = "ligne;matricule;nom;prenom;note_lue;motif";

function csvCell(value: string): string {
  const neutralized = neutralizeFormula(value ?? "");
  if (/[;"\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

/**
 * Rapport des erreurs, au même format que le modèle :
 * UTF-8 avec BOM, séparateur point-virgule, fin de ligne CRLF.
 * Toute valeur commençant par =, +, - ou @ est neutralisée.
 */
export function buildErrorReportCsv(rejected: CsvRejectedLine[]): string {
  const rows = rejected.map((r) =>
    [String(r.line), r.matricule, r.nom, r.prenom, r.noteLue, r.motif].map(csvCell).join(";"),
  );
  return "\uFEFF" + [ERROR_REPORT_HEADER, ...rows].join("\r\n") + "\r\n";
}

function slugEvaluation(label: string): string {
  const normalized = label.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = normalized.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (words.length === 0) return "Evaluation";
  const [first, ...rest] = words;
  return [first.charAt(0).toUpperCase() + first.slice(1).toLowerCase(), ...rest.map((w) => w.toLowerCase())].join("-");
}

export function buildErrorReportFileName(codeMatiere: string, evaluationLabel: string): string {
  return `${codeMatiere}_${slugEvaluation(evaluationLabel)}_erreurs.csv`;
}
