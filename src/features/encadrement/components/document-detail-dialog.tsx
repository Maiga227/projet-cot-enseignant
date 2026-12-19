"use client";

import { useEffect, useState } from "react";
import { ModalShell } from "@/features/support-cours/components/dialogs";
import { formatTailleFichier } from "@/features/support-cours/domain/rules";
import { api } from "../api/client";
import type { EncadrementDocumentView } from "../domain/types";

function tonStatut(statut: string): string {
  if (statut === "valide") return "bg-[#e3f4e8] text-[#166534]";
  if (statut === "commente") return "bg-[#fdf3e0] text-[#8a5a12]";
  return "bg-[#e8eef7] text-[#1B4B89]";
}

const STATUTS: readonly [string, string][] = [
  ["a_relire", "À relire"],
  ["commente", "Commenté"],
  ["valide", "Validé"],
];

export function DocumentDetailDialog({
  doc,
  onClose,
  onRefresh,
  onNouvelleVersion,
}: {
  doc: EncadrementDocumentView;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onNouvelleVersion: () => void;
}) {
  const [commentaire, setCommentaire] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [statutEnvoi, setStatutEnvoi] = useState(false);

  useEffect(() => {
    setCommentaire("");
    setCommentError(null);
  }, [doc.id]);

  const changerStatut = async (statut: string) => {
    if (statutEnvoi || doc.statut === statut) return;
    setStatutEnvoi(true);
    const res = await api.changerStatutDocument(doc.id, statut);
    setStatutEnvoi(false);
    if (res.ok) await onRefresh();
  };

  const ajouterCommentaire = async (event: React.FormEvent) => {
    event.preventDefault();
    setCommentError(null);
    const texte = commentaire.trim();
    if (!texte) {
      setCommentError("Le commentaire est obligatoire.");
      return;
    }
    setEnvoi(true);
    const res = await api.commenterDocument(doc.id, texte);
    setEnvoi(false);
    if (!res.ok) {
      setCommentError(res.message);
      return;
    }
    setCommentaire("");
    await onRefresh();
  };

  return (
    <ModalShell titleId="encadrement-doc-titre" onClose={onClose} maxWidthClass="md:max-w-[600px]">
      <h2 id="encadrement-doc-titre" className="break-words text-[1.125rem] font-bold text-[#16202b]">
        {doc.nom}
      </h2>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="inline-flex min-h-[22px] items-center rounded-full bg-[#dce8f7] px-2.5 py-0.5 text-[11px] font-medium leading-none text-[#1B4B89]">
          v{doc.version_courante}
        </span>
        <span className={`inline-flex min-h-[22px] items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-none ${tonStatut(doc.statut)}`}>
          {doc.statut_label}
        </span>
        <span className="text-[12px] text-[#5f7083]">{doc.type}</span>
      </div>

      <div className="mt-4 border-t border-[#e3e8ef] pt-3">
        <h3 className="text-[13px] font-semibold text-[#16202b]">Statut de relecture</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {STATUTS.map(([statut, label]) => (
            <button
              key={statut}
              type="button"
              aria-pressed={doc.statut === statut}
              disabled={statutEnvoi}
              onClick={() => void changerStatut(statut)}
              className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4B89] disabled:opacity-60 ${
                doc.statut === statut
                  ? "border-[#1B4B89] bg-[#1B4B89] text-white"
                  : "border-[#b9c6d8] bg-white text-[#1B4B89] hover:bg-[#f5f8fc]"
              }`}
            >
              {doc.statut === statut && (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-[#e3e8ef] pt-3">
        <h3 className="text-[13px] font-semibold text-[#16202b]">Versions</h3>
        <ul className="mt-1">
          {doc.versions.map((v) => (
            <li key={v.id} className="flex items-center gap-3 border-b border-[#e3e8ef] py-2">
              <span className="inline-flex min-h-[22px] shrink-0 items-center rounded-full bg-[#EEF1F6] px-2 text-[11px] font-semibold leading-none text-[#1B4B89]">
                {v.libelle}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-[14px] font-bold leading-tight text-[#16202b]">{v.nom_fichier}</p>
                <p className="mt-0.5 break-words text-[12px] leading-snug text-[#5f7083]">
                  {v.date_label} · {formatTailleFichier(v.taille) || `${v.taille} o`} ·{" "}
                  {v.depose_par === "encadre" ? "Déposé par l'encadré" : "Déposé par l'enseignant"}
                  {v.note_version ? ` — ${v.note_version}` : ""}
                </p>
              </div>
              <a
                href={`/api/v1/documents/${encodeURIComponent(doc.id)}/versions/${v.numero}/fichier`}
                aria-label={`Télécharger ${v.nom_fichier} (${v.libelle})`}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-[#b9c6d8] bg-white px-2.5 text-[12px] font-semibold text-[#1B4B89] hover:bg-[#f5f8fc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4B89]"
              >
                Télécharger
              </a>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onNouvelleVersion}
          className="mt-3 inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-[#b9c6d8] bg-white px-2.5 text-[12px] font-semibold text-[#1B4B89] hover:bg-[#f5f8fc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4B89]"
        >
          Déposer une nouvelle version
        </button>
      </div>

      <div className="mt-4 border-t border-[#e3e8ef] pt-3">
        <h3 className="text-[13px] font-semibold text-[#16202b]">Commentaires de relecture</h3>
        {doc.commentaires.length === 0 ? (
          <p className="mt-1 text-[12px] text-[#5f7083]">Aucun commentaire pour le moment.</p>
        ) : (
          <ul className="mt-1 space-y-2">
            {doc.commentaires.map((c) => (
              <li key={c.id} className="rounded-lg border border-[#e3e8ef] bg-[#f8fafc] px-3 py-2">
                <p className="text-[12px] font-semibold text-[#26313d]">
                  {c.auteur} · {c.date_label}
                </p>
                <p className="mt-0.5 break-words text-[13px] leading-snug text-[#26313d]">{c.texte}</p>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={(e) => void ajouterCommentaire(e)} noValidate className="mt-3">
          <label htmlFor="encadrement-doc-commentaire" className="mb-1 block text-[13px] font-semibold text-[#26313d]">
            Ajouter un commentaire
          </label>
          <textarea
            id="encadrement-doc-commentaire"
            value={commentaire}
            maxLength={2000}
            onChange={(event) => {
              setCommentaire(event.target.value);
              if (commentError) setCommentError(null);
            }}
            placeholder="Remarque de relecture à destination de l'encadré"
            aria-invalid={Boolean(commentError)}
            className={`min-h-[72px] w-full rounded-lg border px-3 py-2 text-base text-[#16202b] outline-none focus:border-[#1B4B89] focus:ring-2 focus:ring-[#1B4B89]/20 ${
              commentError ? "border-[#B42318]" : "border-[#cfd8e3]"
            }`}
          />
          {commentError && (
            <p role="alert" className="mt-2 text-center text-[13px] leading-snug text-[#B42318]">
              {commentError}
            </p>
          )}
          <div className="mt-3">
            <button
              type="submit"
              disabled={envoi}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-[#1B4B89] bg-[#1B4B89] px-3 text-[12px] font-semibold text-white hover:bg-[#153c70] disabled:opacity-60"
            >
              {envoi ? "Envoi…" : "Ajouter le commentaire"}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-[#b9c6d8] bg-white px-3 text-[13px] font-semibold text-[#1B4B89] hover:bg-[#f5f8fc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4B89]"
        >
          Fermer
        </button>
      </div>
    </ModalShell>
  );
}
