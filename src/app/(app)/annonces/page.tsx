import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AnnoncesPage() {
  const announcements = await db.announcement.findMany({
    orderBy: { publishedAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="page-title">Annonces & Avis</h1>
        <p className="muted mt-0.5">Actualités de l&apos;ENSAM Meknès</p>
      </div>

      <ul className="space-y-2.5">
        {announcements.length === 0 && (
          <li className="card px-4 py-6 text-[0.875rem] text-[#5f7083]">Aucune annonce publiée.</li>
        )}
        {announcements.map((a) => (
          <li key={a.id} className="card px-4 py-3">
            <p className="text-[0.875rem] font-bold text-[#16202b]">{a.title}</p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-[#3b4a59]">{a.body}</p>
            <p className="mt-2 text-[0.6875rem] text-[#8d9aa8]">Publiée le {formatDate(a.publishedAt)}</p>
          </li>
        ))}
      </ul>

      <p className="foot-note">
        <span aria-hidden="true">ⓘ</span> Les annonces officielles sont publiées par la scolarité.
      </p>
    </div>
  );
}
