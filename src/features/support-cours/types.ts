export type SupportCourseBase = {
  id: string;
  code: string;
  displayCode: string;
  title: string;
};

export type SupportTeacherCourse = SupportCourseBase & {
  labels: string[];
};

export type SupportFolderPreview = {
  id: string;
  name: string;
  mimeType: string | null;
};

export type SupportFolderItem = {
  id: string;
  kind: "FOLDER";
  name: string;
  owned: boolean;
  createdAt: string;
  dateLabel: string;
  dateTimeLabel: string;
  descendantCount: number;
  containsForeign: boolean;
  /** Dernier fichier ajouté dans le dossier (ou ses sous-dossiers), pour l'aperçu. */
  dernierFichier: SupportFolderPreview | null;
};

export type SupportFileItem = {
  id: string;
  kind: "FILE";
  name: string;
  owned: boolean;
  mimeType: string | null;
  sizeBytes: number | null;
  sizeLabel: string;
  createdAt: string;
  dateLabel: string;
  dateTimeLabel: string;
};

export type SupportBreadcrumb = {
  id: string;
  name: string;
};

export type SupportCourseView = {
  course: SupportCourseBase;
  labels: string[];
  /** Dossier courant ; null = racine de la matière. */
  folder: SupportBreadcrumb | null;
  /** Dossier parent du dossier courant ; null = racine. */
  parentFolder: SupportBreadcrumb | null;
  /** Chemin racine → dossier courant (pour « Destination »). */
  folderPath: SupportBreadcrumb[];
  folders: SupportFolderItem[];
  files: SupportFileItem[];
  totalChildren: number;
  /** Vrai si l'URL demandait un dossier qui n'existe plus. */
  folderMissing: boolean;
};

export type SupportMutationError = {
  status: number;
  code: string;
  detail: string;
};
