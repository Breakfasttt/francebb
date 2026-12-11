---
id: 231
title: Wiki — mise en forme et liens de toutes les fiches
app: wiki
---

# 231 — Wiki : mise en forme et liens de toutes les fiches

## Pourquoi

Les fiches du wiki (779 fichiers de `apps/wiki/content/`, dont 551 avec texte officiel) sont du texte presque brut : longues suites de paragraphes, énumérations sans liste, tableaux de dés en lignes, peu de liens vers les autres fiches. Le responsable (11/12/2026) veut chaque article joli et lisible, mis en forme avec le BBCode du forum **sans changer un mot du texte**, et avec les liens manquants (un mot qui mène à l'article qui en parle).

## À faire

1. **Charte de mise en forme** (une seule pour toutes les fiches), écrite dans `apps/wiki/content/MISE-EN-FORME.md` :
   - intertitres du livre en titres (`[b]TITRE[/b]` seul sur sa ligne, déjà rendu en titre avec ancre) ;
   - énumérations en listes (`[list=1]`, `[list]`, `[*]`), mot-clé en gras en tête d'élément ;
   - tableaux de résultats de dés en `[table]` (`[th]` pour l'en-tête) ;
   - exemples du livre en encadré (`[quote]`), filets (`[hr]`) entre grandes parties ;
   - ni couleur ni taille imposée (lisible dans les cinq thèmes).
2. **Garde-fou** : `apps/wiki/scripts/check-same-text.py` compare chaque fiche à sa version de git (balises retirées) et refuse tout mot ajouté, retiré ou changé ; seules les balises bougent.
3. **Liens automatiques** : `apps/wiki/scripts/link-terms.py` étendu à toutes les sortes de pages (chapitres de règles, prières, coup d'envoi, météo, blessures, mots-clés, positionnels, ligues), puis relancé.
4. **Pilote** : 6 fiches de sortes différentes (Jouer à Blood Bowl, Actions de blocage, Esquive, Amazones, Griff Oberwald, une FAQ), import local, captures téléphone et ordinateur, validation du responsable.
5. **Toutes les fiches**, rubrique par rubrique (agents en parallèle, garde-fou à chaque lot) : mise en forme selon la charte et liens ajoutés à la main ; `check-content.ts`, import local, captures d'échantillons.
6. `pnpm check`, export `docs/regles` (`scripts/export-docs.py`), mise en ligne de l'import sur la base de production avec l'accord du responsable (l'import n'écrase pas une version écrite par un membre).

## Résultat
