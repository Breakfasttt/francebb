/**
 * Format des fiches préparées dans le dépôt (apps/wiki/content/<rubrique>/<slug>.txt, carte 229), avant leur import
 * en base par scripts/import-content.ts. Une fiche se relit facilement dans un `git diff` :
 *
 *   ---
 *   type: SKILL
 *   title: Esquive
 *   sortKey: 12
 *   parent: orques            (facultatif : adresse de la page parente)
 *   sourceKind: GW_BOOK
 *   sourceRef: page 78
 *   fields: {"category":"Agilité"}
 *   ---
 *   Texte officiel, mot pour mot, en BBCode…
 *   === traduction ===
 *   Traduction non officielle (facultative)…
 *   === notes ===
 *   Notes et exemples (facultatifs)…
 *   === conseils ===
 *   Conseils de jeu (facultatifs)…
 *   === historique ===
 *   Historique des règles (facultatif)…
 *
 * Ce fichier n'importe que entryTypes.ts, pour être testé seul (tests/unit/contentFile.test.mjs).
 */
import { ENTRY_TYPES, SECTION_INFO, SLUG_PATTERN, type EntryTypeName } from "./entryTypes";

export interface ContentFile {
  slug: string;
  type: EntryTypeName;
  title: string;
  sortKey: number | null;
  parent: string | null;
  sourceKind: "GW_BOOK" | "GW_FAQ" | "NAF" | "COMMUNITY";
  sourceRef: string;
  fields: Record<string, unknown>;
  officialText: string;
  translation: string;
  body: string;
  tips: string;
  history: string;
}

const SOURCE_KINDS = ["GW_BOOK", "GW_FAQ", "NAF", "COMMUNITY"];

export function parseContentFile(slug: string, raw: string): { ok: true; file: ContentFile } | { ok: false; error: string } {
  const text = raw.replace(/\r\n/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!match) return { ok: false, error: "en-tête --- manquant" };
  if (!SLUG_PATTERN.test(slug)) return { ok: false, error: `adresse invalide « ${slug} »` };
  const header = new Map<string, string>();
  for (const line of match[1].split("\n")) {
    const index = line.indexOf(":");
    if (index > 0) header.set(line.slice(0, index).trim(), line.slice(index + 1).trim());
  }
  const type = header.get("type") as EntryTypeName;
  if (![...ENTRY_TYPES, SECTION_INFO].some((info) => info.type === type)) return { ok: false, error: `type inconnu « ${header.get("type")} »` };
  const title = header.get("title") ?? "";
  if (!title) return { ok: false, error: "titre manquant" };
  const sourceKind = (header.get("sourceKind") || "GW_BOOK") as ContentFile["sourceKind"];
  if (!SOURCE_KINDS.includes(sourceKind)) return { ok: false, error: `source inconnue « ${sourceKind} »` };
  let fields: Record<string, unknown> = {};
  if (header.get("fields")) {
    try {
      fields = JSON.parse(header.get("fields")!);
    } catch {
      return { ok: false, error: "champ fields : JSON invalide" };
    }
  }
  const sortKey = header.get("sortKey") ? Number(header.get("sortKey")) : null;
  const [officialPart, ...rest] = match[2].split(/^=== (traduction|notes|conseils|historique) ===$/m);
  const sections: Record<string, string> = {};
  for (let i = 0; i < rest.length; i += 2) sections[rest[i]] = (rest[i + 1] ?? "").trim();
  return {
    ok: true,
    file: {
      slug,
      type,
      title,
      sortKey: Number.isFinite(sortKey) ? sortKey : null,
      parent: header.get("parent") || null,
      sourceKind,
      sourceRef: header.get("sourceRef") ?? "",
      fields,
      officialText: officialPart.trim(),
      translation: sections.traduction ?? "",
      body: sections.notes ?? "",
      tips: sections.conseils ?? "",
      history: sections.historique ?? "",
    },
  };
}

/** Écrit une fiche dans le format ci-dessus (script de préparation depuis les rosters). */
export function formatContentFile(file: Omit<ContentFile, "slug">): string {
  const lines = ["---", `type: ${file.type}`, `title: ${file.title}`];
  if (file.sortKey !== null) lines.push(`sortKey: ${file.sortKey}`);
  if (file.parent) lines.push(`parent: ${file.parent}`);
  lines.push(`sourceKind: ${file.sourceKind}`, `sourceRef: ${file.sourceRef}`);
  if (Object.keys(file.fields).length) lines.push(`fields: ${JSON.stringify(file.fields)}`);
  lines.push("---", file.officialText);
  if (file.translation) lines.push("=== traduction ===", file.translation);
  if (file.body) lines.push("=== notes ===", file.body);
  if (file.tips) lines.push("=== conseils ===", file.tips);
  if (file.history) lines.push("=== historique ===", file.history);
  return `${lines.join("\n").trimEnd()}\n`;
}
