# ADR-0010 — Wiki des règles : publication directe et retour en arrière

- **Statut** : accepté
- **Date** : 2026-12-11
- **Conseil** : non

## Le problème

Le wiki des règles (`apps/wiki`, carte 229) demandait qu'un relecteur valide chaque modification avant sa publication. Avec peu de relecteurs, une correction pouvait attendre des jours, et la file de relecture décourageait les contributions. Les rubriques (Règles du jeu, Équipes…) n'étaient pas modifiables du tout : leur nom, leur image et leur place sur l'accueil étaient écrits dans le code.

## La décision

- Toute personne connectée et non bannie **publie directement** : une modification ou une nouvelle page est visible tout de suite, texte officiel compris.
- L'**historique** sert de filet de sécurité : toute personne connectée peut annuler la dernière modification d'une page ou revenir à une version plus ancienne. Le retour en arrière crée une nouvelle version (qui s'annule de la même façon) ; rien n'est effacé.
- Les **rubriques** se modifient comme des pages : une page de la sorte `SECTION` par rubrique porte son nom, son groupe et sa place sur l'accueil, son image, son introduction et ses sous-groupes.

## Pourquoi

- Décision du responsable du projet (11/12/2026) : un wiki vit de contributions rapides ; le vandalisme se corrige en un clic dans l'historique.
- Une page `SECTION` plutôt que des tables à part : les rubriques profitent de l'historique, de la comparaison de versions, du retour en arrière et du formulaire existants ; la migration n'ajoute qu'une valeur à l'énumération des sortes de pages.

## Ce qu'on ne fait pas

- Pas de suppression de version ni de page : une page se masque (admins).
- Pas de nouvelle relecture du texte officiel : il se corrige comme le reste, l'historique gardant la version d'avant.

## Risques

- **Vandalisme** : limite de modifications par heure et par membre (`MAX_EDITS_PER_HOUR`, `lib/wikiRoles.ts`), connexion obligatoire par le hub, bannissement par les admins, retour en arrière ouvert à tous.
- **Modifications simultanées** : une publication est refusée si la page a changé depuis l'ouverture du formulaire (version de départ envoyée avec le formulaire).
- **Retour à la relecture** : la colonne `status` des versions et les rôles restent en base ; il suffirait de ne plus publier tout de suite dans `app/actions.ts`.

## Cartes

229 (wiki des règles), 230 (publication directe, retour en arrière, rubriques modifiables).
