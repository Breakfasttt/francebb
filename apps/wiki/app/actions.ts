"use server";
/**
 * Actions serveur du wiki (cartes 229 et 230). Chacune commence par getWikiMember() (membre connecté, non banni, rôle
 * relu en base) et vérifie ses droits avec lib/wikiRoles.ts. Depuis la carte 230, une modification est publiée tout
 * de suite (plus de relecture) ; l'historique permet de revenir à une version précédente, ce qui crée une nouvelle
 * version. Rien n'est jamais supprimé : une page se masque, une version reste dans l'historique.
 */
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getWikiMember } from "@/lib/session";
import { MAX_EDITS_PER_HOUR, canEdit, isAdmin, overEditLimit, type WikiRoleName } from "@/lib/wikiRoles";
import { cleanFields, fieldsFromForm } from "@/lib/entryFields";
import { ENTRY_TYPES, SLUG_PATTERN, entryPath, slugify, viewPath, type EntryTypeName } from "@/lib/entryTypes";
import { publishRevision } from "@/lib/review";
import type { ActionResult } from "@/lib/actionResult";

const LIMITS = { title: 120, officialText: 60_000, translation: 60_000, body: 30_000, tips: 30_000, history: 30_000, summary: 300, sourceRef: 300, note: 1000 };
const SOURCE_KINDS = ["GW_BOOK", "GW_FAQ", "NAF", "COMMUNITY"] as const;
type SourceKindName = (typeof SOURCE_KINDS)[number];

function text(form: FormData, key: keyof typeof LIMITS): string {
  const value = form.get(key);
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "";
}

/** Lit et vérifie le contenu d'une modification. */
function readRevisionForm(type: EntryTypeName, form: FormData) {
  const values = {
    title: text(form, "title"),
    officialText: text(form, "officialText"),
    translation: text(form, "translation"),
    body: text(form, "body"),
    tips: text(form, "tips"),
    history: text(form, "history"),
    summary: text(form, "summary"),
    sourceRef: text(form, "sourceRef"),
  };
  for (const [key, value] of Object.entries(values)) {
    if (value.length > LIMITS[key as keyof typeof LIMITS]) return { ok: false as const, error: "Un des textes est trop long." };
  }
  if (!values.title) return { ok: false as const, error: "Donne un titre à la page." };
  const sourceKind = String(form.get("sourceKind") ?? "GW_BOOK") as SourceKindName;
  if (!SOURCE_KINDS.includes(sourceKind)) return { ok: false as const, error: "Source inconnue." };
  const fields = cleanFields(type, fieldsFromForm(type, form));
  if (!fields.ok) return { ok: false as const, error: fields.error };
  // Une rubrique peut n'avoir que sa liste, une page-renvoi que son renvoi (carte 232)
  const isRedirect = typeof fields.fields.redirect === "string";
  if (type !== "SECTION" && !isRedirect && !values.officialText && !values.body && !values.tips && !values.history) return { ok: false as const, error: "La page est vide : ajoute le texte officiel ou des notes." };
  return { ok: true as const, data: { ...values, sourceKind, fields: fields.fields } };
}

/** Le membre a-t-il atteint la limite de modifications sur la dernière heure ? */
async function tooManyEdits(memberId: string): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  return overEditLimit(await prisma.revision.count({ where: { authorId: memberId, createdAt: { gte: since } } }));
}
const LIMIT_ERROR = `Tu as fait ${MAX_EDITS_PER_HOUR} modifications en une heure : attends un peu avant la suivante.`;

/** Publie une nouvelle version d'une page existante. */
export async function publishEdit(entryId: string, form: FormData): Promise<ActionResult<{ path: string }>> {
  const member = await getWikiMember();
  if (!canEdit(member)) return { success: false, error: "Connecte-toi pour modifier la page." };
  const entry = await prisma.entry.findFirst({ where: { id: entryId, hidden: false }, select: { id: true, type: true, slug: true, currentRevisionId: true } });
  if (!entry) return { success: false, error: "Cette page n'existe pas." };
  // Quelqu'un a publié pendant la saisie : on ne l'écrase pas sans le dire
  const base = form.get("baseRevisionId");
  if (typeof base === "string" && base && base !== entry.currentRevisionId) {
    return { success: false, error: "La page a été modifiée pendant que tu l'éditais. Recharge-la pour repartir de la nouvelle version." };
  }
  if (await tooManyEdits(member!.id)) return { success: false, error: LIMIT_ERROR };
  const parsed = readRevisionForm(entry.type as EntryTypeName, form);
  if (!parsed.ok) return { success: false, error: parsed.error };
  await prisma.$transaction(async (tx) => {
    const revision = await tx.revision.create({ data: { ...parsed.data, entryId: entry.id, authorId: member!.id, baseRevisionId: entry.currentRevisionId }, select: { id: true } });
    await publishRevision(tx, revision.id, null, null);
  });
  // Après la modification d'une page-renvoi, on la montre elle-même (et non la page qu'elle vise)
  const path = typeof parsed.data.fields.redirect === "string" ? `${entryPath(entry.type as EntryTypeName, entry.slug)}?renvoi=non` : viewPath(entry.type as EntryTypeName, entry.slug);
  revalidatePath("/", "layout");
  return { success: true, data: { path } };
}

