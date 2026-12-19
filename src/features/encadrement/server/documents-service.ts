import { db } from "@/lib/db";
import { createNotification } from "@/lib/notifications";
import { normaliserNom, validateSupportName } from "@/features/support-cours/domain/rules";
import { formatJourMois, partsNiamey } from "../domain/format";
import {
  initialesDe,
  statutDocumentLabel,
  type DocumentCommentaireView,
  type DocumentVersionView,
  type EncadrementDocumentView,
  type EncadrementDocumentsView,
  type StatutDocument,
} from "../domain/types";
import { ErreurApi } from "./http";

const TAILLE_MAX_DOCUMENT = 50 * 1024 * 1024;
const COMMENTAIRE_MAX = 2000;

function dateLabel(d: Date): string {
  const p = partsNiamey(d);
  return formatJourMois(`${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`);
}

function typeLisible(nom: string, mime?: string | null): string {
  const ext = nom.includes(".") ? nom.split(".").pop()?.toUpperCase() ?? "" : "";
  if (ext) return ext;
  if (mime?.includes("pdf")) return "PDF";
  return "Fichier";
}

function versionView(v: {
  id: string;
  numero: number;
  nomFichier: string;
  type: string;
  taille: number;
  noteVersion: string | null;
  deposePar: string;
  createdAt: Date;
}): DocumentVersionView {
  return {
    id: v.id,
    numero: v.numero,
    libelle: `v${v.numero}`,
    nom_fichier: v.nomFichier,
    type: v.type,
    taille: v.taille,
    note_version: v.noteVersion,
    depose_par: v.deposePar,
    cree_le: v.createdAt.toISOString(),
    date_label: dateLabel(v.createdAt),
  };
}

function commentaireView(c: {
  id: string;
  auteur: string;
  auteurRole: string;
  texte: string;
  createdAt: Date;
}): DocumentCommentaireView {
  return {
    id: c.id,
    auteur: c.auteur,
    auteur_role: c.auteurRole,
    texte: c.texte,
    cree_le: c.createdAt.toISOString(),
    date_label: dateLabel(c.createdAt),
  };
}

type DocBrut = {
  id: string;
  dossierId: string;
  nom: string;
  type: string;
  statut: string;
  noteVersion: string | null;
  currentVersion: number;
  createdAt: Date;
  versions: {
    id: string;
    numero: number;
    nomFichier: string;
    type: string;
    taille: number;
    noteVersion: string | null;
    deposePar: string;
    createdAt: Date;
  }[];
  commentaires: { id: string; auteur: string; auteurRole: string; texte: string; createdAt: Date }[];
};

function documentView(doc: DocBrut): EncadrementDocumentView {
  const statut: StatutDocument =
    doc.statut === "valide" || doc.statut === "commente" ? doc.statut : "a_relire";
  const versions = doc.versions
    .slice()
    .sort((a, b) => b.numero - a.numero)
    .map(versionView);
  return {
    id: doc.id,
    dossier_id: doc.dossierId,
    nom: doc.nom,
    type: doc.type,
    statut,
    statut_label: statutDocumentLabel(statut),
    version_courante: doc.currentVersion,
    note_version: doc.noteVersion,
    cree_le: doc.createdAt.toISOString(),
    date_label: dateLabel(doc.createdAt),
    versions,
    commentaires: doc.commentaires.slice().sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map(commentaireView),
  };
}

const INCLUDE_DOC = {
  versions: { orderBy: { numero: "desc" as const } },
  commentaires: { orderBy: { createdAt: "asc" as const } },
};

async function dossierAutorise(teacherId: string, dossierId: string, encadrementId?: string) {
  const dossier = await db.encadrementDossier.findUnique({
    where: { id: dossierId },
    include: { encadrement: { include: { student: { select: { firstName: true, lastName: true } } } } },
  });
  if (!dossier || (encadrementId && dossier.encadrementId !== encadrementId)) {
    throw new ErreurApi(404, "DOSSIER_INTROUVABLE", "Ce dossier n'existe plus.");
  }
  if (dossier.encadrement.teacherId !== teacherId) {
    throw new ErreurApi(403, "ACCES_REFUSE", "Vous n'avez pas accès à cet espace.");
  }
  return dossier;
}

