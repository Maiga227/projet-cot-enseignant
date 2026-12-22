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
      className="ui-select"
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