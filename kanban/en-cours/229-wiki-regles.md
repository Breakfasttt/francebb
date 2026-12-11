---
id: 229
title: Wiki des règles BB2025 et paquets communs
app: wiki
adr: 10
---

# 229 — Wiki des règles BB2025 et paquets communs

## Pourquoi

Le user veut un service à part : un wiki des règles BB2025 où chaque élément de règle a sa page (compétence, trait, positionnel, star player, prière de Nuffle, coup de pouce, séquence de jeu, équipe…). Il y ajoute les FAQ de Games Workshop et les recommandations de la NAF. Les membres proposent des modifications et la modération les valide.

Décisions prises avec le user le 10/12/2026 :
- **Texte officiel mot pour mot** : le choix des mots compte en Blood Bowl, donc chaque fiche reprend exactement la formulation du livre, de la FAQ GW ou de la NAF, comme le font les sites communautaires. Chaque fiche indique sa source : « © Games Workshop », page du livre ou référence de la FAQ, lien NAF. Le texte officiel est rangé dans un champ à part, `officialText`, séparé des notes et exemples des membres (`body`). Un réglage administrateur, `gwContentHidden`, masque d'un coup tout le texte GW en cas de demande de retrait. Les mentions légales sont complétées.
- **FAQ et NAF** : on prend la FAQ GW en français si elle existe, sinon le texte anglais d'origine avec une traduction signalée comme non officielle. Pour la NAF, on garde l'anglais d'origine et une traduction signalée de la même façon.
- **Application à part** : `apps/wiki`, avec sa propre base, sur le modèle du hub et de bbscheme.
- **Édition** : les membres proposent, des relecteurs valident, chaque page garde son historique.
- **Rôles propres au wiki** : le hub ne transmet pas les rôles du site (ADR 0003 et 0007). Le wiki tient donc sa propre liste de relecteurs.
- **Format** : on réutilise le BBCode et l'éditeur du forum. Il faut d'abord les sortir du site vers un paquet partagé. Aucune nouvelle bibliothèque.
- **Contenu de départ** : il est tiré du PDF officiel, page par page, selon une procédure fixe. Viennent ensuite la FAQ GW, puis les recommandations NAF.

Constats :
- **Le PDF n'a pas de texte** : `D:\blood bowl\rulesbook\bb2025_le_livre_de_regles_officiel_max_faq_26_05.pdf` (218 pages) ne contient que des images, sans couche texte. Je le lis en regardant les pages (outil Read, 20 pages au plus par appel).
- **Le texte français de `docs/regles/lrb_s3.txt`** (compilation de fans, Saison 3) sert à recouper les termes officiels.
- **Les données des équipes existent déjà** : `apps/site/public/data/roster/*.json` contient 31 équipes, des joueurs avec leurs caractéristiques et leurs compétences, les star players, les coups de pouce et les règles spéciales. Il faudra vérifier qu'elles correspondent au livre de 2025.

C'est un **gros chantier**. Il passe par une carte `/card` découpée en lots, et chaque lot se termine par `pnpm check`.

---

## À faire

### Lot 1 — Paquet `packages/bbcode` (sans changement visible sur le site)

**Ce qu'on déplace** :
- `apps/site/lib/bbcode.ts` et `lib/twitchEmbed.ts` ;
- `common/components/BBCodeContent/` (avec `bbcode.css`) ;
- `common/components/BBCodeEditor/` (éditeur, `editorTools`, assistant IA) ;
- `SmileyGrid` et `TwitchEmbed`, s'ils ne servent qu'à l'éditeur.

