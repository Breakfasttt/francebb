/** Gestion du wiki par ses admins : rôles des membres, masquage du texte de Games Workshop (demande de retrait). */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { prisma } from "@/lib/prisma";
import { getWikiMember } from "@/lib/session";
import { isAdmin } from "@/lib/wikiRoles";
import { isGwContentHidden } from "@/lib/entries";
import { GwContentToggle, RoleSelect } from "@/app/components/AdminControls";

export const metadata: Metadata = { title: "Membres du wiki" };

export default async function MembersPage() {
  const member = await getWikiMember();
  if (!isAdmin(member)) notFound();
  const [members, gwHidden] = await Promise.all([
    prisma.wikiMember.findMany({ where: { isBanned: false }, orderBy: [{ role: "desc" }, { name: "asc" }], take: 500, select: { id: true, name: true, role: true, _count: { select: { revisions: true } } } }),
    isGwContentHidden(),
  ]);
  return (
    <SiteLayout
      header={<PageHeader title="Membres du wiki" subtitle="Les admins règlent le wiki : rôles, pages masquées, contenu de Games Workshop." backHref="/" className="px-0 lg:px-0 xl:px-0" />}
      aside={
        <div className="flex flex-col gap-2">
          <GwContentToggle hidden={gwHidden} />
          <p className="text-sm text-bb-text-muted">À utiliser seulement si Games Workshop demande le retrait de son texte : les références de page restent.</p>
        </div>
      }
    >
      <ul className="divide-y divide-bb-border border-y border-bb-border">
        {members.map((m) => (
          <li key={m.id} className="flex min-h-14 items-center gap-3 px-1 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-bb-text">{m.name}</span>
              <span className="block text-sm text-bb-text-muted tabular-nums">{m._count.revisions} modification{m._count.revisions > 1 ? "s" : ""}</span>
            </span>
            <div className="w-40">
              <RoleSelect memberId={m.id} name={m.name} role={m.role} disabled={m.id === member!.id} />
            </div>
          </li>
        ))}
      </ul>
    </SiteLayout>
  );
}
