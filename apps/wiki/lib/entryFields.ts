/**
 * Champs propres à chaque sorte de page (carte 229) : les caractéristiques d'un joueur, la catégorie d'une
 * compétence, le coût d'un Coup de Pouce… Ils sont rangés en JSON dans la version (`Revision.fields`) et vérifiés ici
 * avant tout enregistrement : un champ inconnu est retiré, une valeur du mauvais genre est refusée.
 * Ce fichier n'importe que entryTypes.ts, pour être testé seul (tests/unit/entryFields.test.mjs).
 */
import type { EntryTypeName } from "./entryTypes";

export type FieldKind = "text" | "number" | "list" | "flag";

export interface FieldSpec {
  key: string;
  label: string;
  kind: FieldKind;
  /** Aide sous le champ du formulaire */
  hint?: string;
  /** Case à cocher affichée seulement quand elle est cochée (« Compétence d'élite ») */
  onlyWhenTrue?: boolean;
}

const STATS: FieldSpec[] = [
  { key: "ma", label: "M", kind: "text", hint: "Mouvement, ex. 6" },
  { key: "st", label: "F", kind: "text", hint: "Force, ex. 3" },
  { key: "ag", label: "AG", kind: "text", hint: "Agilité, ex. 3+" },
  { key: "pa", label: "CP", kind: "text", hint: "Capacité de passe, ex. 4+ ou -" },
  { key: "av", label: "AR", kind: "text", hint: "Armure, ex. 9+" },
];

export const ENTRY_FIELDS: Record<EntryTypeName, FieldSpec[]> = {
  RULE: [],
  SKILL: [
    { key: "category", label: "Catégorie", kind: "text", hint: "Générale, Agilité, Force, Passe, Mutation, Scélérate…" },
    { key: "elite", label: "Compétence d'élite", kind: "flag", onlyWhenTrue: true },
  ],
  TRAIT: [],
  TEAM: [
    { key: "tier", label: "Palier", kind: "text" },
    { key: "rerollCost", label: "Coût d'une relance", kind: "number", hint: "En pièces d'or, ex. 60000" },
    { key: "apothecary", label: "Apothicaire autorisé", kind: "flag" },
    { key: "leagues", label: "Ligues", kind: "list", hint: "Une par ligne" },
    { key: "specialRules", label: "Règles spéciales", kind: "list", hint: "Une par ligne" },
  ],
  POSITIONAL: [
    { key: "qty", label: "Nombre", kind: "text", hint: "ex. 0-16" },
    ...STATS,
    { key: "cost", label: "Coût", kind: "number", hint: "En pièces d'or, ex. 50000" },
    { key: "skills", label: "Compétences et traits", kind: "list", hint: "Une par ligne" },
    { key: "primary", label: "Accès principal", kind: "text", hint: "Lettres des catégories, ex. GF" },
    { key: "secondary", label: "Accès secondaire", kind: "text" },
    { key: "keywords", label: "Mots-clés", kind: "list", hint: "Un par ligne" },
  ],
  STAR_PLAYER: [
    ...STATS,
    { key: "cost", label: "Coût", kind: "number" },
    { key: "skills", label: "Compétences et traits", kind: "list", hint: "Une par ligne" },
    { key: "playsFor", label: "Joue pour", kind: "list", hint: "Une équipe ou une règle spéciale par ligne" },
    { key: "specialRule", label: "Règle spéciale", kind: "text" },
  ],
  PRAYER: [{ key: "roll", label: "Résultat du dé", kind: "text", hint: "ex. 1 ou 1-2" }],
  INDUCEMENT: [
    { key: "cost", label: "Coût", kind: "number" },
    { key: "max", label: "Nombre maximum", kind: "text", hint: "ex. 0-2" },
  ],
  SPECIAL_RULE: [],
  WEATHER: [{ key: "roll", label: "Résultat des dés", kind: "text", hint: "ex. 2 ou 3-4" }],
  KICKOFF: [{ key: "roll", label: "Résultat des dés", kind: "text", hint: "ex. 2" }],
  CASUALTY: [{ key: "roll", label: "Résultat du dé", kind: "text" }],
  FAQ: [
    { key: "faqDate", label: "Date de la FAQ", kind: "text", hint: "ex. mai 2026" },
    { key: "clarifies", label: "Règles précisées", kind: "list", hint: "Adresse d'une page par ligne, ex. esquive" },
  ],
  NAF: [
    { key: "nafDate", label: "Date de la recommandation", kind: "text" },
    { key: "clarifies", label: "Règles précisées", kind: "list", hint: "Adresse d'une page par ligne, ex. esquive" },
  ],
};

export type FieldValue = string | number | boolean | string[];
export type EntryFieldValues = Record<string, FieldValue>;

const MAX_TEXT = 200;
const MAX_ITEMS = 40;

/**
 * Valeurs nettoyées pour un type de page, ou une erreur lisible. Les clés inconnues sont retirées ; une valeur vide
 * n'est pas gardée.
 */
export function cleanFields(type: EntryTypeName, raw: unknown): { ok: true; fields: EntryFieldValues } | { ok: false; error: string } {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const fields: EntryFieldValues = {};
  for (const spec of ENTRY_FIELDS[type]) {
    const value = source[spec.key];
    if (value === undefined || value === null || value === "") continue;
    switch (spec.kind) {
      case "text":
        if (typeof value !== "string" && typeof value !== "number") return { ok: false, error: `« ${spec.label} » doit être un texte.` };
        if (String(value).trim()) fields[spec.key] = String(value).trim().slice(0, MAX_TEXT);
        break;
      case "number": {
        const number = typeof value === "number" ? value : Number(String(value).replace(/\s/g, ""));
        if (!Number.isFinite(number) || number < 0) return { ok: false, error: `« ${spec.label} » doit être un nombre.` };
        fields[spec.key] = Math.round(number);
        break;
      }
      case "list": {
        const items = (Array.isArray(value) ? value : String(value).split("\n"))
          .map((item) => String(item).trim().slice(0, MAX_TEXT))
          .filter(Boolean);
        if (items.length > MAX_ITEMS) return { ok: false, error: `« ${spec.label} » : ${MAX_ITEMS} lignes au plus.` };
        if (items.length) fields[spec.key] = items;
        break;
      }
      case "flag":
        fields[spec.key] = value === true || value === "on" || value === "true";
        break;
    }
  }
  return { ok: true, fields };
}

/** Lit les champs d'un formulaire envoyé (noms `field.<clé>`). */
export function fieldsFromForm(type: EntryTypeName, form: FormData): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const spec of ENTRY_FIELDS[type]) {
    const value = form.get(`field.${spec.key}`);
    if (spec.kind === "flag") raw[spec.key] = value === "on";
    else if (typeof value === "string") raw[spec.key] = value;
  }
  return raw;
}

/** Valeur d'un champ en texte, pour l'afficher ou pour la comparer entre deux versions. */
export function formatFieldValue(spec: FieldSpec, value: FieldValue | undefined): string {
  if (value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (spec.kind === "flag") return value ? "Oui" : "Non";
  if (spec.kind === "number" && typeof value === "number") return `${value.toLocaleString("fr-FR")}${spec.key.toLowerCase().includes("cost") ? " po" : ""}`;
  return String(value);
}
