/**
 * Comparaison de deux versions d'une page, partie par partie (titre, fiche, texte officiel, traduction, notes) :
 * lignes retirées sur fond discret barrées, lignes ajoutées marquées d'un trait. Une partie sans changement est omise.
 */
import { lineDiff, hasChanges } from "@/lib/lineDiff";
import { ENTRY_FIELDS, formatFieldValue, type EntryFieldValues } from "@/lib/entryFields";
import type { EntryTypeName } from "@/lib/entryTypes";

export type DiffableRevision = {
  title: string;
  officialText: string;
  sourceRef: string;
  translation: string;
  body: string;
  tips: string;
  history: string;
  fields: unknown;
};

function fieldsText(type: EntryTypeName, fields: unknown): string {
  const values = (fields ?? {}) as EntryFieldValues;
  return ENTRY_FIELDS[type]
    .filter((spec) => values[spec.key] !== undefined)
    .map((spec) => `${spec.label} : ${formatFieldValue(spec, values[spec.key])}`)
    .join("\n");
}

export default function RevisionDiff({ type, before, after }: { type: EntryTypeName; before: DiffableRevision | null; after: DiffableRevision }) {
  const parts = [
    { label: "Titre", a: before?.title ?? "", b: after.title },
    { label: "Fiche", a: before ? fieldsText(type, before.fields) : "", b: fieldsText(type, after.fields) },
    { label: "Texte officiel", a: before?.officialText ?? "", b: after.officialText },
    { label: "Source", a: before?.sourceRef ?? "", b: after.sourceRef },
    { label: "Traduction", a: before?.translation ?? "", b: after.translation },
    { label: "Notes et exemples", a: before?.body ?? "", b: after.body },
    { label: "Conseils de jeu", a: before?.tips ?? "", b: after.tips },
    { label: "Historique des règles", a: before?.history ?? "", b: after.history },
  ]
    .map((part) => ({ ...part, lines: lineDiff(part.a, part.b) }))
    .filter((part) => hasChanges(part.lines));

  if (parts.length === 0) return <p className="text-bb-text-muted">Aucun changement.</p>;
  return (
    <div className="flex flex-col gap-5">
      {parts.map((part) => (
        <section key={part.label} aria-label={part.label} className="flex flex-col gap-1">
          <h3 className="font-bb-heading text-sm text-bb-text-muted">{part.label}</h3>
          <div className="overflow-x-auto rounded-bb-md border border-bb-border bg-bb-surface font-mono text-sm">
            {part.lines.map((line, index) => (
              <p
                key={index}
                className={
                  line.kind === "added"
                    ? "border-l-[3px] border-bb-unread bg-bb-surface-2 px-3 py-0.5 whitespace-pre-wrap text-bb-text"
                    : line.kind === "removed"
                      ? "border-l-[3px] border-bb-accent-text px-3 py-0.5 whitespace-pre-wrap text-bb-text-muted line-through"
                      : "border-l-[3px] border-transparent px-3 py-0.5 whitespace-pre-wrap text-bb-text-muted"
                }
              >
                <span className="sr-only">{line.kind === "added" ? "Ajouté : " : line.kind === "removed" ? "Retiré : " : ""}</span>
                {line.text || " "}
              </p>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
