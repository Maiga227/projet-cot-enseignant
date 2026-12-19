"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { TableScroller } from "@/components/table-scroller";
import styles from "@/app/enseignant/encadrement/encadrement.module.css";
import { api } from "../api/client";
import {
  NIVEAUX,
  levelTag,
  libelleNonLus,
  niveauAnneeCourt,
  statutConnu,
  type EncadreCardView,
  type EncadrementDetailView,
  type EncadrementListResponse,
} from "../domain/types";
import {
  EmptyState,
  ErrorState,
  InfoBanner,
  LevelTag,
  OfflineBanner,
  SkeletonLines,
  StatusChip,
  TeacherFooter,
  Toast,
} from "./ui";
import { IconBack, IconChevronDown, IconSearch } from "./icons";

const BASE_PATH = "/enseignant/encadres";
const TAILLE_PAGE = 20;

type FiltreNiveau = "tous" | "licence" | "master" | "doctorat";

function normaliserFiltre(v: string): FiltreNiveau {
  return v === "licence" || v === "master" || v === "doctorat" ? v : "tous";
}

function construireQs(niveau: FiltreNiveau, query: string): string {
  const p = new URLSearchParams();
  if (niveau !== "tous") p.set("niveau", niveau);
  if (query) p.set("q", query);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function EncadresView({
  initialList,
  initialSelected,
  initialNiveau,
  initialQ,
  selectedId: selectedIdInitial,
  mode,
  toastInvitation = null,
}: {
  initialList: EncadrementListResponse;
  initialSelected: EncadrementDetailView | null;
  initialNiveau: string;
  initialQ: string;
  selectedId: string | null;
  mode: "list" | "detail";
  toastInvitation?: string | null;
}) {
  const router = useRouter();
  const [niveau, setNiveau] = useState<FiltreNiveau>(normaliserFiltre(initialNiveau));
  const [qInput, setQInput] = useState(initialQ);
  const [query, setQuery] = useState(initialQ.trim());
  const [items, setItems] = useState<EncadreCardView[]>(initialList.donnees);
  const [total, setTotal] = useState(initialList.pagination.total);
  const [page, setPage] = useState(initialList.pagination.page);
  const [hasMore, setHasMore] = useState(initialList.pagination.suivant !== null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(selectedIdInitial);
  const [detail, setDetail] = useState<EncadrementDetailView | null>(initialSelected);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(toastInvitation);
  const [isDesktop, setIsDesktop] = useState(false);

  const niveauRef = useRef(niveau);
  const queryRef = useRef(query);
  niveauRef.current = niveau;
  queryRef.current = query;

  // Détection de la largeur (maître-détail ≥ 1200 px).
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1200px)");
    const apply = () => setIsDesktop(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Recherche temporisée (300 ms).
  useEffect(() => {
    const timer = setTimeout(() => setQuery(qInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [qInput]);

  // Toast 6 s + nettoyage du paramètre ?toast de l'URL.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!toastInvitation) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("toast")) {
      url.searchParams.delete("toast");
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }, [toastInvitation]);

  const chargerListe = useCallback(
    async (pageDemandee: number, remplacer: boolean, filtreNiveau: FiltreNiveau, texte: string) => {
      setListError(null);
      if (remplacer) setLoadingList(true);
      else setLoadingMore(true);
      const res = await api.encadrements({
        niveau: filtreNiveau,
        q: texte || undefined,
        page: pageDemandee,
        taille: TAILLE_PAGE,
      });
      if (remplacer) setLoadingList(false);
      else setLoadingMore(false);
      if (!res.ok) {
        setListError(res.message);
        return;
      }
      const data = res.data;
      if (remplacer) {
        setItems(data.donnees);
      } else {
        setItems((prev) => {
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...data.donnees.filter((x) => !seen.has(x.id))];
        });
      }
      setTotal(data.pagination.total);
      setPage(data.pagination.page);
      setHasMore(data.pagination.suivant !== null);
    },
    [],
  );

  // Recharge la liste quand le niveau ou la recherche changent (après le premier rendu).
  const premierRendu = useRef(true);
  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    void chargerListe(1, true, niveau, query);
    const cible =
      mode === "detail" && selectedId
        ? `${BASE_PATH}/${selectedId}${construireQs(niveau, query)}`
        : `${BASE_PATH}${construireQs(niveau, query)}`;
    if (typeof window !== "undefined" && mode === "list") {
      window.history.replaceState(null, "", cible);
    } else if (typeof window !== "undefined") {
      window.history.replaceState(null, "", cible);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [niveau, query]);

  const choisir = useCallback(
    async (id: string) => {
      if (!isDesktop && mode === "list") {
        router.push(`${BASE_PATH}/${encodeURIComponent(id)}${construireQs(niveauRef.current, queryRef.current)}`);
        return;
      }
      setSelectedId(id);
      setDetailError(null);
      setLoadingDetail(true);
      if (typeof window !== "undefined") {
        window.history.replaceState(
          null,
          "",
          `${BASE_PATH}/${encodeURIComponent(id)}${construireQs(niveauRef.current, queryRef.current)}`,
        );
      }
      const res = await api.encadrement(id);
      setLoadingDetail(false);
      if (res.ok) {
        setDetail(res.data);
      } else {
        setDetail(null);
        setDetailError(res.status === 404 ? "Cet encadré n'existe plus." : res.message);
      }
    },
    [isDesktop, mode, router],
  );

  // Sur grand écran, le premier encadré est sélectionné par défaut (URL synchronisée).
  useEffect(() => {
    if (!isDesktop) return;
    if (mode !== "list") return;
    if (typeof window === "undefined") return;
    if (selectedId) {
      if (window.location.pathname === BASE_PATH) {
        window.history.replaceState(
          null,
          "",
          `${BASE_PATH}/${encodeURIComponent(selectedId)}${construireQs(niveauRef.current, queryRef.current)}`,
        );
      }
      return;
    }
    if (items.length > 0 && !loadingList) {
      void choisir(items[0].id);
    }
  }, [isDesktop, mode, selectedId, items, loadingList, choisir]);

  const qsCourant = construireQs(niveau, query);

  return (
    <section className={`page ${styles.root}`}>
      <OfflineBanner />
      <div className={`${styles.s1Layout} ${mode === "detail" ? styles.s1LayoutDetail : ""}`}>
        {/* ---- Colonne liste (maître) ---- */}
        <div className={styles.s1ListPane}>
          <div className={styles.s1Header}>
            <div className={styles.s1TitleRow}>
              <h1 className={styles.pageTitle}>Mes encadrés</h1>
              <p className={styles.s1Count}>
                {total} encadré{total > 1 ? "s" : ""}
              </p>
            </div>
            <div className={styles.s1Controls}>
              <div className={styles.searchWrap}>
                <span className={styles.searchIcon}>
                  <IconSearch size={18} />
                </span>
                <input
                  type="search"
                  className={styles.searchInput}
                  value={qInput}
                  onChange={(event) => setQInput(event.target.value)}
                  placeholder="Rechercher…"
                  aria-label="Rechercher par nom ou matricule"
                  autoComplete="off"
                />
              </div>
              <div className={styles.selectWrap}>
                <select
                  className={styles.selectNiveau}
                  value={niveau}
                  onChange={(event) => setNiveau(normaliserFiltre(event.target.value))}
                  aria-label="Filtrer par niveau"
                >
                  <option value="tous">Tous les niveaux</option>
                  {NIVEAUX.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.libelle}
                    </option>
                  ))}
                </select>
                <span className={styles.selectChevron} aria-hidden="true">
                  <IconChevronDown size={16} />
                </span>
              </div>
            </div>
          </div>

          <div className={styles.s1ListBody}>
            {loadingList ? (
              <div aria-label="Chargement des encadrés" aria-busy="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className={styles.s1SkeletonRow} aria-hidden="true">
                    <span className={styles.skeleton} style={{ width: "28%", height: 12 }} />
                    <span className={styles.skeleton} style={{ width: "20%", height: 12 }} />
                    <span className={styles.skeleton} style={{ width: "18%", height: 12 }} />
                    <span className={styles.skeleton} style={{ width: "18%", height: 20, borderRadius: 999 }} />
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className={styles.s1ListState}>
                <ErrorState
                  message={listError}
                  onRetry={() => void chargerListe(1, true, niveau, query)}
                />
              </div>
            ) : items.length === 0 ? (
              <div className={styles.s1ListState}>
                <EmptyState title="Aucun encadré pour le moment.">
                  {niveau === "tous" && !query
                    ? "Les affectations sont gérées par l'administration."
                    : "Aucun résultat pour cette recherche ou ce filtre."}
                </EmptyState>
              </div>
            ) : (
              <>
                <TableScroller
                  cols={["26%", "24%", "25%", "25%"]}
                  className={styles.s1Table}
                  ariaLabel="Liste des encadrés"
                  tableClassName="notes-table"
                  tableStyle={{ width: "100%", tableLayout: "fixed" }}
                  head={
                    <tr>
                      <th scope="col">Matricule</th>
                      <th scope="col">Nom</th>
                      <th scope="col">Prénom</th>
                      <th scope="col">Niveau</th>
                    </tr>
                  }
                >
                  {items.map((item) => {
                    const actif = selectedId === item.id;
                    return (
                      <tr
                        key={item.id}
                        className={`${styles.s1Row} ${actif ? styles.s1RowActive : ""}`}
                        onClick={() => void choisir(item.id)}
                      >
                        <td className={styles.s1CellMatricule}>{item.encadre.matricule}</td>
                        <td className={styles.s1CellNom}>
                          <button
                            type="button"
                            className={styles.s1RowBtn}
                            aria-current={actif ? "true" : undefined}
                            aria-label={`${item.encadre.prenom} ${item.encadre.nom}${
                              item.non_lus > 0 ? `, ${libelleNonLus(item.non_lus)}` : ""
                            }`}
                            title={`${item.encadre.prenom} ${item.encadre.nom}`}
                          >
                            <span className={styles.s1RowName}>{item.encadre.nom}</span>
                            {item.non_lus > 0 && <span className={styles.s1UnreadDot} aria-hidden="true" />}
                          </button>
                        </td>
                        <td className={styles.s1CellPrenom}>{item.encadre.prenom}</td>
                        <td className={styles.s1CellNiveau}>
                          <LevelTag>{levelTag(item.niveau, item.annee)}</LevelTag>
                        </td>
                      </tr>
                    );
                  })}
                </TableScroller>
                {hasMore && (
                  <div className={styles.s1LoadMore}>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      disabled={loadingMore}
                      onClick={() => void chargerListe(page + 1, false, niveau, query)}
                    >
                      {loadingMore ? "Chargement…" : "Afficher plus"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ---- Panneau détail (espace d'encadrement) ---- */}
        <div className={styles.s1DetailPane}>
          <div className={styles.s1DetailHeader}>
            {detail && (
              <>
                <h2 className={styles.s1DetailHeaderTitle}>
                  {detail.encadre.prenom} {detail.encadre.nom}
                </h2>
                <p className={styles.s1DetailHeaderMeta}>
                  {detail.encadre.matricule} · {niveauAnneeCourt(detail.niveau, detail.annee)}
                </p>
              </>
            )}
          </div>

          {loadingDetail && !detail ? (
            <div className={styles.s1DetailScroll}>
              <div style={{ padding: 24 }}>
                <SkeletonLines count={6} height={16} />
              </div>
            </div>
          ) : detailError ? (
            <div className={styles.s1DetailEmpty}>
              <ErrorState
                message={detailError}
                onRetry={selectedId ? () => void choisir(selectedId) : undefined}
                action={
                  mode === "detail" ? (
                    <Link href={`${BASE_PATH}${qsCourant}`} className={styles.btnSecondary}>
                      ‹ Mes encadrés
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : detail ? (
            <EspaceEncadrement
              detail={detail}
              showBack={mode === "detail"}
              backHref={`${BASE_PATH}${qsCourant}`}
              onToast={setToast}
            />
          ) : (
            <div className={styles.s1DetailEmpty}>
              {mode === "detail"
                ? "Sélectionnez un encadré."
                : "Sélectionnez un encadré pour afficher son espace d'encadrement."}
            </div>
          )}
        </div>
      </div>

      <TeacherFooter />

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </section>
  );
}

function EspaceEncadrement({
  detail,
  showBack,
  backHref,
  onToast,
}: {
  detail: EncadrementDetailView;
  showBack: boolean;
  backHref: string;
  onToast: (message: string) => void;
}) {
  const router = useRouter();
  const [ouverture, setOuverture] = useState(false);
  const [convError, setConvError] = useState<string | null>(null);

  const nomComplet = `${detail.encadre.prenom} ${detail.encadre.nom}`;

  const ouvrirConversation = async () => {
    if (detail.conversation_id) {
      router.push(`/enseignant/messages/${encodeURIComponent(detail.conversation_id)}`);
      return;
    }
    setOuverture(true);
    setConvError(null);
    const res = await api.creerConversation({ type: "encadre", interlocuteur_id: detail.encadre.id });
    setOuverture(false);
    if (res.ok) {
      router.push(`/enseignant/messages/${encodeURIComponent(res.data.id)}`);
    } else {
      setConvError(res.message);
      onToast(res.message);
    }
  };

  return (
    <div className={styles.s2Panel}>
      {showBack && (
        <header className={styles.s2Header}>
          <Link href={backHref} className={styles.s2BackBtn} aria-label="Retour à Mes encadrés">
            <IconBack size={22} />
          </Link>
          <div className={styles.s2HeaderMain}>
            <h1 className={styles.s2Name}>{nomComplet}</h1>
            <p className={styles.s2Subtitle}>
              {detail.encadre.matricule} · {niveauAnneeCourt(detail.niveau, detail.annee)}
            </p>
          </div>
        </header>
      )}

      <div className={styles.s2Scroll}>
        <div className={styles.s2Grid}>
          <div>
            <dl className={styles.keyValueList}>
              <div className={styles.keyValueRow}>
                <dt className={styles.keyValueLabel}>Niveau</dt>
                <dd className={styles.keyValueValue}>
                  <LevelTag>{levelTag(detail.niveau, detail.annee)}</LevelTag>
                </dd>
              </div>
              <div className={styles.keyValueRow}>
                <dt className={styles.keyValueLabel}>{detail.libelle_sujet}</dt>
                <dd className={styles.keyValueValue}>{detail.sujet}</dd>
              </div>
              {detail.co_encadrants.length > 0 && (
                <div className={styles.keyValueRow}>
                  <dt className={styles.keyValueLabel}>
                    {detail.co_encadrants.length > 1 ? "Co-encadrants" : "Co-encadrant"}
                  </dt>
                  <dd className={styles.keyValueValue}>
                    {detail.co_encadrants.map((c) => c.nom).join(", ")}
                  </dd>
                </div>
              )}
              <div className={styles.keyValueRow}>
                <dt className={styles.keyValueLabel}>Statut</dt>
                <dd className={styles.keyValueValue}>
                  <StatusChip tone={statutConnu(detail.statut) ? "default" : "neutral"}>
                    {detail.statut_label}
                  </StatusChip>
                </dd>
              </div>
              <div className={styles.keyValueRow}>
                <dt className={styles.keyValueLabel}>Prochaine réunion</dt>
                <dd className={styles.keyValueValue}>
                  {detail.prochaine_reunion_label ? (
                    <>
                      {detail.prochaine_reunion_label}
                      {detail.prochaine_reunion_statut === "proposee" && (
                        <span
                          style={{
                            display: "block",
                            marginTop: 2,
                            fontSize: 13,
                            fontWeight: 500,
                            color: "var(--texte-secondaire)",
                          }}
                        >
                          En attente de confirmation
                        </span>
                      )}
                    </>
                  ) : (
                    <span style={{ fontWeight: 500, color: "var(--texte-secondaire)" }}>
                      Aucune réunion planifiée
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <div style={{ marginTop: 14 }}>
              <InfoBanner>
                Messages et documents : accessibles uniquement à vous, aux co-encadrants et à l&apos;encadré.
              </InfoBanner>
            </div>
          </div>

          <section aria-labelledby={`jalons-${detail.id}`}>
            <h2 id={`jalons-${detail.id}`} className={styles.sectionTitle}>
              Prochains jalons
            </h2>
            {detail.jalons.length === 0 ? (
              <p className={styles.subtitle}>Aucun jalon planifié.</p>
            ) : (
              <ul className={styles.jalonsList}>
                {detail.jalons.map((j) => (
                  <li key={j.id} className={styles.jalonRow}>
                    <span className={`${styles.jalonIntitule} ${j.fait ? styles.jalonFait : ""}`}>
                      {j.intitule}
                    </span>
                    <span className={styles.jalonDate}>{j.echeance_label}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        {convError && (
          <p role="alert" className={styles.errorText} style={{ marginTop: 12 }}>
            {convError}
          </p>
        )}
      </div>

      <div className={styles.actionBar}>
        <Link
          href={`/enseignant/encadres/${encodeURIComponent(detail.id)}/reunions/nouvelle`}
          className={styles.btnPrimary}
        >
          Planifier une réunion
        </Link>
        <Link
          href={`/enseignant/encadres/${encodeURIComponent(detail.id)}/documents`}
          className={styles.btnSecondary}
        >
          Documents
        </Link>
        <button
          type="button"
          className={styles.btnSecondary}
          disabled={ouverture}
          onClick={() => void ouvrirConversation()}
        >
          {ouverture ? "Ouverture…" : "Conversation"}
        </button>
      </div>
    </div>
  );
}
