export function formatDateHeure(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function formatRang(indexZeroBased: number): string {
  const n = indexZeroBased + 1;
  if (n === 1) return "1er";
  return `${n}e`;
}