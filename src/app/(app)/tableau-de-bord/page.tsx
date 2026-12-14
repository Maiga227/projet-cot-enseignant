import Link from "next/link";
import { adapter, average } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { DAYS_SHORT, formatYearLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

const cards = [
  {
    href: "/emploi-du-temps",
    title: "Emploi du temps",
    subtitle: "Voir le planning de la semaine",
    icon: (
      <>
        <rect x="3.5" y="5" width="17" height="15" rx="2" />
        <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
        <path d="M12 12.5v3.2l2.2 1.2" />
      </>
    ),
  },
  {
    href: "/notes",
    title: "Notes & Résultats",
    subtitle: "Suivi des modules & relevés",
    icon: (
      <>
        <path d="M2.5 8.5 12 4l9.5 4.5L12 13 2.5 8.5Z" />
        <path d="M6 10.5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5" />
      </>
    ),
  },
  {
    href: "/absences",
    title: "Absences",
    subtitle: "Historique & justificatifs",
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3.2 1.9" />
      </>
    ),
  },
  {
    href: "/documents",
    title: "Documents",
    subtitle: "Attestations & demandes",
    icon: (
      <>
        <path d="M6 3.5h7l5 5v12H6z" />
        <path d="M13 3.5v5h5" />
      </>
    ),
  },
  {
    href: "/annonces",
    title: "Annonces & Avis",
    subtitle: "Actualités de l'ENSAM",
    icon: (
      <>
        <path d="M4 9.5h3.5L15 5.5v13L7.5 14.5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
        <path d="M17.5 9a4.5 4.5 0 0 1 0 6" />
      </>
    ),
  },
  {
    href: "/profil",
    title: "Mon Profil",
    subtitle: "Informations & scolarité",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="11" r="2" />
        <path d="M6 16c.4-1.6 1.6-2.4 3-2.4s2.6.8 3 2.4M15 10h3M15 13h3" />
      </>
    ),
  },
];

export default async function DashboardPage() {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const schedule = await adapter.getSchedule(student.id, year);
  const grades = await adapter.getGrades(student.id, year);
  const stats = average(grades);

  const now = new Date();
  const todayIndex = (now.getDay() + 6) % 7;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const toMinutes = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const nextSlot =
    schedule.find((s) => s.day === todayIndex + 1 && toMinutes(s.end) > nowMinutes) ??
    schedule.find((s) => s.day > todayIndex + 1) ??
    schedule[0];

  const semester = grades[0]?.semester ?? "S3";

  return (
    <div className="-mx-3 -mt-3 flex min-h-[calc(100svh-56px)] flex-col">
      <section className="brand-head px-4 pb-4 pt-4">
        <p className="relative z-10 text-[0.75rem] text-white/80">Accueil</p>
        <h1 className="relative z-10 mt-0.5 text-[1.375rem] font-bold leading-tight">
          Bonjour, {student.firstName} {student.lastName}
        </h1>
        <p className="relative z-10 mt-1 text-[0.8125rem] leading-snug text-white/85">
          {student.level} • {student.program} ({semester}) • Apogée {student.studentNumber}
        </p>
        <p className="relative z-10 mt-2.5 inline-flex rounded-full bg-white px-3 py-1 text-[0.6875rem] font-semibold text-[var(--brand)]">
          Année {formatYearLabel(year)} • Semestre {semester.replace("S", "")}
        </p>
      </section>

      <div className="flex flex-1 flex-col px-3 pt-3">
        <div className="grid grid-cols-2 gap-2.5">
          {cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="flex min-h-[104px] flex-col rounded-lg border border-[var(--border)] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(20,40,70,0.06)]"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--brand)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {card.icon}
              </svg>
              <p className="mt-2 text-[0.8125rem] font-bold leading-tight text-[#16202b]">
                {card.title}
              </p>
              <p className="mt-0.5 text-[0.6875rem] leading-snug text-[#5f7083]">{card.subtitle}</p>
            </Link>
          ))}
        </div>

        <Link
          href="/emploi-du-temps"
          className="mt-3 flex items-start gap-2.5 rounded-lg border border-[var(--border)] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(20,40,70,0.06)]"
        >
          <span className="mt-0.5 block w-[3px] self-stretch rounded-full bg-[var(--brand)]" />
          <span className="min-w-0">
            <span className="block text-[0.8125rem] font-bold text-[#16202b]">Aujourd&apos;hui</span>
            <span className="mt-0.5 block text-[0.75rem] leading-snug text-[#3b4a59]">
              {nextSlot
                ? `Prochain cours : ${DAYS_SHORT[nextSlot.day - 1]} ${nextSlot.start} — ${nextSlot.courseCode} (${nextSlot.room})`
                : "Aucune séance programmée."}
            </span>
          </span>
        </Link>

        {stats.average !== null && (
          <p className="foot-note mt-3">
            <span aria-hidden="true">ⓘ</span> Moyenne {semester.replace("S", "S")} :{" "}
            {stats.average.toFixed(2).replace(".", ",")}/20 · {stats.earnedCredits} crédits validés
            sur {stats.totalCredits}
          </p>
        )}

        <p className="mt-auto pt-4 text-center text-[0.625rem] leading-relaxed text-[#8d9aa8]">
          SchoolApp ENSAM Meknès © 2026 • CNDP n° A-GS-21/2023
        </p>
      </div>
    </div>
  );
}
