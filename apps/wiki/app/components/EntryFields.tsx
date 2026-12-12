/**
 * Champs d'une page (caractéristiques, coût, compétences…). Les caractéristiques d'un joueur forment une ligne de
 * tableau, comme sur une feuille d'équipe ; les autres champs une liste « nom : valeur ».
 */
import Link from "next/link";
import { ENTRY_FIELDS, META_KEYS, PICTURE_KEYS, formatFieldValue, type EntryFieldValues } from "@/lib/entryFields";
import { entryPath, skillCategoryPage, type EntryTypeName } from "@/lib/entryTypes";
import AccessLetters from "./AccessLetters";

const STAT_KEYS = ["ma", "st", "ag", "pa", "av"];

/**
 * `links` : adresse des pages existantes, par adresse tirée du nom (« Esquive » → « esquive ») ; un élément de liste
 * qui a sa page devient un lien.
 */
export default function EntryFields({ type, fields, links, compact = false }: { type: EntryTypeName; fields: EntryFieldValues; links?: Map<string, string>; compact?: boolean }) {
  const specs = ENTRY_FIELDS[type].filter((spec) => !PICTURE_KEYS.has(spec.key) && !META_KEYS.has(spec.key) && fields[spec.key] !== undefined && !(spec.onlyWhenTrue && fields[spec.key] !== true));
  if (specs.length === 0) return null;
  const stats = specs.filter((spec) => STAT_KEYS.includes(spec.key));
  const others = specs.filter((spec) => !STAT_KEYS.includes(spec.key));
  return (
    <div className="flex flex-col gap-4">
      {stats.length > 0 && (
        <table className="w-full max-w-sm table-fixed border-collapse text-center tabular-nums">
          <thead>
            <tr>
              {stats.map((spec) => (
                <th key={spec.key} scope="col" className="border-b border-bb-border pb-1 font-bb-heading text-sm text-bb-text-muted">{spec.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {stats.map((spec) => (
                <td key={spec.key} className={compact ? "pt-1 font-bb-display text-xl text-bb-text" : "pt-2 font-bb-display text-2xl text-bb-text"}>{formatFieldValue(spec, fields[spec.key])}</td>
              ))}
            </tr>
          </tbody>
        </table>
      )}
      {others.length > 0 && (
        <dl className={compact ? "grid grid-cols-[minmax(0,7.5rem)_1fr] gap-x-3 gap-y-1.5" : "grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]"}>
          {others.map((spec) => (
            <div key={spec.key} className="contents">
              <dt className="font-bb-heading text-xs text-bb-text-muted">{spec.label}</dt>
              <dd className="text-bb-text">
                {(spec.key === "primary" || spec.key === "secondary") && typeof fields[spec.key] === "string" ? (
                  <AccessLetters value={fields[spec.key] as string} />
                ) : type === "SKILL" && spec.key === "category" && typeof fields.category === "string" && skillCategoryPage(fields.category) ? (
                  <Link href={entryPath("RULE", skillCategoryPage(fields.category)!.slug)} data-wiki-slug={skillCategoryPage(fields.category)!.slug} data-wiki-preview="tap" className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{fields.category}</Link>
                ) : Array.isArray(fields[spec.key]) && links
                  ? (fields[spec.key] as string[]).map((item, index) => {
                      const href = links.get(item);
                      return (
                        <span key={item}>
                          {index > 0 && ", "}
                          {href ? <Link href={href} data-wiki-slug={href.split("/").pop()} data-wiki-preview="tap" className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{item}</Link> : item}
                        </span>
                      );
                    })
                  : formatFieldValue(spec, fields[spec.key])
                }
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
