import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/session";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

function Emblem() {
  return (
    <svg viewBox="0 0 72 72" width="54" height="54" aria-hidden="true" className="mx-auto">
      <g fill="#ffffff">
        {Array.from({ length: 16 }).map((_, i) => (
          <rect
            key={i}
            x="34.6"
            y="1"
            width="2.8"
            height="7"
            rx="1"
            transform={`rotate(${i * 22.5} 36 36)`}
          />
        ))}
      </g>
      <circle cx="36" cy="36" r="26" fill="none" stroke="#ffffff" strokeOpacity="0.95" strokeWidth="2.5" />
      <circle cx="36" cy="36" r="21" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1" />
      <path d="M36 22 L48 46 H24 Z" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M30.5 40 H41.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      <text
        x="36"
        y="54.5"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="5.2"
        fontWeight="700"
        letterSpacing="0.6"
      >
        ENSAM
      </text>
    </svg>
  );
}

export default async function ConnexionPage() {
  const student = await getCurrentStudent();
  if (student) redirect("/tableau-de-bord");

  return (
    <main className="phone">
      <header className="brand-head px-5 pb-5 pt-6 text-center">
        <Emblem />
        <p className="relative z-10 mt-2 text-[1.375rem] font-bold leading-tight tracking-tight">
          SchoolApp
        </p>
        <p className="relative z-10 text-[1.375rem] font-bold leading-tight tracking-tight">
          ENSAM Meknès
        </p>
        <p className="relative z-10 mt-1.5 text-[0.9375rem] text-white/90">Portail Académique</p>
        <p className="relative z-10 text-[0.75rem] text-white/70">
          Accès unifié aux services universitaires
        </p>
      </header>

      <section className="flex-1 px-5 pb-4 pt-5">
        <h1 className="text-[1.25rem] font-bold text-[#16202b]">Connexion</h1>
        <p className="muted mt-0.5">Accédez à votre espace universitaire</p>

        <LoginForm />
      </section>

      <footer className="px-5 pb-5 pt-1 text-center">
        <p className="text-[0.6875rem] leading-relaxed text-[#7d8b99]">
          Traitement conforme à la loi 09-08 · CNDP n° A-GS-21/2023
        </p>
        <p className="text-[0.6875rem] text-[#7d8b99]">ENSAM Meknès © 2026</p>
      </footer>
    </main>
  );
}
