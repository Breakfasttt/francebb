/**
 * Liste des tournois `/tournois` (refonte, carte 089, ADR 0006).
 * - Sur ordinateur : la colonne des filtres à gauche, la barre de recherche, de tri et d'affichage au-dessus des
 *   résultats, puis les tournois en grille (10 par page) ou en liste (20 par page).
 * - Sur téléphone : une seule colonne ; les filtres sont rangés dans le panneau « Filtrer les tournois », ouvert par
 *   le bouton « Filtres » qui indique combien de filtres sont actifs.
 * Les filtres actifs sont rappelés en pastilles au-dessus des résultats. La recherche elle-même (lecture des
 * paramètres de l'adresse, conditions, tri) est la même qu'avant la refonte ; seul l'affichage change.
 */
import { getReferenceLists } from "@/lib/referenceData";
import Link from "next/link";
import { Map as MapIcon } from "lucide-react";
import { Button, Card, PageNav } from "@bbfrance/ui";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TOURNAMENT_TOPIC_NOT_DELETED } from "@/lib/forumDeletion";
import { canonicalRegion, DEPARTMENTS_BY_REGION, withoutAccents } from "@/lib/france";
import { TAKEN_PLACES_COUNT, takenPlaces } from "@/lib/tournamentPlaces";
import { upcomingTournamentWhere } from "@/lib/tournamentDates";
import ForumListHeader from "@/app/forum/component/ForumListHeader";
import { TournamentFilterAside, TournamentListControls } from "@/app/tournois/component/TournamentFilters";
import { CHAMPIONSHIP_PARAM_PREFIX } from "@/lib/championships";
import { TournamentCard, TournamentRow } from "@/app/tournois/component/TournamentListItems";