async function documentAutorise(teacherId: string, documentId: string) {
  const document = await db.encadrementDocument.findUnique({
    where: { id: documentId },
    include: { dossier: { include: { encadrement: true } } },
  });
  if (!document) throw new ErreurApi(404, "DOCUMENT_INTROUVABLE", "Ce document n'existe plus.");
  if (document.dossier.encadrement.teacherId !== teacherId) {
    throw new ErreurApi(403, "ACCES_REFUSE", "Vous n'avez pas accès à cet espace.");
  }
  return document;
}

export async function getDocumentsView(
  teacherId: string,
  encadrementId: string,
  dossierId?: string | null,
): Promise<EncadrementDocumentsView | null> {
  const enc = await db.encadrement.findFirst({
    where: { id: encadrementId, teacherId },
    include: { student: { select: { id: true, firstName: true, lastName: true, studentNumber: true } } },
  });
  if (!enc) return null;

  const dossiers = await db.encadrementDossier.findMany({
    where: { encadrementId },
    include: {
      documents: { include: INCLUDE_DOC, orderBy: { updatedAt: "desc" } },
    },
    orderBy: [{ createdAt: "asc" }, { nom: "asc" }],
  });

  const choisi = dossierId ? dossiers.find((d) => d.id === dossierId) ?? null : null;
  return {
    encadrement: {
      id: enc.id,
      encadre: {
        id: enc.student.id,
        matricule: enc.student.studentNumber,
        nom: enc.student.lastName,
        prenom: enc.student.firstName,
        initiales: initialesDe(enc.student.firstName, enc.student.lastName),
      },
      niveau: enc.niveau,
      annee: enc.annee,
    },
    dossiers: dossiers.map((d) => ({
      id: d.id,
      nom: d.nom,
      nombre_documents: d.documents.length,
      documents: d.documents.map((doc) => documentView(doc as DocBrut)),
    })),
    dossier_courant: choisi?.id ?? null,
    dossier_manquant: Boolean(dossierId) && choisi === null,
  };
}

export async function listerDocumentsDossier(
  teacherId: string,
  dossierId: string,
): Promise<EncadrementDocumentView[]> {
  const dossier = await dossierAutorise(teacherId, dossierId);
  const docs = await db.encadrementDocument.findMany({
    where: { dossierId: dossier.id },
    include: INCLUDE_DOC,
    orderBy: { updatedAt: "desc" },
  });
  return docs.map((d) => documentView(d as DocBrut));
}

export async function createDossier(
  teacherId: string,
  encadrementId: string,
  nomBrut: string,
): Promise<{ id: string; nom: string }> {
  const enc = await db.encadrement.findFirst({ where: { id: encadrementId, teacherId }, select: { id: true } });
  if (!enc) throw new ErreurApi(404, "ENCADREMENT_INTROUVABLE", "Cet encadré n'existe plus.");
  const validation = validateSupportName(nomBrut, "FOLDER");
  if (!validation.ok) throw new ErreurApi(422, "VALIDATION", validation.error, { champs: { nom: validation.error } });

  const existants = await db.encadrementDossier.findMany({
    where: { encadrementId },
    select: { nom: true },
  });
  if (existants.some((d) => normaliserNom(d.nom) === normaliserNom(validation.name))) {
    throw new ErreurApi(409, "DOUBLON", `Un dossier « ${validation.name} » existe déjà.`, {
      champs: { nom: `Un dossier « ${validation.name} » existe déjà.` },
    });
  }
  const cree = await db.encadrementDossier.create({
    data: { encadrementId, nom: validation.name, createdById: teacherId },
  });
  return { id: cree.id, nom: cree.nom };
}

export async function renommerDossier(
  teacherId: string,
  encadrementId: string,
  dossierId: string,
  nomBrut: string,
): Promise<{ id: string; nom: string }> {
  const dossier = await dossierAutorise(teacherId, dossierId, encadrementId);
  const validation = validateSupportName(nomBrut, "FOLDER");
  if (!validation.ok) throw new ErreurApi(422, "VALIDATION", validation.error, { champs: { nom: validation.error } });

  const autres = await db.encadrementDossier.findMany({
    where: { encadrementId: dossier.encadrementId, id: { not: dossier.id } },
    select: { nom: true },
  });
  if (autres.some((d) => normaliserNom(d.nom) === normaliserNom(validation.name))) {
    throw new ErreurApi(409, "DOUBLON", `Un dossier « ${validation.name} » existe déjà.`, {
      champs: { nom: `Un dossier « ${validation.name} » existe déjà.` },
    });
  }
  const misAJour = await db.encadrementDossier.update({
    where: { id: dossier.id },
    data: { nom: validation.name },
  });
  return { id: misAJour.id, nom: misAJour.nom };
}

