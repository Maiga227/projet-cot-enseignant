"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { api } from "../api/client";
import {
  badgeUnread,
  type ConversationListResponse,
  type ConversationSummary,
  type InterlocuteursResponse,
} from "../domain/types";
import {
  FILTRES_MESSAGERIE,
  construireQsMessagerie,
  normaliserFiltreMessagerie,
} from "../domain/messagerie";
import { AvatarInitiales, EmptyState, ErrorState, SkeletonLines } from "./ui";
import { IconClose, IconPlus, IconSearch } from "./icons";

/**
 * Colonne liste de la messagerie (S5 mobile/tablette/ordinateur, panneau
 * gauche de S6). Recherche serveur temporisée (300 ms), filtres, FAB mobile.
 */
export function ListeConversations({
  initial,
  initialFiltre,
  initialQ,
  activeId,
}: {
  initial: ConversationListResponse;
  initialFiltre: string;
  initialQ: string;
  activeId: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [filtre, setFiltre] = useState(normaliserFiltreMessagerie(initialFiltre));
  const [qInput, setQInput] = useState(initialQ);
  const [query, setQuery] = useState(initialQ.trim());
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filtreRef = useRef(filtre);
  const queryRef = useRef(query);
  filtreRef.current = filtre;
  queryRef.current = query;

  useEffect(() => {
    const timer = setTimeout(() => setQuery(qInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [qInput]);

  const charger = useCallback(async (f: string, q: string, silencieux: boolean) => {
    if (!silencieux) {
      setLoading(true);
      setError(null);
    }
    const res = await api.conversations({ filtre: f, q: q || undefined });
    if (!silencieux) setLoading(false);
    if (!res.ok) {
      if (!silencieux) setError(res.message);
      return;
    }
    setData(res.data);
  }, []);

  // Filtre / recherche changés (après le premier rendu).
  const premierRendu = useRef(true);
  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    void charger(filtre, query, false);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `${pathname}${construireQsMessagerie(filtre, query)}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtre, query]);

  // Repli : interrogation toutes les 20 s + rafraîchissement à la demande (envoi / lecture).
  useEffect(() => {
    const rafraichir = () => void charger(filtreRef.current, queryRef.current, true);
    window.addEventListener("schoolapp:teacher-conv-refresh", rafraichir);
    window.addEventListener("online", rafraichir);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") rafraichir();
    }, 20_000);
    return () => {
      window.removeEventListener("schoolapp:teacher-conv-refresh", rafraichir);
      window.removeEventListener("online", rafraichir);
      clearInterval(timer);
    };
  }, [charger]);

  const qs = construireQsMessagerie(filtre, query);

  return (
    <>
      <div className={styles.listHeader}>
        <h1 className={styles.pageTitle}>Messages</h1>
        <p className={styles.listSubtitle}>
          {data.total_non_lus > 0
            ? `${data.total_non_lus} message${data.total_non_lus > 1 ? "s" : ""} non lu${data.total_non_lus > 1 ? "s" : ""}`
            : "Tous vos échanges"}
        </p>
        <div className={styles.listControls}>
          <div className={styles.searchWrap}>
            <span className={styles.searchIcon}>
              <IconSearch size={18} />
            </span>
            <input
              type="search"
              className={styles.searchInput}
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              placeholder="Rechercher par nom ou matricule"
              aria-label="Rechercher une conversation par nom ou matricule"
              autoComplete="off"
            />
          </div>
          <div className={styles.filterChips} role="group" aria-label="Filtrer les conversations">
            {FILTRES_MESSAGERIE.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`${styles.chip} ${filtre === f.id ? styles.chipActive : ""}`}
                aria-pressed={filtre === f.id}
                onClick={() => setFiltre(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.convListScroll}>
        {loading && data.donnees.length === 0 ? (
          <div style={{ padding: 16 }}>
            <SkeletonLines count={5} height={18} />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void charger(filtre, query, false)} />
        ) : data.donnees.length === 0 ? (
          <EmptyState title="Aucune conversation.">
            {query || filtre !== "tous"
              ? "Aucun résultat pour cette recherche ou ce filtre."
              : "Écrivez à un encadré ou à l'administration avec le bouton +."}
          </EmptyState>
        ) : (
          <ul className={styles.convList} aria-label="Conversations">
            {data.donnees.map((conv) => (
              <li key={conv.id}>
                <Link
                  href={`/enseignant/messages/${encodeURIComponent(conv.id)}${qs}`}
                  className={`${styles.convRow} ${activeId === conv.id ? styles.convRowActive : ""}`}
                  aria-current={activeId === conv.id ? "page" : undefined}
                >
                  <AvatarInitiales initiales={conv.interlocuteur.initiales} />
                  <span className={styles.convMain}>
                    <span className={styles.convTop}>
                      <span className={styles.convName}>{conv.interlocuteur.nom}</span>
                      <span className={styles.convTime}>{conv.heure_label}</span>
                    </span>
                    <span
                      className={`${styles.convPreview} ${conv.non_lus > 0 ? styles.convPreviewUnread : ""}`}
                      style={{ display: "block" }}
                    >
                      {conv.dernier_message?.texte ?? "Aucun message"}
                    </span>
                  </span>
                  {conv.non_lus > 0 ? (
                    <span className={styles.convUnread}>
                      <span aria-hidden="true">{badgeUnread(conv.non_lus)}</span>
                      <span className={styles.srOnly}>
                        {conv.non_lus} non lu{conv.non_lus > 1 ? "s" : ""}
                      </span>
                    </span>
                  ) : (
                    <span aria-hidden="true" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        className={styles.fab}
        aria-label="Nouveau message"
        aria-haspopup="dialog"
        onClick={() => setSheetOpen(true)}
      >
        <IconPlus size={24} />
      </button>

      {sheetOpen && (
        <NouveauMessageSheet
          onClose={() => setSheetOpen(false)}
          onChoisi={(id) => {
            setSheetOpen(false);
            router.push(`/enseignant/messages/${encodeURIComponent(id)}`);
          }}
        />
      )}
    </>
  );
}

/**
 * « Nouveau message » (écran non maquetté, proposition par défaut) :
 * feuille/page « Choisir un destinataire » avec recherche et deux groupes
 * (Mes encadrés / Administration) alimentés par /annuaire/interlocuteurs.
 */
function NouveauMessageSheet({
  onClose,
  onChoisi,
}: {
  onClose: () => void;
  onChoisi: (conversationId: string) => void;
}) {
  const [qInput, setQInput] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<InterlocuteursResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creation, setCreation] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(qInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [qInput]);

  useEffect(() => {
    let annule = false;
    setLoading(true);
    setError(null);
    void api.interlocuteurs(query || undefined).then((res) => {
      if (annule) return;
      setLoading(false);
      if (res.ok) setData(res.data);
      else setError(res.message);
    });
    return () => {
      annule = true;
    };
  }, [query]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const choisir = async (type: "encadre" | "administration", interlocuteurId: string) => {
    setCreation(`${type}:${interlocuteurId}`);
    setError(null);
    const res = await api.creerConversation({ type, interlocuteur_id: interlocuteurId });
    setCreation(null);
    if (res.ok) {
      onChoisi(res.data.id);
    } else {
      setError(res.message);
    }
  };

  return (
    <div className={styles.sheetBackdrop} role="presentation" onClick={onClose}>
      <div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="nouveau-message-titre"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.sheetHead}>
          <h2 id="nouveau-message-titre" className={styles.sheetTitle}>
            Choisir un destinataire
          </h2>
          <button type="button" className={styles.iconBtn} aria-label="Fermer" onClick={onClose}>
            <IconClose size={20} />
          </button>
        </div>
        <div className={styles.sheetBody}>
          <div className={styles.searchWrap}>
            <span className={styles.searchIcon}>
              <IconSearch size={18} />
            </span>
            <input
              ref={inputRef}
              type="search"
              className={styles.searchInput}
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              placeholder="Rechercher par nom ou matricule"
              aria-label="Rechercher un destinataire"
              autoComplete="off"
            />
          </div>

          {error && (
            <p className={styles.errorText} role="alert">
              {error}
            </p>
          )}

          {loading && !data ? (
            <SkeletonLines count={4} height={20} />
          ) : data ? (
            <>
              <section aria-labelledby="dest-encadres">
                <h3 id="dest-encadres" className={styles.sheetSectionTitle}>
                  Mes encadrés
                </h3>
                {data.encadres.length === 0 ? (
                  <p className={styles.hintText}>Aucun encadré trouvé.</p>
                ) : (
                  <ul className={styles.sheetList}>
                    {data.encadres.map((e) => (
                      <li key={e.id}>
                        <button
                          type="button"
                          className={styles.sheetItem}
                          disabled={creation !== null}
                          onClick={() => void choisir("encadre", e.id)}
                        >
                          <AvatarInitiales initiales={e.initiales} small />
                          <span className={styles.sheetItemMain}>
                            <span className={styles.sheetItemName}>
                              {e.prenom} {e.nom}
                            </span>
                            <span className={styles.sheetItemSub}>
                              {e.matricule} · {e.niveau_label}
                            </span>
                          </span>
                          {creation === `encadre:${e.id}` && (
                            <span className={styles.hintText}>Ouverture…</span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby="dest-administration">
                <h3 id="dest-administration" className={styles.sheetSectionTitle}>
                  Administration
                </h3>
                <ul className={styles.sheetList}>
                  {data.administration.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        className={styles.sheetItem}
                        disabled={creation !== null}
                        onClick={() => void choisir("administration", a.id)}
                      >
                        <AvatarInitiales initiales={a.initiales} small />
                        <span className={styles.sheetItemMain}>
                          <span className={styles.sheetItemName}>{a.nom}</span>
                          <span className={styles.sheetItemSub}>{a.sous_titre}</span>
                        </span>
                        {creation === `administration:${a.id}` && (
                          <span className={styles.hintText}>Ouverture…</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function estConversationEncadre(conv: ConversationSummary): boolean {
  return conv.type === "encadre";
}
