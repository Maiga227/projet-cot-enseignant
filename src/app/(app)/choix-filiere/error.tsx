"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="px-4 pt-6">
      <p className="text-[#a11d1d]">
        Impossible d'afficher le choix de filière. Le service est momentanément indisponible.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-3 rounded-md bg-[#174882] px-4 py-2 text-white"
      >
        Réessayer
      </button>
    </div>
  );
}