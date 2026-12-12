# Le wiki des règles (`apps/wiki`)

Le wiki des règles de Blood Bowl de FranceBB : **une page par élément de règle** (une compétence, un trait, un joueur d'équipe, un Star Player, une Prière à Nuffle, un Coup de Pouce, une étape du tour…). Chaque page reprend **mot pour mot** le texte officiel (livre de règles 2025, FAQ de Games Workshop, recommandations de la NAF) avec sa source, puis les notes et exemples de la communauté.

Les membres se connectent avec leur compte FranceBB (le hub, voir [apps/hub](../hub/README.md)). Toute personne connectée **publie directement** ses modifications, sans relecture (carte 230, [ADR-0010](../../docs/adr/0010-wiki-publication-directe.md)). L'historique de chaque page sert de filet de sécurité : n'importe qui de connecté peut **annuler une modification** ou revenir à une version plus ancienne, ce qui crée une nouvelle version. Rien n'est jamais supprimé : une page se masque. Les rubriques (nom, introduction, image, sous-groupes, place sur l'accueil) se modifient de la même façon, dans leur page `SECTION` (`/rubriques/rubrique-<rubrique>/modifier`).

**Rubriques et renvois** (carte 232). Une rubrique est une page : son texte (texte officiel, notes) se lit en tête de la rubrique, puis ses sous-rubriques et la liste de ses pages. Une page est dans la rubrique de sa sorte et dans chaque rubrique de son champ « Rubriques » ; une rubrique peut ainsi être rangée dans une autre. Un membre peut créer une rubrique (`/nouvelle-page?type=SECTION`, adresse `/rubriques/<adresse>`) ; `/rubriques` les liste toutes. Une **page-renvoi** a un champ « Renvoie vers » (`page` ou `page#repère`) : son adresse mène au paragraphe visé, et son aperçu au survol montre ce paragraphe. Elle reste dans la recherche ; `?renvoi=non` l'affiche elle-même, pour la modifier. Exemple : les 8 pages des blessures renvoient vers les tableaux réunis dans la rubrique « Tableau des Blessures & Éliminations ».

Techniquement : Next.js, sa propre base Postgres, la connexion par le hub (OIDC, voir le [glossaire](../../docs/GLOSSAIRE.md)), et des paquets partagés avec le site : `@bbfrance/ui`, `@bbfrance/app-shell` (mise en page), `@bbfrance/bbcode` (éditeur et affichage), `@bbfrance/hub-client` (connexion), `@bbfrance/search` (recherche), `@bbfrance/wiki-preview` (aperçu d'une page au survol d'un lien, servi par `/api/apercu/<page>`, aussi utilisé par le site). Fiche détaillée : [docs/features/wiki/](../../docs/features/wiki/README.md). Décision : [ADR-0010](../../docs/adr/0010-wiki-des-regles.md).

---

## 1. Lancer le wiki sur son ordinateur

Prérequis : Node.js 22 ou plus, et le dépôt installé (`corepack pnpm install` à la racine).

Depuis ce dossier (`apps/wiki`) :

1. **Base locale** : `corepack pnpm db:start` (Postgres lancé par `prisma dev`, sans Docker ; l'adresse est écrite dans `.env.local`).
2. **Client et tables** : `corepack pnpm db:generate`, puis `corepack pnpm db:deploy`.
3. **Réglages** : copier `.env.example` en `.env` et remplir au moins `AUTH_SECRET` (`openssl rand -base64 32` dans Git Bash). Pour essayer sans le hub : `WIKI_DEV_LOGIN=1` (connexion par simple pseudo, **ignorée en production**) et `WIKI_ADMIN_SUBS=dev:<pseudo en minuscules>` pour être admin.
4. **Contenu** : importer les fiches du dépôt (voir section 3) :
   ```bash
   node --env-file=.env.local --experimental-strip-types --no-warnings --import ../../scripts/test-loader/alias-loader.mjs scripts/import-content.ts
   ```
5. **Démarrer** : `corepack pnpm dev`, puis ouvrir [http://localhost:4200](http://localhost:4200).

**Brancher le hub** (connexion réelle) : depuis `apps/hub`, `node scripts/register-client.mjs "FranceBB wiki local" http://localhost:4200/api/auth/callback/hub` donne `HUB_CLIENT_ID` et `HUB_CLIENT_SECRET` (le secret n'est affiché qu'une fois) ; `HUB_ISSUER="http://localhost:4000/api/auth"`. Pour les événements (bannissement, suppression) : `node scripts/client-hooks.mjs "FranceBB wiki local" http://localhost:4200/api/hub/events http://localhost:4200/api/hub/export` donne `HUB_EVENTS_SECRET`.

---

## 2. Tester

| Commande | Ce qu'elle vérifie |
|---|---|
| `corepack pnpm check` (à la racine) | Types, ESLint (cliquet) et tests unitaires du wiki : droits, champs des pages, liens entre pages, comparaison de versions, format des fiches |
| `node scripts/wiki-parcours.mjs` (dans `apps/site`, wiki lancé sur 4201 avec `WIKI_DEV_LOGIN=1` et `WIKI_ADMIN_SUBS=dev:admin`) | Le parcours dans un navigateur : connexion, modification publiée, historique, annulation, recherche. Adresse réglable par `WIKI_URL` |

---

## 3. Le contenu : du livre à la base

Les fiches sont d'abord écrites **dans le dépôt**, dans `content/<rubrique>/<adresse>.txt`, pour être relues avec `git diff` avant d'aller en base. Format décrit dans `lib/contentFile.ts`. L'avancement est suivi dans [content/SUIVI.md](content/SUIVI.md).

1. `scripts/rosters-to-content.ts` a créé les fiches des équipes, joueurs, Star Players, compétences, traits, Coups de Pouce et règles spéciales à partir des données de jeu du dépôt (champs seulement). Il n'écrase jamais une fiche existante.
2. Le texte officiel est recopié **mot pour mot** depuis le livre, chapitre par chapitre (le PDF n'a pas de texte : ses pages sont des images, lues une à une). Un mot illisible s'écrit `[?]`. Chaque lot est relu avec le PDF à côté.
3. Puis la FAQ de Games Workshop postérieure au 26/05/2026 (le PDF l'intègre jusqu'à cette date) et les recommandations de la NAF (texte anglais d'origine plus traduction signalée).
4. `scripts/import-content.ts` envoie les fiches en base : il retrouve chaque page par son adresse (pas de doublon), n'écrase **jamais** une page modifiée par un membre, et publie une version « saisie du livre » seulement si la fiche a changé. `--dry-run` pour un essai à blanc. Sur la base de production : seulement avec l'accord du responsable (skill `database-ops`).

---

## 4. Déployer

Comme le hub : un projet **Vercel** dont le *Root Directory* est `apps/wiki` (commande de build : `vercel-build`, qui applique les migrations), une base **Neon** à part, et l'adresse `https://regles.<domaine>`. Étapes et variables : [DEPLOY.md](../../DEPLOY.md), annexe C.
