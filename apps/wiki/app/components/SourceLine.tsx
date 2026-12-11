/** Ligne de source sous un texte officiel : à qui appartient le texte et où le retrouver. */
const OWNER: Record<string, string> = {
  GW_BOOK: "Livre de règles Blood Bowl 2025, à jour de la FAQ de mai 2026 © Games Workshop",
  GW_FAQ: "FAQ Blood Bowl © Games Workshop",
  NAF: "Recommandation de la NAF",
  COMMUNITY: "Texte de la communauté",
};

export default function SourceLine({ kind, reference }: { kind: string; reference: string }) {
  const isUrl = /^https:\/\//.test(reference);
  return (
    <p className="text-sm text-bb-text-muted">
      {OWNER[kind] ?? OWNER.COMMUNITY}
      {reference && (
        <>
          {" — "}
          {isUrl ? (
            <a href={reference} target="_blank" rel="noopener noreferrer" className="underline">Voir la source</a>
          ) : (
            reference
          )}
        </>
      )}
    </p>
  );
}
