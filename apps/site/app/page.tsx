/**
 * Accueil du site (carte 210). Deux accueils :
 * - un visiteur non connecté voit la feuille de match (`VisitorHome`) : « Nouveau coach ? » mène à « Blood Bowl, c'est
 *   quoi ? », « Tu joues déjà » au forum, puis les mêmes blocs que le membre, sur une seule colonne ;
 * - un membre connecté voit son tableau de bord (`MemberHome`), sur une seule colonne : le forum (ses non-lus, ou les
 *   sujets récents), les tournois, le classement, les ligues de sa région, les articles, les ressources et les médias.
 * Cette page ne fait que lire les données (requêtes en parallèle) et choisir l'accueil ; les requêtes sont dans
 * `app/component/homeData.ts`. Le lien « Créer un tournoi » d'un visiteur mène à la connexion, qui renvoie ensuite
 * vers le formulaire. Les liens Discord n'apparaissent que si l'invitation est réglée dans l'administration
 * (carte 189).
 */
import { getActiveSession } from "@/lib/authGuard";
import { prisma } from "@/lib/prisma";
import VisitorHome from "@/app/component/VisitorHome";
import MemberHome from "@/app/component/MemberHome";
import {
  getCachedDiscordInvite,
  getCachedTournaments,
  getHomeMedia,
  getHomeRanking,
  getHomeResources,
  getMemberForumTopics,
  getMemberLigues,
  getMemberRegisteredTournamentIds,
  getRecentForumTopics,
  pickRandomArticle,
} from "@/app/component/homeData";

export default async function Home() {
  const session = await getActiveSession();
  const userId = session?.user?.id ?? null;

  // Toutes les requêtes partent en même temps : chaque aller-retour vers la base attendu l'un après l'autre allonge la
  // page. Seules restent enchaînées celles qui dépendent d'un résultat (l'article tiré au sort dépend du nombre
  // d'articles, les inscriptions des tournois affichés, les ligues de la région du membre).
  const tournamentsPromise = getCachedTournaments();
  const commonPromise = Promise.all([
    tournamentsPromise,
    getCachedDiscordInvite(),
    prisma.forum.findFirst({
      where: { isTournamentForum: true },
      select: { id: true }
    }),
    // Sélection d'un article (on reste dynamique ici pour le hasard)
    prisma.article.count({ where: { isModerated: false } }).then(pickRandomArticle),
  ]);
  const year = new Date().getFullYear();
  const memberPromise = userId
    ? Promise.all([
        getMemberForumTopics(userId),
        prisma.user
          .findUnique({ where: { id: userId }, select: { region: true } })
          .then(async (member) => {
            const region = member?.region || null;
            return { region, ligues: await getMemberLigues(region) };
          }),
        tournamentsPromise.then((tournaments) =>
          getMemberRegisteredTournamentIds(userId, tournaments.map((tournament) => tournament.id))
        ),
        getHomeRanking(year),
        getHomeResources(),
        getHomeMedia(),
      ] as const)
    : null;
  // Visiteur : sujets récents, limités aux forums ouverts à tous ; dernières ligues (pas de région)
  const visitorPromise = userId
    ? null
    : Promise.all([getRecentForumTopics(), getMemberLigues(null), getHomeRanking(year), getHomeResources(), getHomeMedia()] as const);

  // Attendues ensemble : une erreur de l'une n'en laisse aucune autre sans réponse
  const [[nextTournaments, discordInvite, tournamentForum, selectedArticle], memberData, visitorData] = await Promise.all([
    commonPromise,
    memberPromise,
    visitorPromise,
  ]);

  const tournamentCreateHref = tournamentForum
    ? userId
      ? `/forum/new-tournament?forumId=${tournamentForum.id}`
      : `/auth/login?callbackUrl=${encodeURIComponent(`/forum/new-tournament?forumId=${tournamentForum.id}`)}`
    : null;
  // Invitation Discord réglée dans l'administration ; sans elle, aucun bouton Discord n'est affiché (carte 189)
  const discordHref = discordInvite?.value?.trim() || null;

  if (memberData) {
    const [forum, { region, ligues }, registeredIds, ranking, resources, media] = memberData;
    return (
      <MemberHome
        discordHref={discordHref}
        forum={forum}
        tournaments={nextTournaments}
        registeredIds={registeredIds}
        tournamentCreateHref={tournamentCreateHref}
        ligues={{ ...ligues, regionHref: ligues.fromRegion && region ? `/ligues?region=${encodeURIComponent(region)}` : "/ligues" }}
        article={selectedArticle}
        ranking={ranking}
        resources={resources}
        media={media}
      />
    );
  }

  const [forum, ligues, ranking, resources, media] = visitorData!;

  return (
    <VisitorHome
      discordHref={discordHref}
      forum={forum}
      tournaments={nextTournaments}
      tournamentCreateHref={tournamentCreateHref}
      ligues={{ ...ligues, regionHref: "/ligues" }}
      article={selectedArticle}
      ranking={ranking}
      resources={resources}
      media={media}
    />
  );
}
