"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { api } from "../api/client";
import {
  formatTaille,
  niveauAnneeCourt,
  type EncadrementDocumentView,
  type EncadrementDocumentsView,
} from "../domain/types";
import { FORMATS_FICHIERS_ACCEPTES } from "../domain/validation";
import {
  EmptyState,
  ErrorState,
  OfflineBanner,
  SkeletonLines,
  StatusChip,
  TeacherFooter,
  Toast,
} from "./ui";
import { IconCheck, IconClose, IconDownload, IconFile, IconFolder } from "./icons";

type UploadState = {
  dossierId: string;
  documentId: string | null;
  docNom: string | null;
  file: File | null;
  noteVersion: string;
  progress: number;
  phase: "idle" | "sending" | "error";
  error: string | null;
};

function tonePourStatut(statut: string): "default" | "warn" | "ok" {
  if (statut === "valide") return "ok";
  if (statut === "commente") return "warn";
  return "default";
}

export function DocumentsView({
  initialView,
  encadrementId,
  initialDossierId,
}: {
  initialView: EncadrementDocumentsView;
  encadrementId: string;
  initialDossierId: string | null;
}) {
  const [data, setData] = useState(initialView);
  const [dossierId, setDossierId] = useState<string | null>(initialDossierId);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [dossierNom, setDossierNom] = useState("");
  const [dossierError, setDossierError] = useState<string | null>(null);
  const [dossierSending, setDossierSending] = useState(false);
  const [docId, setDocId] = useState<string | null>(null);
  const [upload, setUpload] = useState<UploadState | null>(null);
  const [commentaire, setCommentaire] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentSending, setCommentSending] = useState(false);
  const [statutSending, setStatutSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const retourHref = `/enseignant/encadres/${encodeURIComponent(encadrementId)}`;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!newFolderOpen && !upload && !docId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (upload) setUpload(null);
      else if (newFolderOpen) setNewFolderOpen(false);
      else setDocId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newFolderOpen, upload, docId]);

  const dossierCourant = useMemo(
    () => (dossierId ? data.dossiers.find((d) => d.id === dossierId) ?? null : null),
    [data.dossiers, dossierId],
  );
  const docSelectionne: EncadrementDocumentView | null = useMemo(() => {
    if (!docId) return null;
    for (const d of data.dossiers) {
      const found = d.documents.find((doc) => doc.id === docId);
      if (found) return found;
    }
    return null;
  }, [data.dossiers, docId]);

  const hrefDossier = (id: string | null) =>
    `${retourHref}/documents${id ? `?dossier=${encodeURIComponent(id)}` : ""}`;

  const choisirDossier = (id: string | null) => {
    setDossierId(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", hrefDossier(id));
    }
  };

  const rafraichir = async (): Promise<EncadrementDocumentsView | null> => {
    setLoading(true);
    setLoadError(null);
    const res = await api.documentsView(encadrementId);
    setLoading(false);
    if (!res.ok) {
      setLoadError(res.message);
      return null;
    }
    setData(res.data);
    return res.data;
  };

  const creerDossier = async (event: React.FormEvent) => {
    event.preventDefault();
    setDossierError(null);
    const nom = dossierNom.trim();
    if (!nom) {
      setDossierError("Le nom du dossier est obligatoire.");
      return;
    }
    setDossierSending(true);
    const res = await api.creerDossier(encadrementId, nom);
    setDossierSending(false);
    if (!res.ok) {
      const errChamp = res.details?.champs as Record<string, unknown> | undefined;
      setDossierError(typeof errChamp?.nom === "string" ? errChamp.nom : res.message);
      return;
    }
    setNewFolderOpen(false);
    setDossierNom("");
    await rafraichir();
    choisirDossier(res.data.id);
    setToast("Dossier créé.");
  };

  const ouvrirUpload = (dossierCible: string | null, doc?: EncadrementDocumentView) => {
    if (!dossierCible) {
      setToast("Créez d'abord un dossier pour y déposer un document.");
      return;
    }
    if (doc) setDocId(null);
    setUpload({
      dossierId: dossierCible,
      documentId: doc?.id ?? null,
      docNom: doc?.nom ?? null,
      file: null,
      noteVersion: "",
      progress: 0,
      phase: "idle",
      error: null,
    });
  };

  const soumettreUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!upload) return;
    if (!upload.file) {
      setUpload({ ...upload, phase: "error", error: "Choisissez un fichier à déposer." });
      return;
    }
    setUpload({ ...upload, phase: "sending", progress: 0, error: null });
    const form = new FormData();
    form.set("fichier", upload.file);
    form.set("note_de_version", upload.noteVersion.trim());
    if (upload.documentId) form.set("document_id", upload.documentId);
    const res = await api.deposerDocument(upload.dossierId, form, (p) =>
      setUpload((u) => (u ? { ...u, progress: p } : u)),
    );
    if (res.ok) {
      const doc = res.data;
      setUpload(null);
      await rafraichir();
      choisirDossier(upload.dossierId);
      setToast(`Document déposé (v${doc.version_courante}).`);
      if (upload.documentId) setDocId(doc.id);
    } else {
      setUpload((u) =>
        u ? { ...u, phase: "error", error: res.message, progress: 0 } : u,
      );
    }
  };

  const changerStatut = async (statut: string) => {
    if (!docSelectionne) return;
    setStatutSending(true);
    const res = await api.changerStatutDocument(docSelectionne.id, statut);
    setStatutSending(false);
    if (!res.ok) {
      setToast(res.message);
      return;
    }
    await rafraichir();
    setToast(`Statut : ${res.data.statut_label}.`);
  };

  const ajouterCommentaire = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!docSelectionne) return;
    setCommentError(null);
    const texte = commentaire.trim();
    if (!texte) {
      setCommentError("Le commentaire est obligatoire.");
      return;
    }
    setCommentSending(true);
    const res = await api.commenterDocument(docSelectionne.id, texte);
    setCommentSending(false);
    if (!res.ok) {
      setCommentError(res.message);
      return;
    }
    setCommentaire("");
    await rafraichir();
    setToast("Commentaire ajouté.");
  };

  const encadre = data.encadrement;
  const nomComplet = `${encadre.encadre.prenom} ${encadre.encadre.nom}`;

  return (
    <section className={`page ${styles.root}`}>
      <OfflineBanner />
      <div className={styles.s4Scroll}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <Link href={retourHref} className={styles.linkBack}>
            <span aria-hidden="true" style={{ marginRight: 4 }}>
              ‹
            </span>{" "}
            Espace d&apos;encadrement
          </Link>
          <h1 className={styles.pageTitle} style={{ marginTop: 2 }}>
            Documents
          </h1>
          <p className={styles.subtitle}>
            {nomComplet} · {niveauAnneeCourt(encadre.niveau, encadre.annee)}
          </p>

          <div className={styles.s4Toolbar}>
            <button
              type="button"
              className={`${styles.btnSecondary} ${styles.s4ToolbarBtn}`}
              onClick={() => {
                setDossierNom("");
                setDossierError(null);
                setNewFolderOpen(true);
              }}
            >
              Nouveau dossier
            </button>
            <button
              type="button"
              className={`${styles.btnPrimary} ${styles.s4ToolbarBtn}`}
              onClick={() => ouvrirUpload(dossierId ?? data.dossiers[0]?.id ?? null)}
              disabled={data.dossiers.length === 0}
            >
              Déposer un document
            </button>
          </div>

          {data.dossier_manquant && (
            <p className={styles.conflictBanner} role="alert">
              Ce dossier n&apos;existe plus. Revenez à la liste des dossiers.
            </p>
          )}
          {loadError && (
            <ErrorState message={loadError} onRetry={() => void rafraichir()} />
          )}

          {loading && data.dossiers.length === 0 ? (
            <SkeletonLines count={5} height={18} />
          ) : data.dossiers.length === 0 ? (
            <EmptyState title="Aucun dossier pour le moment.">
              Créez un dossier (Bibliographie, Chapitres, Données…) pour classer les documents de l&apos;encadré.
            </EmptyState>
          ) : (
            <>
              <ul className={styles.foldersGrid} aria-label="Dossiers de l'encadré">
                {data.dossiers.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      className={`${styles.folderTile} ${d.id === dossierId ? styles.folderTileActive : ""}`}
                      aria-pressed={d.id === dossierId}
                      onClick={() => choisirDossier(d.id)}
                    >
                      <span className={styles.folderIcon}>
                        <IconFolder size={32} />
                      </span>
                      <span className={styles.folderName}>{d.nom}</span>
                      <span className={styles.folderCount}>
                        {d.nombre_documents} document{d.nombre_documents > 1 ? "s" : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {dossierCourant ? (
                <section aria-label={`Documents du dossier ${dossierCourant.nom}`}>
                  <div className={styles.breadcrumb}>
                    <button
                      type="button"
                      className={styles.breadcrumbBtn}
                      onClick={() => choisirDossier(null)}
                    >
                      Tous les dossiers
                    </button>
                    <span aria-hidden="true">›</span>
                    <span>{dossierCourant.nom}</span>
                  </div>
                  {dossierCourant.documents.length === 0 ? (
                    <p className={styles.s4Empty}>
                      Ce dossier est vide. Déposez un document avec sa note de version.
                    </p>
                  ) : (
                    <ul className={styles.docsList} aria-label="Documents">
                      {dossierCourant.documents.map((doc) => (
                        <li key={doc.id}>
                          <button
                            type="button"
                            className={styles.docRow}
                            onClick={() => {
                              setCommentaire("");
                              setCommentError(null);
                              setDocId(doc.id);
                            }}
                          >
                            <span className={styles.docRowTop}>
                              <span className={styles.docIcon}>
                                <IconFile size={22} />
                              </span>
                              <span className={styles.docInfo}>
                                <span className={styles.docName} style={{ display: "block" }}>
                                  {doc.nom}
                                </span>
                                <span className={styles.docMeta} style={{ display: "block" }}>
                                  {doc.type} · {doc.date_label}
                                  {doc.note_version ? ` · ${doc.note_version}` : ""}
                                </span>
                              </span>
                            </span>
                            <span className={styles.docRowBottom}>
                              <span className={styles.docVersion}>v{doc.version_courante}</span>
                              <StatusChip tone={tonePourStatut(doc.statut)}>{doc.statut_label}</StatusChip>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ) : (
                <p className={styles.s4Empty}>
                  Choisissez un dossier ci-dessus pour afficher ses documents.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      <TeacherFooter />

      {/* ---- Nouveau dossier ---- */}
      {newFolderOpen && (
        <div className={styles.modalBackdrop} role="presentation" onClick={() => setNewFolderOpen(false)}>
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dossier-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h2 id="dossier-modal-title" className={styles.modalTitle}>
                Nouveau dossier
              </h2>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Fermer"
                onClick={() => setNewFolderOpen(false)}
              >
                <IconClose size={20} />
              </button>
            </div>
            <form onSubmit={(e) => void creerDossier(e)} noValidate>
              <div className={styles.modalBody}>
                <div className={styles.dialogField}>
                  <label className={styles.label} htmlFor="dossier-nom">
                    Nom du dossier
                  </label>
                  <input
                    id="dossier-nom"
                    className={`${styles.input} ${dossierError ? styles.inputError : ""}`}
                    value={dossierNom}
                    maxLength={60}
                    onChange={(e) => {
                      setDossierNom(e.target.value);
                      setDossierError(null);
                    }}
                    placeholder="Ex. Chapitres"
                    autoComplete="off"
                    autoFocus
                    aria-invalid={Boolean(dossierError)}
                    aria-describedby={dossierError ? "dossier-nom-err" : undefined}
                  />
                  {dossierError && (
                    <p id="dossier-nom-err" className={styles.errorText}>
                      {dossierError}
                    </p>
                  )}
                </div>
              </div>
              <div className={styles.modalFoot}>
                <button type="submit" className={styles.btnPrimary} disabled={dossierSending}>
                  {dossierSending ? "Création…" : "Créer le dossier"}
                </button>
                <button type="button" className={styles.btnSecondary} onClick={() => setNewFolderOpen(false)}>
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---- Dépôt / nouvelle version ---- */}
      {upload && (
        <div className={styles.modalBackdrop} role="presentation" onClick={() => setUpload(null)}>
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h2 id="upload-modal-title" className={styles.modalTitle}>
                {upload.documentId ? `Nouvelle version — ${upload.docNom}` : "Déposer un document"}
              </h2>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Fermer"
                onClick={() => setUpload(null)}
              >
                <IconClose size={20} />
              </button>
            </div>
            <form onSubmit={(e) => void soumettreUpload(e)} noValidate>
              <div className={styles.modalBody}>
                <p className={styles.subtitle} style={{ margin: 0 }}>
                  Dossier : {data.dossiers.find((d) => d.id === upload.dossierId)?.nom ?? "—"}
                </p>
                <div className={styles.dialogField}>
                  <label className={styles.label} htmlFor="upload-fichier">
                    Fichier
                  </label>
                  <input
                    ref={fileInputRef}
                    id="upload-fichier"
                    type="file"
                    className={styles.input}
                    accept={FORMATS_FICHIERS_ACCEPTES.join(",")}
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setUpload((u) => (u ? { ...u, file: f, error: null, phase: "idle", progress: 0 } : u));
                    }}
                    aria-describedby="upload-fichier-hint"
                  />
                  <p id="upload-fichier-hint" className={styles.hintText}>
                    {upload.file
                      ? `${upload.file.name} · ${formatTaille(upload.file.size)}`
                      : "PDF, Word, Excel, PowerPoint, images, texte ou ZIP (50 Mo max.)."}
                  </p>
                </div>
                <div className={styles.dialogField}>
                  <label className={styles.label} htmlFor="upload-note">
                    Note de version
                  </label>
                  <textarea
                    id="upload-note"
                    className={`${styles.textarea} ${styles.dialogTextarea}`}
                    value={upload.noteVersion}
                    maxLength={300}
                    onChange={(e) => setUpload((u) => (u ? { ...u, noteVersion: e.target.value } : u))}
                    placeholder="Ex. Ajout des résultats numériques en annexe"
                  />
                </div>
                {upload.phase === "sending" && (
                  <div>
                    <p className={styles.hintText} style={{ marginBottom: 4 }}>
                      Envoi en cours… {upload.progress} %
                    </p>
                    <div className={styles.progressTrack} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={upload.progress}>
                      <div className={styles.progressFill} style={{ width: `${upload.progress}%` }} />
                    </div>
                  </div>
                )}
                {upload.error && (
                  <p className={styles.errorText} role="alert">
                    {upload.error}
                  </p>
                )}
              </div>
              <div className={styles.modalFoot}>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={upload.phase === "sending" || !upload.file}
                >
                  {upload.phase === "sending"
                    ? "Envoi…"
                    : upload.phase === "error"
                      ? "Réessayer"
                      : upload.documentId
                        ? "Déposer la version"
                        : "Déposer le document"}
                </button>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setUpload(null)}
                  disabled={upload.phase === "sending"}
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---- Détail d'un document : versions, statut, commentaires ---- */}
      {docSelectionne && (
        <div className={styles.modalBackdrop} role="presentation" onClick={() => setDocId(null)}>
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-modal-title"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(640px, 100%)" }}
          >
            <div className={styles.modalHead}>
              <h2 id="doc-modal-title" className={styles.modalTitle}>
                {docSelectionne.nom}
              </h2>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Fermer"
                onClick={() => setDocId(null)}
              >
                <IconClose size={20} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                <span className={styles.docVersion}>v{docSelectionne.version_courante}</span>
                <StatusChip tone={tonePourStatut(docSelectionne.statut)}>
                  {docSelectionne.statut_label}
                </StatusChip>
                <span className={styles.hintText}>{docSelectionne.type}</span>
              </div>

              <section aria-labelledby="doc-statut-title">
                <h3 id="doc-statut-title" className={styles.sectionTitle} style={{ fontSize: 14 }}>
                  Statut de relecture
                </h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {(
                    [
                      ["a_relire", "À relire"],
                      ["commente", "Commenté"],
                      ["valide", "Validé"],
                    ] as const
                  ).map(([statut, label]) => (
                    <button
                      key={statut}
                      type="button"
                      className={`${styles.btnSmall} ${
                        docSelectionne.statut === statut ? styles.btnPrimary : styles.btnSecondary
                      }`}
                      aria-pressed={docSelectionne.statut === statut}
                      disabled={statutSending}
                      onClick={() => void changerStatut(statut)}
                    >
                      {docSelectionne.statut === statut && <IconCheck size={14} />}
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              <section aria-labelledby="doc-versions-title">
                <h3 id="doc-versions-title" className={styles.sectionTitle} style={{ fontSize: 14 }}>
                  Versions
                </h3>
                <ul className={styles.versionList}>
                  {docSelectionne.versions.map((v) => (
                    <li key={v.id} className={styles.versionRow}>
                      <span className={styles.docVersion}>{v.libelle}</span>
                      <div className={styles.versionMain}>
                        <p className={styles.versionName}>{v.nom_fichier}</p>
                        <p className={styles.versionMeta}>
                          {v.date_label} · {formatTaille(v.taille)} ·{" "}
                          {v.depose_par === "encadre" ? "Déposé par l'encadré" : "Déposé par l'enseignant"}
                          {v.note_version ? ` — ${v.note_version}` : ""}
                        </p>
                      </div>
                      <a
                        href={`/api/v1/documents/${encodeURIComponent(docSelectionne.id)}/versions/${v.numero}/fichier`}
                        className={styles.iconBtn}
                        aria-label={`Télécharger ${v.nom_fichier} (${v.libelle})`}
                        title="Télécharger"
                      >
                        <IconDownload size={20} />
                      </a>
                    </li>
                  ))}
                </ul>
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() => ouvrirUpload(docSelectionne.dossier_id, docSelectionne)}
                  >
                    Déposer une nouvelle version
                  </button>
                </div>
              </section>

              <section aria-labelledby="doc-commentaires-title">
                <h3 id="doc-commentaires-title" className={styles.sectionTitle} style={{ fontSize: 14 }}>
                  Commentaires de relecture
                </h3>
                {docSelectionne.commentaires.length === 0 ? (
                  <p className={styles.hintText}>Aucun commentaire pour le moment.</p>
                ) : (
                  <ul className={styles.commentList}>
                    {docSelectionne.commentaires.map((c) => (
                      <li key={c.id} className={styles.commentItem}>
                        <p className={styles.commentAuthor}>
                          {c.auteur} · {c.date_label}
                        </p>
                        <p className={styles.commentText}>{c.texte}</p>
                      </li>
                    ))}
                  </ul>
                )}
                <form onSubmit={(e) => void ajouterCommentaire(e)} noValidate style={{ marginTop: 10 }}>
                  <div className={styles.dialogField}>
                    <label className={styles.label} htmlFor="doc-commentaire">
                      Ajouter un commentaire
                    </label>
                    <textarea
                      id="doc-commentaire"
                      className={`${styles.textarea} ${styles.dialogTextarea} ${commentError ? styles.inputError : ""}`}
                      value={commentaire}
                      maxLength={2000}
                      onChange={(e) => {
                        setCommentaire(e.target.value);
                        setCommentError(null);
                      }}
                      placeholder="Remarque de relecture à destination de l'encadré"
                      aria-invalid={Boolean(commentError)}
                    />
                    {commentError && (
                      <p className={styles.errorText} role="alert">
                        {commentError}
                      </p>
                    )}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <button type="submit" className={styles.btnPrimary} disabled={commentSending}>
                      {commentSending ? "Envoi…" : "Ajouter le commentaire"}
                    </button>
                  </div>
                </form>
              </section>
            </div>
            <div className={styles.modalFoot}>
              <button type="button" className={styles.btnSecondary} onClick={() => setDocId(null)}>
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </section>
  );
}
