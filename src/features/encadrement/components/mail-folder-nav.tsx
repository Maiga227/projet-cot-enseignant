"use client";

import Link from "next/link";
import {
  IconInbox,
  IconStar,
  IconSend,
  IconDraft,
  IconArchive,
  IconTrash,
  IconLabel,
  IconPlus,
} from "./icons";
import type { MailCounters, MailDossierId, MailLibelleId, MailFiltre } from "../domain/mail";

const DOSSIER_LABEL: Record<MailDossierId, string> = {
  reception: "Réception",
  suivis: "Suivis",
  envoyes: "Envoyés",
  brouillons: "Brouillons",
  archives: "Archives",
  corbeille: "Corbeille",
};

const DOSSIER_ICON: Record<MailDossierId, React.ComponentType<{ size?: number }>> = {
  reception: IconInbox,
  suivis: IconStar,
  envoyes: IconSend,
  brouillons: IconDraft,
  archives: IconArchive,
  corbeille: IconTrash,
};

const LIBELLE_LABEL: Record<string, string> = {
  encadres: "Encadrés",
  administration: "Administration",
};

const LIBELLE_ICON: Record<string, React.ComponentType<{ size?: number }>> = {
  encadres: IconLabel,
  administration: IconLabel,
};

export function urlListeMail(params: {
  dossier?: MailDossierId | null | undefined;
  libelle?: MailLibelleId | null | undefined;
  filtre?: MailFiltre | null | undefined;
  q?: string | null | undefined;
  encadrement?: string | null | undefined;
}): string {
  const sp = new URLSearchParams();
  if (params.dossier && params.dossier !== "reception") sp.set("dossier", params.dossier);
  if (params.libelle) sp.set("libelle", params.libelle);
  if (params.filtre) sp.set("filtre", params.filtre);
  if (params.q && params.q.trim()) sp.set("q", params.q.trim());
  if (params.encadrement) sp.set("encadrement", params.encadrement);
  const qs = sp.toString();
  return qs ? `/enseignant/messages?${qs}` : "/enseignant/messages";
}

export function urlFilMail(
  filId: string,
  params: { dossier?: MailDossierId | null | undefined; libelle?: MailLibelleId | null | undefined; filtre?: MailFiltre | null | undefined; q?: string | null | undefined; encadrement?: string | null | undefined }
): string {
  const sp = new URLSearchParams();
  if (params.dossier && params.dossier !== "reception") sp.set("dossier", params.dossier);
  if (params.libelle) sp.set("libelle", params.libelle);
  if (params.filtre) sp.set("filtre", params.filtre);
  if (params.q && params.q.trim()) sp.set("q", params.q.trim());
  if (params.encadrement) sp.set("encadrement", params.encadrement);
  const qs = sp.toString();
  return qs ? `/enseignant/messages/${filId}?${qs}` : `/enseignant/messages/${filId}`;
}

export function MailFolderNav({
  counters,
  dossierActif,
  libelleActif,
  filtreActif,
  onSelect,
  onNewMessage,
  mobileOpen,
  onCloseMobile,
}: {
  counters: MailCounters;
  dossierActif: MailDossierId;
  libelleActif?: string;
  filtreActif?: "tous" | "non_lus";
  onSelect: (sel: { dossier?: MailDossierId; libelle?: MailLibelleId }) => void;
  onNewMessage: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const dossiers: MailDossierId[] = [
    "reception",
    "suivis",
    "envoyes",
    "brouillons",
    "archives",
    "corbeille",
  ];
  const libelles = ["encadres", "administration"] as const;

  return (
    <aside className={`mailRail ${mobileOpen ? "mailRailOpen" : ""}`}>
      <div className="mailRailInner">
        <button type="button" className="mailNewBtn" onClick={onNewMessage}>
          <IconPlus size={15} /> Nouveau message
        </button>
        <nav aria-label="Dossiers de messagerie" className="mailNav">
          <ul className="mailNavList">
            {dossiers.map((d) => {
              const Icon = DOSSIER_ICON[d];
              const actif = d === dossierActif && !libelleActif;
              const counter = counters.dossiers.find((x) => x.id === d);
              const nonLus = d === "reception" ? counters.non_lus : 0;
              const total = counter?.total ?? 0;
              const badge =
                d === "reception"
                  ? nonLus > 0
                    ? nonLus
                    : null
                  : d === "brouillons" && total > 0
                  ? total
                  : null;
              return (
                <li key={d}>
                  <button
                    type="button"
                    className={`mailNavItem ${actif ? "mailNavItemActive" : ""}`}
                    aria-current={actif ? "page" : undefined}
                    onClick={() => {
                      onSelect({ dossier: d });
                      onCloseMobile();
                    }}
                  >
                    <span className="mailNavIcon">
                      <Icon size={16} />
                    </span>
                    <span className="mailNavLabel">{DOSSIER_LABEL[d]}</span>
                    {badge !== null ? (
                      <span className="mailNavBadge">{badge}</span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mailNavSection">Libellés</p>
          <ul className="mailNavList">
            {libelles.map((l) => {
              const Icon = LIBELLE_ICON[l];
              const actif = libelleActif === l;
              return (
                <li key={l}>
                  <button
                    type="button"
                    className={`mailNavItem ${actif ? "mailNavItemActive" : ""}`}
                    aria-current={actif ? "page" : undefined}
                    onClick={() => {
                      onSelect({ libelle: l as MailLibelleId });
                      onCloseMobile();
                    }}
                  >
                    <span className="mailNavIcon">
                      <Icon size={16} />
                    </span>
                    <span className="mailNavLabel">{LIBELLE_LABEL[l]}</span>
                    <span
                      className="mailNavDot"
                      style={{
                        background:
                          l === "encadres"
                            ? "var(--primary)"
                            : "var(--text-secondary)",
                      }}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      {mobileOpen ? (
        <button
          type="button"
          className="mailRailBackdrop"
          aria-label="Fermer le menu"
          onClick={onCloseMobile}
        />
      ) : null}
    </aside>
  );
}
