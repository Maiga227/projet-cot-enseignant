"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TeacherFooter } from "./ui";
import { IconPlus, IconTrash, IconLink, IconImage, IconFormat, IconMinimize, IconMaximize, IconMore, IconReply, IconReplyAll, IconForward, IconSend } from "./icons";
import { api } from "../api/client";
import type { MailComposeView, MailDirectoryResponse, MailParticipant } from "../domain/mail";
import { sanitizeHtml } from "../domain/sanitize";
import { formatTaille } from "../domain/types";
import { Toast } from "./ui";

type PendingPiece = {
  localId: string;
  nom: string;
  taille: number;
  progression: number;
  erreur: string | null;
  id: string | null;
};



function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function formatHeure(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function MailComposer({
  initial,
  directory,
  brouillonId: initialBrouillonId,
  retour,
}: {
  initial: MailComposeView;
  directory: MailDirectoryResponse;
  brouillonId: string | null;
  retour: string;
}) {
  const router = useRouter();
  const [de] = useState(initial.de);
  const [a, setA] = useState<MailParticipant[]>(initial.a);
  const [cc, setCc] = useState<MailParticipant[]>(initial.cc);
  const [cci, setCci] = useState<MailParticipant[]>(initial.cci);
  const [showCc, setShowCc] = useState(initial.cc.length > 0 || initial.cci.length > 0);
  const [objet, setObjet] = useState(initial.objet);
  const [corps, setCorps] = useState(initial.corps_html);
  const [pieces, setPieces] = useState<PendingPiece[]>(
    initial.pieces_jointes.map((p) => ({
      localId: p.id,
      nom: p.nom,
      taille: p.taille,
      progression: 100,
      erreur: null,
      id: p.id,
    }))
  );
  const [brouillonId, setBrouillonId] = useState<string | null>(initialBrouillonId);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [formatVisible, setFormatVisible] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [menuPlus, setMenuPlus] = useState(false);
  const [menuProgrammer, setMenuProgrammer] = useState(false);
  const [programmeLe, setProgrammeLe] = useState("");
  const [queryA, setQueryA] = useState("");
  const [queryCc, setQueryCc] = useState("");
  const [queryCci, setQueryCci] = useState("");
  const [activeField, setActiveField] = useState<"a" | "cc" | "cci" | null>(null);
  const [errorsA, setErrorsA] = useState<string | null>(null);
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);

  const bodyRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoModeRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);
  const idemKeyRef = useRef<string>(uid());
  const initialSetRef = useRef(false);

  // Set initial body html once.
  useEffect(() => {
    if (bodyRef.current && !initialSetRef.current) {
      bodyRef.current.innerHTML = sanitizeHtml(initial.corps_html);
      initialSetRef.current = true;
    }
  }, [initial.corps_html]);

  // Autosave on dirty (5s).
  useEffect(() => {
    if (!dirtyRef.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void saveBrouillon();
    }, 5000);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, cc, cci, objet, corps, pieces]);

  function markDirty() {
    dirtyRef.current = true;
  }

  async function saveBrouillon(): Promise<boolean> {
    // Build payload; skip if completely empty.
    const hasContent =
      a.length > 0 ||
      cc.length > 0 ||
      cci.length > 0 ||
      objet.trim().length > 0 ||
      (bodyRef.current?.innerText?.trim().length ?? 0) > 0 ||
      pieces.some((p) => p.id);
    if (!hasContent && !brouillonId) return true;
    setSaveState("saving");
    try {
      const html = bodyRef.current?.innerHTML ?? corps;
      const clean = sanitizeHtml(html);
      const ids = pieces.filter((p) => p.id).map((p) => p.id as string);
      const payload = {
        mode: initial.mode,
        fil_id: initial.fil_id,
        a: a.map((p) => ({ id: p.id, nom: p.nom, initiales: p.initiales, role: p.role })),
        cc: cc.map((p) => ({ id: p.id, nom: p.nom, initiales: p.initiales, role: p.role })),
        cci: cci.map((p) => ({ id: p.id, nom: p.nom, initiales: p.initiales, role: p.role })),
        objet,
        corps_html: clean,
        pieces_jointes: ids,
      };
      let id = brouillonId;
      if (!id) {
        id = uid();
        setBrouillonId(id);
      }
      const res = await api.enregistrerBrouillon(id, payload);
      setSavedAt(formatHeure(new Date()));
      setSaveState("saved");
      // update brouillonId from server? server uses our id. keep.
      void res;
      return true;
    } catch {
      setSaveState("error");
      return false;
    }
  }

  function hasContent(): boolean {
    return (
      a.length > 0 ||
      cc.length > 0 ||
      cci.length > 0 ||
      objet.trim().length > 0 ||
      (bodyRef.current?.innerText?.trim().length ?? 0) > 0 ||
      pieces.some((p) => p.id)
    );
  }

  async function fermer() {
    if (hasContent()) {
      await saveBrouillon();
    }
    router.push(retour);
  }

  async function supprimerBrouillon() {
    if (brouillonId) {
      try {
        await api.supprimerBrouillon(brouillonId);
      } catch {}
    }
    router.push(retour);
    window.dispatchEvent(new Event("schoolapp:mail-refresh"));
  }

  async function envoyer(programme?: string) {
    setSendError(null);
    if (initial.mode !== "repondre" && initial.mode !== "repondre_a_tous" && a.length === 0) {
      setErrorsA("Ajoutez au moins un destinataire.");
      return;
    }
    if (objet.trim() === "") {
      const ok = window.confirm("Envoyer sans objet ?");
      if (!ok) return;
    }
    setSending(true);
    try {
      const html = sanitizeHtml(bodyRef.current?.innerHTML ?? "");
      const ids = pieces.filter((p) => p.id).map((p) => p.id as string);
      if (programme) {
        const r = await api.programmerEnvoi({
          mode: initial.mode,
          a: a.map((p) => p.id),
          cc: cc.map((p) => p.id),
          cci: cci.map((p) => p.id),
          objet,
          corps_html: html,
          pieces_jointes: ids,
          envoyer_le: programme,
          fil_id: initial.fil_id,
        });
        if (!r.ok) throw new Error(r.message);
        if (brouillonId) {
          try { await api.supprimerBrouillon(brouillonId); } catch {}
        }
        window.dispatchEvent(new Event("schoolapp:mail-refresh"));
        router.push(retour);
        return;
      }
      let res;
      if (initial.mode === "repondre" || initial.mode === "repondre_a_tous") {
        if (!initial.fil_id) throw new Error("Fil manquant.");
        res = await api.repondreFil(initial.fil_id, {
          mode: initial.mode,
          a: a.map((p) => p.id),
          cc: cc.map((p) => p.id),
          cci: cci.map((p) => p.id),
          objet,
          corps_html: html,
          pieces_jointes: ids,
        }, idemKeyRef.current);
      } else {
        res = await api.envoyerMail({
          mode: initial.mode,
          a: a.map((p) => p.id),
          cc: cc.map((p) => p.id),
          cci: cci.map((p) => p.id),
          objet,
          corps_html: html,
          pieces_jointes: ids,
        }, idemKeyRef.current);
      }
      if (!res.ok) throw new Error(res.message);
      if (brouillonId) {
        try {
          await api.supprimerBrouillon(brouillonId);
        } catch {}
      }
      try {
        sessionStorage.setItem(
          "uconnect:mail-toast",
          JSON.stringify({ filId: res.data.id, texte: "Message envoyé" })
        );
      } catch {}
      window.dispatchEvent(new Event("schoolapp:mail-refresh"));
      router.push(retour);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Envoi impossible.");
    } finally {
      setSending(false);
    }
  }

  async function televerser(file: File, insererApres = false): Promise<string | null> {
    const localId = uid();
    setPieces((prev) => [
      ...prev,
      { localId, nom: file.name, taille: file.size, progression: 0, erreur: null, id: null },
    ]);
    try {
      const res = await api.televerserFichier(file, (pct) => {
        setPieces((prev) =>
          prev.map((x) => (x.localId === localId ? { ...x, progression: pct } : x))
        );
      });
      if (!res.ok) throw new Error(res.message);
      setPieces((prev) =>
        prev.map((x) =>
          x.localId === localId ? { ...x, progression: 100, id: res.data.id } : x
        )
      );
      if (insererApres && /\.(png|jpe?g|gif|webp)$/i.test(file.name)) {
        insererImage(res.data.id, file.name);
      }
      markDirty();
      return res.data.id;
    } catch (e) {
      setPieces((prev) =>
        prev.map((x) =>
          x.localId === localId
            ? { ...x, erreur: e instanceof Error ? e.message : "Échec" }
            : x
        )
      );
      return null;
    }
  }

  function insererImage(id: string, nom: string) {
    const el = bodyRef.current;
    if (!el) return;
    el.focus();
    const html = `<img src="/api/v1/fichiers/${id}/contenu?inline=1" alt="${nom.replace(/"/g, "&quot;")}" />`;
    document.execCommand("insertHTML", false, html);
    markDirty();
    setCorps(el.innerHTML);
  }

  function exec(cmd: string, value?: string) {
    const el = bodyRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(cmd, false, value);
    markDirty();
    setCorps(el.innerHTML);
    refreshFormatState();
  }

  function refreshFormatState() {
    try {
      setBold(document.queryCommandState("bold"));
      setItalic(document.queryCommandState("italic"));
      setUnderline(document.queryCommandState("underline"));
    } catch {}
  }

  function ajouterParticipant(p: MailParticipant, target: "a" | "cc" | "cci") {
    const setter = target === "a" ? setA : target === "cc" ? setCc : setCci;
    setter((prev) => (prev.some((x) => x.id === p.id) ? prev : [...prev, p]));
    if (target === "a") setQueryA("");
    if (target === "cc") setQueryCc("");
    if (target === "cci") setQueryCci("");
    setActiveField(null);
    markDirty();
  }

  function retirerParticipant(id: string, target: "a" | "cc" | "cci") {
    const setter = target === "a" ? setA : target === "cc" ? setCc : setCci;
    setter((prev) => prev.filter((x) => x.id !== id));
    markDirty();
  }

  function filtreDirectory(q: string, exclude: Set<string>): MailDirectoryResponse["interlocuteurs"] {
    const needle = q.trim().toLowerCase();
    const all = directory.interlocuteurs;
    return all
      .filter((p) => !exclude.has(p.id))
      .filter((p) => {
        if (!needle) return true;
        return (
          p.nom.toLowerCase().includes(needle) ||
          p.sous_titre.toLowerCase().includes(needle)
        );
      })
      .slice(0, 8);
  }

  const titre =
    initial.mode === "repondre"
      ? "Répondre"
      : initial.mode === "repondre_a_tous"
      ? "Répondre à tous"
      : initial.mode === "transferer"
      ? "Transférer"
      : "Nouveau message";

  const excludeA = new Set(a.map((p) => p.id));
  const excludeCc = new Set([...a.map((p) => p.id), ...cc.map((p) => p.id)]);
  const excludeCci = new Set([...a.map((p) => p.id), ...cc.map((p) => p.id), ...cci.map((p) => p.id)]);

  return (
    <div className="mailComposePage">
      <div className="mailComposeTop mailMobileOnly">
        <button type="button" className="mailIconBtn" aria-label="Fermer" onClick={fermer}>
          ✕
        </button>
        <div className="mailComposeTopSpacer" />
        <button
          type="button"
          className="mailIconBtn"
          aria-label="Joindre un fichier"
          onClick={() => fileInputRef.current?.click()}
        >
          📎
        </button>
        <button
          type="button"
          className="mailIconBtn mailComposeSendIcon"
          aria-label="Envoyer"
          disabled={sending}
          onClick={() => envoyer()}
        >
          <IconSend size={16} />
        </button>
        <button
          type="button"
          className="mailIconBtn"
          aria-label="Plus d'options"
          onClick={() => setMenuPlus((v) => !v)}
        >
          <IconMore size={16} />
        </button>
        {menuPlus ? (
          <div className="mailMenu mailMenuRight" role="menu">
            <button
              type="button"
              className="mailMenuItem"
              role="menuitem"
              onClick={() => {
                setMenuPlus(false);
                setFormatVisible((v) => !v);
              }}
            >
              Mise en forme
            </button>
            <button
              type="button"
              className="mailMenuItem"
              role="menuitem"
              onClick={() => {
                setMenuPlus(false);
                setMenuProgrammer(true);
              }}
            >
              Programmer l&apos;envoi
            </button>
            <button
              type="button"
              className="mailMenuItem mailMenuDanger"
              role="menuitem"
              onClick={() => {
                setMenuPlus(false);
                void supprimerBrouillon();
              }}
            >
              Supprimer le brouillon
            </button>
          </div>
        ) : null}
      </div>

      <div className="mailComposeWrap">
        <a className="mailComposeBack mailDesktopOnly" href={retour}>
          ‹ {retour.includes("/messages/") && !retour.endsWith("/messages") ? "Message" : "Réception"}
        </a>

        <div className={`mailWin ${expanded ? "mailWinExpanded" : ""}`}>
          <div className="mailWinTitleBar">
            <span className="mailWinTitle">{titre}</span>
            <div className="mailWinControls">
              <button
                type="button"
                className="mailWinCtrl"
                aria-label="Réduire"
                onClick={() => void fermer()}
              >
                <IconMinimize size={14} />
              </button>
              <button
                type="button"
                className="mailWinCtrl"
                aria-label="Agrandir"
                onClick={() => setExpanded((v) => !v)}
              >
                <IconMaximize size={14} />
              </button>
              <button
                type="button"
                className="mailWinCtrl mailWinCtrlClose"
                aria-label="Fermer"
                onClick={() => void fermer()}
              >
                ✕
              </button>
            </div>
          </div>

          {sendError ? (
            <div className="mailSendError" role="alert">
              {sendError}{" "}
              <button type="button" onClick={() => void envoyer()}>
                Réessayer
              </button>
            </div>
          ) : null}

          <div className="mailWinBody">
            <div className="mailField mailFieldDe">
              <span className="mailFieldLabel">De</span>
              <span className="mailFieldStatic">
                {de.nom} · {de.sous_titre}
              </span>
            </div>

            <div className="mailField">
              <span className="mailFieldLabel">À</span>
              <div className="mailPillsInput">
                {a.map((p) => (
                  <span key={p.id} className="mailPill">
                    {p.nom}
                    <button
                      type="button"
                      className="mailPillRemove"
                      aria-label={`Retirer ${p.nom}`}
                      onClick={() => retirerParticipant(p.id, "a")}
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  className="mailPillsField"
                  type="text"
                  placeholder={a.length === 0 ? "Nom ou service…" : ""}
                  value={queryA}
                  onChange={(e) => {
                    setQueryA(e.target.value);
                    setActiveField("a");
                  }}
                  onFocus={() => setActiveField("a")}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setActiveField(null);
                    if (e.key === "Enter") {
                      const list = filtreDirectory(queryA, excludeA);
                      if (list.length > 0) {
                        e.preventDefault();
                        ajouterParticipant({ id: list[0].id, nom: list[0].nom, initiales: list[0].initiales, role: list[0].type === "administration" ? "administration" : "encadre" }, "a");
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  className="mailCcToggle"
                  onClick={() => setShowCc((v) => !v)}
                  aria-expanded={showCc}
                >
                  Cc Cci {showCc ? "▾" : "▸"}
                </button>
              </div>
              {activeField === "a" && filtreDirectory(queryA, excludeA).length > 0 ? (
                <ul className="mailSuggest" role="listbox">
                  {filtreDirectory(queryA, excludeA).map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="mailSuggestItem"
                        onClick={() => ajouterParticipant({ id: p.id, nom: p.nom, initiales: p.initiales, role: p.type === "administration" ? "administration" : "encadre" }, "a")}
                      >
                        <span className="mailSuggestName">{p.nom}</span>
                        <span className="mailSuggestSub">{p.sous_titre}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {errorsA ? <p className="mailFieldError">{errorsA}</p> : null}
            </div>

            {showCc ? (
              <>
                <div className="mailField">
                  <span className="mailFieldLabel">Cc</span>
                  <div className="mailPillsInput">
                    {cc.map((p) => (
                      <span key={p.id} className="mailPill">
                        {p.nom}
                        <button
                          type="button"
                          className="mailPillRemove"
                          aria-label={`Retirer ${p.nom}`}
                          onClick={() => retirerParticipant(p.id, "cc")}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      className="mailPillsField"
                      type="text"
                      placeholder=""
                      value={queryCc}
                      onChange={(e) => {
                        setQueryCc(e.target.value);
                        setActiveField("cc");
                      }}
                      onFocus={() => setActiveField("cc")}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setActiveField(null);
                        if (e.key === "Enter") {
                          const list = filtreDirectory(queryCc, excludeCc);
                          if (list.length > 0) {
                            e.preventDefault();
                            ajouterParticipant({ id: list[0].id, nom: list[0].nom, initiales: list[0].initiales, role: list[0].type === "administration" ? "administration" : "encadre" }, "cc");
                          }
                        }
                      }}
                    />
                  </div>
                  {activeField === "cc" && filtreDirectory(queryCc, excludeCc).length > 0 ? (
                    <ul className="mailSuggest" role="listbox">
                      {filtreDirectory(queryCc, excludeCc).map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            className="mailSuggestItem"
                            onClick={() => ajouterParticipant({ id: p.id, nom: p.nom, initiales: p.initiales, role: p.type === "administration" ? "administration" : "encadre" }, "cc")}
                          >
                            <span className="mailSuggestName">{p.nom}</span>
                            <span className="mailSuggestSub">{p.sous_titre}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <div className="mailField">
                  <span className="mailFieldLabel">Cci</span>
                  <div className="mailPillsInput">
                    {cci.map((p) => (
                      <span key={p.id} className="mailPill">
                        {p.nom}
                        <button
                          type="button"
                          className="mailPillRemove"
                          aria-label={`Retirer ${p.nom}`}
                          onClick={() => retirerParticipant(p.id, "cci")}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      className="mailPillsField"
                      type="text"
                      placeholder=""
                      value={queryCci}
                      onChange={(e) => {
                        setQueryCci(e.target.value);
                        setActiveField("cci");
                      }}
                      onFocus={() => setActiveField("cci")}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setActiveField(null);
                        if (e.key === "Enter") {
                          const list = filtreDirectory(queryCci, excludeCci);
                          if (list.length > 0) {
                            e.preventDefault();
                            ajouterParticipant({ id: list[0].id, nom: list[0].nom, initiales: list[0].initiales, role: list[0].type === "administration" ? "administration" : "encadre" }, "cci");
                          }
                        }
                      }}
                    />
                  </div>
                  {activeField === "cci" && filtreDirectory(queryCci, excludeCci).length > 0 ? (
                    <ul className="mailSuggest" role="listbox">
                      {filtreDirectory(queryCci, excludeCci).map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            className="mailSuggestItem"
                            onClick={() => ajouterParticipant({ id: p.id, nom: p.nom, initiales: p.initiales, role: p.type === "administration" ? "administration" : "encadre" }, "cci")}
                          >
                            <span className="mailSuggestName">{p.nom}</span>
                            <span className="mailSuggestSub">{p.sous_titre}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </>
            ) : null}

            <div className="mailField">
              <span className="mailFieldLabel">Objet</span>
              <input
                className="mailObjet"
                type="text"
                value={objet}
                maxLength={200}
                onChange={(e) => {
                  setObjet(e.target.value);
                  markDirty();
                }}
                placeholder="Objet du message"
              />
            </div>

            <div className="mailBodyWrap">
              <div
                ref={bodyRef}
                className="mailBodyEditor"
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                aria-label="Corps du message"
                onInput={() => {
                  markDirty();
                  setCorps(bodyRef.current?.innerHTML ?? "");
                  refreshFormatState();
                }}
                onKeyUp={refreshFormatState}
                onMouseUp={refreshFormatState}
                onFocus={refreshFormatState}
              />
              {(!corps || corps === "<br>" || corps === "") && !bodyRef.current?.innerText?.trim() ? (
                <div className="mailBodyPlaceholder" aria-hidden="true">
                  Écrivez votre message…
                </div>
              ) : null}
            </div>

            {pieces.length > 0 ? (
              <div className="mailPieces">
                {pieces.map((p) => (
                  <div key={p.localId} className={`mailPiece ${p.erreur ? "mailPieceError" : ""}`}>
                    <span className="mailPieceName" title={p.nom}>
                      📎 {p.nom}
                    </span>
                    <span className="mailPieceSize">{formatTaille(p.taille)}</span>
                    {p.erreur ? (
                      <>
                        <span className="mailPieceErrText">{p.erreur}</span>
                        <button
                          type="button"
                          className="mailPieceBtn"
                          onClick={() => {
                            // retry: remove then re-add not possible; just remove
                            setPieces((prev) => prev.filter((x) => x.localId !== p.localId));
                          }}
                        >
                          Retirer
                        </button>
                      </>
                    ) : p.progression < 100 ? (
                      <div className="mailPieceProgress">
                        <div className="mailPieceProgressBar" style={{ width: `${p.progression}%` }} />
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="mailPieceBtn"
                        aria-label={`Retirer ${p.nom}`}
                        onClick={() => {
                          setPieces((prev) => prev.filter((x) => x.localId !== p.localId));
                          markDirty();
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            {formatVisible ? (
              <div className="mailFormatBar">
                <button
                  type="button"
                  className={`mailFmtBtn ${bold ? "mailFmtBtnActive" : ""}`}
                  aria-label="Gras"
                  aria-pressed={bold}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("bold")}
                >
                  <strong>B</strong>
                </button>
                <button
                  type="button"
                  className={`mailFmtBtn ${italic ? "mailFmtBtnActive" : ""}`}
                  aria-label="Italique"
                  aria-pressed={italic}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("italic")}
                >
                  <em>I</em>
                </button>
                <button
                  type="button"
                  className={`mailFmtBtn ${underline ? "mailFmtBtnActive" : ""}`}
                  aria-label="Souligné"
                  aria-pressed={underline}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("underline")}
                >
                  <u>U</u>
                </button>
                <span className="mailFmtSep" aria-hidden="true" />
                <button
                  type="button"
                  className="mailFmtBtn"
                  aria-label="Couleur du texte"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const c = window.prompt("Couleur (hex, ex. #1b4a8a) :", "#1b4a8a");
                    if (c) exec("foreColor", c);
                  }}
                >
                  A
                </button>
                <button
                  type="button"
                  className="mailFmtBtn"
                  aria-label="Aligner à gauche"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("justifyLeft")}
                >
                  ≡
                </button>
                <button
                  type="button"
                  className="mailFmtBtn"
                  aria-label="Centrer"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("justifyCenter")}
                >
                  ≡
                </button>
                <button
                  type="button"
                  className="mailFmtBtn"
                  aria-label="Aligner à droite"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("justifyRight")}
                >
                  ≡
                </button>
                <button
                  type="button"
                  className="mailFmtBtn"
                  aria-label="Liste à puces"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("insertUnorderedList")}
                >
                  •
                </button>
                <button
                  type="button"
                  className="mailFmtBtn"
                  aria-label="Liste numérotée"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => exec("insertOrderedList")}
                >
                  1.
                </button>
                <button
                  type="button"
                  className="mailFmtBtn"
                  aria-label="Insérer un lien"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const url = window.prompt("Adresse du lien :", "https://");
                    if (url) exec("createLink", url);
                  }}
                >
                  <IconLink size={14} />
                </button>
              </div>
            ) : null}

            <div className="mailSaveState">
              {saveState === "saving" ? "Enregistrement…" : null}
              {saveState === "saved" && savedAt ? `Brouillon enregistré à ${savedAt}` : null}
              {saveState === "error" ? (
                <>
                  Brouillon non enregistré —{" "}
                  <button type="button" onClick={() => void saveBrouillon()}>
                    Réessayer
                  </button>
                </>
              ) : null}
            </div>
          </div>

          <div className="mailActionBar mailComposeActions">
            <button
              type="button"
              className="mailSendSplit"
              disabled={sending}
              onClick={() => void envoyer()}
            >
              <IconSend size={14} /> {sending ? "Envoi…" : "Envoyer"}
            </button>
            <div className="mailSplitMenuWrap">
              <button
                type="button"
                className="mailSendSplitCaret"
                aria-label="Programmer l'envoi"
                aria-haspopup="menu"
                onClick={() => setMenuProgrammer((v) => !v)}
              >
                ▾
              </button>
              {menuProgrammer ? (
                <div className="mailMenu mailMenuRight" role="menu">
                  <label className="mailProgramLabel">
                    Programmer pour
                    <input
                      type="datetime-local"
                      value={programmeLe}
                      onChange={(e) => setProgrammeLe(e.target.value)}
                      className="mailProgramInput"
                    />
                  </label>
                  <button
                    type="button"
                    className="mailMenuItem"
                    role="menuitem"
                    disabled={!programmeLe}
                    onClick={() => {
                      setMenuProgrammer(false);
                      void envoyer(new Date(programmeLe).toISOString());
                    }}
                  >
                    Programmer
                  </button>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              className={`mailIconBtn ${formatVisible ? "mailIconBtnActive" : ""}`}
              aria-label="Mise en forme"
              aria-pressed={formatVisible}
              onClick={() => setFormatVisible((v) => !v)}
            >
              <IconFormat size={16} />
            </button>
            <button
              type="button"
              className="mailIconBtn"
              aria-label="Joindre un fichier"
              onClick={() => fileInputRef.current?.click()}
            >
              📎
            </button>
            <button
              type="button"
              className="mailIconBtn"
              aria-label="Insérer un lien"
              onClick={() => {
                const url = window.prompt("Adresse du lien :", "https://");
                if (url) exec("createLink", url);
              }}
            >
              <IconLink size={16} />
            </button>
            <button
              type="button"
              className="mailIconBtn"
              aria-label="Insérer une photo"
              onClick={() => { photoModeRef.current = true; fileInputRef.current?.click(); }}
            >
              <IconImage size={16} />
            </button>

            <div className="mailActionBarSpacer" />

            <button
              type="button"
              className="mailIconBtn mailIconBtnDanger"
              aria-label="Supprimer le brouillon"
              onClick={() => void supprimerBrouillon()}
            >
              <IconTrash size={16} />
            </button>
            <div className="mailMenuWrap">
              <button
                type="button"
                className="mailIconBtn"
                aria-label="Plus d'options"
                aria-haspopup="menu"
                onClick={() => setMenuPlus((v) => !v)}
              >
                <IconMore size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp,.zip"
        className="mailHiddenInput"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          const photo = photoModeRef.current;
          photoModeRef.current = false;
          for (const f of files) {
            await televerser(f, photo);
          }
          e.target.value = "";
        }}
      />

      <TeacherFooter />

      <div className="mailToastWrap" />
    </div>
  );
}
