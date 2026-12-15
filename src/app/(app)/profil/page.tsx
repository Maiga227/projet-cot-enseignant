import { requireStudent } from "@/lib/session";
import { getBrand } from "@/lib/brand";
import { Avatar } from "@/components/avatar";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const student = await requireStudent();
  const brand = await getBrand();
  const initials = `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase();
  const fullName = `${student.firstName} ${student.lastName}`;
  const statutLabel = student.enrollmentStatus === "INSCRIT" ? "Inscrit" : student.enrollmentStatus;

  const rows: { label: string; value: string; highlight?: boolean }[] = [
    { label: "Nom", value: student.lastName },
    { label: "Prénom", value: student.firstName },
    { label: "Matricule (Apogée)", value: student.studentNumber },
    { label: "Courriel", value: student.email },
    { label: "Filière", value: student.program },
    { label: "Niveau", value: student.level },
    { label: "Groupe", value: student.group },
    { label: "Statut d'inscription", value: statutLabel, highlight: statutLabel === "Inscrit" },
    { label: "Année d'entrée", value: student.startYear },
  ];

  const subject = `Correction de données – ${student.studentNumber}`;
  const body = [
    `Bonjour,`,
    ``,
    `Je suis ${fullName} (numéro étudiant ${student.studentNumber}).`,
    ``,
    `Donnée à corriger : …`,
    ``,
    `Merci d'avance.`,
  ].join("\n");
  const mailto = `mailto:${brand.contactScolarite.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="page bg-white">
      {/* En-tête fixe, une seule rangée : titre à gauche, photo à droite */}
      <div
        className="page-head prof-head flex items-center justify-between px-4 pt-[14px]"
        style={{ gap: 12, paddingBottom: 12 }}
      >
        <div className="min-w-0">
          <h1 className="page-title" style={{ fontSize: 24, lineHeight: "28px" }}>Mon profil</h1>
          <p
            className="text-[13px] leading-snug text-[#4B5563]"
            style={{ marginTop: 6, overflowWrap: "anywhere" }}
          >
            Données de scolarité en lecture seule
          </p>
        </div>
        <Avatar
          photoUrl={student.photoUrl}
          initials={initials}
          name={fullName}
          size={56}
          className="prof-avatar bg-[#1B4F8F] text-white"
          style={{ fontSize: 20 }}
        />
      </div>

      {/* Liste clé/valeur native : seule zone qui défile si l'écran est trop petit */}
      <div
        className="page-scroll border-y border-[var(--border)]"
        style={{ flex: "0 1 auto", minHeight: 0, overflowY: "auto", overscrollBehavior: "none" }}
      >
        <ul>
          {rows.map((row, idx) => (
            <li
              key={row.label}
              className="prof-row flex min-h-[44px] items-center justify-between gap-4 px-4"
              style={{
                backgroundColor: idx % 2 === 1 ? "#FAF8F3" : "#FFFFFF",
                paddingTop: 6,
                paddingBottom: 6,
              }}
            >
              <span className="shrink-0 text-[13px] text-[#4B5563]">{row.label}</span>
              <span
                className="text-right text-[14px] leading-snug"
                style={{
                  fontWeight: row.highlight ? 700 : 500,
                  color: row.highlight ? "#166534" : "#16202b",
                  overflowWrap: "anywhere",
                }}
              >
                {row.value}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Bloc du bas fixe */}
            <div className="page-foot prof-cta-block border-b border-[#D6DDE6] px-4 py-3" style={{ backgroundColor: "#EAF0F7" }}> 
        <p className="text-[14px] font-bold leading-[20px] text-[#16202b]">Une donnée est incorrecte ?</p>
        <p className="mt-0.5 text-[13px] leading-[18px] text-[#3b4a59]">
          La correction se fait par la scolarité. Le message est pré-rempli avec votre numéro
          étudiant.
        </p>
        <a
          href={mailto}
          className="prof-mail mt-3 flex h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-[#1B4F8F] bg-white text-[14px] font-semibold text-[#1B4F8F]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5.5" width="18" height="13" rx="2" />
            <path d="M3.6 7 12 12.8 20.4 7" />
          </svg>
          Écrire à la scolarité
        </a>
      </div>

      <p className="page-foot prof-note px-4 pb-2 pt-2 text-[11px] leading-relaxed text-[#8d9aa8]">
        La source officielle reste la scolarité. {/* Date de synchronisation affichée si la
        plateforme la fournit (champ à brancher côté logiciel de gestion). */}
      </p>
    </div>
  );
}
