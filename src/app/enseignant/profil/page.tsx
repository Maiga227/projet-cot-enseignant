import { requireTeacher } from "@/lib/teacher-session";
import { getBrand } from "@/lib/brand";
import { getTeacherAffiliation } from "@/lib/teacher-assignments";
import { Avatar } from "@/components/avatar";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

const GRADES: Record<string, string> = {
  PROFESSEUR_TITULAIRE: "Professeur titulaire",
  PROFESSEUR_AGREGE: "Professeur agrégé",
  PROFESSEUR: "Professeur",
  MAITRE_DE_CONFERENCES: "Maître de conférences",
  DOCTEUR_MAITRE_DE_CONFERENCES: "Docteur, maître de conférences",
  MAITRE_ASSISTANT: "Maître-assistant",
  DOCTEUR: "Docteur",
  ASSISTANT: "Assistant",
  CHARGE_DE_COURS: "Chargé de cours",
};

/* Même règle que le tableau de bord : « Pr. » pour les professeurs,
   « Dr. » pour tous les autres grades et par défaut. */
const TITRES: Record<string, string> = {
  PROFESSEUR_TITULAIRE: "Pr.",
  PROFESSEUR_AGREGE: "Pr.",
  PROFESSEUR: "Pr.",
  MAITRE_DE_CONFERENCES: "Dr.",
  DOCTEUR_MAITRE_DE_CONFERENCES: "Dr.",
  MAITRE_ASSISTANT: "Dr.",
  DOCTEUR: "Dr.",
  ASSISTANT: "Dr.",
  CHARGE_DE_COURS: "Dr.",
};

const INDISPONIBLE = "Non renseigné dans la source actuelle";

type Row = { label: string; value: string; highlight?: boolean };

export default async function TeacherProfilePage() {
  const teacher = await requireTeacher();
  const brand = await getBrand();
  const affiliation = await getTeacherAffiliation(
    teacher.id,
    brand.profilEtablissement,
    brand.extra?.structure as never,
  );

  const initials = `${teacher.firstName.charAt(0)}${teacher.lastName.charAt(0)}`.toUpperCase();
  const fullName = `${teacher.firstName} ${teacher.lastName}`;

  const structure = brand.extra?.structure as { faculteNom?: string } | undefined;
  const faculteAffichee = structure?.faculteNom?.trim() || affiliation.faculte;

  const gradeCode = (teacher.gradeCode ?? "").trim().toUpperCase();
  const grade = GRADES[gradeCode] ?? INDISPONIBLE;
  const titre = TITRES[gradeCode] ?? "Dr.";
  const accountStatus = teacher.accountStatus === "ACTIF" ? "Actif" : "Inactif";

  const departements = affiliation.departements.length
    ? affiliation.departements.join(" · ")
    : affiliation.departement;

  const rows: Row[] = [
    { label: "Nom", value: teacher.lastName },
    { label: "Prénom", value: teacher.firstName },
    { label: "Matricule professionnel", value: teacher.teacherNumber },
    { label: "Adresse professionnelle", value: teacher.email?.trim() || INDISPONIBLE },
    { label: "Grade", value: grade },
    { label: "Titre académique", value: titre },
    { label: "Statut professionnel", value: "Non communiqué par la source actuelle" },
    { label: "État du compte U-Connect", value: accountStatus },
    { label: "Université", value: brand.schoolFullName },
    { label: "Faculté", value: faculteAffichee?.trim() || INDISPONIBLE },
    { label: "Département(s)", value: departements?.trim() || INDISPONIBLE },
    { label: "Responsabilités administratives", value: "Non communiqué par la source actuelle" },
  ];

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page bg-white">
        {/* En-tête fixe, une seule rangée : titre à gauche, avatar à droite */}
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
              Données professionnelles en lecture seule
            </p>
          </div>
          <Avatar
            photoUrl={null}
            initials={initials}
            name={fullName}
            size={56}
            className="prof-avatar bg-[#1B4F8F] text-white"
            style={{ fontSize: 20 }}
          />
        </div>

        {/* Tableau clé/valeur : seule zone qui défile si l'écran est trop petit */}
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
          <p className="text-[14px] font-bold leading-[20px] text-[#16202b]">Informations en lecture seule</p>
          <p className="mt-0.5 text-[13px] leading-[18px] text-[#3b4a59]">
            Le statut professionnel et les responsabilités administratives seront affichés après
            confirmation par la plateforme universitaire centrale. Toute correction relève de
            l&apos;administration compétente.
          </p>
        </div>

        <p className="page-foot prof-note px-4 pb-2 pt-2 text-[11px] leading-relaxed text-[#8d9aa8]">
          Le rattachement affiché est indicatif : il provient des affectations pédagogiques de
          démonstration. L&apos;état du compte U-Connect ne représente pas le statut professionnel.
        </p>
      </section>
    </TeacherAppShell>
  );
}
