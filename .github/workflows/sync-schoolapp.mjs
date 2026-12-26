import fs from "node:fs";
import path from "node:path";

const base = "https://raw.githubusercontent.com/abdomaigaa-ops/schoolapp/main/";
const fichiers = [
  "docs/INTEGRATION-CENTRALE.md",
  "src/components/espace-pied.tsx",
  "src/lib/adapter-http.ts",
  "src/lib/central/config.ts",
  "src/lib/central/http.ts",
  "src/lib/central/configuration.ts",
  "tests/integration-centrale.test.ts",
  ".env.example",
  "src/lib/adapter.ts",
  "src/lib/brand.ts",
  "src/features/doctorant/server/central-client.ts",
  "src/app/(app)/emploi-du-temps/[slotId]/page.tsx",
  "src/app/(app)/emploi-du-temps/page.tsx",
  "src/app/(app)/support-de-cours/[courseId]/page.tsx",
  "src/app/doctorant/emploi-du-temps/[id]/appel/appel-view.tsx",
  "src/app/doctorant/emploi-du-temps/[id]/page.tsx",
  "src/app/doctorant/emploi-du-temps/[id]/signalement/signalement-form.tsx",
  "src/app/doctorant/emploi-du-temps/page.tsx",
  "src/app/doctorant/notes/doctorant-note-sheet.tsx",
  "src/app/doctorant/notes/doctorant-notes.tsx",
  "src/app/doctorant/support-de-cours/[courseId]/page.tsx",
  "src/app/doctorant/ui.tsx",
  "src/app/enseignant/emploi-du-temps/[slotId]/appel/appel-view.tsx",
  "src/app/enseignant/emploi-du-temps/[slotId]/page.tsx",
  "src/app/enseignant/emploi-du-temps/[slotId]/signalement/page.tsx",
  "src/app/enseignant/emploi-du-temps/page.tsx",
  "src/app/enseignant/enseignements/teacher-tables.tsx",
  "src/app/enseignant/page.tsx",
  "src/app/enseignant/support-de-cours/page.tsx",
  "src/app/enseignant/surveillances/[id]/appel/page.tsx",
  "src/app/enseignant/surveillances/[id]/incident/page.tsx",
  "src/app/enseignant/surveillances/[id]/page.tsx",
  "src/app/enseignant/surveillances/page.tsx",
  "src/features/encadrement/components/documents-view.tsx",
  "src/features/encadrement/components/ui.tsx",
  "src/features/support-cours/components/course-view.tsx",
];

let modifies = 0;
for (const fichier of fichiers) {
  const url = base + fichier.split("/").map(encodeURIComponent).join("/");
  const reponse = await fetch(url);
  if (!reponse.ok) throw new Error(`ECHEC ${fichier}: ${reponse.status}`);
  const contenu = Buffer.from(await reponse.arrayBuffer());
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  const avant = fs.existsSync(fichier) ? fs.readFileSync(fichier) : null;
  if (!avant || !avant.equals(contenu)) {
    fs.writeFileSync(fichier, contenu);
    modifies++;
    console.log("maj", fichier);
  }
}
console.log("fichiers mis a jour :", modifies);
