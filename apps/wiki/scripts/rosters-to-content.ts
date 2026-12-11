/**
 * Préparation des fiches à partir des données de jeu déjà présentes dans le dépôt (carte 229, lot 5, étape 1) :
 * équipes, joueurs (positionnels), Star Players, compétences et traits, Coups de Pouce, règles spéciales.
 * Les fiches n'ont que leurs champs (caractéristiques, coûts…) : le texte officiel est ajouté ensuite, page par page,
 * depuis le livre. Les résumés des fichiers JSON ne sont pas du texte officiel : ils vont dans les notes.
 *
 * Source : apps/site/public/data/roster/*.json (lues comme données, sans importer de code du site). Ces données datent
 * d'avant le livre de 2025 : chaque fiche est vérifiée contre le livre à l'étape 2 (voir content/SUIVI.md).
 * Une fiche qui existe déjà n'est jamais réécrite.
 *
 * Lancement, depuis apps/wiki :
 *   node --experimental-strip-types --no-warnings --import ../../scripts/test-loader/alias-loader.mjs scripts/rosters-to-content.ts
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { formatContentFile, type ContentFile } from "@/lib/contentFile";
import { slugify, typeInfo } from "@/lib/entryTypes";

const ROSTER_DIR = path.resolve("../site/public/data/roster");
const CONTENT_DIR = path.resolve("content");
const SHARED_FILES = new Set(["all_star_players.json", "skills.json", "inducements.json", "special_rules.json"]);

type Player = { name: string; qty?: string; ma: string; st: string; ag: string; pa: string; av: string; skills?: string[]; primary?: string; secondary?: string; cost?: number; playsFor?: string[]; specialAbility?: string };
type Team = { name: string; roster: Player[]; specialRules?: string[]; rerollCost?: number; apothecary?: boolean; tier?: number };

/** Adresses déjà prises dans une autre rubrique : une règle spéciale qui porte le nom d'une équipe reçoit un suffixe. */
const usedSlugs = new Map<string, string>();
function uniqueSlug(slug: string, section: string): string {
  const owner = usedSlugs.get(slug);
  const result = owner && owner !== section ? `${slug}-${section}` : slug;
  usedSlugs.set(result, section);
  return result;
}

const read = <T,>(file: string): T => JSON.parse(readFileSync(path.join(ROSTER_DIR, file), "utf-8")) as T;
let written = 0;
let kept = 0;

function write(wantedSlug: string, file: Omit<ContentFile, "slug">) {
  const section = typeInfo(file.type).section;
  const slug = uniqueSlug(wantedSlug, section);
  const dir = path.join(CONTENT_DIR, section);
  mkdirSync(dir, { recursive: true });
  const target = path.join(dir, `${slug}.txt`);
  if (existsSync(target)) {
    kept++;
    return;
  }
  writeFileSync(target, formatContentFile(file));
  written++;
}

const base = { sortKey: null, parent: null, sourceKind: "GW_BOOK" as const, sourceRef: "", officialText: "", translation: "", body: "", tips: "", history: "" };
const stats = (p: Player) => ({ ma: p.ma, st: p.st, ag: p.ag, pa: p.pa, av: p.av });

// Équipes et leurs joueurs
for (const fileName of readdirSync(ROSTER_DIR).filter((f) => f.endsWith(".json") && !SHARED_FILES.has(f)).sort()) {
  const team = read<Team>(fileName);
  const teamSlug = slugify(team.name);
  write(teamSlug, {
    ...base,
    type: "TEAM",
    title: team.name,
    fields: { tier: team.tier !== undefined ? String(team.tier) : undefined, rerollCost: team.rerollCost, apothecary: team.apothecary, specialRules: team.specialRules },
  });
  team.roster.forEach((player, index) => {
    write(`${teamSlug}-${slugify(player.name)}`, {
      ...base,
      type: "POSITIONAL",
      title: player.name,
      sortKey: index + 1,
      parent: teamSlug,
      fields: { qty: player.qty, ...stats(player), cost: player.cost, skills: player.skills, primary: player.primary, secondary: player.secondary },
    });
  });
}

// Star Players
for (const player of read<Team>("all_star_players.json").roster) {
  write(slugify(player.name), {
    ...base,
    type: "STAR_PLAYER",
    title: player.name,
    fields: { ...stats(player), cost: player.cost, skills: player.skills, playsFor: player.playsFor, specialRule: player.specialAbility?.split(":")[0]?.trim() },
    body: player.specialAbility ? `Résumé de la règle spéciale (à remplacer par le texte du livre) : ${player.specialAbility}` : "",
  });
}

// Compétences et traits
for (const skill of read<{ name: string; category: string; type: string }[]>("skills.json")) {
  const isTrait = skill.type === "Trait";
  write(slugify(skill.name), { ...base, type: isTrait ? "TRAIT" : "SKILL", title: skill.name, fields: isTrait ? {} : { category: skill.category } });
}

// Coups de Pouce
for (const inducement of read<{ name: string; baseCost: number; description?: string }[]>("inducements.json")) {
  write(slugify(inducement.name), {
    ...base,
    type: "INDUCEMENT",
    title: inducement.name,
    fields: { cost: inducement.baseCost },
    body: inducement.description ? `Résumé (à remplacer par le texte du livre) : ${inducement.description}` : "",
  });
}

// Règles spéciales d'équipe
for (const rule of read<{ name: string; description?: string }[]>("special_rules.json")) {
  write(slugify(rule.name), {
    ...base,
    type: "SPECIAL_RULE",
    title: rule.name,
    fields: {},
    body: rule.description ? `Résumé (à remplacer par le texte du livre) : ${rule.description}` : "",
  });
}

console.log(`${written} fiches écrites, ${kept} déjà présentes (laissées telles quelles).`);