export const dynamic = "force-dynamic";

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // La page est accessible à tous

  const params = await searchParams;

  // Ancienne adresse avec un nom de région sans accents (« ?region=Ile-de-France », avant la carte 129) : on renvoie
  // vers la même adresse avec le nom officiel, pour que la liste des régions et la pastille affichent le bon choix.
  if (typeof params.region === "string") {
    const official = canonicalRegion(params.region);
    if (official && official !== params.region) {
      const next = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (typeof value === "string") next.set(key, key === "region" ? official : value);
      }
      redirect(`/tournois?${next.toString()}`);
    }
  }

  const query = params.query as string | undefined;
  const region = params.region as string | undefined;
  const dept = params.dept as string | undefined;
  const edition = params.edition as string | undefined;
  const ruleset = params.ruleset as string | undefined;
  const days = params.days as string | undefined;
  const minPlaces = params.minPlaces ? parseInt(params.minPlaces as string) : undefined;

  const lodging = params.lodging === "true";
  const meals = params.meals === "true";
  const friday = params.friday === "true";
  const maxPrice = params.maxPrice ? parseFloat(params.maxPrice as string) : undefined;
  const structure = params.structure as string | undefined;
  const isTeam = params.isTeam === "true" ? true : params.isTeam === "false" ? false : undefined;
  const platform = params.platform as string | undefined;
  // Championnats cochés (`ch_<clé>=true`, carte 227) : le tournoi doit les avoir tous
  const championshipKeys = Object.keys(params)
    .filter((key) => key.startsWith(CHAMPIONSHIP_PARAM_PREFIX) && params[key] === "true")
    .map((key) => key.slice(CHAMPIONSHIP_PARAM_PREFIX.length));

  // Identifiant de la ligue, envoyé par le bouton « Voir tout » de la fiche d'une ligue
  const ligueId = params.ligueId as string | undefined;

  const sort = (params.sort as string) || "date_asc";
  // Liste en tableau par défaut (DESIGN.md : lignes plutôt que cartes) ; la grille reste au choix
  // Une seule présentation, en lignes (DESIGN.md) : l'ancien paramètre « view » est ignoré
  const view: string = "list";
  const showHistory = params.history === "true";

  const page = parseInt(params.page as string) || 1;
  const limit = view === "grid" ? 10 : 20;
  const skip = (page - 1) * limit;

  // Build where clause
  // Instant de référence des badges « Passé » et du filtre des tournois à venir (règle de lib/tournamentDates.ts)
  const now = new Date();

  // Un tournoi dont le sujet du forum est supprimé (carte 165) n'est plus listé
  const where: any = { ...TOURNAMENT_TOPIC_NOT_DELETED };

  if (!showHistory) {
    where.isFinished = false;
    where.isCancelled = false;
    // À venir ou en cours jusqu'à la fin de son dernier jour, heure de Paris (carte 187) : avant, un tournoi de deux
    // jours disparaissait de la liste dès son deuxième jour
    where.AND = [upcomingTournamentWhere(now)];
  }

  if (query) where.name = { contains: query, mode: "insensitive" };
  if (ligueId) where.ligueId = ligueId;
  // Le formulaire de tournoi enregistre le nom accentué (« Île-de-France ») ; d'anciens tournois peuvent porter le
  // nom sans accents : les deux écritures sont acceptées.
  if (region) where.region = { in: [...new Set([region, withoutAccents(region)])] };
  if (dept) where.departement = dept;
  if (edition) where.gameEdition = edition;
  if (ruleset) where.ruleset = ruleset;
  if (days) where.days = days;
  if (structure) where.structure = structure;
  if (lodging) where.lodgingAtVenue = true;
  if (meals) where.mealsIncluded = true;
  if (friday) where.fridayArrival = true;
  if (isTeam !== undefined) where.isTeam = isTeam;
  if (platform) where.platform = platform;
  if (championshipKeys.length > 0) where.championships = { hasEvery: championshipKeys };
  if (maxPrice !== undefined) where.price = { lte: maxPrice };

  // Handle Sort
  let orderBy: any = {};
  if (sort === "date_asc") orderBy = { date: "asc" };
  else if (sort === "date_desc") orderBy = { date: "desc" };
  else if (sort === "price_asc") orderBy = { price: "asc" };
  else if (sort === "price_desc") orderBy = { price: "desc" };
  else if (sort === "participants_asc") orderBy = { maxParticipants: "asc" };
  else if (sort === "participants_desc") orderBy = { maxParticipants: "desc" };

  // « Places restantes min. » (carte 130) : places restantes = places maximales moins places prises. La base ne sait
  // pas faire ce calcul dans un filtre : on lit d'abord les tournois qui passent les autres filtres (peu nombreux),
  // on garde ceux qui ont assez de places, puis la requête paginée ne cherche que parmi eux.
  if (minPlaces && minPlaces > 0) {
    const candidates = await prisma.tournament.findMany({
      where,
      select: {
        id: true,
        maxParticipants: true,
        currentParticipants: true,
        isTeam: true,
        _count: TAKEN_PLACES_COUNT,
      },
    });
    const withEnoughPlaces = candidates.filter((tournament) => {
      // Pas de nombre maximal : places illimitées
      if (tournament.maxParticipants == null) return true;
      // Places prises : calcul partagé avec l'affichage « x / y places » (lib/tournamentPlaces.ts, carte 150)
      return tournament.maxParticipants - takenPlaces(tournament) >= minPlaces;
    });
    where.id = { in: withEnoughPlaces.map((tournament) => tournament.id) };
  }

  // Lectures lancées ensemble, une fois les filtres connus : listes de référence (régions et départements, les mêmes
  // que celles du formulaire de tournoi, carte 129), nombre de tournois, forum des tournois et page demandée.
  const [
    { REGION_FRANCE: regionRows, DEPARTEMENT_FRANCE: departmentRows, CHAMPIONSHIP: championshipRows },
    total,
    tournamentForum,
    tournaments,
  ] = await Promise.all([
    getReferenceLists(["REGION_FRANCE", "DEPARTEMENT_FRANCE", "CHAMPIONSHIP"] as const),
    prisma.tournament.count({ where }),
    prisma.forum.findFirst({ where: { isTournamentForum: true }, select: { id: true } }),
    prisma.tournament.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        organizer: true,
        topic: { select: { id: true } },
        // Comptage des inscriptions pour l'affichage « x / y places » (carte 150)
        _count: TAKEN_PLACES_COUNT,
      }
    }),
  ]);
  // Liste de référence vide (base neuve) : on se rabat sur la liste des régions de lib/france.ts
  const places = {
    regions: regionRows.length > 0 ? regionRows : Object.keys(DEPARTMENTS_BY_REGION).map((key) => ({ key, label: key })),
    departments: departmentRows.length > 0
      ? departmentRows
      : Object.values(DEPARTMENTS_BY_REGION).flat().sort().map((key) => ({ key, label: key })),
    championships: championshipRows.map((row) => ({ key: row.key, label: row.label })),
  };

  // Action principale de la rubrique : annoncer un tournoi (la connexion d'abord pour un visiteur)
  const createHref = tournamentForum ? `/forum/new-tournament?forumId=${tournamentForum.id}` : null;
  // Recherche, tri et filtres masqués quand il n'y a rien à filtrer (DESIGN.md)
  const hasFilters = Object.entries(params).some(([key, value]) => !["page", "view", "sort"].includes(key) && !!value);
  const showControls = total > 0 || hasFilters;
  const totalPages = Math.ceil(total / limit);

  // Pagination : l'adresse garde tous les filtres, le tri et l'affichage (avant, seul ?page= restait)
  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "page" && typeof value === "string") next.set(key, value);
    }
    if (target > 1) next.set("page", String(target));
    const text = next.toString();
    return text ? `/tournois?${text}` : "/tournois";
  };

  return (
    <div className="mx-auto w-full max-w-[1760px] px-3 pb-10 font-bb-sans text-base text-bb-text lg:px-6 xl:px-8">
      <ForumListHeader
        title="Tournois"
        subtitle={`${total} tournoi${total > 1 ? "s" : ""}${showHistory ? ", passés compris" : " à venir"}`}
        backHref="/"
        backTitle="Retour à l'accueil"
      >
        {/* Téléphone : la carte en bouton discret à côté de l'action principale (sur ordinateur, dans le panneau gauche) */}
        <Button asChild variant="secondary" size="tap-icon" className="lg:hidden">
          <Link href="/carte" aria-label="Voir sur la carte" title="Voir sur la carte">
            <MapIcon size={18} aria-hidden="true" />
          </Link>
        </Button>
        {createHref && (
          <Button asChild variant="primary" size="tap" className="lg:hidden">
            <Link href={createHref}>Annoncer un tournoi</Link>
          </Button>
        )}
      </ForumListHeader>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-6 xl:gap-8">
        <TournamentFilterAside places={places} createHref={createHref} showFilters={showControls} />

        <section aria-label="Tournois trouvés" className="flex min-w-0 flex-col gap-4">
          {showControls && <TournamentListControls total={total} places={places} />}

          {tournaments.length > 0 ? (
            <>
              {view === "grid" ? (
                <div className="grid gap-3 lg:grid-cols-2">
                  {tournaments.map((tournament) => (
                    <TournamentCard key={tournament.id} tournament={tournament} now={now} />
                  ))}
                </div>
              ) : (
                <Card className="overflow-hidden">
                  {/* En-tête des colonnes (ordinateur) */}
                  <div aria-hidden="true" className="hidden border-b border-bb-border bg-bb-surface-2 px-4 py-2.5 font-bb-heading text-bb-label text-bb-text-muted lg:grid lg:grid-cols-[48px_minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_7rem_5.5rem] lg:gap-4">
                    <span>Date</span>
                    <span>Tournoi</span>
                    <span>Lieu</span>
                    <span>Format</span>
                    <span>Places</span>
                    <span className="text-right">Prix</span>
                  </div>
                  {tournaments.map((tournament) => (
                    <TournamentRow key={tournament.id} tournament={tournament} now={now} />
                  ))}
                </Card>
              )}

              <div className="flex justify-center">
                <PageNav page={page} totalPages={totalPages} hrefFor={pageHref} linkComponent={Link} />
              </div>
            </>
          ) : (
            <p className="rounded-bb-lg border border-bb-border bg-bb-surface px-4 py-5 text-bb-text-muted">
              {hasFilters
                ? "Aucun tournoi ne correspond à ces filtres. Retire un filtre pour élargir la recherche."
                : "Pas de tournoi annoncé pour le moment. Tu en organises un ? Annonce-le à la communauté."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
