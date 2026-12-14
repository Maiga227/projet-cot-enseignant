import type { Filiere } from "../domain/types";
import { formatRang } from "../domain/format";

/** Lecture seule : Rang 18 % · Filière 82 %, aucun chevron. */
export function TableLecture({ filieres }: { filieres: Filiere[] }) {
  return (
    <table className="w-full table-fixed border-collapse border-y border-[#D6DDE6]">
      <colgroup>
        <col className="w-[18%]" />
        <col className="w-[82%]" />
      </colgroup>
      <thead>
        <tr>
          <th className="h-10 bg-[#dbe6f2] px-1.5 text-center text-[13px] font-semibold text-[#1c3552]">
            Rang
          </th>
          <th className="entete-v h-10 bg-[#dbe6f2] px-2 text-center text-[13px] font-semibold text-[#1c3552]">
            Filière
          </th>
        </tr>
      </thead>
      <tbody>
        {filieres.map((f, i) => (
          <tr key={f.id} className={`h-16 ${i % 2 === 0 ? "bg-white" : "bg-[#FAF8F3]"}`}>
            <td className="h-16 px-1.5 text-center text-[14px] font-bold text-[#10233f]">{formatRang(i)}</td>
            <td className="cellule-v h-16 px-2 text-left text-[14px] font-medium leading-tight text-[#10233f]">
              {f.nom}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
