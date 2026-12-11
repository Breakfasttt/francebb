# BBCode partagé (`@bbfrance/bbcode`)

Le BBCode est la syntaxe de mise en forme du forum, par balises entre crochets : `[b]gras[/b]`, `[quote]…[/quote]`, `[bbscheme]…[/bbscheme]`. Ce paquet regroupe tout ce qui le concerne, pour que plusieurs applications l'utilisent sans le recopier :

- **le site** : forum, articles, messagerie, ligues, profils, administration ;
- **le wiki des règles** (`apps/wiki`, carte 229) : notes et exemples des membres.

Il n'est pas déployé seul : il est compilé avec l'application qui l'utilise (`transpilePackages` dans `next.config.ts`).

## Ce qu'il contient

| Fichier | Rôle |
|---|---|
| `src/parser.ts` | Transforme le BBCode en HTML sûr (`parseBBCode`, `parseInlineBBCode`, `stripBBCode`), smileys |
| `src/quote.ts` | Citations du forum (`buildQuote`, `appendQuote`…) |
| `src/twitch/twitchUrls.ts` | Adresses et accord du lecteur Twitch |
| `src/editor/photoUpload.ts` | Réduction des photos avant envoi, balise de galerie |
| `src/content/BBCodeContent.tsx` | Affichage d'un texte BBCode, avec les lecteurs Twitch et BBScheme |
| `src/content/BBCodeInteractions.tsx` | Ouverture des spoilers (un seul écouteur pour la page) |
| `src/editor/` | L'éditeur (barre d'outils, aperçu, assistant IA, smileys) |
| `src/twitch/TwitchEmbed.tsx`, `TwitchConsentReset.tsx` | Lecteur Twitch avec demande d'accord |
| `src/bbcode.css` | Mise en forme du HTML produit |

## Utiliser

Deux points d'entrée :

```ts
import { parseBBCode, stripBBCode } from "@bbfrance/bbcode";        // sans affichage : serveur, tests, navigateur
import { BBCodeContent, BBCodeEditor } from "@bbfrance/bbcode/react"; // composants React
```

Et dans le CSS de l'application : `@import "@bbfrance/bbcode/bbcode.css";`, plus `@source "<chemin>/packages/bbcode/src";` pour que Tailwind voie les classes du paquet.

**Le paquet ne connaît aucune application.** Ce qui dépend du site lui est donné :

- `BBCodeContent` reçoit `loadBoard` (lecture d'un schéma BBScheme) ;
- `BBCodeEditor` reçoit `services` : `uploadImage` et `imageMaxBytes` (envoi des photos), `searchTopics` (lien vers un sujet), `searchMembers` (mentions), `loadBoard`. Un outil dont le service manque n'apparaît pas dans la barre.

Le site branche ses services dans `apps/site/common/components/BBCodeContent/BBCodeContent.tsx` et `apps/site/common/components/BBCodeEditor/BBCodeEditor.tsx` : le reste du site importe ces deux fichiers.

## Tester

`corepack pnpm check` (à la racine) vérifie les types et l'ESLint du paquet, et lance les tests unitaires du site qui le couvrent (`apps/site/tests/unit/bbcode.test.mjs`, `twitchEmbed.test.mjs`, `forumQuote.test.mjs`, `photoUpload.test.mjs`). La sécurité du HTML produit est vérifiée par `bbcode.test.mjs` : toute nouvelle balise y ajoute ses cas piégés.
