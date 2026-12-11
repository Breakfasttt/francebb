---
id: 230
title: Wiki — publication directe, annulation, rubriques modifiables
app: wiki
---

# 230 — Wiki : publication directe, annulation, rubriques modifiables

## Pourquoi

La relecture obligatoire freine les contributions au wiki des règles. Décision du responsable (11/12/2026) :

- toute personne connectée publie directement, sur tout le wiki, texte officiel compris ; plus de relecture préalable ;
- l'historique sert de filet de sécurité : toute personne connectée peut annuler une modification (« blame » : qui a écrit quoi, et retour à la version d'avant) ;
- les rubriques (Règles du jeu, Équipes…) deviennent modifiables comme les pages : texte d'introduction, image de la case sur l'accueil, sous-groupes qui rangent les pages, nom, groupe et place sur l'accueil.

Choix de stockage des rubriques : **option A**, une rubrique est une page d'une nouvelle sorte `SECTION` (une par rubrique), pour profiter de l'historique, de la comparaison, de l'annulation et du formulaire existants. Option écartée : tables à part `Section` / `SectionRevision` (tout l'historique serait à réécrire).

## À faire

1. **Publication directe** : `proposeEdit` et `proposeNewEntry` (`apps/wiki/app/actions.ts`) publient tout de suite par `publishRevision` (`apps/wiki/lib/review.ts`). Toujours : session et membre non banni vérifiés (`getWikiMember()`). Les propositions encore en attente au démarrage : publier ou retirer (à décider au démarrage ; rien n'est supprimé).
2. **Annuler une modification** : dans l'historique (`app/[section]/[slug]/historique`), bouton « Annuler cette modification » qui crée une nouvelle version reprenant la version précédente (résumé « Annulation de la modification de X ») ; rien n'est effacé, l'annulation s'annule elle-même. Droit : toute personne connectée, non bannie. Qui a écrit chaque version et ce qui a changé : comparaison existante (`RevisionDiff`).
3. **Garde-fous** : limite de modifications par heure et par membre (réglable) ; bannissement, masquage d'une page et masquage du contenu de Games Workshop restent aux admins. La page « Relecture » devient « Dernières modifications », annulation à portée de main ; le rôle de relecteur ne sert plus à valider.
4. **Rubriques modifiables (option A)** :
   - migration : valeur `SECTION` ajoutée à l'énumération `EntryType` (skill `database-ops`, `prisma migrate diff` puis `migrate deploy`) ;
   - une page `SECTION` par rubrique : introduction dans le texte, champs `name`, `group`, `homeOrder`, `homeHidden`, `image`, `imageSource`, `subgroups` (titres et pages rangées) ; validation dans `lib/entryFields.ts` ;
   - versions de départ créées depuis les valeurs actuelles (`lib/entryTypes.ts`, `lib/sectionImages.ts`, `lib/sectionGroups.ts`), par l'import, sans écraser une version de membre ;
   - lecture par la liste d'une rubrique (`app/[section]/page.tsx` : introduction, sous-groupes), l'accueil (`app/page.tsx`), le panneau gauche et le tiroir (`SectionNav`, `SectionsMenu`) ;
   - formulaire de rubrique (introduction en BBCode, image avec source, sous-groupes, nom, groupe et place) ; nom, groupe et place visibles de tous.
5. **Import du contenu** (`scripts/import-content.ts`) : ne jamais écraser une version écrite par un membre (inchangé).
6. **Interface et textes** : « Publier » au lieu de « Proposer », bouton d'annulation, formulaire de rubrique ; skill `ecriture-fr` ; captures téléphone et ordinateur (Saison 3 puis Sombre) ; `pnpm check`.
7. **Documentation** : `apps/wiki/CLAUDE.md` et `apps/wiki/README.md` (fin de la relecture obligatoire), `docs/features/wiki`, ADR du changement de modération.

## Résultat
