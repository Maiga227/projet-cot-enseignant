import Link from "next/link";
import { requireStudent } from "@/lib/session";
import { db } from "@/lib/db";
import { NavDrawer } from "./nav-drawer";
import { Emblem } from "@/components/emblem";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const student = await requireStudent();
  const unread = await db.notification.count({
    where: { studentId: student.id, readAt: null },
  });

  const initials = `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase();

  return (
    <div className="phone">
      <header className="topbar brand-head">
        <NavDrawer
          name={`${student.firstName} ${student.lastName}`}
          studentNumber={student.studentNumber}
        />

        <div className="relative z-10 flex min-w-0 flex-1 items-center gap-2">
          <Emblem size={26} />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[0.9375rem] font-bold">SchoolApp</p>
            <p className="truncate text-[0.6875rem] text-white/80">ENSAM Meknès</p>
          </div>
        </div>

        <Link
          href="/notifications"
          aria-label={unread > 0 ? `Notifications, ${unread} non lues` : "Notifications"}
          className="relative z-10 flex h-11 w-11 items-center justify-center text-white"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 4 1.5 5.2 1.5 5.2H5s1.5-1.2 1.5-5.2Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M10 18.2a2.2 2.2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </Link>

        <Link
          href="/profil"
          aria-label="Mon profil"
          className="relative z-10 mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[0.6875rem] font-bold text-[var(--brand)]"
        >
          {initials}
        </Link>
      </header>

      <main className="flex-1 px-3 pb-8 pt-3">{children}</main>
    </div>
  );
}