export async function supprimerDossier(
  teacherId: string,
  encadrementId: string,
  dossierId: string,
): Promise<{ id: string }> {
  const dossier = await dossierAutorise(teacherId, dossierId, encadrementId);
  await db.encadrementDossier.delete({ where: { id: dossier.id } });
  return { id: dossier.id };
}

export async function renommerDocument(
  teacherId: string,
  documentId: string,
  nomBrut: string,
): Promise<EncadrementDocumentView> {
  const doc = await documentAutorise(teacherId, documentId);
  const validation = validateSupportName(nomBrut, "FILE");
  if (!validation.ok) throw new ErreurApi(422, "VALIDATION", validation.error, { champs: { nom: validation.error } });
  const autres = await db.encadrementDocument.findMany({
    where: { dossierId: doc.dossierId, id: { not: doc.id } },
    select: { nom: true },
  });
  if (autres.some((d) => normaliserNom(d.nom) === normaliserNom(validation.name))) {
    throw new ErreurApi(409, "DOUBLON", `Un document « ${validation.name} » existe déjà ici.`, {
      champs: { nom: `Un document « ${validation.name} » existe déjà ici.` },
    });
  }
  const misAJour = await db.encadrementDocument.update({
    where: { id: doc.id },
    data: { nom: validation.name },
    include: INCLUDE_DOC,
  });
  return documentView(misAJour as DocBrut);
}

export async function supprimerDocument(teacherId: string, documentId: string): Promise<{ id: string }> {
  const doc = await documentAutorise(teacherId, documentId);
  await db.encadrementDocument.delete({ where: { id: doc.id } });
  return { id: doc.id };
}

export type DeposerDocumentInput = {
  file: File;
  nom?: string;
  noteVersion?: string;
  documentId?: string | null;
};

export async function deposerDocument(
  teacherId: string,
  dossierId: string,
  input: DeposerDocumentInput,
): Promise<EncadrementDocumentView> {
  const dossier = await dossierAutorise(teacherId, dossierId);
  const enc = dossier.encadrement;
  const file = input.file;
  if (!file || file.size <= 0) throw new ErreurApi(422, "FICHIER_VIDE", "Choisissez un fichier à déposer.");
  if (file.size > TAILLE_MAX_DOCUMENT) {
    throw new ErreurApi(413, "FICHIER_TROP_VOLUMINEUX", "Le fichier dépasse 50 Mo.");
  }
  const noteVersion = (input.noteVersion ?? "").trim().slice(0, 300) || null;
  const teacher = await db.teacher.findUnique({
    where: { id: teacherId },
    select: { firstName: true, lastName: true },
  });
  const nomEnseignant = teacher ? `${teacher.firstName} ${teacher.lastName}` : "L'enseignant";
  const content = Buffer.from(await file.arrayBuffer());
  const type = typeLisible(file.name, file.type);
  const maintenant = new Date();
  let documentId: string;
  let numero: number;

  if (input.documentId) {
    const doc = await db.encadrementDocument.findFirst({
      where: { id: input.documentId, dossierId },
    });
    if (!doc) throw new ErreurApi(404, "DOCUMENT_INTROUVABLE", "Ce document n'existe plus.");
    numero = doc.currentVersion + 1;
    await db.encadrementDocument.update({
      where: { id: doc.id },
      data: {
        currentVersion: numero,
        statut: "a_relire",
        noteVersion: noteVersion ?? doc.noteVersion,
        updatedAt: maintenant,
      },
    });
    await db.encadrementDocumentVersion.create({
      data: {
        documentId: doc.id,
        numero,
        nomFichier: file.name.slice(0, 180),
        type,
        taille: file.size,
        noteVersion,
        content,
        deposePar: "enseignant",
        deposeParId: teacherId,
        createdAt: maintenant,
      },
    });
    documentId = doc.id;
  } else {
    const nomChoisi = (input.nom ?? "").trim().slice(0, 180) || file.name.slice(0, 180);
    const cree = await db.encadrementDocument.create({
      data: {
        dossierId,
        nom: nomChoisi,
        type,
        statut: "a_relire",
        noteVersion,
        currentVersion: 1,
        createdById: teacherId,
        createdAt: maintenant,
        updatedAt: maintenant,
      },
    });
    await db.encadrementDocumentVersion.create({
      data: {
        documentId: cree.id,
        numero: 1,
        nomFichier: file.name.slice(0, 180),
        type,
        taille: file.size,
        noteVersion,
        content,
        deposePar: "enseignant",
        deposeParId: teacherId,
        createdAt: maintenant,
      },
    });
    documentId = cree.id;
    numero = 1;
  }

  const complet = await db.encadrementDocument.findUnique({
    where: { id: documentId },
    include: INCLUDE_DOC,
  });
  const vue = documentView(complet as DocBrut);

  await createNotification({
    studentId: enc.studentId,
    type: "DOCUMENT",
    title: `Document déposé — ${vue.nom}`,
    body: `${nomEnseignant} a déposé la version v${numero} de « ${vue.nom} »${noteVersion ? ` : ${noteVersion}` : "."}`,
    dedupeKey: `doc-version:${vue.id}:v${numero}`,
  });

  return vue;
}

