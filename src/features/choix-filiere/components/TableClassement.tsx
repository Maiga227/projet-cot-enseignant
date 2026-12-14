import type { Filiere } from "../domain/types";
import { ChevronsOrdre } from "./ChevronsOrdre";

type Props = {
  filieres: Filiere[];
  bloque: boolean;
  onDeplacer: (index: number, sens: -1 | 1) => void;
};

export function TableClassement({ filieres, bloque, onDeplacer }: Props) {
  return (
    <table className="w-full border-collapse text-[0.9375rem]">
      <thead>
        <tr className="border-b border-[#cfd8e3] text-[#10233f]">
          <th className="px-3 py-2 text-left font-semibold">Rang</th>
          <th className="px-3 py-2 text-left font-semibold">Filière</th>
          <th className="px-3 py-2 text-center font-semibold">Ordre</th>
        </tr>
      </thead>
      <tbody>
        {filieres.map((f, i) => (
          <tr key={f.id} data-filiere={f.id} className="border-b border-[#cfd8e3]">
            <td className="px-3 py-3 font-bold text-[#10233f]">{i + 1}</td>
            <td className="px-3 py-3 text-[#10233f]">{f.nom}</td>
            <td className="px-3 py-3">
              <div className="flex justify-center">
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