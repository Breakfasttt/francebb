"use client";
/**
 * Formulaire d'une proposition (modification d'une page ou nouvelle page) : titre, champs du type de page, texte
 * officiel recopié mot pour mot avec sa source, traduction non officielle, notes des membres, résumé.
 * Les textes s'écrivent avec l'éditeur BBCode partagé (@bbfrance/bbcode). Les photos partent chez ImgBB par l'action
 * serveur du wiki (le wiki n'héberge aucune image) ; pas de recherche de sujet du forum ni de mention.
 * Chaque bloc porte un repère (#champ-…) : le lien « Modifier » d'une section de la page y mène directement.
 */
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BBCodeEditor, type BBCodeEditorServices } from "@bbfrance/bbcode/react";
import { IMAGE_UPLOAD_MAX_BYTES, sendImageFile } from "@bbfrance/image-upload";
import { uploadWikiImage } from "@/app/imageUploadActions";
import ImageFieldInput from "./ImageFieldInput";
import { Button, Field, Input, Select, Textarea, toast } from "@bbfrance/ui";
import { ENTRY_FIELDS, formatFieldValue, type EntryFieldValues } from "@/lib/entryFields";
import { ENTRY_TYPES, SECTION_INFO, type EntryTypeName } from "@/lib/entryTypes";
import type { ActionResult } from "@/lib/actionResult";

export interface RevisionDefaults {
  title: string;
  officialText: string;
  sourceKind: string;
  sourceRef: string;
  translation: string;
  body: string;
  tips: string;
  history: string;
  fields: EntryFieldValues;
}

const EDITOR_SERVICES: BBCodeEditorServices = {
  uploadImage: (file) => sendImageFile(file, uploadWikiImage),
  imageMaxBytes: IMAGE_UPLOAD_MAX_BYTES,
};

const SOURCES = [
  { value: "GW_BOOK", label: "Livre de règles (Games Workshop)" },
  { value: "GW_FAQ", label: "FAQ de Games Workshop" },
  { value: "NAF", label: "NAF" },
  { value: "COMMUNITY", label: "Texte de la communauté" },
];

interface Props {
  /** Rubrique de la page ; pour une nouvelle page sans rubrique imposée, le membre la choisit */
  type: EntryTypeName | null;
  defaults: RevisionDefaults;
  submitLabel: string;
  cancelHref: string;
  /** Nouvelle page : la rubrique part avec le formulaire */
  isNew?: boolean;
  /** Version de départ : si la page change pendant la saisie, la publication est refusée au lieu de l'écraser */
  baseRevisionId?: string | null;
  submit: (form: FormData) => Promise<ActionResult<{ path: string }>>;
}

