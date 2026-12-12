/**
 * Champs propres à chaque sorte de page (carte 229) : les caractéristiques d'un joueur, la catégorie d'une
 * compétence, le coût d'un Coup de Pouce… Ils sont rangés en JSON dans la version (`Revision.fields`) et vérifiés ici
 * avant tout enregistrement : un champ inconnu est retiré, une valeur du mauvais genre est refusée.
 * Ce fichier n'importe que entryTypes.ts, pour être testé seul (tests/unit/entryFields.test.mjs).
 */
import type { EntryTypeName } from "./entryTypes";
import { isGwSourcePage, isWikiImageUrl } from "@bbfrance/wiki-preview/images";

export type FieldKind = "text" | "number" | "list" | "flag" | "image";

export interface FieldSpec {
  key: string;
  label: string;
  kind: FieldKind;
  /** Aide sous le champ du formulaire */
  hint?: string;
  /** Case à cocher affichée seulement quand elle est cochée (« Compétence d'élite ») */
  onlyWhenTrue?: boolean;
  /** Longueur maximale d'un texte ou d'une ligne de liste (200 sinon) */
  maxText?: number;
  /** Nombre maximal de lignes d'une liste (40 sinon) */
  maxItems?: number;
}

const STATS: FieldSpec[] = [
  { key: "ma", label: "M", kind: "text", hint: "Mouvement, ex. 6" },
  { key: "st", label: "F", kind: "text", hint: "Force, ex. 3" },
  { key: "ag", label: "AG", kind: "text", hint: "Agilité, ex. 3+" },
  { key: "pa", label: "CP", kind: "text", hint: "Capacité de passe, ex. 4+ ou -" },
  { key: "av", label: "AR", kind: "text", hint: "Armure, ex. 9+" },
];

