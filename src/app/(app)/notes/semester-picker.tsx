"use client";

import { useRouter, useSearchParams } from "next/navigation";

export function SemesterPicker({ value, options }: { value: string; options: string[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <select
      value={value}
      onChange={(e) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("s", e.target.value);
        router.push(`/notes?${params.toString()}`);
      }}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-white px-3 py-1 text-[0.75rem] font-semibold text-[#26313d]"
      aria-label="Semestre"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}