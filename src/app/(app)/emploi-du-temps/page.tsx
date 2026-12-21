import { requireStudent } from "@/lib/session";
import { EmploiDuTempsView } from "@/components/emploi-du-temps/emploi-du-temps-view";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  await requireStudent();

  return (
    <EmploiDuTempsView
      variant="etudiant"
      apiBase="/api/v1/etudiant/emploi-du-temps"
      baseHref="/emploi-du-temps"
      loginHref="/connexion"
      footerText="U-Connect · Espace étudiant"
    />
  );
}