export async function modifierStatutDocument(
  teacherId: string,
  documentId: string,
  statut: string,
): Promise<EncadrementDocumentView> {
  if (statut !== "a_relire" && statut !== "commente" && statut !== "valide") {
    throw new ErreurApi(422, "VALIDATION", "Statut de document invalide.");
  }
  const doc = await documentAutorise(teacherId, documentId);
  const updated = await db.encadrementDocument.update({
    where: { id: documentId },
    data: { statut, updatedAt: new Date() },
    include: INCLUDE_DOC,
  });
  const vue = documentView(updated as DocBrut);
  await createNotification({
    studentId: doc.dossier.encadrement.studentId,
    type: "DOCUMENT",
    title: `Document ${statutDocumentLabel(statut).toLowerCase()} — ${vue.nom}`,
    body: `Le document « ${vue.nom} » (v${vue.version_courante}) est maintenant : ${statutDocumentLabel(statut)}.`,
  });
  return vue;
}

export async function ajouterCommentaire(
  teacherId: string,
  documentId: string,
  texteBrut: string,
): Promise<EncadrementDocumentView> {
  const texte = texteBrut.trim();
  if (!texte) throw new ErreurApi(422, "VALIDATION", "Le commentaire est obligatoire.", { champs: { texte: "Le commentaire est obligatoire." } });
  if (texte.length > COMMENTAIRE_MAX) {
    throw new ErreurApi(422, "VALIDATION", `Le commentaire ne doit pas dépasser ${COMMENTAIRE_MAX} caractères.`);
  }
  const doc = await documentAutorise(teacherId, documentId);
  const teacher = await db.teacher.findUnique({ where: { id: teacherId }, select: { firstName: true, lastName: true } });
  const maintenant = new Date();
  await db.encadrementDocumentCommentaire.create({
    data: {
      documentId,
      auteur: teacher ? `${teacher.firstName} ${teacher.lastName}` : "Enseignant",
      auteurRole: "enseignant",
      texte,
      createdAt: maintenant,
    },
  });
  await db.encadrementDocument.update({
    where: { id: documentId },
    data: {
      statut: doc.statut === "a_relire" ? "commente" : doc.statut,
      updatedAt: maintenant,
    },
  });
  const complet = await db.encadrementDocument.findUnique({ where: { id: documentId }, include: INCLUDE_DOC });
  const vue = documentView(complet as DocBrut);
  await createNotification({
    studentId: doc.dossier.encadrement.studentId,
    type: "DOCUMENT",
    title: `Document commenté — ${vue.nom}`,
    body: `Un commentaire de relecture a été ajouté sur « ${vue.nom} » (v${vue.version_courante}) : ${texte.slice(0, 120)}`,
  });
  return vue;
}

export async function getVersionFichier(
  teacherId: string,
  documentId: string,
  numero: number,
): Promise<{ nomFichier: string; type: string; content: Buffer | null }> {
  await documentAutorise(teacherId, documentId);
  const version = await db.encadrementDocumentVersion.findUnique({
    where: { documentId_numero: { documentId, numero } },
  });
  if (!version) throw new ErreurApi(404, "VERSION_INTROUVABLE", "Cette version n'existe plus.");
  return { nomFichier: version.nomFichier, type: version.type, content: version.content ? Buffer.from(version.content) : null };
}

export async function getDocumentDetail(
  teacherId: string,
  documentId: string,
): Promise<EncadrementDocumentView> {
  await documentAutorise(teacherId, documentId);
  const doc = await db.encadrementDocument.findUnique({ where: { id: documentId }, include: INCLUDE_DOC });
  if (!doc) throw new ErreurApi(404, "DOCUMENT_INTROUVABLE", "Ce document n'existe plus.");
  return documentView(doc as DocBrut);
}