const TYPE_FIELDS: Record<EntryTypeName, FieldSpec[]> = {
  RULE: [
    { key: "skillCategory", label: "Catégorie de compétences", kind: "text", hint: "Seulement pour la page d'une catégorie : Générale, Agilité, Force, Passe, Mutation ou Scélérate. La page liste alors ses compétences." },
  ],
  SKILL: [
    { key: "category", label: "Catégorie", kind: "text", hint: "Générale, Agilité, Force, Passe, Mutation, Scélérate…" },
    { key: "usage", label: "Type", kind: "text", hint: "Active ou Passive, comme dans le livre" },
    { key: "mandatory", label: "Obligatoire (*)", kind: "flag", onlyWhenTrue: true, hint: "Le joueur doit toujours l'utiliser s'il le peut" },
    { key: "elite", label: "Compétence d'élite", kind: "flag", onlyWhenTrue: true },
  ],
  TRAIT: [
    { key: "usage", label: "Type", kind: "text", hint: "Actif ou Passif, comme dans le livre" },
    { key: "mandatory", label: "Obligatoire (*)", kind: "flag", onlyWhenTrue: true, hint: "Le joueur doit toujours l'utiliser s'il le peut" },
  ],
  TEAM: [
    { key: "tier", label: "Catégorie", kind: "text", hint: "Catégorie d'équipe pour le Jeu Égal (1 à 4), d'après la liste de Games Workshop" },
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
    { key: "pairCost", label: "Coût de la paire", kind: "number", hint: "Seulement pour les Star Players recrutés à deux" },
    { key: "megaStar", label: "Méga-star (Jeu Égal)", kind: "flag", onlyWhenTrue: true, hint: "D'après la liste des Méga-stars de Games Workshop : 4 Points de Compétence en Jeu Égal" },
    { key: "keywords", label: "Mots-clés", kind: "list", hint: "Un par ligne" },
  ],
  PRAYER: [{ key: "roll", label: "Résultat du dé", kind: "text", hint: "ex. 1 ou 1-2" }],
  INDUCEMENT: [
    { key: "cost", label: "Coût", kind: "number" },
    { key: "max", label: "Nombre maximum", kind: "text", hint: "ex. 0-2" },
    { key: "access", label: "Accessible à", kind: "text", hint: "ex. Toute équipe" },
  ],
  SPECIAL_RULE: [],
  WEATHER: [{ key: "roll", label: "Résultat des dés", kind: "text", hint: "ex. 2 ou 3-4" }],
  KICKOFF: [{ key: "roll", label: "Résultat des dés", kind: "text", hint: "ex. 2" }],
  CASUALTY: [{ key: "roll", label: "Résultat du dé", kind: "text" }],
  FAQ: [
    { key: "faqKind", label: "Type", kind: "text", hint: "Errata ou Question-réponse" },
    { key: "faqStatus", label: "Statut", kind: "text", hint: "Nouveau, Modifié ou Déjà dans la FAQ précédente" },
    { key: "bookPages", label: "Pages du livre", kind: "text" },
    { key: "faqDate", label: "Date de la FAQ", kind: "text", hint: "ex. mai 2026" },
    { key: "clarifies", label: "Règles précisées", kind: "list", hint: "Adresse d'une page par ligne, ex. esquive" },
  ],
  NAF: [
    { key: "nafKind", label: "Type", kind: "text", hint: "FAQ, Errata, Décision NAF ou Changement depuis BB2020" },
    { key: "nafSection", label: "Section", kind: "text", hint: "Règles générales, Compétences, Star Players ou Sevens" },
    { key: "bookPages", label: "Pages du livre", kind: "text" },
    { key: "nafDate", label: "Date de la recommandation", kind: "text" },
    { key: "clarifies", label: "Règles précisées", kind: "list", hint: "Adresse d'une page par ligne, ex. esquive" },
  ],
  LORE: [],
  KEYWORD: [{ key: "keywordKind", label: "Sorte", kind: "text", hint: "Poste (Blitzeur, Gros Bras…) ou Peuple (Humain, Elfe…)" }],
  SECTION: [
    { key: "group", label: "Groupe sur l'accueil", kind: "text", hint: "ex. Le jeu, Équipes et joueurs, Sources et univers. Un nouveau nom crée un nouveau groupe." },
    { key: "homeOrder", label: "Place sur l'accueil", kind: "number", hint: "Les rubriques s'affichent de la plus petite à la plus grande, ex. 10, 20, 30" },
    { key: "homeHidden", label: "Masquer de l'accueil", kind: "flag", onlyWhenTrue: true, hint: "La rubrique reste dans le menu et le panneau" },
    { key: "subgroups", label: "Sous-groupes", kind: "list", maxText: 3000, maxItems: 30, hint: "Une ligne par sous-groupe : « Titre : page, page, page » (titres ou adresses des pages). Les pages non rangées vont dans « Autres pages »." },
  ],
};

/**
 * Image de la fiche, commune à toutes les pages : affichée en tête de la fiche de résumé et dans l'aperçu au survol
 * d'un lien. Le wiki n'héberge aucune image : une adresse ImgBB (envoyée depuis le formulaire) ou une image laissée sur
 * un site de Games Workshop (lien direct, avec sa page source pour le crédit).
 */
export const PICTURE_FIELDS: FieldSpec[] = [
  { key: "image", label: "Image", kind: "image", hint: "Envoie une image : elle est hébergée par ImgBB, pas par le wiki" },
  { key: "imageCaption", label: "Légende de l'image", kind: "text", hint: "Courte, ex. « Griff Oberwald en 2499 »" },
  { key: "imageSource", label: "Page source de l'image", kind: "text", hint: "Pour une image de Games Workshop : l'adresse de la page où elle se trouve (boutique, Warhammer Community)" },
];
export const PICTURE_KEYS = new Set(PICTURE_FIELDS.map((spec) => spec.key));

/**
 * Champs de rangement, communs à toutes les pages (carte 232) : un renvoi vers une autre page (ou l'un de ses
 * paragraphes), et les rubriques où la page se range en plus de celle de sa sorte. Ils ne s'affichent pas dans la
 * fiche de résumé : la page les montre à part.
 */