**Ce que le site injecte** : les dépendances propres au site passent en options ou en props.
- `uploadImage` (s'appuie sur `uploadImageFile` et `photoUpload`) ;
- `onQuote` (`appendQuote`) ;
- `loadBoard` (`getBoardState`, pour les schémas BBScheme) ;
- `extraTags` : balises en plus, par exemple `[wiki=slug]…[/wiki]` pour le wiki.

**Règle du paquet** : il ne contient ni action serveur ni import `@/`. Il dépend seulement de `@bbfrance/ui`, de `@bbfrance/bbscheme-player` et de `lucide-react`.

**Côté site** : le forum, les articles, la messagerie et les ressources importent `@bbfrance/bbcode`. Leur comportement ne change pas.

**Tests** : les tests unitaires du BBCode suivent l'analyseur dans le paquet. On ajoute un plafond de cliquet ESLint (`lint-baseline.json`) pour le paquet. On met à jour `reuse-first` et la fiche `docs/features/editeur-bbcode`.

### Lot 1 bis — Autres paquets communs (jamais de copie entre services)

Règle : un code dont deux services ont besoin va dans `packages/`, jamais recopié d'une application à l'autre. Le site passe sur chaque paquet dans le même lot, sans changement visible.

- **`packages/hub-client`** : la connexion d'une application au hub.
  - Fabrique du provider OIDC pour Auth.js (`createHubProvider({ clientId, secret, issuer })`) : PKCE, state, portées, refus d'un email non vérifié, gestion de l'`id_token` pour la déconnexion globale.
  - Vérification HMAC des événements du hub (`verifyHubEvent`) et types des événements `user.updated`, `user.banned` et `user.deleted`.
  - Source : `apps/site/auth.ts` et `packages/hub-client/src/verifyHubEvent.ts`. Le site l'utilise, puis le wiki ; bbscheme (carte 071) le réutilisera.
- **`packages/ui`, partie coquille** : `SiteLayout` (panneau gauche), `PageHeader`, la barre du bas et `ComposeScreen` y entrent s'ils ne dépendent pas du site. Ce qui est propre au site (menus, notifications) est passé en props.
- **`packages/search`** : constructeur de la requête plein texte (`websearch_to_tsquery('french_unaccent')`, `ts_rank`), extraits surlignés (`HEADLINE_OPTIONS`) et texte SQL de la migration `french_unaccent`, à reprendre dans chaque base. Source : `apps/site/lib/forumSearch.ts` et `forumSearchSnippet.ts`.
- **`packages/rules-data`** : les données de jeu (`apps/site/public/data/roster/*.json` : équipes, compétences, star players, coups de pouce), avec leurs types TypeScript. Elles servent à `bbscheme-player`, à l'éditeur BBScheme en attente et à l'import du wiki. Le site continue de les servir sous `/data/roster/` grâce à une copie faite au build.
- **Petits utilitaires** (`lineDiff`, `safeCallbackUrl`, type `ActionResult`) : dans `packages/common` s'ils servent à plusieurs services.

### Lot 2 — Squelette de `apps/wiki`

- **Projet** : Next.js 16 sur le port **4200**, sur le modèle de `apps/hub/package.json` (`dev`, `build`, `vercel-build` avec `migrate deploy`, `db:start`).
- **Base locale** : `WIKI_DATABASE_URL` et `WIKI_DIRECT_URL`. On ajoute l'entrée `wiki` dans `TARGETS` et dans `LOCAL_DATABASES` de `scripts/local-postgres.mjs`.
- **Apparence** : `@bbfrance/ui/tokens.css` et le thème Saison 3, comme le hub. Le wiki a sa propre coquille qui suit `DESIGN.md` : panneau gauche des catégories sur ordinateur, barre du bas sur téléphone, un seul seuil à 1024 pixels. Il n'importe jamais le code du site.
- **Connexion** : Auth.js avec le provider venu de `@bbfrance/hub-client`.
  - Client créé par `apps/hub/scripts/register-client.mjs "FranceBB Wiki" <redirect>`.
  - Événements `user.updated`, `user.banned` et `user.deleted` reçus par une route qui les vérifie avec `verifyHubEvent` de `@bbfrance/hub-client`. Ils sont déclarés avec `client-hooks.mjs`.
- **Coquille** : `SiteLayout`, `PageHeader` et `ComposeScreen` venus de `@bbfrance/ui`.
- **Accès** : la lecture est publique, sans connexion. Toute action serveur commence par une garde `getWikiMember()` : session plus ligne `WikiMember` non bannie. Les droits se vérifient dans `lib/wikiRoles.ts`, qui reçoit le membre en paramètre.

### Lot 3 — Modèle de données (`apps/wiki/prisma/schema.prisma`)

- **`WikiMember`** : `hubSub` unique, pseudo, avatar, `role` (CONTRIBUTOR, REVIEWER ou ADMIN), `isBanned`.
  - Le premier admin vient de la variable d'environnement `WIKI_ADMIN_SUBS`.
  - Un admin nomme ensuite les relecteurs depuis le wiki.
- **`Entry`** : une page.
  - Champs : `type`, `slug` unique, `title`, `currentRevisionId`, `hidden`. Une page est masquée, jamais supprimée.
  - Types : SKILL, TRAIT, RULE (séquences, tour, blocage, passe, blessures…), TEAM, POSITIONAL, STAR_PLAYER, PRAYER, INDUCEMENT, SPECIAL_RULE, WEATHER, KICKOFF, CASUALTY, FAQ, NAF.
- **`Revision`** : une version d'une page.
  - Contenu : `entryId`, `authorId`, `baseRevisionId`, `officialText` (texte officiel exact, avec `sourceRef` et `sourceKind` : GW_BOOK, GW_FAQ ou NAF), `translation` (facultative, signalée comme non officielle), `body` (notes et exemples des membres, en BBCode), `fields` (JSON typé selon le type de page), `summary`.
  - Une modification de `officialText` se signale dans la file de validation : le relecteur la compare à la source.
  - Validation : `status` (PENDING, APPROVED ou REJECTED), `reviewerId`, `reviewNote`, dates.
  - Les champs propres à chaque type sont décrits et validés dans `lib/entryFields.ts`. Exemple pour un positionnel : M/F/AG/CP/AR, coût, quantité, compétences, accès primaire et secondaire. Exemple pour une compétence : catégorie, active ou passive, page du livre.
- **`EntryLink`** : lien entre deux pages, avec `fromId`, `toId` et `kind` (MENTIONS, CLARIFIES).
  - Les liens `[wiki=…]` sont recalculés à chaque validation et donnent la liste « Pages qui renvoient ici ».
  - Une FAQ ou une recommandation NAF est reliée par CLARIFIES aux règles qu'elle précise : elle s'affiche en encadré sur chacune.
- **`ReviewLog`** : journal de la modération.
- **Recherche plein texte** : la migration (`unaccent`, `french_unaccent`, colonne `searchVector` et index GIN) et la requête viennent de `@bbfrance/search`.

### Lot 4 — Écrans (téléphone d'abord, boucle UI obligatoire)

1. **Accueil** : grandes sections (jeu, compétences, équipes, star players, coups de pouce, FAQ, NAF) et recherche.
2. **Liste par type** : filtres dans le panneau gauche ; pour les équipes, filtre par catégorie et par ligue.
3. **Fiche** :
   - le bloc structuré (tableau des caractéristiques, liste des joueurs d'une équipe) ;
   - le texte ;
   - les encadrés « FAQ Games Workshop » et « Recommandation NAF » ;
   - les sources (page du livre, liens) ;
   - « Pages qui renvoient ici ».
4. **Proposer une modification** : écran plein sur téléphone, éditeur BBCode, champs du type de page et résumé de la modification.
5. **Historique et comparaison de deux versions** : comparaison ligne à ligne avec `lineDiff`, écrit sans bibliothèque et testé, placé dans `packages/common`.
6. **File de validation** (relecteurs) : valider ou refuser avec un motif. Si la page a changé depuis la proposition, on affiche « La page a changé depuis ta proposition » et on montre la comparaison.
7. **Gestion des relecteurs** (admins).

Textes de l'interface : skill `ecriture-fr`, tutoiement.

### Lot 5 — Procédure d'import du contenu (page par page)

**Préparation** : les fiches sont écrites dans le dépôt, sous `apps/wiki/content/<type>/<slug>.md`. Chaque fichier contient les champs en en-tête et le texte en BBCode. Elles passent par le dépôt avant la base, pour que tu puisses les relire par lots avec `git diff`.

1. **Squelette depuis les rosters JSON** : le script `apps/wiki/scripts/import-rosters.mjs` crée les équipes, les positionnels, les star players, les coups de pouce, les règles spéciales et la liste des compétences, avec leurs champs mais sans texte.
2. **Lecture du PDF, chapitre par chapitre** : je lis les pages, puis je recopie mot pour mot le texte de chaque élément dans `officialText`, avec la page du livre. Pour une transcription fidèle, je compare avec `lrb_s3.txt` quand le passage s'y trouve, je signale chaque mot illisible par `[?]` au lieu de le deviner, et tu relis le lot avec le PDF à côté. Je recoupe les termes avec `lrb_s3.txt` et je corrige les rosters JSON s'ils s'écartent du livre de 2025. Un lot égale un chapitre, que tu relis. L'avancement est tenu dans `apps/wiki/content/SUIVI.md` (pages lues, fiches écrites, fiches relues).
3. **FAQ GW** : je télécharge les PDF depuis warhammer-community, en version française si elle existe, dans un dossier à part. Je garde seulement ce qui est postérieur au 26/05, puisque le PDF intègre déjà la FAQ jusqu'à cette date. Une fiche FAQ par question-réponse, avec le texte exact (français officiel, ou anglais d'origine plus traduction signalée), reliée par CLARIFIES.
4. **NAF** : une fiche par recommandation, avec le texte anglais d'origine, une traduction signalée et le lien vers la page NAF, reliée par CLARIFIES.
5. **Import en base** : `scripts/import-content.mjs` fait des `upsert` par `slug`. Il crée une version validée signée « Import », **seulement si la page n'a encore aucune version écrite par un membre**. Il n'écrase jamais une modification humaine. Il ne s'exécute jamais sur la base de production sans accord, et passe par le skill `database-ops`.

### Lot 6 — Mise en ligne et documentation

- **Mise en ligne** :
  - un projet Vercel avec le dossier `apps/wiki` et une base Neon à part ;
  - le domaine `regles.<domaine>` ;
  - le client OIDC enregistré dans le hub de production ;
  - une annexe dans `DEPLOY.md`.
- **Lien depuis le site** : une entrée « Règles » dans le menu « Plus » et dans le pied de page. C'est une petite modification du site.
- **Documentation** :
  - `ARCHITECTURE.md` : la règle « code commun à deux services = un paquet, jamais une copie » et la liste des paquets ;
- `docs/adr/0010-wiki-des-regles.md` : app à part, rôles propres, BBCode partagé, texte officiel mot pour mot (avec source citée et masquage possible) ;
  - `apps/wiki/README.md` et `apps/wiki/CLAUDE.md` ;
  - une fiche `docs/features/wiki` ;
  - le tableau des applications dans `ARCHITECTURE.md` et le plan du dépôt dans `README.md` ;
  - le glossaire (relecteur, révision) ;
  - le skill `blood-bowl-rules`, qui pointe vers le wiki et le PDF.

### Fichiers clés

- **Nouveaux paquets** : `packages/bbcode`, `packages/hub-client`, `packages/search`, `packages/rules-data`, `packages/common`, et la coquille ajoutée à `packages/ui`.

- **À déplacer** : `apps/site/lib/bbcode.ts`, `apps/site/common/components/BBCodeEditor/`, `apps/site/common/components/BBCodeContent/`.
- **À sortir du site vers les paquets** : `apps/site/auth.ts` (partie OIDC), `packages/hub-client/src/verifyHubEvent.ts`, `apps/site/lib/forumSearch.ts`, `apps/site/common/components/` (coquille), `apps/site/public/data/roster/`.
- **Modèle pour la nouvelle app** : `apps/hub/package.json`.
- **À modifier** : `scripts/local-postgres.mjs`, `DEPLOY.md`, `ARCHITECTURE.md`.
- **Scripts du hub à utiliser** : `apps/hub/scripts/register-client.mjs`, `apps/hub/scripts/client-hooks.mjs`.

### Vérification

- **Après chaque lot** : `corepack pnpm check` (types, ESLint et cliquet, tests unitaires).
- **Lots 1 et 1 bis** : le forum, les articles, la messagerie, la recherche et la connexion par le hub marchent à l'identique. Captures avant et après avec `impeccable shot`, en 390x844 et 1440x900. On fait aussi `test:parcours` du site.
- **Lots 2 et 3** : base locale créée avec `pnpm --filter @bbfrance/wiki db:start` puis la migration. On se connecte par le hub local (port 4000) et on vérifie qu'un membre banni par le hub ne peut plus proposer.
- **Lot 4** : `/boucle-ui` sur chaque écran, en Saison 3 puis en Sombre. Tests unitaires de `lineDiff`, de `entryFields` et de `wikiRoles`. On fait le parcours complet : proposer, valider, voir l'historique, voir la comparaison.
- **Lot 5** : un premier lot test (les compétences de la catégorie Générales) relu par toi avant de lancer le reste. On vérifie aussi que l'import lancé deux fois ne crée pas de doublon.
- **Fin** : captures téléphone et ordinateur montrées au user.

## Résultat

### Point au 10/12/2026, 23h (séance en autonomie, rien d'enregistré dans git)

Fait :
- **Lot 1** : `packages/bbcode` (analyseur, affichage, éditeur, Twitch, smileys, citations, photos). Le site garde deux adaptateurs qui branchent ses services : `common/components/BBCodeContent/BBCodeContent.tsx` et `BBCodeEditor/BBCodeEditor.tsx`.
- **Lot 1 bis** :
  - `packages/hub-client` (fournisseur OIDC, vérification et réception des événements du hub), `packages/app-shell` (SiteLayout, PageHeader, BackButton, historique), `packages/search` (extraits de recherche) ;
  - `BrandName` dans `packages/ui` (site, hub, wiki) et l'échelle des z-index dans `tokens.css` ;
  - chargeur des tests unitaires déplacé dans `scripts/test-loader/`.
- **Lots 2 à 4** : `apps/wiki` complet en local.
  - Base et migrations (dont la recherche plein texte), connexion par le hub (plus une connexion de développement), rôles propres, événements du hub.
  - Pages : accueil, rubriques, fiche, proposition, nouvelle page, historique avec comparaison, file de relecture, gestion des membres, masquage du texte GW, recherche.
- **Lot 5, étape 1** : 382 fiches créées depuis les rosters du dépôt (`content/`). Import en base sans doublon (vérifié deux fois de suite).
- **Vérifications** :
  - `pnpm check` vert ;
  - parcours navigateur (connexion, proposition, validation, historique, recherche) réussi ;
  - captures téléphone et ordinateur dans `logs/wiki-shots/`.

Reste :
- `/boucle-ui` sur les écrans du wiki, thème Sombre, et `test:parcours` du site (forum et articles après le déplacement du BBCode).
- `packages/rules-data` (données de jeu toujours dans `apps/site/public/data/roster/`, lues comme données par le script).
- Lot 5, étape 2 (lecture du PDF, chapitre par chapitre) et étape 3 (FAQ, NAF).
- Lot 6 : ADR 0010, fiche `docs/features/wiki`, annexe C de DEPLOY, lien « Règles » depuis le site, mise en ligne.

