/**
 * Fin de la relecture (carte 230) : publie les propositions encore en attente, de la plus ancienne à la plus récente
 * (la dernière publiée devient la version affichée de sa page). Rien n'est supprimé.
 * Essai sans rien écrire : --essai. À lancer une fois par base, avec l'accord du responsable pour la production
 * (skill database-ops) :
 *   node --env-file=.env.local --experimental-strip-types --no-warnings --import ../../scripts/test-loader/alias-loader.mjs scripts/publish-pending.ts [--essai]
 */
import { prisma } from "@/lib/prisma";
import { publishRevision } from "@/lib/review";

const dryRun = process.argv.includes("--essai");
const pending = await prisma.revision.findMany({
  where: { status: "PENDING", entry: { hidden: false } },
  orderBy: { createdAt: "asc" },
  select: { id: true, title: true, author: { select: { name: true } } },
});
for (const revision of pending) {
  console.log(`${dryRun ? "[essai] " : ""}publiée : ${revision.title} (${revision.author?.name ?? "import"})`);
  if (!dryRun) await prisma.$transaction(async (tx) => publishRevision(tx, revision.id, null, "Publiée à la fin de la relecture (carte 230)"));
}
console.log(`${dryRun ? "[essai] " : ""}${pending.length} proposition(s) publiée(s).`);
await prisma.$disconnect();
