"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TeacherFooter, Toast } from "./ui";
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
  IconSearch,
  IconPaperclip,
  IconBack,
  IconChevronRight,
  IconCompose,
  IconPieceJointe,
  IconClose,
} from "./icons";
import { api } from "../api/client";
import type {
  MailCounters,
  MailDossierId,
  MailLibelleId,
  MailListResponse,
  MailSelection,
  MailThreadView,
} from "../domain/mail";
import { objetAffichage } from "../domain/mail";
import { retirerImagesJointes, sanitizeHtml } from "../domain/sanitize";
import { formatTaille, type PieceJointeView } from "../domain/types";

function initialeDe(nom: string): string {
  const p = nom.trim().split(/\s+/).filter(Boolean);
  if (p.length >= 2) return (p[0][0] + p[p.length - 1][0]).toUpperCase();
  return (nom.trim().slice(0, 2) || "?").toUpperCase();
}

function nomsParticipants(liste: { nom: string }[]): string {
  return liste.map((p) => p.nom).join(", ");
}

function tailleFr(taille: number): string {
  return formatTaille(taille).replace(".", ",");
}

function estImage(nom: string): boolean {
  return /\.(png|jpe?g|gif|webp)$/i.test(nom);
}

function versionFr(version: string | null | undefined): string {
  if (!version) return "";
  const v = version.replace(/^v/i, "");
  return v ? ` · v${v}` : "";
}

