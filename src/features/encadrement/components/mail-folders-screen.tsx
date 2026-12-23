"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconArchive,
  IconChevronRight,
  IconCompose,
  IconDraft,
  IconInbox,
  IconLabel,
  IconSearch,
  IconSend,
  IconStar,
  IconTrash,
} from "./icons";
import { MailFooter } from "./ui";
import type { MailCounters, MailDossierId, MailLibelleId } from "../domain/mail";

const DOSSIERS: { id: MailDossierId; label: string; Icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "reception", label: "Réception", Icon: IconInbox },
  { id: "suivis", label: "Suivis", Icon: IconStar },
  { id: "envoyes", label: "Envoyés", Icon: IconSend },
  { id: "brouillons", label: "Brouillons", Icon: IconDraft },
  { id: "archives", label: "Archives", Icon: IconArchive },
  { id: "corbeille", label: "Corbeille", Icon: IconTrash },
];

const LIBELLES: { id: MailLibelleId; label: string }[] = [
  { id: "encadres", label: "Encadrés" },
  { id: "administration", label: "Administration" },
];

export function MailFoldersScreen({
  counters,
  basePath = "/enseignant/messages",
}: {
  counters: MailCounters;
  basePath?: string;
}) {

  const router = useRouter();
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  function toggleSearch() {
    if (searchOpen) {
      setSearchOpen(false);
      setQ("");
    } else {
      setSearchOpen(true);
    }
  }

  function recherche(e: React.FormEvent) {
    e.preventDefault();
    const v = q.trim();
    router.push(v ? `${basePath}/reception?q=${encodeURIComponent(v)}` : `${basePath}/reception`);
  }

  function badge(id: MailDossierId): number | null {
    if (id === "reception") return counters.non_lus > 0 ? counters.non_lus : null;
    if (id === "brouillons") return counters.brouillons > 0 ? counters.brouillons : null;
    if (id === "suivis") {
      const c = counters.dossiers.find((d) => d.id === id);
      return c && c.non_lus > 0 ? c.non_lus : null;
    }
    return null;
  }

  return (
    <div className="mailMobileFolders">
      <header className="mailFoldersHead">
        <div className="mailFoldersHeadRow">
          <h1 className="mailFolderPageTitle">Messagerie</h1>
          <button
            type="button"
            onClick={toggleSearch}
            aria-label={searchOpen ? "Fermer la recherche" : "Rechercher dans les messages"}
            aria-expanded={searchOpen}
            className={`mailFolderSearchToggle ${searchOpen ? "is-open" : ""}`}
          >
            <IconSearch size={20} />
          </button>
        </div>
        {searchOpen ? (
          <form className="mailFolderSearchRow" role="search" onSubmit={recherche}>
            <div className="mailSearchPill">
              <IconSearch size={20} />
              <input
                type="search"
                className="mailSearchInput"
                placeholder="Rechercher dans les messages"
                aria-label="Rechercher dans les messages"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                autoFocus
              />
              <button
                type="button"
                onClick={() => { setSearchOpen(false); setQ(""); }}
                aria-label="Fermer la recherche"
                className="mailFolderSearchClose"
              >
                ×
              </button>
            </div>
          </form>
        ) : null}
      </header>

      <div className="mailFoldersScroll">
        <nav aria-label="Dossiers de messagerie" className="mailFolderList">
          {DOSSIERS.map((d) => {
            const badgeValue = badge(d.id);
            return (
              <Link key={d.id} href={`${basePath}/${d.id}`} className="mailFolderRow">
                <span className="mailFolderIcon">
                  <d.Icon size={20} />
                </span>
                <span className="mailFolderName">{d.label}</span>
                {badgeValue !== null ? <span className="mailBadge">{badgeValue > 99 ? "99+" : badgeValue}</span> : null}
                <IconChevronRight size={18} className="mailFolderChevron" />
              </Link>
            );
          })}

          <p className="mailFolderSection">Libellés</p>
          {LIBELLES.map((l) => (
            <Link key={l.id} href={`${basePath}/reception?libelle=${l.id}`} className="mailFolderRow">
              <span className="mailFolderIcon">
                <IconLabel size={20} />
              </span>
              <span className="mailFolderName">{l.label}</span>
              <IconChevronRight size={20} className="mailFolderChevron" />
            </Link>
          ))}
        </nav>
      </div>

      <Link href={`${basePath}/nouveau`} className="mailFab mailFabFolders" aria-label="Nouveau message">
        <IconCompose size={22} />
        <span>Nouveau message</span>
      </Link>

      <MailFooter basePath={basePath} />
    </div>
  );
}
