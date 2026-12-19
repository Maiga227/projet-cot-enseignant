"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TeacherFooter } from "./ui";
import { MailFolderNav, urlFilMail, urlListeMail } from "./mail-folder-nav";
import {
  IconMenuLines,
  IconStar,
  IconArchive,
  IconTrash,
  IconMore,
  IconMail,
  IconReply,
  IconReplyAll,
  IconForward,
  IconLabel,
} from "./icons";
import { api } from "../api/client";
import type {
  MailCounters,
  MailDossierId,
  MailLibelleId,
  MailFiltre,
  MailListResponse,
  MailSelection,
  MailThreadView,
} from "../domain/mail";
import { sanitizeHtml } from "../domain/sanitize";
import { Toast } from "./ui";

function initialeDe(nom: string): string {
  const p = nom.trim().split(/\s+/).filter(Boolean);
  if (p.length >= 2) return (p[0][0] + p[p.length - 1][0]).toUpperCase();
  return (nom.trim().slice(0, 2) || "?").toUpperCase();
}

function nomsParticipants(liste: { nom: string }[]): string {
  return liste.map((p) => p.nom).join(", ");
}

export function MailWorkspace({
  initialList,
  initialCounters,
  selection,
  activeId,
  initialThread,
  pageMode,
  teacherName,
}: {
  initialList: MailListResponse;
  initialCounters: MailCounters;
  selection: MailSelection;
  activeId: string | null;
  initialThread: MailThreadView | null;
  pageMode: "liste" | "fil";
  teacherName: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [list, setList] = useState<MailListResponse>(initialList);
  const [counters, setCounters] = useState<MailCounters>(initialCounters);
  const [thread, setThread] = useState<MailThreadView | null>(initialThread);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [search, setSearch] = useState(selection.q ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; actionLabel?: string; onAction?: () => void } | null>(null);
  const [menuLibelles, setMenuLibelles] = useState(false);
  const [menuPlus, setMenuPlus] = useState(false);
  const longPressRef = useRef(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setList(initialList);
    setCounters(initialCounters);
    setThread(initialThread);
    setSelectedIds(new Set());
    setSearch(selection.q ?? "");
    setExpanded(new Set());
  }, [initialList, initialCounters, initialThread, selection.q, selection.dossier, selection.libelle, selection.filtre, selection.encadrement]);

  useEffect(() => {
    try {
      window.dispatchEvent(new CustomEvent("schoolapp:teacher-msg-unread", { detail: counters.non_lus }));
    } catch {}
  }, [counters.non_lus]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("uconnect:mail-toast");
      if (raw) {
        const parsed = JSON.parse(raw) as { filId: string; texte: string };
        sessionStorage.removeItem("uconnect:mail-toast");
        const annuler = async () => {
          try {
            await api.actionFil(parsed.filId, "corbeille");
            await rafraichir();
            setToast(null);
          } catch {
            setToast({ message: "Annulation impossible." });
          }
        };
        setToast({ message: parsed.texte, actionLabel: "Annuler", onAction: annuler });
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  async function rafraichir() {
    try {
      const [l, c] = await Promise.all([
        api.fils({
          dossier: selection.dossier ?? undefined,
          libelle: selection.libelle ?? undefined,
          filtre: selection.filtre ?? undefined,
          q: search.trim() || undefined,
          encadrement: selection.encadrement ?? undefined,
        }),
        api.dossiers(),
      ]);
      if (l.ok) setList(l.data);
      if (c.ok) setCounters(c.data);
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      const params = {
        dossier: selection.dossier ?? undefined,
        libelle: selection.libelle ?? undefined,
        filtre: selection.filtre ?? undefined,
        q: search.trim() || undefined,
        encadrement: selection.encadrement ?? undefined,
      };
      if (activeId) {
        router.replace(urlFilMail(activeId, params), { scroll: false });
      } else {
        router.replace(urlListeMail(params), { scroll: false });
      }
    }, 300);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource("/api/v1/messages/flux");
      const handler = (ev: MessageEvent) => {
        try {
          const data = JSON.parse(ev.data) as { fil_id: string };
          if (data.fil_id === activeId) {
            api.fil(data.fil_id).then((r) => {
              if (r.ok) setThread(r.data);
            });
          }
        } catch {}
        void rafraichir();
      };
      es.addEventListener("fil.mis_a_jour", handler as EventListener);
      es.addEventListener("message.recu", handler as EventListener);
    } catch {}
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") void rafraichir();
    }, 30000);
    return () => {
      if (es) es.close();
      clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, selection.dossier, selection.libelle, selection.filtre, selection.encadrement]);

  useEffect(() => {
    const handler = () => void rafraichir();
    window.addEventListener("schoolapp:mail-refresh", handler);
    return () => window.removeEventListener("schoolapp:mail-refresh", handler);
  }, [selection.dossier, selection.libelle, selection.filtre, selection.encadrement]);

  function onSelect(sel: { dossier?: MailDossierId; libelle?: MailLibelleId }) {
    const params = {
      dossier: sel.dossier ?? selection.dossier ?? "reception",
      libelle: sel.libelle !== undefined ? sel.libelle : selection.libelle,
      filtre: selection.filtre ?? undefined,
      q: search.trim() || undefined,
      encadrement: selection.encadrement ?? undefined,
    };
    if (sel.libelle) {
      params.dossier = "reception";
      params.libelle = sel.libelle;
    }
    if (activeId) {
      router.push(urlFilMail(activeId, params));
    } else {
      router.push(urlListeMail(params));
    }
  }

  async function toggleSuivi(filId: string, suivi: boolean) {
    try {
      await api.actionFil(filId, suivi ? "non_suivi" : "suivi");
      if (filId === activeId && thread) {
        setThread({ ...thread, suivis: !suivi });
      }
      await rafraichir();
    } catch {}
  }

  async function archiverFil(filId: string) {
    try {
      await api.actionFil(filId, "archive");
      if (filId === activeId) {
        router.push(urlListeMail({ dossier: selection.dossier, libelle: selection.libelle, filtre: selection.filtre, q: search.trim() || undefined, encadrement: selection.encadrement }));
      } else {
        await rafraichir();
      }
    } catch {}
  }

  async function corbeilleFil(filId: string) {
    try {
      await api.actionFil(filId, "corbeille");
      if (filId === activeId) {
        router.push(urlListeMail({ dossier: selection.dossier, libelle: selection.libelle, filtre: selection.filtre, q: search.trim() || undefined, encadrement: selection.encadrement }));
      } else {
        await rafraichir();
      }
    } catch {}
  }

  async function restaurerFil(filId: string) {
    try {
      await api.actionFil(filId, "restaurer");
      await rafraichir();
      if (filId === activeId) {
        const r = await api.fil(filId);
        if (r.ok) setThread(r.data);
      }
    } catch {}
  }

  async function marquerNonLu(filId: string) {
    try {
      await api.actionFil(filId, "non_lu");
      if (filId === activeId && thread) {
        setThread({ ...thread, non_lus: thread.messages.length });
      }
      await rafraichir();
    } catch {}
  }

  async function marquerLu(filId: string) {
    try {
      await api.actionFil(filId, "lu");
      if (filId === activeId && thread) {
        setThread({ ...thread, non_lus: 0 });
      }
      await rafraichir();
    } catch {}
  }

  async function supprimerDefinitif(filId: string) {
    if (!window.confirm("Supprimer définitivement ce message ?")) return;
    try {
      await api.actionFil(filId, "supprimer");
      router.push(urlListeMail({ dossier: selection.dossier, libelle: selection.libelle, filtre: selection.filtre, q: search.trim() || undefined, encadrement: selection.encadrement }));
    } catch {}
  }

  async function bulkAction(action: "lu" | "archive" | "corbeille") {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBusy(action);
    try {
      await Promise.all(ids.map((id) => api.actionFil(id, action)));
      setSelectedIds(new Set());
      await rafraichir();
    } catch {}
    setBusy(null);
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const dossierActif: MailDossierId = (selection.dossier as MailDossierId) ?? "reception";

  function rowPointerHandlers(id: string) {
    let timer: ReturnType<typeof setTimeout> | null = null;
    return {
      onPointerDown: () => {
        timer = setTimeout(() => {
          longPressRef.current = true;
          toggleSelect(id);
        }, 450);
      },
      onPointerMove: () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      onPointerUp: () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      onPointerLeave: () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
    };
  }

  const titreDossier = selection.libelle
    ? selection.libelle === "encadres"
      ? "Encadrés"
      : "Administration"
    : {
        reception: "Réception",
        suivis: "Suivis",
        envoyes: "Envoyés",
        brouillons: "Brouillons",
        archives: "Archives",
        corbeille: "Corbeille",
      }[dossierActif];

  const filtres = [
    { id: "tous" as const, label: "Tous" },
    { id: "non_lus" as const, label: "Non lus" },
  ];

  const threadMessages = thread?.messages ?? [];
  const lastId = threadMessages.length ? threadMessages[threadMessages.length - 1].id : null;

  function isExpanded(id: string): boolean {
    if (threadMessages.length <= 1) return true;
    if (id === lastId) return !expanded.has(`collapse:${id}`);
    return expanded.has(id);
  }

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const idx = activeId && thread?.position ? thread.position.index - 1 : -1;
  const prevId = thread?.precedent ?? null;
  const nextId = thread?.suivant ?? null;

  const counterById = new Map(counters.dossiers.map((d) => [d.id, d]));

  return (
    <div className="mailShell">
      <div className="mailShellTop">
        <button
          type="button"
          className="mailMenuBtn"
          aria-label="Ouvrir le menu des dossiers"
          onClick={() => setMobileRailOpen(true)}
        >
          <IconMenuLines size={18} />
        </button>
        <div className="mailSearchWrap">
          <input
            className="mailSearch"
            type="search"
            placeholder="Rechercher dans la messagerie"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher dans la messagerie"
          />
        </div>
      </div>

      <div className="mailBody">
        <MailFolderNav
          counters={counters}
          dossierActif={dossierActif}
          libelleActif={selection.libelle ?? undefined}
          filtreActif={selection.filtre ?? undefined}
          onSelect={onSelect}
          onNewMessage={() => router.push("/enseignant/messages/nouveau")}
          mobileOpen={mobileRailOpen}
          onCloseMobile={() => setMobileRailOpen(false)}
        />

        <section className="mailListPane" aria-label="Liste des messages">
          <div className="mailListHead">
            <h2 className="mailListTitle">{titreDossier}</h2>
            <div className="mailFilterRow">
              {filtres.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`mailFilter ${(selection.filtre ?? "tous") === f.id ? "mailFilterActive" : ""}`}
                  onClick={() => {
                    const params = {
                      dossier: selection.dossier,
                      libelle: selection.libelle,
                      filtre: f.id === "tous" ? null : ("non_lus" as MailFiltre),
                      q: search.trim() || undefined,
                      encadrement: selection.encadrement,
                    };
                    if (activeId) router.push(urlFilMail(activeId, params));
                    else router.push(urlListeMail(params));
                  }}
                >
                  {f.label}
                </button>
              ))}
              <span className="mailListCount">
                {list.pagination.total} message{list.pagination.total > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {selectedIds.size > 0 ? (
            <div className="mailBulkBar">
              <span className="mailBulkCount">
                {selectedIds.size} sélectionné{selectedIds.size > 1 ? "s" : ""}
              </span>
              <button type="button" className="mailBulkBtn" disabled={busy !== null} onClick={() => bulkAction("lu")}>
                Marquer comme lu
              </button>
              <button type="button" className="mailBulkBtn" disabled={busy !== null} onClick={() => bulkAction("archive")}>
                Archiver
              </button>
              <button type="button" className="mailBulkBtn mailBulkDanger" disabled={busy !== null} onClick={() => bulkAction("corbeille")}>
                Supprimer
              </button>
              <button type="button" className="mailBulkClear" onClick={() => setSelectedIds(new Set())} aria-label="Annuler la sélection">
                ✕
              </button>
            </div>
          ) : null}

          <div className="mailListScroll">
            {list.donnees.length === 0 ? (
              <div className="mailEmpty">
                <IconMail size={32} />
                <p>Aucun message dans ce dossier.</p>
              </div>
            ) : (
              <ul className="mailList">
                {list.donnees.map((item) => {
                  const actif = item.id === activeId;
                  const selected = selectedIds.has(item.id);
                  const pointer = rowPointerHandlers(item.id);
                  const lien =
                    item.brouillon
                      ? `/enseignant/messages/nouveau?brouillon=${encodeURIComponent(item.id)}`
                      : urlFilMail(item.id, {
                          dossier: selection.dossier,
                          libelle: selection.libelle,
                          filtre: selection.filtre,
                          q: search.trim() || undefined,
                          encadrement: selection.encadrement,
                        });
                  return (
                    <li
                      key={item.id}
                      className={`mailRow ${actif ? "mailRowActive" : ""} ${item.non_lu ? "mailRowUnread" : ""} ${selected ? "mailRowSelected" : ""}`}
                    >
                      <label className="mailRowCheck">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelect(item.id)}
                          aria-label={`Sélectionner ${item.objet}`}
                        />
                      </label>
                      <button
                        type="button"
                        className={`mailRowStar ${item.suivis ? "mailRowStarOn" : ""}`}
                        aria-label={item.suivis ? "Ne plus suivre" : "Suivre"}
                        aria-pressed={item.suivis}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleSuivi(item.id, item.suivis);
                        }}
                      >
                        <IconStar size={16} filled={item.suivis} />
                      </button>
                      <div className="mailRowMainWrap" {...pointer}>
                        <a href={lien} className="mailRowMain">
                          <div className="mailRowTop">
                            <span className="mailRowSender">
                              {item.expediteur.nom}
                            </span>
                            <span className="mailRowTime">{item.date_label}</span>
                          </div>
                          <div className="mailRowSubject">{item.objet}</div>
                          <div className="mailRowPreview">{item.apercu}</div>
                          <div className="mailRowMeta">
                            {item.nombre_messages > 1 ? (
                              <span className="mailRowBadge">{item.nombre_messages}</span>
                            ) : null}
                            {item.piece_jointe ? (
                              <span className="mailRowAttach" aria-label="Pièce jointe">
                                📎
                              </span>
                            ) : null}
                            {item.libelles.map((l) => (
                              <span key={l} className="mailRowLabel">
                                {l === "encadres" ? "Encadrés" : "Administration"}
                              </span>
                            ))}
                          </div>
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className={`mailThreadPane ${pageMode === "fil" ? "mailThreadPaneMobileShow" : ""}`} aria-label="Lecture du message">
          {activeId && thread ? (
            <article className="mailThread">
              <header className="mailThreadHead">
                <div className="mailThreadTop mailMobileOnly">
                  <button
                    type="button"
                    className="mailIconBtn"
                    aria-label="Retour à la liste"
                    onClick={() =>
                      router.push(
                        urlListeMail({
                          dossier: selection.dossier,
                          libelle: selection.libelle,
                          filtre: selection.filtre,
                          q: search.trim() || undefined,
                          encadrement: selection.encadrement,
                        })
                      )
                    }
                  >
                    ←
                  </button>
                  <div className="mailThreadTopActions">
                    <button type="button" className="mailIconBtn" aria-label="Archiver" onClick={() => archiverFil(activeId)}>
                      <IconArchive size={16} />
                    </button>
                    <button type="button" className="mailIconBtn" aria-label="Supprimer" onClick={() => corbeilleFil(activeId)}>
                      <IconTrash size={16} />
                    </button>
                    <button type="button" className="mailIconBtn" aria-label="Marquer comme non lu" onClick={() => marquerNonLu(activeId)}>
                      <IconMail size={16} />
                    </button>
                    <button type="button" className="mailIconBtn" aria-label="Plus d'actions" onClick={() => setMenuPlus((v) => !v)}>
                      <IconMore size={16} />
                    </button>
                  </div>
                </div>

                <div className="mailThreadSubjectRow">
                  <button
                    type="button"
                    className={`mailStarBtn ${thread.suivis ? "mailStarBtnOn" : ""}`}
                    aria-label={thread.suivis ? "Ne plus suivre" : "Suivre"}
                    aria-pressed={thread.suivis}
                    onClick={() => toggleSuivi(activeId, thread.suivis)}
                  >
                    <IconStar size={20} filled={thread.suivis} />
                  </button>
                  <h1 className="mailThreadSubject">{thread.objet}</h1>
                </div>

                <div className="mailThreadMeta">
                  <span className="mailChip mailChipStatic">
                    {thread.dossier === "reception"
                      ? "Réception"
                      : thread.dossier === "suivis"
                      ? "Suivis"
                      : thread.dossier === "envoyes"
                      ? "Envoyés"
                      : thread.dossier === "brouillons"
                      ? "Brouillons"
                      : thread.dossier === "archives"
                      ? "Archives"
                      : "Corbeille"}
                  </span>
                  {thread.niveau_label ? <span className="mailLevelTag">{thread.niveau_label}</span> : null}
                  <span className="mailThreadCount">
                    {thread.nombre_messages} message{thread.nombre_messages > 1 ? "s" : ""}
                  </span>
                  {thread.encadrement_id ? (
                    <a href={`/enseignant/encadres/${thread.encadrement_id}`} className="mailLink">
                      Espace d&apos;encadrement
                    </a>
                  ) : null}
                </div>

                <div className="mailToolbar mailDesktopOnly">
                  <button type="button" className="mailToolBtn" aria-label="Archiver" onClick={() => archiverFil(activeId)}>
                    <IconArchive size={16} /> Archiver
                  </button>
                  <button type="button" className="mailToolBtn" aria-label="Supprimer" onClick={() => corbeilleFil(activeId)}>
                    <IconTrash size={16} /> Supprimer
                  </button>
                  <button type="button" className="mailToolBtn" aria-label="Marquer comme non lu" onClick={() => marquerNonLu(activeId)}>
                    <IconMail size={16} /> Marquer non lu
                  </button>
                  <div className="mailMenuWrap">
                    <button type="button" className="mailToolBtn" aria-haspopup="menu" aria-expanded={menuLibelles} onClick={() => setMenuLibelles((v) => !v)}>
                      <IconLabel size={16} /> Libellés
                    </button>
                    {menuLibelles ? (
                      <div className="mailMenu" role="menu">
                        <p className="mailMenuHint">Attribués automatiquement selon le correspondant.</p>
                        {thread.libelles.map((l) => (
                          <span key={l} className="mailMenuItemStatic">
                            <IconLabel size={14} /> {l === "encadres" ? "Encadrés" : "Administration"}
                          </span>
                        ))}
                        <a href={urlListeMail({ libelle: "encadres" })} className="mailMenuItem" role="menuitem" onClick={() => setMenuLibelles(false)}>
                          Voir les messages « Encadrés »
                        </a>
                        <a href={urlListeMail({ libelle: "administration" })} className="mailMenuItem" role="menuitem" onClick={() => setMenuLibelles(false)}>
                          Voir les messages « Administration »
                        </a>
                      </div>
                    ) : null}
                  </div>
                  <div className="mailMenuWrap">
                    <button type="button" className="mailToolBtn" aria-haspopup="menu" aria-expanded={menuPlus} onClick={() => setMenuPlus((v) => !v)}>
                      <IconMore size={16} /> Plus
                    </button>
                    {menuPlus ? (
                      <div className="mailMenu" role="menu">
                        <button type="button" className="mailMenuItem" role="menuitem" onClick={() => { setMenuPlus(false); if (thread.non_lus > 0) marquerLu(activeId); else marquerNonLu(activeId); }}>
                          {thread.non_lus > 0 ? "Marquer comme lu" : "Marquer comme non lu"}
                        </button>
                        <button type="button" className="mailMenuItem" role="menuitem" onClick={() => { setMenuPlus(false); toggleSuivi(activeId, thread.suivis); }}>
                          {thread.suivis ? "Ne plus suivre" : "Suivre"}
                        </button>
                        {thread.dossier === "corbeille" ? (
                          <>
                            <button type="button" className="mailMenuItem" role="menuitem" onClick={() => { setMenuPlus(false); restaurerFil(activeId); }}>
                              Restaurer
                            </button>
                            <button type="button" className="mailMenuItem mailMenuDanger" role="menuitem" onClick={() => { setMenuPlus(false); supprimerDefinitif(activeId); }}>
                              Supprimer définitivement
                            </button>
                          </>
                        ) : (
                          <button type="button" className="mailMenuItem" role="menuitem" onClick={() => { setMenuPlus(false); archiverFil(activeId); }}>
                            Archiver
                          </button>
                        )}
                      </div>
                    ) : null}
                  </div>
                  <div className="mailToolbarSpacer" />
                  <div className="mailThreadNav">
                    <span className="mailThreadNavCount">
                      {thread.position ? `${thread.position.index} sur ${thread.position.total}` : ""}
                    </span>
                    <button type="button" className="mailIconBtn" aria-label="Message précédent" disabled={!prevId} onClick={() => prevId && router.push(urlFilMail(prevId, { dossier: selection.dossier, libelle: selection.libelle, filtre: selection.filtre, q: search.trim() || undefined, encadrement: selection.encadrement }))}>
                      ‹
                    </button>
                    <button type="button" className="mailIconBtn" aria-label="Message suivant" disabled={!nextId} onClick={() => nextId && router.push(urlFilMail(nextId, { dossier: selection.dossier, libelle: selection.libelle, filtre: selection.filtre, q: search.trim() || undefined, encadrement: selection.encadrement }))}>
                      ›
                    </button>
                  </div>
                </div>

                {menuLibelles || menuPlus ? (
                  <button type="button" className="mailMenuBackdrop" aria-label="Fermer le menu" onClick={() => { setMenuLibelles(false); setMenuPlus(false); }} />
                ) : null}

                <div className="mailThreadScroll">
                  {threadMessages.map((m) => {
                    const expandedMsg = isExpanded(m.id);
                    if (!expandedMsg) {
                      return (
                        <button type="button" key={m.id} className="mailMsgCollapsed" onClick={() => toggleExpand(m.id)}>
                          <span className="mailMsgAvatar mailMsgAvatarSm">
                            {initialeDe(m.de.moi ? teacherName : m.de.nom)}
                          </span>
                          <span className="mailMsgCollapsedName">{m.de.moi ? "Moi" : m.de.nom}</span>
                          <span className="mailMsgCollapsedPreview">{m.apercu}</span>
                          <span className="mailMsgCollapsedTime">{m.heure_label}</span>
                        </button>
                      );
                    }
                    return (
                      <div key={m.id} className="mailMsg">
                        <div className="mailMsgHeader">
                          <span className="mailMsgAvatar">{initialeDe(m.de.moi ? teacherName : m.de.nom)}</span>
                          <div className="mailMsgHeaderInfo">
                            <div className="mailMsgFrom">
                              <strong>{m.de.moi ? "Moi" : m.de.nom}</strong>
                              {m.de.moi
                                ? ` à ${nomsParticipants(m.a)}${m.cc.length ? ` · Cc : ${nomsParticipants(m.cc)}` : ""}${m.cci.length ? ` · Cci : ${nomsParticipants(m.cci)}` : ""}`
                                : ` à moi${m.cc.length ? ` · Cc : ${nomsParticipants(m.cc)}` : ""}`}
                            </div>
                            <div className="mailMsgDate">{m.date_label}</div>
                          </div>
                          <button type="button" className="mailIconBtn" aria-label="Répondre à ce message" onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre`)}>
                            <IconReply size={16} />
                          </button>
                        </div>
                        <div className="mailMsgBody" dangerouslySetInnerHTML={{ __html: sanitizeHtml(m.corps_html) }} />
                        {m.pieces_jointes.length > 0 ? (
                          <div className="mailAttachGrid">
                            {m.pieces_jointes.map((p) => (
                              <a key={p.id} className="mailAttachCard" href={`/api/v1/fichiers/${p.id}/contenu`} download={p.nom}>
                                {/\.(png|jpe?g|gif|webp|svg)$/i.test(p.nom) ? (
                                  <img className="mailAttachPreview" src={`/api/v1/fichiers/${p.id}/contenu?inline=1`} alt="" />
                                ) : (
                                  <div className="mailAttachIcon">📎</div>
                                )}
                                <div className="mailAttachName" title={p.nom}>{p.nom}</div>
                                <div className="mailAttachSize">
                                  {p.taille ? `${Math.round(p.taille / 1024)} Ko` : ""} · v{p.version ?? "1"}
                                </div>
                              </a>
                            ))}
                          </div>
                        ) : null}
                        {threadMessages.length > 1 && m.id !== lastId ? (
                          <button type="button" className="mailMsgCollapseBtn" onClick={() => toggleExpand(m.id)}>
                            Réduire
                          </button>
                        ) : null}
                      </div>
                    );
                  })}

                  <div className="mailReplyActions mailDesktopOnly">
                    <button type="button" className="mailReplyBtn" onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre`)}>
                      <IconReply size={16} /> Répondre
                    </button>
                    <button type="button" className="mailReplyBtn" onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre_a_tous`)}>
                      <IconReplyAll size={16} /> Répondre à tous
                    </button>
                    <button type="button" className="mailReplyBtn" onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=transferer`)}>
                      <IconForward size={16} /> Transférer
                    </button>
                  </div>
                </div>

                <div className="mailReplyBar mailMobileOnly">
                  <button type="button" className="mailReplyBarBtn" onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre`)}>
                    <IconReply size={16} /> Répondre
                  </button>
                  <button type="button" className="mailReplyBarBtn" onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre_a_tous`)}>
                    <IconReplyAll size={16} /> Répondre à tous
                  </button>
                  <button type="button" className="mailReplyBarBtn" onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=transferer`)}>
                    <IconForward size={16} /> Transférer
                  </button>
                </div>
              </header>
            </article>
          ) : (
            <div className="mailThreadEmpty">
              <IconMail size={40} />
              <p>Sélectionnez un message pour le lire.</p>
            </div>
          )}
        </section>
      </div>

      <TeacherFooter />

      {toast ? (
        <div className="mailToastWrap">
          <Toast message={toast.message} actionLabel={toast.actionLabel} onAction={toast.onAction} onClose={() => setToast(null)} />
        </div>
      ) : null}
    </div>
  );
}
