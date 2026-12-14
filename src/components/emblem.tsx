export function Emblem({
  size = 28,
  label = "ENSAM",
}: {
  size?: number;
  /** Texte du repli : fourni par la marque (premier mot de l'école). */
  label?: string;
}) {
  return (
    <svg viewBox="0 0 72 72" width={size} height={size} aria-hidden="true" className="shrink-0">
      <g fill="#ffffff">
        {Array.from({ length: 16 }).map((_, i) => (
          <rect
            key={i}
            x="34.6"
            y="1"
            width="2.8"
            height="7"
            rx="1"
            transform={`rotate(${i * 22.5} 36 36)`}
          />
        ))}
      </g>
      <circle cx="36" cy="36" r="26" fill="none" stroke="#ffffff" strokeOpacity="0.95" strokeWidth="2.5" />
      <circle cx="36" cy="36" r="21" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1" />
      <path d="M36 22 L48 46 H24 Z" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M30.5 40 H41.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      <text x="36" y="54.5" textAnchor="middle" fill="#ffffff" fontSize="5.2" fontWeight="700" letterSpacing="0.6">
        {label}
      </text>
    </svg>
  );
}
