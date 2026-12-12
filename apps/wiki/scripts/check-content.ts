/**
 * Vérification des fiches de apps/wiki/content sans base de données (carte 229) : format, champs, doublons
 * d'adresse, liens [wiki=…] et pages parentes qui pointent vers une fiche existante, renvois (carte 232) vers une page
 * et un repère qui existent. À lancer après chaque lot de saisie.
 *
 *   node --experimental-strip-types --no-warnings --import ../../scripts/test-loader/alias-loader.mjs scripts/check-content.ts
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parseContentFile } from "@/lib/contentFile";
import { cleanFields, parseRedirect } from "@/lib/entryFields";
import { extractHeadings, extractWikiSlugs } from "@/lib/wikiText";
const dir = path.resolve("content");
const files: import("@/lib/contentFile").ContentFile[] = [];
let errors = 0;
for (const section of readdirSync(dir)) {
  const d = path.join(dir, section);
  if (!statSync(d).isDirectory()) continue;
  for (const name of readdirSync(d).filter((f) => f.endsWith(".txt"))) {
    const r = parseContentFile(name.slice(0, -4), readFileSync(path.join(d, name), "utf-8"));
    if (!r.ok) { console.log(`FORMAT ${section}/${name}: ${r.error}`); errors++; continue; }
    const f = cleanFields(r.file.type, r.file.fields);
    if (!f.ok) { console.log(`CHAMPS ${section}/${name}: ${f.error}`); errors++; }
    files.push(r.file);
  }
}
const slugs = new Set(files.map((f) => f.slug));
const counts = new Map<string, number>();
for (const f of files) counts.set(f.slug, (counts.get(f.slug) ?? 0) + 1);
for (const [s, n] of counts) if (n > 1) { console.log(`DOUBLON ${s}`); errors++; }
for (const f of files) {
  for (const link of extractWikiSlugs([f.officialText, f.translation, f.body, f.tips, f.history].join("\n"))) {
    if (!slugs.has(link)) { console.log(`LIEN ${f.slug} -> ${link}`); errors++; }
  }
  if (f.parent && !slugs.has(f.parent)) { console.log(`PARENT ${f.slug} -> ${f.parent}`); errors++; }
  const redirect = f.fields.redirect === undefined ? null : parseRedirect(f.fields.redirect);
  if (f.fields.redirect !== undefined) {
    const target = redirect && files.find((other) => other.slug === redirect.slug);
    if (!target) { console.log(`RENVOI ${f.slug} -> ${String(f.fields.redirect)} : page introuvable`); errors++; }
    else if (redirect.anchor && !extractHeadings(target.translation || target.officialText).some((heading) => heading.id === redirect.anchor)) { console.log(`RENVOI ${f.slug} -> ${String(f.fields.redirect)} : repère introuvable`); errors++; }
  }
}
const withText = files.filter((f) => f.officialText).length;
console.log(`${files.length} fiches, ${withText} avec texte officiel, ${errors} problème(s)`);
