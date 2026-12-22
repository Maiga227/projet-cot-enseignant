"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  IconBack,
  IconBuilding,
  IconCompose,
  IconMail,
  IconPaperclip,
  IconSearch,
  IconStar,
} from "./icons";
import { MailRail } from "./mail-folder-nav";
import { MailToastHost } from "./mail-toast-host";
import { MailFooter } from "./ui";
import { api } from "../api/client";
import type {
  MailCounters,
  MailDossierId,
  MailLibelleId,
  MailListResponse,
  MailRowView,
} from "../domain/mail";
import { urlFilMail } from "../domain/mail";

const DOSSIER_LABEL: Record<MailDossierId, string> = {
  reception: "Réception",
  suivis: "Suivis",
  envoyes: "Envoyés",
  brouillons: "Brouillons",
  archives: "Archives",
  corbeille: "Corbeille",
};

const LIBELLE_LABEL: Record<MailLibelleId, string> = {
  encadres: "Encadrés",
  administration: "Administration",
};

function pluriel(n: number, singulier: string, plurielMot: string): string {
  return `${n} ${n > 1 ? plurielMot : singulier}`;
}

export function MailThreadsScreen({
  dossier,
  libelle,
  correspondant,
  initialList,
  counters,
  userId,
  initialSearch = "",
  basePath = "/enseignant/messages",
}: {
  dossier: MailDossierId;
  libelle: MailLibelleId | null;
  correspondant: {
    id: string;
    nom: string;
    initiales: string;
    type: "encadre" | "administration";
    niveau_label: string | null;
  };
  initialList: MailListResponse;
  counters: MailCounters;
  userId: string;
  initialSearch?: string;
  basePath?: string;
}) {
  const [list, setList] = useState(initialList);
  const [search, setSearch] = useState(initialSearch);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setList(initialList);
  }, [initialList]);

  const threadsFiltres = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return list.donnees;
    return list.donnees.filter((t) =>
      `${t.objet} ${t.apercu} ${t.expediteur.nom}`.toLowerCase().includes(needle),
    );
  }, [list.donnees, search]);

  const totalNonLus = list.donnees.reduce((acc, t) => acc + t.non_lus, 0);
  const sousTitre =
    totalNonLus > 0
      ? `${pluriel(list.donnees.length, "conversation", "conversations")} · ${totalNonLus} non lue${totalNonLus > 1 ? "s" : ""}`
      : pluriel(list.donnees.length, "conversation", "conversations");

  const titreDossier = libelle ? LIBELLE_LABEL[libelle] : DOSSIER_LABEL[dossier];
  const retourDossier = `${basePath}/${libelle ? "reception" : dossier}${libelle ? `?libelle=${libelle}` : ""}`;
  const nouveauLien = `${basePath}/nouveau?correspondant=${encodeURIComponent(correspondant.id)}`;

  async function toggleSuivi(filId: string, suivi: boolean) {
    try {
      const res = await api.actionFil(filId, suivi ? "non_suivi" : "suivi");
      if (res.ok) {
        setList((prev) => ({
          ...prev,
          donnees: prev.donnees.map((t) => (t.id === filId ? { ...t, suivis: !suivi } : t)),
        }));
      }
    } catch {
      setToast("Impossible de modifier le suivi.");
    }
  }

  function avatar(t: MailRowView) {
    if (correspondant.type === "administration") {
      return (
        <span className="mailAvatar mailAvatarLg" aria-hidden="true">
          <IconBuilding size={22} />
        </span>
      );
    }
    return (
      <span className="mailAvatar mailAvatarLg" aria-hidden="true">
        {t.correspondant_initiales || correspondant.initiales}
      </span>
    );
  }

  return (
    <div className="mailPage">
      <div className="mailPageBody">
        <MailRail
          counters={counters}
          dossierActif={libelle ? "reception" : dossier}
          libelleActif={libelle}
          mode="list"
          userId={userId}
          basePath={basePath}
        />

        <main className="mailContent">
          <header className={`mailContentHead ${mobileSearchOpen ? "is-searching" : ""}`}>
            <div className="mailHeaderTop">
              <div className="mailHeaderTitleWrap">
                <Link href={retourDossier} className="mailBackLink mailMobileOnly">
                  <IconBack size={18} />
                  <span>{titreDossier}</span>
                </Link>
                <nav className="mailBreadcrumb mailDesktopOnly" aria-label="Fil d'Ariane">
                  <Link href={`${basePath}/reception`}>Messagerie</Link>
                  <span aria-hidden="true">›</span>
                  <Link href={retourDossier}>{titreDossier}</Link>
                  <span aria-hidden="true">›</span>
                  <b>{correspondant.nom}</b>
                </nav>
                <h1 className="mailPageTitle">{correspondant.nom}</h1>
                <p className="mailSubtitle">{sousTitre}</p>
              </div>

              <button
                type="button"
                className={`mailHeaderSearchBtn mailMobileOnly ${mobileSearchOpen ? "is-open" : ""}`}
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label={mobileSearchOpen ? "Fermer la recherche" : "Rechercher dans cette conversation"}
                aria-expanded={mobileSearchOpen}
              >
                <IconSearch size={20} />
              </button>

              <div className="mailHeaderTools mailDesktopOnly">
                <div className="mailSearchPill mailSearchDesktop" role="search">
                  <IconSearch size={19} />
                  <input
                    type="search"
                    className="mailSearchInput"
                    placeholder="Rechercher dans cette conversation"
                    aria-label="Rechercher dans cette conversation"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Link href={nouveauLien} className="mailButtonPrimary">
                  Nouveau message
                </Link>
              </div>
            </div>

            {mobileSearchOpen ? (
              <div className="mailSearchPill mailSearchMobileRow" role="search">
                <IconSearch size={19} />
                <input
                  type="search"
                  className="mailSearchInput"
                  placeholder="Rechercher dans cette conversation"
                  aria-label="Rechercher dans cette conversation"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoFocus
                />
                <button
                  type="button"
                  className="mailSearchCloseBtn"
                  aria-label="Fermer la recherche"
                  onClick={() => {
                    setMobileSearchOpen(false);
                    setSearch("");
                  }}
                >
                  ×
                </button>
              </div>
            ) : null}
          </header>

          <div className="mailListSurface">
            {threadsFiltres.length === 0 ? (
              <div className="mailEmpty">
                <IconMail size={32} />
                <p>{search.trim() ? "Aucune conversation ne correspond à votre recherche." : "Aucune conversation avec ce correspondant."}</p>
              </div>
            ) : (
              <ul className="mailRows">
                {threadsFiltres.map((t) => {
                  const nonLu = t.non_lu;
                  return (
                    <li key={t.id} className={`mailRowV2 mailThreadRow ${nonLu ? "mailRowUnread" : "mailRowRead"}`}>
                      <Link
                        href={urlFilMail(t.id, { dossier, libelle }, basePath)}
                        className="mailRowLinkArea"
                      >
                        {avatar(t)}
                        <span className="mailRowBody">
                          <span className="mailRowLine">
                            <span className="mailRowName mailThreadSubjectName">
                              {t.objet}
                              {t.nombre_messages > 1 ? ` (${t.nombre_messages})` : ""}
                            </span>
                            <span className="mailRowDate">{t.date_label}</span>
                          </span>
                          <span className="mailRowPreviewLine">
                            <span className="mailRowPreview">{t.apercu}</span>
                          </span>
                        </span>
                      </Link>
                      <div className="mailThreadRowActions">
                        <button
                          type="button"
                          className={`mailRowStar ${t.suivis ? "mailRowStarOn" : ""}`}
                          aria-label={t.suivis ? "Ne plus suivre" : "Suivre"}
                          aria-pressed={t.suivis}
                          onClick={() => void toggleSuivi(t.id, t.suivis)}
                        >
                          <IconStar size={19} filled={t.suivis} />
                        </button>
                        {t.piece_jointe ? (
                          <span className="mailRowClip" aria-label="Pièce jointe">
                            <IconPaperclip size={17} />
                          </span>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Link href={nouveauLien} className="mailFab mailFabInContent" aria-label="Nouveau message">
            <IconCompose size={20} />
            <span>Nouveau message</span>
          </Link>
        </main>
      </div>

      <div className="mailFoot">
        <MailFooter basePath={basePath} />
      </div>
      <MailToastHost />
      {toast ? (
        <div className="mailToastWrap">
          <div className="mailToastSimple" role="alert">
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Fermer">
              ×
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