const FOLDER_LABEL: Record<MailDossierId | MailLibelleId, string> = {
  reception: "Réception",
  suivis: "Suivis",
  envoyes: "Envoyés",
  brouillons: "Brouillons",
  archives: "Archives",
  corbeille: "Corbeille",
  encadres: "Encadrés",
  administration: "Administration",
};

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

  const [list, setList] = useState<MailListResponse>(initialList);
  const [counters, setCounters] = useState<MailCounters>(initialCounters);
  const [thread, setThread] = useState<MailThreadView | null>(initialThread);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [details, setDetails] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState(selection.q ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; actionLabel?: string; onAction?: () => void } | null>(null);
  const [menuLibelles, setMenuLibelles] = useState(false);
  const [menuPlus, setMenuPlus] = useState(false);
  const [annonce, setAnnonce] = useState("");
  const nonLusPrecRef = useRef(initialCounters.non_lus);
  const longPressRef = useRef(false);
  const marqueLuRef = useRef<string | null>(null);
  const selectionRef = useRef(selection);
  const searchRef = useRef(search);
  selectionRef.current = selection;
  searchRef.current = search;

  // Synchronisation avec les données serveur (navigation entre dossiers / fils).
  useEffect(() => {
    setList(initialList);
    setCounters(initialCounters);
    setSelectedIds(new Set());
  }, [initialList, initialCounters]);

  useEffect(() => {
    setThread(initialThread);
    setExpanded(new Set());
    setDetails(new Set());
  }, [initialThread]);

  useEffect(() => {
    setSearch(selection.q ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection.q, selection.dossier, selection.libelle, selection.filtre, selection.encadrement]);

  useEffect(() => {
    try {
      window.dispatchEvent(new CustomEvent("schoolapp:teacher-msg-unread", { detail: counters.non_lus }));
    } catch {
      /* ignore */
    }
  }, [counters.non_lus]);

  // Annonce vocale des nouveaux messages reçus.
  useEffect(() => {
    const avant = nonLusPrecRef.current;
    nonLusPrecRef.current = counters.non_lus;
    if (counters.non_lus <= avant) return;
    const n = counters.non_lus - avant;
    setAnnonce(`${n} nouveau${n > 1 ? "x" : ""} message${n > 1 ? "s" : ""}`);
    const t = setTimeout(() => setAnnonce(""), 5000);
    return () => clearTimeout(t);
  }, [counters.non_lus]);

  const rafraichir = useCallback(async () => {
    const sel = selectionRef.current;
    try {
      const [l, c] = await Promise.all([
        api.fils({
          dossier: sel.dossier ?? undefined,
          libelle: sel.libelle ?? undefined,
          filtre: sel.filtre ?? undefined,
          q: searchRef.current.trim() || undefined,
          encadrement: sel.encadrement ?? undefined,
        }),
        api.dossiers(),
      ]);
      if (l.ok) setList(l.data);
      if (c.ok) setCounters(c.data);
    } catch {
      /* réseau indisponible : le contenu déjà chargé reste affiché */
    }
  }, []);

  // Toast d'envoi (avec Annuler) déposé par la composition.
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
    } catch {
      /* ignore */
    }
  }, [rafraichir]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  // Recherche côté serveur avec temporisation de 300 ms.
  useEffect(() => {
    const t = setTimeout(() => {
      const sel = selectionRef.current;
      void (async () => {
        try {
          const res = await api.fils({
            dossier: sel.dossier ?? undefined,
            libelle: sel.libelle ?? undefined,
            filtre: sel.filtre ?? undefined,
            q: search.trim() || undefined,
            encadrement: sel.encadrement ?? undefined,
          });
          if (res.ok) setList(res.data);
        } catch {
          /* le contenu déjà chargé reste affiché */
        }
      })();
      const params = {
        dossier: sel.dossier,
        libelle: sel.libelle,
        filtre: sel.filtre,
        q: search.trim() || undefined,
        encadrement: sel.encadrement,
      };
      try {
        window.history.replaceState(
          null,
          "",
          activeId ? urlFilMail(activeId, params) : urlListeMail(params),
        );
      } catch {
        /* ignore */
      }
    }, 300);
    return () => clearTimeout(t);
  }, [search, activeId]);

  // Temps réel : SSE + repli par interrogation toutes les 30 s.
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
        } catch {
          /* ignore */
        }
        void rafraichir();
      };
      es.addEventListener("fil.mis_a_jour", handler as EventListener);
      es.addEventListener("message.recu", handler as EventListener);
    } catch {
      /* le repli par interrogation suffit */
    }
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") void rafraichir();
    }, 30000);
    return () => {
      if (es) es.close();
      clearInterval(poll);
    };
  }, [activeId, rafraichir]);

  useEffect(() => {
    const handler = () => void rafraichir();
    window.addEventListener("schoolapp:mail-refresh", handler);
    return () => window.removeEventListener("schoolapp:mail-refresh", handler);
  }, [rafraichir]);

  // Le message passe à lu à l'ouverture du fil (une seule fois par fil).
  useEffect(() => {
    if (!activeId || !thread) return;
    if (marqueLuRef.current === activeId) return;
    marqueLuRef.current = activeId;
    if (thread.non_lus <= 0) return;
    let cancelled = false;
    void (async () => {
      try {
        await api.actionFil(activeId, "lu");
        if (cancelled) return;
        setThread((t) => (t ? { ...t, non_lus: 0 } : t));
        await rafraichir();
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeId, thread, rafraichir]);

  function paramsActuels() {
    return {
      dossier: selection.dossier,
      libelle: selection.libelle,
      filtre: selection.filtre,
      q: search.trim() || undefined,
      encadrement: selection.encadrement,
    };
  }

  function onSelectFolder(sel: { dossier?: MailDossierId; libelle?: MailLibelleId }) {
    setSearch("");
    const params = {
      dossier: sel.dossier ?? (sel.libelle ? null : selection.dossier ?? "reception"),
      libelle: sel.libelle ?? null,
      filtre: selection.filtre,
      q: undefined,
      encadrement: selection.encadrement,
    };
    if (sel.libelle) {
      params.dossier = "reception";
      params.libelle = sel.libelle;
    }
    router.push(urlListeMail(params));
  }

  function ouvrirFil(id: string) {
    router.push(urlFilMail(id, paramsActuels()));
  }

  function retourListe() {
    router.push(urlListeMail(paramsActuels()));
  }

  async function toggleSuivi(filId: string, suivi: boolean) {
    try {
      await api.actionFil(filId, suivi ? "non_suivi" : "suivi");
      if (filId === activeId) {
        setThread((t) => (t ? { ...t, suivis: !suivi } : t));
      }
      await rafraichir();
    } catch {
      /* ignore */
    }
  }

  async function archiverFil(filId: string) {
    try {
      await api.actionFil(filId, "archive");
      if (filId === activeId) retourListe();
      else await rafraichir();
    } catch {
      /* ignore */
    }
  }

  async function corbeilleFil(filId: string) {
    try {
      await api.actionFil(filId, "corbeille");
      if (filId === activeId) retourListe();
      else await rafraichir();
    } catch {
      /* ignore */
    }
  }

  async function restaurerFil(filId: string) {
    try {
      await api.actionFil(filId, "restaurer");
      await rafraichir();
      if (filId === activeId) {
        const r = await api.fil(filId);
        if (r.ok) setThread(r.data);
      }
    } catch {
      /* ignore */
    }
  }

  async function marquerNonLu(filId: string) {
    try {
      await api.actionFil(filId, "non_lu");
      if (filId === activeId) {
        setThread((t) => (t ? { ...t, non_lus: Math.max(t.messages.length, 1) } : t));
      }
      await rafraichir();
    } catch {
      /* ignore */
    }
  }

  async function marquerLu(filId: string) {
    try {
      await api.actionFil(filId, "lu");
      if (filId === activeId) {
        setThread((t) => (t ? { ...t, non_lus: 0 } : t));
      }
      await rafraichir();
    } catch {
      /* ignore */
    }
  }

  async function supprimerDefinitif(filId: string) {
    if (!window.confirm("Supprimer définitivement ce message ?")) return;
    try {
      await api.actionFil(filId, "supprimer");
      if (filId === activeId) retourListe();
      else await rafraichir();
    } catch {
      /* ignore */
    }
  }

  async function bulkAction(action: "lu" | "non_lu" | "suivi" | "archive" | "corbeille") {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBusy(action);
    try {
      await Promise.all(ids.map((id) => api.actionFil(id, action)));
      setSelectedIds(new Set());
      await rafraichir();
    } catch {
      /* ignore */
    }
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

  function rowPointerHandlers(id: string) {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const cancel = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    return {
      onPointerDown: () => {
        cancel();
        timer = setTimeout(() => {
          longPressRef.current = true;
          toggleSelect(id);
        }, 450);
      },
      onPointerMove: cancel,
      onPointerUp: cancel,
      onPointerLeave: cancel,
    };
  }

  const dossierActif: MailDossierId = (selection.dossier as MailDossierId) ?? "reception";
  const titreDossier = selection.libelle
    ? FOLDER_LABEL[selection.libelle]
    : FOLDER_LABEL[dossierActif];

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

  function toggleDetails(id: string) {
    setDetails((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const prevId = thread?.precedent ?? null;
  const nextId = thread?.suivant ?? null;
  const dossierChip = thread ? FOLDER_LABEL[thread.dossier] ?? "Réception" : "";

  return (
    <div className={`mailApp ${pageMode === "fil" ? "mailAppFil" : ""}`}>
      <p className="mailSrOnly" role="status" aria-live="polite">
        {annonce}
      </p>
      <div className="mailMain">
        <MailFolderNav
          counters={counters}
          dossierActif={dossierActif}
          libelleActif={selection.libelle ?? undefined}
          onSelect={onSelectFolder}
          onNewMessage={() => router.push("/enseignant/messages/nouveau")}
          mobileOpen={drawerOpen}
          onCloseMobile={() => setDrawerOpen(false)}
        />

        <section className="mailListPane" aria-label="Liste des messages">
          <div className="mailSearchRow">
            <div className="mailSearchPill" role="search">
              <button
                type="button"
                className="mailPillBtn"
                aria-label="Ouvrir les dossiers"
                onClick={() => setDrawerOpen(true)}
              >
                <IconMenuLines size={20} />
              </button>
              <input
                className="mailSearchInput"
                type="search"
                placeholder="Rechercher dans les messages"
                aria-label="Rechercher dans les messages"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <span className="mailSearchIcon" aria-hidden="true">
                <IconSearch size={18} />
              </span>
            </div>
          </div>

          {pageMode === "fil" ? (
            <h2 className="mailListLabel">{titreDossier}</h2>
          ) : (
            <h1 className="mailListLabel">{titreDossier}</h1>
          )}

          {selectedIds.size > 0 ? (
            <div className="mailBulkBar" role="toolbar" aria-label="Actions sur la sélection">
              <span className="mailBulkCount">
                {selectedIds.size} sélectionné{selectedIds.size > 1 ? "s" : ""}
              </span>
              <button type="button" className="mailBulkBtn" disabled={busy !== null} onClick={() => bulkAction("lu")}>
                Marquer comme lu
              </button>
              <button type="button" className="mailBulkBtn" disabled={busy !== null} onClick={() => bulkAction("non_lu")}>
                Marquer comme non lu
              </button>
              <button type="button" className="mailBulkBtn" disabled={busy !== null} onClick={() => bulkAction("suivi")}>
                Suivre
              </button>
              <button type="button" className="mailBulkBtn" disabled={busy !== null} onClick={() => bulkAction("archive")}>
                Archiver
              </button>
              <button
                type="button"
                className="mailBulkBtn mailBulkDanger"
                disabled={busy !== null}
                onClick={() => bulkAction("corbeille")}
              >
                Supprimer
              </button>
              <button
                type="button"
                className="mailBulkClear"
                onClick={() => setSelectedIds(new Set())}
                aria-label="Annuler la sélection"
              >
                <IconClose size={16} />
              </button>
            </div>
          ) : null}

          <div className={`mailListScroll ${selectedIds.size > 0 ? "mailListSelecting" : ""}`}>
            {list.donnees.length === 0 ? (
              <div className="mailEmpty">
                <IconMail size={32} />
                <p>
                  {search.trim()
                    ? "Aucun message ne correspond à votre recherche."
                    : dossierActif === "brouillons"
                      ? "Aucun brouillon."
                      : dossierActif === "archives"
                        ? "Aucun message archivé."
                        : dossierActif === "suivis"
                          ? "Aucun message suivi."
                          : dossierActif === "envoyes"
                            ? "Aucun message envoyé."
                            : dossierActif === "corbeille"
                              ? "La corbeille est vide."
                              : "Aucun message dans ce dossier."}
                </p>
              </div>
            ) : (
              <ul className="mailList">
                {list.donnees.map((item) => {
                  const actif = item.id === activeId;
                  const selected = selectedIds.has(item.id);
                  const pointer = rowPointerHandlers(item.id);
                  const lien = item.brouillon
                    ? `/enseignant/messages/nouveau?brouillon=${encodeURIComponent(item.id)}`
                    : urlFilMail(item.id, paramsActuels());
                  const nonLus = item.non_lus ?? 0;
                  return (
                    <li
                      key={item.id}
                      className={`mailRow ${item.non_lu ? "mailRowUnread" : ""} ${actif ? "mailRowActive" : ""}`}
                    >
                      <label className="mailRowCheck">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelect(item.id)}
                          aria-label={`Sélectionner ${objetAffichage(item.objet)}`}
                        />
                      </label>
                      <span className="mailAvatar mailAvatarSm" aria-hidden="true">
                        {item.expediteur.initiales || initialeDe(item.expediteur.nom)}
                      </span>
                      <a
                        href={lien}
                        className="mailRowLink"
                        {...pointer}
                        onClick={(e) => {
                          if (longPressRef.current) {
                            e.preventDefault();
                            longPressRef.current = false;
                          }
                        }}
                      >
                        <span className="mailRowTop">
                          <span className="mailRowSender">
                            {item.expediteur.nom}
                            {item.nombre_messages > 1 ? ` (${item.nombre_messages})` : ""}
                          </span>
                          <span className="mailRowTime">
                            {item.non_lu ? <span className="mailRowUnreadDot" aria-hidden="true" /> : null}
                            {item.date_label}
                          </span>
                        </span>
                        <span className="mailRowSubject">{objetAffichage(item.objet)}</span>
                        <span className="mailRowBottom">
                          <span className="mailRowPreview">{item.apercu || " "}</span>
                          {item.piece_jointe ? (
                            <span className="mailRowClip" aria-label="Pièce jointe">
                              <IconPaperclip size={14} />
                            </span>
                          ) : null}
                          {item.brouillon ? <span className="mailRowDraftTag">Brouillon</span> : null}
                        </span>
                        {item.non_lu ? <span className="mailSrOnly">Non lu{nonLus > 1 ? `, ${nonLus} messages` : ""}</span> : null}
                      </a>
                      <button
                        type="button"
                        className={`mailRowStar ${item.suivis ? "mailRowStarOn" : ""}`}
                        aria-label={item.suivis ? "Ne plus suivre" : "Suivre"}
                        aria-pressed={item.suivis}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          void toggleSuivi(item.id, item.suivis);
                        }}
                      >
                        <IconStar size={18} filled={item.suivis} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            className="mailFab"
            onClick={() => router.push("/enseignant/messages/nouveau")}
          >
            <IconCompose size={20} />
            <span>Nouveau message</span>
          </button>
        </section>

        <section
          className="mailThreadPane"
          aria-label={activeId && thread ? `Message : ${thread.objet}` : "Lecture du message"}
        >
          {activeId && thread ? (
            <article className="mailThread">
              <div className="mailMobileBar">
                <button type="button" className="mailBarBtn" aria-label="Retour à la liste" onClick={retourListe}>
                  <IconBack size={22} />
                </button>
                <span className="mailBarSpacer" />
                <button
                  type="button"
                  className="mailBarBtn"
                  aria-label="Archiver"
                  onClick={() => void archiverFil(activeId)}
                >
                  <IconArchive size={20} />
                </button>
                <button
                  type="button"
                  className="mailBarBtn"
                  aria-label="Supprimer"
                  onClick={() => void corbeilleFil(activeId)}
                >
                  <IconTrash size={20} />
                </button>
                <button
                  type="button"
                  className="mailBarBtn"
                  aria-label="Marquer comme non lu"
                  onClick={() => void marquerNonLu(activeId)}
                >
                  <IconMail size={20} />
                </button>
                <button
                  type="button"
                  className="mailBarBtn"
                  aria-label="Plus d'actions"
                  aria-haspopup="menu"
                  aria-expanded={menuPlus}
                  onClick={() => setMenuPlus((v) => !v)}
                >
                  <IconMore size={20} />
                </button>
              </div>

              <div className="mailToolbar">
                <button
                  type="button"
                  className="mailIconBtn"
                  aria-label="Archiver"
                  title="Archiver"
                  onClick={() => void archiverFil(activeId)}
                >
                  <IconArchive size={19} />
                </button>
                <button
                  type="button"
                  className="mailIconBtn"
                  aria-label="Supprimer"
                  title="Supprimer"
                  onClick={() => void corbeilleFil(activeId)}
                >
                  <IconTrash size={19} />
                </button>
                <button
                  type="button"
                  className="mailIconBtn"
                  aria-label="Marquer comme non lu"
                  title="Marquer comme non lu"
                  onClick={() => void marquerNonLu(activeId)}
                >
                  <IconMail size={19} />
                </button>
                <span className="mailToolbarSep" aria-hidden="true" />
                <div className="mailMenuWrap">
                  <button
                    type="button"
                    className="mailIconBtn"
                    aria-label="Libellés"
                    title="Libellés"
                    aria-haspopup="menu"
                    aria-expanded={menuLibelles}
                    onClick={() => setMenuLibelles((v) => !v)}
                  >
                    <IconLabel size={19} />
                  </button>
                  {menuLibelles ? (
                    <div className="mailMenu" role="menu">
                      <p className="mailMenuHint">Attribués automatiquement selon le correspondant.</p>
                      {thread.libelles.map((l) => (
                        <span key={l} className="mailMenuItemStatic">
                          <IconLabel size={14} /> {FOLDER_LABEL[l]}
                        </span>
                      ))}
                      <a
                        href={urlListeMail({ libelle: "encadres" })}
                        className="mailMenuItem"
                        role="menuitem"
                        onClick={() => setMenuLibelles(false)}
                      >
                        Voir les messages « Encadrés »
                      </a>
                      <a
                        href={urlListeMail({ libelle: "administration" })}
                        className="mailMenuItem"
                        role="menuitem"
                        onClick={() => setMenuLibelles(false)}
                      >
                        Voir les messages « Administration »
                      </a>
                    </div>
                  ) : null}
                </div>
                <div className="mailMenuWrap">
                  <button
                    type="button"
                    className="mailIconBtn"
                    aria-label="Plus d'actions"
                    title="Plus d'actions"
                    aria-haspopup="menu"
                    aria-expanded={menuPlus}
                    onClick={() => setMenuPlus((v) => !v)}
                  >
                    <IconMore size={19} />
                  </button>
                  {menuPlus ? (
                    <div className="mailMenu" role="menu">
                      <button
                        type="button"
                        className="mailMenuItem"
                        role="menuitem"
                        onClick={() => {
                          setMenuPlus(false);
                          if (thread.non_lus > 0) void marquerLu(activeId);
                          else void marquerNonLu(activeId);
                        }}
                      >
                        {thread.non_lus > 0 ? "Marquer comme lu" : "Marquer comme non lu"}
                      </button>
                      <button
                        type="button"
                        className="mailMenuItem"
                        role="menuitem"
                        onClick={() => {
                          setMenuPlus(false);
                          void toggleSuivi(activeId, thread.suivis);
                        }}
                      >
                        {thread.suivis ? "Ne plus suivre" : "Suivre"}
                      </button>
                      {thread.dossier === "corbeille" ? (
                        <>
                          <button
                            type="button"
                            className="mailMenuItem"
                            role="menuitem"
                            onClick={() => {
                              setMenuPlus(false);
                              void restaurerFil(activeId);
                            }}
                          >
                            Restaurer
                          </button>
                          <button
                            type="button"
                            className="mailMenuItem mailMenuDanger"
                            role="menuitem"
                            onClick={() => {
                              setMenuPlus(false);
                              void supprimerDefinitif(activeId);
                            }}
                          >
                            Supprimer définitivement
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="mailMenuItem"
                          role="menuitem"
                          onClick={() => {
                            setMenuPlus(false);
                            void archiverFil(activeId);
                          }}
                        >
                          Archiver
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
                <span className="mailToolbarSpacer" />
                {thread.position ? (
                  <span className="mailToolbarPos">
                    {thread.position.index} sur {thread.position.total}
                  </span>
                ) : null}
                <button
                  type="button"
                  className="mailIconBtn"
                  aria-label="Message précédent"
                  title="Message précédent"
                  disabled={!prevId}
                  onClick={() => prevId && ouvrirFil(prevId)}
                >
                  <IconBack size={19} />
                </button>
                <button
                  type="button"
                  className="mailIconBtn"
                  aria-label="Message suivant"
                  title="Message suivant"
                  disabled={!nextId}
                  onClick={() => nextId && ouvrirFil(nextId)}
                >
                  <IconChevronRight size={19} />
                </button>
              </div>

              {menuLibelles || menuPlus ? (
                <button
                  type="button"
                  className="mailMenuBackdrop"
                  aria-label="Fermer le menu"
                  tabIndex={-1}
                  onClick={() => {
                    setMenuLibelles(false);
                    setMenuPlus(false);
                  }}
                />
              ) : null}

              <div className="mailThreadScroll">
                <div className="mailSubjectRow">
                  <h1 className="mailSubject">{objetAffichage(thread.objet)}</h1>
                  <button
                    type="button"
                    className={`mailStarBtn ${thread.suivis ? "mailStarBtnOn" : ""}`}
                    aria-label={thread.suivis ? "Ne plus suivre" : "Suivre"}
                    aria-pressed={thread.suivis}
                    onClick={() => void toggleSuivi(activeId, thread.suivis)}
                  >
                    <IconStar size={21} filled={thread.suivis} />
                  </button>
                </div>

                <div className="mailMeta">
                  <span className="mailFolderChip">{dossierChip}</span>
                  {thread.niveau_label ? <span className="mailLevelTag">{thread.niveau_label}</span> : null}
                  <span className="mailMsgCount">
                    {thread.nombre_messages} message{thread.nombre_messages > 1 ? "s" : ""}
                  </span>
                  {thread.encadrement_id ? (
                    <a href={`/enseignant/encadres/${thread.encadrement_id}`} className="mailContextLink">
                      Espace d&apos;encadrement
                    </a>
                  ) : null}
                </div>

                <div className="mailMsgList">
                  {threadMessages.map((m) => {
                    const nomAffiche = m.de.moi ? "Moi" : m.de.nom;
                    const initiales = m.de.moi ? initialeDe(teacherName) : initialeDe(m.de.nom);
                    if (!isExpanded(m.id)) {
                      return (
                        <button
                          type="button"
                          key={m.id}
                          className="mailCardCollapsed"
                          aria-expanded={false}
                          title="Ouvrir ce message"
                          onClick={() => toggleExpand(m.id)}
                        >
                          <span className="mailAvatar mailAvatarSm" aria-hidden="true">
                            {initiales}
                          </span>
                          <span className="mailCollapsedName">{nomAffiche}</span>
                          <span className="mailCollapsedPreview">{m.apercu}</span>
                          <span className="mailCollapsedTime">{m.heure_label}</span>
                        </button>
                      );
                    }
                    const detailsOuverts = details.has(m.id);
                    const ccTxt = m.cc.length ? ` · Cc : ${nomsParticipants(m.cc)}` : "";
                    const resumeDest = m.de.moi
                      ? `à ${nomsParticipants(m.a) || "moi"}${ccTxt}`
                      : `à moi${ccTxt}`;
                    return (
                      <article key={m.id} className="mailCard">
                        <header className="mailCardHead">
                          <span className="mailAvatar" aria-hidden="true">
                            {initiales}
                          </span>
                          <div className="mailCardWho">
                            <strong>{nomAffiche}</strong>
                            <button
                              type="button"
                              className="mailDestBtn"
                              aria-expanded={detailsOuverts}
                              onClick={() => toggleDetails(m.id)}
                            >
                              {resumeDest} <span aria-hidden="true">▾</span>
                            </button>
                          </div>
                          <span className="mailCardTime">{m.heure_label}</span>
                          <button
                            type="button"
                            className="mailIconBtn"
                            aria-label="Répondre à ce message"
                            title="Répondre"
                            onClick={() =>
                              router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre`)
                            }
                          >
                            <IconReply size={18} />
                          </button>
                        </header>

                        {detailsOuverts ? (
                          <dl className="mailDestDetails">
                            <div>
                              <dt>De</dt>
                              <dd>
                                {m.de.moi ? `${teacherName} (moi)` : m.de.nom}
                              </dd>
                            </div>
                            <div>
                              <dt>À</dt>
                              <dd>{nomsParticipants(m.a) || "Moi"}</dd>
                            </div>
                            {m.cc.length ? (
                              <div>
                                <dt>Cc</dt>
                                <dd>{nomsParticipants(m.cc)}</dd>
                              </div>
                            ) : null}
                            {m.cci.length ? (
                              <div>
                                <dt>Cci</dt>
                                <dd>{nomsParticipants(m.cci)}</dd>
                              </div>
                            ) : null}
                          </dl>
                        ) : null}

                        <div
                          className="mailMsgBody"
                          dangerouslySetInnerHTML={{
                            __html: retirerImagesJointes(
                              sanitizeHtml(m.corps_html),
                              m.pieces_jointes.map((p) => p.id),
                            ),
                          }}
                        />

                        {m.pieces_jointes.length > 0 ? (
                          <div className="mailAttachGrid">
                            {m.pieces_jointes.map((p: PieceJointeView) => {
                              const image = estImage(p.nom);
                              const url = `/api/v1/fichiers/${encodeURIComponent(p.id)}/contenu`;
                              return (
                              <a
                                key={p.id}
                                className="mailAttachCard"
                                href={image ? `${url}?inline=1` : url}
                                {...(image
                                  ? { target: "_blank", rel: "noopener noreferrer" }
                                  : { download: p.nom })}
                              >
                                {image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    className="mailAttachImg"
                                    src={`${url}?inline=1`}
                                    alt={`Aperçu de ${p.nom}`}
                                  />
                                ) : (
                                  <span className="mailAttachIcon">
                                    <IconPieceJointe nom={p.nom} grand />
                                  </span>
                                )}
                                <span className="mailAttachMeta">
                                  <span className="mailAttachName" title={p.nom}>
                                    {p.nom}
                                  </span>
                                  <span className="mailAttachSub">
                                    {tailleFr(p.taille)}
                                    {versionFr(p.version)}
                                  </span>
                                </span>
                              </a>
                              );
                            })}
                          </div>
                        ) : null}

                        {threadMessages.length > 1 && m.id !== lastId ? (
                          <button type="button" className="mailCollapseLink" onClick={() => toggleExpand(m.id)}>
                            Réduire
                          </button>
                        ) : null}
                      </article>
                    );
                  })}
                </div>

                <div className="mailReplyRow">
                  <button
                    type="button"
                    className="mailReplyBtn"
                    onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre`)}
                  >
                    <IconReply size={17} />
                    <span>Répondre</span>
                  </button>
                  <button
                    type="button"
                    className="mailReplyBtn"
                    onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre_a_tous`)}
                  >
                    <IconReplyAll size={17} />
                    <span>Répondre à tous</span>
                  </button>
                  <button
                    type="button"
                    className="mailReplyBtn"
                    onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=transferer`)}
                  >
                    <IconForward size={17} />
                    <span>Transférer</span>
                  </button>
                </div>
              </div>

              <div className="mailReplyBar">
                <button
                  type="button"
                  className="mailReplyBarBtn"
                  onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre`)}
                >
                  <IconReply size={17} />
                  <span>Répondre</span>
                </button>
                <button
                  type="button"
                  className="mailReplyBarBtn"
                  onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=repondre_a_tous`)}
                >
                  <IconReplyAll size={17} />
                  <span>Répondre à tous</span>
                </button>
                <button
                  type="button"
                  className="mailReplyBarBtn"
                  onClick={() => router.push(`/enseignant/messages/${activeId}/repondre?mode=transferer`)}
                >
                  <IconForward size={17} />
                  <span>Transférer</span>
                </button>
              </div>
            </article>
          ) : (
            <div className="mailThreadEmpty">
              <IconMail size={40} />
              <p>Sélectionnez un message pour le lire.</p>
            </div>
          )}
        </section>
      </div>

      <div className="mailFootWrap">
        <TeacherFooter />
      </div>

      {toast ? (
        <div className="mailToastWrap">
          <Toast
            message={toast.message}
            actionLabel={toast.actionLabel}
            onAction={toast.onAction}
            onClose={() => setToast(null)}
          />
        </div>
      ) : null}
    </div>
  );
}