/** Crée une page, publiée tout de suite. */
export async function publishNewEntry(form: FormData): Promise<ActionResult<{ path: string }>> {
  const member = await getWikiMember();
  if (!canEdit(member)) return { success: false, error: "Connecte-toi pour créer une page." };
  const type = String(form.get("type") ?? "") as EntryTypeName;
  if (!ENTRY_TYPES.some((info) => info.type === type) && type !== "SECTION") return { success: false, error: "Choisis la rubrique de la page." };
  if (await tooManyEdits(member!.id)) return { success: false, error: LIMIT_ERROR };
  const parsed = readRevisionForm(type, form);
  if (!parsed.ok) return { success: false, error: parsed.error };
  const slug = slugify(String(form.get("slug") || parsed.data.title));
  if (!SLUG_PATTERN.test(slug)) return { success: false, error: "Adresse de page invalide." };
  if (await prisma.entry.findUnique({ where: { slug }, select: { id: true } })) {
    return { success: false, error: `Une page « ${slug} » existe déjà : modifie-la plutôt.` };
  }
  await prisma.$transaction(async (tx) => {
    const entry = await tx.entry.create({ data: { type, slug, title: parsed.data.title }, select: { id: true } });
    const revision = await tx.revision.create({ data: { ...parsed.data, entryId: entry.id, authorId: member!.id }, select: { id: true } });
    await publishRevision(tx, revision.id, null, null);
  });
  revalidatePath("/", "layout");
  return { success: true, data: { path: typeof parsed.data.fields.redirect === "string" ? `${entryPath(type, slug)}?renvoi=non` : viewPath(type, slug) } };
}

/**
 * Revient à une version précédente d'une page : une nouvelle version recopie celle choisie (rien n'est effacé, ce
 * retour s'annule lui-même de la même façon). « Annuler une modification » = revenir à la version d'avant.
 */
export async function restoreRevision(revisionId: string): Promise<ActionResult<{ path: string }>> {
  const member = await getWikiMember();
  if (!canEdit(member)) return { success: false, error: "Connecte-toi pour annuler une modification." };
  const target = await prisma.revision.findFirst({
    where: { id: revisionId, status: "APPROVED", entry: { hidden: false } },
    select: {
      id: true, title: true, officialText: true, sourceKind: true, sourceRef: true, translation: true, body: true, tips: true, history: true, fields: true,
      reviewedAt: true, createdAt: true, author: { select: { name: true } },
      entry: { select: { id: true, type: true, slug: true, currentRevisionId: true } },
    },
  });
  if (!target) return { success: false, error: "Cette version n'existe pas." };
  if (target.entry.currentRevisionId === target.id) return { success: false, error: "C'est déjà la version affichée." };
  if (await tooManyEdits(member!.id)) return { success: false, error: LIMIT_ERROR };
  const date = (target.reviewedAt ?? target.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const summary = `Retour à la version du ${date} (${target.author?.name ?? "saisie du livre"})`;
  await prisma.$transaction(async (tx) => {
    const revision = await tx.revision.create({
      data: {
        entryId: target.entry.id,
        authorId: member!.id,
        baseRevisionId: target.entry.currentRevisionId,
        title: target.title,
        officialText: target.officialText,
        sourceKind: target.sourceKind,
        sourceRef: target.sourceRef,
        translation: target.translation,
        body: target.body,
        tips: target.tips,
        history: target.history,
        fields: target.fields ?? {},
        summary,
      },
      select: { id: true },
    });
    await publishRevision(tx, revision.id, null, null);
    await tx.reviewLog.create({ data: { actorId: member!.id, action: "REVISION_RESTORED", targetId: target.id } });
  });
  const path = entryPath(target.entry.type as EntryTypeName, target.entry.slug);
  revalidatePath("/", "layout");
  return { success: true, data: { path } };
}

/** Un admin change le rôle d'un membre. */
export async function setMemberRole(memberId: string, role: WikiRoleName): Promise<ActionResult> {
  const member = await getWikiMember();
  if (!isAdmin(member)) return { success: false, error: "Réservé aux admins du wiki." };
  if (!["CONTRIBUTOR", "REVIEWER", "ADMIN"].includes(role)) return { success: false, error: "Rôle inconnu." };
  if (memberId === member!.id) return { success: false, error: "Tu ne peux pas changer ton propre rôle." };
  await prisma.$transaction([
    prisma.wikiMember.update({ where: { id: memberId }, data: { role } }),
    prisma.reviewLog.create({ data: { actorId: member!.id, action: "ROLE_CHANGED", targetId: memberId, note: role } }),
  ]);
  revalidatePath("/membres");
  return { success: true };
}

/** Un admin masque ou réaffiche une page. */
export async function setEntryHidden(entryId: string, hidden: boolean): Promise<ActionResult> {
  const member = await getWikiMember();
  if (!isAdmin(member)) return { success: false, error: "Réservé aux admins du wiki." };
  await prisma.$transaction([
    prisma.entry.update({ where: { id: entryId }, data: { hidden } }),
    prisma.reviewLog.create({ data: { actorId: member!.id, action: hidden ? "ENTRY_HIDDEN" : "ENTRY_SHOWN", targetId: entryId } }),
  ]);
  revalidatePath("/", "layout");
  return { success: true };
}

/** Un admin masque tout le texte de Games Workshop (demande de retrait), ou le réaffiche. */
export async function setGwContentHidden(hidden: boolean): Promise<ActionResult> {
  const member = await getWikiMember();
  if (!isAdmin(member)) return { success: false, error: "Réservé aux admins du wiki." };
  await prisma.$transaction([
    prisma.wikiSetting.upsert({ where: { key: "gwContentHidden" }, create: { key: "gwContentHidden", value: hidden }, update: { value: hidden } }),
    prisma.reviewLog.create({ data: { actorId: member!.id, action: hidden ? "GW_CONTENT_HIDDEN" : "GW_CONTENT_SHOWN" } }),
  ]);
  revalidatePath("/", "layout");
  return { success: true };
}
