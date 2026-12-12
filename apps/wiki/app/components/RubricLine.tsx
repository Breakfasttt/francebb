/**
 * Ligne « Rubriques : … » en bas d'une page (carte 232), comme les catégories d'un wiki : les rubriques où la page est
 * rangée, d'office (sa sorte) ou par son champ « Rubriques ».
 */
import Link from "next/link";
import { viewPath } from "@/lib/entryTypes";
import type { Rubric } from "@/lib/sections";

export default function RubricLine({ rubrics }: { rubrics: Rubric[] }) {
  if (rubrics.length === 0) return null;
  return (
    <p className="border-t border-bb-border pt-3 text-sm text-pretty text-bb-text-muted">
      {rubrics.length > 1 ? "Rubriques" : "Rubrique"} :{" "}
      {rubrics.map((rubric, index) => (
        <span key={rubric.slug}>
          {index > 0 && " · "}
          <Link href={viewPath("SECTION", rubric.slug)} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{rubric.title}</Link>
        </span>
      ))}
    </p>
  );
}
