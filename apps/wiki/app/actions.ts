"use server";
/**
 * Actions serveur du wiki (carte 229). Chacune commence par getWikiMember() (membre connecté, non banni, rôle relu en
 * base) et vérifie ses droits avec lib/wikiRoles.ts. Rien n'est jamais supprimé : une proposition se retire ou se
 * refuse, une page se masque.
 */
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getWikiMember } from "@/lib/session";
import { MAX_PENDING_PER_MEMBER, canPropose, canReviewRevision, isAdmin, type WikiRoleName } from "@/lib/wikiRoles";
import { cleanFields, fieldsFromForm } from "@/lib/entryFields";
import { ENTRY_TYPES, SLUG_PATTERN, entryPath, slugify, type EntryTypeName } from "@/lib/entryTypes";
import { publishRevision } from "@/lib/review";
import type { ActionResult } from "@/lib/actionResult";

const LIMITS = { title: 120, officialText: 60_000, translation: 60_000, body: 30_000, tips: 30_000, history: 30_000, summary: 300, sourceRef: 300, note: 1000 };
const SOURCE_KINDS = ["GW_BOOK", "GW_FAQ", "NAF", "COMMUNITY"] as const;
type SourceKindName = (typeof SOURCE_KINDS)[number];

function text(form: FormData, key: keyof typeof LIMITS): string {
  const value = form.get(key);
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "";
}

/** Lit et vérifie le contenu d'une proposition. */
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
  if (!values.officialText && !values.body && !values.tips && !values.history) return { ok: false as const, error: "La page est vide : ajoute le texte officiel ou des notes." };
  const sourceKind = String(form.get("sourceKind") ?? "GW_BOOK") as SourceKindName;
  if (!SOURCE_KINDS.includes(sourceKind)) return { ok: false as const, error: "Source inconnue." };
  const fields = cleanFields(type, fieldsFromForm(type, form));
  if (!fields.ok) return { ok: false as const, error: fields.error };
  return { ok: true as const, data: { ...values, sourceKind, fields: fields.fields } };
}

async function tooManyPending(memberId: string): Promise<boolean> {
  return (await prisma.revision.count({ where: { authorId: memberId, status: "PENDING" } })) >= MAX_PENDING_PER_MEMBER;
}

/** Propose une nouvelle version d'une page existante. */
export async function proposeEdit(entryId: string, form: FormData): Promise<ActionResult<{ revisionId: string }>> {
  const member = await getWikiMember();
  if (!canPropose(member)) return { success: false, error: "Connecte-toi pour proposer une modification." };
  const entry = await prisma.entry.findFirst({ where: { id: entryId, hidden: false }, select: { id: true, type: true, currentRevisionId: true } });
  if (!entry) return { success: false, error: "Cette page n'existe pas." };
  if (await tooManyPending(member!.id)) return { success: false, error: `Tu as déjà ${MAX_PENDING_PER_MEMBER} propositions en attente : attends leur relecture.` };
  const parsed = readRevisionForm(entry.type as EntryTypeName, form);
  if (!parsed.ok) return { success: false, error: parsed.error };
  const revision = await prisma.revision.create({
    data: { ...parsed.data, entryId: entry.id, authorId: member!.id, baseRevisionId: entry.currentRevisionId },
    select: { id: true },
  });
  revalidatePath("/relecture");
  return { success: true, data: { revisionId: revision.id } };
}

/** Propose une nouvelle page ; elle n'est publiée qu'à la validation de sa première version. */
export async function proposeNewEntry(form: FormData): Promise<ActionResult<{ revisionId: string }>> {
  const member = await getWikiMember();
  if (!canPropose(member)) return { success: false, error: "Connecte-toi pour proposer une page." };
  const type = String(form.get("type") ?? "") as EntryTypeName;
  if (!ENTRY_TYPES.some((info) => info.type === type)) return { success: false, error: "Choisis la rubrique de la page." };
  if (await tooManyPending(member!.id)) return { success: false, error: `Tu as déjà ${MAX_PENDING_PER_MEMBER} propositions en attente : attends leur relecture.` };
  const parsed = readRevisionForm(type, form);
  if (!parsed.ok) return { success: false, error: parsed.error };
  const slug = slugify(String(form.get("slug") || parsed.data.title));
  if (!SLUG_PATTERN.test(slug)) return { success: false, error: "Adresse de page invalide." };
  if (await prisma.entry.findUnique({ where: { slug }, select: { id: true } })) {
    return { success: false, error: `Une page « ${slug} » existe déjà : propose plutôt une modification.` };
  }
  const revision = await prisma.$transaction(async (tx) => {
    const entry = await tx.entry.create({ data: { type, slug, title: parsed.data.title }, select: { id: true } });
    return tx.revision.create({ data: { ...parsed.data, entryId: entry.id, authorId: member!.id }, select: { id: true } });
  });
  revalidatePath("/relecture");
  return { success: true, data: { revisionId: revision.id } };
}

/** L'auteur retire sa proposition encore en attente. */
export async function withdrawRevision(revisionId: string): Promise<ActionResult> {
  const member = await getWikiMember();
  if (!canPropose(member)) return { success: false, error: "Connecte-toi." };
  const result = await prisma.revision.updateMany({ where: { id: revisionId, authorId: member!.id, status: "PENDING" }, data: { status: "WITHDRAWN" } });
  if (result.count === 0) return { success: false, error: "Cette proposition n'est plus en attente." };
  revalidatePath("/relecture");
  return { success: true };
}

/** Un relecteur valide ou refuse une proposition. */
export async function reviewRevision(revisionId: string, decision: "approve" | "reject", note: string): Promise<ActionResult<{ path: string }>> {
  const member = await getWikiMember();
  const revision = await prisma.revision.findUnique({
    where: { id: revisionId },
    select: { id: true, status: true, authorId: true, entry: { select: { id: true, type: true, slug: true } } },
  });
  if (!revision || revision.status !== "PENDING") return { success: false, error: "Cette proposition n'est plus en attente." };
  if (!canReviewRevision(member, revision.authorId)) return { success: false, error: "Tu ne peux pas relire cette proposition." };
  const cleanNote = note.trim().slice(0, LIMITS.note) || null;
  if (decision === "reject" && !cleanNote) return { success: false, error: "Explique en une phrase pourquoi tu refuses." };

  await prisma.$transaction(async (tx) => {
    // Une autre relecture a pu passer entre-temps : on ne traite que si la proposition est encore en attente
    const still = await tx.revision.updateMany({ where: { id: revisionId, status: "PENDING" }, data: { reviewerId: member!.id } });
    if (still.count === 0) throw new Error("déjà relue");
    if (decision === "approve") await publishRevision(tx, revisionId, member!.id, cleanNote);
    else await tx.revision.update({ where: { id: revisionId }, data: { status: "REJECTED", reviewNote: cleanNote, reviewedAt: new Date() } });
    await tx.reviewLog.create({ data: { actorId: member!.id, action: decision === "approve" ? "REVISION_APPROVED" : "REVISION_REJECTED", targetId: revisionId, note: cleanNote } });
  }).catch(() => null);

  const path = entryPath(revision.entry.type as EntryTypeName, revision.entry.slug);
  revalidatePath("/relecture");
  revalidatePath(path);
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
