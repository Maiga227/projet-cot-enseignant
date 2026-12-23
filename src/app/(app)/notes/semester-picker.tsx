"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { UiSelect } from "@/components/ui-select";

export function SemesterPicker({ value, options }: { value: string; options: string[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <UiSelect
      variant="pill"
      value={value}
      onChange={(next) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("s", next);
        router.push(`/notes?${params.toString()}`);
      }}
      ariaLabel="Semestre"
      options={options.map((o) => ({ value: o, label: o }))}
    />
  );
}