export default function RevisionForm({ type: initialType, defaults, submitLabel, cancelHref, submit, isNew = false, baseRevisionId = null }: Props) {
  const router = useRouter();
  const [type, setType] = useState<EntryTypeName>(initialType ?? "RULE");
  const [pending, startTransition] = useTransition();
  // Page d'une rubrique (cartes 230 et 232) : une page comme les autres, avec en plus ses réglages (accueil, sous-groupes)
  const isSection = type === "SECTION";

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (isNew) form.set("type", type);
    startTransition(async () => {
      const result = await submit(form);
      if (!result.success) {
        toast.error(result.error, { duration: 7000 });
        return;
      }
      toast.success("Modification publiée.");
      router.push(result.data?.path ?? cancelHref);
      router.refresh();
    });
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-3xl flex-col gap-6">
      {baseRevisionId && <input type="hidden" name="baseRevisionId" value={baseRevisionId} />}
      {initialType === null && (
        <Field label="Rubrique" htmlFor="rev-type">
          <Select id="rev-type" value={type} onChange={(e) => setType(e.target.value as EntryTypeName)}>
            {ENTRY_TYPES.map((info) => (
              <option key={info.type} value={info.type}>{info.label}</option>
            ))}
            <option value={SECTION_INFO.type}>Nouvelle rubrique</option>
          </Select>
        </Field>
      )}
      <Field label={isSection ? "Nom de la rubrique" : "Titre"} htmlFor="rev-title">
        <Input id="rev-title" name="title" required maxLength={120} defaultValue={defaults.title} />
      </Field>

      {ENTRY_FIELDS[type].length > 0 && (
        <fieldset id="champ-fields" className="grid scroll-mt-20 gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-bb-heading text-bb-text">{isSection ? "Rubrique" : "Fiche"}</legend>
          {ENTRY_FIELDS[type].map((spec) => {
            const id = `field-${spec.key}`;
            const value = defaults.fields[spec.key];
            if (spec.kind === "flag") {
              return (
                <label key={spec.key} className="flex min-h-11 items-center gap-3 text-bb-text">
                  <input type="checkbox" name={`field.${spec.key}`} defaultChecked={value === true} className="size-5" />
                  {spec.label}
                </label>
              );
            }
            return (
              <Field key={spec.key} label={spec.label} htmlFor={id} hint={spec.hint}>
                {spec.kind === "image" ? (
                  <ImageFieldInput id={id} name={`field.${spec.key}`} defaultValue={typeof value === "string" ? value : ""} />
                ) : spec.kind === "list" ? (
                  <Textarea id={id} name={`field.${spec.key}`} rows={spec.key === "subgroups" ? 8 : 3} defaultValue={Array.isArray(value) ? value.join("\n") : ""} />
                ) : (
                  <Input id={id} name={`field.${spec.key}`} inputMode={spec.kind === "number" ? "numeric" : undefined} defaultValue={value === undefined ? "" : spec.kind === "number" ? String(value) : formatFieldValue(spec, value)} />
                )}
              </Field>
            );
          })}
        </fieldset>
      )}

      <fieldset id="champ-officialText" className="flex scroll-mt-20 flex-col gap-4">
        <legend className="mb-2 font-bb-heading text-bb-text">Texte officiel</legend>
        <p className="text-sm text-bb-text-muted">Recopie le texte mot pour mot, sans le reformuler. Un mot illisible s&apos;écrit [?]. Ce qui vient de la FAQ s&apos;entoure de [faq]…[/faq] (commentaire de conception, en rose dans le livre) ou [errata]…[/errata] (règle corrigée, en italique).</p>
        <BBCodeEditor name="officialText" defaultValue={defaults.officialText} rows={10} ariaLabel="Texte officiel" services={EDITOR_SERVICES} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Source" htmlFor="rev-source">
            <Select id="rev-source" name="sourceKind" defaultValue={defaults.sourceKind}>
              {SOURCES.map((source) => (
                <option key={source.value} value={source.value}>{source.label}</option>
              ))}
            </Select>
          </Field>
          <Field label="Référence" htmlFor="rev-ref" hint="Page du livre (ex. page 64), date de la FAQ, adresse de la NAF">
            <Input id="rev-ref" name="sourceRef" maxLength={300} defaultValue={defaults.sourceRef} />
          </Field>
        </div>
        <details>
          <summary className="min-h-11 cursor-pointer content-center font-semibold text-bb-text">Traduction non officielle (texte en anglais)</summary>
          <BBCodeEditor name="translation" defaultValue={defaults.translation} rows={6} ariaLabel="Traduction non officielle" services={EDITOR_SERVICES} />
        </details>
      </fieldset>

      <fieldset id="champ-body" className="flex scroll-mt-20 flex-col gap-2">
        <legend className="mb-2 font-bb-heading text-bb-text">{isSection ? "Texte d'introduction" : "Notes et exemples"}</legend>
        <p className="text-sm text-bb-text-muted">
          {isSection
            ? "Affiché en tête de la rubrique, sous son texte officiel s'il y en a un et au-dessus de la liste : à quoi elle sert, par où commencer. Lien vers une page : [wiki=esquive]Esquive[/wiki]."
            : "Explications de la communauté, exemples de jeu, schémas. Lien vers une autre page : [wiki=esquive]Esquive[/wiki]."}
        </p>
        <BBCodeEditor name="body" defaultValue={defaults.body} rows={8} ariaLabel={isSection ? "Texte d'introduction" : "Notes et exemples"} services={EDITOR_SERVICES} />
      </fieldset>

      <fieldset id="champ-tips" className="flex scroll-mt-20 flex-col gap-2">
        <legend className="mb-2 font-bb-heading text-bb-text">Conseils de jeu</legend>
        <p className="text-sm text-bb-text-muted">Quand s&apos;en servir, avec quoi la combiner, comment la contrer.</p>
        <BBCodeEditor name="tips" defaultValue={defaults.tips} rows={6} ariaLabel="Conseils de jeu" services={EDITOR_SERVICES} />
      </fieldset>

      <fieldset id="champ-history" className="flex scroll-mt-20 flex-col gap-2">
        <legend className="mb-2 font-bb-heading text-bb-text">Historique des règles</legend>
        <p className="text-sm text-bb-text-muted">Ce qui a changé d&apos;une édition à l&apos;autre (Saison 2, Saison 3, FAQ…).</p>
        <BBCodeEditor name="history" defaultValue={defaults.history} rows={5} ariaLabel="Historique des règles" services={EDITOR_SERVICES} />
      </fieldset>

      <Field label="Résumé de ta modification" htmlFor="rev-summary" hint="Ce que tu as changé et pourquoi : il apparaît dans l'historique de la page.">
        <Input id="rev-summary" name="summary" maxLength={300} />
      </Field>

      <p className="text-sm text-pretty text-bb-text-muted">
        En publiant, tu acceptes les <Link href="/rubriques/regles-du-wiki" target="_blank" rel="noopener" className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">règles du wiki</Link> : pas de contenu illégal, haineux ou pornographique, pas d&apos;attaque personnelle, texte officiel recopié mot pour mot.
      </p>

      <div className="flex flex-wrap gap-3 max-lg:sticky max-lg:bottom-0 max-lg:border-t max-lg:border-bb-border max-lg:bg-bb-bg max-lg:py-3">
        <Button type="submit" variant="primary" size="tap" disabled={pending}>{pending ? "Publication…" : submitLabel}</Button>
        <Button type="button" variant="secondary" size="tap" onClick={() => router.push(cancelHref)}>Annuler</Button>
      </div>
    </form>
  );
}
