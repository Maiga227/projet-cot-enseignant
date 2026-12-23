import { requireStudent } from "@/lib/session";
import { EmploiDuTempsView } from "@/components/emploi-du-temps/emploi-du-temps-view";
import { DoctorantAppShell } from "../doctorant-shell";

export const dynamic = "force-dynamic";

export default async function DoctorantSchedulePage() {
  const student = await requireStudent();
  return (
    <DoctorantAppShell student={student}>
      <EmploiDuTempsView
        variant="enseignant"
        apiBase="/api/v1/doctorant/emploi-du-temps"
        baseHref="/doctorant/emploi-du-temps"
        footerText="U-Connect · Espace doctorant"
      />
    </DoctorantAppShell>
  );
}