export const META_FIELDS: FieldSpec[] = [
  { key: "redirect", label: "Renvoie vers", kind: "text", maxText: 142, hint: "Adresse d'une page, avec un repère si besoin, ex. rubrique-blessures#t-mort. Ouvrir la page mène alors là ; laisse vide pour une page normale." },
  { key: "rubriques", label: "Rubriques", kind: "list", maxItems: 12, hint: "Une rubrique par ligne (son nom ou son adresse) : la page y apparaît, en plus de la rubrique de sa sorte." },
];
export const META_KEYS = new Set(META_FIELDS.map((spec) => spec.key));

/** Renvoi écrit dans le champ « Renvoie vers » : « page » ou « page#repère ». */
const REDIRECT_PATTERN = /^([a-z0-9]+(?:-[a-z0-9]+)*)(?:#([a-z0-9]+(?:-[a-z0-9]+)*))?$/;

/** Page et repère visés par une page-renvoi, ou null si la page n'en est pas une. */
export function parseRedirect(value: unknown): { slug: string; anchor: string | null } | null {
  if (typeof value !== "string") return null;
  const match = REDIRECT_PATTERN.exec(value.trim());
  if (!match || match[1].length > 80 || (match[2]?.length ?? 0) > 60) return null;
  return { slug: match[1], anchor: match[2] ?? null };
}

export const ENTRY_FIELDS = Object.fromEntries(
  (Object.entries(TYPE_FIELDS) as [EntryTypeName, FieldSpec[]][]).map(([type, specs]) => [type, [...specs, ...PICTURE_FIELDS, ...META_FIELDS]])
) as Record<EntryTypeName, FieldSpec[]>;

/** Adresse d'image acceptée : ImgBB ou un site de Games Workshop (règle commune, @bbfrance/wiki-preview/images). */
export const isAllowedImageUrl = isWikiImageUrl;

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
        if (spec.key === "redirect") {
          // On accepte aussi une adresse collée depuis le navigateur : /blessures/mort ou …/fiche/mort#t-mort
          const pasted = String(value).trim().replace(/^.*\/(?=[a-z0-9-]+(?:#[a-z0-9-]+)?$)/, "");
          if (!pasted) break;
          if (!parseRedirect(pasted)) return { ok: false, error: `« ${spec.label} » : l'adresse d'une page, avec un repère si besoin (ex. rubrique-blessures#t-mort).` };
          fields[spec.key] = pasted;
          break;
        }
        if (spec.key === "imageSource") {
          if (!isGwSourcePage(String(value).trim())) return { ok: false, error: `« ${spec.label} » : l'adresse d'une page d'un site de Games Workshop.` };
          fields[spec.key] = String(value).trim();
          break;
        }
        if (String(value).trim()) fields[spec.key] = String(value).trim().slice(0, spec.maxText ?? MAX_TEXT);
        break;
      case "number": {
        const number = typeof value === "number" ? value : Number(String(value).replace(/\s/g, ""));
        if (!Number.isFinite(number) || number < 0) return { ok: false, error: `« ${spec.label} » doit être un nombre.` };
        fields[spec.key] = Math.round(number);
        break;
      }
      case "list": {
        const items = (Array.isArray(value) ? value : String(value).split("\n"))
          .map((item) => String(item).trim().slice(0, spec.maxText ?? MAX_TEXT))
          .filter(Boolean);
        const maxItems = spec.maxItems ?? MAX_ITEMS;
        if (items.length > maxItems) return { ok: false, error: `« ${spec.label} » : ${maxItems} lignes au plus.` };
        if (items.length) fields[spec.key] = items;
        break;
      }
      case "flag":
        fields[spec.key] = value === true || value === "on" || value === "true";
        break;
      case "image": {
        const url = String(value).trim();
        if (!url) break;
        if (!isWikiImageUrl(url)) return { ok: false, error: `« ${spec.label} » : envoie l'image avec le bouton, ou colle l'adresse d'une image d'un site de Games Workshop. Le wiki n'héberge aucune image.` };
        fields[spec.key] = url;
        break;
      }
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
