"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { api } from "../api/client";
import { daySeparatorLabel, formatDateLongue, formatHeureMessage, partsNiamey } from "../domain/format";
import {
  formatTaille,
  type ConversationDetailView,
  type ConversationListResponse,
  type MessageView,
  type PieceJointeView,
} from "../domain/types";
import {
  FORMATS_FICHIERS_ACCEPTES,
  MESSAGE_FICHIER_MAX_BYTES,
  MESSAGE_FICHIERS_MAX,
  MESSAGE_TEXTE_MAX,
  fichierAccepte,
  versionDepuisNom,
} from "../domain/validation";
import { AvatarInitiales, OfflineBanner, useOnline, useNow } from "./ui";
import { IconBack, IconFile, IconPaperclip, IconSend } from "./icons";
import { ListeConversations } from "./messagerie-shared";

type LocalMessage = MessageView & {
  _pending?: boolean;
  _failed?: boolean;
  _idemKey?: string;
  _payload?: { texte: string; pieces_jointes: string[] };
};

type PendingFile = {
  key: string;
  file: File;
  nom: string;
  taille: number;
  type: string;
  progress: number;
  status: "uploading" | "done" | "error";
  remoteId: string | null;
  error: string | null;
};

function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function pad2(v: number): string {
  return String(v).padStart(2, "0");
}

