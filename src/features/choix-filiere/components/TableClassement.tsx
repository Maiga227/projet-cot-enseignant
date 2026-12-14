import type { Filiere } from "../domain/types";
import { formatRang } from "../domain/format";
import { ChevronsOrdre } from "./ChevronsOrdre";

type Props = {
  filieres: Filiere[];
  bloque: boolean;
  flash: string[];
  onDeplacer: (index: number, sens: -1 | 1) => void;
};

/** Tableau natif pleine largeur, sans cadre : en-tête figé, lignes de 64 px. */
export function TableClassement({ filieres, bloque, flash, onDeplacer }: Props) {
  return (
    <table className="w-full table-fixed border-collapse border-y border-[#D6DDE6]">
      <colgroup>
        <col className="w-[15%]" />
        <col className="w-[57%]" />
        <col className="w-[28%]" />
      </colgroup>
      <thead>
        <tr>
          <th className="sticky top-0 z-10 h-10 bg-[#dbe6f2] px-1.5 text-center text-[13px] font-semibold text-[#1c3552]">
            Rang
          </th>
          <th className="entete-v sticky top-0 z-10 h-10 bg-[#dbe6f2] px-2 text-center text-[13px] font-semibold text-[#1c3552]">
            Filière
          </th>
          <th className="entete-v sticky top-0 z-10 h-10 bg-[#dbe6f2] px-1.5 text-center text-[13px] font-semibold text-[#1c3552]">
            Ordre
          </th>
        </tr>
      </thead>
      <tbody>
        {filieres.map((f, i) => (
          <tr
            key={f.id}
            data-filiere={f.id}
            className={`h-16 ${i % 2 === 0 ? "bg-white" : "bg-[#FAF8F3]"} ${flash.includes(f.id) ? "ligne-deplacee" : ""}`}
          >
            <td className="h-16 px-1.5 text-center text-[14px] font-bold text-[#10233f]">{formatRang(i)}</td>
            <td className="cellule-v h-16 px-2 text-left text-[14px] font-medium leading-tight text-[#10233f]">
              {f.nom}
            </td>
            <td className="cellule-v h-16 px-1 py-0 text-center">
              <div className="flex items-center justify-center">
                <ChevronsOrdre
                  nom={f.nom}
                  premier={i === 0}
                  dernier={i === filieres.length - 1}
                  bloque={bloque}
                  onDeplacer={(sens) => onDeplacer(i, sens)}
                />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