function cleJourNiamey(iso: string): string {
  const p = partsNiamey(new Date(iso));
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

function typeCourt(nom: string): string {
  const ext = nom.includes(".") ? nom.split(".").pop()?.toUpperCase() ?? "" : "";
  return ext || "Fichier";
}

function etatLabel(statut: MessageView["statut"]): string {
  if (statut === "lu") return "Lu";
  if (statut === "distribue") return "Distribué";
  return "Envoyé";
}

function libelleSeparateur(iso: string, now: Date | null): string {
  if (!now) return formatDateLongue(cleJourNiamey(iso));
  return daySeparatorLabel(iso, now);
}

function Bubble({
  m,
  sortant,
  onRetry,
}: {
  m: LocalMessage;
  sortant: boolean;
  onRetry: () => void;
}) {
  return (
    <div className={`${styles.bubbleRow} ${sortant ? styles.bubbleRowOut : styles.bubbleRowIn}`}>
      <div className={`${styles.bubble} ${sortant ? styles.bubbleOut : styles.bubbleIn}`}>
        {m.texte && <p className={styles.bubbleText}>{m.texte}</p>}
        {m.pieces_jointes.length > 0 && (
          <div className={styles.bubbleAttachments}>
            {m.pieces_jointes.map((p) => (
              <div key={p.id} className={styles.attachmentBlock}>
                <span className={styles.attachmentIcon}>
                  <IconFile size={18} />
                </span>
                <span className={styles.attachmentInfo}>
                  <span className={styles.attachmentName}>{p.nom}</span>
                  <span className={styles.attachmentMeta}>
                    {p.type}
                    {p.version ? ` · ${p.version}` : ""}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
        <div className={styles.bubbleMeta}>
          {sortant && m._pending && <span>Envoi…</span>}
          {sortant && m._failed && (
            <button type="button" className={styles.retryInline} onClick={onRetry}>
              Échec — Réessayer
            </button>
          )}
          {sortant && !m._pending && !m._failed && (
            <span title={`Message ${etatLabel(m.statut).toLowerCase()}`}>{etatLabel(m.statut)}</span>
          )}
          <time dateTime={m.cree_le}>{formatHeureMessage(m.cree_le)}</time>
        </div>
      </div>
    </div>
  );
}

export function ConversationView({
  initial,
  conversationId,
  listInitial,
  listFiltre,
  listQ,
  filtersQs,
}: {
  initial: ConversationDetailView;
  conversationId: string;
  listInitial: ConversationListResponse;
  listFiltre: string;
  listQ: string;
  filtersQs: string;
}) {
  const conversation = initial.conversation;
  const online = useOnline();
  const now = useNow();

  const [messages, setMessages] = useState<LocalMessage[]>(initial.messages);
  const [curseurAncien, setCurseurAncien] = useState<string | null>(initial.pagination.suivant);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showJump, setShowJump] = useState(false);
  const [annonce, setAnnonce] = useState("");
  const [sseOk, setSseOk] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const messagesRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const nomRef = useRef(conversation.interlocuteur.nom);
  nomRef.current = conversation.interlocuteur.nom;
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const etatMessagesRef = useRef(messages);
  etatMessagesRef.current = messages;
  const etaitEnLigneRef = useRef(online);

  const estEnBas = useCallback(() => {
    const el = messagesRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }, []);

  const allerEnBas = useCallback((smooth = false) => {
    const el = messagesRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    setShowJump(false);
  }, []);

  // Mobile / tablette : comportement de la touche Entrée et clavier virtuel.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 699px)");
    const apply = () => setIsMobile(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    const root = rootRef.current;
    if (!vv || !root) return;
    const apply = () => {
      if (window.matchMedia("(max-width: 699px)").matches) {
        root.style.height = `${vv.height}px`;
        root.style.flex = "0 0 auto";
      } else {
        root.style.removeProperty("height");
        root.style.removeProperty("flex");
      }
    };
    vv.addEventListener("resize", apply);
    vv.addEventListener("scroll", apply);
    apply();
    return () => {
      vv.removeEventListener("resize", apply);
      vv.removeEventListener("scroll", apply);
      root.style.removeProperty("height");
      root.style.removeProperty("flex");
    };
  }, []);

  const marquerLu = useCallback(async () => {
    const res = await api.marquerLu(conversationId);
    if (res.ok) {
      setMessages((prev) =>
        prev.map((m) =>
          m.auteur.role === "enseignant" || m._pending || m._failed ? m : { ...m, statut: "lu" },
        ),
      );
      window.dispatchEvent(new Event("schoolapp:teacher-conv-refresh"));
    }
  }, [conversationId]);

  // Ouverture : dernier message affiché, conversation marquée lue.
  useEffect(() => {
    requestAnimationFrame(() => allerEnBas());
    if (document.visibilityState === "visible" && conversation.non_lus > 0) void marquerLu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Zone de saisie : hauteur croissante jusqu'à 5 lignes (132 px).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [draft]);

  const integrerMessage = useCallback((incoming: MessageView) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === incoming.id)) return prev;
      if (incoming.idempotency_key) {
        const idx = prev.findIndex((m) => m._idemKey === incoming.idempotency_key);
        if (idx >= 0) {
          const copie = prev.slice();
          copie[idx] = incoming;
          return copie;
        }
      }
      return [...prev, incoming];
    });
  }, []);

  // Temps réel (SSE) : message.cree / message.lu.
  useEffect(() => {
    if (typeof EventSource === "undefined") {
      setSseOk(false);
      return;
    }
    const source = new EventSource("/api/v1/conversations/flux");
    source.onopen = () => setSseOk(true);
    source.onerror = () => setSseOk(false);

    const onCree = (ev: Event) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          conversation_id?: string;
          message?: MessageView;
        };
        if (!data.message || data.conversation_id !== conversationId) return;
        const m = data.message;
        const etaitEnBas = estEnBas();
        integrerMessage(m);
        if (m.auteur.role !== "enseignant") {
          setAnnonce(`Nouveau message de ${nomRef.current}`);
          if (!etaitEnBas) setShowJump(true);
          if (document.visibilityState === "visible" && etaitEnBas) void marquerLu();
        }
        if (etaitEnBas) requestAnimationFrame(() => allerEnBas());
      } catch {
        // Charge utile ignorée.
      }
    };
    const onLu = (ev: Event) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as { conversation_id?: string; par?: string };
        if (data.conversation_id && data.conversation_id !== conversationId) return;
        setMessages((prev) =>
          prev.map((m) => {
            if (m._pending || m._failed) return m;
            if (data.par === "etudiant" && m.auteur.role === "enseignant") return { ...m, statut: "lu" };
            if (data.par === "enseignant" && m.auteur.role !== "enseignant") return { ...m, statut: "lu" };
            return m;
          }),
        );
      } catch {
        // Charge utile ignorée.
      }
    };
    source.addEventListener("message.cree", onCree);
    source.addEventListener("message.lu", onLu);
    return () => {
      source.removeEventListener("message.cree", onCree);
      source.removeEventListener("message.lu", onLu);
      source.close();
    };
  }, [conversationId, integrerMessage, estEnBas, allerEnBas, marquerLu]);

  // Repli si le flux est indisponible : interrogation toutes les 20 s.
  useEffect(() => {
    if (sseOk) return;
    const poll = async () => {
      const res = await api.messages(conversationId);
      if (!res.ok) return;
      for (const m of res.data.donnees.slice().reverse()) integrerMessage(m);
    };
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void poll();
    }, 20_000);
    return () => clearInterval(timer);
  }, [sseOk, conversationId, integrerMessage]);

  const chargerAnciens = useCallback(async () => {
    if (!curseurAncien || loadingOlder) return;
    const el = messagesRef.current;
    if (!el) return;
    const hauteurAvant = el.scrollHeight;
    const topAvant = el.scrollTop;
    setLoadingOlder(true);
    const res = await api.messages(conversationId, curseurAncien);
    setLoadingOlder(false);
    if (!res.ok) return;
    const plusAnciens = res.data.donnees.slice().reverse();
    setCurseurAncien(res.data.pagination.suivant);
    setMessages((prev) => {
      const vus = new Set(prev.map((x) => x.id));
      return [...plusAnciens.filter((m) => !vus.has(m.id)), ...prev];
    });
    requestAnimationFrame(() => {
      const el2 = messagesRef.current;
      if (el2) el2.scrollTop = topAvant + (el2.scrollHeight - hauteurAvant);
    });
  }, [conversationId, curseurAncien, loadingOlder]);

  const onScrollMessages = () => {
    if (showJump && estEnBas()) setShowJump(false);
    const el = messagesRef.current;
    if (el && el.scrollTop < 80 && curseurAncien && !loadingOlder) void chargerAnciens();
  };

  const televerser = useCallback(async (key: string, file: File) => {
    setPending((prev) =>
      prev.map((p) => (p.key === key ? { ...p, status: "uploading", progress: 0, error: null } : p)),
    );
    const res = await api.televerserFichier(file, (p) =>
      setPending((prev) => prev.map((x) => (x.key === key ? { ...x, progress: p } : x))),
    );
    if (res.ok) {
      setPending((prev) =>
        prev.map((x) =>
          x.key === key ? { ...x, status: "done", remoteId: res.data.id, progress: 100 } : x,
        ),
      );
    } else {
      setPending((prev) =>
        prev.map((x) =>
          x.key === key ? { ...x, status: "error", error: res.message, progress: 0 } : x,
        ),
      );
    }
  }, []);

  const ajouterFichiers = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSendError(null);
    const prev = pendingRef.current;
    const liste = Array.from(files);
    const places = Math.max(0, MESSAGE_FICHIERS_MAX - prev.length);
    if (liste.length > places) {
      setSendError(`${MESSAGE_FICHIERS_MAX} pièces jointes au maximum par message.`);
    }
    const nouveaux: PendingFile[] = liste.slice(0, places).map((file) => {
      const key = uuid();
      const erreur = !fichierAccepte(file.name)
        ? "Ce type de fichier n'est pas accepté."
        : file.size > MESSAGE_FICHIER_MAX_BYTES
          ? "Le fichier dépasse 10 Mo."
          : null;
      return {
        key,
        file,
        nom: file.name,
        taille: file.size,
        type: typeCourt(file.name),
        progress: 0,
        status: erreur ? "error" : "uploading",
        remoteId: null,
        error: erreur,
      };
    });
    setPending([...prev, ...nouveaux]);
    for (const n of nouveaux) {
      if (n.status === "uploading") void televerser(n.key, n.file);
    }
  };

  const retirerFichier = (key: string) =>
    setPending((prev) => prev.filter((p) => p.key !== key));
  const reessayerFichier = (p: PendingFile) => void televerser(p.key, p.file);

  const fichiersPrets = pending.filter((p) => p.status === "done" && p.remoteId);
  const uploadEnCours = pending.some((p) => p.status === "uploading");
  const peutEnvoyer =
    (draft.trim().length > 0 || fichiersPrets.length > 0) && !uploadEnCours && !sending;

  const envoyerMessage = useCallback(async () => {
    const texte = draft.replace(/\r\n/g, "\n").trim();
    const prets = pending.filter((p) => p.status === "done" && p.remoteId);
    if (!texte && prets.length === 0) return;
    if (pending.some((p) => p.status === "uploading")) {
      setSendError("Attendez la fin de l'envoi des pièces jointes.");
      return;
    }
    if (texte.length > MESSAGE_TEXTE_MAX) {
      setSendError("Le message ne doit pas dépasser 5 000 caractères.");
      return;
    }
    const pieces: PieceJointeView[] = prets.map((p) => ({
      id: p.remoteId as string,
      nom: p.nom,
      type: p.type,
      taille: p.taille,
      version: versionDepuisNom(p.nom),
    }));
    const payload = { texte, pieces_jointes: prets.map((p) => p.remoteId as string) };
    const idemKey = uuid();
    const optimiste: LocalMessage = {
      id: `local:${uuid()}`,
      conversation_id: conversationId,
      auteur: { id: null, role: "enseignant" },
      texte,
      pieces_jointes: pieces,
      cree_le: new Date().toISOString(),
      statut: "envoye",
      _pending: true,
      _failed: false,
      _idemKey: idemKey,
      _payload: payload,
    };
    setMessages((prev) => [...prev, optimiste]);
    setDraft("");
    setPending([]);
    setSendError(null);
    setSending(true);
    setShowJump(false);
    requestAnimationFrame(() => allerEnBas());
    const res = await api.envoyerMessage(conversationId, payload, idemKey);
    setSending(false);
    if (res.ok) {
      const msg = res.data;
      setMessages((prev) => prev.map((m) => (m._idemKey === idemKey || m.id === msg.id ? msg : m)));
      window.dispatchEvent(new Event("schoolapp:teacher-conv-refresh"));
      requestAnimationFrame(() => allerEnBas());
    } else {
      setMessages((prev) =>
        prev.map((m) => (m._idemKey === idemKey ? { ...m, _pending: false, _failed: true } : m)),
      );
      setSendError(res.message);
    }
  }, [conversationId, draft, pending, allerEnBas]);

  const reessayerEnvoi = async (m: LocalMessage) => {
    if (!m._payload || !m._idemKey) return;
    const idemKey = m._idemKey;
    setSendError(null);
    setMessages((prev) =>
      prev.map((x) => (x._idemKey === idemKey ? { ...x, _failed: false, _pending: true } : x)),
    );
    const res = await api.envoyerMessage(conversationId, m._payload, idemKey);
    if (res.ok) {
      const msg = res.data;
      setMessages((prev) => prev.map((x) => (x._idemKey === idemKey || x.id === msg.id ? msg : x)));
      window.dispatchEvent(new Event("schoolapp:teacher-conv-refresh"));
    } else {
      setMessages((prev) =>
        prev.map((x) => (x._idemKey === idemKey ? { ...x, _failed: true, _pending: false } : x)),
      );
      setSendError(res.message);
    }
  };

  // Reprise hors connexion : au retour du réseau, les messages en échec
  // repartent automatiquement avec la même clé d'idempotence (aucun doublon).
  useEffect(() => {
    if (online && !etaitEnLigneRef.current) {
      for (const m of etatMessagesRef.current) {
        if (m._failed && m._payload && m._idemKey) void reessayerEnvoi(m);
      }
    }
    etaitEnLigneRef.current = online;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  const elements = useMemo(() => {
    const nodes: React.ReactNode[] = [];
    let dernierJour = "";
    for (const m of messages) {
      const jour = cleJourNiamey(m.cree_le);
      if (jour !== dernierJour) {
        dernierJour = jour;
        nodes.push(
          <div
            key={`sep-${jour}`}
            className={styles.daySeparator}
            role="separator"
            aria-label={libelleSeparateur(m.cree_le, now)}
          >
            <span>{libelleSeparateur(m.cree_le, now)}</span>
          </div>,
        );
      }
      const sortant = m.auteur.role === "enseignant";
      nodes.push(
        <Bubble key={m.id} m={m} sortant={sortant} onRetry={() => void reessayerEnvoi(m)} />,
      );
    }
    return nodes;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, now]);

  const sousTitre = initial.niveau_label ?? conversation.interlocuteur.sous_titre ?? "Administration";

  return (
    <section ref={rootRef} className={`page ${styles.root} ${styles.messagerieRoot}`}>
      <OfflineBanner />
      <div className={`${styles.listPane} ${styles.listPaneInChat}`}>
        <ListeConversations
          initial={listInitial}
          initialFiltre={listFiltre}
          initialQ={listQ}
          activeId={conversationId}
        />
      </div>

      <div className={`${styles.chatPane} ${styles.chatPaneInChat}`}>
        <div className={`brand-head ${styles.chatHeaderMobile}`}>
          <Link
            href={`/enseignant/messages${filtersQs}`}
            className={styles.chatBackBtn}
            aria-label="Retour aux messages"
          >
            <IconBack size={22} />
          </Link>
          <AvatarInitiales initiales={conversation.interlocuteur.initiales} small white />
          <div className={styles.chatHeaderMain}>
            <h1 className={styles.chatHeaderName}>{conversation.interlocuteur.nom}</h1>
            <p className={styles.chatHeaderSub}>{sousTitre}</p>
          </div>
        </div>

        <div className={styles.chatHeaderDesktop}>
          <AvatarInitiales initiales={conversation.interlocuteur.initiales} />
          <div className={styles.chatHeaderMain}>
            <h1 className={styles.chatHeaderName}>{conversation.interlocuteur.nom}</h1>
            <p className={styles.chatHeaderSub}>{sousTitre}</p>
          </div>
          {conversation.type === "encadre" && initial.encadrement_id && (
            <Link
              href={`/enseignant/encadres/${encodeURIComponent(initial.encadrement_id)}`}
              className={`${styles.btnSecondary} ${styles.btnSmall} ${styles.chatHeaderAction}`}
            >
              Espace d&apos;encadrement
            </Link>
          )}
        </div>

        <div
          ref={messagesRef}
          className={styles.messagesArea}
          onScroll={onScrollMessages}
          role="log"
          aria-label={`Conversation avec ${conversation.interlocuteur.nom}`}
        >
          <div className={styles.messagesInner}>
            {curseurAncien && (
              <div className={styles.loadOlder}>
                <button
                  type="button"
                  className={`${styles.btnSecondary} ${styles.btnSmall}`}
                  disabled={loadingOlder}
                  onClick={() => void chargerAnciens()}
                >
                  {loadingOlder ? "Chargement…" : "Messages plus anciens"}
                </button>
              </div>
            )}
            {elements}
          </div>
        </div>

        {showJump && (
          <div className={styles.jumpWrap}>
            <button
              type="button"
              className={styles.newMessagesBtn}
              onClick={() => allerEnBas(true)}
            >
              Aller aux nouveaux messages
            </button>
          </div>
        )}

        <div className={styles.composerWrap}>
          {pending.length > 0 && (
            <ul className={styles.pendingFiles} aria-label="Pièces jointes en préparation">
              {pending.map((p) => (
                <li key={p.key} className={styles.pendingFile}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span className={styles.pendingName}>{p.nom}</span>
                    <span className={styles.pendingMeta}>
                      {p.status === "uploading"
                        ? `Envoi… ${p.progress} %`
                        : p.status === "done"
                          ? `${p.type} · ${formatTaille(p.taille)} · Prêt`
                          : p.error}
                    </span>
                    {p.status === "uploading" && (
                      <div
                        className={styles.progressTrack}
                        style={{ marginTop: 4 }}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={p.progress}
                      >
                        <div
                          className={styles.progressFill}
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                    )}
                    {p.status === "error" && (
                      <button
                        type="button"
                        className={styles.retryInline}
                        style={{ color: "var(--bleu-principal)", marginTop: 4 }}
                        onClick={() => reessayerFichier(p)}
                      >
                        Réessayer
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className={styles.pendingRemove}
                    aria-label={`Retirer ${p.nom}`}
                    onClick={() => retirerFichier(p.key)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {sendError && (
            <p className={styles.composerError} role="alert" style={{ margin: "0 0 6px" }}>
              {sendError}
            </p>
          )}
          {!online && (
            <p className={styles.composerError} role="status" style={{ margin: "0 0 6px" }}>
              Vous êtes hors connexion. Le message partira à la reconnexion.
            </p>
          )}
          <div className={styles.composer}>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={FORMATS_FICHIERS_ACCEPTES.join(",")}
              className={styles.srOnly}
              onChange={(event) => {
                ajouterFichiers(event.target.files);
                event.target.value = "";
              }}
              aria-label="Joindre un fichier"
              tabIndex={-1}
            />
            <button
              type="button"
              className={styles.composerBtn}
              aria-label="Joindre un fichier"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || pending.length >= MESSAGE_FICHIERS_MAX}
            >
              <IconPaperclip size={20} />
            </button>
            <textarea
              ref={textareaRef}
              className={styles.composerInput}
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Écrire un message"
              aria-label="Écrire un message"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !isMobile) {
                  event.preventDefault();
                  void envoyerMessage();
                }
              }}
            />
            <button
              type="button"
              className={styles.composerSend}
              aria-label="Envoyer"
              disabled={!peutEnvoyer}
              onClick={() => void envoyerMessage()}
            >
              <IconSend size={20} />
            </button>
          </div>
        </div>
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {annonce}
      </p>
    </section>
  );
}
